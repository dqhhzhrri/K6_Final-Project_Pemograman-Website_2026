import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { prisma } from '../../infrastructure/database/prisma.js';
import {
  issueAdminApprovalTokenAsync,
  signAccessToken,
} from '../../infrastructure/security/jwtService.js';
import {
  computeRentInfo,
  evaluateLoginFailure,
  isAccountLocked,
} from '../../domain/shared/userPolicy.js';
import { HttpError } from '../../presentation/utils/httpError.js';

function normalizeExpectedRole(roleInput) {
  if (!roleInput) return null;
  const upper = String(roleInput).trim().toUpperCase();
  if (upper === 'OWNER' || upper === 'ADMIN') return 'ADMIN';
  if (upper === 'TENANT' || upper === 'PENGHUNI') return 'PENGHUNI';
  return upper;
}

export function sanitizeUser(user) {
  const rentInfo = computeRentInfo(user);
  return {
    id: user.id,
    nama: user.nama,
    email: user.email,
    role: user.role,
    feRole: user.role === 'ADMIN' ? 'owner' : 'tenant',
    noHp: user.noHp,
    noKtp: user.noKtp,
    avatarUrl: user.avatarUrl,
    kamar: user.kamar
      ? {
          id: user.kamar.id,
          nomorKamar: user.kamar.nomorKamar,
          hargaDasar: user.kamar.hargaDasar,
        }
      : null,
    rentInfo,
  };
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function loginUser({ email, password, role }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !password) {
    throw new HttpError(400, 'Email dan kata sandi wajib diisi.');
  }
  if (!EMAIL_REGEX.test(cleanEmail)) {
    throw new HttpError(400, 'Format email tidak valid.');
  }

  const user = await prisma.user.findUnique({
    where: { email: cleanEmail },
    include: {
      kamar: { select: { id: true, nomorKamar: true, hargaDasar: true } },
    },
  });

  if (!user) {
    throw new HttpError(401, 'Email atau kata sandi salah.');
  }

  const now = new Date();
  const lockCheck = isAccountLocked(user, now);
  if (lockCheck.locked) {
    throw new HttpError(lockCheck.statusCode, lockCheck.message);
  }

  // Verifikasi password TERLEBIH DAHULU sebelum cek role untuk mencegah role/account enumeration
  const validPassword = await bcrypt.compare(String(password), user.password);
  if (!validPassword) {
    const failureState = evaluateLoginFailure(user, now);
    await prisma.user.update({
      where: { id: user.id },
      data: {
        failedLoginAttempts: failureState.failedLoginAttempts,
        lockoutCount: failureState.lockoutCount,
        lockedUntil: failureState.lockedUntil,
        isBlocked: failureState.isBlocked,
      },
    });
    throw new HttpError(failureState.statusCode, failureState.message);
  }

  const expectedRole = normalizeExpectedRole(role);
  if (expectedRole && user.role !== expectedRole) {
    throw new HttpError(
      403,
      expectedRole === 'ADMIN'
        ? 'Akun ini bukan akun pemilik. Silakan pilih tab Penghuni.'
        : 'Akun ini bukan akun penghuni. Silakan pilih tab Pemilik.'
    );
  }

  const updatedUser = await prisma.user.update({
    where: { id: user.id },
    data: {
      failedLoginAttempts: 0,
      lockedUntil: null,
      lastActivityAt: now,
    },
    include: {
      kamar: { select: { id: true, nomorKamar: true, hargaDasar: true } },
    },
  });

  const token = signAccessToken(updatedUser);
  const adminApprovalKey =
    updatedUser.role === 'ADMIN'
      ? await issueAdminApprovalTokenAsync(updatedUser)
      : undefined;

  return {
    token,
    ...(adminApprovalKey ? { adminApprovalKey } : {}),
    user: sanitizeUser(updatedUser),
  };
}

