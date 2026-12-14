# Laporan Proyek Akhir Pemrograman Web (ET234305)

## KostKu! — Sistem Informasi Manajemen Kos Terintegrasi

> **Tagline:** *"Bayar kos jadi gampang, pantau kos jadi tenang."*

---

## 1. Informasi Tim & Kontribusi Anggota

Proyek ini dikembangkan secara kolaboratif dengan pembagian tugas yang terstruktur pada aspek *Frontend*, *Backend*, *Database*, dan *Quality Assurance*:

| No | Nama Lengkap | NRP | Akun GitHub | Peran & Kontribusi Utama |
| --- | --- | --- | --- | --- |
| 1 | **George David Nebore** | 5027221043 | [@daveyurbae](https://github.com/daveyurbae) | Perancangan Database, ERD, Master Data & Reporting API (Backend Dev 1) |
| 2 | **Mey Rosalina** | 5027241004 | [@meyrosa](https://github.com/meyrosa) | Pengembangan frontend untuk Landing Page, Login, dan seluruh modul Penghuni: dashboard tagihan, alur pembayaran multi-metode (QRIS, transfer, e-wallet, tunai) dengan upload bukti, penanganan pembayaran ditolak dengan fitur upload ulang, notifikasi, riwayat, profil, dan komplain. |
| 3 | **Farrel Arteya Kumara** | 5027251020 | [@FarrelKumara15](https://github.com/FarrelKumara15) | Pengembangan Frontend (Halaman Daftar, Detail Tagihan, dan Formulir Aksi) |
| 4 | **Sean Arthur Tamajaya** | 5027251050 | [@minecraftsean321-ops](https://github.com/minecraftsean321-ops) | Mendesain tampilan dan mengembangkan frontend untuk Owner page yang berisi Dashboard page, Keuangan page, Verifikasi page dan Komplain page. Membuat fitur yang berkaitan dengan Owner page seperti tambah pengguna, tambah kamar, catat pemasukan/pengeluaran, tagihan manual dll. Pengerjaan ada di file /pages/owner, /components/owner, /layouts/OwnerLayout.jsx |
| 5 | **D'Qhaizhar Ari Dhiaulhaq** | 5027251083 | [@dqhhzhrri](https://github.com/dqhhzhrri) | Merancang ide produk, Diagram ERD, dan flowchart sistem; mengimplementasikan fitur pembayaran QRIS statis di frontend; serta menyusun dek presentasi proyek. |

---

## 2. Latar Belakang & Perencanaan Produk (Business Model Canvas)

**KostKu (KostPay)** hadir untuk mengatasi permasalahan klasik pengelolaan kos, seperti pencatatan pembayaran yang masih manual, kesulitan memantau penghuni yang menunggak, serta minimnya bukti pembayaran digital yang terorganisir antara pemilik dan penghuni kos.

### Ringkasan Business Model Canvas (BMC)

| Komponen BMC | Detail Perencanaan |
| --- | --- |
| **1. Customer Segments** | • **Pemilik Kos (Target Utama):** Membutuhkan kemudahan penagihan dan rekapitulasi status pembayaran.<br>• **Penghuni Kos (Anak Kos):** Membutuhkan metode bayar praktis dan bukti pembayaran digital.<br>• **Pengelola Kos / Admin:** Membantu operasional banyak kamar kos. |
| **2. Value Propositions** | • Dashboard monitoring status lunas/nunggak secara *real-time* tanpa perlu menagih manual.<br>• Pembayaran fleksibel via QRIS Dinamis/Statis, Transfer Rekening, E-Wallet, atau Tunai dengan unggah bukti digital.<br>• Pengingat jatuh tempo otomatis dan laporan keuangan bulanan/tahunan. |
| **3. Channels** | • Aplikasi Web berbasis browser (responsif tanpa perlu instalasi), grup WhatsApp kos, media sosial, dan komunitas kampus. |
| **4. Customer Relationships** | • Sistem notifikasi dua arah (Pemilik & Penghuni), konfirmasi pembayaran cepat, serta dukungan layanan pelanggan. |
| **5. Revenue Streams** | • Model *Freemium* (gratis hingga 10 kamar), langganan *Pro* (Rp 25.000 – Rp 50.000/bulan untuk kamar tak terbatas & ekspor laporan), serta biaya admin transaksi *payment gateway*. |
| **6. Key Activities** | • Pengembangan dan pemeliharaan aplikasi web, verifikasi bukti bayar, serta edukasi penggunaan bagi pemilik kos. |
| **7. Key Resources** | • Aplikasi Web React, Backend Express & Prisma, Database PostgreSQL, Cloud Storage, serta tim pengembang. |
| **8. Key Partners** | • Pemilik kos sebagai mitra studi kasus, penyedia layanan pembayaran/QRIS, dan komunitas mahasiswa. |
| **9. Cost Structure** | • Biaya infrastruktur *cloud* (Vercel, Neon PostgreSQL, Supabase Storage), waktu pengembangan tim, dan pemasaran organik. |

---

## 3. Arsitektur Sistem & Tech Stack

Aplikasi dibangun menggunakan arsitektur **Client-Server** dengan penerapan pola **Domain-Driven Design (DDD)** pada sisi *backend* untuk memisahkan logika bisnis inti dari infrastruktur dan antarmuka.

### Teknologi yang Digunakan
* **Frontend:** React, Vite, React Router, Fetch API, dan Tailwind CSS.
* **Backend:** Node.js, Express.js (Arsitektur DDD: *Presentation, Application, Domain, Infrastructure*).
* **Database & ORM:** PostgreSQL (Neon) dengan Prisma ORM.
* **Media Storage:** Supabase Storage (penyimpanan bukti pembayaran dan foto profil).
* **Keamanan:** `bcrypt` untuk *hashing* kata sandi, JSON Web Token (JWT), *session idle timeout* (15–30 menit), proteksi *brute-force lockout*, RBAC (`ADMIN` / `PENGHUNI`), serta *Admin Approval Key*.

### Struktur Direktori Proyek

Struktur folder aktual pada repositori proyek (`K6_Final-Project_Pemograman-Website_2026`):

```text
K6_Final-Project_Pemograman-Website_2026/
├── frontend/
│   └── src/
│       ├── assets/
│       │   ├── icons/
│       │   ├── images/
│       │   ├── hero.png
│       │   ├── react.svg
│       │   └── vite.svg
│       ├── components/
│       │   ├── common/
│       │   │   ├── Avatar.jsx
│       │   │   ├── Button.jsx
│       │   │   ├── Navbar.jsx
│       │   │   ├── ProtectedRoute.jsx
│       │   │   ├── RouteErrorPage.jsx
│       │   │   ├── Sidebar.jsx
│       │   │   └── StatusBadge.jsx
│       │   ├── landing/
│       │   │   ├── CtaSection.jsx
│       │   │   ├── DemoSection.jsx
│       │   │   ├── FaqSection.jsx
│       │   │   ├── FeatureSlider.jsx
│       │   │   ├── HeroSection.jsx
│       │   │   ├── LandingFooter.jsx
│       │   │   ├── LandingNavbar.jsx
│       │   │   └── PricingSection.jsx
│       │   ├── owner/
│       │   │   ├── ComplaintCard.jsx
│       │   │   ├── ComplaintDetailModal.jsx
│       │   │   ├── complaintUtils.js
│       │   │   ├── DashboardDetailModal.jsx
│       │   │   ├── FinanceCharts.jsx
│       │   │   ├── NotificationMenu.jsx
│       │   │   ├── PaymentTable.jsx
│       │   │   ├── RoomStatusChart.jsx
│       │   │   ├── SummaryCard.jsx
│       │   │   ├── TransactionHistory.jsx
│       │   │   └── VerificationCard.jsx
│       │   └── tenant/
│       │       ├── BillCard.jsx
│       │       ├── CopyButton.jsx
│       │       ├── PaymentStatusCard.jsx
│       │       ├── RoomInfoCard.jsx
│       │       └── TenantNotification.jsx
│       ├── data/
│       │   └── landingContent.js
│       ├── hooks/
│       │   ├── useKostkuData.js
│       │   └── useProfilePhoto.js
│       ├── layouts/
│       │   ├── AuthLayout.jsx
│       │   ├── OwnerLayout.jsx
│       │   └── TenantLayout.jsx
│       ├── pages/
│       │   ├── auth/
│       │   │   └── Login.jsx
│       │   ├── owner/
│       │   │   ├── ManageBills.jsx
│       │   │   ├── ManageComplaints.jsx
│       │   │   ├── ManageRooms.jsx
│       │   │   ├── ManageTenants.jsx
│       │   │   ├── MonthlyReport.jsx
│       │   │   ├── OwnerDashboard.jsx
│       │   │   └── PaymentVerification.jsx
│       │   ├── tenant/
│       │   │   ├── BillDetail.jsx
│       │   │   ├── Complaint.jsx
│       │   │   ├── PaymentEWallet.jsx
│       │   │   ├── PaymentHistory.jsx
│       │   │   ├── PaymentMethod.jsx
│       │   │   ├── PaymentQRIS.jsx
│       │   │   ├── PaymentTransfer.jsx
│       │   │   ├── Profile.jsx
│       │   │   ├── TenantDashboard.jsx
│       │   │   └── UploadProof.jsx
│       │   └── Landing.jsx
│       ├── services/
│       │   ├── apiClient.js
│       │   ├── authService.js
│       │   ├── complaintService.js
│       │   ├── dataChangeService.js
│       │   ├── demoSeedService.js
│       │   ├── financeService.js
│       │   ├── notificationService.js
│       │   ├── paymentService.js
│       │   ├── profileService.js
│       │   ├── qrisService.js
│       │   ├── tenantNotificationService.js
│       │   ├── tenantService.js
│       │   └── uploadService.js
│       ├── styles/
│       │   ├── auth.css
│       │   ├── global.css
│       │   ├── landing.css
│       │   ├── tailwind.css
│       │   └── tenant.css
│       ├── utils/
│       │   └── format.js
│       ├── App.jsx
│       └── main.jsx
│
└── backend/
    ├── prisma/
    │   ├── migrations/
    │   │   ├── 20261213000000_init/
    │   │   │   └── migration.sql
    │   │   └── migration_lock.toml
    │   ├── schema.prisma
    │   └── seed.js
    ├── scripts/
    │   └── loadTest.js
    ├── src/
    │   ├── application/
    │   │   ├── auth/
    │   │   │   ├── authService.js
    │   │   │   └── profileService.js
    │   │   ├── master/
    │   │   │   ├── complaintService.js
    │   │   │   ├── demoResetService.js
    │   │   │   ├── facilityService.js
    │   │   │   ├── roomService.js
    │   │   │   └── tenantService.js
    │   │   ├── notification/
    │   │   │   └── notificationService.js
    │   │   ├── payment/
    │   │   │   └── billService.js
    │   │   ├── reporting/
    │   │   │   └── reportService.js
    │   │   └── transfer/
    │   │       └── (kosong / siap dikembangkan)
    │   ├── domain/
    │   │   ├── payment/
    │   │   ├── shared/
    │   │   │   └── userPolicy.js
    │   │   └── transfer/
    │   ├── infrastructure/
    │   │   ├── database/
    │   │   │   └── prisma.js
    │   │   ├── qris/
    │   │   ├── security/
    │   │   │   └── jwtService.js
    │   │   └── storage/
    │   │       └── supabaseStorage.js
    │   ├── presentation/
    │   │   ├── controllers/
    │   │   │   ├── authController.js
    │   │   │   ├── billController.js
    │   │   │   ├── complaintController.js
    │   │   │   ├── demoResetController.js
    │   │   │   ├── facilityController.js
    │   │   │   ├── notificationController.js
    │   │   │   ├── profileController.js
    │   │   │   ├── reportController.js
    │   │   │   ├── roomController.js
    │   │   │   └── tenantController.js
    │   │   ├── middlewares/
    │   │   │   ├── adminKeyMiddleware.js
    │   │   │   ├── authMiddleware.js
    │   │   │   ├── errorHandler.js
    │   │   │   ├── rateLimitMiddleware.js
    │   │   │   └── roleMiddleware.js
    │   │   ├── routes/
    │   │   │   ├── authRoutes.js
    │   │   │   ├── billRoutes.js
    │   │   │   ├── complaintRoutes.js
    │   │   │   ├── demoResetRoutes.js
    │   │   │   ├── facilityRoutes.js
    │   │   │   ├── notificationRoutes.js
    │   │   │   ├── profileRoutes.js
    │   │   │   ├── reportRoutes.js
    │   │   │   ├── roomRoutes.js
    │   │   │   └── tenantRoutes.js
    │   │   └── utils/
    │   │       ├── httpError.js
    │   │       └── response.js
    │   ├── app.js
    │   └── server.js
    ├── .env.example
    ├── .gitignore
    ├── package-lock.json
    └── package.json
```

---

## 4. Desain Database & Entity Relationship Diagram (ERD)

Relasi model database direpresentasikan dalam `docs/erd.puml` dan diimplementasikan melalui Prisma ORM dengan entitas utama sebagai berikut:

1. **`User`:** Menyimpan data akun pengguna (`ADMIN` / `PENGHUNI`), informasi identitas (`noKtp`, `avatarUrl`), detail masa sewa (`tanggalMasuk`, `durasiSewa`, `tanggalJatuhTempo`), serta atribut keamanan (`failedLoginAttempts`, `lockedUntil`, `isBlocked`).
2. **`Kamar` & `Fasilitas` (Relasi Many-to-Many):** Dihubungkan melalui tabel pivot `KamarFasilitas` untuk mengelola fasilitas setiap kamar beserta kapasitas dan jumlah keterisian (`terisi`).
3. **`Tagihan` & `DetailTagihan` (Relasi Induk–Detail):** Menyimpan informasi tagihan bulanan penghuni, rincian komponen biaya, metode pembayaran, array URL bukti bayar (maksimal 5 gambar), serta status tagihan.
4. **`LogTagihan`:** Mencatat riwayat audit (*audit trail*) setiap perubahan status tagihan dan tindakan verifikasi admin.
5. **`TransaksiKeuangan`:** Mencatat arus kas pemasukan (otomatis saat tagihan lunas) dan pengeluaran operasional kos.
6. **`Komplain`:** Menyimpan keluhan penghuni beserta status penanganan dan tanggapan dari pemilik kos.

---

## 5. Alur Bisnis Utama & Aturan Domain

### Siklus Status Tagihan (*State Machine*)

Sistem menerapkan 4 status utama pada siklus hidup tagihan:
1. **`BELUM_BAYAR`:** Tagihan diterbitkan; penghuni dapat memilih metode pembayaran (QRIS Dinamis, Transfer Bank, E-Wallet, atau Tunai).
2. **`MENUNGGU_VERIFIKASI`:** Penghuni telah mengunggah bukti pembayaran (`POST /api/tagihan/:id/payment` atau `/upload-bukti`); menunggu peninjauan pemilik kos.
3. **`DITOLAK`:** Bukti pembayaran tidak valid/ditolak oleh pemilik disertai alasan; penghuni dapat mengunggah ulang bukti pembayaran.
4. **`LUNAS`:** Pembayaran disetujui oleh pemilik (`PATCH /api/tagihan/:id/verify`); tagihan bersifat *read-only* dan otomatis tercatat sebagai pemasukan di `TransaksiKeuangan`.

### Aturan Bisnis & Transaksi Atomik (`prisma.$transaction`)
* **Validasi Transisi Status:** Hanya tagihan berstatus `MENUNGGU_VERIFIKASI` yang dapat diverifikasi menjadi `LUNAS` atau `DITOLAK`.
* **Pencegahan Tindakan Ganda (*Idempotency*):** Tagihan yang sudah berstatus `LUNAS` tidak dapat diverifikasi ulang untuk mencegah duplikasi transaksi keuangan atau penambahan kuota kamar ganda.
* **Validasi Batas Kapasitas & Berkas:** Memastikan `kamar.terisi < kamar.kapasitas` saat penempatan penghuni baru, serta membatasi unggahan bukti bayar maksimal **5 file gambar** dengan ukuran maksimal **2 MB/file**.
* **Atomisitas Data:** Proses krusial (seperti verifikasi pembayaran + pembaruan status tagihan + pencatatan `LogTagihan` + pembuatan `TransaksiKeuangan`) dibungkus dalam `prisma.$transaction` sehingga seluruh perubahan akan di-*rollback* otomatis apabila terjadi kegagalan di tengah proses.

---

## 6. Panduan Instalasi & Menjalankan Aplikasi

### Prasyarat
* Node.js versi 18 atau lebih baru.
* PostgreSQL lokal atau akun Neon PostgreSQL.

### Langkah Instalasi

1. **Instalasi Dependensi & Konfigurasi Backend:**
   ```bash
   npm install

   cd backend
   npm install
   cp .env.example .env
   ```
   *(Pastikan variabel `DATABASE_URL`, `JWT_SECRET`, dan kredensial Supabase telah diisi pada file `.env`)*

2. **Migrasi Database, Seeding, & Menjalankan Server Backend:**
   ```bash
   npx prisma generate
   npx prisma migrate dev
   npx prisma db seed
   npm run dev
   ```
   Server Backend akan berjalan pada `http://localhost:3000`.

3. **Menjalankan Aplikasi Frontend:**
   Buka terminal baru pada direktori root proyek, lalu jalankan:
   ```bash
   npm run dev
   ```
   Aplikasi Frontend dapat diakses melalui `http://localhost:5173`.

### Akun Demo Sistem
* **Pemilik Kos (Admin):** `pemilik@kostku.id` / `pemilik123`
* **Penghuni Kos (Tenant):** `einstein@kostku.id` / `penghuni123`

---

## 7. Daftar Endpoint API Utama

| Method | Endpoint | Deskripsi | Akses |
| --- | --- | --- | --- |
| `POST` | `/api/auth/login` | Autentikasi pengguna & penerbitan JWT | Publik |
| `GET` | `/api/dashboard/summary` | Ringkasan metrik kamar, tagihan, & keuangan | Admin |
| `GET` | `/api/tagihan` | Daftar tagihan (mendukung *search, filter, sort, pagination*) | Admin / Penghuni |
| `GET` | `/api/tagihan/:id` | Detail tagihan beserta rincian item & log riwayat | Admin / Penghuni |
| `POST` | `/api/tagihan/:id/qris` | Generate kode QRIS dinamis sesuai nominal tagihan | Penghuni |
| `POST` | `/api/tagihan/:id/payment` | Unggah bukti pembayaran tagihan | Penghuni |
| `PATCH` | `/api/tagihan/:id/verify` | Verifikasi pembayaran (Setujui `LUNAS` / `DITOLAK`) | Admin (+ Approval Key) |
| `GET` | `/api/notifikasi` | Mengambil notifikasi antrean verifikasi & komplain | Admin |
| `GET` | `/api/notifikasi/penghuni` | Mengambil notifikasi status tagihan & balasan komplain | Penghuni |
| `POST` | `/api/master/reset-demo` | Mengatur ulang data demo ke kondisi awal | Admin |

---

## 8. Bukti Pengujian & Evaluasi Sistem

Pengujian dilakukan untuk memvalidasi fungsionalitas utama (*positive case*), penanganan kesalahan dan aturan bisnis (*negative case*), serta konsistensi data antara database dan tampilan antarmuka:

* **Login & Autentikasi (`docs/ss-login.png`):** Pengujian masuk menggunakan role Pemilik dan Penghuni beserta validasi sesi.
  ![Login](docs/ss-login.png)

* **Dashboard Monitoring (`docs/ss-dashboard.png`):** Visualisasi ringkasan pendapatan, status tagihan, dan tingkat keterisian kamar.
  ![Dashboard](docs/ss-dashboard.png)

* **Daftar Data dengan Filter, Search, & Pagination (`docs/ss-list.png`):** Pengujian pencarian nama/nomor kamar, filter status, pengurutan, dan paginasi pada daftar tagihan.
  ![List](docs/ss-list.png)

* **Detail Tagihan & Formulir Aksi (`docs/ss-detail.png`):** Tampilan rincian biaya, riwayat log aktivitas, serta form unggah bukti/verifikasi.
  ![Detail](docs/ss-detail.png)

* **Pengujian Positive Case (`docs/test-positive.png`):** Alur lengkap dari pembuatan tagihan, pembayaran via QRIS/unggah bukti, hingga verifikasi lunas oleh pemilik kos dan pencatatan ke transaksi keuangan.
  ![Positive Case](docs/test-positive.png)

* **Pengujian Negative Case (`docs/test-negative.png`):** Validasi penolakan sistem saat mengunggah lebih dari 5 gambar/ukuran berlebih, verifikasi tagihan yang belum dibayar, atau percobaan verifikasi ganda (*double submit*).
  ![Negative Case](docs/test-negative.png)

* **Kesesuaian Data Dashboard dengan Database (`docs/test-dashboard.png`):** Verifikasi bahwa angka agregasi pada dashboard selalu akurat dan sinkron dengan seluruh record di PostgreSQL lintas halaman paginasi.
  ![Test Dashboard](docs/test-dashboard.png)
