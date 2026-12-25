import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { HoldToConfirmButton } from "@/components/ui/hold-to-confirm-button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface HoldToDeleteDialogProps {
  title: string;
  /** Names what goes and what cannot be undone. */
  description: ReactNode;
  isDeleting: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
}

/** Confirms deleting a project or a folder. Mounted only while something is up for deletion. */
export function HoldToDeleteDialog({ title, description, isDeleting, onClose, onConfirm }: HoldToDeleteDialogProps) {
  // The ⌘Enter submit shortcut other dialogs use is deliberately absent here:
  // a single chord that permanently deletes a project is the accident this
  // dialog exists to prevent.
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isDeleting}>
            Cancel
          </Button>
          <HoldToConfirmButton
            onConfirm={() => void onConfirm()}
            disabled={isDeleting}
            holdingLabel="Hold to delete…"
          >
            {isDeleting ? "Deleting..." : "Hold to delete"}
          </HoldToConfirmButton>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
