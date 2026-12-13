import multer from 'multer';
import { PROOF_LIMITS } from '../../domain/transfer/proofPolicy.js';
import { HttpError } from '../utils/httpError.js';

// Batas multer sengaja dibuat longgar pada JUMLAH file (20) supaya pelanggaran "maks 5 gambar"
// ditangani aturan domain (validateProofFiles) dengan pesan standar. Ukuran 2 MB tetap dikunci di sini.
const parser = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: PROOF_LIMITS.MAX_SIZE_BYTES, files: 20 },
}).fields([
  { name: 'proofs', maxCount: 20 },
  { name: 'files', maxCount: 20 },
]);

/** Terima multipart/form-data (field `proofs` atau `files`) -> req.uploadedFiles (array). */
export function uploadProofFiles(req, res, next) {
  parser(req, res, (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(new HttpError(400, `Ukuran file melebihi batas ${PROOF_LIMITS.MAX_SIZE_MB} MB per gambar.`));
      }
      if (err.code === 'LIMIT_FILE_COUNT') {
        return next(new HttpError(400, `Media maksimal ${PROOF_LIMITS.MAX_FILES} gambar.`));
      }
      if (err.code === 'LIMIT_UNEXPECTED_FILE') {
        return next(
          new HttpError(400, 'Nama field file tidak valid. Gunakan "proofs" (maksimal 5 gambar).')
        );
      }
      return next(err);
    }
    req.uploadedFiles = [...(req.files?.proofs ?? []), ...(req.files?.files ?? [])];
    return next();
  });
}
