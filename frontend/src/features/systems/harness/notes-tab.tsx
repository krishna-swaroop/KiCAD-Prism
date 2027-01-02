import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { ChevronDown, ChevronRight, Image, ImageOff, Loader2, MoreHorizontal, NotebookPen, Plus, X } from "lucide-react";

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

/** What is being written: the one it was when its dialog opened, or nothing yet. */
type Editing = { list: "notes"; was?: HarnessNote; index?: number } | { list: "pictures"; was?: HarnessPicture; index?: number } | null;

/** `list` with `item` where `was` is now, or at its end; null when someone else has changed or deleted that one. */
function put<T>(list: readonly T[], was: T | undefined, item: T, index?: number): T[] | null {
  if (!was) return [...list, item];
  const serial = JSON.stringify(was);
  const at = index !== undefined && index < list.length && JSON.stringify(list[index]) === serial
    ? index
    : list.findIndex((x) => JSON.stringify(x) === serial);
  return at < 0 ? null : [...list.slice(0, at), item, ...list.slice(at + 1)];
}
/** What scrolls in a dialog taller than the window, with room for its focus rings. */
const MIDDLE = "-mx-1 min-h-0 flex-1 space-y-4 overflow-y-auto px-1 py-0.5";
const GONE = "Someone else changed this while it was open";

/** What the workshop has to know, as it is printed with the drawing. */
export function NotesTab({ systemId, harness, canEdit, onApply, onShow }: {
  systemId: string; harness: ViewHarness; canEdit: boolean; onApply: (ops: Op[]) => void; /** Opens the drawing these are on. */ onShow: (ids: string[]) => void;
}) {
  const { notes = [], pictures = [] } = harness;
  const [editing, setEditing] = useState<Editing>(null);
  /** The picture shown as large as the window allows. */
  const [large, setLarge] = useState<number | null>(null);
  const seen = large === null ? undefined : pictures[large];
  const save = (patch: { notes?: HarnessNote[]; pictures?: HarnessPicture[] }) => onApply([{ op: "set-harness", id: harness.id, ...patch }]);
  const here = itemsOf(harness);
  const menu = <T,>([back, on]: [string, string], list: T[], at: number, name: string, edit: () => void, onSave: (list: T[]) => void) => {
    const swap = (to: number) => { const next = [...list]; [next[at], next[to]] = [next[to], next[at]]; onSave(next); };
    return !canEdit ? null : (
      <DropdownMenu>
        <DropdownMenuTrigger asChild><Button size="icon-sm" variant="ghost" className="shrink-0 text-muted-foreground" title={`${name} actions`} aria-label={`${name} actions`}><MoreHorizontal /></Button></DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={edit}>Edit</DropdownMenuItem>
          <DropdownMenuItem disabled={at === 0} onSelect={() => swap(at - 1)}>{back}</DropdownMenuItem>
          <DropdownMenuItem disabled={at === list.length - 1} onSelect={() => swap(at + 1)}>{on}</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => onSave(list.filter((_, i) => i !== at))}>Delete</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  };
  const about = (at: string[] | undefined) => (at ?? []).flatMap((id) => (!here.has(id) ? [] :
    <Button key={id} size="xs" variant="outline" className="font-mono" title={here.get(id)!.label} onClick={() => onShow([id])}>{designator(id)}</Button>
  ));
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <Heading name="Notes" count={notes.length}>{canEdit ? <Button size="sm" variant="outline" onClick={() => setEditing({ list: "notes" })}><Plus /> Add note</Button> : null}</Heading>
      {notes.length ? (
        <ol aria-label="Notes">
          {notes.map((note, at) => (
            <li key={`${at} ${note.text}`} className="flex items-start gap-3 [&>button:last-child]:mt-0.5 border-b px-4 py-1.5 text-sm">
              <span className="mt-1 flex size-6 shrink-0 items-center justify-center rounded-full border border-foreground/60 text-xs font-semibold tabular-nums">{at + 1}</span>
              <NoteText text={note.text} />
              <span className="flex max-w-[40%] flex-wrap justify-end gap-1 py-1">{about(note.at)}</span>
              {menu(["Move up", "Move down"], notes, at, `Note ${at + 1}`, () => setEditing({ list: "notes", was: note, index: at }), (next) => save({ notes: next }))}
            </li>
          ))}
        </ol>
      ) : <Empty icon={<NotebookPen className="size-6" aria-hidden />} text="No notes yet" />}
      <Heading name="Pictures" count={pictures.length}>{canEdit ? <Button size="sm" variant="outline" onClick={() => setEditing({ list: "pictures" })}><Plus /> Add picture</Button> : null}</Heading>
      {pictures.length ? (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))] gap-4 p-4" aria-label="Pictures">
          {pictures.map((picture, at) => (
            <li key={`${at} ${picture.file}`} className="overflow-hidden rounded-md border bg-card">
              <button type="button" className="block w-full outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring" title="View larger" onClick={() => setLarge(at)}>
                <Shown src={pictureUrl(systemId, picture.file)} alt={picture.caption ?? `Picture ${at + 1}`} className="aspect-[3/2] w-full bg-muted object-contain" />
              </button>
              <div className="flex items-center gap-2 border-t py-1.5 pl-3 pr-1.5 text-sm">
                <span className="min-w-0 flex-1 truncate" title={picture.caption}>{picture.caption}</span>
                {about(picture.at)}
                {menu(["Move earlier", "Move later"], pictures, at, `Picture ${at + 1}`, () => setEditing({ list: "pictures", was: picture, index: at }), (next) => save({ pictures: next }))}
              </div>
            </li>
          ))}
        </ul>
      ) : <Empty icon={<Image className="size-6" aria-hidden />} text="No pictures yet" />}
      {seen ? (
        <Dialog open onOpenChange={() => setLarge(null)}>
          <DialogContent className="outline-none sm:w-auto sm:max-w-[min(95vw,72rem)]" aria-describedby={undefined}>
            <DialogHeader className="pr-8 text-left"><DialogTitle>{seen.caption ?? `Picture ${large! + 1}`}</DialogTitle></DialogHeader>
            <img src={pictureUrl(systemId, seen.file)} alt="" className="mx-auto max-h-[75dvh] min-w-0 rounded-md" />
          </DialogContent>
        </Dialog>
      ) : null}
      {editing?.list === "notes" ? <NoteDialog harness={harness} note={editing.was} onClose={() => setEditing(null)} onSave={(note) => { const next = put(notes, editing.was, note, editing.index); if (next) save({ notes: next }); return !!next; }} /> : null}
      {editing?.list === "pictures" ? <PictureDialog systemId={systemId} harness={harness} picture={editing.was} onClose={() => setEditing(null)} onSave={(picture) => { const next = put(pictures, editing.was, picture, editing.index); if (next) save({ pictures: next }); return !!next; }} /> : null}
    </div>
  );
}

