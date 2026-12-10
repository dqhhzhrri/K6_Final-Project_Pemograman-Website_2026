import { prisma } from '../../infrastructure/database/prisma.js';
import { HttpError } from '../../presentation/utils/httpError.js';

const VALID_COMPLAINT_STATUS = new Set(['MENUNGGU', 'DIPROSES', 'SELESAI']);

function normalizeStatusInput(status) {
  if (!status) return null;
  const upper = String(status).trim().toUpperCase();
  if (VALID_COMPLAINT_STATUS.has(upper)) return upper;
  return null;
}

export async function listComplaints(user, { status = '', search = '' } = {}) {
  const where = {};
  if (user.role !== 'ADMIN') {
    where.penghuniId = user.id;
  }

  const normalized = normalizeStatusInput(status);
  if (normalized) {
    where.status = normalized;
  }

  if (search) {
    const q = String(search).trim();
    where.OR = [
      { deskripsi: { contains: q, mode: 'insensitive' } },
      { tanggapan: { contains: q, mode: 'insensitive' } },
      { penghuni: { nama: { contains: q, mode: 'insensitive' } } },
    ];
  }

  return prisma.komplain.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      penghuni: {
        select: {
          id: true,
          nama: true,
          noHp: true,
          avatarUrl: true,
          kamar: { select: { id: true, nomorKamar: true } },
        },
      },
    },
  });
}

export async function createComplaint(user, { deskripsi, penghuniId }) {
  const text = String(deskripsi || '').trim();
  if (!text) {
    throw new HttpError(400, 'Isi komplain wajib diisi.');
  }

  const targetPenghuniId = user.role === 'ADMIN' && penghuniId ? Number(penghuniId) : user.id;

  return prisma.komplain.create({
    data: {
      penghuniId: targetPenghuniId,
      deskripsi: text,
      status: 'MENUNGGU',
    },
    include: {
      penghuni: {
        select: {
          id: true,
          nama: true,
          kamar: { select: { id: true, nomorKamar: true } },
        },
      },
    },
  });
}

export async function respondComplaint(id, { tanggapan, status = 'DIPROSES' }) {
  const complaintId = Number(id);
  if (!Number.isInteger(complaintId) || complaintId <= 0) {
    throw new HttpError(400, 'ID komplain tidak valid.');
  }

  const reply = String(tanggapan || '').trim();
  if (!reply) {
    throw new HttpError(400, 'Tanggapan pemilik wajib diisi.');
  }

  const nextStatus = normalizeStatusInput(status) || 'DIPROSES';

  return prisma.komplain.update({
    where: { id: complaintId },
    data: {
      tanggapan: reply,
      status: nextStatus,
      respondedAt: new Date(),
    },
    include: {
      penghuni: {
        select: {
          id: true,
          nama: true,
          kamar: { select: { id: true, nomorKamar: true } },
        },
      },
    },
  });
}

export async function deleteComplaint(user, id) {
  const complaintId = Number(id);
  if (!Number.isInteger(complaintId) || complaintId <= 0) {
    throw new HttpError(400, 'ID komplain tidak valid.');
  }

  const existing = await prisma.komplain.findUnique({ where: { id: complaintId } });
  if (!existing) throw new HttpError(404, 'Komplain tidak ditemukan.');

  if (user.role !== 'ADMIN') {
    if (existing.penghuniId !== user.id) {
      throw new HttpError(403, 'Anda tidak diizinkan menghapus komplain pengguna lain.');
    }
    if (existing.status !== 'MENUNGGU') {
      throw new HttpError(400, 'Komplain yang sudah diproses tidak dapat dihapus.');
    }
  }

  await prisma.komplain.delete({ where: { id: complaintId } });
  return { id: complaintId };
}
