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

        {/* TODO: ganti placeholdernya pake <img src="/assets/..." alt="..." /> */}
        <div className="lp-hero-visual" aria-hidden="true">
          <div className="img-placeholder tall">Gambar</div>
          <div className="img-placeholder">Gambar</div>
        </div>
      </div>
    </section>
  );
}