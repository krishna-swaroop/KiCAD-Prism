import { BARREL_FLAGS, BARREL_WORDS } from "./analytic-pack.js";
import { ANALYTIC_OPERATION_FEATURES } from "./analytic-scene.js";
import { BARREL_INSTANCE_BYTES, BARREL_SPAN_SHIFT, BARREL_VIA } from "./analytic-shaders.js";

const PLANNED_BARREL_WORDS = BARREL_INSTANCE_BYTES / 4;

function recordLayerIds(record, copperLayers) {
  let layerIds = Array.isArray(record?.layerIds) ? record.layerIds : [];
  if (layerIds.length < 2 && record?.startLayerId != null && record?.endLayerId != null) {
    layerIds = [record.startLayerId, record.endLayerId];
  }

  if (layerIds.length < 2 && record?.layerMask != null) {
    try {
      const mask = BigInt(String(record.layerMask));
      layerIds = copperLayers
        .filter((_layer, index) => (mask & (1n << BigInt(index))) !== 0n)
        .map((layer) => layer.id);
    } catch {
      layerIds = [];
    }
  }

  return layerIds;
}

function recordIdentity(record) {
  const featureId = record?.objectFeatureId ?? record?.id;
  if (featureId != null && Number.isFinite(Number(featureId)) && Number(featureId) !== 0) {
    return `feature:${Number(featureId)}`;
  }
  const sourceUid = String(record?.sourceUid || "");
  return sourceUid ? `source:${sourceUid}` : "";
}

function mapConductorLayerIds(header, copperLayers) {
  const conductors = (header?.stack?.slices || [])
    .filter((slice) => slice.role === "conductor")
    .sort((a, b) => a.order - b.order);
  const bySliceKey = new Map();
  const byName = new Map();
  for (const layer of copperLayers || []) {
    if (layer?.sliceKey) bySliceKey.set(String(layer.sliceKey), Number(layer.id));
    if (layer?.name) byName.set(String(layer.name), Number(layer.id));
  }
  const layerIds = conductors.map((slice, index) => {
    if (slice.key && bySliceKey.has(String(slice.key))) return bySliceKey.get(String(slice.key));
    const name = String(slice.kicad_layer || slice.key || "");
    if (name && byName.has(name)) return byName.get(name);
    const fallback = copperLayers?.[index];
    return fallback != null ? Number(fallback.id) : null;
  });
  return { conductors, layerIds };
}

/**
 * Build stackup via records from an attached analytic pack's barrel records.
 *
 * Accepts either raw pack barrels (`barrelWords` at `BARREL_WORDS` stride plus
 * `pack.header` / `header`) or planned GPU barrel instances (`analytic.barrels`
 * with `BARREL_VIA` and `BARREL_SPAN_SHIFT` conductor indices). When
 * `viaOperationIds` is supplied, only operations in that set are included;
 * otherwise barrels flagged with `BARREL_VIA` are included. Unplated holes are
 * always excluded.
 */
