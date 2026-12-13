import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { RiArrowLeftSLine, RiArrowRightSLine, RiRefreshLine } from '@remixicon/react';
import SummaryCard from '../../components/owner/SummaryCard';
import DashboardDetailModal from '../../components/owner/DashboardDetailModal';
import {
  DEFAULT_AVATAR,
  deleteRoom,
  deleteTenant,
  getRooms,
  getTenants,
} from '../../services/tenantService';
import { syncDataForRole } from '../../services/syncService';
import { getComplaints } from '../../services/complaintService';
import {
  fetchDashboardSummary,
  getMonthlyFinancialSummary,
  getOverdueBillSummary,
} from '../../services/financeService';
import useKostkuData from '../../hooks/useKostkuData';

function formatRupiah(amount) {
  return `Rp ${new Intl.NumberFormat('id-ID').format(amount)}`;
}

function formatRealtimeDate(date) {
  const weekday = new Intl.DateTimeFormat('id-ID', { weekday: 'long' }).format(date);
  const day = String(date.getDate()).padStart(2, '0');
  const month = new Intl.DateTimeFormat('id-ID', { month: 'long' }).format(date);
  const year = date.getFullYear();
  return `${weekday}, ${day} ${month} ${year}`;
}

export default function OwnerDashboard() {
  const navigate = useNavigate();
  const location = useLocation();

  useKostkuData();
  const [now, setNow] = useState(() => new Date());
  const [selection, setSelection] = useState(null);
  const [actionMessage, setActionMessage] = useState('');
  const [bannerClosed, setBannerClosed] = useState(false);
  const [summary, setSummary] = useState(null);
  const [lastSyncedAt, setLastSyncedAt] = useState(() => new Date());
  const [refreshing, setRefreshing] = useState(false);

  const rooms = getRooms();
  const tenants = getTenants();
  const complaints = getComplaints();
  const openComplaints = complaints.filter((complaint) => complaint.status !== 'Selesai');
  const monthlyFinance = getMonthlyFinancialSummary(now);
  const overdueSummary = getOverdueBillSummary(now);

  const refreshLiveDashboard = useCallback(async (signal) => {
    setRefreshing(true);
    try {
      const [summaryData] = await Promise.all([
        fetchDashboardSummary({}, signal),
        syncDataForRole('owner', signal),
      ]);
      if (summaryData) setSummary(summaryData);
      setLastSyncedAt(new Date());
    } catch {
      // Abaikan gagal polling jaringan sementara
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchDashboardSummary({}, controller.signal)
      .then((data) => {
        if (data) setSummary(data);
        setLastSyncedAt(new Date());
      })
      .catch(() => {});

    // Auto-refresh otomatis setiap 15 detik + saat tab browser kembali aktif
    const pollTimer = setInterval(() => {
      setNow(new Date());
      refreshLiveDashboard();
    }, 15000);

    function handleFocus() {
      setNow(new Date());
      refreshLiveDashboard();
    }

    window.addEventListener('focus', handleFocus);
    return () => {
      controller.abort();
      clearInterval(pollTimer);
      window.removeEventListener('focus', handleFocus);
    };
  }, [refreshLiveDashboard]);

  const roomsScrollRef = useRef(null);
  const tenantsScrollRef = useRef(null);

  const occupiedCount = rooms.filter((r) => r.status === 'Terisi').length;
  const emptyCount = rooms.length - occupiedCount;

  const addedTenant = location.state?.addedTenant;
  const addedRoom = location.state?.addedRoom;
  const addedRoomCode = location.state?.addedRoomCode;
  const updatedTenant = location.state?.updatedTenant;
  const updatedRoomCode = location.state?.updatedRoomCode;

  const routeBanner = addedTenant
    ? `Penghuni baru ${addedTenant} (${addedRoom}) berhasil ditambahkan ke Daftar Penghuni.`
    : updatedTenant
      ? `Data penghuni ${updatedTenant} berhasil diperbarui.`
      : addedRoomCode
        ? `Kamar baru Kamar ${addedRoomCode} berhasil ditambahkan ke Daftar Kamar.`
        : updatedRoomCode
          ? `Data Kamar ${updatedRoomCode} berhasil diperbarui.`
          : '';

  const bannerMessage = actionMessage || (bannerClosed ? '' : routeBanner);

  function scrollCarousel(ref, direction) {
    if (!ref.current) return;
    const step = Math.max(240, ref.current.clientWidth * 0.75);
    ref.current.scrollBy({
      left: direction * step,
      behavior: 'smooth',
    });
  }

  async function handleDeleteRoom(room) {
    try {
      await deleteRoom(room.id);
      await syncDataForRole('owner').catch(() => {});
      setSelection(null);
      setBannerClosed(false);
      setActionMessage(`Kamar ${room.id} berhasil dihapus dari Daftar Kamar.`);
    } catch (err) {
      setBannerClosed(false);
      setActionMessage(err?.message || 'Gagal menghapus kamar.');
    }
  }

  async function handleDeleteTenant(tenant) {
    try {
      await deleteTenant(tenant.id);
      await syncDataForRole('owner').catch(() => {});
      setSelection(null);
      setBannerClosed(false);
      setActionMessage(`Penghuni ${tenant.name} berhasil dihapus dari Daftar Penghuni.`);
    } catch (err) {
      setBannerClosed(false);
      setActionMessage(err?.message || 'Gagal menghapus penghuni.');
    }
  }

  function handleEditRoom(room) {
    navigate('/owner/kamar', { state: { editRoom: room } });
  }

  function handleEditTenant(tenant) {
    navigate('/owner/penghuni', { state: { editTenant: tenant } });
  }

  return (
    <div>
      {bannerMessage && (
        <div className="dashboard-success-banner" role="status">
          <span>{bannerMessage}</span>
          <button
            type="button"
            className="dashboard-banner-close"
            aria-label="Tutup notifikasi"
            onClick={() => {
              setActionMessage('');
              setBannerClosed(true);
            }}
          >
            ×
          </button>
        </div>
      )}

      {/* Bagian Atas: Quick Access + 4 Kartu KPI */}
      <section className="dashboard-top-grid">
        <div className="kost-card quick-access-card">
          <div className="quick-access-header">Quick Access</div>
          <div className="quick-access-body">
            <div className="greeting-text">
              <div>Halo, Pemilik Kostku</div>
              <div>{formatRealtimeDate(now)}</div>
            </div>

            <div className="quick-actions-list">
              <button
                type="button"
                className="quick-pill-btn quick-pill-btn--equal-width"
                onClick={() => navigate('/owner/penghuni')}
              >
                Tambah Penghuni
              </button>
              <button
                type="button"
                className="quick-pill-btn quick-pill-btn--equal-width"
                onClick={() => navigate('/owner/kamar')}
              >
                Tambah Kamar
              </button>
              <button
                type="button"
                className="quick-pill-btn"
                onClick={() => navigate('/owner/tagihan')}
              >
                Catat Pemasukan/Pengeluaran
              </button>
            </div>
          </div>
        </div>

        <div className="kpi-grid-2x2">
          <SummaryCard
            title="Kamar terisi"
            value={`${occupiedCount}/${rooms.length}`}
            subtitle={`${emptyCount} kamar kosong`}
          />
          <SummaryCard
            title="Menunggak"
            value={formatRupiah(overdueSummary.amount)}
            subtitle={`${overdueSummary.count} penghuni belum melunasi`}
          />
          <SummaryCard
            title="Pendapatan"
            value={formatRupiah(monthlyFinance.income)}
            subtitle={`${monthlyFinance.transactions.filter((transaction) => transaction.status === 'Pemasukan').length} transaksi bulan ini`}
          />
          <SummaryCard
            title="Komplain"
            value={`${summary?.komplainMenunggu ?? openComplaints.length} Komplain`}
            subtitle={`${complaints.length - openComplaints.length} selesai`}
          />
        </div>
      </section>

      {/* Ringkasan Monitoring Status Tagihan lintas Pagination (dari GET /api/dashboard/summary) */}
      <section className="mt-6" aria-label="Monitoring Status Tagihan">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="section-heading m-0">Monitoring Status Tagihan</h2>
          <div className="flex items-center gap-2 text-xs text-stone-500">
            <span>
              Diperbarui otomatis:{' '}
              {lastSyncedAt.toLocaleTimeString('id-ID', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              })}
            </span>
            <button
              type="button"
              onClick={() => refreshLiveDashboard()}
              disabled={refreshing}
              className="inline-flex items-center gap-1 rounded-full border border-stone-300 bg-white px-2.5 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-800 hover:text-white disabled:opacity-50"
            >
              <RiRefreshLine size={13} />
              {refreshing ? 'Menyegarkan...' : 'Segarkan'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            {
              key: 'BELUM_BAYAR',
              label: 'Belum Bayar',
              badge: 'bg-stone-200 text-stone-800',
            },
            {
              key: 'MENUNGGU_VERIFIKASI',
              label: 'Menunggu Verifikasi',
              badge: 'bg-amber-100 text-amber-900',
            },
            {
              key: 'DITOLAK',
              label: 'Ditolak',
              badge: 'bg-red-100 text-red-900',
            },
            {
              key: 'LUNAS',
              label: 'Lunas',
              badge: 'bg-emerald-100 text-emerald-900',
            },
          ].map(({ key, label, badge }) => {
            const stat = summary?.tagihanPerStatus?.[key] || { jumlah: 0, nominal: 0 };
            return (
              <div
                key={key}
                className="kost-card flex flex-col justify-between gap-2 p-4"
              >
                <span className={`w-fit rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge}`}>
                  {label}
                </span>
                <div className="text-2xl font-bold text-stone-900">
                  {stat.jumlah} Tagihan
                </div>
                <div className="text-xs font-medium text-stone-500">
                  {formatRupiah(stat.nominal)}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bagian Tengah: Daftar Kamar (Geser Kanan/Kiri) */}
      <section>
        <div className="section-header-row">
          <h2 className="section-heading">Daftar Kamar</h2>
          <div className="carousel-controls">
            <button
              type="button"
              className="carousel-arrow-btn"
              aria-label="Geser daftar kamar ke kiri"
              onClick={() => scrollCarousel(roomsScrollRef, -1)}
            >
              <RiArrowLeftSLine size={18} />
            </button>
            <button
              type="button"
              className="carousel-arrow-btn"
              aria-label="Geser daftar kamar ke kanan"
              onClick={() => scrollCarousel(roomsScrollRef, 1)}
            >
              <RiArrowRightSLine size={18} />
            </button>
          </div>
        </div>

        <div ref={roomsScrollRef} className="horizontal-scroll-row">
          {rooms.length === 0 ? (
            <div className="kost-card dashboard-empty-box">
              Belum ada kamar terdaftar. Klik Tambah Kamar di Quick Access untuk menambahkan.
            </div>
          ) : (
            rooms.map((room) => {
              const isOccupied = room.status === 'Terisi';
              return (
                <button
                  key={room.id}
                  type="button"
                  className="kost-card room-card clickable-card"
                  aria-label={`Lihat detail Kamar ${room.id}`}
                  onClick={() => setSelection({ type: 'room', data: room })}
                >
                  <div className="room-letter">{room.id}</div>
                  <span className={`status-pill ${isOccupied ? 'green' : 'neutral'}`}>
                    {room.status}
                  </span>
                  <div className={`room-tenant-name ${isOccupied ? '' : 'empty'}`}>
                    {room.tenant}
                  </div>
                  {room.price > 0 && (
                    <div className="room-price-meta">
                      {formatRupiah(room.price)}/bln
                    </div>
                  )}
                </button>
              );
            })
          )}
        </div>
      </section>

      {/* Bagian Bawah: Daftar Penghuni (Geser Kanan/Kiri) */}
      <section>
        <div className="section-header-row">
          <h2 className="section-heading">Daftar Penghuni</h2>
          <div className="carousel-controls">
            <button
              type="button"
              className="carousel-arrow-btn"
              aria-label="Geser daftar penghuni ke kiri"
              onClick={() => scrollCarousel(tenantsScrollRef, -1)}
            >
              <RiArrowLeftSLine size={18} />
            </button>
            <button
              type="button"
              className="carousel-arrow-btn"
              aria-label="Geser daftar penghuni ke kanan"
              onClick={() => scrollCarousel(tenantsScrollRef, 1)}
            >
              <RiArrowRightSLine size={18} />
            </button>
          </div>
        </div>

        <div ref={tenantsScrollRef} className="horizontal-scroll-row">
          {tenants.length === 0 ? (
            <div className="kost-card dashboard-empty-box">
              Belum ada penghuni terdaftar. Klik Tambah Penghuni di Quick Access untuk menambahkan.
            </div>
          ) : (
            tenants.map((tenant) => {
              const isPaid = tenant.status === 'Lunas';
              return (
                <button
                  key={tenant.id}
                  type="button"
                  className="kost-card tenant-card clickable-card"
                  aria-label={`Lihat detail penghuni ${tenant.name}`}
                  onClick={() => setSelection({ type: 'tenant', data: tenant })}
                >
                  <img
                    src={tenant.avatar || DEFAULT_AVATAR}
                    alt={tenant.name}
                    className="tenant-avatar"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = DEFAULT_AVATAR;
                    }}
                  />
                  <hr className="tenant-divider" />
                  <div className="tenant-info">
                    <div className="tenant-name">{tenant.name}</div>
                    {tenant.email && (
                      <div className="tenant-meta truncate" title={tenant.email}>
                        {tenant.email}
                      </div>
                    )}
                    <div className="tenant-meta">{tenant.room}</div>
                    <div className="tenant-meta">{tenant.phone}</div>
                    {tenant.ktp && (
                      <div className="tenant-meta">KTP: {tenant.ktp}</div>
                    )}
                  </div>
                  <div className="tenant-footer">
                    <span className={`status-pill ${isPaid ? 'green' : 'red'}`}>
                      {tenant.status}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </section>

      <DashboardDetailModal
        key={selection ? `${selection.type}-${selection.data.id}` : 'closed'}
        selection={selection}
        onClose={() => setSelection(null)}
        onEditRoom={handleEditRoom}
        onEditTenant={handleEditTenant}
        onDeleteRoom={handleDeleteRoom}
        onDeleteTenant={handleDeleteTenant}
      />
    </div>
  );
}
