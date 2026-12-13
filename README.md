# KostKu

Aplikasi web manajemen kos terintegrasi untuk proses bisnis penagihan dan verifikasi pembayaran kamar. Frontend menggunakan React Router + Fetch API + Tailwind CSS, backend menggunakan Express + Prisma, dan data utama disimpan di PostgreSQL.

Status utama tagihan di backend:

1. `BELUM_BAYAR` — penghuni dapat membayar/memilih metode.
2. `MENUNGGU_VERIFIKASI` — pemilik dapat menyetujui atau menolak.
3. `DITOLAK` — penghuni dapat mengirim ulang bukti.
4. `LUNAS` — tagihan selesai dan dicatat sebagai transaksi keuangan.

Proses inti yang melibatkan banyak perubahan data dibungkus dalam `prisma.$transaction`, yaitu pada penambahan penghuni + penempatan kamar + pembuatan tagihan + `LogTagihan`, verifikasi pembayaran + pembuatan transaksi keuangan, serta reset data demo.

## Struktur

- `src/` — frontend React/Vite.
- `backend/src/` — backend Express layer presentation/application/domain/infrastructure.
- `backend/prisma/schema.prisma` — model PostgreSQL.
- `backend/prisma/seed.js` — data demo.
- `backend/prisma/migrations/` — migrasi awal.
- `docs/erd.puml` — diagram relasi PlantUML.

## ERD

Relasi model Prisma dapat di-render dari `docs/erd.puml`. Model utama: `Kamar`, `Fasilitas`, `KamarFasilitas`, `Tagihan`, `DetailTagihan`, `LogTagihan`, `TransaksiKeuangan`, dan `Komplain`.

## Menjalankan

Prasyarat: Node.js 18+ dan PostgreSQL. Atau gunakan Neon PostgreSQL.

```bash
npm install

cd backend
npm install
cp .env.example .env

npx prisma generate
npx prisma migrate dev
npx prisma db seed
npm run dev
```

Dari root, buka terminal baru untuk frontend:

```bash
npm run dev
```

Frontend berjalan di `http://localhost:5173`, backend di `http://localhost:3000`.

Akun demo:

- Pemilik: `pemilik@kostku.id` / `pemilik123`
- Penghuni: `einstein@kostku.id` / `penghuni123`

## Alur Utama

1. Pemilik melihat dashboard yang membaca data backend: kamar, penghuni, komplain, keuangan, dan tagihan.
2. Penghuni membayar tagihan melalui QRIS/transfer/e-wallet/tunai.
3. Bukti dikirim lewat `POST /api/tagihan/:id/payment`.
4. Pemilik mengonfirmasi lewat `PATCH /api/tagihan/:id/verify`, sistem mencatat log dan transaksi.
5. Dashboard dan laporan mengambil kondisi terbaru dari PostgreSQL.

## API Utama

- `GET /api/tagihan`, `GET /api/tagihan/:id` — pencarian, filter, sort, pagination.
- `POST /api/tagihan/:id/payment` — submit bukti.
- `PATCH /api/tagihan/:id/verify` — verifikasi setuju/tolak.
- `POST /api/tagihan/:id/qris`, `GET /api/tagihan/:id/qris/status`, `POST /api/tagihan/:id/qris/paid` — QRIS.
- `GET /api/notifikasi` — notifikasi pemilik.
- `GET /api/notifikasi/penghuni` — notifikasi penghuni.
- `POST /api/master/reset-demo` — reset database demo.

## Dokumentasi Lanjutan

Pengisian kontribusi anggota dan bukti screenshot tetap tersedia di `template_readme_md.md`; isi template dengan URL GitHub dan gambar di `docs/`.
