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
  ![Image](docs/ss-login.png)

* **Dashboard Monitoring (`docs/ss-dashboard.png`):** Visualisasi ringkasan pendapatan, status tagihan, dan tingkat keterisian kamar.
  ![Image](docs/ss-dashboard.png)

* **Daftar Data dengan Filter, Search, & Pagination (`docs/ss-list.png`):** Pengujian pencarian nama/nomor kamar, filter status, pengurutan, dan paginasi pada daftar tagihan.
  ![Image](docs/ss-list.png)

* **Detail Tagihan & Formulir Aksi (`docs/ss-detail.png`):** Tampilan rincian biaya, riwayat log aktivitas, serta form unggah bukti/verifikasi.
  ![image](docs/ss-detail.png)
  
  ![Image](docs/ss-detail2.png)
  
  ![Image](docs/ss-detail3.png)

  ![Image](docs/ss-detail4.png)
  
- **Video Demo Pengujian Sistem End-to-End (`public/Video_demo.mp4`):**
  * **Pengujian Positive Case:** Alur lengkap dari pembuatan tagihan, pembayaran via QRIS/unggah bukti, hingga verifikasi lunas oleh pemilik kos dan pencatatan ke transaksi keuangan.
  * **Pengujian Negative Case:** Validasi penolakan sistem saat mengunggah lebih dari 5 gambar/ukuran berlebih, verifikasi tagihan yang belum dibayar, atau percobaan verifikasi ganda (*double submit*).
  * **Kesesuaian Data Dashboard dengan Database:** Verifikasi bahwa angka agregasi pada dashboard selalu akurat dan sinkron dengan seluruh record di PostgreSQL lintas halaman paginasi.

  <video src="https://github.com/dqhhzhrri/K6_Final-Project_Pemograman-Website_2026/raw/main/public/Video_demo.mp4" controls="controls" style="max-width: 100%;"></video>

  ▶️ [Tonton Video Demo Pengujian (`public/Video_demo.mp4`)](public/Video_demo.mp4)


## 9. Kajian Teknis & Evaluasi Arsitektur Backend

Bagian ini mendokumentasikan analisis teknis mendalam terhadap keputusan desain arsitektur *backend* KostKu (yang di-*deploy* terpisah antara Frontend di Vercel dan Backend Express di Railway dengan Neon PostgreSQL dan Supabase Storage) dalam menghadapi skenario *edge case*, keamanan aplikasi web, optimasi performa database, serta reliabilitas operasional *cloud*.

### 9.1 Integritas Data, *Race Condition*, dan Atomisitas Pembayaran
* **Studi Kasus Evaluasi:** Ketika penghuni mengunggah bukti pembayaran dan pemilik kos melakukan verifikasi, bagaimana mekanisme *backend* mencegah satu tagihan terbayar/diverifikasi dua kali (*double payment / race condition*) serta menjamin perubahan pada tabel `Tagihan`, `LogTagihan`, `TransaksiKeuangan`, dan status kamar terjadi secara atomik (*all-or-nothing*)?
* **Solusi Arsitektur:**
  1. **Database Transaction (`prisma.$transaction`) untuk Atomisitas (ACID):** Seluruh mutasi lintas tabel saat verifikasi pembayaran—yakni memperbarui status `Tagihan` menjadi `LUNAS`, mencatat jejak audit ke `LogTagihan`, membuat entri pemasukan baru pada `TransaksiKeuangan`, serta memicu notifikasi—dibungkus di dalam satu blok interaktif `await prisma.$transaction(async (tx) => { ... })`. Apabila terjadi kegagalan jaringan, *constraint error*, atau *exception* di tengah eksekusi, PostgreSQL melakukan **rollback** otomatis ke kondisi awal sehingga tidak pernah terjadi data menggantung (*partial update*).
  2. **State-Machine Guard & Optimistic Concurrency Control:** Sebelum transaksi dijalankan, `billService.js` memvalidasi bahwa status tagihan wajib berada pada posisi `MENUNGGU_VERIFIKASI` (untuk verifikasi admin) atau `BELUM_BAYAR`/`DITOLAK` (untuk unggah bukti penghuni). Jika dua *request* verifikasi masuk secara bersamaan dalam milidetik yang sama, pembaruan bersyarat (*conditional update* dengan klausa `where: { id: billId, status: 'MENUNGGU_VERIFIKASI' }`) memanfaatkan *row-level lock* PostgreSQL sehingga hanya *request* pertama yang berhasil memodifikasi baris data, sedangkan *request* kedua ditolak dengan HTTP `409 Conflict` / `400 Bad Request`.

