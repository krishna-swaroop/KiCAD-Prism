import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { fetchApi, readApiError } from "@/lib/api";
import {
  DEFAULT_PANEL_LAYOUT,
  LAYOUT_LEVEL_KEYS,
  LAYOUT_MODES,
  type PanelLayout,
  type PanelLevel,
  type PanelLevelMode,
} from "@/lib/remote-symbol-layout";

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

const LEVEL_HELP: Record<(typeof LAYOUT_LEVEL_KEYS)[number], string> = {
  family: "Always the first screen.",
  kind: "A screen, a filter on the part list, or hidden.",
  mounting: "A filter on the part list, or hidden.",
  size: "A filter on the part list, or hidden.",
};

export function RemoteSymbolSettings() {
  const [layout, setLayout] = useState<PanelLayout | null>(null);
  const [profile, setProfile] = useState("");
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
        setLayout((await layoutResponse.json()) as PanelLayout);
        setProfile(JSON.stringify(await profileResponse.json(), null, 2));
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        toast.error((error as Error).message);
        setLayout(DEFAULT_PANEL_LAYOUT);
      });
    return () => controller.abort();
  }, []);

  const updateLevel = <K extends keyof PanelLayout["levels"]>(
    key: K,
    patch: Partial<PanelLevel>,
  ) => {
    setLayout((previous) =>
      previous
        ? {
            ...previous,
            levels: {
              ...previous.levels,
              [key]: { ...previous.levels[key], ...patch },
            },
          }
        : previous,
    );
  };

  const save = async () => {
    if (!layout) return;
    let parsedProfile: unknown;
    try {
      parsedProfile = JSON.parse(profile);
    } catch {
      toast.error("The field mapping is not valid JSON.");
      return;
    }
    setSaving(true);
    try {
      const layoutResponse = await fetchApi("/api/remote-provider/panel-layout", {
        method: "PUT",
        body: JSON.stringify(layout),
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
      setLayout((await layoutResponse.json()) as PanelLayout);
      toast.success("Remote Symbol settings saved.");
    } catch (error) {
      toast.error((error as Error).message);
    } finally {
      setSaving(false);
    }
  };

  if (!layout) {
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

      <section className="overflow-hidden rounded-lg border">
        {LAYOUT_LEVEL_KEYS.map((key) => {
          const level = layout.levels[key];
          return (
            <div
              key={key}
              className="flex flex-wrap items-center gap-3 border-b px-4 py-3 last:border-b-0"
            >
              <div className="w-24 text-sm font-medium">{LEVEL_LABELS[key]}</div>
              <Input
                value={level.label}
                aria-label={`${LEVEL_LABELS[key]} label`}
                disabled={key === "family"}
                onChange={(event) => updateLevel(key, { label: event.target.value })}
                className="h-8 w-44"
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
              <p className="ml-auto max-w-[16rem] text-right text-xs text-muted-foreground">
                {LEVEL_HELP[key]}
              </p>
            </div>
          );
        })}
      </section>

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
          onClick={() => setLayout(DEFAULT_PANEL_LAYOUT)}
          disabled={saving}
        >
          Reset layout
        </Button>
      </div>
    </div>
  );
}
