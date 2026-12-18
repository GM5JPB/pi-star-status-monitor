import type { InstallationView } from "@/backend";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useRemoveInstallation } from "@/hooks/useQueries";
import { toast } from "sonner";

type Props = {
  installation: InstallationView | null;
  onOpenChange: (open: boolean) => void;
};

export function RemoveInstallationDialog({
  installation,
  onOpenChange,
}: Props) {
  const removeMutation = useRemoveInstallation();

  function handleConfirm() {
    if (!installation) return;
    removeMutation.mutate(installation.id, {
      onSuccess: (removed) => {
        if (removed) toast.success("Installation removed.");
        else toast.error("Could not remove installation.");
      },
      onError: () => toast.error("Could not remove installation."),
    });
  }

  return (
    <AlertDialog open={installation !== null} onOpenChange={onOpenChange}>
      <AlertDialogContent
        data-ocid="remove.dialog"
        className="rounded-xl shadow-elevated"
      >
        <AlertDialogHeader>
          <AlertDialogTitle className="font-display text-xl tracking-tight">
            Remove installation?
          </AlertDialogTitle>
          <AlertDialogDescription>
            {installation
              ? `This will stop monitoring "${installation.name}". This action cannot be undone.`
              : ""}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel
            data-ocid="remove.cancel_button"
            disabled={removeMutation.isPending}
          >
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            data-ocid="remove.confirm_button"
            disabled={removeMutation.isPending}
            onClick={(event) => {
              event.preventDefault();
              handleConfirm();
            }}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {removeMutation.isPending ? "Removing…" : "Remove"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
