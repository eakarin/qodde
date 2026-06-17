"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useI18n } from "@/lib/i18n/provider";
import { AiBadge, Spinner, CopyButton } from "@/components/ui";
import { formatTHB, timeAgo } from "@/lib/utils";
import type { TranslationKey } from "@/lib/i18n/dictionaries";

const STATUSES = ["NEW", "CONTACTED", "REPLIED", "QUALIFIED", "PROPOSAL_SENT", "NEGOTIATION", "WON", "LOST"];
const OUTREACH_TYPES = ["COLD_EMAIL", "LINKEDIN", "SALES", "FOLLOW_UP"] as const;

type Msg = {
  id: string;
  type: string;
  channel: string;
  subject: string | null;
  content: string;
  status: string;
  toEmail: string | null;
  failReason: string | null;
  bounceReason: string | null;
  openCount: number;
  deliveredAt: string | null;
};
type Contact = { id: string; name: string; email: string | null };
type Activity = { id: string; type: string; notes: string | null; createdAt: string };
type Lead = {
  id: string;
  companyName: string;
  industry: string | null;
  website: string | null;
  location: string | null;
  score: number;
  status: string;
  dealValue: number;
  messages: Msg[];
  contacts: Contact[];
  activities: Activity[];
};

const DELIVERY_COLOR: Record<string, string> = {
  DRAFT: "bg-gray-100 text-gray-600",
  SENT: "bg-blue-100 text-blue-700",
  DELIVERED: "bg-emerald-100 text-emerald-700",
  OPENED: "bg-green-100 text-green-800",
  BOUNCED: "bg-rose-100 text-rose-700",
  FAILED: "bg-rose-100 text-rose-700",
};

// Statuses where the message reached the inbox — no resend offered.
const DELIVERED_STATES = new Set(["DELIVERED", "OPENED"]);
// Statuses that warrant a retry.
const RETRY_STATES = new Set(["FAILED", "BOUNCED"]);

const ACTIVITY_ICON: Record<string, string> = {
  DELIVERY: "📨",
  OPEN: "👀",
  BOUNCE: "⚠️",
  OUTREACH: "✍️",
  STATUS_CHANGE: "🔁",
  NOTE: "📝",
  FOLLOW_UP: "⏰",
};

function failLabel(reason: string | null, t: (k: TranslationKey) => string) {
  if (reason === "no_recipient") return t("delivery.fail.noRecipient");
  return reason || t("delivery.fail.generic");
}

const STATUS_COLOR: Record<string, string> = {
  NEW: "bg-gray-100 text-gray-700",
  CONTACTED: "bg-blue-100 text-blue-700",
  REPLIED: "bg-indigo-100 text-indigo-700",
  QUALIFIED: "bg-violet-100 text-violet-700",
  PROPOSAL_SENT: "bg-amber-100 text-amber-700",
  NEGOTIATION: "bg-orange-100 text-orange-700",
  WON: "bg-emerald-100 text-emerald-700",
  LOST: "bg-rose-100 text-rose-700",
};

