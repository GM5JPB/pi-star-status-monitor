import type { InstallationView } from "@/backend";
import { StatusBadge } from "@/components/StatusBadge";
import { UptimeGraph } from "@/components/UptimeGraph";
import { Button } from "@/components/ui/button";
import { useInstallationReport } from "@/hooks/useQueries";
import {
  buildReportCommand,
  buildReportUrl,
  getBackendCanisterId,
  resolveBackendCanisterId,
} from "@/lib/reportUrl";
import { formatLastSeen } from "@/lib/time";
import { cn } from "@/lib/utils";
import { Check, Copy } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

const TICK_MS = 15_000;

/** A clock that re-renders on an interval so relative times stay current. */
function useNow(intervalMs: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

type Props = {
  installation: InstallationView;
  index: number;
  isOwner: boolean;
  onEdit: (installation: InstallationView) => void;
  onRemove: (installation: InstallationView) => void;
};

export function InstallationCard({
  installation,
  index,
  isOwner,
  onEdit,
  onRemove,
}: Props) {
  const { name, address, note, online, lastReportAt, history } = installation;
  const now = useNow(TICK_MS);

  // The report token is owner-only and no longer part of the public list, so it
  // is fetched per installation only when the caller is the owner.
  const reportQuery = useInstallationReport(installation.id, isOwner);
  const reportToken = reportQuery.data?.reportToken ?? null;

  // The backend canister id may only be known after env.json loads, so resolve
  // it once on mount and re-render the URL/command when it arrives.
  const [backendCanisterId, setBackendCanisterId] = useState<string | null>(
    () => getBackendCanisterId(),
  );
  useEffect(() => {
    let active = true;
    void resolveBackendCanisterId().then((id) => {
      if (active) setBackendCanisterId(id);
    });
    return () => {
      active = false;
    };
  }, []);

  const reportUrl = useMemo(
    () => (reportToken ? buildReportUrl(reportToken, backendCanisterId) : ""),
    [reportToken, backendCanisterId],
  );
  const reportCommand = useMemo(
    () =>
      reportToken ? buildReportCommand(reportToken, backendCanisterId) : "",
    [reportToken, backendCanisterId],
  );

  const [copied, setCopied] = useState(false);
  const [commandCopied, setCommandCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(id);
  }, [copied]);

  useEffect(() => {
    if (!commandCopied) return;
    const id = window.setTimeout(() => setCommandCopied(false), 2000);
    return () => window.clearTimeout(id);
  }, [commandCopied]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(reportUrl);
      setCopied(true);
      toast.success("Report URL copied.");
    } catch {
      toast.error("Could not copy the report URL.");
    }
  }

  async function handleCopyCommand() {
    try {
      await navigator.clipboard.writeText(reportCommand);
      setCommandCopied(true);
      toast.success("Cron command copied.");
    } catch {
      toast.error("Could not copy the cron command.");
    }
  }

  return (
    <li
      data-ocid={`installation.item.${index + 1}`}
      className={cn(
        "animate-fade-in rounded-xl border border-border bg-card p-4 shadow-subtle transition-smooth sm:p-5",
        "hover:border-foreground/20 hover:shadow-elevated",
        online ? "status-rail-online" : "status-rail-offline",
      )}
      style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h3 className="font-display text-lg font-semibold tracking-tight break-words">
            {name}
          </h3>
          <a
            href={address}
            target="_blank"
            rel="noreferrer noopener"
            className="mt-0.5 block truncate font-mono text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            {address}
          </a>
        </div>
        <div className="flex shrink-0 flex-col items-start gap-1 sm:items-end">
          <StatusBadge online={online} />
          <span
            data-ocid={`installation.last_seen.${index + 1}`}
            className="font-mono text-xs text-muted-foreground"
          >
            {formatLastSeen(lastReportAt, now)}
          </span>
        </div>
      </div>

      <UptimeGraph name={name} history={history} now={now} index={index} />

      {isOwner ? (
        <div className="mt-3 rounded-lg border border-border bg-muted/50 p-3">
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Report URL
          </p>
          <div className="mt-1.5 flex flex-col gap-2 sm:flex-row sm:items-center">
            <code
              data-ocid={`installation.report_url.${index + 1}`}
              className="min-w-0 flex-1 truncate rounded-md bg-card px-2.5 py-1.5 font-mono text-xs text-foreground"
              title={reportUrl}
            >
              {reportToken ? reportUrl : "Loading report URL…"}
            </code>
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-ocid={`installation.copy_url_button.${index + 1}`}
              onClick={() => void handleCopy()}
              aria-label={`Copy report URL for ${name}`}
              disabled={!reportToken}
              className="shrink-0 bg-card"
            >
              {copied ? (
                <Check aria-hidden="true" />
              ) : (
                <Copy aria-hidden="true" />
              )}
              {copied ? "Copied" : "Copy URL"}
            </Button>
          </div>

          <p className="mt-3 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            Cron command
          </p>
          <div className="mt-1.5 flex flex-col gap-2 sm:flex-row sm:items-start">
            <code
              data-ocid={`installation.cron_command.${index + 1}`}
              className="min-w-0 flex-1 select-all whitespace-normal break-words rounded-md bg-card px-2.5 py-1.5 font-mono text-xs text-foreground"
            >
              {reportToken ? reportCommand : "Loading cron command…"}
            </code>
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-ocid={`installation.copy_command_button.${index + 1}`}
              onClick={() => void handleCopyCommand()}
              aria-label={`Copy cron command for ${name}`}
              disabled={!reportToken}
              className="shrink-0 bg-card"
            >
              {commandCopied ? (
                <Check aria-hidden="true" />
              ) : (
                <Copy aria-hidden="true" />
              )}
              {commandCopied ? "Copied" : "Copy command"}
            </Button>
          </div>

          <p className="mt-2 text-xs text-muted-foreground">
            Paste this command into a cron job to report status every 5 minutes.
          </p>
        </div>
      ) : null}

      {note ? (
        <p className="mt-3 text-sm text-muted-foreground break-words">{note}</p>
      ) : null}

      {isOwner ? (
        <div className="mt-3 flex items-center justify-end gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            data-ocid={`installation.edit_button.${index + 1}`}
            onClick={() => onEdit(installation)}
            className="text-muted-foreground hover:text-foreground"
          >
            Edit
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            data-ocid={`installation.delete_button.${index + 1}`}
            onClick={() => onRemove(installation)}
            className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
          >
            Remove
          </Button>
        </div>
      ) : null}
    </li>
  );
}
