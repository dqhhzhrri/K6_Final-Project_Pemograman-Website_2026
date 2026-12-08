import { emitDataChange } from './dataChangeService.js';

const BILLS_KEY = 'kostku_bills';
const TENANTS_KEY = 'kostku_tenants';

export const BILL_STATUS = {
  UNPAID: 'belum_bayar',
  PENDING: 'menunggu',
  PAID: 'lunas',
  REJECTED: 'ditolak',
};

export const PAYMENT_METHODS = ['qris', 'transfer', 'cash', 'ewallet'];

export const METHOD_LABELS = {
  qris: 'QRIS',
  transfer: 'Transfer Bank',
  ewallet: 'E-Wallet',
  cash: 'Tunai (Cash)',
};

// data dummy 
export const OWNER_PAYMENT_INFO = {
  ownerName: 'Bu Kos',
  bank: { name: 'BCA', number: '1234567890', holder: 'Bu Kos' },
  ewallets: [
    { name: 'DANA', number: '081234567890' },
    { name: 'OVO', number: '081234567890' },
    { name: 'GoPay', number: '081234567890' },
  ],
};

const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

function createSeedBills() {
  const today = new Date();
  const year = today.getFullYear();
  const monthIndex = today.getMonth();
  const month = String(monthIndex + 1).padStart(2, '0');
  const submittedAt = new Date(year, monthIndex, 1, 9, 0).toISOString();
  const demoTenants = [
    { tenantId: 'tenant-1', room: 'A', name: 'Einstein', method: 'transfer' },
    { tenantId: 'tenant-2', room: 'B', name: 'Steven', method: 'transfer' },
    { tenantId: 'tenant-3', room: 'E', name: 'Nikola', method: 'qris' },
  ];

  let liveTenantIds = new Set(demoTenants.map((tenant) => tenant.tenantId));
  const savedTenants = localStorage.getItem(TENANTS_KEY);
  if (savedTenants !== null) {
    try {
      const tenants = JSON.parse(savedTenants);
      if (Array.isArray(tenants)) {
        liveTenantIds = new Set(tenants.map((tenant) => tenant.id));
      }
    } catch {
      liveTenantIds = new Set();
    }
  }

  return demoTenants.filter((tenant) => liveTenantIds.has(tenant.tenantId)).map((tenant, index) => ({
    id: `bill-${year}-${month}-${tenant.tenantId}`,
    tenantId: tenant.tenantId,
    room: tenant.room,
    month: MONTH_NAMES[monthIndex],
    year,
    amount: 1500000,
    dueDate: `${year}-${month}-01`,
    status: BILL_STATUS.PENDING,
    method: tenant.method,
    proofs: [],
    paidAt: submittedAt,
    verifiedAt: null,
    note: '',
    history: [],
    receipt: {
      date: `${String(index + 1).padStart(2, '0')} ${MONTH_NAMES[monthIndex]} ${year} | 09:00 WIB`,
      reference: `DEMO-${year}${month}-${String(index + 1).padStart(4, '0')}`,
      source: `${tenant.name.toUpperCase()} (DEMO)`,
      txType: 'Pembayaran sewa',
      targetBank: 'KostKu',
    },
  }));
}

function read() {
  try {
    const data = JSON.parse(localStorage.getItem(BILLS_KEY));
    if (Array.isArray(data)) return data;
  } catch {
    // Invalid saved data is replaced with demo bills.
  }
  const seed = createSeedBills();
  localStorage.setItem(BILLS_KEY, JSON.stringify(seed));
  return seed;
}

function write(bills) {
  localStorage.setItem(BILLS_KEY, JSON.stringify(bills));
}

function getLiveTenantIds() {
  const raw = localStorage.getItem(TENANTS_KEY);
  if (raw === null) return null;
  try {
    const tenants = JSON.parse(raw);
    return Array.isArray(tenants)
      ? new Set(tenants.map((tenant) => tenant.id))
      : null;
  } catch {
    return null;
  }
}

