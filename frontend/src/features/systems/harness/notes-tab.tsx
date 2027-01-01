import { useId, useState, type ReactNode } from "react";
import { ChevronDown, Image, Loader2, MoreHorizontal, NotebookPen, Plus, X } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { FileInput } from "@/components/ui/file-input";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import { cn } from "@/lib/utils";

import { addPicture, pictureUrl, type HarnessNote, type HarnessPicture, type Op, type ViewHarness } from "../api";
import type { Option } from "./destinations";
import { NODE_NAMES, designator, endTitle } from "./model";
import { PickList } from "./pick-list";

const MOST_NOTE = 2000;
const MOST_CAPTION = 120;

/** Which one is being written: its place in the list, or the end of it for a new one. */
type Editing = { list: "notes" | "pictures"; at: number } | null;

const put = <T,>(list: readonly T[], at: number, item: T): T[] => [...list.slice(0, at), item, ...list.slice(at + 1)];

/** What the workshop has to know, as it is printed with the drawing. */
export function NotesTab({ systemId, harness, canEdit, onApply, onSelect }: {
  systemId: string; harness: ViewHarness; canEdit: boolean; onApply: (ops: Op[]) => void; onSelect: (ids: string[]) => void;
}) {
  const { notes = [], pictures = [] } = harness;
  const [editing, setEditing] = useState<Editing>(null);
  const save = (patch: { notes?: HarnessNote[]; pictures?: HarnessPicture[] }) => onApply([{ op: "set-harness", id: harness.id, ...patch }]);
  const here = itemsOf(harness);
  const menu = <T,>(list: T[], at: number, name: string, edit: () => void, onSave: (list: T[]) => void) => {
    const swap = (to: number) => { const next = [...list]; [next[at], next[to]] = [next[to], next[at]]; onSave(next); };
    return !canEdit ? null : (
      <DropdownMenu>
        <DropdownMenuTrigger asChild><Button size="icon-sm" variant="ghost" className="shrink-0 text-muted-foreground" title={`${name} actions`} aria-label={`${name} actions`}><MoreHorizontal /></Button></DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={edit}>Edit</DropdownMenuItem>
          <DropdownMenuItem disabled={at === 0} onSelect={() => swap(at - 1)}>Move up</DropdownMenuItem>
          <DropdownMenuItem disabled={at === list.length - 1} onSelect={() => swap(at + 1)}>Move down</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => onSave(list.filter((_, i) => i !== at))}>Delete</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  };
  const about = (at: string[] | undefined) => (at ?? []).flatMap((id) => (!here.has(id) ? [] :
    <Button key={id} size="xs" variant="outline" className="h-5 px-1.5 font-mono" title={here.get(id)!.label} onClick={() => onSelect([id])}>{designator(id)}</Button>
  ));
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <Heading name="Notes" count={notes.length}>{canEdit ? <Button size="sm" variant="outline" onClick={() => setEditing({ list: "notes", at: notes.length })}><Plus /> Add note</Button> : null}</Heading>
      {notes.length ? (
        <ol aria-label="Notes">
          {notes.map((note, at) => (
            <li key={`${at} ${note.text}`} className="flex items-start gap-3 [&>button:last-child]:mt-0.5 border-b px-4 py-1.5 text-sm">
              <span className="mt-1 flex size-6 shrink-0 items-center justify-center rounded-full border border-foreground/60 text-xs font-semibold tabular-nums">{at + 1}</span>
              <NoteText text={note.text} />
              <span className="flex max-w-[40%] flex-wrap justify-end gap-1 py-1.5">{about(note.at)}</span>
              {menu(notes, at, `Note ${at + 1}`, () => setEditing({ list: "notes", at }), (next) => save({ notes: next }))}
            </li>
          ))}
        </ol>
      ) : <Empty icon={<NotebookPen className="size-6" aria-hidden />} text="No notes yet" />}
      <Heading name="Pictures" count={pictures.length}>{canEdit ? <Button size="sm" variant="outline" onClick={() => setEditing({ list: "pictures", at: pictures.length })}><Plus /> Add picture</Button> : null}</Heading>
      {pictures.length ? (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))] gap-4 p-4" aria-label="Pictures">
          {pictures.map((picture, at) => (
            <li key={`${at} ${picture.file}`} className="overflow-hidden rounded-md border bg-card">
              <a href={pictureUrl(systemId, picture.file)} target="_blank" rel="noreferrer" title="Open at full size">
                <img src={pictureUrl(systemId, picture.file)} alt={picture.caption ?? `Picture ${at + 1}`} loading="lazy" className="aspect-[3/2] w-full bg-muted object-contain" />
              </a>
              <div className="flex items-center gap-2 border-t py-1.5 pl-3 pr-1.5 text-sm">
                <span className="min-w-0 flex-1 truncate" title={picture.caption}>{picture.caption}</span>
                {about(picture.at)}
                {menu(pictures, at, `Picture ${at + 1}`, () => setEditing({ list: "pictures", at }), (next) => save({ pictures: next }))}
              </div>
            </li>
          ))}
        </ul>
      ) : <Empty icon={<Image className="size-6" aria-hidden />} text="No pictures yet" />}
      {editing?.list === "notes" ? <NoteDialog harness={harness} note={notes[editing.at]} onClose={() => setEditing(null)} onSave={(note) => save({ notes: put(notes, editing.at, note) })} /> : null}
      {editing?.list === "pictures" ? <PictureDialog systemId={systemId} harness={harness} picture={pictures[editing.at]} onClose={() => setEditing(null)} onSave={(picture) => save({ pictures: put(pictures, editing.at, picture) })} /> : null}
    </div>
  );
}

