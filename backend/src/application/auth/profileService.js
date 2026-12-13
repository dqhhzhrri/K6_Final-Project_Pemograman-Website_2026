import bcrypt from 'bcryptjs';
import { prisma } from '../../infrastructure/database/prisma.js';
import {
  deleteFromStorage,
  uploadImageToStorage,
} from '../../infrastructure/storage/supabaseStorage.js';
import { HttpError } from '../../presentation/utils/httpError.js';
import { sanitizeUser } from './authService.js';

const AVATAR_BUCKET = process.env.SUPABASE_BUCKET_AVATARS || 'avatars';

export async function getProfile(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      kamar: { select: { id: true, nomorKamar: true, hargaDasar: true } },
    },
  });
  if (!user) throw new HttpError(404, 'Profil pengguna tidak ditemukan.');
  return sanitizeUser(user);
}

export async function updateProfile(userId, { nama, noHp, noKtp, currentPassword, newPassword }) {
  const existing = await prisma.user.findUnique({ where: { id: userId } });
  if (!existing) throw new HttpError(404, 'Profil pengguna tidak ditemukan.');
  if (existing.role !== 'ADMIN') {
    throw new HttpError(
      403,
      'Penghuni hanya diperbolehkan mengganti foto profil. Untuk perubahan data diri, hubungi pemilik kos.'
    );
  }

  const data = {};
  if (nama !== undefined) {
    const cleanName = String(nama).trim();
    if (!cleanName) throw new HttpError(400, 'Nama tidak boleh kosong.');
    data.nama = cleanName;
  }
  if (noHp !== undefined) data.noHp = String(noHp).trim();
  if (noKtp !== undefined) data.noKtp = String(noKtp).trim() || null;

  if (newPassword) {
    if (!currentPassword) {
      throw new HttpError(400, 'Kata sandi saat ini wajib diisi untuk mengganti kata sandi.');
    }
    const valid = await bcrypt.compare(String(currentPassword), existing.password);
    if (!valid) {
      throw new HttpError(400, 'Kata sandi saat ini tidak sesuai.');
    }
    if (String(newPassword).length < 6) {
      throw new HttpError(400, 'Kata sandi baru minimal 6 karakter.');
    }
    data.password = await bcrypt.hash(String(newPassword), 10);
  }

  const updated = await prisma.user.update({
    where: { id: userId },
    data,
    include: {
      kamar: { select: { id: true, nomorKamar: true, hargaDasar: true } },
    },
  });

  return sanitizeUser(updated);
}

export async function updateProfilePhoto(userId, file) {
  const existing = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, avatarUrl: true },
  });
  if (!existing) throw new HttpError(404, 'Profil pengguna tidak ditemukan.');

  const uploaded = await uploadImageToStorage({
    bucket: AVATAR_BUCKET,
    folder: `user-${userId}`,
    file,
    maxSizeMB: 2,
  });

  const updated = await prisma.user.update({
    where: { id: userId },
    data: { avatarUrl: uploaded.url },
    include: {
      kamar: { select: { id: true, nomorKamar: true, hargaDasar: true } },
    },
  });

  if (existing.avatarUrl) {
    deleteFromStorage({ bucket: AVATAR_BUCKET, fileUrl: existing.avatarUrl }).catch(() => {});
  }

  return sanitizeUser(updated);
}

export async function removeProfilePhoto(userId) {
  const existing = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, avatarUrl: true },
  });
  if (!existing) throw new HttpError(404, 'Profil pengguna tidak ditemukan.');

  const updated = await prisma.user.update({
    where: { id: userId },
    data: { avatarUrl: null },
    include: {
      kamar: { select: { id: true, nomorKamar: true, hargaDasar: true } },
    },
  });

  if (existing.avatarUrl) {
    deleteFromStorage({ bucket: AVATAR_BUCKET, fileUrl: existing.avatarUrl }).catch(() => {});
  }

  return sanitizeUser(updated);
}
