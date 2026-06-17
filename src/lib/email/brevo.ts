/**
 * Brevo (formerly Sendinblue) transactional email.
 * Docs: https://developers.brevo.com/reference/sendtransacemail
 *
 * Configured via env:
 *   BREVO_API_KEY      — required to send for real
 *   BREVO_SENDER_EMAIL — a verified sender/domain in your Brevo account
 *   BREVO_SENDER_NAME  — display name (optional)
 *
 * When BREVO_API_KEY is absent, the app falls back to simulated delivery so it
 * still runs without credentials.
 */
import { log } from "@/lib/logger";

export function isBrevoConfigured() {
  return Boolean(process.env.BREVO_API_KEY && process.env.BREVO_SENDER_EMAIL);
}

type SendArgs = {
  to: string;
  toName?: string;
  subject: string;
  text: string;
  senderName?: string;
};

type SendResult =
  | { ok: true; providerId: string }
  | { ok: false; error: string };

function textToHtml(text: string) {
  const escaped = text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  return `<div style="font-family:Sarabun,Arial,sans-serif;font-size:15px;line-height:1.6;white-space:pre-wrap">${escaped}</div>`;
}

export async function sendBrevoEmail(args: SendArgs): Promise<SendResult> {
  const apiKey = process.env.BREVO_API_KEY!;
  const senderEmail = process.env.BREVO_SENDER_EMAIL!;
  const senderName = args.senderName || process.env.BREVO_SENDER_NAME || "Qodde";

  try {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        sender: { name: senderName, email: senderEmail },
        to: [{ email: args.to, name: args.toName || args.to }],
        subject: args.subject,
        htmlContent: textToHtml(args.text),
        textContent: args.text,
      }),
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const error = data?.message || `Brevo HTTP ${res.status}`;
      log.error("EMAIL", "brevo send failed", { to: args.to, status: res.status, error });
      return { ok: false, error };
    }
    return { ok: true, providerId: data?.messageId || "sent" };
  } catch (e) {
    const error = e instanceof Error ? e.message : "network error";
    log.error("EMAIL", "brevo send threw", { to: args.to, error });
    return { ok: false, error };
  }
}
