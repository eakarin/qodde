"use client";

import { useEffect, useState } from "react";
import { useI18n } from "@/lib/i18n/provider";
import { AiBadge, Spinner } from "@/components/ui";

type Analysis = { analysis: string; strengths: string[] };

export default function BusinessPage() {
  const { t, locale } = useI18n();
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [form, setForm] = useState({
    companyName: "",
    website: "",
    industry: "",
    targetCustomers: "",
    description: "",
  });

  useEffect(() => {
    fetch("/api/business")
      .then((r) => r.json())
      .then((d) => {
        if (d.business) {
          setForm({
            companyName: d.business.companyName || "",
            website: d.business.website || "",
            industry: d.business.industry || "",
            targetCustomers: "",
            description: d.business.description || "",
          });
          if (d.business.analysis) {
            try { setAnalysis(JSON.parse(d.business.analysis)); } catch {}
          }
        }
      });
  }, []);

  async function analyze(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setSaved(false);
    const res = await fetch("/api/business", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...form, locale }),
    });
    const data = await res.json();
    setAnalysis(data.analysis);
    setSaved(true);
    setLoading(false);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{t("biz.title")}</h1>
        <p className="mt-1 text-sm text-gray-500">{t("biz.subtitle")}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={analyze} className="card space-y-4 p-6">
          <div>
            <label className="label">{t("biz.companyName")}</label>
            <input className="input" required value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
          </div>
          <div>
            <label className="label">{t("biz.website")} <span className="text-gray-400">({t("common.optional")})</span></label>
            <input className="input" placeholder="https://" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
          </div>
          <div>
            <label className="label">{t("biz.industry")}</label>
            <input className="input" value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} />
          </div>
          <div>
            <label className="label">{t("biz.targetCustomers")}</label>
            <input className="input" value={form.targetCustomers} onChange={(e) => setForm({ ...form, targetCustomers: e.target.value })} />
          </div>
          <div>
            <label className="label">{t("biz.description")}</label>
            <textarea className="input min-h-28 resize-y" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? <Spinner /> : "✨"} {t("biz.analyze")}
          </button>
          {saved && <p className="text-center text-sm text-emerald-600">{t("biz.saved")}</p>}
        </form>

        <div className="card p-6">
          <div className="mb-4 flex items-center gap-2">
            <h2 className="text-lg font-semibold text-gray-900">{t("biz.analysis")}</h2>
            <AiBadge />
          </div>
          {!analysis ? (
            <div className="flex h-64 flex-col items-center justify-center text-center text-gray-400">
              <div className="text-4xl">🧠</div>
              <p className="mt-3 text-sm">{t("biz.analyze")}</p>
            </div>
          ) : (
            <div className="space-y-4 animate-fade-up">
              <p className="leading-relaxed text-gray-700">{analysis.analysis}</p>
              <div>
                <p className="mb-2 text-sm font-medium text-gray-500">
                  {locale === "th" ? "จุดแข็ง" : "Strengths"}
                </p>
                <div className="flex flex-wrap gap-2">
                  {analysis.strengths.map((s) => (
                    <span key={s} className="chip">{s}</span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
