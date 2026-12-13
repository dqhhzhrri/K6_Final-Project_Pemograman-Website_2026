import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { RiArrowLeftLine, RiUpload2Line } from '@remixicon/react';
import Button from '../../components/common/Button';
import {
  DEFAULT_AVATAR,
  addTenant,
  getRooms,
  normalizeRoomCode,
  readAvatarFile,
  updateTenant,
} from '../../services/tenantService';
import { syncDataForRole } from '../../services/syncService';
import useKostkuData from '../../hooks/useKostkuData';

export default function ManageTenants() {
  useKostkuData();
  const location = useLocation();
  const navigate = useNavigate();
  const editingTenant = location.state?.editTenant || null;
  const rooms = getRooms();
  const emptyRooms = rooms.filter((r) => r.status === 'Kosong');
  const availableRooms = rooms.filter(
    (room) =>
      room.status === 'Kosong' ||
      String(room.dbId) === String(editingTenant?.roomId)
  );

  const [name, setName] = useState(editingTenant?.name || '');
  const [roomNumber, setRoomNumber] = useState(
    editingTenant
      ? String(editingTenant.roomId || '')
      : emptyRooms[0]?.id || ''
  );
  const [phone, setPhone] = useState(editingTenant?.phone || '');
  const [ktp, setKtp] = useState(editingTenant?.ktp || '');
  const [avatar, setAvatar] = useState(editingTenant?.avatar || '');
  const [avatarFile, setAvatarFile] = useState(null);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');

  const previewRoomCode = editingTenant
    ? rooms.find((room) => String(room.dbId) === roomNumber)?.id || ''
    : normalizeRoomCode(roomNumber);

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const dataUrl = await readAvatarFile(file);
      setAvatar(dataUrl);
      setAvatarFile(file);
      setFileName(file.name);
    } catch (err) {
      setError(err.message || 'Gagal memproses foto wajah.');
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Nama lengkap wajib diisi.');
      return;
    }

    const normalizedRoom = normalizeRoomCode(roomNumber);
    if (!editingTenant && !normalizedRoom) {
      setError('Nomor kamar wajib diisi.');
      return;
    }

    if (!editingTenant) {
      const occupied = rooms.find(
        (r) => r.id === normalizedRoom && r.status === 'Terisi'
      );
      if (occupied) {
        setError(`Kamar ${occupied.id} sudah terisi oleh ${occupied.tenant}.`);
        return;
      }
    }

    const digitsPhone = phone.replace(/\D/g, '');
    if (digitsPhone.length < 9 || digitsPhone.length > 15) {
      setError('Nomor WA tidak valid (minimal 9 digit angka).');
      return;
    }

    const digitsKtp = ktp.replace(/\D/g, '');
    if ((!editingTenant || digitsKtp) && digitsKtp.length !== 16) {
      setError('Nomor KTP harus terdiri dari 16 digit angka.');
      return;
    }

    let created;
    try {
      if (editingTenant) {
        created = await updateTenant({
          tenantId: editingTenant.id,
          name,
          roomId: roomNumber || null,
          phone,
          ktp: digitsKtp,
          avatarFile,
        });
      } else {
        created = await addTenant({
          name,
          roomNumber: normalizedRoom,
          phone,
          ktp: digitsKtp,
          avatarFile,
        });
      }
      await syncDataForRole('owner').catch(() => {});
    } catch (submitError) {
      setError(
        submitError.message ||
          `Gagal ${editingTenant ? 'memperbarui' : 'menambahkan'} penghuni.`
      );
      return;
    }

    navigate('/owner/dashboard', {
      state: editingTenant
        ? { updatedTenant: created?.name || name.trim() }
        : { addedTenant: created.name, addedRoom: created.room },
    });
  }

  return (
    <div>
      <div className="tenant-form-header">
        <h1 className="page-title">
          {editingTenant ? 'Update Data Penghuni' : 'Tambah Penghuni'}
        </h1>
        <Button
          variant="outline"
          size="sm"
          onClick={() => navigate('/owner/dashboard')}
        >
          <RiArrowLeftLine size={16} />
          Kembali ke Dashboard
        </Button>
      </div>

      <div className="tenant-form-layout">
        <form className="kost-card tenant-form-card" onSubmit={handleSubmit} noValidate>
          <div className="tenant-form-grid">
            <div className="k-field tenant-form-full">
              <label htmlFor="tenant-name">Nama Lengkap</label>
              <input
                id="tenant-name"
                type="text"
                className="k-input"
                placeholder="Contoh: Budi Santoso"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="k-field">
              <label htmlFor="tenant-room">No Kamar</label>
              {editingTenant ? (
                <select
                  id="tenant-room"
                  className="k-input"
                  value={roomNumber}
                  onChange={(e) => setRoomNumber(e.target.value)}
                >
                  <option value="">Belum ditentukan</option>
                  {availableRooms.map((room) => (
                    <option key={room.dbId} value={room.dbId}>
                      Kamar {room.id}
                    </option>
                  ))}
                </select>
              ) : (
                <>
                  <input
                    id="tenant-room"
                    type="text"
                    className="k-input"
                    placeholder="Contoh: C atau F"
                    value={roomNumber}
                    onChange={(e) => setRoomNumber(e.target.value)}
                  />
                  {emptyRooms.length > 0 && (
                    <div className="room-quick-chips">
                      <span className="k-field-hint">Kosong:</span>
                      {emptyRooms.map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          className={`room-chip-btn ${
                            previewRoomCode === r.id ? 'active' : ''
                          }`}
                          onClick={() => setRoomNumber(r.id)}
                        >
                          Kamar {r.id}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="k-field">
              <label htmlFor="tenant-phone">No WA</label>
              <input
                id="tenant-phone"
                type="tel"
                className="k-input"
                placeholder="Contoh: 081234567890"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <div className="k-field tenant-form-full">
              <label htmlFor="tenant-ktp">No KTP</label>
              <input
                id="tenant-ktp"
                type="text"
                inputMode="numeric"
                maxLength={16}
                className="k-input"
                placeholder="16 digit NIK sesuai KTP"
                value={ktp}
                onChange={(e) => setKtp(e.target.value.replace(/\D/g, ''))}
              />
              <span className="k-field-hint">{ktp.length}/16 digit</span>
            </div>

            <div className="k-field tenant-form-full">
              <label htmlFor="tenant-avatar">Foto Wajah</label>
              <div className="photo-upload-box">
                <img
                  src={avatar || DEFAULT_AVATAR}
                  alt="Preview wajah penghuni"
                  className="photo-upload-preview"
                />
                <div className="photo-upload-info">
                  <div className="photo-upload-actions">
                    <label htmlFor="tenant-avatar" className="quick-pill-btn">
                      <RiUpload2Line size={15} />
                      {avatarFile || avatar ? 'Ganti Foto' : 'Pilih Foto Wajah'}
                    </label>
                    {!editingTenant && avatar && (
                      <button
                        type="button"
                        className="summary-detail-btn"
                        style={{ marginTop: 0 }}
                        onClick={() => {
                          setAvatar('');
                          setAvatarFile(null);
                          setFileName('');
                        }}
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                  <input
                    id="tenant-avatar"
                    type="file"
                    accept="image/*"
                    className="photo-file-input"
                    onChange={handleFileChange}
                  />
                  <span className="k-field-hint">
                    {fileName || 'Format JPG, PNG, atau WEBP (maks. 2 MB)'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {error && (
            <div className="tenant-form-error" role="alert">
              {error}
            </div>
          )}

          <div className="tenant-form-actions">
            <Button
              variant="outline"
              onClick={() => navigate('/owner/dashboard')}
            >
              Batal
            </Button>
            <Button type="submit" variant="primary">
              {editingTenant ? 'Simpan Perubahan' : 'Simpan Penghuni'}
            </Button>
          </div>
        </form>

        <aside className="kost-card tenant-preview-panel" aria-label="Preview Kartu Penghuni">
          <div className="tenant-preview-label">Preview Kartu Penghuni</div>
          <div className="tenant-preview-card-wrap">
            <div className="kost-card tenant-card">
              <img
                src={avatar || DEFAULT_AVATAR}
                alt={name || 'Penghuni Baru'}
                className="tenant-avatar"
              />
              <hr className="tenant-divider" />
              <div className="tenant-info">
                <div className="tenant-name">{name.trim() || 'Nama Penghuni'}</div>
                <div className="tenant-meta">
                  {previewRoomCode ? `Kamar ${previewRoomCode}` : 'Kamar -'}
                </div>
                <div className="tenant-meta">{phone.trim() || '08xxxxxxxxxx'}</div>
                {ktp && <div className="tenant-meta">KTP: {ktp}</div>}
              </div>
              <div className="tenant-footer">
                <span className="status-pill red">Belum Lunas</span>
              </div>
            </div>
          </div>
          <span className="k-field-hint" style={{ textAlign: 'center' }}>
            Kartu ini akan langsung tampil di Daftar Penghuni pada halaman Dashboard.
          </span>
        </aside>
      </div>
    </div>
  );
}
