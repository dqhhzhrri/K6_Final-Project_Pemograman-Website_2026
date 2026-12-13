import crypto from 'node:crypto';
import { prisma } from '../../infrastructure/database/prisma.js';
import { HttpError } from '../../presentation/utils/httpError.js';

const DEFAULT_QRIS_STATIC = '00020101021126610014COM.GO-JEK.WWW01189360091434358302940210G4358302940303UMI51440014ID.CO.QRIS.WWW0215ID10265296166290303UMI5204504553033605802ID5925Zhafran Store, Komputer &6008SURABAYA61056018562070703A016304C060';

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

function toFeMethod(method) {
  const lower = String(method || '').toLowerCase();
  if (lower === 'qris') return 'qris';
  if (lower === 'transfer') return 'transfer';
  if (lower === 'ewallet') return 'ewallet';
  if (lower === 'cash') return 'cash';
  return null;
}

function formatBill(record) {
  const status = toFeBillStatus(record.status);
  const qris = record.qrisOrderId
    ? {
        orderId: record.qrisOrderId,
        qrString: record.qrisQrString,
        expiresAt: record.qrisExpiresAt?.toISOString() || null,
      }
    : null;

  return {
    id: String(record.id),
    billId: record.id,
    tenantId: record.penghuniId ? String(record.penghuniId) : null,
    room: record.kamar?.nomorKamar || '',
    name: record.penghuni?.nama || '',
    month: record.bulanLabel?.split(' ')[0]
      ? `${MONTH_NAMES[record.bulan - 1]}`
      : MONTH_NAMES[record.bulan - 1],
    year: record.tahun,
    amount: record.totalNominal,
    dueDate: record.jatuhTempo.toISOString().slice(0, 10),
    status,
    method: toFeMethod(record.metodeBayar),
    proofs: record.buktiBayarUrls || [],
    paidAt: record.paidAt?.toISOString() || null,
    verifiedAt: record.verifiedAt?.toISOString() || null,
    note: record.catatanAdmin || '',
    qris,
    receipt: record.verifiedAt
      ? buildReceipt(record)
      : null,
    history: record.log || [],
  };
}

function buildReceipt(record) {
  return {
    date: record.verifiedAt ? record.verifiedAt.toISOString() : null,
    reference: record.kodeInvoice,
    source: record.penghuni?.nama || 'Penghuni',
    txType: 'Pembayaran sewa',
    targetBank: 'KostKu',
  };
}

function formatHistory(log) {
  return (log || []).map((item) => ({
    id: String(item.id),
    type: aksiToType(item.aksi),
    method: null,
    note: item.keterangan || '',
    at: item.createdAt?.toISOString() || null,
  }));
}

function aksiToType(aksi) {
  if (aksi === 'BUAT_TAGIHAN' || aksi === 'UPLOAD_BUKTI') return 'submitted';
  if (aksi === 'SETUJUI_LUNAS') return 'approved';
  if (aksi === 'TOLAK_BUKTI') return 'rejected';
  if (aksi === 'QRIS_DIBUAT') return 'qris_created';
  if (aksi === 'QRIS_TERBAYAR') return 'paid_qris';
  if (aksi === 'QRIS_KADALUARSA') return 'expired';
  return 'submitted';
}

function normalizeBillQuery(raw) {
  const page = Math.max(1, Number(raw.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(raw.limit) || 50));
  return {
    page,
    limit,
    search: String(raw.search || '').trim(),
    status: String(raw.status || '').trim(),
    month: Number(raw.month) || undefined,
    year: Number(raw.year) || undefined,
  };
}

