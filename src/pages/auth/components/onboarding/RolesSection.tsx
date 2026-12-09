import { useEffect, useRef, useState } from "react";
import { usePageTransition } from "../../../../components/layout/usePageTransition";

const ROLE_ITEMS = [
  {
    id: "nahkoda",
    tag: "Titik 1 • Nahkoda",
    title: "Nahkoda",
    subtitle: "Nahkoda & awak kapal",
    cta: "Masuk sebagai nahkoda",
    bullets: [
      "Pantau sisa kuota tangkap kapal",
      "Lihat rincian hasil timbangan tiap selesai bongkar muat",
      "Cek nomor izin dan masa berlaku dokumen kapal",
    ],
  },
  {
    id: "pemilik",
    tag: "Titik 2 • Pemilik Kapal",
    title: "Pemilik Kapal",
    subtitle: "Pengusaha & pengelola armada",
    cta: "Masuk sebagai pemilik kapal",
    bullets: [
      "Pantau kapal yang sedang melaut maupun bersandar",
      "Lihat perkiraan tagihan PNBP sebelum pelunasan",
      "Atur penugasan nahkoda untuk tiap kapal",
    ],
  },
  {
    id: "pengawas",
    tag: "Titik 3 • Pengawas Perikanan",
    title: "Pengawas Perikanan",
    subtitle: "Syahbandar & petugas pelabuhan",
    cta: "Masuk sebagai pengawas",
    bullets: [
      "Dapat peringatan saat kuota hampir habis",
      "Pantau berat ikan dari timbangan dermaga",
      "Cek keaslian laporan lewat verifikasi blockchain",
    ],
  },
];

interface WaypointScreenPoint {
  x: number;
  y: number;
  visible: boolean;
}

export function RolesSection() {
  const { navigateWithTransition } = usePageTransition();
  const sectionRef = useRef<HTMLElement>(null);
  const cardRefs = useRef<Array<HTMLElement | null>>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      const sec = sectionRef.current;
      if (!sec) return;
      const rect = sec.getBoundingClientRect();
      const visibleNow =
        rect.top < window.innerHeight * 0.55 && rect.bottom > window.innerHeight * 0.88;
      setInView((prev) => (prev !== visibleNow ? visibleNow : prev));
      const stickySpan = Math.max(1, rect.height - window.innerHeight);
      const p = Math.max(0, Math.min(1, -rect.top / stickySpan));
      const nextIdx = p < 0.36 ? 0 : p < 0.68 ? 1 : 2;
      setActiveIndex((prev) => (prev !== nextIdx ? nextIdx : prev));
    };

    const handleWaypoints = (ev: Event) => {
      const detail = (ev as CustomEvent<{ points?: WaypointScreenPoint[]; visibility?: number }>)
        .detail;
      if (!detail?.points) return;

      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const isMobile = vw <= 920;

      detail.points.forEach((pt, idx) => {
        const el = cardRefs.current[idx];
        if (!el) return;
        const cardW = el.offsetWidth || Math.min(330, vw * 0.84);
        const cardH = el.offsetHeight || 190;

        let tx: number;
        let ty: number;
        if (isMobile) {
          tx = Math.max(16, Math.min(vw - cardW - 16, pt.x - cardW * 0.5));
          ty = Math.max(145, Math.min(vh - cardH - 22, pt.y + 34));
        } else {
          const placeRight = pt.x < vw * 0.54;
          const rawX = placeRight ? pt.x + 30 : pt.x - cardW - 30;
          const rawY = pt.y - cardH * 0.48;
          tx = Math.max(20, Math.min(vw - cardW - 20, rawX));
          ty = Math.max(148, Math.min(vh - cardH - 24, rawY));
        }

        el.style.transform = `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0)`;
      });
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll);
    window.addEventListener("fishpro:role-waypoints", handleWaypoints);
    handleScroll();

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
      window.removeEventListener("fishpro:role-waypoints", handleWaypoints);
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
        </div>

        <div className="roles-pin-layer">
          {ROLE_ITEMS.map((role, idx) => {
            const isActive = inView && idx === activeIndex;
            return (
              <article
                key={role.id}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                className={`glass-panel role-pin-card ${isActive ? "is-active" : ""}`}
                aria-hidden={!isActive}
              >
                <div className="roles-dock-tag">{role.tag}</div>
                <h3>{role.title}</h3>
                <small>{role.subtitle}</small>
                <ul className="role-pin-bullets">
                  {role.bullets.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <button
                  type="button"
                  className="role-link"
                  tabIndex={isActive ? 0 : -1}
                  disabled={!isActive}
                  onClick={() => navigateWithTransition("/login")}
                >
                  {role.cta}
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
