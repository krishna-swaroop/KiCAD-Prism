import { useEffect, useState } from "react";
import { Copy, GripVertical, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { fetchApi, readApiError } from "@/lib/api";
import { ROLE_LABELS, ROLE_OPTIONS } from "@/lib/roles";
import type { UserRole } from "@/types/auth";
import {
  DEFAULT_PANEL_LAYOUT,
  DEFAULT_PANEL_LAYOUT_DOC,
  LAYOUT_DISPLAYS,
  LAYOUT_LEVEL_KEYS,
  LAYOUT_MODES,
  type PanelFilterDefinition,
  type PanelLayout,
  type PanelLayoutDocument,
  type PanelLevel,
  type PanelLevelDisplay,
  type PanelLevelMode,
} from "@/lib/remote-symbol-layout";
import { PanelPreview } from "@/features/remote-symbol/panel-preview";

const LEVEL_LABELS: Record<(typeof LAYOUT_LEVEL_KEYS)[number], string> = {
  family: "Category",
  kind: "Kind / technology",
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
  buttons: "Buttons",
  dropdown: "Dropdown",
};

function cloneLayout(layout: PanelLayout): PanelLayout {
  return JSON.parse(JSON.stringify(layout)) as PanelLayout;
}

export function RemoteSymbolSettings() {
  const [doc, setDoc] = useState<PanelLayoutDocument | null>(null);
  const [savedDoc, setSavedDoc] = useState<PanelLayoutDocument | null>(null);
  const [activeName, setActiveName] = useState("");
  const [presetDraft, setPresetDraft] = useState("");
  const [profile, setProfile] = useState("");
  const [savedProfile, setSavedProfile] = useState("");
  const [newPresetName, setNewPresetName] = useState("");
  const [saving, setSaving] = useState(false);
  const [sources, setSources] = useState<{ source: string; label: string }[]>([]);
  const [selectedLevel, setSelectedLevel] =
    useState<(typeof LAYOUT_LEVEL_KEYS)[number]>("kind");
  const [draggedFilter, setDraggedFilter] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      fetchApi("/api/remote-provider/panel-layout", { signal: controller.signal }),
      fetchApi("/api/remote-provider/taxonomy-profile", { signal: controller.signal }),
      fetchApi("/api/remote-provider/taxonomy-fields", { signal: controller.signal })
        .then((response) =>
          response.ok ? response.json() : { fields: [] },
        )
        .catch(() => ({ fields: [] })),
    ])
      .then(async ([layoutResponse, profileResponse, fieldsResponse]) => {
        setSources(
          Array.isArray((fieldsResponse as { fields?: unknown }).fields)
            ? ((fieldsResponse as { fields: { source: string; label: string }[] }).fields)
            : [],
        );
        if (!layoutResponse.ok) {
          throw new Error(await readApiError(layoutResponse, "Failed to load the panel layout."));
        }
        if (!profileResponse.ok) {
          throw new Error(await readApiError(profileResponse, "Failed to load the field mapping."));
        }
        const loaded = (await layoutResponse.json()) as PanelLayoutDocument;
        const loadedProfile = JSON.stringify(await profileResponse.json(), null, 2);
        setDoc(loaded);
        setSavedDoc(loaded);
        setActiveName(loaded.active);
        setPresetDraft(loaded.active);
        setProfile(loadedProfile);
        setSavedProfile(loadedProfile);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        toast.error((error as Error).message);
        setDoc(DEFAULT_PANEL_LAYOUT_DOC);
        setSavedDoc(DEFAULT_PANEL_LAYOUT_DOC);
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

  const reorderFilters = (from: string, to: string) => {
    if (from === to) return;
    const order = [...layout.order];
    const source = order.indexOf(from);
    const target = order.indexOf(to);
    if (source < 0 || target < 0) return;
    order.splice(source, 1);
    order.splice(target, 0, from);
    updateLayout({ order });
  };

  const filterLabel = (key: string) => {
    if (key === "kind" || key === "mounting" || key === "size") {
      return layout.levels[key].label;
    }
    return layout.filters.find((filter) => filter.key === key)?.label ?? key;
  };

  const updateFilter = (key: string, patch: Partial<PanelFilterDefinition>) => {
    updateLayout({
      filters: layout.filters.map((filter) =>
        filter.key === key ? { ...filter, ...patch } : filter,
      ),
    });
  };

  const addFilter = () => {
    let index = layout.filters.length + 1;
    let key = `extra_${index}`;
    while (layout.filters.some((filter) => filter.key === key)) {
      index += 1;
      key = `extra_${index}`;
    }
    const filter: PanelFilterDefinition = {
      key,
      label: "New filter",
      source: "extra_fields.",
      display: "buttons",
    };
    updateLayout({
      filters: [...layout.filters, filter],
      order: [...layout.order, key],
    });
  };

  const removeFilter = (key: string) => {
    updateLayout({
      filters: layout.filters.filter((filter) => filter.key !== key),
      order: layout.order.filter((entry) => entry !== key),
    });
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

  const toggleRole = (role: UserRole) => {
    const current = activePreset?.roles ?? [];
    const roles = current.includes(role)
      ? current.filter((item) => item !== role)
      : [...current, role];
    setDoc((previous) =>
      previous
        ? {
            ...previous,
            presets: previous.presets.map((preset) =>
              preset.name === activeName ? { ...preset, roles } : preset,
            ),
          }
        : previous,
    );
  };

  const discard = () => {
    if (!savedDoc) return;
    setDoc(savedDoc);
    setActiveName(savedDoc.active);
    setPresetDraft(savedDoc.active);
    setProfile(savedProfile);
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
      const payload = {
        ...doc,
        active: doc.presets.some((preset) => preset.name === doc.active)
          ? doc.active
          : doc.presets[0].name,
        presets: doc.presets.map((preset) => ({
          ...preset,
          name: preset.name.trim(),
        })),
      };
      const layoutResponse = await fetchApi("/api/remote-provider/panel-layout", {
        method: "PUT",
        body: JSON.stringify(payload),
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
      setSavedDoc(saved);
      setActiveName(nextActive);
      setPresetDraft(nextActive);
      setSavedProfile(profile);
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

  const selected = layout.levels[selectedLevel];

  return (
    <div className="space-y-5">
      <header className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-xl font-semibold">Remote Symbol panel</h3>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Design how the KiCad panel browses the catalog. The panel only renders this
            layout. Only workspace admins can edit it; users choose a preset in KiCad.
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button variant="outline" onClick={discard} disabled={saving}>
            Discard
          </Button>
          <Button onClick={() => void save()} disabled={saving}>
            {saving ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : null}
            Save changes
          </Button>
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
        <span>Preset</span>
        <select
          value={activeName}
          onChange={(event) => {
            setActiveName(event.target.value);
            setPresetDraft(event.target.value);
          }}
          aria-label="Preset"
          className="h-7 rounded border border-border bg-background px-2 text-xs text-foreground"
        >
          {doc.presets.map((preset) => (
            <option key={preset.name} value={preset.name}>
              {preset.name}
            </option>
          ))}
        </select>
        <Input
          value={presetDraft}
          onChange={(event) => setPresetDraft(event.target.value)}
          onBlur={commitPresetName}
          onKeyDown={(event) => {
            if (event.key === "Enter") commitPresetName();
          }}
          className="h-7 w-36 text-xs"
          aria-label="Preset name"
        />
        <Button
          size="sm"
          variant={doc.active === activeName ? "secondary" : "outline"}
          onClick={() => setDoc({ ...doc, active: activeName })}
          disabled={doc.active === activeName}
        >
          {doc.active === activeName ? "Workspace default" : "Set as default"}
        </Button>
        <Button size="icon-xs" variant="ghost" onClick={addPreset} aria-label="Add preset">
          <Plus className="h-3.5 w-3.5" />
        </Button>
        <Button
          size="icon-xs"
          variant="ghost"
          onClick={duplicatePreset}
          aria-label="Duplicate preset"
        >
          <Copy className="h-3.5 w-3.5" />
        </Button>
        <Button
          size="icon-xs"
          variant="ghost"
          onClick={deletePreset}
          disabled={doc.presets.length <= 1}
          aria-label="Delete preset"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </Button>
        <Input
          value={newPresetName}
          onChange={(event) => setNewPresetName(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") addPreset();
          }}
          placeholder="New preset"
          className="h-7 w-32 text-xs"
          aria-label="New preset name"
        />
        <span className="ml-auto">
          Applies to <strong>everyone</strong> · Only <strong>workspace admins</strong>{" "}
          can edit · Version {doc.version}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-muted/20 px-3 py-2 text-xs">
        <span className="text-muted-foreground">Visible to</span>
        {ROLE_OPTIONS.map((role) => {
          const roles = activePreset?.roles ?? [];
          return (
            <label key={role} className="flex items-center gap-1">
              <input
                type="checkbox"
                checked={roles.includes(role)}
                onChange={() => toggleRole(role)}
              />
              {ROLE_LABELS[role]}
            </label>
          );
        })}
        {(activePreset?.roles ?? []).length === 0 ? (
          <span className="text-muted-foreground">Everyone</span>
        ) : null}
      </div>

      <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_280px]">
        <div className="space-y-4">
          <section>
            <div className="flex items-center justify-between pb-2">
              <h4 className="text-sm font-semibold">Catalog levels</h4>
            </div>
            <div className="overflow-hidden rounded-lg border">
              {LAYOUT_LEVEL_KEYS.map((key) => {
                const level = layout.levels[key];
                const isSelected = selectedLevel === key;
                return (
                  <div
                    key={key}
                    onClick={() => setSelectedLevel(key)}
                    className={`flex cursor-pointer flex-wrap items-center gap-2 border-b px-3 py-2.5 text-sm last:border-b-0 ${
                      isSelected ? "bg-secondary/40" : ""
                    }`}
                  >
                    <GripVertical className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="w-36 font-medium">{LEVEL_LABELS[key]}</span>
                    {key === "family" ? (
                      <span className="ml-auto text-xs text-muted-foreground">
                        Always first
                      </span>
                    ) : (
                      <div className="ml-auto flex gap-1">
                        {LAYOUT_MODES[key].map((mode) => (
                          <Button
                            key={mode}
                            size="sm"
                            variant={level.mode === mode ? "secondary" : "ghost"}
                            onClick={(event) => {
                              event.stopPropagation();
                              updateLevel(key, { mode });
                            }}
                          >
                            {MODE_LABELS[mode]}
                          </Button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-lg border bg-muted/10 p-4">
            <h4 className="text-sm font-semibold">
              “{LEVEL_LABELS[selectedLevel]}” settings
            </h4>
            <div className="mt-3 space-y-3 text-xs">
              <label className="flex items-center gap-3">
                <span className="w-16 text-muted-foreground">Label</span>
                <Input
                  value={selected.label}
                  disabled={selectedLevel === "family"}
                  onChange={(event) =>
                    updateLevel(selectedLevel, { label: event.target.value })
                  }
                  className="h-8 flex-1"
                />
              </label>
              {selectedLevel !== "family" ? (
                <label className="flex items-center gap-3">
                  <span className="w-16 text-muted-foreground">Display</span>
                  <select
                    value={selected.display}
                    onChange={(event) =>
                      updateLevel(selectedLevel, {
                        display: event.target.value as PanelLevelDisplay,
                      })
                    }
                    className="h-8 rounded border border-border bg-background px-2 text-xs"
                  >
                    {LAYOUT_DISPLAYS[selectedLevel].map((display) => (
                      <option key={display} value={display}>
                        {DISPLAY_LABELS[display]}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
              {selectedLevel === "kind" ? (
                <>
                  <label className="flex items-center gap-3">
                    <span className="w-16 text-muted-foreground">Sort</span>
                    <select
                      value={selected.sort ?? "count"}
                      onChange={(event) =>
                        updateLevel("kind", {
                          sort: event.target.value as "name" | "count",
                        })
                      }
                      className="h-8 rounded border border-border bg-background px-2 text-xs"
                    >
                      <option value="count">Count</option>
                      <option value="name">Name</option>
                    </select>
                  </label>
                  <label className="flex items-center gap-3">
                    <span className="w-16 text-muted-foreground">Show counts</span>
                    <input
                      type="checkbox"
                      checked={selected.show_counts !== false}
                      onChange={(event) =>
                        updateLevel("kind", { show_counts: event.target.checked })
                      }
                    />
                  </label>
                </>
              ) : null}
            </div>
          </section>

          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold">Extra filters</h4>
              <Button size="sm" variant="ghost" onClick={addFilter}>
                <Plus className="mr-1 h-3.5 w-3.5" /> Add filter
              </Button>
            </div>
            <datalist id="taxonomy-sources">
              {sources.map((source) => (
                <option key={source.source} value={source.source}>
                  {source.label}
                </option>
              ))}
            </datalist>
            {layout.filters.length === 0 ? (
              <p className="rounded-lg border border-dashed px-3 py-3 text-xs text-muted-foreground">
                No extra filters. Add one to expose any existing field.
              </p>
            ) : (
              <div className="space-y-2">
                {layout.filters.map((filter) => (
                  <div
                    key={filter.key}
                    className="flex flex-wrap items-center gap-2 rounded-lg border px-2.5 py-2"
                  >
                    <Input
                      value={filter.label}
                      onChange={(event) =>
                        updateFilter(filter.key, { label: event.target.value })
                      }
                      className="h-8 w-32 text-xs"
                      aria-label="Filter label"
                    />
                    <Input
                      value={filter.source}
                      onChange={(event) =>
                        updateFilter(filter.key, { source: event.target.value })
                      }
                      list="taxonomy-sources"
                      className="h-8 w-56 font-mono text-xs"
                      placeholder="extra_fields.voltage"
                      aria-label="Filter source field"
                    />
                    <select
                      value={filter.display}
                      onChange={(event) =>
                        updateFilter(filter.key, {
                          display: event.target.value as PanelLevelDisplay,
                        })
                      }
                      aria-label="Filter display"
                      className="h-8 rounded border border-border bg-background px-1.5 text-xs"
                    >
                      {(["buttons", "dropdown"] as PanelLevelDisplay[]).map((display) => (
                        <option key={display} value={display}>
                          {DISPLAY_LABELS[display]}
                        </option>
                      ))}
                    </select>
                    <Button
                      size="icon-xs"
                      variant="ghost"
                      onClick={() => removeFilter(filter.key)}
                      aria-label={`Remove ${filter.label}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              Source is an existing field: <code>category</code>,{" "}
              <code>package_name</code> or <code>extra_fields.&lt;key&gt;</code>.
            </p>
          </section>

          <section className="rounded-lg border px-4 py-3">
            <h4 className="text-sm font-semibold">Filter order</h4>
            <p className="text-xs text-muted-foreground">Drag a filter to move it.</p>
            <div className="mt-2 space-y-1">
              {layout.order.map((key) => (
                <div
                  key={key}
                  draggable
                  onDragStart={() => setDraggedFilter(key)}
                  onDragEnd={() => setDraggedFilter(null)}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={() => {
                    if (draggedFilter) reorderFilters(draggedFilter, key);
                    setDraggedFilter(null);
                  }}
                  className={`flex cursor-grab items-center gap-2 rounded px-1 py-1 text-sm ${
                    draggedFilter === key ? "bg-muted" : ""
                  }`}
                >
                  <GripVertical className="h-3.5 w-3.5 text-muted-foreground" />
                  <span>{filterLabel(key)}</span>
                </div>
              ))}
            </div>
          </section>
        </div>

        <aside className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-semibold">Preview</h4>
            <span className="rounded border px-2 py-0.5 text-xs text-muted-foreground">
              Capacitors
            </span>
          </div>
          <PanelPreview layout={layout} />
          <p className="text-xs text-muted-foreground">
            Sample data. The panel uses the saved layout after the next sign-in.
          </p>
        </aside>
      </div>

      <details className="rounded-lg border px-4 py-3">
        <summary className="cursor-pointer text-sm font-semibold">
          Advanced: field mapping
        </summary>
        <p className="mt-2 text-xs text-muted-foreground">
          A profile over existing fields. <code>field</code> reads{" "}
          <code>category</code>, <code>package_name</code> or{" "}
          <code>extra_fields.&lt;key&gt;</code>; <code>package_rules</code> match the
          package.
        </p>
        <Textarea
          value={profile}
          onChange={(event) => setProfile(event.target.value)}
          spellCheck={false}
          className="mt-2 min-h-[18rem] font-mono text-xs"
          aria-label="Taxonomy field mapping"
        />
      </details>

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
