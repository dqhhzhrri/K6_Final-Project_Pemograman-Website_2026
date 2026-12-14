export default function SliderVisuals({ index }) {
  // Slide 0: Alasan Beralih ke KostKu (Pantau status kamar dari satu layar)
  if (index === 0) {
    return (
      <div className="sv-card">
        <div className="sv-header">
          <span>Monitoring Kamar — Des 2026</span>
          <span className="sv-badge sv-badge--info">12 Kamar</span>
        </div>
        <div className="sv-grid-2">
          <div className="sv-stat">
            <small>Sudah Lunas</small>
            <strong className="sv-text-green">10 Kamar</strong>
          </div>
          <div className="sv-stat">
            <small>Belum Bayar</small>
            <strong className="sv-text-amber">2 Kamar</strong>
          </div>
        </div>
        <div className="sv-list">
          <div className="sv-row">
            <div>
              <strong>Kamar A-01 · Raka</strong>
              <small>Rp 1.500.000</small>
            </div>
            <span className="sv-pill sv-pill--green">Lunas</span>
          </div>
          <div className="sv-row">
            <div>
              <strong>Kamar B-03 · Dimas</strong>
              <small>Rp 1.650.000</small>
            </div>
            <span className="sv-pill sv-pill--red">Menunggak</span>
          </div>
        </div>
      </div>
    );
  }

  // Slide 1: Fitur KostKu (Bukti digital & konfirmasi satu klik)
  if (index === 1) {
    return (
      <div className="sv-card">
        <div className="sv-header">
          <span>Verifikasi Pembayaran</span>
          <span className="sv-badge sv-badge--amber">Baru Masuk</span>
        </div>
        <div className="sv-payment-box">
          <div className="sv-payment-info">
            <small>Kamar A-04 · Naufal</small>
            <strong>Rp 1.750.000</strong>
            <span className="sv-method">Metode: QRIS Instan · Bukti terlampir ✓</span>
          </div>
          <div className="sv-payment-actions">
            <span className="sv-btn-fake sv-btn-fake--confirm">✓ Konfirmasi Lunas</span>
          </div>
        </div>
      </div>
    );
  }

  // Slide 2: Pembeda dari Web Kos Lain (Pengingat otomatis & laporan bulanan)
  return (
    <div className="sv-card">
      <div className="sv-header">
        <span>Pengingat &amp; Rekap Bulanan</span>
        <span className="sv-badge sv-badge--green">Otomatis</span>
      </div>
      <div className="sv-list">
        <div className="sv-row">
          <div>
            <strong>H-3 Jatuh Tempo · Kamar C-02</strong>
            <small>Pengingat otomatis terkirim ke penghuni</small>
          </div>
          <span className="sv-pill sv-pill--amber">3 Hari Lagi</span>
        </div>
        <div className="sv-row">
          <div>
            <strong>Laporan Kas Desember 2026</strong>
            <small>Pemasukan bersih: Rp 18.450.000</small>
          </div>
          <span className="sv-pill sv-pill--green">Siap Unduh</span>
        </div>
      </div>
    </div>
  );
}