function updateTenantPaymentStatus(tenantId, status) {
  let tenants;
  try {
    tenants = JSON.parse(localStorage.getItem(TENANTS_KEY));
  } catch {
    return;
  }
  if (!Array.isArray(tenants)) return;

  const tenantStatus =
    status === BILL_STATUS.PAID
      ? 'Lunas'
      : status === BILL_STATUS.PENDING
        ? 'Menunggu Verifikasi'
        : 'Belum Lunas';
  localStorage.setItem(
    TENANTS_KEY,
    JSON.stringify(
      tenants.map((tenant) =>
        tenant.id === tenantId ? { ...tenant, status: tenantStatus } : tenant
      )
    )
  );
}

function update(billId, changes) {
  const bills = read();
  const existing = bills.find((bill) => bill.id === billId);
  if (!existing) throw new Error('Tagihan tidak ditemukan.');
  const updated = { ...existing, ...changes };
  write(bills.map((bill) => (bill.id === billId ? updated : bill)));
  updateTenantPaymentStatus(updated.tenantId, updated.status);
  emitDataChange();
  return updated;
}

export function getBills() {
  const liveTenantIds = getLiveTenantIds();
  const bills = read();
  return liveTenantIds
    ? bills.filter((bill) => liveTenantIds.has(bill.tenantId))
    : bills;
}

export function getBillById(billId) {
  return getBills().find((bill) => bill.id === billId) ?? null;
}

export function getBillForTenant(tenantId) {
  return (
    getBills()
      .filter((bill) => bill.tenantId === tenantId)
      .sort((a, b) => b.dueDate.localeCompare(a.dueDate))[0] ?? null
  );
}

export function createBillForTenant({ tenantId, room, amount, date = new Date() }) {
  const year = date.getFullYear();
  const monthIndex = date.getMonth();
  const month = String(monthIndex + 1).padStart(2, '0');
  const id = `bill-${year}-${month}-${tenantId}`;
  const bills = read();
  const existing = bills.find((bill) => bill.id === id);
  if (existing) return existing;

  const bill = {
    id,
    tenantId,
    room,
    month: MONTH_NAMES[monthIndex],
    year,
    amount: Number(amount),
    dueDate: `${year}-${month}-01`,
    status: BILL_STATUS.UNPAID,
    method: null,
    proofs: [],
    paidAt: null,
    verifiedAt: null,
    note: '',
    history: [],
    receipt: null,
  };
  write([...bills, bill]);
  emitDataChange();
  return bill;
}

export function deleteBillsForTenant(tenantId) {
  write(read().filter((bill) => bill.tenantId !== tenantId));
  emitDataChange();
}

function withHistory(bill, entry) {
  return [...(bill.history ?? []), { ...entry, at: new Date().toISOString() }];
}

// Penghuni: kirim pembayaran. Status jadi "menunggu" sampai pemilik memverifikasi.
export function submitPayment(billId, { method, proofs = [] }) {
  const bill = getBillById(billId);
  if (!bill) return null;
  return update(billId, {
    method,
    proofs,
    status: BILL_STATUS.PENDING,
    paidAt: new Date().toISOString(),
    note: '',
    history: withHistory(bill, { type: 'submitted', method }),
  });
}

// Pemilik: konfirmasi pembayaran. Status jadi "lunas" atau "ditolak" sesuai keputusan pemilik. 
export function verifyPayment(billId, { approved, note = '' }) {
  const bill = getBillById(billId);
  if (!bill) return null;
  return update(billId, {
    status: approved ? BILL_STATUS.PAID : BILL_STATUS.REJECTED,
    note: approved ? '' : note,
    history: withHistory(bill, {
      type: approved ? 'approved' : 'rejected',
      note: approved ? '' : note,
    }),
  });
}

export function getPendingVerifications() {
  return getBills().filter((bill) => bill.status === BILL_STATUS.PENDING);
}

export function resetDemoData() {
  write(createSeedBills());
  emitDataChange();
}
