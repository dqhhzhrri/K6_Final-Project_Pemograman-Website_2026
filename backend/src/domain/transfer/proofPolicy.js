import { HttpError } from '../../presentation/utils/httpError.js';

/** DOMAIN TRANSFER — aturan validasi bukti pembayaran. */
export const PROOF_LIMITS = Object.freeze({
  MAX_FILES: 5,
  MAX_SIZE_MB: 2,
  MAX_SIZE_BYTES: 2 * 1024 * 1024,
});

/** `optional: true` (metode tunai) mengizinkan 0 gambar; batas jumlah & ukuran tetap berlaku bila ada. */
export function validateProofFiles(files, { optional = false } = {}) {
  const list = Array.isArray(files) ? files : [];

  if (list.length === 0) {
    if (optional) return;
    throw new HttpError(400, 'Bukti pembayaran wajib diunggah minimal 1 gambar.');
  }
  if (list.length > PROOF_LIMITS.MAX_FILES) {
    throw new HttpError(400, `Media maksimal ${PROOF_LIMITS.MAX_FILES} gambar.`);
  }

  for (const file of list) {
    const name = file.originalname || 'file';
    if (!file.mimetype?.startsWith('image/')) {
      throw new HttpError(400, `File "${name}" bukan gambar. Hanya JPG, PNG, atau WEBP yang diizinkan.`);
    }
    if (file.size > PROOF_LIMITS.MAX_SIZE_BYTES) {
      throw new HttpError(
        400,
        `Ukuran file "${name}" melebihi batas ${PROOF_LIMITS.MAX_SIZE_MB} MB.`
      );
    }
  }
}
