import type {
  PanelLayout,
  PanelLevelDisplay,
} from "@/lib/remote-symbol-layout";

const KINDS = [
  { name: "Ceramic", count: 100 },
  { name: "Electrolytic", count: 20 },
];
const MOUNTINGS = [
  { name: "SMD", count: 90 },
  { name: "THT", count: 30 },
];
const SIZES = [
  { name: "0603", count: 40 },
  { name: "0805", count: 50 },
  { name: "Radial", count: 30 },
];

function PreviewFilter({
  label,
  values,
  display,
}: {
  label: string;
  values: { name: string; count: number }[];
  display: PanelLevelDisplay;
}) {
  if (display === "dropdown") {
    return (
      <div className="flex items-center gap-2">
        <span className="text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">
          {label}
        </span>
        <span className="min-w-0 flex-1 rounded border border-border bg-secondary/40 px-1.5 py-0.5 text-[10px]">
          All
        </span>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-1.5 overflow-hidden">
      <span className="shrink-0 text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      <span className="shrink-0 rounded-full border border-border bg-secondary px-2 py-0.5 text-[9px] text-foreground">
        All
      </span>
      {values.map((value) => (
        <span
          key={value.name}
          className="shrink-0 rounded-full border border-border/60 px-2 py-0.5 text-[9px] text-muted-foreground"
        >
          {value.name} {value.count}
        </span>
      ))}
    </div>
  );
}

/** A small, static rendering of the panel choices for the Settings preview. */
export function PanelPreview({ layout }: { layout: PanelLayout }) {
  const kinds = [...KINDS].sort((left, right) =>
    layout.levels.kind.sort === "name"
      ? left.name.localeCompare(right.name)
      : right.count - left.count || left.name.localeCompare(right.name),
  );
  const filters: {
    key: string;
    label: string;
    values: { name: string; count: number }[];
    display: PanelLevelDisplay;
  }[] = [];
  for (const key of layout.order) {
    if (key === "kind" && layout.levels.kind.mode === "filter") {
      filters.push({
        key,
        label: layout.levels.kind.label,
        values: KINDS,
        display: "buttons",
      });
    } else if (key === "mounting" && layout.levels.mounting.mode === "filter") {
      filters.push({
        key,
        label: layout.levels.mounting.label,
        values: MOUNTINGS,
        display: layout.levels.mounting.display,
      });
    } else if (key === "size" && layout.levels.size.mode === "filter") {
      filters.push({
        key,
        label: layout.levels.size.label,
        values: SIZES,
        display: layout.levels.size.display,
      });
    } else {
      const definition = layout.filters.find((filter) => filter.key === key);
      if (definition) {
        filters.push({
          key,
          label: definition.label,
          values: [
            { name: "25V", count: 40 },
            { name: "50V", count: 30 },
          ],
          display: definition.display,
        });
      }
    }
  }

  return (
    <div className="w-[280px] overflow-hidden rounded-lg border border-border bg-background">
      <div className="p-3">
        <div className="mb-2 rounded border border-border bg-secondary/50 px-2 py-1.5 text-[10px] text-muted-foreground">
          Search by value, MPN…
        </div>

        <div className="mb-2 flex items-center gap-1.5">
          <span className="text-xs">‹</span>
          <div>
            <div className="text-xs font-semibold">Capacitors</div>
            <div className="text-[9px] text-muted-foreground">120 of 120 parts</div>
          </div>
        </div>

        {layout.levels.kind.mode === "browse" ? (
          <div className="mb-2">
            <div className="px-0.5 pb-1 text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">
              {layout.levels.kind.label}
            </div>
            {kinds.map((kind) => (
              <div key={kind.name} className="flex items-center gap-2 px-1 py-1 text-[10px]">
                <span className="flex-1">{kind.name}</span>
                {layout.levels.kind.show_counts !== false ? (
                  <span className="rounded bg-secondary px-1.5 py-0.5 text-[8px]">
                    {kind.count}
                  </span>
                ) : null}
                <span className="text-muted-foreground/50">›</span>
              </div>
            ))}
          </div>
        ) : null}

        {filters.length > 0 ? (
          <div className="mb-2 flex flex-col gap-1">
            {filters.map((filter) => (
              <PreviewFilter
                key={filter.key}
                label={filter.label}
                values={filter.values}
                display={filter.display}
              />
            ))}
          </div>
        ) : null}

        {[
          ["10uF 0603 X7R 25V", "Murata · 0603", "25V · 10% · X7R"],
          ["1uF 0805 X7R 50V", "TDK · 0805", "50V · 10% · X7R"],
        ].map(([name, meta, values]) => (
          <div key={name} className="flex items-center gap-2 px-1 py-1.5">
            <div className="min-w-0 flex-1">
              <div className="truncate text-[10px] font-medium">{name}</div>
              <div className="truncate text-[9px] text-muted-foreground">{meta}</div>
              <div className="truncate text-[9px] text-muted-foreground/80">{values}</div>
            </div>
            <span className="text-[10px] text-muted-foreground/50">›</span>
          </div>
        ))}
      </div>
      <div className="border-t border-border px-3 py-2 text-[7px] font-semibold uppercase tracking-wide text-muted-foreground">
        Transfer log · Loaded 120 parts
      </div>
    </div>
  );
}