### 9.2 Keamanan Otorisasi (BOLA / IDOR) Antar-Peran
* **Studi Kasus Evaluasi:** Apabila seorang pengguna masuk sebagai **Penghuni A**, lalu memanipulasi parameter ID pada URL (`GET /api/tagihan/:id`) atau *request body* (`POST /api/komplain`) menggunakan ID milik **Penghuni B**, lapisan validasi apa yang mencegah serangan *Broken Object Level Authorization* (BOLA / IDOR)?
* **Solusi Arsitektur (*Defense-in-Depth*):**
  1. **Stateless Identity Extraction via JWT (`authMiddleware.js`):** Identitas pengguna (`userId` dan `role`) tidak pernah diambil dari parameter URL maupun `req.body` yang dapat dimanipulasi klien, melainkan diekstrak secara eksklusif dari *payload* JWT terverifikasi yang disematkan ke objek `req.user`.
  2. **Role-Based Access Control & Admin Approval Key (`roleMiddleware.js` & `adminKeyMiddleware.js`):** Seluruh *endpoint* administratif (verifikasi pembayaran, manajemen kamar, penghuni, dan laporan keuangan) dilindungi oleh pemeriksaan peran `ADMIN` serta validasi *Admin Approval Key* tambahan untuk aksi finansial krusial.
  3. **Ownership Scoping pada Level Query Database:** Pada *endpoint* yang dapat diakses penghuni (`/api/tagihan`, `/api/komplain`, `/api/notifikasi/penghuni`), *service layer* selalu mengunci filter pencarian dengan `userId: req.user.id`. Permintaan akses terhadap ID milik penghuni lain otomatis tertolak dengan HTTP `403 Forbidden` atau `404 Not Found` tanpa membocorkan eksistensi data tersebut.

### 9.3 Pemisahan Lapisan (*Domain-Driven Design* / *Layered Architecture*)
* **Studi Kasus Evaluasi:** Bagaimana alur pemisahan tanggung jawab antara lapisan *Presentation*, *Application*, *Domain*, dan *Infrastructure* pada struktur `backend/src/`, dan seberapa besar dampak perubahan kode apabila ORM Prisma diganti dengan *query builder* lain (seperti Drizzle atau Raw SQL)?
* **Solusi Arsitektur:**
  * **Presentation Layer (`presentation/routes`, `controllers`, `middlewares`):** Menangani protokol HTTP, ekstraksi parameter, validasi *middleware*, serta pemformatan respons standar (`response.js` dan `httpError.js`). *Controller* **tidak mengimpor** instans `prisma` secara langsung.
  * **Application Layer (`application/auth`, `master`, `payment`, `reporting`, `notification`):** Mengorkestrasi alur kasus penggunaan (*use-case*) bisnis seperti perhitungan rekap laporan dan alur verifikasi tagihan.
  * **Domain Layer (`domain/payment`, `domain/shared/userPolicy.js`):** Memuat aturan kebijakan inti (*domain invariants*) seperti validasi kelayakan pengguna dan aturan transisi status yang bebas dari ketergantungan *framework* eksternal.
  * **Infrastructure Layer (`infrastructure/database/prisma.js`, `security/jwtService.js`, `storage/supabaseStorage.js`):** Mengenkapsulasi komunikasi ke PostgreSQL, signing JWT, dan unggah berkas ke Supabase Storage. Apabila ORM diganti di masa depan, modifikasi terisolasi pada lapisan *Infrastructure / Repository* tanpa merombak validasi rute di *Presentation* maupun logika bisnis di *Application/Domain*.

### 9.4 Performa Query & Pencegahan *N+1 Problem* pada Dashboard & Laporan
* **Studi Kasus Evaluasi:** Bagaimana strategi *query* pada `/api/dashboard/summary` dan `/api/laporan` menghindari *N+1 query problem* serta mencegah lonjakan konsumsi memori Node.js saat data `TransaksiKeuangan` dan `Tagihan` bertambah besar?
* **Solusi Arsitektur:**
  1. **Database-Level Aggregation (`aggregate` & `groupBy`):** Kalkulasi total pemasukan, total pengeluaran, maupun distribusi status tagihan dan okupansi kamar tidak ditarik seluruhnya ke memori Node.js untuk dihitung memakai `.reduce()` / `.filter()`, melainkan dieksekusi langsung di mesin PostgreSQL menggunakan `prisma.transaksiKeuangan.aggregate({ _sum: ... })` dan `prisma.tagihan.groupBy(...)`.
  2. **Relational Eager Loading (`include` / `select`) & Parallel Execution (`Promise.all`):** Data relasional (seperti tagihan beserta profil penghuni dan nomor kamar) dimuat dalam satu kueri SQL teroptimasi untuk mencegah *looping query* (*N+1*), sementara metrik independen pada ringkasan dashboard dijalankan secara paralel menggunakan `Promise.all([...])` guna memangkas latensi respons, disertai *pagination* (`skip` dan `take`) untuk daftar transaksi panjang.

