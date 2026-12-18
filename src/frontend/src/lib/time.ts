const NANOS_PER_MS = 1_000_000n;

/** Convert a Motoko nanosecond timestamp to a JS Date, or null when invalid/zero. */
export function timestampToDate(timestamp: bigint): Date | null {
  if (timestamp <= 0n) return null;
  const date = new Date(Number(timestamp / NANOS_PER_MS));
  return Number.isNaN(date.getTime()) ? null : date;
}

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

function plural(value: number, unit: string): string {
  return `${value} ${unit}${value === 1 ? "" : "s"} ago`;
}

/** Human relative time such as "2 minutes ago" for a past timestamp. */
export function formatRelative(
  timestamp: bigint,
  now: number = Date.now(),
): string {
  const date = timestampToDate(timestamp);
  if (!date) return "Never reported";
  const seconds = Math.max(0, Math.round((now - date.getTime()) / 1000));
  if (seconds < 45) return "just now";
  if (seconds < HOUR)
    return plural(Math.max(1, Math.round(seconds / MINUTE)), "minute");
  if (seconds < DAY) return plural(Math.round(seconds / HOUR), "hour");
  return plural(Math.round(seconds / DAY), "day");
}

/**
 * Last-report sentence from the device's own push reports:
 * "Last seen 2 minutes ago", or "Never reported" when no report has arrived.
 */
export function formatLastSeen(
  lastReportAt: bigint,
  now: number = Date.now(),
): string {
  const relative = formatRelative(lastReportAt, now);
  return relative === "Never reported" ? relative : `Last seen ${relative}`;
}

/** Render a nanosecond stale threshold as whole minutes, e.g. "5 minutes". */
export function formatThresholdMinutes(thresholdNs: bigint): string {
  const minutes = Math.max(
    1,
    Math.round(Number(thresholdNs / 60_000_000_000n)),
  );
  return `${minutes} ${minutes === 1 ? "minute" : "minutes"}`;
}
