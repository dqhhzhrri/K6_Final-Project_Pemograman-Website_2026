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
          <div className="phone-mockup">
            <div className="phone-notch" />
            <img
              src="public/assets/hero-1.png"
              alt="Tampilan Tagihan Penghuni KostKu"
              className="phone-screen"
            />
            {/* Badge melayang biar hidup */}
            <div className="floating-badge">
              <span className="badge-dot" />
              QRIS & Transfer Instan
            </div>
          </div>

          {/* Kotak kanan untuk gambar ke-2 (misal screenshot dashboard owner) */}
          <div className="card-mockup">
            <img
              src="public/assets/hero-2.png"
              alt="Konfirmasi Pembayaran Pemilik Kos"
            />
          </div>
        </div>
      </div>
    </section>
  );
}