/** One line of a note, and all of it once clicked. */
function NoteText({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}
      className={cn("min-w-0 flex-1 rounded-md py-1.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring", open ? "whitespace-pre-line break-words" : "truncate")}>{text}</button>
  );
}

const Heading = ({ name, count, children }: { name: string; count: number; children: ReactNode }) => (
  <div className="sticky top-0 z-sticky flex h-11 items-center justify-between border-b bg-card px-4">
    <h3 className="text-sm font-semibold">{name}{count ? <span className="ml-2 font-normal tabular-nums text-muted-foreground">{count}</span> : null}</h3>
    {children}
  </div>
);
const Empty = ({ icon, text }: { icon: ReactNode; text: string }) => <div className="flex flex-col items-center gap-2 border-b p-8 text-sm text-muted-foreground">{icon}{text}</div>;

/** What a note can be about: everything the layout draws, which is where its number goes. */
function itemsOf(h: ViewHarness): Map<string, Option> {
  const option = (group: string, id: string, label: string): [string, Option] => [id, { value: id, code: designator(id), label, group }];
  return new Map([
    ...h.ends.map((e) => option("Connectors", e.id, endTitle(e))),
    ...h.bundles.map((b) => option("Bundles", b.id, b.label ?? "")),
    ...h.nodes.map((n) => option("Branches and parts", n.id, n.label ?? NODE_NAMES[n.kind])),
  ]);
}

function AboutField({ harness, value, onChange }: { harness: ViewHarness; value: string[]; onChange: (ids: string[]) => void }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const here = itemsOf(harness);
  const chosen = new Set(value);
  const options = [...here.values()].filter((o) => !chosen.has(o.value));
  const add = <Button type="button" size="sm" variant="outline" disabled={!options.length} onClick={() => setOpen(true)}>Add <ChevronDown /></Button>;
  return (
    <div className="space-y-1.5" role="group" aria-labelledby={id}>
      <Label id={id} asChild><span className="block">Applies to</span></Label>
      <div className="flex flex-wrap items-center gap-1.5">
        {value.flatMap((id) => (!here.has(id) ? [] :
          <span key={id} className="inline-flex h-8 items-center gap-1.5 rounded-md border pl-2.5 text-xs">
            <span className="font-mono">{designator(id)}</span><span className="max-w-40 truncate text-muted-foreground">{here.get(id)!.label}</span>
            <Button type="button" size="icon-xs" variant="ghost" className="mr-1" title={`Remove ${designator(id)}`} aria-label={`Remove ${designator(id)}`} onClick={() => onChange(value.filter((x) => x !== id))}><X /></Button>
          </span>
        ))}
        {open ? <PickList modal label="Applies to" options={options} onClose={() => setOpen(false)} onPick={(id) => { setOpen(false); onChange([...value, id]); }}>{add}</PickList> : add}
      </div>
    </div>
  );
}

