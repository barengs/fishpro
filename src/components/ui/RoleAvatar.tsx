import { useId, useState, type ReactNode } from "react";
import {
  ROLE_AVATAR_META,
  resolveRoleAvatarKey,
  type RoleAvatarKey,
} from "./roleAvatarUtils";

export type RoleAvatarSize = "xs" | "sm" | "md" | "lg" | "xl" | "2xl";

export interface RoleAvatarProps {
  /** Role slug or display label used to select the default role illustration */
  role?: string | null;
  /** Optional custom profile image URL; falls back to role SVG when absent or broken */
  avatarUrl?: string | null;
  /** Optional backend-provided SVG markup (`role_avatar.svg`) */
  avatarSvg?: string | null;
  /** Optional user name for image alt / accessible label */
  name?: string;
  /** Size preset matching layout & profile contexts */
  size?: RoleAvatarSize;
  /** Additional Tailwind classes applied to the circular wrapper */
  className?: string;
  /** Set true when paired with visible name/role text so screen readers avoid duplicate announcements */
  decorative?: boolean;
}

const SIZE_CLASSES: Record<RoleAvatarSize, string> = {
  xs: "w-6 h-6",
  sm: "w-7 h-7",
  md: "w-9 h-9",
  lg: "w-11 h-11",
  xl: "w-20 h-20",
  "2xl": "w-24 h-24",
};

