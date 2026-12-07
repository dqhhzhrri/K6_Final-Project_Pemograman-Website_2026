import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import SummaryCard from '../../components/owner/SummaryCard';
import { getRooms, getTenants } from '../../services/tenantService';

export default function OwnerDashboard() {
  const navigate = useNavigate();
  const location = useLocation();
  const [bannerClosed, setBannerClosed] = useState(false);

  const rooms = getRooms();
  const tenants = getTenants();
  const occupiedCount = rooms.filter((r) => r.status === 'Terisi').length;
  const emptyCount = rooms.length - occupiedCount;

  const addedTenant = location.state?.addedTenant;
  const addedRoom = location.state?.addedRoom;
  const showBanner = Boolean(addedTenant && !bannerClosed);

  return (
    <div>
      {showBanner && (
        <div className="dashboard-success-banner" role="status">
          <span>
            Penghuni baru <strong>{addedTenant}</strong> ({addedRoom}) berhasil ditambahkan ke Daftar Penghuni.
          </span>
          <button
            type="button"
            className="dashboard-banner-close"
            aria-label="Tutup notifikasi"
            onClick={() => setBannerClosed(true)}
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
              <div>Selasa, 01 Desember 2026</div>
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

      {/* Bagian Tengah: Daftar Kamar */}
      <section>
        <h2 className="section-heading">Daftar Kamar</h2>
        <div className="rooms-grid">
          {rooms.map((room) => {
            const isOccupied = room.status === 'Terisi';
            return (
              <div key={room.id} className="kost-card room-card">
                <div className="room-letter">{room.id}</div>
                <span className={`status-pill ${isOccupied ? 'green' : 'neutral'}`}>
                  {room.status}
                </span>
                <div className={`room-tenant-name ${isOccupied ? '' : 'empty'}`}>
                  {room.tenant}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bagian Bawah: Daftar Penghuni */}
      <section>
        <h2 className="section-heading">Daftar Penghuni</h2>
        <div className="tenants-grid">
          {tenants.map((tenant) => {
            const isPaid = tenant.status === 'Lunas';
            return (
              <div key={tenant.id} className="kost-card tenant-card">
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
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
