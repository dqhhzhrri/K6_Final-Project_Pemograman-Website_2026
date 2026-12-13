import { prisma } from '../../infrastructure/database/prisma.js';
import {
  BILL_STATUS,
  assertEditable,
  buildInvoiceCode,
  buildPeriodLabel,
  calculateTotalNominal,
  normalizeBillStatus,
  normalizeDetailItems,
} from '../../domain/payment/billPolicy.js';
import { normalizePaymentMethod } from '../../domain/transfer/paymentMethod.js';
import { HttpError } from '../../presentation/utils/httpError.js';
import {
  billDetailInclude,
  billListInclude,
  loadBillForUser,
  parseId,
  serializeBill,
} from './billShared.js';

const TX_OPTIONS = { maxWait: 10_000, timeout: 15_000 };

// Whitelist kolom pengurutan (mencegah sortBy sembarang masuk ke Prisma)
const SORT_BUILDERS = {
  createdAt: (dir) => [{ createdAt: dir }],
  jatuhTempo: (dir) => [{ jatuhTempo: dir }],
  totalNominal: (dir) => [{ totalNominal: dir }],
  status: (dir) => [{ status: dir }],
  kodeInvoice: (dir) => [{ kodeInvoice: dir }],
  periode: (dir) => [{ tahun: dir }, { bulan: dir }],
  bulan: (dir) => [{ tahun: dir }, { bulan: dir }],
  tahun: (dir) => [{ tahun: dir }, { bulan: dir }],
  nomorKamar: (dir) => [{ kamar: { nomorKamar: dir } }],
  namaPenghuni: (dir) => [{ penghuni: { nama: dir } }],
};

function parseMonth(value) {
  const m = Number(value);
  if (!Number.isInteger(m) || m < 1 || m > 12) {
    throw new HttpError(400, 'Parameter bulan harus angka 1 sampai 12.');
  }
  return m;
}

function parseYear(value) {
  const y = Number(value);
  if (!Number.isInteger(y) || y < 2000 || y > 2200) {
    throw new HttpError(400, 'Parameter tahun tidak valid.');
  }
  return y;
}

/**
 * GET /api/tagihan — endpoint daftar utama (search, filter, sort, pagination).
 * Penghuni otomatis dibatasi ke tagihan miliknya (anti-IDOR).
 */
