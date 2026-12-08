import { COMPLAINT_STATUS } from '../../services/complaintService';

export function formatComplaintTimestamp(isoString) {
  if (!isoString) return 'Tanggal tidak tersedia';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Tanggal tidak tersedia';

  const day = String(date.getDate()).padStart(2, '0');
  const month = new Intl.DateTimeFormat('id-ID', { month: 'long' }).format(date);
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${day} ${month} ${year}. ${hours}:${minutes}`;
}

export function getComplaintDateParts(isoString) {
  if (!isoString) return { month: '', year: '' };
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return { month: '', year: '' };

  return {
    month: String(date.getMonth() + 1).padStart(2, '0'),
    year: String(date.getFullYear()),
  };
}

export function getComplaintStatusBadgeClass(status) {
  if (status === COMPLAINT_STATUS.RESOLVED) return 'k-badge k-badge--success';
  if (status === COMPLAINT_STATUS.IN_PROGRESS) return 'status-pill neutral';
  return 'k-badge k-badge--warning';
}
