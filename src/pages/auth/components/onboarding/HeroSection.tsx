import { usePageTransition } from "../../../../components/PageTransitionContext";

export function HeroSection() {
  const { navigateWithTransition } = usePageTransition();

  return (
    <section className="hero" id="top" aria-labelledby="hero-title">
      <div className="onboarding-wrap hero-grid">
        <div className="hero-copy" data-parallax data-parallax-speed="0.18">
          <h1 id="hero-title">
            Laporkan hasil tangkapan dari dermaga
          </h1>
          <p className="hero-desc">
            Hasil timbangan masuk ke sistem saat bongkar muat. Kuota kapal dan PNBP dihitung otomatis,
            tanpa rekap kertas.
          </p>
          <div className="hero-cta">
            <button
              type="button"
              className="onboarding-btn pri"
              onClick={() => navigateWithTransition("/register")}
            >
              Daftar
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
