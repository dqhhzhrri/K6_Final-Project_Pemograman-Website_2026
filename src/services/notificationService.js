import { COMPLAINT_STATUS, getComplaints } from './complaintService.js';
import { getPendingVerifications } from './paymentService.js';
import { DEFAULT_AVATAR, getTenants } from './tenantService.js';

export const NOTIFICATION_TYPE = {
  PAYMENT: 'payment',
  COMPLAINT: 'complaint',
};

const PAYMENT_METHOD_LABELS = {
  transfer: 'Transfer',
  qris: 'QRIS',
  ewallet: 'E-Wallet',
  cash: 'Tunai',
};

function formatRupiah(amount) {
  return `Rp ${new Intl.NumberFormat('id-ID').format(Number(amount) || 0)}`;
}

function truncateText(text, maxLength = 78) {
  const clean = String(text || '').trim();
  if (clean.length <= maxLength) return clean;
  return `${clean.slice(0, maxLength).trimEnd()}...`;
}

export function formatNotificationTime(isoString, now = new Date()) {
  if (!isoString) return 'Baru saja';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Baru saja';

  const diffMs = now.getTime() - date.getTime();
  if (diffMs >= 0) {
    const diffMinutes = Math.floor(diffMs / 60000);
    if (diffMinutes < 1) return 'Baru saja';
    if (diffMinutes < 60) return `${diffMinutes} menit yang lalu`;

    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) return `${diffHours} jam yang lalu`;

    const diffDays = Math.floor(diffHours / 24);
    if (diffDays <= 7) return `${diffDays} hari yang lalu`;
  }

  const day = String(date.getDate()).padStart(2, '0');
  const month = new Intl.DateTimeFormat('id-ID', { month: 'short' }).format(date);
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${day} ${month} ${year} • ${hours}:${minutes}`;
}

function mapPaymentNotification(bill, tenantMap) {
  const tenant = tenantMap.get(bill.tenantId);
  const tenantName = tenant?.name || 'Penghuni Kost';
  const room = tenant?.room || (bill.room ? `Kamar ${bill.room}` : 'Kamar -');
  const methodLabel = PAYMENT_METHOD_LABELS[bill.method] || 'Pembayaran';

  return {
    id: `notif-payment-${bill.id}`,
    type: NOTIFICATION_TYPE.PAYMENT,
    targetId: bill.id,
    route: '/owner/verifikasi',
    tenantName,
    room,
    avatar: tenant?.avatar || DEFAULT_AVATAR,
    description: `${tenantName} (${room}) mengirim bukti ${methodLabel} sebesar ${formatRupiah(
      bill.amount
    )} dan perlu verifikasi.`,
    createdAt: bill.paidAt || bill.dueDate,
    categoryLabel: 'Verifikasi',
  };
}

function mapComplaintNotification(complaint, tenantMap) {
  const tenant = tenantMap.get(complaint.tenantId);
  const tenantName = tenant?.name || 'Penghuni Kost';
  const room =
    tenant?.room || (tenant?.roomCode ? `Kamar ${tenant.roomCode}` : 'Kamar -');

  return {
    id: `notif-complaint-${complaint.id}`,
    type: NOTIFICATION_TYPE.COMPLAINT,
    targetId: complaint.id,
    route: '/owner/komplain',
    tenantName,
    room,
    avatar: tenant?.avatar || DEFAULT_AVATAR,
    description: `${tenantName} (${room}) mengirim komplain: "${truncateText(
      complaint.description
    )}"`,
    createdAt: complaint.createdAt,
    categoryLabel: 'Komplain',
  };
}

export function getOwnerNotifications() {
  const tenants = getTenants();
  const tenantMap = new Map(tenants.map((tenant) => [tenant.id, tenant]));

  const paymentNotifications = getPendingVerifications().map((bill) =>
    mapPaymentNotification(bill, tenantMap)
  );

  const complaintNotifications = getComplaints()
    .filter((complaint) => complaint.status === COMPLAINT_STATUS.PENDING)
    .map((complaint) => mapComplaintNotification(complaint, tenantMap));

  return [...paymentNotifications, ...complaintNotifications].sort((a, b) => {
    const timeA = new Date(a.createdAt || 0).getTime();
    const timeB = new Date(b.createdAt || 0).getTime();
    return timeB - timeA;
  });
}
