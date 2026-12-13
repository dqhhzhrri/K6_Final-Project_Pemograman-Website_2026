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
import { canStartPayment, getBillForTenant } from '../../services/paymentService';
import { formatRupiah } from '../../utils/format';

const METHODS = [
  { id: 'qris', label: 'QRIS', desc: 'Scan QR lewat e-wallet atau m-banking. Terverifikasi otomatis.', Icon: RiQrCodeLine },
  { id: 'transfer', label: 'Transfer Bank', desc: 'Transfer ke rekening pemilik kos.', Icon: RiBankLine },
  { id: 'ewallet', label: 'E-Wallet', desc: 'Bayar via DANA, OVO, atau GoPay.', Icon: RiWalletLine },
  { id: 'cash', label: 'Cash', desc: 'Bayar tunai langsung ke pemilik kos.', Icon: RiCashLine },
];

export default function PaymentMethod() {
  useKostkuData();
  const navigate = useNavigate();
  const user = getSession();
  const [method, setMethod] = useState(null);
  const [bill, setBill] = useState(null);

  useEffect(() => {
    let active = true;
    getBillForTenant(user.id)
      .then((data) => {
        if (active) setBill(data);
      })
      .catch(() => {
        if (active) setBill(null);
      });
    return () => {
      active = false;
    };
  }, [user.id]);

  if (!canStartPayment(bill)) return <Navigate to="/tenant/dashboard" replace />;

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
            {METHODS.map(({ id, label, desc, Icon }) => (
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
            <PaymentQRIS
              bill={bill}
              onPaid={() => navigate('/tenant/dashboard', { replace: true })}
            />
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
            {method && method !== 'qris' && (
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
