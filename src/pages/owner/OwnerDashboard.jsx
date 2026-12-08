import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { RiArrowLeftSLine, RiArrowRightSLine } from '@remixicon/react';
import SummaryCard from '../../components/owner/SummaryCard';
import DashboardDetailModal from '../../components/owner/DashboardDetailModal';
import Button from '../../components/common/Button';
import {
  deleteRoom,
  deleteTenant,
  getRooms,
  getTenants,
} from '../../services/tenantService';
import { getComplaints, addComplaint, deleteComplaint, resolveComplaint } from '../../services/complaintService';
import { getMonthlyFinancialSummary, getOverdueBillSummary } from '../../services/financeService';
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
  const [complaintsOpen, setComplaintsOpen] = useState(false);
  const [complaintDescription, setComplaintDescription] = useState('');
  const [complaintTenantId, setComplaintTenantId] = useState('');
  const [complaintError, setComplaintError] = useState('');

  const rooms = getRooms();
  const tenants = getTenants();
  const complaints = getComplaints();
  const openComplaints = complaints.filter((complaint) => complaint.status === 'Menunggu');
  const monthlyFinance = getMonthlyFinancialSummary(now);
  const overdueSummary = getOverdueBillSummary(now);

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

  function handleDeleteRoom(room) {
    deleteRoom(room.id);
    setSelection(null);
    setBannerClosed(false);
    setActionMessage(`Kamar ${room.id} berhasil dihapus dari Daftar Kamar.`);
  }

  function handleDeleteTenant(tenant) {
    deleteTenant(tenant.id);
    setSelection(null);
    setBannerClosed(false);
    setActionMessage(`Penghuni ${tenant.name} berhasil dihapus dari Daftar Penghuni.`);
  }

  function handleAddComplaint(event) {
    event.preventDefault();
    setComplaintError('');
    try {
      addComplaint({
        tenantId: complaintTenantId,
        description: complaintDescription,
      });
      setComplaintDescription('');
      setComplaintTenantId('');
    } catch (error) {
      setComplaintError(error.message || 'Gagal menyimpan komplain.');
    }
  }

  function getComplaintTenantName(tenantId) {
    return tenants.find((tenant) => tenant.id === tenantId)?.name || 'Penghuni dihapus';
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
            value={`${openComplaints.length} Komplain`}
            subtitle={`${complaints.length - openComplaints.length} selesai`}
            onDetailClick={() => setComplaintsOpen(true)}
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

      {complaintsOpen && (
        <div
          className="finance-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="complaints-title"
          onClick={() => setComplaintsOpen(false)}
        >
          <div
            className="kost-card finance-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="finance-modal-header">
              <h3 id="complaints-title" className="finance-modal-title">Kelola Komplain</h3>
            </div>

            <form className="finance-modal-list" onSubmit={handleAddComplaint}>
              <label className="k-field">
                <span>Penghuni</span>
                <select
                  className="k-input"
                  value={complaintTenantId}
                  onChange={(event) => setComplaintTenantId(event.target.value)}
                  required
                >
                  <option value="">Pilih penghuni</option>
                  {tenants.map((tenant) => (
                    <option key={tenant.id} value={tenant.id}>{tenant.name}</option>
                  ))}
                </select>
              </label>
              <label className="k-field">
                <span>Isi komplain</span>
                <textarea
                  className="reject-textarea"
                  value={complaintDescription}
                  onChange={(event) => setComplaintDescription(event.target.value)}
                  placeholder="Tulis komplain penghuni"
                  required
                />
              </label>
              {complaintError && <div className="tenant-form-error" role="alert">{complaintError}</div>}
              <Button type="submit" variant="primary" size="sm" disabled={tenants.length === 0}>
                Tambah Komplain
              </Button>
            </form>

            <div className="finance-modal-list">
              {complaints.length === 0 ? (
                <p className="verification-user-meta">Belum ada komplain.</p>
              ) : (
                complaints.map((complaint) => (
                  <div className="finance-modal-row" key={complaint.id}>
                    <div>
                      <strong>{getComplaintTenantName(complaint.tenantId)}</strong>
                      <div>{complaint.description}</div>
                      <span className="verification-user-meta">{complaint.status}</span>
                    </div>
                    <div className="finance-modal-actions">
                      {complaint.status === 'Menunggu' && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => resolveComplaint(complaint.id)}
                        >
                          Selesaikan
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => deleteComplaint(complaint.id)}
                      >
                        Hapus
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="finance-modal-actions">
              <Button variant="outline" size="sm" onClick={() => setComplaintsOpen(false)}>
                Tutup
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
