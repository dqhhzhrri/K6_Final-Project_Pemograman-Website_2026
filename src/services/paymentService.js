import { apiGet, apiPatch, apiPost } from './apiClient';
import { emitDataChange } from './dataChangeService';

export const BILL_STATUS = {
  UNPAID: 'belum_bayar',
  PENDING: 'menunggu',
  PAID: 'lunas',
  REJECTED: 'ditolak',
  PENDING_PAYMENT: 'menunggu_pembayaran',
  EXPIRED: 'kadaluarsa',
};

export const PAYMENT_METHODS = ['qris', 'transfer', 'cash', 'ewallet'];
export const MANUAL_PAYMENT_METHODS = ['transfer', 'cash', 'ewallet'];

export function canStartPayment(bill) {
  return (
    !!bill &&
    [BILL_STATUS.UNPAID, BILL_STATUS.REJECTED, BILL_STATUS.EXPIRED, BILL_STATUS.PENDING_PAYMENT].includes(
      bill.status
    )
  );
}

export const METHOD_LABELS = {
  qris: 'QRIS',
  transfer: 'Transfer Bank',
  ewallet: 'E-Wallet',
  cash: 'Tunai (Cash)',
};

export const OWNER_PAYMENT_INFO = {
  ownerName: 'Bu Kos',
  bank: { name: 'BCA', number: '1234567890', holder: 'Bu Kos' },
  ewallets: [
    { name: 'DANA', number: '081234567890' },
    { name: 'OVO', number: '081234567890' },
    { name: 'GoPay', number: '081234567890' },
  ],
};

function toFeStatus(status) {
  switch (status) {
    case 'BELUM_BAYAR':
      return BILL_STATUS.UNPAID;
    case 'MENUNGGU_VERIFIKASI':
      return BILL_STATUS.PENDING;
    case 'DITOLAK':
      return BILL_STATUS.REJECTED;
    case 'LUNAS':
      return BILL_STATUS.PAID;
    default:
      return BILL_STATUS.UNPAID;
  }
}

function toFeMethod(method) {
  const value = String(method || '').toLowerCase();
  if (PAYMENT_METHODS.includes(value)) return value;
  return null;
}

export function formatBill(bill) {
  const status = bill.status
    ? bill.status
    : toFeStatus(bill.statusEnum || bill.status);

  return {
    id: String(bill.billId ?? bill.id),
    billId: bill.billId ?? bill.id,
    tenantId: bill.tenantId ? String(bill.tenantId) : null,
    room: bill.room || '',
    name: bill.name || '',
    month: bill.month,
    year: bill.year,
    amount: bill.amount,
    dueDate: bill.dueDate,
    status,
    method: toFeMethod(bill.method),
    proofs: bill.proofs || [],
    paidAt: bill.paidAt,
    verifiedAt: bill.verifiedAt,
    note: bill.note || '',
    qris: bill.qris || null,
    history: Array.isArray(bill.history) ? bill.history : [],
    receipt: bill.receipt || null,
  };
}

let billsCache = [];
let billsLoadedAt = 0;
const BILLS_CACHE_TTL = 5000;

async function fetchBills({ force = false } = {}) {
  if (force || Date.now() - billsLoadedAt > BILLS_CACHE_TTL) {
    const data = await apiGet('/api/tagihan', { params: { limit: 100 } });
    billsCache = data || [];
    billsLoadedAt = Date.now();
  }
  return billsCache;
}

export async function getBills() {
  const bills = await fetchBills();
  return bills.map(formatBill);
}

export async function getBillById(billId) {
  const bills = await getBills();
  return bills.find((bill) => bill.id === String(billId)) ?? null;
}

export async function getBillForTenant(tenantId) {
  const bills = await getBills();
  return (
    bills
      .filter((bill) => bill.tenantId === String(tenantId))
      .sort((a, b) => String(b.dueDate).localeCompare(String(a.dueDate)))[0] ?? null
  );
}

export async function submitPayment(billId, { method, proofs = [] }) {
  const updated = await apiPost(`/api/tagihan/${billId}/payment`, {
    method,
    proofs,
  });
  billsLoadedAt = 0;
  emitDataChange();
  return formatBill(updated);
}

export async function verifyPayment(billId, { approved, note = '' }) {
  const updated = await apiPatch(`/api/tagihan/${billId}/verify`, {
    approved,
    note,
  }, { admin: true });
  billsLoadedAt = 0;
  emitDataChange();
  return formatBill(updated);
}

export async function getPendingVerifications() {
  const bills = await getBills();
  return bills.filter((bill) => bill.status === BILL_STATUS.PENDING);
}

export function getProofImageUrl(item) {
  const firstProof = Array.isArray(item?.proofs) ? item.proofs[0] : null;
  if (!firstProof) return null;
  if (typeof firstProof === 'string') return firstProof;
  return firstProof.dataUrl || firstProof.url || firstProof.preview || null;
}

export { billsCache };
