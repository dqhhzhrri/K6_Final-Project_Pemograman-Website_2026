import { HttpError } from '../../presentation/utils/httpError.js';

/**
 * DOMAIN PEMBAYARAN — State Machine 4 status + aturan bisnis Tagihan.
 *
 *  BELUM_BAYAR --(upload bukti)--> MENUNGGU_VERIFIKASI --(setujui)--> LUNAS (final / read-only)
 *                                          |
 *                                       (tolak)
 *                                          v
 *                                       DITOLAK --(upload ulang)--> MENUNGGU_VERIFIKASI
 */

export const BILL_STATUS = Object.freeze({
  BELUM_BAYAR: 'BELUM_BAYAR',
  MENUNGGU_VERIFIKASI: 'MENUNGGU_VERIFIKASI',
  DITOLAK: 'DITOLAK',
  LUNAS: 'LUNAS',
});

export const BILL_STATUS_LIST = Object.freeze(Object.values(BILL_STATUS));

const ALLOWED_TRANSITIONS = Object.freeze({
  [BILL_STATUS.BELUM_BAYAR]: [BILL_STATUS.MENUNGGU_VERIFIKASI],
  [BILL_STATUS.MENUNGGU_VERIFIKASI]: [BILL_STATUS.LUNAS, BILL_STATUS.DITOLAK],
  [BILL_STATUS.DITOLAK]: [BILL_STATUS.MENUNGGU_VERIFIKASI],
  [BILL_STATUS.LUNAS]: [],
});

export const ALREADY_VERIFIED_MESSAGE = 'Tagihan ini sudah diverifikasi lunas sebelumnya.';

export const MONTH_NAMES = Object.freeze([
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
]);

// Alias dari FE (nilai filter di PaymentVerification.jsx: menunggu / terverifikasi / ditolak)
const STATUS_ALIASES = Object.freeze({
  MENUNGGU: BILL_STATUS.MENUNGGU_VERIFIKASI,
  TERVERIFIKASI: BILL_STATUS.LUNAS,
});

export function normalizeBillStatus(input) {
  const key = String(input ?? '').trim().toUpperCase().replace(/[\s-]+/g, '_');
  if (BILL_STATUS_LIST.includes(key)) return key;
  return STATUS_ALIASES[key] ?? null;
}

export function canTransition(from, to) {
  return (ALLOWED_TRANSITIONS[from] ?? []).includes(to);
}

export function assertTransition(from, to) {
  if (!canTransition(from, to)) {
    throw new HttpError(400, `Perpindahan status ${from} ke ${to} tidak diizinkan.`);
  }
}

/** ATURAN BISNIS 1 & 2 — hanya MENUNGGU_VERIFIKASI yang boleh diverifikasi; anti double-approve / conflict. */
export function assertCanVerify(status) {
  switch (status) {
    case BILL_STATUS.MENUNGGU_VERIFIKASI:
      return;
    case BILL_STATUS.BELUM_BAYAR:
      throw new HttpError(
        400,
        'Tagihan belum dibayar. Penghuni harus mengunggah bukti pembayaran terlebih dahulu.'
      );
    case BILL_STATUS.LUNAS:
      throw new HttpError(409, ALREADY_VERIFIED_MESSAGE);
    case BILL_STATUS.DITOLAK:
      throw new HttpError(
        409,
        'Tagihan sudah berstatus ditolak. Menunggu penghuni mengunggah ulang bukti pembayaran.'
      );
    default:
      throw new HttpError(400, `Status tagihan tidak dikenal: ${status}.`);
  }
}

/** ATURAN BISNIS 3 — batas kapasitas kamar berdasarkan data tersimpan di database (Threshold / Quota Check). */
export function assertRoomHasCapacity(kamar, activeOccupantCount = null) {
  const occupied =
    activeOccupantCount === null
      ? Number(kamar.terisi ?? 0)
      : Math.max(Number(kamar.terisi ?? 0), Number(activeOccupantCount));
  const capacity = Number(kamar.kapasitas ?? 1);
  if (occupied >= capacity) {
    throw new HttpError(
      409,
      `Kamar ${kamar.nomorKamar} sudah penuh / mencapai kapasitas maksimal (${occupied}/${capacity} penghuni). Permintaan ditolak.`
    );
  }
}

