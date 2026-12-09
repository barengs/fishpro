import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { ThemeProvider } from "./components/theme";
import { ToastProvider } from "./components/toast";
import { PageTransitionProvider } from "./components/layout/PageTransitionContext";
import { OnboardingPage } from "./pages/auth/OnboardingPage";

const AppShellRoutes = lazy(() =>
  import("./AppShellRoutes").then((m) => ({ default: m.AppShellRoutes })),
);

function PageLoader() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center surface-page">
      <div className="flex flex-col items-center gap-3">
        <div className="w-8 h-8 rounded-full border-2 border-fco-blue/20 border-t-fco-blue animate-spin" />
        <span className="text-xs font-semibold text-soft">
          Memuat halaman...
        </span>
      </div>
    </div>
  );
}

function LenisScrollManager() {
  const location = useLocation();

  useEffect(() => {
    let cleanupFn: (() => void) | undefined;
    let cancelled = false;
    let started = false;

    const startLenis = () => {
      if (cancelled || started) return;
      started = true;
      import("./utils/lenis").then(({ initLenis }) => {
        if (cancelled) return;
        initLenis().then((cleanup) => {
          if (cancelled) cleanup?.();
          else cleanupFn = cleanup;
        });
      });
    };

    const timer = window.setTimeout(startLenis, 1200);
    window.addEventListener("wheel", startLenis, { once: true, passive: true });
    window.addEventListener("touchstart", startLenis, { once: true, passive: true });

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      window.removeEventListener("wheel", startLenis);
      window.removeEventListener("touchstart", startLenis);
      cleanupFn?.();
    };
  }, []);

  // Saat route berpindah (misal Login ke Register), scroll ke atas secara smooth pakai Lenis
  useEffect(() => {
    if (window.scrollY <= 2) return;
    import("./utils/lenis").then(({ lenisScrollTo }) => {
      lenisScrollTo(0, { duration: 0.8 });
    });
  }, [location.pathname]);

  return null;
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <BrowserRouter>
          <PageTransitionProvider>
            <LenisScrollManager />
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route path="/onboard" element={<OnboardingPage />} />
                <Route path="*" element={<AppShellRoutes />} />
              </Routes>
            </Suspense>
          </PageTransitionProvider>
        </BrowserRouter>
      </ToastProvider>
    </ThemeProvider>
  );
}
