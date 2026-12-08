import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { RiMore2Fill } from '@remixicon/react';
import Button from '../common/Button';
import StatusBadge from '../common/StatusBadge';
import { BILL_STATUS } from '../../services/paymentService';
import { formatRupiah } from '../../utils/format';

function getNote(bill) {
  switch (bill.status) {
    case BILL_STATUS.PENDING:
      return 'Pembayaranmu sedang diverifikasi oleh pemilik kos.';
    case BILL_STATUS.PAID:
      return 'Terima kasih, pembayaran sudah dikonfirmasi.';
    case BILL_STATUS.REJECTED:
      return `Pembayaran ditolak${bill.note ? `: ${bill.note}` : ''}. Silakan bayar ulang.`;
    default:
      return 'Bayar sebelum tanggal jatuh tempo ya.';
  }
}

export default function BillCard({ bill }) {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const canPay = bill.status === BILL_STATUS.UNPAID || bill.status === BILL_STATUS.REJECTED;

  function goToPayment() {
    setMenuOpen(false);
    navigate('/tenant/pembayaran');
  }

  return (
    <section className="t-card t-card--dark bill-card">
      <div className="bill-card-top">
        <div>
          <div className="t-card-label">
            Tagihan {bill.month} {bill.year}
          </div>
          <div className="bill-amount">{formatRupiah(bill.amount)}</div>
        </div>

        <div className="menu-wrap" ref={menuRef}>
          <button
            type="button"
            className="menu-trigger"
            aria-label="Menu tagihan"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            <RiMore2Fill size={22} />
          </button>

          {menuOpen && (
            <div className="menu-list" role="menu">
              {canPay && (
                <button type="button" role="menuitem" onClick={goToPayment}>
                  Bayar Sekarang
                </button>
              )}
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  navigate('/tenant/tagihan'); 
                }}
              >
                Lihat Detail
              </button>
            </div>
          )}
        </div>
      </div>

      <div>
        <StatusBadge status={bill.status} />
      </div>
      <p className="bill-note">{getNote(bill)}</p>

      {canPay && (
        <div className="bill-actions">
          <Button onClick={goToPayment}>Bayar</Button>
        </div>
      )}
    </section>
  );
}