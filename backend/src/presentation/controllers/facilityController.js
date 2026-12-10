import {
  createFacility,
  deleteFacility,
  listFacilities,
  updateFacility,
} from '../../application/master/facilityService.js';
import { asyncHandler, sendSuccess } from '../utils/response.js';

export const getFacilities = asyncHandler(async (_req, res) => {
  const data = await listFacilities();
  return sendSuccess(res, { message: 'Daftar fasilitas berhasil diambil.', data });
});

export const postFacility = asyncHandler(async (req, res) => {
  const data = await createFacility(req.body || {});
  return sendSuccess(res, { statusCode: 201, message: 'Fasilitas berhasil ditambahkan.', data });
});

export const putFacility = asyncHandler(async (req, res) => {
  const data = await updateFacility(req.params.id, req.body || {});
  return sendSuccess(res, { message: 'Fasilitas berhasil diperbarui.', data });
});

export const removeFacility = asyncHandler(async (req, res) => {
  const data = await deleteFacility(req.params.id);
  return sendSuccess(res, { message: 'Fasilitas berhasil dihapus.', data });
});
