import { apiDelete, apiGet, apiPatch, apiPost } from './apiClient';
import { DEFAULT_AVATAR } from './tenantService';
import { emitDataChange } from './dataChangeService';

export const COMPLAINT_STATUS = {
  PENDING: 'Menunggu',
  IN_PROGRESS: 'Diproses',
  RESOLVED: 'Selesai',
};

function toFeStatus(status) {
  if (status === 'MENUNGGU') return COMPLAINT_STATUS.PENDING;
  if (status === 'DIPROSES') return COMPLAINT_STATUS.IN_PROGRESS;
  if (status === 'SELESAI') return COMPLAINT_STATUS.RESOLVED;
  return COMPLAINT_STATUS.PENDING;
}

function formatComplaint(complaint) {
  const penghuni = complaint.penghuni || {};
  const room = penghuni.kamar?.nomorKamar || '';
  return {
    id: String(complaint.id),
    tenantId: String(penghuni.id || ''),
    tenantName: penghuni.nama || 'Penghuni',
    room: room ? `Kamar ${room}` : '-',
    avatar: penghuni.avatarUrl || DEFAULT_AVATAR,
    description: complaint.deskripsi,
    status: toFeStatus(complaint.status),
    response: complaint.tanggapan || '',
    respondedAt: complaint.respondedAt,
    createdAt: complaint.createdAt,
    submittedAt: complaint.createdAt,
  };
}

export async function getComplaints() {
  const data = await apiGet('/api/komplain', { params: { limit: 100 } });
  return (data || []).map(formatComplaint);
}

export async function addComplaint({ tenantId, description }) {
  const payload = {
    penghuniId: tenantId ? Number(tenantId) : undefined,
    deskripsi: description,
  };
  const created = await apiPost('/api/komplain', payload);
  emitDataChange();
  return formatComplaint(created);
}

export async function respondComplaint(complaintId, { response, status }) {
  const statusMap = {
    [COMPLAINT_STATUS.PENDING]: 'MENUNGGU',
    [COMPLAINT_STATUS.IN_PROGRESS]: 'DIPROSES',
    [COMPLAINT_STATUS.RESOLVED]: 'SELESAI',
  };
  const updated = await apiPatch(`/api/komplain/${complaintId}/respond`, {
    tanggapan: response,
    status: statusMap[status] || 'DIPROSES',
  }, { admin: true });
  emitDataChange();
  return formatComplaint(updated);
}

export async function deleteComplaint(complaintId) {
  const result = await apiDelete(`/api/komplain/${complaintId}`, { admin: true });
  emitDataChange();
  return result;
}

export async function resolveComplaint(complaintId) {
  return respondComplaint(complaintId, {
    response: 'Komplain ditandai selesai.',
    status: COMPLAINT_STATUS.RESOLVED,
  });
}

export async function deleteComplaintsForTenant() {
  // Tidak digunakan langsung oleh UI saat ini; backend menghapus komplain
  // ketika penghuni dihapus melalui relasi database.
  return null;
}
