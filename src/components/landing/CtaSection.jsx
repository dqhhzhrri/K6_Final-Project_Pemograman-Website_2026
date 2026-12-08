import { waLink } from '../../data/landingContent';

export default function CtaSection() {
  return (
    <section id="kontak" className="lp-section">
      <div className="lp-container">
        <div className="cta-card">
          {/* TODO: ganti placeholdernya dengan gambar */}
          <div className="img-placeholder" aria-hidden="true">Gambar</div>
          <div>
            <h2 className="cta-title">Siap bikin kos lebih tertata?</h2>
            <p>
              Ngobrol dulu dengan admin kami. Kami bantu dari awal sampai kosmu siap dipakai.
            </p>
            <a
              href={waLink('Halo admin KostKu, saya ingin mulai memakai KostKu.')}
              target="_blank"
              rel="noopener noreferrer"
              className="k-btn k-btn--primary"
            >
              Hubungi Admin
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}