import { useEffect, useRef, useState } from "react";
import { useTheme } from "../../../../components/theme/useTheme";

/**
 * Ilustrasi 2D SVG ringan untuk halaman onboarding.
 * Mendukung transisi naik-turun matahari/bulan saat berganti tema siang/malam,
 * serta efek menyelam ke bawah laut saat pengguna menggulir ke bawah.
 */
export function HeroOceanArt() {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 768px)").matches : false,
  );
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const sunRef = useRef<SVGGElement | null>(null);
  const moonRef = useRef<SVGGElement | null>(null);
  const nightProgressRef = useRef<number>(isDark ? 1 : 0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(max-width: 768px)");
    const onChange = (event: MediaQueryListEvent) => setIsMobile(event.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const sunEl = sunRef.current;
    const moonEl = moonRef.current;
    if (!sunEl || !moonEl || typeof window === "undefined") return;

    const target = isDark ? 1 : 0;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const applyCelestial = (t: number) => {
      // Kurva halus untuk naik-turun melewati cakrawala (0 = siang, 1 = malam)
      const sunY = t * 340;
      const moonY = (1 - t) * 340;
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

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof window === "undefined") return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      el.style.setProperty("--scroll-dive", "0");
      return;
    }

    let target = 0;
    let current = 0;
    let rafId = 0;

    const readScroll = () => {
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight,
      );
      target = Math.min(1, Math.max(0, window.scrollY / maxScroll));
    };

    const tick = () => {
      current += (target - current) * 0.08;
      el.style.setProperty("--scroll-dive", current.toFixed(4));
      if (Math.abs(target - current) > 0.0005) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        current = target;
        el.style.setProperty("--scroll-dive", current.toFixed(4));
        rafId = 0;
      }
    };

    const onScroll = () => {
      readScroll();
      if (!rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    readScroll();
    current = target;
    el.style.setProperty("--scroll-dive", current.toFixed(4));

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const svgViewBox = isMobile ? "685 0 420 820" : "0 0 1440 820";

  return (
    <div
      ref={wrapRef}
      className={`hero-art-backdrop is-fixed ${isDark ? "is-night" : "is-day"}`}
      aria-hidden="true"
    >
      {/* Lapisan Bawah Laut (muncul perlahan saat scroll ke bawah) */}
      <div className="hero-underwater-layer">
        <svg
          className="hero-art-svg"
          viewBox={svgViewBox}
          preserveAspectRatio="xMidYMid slice"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="underwaterDepthGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isDark ? "#081c3a" : "#0b4f82"} />
              <stop offset="55%" stopColor={isDark ? "#051229" : "#073056"} />
              <stop offset="100%" stopColor="#030a17" />
            </linearGradient>
            <linearGradient id="sunRayGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={isDark ? "#93c5fd" : "#bae6fd"} stopOpacity="0.24" />
              <stop offset="100%" stopColor="#051229" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="underwaterPilingGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0f172a" stopOpacity="0.55" />
              <stop offset="65%" stopColor="#081326" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#020712" stopOpacity="0.82" />
            </linearGradient>
          </defs>

          <rect width="1440" height="820" fill="url(#underwaterDepthGrad)" />

          {/* Sinar cahaya menembus permukaan air */}
          <g className="hero-underwater-rays">
            <polygon points="220,0 380,0 520,820 140,820" fill="url(#sunRayGrad)" opacity="0.55" />
            <polygon points="640,0 820,0 980,820 560,820" fill="url(#sunRayGrad)" opacity="0.45" />
            <polygon points="1040,0 1180,0 1320,820 960,820" fill="url(#sunRayGrad)" opacity="0.4" />
          </g>

          {/* Siluet kawanan ikan 2D berenang pelan */}
          <g className="hero-fish-school" fill={isDark ? "#38bdf8" : "#7dd3fc"} opacity="0.28">
            <g transform="translate(945, 240) scale(1.35)">
              <path d="M0 10 Q18 0 36 10 Q18 20 0 10 M34 10 L44 3 L44 17 Z" />
            </g>
            <g transform="translate(1035, 282) scale(1.08)">
              <path d="M0 10 Q18 0 36 10 Q18 20 0 10 M34 10 L44 3 L44 17 Z" />
            </g>
            <g transform="translate(895, 314) scale(0.92)">
              <path d="M0 10 Q18 0 36 10 Q18 20 0 10 M34 10 L44 3 L44 17 Z" />
            </g>
            <g transform="translate(260, 435) scale(-1.18, 1.18)">
              <path d="M0 10 Q18 0 36 10 Q18 20 0 10 M34 10 L44 3 L44 17 Z" />
            </g>
            <g transform="translate(345, 480) scale(-0.88, 0.88)">
              <path d="M0 10 Q18 0 36 10 Q18 20 0 10 M34 10 L44 3 L44 17 Z" />
            </g>
          </g>

          {/* Gelembung air */}
          <g className="hero-bubbles" fill="none" stroke="#bae6fd" strokeWidth="1.4" opacity="0.36">
            <circle cx="880" cy="520" r="5.5" />
            <circle cx="894" cy="476" r="3.2" />
            <circle cx="1140" cy="430" r="6.5" />
            <circle cx="1158" cy="386" r="3.8" />
            <circle cx="320" cy="580" r="5" />
            <circle cx="336" cy="536" r="3" />
          </g>

          {/* Lanjutan tiang pancang dermaga hingga dasar laut */}
          <g fill="url(#underwaterPilingGrad)">
            <rect x="924.4" y="0" width="22.4" height="770" />
            <rect x="1106.8" y="0" width="22.4" height="770" />
            <rect x="1292.4" y="0" width="22.4" height="770" />
          </g>

          {/* Siluet dasar laut */}
          <path
            className="hero-seabed-shape"
            d="M0 730 Q240 692 490 726 T980 714 T1440 732 L1440 820 L0 820 Z"
            fill="#020712"
            opacity="0.72"
          />
        </svg>
      </div>

      {/* Lapisan Permukaan Laut (naik perlahan ke atas saat di-scroll) */}
      <div className="hero-surface-layer">
        <svg
          className="hero-art-svg"
          viewBox={svgViewBox}
          preserveAspectRatio="xMidYMid slice"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="heroSkyDayGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1e64c8" />
              <stop offset="48%" stopColor="#4da3ec" />
              <stop offset="100%" stopColor="#b8e2fc" />
            </linearGradient>

            <linearGradient id="heroSkyNightGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#040b18" />
              <stop offset="52%" stopColor="#0b1d3d" />
              <stop offset="100%" stopColor="#153263" />
            </linearGradient>

            <radialGradient id="heroSunGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fef08a" stopOpacity="0.88" />
              <stop offset="42%" stopColor="#fde047" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#fef9c3" stopOpacity="0" />
            </radialGradient>

            <radialGradient id="heroMoonGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#e2e8f0" stopOpacity="0.52" />
              <stop offset="48%" stopColor="#93c5fd" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#93c5fd" stopOpacity="0" />
            </radialGradient>

            <linearGradient id="heroWaterDay" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0ea5e9" />
              <stop offset="45%" stopColor="#0284c7" />
              <stop offset="100%" stopColor="#075985" />
            </linearGradient>

            <linearGradient id="heroWaterNight" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0b2447" />
              <stop offset="100%" stopColor="#061630" />
            </linearGradient>

            <radialGradient id="dockLampHalo" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fde68a" stopOpacity={isDark ? "0.6" : "0.18"} />
              <stop offset="100%" stopColor="#fde68a" stopOpacity="0" />
            </radialGradient>

            <clipPath id="heroSkyClip">
              <rect x="0" y="0" width="1440" height="515" />
            </clipPath>
          </defs>

          {/* Langit Siang (cerah) + Langit Malam (transisi halus) */}
          <rect width="1440" height="530" fill="url(#heroSkyDayGrad)" />
          <rect
            className="hero-sky-night-overlay"
            width="1440"
            height="530"
            fill="url(#heroSkyNightGrad)"
          />

          {/* Bintang malam & Awan siang */}
          <g className="hero-stars-layer" fill="#e2e8f0">
            <circle cx="840" cy="110" r="1.4" opacity="0.75" />
            <circle cx="960" cy="76" r="1.8" opacity="0.88" />
            <circle cx="1095" cy="142" r="1.2" opacity="0.65" />
            <circle cx="1210" cy="88" r="1.6" opacity="0.8" />
            <circle cx="1310" cy="168" r="1.3" opacity="0.7" />
            <circle cx="720" cy="155" r="1.1" opacity="0.55" />
            <circle cx="1150" cy="215" r="1.2" opacity="0.6" />
          </g>

          <g className="hero-clouds-layer">
            <g className="hero-art-clouds" fill="#ffffff" opacity="0.45">
              <ellipse cx="885" cy="148" rx="115" ry="22" />
              <ellipse cx="935" cy="138" rx="70" ry="18" />
              <ellipse cx="1215" cy="195" rx="95" ry="18" />
              <ellipse cx="1255" cy="186" rx="58" ry="15" />
            </g>
          </g>

          {/* Matahari & Bulan dengan animasi naik/turun terpotong di cakrawala */}
          <g clipPath="url(#heroSkyClip)">
            <g ref={sunRef} className="hero-celestial-sun">
              <circle cx="1140" cy="185" r="155" fill="url(#heroSunGlow)" />
              <circle cx="1140" cy="185" r="36" fill="#fef08a" />
              <circle cx="1140" cy="185" r="28" fill="#fef9c3" />
            </g>

            <g ref={moonRef} className="hero-celestial-moon">
              <circle cx="1140" cy="185" r="140" fill="url(#heroMoonGlow)" />
              <circle cx="1140" cy="185" r="27" fill="#f1f5f9" />
              <circle cx="1132" cy="179" r="4" fill="#cbd5e1" opacity="0.45" />
              <circle cx="1149" cy="192" r="5.5" fill="#cbd5e1" opacity="0.35" />
            </g>
          </g>

          {/* Burung camar pelabuhan melintas pelan */}
          <g className="hero-seagulls" fill="none" stroke="#ffffff" strokeWidth="2.8" strokeLinecap="round" opacity="0.76">
            <path d="M840 286 Q852 273 864 286 Q876 273 888 286" vectorEffect="non-scaling-stroke" />
            <path d="M915 312 Q924 302 933 312 Q942 302 951 312" vectorEffect="non-scaling-stroke" />
          </g>

          {/* Siluet pulau / pesisir jauh */}
          <path
            d="M0 498 Q190 458 390 488 T820 474 T1210 484 L1440 468 L1440 520 L0 520 Z"
            fill={isDark ? "#0b1d3a" : "#2e73ba"}
            opacity="0.72"
          />

          {/* Permukaan laut atas (siang cerah & malam dalam) */}
          <rect x="0" y="500" width="1440" height="320" fill="url(#heroWaterDay)" />
          <rect
            className="hero-water-night-overlay"
            x="0"
            y="500"
            width="1440"
            height="320"
            fill="url(#heroWaterNight)"
          />

          <ellipse
            cx="1140"
            cy="536"
            rx="135"
            ry="14"
            fill={isDark ? "#e2e8f0" : "#fef08a"}
            opacity={isDark ? "0.14" : "0.32"}
          />

          {/* Ombak lapisan belakang */}
          <g className="hero-wave hero-wave-back" opacity="0.48">
            <path
              d="M0 538 Q90 523 180 538 T360 538 T540 538 T720 538 T900 538 T1080 538 T1260 538 T1440 538 T1620 538 T1800 538 L1800 820 L0 820 Z"
              fill={isDark ? "#102a52" : "#38bdf8"}
            />
          </g>

          {/* Kapal Nelayan Stylized */}
          <g className="hero-ship-bob">
            <g transform="translate(596, 442) scale(1.56)">
              <ellipse cx="95" cy="112" rx="92" ry="9" fill="#040b17" opacity="0.28" />
              <line x1="88" y1="6" x2="88" y2="52" stroke="#e2e8f0" strokeWidth="3.5" strokeLinecap="round" />
              <line x1="72" y1="22" x2="104" y2="22" stroke="#e2e8f0" strokeWidth="2.5" strokeLinecap="round" />
              <circle cx="88" cy="5" r="3.5" fill={isDark ? "#fde047" : "#f59e0b"} />
              <rect x="64" y="42" width="58" height="32" rx="4" fill="#ffffff" />
              <rect x="62" y="38" width="62" height="7" rx="3" fill="#1e3a8a" />
              <rect x="72" y="49" width="18" height="11" rx="2" fill={isDark ? "#fde68a" : "#1e293b"} opacity="0.9" />
              <rect x="95" y="49" width="18" height="11" rx="2" fill={isDark ? "#fde68a" : "#1e293b"} opacity="0.9" />
              <path d="M14 74 L176 74 L158 106 L30 106 Z" fill="#c8372d" />
              <path d="M14 74 L176 74 L171 84 L19 84 Z" fill="#f8fafc" />
              <path d="M24 106 L162 106" stroke="#bae6fd" strokeWidth="2" opacity="0.65" />
            </g>
          </g>

          {/* Dermaga & Aktivitas Penimbangan IoT */}
          <g transform="translate(854, 446) scale(1.6)">
            {/* Tiang pancang dermaga (menembus hingga dasar laut) */}
            <rect x="44" y="96" width="14" height="320" fill="#1e293b" />
            <rect x="158" y="96" width="14" height="320" fill="#1e293b" />
            <rect x="274" y="96" width="14" height="320" fill="#1e293b" />
            {/* Lantai dermaga */}
            <rect x="14" y="84" width="420" height="18" rx="3" fill="#475569" />
            <rect x="14" y="84" width="420" height="5" rx="2" fill="#94a3b8" />

            {/* Lampu dermaga */}
            <circle cx="72" cy="22" r="56" fill="url(#dockLampHalo)" />
            <path d="M72 84 L72 22 L92 22" stroke="#cbd5e1" strokeWidth="4" fill="none" strokeLinecap="round" />
            <circle cx="92" cy="24" r="5" fill="#fef08a" />

            {/* Meja & Platform Timbangan Digital IoT */}
            <rect x="150" y="76" width="54" height="8" rx="2" fill="#1e293b" />
            <rect x="156" y="72" width="42" height="4" rx="1" fill="#cbd5e1" />
            {/* Tiang & Layar Digital IoT */}
            <rect x="206" y="34" width="5" height="50" rx="2" fill="#94a3b8" />
            <rect x="188" y="14" width="42" height="22" rx="3" fill="#0f172a" stroke="#38bdf8" strokeWidth="1.5" />
            <text
              x="209"
              y="28"
              textAnchor="middle"
              fill="#38bdf8"
              fontSize="8.5"
              fontWeight="700"
              fontFamily="monospace"
            >
              38.2kg
            </text>
            {/* LED Status IoT */}
            <circle className="hero-iot-led" cx="224" cy="19" r="2.2" fill="#22c55e" />

            {/* Gelombang Sinyal Telemetry IoT */}
            <g fill="none" stroke="#38bdf8" strokeWidth="1.8" strokeLinecap="round">
              <path className="hero-iot-signal hero-iot-signal-1" d="M201 8 Q209 2 217 8" />
              <path className="hero-iot-signal hero-iot-signal-2" d="M196 3 Q209 -6 222 3" />
              <path className="hero-iot-signal hero-iot-signal-3" d="M191 -2 Q209 -14 227 -2" />
            </g>

            {/* Ikan tangkapan ditimbang di atas platform IoT */}
            <g className="hero-crate-weigh">
              {/* Ekor ikan */}
              <path d="M161 64 L152 57 L155 64 L152 71 Z" fill="#0369a1" />
              {/* Sirip atas & bawah */}
              <path d="M172 56 L177 51 L181 56 Z" fill="#0284c7" />
              <path d="M171 69 L175 73 L178 69 Z" fill="#0369a1" />
              {/* Badan ikan */}
              <path
                d="M160 64 Q175 53 194 64 Q175 74 160 64 Z"
                fill="#0ea5e9"
                stroke="#bae6fd"
                strokeWidth="1"
              />
              {/* Perut ikan lebih terang */}
              <path d="M163 65 Q176 72 192 65 Q176 68 163 65 Z" fill="#e0f2fe" opacity="0.85" />
              {/* Insang & sirip samping */}
              <path d="M182 59 Q180 64 182 68" stroke="#0369a1" strokeWidth="1.2" fill="none" strokeLinecap="round" />
              <path d="M175 65 L170 68 L176 67 Z" fill="#7dd3fc" />
              {/* Mata ikan */}
              <circle cx="187" cy="62" r="1.5" fill="#0f172a" />
              <circle cx="187.5" cy="61.5" r="0.5" fill="#ffffff" />
            </g>

            {/* Tumpukan peti ikan hasil timbang */}
            <rect x="242" y="68" width="26" height="16" rx="2" fill="#0284c7" />
            <rect x="272" y="68" width="26" height="16" rx="2" fill="#ea580c" />
            <rect x="256" y="53" width="24" height="15" rx="2" fill="#0369a1" />

            {/* Petugas 1: Operator Timbangan IoT */}
            <g className="hero-officer-check">
              {/* Kaki & sepatu kerja (tapak tepat di y=84) */}
              <rect x="119" y="66" width="5.5" height="14" rx="2.5" fill="#1e293b" />
              <rect x="126.5" y="66" width="5.5" height="14" rx="2.5" fill="#0f172a" />
              <path d="M118 80 H125 Q126.5 80 126.5 84 H118 Z" fill="#0f172a" />
              <path d="M126 80 H134 Q136 80 136 84 H126 Z" fill="#020617" />

              {/* Lengan belakang */}
              <path
                d="M120 49 L117 61"
                stroke="#1e293b"
                strokeWidth="4"
                strokeLinecap="round"
                fill="none"
              />
              <circle cx="117" cy="62" r="2" fill="#f5d0a9" />

              {/* Badan & rompi keselamatan oranye */}
              <path
                d="M117.5 49.5 Q117.5 46 125.5 46 Q133.5 46 133.5 49.5 L132.5 67 H118.5 Z"
                fill="#0f172a"
              />
              <path
                d="M119.5 47 H131.5 V65.5 H119.5 Z"
                fill="#f97316"
              />
              {/* Kerah & garis reflektif rompi */}
              <path d="M122.5 46.5 L125.5 50.5 L128.5 46.5" fill="#cbd5e1" />
              <rect x="119.5" y="57.5" width="12" height="2" fill="#fde047" opacity="0.9" />

              {/* Leher, rambut & wajah menghadap ke kanan */}
              <rect x="123.5" y="42.5" width="4" height="4.5" rx="2" fill="#e2b48a" />
              <circle cx="125.5" cy="37.5" r="6" fill="#f5d0a9" />
              <path d="M119.5 36.5 Q120.5 32 125 32.5 L122 38 Z" fill="#334155" />
              <circle cx="128.5" cy="37" r="0.9" fill="#0f172a" />
              {/* Helm proyek pelabuhan berpelindung depan */}
              <path
                d="M118.5 35.5 Q125.5 27.5 132.5 35.5 L135.5 36 Q135.5 37.5 133 37.5 H118.5 Z"
                fill="#facc15"
              />
              <path d="M123.5 29.5 Q125.5 29 127.5 29.5 L126.5 34.5 H124.5 Z" fill="#eab308" />

              {/* Lengan depan & tablet monitoring IoT */}
              <path
                d="M129.5 49.5 L132.5 57.5 L138 56"
                stroke="#334155"
                strokeWidth="3.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
              <g transform="rotate(-14 141 53)">
                <rect x="136.5" y="48.5" width="10.5" height="7.5" rx="1.5" fill="#0f172a" />
                <rect x="137.8" y="49.7" width="8" height="5" rx="0.8" fill="#38bdf8" />
              </g>
              <circle cx="138" cy="56" r="1.9" fill="#f5d0a9" />
            </g>

            {/* Petugas 2: Awak penata peti */}
            <g className="hero-worker-move">
              {/* Kaki & sepatu kerja (tapak tepat di y=84) */}
              <rect x="312" y="67" width="5" height="13.5" rx="2.5" fill="#0f172a" />
              <rect x="319" y="67" width="5" height="13.5" rx="2.5" fill="#1e293b" />
              <path d="M310 80 H317.5 V84 H309.5 Q309.5 80 310 80 Z" fill="#020617" />
              <path d="M318.5 80 H325.5 V84 H318 Z" fill="#0f172a" />

              {/* Lengan belakang */}
              <path
                d="M323.5 50 L326.5 61.5"
                stroke="#1d4ed8"
                strokeWidth="3.6"
                strokeLinecap="round"
                fill="none"
              />
              <circle cx="326.5" cy="62.5" r="1.8" fill="#e2b48a" />

              {/* Badan kemeja kerja maritim */}
              <path
                d="M311 50.5 Q311 47 318 47 Q325 47 325 50.5 L324.2 68 H311.8 Z"
                fill="#1e3a8a"
              />
              <path d="M315 47 L318 50.5 L321 47" fill="#e2e8f0" />
              <rect x="319.5" y="54" width="3.5" height="2" rx="0.6" fill="#38bdf8" />

              {/* Lengan depan membawa papan catatan */}
              <path
                d="M314 50 L311.5 58 L307.5 57.5"
                stroke="#2563eb"
                strokeWidth="3.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              />
              <rect x="302.5" y="53" width="6.5" height="8" rx="1" transform="rotate(-10 306 57)" fill="#f8fafc" stroke="#94a3b8" strokeWidth="0.7" />
              <circle cx="307.5" cy="57.5" r="1.8" fill="#e2b48a" />

              {/* Leher, rambut, wajah menghadap ke kiri & topi pelabuhan */}
              <rect x="316" y="43" width="4" height="4.5" rx="2" fill="#d4a373" />
              <circle cx="318" cy="38.5" r="5.8" fill="#e2b48a" />
              <path d="M318.5 33.5 Q323 33.5 323.5 38 L321 39 Z" fill="#1e293b" />
              <circle cx="315" cy="38" r="0.9" fill="#0f172a" />
              <path
                d="M311.5 36.5 Q318 29.5 324.5 36.5 V38 H309 Q309 36.5 311.5 36.5 Z"
                fill="#f8fafc"
              />
              <rect x="312" y="36" width="12.5" height="1.8" fill="#1d4ed8" />
            </g>
          </g>

          {/* Ombak lapisan tengah & depan */}
          <g className="hero-wave hero-wave-mid" opacity="0.65">
            <path
              d="M0 626 Q110 606 220 626 T440 626 T660 626 T880 626 T1100 626 T1320 626 T1540 626 T1760 626 L1760 820 L0 820 Z"
              fill={isDark ? "#0d254a" : "#0284c7"}
            />
          </g>
          <g className="hero-wave hero-wave-front" opacity="0.88">
            <path
              d="M0 676 Q130 656 260 676 T520 676 T780 676 T1040 676 T1300 676 T1560 676 T1820 676 L1820 820 L0 820 Z"
              fill={isDark ? "#081c3a" : "#075985"}
            />
          </g>
        </svg>
      </div>

      {/* Scrim kontras kiri */}
      <div className="hero-art-scrim" />
    </div>
  );
}
