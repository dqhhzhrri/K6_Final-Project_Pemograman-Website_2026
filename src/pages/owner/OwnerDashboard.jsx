import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { RiArrowLeftSLine, RiArrowRightSLine } from '@remixicon/react';
import SummaryCard from '../../components/owner/SummaryCard';
import DashboardDetailModal from '../../components/owner/DashboardDetailModal';
import {
  deleteRoom,
  deleteTenant,
  getRooms,
  getTenants,
} from '../../services/tenantService';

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

  const [now, setNow] = useState(() => new Date());
  const [rooms, setRooms] = useState(() => getRooms());
  const [tenants, setTenants] = useState(() => getTenants());
  const [selection, setSelection] = useState(null);
  const [actionMessage, setActionMessage] = useState('');
  const [bannerClosed, setBannerClosed] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  const roomsScrollRef = useRef(null);
  const tenantsScrollRef = useRef(null);

  const occupiedCount = rooms.filter((r) => r.status === 'Terisi').length;
  const emptyCount = rooms.length - occupiedCount;

  const addedTenant = location.state?.addedTenant;
  const addedRoom = location.state?.addedRoom;
  const addedRoomCode = location.state?.addedRoomCode;

  const routeBanner = addedTenant
    ? `Penghuni baru ${addedTenant} (${addedRoom}) berhasil ditambahkan ke Daftar Penghuni.`
    : addedRoomCode
      ? `Kamar baru Kamar ${addedRoomCode} berhasil ditambahkan ke Daftar Kamar.`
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

  function refreshData() {
    setRooms(getRooms());
    setTenants(getTenants());
  }

  function handleDeleteRoom(room) {
    deleteRoom(room.id);
    refreshData();
    setSelection(null);
    setBannerClosed(false);
    setActionMessage(`Kamar ${room.id} berhasil dihapus dari Daftar Kamar.`);
  }

  function handleDeleteTenant(tenant) {
    deleteTenant(tenant.id);
    refreshData();
    setSelection(null);
    setBannerClosed(false);
    setActionMessage(`Penghuni ${tenant.name} berhasil dihapus dari Daftar Penghuni.`);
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
                className="quick-pill-btn"
                onClick={() => navigate('/owner/penghuni')}
              >
                Tambah Penghuni
              </button>
              <button
                type="button"
                className="quick-pill-btn"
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
            value="Rp 2.000.000"
            subtitle="3 orang belum bayar"
          />
          <SummaryCard
            title="Pendapatan"
            value="Rp 10.000.000"
            subtitle="+Rp. 2jt dari bulan lalu"
          />
          <SummaryCard
            title="Komplain"
            value="4 Orang"
            subtitle="4 Menunggu balasan"
          />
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
                    src={tenant.avatar}
                    alt={tenant.name}
                    className="tenant-avatar"
                  />
                  <hr className="tenant-divider" />
                  <div className="tenant-info">
                    <div className="tenant-name">{tenant.name}</div>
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
        onDeleteRoom={handleDeleteRoom}
        onDeleteTenant={handleDeleteTenant}
      />
    </div>
  );
}
