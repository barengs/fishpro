import { Home, Moon, Sun } from "lucide-react";
import { useTheme } from "../../../../components/theme/useTheme";

interface AuthHeaderProps {
  onNavigateHome: () => void;
}

export function AuthHeader({ onNavigateHome }: AuthHeaderProps) {
  const { theme, toggle } = useTheme();
  const isDark = theme === "dark";

  return (
    <header className="auth-hdr">
      <button
        type="button"
        onClick={onNavigateHome}
        className="auth-brand"
        aria-label="FISHPRO, kembali ke Beranda"
      >
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <rect className="bg" width="32" height="32" rx="8" />
          <g className="fg" fill="none" strokeWidth="2" strokeLinecap="round">
            <path d="M7 11c3-2.5 5-2.5 9 0s6 2.5 9 0" />
            <path d="M7 16c3-2.5 5-2.5 9 0s6 2.5 9 0" />
            <path d="M7 21c3-2.5 5-2.5 9 0s6 2.5 9 0" />
          </g>
        </svg>
        <span>FISHPRO</span>
      </button>

      <div className="auth-hdr-actions">
        <button
          type="button"
          onClick={(e) => toggle(e)}
          className="auth-theme-btn"
          aria-label={isDark ? "Beralih ke mode siang" : "Beralih ke mode malam"}
          title={isDark ? "Mode siang" : "Mode malam"}
        >
          {isDark ? (
            <Sun size={17} strokeWidth={1.9} aria-hidden="true" />
          ) : (
            <Moon size={17} strokeWidth={1.9} aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          className="auth-home-btn"
          onClick={onNavigateHome}
        >
          <Home size={16} strokeWidth={1.9} aria-hidden="true" />
          <span>Beranda</span>
        </button>
      </div>
    </header>
  );
}
