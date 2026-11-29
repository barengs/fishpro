import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { usePageTransition } from "../../components/PageTransitionContext";
import { useTheme } from "../../components/theme/useTheme";
import { NightOceanBackground } from "./components/NightOceanBackground";
import { Captain } from "./components/Captain";
import { AuthHeader } from "./components/sections/AuthHeader";
import { AuthLoginSection } from "./components/sections/AuthLoginSection";
import { AuthRegisterWizardSection } from "./components/sections/AuthRegisterWizardSection";
import { AuthResetPasswordSection } from "./components/sections/AuthResetPasswordSection";
import {
  useCaptainState,
  type AuthScreenKind,
} from "./hooks/useCaptainState";
import "./authLayout.css";

export type AuthView = "masuk" | "daftar" | "lupa";

export function AuthPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { navigateWithTransition } = usePageTransition();
  const { theme } = useTheme();

  const currentView: AuthView =
    location.pathname === "/register"
      ? "daftar"
      : location.pathname === "/reset-password"
        ? "lupa"
        : "masuk";

  const [registeredUser, setRegisteredUser] = useState<string>("");
  const [registeredNotice, setRegisteredNotice] = useState<string | null>(null);
  const [resetSubScreen, setResetSubScreen] = useState<"forgot" | "reset">("forgot");
  const [diving, setDiving] = useState(false);

  const screenKind: AuthScreenKind =
    currentView === "masuk"
      ? "login"
      : currentView === "daftar"
        ? "register"
        : resetSubScreen;

  const captain = useCaptainState({ screen: screenKind });

  useEffect(() => {
    if (currentView === "masuk") document.title = "Masuk ke FishPro";
    else if (currentView === "daftar") document.title = "Buat akun FishPro";
    else {
      document.title =
        resetSubScreen === "reset"
          ? "Atur kata sandi baru – FishPro"
          : "Lupa kata sandi? – FishPro";
    }
  }, [currentView, resetSubScreen]);

  const navigateToView = (path: string) => {
    if (path !== "/login") {
      setRegisteredNotice(null);
    }
    navigate(path);
  };

  return (
    <div className={`auth-stage ${theme === "light" ? "is-light" : "is-dark"} ${diving ? "diving" : ""}`}>
      <NightOceanBackground diving={diving} />

      <AuthHeader onNavigateHome={() => navigateWithTransition("/onboard")} />

      <main className="auth-stage-main">
        <div className="auth-stage-center">
          <Captain state={captain.state} bubbleText={captain.bubbleText} />

          <div className="auth-glass-card">
            {currentView === "masuk" && (
              <AuthLoginSection
                key={registeredUser || "login"}
                onNavigateTo={navigateToView}
                externalLoginUser={registeredUser}
                statusNotice={registeredNotice}
                onDiveStart={() => setDiving(true)}
                captain={captain}
              />
            )}

            {currentView === "daftar" && (
              <AuthRegisterWizardSection
                onNavigateTo={navigateToView}
                onRegisterSuccess={(username, notice) => {
                  setRegisteredUser(username);
                  setRegisteredNotice(notice || "Akun berhasil dibuat. Silakan masuk.");
                }}
                captain={captain}
              />
            )}

            {currentView === "lupa" && (
              <AuthResetPasswordSection
                onNavigateTo={navigateToView}
                onScreenKindChange={setResetSubScreen}
                onResetSuccess={(notice) => {
                  setRegisteredNotice(notice || "Kata sandi diperbarui. Silakan masuk.");
                }}
                captain={captain}
              />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
