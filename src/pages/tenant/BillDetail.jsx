import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import StatusBadge from '../../components/common/StatusBadge';
import useKostkuData from '../../hooks/useKostkuData';
import { getSession } from '../../services/authService';
import { BILL_STATUS, canStartPayment, getBillForTenant } from '../../services/paymentService';
import { formatDate, formatRupiah, parseDate } from '../../utils/format';

export default function BillDetail() {
  useKostkuData();
  const user = getSession();
  const [bill, setBill] = useState(null);

  useEffect(() => {
    getBillForTenant(user.id).then(setBill).catch(() => setBill(null));
  }, [user.id]);

  if (!bill) return <p>Belum ada tagihan untukmu.</p>;
  const canPay = canStartPayment(bill);
  const rows = [['Kamar', bill.room], ['Nominal', formatRupiah(bill.amount)], ['Jatuh tempo', formatDate(parseDate(bill.dueDate))]];

  return (
    <section className="t-card">
      <h1 className="pay-title">Tagihan {bill.month} {bill.year}</h1>
      <StatusBadge status={bill.status} />
      {rows.map(([k, v]) => <div className="info-row" key={k}><span>{k}</span><span>{v}</span></div>)}
      {bill.note && <p className="form-error">{bill.note}</p>}
      {canPay && <Link to="/tenant/pembayaran" className="k-btn k-btn--primary">{bill.status === BILL_STATUS.PENDING_PAYMENT ? 'Lanjutkan Pembayaran' : 'Bayar'}</Link>}
    </section>
  );
}
