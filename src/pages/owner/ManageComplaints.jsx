import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { RiSearchLine } from '@remixicon/react';
import ComplaintCard from '../../components/owner/ComplaintCard';
import ComplaintDetailModal from '../../components/owner/ComplaintDetailModal';
import PaginationBar from '../../components/common/PaginationBar';
import {
  formatComplaintTimestamp,
  getComplaintDateParts,
} from '../../components/owner/complaintUtils';
import useKostkuData from '../../hooks/useKostkuData';
import { getComplaints, respondComplaint } from '../../services/complaintService';
import { DEFAULT_AVATAR, getTenants } from '../../services/tenantService';
import { syncDataForRole } from '../../services/syncService';

const MONTH_OPTIONS = [
  { value: '', label: 'Bulan' },
  { value: '12', label: 'Desember' },
  { value: '11', label: 'November' },
  { value: '10', label: 'Oktober' },
  { value: '09', label: 'September' },
  { value: '08', label: 'Agustus' },
  { value: '07', label: 'Juli' },
  { value: '06', label: 'Juni' },
  { value: '05', label: 'Mei' },
  { value: '04', label: 'April' },
  { value: '03', label: 'Maret' },
  { value: '02', label: 'Februari' },
  { value: '01', label: 'Januari' },
];

function toComplaintCardItem(complaint, tenants) {
  const tenant = tenants.find((item) => item.id === complaint.tenantId);
  const { month, year } = getComplaintDateParts(complaint.createdAt);

  return {
    ...complaint,
    tenantName: tenant?.name || 'Penghuni Kost',
    room: tenant?.room || (tenant?.roomCode ? `Kamar ${tenant.roomCode}` : 'Kamar -'),
    avatar: tenant?.avatar || DEFAULT_AVATAR,
    submittedAt: formatComplaintTimestamp(complaint.createdAt),
    month,
    year,
  };
}

export default function ManageComplaints() {
  useKostkuData();
  const location = useLocation();
  const [query, setQuery] = useState('');
  const [selectedMonth, setSelectedMonth] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(6);
  const [selectedId, setSelectedId] = useState(null);
  const [dismissedFocusKey, setDismissedFocusKey] = useState(null);
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const tenants = getTenants();
  const complaints = getComplaints()
    .map((complaint) => toComplaintCardItem(complaint, tenants))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const yearOptions = [
    { value: '', label: 'Tahun' },
    ...[...new Set(complaints.map((item) => item.year).filter(Boolean))]
      .sort((a, b) => b.localeCompare(a))
      .map((year) => ({ value: year, label: year })),
  ];

  const filteredComplaints = complaints.filter((item) => {
    if (selectedMonth && item.month !== selectedMonth) return false;
    if (selectedYear && item.year !== selectedYear) return false;

    if (query.trim()) {
      const q = query.trim().toLowerCase();
      const match =
        item.tenantName.toLowerCase().includes(q) ||
        item.room.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q);
      if (!match) return false;
    }

    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filteredComplaints.length / limit));
  const safePage = Math.min(page, totalPages);
  const pagedComplaints = filteredComplaints.slice((safePage - 1) * limit, safePage * limit);

  const routeFocusId =
    location.state?.focusComplaintId &&
    location.state?.focusAt !== dismissedFocusKey
      ? location.state.focusComplaintId
      : null;

  const activeComplaint =
    complaints.find((item) => item.id === (selectedId ?? routeFocusId)) || null;

  function closeComplaintModal() {
    setSelectedId(null);
    if (location.state?.focusAt) {
      setDismissedFocusKey(location.state.focusAt);
    }
  }

  async function handleRespond(complaintId, payload) {
    try {
      const target = complaints.find((item) => item.id === complaintId);
      const updated = await respondComplaint(complaintId, payload);
      await syncDataForRole('owner').catch(() => {});
      setErrorMessage('');
      closeComplaintModal();
      setFeedbackMessage(
        `Tanggapan untuk ${target?.tenantName || 'penghuni'} berhasil disimpan (Status: ${updated.status}).`
      );
    } catch (err) {
      setErrorMessage(err.message || 'Gagal menyimpan tanggapan komplain.');
    }
  }

  return (
    <div>
      {feedbackMessage && (
        <div className="dashboard-success-banner" role="status">
          <span>{feedbackMessage}</span>
          <button
            type="button"
            className="dashboard-banner-close"
            aria-label="Tutup notifikasi"
            onClick={() => setFeedbackMessage('')}
          >
            ×
          </button>
        </div>
      )}

      {errorMessage && (
        <div className="tenant-form-error" role="alert" style={{ marginBottom: '1rem' }}>
          {errorMessage}
        </div>
      )}

      <div className="verification-header-row">
        <h1 className="page-title">Komplain Penghuni</h1>

        <div className="finance-filter-controls">
          <label className="finance-search-box">
            <RiSearchLine size={16} color="#47484C" aria-hidden="true" />
            <input
              type="search"
              placeholder="Cari nama"
              aria-label="Cari nama penghuni"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(1);
              }}
            />
          </label>

          <select
            className="finance-select"
            aria-label="Filter bulan komplain"
            value={selectedMonth}
            onChange={(event) => {
              setSelectedMonth(event.target.value);
              setPage(1);
            }}
          >
            {MONTH_OPTIONS.map((opt) => (
              <option key={opt.value || 'all-month'} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            className="finance-select"
            aria-label="Filter tahun komplain"
            value={selectedYear}
            onChange={(event) => {
              setSelectedYear(event.target.value);
              setPage(1);
            }}
          >
            {yearOptions.map((opt) => (
              <option key={opt.value || 'all-year'} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <section className="complaints-grid" aria-label="Daftar Komplain Penghuni">
        {pagedComplaints.length === 0 ? (
          <div className="kost-card verification-empty-card">
            Tidak ada komplain penghuni yang sesuai filter.
          </div>
        ) : (
          pagedComplaints.map((item) => (
            <ComplaintCard
              key={item.id}
              item={item}
              onDetail={(complaint) => setSelectedId(complaint.id)}
            />
          ))
        )}
      </section>

      <PaginationBar
        page={safePage}
        totalPages={totalPages}
        total={filteredComplaints.length}
        limit={limit}
        onPageChange={(nextPage) => setPage(nextPage)}
        onLimitChange={(nextLimit) => {
          setLimit(nextLimit);
          setPage(1);
        }}
      />

      <ComplaintDetailModal
        key={activeComplaint?.id || 'closed'}
        complaint={activeComplaint}
        onClose={closeComplaintModal}
        onSubmitResponse={handleRespond}
      />
    </div>
  );
}
