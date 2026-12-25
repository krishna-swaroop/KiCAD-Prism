import { unionLayers } from "./comparison-change-facts";
import { kindsWith } from "./comparison-change-kinds";
import type { ComparisonPresentationMode } from "./comparison-url";
import type { ChangeItem } from "./types";

export type ComparisonPresentationRecommendation = {
    mode: ComparisonPresentationMode;
    rule: string;
};

const SPATIAL_REASONS = new Set([
    "moved",
    "rotated",
    "mirrored",
    "layer-changed",
    "re-pathed",
]);

const COMPONENT_FIELD_REASONS = new Set([
    "symbol-fields-changed",
    "properties-changed",
    "dnp-changed",
    "renamed",
]);

const SCHEMATIC_EXACT_OBJECTS = kindsWith("schematic-exact");

const SCHEMATIC_NET_OBJECTS = kindsWith("schematic-net");

const PCB_FABRICATION_OBJECTS = kindsWith("fabrication");

const DOCUMENTATION_OBJECTS = kindsWith("documentation");

const PCB_GRAPHIC_OBJECTS = kindsWith("pcb-graphic");

const PCB_REVIEW_LAYER_SUFFIXES = [
    ".Cu",
    ".Mask",
    ".Paste",
    ".SilkS",
    ".Fab",
    ".CrtYd",
    ".Adhes",
];

function hasAny(values: Iterable<string>, expected: ReadonlySet<string>): boolean {
    for (const value of values) {
        if (expected.has(value)) return true;
    }
    return false;
}

function objectKinds(change: ChangeItem): Set<string> {
    const kinds = new Set<string>();
    for (const value of [
        change.objectKind,
        ...(change.details.targets ?? []).flatMap((target) => [
            target.kind,
            target.role,
        ]),
    ]) {
        if (value) kinds.add(String(value).toLocaleLowerCase());
    }
    if (!kinds.size && change.category === "components") {
        kinds.add(change.domain === "pcb" ? "footprint" : "symbol");
    }
    return kinds;
}

function isFabricationLayer(layer: string): boolean {
    const folded = layer.toLocaleLowerCase();
    return folded === "edge.cuts"
        || folded === "margin"
        || PCB_REVIEW_LAYER_SUFFIXES.some((suffix) =>
            folded.endsWith(suffix.toLocaleLowerCase())
        );
}

/**
 * Everything a rule is allowed to ask about a change, derived once.
 *
 * Both domains asked the same questions of the same change and each derived the
 * answers itself. Deriving them here means a rule is a predicate over settled
 * facts rather than a place that can compute `kinds` slightly differently from
 * its neighbour.
 */
type PolicyFacts = {
    change: ChangeItem;
    kinds: Set<string>;
    reasons: Set<string>;
    /** The change moved, rotated, mirrored, re-pathed, or changed layer. */
    spatial: boolean;
    hasFields: boolean;
    /** `#PWR`/`#FLG` reference: a power symbol, reviewed as connectivity. */
    powerSymbol: boolean;
    /** Any layer that a fabricator builds from, rather than reads. */
    fabricationLayer: boolean;
};

/**
 * One row of the policy.
 *
 * `rule` is the stable id quoted in `docs/design-comparison/
 * reviewer-presentation-policy.md`; keeping the tables below in the doc's order
 * is what makes the two diffable against each other.
 */
type PolicyRule = {
    rule: string;
    mode: ComparisonPresentationMode;
    when: (facts: PolicyFacts) => boolean;
};

/** Terminal row: every table ends in one so evaluation always resolves. */
const ALWAYS = () => true;

function policyFacts(change: ChangeItem): PolicyFacts {
    const reasons = new Set<string>(change.reasons ?? []);
    return {
        change,
        reasons,
        kinds: objectKinds(change),
        spatial: hasAny(reasons, SPATIAL_REASONS),
        hasFields: Object.keys(change.fields ?? {}).length > 0,
        powerSymbol: /^#(?:PWR|FLG)/i.test(change.reference ?? change.label),
        fabricationLayer: unionLayers(change).some(isFabricationLayer),
    };
}

