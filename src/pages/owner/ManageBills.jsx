import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { RiArrowLeftLine } from '@remixicon/react';
import Button from '../../components/common/Button';
import {
  addFinancialTransaction,
  fetchTransactionCategories,
} from '../../services/financeService';
import { createBill, generateMonthlyBills } from '../../services/paymentService';
import { getRooms } from '../../services/tenantService';
import { syncDataForRole } from '../../services/syncService';
import useKostkuData from '../../hooks/useKostkuData';

const FALLBACK_CATEGORIES = {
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

const MONTH_OPTIONS = [
  { value: 1, label: 'Januari' },
  { value: 2, label: 'Februari' },
  { value: 3, label: 'Maret' },
  { value: 4, label: 'April' },
  { value: 5, label: 'Mei' },
  { value: 6, label: 'Juni' },
  { value: 7, label: 'Juli' },
  { value: 8, label: 'Agustus' },
  { value: 9, label: 'September' },
  { value: 10, label: 'Oktober' },
  { value: 11, label: 'November' },
  { value: 12, label: 'Desember' },
];

function localDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export default function ManageBills() {
  useKostkuData();
  const navigate = useNavigate();
  const rooms = getRooms();
  const occupiedRooms = rooms.filter((r) => r.status === 'Terisi');
  const now = new Date();

  const [activeTab, setActiveTab] = useState('transaksi'); // 'transaksi' | 'tagihan'

  // Form 1: Transaksi Manual Pemasukan / Pengeluaran
  const [categoriesMap, setCategoriesMap] = useState(FALLBACK_CATEGORIES);
  const [type, setType] = useState('Pemasukan');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(() => localDateKey(now));
  const [txBusy, setTxBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Ambil daftar kategori dropdown dari endpoint backend GET /api/transaksi/kategori
  useEffect(() => {
    const controller = new AbortController();
    fetchTransactionCategories(controller.signal)
      .then((data) => {
        if (data?.Pemasukan && data?.Pengeluaran) {
          setCategoriesMap(data);
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);

  // Form 2A: Generate Tagihan Bulanan Otomatis
  const [autoMonth, setAutoMonth] = useState(String(now.getMonth() + 1));
  const [autoYear, setAutoYear] = useState(String(now.getFullYear()));
  const [autoBusy, setAutoBusy] = useState(false);

  // Form 2B: Buat Tagihan Kamar Manual
  const [selectedRoomId, setSelectedRoomId] = useState(() => String(occupiedRooms[0]?.dbId || rooms[0]?.dbId || ''));
  const [billMonth, setBillMonth] = useState(String(now.getMonth() + 1));
  const [billYear, setBillYear] = useState(String(now.getFullYear()));
  const [extraLabel, setExtraLabel] = useState('');
  const [extraAmount, setExtraAmount] = useState('');
  const [billBusy, setBillBusy] = useState(false);

  const [billError, setBillError] = useState('');
  const [billSuccess, setBillSuccess] = useState('');

  async function handleSubmitTransaction(event) {
    event.preventDefault();
    if (txBusy) return;
    setError('');
    setSuccess('');
    setTxBusy(true);
    try {
      await addFinancialTransaction({ description, category, amount, type, date });
      await syncDataForRole('owner').catch(() => {});
      setDescription('');
      setCategory('');
      setAmount('');
      setSuccess('Transaksi manual berhasil disimpan ke database.');
    } catch (submitError) {
      setError(submitError.message || 'Gagal menyimpan transaksi.');
    } finally {
      setTxBusy(false);
    }
  }

  async function handleGenerateMonthlyBills(event) {
    event.preventDefault();
    if (autoBusy) return;
    setBillError('');
    setBillSuccess('');
    setAutoBusy(true);
    try {
      const res = await generateMonthlyBills({
        bulan: Number(autoMonth),
        tahun: Number(autoYear),
      });
      await syncDataForRole('owner').catch(() => {});
      setBillSuccess(res.message || 'Tagihan bulanan berhasil dibuat.');
    } catch (err) {
      setBillError(err.message || 'Gagal membuat tagihan bulanan otomatis.');
    } finally {
      setAutoBusy(false);
    }
  }

  async function handleCreateManualBill(event) {
    event.preventDefault();
    if (billBusy) return;
    setBillError('');
    setBillSuccess('');

    const room = rooms.find((r) => String(r.dbId) === String(selectedRoomId));
    if (!room) {
      setBillError('Pilih kamar terlebih dahulu.');
      return;
    }

    const monthName =
      MONTH_OPTIONS.find((m) => String(m.value) === String(billMonth))?.label || billMonth;
    const detailItem = [
      {
        keterangan: `Sewa Kamar ${room.id} (${monthName} ${billYear})`,
        jumlah: Number(room.price) || 1500000,
      },
    ];

    if (extraLabel.trim() || extraAmount.trim()) {
      const extraNum = Number(extraAmount);
      if (!extraLabel.trim() || !Number.isInteger(extraNum) || extraNum <= 0) {
        setBillError('Biaya tambahan harus memiliki keterangan dan nominal bulat positif.');
        return;
      }
      detailItem.push({ keterangan: extraLabel.trim(), jumlah: extraNum });
    }

    setBillBusy(true);
    try {
      const created = await createBill({
        kamarId: room.dbId,
        bulan: Number(billMonth),
        tahun: Number(billYear),
        detailItem,
      });
      await syncDataForRole('owner').catch(() => {});
      setExtraLabel('');
      setExtraAmount('');
      setBillSuccess(
        `Tagihan manual ${created.kodeInvoice} untuk Kamar ${room.id} berhasil dibuat.`
      );
    } catch (err) {
      setBillError(err.message || 'Gagal membuat tagihan kamar.');
    } finally {
      setBillBusy(false);
    }
  }

  return (
    <div>
      <div className="tenant-form-header">
        <h1 className="page-title">Keuangan &amp; Tagihan Kamar Bulanan</h1>
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate('/owner/keuangan')}
        >
          <RiArrowLeftLine size={16} />
          Lihat Laporan Keuangan
        </Button>
      </div>

      <div style={{ display: 'flex', gap: '0.65rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}>
        <button
          type="button"
          className={`quick-pill-btn ${activeTab === 'transaksi' ? 'active' : ''}`}
          style={
            activeTab === 'transaksi'
              ? { backgroundColor: 'var(--accent-dark)', color: '#fff', borderColor: 'var(--accent-dark)' }
              : undefined
          }
          onClick={() => setActiveTab('transaksi')}
        >
          Catat Pemasukan / Pengeluaran (Manual)
        </button>
        <button
          type="button"
          className={`quick-pill-btn ${activeTab === 'tagihan' ? 'active' : ''}`}
          style={
            activeTab === 'tagihan'
              ? { backgroundColor: 'var(--accent-dark)', color: '#fff', borderColor: 'var(--accent-dark)' }
              : undefined
          }
          onClick={() => setActiveTab('tagihan')}
        >
          Tagihan Kamar Bulanan (Otomatis / Manual)
        </button>
      </div>

      {activeTab === 'transaksi' ? (
        <form className="kost-card tenant-form-card" onSubmit={handleSubmitTransaction}>
          <p className="k-field-hint" style={{ marginBottom: '1rem' }}>
            Pemasukan pembayaran kamar bulanan dari penghuni tercatat <strong>otomatis</strong> saat
            Anda menyetujui bukti pembayaran di halaman Verifikasi. Gunakan form ini untuk mencatat
            pemasukan tambahan atau pengeluaran operasional secara <strong>manual</strong>.
          </p>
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
              <input
                className="k-input"
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                required
              />
            </label>
            <label className="k-field">
              <span>Keterangan</span>
              <input
                className="k-input"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Contoh: Pembelian token listrik"
                required
              />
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
                {(categoriesMap[type] || []).map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
            <label className="k-field">
              <span>Nominal (Rp)</span>
              <input
                className="k-input"
                type="number"
                min="1"
                step="1"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                required
              />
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
            <Button type="submit" variant="primary" disabled={txBusy}>
              {txBusy ? 'Menyimpan...' : 'Simpan Transaksi Manual'}
            </Button>
          </div>
        </form>
      ) : (
        <div style={{ display: 'grid', gap: '1.25rem' }}>
          <form className="kost-card tenant-form-card" onSubmit={handleGenerateMonthlyBills}>
            <h2 className="finance-card-title" style={{ marginBottom: '0.4rem' }}>
              Generate Tagihan Bulanan Otomatis (Semua Kamar Terisi)
            </h2>
            <p className="k-field-hint" style={{ marginBottom: '1rem' }}>
              Membuat tagihan sewa bulanan otomatis untuk seluruh kamar yang sedang terisi ({occupiedRooms.length} kamar).
              Kamar yang sudah memiliki tagihan di periode tersebut otomatis dilewati (anti duplikat).
            </p>
            <div className="tenant-form-grid">
              <label className="k-field">
                <span>Bulan</span>
                <select
                  className="k-input"
                  value={autoMonth}
                  onChange={(e) => setAutoMonth(e.target.value)}
                >
                  {MONTH_OPTIONS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="k-field">
                <span>Tahun</span>
                <input
                  className="k-input"
                  type="number"
                  min="2020"
                  max="2100"
                  value={autoYear}
                  onChange={(e) => setAutoYear(e.target.value)}
                  required
                />
              </label>
            </div>
            <div className="tenant-form-actions">
              <Button type="submit" variant="primary" disabled={autoBusy}>
                {autoBusy ? 'Membuat Tagihan...' : 'Generate Tagihan Otomatis'}
              </Button>
            </div>
          </form>

          <form className="kost-card tenant-form-card" onSubmit={handleCreateManualBill}>
            <h2 className="finance-card-title" style={{ marginBottom: '0.4rem' }}>
              Buat Tagihan Kamar Manual (Per Kamar + Biaya Tambahan)
            </h2>
            <p className="k-field-hint" style={{ marginBottom: '1rem' }}>
              Backend menolak pembuatan tagihan ganda untuk kamar &amp; periode yang sama (HTTP 409 Conflict).
            </p>
            <div className="tenant-form-grid">
              <label className="k-field">
                <span>Pilih Kamar</span>
                <select
                  className="k-input"
                  value={selectedRoomId}
                  onChange={(e) => setSelectedRoomId(e.target.value)}
                  required
                >
                  <option value="" disabled>
                    Pilih kamar
                  </option>
                  {rooms.map((r) => (
                    <option key={r.dbId} value={r.dbId}>
                      Kamar {r.id} — {r.tenant} (Rp {new Intl.NumberFormat('id-ID').format(r.price)})
                    </option>
                  ))}
                </select>
              </label>
              <label className="k-field">
                <span>Bulan</span>
                <select
                  className="k-input"
                  value={billMonth}
                  onChange={(e) => setBillMonth(e.target.value)}
                >
                  {MONTH_OPTIONS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="k-field">
                <span>Tahun</span>
                <input
                  className="k-input"
                  type="number"
                  min="2020"
                  max="2100"
                  value={billYear}
                  onChange={(e) => setBillYear(e.target.value)}
                  required
                />
              </label>
              <label className="k-field">
                <span>Biaya Tambahan (Opsional)</span>
                <input
                  className="k-input"
                  placeholder="Contoh: Laundry / Token Listrik"
                  value={extraLabel}
                  onChange={(e) => setExtraLabel(e.target.value)}
                />
              </label>
              <label className="k-field">
                <span>Nominal Tambahan (Rp, Opsional)</span>
                <input
                  className="k-input"
                  type="number"
                  min="1"
                  step="1"
                  placeholder="Contoh: 50000"
                  value={extraAmount}
                  onChange={(e) => setExtraAmount(e.target.value)}
                />
              </label>
            </div>
            <div className="tenant-form-actions">
              <Button type="submit" variant="primary" disabled={billBusy}>
                {billBusy ? 'Menyimpan...' : 'Buat Tagihan Manual'}
              </Button>
            </div>
          </form>

          {billError && <div className="tenant-form-error" role="alert">{billError}</div>}
          {billSuccess && (
            <div className="dashboard-success-banner finance-transaction-success" role="status">
              {billSuccess}
            </div>
          )}
        </div>
      )}
    </div>
  );
}