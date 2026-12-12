/**
 * Reset data pembayaran ke kondisi sebelum pengujian (khusus database DEVELOPMENT).
 *
 *   node scripts/resetPaymentData.js --yes
 *   npm run seed                              (buat ulang tagihan bulan ini)
 *   node scripts/prepareTestData.js           (buat data uji aktivasi sewa)
 *
 * Yang dihapus : TransaksiKeuangan hasil pelunasan (tagihanId terisi), lalu SEMUA Tagihan
 *                (DetailTagihan & LogTagihan ikut terhapus lewat cascade).
 * Yang diubah  : Kamar tanpa penghuni -> terisi dikembalikan ke 0.
 * Tidak disentuh: User, Fasilitas, KamarFasilitas, Komplain, transaksi manual.
 *
 * URUTAN PENTING: transaksi dihapus DULU. Relasinya SetNull, jadi jika Tagihan dihapus lebih dulu,
 * baris pemasukan lunas tersisa sebagai data yatim di Laporan.
 */
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

if (!process.argv.includes('--yes')) {
  console.error('Script ini MENGHAPUS semua tagihan. Jalankan dengan --yes bila yakin (hanya DB development).');
  process.exit(1);
}

const prisma = new PrismaClient();

try {
  const host = (process.env.DATABASE_URL || '').match(/@([^/?]+)/)?.[1] ?? '(tidak diketahui)';
  console.log(`Database: ${host}`);

  const [tx, bills, rooms] = await prisma.$transaction([
    prisma.transaksiKeuangan.deleteMany({ where: { tagihanId: { not: null } } }),
    prisma.tagihan.deleteMany({}),
    prisma.kamar.updateMany({ where: { penghuniId: null }, data: { terisi: 0 } }),
  ]);

  console.log(`TransaksiKeuangan (pelunasan) dihapus : ${tx.count}`);
  console.log(`Tagihan dihapus (+detail & log)        : ${bills.count}`);
  console.log(`Kamar kosong di-reset terisi = 0       : ${rooms.count}`);
  console.log('\nLanjutkan: npm run seed, lalu node scripts/prepareTestData.js');
} finally {
  await prisma.$disconnect();
}
