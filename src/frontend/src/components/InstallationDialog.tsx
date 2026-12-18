import type { InstallationView } from "@/backend";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useAddInstallation, useUpdateInstallation } from "@/hooks/useQueries";
import { useEffect, useState } from "react";
import { toast } from "sonner";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: InstallationView | null;
};

type Errors = { name?: string; address?: string };

// The backend still accepts a status endpoint; devices now push reports, so the
// form no longer asks for it and always sends this legacy default.
const DEFAULT_STATUS_ENDPOINT = "/api/status";

function validate(name: string, address: string): Errors {
  const errors: Errors = {};
  if (!name.trim()) errors.name = "Name is required.";
  const trimmed = address.trim();
  if (!trimmed) {
    errors.address = "HTTP address is required.";
  } else if (!/^https?:\/\//i.test(trimmed)) {
    errors.address = "Enter a valid HTTP address.";
  }
  return errors;
}

export function InstallationDialog({ open, onOpenChange, editing }: Props) {
  const isEdit = editing !== null;
  const addMutation = useAddInstallation();
  const updateMutation = useUpdateInstallation();
  const pending = addMutation.isPending || updateMutation.isPending;

  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<Errors>({});

  // Initialize the draft once per open (prefill when editing).
  useEffect(() => {
    if (!open) return;
    setName(editing?.name ?? "");
    setAddress(editing?.address ?? "");
    setNote(editing?.note ?? "");
    setErrors({});
  }, [open, editing]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = validate(name, address);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const payload = {
      name: name.trim(),
      address: address.trim(),
      statusEndpoint: editing?.statusEndpoint || DEFAULT_STATUS_ENDPOINT,
      note: note.trim(),
    };

    if (isEdit && editing) {
      updateMutation.mutate(
        { id: editing.id, ...payload },
        {
          onSuccess: (result) => {
            if (result) {
              toast.success("Installation updated.");
              onOpenChange(false);
            } else {
              toast.error("Could not update installation.");
            }
          },
          onError: () => toast.error("Could not update installation."),
        },
      );
    } else {
      addMutation.mutate(payload, {
        onSuccess: () => {
          toast.success("Installation added.");
          onOpenChange(false);
        },
        onError: () => toast.error("Could not add installation."),
      });
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-ocid="installation.dialog"
        className="rounded-xl shadow-elevated"
      >
        <DialogHeader>
          <DialogTitle className="font-display text-xl tracking-tight">
            {isEdit ? "Edit installation" : "Add installation"}
          </DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Update this installation's details."
              : "Track a Pi-Star device by its HTTP address."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="grid gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="installation-name">Name</Label>
            <Input
              id="installation-name"
              data-ocid="installation.name_input"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Kitchen Pi-Star"
              aria-invalid={!!errors.name}
              aria-describedby={
                errors.name ? "installation-name-error" : undefined
              }
              autoComplete="off"
            />
            {errors.name ? (
              <p
                id="installation-name-error"
                data-ocid="installation.name_error"
                className="text-xs text-destructive"
              >
                {errors.name}
              </p>
            ) : null}
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="installation-address">HTTP address</Label>
            <Input
              id="installation-address"
              data-ocid="installation.address_input"
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              placeholder="https://pistar.local"
              inputMode="url"
              aria-invalid={!!errors.address}
              aria-describedby={
                errors.address ? "installation-address-error" : undefined
              }
              autoComplete="off"
              className="font-mono"
            />
            {errors.address ? (
              <p
                id="installation-address-error"
                data-ocid="installation.address_error"
                className="text-xs text-destructive"
              >
                {errors.address}
              </p>
            ) : null}
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="installation-note">Note (optional)</Label>
            <Textarea
              id="installation-note"
              data-ocid="installation.note_input"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Where it lives, what it covers…"
              rows={2}
            />
          </div>

          <p className="text-xs text-muted-foreground">
            After saving, copy the installation's report URL and point your
            Pi-Star device at it.
          </p>

          <DialogFooter className="mt-2">
            <Button
              type="button"
              variant="outline"
              data-ocid="installation.cancel_button"
              onClick={() => onOpenChange(false)}
              disabled={pending}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              data-ocid="installation.save_button"
              disabled={pending}
            >
              {pending ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
