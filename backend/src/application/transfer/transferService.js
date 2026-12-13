import { prisma } from '../../infrastructure/database/prisma.js';
import { deleteFromStorage, uploadImageToStorage } from '../../infrastructure/storage/supabaseStorage.js';
import { toDynamicQris } from '../../infrastructure/qris/qrisGenerator.js';
import {
  getOwnerPaymentInfo,
  getProofBucket,
  getStaticQrisPayload,
} from '../../infrastructure/config/ownerPaymentInfo.js';
import {
  BILL_STATUS,
  assertCanUploadProof,
  assertPaymentAmountWithinBill,
  isPayable,
} from '../../domain/payment/billPolicy.js';
import { PROOF_LIMITS, validateProofFiles } from '../../domain/transfer/proofPolicy.js';
import { PAYMENT_METHOD_CATALOG, normalizePaymentMethod } from '../../domain/transfer/paymentMethod.js';
import { HttpError } from '../../presentation/utils/httpError.js';
import { billDetailInclude, loadBillForUser, parseId, serializeBill } from '../payment/billShared.js';

const TX_OPTIONS = { maxWait: 10_000, timeout: 15_000 };
const QRIS_TTL_MS = 15 * 60 * 1000; // 15 menit — selaras dengan FE

/** GET /api/payment-methods — dropdown metode bayar + info rekening/e-wallet pemilik. */
export function getPaymentMethods() {
  return {
    methods: PAYMENT_METHOD_CATALOG,
    ownerPaymentInfo: getOwnerPaymentInfo(),
    batasBukti: { maksGambar: PROOF_LIMITS.MAX_FILES, maksUkuranMB: PROOF_LIMITS.MAX_SIZE_MB },
  };
}

/** GET /api/tagihan/:id/qris — QRIS statis pemilik -> QRIS dinamis sesuai totalNominal. */
export async function getBillQris(user, id) {
  const bill = await loadBillForUser(user, id, { kamar: { select: { nomorKamar: true } } });
  if (!isPayable(bill.status)) {
    throw new HttpError(409, 'QRIS hanya tersedia untuk tagihan yang belum dibayar atau ditolak.');
  }

  const qrString = toDynamicQris(getStaticQrisPayload(), bill.totalNominal);
  // Nama field mengikuti qrisService.js FE ({orderId, qrString, qrImageUrl, amount, expiresAt}).
  // expiresAt bersifat anjuran untuk UI: QRIS dinamis hasil konversi QR statis tidak bisa dikunci
  // oleh server, dan pembayaran tetap harus dikonfirmasi pemilik lewat bukti (bukan otomatis).
  return {
    tagihanId: bill.id,
    kodeInvoice: bill.kodeInvoice,
    orderId: `KOSTKU-${bill.kodeInvoice}-${Date.now().toString(36).toUpperCase()}`,
    amount: bill.totalNominal,
    merchantName: getOwnerPaymentInfo().qris.merchantName,
    jenis: 'DINAMIS',
    qrString,
    qrImageUrl: null, // gambar QR dirender FE dari qrString
    expiresAt: new Date(Date.now() + QRIS_TTL_MS).toISOString(),
  };
}

async function cleanupFiles(urls) {
  const bucket = getProofBucket();
  await Promise.allSettled(urls.map((fileUrl) => deleteFromStorage({ bucket, fileUrl })));
}

/**
 * POST /api/tagihan/:id/upload-bukti
 * Validasi (status, metode, 1-5 gambar, <= 2 MB) -> upload Supabase -> $transaction
 * (status MENUNGGU_VERIFIKASI + paidAt + LogTagihan). Jika DB gagal, file yang sudah terunggah dibersihkan.
 */
export async function uploadProof(user, id, { files, method, nominalBayar }) {
  const billId = parseId(id);
  const bill = await prisma.tagihan.findUnique({ where: { id: billId } });
  if (!bill || bill.penghuniId == null || bill.penghuniId !== user.id) {
    throw new HttpError(404, 'Tagihan tidak ditemukan.'); // anti-IDOR
  }

  assertCanUploadProof(bill.status);
  // Threshold / Quota Check: cek nominal pembayaran terhadap sisa tagihan tersimpan di database
  assertPaymentAmountWithinBill(nominalBayar, bill.totalNominal);
  const metodeBayar = normalizePaymentMethod(method);
  const proofFiles = files ?? [];
  validateProofFiles(proofFiles, { optional: metodeBayar === 'CASH' }); // tunai: bukti opsional

  const bucket = getProofBucket();
  const settled = await Promise.allSettled(
    proofFiles.map((file) => uploadImageToStorage({ bucket, folder: `tagihan-${billId}`, file, maxSizeMB: PROOF_LIMITS.MAX_SIZE_MB }))
  );
  const uploadedUrls = settled.filter((r) => r.status === 'fulfilled').map((r) => r.value.url);
  const failed = settled.find((r) => r.status === 'rejected');
  if (failed) {
    await cleanupFiles(uploadedUrls);
    throw failed.reason;
  }

  try {
    await prisma.$transaction(async (tx) => {
      // Row-level lock: mencegah penghuni mengirim bukti 2x secara bersamaan (double-click)
      await tx.$queryRaw`SELECT id FROM "Tagihan" WHERE id = ${billId} FOR UPDATE`;
      const lockedBill = await tx.tagihan.findUnique({ where: { id: billId } });
      if (!lockedBill) throw new HttpError(404, 'Tagihan tidak ditemukan.');
      assertCanUploadProof(lockedBill.status);
      assertPaymentAmountWithinBill(nominalBayar, lockedBill.totalNominal);

      const previousStatus = lockedBill.status;
      const isReupload = previousStatus === BILL_STATUS.DITOLAK;

      const res = await tx.tagihan.updateMany({
        where: { id: billId, status: { in: [BILL_STATUS.BELUM_BAYAR, BILL_STATUS.DITOLAK] } },
        data: {
          status: BILL_STATUS.MENUNGGU_VERIFIKASI,
          metodeBayar,
          buktiBayarUrls: { set: uploadedUrls },
          paidAt: new Date(),
          verifiedAt: null,
          catatanAdmin: null,
        },
      });
      if (res.count !== 1) {
        throw new HttpError(409, 'Status tagihan sudah berubah. Muat ulang data lalu coba lagi.');
      }
      await tx.logTagihan.create({
        data: {
          tagihanId: billId,
          aksi: 'UPLOAD_BUKTI',
          statusLama: previousStatus,
          statusBaru: BILL_STATUS.MENUNGGU_VERIFIKASI,
          keterangan: uploadedUrls.length
            ? `Penghuni ${isReupload ? 'mengunggah ulang' : 'mengunggah'} ${uploadedUrls.length} bukti via ${metodeBayar}`
            : `Penghuni melaporkan pembayaran ${metodeBayar} tanpa bukti gambar`,
          actorId: user.id,
        },
      });
    }, TX_OPTIONS);
  } catch (err) {
    await cleanupFiles(uploadedUrls); // rollback sisi storage
    throw err;
  }

  // Bukti lama (dari penolakan sebelumnya) tidak lagi dipakai — hapus best-effort
  if (bill.buktiBayarUrls?.length) await cleanupFiles(bill.buktiBayarUrls);

  const updated = await prisma.tagihan.findUnique({ where: { id: billId }, include: billDetailInclude });
  return serializeBill(updated);
}
