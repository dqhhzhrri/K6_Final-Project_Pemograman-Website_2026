import CopyButton from '../../components/tenant/CopyButton';
import { OWNER_PAYMENT_INFO } from '../../services/paymentService';
import { formatRupiah } from '../../utils/format';

export default function PaymentTransfer({ amount }) {
  const { bank } = OWNER_PAYMENT_INFO;

  return (
    <div className="pay-panel">
      <p className="pay-panel-title">Transfer ke rekening pemilik kos</p>

      <div className="copy-row">
        <div>
          <div className="copy-label">Bank</div>
          <div className="copy-value">{bank.name}</div>
        </div>
      </div>
      <div className="copy-row">
        <div>
          <div className="copy-label">Nomor rekening</div>
          <div className="copy-value">{bank.number}</div>
        </div>
        <CopyButton text={bank.number} />
      </div>
      <div className="copy-row">
        <div>
          <div className="copy-label">Atas nama</div>
          <div className="copy-value">{bank.holder}</div>
        </div>
      </div>
      <div className="copy-row">
        <div>
          <div className="copy-label">Nominal</div>
          <div className="copy-value">{formatRupiah(amount)}</div>
        </div>
        <CopyButton text={String(amount)} />
      </div>

      <p className="pay-hint">Simpan bukti transfer, lalu unggah di langkah berikutnya.</p>
    </div>
  );
}