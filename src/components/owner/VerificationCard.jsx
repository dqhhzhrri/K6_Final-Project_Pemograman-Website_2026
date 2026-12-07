function formatRupiah(amount) {
  return `Rp ${new Intl.NumberFormat('id-ID').format(amount)}`;
}

export function ReceiptPreview({ receipt, onClick }) {
  return (
    <button
      type="button"
      className="receipt-preview-btn"
      onClick={onClick}
      aria-label={`Lihat bukti transfer ${receipt.reference}`}
    >
      <div className="receipt-scallop-top" aria-hidden="true" />
      <div className="receipt-body">
        <div className="receipt-brand">
          BRI<span>mo</span>
        </div>
        <div className="receipt-status-title">Transaksi Berhasil</div>

        <div className="receipt-detail-grid">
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
    </button>
  );
}

export default function VerificationCard({
  item,
  onApprove,
  onReject,
  onPreviewReceipt,
}) {
  const isPending = item.status === 'menunggu';
  const isApproved = item.status === 'terverifikasi';

  return (
    <article className="kost-card verification-card">
      <div className="verification-user">
        <img
          src={item.avatar}
          alt={item.name}
          className="verification-avatar"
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
        onClick={() => onPreviewReceipt?.(item)}
      />

      {isPending ? (
        <div className="verification-actions">
          <button
            type="button"
            className="verify-action-btn reject"
            onClick={() => onReject?.(item)}
          >
            Tolak
          </button>
          <button
            type="button"
            className="verify-action-btn approve"
            onClick={() => onApprove?.(item)}
          >
            Terima
          </button>
        </div>
      ) : (
        <div className="verification-done-footer">
          <span className={`status-pill ${isApproved ? 'green' : 'red'}`}>
            {isApproved ? 'Terverifikasi' : 'Ditolak'}
          </span>
          {item.rejectReason && (
            <span className="verification-note">{item.rejectReason}</span>
          )}
        </div>
      )}
    </article>
  );
}
