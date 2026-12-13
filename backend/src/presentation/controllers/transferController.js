import { getBillQris, getPaymentMethods, uploadProof } from '../../application/transfer/transferService.js';
import { asyncHandler, sendSuccess } from '../utils/response.js';

export const getMethods = asyncHandler(async (_req, res) => {
  return sendSuccess(res, { message: 'Metode pembayaran berhasil diambil.', data: getPaymentMethods() });
});

export const getQris = asyncHandler(async (req, res) => {
  const data = await getBillQris(req.user, req.params.id);
  return sendSuccess(res, { message: 'QRIS dinamis berhasil dibuat.', data });
});

export const postProof = asyncHandler(async (req, res) => {
  const data = await uploadProof(req.user, req.params.id, {
    files: req.uploadedFiles,
    method: req.body?.method ?? req.body?.metode,
    nominalBayar: req.body?.nominalBayar ?? req.body?.amount,
  });
  return sendSuccess(res, {
    message: 'Bukti pembayaran berhasil diunggah. Menunggu verifikasi admin.',
    data,
  });
});
