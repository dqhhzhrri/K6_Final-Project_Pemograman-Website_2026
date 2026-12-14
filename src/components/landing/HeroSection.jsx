import { Link } from 'react-router-dom';
import { waLink } from '../../data/landingContent';

export default function HeroSection() {
  return (
    <section id="home" className="lp-hero">
      <div className="lp-container">
        {/* Bagian Atas: Teks Kiri + Mockup HP Kanan */}
        <div className="lp-hero-grid">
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
            <div className="phone-mockup">
              <div className="phone-notch" />
              <img
                src="/assets/hero-1.png"
                alt="Tampilan Tagihan Penghuni KostKu"
                className="phone-screen"
              />
              <div className="floating-badge">
                <span className="badge-dot" />
                QRIS &amp; Transfer Instan
              </div>
            </div>
          </div>
        </div>

        {/* Bagian Bawah: Mockup Desktop 1 Halaman Penuh */}
        <div className="desktop-mockup">
          <div className="desktop-bar">
            <span className="dot red" />
            <span className="dot yellow" />
            <span className="dot green" />
          </div>
          <img
            src="/assets/hero-2.png"
            alt="Tampilan Dashboard Pemilik KostKu"
            className="desktop-screen"
          />
        </div>
      </div>
    </section>
  );
}