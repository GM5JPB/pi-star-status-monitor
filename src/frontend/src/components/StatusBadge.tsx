import { cn } from "@/lib/utils";

export function StatusBadge({ online }: { online: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
        online
          ? "bg-success/12 text-success"
          : "bg-destructive/12 text-destructive",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-1.5 rounded-full",
          online ? "bg-success animate-pulse-dot" : "bg-destructive",
        )}
      />
      {online ? "Online" : "Offline"}
    </span>
  );
}
