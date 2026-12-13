import { apiRequest } from './apiClient.js';

export async function createQrisPayment(billId) {
  const res = await apiRequest(`/api/tagihan/${billId}/qris`);
  return res.data;
}
