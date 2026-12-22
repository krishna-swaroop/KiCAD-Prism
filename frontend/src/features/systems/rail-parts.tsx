/** The rows and sections the selection rails are made of. */
import { useState, type ReactNode } from "react";
import { Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function Section({ title, children }: { title?: ReactNode; children: ReactNode }) {
  return (
    <section className="space-y-1.5 border-b px-3 py-3 last:border-b-0">
      {title ? <h3 className="text-xs font-medium text-muted-foreground">{title}</h3> : null}
      {children}
    </section>
  );
}

export function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-6 items-center justify-between gap-3 text-xs">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span className="min-w-0 truncate">{children}</span>
    </div>
  );
}

/** One line that selects something. */
export function Item({ children, detail, onClick }: { children: ReactNode; detail?: ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="-mx-1.5 flex w-[calc(100%+0.75rem)] items-center justify-between gap-2 rounded px-1.5 py-1 text-left text-xs hover:bg-accent">
      <span className="min-w-0 truncate">{children}</span>
      <span className="shrink-0 text-muted-foreground">{detail}</span>
    </button>
  );
}

/** A name that saves when it is left or Enter is pressed. */
export function Title({ name, canEdit, label, onRename }: { name: string; canEdit: boolean; label: string; onRename: (name: string) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const save = () => {
    const next = draft?.trim();
    if (next && next !== name) onRename(next);
    setDraft(null);
  };
  return (
    <Input aria-label={label} value={draft ?? name} disabled={!canEdit} maxLength={120} onChange={(event) => setDraft(event.target.value)} onBlur={save}
      className="-mx-2 h-8 border-transparent px-2 text-sm font-semibold hover:border-input disabled:opacity-100"
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
        if (event.key === "Escape") setDraft(null);
      }} />
  );
}

export function DeleteButton({ canEdit, onClick }: { canEdit: boolean; onClick: () => void }) {
  return canEdit ? <Section><Button variant="ghost" size="sm" className="text-destructive" onClick={onClick}><Trash2 /> Delete</Button></Section> : null;
}
