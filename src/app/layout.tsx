import type { Metadata } from "next";
import { Sarabun } from "next/font/google";
import { cookies } from "next/headers";
import "./globals.css";
import { I18nProvider } from "@/lib/i18n/provider";
import type { Locale } from "@/lib/i18n/dictionaries";

const sarabun = Sarabun({
  subsets: ["thai", "latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-sarabun",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Qodde — หาลูกค้าใหม่และปิดการขายมากขึ้นด้วย AI",
  description:
    "Qodde เป็นผู้ช่วยขาย AI สำหรับ SME ช่วยค้นหาลูกค้า สร้างข้อความ และจัดลำดับความสำคัญของดีล",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const store = await cookies();
  const locale = (store.get("qodde_locale")?.value as Locale) || "th";

  return (
    <html lang={locale} className={sarabun.variable}>
      <body className="font-sans">
        <I18nProvider initialLocale={locale}>{children}</I18nProvider>
      </body>
    </html>
  );
}