### 9.5 Arsitektur *Upload* Bukti Pembayaran & Mitigasi *Ephemeral Filesystem*
* **Studi Kasus Evaluasi:** Platform *cloud container* seperti Railway memiliki *filesystem* lokal yang bersifat *ephemeral* (file di disk lokal hilang setiap kali container *restart* atau *redeploy*). Bagaimana arsitektur unggah bukti pembayaran dan foto profil KostKu menjamin persistensi berkas?
* **Solusi Arsitektur:**
  * Backend dikonfigurasi dengan batas *payload* (`express.json({ limit: '5mb' })`) serta validasi ketat pada tipe MIME gambar dan ukuran maksimal **2 MB/file** (maksimal 5 gambar per tagihan).
  * Berkas gambar tidak disimpan ke disk lokal server Railway, melainkan diteruskan melalui modul `infrastructure/storage/supabaseStorage.js` menuju **Supabase Storage** (*persistent object storage*). Database PostgreSQL hanya menyimpan URL referensi berkas tersebut di kolom array bukti pembayaran pada `Tagihan` dan `avatarUrl` pada `User`, sehingga container backend tetap 100% *stateless* dan berkas aman dari kehilangan saat *redeploy*.

### 9.6 Desain Skema Database & Integritas Historis Data Keuangan
* **Studi Kasus Evaluasi:** Jika penghuni A menempati Kamar 101 dengan tarif Rp1.500.000/bulan selama 6 bulan, lalu pada bulan ke-7 ia *checkout* dan pemilik kos menaikkan tarif Kamar 101 menjadi Rp1.750.000/bulan untuk penghuni baru B, bagaimana skema database menjaga agar riwayat tagihan dan laporan pemasukan 6 bulan pertama tidak ikut berubah?
* **Solusi Arsitektur:**
  1. **Controlled Denormalization (*Price Snapshot*):** Tabel `Tagihan`, `DetailTagihan`, dan `TransaksiKeuangan` menyimpan salinan nominal (*snapshot*) harga yang berlaku pada saat tagihan diterbitkan/dibayar, bukan bergantung secara dinamis pada kolom harga terkini di tabel `Kamar`. Kenaikan tarif kamar di masa depan hanya memengaruhi tagihan baru setelah perubahan tarif dilakukan.
  2. **Lifecycle Status & Soft-Deactivation (`User` & `Kamar`):** Ketika penghuni *checkout*, catatan `User` tidak dihapus secara fisik (*hard delete*) agar integritas referensial (*foreign key*) dengan `Tagihan`, `LogTagihan`, `TransaksiKeuangan`, dan `Komplain` tetap utuh. Sistem memperbarui status hunian pengguna dan mengurangi nilai keterisian kamar (`kamar.terisi`) sehingga kamar kembali tersedia bagi penghuni baru tanpa menghapus jejak audit penghuni lama.

### 9.7 Keamanan HTTP, *Rate Limiting*, dan Manajemen Error Terpusat
* **Studi Kasus Evaluasi:** Bagaimana *backend* melindungi *endpoint* publik (`/api/auth/login`) dari serangan *brute-force* serta memastikan `errorHandler` menerjemahkan galat Prisma tanpa membocorkan *stack trace* atau struktur skema database di *production*?
* **Solusi Arsitektur:**
  * **Security Headers & Multi-Layer Brute-Force Protection:** Middleware `helmet()` mengamankan header respons HTTP, dipadukan dengan `rateLimitMiddleware.js` untuk membatasi frekuensi permintaan per IP serta atribut `failedLoginAttempts`, `lockedUntil`, dan `isBlocked` pada model `User` untuk mengunci sementara akun yang mengalami percobaan masuk gagal berulang kali.
  * **Centralized Error Mapping (`errorHandler.js` & `httpError.js`):** Seluruh pengecualian *asynchronous* diteruskan ke `errorHandler` terpusat yang memetakan kode galat database (seperti duplikasi data unik menjadi HTTP `409 Conflict` dan data tidak ditemukan menjadi HTTP `404 Not Found`) ke format JSON terstandar, serta menyembunyikan rincian `err.stack` maupun pesan mentah SQL saat berjalan pada lingkungan `production`.