export default function PipelinePage() {
  const { t, locale } = useI18n();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [ready, setReady] = useState(false);
  const [openLead, setOpenLead] = useState<Lead | null>(null);

  async function load() {
    const d = await fetch("/api/leads").then((r) => r.json());
    setLeads(d.leads || []);
    setReady(true);
  }
  useEffect(() => { load(); }, []);

  async function updateLead(id: string, body: Record<string, unknown>) {
    await fetch("/api/leads", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, ...body }),
    });
    load();
  }

  async function remove(id: string) {
    await fetch(`/api/leads?id=${id}`, { method: "DELETE" });
    setOpenLead(null);
    load();
  }

  // Group by status as columns
  const grouped = STATUSES.map((s) => ({ status: s, items: leads.filter((l) => l.status === s) }))
    .filter((g) => g.items.length > 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{t("pipe.title")}</h1>
          <p className="mt-1 text-sm text-gray-500">{t("pipe.subtitle")}</p>
        </div>
        <Link href="/app/leads" className="btn-primary text-sm">+ {t("leads.find")}</Link>
      </div>

      {!ready ? (
        <div className="flex h-40 items-center justify-center"><Spinner className="h-6 w-6 text-gray-400" /></div>
      ) : leads.length === 0 ? (
        <div className="card flex h-56 flex-col items-center justify-center text-center text-gray-400">
          <div className="text-4xl">📊</div>
          <p className="mt-3 text-sm">{t("pipe.empty")}</p>
          <Link href="/app/leads" className="btn-secondary mt-4 text-sm">{t("leads.find")} →</Link>
        </div>
      ) : (
        <div className="flex gap-4 overflow-x-auto pb-4">
          {grouped.map((col) => (
            <div key={col.status} className="w-72 shrink-0">
              <div className="mb-3 flex items-center justify-between">
                <span className={`badge ${STATUS_COLOR[col.status]}`}>{t(`status.${col.status}` as TranslationKey)}</span>
                <span className="text-xs text-gray-400">{col.items.length}</span>
              </div>
              <div className="space-y-3">
                {col.items.map((l) => (
                  <button
                    key={l.id}
                    onClick={() => setOpenLead(l)}
                    className="card w-full p-4 text-left transition hover:shadow-md"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-medium text-gray-900">{l.companyName}</h3>
                      <span className="badge bg-brand-50 text-brand-700">{l.score}</span>
                    </div>
                    <p className="mt-1 text-xs text-gray-400">{l.industry}</p>
                    {l.dealValue > 0 && (
                      <p className="mt-2 text-sm font-semibold text-emerald-600">{formatTHB(l.dealValue)}</p>
                    )}
                    {l.messages.length > 0 && (
                      <p className="mt-2 text-xs text-brand-600">✉️ {l.messages.length}</p>
                    )}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {openLead && (
        <LeadDrawer
          lead={leads.find((l) => l.id === openLead.id) || openLead}
          onClose={() => setOpenLead(null)}
          onUpdate={updateLead}
          onRemove={remove}
          onChanged={load}
          locale={locale}
        />
      )}
    </div>
  );
}

function LeadDrawer({
  lead,
  onClose,
  onUpdate,
  onRemove,
  onChanged,
  locale,
}: {
  lead: Lead;
  onClose: () => void;
  onUpdate: (id: string, body: Record<string, unknown>) => void;
  onRemove: (id: string) => void;
  onChanged: () => void;
  locale: string;
}) {
  const { t, locale: uiLocale } = useI18n();
  const [genType, setGenType] = useState<(typeof OUTREACH_TYPES)[number]>("COLD_EMAIL");
  const [generating, setGenerating] = useState(false);
  const [latest, setLatest] = useState<Msg | null>(null);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [recipient, setRecipient] = useState(lead.contacts.find((c) => c.email)?.email || "");
  const [dealValue, setDealValue] = useState(String(lead.dealValue || ""));

  async function generate() {
    setGenerating(true);
    setLatest(null);
    const res = await fetch("/api/outreach", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ leadId: lead.id, type: genType, locale }),
    });
    const data = await res.json();
    setLatest(data.message);
    setGenerating(false);
    onChanged();
  }

  async function send(messageId: string) {
    setSendingId(messageId);
    const res = await fetch("/api/outreach", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ messageId, toEmail: recipient.trim() || undefined }),
    });
    const data = await res.json();
    setSendingId(null);
    if (latest?.id === messageId && data.message) setLatest(data.message);
    onChanged();
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <div className="relative h-full w-full max-w-lg overflow-y-auto bg-white shadow-xl animate-fade-up">
        <div className="sticky top-0 flex items-center justify-between border-b border-gray-100 bg-white px-6 py-4">
          <div>
            <h2 className="text-lg font-bold text-gray-900">{lead.companyName}</h2>
            <p className="text-xs text-gray-400">{lead.industry} · {lead.location}</p>
          </div>
          <button onClick={onClose} className="btn-ghost">✕</button>
        </div>

        <div className="space-y-6 p-6">
          {/* Status selector */}
          <div>
            <label className="label">{t("pipe.moveStatus")}</label>
            <div className="flex flex-wrap gap-2">
              {STATUSES.map((s) => (
                <button
                  key={s}
                  onClick={() => onUpdate(lead.id, { status: s })}
                  className={`badge ${lead.status === s ? STATUS_COLOR[s] + " ring-2 ring-offset-1 ring-brand-300" : "bg-gray-50 text-gray-500 hover:bg-gray-100"}`}
                >
                  {t(`status.${s}` as TranslationKey)}
                </button>
              ))}
            </div>
          </div>

          {/* Deal value */}
          <div>
            <label className="label">{t("pipe.dealValue")} (฿)</label>
            <div className="flex gap-2">
              <input
                type="number"
                className="input"
                value={dealValue}
                onChange={(e) => setDealValue(e.target.value)}
                placeholder="0"
              />
              <button onClick={() => onUpdate(lead.id, { dealValue: Number(dealValue) || 0 })} className="btn-secondary">
                {t("common.save")}
              </button>
            </div>
          </div>

          {/* Outreach generator */}
          <div className="card bg-gray-50/60 p-4">
            <div className="mb-3 flex items-center gap-2">
              <h3 className="font-semibold text-gray-900">{t("outreach.title")}</h3>
              <AiBadge />
            </div>
            <div className="mb-3 flex flex-wrap gap-2">
              {OUTREACH_TYPES.map((tp) => (
                <button
                  key={tp}
                  onClick={() => setGenType(tp)}
                  className={`badge ${genType === tp ? "bg-brand-600 text-white" : "bg-white text-gray-600 ring-1 ring-gray-200"}`}
                >
                  {t(`outreach.${tp}` as TranslationKey)}
                </button>
              ))}
            </div>
            <div className="mb-3">
              <label className="label text-xs">{t("delivery.recipient")}</label>
              <input
                type="email"
                className="input"
                placeholder="name@company.co.th"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
              />
            </div>
            <button onClick={generate} disabled={generating} className="btn-primary w-full">
              {generating ? <Spinner /> : "✨"} {t("outreach.generate")}
            </button>

            {latest && (
              <div className="mt-4 rounded-xl border border-gray-200 bg-white p-4 animate-fade-up">
                {latest.subject && (
                  <p className="mb-2 text-sm"><span className="font-medium text-gray-500">{t("outreach.subject")}: </span>{latest.subject}</p>
                )}
                <pre className="whitespace-pre-wrap font-sans text-sm text-gray-700">{latest.content}</pre>
                {latest.status === "FAILED" && (
                  <p className="mt-2 text-xs text-rose-600">⚠️ {failLabel(latest.failReason, t)}</p>
                )}
                {latest.status === "BOUNCED" && (
                  <p className="mt-2 text-xs text-rose-600">⚠️ {t("delivery.status.BOUNCED")}: {latest.bounceReason || "—"}</p>
                )}
                <div className="mt-3 flex items-center justify-between">
                  <CopyButton text={`${latest.subject ? latest.subject + "\n\n" : ""}${latest.content}`} />
                  {DELIVERED_STATES.has(latest.status) ? (
                    <span className={`badge ${DELIVERY_COLOR[latest.status]}`}>
                      ✓ {t(`delivery.status.${latest.status}` as TranslationKey)}
                    </span>
                  ) : (
                    <button onClick={() => send(latest.id)} disabled={sendingId === latest.id} className="btn-primary text-xs">
                      {sendingId === latest.id ? <Spinner /> : "📨"}{" "}
                      {sendingId === latest.id
                        ? t("delivery.sending")
                        : RETRY_STATES.has(latest.status)
                        ? t("delivery.retry")
                        : t("delivery.send")}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Previous messages */}
          {lead.messages.length > 0 && (
            <div>
              <p className="mb-2 text-sm font-medium text-gray-500">{t("outreach.generated")} ({lead.messages.length})</p>
              <div className="space-y-2">
                {lead.messages.map((m) => (
                  <div key={m.id} className="rounded-lg border border-gray-100 bg-gray-50 px-3 py-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm text-gray-700">{t(`outreach.${m.type}` as TranslationKey)}</span>
                      <span className={`badge ${DELIVERY_COLOR[m.status] || DELIVERY_COLOR.DRAFT}`}>
                        {t(`delivery.status.${m.status}` as TranslationKey)}
                      </span>
                    </div>
                    <details className="mt-1">
                      <summary className="cursor-pointer text-xs text-gray-400">{t("common.view")}</summary>
                      <pre className="mt-2 whitespace-pre-wrap font-sans text-xs text-gray-600">{m.content}</pre>
                    </details>
                    {m.status === "FAILED" && (
                      <p className="mt-1.5 text-xs text-rose-600">⚠️ {failLabel(m.failReason, t)}</p>
                    )}
                    {m.status === "BOUNCED" && (
                      <p className="mt-1.5 text-xs text-rose-600">⚠️ {t("delivery.status.BOUNCED")}: {m.bounceReason || "—"}</p>
                    )}
                    {DELIVERED_STATES.has(m.status) ? (
                      <p className="mt-1.5 text-xs text-gray-400">
                        {t("delivery.deliveredAt")} {m.deliveredAt ? timeAgo(m.deliveredAt, uiLocale) : ""} ·{" "}
                        {t("delivery.via")} {t(`delivery.channel.${m.channel}` as TranslationKey)}
                        {m.toEmail ? ` · ${m.toEmail}` : ""}
                        {m.openCount > 0 ? (
                          <span className="ml-1 text-green-700">· 👀 {t("delivery.opens")} {m.openCount}{t("delivery.times")}</span>
                        ) : null}
                      </p>
                    ) : (
                      <button onClick={() => send(m.id)} disabled={sendingId === m.id} className="btn-primary mt-2 text-xs">
                        {sendingId === m.id ? <Spinner /> : "📨"}{" "}
                        {sendingId === m.id
                          ? t("delivery.sending")
                          : RETRY_STATES.has(m.status)
                          ? t("delivery.retry")
                          : t("delivery.send")}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Delivery log timeline */}
          <div>
            <p className="mb-2 text-sm font-medium text-gray-500">{t("delivery.log")}</p>
            {lead.activities.length === 0 ? (
              <p className="rounded-lg bg-gray-50 px-3 py-3 text-center text-xs text-gray-400">{t("delivery.empty")}</p>
            ) : (
              <ol className="space-y-2 border-l-2 border-gray-100 pl-4">
                {lead.activities.map((a) => (
                  <li key={a.id} className="relative">
                    <span className="absolute -left-[1.30rem] top-0.5 text-xs">{ACTIVITY_ICON[a.type] || "•"}</span>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm text-gray-700">
                        {t(`activity.${a.type}` as TranslationKey)}
                        {a.notes ? <span className="text-gray-400"> · {a.notes}</span> : null}
                      </span>
                      <span className="shrink-0 text-xs text-gray-400">{timeAgo(a.createdAt, uiLocale)}</span>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </div>

          <button onClick={() => onRemove(lead.id)} className="btn-ghost w-full text-sm text-rose-500">
            {t("common.delete")}
          </button>
        </div>
      </div>
    </div>
  );
}
