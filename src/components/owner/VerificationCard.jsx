import { Link } from 'react-router-dom';
import { RiZoomInLine } from '@remixicon/react';
import { getProofImageUrl } from '../../services/paymentService';
import { DEFAULT_AVATAR } from '../../services/tenantService';

function formatRupiah(amount) {
  return `Rp ${new Intl.NumberFormat('id-ID').format(amount)}`;
}

function ReceiptCardContent({ receipt, amount, enlarged = false }) {
  return (
    <div className={enlarged ? 'receipt-zoom-card-inner' : ''}>
      <div className="receipt-scallop-top" aria-hidden="true" />
      <div className="receipt-body">
        <div className="receipt-brand">
          BRI<span>mo</span>
        </div>
        <div className="receipt-status-title">Transaksi Berhasil</div>

        <div className="receipt-detail-grid">
          {enlarged && Number(amount) > 0 && (
            <div className="receipt-detail-row">
              <span>Nominal</span>
              <span>{formatRupiah(amount)}</span>
            </div>
          )}
          <div className="receipt-detail-row">
            <span>Tanggal</span>
            <span>{receipt.date}</span>
          </div>
          <div className="receipt-detail-row">
            <span>Nomor Referensi</span>
            <span>{receipt.reference}</span>
          </div>
          <hr className="receipt-divider" />
          <div className="receipt-detail-row">
            <span>Sumber Dana</span>
            <span>{receipt.source}</span>
          </div>
          <div className="receipt-detail-row">
            <span>Jenis Transaksi</span>
            <span>{receipt.txType}</span>
          </div>
          <div className="receipt-detail-row">
            <span>Bank Tujuan</span>
            <span>{receipt.targetBank}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ReceiptPreview({
  receipt,
  proofImageUrl = null,
  amount = 0,
  enlarged = false,
  zoom = 1,
  onClick,
}) {
  if (enlarged) {
    if (proofImageUrl) {
      return (
        <img
          src={proofImageUrl}
          alt={`Bukti pembayaran ${receipt?.reference || ''}`}
          className="receipt-zoom-image"
          style={{ width: `${Math.round(zoom * 100)}%` }}
          onClick={onClick}
        />
      );
    }

    return (
      <div
        className="receipt-zoom-card"
        style={{ fontSize: `${16 * zoom}px` }}
        onClick={onClick}
        title="Klik untuk memperbesar / perkecil"
      >
        <ReceiptCardContent receipt={receipt} amount={amount} enlarged />
      </div>
    );
  }

  return (
    <button
      type="button"
      className="receipt-preview-btn"
      onClick={onClick}
      aria-label={`Perbesar bukti transfer ${receipt.reference}`}
    >
      <span className="receipt-zoom-hint" aria-hidden="true">
        <RiZoomInLine size={14} />
        Perbesar
      </span>
      {proofImageUrl ? (
        <img
          src={proofImageUrl}
          alt={`Bukti pembayaran ${receipt.reference}`}
          className="receipt-proof-img"
        />
      ) : (
        <ReceiptCardContent receipt={receipt} amount={amount} />
      )}
    </button>
  );
}

export default function VerificationCard({
  item,
  busy = false,
  onApprove,
  onReject,
  onPreviewReceipt,
}) {
  const isPending = item.status === 'menunggu';
  const isApproved = item.status === 'terverifikasi';
  const proofImageUrl = getProofImageUrl(item);

  return (
    <article className="kost-card verification-card">
      <div className="verification-user">
        <img
          src={item.avatar || DEFAULT_AVATAR}
          alt={item.name}
          className="verification-avatar"
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = DEFAULT_AVATAR;
          }}
        />
        <div>
          <div className="verification-user-name">{item.name}</div>
          <div className="verification-user-meta">{item.room}</div>
          <div className="verification-user-meta">{item.submittedAt}</div>
        </div>
      </div>

      <div className="verification-meta-list">
        <div className="verification-meta-row">
          <span className="verification-meta-label">Nominal</span>
          <span className="verification-meta-value">{formatRupiah(item.amount)}</span>
        </div>
        <div className="verification-meta-row">
          <span className="verification-meta-label">Metode</span>
          <span className="verification-meta-value">{item.method}</span>
        </div>
      </div>

      <ReceiptPreview
        receipt={item.receipt}
        proofImageUrl={proofImageUrl}
        amount={item.amount}
        onClick={() => onPreviewReceipt?.(item)}
      />

      {isPending ? (
        <div className="verification-actions">
          <button
            type="button"
            className="verify-action-btn reject"
            disabled={busy}
            onClick={() => onReject?.(item)}
          >
            Tolak
          </button>
          <button
            type="button"
            className="verify-action-btn approve"
            disabled={busy}
            onClick={() => onApprove?.(item)}
          >
            {busy ? 'Memproses...' : 'Terima'}
          </button>
        </div>
      ) : (
        <div className="verification-done-footer">
          <span
            className={`status-pill ${
              isApproved ? 'green' : item.status === 'belum_bayar' ? 'neutral' : 'red'
            }`}
          >
            {isApproved
              ? 'Terverifikasi'
              : item.status === 'belum_bayar'
                ? 'Belum Bayar'
                : 'Ditolak'}
          </span>
          {item.rejectReason && (
            <span className="verification-note">{item.rejectReason}</span>
          )}
        </div>
      )}

      <div className="mt-2 border-t border-stone-200 pt-2 text-right">
        <Link
          to={`/owner/verifikasi/${item.id}`}
          className="text-xs font-semibold text-stone-700 underline hover:text-stone-950"
        >
          Lihat Detail &amp; Log →
        </Link>
      </div>
    </article>
  );
}
