import { Router } from 'express';
import {
  createAdminApprovalKey,
  forgotPassword,
  login,
  logout,
  me,
  resetPassword,
  unblockUser,
  verifyAdminAccess,
} from '../controllers/authController.js';
import { authMiddleware } from '../middlewares/authMiddleware.js';
import { requireRole } from '../middlewares/roleMiddleware.js';
import { requireAdminApprovalKey } from '../middlewares/adminKeyMiddleware.js';
import { createIpRateLimiter } from '../middlewares/rateLimitMiddleware.js';

const router = Router();

const loginRateLimiter = createIpRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 20,
  message: 'Terlalu banyak percobaan login dari IP ini. Coba lagi dalam 15 menit.',
});

const recoveryRateLimiter = createIpRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 10,
  message: 'Terlalu banyak permintaan pemulihan kata sandi. Coba lagi nanti.',
});

router.post('/login', loginRateLimiter, login);
router.post('/forgot-password', recoveryRateLimiter, forgotPassword);
router.post('/reset-password', recoveryRateLimiter, resetPassword);

router.get('/me', authMiddleware, me);
router.post('/logout', authMiddleware, logout);
router.post('/admin-approval-key', authMiddleware, requireRole('ADMIN'), createAdminApprovalKey);
// Endpoint verifikasi asinkron untuk FE ProtectedRoute (/owner/*) — butuh JWT + role ADMIN + approval key
router.get(
  '/verify-admin',
  authMiddleware,
  requireRole('ADMIN'),
  requireAdminApprovalKey,
  verifyAdminAccess
);
router.post(
  '/unblock/:userId',
  authMiddleware,
  requireRole('ADMIN'),
  requireAdminApprovalKey,
  unblockUser
);

export default router;
