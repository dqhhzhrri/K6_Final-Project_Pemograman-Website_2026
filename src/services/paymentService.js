const BILLS_KEY = 'kostku_bills';

export const BILL_STATUS = {
  UNPAID: 'belum_bayar',
  PENDING: 'menunggu',
  PAID: 'lunas',
  REJECTED: 'ditolak',
};

export const PAYMENT_METHODS = ['qris', 'transfer', 'cash', 'ewallet'];

const SEED_BILLS = [
  {
    id: 'bill-2026-12-tenant-1',
    tenantId: 'tenant-1',
    room: 'A',
    month: 'Desember',
    year: 2026,
    amount: 850000,
    dueDate: '2026-12-05',
    status: BILL_STATUS.UNPAID,
    method: null,
    proofs: [], 
    paidAt: null,
    note: '', 
  },
];

function read() {
  try {
    const data = JSON.parse(localStorage.getItem(BILLS_KEY));
    if (Array.isArray(data)) return data;
  } catch {
    /* data rusak: pakai seed */
  }
  localStorage.setItem(BILLS_KEY, JSON.stringify(SEED_BILLS));
  return SEED_BILLS;
}

function write(bills) {
  localStorage.setItem(BILLS_KEY, JSON.stringify(bills));
}

function update(billId, changes) {
  const bills = read().map((b) => (b.id === billId ? { ...b, ...changes } : b));
  write(bills);
  return bills.find((b) => b.id === billId) ?? null;
}

export function getBills() {
  return read();
}

export function getBillById(billId) {
  return read().find((b) => b.id === billId) ?? null;
}

export function getBillForTenant(tenantId) {
  const mine = read().filter((b) => b.tenantId === tenantId);
  return mine[mine.length - 1] ?? null;
}

export function submitPayment(billId, { method, proofs = [] }) {
  return update(billId, {
    method,
    proofs,
    status: BILL_STATUS.PENDING,
    paidAt: new Date().toISOString(),
    note: '',
  });
}

export function verifyPayment(billId, { approved, note = '' }) {
  return update(billId, {
    status: approved ? BILL_STATUS.PAID : BILL_STATUS.REJECTED,
    note: approved ? '' : note,
  });
}

export function getPendingVerifications() {
  return read().filter((b) => b.status === BILL_STATUS.PENDING);
}

export function resetDemoData() {
  write(SEED_BILLS);
}
