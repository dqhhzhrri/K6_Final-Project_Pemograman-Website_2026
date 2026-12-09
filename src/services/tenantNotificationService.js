import { getComplaints } from './complaintService.js';
import { BILL_STATUS, getBillForTenant } from './paymentService.js';

const BILL_TEXT = {
  [BILL_STATUS.UNPAID]: (b) => `Tagihan ${b.month} ${b.year} belum dibayar.`,
  [BILL_STATUS.PAID]: (b) => `Pembayaran ${b.month} ${b.year} sudah diterima.`,
  [BILL_STATUS.REJECTED]: (b) => `Pembayaran ditolak. ${b.note}`,
  [BILL_STATUS.PENDING_PAYMENT]: (b) => `Pembayaran QRIS ${b.month} ${b.year} belum selesai.`,
  [BILL_STATUS.EXPIRED]: (b) => `QRIS ${b.month} ${b.year} kadaluarsa. Buat QR baru untuk membayar.`,
};

export function getTenantNotifications(tenantId) {
  const items = [];
  const bill = getBillForTenant(tenantId);
  if (bill && BILL_TEXT[bill.status]) {
    const last = bill.history?.at(-1)?.at ?? '';
    items.push({ id: `${bill.id}-${bill.status}-${last}`, text: BILL_TEXT[bill.status](bill), to: '/tenant/tagihan' });
  }
  getComplaints()
    .filter((c) => c.tenantId === tenantId && c.response)
    .forEach((c) => items.push({
      id: `${c.id}-${c.status}-${c.respondedAt}`,
      text: `Komplain ${c.status.toLowerCase()}: ${c.response}`,
      to: '/tenant/komplain',
    }));
  return items;
}
