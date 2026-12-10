import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Copy, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { fetchApi, readApiError } from "@/lib/api";
import {
  DEFAULT_PANEL_LAYOUT,
  DEFAULT_PANEL_LAYOUT_DOC,
  LAYOUT_DISPLAYS,
  LAYOUT_LEVEL_KEYS,
  LAYOUT_MODES,
  type PanelFilterKey,
  type PanelLayout,
  type PanelLayoutDocument,
  type PanelLevel,
  type PanelLevelDisplay,
  type PanelLevelMode,
} from "@/lib/remote-symbol-layout";
import { PanelPreview } from "@/features/remote-symbol/panel-preview";

const LEVEL_LABELS: Record<(typeof LAYOUT_LEVEL_KEYS)[number], string> = {
  family: "Category",
  kind: "Kind",
  mounting: "Mounting",
  size: "Size",
};

const MODE_LABELS: Record<PanelLevelMode, string> = {
  browse: "Browse",
  filter: "Filter",
  off: "Off",
};

const DISPLAY_LABELS: Record<PanelLevelDisplay, string> = {
  list: "List",
  chips: "Chips",
  select: "Select",
};

const LEVEL_HELP: Record<(typeof LAYOUT_LEVEL_KEYS)[number], string> = {
  family: "Always the first screen.",
  kind: "A screen, a filter on the part list, or hidden.",
  mounting: "A filter on the part list, or hidden.",
  size: "A filter on the part list, or hidden.",
};

function cloneLayout(layout: PanelLayout): PanelLayout {
  return JSON.parse(JSON.stringify(layout)) as PanelLayout;
}