export async function listBills(user, rawQuery = {}) {
  const { page, limit, search, status, month, year } = normalizeBillQuery(rawQuery);
  const where = {
    ...(user.role !== 'ADMIN' ? { penghuniId: user.id } : {}),
  };

  if (search) {
    where.OR = [
      { kodeInvoice: { contains: search, mode: 'insensitive' } },
      { bulanLabel: { contains: search, mode: 'insensitive' } },
      { kamar: { nomorKamar: { contains: search, mode: 'insensitive' } } },
      { penghuni: { nama: { contains: search, mode: 'insensitive' } } },
    ];
  }

  if (status === 'unpaid') where.status = 'BELUM_BAYAR';
  if (status === 'pending') where.status = 'MENUNGGU_VERIFIKASI';
  if (status === 'rejected') where.status = 'DITOLAK';
  if (status === 'paid') where.status = 'LUNAS';
  if (month) where.bulan = month;
  if (year) where.tahun = year;

  const [records, total] = await Promise.all([
    prisma.tagihan.findMany({
      where,
      orderBy: [{ tahun: 'desc' }, { bulan: 'desc' }, { createdAt: 'desc' }],
      skip: (page - 1) * limit,
      take: limit,
      include: {
        kamar: { select: { id: true, nomorKamar: true } },
        penghuni: { select: { id: true, nama: true } },
        log: true,
      },
    }),
    prisma.tagihan.count({ where }),
  ]);

  return {
    data: records.map((record) => ({
      ...formatBill(record),
      history: formatHistory(record.log),
    })),
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function getBillDetail(user, id) {
  const billId = Number(id);
  if (!Number.isInteger(billId) || billId <= 0) {
    throw new HttpError(400, 'ID tagihan tidak valid.');
  }

  const record = await prisma.tagihan.findUnique({
    where: { id: billId },
    include: {
      kamar: { select: { id: true, nomorKamar: true } },
      penghuni: { select: { id: true, nama: true } },
      log: true,
    },
  });
  if (!record) throw new HttpError(404, 'Tagihan tidak ditemukan.');

  if (user.role !== 'ADMIN' && record.penghuniId !== user.id) {
    throw new HttpError(403, 'Anda tidak diizinkan mengakses tagihan ini.');
  }

  return {
    ...formatBill(record),
    history: formatHistory(record.log),
  };
}

export async function submitBillPayment(user, id, methods) {
  const billId = Number(id);
  if (!Number.isInteger(billId) || billId <= 0) {
    throw new HttpError(400, 'ID tagihan tidak valid.');
  }

  const validMethod = toFeMethod(methods?.method);
  if (!validMethod) throw new HttpError(400, 'Metode pembayaran tidak valid.');

  const record = await prisma.tagihan.findUnique({
    where: { id: billId },
    include: { log: true },
  });
  if (!record) throw new HttpError(404, 'Tagihan tidak ditemukan.');

  if (record.penghuniId !== user.id) {
    throw new HttpError(403, 'Anda hanya dapat membayar tagihan milik sendiri.');
  }

  if (!['BELUM_BAYAR', 'DITOLAK'].includes(record.status)) {
    throw new HttpError(409, 'Tagihan sudah diproses dan tidak dapat dibayar ulang.');
  }

  const proofs = methods?.proofs || methods?.buktiBayarUrls || [];
  if (validMethod !== 'cash' && proofs.length === 0) {
    throw new HttpError(400, 'Bukti pembayaran wajib diunggah untuk metode ini.');
  }
  if (proofs.length > 5) {
    throw new HttpError(400, 'Maksimal 5 bukti pembayaran.');
  }

  const now = new Date();
  const updated = await prisma.$transaction(async (tx) => {
    const latest = await tx.tagihan.findUnique({
      where: { id: billId },
      select: { status: true },
    });
    if (!latest) throw new HttpError(404, 'Tagihan tidak ditemukan.');

    if (!['BELUM_BAYAR', 'DITOLAK'].includes(latest.status)) {
      throw new HttpError(409, 'Tagihan sudah diproses dan tidak dapat dibayar ulang.');
    }

    const saved = await tx.tagihan.update({
      where: { id: billId },
      data: {
        metodeBayar: validMethod === 'cash' ? 'CASH' : validMethod.toUpperCase(),
        buktiBayarUrls: proofs.slice(0, 5),
        status: 'MENUNGGU_VERIFIKASI',
        paidAt: now,
        catatanAdmin: null,
        log: {
          create: {
            aksi: 'UPLOAD_BUKTI',
            statusLama: latest.status,
            statusBaru: 'MENUNGGU_VERIFIKASI',
            keterangan: `Penghuni mengunggah bukti via ${validMethod}`,
            actorId: user.id,
          },
        },
      },
      include: { kamar: true, penghuni: true, log: true },
    });
    return saved;
  });

  return {
    ...formatBill(updated),
    history: formatHistory(updated.log),
  };
}

export async function verifyBillPayment(user, id, { approved, note = '' }) {
  const billId = Number(id);
  if (!Number.isInteger(billId) || billId <= 0) {
    throw new HttpError(400, 'ID tagihan tidak valid.');
  }

  const record = await prisma.tagihan.findUnique({
    where: { id: billId },
  });
  if (!record) throw new HttpError(404, 'Tagihan tidak ditemukan.');

  if (record.status !== 'MENUNGGU_VERIFIKASI') {
    throw new HttpError(409, 'Hanya tagihan menunggu verifikasi yang dapat diproses.');
  }

  const isApproved = Boolean(approved);
  const now = new Date();

  const updated = await prisma.$transaction(async (tx) => {
    const saved = await tx.tagihan.update({
      where: { id: billId },
      data: {
        status: isApproved ? 'LUNAS' : 'DITOLAK',
        verifiedAt: isApproved ? now : null,
        paidAt: isApproved ? record.paidAt || now : record.paidAt,
        catatanAdmin: isApproved ? null : String(note || '').trim(),
        log: {
          create: {
            aksi: isApproved ? 'SETUJUI_LUNAS' : 'TOLAK_BUKTI',
            statusLama: 'MENUNGGU_VERIFIKASI',
            statusBaru: isApproved ? 'LUNAS' : 'DITOLAK',
            keterangan: isApproved
              ? 'Pembayaran diverifikasi lunas oleh admin'
              : String(note || 'Bukti ditolak admin').trim(),
            actorId: user.id,
          },
        },
      },
      include: { kamar: true, penghuni: true, log: true },
    });

    if (isApproved) {
      await tx.transaksiKeuangan.create({
        data: {
          deskripsi: `Sewa Kamar ${saved.kamar?.nomorKamar || '-'} - ${saved.penghuni?.nama || 'Penghuni'}`,
          kategori: 'Sewa Bulanan',
          nominal: saved.totalNominal,
          jenis: 'PEMASUKAN',
          tanggal: now,
          tagihanId: saved.id,
        },
      });
    }

    return saved;
  });

  return {
    ...formatBill(updated),
    history: formatHistory(updated.log),
  };
}

function qrisCrc16(payload) {
  let crc = 0xffff;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
    }
  }
  return (crc & 0xffff).toString(16).toUpperCase().padStart(4, '0');
}

