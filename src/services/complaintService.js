import { apiRequest } from './apiClient.js';
import { emitDataChange } from './dataChangeService.js';
import { DEFAULT_AVATAR } from './tenantService.js';

export const COMPLAINT_STATUS = {
  PENDING: 'Menunggu',
  IN_PROGRESS: 'Diproses',
  RESOLVED: 'Selesai',
};

const DB_TO_FE_STATUS = {
  MENUNGGU: COMPLAINT_STATUS.PENDING,
  DIPROSES: COMPLAINT_STATUS.IN_PROGRESS,
  SELESAI: COMPLAINT_STATUS.RESOLVED,
};

const FE_TO_DB_STATUS = {
  Menunggu: 'MENUNGGU',
  Diproses: 'DIPROSES',
  Selesai: 'SELESAI',
  MENUNGGU: 'MENUNGGU',
  DIPROSES: 'DIPROSES',
  SELESAI: 'SELESAI',
};

let complaintsCache = [];

function mapApiComplaint(c) {
  const roomCode = c.penghuni?.kamar?.nomorKamar || '';
  return {
    id: c.id,
    tenantId: c.penghuniId ?? c.penghuni?.id ?? null,
    tenantName: c.penghuni?.nama || 'Penghuni Kost',
    room: roomCode ? `Kamar ${roomCode}` : 'Kamar -',
    avatar: c.penghuni?.avatarUrl || DEFAULT_AVATAR,
    description: c.deskripsi || '',
    createdAt: c.createdAt,
    status: DB_TO_FE_STATUS[c.status] || COMPLAINT_STATUS.PENDING,
    response: c.tanggapan || '',
    respondedAt: c.respondedAt || null,
  };
}

export function setComplaintsCache(apiComplaints = []) {
  complaintsCache = Array.isArray(apiComplaints) ? apiComplaints.map(mapApiComplaint) : [];
}

export function clearComplaintsCache() {
  complaintsCache = [];
}

export function getComplaints() {
  return complaintsCache;
}

export async function refreshComplaints() {
  const res = await apiRequest('/api/komplain');
  setComplaintsCache(res.data);
  emitDataChange();
  return complaintsCache;
}

export async function addComplaint({ tenantId, description }) {
  const clean = String(description || '').trim();
  if (!clean) throw new Error('Isi komplain wajib diisi.');

  const res = await apiRequest('/api/komplain', {
    method: 'POST',
    body: {
      deskripsi: clean,
      ...(tenantId ? { penghuniId: tenantId } : {}),
    },
  });

  const created = mapApiComplaint(res.data);
  complaintsCache = [created, ...complaintsCache];
  emitDataChange();
  return created;
}

export async function respondComplaint(complaintId, { response, status }) {
  const clean = String(response || '').trim();
  if (!clean) throw new Error('Tanggapan pemilik wajib diisi.');

  const dbStatus = FE_TO_DB_STATUS[status] || 'DIPROSES';
  const res = await apiRequest(`/api/komplain/${complaintId}/respond`, {
    method: 'PATCH',
    body: { tanggapan: clean, status: dbStatus },
  });

  const updated = mapApiComplaint(res.data);
  complaintsCache = complaintsCache.map((c) =>
    String(c.id) === String(updated.id) ? updated : c
  );
  emitDataChange();
  return updated;
}

export async function deleteComplaint(complaintId) {
  await apiRequest(`/api/komplain/${complaintId}`, { method: 'DELETE' });
  complaintsCache = complaintsCache.filter((c) => String(c.id) !== String(complaintId));
  emitDataChange();
}

export async function resetComplaintDemoData() {
  await refreshComplaints();
}
