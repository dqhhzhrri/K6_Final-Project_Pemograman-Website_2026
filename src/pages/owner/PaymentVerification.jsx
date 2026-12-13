import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  RiRefreshLine,
  RiSearchLine,
  RiZoomInLine,
  RiZoomOutLine,
} from '@remixicon/react';
import SummaryCard from '../../components/owner/SummaryCard';
import VerificationCard, { ReceiptPreview } from '../../components/owner/VerificationCard';
import PaginationBar from '../../components/common/PaginationBar';
import Button from '../../components/common/Button';
import {
  BILL_STATUS,
  fetchBillsPage,
  fetchPaymentMethodsCatalog,
  getBills,
  getPaymentMethodsCatalog,
  getProofImageUrl,
  verifyPayment,
} from '../../services/paymentService';
import { getTenants } from '../../services/tenantService';
import { syncDataForRole } from '../../services/syncService';
import useKostkuData from '../../hooks/useKostkuData';

const STATUS_OPTIONS = [
  { value: '', label: 'Semua Status' },
  { value: 'menunggu', label: 'Menunggu' },
  { value: 'terverifikasi', label: 'Terverifikasi' },
  { value: 'ditolak', label: 'Ditolak' },
  { value: 'belum_bayar', label: 'Belum Bayar' },
];

const SORT_OPTIONS = [
  { value: 'createdAt:desc', label: 'Urut: Terbaru' },
  { value: 'createdAt:asc', label: 'Urut: Terlama' },
  { value: 'totalNominal:desc', label: 'Nominal: Tertinggi' },
  { value: 'totalNominal:asc', label: 'Nominal: Terendah' },
  { value: 'jatuhTempo:asc', label: 'Jatuh Tempo: Terdekat' },
  { value: 'nomorKamar:asc', label: 'Nomor Kamar: A–Z' },
];

function formatTotal(amount) {
  return `Total (Rp ${new Intl.NumberFormat('id-ID').format(amount)})`;
}

