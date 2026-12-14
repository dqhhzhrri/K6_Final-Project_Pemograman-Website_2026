import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { RiCloseLine, RiMenuLine } from '@remixicon/react';
import { NAV_LINKS } from '../../data/landingContent';

export default function LandingNavbar() {
  const [scrolled, setScrolled] = useState(() => window.scrollY > 20);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className={`lp-nav ${scrolled ? 'scrolled' : ''}`}>
      <div className="lp-nav-inner">
        <a href="#home" className="lp-logo">
          <img
            src="/assets/logo.png"
            alt="Logo KostKu"
            className="lp-logo-img"
          />
          <span>KostKu</span>
        </a>

        <nav className={`lp-links ${open ? 'open' : ''}`} aria-label="Navigasi utama">
          {NAV_LINKS.map((link) => (
            <a key={link.href} href={link.href} onClick={() => setOpen(false)}>
              {link.label}
            </a>
          ))}
        </nav>

        <div className="lp-nav-actions">
          <Link to="/login" className="k-btn k-btn--primary k-btn--sm">
            Masuk
          </Link>
          <button
            type="button"
            className="lp-burger"
            aria-label={open ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <RiCloseLine size={24} /> : <RiMenuLine size={24} />}
          </button>
        </div>
      </div>
    </header>
  );
}