import {
  getProfile,
  removeProfilePhoto,
  updateProfile,
  updateProfilePhoto,
} from '../../application/auth/profileService.js';
import { asyncHandler, sendSuccess } from '../utils/response.js';

export const getMyProfile = asyncHandler(async (req, res) => {
  const data = await getProfile(req.user.id);
  return sendSuccess(res, {
    message: 'Profil berhasil diambil.',
    data,
  });
});

export const patchMyProfile = asyncHandler(async (req, res) => {
  const data = await updateProfile(req.user.id, req.body || {});
  return sendSuccess(res, {
    message: 'Profil berhasil diperbarui.',
    data,
  });
});

export const uploadMyProfilePhoto = asyncHandler(async (req, res) => {
  const data = await updateProfilePhoto(req.user.id, req.file);
  return sendSuccess(res, {
    message: 'Foto profil berhasil diperbarui.',
    data,
  });
});

export const deleteMyProfilePhoto = asyncHandler(async (req, res) => {
  const data = await removeProfilePhoto(req.user.id);
  return sendSuccess(res, {
    message: 'Foto profil berhasil dihapus.',
    data,
  });
});
