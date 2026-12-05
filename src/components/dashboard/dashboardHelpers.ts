import type { FishCatch } from "../../services/catches";
import type { AdminDashboardData } from "../../services/dashboard/types";
import type { Ship } from "../../services/ships";

export function sortCatchesLatest(catches: FishCatch[]): FishCatch[] {
  return [...catches].sort((a, b) => {
    const tA = a.catch_date ? new Date(a.catch_date).getTime() : 0;
    const tB = b.catch_date ? new Date(b.catch_date).getTime() : 0;
    return tB - tA;
  });
}

export function calculateTotalCatchPnbp(catches: FishCatch[]): number {
  return catches.reduce((acc, c) => {
    const sum = (c.catch_details || []).reduce(
      (s, d) => s + (Number(d.pnbp) || 0),
      0,
    );
    return acc + sum;
  }, 0);
}

export function countCriticalShips(ships: Ship[]): number {
  return ships.filter(
    (s) =>
      s.current_year_quota &&
      typeof s.current_year_quota.quota_percentage === "number" &&
      s.current_year_quota.quota_percentage < 15,
  ).length;
}

export function buildWppDistributionFromCatches(
  catches: FishCatch[],
): AdminDashboardData["wpp_distribution"] {
  const wppMap = new Map<string, AdminDashboardData["wpp_distribution"][number]>();
  for (const c of catches) {
    for (const d of c.catch_details || []) {
      const code = String(d.wpp_name || "573").trim();
      const existing = wppMap.get(code) || {
        wpp_code: code,
        wpp_name: code,
        total_volume_kg: 0,
        transaction_count: 0,
      };
      existing.total_volume_kg += Number(d.quantity) || 0;
      existing.transaction_count += 1;
      wppMap.set(code, existing);
    }
  }
  return Array.from(wppMap.values());
}

export function buildMonthlyPnbpSeriesFromCatches(
  catches: FishCatch[],
): AdminDashboardData["monthly_pnbp_chart"] {
  const monthMap = new Map<
    string,
    AdminDashboardData["monthly_pnbp_chart"][number]
  >();

  for (const c of catches) {
    const rawDate = c.catch_date || c.created_at;
    if (!rawDate) continue;
    const d = new Date(rawDate);
    if (Number.isNaN(d.getTime())) continue;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const existing = monthMap.get(key) || {
      month: key,
      label: key,
      total_volume_kg: 0,
      total_pnbp: 0,
      record_count: 0,
      is_prediction: false,
    };
    const details = c.catch_details || [];
    existing.total_volume_kg += details.reduce(
      (s, det) => s + (Number(det.quantity) || 0),
      0,
    );
    existing.total_pnbp += details.reduce(
      (s, det) => s + (Number(det.pnbp) || 0),
      0,
    );
    existing.record_count += 1;
    monthMap.set(key, existing);
  }

  return Array.from(monthMap.keys())
    .sort()
    .map((k) => monthMap.get(k)!);
}
