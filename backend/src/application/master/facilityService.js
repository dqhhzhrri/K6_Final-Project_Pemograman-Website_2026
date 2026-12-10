import { prisma } from '../../infrastructure/database/prisma.js';
import { HttpError } from '../../presentation/utils/httpError.js';

export async function listFacilities() {
  const items = await prisma.fasilitas.findMany({
    orderBy: { namaFasilitas: 'asc' },
    include: {
      _count: { select: { kamar: true } },
    },
  });

  return items.map((item) => ({
    id: item.id,
    namaFasilitas: item.namaFasilitas,
    biayaTambahan: item.biayaTambahan,
    jumlahKamar: item._count.kamar,
  }));
}

export async function createFacility({ namaFasilitas, biayaTambahan = 0 }) {
  const name = String(namaFasilitas || '').trim();
  const fee = Number(biayaTambahan);

  if (!name) throw new HttpError(400, 'Nama fasilitas wajib diisi.');
  if (!Number.isInteger(fee) || fee < 0) {
    throw new HttpError(400, 'Biaya tambahan harus angka >= 0.');
  }

  return prisma.fasilitas.create({
    data: { namaFasilitas: name, biayaTambahan: fee },
  });
}

export async function updateFacility(id, { namaFasilitas, biayaTambahan }) {
  const facilityId = Number(id);
  if (!Number.isInteger(facilityId) || facilityId <= 0) {
    throw new HttpError(400, 'ID fasilitas tidak valid.');
  }

  const data = {};
  if (namaFasilitas !== undefined) {
    const name = String(namaFasilitas).trim();
    if (!name) throw new HttpError(400, 'Nama fasilitas tidak boleh kosong.');
    data.namaFasilitas = name;
  }
  if (biayaTambahan !== undefined) {
    const fee = Number(biayaTambahan);
    if (!Number.isInteger(fee) || fee < 0) {
      throw new HttpError(400, 'Biaya tambahan harus angka >= 0.');
    }
    data.biayaTambahan = fee;
  }

  return prisma.fasilitas.update({
    where: { id: facilityId },
    data,
  });
}

export async function deleteFacility(id) {
  const facilityId = Number(id);
  if (!Number.isInteger(facilityId) || facilityId <= 0) {
    throw new HttpError(400, 'ID fasilitas tidak valid.');
  }

  await prisma.fasilitas.delete({ where: { id: facilityId } });
  return { id: facilityId };
}
