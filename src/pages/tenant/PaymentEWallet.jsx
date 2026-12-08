import CopyButton from '../../components/tenant/CopyButton';
import { OWNER_PAYMENT_INFO } from '../../services/paymentService';
import { formatRupiah } from '../../utils/format';

export default function PaymentEWallet({ amount }) {
  const { ewallets, ownerName } = OWNER_PAYMENT_INFO;

  return (
    <div className="pay-panel">
      <p className="pay-panel-title">Kirim ke salah satu e-wallet pemilik kos</p>

      {ewallets.map((w) => (
        <div className="copy-row" key={w.name}>
          <div>
            <div className="copy-label">{w.name}</div>
            <div className="copy-value">{w.number}</div>
          </div>
          <CopyButton text={w.number} />
        </div>
      ))}

      <p className="pay-hint">
        Atas nama {ownerName}. Nominal: <strong>{formatRupiah(amount)}</strong>
      </p>
      <p className="pay-hint">Simpan bukti pembayaran, lalu unggah di langkah berikutnya.</p>
    </div>
  );
}