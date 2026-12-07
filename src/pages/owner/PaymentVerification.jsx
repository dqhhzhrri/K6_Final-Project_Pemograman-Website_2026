import { useState } from 'react';
import { RiSearchLine } from '@remixicon/react';
import SummaryCard from '../../components/owner/SummaryCard';
import VerificationCard, { ReceiptPreview } from '../../components/owner/VerificationCard';
import Button from '../../components/common/Button';

const INITIAL_VERIFICATIONS = [
  {
    id: 'ver-1',
    name: 'Einstein',
    room: 'Kamar A',
    submittedAt: '01 Desember 2026. 09:30',
    amount: 1500000,
    method: 'Transfer by BRI',
    status: 'menunggu',
    avatar:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/Einstein_1921_by_F_Schmutzer_-_restoration.jpg/220px-Einstein_1921_by_F_Schmutzer_-_restoration.jpg',
    receipt: {
      date: '01 Des 2026 | 09:28:14 WIB',
      reference: '487192274579',
      source: 'EINSTEIN (5594 **** **** 532)',
      txType: 'Transfer bank lain',
      targetBank: 'BANK BCA',
    },
  },
  {
    id: 'ver-2',
    name: 'Steven',
    room: 'Kamar B',
    submittedAt: '01 Desember 2026. 11:30',
    amount: 1500000,
    method: 'Transfer by BRI',
    status: 'menunggu',
    avatar:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ed/Steven_Weinberg_2010.jpg/220px-Steven_Weinberg_2010.jpg',
    receipt: {
      date: '01 Des 2026 | 11:27:42 WIB',
      reference: '487192274580',
      source: 'STEVEN W (5594 **** **** 532)',
      txType: 'Transfer bank lain',
      targetBank: 'BANK BCA',
    },
  },
  {
    id: 'ver-3',
    name: 'Nikola',
    room: 'Kamar E',
    submittedAt: '21 November 2026. 08:30',
    amount: 1500000,
    method: 'Transfer by BRI',
    status: 'menunggu',
    avatar:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/7/79/Tesla_circa_1890.jpeg/220px-Tesla_circa_1890.jpeg',
    receipt: {
      date: '21 Nov 2026 | 08:26:05 WIB',
      reference: '487192274581',
      source: 'NIKOLA T (5594 **** **** 532)',
      txType: 'Transfer bank lain',
      targetBank: 'BANK BCA',
    },
  },
];

const STATUS_OPTIONS = [
  { value: '', label: 'Status' },
  { value: 'menunggu', label: 'Menunggu' },
  { value: 'terverifikasi', label: 'Terverifikasi' },
  { value: 'ditolak', label: 'Ditolak' },
];

const METHOD_OPTIONS = [
  { value: '', label: 'Metode' },
  { value: 'Transfer by BRI', label: 'Transfer by BRI' },
  { value: 'QRIS', label: 'QRIS' },
  { value: 'E-Wallet', label: 'E-Wallet' },
];

function formatTotal(amount) {
  return `Total (Rp ${new Intl.NumberFormat('id-ID').format(amount)})`;
}

export default function PaymentVerification() {
  const [items, setItems] = useState(INITIAL_VERIFICATIONS);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [methodFilter, setMethodFilter] = useState('');
  const [previewItem, setPreviewItem] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  // Hitung ringkasan dinamis berbasis baseline data bulan ini
  const pendingItems = items.filter((item) => item.status === 'menunggu');
  const approvedNew = items.filter((item) => item.status === 'terverifikasi');
  const rejectedNew = items.filter((item) => item.status === 'ditolak');

  const pendingCount = pendingItems.length;
  const pendingTotal = pendingItems.reduce((sum, item) => sum + item.amount, 0);

  const approvedCount = 14 + approvedNew.length;
  const approvedTotal =
    16000000 + approvedNew.reduce((sum, item) => sum + item.amount, 0);

  const rejectedCount = 1 + rejectedNew.length;
  const rejectedTotal =
    1500000 + rejectedNew.reduce((sum, item) => sum + item.amount, 0);

  const filteredItems = items.filter((item) => {
    if (statusFilter && item.status !== statusFilter) return false;
    if (methodFilter && item.method !== methodFilter) return false;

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
    setItems((prev) =>
      prev.map((item) =>
        item.id === target.id
          ? { ...item, status: 'terverifikasi', rejectReason: '' }
          : item
      )
    );
    if (previewItem?.id === target.id) {
      setPreviewItem(null);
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
    setItems((prev) =>
      prev.map((item) =>
        item.id === rejectTarget.id
          ? { ...item, status: 'ditolak', rejectReason: note }
          : item
      )
    );

    if (previewItem?.id === rejectTarget.id) {
      setPreviewItem(null);
    }
    setRejectTarget(null);
    setRejectReason('');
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
              Tidak ada transaksi verifikasi yang sesuai filter.
            </div>
          ) : (
            filteredItems.map((item) => (
              <VerificationCard
                key={item.id}
                item={item}
                onApprove={handleApprove}
                onReject={openRejectModal}
                onPreviewReceipt={setPreviewItem}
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
          onClick={() => setPreviewItem(null)}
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
                onClick={() => setPreviewItem(null)}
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
