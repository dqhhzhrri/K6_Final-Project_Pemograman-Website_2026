import { prisma } from '../../infrastructure/database/prisma.js';
import { HttpError } from '../../presentation/utils/httpError.js';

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

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

/**
 * Dashboard Monitoring Summary — menghitung rekap dari SELURUH data database lintas pagination.
 * Menggunakan Promise.all + agregasi langsung di PostgreSQL agar respons sangat cepat.
 */
export async function getDashboardSummary(user, { bulan, tahun } = {}) {
  const billWhere = {};
  if (user.role !== 'ADMIN') {
    billWhere.penghuniId = user.id;
  }
  if (bulan) {
    const m = Number(bulan);
    if (Number.isInteger(m) && m >= 1 && m <= 12) billWhere.bulan = m;
  }
  if (tahun) {
    const y = Number(tahun);
    if (Number.isInteger(y) && y >= 2000) billWhere.tahun = y;
  }

  const [statusGroups, roomAgg, occupiedRooms, pendingComplaints] = await Promise.all([
    prisma.tagihan.groupBy({
      by: ['status'],
      where: billWhere,
      _count: { _all: true },
      _sum: { totalNominal: true },
    }),
    user.role === 'ADMIN'
      ? prisma.kamar.aggregate({
          _count: { _all: true },
          _sum: { kapasitas: true, terisi: true },
        })
      : Promise.resolve(null),
    user.role === 'ADMIN'
      ? prisma.kamar.count({ where: { terisi: { gt: 0 } } })
      : Promise.resolve(0),
    prisma.komplain.count({
      where: {
        status: 'MENUNGGU',
        ...(user.role !== 'ADMIN' ? { penghuniId: user.id } : {}),
      },
    }),
  ]);

  const tagihanPerStatus = {
    BELUM_BAYAR: { jumlah: 0, nominal: 0 },
    MENUNGGU_VERIFIKASI: { jumlah: 0, nominal: 0 },
    DITOLAK: { jumlah: 0, nominal: 0 },
    LUNAS: { jumlah: 0, nominal: 0 },
  };

  let totalTagihan = 0;
  let totalNominalSemua = 0;

  for (const row of statusGroups) {
    const count = row._count._all;
    const sum = row._sum.totalNominal ?? 0;
    tagihanPerStatus[row.status] = { jumlah: count, nominal: sum };
    totalTagihan += count;
    totalNominalSemua += sum;
  }

  const totalPendapatanLunas = tagihanPerStatus.LUNAS.nominal;
  const totalTunggakan =
    tagihanPerStatus.BELUM_BAYAR.nominal +
    tagihanPerStatus.MENUNGGU_VERIFIKASI.nominal +
    tagihanPerStatus.DITOLAK.nominal;

  const base = {
    filter: {
      bulan: billWhere.bulan ?? null,
      tahun: billWhere.tahun ?? null,
    },
    totalTagihan,
    totalNominalSemua,
    totalPendapatanLunas,
    totalTunggakan,
    tagihanPerStatus,
    komplainMenunggu: pendingComplaints,
  };

  if (user.role === 'ADMIN') {
    const totalKamar = roomAgg._count._all;
    const kamarKosong = Math.max(0, totalKamar - occupiedRooms);
    const totalKapasitas = roomAgg._sum.kapasitas ?? 0;
    const totalTerisi = roomAgg._sum.terisi ?? 0;
    const tingkatKeterisianPersen =
      totalKamar > 0 ? Math.round((occupiedRooms / totalKamar) * 100) : 0;

    return {
      ...base,
      okupansi: {
        totalKamar,
        kamarTerisi: occupiedRooms,
        kamarKosong,
        totalKapasitas,
        totalTerisi,
        tingkatKeterisianPersen,
      },
    };
  }

  return base;
}

/**
 * Laporan Bulanan & Tahunan:
 * - ADMIN: melihat seluruh laporan tagihan + transaksi operasional + grafik 12 bulan.
 * - PENGHUNI: hanya melihat laporan tagihan miliknya sendiri (anti-IDOR).
 */
