import type { WppPotentialItem } from "../../services/dashboard/types";

export const MONTH_LETTERS = [
  "J",
  "F",
  "M",
  "A",
  "M",
  "J",
  "J",
  "A",
  "S",
  "O",
  "N",
  "D",
];

export const MONTH_ALIASES: Array<{ tokens: string[]; idx: number }> = [
  { tokens: ["januari", "jan"], idx: 0 },
  { tokens: ["februari", "feb"], idx: 1 },
  { tokens: ["maret", "mar"], idx: 2 },
  { tokens: ["april", "apr"], idx: 3 },
  { tokens: ["mei", "may"], idx: 4 },
  { tokens: ["juni", "jun"], idx: 5 },
  { tokens: ["juli", "jul"], idx: 6 },
  { tokens: ["agustus", "agu", "aug"], idx: 7 },
  { tokens: ["september", "sep"], idx: 8 },
  { tokens: ["oktober", "okt", "oct"], idx: 9 },
  { tokens: ["november", "nov"], idx: 10 },
  { tokens: ["desember", "des", "dec"], idx: 11 },
];

export function cleanWppCode(raw?: string): string {
  return String(raw || "")
    .toUpperCase()
    .replace(/WPPNRI|WPP|NRI|-|\s+/g, "")
    .trim();
}

export function getOceanCaption(item: {
  ocean?: string;
  wpp_name?: string;
  code?: string;
}): string {
  const raw = (item.ocean || item.wpp_name || "").trim();
  if (!raw) return `Wilayah WPP ${item.code || ""}`;
  return raw.replace(/^Perairan\s+/i, "");
}

export function getSpotlightSubheading(item: WppPotentialItem): string {
  const raw = (item.ocean || item.wpp_name || "").trim();
  if (!raw) return "Perairan Indonesia";
  if (/^(Perairan|Samudera|Laut|Teluk|Selat)/i.test(raw)) {
    return /^Perairan/i.test(raw) ? raw : `Perairan ${raw}`;
  }
  return raw;
}

/**
 * Returns a 12-month array with intensities:
 * 2 = primary peak month, 1 = shoulder/adjacent month, 0 = inactive.
 */
export function parsePeakMonthsToHeatmap(peakMonths?: string): number[] {
  const result = new Array<number>(12).fill(0);
  if (!peakMonths) return result;
  const text = peakMonths.toLowerCase();
  if (text.includes("belum") || text.includes("tidak")) return result;
  if (text.includes("sepanjang")) {
    return new Array<number>(12).fill(2);
  }

  const matchedIndices: number[] = [];
  for (const entry of MONTH_ALIASES) {
    if (entry.tokens.some((tok) => new RegExp(`\\b${tok}\\b`, "i").test(text))) {
      matchedIndices.push(entry.idx);
    }
  }

  if (matchedIndices.length === 0) return result;

  // Handle range like "Maret - Mei" or "Apr–Jun"
  if (matchedIndices.length === 2 && /[-–]|s\.?d|hingga|sampai/i.test(text)) {
    const [start, end] = matchedIndices;
    if (start <= end) {
      for (let i = start; i <= end; i++) result[i] = 2;
    } else {
      for (let i = start; i < 12; i++) result[i] = 2;
      for (let i = 0; i <= end; i++) result[i] = 2;
    }
  } else {
    for (const idx of matchedIndices) {
      result[idx] = 2;
    }
  }

  // Add subtle shoulder highlight next to active peaks matching mockup
  const basePeaks = [...result];
  for (let i = 0; i < 12; i++) {
    if (basePeaks[i] === 2) {
      const prev = (i + 11) % 12;
      const next = (i + 1) % 12;
      if (result[prev] === 0) result[prev] = 1;
      if (result[next] === 0) result[next] = 1;
    }
  }

  return result;
}

export interface BarStyleConfig {
  fillClass: string;
  activeBorderClass: string;
  activeCircleClass: string;
  activeLabelClass: string;
  inactiveCircleBorder: string;
}

