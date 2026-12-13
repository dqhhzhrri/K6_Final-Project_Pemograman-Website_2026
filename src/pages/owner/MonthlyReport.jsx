import { useEffect, useState } from 'react';
import SummaryCard from '../../components/owner/SummaryCard';
import FinanceCharts from '../../components/owner/FinanceCharts';
import TransactionHistory from '../../components/owner/TransactionHistory';
import Button from '../../components/common/Button';
import {
  getFinancialTransactions,
  getMonthlyFinancialSummary,
  getYearlyFinanceChartData,
} from '../../services/financeService';
import useKostkuData from '../../hooks/useKostkuData';

function formatRupiah(amount) {
  return `Rp ${new Intl.NumberFormat('id-ID').format(amount)}`;
}

export default function MonthlyReport() {
  useKostkuData();
  const [activeDetailKey, setActiveDetailKey] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [details, setDetails] = useState(null);
  const [finance, setFinance] = useState({
    income: 0,
    expenses: 0,
    profit: 0,
    transactions: [],
  });
  const [transactions, setTransactions] = useState([]);
  const [chartData, setChartData] = useState([]);

  useEffect(() => {
    const now = new Date();
    Promise.all([
      getMonthlyFinancialSummary(now),
      getFinancialTransactions(),
      getYearlyFinanceChartData(now.getFullYear()),
    ])
      .then(([finance, transactions, chartData]) => {
        const details = {
          pemasukan: {
            title: 'Detail Total Pemasukan',
            total: formatRupiah(finance.income),
            filterStatus: 'Pemasukan',
            items: finance.transactions
              .filter((transaction) => transaction.status === 'Pemasukan')
              .map((transaction) => ({
                label: transaction.description,
                value: formatRupiah(transaction.amount),
              })),
          },
          pengeluaran: {
            title: 'Detail Total Pengeluaran',
            total: formatRupiah(finance.expenses),
            filterStatus: 'Pengeluaran',
            items: finance.transactions
              .filter((transaction) => transaction.status === 'Pengeluaran')
              .map((transaction) => ({
                label: transaction.description,
                value: formatRupiah(transaction.amount),
              })),
          },
          laba: {
            title: 'Detail Laba Bersih',
            total: formatRupiah(finance.profit),
            filterStatus: '',
            items: [
              { label: 'Total Pemasukan', value: formatRupiah(finance.income) },
              { label: 'Total Pengeluaran', value: formatRupiah(finance.expenses) },
            ],
          },
        };
        setFinance(finance);
        setTransactions(transactions);
        setChartData(chartData);
        setDetails(details);
      })
      .catch(() => {
        setFinance({ income: 0, expenses: 0, profit: 0, transactions: [] });
        setTransactions([]);
        setChartData([]);
        setDetails(null);
      });
  }, []);

  const activeDetail = details && activeDetailKey ? details[activeDetailKey] : null;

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
          value={formatRupiah(finance.income)}
          onDetailClick={() => setActiveDetailKey('pemasukan')}
        />
        <SummaryCard
          title="Total Pengeluaran"
          value={formatRupiah(finance.expenses)}
          onDetailClick={() => setActiveDetailKey('pengeluaran')}
        />
        <SummaryCard
          title="Laba Bersih"
          value={formatRupiah(finance.profit)}
          onDetailClick={() => setActiveDetailKey('laba')}
        />
      </section>

      <FinanceCharts data={chartData} />

      <TransactionHistory
        transactions={transactions}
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
              {activeDetail.items.length === 0 ? (
                <div className="finance-modal-row">
                  <span>Belum ada transaksi pada bulan ini.</span>
                </div>
              ) : activeDetail.items.map((item) => (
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
