import { useState } from 'react';
import { RiSearchLine } from '@remixicon/react';

const MONTH_OPTIONS = [
  { value: '', label: 'Bulan' },
  { value: '12', label: 'Desember' },
  { value: '11', label: 'November' },
  { value: '10', label: 'Oktober' },
  { value: '09', label: 'September' },
  { value: '08', label: 'Agustus' },
  { value: '07', label: 'Juli' },
  { value: '06', label: 'Juni' },
  { value: '05', label: 'Mei' },
  { value: '04', label: 'April' },
  { value: '03', label: 'Maret' },
  { value: '02', label: 'Februari' },
  { value: '01', label: 'Januari' },
];

function formatRupiah(amount, type) {
  const formatted = new Intl.NumberFormat('id-ID').format(amount);
  return `${type === 'Pemasukan' ? '+' : '-'} Rp ${formatted}`;
}

export default function TransactionHistory({
  transactions,
  statusFilter,
  onClearStatusFilter,
}) {
  const [query, setQuery] = useState('');
  const [selectedMonth, setSelectedMonth] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const yearOptions = [
    { value: '', label: 'Tahun' },
    ...[...new Set(transactions.map((transaction) => transaction.year))]
      .sort((a, b) => b.localeCompare(a))
      .map((year) => ({ value: year, label: year })),
  ];

  const filtered = transactions.filter((tx) => {
    if (statusFilter && tx.status !== statusFilter) return false;
    if (selectedMonth && tx.month !== selectedMonth) return false;
    if (selectedYear && tx.year !== selectedYear) return false;

    if (query.trim()) {
      const q = query.trim().toLowerCase();
      const match =
        tx.description.toLowerCase().includes(q) ||
        tx.category.toLowerCase().includes(q) ||
        tx.dateLabel.toLowerCase().includes(q) ||
        tx.status.toLowerCase().includes(q);
      if (!match) return false;
    }

    return true;
  });

  return (
    <section
      id="riwayat-transaksi"
      className="kost-card finance-card"
      aria-label="Riwayat Transaksi"
    >
      <div className="finance-card-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <h2 className="finance-card-title">Riwayat Transaksi</h2>
          {statusFilter && (
            <button
              type="button"
              className="summary-detail-btn"
              style={{ marginTop: 0 }}
              onClick={onClearStatusFilter}
              title="Hapus filter status"
            >
              Filter: {statusFilter} ×
            </button>
          )}
        </div>

        <div className="finance-filter-controls">
          <label className="finance-search-box">
            <RiSearchLine size={16} color="#47484C" aria-hidden="true" />
            <input
              type="search"
              placeholder="Cari transaksi"
              aria-label="Cari transaksi"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>

          <select
            className="finance-select"
            aria-label="Filter bulan"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
          >
            {MONTH_OPTIONS.map((opt) => (
              <option key={opt.value || 'all-month'} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            className="finance-select"
            aria-label="Filter tahun"
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
          >
            {yearOptions.map((opt) => (
              <option key={opt.value || 'all-year'} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="finance-table-wrapper">
        <table className="finance-table">
          <thead>
            <tr>
              <th>Tanggal</th>
              <th>Keterangan</th>
              <th>Kategori</th>
              <th>Nominal</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="finance-empty-row">
                  Tidak ada transaksi yang sesuai filter.
                </td>
              </tr>
            ) : (
              filtered.map((tx) => {
                const isIncome = tx.status === 'Pemasukan';
                return (
                  <tr key={tx.id}>
                    <td>{tx.dateLabel}</td>
                    <td>{tx.description}</td>
                    <td>{tx.category}</td>
                    <td className={isIncome ? 'finance-nominal-in' : 'finance-nominal-out'}>
                      {formatRupiah(tx.amount, tx.status)}
                    </td>
                    <td>
                      <span className={`status-pill ${isIncome ? 'green' : 'red'}`}>
                        {tx.status}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