/** A change whose only edits are BOM/field values, with no geometry or library move. */
function isFieldOnlyComponentEdit({ reasons, spatial, hasFields }: PolicyFacts): boolean {
    return hasFields
        && !spatial
        && !reasons.has("lib-changed")
        && [...reasons].every((reason) => COMPONENT_FIELD_REASONS.has(reason));
}

function isComponentLike({ change, kinds }: PolicyFacts): boolean {
    return change.category === "components"
        || change.category === "symbols"
        || kinds.has("symbol");
}

function isSchematicGraphic({ change, kinds }: PolicyFacts): boolean {
    return kinds.has("graphic") || change.category === "graphics";
}

function isSchematicNet({ change, kinds }: PolicyFacts): boolean {
    return hasAny(kinds, SCHEMATIC_NET_OBJECTS) || change.category === "nets";
}

function isPcbGraphic({ change, kinds }: PolicyFacts): boolean {
    return hasAny(kinds, DOCUMENTATION_OBJECTS)
        || hasAny(kinds, PCB_GRAPHIC_OBJECTS)
        || change.category === "graphics";
}

/** Applies whatever the domain, and so evaluated before either table. */
const COMMON_RULES: PolicyRule[] = [
    {
        rule: "structured-rule",
        mode: "old-new",
        when: ({ change }) =>
            Boolean(change.details?.reviewOnly) || change.category === "rules",
    },
];

const SCHEMATIC_RULES: PolicyRule[] = [
    {
        rule: "schematic-documentation",
        mode: "old-new",
        when: ({ change, kinds }) =>
            hasAny(kinds, DOCUMENTATION_OBJECTS) || change.category === "text",
    },
    {
        rule: "schematic-electrical-exact",
        mode: "side-by-side",
        when: ({ kinds, reasons, powerSymbol }) =>
            powerSymbol
            || reasons.has("connectivity-changed")
            || reasons.has("instance-replaced")
            || reasons.has("instance-count-changed")
            || reasons.has("sheet-changed")
            || reasons.has("bus-membership-changed")
            || hasAny(kinds, SCHEMATIC_EXACT_OBJECTS),
    },
    // The three component rows share a guard and are ordered add/remove →
    // field-only → everything else, matching the nesting they replaced.
    {
        rule: "schematic-component-add-remove",
        mode: "composite",
        when: (facts) => isComponentLike(facts) && facts.change.kind !== "changed",
    },
    {
        rule: "schematic-component-fields",
        mode: "old-new",
        when: (facts) => isComponentLike(facts) && isFieldOnlyComponentEdit(facts),
    },
    {
        rule: "schematic-component-geometry",
        mode: "side-by-side",
        when: isComponentLike,
    },
    {
        rule: "schematic-net-rename",
        mode: "side-by-side",
        when: ({ reasons }) => reasons.has("net-renamed") && reasons.size === 1,
    },
    {
        rule: "schematic-graphic-geometry",
        mode: "side-by-side",
        when: (facts) => isSchematicGraphic(facts) && facts.spatial,
    },
    {
        rule: "schematic-graphic-content",
        mode: "old-new",
        when: isSchematicGraphic,
    },
    {
        rule: "schematic-net-geometry",
        mode: "side-by-side",
        when: (facts) => isSchematicNet(facts) && facts.change.kind === "changed",
    },
    {
        rule: "schematic-net-add-remove",
        mode: "composite",
        when: isSchematicNet,
    },
    {
        rule: "schematic-modified-fallback",
        mode: "side-by-side",
        when: ({ change }) => change.kind === "changed",
    },
    {
        rule: "schematic-add-remove-fallback",
        mode: "composite",
        when: ALWAYS,
    },
];

