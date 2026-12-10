# Pembagian Tugas Backend (2 Orang) — KostKu / KostPay

Dokumen ini menjadi panduan pembagian kerja **Tim Backend (2 Orang)** untuk Proyek Akhir Pemrograman Web (**ET234305**) agar beban kerja seimbang (50:50), minim *merge conflict* di Git, menerapkan **Domain-Driven Design (DDD)**, sinkron dengan Frontend di repo ini, serta memenuhi seluruh rubrik penilaian.

---

## 1. Tech Stack & Target Arsitektur

- **Runtime & Framework:** Node.js + Express.js
- **Database & ORM:** Neon PostgreSQL (pooled connection) + Prisma ORM
- **Media Storage:** Supabase Storage (bucket publik `bukti-bayar` & `avatars`)
- **Keamanan:** `bcrypt`, JWT, session idle timeout (15–30 menit), brute-force lockout, RBAC (`ADMIN` / `PENGHUNI`), dan **Admin Approval Key** asinkron
- **Target Performa:** 100 request < 1 detik (connection pooling, DB indexing, query agregasi paralel)
- **Arsitektur DDD (3 Layer Utama + Infrastructure):**
  1. **Presentation / User Interface Layer** (`routes`, `controllers`, `middlewares`, `validators`)
  2. **Application Layer** (`use-cases` / orkestrasi alur bisnis & `prisma.$transaction`)
  3. **Domain Layer** *(heart of software)*: **Domain Pembayaran** & **Domain Transfer** (entities, state machine, business rules, repository interfaces)
  4. **Infrastructure Layer** (implementasi Prisma Repository, Supabase Storage, JWT/Bcrypt, QRIS generator)

---

## 2. Struktur Folder & Kepemilikan File (Anti-Konflik Git)

```text
backend/
├── prisma/
│   ├── schema.prisma               # [BARENG] Tahap 0
│   └── seed.js                     # [BARENG] Tahap 0
└── src/
    ├── app.js                      # [BARENG] Setup Express + daftar route utama
    ├── server.js                   # [BARENG] Entry point server
    ├── presentation/
    │   ├── middlewares/
    │   │   ├── authMiddleware.js       # [DEV 1] JWT + idle timeout
    │   │   ├── roleMiddleware.js       # [DEV 1] RBAC ADMIN / PENGHUNI
    │   │   ├── adminKeyMiddleware.js   # [DEV 1] Validasi Admin Approval Key
    │   │   └── errorHandler.js         # [BARENG] Global error handler
    │   ├── routes/
    │   │   ├── authRoutes.js           # [DEV 1]
    │   │   ├── profileRoutes.js        # [DEV 1]
    │   │   ├── roomRoutes.js           # [DEV 1]
    │   │   ├── facilityRoutes.js       # [DEV 1]
    │   │   ├── tenantRoutes.js         # [DEV 1]
    │   │   ├── complaintRoutes.js      # [DEV 1]
    │   │   ├── reportRoutes.js         # [DEV 1] Dashboard & Laporan
    │   │   ├── billRoutes.js           # [DEV 2] Tagihan & Verifikasi
    │   │   ├── transferRoutes.js       # [DEV 2] Metode bayar, QRIS, Upload bukti
    │   │   └── notificationRoutes.js   # [DEV 2] Notifikasi Owner & Tenant
    │   └── controllers/                # Mengikuti pembagian routes di atas
    ├── application/
    │   ├── auth/                       # [DEV 1]
    │   ├── master/                     # [DEV 1] Kamar, Fasilitas, Penghuni, Komplain
    │   ├── reporting/                  # [DEV 1] Dashboard summary & Laporan
    │   ├── payment/                    # [DEV 2] Create/List/Detail Tagihan & Verifikasi
    │   ├── transfer/                   # [DEV 2] QRIS & Upload Bukti
    │   └── notification/               # [DEV 2] Notifikasi 2 arah
    ├── domain/
    │   ├── payment/                    # [DEV 2] Entity Tagihan, State Machine 4 Status, Rules
    │   ├── transfer/                   # [DEV 2] Value Object QRIS, Validasi Bukti (max 5, 2MB)
    │   └── shared/                     # [DEV 1] Entity/Rules User, Kamar, Fasilitas, Laporan
    └── infrastructure/
        ├── database/prisma.js          # [BARENG] Prisma Client singleton
        ├── security/                   # [DEV 1] jwt, bcrypt, lockout tracker
        ├── storage/supabaseStorage.js  # [DEV 2] Helper upload/delete Supabase (dipakai bareng)
        └── qris/qrisGenerator.js       # [DEV 2] Konversi QRIS statis -> dinamis (EMVCo/CRC16)
```

