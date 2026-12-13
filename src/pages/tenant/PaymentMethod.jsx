import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { RiBankLine, RiCashLine, RiQrCodeLine, RiWalletLine } from '@remixicon/react';
import Button from '../../components/common/Button';
import TenantDashboard from './TenantDashboard';
import PaymentQRIS from './PaymentQRIS';
import PaymentTransfer from './PaymentTransfer';
import PaymentEWallet from './PaymentEWallet';
import { getSession } from '../../services/authService';
import useKostkuData from '../../hooks/useKostkuData';
import {
  canStartPayment,
  fetchPaymentMethodsCatalog,
  getBillForTenant,
  getPaymentMethodsCatalog,
} from '../../services/paymentService';
import { formatRupiah } from '../../utils/format';

const METHOD_ICONS = {
  qris: RiQrCodeLine,
  transfer: RiBankLine,
  ewallet: RiWalletLine,
  cash: RiCashLine,
};

const FALLBACK_METHODS = [
  { id: 'qris', label: 'QRIS', desc: 'Scan QR lewat e-wallet atau m-banking, lalu unggah bukti pembayaran.' },
  { id: 'transfer', label: 'Transfer Bank', desc: 'Transfer ke rekening pemilik kos.' },
  { id: 'ewallet', label: 'E-Wallet', desc: 'Bayar via DANA, OVO, atau GoPay.' },
  { id: 'cash', label: 'Cash', desc: 'Bayar tunai langsung ke pemilik kos.' },
];

export default function PaymentMethod() {
  useKostkuData();
  const navigate = useNavigate();
  const user = getSession();
  const bill = getBillForTenant(user.id);
  const [method, setMethod] = useState(null);
  const [catalog, setCatalog] = useState(() => getPaymentMethodsCatalog());

  useEffect(() => {
    const controller = new AbortController();
    fetchPaymentMethodsCatalog(controller.signal)
      .then((data) => {
        if (Array.isArray(data?.methods)) setCatalog(data.methods);
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  if (!canStartPayment(bill)) return <Navigate to="/tenant/dashboard" replace />;

  const methodOptions =
    catalog.length > 0
      ? catalog.map((m) => ({
          id: m.value,
          label: m.label,
          desc: m.deskripsi,
          Icon: METHOD_ICONS[m.value] || RiCashLine,
        }))
      : FALLBACK_METHODS.map((m) => ({ ...m, Icon: METHOD_ICONS[m.id] || RiCashLine }));

  return (
    <>
      <div className="pay-backdrop" inert aria-hidden="true">
        <TenantDashboard />
      </div>

      <div className="pay-overlay" role="dialog" aria-modal="true" aria-labelledby="pay-title">
        <div className="pay-modal">
          <div className="pay-head">
            <div>
              <h1 id="pay-title" className="pay-title">Metode Pembayaran</h1>
              <p className="pay-sub">Silakan pilih metode pembayaran kos kamu.</p>
            </div>
            <div className="pay-total">
              <div className="pay-total-label">Total Tagihan</div>
              <div className="pay-total-amount">{formatRupiah(bill.amount)}</div>
            </div>
          </div>

          <div className="pay-options">
            {methodOptions.map(({ id, label, desc, Icon }) => (
              <button
                key={id}
                type="button"
                className={`pay-option ${method === id ? 'selected' : ''}`}
                aria-pressed={method === id}
                onClick={() => setMethod(id)}
              >
                <Icon size={28} />
                <strong>{label}</strong>
                <span>{desc}</span>
              </button>
            ))}
          </div>

          {method === 'qris' && (
            <PaymentQRIS bill={bill} />
          )}
          {method === 'transfer' && <PaymentTransfer amount={bill.amount} />}
          {method === 'ewallet' && <PaymentEWallet amount={bill.amount} />}
          {method === 'cash' && (
            <div className="pay-panel">
              <p className="pay-panel-title">Bayar tunai ke pemilik kos</p>
              <p className="pay-hint">
                Serahkan uang sebesar <strong>{formatRupiah(bill.amount)}</strong> langsung kepada
                pemilik kos. Kamu bisa mengunggah foto kwitansi sebagai bukti (opsional), lalu
                pemilik akan mengonfirmasi pembayaranmu.
              </p>
            </div>
          )}

          <div className="pay-footer">
            {method && (
              <Button block onClick={() => navigate(`/tenant/pembayaran/bukti?metode=${method}`)}>
                Saya Sudah Bayar
              </Button>
            )}
            <Link to="/tenant/dashboard" className="pay-cancel">
              ‹ Batalkan &amp; Kembali ke Dashboard
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}