import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import SummaryCard from '../../components/owner/SummaryCard';
import FinanceCharts from '../../components/owner/FinanceCharts';
import TransactionHistory from '../../components/owner/TransactionHistory';
import Button from '../../components/common/Button';
import {
  deleteFinancialTransaction,
  getFinancialTransactions,
  getMonthlyFinancialSummary,
  getYearlyFinanceChartData,
} from '../../services/financeService';
import { syncDataForRole } from '../../services/syncService';
import useKostkuData from '../../hooks/useKostkuData';

function formatRupiah(amount) {
  return `Rp ${new Intl.NumberFormat('id-ID').format(amount)}`;
}

export default function MonthlyReport() {
  useKostkuData();
  const navigate = useNavigate();
  const [activeDetailKey, setActiveDetailKey] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [txError, setTxError] = useState('');

  const now = new Date();
  const finance = getMonthlyFinancialSummary(now);
  const transactions = getFinancialTransactions();
  const chartData = getYearlyFinanceChartData(now.getFullYear());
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
  const activeDetail = activeDetailKey ? details[activeDetailKey] : null;

  function handleFilterFromModal() {
    if (!activeDetail) return;
    setStatusFilter(activeDetail.filterStatus);
    setActiveDetailKey(null);
    const el = document.getElementById('riwayat-transaksi');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function handleDeleteTransaction(tx) {
    setTxError('');
    try {
      await deleteFinancialTransaction(tx.id);
      await syncDataForRole('owner').catch(() => {});
    } catch (err) {
      setTxError(err.message || 'Gagal menghapus transaksi manual.');
    }
  }

  return (
    <div>
      <div className="verification-header-row">
        <h1 className="page-title">Laporan Keuangan</h1>
        <Button size="sm" onClick={() => navigate('/owner/tagihan')}>
          + Catat Transaksi / Tagihan Bulanan
        </Button>
      </div>
      {txError && <div className="tenant-form-error" role="alert">{txError}</div>}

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
        onDeleteTransaction={handleDeleteTransaction}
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
