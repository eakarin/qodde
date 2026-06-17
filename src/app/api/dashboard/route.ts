import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuth } from "@/lib/auth";
import { coachSuggestions } from "@/lib/ai/engine";
import type { Locale } from "@/lib/i18n/dictionaries";

const STAGES = ["NEW", "CONTACTED", "QUALIFIED", "PROPOSAL_SENT", "WON"];
const FOLLOWUP_STATUSES = ["CONTACTED", "PROPOSAL_SENT", "NEGOTIATION"];

export async function GET(req: Request) {
  const auth = await getAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const locale: Locale = searchParams.get("locale") === "en" ? "en" : "th";

  const leads = await prisma.lead.findMany({
    where: { workspaceId: auth.workspace.id },
  });

  // Outreach delivery signals (for open rate + bounced leads).
  const messages = await prisma.outreachMessage.findMany({
    where: { lead: { workspaceId: auth.workspace.id } },
    select: { status: true, openCount: true, leadId: true },
  });
  const deliveredCount = messages.filter((m) => m.status === "DELIVERED" || m.status === "OPENED").length;
  const openedCount = messages.filter((m) => m.status === "OPENED" || m.openCount > 0).length;
  const openRate = deliveredCount > 0 ? Math.round((openedCount / deliveredCount) * 100) : 0;

  // A lead is "bounced" if it has a bounced message and no successful open.
  const bouncedLeadIds = new Set(messages.filter((m) => m.status === "BOUNCED").map((m) => m.leadId));
  const openedLeadIds = new Set(messages.filter((m) => m.status === "OPENED").map((m) => m.leadId));

  const now = Date.now();
  const total = leads.length;
  const qualified = leads.filter((l) =>
    ["QUALIFIED", "PROPOSAL_SENT", "NEGOTIATION", "WON"].includes(l.status)
  ).length;
  const won = leads.filter((l) => l.status === "WON");
  const revenue = won.reduce((s, l) => s + (l.dealValue || 0), 0);

  // Follow-ups due: in a follow-up status and not touched in 2+ days.
  const followupsDue = leads.filter(
    (l) =>
      FOLLOWUP_STATUSES.includes(l.status) &&
      (now - new Date(l.updatedAt).getTime()) / 86400000 >= 2
  );

  // At-risk: contacted/proposal stage and stale 4+ days.
  const atRisk = leads
    .filter(
      (l) =>
        FOLLOWUP_STATUSES.includes(l.status) &&
        (now - new Date(l.updatedAt).getTime()) / 86400000 >= 4
    )
    .map((l) => ({ id: l.id, companyName: l.companyName, status: l.status }));

  // New leads found in last 7 days.
  const newLeads = leads.filter(
    (l) => (now - new Date(l.createdAt).getTime()) / 86400000 <= 7
  ).length;

  const pipeline = STAGES.map((stage) => ({
    stage,
    count: leads.filter((l) => l.status === stage).length,
  }));

  const suggestions = coachSuggestions(
    leads.map((l) => ({
      companyName: l.companyName,
      status: l.status,
      updatedAt: l.updatedAt,
      score: l.score,
    })),
    locale
  );

  const bounced = leads
    .filter((l) => bouncedLeadIds.has(l.id) && !openedLeadIds.has(l.id))
    .map((l) => ({ id: l.id, companyName: l.companyName, status: l.status }));

  const recentLeads = [...leads]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5)
    .map((l) => ({
      id: l.id,
      companyName: l.companyName,
      industry: l.industry,
      score: l.score,
      status: l.status,
    }));

  return NextResponse.json({
    kpis: {
      total,
      qualified,
      won: won.length,
      revenue,
      followupsDue: followupsDue.length,
      openRate,
      emailsSent: deliveredCount,
    },
    pipeline,
    suggestions,
    recentLeads,
    atRisk,
    bounced,
    newLeads,
    followups: followupsDue.map((l) => ({
      id: l.id,
      companyName: l.companyName,
      status: l.status,
    })),
  });
}
