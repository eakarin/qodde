import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuth } from "@/lib/auth";
import { searchLeads, scoreLead, priorityBand } from "@/lib/ai/engine";
import type { Locale } from "@/lib/i18n/dictionaries";

export async function POST(req: Request) {
  const auth = await getAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const query: string = (body.query || "").trim();
  const locale: Locale = body.locale === "en" ? "en" : "th";
  if (!query) return NextResponse.json({ error: "Empty query" }, { status: 400 });

  // Pull ICP industries to inform scoring.
  const business = await prisma.business.findFirst({
    where: { workspaceId: auth.workspace.id },
    orderBy: { createdAt: "desc" },
    include: { icps: { orderBy: { createdAt: "desc" }, take: 1 } },
  });
  const icp = business?.icps[0];
  const icpIndustries: string[] = icp ? JSON.parse(icp.industries) : [];

  const raw = await searchLeads(query, icp?.summary, locale);
  const results = raw
    .map((lead) => {
      const { score, reason } = scoreLead(lead, icpIndustries, locale);
      return { ...lead, score, scoreReason: reason, band: priorityBand(score) };
    })
    .sort((a, b) => b.score - a.score);

  return NextResponse.json({ results });
}
