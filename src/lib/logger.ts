/**
 * Clear, structured logging — readable in local dev and in Vercel runtime logs.
 *
 * Each line is prefixed and timestamped so delivery events are easy to scan:
 *   [Qodde] 2026-06-17T09:12:04.118Z DELIVERY  lead=cmx… type=COLD_EMAIL status=DELIVERED
 */

type Level = "info" | "warn" | "error";

function emit(level: Level, scope: string, message: string, fields?: Record<string, unknown>) {
  const ts = new Date().toISOString();
  const kv = fields
    ? " " +
      Object.entries(fields)
        .map(([k, v]) => `${k}=${typeof v === "string" ? v : JSON.stringify(v)}`)
        .join(" ")
    : "";
  const line = `[Qodde] ${ts} ${scope.padEnd(9)} ${message}${kv}`;
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

export const log = {
  info: (scope: string, message: string, fields?: Record<string, unknown>) =>
    emit("info", scope, message, fields),
  warn: (scope: string, message: string, fields?: Record<string, unknown>) =>
    emit("warn", scope, message, fields),
  error: (scope: string, message: string, fields?: Record<string, unknown>) =>
    emit("error", scope, message, fields),
  /** Convenience for outreach delivery lifecycle events. */
  delivery: (message: string, fields: Record<string, unknown>) =>
    emit("info", "DELIVERY", message, fields),
};
