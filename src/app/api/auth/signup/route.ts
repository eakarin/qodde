import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, createSession } from "@/lib/auth";

export async function POST(req: Request) {
  const { name, email, password, company, locale } = await req.json();

  if (!name || !email || !password) {
    return NextResponse.json({ error: "Missing fields" }, { status: 400 });
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json(
      { error: locale === "th" ? "อีเมลนี้ถูกใช้แล้ว" : "Email already in use" },
      { status: 409 }
    );
  }

  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash: await hashPassword(password),
      locale: locale === "en" ? "en" : "th",
    },
  });

  const workspace = await prisma.workspace.create({
    data: {
      name: company || `${name}'s workspace`,
      ownerId: user.id,
      memberships: { create: { userId: user.id, role: "OWNER" } },
    },
  });

  await createSession({ userId: user.id, workspaceId: workspace.id });
  return NextResponse.json({ ok: true });
}
