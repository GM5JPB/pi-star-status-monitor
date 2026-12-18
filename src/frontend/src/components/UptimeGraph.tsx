import type { ReportHistoryEntry } from "@/backend";
import {
  buildUptimeBuckets,
  describeBucket,
  hasEnoughHistory,
  uptimeSegmentCaption,
  uptimeWindowLabel,
} from "@/lib/uptime";
import { cn } from "@/lib/utils";

type Props = {
  name: string;
  history: ReportHistoryEntry[];
  /** Current time in epoch ms; passed in so the graph re-renders with the card clock. */
  now: number;
  index: number;
};

const BAR_CLASS: Record<string, string> = {
  online: "bg-success",
  offline: "bg-destructive",
  unknown: "bg-muted-foreground/20",
};

export function UptimeGraph({ name, history, now, index }: Props) {
  const label = uptimeWindowLabel();

  if (!hasEnoughHistory(history)) {
    return (
      <div
        data-ocid={`installation.uptime_empty.${index + 1}`}
        className="mt-3 rounded-lg border border-dashed border-border bg-muted/40 px-3 py-2.5"
      >
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Uptime
          </p>
          <span className="font-mono text-[11px] text-muted-foreground">
            {label}
          </span>
        </div>
        <p className="mt-1 text-sm font-medium text-foreground">
          Not enough history yet
        </p>
        <p className="text-xs text-muted-foreground">
          The graph appears after a few reports.
        </p>
      </div>
    );
  }

  const buckets = buildUptimeBuckets(history, now);

  return (
    <div
      data-ocid={`installation.uptime_graph.${index + 1}`}
      className="mt-3 rounded-lg border border-border bg-muted/40 px-3 py-2.5"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          Uptime
        </p>
        <span className="font-mono text-[11px] text-muted-foreground">
          {label}
        </span>
      </div>

      <div
        role="img"
        aria-label={`Uptime for ${name}, last 24 hours`}
        className="mt-2 flex h-8 w-full items-stretch gap-px overflow-hidden"
      >
        {buckets.map((bucket) => (
          <div
            key={bucket.startMs}
            title={describeBucket(bucket)}
            className={cn(
              "min-w-0 flex-1 rounded-[1px] transition-smooth",
              BAR_CLASS[bucket.state],
            )}
          />
        ))}
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="size-2 rounded-[2px] bg-success"
          />
          Online
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="size-2 rounded-[2px] bg-destructive"
          />
          Offline
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            aria-hidden="true"
            className="size-2 rounded-[2px] bg-muted-foreground/20"
          />
          No report
        </span>
        <span className="ml-auto font-mono text-[10px] text-muted-foreground/80">
          {uptimeSegmentCaption()}
        </span>
      </div>
    </div>
  );
}
