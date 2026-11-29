import { usePageTransition } from "../../../../components/PageTransitionContext";

export function HeroSection() {
  const { navigateWithTransition } = usePageTransition();

  return (
    <section className="hero" id="top" aria-labelledby="hero-title">
      <div className="onboarding-wrap hero-grid">
        <div className="hero-copy" data-parallax data-parallax-speed="0.18">
          <h1 id="hero-title" className="rv in">
            Laporkan hasil tangkapan langsung dari dermaga
          </h1>
          <p className="hero-desc rv in" style={{ "--d": "0.1s" } as React.CSSProperties}>
            Begitu ikan ditimbang saat bongkar muat, datanya langsung terekam ke sistem. Sisa kuota kapal
            dan tarif PNBP terhitung seketika tanpa rekap kertas.
          </p>
          <div className="hero-cta rv in" style={{ "--d": "0.2s" } as React.CSSProperties}>
            <button
              type="button"
              className="onboarding-btn pri"
              onClick={() => navigateWithTransition("/register")}
            >
              Daftar akun
            </button>
            <button
              type="button"
              className="hero-link-btn"
              onClick={() => navigateWithTransition("/login")}
            >
              Sudah punya akun? Masuk
            </button>
          </div>
        </div>
        <div aria-hidden="true" />
      </div>
    </section>
  );
}
