import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { usePageTransition } from "../../components/PageTransitionContext";
import { NightOceanBackground } from "./components/NightOceanBackground";
import { AuthHeader } from "./components/sections/AuthHeader";
import { AuthLoginSection } from "./components/sections/AuthLoginSection";
import { AuthRegisterWizardSection } from "./components/sections/AuthRegisterWizardSection";
import { AuthResetPasswordSection } from "./components/sections/AuthResetPasswordSection";
import "./authLayout.css";

export type AuthView = "masuk" | "daftar" | "lupa";

export function AuthPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { navigateWithTransition } = usePageTransition();

  const currentView: AuthView =
    location.pathname === "/register"
      ? "daftar"
      : location.pathname === "/reset-password"
        ? "lupa"
        : "masuk";

  const [registeredUser, setRegisteredUser] = useState<string>("");
  const [diving, setDiving] = useState(false);

  useEffect(() => {
    if (currentView === "masuk") document.title = "Masuk ke FishPro";
    else if (currentView === "daftar") document.title = "Buat akun FishPro";
    else document.title = "Lupa kata sandi? – FishPro";
  }, [currentView]);

  const navigateToView = (path: string) => {
    navigate(path);
  };

  return (
    <div className={`auth-stage ${diving ? "diving" : ""}`}>
      <NightOceanBackground diving={diving} />

      <AuthHeader onNavigateHome={() => navigateWithTransition("/onboard")} />

      <main className="auth-stage-main">
        <div className="auth-stage-center">
          <div className="auth-glass-card">
            {currentView === "masuk" && (
              <AuthLoginSection
                onNavigateTo={navigateToView}
                externalLoginUser={registeredUser}
                onDiveStart={() => setDiving(true)}
              />
            )}

            {currentView === "daftar" && (
              <AuthRegisterWizardSection
                onNavigateTo={navigateToView}
                onRegisterSuccess={(username) => setRegisteredUser(username)}
              />
            )}

            {currentView === "lupa" && (
              <AuthResetPasswordSection onNavigateTo={navigateToView} />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
