import type { ReportHistoryEntry } from "@/backend";

const NANOS_PER_MS = 1_000_000n;
const MINUTE_MS = 60 * 1000;
export const UPTIME_WINDOW_HOURS = 24;
export const UPTIME_SEGMENT_MINUTES = 15;
const SEGMENT_MS = UPTIME_SEGMENT_MINUTES * MINUTE_MS;
export const UPTIME_SEGMENT_COUNT =
  (UPTIME_WINDOW_HOURS * 60) / UPTIME_SEGMENT_MINUTES;

export type UptimeBucketState = "online" | "offline" | "unknown";

export type UptimeBucket = {
  /** Start of the 15-minute segment this bucket covers, in epoch milliseconds. */
  startMs: number;
  state: UptimeBucketState;
  /** Number of reports that fell inside this segment. */
  reports: number;
};

function toMs(at: bigint): number {
  return Number(at / NANOS_PER_MS);
}

/**
 * Fold the stored report history into one bucket per 15-minute segment of the
 * last 24 hours, oldest → newest (96 segments). A bucket is `online` when its
 * latest report was online, `offline` when its latest report was offline, and
 * `unknown` when no report arrived in that segment.
 */
export function buildUptimeBuckets(
  history: ReportHistoryEntry[],
  now: number = Date.now(),
): UptimeBucket[] {
  const currentSegmentStart = Math.floor(now / SEGMENT_MS) * SEGMENT_MS;
  const windowStart =
    currentSegmentStart - (UPTIME_SEGMENT_COUNT - 1) * SEGMENT_MS;

  const buckets: UptimeBucket[] = Array.from(
    { length: UPTIME_SEGMENT_COUNT },
    (_, i) => ({
      startMs: windowStart + i * SEGMENT_MS,
      state: "unknown" as UptimeBucketState,
      reports: 0,
    }),
  );

  // Sort ascending so the latest report in each segment wins.
  const sorted = [...history].sort((a, b) =>
    a.at < b.at ? -1 : a.at > b.at ? 1 : 0,
  );

  for (const entry of sorted) {
    const ms = toMs(entry.at);
    if (!Number.isFinite(ms) || ms < windowStart || ms > now) continue;
    const index = Math.floor((ms - windowStart) / SEGMENT_MS);
    const bucket = buckets[index];
    if (!bucket) continue;
    bucket.state = entry.online ? "online" : "offline";
    bucket.reports += 1;
  }

  return buckets;
}

/**
 * Whether the history is rich enough to draw a meaningful graph. Fewer than two
 * reports cannot show a trend; two or more reports (even inside a single
 * 15-minute segment) are enough to render the segmented graph.
 */
export function hasEnoughHistory(history: ReportHistoryEntry[]): boolean {
  if (history.length < 2) return false;
  const segments = new Set<number>();
  for (const entry of history) {
    const ms = toMs(entry.at);
    if (!Number.isFinite(ms)) continue;
    segments.add(Math.floor(ms / SEGMENT_MS));
    if (segments.size > 1) return true;
  }
  // Two reports inside the same segment still count as enough history.
  return history.length >= 2;
}

/** Visible window label for the graph. */
export function uptimeWindowLabel(): string {
  return `Last ${UPTIME_WINDOW_HOURS} hours`;
}

/** Short caption stating the segment size and range. */
export function uptimeSegmentCaption(): string {
  return `Each segment is ${UPTIME_SEGMENT_MINUTES} minutes · last ${UPTIME_WINDOW_HOURS} hours`;
}

/** Short accessible description of a bucket's state for tooltips/labels. */
export function describeBucket(bucket: UptimeBucket): string {
  const time = new Date(bucket.startMs).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
  if (bucket.state === "online") return `${time}: Online`;
  if (bucket.state === "offline") return `${time}: Offline`;
  return `${time}: No report`;
}
