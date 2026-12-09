import { BILL_STATUS, getBillById, updateBill, withHistory } from './paymentService.js';

const QRIS_TTL_MS = 15 * 60 * 1000; // 15 menit

function isActive(qris) {
  return !!qris && new Date(qris.expiresAt).getTime() > Date.now();
}

function formatReceiptDate(date) {
  return `${new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date)} WIB`;
}

export async function createQrisPayment(billId) {
  const bill = getBillById(billId);
  if (!bill) throw new Error('Tagihan tidak ditemukan.');
  if (bill.status === BILL_STATUS.PAID) throw new Error('Tagihan ini sudah lunas.');
  if (bill.status === BILL_STATUS.PENDING) {
    throw new Error('Pembayaran sebelumnya masih menunggu verifikasi pemilik.');
  }

  if (bill.status === BILL_STATUS.PENDING_PAYMENT && isActive(bill.qris)) return bill.qris;

  const orderId = `KOSTKU-${bill.id}-${Date.now().toString(36).toUpperCase()}`;
  const qris = {
    orderId,
    qrString: `MOCK-QRIS|${orderId}|${bill.amount}`,
    qrImageUrl: null,
    amount: bill.amount,
    expiresAt: new Date(Date.now() + QRIS_TTL_MS).toISOString(),
  };

  updateBill(billId, {
    method: 'qris',
    status: BILL_STATUS.PENDING_PAYMENT,
    qris,
    proofs: [],
    note: '',
    history: withHistory(bill, { type: 'qris_created', method: 'qris' }),
  });
  return qris;
}

export async function getQrisStatus(billId) {
  const bill = getBillById(billId);
  if (!bill) throw new Error('Tagihan tidak ditemukan.');

  if (bill.status === BILL_STATUS.PENDING_PAYMENT && bill.qris && !isActive(bill.qris)) {
    const updated = updateBill(billId, {
      status: BILL_STATUS.EXPIRED,
      history: withHistory(bill, { type: 'expired', method: 'qris' }),
    });
    return { status: updated.status };
  }
  return { status: bill.status };
}

export async function simulateQrisPaid(billId) {
  const bill = getBillById(billId);
  if (!bill?.qris) throw new Error('QRIS belum dibuat.');
  const now = new Date();
  return updateBill(billId, {
    status: BILL_STATUS.PAID,
    paidAt: now.toISOString(),
    verifiedAt: now.toISOString(),
    note: '',
    history: withHistory(bill, { type: 'paid_qris', method: 'qris' }),
    receipt: {
      date: formatReceiptDate(now),
      reference: bill.qris.orderId,
      source: 'QRIS',
      txType: 'Pembayaran sewa (QRIS)',
      targetBank: 'QRIS KostKu',
    },
  });
}