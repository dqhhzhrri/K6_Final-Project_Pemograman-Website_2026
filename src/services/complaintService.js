import { emitDataChange } from './dataChangeService.js';

const COMPLAINTS_KEY = 'kostku_complaints';

export const COMPLAINT_STATUS = {
  PENDING: 'Menunggu',
  IN_PROGRESS: 'Diproses',
  RESOLVED: 'Selesai',
};

export const SEED_COMPLAINTS = [
  {
    id: 'complaint-seed-1',
    tenantId: 'tenant-1',
    description:
      'Permisi Bu, ini lemari di kamar saya pintu nya copot. Bisa tolong dibenerin ga ya?',
    createdAt: '2026-12-01T09:30:00+07:00',
    status: COMPLAINT_STATUS.PENDING,
    response: '',
    respondedAt: null,
  },
  {
    id: 'complaint-seed-2',
    tenantId: 'tenant-5',
    description:
      'Bu, lampu kamar mandi di Kamar D berkedip terus dari kemarin malam. Boleh minta tolong diganti?',
    createdAt: '2026-12-07T18:45:00+07:00',
    status: COMPLAINT_STATUS.PENDING,
    response: '',
    respondedAt: null,
  },
  {
    id: 'complaint-seed-3',
    tenantId: 'tenant-2',
    description:
      'Bu, AC di kamar B kurang dingin sejak kemarin sore dan agak berisik saat dinyalakan.',
    createdAt: '2026-12-03T14:15:00+07:00',
    status: COMPLAINT_STATUS.IN_PROGRESS,
    response: 'Teknisi AC sudah dijadwalkan datang besok pagi pukul 10.00 ya.',
    respondedAt: '2026-12-03T16:00:00+07:00',
  },
  {
    id: 'complaint-seed-4',
    tenantId: 'tenant-3',
    description:
      'Kran air di kamar mandi kamar E sedikit bocor, mohon bantuannya untuk dicek.',
    createdAt: '2026-11-24T11:20:00+07:00',
    status: COMPLAINT_STATUS.RESOLVED,
    response: 'Sudah diganti kran baru oleh tukang hari ini. Terima kasih laporannya.',
    respondedAt: '2026-11-24T15:45:00+07:00',
  },
  {
    id: 'complaint-seed-5',
    tenantId: 'tenant-4',
    description:
      'WiFi di area Kamar C sempat putus-putus malam ini, apakah sedang ada gangguan?',
    createdAt: '2025-12-15T20:10:00+07:00',
    status: COMPLAINT_STATUS.RESOLVED,
    response: 'Router sudah di-restart dan jaringan kembali normal ya.',
    respondedAt: '2025-12-15T20:40:00+07:00',
  },
];

function readComplaints() {
  try {
    const data = JSON.parse(localStorage.getItem(COMPLAINTS_KEY));
    if (Array.isArray(data)) return data;
  } catch {
    // Invalid saved data is replaced with seed complaints.
  }
  localStorage.setItem(COMPLAINTS_KEY, JSON.stringify(SEED_COMPLAINTS));
  return SEED_COMPLAINTS;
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
    status: COMPLAINT_STATUS.PENDING,
    response: '',
    respondedAt: null,
  };
  writeComplaints([complaint, ...readComplaints()]);
  return complaint;
}

export function respondComplaint(complaintId, { response, status }) {
  const trimmedResponse = String(response || '').trim();
  if (!trimmedResponse) {
    throw new Error('Tanggapan pemilik wajib diisi.');
  }

  const validStatuses = Object.values(COMPLAINT_STATUS);
  const nextStatus = validStatuses.includes(status)
    ? status
    : COMPLAINT_STATUS.IN_PROGRESS;
  const respondedAt = new Date().toISOString();

  let updated = null;
  const complaints = readComplaints().map((complaint) => {
    if (complaint.id !== complaintId) return complaint;
    updated = {
      ...complaint,
      response: trimmedResponse,
      status: nextStatus,
      respondedAt,
    };
    return updated;
  });

  if (!updated) {
    throw new Error('Komplain tidak ditemukan.');
  }

  writeComplaints(complaints);
  return updated;
}

export function resolveComplaint(complaintId) {
  const complaints = readComplaints().map((complaint) =>
    complaint.id === complaintId
      ? { ...complaint, status: COMPLAINT_STATUS.RESOLVED }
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

export function resetComplaintDemoData() {
  writeComplaints(SEED_COMPLAINTS);
}
