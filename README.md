# Qodde — AI Sales Copilot

**หาลูกค้าใหม่และปิดการขายมากขึ้นด้วย AI** · Find New Customers and Close More Deals with AI

A multi-tenant SaaS that helps Thai SMEs discover prospects, generate outreach,
score leads, and prioritize follow-ups. Bilingual (Thai default / English),
pricing in **Thai Baht (฿)**, Thai **Sarabun** font.

> Note: the PRD wrote "sararun" — implemented as **Sarabun**, the standard Thai
> Google Font.

## Tech stack

- **Next.js 15** (App Router) + **TypeScript** + **Tailwind CSS**
- **Prisma** + **Neon Postgres** (Vercel Marketplace serverless Postgres)
- Cookie-based **JWT auth** (jose + bcrypt) — no external auth service required to run
- **Pluggable AI**: deterministic bilingual templates by default; set `OPENAI_API_KEY`
  or `ANTHROPIC_API_KEY` in `.env` to route to a live LLM (see `src/lib/ai/`)
- **Email delivery via Brevo**: outreach emails send through the Brevo transactional
  API when configured; otherwise sends are simulated (see `src/lib/email/brevo.ts`)

The PRD specs Clerk / Stripe / OpenAI / Anthropic / Postgres. To keep the app
fully runnable out of the box, this build ships self-contained equivalents
(JWT auth, SQLite, template AI) behind the same interfaces, so each can be
swapped for the production service without touching feature code.

## Getting started

```bash
npm install
cp .env.example .env # then fill in DATABASE_URL(s) + AUTH_SECRET
npm run db:push      # sync the schema to Neon Postgres
npm run db:seed      # optional demo workspace
npm run dev
```

Open http://localhost:3000

**Demo login:** `demo@qodde.co` / `demo1234`

## Multi-tenancy

Each signup creates a **User**, a **Workspace**, and an **OWNER Membership**.
Every query is scoped to the active workspace via `getAuth()` in `src/lib/auth.ts`,
which verifies the session's workspace belongs to the user before returning data —
isolating tenants at the API layer.

## Features (MVP per PRD)

| # | Feature | Route |
|---|---------|-------|
| 1 | Business Profile + AI analysis | `/app/business` |
| 2 | ICP Generator | `/app/icp` |
| 3 | Lead Discovery | `/app/leads` |
| 4 | AI Lead Scoring (1–100, priority bands) | `/app/leads` |
| 5 | Outreach Generator (email / LinkedIn / sales / follow-up) | `/app/pipeline` |
| 6 | Follow-Up Engine (8-stage pipeline) | `/app/pipeline` |
| 7 | Daily AI Sales Brief | `/app/brief` + `/app/dashboard` |

## Pricing (Thai Baht)

| Plan | Price | Leads |
|------|-------|-------|
| เริ่มต้น / Starter | ฿690/เดือน | 500 |
| เติบโต / Growth | ฿1,790/เดือน | 5,000 |
| โปร / Pro | ฿3,590/เดือน | Unlimited |

Defined in `src/lib/pricing.ts`.

## Switching to a real LLM

Add to `.env`:

```bash
ANTHROPIC_API_KEY="sk-ant-..."   # uses claude-opus-4-8
# or
OPENAI_API_KEY="sk-..."          # uses gpt-4o-mini
```

`src/lib/ai/provider.ts` auto-detects the key; every AI feature falls back to
templates if the call fails, so nothing breaks.

## Sending real emails (Brevo)

Outreach messages on the `EMAIL` channel are delivered through
[Brevo](https://www.brevo.com/) when these env vars are set:

```bash
BREVO_API_KEY="xkeysib-..."                 # https://app.brevo.com/settings/keys/api
BREVO_SENDER_EMAIL="you@yourdomain.com"     # must be a verified Brevo sender/domain
BREVO_SENDER_NAME="Qodde"                   # optional display name
```

Flow (in the pipeline lead drawer): generate a message → enter the recipient
email → **Send**. The message status moves `DRAFT → DELIVERED` (or `FAILED` with
the provider's reason, with a one-click retry). Brevo's `messageId` is stored on
the message, and every event is written to the lead's delivery log + the server
logs (`[Qodde] … DELIVERY …`).

Without `BREVO_API_KEY`, sends are **simulated** (marked delivered) so the app
runs end-to-end with no credentials. LinkedIn-channel messages are always
simulated (no email is sent). The send seam lives in
`src/app/api/outreach/route.ts` (`PATCH`).

### Delivery webhooks (opens & bounces)

`POST /api/webhooks/brevo` receives Brevo transactional events and updates each
message's delivery state, so the pipeline reflects real engagement:

| Brevo event | Effect |
|---|---|
| `opened` / `unique_opened` / `proxy_open` | status → **OPENED**, increments open count, records first-open time |
| `hard_bounce` / `soft_bounce` / `blocked` / `invalid_email` / `spam` | status → **BOUNCED** with the bounce reason |
| `delivered` | confirms **DELIVERED** (if still `SENT`) |

Each event also writes a 👀/⚠️ entry to the lead's delivery log.

**Setup:** in Brevo → *Transactional → Settings → Webhook*, add a webhook to
`https://<your-domain>/api/webhooks/brevo?token=<BREVO_WEBHOOK_SECRET>` and
subscribe to the events above. Set `BREVO_WEBHOOK_SECRET` to a random string; the
endpoint rejects requests whose `token` doesn't match (constant-time compare).
Messages are matched by Brevo's `message-id` (stored as `providerId`), falling
back to the recipient email.

## Database — Neon Postgres

Prisma is configured for Postgres in `prisma/schema.prisma`:

```prisma
datasource db {
  provider  = "postgresql"
  url       = env("DATABASE_URL")          // pooled (PgBouncer) — used at runtime
  directUrl = env("DATABASE_URL_UNPOOLED")  // direct — used by migrations / db push
}
```

Neon gives two connection strings. The **pooled** host contains `-pooler`; the
**direct** host is the same without it. The app runtime only needs `DATABASE_URL`
(pooled); `DATABASE_URL_UNPOOLED` is only used when running `prisma db push`/migrations.

Schema changes:

```bash
npm run db:deploy    # = prisma db push, applies schema to Neon
```

## Deploy to Vercel

1. Push to a Git repo and import it into Vercel (or `vercel link` + `vercel deploy`).
2. Set these Environment Variables in the Vercel project:

   | Variable | Value | Needed at |
   |---|---|---|
   | `DATABASE_URL` | Neon **pooled** connection string | runtime + build |
   | `DATABASE_URL_UNPOOLED` | Neon **direct** connection string | only for migrations |
   | `AUTH_SECRET` | a 32+ char random string | runtime |

   The Neon Marketplace integration provisions `DATABASE_URL` / `DATABASE_URL_UNPOOLED`
   automatically when connected through Vercel.
3. The build runs `prisma generate && next build`. The schema is managed
   separately via `npm run db:deploy` (not on every deploy), so a transient DB
   outage can't break a build.
