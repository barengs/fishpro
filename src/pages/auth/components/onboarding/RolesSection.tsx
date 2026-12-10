import { useEffect, useRef, useState } from "react";
import { usePageTransition } from "../../../../components/layout/usePageTransition";

const ROLE_ITEMS = [
  {
    id: "nahkoda",
    title: "Nahkoda",
    description:
      "Pantau sisa kuota tangkap, hasil timbangan bongkar muat, dan status dokumen kapal.",
    cta: "Masuk sebagai nahkoda",
  },
  {
    id: "pemilik",
    title: "Pemilik Kapal",
    description:
      "Pantau armada yang melaut, perkiraan tagihan PNBP, dan penugasan nahkoda tiap kapal.",
    cta: "Masuk sebagai pemilik kapal",
  },
  {
    id: "pengawas",
    title: "Pengawas Perikanan",
    description:
      "Awasi timbangan dermaga, peringatan kuota kritis, dan verifikasi keaslian laporan.",
    cta: "Masuk sebagai pengawas",
  },
];

export function RolesSection() {
  const { navigateWithTransition } = usePageTransition();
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
      className="roles-scroll-section section-alt"
      id="peran"
      aria-labelledby="peran-title"
    >
      <div className="roles-sticky-stage">
        <div className="onboarding-wrap roles-stage-wrap">
          <div className="section-intro-clean roles-stage-intro">
            <h2 id="peran-title">Tampilan sesuai peran Anda</h2>
          </div>

          <div className="steps" ref={stepsRef}>
            <div className="steps-line" aria-hidden="true" />
            <div className="steps-cols">
              {ROLE_ITEMS.map((role, idx) => {
                const threshold = idx === 0 ? 0.02 : idx === 1 ? 0.34 : 0.68;
                const isRevealed = progress >= threshold;
                const isCurrent =
                  idx === 0
                    ? progress < 0.34
                    : idx === 1
                      ? progress >= 0.34 && progress < 0.68
                      : progress >= 0.68;

                return (
                  <article
                    key={role.id}
                    className={`glass-panel step-card role-step-card ${isRevealed ? "on" : ""} ${
                      isCurrent ? "is-current" : ""
                    }`}
                  >
                    <div className="steps-num">{idx + 1}</div>
                    <h3>{role.title}</h3>
                    <p>{role.description}</p>
                    <button
                      type="button"
                      className="role-link role-step-cta"
                      tabIndex={isRevealed ? 0 : -1}
                      onClick={() => navigateWithTransition("/login")}
                    >
                      {role.cta}
                    </button>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