### 9.8 Siklus Hidup Tagihan & Pemulihan Bukti Bayar Ditolak (`DITOLAK`)
* **Studi Kasus Evaluasi:** Bagaimana sistem mencegah pembuatan tagihan ganda untuk periode yang sama serta memulihkan alur pembayaran apabila bukti transfer penghuni ditolak oleh pemilik kos?
* **Solusi Arsitektur:**
  * **Period Uniqueness Guard:** Penerbitan tagihan memvalidasi kombinasi identitas penghuni dan periode penagihan sehingga satu penghuni tidak dapat memiliki dua tagihan aktif untuk bulan/tahun yang sama.
  * **In-Place Recovery State Machine:** Ketika pemilik menolak bukti pembayaran, sistem memperbarui baris `Tagihan` yang sama dari `MENUNGGU_VERIFIKASI` menjadi `DITOLAK` (disertai catatan penolakan di `LogTagihan` dan notifikasi ke penghuni) **tanpa** menerbitkan ID tagihan baru. Antarmuka penghuni kembali membuka akses unggah bukti pada tagihan tersebut; setelah bukti baru diunggah, status kembali menjadi `MENUNGGU_VERIFIKASI` dalam satu siklus audit tagihan yang utuh.

### 9.9 Manajemen Siklus Hidup Token & Pencabutan Sesi Instan (*Token Revocation*)
* **Studi Kasus Evaluasi:** Pada arsitektur terpisah antara Vercel (`https://kosku-seven-chi.vercel.app`) dan Railway (`up.railway.app`), bagaimana mekanisme penyimpanan token menangani risiko XSS/CSRF dan mencabut akses secara instan apabila akun penghuni diblokir atau *checkout* sebelum masa berlaku JWT habis?
* **Solusi Arsitektur:**
  * **Bearer Token & Session Idle Timeout:** Autentikasi menggunakan header `Authorization: Bearer <token>` (yang menghindari hambatan pembatasan *third-party cookie* lintas domain serta kebal terhadap serangan CSRF bawaan *cookie*), dilengkapi mekanisme *session idle timeout* (15–30 menit) di sisi klien dan sanitasi *input* ketat untuk memitigasi risiko XSS.
  * **Stateful Account Status Check:** Pada setiap permintaan terproteksi, `authMiddleware.js` dan `userPolicy.js` memverifikasi status terkini pengguna (`isBlocked` / status aktif hunian) berdasarkan `userId` dari JWT yang terdekripsi. Apabila akun telah dinonaktifkan atau diblokir oleh pemilik kos, akses langsung ditolak seketika tanpa menunggu waktu kedaluwarsa (`exp`) token berakhir.

### 9.10 Strategi Pengujian & Skenario Uji Negatif (*Negative Test Case*)
* **Studi Kasus Evaluasi:** Bagaimana pengujian memvalidasi ketahanan aturan bisnis dan konsistensi data lintas lapisan API?
* **Solusi Arsitektur:**
  * Pengujian mencakup validasi skema dan logika domain pada *service layer*, pengujian integrasi *endpoint* API menggunakan skrip pengujian beban/integrasi (`backend/scripts/loadTest.js`), serta verifikasi skenario negatif kritis—seperti simulasi percobaan verifikasi ganda secara bersamaan pada satu tagihan, unggah berkas melebihi batas kuota 5 file atau >2 MB, akses lintas peran (`PENGHUNI` memanggil rute `ADMIN`), dan validasi sinkronisasi angka agregasi dashboard terhadap total baris data aktual di PostgreSQL.

### 9.11 Observability, *Health Monitoring*, & Manajemen *Connection Pool* Database
* **Studi Kasus Evaluasi:** Bagaimana *backend* memastikan kesiapan layanan di lingkungan *cloud* (Railway + Neon PostgreSQL) dan mencegah habisnya *connection pool* database (*connection pool exhaustion*)?
* **Solusi Arsitektur:**
  * **Health Monitoring (`GET /api/health`):** Menyediakan *endpoint* pemantauan status layanan (*liveness/readiness probe*) bagi infrastruktur *cloud* untuk memastikan proses Express aktif merespons permintaan dan siap menerima lalu lintas dari *frontend* Vercel dengan konfigurasi CORS (`FRONTEND_URL`) yang tervalidasi ketat.
  * **Singleton Prisma Client (`infrastructure/database/prisma.js`):** Instansiasi `PrismaClient` dikelola menggunakan pola *Singleton* agar seluruh modul *application* dan *controller* berbagi satu *connection pool* terpusat, mencegah pembukaan koneksi berulang yang dapat memicu galat *too many clients* pada layanan serverless PostgreSQL (Neon).
