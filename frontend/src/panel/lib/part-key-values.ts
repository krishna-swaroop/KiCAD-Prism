import type { PanelComponent } from "@/panel/lib/panel-api";

/** The custom fields worth showing at a glance, in reading order. */
const KEY_FIELDS: readonly { key: string; unit?: string }[] = [
  { key: "voltage", unit: "V" },
  { key: "tolerance" },
  { key: "dielectric" },
  { key: "power_dissipation_w", unit: "W" },
  { key: "temp_max_c", unit: "°C" },
];

const MAX_VALUES = 3;

function withUnit(text: string, unit?: string): string {
  if (!unit || /[a-zA-Z%°]/.test(text)) return text;
  return `${text}${unit}`;
}

/**
 * A short line of key values from the component's custom fields, e.g.
 * ``50V · 10% · X7R``. Empty when the component has none of them.
 */
export function partKeyValues(
  component: Pick<PanelComponent, "extra_fields">,
): string {
  const fields = component.extra_fields;
  if (!fields) return "";
  const values: string[] = [];
  for (const { key, unit } of KEY_FIELDS) {
    const raw = fields[key];
    if (raw === undefined || raw === null) continue;
    const text = String(raw).trim();
    if (!text || text === "—" || text === "-") continue;
    values.push(withUnit(text, unit));
    if (values.length === MAX_VALUES) break;
  }
  return values.join(" · ");
}
