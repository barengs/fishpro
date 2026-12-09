import { useEffect, useRef, useState } from "react";

export function FlowSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const stepsRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const sec = sectionRef.current;
      const st = stepsRef.current;
      if (!sec || !st) return;
      const rect = sec.getBoundingClientRect();
      const stickySpan = Math.max(1, rect.height - window.innerHeight);
      const p = Math.max(0, Math.min(1, -rect.top / stickySpan));
      setProgress(p);
      st.style.setProperty("--p", p.toFixed(3));
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll);
    handleScroll();

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      className="onboarding-section flow-section-showcase"
      id="alur"
      aria-labelledby="alur-title"
    >
      <div className="flow-sticky-stage">
        <div className="onboarding-wrap flow-showcase-wrap">
          <div className="section-intro-clean flow-showcase-intro">
            <h2 id="alur-title">Dari timbangan sampai laporan resmi</h2>
            <p className="lead flow-showcase-lead">
              Aktivitas bongkar muat di dermaga terhubung langsung ke timbangan digital IoT, kuota
              kapal, dan verifikasi data pelabuhan.
            </p>
          </div>

          <div className="steps" id="steps" ref={stepsRef}>
            <div className="steps-line" aria-hidden="true" />
            <div className="steps-cols">
              <div
                className={`glass-panel step-card ${progress >= 0.02 ? "on" : ""} ${
                  progress < 0.34 ? "is-current" : ""
                }`}
              >
                <div className="steps-num">1</div>
                <h3>Timbang saat bongkar muat</h3>
                <p>
                  Berat ikan dari timbangan digital di pelabuhan masuk ke sistem secara otomatis.
                </p>
              </div>
              <div
                className={`glass-panel step-card ${progress >= 0.34 ? "on" : ""} ${
                  progress >= 0.34 && progress < 0.68 ? "is-current" : ""
                }`}
              >
                <div className="steps-num">2</div>
                <h3>Kuota dan PNBP dihitung</h3>
                <p>
                  Sisa kuota diperbarui, dan PNBP dihitung dari berat ikan serta GT kapal.
                </p>
              </div>
              <div
                className={`glass-panel step-card ${progress >= 0.68 ? "on" : ""} ${
                  progress >= 0.68 ? "is-current" : ""
                }`}
              >
                <div className="steps-num">3</div>
                <h3>Data tidak bisa diubah</h3>
                <p>
                  Catatan dikunci dengan blockchain sehingga tidak bisa diubah sepihak dan bisa
                  dicek pengawas maupun pemilik kapal.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
