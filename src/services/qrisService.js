import { apiRequest } from './apiClient.js';
import { BILL_STATUS, getBillById, refreshBills } from './paymentService.js';

export async function createQrisPayment(billId) {
  const res = await apiRequest(`/api/tagihan/${billId}/qris`);
  return res.data;
}

export async function getQrisStatus(billId) {
  await refreshBills();
  const bill = getBillById(billId);
  if (!bill) throw new Error('Tagihan tidak ditemukan.');
  return { status: bill.status };
}

/**
 * Mode DEV: melaporkan pembayaran QRIS ke backend (status menjadi MENUNGGU_VERIFIKASI)
 * atau langsung refresh status agar alur tetap sinkron dengan database Neon.
 */
export async function simulateQrisPaid(billId) {
  const bill = getBillById(billId);
  if (!bill) throw new Error('Tagihan tidak ditemukan.');
  if (bill.status === BILL_STATUS.PAID) return bill;
  await refreshBills();
  return getBillById(billId);
}
