import { prisma } from '../../infrastructure/database/prisma.js';
import {
  ALREADY_VERIFIED_MESSAGE,
  BILL_STATUS,
  assertCanVerify,
  assertRoomHasCapacity,
  assertTransition,
} from '../../domain/payment/billPolicy.js';
import { HttpError } from '../../presentation/utils/httpError.js';
import { billDetailInclude, parseId, serializeBill } from './billShared.js';

const TX_OPTIONS = { maxWait: 10_000, timeout: 15_000 };

const APPROVE_WORDS = ['SETUJUI', 'SETUJU', 'APPROVE', 'APPROVED', 'LUNAS', 'TERIMA'];
const REJECT_WORDS = ['TOLAK', 'REJECT', 'REJECTED', 'DITOLAK'];

function parseDecision(body) {
  const raw = body.keputusan ?? body.aksi ?? body.action ?? body.status;
  const key = String(raw ?? '').trim().toUpperCase();
  if (APPROVE_WORDS.includes(key)) return 'SETUJUI';
  if (REJECT_WORDS.includes(key)) return 'TOLAK';
  throw new HttpError(400, 'keputusan wajib diisi dengan "SETUJUI" atau "TOLAK".');
}

/**
 * PATCH /api/tagihan/:id/verifikasi
 * Seluruh perubahan dibungkus 1 prisma.$transaction (atomik; gagal di langkah mana pun = rollback total):
 *   1) update Tagihan (status, verifiedAt / catatanAdmin)
 *   2) update Kamar.terisi (hanya aktivasi sewa baru)
 *   3) insert TransaksiKeuangan (pemasukan, agar Dashboard & Laporan konsisten)
 *   4) insert LogTagihan
 * Aturan bisnis: (1) batasi perpindahan status, (2) anti double-approve, (3) cek kapasitas kamar.
 */
export async function verifyPayment(admin, id, body = {}) {
  const billId = parseId(id);
  const decision = parseDecision(body);
  const catatan = String(body.catatan ?? body.catatanAdmin ?? body.alasan ?? '').trim();

  if (decision === 'TOLAK' && !catatan) {
    throw new HttpError(400, 'Alasan penolakan (catatan) wajib diisi.');
  }

  await prisma.$transaction(async (tx) => {
    const bill = await tx.tagihan.findUnique({
      where: { id: billId },
      include: { kamar: true, penghuni: { select: { id: true, nama: true } } },
    });
    if (!bill) throw new HttpError(404, 'Tagihan tidak ditemukan.');

    // ATURAN 1 & 2: hanya MENUNGGU_VERIFIKASI; LUNAS ditolak (idempotency)
    assertCanVerify(bill.status);

    const now = new Date();

    if (decision === 'SETUJUI') {
      assertTransition(bill.status, BILL_STATUS.LUNAS);

      // ATURAN 3: kapasitas kamar untuk aktivasi sewa baru
      if (bill.isAktivasiSewa) assertRoomHasCapacity(bill.kamar);

      // Guard atomik: hanya satu request yang berhasil mengubah MENUNGGU_VERIFIKASI -> LUNAS
      const updated = await tx.tagihan.updateMany({
        where: { id: billId, status: BILL_STATUS.MENUNGGU_VERIFIKASI },
        data: { status: BILL_STATUS.LUNAS, verifiedAt: now, catatanAdmin: null },
      });
      if (updated.count !== 1) {
        throw new HttpError(409, ALREADY_VERIFIED_MESSAGE);
      }

      if (bill.isAktivasiSewa) {
        // Guard atomik kapasitas: increment hanya jika masih terisi < kapasitas
        const occupied = await tx.kamar.updateMany({
          where: { id: bill.kamarId, terisi: { lt: bill.kamar.kapasitas } },
          data: { terisi: { increment: 1 } },
        });
        if (occupied.count !== 1) assertRoomHasCapacity({ ...bill.kamar, terisi: bill.kamar.kapasitas });
      }

      await tx.transaksiKeuangan.create({
        data: {
          deskripsi: `Sewa Kamar ${bill.kamar.nomorKamar} - ${bill.penghuni?.nama ?? 'Penghuni'}`,
          kategori: 'Sewa Bulanan',
          nominal: bill.totalNominal,
          jenis: 'PEMASUKAN',
          tanggal: now,
          tagihanId: bill.id,
        },
      });

      await tx.logTagihan.create({
        data: {
          tagihanId: bill.id,
          aksi: 'SETUJUI_LUNAS',
          statusLama: bill.status,
          statusBaru: BILL_STATUS.LUNAS,
          keterangan: bill.isAktivasiSewa
            ? 'Pembayaran diverifikasi lunas oleh admin dan sewa kamar diaktifkan'
            : 'Pembayaran diverifikasi lunas oleh admin',
          actorId: admin.id,
        },
      });
    } else {
      assertTransition(bill.status, BILL_STATUS.DITOLAK);

      const updated = await tx.tagihan.updateMany({
        where: { id: billId, status: BILL_STATUS.MENUNGGU_VERIFIKASI },
        data: { status: BILL_STATUS.DITOLAK, catatanAdmin: catatan, verifiedAt: null },
      });
      if (updated.count !== 1) {
        throw new HttpError(409, 'Status tagihan sudah berubah. Muat ulang data lalu coba lagi.');
      }

      await tx.logTagihan.create({
        data: {
          tagihanId: bill.id,
          aksi: 'TOLAK_BUKTI',
          statusLama: bill.status,
          statusBaru: BILL_STATUS.DITOLAK,
          keterangan: `Bukti ditolak admin: ${catatan}`,
          actorId: admin.id,
        },
      });
    }
  }, TX_OPTIONS);

  const result = await prisma.tagihan.findUnique({ where: { id: billId }, include: billDetailInclude });
  return serializeBill(result);
}
