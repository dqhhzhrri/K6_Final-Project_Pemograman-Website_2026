import { emitDataChange } from './dataChangeService.js';

const COMPLAINTS_KEY = 'kostku_complaints';

function readComplaints() {
  try {
    const data = JSON.parse(localStorage.getItem(COMPLAINTS_KEY));
    if (Array.isArray(data)) return data;
  } catch {
    // Invalid saved data is replaced with an empty list.
  }
  localStorage.setItem(COMPLAINTS_KEY, JSON.stringify([]));
  return [];
}

function writeComplaints(complaints) {
  localStorage.setItem(COMPLAINTS_KEY, JSON.stringify(complaints));
  emitDataChange();
}

export function getComplaints() {
  return readComplaints();
}

export function addComplaint({ tenantId, description }) {
  if (!tenantId || !description.trim()) {
    throw new Error('Penghuni dan isi komplain wajib diisi.');
  }

  const complaint = {
    id: `complaint-${Date.now()}`,
    tenantId,
    description: description.trim(),
    createdAt: new Date().toISOString(),
    status: 'Menunggu',
  };
  writeComplaints([...readComplaints(), complaint]);
  return complaint;
}

export function resolveComplaint(complaintId) {
  const complaints = readComplaints().map((complaint) =>
    complaint.id === complaintId
      ? { ...complaint, status: 'Selesai' }
      : complaint
  );
  writeComplaints(complaints);
}

export function deleteComplaint(complaintId) {
  writeComplaints(
    readComplaints().filter((complaint) => complaint.id !== complaintId)
  );
}

export function deleteComplaintsForTenant(tenantId) {
  writeComplaints(
    readComplaints().filter((complaint) => complaint.tenantId !== tenantId)
  );
}
