import { prisma } from '../../infrastructure/database/prisma.js';
import { computeRentInfo, normalizeRoomCode } from '../../domain/shared/userPolicy.js';
import { HttpError } from '../../presentation/utils/httpError.js';

function formatRoom(room, viewer = null) {
  const isAdmin = viewer?.role === 'ADMIN';
  const isOwnRoom = Boolean(viewer && room.penghuniId && Number(room.penghuniId) === Number(viewer.id));
  const canSeeTenantDetails = isAdmin || isOwnRoom;

  const latestBill = canSeeTenantDetails ? room.tagihan?.[0] || null : null;
  const statusPembayaran = !canSeeTenantDetails
    ? null
    : !latestBill
      ? 'Belum Ada Tagihan'
      : latestBill.status === 'LUNAS'
        ? 'Lunas'
        : latestBill.status === 'MENUNGGU_VERIFIKASI'
          ? 'Menunggu Verifikasi'
          : latestBill.status === 'DITOLAK'
            ? 'Ditolak'
            : 'Tunggakan';

  const rentInfo = canSeeTenantDetails && room.penghuni ? computeRentInfo(room.penghuni) : null;

  return {
    id: room.id,
    nomorKamar: room.nomorKamar,
    hargaDasar: room.hargaDasar,
    kapasitas: room.kapasitas,
    terisi: room.terisi,
    statusKamar: room.terisi >= room.kapasitas || room.penghuniId ? 'Terisi' : 'Kosong',
    catatan: room.catatan || '',
    fasilitas: (room.fasilitas || []).map((kf) => ({
      id: kf.fasilitas.id,
      namaFasilitas: kf.fasilitas.namaFasilitas,
      biayaTambahan: kf.fasilitas.biayaTambahan,
    })),
    penghuni:
      canSeeTenantDetails && room.penghuni
        ? {
            id: room.penghuni.id,
            nama: room.penghuni.nama,
            email: room.penghuni.email,
            noHp: room.penghuni.noHp,
            avatarUrl: room.penghuni.avatarUrl,
            durasiSewa: rentInfo.months,
            sisaHariSewa: rentInfo.daysLeft,
            tanggalMasuk: rentInfo.start,
            tanggalBerakhir: rentInfo.end,
            tanggalJatuhTempo: rentInfo.dueDay,
          }
        : null,
    statusPembayaran,
    tagihanTerbaru: latestBill
      ? {
          id: latestBill.id,
          kodeInvoice: latestBill.kodeInvoice,
          bulanLabel: latestBill.bulanLabel,
          totalNominal: latestBill.totalNominal,
          status: latestBill.status,
        }
      : null,
  };
}

export async function listRooms(viewer, { search = '', status = '', page: reqPage = 1, limit: reqLimit = 50 } = {}) {
  const isAdmin = viewer?.role === 'ADMIN';
  const where = {};
  if (search) {
    const q = String(search).trim();
    where.OR = [
      { nomorKamar: { contains: q, mode: 'insensitive' } },
      { catatan: { contains: q, mode: 'insensitive' } },
      ...(isAdmin ? [{ penghuni: { nama: { contains: q, mode: 'insensitive' } } }] : []),
    ];
  }

  const normalizedStatus = String(status).trim().toLowerCase();
  if (normalizedStatus === 'terisi') {
    where.terisi = { gt: 0 };
  } else if (normalizedStatus === 'kosong') {
    where.terisi = 0;
  }

  const page = Math.max(1, Number(reqPage ?? 1) || 1);
  const limit = Math.min(100, Math.max(1, Number(reqLimit ?? 50) || 50));

  const [rooms, total] = await Promise.all([
    prisma.kamar.findMany({
      where,
      orderBy: { nomorKamar: 'asc' },
      skip: (page - 1) * limit,
      take: limit,
      include: {
        fasilitas: { include: { fasilitas: true } },
        penghuni: {
          select: {
            id: true,
            nama: true,
            email: true,
            noHp: true,
            avatarUrl: true,
            tanggalMasuk: true,
            durasiSewa: true,
            tanggalJatuhTempo: true,
          },
        },
        tagihan: {
          orderBy: [{ tahun: 'desc' }, { bulan: 'desc' }],
          take: 1,
          select: {
            id: true,
            kodeInvoice: true,
            bulanLabel: true,
            totalNominal: true,
            status: true,
          },
        },
      },
    }),
    prisma.kamar.count({ where }),
  ]);

  return {
    data: rooms.map((room) => formatRoom(room, viewer)),
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
  };
}

export async function getRoomById(viewer, id) {
  const roomId = Number(id);
  if (!Number.isInteger(roomId) || roomId <= 0) {
    throw new HttpError(400, 'ID kamar tidak valid.');
  }

  const room = await prisma.kamar.findUnique({
    where: { id: roomId },
    include: {
      fasilitas: { include: { fasilitas: true } },
      penghuni: {
        select: {
          id: true,
          nama: true,
          email: true,
          noHp: true,
          avatarUrl: true,
          tanggalMasuk: true,
          durasiSewa: true,
          tanggalJatuhTempo: true,
        },
      },
      tagihan: {
        orderBy: [{ tahun: 'desc' }, { bulan: 'desc' }],
        take: 1,
      },
    },
  });

  if (!room) throw new HttpError(404, 'Kamar tidak ditemukan.');
  return formatRoom(room, viewer);
}

