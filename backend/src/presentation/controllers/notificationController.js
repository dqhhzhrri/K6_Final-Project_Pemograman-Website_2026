import { getNotifications } from '../../application/notification/notificationService.js';
import { asyncHandler, sendSuccess } from '../utils/response.js';

export const getNotifikasi = asyncHandler(async (req, res) => {
  const data = await getNotifications(req.user);
  return sendSuccess(res, { message: 'Notifikasi berhasil diambil.', data });
});
