import { useEffect, useRef } from 'react';
import { DEMO_VIDEO_SRC } from '../../data/landingContent';

export default function DemoSection() {
  const videoRef = useRef(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) video.play().catch(() => {});
        else video.pause();
      },
      { threshold: 0.5 }
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  return (
    <section id="demo" className="lp-section">
      <div className="lp-container">
        <h2 className="lp-section-title">Demo Tampilan</h2>
        <p className="lp-section-sub">Lihat bagaimana KostKu bekerja, dari tagihan sampai konfirmasi.</p>

        <div className="demo-frame">
          {DEMO_VIDEO_SRC ? (
            <video
              ref={videoRef}
              src={DEMO_VIDEO_SRC}
              muted
              loop
              playsInline
              controls
              preload="metadata"
            />
          ) : (
            <span className="demo-empty">Video demo akan tampil di sini</span>
          )}
        </div>
      </div>
    </section>
  );
}