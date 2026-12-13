import { useEffect, useState } from 'react';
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
  const { id } = getSession();
  const [entries, setEntries] = useState([]);

  useEffect(() => {
    getBills()
      .then((bills) => {
        const data = bills
          .filter((b) => b.tenantId === String(id))
          .flatMap((b) => {
            const list = b.history?.length
              ? b.history
              : b.paidAt
                ? [{ type: 'submitted', method: b.method, at: b.paidAt }]
                : [];
            return list.map((h) => ({
              ...h,
              title: `${b.month} ${b.year}`,
              method: h.method ?? b.method,
            }));
          })
          .sort((a, b) => String(b.at).localeCompare(String(a.at)));
        setEntries(data);
      })
      .catch(() => setEntries([]));
  }, [id]);

  return (
    <section className="t-card">
      <h1 className="pay-title">Riwayat pembayaran</h1>
      {entries.length === 0 && <p>Belum ada pembayaran. Mulai dari menu Tagihan.</p>}
      {entries.map((h) => (
        <div className="info-row" key={h.at + h.type}>
          <span>{h.title}, {METHOD_LABELS[h.method]}<br />{new Date(h.at).toLocaleString('id-ID')}</span>
          <span>{LABEL[h.type]}{h.note && <><br />{h.note}</>}</span>
        </div>
      ))}
    </section>
  );
}