export const RANK_BAR_STYLES: BarStyleConfig[] = [
  {
    fillClass:
      "bg-[#C7D2FE] text-[#1E1B4B] dark:bg-indigo-500/75 dark:text-white",
    activeBorderClass: "border-2 border-[#4F46E5] dark:border-indigo-400",
    activeCircleClass:
      "bg-[#4F46E5] dark:bg-indigo-500 text-white border-2 border-[#4F46E5] dark:border-indigo-400 shadow-sm",
    activeLabelClass: "text-[#4F46E5] dark:text-indigo-400",
    inactiveCircleBorder:
      "border-2 border-[#4F46E5] dark:border-indigo-400 text-[#4F46E5] dark:text-indigo-300",
  },
  {
    fillClass:
      "bg-[#A7F3D0] text-[#064E3B] dark:bg-emerald-500/70 dark:text-white",
    activeBorderClass: "border-2 border-[#10B981] dark:border-emerald-400",
    activeCircleClass:
      "bg-[#10B981] dark:bg-emerald-500 text-white border-2 border-[#10B981] dark:border-emerald-400 shadow-sm",
    activeLabelClass: "text-[#059669] dark:text-emerald-400",
    inactiveCircleBorder:
      "border-2 border-[#10B981] dark:border-emerald-400 text-ink dark:text-emerald-200",
  },
  {
    fillClass:
      "bg-[#BAE6FD] text-[#0C4A6E] dark:bg-cyan-500/70 dark:text-white",
    activeBorderClass: "border-2 border-[#0284C7] dark:border-cyan-400",
    activeCircleClass:
      "bg-[#0284C7] dark:bg-cyan-500 text-white border-2 border-[#0284C7] dark:border-cyan-400 shadow-sm",
    activeLabelClass: "text-[#0284C7] dark:text-cyan-400",
    inactiveCircleBorder:
      "border-2 border-[#0284C7] dark:border-cyan-400 text-ink dark:text-cyan-200",
  },
  {
    fillClass:
      "bg-[#DBEAFE] text-[#1E3A8A] dark:bg-blue-500/70 dark:text-white",
    activeBorderClass: "border-2 border-[#2563EB] dark:border-blue-400",
    activeCircleClass:
      "bg-[#2563EB] dark:bg-blue-500 text-white border-2 border-[#2563EB] dark:border-blue-400 shadow-sm",
    activeLabelClass: "text-[#2563EB] dark:text-blue-400",
    inactiveCircleBorder:
      "border-2 border-[#2563EB] dark:border-blue-400 text-ink dark:text-blue-200",
  },
  {
    fillClass:
      "bg-[#FDE68A] text-[#78350F] dark:bg-amber-500/75 dark:text-white",
    activeBorderClass: "border-2 border-[#D97706] dark:border-amber-400",
    activeCircleClass:
      "bg-[#D97706] dark:bg-amber-500 text-white border-2 border-[#D97706] dark:border-amber-400 shadow-sm",
    activeLabelClass: "text-[#D97706] dark:text-amber-400",
    inactiveCircleBorder:
      "border-2 border-[#D97706] dark:border-amber-400 text-ink dark:text-amber-200",
  },
];

export const NEUTRAL_BAR_STYLE: BarStyleConfig = {
  fillClass:
    "bg-[#DCE3EA] text-[#1E293B] dark:bg-slate-700/85 dark:text-slate-100",
  activeBorderClass: "border-2 border-[#4F46E5] dark:border-indigo-400",
  activeCircleClass:
    "bg-[#4F46E5] dark:bg-indigo-500 text-white border-2 border-[#4F46E5] dark:border-indigo-400 shadow-sm",
  activeLabelClass: "text-[#4F46E5] dark:text-indigo-400",
  inactiveCircleBorder:
    "border-2 border-[#CBD5E1] dark:border-slate-600 text-ink dark:text-slate-200",
};