const PCB_RULES: PolicyRule[] = [
    {
        rule: "pcb-net-class",
        mode: "old-new",
        when: ({ kinds }) =>
            kinds.has("net-class") || kinds.has("net-class-assignment"),
    },
    {
        rule: "pcb-group",
        mode: "composite",
        when: ({ change, kinds }) =>
            kinds.has("group") && change.classification === "secondary",
    },
    {
        rule: "pcb-fabrication-graphic",
        mode: "side-by-side",
        when: (facts) =>
            isPcbGraphic(facts) && (facts.fabricationLayer || facts.spatial),
    },
    {
        rule: "pcb-documentation-graphic",
        mode: "old-new",
        when: isPcbGraphic,
    },
    // A pure addition or removal has nothing to compare against: one pane
    // would be empty, and half the width would go to proving an absence that
    // the composite scene states in place, in board context, with its status
    // colour. Side-by-side earns its cost only when both revisions hold
    // geometry for the same object.
    {
        rule: "pcb-one-sided",
        mode: "composite",
        when: ({ change, reasons }) =>
            (change.kind === "added" || change.kind === "removed")
            && !reasons.has("net-changed")
            && !reasons.has("moved")
            && !reasons.has("layer-changed"),
    },
    {
        rule: "pcb-fabrication-object",
        mode: "side-by-side",
        when: ({ change, kinds, reasons }) =>
            hasAny(kinds, PCB_FABRICATION_OBJECTS)
            || change.category === "components"
            || change.category === "zones"
            || change.category === "nets"
            || Boolean(change.net)
            || reasons.has("net-changed")
            || reasons.has("content-changed"),
    },
    {
        rule: "pcb-modified-fallback",
        mode: "side-by-side",
        when: ({ change }) => change.kind === "changed",
    },
    {
        rule: "pcb-add-remove-fallback",
        mode: "composite",
        when: ALWAYS,
    },
];

export function recommendPresentationForChange(
    change: ChangeItem,
): ComparisonPresentationRecommendation {
    const facts = policyFacts(change);
    const domainRules = change.domain === "pcb" ? PCB_RULES : SCHEMATIC_RULES;
    // Both domain tables end in an unconditional rule, so a match is certain.
    const { mode, rule } = [...COMMON_RULES, ...domainRules].find((row) => row.when(facts))!;
    return { mode, rule };
}

export function recommendPresentationForChanges(
    changes: ChangeItem[],
): ComparisonPresentationRecommendation {
    if (!changes.length) {
        return { mode: "composite", rule: "overview" };
    }
    const schematicReferences = new Set(
        changes.flatMap((change) => (
            change.domain === "schematic" && change.reference
                ? [change.reference]
                : []
        )),
    );
    const pages = new Set(changes.flatMap((change) => [
        change.page,
        change.base?.documentPath,
        change.head?.documentPath,
    ]).filter(Boolean));
    if (
        schematicReferences.size === 1
        && pages.size > 1
        && changes.some((change) => change.kind === "added")
        && changes.some((change) => change.kind === "removed")
    ) {
        return { mode: "side-by-side", rule: "group:schematic-cross-sheet-relocation" };
    }
    const recommendations = changes.map(recommendPresentationForChange);
    const selected = recommendations.find((item) => item.mode === "side-by-side")
        ?? recommendations.find((item) => item.mode === "old-new")
        ?? recommendations[0]!;
    if (changes.length === 1) return selected;
    return { ...selected, rule: `group:${selected.rule}` };
}

/** Recommendation for a whole tab when the differences queue has no selection. */
export function recommendPresentationForTab(
    tab: string,
    changes: ChangeItem[],
): ComparisonPresentationRecommendation {
    if (tab === "fabrication") {
        return { mode: "side-by-side", rule: "tab:fabrication" };
    }
    return recommendPresentationForChanges(changes);
}
