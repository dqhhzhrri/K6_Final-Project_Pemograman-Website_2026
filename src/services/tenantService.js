import { apiDelete, apiGet, apiPost } from './apiClient';
import { emitDataChange } from './dataChangeService';

export const DEFAULT_AVATAR =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 80'%3E%3Crect width='80' height='80' fill='%23EAECEF'/%3E%3Ccircle cx='40' cy='31' r='14' fill='%239CA3AF'/%3E%3Cpath d='M16 70c2-14 12-22 24-22s22 8 24 22' fill='%239CA3AF'/%3E%3C/svg%3E";

export function normalizeRoomCode(roomInput) {
  return String(roomInput || '')
    .trim()
    .replace(/^kamar\s+/i, '')
    .toUpperCase();
}

function formatRoom(room) {
  const occupant = room.penghuni
    ? {
        id: String(room.penghuni.id),
        name: room.penghuni.nama,
        phone: room.penghuni.noHp || '',
        ktp: room.penghuni.noKtp || '',
        avatar: room.penghuni.avatarUrl || DEFAULT_AVATAR,
        roomCode: room.nomorKamar,
        status: room.statusPembayaran || 'Belum Lunas',
      }
    : null;

  return {
    id: room.nomorKamar || String(room.id),
    bookingId: room.id,
    price: room.hargaDasar,
    facilities: (room.fasilitas || []).map((item) => item.namaFasilitas).join(', '),
    note: room.catatan || '',
    status: room.statusKamar || (occupant ? 'Terisi' : 'Kosong'),
    tenant: occupant ? occupant.name : 'Tersedia',
    penghuni: occupant,
  };
}

function formatTenant(user) {
  const room = user.kamar?.nomorKamar || '';
  return {
    id: String(user.id),
    name: user.nama,
    room: room ? `Kamar ${room}` : 'Belum ditentukan',
    roomCode: room,
    phone: user.noHp || '',
    ktp: user.noKtp || '',
    status: user.statusPembayaran || 'Belum Lunas',
    avatar: user.avatarUrl || DEFAULT_AVATAR,
  };
}

export async function getTenants() {
  const data = await apiGet('/api/penghuni', { admin: true, params: { limit: 100 } });
  return (data || []).map(formatTenant);
}

export async function getRooms() {
  const data = await apiGet('/api/kamar', { admin: false, params: { limit: 100 } });
  return (data || []).map(formatRoom);
}

export async function addRoom({ roomNumber, price, facilities = '', note = '' }) {
  const payload = {
    nomorKamar: normalizeRoomCode(roomNumber),
    hargaDasar: Number(price),
    fasilitasIds: String(facilities || '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean),
    catatan: note.trim(),
  };

  const created = await apiPost('/api/kamar', payload, { admin: true });
  emitDataChange();
  return formatRoom(created);
}

export async function addTenant({ name, roomNumber, phone, ktp, avatar }) {
  const payload = {
    nama: name.trim(),
    nomorKamar: normalizeRoomCode(roomNumber),
    noHp: phone.trim(),
    noKtp: ktp.trim(),
    avatarUrl: avatar,
  };

  const created = await apiPost('/api/penghuni', payload, { admin: true });
  emitDataChange();
  return formatTenant(created);
}

export async function deleteTenant(tenantId) {
  const result = await apiDelete(`/api/penghuni/${tenantId}`, { admin: true });
  emitDataChange();
  return result;
}

export async function deleteRoom(roomId) {
  const result = await apiDelete(`/api/kamar/${roomId}`, { admin: true });
  emitDataChange();
  return result;
}

export function readAvatarFile(file) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('Pilih file foto wajah terlebih dahulu.'));
      return;
    }
    if (!file.type.startsWith('image/')) {
      reject(new Error('File harus berupa gambar (JPG, PNG, atau WEBP).'));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      reject(new Error('Ukuran foto maksimal 5 MB.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file foto.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(reader.result);
      img.onload = () => {
        const maxSide = 320;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
