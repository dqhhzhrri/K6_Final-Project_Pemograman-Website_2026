import {
  createComplaint,
  deleteComplaint,
  listComplaints,
  respondComplaint,
} from '../../application/master/complaintService.js';
import { asyncHandler, sendSuccess } from '../utils/response.js';

export const getComplaints = asyncHandler(async (req, res) => {
  const data = await listComplaints(req.user, req.query);
  const { data: complaints, ...meta } = data;
  return sendSuccess(res, { message: 'Daftar komplain berhasil diambil.', data: complaints, meta });
});

export const postComplaint = asyncHandler(async (req, res) => {
  const data = await createComplaint(req.user, req.body || {});
  return sendSuccess(res, { statusCode: 201, message: 'Komplain berhasil dikirim.', data });
});

export const patchRespondComplaint = asyncHandler(async (req, res) => {
  const data = await respondComplaint(req.params.id, req.body || {});
  return sendSuccess(res, { message: 'Tanggapan komplain berhasil disimpan.', data });
});

export const removeComplaint = asyncHandler(async (req, res) => {
  const data = await deleteComplaint(req.user, req.params.id);
  return sendSuccess(res, { message: 'Komplain berhasil dihapus.', data });
});
