import { prisma } from '../../infrastructure/database/prisma.js';
import { HttpError } from '../../presentation/utils/httpError.js';

const PAYMENT_METHOD_LABELS = {
  TRANSFER: 'Transfer',
  QRIS: 'QRIS',
  EWALLET: 'E-Wallet',
  CASH: 'Tunai',
};

function roomLabel(user) {
  return user?.kamar?.nomorKamar || '-';
}

function formatRupiah(amount) {
  return `Rp ${new Intl.NumberFormat('id-ID').format(Number(amount) || 0)}`;
}

function truncateText(text, maxLength = 78) {
  const clean = String(text || '').trim();
  if (clean.length <= maxLength) return clean;
  return `${clean.slice(0, maxLength).trimEnd()}...`;
}

function paymentNotification(bill) {
  const tenant = bill.penghuni || {};
  const method = PAYMENT_METHOD_LABELS[bill.metodeBayar] || 'Pembayaran';
  return {
    id: `notif-payment-${bill.id}`,
    type: 'payment',
    targetId: bill.id,
    route: '/owner/verifikasi',
    tenantName: tenant.nama || 'Penghuni Kost',
    room: `Kamar ${bill.kamar?.nomorKamar || roomLabel(tenant)}`,
    avatar: tenant.avatarUrl || null,
    description: `${tenant.nama || 'Penghuni'} (Kamar ${bill.kamar?.nomorKamar || roomLabel(tenant)}) mengirim bukti ${method} sebesar ${formatRupiah(bill.totalNominal)} dan perlu verifikasi.`,
    createdAt: bill.paidAt?.toISOString() || bill.updatedAt?.toISOString(),
    categoryLabel: 'Verifikasi',
  };
}

function complaintNotification(complaint) {
  const tenant = complaint.penghuni || {};
  return {
    id: `notif-complaint-${complaint.id}`,
    type: 'complaint',
    targetId: complaint.id,
    route: '/owner/komplain',
    tenantName: tenant.nama || 'Penghuni Kost',
    room: `Kamar ${tenant.kamar?.nomorKamar || roomLabel(tenant)}`,
    avatar: tenant.avatarUrl || null,
    description: `${tenant.nama || 'Penghuni'} (Kamar ${tenant.kamar?.nomorKamar || roomLabel(tenant)}) mengirim komplain: "${truncateText(complaint.deskripsi)}"`,
    createdAt: complaint.createdAt?.toISOString(),
    categoryLabel: 'Komplain',
  };
}

function toFeBillStatus(status) {
  switch (status) {
    case 'BELUM_BAYAR':
      return 'belum_bayar';
    case 'MENUNGGU_VERIFIKASI':
      return 'menunggu';
    case 'DITOLAK':
      return 'ditolak';
    case 'LUNAS':
      return 'lunas';
    default:
      return 'belum_bayar';
  }
}

export async function listOwnerNotifications() {
  const [bills, complaints] = await Promise.all([
    prisma.tagihan.findMany({
      where: { status: 'MENUNGGU_VERIFIKASI' },
      include: {
        kamar: { select: { id: true, nomorKamar: true } },
        penghuni: { select: { id: true, nama: true, avatarUrl: true } },
      },
      orderBy: { updatedAt: 'desc' },
    }),
    prisma.komplain.findMany({
      where: { status: 'MENUNGGU' },
      include: {
        penghuni: {
          select: {
            id: true,
            nama: true,
            avatarUrl: true,
            kamar: { select: { id: true, nomorKamar: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  const items = [
    ...bills.map(paymentNotification),
    ...complaints.map(complaintNotification),
  ].sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());

  return items;
}

export async function listTenantNotifications(user) {
  const bill = await prisma.tagihan.findFirst({
    where: { penghuniId: user.id },
    orderBy: [{ tahun: 'desc' }, { bulan: 'desc' }],
  });

  const items = [];
  if (bill) {
    const status = toFeBillStatus(bill.status);
    let text = `Tagihan ${bill.bulanLabel} belum dibayar.`;
    if (status === 'lunas') text = `Pembayaran ${bill.bulanLabel} sudah diterima.`;
    if (status === 'ditolak') text = `Pembayaran ditolak. ${bill.catatanAdmin || ''}`;
    if (status === 'menunggu') text = `Pembayaran ${bill.bulanLabel} sedang diverifikasi.`;
    items.push({
      id: `${bill.id}-${status}`,
      text,
      to: '/tenant/tagihan',
    });
  }

  const responses = await prisma.komplain.findMany({
    where: {
      penghuniId: user.id,
      tanggapan: { not: null },
    },
    orderBy: { respondedAt: 'desc' },
  });

  responses.forEach((complaint) => {
    items.push({
      id: `${complaint.id}-${complaint.status}-${complaint.respondedAt?.toISOString() || ''}`,
      text: `Komplain ${complaint.status.toLowerCase()}: ${complaint.tanggapan}`,
      to: '/tenant/komplain',
    });
  });

  const readNotifications = items.length
    ? await prisma.notificationRead.findMany({
        where: {
          userId: user.id,
          notificationId: { in: items.map((item) => item.id) },
        },
        select: { notificationId: true },
      })
    : [];
  const readIds = new Set(readNotifications.map((item) => item.notificationId));

  return items.map((item) => ({ ...item, read: readIds.has(item.id) }));
}

export async function markTenantNotificationRead(user, notificationId) {
  const id = String(notificationId || '').trim();
  if (!id || id.length > 255) {
    throw new HttpError(400, 'ID notifikasi tidak valid.');
  }

  await prisma.notificationRead.upsert({
    where: {
      userId_notificationId: {
        userId: user.id,
        notificationId: id,
      },
    },
    update: {},
    create: {
      userId: user.id,
      notificationId: id,
    },
  });

  return { notificationId: id, read: true };
}
