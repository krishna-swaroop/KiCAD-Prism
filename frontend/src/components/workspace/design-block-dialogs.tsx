import { useState } from "react";
import { Archive, CircleAlert, FileCheck2, Loader2, PackageCheck, Plus, Save, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FileInput } from "@/components/ui/file-input";
import { HoldToConfirmButton } from "@/components/ui/hold-to-confirm-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { WORKFLOW_LABEL } from "@/lib/catalog-badges";
import type { User } from "@/types/auth";
import type { WorkflowStage } from "@/types/catalog";
import type { DesignBlock } from "@/types/design-blocks";
import { replaceDesignBlockFiles, transitionDesignBlock, updateDesignBlockMetadata } from "./design-blocks-client";

interface FieldRow {
  key: number;
  name: string;
  value: string;
}

let fieldKeys = 0;
const nextFieldKey = () => ++fieldKeys;

const errorText = (reason: unknown) => (reason instanceof Error ? reason.message : String(reason));

/** Move the block's current revision to `target`, recording the note as review evidence. */
export function DesignBlockTransitionDialog({
  block,
  target,
  user,
  onClose,
  onChanged,
}: {
  block: DesignBlock;
  target: WorkflowStage | null;
  user: User | null;
  onClose: () => void;
  onChanged: (block: DesignBlock) => void;
}) {
  const [note, setNote] = useState("");
  const [override, setOverride] = useState("");
  const [busy, setBusy] = useState(false);
  const revision = block.current_revision;
  const noteRequired = revision.workflow_stage === "qa_review" && target === "in_progress";
  const selfApproval = target === "done" && Boolean(user?.email) && revision.created_by.toLowerCase() === user?.email.toLowerCase();

  const close = () => {
    setNote("");
    setOverride("");
    onClose();
  };

  const submit = async () => {
    if (!target) return;
    setBusy(true);
    try {
      const updated = await transitionDesignBlock(block.id, revision.id, {
        workflow_stage: target,
        review_note: note.trim(),
        self_approval_override_reason: override.trim(),
        expected_manifest_hash: revision.manifest_hash,
      });
      toast.success(`${block.name} moved to ${WORKFLOW_LABEL[target]}.`);
      onChanged(updated);
      close();
    } catch (reason) {
      toast.error(errorText(reason));
    } finally {
      setBusy(false);
    }
  };

  const blocked = busy || (noteRequired && !note.trim()) || (selfApproval && !override.trim());
  return (
    <Dialog open={Boolean(target)} onOpenChange={(open) => { if (!open && !busy) close(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{target ? `Move v${revision.version} to ${WORKFLOW_LABEL[target]}` : "Workflow decision"}</DialogTitle>
          <DialogDescription>Recorded as review evidence for this exact revision and in the audit trail.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="design-block-review-note">Review note {noteRequired ? "(required)" : "(recommended)"}</Label>
            <Textarea id="design-block-review-note" rows={4} value={note} onChange={(event) => setNote(event.target.value)}
              placeholder={noteRequired ? "Describe the changes required before approval…" : "Summarize the evidence and decision…"} />
          </div>
          {selfApproval ? (
            <div className="space-y-2 border border-destructive bg-destructive/10 p-3">
              <p className="flex items-start gap-2 text-xs"><CircleAlert className="mt-0.5 h-4 w-4 text-destructive" />You created this revision. Only an administrator may approve it, with a reason.</p>
              <Label htmlFor="design-block-override">Override justification (required)</Label>
              <Textarea id="design-block-override" rows={3} value={override} onChange={(event) => setOverride(event.target.value)}
                placeholder="Why could an independent reviewer not approve this revision?" />
            </div>
          ) : null}
        </div>
        <DialogFooter>
          <Button variant="outline" disabled={busy} onClick={close}>Cancel</Button>
          {target === "archived" ? (
            <HoldToConfirmButton disabled={blocked} onConfirm={() => void submit()} holdingLabel="Hold to archive…">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Archive className="h-4 w-4" />} Hold to archive
            </HoldToConfirmButton>
          ) : (
            <Button disabled={blocked} onClick={() => void submit()}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : target === "done" || target === "released" ? <PackageCheck className="h-4 w-4" /> : <FileCheck2 className="h-4 w-4" />}
              Confirm decision
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Edit the metadata KiCad shows for the block: description, keywords and fields. */
export function DesignBlockMetadataDialog({
  block,
  open,
  onClose,
  onChanged,
}: {
  block: DesignBlock;
  open: boolean;
  onClose: () => void;
  onChanged: (block: DesignBlock) => void;
}) {
  const revision = block.current_revision;
  const [description, setDescription] = useState(revision.description);
  const [keywords, setKeywords] = useState(revision.keywords);
  const [fields, setFields] = useState<FieldRow[]>(() => Object.entries(revision.fields).map(([name, value]) => ({ key: nextFieldKey(), name, value })));
  const [busy, setBusy] = useState(false);
  const names = fields.map((field) => field.name.trim());
  const invalid = names.some((name) => !name) || new Set(names).size !== names.length;

  const save = async () => {
    setBusy(true);
    try {
      const updated = await updateDesignBlockMetadata(block.id, revision.id, {
        description,
        keywords,
        fields: Object.fromEntries(fields.map((field) => [field.name.trim(), field.value])),
      });
      toast.success(`Saved v${updated.current_revision.version} of ${block.name}.`);
      onChanged(updated);
      onClose();
    } catch (reason) {
      toast.error(errorText(reason));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next && !busy) onClose(); }}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Edit {block.name}</DialogTitle>
          <DialogDescription>Saving makes a new revision. An approval of the current revision does not carry over.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="design-block-description">Description</Label>
            <Textarea id="design-block-description" rows={3} value={description} onChange={(event) => setDescription(event.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="design-block-keywords">Keywords</Label>
            <Input id="design-block-keywords" value={keywords} onChange={(event) => setKeywords(event.target.value)} />
          </div>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Fields</legend>
            {fields.map((field, index) => (
              <div key={field.key} className="flex gap-2">
                <Input aria-label={`Field ${index + 1} name`} value={field.name} placeholder="Name"
                  onChange={(event) => setFields(fields.map((row) => (row.key === field.key ? { ...row, name: event.target.value } : row)))} />
                <Input aria-label={`Field ${index + 1} value`} value={field.value} placeholder="Value"
                  onChange={(event) => setFields(fields.map((row) => (row.key === field.key ? { ...row, value: event.target.value } : row)))} />
                <Button size="icon-sm" variant="ghost" aria-label={`Remove field ${index + 1}`} onClick={() => setFields(fields.filter((row) => row.key !== field.key))}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
            <Button size="sm" variant="outline" onClick={() => setFields([...fields, { key: nextFieldKey(), name: "", value: "" }])}><Plus className="h-3.5 w-3.5" /> Add field</Button>
            {invalid ? <p className="text-xs text-destructive">Every field needs a name, and names must differ.</p> : null}
          </fieldset>
        </div>
        <DialogFooter>
          <Button variant="outline" disabled={busy} onClick={onClose}>Cancel</Button>
          <Button disabled={busy || invalid} onClick={() => void save()}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Replace the block's KiCad files with ones exported from KiCad again. */
export function DesignBlockFilesDialog({
  block,
  open,
  onClose,
  onChanged,
}: {
  block: DesignBlock;
  open: boolean;
  onClose: () => void;
  onChanged: (block: DesignBlock) => void;
}) {
  const [schematic, setSchematic] = useState<File | null>(null);
  const [board, setBoard] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    if (!schematic) return;
    setBusy(true);
    try {
      const updated = await replaceDesignBlockFiles(block.id, block.current_revision.id, schematic, board);
      toast.success(`Saved v${updated.current_revision.version} of ${block.name}.`);
      setSchematic(null);
      setBoard(null);
      onChanged(updated);
      onClose();
    } catch (reason) {
      toast.error(errorText(reason));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!next && !busy) onClose(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Replace files of {block.name}</DialogTitle>
          <DialogDescription>
            The block's <code>.kicad_sch</code> and, for a layout block, its <code>.kicad_pcb</code>. Without a board the block becomes schematic-only.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="design-block-schematic">Schematic</Label>
            <FileInput id="design-block-schematic" accept=".kicad_sch" value={schematic} onValueChange={setSchematic} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="design-block-board">Board (optional)</Label>
            <FileInput id="design-block-board" accept=".kicad_pcb" value={board} onValueChange={setBoard} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" disabled={busy} onClick={onClose}>Cancel</Button>
          <Button disabled={busy || !schematic} onClick={() => void save()}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} Upload</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
