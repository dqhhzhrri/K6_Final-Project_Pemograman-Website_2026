/**
 * Info pembayaran pemilik kos (pengganti OWNER_PAYMENT_INFO di FE paymentService.js).
 * Nilai dibaca dari .env dengan fallback QRIS statis bawaan kos agar langsung siap dipakai.
 */
export const DEFAULT_STATIC_QRIS_PAYLOAD =
  '00020101021126610014COM.GO-JEK.WWW01189360091434358302940210G4358302940303UMI51440014ID.CO.QRIS.WWW0215ID10265296166290303UMI5204504553033605802ID5925Zhafran Store, Komputer &6008SURABAYA61056018562070703A016304C060';

export function getStaticQrisPayload() {
  const configured =
    process.env.QRIS_STATIC_PAYLOAD ||
    process.env.QRIS_STATIC_SOURCE ||
    DEFAULT_STATIC_QRIS_PAYLOAD;
  return String(configured).trim();
}

export function getOwnerPaymentInfo() {
  const staticQris = getStaticQrisPayload();
  return {
    namaPemilik: process.env.OWNER_CONTACT_NAME || 'Pemilik Kos',
    qris: {
      merchantName:
        process.env.QRIS_MERCHANT_NAME || 'Zhafran Store, Komputer &',
      tersedia: Boolean(staticQris),
    },
    transfer: {
      bank: process.env.OWNER_BANK_NAME || 'BCA',
      noRekening: process.env.OWNER_BANK_ACCOUNT || '0000000000',
      atasNama: process.env.OWNER_BANK_HOLDER || process.env.OWNER_CONTACT_NAME || 'Pemilik Kos',
    },
    ewallet: {
      provider: process.env.OWNER_EWALLET_NAME || 'DANA',
      nomor: process.env.OWNER_EWALLET_NUMBER || process.env.OWNER_CONTACT_WA || '081234567890',
      atasNama: process.env.OWNER_EWALLET_HOLDER || process.env.OWNER_CONTACT_NAME || 'Pemilik Kos',
    },
    cash: {
      keterangan: 'Bayar langsung ke pemilik kos, lalu unggah foto bukti atau kwitansi.',
    },
  };
}

export function getProofBucket() {
  return process.env.SUPABASE_BUCKET_PROOFS || 'bukti-bayar';
}
