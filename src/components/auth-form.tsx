"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useI18n } from "@/lib/i18n/provider";
import { Logo, LanguageSwitcher, Spinner } from "./ui";

export default function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const { t, locale } = useI18n();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", company: "", email: "", password: "" });

  const isSignup = mode === "signup";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch(`/api/auth/${mode}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...form, locale }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Error");
      setLoading(false);
      return;
    }
    router.push("/app/dashboard");
    router.refresh();
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Left brand panel */}
      <div className="relative hidden flex-col justify-between bg-gradient-to-br from-brand-600 to-violet-700 p-12 text-white lg:flex">
        <Logo className="text-white" />
        <div>
          <h2 className="text-3xl font-bold leading-snug">{t("app.tagline")}</h2>
          <p className="mt-4 max-w-md text-white/80">{t("landing.hero.sub")}</p>
          <div className="mt-8 space-y-3">
            {[t("nav.leads"), t("nav.icp"), t("outreach.title"), t("brief.title")].map((s) => (
              <div key={s} className="flex items-center gap-3 text-white/90">
                <span className="grid h-6 w-6 place-items-center rounded-full bg-white/20 text-sm">✓</span>
                {s}
              </div>
            ))}
          </div>
        </div>
        <p className="text-sm text-white/60">© 2026 Qodde</p>
      </div>

      {/* Right form */}
      <div className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="mb-6 flex items-center justify-between lg:hidden">
            <Logo />
            <LanguageSwitcher />
          </div>
          <div className="mb-6 hidden justify-end lg:flex">
            <LanguageSwitcher />
          </div>

          <h1 className="text-2xl font-bold text-gray-900">
            {isSignup ? t("auth.signupTitle") : t("auth.loginTitle")}
          </h1>
          {isSignup && <p className="mt-1.5 text-sm text-gray-500">{t("auth.signupSubtitle")}</p>}

          <form onSubmit={submit} className="mt-6 space-y-4">
            {isSignup && (
              <>
                <div>
                  <label className="label">{t("auth.name")}</label>
                  <input
                    className="input"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label">{t("auth.company")}</label>
                  <input
                    className="input"
                    value={form.company}
                    onChange={(e) => setForm({ ...form, company: e.target.value })}
                  />
                </div>
              </>
            )}
            <div>
              <label className="label">{t("auth.email")}</label>
              <input
                type="email"
                className="input"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div>
              <label className="label">{t("auth.password")}</label>
              <input
                type="password"
                className="input"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>

            {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}

            <button type="submit" disabled={loading} className="btn-primary w-full py-3">
              {loading && <Spinner />}
              {isSignup ? t("auth.startFree") : t("auth.login")}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-gray-500">
            {isSignup ? t("auth.haveAccount") : t("auth.noAccount")}{" "}
            <Link href={isSignup ? "/login" : "/signup"} className="font-medium text-brand-600 hover:underline">
              {isSignup ? t("auth.login") : t("auth.signup")}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
