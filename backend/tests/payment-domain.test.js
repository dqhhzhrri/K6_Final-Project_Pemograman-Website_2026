import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BILL_STATUS,
  assertCanUploadProof,
  assertCanVerify,
  assertEditable,
  assertPaymentAmountWithinBill,
  assertRoomHasCapacity,
  calculateTotalNominal,
  canTransition,
  canViewBill,
  normalizeBillStatus,
  normalizeDetailItems,
} from '../src/domain/payment/billPolicy.js';
import { validateProofFiles } from '../src/domain/transfer/proofPolicy.js';
import { normalizePaymentMethod } from '../src/domain/transfer/paymentMethod.js';
import { crc16ccitt, parseTlv, toDynamicQris } from '../src/infrastructure/qris/qrisGenerator.js';
import { DEFAULT_STATIC_QRIS_PAYLOAD } from '../src/infrastructure/config/ownerPaymentInfo.js';

const expectStatus = (fn, code, msg) =>
  assert.throws(fn, (e) => e.statusCode === code && (!msg || e.message.includes(msg)));

test('state machine: transisi valid & invalid', () => {
  assert.equal(canTransition('BELUM_BAYAR', 'MENUNGGU_VERIFIKASI'), true);
  assert.equal(canTransition('MENUNGGU_VERIFIKASI', 'LUNAS'), true);
  assert.equal(canTransition('MENUNGGU_VERIFIKASI', 'DITOLAK'), true);
  assert.equal(canTransition('DITOLAK', 'MENUNGGU_VERIFIKASI'), true);
  assert.equal(canTransition('BELUM_BAYAR', 'LUNAS'), false); // admin tak boleh melunasi tanpa bukti
  assert.equal(canTransition('LUNAS', 'DITOLAK'), false); // LUNAS final
});

test('NEGATIVE: verifikasi BELUM_BAYAR ditolak 400', () => {
  expectStatus(() => assertCanVerify(BILL_STATUS.BELUM_BAYAR), 400);
});

test('NEGATIVE: double-submit verifikasi pada LUNAS ditolak 409', () => {
  expectStatus(() => assertCanVerify(BILL_STATUS.LUNAS), 409, 'sudah diverifikasi lunas sebelumnya');
});

test('POSITIVE: MENUNGGU_VERIFIKASI boleh diverifikasi', () => {
  assert.doesNotThrow(() => assertCanVerify(BILL_STATUS.MENUNGGU_VERIFIKASI));
});

test('NEGATIVE: kamar penuh (terisi == kapasitas) ditolak', () => {
  expectStatus(() => assertRoomHasCapacity({ nomorKamar: 'A', terisi: 1, kapasitas: 1 }), 409, 'penuh');
  assert.doesNotThrow(() => assertRoomHasCapacity({ nomorKamar: 'A', terisi: 0, kapasitas: 1 }));
});

test('PUT/DELETE hanya saat BELUM_BAYAR; LUNAS read-only', () => {
  assert.doesNotThrow(() => assertEditable('BELUM_BAYAR'));
  expectStatus(() => assertEditable('LUNAS'), 409, 'read-only');
  expectStatus(() => assertEditable('MENUNGGU_VERIFIKASI'), 409);
});

test('upload bukti hanya dari BELUM_BAYAR / DITOLAK', () => {
  assert.doesNotThrow(() => assertCanUploadProof('BELUM_BAYAR'));
  assert.doesNotThrow(() => assertCanUploadProof('DITOLAK'));
  expectStatus(() => assertCanUploadProof('MENUNGGU_VERIFIKASI'), 409);
  expectStatus(() => assertCanUploadProof('LUNAS'), 409);
});

test('anti-IDOR: penghuni hanya lihat tagihan miliknya', () => {
  const bill = { penghuniId: 5 };
  assert.equal(canViewBill({ id: 5, role: 'PENGHUNI' }, bill), true);
  assert.equal(canViewBill({ id: 6, role: 'PENGHUNI' }, bill), false);
  assert.equal(canViewBill({ id: 1, role: 'ADMIN' }, bill), true);
});

test('detail item & totalNominal otomatis', () => {
  const items = normalizeDetailItems([
    { keterangan: 'Sewa Kamar A', jumlah: 1500000 },
    { keterangan: 'Laundry', jumlah: '50000' },
  ]);
  assert.equal(calculateTotalNominal(items), 1550000);
  expectStatus(() => normalizeDetailItems([]), 400);
  expectStatus(() => normalizeDetailItems([{ keterangan: 'x', jumlah: -1 }]), 400);
});

const img = (size = 1000) => ({ originalname: 'a.jpg', mimetype: 'image/jpeg', size });

test('bukti: 1-5 gambar OK, >5 ditolak dengan pesan standar', () => {
  assert.doesNotThrow(() => validateProofFiles([img()]));
  assert.doesNotThrow(() => validateProofFiles(Array.from({ length: 5 }, () => img())));
  expectStatus(() => validateProofFiles(Array.from({ length: 6 }, () => img())), 400, 'Media maksimal 5 gambar.');
  expectStatus(() => validateProofFiles([]), 400);
});

test('bukti: >2 MB atau non-gambar ditolak', () => {
  expectStatus(() => validateProofFiles([img(2 * 1024 * 1024 + 1)]), 400, '2 MB');
  expectStatus(() => validateProofFiles([{ originalname: 'x.pdf', mimetype: 'application/pdf', size: 10 }]), 400);
});

