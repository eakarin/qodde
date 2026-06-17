import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Format a number as Thai Baht. */
export function formatTHB(amount: number, opts?: { compact?: boolean }) {
  return new Intl.NumberFormat("th-TH", {
    style: "currency",
    currency: "THB",
    maximumFractionDigits: 0,
    notation: opts?.compact ? "compact" : "standard",
  }).format(amount);
}

export function formatDate(date: Date | string, locale = "th") {
  return new Intl.DateTimeFormat(locale === "th" ? "th-TH" : "en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
}

export function timeAgo(date: Date | string, locale = "th") {
  const d = new Date(date).getTime();
  const diff = Date.now() - d;
  const mins = Math.floor(diff / 60000);
  const hrs = Math.floor(mins / 60);
  const days = Math.floor(hrs / 24);
  const th = locale === "th";
  if (days > 0) return th ? `${days} วันที่แล้ว` : `${days}d ago`;
  if (hrs > 0) return th ? `${hrs} ชม.ที่แล้ว` : `${hrs}h ago`;
  if (mins > 0) return th ? `${mins} นาทีที่แล้ว` : `${mins}m ago`;
  return th ? "เมื่อสักครู่" : "just now";
}