export async function getCurrentUser(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      kamar: { select: { id: true, nomorKamar: true, hargaDasar: true } },
    },
  });
  if (!user) throw new HttpError(404, 'Akun tidak ditemukan.');
  return sanitizeUser(user);
}

export async function logoutUser(userId) {
  await prisma.user.update({
    where: { id: userId },
    data: { lastActivityAt: null },
  });
}

export async function generateAdminApprovalKey(adminUser) {
  if (adminUser.role !== 'ADMIN') {
    throw new HttpError(403, 'Hanya Admin yang dapat meminta approval key.');
  }
  const approvalKey = await issueAdminApprovalTokenAsync(adminUser);
  return {
    adminApprovalKey: approvalKey,
    expiresInSeconds: 900,
  };
}

export async function requestForgotPassword({ email }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  const ownerContact = {
    name: process.env.OWNER_CONTACT_NAME || 'Bu Kos',
    whatsapp: process.env.OWNER_CONTACT_WA || '081234567890',
  };

  if (!cleanEmail) {
    throw new HttpError(400, 'Email wajib diisi.');
  }

  const user = await prisma.user.findUnique({ where: { email: cleanEmail } });
  if (!user) {
    return {
      flow: 'CONTACT_OWNER',
      message:
        'Jika akun terdaftar, silakan ikuti instruksi pemulihan atau hubungi pemilik kos.',
      ownerContact,
    };
  }

  // Sesuai flowchart: Penghuni diarahkan hubungi admin; Admin mendapat kode OTP 6 digit
  if (user.role === 'PENGHUNI') {
    return {
      flow: 'CONTACT_OWNER',
      message:
        'Untuk reset kata sandi penghuni, silakan hubungi Pemilik Kos agar akun dipulihkan.',
      ownerContact,
    };
  }

  const otpCode = String(crypto.randomInt(100000, 999999));
  const otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await prisma.user.update({
    where: { id: user.id },
    data: { otpCode, otpExpiresAt },
  });

  return {
    flow: 'OTP',
    message: 'Kode OTP reset kata sandi telah dibuat (berlaku 10 menit).',
    // Ditampilkan hanya di non-production untuk memudahkan demo localhost
    ...(process.env.NODE_ENV !== 'production' ? { demoOtp: otpCode } : {}),
    ownerContact,
  };
}

export async function resetPasswordWithOtp({ email, otpCode, newPassword }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail || !otpCode || !newPassword) {
    throw new HttpError(400, 'Email, kode OTP, dan kata sandi baru wajib diisi.');
  }
  if (String(newPassword).length < 6) {
    throw new HttpError(400, 'Kata sandi baru minimal 6 karakter.');
  }

  const user = await prisma.user.findUnique({ where: { email: cleanEmail } });
  if (
    !user ||
    !user.otpCode ||
    user.otpCode !== String(otpCode).trim() ||
    !user.otpExpiresAt ||
    new Date(user.otpExpiresAt).getTime() < Date.now()
  ) {
    throw new HttpError(400, 'Kode OTP tidak valid atau sudah kedaluwarsa.');
  }

  const hashedPassword = await bcrypt.hash(String(newPassword), 10);
  await prisma.user.update({
    where: { id: user.id },
    data: {
      password: hashedPassword,
      otpCode: null,
      otpExpiresAt: null,
      failedLoginAttempts: 0,
      lockoutCount: 0,
      lockedUntil: null,
      isBlocked: false,
    },
  });

  return { message: 'Kata sandi berhasil diperbarui. Silakan login kembali.' };
}

export async function unblockUserAccount(userId) {
  const id = Number(userId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new HttpError(400, 'ID user tidak valid.');
  }

  const updated = await prisma.user.update({
    where: { id },
    data: {
      failedLoginAttempts: 0,
      lockoutCount: 0,
      lockedUntil: null,
      isBlocked: false,
    },
    select: { id: true, nama: true, email: true, isBlocked: true },
  });

  return updated;
}
