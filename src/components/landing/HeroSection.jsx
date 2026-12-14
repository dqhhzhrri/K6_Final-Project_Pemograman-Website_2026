import { Link } from 'react-router-dom';
import { waLink } from '../../data/landingContent';

export default function HeroSection() {
  return (
    <section id="home" className="lp-hero">
      <div className="lp-container lp-hero-grid">
        <div>
          <h1>Semua tagihan bayar tinggal sekali klik!</h1>
          <p>
            Rapikan semua data penghuni, tagihan, dan laporan kos maupun kontrakan dalam satu
            aplikasi. Gratis.
          </p>
          <div className="lp-hero-actions">
            <Link to="/login" className="k-btn k-btn--primary">
              Masuk
            </Link>
            <a
              href={waLink('Halo admin KostKu, saya ingin bertanya tentang KostKu.')}
              target="_blank"
              rel="noopener noreferrer"
              className="k-btn k-btn--outline"
            >
              Hubungi Admin
            </a>
          </div>
        </div>

        <div className="lp-hero-visual">
          {/* Mockup HP Penghuni */}
          <div className="phone-mockup">
            <div className="phone-notch" />
            <img
              src="/assets/tenant-mobile.png"
              alt="Tampilan Tagihan Penghuni KostKu"
              className="phone-screen"
            />
            <div className="floating-badge">
              <span className="badge-dot" />
              QRIS &amp; Transfer Instan
            </div>
          </div>

          {/* Kartu Ringkasan Pemilik Kos */}
          <div className="hero-summary-card">
            <div className="hero-summary-head">
              <span>Status Bulan Ini</span>
              <span className="hero-summary-pill">90% Lunas</span>
            </div>

            <div className="hero-summary-amount">
              <strong>Rp 17.100.000</strong>
              <span>9 dari 10 kamar terbayar</span>
            </div>

            <div className="hero-summary-list">
              <div className="hero-summary-row">
                <strong>Kamar A-01</strong>
                <span className="status-ok">✓ Dikonfirmasi</span>
              </div>
              <div className="hero-summary-row">
                <strong>Kamar A-02</strong>
                <span className="status-ok">✓ Dikonfirmasi</span>
              </div>
              <div className="hero-summary-row">
                <strong>Kamar B-01</strong>
                <span className="status-wait">Menunggu</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}