/** ATURAN BISNIS 4 — nominal pembayaran tidak boleh melebihi atau kurang dari sisa tagihan tersimpan di DB. */
export function assertPaymentAmountWithinBill(nominalBayar, billTotalNominal) {
  if (nominalBayar === undefined || nominalBayar === null || String(nominalBayar).trim() === '') {
    return billTotalNominal;
  }
  const amount = Number(nominalBayar);
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new HttpError(400, 'Nominal pembayaran harus berupa angka bulat positif.');
  }
  const formattedBill = new Intl.NumberFormat('id-ID').format(billTotalNominal);
  const formattedPaid = new Intl.NumberFormat('id-ID').format(amount);
  if (amount > billTotalNominal) {
    throw new HttpError(
      400,
      `Nominal pembayaran (Rp ${formattedPaid}) tidak boleh melebihi sisa tagihan yang tersimpan di database (Rp ${formattedBill}).`
    );
  }
  if (amount < billTotalNominal) {
    throw new HttpError(
      400,
      `Nominal pembayaran (Rp ${formattedPaid}) kurang dari total tagihan yang tersimpan di database (Rp ${formattedBill}).`
    );
  }
  return amount;
}

/** PUT / DELETE tagihan hanya boleh saat BELUM_BAYAR. LUNAS bersifat read-only. */
export function assertEditable(status) {
  if (status === BILL_STATUS.BELUM_BAYAR) return;
  if (status === BILL_STATUS.LUNAS) {
    throw new HttpError(409, 'Tagihan LUNAS bersifat read-only dan tidak dapat diubah atau dihapus.');
  }
  throw new HttpError(
    409,
    'Tagihan hanya dapat diubah atau dihapus saat berstatus BELUM_BAYAR.'
  );
}

/** Upload bukti hanya dari BELUM_BAYAR (pertama kali) atau DITOLAK (upload ulang). */
export function assertCanUploadProof(status) {
  if (status === BILL_STATUS.BELUM_BAYAR || status === BILL_STATUS.DITOLAK) return;
  if (status === BILL_STATUS.MENUNGGU_VERIFIKASI) {
    throw new HttpError(409, 'Bukti pembayaran sudah dikirim dan sedang menunggu verifikasi admin.');
  }
  throw new HttpError(409, 'Tagihan sudah lunas dan tidak dapat diubah lagi.');
}

/** Tagihan masih bisa dibayar (dipakai untuk generate QRIS). */
export function isPayable(status) {
  return status === BILL_STATUS.BELUM_BAYAR || status === BILL_STATUS.DITOLAK;
}

/** Otorisasi baca: admin boleh semua; penghuni hanya miliknya (anti-IDOR). */
export function canViewBill(user, bill) {
  if (!user || !bill) return false;
  if (user.role === 'ADMIN') return true;
  return bill.penghuniId != null && Number(bill.penghuniId) === Number(user.id);
}

export function assertCanViewBill(user, bill) {
  // 404 (bukan 403) agar keberadaan tagihan milik orang lain tidak bocor.
  if (!canViewBill(user, bill)) {
    throw new HttpError(404, 'Tagihan tidak ditemukan.');
  }
}

export function normalizeDetailItems(items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new HttpError(400, 'Rincian tagihan (detailItem) minimal 1 item.');
  }
  if (items.length > 50) {
    throw new HttpError(400, 'Rincian tagihan maksimal 50 item.');
  }
  return items.map((item, idx) => {
    const keterangan = String(item?.keterangan ?? '').trim();
    const jumlah = Number(item?.jumlah);
    if (!keterangan) {
      throw new HttpError(400, `Keterangan item rincian #${idx + 1} wajib diisi.`);
    }
    if (!Number.isInteger(jumlah) || jumlah <= 0) {
      throw new HttpError(400, `Jumlah item rincian #${idx + 1} harus bilangan bulat positif.`);
    }
    return { keterangan, jumlah };
  });
}

export function calculateTotalNominal(items) {
  return items.reduce((sum, item) => sum + item.jumlah, 0);
}

export function buildPeriodLabel(bulan, tahun) {
  return `${MONTH_NAMES[bulan - 1]} ${tahun}`;
}

export function buildInvoiceCode({ tahun, bulan, nomorKamar }) {
  return `INV-${tahun}${String(bulan).padStart(2, '0')}-${nomorKamar}`;
}
