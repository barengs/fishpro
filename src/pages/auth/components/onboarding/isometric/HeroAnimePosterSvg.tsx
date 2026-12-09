interface HeroAnimePosterSvgProps {
  isDark: boolean;
}

/**
 * Pratinjau poster SVG bergaya anime cel-shaded yang super ringan (~2 KB)
 * agar tampilan Hero kapal FISHPRO, langit, matahari/bulan, dan laut langsung
 * tampil instan sebelum WebGL 3D penuh aktif.
 */
export function HeroAnimePosterSvg({ isDark }: HeroAnimePosterSvgProps) {
  const skyTop = isDark ? "#040d1d" : "#5cc4d6";
  const skyMid = isDark ? "#081b38" : "#5cc4d6";
  const cloudPrimary = isDark ? "#13294b" : "#9ae6f0";
  const cloudLight = isDark ? "#1d3b66" : "#d8f6fa";
  const seaBase = isDark ? "#071a33" : "#1b8aa3";
  const waveLine = isDark ? "rgba(125,211,252,0.22)" : "rgba(210,251,245,0.45)";
  const sunFill = isDark ? "#f8fafc" : "#fde047";
  const sunHalo = isDark ? "rgba(147,197,253,0.18)" : "rgba(254,240,138,0.28)";

  return (
    <svg
      className="hero-anime-poster"
      viewBox="0 0 900 1200"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {/* Sky */}
      <rect width="900" height="680" fill={skyTop} />
      <rect y="340" width="900" height="340" fill={skyMid} />

      {/* Hard-edged anime diagonal clouds */}
      <polygon points="80,260 270,170 340,210 190,310" fill={cloudPrimary} />
      <polygon points="560,220 790,115 860,165 650,275" fill={cloudPrimary} />
      <path
        d="M540,420 Q600,365 680,382 Q745,355 815,392 Q860,415 830,445 L535,445 Z"
        fill={cloudLight}
      />
      <path
        d="M90,465 Q145,425 215,438 Q265,418 315,448 L85,468 Z"
        fill={cloudLight}
        opacity="0.85"
      />

      {/* Sun or Moon */}
      <circle cx="440" cy="495" r="105" fill={sunHalo} />
      <circle
        cx="440"
        cy="495"
        r="52"
        fill={sunFill}
        stroke="#112233"
        strokeWidth="4"
      />

      {/* Sea */}
      <rect y="650" width="900" height="550" fill={seaBase} />
      <g stroke={waveLine} strokeWidth="4" fill="none" strokeLinecap="round">
        <path d="M-40,715 Q160,695 360,715 T760,715 T1000,715" />
        <path d="M-20,790 Q200,765 420,790 T860,790" />
        <path d="M-50,875 Q180,850 400,875 T880,875" />
        <path d="M-30,965 Q210,940 450,965 T940,965" />
        <path d="M-40,1060 Q220,1035 460,1060 T950,1060" />
      </g>

      {/* Side-profile FISHPRO cel-shaded fishing boat */}
      <g transform="translate(85, 520)">
        {/* Rigging stay wires */}
        <line x1="210" y1="65" x2="710" y2="270" stroke="#112233" strokeWidth="3.5" />
        <line x1="210" y1="65" x2="68" y2="282" stroke="#112233" strokeWidth="3" />
        <line x1="210" y1="65" x2="295" y2="270" stroke="#112233" strokeWidth="2.5" />

        {/* Main Wooden Mast */}
        <rect
          x="202"
          y="60"
          width="14"
          height="245"
          fill="#78350f"
          stroke="#112233"
          strokeWidth="3.5"
        />

        {/* Indonesian Red-White Flag */}
        <polygon
          points="202,66 112,72 116,90 202,88"
          fill="#dc2626"
          stroke="#112233"
          strokeWidth="3"
        />
        <polygon
          points="202,88 116,90 120,108 202,106"
          fill="#f8fafc"
          stroke="#112233"
          strokeWidth="3"
        />

        {/* Smokestack */}
        <rect
          x="335"
          y="188"
          width="24"
          height="46"
          fill="#1e293b"
          stroke="#112233"
          strokeWidth="3.5"
        />

        {/* Wheelhouse Cabin */}
        <rect
          x="265"
          y="228"
          width="215"
          height="92"
          fill="#e8e6df"
          stroke="#112233"
          strokeWidth="4"
        />
        <rect
          x="252"
          y="218"
          width="240"
          height="16"
          fill="#334155"
          stroke="#112233"
          strokeWidth="3.5"
        />
        {/* Cabin Windows */}
        {[282, 326, 370, 414].map((wx) => (
          <rect
            key={wx}
            x={wx}
            y="248"
            width="30"
            height="32"
            rx="3"
            fill="#1e293b"
            stroke="#112233"
            strokeWidth="3"
          />
        ))}

        {/* Hull (Upper dark teal + lower red-brown waterline + white trim) */}
        <path
          d="M52,290 L500,305 L665,286 L722,256 L662,368 L480,382 L110,378 L58,348 Z"
          fill="#164e63"
          stroke="#112233"
          strokeWidth="4.5"
          strokeLinejoin="round"
        />
        <path
          d="M84,358 L480,368 L652,354 L636,382 L476,396 L112,390 Z"
          fill="#9a3412"
          stroke="#112233"
          strokeWidth="4"
        />
        <path
          d="M54,296 L500,310 L666,292 L716,264"
          fill="none"
          stroke="#f8fafc"
          strokeWidth="5"
          strokeLinecap="round"
        />

        {/* FISHPRO hull text */}
        <text
          x="535"
          y="344"
          fill="#f8fafc"
          fontSize="22"
          fontWeight="800"
          letterSpacing="1.5"
          fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
          transform="rotate(-4 535 344)"
        >
          FISHPRO
        </text>
      </g>
    </svg>
  );
}
