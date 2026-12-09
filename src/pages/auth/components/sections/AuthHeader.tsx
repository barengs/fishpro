import { Home, Moon, Sun } from "lucide-react";
import { useTheme } from "../../../../components/theme/useTheme";
import { FishProMark } from "../../../../components/ui/FishProMark";

interface AuthHeaderProps {
  onNavigateHome: () => void;
}

export function AuthHeader({ onNavigateHome }: AuthHeaderProps) {
  const { theme, toggle } = useTheme();
  const isDark = theme === "dark";

  return (
    <div className="hdr">
      <button
        type="button"
        onClick={onNavigateHome}
        className="brand bg-transparent border-0 p-0 cursor-pointer font-inherit text-left"
        aria-label="FishPro"
      >
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white shadow-sm border border-slate-200/80 shrink-0">
          <FishProMark size={30} tone="brand" />
        </span>
        <span>FishPro</span>
      </button>
      <div className="actions">
        <button
          type="button"
          onClick={toggle}
          className="btn-theme-toggle cursor-pointer"
          aria-label={isDark ? "Beralih ke mode terang" : "Beralih ke mode gelap"}
          title={isDark ? "Mode terang" : "Mode gelap"}
        >
          {isDark ? (
            <Sun size={17} strokeWidth={1.8} aria-hidden="true" />
          ) : (
            <Moon size={17} strokeWidth={1.8} aria-hidden="true" />
          )}
        </button>
        <button
          type="button"
          className="btn-outline cursor-pointer"
          onClick={onNavigateHome}
        >
          <Home size={17} strokeWidth={1.8} aria-hidden="true" />
          <span>Beranda</span>
        </button>
      </div>
    </div>
  );
}