function buildDynamicQrisPayload(qrisStatis, nominal) {
  const sumber = String(qrisStatis || '').trim();
  if (!sumber) return null;

  let qris = sumber.slice(0, -4).replace('010211', '010212');
  const angkaTeks = String(nominal);
  const panjangDigit = angkaTeks.length.toString().padStart(2, '0');
  const sisipanNominal = `54${panjangDigit}${angkaTeks}`;
  const bagian = qris.split('5802ID');
  const qrisBaruTanpaKode = `${bagian[0]}${sisipanNominal}5802ID${bagian[1]}`;
  return `${qrisBaruTanpaKode}${qrisCrc16(qrisBaruTanpaKode)}`;
}

export async function createQrisBill(user, id) {
  const billId = Number(id);
  if (!Number.isInteger(billId) || billId <= 0) {
    throw new HttpError(400, 'ID tagihan tidak valid.');
  }

  const record = await prisma.tagihan.findUnique({
    where: { id: billId },
  });
  if (!record) throw new HttpError(404, 'Tagihan tidak ditemukan.');
  if (record.penghuniId !== user.id) {
    throw new HttpError(403, 'Anda hanya dapat membayar tagihan milik sendiri.');
  }
  if (record.status !== 'BELUM_BAYAR') {
    throw new HttpError(409, 'Tagihan ini tidak dapat diproses dengan QRIS.');
  }

  const orderId = `QRIS-${crypto.randomUUID()}`;
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
  const dynamicQris = buildDynamicQrisPayload(
    process.env.QRIS_STATIC_SOURCE || DEFAULT_QRIS_STATIC,
    record.totalNominal
  );
  const qrString = dynamicQris || `KOSTKU|${record.id}|${orderId}|${record.totalNominal}`;

  const updated = await prisma.tagihan.update({
    where: { id: billId },
    data: {
      status: 'BELUM_BAYAR',
      qrisOrderId: orderId,
      qrisQrString: qrString,
      qrisExpiresAt: expiresAt,
      log: {
        create: {
          aksi: 'QRIS_DIBUAT',
          statusLama: 'BELUM_BAYAR',
          statusBaru: 'BELUM_BAYAR',
          keterangan: 'QRIS berhasil dibuat',
          actorId: user.id,
        },
      },
    },
    include: { kamar: true, penghuni: true, log: true },
  });

  return {
    ...formatBill(updated),
    history: formatHistory(updated.log),
  };
}

