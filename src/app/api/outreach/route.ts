import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuth } from "@/lib/auth";
import { generateOutreach } from "@/lib/ai/engine";
import { log } from "@/lib/logger";
import { isBrevoConfigured, sendBrevoEmail } from "@/lib/email/brevo";
import type { Locale } from "@/lib/i18n/dictionaries";

const CHANNEL: Record<string, string> = {
  COLD_EMAIL: "EMAIL",
  SALES: "EMAIL",
  FOLLOW_UP: "EMAIL",
  LINKEDIN: "LINKEDIN",
};

// Generate an outreach message (saved as a DRAFT).
export async function POST(req: Request) {
  const auth = await getAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const locale: Locale = body.locale === "en" ? "en" : "th";
  const type = body.type as "COLD_EMAIL" | "LINKEDIN" | "SALES" | "FOLLOW_UP";

  const lead = await prisma.lead.findFirst({
    where: { id: body.leadId, workspaceId: auth.workspace.id },
  });
  if (!lead) return NextResponse.json({ error: "Lead not found" }, { status: 404 });

  const business = await prisma.business.findFirst({
    where: { workspaceId: auth.workspace.id },
    orderBy: { createdAt: "desc" },
  });

  const msg = await generateOutreach(
    type,
    { companyName: lead.companyName, industry: lead.industry ?? undefined },
    {
      companyName: business?.companyName || auth.workspace.name,
      description: business?.description ?? undefined,
    },
    locale
  );

  const saved = await prisma.outreachMessage.create({
    data: {
      leadId: lead.id,
      type,
      channel: CHANNEL[type] || "EMAIL",
      subject: msg.subject || null,
      content: msg.content,
      status: "DRAFT",
    },
  });

  await prisma.activity.create({
    data: { leadId: lead.id, type: "OUTREACH", notes: `Drafted ${type}` },
  });

  log.info("OUTREACH", "drafted message", {
    workspace: auth.workspace.id,
    lead: lead.id,
    type,
    message: saved.id,
  });

  return NextResponse.json({ message: saved });
}

// Send a drafted message via Brevo (or simulate), and write a clear delivery log.
export async function PATCH(req: Request) {
  const auth = await getAuth();
  if (!auth) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const messageId: string = body.messageId;

  const message = await prisma.outreachMessage.findFirst({
    where: { id: messageId, lead: { workspaceId: auth.workspace.id } },
    include: { lead: { include: { contacts: true } } },
  });
  if (!message) return NextResponse.json({ error: "Message not found" }, { status: 404 });

  const now = new Date();
  const lead = message.lead;
  const useBrevo = message.channel === "EMAIL" && isBrevoConfigured();

  // Resolve recipient: explicit input, else the lead's first contact email.
  const recipient: string | undefined =
    (body.toEmail && String(body.toEmail).trim()) ||
    lead.contacts.find((c) => c.email)?.email ||
    undefined;

  // Persist a freshly entered recipient as a contact for next time.
  if (body.toEmail && !lead.contacts.some((c) => c.email === recipient)) {
    await prisma.contact.create({
      data: { leadId: lead.id, name: recipient!, email: recipient },
    });
  }

  log.delivery("sending", {
    workspace: auth.workspace.id,
    lead: lead.id,
    company: lead.companyName,
    channel: message.channel,
    provider: useBrevo ? "brevo" : "simulated",
    to: recipient || "—",
    status: "SENT",
  });

  // ----- Real send via Brevo (EMAIL channel only) -----
  if (useBrevo) {
    if (!recipient) {
      const failReason = "no_recipient";
      const failed = await prisma.outreachMessage.update({
        where: { id: message.id },
        data: { status: "FAILED", failReason },
      });
      await prisma.activity.create({
        data: { leadId: lead.id, type: "DELIVERY", notes: `${message.channel} · FAILED · ${failReason}` },
      });
      log.delivery("failed", { lead: lead.id, company: lead.companyName, reason: failReason });
      return NextResponse.json({ message: failed, error: failReason }, { status: 422 });
    }

    const result = await sendBrevoEmail({
      to: recipient,
      toName: lead.companyName,
      subject: message.subject || `${lead.companyName}`,
      text: message.content,
      senderName: auth.workspace.name,
    });

    if (!result.ok) {
      const failed = await prisma.outreachMessage.update({
        where: { id: message.id },
        data: { status: "FAILED", toEmail: recipient, failReason: result.error },
      });
      await prisma.activity.create({
        data: { leadId: lead.id, type: "DELIVERY", notes: `${message.channel} · FAILED · ${result.error}` },
      });
      log.delivery("failed", { lead: lead.id, company: lead.companyName, reason: result.error });
      return NextResponse.json({ message: failed, error: result.error }, { status: 502 });
    }

    const delivered = await prisma.outreachMessage.update({
      where: { id: message.id },
      data: { status: "DELIVERED", toEmail: recipient, providerId: result.providerId, sentAt: now, deliveredAt: now },
    });
    await finalizeDelivery(lead, message, "brevo");
    log.delivery("delivered", {
      lead: lead.id,
      company: lead.companyName,
      provider: "brevo",
      providerId: result.providerId,
      to: recipient,
      status: "DELIVERED",
    });
    return NextResponse.json({ message: delivered });
  }

  // ----- Simulated delivery (no Brevo key, or LinkedIn channel) -----
  const delivered = await prisma.outreachMessage.update({
    where: { id: message.id },
    data: {
      status: "DELIVERED",
      toEmail: recipient || null,
      providerId: "simulated",
      sentAt: now,
      deliveredAt: now,
    },
  });
  await finalizeDelivery(lead, message, "simulated");
  log.delivery("delivered", {
    lead: lead.id,
    company: lead.companyName,
    provider: "simulated",
    channel: message.channel,
    status: "DELIVERED",
  });
  return NextResponse.json({ message: delivered });
}

// Shared post-delivery side effects: activity entry + auto-advance NEW leads.
async function finalizeDelivery(
  lead: { id: string; status: string },
  message: { channel: string; type: string },
  provider: string
) {
  await prisma.activity.create({
    data: {
      leadId: lead.id,
      type: "DELIVERY",
      notes: `${message.channel} · ${message.type} · DELIVERED (${provider})`,
    },
  });
  if (lead.status === "NEW") {
    await prisma.lead.update({ where: { id: lead.id }, data: { status: "CONTACTED" } });
    await prisma.activity.create({
      data: { leadId: lead.id, type: "STATUS_CHANGE", notes: "→ CONTACTED (auto)" },
    });
  }
}