test('metode bayar dinormalisasi ke enum Prisma', () => {
  assert.equal(normalizePaymentMethod('qris'), 'QRIS');
  assert.equal(normalizePaymentMethod('E-Wallet'), 'EWALLET');
  assert.equal(normalizePaymentMethod('transfer'), 'TRANSFER');
  expectStatus(() => normalizePaymentMethod('bitcoin'), 400);
});

test('CRC16-CCITT sesuai vektor uji standar ("123456789" => 29B1)', () => {
  assert.equal(crc16ccitt('123456789'), '29B1');
});

test('QRIS statis -> dinamis: tag 01=12, tag 54=nominal, CRC valid', () => {
  const tlv = (tag, val) => `${tag}${String(val.length).padStart(2, '0')}${val}`;
  const body =
    tlv('00', '01') + tlv('01', '11') +
    tlv('26', tlv('00', 'ID.CO.QRIS.WWW') + tlv('01', 'ID1020000000000')) +
    tlv('52', '5812') + tlv('53', '360') + tlv('58', 'ID') + tlv('59', 'KOS TEST') + tlv('60', 'SURABAYA') + '6304';
  const staticPayload = body + crc16ccitt(body);

  const dynamic = toDynamicQris(staticPayload, 1500000);
  const tags = parseTlv(dynamic);
  assert.equal(tags.find((t) => t.tag === '01').value, '12');
  assert.equal(tags.find((t) => t.tag === '54').value, '1500000');
  assert.equal(tags.at(-1).tag, '63');

  const order = tags.map((t) => Number(t.tag));
  assert.deepEqual(order, [...order].sort((a, b) => a - b)); // urutan tag naik

  const withoutCrc = dynamic.slice(0, -4);
  assert.equal(dynamic.slice(-4), crc16ccitt(withoutCrc)); // CRC konsisten

  // Idempotent terhadap nominal lama: tidak ada tag 54 ganda
  assert.equal(parseTlv(toDynamicQris(dynamic, 20000)).filter((t) => t.tag === '54').length, 1);
});

test('QRIS: input tidak valid ditolak', () => {
  expectStatus(() => toDynamicQris('', 1000), 503);
  expectStatus(() => toDynamicQris('xyz', 1000), 500);
  expectStatus(() => toDynamicQris('000201', 0), 400);
});

test('bukti: tunai (CASH) boleh tanpa gambar, metode lain wajib', () => {
  assert.doesNotThrow(() => validateProofFiles([], { optional: true }));
  expectStatus(() => validateProofFiles([], { optional: false }), 400);
  // batas tetap berlaku untuk tunai bila ada gambar
  expectStatus(() => validateProofFiles(Array.from({ length: 6 }, () => img()), { optional: true }), 400, 'Media maksimal 5 gambar.');
});

test('filter status: alias FE (menunggu/terverifikasi) dipetakan ke enum DB', () => {
  assert.equal(normalizeBillStatus('menunggu'), 'MENUNGGU_VERIFIKASI');
  assert.equal(normalizeBillStatus('terverifikasi'), 'LUNAS');
  assert.equal(normalizeBillStatus('ditolak'), 'DITOLAK');
  assert.equal(normalizeBillStatus('belum_bayar'), 'BELUM_BAYAR');
  assert.equal(normalizeBillStatus('menunggu_verifikasi'), 'MENUNGGU_VERIFIKASI');
  assert.equal(normalizeBillStatus('asal'), null);
});

test('QRIS statis asli kos -> QRIS dinamis sesuai nominal & CRC16 valid', () => {
  const dynamic800 = toDynamicQris(DEFAULT_STATIC_QRIS_PAYLOAD, 800);
  assert.equal(dynamic800.slice(-4), '13D0');
  const tags = parseTlv(dynamic800);
  assert.equal(tags.find((t) => t.tag === '01').value, '12');
  assert.equal(tags.find((t) => t.tag === '54').value, '800');
  assert.equal(tags.find((t) => t.tag === '59').value, 'Zhafran Store, Komputer &');
  assert.equal(dynamic800.slice(-4), crc16ccitt(dynamic800.slice(0, -4)));
});

test('Threshold/Quota: nominal bayar terhadap sisa tagihan & count penghuni aktif kamar', () => {
  assert.equal(assertPaymentAmountWithinBill(1500000, 1500000), 1500000);
  assert.equal(assertPaymentAmountWithinBill(undefined, 1500000), 1500000);
  expectStatus(() => assertPaymentAmountWithinBill(1600000, 1500000), 400, 'melebihi sisa tagihan');
  expectStatus(() => assertPaymentAmountWithinBill(1000000, 1500000), 400, 'kurang dari total tagihan');
  expectStatus(() => assertPaymentAmountWithinBill(0, 1500000), 400);

  expectStatus(() => assertRoomHasCapacity({ nomorKamar: 'A', terisi: 0, kapasitas: 2 }, 2), 409, 'kapasitas maksimal');
  assert.doesNotThrow(() => assertRoomHasCapacity({ nomorKamar: 'A', terisi: 1, kapasitas: 2 }, 1));
});

test('Conflict prevention: verifikasi ulang pada tagihan DITOLAK mengembalikan 409 Conflict', () => {
  expectStatus(() => assertCanVerify(BILL_STATUS.DITOLAK), 409, 'ditolak');
});