function formatSubmittedAt(value) {
  if (!value) return 'Belum diunggah';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

function getMethodLabel(method) {
  return (
    {
      transfer: 'Transfer',
      qris: 'QRIS',
      ewallet: 'E-Wallet',
      cash: 'Tunai',
    }[method] || 'Belum dipilih'
  );
}

function toVerificationItem(bill, tenants) {
  const tenant = tenants.find((item) => String(item.id) === String(bill.tenantId));
  const status =
    {
      [BILL_STATUS.PENDING]: 'menunggu',
      [BILL_STATUS.PAID]: 'terverifikasi',
      [BILL_STATUS.REJECTED]: 'ditolak',
      [BILL_STATUS.UNPAID]: 'belum_bayar',
    }[bill.status] || 'belum_bayar';

  return {
    ...bill,
    name: tenant?.name || bill.tenantName || 'Penghuni',
    room: `Kamar ${bill.room || tenant?.roomCode || '-'}`,
    submittedAt: formatSubmittedAt(bill.paidAt),
    method: getMethodLabel(bill.method),
    status,
    avatar: tenant?.avatar || bill.tenantAvatar,
    receipt: bill.receipt || {
      date: formatSubmittedAt(bill.paidAt),
      reference: bill.kodeInvoice || String(bill.id),
      source: tenant?.name || bill.tenantName || 'Penghuni',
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
  const allBills = getBills().map((bill) => toVerificationItem(bill, tenants));

  // Query state terhubung ke server-side search, filter, sort, & pagination GET /api/tagihan
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [methodFilter, setMethodFilter] = useState('');
  const [sortOption, setSortOption] = useState('createdAt:desc');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(6);

  const [methodCatalog, setMethodCatalog] = useState(() => getPaymentMethodsCatalog());

  const [previewBillId, setPreviewBillId] = useState(null);
  const [dismissedFocusKey, setDismissedFocusKey] = useState(null);
  const [zoomLevel, setZoomLevel] = useState(1.25);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [error, setError] = useState('');
  const [busyBillId, setBusyBillId] = useState(null);
  const [reloadTick, setReloadTick] = useState(0);

  const requestKey = `${page}|${limit}|${debouncedQuery}|${statusFilter}|${methodFilter}|${sortOption}|${reloadTick}`;
  const [pageResult, setPageResult] = useState({
    key: '',
    items: [],
    meta: { page: 1, limit: 6, total: 0, totalPages: 1 },
  });
  const loadingPage = pageResult.key !== requestKey;
  const pagedItems = pageResult.items;
  const meta = pageResult.meta;

  // Ambil opsi dropdown metode pembayaran dari endpoint backend GET /api/payment-methods
  useEffect(() => {
    const controller = new AbortController();
    fetchPaymentMethodsCatalog(controller.signal)
      .then((data) => {
        if (Array.isArray(data?.methods)) setMethodCatalog(data.methods);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  // Debounce input pencarian agar tidak spam server per tombol
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [query]);

  // Fetch halaman aktif langsung dari GET /api/tagihan (search, filter, sort, pagination)
  useEffect(() => {
    const controller = new AbortController();
    const [sortBy, order] = sortOption.split(':');

    fetchBillsPage(
      {
        page,
        limit,
        search: debouncedQuery,
        status: statusFilter,
        metode: methodFilter,
        sortBy,
        order,
      },
      controller.signal
    )
      .then((res) => {
        setPageResult({ key: requestKey, items: res.items, meta: res.meta });
        setError('');
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setPageResult((prev) => ({ ...prev, key: requestKey }));
        setError(err?.message || 'Gagal memuat daftar tagihan dari server.');
      });

    return () => controller.abort();
  }, [requestKey, page, limit, debouncedQuery, statusFilter, methodFilter, sortOption]);

  const items = pagedItems.map((bill) => toVerificationItem(bill, tenants));

  const routeFocusBillId =
    location.state?.focusBillId && location.state?.focusAt !== dismissedFocusKey
      ? location.state.focusBillId
      : null;

  const previewItem =
    items.find((item) => String(item.id) === String(previewBillId ?? routeFocusBillId)) ||
    allBills.find((item) => String(item.id) === String(previewBillId ?? routeFocusBillId)) ||
    null;

  function openPreviewModal(selected) {
    setPreviewBillId(selected.id);
    setZoomLevel(1.25);
  }

  function closePreviewModal() {
    setPreviewBillId(null);
    setZoomLevel(1.25);
    if (location.state?.focusAt) {
      setDismissedFocusKey(location.state.focusAt);
    }
  }

  function handleZoomOut() {
    setZoomLevel((prev) => Math.max(0.75, Number((prev - 0.25).toFixed(2))));
  }

  function handleZoomIn() {
    setZoomLevel((prev) => Math.min(2.25, Number((prev + 0.25).toFixed(2))));
  }

  function handleToggleZoom() {
    setZoomLevel((prev) => (prev >= 1.5 ? 1 : 1.75));
  }

  useEffect(() => {
    if (!previewItem && !rejectTarget) return undefined;

    function handleKeyDown(event) {
      if (event.key !== 'Escape') return;
      if (rejectTarget) {
        setRejectTarget(null);
        return;
      }
      if (previewItem) {
        setPreviewBillId(null);
        setZoomLevel(1.25);
        if (location.state?.focusAt) {
          setDismissedFocusKey(location.state.focusAt);
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [previewItem, rejectTarget, location.state?.focusAt]);

  // Ringkasan KPI tetap menghitung seluruh tagihan lintas halaman
  const pendingItems = allBills.filter((item) => item.status === 'menunggu');
  const pendingCount = pendingItems.length;
  const pendingTotal = pendingItems.reduce((sum, item) => sum + item.amount, 0);
  const date = new Date();
  const currentMonth = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  const approvedItems = allBills.filter(
    (item) =>
      item.status === 'terverifikasi' &&
      (item.verifiedAt || item.paidAt || '').startsWith(currentMonth)
  );
  const rejectedItems = allBills.filter(
    (item) =>
      item.status === 'ditolak' &&
      (item.verifiedAt || item.paidAt || '').startsWith(currentMonth)
  );
  const approvedCount = approvedItems.length;
  const approvedTotal = approvedItems.reduce((sum, item) => sum + item.amount, 0);
  const rejectedCount = rejectedItems.length;
  const rejectedTotal = rejectedItems.reduce((sum, item) => sum + item.amount, 0);

  async function handleApprove(target) {
    if (busyBillId !== null) return;
    setBusyBillId(target.id);
    setError('');
    try {
      await verifyPayment(target.id, { approved: true });
      await syncDataForRole('owner').catch(() => {});
      setReloadTick((t) => t + 1);
      closePreviewModal();
    } catch (err) {
      setError(err.message || 'Gagal memverifikasi pembayaran.');
      await syncDataForRole('owner').catch(() => {});
      setReloadTick((t) => t + 1);
    } finally {
      setBusyBillId(null);
    }
  }

  function openRejectModal(target) {
    if (busyBillId !== null) return;
    setRejectTarget(target);
    setRejectReason('');
  }

  async function handleConfirmReject(e) {
    e.preventDefault();
    if (!rejectTarget || busyBillId !== null) return;

    const note = rejectReason.trim() || 'Bukti pembayaran tidak valid';
    setBusyBillId(rejectTarget.id);
    setError('');
    try {
      await verifyPayment(rejectTarget.id, { approved: false, note });
      await syncDataForRole('owner').catch(() => {});
      setReloadTick((t) => t + 1);
      closePreviewModal();
      setRejectTarget(null);
      setRejectReason('');
    } catch (err) {
      setError(err.message || 'Gagal menolak pembayaran.');
      await syncDataForRole('owner').catch(() => {});
      setReloadTick((t) => t + 1);
    } finally {
      setBusyBillId(null);
    }
  }

  const methodOptions =
    methodCatalog.length > 0
      ? [{ value: '', label: 'Semua Metode' }, ...methodCatalog.map((m) => ({ value: m.value, label: m.label }))]
      : [
          { value: '', label: 'Semua Metode' },
          { value: 'qris', label: 'QRIS' },
          { value: 'transfer', label: 'Transfer Bank' },
          { value: 'ewallet', label: 'E-Wallet' },
          { value: 'cash', label: 'Tunai' },
        ];

  return (
    <div>
      <div className="verification-header-row">
        <h1 className="page-title">Verifikasi Pembayaran</h1>

        <div className="finance-filter-controls">
          <label className="finance-search-box">
            <RiSearchLine size={16} color="#47484C" aria-hidden="true" />
            <input
              type="search"
              placeholder="Cari invoice, kamar, nama"
              aria-label="Cari transaksi"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
            />
          </label>

          <select
            className="finance-select"
            aria-label="Filter status verifikasi"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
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
            onChange={(e) => {
              setMethodFilter(e.target.value);
              setPage(1);
            }}
          >
            {methodOptions.map((opt) => (
              <option key={opt.value || 'all-method'} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            className="finance-select"
            aria-label="Urutkan daftar tagihan"
            value={sortOption}
            onChange={(e) => {
              setSortOption(e.target.value);
              setPage(1);
            }}
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && <div className="tenant-form-error mb-4" role="alert">{error}</div>}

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

        <div className="min-w-0 flex-1">
          <section className="verification-grid" aria-label="Daftar Verifikasi Pembayaran">
            {loadingPage ? (
              <div className="kost-card verification-empty-card text-center text-stone-600" role="status">
                Memuat data tagihan dari server...
              </div>
            ) : items.length === 0 ? (
              <div className="kost-card verification-empty-card">
                Tidak ada tagihan yang sesuai pencarian atau filter.
              </div>
            ) : (
              items.map((item) => (
                <VerificationCard
                  key={item.id}
                  item={item}
                  busy={busyBillId === item.id}
                  onApprove={handleApprove}
                  onReject={openRejectModal}
                  onPreviewReceipt={openPreviewModal}
                />
              ))
            )}
          </section>

          <PaginationBar
            page={meta.page}
            totalPages={meta.totalPages}
            total={meta.total}
            limit={meta.limit}
            loading={loadingPage}
            onPageChange={(nextPage) => setPage(nextPage)}
            onLimitChange={(nextLimit) => {
              setLimit(nextLimit);
              setPage(1);
            }}
          />
        </div>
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
            className="kost-card finance-modal receipt-zoom-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="receipt-zoom-toolbar">
              <div>
                <h3 id="receipt-modal-title" className="finance-modal-title">
                  Bukti Pembayaran — {previewItem.name} ({previewItem.room})
                </h3>
                <p className="verification-user-meta">
                  {previewItem.method} • {previewItem.submittedAt}
                </p>
              </div>

              <div className="receipt-zoom-controls" role="group" aria-label="Kontrol perbesaran bukti">
                <button
                  type="button"
                  className="receipt-zoom-btn"
                  aria-label="Perkecil bukti pembayaran"
                  onClick={handleZoomOut}
                  disabled={zoomLevel <= 0.75}
                >
                  <RiZoomOutLine size={16} />
                </button>
                <span className="receipt-zoom-percent">
                  {Math.round(zoomLevel * 100)}%
                </span>
                <button
                  type="button"
                  className="receipt-zoom-btn"
                  aria-label="Perbesar bukti pembayaran"
                  onClick={handleZoomIn}
                  disabled={zoomLevel >= 2.25}
                >
                  <RiZoomInLine size={16} />
                </button>
                <button
                  type="button"
                  className="receipt-zoom-btn"
                  aria-label="Reset ukuran bukti"
                  onClick={() => setZoomLevel(1)}
                >
                  <RiRefreshLine size={15} />
                </button>
              </div>
            </div>

            <div className="receipt-zoom-stage">
              <ReceiptPreview
                receipt={previewItem.receipt}
                proofImageUrl={getProofImageUrl(previewItem)}
                amount={previewItem.amount}
                enlarged
                zoom={zoomLevel}
                onClick={handleToggleZoom}
              />
            </div>

            <div className="receipt-zoom-footer">
              <span className="k-field-hint">
                Klik bukti pembayaran atau gunakan tombol +/- untuk memperbesar detail.
              </span>

              <div className="finance-modal-actions">
                {previewItem.status === 'menunggu' && (
                  <>
                    <button
                      type="button"
                      className="verify-action-btn reject"
                      disabled={busyBillId === previewItem.id}
                      onClick={() => openRejectModal(previewItem)}
                    >
                      Tolak
                    </button>
                    <button
                      type="button"
                      className="verify-action-btn approve"
                      disabled={busyBillId === previewItem.id}
                      onClick={() => handleApprove(previewItem)}
                    >
                      {busyBillId === previewItem.id ? 'Memproses...' : 'Terima'}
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
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={busyBillId === rejectTarget.id}
              >
                {busyBillId === rejectTarget.id ? 'Memproses...' : 'Konfirmasi Tolak'}
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