function renderRoleIllustration(key: RoleAvatarKey, clipId: string): ReactNode {
  switch (key) {
    case "superadmin":
      return (
        <>
          <circle r="56" fill="#AFA9EC" />
          <g clipPath={`url(#${clipId})`}>
            <rect x="-6" y="8" width="12" height="14" fill="#C68642" />
            <path d="M-44 60 Q-42 20 0 20 Q42 20 44 60Z" fill="#26215C" />
            <path d="M-10 20 L0 38 L10 20Z" fill="#fff" />
            <path d="M-10 20 L-24 23 L-12 46 L-2 30Z" fill="#3C3489" />
            <path d="M10 20 L24 23 L12 46 L2 30Z" fill="#3C3489" />
            <path d="M-3 25 L3 25 L5 46 L0 52 L-5 46Z" fill="#7F77DD" />
            <polygon
              points="22,33 23.5,36.5 27,36.8 24.4,39.2 25.2,42.8 22,41 18.8,42.8 19.6,39.2 17,36.8 20.5,36.5"
              fill="#EF9F27"
            />
            <circle cx="-19" cy="-5" r="4" fill="#C68642" />
            <circle cx="19" cy="-5" r="4" fill="#C68642" />
            <circle cx="0" cy="-6" r="19" fill="#C68642" />
            <path
              d="M-19 -8 Q-20 -28 0 -28 Q20 -28 19 -8 Q14 -18 0 -17 Q-14 -18 -19 -8Z"
              fill="#2C2C2A"
            />
            <rect x="-15" y="-11" width="13" height="8" rx="3" fill="#1a1a1a" />
            <rect x="2" y="-11" width="13" height="8" rx="3" fill="#1a1a1a" />
            <path d="M-2 -8 L2 -8" stroke="#1a1a1a" strokeWidth="1.5" />
            <path
              d="M-5 5 Q0 9 5 5"
              stroke="#5a3318"
              strokeWidth="1.8"
              fill="none"
              strokeLinecap="round"
            />
          </g>
        </>
      );

    case "admin":
      return (
        <>
          <circle r="56" fill="#9FE1CB" />
          <g clipPath={`url(#${clipId})`}>
            <path
              d="M-23 -8 Q-24 -32 0 -32 Q24 -32 23 -8 L24 26 Q0 32 -24 26Z"
              fill="#4A2C1A"
            />
            <rect x="-6" y="8" width="12" height="14" fill="#E0AC69" />
            <path d="M-44 60 Q-42 20 0 20 Q42 20 44 60Z" fill="#378ADD" />
            <path d="M-8 20 L0 32 L8 20Z" fill="#E0AC69" />
            <path
              d="M-9 21 L-3 46 M9 21 L3 46"
              stroke="#085041"
              strokeWidth="2.5"
              fill="none"
            />
            <rect
              x="-9"
              y="46"
              width="18"
              height="13"
              rx="2"
              fill="#fff"
              stroke="#085041"
            />
            <circle cx="-3.5" cy="51" r="2.5" fill="#9FE1CB" />
            <path
              d="M1 50 H6 M-6 55 H6"
              stroke="#085041"
              strokeWidth="1.2"
            />
            <circle cx="0" cy="-6" r="19" fill="#E0AC69" />
            <path
              d="M-19 -8 Q-19 -27 0 -27 Q19 -27 19 -8 Q8 -22 -6 -17 Q-14 -14 -19 -8Z"
              fill="#4A2C1A"
            />
            <circle cx="-7" cy="-5" r="2" fill="#2C2C2A" />
            <circle cx="7" cy="-5" r="2" fill="#2C2C2A" />
            <circle cx="-12" cy="2" r="3" fill="#F09595" opacity="0.5" />
            <circle cx="12" cy="2" r="3" fill="#F09595" opacity="0.5" />
            <path
              d="M-5 5 Q0 9 5 5"
              stroke="#8a3b2a"
              strokeWidth="1.8"
              fill="none"
              strokeLinecap="round"
            />
            <path
              d="M-21 -6 Q-22 -34 0 -34 Q22 -34 21 -6"
              stroke="#2C2C2A"
              strokeWidth="3"
              fill="none"
            />
            <rect x="-25" y="-9" width="6" height="12" rx="3" fill="#2C2C2A" />
            <rect x="19" y="-9" width="6" height="12" rx="3" fill="#2C2C2A" />
            <path
              d="M-22 3 Q-19 14 -6 12"
              stroke="#2C2C2A"
              strokeWidth="2"
              fill="none"
            />
            <circle cx="-5" cy="12" r="2.5" fill="#2C2C2A" />
          </g>
        </>
      );

    case "regulator":
      return (
        <>
          <circle r="56" fill="#B4B2A9" />
          <g clipPath={`url(#${clipId})`}>
            <rect x="-6" y="8" width="12" height="14" fill="#F1C27D" />
            <path d="M-44 60 Q-42 20 0 20 Q42 20 44 60Z" fill="#5F5E5A" />
            <path d="M-10 20 L0 36 L10 20Z" fill="#fff" />
            <path d="M-10 20 L-24 23 L-12 46 L-2 30Z" fill="#444441" />
            <path d="M10 20 L24 23 L12 46 L2 30Z" fill="#444441" />
            <path d="M-3 25 L3 25 L5 46 L0 52 L-5 46Z" fill="#185FA5" />
            <circle cx="-21" cy="38" r="3.5" fill="#EF9F27" />
            <circle cx="-19" cy="-5" r="4" fill="#F1C27D" />
            <circle cx="19" cy="-5" r="4" fill="#F1C27D" />
            <circle cx="0" cy="-6" r="19" fill="#F1C27D" />
            <path
              d="M-19 -8 Q-21 -28 0 -28 Q21 -28 19 -8 Q16 -17 4 -19 Q-12 -19 -19 -8Z"
              fill="#888780"
            />
            <circle
              cx="-8"
              cy="-5"
              r="6"
              fill="none"
              stroke="#2C2C2A"
              strokeWidth="1.6"
            />
            <circle
              cx="8"
              cy="-5"
              r="6"
              fill="none"
              stroke="#2C2C2A"
              strokeWidth="1.6"
            />
            <path d="M-2 -5 H2" stroke="#2C2C2A" strokeWidth="1.6" />
            <circle cx="-8" cy="-5" r="1.6" fill="#2C2C2A" />
            <circle cx="8" cy="-5" r="1.6" fill="#2C2C2A" />
            <path
              d="M-4 6 H4"
              stroke="#8a5a2a"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <rect
              x="16"
              y="30"
              width="26"
              height="32"
              rx="2"
              fill="#F1EFE8"
              stroke="#444441"
            />
            <rect x="23" y="27" width="12" height="6" rx="1" fill="#444441" />
            <path
              d="M20 41 l2 2 l4 -4 M20 51 l2 2 l4 -4"
              stroke="#0F6E56"
              strokeWidth="1.5"
              fill="none"
              strokeLinecap="round"
            />
            <path
              d="M29 41 H38 M29 51 H38"
              stroke="#888780"
              strokeWidth="1.5"
            />
          </g>
        </>
      );

    case "owner":
      return (
        <>
          <circle r="56" fill="#FAC775" />
          <g clipPath={`url(#${clipId})`}>
            <rect x="-6" y="8" width="12" height="14" fill="#C68642" />
            <path d="M-44 60 Q-42 20 0 20 Q42 20 44 60Z" fill="#085041" />
            <path d="M-10 20 L0 38 L10 20Z" fill="#FAEEDA" />
            <path d="M-10 20 L-24 23 L-12 46 L-2 30Z" fill="#04342C" />
            <path d="M10 20 L24 23 L12 46 L2 30Z" fill="#04342C" />
            <path d="M-22 32 L-22 43 L-15 43Z" fill="#fff" />
            <path d="M-25 45 L-14 45 L-16 48 L-23 48Z" fill="#EF9F27" />
            <circle cx="-19" cy="-5" r="4" fill="#C68642" />
            <circle cx="19" cy="-5" r="4" fill="#C68642" />
            <circle cx="0" cy="-6" r="19" fill="#C68642" />
            <path
              d="M-8 -10 L-3 -11 M3 -11 L8 -10"
              stroke="#888780"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <circle cx="-7" cy="-5" r="2" fill="#2C2C2A" />
            <circle cx="7" cy="-5" r="2" fill="#2C2C2A" />
            <path
              d="M-9 3 Q-4 0 0 3 Q4 0 9 3 Q4 7 0 5 Q-4 7 -9 3Z"
              fill="#5F5E5A"
            />
            <path
              d="M-4 9 Q0 12 4 9"
              stroke="#5a3318"
              strokeWidth="1.8"
              fill="none"
              strokeLinecap="round"
            />
            <path d="M-17 -18 Q-17 -38 0 -38 Q17 -38 17 -18Z" fill="#F5E6C4" />
            <rect x="-17" y="-25" width="34" height="6" fill="#085041" />
            <ellipse
              cx="0"
              cy="-16"
              rx="30"
              ry="7"
              fill="#F5E6C4"
              stroke="#BA7517"
              strokeWidth="0.8"
            />
          </g>
        </>
      );

    case "captain":
      return (
        <>
          <circle r="56" fill="#378ADD" />
          <g clipPath={`url(#${clipId})`}>
            <rect x="-6" y="8" width="12" height="14" fill="#D9A066" />
            <path d="M-44 60 Q-42 20 0 20 Q42 20 44 60Z" fill="#fff" />
            <g transform="rotate(-24 -33 30)">
              <rect
                x="-41"
                y="27"
                width="16"
                height="7"
                rx="1"
                fill="#042C53"
              />
              <path
                d="M-39 28 V33 M-35 28 V33 M-31 28 V33"
                stroke="#EF9F27"
                strokeWidth="1.5"
              />
            </g>
            <g transform="rotate(24 33 30)">
              <rect
                x="25"
                y="27"
                width="16"
                height="7"
                rx="1"
                fill="#042C53"
              />
              <path
                d="M27 28 V33 M31 28 V33 M35 28 V33"
                stroke="#EF9F27"
                strokeWidth="1.5"
              />
            </g>
            <path d="M-10 20 L0 32 L10 20Z" fill="#D9A066" />
            <path d="M-3 28 L3 28 L4 46 L0 50 L-4 46Z" fill="#042C53" />
            <circle cx="-12" cy="42" r="2" fill="#EF9F27" />
            <circle cx="-12" cy="53" r="2" fill="#EF9F27" />
            <circle cx="12" cy="42" r="2" fill="#EF9F27" />
            <circle cx="12" cy="53" r="2" fill="#EF9F27" />
            <circle cx="-19" cy="-5" r="4" fill="#D9A066" />
            <circle cx="19" cy="-5" r="4" fill="#D9A066" />
            <circle cx="0" cy="-6" r="19" fill="#D9A066" />
            <path
              d="M-17 0 Q-17 22 0 25 Q17 22 17 0 Q10 9 0 9 Q-10 9 -17 0Z"
              fill="#F1EFE8"
              stroke="#B4B2A9"
              strokeWidth="0.8"
            />
            <path
              d="M-8 -10 L-3 -11 M3 -11 L8 -10"
              stroke="#B4B2A9"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <circle cx="-7" cy="-5" r="2" fill="#2C2C2A" />
            <circle cx="7" cy="-5" r="2" fill="#2C2C2A" />
            <path
              d="M-6 4 Q0 1 6 4 Q0 7 -6 4Z"
              fill="#fff"
              stroke="#B4B2A9"
              strokeWidth="0.6"
            />
            <path
              d="M-20 -20 Q-20 -37 0 -37 Q20 -37 20 -20Z"
              fill="#fff"
              stroke="#D3D1C7"
            />
            <rect x="-21" y="-23" width="42" height="8" rx="2" fill="#042C53" />
            <circle cx="0" cy="-19" r="4.5" fill="#EF9F27" />
            <path
              d="M0 -22 V-16 M-2.5 -17.5 Q0 -14.5 2.5 -17.5"
              stroke="#042C53"
              strokeWidth="1"
              fill="none"
            />
          </g>
        </>
      );
  }
}

