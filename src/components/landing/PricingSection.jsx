import { RiCheckLine } from '@remixicon/react';
import { PLANS, waLink } from '../../data/landingContent';
import { formatRupiah } from '../../utils/format';

export default function PricingSection() {
  return (
    <section id="paket" className="lp-section">
      <div className="lp-container">
        <h2 className="lp-section-title">Harga</h2>
        <p className="lp-section-sub">Mulai gratis, upgrade kapan saja saat kosmu berkembang.</p>

        <div className="plan-grid">
          {PLANS.map((plan) => {
            const free = plan.price === 0;
            return (
              <article key={plan.name} className={`plan-card ${plan.popular ? 'popular' : ''}`}>
                {plan.popular && <span className="plan-ribbon">Populer</span>}
                <h3>{plan.name}</h3>
                <p className="plan-desc">{plan.desc}</p>

                <div className="plan-price">
                  <strong>{free ? 'Gratis' : formatRupiah(plan.price)}</strong>
                  {!free && <span>/bulan per kos</span>}
                </div>

                <ul>
                  {plan.features.map((feature) => (
                    <li key={feature}>
                      <RiCheckLine size={18} />
                      {feature}
                    </li>
                  ))}
                </ul>

                <a
                  href={waLink(`Halo admin KostKu, saya tertarik dengan paket ${plan.name}.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`k-btn k-btn--block ${free ? 'k-btn--outline' : 'k-btn--primary'}`}
                >
                  {free ? 'Daftar Gratis' : 'Pilih Paket'}
                </a>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}