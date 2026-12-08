import { useEffect, useState } from 'react';
import Button from '../common/Button';
import { COMPLAINT_STATUS } from '../../services/complaintService';
import {
  formatComplaintTimestamp,
  getComplaintStatusBadgeClass,
} from './complaintUtils';

const RESPONSE_STATUS_OPTIONS = [
  COMPLAINT_STATUS.PENDING,
  COMPLAINT_STATUS.IN_PROGRESS,
  COMPLAINT_STATUS.RESOLVED,
];

export default function ComplaintDetailModal({
  complaint,
  onClose,
  onSubmitResponse,
}) {
  const [responseText, setResponseText] = useState(complaint?.response || '');
  const [status, setStatus] = useState(
    complaint?.status === COMPLAINT_STATUS.PENDING
      ? COMPLAINT_STATUS.IN_PROGRESS
      : complaint?.status || COMPLAINT_STATUS.IN_PROGRESS
  );
  const [error, setError] = useState('');

  useEffect(() => {
    if (!complaint) return undefined;

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [complaint, onClose]);

  if (!complaint) return null;

  function handleSubmit(event) {
    event.preventDefault();
    setError('');

    if (!responseText.trim()) {
      setError('Tanggapan pemilik wajib diisi sebelum mengirim.');
      return;
    }

    onSubmitResponse(complaint.id, {
      response: responseText,
      status,
    });
  }

  return (
    <div
      className="finance-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="complaint-modal-title"
      onClick={onClose}
    >
      <form
        className="kost-card finance-modal complaint-modal"
        onSubmit={handleSubmit}
        onClick={(event) => event.stopPropagation()}
        noValidate
      >
        <div className="complaint-modal-header">
          <div className="complaint-user">
            <img
              src={complaint.avatar}
              alt={complaint.tenantName}
              className="verification-avatar"
            />
            <div>
              <h3 id="complaint-modal-title" className="finance-modal-title">
                {complaint.tenantName}
              </h3>
              <div className="verification-user-meta">
                {complaint.room} • {complaint.submittedAt}
              </div>
            </div>
          </div>

          <span className={getComplaintStatusBadgeClass(complaint.status)}>
            {complaint.status}
          </span>
        </div>

        <div className="complaint-detail-box">
          <div className="complaint-detail-box-label">Isi Komplain</div>
          <p className="complaint-detail-box-text">{complaint.description}</p>
        </div>

        <div className="k-field" style={{ marginBottom: '0.85rem' }}>
          <span className="complaint-field-label">Status Tindak Lanjut</span>
          <div className="room-quick-chips" role="group" aria-label="Status komplain">
            {RESPONSE_STATUS_OPTIONS.map((option) => (
              <button
                key={option}
                type="button"
                className={`room-chip-btn ${status === option ? 'active' : ''}`}
                onClick={() => setStatus(option)}
              >
                {option}
              </button>
            ))}
          </div>
        </div>

        <div className="k-field">
          <label htmlFor="owner-complaint-response">Tanggapan Pemilik Kos</label>
          <textarea
            id="owner-complaint-response"
            className="reject-textarea"
            style={{ margin: '0.15rem 0 0.5rem' }}
            placeholder="Tulis tanggapan untuk penghuni, misalnya jadwal perbaikan atau keterangan tindak lanjut..."
            value={responseText}
            onChange={(event) => setResponseText(event.target.value)}
            required
          />
          {complaint.respondedAt && (
            <span className="k-field-hint">
              Terakhir ditanggapi: {formatComplaintTimestamp(complaint.respondedAt)}
            </span>
          )}
        </div>

        {error && (
          <div className="tenant-form-error" role="alert">
            {error}
          </div>
        )}

        <div className="finance-modal-actions" style={{ marginTop: '1.15rem' }}>
          <Button variant="outline" size="sm" onClick={onClose}>
            Tutup
          </Button>
          <Button type="submit" variant="primary" size="sm">
            Kirim Tanggapan
          </Button>
        </div>
      </form>
    </div>
  );
}
