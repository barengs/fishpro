import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Link2 } from "lucide-react";
import {
  blockchainService,
  type BlockchainBlock,
  type BlockchainStatus,
} from "../../services/blockchain";
import { formatNumber, formatShortHash } from "../../utils";

interface BlockchainCardProps {
  detailTo?: string;
  detailLabel?: string;
  title?: string;
  subtitle?: string;
}

export function BlockchainCard({
  detailTo = "/admin/blockchain",
  detailLabel = "Lihat catatan blockchain",
  title = "Integritas Blockchain",
  subtitle = "Status ledger & rantai verifikasi",
}: BlockchainCardProps) {
  const [status, setStatus] = useState<BlockchainStatus | null>(null);
  const [lastBlock, setLastBlock] = useState<BlockchainBlock | null>(null);

  useEffect(() => {
    let ignore = false;
    async function loadStatus() {
      try {
        const [statusData, blocksData] = await Promise.all([
          blockchainService.getStatus().catch(() => null),
          blockchainService.getBlocks().catch(() => []),
        ]);
        if (ignore) return;
        if (statusData) setStatus(statusData);
        if (blocksData.length > 0) {
          setLastBlock(blocksData[blocksData.length - 1]);
        } else {
          setLastBlock(null);
        }
      } catch {
        // Ignored
      }
    }
    loadStatus();
    return () => {
      ignore = true;
    };
  }, []);

  const blockCount = status ? status.block_count : 0;
  const txCount = status ? status.transaction_count : 0;
  const shortHash = lastBlock?.hash
    ? formatShortHash(lastBlock.hash, 6, 4)
    : "—";
  const isChainValid = status ? status.valid : false;

  return (
    <section className="bg-white dark:bg-[#0f1729] border border-[#E5E7EB] dark:border-[#1f2a42] rounded-2xl flex flex-col justify-between h-full shadow-subtle overflow-hidden">
      <div>
        <div className="px-5 pt-5 pb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-7 h-7 rounded-lg bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Link2 size={15} strokeWidth={2} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="m-0 text-[15px] font-bold text-ink dark:text-[#e8edf7] truncate tracking-tight">
                {title}
              </h2>
              <p className="m-0 text-[11.5px] text-subtext dark:text-[#98a6c0] truncate">
                {subtitle}
              </p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 text-[11.5px] font-semibold px-2.5 py-0.5 rounded-full shrink-0 ${
              isChainValid
                ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                : "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                isChainValid ? "bg-emerald-500" : "bg-amber-500"
              }`}
            />
            {isChainValid ? "Valid" : "Perlu dicek"}
          </span>
        </div>

        <div className="px-5 pt-1">
          <div className="flex justify-between items-center py-3 border-t border-[#F1F5F9] dark:border-slate-800">
            <span className="text-[13px] text-subtext dark:text-[#98a6c0]">Total blok</span>
            <span className="text-[13.5px] font-bold text-ink dark:text-white tabular-nums">
              {formatNumber(blockCount)}
            </span>
          </div>
          <div className="flex justify-between items-center py-3 border-t border-[#F1F5F9] dark:border-slate-800">
            <span className="text-[13px] text-subtext dark:text-[#98a6c0]">Transaksi masuk</span>
            <span className="text-[13.5px] font-bold text-ink dark:text-white tabular-nums">
              {formatNumber(txCount)}
            </span>
          </div>
          <div className="flex justify-between items-center py-3 border-t border-[#F1F5F9] dark:border-slate-800">
            <span className="text-[13px] text-subtext dark:text-[#98a6c0]">Blok terakhir</span>
            <span className="text-[12.5px] font-mono font-medium text-ink dark:text-white">
              {shortHash}
            </span>
          </div>
        </div>
      </div>

      <div className="px-5 py-3.5 border-t border-[#F1F5F9] dark:border-slate-800">
        <Link
          to={detailTo}
          className="inline-flex items-center gap-1 text-[#4F46E5] dark:text-indigo-400 font-semibold text-[12.5px] no-underline hover:underline"
        >
          <span>{detailLabel}</span>
          <ArrowUpRight size={13} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
