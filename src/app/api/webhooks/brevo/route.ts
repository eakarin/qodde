import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { log } from "@/lib/logger";

/**
 * Brevo transactional webhook receiver.
 * Configure in Brevo → Transactional → Settings → Webhook, pointed at:
 *   https://<your-domain>/api/webhooks/brevo?token=<BREVO_WEBHOOK_SECRET>
 * subscribed to: delivered, opened, click, hardBounce, softBounce, blocked, spam.
 *
 * Brevo doesn't sign transactional webhooks, so we authenticate with a shared
 * secret in the query string (constant-time compared below).
 *
 * Payload reference: https://developers.brevo.com/docs/transactional-webhooks
 */

const OPEN_EVENTS = new Set(["opened", "unique_opened", "proxy_open", "open"]);
const BOUNCE_EVENTS = new Set([
  "hard_bounce",
  "soft_bounce",
  "blocked",
  "invalid_email",
  "spam",
  "error",
]);

// Strip angle brackets/whitespace so Brevo's message-id matches our stored providerId.
function normalizeId(id?: string | null) {
  return (id || "").replace(/[<>\s]/g, "");
}

function secretOk(req: Request) {
  const expected = process.env.BREVO_WEBHOOK_SECRET;
  if (!expected) return true; // not configured → accept (dev convenience)
  const got = new URL(req.url).searchParams.get("token") || "";
  // constant-time-ish compare
  if (got.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < got.length; i++) diff |= got.charCodeAt(i) ^ expected.charCodeAt(i);
  return diff === 0;
}

export async function POST(req: Request) {
  if (!secretOk(req)) {
    log.warn("WEBHOOK", "brevo webhook rejected: bad token");
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  let payload: Record<string, unknown>;
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json({ error: "bad_json" }, { status: 400 });
  }

  const event = String(payload.event || "").toLowerCase();
  const email = (payload.email as string) || "";
  const brevoId = normalizeId((payload["message-id"] as string) || (payload.message_id as string));

  // Locate the message: by Brevo message-id first, else the most recent send to this email.
  let message =
    (brevoId &&
      (await prisma.outreachMessage.findFirst({
        where: { providerId: { contains: brevoId } },
      }))) ||
    null;

  if (!message && email) {
    message = await prisma.outreachMessage.findFirst({
      where: { toEmail: email, status: { in: ["DELIVERED", "SENT", "OPENED"] } },
      orderBy: { sentAt: "desc" },
    });
  }

  if (!message) {
    // Unknown message (e.g. a non-Qodde send). Ack so Brevo stops retrying.
    log.warn("WEBHOOK", "brevo event unmatched", { event, email, brevoId: brevoId || "—" });
    return NextResponse.json({ ok: true, matched: false });
  }

  const tsSec = Number(payload.ts || payload.ts_event || 0);
  const when = tsSec ? new Date(tsSec * 1000) : new Date();

  if (OPEN_EVENTS.has(event)) {
    // Don't downgrade a bounced/failed message; opens only progress delivered ones.
    const status = message.status === "BOUNCED" || message.status === "FAILED" ? message.status : "OPENED";
    await prisma.outreachMessage.update({
      where: { id: message.id },
      data: {
        status,
        openCount: { increment: 1 },
        openedAt: message.openedAt ?? when,
      },
    });
    await prisma.activity.create({
      data: { leadId: message.leadId, type: "OPEN", notes: `Opened (${message.openCount + 1})` },
    });
    log.delivery("opened", { lead: message.leadId, email, providerId: message.providerId, opens: message.openCount + 1 });
    return NextResponse.json({ ok: true, applied: "open" });
  }

  if (BOUNCE_EVENTS.has(event)) {
    const reason = (payload.reason as string) || event;
    await prisma.outreachMessage.update({
      where: { id: message.id },
      data: { status: "BOUNCED", bounceReason: reason },
    });
    await prisma.activity.create({
      data: { leadId: message.leadId, type: "BOUNCE", notes: `${event} · ${reason}` },
    });
    log.delivery("bounced", { lead: message.leadId, email, event, reason });
    return NextResponse.json({ ok: true, applied: "bounce" });
  }

  if (event === "delivered" && message.status === "SENT") {
    await prisma.outreachMessage.update({
      where: { id: message.id },
      data: { status: "DELIVERED", deliveredAt: message.deliveredAt ?? when },
    });
    log.delivery("delivered (webhook)", { lead: message.leadId, email });
    return NextResponse.json({ ok: true, applied: "delivered" });
  }

  // Other events (click, deferred, etc.) — acknowledged but not modeled.
  return NextResponse.json({ ok: true, applied: "ignored", event });
}
