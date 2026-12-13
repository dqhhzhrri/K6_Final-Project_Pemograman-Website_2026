import { HttpError } from '../utils/httpError.js';

export function notFoundHandler(_req, res) {
  return res.status(404).json({
    success: false,
    message: 'Resource tidak ditemukan.',
  });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  if (err instanceof HttpError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
  }

  // Multer file limit errors
  if (err?.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      success: false,
      message: 'Ukuran file melebihi batas maksimal yang diizinkan.',
    });
  }
  if (err?.code === 'LIMIT_UNEXPECTED_FILE') {
    return res.status(400).json({
      success: false,
      message: 'Jumlah atau nama field file tidak valid.',
    });
  }

  // Prisma known errors
  if (err?.code === 'P2002') {
    const fields = Array.isArray(err.meta?.target) ? err.meta.target.join(', ') : 'field unik';
    return res.status(409).json({
      success: false,
      message: `Data sudah terdaftar (${fields}).`,
    });
  }
  if (err?.code === 'P2034') {
    return res.status(409).json({
      success: false,
      message: 'Terjadi konflik pemrosesan bersamaan. Silakan muat ulang data lalu coba lagi.',
    });
  }
  if (err?.code === 'P2025') {
    return res.status(404).json({
      success: false,
      message: 'Data yang diminta tidak ditemukan.',
    });
  }

  console.error('[UNHANDLED ERROR]', err);
  return res.status(500).json({
    success: false,
    message: 'Terjadi kesalahan internal pada server.',
  });
}
