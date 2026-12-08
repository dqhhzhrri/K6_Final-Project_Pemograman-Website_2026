import { deleteComplaintsForTenant } from './complaintService.js';
import {
  BILL_STATUS,
  createBillForTenant,
  deleteBillsForTenant,
  getBillForTenant,
} from './paymentService.js';
import { emitDataChange } from './dataChangeService.js';

const TENANTS_KEY = 'kostku_tenants';
const ROOMS_KEY = 'kostku_rooms';

const DEFAULT_AVATAR =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 80'%3E%3Crect width='80' height='80' fill='%23EAECEF'/%3E%3Ccircle cx='40' cy='31' r='14' fill='%239CA3AF'/%3E%3Cpath d='M16 70c2-14 12-22 24-22s22 8 24 22' fill='%239CA3AF'/%3E%3C/svg%3E";

const MARIE_AVATAR =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 80'%3E%3Crect width='80' height='80' fill='%23E6F0EA'/%3E%3Ccircle cx='40' cy='31' r='14' fill='%231E4620' opacity='0.75'/%3E%3Cpath d='M16 70c2-14 12-22 24-22s22 8 24 22' fill='%231E4620' opacity='0.75'/%3E%3C/svg%3E";

const GALILEO_AVATAR =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 80'%3E%3Crect width='80' height='80' fill='%23EBF1F6'/%3E%3Ccircle cx='40' cy='31' r='14' fill='%23162B4D' opacity='0.75'/%3E%3Cpath d='M16 70c2-14 12-22 24-22s22 8 24 22' fill='%23162B4D' opacity='0.75'/%3E%3C/svg%3E";

export const SEED_ROOMS = [
  { id: 'A', price: 1500000, facilities: 'AC, Kasur, Lemari, WiFi', note: 'Lantai 1 dekat teras' },
  { id: 'B', price: 1500000, facilities: 'AC, Kasur, Lemari, WiFi', note: 'Lantai 1 jendela taman' },
  { id: 'C', price: 1200000, facilities: 'Kipas Angin, Kasur, Lemari, WiFi', note: 'Lantai 1 dekat dapur' },
  { id: 'D', price: 1200000, facilities: 'Kipas Angin, Kasur, Lemari, WiFi', note: 'Lantai 2 dekat tangga' },
  { id: 'E', price: 1500000, facilities: 'AC, Kasur, Lemari, WiFi', note: 'Lantai 2 kamar sudut' },
  { id: 'F', price: 1500000, facilities: 'AC, Kamar Mandi Dalam, WiFi', note: 'Lantai 2 menghadap jalan' },
  { id: 'G', price: 1200000, facilities: 'Kipas Angin, Kasur, Lemari, WiFi', note: 'Lantai 2 dekat jemuran' },
];

