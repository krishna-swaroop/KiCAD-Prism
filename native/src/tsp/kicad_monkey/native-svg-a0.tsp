import "@typespec/json-schema";

using TypeSpec.JsonSchema;
using Wavenumber.KicadMonkey.Contracts.PlotterIrA0;

namespace Wavenumber.KicadMonkey.Contracts.NativeSvgA0;

/** Positive viewport dimension that remains exact in JavaScript. */
@minValue(1)
@maxValue(9007199254740991)
scalar NativeSvgPositiveSafeInteger extends safeint;

/** Explicit document viewport. Frozen MOD/SYM/PCB plot documents do not carry one. */
model NativeSvgViewport {
  min_x_nm: JavaScriptSafeInteger;
  min_y_nm: JavaScriptSafeInteger;
  width_nm: NativeSvgPositiveSafeInteger;
  height_nm: NativeSvgPositiveSafeInteger;
}

/** Aggregate resource ceilings for one native SVG serialization. */
model NativeSvgRenderLimits {
  max_records: uint32;
  max_operations: uint32;
  max_points: CanonicalUint64Decimal;
  max_text_bytes: CanonicalUint64Decimal;
  max_image_encoded_bytes: CanonicalUint64Decimal;
  max_block_depth: uint32;
  max_svg_elements: CanonicalUint64Decimal;
  max_render_work: CanonicalUint64Decimal;
  max_svg_bytes: CanonicalUint64Decimal;
  max_result_bytes: CanonicalUint64Decimal;
}

model NativeFootprintSvgDocument {
  kind: "footprint";
  value: FootprintPlotDocument;
}

model NativeSymbolSvgDocument {
  kind: "symbol";
  value: SymbolPlotDocument;
}

model NativeBoardSvgDocument {
  kind: "board";
  value: BoardPlotDocument;
}

model NativeSchematicSvgDocument {
  kind: "schematic";
  value: SchematicPlotDocument;
}

/** One explicitly discriminated frozen Phase-5 plot-document root. */
union NativeSvgPlotDocument {
  footprint: NativeFootprintSvgDocument,
  symbol: NativeSymbolSvgDocument,
  board: NativeBoardSvgDocument,
  schematic: NativeSchematicSvgDocument,
}

/** Strict request for deterministic, presentation-neutral base SVG. */
@jsonSchema
@id("urn:wavenumber:schema:kicad_monkey.native.svg.request:a0")
@extension("title", "Native SVG render request a0")
model NativeSvgRenderRequest {
  type: "kicad_monkey.native.svg.request";
  version: "a0";
  profile: "plotter-base-a0";
  document: NativeSvgPlotDocument;
  viewport: NativeSvgViewport;
  limits: NativeSvgRenderLimits;
}

/** Strict result for deterministic, presentation-neutral base SVG. */
@jsonSchema
@id("urn:wavenumber:schema:kicad_monkey.native.svg.result:a0")
@extension("title", "Native SVG render result a0")
model NativeSvgRenderResult {
  type: "kicad_monkey.native.svg.result";
  version: "a0";
  engine_version: string;
  profile: "plotter-base-a0";
  source_kind: "MOD" | "SYM" | "PCB" | "SCH";
  document_id: string;
  svg_utf8: string;
  svg_bytes: CanonicalUint64Decimal;
  @pattern("^[0-9a-f]{64}$")
  svg_sha256: string;
}
