import { prisma } from '../../infrastructure/database/prisma.js';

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

const TENANT_SEED = [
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

const FACILITY_SEED = [
  { namaFasilitas: 'AC', biayaTambahan: 200000 },
  { namaFasilitas: 'Kipas Angin', biayaTambahan: 0 },
  { namaFasilitas: 'WiFi', biayaTambahan: 50000 },
  { namaFasilitas: 'Kasur', biayaTambahan: 0 },
  { namaFasilitas: 'Lemari', biayaTambahan: 0 },
  { namaFasilitas: 'Kamar Mandi Dalam', biayaTambahan: 150000 },
];

const ROOM_SEED = [
  { nomorKamar: 'A', hargaDasar: 1500000, catatan: 'Lantai 1 dekat teras', fasilitas: ['AC', 'Kasur', 'Lemari', 'WiFi'] },
  { nomorKamar: 'B', hargaDasar: 1500000, catatan: 'Lantai 1 jendela taman', fasilitas: ['AC', 'Kasur', 'Lemari', 'WiFi'] },
  { nomorKamar: 'C', hargaDasar: 1200000, catatan: 'Lantai 1 dekat dapur', fasilitas: ['Kipas Angin', 'Kasur', 'Lemari', 'WiFi'] },
  { nomorKamar: 'D', hargaDasar: 1200000, catatan: 'Lantai 2 dekat tangga', fasilitas: ['Kipas Angin', 'Kasur', 'Lemari', 'WiFi'] },
  { nomorKamar: 'E', hargaDasar: 1500000, catatan: 'Lantai 2 kamar sudut', fasilitas: ['AC', 'Kasur', 'Lemari', 'WiFi'] },
  { nomorKamar: 'F', hargaDasar: 1500000, catatan: 'Lantai 2 menghadap jalan', fasilitas: ['AC', 'Kamar Mandi Dalam', 'WiFi'] },
  { nomorKamar: 'G', hargaDasar: 1200000, catatan: 'Lantai 2 dekat jemuran', fasilitas: ['Kipas Angin', 'Kasur', 'Lemari', 'WiFi'] },
];

const DELETE_ORDER = [
  'transaksiKeuangan',
  'komplain',
  'logTagihan',
  'detailTagihan',
  'tagihan',
  'kamarFasilitas',
  'kamar',
  'fasilitas',
  'user',
];

async function seedResetData(tx, adminId) {
  const tenantPassword = await import('bcryptjs').then((m) => m.default.hash('penghuni123', 10));
  const now = new Date();
  const year = now.getFullYear();
  const monthIndex = now.getMonth();
  const month = monthIndex + 1;
  const monthLabel = `${MONTH_NAMES[monthIndex]} ${year}`;
  const dueDate = new Date(year, monthIndex, 5);
  const mm = String(month).padStart(2, '0');

  const usersByRoom = new Map();
  for (const t of TENANT_SEED) {
    const user = await tx.user.create({
      data: {
        nama: t.nama,
        email: t.email,
        password: tenantPassword,
        noHp: t.noHp,
        noKtp: t.noKtp,
        role: 'PENGHUNI',
        tanggalMasuk: new Date(year, monthIndex, 5),
        durasiSewa: t.durasiSewa,
        tanggalJatuhTempo: 5,
        lastActivityAt: now,
      },
    });
    usersByRoom.set(t.room, { user, meta: t });
  }

  const fasilitasMap = new Map();
  for (const f of FACILITY_SEED) {
    const record = await tx.fasilitas.create({ data: f });
    fasilitasMap.set(f.namaFasilitas, record);
  }

  const roomsByCode = new Map();
  for (const r of ROOM_SEED) {
    const occupant = usersByRoom.get(r.nomorKamar);
    const kamar = await tx.kamar.create({
      data: {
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
      const facility = fasilitasMap.get(fName);
      if (facility) {
        await tx.kamarFasilitas.create({
          data: { kamarId: kamar.id, fasilitasId: facility.id },
        });
      }
    }
  }

  for (const [roomCode, { user, meta }] of usersByRoom.entries()) {
    const kamar = roomsByCode.get(roomCode);
    const kodeInvoice = `INV-${year}${mm}-${roomCode}`;
    const isPaid = meta.statusTagihan === 'LUNAS';
    const hasSubmitted = meta.statusTagihan !== 'BELUM_BAYAR';

    const tagihan = await tx.tagihan.create({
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
          create: [{ keterangan: `Sewa Kamar ${roomCode} (${monthLabel})`, jumlah: kamar.hargaDasar }],
        },
        log: {
          create: [
            {
              aksi: 'BUAT_TAGIHAN',
              statusLama: '-',
              statusBaru: 'BELUM_BAYAR',
              keterangan: `Tagihan ${kodeInvoice} dibuat`,
              actorId: adminId,
            },
            ...(hasSubmitted
              ? [{
                  aksi: 'UPLOAD_BUKTI',
                  statusLama: 'BELUM_BAYAR',
                  statusBaru: 'MENUNGGU_VERIFIKASI',
                  keterangan: `Penghuni mengunggah bukti via ${meta.metodeBayar}`,
                  actorId: user.id,
                }]
              : []),
            ...(isPaid
              ? [{
                  aksi: 'SETUJUI_LUNAS',
                  statusLama: 'MENUNGGU_VERIFIKASI',
                  statusBaru: 'LUNAS',
                  keterangan: 'Pembayaran diverifikasi lunas oleh admin',
                  actorId: adminId,
                }]
              : []),
            ...(meta.statusTagihan === 'DITOLAK'
              ? [{
                  aksi: 'TOLAK_BUKTI',
                  statusLama: 'MENUNGGU_VERIFIKASI',
                  statusBaru: 'DITOLAK',
                  keterangan: meta.note || 'Bukti ditolak admin',
                  actorId: adminId,
                }]
              : []),
          ],
        },
      },
    });

    if (isPaid) {
      await tx.transaksiKeuangan.create({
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

  const einstein = usersByRoom.get('A').user;
  const steven = usersByRoom.get('B').user;
  const galileo = usersByRoom.get('D').user;
  await tx.komplain.createMany({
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
        respondedAt: now,
      },
    ],
  });

  await tx.transaksiKeuangan.createMany({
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

export async function resetDemoData() {
  return prisma.$transaction(async (tx) => {
    for (const model of DELETE_ORDER) {
      await tx[model].deleteMany();
    }

    const adminPassword = await import('bcryptjs').then((m) => m.default.hash('pemilik123', 10));
    const admin = await tx.user.create({
      data: {
        nama: 'Bu Kos',
        email: 'pemilik@kostku.id',
        password: adminPassword,
        noHp: '081234567890',
        role: 'ADMIN',
        lastActivityAt: new Date(),
      },
    });

    await seedResetData(tx, admin.id);

    return {
      admin,
      tenants: await tx.user.findMany({
        where: { role: 'PENGHUNI' },
        select: { id: true, nama: true, email: true },
        orderBy: { id: 'asc' },
      }),
    };
  });
}
