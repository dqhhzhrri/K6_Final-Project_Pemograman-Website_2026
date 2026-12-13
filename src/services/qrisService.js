import { apiGet, apiPost } from './apiClient';
import { BILL_STATUS, formatBill } from './paymentService';
import { emitDataChange } from './dataChangeService';

export async function createQrisPayment(billId) {
  const updated = await apiPost(`/api/tagihan/${billId}/qris`);
  const bill = formatBill(updated);
  emitDataChange();
  return bill.qris || bill;
}

export async function getQrisStatus(billId) {
  const data = await apiGet(`/api/tagihan/${billId}/qris/status`);
  return data || { status: BILL_STATUS.UNPAID };
}

export async function simulateQrisPaid(billId) {
  const updated = await apiPost(`/api/tagihan/${billId}/qris/paid`);
  emitDataChange();
  return formatBill(updated);
}
