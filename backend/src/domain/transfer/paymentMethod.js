import { HttpError } from '../../presentation/utils/httpError.js';

/** DOMAIN TRANSFER — Value Object metode pembayaran (selaras enum MetodeBayar di Prisma). */
export const PAYMENT_METHOD_CATALOG = Object.freeze([
  { kode: 'QRIS', value: 'qris', label: 'QRIS', deskripsi: 'Scan QR dinamis sesuai nominal tagihan.' },
  { kode: 'TRANSFER', value: 'transfer', label: 'Transfer Bank', deskripsi: 'Transfer ke rekening pemilik kos.' },
  { kode: 'EWALLET', value: 'ewallet', label: 'E-Wallet', deskripsi: 'Kirim ke nomor e-wallet pemilik kos.' },
  { kode: 'CASH', value: 'cash', label: 'Tunai', deskripsi: 'Bayar langsung ke pemilik kos.' },
]);

export function normalizePaymentMethod(input) {
  const key = String(input ?? '').toUpperCase().replace(/[^A-Z]/g, '');
  const found = PAYMENT_METHOD_CATALOG.find((m) => m.kode === key);
  if (!found) {
    throw new HttpError(
      400,
      `Metode pembayaran tidak valid. Pilih salah satu: ${PAYMENT_METHOD_CATALOG.map((m) => m.value).join(', ')}.`
    );
  }
  return found.kode;
}