export async function getQrisStatus(user, id) {
  const billId = Number(id);
  if (!Number.isInteger(billId) || billId <= 0) {
    throw new HttpError(400, 'ID tagihan tidak valid.');
  }

  const record = await prisma.tagihan.findUnique({ where: { id: billId } });
  if (!record) throw new HttpError(404, 'Tagihan tidak ditemukan.');
  if (record.penghuniId !== user.id) {
    throw new HttpError(403, 'Anda hanya dapat melihat pembayaran milik sendiri.');
  }

  if (
    record.qrisOrderId &&
    record.qrisExpiresAt &&
    new Date(record.qrisExpiresAt).getTime() <= Date.now() &&
    record.status === 'BELUM_BAYAR'
  ) {
    await prisma.tagihan.update({
      where: { id: billId },
      data: {
        status: 'BELUM_BAYAR',
        qrisOrderId: null,
        qrisQrString: null,
        qrisExpiresAt: null,
      },
    });
    return { status: 'kadaluarsa', qris: null };
  }

  return {
    status: toFeBillStatus(record.status),
    qris: record.qrisOrderId
      ? {
          orderId: record.qrisOrderId,
          qrString: record.qrisQrString,
          expiresAt: record.qrisExpiresAt?.toISOString() || null,
        }
      : null,
  };
}

export async function simulateQrisBillPaid(user, id) {
  const billId = Number(id);
  const record = await prisma.tagihan.findUnique({ where: { id: billId } });
  if (!record) throw new HttpError(404, 'Tagihan tidak ditemukan.');
  if (record.penghuniId !== user.id) throw new HttpError(403, 'Akses ditolak.');
  if (!record.qrisOrderId) throw new HttpError(400, 'QRIS belum dibuat.');

  const now = new Date();
  const updated = await prisma.$transaction(async (tx) => {
    const latest = await tx.tagihan.findUnique({
      where: { id: billId },
      select: { status: true },
    });
    if (!latest) throw new HttpError(404, 'Tagihan tidak ditemukan.');
    if (latest.status !== 'BELUM_BAYAR') {
      throw new HttpError(409, 'Pembayaran QRIS sudah tidak dapat diproses.');
    }

    const saved = await tx.tagihan.update({
      where: { id: billId },
      data: {
        status: 'LUNAS',
        metodeBayar: 'QRIS',
        paidAt: now,
        verifiedAt: now,
        catatanAdmin: null,
        log: {
          create: {
            aksi: 'QRIS_TERBAYAR',
            statusLama: 'BELUM_BAYAR',
            statusBaru: 'LUNAS',
            keterangan: 'Pembayaran QRIS diterima',
            actorId: user.id,
          },
        },
      },
      include: { kamar: true, penghuni: true, log: true },
    });

    await tx.transaksiKeuangan.create({
      data: {
        deskripsi: `Sewa Kamar ${saved.kamar?.nomorKamar || '-'} - ${saved.penghuni?.nama || 'Penghuni'}`,
        kategori: 'Sewa Bulanan',
        nominal: saved.totalNominal,
        jenis: 'PEMASUKAN',
        tanggal: now,
        tagihanId: saved.id,
      },
    });

    return saved;
  });

  return {
    ...formatBill(updated),
    history: formatHistory(updated.log),
  };
}

export { toFeBillStatus, toFeMethod };



