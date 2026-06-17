import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuth } from "@/lib/auth";

// List leads in the workspace.
export async function GET() {
  const auth = await getAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const leads = await prisma.lead.findMany({
    where: { workspaceId: auth.workspace.id },
    orderBy: [{ status: "asc" }, { score: "desc" }],
    include: {
      contacts: true,
      messages: { orderBy: { createdAt: "desc" } },
      activities: { orderBy: { createdAt: "desc" }, take: 30 },
    },
  });
  return NextResponse.json({ leads });
}

// Add a lead to the pipeline.
export async function POST(req: Request) {
  const auth = await getAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const lead = await prisma.lead.create({
    data: {
      workspaceId: auth.workspace.id,
      companyName: body.companyName,
      website: body.website || null,
      industry: body.industry || null,
      location: body.location || null,
      score: body.score ?? 0,
      scoreReason: body.scoreReason || null,
      status: "NEW",
      activities: {
        create: { type: "NOTE", notes: "Added to pipeline" },
      },
    },
  });
  return NextResponse.json({ lead });
}

// Update lead status / deal value.
export async function PATCH(req: Request) {
  const auth = await getAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const existing = await prisma.lead.findFirst({
    where: { id: body.id, workspaceId: auth.workspace.id },
  });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const data: Record<string, unknown> = {};
  if (body.status) data.status = body.status;
  if (typeof body.dealValue === "number") data.dealValue = body.dealValue;

  const lead = await prisma.lead.update({
    where: { id: existing.id },
    data: {
      ...data,
      ...(body.status
        ? { activities: { create: { type: "STATUS_CHANGE", notes: `→ ${body.status}` } } }
        : {}),
    },
  });
  return NextResponse.json({ lead });
}

// Delete a lead.
export async function DELETE(req: Request) {
  const auth = await getAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  await prisma.lead.deleteMany({ where: { id, workspaceId: auth.workspace.id } });
  return NextResponse.json({ ok: true });
}
