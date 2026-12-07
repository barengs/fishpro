import { useEffect, useRef, useState } from "react";
import {
  BarChart3,
  Brain,
  Clock,
  Cpu,
  LineChart,
  Play,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import {
  AlertBanner,
  LoadingButtonContent,
  Skeleton,
} from "../../../components/ui";
import {
  pnbpService,
  type PnbpHistoryResponse,
  type PnbpPredictionsData,
} from "../../../services/pnbp";
import { formatRupiah } from "../../../utils";

type ModelKey =
  | "regression"
  | "neural_network"
  | "nsga3_optimization"
  | "time_series";

interface ModelMeta {
  key: ModelKey;
  order: number;
  name: string;
  subtitle: string;
  typeLabel: string;
  weight: number;
  weightLabel: string;
  iconBg: string;
  barClass: string;
  Icon: typeof LineChart;
}

const AI_MODELS: ModelMeta[] = [
  {
    key: "regression",
    order: 1,
    name: "Linear Regression",
    subtitle:
      "Pemodelan tren linear baseline proyeksi pertumbuhan nilai produksi ikan.",
    typeLabel: "Statistik Linear",
    weight: 0.25,
    weightLabel: "Bobot 25%",
    iconBg:
      "bg-[#EFF6FF] dark:bg-blue-500/15 text-[#2563eb] dark:text-[#5b94ff]",
    barClass: "bg-[#2563eb] dark:bg-[#5b94ff]",
    Icon: LineChart,
  },
  {
    key: "neural_network",
    order: 2,
    name: "Neural Network (MLP)",
    subtitle:
      "Multi-Layer Perceptron untuk pola non-linear fluktuasi harga acuan & volume.",
    typeLabel: "Deep Learning",
    weight: 0.35,
    weightLabel: "Bobot 35%",
    iconBg:
      "bg-[#EEF2FF] dark:bg-indigo-500/15 text-[#4F46E5] dark:text-indigo-400",
    barClass: "bg-[#4F46E5] dark:bg-indigo-400",
    Icon: Brain,
  },
  {
    key: "nsga3_optimization",
    order: 3,
    name: "NSGA-III Optimizer",
    subtitle:
      "Optimasi genetika multi-objektif keseimbangan kelestarian & PNBP negara.",
    typeLabel: "Genetic Algorithm",
    weight: 0.25,
    weightLabel: "Bobot 25%",
    iconBg:
      "bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
    barClass: "bg-emerald-600 dark:bg-emerald-400",
    Icon: Cpu,
  },
  {
    key: "time_series",
    order: 4,
    name: "Time Series (ARIMA)",
    subtitle:
      "Analisis deret waktu memperhitungkan siklus musiman penangkapan laut.",
    typeLabel: "Autoregressive",
    weight: 0.15,
    weightLabel: "Bobot 15%",
    iconBg:
      "bg-amber-50 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400",
    barClass: "bg-amber-500 dark:bg-amber-400",
    Icon: BarChart3,
  },
];

const ZERO_PREDICTIONS: PnbpPredictionsData = {
  individual_predictions: {
    regression: 0,
    neural_network: 0,
    nsga3_optimization: 0,
    time_series: 0,
  },
  normalized_predictions: {
    regression: 0,
    neural_network: 0,
    nsga3_optimization: 0,
    time_series: 0,
  },
  final_prediction: 0,
  methods_used: [],
};

function unwrapPredictionsPayload(raw: unknown): PnbpPredictionsData | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as PnbpPredictionsData;
  const candidate = obj.data ?? obj.predictions ?? obj;
  if (!candidate || typeof candidate !== "object") return null;
  const record = candidate as PnbpPredictionsData;
  if (
    record.predictions &&
    typeof record.predictions === "object" &&
    !Array.isArray(record.predictions)
  ) {
    return {
      ...record.predictions,
      timestamp: record.predictions.timestamp || record.timestamp,
    };
  }
  return record;
}

