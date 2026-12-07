import { useState } from 'react';
import SummaryCard from '../../components/owner/SummaryCard';
import FinanceCharts from '../../components/owner/FinanceCharts';
import TransactionHistory from '../../components/owner/TransactionHistory';
import Button from '../../components/common/Button';

const TRANSACTIONS_DATA = [
  {
    id: 'tx-1',
    dateLabel: '01 Des 2026',
    month: '12',
    year: '2026',
    description: 'Sewa Kamar A - Einstein',
    category: 'Sewa Bulanan',
    amount: 1500000,
    status: 'Pemasukan',
  },
  {
    id: 'tx-2',
    dateLabel: '01 Des 2026',
    month: '12',
    year: '2026',
    description: 'Sewa Kamar B - Steven',
    category: 'Sewa Bulanan',
    amount: 1500000,
    status: 'Pemasukan',
  },
  {
    id: 'tx-3',
    dateLabel: '21 Nov 2026',
    month: '11',
    year: '2026',
    description: 'Sewa Kamar E - Nikola',
    category: 'Sewa Bulanan',
    amount: 1500000,
    status: 'Pemasukan',
  },
  {
    id: 'tx-4',
    dateLabel: '20 Nov 2026',
    month: '11',
    year: '2026',
    description: 'Beli Gas Elpiji',
    category: 'Kebutuhan',
    amount: 70000,
    status: 'Pengeluaran',
  },
];

const KPI_DETAILS = {
  pemasukan: {
    title: 'Detail Total Pemasukan',
    total: 'Rp 10.000.000',
    filterStatus: 'Pemasukan',
    items: [
      { label: 'Sewa Bulanan Kamar Terisi', value: 'Rp 9.500.000' },
      { label: 'Biaya Tambahan & Parkir', value: 'Rp 500.000' },
    ],
  },
  pengeluaran: {
    title: 'Detail Total Pengeluaran',
    total: 'Rp 2.350.000',
    filterStatus: 'Pengeluaran',
    items: [
      { label: 'Listrik, Air & Internet', value: 'Rp 1.500.000' },
      { label: 'Perawatan & Kebersihan', value: 'Rp 580.000' },
      { label: 'Kebutuhan Operasional (Gas, dll)', value: 'Rp 270.000' },
    ],
  },
  laba: {
    title: 'Detail Laba Bersih',
    total: 'Rp 7.650.000',
    filterStatus: '',
    items: [
      { label: 'Total Pemasukan', value: '+ Rp 10.000.000' },
      { label: 'Total Pengeluaran', value: '- Rp 2.350.000' },
      { label: 'Margin Keuntungan Bersih', value: '76,5%' },
    ],
  },
};

export default function MonthlyReport() {
  const [activeDetailKey, setActiveDetailKey] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');

  const activeDetail = activeDetailKey ? KPI_DETAILS[activeDetailKey] : null;

  function handleFilterFromModal() {
    if (!activeDetail) return;
    setStatusFilter(activeDetail.filterStatus);
    setActiveDetailKey(null);
    const el = document.getElementById('riwayat-transaksi');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <div>
      <h1 className="page-title">Laporan Keuangan</h1>

      <section className="finance-kpi-grid" aria-label="Ringkasan Keuangan">
        <SummaryCard
          title="Total Pemasukan"
          value="Rp 10.000.000"
          onDetailClick={() => setActiveDetailKey('pemasukan')}
        />
        <SummaryCard
          title="Total Pengeluaran"
          value="Rp 2.350.000"
          onDetailClick={() => setActiveDetailKey('pengeluaran')}
        />
        <SummaryCard
          title="Laba Bersih"
          value="Rp 7.650.000"
          onDetailClick={() => setActiveDetailKey('laba')}
        />
      </section>

      <FinanceCharts />

      <TransactionHistory
        transactions={TRANSACTIONS_DATA}
        statusFilter={statusFilter}
        onClearStatusFilter={() => setStatusFilter('')}
      />

      {activeDetail && (
        <div
          className="finance-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="finance-modal-title"
          onClick={() => setActiveDetailKey(null)}
        >
          <div
            className="kost-card finance-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="finance-modal-header">
              <h3 id="finance-modal-title" className="finance-modal-title">
                {activeDetail.title}
              </h3>
            </div>
            <div className="summary-value">{activeDetail.total}</div>

            <div className="finance-modal-list">
              {activeDetail.items.map((item) => (
                <div key={item.label} className="finance-modal-row">
                  <span>{item.label}</span>
                  <span>{item.value}</span>
                </div>
              ))}
            </div>

            <div className="finance-modal-actions">
              <Button
                variant="outline"
                size="sm"
                onClick={handleFilterFromModal}
              >
                Lihat di Riwayat
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => setActiveDetailKey(null)}
              >
                Tutup
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
