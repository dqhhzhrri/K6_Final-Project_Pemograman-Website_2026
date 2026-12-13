/**
 * Info pembayaran pemilik kos (pengganti OWNER_PAYMENT_INFO di FE paymentService.js).
 * Nilai dibaca dari .env supaya data rekening tidak ter-hardcode di repo.
 */
export function getOwnerPaymentInfo() {
  return {
    namaPemilik: process.env.OWNER_CONTACT_NAME || 'Pemilik Kos',
    qris: {
      merchantName: process.env.QRIS_MERCHANT_NAME || process.env.OWNER_CONTACT_NAME || 'KostKu',
      tersedia: Boolean(process.env.QRIS_STATIC_PAYLOAD),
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

export function getStaticQrisPayload() {
  return process.env.QRIS_STATIC_PAYLOAD || '';
}

export function getProofBucket() {
  return process.env.SUPABASE_BUCKET_PROOFS || 'bukti-bayar';
}
