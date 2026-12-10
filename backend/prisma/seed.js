import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const MONTH_NAMES = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

async function main() {
  console.log('Memulai seeding database KostKu...');

  const adminPassword = await bcrypt.hash('pemilik123', 10);
  const tenantPassword = await bcrypt.hash('penghuni123', 10);

  // 1. Seed Users (1 Admin + 5 Penghuni sesuai data demo FE)
  const admin = await prisma.user.upsert({
    where: { email: 'pemilik@kostku.id' },
    update: {},
    create: {
      nama: 'Bu Kos',
      email: 'pemilik@kostku.id',
      password: adminPassword,
      noHp: '081234567890',
      role: 'ADMIN',
    },
  });

  const now = new Date();
  const year = now.getFullYear();
  const monthIndex = now.getMonth();
  const month = monthIndex + 1;
  const monthLabel = `${MONTH_NAMES[monthIndex]} ${year}`;
  const dueDate = new Date(year, monthIndex, 5);

  const tenantSeed = [
    {
      nama: 'Einstein',
      email: 'einstein@kostku.id',
      noHp: '02134232121',
      noKtp: '3171010101900001',
      room: 'A',
      durasiSewa: 1,
      statusTagihan: 'MENUNGGU_VERIFIKASI',
      metodeBayar: 'TRANSFER',
      note: null,
    },
    {
      nama: 'Steven',
      email: 'steven@kostku.id',
      noHp: '0812343214',
      noKtp: '3171020202910002',
      room: 'B',
      durasiSewa: 3,
      statusTagihan: 'MENUNGGU_VERIFIKASI',
      metodeBayar: 'QRIS',
      note: null,
    },
    {
      nama: 'Nikola',
      email: 'nikola@kostku.id',
      noHp: '0832421432',
      noKtp: '3171050505920003',
      room: 'E',
      durasiSewa: 6,
      statusTagihan: 'LUNAS',
      metodeBayar: 'EWALLET',
      note: null,
    },
    {
      nama: 'Marie',
      email: 'marie@kostku.id',
      noHp: '081298765432',
      noKtp: '3171030303930004',
      room: 'C',
      durasiSewa: 1,
      statusTagihan: 'DITOLAK',
      metodeBayar: 'TRANSFER',
      note: 'Foto bukti transfer buram, mohon unggah ulang',
    },
    {
      nama: 'Galileo',
      email: 'galileo@kostku.id',
      noHp: '085612349876',
      noKtp: '3171040404940005',
      room: 'D',
      durasiSewa: 2,
      statusTagihan: 'BELUM_BAYAR',
      metodeBayar: null,
      note: null,
    },
  ];

  const usersByRoom = new Map();
  for (const t of tenantSeed) {
    const user = await prisma.user.upsert({
      where: { email: t.email },
      update: {},
      create: {
        nama: t.nama,
        email: t.email,
        password: tenantPassword,
        noHp: t.noHp,
        noKtp: t.noKtp,
        role: 'PENGHUNI',
        tanggalMasuk: new Date(year, monthIndex, 5),
        durasiSewa: t.durasiSewa,
        tanggalJatuhTempo: 5,
      },
    });
    usersByRoom.set(t.room, { user, meta: t });
  }

  // 2. Seed Master Fasilitas (Many-to-Many)
  const fasilitasNames = [
    { namaFasilitas: 'AC', biayaTambahan: 200000 },
    { namaFasilitas: 'Kipas Angin', biayaTambahan: 0 },
    { namaFasilitas: 'WiFi', biayaTambahan: 50000 },
    { namaFasilitas: 'Kasur', biayaTambahan: 0 },
    { namaFasilitas: 'Lemari', biayaTambahan: 0 },
    { namaFasilitas: 'Kamar Mandi Dalam', biayaTambahan: 150000 },
  ];

  const fasilitasMap = new Map();
  for (const f of fasilitasNames) {
    const rec = await prisma.fasilitas.upsert({
      where: { namaFasilitas: f.namaFasilitas },
      update: {},
      create: f,
    });
    fasilitasMap.set(f.namaFasilitas, rec);
  }

  // 3. Seed Kamar A-G + Relasi KamarFasilitas
  const roomsSeed = [
    { nomorKamar: 'A', hargaDasar: 1500000, catatan: 'Lantai 1 dekat teras', fasilitas: ['AC', 'Kasur', 'Lemari', 'WiFi'] },
    { nomorKamar: 'B', hargaDasar: 1500000, catatan: 'Lantai 1 jendela taman', fasilitas: ['AC', 'Kasur', 'Lemari', 'WiFi'] },
    { nomorKamar: 'C', hargaDasar: 1200000, catatan: 'Lantai 1 dekat dapur', fasilitas: ['Kipas Angin', 'Kasur', 'Lemari', 'WiFi'] },
    { nomorKamar: 'D', hargaDasar: 1200000, catatan: 'Lantai 2 dekat tangga', fasilitas: ['Kipas Angin', 'Kasur', 'Lemari', 'WiFi'] },
    { nomorKamar: 'E', hargaDasar: 1500000, catatan: 'Lantai 2 kamar sudut', fasilitas: ['AC', 'Kasur', 'Lemari', 'WiFi'] },
    { nomorKamar: 'F', hargaDasar: 1500000, catatan: 'Lantai 2 menghadap jalan', fasilitas: ['AC', 'Kamar Mandi Dalam', 'WiFi'] },
    { nomorKamar: 'G', hargaDasar: 1200000, catatan: 'Lantai 2 dekat jemuran', fasilitas: ['Kipas Angin', 'Kasur', 'Lemari', 'WiFi'] },
  ];

  const roomsByCode = new Map();
  for (const r of roomsSeed) {
    const occupant = usersByRoom.get(r.nomorKamar);
    const kamar = await prisma.kamar.upsert({
      where: { nomorKamar: r.nomorKamar },
      update: {},
      create: {
        nomorKamar: r.nomorKamar,
        hargaDasar: r.hargaDasar,
        kapasitas: 1,
        terisi: occupant ? 1 : 0,
        catatan: r.catatan,
        penghuniId: occupant ? occupant.user.id : null,
      },
    });
    roomsByCode.set(r.nomorKamar, kamar);

    for (const fName of r.fasilitas) {
      const f = fasilitasMap.get(fName);
      if (f) {
        await prisma.kamarFasilitas.upsert({
          where: { kamarId_fasilitasId: { kamarId: kamar.id, fasilitasId: f.id } },
          update: {},
          create: { kamarId: kamar.id, fasilitasId: f.id },
        });
      }
    }
  }

  // 4. Seed Tagihan Induk-Detail + LogTagihan untuk bulan berjalan
  const mm = String(month).padStart(2, '0');
  for (const [roomCode, { user, meta }] of usersByRoom.entries()) {
    const kamar = roomsByCode.get(roomCode);
    const kodeInvoice = `INV-${year}${mm}-${roomCode}`;
    const existing = await prisma.tagihan.findUnique({ where: { kodeInvoice } });
    if (existing) continue;

    const isPaid = meta.statusTagihan === 'LUNAS';
    const hasSubmitted = meta.statusTagihan !== 'BELUM_BAYAR';

    const tagihan = await prisma.tagihan.create({
      data: {
        kodeInvoice,
        bulan: month,
        bulanLabel: monthLabel,
        tahun: year,
        jatuhTempo: dueDate,
        totalNominal: kamar.hargaDasar,
        status: meta.statusTagihan,
        metodeBayar: meta.metodeBayar,
        buktiBayarUrls: [],
        catatanAdmin: meta.note,
        paidAt: hasSubmitted ? new Date(year, monthIndex, 4, 10, 0) : null,
        verifiedAt: isPaid ? new Date(year, monthIndex, 4, 12, 30) : null,
        kamarId: kamar.id,
        penghuniId: user.id,
        detailItem: {
          create: [
            { keterangan: `Sewa Kamar ${roomCode} (${monthLabel})`, jumlah: kamar.hargaDasar },
          ],
        },
        log: {
          create: [
            {
              aksi: 'BUAT_TAGIHAN',
              statusLama: '-',
              statusBaru: 'BELUM_BAYAR',
              keterangan: `Tagihan ${kodeInvoice} dibuat`,
              actorId: admin.id,
            },
            ...(hasSubmitted
              ? [
                  {
                    aksi: 'UPLOAD_BUKTI',
                    statusLama: 'BELUM_BAYAR',
                    statusBaru: 'MENUNGGU_VERIFIKASI',
                    keterangan: `Penghuni mengunggah bukti via ${meta.metodeBayar}`,
                    actorId: user.id,
                  },
                ]
              : []),
            ...(isPaid
              ? [
                  {
                    aksi: 'SETUJUI_LUNAS',
                    statusLama: 'MENUNGGU_VERIFIKASI',
                    statusBaru: 'LUNAS',
                    keterangan: 'Pembayaran diverifikasi lunas oleh admin',
                    actorId: admin.id,
                  },
                ]
              : []),
            ...(meta.statusTagihan === 'DITOLAK'
              ? [
                  {
                    aksi: 'TOLAK_BUKTI',
                    statusLama: 'MENUNGGU_VERIFIKASI',
                    statusBaru: 'DITOLAK',
                    keterangan: meta.note || 'Bukti ditolak admin',
                    actorId: admin.id,
                  },
                ]
              : []),
          ],
        },
      },
    });

    if (isPaid) {
      await prisma.transaksiKeuangan.create({
        data: {
          deskripsi: `Sewa Kamar ${roomCode} - ${user.nama}`,
          kategori: 'Sewa Bulanan',
          nominal: tagihan.totalNominal,
          jenis: 'PEMASUKAN',
          tanggal: tagihan.verifiedAt ?? new Date(),
          tagihanId: tagihan.id,
        },
      });
    }
  }

  // 5. Seed Komplain (jika belum ada)
  const existingComplaints = await prisma.komplain.count();
  if (existingComplaints === 0) {
    const einstein = usersByRoom.get('A').user;
    const steven = usersByRoom.get('B').user;
    const galileo = usersByRoom.get('D').user;
    await prisma.komplain.createMany({
      data: [
        {
          penghuniId: einstein.id,
          deskripsi: 'Permisi Bu, pintu lemari di kamar saya copot. Bisa tolong dibenerin?',
          status: 'MENUNGGU',
        },
        {
          penghuniId: galileo.id,
          deskripsi: 'Bu, lampu kamar mandi di Kamar D berkedip terus dari kemarin malam.',
          status: 'MENUNGGU',
        },
        {
          penghuniId: steven.id,
          deskripsi: 'Bu, AC di kamar B kurang dingin sejak kemarin sore.',
          status: 'DIPROSES',
          tanggapan: 'Teknisi AC sudah dijadwalkan datang besok pagi pukul 10.00 ya.',
          respondedAt: new Date(),
        },
      ],
    });
  }

  // 6. Seed Transaksi Keuangan Operasional (jika masih sedikit)
  const manualTxCount = await prisma.transaksiKeuangan.count({
    where: { tagihanId: null },
  });
  if (manualTxCount === 0) {
    await prisma.transaksiKeuangan.createMany({
      data: [
        {
          deskripsi: 'Tagihan Listrik PLN & Air PDAM',
          kategori: 'Utilitas',
          nominal: 950000,
          jenis: 'PENGELUARAN',
          tanggal: new Date(year, monthIndex, 6),
        },
        {
          deskripsi: 'Langganan WiFi & Kebersihan Kost',
          kategori: 'Operasional',
          nominal: 450000,
          jenis: 'PENGELUARAN',
          tanggal: new Date(year, monthIndex, 8),
        },
        {
          deskripsi: 'Tambahan Layanan Laundry & Parkir',
          kategori: 'Layanan Tambahan',
          nominal: 350000,
          jenis: 'PEMASUKAN',
          tanggal: new Date(year, monthIndex, 3),
        },
      ],
    });
  }

  console.log('Seeding selesai!');
  console.log('Akun Demo Admin   : pemilik@kostku.id / pemilik123');
  console.log('Akun Demo Penghuni: einstein@kostku.id / penghuni123');
}

main()
  .catch((err) => {
    console.error('Seed error:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
