import { apiRequest } from './apiClient.js';
import { emitDataChange } from './dataChangeService.js';

export const DEFAULT_AVATAR =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 80'%3E%3Crect width='80' height='80' fill='%23EAECEF'/%3E%3Ccircle cx='40' cy='31' r='14' fill='%239CA3AF'/%3E%3Cpath d='M16 70c2-14 12-22 24-22s22 8 24 22' fill='%239CA3AF'/%3E%3C/svg%3E";

let roomsCache = [];
let tenantsCache = [];
let facilitiesCache = [];

export function normalizeRoomCode(roomInput) {
  return String(roomInput || '')
    .trim()
    .replace(/^kamar\s+/i, '')
    .toUpperCase();
}

function mapApiRoom(room) {
  const facilitiesText = Array.isArray(room.fasilitas)
    ? room.fasilitas.map((f) => f.namaFasilitas).join(', ')
    : '';
  return {
    id: normalizeRoomCode(room.nomorKamar),
    dbId: room.id,
    price: Number(room.hargaDasar) || 0,
    kapasitas: room.kapasitas ?? 1,
    terisi: room.terisi ?? 0,
    facilities: facilitiesText,
    facilitiesList: room.fasilitas || [],
    note: room.catatan || '',
    status: room.statusKamar || (room.terisi > 0 || room.penghuni ? 'Terisi' : 'Kosong'),
    tenant: room.penghuni?.nama || 'Tersedia',
    penghuni: room.penghuni || null,
    statusPembayaran: room.statusPembayaran || null,
  };
}

function mapApiTenant(user) {
  const roomCode = user.kamar?.nomorKamar ? normalizeRoomCode(user.kamar.nomorKamar) : '';
  return {
    id: user.id,
    name: user.nama || 'Penghuni',
    email: user.email || '',
    room: roomCode ? `Kamar ${roomCode}` : 'Belum ditentukan',
    roomCode,
    roomId: user.kamar?.id ?? null,
    phone: user.noHp || '',
    ktp: user.noKtp || '',
    status: user.statusPembayaran || 'Belum Lunas',
    avatar: user.avatarUrl || DEFAULT_AVATAR,
    rentInfo: user.rentInfo || null,
    durasiSewa: user.rentInfo?.months ?? 1,
    tanggalJatuhTempo: user.rentInfo?.dueDay ?? 5,
    sisaHariSewa: user.rentInfo?.daysLeft ?? 0,
  };
}

export function setRoomsCache(apiRooms = []) {
  roomsCache = Array.isArray(apiRooms) ? apiRooms.map(mapApiRoom) : [];
}

export function setTenantsCache(apiTenants = []) {
  tenantsCache = Array.isArray(apiTenants) ? apiTenants.map(mapApiTenant) : [];
}

export function setFacilitiesCache(apiFacilities = []) {
  facilitiesCache = Array.isArray(apiFacilities) ? apiFacilities : [];
}

export function clearTenantCaches() {
  roomsCache = [];
  tenantsCache = [];
  facilitiesCache = [];
}

export function getRooms() {
  return roomsCache;
}

export function getTenants() {
  return tenantsCache;
}

export function getFacilities() {
  return facilitiesCache;
}

export async function refreshRoomsAndTenants() {
  const [roomsRes, tenantsRes, facilitiesRes] = await Promise.all([
    apiRequest('/api/kamar'),
    apiRequest('/api/penghuni'),
    apiRequest('/api/fasilitas'),
  ]);
  setRoomsCache(roomsRes.data);
  setTenantsCache(tenantsRes.data);
  setFacilitiesCache(facilitiesRes.data);
  emitDataChange();
}

