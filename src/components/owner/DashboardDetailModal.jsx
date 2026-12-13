import { useState } from 'react';
import { RiDeleteBinLine } from '@remixicon/react';
import Button from '../common/Button';

function formatRupiah(amount) {
  return `Rp ${new Intl.NumberFormat('id-ID').format(amount)}`;
}

export default function DashboardDetailModal({
  selection,
  onClose,
  onEditRoom,
  onEditTenant,
  onDeleteRoom,
  onDeleteTenant,
}) {
  const [confirming, setConfirming] = useState(false);

  if (!selection) return null;

  const isRoom = selection.type === 'room';
  const item = selection.data;

  function handleConfirmDelete() {
    if (isRoom) {
      onDeleteRoom(item);
    } else {
      onDeleteTenant(item);
    }
  }

  function handleEdit() {
    if (isRoom) {
      onEditRoom(item);
    } else {
      onEditTenant(item);
    }
  }

  return (
    <div
      className="finance-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dashboard-detail-title"
      onClick={onClose}
    >
      <div
        className="kost-card finance-modal"
        onClick={(e) => e.stopPropagation()}
      >
        {isRoom ? (
          <>
            <div className="finance-modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <span className="detail-room-badge">{item.id}</span>
                <div>
                  <h3 id="dashboard-detail-title" className="finance-modal-title">
                    Detail Kamar {item.id}
                  </h3>
                  <span
                    className={`status-pill ${
                      item.status === 'Terisi' ? 'green' : 'neutral'
                    }`}
                    style={{ marginTop: '0.25rem' }}
                  >
                    {item.status}
                  </span>
                </div>
              </div>
            </div>

            <div className="finance-modal-list">
              <div className="finance-modal-row">
                <span>Penghuni</span>
                <span>{item.tenant}</span>
              </div>
              <div className="finance-modal-row">
                <span>Kapasitas</span>
                <span>
                  {item.terisi ?? 0} / {item.kapasitas ?? 1} orang
                </span>
              </div>
              <div className="finance-modal-row">
                <span>Harga Sewa</span>
                <span>{formatRupiah(item.price || 0)} / bulan</span>
              </div>
              <div className="finance-modal-row">
                <span>Fasilitas</span>
                <span style={{ textAlign: 'right' }}>
                  {item.facilities || '-'}
                </span>
              </div>
              {item.note && (
                <div className="finance-modal-row">
                  <span>Catatan</span>
                  <span style={{ textAlign: 'right' }}>{item.note}</span>
                </div>
              )}
            </div>

            {item.status === 'Terisi' && (
              <div className="detail-warning-box">
                Kamar ini sedang ditempati oleh <strong>{item.tenant}</strong>. Jika dihapus, status kamar penghuni tersebut akan dilepas.
              </div>
            )}
          </>
        ) : (
          <>
            <div className="finance-modal-header">
              <div className="verification-user">
                <img
                  src={item.avatar}
                  alt={item.name}
                  className="verification-avatar"
                />
                <div>
                  <h3 id="dashboard-detail-title" className="finance-modal-title">
                    {item.name}
                  </h3>
                  <span
                    className={`status-pill ${
                      item.status === 'Lunas' ? 'green' : 'red'
                    }`}
                    style={{ marginTop: '0.25rem' }}
                  >
                    {item.status}
                  </span>
                </div>
              </div>
            </div>

            <div className="finance-modal-list">
              <div className="finance-modal-row">
                <span>Email</span>
                <span>{item.email || '-'}</span>
              </div>
              <div className="finance-modal-row">
                <span>No Kamar</span>
                <span>{item.room}</span>
              </div>
              <div className="finance-modal-row">
                <span>No WA</span>
                <span>{item.phone}</span>
              </div>
              <div className="finance-modal-row">
                <span>No KTP</span>
                <span>{item.ktp || '-'}</span>
              </div>
              <div className="finance-modal-row">
                <span>Durasi &amp; Sisa Sewa</span>
                <span>
                  {item.durasiSewa ?? item.rentInfo?.months ?? 1} bulan ({item.sisaHariSewa ?? item.rentInfo?.daysLeft ?? 0} hari tersisa)
                </span>
              </div>
              <div className="finance-modal-row">
                <span>Tanggal Jatuh Tempo</span>
                <span>Tanggal {item.tanggalJatuhTempo ?? item.rentInfo?.dueDay ?? 5} setiap bulan</span>
              </div>
            </div>
          </>
        )}

        {confirming ? (
          <div className="detail-confirm-box">
            <p className="detail-confirm-text">
              Yakin ingin menghapus{' '}
              <strong>{isRoom ? `Kamar ${item.id}` : item.name}</strong>? Data yang dihapus tidak dapat dikembalikan.
            </p>
            <div className="finance-modal-actions">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirming(false)}
              >
                Batal
              </Button>
              <button
                type="button"
                className="detail-delete-btn solid"
                onClick={handleConfirmDelete}
              >
                <RiDeleteBinLine size={15} />
                Ya, Hapus
              </button>
            </div>
          </div>
        ) : (
          <div className="detail-modal-footer">
            <div className="detail-modal-actions">
              <button
                type="button"
                className="detail-update-btn"
                onClick={handleEdit}
              >
                Update Data
              </button>
              <button
                type="button"
                className="detail-delete-btn"
                onClick={() => setConfirming(true)}
              >
                <RiDeleteBinLine size={15} />
                {isRoom ? 'Hapus Kamar' : 'Hapus Penghuni'}
              </button>
            </div>

            <Button variant="outline" size="sm" onClick={onClose}>
              Tutup
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
