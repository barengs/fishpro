import { useEffect, useState } from "react";
import type { CaptainState } from "../hooks/useCaptainState";

interface CaptainProps {
  state: CaptainState;
  bubbleText?: string;
}

export function Captain({ state, bubbleText }: CaptainProps) {
  const [pupilOffset, setPupilOffset] = useState({ x: 0, y: 0 });

  // Pupil mengikuti kursor pada state idle (kecuali prefers-reduced-motion)
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (state !== "idle") {
      setPupilOffset({ x: 0, y: 0 });
      return;
    }

    const reducedMq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reducedMq.matches) {
      setPupilOffset({ x: 0, y: 0 });
      return;
    }

    const handlePointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      setPupilOffset({
        x: Math.max(-5, Math.min(5, nx * 5)),
        y: Math.max(-4, Math.min(4, ny * 4)),
      });
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", handlePointerMove);
  }, [state]);

  // Posisi pupil per state
  const getPupilTransform = () => {
    switch (state) {
      case "idle":
        return `translate(${pupilOffset.x.toFixed(2)}px, ${pupilOffset.y.toFixed(2)}px)`;
      case "user":
        return "translate(0px, 4px)";
      case "peek":
        return "translate(1.5px, 2.5px)";
      case "forgot":
        return "translate(3.5px, -3.5px)";
      case "load":
        return "translate(4.5px, 0px)";
      default:
        return "translate(0px, 0px)";
    }
  };

  const pupilTransform = getPupilTransform();

  const leftEyeClosed = state === "pass" || state === "peek";
  const rightEyeClosed = state === "pass";
  const eyesHappy = state === "success";

  return (
    <div className="captain-stage" aria-hidden="true">
      {bubbleText && (
        <div className="captain-bubble" key={bubbleText}>
          {bubbleText}
        </div>
      )}

      <svg
        className="captain-svg"
        viewBox="0 0 300 250"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        focusable="false"
      >
        <g className={`captain-root-group ${state === "success" ? "is-success" : ""}`}>
          {/* BADAN + LENGAN (bernapas 2px, 3.2s) */}
          <g className="captain-body-breathe">
            {/* Jaket navy */}
            <path
              d="M78 242 C78 186 106 164 150 164 C194 164 222 186 222 242 Z"
              fill="#1c3f7a"
            />
            {/* Kerah putih V */}
            <polygon points="124,166 150,206 176,166" fill="#f4f6fa" />
            <polygon points="140,166 150,192 160,166" fill="#14305f" />

            {/* Dua kancing emas */}
            <circle cx="150" cy="216" r="4.5" fill="#e8b923" />
            <circle cx="150" cy="232" r="4.5" fill="#e8b923" />

            {/* Lengan kiri & kanan turun memegang tepi atas kartu */}
            <path
              d="M84 186 Q56 206 60 232"
              stroke="#1c3f7a"
              strokeWidth="30"
              strokeLinecap="round"
            />
            <path
              d="M216 186 Q244 206 240 232"
              stroke="#1c3f7a"
              strokeWidth="30"
              strokeLinecap="round"
            />
            {/* Telapak tangan kulit */}
            <circle cx="62" cy="236" r="14" fill="#f2b88e" />
            <circle cx="238" cy="236" r="14" fill="#f2b88e" />
          </g>

          {/* KEPALA */}
          <g
            className={`captain-head-group ${
              state === "forgot" ? "is-forgot" : state === "error" ? "is-error" : ""
            }`}
          >
            {/* Dua telinga */}
            <circle cx="96" cy="112" r="12" fill="#e8a77b" />
            <circle cx="204" cy="112" r="12" fill="#e8a77b" />

            {/* Wajah */}
            <circle cx="150" cy="110" r="52" fill="#f2b88e" />

            {/* Pipi merah muda transparan */}
            <ellipse cx="118" cy="122" rx="9" ry="5.5" fill="#f47280" opacity="0.28" />
            <ellipse cx="182" cy="122" rx="9" ry="5.5" fill="#f47280" opacity="0.28" />

            {/* Janggut abu-putih */}
            <path
              d="M104 122 C104 158 124 174 150 174 C176 174 196 158 196 122 C186 134 170 138 150 138 C130 138 114 134 104 122 Z"
              fill="#dfe5ee"
            />

            {/* Hidung oval */}
            <ellipse cx="150" cy="115" rx="7" ry="5" fill="#e29d70" />

            {/* Kumis abu-putih */}
            <path
              d="M122 128 Q136 120 150 127 Q164 120 178 128 Q166 137 150 132 Q134 137 122 128 Z"
              fill="#cfd6e2"
            />

            {/* MULUT per state */}
            {state === "pass" && (
              <line
                x1="140"
                y1="142"
                x2="160"
                y2="142"
                stroke="#4a2c20"
                strokeWidth="3.2"
                strokeLinecap="round"
                className="captain-smooth"
              />
            )}
            {state === "peek" && (
              <path
                d="M139 143 Q151 146 161 138"
                stroke="#4a2c20"
                strokeWidth="3.2"
                strokeLinecap="round"
                fill="none"
                className="captain-smooth"
              />
            )}
            {state === "forgot" && (
              <path
                d="M136 143 Q143 139 150 143 Q157 147 164 142"
                stroke="#4a2c20"
                strokeWidth="3.2"
                strokeLinecap="round"
                fill="none"
                className="captain-smooth"
              />
            )}
            {state === "error" && (
              <path
                d="M138 147 Q150 138 162 147"
                stroke="#4a2c20"
                strokeWidth="3.2"
                strokeLinecap="round"
                fill="none"
                className="captain-smooth"
              />
            )}
            {state === "load" && (
              <circle
                cx="150"
                cy="143"
                r="4.5"
                fill="#4a2c20"
                className="captain-smooth"
              />
            )}
            {state === "success" && (
              <path
                d="M135 138 Q150 156 165 138 Z"
                fill="#7c2d23"
                stroke="#4a2c20"
                strokeWidth="2.4"
                strokeLinejoin="round"
                className="captain-smooth"
              />
            )}
            {(state === "idle" || state === "user") && (
              <path
                d="M138 140 Q150 150 162 140"
                stroke="#4a2c20"
                strokeWidth="3.2"
                strokeLinecap="round"
                fill="none"
                className="captain-smooth"
              />
            )}

            {/* MATA KIRI & KANAN */}
            {eyesHappy ? (
              <>
                <path
                  d="M122 103 Q131 94 140 103"
                  stroke="#1c273b"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M160 103 Q169 94 178 103"
                  stroke="#1c273b"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  fill="none"
                />
              </>
            ) : (
              <>
                {/* Mata kiri */}
                {leftEyeClosed ? (
                  <path
                    d="M122 102 Q131 109 140 102"
                    stroke="#1c273b"
                    strokeWidth="3.4"
                    strokeLinecap="round"
                    fill="none"
                    className="captain-smooth"
                  />
                ) : (
                  <g>
                    <circle cx="131" cy="101" r="10.5" fill="#ffffff" />
                    <circle
                      cx="131"
                      cy="101"
                      r="5"
                      fill="#162136"
                      className="captain-smooth"
                      style={{ transform: pupilTransform }}
                    />
                  </g>
                )}

                {/* Mata kanan */}
                {rightEyeClosed ? (
                  <path
                    d="M160 102 Q169 109 178 102"
                    stroke="#1c273b"
                    strokeWidth="3.4"
                    strokeLinecap="round"
                    fill="none"
                    className="captain-smooth"
                  />
                ) : (
                  <g>
                    <circle cx="169" cy="101" r="10.5" fill="#ffffff" />
                    <circle
                      cx="169"
                      cy="101"
                      r="5"
                      fill="#162136"
                      className="captain-smooth"
                      style={{ transform: pupilTransform }}
                    />
                  </g>
                )}
              </>
            )}

            {/* ALIS ABU #9097a3 */}
            {state === "forgot" ? (
              <>
                <path
                  d="M119 84 Q131 78 142 86"
                  stroke="#9097a3"
                  strokeWidth="5"
                  strokeLinecap="round"
                  fill="none"
                  className="captain-smooth"
                />
                <path
                  d="M158 88 Q169 90 180 86"
                  stroke="#9097a3"
                  strokeWidth="5"
                  strokeLinecap="round"
                  fill="none"
                  className="captain-smooth"
                />
              </>
            ) : state === "error" ? (
              <>
                <path
                  d="M120 90 Q131 85 141 82"
                  stroke="#9097a3"
                  strokeWidth="5"
                  strokeLinecap="round"
                  fill="none"
                  className="captain-smooth"
                />
                <path
                  d="M159 82 Q169 85 180 90"
                  stroke="#9097a3"
                  strokeWidth="5"
                  strokeLinecap="round"
                  fill="none"
                  className="captain-smooth"
                />
              </>
            ) : (
              <>
                <path
                  d={
                    state === "user" || state === "success"
                      ? "M120 83 Q131 78 141 83"
                      : "M120 87 Q131 83 141 87"
                  }
                  stroke="#9097a3"
                  strokeWidth="5"
                  strokeLinecap="round"
                  fill="none"
                  className="captain-smooth"
                />
                <path
                  d={
                    state === "user" || state === "success"
                      ? "M159 83 Q169 78 180 83"
                      : "M159 87 Q169 83 180 87"
                  }
                  stroke="#9097a3"
                  strokeWidth="5"
                  strokeLinecap="round"
                  fill="none"
                  className="captain-smooth"
                />
              </>
            )}

            {/* Keringat biru pada error */}
            {state === "error" && (
              <path
                d="M194 90 C194 90 200 98 200 102 C200 105.5 197.3 108 194 108 C190.7 108 188 105.5 188 102 C188 98 194 90 194 90 Z"
                fill="#60a5fa"
              />
            )}

            {/* TOPI NAHKODA */}
            <path
              d="M98 66 C104 34 128 24 150 24 C172 24 196 34 202 66 Z"
              fill="#f4f6fa"
            />
            <rect x="100" y="60" width="100" height="14" rx="4" fill="#14305f" />
            {/* Visor topi */}
            <path
              d="M96 72 Q150 86 204 72 Q196 81 150 84 Q104 81 96 72 Z"
              fill="#0e2347"
            />
            {/* Lencana emas bulat di tengah */}
            <circle cx="150" cy="46" r="9" fill="#e8b923" />
            <circle cx="150" cy="46" r="4.5" fill="#14305f" />
          </g>

          {/* Tanda tanya kuning melayang pada state forgot */}
          {state === "forgot" && (
            <text
              x="218"
              y="62"
              fill="#ffd166"
              fontSize="30"
              fontWeight="900"
              className="captain-question-mark"
            >
              ?
            </text>
          )}
        </g>
      </svg>
    </div>
  );
}
