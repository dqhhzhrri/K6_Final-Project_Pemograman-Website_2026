import { useRef, useState } from 'react';
import { RiCameraLine, RiDeleteBinLine } from '@remixicon/react';
import Avatar from '../../components/common/Avatar';
import Button from '../../components/common/Button';
import useProfilePhoto from '../../hooks/useProfilePhoto';
import { getRentInfo, getSession } from '../../services/authService';
import { removeProfilePhoto, uploadProfilePhoto } from '../../services/profileService';
import { MAX_FILE_MB, makeAvatar, validateImage } from '../../services/uploadService';
import { formatDate } from '../../utils/format';

export default function Profile() {
  const user = getSession();
  const photo = useProfilePhoto(user.id, user.avatarUrl);
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const rent = user.rentStart ? getRentInfo(user) : null;

  async function handlePick(e) {
    const file = e.target.files[0];
    e.target.value = ''; // supaya file yang sama bisa dipilih lagi
    if (!file) return;

    const problem = validateImage(file);
    if (problem) {
      setError(problem);
      setMessage('');
      return;
    }

    setBusy(true);
    setError('');
    try {
      const dataUrl = await makeAvatar(file);
      await uploadProfilePhoto(dataUrl);
      setMessage('Foto profil berhasil diperbarui.');
    } catch (uploadError) {
      setError(uploadError.message || 'Gagal memperbarui foto profil.');
      setMessage('');
    } finally {
      setBusy(false);
    }
  }

  async function handleRemove() {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await removeProfilePhoto(user.id);
      setMessage('Foto profil dihapus.');
    } catch (removeError) {
      setError(removeError.message || 'Gagal menghapus foto profil.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="profile-wrap">
      <div className="tenant-greeting">
        <h1>Profil</h1>
        <p>Informasi akun dan kamar kosmu.</p>
      </div>

      <section className="t-card profile-card">
        <div className="profile-head">
          <Avatar name={user.name} photo={photo} size={96} />
          <div className="profile-id">
            <h2>{user.name}</h2>
            <p>{user.room ? `Kamar ${user.room}` : 'Penghuni'}</p>
          </div>
        </div>

        <div className="profile-actions">
          <Button variant="outline" size="sm" disabled={busy} onClick={() => inputRef.current.click()}>
            <RiCameraLine size={16} /> {photo ? 'Ganti foto' : 'Unggah foto'}
          </Button>
          {photo && (
            <Button variant="outline" size="sm" disabled={busy} onClick={handleRemove}>
              <RiDeleteBinLine size={16} /> Hapus
            </Button>
          )}
          <input
            ref={inputRef}
            className="sr-only"
            type="file"
            accept="image/*"
            onChange={handlePick}
            aria-label="Pilih foto profil"
          />
        </div>
        <p className="pay-hint">Format gambar, maksimal {MAX_FILE_MB} MB. Foto dipotong persegi.</p>

        {error && <div className="form-error" role="alert">{error}</div>}
        {message && <div className="form-success" role="status">{message}</div>}
      </section>

      <section className="t-card">
        <h3 className="profile-section-title">Data diri</h3>
        <div className="info-row">
          <span>Nama panggilan</span>
          <span>{user.name}</span>
        </div>
        <div className="info-row">
          <span>Email</span>
          <span>{user.email ?? '-'}</span>
        </div>
        <div className="info-row">
          <span>Nomor HP</span>
          <span>{user.phone ?? '-'}</span>
        </div>
      </section>

      {rent && (
        <section className="t-card">
          <h3 className="profile-section-title">Masa sewa</h3>
          <div className="info-row">
            <span>Kamar</span>
            <span>{user.room}</span>
          </div>
          <div className="info-row">
            <span>Durasi sewa</span>
            <span>{rent.months} bulan</span>
          </div>
          <div className="info-row">
            <span>Periode</span>
            <span>{formatDate(rent.start)} – {formatDate(rent.end)}</span>
          </div>
          <div className="info-row">
            <span>Sisa masa sewa</span>
            <span>{rent.daysLeft > 0 ? `${rent.daysLeft} hari lagi` : 'Masa sewa selesai'}</span>
          </div>
        </section>
      )}

      <p className="pay-hint">Untuk mengubah data diri atau masa sewa, hubungi pemilik kos.</p>
    </div>
  );
}