const STATUS_MAP = {
  belum_bayar: { label: 'Belum Bayar', tone: 'danger' },
  menunggu: { label: 'Menunggu Verifikasi', tone: 'warning' },
  lunas: { label: 'Lunas', tone: 'success' },
  ditolak: { label: 'Ditolak', tone: 'danger' },
  menunggu_pembayaran: { label: 'Menunggu Pembayaran', tone: 'warning' },
  kadaluarsa: { label: 'Kadaluarsa', tone: 'danger' },
};

export default function StatusBadge({ status }) {
  const item = STATUS_MAP[status] ?? { label: status, tone: 'warning' };
  return <span className={`k-badge k-badge--${item.tone}`}>{item.label}</span>;
}
