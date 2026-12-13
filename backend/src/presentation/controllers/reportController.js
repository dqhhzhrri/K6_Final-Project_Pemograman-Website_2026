import {
  createFinancialTransaction,
  deleteFinancialTransaction,
  getDashboardSummary,
  getMonthlyReport,
  listFinancialTransactions,
} from '../../application/reporting/reportService.js';
import { asyncHandler, sendSuccess } from '../utils/response.js';

export const getSummary = asyncHandler(async (req, res) => {
  const data = await getDashboardSummary(req.user, req.query);
  return sendSuccess(res, {
    message: 'Ringkasan dashboard berhasil diambil.',
    data,
  });
});

export const getReport = asyncHandler(async (req, res) => {
  const data = await getMonthlyReport(req.user, req.query);
  return sendSuccess(res, {
    message: 'Laporan berhasil diambil.',
    data,
  });
});

export const getTransactions = asyncHandler(async (req, res) => {
  const data = await listFinancialTransactions(req.query);
  const { data: transactions, ...meta } = data;
  return sendSuccess(res, {
    message: 'Daftar transaksi keuangan berhasil diambil.',
    data: transactions,
    meta,
  });
});

export const postTransaction = asyncHandler(async (req, res) => {
  const data = await createFinancialTransaction(req.body || {});
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Transaksi keuangan berhasil dicatat.',
    data,
  });
});

export const removeTransaction = asyncHandler(async (req, res) => {
  const data = await deleteFinancialTransaction(req.params.id);
  return sendSuccess(res, {
    message: 'Transaksi keuangan berhasil dihapus.',
    data,
  });
});
