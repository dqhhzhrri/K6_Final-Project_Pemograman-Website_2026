import { useState } from 'react';
import Button from '../../components/common/Button';
import { addFinancialTransaction } from '../../services/financeService';

const TRANSACTION_CATEGORIES = {
  Pemasukan: [
    'Sewa Kamar',
    'Biaya tambahan Penghuni',
    'Denda & Ganti Rugi',
    'Uang Jaminan',
    'Pemasukan Lainnya',
  ],
  Pengeluaran: [
    'Utilitas',
    'Perawatan & Perbaikan',
    'Kebersihan & Keamanan',
    'Perlengkapan & Inventaris',
    'Pengembalian Deposit',
    'Pengeluaran Lainnya',
  ],
};

function localDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function ManageBills() {
  const [type, setType] = useState('Pemasukan');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(() => localDateKey(new Date()));
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSuccess('');
    try {
      await addFinancialTransaction({ description, category, amount, type, date });
      setDescription('');
      setCategory('');
      setAmount('');
      setSuccess('Transaksi berhasil disimpan ke database.');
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
            <select
              className="k-input"
              value={type}
              onChange={(event) => {
                setType(event.target.value);
                setCategory('');
              }}
            >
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
            <select
              className="k-input"
              value={category}
              onChange={(event) => setCategory(event.target.value)}
              required
            >
              <option value="" disabled>
                Pilih kategori
              </option>
              {TRANSACTION_CATEGORIES[type].map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>
          <label className="k-field">
            <span>Nominal (Rp)</span>
            <input className="k-input" type="number" min="1" step="1" value={amount} onChange={(event) => setAmount(event.target.value)} required />
          </label>
        </div>
        {error && <div className="tenant-form-error" role="alert">{error}</div>}
        {success && (
          <div
            className="dashboard-success-banner finance-transaction-success"
            role="status"
          >
            {success}
          </div>
        )}
        <div className="tenant-form-actions">
          <Button type="submit" variant="primary">Simpan Transaksi</Button>
        </div>
      </form>
    </div>
  );
}