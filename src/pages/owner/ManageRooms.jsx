import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { RiArrowLeftLine } from '@remixicon/react';
import Button from '../../components/common/Button';
import {
  addRoom,
  getFacilities,
  getRooms,
  normalizeRoomCode,
  updateRoom,
} from '../../services/tenantService';
import useKostkuData from '../../hooks/useKostkuData';

const FACILITY_PRESETS = [
  'AC, Kasur, Lemari, WiFi',
  'AC, Kamar Mandi Dalam, WiFi',
  'Kipas Angin, Kasur, Lemari, WiFi',
];

function formatRupiah(value) {
  const numeric = Number(value);
  if (!numeric || numeric <= 0) return 'Rp 0';
  return `Rp ${new Intl.NumberFormat('id-ID').format(numeric)}`;
}

export default function ManageRooms() {
  useKostkuData();
  const location = useLocation();
  const navigate = useNavigate();
  const editingRoom = location.state?.editRoom || null;
  const existingRooms = getRooms();
  const masterFacilities = getFacilities();
  const existingIds = new Set(
    existingRooms
      .filter((room) => String(room.dbId) !== String(editingRoom?.dbId))
      .map((room) => room.id)
  );

  const suggestedCodes = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
    .split('')
    .filter((letter) => !existingIds.has(letter))
    .slice(0, 3);

  const [roomNumber, setRoomNumber] = useState(
    editingRoom?.id || suggestedCodes[0] || ''
  );
  const [price, setPrice] = useState(
    String(editingRoom?.price ?? 1500000)
  );
  const [kapasitas, setKapasitas] = useState(
    String(editingRoom?.kapasitas ?? 1)
  );
  const [facilities, setFacilities] = useState(
    editingRoom?.facilities ?? FACILITY_PRESETS[0]
  );
  const [note, setNote] = useState(editingRoom?.note || '');
  const [error, setError] = useState('');

  const previewCode = normalizeRoomCode(roomNumber);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!previewCode) {
      setError('Kode atau nomor kamar wajib diisi.');
      return;
    }

    if (previewCode.length > 6) {
      setError('Kode kamar maksimal 6 karakter agar tampil rapi di kartu.');
      return;
    }

    if (existingIds.has(previewCode)) {
      setError(`Kamar ${previewCode} sudah terdaftar di Daftar Kamar.`);
      return;
    }

    const numericPrice = Number(price);
    if (!numericPrice || numericPrice <= 0) {
      setError('Harga sewa bulanan harus lebih dari Rp 0.');
      return;
    }

    if (!facilities.split(',').some((facility) => facility.trim())) {
      setError('Fasilitas kamar wajib diisi.');
      return;
    }

    try {
      if (editingRoom) {
        const updated = await updateRoom({
          roomId: editingRoom.dbId,
          roomNumber: previewCode,
          price: numericPrice,
          kapasitas: Math.max(1, Number(kapasitas) || 1),
          facilities,
          note,
        });
        navigate('/owner/dashboard', {
          state: { updatedRoomCode: updated?.id || previewCode },
        });
      } else {
        const created = await addRoom({
          roomNumber: previewCode,
          price: numericPrice,
          kapasitas: Math.max(1, Number(kapasitas) || 1),
          facilities,
          note,
        });
        navigate('/owner/dashboard', {
          state: { addedRoomCode: created.id },
        });
      }
    } catch (err) {
      setError(
        err.message ||
          `Gagal ${editingRoom ? 'memperbarui' : 'menambahkan'} kamar.`
      );
    }
  }

  return (
    <div>
      <div className="tenant-form-header">
        <h1 className="page-title">
          {editingRoom ? 'Update Data Kamar' : 'Tambah Kamar'}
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
            <div className="k-field">
              <label htmlFor="room-code">No / Kode Kamar</label>
              <input
                id="room-code"
                type="text"
                maxLength={6}
                className="k-input"
                placeholder="Contoh: F atau 101"
                value={roomNumber}
                onChange={(e) => setRoomNumber(e.target.value)}
              />
              {suggestedCodes.length > 0 && (
                <div className="room-quick-chips">
                  <span className="k-field-hint">Saran:</span>
                  {suggestedCodes.map((code) => (
                    <button
                      key={code}
                      type="button"
                      className={`room-chip-btn ${
                        previewCode === code ? 'active' : ''
                      }`}
                      onClick={() => setRoomNumber(code)}
                    >
                      Kamar {code}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="k-field">
              <label htmlFor="room-price">Harga Sewa / Bulan</label>
              <input
                id="room-price"
                type="text"
                inputMode="numeric"
                className="k-input"
                placeholder="Contoh: 1500000"
                value={price}
                onChange={(e) => setPrice(e.target.value.replace(/\D/g, ''))}
              />
              <span className="k-field-hint">{formatRupiah(price)} / bulan</span>
            </div>

            <div className="k-field">
              <label htmlFor="room-capacity">Kapasitas Maksimal (Orang)</label>
              <input
                id="room-capacity"
                type="number"
                min="1"
                max="4"
                className="k-input"
                value={kapasitas}
                onChange={(e) => setKapasitas(e.target.value)}
              />
              <span className="k-field-hint">
                Batas penghuni aktif per kamar (diperiksa otomatis oleh backend).
              </span>
            </div>

            <div className="k-field tenant-form-full">
              <label htmlFor="room-facilities">Fasilitas Kamar (dari Master Fasilitas Backend)</label>
              <input
                id="room-facilities"
                type="text"
                className="k-input"
                placeholder="Contoh: AC, Kasur, Lemari, WiFi"
                value={facilities}
                onChange={(e) => setFacilities(e.target.value)}
              />
              {masterFacilities.length > 0 && (
                <div className="room-quick-chips">
                  <span className="k-field-hint">Pilih dari DB (/api/fasilitas):</span>
                  {masterFacilities.map((f) => {
                    const list = facilities
                      .split(',')
                      .map((item) => item.trim())
                      .filter(Boolean);
                    const isSelected = list.some(
                      (item) => item.toLowerCase() === f.namaFasilitas.toLowerCase()
                    );
                    return (
                      <button
                        key={f.id}
                        type="button"
                        className={`room-chip-btn ${isSelected ? 'active' : ''}`}
                        onClick={() => {
                          const next = isSelected
                            ? list.filter(
                                (item) => item.toLowerCase() !== f.namaFasilitas.toLowerCase()
                              )
                            : [...list, f.namaFasilitas];
                          setFacilities(next.join(', '));
                        }}
                      >
                        {isSelected ? '✓ ' : '+ '}
                        {f.namaFasilitas}
                      </button>
                    );
                  })}
                </div>
              )}
              <div className="room-quick-chips">
                <span className="k-field-hint">Paket cepat:</span>
                {FACILITY_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    className={`room-chip-btn ${
                      facilities === preset ? 'active' : ''
                    }`}
                    onClick={() => setFacilities(preset)}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="k-field tenant-form-full">
              <label htmlFor="room-note">Catatan (Opsional)</label>
              <input
                id="room-note"
                type="text"
                className="k-input"
                placeholder="Contoh: Lantai 2 dekat tangga"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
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
              {editingRoom ? 'Simpan Perubahan' : 'Simpan Kamar'}
            </Button>
          </div>
        </form>

        <aside className="kost-card tenant-preview-panel" aria-label="Preview Kartu Kamar">
          <div className="tenant-preview-label">Preview Kartu Kamar</div>
          <div className="tenant-preview-card-wrap">
            <div className="kost-card room-card">
              <div className="room-letter">{previewCode || '?'}</div>
              <span className="status-pill neutral">Kosong</span>
              <div className="room-tenant-name empty">Tersedia</div>
              {Number(price) > 0 && (
                <div className="room-price-meta">{formatRupiah(price)}/bln</div>
              )}
            </div>
          </div>
          <span className="k-field-hint" style={{ textAlign: 'center' }}>
            Kartu ini akan langsung tampil di Daftar Kamar pada halaman Dashboard.
          </span>
        </aside>
      </div>
    </div>
  );
}
