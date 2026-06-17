"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useI18n } from "@/lib/i18n/provider";
import { AiBadge, Spinner } from "@/components/ui";
import { formatDate } from "@/lib/utils";
import type { TranslationKey } from "@/lib/i18n/dictionaries";

type Dash = {
  suggestions: { text: string; leadName: string; urgency: string }[];
  followups: { id: string; companyName: string; status: string }[];
  atRisk: { id: string; companyName: string; status: string }[];
  bounced: { id: string; companyName: string; status: string }[];
  newLeads: number;
};

export default function BriefPage() {
  const { t, locale } = useI18n();
  const [data, setData] = useState<Dash | null>(null);

  useEffect(() => {
    fetch(`/api/dashboard?locale=${locale}`).then((r) => r.json()).then(setData);
  }, [locale]);

  if (!data) {
    return <div className="flex h-64 items-center justify-center"><Spinner className="h-6 w-6 text-gray-400" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t("brief.title")}</h1>
          <p className="mt-1 text-sm text-gray-500">{formatDate(new Date(), locale)} · {t("brief.subtitle")}</p>
        </div>
        <AiBadge />
      </div>

      {/* Hero summary */}
      <div className="card bg-gradient-to-br from-brand-600 to-violet-600 p-6 text-white">
        <p className="text-sm opacity-90">{t("brief.subtitle")}</p>
        <p className="mt-2 text-2xl font-bold">
          {locale === "th"
            ? `วันนี้: ติดต่อ ${data.suggestions.filter((s) => s.urgency === "high").length} รายการสำคัญ · ติดตาม ${data.followups.length} ดีล`
            : `Today: ${data.suggestions.filter((s) => s.urgency === "high").length} high-priority contacts · ${data.followups.length} follow-ups`}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label={t("brief.newLeads")} value={data.newLeads} icon="🆕" />
        <StatCard label={t("brief.followupsDue")} value={data.followups.length} icon="⏰" />
        <StatCard label={t("brief.atRisk")} value={data.atRisk.length} icon="⚠️" />
      </div>

      {/* Suggested actions */}
      <div className="card p-5">
        <div className="mb-4 flex items-center gap-2">
          <h2 className="text-lg font-semibold text-gray-900">{t("brief.actions")}</h2>
          <AiBadge />
        </div>
        {data.suggestions.length === 0 ? (
          <p className="py-8 text-center text-sm text-gray-400">{t("dash.suggestions.empty")}</p>
        ) : (
          <ol className="space-y-2.5">
            {data.suggestions.map((s, i) => (
              <li key={i} className="flex items-center gap-3 rounded-xl border border-gray-100 bg-gray-50/60 px-4 py-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-600 text-xs font-bold text-white">
                  {i + 1}
                </span>
                <span className="flex-1 text-sm text-gray-800">{s.text}</span>
                <Link href="/app/pipeline" className="btn-ghost text-xs text-brand-600">→</Link>
              </li>
            ))}
          </ol>
        )}
      </div>

      {/* Bounced leads — flagged so reps stop chasing dead addresses */}
      {data.bounced.length > 0 && (
        <div className="card border-rose-200 bg-rose-50/50 p-5">
          <div className="mb-1 flex items-center gap-2">
            <span className="text-xl">⚠️</span>
            <h2 className="text-lg font-semibold text-gray-900">{t("brief.bounced")}</h2>
            <span className="badge bg-rose-100 text-rose-700">{data.bounced.length}</span>
          </div>
          <p className="mb-3 text-xs text-gray-500">{t("brief.bounced.hint")}</p>
          <ul className="space-y-2">
            {data.bounced.map((l) => (
              <li key={l.id} className="flex items-center justify-between rounded-lg bg-white px-3 py-2.5">
                <span className="text-sm font-medium text-gray-800">{l.companyName}</span>
                <Link href="/app/pipeline" className="btn-ghost text-xs text-rose-600">
                  {t("dash.takeAction")} →
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Lists */}
      <div className="grid gap-6 lg:grid-cols-2">
        <ListCard title={t("brief.followupsDue")} items={data.followups} t={t} empty={locale === "th" ? "ไม่มีการติดตามที่ครบกำหนด" : "No follow-ups due"} />
        <ListCard title={t("brief.atRisk")} items={data.atRisk} t={t} empty={locale === "th" ? "ไม่มีดีลที่เสี่ยง 🎉" : "Nothing at risk 🎉"} danger />
      </div>
    </div>
  );
}

function StatCard({ label, value, icon }: { label: string; value: number; icon: string }) {
  return (
    <div className="card flex items-center gap-4 p-5">
      <div className="text-3xl">{icon}</div>
      <div>
        <p className="text-2xl font-bold text-gray-900">{value}</p>
        <p className="text-xs text-gray-500">{label}</p>
      </div>
    </div>
  );
}

function ListCard({
  title,
  items,
  empty,
  danger,
  t,
}: {
  title: string;
  items: { id: string; companyName: string; status: string }[];
  empty: string;
  danger?: boolean;
  t: (k: TranslationKey) => string;
}) {
  return (
    <div className="card p-5">
      <h2 className="mb-3 text-lg font-semibold text-gray-900">{title}</h2>
      {items.length === 0 ? (
        <p className="py-6 text-center text-sm text-gray-400">{empty}</p>
      ) : (
        <ul className="space-y-2">
          {items.map((l) => (
            <li key={l.id} className={`flex items-center justify-between rounded-lg px-3 py-2.5 ${danger ? "bg-rose-50" : "bg-gray-50"}`}>
              <span className="text-sm font-medium text-gray-800">{l.companyName}</span>
              <span className={`badge ${danger ? "bg-rose-100 text-rose-700" : "bg-gray-200 text-gray-600"}`}>
                {t(`status.${l.status}` as TranslationKey)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
