import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuth } from "@/lib/auth";
import { analyzeBusiness } from "@/lib/ai/engine";
import type { Locale } from "@/lib/i18n/dictionaries";

export async function GET() {
  const auth = await getAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const business = await prisma.business.findFirst({
    where: { workspaceId: auth.workspace.id },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ business });
}

// Save + analyze the business profile.
export async function POST(req: Request) {
  const auth = await getAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const locale: Locale = body.locale === "en" ? "en" : "th";

  const analysis = await analyzeBusiness(
    {
      companyName: body.companyName,
      website: body.website,
      industry: body.industry,
      targetCustomers: body.targetCustomers,
      description: body.description,
    },
    locale
  );

  const existing = await prisma.business.findFirst({
    where: { workspaceId: auth.workspace.id },
  });

  const data = {
    workspaceId: auth.workspace.id,
    companyName: body.companyName,
    website: body.website || null,
    industry: body.industry || null,
    description: body.description || null,
    analysis: JSON.stringify(analysis),
  };

  const business = existing
    ? await prisma.business.update({ where: { id: existing.id }, data })
    : await prisma.business.create({ data });

  return NextResponse.json({ business, analysis });
}
