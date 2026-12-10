import {
  generateAdminApprovalKey,
  getCurrentUser,
  loginUser,
  logoutUser,
  requestForgotPassword,
  resetPasswordWithOtp,
  unblockUserAccount,
} from '../../application/auth/authService.js';
import { asyncHandler, sendSuccess } from '../utils/response.js';

export const login = asyncHandler(async (req, res) => {
  const result = await loginUser(req.body || {});
  return sendSuccess(res, {
    message: 'Login berhasil.',
    data: result,
  });
});

export const me = asyncHandler(async (req, res) => {
  const user = await getCurrentUser(req.user.id);
  return sendSuccess(res, {
    message: 'Data sesi aktif berhasil diambil.',
    data: user,
  });
});

export const logout = asyncHandler(async (req, res) => {
  await logoutUser(req.user.id);
  return sendSuccess(res, {
    message: 'Logout berhasil.',
  });
});

export const createAdminApprovalKey = asyncHandler(async (req, res) => {
  const result = await generateAdminApprovalKey(req.user);
  return sendSuccess(res, {
    message: 'Admin approval key berhasil dibuat.',
    data: result,
  });
});

export const verifyAdminAccess = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    message: 'Akses admin terverifikasi secara asinkron.',
    data: {
      verified: true,
      adminId: req.user.id,
      role: req.user.role,
      verifiedAt: new Date().toISOString(),
    },
  });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const result = await requestForgotPassword(req.body || {});
  return sendSuccess(res, {
    message: result.message,
    data: result,
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const result = await resetPasswordWithOtp(req.body || {});
  return sendSuccess(res, {
    message: result.message,
  });
});

export const unblockUser = asyncHandler(async (req, res) => {
  const result = await unblockUserAccount(req.params.userId);
  return sendSuccess(res, {
    message: 'Akun berhasil dibuka kembali.',
    data: result,
  });
});
