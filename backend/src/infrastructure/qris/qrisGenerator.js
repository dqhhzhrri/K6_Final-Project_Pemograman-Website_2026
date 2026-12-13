import { HttpError } from '../../presentation/utils/httpError.js';

/**
 * Konversi QRIS Statis -> QRIS Dinamis (standar EMVCo MPM + CRC16-CCITT).
 *
 * Langkah:
 *  1. Parse payload menjadi daftar TLV (Tag-Length-Value).
 *  2. Tag 01 (Point of Initiation): "11" (statis) -> "12" (dinamis).
 *  3. Buang tag 54 (nominal lama) dan 63 (CRC lama), lalu sisipkan tag 54 = nominal tagihan.
 *  4. Urutkan tag naik, tambahkan "6304", hitung CRC16 atas seluruh string, tempel 4 hex hasilnya.
 */

export function crc16ccitt(input) {
  let crc = 0xffff;
  for (let i = 0; i < input.length; i += 1) {
    crc ^= input.charCodeAt(i) << 8;
    for (let bit = 0; bit < 8; bit += 1) {
      crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

export function parseTlv(payload) {
  const entries = [];
  let i = 0;
  while (i < payload.length) {
    const tag = payload.slice(i, i + 2);
    const lenStr = payload.slice(i + 2, i + 4);
    if (!/^\d{2}$/.test(tag) || !/^\d{2}$/.test(lenStr)) {
      throw new Error('TLV tidak valid');
    }
    const len = Number(lenStr);
    const value = payload.slice(i + 4, i + 4 + len);
    if (value.length !== len) throw new Error('Panjang TLV tidak sesuai');
    entries.push({ tag, value });
    i += 4 + len;
  }
  return entries;
}

export function buildTlv(entries) {
  return entries
    .map(({ tag, value }) => `${tag}${String(value.length).padStart(2, '0')}${value}`)
    .join('');
}

export function toDynamicQris(staticPayload, amount) {
  const nominal = Number(amount);
  if (!Number.isInteger(nominal) || nominal <= 0) {
    throw new HttpError(400, 'Nominal QRIS harus bilangan bulat positif.');
  }

  const clean = String(staticPayload ?? '').trim();
  if (!clean) {
    throw new HttpError(503, 'QRIS statis pemilik belum dikonfigurasi (env QRIS_STATIC_PAYLOAD).');
  }

  let entries;
  try {
    entries = parseTlv(clean);
  } catch {
    throw new HttpError(500, 'Format QRIS statis pemilik tidak valid.');
  }
  if (!entries.some((e) => e.tag === '00')) {
    throw new HttpError(500, 'Format QRIS statis pemilik tidak valid (tag 00 tidak ditemukan).');
  }

  const kept = entries
    .filter((e) => e.tag !== '54' && e.tag !== '63')
    .map((e) => (e.tag === '01' ? { tag: '01', value: '12' } : e));
  kept.push({ tag: '54', value: String(nominal) });
  kept.sort((a, b) => Number(a.tag) - Number(b.tag)); // sort stabil (Node >= 11)

  const body = `${buildTlv(kept)}6304`;
  return `${body}${crc16ccitt(body)}`;
}