---

## 3. Tahap 0 — Kerjakan Bareng di Awal (Hari 1, ±2 Jam)

Sebelum memecah branch, **Dev 1 & Dev 2 wajib mengerjakan ini bersama** di branch `main`:

- [ ] Inisialisasi repo/folder backend (`npm init`, Express, Prisma, CORS, dotenv, multer, bcryptjs, jsonwebtoken, `@supabase/supabase-js`).
- [ ] Finalisasi `prisma/schema.prisma` (relasi Induk–Detail `Tagihan -> DetailTagihan`, Many-to-Many `Kamar <-> KamarFasilitas <-> Fasilitas`, `LogTagihan`, `Komplain`, `TransaksiKeuangan`) + jalankan migrasi ke Neon PostgreSQL.
- [ ] Buat `prisma/seed.js` (minimal 1 Admin, beberapa Penghuni, Kamar, Fasilitas, Tagihan dengan variasi status `BELUM_BAYAR`, `MENUNGGU_VERIFIKASI`, `DITOLAK`, `LUNAS`).
- [ ] Sepakati format response JSON standar:
  ```json
  {
    "success": true,
    "message": "Berhasil mengambil data",
    "data": {},
    "meta": { "page": 1, "limit": 10, "total": 25, "totalPages": 3 }
  }
  ```

---

## 4. Tugas Backend Dev 1 — Identitas, Hunian, Komplain & Pelaporan

- **Branch Git:** `be/auth-master-report`
- **Fokus:** Keamanan & autentikasi, master data (M:N + dropdown), komplain, dashboard monitoring, laporan bulanan/tahunan, dan optimasi performa.

### Daftar Tugas & Endpoint

#### A. Autentikasi, Session & Keamanan *(Pengganti `src/services/authService.js`)*
- [ ] `POST /api/auth/login` — Validasi email & password (`bcrypt`), terbitkan JWT, cek role (`ADMIN`/`PENGHUNI`).
- [ ] Terapkan **session idle timeout 15–30 menit** (token/aktivitas kedaluwarsa mengharuskan login ulang).
- [ ] Terapkan **proteksi brute-force** sesuai flowchart:
  - Salah password 3x -> kunci akun 15 menit (`429`/`423`).
  - Jika berulang setelah lockout -> status `BLOCKED_PERMANENT` (hubungi admin).
- [ ] `POST /api/auth/forgot-password` & `POST /api/auth/reset-password` — Alur lupa password (OTP / reset) atau pesan kontak pemilik kos.
- [ ] `GET /api/auth/me` — Mengambil data sesi user aktif beserta info sewa (`rentStart`, `rentMonths`, `dueDay`).
- [ ] **Middleware RBAC & Admin Approval Key** *(prioritas pertama untuk di-merge ke `main` agar dipakai Dev 2)*:
  - `authMiddleware`: verifikasi JWT + cek sesi aktif.
  - `roleMiddleware('ADMIN' | 'PENGHUNI')`: cegah user biasa mengakses endpoint admin meskipun menembak API langsung atau mengganti URL.
  - `adminKeyMiddleware`: validasi *approval key/token* asinkron khusus aksi sensitif admin (verifikasi pembayaran).

#### B. Profil & Foto Avatar *(Pengganti `src/services/profileService.js`)*
- [ ] `GET /api/profile` & `PATCH /api/profile` — Lihat/ubah profil penghuni/pemilik.
- [ ] `POST /api/profile/photo` & `DELETE /api/profile/photo` — Upload/hapus foto profil ke Supabase Storage (menggunakan helper `supabaseStorage.js` dari Dev 2, maks 2 MB).

#### C. Master Data Kamar, Fasilitas (M:N) & Penghuni *(Pengganti `src/services/tenantService.js`)*
- [ ] `GET /api/kamar`, `POST /api/kamar`, `PUT /api/kamar/:id`, `DELETE /api/kamar/:id` — Kelola kamar (`nomorKamar`, `hargaDasar`, `kapasitas`, `terisi`, catatan, daftar fasilitas).
- [ ] `GET /api/fasilitas`, `POST /api/fasilitas`, `DELETE /api/fasilitas/:id` — Master fasilitas + relasi Many-to-Many `KamarFasilitas` (juga dipakai sebagai **dropdown** di FE).
- [ ] `GET /api/penghuni`, `POST /api/penghuni`, `PUT /api/penghuni/:id`, `DELETE /api/penghuni/:id` — Kelola penghuni (nama, email, no HP, KTP, kamar, tanggal masuk, durasi sewa, sisa hari masa sewa, status tunggakan/lunas).

