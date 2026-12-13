import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import StatusBadge from '../../components/common/StatusBadge';
import useKostkuData from '../../hooks/useKostkuData';
import { getSession } from '../../services/authService';
import {
  BILL_STATUS,
  canStartPayment,
  fetchBillById,
  getBillForTenant,
  getReuploadPath,
} from '../../services/paymentService';
import { formatDate, formatRupiah, parseDate } from '../../utils/format';

export default function BillDetail() {
  useKostkuData();
  const { id } = useParams();
  const user = getSession();
  const cachedBill = user ? getBillForTenant(user.id) : null;
  const targetId = id || cachedBill?.id || null;
  const targetKey = targetId ? String(targetId) : '';

  const [fetchState, setFetchState] = useState({ key: '', detail: null, error: '' });
  const loading = Boolean(targetKey) && fetchState.key !== targetKey;
  const detail = fetchState.key === targetKey ? fetchState.detail : null;
  const error = fetchState.key === targetKey ? fetchState.error : '';

  useEffect(() => {
    if (!targetKey) return undefined;
    const controller = new AbortController();
    fetchBillById(targetKey, controller.signal)
      .then((data) => setFetchState({ key: targetKey, detail: data, error: '' }))
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setFetchState({
          key: targetKey,
          detail: null,
          error: err?.message || 'Detail tagihan tidak ditemukan.',
        });
      });
    return () => controller.abort();
  }, [targetKey]);

  const bill = detail || (!id ? cachedBill : null);

  if (loading && !bill) {
    return (
      <section className="t-card text-center text-sm text-stone-600" role="status">
        Memuat detail tagihan...
      </section>
    );
  }

  if (!bill) {
    return (
      <section className="t-card space-y-3">
        <p className="text-sm text-red-700" role="alert">
          {error || 'Belum ada tagihan untukmu.'}
        </p>
        <Link to="/tenant/dashboard" className="k-btn k-btn--outline k-btn--sm">
          Kembali ke Dashboard
        </Link>
      </section>
    );
  }

  const canPay = canStartPayment(bill);
  const isRejected = bill.status === BILL_STATUS.REJECTED;
  const rows = [
    ['Kode Invoice', bill.kodeInvoice || `INV-${bill.id}`],
    ['Kamar', bill.room],
    ['Nominal', formatRupiah(bill.amount)],
    ['Jatuh tempo', formatDate(parseDate(bill.dueDate))],
  ];

  return (
    <section className="t-card space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="pay-title mb-0">Tagihan {bill.month} {bill.year}</h1>
        <StatusBadge status={bill.status} />
      </div>

      <div>
        {rows.map(([k, v]) => (
          <div className="info-row" key={k}>
            <span>{k}</span>
            <span>{v}</span>
          </div>
        ))}
      </div>

      {bill.detailItem && bill.detailItem.length > 0 && (
        <div className="rounded-xl border border-stone-200 bg-[#F5F3EE] p-3">
          <h2 className="mb-2 text-xs font-bold uppercase tracking-wide text-stone-600">
            Rincian Tagihan
          </h2>
          {bill.detailItem.map((item) => (
            <div className="flex justify-between py-1 text-sm" key={item.id || item.keterangan}>
              <span className="text-stone-700">{item.keterangan}</span>
              <span className="font-semibold text-stone-900">{formatRupiah(item.jumlah)}</span>
            </div>
          ))}
        </div>
      )}

      {bill.note && (
        <p className="form-error" role="alert">
          Alasan penolakan: {bill.note}
        </p>
      )}

      {canPay && (
        <div className="bill-actions flex flex-wrap gap-3 pt-2">
          <Link
            to={isRejected ? getReuploadPath(bill) : '/tenant/pembayaran'}
            className="k-btn k-btn--primary"
          >
            {isRejected
              ? 'Upload Ulang'
              : bill.status === BILL_STATUS.PENDING_PAYMENT
                ? 'Lanjutkan Pembayaran'
                : 'Bayar'}
          </Link>
          {isRejected && (
            <Link to="/tenant/pembayaran" className="k-btn k-btn--outline">
              Ganti Metode
            </Link>
          )}
        </div>
      )}

      {bill.logs && bill.logs.length > 0 && (
        <div className="border-t border-stone-200 pt-3">
          <h2 className="mb-2 text-xs font-bold uppercase tracking-wide text-stone-600">
            Riwayat Status Tagihan
          </h2>
          <ul className="space-y-2 text-xs text-stone-700">
            {bill.logs.map((entry) => (
              <li
                key={entry.id || `${entry.aksi}-${entry.createdAt}`}
                className="rounded-lg bg-[#F5F3EE] px-3 py-2"
              >
                <div className="font-semibold text-stone-900">
                  {entry.aksi} ({entry.statusLama} → {entry.statusBaru})
                </div>
                <div>{entry.keterangan}</div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
