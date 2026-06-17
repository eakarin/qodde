"use client";

import { useState } from "react";
import { useI18n } from "@/lib/i18n/provider";
import { AiBadge, Spinner } from "@/components/ui";

type Result = {
  companyName: string;
  website: string;
  industry: string;
  location: string;
  score: number;
  scoreReason: string;
  band: "high" | "medium" | "low";
};

const BAND_STYLE: Record<string, string> = {
  high: "bg-emerald-100 text-emerald-700",
  medium: "bg-amber-100 text-amber-700",
  low: "bg-gray-100 text-gray-600",
};

export default function LeadsPage() {
  const { t, locale } = useI18n();
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<Result[]>([]);
  const [added, setAdded] = useState<Record<string, boolean>>({});

  async function search(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setAdded({});
    const res = await fetch("/api/leads/search", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ query, locale }),
    });
    const data = await res.json();
    setResults(data.results || []);
    setLoading(false);
  }

  async function add(r: Result) {
    setAdded((a) => ({ ...a, [r.companyName]: true }));
    await fetch("/api/leads", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(r),
    });
  }

  const examples =
    locale === "th"
      ? ["ร้านอาหารในกรุงเทพ", "คลินิกทันตกรรม", "แบรนด์อีคอมเมิร์ซ"]
      : ["Restaurants in Bangkok", "Dental Clinics", "Ecommerce Brands"];

  const bandLabel = { high: t("leads.high"), medium: t("leads.medium"), low: t("leads.low") };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t("leads.title")}</h1>
          <p className="mt-1 text-sm text-gray-500">{t("leads.subtitle")}</p>
        </div>
        <AiBadge />
      </div>

      <form onSubmit={search} className="card p-4">
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            className="input flex-1"
            placeholder={t("leads.searchPlaceholder")}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <button type="submit" disabled={loading} className="btn-primary sm:w-48">
            {loading ? <Spinner /> : "🔍"} {loading ? t("leads.finding") : t("leads.find")}
          </button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs text-gray-400">{locale === "th" ? "ลองค้นหา:" : "Try:"}</span>
          {examples.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => setQuery(ex)}
              className="rounded-lg bg-gray-100 px-2.5 py-1 text-xs text-gray-600 hover:bg-gray-200"
            >
              {ex}
            </button>
          ))}
        </div>
      </form>

      {results.length === 0 ? (
        <div className="card flex h-56 flex-col items-center justify-center text-center text-gray-400">
          <div className="text-4xl">🔍</div>
          <p className="mt-3 text-sm">{t("leads.noResults")}</p>
        </div>
      ) : (
        <div className="space-y-3">
          <h2 className="text-sm font-medium text-gray-500">{t("leads.results")} ({results.length})</h2>
          {results.map((r) => (
            <div key={r.companyName} className="card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between animate-fade-up">
              <div className="flex items-start gap-4">
                {/* Score ring */}
                <div className="relative grid h-14 w-14 shrink-0 place-items-center">
                  <svg className="h-14 w-14 -rotate-90" viewBox="0 0 36 36">
                    <circle cx="18" cy="18" r="15" fill="none" stroke="#f1f5f9" strokeWidth="3.5" />
                    <circle
                      cx="18" cy="18" r="15" fill="none"
                      stroke={r.band === "high" ? "#10b981" : r.band === "medium" ? "#f59e0b" : "#94a3b8"}
                      strokeWidth="3.5" strokeLinecap="round"
                      strokeDasharray={`${(r.score / 100) * 94.2} 94.2`}
                    />
                  </svg>
                  <span className="absolute text-sm font-bold text-gray-800">{r.score}</span>
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-gray-900">{r.companyName}</h3>
                    <span className={`badge ${BAND_STYLE[r.band]}`}>{bandLabel[r.band]}</span>
                  </div>
                  <p className="mt-0.5 text-sm text-gray-500">
                    {r.industry} · {r.location}
                  </p>
                  <a href={r.website} target="_blank" rel="noreferrer" className="text-xs text-brand-600 hover:underline">
                    {r.website}
                  </a>
                  <p className="mt-1 text-xs text-gray-400">{r.scoreReason}</p>
                </div>
              </div>
              <button
                onClick={() => add(r)}
                disabled={added[r.companyName]}
                className={added[r.companyName] ? "btn-secondary sm:w-40" : "btn-primary sm:w-40"}
              >
                {added[r.companyName] ? `✓ ${t("leads.added")}` : `+ ${t("leads.addToPipeline")}`}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
