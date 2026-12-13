import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { RiArrowLeftLine, RiCheckLine, RiCloseLine } from '@remixicon/react';
import Button from '../../components/common/Button';
import StatusBadge from '../../components/common/StatusBadge';
import {
  BILL_STATUS,
  METHOD_LABELS,
  fetchBillById,
  verifyPayment,
} from '../../services/paymentService';
import { syncDataForRole } from '../../services/syncService';
import { formatDate, formatRupiah, parseDate } from '../../utils/format';

function formatDateTime(iso) {
  if (!iso) return '-';
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}

export default function VerificationDetail() {
  const { id } = useParams();
  const [reloadTick, setReloadTick] = useState(0);
  const requestKey = `${id}|${reloadTick}`;
  const [fetchState, setFetchState] = useState({ key: '', bill: null, error: '' });
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const [actionMsg, setActionMsg] = useState('');
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  const loading = fetchState.key !== requestKey;
  const bill = fetchState.bill;
  const error = actionError || fetchState.error;

  useEffect(() => {
    const controller = new AbortController();
    fetchBillById(id, controller.signal)
      .then((data) => {
        setFetchState({ key: requestKey, bill: data, error: '' });
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setFetchState({
          key: requestKey,
          bill: null,
          error: err?.message || 'Detail tagihan tidak ditemukan.',
        });
      });
    return () => controller.abort();
  }, [id, requestKey]);

  async function handleApprove() {
    if (!bill || actionBusy) return;
    setActionBusy(true);
    setActionError('');
    setActionMsg('');
    try {
      const updated = await verifyPayment(bill.id, { approved: true });
      setFetchState({ key: requestKey, bill: updated, error: '' });
      setActionMsg('Pembayaran berhasil diverifikasi LUNAS dan otomatis tercatat ke laporan keuangan.');
      await syncDataForRole('owner').catch(() => {});
    } catch (err) {
      setActionError(err?.message || 'Gagal menyetujui pembayaran.');
      setReloadTick((t) => t + 1);
    } finally {
      setActionBusy(false);
    }
  }

  async function handleRejectSubmit(e) {
    e.preventDefault();
    if (!bill || actionBusy) return;
    const note = rejectReason.trim() || 'Bukti pembayaran tidak valid';
    setActionBusy(true);
    setActionError('');
    setActionMsg('');
    try {
      const updated = await verifyPayment(bill.id, { approved: false, note });
      setFetchState({ key: requestKey, bill: updated, error: '' });
      setRejectOpen(false);
      setRejectReason('');
      setActionMsg('Bukti pembayaran ditolak. Penghuni dapat mengunggah ulang bukti baru.');
      await syncDataForRole('owner').catch(() => {});
    } catch (err) {
      setActionError(err?.message || 'Gagal menolak pembayaran.');
      setReloadTick((t) => t + 1);
    } finally {
      setActionBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="kost-card p-6 text-center text-stone-600" role="status">
        Memuat detail tagihan #{id} dari server...
      </div>
    );
  }

  if (!bill) {
    return (
      <div className="kost-card space-y-4 p-6">
        <h1 className="page-title">Detail Tagihan Tidak Ditemukan</h1>
        <p className="text-sm text-red-700" role="alert">
          {error || `Tagihan dengan ID #${id} tidak tersedia.`}
        </p>
        <Link to="/owner/verifikasi" className="k-btn k-btn--outline k-btn--sm">
          <RiArrowLeftLine size={16} />
          Kembali ke Verifikasi Pembayaran
        </Link>
      </div>
    );
  }

  const isPending = bill.status === BILL_STATUS.PENDING;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-stone-500">
            Detail Tagihan • Parameter URL #{id}
          </p>
          <h1 className="page-title mb-0">
            {bill.kodeInvoice || `Tagihan #${bill.id}`}
          </h1>
        </div>

        <Link to="/owner/verifikasi" className="k-btn k-btn--outline k-btn--sm">
          <RiArrowLeftLine size={16} />
          Kembali ke Daftar Verifikasi
        </Link>
      </div>

      {actionMsg && (
        <div className="dashboard-success-banner" role="status">
          {actionMsg}
        </div>
      )}
      {error && (
        <div className="tenant-form-error" role="alert">
          {error}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Ringkasan & Rincian Induk-Detail */}
        <section className="kost-card space-y-4 p-5 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-3">
            <div>
              <h2 className="text-lg font-bold text-stone-900">
                {bill.tenantName} — Kamar {bill.room}
              </h2>
              <p className="text-sm text-stone-500">
                Periode {bill.month} {bill.year} • Jatuh tempo {formatDate(parseDate(bill.dueDate))}
              </p>
            </div>
            <StatusBadge status={bill.status} />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-[#F5F3EE] p-3">
              <div className="text-xs text-stone-500">Total Tagihan</div>
              <div className="text-xl font-bold text-stone-900">{formatRupiah(bill.amount)}</div>
            </div>
            <div className="rounded-xl bg-[#F5F3EE] p-3">
              <div className="text-xs text-stone-500">Metode Pembayaran</div>
              <div className="text-base font-semibold text-stone-900">
                {bill.method ? METHOD_LABELS[bill.method] || bill.method.toUpperCase() : 'Belum dipilih'}
              </div>
            </div>
            <div className="rounded-xl bg-[#F5F3EE] p-3">
              <div className="text-xs text-stone-500">Waktu Upload Bukti</div>
              <div className="text-sm font-medium text-stone-800">{formatDateTime(bill.paidAt)}</div>
            </div>
            <div className="rounded-xl bg-[#F5F3EE] p-3">
              <div className="text-xs text-stone-500">Waktu Verifikasi</div>
              <div className="text-sm font-medium text-stone-800">{formatDateTime(bill.verifiedAt)}</div>
            </div>
          </div>

          {bill.note && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              <strong>Catatan Penolakan:</strong> {bill.note}
            </div>
          )}

          {/* Rincian Item Tagihan (DetailTagihan) */}
          <div>
            <h3 className="mb-2 text-sm font-bold uppercase tracking-wide text-stone-700">
              Rincian Item Tagihan
            </h3>
            <div className="overflow-hidden rounded-xl border border-stone-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="bg-stone-100 text-xs text-stone-600">
                  <tr>
                    <th className="px-4 py-2.5">Keterangan</th>
                    <th className="px-4 py-2.5 text-right">Jumlah</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200">
                  {(bill.detailItem || []).length === 0 ? (
                    <tr>
                      <td colSpan={2} className="px-4 py-3 text-center text-stone-500">
                        Tidak ada rincian item tambahan.
                      </td>
                    </tr>
                  ) : (
                    bill.detailItem.map((item) => (
                      <tr key={item.id || item.keterangan}>
                        <td className="px-4 py-2.5 text-stone-800">{item.keterangan}</td>
                        <td className="px-4 py-2.5 text-right font-semibold text-stone-900">
                          {formatRupiah(item.jumlah)}
                        </td>
                      </tr>
                    ))
                  )}
                  <tr className="bg-stone-50 font-bold">
                    <td className="px-4 py-2.5 text-stone-900">Total Tagihan</td>
                    <td className="px-4 py-2.5 text-right text-stone-900">
                      {formatRupiah(bill.amount)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Bukti Pembayaran */}
          <div>
            <h3 className="mb-2 text-sm font-bold uppercase tracking-wide text-stone-700">
              Bukti Pembayaran ({bill.proofs?.length || 0} gambar)
            </h3>
            {bill.proofs && bill.proofs.length > 0 ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {bill.proofs.map((url, idx) => (
                  <a
                    key={url + idx}
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="block overflow-hidden rounded-xl border border-stone-300 bg-white transition hover:opacity-90"
                  >
                    <img
                      src={url}
                      alt={`Bukti pembayaran #${idx + 1}`}
                      className="h-56 w-full object-contain bg-stone-50"
                    />
                  </a>
                ))}
              </div>
            ) : (
              <p className="rounded-xl bg-[#F5F3EE] p-4 text-sm text-stone-500">
                Belum ada gambar bukti pembayaran yang diunggah.
              </p>
            )}
          </div>

          {/* Tombol Aksi Admin */}
          {isPending && (
            <div className="space-y-3 border-t border-stone-200 pt-4">
              {!rejectOpen ? (
                <div className="flex flex-wrap gap-3">
                  <Button disabled={actionBusy} onClick={handleApprove}>
                    <RiCheckLine size={16} />
                    {actionBusy ? 'Memproses...' : 'Setujui Pembayaran (Lunas)'}
                  </Button>
                  <Button
                    variant="outline"
                    disabled={actionBusy}
                    onClick={() => setRejectOpen(true)}
                  >
                    <RiCloseLine size={16} />
                    Tolak Bukti
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleRejectSubmit} className="space-y-3 rounded-xl bg-[#F5F3EE] p-4">
                  <label className="block text-sm font-semibold text-stone-800" htmlFor="reject-note">
                    Alasan Penolakan
                  </label>
                  <textarea
                    id="reject-note"
                    className="reject-textarea w-full"
                    placeholder="Contoh: Foto bukti buram atau nominal transfer tidak sesuai"
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    required
                  />
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={actionBusy}
                      onClick={() => setRejectOpen(false)}
                    >
                      Batal
                    </Button>
                    <Button type="submit" size="sm" disabled={actionBusy}>
                      {actionBusy ? 'Memproses...' : 'Konfirmasi Tolak'}
                    </Button>
                  </div>
                </form>
              )}
            </div>
          )}
        </section>

        {/* Audit Trail LogTagihan */}
        <aside className="kost-card space-y-3 p-5">
          <h3 className="text-sm font-bold uppercase tracking-wide text-stone-700">
            Riwayat Log Tagihan
          </h3>
          {!bill.logs || bill.logs.length === 0 ? (
            <p className="text-sm text-stone-500">Belum ada riwayat aktivitas tercatat.</p>
          ) : (
            <ol className="space-y-3">
              {bill.logs.map((entry) => (
                <li
                  key={entry.id || `${entry.aksi}-${entry.createdAt}`}
                  className="rounded-xl border border-stone-200 bg-[#F5F3EE] p-3 text-sm"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-stone-900">{entry.aksi}</span>
                    <span className="text-xs text-stone-500">
                      {entry.statusLama} → {entry.statusBaru}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-stone-700">{entry.keterangan}</p>
                  <p className="mt-1 text-[11px] text-stone-500">
                    {formatDateTime(entry.createdAt)}
                    {entry.actor?.nama ? ` • ${entry.actor.nama}` : ''}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </aside>
      </div>
    </div>
  );
}
