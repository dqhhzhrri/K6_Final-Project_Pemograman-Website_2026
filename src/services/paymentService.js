import { apiRequest } from './apiClient.js';
import { emitDataChange } from './dataChangeService.js';
import { DEFAULT_AVATAR } from './tenantService.js';

export const BILL_STATUS = {
  UNPAID: 'belum_bayar',
  PENDING: 'menunggu',
  PAID: 'lunas',
  REJECTED: 'ditolak',
  PENDING_PAYMENT: 'menunggu_pembayaran',
  EXPIRED: 'kadaluarsa',
};

export const PAYMENT_METHODS = ['qris', 'transfer', 'cash', 'ewallet'];

export const METHOD_LABELS = {
  qris: 'QRIS',
  transfer: 'Transfer Bank',
  ewallet: 'E-Wallet',
  cash: 'Tunai (Cash)',
};

export let OWNER_PAYMENT_INFO = {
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

const DB_TO_FE_STATUS = {
  BELUM_BAYAR: BILL_STATUS.UNPAID,
  MENUNGGU_VERIFIKASI: BILL_STATUS.PENDING,
  LUNAS: BILL_STATUS.PAID,
  DITOLAK: BILL_STATUS.REJECTED,
};

const LOG_ACTION_TO_TYPE = {
  UPLOAD_BUKTI: 'submitted',
  SETUJUI_LUNAS: 'approved',
  TOLAK_BUKTI: 'rejected',
};

let billsCache = [];

function formatReceiptDate(isoValue) {
  if (!isoValue) return 'Tanggal tidak tersedia';
  return `${new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(isoValue))} WIB`;
}

function mapApiBill(bill) {
  const monthIdx = Math.max(0, Math.min(11, (Number(bill.bulan) || 1) - 1));
  const method = bill.metodeBayar ? String(bill.metodeBayar).toLowerCase() : null;
  const rawLogs = Array.isArray(bill.history)
    ? bill.history
    : Array.isArray(bill.log)
      ? bill.log
      : [];

  const history = rawLogs
    .filter((entry) => LOG_ACTION_TO_TYPE[entry.aksi])
    .map((entry) => ({
      type: LOG_ACTION_TO_TYPE[entry.aksi],
      method,
      note: entry.aksi === 'TOLAK_BUKTI' ? entry.keterangan : '',
      at: entry.createdAt,
    }));

  const dueDate = bill.jatuhTempo
    ? String(bill.jatuhTempo).slice(0, 10)
    : `${bill.tahun}-${String(bill.bulan || 1).padStart(2, '0')}-05`;

  return {
    id: bill.id,
    kodeInvoice: bill.kodeInvoice,
    tenantId: bill.penghuniId ?? bill.penghuni?.id ?? null,
    tenantName: bill.penghuni?.nama || 'Penghuni',
    tenantAvatar: bill.penghuni?.avatarUrl || DEFAULT_AVATAR,
    room: bill.kamar?.nomorKamar || '-',
    month: MONTH_NAMES[monthIdx],
    year: bill.tahun,
    amount: Number(bill.totalNominal) || 0,
    dueDate,
    status: DB_TO_FE_STATUS[bill.status] || BILL_STATUS.UNPAID,
    method,
    proofs: Array.isArray(bill.buktiBayarUrls) ? bill.buktiBayarUrls : [],
    paidAt: bill.paidAt || null,
    verifiedAt: bill.verifiedAt || null,
    note: bill.catatanAdmin || '',
    detailItem: bill.detailItem || [],
    history,
    receipt: bill.paidAt
      ? {
          date: formatReceiptDate(bill.paidAt),
          reference: bill.kodeInvoice || `INV-${bill.id}`,
          source: (bill.penghuni?.nama || 'Penghuni').toUpperCase(),
          txType: 'Pembayaran sewa',
          targetBank: 'KostKu',
        }
      : null,
  };
}

export function setBillsCache(apiBills = []) {
  billsCache = Array.isArray(apiBills) ? apiBills.map(mapApiBill) : [];
}

export function setOwnerPaymentInfoCache(info) {
  if (!info) return;
  OWNER_PAYMENT_INFO = {
    ownerName: info.ownerName || OWNER_PAYMENT_INFO.ownerName,
    bank: info.bank?.number ? info.bank : OWNER_PAYMENT_INFO.bank,
    ewallets:
      Array.isArray(info.ewallets) && info.ewallets.length > 0
        ? info.ewallets
        : OWNER_PAYMENT_INFO.ewallets,
  };
}

export function clearBillsCache() {
  billsCache = [];
}

export function canStartPayment(bill) {
  return (
    !!bill &&
    [
      BILL_STATUS.UNPAID,
      BILL_STATUS.REJECTED,
      BILL_STATUS.EXPIRED,
      BILL_STATUS.PENDING_PAYMENT,
    ].includes(bill.status)
  );
}

export function getReuploadPath(bill) {
  if (bill?.method && PAYMENT_METHODS.includes(bill.method)) {
    return `/tenant/pembayaran/bukti?metode=${bill.method}`;
  }
  return '/tenant/pembayaran';
}

export function getBills() {
  return billsCache;
}

export function getBillById(billId) {
  return billsCache.find((bill) => String(bill.id) === String(billId)) ?? null;
}

export function getBillForTenant(tenantId) {
  return (
    billsCache
      .filter((bill) => String(bill.tenantId) === String(tenantId))
      .sort((a, b) => b.dueDate.localeCompare(a.dueDate))[0] ?? null
  );
}

export async function refreshBills() {
  const res = await apiRequest('/api/tagihan?limit=100');
  setBillsCache(res.data);
  emitDataChange();
  return billsCache;
}

export async function submitPayment(billId, { method, files = [] }) {
  if (!PAYMENT_METHODS.includes(method)) {
    throw new Error('Metode pembayaran tidak valid.');
  }

  const formData = new FormData();
  formData.append('method', method.toUpperCase());
  for (const file of files) {
    formData.append('proofs', file);
  }

  const res = await apiRequest(`/api/tagihan/${billId}/upload-bukti`, {
    method: 'POST',
    body: formData,
    isFormData: true,
  });

  const updated = mapApiBill(res.data);
  billsCache = billsCache.map((b) => (String(b.id) === String(updated.id) ? updated : b));
  emitDataChange();
  return updated;
}

export async function verifyPayment(billId, { approved, note = '' }) {
  const res = await apiRequest(`/api/tagihan/${billId}/verifikasi`, {
    method: 'PATCH',
    requireAdminKey: true,
    body: {
      keputusan: approved ? 'SETUJUI' : 'TOLAK',
      catatan: approved ? '' : note || 'Bukti pembayaran tidak valid',
    },
  });

  const updated = mapApiBill(res.data);
  billsCache = billsCache.map((b) => (String(b.id) === String(updated.id) ? updated : b));
  emitDataChange();
  return updated;
}

export function getProofImageUrl(item) {
  const firstProof = Array.isArray(item?.proofs) ? item.proofs[0] : null;
  if (!firstProof) return null;
  if (typeof firstProof === 'string') return firstProof;
  return firstProof.dataUrl || firstProof.url || firstProof.preview || null;
}

export function getPendingVerifications() {
  return billsCache.filter((bill) => bill.status === BILL_STATUS.PENDING);
}

export function withHistory(bill, entry) {
  return [...(bill.history ?? []), { ...entry, at: new Date().toISOString() }];
}

export function updateBill(billId, changes) {
  const existing = getBillById(billId);
  if (!existing) throw new Error('Tagihan tidak ditemukan.');
  const updated = { ...existing, ...changes };
  billsCache = billsCache.map((b) => (String(b.id) === String(billId) ? updated : b));
  emitDataChange();
  return updated;
}

export async function resetDemoData() {
  await refreshBills();
}
