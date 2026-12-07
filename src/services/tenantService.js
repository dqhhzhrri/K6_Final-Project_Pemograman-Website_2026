const TENANTS_KEY = 'kostku_tenants';

const DEFAULT_AVATAR =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 80'%3E%3Crect width='80' height='80' fill='%23EAECEF'/%3E%3Ccircle cx='40' cy='31' r='14' fill='%239CA3AF'/%3E%3Cpath d='M16 70c2-14 12-22 24-22s22 8 24 22' fill='%239CA3AF'/%3E%3C/svg%3E";

export const SEED_ROOMS = [
  { id: 'A' },
  { id: 'B' },
  { id: 'C' },
  { id: 'D' },
  { id: 'E' },
];

export const SEED_TENANTS = [
  {
    id: 'tenant-1',
    name: 'Einstein',
    room: 'Kamar A',
    roomCode: 'A',
    phone: '02134232121',
    ktp: '3171010101900001',
    status: 'Lunas',
    avatar:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/Einstein_1921_by_F_Schmutzer_-_restoration.jpg/220px-Einstein_1921_by_F_Schmutzer_-_restoration.jpg',
  },
  {
    id: 'tenant-2',
    name: 'Steven',
    room: 'Kamar B',
    roomCode: 'B',
    phone: '0812343214',
    ktp: '3171020202910002',
    status: 'Belum Lunas',
    avatar:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ed/Steven_Weinberg_2010.jpg/220px-Steven_Weinberg_2010.jpg',
  },
  {
    id: 'tenant-3',
    name: 'Nikola',
    room: 'Kamar E',
    roomCode: 'E',
    phone: '0832421432',
    ktp: '3171050505920003',
    status: 'Lunas',
    avatar:
      'https://upload.wikimedia.org/wikipedia/commons/thumb/7/79/Tesla_circa_1890.jpeg/220px-Tesla_circa_1890.jpeg',
  },
];

function readTenants() {
  try {
    const raw = JSON.parse(localStorage.getItem(TENANTS_KEY));
    if (Array.isArray(raw) && raw.length > 0) return raw;
  } catch {
    /* data rusak: pakai seed */
  }
  localStorage.setItem(TENANTS_KEY, JSON.stringify(SEED_TENANTS));
  return SEED_TENANTS;
}

function writeTenants(tenants) {
  localStorage.setItem(TENANTS_KEY, JSON.stringify(tenants));
}

export function normalizeRoomCode(roomInput) {
  return String(roomInput || '')
    .trim()
    .replace(/^kamar\s+/i, '')
    .toUpperCase();
}

export function getTenants() {
  return readTenants();
}

export function getRooms() {
  const tenants = readTenants();
  const baseIds = SEED_ROOMS.map((r) => r.id);
  const extraIds = tenants
    .map((t) => normalizeRoomCode(t.roomCode || t.room))
    .filter((code) => code && !baseIds.includes(code));

  const allRoomIds = [...baseIds, ...new Set(extraIds)];

  return allRoomIds.map((id) => {
    const occupant = tenants.find(
      (t) => normalizeRoomCode(t.roomCode || t.room) === id
    );
    return {
      id,
      status: occupant ? 'Terisi' : 'Kosong',
      tenant: occupant ? occupant.name : 'Tersedia',
    };
  });
}

export function addTenant({ name, roomNumber, phone, ktp, avatar }) {
  const tenants = readTenants();
  const roomCode = normalizeRoomCode(roomNumber);
  const newTenant = {
    id: `tenant-${Date.now()}`,
    name: name.trim(),
    room: `Kamar ${roomCode}`,
    roomCode,
    phone: phone.trim(),
    ktp: ktp.trim(),
    status: 'Belum Lunas',
    avatar: avatar || DEFAULT_AVATAR,
  };

  const next = [...tenants, newTenant];
  writeTenants(next);
  return newTenant;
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

export { DEFAULT_AVATAR };
