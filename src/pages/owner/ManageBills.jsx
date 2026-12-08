import { useState } from 'react';
import Button from '../../components/common/Button';
import useKostkuData from '../../hooks/useKostkuData';
import {
  addFinancialTransaction,
  deleteFinancialTransaction,
  getFinancialTransactions,
} from '../../services/financeService';

function localDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatRupiah(amount) {
  return `Rp ${new Intl.NumberFormat('id-ID').format(amount)}`;
}

export default function ManageBills() {
  useKostkuData();
  const [type, setType] = useState('Pemasukan');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(() => localDateKey(new Date()));
  const [error, setError] = useState('');

  const transactions = getFinancialTransactions();

  function handleSubmit(event) {
    event.preventDefault();
    setError('');
    try {
      addFinancialTransaction({ description, category, amount, type, date });
      setDescription('');
      setCategory('');
      setAmount('');
    } catch (submitError) {
      setError(submitError.message || 'Gagal menyimpan transaksi.');
    }
  }

  return (
    <div>
      <h1 className="page-title">Catat Pemasukan / Pengeluaran</h1>
      <form className="kost-card tenant-form-card" onSubmit={handleSubmit}>
        <div className="tenant-form-grid">
          <label className="k-field">
            <span>Jenis Transaksi</span>
            <select className="k-input" value={type} onChange={(event) => setType(event.target.value)}>
              <option value="Pemasukan">Pemasukan</option>
              <option value="Pengeluaran">Pengeluaran</option>
            </select>
          </label>
          <label className="k-field">
            <span>Tanggal</span>
            <input className="k-input" type="date" value={date} onChange={(event) => setDate(event.target.value)} required />
          </label>
          <label className="k-field">
            <span>Keterangan</span>
            <input className="k-input" value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Contoh: Pembelian token listrik" required />
          </label>
          <label className="k-field">
            <span>Kategori</span>
            <input className="k-input" value={category} onChange={(event) => setCategory(event.target.value)} placeholder="Contoh: Operasional" required />
          </label>
          <label className="k-field">
            <span>Nominal (Rp)</span>
            <input className="k-input" type="number" min="1" step="1" value={amount} onChange={(event) => setAmount(event.target.value)} required />
          </label>
        </div>
        {error && <div className="tenant-form-error" role="alert">{error}</div>}
        <div className="tenant-form-actions">
          <Button type="submit" variant="primary">Simpan Transaksi</Button>
        </div>
      </form>

      <section className="kost-card finance-card" aria-label="Riwayat transaksi">
        <div className="finance-card-header">
          <h2 className="finance-card-title">Riwayat Transaksi</h2>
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
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {transactions.length === 0 ? (
                <tr><td colSpan={6} className="finance-empty-row">Belum ada transaksi.</td></tr>
              ) : (
                transactions.map((transaction) => (
                  <tr key={transaction.id}>
                    <td>{transaction.dateLabel}</td>
                    <td>{transaction.description}</td>
                    <td>{transaction.category}</td>
                    <td>{formatRupiah(transaction.amount)}</td>
                    <td>{transaction.status}</td>
                    <td>
                      {transaction.id.startsWith('transaction-') ? (
                        <Button variant="outline" size="sm" onClick={() => deleteFinancialTransaction(transaction.id)}>
                          Hapus
                        </Button>
                      ) : (
                        '-'
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}