#### D. Komplain Penghuni *(Pengganti `src/services/complaintService.js`)*
- [ ] `GET /api/komplain` (Admin: semua; Penghuni: miliknya sendiri).
- [ ] `POST /api/komplain` (Penghuni kirim komplain).
- [ ] `PATCH /api/komplain/:id/respond` (Admin tanggapi & ubah status `Menunggu` -> `Diproses` -> `Selesai`).
- [ ] `DELETE /api/komplain/:id`.

#### E. Dashboard Monitoring & Laporan Bulanan/Tahunan *(Pengganti `src/services/financeService.js`)*
- [ ] `GET /api/dashboard/summary` — Mengembalikan ringkasan akurat lintas seluruh data di database (bukan hanya 1 halaman pagination):
  - Jumlah tagihan per status (`BELUM_BAYAR`, `MENUNGGU_VERIFIKASI`, `DITOLAK`, `LUNAS`).
  - Total pendapatan lunas, total tunggakan, dan tingkat keterisian kamar.
  - Gunakan `Promise.all` dengan agregasi Prisma (`groupBy`, `aggregate`, `count`).
- [ ] `GET /api/laporan?bulan=&tahun=&search=` — Laporan bulanan & tahunan:
  - **Admin:** melihat seluruh laporan tagihan, pemasukan, pengeluaran, laba, dan data chart 12 bulan.
  - **Penghuni:** **hanya** melihat laporan/riwayat pembayaran miliknya sendiri (cek ownership untuk cegah IDOR).
- [ ] `POST /api/transaksi` & `DELETE /api/transaksi/:id` — Catat transaksi keuangan manual (pemasukan/pengeluaran operasional kos).

#### F. Optimasi & Uji Performa
- [ ] Pastikan index database (`@@index`) terpasang pada kolom filter utama (`status`, `bulan`, `tahun`, `kamarId`, `userId`).
- [ ] Jalankan benchmark **100 request < 1 detik** (menggunakan `autocannon` atau script paralel) dan dokumentasikan hasilnya untuk laporan/demo.

---

## 5. Tugas Backend Dev 2 — Domain Pembayaran, Domain Transfer, Verifikasi & Notifikasi

- **Branch Git:** `be/payment-transfer-notif`
- **Fokus:** Inti proses bisnis (DDD Domain Pembayaran & Domain Transfer), transaksi atomik `prisma.$transaction`, upload Supabase Storage, QRIS, notifikasi 2 arah, dan skenario pengujian.

### Daftar Tugas & Endpoint

#### A. Infrastructure Storage *(Prioritas pertama untuk di-merge ke `main` agar dipakai Dev 1)*
- [ ] Buat `src/infrastructure/storage/supabaseStorage.js` — Fungsi reusable `uploadFile(bucket, file)` dan `deleteFile(bucket, path)` yang mengembalikan URL publik dari Supabase Storage.

#### B. Domain Pembayaran (`src/domain/payment/`) *(Pengganti `src/services/paymentService.js`)*
- [ ] Implementasikan **State Machine 4 Status** di Domain Layer:
  ```text
  BELUM_BAYAR --(upload bukti)--> MENUNGGU_VERIFIKASI --(setujui)--> LUNAS (Final / Read-Only)
                                           |
                                        (tolak)
                                           v
                                        DITOLAK --(upload ulang)--> MENUNGGU_VERIFIKASI
  ```
- [ ] Implementasikan aturan otorisasi domain:
  - Penghuni hanya bisa melihat/membayar tagihan miliknya sendiri.
  - Admin tidak boleh langsung melunasi tagihan yang masih berstatus `BELUM_BAYAR` (tanpa bukti).
  - Tagihan `LUNAS` bersifat *read-only* (tidak bisa diubah/dihapus/diverifikasi ulang).
- [ ] `GET /api/tagihan` — **Endpoint daftar utama (wajib rubrik)** yang mendukung:
  - `?search=` (nama penghuni / nomor kamar / kode invoice)
  - `?status=`, `?bulan=`, `?tahun=` (filter)
  - `?sortBy=` & `?order=asc|desc` (pengurutan)
  - `?page=` & `?limit=` (pagination + metadata total)
- [ ] `GET /api/tagihan/:id` — Detail tagihan lengkap dengan relasi `kamar`, `detailItem` (`DetailTagihan`), dan `log` (`LogTagihan` -> dipetakan ke `history` FE).
- [ ] `POST /api/tagihan` — Membuat tagihan induk sekaligus rincian `DetailTagihan` dan menghitung `totalNominal` otomatis di backend.
- [ ] `PUT /api/tagihan/:id` & `DELETE /api/tagihan/:id` — Khusus Admin saat status masih `BELUM_BAYAR`.