export async function getMonthlyReport(user, { bulan, tahun, search = '' } = {}) {
  const now = new Date();
  const selectedYear = Number(tahun) || now.getFullYear();
  const selectedMonth = bulan ? Number(bulan) : null;

  if (selectedMonth !== null && (!Number.isInteger(selectedMonth) || selectedMonth < 1 || selectedMonth > 12)) {
    throw new HttpError(400, 'Parameter bulan harus angka 1 sampai 12.');
  }

  const q = String(search || '').trim();
  const billWhere = {
    tahun: selectedYear,
    ...(selectedMonth ? { bulan: selectedMonth } : {}),
    ...(user.role !== 'ADMIN' ? { penghuniId: user.id } : {}),
    ...(q
      ? {
          OR: [
            { kodeInvoice: { contains: q, mode: 'insensitive' } },
            { bulanLabel: { contains: q, mode: 'insensitive' } },
            { kamar: { nomorKamar: { contains: q, mode: 'insensitive' } } },
            { penghuni: { nama: { contains: q, mode: 'insensitive' } } },
          ],
        }
      : {}),
  };

  const bills = await prisma.tagihan.findMany({
    where: billWhere,
    orderBy: [{ tahun: 'desc' }, { bulan: 'desc' }, { createdAt: 'desc' }],
    include: {
      kamar: { select: { id: true, nomorKamar: true } },
      penghuni: { select: { id: true, nama: true, email: true, noHp: true } },
      detailItem: { select: { id: true, keterangan: true, jumlah: true } },
    },
  });

  const totalTagihanLunas = bills
    .filter((b) => b.status === 'LUNAS')
    .reduce((acc, b) => acc + b.totalNominal, 0);
  const totalTunggakan = bills
    .filter((b) => b.status !== 'LUNAS')
    .reduce((acc, b) => acc + b.totalNominal, 0);

  if (user.role !== 'ADMIN') {
    return {
      scope: 'PENGHUNI',
      periode: {
        tahun: selectedYear,
        bulan: selectedMonth,
        bulanLabel: selectedMonth ? MONTH_NAMES[selectedMonth - 1] : 'Semua Bulan',
      },
      ringkasan: {
        jumlahTagihan: bills.length,
        totalDibayarLunas: totalTagihanLunas,
        totalBelumLunas: totalTunggakan,
      },
      tagihan: bills,
    };
  }

  // Admin: sertakan transaksi keuangan + grafik 12 bulan untuk tahun terpilih
  const yearStart = new Date(selectedYear, 0, 1);
  const yearEnd = new Date(selectedYear + 1, 0, 1);

  const txWhere = {
    tanggal: selectedMonth
      ? {
          gte: new Date(selectedYear, selectedMonth - 1, 1),
          lt: new Date(selectedYear, selectedMonth, 1),
        }
      : { gte: yearStart, lt: yearEnd },
    ...(q
      ? {
          OR: [
            { deskripsi: { contains: q, mode: 'insensitive' } },
            { kategori: { contains: q, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const [filteredTransactions, yearlyTransactions] = await Promise.all([
    prisma.transaksiKeuangan.findMany({
      where: txWhere,
      orderBy: { tanggal: 'desc' },
    }),
    prisma.transaksiKeuangan.findMany({
      where: { tanggal: { gte: yearStart, lt: yearEnd } },
      select: { nominal: true, jenis: true, tanggal: true },
    }),
  ]);

  const pemasukanTransaksi = filteredTransactions
    .filter((t) => t.jenis === 'PEMASUKAN')
    .reduce((acc, t) => acc + t.nominal, 0);
  const pengeluaranTransaksi = filteredTransactions
    .filter((t) => t.jenis === 'PENGELUARAN')
    .reduce((acc, t) => acc + t.nominal, 0);

  // Bangun grafik 12 bulan (format sinkron dengan FinanceCharts.jsx FE)
  const monthlyBuckets = Array.from({ length: 12 }, (_, idx) => ({
    bulan: idx + 1,
    month: MONTH_NAMES[idx],
    short: SHORT_MONTHS[idx],
    pemasukan: 0,
    pengeluaran: 0,
    laba: 0,
  }));

  for (const tx of yearlyTransactions) {
    const mIdx = new Date(tx.tanggal).getMonth();
    if (tx.jenis === 'PEMASUKAN') {
      monthlyBuckets[mIdx].pemasukan += tx.nominal;
    } else {
      monthlyBuckets[mIdx].pengeluaran += tx.nominal;
    }
  }
  for (const bucket of monthlyBuckets) {
    bucket.laba = bucket.pemasukan - bucket.pengeluaran;
  }

  return {
    scope: 'ADMIN',
    periode: {
      tahun: selectedYear,
      bulan: selectedMonth,
      bulanLabel: selectedMonth ? MONTH_NAMES[selectedMonth - 1] : 'Semua Bulan',
    },
    ringkasan: {
      jumlahTagihan: bills.length,
      totalTagihanLunas,
      totalTunggakan,
      totalPemasukan: pemasukanTransaksi,
      totalPengeluaran: pengeluaranTransaksi,
      labaBersih: pemasukanTransaksi - pengeluaranTransaksi,
    },
    tagihan: bills,
    transaksi: filteredTransactions,
    grafikTahunan: monthlyBuckets,
  };
}

export const TRANSACTION_CATEGORIES = Object.freeze({
  Pemasukan: [
    'Sewa Kamar',
    'Biaya tambahan Penghuni',
    'Denda & Ganti Rugi',
    'Uang Jaminan',
    'Pemasukan Lainnya',
  ],
  Pengeluaran: [
    'Utilitas',
    'Perawatan & Perbaikan',
    'Kebersihan & Keamanan',
    'Perlengkapan & Inventaris',
    'Pengembalian Deposit',
    'Pengeluaran Lainnya',
  ],
});

const TX_SORT_BUILDERS = {
  tanggal: (dir) => [{ tanggal: dir }, { id: 'desc' }],
  nominal: (dir) => [{ nominal: dir }, { id: 'desc' }],
  kategori: (dir) => [{ kategori: dir }, { id: 'desc' }],
  createdAt: (dir) => [{ createdAt: dir }, { id: 'desc' }],
};

export function getTransactionCategories() {
  return TRANSACTION_CATEGORIES;
}

export async function listFinancialTransactions(query = {}) {
  const {
    bulan,
    tahun,
    jenis,
    sumber,
    search = '',
    sortBy = 'tanggal',
    order = 'desc',
    page,
    limit,
  } = query;

  const where = {};
  if (tahun) {
    const y = Number(tahun);
    const m = bulan ? Number(bulan) : null;
    if (m && m >= 1 && m <= 12) {
      where.tanggal = { gte: new Date(y, m - 1, 1), lt: new Date(y, m, 1) };
    } else if (y >= 2000) {
      where.tanggal = { gte: new Date(y, 0, 1), lt: new Date(y + 1, 0, 1) };
    }
  }
  if (jenis) {
    const upper = String(jenis).trim().toUpperCase();
    if (upper === 'PEMASUKAN' || upper === 'PENGELUARAN') {
      where.jenis = upper;
    }
  }
  if (sumber) {
    const src = String(sumber).trim().toLowerCase();
    if (src === 'otomatis') where.tagihanId = { not: null };
    else if (src === 'manual') where.tagihanId = null;
  }
  const q = String(search || '').trim();
  if (q) {
    where.OR = [
      { deskripsi: { contains: q, mode: 'insensitive' } },
      { kategori: { contains: q, mode: 'insensitive' } },
    ];
  }

  const sortKey = Object.hasOwn(TX_SORT_BUILDERS, String(sortBy)) ? String(sortBy) : 'tanggal';
  const dir = String(order).toLowerCase() === 'asc' ? 'asc' : 'desc';
  const orderBy = TX_SORT_BUILDERS[sortKey](dir);

  const hasPaging = page !== undefined || limit !== undefined;
  const parsedPage = Math.max(1, parseInt(page, 10) || 1);
  const parsedLimit = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));

  if (!hasPaging) {
    const items = await prisma.transaksiKeuangan.findMany({ where, orderBy });
    return {
      items,
      meta: { page: 1, limit: items.length || 10, total: items.length, totalPages: 1 },
    };
  }

  const [total, items] = await Promise.all([
    prisma.transaksiKeuangan.count({ where }),
    prisma.transaksiKeuangan.findMany({
      where,
      orderBy,
      skip: (parsedPage - 1) * parsedLimit,
      take: parsedLimit,
    }),
  ]);

  return {
    items,
    meta: {
      page: parsedPage,
      limit: parsedLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / parsedLimit)),
    },
  };
}

export async function createFinancialTransaction({ deskripsi, kategori, nominal, jenis, tanggal }) {
  const cleanDesc = String(deskripsi || '').trim();
  const cleanCat = String(kategori || '').trim();
  const amount = Number(nominal);
  const type = String(jenis || '').trim().toUpperCase();
  const dateObj = tanggal ? new Date(tanggal) : new Date();

  if (!cleanDesc || !cleanCat) {
    throw new HttpError(400, 'Deskripsi dan kategori transaksi wajib diisi.');
  }
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new HttpError(400, 'Nominal transaksi harus angka bulat positif.');
  }
  if (type !== 'PEMASUKAN' && type !== 'PENGELUARAN') {
    throw new HttpError(400, 'Jenis transaksi harus PEMASUKAN atau PENGELUARAN.');
  }
  if (Number.isNaN(dateObj.getTime())) {
    throw new HttpError(400, 'Format tanggal transaksi tidak valid.');
  }

  return prisma.transaksiKeuangan.create({
    data: {
      deskripsi: cleanDesc,
      kategori: cleanCat,
      nominal: amount,
      jenis: type,
      tanggal: dateObj,
    },
  });
}

export async function deleteFinancialTransaction(id) {
  const txId = Number(id);
  if (!Number.isInteger(txId) || txId <= 0) {
    throw new HttpError(400, 'ID transaksi tidak valid.');
  }

  const existing = await prisma.transaksiKeuangan.findUnique({ where: { id: txId } });
  if (!existing) throw new HttpError(404, 'Transaksi tidak ditemukan.');
  if (existing.tagihanId) {
    throw new HttpError(
      400,
      'Transaksi yang berasal dari pelunasan tagihan otomatis tidak dapat dihapus manual.'
    );
  }

  await prisma.transaksiKeuangan.delete({ where: { id: txId } });
  return { id: txId };
}
