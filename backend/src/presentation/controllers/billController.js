import {
  createBill,
  deleteBill,
  generateMonthlyBills,
  getBill,
  listBills,
  updateBill,
} from '../../application/payment/billService.js';
import { verifyPayment } from '../../application/payment/verifyPaymentService.js';
import { asyncHandler, sendSuccess } from '../utils/response.js';

export const getBills = asyncHandler(async (req, res) => {
  const { items, meta } = await listBills(req.user, req.query);
  return sendSuccess(res, { message: 'Daftar tagihan berhasil diambil.', data: items, meta });
});

export const getBillDetail = asyncHandler(async (req, res) => {
  const data = await getBill(req.user, req.params.id);
  return sendSuccess(res, { message: 'Detail tagihan berhasil diambil.', data });
});

export const postBill = asyncHandler(async (req, res) => {
  const data = await createBill(req.user, req.body || {});
  return sendSuccess(res, { statusCode: 201, message: 'Tagihan berhasil dibuat.', data });
});

export const postGenerateMonthlyBills = asyncHandler(async (req, res) => {
  const data = await generateMonthlyBills(req.user, req.body || {});
  return sendSuccess(res, {
    statusCode: 201,
    message:
      data.createdCount > 0
        ? `${data.createdCount} tagihan bulanan berhasil dibuat (${data.skippedCount} dilewati karena sudah ada).`
        : `Seluruh kamar terisi sudah memiliki tagihan untuk periode ${data.periode.bulanLabel}.`,
    data,
  });
});

export const putBill = asyncHandler(async (req, res) => {
  const data = await updateBill(req.user, req.params.id, req.body || {});
  return sendSuccess(res, { message: 'Tagihan berhasil diperbarui.', data });
});

export const removeBill = asyncHandler(async (req, res) => {
  const data = await deleteBill(req.params.id);
  return sendSuccess(res, { message: 'Tagihan berhasil dihapus.', data });
});

export const patchVerifyBill = asyncHandler(async (req, res) => {
  const data = await verifyPayment(req.user, req.params.id, req.body || {});
  const lunas = data.status === 'LUNAS';
  return sendSuccess(res, {
    message: lunas ? 'Pembayaran diverifikasi lunas.' : 'Bukti pembayaran ditolak.',
    data,
  });
});
