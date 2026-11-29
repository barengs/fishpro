import { useEffect, useRef, useState } from "react";

export function FlowSection() {
  const stepsRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      const st = stepsRef.current;
      if (!st) return;
      const b = st.getBoundingClientRect();
      const p = Math.max(0, Math.min(1, (window.innerHeight * 0.8 - b.top) / (b.height * 1.1)));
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
    <section className="onboarding-section" id="alur" aria-labelledby="alur-title">
      <div className="onboarding-wrap">
        <div className="section-intro-clean" data-parallax data-parallax-speed="0.14">
          <h2 id="alur-title" className="rv">
            Dari timbangan sampai laporan resmi
          </h2>
        </div>

        <div className="steps" id="steps" ref={stepsRef}>
          <div className="steps-line" aria-hidden="true" />
          <div className="steps-cols">
            <div
              className={`glass-panel step-card rv ${progress >= 0.04 ? "on" : ""}`}
              data-parallax
              data-parallax-speed="0.08"
            >
              <div className="steps-num">1</div>
              <h3>Timbang saat bongkar muat</h3>
              <p>
                Berat ikan dari timbangan digital di pelabuhan masuk ke sistem secara otomatis.
              </p>
            </div>
            <div
              className={`glass-panel step-card rv ${progress >= 1 / 3 + 0.04 ? "on" : ""}`}
              style={{ "--d": "0.1s" } as React.CSSProperties}
              data-parallax
              data-parallax-speed="0.16"
            >
              <div className="steps-num">2</div>
              <h3>Kuota dan PNBP dihitung</h3>
              <p>
                Sisa kuota diperbarui, dan PNBP dihitung dari berat ikan serta GT kapal.
              </p>
            </div>
            <div
              className={`glass-panel step-card rv ${progress >= 2 / 3 + 0.04 ? "on" : ""}`}
              style={{ "--d": "0.2s" } as React.CSSProperties}
              data-parallax
              data-parallax-speed="0.24"
            >
              <div className="steps-num">3</div>
              <h3>Data tidak bisa diubah</h3>
              <p>
                Catatan dikunci dengan blockchain sehingga tidak bisa diubah sepihak dan bisa dicek
                pengawas maupun pemilik kapal.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
