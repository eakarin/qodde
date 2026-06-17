"use client";

import Link from "next/link";
import { useI18n } from "@/lib/i18n/provider";
import { Logo, LanguageSwitcher } from "./ui";
import { PLANS } from "@/lib/pricing";
import { formatTHB } from "@/lib/utils";

export default function Landing() {
  const { t, locale } = useI18n();

  const features = [
    { icon: "🔍", key: "f1" },
    { icon: "🎯", key: "f2" },
    { icon: "✨", key: "f3" },
    { icon: "📊", key: "f4" },
    { icon: "📬", key: "f5" },
    { icon: "🧠", key: "f6" },
  ];
  const featureText: Record<string, { th: [string, string]; en: [string, string] }> = {
    f1: { th: ["ค้นหาลีด", "ค้นหาผู้มุ่งหวังที่ตรงกลุ่มได้ในไม่กี่วินาที"], en: ["Lead Discovery", "Find qualified prospects in seconds"] },
    f2: { th: ["ลูกค้าในอุดมคติ", "AI สร้างโปรไฟล์ลูกค้าที่ดีที่สุดให้คุณ"], en: ["Ideal Customer Profile", "AI builds your best-fit customer profile"] },
    f3: { th: ["สร้างข้อความอัตโนมัติ", "อีเมล LinkedIn และข้อความติดตามที่ปรับเฉพาะบุคคล"], en: ["AI Outreach", "Personalized emails, LinkedIn & follow-ups"] },
    f4: { th: ["ให้คะแนนลีด", "จัดลำดับความสำคัญ 1-100 อัตโนมัติ"], en: ["Lead Scoring", "Auto-prioritize leads 1-100"] },
    f5: { th: ["ติดตามการขาย", "ไปป์ไลน์ที่บอกว่าควรติดตามใครวันนี้"], en: ["Follow-Up Engine", "A pipeline that tells you who to follow up today"] },
    f6: { th: ["สรุปประจำวันโดย AI", "รู้ว่าควรโฟกัสอะไรทุกเช้า"], en: ["Daily AI Brief", "Know what to focus on every morning"] },
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-white to-brand-50/40">
      {/* Nav */}
      <header className="sticky top-0 z-30 border-b border-gray-100 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
          <Logo />
          <div className="flex items-center gap-3">
            <LanguageSwitcher />
            <Link href="/login" className="btn-ghost text-sm">{t("auth.login")}</Link>
            <Link href="/signup" className="btn-primary text-sm">{t("auth.startFree")}</Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-6xl px-5 pt-20 pb-16 text-center">
        <div className="animate-fade-up">
          <span className="chip mb-5">{t("landing.positioning")}</span>
          <h1 className="mx-auto max-w-3xl text-4xl font-bold leading-tight tracking-tight text-gray-900 sm:text-5xl">
            {t("app.tagline")}
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-gray-600">{t("landing.hero.sub")}</p>
          <div className="mt-8 flex items-center justify-center gap-3">
            <Link href="/signup" className="btn-primary px-6 py-3 text-base">{t("landing.hero.cta")}</Link>
            <a href="#features" className="btn-secondary px-6 py-3 text-base">{t("landing.hero.demo")}</a>
          </div>
          <p className="mt-4 text-sm text-gray-500">
            {locale === "th" ? "ตั้งค่าเสร็จภายใน 5 นาที · ไม่ต้องใช้บัตรเครดิต" : "Set up in 5 minutes · No credit card required"}
          </p>
        </div>

        {/* Mock dashboard preview */}
        <div className="mx-auto mt-14 max-w-4xl animate-fade-up">
          <div className="card overflow-hidden p-2">
            <div className="rounded-xl bg-gradient-to-br from-brand-600 to-violet-600 p-6 text-left text-white">
              <p className="text-sm opacity-80">{locale === "th" ? "สรุปการขายวันนี้" : "Today's sales brief"}</p>
              <p className="mt-1 text-2xl font-semibold">
                {locale === "th" ? "ติดต่อ 3 บริษัท · ติดตาม 5 ดีล" : "Contact 3 companies · Follow up 5 deals"}
              </p>
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  [t("dash.kpi.totalLeads"), "128"],
                  [t("dash.kpi.qualified"), "42"],
                  [t("dash.kpi.won"), "11"],
                  [t("dash.kpi.revenue"), formatTHB(489000, { compact: true })],
                ].map(([label, val]) => (
                  <div key={label} className="rounded-lg bg-white/10 p-3 backdrop-blur">
                    <p className="text-xs opacity-80">{label}</p>
                    <p className="text-xl font-bold">{val}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="mx-auto max-w-6xl px-5 py-16">
        <div className="text-center">
          <h2 className="text-3xl font-bold text-gray-900">{t("landing.features.title")}</h2>
          <p className="mt-3 text-gray-600">{t("landing.features.sub")}</p>
        </div>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f) => {
            const txt = featureText[f.key][locale];
            return (
              <div key={f.key} className="card p-6 transition hover:shadow-md">
                <div className="text-3xl">{f.icon}</div>
                <h3 className="mt-3 text-lg font-semibold text-gray-900">{txt[0]}</h3>
                <p className="mt-1.5 text-sm text-gray-600">{txt[1]}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="mx-auto max-w-6xl px-5 py-16">
        <div className="text-center">
          <h2 className="text-3xl font-bold text-gray-900">{t("landing.pricing.title")}</h2>
          <p className="mt-3 text-gray-600">{t("landing.pricing.sub")}</p>
        </div>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {PLANS.map((plan) => (
            <div
              key={plan.id}
              className={`card relative p-7 ${plan.popular ? "ring-2 ring-brand-500 shadow-lg" : ""}`}
            >
              {plan.popular && (
                <span className="badge absolute -top-3 left-1/2 -translate-x-1/2 bg-brand-600 text-white">
                  {t("landing.pricing.popular")}
                </span>
              )}
              <h3 className="text-lg font-semibold text-gray-900">
                {locale === "th" ? plan.nameTh : plan.nameEn}
              </h3>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="text-4xl font-bold text-gray-900">{formatTHB(plan.priceTHB)}</span>
                <span className="text-gray-500">/{t("common.month")}</span>
              </div>
              <ul className="mt-6 space-y-3">
                {(locale === "th" ? plan.featuresTh : plan.featuresEn).map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm text-gray-700">
                    <svg className="mt-0.5 shrink-0 text-brand-600" width="18" height="18" viewBox="0 0 24 24" fill="none">
                      <path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    {f}
                  </li>
                ))}
              </ul>
              <Link
                href="/signup"
                className={`mt-7 w-full ${plan.popular ? "btn-primary" : "btn-secondary"}`}
              >
                {t("landing.pricing.choose")}
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <div className="rounded-3xl bg-gradient-to-br from-brand-600 to-violet-600 px-8 py-14 text-center text-white">
          <h2 className="text-3xl font-bold">{t("landing.cta.title")}</h2>
          <p className="mx-auto mt-3 max-w-xl opacity-90">{t("landing.cta.sub")}</p>
          <Link href="/signup" className="mt-7 inline-flex bg-white px-7 py-3 text-base font-semibold text-brand-700 btn hover:bg-gray-100">
            {t("landing.hero.cta")}
          </Link>
        </div>
      </section>

      <footer className="border-t border-gray-100 py-8">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-5 sm:flex-row">
          <Logo />
          <p className="text-sm text-gray-500">© 2026 Qodde. {t("common.allRights")}</p>
          <LanguageSwitcher />
        </div>
      </footer>
    </div>
  );
}
