import { useEffect, useState } from 'react';
import { RiDeleteBinLine, RiSearchLine } from '@remixicon/react';
import PaginationBar from '../common/PaginationBar';
import { fetchTransactionsPage } from '../../services/financeService';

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

const SOURCE_OPTIONS = [
  { value: '', label: 'Sumber' },
  { value: 'otomatis', label: 'Otomatis (Tagihan)' },
  { value: 'manual', label: 'Manual' },
];

const SORT_OPTIONS = [
  { value: 'tanggal:desc', label: 'Tanggal: Terbaru' },
  { value: 'tanggal:asc', label: 'Tanggal: Terlama' },
  { value: 'nominal:desc', label: 'Nominal: Tertinggi' },
  { value: 'nominal:asc', label: 'Nominal: Terendah' },
];

function formatRupiah(amount, type) {
  const formatted = new Intl.NumberFormat('id-ID').format(amount);
  return `${type === 'Pemasukan' ? '+' : '-'} Rp ${formatted}`;
}

export default function TransactionHistory({
  transactions,
  statusFilter,
  onClearStatusFilter,
  onDeleteTransaction,
}) {
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [selectedMonth, setSelectedMonth] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [sortOption, setSortOption] = useState('tanggal:desc');
  const [pageState, setPageState] = useState({ filter: statusFilter, value: 1 });
  const page = pageState.filter === statusFilter ? pageState.value : 1;
  const setPage = (nextPage) => setPageState({ filter: statusFilter, value: nextPage });
  const [limit, setLimit] = useState(10);
  const [deletingId, setDeletingId] = useState(null);

  const [reloadTick, setReloadTick] = useState(0);

  const effectiveYear = selectedYear || (selectedMonth ? String(new Date().getFullYear()) : '');
  const jenis =
    statusFilter === 'Pemasukan'
      ? 'PEMASUKAN'
      : statusFilter === 'Pengeluaran'
        ? 'PENGELUARAN'
        : '';
  const requestKey = `${page}|${limit}|${debouncedQuery}|${selectedMonth}|${effectiveYear}|${jenis}|${sourceFilter}|${sortOption}|${reloadTick}|${transactions.length}`;

  const [fetchState, setFetchState] = useState({
    key: '',
    rows: [],
    meta: { page: 1, limit: 10, total: 0, totalPages: 1 },
    error: '',
  });
  const loading = fetchState.key !== requestKey;
  const pagedRows = fetchState.rows;
  const meta = fetchState.meta;
  const fetchError = fetchState.error;

  const yearOptions = [
    { value: '', label: 'Tahun' },
    ...[...new Set(transactions.map((transaction) => transaction.year))]
      .sort((a, b) => b.localeCompare(a))
      .map((year) => ({ value: year, label: year })),
  ];

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query.trim()), 250);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const controller = new AbortController();
    const [sortBy, order] = sortOption.split(':');

    fetchTransactionsPage(
      {
        page,
        limit,
        search: debouncedQuery,
        bulan: selectedMonth ? Number(selectedMonth) : '',
        tahun: effectiveYear,
        jenis,
        sumber: sourceFilter,
        sortBy,
        order,
      },
      controller.signal
    )
      .then((res) => {
        setFetchState({
          key: requestKey,
          rows: res.items,
          meta: res.meta,
          error: '',
        });
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setFetchState((prev) => ({
          ...prev,
          key: requestKey,
          error: err?.message || 'Gagal memuat transaksi dari server.',
        }));
      });

    return () => controller.abort();
  }, [
    requestKey,
    page,
    limit,
    debouncedQuery,
    selectedMonth,
    effectiveYear,
    jenis,
    sourceFilter,
    sortOption,
  ]);

  async function handleDelete(tx) {
    if (!onDeleteTransaction || tx.tagihanId != null || deletingId !== null) return;
    setDeletingId(tx.id);
    try {
      await onDeleteTransaction(tx);
      setReloadTick((t) => t + 1);
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section
      id="riwayat-transaksi"
      className="kost-card finance-card"
      aria-label="Riwayat Transaksi"
    >
      <div className="finance-card-header">
        <div className="flex flex-wrap items-center gap-3">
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
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
            />
          </label>

          <select
            className="finance-select"
            aria-label="Filter sumber transaksi"
            value={sourceFilter}
            onChange={(e) => {
              setSourceFilter(e.target.value);
              setPage(1);
            }}
          >
            {SOURCE_OPTIONS.map((opt) => (
              <option key={opt.value || 'all-source'} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            className="finance-select"
            aria-label="Filter bulan"
            value={selectedMonth}
            onChange={(e) => {
              setSelectedMonth(e.target.value);
              setPage(1);
            }}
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
            onChange={(e) => {
              setSelectedYear(e.target.value);
              setPage(1);
            }}
          >
            {yearOptions.map((opt) => (
              <option key={opt.value || 'all-year'} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <select
            className="finance-select"
            aria-label="Urutkan transaksi"
            value={sortOption}
            onChange={(e) => {
              setSortOption(e.target.value);
              setPage(1);
            }}
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {fetchError && (
        <div className="tenant-form-error mb-3" role="alert">
          {fetchError}
        </div>
      )}

      <div className="finance-table-wrapper">
        <table className="finance-table">
          <thead>
            <tr>
              <th>Tanggal</th>
              <th>Keterangan</th>
              <th>Kategori</th>
              <th>Sumber</th>
              <th>Nominal</th>
              <th>Status</th>
              {onDeleteTransaction && <th>Aksi</th>}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={onDeleteTransaction ? 7 : 6} className="finance-empty-row">
                  Memuat riwayat transaksi dari server...
                </td>
              </tr>
            ) : pagedRows.length === 0 ? (
              <tr>
                <td colSpan={onDeleteTransaction ? 7 : 6} className="finance-empty-row">
                  Tidak ada transaksi yang sesuai filter.
                </td>
              </tr>
            ) : (
              pagedRows.map((tx) => {
                const isIncome = tx.status === 'Pemasukan';
                const isAuto = tx.tagihanId != null;
                return (
                  <tr key={tx.id}>
                    <td>{tx.dateLabel}</td>
                    <td>{tx.description}</td>
                    <td>{tx.category}</td>
                    <td>
                      <span
                        className={`status-pill ${isAuto ? 'green' : 'neutral'}`}
                        title={
                          isAuto
                            ? 'Tercatat otomatis dari pelunasan tagihan kamar'
                            : 'Dicatat manual oleh pemilik'
                        }
                      >
                        {isAuto ? 'Otomatis' : 'Manual'}
                      </span>
                    </td>
                    <td className={isIncome ? 'finance-nominal-in' : 'finance-nominal-out'}>
                      {formatRupiah(tx.amount, tx.status)}
                    </td>
                    <td>
                      <span className={`status-pill ${isIncome ? 'green' : 'red'}`}>
                        {tx.status}
                      </span>
                    </td>
                    {onDeleteTransaction && (
                      <td>
                        {isAuto ? (
                          <span className="text-xs text-stone-500">Terkunci</span>
                        ) : (
                          <button
                            type="button"
                            className="detail-delete-btn"
                            disabled={deletingId === tx.id}
                            onClick={() => handleDelete(tx)}
                            aria-label={`Hapus transaksi ${tx.description}`}
                          >
                            <RiDeleteBinLine size={14} />
                            {deletingId === tx.id ? '...' : 'Hapus'}
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <PaginationBar
        page={meta.page}
        totalPages={meta.totalPages}
        total={meta.total}
        limit={meta.limit}
        loading={loading}
        onPageChange={(nextPage) => setPage(nextPage)}
        onLimitChange={(nextLimit) => {
          setLimit(nextLimit);
          setPage(1);
        }}
        limitOptions={[5, 10, 20]}
      />
    </section>
  );
}