export const SEED_TENANTS = [
  {
    id: 'tenant-1',
    name: 'Einstein',
    room: 'Kamar A',
    roomCode: 'A',
    phone: '02134232121',
    ktp: '3171010101900001',
    status: 'Menunggu Verifikasi',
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
    status: 'Menunggu Verifikasi',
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
  {
    id: 'tenant-4',
    name: 'Marie',
    room: 'Kamar C',
    roomCode: 'C',
    phone: '081298765432',
    ktp: '3171030303930004',
    status: 'Belum Lunas',
    avatar: MARIE_AVATAR,
  },
  {
    id: 'tenant-5',
    name: 'Galileo',
    room: 'Kamar D',
    roomCode: 'D',
    phone: '085612349876',
    ktp: '3171040404940005',
    status: 'Belum Lunas',
    avatar: GALILEO_AVATAR,
  },
];

function readTenants() {
  try {
    const raw = JSON.parse(localStorage.getItem(TENANTS_KEY));
    if (Array.isArray(raw)) return raw;
  } catch {
    /* data rusak: pakai seed */
  }
  localStorage.setItem(TENANTS_KEY, JSON.stringify(SEED_TENANTS));
  return SEED_TENANTS;
}

function writeTenants(tenants) {
  localStorage.setItem(TENANTS_KEY, JSON.stringify(tenants));
}

function readStoredRooms() {
  try {
    const raw = JSON.parse(localStorage.getItem(ROOMS_KEY));
    if (Array.isArray(raw)) return raw;
  } catch {
    /* data rusak: pakai seed */
  }
  localStorage.setItem(ROOMS_KEY, JSON.stringify(SEED_ROOMS));
  return SEED_ROOMS;
}

function writeStoredRooms(rooms) {
  localStorage.setItem(ROOMS_KEY, JSON.stringify(rooms));
}

export function normalizeRoomCode(roomInput) {
  return String(roomInput || '')
    .trim()
    .replace(/^kamar\s+/i, '')
    .toUpperCase();
}

export function getTenants() {
  return readTenants().map((tenant) => {
    const bill = getBillForTenant(tenant.id);
    if (!bill) return tenant;
    const status =
      bill.status === BILL_STATUS.PAID
        ? 'Lunas'
        : bill.status === BILL_STATUS.PENDING
          ? 'Menunggu Verifikasi'
          : 'Belum Lunas';
    return { ...tenant, status };
  });
}

export function getRooms() {
  const tenants = readTenants();
  const storedRooms = readStoredRooms();
  const knownIds = new Set(storedRooms.map((r) => normalizeRoomCode(r.id)));

  const extraRooms = [];
  tenants.forEach((t) => {
    const code = normalizeRoomCode(t.roomCode || t.room);
    if (code && !knownIds.has(code)) {
      knownIds.add(code);
      extraRooms.push({ id: code, price: 1500000, facilities: '' });
    }
  });

  const combined = [...storedRooms, ...extraRooms];

  return combined.map((room) => {
    const id = normalizeRoomCode(room.id);
    const occupant = tenants.find(
      (t) => normalizeRoomCode(t.roomCode || t.room) === id
    );
    return {
      id,
      price: room.price ?? 1500000,
      facilities: room.facilities ?? '',
      note: room.note ?? '',
      status: occupant ? 'Terisi' : 'Kosong',
      tenant: occupant ? occupant.name : 'Tersedia',
    };
  });
}

export function addRoom({ roomNumber, price, facilities = '', note = '' }) {
  const rooms = getRooms();
  const id = normalizeRoomCode(roomNumber);

  if (!id) {
    throw new Error('Kode/nomor kamar wajib diisi.');
  }

  if (rooms.some((r) => r.id === id)) {
    throw new Error(`Kamar ${id} sudah terdaftar.`);
  }

  const storedRooms = readStoredRooms();
  const newRoom = {
    id,
    price: Number(price),
    facilities: facilities.trim(),
    note: note.trim(),
  };

  writeStoredRooms([...storedRooms, newRoom]);
  emitDataChange();
  return {
    ...newRoom,
    status: 'Kosong',
    tenant: 'Tersedia',
  };
}

export function addTenant({ name, roomNumber, phone, ktp, avatar }) {
  const tenants = readTenants();
  const roomCode = normalizeRoomCode(roomNumber);
  if (!name.trim() || !roomCode) {
    throw new Error('Nama penghuni dan kamar wajib diisi.');
  }
  if (
    tenants.some(
      (tenant) => normalizeRoomCode(tenant.roomCode || tenant.room) === roomCode
    )
  ) {
    throw new Error(`Kamar ${roomCode} sudah ditempati.`);
  }

  // Pastikan kamar baru otomatis terdaftar di daftar kamar jika belum ada
  const storedRooms = readStoredRooms();
  if (!storedRooms.some((r) => normalizeRoomCode(r.id) === roomCode)) {
    writeStoredRooms([
      ...storedRooms,
      { id: roomCode, price: 1500000, facilities: '' },
    ]);
  }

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
  emitDataChange();
  const room = readStoredRooms().find(
    (storedRoom) => normalizeRoomCode(storedRoom.id) === roomCode
  );
  createBillForTenant({
    tenantId: newTenant.id,
    room: roomCode,
    amount: room?.price || 1500000,
  });
  return newTenant;
}

export function deleteTenant(tenantId) {
  const tenants = readTenants();
  const next = tenants.filter((t) => t.id !== tenantId);
  writeTenants(next);
  deleteBillsForTenant(tenantId);
  deleteComplaintsForTenant(tenantId);
  emitDataChange();
  return next;
}

export function deleteRoom(roomId) {
  const targetCode = normalizeRoomCode(roomId);
  const storedRooms = readStoredRooms();
  const nextRooms = storedRooms.filter(
    (r) => normalizeRoomCode(r.id) !== targetCode
  );
  writeStoredRooms(nextRooms);

  // Lepaskan penugasan kamar pada penghuni yang menempati kamar ini agar tidak muncul kamar hantu
  const tenants = readTenants();
  const nextTenants = tenants.map((t) =>
    normalizeRoomCode(t.roomCode || t.room) === targetCode
      ? { ...t, room: 'Belum ditentukan', roomCode: '' }
      : t
  );
  writeTenants(nextTenants);
  emitDataChange();

  return nextRooms;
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

export function resetTenantDemoData() {
  writeStoredRooms(SEED_ROOMS);
  writeTenants(SEED_TENANTS);
  emitDataChange();
}

export { DEFAULT_AVATAR };
