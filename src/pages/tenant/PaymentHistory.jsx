import { Link } from 'react-router-dom';
import useKostkuData from '../../hooks/useKostkuData';
import { getSession } from '../../services/authService';
import { METHOD_LABELS, getBills } from '../../services/paymentService';

const LABEL = {
  submitted: 'Dikirim, menunggu verifikasi',
  approved: 'Lunas',
  rejected: 'Ditolak',
  qris_created: 'QRIS dibuat, menunggu pembayaran',
  paid_qris: 'Lunas (QRIS, otomatis)',
  expired: 'QRIS kadaluarsa',
};

export default function PaymentHistory() {
  useKostkuData();
  const session = getSession();
  const id = session?.id;
  const entries = getBills()
    .filter((b) => String(b.tenantId) === String(id))
    .flatMap((b) => {
      const list = b.history?.length ? b.history : b.paidAt ? [{ type: 'submitted', method: b.method, at: b.paidAt }] : [];
      return list.map((h) => ({
        ...h,
        billId: b.id,
        title: `${b.month} ${b.year}`,
        method: h.method ?? b.method,
      }));
    })
    .sort((a, b) => b.at.localeCompare(a.at));

  return (
    <section className="t-card">
      <h1 className="pay-title">Riwayat pembayaran</h1>
      {entries.length === 0 && <p>Belum ada pembayaran. Mulai dari menu Tagihan.</p>}
      {entries.map((h) => (
        <div className="info-row" key={h.at + h.type + h.billId}>
          <span>
            <Link to={`/tenant/tagihan/${h.billId}`} className="font-semibold underline">
              {h.title}
            </Link>
            , {METHOD_LABELS[h.method] || h.method || '-'}
            <br />
            {new Date(h.at).toLocaleString('id-ID')}
          </span>
          <span>{LABEL[h.type]}{h.note && <><br />{h.note}</>}</span>
        </div>
      ))}
    </section>
  );
}
