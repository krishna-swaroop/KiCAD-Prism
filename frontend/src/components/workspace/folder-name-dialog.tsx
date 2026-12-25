import { useState, type KeyboardEvent } from "react";

import { isDialogSubmitShortcut } from "@/lib/dialog-shortcuts";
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

interface FolderNameDialogProps {
  title: string;
  description: string;
  initialName?: string;
  submitLabel: string;
  submittingLabel: string;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (name: string) => void | Promise<void>;
}

/** Create a folder, or rename one. */
export function FolderNameDialog({
  title,
  description,
  initialName = "",
  submitLabel,
  submittingLabel,
  isSubmitting,
  onClose,
  onSubmit,
}: FolderNameDialogProps) {
  // Mounted only while open (see workspace.tsx), so each open is a fresh
  // component and the initial value is already the reset.
  const [name, setName] = useState(initialName);

  const submit = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      return;
    }
    void onSubmit(trimmed);
  };

  const handleDialogKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!isDialogSubmitShortcut(event)) {
      return;
    }

    event.preventDefault();
    if (isSubmitting || !name.trim()) {
      return;
    }

    submit();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent onKeyDown={handleDialogKeyDown}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <Input
          value={name}
          onChange={(event) => setName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.metaKey && !event.ctrlKey) {
              event.preventDefault();
              submit();
            }
          }}
          placeholder="Folder name"
        />
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={isSubmitting || !name.trim()}>
            {isSubmitting ? submittingLabel : submitLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
