import { prisma } from '../../infrastructure/database/prisma.js';

/**
 * Bentuk item mengikuti service FE yang digantikan:
 *  - Owner  (notificationService.js)       : {id,type,targetId,route,tenantName,room,avatar,description,createdAt,categoryLabel}
 *  - Tenant (tenantNotificationService.js) : {id,text,to}
 */

const METHOD_LABELS = { TRANSFER: 'Transfer', QRIS: 'QRIS', EWALLET: 'E-Wallet', CASH: 'Tunai' };

const rupiah = (n) => `Rp ${new Intl.NumberFormat('id-ID').format(Number(n) || 0)}`;

function truncate(text, max = 78) {
  const clean = String(text || '').trim();
  return clean.length <= max ? clean : `${clean.slice(0, max).trimEnd()}...`;
}

const byTimeDesc = (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0);

/** Admin: pembayaran MENUNGGU_VERIFIKASI + komplain MENUNGGU. Hilang otomatis saat status berubah. */
async function getOwnerNotifications() {
  const [billCount, complaintCount, bills, complaints] = await Promise.all([
    prisma.tagihan.count({ where: { status: 'MENUNGGU_VERIFIKASI' } }),
    prisma.komplain.count({ where: { status: 'MENUNGGU' } }),
    prisma.tagihan.findMany({
      where: { status: 'MENUNGGU_VERIFIKASI' },
      orderBy: { paidAt: 'desc' },
      take: 50,
      select: {
        id: true,
        totalNominal: true,
        metodeBayar: true,
        paidAt: true,
        updatedAt: true,
        kamar: { select: { nomorKamar: true } },
        penghuni: { select: { nama: true, avatarUrl: true } },
      },
    }),
    prisma.komplain.findMany({
      where: { status: 'MENUNGGU' },
      orderBy: { createdAt: 'desc' },
      take: 50,
      select: {
        id: true,
        deskripsi: true,
        createdAt: true,
        penghuni: { select: { nama: true, avatarUrl: true, kamar: { select: { nomorKamar: true } } } },
      },
    }),
  ]);

  const items = [
    ...bills.map((b) => {
      const name = b.penghuni?.nama || 'Penghuni Kost';
      const room = `Kamar ${b.kamar?.nomorKamar ?? '-'}`;
      const method = METHOD_LABELS[b.metodeBayar] || 'Pembayaran';
      return {
        id: `notif-payment-${b.id}`,
        type: 'payment',
        targetId: b.id,
        route: '/owner/verifikasi',
        tenantName: name,
        room,
        avatar: b.penghuni?.avatarUrl ?? null, // null -> FE memakai DEFAULT_AVATAR
        description: `${name} (${room}) mengirim bukti ${method} sebesar ${rupiah(b.totalNominal)} dan perlu verifikasi.`,
        createdAt: b.paidAt ?? b.updatedAt,
        categoryLabel: 'Verifikasi',
      };
    }),
    ...complaints.map((c) => {
      const name = c.penghuni?.nama || 'Penghuni Kost';
      const room = `Kamar ${c.penghuni?.kamar?.nomorKamar ?? '-'}`;
      return {
        id: `notif-complaint-${c.id}`,
        type: 'complaint',
        targetId: c.id,
        route: '/owner/komplain',
        tenantName: name,
        room,
        avatar: c.penghuni?.avatarUrl ?? null,
        description: `${name} (${room}) mengirim komplain: "${truncate(c.deskripsi)}"`,
        createdAt: c.createdAt,
        categoryLabel: 'Komplain',
      };
    }),
  ].sort(byTimeDesc);

  return {
    role: 'ADMIN',
    total: billCount + complaintCount,
    jumlahPembayaran: billCount,
    jumlahKomplain: complaintCount,
    items,
  };
}

const TENANT_BILL_TEXT = {
  BELUM_BAYAR: (b) => `Tagihan ${b.bulanLabel} belum dibayar.`,
  LUNAS: (b) => `Pembayaran ${b.bulanLabel} sudah diterima.`,
  DITOLAK: (b) => `Pembayaran ditolak. ${b.catatanAdmin ?? ''}`.trim(),
  // MENUNGGU_VERIFIKASI sengaja tanpa notifikasi (sama seperti FE)
};

/** Penghuni: status tagihan terbaru miliknya + balasan komplain. */
async function getTenantNotifications(user) {
  const [bill, complaints] = await Promise.all([
    prisma.tagihan.findFirst({
      where: { penghuniId: user.id },
      orderBy: [{ tahun: 'desc' }, { bulan: 'desc' }, { id: 'desc' }],
      include: { log: { orderBy: { createdAt: 'desc' }, take: 1 } },
    }),
    prisma.komplain.findMany({
      where: { penghuniId: user.id, tanggapan: { not: null } },
      orderBy: { respondedAt: 'desc' },
    }),
  ]);

  const items = [];
  if (bill && TENANT_BILL_TEXT[bill.status]) {
    const lastAt = bill.log?.[0]?.createdAt?.toISOString?.() ?? '';
    items.push({
      id: `${bill.id}-${bill.status}-${lastAt}`,
      text: TENANT_BILL_TEXT[bill.status](bill),
      to: '/tenant/tagihan',
    });
  }
  for (const c of complaints) {
    items.push({
      id: `${c.id}-${c.status}-${c.respondedAt?.toISOString?.() ?? ''}`,
      text: `Komplain ${c.status.toLowerCase()}: ${c.tanggapan}`,
      to: '/tenant/komplain',
    });
  }

  return { role: 'PENGHUNI', total: items.length, items };
}

/** GET /api/notifikasi — otomatis menyesuaikan role. */
export function getNotifications(user) {
  return user.role === 'ADMIN' ? getOwnerNotifications() : getTenantNotifications(user);
}
