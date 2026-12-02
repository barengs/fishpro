import { useEffect, useRef } from "react";
import { useTheme } from "../../../components/theme/useTheme";

interface AuthOceanArt2DProps {
  currentView: "masuk" | "daftar" | "lupa";
}

/**
 * Ilustrasi 2D SVG panoramik ringan untuk AuthPanelSection.
 * Menggantikan scene Three.js dengan 3 titik adegan yang bergeser halus:
 * - "masuk": Kapal nelayan di laut
 * - "daftar": Dermaga loket pendaftaran & orang-orang mendaftar
 * - "lupa": Mercusuar dengan sorot cahaya berputar
 */
export function AuthOceanArt2D({ currentView }: AuthOceanArt2DProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const sunRef = useRef<SVGGElement | null>(null);
  const moonRef = useRef<SVGGElement | null>(null);
  const nightProgressRef = useRef<number>(isDark ? 1 : 0);

  useEffect(() => {
    const sunEl = sunRef.current;
    const moonEl = moonRef.current;
    if (!sunEl || !moonEl || typeof window === "undefined") return;

    const target = isDark ? 1 : 0;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const applyCelestial = (t: number) => {
      const sunY = t * 360;
      const moonY = (1 - t) * 360;
      const sunOpacity = Math.max(0, 1 - t * 1.35);
      const moonOpacity = Math.max(0, 1 - (1 - t) * 1.35);

      sunEl.setAttribute("transform", `translate(0 ${sunY.toFixed(1)})`);
      sunEl.setAttribute("opacity", sunOpacity.toFixed(3));
      moonEl.setAttribute("transform", `translate(0 ${moonY.toFixed(1)})`);
      moonEl.setAttribute("opacity", moonOpacity.toFixed(3));
    };

    if (reduced) {
      nightProgressRef.current = target;
      applyCelestial(target);
      return;
    }

    let rafId = 0;
    const animateCelestial = () => {
      const current = nightProgressRef.current;
      const next = current + (target - current) * 0.065;
      nightProgressRef.current = next;
      applyCelestial(next);

      if (Math.abs(target - next) > 0.002) {
        rafId = window.requestAnimationFrame(animateCelestial);
      } else {
        nightProgressRef.current = target;
        applyCelestial(target);
      }
    };

    applyCelestial(nightProgressRef.current);
    rafId = window.requestAnimationFrame(animateCelestial);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isDark]);

  return (
    <div
      aria-hidden="true"
      className={`auth-ocean-backdrop auth-ocean-2d ${isDark ? "is-night" : "is-day"}`}
      data-scene-view={currentView}
    >
      <svg
        className="auth-ocean-2d-svg"
        viewBox="0 0 2400 900"
        preserveAspectRatio="xMidYMid slice"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="authSkyDay" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1e64c8" />
            <stop offset="50%" stopColor="#4da3ec" />
            <stop offset="100%" stopColor="#bae6fd" />
          </linearGradient>

          <linearGradient id="authSkyNight" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#040b18" />
            <stop offset="55%" stopColor="#0b1d3d" />
            <stop offset="100%" stopColor="#163567" />
          </linearGradient>

          <linearGradient id="authWaterDay" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0ea5e9" />
            <stop offset="48%" stopColor="#0284c7" />
            <stop offset="100%" stopColor="#075985" />
          </linearGradient>

          <linearGradient id="authWaterNight" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0b2447" />
            <stop offset="100%" stopColor="#050d1c" />
          </linearGradient>

          <radialGradient id="authSunGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fef08a" stopOpacity="0.9" />
            <stop offset="45%" stopColor="#fde047" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#fef9c3" stopOpacity="0" />
          </radialGradient>

          <radialGradient id="authMoonGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#e2e8f0" stopOpacity="0.55" />
            <stop offset="45%" stopColor="#93c5fd" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#93c5fd" stopOpacity="0" />
          </radialGradient>

          <linearGradient id="lighthouseBeamGrad" x1="0" y1="0.5" x2="1" y2="0.5">
            <stop offset="0%" stopColor="#fef3c7" stopOpacity={isDark ? "0.62" : "0.35"} />
            <stop offset="100%" stopColor="#fef3c7" stopOpacity="0" />
          </linearGradient>

          <clipPath id="authSkyClip">
            <rect x="0" y="0" width="2400" height="535" />
          </clipPath>
        </defs>

        {/* Langit Siang + Malam */}
        <rect width="2400" height="545" fill="url(#authSkyDay)" />
        <rect className="auth-sky-night" width="2400" height="545" fill="url(#authSkyNight)" />

        {/* Bintang Malam & Awan Siang */}
        <g className="auth-stars" fill="#e2e8f0">
          <circle cx="240" cy="115" r="1.5" opacity="0.7" />
          <circle cx="460" cy="82" r="1.8" opacity="0.85" />
          <circle cx="710" cy="145" r="1.3" opacity="0.65" />
          <circle cx="990" cy="95" r="1.6" opacity="0.75" />
          <circle cx="1260" cy="135" r="1.4" opacity="0.7" />
          <circle cx="1520" cy="88" r="1.7" opacity="0.85" />
          <circle cx="1790" cy="152" r="1.3" opacity="0.6" />
          <circle cx="2040" cy="98" r="1.8" opacity="0.8" />
          <circle cx="2260" cy="142" r="1.4" opacity="0.7" />
        </g>

        <g className="auth-clouds" fill="#ffffff">
          <ellipse cx="595" cy="245" rx="100" ry="18" />
          <ellipse cx="640" cy="236" rx="60" ry="14" />
          <ellipse cx="1430" cy="252" rx="105" ry="18" />
          <ellipse cx="1475" cy="242" rx="64" ry="14" />
          <ellipse cx="2165" cy="248" rx="105" ry="19" />
          <ellipse cx="2215" cy="238" rx="65" ry="15" />
        </g>

        {/* Burung camar pelabuhan */}
        <g
          className="auth-seagulls"
          fill="none"
          stroke={isDark ? "#94a3b8" : "#f8fafc"}
          strokeWidth="2.2"
          strokeLinecap="round"
          opacity="0.72"
        >
          <path d="M1330 270 Q1340 261 1350 270 Q1360 261 1370 270" />
          <path d="M1385 292 Q1393 285 1401 292 Q1409 285 1417 292" />
        </g>

        {/* Matahari & Bulan (mengikuti cakrawala saat ganti tema) */}
        <g clipPath="url(#authSkyClip)">
          <g ref={sunRef}>
            <circle cx="615" cy="265" r="110" fill="url(#authSunGlow)" />
            <circle cx="615" cy="265" r="26" fill="#fef08a" />
            <circle cx="1450" cy="272" r="110" fill="url(#authSunGlow)" />
            <circle cx="1450" cy="272" r="26" fill="#fef08a" />
            <circle cx="2195" cy="268" r="115" fill="url(#authSunGlow)" />
            <circle cx="2195" cy="268" r="28" fill="#fef08a" />
          </g>
          <g ref={moonRef}>
            <circle cx="615" cy="265" r="105" fill="url(#authMoonGlow)" />
            <circle cx="615" cy="265" r="22" fill="#f1f5f9" />
            <circle cx="1450" cy="272" r="105" fill="url(#authMoonGlow)" />
            <circle cx="1450" cy="272" r="22" fill="#f1f5f9" />
            <circle cx="2195" cy="268" r="110" fill="url(#authMoonGlow)" />
            <circle cx="2195" cy="268" r="24" fill="#f1f5f9" />
          </g>
        </g>

        {/* Pulau & Pesisir Jauh */}
        <path
          d="M0 520 Q280 480 560 512 T1120 498 T1680 512 T2240 496 L2400 505 L2400 545 L0 545 Z"
          fill={isDark ? "#0b1d3a" : "#2e73ba"}
          opacity="0.72"
        />

        {/* Laut */}
        <rect x="0" y="530" width="2400" height="370" fill="url(#authWaterDay)" />
        <rect className="auth-water-night" x="0" y="530" width="2400" height="370" fill="url(#authWaterNight)" />

        {/* Ombak belakang */}
        <g className="auth-wave auth-wave-back" opacity="0.45">
          <path
            d="M0 544 Q120 530 240 544 T480 544 T720 544 T960 544 T1200 544 T1440 544 T1680 544 T1920 544 T2160 544 T2400 544 T2640 544 L2640 900 L0 900 Z"
            fill={isDark ? "#102a52" : "#38bdf8"}
          />
        </g>

        {/* ============================================================
            ADEGAN 1 (KIRI - LUPA SANDI): MERCUSUAR & SOROT CAHAYA
            ============================================================ */}
        <g transform="translate(260, 260)">
          {/* Sorot cahaya berputar */}
          <g className="auth-lighthouse-beam" transform="translate(140, 82)">
            <polygon points="0,-6 320,-58 320,46" fill="url(#lighthouseBeamGrad)" />
            <polygon points="0,-6 -320,-58 -320,46" fill="url(#lighthouseBeamGrad)" opacity="0.65" />
          </g>
          {/* Batu karang */}
          <path d="M20 330 Q80 285 140 296 Q200 282 260 330 Z" fill="#334155" />
          <rect x="86" y="286" width="108" height="18" rx="3" fill="#94a3b8" />
          {/* Menara bergaris merah putih */}
          <polygon points="104,286 176,286 164,102 116,102" fill="#f8fafc" />
          <polygon points="108,240 172,240 169,200 111,200" fill="#dc2626" />
          <polygon points="113,164 167,164 165,126 115,126" fill="#dc2626" />
          {/* Pintu & jendela */}
          <rect x="131" y="256" width="18" height="30" rx="9" fill="#1e293b" />
          <rect x="135" y="140" width="10" height="14" rx="2" fill="#fde68a" />
          <rect x="135" y="212" width="10" height="14" rx="2" fill="#fde68a" />
          {/* Balkon & ruang lentera */}
          <rect x="106" y="96" width="68" height="10" rx="2" fill="#1e293b" />
          <rect x="118" y="64" width="44" height="32" rx="3" fill="#dbeafe" opacity="0.65" />
          <circle cx="140" cy="80" r="11" fill="#fef08a" />
          <polygon points="112,64 168,64 140,34" fill="#dc2626" />
          <line x1="140" y1="34" x2="140" y2="16" stroke="#1e293b" strokeWidth="3" />
        </g>

        {/* ============================================================
            ADEGAN 2 (TENGAH - REGISTER): JEMBATAN PELABUHAN, LOKET & PERAHU
            ============================================================ */}
        <g>
          {/* Jembatan Akses Pelabuhan (menyambung dari kiri ke dermaga utama) */}
          <g>
            {/* Tiang pancang jembatan menembus hingga dasar laut */}
            <rect x="810" y="570" width="14" height="360" fill="#1e293b" />
            <rect x="900" y="570" width="14" height="360" fill="#1e293b" />
            <rect x="990" y="570" width="14" height="360" fill="#1e293b" />
            {/* Palang penguat tiang jembatan */}
            <line x1="824" y1="590" x2="900" y2="625" stroke="#0f172a" strokeWidth="4" opacity="0.55" />
            <line x1="914" y1="590" x2="990" y2="625" stroke="#0f172a" strokeWidth="4" opacity="0.55" />

            {/* Dek jembatan pelabuhan (sejajar dengan lantai dermaga y=553) */}
            <rect x="760" y="553" width="290" height="20" fill="#475569" />
            <rect x="760" y="553" width="290" height="6" fill="#94a3b8" />

            {/* Pagar & tiang pengaman jembatan pelabuhan */}
            <rect x="772" y="527" width="270" height="3.5" rx="1.5" fill="#cbd5e1" />
            <rect x="772" y="540" width="270" height="2.5" rx="1" fill="#94a3b8" />
            <rect x="790" y="525" width="5" height="28" fill="#64748b" />
            <rect x="838" y="525" width="5" height="28" fill="#64748b" />
            <rect x="886" y="525" width="5" height="28" fill="#64748b" />
            <rect x="934" y="525" width="5" height="28" fill="#64748b" />
            <rect x="982" y="525" width="5" height="28" fill="#64748b" />
            <rect x="1030" y="525" width="5" height="28" fill="#64748b" />

            {/* Lampu jembatan pelabuhan */}
            <path d="M862 553 L862 464 L884 464" stroke="#cbd5e1" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            <circle cx="884" cy="468" r="6" fill="#fef08a" />

            {/* Gerbang / Portal Dermaga dengan suar */}
            <rect x="944" y="470" width="7" height="83" fill="#1e3a8a" />
            <rect x="1018" y="470" width="7" height="83" fill="#1e3a8a" />
            <rect x="938" y="458" width="93" height="14" rx="3" fill="#1d4ed8" />
            <rect x="954" y="462" width="60" height="6" rx="2" fill="#38bdf8" opacity="0.85" />
            <line x1="984" y1="444" x2="984" y2="458" stroke="#cbd5e1" strokeWidth="2.5" />
            <circle className="auth-register-beacon" cx="984" cy="442" r="3.8" fill="#38bdf8" />

            {/* Peti ikan & pelampung di jembatan */}
            <rect x="896" y="537" width="20" height="16" rx="2" fill="#0284c7" />
            <rect x="918" y="541" width="16" height="12" rx="2" fill="#ea580c" />
            <circle cx="964" cy="536" r="8" fill="none" stroke="#f97316" strokeWidth="4" />
          </g>

          {/* Dermaga Pendaftaran (menyambung dari daratan ke laut) */}
          <g transform="translate(1045, 385)">
            {/* Tiang pancang dermaga (menembus hingga dasar laut) */}
            <rect x="70" y="185" width="16" height="360" fill="#1e293b" />
            <rect x="195" y="185" width="16" height="360" fill="#1e293b" />
            <rect x="320" y="185" width="16" height="360" fill="#1e293b" />
            <rect x="392" y="185" width="14" height="360" fill="#1e293b" />
            {/* Lantai dermaga */}
            <rect x="0" y="168" width="420" height="22" rx="4" fill="#475569" />
            <rect x="0" y="168" width="420" height="6" rx="2" fill="#94a3b8" />
            {/* Bolder tambat kapal */}
            <rect x="394" y="156" width="10" height="12" rx="2" fill="#1e293b" />
            <rect x="392" y="154" width="14" height="4" rx="1.5" fill="#64748b" />

            {/* Lampu dermaga */}
            <path d="M368 168 L368 48 L342 48" stroke="#cbd5e1" strokeWidth="4" fill="none" strokeLinecap="round" />
            <circle cx="342" cy="52" r="7" fill="#fef08a" />

            {/* Kios / Loket Pendaftaran */}
            <rect x="48" y="106" width="145" height="62" rx="4" fill="#1e3a8a" />
            <rect x="43" y="102" width="155" height="9" rx="3" fill="#e2e8f0" />
            <rect x="61" y="42" width="8" height="60" fill="#1e293b" />
            <rect x="173" y="42" width="8" height="60" fill="#1e293b" />
            <rect x="39" y="34" width="164" height="12" rx="3" fill="#1e40af" />
            {/* Monitor loket beranimasi */}
            <rect className="auth-register-screen" x="101" y="76" width="38" height="26" rx="2" fill="#38bdf8" />
            <line x1="107" y1="84" x2="133" y2="84" stroke="#e0f2fe" strokeWidth="2" strokeLinecap="round" />
            <line x1="107" y1="91" x2="125" y2="91" stroke="#bae6fd" strokeWidth="2" strokeLinecap="round" />

            {/* Petugas di belakang meja */}
            <g className="auth-officer-nod">
              <circle cx="85" cy="74" r="9" fill="#f5d0a9" />
              <rect x="75" y="84" width="20" height="18" rx="4" fill="#1d4ed8" />
            </g>

            {/* Pendaftar 1 (membawa berkas) */}
            <g className="auth-person-bob">
              <circle cx="232" cy="96" r="10" fill="#f5d0a9" />
              <rect x="222" y="108" width="20" height="36" rx="5" fill="#ea580c" />
              <rect x="223" y="144" width="8" height="24" rx="3" fill="#1e293b" />
              <rect x="233" y="144" width="8" height="24" rx="3" fill="#1e293b" />
              {/* Berkas pendaftaran */}
              <rect x="209" y="114" width="14" height="18" rx="2" fill="#ffffff" />
            </g>

            {/* Pendaftar 2 (mengantre) */}
            <g className="auth-person-bob-delayed">
              <circle cx="294" cy="98" r="10" fill="#e2b48a" />
              <rect x="284" y="110" width="20" height="34" rx="5" fill="#0f766e" />
              <rect x="285" y="144" width="8" height="24" rx="3" fill="#1e293b" />
              <rect x="295" y="144" width="8" height="24" rx="3" fill="#1e293b" />
            </g>
          </g>

          {/* Perahu Nelayan Bersandar di Ujung Dermaga */}
          <g className="auth-register-boat">
            {/* Tali tambat ke bolder */}
            <path d="M1444 544 Q1465 562 1488 552" stroke="#cbd5e1" strokeWidth="2" fill="none" />
            <g transform="translate(1468, 488)">
              <ellipse cx="64" cy="74" rx="58" ry="6" fill="#040b17" opacity="0.24" />
              {/* Tiang lampu perahu */}
              <line x1="62" y1="8" x2="62" y2="38" stroke="#e2e8f0" strokeWidth="2.8" strokeLinecap="round" />
              <circle cx="62" cy="7" r="3" fill={isDark ? "#fde047" : "#f59e0b"} />
              {/* Kabin kecil */}
              <rect x="44" y="28" width="38" height="22" rx="3" fill="#f8fafc" />
              <rect x="42" y="25" width="42" height="5" rx="2" fill="#1e3a8a" />
              <rect x="52" y="33" width="22" height="9" rx="2" fill={isDark ? "#fde68a" : "#1e293b"} opacity="0.9" />
              {/* Lambung perahu */}
              <path d="M8 50 L122 50 L108 72 L22 72 Z" fill="#0284c7" />
              <path d="M8 50 L122 50 L118 57 L12 57 Z" fill="#f8fafc" />
            </g>
          </g>
        </g>

        {/* ============================================================
            ADEGAN 3 (KANAN - LOGIN): KAPAL NELAYAN DI LAUT
            ============================================================ */}
        <g className="auth-ship-bob">
          <g transform="translate(1820, 440)">
            <ellipse cx="115" cy="126" rx="108" ry="10" fill="#040b17" opacity="0.28" />
            {/* Tiang & radar */}
            <line x1="108" y1="6" x2="108" y2="56" stroke="#e2e8f0" strokeWidth="4" strokeLinecap="round" />
            <line x1="88" y1="24" x2="128" y2="24" stroke="#e2e8f0" strokeWidth="3" strokeLinecap="round" />
            <circle cx="108" cy="5" r="4" fill={isDark ? "#fde047" : "#f59e0b"} />
            {/* Kabin */}
            <rect x="78" y="46" width="68" height="36" rx="4" fill="#ffffff" />
            <rect x="75" y="41" width="74" height="8" rx="3" fill="#1e3a8a" />
            <rect x="87" y="54" width="22" height="13" rx="2" fill={isDark ? "#fde68a" : "#1e293b"} opacity="0.9" />
            <rect x="115" y="54" width="22" height="13" rx="2" fill={isDark ? "#fde68a" : "#1e293b"} opacity="0.9" />
            {/* Lambung kapal */}
            <path d="M18 82 L212 82 L190 120 L38 120 Z" fill="#c8372d" />
            <path d="M18 82 L212 82 L206 94 L24 94 Z" fill="#f8fafc" />
            <path d="M30 120 L196 120" stroke="#bae6fd" strokeWidth="2.5" opacity="0.65" />
          </g>
        </g>

        {/* Ombak tengah & depan */}
        <g className="auth-wave auth-wave-mid" opacity="0.65">
          <path
            d="M0 582 Q130 564 260 582 T520 582 T780 582 T1040 582 T1300 582 T1560 582 T1820 582 T2080 582 T2340 582 T2600 582 L2600 900 L0 900 Z"
            fill={isDark ? "#0d254a" : "#0284c7"}
          />
        </g>
        <g className="auth-wave auth-wave-front" opacity="0.88">
          <path
            d="M0 626 Q150 610 300 626 T600 626 T900 626 T1200 626 T1500 626 T1800 626 T2100 626 T2400 626 T2700 626 L2700 900 L0 900 Z"
            fill={isDark ? "#071732" : "#075985"}
          />
        </g>
      </svg>
    </div>
  );
}
