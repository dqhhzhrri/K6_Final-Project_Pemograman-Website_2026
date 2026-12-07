import SummaryCard from '../../components/owner/SummaryCard';
import FinanceCharts from '../../components/owner/FinanceCharts';

export default function MonthlyReport() {
  return (
    <div>
      <h1 className="page-title">Laporan Keuangan</h1>

      <section className="finance-kpi-grid" aria-label="Ringkasan Keuangan">
        <SummaryCard
          title="Total Pemasukan"
          value="Rp 10.000.000"
          onDetailClick={() => {}}
        />
        <SummaryCard
          title="Total Pengeluaran"
          value="Rp 2.350.000"
          onDetailClick={() => {}}
        />
        <SummaryCard
          title="Laba Bersih"
          value="Rp 7.650.000"
          onDetailClick={() => {}}
        />
      </section>

      <FinanceCharts />
    </div>
  );
}
