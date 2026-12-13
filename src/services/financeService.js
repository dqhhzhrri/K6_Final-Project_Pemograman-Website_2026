import { apiDelete, apiGet, apiPost } from './apiClient';
import { BILL_STATUS, getBills } from './paymentService';
import { emitDataChange } from './dataChangeService';

function toFeTx(transaction) {
  return {
    id: String(transaction.id),
    date: transaction.date || '',
    dateLabel: transaction.dateLabel || transaction.date || '',
    month: transaction.month || (transaction.date ? transaction.date.slice(5, 7) : ''),
    year: transaction.year || (transaction.date ? transaction.date.slice(0, 4) : ''),
    description: transaction.description || '',
    category: transaction.category || '',
    amount: transaction.amount || 0,
    status: transaction.status || 'Pemasukan',
  };
}

function localDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export async function addFinancialTransaction({
  description,
  category,
  amount,
  type,
  date,
}) {
  const created = await apiPost('/api/transaksi', {
    deskripsi: description,
    kategori: category,
    nominal: Number(amount),
    jenis: type === 'Pemasukan' ? 'PEMASUKAN' : 'PENGELUARAN',
    tanggal: date,
  }, { admin: true });
  emitDataChange();
  return toFeTx(created);
}

export async function deleteFinancialTransaction(transactionId) {
  const result = await apiDelete(`/api/transaksi/${transactionId}`, { admin: true });
  emitDataChange();
  return result;
}

export async function getFinancialTransactions() {
  const transactions = (await apiGet('/api/transaksi', { admin: true, params: { limit: 100 } })) || [];

  return transactions.map(toFeTx).sort((a, b) =>
    String(b.date).localeCompare(String(a.date))
  );
}

export async function getMonthlyFinancialSummary(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = String(date.getFullYear());
  const transactions = (await getFinancialTransactions()).filter(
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

export async function getOverdueBillSummary(date = new Date()) {
  const today = localDateKey(date);
  const overdueBills = (await getBills()).filter(
    (bill) => bill.status !== BILL_STATUS.PAID && bill.dueDate <= today
  );
  return {
    count: new Set(overdueBills.map((bill) => bill.tenantId)).size,
    amount: overdueBills.reduce((sum, bill) => sum + bill.amount, 0),
  };
}

export async function getYearlyFinanceChartData(year = new Date().getFullYear()) {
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
    'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
    'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
  ];
  const transactions = (await getFinancialTransactions()).filter(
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
