var te=class{__destroy_into_raw(){let t=this.__wbg_ptr;return this.__wbg_ptr=0,Ie.unregister(this),t}free(){let t=this.__destroy_into_raw();u.__wbg_analyticpack_free(t,0)}barrelRecords(){let t=u.analyticpack_barrelRecords(this.__wbg_ptr);return ie.__wrap(t)}bindingJson(t){let r,n;try{let o=u.analyticpack_bindingJson(this.__wbg_ptr,t);var a=o[0],s=o[1];if(o[3])throw a=0,s=0,we(o[2]);return r=a,n=s,ce(a,s)}finally{u.__wbindgen_free(r,n,1)}}headerJson(){let t,r;try{let s=u.analyticpack_headerJson(this.__wbg_ptr);var n=s[0],a=s[1];if(s[3])throw n=0,a=0,we(s[2]);return t=n,r=a,ce(n,a)}finally{u.__wbindgen_free(t,r,1)}}lowerSlice(t,r){let n=at(t,u.__wbindgen_malloc,u.__wbindgen_realloc),a=fe,s=u.analyticpack_lowerSlice(this.__wbg_ptr,n,a,r);if(s[2])throw we(s[1]);return le.__wrap(s[0])}constructor(t){let r=nt(t,u.__wbindgen_malloc),n=fe,a=u.analyticpack_new(r,n);if(a[2])throw we(a[1]);return this.__wbg_ptr=a[0],Ie.register(this,this.__wbg_ptr,this),this}operationNetIndices(t){let r=u.analyticpack_operationNetIndices(this.__wbg_ptr,t);var n=j(r[0],r[1]).slice();return u.__wbindgen_free(r[0],r[1]*4,4),n}};Symbol.dispose&&(te.prototype[Symbol.dispose]=te.prototype.free);var ie=class e{static __wrap(t){let r=Object.create(e.prototype);return r.__wbg_ptr=t,Re.register(r,r.__wbg_ptr,r),r}__destroy_into_raw(){let t=this.__wbg_ptr;return this.__wbg_ptr=0,Re.unregister(this),t}free(){let t=this.__destroy_into_raw();u.__wbg_barrelrecords_free(t,0)}floats(){let t=u.barrelrecords_floats(this.__wbg_ptr);var r=ve(t[0],t[1]).slice();return u.__wbindgen_free(t[0],t[1]*4,4),r}skipped(){return u.barrelrecords_skipped(this.__wbg_ptr)>>>0}words(){let t=u.barrelrecords_words(this.__wbg_ptr);var r=j(t[0],t[1]).slice();return u.__wbindgen_free(t[0],t[1]*4,4),r}};Symbol.dispose&&(ie.prototype[Symbol.dispose]=ie.prototype.free);var le=class e{static __wrap(t){let r=Object.create(e.prototype);return r.__wbg_ptr=t,De.register(r,r.__wbg_ptr,r),r}__destroy_into_raw(){let t=this.__wbg_ptr;return this.__wbg_ptr=0,De.unregister(this),t}free(){let t=this.__destroy_into_raw();u.__wbg_loweredslicerecords_free(t,0)}batches(){let t=u.loweredslicerecords_batches(this.__wbg_ptr);var r=j(t[0],t[1]).slice();return u.__wbindgen_free(t[0],t[1]*4,4),r}contourEdgeOperations(){let t=u.loweredslicerecords_contourEdgeOperations(this.__wbg_ptr);var r=j(t[0],t[1]).slice();return u.__wbindgen_free(t[0],t[1]*4,4),r}contourEdges(){let t=u.loweredslicerecords_contourEdges(this.__wbg_ptr);var r=ve(t[0],t[1]).slice();return u.__wbindgen_free(t[0],t[1]*4,4),r}covers(){let t=u.loweredslicerecords_covers(this.__wbg_ptr);var r=j(t[0],t[1]).slice();return u.__wbindgen_free(t[0],t[1]*4,4),r}cutIndices(){let t=u.loweredslicerecords_cutIndices(this.__wbg_ptr);var r=j(t[0],t[1]).slice();return u.__wbindgen_free(t[0],t[1]*4,4),r}edgeCuts(){let t=u.loweredslicerecords_edgeCuts(this.__wbg_ptr);var r=j(t[0],t[1]).slice();return u.__wbindgen_free(t[0],t[1]*4,4),r}fanVertices(){let t=u.loweredslicerecords_fanVertices(this.__wbg_ptr);var r=ve(t[0],t[1]).slice();return u.__wbindgen_free(t[0],t[1]*4,4),r}outlineEdges(){let t=u.loweredslicerecords_outlineEdges(this.__wbg_ptr);var r=ve(t[0],t[1]).slice();return u.__wbindgen_free(t[0],t[1]*4,4),r}outlineShapes(){let t=u.loweredslicerecords_outlineShapes(this.__wbg_ptr);var r=j(t[0],t[1]).slice();return u.__wbindgen_free(t[0],t[1]*4,4),r}shapeCuts(){let t=u.loweredslicerecords_shapeCuts(this.__wbg_ptr);var r=j(t[0],t[1]).slice();return u.__wbindgen_free(t[0],t[1]*4,4),r}shapes(){let t=u.loweredslicerecords_shapes(this.__wbg_ptr);var r=j(t[0],t[1]).slice();return u.__wbindgen_free(t[0],t[1]*4,4),r}statsJson(){let t,r;try{let n=u.loweredslicerecords_statsJson(this.__wbg_ptr);return t=n[0],r=n[1],ce(n[0],n[1])}finally{u.__wbindgen_free(t,r,1)}}subtractShapes(){return u.loweredslicerecords_subtractShapes(this.__wbg_ptr)>>>0}};Symbol.dispose&&(le.prototype[Symbol.dispose]=le.prototype.free);function et(){return{__proto__:null,"./prism_kicad_analytic_bg.js":{__proto__:null,__wbg___wbindgen_throw_bb96b2010945f0bc:function(t,r){throw new Error(ce(t,r))},__wbindgen_cast_0000000000000001:function(t,r){return ce(t,r)},__wbindgen_init_externref_table:function(){let t=u.__wbindgen_externrefs,r=t.grow(4);t.set(0,void 0),t.set(r+0,void 0),t.set(r+1,null),t.set(r+2,!0),t.set(r+3,!1)}}}}var Ie=typeof FinalizationRegistry>"u"?{register:()=>{},unregister:()=>{}}:new FinalizationRegistry(e=>u.__wbg_analyticpack_free(e,1)),Re=typeof FinalizationRegistry>"u"?{register:()=>{},unregister:()=>{}}:new FinalizationRegistry(e=>u.__wbg_barrelrecords_free(e,1)),De=typeof FinalizationRegistry>"u"?{register:()=>{},unregister:()=>{}}:new FinalizationRegistry(e=>u.__wbg_loweredslicerecords_free(e,1));function ve(e,t){return e=e>>>0,tt().subarray(e/4,e/4+t)}function j(e,t){return e=e>>>0,rt().subarray(e/4,e/4+t)}var re=null;function tt(){return(re===null||re.byteLength===0)&&(re=new Float32Array(u.memory.buffer)),re}function ce(e,t){return st(e>>>0,t)}var ne=null;function rt(){return(ne===null||ne.byteLength===0)&&(ne=new Uint32Array(u.memory.buffer)),ne}var ae=null;function oe(){return(ae===null||ae.byteLength===0)&&(ae=new Uint8Array(u.memory.buffer)),ae}function nt(e,t){let r=t(e.length*1,1)>>>0;return oe().set(e,r/1),fe=e.length,r}function at(e,t,r){if(r===void 0){let c=se.encode(e),p=t(c.length,1)>>>0;return oe().subarray(p,p+c.length).set(c),fe=c.length,p}let n=e.length,a=t(n,1)>>>0,s=oe(),o=0;for(;o<n;o++){let c=e.charCodeAt(o);if(c>127)break;s[a+o]=c}if(o!==n){o!==0&&(e=e.slice(o)),a=r(a,n,n=o+e.length*3,1)>>>0;let c=oe().subarray(a+o,a+n),p=se.encodeInto(e,c);o+=p.written,a=r(a,n,o,1)>>>0}return fe=o,a}function we(e){let t=u.__wbindgen_externrefs.get(e);return u.__externref_table_dealloc(e),t}var ge=new TextDecoder("utf-8",{ignoreBOM:!0,fatal:!0});ge.decode();var ot=2146435072,Se=0;function st(e,t){return Se+=t,Se>=ot&&(ge=new TextDecoder("utf-8",{ignoreBOM:!0,fatal:!0}),ge.decode(),Se=t),ge.decode(oe().subarray(e,e+t))}var se=new TextEncoder;"encodeInto"in se||(se.encodeInto=function(e,t){let r=se.encode(e);return t.set(r),{read:e.length,written:r.length}});var fe=0,it,lt,u;function ct(e,t){return lt=e,u=e.exports,it=t,re=null,ne=null,ae=null,u.__wbindgen_start(),u}async function ft(e,t){if(typeof Response=="function"&&e instanceof Response){if(!e.ok)throw new Error(`failed to fetch Wasm: ${e.status} ${e.statusText} fetching '${e.url}'`);if(typeof WebAssembly.instantiateStreaming=="function")try{return await WebAssembly.instantiateStreaming(e,t)}catch(a){if(r(e.type)&&e.headers.get("Content-Type")!=="application/wasm")console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n",a);else throw a}let n=await e.arrayBuffer();return await WebAssembly.instantiate(n,t)}else{let n=await WebAssembly.instantiate(e,t);return n instanceof WebAssembly.Instance?{instance:n,module:e}:n}function r(n){switch(n){case"basic":case"cors":case"default":return!0}return!1}}async function Oe(e){if(u!==void 0)return u;e!==void 0&&(Object.getPrototypeOf(e)===Object.prototype?{module_or_path:e}=e:console.warn("using deprecated parameters for the initialization function; pass a single object instead")),e===void 0&&(e=new URL("prism_kicad_analytic_bg.wasm",import.meta.url));let t=et();(typeof e=="string"||typeof Request=="function"&&e instanceof Request||typeof URL=="function"&&e instanceof URL)&&(e=fetch(e));let{instance:r,module:n}=await ft(await e,t);return ct(r,n)}var Ce=e=>`
struct Palette {
  ramps: array<vec4f, 512>,
  outline: vec4f,
};
@group(0) @binding(${e}) var<uniform> palette: Palette;
fn ramp(t: f32, which: u32) -> vec3f {
  let x = clamp(t, 0.0, 1.0) * 255.0;
  let i = u32(floor(x));
  let j = min(i + 1u, 255u);
  return mix(palette.ramps[which * 256u + i].rgb, palette.ramps[which * 256u + j].rgb, x - floor(x));
}
fn fieldColor(t: f32) -> vec3f {
  return ramp(t, 0u);
}
`,dt=Object.freeze([.231,.51,.965]),Ne=`const LIT_NET = vec3f(${dt.join(", ")});
fn litColor(net: u32) -> vec3f {
  if (net != 0u && net < arrayLength(&netMask)) {
    let packed = netMask[net];
    if ((packed >> 24u) != 0u) {
      return vec3f(f32((packed >> 16u) & 255u), f32((packed >> 8u) & 255u), f32(packed & 255u)) / 255.0;
    }
  }
  return LIT_NET;
}`,zt=`
struct Globals {
  viewProjection: mat4x4f,
  activeNet: u32,
  selectedLayer: u32,
  time: f32,
  hasHighlight: f32,
  selectedFeature: u32,
  padding0: u32,
  padding1: u32,
  padding2: u32,
  lightDirection: vec4f,
};
struct Slice {
  color: vec4f,
  z: f32,
  overlay: u32,
  fieldOn: u32,
  // 1: copper off the lit nets is not drawn (net isolation, or inner copper
  // shown only where lit); 2: the layer is copper (it glows with its nets).
  netMode: u32,
  fieldOrigin: vec2f,
  // Cell pitch along board X and Y (mm); a grid's two pitches may differ.
  fieldPitch: vec2f,
  fieldSize: vec2u,
  padding2: vec2u,
  range: vec2f,
  padding3: vec2f,
  clearBounds: vec4f,
  // The layer's material: metallic, roughness, the face normal's z, and 1
  // for copper (which dims while a net is lit).
  material: vec4f,
  // The slab's bottom and top heights (world metres, exploded offset in).
  slab: vec2f,
  // How many of the slice's shapes subtract (they come first).
  subtracts: u32,
  // Millimetres the shapes grow by (a conformal coat's footprint), else 0.
  dilate: f32,
  // The camera in homogeneous world coordinates: a point (w = 1) for a
  // perspective view, the view direction (w = 0) for an orthographic one.
  eye: vec4f,
  // The board clip (V2a): the board body's top face, top-down, in board
  // millimetres. clipOn is 0 for the board body itself and when there is none.
  clipOrigin: vec2f,
  clipPitch: vec2f,
  clipSize: vec2u,
  clipOn: u32,
  clipPad: u32,
  // The 2D view: where the slice's layer lies in the layer grid (world
  // metres, added to x and y); zero in 3D.
  flatShift: vec2f,
  flatPad: vec2f,
};
@group(0) @binding(0) var<uniform> globals: Globals;
@group(0) @binding(1) var<uniform> slice: Slice;
@group(0) @binding(2) var<storage, read> shapes: array<u32>;
@group(0) @binding(3) var<storage, read> covers: array<u32>;
@group(0) @binding(4) var<storage, read> values: array<f32>;
@group(0) @binding(5) var field: texture_2d<f32>;
@group(0) @binding(6) var<storage, read> nets: array<u32>;
@group(0) @binding(7) var<storage, read> netMask: array<u32>;
@group(0) @binding(8) var<storage, read> edges: array<u32>;
// Per add shape a (first, count) range of hole records, then the records.
@group(0) @binding(9) var<storage, read> cuts: array<u32>;
@group(0) @binding(11) var boardClip: texture_2d<u32>;

// KiCad's 3D view draws nothing beyond the board's outline: copper, mask,
// paste or silkscreen there (text off the edge, a fab table) is discarded. A
// texel next to the board counts as board, so edge and drill features stay.
fn outsideBoard(board: vec2f) -> bool {
  if (slice.clipOn == 0u) { return false; }
  let cell = vec2i(floor((board - slice.clipOrigin) / slice.clipPitch));
  let size = vec2i(slice.clipSize);
  // The mask comes dilated by that texel (dilateClip): one lookup.
  return !(all(cell >= vec2i(0)) && all(cell < size) && textureLoad(boardClip, cell, 0).x != 0u);
}
fn worldOutsideBoard(world: vec3f) -> bool { return outsideBoard(vec2f(world.x * 1000.0, -world.y * 1000.0)); }

const SHAPE_WORDS = 20u;
const COVER_WORDS = 6u;
const EDGE_WORDS = 7u;
const EDGE_SKIRT = 1073741824u;
const PICK_TAG = ${2147483648}u;
const TAU = 6.283185307179586;
// Off the clip volume: a culled quad draws nothing.
const CULLED = vec4f(0.0, 0.0, 2.0, 1.0);
${Ne}

const ABSENT = 3e38;
fn present(value: f32) -> bool { return value < 1e38; }
fn word(record: u32, index: u32) -> u32 { return shapes[record * SHAPE_WORDS + index]; }
fn fword(record: u32, index: u32) -> f32 { return bitcast<f32>(word(record, index)); }
fn coverWord(record: u32, index: u32) -> u32 { return covers[record * COVER_WORDS + index]; }

// Two triangles over the unit square.
fn corner(index: u32) -> vec2f {
  var corners = array<vec2f, 6>(vec2f(0.0, 0.0), vec2f(1.0, 0.0), vec2f(0.0, 1.0),
    vec2f(0.0, 1.0), vec2f(1.0, 0.0), vec2f(1.0, 1.0));
  return corners[index];
}

// Board millimetres (KiCad frame, Y down) to clip space; the viewer's world
// is metres with Y up.
fn clip(board: vec2f) -> vec4f {
  return globals.viewProjection * vec4f(board.x * 0.001 + slice.flatShift.x, -board.y * 0.001 + slice.flatShift.y, slice.z, 1.0);
}

fn sdBox(p: vec2f, half: vec2f) -> f32 {
  let d = abs(p) - half;
  return length(max(d, vec2f(0.0))) + min(max(d.x, d.y), 0.0);
}

fn sdSegment(p: vec2f, a: vec2f, b: vec2f) -> f32 {
  let pa = p - a;
  let ba = b - a;
  let h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-12), 0.0, 1.0);
  return length(pa - ba * h);
}

fn sdFlatSegment(p: vec2f, a: vec2f, b: vec2f, half: f32) -> f32 {
  let span = b - a;
  let len = length(span);
  let along = span / max(len, 1e-12);
  let q = p - (a + b) * 0.5;
  return sdBox(vec2f(dot(q, along), dot(q, vec2f(-along.y, along.x))), vec2f(len * 0.5, half));
}

// KiCad pad corners: top left 1, top right 2, bottom left 4, bottom right 8 (Y down).
fn sdPadBox(p: vec2f, half: vec2f, radius: f32, chamfer: f32, corners: u32) -> f32 {
  let left = p.x < 0.0;
  let top = p.y < 0.0;
  let bit = select(select(8u, 4u, left), select(2u, 1u, left), top);
  let a = abs(p);
  if ((corners & bit) != 0u && chamfer > 0.0) {
    let cut = (a.x + a.y - (half.x + half.y - chamfer)) * 0.7071067811865476;
    return max(sdBox(p, half), cut);
  }
  let r = min(radius, min(half.x, half.y));
  let d = a - half + vec2f(r);
  return length(max(d, vec2f(0.0))) + min(max(d.x, d.y), 0.0) - r;
}

fn sdQuad(p: vec2f, v: array<vec2f, 4>) -> f32 {
  var d = dot(p - v[0], p - v[0]);
  var s = 1.0;
  for (var i = 0u; i < 4u; i = i + 1u) {
    let j = (i + 3u) % 4u;
    let e = v[j] - v[i];
    let w = p - v[i];
    let b = w - e * clamp(dot(w, e) / dot(e, e), 0.0, 1.0);
    d = min(d, dot(b, b));
    let c = vec3<bool>((p.y >= v[i].y), (p.y < v[j].y), (e.x * w.y > e.y * w.x));
    if (all(c) || all(!c)) { s = -s; }
  }
  return s * sqrt(d);
}

fn sdArcPrecomputed(p: vec2f, center: vec2f, radius: f32, start: f32, sweep: f32, half: f32, endA: vec2f, endB: vec2f) -> f32 {
  let q = p - center;
  let angle = atan2(q.y, q.x);
  var t = select(start - angle, angle - start, sweep >= 0.0);
  t = t - TAU * floor(t / TAU);
  if (t <= abs(sweep)) {
    return abs(length(q) - radius) - half;
  }
  return min(length(p - endA), length(p - endB)) - half;
}

struct ShapeParams {
  kind: u32,
  corners: u32,
  a: vec2f,
  b: vec2f,
  c: f32,
  d: f32,
  expand: f32,
  aux0: vec2f,
  aux1: vec2f,
};

// Load a shape record once into registers and precompute per-kind invariants
// so 4x MSAA coverage and 48-step wall raymarching avoid repeated storage reads
// and redundant vector/trig setup.
fn loadShape(r: u32) -> ShapeParams {
  var s: ShapeParams;
  s.kind = word(r, 0u);
  s.corners = (word(r, 2u) >> 8u) & 15u;
  s.a = vec2f(fword(r, 14u), fword(r, 15u));
  s.b = vec2f(fword(r, 16u), fword(r, 17u));
  s.c = fword(r, 18u);
  s.d = fword(r, 19u);
  s.expand = fword(r, 3u);
  s.aux0 = vec2f(0.0);
  s.aux1 = vec2f(0.0);
  if (s.kind == 4u) {
    let ba = s.b - s.a;
    s.aux0 = ba;
    s.aux1 = vec2f(1.0 / max(dot(ba, ba), 1e-12), 0.0);
  } else if (s.kind == 5u) {
    let span = s.b - s.a;
    let len = length(span);
    s.aux0 = (s.a + s.b) * 0.5;
    s.aux1 = span / max(len, 1e-12);
    s.d = len * 0.5;
  } else if (s.kind == 6u) {
    s.aux0 = s.a + s.b.x * vec2f(cos(s.b.y), sin(s.b.y));
    s.aux1 = s.a + s.b.x * vec2f(cos(s.b.y + s.c), sin(s.b.y + s.c));
  }
  return s;
}

fn evalShape(s: ShapeParams, p: vec2f) -> f32 {
  var distance = 1e30;
  switch s.kind {
    case 1u: {
      let length_ = length(p - s.a);
      distance = length_ - s.b.x;
      if (s.b.y > 0.0) { distance = max(distance, s.b.y - length_); }
    }
    case 2u: {
      distance = sdPadBox(p - s.a, s.b, s.c, s.d, s.corners);
    }
    case 3u: {
      let q = p - s.a;
      let v = array<vec2f, 4>(
        vec2f(-s.b.x + s.d, -s.b.y - s.c), vec2f(s.b.x - s.d, -s.b.y + s.c),
        vec2f(s.b.x + s.d, s.b.y - s.c), vec2f(-s.b.x - s.d, s.b.y + s.c));
      distance = sdQuad(q, v);
    }
    case 4u: {
      let pa = p - s.a;
      let h = clamp(dot(pa, s.aux0) * s.aux1.x, 0.0, 1.0);
      distance = length(pa - s.aux0 * h) - s.c;
    }
    case 5u: {
      let q = p - s.aux0;
      distance = sdBox(vec2f(dot(q, s.aux1), dot(q, vec2f(-s.aux1.y, s.aux1.x))), vec2f(s.d, s.c));
    }
    case 6u: {
      distance = sdArcPrecomputed(p, s.a, s.b.x, s.b.y, s.c, s.d, s.aux0, s.aux1);
    }
    default: {}
  }
  return distance - s.expand;
}

fn shapeDistance(r: u32, p: vec2f) -> f32 {
  return evalShape(loadShape(r), p);
}

${Ce(10)}
fn normalized(value: f32) -> f32 {
  let span = slice.range.y - slice.range.x;
  return select(0.5, (value - slice.range.x) / span, abs(span) > 1e-30);
}

fn fieldAt(texel: vec2i) -> f32 {
  let size = vec2i(slice.fieldSize);
  if (any(texel < vec2i(0)) || any(texel >= size)) { return ABSENT; }
  return textureLoad(field, texel, 0).r;
}

// Bilinear inside the raster; nearest where a neighbour holds no value.
fn sampleField(board: vec2f) -> f32 {
  let uv = (board - slice.fieldOrigin) / slice.fieldPitch - vec2f(0.5);
  let base = vec2i(floor(uv));
  let f = fract(uv);
  let s00 = fieldAt(base);
  let s10 = fieldAt(base + vec2i(1, 0));
  let s01 = fieldAt(base + vec2i(0, 1));
  let s11 = fieldAt(base + vec2i(1, 1));
  if (present(s00) && present(s10) && present(s01) && present(s11)) {
    return mix(mix(s00, s10, f.x), mix(s01, s11, f.x), f.y);
  }
  return fieldAt(vec2i(floor(uv + vec2f(0.5))));
}

fn aces(color: vec3f) -> vec3f {
  return clamp((color * (2.51 * color + 0.03)) / (color * (2.43 * color + 0.59) + 0.14), vec3f(0.0), vec3f(1.0));
}

fn netOf(operation: u32) -> u32 {
  return select(0u, nets[operation], operation < arrayLength(&nets));
}
// A net is lit when it is the active one or emphasised (the mesh's rule).
fn netLit(net: u32) -> bool {
  let emphasised = net != 0u && net < arrayLength(&netMask) && netMask[net] != 0u;
  return emphasised || (globals.activeNet != 0u && net == globals.activeNet);
}
fn copperSlice() -> bool { return (slice.netMode & 2u) != 0u; }
// Whether this operation's copper is hidden because its net is not lit.
fn netHidden(operation: u32) -> bool {
  return copperSlice() && (slice.netMode & 1u) != 0u && !netLit(netOf(operation));
}

fn faceNormal() -> vec3f { return vec3f(0.0, 0.0, slice.material.z); }

fn shade(operation: u32, board: vec2f) -> vec4f {
  return shadeNormal(operation, board, faceNormal());
}

// As \`shade\`, for a surface of world normal \`normal\` (a slab's side wall).
fn shadeNormal(operation: u32, board: vec2f, normal: vec3f) -> vec4f {
  // A result overlay outranks the lit-net glow: an isolated net shows its values.
  if (slice.overlay == 1u) {
    let value = values[operation];
    if (present(value)) { return vec4f(fieldColor(normalized(value)), 1.0); }
  } else if (slice.overlay == 2u && slice.fieldOn == 1u) {
    let value = sampleField(board);
    if (present(value)) { return vec4f(fieldColor(normalized(value)), 1.0); }
  }
  if (copperSlice() && netLit(netOf(operation))) {
    // A lit net: Prism blue copper, lit as copper is, with a little of its own light.
    let colour = litColor(netOf(operation));
    return vec4f(aces(lightNormal(colour, normal) + colour * 0.3), 1.0);
  }
  return vec4f(aces(litNormal(slice.color.rgb, normal)), slice.color.a);
}

// The base copper lighting (renderer.js) for a flat face of normal (0, 0, z),
// so analytic copper reads exactly as the mesh copper it replaces.
fn lit(base: vec3f) -> vec3f {
  return litNormal(base, faceNormal());
}

fn litNormal(base: vec3f, normal: vec3f) -> vec3f {
  var tinted = base;
  // Copper (material.w = 1) dims while a net is lit, as the mesh copper does.
  if (globals.hasHighlight > 0.5 && slice.material.w > 0.5) { tinted = mix(base, vec3f(0.12, 0.14, 0.17), 0.58); }
  return lightNormal(tinted, normal);
}

// The copper lighting for world normal \`normal\`. A layer facing down (its
// material.z -1) is lit from below, as the mesh lights its bottom faces.
fn lightNormal(tinted: vec3f, normal: vec3f) -> vec3f {
  let up = slice.material.z;
  let side = vec3f(1.0, 1.0, up);
  let light = normalize(globals.lightDirection.xyz * side);
  let diffuse = max(dot(normal, light), 0.0);
  let hemi = 0.62;
  let roughness = clamp(slice.material.y, 0.05, 1.0);
  let metallic = clamp(slice.material.x, 0.0, 1.0);
  let specular = pow(max(dot(normal, normalize(light + vec3f(0.3, -0.4, 0.85) * side)), 0.0), mix(96.0, 6.0, roughness));
  return tinted * (hemi + diffuse * 0.72) + mix(vec3f(0.04), tinted, metallic) * specular * 0.5;
}

struct ShapeOut {
  @builtin(position) position: vec4f,
  @location(0) local: vec2f,
  @location(1) board: vec2f,
  @location(2) @interpolate(flat) record: u32,
};

@vertex fn vs_shape(@builtin(vertex_index) vertex: u32, @builtin(instance_index) record: u32) -> ShapeOut {
  var out: ShapeOut;
  // Cull hidden-net add shapes before rasterization (never cull subtract masks).
  if (record >= slice.subtracts && netHidden(word(record, 1u))) {
    out.position = CULLED;
    out.local = vec2f(0.0);
    out.board = vec2f(0.0);
    out.record = record;
    return out;
  }
  let lo = vec2f(fword(record, 10u), fword(record, 11u));
  let hi = vec2f(fword(record, 12u), fword(record, 13u));
  let local = mix(lo, hi, corner(vertex));
  let linear = mat2x2f(fword(record, 4u), fword(record, 6u), fword(record, 5u), fword(record, 7u));
  let board = linear * local + vec2f(fword(record, 8u), fword(record, 9u));
  out.position = clip(board);
  out.local = local;
  out.board = board;
  out.record = record;
  return out;
}

// Samples per pixel of the colour pass (1 or 4).
override SAMPLES: u32 = 1u;

// The samples of this pixel inside the shape: the shape at each of WebGPU's
// standard 4x sample positions (offsets from the pixel's centre), so its
// edges anti-alias with exact coverage. Stencil and depth follow the same
// samples. A pixel clear of the edge is all in or all out.
fn coverage(record: u32, local: vec2f, dx: vec2f, dy: vec2f) -> u32 {
  let s = loadShape(record);
  let centre = evalShape(s, local) - slice.dilate;
  if (SAMPLES == 1u) { return select(1u, 0u, centre > 0.0); }
  let all = (1u << SAMPLES) - 1u;
  // Standard 4x MSAA sample offsets (+/-0.125, +/-0.375) lie within 0.375*(|dx|+|dy|)
  // of the pixel centre; 0.38 keeps a conservative margin for 1-Lipschitz SDFs.
  if (abs(centre) > 0.38 * (length(dx) + length(dy))) { return select(all, 0u, centre > 0.0); }
  var offsets = array<vec2f, 4>(vec2f(-0.125, -0.375), vec2f(0.375, -0.125), vec2f(-0.375, 0.125), vec2f(0.125, 0.375));
  var mask = 0u;
  for (var i = 0u; i < 4u; i += 1u) {
    if (evalShape(s, local + dx * offsets[i].x + dy * offsets[i].y) - slice.dilate <= 0.0) { mask |= 1u << i; }
  }
  return mask;
}

struct Covered {
  @location(0) color: vec4f,
  @builtin(sample_mask) mask: u32,
};

@fragment fn fs_shape(input: ShapeOut) -> Covered {
  var dx = vec2f(0.0);
  var dy = vec2f(0.0);
  if (SAMPLES > 1u) {
    dx = dpdx(input.local);
    dy = dpdy(input.local);
  }
  let operation = word(input.record, 1u);
  if (netHidden(operation) || outsideBoard(input.board)) { discard; }
  let mask = coverage(input.record, input.local, dx, dy);
  if (mask == 0u) { discard; }
  return Covered(shade(operation, input.board), mask);
}

@fragment fn fs_shape_pick(input: ShapeOut) -> @location(0) vec4u {
  let operation = word(input.record, 1u);
  if (netHidden(operation) || outsideBoard(input.board) || shapeDistance(input.record, input.local) > 0.0) { discard; }
  return vec4u(PICK_TAG, operation + 1u, 0u, 0u);
}

@fragment fn fs_shape_mask(input: ShapeOut) -> Covered {
  var dx = vec2f(0.0);
  var dy = vec2f(0.0);
  if (SAMPLES > 1u) {
    dx = dpdx(input.local);
    dy = dpdy(input.local);
  }
  if (outsideBoard(input.board)) { discard; }
  let mask = coverage(input.record, input.local, dx, dy);
  if (mask == 0u) { discard; }
  return Covered(vec4f(0.0), mask);
}

@fragment fn fs_shape_mask_pick(input: ShapeOut) -> @location(0) vec4u {
  if (shapeDistance(input.record, input.local) > 0.0) { discard; }
  return vec4u(0u);
}

struct PlainOut {
  @builtin(position) position: vec4f,
};

@vertex fn vs_fan(@location(0) board: vec2f) -> PlainOut {
  var out: PlainOut;
  out.position = clip(board);
  return out;
}

@vertex fn vs_clear(@builtin(vertex_index) vertex: u32) -> PlainOut {
  var out: PlainOut;
  out.position = clip(mix(slice.clearBounds.xy, slice.clearBounds.zw, corner(vertex)));
  return out;
}

@fragment fn fs_plain_mask() -> @location(0) vec4f { return vec4f(0.0); }

// Solder mask, coloured over the slice where it was laid down (stencil bit
// 5): plain, or lighter over outer copper (bit 0), as the mesh mask reads.
@fragment fn fs_tint_plain() -> @location(0) vec4f {
  return vec4f(aces(lit(slice.color.rgb)), slice.color.a);
}
@fragment fn fs_tint_covered() -> @location(0) vec4f {
  let base = min(slice.color.rgb * 1.6 + vec3f(0.03, 0.05, 0.02), vec3f(1.0));
  return vec4f(aces(lit(base)), min(1.0, slice.color.a * 1.2));
}
@fragment fn fs_plain_mask_pick() -> @location(0) vec4u { return vec4u(0u); }

struct CoverOut {
  @builtin(position) position: vec4f,
  @location(0) board: vec2f,
  @location(1) @interpolate(flat) operation: u32,
};

@vertex fn vs_cover(@builtin(vertex_index) vertex: u32, @builtin(instance_index) record: u32) -> CoverOut {
  let lo = vec2f(bitcast<f32>(coverWord(record, 2u)), bitcast<f32>(coverWord(record, 3u)));
  let hi = vec2f(bitcast<f32>(coverWord(record, 4u)), bitcast<f32>(coverWord(record, 5u)));
  let board = mix(lo, hi, corner(vertex));
  var out: CoverOut;
  out.position = clip(board);
  out.board = board;
  out.operation = coverWord(record, 0u);
  return out;
}

@fragment fn fs_cover(input: CoverOut) -> @location(0) vec4f {
  if (netHidden(input.operation) || outsideBoard(input.board)) { discard; }
  return shade(input.operation, input.board);
}

// A cover's stencil-only pass for the board layers (mask, paste, silkscreen),
// clipped to the board as their colour passes are; the stencil clears use fs_plain_mask.
@fragment fn fs_cover_mask(input: CoverOut) -> @location(0) vec4f {
  if (outsideBoard(input.board)) { discard; }
  return vec4f(0.0);
}

@fragment fn fs_cover_pick(input: CoverOut) -> @location(0) vec4u {
  if (netHidden(input.operation) || outsideBoard(input.board)) { discard; }
  return vec4u(PICK_TAG, input.operation + 1u, 0u, 0u);
}

// Side walls of a slab (copper of its stackup thickness), from wall edges
// extruded through it. A region's walls are its contour edges. A shape's
// wall is exact: its edges are a skirt just outside its outline (the
// lowering's outline polygon), and each sample's view ray, entering the
// skirt, marches on to the shape's true outline by its distance, keeping
// that hit with its depth. Only the thin band along outlines is shaded.

fn shapeLinear(record: u32) -> mat2x2f {
  return mat2x2f(fword(record, 4u), fword(record, 6u), fword(record, 5u), fword(record, 7u));
}

fn boardToWorld(board: vec2f, z: f32) -> vec3f { return vec3f(board.x * 0.001, -board.y * 0.001, z); }

// The unit view ray through a world point, from the eye.
fn viewDirection(world: vec3f) -> vec3f {
  var direction = slice.eye.xyz;
  if (abs(slice.eye.w) > 1e-12) { direction = world - slice.eye.xyz / slice.eye.w; }
  return normalize(direction);
}

struct WallHit {
  hit: bool,
  board: vec2f,
  z: f32,
  normal: vec3f,
};

// The view ray through \`world\` (a point on the shape's skirt, where the ray
// enters it) within the slab, in the shape's local frame: board millimetres,
// s millimetres along the ray from \`world\` on to where it leaves the slab.
struct WallRay {
  ok: bool,
  at: vec3f,
  dir: vec3f,
  local0: vec2f,
  localDir: vec2f,
  speed: f32,
  s0: f32,
  s1: f32,
};

fn wallRay(record: u32, world: vec3f) -> WallRay {
  return wallRayFrom(record, world, false);
}

// As \`wallRay\`, or when \`whole\` over the ray's whole run through the slab
// (a mask's step: the point is only where the ray met the step's trigger).
fn wallRayFrom(record: u32, world: vec3f, whole: bool) -> WallRay {
  var ray: WallRay;
  ray.ok = false;
  let linear = shapeLinear(record);
  let inverse = mat2x2f(linear[1][1], -linear[0][1], -linear[1][0], linear[0][0]) * (1.0 / determinant(linear));
  let d3 = viewDirection(world);
  // Millimetres throughout: board (y down) in xy, height in z.
  ray.dir = vec3f(d3.x, -d3.y, d3.z);
  ray.at = vec3f(world.x * 1000.0, -world.y * 1000.0, world.z * 1000.0);
  // Walls stop a hair inside the slab, so where one meets a face (a track's
  // wall inside a pour) the face always wins the depth test.
  let inset = (slice.slab.y - slice.slab.x) * 1000.0 * WALL_INSET;
  var zb = slice.slab.x * 1000.0 + inset;
  var zt = slice.slab.y * 1000.0 - inset;
  // A step reaches a hair past the mask's outer face instead, so no seam
  // opens between it and the mask over copper.
  if (whole) {
    if (slice.material.z < 0.0) { zb -= 2.0 * inset; } else { zt += 2.0 * inset; }
  }
  ray.s0 = -1e9;
  ray.s1 = 1e9;
  if (abs(ray.dir.z) > 1e-9) {
    let a = (zb - ray.at.z) / ray.dir.z;
    let b = (zt - ray.at.z) / ray.dir.z;
    ray.s0 = min(a, b);
    ray.s1 = max(a, b);
  } else if (ray.at.z < zb || ray.at.z > zt) {
    return ray;
  }
  let reach = length(vec2f(fword(record, 12u), fword(record, 13u)) - vec2f(fword(record, 10u), fword(record, 11u))) + 1.0;
  ray.s0 = max(ray.s0, select(0.0, -reach * 4.0, whole));
  ray.s1 = min(ray.s1, reach * 4.0);
  ray.local0 = inverse * (ray.at.xy - vec2f(fword(record, 8u), fword(record, 9u)));
  ray.localDir = inverse * ray.dir.xy;
  ray.speed = length(ray.localDir);
  ray.ok = ray.s0 < ray.s1;
  return ray;
}

// The ray against the shape's side walls, marched by the shape's distance
// (a bound on how far the ray can go without meeting its outline).
fn marchWall(record: u32, ray: WallRay) -> WallHit {
  var result: WallHit;
  result.hit = false;
  if (!ray.ok || ray.speed < 1e-7) { return result; }
  let shape = loadShape(record);
  let invSpeed = 1.0 / ray.speed;
  var s = ray.s0;
  // A dilated shape (a mask step) is its outline grown by \`slice.dilate\`.
  var distance = evalShape(shape, ray.local0 + ray.localDir * s) - slice.dilate;
  // Starting inside the shape: the ray came through a face, not a wall.
  if (distance <= 0.0) { return result; }
  for (var i = 0u; i < 32u; i += 1u) {
    s += distance * invSpeed;
    if (s > ray.s1) { return result; }
    distance = evalShape(shape, ray.local0 + ray.localDir * s) - slice.dilate;
    if (distance < 1e-4) { break; }
  }
  if (distance >= 1e-4) { return result; }
  let local = ray.local0 + ray.localDir * s;
  let board = ray.at.xy + ray.dir.xy * s;
  let add = (record - slice.subtracts) * 2u;
  if (inHole(cuts[add], cuts[add + 1u], board)) { return result; }
  let e = 1e-3;
  let gradient = vec2f(
    evalShape(shape, local + vec2f(e, 0.0)) - evalShape(shape, local - vec2f(e, 0.0)),
    evalShape(shape, local + vec2f(0.0, e)) - evalShape(shape, local - vec2f(0.0, e)));
  let normalBoard = normalize(shapeLinear(record) * gradient);
  result.hit = true;
  result.board = board;
  result.z = (ray.at.z + ray.dir.z * s) * 0.001;
  result.normal = vec3f(normalBoard.x, -normalBoard.y, 0.0);
  return result;
}

const WALL_INSET = 0.02;

// Whether a board point lies in one of the holes \`cuts[first..first + count]\`
// names: there the slab is drilled away, its walls with it.
fn inHole(first: u32, count: u32, board: vec2f) -> bool {
  for (var i = 0u; i < count; i += 1u) {
    let hole = cuts[first + i];
    let linear = shapeLinear(hole);
    let inverse = mat2x2f(linear[1][1], -linear[0][1], -linear[1][0], linear[0][0]) * (1.0 / determinant(linear));
    if (shapeDistance(hole, inverse * (board - vec2f(fword(hole, 8u), fword(hole, 9u)))) < 0.0) { return true; }
  }
  return false;
}

fn worldDepth(world: vec3f) -> f32 {
  let clipped = globals.viewProjection * vec4f(world, 1.0);
  return clipped.z / clipped.w;
}

struct WallColor {
  @location(0) color: vec4f,
  @builtin(frag_depth) depth: f32,
};
struct WallPick {
  @location(0) pick: vec4u,
  @builtin(frag_depth) depth: f32,
};

fn edgeEnd(edge: u32, end: u32) -> vec2f {
  let base = edge * EDGE_WORDS + end * 2u;
  return vec2f(bitcast<f32>(edges[base]), bitcast<f32>(edges[base + 1u]));
}

// An edge's outward normal in the world: edges run with their material on
// the left (as the lowering writes them), and board y is the world's -y.
fn edgeOutward(edge: u32) -> vec3f {
  let along = edgeEnd(edge, 1u) - edgeEnd(edge, 0u);
  return normalize(vec3f(along.y, along.x, 0.0));
}

// An edge's wall quad, inset a hair from the slab's faces; or nothing when
// the wall faces away from the eye (only its outward side shows: the
// material, or for a skirt the rest of the shape's wall, lies behind it).
fn wallCorner(vertex: u32, edge: u32) -> vec3f {
  let c = corner(vertex);
  let board = mix(edgeEnd(edge, 0u), edgeEnd(edge, 1u), c.x);
  let inset = (slice.slab.y - slice.slab.x) * WALL_INSET;
  return boardToWorld(board, mix(slice.slab.x + inset, slice.slab.y - inset, c.y));
}

fn facesEye(edge: u32) -> bool {
  let middle = boardToWorld(0.5 * (edgeEnd(edge, 0u) + edgeEnd(edge, 1u)), 0.5 * (slice.slab.x + slice.slab.y));
  return dot(edgeOutward(edge), viewDirection(middle)) < 0.0;
}

struct EdgeOut {
  @builtin(position) position: vec4f,
  @location(0) world: vec3f,
  @location(1) @interpolate(flat) edge: u32,
};

@vertex fn vs_region_wall(@builtin(vertex_index) vertex: u32, @builtin(instance_index) edge: u32) -> EdgeOut {
  let operation = edges[edge * EDGE_WORDS + 4u];
  var out: EdgeOut;
  if (netHidden(operation) || !facesEye(edge)) {
    out.position = CULLED;
    out.world = vec3f(0.0);
    out.edge = edge;
    return out;
  }
  let world = wallCorner(vertex, edge);
  out.position = globals.viewProjection * vec4f(world, 1.0);
  out.world = world;
  out.edge = edge;
  return out;
}

fn edgeCut(edge: u32, world: vec3f) -> bool {
  let base = edge * EDGE_WORDS;
  return inHole(edges[base + 5u], edges[base + 6u], vec2f(world.x * 1000.0, -world.y * 1000.0));
}

// A region's wall is its edge's own quad: shaded once per pixel, at its
// own depth.
@fragment fn fs_region_wall(input: EdgeOut) -> @location(0) vec4f {
  let operation = edges[input.edge * EDGE_WORDS + 4u];
  if (netHidden(operation) || edgeCut(input.edge, input.world) || worldOutsideBoard(input.world)) { discard; }
  let board = vec2f(input.world.x * 1000.0, -input.world.y * 1000.0);
  return shadeNormal(operation, board, edgeOutward(input.edge));
}

@fragment fn fs_region_wall_pick(input: EdgeOut) -> @location(0) vec4u {
  let operation = edges[input.edge * EDGE_WORDS + 4u];
  if (netHidden(operation) || edgeCut(input.edge, input.world) || worldOutsideBoard(input.world)) { discard; }
  return vec4u(PICK_TAG, operation + 1u, 0u, 0u);
}

struct SkirtOut {
  @builtin(position) position: vec4f,
  // Shaded once per pixel: the skirt spans the wall's height, so its own
  // coverage anti-aliases the wall's top and bottom edges, and the inset
  // keeps the face in front where the two meet.
  @location(0) world: vec3f,
  @location(1) @interpolate(flat) record: u32,
};

// How far in from its skirt a shape's ring reaches, millimetres: past the
// outline's least tolerance (kicad_monkey's OUTLINE_TOLERANCE_MM, 4 um).
const RING_MM = 0.01;

// A skirt edge draws two quads (twelve vertices): the skirt itself, and a
// ring on the slab face toward the eye, reaching in over the gap between
// skirt and outline. A ray through that gap meets the wall without crossing
// the skirt (steep views), so the ring starts its march instead.
fn skirtCorner(vertex: u32, edge: u32) -> vec3f {
  if (vertex < 6u) { return wallCorner(vertex, edge); }
  let c = corner(vertex - 6u);
  let a = edgeEnd(edge, 0u);
  let b = edgeEnd(edge, 1u);
  let along = normalize(b - a);
  // The material lies on the edge's left.
  let inward = vec2f(-along.y, along.x) * RING_MM * c.y;
  let board = mix(a, b, c.x) + inward;
  let inset = (slice.slab.y - slice.slab.x) * WALL_INSET;
  let middle = 0.5 * (slice.slab.x + slice.slab.y);
  // A perspective eye is a point; an orthographic one the view direction.
  var above = (slice.eye.z < 0.0);
  if (abs(slice.eye.w) > 1e-12) { above = (slice.eye.z / slice.eye.w > middle); }
  return boardToWorld(board, select(slice.slab.x + inset, slice.slab.y - inset, above));
}

@vertex fn vs_skirt(@builtin(vertex_index) vertex: u32, @builtin(instance_index) edge: u32) -> SkirtOut {
  let record = slice.subtracts + (edges[edge * EDGE_WORDS + 4u] & ~EDGE_SKIRT);
  var out: SkirtOut;
  if (netHidden(word(record, 1u)) || !facesEye(edge)) {
    out.position = CULLED;
    out.world = vec3f(0.0);
    out.record = record;
    return out;
  }
  let world = skirtCorner(vertex, edge);
  out.position = globals.viewProjection * vec4f(world, 1.0);
  out.world = world;
  out.record = record;
  return out;
}

// A shape's wall: the ray entering its skirt marches on to its outline.
@fragment fn fs_skirt(input: SkirtOut) -> WallColor {
  let operation = word(input.record, 1u);
  if (netHidden(operation) || worldOutsideBoard(input.world)) { discard; }
  let hit = marchWall(input.record, wallRay(input.record, input.world));
  if (!hit.hit) { discard; }
  var out: WallColor;
  out.color = shadeNormal(operation, hit.board, hit.normal);
  out.depth = worldDepth(boardToWorld(hit.board, hit.z));
  return out;
}

// The conformal mask's step: where the mask rises from laminate onto copper,
// a face just off the copper's outline (by slice.dilate), from the laminate
// to the mask's outer face (the foot twin's slab), opaque (a coat seen edge
// on), and only outside the mask's openings (the foot twin's cuts list
// those). A shape's step is found by marching its distance less the
// clearance over the ray's run through the slab, triggered by its skirt and
// by a ring on the inner face reaching out past the step; a region's step
// is its edges pushed out.
fn coatColor(normal: vec3f) -> vec4f {
  let base = min(slice.color.rgb * 1.6 + vec3f(0.03, 0.05, 0.02), vec3f(1.0));
  return vec4f(aces(litNormal(base, normal)), 1.0);
}

// The face the mask lies on over laminate: the slab's inner one.
fn innerFace() -> f32 {
  let inset = (slice.slab.y - slice.slab.x) * WALL_INSET;
  return select(slice.slab.x + inset, slice.slab.y - inset, slice.material.z < 0.0);
}

fn stepCorner(vertex: u32, edge: u32) -> vec3f {
  if (vertex < 6u) { return wallCorner(vertex, edge); }
  let c = corner(vertex - 6u);
  let a = edgeEnd(edge, 0u);
  let b = edgeEnd(edge, 1u);
  let along = normalize(b - a);
  // Out from the material (on the edge's left), past the step.
  let outward = vec2f(along.y, -along.x) * (slice.dilate + RING_MM) * c.y;
  return boardToWorld(mix(a, b, c.x) + outward, innerFace());
}

// A step's quads reach a hair past the mask's outer face (see wallRayFrom).
fn stepReach(world: vec3f) -> vec3f {
  let inset = (slice.slab.y - slice.slab.x) * WALL_INSET;
  let outer = select(slice.slab.y - inset, slice.slab.x + inset, slice.material.z < 0.0);
  let past = select(slice.slab.y + inset, slice.slab.x - inset, slice.material.z < 0.0);
  return select(world, vec3f(world.xy, past), abs(world.z - outer) < inset * 0.5);
}

@vertex fn vs_step(@builtin(vertex_index) vertex: u32, @builtin(instance_index) edge: u32) -> SkirtOut {
  let world = stepReach(stepCorner(vertex, edge));
  var out: SkirtOut;
  out.position = select(CULLED, globals.viewProjection * vec4f(world, 1.0), facesEye(edge));
  out.world = world;
  out.record = slice.subtracts + (edges[edge * EDGE_WORDS + 4u] & ~EDGE_SKIRT);
  return out;
}

@fragment fn fs_step(input: SkirtOut) -> WallColor {
  if (worldOutsideBoard(input.world)) { discard; }
  let hit = marchWall(input.record, wallRayFrom(input.record, input.world, true));
  if (!hit.hit) { discard; }
  var out: WallColor;
  out.color = coatColor(hit.normal);
  out.depth = worldDepth(boardToWorld(hit.board, hit.z));
  return out;
}

@vertex fn vs_region_step(@builtin(vertex_index) vertex: u32, @builtin(instance_index) edge: u32) -> EdgeOut {
  var world = stepReach(wallCorner(vertex, edge));
  let along = normalize(edgeEnd(edge, 1u) - edgeEnd(edge, 0u));
  // Out from the material by the step's clearance (board y down is the
  // world's -y), as a shape's step is by its distance.
  world += vec3f(along.y, along.x, 0.0) * slice.dilate * 0.001;
  var out: EdgeOut;
  out.position = select(CULLED, globals.viewProjection * vec4f(world, 1.0), facesEye(edge));
  out.world = world;
  out.edge = edge;
  return out;
}

@fragment fn fs_region_step(input: EdgeOut) -> @location(0) vec4f {
  if (edgeCut(input.edge, input.world) || worldOutsideBoard(input.world)) { discard; }
  return coatColor(edgeOutward(input.edge));
}

@fragment fn fs_skirt_pick(input: SkirtOut) -> WallPick {
  let operation = word(input.record, 1u);
  if (netHidden(operation) || worldOutsideBoard(input.world)) { discard; }
  let hit = marchWall(input.record, wallRay(input.record, input.world));
  if (!hit.hit) { discard; }
  var out: WallPick;
  out.pick = vec4u(PICK_TAG, operation + 1u, 0u, 0u);
  out.depth = worldDepth(boardToWorld(hit.board, hit.z));
  return out;
}
`,ut={compare:"always",passOp:"keep"},Ct=Object.freeze({shapeMask:{face:{compare:"always",passOp:"replace",depthFailOp:"keep"},read:255,write:128,reference:128,color:!1,depth:!1,depthTest:!0},fan:{face:{compare:"always",passOp:"invert",depthFailOp:"keep"},read:255,write:64,reference:0,color:!1,depth:!1,depthTest:!0},coverSubtract:{face:{compare:"not-equal",passOp:"replace",failOp:"keep"},read:64,write:192,reference:128,color:!1,depth:!1},shapeAdd:{face:{compare:"greater",passOp:"replace"},read:160,write:33,reference:32,color:!0,depth:!0},coverMark:{face:{compare:"equal",passOp:"replace",failOp:"keep"},read:192,write:1,reference:65,color:!1,depth:!1,depthTest:!0},coverAdd:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:224,write:96,reference:64,color:!0,depth:!0},coverClear:{face:{compare:"always",passOp:"zero"},read:255,write:64,reference:0,color:!1,depth:!1},shapeLay:{face:{compare:"greater",passOp:"replace"},read:160,write:32,reference:32,color:!1,depth:!1,depthTest:!0},coverLay:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:224,write:96,reference:64,color:!1,depth:!1,depthTest:!0},shapeBlend:{face:{compare:"greater",passOp:"replace"},read:160,write:32,reference:32,color:!0,depth:!0},coverBlend:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:224,write:96,reference:64,color:!0,depth:!0},tintCovered:{face:{compare:"equal",passOp:"keep"},read:33,write:0,reference:33,color:!0,depth:!0},tintPlain:{face:{compare:"equal",passOp:"keep"},read:33,write:0,reference:32,color:!0,depth:!0},footShape:{face:{compare:"always",passOp:"replace"},read:0,write:2,reference:2,color:!1,depth:!1},footCover:{face:{compare:"equal",passOp:"replace",failOp:"keep"},read:64,write:2,reference:66,color:!1,depth:!1},tintHigh:{face:{compare:"equal",passOp:"replace"},read:34,write:4,reference:38,color:!0,depth:!0},tintHighCopper:{face:{compare:"equal",passOp:"invert"},read:39,write:4,reference:33,color:!0,depth:!0},tintLow:{face:{compare:"equal",passOp:"replace"},read:34,write:4,reference:36,color:!0,depth:!0},clearLay:{face:{compare:"always",passOp:"zero"},read:0,write:224,reference:0,color:!1,depth:!1},shapeOnFoot:{face:{compare:"equal",passOp:"invert"},read:166,write:32,reference:6,color:!0,depth:!0},shapeOffFoot:{face:{compare:"equal",passOp:"invert"},read:166,write:32,reference:4,color:!0,depth:!0},coverOnFoot:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:230,write:96,reference:70,color:!0,depth:!0},coverOffFoot:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:230,write:96,reference:68,color:!0,depth:!0},clearFoot:{face:{compare:"always",passOp:"zero"},read:0,write:6,reference:0,color:!1,depth:!1},coat:{face:{compare:"equal",passOp:"replace",failOp:"keep",depthFailOp:"keep"},read:2,write:4,reference:4,color:!0,depth:!0},solid:{face:ut,read:0,write:0,reference:0,color:!0,depth:!0},clear:{face:{compare:"always",passOp:"zero"},read:255,write:224,reference:0,color:!1,depth:!1}});var ze=16,Le=2048;var pt=.51;var Lt=`
struct Globals {
  viewProjection: mat4x4f,
  activeNet: u32,
  selectedLayer: u32,
  time: f32,
  hasHighlight: f32,
  selectedFeature: u32,
  padding0: u32,
  padding1: u32,
  padding2: u32,
  lightDirection: vec4f,
};
struct View {
  eye: vec4f,
  color: vec4f,
  wallColor: vec4f,
  overlay: u32,
  isolate: u32,
  // 1 while the board (substrate) is shown: bare drill walls belong to it.
  board: u32,
  padding2: u32,
  range: vec2f,
  // 1 while any layer is lifted off its place (the stack separated): only the
  // lit nets' barrels draw exact; the rest are ghosts (vs_ghost).
  separated: u32,
  // The visible copper layers, a bit per conductor in the stack's order.
  copper: u32,
  // The board's side walls (laminate, or plating on a plated edge).
  edgeColor: vec4f,
  // What covers or plugs a via from one side: that side's solder mask colour (the front's here).
  coverColor: vec4f,
  // Distance LOD: (halfCanvasHeightPx, lodRadiusPx, viasHidden, 0). lodRadiusPx <= 0 disables LOD.
  lodParams: vec4f,
  // coverColor of the back side.
  coverBack: vec4f,
};
struct Barrel {
  shape: vec4f,
  size: vec4f,
  // Operation, top layer, bottom layer, flags (BARREL_FLAGS) with the conductors spanned.
  ids: vec4u,
  // A castellated hole's board edge: the board is where dot(xy, edge.xy) <= edge.z.
  edge: vec4f,
};
${Ne}
@group(0) @binding(0) var<uniform> globals: Globals;
@group(0) @binding(1) var<uniform> view: View;
@group(0) @binding(2) var<storage, read> barrels: array<Barrel>;
@group(0) @binding(3) var<storage, read> values: array<f32>;
@group(0) @binding(4) var<storage, read> layerOffsets: array<f32>;
@group(0) @binding(5) var<storage, read> nets: array<u32>;
@group(0) @binding(6) var<storage, read> netMask: array<u32>;

const PICK_TAG = ${2147483648}u;
// 0 colour, 1 pick, 2 pick of the barrels a separated stack draws as ghosts.
override PICK_PASS: u32 = 0u;
const FAR = 1e30;
fn netLit(operation: u32) -> bool {
  let net = select(0u, nets[operation], operation < arrayLength(&nets));
  let emphasised = net != 0u && net < arrayLength(&netMask) && netMask[net] != 0u;
  return emphasised || (globals.activeNet != 0u && net == globals.activeNet);
}
fn present(value: f32) -> bool { return value < 1e38; }
${Ce(7)}
fn normalized(value: f32) -> f32 {
  let span = view.range.y - view.range.x;
  return select(0.5, (value - view.range.x) / span, abs(span) > 1e-30);
}

// The barrel's top and bottom z, with the layers' exploded offsets.
fn span(b: Barrel) -> vec2f {
  return vec2f(b.size.z + layerOffsets[b.ids.y], b.size.w + layerOffsets[b.ids.z]);
}
fn turnCS(v: vec2f, c: f32, s: f32) -> vec2f {
  return vec2f(v.x * c - v.y * s, v.x * s + v.y * c);
}

// Twelve triangles of the unit cube.
fn cubeCorner(vertex: u32) -> vec3f {
  var faces = array<u32, 36>(0u, 1u, 3u, 0u, 3u, 2u, 4u, 6u, 7u, 4u, 7u, 5u, 0u, 4u, 5u, 0u, 5u, 1u,
    2u, 3u, 7u, 2u, 7u, 6u, 0u, 2u, 6u, 0u, 6u, 4u, 1u, 5u, 7u, 1u, 7u, 3u);
  let corner = faces[vertex];
  return vec3f(f32(corner & 1u), f32((corner >> 1u) & 1u), f32((corner >> 2u) & 1u));
}

// Whether the barrel crosses a visible copper layer, not only ends on one.
fn crossesCopper(b: Barrel) -> bool {
  let first = (b.ids.w >> ${ze}u) & 31u;
  let last = (b.ids.w >> ${ze+5}u) & 31u;
  return (view.copper & ((0xffffffffu >> (31u - (last - first))) << first)) != 0u;
}

// Whether a barrel is in no pass: exact, distant, ghost or pick. A bare drill
// wall goes with the board; plating with its copper layers, and a via's also
// with the vias unless its net is lit. Isolation keeps only the lit nets'.
fn barrelHidden(b: Barrel) -> bool {
  let unlit = !netLit(b.ids.x);
  if (view.isolate == 1u && unlit) { return true; }
  if ((b.ids.w & UNPLATED) != 0u) { return view.board == 0u; }
  return !crossesCopper(b) || (view.lodParams.z > 0.5 && (b.ids.w & VIA) != 0u && unlit);
}

struct BarrelOut {
  @builtin(position) position: vec4f,
  // Sample-interpolated: every MSAA sample casts its own ray, so the barrel's
  // curved silhouette and its caps' edges anti-alias cleanly at any zoom.
  @location(0) @interpolate(perspective, sample) world: vec3f,
  @location(1) @interpolate(flat) barrel: u32,
  // Precomputed (cos(angle), sin(angle)) for the barrel's axis so fs_barrel runs zero trig.
  @location(2) @interpolate(flat) rot: vec2f,
};

fn barrelRadiusPx(b: Barrel, z: vec2f) -> f32 {
  if (view.lodParams.y <= 0.0 || view.lodParams.x <= 0.0) { return 1e9; }
  let centre = vec3f(b.shape.xy, 0.5 * (z.x + z.y));
  let clip = globals.viewProjection * vec4f(centre, 1.0);
  if (clip.w <= 1e-6) { return 1e9; }
  let vp = globals.viewProjection;
  let scaleY = length(vec3f(vp[0].y, vp[1].y, vp[2].y));
  return (b.size.x + b.shape.z) * scaleY * view.lodParams.x / clip.w;
}

fn useLodBarrel(b: Barrel, z: vec2f) -> bool {
  if (PICK_PASS != 0u || view.lodParams.y <= 0.0) { return false; }
  if (b.edge.x != 0.0 || b.edge.y != 0.0) { return false; }
  // Keep IPC-4761 covered/plugged/filled/capped and lit/highlighted vias exact.
  if ((b.ids.w & (COVERED_FRONT | COVERED_BACK | PLUGGED_FRONT | PLUGGED_BACK | FILLED | CAPPED)) != 0u) { return false; }
  if (netLit(b.ids.x)) { return false; }
  let centre = vec3f(b.shape.xy, 0.5 * (z.x + z.y));
  let viewDir = select(normalize(view.eye.xyz), normalize(centre - view.eye.xyz / view.eye.w), abs(view.eye.w) > 1e-12);
  // Vertical strip LOD has no XY cap; keep near top-down/bottom-up views exact so vias never vanish.
  if (abs(viewDir.z) > 0.85) { return false; }
  return barrelRadiusPx(b, z) < view.lodParams.y;
}

@vertex fn vs_barrel(@builtin(vertex_index) vertex: u32, @builtin(instance_index) index: u32) -> BarrelOut {
  let b = barrels[index];
  var out: BarrelOut;
  let z = span(b);
  // A separated stack draws only the lit nets' barrels exact: the rest are
  // ghosts (vs_ghost), and their boxes collapse here, before any fragment.
  // Small/distant barrels use the Early-Z cylinder strip (vs_barrel_lod) instead.
  if (ghosted(b) != (PICK_PASS == 2u) || (PICK_PASS == 0u && useLodBarrel(b, z)) || barrelHidden(b)) {
    out.position = vec4f(0.0);
    out.world = vec3f(0.0);
    out.barrel = index;
    out.rot = vec2f(1.0, 0.0);
    return out;
  }
  let cs = vec2f(cos(b.shape.w), sin(b.shape.w));
  let corner = cubeCorner(vertex);
  // A little over the tube, so its silhouette never touches the box's edges.
  let half = vec2f(b.shape.z + b.size.x, b.size.x) * 1.01 + vec2f(1e-7);
  let lift = 1e-7 * sign(z.x - z.y + 1e-12);
  let world = vec3f(
    b.shape.xy + turnCS((corner.xy * 2.0 - 1.0) * half, cs.x, cs.y),
    mix(z.y - lift, z.x + lift, corner.z)
  );
  out.position = globals.viewProjection * vec4f(world, 1.0);
  out.world = world;
  out.barrel = index;
  out.rot = cs;
  return out;
}

fn ghosted(b: Barrel) -> bool {
  return view.separated == 1u && !netLit(b.ids.x);
}

struct GhostOut {
  @builtin(position) position: vec4f,
  // Across the strip, -1 to 1, and the strip's side and toward-eye directions.
  @location(0) across: f32,
  @location(1) side: vec3f,
  @location(2) facing: vec3f,
};

// A barrel off the lit nets in a separated stack: a strip facing the eye,
// as wide as the hole, between its layers' lifted faces, shaded across its
// width as the tube it stands for. Barrels drawn exact collapse here instead.
@vertex fn vs_ghost(@builtin(vertex_index) vertex: u32, @builtin(instance_index) index: u32) -> GhostOut {
  let b = barrels[index];
  var out: GhostOut;
  if (!ghosted(b) || barrelHidden(b)) {
    out.position = vec4f(0.0);
    return out;
  }
  let z = span(b);
  let centre = vec3f(b.shape.xy, 0.5 * (z.x + z.y));
  // Toward the eye, in the board's plane (the strip stands upright).
  var toward = select(-view.eye.xyz, view.eye.xyz / view.eye.w - centre, abs(view.eye.w) > 1e-12);
  toward = vec3f(toward.xy, 0.0);
  let flat = length(toward) < 1e-12;
  let facing = select(normalize(toward), vec3f(0.0, -1.0, 0.0), flat);
  let side = vec3f(-facing.y, facing.x, 0.0);
  // A slot's long half (shape.z) along its angle, seen across: its widest extent.
  let reach = b.size.x + b.shape.z * abs(dot(vec2f(cos(b.shape.w), sin(b.shape.w)), side.xy));
  var corners = array<vec2f, 6>(vec2f(-1.0, 0.0), vec2f(1.0, 0.0), vec2f(-1.0, 1.0), vec2f(1.0, 0.0), vec2f(1.0, 1.0), vec2f(-1.0, 1.0));
  let corner = corners[vertex];
  let world = vec3f(centre.xy + side.xy * corner.x * reach, select(z.y, z.x, corner.y > 0.5));
  out.position = globals.viewProjection * vec4f(world, 1.0);
  out.across = corner.x;
  out.side = side;
  out.facing = facing;
  return out;
}

@fragment fn fs_ghost(input: GhostOut) -> @location(0) vec4f {
  // The tube's normal under this point of the strip.
  let u = clamp(input.across, -1.0, 1.0);
  let normal = normalize(input.side * u + input.facing * sqrt(1.0 - u * u));
  let light = normalize(globals.lightDirection.xyz);
  let shade = 0.55 + 0.45 * abs(dot(normal, light));
  return vec4f(view.color.rgb * shade, ${pt});
}

struct LodBarrelOut {
  @builtin(position) position: vec4f,
  @location(0) across: f32,
  @location(1) side: vec3f,
  @location(2) facing: vec3f,
  @location(3) @interpolate(flat) barrel: u32,
};

// Distance LOD for small/distant barrels: opaque 6-vertex camera-facing cylinder
// strip without frag_depth writes so hardware Early-Z / Hi-Z rejects barrels
// occluded behind solid copper planes and avoids 4x MSAA per-sample raycasting.
@vertex fn vs_barrel_lod(@builtin(vertex_index) vertex: u32, @builtin(instance_index) index: u32) -> LodBarrelOut {
  let b = barrels[index];
  var out: LodBarrelOut;
  let z = span(b);
  if (!useLodBarrel(b, z) || ghosted(b) || barrelHidden(b)) {
    out.position = vec4f(0.0);
    out.across = 0.0;
    out.side = vec3f(1.0, 0.0, 0.0);
    out.facing = vec3f(0.0, -1.0, 0.0);
    out.barrel = index;
    return out;
  }
  let centre = vec3f(b.shape.xy, 0.5 * (z.x + z.y));
  var toward = select(-view.eye.xyz, view.eye.xyz / view.eye.w - centre, abs(view.eye.w) > 1e-12);
  toward = vec3f(toward.xy, 0.0);
  let flat = length(toward) < 1e-12;
  let facing = select(normalize(toward), vec3f(0.0, -1.0, 0.0), flat);
  let side = vec3f(-facing.y, facing.x, 0.0);
  let reach = b.size.x + b.shape.z * abs(dot(vec2f(cos(b.shape.w), sin(b.shape.w)), side.xy));
  var corners = array<vec2f, 6>(vec2f(-1.0, 0.0), vec2f(1.0, 0.0), vec2f(-1.0, 1.0), vec2f(1.0, 0.0), vec2f(1.0, 1.0), vec2f(-1.0, 1.0));
  let corner = corners[vertex];
  let world = vec3f(centre.xy + side.xy * corner.x * reach, select(z.y, z.x, corner.y > 0.5));
  out.position = globals.viewProjection * vec4f(world, 1.0);
  out.across = corner.x;
  out.side = side;
  out.facing = facing;
  out.barrel = index;
  return out;
}

@fragment fn fs_barrel_lod(input: LodBarrelOut) -> @location(0) vec4f {
  let b = barrels[input.barrel];
  let u = clamp(input.across, -1.0, 1.0);
  let normal = normalize(input.side * u + input.facing * sqrt(max(0.0, 1.0 - u * u)));
  let light = normalize(globals.lightDirection.xyz);
  if ((b.ids.w & UNPLATED) != 0u) {
    return vec4f(view.wallColor.rgb * (0.62 + max(dot(normal, light), 0.0) * 0.72), 1.0);
  }
  if (view.overlay == 1u) {
    let value = values[b.ids.x];
    if (present(value)) {
      return vec4f(fieldColor(normalized(value)), 1.0);
    }
  }
  var base = view.color.rgb;
  if (netLit(b.ids.x)) {
    base = litColor(select(0u, nets[b.ids.x], b.ids.x < arrayLength(&nets))) * 1.25;
  } else if (globals.hasHighlight > 0.5) {
    base = mix(base, vec3f(0.12, 0.14, 0.17), 0.58);
  }
  return vec4f(base * (0.38 + max(dot(normal, light), 0.0) * 0.72), 1.0);
}

// Where a ray (origin o, direction d, in the tube's frame) is inside the
// infinite prism over a stadium of half length \`half\` and radius r: the union
// of two disks and a rectangle, convex, so its hit is one interval.
fn prism(o: vec2f, d: vec2f, half: f32, r: f32) -> vec2f {
  let dd = dot(d, d);
  if (dd < 1e-24) {
    let q = vec2f(max(abs(o.x) - half, 0.0), o.y);
    return select(vec2f(FAR, -FAR), vec2f(-FAR, FAR), dot(q, q) <= r * r);
  }
  // Fast path for circular vias and drills (>99% of barrels): one circle solve instead of two.
  if (half <= 0.0) {
    let b = dot(o, d);
    let disc = b * b - dd * (dot(o, o) - r * r);
    if (disc < 0.0) { return vec2f(FAR, -FAR); }
    let root = sqrt(disc);
    let inv = 1.0 / dd;
    return vec2f((-b - root) * inv, (-b + root) * inv);
  }
  var lo = FAR;
  var hi = -FAR;
  let inv = 1.0 / dd;
  for (var end = 0u; end < 2u; end += 1u) {
    let oc = o - vec2f(select(-half, half, end == 1u), 0.0);
    let b = dot(oc, d);
    let disc = b * b - dd * (dot(oc, oc) - r * r);
    if (disc >= 0.0) {
      let root = sqrt(disc);
      lo = min(lo, (-b - root) * inv);
      hi = max(hi, (-b + root) * inv);
    }
  }
  var enter = -FAR;
  var exit = FAR;
  let bounds = vec2f(half, r);
  for (var axis = 0u; axis < 2u; axis += 1u) {
    if (abs(d[axis]) < 1e-24) {
      if (abs(o[axis]) > bounds[axis]) { enter = FAR; exit = -FAR; }
    } else {
      let a = (-bounds[axis] - o[axis]) / d[axis];
      let c = (bounds[axis] - o[axis]) / d[axis];
      enter = max(enter, min(a, c));
      exit = min(exit, max(a, c));
    }
  }
  if (enter <= exit) {
    lo = min(lo, enter);
    hi = max(hi, exit);
  }
  return vec2f(lo, hi);
}

// A point of the tube's frame (xy) in the world.
fn toWorldCS(b: Barrel, p: vec2f, cs: vec2f) -> vec2f {
  return b.shape.xy + turnCS(p, cs.x, cs.y);
}

fn segmentDistance(p: vec2f, half: f32) -> f32 {
  return length(vec2f(p.x - clamp(p.x, -half, half), p.y));
}
fn outward(p: vec2f, half: f32) -> vec2f {
  return normalize(vec2f(p.x - clamp(p.x, -half, half), p.y) + vec2f(0.0, 1e-30));
}

const UNPLATED = 2u;
const COVERED_FRONT = 16u;
const COVERED_BACK = 32u;
const PLUGGED_FRONT = 64u;
const PLUGGED_BACK = 128u;
const FILLED = 256u;
const CAPPED = 512u;
const VIA = ${Le}u;
// How far into the bore a plug's face lies, as a share of the barrel.
const PLUG_RECESS = 0.2;
// Via fill and plug resin: a cured epoxy's warm grey.
const RESIN = vec3f(0.46, 0.43, 0.36);

// What a ray meets: the plating, a cap's copper, resin, or a cover.
const MEETS_PLATING = 0u;
const MEETS_RESIN = 1u;
const MEETS_COVER = 2u;

struct Surface {
  t: f32,
  normal: vec3f,
  meets: u32,
  dir: vec3f,
};

// Whether a world point lies on the board's side of a castellated hole's edge.
fn onBoard(b: Barrel, world: vec2f) -> bool {
  return dot(world, b.edge.xy) <= b.edge.z;
}

// The nearest tube surface along the view ray through \`input.world\`, or t = FAR.
fn surface(input: BarrelOut) -> Surface {
  let b = barrels[input.barrel];
  let cs = input.rot;
  var dir: vec3f;
  var near = -FAR;
  if (abs(view.eye.w) > 1e-12) {
    // From the camera through this point: the camera sits at t = -1.
    dir = input.world - view.eye.xyz / view.eye.w;
    near = -1.0 + 1e-6;
  } else {
    dir = view.eye.xyz;
  }
  // The tube's frame: centred, its long axis along x (zero trig: reuse cs from vs_barrel).
  let o = vec3f(turnCS(input.world.xy - b.shape.xy, cs.x, -cs.y), input.world.z);
  let d = vec3f(turnCS(dir.xy, cs.x, -cs.y), dir.z);
  let z = span(b);
  let top = max(z.x, z.y);
  let bottom = min(z.x, z.y);
  let half = b.shape.z;
  let outer = b.size.x;
  var best = Surface(FAR, vec3f(0.0, 0.0, 1.0), MEETS_PLATING, dir);
  let outerWall = prism(o.xy, d.xy, half, outer);
  // If the ray misses the enclosing outer cylinder, it cannot hit any part of the barrel.
  if (outerWall.x >= FAR || outerWall.y <= near) { return best; }
  let castellated = b.edge.x != 0.0 || b.edge.y != 0.0;
  // Convex-cylinder early-out: for a non-castellated barrel, if the ray enters
  // the outer wall within [bottom, top], that hit is guaranteed nearer than the
  // inner bore, caps, or plugs, finishing in a single prism() solve.
  if (!castellated && outerWall.x > near) {
    let pOut = o + d * outerWall.x;
    if (pOut.z <= top && pOut.z >= bottom) {
      let n = outward(pOut.xy, half);
      return Surface(outerWall.x, vec3f(turnCS(n, cs.x, cs.y), 0.0), MEETS_PLATING, dir);
    }
  }
  let hasDz = abs(d.z) > 1e-24;
  var invDz = 0.0;
  if (hasDz) {
    invDz = 1.0 / d.z;
    let tzA = (bottom - o.z) * invDz;
    let tzB = (top - o.z) * invDz;
    let tzMin = min(tzA, tzB);
    let tzMax = max(tzA, tzB);
    // Ray misses the finite outer cylinder [bottom, top] x outer.
    if (max(outerWall.x, tzMin) > min(outerWall.y, tzMax) || tzMax <= near) { return best; }
  } else if (o.z < bottom || o.z > top) {
    return best;
  }
  let inner = max(outer - b.size.y, outer * 0.5);
  let flags = b.ids.w;
  if (castellated) {
    let t = outerWall.x;
    let p = o + d * t;
    if (t > near && p.z <= top && p.z >= bottom && onBoard(b, toWorldCS(b, p.xy, cs))) {
      best = Surface(t, vec3f(outward(p.xy, half), 0.0), MEETS_PLATING, dir);
    }
  }
  if (hasDz) {
    // The caps: the ring between the bore and the drill at each end.
    for (var end = 0u; end < 2u; end += 1u) {
      let plane = select(bottom, top, end == 1u);
      let t = (plane - o.z) * invDz;
      if (t > near && t < best.t) {
        let p = o + d * t;
        let reach = segmentDistance(p.xy, half);
        if (reach <= outer && reach >= inner && (!castellated || onBoard(b, toWorldCS(b, p.xy, cs)))) {
          best = Surface(t, vec3f(0.0, 0.0, select(-1.0, 1.0, end == 1u)), MEETS_PLATING, dir);
        }
      }
    }
    // If a non-castellated ray entered through a cap ring directly, skip inner wall and plugs.
    if (!castellated && best.t < FAR) {
      let tzEnter = min((bottom - o.z) * invDz, (top - o.z) * invDz);
      if (best.t <= tzEnter + 1e-6) {
        return best;
      }
    }
  }
  let innerWall = prism(o.xy, d.xy, half, inner);
  if (innerWall.y < FAR && innerWall.y > near && innerWall.y < best.t) {
    let p = o + d * innerWall.y;
    if (p.z <= top && p.z >= bottom && (!castellated || onBoard(b, toWorldCS(b, p.xy, cs)))) {
      best = Surface(innerWall.y, vec3f(-outward(p.xy, half), 0.0), MEETS_PLATING, dir);
    }
  }
  // Across the bore (IPC-4761): skip completely when none of the fill/cover flags are set.
  if (hasDz && (flags & (COVERED_FRONT | COVERED_BACK | PLUGGED_FRONT | PLUGGED_BACK | FILLED | CAPPED)) != 0u) {
    let recess = (top - bottom) * PLUG_RECESS;
    for (var end = 0u; end < 2u; end += 1u) {
      let front = end == 1u;
      let covered = (flags & select(COVERED_BACK, COVERED_FRONT, front)) != 0u;
      let plugged = (flags & select(PLUGGED_BACK, PLUGGED_FRONT, front)) != 0u;
      let filled = (flags & FILLED) != 0u;
      let capped = (flags & CAPPED) != 0u;
      if (!(covered || plugged || filled || capped)) { continue; }
      let face = select(bottom, top, front);
      var plane = face;
      var meets = MEETS_RESIN;
      if (capped) { meets = MEETS_PLATING; }
      else if (covered) { meets = MEETS_COVER; }
      else if (!filled) { plane = face + select(recess, -recess, front); }
      let t = (plane - o.z) * invDz;
      let p = o + d * t;
      if (t > near && t < best.t && segmentDistance(p.xy, half) < inner && (!castellated || onBoard(b, toWorldCS(b, p.xy, cs)))) {
        best = Surface(t, vec3f(0.0, 0.0, select(-1.0, 1.0, front)), meets, dir);
      }
    }
  }
  if (best.t < FAR) {
    best.normal = vec3f(turnCS(best.normal.xy, cs.x, cs.y), best.normal.z);
  }
  return best;
}

fn hitDepth(world: vec3f, dir: vec3f, t: f32) -> f32 {
  let clip = globals.viewProjection * vec4f(world + dir * t, 1.0);
  return clip.z / clip.w;
}

struct ColorOut {
  @location(0) color: vec4f,
  @builtin(frag_depth) depth: f32,
};
struct PickOut {
  @location(0) pick: vec4u,
  @builtin(frag_depth) depth: f32,
};

@fragment fn fs_barrel(input: BarrelOut) -> ColorOut {
  let b = barrels[input.barrel];
  // Early-out before raycasting when unplated on a hidden board or unlit under isolation.
  let unplated = (b.ids.w & UNPLATED) != 0u;
  if (unplated && view.board == 0u) { discard; }
  let lit = !unplated && netLit(b.ids.x);
  if (!unplated && view.isolate == 1u && !lit) { discard; }
  let hit = surface(input);
  if (hit.t >= FAR) { discard; }
  var out: ColorOut;
  out.depth = hitDepth(input.world, hit.dir, hit.t);
  // An unplated hole is a bare drill wall in the substrate's colour, shown with the board.
  if (unplated) {
    let light = normalize(globals.lightDirection.xyz);
    out.color = vec4f(view.wallColor.rgb * (0.62 + max(dot(hit.normal, light), 0.0) * 0.72), 1.0);
    return out;
  }
  if (view.overlay == 1u) {
    let value = values[b.ids.x];
    if (present(value)) {
      out.color = vec4f(fieldColor(normalized(value)), 1.0);
      return out;
    }
  }
  let light = normalize(globals.lightDirection.xyz);
  // Resin and covers are not the net's copper: they keep their own colour.
  if (hit.meets != MEETS_PLATING) {
    let cover = select(view.coverBack.rgb, view.coverColor.rgb, hit.normal.z > 0.0);
    let surfaceColor = select(RESIN, cover, hit.meets == MEETS_COVER);
    out.color = vec4f(surfaceColor * (0.62 + max(dot(hit.normal, light), 0.0) * 0.72), 1.0);
    return out;
  }
  var base = view.color.rgb;
  if (lit) {
    base = litColor(select(0u, nets[b.ids.x], b.ids.x < arrayLength(&nets))) * 1.25;
  } else if (globals.hasHighlight > 0.5) {
    base = mix(base, vec3f(0.12, 0.14, 0.17), 0.58);
  }
  out.color = vec4f(base * (0.38 + max(dot(hit.normal, light), 0.0) * 0.72), 1.0);
  return out;
}

@fragment fn fs_barrel_pick(input: BarrelOut) -> PickOut {
  let hit = surface(input);
  let b = barrels[input.barrel];
  if (hit.t >= FAR || (view.isolate == 1u && !netLit(b.ids.x)) || ((b.ids.w & UNPLATED) != 0u && view.board == 0u)) { discard; }
  var out: PickOut;
  // A ghost is seen through: at the cleared depth, it is picked only where nothing solid is.
  out.depth = select(hitDepth(input.world, hit.dir, hit.t), 0.0, PICK_PASS == 2u);
  out.pick = vec4u(PICK_TAG, b.ids.x + 1u, 0u, 0u);
  return out;
}
`;var Tt=`
struct Globals {
  viewProjection: mat4x4f,
  activeNet: u32,
  selectedLayer: u32,
  time: f32,
  hasHighlight: f32,
  selectedFeature: u32,
  padding0: u32,
  padding1: u32,
  padding2: u32,
  lightDirection: vec4f,
};
struct Arrow {
  base: vec4f,
  dir: vec4f,
  ids: vec4u,
};
@group(0) @binding(0) var<uniform> globals: Globals;
@group(0) @binding(1) var<storage, read> arrows: array<Arrow>;
@group(0) @binding(2) var<storage, read> layerOffsets: array<f32>;
// 1 for each layer whose copper this frame drew: arrows show only on it.
@group(0) @binding(4) var<storage, read> drawnLayers: array<u32>;
${Ce(3)}

struct ArrowOut {
  @builtin(position) position: vec4f,
  @location(0) @interpolate(flat) outline: u32,
  @location(1) @interpolate(flat) share: f32,
};


@vertex fn vs_arrow(@builtin(vertex_index) vertex: u32, @builtin(instance_index) instance: u32) -> ArrowOut {
  let count = arrayLength(&arrows);
  let outline = instance < count;
  let arrow = arrows[instance % count];
  let length = arrow.dir.z;
  let half = arrow.base.w;
  let head = min(0.45 * length, 4.0 * half);
  let neck = length - head;
  // Shaft quad, then head triangle; x along the arrow from its tail, y across.
  var shape = array<vec2f, 9>(
    vec2f(0.0, -half), vec2f(neck, -half), vec2f(neck, half),
    vec2f(0.0, -half), vec2f(neck, half), vec2f(0.0, half),
    vec2f(neck, -2.4 * half), vec2f(length, 0.0), vec2f(neck, 2.4 * half));
  var local = shape[vertex] - vec2f(0.5 * length, 0.0);
  if (outline) {
    // Grown about the arrow's centre by a fixed rim.
    let rim = 0.9 * half;
    local = local * vec2f((length + 2.0 * rim) / max(length, 1e-12), (half + rim) / max(half, 1e-12));
  }
  let along = arrow.dir.xy;
  let across = vec2f(-along.y, along.x);
  let offset = 0.5 * (layerOffsets[arrow.ids.x] + layerOffsets[arrow.ids.y]);
  let point = arrow.base.xy + along * local.x + across * local.y;
  var out: ArrowOut;
  out.position = globals.viewProjection * vec4f(point, arrow.base.z + offset, 1.0);
  if (drawnLayers[arrow.ids.x] == 0u) { out.position = vec4f(0.0, 0.0, 2.0, 1.0); }
  out.outline = select(0u, 1u, outline);
  out.share = clamp(arrow.dir.w, 0.0, 1.0);
  return out;
}

@fragment fn fs_arrow(input: ArrowOut) -> @location(0) vec4f {
  return select(vec4f(ramp(input.share, 1u), 1.0), palette.outline, input.outline == 1u);
}
`;var Dt=Object.freeze(["kicad_monkey.materialization.a1","kicad_monkey.materialization.a0"]),ht=1e3;function Pe(e,t,r=ht){let n=e.lowerSlice(t,r);try{return{shapes:new Uint32Array(n.shapes()),subtractShapes:n.subtractShapes(),fanVertices:new Float32Array(n.fanVertices()),covers:new Uint32Array(n.covers()),batches:new Uint32Array(n.batches()),contourEdges:new Float32Array(n.contourEdges()),contourEdgeOperations:new Uint32Array(n.contourEdgeOperations()),shapeCuts:new Uint32Array(n.shapeCuts()),edgeCuts:new Uint32Array(n.edgeCuts()),cutIndices:new Uint32Array(n.cutIndices()),outlineEdges:new Float32Array(n.outlineEdges()),outlineShapes:new Uint32Array(n.outlineShapes()),stats:JSON.parse(n.statsJson())}}finally{n.free()}}var Nt=Object.freeze({unplated:2,tentedFront:4,tentedBack:8,coveredFront:16,coveredBack:32,pluggedFront:64,pluggedBack:128,filled:256,capped:512,castellated:1024,via:Le});function Be(e,t=1536){if(!e||e.length<12)return null;let[r,n,a,s]=[1/0,1/0,-1/0,-1/0];for(let h=0;h+3<e.length;h+=4)r=Math.min(r,e[h],e[h+2]),a=Math.max(a,e[h],e[h+2]),n=Math.min(n,e[h+1],e[h+3]),s=Math.max(s,e[h+1],e[h+3]);let o=1;[r,n,a,s]=[r-o,n-o,a+o,s+o];let c=Math.max(Math.max(a-r,s-n)/t,.02),p=Math.max(1,Math.ceil((a-r)/c)),f=Math.max(1,Math.ceil((s-n)/c)),v=new Uint8Array(p*f),g=Array.from({length:f},()=>[]);for(let h=0;h+3<e.length;h+=4){let[S,b,y,m]=[e[h],e[h+1],e[h+2],e[h+3]];if(b===m)continue;let k=Math.max(0,Math.ceil((Math.min(b,m)-n)/c-.5)),O=Math.min(f-1,Math.floor((Math.max(b,m)-n)/c-.5));for(let L=k;L<=O;L+=1)g[L].push(h)}let E=[];for(let h=0;h<f;h+=1){let S=n+(h+.5)*c;E.length=0;for(let b of g[h]){let[y,m,k,O]=[e[b],e[b+1],e[b+2],e[b+3]];m<=S!=O<=S&&E.push(y+(S-m)/(O-m)*(k-y))}E.sort((b,y)=>b-y);for(let b=0;b+1<E.length;b+=2){let y=Math.max(0,Math.ceil((E[b]-r)/c-.5)),m=Math.min(p-1,Math.floor((E[b+1]-r)/c-.5));m>=y&&v.fill(1,h*p+y,h*p+m+1)}}return{data:v,width:p,height:f,originMm:[r,n],pitchMm:c}}var yt="prism-bundle-cache-a0",Fe=yt;var Ft=600*1e3,Wt=720*60*60*1e3,Ut=2*1024*1024*1024;function We(e){return`a_${encodeURIComponent(e)}`}var bt={Uint8Array,Uint32Array,Float32Array};function Ue(e,t,r,n){return`analytic-lowered-a2/${e}/${t}/${r}/${n}`}function Te(e){let t=[],r=[];for(let[v,g]of Object.entries(e)){if(!ArrayBuffer.isView(g))continue;let E=g.constructor.name;if(!bt[E])throw new TypeError(`cannot cache a ${E} (${v})`);t.push({name:v,kind:E,length:g.length}),r.push(new Uint8Array(g.buffer,g.byteOffset,g.byteLength))}let n=Object.fromEntries(Object.entries(e).filter(([,v])=>!ArrayBuffer.isView(v))),a=new TextEncoder().encode(JSON.stringify({fields:t,rest:n})),s=Math.ceil(a.length/4)*4,o=8+s+r.reduce((v,g)=>v+Math.ceil(g.length/4)*4,0),c=new Uint8Array(o),p=new DataView(c.buffer);p.setUint32(0,1280527440,!0),p.setUint32(4,a.length,!0),c.set(a,8);let f=8+s;for(let v of r)c.set(v,f),f+=Math.ceil(v.length/4)*4;return c}var D=8,M=D*D,q=512,Ye=1536,de=512,me=15e-5,xe=1e-5,_e=1e-4;function Ee(e,t,r,n){if(n<q)return null;let a=new Float32Array(e.buffer,e.byteOffset,e.byteLength/4),s=1/0,o=1/0,c=-1/0,p=-1/0;for(let _=0;_<n;_+=1){let A=(r+_)*7,z=a[A],w=a[A+1],d=a[A+2],l=a[A+3];z<s&&(s=z),d<s&&(s=d),z>c&&(c=z),d>c&&(c=d),w<o&&(o=w),l<o&&(o=l),w>p&&(p=w),l>p&&(p=l)}let f=c-s,v=p-o;if(!(f>1e-6)||!(v>1e-6))return null;let g=D/f,E=D/v,h=new Uint32Array(M),S=new Uint8Array(n);for(let _=0;_<n;_+=1){let A=(r+_)*7,z=.5*(a[A]+a[A+2]),w=.5*(a[A+1]+a[A+3]),d=Math.min(D-1,Math.max(0,(z-s)*g|0)),i=Math.min(D-1,Math.max(0,(w-o)*E|0))*D+d;S[_]=i,h[i]+=1}let b=new Uint32Array(M),y=r;for(let _=0;_<M;_+=1)b[_]=y,y+=h[_];let m=new Uint32Array(b),k=new Float32Array(M).fill(1/0),O=new Float32Array(M).fill(1/0),L=new Float32Array(M).fill(-1/0),T=new Float32Array(M).fill(-1/0);for(let _=0;_<n;_+=1){let A=S[_],z=(r+_)*7,w=m[A]*7;m[A]+=1;for(let C=0;C<7;C+=1)t[w+C]=e[z+C];let d=a[z],l=a[z+1],i=a[z+2],x=a[z+3];d<k[A]&&(k[A]=d),i<k[A]&&(k[A]=i),d>L[A]&&(L[A]=d),i>L[A]&&(L[A]=i),l<O[A]&&(O[A]=l),x<O[A]&&(O[A]=x),l>T[A]&&(T[A]=l),x>T[A]&&(T[A]=x)}let N=[];for(let _=0;_<M;_+=1)h[_]&&N.push({first:b[_],count:h[_],x0:k[_]*.001-me,y0:-T[_]*.001-me,x1:L[_]*.001+me,y1:-O[_]*.001+me});return N}function vt(e,t,r,n){if(n<Ye||n%3!==0)return null;let a=n/3,s=1/0,o=1/0,c=-1/0,p=-1/0,f=r*2,v=f+n*2;for(let w=f;w<v;w+=2){let d=e[w],l=e[w+1];d<s&&(s=d),d>c&&(c=d),l<o&&(o=l),l>p&&(p=l)}let g=c-s,E=p-o;if(!(g>1e-6)||!(E>1e-6))return null;let h=D/g,S=D/E,b=new Uint32Array(M),y=new Uint8Array(a),m=1/3;for(let w=0;w<a;w+=1){let d=f+w*6,l=(e[d]+e[d+2]+e[d+4])*m,i=(e[d+1]+e[d+3]+e[d+5])*m,x=Math.min(D-1,Math.max(0,(l-s)*h|0)),R=Math.min(D-1,Math.max(0,(i-o)*S|0))*D+x;y[w]=R,b[R]+=1}let k=new Uint32Array(M),O=r;for(let w=0;w<M;w+=1)k[w]=O,O+=b[w]*3;let L=new Uint32Array(k),T=new Float32Array(M).fill(1/0),N=new Float32Array(M).fill(1/0),_=new Float32Array(M).fill(-1/0),A=new Float32Array(M).fill(-1/0);for(let w=0;w<a;w+=1){let d=y[w],l=f+w*6,i=L[d]*2;L[d]+=3;let x=e[l],C=e[l+1],R=e[l+2],I=e[l+3],F=e[l+4],P=e[l+5];t[i]=x,t[i+1]=C,t[i+2]=R,t[i+3]=I,t[i+4]=F,t[i+5]=P;let B=x<R?x:R;F<B&&(B=F);let H=x>R?x:R;F>H&&(H=F);let W=C<I?C:I;P<W&&(W=P);let U=C>I?C:I;P>U&&(U=P),B<T[d]&&(T[d]=B),H>_[d]&&(_[d]=H),W<N[d]&&(N[d]=W),U>A[d]&&(A[d]=U)}let z=[];for(let w=0;w<M;w+=1)b[w]&&z.push({firstVertex:k[w],vertexCount:b[w]*3,x0:T[w]*.001-xe,y0:-A[w]*.001-xe,x1:_[w]*.001+xe,y1:-N[w]*.001+xe});return z}function He(e,t,r,n,a=null){if(n<de)return null;let s=new Float32Array(e.buffer,e.byteOffset,e.byteLength/4),o=new Float32Array(n),c=new Float32Array(n),p=new Float32Array(n),f=new Float32Array(n),v=1/0,g=1/0,E=-1/0,h=-1/0;for(let l=0;l<n;l+=1){let i=(r+l)*20,x=s[i+4],C=s[i+5],R=s[i+6],I=s[i+7],F=s[i+8],P=s[i+9],B=s[i+10],H=s[i+11],W=s[i+12],U=s[i+13],X=x*B+C*H+F,K=R*B+I*H+P,G=x*W+C*H+F,ue=R*W+I*H+P,pe=x*B+C*U+F,he=R*B+I*U+P,ye=x*W+C*U+F,be=R*W+I*U+P,J=X<G?X:G;pe<J&&(J=pe),ye<J&&(J=ye);let Z=X>G?X:G;pe>Z&&(Z=pe),ye>Z&&(Z=ye);let Q=K<ue?K:ue;he<Q&&(Q=he),be<Q&&(Q=be);let ee=K>ue?K:ue;he>ee&&(ee=he),be>ee&&(ee=be),o[l]=J,c[l]=Q,p[l]=Z,f[l]=ee,J<v&&(v=J),Z>E&&(E=Z),Q<g&&(g=Q),ee>h&&(h=ee)}let S=E-v,b=h-g;if(!(S>1e-6)||!(b>1e-6))return null;let y=D/S,m=D/b,k=new Uint32Array(M),O=new Uint8Array(n);for(let l=0;l<n;l+=1){let i=.5*(o[l]+p[l]),x=.5*(c[l]+f[l]),C=Math.min(D-1,Math.max(0,(i-v)*y|0)),I=Math.min(D-1,Math.max(0,(x-g)*m|0))*D+C;O[l]=I,k[I]+=1}let L=new Uint32Array(M),T=r;for(let l=0;l<M;l+=1)L[l]=T,T+=k[l];let N=new Uint32Array(L),_=new Float32Array(M).fill(1/0),A=new Float32Array(M).fill(1/0),z=new Float32Array(M).fill(-1/0),w=new Float32Array(M).fill(-1/0);for(let l=0;l<n;l+=1){let i=O[l],x=N[i];N[i]+=1,a&&(a[l]=x-r);let C=(r+l)*20,R=x*20;for(let I=0;I<20;I+=1)t[R+I]=e[C+I];o[l]<_[i]&&(_[i]=o[l]),p[l]>z[i]&&(z[i]=p[l]),c[l]<A[i]&&(A[i]=c[l]),f[l]>w[i]&&(w[i]=f[l])}let d=[];for(let l=0;l<M;l+=1)k[l]&&d.push({first:L[l],count:k[l],x0:_[l]*.001-_e,y0:-w[l]*.001-_e,x1:z[l]*.001+_e,y1:-A[l]*.001+_e});return d}function $e({data:e,width:t,height:r}){let n=t+2,a=r+2,s=new Uint8Array(n*a);for(let o=0;o<r;o+=1){let c=o*t,p=o*n;for(let f=0;f<t;f+=1)e[c+f]&&(s[p+f]=s[p+f+1]=s[p+f+2]=1)}for(let o=s.length-1;o>=n;o-=1)s[o]|=s[o-n]|(o>=2*n?s[o-2*n]:0);return{data:s,width:n,height:a}}function Ve(e,t=!1){let r={...e,prebucketed:!0},n=e.batches||new Uint32Array(0),a=e.fanVertices||new Float32Array(0),s=!1,o=[];for(let y=0;y<n.length;y+=5){let[,m,k]=n.subarray(y,y+5),O=null;a.length&&k>=Ye&&k%3===0&&(s||(a=new Float32Array(e.fanVertices),s=!0),O=vt(e.fanVertices,a,m,k)),o.push(O)}r.fanVertices=a,r.batchTiles=o;let c=e.shapes||new Uint32Array(0),p=c.length/20,f=e.subtractShapes||0,v=p-f,g=c,E=null,h=null,S=null,b=null;if((f>=de||v>=de)&&(g=new Uint32Array(c),f>=de&&(S=new Uint32Array(f),E=He(c,g,0,f,S),E||(S=null)),v>=de&&(b=new Uint32Array(v),h=He(c,g,f,v,b),h||(b=null))),r.shapes=g,r.subtractShapeTiles=E,r.addShapeTiles=h,t){let y=e.edgeWords?e:qe(e),{edgeWords:m,cutWords:k,regionEdges:O,skirtEdges:L}=y,T=m,N=null,_=null;if((O>=q||L>=q||!!(b&&L>0))&&(T=new Uint32Array(m),O>=q&&(N=Ee(m,T,0,O)),L>=q&&(_=Ee(m,T,O,L)),b&&L>0))for(let w=O;w<O+L;w+=1){let d=T[w*7+4];if(d&1073741824){let l=d&-1073741825;l<b.length&&(T[w*7+4]=(1073741824|b[l])>>>0)}}let z=k;if((S||b)&&k.length>0){let w=e.shapeCuts?e.shapeCuts.length:v>0&&k.length>=v*2&&k[0]>=v*2?v*2:0;if(b&&w===v*2||S&&k.length>w){if(z=new Uint32Array(k),b&&w===v*2)for(let d=0;d<v;d+=1){let l=b[d];z[l*2]=k[d*2],z[l*2+1]=k[d*2+1]}if(S)for(let d=w;d<z.length;d+=1){let l=k[d];l<S.length&&(z[d]=S[l])}}}r.edgeWords=T,r.cutWords=z,r.regionEdges=O,r.skirtEdges=L,r.regionTiles=N,r.skirtTiles=_,r.edgesRemapped=!0}return r}function je(e,t){let r=new Float32Array(e.buffer,e.byteOffset+t*20*4,20),[n,a,s,o,c,p]=[r[4],r[5],r[6],r[7],r[8],r[9]],f=[1/0,1/0,-1/0,-1/0];for(let[v,g]of[[r[10],r[11]],[r[12],r[11]],[r[10],r[13]],[r[12],r[13]]]){let E=n*v+a*g+c,h=s*v+o*g+p;f[0]=Math.min(f[0],E),f[1]=Math.min(f[1],h),f[2]=Math.max(f[2],E),f[3]=Math.max(f[3],h)}return f}function qe(e){let t=e.contourEdges||new Float32Array(0),r=e.contourEdgeOperations||new Uint32Array(0),n=e.shapeCuts||new Uint32Array(0),a=e.edgeCuts||new Uint32Array(0),s=e.cutIndices||new Uint32Array(0),o=n.length,c=new Uint32Array(Math.max(1,o+s.length));for(let y=0;y<o;y+=2)c[y]=n[y]+o,c[y+1]=n[y+1];c.set(s,o);let p=e.outlineEdges||new Float32Array(0),f=e.outlineShapes||new Uint32Array(0),v=Math.min(t.length/4,r.length),g=new Uint32Array(Math.max(1,v+f.length)*7),E=new Uint32Array(t.buffer,t.byteOffset,t.length),h=0;for(let y=0;y<v;y+=1){if(r[y]&2147483648)continue;let m=h*7;g[m]=E[y*4],g[m+1]=E[y*4+1],g[m+2]=E[y*4+2],g[m+3]=E[y*4+3],g[m+4]=r[y],g[m+5]=(a[y*2]??0)+o,g[m+6]=a[y*2+1]??0,h+=1}let S=h,b=new Uint32Array(p.buffer,p.byteOffset,p.length);for(let y=0;y<f.length;y+=1){let m=h*7;g[m]=b[y*4],g[m+1]=b[y*4+1],g[m+2]=b[y*4+2],g[m+3]=b[y*4+3],g[m+4]=(1073741824|f[y])>>>0,h+=1}return{edgeWords:g,cutWords:c,regionEdges:S,skirtEdges:h-S}}function gt(e,t,r=.05){let n=t.shapes.subarray(0,t.subtractShapes*20),a=e.shapes.length/20,s=new Uint32Array(e.shapes.length+n.length);s.set(e.shapes),s.set(n,e.shapes.length);let o=n.length/20,c=new Float64Array(o*4),[p,f,v,g]=[1/0,1/0,-1/0,-1/0];for(let i=0;i<o;i+=1){let x=je(n,i);c.set(x,i*4),p=Math.min(p,x[0]),f=Math.min(f,x[1]),v=Math.max(v,x[2]),g=Math.max(g,x[3])}let[E,h]=[Math.floor(p),Math.floor(f)],S=o?Math.floor(v)-E+1:0,b=o?Math.floor(g)-h+1:0,y=(i,x,C)=>Math.min(C-1,Math.max(0,Math.floor(i)-x)),m=new Uint32Array(S*b+1),k=(i,x)=>{let[C,R]=[y(c[i*4],E,S),y(c[i*4+2],E,S)],[I,F]=[y(c[i*4+1],h,b),y(c[i*4+3],h,b)];for(let P=C;P<=R;P+=1)for(let B=I;B<=F;B+=1)x(P*b+B)};for(let i=0;i<o;i+=1)k(i,x=>{m[x+1]+=1});for(let i=0;i<S*b;i+=1)m[i+1]+=m[i];let O=new Uint32Array(m[S*b]),L=m.slice(0,S*b);for(let i=0;i<o;i+=1)k(i,x=>{O[L[x]++]=i});let T=[],N=[],_=new Uint32Array(o),A=0,z=(i,x,C,R)=>{let I=T.length;if(A+=1,o&&Math.floor(C)>=E&&Math.floor(i)<=E+S-1&&Math.floor(R)>=h&&Math.floor(x)<=h+b-1){let[F,P]=[y(i,E,S),y(C,E,S)],[B,H]=[y(x,h,b),y(R,h,b)];for(let W=F;W<=P;W+=1)for(let U=B;U<=H;U+=1){let X=W*b+U;for(let K=m[X];K<m[X+1];K+=1){let G=O[K];_[G]!==A&&(_[G]=A,c[G*4]<=C&&i<=c[G*4+2]&&c[G*4+1]<=R&&x<=c[G*4+3]&&T.push(a+G))}}}N.push(I,T.length-I)};for(let i=e.subtractShapes;i<a;i+=1){let x=je(e.shapes,i);z(x[0]-r,x[1]-r,x[2]+r,x[3]+r)}let w=a-e.subtractShapes,d=e.contourEdges||new Float32Array(0);for(let i=0;i+3<d.length;i+=4)z(Math.min(d[i],d[i+2])-r,Math.min(d[i+1],d[i+3])-r,Math.max(d[i],d[i+2])+r,Math.max(d[i+1],d[i+3])+r);let l=qe({...e,shapeCuts:new Uint32Array(N.slice(0,w*2)),edgeCuts:new Uint32Array(N.slice(w*2)),cutIndices:new Uint32Array(T)});return{shapes:s,...l}}function Ke(e,t,r=.05){let n=gt(e,t,r),{edgeWords:a,cutWords:s,regionEdges:o,skirtEdges:c}=n,p=a,f=null,v=null;return(o>=q||c>=q)&&(p=new Uint32Array(a),o>=q&&(f=Ee(a,p,0,o)),c>=q&&(v=Ee(a,p,o,c))),{shapes:n.shapes,edgeWords:p,cutWords:s,regionEdges:o,skirtEdges:c,regionTiles:f,skirtTiles:v,edgesRemapped:!0}}var mt=6,xt=64*1024*1024,Xe=null,V=new Map,ke=0,Me=Promise.resolve();function Qe(e="default"){let t=e||"default",r=V.get(t);return r?(V.delete(t),V.set(t,r),r):null}function _t(){for(let e of V.values())e.pack.free();V.clear(),ke=0}function At(){for(let[e,t]of V){if(V.size<=mt&&(ke<=xt||V.size<=1))break;t.pack.free(),ke-=t.byteLength,V.delete(e)}}async function Et(e,t,r,n="default"){let a=n||"default",s=Qe(a);if(s)return s.header;Xe??=Oe({module_or_path:r||t}),await Xe;let o=new Uint8Array(e),c=new te(o),p=JSON.parse(c.headerJson());return V.set(a,{pack:c,header:p,byteLength:o.byteLength}),ke+=o.byteLength,At(),p}var Je=null;async function kt(e,t,r){if(!e||typeof navigator>"u"||!navigator.storage?.getDirectory)return!1;try{Je??=navigator.storage.getDirectory().then(o=>o.getDirectoryHandle(Fe,{create:!0}));let n=We(Ue(e.cacheKey,e.wasmKey,e.toleranceNm,t)),s=await(await(await Je).getFileHandle(n,{create:!0})).createSyncAccessHandle();try{s.truncate(0);let o=s.write(r,{at:0});return s.flush(),o===r.byteLength}finally{s.close()}}catch{return!1}}async function Ze(e,t){let r=[];for(let[n,a]of t)await kt(e,n,a)&&r.push([n,a.byteLength]);return r}var St={lower({keys:e,toleranceNm:t,store:r,edgeKeys:n},a){let s=Array.isArray(n)?new Set(n):null,o={},c=[];for(let f of e){let v=Pe(a,f,t),g=Ve(v,!s||s.has(f));o[f]=Te(g),c.push(o[f].buffer)}let p=r?e.map(f=>[f,o[f].slice()]):[];return[{lowered:o},c,()=>Ze(r,p)]},step({key:e,copper:t,mask:r,store:n}){let a=Te(Ke(t,r)),s=n?[[e,a.slice()]]:[];return[{step:a},[a.buffer],()=>Ze(n,s)]},clip({outline:e}){let t=Be(e);if(!t)return[{clip:null},[]];let r=$e(t),n={data:r.data,width:r.width,height:r.height,originMm:[t.originMm[0]-t.pitchMm,t.originMm[1]-t.pitchMm],pitchMm:t.pitchMm,dilated:!0};return[{clip:n},[n.data.buffer]]},barrels(e,t){let r=t.barrelRecords();try{let n={floats:new Float32Array(r.floats()),words:new Uint32Array(r.words()),skipped:r.skipped()};return[{barrels:n},[n.floats.buffer,n.words.buffer]]}finally{r.free()}},netIndices({count:e},t){let r=new Uint32Array(t.operationNetIndices(e));return[{indices:r},[r.buffer]]},binding({index:e},t){return[{binding:JSON.parse(t.bindingJson(e))},[]]}};self.onmessage=async({data:e})=>{if(e.type==="open"){Me=Et(e.bytes,e.wasmUrl,e.wasmModule,e.packKey);try{self.postMessage({id:0,header:await Me})}catch(a){self.postMessage({id:0,error:a instanceof Error?a.message:String(a)})}return}if(e.type==="close"){_t();return}let{id:t}=e,r=!1,n=[];try{let a=null;if(e.type!=="step"&&e.type!=="clip"){await Me;let f=Qe(e.packKey);if(!f)throw new Error("no pack is open");a=f.pack}let s=St[e.type];if(!s)throw new Error(`unknown message ${e.type}`);let[o,c,p]=await s(e,a);self.postMessage({id:t,...o},c),r=!0,p&&(n=await p())}catch(a){r||self.postMessage({id:t,error:a instanceof Error?a.message:String(a)})}finally{e.store&&self.postMessage({id:-t,stored:n})}};
