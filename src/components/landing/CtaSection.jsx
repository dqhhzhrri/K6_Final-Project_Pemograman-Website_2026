import { waLink } from '../../data/landingContent';

export default function CtaSection() {
  return (
    <section className="lp-section">
      <div className="lp-container">
        <div className="cta-card">
          {/* Visual Dummy: Simulasi Bantuan Setup Admin */}
          <div className="cta-visual" aria-hidden="true">
            <div className="cta-chat-head">
              <div className="cta-admin-info">
                <span className="cta-avatar">K</span>
                <div>
                  <strong>Admin KostKu</strong>
                  <small>● Online · Respon cepat</small>
                </div>
              </div>
              <span className="cta-tag">Gratis Setup</span>
            </div>

            <div className="cta-chat-body">
              <div className="cta-bubble cta-bubble--user">
                Halo min, kos saya ada 14 kamar, bisa dibantu input datanya?
              </div>
              <div className="cta-bubble cta-bubble--admin">
                Siap! Kirim saja daftar kamar &amp; penghuninya, kami bantu atur sampai siap dipakai 👍
              </div>
            </div>

            <div className="cta-steps">
              <span>✓ Input Data Kamar</span>
              <span>✓ Atur QRIS</span>
              <span>✓ Siap Pakai</span>
            </div>
          </div>

          <div>
            <h2 className="cta-title">Siap bikin kos lebih tertata?</h2>
            <p>
              Ngobrol dulu dengan admin kami. Kami bantu dari awal sampai kosmu siap dipakai.
            </p>
            <a
              href={waLink('Halo admin KostKu, saya ingin dibantu setup kos saya.')}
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