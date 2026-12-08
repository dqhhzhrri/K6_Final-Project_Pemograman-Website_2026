import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { RiSearchLine } from '@remixicon/react';
import SummaryCard from '../../components/owner/SummaryCard';
import VerificationCard, { ReceiptPreview } from '../../components/owner/VerificationCard';
import Button from '../../components/common/Button';
import { BILL_STATUS, getBills, verifyPayment } from '../../services/paymentService';
import { getTenants } from '../../services/tenantService';
import useKostkuData from '../../hooks/useKostkuData';

const STATUS_OPTIONS = [
  { value: '', label: 'Status' },
  { value: 'menunggu', label: 'Menunggu' },
  { value: 'terverifikasi', label: 'Terverifikasi' },
  { value: 'ditolak', label: 'Ditolak' },
];

const METHOD_OPTIONS = [
  { value: '', label: 'Metode' },
  { value: 'transfer', label: 'Transfer' },
  { value: 'qris', label: 'QRIS' },
  { value: 'ewallet', label: 'E-Wallet' },
  { value: 'cash', label: 'Tunai' },
];

function formatTotal(amount) {
  return `Total (Rp ${new Intl.NumberFormat('id-ID').format(amount)})`;
}

function formatSubmittedAt(value) {
  if (!value) return 'Tanggal tidak tersedia';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

function getMethodLabel(method) {
  return {
    transfer: 'Transfer',
    qris: 'QRIS',
    ewallet: 'E-Wallet',
    cash: 'Tunai',
  }[method] || 'Belum dipilih';
}

function toVerificationItem(bill, tenants) {
  const tenant = tenants.find((item) => item.id === bill.tenantId);
  if (!tenant) return null;
  const status = {
    [BILL_STATUS.PENDING]: 'menunggu',
    [BILL_STATUS.PAID]: 'terverifikasi',
    [BILL_STATUS.REJECTED]: 'ditolak',
  }[bill.status];
  if (!status) return null;

  return {
    ...bill,
    name: tenant.name,
    room: `Kamar ${bill.room || tenant.roomCode || '-'}`,
    submittedAt: formatSubmittedAt(bill.paidAt),
    method: getMethodLabel(bill.method),
    status,
    avatar: tenant.avatar,
    receipt: bill.receipt || {
      date: formatSubmittedAt(bill.paidAt),
      reference: bill.id,
      source: tenant.name,
      txType: 'Pembayaran sewa',
      targetBank: 'KostKu',
    },
    rejectReason: bill.note,
  };
}

export default function PaymentVerification() {
  useKostkuData();
  const location = useLocation();
  const tenants = getTenants();
  const items = getBills()
    .map((bill) => toVerificationItem(bill, tenants))
    .filter(Boolean);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [methodFilter, setMethodFilter] = useState('');
  const [previewBillId, setPreviewBillId] = useState(null);
  const [dismissedFocusKey, setDismissedFocusKey] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [error, setError] = useState('');

  const routeFocusBillId =
    location.state?.focusBillId &&
    location.state?.focusAt !== dismissedFocusKey
      ? location.state.focusBillId
      : null;

  const previewItem =
    items.find((item) => item.id === (previewBillId ?? routeFocusBillId)) || null;

  function closePreviewModal() {
    setPreviewBillId(null);
    if (location.state?.focusAt) {
      setDismissedFocusKey(location.state.focusAt);
    }
  }

  const pendingItems = items.filter((item) => item.status === 'menunggu');
  const pendingCount = pendingItems.length;
  const pendingTotal = pendingItems.reduce((sum, item) => sum + item.amount, 0);
  const date = new Date();
  const currentMonth = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  const approvedItems = items.filter(
    (item) =>
      item.status === 'terverifikasi' &&
      (item.verifiedAt || item.paidAt || '').startsWith(currentMonth)
  );
  const rejectedItems = items.filter(
    (item) =>
      item.status === 'ditolak' &&
      (item.verifiedAt || item.paidAt || '').startsWith(currentMonth)
  );
  const approvedCount = approvedItems.length;
  const approvedTotal = approvedItems.reduce((sum, item) => sum + item.amount, 0);
  const rejectedCount = rejectedItems.length;
  const rejectedTotal = rejectedItems.reduce((sum, item) => sum + item.amount, 0);

  const filteredItems = items.filter((item) => {
    if (statusFilter && item.status !== statusFilter) return false;
    if (methodFilter && item.method !== getMethodLabel(methodFilter)) return false;

    if (query.trim()) {
      const q = query.trim().toLowerCase();
      const match =
        item.name.toLowerCase().includes(q) ||
        item.room.toLowerCase().includes(q) ||
        item.method.toLowerCase().includes(q) ||
        item.receipt.reference.toLowerCase().includes(q);
      if (!match) return false;
    }

    return true;
  });

  function handleApprove(target) {
    try {
      verifyPayment(target.id, { approved: true });
      setError('');
      closePreviewModal();
    } catch (err) {
      setError(err.message || 'Gagal memverifikasi pembayaran.');
    }
  }

  function openRejectModal(target) {
    setRejectTarget(target);
    setRejectReason('');
  }

  function handleConfirmReject(e) {
    e.preventDefault();
    if (!rejectTarget) return;

    const note = rejectReason.trim() || 'Bukti pembayaran tidak valid';
    try {
      verifyPayment(rejectTarget.id, { approved: false, note });
      setError('');
      closePreviewModal();
      setRejectTarget(null);
      setRejectReason('');
    } catch (err) {
      setError(err.message || 'Gagal menolak pembayaran.');
    }
  }

  return (
    <div>
      <div className="verification-header-row">
        <h1 className="page-title">Verifikasi Pembayaran</h1>

        <div className="finance-filter-controls">
          <label className="finance-search-box">
            <RiSearchLine size={16} color="#47484C" aria-hidden="true" />
            <input
              type="search"
              placeholder="Cari transaksi"
              aria-label="Cari transaksi"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>

          <select
            className="finance-select"
            aria-label="Filter status verifikasi"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value || 'all-status'} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            className="finance-select"
            aria-label="Filter metode pembayaran"
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
          >
            {METHOD_OPTIONS.map((opt) => (
              <option key={opt.value || 'all-method'} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && <div className="tenant-form-error" role="alert">{error}</div>}

      <div className="verification-layout">
        <aside className="verification-sidebar" aria-label="Ringkasan Verifikasi">
          <SummaryCard
            title="Menunggu Verifikasi"
            value={`${pendingCount} Transaksi`}
            subtitle={formatTotal(pendingTotal)}
          />
          <SummaryCard
            title="Terverifikasi bulan ini"
            value={`${approvedCount} Transaksi`}
            subtitle={formatTotal(approvedTotal)}
          />
          <SummaryCard
            title="Ditolak bulan ini"
            value={`${rejectedCount} Transaksi`}
            subtitle={formatTotal(rejectedTotal)}
          />
        </aside>

        <section className="verification-grid" aria-label="Daftar Verifikasi Pembayaran">
          {filteredItems.length === 0 ? (
            <div className="kost-card verification-empty-card">
              Tidak ada transaksi verifikasi. Pembayaran penghuni akan muncul di sini setelah bukti dikirim.
            </div>
          ) : (
            filteredItems.map((item) => (
              <VerificationCard
                key={item.id}
                item={item}
                onApprove={handleApprove}
                onReject={openRejectModal}
                onPreviewReceipt={(selected) => setPreviewBillId(selected.id)}
              />
            ))
          )}
        </section>
      </div>

      {previewItem && (
        <div
          className="finance-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="receipt-modal-title"
          onClick={closePreviewModal}
        >
          <div
            className="kost-card finance-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="finance-modal-header">
              <h3 id="receipt-modal-title" className="finance-modal-title">
                Bukti Transfer — {previewItem.name} ({previewItem.room})
              </h3>
            </div>

            <ReceiptPreview receipt={previewItem.receipt} />

            <div className="finance-modal-actions" style={{ marginTop: '1rem' }}>
              {previewItem.status === 'menunggu' && (
                <>
                  <button
                    type="button"
                    className="verify-action-btn reject"
                    onClick={() => openRejectModal(previewItem)}
                  >
                    Tolak
                  </button>
                  <button
                    type="button"
                    className="verify-action-btn approve"
                    onClick={() => handleApprove(previewItem)}
                  >
                    Terima
                  </button>
                </>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={closePreviewModal}
              >
                Tutup
              </Button>
            </div>
          </div>
        </div>
      )}

      {rejectTarget && (
        <div
          className="finance-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reject-modal-title"
          onClick={() => setRejectTarget(null)}
        >
          <form
            className="kost-card finance-modal"
            onSubmit={handleConfirmReject}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="finance-modal-header">
              <h3 id="reject-modal-title" className="finance-modal-title">
                Tolak Pembayaran {rejectTarget.name}
              </h3>
            </div>
            <p className="verification-user-meta">
              {rejectTarget.room} • {rejectTarget.method}
            </p>
            <textarea
              className="reject-textarea"
              placeholder="Contoh: Bukti transfer buram atau nominal tidak sesuai"
              aria-label="Alasan penolakan"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
            />
            <div className="finance-modal-actions">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setRejectTarget(null)}
              >
                Batal
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Konfirmasi Tolak
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
