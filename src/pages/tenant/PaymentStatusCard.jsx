import { formatDate, parseDate } from '../../utils/format';

export default function PaymentStatusCard({ bill }) {
  const due = parseDate(bill.dueDate);
  const monthYear = due.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });

  return (
    <section className="t-card due-card">
      <div className="t-card-label">Tanggal pembayaran</div>
      <div className="due-day">{due.getDate()}</div>
      <div className="due-month">{monthYear}</div>
      <div className="t-card-label" title={formatDate(due)}>
        Jatuh tempo pembayaran
      </div>
    </section>
  );
}