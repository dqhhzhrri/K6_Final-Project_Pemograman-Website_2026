import { apiRequest } from './apiClient.js';
import { emitDataChange } from './dataChangeService.js';
import { BILL_STATUS, getBills } from './paymentService.js';

let transactionsCache = [];

function localDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDateLabel(dateString) {
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(`${dateString}T00:00:00`));
}

function mapApiTransaction(tx) {
  const dateStr = tx.tanggal ? String(tx.tanggal).slice(0, 10) : localDateKey(new Date());
  return {
    id: tx.id,
    date: dateStr,
    dateLabel: formatDateLabel(dateStr),
    month: dateStr.slice(5, 7),
    year: dateStr.slice(0, 4),
    description: tx.deskripsi || '',
    category: tx.kategori || '',
    amount: Number(tx.nominal) || 0,
    status: tx.jenis === 'PENGELUARAN' ? 'Pengeluaran' : 'Pemasukan',
    tagihanId: tx.tagihanId ?? null,
  };
}

export function setTransactionsCache(apiTx = []) {
  transactionsCache = Array.isArray(apiTx)
    ? apiTx.map(mapApiTransaction).sort((a, b) => b.date.localeCompare(a.date))
    : [];
}

export function clearTransactionsCache() {
  transactionsCache = [];
}

export async function refreshTransactions() {
  const res = await apiRequest('/api/transaksi');
  setTransactionsCache(res.data);
  emitDataChange();
  return transactionsCache;
}

export async function fetchTransactionsPage(params = {}, signal) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      qs.set(key, String(value).trim());
    }
  });
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  const res = await apiRequest(`/api/transaksi${suffix}`, { signal });
  return {
    items: Array.isArray(res.data) ? res.data.map(mapApiTransaction) : [],
    meta: res.meta || { page: 1, limit: 10, total: 0, totalPages: 1 },
  };
}

export async function fetchTransactionCategories(signal) {
  const res = await apiRequest('/api/transaksi/kategori', { signal });
  return res.data || { Pemasukan: [], Pengeluaran: [] };
}

export async function fetchDashboardSummary(params = {}, signal) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      qs.set(key, String(value).trim());
    }
  });
  const suffix = qs.toString() ? `?${qs.toString()}` : '';
  const res = await apiRequest(`/api/dashboard/summary${suffix}`, { signal });
  return res.data;
}

export async function addFinancialTransaction({
  description,
  category,
  amount,
  type,
  date,
}) {
  const numericAmount = Number(amount);
  if (
    !String(description || '').trim() ||
    !String(category || '').trim() ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !Number.isFinite(numericAmount) ||
    numericAmount <= 0
  ) {
    throw new Error('Keterangan, kategori, tanggal, dan nominal wajib diisi.');
  }
  if (!['Pemasukan', 'Pengeluaran'].includes(type)) {
    throw new Error('Jenis transaksi tidak valid.');
  }

  const res = await apiRequest('/api/transaksi', {
    method: 'POST',
    body: {
      deskripsi: description.trim(),
      kategori: category.trim(),
      nominal: Math.round(numericAmount),
      jenis: type === 'Pengeluaran' ? 'PENGELUARAN' : 'PEMASUKAN',
      tanggal: date,
    },
  });

  const created = mapApiTransaction(res.data);
  transactionsCache = [created, ...transactionsCache].sort((a, b) =>
    b.date.localeCompare(a.date)
  );
  emitDataChange();
  return created;
}

export async function deleteFinancialTransaction(transactionId) {
  await apiRequest(`/api/transaksi/${transactionId}`, { method: 'DELETE' });
  transactionsCache = transactionsCache.filter(
    (t) => String(t.id) !== String(transactionId)
  );
  emitDataChange();
}

export function getFinancialTransactions() {
  return transactionsCache;
}

export function getMonthlyFinancialSummary(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = String(date.getFullYear());
  const transactions = transactionsCache.filter(
    (transaction) => transaction.month === month && transaction.year === year
  );
  const income = transactions
    .filter((transaction) => transaction.status === 'Pemasukan')
    .reduce((sum, transaction) => sum + transaction.amount, 0);
  const expenses = transactions
    .filter((transaction) => transaction.status === 'Pengeluaran')
    .reduce((sum, transaction) => sum + transaction.amount, 0);

  return { income, expenses, profit: income - expenses, transactions };
}

export function getOverdueBillSummary(date = new Date()) {
  const today = localDateKey(date);
  const overdueBills = getBills().filter(
    (bill) => bill.status !== BILL_STATUS.PAID && bill.dueDate <= today
  );
  return {
    count: new Set(overdueBills.map((bill) => bill.tenantId)).size,
    amount: overdueBills.reduce((sum, bill) => sum + bill.amount, 0),
  };
}

export function getYearlyFinanceChartData(year = new Date().getFullYear()) {
  const monthNames = [
    'Januari',
    'Februari',
    'Maret',
    'April',
    'Mei',
    'Juni',
    'Juli',
    'Agustus',
    'September',
    'Oktober',
    'November',
    'Desember',
  ];
  const shortNames = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'Mei',
    'Jun',
    'Jul',
    'Agu',
    'Sep',
    'Okt',
    'Nov',
    'Des',
  ];
  const transactions = transactionsCache.filter(
    (transaction) => transaction.year === String(year)
  );

  return monthNames.map((month, index) => {
    const monthValue = String(index + 1).padStart(2, '0');
    const monthTransactions = transactions.filter(
      (transaction) => transaction.month === monthValue
    );
    const income = monthTransactions
      .filter((transaction) => transaction.status === 'Pemasukan')
      .reduce((sum, transaction) => sum + transaction.amount, 0);
    const expenses = monthTransactions
      .filter((transaction) => transaction.status === 'Pengeluaran')
      .reduce((sum, transaction) => sum + transaction.amount, 0);
    return {
      month,
      short: shortNames[index],
      pemasukan: income / 1000000,
      pengeluaran: expenses / 1000000,
      laba: (income - expenses) / 1000000,
    };
  });
}

export async function resetFinanceDemoData() {
  await refreshTransactions();
}
