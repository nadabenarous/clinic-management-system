import { useCallback, useEffect, useState } from "react";
import { ApiError, type ApiClient } from "../api";
import {
  EmptyState,
  ErrorBanner,
  Field,
  LoadingRows,
  SectionHeader,
  formatMoney,
  inputCls,
  secondaryBtnCls,
} from "../components/ui";
import type { StatsResponse } from "../types";

export function StatsView({ api }: { api: ApiClient }) {
  const [from, setFrom] = useState("2026-01-01");
  const [to, setTo] = useState("2027-12-31");
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [granularity, setGranularity] = useState<"day" | "month">("day");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setStats(await api.getStats(from, to));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Impossible de charger les statistiques.");
    } finally {
      setLoading(false);
    }
  }, [api, from, to]);

  useEffect(() => {
    void load();
  }, [load]);

  const totalConsultations = stats?.consultationsPerDay.reduce((a, d) => a + d.total, 0) ?? 0;
  const monthNames = ["Jan", "Fév", "Mar", "Avr", "Mai", "Juin", "Juil", "Aoû", "Sep", "Oct", "Nov", "Déc"];
  const monthlySeries = (() => {
    const map = new Map<string, { key: string; label: string; total: number }>();
    for (const d of stats?.consultationsPerDay ?? []) {
      const key = `${d.year}-${String(d.month).padStart(2, "0")}`;
      const label = `${monthNames[d.month - 1] ?? d.month} ${d.year}`;
      const prev = map.get(key);
      map.set(key, { key, label, total: (prev?.total ?? 0) + d.total });
    }
    return [...map.values()].sort((a, b) => a.key.localeCompare(b.key));
  })();
  const chartSeries =
    granularity === "day"
      ? (stats?.consultationsPerDay ?? []).map((d) => ({
          key: `${d.year}-${d.month}-${d.day}`,
          label: `${String(d.day).padStart(2, "0")}/${String(d.month).padStart(2, "0")}`,
          total: d.total,
        }))
      : monthlySeries;
  const maxBar = Math.max(1, ...chartSeries.map((d) => d.total));
  const maxDoc = Math.max(1, ...(stats?.topDoctors.map((d) => d.total) ?? [1]));
  const maxSpec = Math.max(1, ...(stats?.topSpecialties.map((s) => s.total) ?? [1]));

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Tableau de bord & Statistiques"
        description="Indicateurs financiers et activité médicale sur la période sélectionnée."
      />

      <ErrorBanner message={error} onDismiss={() => setError(null)} />

      <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 sm:flex-row sm:items-end">
        <div className="w-full sm:w-48">
          <Field label="Du">
            <input type="date" className={inputCls} value={from} onChange={(e) => setFrom(e.target.value)} />
          </Field>
        </div>
        <div className="w-full sm:w-48">
          <Field label="Au">
            <input type="date" className={inputCls} value={to} onChange={(e) => setTo(e.target.value)} />
          </Field>
        </div>
        <button type="button" onClick={() => void load()} className={secondaryBtnCls}>
          Actualiser
        </button>
      </div>

      {loading ? (
        <LoadingRows rows={4} />
      ) : !stats ? (
        <EmptyState title="Aucune donnée" description="Modifiez la période pour afficher les statistiques." />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="stat-card rounded-lg border border-slate-200 bg-white p-5">
              <div className="text-xs font-medium text-slate-500">Revenus encaissés</div>
              <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {formatMoney(stats.revenue)}
              </div>
              <div className="mt-1 text-xs text-slate-500">Paiements sur la période</div>
            </div>
            <div className="stat-card rounded-lg border border-slate-200 bg-white p-5">
              <div className="text-xs font-medium text-slate-500">Factures impayées</div>
              <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {stats.unpaidFactures}
              </div>
              <div className="mt-1 text-xs text-slate-500">Impayées ou partielles</div>
            </div>
            <div className="stat-card rounded-lg border border-slate-200 bg-white p-5">
              <div className="text-xs font-medium text-slate-500">Taux d&apos;annulation</div>
              <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {(stats.cancellationRate * 100).toFixed(1)}%
              </div>
              <div className="mt-1 text-xs text-slate-500">Rendez-vous annulés</div>
            </div>
            <div className="stat-card rounded-lg border border-slate-200 bg-white p-5">
              <div className="text-xs font-medium text-slate-500">Consultations</div>
              <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {totalConsultations}
              </div>
              <div className="mt-1 text-xs text-slate-500">Enregistrées sur la période</div>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-slate-900">
                Consultations par {granularity === "day" ? "jour" : "mois"}
              </h2>
              <div className="flex rounded-md border border-slate-200 bg-slate-50 p-0.5 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setGranularity("day")}
                  className={`rounded px-2.5 py-1 transition-colors ${
                    granularity === "day" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Par jour
                </button>
                <button
                  type="button"
                  onClick={() => setGranularity("month")}
                  className={`rounded px-2.5 py-1 transition-colors ${
                    granularity === "month" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  Par mois
                </button>
              </div>
            </div>
            {chartSeries.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">
                Aucune consultation sur cette période pour le moment.
              </p>
            ) : (
              <div className="mt-5 flex h-48 items-end gap-3 overflow-x-auto pb-2">
                {chartSeries.map((d) => {
                  const pct = Math.max(8, Math.round((d.total / maxBar) * 100));
                  return (
                    <div key={d.key} className="flex min-w-14 flex-1 flex-col items-center gap-2">
                      <span className="font-mono text-xs font-medium text-slate-700 tabular-nums">
                        {d.total}
                      </span>
                      <div className="flex h-32 w-full items-end justify-center">
                        <div
                          className="w-full max-w-10 rounded-t-lg bg-gradient-to-t from-teal-800 to-teal-400 transition-transform"
                          style={{ height: `${pct}%` }}
                          title={`${d.label} : ${d.total} consultation(s)`}
                        />
                      </div>
                      <span className="font-mono text-[11px] text-slate-500 tabular-nums whitespace-nowrap">
                        {d.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-slate-900">Activité par médecin</h2>
              {stats.topDoctors.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500">Aucun rendez-vous sur cette période.</p>
              ) : (
                <div className="mt-4 space-y-3">
                  {stats.topDoctors.map((r) => (
                    <div key={r.label} className="space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-slate-800">{r.label}</span>
                        <span className="font-mono text-xs text-slate-600 tabular-nums">{r.total} RDV</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-teal-700"
                          style={{ width: `${Math.max(6, (r.total / maxDoc) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-5">
              <h2 className="text-sm font-semibold text-slate-900">Activité par spécialité</h2>
              {stats.topSpecialties.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500">Aucun rendez-vous sur cette période.</p>
              ) : (
                <div className="mt-4 space-y-3">
                  {stats.topSpecialties.map((r) => (
                    <div key={r.label} className="space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-slate-800">{r.label}</span>
                        <span className="font-mono text-xs text-slate-600 tabular-nums">{r.total} RDV</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-slate-700"
                          style={{ width: `${Math.max(6, (r.total / maxSpec) * 100)}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
