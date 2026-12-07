interface IsometricFallbackSvgProps {
  isDark: boolean;
  harborWeight: number;
  lighthouseWeight: number;
  faqWeight: number;
  variant?: "onboarding" | "authPanel";
}

/**
 * Fallback 2.5D Isometric SVG jika konteks WebGL tidak tersedia.
 * Menampilkan kapal dari atas (Hero / Masuk), pelabuhan dari atas (Section 2 / Daftar),
 * dan mercusuar pulau karang dari atas (Section 3-4 / Lupa Sandi).
 */
export function IsometricFallbackSvg({
  isDark,
  harborWeight,
  lighthouseWeight,
  faqWeight,
  variant = "onboarding",
}: IsometricFallbackSvgProps) {
  const showLighthouse = lighthouseWeight >= 0.45;
  const showHarbor = !showLighthouse && harborWeight >= 0.45;
  const isAuth = variant === "authPanel";
  const viewW = isAuth ? 800 : 1440;
  const viewH = isAuth ? 900 : 820;
  const skyBg = isDark ? "#051226" : "#0b67a3";
  const gridStroke = isDark ? "rgba(56, 189, 248, 0.14)" : "rgba(186, 230, 253, 0.24)";
  const quayFill = isDark ? "#1e293b" : "#edf2f7";
  const quaySide = isDark ? "#0f172a" : "#94a3b8";

  return (
    <svg
      className={isAuth ? "auth-isometric-canvas" : "hero-art-svg"}
      viewBox={`0 0 ${viewW} ${viewH}`}
      preserveAspectRatio="xMidYMid slice"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <pattern
          id="isoSeaGrid"
          width="180"
          height="76"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-10)"
        >
          <path
            d="M 0 22 Q 45 8 90 22 T 180 22"
            fill="none"
            stroke={gridStroke}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M 0 56 Q 45 70 90 56 T 180 56"
            fill="none"
            stroke={gridStroke}
            strokeWidth="1.5"
            strokeLinecap="round"
            opacity="0.65"
          />
        </pattern>
      </defs>

      <rect width={viewW} height={viewH} fill={skyBg} />
      <rect width={viewW} height={viewH} fill="url(#isoSeaGrid)" />

      {/* Tahap 1: Kapal Nelayan dari Atas (Hero / Masuk) */}
      <g
        style={{
          opacity: showHarbor || showLighthouse ? 0 : 1,
          transition: "opacity 0.55s ease",
        }}
        transform={isAuth ? "translate(205, 420)" : "translate(815, 290)"}
      >
        {/* Bayangan diagonal jatuh ke kanan bawah */}
        <polygon points="85,125 320,25 375,115 160,235" fill="#020817" opacity="0.28" />
        {/* Ombak buritan */}
        <ellipse cx="62" cy="145" rx="70" ry="28" fill="#e0f2fe" opacity="0.18" transform="rotate(-24 62 145)" />
        {/* Lambung kapal merah & bingkai putih */}
        <path
          d="M 45 125 L 220 35 Q 290 12 315 48 Q 285 95 210 135 L 90 185 Z"
          fill="#c8372d"
        />
        <path
          d="M 55 120 L 218 38 Q 275 18 296 46 Q 272 86 204 122 L 96 168 Z"
          fill="#f8fafc"
        />
        <path
          d="M 68 117 L 212 46 Q 258 30 275 49 Q 254 80 198 112 L 104 152 Z"
          fill="#dbeafe"
        />
        {/* Menara rumah kemudi putih + pita jendela */}
        <g transform="translate(105, 58)">
          <rect x="0" y="18" width="76" height="58" rx="14" fill="#f1f5f9" />
          <rect x="6" y="4" width="64" height="44" rx="12" fill="#ffffff" />
          <rect x="4" y="24" width="68" height="12" rx="6" fill={isDark ? "#fde68a" : "#0f1e36"} />
          <circle cx="38" cy="24" r="14" fill="none" stroke="#2563eb" strokeWidth="3" />
          <rect x="74" y="-8" width="16" height="54" rx="4" fill="#f97316" />
        </g>
        {/* Palka & peti ikan */}
        <rect x="195" y="54" width="44" height="28" rx="6" fill="#f8fafc" stroke="#38bdf8" strokeWidth="2" transform="rotate(-25 217 68)" />
        <rect x="242" y="48" width="18" height="14" rx="3" fill="#f97316" transform="rotate(-22 251 55)" />
        <rect x="228" y="68" width="18" height="14" rx="3" fill="#0284c7" transform="rotate(-22 237 75)" />
      </g>

      {/* Tahap 2: Pelabuhan & Dermaga TPI (Onboarding) atau Loket Pendaftaran (Auth Daftar) */}
      <g
        style={{
          opacity: showHarbor ? 1 : 0,
          transition: "opacity 0.55s ease",
        }}
        transform={isAuth ? "translate(30, 345) scale(0.86)" : "translate(520, 105)"}
      >
        {isAuth ? (
          <>
            {/* Dermaga Loket Pendaftaran dari Atas */}
            <polygon points="150,200 790,110 835,345 195,425" fill={quaySide} />
            <polygon points="150,184 790,94 835,329 195,409" fill={quayFill} />
            <line x1="196" y1="408" x2="834" y2="328" stroke="#f97316" strokeWidth="6" />
            {/* Jalur karpet antrean biru */}
            <polygon points="215,295 450,262 465,310 230,342" fill="#1d4ed8" />
            {/* Kios Loket Pendaftaran + kanopi biru & pilon oranye */}
            <rect x="405" y="128" width="210" height="106" rx="16" fill="#f8fafc" />
            <rect x="415" y="185" width="185" height="34" rx="6" fill="#1e3a8a" />
            <rect x="392" y="102" width="236" height="44" rx="12" fill="#1e3a8a" />
            <rect x="425" y="110" width="44" height="22" rx="4" fill="#38bdf8" opacity="0.85" />
            <rect x="485" y="110" width="44" height="22" rx="4" fill="#38bdf8" opacity="0.85" />
            <rect x="545" y="110" width="44" height="22" rx="4" fill="#38bdf8" opacity="0.85" />
            <rect x="635" y="76" width="42" height="135" rx="7" fill="#f97316" />
            {/* Monitor loket & orang mengantre bawa berkas */}
            <rect x="528" y="176" width="38" height="24" rx="4" fill="#061529" stroke="#38bdf8" strokeWidth="2" />
            <circle cx="485" cy="236" r="11" fill="#f97316" />
            <circle cx="380" cy="268" r="11" fill="#0284c7" />
            {/* Kapal bersandar menunggu verifikasi */}
            <path d="M 330 430 L 620 390 L 645 458 L 355 492 Z" fill="#0284c7" />
            <rect x="405" y="420" width="60" height="44" rx="9" fill="#ffffff" />
          </>
        ) : (
          <>
            {/* Dermaga beton T-pier di atas laut berombak */}
            <polygon points="300,190 830,105 880,340 350,415" fill={quaySide} />
            <polygon points="300,174 830,89 880,324 350,399" fill={quayFill} />
            {/* Jetty menjorok ke kiri atas laut */}
            <polygon points="105,155 190,140 245,395 160,410" fill={quaySide} />
            <polygon points="105,140 190,125 245,380 160,395" fill={quayFill} />
            <polygon points="180,220 330,196 350,275 200,300" fill={quayFill} />
            <line x1="108" y1="142" x2="162" y2="394" stroke="#f97316" strokeWidth="6" />
            <line x1="352" y1="398" x2="878" y2="323" stroke="#f97316" strokeWidth="6" />
            {/* Gudang Hangar TPI rendah + skylight biru */}
            <rect x="495" y="128" width="245" height="92" rx="14" fill="#ffffff" />
            <rect x="492" y="124" width="251" height="18" rx="6" fill="#1e3a8a" />
            <rect x="520" y="148" width="38" height="22" rx="4" fill="#38bdf8" opacity="0.85" />
            <rect x="572" y="148" width="38" height="22" rx="4" fill="#38bdf8" opacity="0.85" />
            <rect x="624" y="148" width="38" height="22" rx="4" fill="#38bdf8" opacity="0.85" />
            <rect x="676" y="148" width="38" height="22" rx="4" fill="#38bdf8" opacity="0.85" />
            {/* Pos Syahbandar + Pilon Oranye */}
            <rect x="372" y="96" width="96" height="106" rx="16" fill="#f8fafc" />
            <rect x="372" y="132" width="96" height="14" rx="4" fill={isDark ? "#fde68a" : "#0f1e36"} />
            <rect x="474" y="72" width="42" height="132" rx="7" fill="#f97316" />
            {/* Dua kapal nelayan bersandar & timbangan IoT */}
            <path d="M 32 195 L 105 140 L 138 335 L 68 375 Z" fill="#c8372d" />
            <rect x="55" y="210" width="44" height="62" rx="10" fill="#ffffff" />
            <path d="M 415 415 L 645 382 L 668 446 L 438 475 Z" fill="#0369a1" />
            <rect x="475" y="405" width="56" height="40" rx="8" fill="#ffffff" />
            <rect x="235" y="210" width="52" height="30" rx="6" fill="#061529" stroke="#38bdf8" strokeWidth="2" />
            <text x="261" y="229" textAnchor="middle" fill="#38bdf8" fontSize="11" fontFamily="monospace" fontWeight="700">
              38.2kg
            </text>
          </>
        )}
      </g>

      {/* Tahap 3 & 4: Pulau Mercusuar dari Atas (Section 3 & 4 / Lupa) */}
      <g
        style={{
          opacity: showLighthouse ? 1 : 0,
          transition: "opacity 0.6s ease",
        }}
        transform={
          isAuth
            ? "translate(195, 385)"
            : faqWeight >= 0.45
              ? "translate(230, 310)"
              : "translate(860, 130)"
        }
      >
        <ellipse cx="210" cy="240" rx="170" ry="95" fill="#475569" opacity="0.88" />
        <ellipse cx="210" cy="222" rx="125" ry="70" fill={quayFill} />
        {/* Sorot cahaya keemasan */}
        <polygon points="185,95 450,30 475,155" fill="#fef08a" opacity={isDark ? "0.28" : "0.16"} />
        <polygon points="185,95 -80,45 -55,170" fill="#fef08a" opacity={isDark ? "0.22" : "0.12"} />
        {/* Rumah jaga putih & pilon oranye */}
        <rect x="240" y="180" width="84" height="58" rx="12" fill="#ffffff" />
        <rect x="255" y="190" width="24" height="16" rx="4" fill="#38bdf8" opacity="0.85" />
        <rect x="285" y="190" width="24" height="16" rx="4" fill="#38bdf8" opacity="0.85" />
        <rect x="330" y="160" width="18" height="65" rx="5" fill="#f97316" />
        {/* Menara mercusuar merah-putih membulat */}
        <polygon points="164,208 212,208 202,98 174,98" fill="#f8fafc" />
        <polygon points="168,180 208,180 206,158 170,158" fill="#c8372d" />
        <polygon points="172,135 204,135 202,115 174,115" fill="#c8372d" />
        <circle cx="188" cy="88" r="14" fill="#fef08a" />
        <polygon points="172,78 204,78 188,58" fill="#c8372d" />
      </g>
    </svg>
  );
}
