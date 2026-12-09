interface FishProMarkProps {
  size?: number;
  className?: string;
  /** 'brand' uses royal blue + cyan (for light/white backgrounds), 'onDark' uses white + sky cyan (for blue/dark badges). */
  tone?: "brand" | "onDark";
}

/**
 * Stylized FishPro fish-wave brand mark extracted from the official logo.
 */
export function FishProMark({
  size = 24,
  className,
  tone = "brand",
}: FishProMarkProps) {
  const primary = tone === "onDark" ? "#FFFFFF" : "#1D5EE8";
  const accent = tone === "onDark" ? "#7DD3FC" : "#14A8E8";

  return (
    <svg
      width={size}
      height={size}
      viewBox="4 6 55 34"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {/* Top cyan dorsal fin wave */}
      <path
        d="M14 17.5C21 15 26 7.5 34.5 7.5C40 7.5 43.5 11.2 44.5 14.5C41.5 12.2 38 11 34 11.2C26.5 11.6 21.5 16.5 14 17.5Z"
        fill={accent}
      />
      {/* Main royal-blue fish body & sweeping tail */}
      <path
        d="M5 17.8C10.5 23.5 17 22.8 25.5 18.2C33.5 13.8 44 12.5 57.5 16C51 25.2 43.5 31.2 33.5 32.5C39.5 29.2 45 24.8 49.5 18.8C40.5 17 32.5 18.2 25 22C16.5 26.2 10 25.2 5 17.8Z"
        fill={primary}
      />
      {/* Fish eye */}
      <circle cx="44.2" cy="20.6" r="2.2" fill={accent} />
      {/* Bottom cyan wave */}
      <path
        d="M7.5 36.2C13.5 29 22.5 29.2 30 33.5C37 37.5 44.5 37.5 52.5 30.8C46.5 39.2 37.5 41.2 29 36.8C21.5 32.8 14.5 32.2 7.5 36.2Z"
        fill={accent}
      />
      {/* Lower accent fin wave */}
      <path
        d="M12 37.8C16.5 35 21.5 35.5 26.5 38.5C21.5 37.8 16.5 37.5 12 37.8Z"
        fill={primary}
      />
    </svg>
  );
}
