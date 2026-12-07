export type ProfileTab = "profile" | "settings";

export const AUTO_LOCK_PRESETS = [
  "0",
  "1",
  "5",
  "10",
  "15",
  "30",
  "60",
] as const;

export function resolvePresetFromMinutes(minutes: number): {
  preset: string;
  customValue: string;
} {
  const safe = Number.isFinite(minutes) ? Math.max(0, Math.trunc(minutes)) : 0;
  const asStr = String(safe);
  if ((AUTO_LOCK_PRESETS as readonly string[]).includes(asStr)) {
    return { preset: asStr, customValue: safe > 0 ? asStr : "10" };
  }
  return { preset: "custom", customValue: String(safe) };
}

export function getOwnerTypeLabel(ownerType?: string): string {
  if (ownerType === "company") return "Perusahaan";
  if (ownerType === "individual") return "Perorangan";
  return "—";
}

export function extractApiError(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}