#### C. Domain Transfer (`src/domain/transfer/`) *(Pengganti `src/services/uploadService.js` & `PaymentQRIS.jsx`)*
- [ ] `GET /api/payment-methods` — Mengembalikan pilihan metode bayar (`qris`, `transfer`, `ewallet`, `cash`) + info rekening/e-wallet pemilik (`OWNER_PAYMENT_INFO`, dipakai sebagai dropdown/pilihan dari backend).
- [ ] `GET /api/tagihan/:id/qris` — Mengubah payload **QRIS Statis** kos menjadi **QRIS Dinamis** sesuai `totalNominal` tagihan (berbasis EMVCo + checksum CRC16).
- [ ] `POST /api/tagihan/:id/upload-bukti` — Upload bukti pembayaran:
  - Menerima `multipart/form-data` (field `proofs` / `files` + `method`).
  - Validasi tipe file gambar (`image/*`), **maksimal 2 MB per file**, dan **maksimal 5 gambar** (jika > 5, kembalikan `400` dengan pesan `"Media maksimal 5 gambar."`).
  - Upload ke Supabase Storage (`bukti-bayar`), simpan array URL ke database, ubah status ke `MENUNGGU_VERIFIKASI`, set `paidAt`, dan catat entri ke `LogTagihan` dalam transaksi.

#### D. Verifikasi Pembayaran Asinkron + Transaksi Atomik
- [ ] `PATCH /api/tagihan/:id/verifikasi` — Dilindungi `authMiddleware` + `roleMiddleware('ADMIN')` + `adminKeyMiddleware`, menjalankan **3 aturan bisnis wajib rubrik**:
  1. **Batasi perpindahan status:** Hanya status `MENUNGGU_VERIFIKASI` yang boleh diubah ke `LUNAS` atau `DITOLAK`. Jika masih `BELUM_BAYAR`, tolak dengan `400 Bad Request`.
  2. **Cegah tindakan ganda (Idempotency):** Jika sudah `LUNAS` dan diklik setujui lagi, tolak dengan error `"Tagihan ini sudah diverifikasi lunas sebelumnya"` agar `kamar.terisi` tidak bertambah dua kali.
  3. **Periksa batas data tersimpan:** Untuk aktivasi sewa kamar baru, cek `kamar.terisi < kamar.kapasitas`. Jika penuh (`terisi >= kapasitas`), batalkan transaksi.
- [ ] Bungkus proses persetujuan dalam **`prisma.$transaction`** secara atomik:
  1. Update status `Tagihan` -> `LUNAS` (set `verifiedAt`) atau `DITOLAK` (simpan `catatanAdmin`).
  2. Update `kamar.terisi` (bila aktivasi sewa baru).
  3. Insert riwayat ke `LogTagihan` (`SETUJUI_LUNAS` / `TOLAK_BUKTI`).
  4. Jika salah satu gagal -> **rollback otomatis**.

#### E. Notifikasi 2 Arah *(Pengganti `notificationService.js` & `tenantNotificationService.js`)*
- [ ] `GET /api/notifikasi` — Role-based:
  - **Admin/Pemilik:** Menampilkan antrean tagihan `MENUNGGU_VERIFIKASI` dan komplain `Menunggu`. Begitu diverifikasi, notifikasi pembayaran otomatis hilang dari lonceng Admin.
  - **Penghuni:** Menampilkan status tagihan terkini (`BELUM_BAYAR`, `LUNAS`, `DITOLAK` + alasan) dan balasan komplain.

#### F. Pengujian Positive & Negative Cases (Syarat Pengumpulan)
- [ ] Siapkan koleksi/script uji (Postman/Thunder Client/script) + bukti hasil untuk:
  1. **Positive Case:** Buat tagihan -> generate QRIS -> upload bukti (1–5 gambar) -> Admin setujui -> status `LUNAS`, `verifiedAt` terisi, `LogTagihan` tercatat, notifikasi Admin hilang, Dashboard Penghuni berubah `LUNAS`.
  2. **Negative Case 1 (Status/Batas):** Approve tagihan `BELUM_BAYAR`, upload > 5 gambar / > 2 MB, atau approve kamar saat `terisi == kapasitas` -> ditolak & data tetap utuh.
  3. **Negative Case 2 (Double Submit):** Kirim ulang `PATCH /api/tagihan/:id/verifikasi` pada tagihan `LUNAS` -> ditolak & `kamar.terisi` tidak bertambah ganda.

