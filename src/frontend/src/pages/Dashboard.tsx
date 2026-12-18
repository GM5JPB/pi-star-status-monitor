import type { InstallationView } from "@/backend";
import { InstallationCard } from "@/components/InstallationCard";
import { InstallationDialog } from "@/components/InstallationDialog";
import { SignInButton } from "@/components/InternetIdentity";
import { RemoveInstallationDialog } from "@/components/RemoveInstallationDialog";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  useInstallations,
  useIsCallerOwner,
  useStaleThreshold,
} from "@/hooks/useQueries";
import { formatThresholdMinutes } from "@/lib/time";
import { Info, Plus, RadioTower } from "lucide-react";
import { useMemo, useState } from "react";

const SKELETON_IDS = Array.from({ length: 3 }, (_, i) => `skeleton-${i}`);

export default function Dashboard() {
  const installationsQuery = useInstallations();
  const staleThresholdQuery = useStaleThreshold();
  const ownerQuery = useIsCallerOwner();
  const isOwner = ownerQuery.data === true;

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<InstallationView | null>(null);
  const [removing, setRemoving] = useState<InstallationView | null>(null);

  const installations = installationsQuery.data ?? [];
  const onlineCount = useMemo(
    () => installations.filter((item) => item.online).length,
    [installations],
  );

  const isLoading =
    installationsQuery.data === undefined &&
    (installationsQuery.isLoading || installationsQuery.isFetching);

  const thresholdMinutes =
    staleThresholdQuery.data && staleThresholdQuery.data > 0n
      ? formatThresholdMinutes(staleThresholdQuery.data)
      : "5 minutes";

  function openAdd() {
    setEditing(null);
    setDialogOpen(true);
  }

  function openEdit(installation: InstallationView) {
    setEditing(installation);
    setDialogOpen(true);
  }

  const summary = `${installations.length} ${
    installations.length === 1 ? "installation" : "installations"
  } · ${onlineCount} online`;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-30 border-b border-border bg-card shadow-subtle">
        <div className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-5 sm:px-6 sm:py-6 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0">
            <h1 className="flex items-center gap-2 font-display text-3xl font-bold tracking-tight md:text-4xl">
              <RadioTower
                aria-hidden="true"
                className="size-7 text-primary md:size-8"
              />
              Pi-Star Status
            </h1>
            <p className="mt-1 text-sm text-muted-foreground sm:text-base">
              Push-reported status for your Pi-Star installations
            </p>
            <p
              data-ocid="dashboard.summary"
              aria-live="polite"
              className="mt-2 flex items-center gap-2 font-mono text-xs text-muted-foreground"
            >
              {isLoading ? "Loading installations…" : summary}
              {!isLoading && onlineCount > 0 ? (
                <span
                  aria-hidden="true"
                  className="size-1.5 rounded-full bg-success animate-pulse-dot"
                />
              ) : null}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <SignInButton className="inline-flex h-9 items-center justify-center gap-2 whitespace-nowrap rounded-md border border-input bg-background px-4 text-sm font-medium shadow-xs transition-all hover:bg-accent hover:text-accent-foreground focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50" />
            {isOwner ? (
              <Button
                type="button"
                data-ocid="dashboard.add_button"
                onClick={openAdd}
              >
                <Plus aria-hidden="true" />
                Add installation
              </Button>
            ) : null}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6 sm:px-6">
        {isLoading ? (
          <ul data-ocid="dashboard.loading_state" className="grid gap-3">
            {SKELETON_IDS.map((id) => (
              <li key={id}>
                <Skeleton className="h-40 w-full rounded-xl" />
              </li>
            ))}
          </ul>
        ) : installationsQuery.isError ? (
          <div
            data-ocid="dashboard.error_state"
            className="rounded-xl border border-border bg-card p-8 text-center shadow-subtle"
          >
            <h2 className="font-display text-lg font-semibold">
              Couldn't load installations
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Something went wrong reaching the status service.
            </p>
            <Button
              type="button"
              variant="outline"
              className="mt-4"
              data-ocid="dashboard.retry_button"
              onClick={() => void installationsQuery.refetch()}
            >
              Try again
            </Button>
          </div>
        ) : installations.length === 0 && !installationsQuery.isFetching ? (
          <div
            data-ocid="dashboard.empty_state"
            className="rounded-xl border border-dashed border-border bg-card p-10 text-center shadow-subtle"
          >
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-muted">
              <RadioTower
                aria-hidden="true"
                className="size-6 text-muted-foreground"
              />
            </div>
            <h2 className="mt-4 font-display text-lg font-semibold">
              No installations yet
            </h2>
            <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">
              Add your first Pi-Star installation to get its report URL and
              start receiving status.
            </p>
            {isOwner ? (
              <Button
                type="button"
                className="mt-5"
                data-ocid="dashboard.empty_add_button"
                onClick={openAdd}
              >
                <Plus aria-hidden="true" />
                Add installation
              </Button>
            ) : null}
          </div>
        ) : (
          <ul data-ocid="dashboard.list" className="grid gap-3">
            {installations.map((installation, index) => (
              <InstallationCard
                key={installation.id.toString()}
                installation={installation}
                index={index}
                isOwner={isOwner}
                onEdit={openEdit}
                onRemove={setRemoving}
              />
            ))}
          </ul>
        )}
      </main>

      <footer className="border-t border-border bg-muted/40">
        <div className="mx-auto flex max-w-3xl items-center gap-2 px-4 py-4 text-xs text-muted-foreground sm:px-6">
          <Info aria-hidden="true" className="size-3.5 shrink-0" />
          <span>
            Devices report to their own URL. An installation with no report for{" "}
            {thresholdMinutes} shows Offline.
          </span>
        </div>
      </footer>

      {isOwner ? (
        <>
          <InstallationDialog
            open={dialogOpen}
            onOpenChange={setDialogOpen}
            editing={editing}
          />
          <RemoveInstallationDialog
            installation={removing}
            onOpenChange={(open) => {
              if (!open) setRemoving(null);
            }}
          />
        </>
      ) : null}
    </div>
  );
}
