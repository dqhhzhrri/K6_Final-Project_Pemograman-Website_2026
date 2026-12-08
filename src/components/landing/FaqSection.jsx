import { FAQS } from '../../data/landingContent';

export default function FaqSection() {
  return (
    <section id="faq" className="lp-section">
      <div className="lp-container">
        <h2 className="lp-section-title">Pertanyaan yang Sering Ditanyakan</h2>

        <div className="faq-list">
          {FAQS.map((item) => (
            <details key={item.q} className="faq-item">
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}