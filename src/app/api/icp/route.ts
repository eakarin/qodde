import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuth } from "@/lib/auth";
import { generateICP } from "@/lib/ai/engine";
import type { Locale } from "@/lib/i18n/dictionaries";

export async function GET() {
  const auth = await getAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const business = await prisma.business.findFirst({
    where: { workspaceId: auth.workspace.id },
    orderBy: { createdAt: "desc" },
    include: { icps: { orderBy: { createdAt: "desc" }, take: 1 } },
  });

  return NextResponse.json({ icp: business?.icps[0] ?? null, hasBusiness: !!business });
}

export async function POST(req: Request) {
  const auth = await getAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const locale: Locale = body.locale === "en" ? "en" : "th";

  const business = await prisma.business.findFirst({
    where: { workspaceId: auth.workspace.id },
    orderBy: { createdAt: "desc" },
  });
  if (!business) {
    return NextResponse.json({ error: "no_business" }, { status: 400 });
  }

  const icp = await generateICP(
    {
      companyName: business.companyName,
      website: business.website ?? undefined,
      industry: business.industry ?? undefined,
      description: business.description ?? undefined,
    },
    locale
  );

  const saved = await prisma.icp.create({
    data: {
      businessId: business.id,
      summary: icp.summary,
      industries: JSON.stringify(icp.industries),
      companySizes: JSON.stringify(icp.companySizes),
      painPoints: JSON.stringify(icp.painPoints),
      decisionMakers: JSON.stringify(icp.decisionMakers),
    },
  });

  return NextResponse.json({ icp: saved });
}
