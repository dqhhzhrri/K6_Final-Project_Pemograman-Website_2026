import {
  listOwnerNotifications,
  listTenantNotifications,
} from '../../application/notification/notificationService.js';
import { asyncHandler, sendSuccess } from '../utils/response.js';

export const getOwnerNotifications = asyncHandler(async (_req, res) => {
  const data = await listOwnerNotifications();
  return sendSuccess(res, {
    message: 'Notifikasi pemilik berhasil diambil.',
    data,
  });
});

export const getTenantNotifications = asyncHandler(async (req, res) => {
  const data = await listTenantNotifications(req.user);
  return sendSuccess(res, {
    message: 'Notifikasi penghuni berhasil diambil.',
    data,
  });
});
