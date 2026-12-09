import { Brain } from "lucide-react";
import { PageToolbar } from "../../components/layout";
import {
  DataTable,
  type Column,
  StatusChip,
  ProgressBar,
  AlertBanner,
} from "../../components/ui";
import { DetailModal } from "../../components/modals";
import { ManualQuotaModal } from "./components/ManualQuotaModal";
import { AiQuotaModal } from "./components/AiQuotaModal";
import type { Ship } from "../../services/ships";
import { useQuotaAudit } from "./hooks/useQuotaAudit";
import { useRbacPermission } from "../rbac/useRbacPermission";

export function QuotaAuditPage() {
  const { canCreate, canEdit } = useRbacPermission("/regulator/audit");
  const canAdjustQuota = canCreate || canEdit;
  const {
    ships,
    loading,
    search,
    setSearch,
    errorMsg,
    setErrorMsg,
    toast,
    setToast,
    selectedAuditShip,
    isAuditDetailOpen,
    openAuditDetail,
    closeAuditDetail,
    isOverrideOpen,
    selectedShipForOverride,
    handleOpenOverride,
    handleCloseOverride,
    handleOverrideSave,
    isAiOpen,
    selectedShipForAi,
    aiPredicting,
    aiResult,
    aiError,
    handleOpenAiPrediction,
    handleCloseAi,
    handleApplyRecommendationFromAiModal,
  } = useQuotaAudit();

  const cols: Column<Ship>[] = [
    {
      key: "ship",
      header: "Kapal / Registrasi",
      flex: 3,
      minWidth: 170,
      render: (r) => {
        const q = r.current_year_quota;
        const hasQuota = Boolean(q && typeof q === "object");
        const pct = hasQuota ? q!.quota_percentage : null;
        const isCritical = pct !== null && pct < 15;
        return (
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-sm font-semibold truncate">{r.name}</span>
              <span className="sm:hidden">
                {!hasQuota ? (
                  <StatusChip
                    label="Belum Diatur"
                    bg="#EEF1F6"
                    color="#4A5872"
                  />
                ) : isCritical ? (
                  <StatusChip label="Kritis" bg="#FFF1E0" color="#B54708" />
                ) : (
                  <StatusChip label="Aman" />
                )}
              </span>
            </div>
            <div className="text-xs text-soft tabular-nums truncate">
              {r.registration_number} · {r.home_port || "—"}
              {r.owner_name ? (
                <span className="xl:hidden"> · {r.owner_name}</span>
              ) : null}
            </div>
            {hasQuota && (
              <div className="sm:hidden mt-1.5 flex items-center gap-2 text-[11px] text-soft tabular-nums">
                <span>
                  Alokasi:{" "}
                  <strong className="text-strong">
                    {Number(q!.total_quota).toLocaleString("id-ID")} kg
                  </strong>
                </span>
                <span>·</span>
                <span>
                  Sisa: <strong className="text-strong">{pct}%</strong>
                </span>
              </div>
            )}
          </div>
        );
      },
    },
    {
      key: "quota",
      header: "Alokasi Kuota",
      flex: 1.5,
      minWidth: 96,
      align: "right",
      hideOnMobile: true,
      render: (r) => {
        const q = r.current_year_quota;
        if (!q || typeof q !== "object") {
          return <span className="text-xs text-soft italic">Belum diatur</span>;
        }
        return (
          <span className="text-sm tabular-nums font-semibold whitespace-nowrap">
            {Number(q.total_quota).toLocaleString("id-ID")} kg
          </span>
        );
      },
    },
    {
      key: "rem",
      header: "Sisa Kuota",
      flex: 2,
      minWidth: 130,
      hideOnMobile: true,
      render: (r) => {
        const q = r.current_year_quota;
        if (!q || typeof q !== "object") {
          return <span className="text-xs text-soft">—</span>;
        }
        return <ProgressBar width={`${q.quota_percentage}%`} showText />;
      },
    },
    {
      key: "owner",
      header: "Pemilik",
      flex: 1.5,
      minWidth: 90,
      className: "!hidden xl:!block",
      render: (r) => (
        <span className="text-xs text-soft truncate block">{r.owner_name || "—"}</span>
      ),
    },
    {
      key: "st",
      header: "Status",
      flex: 1,
      minWidth: 88,
      align: "center",
      hideOnMobile: true,
      render: (r) => {
        const q = r.current_year_quota;
        if (!q || typeof q !== "object") {
          return (
            <StatusChip label="Belum Diatur" bg="#EEF1F6" color="#4A5872" />
          );
        }
        const pct = q.quota_percentage;
        return pct < 15 ? (
          <StatusChip label="Kritis" bg="#FFF1E0" color="#B54708" />
        ) : (
          <StatusChip label="Aman" />
        );
      },
    },
    {
      key: "aksi",
      header: "Tindakan",
      minWidth: 132,
      className: "sm:!min-w-[196px]",
      align: "right",
      render: (r) => (
        <div
          className="flex items-center gap-1.5 sm:gap-2 justify-end"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => handleOpenAiPrediction(r)}
            className="w-8 h-8 sm:w-auto sm:h-auto sm:px-2.5 sm:py-1.5 rounded-md border border-purple-200 dark:border-purple-500/30 bg-purple-50 dark:bg-purple-950/20 text-purple-600 dark:text-purple-400 text-xs font-semibold cursor-pointer transition-colors flex items-center justify-center gap-1.5 shrink-0"
            title="Rekomendasi kuota AI"
          >
            <Brain size={15} aria-hidden="true" />
            <span className="hidden sm:inline">Prediksi AI</span>
          </button>
          {canAdjustQuota && (
            <button
              type="button"
              onClick={() => handleOpenOverride(r)}
              className="h-8 sm:h-auto px-2.5 py-1 sm:py-1.5 rounded-md border border-fco-border bg-white dark:bg-slate-800 hover:surface-page text-fco-blue text-xs font-semibold cursor-pointer transition-colors shrink-0"
            >
              Sesuaikan
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageToolbar
        title="Pemantauan Kuota Kapal"
        desc="Pantau realisasi tangkapan dan sisa kuota kapal."
        searchPlaceholder="Cari kapal / nomor registrasi..."
        searchValue={search}
        onSearchChange={setSearch}
        addLabel={canAdjustQuota ? "Atur Kuota" : undefined}
        onAdd={canAdjustQuota ? () => handleOpenOverride() : undefined}
      />

      {toast && (
        <div className="mb-5">
          <AlertBanner
            variant="success"
            message={toast}
            onDismiss={() => setToast(null)}
          />
        </div>
      )}

      {errorMsg && (
        <div className="mb-5">
          <AlertBanner
            variant="error"
            message={errorMsg}
            onDismiss={() => setErrorMsg(null)}
          />
        </div>
      )}

      <DataTable
        columns={cols}
        rows={ships}
        rowKey={(r) => String(r.id)}
        loading={loading}
        emptyText="Belum ada kapal."
        onRowClick={openAuditDetail}
      />

      {/* Detail Pop-up Modal */}
      <DetailModal
        open={isAuditDetailOpen}
        title={
          selectedAuditShip
            ? `Audit Kuota: ${selectedAuditShip.name}`
            : "Detail Audit Kuota Kapal"
        }
        subtitle="Realisasi tangkapan, sisa kuota tahunan, dan status kepatuhan."
        badge={
          selectedAuditShip
            ? (() => {
                const q = selectedAuditShip.current_year_quota;
                if (!q || typeof q !== "object") {
                  return (
                    <StatusChip
                      label="Belum Diatur"
                      bg="#EEF1F6"
                      color="#4A5872"
                    />
                  );
                }
                const pct = q.quota_percentage;
                return pct < 15 ? (
                  <StatusChip label="Kritis" bg="#FFF1E0" color="#B54708" />
                ) : (
                  <StatusChip label="Aman" />
                );
              })()
            : undefined
        }
        onClose={closeAuditDetail}
        actions={
          selectedAuditShip && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const target = selectedAuditShip;
                  closeAuditDetail();
                  handleOpenAiPrediction(target);
                }}
                className="h-9 px-3.5 rounded-xs border border-purple-200 dark:border-purple-500/30 bg-purple-50 dark:bg-purple-950/20 text-purple-600 dark:text-purple-300 text-xs font-semibold cursor-pointer transition-colors flex items-center gap-1.5"
              >
                <Brain size={14} />
                <span>AI Predict</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = selectedAuditShip;
                  closeAuditDetail();
                  handleOpenOverride(target);
                }}
                className="h-9 px-3.5 rounded-xs border border-fco-border-subtle surface-inset hover:surface-page text-xs font-semibold text-fco-blue cursor-pointer transition-colors"
              >
                Sesuaikan
              </button>
            </div>
          )
        }
        fields={[
          {
            label: "Nomor Registrasi",
            value: (
              <span className="font-mono font-bold text-fco-blue">
                {selectedAuditShip?.registration_number}
              </span>
            ),
          },
          {
            label: "Pemilik Kapal",
            value: selectedAuditShip?.owner_name || "—",
          },
          {
            label: "Kuota Total Tahunan",
            value:
              selectedAuditShip?.current_year_quota &&
              typeof selectedAuditShip.current_year_quota === "object"
                ? `${Number(selectedAuditShip.current_year_quota.total_quota).toLocaleString("id-ID")} kg`
                : "—",
          },
          {
            label: "Realisasi Tangkapan",
            value:
              selectedAuditShip?.current_year_quota &&
              typeof selectedAuditShip.current_year_quota === "object"
                ? `${Number(selectedAuditShip.current_year_quota.used_quota).toLocaleString("id-ID")} kg (${selectedAuditShip.current_year_quota.quota_percentage}%)`
                : "—",
          },
          {
            label: "Sisa Kuota Resmi",
            value:
              selectedAuditShip?.current_year_quota &&
              typeof selectedAuditShip.current_year_quota === "object"
                ? `${Number(selectedAuditShip.current_year_quota.remaining_quota).toLocaleString("id-ID")} kg`
                : "—",
            fullWidth: true,
          },
        ]}
      />

      {/* Manual Quota Quick Modal */}
      <ManualQuotaModal
        isOpen={isOverrideOpen}
        ship={selectedShipForOverride}
        ships={ships}
        onClose={handleCloseOverride}
        onSave={handleOverrideSave}
      />

      {/* AI Quota Quick Modal */}
      <AiQuotaModal
        open={isAiOpen}
        ship={selectedShipForAi}
        predicting={aiPredicting}
        result={aiResult}
        error={aiError}
        onClose={handleCloseAi}
        onApplyRecommendation={handleApplyRecommendationFromAiModal}
      />
    </div>
  );
}
