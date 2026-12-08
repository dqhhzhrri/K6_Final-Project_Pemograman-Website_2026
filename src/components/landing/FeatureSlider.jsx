import { useEffect, useState } from 'react';
import { SLIDES, SLIDE_MS } from '../../data/landingContent';

export default function FeatureSlider() {
  const [index, setIndex] = useState(0);

  // Pindah otomatis ke slide berikutnya
  useEffect(() => {
    const timer = setTimeout(() => setIndex((i) => (i + 1) % SLIDES.length), SLIDE_MS);
    return () => clearTimeout(timer);
  }, [index]);

  const slide = SLIDES[index];

  return (
    <section id="about" className="lp-section">
      <div className="lp-container">
        <div className="slider" style={{ '--slide-ms': `${SLIDE_MS}ms` }}>
          <div className="slide-body" key={index}>
            <div>
              <h2>{slide.title}</h2>
              <p>{slide.desc}</p>
              <a href={slide.href} className="k-btn k-btn--primary k-btn--sm">
                Selengkapnya
              </a>
            </div>
            {/* TODO: ganti placeholder dengan gambar tiap slide */}
            <div className="slide-visual" aria-hidden="true">
              <div className="img-placeholder">Gambar</div>
            </div>
          </div>

          <div className="slide-tabs">
            {SLIDES.map((s, i) => (
              <button
                key={s.tab}
                type="button"
                className={`slide-tab ${i === index ? 'active' : i < index ? 'done' : ''}`}
                onClick={() => setIndex(i)}
              >
                <span className="slide-bar">
                  <span className="slide-fill" />
                </span>
                {s.tab}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}