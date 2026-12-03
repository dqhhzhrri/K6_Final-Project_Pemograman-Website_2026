import { useNavigate } from 'react-router-dom';
import SummaryCard from '../../components/owner/SummaryCard';

const ROOMS_DATA = [
  { id: 'A', status: 'Terisi', tenant: 'Einstein' },
  { id: 'B', status: 'Terisi', tenant: 'Steven' },
  { id: 'C', status: 'Kosong', tenant: 'Tersedia' },
  { id: 'D', status: 'Kosong', tenant: 'Tersedia' },
  { id: 'E', status: 'Terisi', tenant: 'Nikola' },
];

const TENANTS_DATA = [
  {
    id: 1,
    name: 'Einstein',
    room: 'Kamar A',
    phone: '02134232121',
    status: 'Lunas',
    avatar: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/Einstein_1921_by_F_Schmutzer_-_restoration.jpg/220px-Einstein_1921_by_F_Schmutzer_-_restoration.jpg',
  },
  {
    id: 2,
    name: 'Steven',
    room: 'Kamar B',
    phone: '0812343214',
    status: 'Belum Lunas',
    avatar: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ed/Steven_Weinberg_2010.jpg/220px-Steven_Weinberg_2010.jpg',
  },
  {
    id: 3,
    name: 'Nikola',
    room: 'Kamar E',
    phone: '0832421432',
    status: 'Lunas',
    avatar: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/79/Tesla_circa_1890.jpeg/220px-Tesla_circa_1890.jpeg',
  },
];

export default function OwnerDashboard() {
  const navigate = useNavigate();

  return (
    <div>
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
            value="18/20"
            subtitle="2 kamar kosong"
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
          {ROOMS_DATA.map((room) => {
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
          {TENANTS_DATA.map((tenant) => {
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