export function analyticBarrelViaRecords(analytic, copperLayers) {
  if (!analytic || !Array.isArray(copperLayers) || copperLayers.length < 2) return [];

  const viaOperationIds = analytic.viaOperationIds instanceof Set ? analytic.viaOperationIds : null;
  const barrelWords = analytic.barrelWords;
  const records = [];

  if (barrelWords && barrelWords.length >= BARREL_WORDS) {
    const header = analytic.pack?.header || analytic.header || null;
    const { conductors, layerIds: conductorLayerIds } = mapConductorLayerIds(header, copperLayers);

    for (let index = 0; index + BARREL_WORDS <= barrelWords.length; index += BARREL_WORDS) {
      const op = barrelWords[index];
      const flags = barrelWords[index + 5];
      if ((flags & BARREL_FLAGS.unplated) !== 0) continue;
      if (viaOperationIds ? !viaOperationIds.has(op) : (flags & BARREL_VIA) === 0) continue;

      const low = Math.min(barrelWords[index + 1], barrelWords[index + 2]);
      const high = Math.max(barrelWords[index + 1], barrelWords[index + 2]);
      const spannedIds = [];

      if (conductors.length) {
        for (let i = 0; i < conductors.length; i += 1) {
          if (conductors[i].order >= low && conductors[i].order <= high && conductorLayerIds[i] != null) {
            spannedIds.push(conductorLayerIds[i]);
          }
        }
      } else {
        for (let i = low; i <= high && i < copperLayers.length; i += 1) {
          if (i >= 0 && copperLayers[i]?.id != null) spannedIds.push(Number(copperLayers[i].id));
        }
      }

      if (spannedIds.length < 2) continue;
      records.push({
        objectFeatureId: ANALYTIC_OPERATION_FEATURES + op,
        kind: "via",
        startLayerId: spannedIds[0],
        endLayerId: spannedIds[spannedIds.length - 1],
        layerIds: spannedIds,
      });
    }
    return records;
  }

  const planned = analytic.analytic?.barrels || analytic.barrels;
  if (!planned?.data || !planned.count) return [];

  const words = new Uint32Array(planned.data);
  const conductorLayers = Array.isArray(planned.layers) && planned.layers.length
    ? planned.layers
    : copperLayers.map((layer) => Number(layer.id));

  for (let index = 0; index < planned.count; index += 1) {
    const at = index * PLANNED_BARREL_WORDS;
    if (at + 12 > words.length) break;
    const op = words[at + 8];
    const topLayerId = words[at + 9];
    const bottomLayerId = words[at + 10];
    const flags = words[at + 11];
    if ((flags & BARREL_FLAGS.unplated) !== 0) continue;
    if (viaOperationIds ? !viaOperationIds.has(op) : (flags & BARREL_VIA) === 0) continue;

    const firstIdx = (flags >>> BARREL_SPAN_SHIFT) & 0x1f;
    const lastIdx = (flags >>> (BARREL_SPAN_SHIFT + 5)) & 0x1f;
    const lowIdx = Math.min(firstIdx, lastIdx);
    const highIdx = Math.max(firstIdx, lastIdx);
    const spannedIds = [];
    for (let i = lowIdx; i <= highIdx && i < conductorLayers.length; i += 1) {
      if (conductorLayers[i] != null) spannedIds.push(Number(conductorLayers[i]));
    }
    const layerIds = spannedIds.length >= 2 ? spannedIds : [topLayerId, bottomLayerId];
    if (layerIds.length < 2) continue;
    records.push({
      objectFeatureId: ANALYTIC_OPERATION_FEATURES + op,
      kind: "via",
      startLayerId: layerIds[0],
      endLayerId: layerIds[layerIds.length - 1],
      layerIds,
    });
  }

  return records;
}

export function collectStackupViaData(copperLayers, records) {
  const indexById = new Map(copperLayers.map((layer, index) => [Number(layer.id), index]));
  const layerById = new Map(copperLayers.map((layer) => [Number(layer.id), layer]));
  const spansByKey = new Map();
  const seenVias = new Set();
  const counts = { thru: 0, blind: 0, buried: 0 };

  for (const record of records) {
    const copperIds = [...new Set(recordLayerIds(record, copperLayers).map(Number))]
      .filter((id) => indexById.has(id))
      .sort((a, b) => indexById.get(a) - indexById.get(b));
    if (copperIds.length < 2) continue;

    const identity = recordIdentity(record);
    if (identity) {
      if (seenVias.has(identity)) continue;
      seenVias.add(identity);
    }

    const startId = copperIds[0];
    const endId = copperIds[copperIds.length - 1];
    const startIndex = indexById.get(startId);
    const endIndex = indexById.get(endId);
    const reachesTop = startIndex === 0;
    const reachesBottom = endIndex === copperLayers.length - 1;
    const type = reachesTop && reachesBottom ? "thru" : reachesTop || reachesBottom ? "blind" : "buried";
    counts[type] += 1;

    const key = `${startId}:${endId}:${type}`;
    const existing = spansByKey.get(key);
    if (existing) {
      existing.count += 1;
      continue;
    }
    spansByKey.set(key, {
      startId,
      endId,
      startName: layerById.get(startId)?.name || String(startId),
      endName: layerById.get(endId)?.name || String(endId),
      startIndex,
      endIndex,
      type,
      count: 1,
    });
  }

  return { counts, spans: [...spansByKey.values()] };
}