export function RemoteSymbolSettings() {
  const [doc, setDoc] = useState<PanelLayoutDocument | null>(null);
  const [activeName, setActiveName] = useState("");
  const [presetDraft, setPresetDraft] = useState("");
  const [profile, setProfile] = useState("");
  const [newPresetName, setNewPresetName] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      fetchApi("/api/remote-provider/panel-layout", { signal: controller.signal }),
      fetchApi("/api/remote-provider/taxonomy-profile", { signal: controller.signal }),
    ])
      .then(async ([layoutResponse, profileResponse]) => {
        if (!layoutResponse.ok) {
          throw new Error(await readApiError(layoutResponse, "Failed to load the panel layout."));
        }
        if (!profileResponse.ok) {
          throw new Error(await readApiError(profileResponse, "Failed to load the field mapping."));
        }
        const loaded = (await layoutResponse.json()) as PanelLayoutDocument;
        setDoc(loaded);
        setActiveName(loaded.active);
        setPresetDraft(loaded.active);
        setProfile(JSON.stringify(await profileResponse.json(), null, 2));
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        toast.error((error as Error).message);
        setDoc(DEFAULT_PANEL_LAYOUT_DOC);
        setActiveName(DEFAULT_PANEL_LAYOUT_DOC.active);
        setPresetDraft(DEFAULT_PANEL_LAYOUT_DOC.active);
      });
    return () => controller.abort();
  }, []);

  const activePreset = doc?.presets.find((preset) => preset.name === activeName);
  const layout = activePreset?.layout ?? DEFAULT_PANEL_LAYOUT;

  const updateLayout = (patch: Partial<PanelLayout>) => {
    setDoc((previous) => {
      if (!previous) return previous;
      return {
        ...previous,
        presets: previous.presets.map((preset) =>
          preset.name === activeName
            ? { ...preset, layout: { ...preset.layout, ...patch } }
            : preset,
        ),
      };
    });
  };

  const updateLevel = <K extends keyof PanelLayout["levels"]>(
    key: K,
    patch: Partial<PanelLevel>,
  ) => {
    updateLayout({
      levels: {
        ...layout.levels,
        [key]: { ...layout.levels[key], ...patch },
      },
    });
  };

  const moveFilter = (key: PanelFilterKey, direction: -1 | 1) => {
    const order = [...layout.order];
    const index = order.indexOf(key);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= order.length) return;
    [order[index], order[target]] = [order[target], order[index]];
    updateLayout({ order });
  };

  const renamePreset = (name: string) => {
    setDoc((previous) => {
      if (!previous) return previous;
      return {
        ...previous,
        active: previous.active === activeName ? name : previous.active,
        presets: previous.presets.map((preset) =>
          preset.name === activeName ? { ...preset, name } : preset,
        ),
      };
    });
    setActiveName(name);
    setPresetDraft(name);
  };

  const commitPresetName = () => {
    const name = presetDraft.trim();
    if (!name) {
      setPresetDraft(activeName);
      return;
    }
    if (name === activeName) {
      setPresetDraft(name);
      return;
    }
    if (doc?.presets.some((preset) => preset.name === name)) {
      toast.error("A preset with that name already exists.");
      setPresetDraft(activeName);
      return;
    }
    renamePreset(name);
  };

  const addPreset = () => {
    if (!doc) return;
    const name = newPresetName.trim() || `Preset ${doc.presets.length + 1}`;
    if (doc.presets.some((preset) => preset.name === name)) {
      toast.error("A preset with that name already exists.");
      return;
    }
    setDoc({
      ...doc,
      presets: [...doc.presets, { name, layout: cloneLayout(layout) }],
    });
    setActiveName(name);
    setPresetDraft(name);
    setNewPresetName("");
  };

  const duplicatePreset = () => {
    if (!doc) return;
    let name = `${activeName} copy`;
    let index = 2;
    while (doc.presets.some((preset) => preset.name === name)) {
      name = `${activeName} copy ${index}`;
      index += 1;
    }
    setDoc({
      ...doc,
      presets: [...doc.presets, { name, layout: cloneLayout(layout) }],
    });
    setActiveName(name);
    setPresetDraft(name);
  };

  const deletePreset = () => {
    if (!doc || doc.presets.length <= 1) return;
    const presets = doc.presets.filter((preset) => preset.name !== activeName);
    setDoc({ ...doc, presets, active: presets[0].name });
    setActiveName(presets[0].name);
    setPresetDraft(presets[0].name);
  };

  const save = async () => {
    if (!doc) return;
    let parsedProfile: unknown;
    try {
      parsedProfile = JSON.parse(profile);
    } catch {
      toast.error("The field mapping is not valid JSON.");
      return;
    }
    const names = doc.presets.map((preset) => preset.name.trim());
    if (names.some((name) => !name)) {
      toast.error("Every preset needs a name.");
      return;
    }
    if (new Set(names).size !== names.length) {
      toast.error("Preset names must be unique.");
      return;
    }
    setSaving(true);
    try {
      const layoutResponse = await fetchApi("/api/remote-provider/panel-layout", {
        method: "PUT",
        body: JSON.stringify({
          ...doc,
          active: doc.presets.some((preset) => preset.name === doc.active)
            ? doc.active
            : doc.presets[0].name,
          presets: doc.presets.map((preset) => ({
            ...preset,
            name: preset.name.trim(),
          })),
        }),
      });
      if (!layoutResponse.ok) {
        throw new Error(await readApiError(layoutResponse, "Failed to save the panel layout."));
      }
      const profileResponse = await fetchApi("/api/remote-provider/taxonomy-profile", {
        method: "PUT",
        body: JSON.stringify(parsedProfile),
      });
      if (!profileResponse.ok) {
        throw new Error(await readApiError(profileResponse, "Failed to save the field mapping."));
      }
      const saved = (await layoutResponse.json()) as PanelLayoutDocument;
      const nextActive = saved.presets.some((preset) => preset.name === activeName)
        ? activeName
        : saved.active;
      setDoc(saved);
      setActiveName(nextActive);
      setPresetDraft(nextActive);
      toast.success("Remote Symbol settings saved.");
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (!doc) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-4 w-80" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold">Remote Symbol panel</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          The KiCad panel only renders this workspace layout. The field mapping points at
          fields the catalog already has, so another library can be moved here without
          adding columns.
        </p>
      </div>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">Preset</span>
          <select
            value={activeName}
            onChange={(event) => {
              setActiveName(event.target.value);
              setPresetDraft(event.target.value);
            }}
            aria-label="Preset"
            className="h-8 rounded border border-border bg-background px-2 text-sm"
          >
            {doc.presets.map((preset) => (
              <option key={preset.name} value={preset.name}>
                {preset.name}
              </option>
            ))}
          </select>
          <Button
            size="sm"
            variant={doc.active === activeName ? "secondary" : "outline"}
            onClick={() => setDoc({ ...doc, active: activeName })}
            disabled={doc.active === activeName}
          >
            {doc.active === activeName ? "Workspace default" : "Set as default"}
          </Button>
          <Button size="sm" variant="outline" onClick={addPreset} aria-label="Add preset">
            <Plus className="mr-1 h-4 w-4" /> Add
          </Button>
          <Button size="sm" variant="outline" onClick={duplicatePreset}>
            <Copy className="mr-1 h-4 w-4" /> Duplicate
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={deletePreset}
            disabled={doc.presets.length <= 1}
          >
            <Trash2 className="mr-1 h-4 w-4" /> Delete
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-muted-foreground">Name</span>
          <Input
            value={presetDraft}
            onChange={(event) => setPresetDraft(event.target.value)}
            onBlur={commitPresetName}
            onKeyDown={(event) => {
              if (event.key === "Enter") commitPresetName();
            }}
            className="h-8 w-56"
            aria-label="Preset name"
          />
          <Input
            value={newPresetName}
            onChange={(event) => setNewPresetName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") addPreset();
            }}
            placeholder="New preset name"
            className="h-8 w-48"
            aria-label="New preset name"
          />
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="space-y-5">
          <section className="overflow-hidden rounded-lg border">
            {LAYOUT_LEVEL_KEYS.map((key) => {
              const level = layout.levels[key];
              return (
                <div
                  key={key}
                  className="flex flex-wrap items-center gap-3 border-b px-4 py-3 last:border-b-0"
                >
                  <div className="w-20 text-sm font-medium">{LEVEL_LABELS[key]}</div>
                  <Input
                    value={level.label}
                    aria-label={`${LEVEL_LABELS[key]} label`}
                    disabled={key === "family"}
                    onChange={(event) => updateLevel(key, { label: event.target.value })}
                    className="h-8 w-36"
                  />
                  <div className="flex gap-1">
                    {LAYOUT_MODES[key].map((mode) => (
                      <Button
                        key={mode}
                        size="sm"
                        variant={level.mode === mode ? "secondary" : "ghost"}
                        disabled={key === "family"}
                        onClick={() => updateLevel(key, { mode })}
                      >
                        {MODE_LABELS[mode]}
                      </Button>
                    ))}
                  </div>
                  {key === "mounting" || key === "size" ? (
                    <select
                      value={level.display}
                      onChange={(event) =>
                        updateLevel(key, {
                          display: event.target.value as PanelLevelDisplay,
                        })
                      }
                      aria-label={`${LEVEL_LABELS[key]} display`}
                      className="h-7 rounded border border-border bg-background px-1.5 text-xs"
                    >
                      {LAYOUT_DISPLAYS[key].map((display) => (
                        <option key={display} value={display}>
                          {DISPLAY_LABELS[display]}
                        </option>
                      ))}
                    </select>
                  ) : null}
                  {key === "kind" ? (
                    <>
                      <label className="flex items-center gap-1 text-xs text-muted-foreground">
                        <input
                          type="checkbox"
                          checked={level.show_counts !== false}
                          onChange={(event) =>
                            updateLevel(key, { show_counts: event.target.checked })
                          }
                        />
                        Counts
                      </label>
                      <select
                        value={level.sort ?? "count"}
                        onChange={(event) =>
                          updateLevel(key, { sort: event.target.value as "name" | "count" })
                        }
                        aria-label="Kind sort"
                        className="h-7 rounded border border-border bg-background px-1.5 text-xs"
                      >
                        <option value="count">By count</option>
                        <option value="name">By name</option>
                      </select>
                    </>
                  ) : null}
                  <p className="ml-auto max-w-[14rem] text-right text-xs text-muted-foreground">
                    {LEVEL_HELP[key]}
                  </p>
                </div>
              );
            })}
          </section>

          <section className="rounded-lg border px-4 py-3">
            <h4 className="text-sm font-semibold">Filter order</h4>
            <div className="mt-2 space-y-1">
              {layout.order.map((key, index) => (
                <div key={key} className="flex items-center gap-2 text-sm">
                  <span className="w-20 text-muted-foreground">{LEVEL_LABELS[key]}</span>
                  <Button
                    size="icon-xs"
                    variant="ghost"
                    aria-label={`Move ${LEVEL_LABELS[key]} up`}
                    disabled={index === 0}
                    onClick={() => moveFilter(key, -1)}
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="icon-xs"
                    variant="ghost"
                    aria-label={`Move ${LEVEL_LABELS[key]} down`}
                    disabled={index === layout.order.length - 1}
                    onClick={() => moveFilter(key, 1)}
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="space-y-2">
          <h4 className="text-sm font-semibold">Preview</h4>
          <PanelPreview layout={layout} />
          <p className="text-xs text-muted-foreground">
            Sample data. The panel uses the saved layout after the next sign-in.
          </p>
        </aside>
      </div>

      <section className="space-y-2">
        <div>
          <h4 className="text-sm font-semibold">Field mapping</h4>
          <p className="text-xs text-muted-foreground">
            A profile over existing fields. <code>field</code> reads{" "}
            <code>category</code>, <code>package_name</code> or{" "}
            <code>extra_fields.&lt;key&gt;</code>; <code>package_rules</code> match the
            package.
          </p>
        </div>
        <Textarea
          value={profile}
          onChange={(event) => setProfile(event.target.value)}
          spellCheck={false}
          className="min-h-[18rem] font-mono text-xs"
          aria-label="Taxonomy field mapping"
        />
      </section>

      <div className="flex items-center gap-2">
        <Button onClick={() => void save()} disabled={saving}>
          {saving ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : null}
          Save changes
        </Button>
        <Button
          variant="ghost"
          onClick={() => updateLayout(cloneLayout(DEFAULT_PANEL_LAYOUT))}
          disabled={saving}
        >
          Reset this preset
        </Button>
      </div>
    </div>
  );
}
