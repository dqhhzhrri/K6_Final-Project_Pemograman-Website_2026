import {
  listOwnerNotifications,
  listTenantNotifications,
  markTenantNotificationRead,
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

export const markTenantNotificationAsRead = asyncHandler(async (req, res) => {
  const data = await markTenantNotificationRead(req.user, req.body?.notificationId);
  return sendSuccess(res, {
    message: 'Status notifikasi berhasil diperbarui.',
    data,
  });
});
