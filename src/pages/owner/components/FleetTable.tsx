import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Ship as ShipIcon } from "lucide-react";
import { ProgressBar, StatusChip } from "../../../components/ui";
import { Skeleton } from "../../../components/ui/Skeleton";
import { shipsService, type Ship } from "../../../services/ships";
import { authService } from "../../../services/auth";

interface FleetTableProps {
  ships?: Ship[];
}

export function FleetTable({ ships: propsShips }: FleetTableProps) {
  const [internalShips, setInternalShips] = useState<Ship[]>([]);
  const [internalLoading, setInternalLoading] = useState(true);

  const currentUser = authService.getStoredUser();
  const currentOwnerKey = `${currentUser?.id || ""}-${currentUser?.profile?.name || currentUser?.profile?.full_name || currentUser?.username || ""}`;

  const ships = propsShips ?? internalShips;
  const loading = propsShips ? false : internalLoading;

  useEffect(() => {
    if (propsShips) {
      return;
    }

    let ignore = false;
    async function loadFleet() {
      setInternalLoading(true);
      try {
        const user = authService.getStoredUser();
        const data = await shipsService.getFleetForOwner(user).catch(() => []);
        if (!ignore) {
          setInternalShips(data);
        }
      } catch {
        // Fallback to empty
      } finally {
        if (!ignore) {
          setInternalLoading(false);
        }
      }
    }

    loadFleet();

    return () => {
      ignore = true;
    };
  }, [currentOwnerKey, propsShips]);

  return (
    <section className="rounded-2xl border border-[#E5E7EB] dark:border-[#1f2a42] bg-white dark:bg-[#0f1729] shadow-subtle overflow-hidden flex flex-col justify-between h-full">
      <div>
        <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-7 h-7 rounded-lg bg-indigo-50 dark:bg-indigo-500/15 text-[#4F46E5] dark:text-indigo-400 flex items-center justify-center shrink-0">
              <ShipIcon size={15} strokeWidth={2} aria-hidden="true" />
            </span>
            <h2 className="m-0 text-[15px] font-bold text-ink dark:text-[#e8edf7] truncate tracking-tight">
              Armada Kapal ({ships.length})
            </h2>
          </div>
          <Link
            to="/owner/captains"
            className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#4F46E5] dark:text-indigo-400 hover:underline no-underline shrink-0"
          >
            <span>Kelola nahkoda</span>
            <ArrowUpRight size={13} aria-hidden="true" />
          </Link>
        </div>

        <div className="px-5 pb-4 overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E5E7EB] dark:border-slate-800 text-[11.5px] font-medium text-subtext dark:text-slate-400">
                <th className="py-2.5 pr-2 w-7 text-center font-medium hidden sm:table-cell">
                  No
                </th>
                <th className="py-2.5 pr-3 font-medium">Kapal</th>
                <th className="py-2.5 px-2 font-medium">Nahkoda</th>
                <th className="py-2.5 px-2 font-medium hidden md:table-cell">
                  Sisa kuota
                </th>
                <th className="py-2.5 pl-2 text-right font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9] dark:divide-slate-800/80">
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={`skel-fleet-${i}`}>
                    <td className="py-3 pr-2 hidden sm:table-cell">
                      <Skeleton className="h-4 w-5 mx-auto rounded-md" />
                    </td>
                    <td className="py-3 pr-3 space-y-1.5">
                      <Skeleton className="h-4 w-28 rounded-md" />
                      <Skeleton className="h-3 w-16 rounded-md opacity-60" />
                    </td>
                    <td className="py-3 px-2">
                      <Skeleton className="h-4 w-20 rounded-md" />
                    </td>
                    <td className="py-3 px-2 hidden md:table-cell">
                      <Skeleton className="h-2.5 w-20 rounded-md" />
                    </td>
                    <td className="py-3 pl-2 text-right">
                      <Skeleton className="h-6 w-20 ml-auto rounded-md" />
                    </td>
                  </tr>
                ))
              ) : ships.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-10 text-center text-[13px] text-subtext dark:text-slate-400"
                  >
                    Belum ada kapal dalam armada Anda.
                  </td>
                </tr>
              ) : (
                ships.map((s, i) => {
                  const quota = s.current_year_quota;
                  const hasQuota = Boolean(
                    quota && typeof quota.quota_percentage === "number",
                  );
                  const pct = hasQuota ? quota!.quota_percentage : 0;
                  const width = `${pct}%`;

                  const isIdle = !s.captain;
                  const isWarn = hasQuota && pct < 15;
                  const isWatch = hasQuota && pct < 35;

                  const chipLabel = !s.active
                    ? "Nonaktif"
                    : !hasQuota
                      ? "Belum diatur"
                      : isIdle
                        ? "Tanpa nahkoda"
                        : isWarn
                          ? "Kritis"
                          : isWatch
                            ? "Waspada"
                            : "Aktif";

                  const chipBg =
                    !s.active || !hasQuota
                      ? "#EEF1F6"
                      : isWarn
                        ? "#FFF1E0"
                        : isIdle
                          ? "#EEF1F6"
                          : "#E8F0FE";

                  const chipColor =
                    !s.active || !hasQuota
                      ? "#4A5872"
                      : isWarn
                        ? "#B54708"
                        : isIdle
                          ? "#4A5872"
                          : "#1A56DB";

                  return (
                    <tr
                      key={s.id || s.registration_number}
                      className="hover:bg-[#F9FAFB] dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 pr-2 text-center tabular-nums text-xs font-semibold text-subtext dark:text-slate-400 hidden sm:table-cell">
                        {i + 1}
                      </td>
                      <td className="py-3 pr-3 min-w-0">
                        <div className="text-[13px] font-semibold text-ink dark:text-slate-100 truncate max-w-[160px]">
                          {s.name}
                        </div>
                        <div className="text-[11px] font-mono text-faint tabular-nums">
                          {s.registration_number}
                        </div>
                      </td>
                      <td className="py-3 px-2 text-[12.5px] text-ink dark:text-slate-200 whitespace-nowrap">
                        {s.captain_name || (
                          <span className="text-subtext dark:text-slate-500">
                            Belum diatur
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-2 hidden md:table-cell min-w-[110px]">
                        {hasQuota ? (
                          <ProgressBar width={width} showText />
                        ) : (
                          <span className="text-[12px] text-subtext dark:text-slate-500 italic">
                            Belum diatur
                          </span>
                        )}
                      </td>
                      <td className="py-3 pl-2 text-right whitespace-nowrap">
                        <StatusChip
                          size="sm"
                          label={chipLabel}
                          bg={chipBg}
                          color={chipColor}
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
