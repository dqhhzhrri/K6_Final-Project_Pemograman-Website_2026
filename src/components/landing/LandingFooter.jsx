import { Link } from 'react-router-dom';
import { NAV_LINKS } from '../../data/landingContent';

export default function LandingFooter() {
  return (
    <footer className="lp-footer">
      <div className="lp-container">
        <div className="footer-grid">
          <div>
            <div className="lp-logo">
              <img
                src="/assets/logo.png"
                alt="Logo KostKu"
                className="lp-logo-img lp-logo-img--light"
              />
              <span>KostKu</span>
            </div>
            <p className="footer-tag">Bayar kos jadi gampang, pantau kos jadi tenang.</p>
          </div>

          <nav className="footer-links" aria-label="Tautan footer">
            {NAV_LINKS.map((link) => (
              <a key={link.href} href={link.href}>
                {link.label}
              </a>
            ))}
            <Link to="/login">Masuk</Link>
          </nav>
        </div>

        <div className="footer-copy">
          © 2026 KostKu. Final Project Pemrograman Web, Kelompok 6.
        </div>
      </div>
    </footer>
  );
}