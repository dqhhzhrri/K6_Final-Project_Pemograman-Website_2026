import {
  createQrisBill,
  getBillDetail,
  getQrisStatus,
  listBills,
  simulateQrisBillPaid,
  submitBillPayment,
  verifyBillPayment,
} from '../../application/payment/billService.js';
import { asyncHandler, sendSuccess } from '../utils/response.js';

export const getBills = asyncHandler(async (req, res) => {
  const { data, meta } = await listBills(req.user, req.query);
  return sendSuccess(res, {
    message: 'Daftar tagihan berhasil diambil.',
    data,
    meta,
  });
});

export const getBill = asyncHandler(async (req, res) => {
  const data = await getBillDetail(req.user, req.params.id);
  return sendSuccess(res, {
    message: 'Detail tagihan berhasil diambil.',
    data,
  });
});

export const postBillPayment = asyncHandler(async (req, res) => {
  const data = await submitBillPayment(req.user, req.params.id, req.body || {});
  return sendSuccess(res, {
    message: 'Bukti pembayaran berhasil dikirim.',
    data,
  });
});

export const patchVerifyBill = asyncHandler(async (req, res) => {
  const data = await verifyBillPayment(req.user, req.params.id, req.body || {});
  return sendSuccess(res, {
    message: 'Status pembayaran berhasil diperbarui.',
    data,
  });
});

export const postQrisBill = asyncHandler(async (req, res) => {
  const data = await createQrisBill(req.user, req.params.id);
  return sendSuccess(res, {
    message: 'QRIS berhasil dibuat.',
    data,
  });
});

export const getQrisBillStatus = asyncHandler(async (req, res) => {
  const data = await getQrisStatus(req.user, req.params.id);
  return sendSuccess(res, {
    message: 'Status QRIS berhasil diambil.',
    data,
  });
});

export const postQrisBillPaid = asyncHandler(async (req, res) => {
  const data = await simulateQrisBillPaid(req.user, req.params.id);
  return sendSuccess(res, {
    message: 'Pembayaran QRIS berhasil diproses.',
    data,
  });
});