async function resolveFacilityIds(facilitiesText) {
  const names = String(facilitiesText || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (names.length === 0) {
    throw new Error('Minimal satu fasilitas kamar wajib diisi.');
  }

  if (facilitiesCache.length === 0) {
    const res = await apiRequest('/api/fasilitas');
    setFacilitiesCache(res.data);
  }

  const byLower = new Map(
    facilitiesCache.map((f) => [f.namaFasilitas.toLowerCase(), f.id])
  );
  const ids = [];

  for (const name of names) {
    const existingId = byLower.get(name.toLowerCase());
    if (existingId) {
      ids.push(existingId);
    } else {
      const created = await apiRequest('/api/fasilitas', {
        method: 'POST',
        body: { namaFasilitas: name, biayaTambahan: 0 },
      });
      if (!created.data?.id) {
        throw new Error(`Gagal menyimpan fasilitas "${name}".`);
      }
      facilitiesCache = [...facilitiesCache, created.data];
      byLower.set(name.toLowerCase(), created.data.id);
      ids.push(created.data.id);
    }
  }

  return [...new Set(ids)];
}

export async function addRoom({ roomNumber, price, kapasitas = 1, facilities = '', note = '' }) {
  const id = normalizeRoomCode(roomNumber);
  if (!id) throw new Error('Kode/nomor kamar wajib diisi.');

  const fasilitasIds = await resolveFacilityIds(facilities);
  const res = await apiRequest('/api/kamar', {
    method: 'POST',
    body: {
      nomorKamar: id,
      hargaDasar: Number(price),
      kapasitas: Math.max(1, Number(kapasitas) || 1),
      catatan: note.trim(),
      fasilitasIds,
    },
  });

  const mapped = mapApiRoom(res.data);
  roomsCache = [...roomsCache.filter((r) => r.id !== mapped.id), mapped].sort((a, b) =>
    a.id.localeCompare(b.id)
  );
  emitDataChange();
  return mapped;
}

export async function updateRoom({
  roomId,
  roomNumber,
  price,
  kapasitas,
  facilities = '',
  note = '',
}) {
  const room = roomsCache.find((item) => String(item.dbId) === String(roomId));
  if (!room?.dbId) throw new Error('Kamar tidak ditemukan.');

  const id = normalizeRoomCode(roomNumber);
  if (!id) throw new Error('Kode/nomor kamar wajib diisi.');

  const fasilitasIds = await resolveFacilityIds(facilities);
  await apiRequest(`/api/kamar/${room.dbId}`, {
    method: 'PUT',
    body: {
      nomorKamar: id,
      hargaDasar: Number(price),
      ...(kapasitas !== undefined ? { kapasitas: Math.max(1, Number(kapasitas) || 1) } : {}),
      catatan: note.trim(),
      fasilitasIds,
    },
  });

  await refreshRoomsAndTenants();
  return roomsCache.find((item) => String(item.dbId) === String(room.dbId));
}

export async function deleteRoom(roomId) {
  const targetCode = normalizeRoomCode(roomId);
  const room = roomsCache.find(
    (r) => r.id === targetCode || String(r.dbId) === String(roomId)
  );
  if (!room?.dbId) throw new Error('Kamar tidak ditemukan.');

  await apiRequest(`/api/kamar/${room.dbId}`, { method: 'DELETE' });
  await refreshRoomsAndTenants();
  return roomsCache;
}

function createTenantRequestBody(data, avatarFile) {
  if (!avatarFile) return { body: data, isFormData: false };

  const body = new FormData();
  Object.entries(data).forEach(([key, value]) => {
    body.append(key, value === null ? '' : String(value));
  });
  body.append('photo', avatarFile);
  return { body, isFormData: true };
}

export async function addTenant({
  name,
  email,
  password,
  roomNumber,
  phone,
  ktp,
  durasiSewa = 1,
  tanggalJatuhTempo = 5,
  avatarFile,
}) {
  const cleanName = String(name || '').trim();
  const roomCode = normalizeRoomCode(roomNumber);
  if (!cleanName || !roomCode) {
    throw new Error('Nama penghuni dan kamar wajib diisi.');
  }

  const slug = cleanName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.+|\.+$/g, '') || 'penghuni';
  const cleanEmail =
    String(email || '').trim().toLowerCase() ||
    `${slug}.${Date.now().toString().slice(-4)}@kostku.id`;

  const tenantData = {
    nama: cleanName,
    email: cleanEmail,
    password: password || 'penghuni123',
    noHp: String(phone || '').trim(),
    noKtp: String(ktp || '').trim() || null,
    nomorKamar: roomCode,
    durasiSewa: Math.max(1, Number(durasiSewa) || 1),
    tanggalJatuhTempo: Math.min(28, Math.max(1, Number(tanggalJatuhTempo) || 5)),
    createInitialBill: true,
  };
  const { body, isFormData } = createTenantRequestBody(tenantData, avatarFile);

  const res = await apiRequest('/api/penghuni', {
    method: 'POST',
    body,
    isFormData,
  });

  const mapped = mapApiTenant(res.data);
  await refreshRoomsAndTenants();
  return mapped;
}

export async function updateTenant({
  tenantId,
  name,
  email,
  password,
  roomId,
  phone,
  ktp,
  durasiSewa,
  tanggalJatuhTempo,
  avatarFile,
}) {
  const cleanName = String(name || '').trim();
  if (!cleanName) throw new Error('Nama penghuni wajib diisi.');

  const tenantData = {
    nama: cleanName,
    ...(email !== undefined && String(email).trim() !== ''
      ? { email: String(email).trim().toLowerCase() }
      : {}),
    ...(password !== undefined && String(password).trim() !== ''
      ? { password: String(password) }
      : {}),
    noHp: String(phone || '').trim(),
    noKtp: String(ktp || '').trim() || null,
    kamarId: roomId ? Number(roomId) : null,
    ...(durasiSewa !== undefined && String(durasiSewa).trim() !== ''
      ? { durasiSewa: Math.max(1, Number(durasiSewa) || 1) }
      : {}),
    ...(tanggalJatuhTempo !== undefined && String(tanggalJatuhTempo).trim() !== ''
      ? { tanggalJatuhTempo: Math.min(28, Math.max(1, Number(tanggalJatuhTempo) || 5)) }
      : {}),
  };
  const { body, isFormData } = createTenantRequestBody(tenantData, avatarFile);

  await apiRequest(`/api/penghuni/${tenantId}`, {
    method: 'PUT',
    body,
    isFormData,
  });

  await refreshRoomsAndTenants();
  return tenantsCache.find((tenant) => String(tenant.id) === String(tenantId));
}

export async function deleteTenant(tenantId) {
  await apiRequest(`/api/penghuni/${tenantId}`, { method: 'DELETE' });
  await refreshRoomsAndTenants();
  return tenantsCache;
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
    if (file.size > 2 * 1024 * 1024) {
      reject(new Error('Ukuran foto maksimal 2 MB.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file foto.'));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(file);
  });
}

export async function resetTenantDemoData() {
  await refreshRoomsAndTenants();
}
