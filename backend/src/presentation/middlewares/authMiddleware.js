import { prisma } from '../../infrastructure/database/prisma.js';
import { verifyAccessToken } from '../../infrastructure/security/jwtService.js';
import { AUTH_LIMITS, isSessionIdleExpired } from '../../domain/shared/userPolicy.js';
import { HttpError } from '../utils/httpError.js';

const ACTIVITY_TOUCH_INTERVAL_MS = 60 * 1000;

export async function authMiddleware(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      throw new HttpError(401, 'Akses ditolak. Token login wajib disertakan.');
    }

    const token = authHeader.slice(7).trim();
    const payload = verifyAccessToken(token);

    const user = await prisma.user.findUnique({
      where: { id: Number(payload.sub) },
      select: {
        id: true,
        nama: true,
        email: true,
        role: true,
        noHp: true,
        noKtp: true,
        avatarUrl: true,
        tanggalMasuk: true,
        durasiSewa: true,
        tanggalJatuhTempo: true,
        isBlocked: true,
        lastActivityAt: true,
        kamar: { select: { id: true, nomorKamar: true, hargaDasar: true } },
      },
    });

    if (!user) {
      throw new HttpError(401, 'Akun tidak ditemukan.');
    }
    if (user.isBlocked) {
      throw new HttpError(423, 'Akun diblokir. Hubungi pemilik kos.');
    }

    // Jika user sudah logout (lastActivityAt === null), revokasi JWT lama di server
    if (!user.lastActivityAt) {
      throw new HttpError(401, 'Sesi login tidak aktif atau sudah logout. Silakan login kembali.');
    }

    const idleMinutes = Number(process.env.SESSION_IDLE_MINUTES) || AUTH_LIMITS.DEFAULT_IDLE_MINUTES;
    const now = new Date();
    if (isSessionIdleExpired(user.lastActivityAt, idleMinutes, now)) {
      throw new HttpError(
        401,
        `Sesi tidak aktif lebih dari ${idleMinutes} menit. Silakan login ulang.`
      );
    }

    // Throttle update lastActivityAt (1x/menit) agar performa 100 req < 1 detik tetap ringan
    const shouldTouch =
      !user.lastActivityAt ||
      now.getTime() - new Date(user.lastActivityAt).getTime() > ACTIVITY_TOUCH_INTERVAL_MS;
    if (shouldTouch) {
      prisma.user
        .update({ where: { id: user.id }, data: { lastActivityAt: now } })
        .catch(() => {});
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}
