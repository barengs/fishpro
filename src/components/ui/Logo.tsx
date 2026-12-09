import { FishProMark } from "./FishProMark";

interface LogoProps {
  size?: number;
  variant?: "light" | "dark";
}

export function Logo({ size = 36, variant = "light" }: LogoProps) {
  const isDark = variant === "dark";
  return (
    <div className="flex items-center gap-2.5">
      <div
        className="flex items-center justify-center rounded-md shrink-0 bg-white border border-slate-200/80 shadow-xs"
        style={{ width: `${size}px`, height: `${size}px` }}
      >
        <FishProMark size={Math.round(size * 0.88)} tone="brand" />
      </div>
      <span
        className={`font-extrabold text-xl tracking-tight ${
          isDark ? "text-white" : "text-strong"
        }`}
      >
        FISHPRO
      </span>
    </div>
  );
}