export async function listBills(user, query = {}) {
  const { search = '', status, bulan, tahun, sortBy = 'createdAt', order = 'desc' } = query;

  const where = {};
  if (user.role !== 'ADMIN') where.penghuniId = user.id;

  if (status !== undefined && String(status).trim() !== '') {
    const normalized = normalizeBillStatus(status);
    if (!normalized) {
      throw new HttpError(400, `Status tidak valid. Pilih: ${Object.values(BILL_STATUS).join(', ')}.`);
    }
    where.status = normalized;
  }
  const metode = query.metode ?? query.method;
  if (metode !== undefined && String(metode).trim() !== '') {
    where.metodeBayar = normalizePaymentMethod(metode);
  }
  if (bulan !== undefined && String(bulan).trim() !== '') where.bulan = parseMonth(bulan);
  if (tahun !== undefined && String(tahun).trim() !== '') where.tahun = parseYear(tahun);

  const q = String(search ?? '').trim();
  if (q) {
    where.OR = [
      { kodeInvoice: { contains: q, mode: 'insensitive' } },
      { bulanLabel: { contains: q, mode: 'insensitive' } },
      { kamar: { nomorKamar: { contains: q, mode: 'insensitive' } } },
      { penghuni: { nama: { contains: q, mode: 'insensitive' } } },
    ];
  }

  const sortKey = String(sortBy);
  if (!Object.hasOwn(SORT_BUILDERS, sortKey)) {
    throw new HttpError(400, `sortBy tidak valid. Pilih: ${Object.keys(SORT_BUILDERS).join(', ')}.`);
  }
  const direction = String(order).toLowerCase();
  if (direction !== 'asc' && direction !== 'desc') {
    throw new HttpError(400, 'order harus "asc" atau "desc".');
  }
  const orderBy = [...SORT_BUILDERS[sortKey](direction), { id: 'desc' }]; // tie-breaker agar pagination stabil

  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 10));

  const [total, bills] = await Promise.all([
    prisma.tagihan.count({ where }),
    prisma.tagihan.findMany({
      where,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
      include: billListInclude,
    }),
  ]);

  return {
    items: bills.map(serializeBill),
    meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

/** GET /api/tagihan/:id — include kamar, detailItem, log (history). */
export async function getBill(user, id) {
  const bill = await loadBillForUser(user, id, billDetailInclude);
  return serializeBill(bill);
}

/** POST /api/tagihan — buat tagihan induk + detail; totalNominal dihitung backend. */
export async function createBill(admin, body = {}) {
  const now = new Date();
  const bulan = body.bulan !== undefined ? parseMonth(body.bulan) : now.getMonth() + 1;
  const tahun = body.tahun !== undefined ? parseYear(body.tahun) : now.getFullYear();

  // Cari kamar (by id atau nomorKamar)
  let kamar = null;
  if (body.kamarId !== undefined) {
    kamar = await prisma.kamar.findUnique({
      where: { id: parseId(body.kamarId, 'ID kamar') },
      include: { penghuni: { select: { id: true, tanggalJatuhTempo: true } } },
    });
  } else if (body.nomorKamar) {
    kamar = await prisma.kamar.findUnique({
      where: { nomorKamar: String(body.nomorKamar).trim().toUpperCase() },
      include: { penghuni: { select: { id: true, tanggalJatuhTempo: true } } },
    });
  } else {
    throw new HttpError(400, 'kamarId atau nomorKamar wajib diisi.');
  }
  if (!kamar) throw new HttpError(404, 'Kamar tidak ditemukan.');

  // Penghuni: dari body (mis. calon penghuni aktivasi sewa) atau penghuni kamar saat ini
  let penghuni = kamar.penghuni;
  if (body.penghuniId !== undefined) {
    const found = await prisma.user.findUnique({
      where: { id: parseId(body.penghuniId, 'ID penghuni') },
      select: { id: true, role: true, tanggalJatuhTempo: true },
    });
    if (!found || found.role !== 'PENGHUNI') {
      throw new HttpError(404, 'Penghuni tidak ditemukan.');
    }
    penghuni = found;
  }

  const bulanLabel = buildPeriodLabel(bulan, tahun);
  const items =
    Array.isArray(body.detailItem) && body.detailItem.length > 0
      ? normalizeDetailItems(body.detailItem)
      : [{ keterangan: `Sewa Kamar ${kamar.nomorKamar} (${bulanLabel})`, jumlah: kamar.hargaDasar }];
  const totalNominal = calculateTotalNominal(items);

  let jatuhTempo;
  if (body.jatuhTempo) {
    jatuhTempo = new Date(body.jatuhTempo);
    if (Number.isNaN(jatuhTempo.getTime())) {
      throw new HttpError(400, 'Format jatuhTempo tidak valid.');
    }
  } else {
    jatuhTempo = new Date(tahun, bulan - 1, penghuni?.tanggalJatuhTempo ?? 5);
  }

  const kodeInvoice = buildInvoiceCode({ tahun, bulan, nomorKamar: kamar.nomorKamar });

  const created = await prisma.$transaction(async (tx) => {
    // Lock kamar untuk mencegah 2 request bersamaan membuat tagihan ganda di periode yang sama
    await tx.$queryRaw`SELECT id FROM "Kamar" WHERE id = ${kamar.id} FOR UPDATE`;

    const existingPeriod = await tx.tagihan.findFirst({
      where: { kamarId: kamar.id, bulan, tahun },
      select: { id: true, kodeInvoice: true },
    });
    if (existingPeriod) {
      throw new HttpError(
        409,
        `Tagihan untuk Kamar ${kamar.nomorKamar} periode ${bulanLabel} sudah ada (${existingPeriod.kodeInvoice}).`
      );
    }

    const duplicate = await tx.tagihan.findUnique({ where: { kodeInvoice }, select: { id: true } });
    if (duplicate) {
      throw new HttpError(409, `Tagihan ${kodeInvoice} sudah ada untuk periode ini.`);
    }

    return tx.tagihan.create({
      data: {
        kodeInvoice,
        bulan,
        bulanLabel,
        tahun,
        jatuhTempo,
        totalNominal,
        status: BILL_STATUS.BELUM_BAYAR,
        buktiBayarUrls: [],
        isAktivasiSewa: Boolean(body.isAktivasiSewa),
        kamarId: kamar.id,
        penghuniId: penghuni?.id ?? null,
        detailItem: { create: items },
        log: {
          create: [
            {
              aksi: 'BUAT_TAGIHAN',
              statusLama: '-',
              statusBaru: BILL_STATUS.BELUM_BAYAR,
              keterangan: `Tagihan ${kodeInvoice} dibuat`,
              actorId: admin.id,
            },
          ],
        },
      },
      include: billDetailInclude,
    });
  }, TX_OPTIONS);

  return serializeBill(created);
}

/**
 * POST /api/tagihan/generate-bulanan
 * Membuat tagihan sewa bulanan secara otomatis untuk seluruh kamar terisi pada periode (bulan, tahun).
 * Idempotent: kamar yang sudah memiliki tagihan di periode tersebut otomatis dilewati (tidak duplikat).
 */
export async function generateMonthlyBills(admin, body = {}) {
  const now = new Date();
  const bulan = body.bulan !== undefined ? parseMonth(body.bulan) : now.getMonth() + 1;
  const tahun = body.tahun !== undefined ? parseYear(body.tahun) : now.getFullYear();
  const bulanLabel = buildPeriodLabel(bulan, tahun);

  const occupiedRooms = await prisma.kamar.findMany({
    where: {
      OR: [{ penghuniId: { not: null } }, { terisi: { gt: 0 } }],
    },
    orderBy: { nomorKamar: 'asc' },
    include: {
      penghuni: { select: { id: true, nama: true, tanggalJatuhTempo: true } },
    },
  });

  if (occupiedRooms.length === 0) {
    throw new HttpError(400, 'Belum ada kamar terisi untuk dibuatkan tagihan bulanan.');
  }

  const created = [];
  const skipped = [];

  await prisma.$transaction(async (tx) => {
    for (const kamar of occupiedRooms) {
      await tx.$queryRaw`SELECT id FROM "Kamar" WHERE id = ${kamar.id} FOR UPDATE`;

      const existingPeriod = await tx.tagihan.findFirst({
        where: { kamarId: kamar.id, bulan, tahun },
        select: { id: true, kodeInvoice: true },
      });
      if (existingPeriod) {
        skipped.push({
          nomorKamar: kamar.nomorKamar,
          alasan: `Tagihan ${existingPeriod.kodeInvoice} sudah ada`,
        });
        continue;
      }

      const kodeInvoice = buildInvoiceCode({ tahun, bulan, nomorKamar: kamar.nomorKamar });
      const dueDay = Math.min(28, Math.max(1, kamar.penghuni?.tanggalJatuhTempo ?? 5));
      const jatuhTempo = new Date(tahun, bulan - 1, dueDay);
      const items = [
        { keterangan: `Sewa Kamar ${kamar.nomorKamar} (${bulanLabel})`, jumlah: kamar.hargaDasar },
      ];
      const totalNominal = calculateTotalNominal(items);

      const bill = await tx.tagihan.create({
        data: {
          kodeInvoice,
          bulan,
          bulanLabel,
          tahun,
          jatuhTempo,
          totalNominal,
          status: BILL_STATUS.BELUM_BAYAR,
          buktiBayarUrls: [],
          isAktivasiSewa: false,
          kamarId: kamar.id,
          penghuniId: kamar.penghuni?.id ?? null,
          detailItem: { create: items },
          log: {
            create: [
              {
                aksi: 'BUAT_TAGIHAN',
                statusLama: '-',
                statusBaru: BILL_STATUS.BELUM_BAYAR,
                keterangan: `Tagihan bulanan otomatis ${kodeInvoice} dibuat`,
                actorId: admin.id,
              },
            ],
          },
        },
        include: billDetailInclude,
      });

      created.push(serializeBill(bill));
    }
  }, TX_OPTIONS);

  return {
    periode: { bulan, tahun, bulanLabel },
    createdCount: created.length,
    skippedCount: skipped.length,
    created,
    skipped,
  };
}

/** PUT /api/tagihan/:id — hanya saat BELUM_BAYAR. Rincian diganti total & nominal dihitung ulang. */
export async function updateBill(admin, id, body = {}) {
  const billId = parseId(id);
  const existing = await prisma.tagihan.findUnique({ where: { id: billId } });
  if (!existing) throw new HttpError(404, 'Tagihan tidak ditemukan.');
  assertEditable(existing.status);

  const data = {};
  let items = null;

  if (body.detailItem !== undefined) {
    items = normalizeDetailItems(body.detailItem);
    data.totalNominal = calculateTotalNominal(items);
  }
  if (body.jatuhTempo !== undefined) {
    const d = new Date(body.jatuhTempo);
    if (Number.isNaN(d.getTime())) throw new HttpError(400, 'Format jatuhTempo tidak valid.');
    data.jatuhTempo = d;
  }
  if (body.isAktivasiSewa !== undefined) {
    data.isAktivasiSewa = Boolean(body.isAktivasiSewa);
  }
  if (Object.keys(data).length === 0) {
    throw new HttpError(400, 'Tidak ada data yang diubah. Kirim detailItem, jatuhTempo, atau isAktivasiSewa.');
  }

  await prisma.$transaction(async (tx) => {
    // updateMany + filter status = guard agar tidak menimpa tagihan yang baru saja berubah status
    const res = await tx.tagihan.updateMany({
      where: { id: billId, status: BILL_STATUS.BELUM_BAYAR },
      data,
    });
    if (res.count !== 1) {
      throw new HttpError(409, 'Status tagihan sudah berubah. Muat ulang data lalu coba lagi.');
    }
    if (items) {
      await tx.detailTagihan.deleteMany({ where: { tagihanId: billId } });
      await tx.detailTagihan.createMany({ data: items.map((it) => ({ ...it, tagihanId: billId })) });
    }
    await tx.logTagihan.create({
      data: {
        tagihanId: billId,
        aksi: 'UBAH_TAGIHAN',
        statusLama: BILL_STATUS.BELUM_BAYAR,
        statusBaru: BILL_STATUS.BELUM_BAYAR,
        keterangan: `Tagihan ${existing.kodeInvoice} diperbarui oleh admin`,
        actorId: admin.id,
      },
    });
  }, TX_OPTIONS);

  return getBill(admin, billId);
}

/** DELETE /api/tagihan/:id — hanya saat BELUM_BAYAR (detail & log ikut terhapus via cascade). */
export async function deleteBill(id) {
  const billId = parseId(id);
  const existing = await prisma.tagihan.findUnique({ where: { id: billId } });
  if (!existing) throw new HttpError(404, 'Tagihan tidak ditemukan.');
  assertEditable(existing.status);

  const res = await prisma.tagihan.deleteMany({
    where: { id: billId, status: BILL_STATUS.BELUM_BAYAR },
  });
  if (res.count !== 1) {
    throw new HttpError(409, 'Status tagihan sudah berubah. Muat ulang data lalu coba lagi.');
  }
  return { id: billId, kodeInvoice: existing.kodeInvoice };
}