function extractHistoryCount(res: PnbpHistoryResponse | null | undefined): number {
  if (!res) return 0;
  const rows = res.data ?? res.historical_data ?? [];
  if (typeof res.count === "number") return res.count;
  if (typeof res.data_count === "number") return res.data_count;
  return Array.isArray(rows) ? rows.length : 0;
}

function formatPredictionTimestamp(rawTs?: string): string {
  if (!rawTs) return "Belum ada eksekusi";
  const parsed = new Date(rawTs);
  if (Number.isNaN(parsed.getTime())) return rawTs;
  return parsed.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function PnbpAiPipelineTab() {
  const [predictionsData, setPredictionsData] =
    useState<PnbpPredictionsData>(ZERO_PREDICTIONS);
  const [historyCount, setHistoryCount] = useState<number>(0);
  const [hasServerPayload, setHasServerPayload] = useState(false);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [predicting, setPredicting] = useState(false);
  const [predError, setPredError] = useState<string | null>(null);
  const [predToast, setPredToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let ignore = false;

    const loadLiveBaseline = async () => {
      try {
        const histRes = await pnbpService.getHistory("database");
        if (ignore) return;
        const count = extractHistoryCount(histRes);
        setHistoryCount(count);

        if (count === 0) {
          // Real database has 0 catches: never load static sample/dummy file
          setPredictionsData(ZERO_PREDICTIONS);
          setHasServerPayload(false);
          return;
        }

        const predRes = await pnbpService.predictFuture({
          use_database_data: true,
        });
        if (ignore) return;
        const normalized = unwrapPredictionsPayload(predRes);
        if (normalized) {
          setPredictionsData(normalized);
          setHasServerPayload(true);
        }
      } catch {
        if (!ignore) {
          setPredictionsData(ZERO_PREDICTIONS);
          setHistoryCount(0);
          setHasServerPayload(false);
        }
      } finally {
        if (!ignore) setLoadingInitial(false);
      }
    };

    void loadLiveBaseline();

    return () => {
      ignore = true;
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const handleRunPrediction = async () => {
    setPredicting(true);
    setPredError(null);
    try {
      const [histRes, predRes] = await Promise.all([
        pnbpService.getHistory("database").catch(() => null),
        pnbpService.predictFuture({ use_database_data: true }),
      ]);
      const count = extractHistoryCount(histRes);
      setHistoryCount(count);

      const normalized = unwrapPredictionsPayload(predRes);
      setPredictionsData(normalized || ZERO_PREDICTIONS);
      setHasServerPayload(Boolean(normalized));

      setPredToast(
        count === 0
          ? "Database tangkapan masih kosong, proyeksi bernilai Rp 0."
          : "Pipeline prediksi 4 model AI berhasil dieksekusi!",
      );
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      toastTimerRef.current = window.setTimeout(() => setPredToast(null), 4500);
    } catch (err: unknown) {
      setPredError(
        err instanceof Error ? err.message : "Gagal menjalankan prediksi AI",
      );
    } finally {
      setPredicting(false);
    }
  };

  const individual = predictionsData.individual_predictions;
  const normalizedScores = predictionsData.normalized_predictions;

  const modelValues = AI_MODELS.map((m) => ({
    ...m,
    value:
      individual && typeof individual[m.key] === "number"
        ? Number(individual[m.key])
        : 0,
    score:
      normalizedScores && typeof normalizedScores[m.key] === "number"
        ? Number(normalizedScores[m.key])
        : 0,
  }));

  const maxModelValue = Math.max(...modelValues.map((m) => m.value), 0);
  const weightedEnsembleRupiah = modelValues.reduce(
    (sum, m) => sum + m.value * m.weight,
    0,
  );
  const finalNormScore =
    typeof predictionsData.final_prediction === "number"
      ? predictionsData.final_prediction
      : 0;
  const activeMethodCount =
    predictionsData.methods_used?.length || (historyCount > 0 ? 4 : 0);

  return (
    <div className="flex flex-col gap-5">
      <AlertBanner
        variant="success"
        message={predToast || ""}
        onDismiss={() => setPredToast(null)}
        className="mb-0"
      />
      <AlertBanner
        variant="error"
        message={predError || ""}
        onDismiss={() => setPredError(null)}
        className="mb-0"
      />

      {/* Unified Pipeline Action Header Card */}
      <section className="bg-white dark:bg-[#0f1729] border border-[#E5E7EB] dark:border-[#1f2a42] rounded-xl p-5 sm:p-6 shadow-subtle flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="w-9 h-9 rounded-md bg-[#EEF2FF] dark:bg-indigo-500/15 text-[#2563eb] dark:text-[#5b94ff] flex items-center justify-center shrink-0 mt-0.5">
            <Sparkles size={18} strokeWidth={2} aria-hidden="true" />
          </span>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="m-0 text-base font-bold text-strong tracking-tight">
                Pipeline Prediksi PNBP AI (Ensemble 4 Model)
              </h2>
              {predictionsData.timestamp && (
                <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-sm bg-[#F8FAFC] dark:bg-slate-800/80 border border-[#E5E7EB] dark:border-slate-700 text-soft">
                  <Clock size={11} aria-hidden="true" />
                  <span>
                    {formatPredictionTimestamp(predictionsData.timestamp)}
                  </span>
                </span>
              )}
            </div>
            <p className="m-0 mt-1 text-xs sm:text-sm text-soft leading-relaxed max-w-2xl">
              Menjalankan 4 model analitis sekaligus terhadap histori tangkapan
              aktual database untuk memproyeksikan potensi penerimaan PNBP.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRunPrediction}
          disabled={predicting}
          aria-busy={predicting || undefined}
          className="inline-flex items-center justify-center gap-2 h-10 px-4.5 rounded-lg border-0 bg-[#2563eb] hover:bg-[#1d4ed8] dark:bg-[#5b94ff] dark:hover:bg-[#78a7ff] text-white text-xs sm:text-sm font-semibold cursor-pointer transition-colors disabled:opacity-60 shrink-0 whitespace-nowrap"
        >
          <LoadingButtonContent loading={predicting}>
            {hasServerPayload ? (
              <RefreshCw size={15} aria-hidden="true" />
            ) : (
              <Play size={15} aria-hidden="true" />
            )}
            <span>
              {hasServerPayload
                ? "Perbarui Prediksi AI"
                : "Jalankan Prediksi AI"}
            </span>
          </LoadingButtonContent>
        </button>
      </section>

      {/* 4 AI Models Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {modelValues.map((m) => (
          <section
            key={m.key}
            className="bg-white dark:bg-[#0f1729] border border-[#E5E7EB] dark:border-[#1f2a42] rounded-xl p-5 shadow-subtle flex flex-col justify-between gap-4"
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <div
                  className={`w-9 h-9 rounded-md flex items-center justify-center shrink-0 ${m.iconBg}`}
                >
                  <m.Icon size={18} strokeWidth={2} aria-hidden="true" />
                </div>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-sm surface-inset border text-soft tabular-nums">
                  {m.weightLabel}
                </span>
              </div>

              <h3 className="m-0 text-sm sm:text-[15px] font-bold text-strong tracking-tight">
                {m.order}. {m.name}
              </h3>
              <p className="m-0 text-xs text-soft mt-1 leading-relaxed">
                {m.subtitle}
              </p>
            </div>

            <div className="pt-3 border-t border-[#E5E7EB]/80 dark:border-[#1f2a42] space-y-2">
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <span className="text-soft">Tipe</span>
                <span className="font-semibold text-strong">{m.typeLabel}</span>
              </div>
              <div className="flex items-baseline justify-between gap-2 text-xs">
                <span className="text-soft">Estimasi</span>
                {loadingInitial ? (
                  <Skeleton className="h-4 w-20 rounded-sm" />
                ) : (
                  <span className="font-bold text-strong tabular-nums">
                    {formatRupiah(Math.round(m.value), false)}
                  </span>
                )}
              </div>
            </div>
          </section>
        ))}
      </div>

      {/* Results & Comparison Card */}
      <section className="bg-white dark:bg-[#0f1729] border border-[#E5E7EB] dark:border-[#1f2a42] rounded-xl p-5 sm:p-6 shadow-subtle">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="m-0 text-base font-bold text-strong tracking-tight">
              Hasil Proyeksi Ensemble PNBP
            </h3>
            <p className="m-0 text-xs text-soft mt-0.5">
              Ringkasan gabungan hasil prediksi 4 metode berdasarkan riwayat
              penimbangan aktual di database ({historyCount} catatan).
            </p>
          </div>
        </div>

        {loadingInitial ? (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <Skeleton className="h-20 w-full rounded-lg" />
              <Skeleton className="h-20 w-full rounded-lg" />
              <Skeleton className="h-20 w-full rounded-lg" />
            </div>
            <Skeleton className="h-28 w-full rounded-lg" />
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            {/* Key Ensemble Summary Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="surface-inset border rounded-lg p-4">
                <div className="text-xs text-soft mb-1">
                  Proyeksi Ensemble Tertimbang
                </div>
                <div className="text-lg sm:text-xl font-extrabold text-[#2563eb] dark:text-[#5b94ff] tabular-nums">
                  {formatRupiah(Math.round(weightedEnsembleRupiah), false)}
                </div>
                <div className="text-[11px] text-soft mt-1">
                  Kombinasi bobot 25% · 35% · 25% · 15%
                </div>
              </div>

              <div className="surface-inset border rounded-lg p-4">
                <div className="text-xs text-soft mb-1">
                  Skor Indeks Normalisasi
                </div>
                <div className="text-lg sm:text-xl font-extrabold text-strong tabular-nums">
                  {(finalNormScore * 100).toFixed(1)}%
                </div>
                <div className="text-[11px] text-soft mt-1">
                  Rasio posisi dalam rentang MinMax 4 model
                </div>
              </div>

              <div className="surface-inset border rounded-lg p-4">
                <div className="text-xs text-soft mb-1">
                  Sumber Data &amp; Pembaruan
                </div>
                <div className="text-base sm:text-lg font-bold text-strong tabular-nums">
                  {historyCount} Data Historis
                </div>
                <div className="text-[11px] text-soft mt-1">
                  {activeMethodCount > 0 && predictionsData.timestamp
                    ? `${activeMethodCount} model · ${formatPredictionTimestamp(predictionsData.timestamp)}`
                    : "Belum ada data tangkapan di server"}
                </div>
              </div>
            </div>

            {/* Comparative Horizontal Bars */}
            <div className="space-y-3 pt-1">
              {modelValues.map((m) => {
                const barWidth =
                  m.value <= 0 || maxModelValue <= 0
                    ? 0
                    : Math.max(4, Math.round((m.value / maxModelValue) * 100));
                return (
                  <div key={m.key} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-semibold text-strong truncate">
                          {m.order}. {m.name}
                        </span>
                        <span className="text-[11px] text-soft shrink-0">
                          ({m.weightLabel})
                        </span>
                      </div>
                      <span className="font-bold text-strong tabular-nums shrink-0">
                        {formatRupiah(Math.round(m.value), false)}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#F1F5F9] dark:bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${m.barClass}`}
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {hasServerPayload && (
              <details className="text-xs">
                <summary className="cursor-pointer font-semibold text-soft hover:text-strong select-none">
                  Lihat Payload Respons Mentah (JSON)
                </summary>
                <div className="mt-2.5 p-3.5 rounded-lg surface-inset border font-mono text-[11.5px] overflow-x-auto max-h-60">
                  <pre className="m-0">
                    {JSON.stringify(predictionsData, null, 2)}
                  </pre>
                </div>
              </details>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