export async function createRoom({
  nomorKamar,
  hargaDasar,
  kapasitas = 1,
  catatan = '',
  fasilitasIds = [],
}) {
  const code = normalizeRoomCode(nomorKamar);
  const price = Number(hargaDasar);
  const cap = Number(kapasitas);

  if (!code) throw new HttpError(400, 'Nomor kamar wajib diisi.');
  if (!Number.isInteger(price) || price <= 0) {
    throw new HttpError(400, 'Harga dasar kamar harus angka positif.');
  }
  if (!Number.isInteger(cap) || cap <= 0) {
    throw new HttpError(400, 'Kapasitas kamar minimal 1.');
  }

  const cleanFasilitasIds = Array.isArray(fasilitasIds)
    ? [...new Set(fasilitasIds.map(Number).filter((n) => Number.isInteger(n) && n > 0))]
    : [];

  const created = await prisma.$transaction(async (tx) => {
    const kamar = await tx.kamar.create({
      data: {
        nomorKamar: code,
        hargaDasar: price,
        kapasitas: cap,
        terisi: 0,
        catatan: String(catatan || '').trim() || null,
        ...(cleanFasilitasIds.length > 0
          ? {
              fasilitas: {
                create: cleanFasilitasIds.map((fasilitasId) => ({ fasilitasId })),
              },
            }
          : {}),
      },
      include: {
        fasilitas: { include: { fasilitas: true } },
        penghuni: true,
        tagihan: { take: 1 },
      },
    });
    return kamar;
  });

  return formatRoom(created, { role: 'ADMIN' });
}

export async function updateRoom(id, { nomorKamar, hargaDasar, kapasitas, catatan, fasilitasIds }) {
  const roomId = Number(id);
  if (!Number.isInteger(roomId) || roomId <= 0) {
    throw new HttpError(400, 'ID kamar tidak valid.');
  }

  const existing = await prisma.kamar.findUnique({ where: { id: roomId } });
  if (!existing) throw new HttpError(404, 'Kamar tidak ditemukan.');

  const data = {};
  if (nomorKamar !== undefined) {
    const code = normalizeRoomCode(nomorKamar);
    if (!code) throw new HttpError(400, 'Nomor kamar tidak boleh kosong.');
    data.nomorKamar = code;
  }
  if (hargaDasar !== undefined) {
    const price = Number(hargaDasar);
    if (!Number.isInteger(price) || price <= 0) {
      throw new HttpError(400, 'Harga dasar harus angka positif.');
    }
    data.hargaDasar = price;
  }
  if (kapasitas !== undefined) {
    const cap = Number(kapasitas);
    if (!Number.isInteger(cap) || cap < existing.terisi) {
      throw new HttpError(
        400,
        `Kapasitas tidak boleh lebih kecil dari jumlah terisi saat ini (${existing.terisi}).`
      );
    }
    data.kapasitas = cap;
  }
  if (catatan !== undefined) {
    data.catatan = String(catatan || '').trim() || null;
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (Array.isArray(fasilitasIds)) {
      const cleanIds = [...new Set(fasilitasIds.map(Number).filter((n) => Number.isInteger(n) && n > 0))];
      await tx.kamarFasilitas.deleteMany({ where: { kamarId: roomId } });
      if (cleanIds.length > 0) {
        await tx.kamarFasilitas.createMany({
          data: cleanIds.map((fasilitasId) => ({ kamarId: roomId, fasilitasId })),
        });
      }
    }

    return tx.kamar.update({
      where: { id: roomId },
      data,
      include: {
        fasilitas: { include: { fasilitas: true } },
        penghuni: {
          select: {
            id: true,
            nama: true,
            email: true,
            noHp: true,
            avatarUrl: true,
            tanggalMasuk: true,
            durasiSewa: true,
            tanggalJatuhTempo: true,
          },
        },
        tagihan: { orderBy: [{ tahun: 'desc' }, { bulan: 'desc' }], take: 1 },
      },
    });
  });

  return formatRoom(updated, { role: 'ADMIN' });
}

export async function deleteRoom(id) {
  const roomId = Number(id);
  if (!Number.isInteger(roomId) || roomId <= 0) {
    throw new HttpError(400, 'ID kamar tidak valid.');
  }

  const existing = await prisma.kamar.findUnique({ where: { id: roomId } });
  if (!existing) throw new HttpError(404, 'Kamar tidak ditemukan.');

  await prisma.kamar.delete({ where: { id: roomId } });
  return { id: roomId, nomorKamar: existing.nomorKamar };
}
