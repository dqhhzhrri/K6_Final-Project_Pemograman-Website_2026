import {
  createRoom,
  deleteRoom,
  getRoomById,
  listRooms,
  updateRoom,
} from '../../application/master/roomService.js';
import { asyncHandler, sendSuccess } from '../utils/response.js';

export const getRooms = asyncHandler(async (req, res) => {
  const data = await listRooms(req.user, req.query);
  const { data: rooms, ...meta } = data;
  return sendSuccess(res, { message: 'Daftar kamar berhasil diambil.', data: rooms, meta });
});

export const getRoom = asyncHandler(async (req, res) => {
  const data = await getRoomById(req.user, req.params.id);
  return sendSuccess(res, { message: 'Detail kamar berhasil diambil.', data });
});

export const postRoom = asyncHandler(async (req, res) => {
  const data = await createRoom(req.body || {});
  return sendSuccess(res, { statusCode: 201, message: 'Kamar berhasil ditambahkan.', data });
});

export const putRoom = asyncHandler(async (req, res) => {
  const data = await updateRoom(req.params.id, req.body || {});
  return sendSuccess(res, { message: 'Kamar berhasil diperbarui.', data });
});

export const removeRoom = asyncHandler(async (req, res) => {
  const data = await deleteRoom(req.params.id);
  return sendSuccess(res, { message: 'Kamar berhasil dihapus.', data });
});
