// Ganti nomor ini dengan nomor WA admin yang asli (format 62..., tanpa + atau 0 di depan)
export const ADMIN_WA = '6281234567890';

export function waLink(message) {
  return `https://wa.me/${ADMIN_WA}?text=${encodeURIComponent(message)}`;
}

// Taruh video di public/assets/demo.mp4 lalu isi: '/assets/demo.mp4'
export const DEMO_VIDEO_SRC = '/Video_demo.mp4';

export const NAV_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'About Us', href: '#about' },
  { label: 'Demo', href: '#demo' },
  { label: 'Pilih Paket', href: '#paket' },
  { label: 'F.A.Q', href: '#faq' },
];

export const SLIDE_MS = 6000; // lama tiap slide (ms)

export const SLIDES = [
  {
    tab: 'Alasan Beralih ke KostKu',
    title: 'Berhenti menagih manual, pantau semuanya dari satu layar',
    desc: 'Tidak perlu lagi mencatat di buku dan menagih satu per satu. Status lunas dan belum bayar tiap kamar langsung terlihat di dashboard.',
    href: '#faq',
  },
  {
    tab: 'Fitur KostKu',
    title: 'Bayar mudah, bukti digital, konfirmasi satu klik',
    desc: 'Penghuni bisa bayar lewat QRIS, transfer, e-wallet, atau tunai, lalu unggah bukti. Pemilik cukup menekan konfirmasi.',
    href: '#demo',
  },
  {
    tab: 'Pembeda dari Web Kos Lain',
    title: 'Pengingat otomatis dan laporan bulanan yang jelas',
    desc: 'Pantau sisa masa sewa tiap kamar, dapatkan pengingat sebelum jatuh tempo, dan lihat siapa yang menunggak. Semua lewat browser, tanpa instal.',
    href: '#paket',
  },
];

export const PLANS = [
  {
    name: 'Gratis',
    price: 0,
    desc: 'Cocok untuk memulai digitalisasi kos Anda',
    features: [
      '1 kos, maksimal 10 kamar',
      'Dashboard tagihan dan status lunas',
      'Pembayaran QRIS, transfer, cash',
      'Upload dan verifikasi bukti bayar',
    ],
  },
  {
    name: 'Basic',
    price: 25000,
    popular: true,
    desc: 'Pilihan paling populer untuk pemilik mandiri dengan lebih banyak kamar',
    features: [
      '1 kos, maksimal 25 kamar',
      'Semua fitur paket Gratis',
      'Laporan bulanan',
      'Pengingat jatuh tempo dan masa sewa',
    ],
  },
  {
    name: 'Pro',
    price: 40000,
    desc: 'Solusi tepat untuk bisnis kos yang sedang berkembang',
    features: [
      'Kamar tidak terbatas',
      'Semua fitur paket Basic',
      'Ekspor laporan ke Excel',
    ],
  },
  {
    name: 'Pro Max',
    price: 50000,
    desc: 'Kapasitas besar dengan layanan paling lengkap',
    features: [
      'Semua fitur paket Pro',
      'Notifikasi WhatsApp otomatis',
      'Bantuan prioritas via WhatsApp',
    ],
  },
];

export const FAQS = [
  {
    q: 'Apakah KostKu benar-benar gratis?',
    a: 'Ada paket Gratis untuk 1 kos dengan maksimal 10 kamar. Kalau butuh kamar lebih banyak atau fitur tambahan, tersedia paket berlangganan.',
  },
  {
    q: 'Apakah harus menginstal aplikasi?',
    a: 'Tidak. KostKu berjalan di browser, jadi cukup buka tautannya dari ponsel atau laptop.',
  },
  {
    q: 'Bagaimana penghuni membayar?',
    a: 'Penghuni memilih QRIS, transfer bank, e-wallet, atau tunai, lalu mengunggah bukti pembayaran. Pemilik kos kemudian memverifikasinya.',
  },
  {
    q: 'Bagaimana kalau saya kurang paham teknologi?',
    a: 'Tenang, admin kami siap membantu lewat WhatsApp dari awal sampai kosmu siap dipakai.',
  },
  {
    q: 'Apakah ada pengingat jatuh tempo?',
    a: 'Ada. Pemilik dan penghuni bisa melihat sisa masa sewa serta tanggal jatuh tempo, dan pengingat otomatis tersedia di paket tertentu.',
  },
];