function getStoredRoleAvatarSvg(roleKey: RoleAvatarKey): string {
  if (typeof window === "undefined") return "";
  try {
    const raw = window.localStorage.getItem("user");
    if (!raw) return "";
    const parsed = JSON.parse(raw) as {
      role_avatar?: { role?: string; svg?: string } | null;
    };
    const ra = parsed?.role_avatar;
    if (!ra || typeof ra.svg !== "string") return "";
    if (ra.role && ra.role.toLowerCase() !== roleKey) return "";
    return ra.svg.trim();
  } catch {
    return "";
  }
}

export function RoleAvatar({
  role,
  avatarUrl,
  avatarSvg,
  name,
  size = "sm",
  className = "",
  decorative = false,
}: RoleAvatarProps) {
  const reactId = useId();
  const clipId = `role-avatar-clip-${reactId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  const roleKey = resolveRoleAvatarKey(role);
  const meta = ROLE_AVATAR_META[roleKey];
  const normalizedUrl = typeof avatarUrl === "string" ? avatarUrl.trim() : "";
  const explicitSvg = typeof avatarSvg === "string" ? avatarSvg.trim() : "";
  const backendSvg = explicitSvg || getStoredRoleAvatarSvg(roleKey);
  const svgDataUri = backendSvg
    ? `data:image/svg+xml;utf8,${encodeURIComponent(backendSvg)}`
    : "";
  const activeSrc = normalizedUrl || svgDataUri;
  const showImage = Boolean(activeSrc) && failedUrl !== activeSrc;

  const accessibleLabel = name
    ? `Avatar ${name} (${meta.label})`
    : `Avatar peran ${meta.label}`;

  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full overflow-hidden select-none ring-1 ring-black/5 dark:ring-white/15 ${SIZE_CLASSES[size]} ${className}`}
      style={{ backgroundColor: meta.bgHex }}
      title={decorative ? undefined : accessibleLabel}
    >
      {showImage ? (
        <img
          src={activeSrc}
          alt={decorative ? "" : accessibleLabel}
          className="w-full h-full object-cover"
          onError={() => setFailedUrl(activeSrc)}
        />
      ) : (
        <svg
          viewBox="-56 -56 112 112"
          className="w-full h-full block"
          role={decorative ? undefined : "img"}
          aria-hidden={decorative || undefined}
          aria-label={decorative ? undefined : accessibleLabel}
        >
          <defs>
            <clipPath id={clipId}>
              <circle r="56" />
            </clipPath>
          </defs>
          {renderRoleIllustration(roleKey, clipId)}
        </svg>
      )}
    </span>
  );
}
