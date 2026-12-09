import { usePageTransition } from "../../../../components/layout/usePageTransition";

export function OnboardingFooter() {
  const { navigateWithTransition } = usePageTransition();

  return (
    <footer className="onboarding-footer">
      <div className="onboarding-wrap">
        <span>
          <b>FishPro</b> · © 2026 Kementerian Kelautan dan Perikanan RI
        </span>
        <button
          type="button"
          onClick={() => navigateWithTransition("/login")}
          className="footer-link"
        >
          Masuk
        </button>
        <button
          type="button"
          onClick={() => navigateWithTransition("/register")}
          className="footer-link"
        >
          Daftar
        </button>
        <button
          type="button"
          onClick={() => navigateWithTransition("/reset-password")}
          className="footer-link"
        >
          Lupa kata sandi
        </button>
      </div>
    </footer>
  );
}