function NoteDialog({ harness, note, onClose, onSave }: { harness: ViewHarness; note?: HarnessNote; onClose: () => void; onSave: (note: HarnessNote) => void }) {
  const id = useId();
  const [text, setText] = useState(note?.text ?? "");
  const [at, setAt] = useState(note?.at ?? []);
  const words = text.trim();
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-h-[100dvh] overflow-y-auto outline-none" aria-describedby={undefined}>
        <DialogHeader className="text-left"><DialogTitle>{note ? "Edit note" : "New note"}</DialogTitle></DialogHeader>
        <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); onSave({ text: words, ...(at.length ? { at } : {}) }); onClose(); }}>
          <div className="space-y-1.5">
            <Label htmlFor={id}>Note</Label>
            <Textarea id={id} autoFocus rows={3} maxLength={MOST_NOTE} value={text} onChange={(event) => setText(event.target.value)} />
          </div>
          <AboutField harness={harness} value={at} onChange={setAt} />
          <DialogFooter className="flex-row justify-end space-x-2"><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" disabled={!words}>{note ? "Save" : "Add note"}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function PictureDialog({ systemId, harness, picture, onClose, onSave }: { systemId: string; harness: ViewHarness; picture?: HarnessPicture; onClose: () => void; onSave: (picture: HarnessPicture) => void }) {
  const id = useId();
  const [file, setFile] = useState(picture?.file);
  const [chosen, setChosen] = useState<File | null>(null);
  const [caption, setCaption] = useState(picture?.caption ?? "");
  const [at, setAt] = useState(picture?.at ?? []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const choose = async (next: File | null) => {
    setChosen(next);
    setError(null);
    if (!next) { setFile(picture?.file); return; }
    setBusy(true);
    try { setFile((await addPicture(systemId, next)).file); } catch (problem) { setChosen(null); setFile(picture?.file); setError((problem as Error).message); } finally { setBusy(false); }
  };
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-h-[100dvh] overflow-y-auto outline-none" aria-describedby={undefined}>
        <DialogHeader className="text-left"><DialogTitle>{picture ? "Edit picture" : "New picture"}</DialogTitle></DialogHeader>
        <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); onSave({ file: file!, ...(caption.trim() ? { caption: caption.trim() } : {}), ...(at.length ? { at } : {}) }); onClose(); }}>
          {busy ? <div className="flex h-32 items-center justify-center rounded-md border bg-muted text-muted-foreground"><Loader2 className="size-6 animate-spin" role="status" aria-label="Uploading" /></div>
            : file ? <img src={pictureUrl(systemId, file)} alt="" className="max-h-64 w-full rounded-md border bg-muted object-contain" /> : null}
          <div className="space-y-1.5">
            <Label htmlFor={`${id}-file`}>{picture ? "Replace with" : "Picture"}</Label>
            <FileInput id={`${id}-file`} className="overflow-hidden rounded-md" accept="image/png,image/jpeg,image/webp" placeholder="PNG, JPEG or WebP" value={chosen} disabled={busy} onValueChange={(next) => void choose(next)} />
          </div>
          {error ? <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert> : null}
          <div className="space-y-1.5">
            <Label htmlFor={`${id}-caption`}>Caption</Label>
            <Input id={`${id}-caption`} maxLength={MOST_CAPTION} value={caption} onChange={(event) => setCaption(event.target.value)} />
          </div>
          <AboutField harness={harness} value={at} onChange={setAt} />
          <DialogFooter className="flex-row justify-end space-x-2"><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" disabled={!file || busy}>{picture ? "Save" : "Add picture"}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
