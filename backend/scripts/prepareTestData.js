/**
 * Menyiapkan data uji untuk skenario aktivasi sewa (aturan bisnis #3: cek kapasitas kamar).
 * Seed bawaan tidak punya tagihan isAktivasiSewa = true, jadi dibuat di sini TANPA mengubah seed Dev 1.
 *
 *   node scripts/prepareTestData.js          -> buat / reset data uji
 *   node scripts/prepareTestData.js --clean  -> hapus data uji
 *
 * Data uji:
 *   INV-UJI-AKTIVASI-A : kamar A sudah PENUH (1/1)  -> verifikasi HARUS ditolak 409
 *   INV-UJI-AKTIVASI-G : kamar G KOSONG   (0/1)     -> verifikasi HARUS berhasil, terisi jadi 1
 */
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const MONTHS = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const SPECS = [
  { kode: 'INV-UJI-AKTIVASI-A', room: 'A' },
  { kode: 'INV-UJI-AKTIVASI-G', room: 'G' },
];

async function removeExisting(kode) {
  const existing = await prisma.tagihan.findUnique({ where: { kodeInvoice: kode } });
  if (!existing) return;
  await prisma.transaksiKeuangan.deleteMany({ where: { tagihanId: existing.id } });
  await prisma.tagihan.delete({ where: { id: existing.id } }); // detail & log ikut terhapus (cascade)
}

try {
  const clean = process.argv.includes('--clean');
  const now = new Date();
  const bulan = now.getMonth() + 1;
  const tahun = now.getFullYear();
  const bulanLabel = `${MONTHS[bulan - 1]} ${tahun}`;

  for (const { kode, room } of SPECS) {
    const kamar = await prisma.kamar.findUnique({ where: { nomorKamar: room } });
    if (!kamar) throw new Error(`Kamar ${room} tidak ada. Jalankan npm run seed dulu.`);

    await removeExisting(kode);
    // kamar tanpa penghuni dikembalikan ke kondisi kosong
    if (!kamar.penghuniId && kamar.terisi !== 0) {
      await prisma.kamar.update({ where: { id: kamar.id }, data: { terisi: 0 } });
    }
    if (clean) {
      console.log(`[hapus] ${kode}`);
      continue;
    }

    const created = await prisma.tagihan.create({
      data: {
        kodeInvoice: kode,
        bulan,
        bulanLabel,
        tahun,
        jatuhTempo: new Date(tahun, bulan - 1, 5),
        totalNominal: kamar.hargaDasar,
        status: 'MENUNGGU_VERIFIKASI',
        metodeBayar: 'TRANSFER',
        buktiBayarUrls: [],
        isAktivasiSewa: true,
        paidAt: now,
        kamarId: kamar.id,
        penghuniId: kamar.penghuniId ?? null,
        detailItem: { create: [{ keterangan: `Aktivasi sewa Kamar ${room} (${bulanLabel})`, jumlah: kamar.hargaDasar }] },
        log: {
          create: [
            { aksi: 'BUAT_TAGIHAN', statusLama: '-', statusBaru: 'BELUM_BAYAR', keterangan: 'Data uji aktivasi sewa' },
            { aksi: 'UPLOAD_BUKTI', statusLama: 'BELUM_BAYAR', statusBaru: 'MENUNGGU_VERIFIKASI', keterangan: 'Data uji: menunggu verifikasi' },
          ],
        },
      },
    });
    console.log(`[siap] ${kode} (id=${created.id}) kamar ${room}: terisi ${kamar.penghuniId ? kamar.terisi : 0}/${kamar.kapasitas}`);
  }
  console.log(clean ? '\nData uji dihapus.' : '\nData uji siap. Jalankan koleksi Postman.');
} finally {
  await prisma.$disconnect();
}
