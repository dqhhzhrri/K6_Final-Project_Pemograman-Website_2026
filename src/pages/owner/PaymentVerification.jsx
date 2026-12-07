import SummaryCard from '../../components/owner/SummaryCard';

export default function PaymentVerification() {
  return (
    <div>
      <div className="verification-header-row">
        <h1 className="page-title">Verifikasi Pembayaran</h1>
      </div>

      <div className="verification-layout">
        <aside className="verification-sidebar" aria-label="Ringkasan Verifikasi">
          <SummaryCard
            title="Menunggu Verifikasi"
            value="3 Transaksi"
            subtitle="Total (Rp 4.500.000)"
          />
          <SummaryCard
            title="Terverifikasi bulan ini"
            value="14 Transaksi"
            subtitle="Total (Rp 16.000.000)"
          />
          <SummaryCard
            title="Ditolak bulan ini"
            value="1 Transaksi"
            subtitle="Total (Rp 1.500.000)"
          />
        </aside>

        <section className="verification-grid" aria-label="Daftar Verifikasi Pembayaran" />
      </div>
    </div>
  );
}
