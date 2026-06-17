"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useI18n } from "@/lib/i18n/provider";
import { AiBadge, Spinner } from "@/components/ui";
import { formatTHB } from "@/lib/utils";
import type { TranslationKey } from "@/lib/i18n/dictionaries";

type Dash = {
  kpis: { total: number; qualified: number; won: number; revenue: number; followupsDue: number; openRate: number; emailsSent: number };
  pipeline: { stage: string; count: number }[];
  suggestions: { text: string; leadName: string; urgency: string }[];
  recentLeads: { id: string; companyName: string; industry: string; score: number; status: string }[];
  atRisk: { id: string; companyName: string; status: string }[];
};

export default function DashboardPage() {
  const { t, locale } = useI18n();
  const [data, setData] = useState<Dash | null>(null);

  useEffect(() => {
    fetch(`/api/dashboard?locale=${locale}`)
      .then((r) => r.json())
      .then(setData);
  }, [locale]);

  if (!data) {
    return (
      <div className="flex h-64 items-center justify-center text-gray-400">
        <Spinner className="h-6 w-6" />
      </div>
    );
  }

  const kpiCards: { key: TranslationKey; value: string; color: string }[] = [
    { key: "dash.kpi.totalLeads", value: String(data.kpis.total), color: "from-blue-500 to-blue-600" },
    { key: "dash.kpi.qualified", value: String(data.kpis.qualified), color: "from-violet-500 to-violet-600" },
    { key: "dash.kpi.won", value: String(data.kpis.won), color: "from-emerald-500 to-emerald-600" },
    { key: "dash.kpi.revenue", value: formatTHB(data.kpis.revenue, { compact: true }), color: "from-amber-500 to-amber-600" },
    { key: "dash.kpi.openRate", value: `${data.kpis.openRate}%`, color: "from-green-500 to-green-600" },
    { key: "dash.kpi.followups", value: String(data.kpis.followupsDue), color: "from-rose-500 to-rose-600" },
  ];

  const maxStage = Math.max(1, ...data.pipeline.map((p) => p.count));

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t("nav.dashboard")}</h1>
          <p className="mt-1 text-sm text-gray-500">{t("dash.subtitle")}</p>
        </div>
        <AiBadge />
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {kpiCards.map((c) => (
          <div key={c.key} className="card overflow-hidden p-4">
            <div className={`mb-3 h-1.5 w-10 rounded-full bg-gradient-to-r ${c.color}`} />
            <p className="text-2xl font-bold text-gray-900">{c.value}</p>
            <p className="mt-0.5 text-xs text-gray-500">{t(c.key)}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* AI Suggestions */}
        <div className="card p-5 lg:col-span-2">
          <div className="mb-4 flex items-center gap-2">
            <h2 className="text-lg font-semibold text-gray-900">{t("dash.suggestions")}</h2>
            <AiBadge />
          </div>
          {data.suggestions.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-400">{t("dash.suggestions.empty")}</p>
          ) : (
            <ul className="space-y-2.5">
              {data.suggestions.map((s, i) => (
                <li key={i} className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 bg-gray-50/60 px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span className={`badge ${s.urgency === "high" ? "bg-rose-100 text-rose-700" : "bg-amber-100 text-amber-700"}`}>
                      {s.urgency === "high" ? "🔥" : "⏰"}
                    </span>
                    <span className="text-sm text-gray-800">{s.text}</span>
                  </div>
                  <Link href="/app/pipeline" className="btn-ghost text-xs text-brand-600">
                    {t("dash.takeAction")} →
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Pipeline funnel */}
        <div className="card p-5">
          <h2 className="mb-4 text-lg font-semibold text-gray-900">{t("dash.pipeline.title")}</h2>
          <div className="space-y-3">
            {data.pipeline.map((p) => (
              <div key={p.stage}>
                <div className="mb-1 flex justify-between text-xs">
                  <span className="text-gray-600">{t(`status.${p.stage}` as TranslationKey)}</span>
                  <span className="font-medium text-gray-800">{p.count}</span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-brand-500 to-violet-500 transition-all"
                    style={{ width: `${(p.count / maxStage) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent leads */}
        <div className="card p-5">
          <h2 className="mb-4 text-lg font-semibold text-gray-900">{t("dash.recentLeads")}</h2>
          {data.recentLeads.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-400">
              <Link href="/app/leads" className="text-brand-600 hover:underline">{t("leads.find")} →</Link>
            </p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {data.recentLeads.map((l) => (
                <li key={l.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <p className="text-sm font-medium text-gray-800">{l.companyName}</p>
                    <p className="text-xs text-gray-400">{l.industry}</p>
                  </div>
                  <span className="badge bg-brand-50 text-brand-700">{l.score}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* At risk */}
        <div className="card p-5">
          <h2 className="mb-4 text-lg font-semibold text-gray-900">{t("dash.atRisk")}</h2>
          {data.atRisk.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-400">
              {locale === "th" ? "ไม่มีดีลที่เสี่ยงหลุด 🎉" : "No deals at risk 🎉"}
            </p>
          ) : (
            <ul className="space-y-2">
              {data.atRisk.map((l) => (
                <li key={l.id} className="flex items-center justify-between rounded-lg bg-rose-50 px-3 py-2.5">
                  <span className="text-sm font-medium text-gray-800">{l.companyName}</span>
                  <span className="badge bg-rose-100 text-rose-700">{t(`status.${l.status}` as TranslationKey)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
