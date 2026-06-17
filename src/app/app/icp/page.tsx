"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useI18n } from "@/lib/i18n/provider";
import { AiBadge, Spinner } from "@/components/ui";
import type { TranslationKey } from "@/lib/i18n/dictionaries";

type Icp = {
  summary: string;
  industries: string;
  companySizes: string;
  painPoints: string;
  decisionMakers: string;
};

export default function IcpPage() {
  const { t } = useI18n();
  const [icp, setIcp] = useState<Icp | null>(null);
  const [hasBusiness, setHasBusiness] = useState(true);
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    fetch("/api/icp")
      .then((r) => r.json())
      .then((d) => {
        setIcp(d.icp);
        setHasBusiness(d.hasBusiness);
        setReady(true);
      });
  }, []);

  async function generate() {
    setLoading(true);
    const res = await fetch("/api/icp", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ locale: document.documentElement.lang }),
    });
    const data = await res.json();
    if (res.ok) setIcp(data.icp);
    setLoading(false);
  }

  const parse = (s?: string): string[] => {
    if (!s) return [];
    try { return JSON.parse(s); } catch { return []; }
  };

  const sections: { key: TranslationKey; items: string[]; icon: string }[] = icp
    ? [
        { key: "icp.industries", items: parse(icp.industries), icon: "🏭" },
        { key: "icp.companySizes", items: parse(icp.companySizes), icon: "👥" },
        { key: "icp.painPoints", items: parse(icp.painPoints), icon: "⚠️" },
        { key: "icp.decisionMakers", items: parse(icp.decisionMakers), icon: "🎯" },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t("icp.title")}</h1>
          <p className="mt-1 text-sm text-gray-500">{t("icp.subtitle")}</p>
        </div>
        <button onClick={generate} disabled={loading || !hasBusiness} className="btn-primary">
          {loading ? <Spinner /> : "✨"} {t("icp.generate")}
        </button>
      </div>

      {ready && !hasBusiness && (
        <div className="card flex items-center justify-between p-5">
          <p className="text-sm text-amber-700">{t("icp.needBusiness")}</p>
          <Link href="/app/business" className="btn-secondary text-sm">{t("nav.business")} →</Link>
        </div>
      )}

      {!icp ? (
        ready && hasBusiness && (
          <div className="card flex h-64 flex-col items-center justify-center text-center text-gray-400">
            <div className="text-4xl">🎯</div>
            <p className="mt-3 text-sm">{t("icp.generate")}</p>
          </div>
        )
      ) : (
        <div className="space-y-5 animate-fade-up">
          <div className="card bg-gradient-to-br from-brand-600 to-violet-600 p-6 text-white">
            <div className="mb-2 flex items-center gap-2">
              <span className="text-sm opacity-90">{t("icp.best")}</span>
              <AiBadge />
            </div>
            <p className="text-lg leading-relaxed">{icp.summary}</p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            {sections.map((s) => (
              <div key={s.key} className="card p-5">
                <h3 className="mb-3 flex items-center gap-2 font-semibold text-gray-900">
                  <span>{s.icon}</span> {t(s.key)}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {s.items.map((it) => (
                    <span key={it} className="chip">{it}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
