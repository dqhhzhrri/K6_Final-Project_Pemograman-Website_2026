import {
  createTenant,
  deleteTenant,
  getTenantById,
  listTenants,
  updateTenant,
} from '../../application/master/tenantService.js';
import { asyncHandler, sendSuccess } from '../utils/response.js';

export const getTenants = asyncHandler(async (req, res) => {
  const data = await listTenants(req.query);
  const { data: tenants, ...meta } = data;
  return sendSuccess(res, { message: 'Daftar penghuni berhasil diambil.', data: tenants, meta });
});

export const getTenant = asyncHandler(async (req, res) => {
  const data = await getTenantById(req.params.id);
  return sendSuccess(res, { message: 'Detail penghuni berhasil diambil.', data });
});

export const postTenant = asyncHandler(async (req, res) => {
  const data = await createTenant(req.body || {}, req.user?.id);
  return sendSuccess(res, { statusCode: 201, message: 'Penghuni berhasil ditambahkan.', data });
});

export const putTenant = asyncHandler(async (req, res) => {
  const data = await updateTenant(req.params.id, req.body || {});
  return sendSuccess(res, { message: 'Data penghuni berhasil diperbarui.', data });
});

export const removeTenant = asyncHandler(async (req, res) => {
  const data = await deleteTenant(req.params.id);
  return sendSuccess(res, { message: 'Penghuni berhasil dihapus.', data });
});
