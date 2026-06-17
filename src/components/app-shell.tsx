"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { useI18n } from "@/lib/i18n/provider";
import { Logo, LanguageSwitcher } from "./ui";
import { cn } from "@/lib/utils";
import type { TranslationKey } from "@/lib/i18n/dictionaries";
import { planById } from "@/lib/pricing";

const NAV: { href: string; key: TranslationKey; icon: string }[] = [
  { href: "/app/dashboard", key: "nav.dashboard", icon: "M3 12l9-9 9 9M5 10v10h14V10" },
  { href: "/app/business", key: "nav.business", icon: "M4 7h16M4 12h16M4 17h10" },
  { href: "/app/icp", key: "nav.icp", icon: "M12 2a10 10 0 100 20 10 10 0 000-20zM12 8v8M8 12h8" },
  { href: "/app/leads", key: "nav.leads", icon: "M21 21l-4.3-4.3M11 18a7 7 0 100-14 7 7 0 000 14z" },
  { href: "/app/pipeline", key: "nav.pipeline", icon: "M3 6h18M7 12h10M10 18h4" },
  { href: "/app/brief", key: "nav.brief", icon: "M9 17V7l6 5-6 5zM4 4h16v16H4z" },
];

export default function AppShell({
  children,
  user,
  workspace,
}: {
  children: React.ReactNode;
  user: { name: string; email: string };
  workspace: { name: string; plan: string };
}) {
  const { t, locale } = useI18n();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const plan = planById(workspace.plan);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="px-5 py-4">
        <Logo />
      </div>

      {/* Workspace card */}
      <div className="mx-3 mb-3 rounded-xl bg-gray-50 px-3 py-2.5">
        <p className="truncate text-sm font-medium text-gray-800">{workspace.name}</p>
        <p className="text-xs text-brand-600">
          {locale === "th" ? plan.nameTh : plan.nameEn} · {locale === "th" ? "แพ็กเกจ" : "Plan"}
        </p>
      </div>

      <nav className="flex-1 space-y-1 px-3">
        {NAV.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                active ? "bg-brand-600 text-white shadow-sm" : "text-gray-600 hover:bg-gray-100"
              )}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d={item.icon} />
              </svg>
              {t(item.key)}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-gray-100 p-3">
        <div className="mb-2 flex items-center gap-3 rounded-xl px-3 py-2">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-100 text-sm font-semibold text-brand-700">
            {user.name.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-gray-800">{user.name}</p>
            <p className="truncate text-xs text-gray-400">{user.email}</p>
          </div>
        </div>
        <button onClick={logout} className="btn-ghost w-full justify-start text-sm text-gray-500">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" />
          </svg>
          {t("auth.logout")}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-gray-200 bg-white lg:block">
        {sidebar}
      </aside>

      {/* Mobile sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-black/30" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 bg-white">{sidebar}</aside>
        </div>
      )}

      {/* Main */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex items-center justify-between border-b border-gray-200 bg-white/80 px-5 py-3 backdrop-blur">
          <button className="btn-ghost lg:hidden" onClick={() => setMobileOpen(true)}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <div className="hidden lg:block" />
          <LanguageSwitcher />
        </header>
        <main className="mx-auto max-w-6xl px-5 py-7">{children}</main>
      </div>
    </div>
  );
}