/** A picture, or that it cannot be had. */
function Shown({ src, alt, className }: { src: string; alt: string; className: string }) {
  const [state, setState] = useState<"loading" | "shown" | "lost">("loading");
  return state === "lost" ? <span className={cn(className, "flex items-center justify-center gap-2 text-sm text-muted-foreground")}><ImageOff className="size-5" aria-hidden />Picture missing</span>
    : <img src={src} alt={alt} loading="lazy" className={cn(className, state === "loading" && "animate-pulse")} onLoad={() => setState("shown")} onError={() => setState("lost")} />;
}

/** One line of a note, and all of it once clicked where there is more. */
function NoteText({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const [cut, setCut] = useState(false);
  const line = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const at = line.current;
    if (!at || open) return;
    const look = () => setCut(at.scrollWidth > at.clientWidth);
    look();
    const watch = new ResizeObserver(look);
    watch.observe(at);
    return () => watch.disconnect();
    // With `cut` the line is another element.
  }, [text, open, cut]);
  const Chevron = open ? ChevronDown : ChevronRight;
  const shown = <span ref={line} className={cn("min-w-0", open ? "whitespace-pre-line break-words" : "truncate")}>{text}</span>;
  return !open && !cut && !text.includes("\n") ? <p className="flex min-w-0 flex-1 py-1.5">{shown}</p> : (
    <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}
      className="flex min-w-0 flex-1 items-start gap-2 rounded-md py-1.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
      {shown}<Chevron className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
    </button>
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
    ...h.bundles.map((b) => option("Bundles", b.id, b.label ?? `${designator(b.a)} – ${designator(b.b)}`)),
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

function NoteDialog({ harness, note, onClose, onSave }: { harness: ViewHarness; note?: HarnessNote; onClose: () => void; /** Whether it could be. */ onSave: (note: HarnessNote) => boolean }) {
  const id = useId();
  const [text, setText] = useState(note?.text ?? "");
  const [at, setAt] = useState(note?.at ?? []);
  const [stale, setStale] = useState(false);
  const words = text.trim();
  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="flex max-h-[100dvh] flex-col outline-none" aria-describedby={undefined} onInteractOutside={(event) => event.preventDefault()}>
        <DialogHeader className="text-left"><DialogTitle>{note ? "Edit note" : "New note"}</DialogTitle></DialogHeader>
        <form className="flex min-h-0 flex-col gap-4" onSubmit={(event) => { event.preventDefault(); if (onSave({ text: words, ...(at.length ? { at } : {}) })) onClose(); else setStale(true); }}>
          <div className={MIDDLE}>
          <div className="space-y-1.5">
            <Label htmlFor={id}>Note</Label>
            <Textarea id={id} autoFocus rows={5} maxLength={MOST_NOTE} value={text} onChange={(event) => setText(event.target.value)} />
          </div>
          <AboutField harness={harness} value={at} onChange={setAt} />
          {stale ? <Alert variant="destructive"><AlertDescription>{GONE}</AlertDescription></Alert> : null}
          </div>
          <DialogFooter className="flex-row justify-end space-x-2"><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" disabled={!words || stale}>{note ? "Save" : "Add note"}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function PictureDialog({ systemId, harness, picture, onClose, onSave }: { systemId: string; harness: ViewHarness; picture?: HarnessPicture; onClose: () => void; /** Whether it could be. */ onSave: (picture: HarnessPicture) => boolean }) {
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
      <DialogContent className="flex max-h-[100dvh] flex-col outline-none" aria-describedby={undefined} onInteractOutside={(event) => event.preventDefault()}>
        <DialogHeader className="text-left"><DialogTitle>{picture ? "Edit picture" : "New picture"}</DialogTitle></DialogHeader>
        <form className="flex min-h-0 flex-col gap-4" onSubmit={(event) => { event.preventDefault(); if (onSave({ file: file!, ...(caption.trim() ? { caption: caption.trim() } : {}), ...(at.length ? { at } : {}) })) onClose(); else setError(GONE); }}>
          <div className={MIDDLE}>
          {busy ? <div className="flex h-32 items-center justify-center rounded-md border bg-muted text-muted-foreground"><Loader2 className="size-6 animate-spin" role="status" aria-label="Uploading" /></div>
            : file ? <img src={pictureUrl(systemId, file)} alt="" className="max-h-[min(16rem,35dvh)] w-full rounded-md border bg-muted object-contain" /> : null}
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
          </div>
          <DialogFooter className="flex-row justify-end space-x-2"><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" disabled={!file || busy}>{picture ? "Save" : "Add picture"}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
