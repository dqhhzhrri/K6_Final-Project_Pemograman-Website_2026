import 'dotenv/config';
import test from 'node:test';
import assert from 'node:assert/strict';
import { prisma } from '../src/infrastructure/database/prisma.js';
import { createRoom, deleteRoom } from '../src/application/master/roomService.js';
import { createTenant, deleteTenant, updateTenant } from '../src/application/master/tenantService.js';
import { createBill } from '../src/application/payment/billService.js';
import { verifyPayment } from '../src/application/payment/verifyPaymentService.js';
import { uploadProof } from '../src/application/transfer/transferService.js';
import { updateProfile } from '../src/application/auth/profileService.js';
import {
  getTransactionCategories,
  listFinancialTransactions,
} from '../src/application/reporting/reportService.js';

test('Live Neon DB: 2-admin concurrent verify race, duplicate bill 409, quota check, owner update email, & tenant profile-photo-only', async () => {
  const suffix = String(Date.now()).slice(-5);
  const roomCode = `T${suffix.slice(-3)}`;
  const email1 = `test.race1.${suffix}@kostku.id`;
  const email2 = `test.race2.${suffix}@kostku.id`;
  const updatedEmail = `test.updated.${suffix}@kostku.id`;

  const admin = await prisma.user.findFirst({ where: { role: 'ADMIN' } });
  assert.ok(admin, 'Admin seed harus tersedia di database');

  let room = null;
  let tenant = null;

  try {
    // 1. Buat kamar kapasitas 1 & penghuni uji (otomatis membuat 1 tagihan bulan berjalan)
    room = await createRoom({
      nomorKamar: roomCode,
      hargaDasar: 1250000,
      kapasitas: 1,
      catatan: 'Kamar uji otomatis',
    });

    tenant = await createTenant(
      {
        nama: 'Penghuni Uji',
        email: email1,
        noHp: '081200000001',
        noKtp: '3171999999990001',
        kamarId: room.id,
        createInitialBill: false,
      },
      admin.id
    );

    // 2. Threshold / Quota Check: kamar sudah penuh (1/1) -> penghuni ke-2 ditolak 409 Conflict
    await assert.rejects(
      () =>
        createTenant(
          {
            nama: 'Penghuni Kelebihan',
            email: email2,
            noHp: '081200000002',
            kamarId: room.id,
            createInitialBill: false,
          },
          admin.id
        ),
      (err) => err.statusCode === 409 && err.message.includes('kapasitas maksimal')
    );

    // 3. Revision check: Penghuni tidak boleh mengubah data diri (hanya foto profil) -> 403 Forbidden
    await assert.rejects(
      () => updateProfile(tenant.id, { nama: 'Coba Ubah Sendiri' }),
      (err) => err.statusCode === 403 && err.message.includes('hanya diperbolehkan mengganti foto profil')
    );

    // 4. Owner update data penghuni termasuk email & durasi sewa -> berhasil
    const updated = await updateTenant(tenant.id, {
      nama: 'Penghuni Uji Diedit',
      email: updatedEmail,
      durasiSewa: 3,
      tanggalJatuhTempo: 10,
    });
    assert.equal(updated.email, updatedEmail);
    assert.equal(updated.nama, 'Penghuni Uji Diedit');

    // 5. Buat tagihan periode uji & uji duplicate bill (same room + month + year) -> 409 Conflict
    const bill = await createBill(admin, {
      kamarId: room.id,
      bulan: 11,
      tahun: 2029,
    });
    await assert.rejects(
      () => createBill(admin, { kamarId: room.id, bulan: 11, tahun: 2029 }),
      (err) => err.statusCode === 409 && err.message.includes('sudah ada')
    );

    // 6. Threshold Check: upload bukti dengan nominal > sisa tagihan ditolak 400
    await assert.rejects(
      () =>
        uploadProof(
          { id: tenant.id, role: 'PENGHUNI' },
          bill.id,
          { files: [], method: 'CASH', nominalBayar: 1500000 }
        ),
      (err) => err.statusCode === 400 && err.message.includes('melebihi sisa tagihan')
    );

    // Upload bukti valid (CASH, nominal sesuai tagihan) -> status MENUNGGU_VERIFIKASI
    const submitted = await uploadProof(
      { id: tenant.id, role: 'PENGHUNI' },
      bill.id,
      { files: [], method: 'CASH', nominalBayar: 1250000 }
    );
    assert.equal(submitted.status, 'MENUNGGU_VERIFIKASI');

    // 7. CONCURRENCY RACE TEST A: 2 admin klik SETUJUI secara bersamaan
    const [r1, r2] = await Promise.allSettled([
      verifyPayment(admin, bill.id, { keputusan: 'SETUJUI' }),
      verifyPayment(admin, bill.id, { keputusan: 'SETUJUI' }),
    ]);

    const fulfilled = [r1, r2].filter((r) => r.status === 'fulfilled');
    const rejected = [r1, r2].filter((r) => r.status === 'rejected');
    assert.equal(fulfilled.length, 1, 'Tepat 1 admin harus berhasil approve');
    assert.equal(rejected.length, 1, 'Admin kedua harus ditolak');
    assert.equal(rejected[0].reason.statusCode, 409, 'Admin kedua harus menerima HTTP 409 Conflict');
    assert.equal(fulfilled[0].value.status, 'LUNAS');

    // Pastikan TransaksiKeuangan otomatis TIDAK dobel (tepat 1 baris)
    const txCount = await prisma.transaksiKeuangan.count({ where: { tagihanId: bill.id } });
    assert.equal(txCount, 1, 'Transaksi keuangan otomatis hanya boleh tercatat 1 kali');

    // 8. CONCURRENCY RACE TEST B: Admin A SETUJUI vs Admin B TOLAK secara bersamaan
    const bill2 = await createBill(admin, {
      kamarId: room.id,
      bulan: 12,
      tahun: 2029,
    });
    await uploadProof(
      { id: tenant.id, role: 'PENGHUNI' },
      bill2.id,
      { files: [], method: 'CASH', nominalBayar: 1250000 }
    );

    const [b1, b2] = await Promise.allSettled([
      verifyPayment(admin, bill2.id, { keputusan: 'SETUJUI' }),
      verifyPayment(admin, bill2.id, { keputusan: 'TOLAK', catatan: 'Bukti buram' }),
    ]);
    const bFulfilled = [b1, b2].filter((r) => r.status === 'fulfilled');
    const bRejected = [b1, b2].filter((r) => r.status === 'rejected');
    assert.equal(bFulfilled.length, 1, 'Tepat 1 aksi yang menang saat Approve vs Reject bersamaan');
    assert.equal(bRejected.length, 1, 'Aksi kedua yang bertabrakan harus ditolak');
    assert.equal(bRejected[0].reason.statusCode, 409, 'Konflik Approve vs Reject harus HTTP 409 Conflict');

    // 9. Endpoint kategori transaksi & pagination/sorting transaksi keuangan
    const categories = getTransactionCategories();
    assert.ok(Array.isArray(categories.Pemasukan) && categories.Pemasukan.length > 0);
    assert.ok(Array.isArray(categories.Pengeluaran) && categories.Pengeluaran.length > 0);

    const pagedTx = await listFinancialTransactions({
      page: 1,
      limit: 2,
      sortBy: 'nominal',
      order: 'desc',
    });
    assert.ok(Array.isArray(pagedTx.items) && pagedTx.items.length <= 2);
    assert.equal(pagedTx.meta.page, 1);
    assert.equal(pagedTx.meta.limit, 2);
    assert.ok(pagedTx.meta.total >= 1);
  } finally {
    // Cleanup seluruh data uji sementara dari database Neon
    if (room?.id) {
      const testBills = await prisma.tagihan.findMany({
        where: { kamarId: room.id },
        select: { id: true },
      });
      if (testBills.length > 0) {
        await prisma.transaksiKeuangan.deleteMany({
          where: { tagihanId: { in: testBills.map((b) => b.id) } },
        });
      }
    }
    if (tenant?.id) {
      await deleteTenant(tenant.id).catch(() => {});
    }
    if (room?.id) {
      await deleteRoom(room.id).catch(() => {});
    }
    await prisma.$disconnect();
  }
});
