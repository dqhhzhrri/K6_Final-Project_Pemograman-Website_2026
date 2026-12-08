import { BILL_STATUS, getBills } from './paymentService.js';
import { getTenants } from './tenantService.js';
import { emitDataChange } from './dataChangeService.js';

const TRANSACTIONS_KEY = 'kostku_transactions';

function createSeedTransactions() {
  const year = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;
  const rows = [];

  for (let m = 1; m <= 12; m += 1) {
    if (m > currentMonth) break;
    const mm = String(m).padStart(2, '0');

    if (m < currentMonth) {
      rows.push({
        id: `seed-tx-${year}-${mm}-rent`,
        description: `Rekap Sewa Kamar Bulanan (${mm}/${year})`,
        category: 'Sewa Bulanan',
        amount: m % 2 === 0 ? 6900000 : 5700000,
        status: 'Pemasukan',
        date: `${year}-${mm}-05`,
      });
    } else {
      rows.push({
        id: `seed-tx-${year}-${mm}-laundry`,
        description: 'Tambahan Layanan Laundry & Parkir',
        category: 'Layanan Tambahan',
        amount: 350000,
        status: 'Pemasukan',
        date: `${year}-${mm}-03`,
      });
    }

    rows.push(
      {
        id: `seed-tx-${year}-${mm}-listrik`,
        description: 'Tagihan Listrik PLN & Air PDAM',
        category: 'Utilitas',
        amount: 950000,
        status: 'Pengeluaran',
        date: `${year}-${mm}-06`,
      },
      {
        id: `seed-tx-${year}-${mm}-wifi`,
        description: 'Langganan WiFi & Kebersihan Kost',
        category: 'Operasional',
        amount: 450000,
        status: 'Pengeluaran',
        date: `${year}-${mm}-08`,
      }
    );
  }

  rows.push({
    id: `seed-tx-${year - 1}-12-rent`,
    description: 'Rekap Sewa Kamar Akhir Tahun',
    category: 'Sewa Bulanan',
    amount: 5400000,
    status: 'Pemasukan',
    date: `${year - 1}-12-05`,
  });

  return rows;
}

function readTransactions() {
  try {
    const data = JSON.parse(localStorage.getItem(TRANSACTIONS_KEY));
    if (Array.isArray(data)) return data;
  } catch {
    // Invalid saved data is replaced with seed transactions.
  }
  const seed = createSeedTransactions();
  localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(seed));
  return seed;
}

export function resetFinanceDemoData() {
  writeTransactions(createSeedTransactions());
}
function writeTransactions(transactions) {
  localStorage.setItem(TRANSACTIONS_KEY, JSON.stringify(transactions));
  emitDataChange();
}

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

export function addFinancialTransaction({
  description,
  category,
  amount,
  type,
  date,
}) {
  const numericAmount = Number(amount);
  if (
    !description.trim() ||
    !category.trim() ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    !Number.isFinite(Date.parse(`${date}T00:00:00`)) ||
    !Number.isFinite(numericAmount) ||
    numericAmount <= 0
  ) {
    throw new Error('Keterangan, kategori, tanggal, dan nominal wajib diisi.');
  }
  if (!['Pemasukan', 'Pengeluaran'].includes(type)) {
    throw new Error('Jenis transaksi tidak valid.');
  }

  const transaction = {
    id: `transaction-${Date.now()}`,
    description: description.trim(),
    category: category.trim(),
    amount: numericAmount,
    status: type,
    date,
  };
  writeTransactions([...readTransactions(), transaction]);
  return transaction;
}

export function deleteFinancialTransaction(transactionId) {
  writeTransactions(
    readTransactions().filter((transaction) => transaction.id !== transactionId)
  );
}

export function getFinancialTransactions() {
  const tenantsById = new Map(getTenants().map((tenant) => [tenant.id, tenant]));
  const billTransactions = getBills()
    .filter((bill) => bill.status === BILL_STATUS.PAID)
    .map((bill) => {
      const tenant = tenantsById.get(bill.tenantId);
      const date = (bill.verifiedAt || bill.paidAt || bill.dueDate).slice(0, 10);
      return {
        id: `bill-${bill.id}`,
        date,
        dateLabel: formatDateLabel(date),
        month: date.slice(5, 7),
        year: date.slice(0, 4),
        description: `Sewa Kamar ${bill.room} - ${tenant?.name || 'Penghuni'}`,
        category: 'Sewa Bulanan',
        amount: bill.amount,
        status: 'Pemasukan',
      };
    });

  const manualTransactions = readTransactions().map((transaction) => ({
    ...transaction,
    dateLabel: formatDateLabel(transaction.date),
    month: transaction.date.slice(5, 7),
    year: transaction.date.slice(0, 4),
  }));
  return [...billTransactions, ...manualTransactions].sort((a, b) =>
    b.date.localeCompare(a.date)
  );
}

export function getMonthlyFinancialSummary(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = String(date.getFullYear());
  const transactions = getFinancialTransactions().filter(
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
  const transactions = getFinancialTransactions().filter(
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