---

## 6. Sinkronisasi Schema Prisma dengan FE (Wajib Dicek di Tahap 0)

Beberapa field yang dipakai FE saat ini belum tercantum di draf skema awal, pastikan ikut dimasukkan ke `prisma/schema.prisma`:

| Model | Field Tambahan yang Dibutuhkan FE |
|---|---|
| `User` | `noKtp String?`, `avatarUrl String?`, `tanggalMasuk DateTime?`, `durasiSewa Int @default(1)`, `tanggalJatuhTempo Int @default(5)`, `failedLoginAttempts Int @default(0)`, `lockedUntil DateTime?`, `isBlocked Boolean @default(false)` |
| `Kamar` | `catatan String?` |
| `Tagihan` | `tahun Int`, `jatuhTempo DateTime`, `metodeBayar String?`, `buktiBayarUrls String[]` *(mendukung maks 5 gambar)*, `paidAt DateTime?`, `verifiedAt DateTime?` |
| `Komplain` | `id`, `userId`, `deskripsi`, `status`, `tanggapan`, `respondedAt`, `createdAt` |
| `TransaksiKeuangan` | `id`, `deskripsi`, `kategori`, `nominal`, `jenis` (`PEMASUKAN`/`PENGELUARAN`), `tanggal` |

---

## 7. Checklist Kepatuhan Rubrik ET234305

| Syarat Rubrik / Dosen | Penanggung Jawab | Status |
|---|---|---|
| PostgreSQL (Neon) + Prisma, minimal 4 tabel, ERD, migrasi, seed | Bareng (Tahap 0) | [ ] |
| Relasi Induk–Detail (`Tagihan` -> `DetailTagihan`) | Dev 2 | [ ] |
| Relasi Many-to-Many (`Kamar` <-> `KamarFasilitas` <-> `Fasilitas`) | Dev 1 | [ ] |
| Dropdown diambil dari endpoint Backend (`/api/fasilitas`, `/api/kamar`, `/api/payment-methods`) | Dev 1 & Dev 2 | [ ] |
| 3 Aturan Bisnis (status transition, batas kapasitas, anti double-submit) | Dev 2 | [ ] |
| Transaksi atomik `prisma.$transaction` + `LogTagihan` + rollback | Dev 2 | [ ] |
| Endpoint daftar utama dengan `search`, `filter`, `sortBy`, `order`, `page`, `limit` | Dev 2 | [ ] |
| Dashboard Monitoring konsisten lintas pagination | Dev 1 | [ ] |
| Arsitektur DDD (Domain Pembayaran & Domain Transfer) | Dev 2 (core) & Dev 1 | [ ] |
| Admin Approval Asinkron + Approval Key + RBAC | Dev 1 (middleware) & Dev 2 (verifikasi) | [ ] |
| Performa 100 request < 1 detik | Dev 1 (benchmark & tuning) | [ ] |
| Pengujian Positive, Negative & Kesesuaian Dashboard | Dev 2 & Dev 1 | [ ] |
| **Pemahaman Kode Individu (25 Poin)** — *Cross Code Review* berdua sebelum demo | Dev 1 & Dev 2 | [ ] |

---

## 8. Alur Kerja & Timeline Singkat (3 Hari)

1. **Hari 1 Pagi (Bareng):** Selesaikan **Tahap 0** (`schema.prisma`, migrasi Neon, `seed.js`, struktur folder) lalu push ke `main`.
2. **Hari 1 Siang (Sync Cepat):**
   - **Dev 1** selesaikan `authMiddleware`, `roleMiddleware`, `adminKeyMiddleware` dulu -> merge ke `main`.
   - **Dev 2** selesaikan `supabaseStorage.js` dulu -> merge ke `main`.
   - Keduanya `git pull origin main` ke branch masing-masing.
3. **Hari 2 (Paralel Penuh):** Masing-masing selesaikan seluruh endpoint & unit/manual test di branch sendiri.
4. **Hari 3 (Integrasi & Review):**
   - Merge kedua branch ke `main`.
   - Ganti pemanggilan `localStorage` di `src/services/*` Frontend ke `fetch` API Backend.
   - Jalankan tes Positive/Negative Case, tes konsistensi Dashboard, dan load test `< 1 detik`.
   - Lakukan **Cross Code Review** (Dev 1 pelajari `$transaction` & state machine Dev 2; Dev 2 pelajari Auth/RBAC & agregasi Dashboard Dev 1) untuk persiapan tanya-jawab demo.
