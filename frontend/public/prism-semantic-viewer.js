function ma(t,e=()=>""){let s=new Map;for(let r of t){let n=`${e(r)}:${JSON.stringify(r.material)}`;s.has(n)||s.set(n,[]),s.get(n).push(r)}return[...s.values()].map(r=>{let a=r.reduce((h,u)=>h+u.position.length/3,0),n=r.reduce((h,u)=>h+u.indices.length,0),i=new Float32Array(a*3),o=new Float32Array(a*3),c=new Uint32Array(a),l=new Uint32Array(a),d=new Uint32Array(n),f=0,b=0,m=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let h of r){let u=h.position.length/3;i.set(h.position,f*3),o.set(h.normal,f*3),c.set(h.netId,f),l.set(h.objectFeatureId,f);for(let g=0;g<h.indices.length;g+=1)d[b+g]=Number(h.indices[g])+f;h.bounds&&(m[0]=Math.min(m[0],h.bounds[0]),m[1]=Math.min(m[1],h.bounds[1]),m[2]=Math.min(m[2],h.bounds[2]),m[3]=Math.max(m[3],h.bounds[3]),m[4]=Math.max(m[4],h.bounds[4]),m[5]=Math.max(m[5],h.bounds[5])),f+=u,b+=h.indices.length}return{position:i,normal:o,netId:c,objectFeatureId:l,indices:d,material:r[0].material,groupKey:e(r[0]),bounds:Number.isFinite(m[0])?m:null}})}function Rs(t){return!t||t.length!==6?null:[t[0]/1e3,-t[4]/1e3,t[2]/1e3,t[3]/1e3,-t[1]/1e3,t[5]/1e3]}function or(t){let e=t?.min||[0,0,0],s=t?.max||[.08,.0016,.05];return[e[0],-s[2],e[1],s[0],-e[2],s[1]]}function Ns(t){let e=t.filter(s=>Array.isArray(s)&&s.length===6);return e.length?e.reduce((s,r)=>[Math.min(s[0],r[0]),Math.min(s[1],r[1]),Math.min(s[2],r[2]),Math.max(s[3],r[3]),Math.max(s[4],r[4]),Math.max(s[5],r[5])],[...e[0]]):null}function wl(t){let e=t.replace("#","");return[0,2,4].map(s=>parseInt(e.slice(s,s+2),16)/255)}var fm="#c83434",hm="#4d7fc4",ga=["#7fc87f","#ce7d2c","#4fcbcb","#db628b","#a7a5c6","#28ccd9","#e8b2a7","#f2eda1","#8dcb81","#ed7c33","#5bc3eb","#f76f8e","#a7a5c6","#28ccd9","#e8b2a7","#f2eda1","#ed7c33","#5bc3eb","#f76f8e","#a7a5c6","#28ccd9","#e8b2a7","#f2eda1","#ed7c33","#5bc3eb","#f76f8e","#a7a5c6","#28ccd9","#e8b2a7","#f2eda1"];function Oi(t,e=0){if(t==="F.Cu")return fm;if(t==="B.Cu")return hm;let s=/^In(\d+)\.Cu$/.exec(String(t||""))?.[1],r=s?Number(s)-1:e;return ga[(r%ga.length+ga.length)%ga.length]}function xl(t,e){if(typeof t?.color=="string"&&/^#[0-9a-fA-F]{6}$/.test(t.color))return[...wl(t.color),1];let s=String(t?.name||""),r=Math.max(0,e.findIndex(a=>a.name===s)-1);return[...wl(Oi(s,r)),1]}var ir=Object.freeze({gold:[.83,.69,.37,1],silver:[.74,.75,.77,1],copper:[.76,.47,.28,1]});function Ml(t){let e=String(t||"").toLowerCase();return/hasl|hal\b|tin|silver|lead/.test(e)?ir.silver:/osp|bare|none/.test(e)?ir.copper:ir.gold}function kl(t,e){let s=String(t?.name||"");return!!s&&(s===e[0]?.name||s===e[e.length-1]?.name)}var El="prism.viewer_3d.analytic.a0",Fi={"F.SilkS":"#f2f2f2","B.SilkS":"#dddddd","F.Mask":"#316d4f","B.Mask":"#275840","F.Paste":"#c5cbd3","B.Paste":"#aeb7c2"},pm="#2f6b4f",bm={green:"#316d4f",red:"#a5272a",blue:"#1f4f8a",yellow:"#c9a227",white:"#e6e6e6",black:"#1a1a1a",purple:"#5b2d7a"},gm={conductor:"copper",dielectric:"dielectric",solder_mask:"soldermask",silkscreen:"silkscreen",paste:"paste"},mm={copper:"copper",dielectric:"FR4",soldermask:"soldermask",silkscreen:"ink",paste:"paste"};function ym(t,e){let s=String(t?.maskColors?.[e]||"").trim();return/^#[0-9a-f]{6}$/i.test(s)?s:bm[s.toLowerCase()]||(e==="back"?Fi["B.Mask"]:Fi["F.Mask"])}function vm(t,e=null){let s=[...t?.stack?.slices||[]].sort((c,l)=>c.order-l.order),r=c=>Number(c.thickness_nm||0)/1e6,n=s.reduce((c,l)=>c+r(l),0)/2,i=0,o=[];for(let c of s){let l=gm[c.role],d=r(c),f=n-d/2;if(n-=d,!l)continue;let b=String(c.kicad_layer||c.key),m=Fi[b];l==="copper"&&(m=Oi(b,b==="F.Cu"||b==="B.Cu"?0:i++)),l==="soldermask"&&(m=ym(e,c.side==="back"?"back":"front")),l==="dielectric"&&(m=c.color||pm),o.push({id:o.length+1,uid:`layer_${c.key}`,name:b,role:l,z_mm:+f.toFixed(6)||0,thickness_mm:+d.toFixed(6),material:c.material_name||mm[l],color:m||"#8a8a8a",visibility_group:l==="dielectric"?"board":l,stack_index:c.order,side:c.side||null,sliceKey:c.key})}return o}function wm(t){let e=t?.chunks||[],s=e.filter(a=>String(a.slice_key||"").startsWith("dielectric")),r=null;for(let a of s.length?s:e){let n=a.bounds;if(!n)continue;let i=[n.min_x_nm,n.min_y_nm,n.max_x_nm,n.max_y_nm].map(o=>Number(o)/1e6);r=r?[Math.min(r[0],i[0]),Math.min(r[1],i[1]),Math.max(r[2],i[2]),Math.max(r[3],i[3])]:i}return r}var xm=1,Al=1073741824;function Mm(t,e){let s=t?.body_bounds,r=t?.affine;if(!s||!r)return null;let[a,n,i,o]=[1/0,1/0,-1/0,-1/0];for(let[b,m]of[[s.min_x_nm,s.min_y_nm],[s.max_x_nm,s.min_y_nm],[s.min_x_nm,s.max_y_nm],[s.max_x_nm,s.max_y_nm]]){let h=(r.m11*b+r.m12*m+Number(r.tx_nm))/1e6,u=(r.m21*b+r.m22*m+Number(r.ty_nm))/1e6;[a,n,i,o]=[Math.min(a,h),Math.min(n,u),Math.max(i,h),Math.max(o,u)]}let c=t.body_height_nm?Number(t.body_height_nm)/1e6:1,l=e/2,[d,f]=t.side==="back"?[-l-c,-l]:[l,l+c];return[a,n,d,i,o,f]}function Tl(t,e=null){let s=vm(t,e),r=[{id:0,uid:"",name:"",netClass:""}];for(let c of t?.nets||[])c?.name&&r.push({id:r.length,uid:String(c.key||c.name),name:String(c.name),netClass:String(c.net_class||""),aliases:[]});let a=Number(t?.stack?.board_thickness_nm||0)/1e6,n=(t?.components||[]).map((c,l)=>({id:l+1,featureId:xm+l,uid:String(c.source_uid||""),designator:String(c.refdes||""),footprint:String(c.footprint||""),side:c.side||null,nodeIndex:null,meshNames:[],boundsMm:Mm(c,a)})),i=wm(t);return{schema:"prism.analytic_scene.a0",bbox:i?{min:[i[0]/1e3,-a/2e3,i[1]/1e3],max:[i[2]/1e3,a/2e3,i[3]/1e3]}:null,componentsZOffsetMm:-a/2,layers:s,copperLayerIds:s.filter(c=>c.role==="copper").map(c=>c.id),nets:r,objectFeatures:[],components:n,tiles:[],barrels:[]}}var Pi={green:[.06,.16,.11,.83],red:[.52,.05,.05,.83],blue:[.05,.12,.42,.83],black:[.05,.05,.05,.85],white:[.9,.9,.9,.83],purple:[.3,.1,.4,.83],yellow:[.7,.62,.1,.83]},km=[.62,.63,.65,1],Sm=[.9,.9,.88,1],Em=t=>{let e=t/255;return e<=.04045?e/12.92:((e+.055)/1.055)**2.4};function Sl(t){let e=String(t||"").trim().toLowerCase(),s=/^#([0-9a-f]{6})([0-9a-f]{2})?$/.exec(e);if(s){let r=[0,2,4].map(n=>parseInt(s[1].slice(n,n+2),16)),a=s[2]?parseInt(s[2],16)/255:Pi.green[3];return[...r.map(n=>+Em(n).toFixed(4)),+a.toFixed(4)]}return[...Pi[e]||Pi.green]}function Il(t){let e=t?.maskColors?.front||"";return{soldermask:{front:Sl(e),back:Sl(t?.maskColors?.back||e)},paste:[...km],silkscreen:[...Sm]}}var _l=`:host,
:root {
  color-scheme: dark;
  --shell: var(--prism-shell, #09090b);
  --panel: var(--prism-panel, #09090b);
  --panel-raised: var(--prism-panel-raised, #18181b);
  --control: var(--prism-control, #18181b);
  --control-hover: var(--prism-control-hover, #27272a);
  --foreground: var(--prism-foreground, #fafafa);
  --muted: var(--prism-muted, #a1a1aa);
  --border: var(--prism-border, #27272a);
  --primary: var(--prism-primary, #3b82f6);
  --primary-foreground: var(--prism-primary-foreground, var(--panel));
  --surface: var(--prism-shell, #09090b);
  --stackup-via-thru: color-mix(in srgb, var(--primary) 34%, var(--foreground));
  --stackup-via-blind: var(--primary);
  --stackup-via-buried: color-mix(in srgb, var(--primary) 58%, var(--muted));
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
}

:host {
  display: block;
  width: 100%;
  height: 100%;
  min-height: 0;
  overflow: hidden;
  background: var(--shell);
  color: var(--foreground);
}

html,
body {
  width: 100%;
  height: 100%;
  min-height: 0;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  overflow: hidden;
  background: var(--shell);
  color: var(--foreground);
}

button,
input {
  font: inherit;
}

#app {
  display: grid;
  grid-template-columns: 48px minmax(0, 1fr) 376px;
  height: 100%;
  min-height: 0;
  background: var(--shell);
  color: var(--foreground);
  transition: grid-template-columns 180ms ease;
}

#app.panel-collapsed {
  grid-template-columns: 48px minmax(0, 1fr) 46px;
}

.workspace-rail {
  position: relative;
  z-index: 8;
  display: flex;
  flex-direction: column;
  border-right: 1px solid var(--border);
  background: var(--panel);
}

.workspace-tab {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 132px;
  padding: 0;
  border: 0;
  border-bottom: 1px solid var(--border);
  background: transparent;
  color: var(--muted);
  cursor: pointer;
  font-size: 11px;
  font-weight: 700;
  writing-mode: vertical-rl;
  transform: rotate(180deg);
}

.workspace-tab:hover {
  background: var(--control);
  color: var(--foreground);
}

.workspace-tab.active {
  box-shadow: inset -2px 0 var(--primary);
  background: var(--panel-raised);
  color: var(--foreground);
}

.viewport-shell {
  position: relative;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  background: var(--surface);
}

#viewport {
  display: block;
  width: 100%;
  height: 100%;
}

#schematic-viewport {
  display: block;
  width: 100%;
  height: 100%;
  background: #0b0e13;
}

#schematic-dom-layer {
  position: absolute;
  inset: 0;
  z-index: 2;
  overflow: hidden;
  background: transparent;
  touch-action: none;
}

#schematic-flow-overlay {
  position: absolute;
  inset: 0;
  z-index: 3;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.svg-dom-page {
  position: absolute;
  left: 0;
  top: 0;
  transform-origin: 0 0;
  will-change: transform;
}

.svg-dom-page-svg {
  display: block;
  overflow: visible;
  background: #f4f1e7;
  box-shadow: 0 18px 58px rgba(0, 0, 0, 0.22);
}

.svg-dom-world-page {
  overflow: hidden;
  pointer-events: auto;
}

.svg-dom-world-page .svg-dom-page-svg {
  width: 100%;
  height: 100%;
  overflow: hidden;
  box-shadow: none;
}

#viewport[hidden],
#schematic-viewport[hidden],
#schematic-dom-layer[hidden],
#schematic-flow-overlay[hidden],
#bom-view[hidden] {
  display: none;
}

#bom-view {
  position: absolute;
  inset: 0;
  z-index: 2;
  overflow: hidden;
  background: var(--shell);
  color: var(--foreground);
}

.bom-workspace {
  display: grid;
  grid-template-rows: auto minmax(0, 1fr);
  height: 100%;
  min-height: 0;
}

.bom-toolbar {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 18px;
  padding: 18px 22px 14px;
  border-bottom: 1px solid var(--border);
  background: color-mix(in srgb, var(--panel) 88%, transparent);
  backdrop-filter: blur(14px);
}

.bom-toolbar h2 {
  margin: 2px 0 1px;
  color: var(--foreground);
  font-size: 20px;
  letter-spacing: 0;
}

.bom-toolbar span,
.bom-search span {
  color: var(--muted);
  font-size: 12px;
  font-weight: 650;
}

.bom-search {
  display: grid;
  gap: 6px;
  min-width: min(420px, 46vw);
}

.bom-search input {
  min-height: 38px;
  border: 1px solid var(--border);
  border-radius: 4px;
  background: var(--control);
  color: var(--foreground);
  padding: 0 11px;
  outline: none;
}

.bom-search input:focus {
  border-color: rgba(59, 130, 246, 0.7);
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.13);
}

.bom-content {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(320px, 24vw);
  min-height: 0;
}

.bom-content:not(:has(.bom-detail)) {
  grid-template-columns: minmax(0, 1fr);
}

.bom-table-wrap {
  min-width: 0;
  overflow: auto;
}

.bom-table {
  width: 100%;
  min-width: 1680px;
  border-collapse: separate;
  border-spacing: 0;
  color: var(--foreground);
  font-size: 12px;
}

.bom-table th {
  position: sticky;
  top: 0;
  z-index: 1;
  border-bottom: 1px solid var(--border);
  background: var(--panel-raised);
  color: var(--muted);
  padding: 9px 10px;
  text-align: left;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.bom-table td {
  max-width: 220px;
  border-bottom: 1px solid color-mix(in srgb, var(--border) 72%, transparent);
  padding: 9px 10px;
  vertical-align: top;
  white-space: normal;
  overflow-wrap: anywhere;
}

.bom-table tr {
  cursor: pointer;
}

.bom-table tr:hover td {
  background: color-mix(in srgb, var(--primary) 8%, transparent);
}

.bom-table tr.selected td {
  background: color-mix(in srgb, var(--primary) 15%, transparent);
}

.bom-reference-cell {
  min-width: 180px;
}

.bom-ref-chip {
  display: inline-flex;
  align-items: center;
  min-height: 22px;
  margin: 0 4px 4px 0;
  border: 1px solid color-mix(in srgb, var(--primary) 42%, var(--border));
  border-radius: 4px;
  background: color-mix(in srgb, var(--primary) 9%, var(--control));
  color: color-mix(in srgb, var(--primary) 45%, var(--foreground));
  padding: 2px 7px;
  cursor: pointer;
  font-size: 11px;
  font-weight: 750;
}

.bom-ref-chip:hover,
.bom-ref-chip.active {
  border-color: var(--primary);
  background: color-mix(in srgb, var(--primary) 24%, var(--control));
  color: var(--foreground);
}

.bom-ref-chip.detail {
  margin-bottom: 6px;
}

.bom-missing {
  color: #f59e0b;
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.bom-detail {
  min-width: 0;
  overflow: auto;
  border-left: 1px solid var(--border);
  background: color-mix(in srgb, var(--panel-raised) 90%, transparent);
  padding: 18px;
}

.bom-detail-head {
  border-bottom: 1px solid var(--border);
  padding-bottom: 14px;
}

.bom-detail-head h3 {
  margin: 4px 0;
  color: var(--foreground);
  font-size: 18px;
  line-height: 1.25;
  overflow-wrap: anywhere;
}

.bom-detail-head span {
  color: var(--muted);
  font-size: 12px;
}

.bom-ref-list {
  padding: 14px 0 10px;
}

.bom-field-list {
  display: grid;
  gap: 9px;
  margin: 0;
}

.bom-field-list div {
  border-top: 1px solid color-mix(in srgb, var(--border) 74%, transparent);
  padding-top: 8px;
}

.bom-field-list dt {
  color: var(--muted);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.bom-field-list dd {
  margin: 3px 0 0;
  color: var(--foreground);
  overflow-wrap: anywhere;
}

.bom-empty {
  color: var(--muted);
  font-size: 13px;
}

#panel-labels {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

#panel-labels span {
  position: absolute;
  padding: 4px 8px;
  border: 1px solid rgba(26, 36, 51, 0.14);
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.86);
  box-shadow: 0 4px 12px rgba(15, 23, 42, 0.08);
  color: #253047;
  font-size: 11px;
  font-weight: 650;
  backdrop-filter: blur(8px);
  transform: translate(10px, -50%);
  transition: left 60ms linear, top 60ms linear;
}

#nav-gizmo {
  position: absolute;
  top: 52px;
  right: 14px;
  z-index: 4;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  pointer-events: none;
  user-select: none;
}

#nav-gizmo[hidden] {
  display: none;
}

#axis-gizmo {
  width: 96px;
  height: 96px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  cursor: grab;
  pointer-events: auto;
  touch-action: none;
  filter: drop-shadow(0 3px 8px rgba(15, 23, 42, 0.22));
}

#axis-gizmo.axis-hover {
  cursor: pointer;
}

#axis-gizmo.dragging {
  cursor: grabbing;
}

#selection-card {
  position: absolute;
  z-index: 4;
  width: min(360px, calc(100% - 32px));
  border: 1px solid var(--border);
  border-radius: 3px;
  background: color-mix(in srgb, var(--panel-raised) 96%, transparent);
  box-shadow: 0 22px 58px rgba(0, 0, 0, 0.34);
  color: var(--foreground);
  font-family: Inter, "SF Pro Text", "Segoe UI", ui-sans-serif, system-ui, sans-serif;
  font-feature-settings: "tnum" 1, "ss01" 1;
  backdrop-filter: blur(16px);
}

#selection-card[hidden] {
  display: none;
}

.selection-card-head {
  display: grid;
  grid-template-columns: 4px auto minmax(0, 1fr) 24px;
  min-height: 48px;
  border-bottom: 1px solid var(--border);
  align-items: center;
  cursor: grab;
  user-select: none;
}

.selection-card-head:active {
  cursor: grabbing;
}

.selection-card-drag-handle {
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--muted);
  padding: 6px;
  margin-left: 2px;
}

.selection-card-drag-handle svg {
  opacity: 0.5;
  transition: opacity 120ms ease;
}

.selection-card-head:hover .selection-card-drag-handle svg {
  opacity: 0.8;
  color: var(--foreground);
}

.selection-card-accent {
  width: 4px;
  height: 100%;
  background: #18ef52;
  box-shadow: 3px 0 14px rgba(24, 239, 82, 0.24);
}

.selection-card-title {
  display: grid;
  align-content: center;
  gap: 1px;
  min-width: 0;
  padding: 6px 10px;
}

.selection-card-title small,
.selection-section-title {
  color: var(--muted);
  font-size: 9px;
  font-weight: 750;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.selection-card-title strong {
  overflow: hidden;
  font-size: 14px;
  font-weight: 670;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.selection-card-close {
  width: 24px;
  height: 24px;
  margin: 6px 6px 0 0;
  padding: 0;
  border: 0;
  border-radius: 2px;
  background: transparent;
  color: var(--muted);
  cursor: pointer;
  font-size: 16px;
  line-height: 1;
}

.selection-card-close:hover {
  background: var(--control-hover);
  color: var(--foreground);
}

.selection-properties {
  display: flex;
  flex-direction: row;
  border-bottom: 1px solid var(--border);
}

.selection-property {
  flex: 1;
  min-width: 0;
  padding: 8px 12px;
  border-right: 1px solid var(--border);
}

.selection-property:last-child {
  border-right: 0;
}

.selection-property small {
  display: block;
  margin-bottom: 2px;
  color: var(--muted);
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.selection-property strong {
  display: block;
  overflow: hidden;
  color: var(--foreground);
  font-size: 11px;
  font-weight: 620;
  text-overflow: clip;
  white-space: normal;
  overflow-wrap: anywhere;
}

.selection-section {
  padding: 8px 12px;
}

.selection-section-title {
  display: block;
  margin-bottom: 5px;
}

.selection-table {
  max-height: 152px;
  overflow: auto;
  border: 1px solid var(--border);
  background: var(--panel);
}

.selection-row {
  display: grid;
  grid-template-columns: minmax(48px, 0.7fr) minmax(42px, 0.55fr) minmax(0, 1.4fr);
  min-height: 26px;
  border-bottom: 1px solid var(--border);
}

.selection-row:last-child {
  border-bottom: 0;
}

.selection-row > span {
  overflow: hidden;
  padding: 5px 8px;
  border-right: 1px solid var(--border);
  color: var(--muted);
  font-size: 10px;
  text-overflow: clip;
  white-space: normal;
  overflow-wrap: anywhere;
}

.selection-row > span:last-child {
  border-right: 0;
}

.selection-row strong {
  color: var(--foreground);
  font-weight: 680;
}

.selection-empty {
  padding: 10px;
  color: var(--muted);
  font-size: 10px;
}

.selection-card-actions {
  display: flex;
  justify-content: flex-end;
  padding: 6px 12px;
  border-top: 1px solid var(--border);
  background: var(--panel);
}

.selection-card-actions button {
  min-height: 26px;
  padding: 0 8px;
  border: 1px solid var(--border);
  border-radius: 3px;
  background: var(--control);
  color: var(--foreground);
  cursor: pointer;
  font-size: 10px;
  font-weight: 650;
}

.selection-card-actions button:hover {
  border-color: var(--primary);
  background: var(--control-hover);
}

/* Net Dashboard styles */
.selection-net-dashboard {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 12px;
}

.net-metric-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 5px;
}

.metric-card {
  display: flex;
  flex-direction: column;
  padding: 8px 10px;
  background: var(--panel);
  border: 1px solid var(--border);
  border-radius: 3px;
}

.metric-card small {
  color: var(--muted);
  font-size: 8px;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  margin-bottom: 2px;
}

.metric-card strong {
  font-size: 13px;
  color: var(--foreground);
  font-weight: 670;
}

.metric-card .unit {
  font-size: 9px;
  color: var(--muted);
  font-weight: normal;
}

.net-layers-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 4px;
}

.layer-badge {
  font-size: 9px;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: 3px;
  background: var(--control-hover);
  color: var(--foreground);
  border: 1px solid var(--border);
}

.layer-badge.unknown {
  color: var(--muted);
  font-style: italic;
}

.pin-row-interactive {
  cursor: pointer;
  transition: background 100ms ease;
}

.pin-row-interactive:hover {
  background: color-mix(in srgb, var(--primary) 12%, transparent);
}

.refdes-col {
  color: var(--primary) !important;
}

.refdes-col:hover {
  text-decoration: underline;
}

.pin-col {
  font-weight: 600;
}

.compact-scroll::-webkit-scrollbar {
  width: 4px;
  height: 4px;
}

.compact-scroll::-webkit-scrollbar-thumb {
  background: var(--border);
  border-radius: 2px;
}

.compact-scroll::-webkit-scrollbar-thumb:hover {
  background: var(--muted);
}

.selection-card-actions button {
  margin-left: 6px;
}

.selection-card-actions button.active {
  background: var(--primary);
  color: white;
  border-color: var(--primary);
}

#fallback {
  position: absolute;
  inset: 16px;
  color: #171d28;
  font-size: 13px;
}

.panel {
  display: grid;
  grid-template-columns: 46px minmax(0, 1fr);
  min-width: 0;
  min-height: 0;
  border-left: 1px solid var(--border);
  background: var(--panel);
}

.panel-rail {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  border-right: 1px solid var(--border);
  background: var(--panel);
}

.rail-tab {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 94px;
  padding: 0;
  border: 0;
  border-bottom: 1px solid var(--border);
  background: transparent;
  color: #718096;
  cursor: pointer;
  font-size: 11px;
  font-weight: 650;
  letter-spacing: 0;
  writing-mode: vertical-rl;
  transform: rotate(180deg);
  transition: color 120ms ease, background 120ms ease;
}

.rail-tab:hover {
  background: var(--control);
  color: var(--foreground);
}

.rail-tab.active {
  box-shadow: inset -2px 0 var(--primary);
  background: var(--panel-raised);
  color: var(--foreground);
}

.panel-drawer {
  min-width: 0;
  overflow: auto;
  padding: 18px;
  opacity: 1;
  transition: opacity 100ms ease;
}

.panel-collapsed .panel-drawer {
  visibility: hidden;
  padding: 0;
  opacity: 0;
}

.panel header {
  margin-bottom: 18px;
  padding-bottom: 16px;
  border-bottom: 1px solid var(--border);
}

.panel-mode-header {
  padding-top: 1px;
}

.eyebrow {
  margin: 0 0 5px;
  color: #60a5fa;
  font-size: 10px;
  font-weight: 750;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

h1,
h2 {
  margin: 0;
  letter-spacing: 0;
}

h1 {
  overflow: hidden;
  font-size: 18px;
  line-height: 1.25;
  text-overflow: ellipsis;
  white-space: nowrap;
}

h2 {
  font-size: 13px;
  font-weight: 700;
}

#status {
  margin: 7px 0 0;
  color: var(--muted);
  font-size: 12px;
}

.tab-panel {
  display: none;
}

.tab-panel.active {
  display: block;
}

.section-heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

.section-heading span {
  color: var(--muted);
  font-size: 10px;
}

.mode-toolbar {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
  padding: 3px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: var(--panel-raised);
}

.mode-toolbar button,
.layer-presets button,
.quick-actions button {
  min-width: 0;
  height: 32px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--muted);
  cursor: pointer;
  font-size: 12px;
  font-weight: 500;
  transition: all 120ms ease;
}

.mode-toolbar button:hover,
.layer-presets button:hover,
.quick-actions button:hover {
  background: var(--control-hover);
  color: var(--foreground);
}

.mode-toolbar button.active {
  background: var(--primary);
  border: 1px solid var(--primary);
  color: var(--primary-foreground);
  box-shadow: 0 1px 2px color-mix(in srgb, var(--primary) 30%, transparent);
}

.quick-actions button.active {
  background: var(--control-hover);
  border: 1px solid var(--border);
  color: var(--foreground);
  box-shadow: 0 1px 2px color-mix(in srgb, var(--shell) 60%, transparent);
}

.layer-presets,
.quick-actions {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 4px;
  margin-top: 10px;
}

.layer-presets button,
.quick-actions button {
  border: 1px solid var(--border);
  background: var(--control);
  font-size: 11px;
}

.layer-list {
  display: grid;
  gap: 1px;
  margin-top: 12px;
}

.layer-row {
  display: grid;
  grid-template-columns: 16px 12px minmax(0, 1fr) auto;
  gap: 8px;
  align-items: center;
  min-height: 31px;
  padding: 0 7px;
  border-radius: 4px;
  color: #d9e0ea;
  font-size: 12px;
}

.layer-row:hover {
  background: #111b2a;
}

.layer-row input,
.toggle-row input {
  width: 14px;
  height: 14px;
  margin: 0;
  accent-color: var(--primary);
}

.layer-row small {
  color: #68758a;
  font-size: 10px;
  font-variant-numeric: tabular-nums;
}

.swatch {
  width: 11px;
  height: 11px;
  border: 1px solid rgba(255, 255, 255, 0.25);
  border-radius: 2px;
}

.control-field {
  display: grid;
  gap: 7px;
  margin-top: 12px;
}

.control-field > span {
  color: var(--muted);
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
}

.layer-select {
  width: 100%;
  height: 36px;
  padding: 0 10px;
  border: 1px solid var(--border);
  border-radius: 5px;
  outline: none;
  background: var(--control);
  color: var(--foreground);
  font-size: 12px;
}

.layer-select:focus {
  border-color: #3974be;
  box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.13);
}

.search-results {
  display: grid;
  gap: 2px;
}

.search-results button {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 8px;
  width: 100%;
  min-height: 32px;
  padding: 6px 8px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--foreground);
  text-align: left;
  cursor: pointer;
}

.search-results button:hover {
  background: var(--control);
}

.search-results span {
  overflow: hidden;
  color: var(--muted);
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.toggle-list {
  display: grid;
  gap: 2px;
  padding: 8px 0;
  border-top: 1px solid var(--border);
  border-bottom: 1px solid var(--border);
}

.toggle-row {
  display: grid;
  grid-template-columns: 16px minmax(0, 1fr);
  gap: 8px;
  align-items: center;
  min-height: 32px;
  color: #dce3ed;
  font-size: 12px;
}

.range-field {
  margin-top: 18px;
}

input[type="range"] {
  width: 100%;
  height: 4px;
  margin: 8px 0;
  accent-color: var(--primary);
}

pre {
  overflow: auto;
  max-height: calc(100vh - 170px);
  margin: 0;
  padding: 12px;
  border: 1px solid var(--border);
  border-radius: 5px;
  background: #070c14;
  color: #dbe4f0;
  font-family: "SFMono-Regular", Consolas, monospace;
  font-size: 11px;
  line-height: 1.5;
  white-space: pre-wrap;
}

#diagnostics {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 8px 14px;
  margin: 0;
  font-size: 11px;
}

#diagnostics dt {
  color: var(--muted);
}

#diagnostics dd {
  margin: 0;
  color: #dbe4f0;
  text-align: right;
  font-variant-numeric: tabular-nums;
}

#schematic-labels {
  position: absolute;
  inset: 0;
  z-index: 3;
  pointer-events: none;
}

#schematic-labels[hidden] {
  display: none;
}

.schematic-page-label {
  position: absolute;
  display: grid;
  gap: 1px;
  min-width: 96px;
  max-width: 220px;
  padding: 5px 7px;
  border-left: 2px solid #4b8de8;
  background: rgba(8, 13, 22, 0.88);
  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.22);
  color: #edf3fb;
  font-size: 10px;
  transform: translateY(-100%);
  backdrop-filter: blur(8px);
}

.schematic-page-label strong {
  overflow: hidden;
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.schematic-page-label small {
  color: #8f9caf;
  font-size: 8px;
}

.page-list {
  display: grid;
  gap: 2px;
  margin-top: 12px;
}

.page-row {
  display: grid;
  grid-template-columns: 26px minmax(0, 1fr) auto;
  gap: 8px;
  align-items: center;
  min-height: 36px;
  padding: 0 8px;
  border: 1px solid transparent;
  border-radius: 3px;
  background: transparent;
  color: #dce3ee;
  cursor: pointer;
  text-align: left;
}

.page-row:hover {
  border-color: #28364a;
  background: #111a28;
}

.page-row.active {
  border-color: #346db6;
  background: #14243c;
}

.page-row > span:first-child {
  color: #6f7d92;
  font-size: 10px;
  font-variant-numeric: tabular-nums;
}

.page-row strong {
  overflow: hidden;
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.page-row small {
  color: #718096;
  font-size: 9px;
}

@media (max-width: 900px) {
  #app {
    grid-template-columns: 42px minmax(0, 1fr) 326px;
  }

  #app.panel-collapsed {
    grid-template-columns: 42px minmax(0, 1fr) 46px;
  }
}

/* Workspace specific panel rail controls */
.workspace-schematic [data-tab="view"] {
  display: none !important;
}

.workspace-schematic [data-tab="stackup"],
.workspace-bom [data-tab="stackup"] {
  display: none !important;
}

/* Stackup Workspace layout */
#app.workspace-stackup {
  grid-template-columns: 48px minmax(0, 1fr);
}

.workspace-stackup .panel {
  display: none !important;
}

#stackup-workspace-view {
  position: absolute;
  inset: 0;
  z-index: 2;
  overflow: hidden;
  background: var(--shell);
  color: var(--foreground);
  padding: clamp(20px, 3vw, 40px);
  display: flex;
  flex-direction: column;
  gap: 24px;
}

#stackup-workspace-view[hidden] {
  display: none !important;
}

.stackup-header {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding-bottom: 18px;
  border-bottom: 1px solid var(--border);
}

.stackup-header-title {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.stackup-header-title h1 {
  font-size: clamp(22px, 2vw, 30px);
  font-weight: 700;
  margin: 0;
  color: var(--foreground);
}

.stackup-header-title p {
  font-size: 13px;
  color: var(--muted);
  margin: 0;
}

.stackup-summary-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.stackup-summary-card {
  background: color-mix(in srgb, var(--panel-raised) 54%, var(--panel));
  border: 1px solid var(--border);
  border-radius: 6px;
  padding: 12px 16px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.stackup-summary-card label {
  font-size: 9px;
  color: var(--muted);
  text-transform: uppercase;
  font-weight: 700;
  letter-spacing: 0.05em;
}

.stackup-summary-card span {
  font-size: 16px;
  font-weight: 650;
  color: var(--foreground);
}

.stackup-workspace-body {
  display: grid;
  grid-template-columns: minmax(520px, 1fr) minmax(360px, 44vw);
  gap: 28px;
  align-items: stretch;
  flex: 1;
  min-height: 0;
}

.stackup-diagram-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
  align-items: center;
  justify-content: flex-start;
  background: color-mix(in srgb, var(--panel-raised) 38%, var(--panel));
  border: 1px solid var(--border);
  border-radius: 6px;
  min-height: 0;
  height: 100%;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 32px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.stackup-visual-svg {
  width: 96%;
  max-width: 720px;
  height: auto;
  flex: none;
  overflow: visible;
}

.stackup-side-panel {
  display: flex;
  flex-direction: column;
  gap: 18px;
  min-width: 0;
  height: 100%;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding-right: 4px;
}

.stackup-via-legend {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 14px;
  color: var(--muted);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.stackup-via-legend span {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.stackup-via-legend i {
  width: 9px;
  height: 9px;
  border-radius: 2px;
  background: var(--stackup-via-thru);
}

.stackup-via-legend i[data-via-type="blind"] {
  background: var(--stackup-via-blind);
}

.stackup-via-legend i[data-via-type="buried"] {
  background: var(--stackup-via-buried);
}

.stackup-svg-layer {
  cursor: pointer;
  transition: opacity 120ms ease, filter 120ms ease;
}

.stackup-svg-column-headings text {
  fill: var(--muted);
  font-size: 8px;
  font-weight: 750;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.stackup-layer-dimension,
.stackup-total-dimension path {
  fill: none;
  stroke: var(--muted);
  stroke-width: 1;
  vector-effect: non-scaling-stroke;
}

.stackup-total-dimension text {
  fill: var(--muted);
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-anchor: middle;
  text-transform: uppercase;
}

.stackup-layer-name,
.stackup-layer-thickness,
.stackup-layer-metadata {
  transition: fill 120ms ease, font-weight 120ms ease;
}

.stackup-svg-layer:hover {
  filter: brightness(1.2) contrast(1.1);
  opacity: 0.95;
}

.stackup-svg-layer.active rect {
  stroke: var(--primary);
  stroke-width: 1.5px;
  filter: brightness(1.3);
}

.stackup-svg-layer.active .stackup-layer-dimension {
  stroke: var(--primary);
  stroke-width: 1.5px;
}

.stackup-svg-layer.active .stackup-layer-name,
.stackup-svg-layer.active .stackup-layer-thickness {
  fill: var(--primary);
  font-weight: 800;
}

.stackup-tables-container {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.stackup-table-section {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.stackup-section-title {
  color: var(--muted);
  font-size: 10px;
  font-weight: 750;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  margin-bottom: 2px;
}

.stackup-section-heading {
  min-height: 28px;
  display: flex;
  align-items: center;
  padding: 0 10px;
  border-left: 3px solid var(--primary);
  background: color-mix(in srgb, var(--primary) 9%, var(--panel));
  color: var(--foreground);
  font-size: 11px;
  letter-spacing: 0.1em;
}

.stackup-section-heading small {
  margin-left: auto;
  color: var(--muted);
  font-size: 9px;
  font-weight: 600;
  letter-spacing: 0;
  text-transform: none;
}

.stackup-table-wrapper {
  overflow: auto;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: color-mix(in srgb, var(--panel-raised) 26%, var(--panel));
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  max-height: min(360px, calc(100vh - 420px));
}

.stackup-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 11px;
  text-align: left;
}

.stackup-table th {
  position: sticky;
  top: 0;
  background: var(--control);
  color: var(--muted);
  font-weight: 700;
  padding: 8px 12px;
  border-bottom: 1px solid var(--border);
  text-transform: uppercase;
  font-size: 9px;
  letter-spacing: 0.05em;
  z-index: 1;
}

.stackup-table td {
  padding: 8px 12px;
  border-bottom: 1px solid var(--border);
  color: var(--foreground);
  vertical-align: middle;
}

.stackup-table tr:last-child td {
  border-bottom: 0;
}

.stackup-table tr.active td {
  background: color-mix(in srgb, var(--primary) 10%, transparent);
  color: var(--primary);
}

.stackup-table tr:hover td {
  background: var(--control-hover);
}

.stackup-table tbody tr[data-layer-id] {
  cursor: crosshair;
}

.stackup-table tbody tr[data-layer-id]:focus-visible {
  outline: 2px solid var(--primary);
  outline-offset: -2px;
}

.stackup-badge {
  display: inline-block;
  padding: 2px 6px;
  border-radius: 3px;
  font-size: 8px;
  font-weight: 700;
  text-transform: uppercase;
}

.stackup-badge.copper {
  background: rgba(224, 133, 36, 0.15);
  color: #f97316;
}

.stackup-badge.dielectric {
  background: rgba(169, 141, 92, 0.15);
  color: #ca8a04;
}

.stackup-badge.mask {
  background: rgba(47, 107, 79, 0.15);
  color: #10b981;
}

.stackup-badge.paste {
  background: rgba(203, 213, 225, 0.12);
  color: #cbd5e1;
}

.stackup-badge.silk {
  background: rgba(255, 255, 255, 0.1);
  color: var(--foreground);
}

@media (max-width: 1180px) {
  #stackup-workspace-view {
    overflow-y: auto;
  }

  .stackup-workspace-body {
    grid-template-columns: 1fr;
    flex: none;
  }

  .stackup-diagram-card {
    min-height: auto;
    height: auto;
    overflow: visible;
  }

  .stackup-side-panel {
    height: auto;
    overflow: visible;
    padding-right: 0;
  }

  .stackup-table-wrapper {
    max-height: none;
  }
}

@media (max-width: 760px) {
  #stackup-workspace-view {
    padding: 16px;
  }

  .stackup-diagram-card {
    align-items: flex-start;
    overflow-x: auto;
  }

  .stackup-visual-svg,
  .stackup-via-legend {
    width: 680px;
    max-width: none;
  }

  .stackup-summary-grid {
    grid-template-columns: 1fr;
  }
}
`;var Tm={"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"};function H(t){return String(t??"").replace(/[&<>"']/g,e=>Tm[e])}var Im=/\/api\/projects\/([^/]+)\/webgpu-3d\/assets\/([^/]+)\/([^/]+)\/(.+)$/,_m="prism-bundle-cache-a0";var cr="manifest.json",Rm="prism.bundle_cache_manifest.a0",Nm="prism-asset-cache",Cm=600*1e3,Bl=720*60*60*1e3,Ol=2*1024*1024*1024;function Li(t){let e;try{e=new URL(t,"http://cache.invalid/")}catch{return null}let s=Im.exec(e.pathname);if(!s)return null;let[,r,a,n,i]=s.map(decodeURIComponent);if(i.split("/").some(c=>!c||c==="."||c===".."))return null;let o=e.searchParams.get("viewer")||"";return`${r}/${a}/${n}/${i}${o?`?viewer=${o}`:""}`}function ya(t){return`a_${encodeURIComponent(t)}`}function Rl(t){if(!t.startsWith("a_"))return null;try{return decodeURIComponent(t.slice(2))}catch{return null}}function Bm(t,e,{maxAgeMs:s=Bl,maxBytes:r=Ol}={}){let a=new Set,n=[];for(let[o,c]of Object.entries(t))e-Number(c.lastUsed||0)<=s?n.push([o,c]):a.add(o);n.sort((o,c)=>Number(c[1].lastUsed)-Number(o[1].lastUsed));let i=0;for(let[o,c]of n)i+=Number(c.bytes||0),i>r&&a.add(o);return[...a]}function Nl(t,e,s){let r=Number(t?.[e]||0);return r>0&&Number(s?.lastUsed||0)<=r}function Cl(t={},e={},s={}){let r={};for(let[a,n]of Object.entries(e))Nl(s,a,n)||(r[a]=n);for(let[a,n]of Object.entries(t))Nl(s,a,n)||Number(n?.lastUsed||0)>=Number(r[a]?.lastUsed||0)&&(r[a]=n);return r}function Om(t,e,s,r=Cm){return t.filter(a=>!e.has(a.name)&&!(s-Number(a.lastModified||0)<=r)).map(a=>a.name)}var va=class t{static open(e={}){return t.shared||(t.shared=new t(e)),t.shared}constructor({maxAgeMs:e=Bl,maxBytes:s=Ol}={}){this.maxAgeMs=e,this.maxBytes=s,this.stats={hits:0,misses:0,bypassed:0,cachedBytes:0,networkBytes:0,writeErrors:0},this.removed={},this.ready=this.init(),this.flushTimer=null}async init(){try{let e=globalThis.navigator?.storage;if(!e?.getDirectory)return null;let r=await(await e.getDirectory()).getDirectoryHandle(_m,{create:!0});if(typeof(await r.getFileHandle(cr,{create:!0})).createWritable!="function")return null;this.directory=r,this.entries=await this.#r();let n=()=>void this.prune().catch(()=>{});return typeof globalThis.requestIdleCallback=="function"?globalThis.requestIdleCallback(n,{timeout:5e3}):setTimeout(n,4e3),globalThis.addEventListener?.("pagehide",()=>void this.flush()),r}catch{return null}}get enabled(){return!!this.directory}async fetchBytes(e,{store:s=!0,signal:r}={}){let a=Li(e);if(await this.ready,a&&this.directory){let c=await this.read(a);if(c)return this.stats.hits+=1,this.stats.cachedBytes+=c.byteLength,c;this.stats.misses+=1}else this.stats.bypassed+=1;let n=await fetch(e,{cache:"default",signal:r});if(!n.ok)throw new Error(`Failed to load ${e}: ${n.status}`);let i=await n.arrayBuffer(),o=Number(n.headers.get("content-length")||0);return this.stats.networkBytes+=i.byteLength,s&&a&&this.directory&&(!o||o===i.byteLength)&&this.write(a,i),i}async fetchJson(e,s={}){let r=await this.fetchBytes(e,s);return JSON.parse(new TextDecoder().decode(r))}async peekJson(e){let s=Li(e);if(await this.ready,!s||!this.directory)return null;let r=await this.read(s);return r?(this.stats.hits+=1,this.stats.cachedBytes+=r.byteLength,JSON.parse(new TextDecoder().decode(r))):null}async store(e,s){let r=Li(e);await this.ready,r&&this.directory&&await this.write(r,s)}async read(e){let s=this.entries[e];if(!s)return null;try{let r=await(await this.directory.getFileHandle(ya(e))).getFile();return r.size!==s.bytes?null:(s.lastUsed=Date.now(),this.scheduleFlush(),await r.arrayBuffer())}catch{return delete this.entries[e],null}}async write(e,s){let r=s instanceof ArrayBuffer?s.slice(0):s.buffer.slice(s.byteOffset,s.byteOffset+s.byteLength);try{let n=await(await this.directory.getFileHandle(ya(e),{create:!0})).createWritable();await n.write(r),await n.close(),this.entries[e]={bytes:r.byteLength,lastUsed:Date.now()},this.scheduleFlush()}catch{this.stats.writeErrors+=1}}adopt(e,s){this.directory&&(this.entries[e]={bytes:s,lastUsed:Date.now()},this.scheduleFlush())}async prune(e=Date.now()){if(!this.directory)return[];let s=[];try{await this.#e(async()=>{this.entries=Cl(this.entries,await this.#r(),this.removed),s=Bm(this.entries,e,{maxAgeMs:this.maxAgeMs,maxBytes:this.maxBytes});for(let i of s)delete this.entries[i],this.removed[i]=e,await this.directory.removeEntry(ya(i)).catch(()=>{});let r=new Set(Object.keys(this.entries).map(ya)),a=[];for await(let i of this.directory.keys()){if(i===cr||r.has(i))continue;let o=await this.directory.getFileHandle(i).then(c=>c.getFile()).catch(()=>null);a.push({name:i,lastModified:o?.lastModified||0})}let n=Om(a,r,e);for(let i of n){let o=Rl(i);o&&(this.removed[o]=e),await this.directory.removeEntry(i).catch(()=>{})}(s.length||n.length)&&await this.#a(this.entries)})}catch{this.stats.writeErrors+=1}return s}async clear(){if(await this.ready,!this.directory)return;let e=Date.now(),s=Object.keys(this.entries||{});this.entries={};try{await this.#e(async()=>{for(let r of[...s,...Object.keys(await this.#r())])this.removed[r]=e;for await(let r of this.directory.keys()){if(r===cr)continue;let a=Rl(r);a&&(this.removed[a]=e),await this.directory.removeEntry(r).catch(()=>{})}await this.#a({})})}catch{this.stats.writeErrors+=1}}summary(){let e=Object.values(this.entries||{});return{enabled:this.enabled,files:e.length,bytes:e.reduce((s,r)=>s+Number(r.bytes||0),0),...this.stats}}scheduleFlush(){this.flushTimer||(this.flushTimer=setTimeout(()=>{this.flushTimer=null,this.flush()},1e3))}#e(e){let s=globalThis.navigator?.locks;return typeof s?.request!="function"?e():s.request(Nm,e)}async#r(){try{let s=await(await(await this.directory.getFileHandle(cr,{create:!0})).getFile()).text();return s?JSON.parse(s).entries||{}:{}}catch{return{}}}async#a(e){let r=await(await this.directory.getFileHandle(cr,{create:!0})).createWritable();await r.write(JSON.stringify({schema:Rm,entries:e})),await r.close()}async flush(){if(this.directory)try{await this.#e(async()=>{this.entries=Cl(this.entries,await this.#r(),this.removed),await this.#a(this.entries)})}catch{this.stats.writeErrors+=1}}};function Pm(t,e){if(!e)return t;let s=new URL(t);return s.searchParams.set("viewer",e),s.toString()}function Pl(t,e,s,r){let a=new URL(s.asset_base||"./",e),n=structuredClone(t||{}),i=o=>!o||typeof o!="string"?o:Pm(new URL(o,a).toString(),r);for(let o of["assets","semantic_gltf","schematic_world","schematic_vector","schematic_scene","bom"]){let c=n[o];if(!(!c||typeof c!="object"))for(let[l,d]of Object.entries(c))c[l]=i(d)}return n}function ji(t){return(t?.readiness?.stage||"semantic-ready")==="semantic-ready"&&(t?.readiness?.progress??100)>=100}var de=(t,e,s)=>Math.max(e,Math.min(s,t)),xa=(t,e,s)=>t+(e-t)*s;function ke(t,e){return[t[0]+e[0],t[1]+e[1],t[2]+e[2]]}function Ma(t,e){return[t[0]-e[0],t[1]-e[1],t[2]-e[2]]}function ue(t,e){return[t[0]*e,t[1]*e,t[2]*e]}function Fm(t){return Math.hypot(t[0],t[1],t[2])}function rt(t){let e=Fm(t)||1;return ue(t,1/e)}function Qe(t,e){return[t[1]*e[2]-t[2]*e[1],t[2]*e[0]-t[0]*e[2],t[0]*e[1]-t[1]*e[0]]}function Ke(t,e){return t[0]*e[0]+t[1]*e[1]+t[2]*e[2]}function Fl(t,e){let s=e/2,r=Math.sin(s),a=rt(t);return[a[0]*r,a[1]*r,a[2]*r,Math.cos(s)]}function wa(t,e){return[t[3]*e[0]+t[0]*e[3]+t[1]*e[2]-t[2]*e[1],t[3]*e[1]-t[0]*e[2]+t[1]*e[3]+t[2]*e[0],t[3]*e[2]+t[0]*e[1]-t[1]*e[0]+t[2]*e[3],t[3]*e[3]-t[0]*e[0]-t[1]*e[1]-t[2]*e[2]]}function Di(t,e){let s=[e[0],e[1],e[2],0],r=[-t[0],-t[1],-t[2],t[3]];return wa(wa(t,s),r).slice(0,3)}function Ft(t,e){let s=new Float32Array(16);for(let r=0;r<4;r+=1)for(let a=0;a<4;a+=1)s[r*4+a]=t[a]*e[r*4]+t[4+a]*e[r*4+1]+t[8+a]*e[r*4+2]+t[12+a]*e[r*4+3];return s}function ka(t,e,s){let r=rt(Ma(t,e)),a=rt(Qe(s,r)),n=Qe(r,a);return new Float32Array([a[0],n[0],r[0],0,a[1],n[1],r[1],0,a[2],n[2],r[2],0,-Ke(a,t),-Ke(n,t),-Ke(r,t),1])}function Ll(t,e,s,r){let a=1/Math.tan(t/2);return new Float32Array([a/e,0,0,0,0,a,0,0,0,0,s/(r-s),-1,0,0,s*r/(r-s),0])}function Sa(t,e,s,r){return new Float32Array([2/t,0,0,0,0,2/e,0,0,0,0,1/(r-s),0,0,0,1,1])}function Ui(t){return[(t[0]+t[3])/2,(t[1]+t[4])/2,(t[2]+t[5])/2]}function Lt(t){return Math.max(.001,Math.hypot(t[3]-t[0],t[4]-t[1],t[5]-t[2])/2)}var dr=.65,Lm=.2,jm=2;function Ea(t){let e=Number(t);return!Number.isFinite(e)||e<=0?dr:de(e,Lm,jm)}var lr=class{constructor(e){let s=Ui(e),r=Lt(e);this.focus=[...s],this.targetFocus=[...s],this.azimuth=-.62,this.targetAzimuth=this.azimuth,this.polar=.72,this.targetPolar=this.polar,this.distance=r*2.8,this.targetDistance=this.distance,this.fov=Math.PI/4,this.orthoScale=2*this.distance*Math.tan(this.fov/2),this.targetOrthoScale=this.orthoScale,this.sceneRadius=r,this.orthographic=!1,this.navigationSensitivity=dr,this._orbitPivot=null}setNavigationSensitivity(e){return this.navigationSensitivity=Ea(e),this.navigationSensitivity}update(e){let s=1-Math.exp(-e*14);this.focus=this.focus.map((r,a)=>xa(r,this.targetFocus[a],s)),this.azimuth=Ul(this.azimuth,this.targetAzimuth,s),this.polar=Ul(this.polar,this.targetPolar,s),this.distance=xa(this.distance,this.targetDistance,s),this.orthoScale=xa(this.orthoScale,this.targetOrthoScale,s),this.settled()&&this.snap()}settled(){let e=Math.max(this.distance,1e-9),s=(r,a,n)=>Math.abs(r-a)<=n;return this.focus.every((r,a)=>s(r,this.targetFocus[a],1e-5*e))&&Math.abs(Math.atan2(Math.sin(this.targetAzimuth-this.azimuth),Math.cos(this.targetAzimuth-this.azimuth)))<=1e-5&&Math.abs(Math.atan2(Math.sin(this.targetPolar-this.polar),Math.cos(this.targetPolar-this.polar)))<=1e-5&&s(this.distance,this.targetDistance,1e-5*e)&&s(this.orthoScale,this.targetOrthoScale,1e-5*Math.max(this.orthoScale,1e-9))}snap(){this.focus=[...this.targetFocus],this.azimuth=this.targetAzimuth,this.polar=this.targetPolar,this.distance=this.targetDistance,this.orthoScale=this.targetOrthoScale}basis(){return jl(this.azimuth,this.polar)}targetBasis(){return jl(this.targetAzimuth,this.targetPolar)}matrix(e,s,r=!1,a=1){let n=Math.max(.01,e/Math.max(1,s)),i=!!(r||this.orthographic),{up:o,back:c}=this.basis(),l=i?Math.max(this.distance,this.sceneRadius*4):this.distance,d=ke(this.focus,ue(c,l)),f=ka(d,this.focus,o),b=Math.max(this.sceneRadius*5e-5,Math.min(this.distance*.05,Math.max(this.distance*.01,this.distance-this.sceneRadius*3.5))),m=i?Sa(this.orthoScale*a*n,this.orthoScale*a,-this.sceneRadius*40,this.sceneRadius*40):Ll(this.fov,n,b,this.distance+this.sceneRadius*4.5);return Ft(m,f)}setOrthographic(e){let s=!!e;if(this.orthographic===s)return;let r=Math.tan(this.fov/2);s?(this.targetOrthoScale=de(2*this.targetDistance*r,this.sceneRadius*.004,this.sceneRadius*24),this.orthoScale=this.targetOrthoScale):(this.targetDistance=de(this.targetOrthoScale/(2*r),this.sceneRadius*.004,this.sceneRadius*48),this.distance=this.targetDistance),this.orthographic=s,this._orbitPivot=null}screenRay(e,s,r,a,n=!1){let i=Math.max(.01,r/Math.max(1,a)),o=!!(n||this.orthographic),{right:c,up:l,back:d}=this.targetBasis();if(o){let h=this.targetOrthoScale*.5,u=Math.max(this.targetDistance,this.sceneRadius*4);return{origin:ke(ke(this.targetFocus,ke(ue(c,e*h*i),ue(l,s*h))),ue(d,u)),direction:ue(d,-1)}}let f=Math.tan(this.fov/2),b=ke(this.targetFocus,ue(d,this.targetDistance)),m=rt(ke(ke(ue(c,e*f*i),ue(l,s*f)),ue(d,-1)));return{origin:b,direction:m}}planePoint(e,s,r,a,n=!1,i=null,o=null){let c=!!(n||this.orthographic),l=i??this.targetFocus[2],{origin:d,direction:f}=this.screenRay(e,s,r,a,c);if(Math.abs(f[2])>.08){let g=(l-d[2])/f[2],p=Math.max(this.targetDistance*4,this.sceneRadius*8);if(g>0&&g<p){let y=ke(d,ue(f,g));if(!o||y[0]>=o[0]&&y[0]<=o[3]&&y[1]>=o[1]&&y[1]<=o[4])return y}}if(o)return null;let b=Math.max(.01,r/Math.max(1,a)),{right:m,up:h}=this.targetBasis(),u=c?this.targetOrthoScale*.5:this.targetDistance*Math.tan(this.fov/2);return ke(this.targetFocus,ke(ue(m,e*u*b),ue(h,s*u)))}beginOrbitPivot(e,s,r,a,n=!1,i=null){if(this._orbitPivot=null,!i)return null;let o=this.sceneRadius*.35,c=[i[0]-o,i[1]-o,i[2]-o,i[3]+o,i[4]+o,i[5]+o],l=(i[2]+i[5])*.5,d=this.planePoint(e,s,r,a,n,l,c);if(!d)return null;let{right:f,up:b,back:m}=this.targetBasis(),h=Ma(this.targetFocus,d);return this._orbitPivot={point:d,local:[Ke(h,f),Ke(h,b),Ke(h,m)]},d}clearOrbitPivot(){this._orbitPivot=null}targetMatrix(e,s,r=!1,a=0){let n=(l,d)=>d+(d-l)*a,i=[this.focus,this.azimuth,this.polar,this.distance,this.orthoScale];this.focus=this.focus.map((l,d)=>n(l,this.targetFocus[d]));let o=(l,d)=>d+Math.atan2(Math.sin(d-l),Math.cos(d-l))*a;this.azimuth=o(this.azimuth,this.targetAzimuth),this.polar=o(this.polar,this.targetPolar),this.distance=Math.max(this.sceneRadius*.001,n(this.distance,this.targetDistance)),this.orthoScale=Math.max(this.sceneRadius*.001,n(this.orthoScale,this.targetOrthoScale));let c=this.matrix(e,s,r);return[this.focus,this.azimuth,this.polar,this.distance,this.orthoScale]=i,c}moving(){let e=(s,r)=>Math.abs(s-r)<=Math.max(1e-9,Math.abs(r)*1e-4);return!(this.focus.every((s,r)=>e(s,this.targetFocus[r]))&&e(this.azimuth,this.targetAzimuth)&&e(this.polar,this.targetPolar)&&e(this.distance,this.targetDistance)&&e(this.orthoScale,this.targetOrthoScale))}orbit(e,s){let r=Math.sin(this.targetPolar)<0?-1:1,a=.006*this.navigationSensitivity;if(this.targetAzimuth-=r*e*a,this.targetPolar=Dl(this.targetPolar-s*a),this._orbitPivot){let{right:n,up:i,back:o}=this.targetBasis(),[c,l,d]=this._orbitPivot.local;this.targetFocus=ke(this._orbitPivot.point,ke(ke(ue(n,c),ue(i,l)),ue(o,d)))}}isBelow(){return Math.cos(this.targetPolar)<0}pan(e,s,r,a=!1){this._orbitPivot=null;let n=!!(a||this.orthographic),{right:i,up:o}=this.targetBasis(),c=(n?this.targetOrthoScale/Math.max(1,r):2*this.targetDistance*Math.tan(this.fov/2)/Math.max(1,r))*this.navigationSensitivity,l=ke(ue(i,-e*c),ue(o,s*c));this.targetFocus=ke(this.targetFocus,l)}dolly(e,s=!1){this._orbitPivot=null;let r=!!(s||this.orthographic),a=Math.exp(e*.0028),n=Math.tan(this.fov/2);r?(this.targetOrthoScale=de(this.targetOrthoScale*a,this.sceneRadius*.004,this.sceneRadius*24),this.targetDistance=de(this.targetOrthoScale/(2*n),this.sceneRadius*.004,this.sceneRadius*48)):(this.targetDistance=de(this.targetDistance*a,this.sceneRadius*.004,this.sceneRadius*48),this.targetOrthoScale=de(2*this.targetDistance*n,this.sceneRadius*.004,this.sceneRadius*24))}dollyAt(e,s,r,a,n,i=!1,o=null){let c=!!(i||this.orthographic),l=c?this.targetOrthoScale:this.targetDistance,d=this.planePoint(s,r,a,n,c,o);this.dolly(e,c);let f=c?this.targetOrthoScale:this.targetDistance;if(!d||!(l>1e-12)||f===l)return;let b=f/l;this.targetFocus=ke(d,ue(Ma(this.targetFocus,d),b))}frame(e){if(!e)return;this._orbitPivot=null;let s=Lt(e);this.targetFocus=Ui(e),this.targetDistance=Math.max(s*2.8,this.sceneRadius*.02),this.targetOrthoScale=Math.max(2*this.targetDistance*Math.tan(this.fov/2),this.sceneRadius*.02)}setFocus(e){this._orbitPivot=null,this.targetFocus=[...e]}isAlignedWith(e,s=!1,r=.04){let{back:a}=this.targetBasis(),n=s?-1:1;return Ke(a,e==="x"?[n,0,0]:e==="y"?[0,n,0]:[0,0,n])>=1-r}setAxis(e,s=!1){this._orbitPivot=null,e==="z"?(this.targetAzimuth=0,this.targetPolar=s?Math.PI:0):e==="x"?(this.targetAzimuth=s?-Math.PI/2:Math.PI/2,this.targetPolar=Math.PI/2):(this.targetAzimuth=s?0:Math.PI,this.targetPolar=Math.PI/2)}rotateZ(e=1){this._orbitPivot=null,this.targetAzimuth+=e*Math.PI/2}flip(){this._orbitPivot=null,this.targetPolar=Dl(Math.PI-this.targetPolar)}};function jl(t,e){let s=Math.sin(e),r=Math.cos(e),a=rt([s*Math.sin(t),-s*Math.cos(t),r]),n=rt([Math.cos(t),Math.sin(t),0]),i=rt(Qe(a,n));return{right:n,up:i,back:a}}function Dl(t){return Math.atan2(Math.sin(t),Math.cos(t))}function Ul(t,e,s){let r=Math.atan2(Math.sin(e-t),Math.cos(e-t));return t+r*s}var Aa=class t{static async create(e,s,r={}){let a=await fetch(s,{cache:"default"});if(!a.ok)throw new Error(`Failed to load BoM ${s}: ${a.status}`);let n=await a.json();if(n.schema!=="prism.bom_a0")throw new Error(`Unsupported BoM schema: ${n.schema||"missing"}`);let i=new t(e,n,r);return i.render(),i}constructor(e,s,r){this.container=e,this.payload=s,this.callbacks=r,this.query="",this.selectedRowId="",this.selectedReference="",this.rowsById=new Map((s.rows||[]).map(a=>[a.id,a])),this.componentIndex=new Map(Object.entries(s.componentIndex||{}))}setSelectionByReference(e,s={}){let r=this.componentIndex.get(e);r&&(this.selectedReference=e,this.selectedRowId=r.rowId,this.renderContent(),s.scroll&&this.container.querySelector(`[data-row-id="${zm(r.rowId)}"]`)?.scrollIntoView({block:"center",behavior:"smooth"}))}clearSelection(){this.selectedReference="",this.selectedRowId="",this.renderContent()}render(){let e=this.filteredRows();this.container.innerHTML=`
      <section class="bom-workspace">
        <header class="bom-toolbar">
          <div>
            <p class="eyebrow">Prism BoM A0</p>
            <h2>Bill of Materials</h2>
            <span data-bom-count>${e.length} of ${(this.payload.rows||[]).length} grouped rows \xB7 ${(this.payload.components||[]).length} components</span>
          </div>
          <label class="bom-search">
            <span>Search</span>
            <input id="bom-search" type="search" value="${H(this.query)}" placeholder="Reference, value, footprint, manufacturer..." />
          </label>
        </header>
        <div class="bom-content" data-bom-content>
          ${this.contentHtml(e,this.payload.displayColumns||[])}
        </div>
      </section>
    `,this.bind()}renderContent(){let e=this.container.querySelector("[data-bom-content]");if(!e){this.render();return}let s=this.filteredRows();e.innerHTML=this.contentHtml(s,this.payload.displayColumns||[]);let r=this.container.querySelector("[data-bom-count]");r&&(r.textContent=`${s.length} of ${(this.payload.rows||[]).length} grouped rows \xB7 ${(this.payload.components||[]).length} components`),this.bindContent(e)}contentHtml(e,s){let r=this.rowsById.get(this.selectedRowId);return`
      <div class="bom-table-wrap">
        <table class="bom-table">
          <thead>
            <tr>${s.map(a=>`<th>${H(a)}</th>`).join("")}</tr>
          </thead>
          <tbody>
            ${e.map(a=>this.rowHtml(a,s)).join("")}
          </tbody>
        </table>
      </div>
      ${r?`<aside class="bom-detail">${this.detailHtml(r)}</aside>`:""}
    `}filteredRows(){let e=this.query.trim().toLowerCase(),s=this.payload.rows||[];return e?s.filter(r=>JSON.stringify(r).toLowerCase().includes(e)):s}rowHtml(e,s){return`
      <tr class="${e.id===this.selectedRowId?"selected":""}" data-row-id="${H(e.id)}">
        ${s.map(a=>{let n=e.fields?.[a]||"";return a==="Reference"?`<td class="bom-reference-cell">${(e.references||[]).map(i=>`
              <button class="bom-ref-chip ${i===this.selectedReference?"active":""}" data-reference="${H(i)}">${H(i)}</button>
            `).join("")}</td>`:!n&&Um(a)?'<td><span class="bom-missing">Missing</span></td>':`<td title="${H(n)}">${H(n)}</td>`}).join("")}
      </tr>
    `}detailHtml(e){let s=Dm(e,this.payload.displayColumns||[],this.payload.extraColumns||[]);return`
      <div class="bom-detail-head">
        <p class="eyebrow">Line item</p>
        <h3>${H((e.references||[]).join(", "))}</h3>
        <span>${e.qty} component${e.qty===1?"":"s"}${e.dnp?" \xB7 DNP":""}</span>
      </div>
      <div class="bom-ref-list">
        ${(e.references||[]).map(r=>`
          <button class="bom-ref-chip detail ${r===this.selectedReference?"active":""}" data-reference="${H(r)}">${H(r)}</button>
        `).join("")}
      </div>
      <dl class="bom-field-list">
        ${s.map(([r,a])=>`
          <div>
            <dt>${H(r)}</dt>
            <dd>${H(a)}</dd>
          </div>
        `).join("")}
      </dl>
    `}bind(){let e=this.container.querySelector("#bom-search");e?.addEventListener("input",()=>{this.query=e.value,this.renderContent()}),this.bindContent(this.container)}bindContent(e){e.querySelectorAll("[data-row-id]").forEach(s=>{s.addEventListener("click",r=>{r.target.closest("[data-reference]")||(this.selectedRowId=s.dataset.rowId,this.selectedReference="",this.renderContent())})}),e.querySelectorAll("[data-reference]").forEach(s=>{s.addEventListener("click",r=>{r.stopPropagation();let a=s.dataset.reference;this.setSelectionByReference(a),this.callbacks.onSelectReference?.(a)})})}};function Dm(t,e,s){let r=[],a=new Set(["Reference","Qty"].map(zi));for(let i of e){if(i==="Reference"||i==="Qty")continue;let o=t.fields?.[i]||"";o&&(r.push([i,o]),a.add(zi(i)))}let n=t.canonicalFields||{};for(let i of s){let o=n[i]||"";if(!o)continue;let c=zi(i);a.has(c)||(a.add(c),r.push([i,o]))}return r}function zi(t){return String(t||"").toLowerCase().replace(/[\s_\-()[\]/]+/g,"")}function Um(t){return["Manufacturer Part Number","Vendor Part Number","Datasheet","Footprint","Value"].includes(t)}function zm(t){return String(t).replace(/["\\]/g,"\\$&")}function zl(t,e=new Map){let s=new Map;for(let a of t||[]){let n=String(a?.designator||"");if(!n)continue;let i=s.get(n)||{reference:n,featureIds:new Set,modelCount:0},o=Number(a?.featureId)||0;o>0&&i.featureIds.add(o),s.set(n,i)}for(let[a,n]of e||[]){let i=s.get(String(a));i&&(i.modelCount=Math.max(i.modelCount,Number(n)||0))}let r=new Map;for(let[a,n]of s)r.set(a,{reference:a,featureIds:[...n.featureIds].sort((i,o)=>i-o),ambiguous:n.featureIds.size>1||n.modelCount>1});return r}function Gi(t,e){let s=[...new Set((Array.isArray(t)?t:[]).map(c=>String(c||"")).filter(Boolean))],r=[],a=[],n=[],i=new Set,o=new Set;for(let c of s){let l=e.get(c);if(!l){n.push(c);continue}if(l.ambiguous){a.push(c);continue}r.push(c),o.add(c);for(let d of l.featureIds)i.add(d)}return{requested:s,applied:r,ambiguous:a,unknown:n,hiddenFeatureIds:i,hiddenReferences:o}}function Ta(t,e){return!!t&&e.has(String(t))}function Gl(t,e,s=new Set){let r=new Set([...e||[]].map(String)),a=new Set(s),n=new Set;for(let[i,o]of t){let c=r.has(i)?n:a;for(let l of o.featureIds)c.add(l)}for(let i of a)n.delete(i);return{hiddenFeatureIds:a,shownFeatureIds:n}}function Gm(t){return 2e3*4**(Math.max(1,Math.floor(Number(t)||0))-1)}function Kl(t,e){let s=Math.max(0,Math.floor(Number(t)||0))+1;return{failures:s,retryAt:Number(e)+Gm(s)}}function Vl(t,e,s){return Math.max(0,Math.floor(Number(e)||0))<3&&Number(t)>=Number(s)}function Hl(t){(t.showBoard||t.showComponents)&&(t.savedShowBoard=t.showBoard,t.savedShowComponents=t.showComponents),t.showBoard=!1,t.showComponents=!1}function ql(t){t.showBoard=t.savedShowBoard!==!1,t.showComponents=t.savedShowComponents!==!1}function Wl(t,e,s){s&&!e?(t.preIsolationShowBoard=t.showBoard,t.showBoard=!1):!s&&e&&(typeof t.preIsolationShowBoard=="boolean"&&(t.showBoard=t.preIsolationShowBoard),t.preIsolationShowBoard=null)}function Xl(t,e,s){let r=!!e,a=r&&!!t.isolateNet;return a&&s(),t.showBoard=r,t.savedShowBoard=r,a&&(t.preIsolationShowBoard=null),a}function Ia(t){let e=new Set;if(t==null)return e;for(let s of t){let r=Number(s);!Number.isInteger(r)||r<=0||r>4294967295||e.add(r)}return e}var ur=64,$l=1,Km=0,fr=`
fn netEmphasized(id: u32) -> bool {
  return id != 0u && id < arrayLength(&netMask) && netMask[id] != 0u;
}
`,hr=Ia;function Yl(t,e=0){let s=0;for(let a of hr(t))s=Math.max(s,a);let r=ur;for(;r<s+1;)r*=2;return Math.max(r,Math.floor(e)||0)}function Jl(t,e,s=null,r=null){let a=Math.max(ur,Math.floor(e)||0),n=new Uint32Array(a);n.fill(Km);let i=0;for(let o of hr(t)){let c=r?.get(o)??i;o<a&&(n[o]=s?.length?Ki(s[c%s.length]):$l),i+=1}return n}function Ql(t,e){let s=hr(e);for(let n of[...t.keys()])s.has(n)||t.delete(n);let r=new Set(t.values()),a=0;for(let n of s)if(!t.has(n)){for(;r.has(a);)a+=1;t.set(n,a),r.add(a)}return t}var Zl=Object.freeze(["#3B82F6","#F59E0B","#EC4899","#10B981","#8B5CF6","#F97316","#06B6D4","#84CC16"]);function gs(t,e){return!Array.isArray(t)||!e?null:t.find(s=>s.name===e||Array.isArray(s.aliases)&&s.aliases.includes(e))||null}function ed(t,e){let s=new Set;if(!Array.isArray(t)||!Array.isArray(e))return s;for(let r of e){if(!r)continue;let a=r.netUid&&t.find(i=>i.uid===r.netUid)||r.netName&&gs(t,r.netName),n=Number(a?.id);Number.isInteger(n)&&n>0&&s.add(n)}return s}var Cs=Object.freeze([[.08,1,.2],[1,.72,.1],[.2,.75,1],[1,.3,.75],[.65,.45,1],[1,.45,.2],[.3,1,.85],[.95,.95,.3]]),td=`
// 0: off; 1: the default colour; 0x01RRGGBB: that colour.
fn emphasisOf(occurrence: u32, id: u32) -> u32 {
  if (id == 0u) { return 0u; }
  if (globals.emphasisStride == 0u) { return select(0u, 1u, netEmphasized(id)); }
  if (id >= globals.emphasisStride || occurrence <= globals.occurrenceBase) { return 0u; }
  let slot = (occurrence - 1u - globals.occurrenceBase) * globals.emphasisStride + id;
  if (slot >= arrayLength(&netMask)) { return 0u; }
  return netMask[slot];
}
fn emphasisColor(mark: u32, fallback: vec3f) -> vec3f {
  if ((mark >> 24u) == 0u) { return fallback; }
  return vec3f(f32((mark >> 16u) & 255u), f32((mark >> 8u) & 255u), f32(mark & 255u)) / 255.0;
}
`;function Ki(t){let e=null;return Array.isArray(t)&&t.length>=3&&t.slice(0,3).every(s=>Number.isFinite(Number(s)))?e=t.slice(0,3).map(s=>Math.round(Math.min(1,Math.max(0,Number(s)))*255)):typeof t=="string"&&/^#[0-9a-f]{6}$/i.test(t)&&(e=[1,3,5].map(s=>parseInt(t.slice(s,s+2),16))),e?(1<<24|e[0]<<16|e[1]<<8|e[2])>>>0:$l}function sd(t){let e=1;for(let r of t)for(let a of r?.keys()||[])e=Math.max(e,a+1);let s=new Uint32Array(Math.max(ur,t.length*e));return t.forEach((r,a)=>{for(let[n,i]of r||[])Number.isInteger(n)&&n>0&&(s[a*e+n]=i>>>0)}),{stride:e,data:s}}function Vm(t){return(typeof t.composedPath=="function"?t.composedPath():[])[0]??t.target??null}function rd(t){let e=Vm(t);if(!e||typeof e!="object")return!1;let s=typeof e.tagName=="string"?e.tagName.toUpperCase():"";return s==="INPUT"||s==="TEXTAREA"||s==="SELECT"||e.isContentEditable===!0}function ad(t){return!!(t.metaKey||t.ctrlKey)}var nd=class{_listeners={};addEventListener(t,e){let s=this._listeners;return s[t]===void 0&&(s[t]=[]),s[t].indexOf(e)===-1&&s[t].push(e),this}removeEventListener(t,e){let s=this._listeners[t];if(s!==void 0){let r=s.indexOf(e);r!==-1&&s.splice(r,1)}return this}dispatchEvent(t){let e=this._listeners[t.type];if(e!==void 0){let s=e.slice(0);for(let r=0,a=s.length;r<a;r++)s[r].call(this,t)}return this}dispose(){for(let t in this._listeners)delete this._listeners[t]}},Dt=class{_disposed=!1;_name;_parent;_child;_attributes;constructor(t,e,s,r={}){if(this._name=t,this._parent=e,this._child=s,this._attributes=r,!e.isOnGraph(s))throw new Error("Cannot connect disconnected graphs.")}getName(){return this._name}getParent(){return this._parent}getChild(){return this._child}setChild(t){return this._child=t,this}getAttributes(){return this._attributes}dispose(){this._disposed||(this._parent._destroyRef(this),this._disposed=!0)}isDisposed(){return this._disposed}},Vi=class extends nd{_emptySet=new Set;_edges=new Set;_parentEdges=new Map;_childEdges=new Map;listEdges(){return Array.from(this._edges)}listParentEdges(t){return Array.from(this._childEdges.get(t)||this._emptySet)}listParents(t){let e=new Set;for(let s of this.listParentEdges(t))e.add(s.getParent());return Array.from(e)}listChildEdges(t){return Array.from(this._parentEdges.get(t)||this._emptySet)}listChildren(t){let e=new Set;for(let s of this.listChildEdges(t))e.add(s.getChild());return Array.from(e)}disconnectParents(t,e){for(let s of this.listParentEdges(t))(!e||e(s.getParent()))&&s.dispose();return this}_createEdge(t,e,s,r){let a=new Dt(t,e,s,r);this._edges.add(a);let n=a.getParent();this._parentEdges.has(n)||this._parentEdges.set(n,new Set),this._parentEdges.get(n).add(a);let i=a.getChild();return this._childEdges.has(i)||this._childEdges.set(i,new Set),this._childEdges.get(i).add(a),a}_destroyEdge(t){return this._edges.delete(t),this._parentEdges.get(t.getParent()).delete(t),this._childEdges.get(t.getChild()).delete(t),this}},De=class{list=[];constructor(t){if(t)for(let e of t)this.list.push(e)}add(t){this.list.push(t)}remove(t){let e=this.list.indexOf(t);e>=0&&this.list.splice(e,1)}removeChild(t){let e=[];for(let s of this.list)s.getChild()===t&&e.push(s);for(let s of e)this.remove(s);return e}listRefsByChild(t){let e=[];for(let s of this.list)s.getChild()===t&&e.push(s);return e}values(){return this.list}},xe=class{set=new Set;map=new Map;constructor(t){if(t)for(let e of t)this.add(e)}add(t){let e=t.getChild();this.removeChild(e),this.set.add(t),this.map.set(e,t)}remove(t){this.set.delete(t),this.map.delete(t.getChild())}removeChild(t){let e=this.map.get(t)||null;return e&&this.remove(e),e}getRefByChild(t){return this.map.get(t)||null}values(){return Array.from(this.set)}},Oe=class{map={};constructor(t){t&&Object.assign(this.map,t)}set(t,e){this.map[t]=e}delete(t){delete this.map[t]}get(t){return this.map[t]||null}keys(){return Object.keys(this.map)}values(){return Object.values(this.map)}},be=Symbol("attributes"),jt=Symbol("immutableKeys"),id=class od extends nd{_disposed=!1;graph;[be];[jt];constructor(e){super(),this.graph=e,this[jt]=new Set,this[be]=this._createAttributes()}getDefaults(){return{}}_createAttributes(){let e=this.getDefaults(),s={};for(let r in e){let a=e[r];if(a instanceof od){let n=this.graph._createEdge(r,this,a);this[jt].add(r),s[r]=n}else s[r]=a}return s}isOnGraph(e){return this.graph===e.graph}isDisposed(){return this._disposed}dispose(){this._disposed||(this.graph.listChildEdges(this).forEach(e=>e.dispose()),this.graph.disconnectParents(this),this._disposed=!0,this.dispatchEvent({type:"dispose"}))}detach(){return this.graph.disconnectParents(this),this}swap(e,s){for(let r in this[be]){let a=this[be][r];if(a instanceof Dt){let n=a;n.getChild()===e&&this.setRef(r,s,n.getAttributes())}else if(a instanceof De)for(let n of a.listRefsByChild(e)){let i=n.getAttributes();this.removeRef(r,e),this.addRef(r,s,i)}else if(a instanceof xe){let n=a.getRefByChild(e);if(n){let i=n.getAttributes();this.removeRef(r,e),this.addRef(r,s,i)}}else if(a instanceof Oe)for(let n of a.keys()){let i=a.get(n);i.getChild()===e&&this.setRefMap(r,n,s,i.getAttributes())}}return this}get(e){return this[be][e]}set(e,s){return this[be][e]=s,this.dispatchEvent({type:"change",attribute:e})}getRef(e){let s=this[be][e];return s?s.getChild():null}setRef(e,s,r){if(this[jt].has(e))throw new Error(`Cannot overwrite immutable attribute, "${e}".`);let a=this[be][e];if(a&&a.dispose(),!s)return this;let n=this.graph._createEdge(e,this,s,r);return this[be][e]=n,this.dispatchEvent({type:"change",attribute:e})}listRefs(e){return this.assertRefList(e).values().map(s=>s.getChild())}addRef(e,s,r){let a=this.graph._createEdge(e,this,s,r);return this.assertRefList(e).add(a),this.dispatchEvent({type:"change",attribute:e})}removeRef(e,s){let r=this.assertRefList(e);if(r instanceof De)for(let a of r.listRefsByChild(s))a.dispose();else{let a=r.getRefByChild(s);a&&a.dispose()}return this}assertRefList(e){let s=this[be][e];if(s instanceof De||s instanceof xe)return s;throw new Error(`Expected RefList or RefSet for attribute "${e}"`)}listRefMapKeys(e){return this.assertRefMap(e).keys()}listRefMapValues(e){return this.assertRefMap(e).values().map(s=>s.getChild())}getRefMap(e,s){let r=this.assertRefMap(e).get(s);return r?r.getChild():null}setRefMap(e,s,r,a){let n=this.assertRefMap(e),i=n.get(s);if(i&&i.dispose(),!r)return this;a=Object.assign(a||{},{key:s});let o=this.graph._createEdge(e,this,r,{...a,key:s});return n.set(s,o),this.dispatchEvent({type:"change",attribute:e,key:s})}assertRefMap(e){let s=this[be][e];if(s instanceof Oe)return s;throw new Error(`Expected RefMap for attribute "${e}"`)}dispatchEvent(e){return super.dispatchEvent({...e,target:this}),this.graph.dispatchEvent({...e,target:this,type:`node:${e.type}`}),this}_destroyRef(e){let s=e.getName();if(this[be][s]===e)this[be][s]=null,this[jt].has(s)&&e.getChild().dispose();else if(this[be][s]instanceof De)this[be][s].remove(e);else if(this[be][s]instanceof xe)this[be][s].remove(e);else if(this[be][s]instanceof Oe){let r=this[be][s];for(let a of r.keys())r.get(a)===e&&r.delete(a)}else return;this.graph._destroyEdge(e),this.dispatchEvent({type:"change",attribute:s})}};var pd="v4.4.2",zt="@glb.bin",U=(function(t){return t.ACCESSOR="Accessor",t.ANIMATION="Animation",t.ANIMATION_CHANNEL="AnimationChannel",t.ANIMATION_SAMPLER="AnimationSampler",t.BUFFER="Buffer",t.CAMERA="Camera",t.MATERIAL="Material",t.MESH="Mesh",t.PRIMITIVE="Primitive",t.PRIMITIVE_TARGET="PrimitiveTarget",t.NODE="Node",t.ROOT="Root",t.SCENE="Scene",t.SKIN="Skin",t.TEXTURE="Texture",t.TEXTURE_INFO="TextureInfo",t})({});var Hm=(function(t){return t.ARRAY_BUFFER="ARRAY_BUFFER",t.ELEMENT_ARRAY_BUFFER="ELEMENT_ARRAY_BUFFER",t.INVERSE_BIND_MATRICES="INVERSE_BIND_MATRICES",t.OTHER="OTHER",t.SPARSE="SPARSE",t})({}),ut=(function(t){return t[t.R=4096]="R",t[t.G=256]="G",t[t.B=16]="B",t[t.A=1]="A",t})({});var qm=class extends Float32Array{constructor(){throw super(),new Error("Unsupported typed array instantiation.")}},Fa={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5131:typeof Float16Array<"u"?Float16Array:qm,5126:Float32Array,5130:Float64Array},ae=class{static createBufferFromDataURI(t){if(typeof Buffer>"u"){let e=atob(t.split(",")[1]),s=new Uint8Array(e.length);for(let r=0;r<e.length;r++)s[r]=e.charCodeAt(r);return s}else{let e=t.split(",")[1],s=t.indexOf("base64")>=0;return Buffer.from(e,s?"base64":"utf8")}}static encodeText(t){return new TextEncoder().encode(t)}static decodeText(t){return new TextDecoder().decode(t)}static concat(t){let e=0;for(let a of t)e+=a.byteLength;let s=new Uint8Array(e),r=0;for(let a of t)s.set(a,r),r+=a.byteLength;return s}static pad(t,e=0){let s=this.padNumber(t.byteLength);if(s===t.byteLength)return t;let r=new Uint8Array(s);if(r.set(t),e!==0)for(let a=t.byteLength;a<s;a++)r[a]=e;return r}static padNumber(t){return Math.ceil(t/4)*4}static equals(t,e){if(t===e)return!0;if(t.byteLength!==e.byteLength)return!1;let s=t.byteLength;for(;s--;)if(t[s]!==e[s])return!1;return!0}static toView(t,e=0,s=1/0){return new Uint8Array(t.buffer,t.byteOffset+e,Math.min(t.byteLength,s))}static assertView(t){if(t&&!ArrayBuffer.isView(t))throw new Error(`Method requires Uint8Array parameter; received "${typeof t}".`);return t}};var Wm=class{match(t){return t.length>=3&&t[0]===255&&t[1]===216&&t[2]===255}getSize(t){let e=new DataView(t.buffer,t.byteOffset+4),s,r;for(;e.byteLength;){if(s=e.getUint16(0,!1),$m(e,s),r=e.getUint8(s+1),r===192||r===193||r===194)return[e.getUint16(s+7,!1),e.getUint16(s+5,!1)];e=new DataView(t.buffer,e.byteOffset+s+2)}throw new TypeError("Invalid JPG, no size found")}getChannels(t){return 3}},Xm=class bd{static PNG_FRIED_CHUNK_NAME="CgBI";match(e){return e.length>=8&&e[0]===137&&e[1]===80&&e[2]===78&&e[3]===71&&e[4]===13&&e[5]===10&&e[6]===26&&e[7]===10}getSize(e){let s=new DataView(e.buffer,e.byteOffset);return ae.decodeText(e.slice(12,16))===bd.PNG_FRIED_CHUNK_NAME?[s.getUint32(32,!1),s.getUint32(36,!1)]:[s.getUint32(16,!1),s.getUint32(20,!1)]}getChannels(e){return 4}},mt=class{static impls={"image/jpeg":new Wm,"image/png":new Xm};static registerFormat(t,e){this.impls[t]=e}static getMimeType(t){for(let e in this.impls)if(this.impls[e].match(t))return e;return null}static getSize(t,e){return this.impls[e]?this.impls[e].getSize(t):null}static getChannels(t,e){return this.impls[e]?this.impls[e].getChannels(t):null}static getVRAMByteLength(t,e){if(!this.impls[e])return null;if(this.impls[e].getVRAMByteLength)return this.impls[e].getVRAMByteLength(t);let s=0,r=4,a=this.getSize(t,e);if(!a)return null;for(;a[0]>1||a[1]>1;)s+=a[0]*a[1]*r,a[0]=Math.max(Math.floor(a[0]/2),1),a[1]=Math.max(Math.floor(a[1]/2),1);return s+=1*r,s}static mimeTypeToExtension(t){return t==="image/jpeg"?"jpg":t.split("/").pop()}static extensionToMimeType(t){return t==="jpg"?"image/jpeg":t?`image/${t}`:""}};function $m(t,e){if(e>t.byteLength)throw new TypeError("Corrupt JPG, exceeded buffer limits");if(t.getUint8(e)!==255)throw new TypeError("Invalid JPG, marker table corrupted");return t}var Bs=class{static basename(t){let e=t.split(/[\\/]/).pop();return e.substring(0,e.lastIndexOf("."))}static extension(t){if(t.startsWith("data:image/")){let e=t.match(/data:(image\/\w+)/)[1];return mt.mimeTypeToExtension(e)}else{if(t.startsWith("data:model/gltf+json"))return"gltf";if(t.startsWith("data:model/gltf-binary"))return"glb";if(t.startsWith("data:application/"))return"bin"}return t.split(/[\\/]/).pop().split(/[.]/).pop()}},Wi=typeof Float32Array<"u"?Float32Array:Array;Math.PI/180;180/Math.PI;function Ym(){var t=new Wi(3);return Wi!=Float32Array&&(t[0]=0,t[1]=0,t[2]=0),t}function Hi(t){var e=t[0],s=t[1],r=t[2];return Math.sqrt(e*e+s*s+r*r)}function Jm(t,e,s){var r=e[0],a=e[1],n=e[2],i=s[3]*r+s[7]*a+s[11]*n+s[15];return i=i||1,t[0]=(s[0]*r+s[4]*a+s[8]*n+s[12])/i,t[1]=(s[1]*r+s[5]*a+s[9]*n+s[13])/i,t[2]=(s[2]*r+s[6]*a+s[10]*n+s[14])/i,t}(function(){var t=Ym();return function(e,s,r,a,n,i){var o,c;for(s||(s=3),r||(r=0),a?c=Math.min(a*s+r,e.length):c=e.length,o=r;o<c;o+=s)t[0]=e[o],t[1]=e[o+1],t[2]=e[o+2],n(t,t,i),e[o]=t[0],e[o+1]=t[1],e[o+2]=t[2];return e}})();function gd(t){let e=md(),s=t.propertyType==="Node"?[t]:t.listChildren();for(let r of s)r.traverse(a=>{let n=a.getMesh();if(!n)return;let i=Qm(n,a.getWorldMatrix());i.min.every(isFinite)&&i.max.every(isFinite)&&(Xi(i.min,e),Xi(i.max,e))});return e}function Qm(t,e){let s=md();for(let r of t.listPrimitives()){let a=r.getAttribute("POSITION"),n=r.getIndices();if(!a)continue;let i=[0,0,0],o=[0,0,0];for(let c=0,l=n?n.getCount():a.getCount();c<l;c++){let d=n?n.getScalar(c):c;i=a.getElement(d,i),o=Jm(o,i,e),Xi(o,s)}}return s}function Xi(t,e){for(let s=0;s<3;s++)e.min[s]=Math.min(t[s],e.min[s]),e.max[s]=Math.max(t[s],e.max[s])}function md(){return{min:[1/0,1/0,1/0],max:[-1/0,-1/0,-1/0]}}var cd="https://null.example",qi=class{static DEFAULT_INIT={};static PROTOCOL_REGEXP=/^[a-zA-Z]+:\/\//;static dirname(t){let e=t.lastIndexOf("/");return e===-1?"./":t.substring(0,e+1)}static basename(t){return Bs.basename(new URL(t,cd).pathname)}static extension(t){return Bs.extension(new URL(t,cd).pathname)}static resolve(t,e){if(!this.isRelativePath(e))return e;let s=t.split("/"),r=e.split("/");s.pop();for(let a=0;a<r.length;a++)r[a]!=="."&&(r[a]===".."?s.pop():s.push(r[a]));return s.join("/")}static isAbsoluteURL(t){return this.PROTOCOL_REGEXP.test(t)}static isRelativePath(t){return!/^(?:[a-zA-Z]+:)?\//.test(t)}};function ld(t){return Object.prototype.toString.call(t)==="[object Object]"}function ms(t){if(ld(t)===!1)return!1;let e=t.constructor;if(e===void 0)return!0;let s=e.prototype;return!(ld(s)===!1||Object.hasOwn(s,"isPrototypeOf")===!1)}var Zm=(function(t){return t[t.SILENT=4]="SILENT",t[t.ERROR=3]="ERROR",t[t.WARN=2]="WARN",t[t.INFO=1]="INFO",t[t.DEBUG=0]="DEBUG",t})({}),La=class yd{verbosity;static Verbosity=Zm;static DEFAULT_INSTANCE=new yd(1);constructor(e){this.verbosity=e}debug(e){this.verbosity<=0&&console.debug(e)}info(e){this.verbosity<=1&&console.info(e)}warn(e){this.verbosity<=2&&console.warn(e)}error(e){this.verbosity<=3&&console.error(e)}};function ey(t){var e=t[0],s=t[1],r=t[2],a=t[3],n=t[4],i=t[5],o=t[6],c=t[7],l=t[8],d=t[9],f=t[10],b=t[11],m=t[12],h=t[13],u=t[14],g=t[15],p=e*i-s*n,y=e*o-r*n,v=s*o-r*i,w=l*h-d*m,x=l*u-f*m,E=d*u-f*h,A=e*E-s*x+r*w,T=n*E-i*x+o*w,R=l*v-d*y+f*p,I=m*v-h*y+u*p;return c*A-a*T+g*R-b*I}function ty(t,e,s){var r=e[0],a=e[1],n=e[2],i=e[3],o=e[4],c=e[5],l=e[6],d=e[7],f=e[8],b=e[9],m=e[10],h=e[11],u=e[12],g=e[13],p=e[14],y=e[15],v=s[0],w=s[1],x=s[2],E=s[3];return t[0]=v*r+w*o+x*f+E*u,t[1]=v*a+w*c+x*b+E*g,t[2]=v*n+w*l+x*m+E*p,t[3]=v*i+w*d+x*h+E*y,v=s[4],w=s[5],x=s[6],E=s[7],t[4]=v*r+w*o+x*f+E*u,t[5]=v*a+w*c+x*b+E*g,t[6]=v*n+w*l+x*m+E*p,t[7]=v*i+w*d+x*h+E*y,v=s[8],w=s[9],x=s[10],E=s[11],t[8]=v*r+w*o+x*f+E*u,t[9]=v*a+w*c+x*b+E*g,t[10]=v*n+w*l+x*m+E*p,t[11]=v*i+w*d+x*h+E*y,v=s[12],w=s[13],x=s[14],E=s[15],t[12]=v*r+w*o+x*f+E*u,t[13]=v*a+w*c+x*b+E*g,t[14]=v*n+w*l+x*m+E*p,t[15]=v*i+w*d+x*h+E*y,t}function sy(t,e){var s=e[0],r=e[1],a=e[2],n=e[4],i=e[5],o=e[6],c=e[8],l=e[9],d=e[10];return t[0]=Math.sqrt(s*s+r*r+a*a),t[1]=Math.sqrt(n*n+i*i+o*o),t[2]=Math.sqrt(c*c+l*l+d*d),t}function ry(t,e){var s=new Wi(3);sy(s,e);var r=1/s[0],a=1/s[1],n=1/s[2],i=e[0]*r,o=e[1]*a,c=e[2]*n,l=e[4]*r,d=e[5]*a,f=e[6]*n,b=e[8]*r,m=e[9]*a,h=e[10]*n,u=i+d+h,g=0;return u>0?(g=Math.sqrt(u+1)*2,t[3]=.25*g,t[0]=(f-m)/g,t[1]=(b-c)/g,t[2]=(o-l)/g):i>d&&i>h?(g=Math.sqrt(1+i-d-h)*2,t[3]=(f-m)/g,t[0]=.25*g,t[1]=(o+l)/g,t[2]=(b+c)/g):d>h?(g=Math.sqrt(1+d-i-h)*2,t[3]=(b-c)/g,t[0]=(o+l)/g,t[1]=.25*g,t[2]=(f+m)/g):(g=Math.sqrt(1+h-i-d)*2,t[3]=(o-l)/g,t[0]=(b+c)/g,t[1]=(f+m)/g,t[2]=.25*g),t}var Te=class pr{static identity(e){return e}static eq(e,s,r=1e-5){if(e.length!==s.length)return!1;for(let a=0;a<e.length;a++)if(Math.abs(e[a]-s[a])>r)return!1;return!0}static clamp(e,s,r){return e<s?s:e>r?r:e}static decodeNormalizedInt(e,s){switch(s){case 5126:return e;case 5123:return e/65535;case 5121:return e/255;case 5122:return Math.max(e/32767,-1);case 5120:return Math.max(e/127,-1);default:throw new Error("Invalid component type.")}}static encodeNormalizedInt(e,s){switch(s){case 5126:return e;case 5123:return Math.round(pr.clamp(e,0,1)*65535);case 5121:return Math.round(pr.clamp(e,0,1)*255);case 5122:return Math.round(pr.clamp(e,-1,1)*32767);case 5120:return Math.round(pr.clamp(e,-1,1)*127);default:throw new Error("Invalid component type.")}}static decompose(e,s,r,a){let n=Hi([e[0],e[1],e[2]]),i=Hi([e[4],e[5],e[6]]),o=Hi([e[8],e[9],e[10]]);ey(e)<0&&(n=-n),s[0]=e[12],s[1]=e[13],s[2]=e[14];let c=e.slice(),l=1/n,d=1/i,f=1/o;c[0]*=l,c[1]*=l,c[2]*=l,c[4]*=d,c[5]*=d,c[6]*=d,c[8]*=f,c[9]*=f,c[10]*=f,ry(r,c),a[0]=n,a[1]=i,a[2]=o}static compose(e,s,r,a){let n=a,i=s[0],o=s[1],c=s[2],l=s[3],d=i+i,f=o+o,b=c+c,m=i*d,h=i*f,u=i*b,g=o*f,p=o*b,y=c*b,v=l*d,w=l*f,x=l*b,E=r[0],A=r[1],T=r[2];return n[0]=(1-(g+y))*E,n[1]=(h+x)*E,n[2]=(u-w)*E,n[3]=0,n[4]=(h-x)*A,n[5]=(1-(m+y))*A,n[6]=(p+v)*A,n[7]=0,n[8]=(u+w)*T,n[9]=(p-v)*T,n[10]=(1-(m+g))*T,n[11]=0,n[12]=e[0],n[13]=e[1],n[14]=e[2],n[15]=1,n}};function ay(t,e){if(!!t!=!!e)return!1;let s=t.getChild(),r=e.getChild();return s===r||s.equals(r)}function ny(t,e){if(!!t!=!!e)return!1;let s=t.values(),r=e.values();if(s.length!==r.length)return!1;for(let a=0;a<s.length;a++){let n=s[a],i=r[a];if(n.getChild()!==i.getChild()&&!n.getChild().equals(i.getChild()))return!1}return!0}function iy(t,e){if(!!t!=!!e)return!1;let s=t.keys(),r=e.keys();if(s.length!==r.length)return!1;for(let a of s){let n=t.get(a),i=e.get(a);if(!!n!=!!i)return!1;let o=n.getChild(),c=i.getChild();if(o!==c&&!o.equals(c))return!1}return!0}function vd(t,e){if(t===e)return!0;if(!!t!=!!e||!t||!e||t.length!==e.length)return!1;for(let s=0;s<t.length;s++)if(t[s]!==e[s])return!1;return!0}function wd(t,e){if(t===e)return!0;if(!!t!=!!e)return!1;if(!ms(t)||!ms(e))return t===e;let s=t,r=e,a=0,n=0,i;for(i in s)a++;for(i in r)n++;if(a!==n)return!1;for(i in s){let o=s[i],c=r[i];if(Oa(o)&&Oa(c)){if(!vd(o,c))return!1}else if(ms(o)&&ms(c)){if(!wd(o,c))return!1}else if(o!==c)return!1}return!0}function Oa(t){return Array.isArray(t)||ArrayBuffer.isView(t)}var oy="23456789abdegjkmnpqrvwxyzABDEGJKMNPQRVWXYZ",cy=999,ly=6,dd=new Set,dy=function(){let t="";for(let e=0;e<ly;e++)t+=oy.charAt(Math.floor(Math.random()*42));return t},uy=function(){for(let t=0;t<cy;t++){let e=dy();if(!dd.has(e))return dd.add(e),e}return""},Gt=t=>t,fy=new Set,Ji=class extends id{constructor(t,e=""){super(t),this[be].name=e,this.init(),this.dispatchEvent({type:"create"})}getGraph(){return this.graph}getDefaults(){return Object.assign(super.getDefaults(),{name:"",extras:{}})}set(t,e){return Array.isArray(e)&&(e=e.slice()),super.set(t,e)}getName(){return this.get("name")}setName(t){return this.set("name",t)}getExtras(){return this.get("extras")}setExtras(t){return this.set("extras",t)}clone(){let t=this.constructor;return new t(this.graph).copy(this,Gt)}copy(t,e=Gt){for(let s in this[be]){let r=this[be][s];if(r instanceof Dt)this[jt].has(s)||r.dispose();else if(r instanceof De||r instanceof xe)for(let a of r.values())a.dispose();else if(r instanceof Oe)for(let a of r.values())a.dispose()}for(let s in t[be]){let r=this[be][s],a=t[be][s];if(a instanceof Dt)this[jt].has(s)?r.getChild().copy(e(a.getChild()),e):this.setRef(s,e(a.getChild()),a.getAttributes());else if(a instanceof xe||a instanceof De)for(let n of a.values())this.addRef(s,e(n.getChild()),n.getAttributes());else if(a instanceof Oe)for(let n of a.keys()){let i=a.get(n);this.setRefMap(s,n,e(i.getChild()),i.getAttributes())}else ms(a)?this[be][s]=JSON.parse(JSON.stringify(a)):Array.isArray(a)||a instanceof ArrayBuffer||ArrayBuffer.isView(a)?this[be][s]=a.slice():this[be][s]=a}return this}equals(t,e=fy){if(this===t)return!0;if(this.propertyType!==t.propertyType)return!1;for(let s in this[be]){if(e.has(s))continue;let r=this[be][s],a=t[be][s];if(r instanceof Dt||a instanceof Dt){if(!ay(r,a))return!1}else if(r instanceof xe||a instanceof xe||r instanceof De||a instanceof De){if(!ny(r,a))return!1}else if(r instanceof Oe||a instanceof Oe){if(!iy(r,a))return!1}else if(ms(r)||ms(a)){if(!wd(r,a))return!1}else if(Oa(r)||Oa(a)){if(!vd(r,a))return!1}else if(r!==a)return!1}return!0}detach(){return this.graph.disconnectParents(this,t=>t.propertyType!=="Root"),this}listParents(){return this.graph.listParents(this)}},$e=class extends Ji{getDefaults(){return Object.assign(super.getDefaults(),{extensions:new Oe})}getExtension(t){return this.getRefMap("extensions",t)}setExtension(t,e){return e&&e._validateParent(this),this.setRefMap("extensions",t,e)}listExtensions(){return this.listRefMapValues("extensions")}},Z=class Pe extends $e{static Type={SCALAR:"SCALAR",VEC2:"VEC2",VEC3:"VEC3",VEC4:"VEC4",MAT2:"MAT2",MAT3:"MAT3",MAT4:"MAT4"};static ComponentType={BYTE:5120,UNSIGNED_BYTE:5121,SHORT:5122,UNSIGNED_SHORT:5123,UNSIGNED_INT:5125,FLOAT:5126,FLOAT16:5131,FLOAT64:5130};init(){this.propertyType="Accessor"}getDefaults(){return Object.assign(super.getDefaults(),{array:null,type:Pe.Type.SCALAR,componentType:Pe.ComponentType.FLOAT,normalized:!1,sparse:!1,buffer:null})}static getElementSize(e){switch(e){case Pe.Type.SCALAR:return 1;case Pe.Type.VEC2:return 2;case Pe.Type.VEC3:return 3;case Pe.Type.VEC4:return 4;case Pe.Type.MAT2:return 4;case Pe.Type.MAT3:return 9;case Pe.Type.MAT4:return 16;default:throw new Error("Unexpected type: "+e)}}static getComponentSize(e){switch(e){case Pe.ComponentType.BYTE:case Pe.ComponentType.UNSIGNED_BYTE:return 1;case Pe.ComponentType.SHORT:case Pe.ComponentType.UNSIGNED_SHORT:return 2;case Pe.ComponentType.UNSIGNED_INT:case Pe.ComponentType.FLOAT:return 4;case Pe.ComponentType.FLOAT16:return 2;case Pe.ComponentType.FLOAT64:return 8;default:throw new Error("Unexpected component type: "+e)}}getMinNormalized(e){let s=this.getNormalized(),r=this.getElementSize(),a=this.getComponentType();if(this.getMin(e),s)for(let n=0;n<r;n++)e[n]=Te.decodeNormalizedInt(e[n],a);return e}getMin(e){let s=this.getArray(),r=this.getCount(),a=this.getElementSize();for(let n=0;n<a;n++)e[n]=1/0;for(let n=0;n<r*a;n+=a)for(let i=0;i<a;i++){let o=s[n+i];Number.isFinite(o)&&(e[i]=Math.min(e[i],o))}return e}getMaxNormalized(e){let s=this.getNormalized(),r=this.getElementSize(),a=this.getComponentType();if(this.getMax(e),s)for(let n=0;n<r;n++)e[n]=Te.decodeNormalizedInt(e[n],a);return e}getMax(e){let s=this.get("array"),r=this.getCount(),a=this.getElementSize();for(let n=0;n<a;n++)e[n]=-1/0;for(let n=0;n<r*a;n+=a)for(let i=0;i<a;i++){let o=s[n+i];Number.isFinite(o)&&(e[i]=Math.max(e[i],o))}return e}getCount(){let e=this.get("array");return e?e.length/this.getElementSize():0}getType(){return this.get("type")}setType(e){return this.set("type",e)}getElementSize(){return Pe.getElementSize(this.get("type"))}getComponentSize(){return this.get("array").BYTES_PER_ELEMENT}getComponentType(){return this.get("componentType")}getNormalized(){return this.get("normalized")}setNormalized(e){return this.set("normalized",e)}getScalar(e){let s=this.getElementSize(),r=this.getComponentType(),a=this.getArray();return this.getNormalized()?Te.decodeNormalizedInt(a[e*s],r):a[e*s]}setScalar(e,s){let r=this.getElementSize(),a=this.getComponentType(),n=this.getArray();return this.getNormalized()?n[e*r]=Te.encodeNormalizedInt(s,a):n[e*r]=s,this}getElement(e,s){let r=this.getNormalized(),a=this.getElementSize(),n=this.getComponentType(),i=this.getArray();for(let o=0;o<a;o++)r?s[o]=Te.decodeNormalizedInt(i[e*a+o],n):s[o]=i[e*a+o];return s}setElement(e,s){let r=this.getNormalized(),a=this.getElementSize(),n=this.getComponentType(),i=this.getArray();for(let o=0;o<a;o++)r?i[e*a+o]=Te.encodeNormalizedInt(s[o],n):i[e*a+o]=s[o];return this}getSparse(){return this.get("sparse")}setSparse(e){return this.set("sparse",e)}getBuffer(){return this.getRef("buffer")}setBuffer(e){return this.setRef("buffer",e)}getArray(){return this.get("array")}setArray(e){return this.set("componentType",e?hy(e):Pe.ComponentType.FLOAT),this.set("array",e),this}getByteLength(){let e=this.get("array");return e?e.byteLength:0}};function hy(t){switch(t.constructor){case Float32Array:return Z.ComponentType.FLOAT;case Uint32Array:return Z.ComponentType.UNSIGNED_INT;case Uint16Array:return Z.ComponentType.UNSIGNED_SHORT;case Uint8Array:return Z.ComponentType.UNSIGNED_BYTE;case Int16Array:return Z.ComponentType.SHORT;case Int8Array:return Z.ComponentType.BYTE;case Float64Array:return Z.ComponentType.FLOAT64}if(typeof Float16Array<"u"&&t.constructor===Float16Array)return Z.ComponentType.FLOAT16;throw new Error("Unknown accessor componentType.")}var xd=class extends $e{init(){this.propertyType="Animation"}getDefaults(){return Object.assign(super.getDefaults(),{channels:new xe,samplers:new xe})}addChannel(t){return this.addRef("channels",t)}removeChannel(t){return this.removeRef("channels",t)}listChannels(){return this.listRefs("channels")}addSampler(t){return this.addRef("samplers",t)}removeSampler(t){return this.removeRef("samplers",t)}listSamplers(){return this.listRefs("samplers")}},Qi=class extends $e{static TargetPath={TRANSLATION:"translation",ROTATION:"rotation",SCALE:"scale",WEIGHTS:"weights"};init(){this.propertyType="AnimationChannel"}getDefaults(){return Object.assign(super.getDefaults(),{targetPath:null,targetNode:null,sampler:null})}getTargetPath(){return this.get("targetPath")}setTargetPath(t){return this.set("targetPath",t)}getTargetNode(){return this.getRef("targetNode")}setTargetNode(t){return this.setRef("targetNode",t)}getSampler(){return this.getRef("sampler")}setSampler(t){return this.setRef("sampler",t)}},ja=class Md extends $e{static Interpolation={LINEAR:"LINEAR",STEP:"STEP",CUBICSPLINE:"CUBICSPLINE"};init(){this.propertyType="AnimationSampler"}getDefaultAttributes(){return Object.assign(super.getDefaults(),{interpolation:Md.Interpolation.LINEAR,input:null,output:null})}getInterpolation(){return this.get("interpolation")}setInterpolation(e){return this.set("interpolation",e)}getInput(){return this.getRef("input")}setInput(e){return this.setRef("input",e,{usage:"OTHER"})}getOutput(){return this.getRef("output")}setOutput(e){return this.setRef("output",e,{usage:"OTHER"})}},kd=class extends $e{init(){this.propertyType="Buffer"}getDefaults(){return Object.assign(super.getDefaults(),{uri:""})}getURI(){return this.get("uri")}setURI(t){return this.set("uri",t)}},Da=class Sd extends $e{static Type={PERSPECTIVE:"perspective",ORTHOGRAPHIC:"orthographic"};init(){this.propertyType="Camera"}getDefaults(){return Object.assign(super.getDefaults(),{type:Sd.Type.PERSPECTIVE,znear:.1,zfar:100,aspectRatio:null,yfov:Math.PI*2*50/360,xmag:1,ymag:1})}getType(){return this.get("type")}setType(e){return this.set("type",e)}getZNear(){return this.get("znear")}setZNear(e){return this.set("znear",e)}getZFar(){return this.get("zfar")}setZFar(e){return this.set("zfar",e)}getAspectRatio(){return this.get("aspectRatio")}setAspectRatio(e){return this.set("aspectRatio",e)}getYFov(){return this.get("yfov")}setYFov(e){return this.set("yfov",e)}getXMag(){return this.get("xmag")}setXMag(e){return this.set("xmag",e)}getYMag(){return this.get("ymag")}setYMag(e){return this.set("ymag",e)}},ne=class extends Ji{static EXTENSION_NAME;_validateParent(t){if(!this.parentTypes.includes(t.propertyType))throw new Error(`Parent "${t.propertyType}" invalid for child "${this.propertyType}".`)}},Ee=class $i extends $e{static WrapMode={CLAMP_TO_EDGE:33071,MIRRORED_REPEAT:33648,REPEAT:10497};static MagFilter={NEAREST:9728,LINEAR:9729};static MinFilter={NEAREST:9728,LINEAR:9729,NEAREST_MIPMAP_NEAREST:9984,LINEAR_MIPMAP_NEAREST:9985,NEAREST_MIPMAP_LINEAR:9986,LINEAR_MIPMAP_LINEAR:9987};init(){this.propertyType="TextureInfo"}getDefaults(){return Object.assign(super.getDefaults(),{texCoord:0,magFilter:null,minFilter:null,wrapS:$i.WrapMode.REPEAT,wrapT:$i.WrapMode.REPEAT})}getTexCoord(){return this.get("texCoord")}setTexCoord(e){return this.set("texCoord",e)}getMagFilter(){return this.get("magFilter")}setMagFilter(e){return this.set("magFilter",e)}getMinFilter(){return this.get("minFilter")}setMinFilter(e){return this.set("minFilter",e)}getWrapS(){return this.get("wrapS")}setWrapS(e){return this.set("wrapS",e)}getWrapT(){return this.get("wrapT")}setWrapT(e){return this.set("wrapT",e)}},{R:_a,G:Ra,B:Na,A:py}=ut,Pa=class Ed extends $e{static AlphaMode={OPAQUE:"OPAQUE",MASK:"MASK",BLEND:"BLEND"};init(){this.propertyType="Material"}getDefaults(){return Object.assign(super.getDefaults(),{alphaMode:Ed.AlphaMode.OPAQUE,alphaCutoff:.5,doubleSided:!1,baseColorFactor:[1,1,1,1],baseColorTexture:null,baseColorTextureInfo:new Ee(this.graph,"baseColorTextureInfo"),emissiveFactor:[0,0,0],emissiveTexture:null,emissiveTextureInfo:new Ee(this.graph,"emissiveTextureInfo"),normalScale:1,normalTexture:null,normalTextureInfo:new Ee(this.graph,"normalTextureInfo"),occlusionStrength:1,occlusionTexture:null,occlusionTextureInfo:new Ee(this.graph,"occlusionTextureInfo"),roughnessFactor:1,metallicFactor:1,metallicRoughnessTexture:null,metallicRoughnessTextureInfo:new Ee(this.graph,"metallicRoughnessTextureInfo")})}getDoubleSided(){return this.get("doubleSided")}setDoubleSided(e){return this.set("doubleSided",e)}getAlpha(){return this.get("baseColorFactor")[3]}setAlpha(e){let s=this.get("baseColorFactor").slice();return s[3]=e,this.set("baseColorFactor",s)}getAlphaMode(){return this.get("alphaMode")}setAlphaMode(e){return this.set("alphaMode",e)}getAlphaCutoff(){return this.get("alphaCutoff")}setAlphaCutoff(e){return this.set("alphaCutoff",e)}getBaseColorFactor(){return this.get("baseColorFactor")}setBaseColorFactor(e){return this.set("baseColorFactor",e)}getBaseColorTexture(){return this.getRef("baseColorTexture")}getBaseColorTextureInfo(){return this.getRef("baseColorTexture")?this.getRef("baseColorTextureInfo"):null}setBaseColorTexture(e){return this.setRef("baseColorTexture",e,{channels:_a|Ra|Na|py,isColor:!0})}getEmissiveFactor(){return this.get("emissiveFactor")}setEmissiveFactor(e){return this.set("emissiveFactor",e)}getEmissiveTexture(){return this.getRef("emissiveTexture")}getEmissiveTextureInfo(){return this.getRef("emissiveTexture")?this.getRef("emissiveTextureInfo"):null}setEmissiveTexture(e){return this.setRef("emissiveTexture",e,{channels:_a|Ra|Na,isColor:!0})}getNormalScale(){return this.get("normalScale")}setNormalScale(e){return this.set("normalScale",e)}getNormalTexture(){return this.getRef("normalTexture")}getNormalTextureInfo(){return this.getRef("normalTexture")?this.getRef("normalTextureInfo"):null}setNormalTexture(e){return this.setRef("normalTexture",e,{channels:_a|Ra|Na})}getOcclusionStrength(){return this.get("occlusionStrength")}setOcclusionStrength(e){return this.set("occlusionStrength",e)}getOcclusionTexture(){return this.getRef("occlusionTexture")}getOcclusionTextureInfo(){return this.getRef("occlusionTexture")?this.getRef("occlusionTextureInfo"):null}setOcclusionTexture(e){return this.setRef("occlusionTexture",e,{channels:_a})}getRoughnessFactor(){return this.get("roughnessFactor")}setRoughnessFactor(e){return this.set("roughnessFactor",e)}getMetallicFactor(){return this.get("metallicFactor")}setMetallicFactor(e){return this.set("metallicFactor",e)}getMetallicRoughnessTexture(){return this.getRef("metallicRoughnessTexture")}getMetallicRoughnessTextureInfo(){return this.getRef("metallicRoughnessTexture")?this.getRef("metallicRoughnessTextureInfo"):null}setMetallicRoughnessTexture(e){return this.setRef("metallicRoughnessTexture",e,{channels:Ra|Na})}},Ad=class extends $e{init(){this.propertyType="Mesh"}getDefaults(){return Object.assign(super.getDefaults(),{weights:[],primitives:new xe})}addPrimitive(t){return this.addRef("primitives",t)}removePrimitive(t){return this.removeRef("primitives",t)}listPrimitives(){return this.listRefs("primitives")}getWeights(){return this.get("weights")}setWeights(t){return this.set("weights",t)}},Td=class extends $e{init(){this.propertyType="Node"}getDefaults(){return Object.assign(super.getDefaults(),{translation:[0,0,0],rotation:[0,0,0,1],scale:[1,1,1],weights:[],camera:null,mesh:null,skin:null,children:new xe})}copy(t,e=Gt){if(e===Gt)throw new Error("Node cannot be copied.");return super.copy(t,e)}getTranslation(){return this.get("translation")}getRotation(){return this.get("rotation")}getScale(){return this.get("scale")}setTranslation(t){return this.set("translation",t)}setRotation(t){return this.set("rotation",t)}setScale(t){return this.set("scale",t)}getMatrix(){return Te.compose(this.get("translation"),this.get("rotation"),this.get("scale"),[])}setMatrix(t){let e=this.get("translation").slice(),s=this.get("rotation").slice(),r=this.get("scale").slice();return Te.decompose(t,e,s,r),this.set("translation",e).set("rotation",s).set("scale",r)}getWorldTranslation(){let t=[0,0,0];return Te.decompose(this.getWorldMatrix(),t,[0,0,0,1],[1,1,1]),t}getWorldRotation(){let t=[0,0,0,1];return Te.decompose(this.getWorldMatrix(),[0,0,0],t,[1,1,1]),t}getWorldScale(){let t=[1,1,1];return Te.decompose(this.getWorldMatrix(),[0,0,0],[0,0,0,1],t),t}getWorldMatrix(){let t=[];for(let r=this;r!=null;r=r.getParentNode())t.push(r);let e,s=t.pop().getMatrix();for(;e=t.pop();)ty(s,s,e.getMatrix());return s}addChild(t){let e=t.getParentNode();e&&e.removeChild(t);for(let s of t.listParents())s.propertyType==="Scene"&&s.removeChild(t);return this.addRef("children",t)}removeChild(t){return this.removeRef("children",t)}listChildren(){return this.listRefs("children")}getParentNode(){for(let t of this.listParents())if(t.propertyType==="Node")return t;return null}getMesh(){return this.getRef("mesh")}setMesh(t){return this.setRef("mesh",t)}getCamera(){return this.getRef("camera")}setCamera(t){return this.setRef("camera",t)}getSkin(){return this.getRef("skin")}setSkin(t){return this.setRef("skin",t)}getWeights(){return this.get("weights")}setWeights(t){return this.set("weights",t)}traverse(t){t(this);for(let e of this.listChildren())e.traverse(t);return this}},br=class Id extends $e{static Mode={POINTS:0,LINES:1,LINE_LOOP:2,LINE_STRIP:3,TRIANGLES:4,TRIANGLE_STRIP:5,TRIANGLE_FAN:6};init(){this.propertyType="Primitive"}getDefaults(){return Object.assign(super.getDefaults(),{mode:Id.Mode.TRIANGLES,material:null,indices:null,attributes:new Oe,targets:new xe})}getIndices(){return this.getRef("indices")}setIndices(e){return this.setRef("indices",e,{usage:"ELEMENT_ARRAY_BUFFER"})}getAttribute(e){return this.getRefMap("attributes",e)}setAttribute(e,s){return this.setRefMap("attributes",e,s,{usage:"ARRAY_BUFFER"})}listAttributes(){return this.listRefMapValues("attributes")}listSemantics(){return this.listRefMapKeys("attributes")}getMaterial(){return this.getRef("material")}setMaterial(e){return this.setRef("material",e)}getMode(){return this.get("mode")}setMode(e){return this.set("mode",e)}listTargets(){return this.listRefs("targets")}addTarget(e){return this.addRef("targets",e)}removeTarget(e){return this.removeRef("targets",e)}},by=class extends Ji{init(){this.propertyType="PrimitiveTarget"}getDefaults(){return Object.assign(super.getDefaults(),{attributes:new Oe})}getAttribute(t){return this.getRefMap("attributes",t)}setAttribute(t,e){return this.setRefMap("attributes",t,e,{usage:"ARRAY_BUFFER"})}listAttributes(){return this.listRefMapValues("attributes")}listSemantics(){return this.listRefMapKeys("attributes")}},_d=class extends $e{init(){this.propertyType="Scene"}getDefaults(){return Object.assign(super.getDefaults(),{children:new xe})}copy(t,e=Gt){if(e===Gt)throw new Error("Scene cannot be copied.");return super.copy(t,e)}addChild(t){let e=t.getParentNode();return e&&e.removeChild(t),this.addRef("children",t)}removeChild(t){return this.removeRef("children",t)}listChildren(){return this.listRefs("children")}traverse(t){for(let e of this.listChildren())e.traverse(t);return this}},Rd=class extends $e{init(){this.propertyType="Skin"}getDefaults(){return Object.assign(super.getDefaults(),{skeleton:null,inverseBindMatrices:null,joints:new xe})}getSkeleton(){return this.getRef("skeleton")}setSkeleton(t){return this.setRef("skeleton",t)}getInverseBindMatrices(){return this.getRef("inverseBindMatrices")}setInverseBindMatrices(t){return this.setRef("inverseBindMatrices",t,{usage:"INVERSE_BIND_MATRICES"})}addJoint(t){return this.addRef("joints",t)}removeJoint(t){return this.removeRef("joints",t)}listJoints(){return this.listRefs("joints")}},Nd=class extends $e{init(){this.propertyType="Texture"}getDefaults(){return Object.assign(super.getDefaults(),{image:null,mimeType:"",uri:""})}getMimeType(){return this.get("mimeType")||mt.extensionToMimeType(Bs.extension(this.get("uri")))}setMimeType(t){return this.set("mimeType",t)}getURI(){return this.get("uri")}setURI(t){this.set("uri",t);let e=mt.extensionToMimeType(Bs.extension(t));return e&&this.set("mimeType",e),this}getImage(){return this.get("image")}setImage(t){return this.set("image",ae.assertView(t))}getSize(){let t=this.get("image");return t?mt.getSize(t,this.getMimeType()):null}},Zi=class extends $e{_extensions=new Set;init(){this.propertyType="Root"}getDefaults(){return Object.assign(super.getDefaults(),{asset:{generator:`glTF-Transform ${pd}`,version:"2.0"},defaultScene:null,accessors:new xe,animations:new xe,buffers:new xe,cameras:new xe,materials:new xe,meshes:new xe,nodes:new xe,scenes:new xe,skins:new xe,textures:new xe})}constructor(t){super(t),t.addEventListener("node:create",e=>{this._addChildOfRoot(e.target)})}clone(){throw new Error("Root cannot be cloned.")}copy(t,e=Gt){if(e===Gt)throw new Error("Root cannot be copied.");this.set("asset",{...t.get("asset")}),this.setName(t.getName()),this.setExtras({...t.getExtras()}),this.setDefaultScene(t.getDefaultScene()?e(t.getDefaultScene()):null);for(let s of t.listRefMapKeys("extensions")){let r=t.getExtension(s);this.setExtension(s,e(r))}return this}_addChildOfRoot(t){return t instanceof _d?this.addRef("scenes",t):t instanceof Td?this.addRef("nodes",t):t instanceof Da?this.addRef("cameras",t):t instanceof Rd?this.addRef("skins",t):t instanceof Ad?this.addRef("meshes",t):t instanceof Pa?this.addRef("materials",t):t instanceof Nd?this.addRef("textures",t):t instanceof xd?this.addRef("animations",t):t instanceof Z?this.addRef("accessors",t):t instanceof kd&&this.addRef("buffers",t),this}getAsset(){return this.get("asset")}listExtensionsUsed(){return Array.from(this._extensions)}listExtensionsRequired(){return this.listExtensionsUsed().filter(t=>t.isRequired())}_enableExtension(t){return this._extensions.add(t),this}_disableExtension(t){return this._extensions.delete(t),this}listScenes(){return this.listRefs("scenes")}setDefaultScene(t){return this.setRef("defaultScene",t)}getDefaultScene(){return this.getRef("defaultScene")}listNodes(){return this.listRefs("nodes")}listCameras(){return this.listRefs("cameras")}listSkins(){return this.listRefs("skins")}listMeshes(){return this.listRefs("meshes")}listMaterials(){return this.listRefs("materials")}listTextures(){return this.listRefs("textures")}listAnimations(){return this.listRefs("animations")}listAccessors(){return this.listRefs("accessors")}listBuffers(){return this.listRefs("buffers")}},gy=class Yi{_graph=new Vi;_root=new Zi(this._graph);_logger=La.DEFAULT_INSTANCE;static _GRAPH_DOCUMENTS=new WeakMap;static fromGraph(e){return Yi._GRAPH_DOCUMENTS.get(e)||null}constructor(){Yi._GRAPH_DOCUMENTS.set(this._graph,this)}getRoot(){return this._root}getGraph(){return this._graph}getLogger(){return this._logger}setLogger(e){return this._logger=e,this}clone(){throw new Error("Use 'cloneDocument(source)' from '@gltf-transform/functions'.")}merge(e){throw new Error("Use 'mergeDocuments(target, source)' from '@gltf-transform/functions'.")}async transform(...e){let s=e.map(r=>r.name);for(let r of e)await r(this,{stack:s});return this}hasExtension(e){return this.getRoot().listExtensionsUsed().some(s=>s.extensionName===e)}createExtension(e){let s=e.EXTENSION_NAME;return this.getRoot().listExtensionsUsed().find(r=>r.extensionName===s)||new e(this)}disposeExtension(e){let s=this.getRoot().listExtensionsUsed().find(r=>r.extensionName===e);s&&s.dispose()}createScene(e=""){return new _d(this._graph,e)}createNode(e=""){return new Td(this._graph,e)}createCamera(e=""){return new Da(this._graph,e)}createSkin(e=""){return new Rd(this._graph,e)}createMesh(e=""){return new Ad(this._graph,e)}createPrimitive(){return new br(this._graph)}createPrimitiveTarget(e=""){return new by(this._graph,e)}createMaterial(e=""){return new Pa(this._graph,e)}createTexture(e=""){return new Nd(this._graph,e)}createAnimation(e=""){return new xd(this._graph,e)}createAnimationChannel(e=""){return new Qi(this._graph,e)}createAnimationSampler(e=""){return new ja(this._graph,e)}createAccessor(e="",s=null){return s||(s=this.getRoot().listBuffers()[0]),new Z(this._graph,e).setBuffer(s)}createBuffer(e=""){return new kd(this._graph,e)}},ve=class{static EXTENSION_NAME;extensionName="";prereadTypes=[];prewriteTypes=[];readDependencies=[];writeDependencies=[];document;required=!1;properties=new Set;_listener;constructor(t){this.document=t,t.getRoot()._enableExtension(this),this._listener=s=>{let r=s,a=r.target;a instanceof ne&&a.extensionName===this.extensionName&&(r.type==="node:create"&&this._addExtensionProperty(a),r.type==="node:dispose"&&this._removeExtensionProperty(a))};let e=t.getGraph();e.addEventListener("node:create",this._listener),e.addEventListener("node:dispose",this._listener)}dispose(){this.document.getRoot()._disableExtension(this);let t=this.document.getGraph();t.removeEventListener("node:create",this._listener),t.removeEventListener("node:dispose",this._listener);for(let e of this.properties)e.dispose()}static register(){}isRequired(){return this.required}setRequired(t){return this.required=t,this}listProperties(){return Array.from(this.properties)}_addExtensionProperty(t){return this.properties.add(t),this}_removeExtensionProperty(t){return this.properties.delete(t),this}install(t,e){return this}preread(t,e){return this}prewrite(t,e){return this}},my=class{jsonDoc;buffers=[];bufferViews=[];bufferViewBuffers=[];accessors=[];textures=[];textureInfos=new Map;materials=[];meshes=[];cameras=[];nodes=[];skins=[];animations=[];scenes=[];constructor(t){this.jsonDoc=t}setTextureInfo(t,e){this.textureInfos.set(t,e),e.texCoord!==void 0&&t.setTexCoord(e.texCoord),e.extras!==void 0&&t.setExtras(e.extras);let s=this.jsonDoc.json.textures[e.index];if(s.sampler===void 0)return;let r=this.jsonDoc.json.samplers[s.sampler];r.magFilter!==void 0&&t.setMagFilter(r.magFilter),r.minFilter!==void 0&&t.setMinFilter(r.minFilter),r.wrapS!==void 0&&t.setWrapS(r.wrapS),r.wrapT!==void 0&&t.setWrapT(r.wrapT)}},ud={logger:La.DEFAULT_INSTANCE,extensions:[],dependencies:{}},yy=new Set(["Buffer","Texture","Material","Mesh","Primitive","Node","Scene"]),vy=class{static read(t,e=ud){let s={...ud,...e},{json:r}=t,a=new gy().setLogger(s.logger);this.validate(t,s);let n=new my(t),i=r.asset,o=a.getRoot().getAsset();i.copyright&&(o.copyright=i.copyright),i.extras&&(o.extras=i.extras),r.extras!==void 0&&a.getRoot().setExtras({...r.extras});let c=r.extensionsUsed||[],l=r.extensionsRequired||[];s.extensions.sort((p,y)=>p.EXTENSION_NAME>y.EXTENSION_NAME?1:-1);for(let p of s.extensions)if(c.includes(p.EXTENSION_NAME)){let y=a.createExtension(p).setRequired(l.includes(p.EXTENSION_NAME)),v=y.prereadTypes.filter(w=>!yy.has(w));v.length&&s.logger.warn(`Preread hooks for some types (${v.join()}), requested by extension ${y.extensionName}, are unsupported. Please file an issue or a PR.`);for(let w of y.readDependencies)y.install(w,s.dependencies[w])}let d=r.buffers||[];a.getRoot().listExtensionsUsed().filter(p=>p.prereadTypes.includes("Buffer")).forEach(p=>p.preread(n,"Buffer")),n.buffers=d.map(p=>{let y=a.createBuffer(p.name);return p.extras&&y.setExtras(p.extras),p.uri&&p.uri.indexOf("__")!==0&&y.setURI(p.uri),y}),n.bufferViewBuffers=(r.bufferViews||[]).map((p,y)=>{if(!n.bufferViews[y]){let v=t.json.buffers[p.buffer],w=v.uri?t.resources[v.uri]:t.resources[zt],x=p.byteOffset||0;n.bufferViews[y]=ae.toView(w,x,p.byteLength)}return n.buffers[p.buffer]});let f=r.accessors||[];n.accessors=f.map(p=>{let y=n.bufferViewBuffers[p.bufferView],v=a.createAccessor(p.name,y).setType(p.type);return p.extras&&v.setExtras(p.extras),p.normalized!==void 0&&v.setNormalized(p.normalized),p.bufferView===void 0||v.setArray(Ba(p,n)),v});let b=r.images||[],m=r.textures||[];a.getRoot().listExtensionsUsed().filter(p=>p.prereadTypes.includes("Texture")).forEach(p=>p.preread(n,"Texture")),n.textures=b.map(p=>{let y=a.createTexture(p.name);if(p.extras&&y.setExtras(p.extras),p.bufferView!==void 0){let v=r.bufferViews[p.bufferView],w=t.json.buffers[v.buffer],x=w.uri?t.resources[w.uri]:t.resources[zt],E=v.byteOffset||0,A=v.byteLength,T=x.slice(E,E+A);y.setImage(T)}else p.uri!==void 0&&(y.setImage(t.resources[p.uri]),p.uri.indexOf("__")!==0&&y.setURI(p.uri));if(p.mimeType!==void 0)y.setMimeType(p.mimeType);else if(p.uri){let v=Bs.extension(p.uri);y.setMimeType(mt.extensionToMimeType(v))}return y}),a.getRoot().listExtensionsUsed().filter(p=>p.prereadTypes.includes("Material")).forEach(p=>p.preread(n,"Material")),n.materials=(r.materials||[]).map(p=>{let y=a.createMaterial(p.name);p.extras&&y.setExtras(p.extras),p.alphaMode!==void 0&&y.setAlphaMode(p.alphaMode),p.alphaCutoff!==void 0&&y.setAlphaCutoff(p.alphaCutoff),p.doubleSided!==void 0&&y.setDoubleSided(p.doubleSided);let v=p.pbrMetallicRoughness||{};if(v.baseColorFactor!==void 0&&y.setBaseColorFactor(v.baseColorFactor),p.emissiveFactor!==void 0&&y.setEmissiveFactor(p.emissiveFactor),v.metallicFactor!==void 0&&y.setMetallicFactor(v.metallicFactor),v.roughnessFactor!==void 0&&y.setRoughnessFactor(v.roughnessFactor),v.baseColorTexture!==void 0){let w=v.baseColorTexture,x=n.textures[m[w.index].source];y.setBaseColorTexture(x),n.setTextureInfo(y.getBaseColorTextureInfo(),w)}if(p.emissiveTexture!==void 0){let w=p.emissiveTexture,x=n.textures[m[w.index].source];y.setEmissiveTexture(x),n.setTextureInfo(y.getEmissiveTextureInfo(),w)}if(p.normalTexture!==void 0){let w=p.normalTexture,x=n.textures[m[w.index].source];y.setNormalTexture(x),n.setTextureInfo(y.getNormalTextureInfo(),w),p.normalTexture.scale!==void 0&&y.setNormalScale(p.normalTexture.scale)}if(p.occlusionTexture!==void 0){let w=p.occlusionTexture,x=n.textures[m[w.index].source];y.setOcclusionTexture(x),n.setTextureInfo(y.getOcclusionTextureInfo(),w),p.occlusionTexture.strength!==void 0&&y.setOcclusionStrength(p.occlusionTexture.strength)}if(v.metallicRoughnessTexture!==void 0){let w=v.metallicRoughnessTexture,x=n.textures[m[w.index].source];y.setMetallicRoughnessTexture(x),n.setTextureInfo(y.getMetallicRoughnessTextureInfo(),w)}return y}),a.getRoot().listExtensionsUsed().filter(p=>p.prereadTypes.includes("Mesh")).forEach(p=>p.preread(n,"Mesh"));let h=r.meshes||[];a.getRoot().listExtensionsUsed().filter(p=>p.prereadTypes.includes("Primitive")).forEach(p=>p.preread(n,"Primitive")),n.meshes=h.map(p=>{let y=a.createMesh(p.name);return p.extras&&y.setExtras(p.extras),p.weights!==void 0&&y.setWeights(p.weights),(p.primitives||[]).forEach(v=>{let w=a.createPrimitive();v.extras&&w.setExtras(v.extras),v.material!==void 0&&w.setMaterial(n.materials[v.material]),v.mode!==void 0&&w.setMode(v.mode);for(let[E,A]of Object.entries(v.attributes||{}))w.setAttribute(E,n.accessors[A]);v.indices!==void 0&&w.setIndices(n.accessors[v.indices]);let x=p.extras&&p.extras.targetNames||[];(v.targets||[]).forEach((E,A)=>{let T=x[A]||A.toString(),R=a.createPrimitiveTarget(T);for(let[I,N]of Object.entries(E))R.setAttribute(I,n.accessors[N]);w.addTarget(R)}),y.addPrimitive(w)}),y}),n.cameras=(r.cameras||[]).map(p=>{let y=a.createCamera(p.name).setType(p.type);if(p.extras&&y.setExtras(p.extras),p.type===Da.Type.PERSPECTIVE){let v=p.perspective;y.setYFov(v.yfov),y.setZNear(v.znear),v.zfar!==void 0&&y.setZFar(v.zfar),v.aspectRatio!==void 0&&y.setAspectRatio(v.aspectRatio)}else{let v=p.orthographic;y.setZNear(v.znear).setZFar(v.zfar).setXMag(v.xmag).setYMag(v.ymag)}return y});let u=r.nodes||[];a.getRoot().listExtensionsUsed().filter(p=>p.prereadTypes.includes("Node")).forEach(p=>p.preread(n,"Node")),n.nodes=u.map(p=>{let y=a.createNode(p.name);if(p.extras&&y.setExtras(p.extras),p.translation!==void 0&&y.setTranslation(p.translation),p.rotation!==void 0&&y.setRotation(p.rotation),p.scale!==void 0&&y.setScale(p.scale),p.matrix!==void 0){let v=[0,0,0],w=[0,0,0,1],x=[1,1,1];Te.decompose(p.matrix,v,w,x),y.setTranslation(v),y.setRotation(w),y.setScale(x)}return p.weights!==void 0&&y.setWeights(p.weights),y}),n.skins=(r.skins||[]).map(p=>{let y=a.createSkin(p.name);p.extras&&y.setExtras(p.extras),p.inverseBindMatrices!==void 0&&y.setInverseBindMatrices(n.accessors[p.inverseBindMatrices]),p.skeleton!==void 0&&y.setSkeleton(n.nodes[p.skeleton]);for(let v of p.joints)y.addJoint(n.nodes[v]);return y}),u.map((p,y)=>{let v=n.nodes[y];(p.children||[]).forEach(w=>v.addChild(n.nodes[w])),p.mesh!==void 0&&v.setMesh(n.meshes[p.mesh]),p.camera!==void 0&&v.setCamera(n.cameras[p.camera]),p.skin!==void 0&&v.setSkin(n.skins[p.skin])}),n.animations=(r.animations||[]).map(p=>{let y=a.createAnimation(p.name);p.extras&&y.setExtras(p.extras);let v=(p.samplers||[]).map(w=>{let x=a.createAnimationSampler().setInput(n.accessors[w.input]).setOutput(n.accessors[w.output]).setInterpolation(w.interpolation||ja.Interpolation.LINEAR);return w.extras&&x.setExtras(w.extras),y.addSampler(x),x});return(p.channels||[]).forEach(w=>{let x=a.createAnimationChannel().setSampler(v[w.sampler]).setTargetPath(w.target.path);w.target.node!==void 0&&x.setTargetNode(n.nodes[w.target.node]),w.extras&&x.setExtras(w.extras),y.addChannel(x)}),y});let g=r.scenes||[];return a.getRoot().listExtensionsUsed().filter(p=>p.prereadTypes.includes("Scene")).forEach(p=>p.preread(n,"Scene")),n.scenes=g.map(p=>{let y=a.createScene(p.name);return p.extras&&y.setExtras(p.extras),(p.nodes||[]).map(v=>n.nodes[v]).forEach(v=>y.addChild(v)),y}),r.scene!==void 0&&a.getRoot().setDefaultScene(n.scenes[r.scene]),a.getRoot().listExtensionsUsed().forEach(p=>p.read(n)),f.forEach((p,y)=>{let v=n.accessors[y],w=!!p.sparse,x=!p.bufferView&&!v.getArray();(w||x)&&v.setSparse(!0).setArray(xy(p,n))}),a}static validate(t,e){let s=t.json;if(s.asset.version!=="2.0")throw new Error(`Unsupported glTF version, "${s.asset.version}".`);if(s.extensionsRequired){for(let r of s.extensionsRequired)if(!e.extensions.find(a=>a.EXTENSION_NAME===r))throw new Error(`Missing required extension, "${r}".`)}if(s.extensionsUsed)for(let r of s.extensionsUsed)e.extensions.find(a=>a.EXTENSION_NAME===r)||e.logger.warn(`Missing optional extension, "${r}".`)}};function wy(t,e){let s=e.jsonDoc,r=e.bufferViews[t.bufferView],a=s.json.bufferViews[t.bufferView],n=Fa[t.componentType],i=Z.getElementSize(t.type),o=n.BYTES_PER_ELEMENT,c=t.byteOffset||0,l=new n(t.count*i),d=new DataView(r.buffer,r.byteOffset,r.byteLength),f=a.byteStride;for(let b=0;b<t.count;b++)for(let m=0;m<i;m++){let h=c+b*f+m*o,u;switch(t.componentType){case Z.ComponentType.FLOAT:u=d.getFloat32(h,!0);break;case Z.ComponentType.UNSIGNED_INT:u=d.getUint32(h,!0);break;case Z.ComponentType.UNSIGNED_SHORT:u=d.getUint16(h,!0);break;case Z.ComponentType.UNSIGNED_BYTE:u=d.getUint8(h);break;case Z.ComponentType.SHORT:u=d.getInt16(h,!0);break;case Z.ComponentType.BYTE:u=d.getInt8(h);break;case Z.ComponentType.FLOAT16:u=d.getFloat16(h,!0);break;case Z.ComponentType.FLOAT64:u=d.getFloat64(h,!0);break;default:throw new Error(`Unexpected componentType "${t.componentType}".`)}l[b*i+m]=u}return l}function Ba(t,e){let s=e.jsonDoc,r=e.bufferViews[t.bufferView],a=s.json.bufferViews[t.bufferView],n=Fa[t.componentType],i=Z.getElementSize(t.type),o=n.BYTES_PER_ELEMENT,c=i*o;if(a.byteStride!==void 0&&a.byteStride!==c)return wy(t,e);let l=r.byteOffset+(t.byteOffset||0),d=t.count*i*o;return new n(r.buffer.slice(l,l+d))}function xy(t,e){let s=Fa[t.componentType],r=Z.getElementSize(t.type),a;t.bufferView!==void 0?a=Ba(t,e):a=new s(t.count*r);let n=t.sparse;if(!n)return a;let i=n.count,o={...t,...n.indices,count:i,type:"SCALAR"},c={...t,...n.values,count:i},l=Ba(o,e),d=Ba(c,e);for(let f=0;f<o.count;f++)for(let b=0;b<r;b++)a[l[f]*r+b]=d[f*r+b];return a}var Cd=(function(t){return t[t.ARRAY_BUFFER=34962]="ARRAY_BUFFER",t[t.ELEMENT_ARRAY_BUFFER=34963]="ELEMENT_ARRAY_BUFFER",t})(Cd||{}),Ut=class{_doc;jsonDoc;options;static BufferViewTarget=Cd;static BufferViewUsage=Hm;static USAGE_TO_TARGET={ARRAY_BUFFER:34962,ELEMENT_ARRAY_BUFFER:34963};accessorIndexMap=new Map;animationIndexMap=new Map;bufferIndexMap=new Map;cameraIndexMap=new Map;skinIndexMap=new Map;materialIndexMap=new Map;meshIndexMap=new Map;nodeIndexMap=new Map;imageIndexMap=new Map;textureDefIndexMap=new Map;textureInfoDefMap=new Map;samplerDefIndexMap=new Map;sceneIndexMap=new Map;imageBufferViews=[];otherBufferViews=new Map;otherBufferViewsIndexMap=new Map;extensionData={};bufferURIGenerator;imageURIGenerator;logger;_accessorUsageMap=new Map;accessorUsageGroupedByParent=new Set(["ARRAY_BUFFER"]);accessorParents=new Map;constructor(t,e,s){this._doc=t,this.jsonDoc=e,this.options=s;let r=t.getRoot(),a=r.listBuffers().length,n=r.listTextures().length;this.bufferURIGenerator=new fd(a>1,()=>s.basename||"buffer"),this.imageURIGenerator=new fd(n>1,i=>My(t,i)||s.basename||"texture"),this.logger=t.getLogger()}createTextureInfoDef(t,e){let s={magFilter:e.getMagFilter()||void 0,minFilter:e.getMinFilter()||void 0,wrapS:e.getWrapS(),wrapT:e.getWrapT()},r=JSON.stringify(s);this.samplerDefIndexMap.has(r)||(this.samplerDefIndexMap.set(r,this.jsonDoc.json.samplers.length),this.jsonDoc.json.samplers.push(s));let a={source:this.imageIndexMap.get(t),sampler:this.samplerDefIndexMap.get(r)},n=JSON.stringify(a);this.textureDefIndexMap.has(n)||(this.textureDefIndexMap.set(n,this.jsonDoc.json.textures.length),this.jsonDoc.json.textures.push(a));let i={index:this.textureDefIndexMap.get(n)};return e.getTexCoord()!==0&&(i.texCoord=e.getTexCoord()),Object.keys(e.getExtras()).length>0&&(i.extras=e.getExtras()),this.textureInfoDefMap.set(e,i),i}createPropertyDef(t){let e={};return t.getName()&&(e.name=t.getName()),Object.keys(t.getExtras()).length>0&&(e.extras=t.getExtras()),e}createAccessorDef(t){let e=this.createPropertyDef(t);return e.type=t.getType(),e.componentType=t.getComponentType(),e.count=t.getCount(),this._doc.getGraph().listParentEdges(t).some(s=>s.getName()==="attributes"&&s.getAttributes().key==="POSITION"||s.getName()==="input")&&(e.max=t.getMax([]).map(Math.fround),e.min=t.getMin([]).map(Math.fround)),t.getNormalized()&&(e.normalized=t.getNormalized()),e}createImageData(t,e,s){if(this.options.format==="GLB")this.imageBufferViews.push(e),t.bufferView=this.jsonDoc.json.bufferViews.length,this.jsonDoc.json.bufferViews.push({buffer:0,byteOffset:-1,byteLength:e.byteLength});else{let r=mt.mimeTypeToExtension(s.getMimeType());t.uri=this.imageURIGenerator.createURI(s,r),this.assignResourceURI(t.uri,e,!1)}}assignResourceURI(t,e,s){let r=this.jsonDoc.resources;if(!(t in r)){r[t]=e;return}if(e===r[t]){this.logger.warn(`Duplicate resource URI, "${t}".`);return}let a=`Resource URI "${t}" already assigned to different data.`;if(!s){this.logger.warn(a);return}throw new Error(a)}getAccessorUsage(t){let e=this._accessorUsageMap.get(t);if(e)return e;if(t.getSparse())return"SPARSE";for(let s of this._doc.getGraph().listParentEdges(t)){let{usage:r}=s.getAttributes();if(r)return r;s.getParent().propertyType!=="Root"&&this.logger.warn(`Missing attribute ".usage" on edge, "${s.getName()}".`)}return"OTHER"}addAccessorToUsageGroup(t,e){let s=this._accessorUsageMap.get(t);if(s&&s!==e)throw new Error(`Accessor with usage "${s}" cannot be reused as "${e}".`);return this._accessorUsageMap.set(t,e),this}},fd=class{multiple;basename;counter={};constructor(t,e){this.multiple=t,this.basename=e}createURI(t,e){if(t.getURI())return t.getURI();if(this.multiple){let s=this.basename(t);return this.counter[s]=this.counter[s]||1,`${s}_${this.counter[s]++}.${e}`}else return`${this.basename(t)}.${e}`}};function My(t,e){let s=t.getGraph().listParentEdges(e).find(r=>r.getParent()!==t.getRoot());return s?s.getName().replace(/texture$/i,""):""}var{BufferViewUsage:Ca}=Ut,{UNSIGNED_INT:ky,UNSIGNED_SHORT:Sy,UNSIGNED_BYTE:Ey}=Z.ComponentType,Ay=new Set(["Accessor","Buffer","Material","Mesh"]),Ty=class{static write(t,e){let s=t.getGraph(),r=t.getRoot(),a={asset:{generator:`glTF-Transform ${pd}`,...r.getAsset()},extras:{...r.getExtras()}},n={json:a,resources:{}},i=new Ut(t,n,e),o=e.logger||La.DEFAULT_INSTANCE,c=new Set(e.extensions.map(u=>u.EXTENSION_NAME)),l=t.getRoot().listExtensionsUsed().filter(u=>c.has(u.extensionName)).sort((u,g)=>u.extensionName>g.extensionName?1:-1),d=t.getRoot().listExtensionsRequired().filter(u=>c.has(u.extensionName)).sort((u,g)=>u.extensionName>g.extensionName?1:-1);l.length<t.getRoot().listExtensionsUsed().length&&o.warn("Some extensions were not registered for I/O, and will not be written.");for(let u of l){let g=u.prewriteTypes.filter(p=>!Ay.has(p));g.length&&o.warn(`Prewrite hooks for some types (${g.join()}), requested by extension ${u.extensionName}, are unsupported. Please file an issue or a PR.`);for(let p of u.writeDependencies)u.install(p,e.dependencies[p])}function f(u,g,p,y){let v=[],w=0;for(let E of u){let A=i.createAccessorDef(E);A.bufferView=a.bufferViews.length;let T=E.getArray(),R=ae.pad(ae.toView(T));A.byteOffset=w,w+=R.byteLength,v.push(R),i.accessorIndexMap.set(E,a.accessors.length),a.accessors.push(A)}let x={buffer:g,byteOffset:p,byteLength:ae.concat(v).byteLength};return y&&(x.target=y),a.bufferViews.push(x),{buffers:v,byteLength:w}}function b(u,g,p){let y=u[0].getCount(),v=0;for(let T of u){let R=i.createAccessorDef(T);R.bufferView=a.bufferViews.length,R.byteOffset=v;let I=T.getElementSize(),N=T.getComponentSize();v+=ae.padNumber(I*N),i.accessorIndexMap.set(T,a.accessors.length),a.accessors.push(R)}let w=y*v,x=new ArrayBuffer(w),E=new DataView(x);for(let T=0;T<y;T++){let R=0;for(let I of u){let N=I.getElementSize(),C=I.getComponentSize(),_=I.getComponentType(),P=I.getArray();for(let O=0;O<N;O++){let F=T*v+R+O*C,G=P[T*N+O];switch(_){case Z.ComponentType.FLOAT:E.setFloat32(F,G,!0);break;case Z.ComponentType.BYTE:E.setInt8(F,G);break;case Z.ComponentType.SHORT:E.setInt16(F,G,!0);break;case Z.ComponentType.UNSIGNED_BYTE:E.setUint8(F,G);break;case Z.ComponentType.UNSIGNED_SHORT:E.setUint16(F,G,!0);break;case Z.ComponentType.UNSIGNED_INT:E.setUint32(F,G,!0);break;case Z.ComponentType.FLOAT16:E.setFloat16(F,G,!0);break;case Z.ComponentType.FLOAT64:E.setFloat64(F,G,!0);break;default:throw new Error("Unexpected component type: "+_)}}R+=ae.padNumber(N*C)}}let A={buffer:g,byteOffset:p,byteLength:w,byteStride:v,target:Ut.BufferViewTarget.ARRAY_BUFFER};return a.bufferViews.push(A),{byteLength:w,buffers:[new Uint8Array(x)]}}function m(u,g,p){let y=[],v=0,w=new Map,x=-1/0,E=!1;for(let _ of u){let P=i.createAccessorDef(_);a.accessors.push(P),i.accessorIndexMap.set(_,a.accessors.length-1);let O=[],F=[],G=[],W=new Array(_.getElementSize()).fill(0);for(let ee=0,$=_.getCount();ee<$;ee++)if(_.getElement(ee,G),!Te.eq(G,W,0)){x=Math.max(ee,x),O.push(ee);for(let V=0;V<G.length;V++)F.push(G[V])}let X=O.length,J={accessorDef:P,count:X};if(w.set(_,J),X===0)continue;X>_.getCount()/2&&(E=!0);let se=Fa[_.getComponentType()];J.indices=O,J.values=new se(F)}if(!Number.isFinite(x))return{buffers:y,byteLength:v};E&&o.warn("Some sparse accessors have >50% non-zero elements, which may increase file size.");let A=x<255?Uint8Array:x<65535?Uint16Array:Uint32Array,T=x<255?Ey:x<65535?Sy:ky,R={buffer:g,byteOffset:p+v,byteLength:0};for(let _ of u){let P=w.get(_);if(P.count===0)continue;P.indicesByteOffset=R.byteLength;let O=ae.pad(ae.toView(new A(P.indices)));y.push(O),v+=O.byteLength,R.byteLength+=O.byteLength}a.bufferViews.push(R);let I=a.bufferViews.length-1,N={buffer:g,byteOffset:p+v,byteLength:0};for(let _ of u){let P=w.get(_);if(P.count===0)continue;P.valuesByteOffset=N.byteLength;let O=ae.pad(ae.toView(P.values));y.push(O),v+=O.byteLength,N.byteLength+=O.byteLength}a.bufferViews.push(N);let C=a.bufferViews.length-1;for(let _ of u){let P=w.get(_);P.count!==0&&(P.accessorDef.sparse={count:P.count,indices:{bufferView:I,byteOffset:P.indicesByteOffset,componentType:T},values:{bufferView:C,byteOffset:P.valuesByteOffset}})}return{buffers:y,byteLength:v}}if(a.accessors=[],a.bufferViews=[],a.samplers=[],a.textures=[],a.images=r.listTextures().map((u,g)=>{let p=i.createPropertyDef(u);u.getMimeType()&&(p.mimeType=u.getMimeType());let y=u.getImage();return y&&i.createImageData(p,y,u),i.imageIndexMap.set(u,g),p}),l.filter(u=>u.prewriteTypes.includes("Accessor")).forEach(u=>u.prewrite(i,"Accessor")),r.listAccessors().forEach(u=>{let g=i.accessorUsageGroupedByParent,p=i.accessorParents;if(i.accessorIndexMap.has(u))return;let y=i.getAccessorUsage(u);if(i.addAccessorToUsageGroup(u,y),g.has(y)){let v=s.listParents(u).find(w=>w.propertyType!=="Root");p.set(u,v)}}),l.filter(u=>u.prewriteTypes.includes("Buffer")).forEach(u=>u.prewrite(i,"Buffer")),(r.listAccessors().length>0||i.otherBufferViews.size>0||r.listTextures().length>0&&e.format==="GLB")&&r.listBuffers().length===0)throw new Error("Buffer required for Document resources, but none was found.");a.buffers=[],r.listBuffers().forEach((u,g)=>{let p=i.createPropertyDef(u),y=i.accessorUsageGroupedByParent,v=u.listParents().filter(I=>I instanceof Z),w=new Set(v.map(I=>i.accessorParents.get(I))),x=new Map(Array.from(w).map((I,N)=>[I,N])),E={};for(let I of v){if(i.accessorIndexMap.has(I))continue;let N=i.getAccessorUsage(I),C=N;if(y.has(N)){let _=i.accessorParents.get(I);C+=`:${x.get(_)}`}E[C]||={usage:N,accessors:[]},E[C].accessors.push(I)}let A=[],T=a.buffers.length,R=0;for(let{usage:I,accessors:N}of Object.values(E))if(I===Ca.ARRAY_BUFFER&&e.vertexLayout==="interleaved"){let C=b(N,T,R);R+=C.byteLength;for(let _ of C.buffers)A.push(_)}else if(I===Ca.ARRAY_BUFFER)for(let C of N){let _=b([C],T,R);R+=_.byteLength;for(let P of _.buffers)A.push(P)}else if(I===Ca.SPARSE){let C=m(N,T,R);R+=C.byteLength;for(let _ of C.buffers)A.push(_)}else if(I===Ca.ELEMENT_ARRAY_BUFFER){let C=Ut.BufferViewTarget.ELEMENT_ARRAY_BUFFER,_=f(N,T,R,C);R+=_.byteLength;for(let P of _.buffers)A.push(P)}else{let C=f(N,T,R);R+=C.byteLength;for(let _ of C.buffers)A.push(_)}if(i.imageBufferViews.length&&g===0){for(let I=0;I<i.imageBufferViews.length;I++)if(a.bufferViews[a.images[I].bufferView].byteOffset=R,R+=i.imageBufferViews[I].byteLength,A.push(i.imageBufferViews[I]),R%8){let N=8-R%8;R+=N,A.push(new Uint8Array(N))}}if(i.otherBufferViews.has(u))for(let I of i.otherBufferViews.get(u))a.bufferViews.push({buffer:T,byteOffset:R,byteLength:I.byteLength}),i.otherBufferViewsIndexMap.set(I,a.bufferViews.length-1),R+=I.byteLength,A.push(I);if(R){let I;e.format==="GLB"?I=zt:(I=i.bufferURIGenerator.createURI(u,"bin"),p.uri=I),p.byteLength=R,i.assignResourceURI(I,ae.concat(A),!0)}a.buffers.push(p),i.bufferIndexMap.set(u,g)}),r.listAccessors().find(u=>!u.getBuffer())&&o.warn("Skipped writing one or more Accessors: no Buffer assigned."),l.filter(u=>u.prewriteTypes.includes("Material")).forEach(u=>u.prewrite(i,"Material")),a.materials=r.listMaterials().map((u,g)=>{let p=i.createPropertyDef(u);if(u.getAlphaMode()!==Pa.AlphaMode.OPAQUE&&(p.alphaMode=u.getAlphaMode()),u.getAlphaMode()===Pa.AlphaMode.MASK&&(p.alphaCutoff=u.getAlphaCutoff()),u.getDoubleSided()&&(p.doubleSided=!0),p.pbrMetallicRoughness={},Te.eq(u.getBaseColorFactor(),[1,1,1,1])||(p.pbrMetallicRoughness.baseColorFactor=u.getBaseColorFactor()),Te.eq(u.getEmissiveFactor(),[0,0,0])||(p.emissiveFactor=u.getEmissiveFactor()),u.getRoughnessFactor()!==1&&(p.pbrMetallicRoughness.roughnessFactor=u.getRoughnessFactor()),u.getMetallicFactor()!==1&&(p.pbrMetallicRoughness.metallicFactor=u.getMetallicFactor()),u.getBaseColorTexture()){let y=u.getBaseColorTexture(),v=u.getBaseColorTextureInfo();p.pbrMetallicRoughness.baseColorTexture=i.createTextureInfoDef(y,v)}if(u.getEmissiveTexture()){let y=u.getEmissiveTexture(),v=u.getEmissiveTextureInfo();p.emissiveTexture=i.createTextureInfoDef(y,v)}if(u.getNormalTexture()){let y=u.getNormalTexture(),v=u.getNormalTextureInfo(),w=i.createTextureInfoDef(y,v);u.getNormalScale()!==1&&(w.scale=u.getNormalScale()),p.normalTexture=w}if(u.getOcclusionTexture()){let y=u.getOcclusionTexture(),v=u.getOcclusionTextureInfo(),w=i.createTextureInfoDef(y,v);u.getOcclusionStrength()!==1&&(w.strength=u.getOcclusionStrength()),p.occlusionTexture=w}if(u.getMetallicRoughnessTexture()){let y=u.getMetallicRoughnessTexture(),v=u.getMetallicRoughnessTextureInfo();p.pbrMetallicRoughness.metallicRoughnessTexture=i.createTextureInfoDef(y,v)}return i.materialIndexMap.set(u,g),p}),l.filter(u=>u.prewriteTypes.includes("Mesh")).forEach(u=>u.prewrite(i,"Mesh")),a.meshes=r.listMeshes().map((u,g)=>{let p=i.createPropertyDef(u),y=null;return p.primitives=u.listPrimitives().map(v=>{let w={attributes:{}};w.mode=v.getMode();let x=v.getMaterial();x&&(w.material=i.materialIndexMap.get(x)),Object.keys(v.getExtras()).length&&(w.extras=v.getExtras());let E=v.getIndices();E&&(w.indices=i.accessorIndexMap.get(E));for(let A of v.listSemantics())w.attributes[A]=i.accessorIndexMap.get(v.getAttribute(A));for(let A of v.listTargets()){let T={};for(let R of A.listSemantics())T[R]=i.accessorIndexMap.get(A.getAttribute(R));w.targets=w.targets||[],w.targets.push(T)}return v.listTargets().length&&!y&&(y=v.listTargets().map(A=>A.getName())),w}),u.getWeights().length&&(p.weights=u.getWeights()),y&&(p.extras=p.extras||{},p.extras.targetNames=y),i.meshIndexMap.set(u,g),p}),a.cameras=r.listCameras().map((u,g)=>{let p=i.createPropertyDef(u);if(p.type=u.getType(),p.type===Da.Type.PERSPECTIVE){p.perspective={znear:u.getZNear(),zfar:u.getZFar(),yfov:u.getYFov()};let y=u.getAspectRatio();y!==null&&(p.perspective.aspectRatio=y)}else p.orthographic={znear:u.getZNear(),zfar:u.getZFar(),xmag:u.getXMag(),ymag:u.getYMag()};return i.cameraIndexMap.set(u,g),p}),a.nodes=r.listNodes().map((u,g)=>{let p=i.createPropertyDef(u);return Te.eq(u.getTranslation(),[0,0,0])||(p.translation=u.getTranslation()),Te.eq(u.getRotation(),[0,0,0,1])||(p.rotation=u.getRotation()),Te.eq(u.getScale(),[1,1,1])||(p.scale=u.getScale()),u.getWeights().length&&(p.weights=u.getWeights()),i.nodeIndexMap.set(u,g),p}),a.skins=r.listSkins().map((u,g)=>{let p=i.createPropertyDef(u),y=u.getInverseBindMatrices();y&&(p.inverseBindMatrices=i.accessorIndexMap.get(y));let v=u.getSkeleton();return v&&(p.skeleton=i.nodeIndexMap.get(v)),p.joints=u.listJoints().map(w=>i.nodeIndexMap.get(w)),i.skinIndexMap.set(u,g),p}),r.listNodes().forEach((u,g)=>{let p=a.nodes[g],y=u.getMesh();y&&(p.mesh=i.meshIndexMap.get(y));let v=u.getCamera();v&&(p.camera=i.cameraIndexMap.get(v));let w=u.getSkin();w&&(p.skin=i.skinIndexMap.get(w)),u.listChildren().length>0&&(p.children=u.listChildren().map(x=>i.nodeIndexMap.get(x)))}),a.animations=r.listAnimations().map((u,g)=>{let p=i.createPropertyDef(u),y=new Map;return p.samplers=u.listSamplers().map((v,w)=>{let x=i.createPropertyDef(v);return x.input=i.accessorIndexMap.get(v.getInput()),x.output=i.accessorIndexMap.get(v.getOutput()),x.interpolation=v.getInterpolation(),y.set(v,w),x}),p.channels=u.listChannels().map(v=>{let w=i.createPropertyDef(v);return w.sampler=y.get(v.getSampler()),w.target={node:i.nodeIndexMap.get(v.getTargetNode()),path:v.getTargetPath()},w}),i.animationIndexMap.set(u,g),p}),a.scenes=r.listScenes().map((u,g)=>{let p=i.createPropertyDef(u);return p.nodes=u.listChildren().map(y=>i.nodeIndexMap.get(y)),i.sceneIndexMap.set(u,g),p});let h=r.getDefaultScene();return h&&(a.scene=r.listScenes().indexOf(h)),a.extensionsUsed=l.map(u=>u.extensionName),a.extensionsRequired=d.map(u=>u.extensionName),l.forEach(u=>u.write(i)),Iy(a),n}};function Iy(t){let e=[];for(let s in t){let r=t[s];(Array.isArray(r)&&r.length===0||r===null||r===""||r&&typeof r=="object"&&Object.keys(r).length===0)&&e.push(s)}for(let s of e)delete t[s]}var _y=class{_logger=La.DEFAULT_INSTANCE;_extensions=new Set;_dependencies={};_vertexLayout="interleaved";_strictResources=!0;lastReadBytes=0;lastWriteBytes=0;setLogger(t){return this._logger=t,this}registerExtensions(t){for(let e of t)this._extensions.add(e),e.register();return this}registerDependencies(t){return Object.assign(this._dependencies,t),this}setVertexLayout(t){return this._vertexLayout=t,this}setStrictResources(t){return this._strictResources=t,this}async read(t){return await this.readJSON(await this.readAsJSON(t))}async readAsJSON(t){let e=await this.readURI(t,"view");this.lastReadBytes=e.byteLength;let s=hd(e)?this._binaryToJSON(e):{json:JSON.parse(ae.decodeText(e)),resources:{}};return await this._readResourcesExternal(s,this.dirname(t)),this._readResourcesInternal(s),s}async readJSON(t){return t=this._copyJSON(t),this._readResourcesInternal(t),vy.read(t,{extensions:Array.from(this._extensions),dependencies:this._dependencies,logger:this._logger})}async binaryToJSON(t){let e=this._binaryToJSON(ae.assertView(t));this._readResourcesInternal(e);let s=e.json;if(s.buffers&&s.buffers.some(r=>Ry(e,r)))throw new Error("Cannot resolve external buffers with binaryToJSON().");if(s.images&&s.images.some(r=>Ny(e,r)))throw new Error("Cannot resolve external images with binaryToJSON().");return e}async readBinary(t){return this.readJSON(await this.binaryToJSON(ae.assertView(t)))}async writeJSON(t,e={}){if(e.format==="GLB"&&t.getRoot().listBuffers().length>1)throw new Error("GLB must have 0\u20131 buffers.");return Ty.write(t,{format:e.format||"GLTF",basename:e.basename||"",logger:this._logger,vertexLayout:this._vertexLayout,dependencies:{...this._dependencies},extensions:Array.from(this._extensions)})}async writeBinary(t){let{json:e,resources:s}=await this.writeJSON(t,{format:"GLB"}),r=new Uint32Array([1179937895,2,12]),a=JSON.stringify(e),n=ae.pad(ae.encodeText(a),32),i=ae.toView(new Uint32Array([n.byteLength,1313821514])),o=ae.concat([i,n]);r[r.length-1]+=o.byteLength;let c=Object.values(s)[0];if(!c||!c.byteLength)return ae.concat([ae.toView(r),o]);let l=ae.pad(c,0),d=ae.toView(new Uint32Array([l.byteLength,5130562])),f=ae.concat([d,l]);return r[r.length-1]+=f.byteLength,ae.concat([ae.toView(r),o,f])}async _readResourcesExternal(t,e){let s=t.json.images||[],r=t.json.buffers||[],a=[...s,...r].map(async n=>{let i=n.uri;if(!i||i.match(/data:/))return Promise.resolve();try{t.resources[i]=await this.readURI(this.resolve(e,i),"view"),this.lastReadBytes+=t.resources[i].byteLength}catch(o){if(!this._strictResources&&s.includes(n))this._logger.warn(`Failed to load image URI, "${i}". ${o}`),t.resources[i]=null;else throw o}});await Promise.all(a)}_readResourcesInternal(t){function e(s){if(s.uri){if(s.uri in t.resources){ae.assertView(t.resources[s.uri]);return}if(s.uri.match(/data:/)){let r=`__${uy()}.${Bs.extension(s.uri)}`;t.resources[r]=ae.createBufferFromDataURI(s.uri),s.uri=r}}}(t.json.images||[]).forEach(s=>{if(s.bufferView===void 0&&s.uri===void 0)throw new Error("Missing resource URI or buffer view.");e(s)}),(t.json.buffers||[]).forEach(e)}_copyJSON(t){let{images:e,buffers:s}=t.json;return t={json:{...t.json},resources:{...t.resources}},e&&(t.json.images=e.map(r=>({...r}))),s&&(t.json.buffers=s.map(r=>({...r}))),t}_binaryToJSON(t){if(!hd(t))throw new Error("Invalid glTF 2.0 binary.");let e=new Uint32Array(t.buffer,t.byteOffset+12,2);if(e[1]!==1313821514)throw new Error("Missing required GLB JSON chunk.");let s=20,r=e[0],a=ae.decodeText(ae.toView(t,s,r)),n=JSON.parse(a),i=s+r;if(t.byteLength<=i)return{json:n,resources:{}};let o=new Uint32Array(t.buffer,t.byteOffset+i,2);if(o[1]!==5130562)return{json:n,resources:{}};let c=o[0],l=ae.toView(t,i+8,c);return{json:n,resources:{[zt]:l}}}};function Ry(t,e){return e.uri!==void 0&&!(e.uri in t.resources)}function Ny(t,e){return e.uri!==void 0&&!(e.uri in t.resources)&&e.bufferView===void 0}function hd(t){if(t.byteLength<3*Uint32Array.BYTES_PER_ELEMENT)return!1;let e=new Uint32Array(t.buffer,t.byteOffset,3);return e[0]===1179937895&&e[1]===2}var Bd=class extends _y{_fetchConfig;constructor(t=qi.DEFAULT_INIT){super(),this._fetchConfig=t}async readURI(t,e){let s=await fetch(t,this._fetchConfig);switch(e){case"view":return new Uint8Array(await s.arrayBuffer());case"text":return s.text()}}resolve(t,e){return qi.resolve(t,e)}dirname(t){return qi.dirname(t)}};function Cy(){return{vkFormat:0,typeSize:1,pixelWidth:0,pixelHeight:0,pixelDepth:0,layerCount:0,faceCount:1,levelCount:0,supercompressionScheme:0,levels:[],dataFormatDescriptor:[{vendorId:0,descriptorType:0,versionNumber:2,colorModel:0,colorPrimaries:1,transferFunction:2,flags:0,texelBlockDimension:[0,0,0,0],bytesPlane:[0,0,0,0,0,0,0,0],samples:[]}],keyValue:{},globalData:null}}var ys=class{constructor(e,s,r,a){this._dataView=void 0,this._littleEndian=void 0,this._offset=void 0,this._dataView=new DataView(e.buffer,e.byteOffset+s,r),this._littleEndian=a,this._offset=0}_nextUint8(){let e=this._dataView.getUint8(this._offset);return this._offset+=1,e}_nextUint16(){let e=this._dataView.getUint16(this._offset,this._littleEndian);return this._offset+=2,e}_nextUint32(){let e=this._dataView.getUint32(this._offset,this._littleEndian);return this._offset+=4,e}_nextUint64(){let e=this._dataView.getUint32(this._offset,this._littleEndian),s=this._dataView.getUint32(this._offset+4,this._littleEndian),r=e+2**32*s;return this._offset+=8,r}_nextInt32(){let e=this._dataView.getInt32(this._offset,this._littleEndian);return this._offset+=4,e}_nextUint8Array(e){let s=new Uint8Array(this._dataView.buffer,this._dataView.byteOffset+this._offset,e);return this._offset+=e,s}_skip(e){return this._offset+=e,this}_scan(e,s=0){let r=this._offset,a=0;for(;this._dataView.getUint8(this._offset)!==s&&a<e;)a++,this._offset++;return a<e&&this._offset++,new Uint8Array(this._dataView.buffer,this._dataView.byteOffset+r,a)}};var Z2=new Uint8Array([0]),Ye=[171,75,84,88,32,50,48,187,13,10,26,10];function Od(t){return new TextDecoder().decode(t)}function Ua(t){let e=new Uint8Array(t.buffer,t.byteOffset,Ye.length);if(e[0]!==Ye[0]||e[1]!==Ye[1]||e[2]!==Ye[2]||e[3]!==Ye[3]||e[4]!==Ye[4]||e[5]!==Ye[5]||e[6]!==Ye[6]||e[7]!==Ye[7]||e[8]!==Ye[8]||e[9]!==Ye[9]||e[10]!==Ye[10]||e[11]!==Ye[11])throw new Error("Missing KTX 2.0 identifier.");let s=Cy(),r=17*Uint32Array.BYTES_PER_ELEMENT,a=new ys(t,Ye.length,r,!0);s.vkFormat=a._nextUint32(),s.typeSize=a._nextUint32(),s.pixelWidth=a._nextUint32(),s.pixelHeight=a._nextUint32(),s.pixelDepth=a._nextUint32(),s.layerCount=a._nextUint32(),s.faceCount=a._nextUint32(),s.levelCount=a._nextUint32(),s.supercompressionScheme=a._nextUint32();let n=a._nextUint32(),i=a._nextUint32(),o=a._nextUint32(),c=a._nextUint32(),l=a._nextUint64(),d=a._nextUint64(),f=Math.max(s.levelCount,1)*3*8,b=new ys(t,Ye.length+r,f,!0);for(let j=0,K=Math.max(s.levelCount,1);j<K;j++)s.levels.push({levelData:new Uint8Array(t.buffer,t.byteOffset+b._nextUint64(),b._nextUint64()),uncompressedByteLength:b._nextUint64()});let m=new ys(t,n,i,!0);m._skip(4);let h=m._nextUint16(),u=m._nextUint16(),g=m._nextUint16(),p=m._nextUint16(),y=m._nextUint8(),v=m._nextUint8(),w=m._nextUint8(),x=m._nextUint8(),E=[m._nextUint8(),m._nextUint8(),m._nextUint8(),m._nextUint8()],A=[m._nextUint8(),m._nextUint8(),m._nextUint8(),m._nextUint8(),m._nextUint8(),m._nextUint8(),m._nextUint8(),m._nextUint8()],R={vendorId:h,descriptorType:u,versionNumber:g,colorModel:y,colorPrimaries:v,transferFunction:w,flags:x,texelBlockDimension:E,bytesPlane:A,samples:[]},C=(p/4-6)/4;for(let j=0;j<C;j++){let K={bitOffset:m._nextUint16(),bitLength:m._nextUint8(),channelType:m._nextUint8(),samplePosition:[m._nextUint8(),m._nextUint8(),m._nextUint8(),m._nextUint8()],sampleLower:Number.NEGATIVE_INFINITY,sampleUpper:Number.POSITIVE_INFINITY};K.channelType&64?(K.sampleLower=m._nextInt32(),K.sampleUpper=m._nextInt32()):(K.sampleLower=m._nextUint32(),K.sampleUpper=m._nextUint32()),R.samples[j]=K}s.dataFormatDescriptor.length=0,s.dataFormatDescriptor.push(R);let _=new ys(t,o,c,!0);for(;_._offset<c;){let j=_._nextUint32(),K=_._scan(j),te=Od(K);if(s.keyValue[te]=_._nextUint8Array(j-K.byteLength-1),te.match(/^ktx/i)){let pe=Od(s.keyValue[te]);s.keyValue[te]=pe.substring(0,pe.lastIndexOf("\0"))}let le=j%4?4-j%4:0;_._skip(le)}if(d<=0)return s;let P=new ys(t,l,d,!0),O=P._nextUint16(),F=P._nextUint16(),G=P._nextUint32(),W=P._nextUint32(),X=P._nextUint32(),J=P._nextUint32(),se=[];for(let j=0,K=Math.max(s.levelCount,1);j<K;j++)se.push({imageFlags:P._nextUint32(),rgbSliceByteOffset:P._nextUint32(),rgbSliceByteLength:P._nextUint32(),alphaSliceByteOffset:P._nextUint32(),alphaSliceByteLength:P._nextUint32()});let ee=l+P._offset,$=ee+G,V=$+W,oe=V+X,Se=new Uint8Array(t.buffer,t.byteOffset+ee,G),Xe=new Uint8Array(t.buffer,t.byteOffset+$,W),Fe=new Uint8Array(t.buffer,t.byteOffset+V,X),B=new Uint8Array(t.buffer,t.byteOffset+oe,J);return s.globalData={endpointCount:O,selectorCount:F,imageDescs:se,endpointsData:Se,selectorsData:Xe,tablesData:Fe,extendedData:B},s}var Kt="EXT_mesh_gpu_instancing",It="EXT_mesh_features",Ze="EXT_meshopt_compression",re="EXT_structural_metadata",za="EXT_texture_webp",Ga="EXT_texture_avif",jy="KHR_accessor_float16",Dy="KHR_accessor_float64",_e="KHR_draco_mesh_compression",Tt="KHR_lights_punctual",Vt="KHR_materials_anisotropy",Ht="KHR_materials_clearcoat",qt="KHR_materials_diffuse_transmission",Wt="KHR_materials_dispersion",Xt="KHR_materials_emissive_strength",$t="KHR_materials_ior",Yt="KHR_materials_iridescence",Jt="KHR_materials_pbrSpecularGlossiness",Qt="KHR_materials_sheen",Zt="KHR_materials_specular",es="KHR_materials_transmission",Os="KHR_materials_unlit",ts="KHR_materials_volume",at="KHR_materials_variants",Pd="KHR_mesh_primitive_restart",Fd="KHR_mesh_quantization",ss="KHR_node_visibility",Ka="KHR_texture_basisu",rs="KHR_texture_transform",ft="KHR_xmp_json_ld",Uy=class extends ne{static EXTENSION_NAME=It;init(){this.extensionName=It,this.propertyType="FeatureID",this.parentTypes=["Features"]}getDefaults(){return Object.assign(super.getDefaults(),{nullFeatureId:null,label:"",attribute:null,texture:null,propertyTable:null})}getFeatureCount(){return this.get("featureCount")}setFeatureCount(t){return this.set("featureCount",t)}getNullFeatureID(){return this.get("nullFeatureId")}setNullFeatureID(t){return this.set("nullFeatureId",t)}getLabel(){return this.get("label")}setLabel(t){return this.set("label",t)}getAttribute(){return this.get("attribute")}setAttribute(t){return this.set("attribute",t)}getTexture(){return this.getRef("texture")}setTexture(t){return this.setRef("texture",t)}getPropertyTable(){return this.getRef("propertyTable")}setPropertyTable(t){return this.setRef("propertyTable",t)}},zy=class extends ne{static EXTENSION_NAME=It;init(){this.extensionName=It,this.propertyType="FeatureIDTexture",this.parentTypes=["FeatureID"]}getDefaults(){let t=new Ee(this.graph,"textureInfo");return t.setMinFilter(Ee.MagFilter.NEAREST),t.setMagFilter(Ee.MagFilter.NEAREST),Object.assign(super.getDefaults(),{channels:[0],texture:null,textureInfo:t})}getChannels(){return this.get("channels")}setChannels(t){return this.set("channels",t)}getTexture(){return this.getRef("texture")}setTexture(t){return this.setRef("texture",t)}getTextureInfo(){return this.getRef("texture")?this.getRef("textureInfo"):null}},Gy=class extends ne{static EXTENSION_NAME=It;init(){this.extensionName=It,this.propertyType="Features",this.parentTypes=[U.PRIMITIVE]}getDefaults(){return Object.assign(super.getDefaults(),{featureIds:new xe([])})}listFeatureIDs(){return this.listRefs("featureIds")}addFeatureID(t){return this.addRef("featureIds",t)}removeFeatureID(t){return this.removeRef("featureIds",t)}},gr=It,no=class extends ve{extensionName=It;static EXTENSION_NAME=It;createFeatures(){return new Gy(this.document.getGraph())}createFeatureID(){return new Uy(this.document.getGraph())}createFeatureIDTexture(){return new zy(this.document.getGraph())}read(t){return(t.jsonDoc.json.meshes||[]).forEach((e,s)=>{(e.primitives||[]).forEach((r,a)=>{this._readPrimitive(t,s,r,a)})}),this}_readPrimitive(t,e,s,r){if(!s.extensions||!s.extensions[gr])return;let a=this.createFeatures(),n=s.extensions[gr];for(let i of n.featureIds){let o=Ky(this.document,this,t,i);a.addFeatureID(o)}t.meshes[e].listPrimitives()[r].setExtension(gr,a)}write(t){let e=t.jsonDoc.json.meshes;if(!e)return this;for(let s of this.document.getRoot().listMeshes()){let r=e[t.meshIndexMap.get(s)];s.listPrimitives().forEach((a,n)=>{let i=r.primitives[n];this._writePrimitive(t,a,i)})}return this}_writePrimitive(t,e,s){let r=e.getExtension(gr);if(!r)return;let a={featureIds:[]};r.listFeatureIDs().forEach(n=>{a.featureIds.push(Hy(this.document,t,n))}),s.extensions=s.extensions||{},s.extensions[gr]=a}};function Ky(t,e,s,r){let a=e.createFeatureID().setFeatureCount(r.featureCount);r.nullFeatureId!==void 0&&a.setNullFeatureID(r.nullFeatureId),r.label!==void 0&&a.setLabel(r.label),r.attribute!==void 0&&a.setAttribute(r.attribute);let n=r.texture;if(n!==void 0){let i=Vy(e,s,n);a.setTexture(i)}if(r.propertyTable!==void 0){let i=t.getRoot().getExtension(re).listPropertyTables();a.setPropertyTable(i[r.propertyTable])}return a}function Vy(t,e,s){let r=t.createFeatureIDTexture(),{json:a}=e.jsonDoc;if(s.channels&&r.setChannels(s.channels),s.index!==void 0){let n=a.textures[s.index].source;r.setTexture(e.textures[n]),e.setTextureInfo(r.getTextureInfo(),s)}return r}function Hy(t,e,s){let r=t.getRoot(),a={featureCount:s.getFeatureCount()};if(s.getNullFeatureID()!=null&&(a.nullFeatureId=s.getNullFeatureID()),s.getLabel()&&(a.label=s.getLabel()),s.getAttribute()!=null&&(a.attribute=s.getAttribute()),s.getTexture()){let n=s.getTexture(),i=n.getTexture(),o=n.getTextureInfo();a.texture=e.createTextureInfoDef(i,o);let c=n.getChannels();Te.eq(c,[0])||(a.texture.channels=c)}if(s.getPropertyTable()){let n=r.getExtension(re),i=s.getPropertyTable();a.propertyTable=n.listPropertyTables().indexOf(i)}return a}var so="INSTANCE_ATTRIBUTE",qy=class extends ne{static EXTENSION_NAME=Kt;init(){this.extensionName=Kt,this.propertyType="InstancedMesh",this.parentTypes=[U.NODE]}getDefaults(){return Object.assign(super.getDefaults(),{attributes:new Oe})}getAttribute(t){return this.getRefMap("attributes",t)}setAttribute(t,e){return this.setRefMap("attributes",t,e,{usage:so})}listAttributes(){return this.listRefMapValues("attributes")}listSemantics(){return this.listRefMapKeys("attributes")}},Wy=class extends ve{static EXTENSION_NAME=Kt;extensionName=Kt;prewriteTypes=[U.ACCESSOR];createInstancedMesh(){return new qy(this.document.getGraph())}read(t){return(t.jsonDoc.json.nodes||[]).forEach((e,s)=>{if(!e.extensions||!e.extensions.EXT_mesh_gpu_instancing)return;let r=e.extensions[Kt],a=this.createInstancedMesh();for(let n in r.attributes)a.setAttribute(n,t.accessors[r.attributes[n]]);t.nodes[s].setExtension(Kt,a)}),this}prewrite(t){t.accessorUsageGroupedByParent.add(so);for(let e of this.properties)for(let s of e.listAttributes())t.addAccessorToUsageGroup(s,so);return this}write(t){let e=t.jsonDoc;return this.document.getRoot().listNodes().forEach(s=>{let r=s.getExtension(Kt);if(r){let a=t.nodeIndexMap.get(s),n=e.json.nodes[a],i={attributes:{}};r.listSemantics().forEach(o=>{let c=r.getAttribute(o);i.attributes[o]=t.accessorIndexMap.get(c)}),n.extensions=n.extensions||{},n.extensions[Kt]=i}}),this}},Xy=(function(t){return t.QUANTIZE="quantize",t.FILTER="filter",t})({});function $y(t){return!t.extensions||!t.extensions.EXT_meshopt_compression?!1:!!t.extensions[Ze].fallback}var{BYTE:Yy,SHORT:Ld,FLOAT:Jy}=Z.ComponentType,{encodeNormalizedInt:jd,decodeNormalizedInt:ro}=Te;function Qy(t,e,s,r){let{filter:a,bits:n}=r,i={array:t.getArray(),byteStride:t.getElementSize()*t.getComponentSize(),componentType:t.getComponentType(),normalized:t.getNormalized()};if(s!=="ATTRIBUTES")return i;if(a!=="NONE"){let o=t.getNormalized()?Zy(t):new Float32Array(i.array);switch(a){case"EXPONENTIAL":i.byteStride=t.getElementSize()*4,i.componentType=Jy,i.normalized=!1,i.array=e.encodeFilterExp(o,t.getCount(),i.byteStride,n);break;case"OCTAHEDRAL":i.byteStride=n>8?8:4,i.componentType=n>8?Ld:Yy,i.normalized=!0,o=t.getElementSize()===3?t0(o):o,i.array=e.encodeFilterOct(o,t.getCount(),i.byteStride,n);break;case"QUATERNION":i.byteStride=8,i.componentType=Ld,i.normalized=!0,i.array=e.encodeFilterQuat(o,t.getCount(),i.byteStride,n);break;default:throw new Error("Invalid filter.")}i.min=t.getMin([]),i.max=t.getMax([]),t.getNormalized()&&(i.min=i.min.map(c=>ro(c,t.getComponentType())),i.max=i.max.map(c=>ro(c,t.getComponentType()))),i.normalized&&(i.min=i.min.map(c=>jd(c,i.componentType)),i.max=i.max.map(c=>jd(c,i.componentType)))}else i.byteStride%4&&(i.array=e0(i.array,t.getElementSize()),i.byteStride=i.array.byteLength/t.getCount());return i}function Zy(t){let e=t.getComponentType(),s=t.getArray(),r=new Float32Array(s.length);for(let a=0;a<s.length;a++)r[a]=ro(s[a],e);return r}function e0(t,e){let s=ae.padNumber(t.BYTES_PER_ELEMENT*e)/t.BYTES_PER_ELEMENT,r=t.length/e,a=new t.constructor(r*s);for(let n=0;n*e<t.length;n++)for(let i=0;i<e;i++)a[n*s+i]=t[n*e+i];return a}function t0(t){let e=new Float32Array(t.length*4/3);for(let s=0,r=t.length/3;s<r;s++)e[s*4]=t[s*3],e[s*4+1]=t[s*3+1],e[s*4+2]=t[s*3+2];return e}function s0(t,e){return e===Ut.BufferViewUsage.ELEMENT_ARRAY_BUFFER?t.listParents().some(s=>s instanceof br&&s.getMode()===br.Mode.TRIANGLES)?"TRIANGLES":"INDICES":"ATTRIBUTES"}function r0(t,e){let s=e.getGraph().listParentEdges(t).filter(r=>!(r.getParent()instanceof Zi));for(let r of s){let a=r.getName(),n=r.getAttributes().key||"",i=r.getParent().propertyType===U.PRIMITIVE_TARGET;if(a==="indices")return{filter:"NONE"};if(a==="attributes"){if(n==="POSITION")return{filter:"NONE"};if(n==="TEXCOORD_0")return{filter:"NONE"};if(n.startsWith("JOINTS_"))return{filter:"NONE"};if(n.startsWith("WEIGHTS_"))return{filter:"NONE"};if(n==="NORMAL"||n==="TANGENT")return i?{filter:"NONE"}:{filter:"OCTAHEDRAL",bits:8}}if(a==="output"){let o=tu(t);return o==="rotation"?{filter:"QUATERNION",bits:16}:o==="translation"?{filter:"EXPONENTIAL",bits:12}:o==="scale"?{filter:"EXPONENTIAL",bits:12}:{filter:"NONE"}}if(a==="input")return{filter:"NONE"};if(a==="inverseBindMatrices")return{filter:"NONE"}}return{filter:"NONE"}}function tu(t){for(let e of t.listParents())if(e instanceof ja){for(let s of e.listParents())if(s instanceof Qi)return s.getTargetPath()}return null}var Dd={method:"quantize"},io=class extends ve{extensionName=Ze;prereadTypes=[U.BUFFER,U.PRIMITIVE];prewriteTypes=[U.BUFFER,U.ACCESSOR];readDependencies=["meshopt.decoder"];writeDependencies=["meshopt.encoder"];static EXTENSION_NAME=Ze;static EncoderMethod=Xy;_decoder=null;_decoderFallbackBufferMap=new Map;_encoder=null;_encoderOptions=Dd;_encoderFallbackBuffer=null;_encoderBufferViews={};_encoderBufferViewData={};_encoderBufferViewAccessors={};install(t,e){return t==="meshopt.decoder"&&(this._decoder=e),t==="meshopt.encoder"&&(this._encoder=e),this}setEncoderOptions(t){return this._encoderOptions={...Dd,...t},this}preread(t,e){if(!this._decoder){if(!this.isRequired())return this;throw new Error(`[${Ze}] Please install extension dependency, "meshopt.decoder".`)}if(!this._decoder.supported){if(!this.isRequired())return this;throw new Error(`[${Ze}]: Missing WASM support.`)}return e===U.BUFFER?this._prereadBuffers(t):e===U.PRIMITIVE&&this._prereadPrimitives(t),this}_prereadBuffers(t){let e=t.jsonDoc;(e.json.bufferViews||[]).forEach((s,r)=>{if(!s.extensions||!s.extensions.EXT_meshopt_compression)return;let a=s.extensions[Ze],n=a.byteOffset||0,i=a.byteLength||0,o=a.count,c=a.byteStride,l=new Uint8Array(o*c),d=e.json.buffers[a.buffer],f=d.uri?e.resources[d.uri]:e.resources[zt],b=ae.toView(f,n,i);this._decoder.decodeGltfBuffer(l,o,c,b,a.mode,a.filter),t.bufferViews[r]=l})}_prereadPrimitives(t){let e=t.jsonDoc;(e.json.bufferViews||[]).forEach(s=>{if(!s.extensions||!s.extensions.EXT_meshopt_compression)return;let r=s.extensions[Ze],a=t.buffers[r.buffer],n=t.buffers[s.buffer],i=e.json.buffers[s.buffer];$y(i)&&this._decoderFallbackBufferMap.set(n,a)})}read(t){if(!this.isRequired())return this;for(let[e,s]of this._decoderFallbackBufferMap){for(let r of e.listParents())r instanceof Z&&r.swap(e,s);e.dispose()}return this}prewrite(t,e){return e===U.ACCESSOR?this._prewriteAccessors(t):e===U.BUFFER&&this._prewriteBuffers(t),this}_prewriteAccessors(t){let e=t.jsonDoc.json,s=this._encoder,r=this._encoderOptions,a=this.document.getGraph(),n=this.document.createBuffer(),i=this.document.getRoot().listBuffers().indexOf(n),o=1,c=new Map,l=d=>{for(let f of a.listParents(d)){if(f.propertyType===U.ROOT)continue;let b=c.get(d);return b===void 0&&c.set(d,b=o++),b}return-1};this._encoderFallbackBuffer=n,this._encoderBufferViews={},this._encoderBufferViewData={},this._encoderBufferViewAccessors={};for(let d of this.document.getRoot().listAccessors()){if(tu(d)==="weights"||d.getSparse())continue;let f=t.getAccessorUsage(d),b=t.accessorUsageGroupedByParent.has(f)?l(d):null,m=s0(d,f),h=r.method==="filter"?r0(d,this.document):{filter:"NONE"},u=Qy(d,s,m,h),{array:g,byteStride:p}=u,y=d.getBuffer();if(!y)throw new Error(`${Ze}: Missing buffer for accessor.`);let v=this.document.getRoot().listBuffers().indexOf(y),w=[f,b,m,h.filter,p,v].join(":"),x=this._encoderBufferViews[w],E=this._encoderBufferViewData[w],A=this._encoderBufferViewAccessors[w];(!x||!E)&&(A=this._encoderBufferViewAccessors[w]=[],E=this._encoderBufferViewData[w]=[],x=this._encoderBufferViews[w]={buffer:i,target:Ut.USAGE_TO_TARGET[f],byteOffset:0,byteLength:0,byteStride:f===Ut.BufferViewUsage.ARRAY_BUFFER?p:void 0,extensions:{[Ze]:{buffer:v,byteOffset:0,byteLength:0,mode:m,filter:h.filter!=="NONE"?h.filter:void 0,byteStride:p,count:0}}});let T=t.createAccessorDef(d);T.componentType=u.componentType,T.normalized=u.normalized,T.byteOffset=x.byteLength,T.min&&u.min&&(T.min=u.min),T.max&&u.max&&(T.max=u.max),t.accessorIndexMap.set(d,e.accessors.length),e.accessors.push(T),A.push(T),E.push(new Uint8Array(g.buffer,g.byteOffset,g.byteLength)),x.byteLength+=g.byteLength,x.extensions.EXT_meshopt_compression.count+=d.getCount()}}_prewriteBuffers(t){let e=this._encoder;for(let s in this._encoderBufferViews){let r=this._encoderBufferViews[s],a=this._encoderBufferViewData[s],n=this.document.getRoot().listBuffers()[r.extensions[Ze].buffer],i=t.otherBufferViews.get(n)||[],{count:o,byteStride:c,mode:l}=r.extensions[Ze],d=ae.concat(a),f=e.encodeGltfBuffer(d,o,c,l),b=ae.pad(f);r.extensions[Ze].byteLength=f.byteLength,a.length=0,a.push(b),i.push(b),t.otherBufferViews.set(n,i)}}write(t){let e=0;for(let n in this._encoderBufferViews){let i=this._encoderBufferViews[n],o=this._encoderBufferViewData[n][0],c=t.otherBufferViewsIndexMap.get(o),l=this._encoderBufferViewAccessors[n];for(let m of l)m.bufferView=c;let d=t.jsonDoc.json.bufferViews[c],f=d.byteOffset||0;Object.assign(d,i),d.byteOffset=e;let b=d.extensions[Ze];b.byteOffset=f,e+=ae.padNumber(i.byteLength)}let s=this._encoderFallbackBuffer,r=t.bufferIndexMap.get(s),a=t.jsonDoc.json.buffers[r];return a.byteLength=e,a.extensions={[Ze]:{fallback:!0}},s.dispose(),this}},a0=class extends ne{static EXTENSION_NAME=re;init(){this.extensionName=re,this.propertyType="StructuralMetadata",this.parentTypes=[U.ROOT]}getDefaults(){return Object.assign(super.getDefaults(),{schema:null,schemaUri:"",propertyTables:new De,propertyTextures:new De,propertyAttributes:new De})}getSchema(){return this.getRef("schema")}setSchema(t){return this.setRef("schema",t)}getSchemaUri(){return this.get("schemaUri")}setSchemaUri(t){return this.set("schemaUri",t)}listPropertyTables(){return this.listRefs("propertyTables")}addPropertyTable(t){return this.addRef("propertyTables",t)}removePropertyTable(t){return this.removeRef("propertyTables",t)}listPropertyTextures(){return this.listRefs("propertyTextures")}addPropertyTexture(t){return this.addRef("propertyTextures",t)}removePropertyTexture(t){return this.removeRef("propertyTextures",t)}listPropertyAttributes(){return this.listRefs("propertyAttributes")}addPropertyAttribute(t){return this.addRef("propertyAttributes",t)}removePropertyAttribute(t){return this.removeRef("propertyAttributes",t)}},n0=class extends ne{static EXTENSION_NAME=re;init(){this.extensionName=re,this.propertyType="Schema",this.parentTypes=["StructuralMetadata"]}getDefaults(){return Object.assign(super.getDefaults(),{description:"",version:"",classes:new Oe,enums:new Oe})}getId(){return this.get("id")}setId(t){return this.set("id",t)}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}getVersion(){return this.get("version")}setVersion(t){return this.set("version",t)}setClass(t,e){return this.setRefMap("classes",t,e)}getClass(t){return this.getRefMap("classes",t)}listClassKeys(){return this.listRefMapKeys("classes")}listClassValues(){return this.listRefMapValues("classes")}setEnum(t,e){return this.setRefMap("enums",t,e)}getEnum(t){return this.getRefMap("enums",t)}listEnumKeys(){return this.listRefMapKeys("enums")}listEnumValues(){return this.listRefMapValues("enums")}},i0=class extends ne{static EXTENSION_NAME=re;init(){this.extensionName=re,this.propertyType="Class",this.parentTypes=["Schema"]}getDefaults(){return Object.assign(super.getDefaults(),{description:"",properties:new Oe})}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}setProperty(t,e){return this.setRefMap("properties",t,e)}getProperty(t){return this.getRefMap("properties",t)}listPropertyKeys(){return this.listRefMapKeys("properties")}listPropertyValues(){return this.listRefMapValues("properties")}},o0=class extends ne{static EXTENSION_NAME=re;init(){this.extensionName=re,this.propertyType="ClassProperty",this.parentTypes=["Class"]}getDefaults(){return Object.assign(super.getDefaults(),{description:"",componentType:null,enumType:null,array:null,count:null,normalized:null,offset:null,scale:null,max:null,min:null,required:null,noData:null,default:null})}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}getType(){return this.get("type")}setType(t){return this.set("type",t)}getComponentType(){return this.get("componentType")}setComponentType(t){return this.set("componentType",t)}getEnumType(){return this.get("enumType")}setEnumType(t){return this.set("enumType",t)}getArray(){return this.get("array")}setArray(t){return this.set("array",t)}getCount(){return this.get("count")}setCount(t){return this.set("count",t)}getNormalized(){return this.get("normalized")}setNormalized(t){return this.set("normalized",t)}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getMax(){return this.get("max")}setMax(t){return this.set("max",t)}getMin(){return this.get("min")}setMin(t){return this.set("min",t)}getRequired(){return this.get("required")}setRequired(t){return this.set("required",t)}getNoData(){return this.get("noData")}setNoData(t){return this.set("noData",t)}getDefault(){return this.get("default")}setDefault(t){return this.set("default",t)}},c0=class extends ne{static EXTENSION_NAME=re;init(){this.extensionName=re,this.propertyType="Enum",this.parentTypes=["Schema"]}getDefaults(){return Object.assign(super.getDefaults(),{description:"",valueType:"UINT16",values:new De})}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}getValueType(){return this.get("valueType")}setValueType(t){return this.set("valueType",t)}listValues(){return this.listRefs("values")}addEnumValue(t){return this.addRef("values",t)}removeEnumValue(t){return this.removeRef("values",t)}},l0=class extends ne{static EXTENSION_NAME=re;init(){this.extensionName=re,this.propertyType="EnumValue",this.parentTypes=["Enum"]}getDefaults(){return Object.assign(super.getDefaults(),{description:null})}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}getValue(){return this.get("value")}setValue(t){return this.set("value",t)}},d0=class extends ne{static EXTENSION_NAME=re;init(){this.extensionName=re,this.propertyType="PropertyTable",this.parentTypes=["StructuralMetadata"]}getDefaults(){return Object.assign(super.getDefaults(),{properties:new Oe})}getClass(){return this.get("class")}setClass(t){return this.set("class",t)}getCount(){return this.get("count")}setCount(t){return this.set("count",t)}setProperty(t,e){return this.setRefMap("properties",t,e)}getProperty(t){return this.getRefMap("properties",t)}listPropertyKeys(){return this.listRefMapKeys("properties")}listPropertyValues(){return this.listRefMapValues("properties")}},u0=class extends ne{static EXTENSION_NAME=re;init(){this.extensionName=re,this.propertyType="PropertyTableProperty",this.parentTypes=["PropertyTable"]}getDefaults(){return Object.assign(super.getDefaults(),{arrayOffsets:null,stringOffsets:null,arrayOffsetType:null,stringOffsetType:null,offset:null,scale:null,max:null,min:null})}getValues(){return this.get("values")}setValues(t){return this.set("values",t)}getArrayOffsets(){return this.get("arrayOffsets")}setArrayOffsets(t){return this.set("arrayOffsets",t)}getStringOffsets(){return this.get("stringOffsets")}setStringOffsets(t){return this.set("stringOffsets",t)}getArrayOffsetType(){return this.get("arrayOffsetType")}setArrayOffsetType(t){return this.set("arrayOffsetType",t)}getStringOffsetType(){return this.get("stringOffsetType")}setStringOffsetType(t){return this.set("stringOffsetType",t)}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getMax(){return this.get("max")}setMax(t){return this.set("max",t)}getMin(){return this.get("min")}setMin(t){return this.set("min",t)}},f0=class extends ne{static EXTENSION_NAME=re;init(){this.extensionName=re,this.propertyType="PropertyTexture",this.parentTypes=["StructuralMetadata"]}getDefaults(){return Object.assign(super.getDefaults(),{properties:new Oe})}getClass(){return this.get("class")}setClass(t){return this.set("class",t)}setProperty(t,e){return this.setRefMap("properties",t,e)}getProperty(t){return this.getRefMap("properties",t)}listPropertyKeys(){return this.listRefMapKeys("properties")}listPropertyValues(){return this.listRefMapValues("properties")}},h0=class extends ne{static EXTENSION_NAME=re;init(){this.extensionName=re,this.propertyType="PropertyTextureProperty",this.parentTypes=["PropertyTexture"]}getDefaults(){let t=new Ee(this.graph,"textureInfo");return t.setMinFilter(Ee.MagFilter.NEAREST),t.setMagFilter(Ee.MagFilter.NEAREST),Object.assign(super.getDefaults(),{channels:[0],texture:null,textureInfo:t,offset:null,scale:null,max:null,min:null})}getChannels(){return this.get("channels")}setChannels(t){return this.set("channels",t)}getTexture(){return this.getRef("texture")}setTexture(t){return this.setRef("texture",t)}getTextureInfo(){return this.getRef("texture")?this.getRef("textureInfo"):null}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getMax(){return this.get("max")}setMax(t){return this.set("max",t)}getMin(){return this.get("min")}setMin(t){return this.set("min",t)}},p0=class extends ne{static EXTENSION_NAME=re;init(){this.extensionName=re,this.propertyType="PropertyAttribute",this.parentTypes=["StructuralMetadata"]}getDefaults(){return Object.assign(super.getDefaults(),{properties:new Oe})}getClass(){return this.get("class")}setClass(t){return this.set("class",t)}setProperty(t,e){return this.setRefMap("properties",t,e)}getProperty(t){return this.getRefMap("properties",t)}listPropertyKeys(){return this.listRefMapKeys("properties")}listPropertyValues(){return this.listRefMapValues("properties")}},b0=class extends ne{static EXTENSION_NAME=re;init(){this.extensionName=re,this.propertyType="PropertyAttributeProperty",this.parentTypes=["PropertyAttribute"]}getDefaults(){return Object.assign(super.getDefaults(),{offset:null,scale:null,max:null,min:null})}getAttribute(){return this.get("attribute")}setAttribute(t){return this.set("attribute",t)}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getMax(){return this.get("max")}setMax(t){return this.set("max",t)}getMin(){return this.get("min")}setMin(t){return this.set("min",t)}},g0=class extends ne{static EXTENSION_NAME=re;init(){this.extensionName=re,this.propertyType="NodeStructuralMetadata",this.parentTypes=[U.NODE]}getDefaults(){return Object.assign(super.getDefaults(),{class:"",properties:{}})}getClass(){return this.get("class")}setClass(t){return this.set("class",t)}getProperties(){return this.get("properties")}setProperties(t){return this.set("properties",t)}},m0=class extends ne{static EXTENSION_NAME=re;init(){this.extensionName=re,this.propertyType="MeshPrimitiveStructuralMetadata",this.parentTypes=[U.PRIMITIVE]}getDefaults(){return Object.assign(super.getDefaults(),{propertyTextures:new De,propertyAttributes:new De})}listPropertyTextures(){return this.listRefs("propertyTextures")}addPropertyTexture(t){return this.addRef("propertyTextures",t)}removePropertyTexture(t){return this.removeRef("propertyTextures",t)}listPropertyAttributes(){return this.listRefs("propertyAttributes")}addPropertyAttribute(t){return this.addRef("propertyAttributes",t)}removePropertyAttribute(t){return this.removeRef("propertyAttributes",t)}},y0=class extends ve{extensionName=re;static EXTENSION_NAME=re;prewriteTypes=[U.BUFFER];prereadTypes=[U.SCENE];createStructuralMetadata(){return new a0(this.document.getGraph())}createSchema(){return new n0(this.document.getGraph())}createClass(){return new i0(this.document.getGraph())}createClassProperty(){return new o0(this.document.getGraph())}createEnum(){return new c0(this.document.getGraph())}createEnumValue(){return new l0(this.document.getGraph())}createPropertyTable(){return new d0(this.document.getGraph())}createPropertyTableProperty(){return new u0(this.document.getGraph())}createPropertyTexture(){return new f0(this.document.getGraph())}createPropertyTextureProperty(){return new h0(this.document.getGraph())}createPropertyAttribute(){return new p0(this.document.getGraph())}createPropertyAttributeProperty(){return new b0(this.document.getGraph())}createNodeStructuralMetadata(){return new g0(this.document.getGraph())}createMeshPrimitiveStructuralMetadata(){return new m0(this.document.getGraph())}read(t){return this}preread(t){let e=this.document.getRoot(),{json:s}=t.jsonDoc,r=s.extensions[re],a=v0(this,t,r);return e.setExtension(re,a),(s.meshes||[]).forEach((n,i)=>{let o=t.meshes[i].listPrimitives();(n.primitives||[]).forEach((c,l)=>{let d=o[l];this._readPrimitive(a,d,c)})}),(s.nodes||[]).forEach((n,i)=>{this._readNode(t.nodes[i],n)}),this}_readPrimitive(t,e,s){if(!s.extensions||!s.extensions.EXT_structural_metadata)return;let r=this.createMeshPrimitiveStructuralMetadata(),a=s.extensions[re],n=t.listPropertyTextures(),i=a.propertyTextures||[];for(let l of i){let d=n[l];r.addPropertyTexture(d)}let o=t.listPropertyAttributes(),c=a.propertyAttributes||[];for(let l of c){let d=o[l];r.addPropertyAttribute(d)}e.setExtension(re,r)}_readNode(t,e){if(!e.extensions||!e.extensions.EXT_structural_metadata)return;let s=e.extensions[re],r=this.createNodeStructuralMetadata().setClass(s.class).setProperties(s.properties);t.setExtension(re,r)}write(t){let e=this.document.getRoot(),s=e.getExtension(re);if(!s)return this;let r=t.jsonDoc.json,a=N0(t,s);r.extensions=r.extensions||{},r.extensions[re]=a;let n=e.listMeshes(),i=r.meshes;if(i)for(let l of n){let d=i[t.meshIndexMap.get(l)];l.listPrimitives().forEach((f,b)=>{let m=d.primitives[b];this._writePrimitive(s,f,m)})}let o=e.listNodes(),c=r.nodes;if(c)for(let l of o){let d=t.nodeIndexMap.get(l);this._writeNode(l,c[d])}return this}_writePrimitive(t,e,s){let r=e.getExtension(re);if(!r)return;let a=t.listPropertyTextures(),n=t.listPropertyAttributes(),i,o,c=r.listPropertyTextures();if(c.length>0){i=[];for(let f of c){let b=a.indexOf(f);if(b>=0)i.push(b);else throw new Error(`${re}: Invalid property texture in mesh primitive`)}}let l=r.listPropertyAttributes();if(l.length>0){o=[];for(let f of l){let b=n.indexOf(f);if(b>=0)o.push(b);else throw new Error(`${re}: Invalid property attribute in mesh primitive`)}}let d={propertyTextures:i,propertyAttributes:o};s.extensions=s.extensions||{},s.extensions[re]=d}_writeNode(t,e){let s=t.getExtension("EXT_structural_metadata");s&&(e.extensions=e.extensions||{},e.extensions[re]={class:s.getClass(),properties:s.getProperties()})}prewrite(t,e){return e===U.BUFFER&&this._prewriteBuffers(t),this}_prewriteBuffers(t){let e=this.document,s=e.getRoot().getExtension(re);t.jsonDoc.json.bufferViews||=[];for(let r of s.listPropertyTables())for(let a of r.listPropertyValues()){let n=K0(e,t);n.push(a.getValues());let i=a.getArrayOffsets();i&&n.push(i);let o=a.getStringOffsets();o&&n.push(o)}}};function v0(t,e,s){let r=t.createStructuralMetadata();if(s.schema!==void 0){let o=w0(t,s.schema);r.setSchema(o)}else if(s.schemaUri){let o=s.schemaUri;r.setSchemaUri(o)}let a=s.propertyTextures||[];for(let o of a){let c=E0(t,e,o);r.addPropertyTexture(c)}let n=s.propertyTables||[];for(let o of n){let c=T0(t,e,o);r.addPropertyTable(c)}let i=s.propertyAttributes||[];for(let o of i){let c=_0(t,o);r.addPropertyAttribute(c)}return r}function w0(t,e){let s=t.createSchema().setId(e.id);e.name!==void 0&&s.setName(e.name),e.description!==void 0&&s.setDescription(e.description),e.version!==void 0&&s.setVersion(e.version);let r=e.classes||{};for(let n of Object.keys(r)){let i=r[n];s.setClass(n,x0(t,i))}let a=e.enums||{};for(let n of Object.keys(a))s.setEnum(n,k0(t,a[n]));return s}function x0(t,e){let s=t.createClass();e.name!==void 0&&s.setName(e.name),e.description!==void 0&&s.setDescription(e.description);let r=e.properties||{};for(let a of Object.keys(r)){let n=M0(t,r[a]);s.setProperty(a,n)}return s}function M0(t,e){let s=t.createClassProperty().setType(e.type);return e.name!==void 0&&s.setName(e.name),e.description!==void 0&&s.setDescription(e.description),e.componentType!==void 0&&s.setComponentType(e.componentType),e.enumType!==void 0&&s.setEnumType(e.enumType),e.array!==void 0&&s.setArray(e.array),e.count!==void 0&&s.setCount(e.count),e.normalized!==void 0&&s.setNormalized(e.normalized),e.offset!==void 0&&s.setOffset(e.offset),e.scale!==void 0&&s.setScale(e.scale),e.max!==void 0&&s.setMax(e.max),e.min!==void 0&&s.setMin(e.min),e.required!==void 0&&s.setRequired(e.required),e.noData!==void 0&&s.setNoData(e.noData),e.default!==void 0&&s.setDefault(e.default),s}function k0(t,e){let s=t.createEnum();e.name!==void 0&&s.setName(e.name),e.description!==void 0&&s.setDescription(e.description),e.valueType!==void 0&&s.setValueType(e.valueType);let r=e.values||{};for(let a of r)s.addEnumValue(S0(t,a));return s}function S0(t,e){let s=t.createEnumValue();return e.name!==void 0&&s.setName(e.name),e.description!==void 0&&s.setDescription(e.description),e.value!==void 0&&s.setValue(e.value),s}function E0(t,e,s){let r=t.createPropertyTexture();r.setClass(s.class),s.name!==void 0&&r.setName(s.name);let a=s.properties||{};for(let n of Object.keys(a)){let i=A0(t,e,a[n]);r.setProperty(n,i)}return r}function A0(t,e,s){let r=t.createPropertyTextureProperty(),a=e.jsonDoc.json.textures||[];s.channels&&r.setChannels(s.channels);let n=a[s.index].source;if(n!==void 0){let i=e.textures[n];r.setTexture(i);let o=r.getTextureInfo();o&&e.setTextureInfo(o,s)}return s.offset!==void 0&&r.setOffset(s.offset),s.scale!==void 0&&r.setScale(s.scale),s.max!==void 0&&r.setMax(s.max),s.min!==void 0&&r.setMin(s.min),r}function T0(t,e,s){let r=t.createPropertyTable().setClass(s.class).setCount(s.count);s.name!==void 0&&r.setName(s.name);let a=s.properties||{};for(let n of Object.keys(a)){let i=I0(t,e,a[n]);r.setProperty(n,i)}return r}function I0(t,e,s){let r=t.createPropertyTableProperty(),a=eo(e,s.values);if(r.setValues(a),s.arrayOffsets!==void 0){let n=eo(e,s.arrayOffsets);r.setArrayOffsets(n)}if(s.stringOffsets!==void 0){let n=eo(e,s.stringOffsets);r.setStringOffsets(n)}return s.arrayOffsetType!==void 0&&r.setArrayOffsetType(s.arrayOffsetType),s.stringOffsetType!==void 0&&r.setStringOffsetType(s.stringOffsetType),s.offset!==void 0&&r.setOffset(s.offset),s.scale!==void 0&&r.setScale(s.scale),s.max!==void 0&&r.setMax(s.max),s.min!==void 0&&r.setMin(s.min),r}function _0(t,e){let s=t.createPropertyAttribute();s.setClass(e.class),e.name!==void 0&&s.setName(e.name);let r=e.properties||{};for(let a of Object.keys(r)){let n=R0(t,r[a]);s.setProperty(a,n)}return s}function R0(t,e){let s=t.createPropertyAttributeProperty();return s.setAttribute(e.attribute),e.offset!==void 0&&s.setOffset(e.offset),e.scale!==void 0&&s.setScale(e.scale),e.max!==void 0&&s.setMax(e.max),e.min!==void 0&&s.setMin(e.min),s}function N0(t,e){let s={},r=e.getSchema();r&&(s.schema=C0(r));let a=e.getSchemaUri();a&&(s.schemaUri=a);let n=e.listPropertyTables();if(n.length>0){let c=[];for(let l of n){let d=L0(t,l);c.push(d)}s.propertyTables=c}let i=e.listPropertyTextures();if(i.length>0){let c=[];for(let l of i){let d=z0(t,l);c.push(d)}s.propertyTextures=c}let o=e.listPropertyAttributes();if(o.length>0){let c=[];for(let l of o){let d=D0(l);c.push(d)}s.propertyAttributes=c}return s}function C0(t){let e={id:t.getId()},s=t.listClassKeys();if(s.length>0){e.classes={};for(let a of s){let n=B0(t.getClass(a));e.classes[a]=n}}let r=t.listEnumKeys();if(r.length>0){e.enums={};for(let a of r){let n=P0(t.getEnum(a));e.enums[a]=n}}return t.getName()&&(e.name=t.getName()),t.getDescription()&&(e.description=t.getDescription()),t.getVersion()&&(e.version=t.getVersion()),e}function B0(t){let e={},s=t.listPropertyKeys();if(s.length>0){e.properties={};for(let r of s){let a=t.getProperty(r);e.properties[r]=O0(a)}}return t.getName()&&(e.name=t.getName()),t.getDescription()&&(e.description=t.getDescription()),e}function O0(t){let e={type:t.getType()};return t.getArray()&&(e.array=t.getArray()),t.getNormalized()&&(e.normalized=t.getNormalized()),t.getRequired()&&(e.required=t.getRequired()),t.getName()&&(e.name=t.getName()),t.getDescription()&&(e.description=t.getDescription()),t.getComponentType()!=null&&(e.componentType=t.getComponentType()),t.getEnumType()!=null&&(e.enumType=t.getEnumType()),t.getCount()!=null&&(e.count=t.getCount()),t.getOffset()!=null&&(e.offset=t.getOffset()),t.getScale()!=null&&(e.scale=t.getScale()),t.getMax()!=null&&(e.max=t.getMax()),t.getMin()!=null&&(e.min=t.getMin()),t.getNoData()!=null&&(e.noData=t.getNoData()),t.getDefault()!=null&&(e.default=t.getDefault()),e}function P0(t){let e={values:t.listValues().map(F0)};return t.getName()&&(e.name=t.getName()),t.getDescription()&&(e.description=t.getDescription()),t.getValueType()!=="UINT16"&&(e.valueType=t.getValueType()),e}function F0(t){let e={name:t.getName(),value:t.getValue()};return t.getDescription()&&(e.description=t.getDescription()),e}function L0(t,e){let s={class:e.getClass(),count:e.getCount()};e.getName()&&(s.name=e.getName());let r=e.listPropertyKeys();if(r.length>0){s.properties={};for(let a of r){let n=j0(t,e.getProperty(a));s.properties[a]=n}}return s}function j0(t,e){let s=e.getValues(),r={values:t.otherBufferViewsIndexMap.get(s)};if(e.getArrayOffsets()){let a=e.getArrayOffsets();r.arrayOffsets=t.otherBufferViewsIndexMap.get(a)}if(e.getStringOffsets()){let a=e.getStringOffsets();r.stringOffsets=t.otherBufferViewsIndexMap.get(a)}return e.getArrayOffsetType()!=null&&(r.arrayOffsetType=e.getArrayOffsetType()),e.getStringOffsetType()!=null&&(r.stringOffsetType=e.getStringOffsetType()),e.getOffset()!=null&&(r.offset=e.getOffset()),e.getScale()!=null&&(r.scale=e.getScale()),e.getMax()!=null&&(r.max=e.getMax()),e.getMin()!=null&&(r.min=e.getMin()),r}function D0(t){let e={class:t.getClass()};t.getName()&&(e.name=t.getName());let s=t.listPropertyKeys();if(s.length>0){e.properties={};for(let r of s){let a=U0(t.getProperty(r));e.properties[r]=a}}return e}function U0(t){let e={attribute:t.getAttribute()};return t.getOffset()!=null&&(e.offset=t.getOffset()),t.getScale()!=null&&(e.scale=t.getScale()),t.getMax()!=null&&(e.max=t.getMax()),t.getMin()!=null&&(e.min=t.getMin()),e}function z0(t,e){let s={class:e.getClass()};e.getName()&&(s.name=e.getName());let r=e.listPropertyKeys();if(r.length>0){s.properties={};for(let a of r){let n=G0(t,e.getProperty(a));s.properties[a]=n}}return s}function G0(t,e){let s=e.getTexture(),r=e.getTextureInfo(),a=e.getChannels(),n=t.createTextureInfoDef(s,r);return Te.eq(a,[0])||(n.channels=a),e.getOffset()!=null&&(n.offset=e.getOffset()),e.getScale()!=null&&(n.scale=e.getScale()),e.getMax()!=null&&(n.max=e.getMax()),e.getMin()!=null&&(n.min=e.getMin()),n}function eo(t,e){let s=t.jsonDoc,r=s.json.buffers||[],a=(s.json.bufferViews||[])[e],n=r[a.buffer],i=n.uri?s.resources[n.uri]:s.resources[zt],o=a.byteOffset||0,c=a.byteLength;return i.slice(o,o+c)}function K0(t,e){let s=t.getRoot().listBuffers()[0],r=e.otherBufferViews.get(s);return r||(r=[],e.otherBufferViews.set(s,r)),r}var V0=class{match(t){return t.length>=12&&ae.decodeText(t.slice(4,12))==="ftypavif"}getSize(t){if(!this.match(t))return null;let e=new DataView(t.buffer,t.byteOffset,t.byteLength),s=Ud(e,0);if(!s)return null;let r=s.end;for(;s=Ud(e,r);)if(s.type==="meta")r=s.start+4;else if(s.type==="iprp"||s.type==="ipco")r=s.start;else{if(s.type==="ispe")return[e.getUint32(s.start+4),e.getUint32(s.start+8)];if(s.type==="mdat")break;r=s.end}return null}getChannels(t){return 4}},H0=class extends ve{extensionName=Ga;prereadTypes=[U.TEXTURE];static EXTENSION_NAME=Ga;static register(){mt.registerFormat("image/avif",new V0)}preread(t){return(t.jsonDoc.json.textures||[]).forEach(e=>{e.extensions&&e.extensions.EXT_texture_avif&&(e.source=e.extensions[Ga].source)}),this}read(t){return this}write(t){let e=t.jsonDoc;return this.document.getRoot().listTextures().forEach(s=>{if(s.getMimeType()==="image/avif"){let r=t.imageIndexMap.get(s);(e.json.textures||[]).forEach(a=>{a.source===r&&(a.extensions=a.extensions||{},a.extensions[Ga]={source:a.source},delete a.source)})}}),this}};function Ud(t,e){if(t.byteLength<4+e)return null;let s=t.getUint32(e);return t.byteLength<s+e||s<8?null:{type:ae.decodeText(new Uint8Array(t.buffer,t.byteOffset+e+4,4)),start:e+8,end:e+s}}var q0=class{match(t){return t.length>=12&&t[8]===87&&t[9]===69&&t[10]===66&&t[11]===80}getSize(t){let e=ae.decodeText(t.slice(0,4)),s=ae.decodeText(t.slice(8,12));if(e!=="RIFF"||s!=="WEBP")return null;let r=new DataView(t.buffer,t.byteOffset),a=12;for(;a<r.byteLength;){let n=ae.decodeText(new Uint8Array([r.getUint8(a),r.getUint8(a+1),r.getUint8(a+2),r.getUint8(a+3)])),i=r.getUint32(a+4,!0);if(n==="VP8 ")return[r.getInt16(a+14,!0)&16383,r.getInt16(a+16,!0)&16383];if(n==="VP8L"){let o=r.getUint8(a+9),c=r.getUint8(a+10),l=r.getUint8(a+11),d=r.getUint8(a+12);return[1+((c&63)<<8|o),1+((d&15)<<10|l<<2|(c&192)>>6)]}a+=8+i+i%2}return null}getChannels(t){return 4}},W0=class extends ve{extensionName=za;prereadTypes=[U.TEXTURE];static EXTENSION_NAME=za;static register(){mt.registerFormat("image/webp",new q0)}preread(t){return(t.jsonDoc.json.textures||[]).forEach(e=>{e.extensions&&e.extensions.EXT_texture_webp&&(e.source=e.extensions[za].source)}),this}read(t){return this}write(t){let e=t.jsonDoc;return this.document.getRoot().listTextures().forEach(s=>{if(s.getMimeType()==="image/webp"){let r=t.imageIndexMap.get(s);(e.json.textures||[]).forEach(a=>{a.source===r&&(a.extensions=a.extensions||{},a.extensions[za]={source:a.source},delete a.source)})}}),this}},zd=jy,X0=class extends ve{extensionName=zd;static EXTENSION_NAME=zd;read(t){return this}write(t){return this}},Gd=Dy,$0=class extends ve{extensionName=Gd;static EXTENSION_NAME=Gd;read(t){return this}write(t){return this}},Le,su,ru;function Y0(t,e){let s=new Le.DecoderBuffer;try{if(s.Init(e,e.length),t.GetEncodedGeometryType(s)!==Le.TRIANGULAR_MESH)throw new Error(`[${_e}] Unknown geometry type.`);let r=new Le.Mesh;if(!t.DecodeBufferToMesh(s,r).ok()||r.ptr===0)throw new Error(`[${_e}] Decoding failure.`);return r}finally{Le.destroy(s)}}function J0(t,e){let s=e.num_faces()*3,r,a;if(e.num_points()<=65534){let n=s*Uint16Array.BYTES_PER_ELEMENT;r=Le._malloc(n),t.GetTrianglesUInt16Array(e,n,r),a=new Uint16Array(Le.HEAPU16.buffer,r,s).slice()}else{let n=s*Uint32Array.BYTES_PER_ELEMENT;r=Le._malloc(n),t.GetTrianglesUInt32Array(e,n,r),a=new Uint32Array(Le.HEAPU32.buffer,r,s).slice()}return Le._free(r),a}function Q0(t,e,s,r){let a=ru[r.componentType],n=su[r.componentType],i=s.num_components(),o=e.num_points()*i,c=o*n.BYTES_PER_ELEMENT,l=Le._malloc(c);t.GetAttributeDataArrayForAllPoints(e,s,a,c,l);let d=new n(Le.HEAPF32.buffer,l,o).slice();return Le._free(l),d}function Z0(t){Le=t,su={[Z.ComponentType.FLOAT]:Float32Array,[Z.ComponentType.UNSIGNED_INT]:Uint32Array,[Z.ComponentType.UNSIGNED_SHORT]:Uint16Array,[Z.ComponentType.UNSIGNED_BYTE]:Uint8Array,[Z.ComponentType.SHORT]:Int16Array,[Z.ComponentType.BYTE]:Int8Array},ru={[Z.ComponentType.FLOAT]:Le.DT_FLOAT32,[Z.ComponentType.UNSIGNED_INT]:Le.DT_UINT32,[Z.ComponentType.UNSIGNED_SHORT]:Le.DT_UINT16,[Z.ComponentType.UNSIGNED_BYTE]:Le.DT_UINT8,[Z.ComponentType.SHORT]:Le.DT_INT16,[Z.ComponentType.BYTE]:Le.DT_INT8}}var ot,ev=(function(t){return t[t.EDGEBREAKER=1]="EDGEBREAKER",t[t.SEQUENTIAL=0]="SEQUENTIAL",t})({}),au={POSITION:14,NORMAL:10,COLOR:8,TEX_COORD:12,GENERIC:12},Kd={decodeSpeed:5,encodeSpeed:5,method:1,quantizationBits:au,quantizationVolume:"mesh"};function tv(t){ot=t}function sv(t,e=Kd){let s={...Kd,...e};s.quantizationBits={...au,...e.quantizationBits};let r=new ot.MeshBuilder,a=new ot.Mesh,n=new ot.ExpertEncoder(a),i={},o=new ot.DracoInt8Array,c=t.listTargets().length>0,l=!1;for(let u of t.listSemantics()){let g=t.getAttribute(u);if(g.getSparse()){l=!0;continue}let p=rv(u),y=av(r,g.getComponentType(),a,ot[p],g.getCount(),g.getElementSize(),g.getArray());if(y===-1)throw new Error(`Error compressing "${u}" attribute.`);if(i[u]=y,s.quantizationVolume==="mesh"||u!=="POSITION")n.SetAttributeQuantization(y,s.quantizationBits[p]);else if(typeof s.quantizationVolume=="object"){let{quantizationVolume:v}=s,w=Math.max(v.max[0]-v.min[0],v.max[1]-v.min[1],v.max[2]-v.min[2]);n.SetAttributeExplicitQuantization(y,s.quantizationBits[p],g.getElementSize(),v.min,w)}else throw new Error("Invalid quantization volume state.")}let d=t.getIndices();if(!d)throw new ao("Primitive must have indices.");r.AddFacesToMesh(a,d.getCount()/3,d.getArray()),n.SetSpeedOptions(s.encodeSpeed,s.decodeSpeed),n.SetTrackEncodedProperties(!0),s.method===0||c||l?n.SetEncodingMethod(ot.MESH_SEQUENTIAL_ENCODING):n.SetEncodingMethod(ot.MESH_EDGEBREAKER_ENCODING);let f=n.EncodeToDracoBuffer(!(c||l),o);if(f<=0)throw new ao("Error applying Draco compression.");let b=new Uint8Array(f);for(let u=0;u<f;++u)b[u]=o.GetValue(u);let m=n.GetNumberOfEncodedPoints(),h=n.GetNumberOfEncodedFaces()*3;return ot.destroy(o),ot.destroy(a),ot.destroy(r),ot.destroy(n),{numVertices:m,numIndices:h,data:b,attributeIDs:i}}function rv(t){return t==="POSITION"?"POSITION":t==="NORMAL"?"NORMAL":t.startsWith("COLOR_")?"COLOR":t.startsWith("TEXCOORD_")?"TEX_COORD":"GENERIC"}function av(t,e,s,r,a,n,i){switch(e){case Z.ComponentType.UNSIGNED_BYTE:return t.AddUInt8Attribute(s,r,a,n,i);case Z.ComponentType.BYTE:return t.AddInt8Attribute(s,r,a,n,i);case Z.ComponentType.UNSIGNED_SHORT:return t.AddUInt16Attribute(s,r,a,n,i);case Z.ComponentType.SHORT:return t.AddInt16Attribute(s,r,a,n,i);case Z.ComponentType.UNSIGNED_INT:return t.AddUInt32Attribute(s,r,a,n,i);case Z.ComponentType.FLOAT:return t.AddFloatAttribute(s,r,a,n,i);default:throw new Error(`Unexpected component type, "${e}".`)}}var ao=class extends Error{},nv=class extends ve{extensionName=_e;prereadTypes=[U.PRIMITIVE];prewriteTypes=[U.ACCESSOR];readDependencies=["draco3d.decoder"];writeDependencies=["draco3d.encoder"];static EXTENSION_NAME=_e;static EncoderMethod=ev;_decoderModule=null;_encoderModule=null;_encoderOptions={};install(t,e){return t==="draco3d.decoder"&&(this._decoderModule=e,Z0(this._decoderModule)),t==="draco3d.encoder"&&(this._encoderModule=e,tv(this._encoderModule)),this}setEncoderOptions(t){return this._encoderOptions=t,this}preread(t){if(!this._decoderModule)throw new Error(`[${_e}] Please install extension dependency, "draco3d.decoder".`);let e=this.document.getLogger(),s=t.jsonDoc,r=new Map;try{let a=s.json.meshes||[];for(let n of a)for(let i of n.primitives){if(!i.extensions||!i.extensions.KHR_draco_mesh_compression)continue;let o=i.extensions[_e],[c,l]=r.get(o.bufferView)||[];if(!l||!c){let d=s.json.bufferViews[o.bufferView],f=s.json.buffers[d.buffer],b=f.uri?s.resources[f.uri]:s.resources[zt],m=d.byteOffset||0,h=d.byteLength,u=ae.toView(b,m,h);c=new this._decoderModule.Decoder,l=Y0(c,u),r.set(o.bufferView,[c,l]),e.debug(`[${_e}] Decompressed ${u.byteLength} bytes.`)}for(let d in o.attributes){let f=t.jsonDoc.json.accessors[i.attributes[d]],b=c.GetAttributeByUniqueId(l,o.attributes[d]),m=Q0(c,l,b,f);t.accessors[i.attributes[d]].setArray(m)}i.indices!==void 0&&t.accessors[i.indices].setArray(J0(c,l))}}finally{for(let[a,n]of Array.from(r.values()))this._decoderModule.destroy(a),this._decoderModule.destroy(n)}return this}read(t){return this}prewrite(t,e){if(!this._encoderModule)throw new Error(`[${_e}] Please install extension dependency, "draco3d.encoder".`);let s=this.document.getLogger();s.debug(`[${_e}] Compression options: ${JSON.stringify(this._encoderOptions)}`);let r=iv(this.document),a=new Map,n="mesh";this._encoderOptions.quantizationVolume==="scene"&&(this.document.getRoot().listScenes().length!==1?s.warn(`[${_e}]: quantizationVolume=scene requires exactly 1 scene.`):n=gd(this.document.getRoot().listScenes().pop()));for(let i of Array.from(r.keys())){let o=r.get(i);if(!o)throw new Error("Unexpected primitive.");if(a.has(o)){a.set(o,a.get(o));continue}let c=i.getIndices(),l=t.jsonDoc.json.accessors,d;try{d=sv(i,{...this._encoderOptions,quantizationVolume:n})}catch(m){if(m instanceof ao){s.warn(`[${_e}]: ${m.message} Skipping primitive compression.`);continue}throw m}a.set(o,d);let f=t.createAccessorDef(c);f.count=d.numIndices,t.accessorIndexMap.set(c,l.length),l.push(f),d.numVertices>65534&&Z.getComponentSize(f.componentType)<=2?f.componentType=Z.ComponentType.UNSIGNED_INT:d.numVertices>254&&Z.getComponentSize(f.componentType)<=1&&(f.componentType=Z.ComponentType.UNSIGNED_SHORT);for(let m of i.listSemantics()){let h=i.getAttribute(m);if(d.attributeIDs[m]===void 0)continue;let u=t.createAccessorDef(h);u.count=d.numVertices,t.accessorIndexMap.set(h,l.length),l.push(u)}let b=i.getAttribute("POSITION").getBuffer()||this.document.getRoot().listBuffers()[0];t.otherBufferViews.has(b)||t.otherBufferViews.set(b,[]),t.otherBufferViews.get(b).push(d.data)}return s.debug(`[${_e}] Compressed ${r.size} primitives.`),t.extensionData[_e]={primitiveHashMap:r,primitiveEncodingMap:a},this}write(t){let e=t.extensionData[_e];for(let s of this.document.getRoot().listMeshes()){let r=t.jsonDoc.json.meshes[t.meshIndexMap.get(s)];for(let a=0;a<s.listPrimitives().length;a++){let n=s.listPrimitives()[a],i=r.primitives[a],o=e.primitiveHashMap.get(n);if(!o)continue;let c=e.primitiveEncodingMap.get(o);c&&(i.extensions=i.extensions||{},i.extensions[_e]={bufferView:t.otherBufferViewsIndexMap.get(c.data),attributes:c.attributeIDs})}}if(!e.primitiveHashMap.size){let s=t.jsonDoc.json;s.extensionsUsed=(s.extensionsUsed||[]).filter(r=>r!==_e),s.extensionsRequired=(s.extensionsRequired||[]).filter(r=>r!==_e)}return this}};function iv(t){let e=t.getLogger(),s=new Set,r=new Set,a=0,n=0;for(let f of t.getRoot().listMeshes())for(let b of f.listPrimitives())b.getIndices()?b.getMode()!==br.Mode.TRIANGLES?(r.add(b),n++):s.add(b):(r.add(b),a++);a>0&&e.warn(`[${_e}] Skipping Draco compression of ${a} non-indexed primitives.`),n>0&&e.warn(`[${_e}] Skipping Draco compression of ${n} non-TRIANGLES primitives.`);let i=t.getRoot().listAccessors(),o=new Map;for(let f=0;f<i.length;f++)o.set(i[f],f);let c=new Map,l=new Set,d=new Map;for(let f of Array.from(s)){let b=Vd(f,o);if(l.has(b)){d.set(f,b);continue}if(c.has(f.getIndices())){let m=f.getIndices(),h=m.clone();o.set(h,t.getRoot().listAccessors().length-1),f.swap(m,h)}for(let m of f.listAttributes())if(c.has(m)){let h=m.clone();o.set(h,t.getRoot().listAccessors().length-1),f.swap(m,h)}b=Vd(f,o),l.add(b),d.set(f,b),c.set(f.getIndices(),b);for(let m of f.listAttributes())c.set(m,b)}for(let f of Array.from(c.keys())){let b=new Set(f.listParents().map(m=>m.propertyType));if(b.size!==2||!b.has(U.PRIMITIVE)||!b.has(U.ROOT))throw new Error(`[${_e}] Compressed accessors must only be used as indices or vertex attributes.`)}for(let f of Array.from(s)){let b=d.get(f),m=f.getIndices();if(c.get(m)!==b||f.listAttributes().some(h=>c.get(h)!==b))throw new Error(`[${_e}] Draco primitives must share all, or no, accessors.`)}for(let f of Array.from(r)){let b=f.getIndices();if(c.has(b)||f.listAttributes().some(m=>c.has(m)))throw new Error(`[${_e}] Accessor cannot be shared by compressed and uncompressed primitives.`)}return d}function Vd(t,e){let s=[],r=t.getIndices();s.push(e.get(r));for(let a of t.listAttributes())s.push(e.get(a));return s.sort().join("|")}var Hd=class nu extends ne{static EXTENSION_NAME=Tt;static Type={POINT:"point",SPOT:"spot",DIRECTIONAL:"directional"};init(){this.extensionName=Tt,this.propertyType="Light",this.parentTypes=[U.NODE]}getDefaults(){return Object.assign(super.getDefaults(),{color:[1,1,1],intensity:1,type:nu.Type.POINT,range:null,innerConeAngle:0,outerConeAngle:Math.PI/4})}getColor(){return this.get("color")}setColor(e){return this.set("color",e)}getIntensity(){return this.get("intensity")}setIntensity(e){return this.set("intensity",e)}getType(){return this.get("type")}setType(e){return this.set("type",e)}getRange(){return this.get("range")}setRange(e){return this.set("range",e)}getInnerConeAngle(){return this.get("innerConeAngle")}setInnerConeAngle(e){return this.set("innerConeAngle",e)}getOuterConeAngle(){return this.get("outerConeAngle")}setOuterConeAngle(e){return this.set("outerConeAngle",e)}},ov=class extends ve{extensionName=Tt;static EXTENSION_NAME=Tt;createLight(t=""){return new Hd(this.document.getGraph(),t)}read(t){let e=t.jsonDoc;if(!e.json.extensions||!e.json.extensions.KHR_lights_punctual)return this;let s=(e.json.extensions.KHR_lights_punctual.lights||[]).map(r=>{let a=this.createLight().setName(r.name||"").setType(r.type);return r.extras&&a.setExtras(r.extras),r.color!==void 0&&a.setColor(r.color),r.intensity!==void 0&&a.setIntensity(r.intensity),r.range!==void 0&&a.setRange(r.range),r.spot?.innerConeAngle!==void 0&&a.setInnerConeAngle(r.spot.innerConeAngle),r.spot?.outerConeAngle!==void 0&&a.setOuterConeAngle(r.spot.outerConeAngle),a});return e.json.nodes.forEach((r,a)=>{if(!r.extensions||!r.extensions.KHR_lights_punctual)return;let n=r.extensions[Tt];t.nodes[a].setExtension(Tt,s[n.light])}),this}write(t){let e=t.jsonDoc;if(this.properties.size===0)return this;let s=[],r=new Map;for(let a of this.properties){let n=a,i=t.createPropertyDef(a);i.type=n.getType(),Te.eq(n.getColor(),[1,1,1])||(i.color=n.getColor()),n.getIntensity()!==1&&(i.intensity=n.getIntensity()),n.getRange()!=null&&(i.range=n.getRange()),n.getName()&&(i.name=n.getName()),n.getType()===Hd.Type.SPOT&&(i.spot={innerConeAngle:n.getInnerConeAngle(),outerConeAngle:n.getOuterConeAngle()}),s.push(i),r.set(n,s.length-1)}return this.document.getRoot().listNodes().forEach(a=>{let n=a.getExtension(Tt);if(n){let i=t.nodeIndexMap.get(a),o=e.json.nodes[i];o.extensions=o.extensions||{},o.extensions[Tt]={light:r.get(n)}}}),e.json.extensions=e.json.extensions||{},e.json.extensions[Tt]={lights:s},this}},{R:cv,G:lv,B:dv}=ut,uv=class extends ne{static EXTENSION_NAME=Vt;init(){this.extensionName=Vt,this.propertyType="Anisotropy",this.parentTypes=[U.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{anisotropyStrength:0,anisotropyRotation:0,anisotropyTexture:null,anisotropyTextureInfo:new Ee(this.graph,"anisotropyTextureInfo")})}getAnisotropyStrength(){return this.get("anisotropyStrength")}setAnisotropyStrength(t){return this.set("anisotropyStrength",t)}getAnisotropyRotation(){return this.get("anisotropyRotation")}setAnisotropyRotation(t){return this.set("anisotropyRotation",t)}getAnisotropyTexture(){return this.getRef("anisotropyTexture")}getAnisotropyTextureInfo(){return this.getRef("anisotropyTexture")?this.getRef("anisotropyTextureInfo"):null}setAnisotropyTexture(t){return this.setRef("anisotropyTexture",t,{channels:cv|lv|dv})}},fv=class extends ve{static EXTENSION_NAME=Vt;extensionName=Vt;prereadTypes=[U.MESH];prewriteTypes=[U.MESH];createAnisotropy(){return new uv(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_anisotropy){let i=this.createAnisotropy();t.materials[n].setExtension(Vt,i);let o=a.extensions[Vt];if(o.extras&&i.setExtras(o.extras),o.anisotropyStrength!==void 0&&i.setAnisotropyStrength(o.anisotropyStrength),o.anisotropyRotation!==void 0&&i.setAnisotropyRotation(o.anisotropyRotation),o.anisotropyTexture!==void 0){let c=o.anisotropyTexture,l=t.textures[r[c.index].source];i.setAnisotropyTexture(l),t.setTextureInfo(i.getAnisotropyTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(Vt);if(r){let a=t.materialIndexMap.get(s),n=e.json.materials[a],i=t.createPropertyDef(r);if(n.extensions=n.extensions||{},n.extensions[Vt]=i,r.getAnisotropyStrength()>0&&(i.anisotropyStrength=r.getAnisotropyStrength()),r.getAnisotropyRotation()!==0&&(i.anisotropyRotation=r.getAnisotropyRotation()),r.getAnisotropyTexture()){let o=r.getAnisotropyTexture(),c=r.getAnisotropyTextureInfo();i.anisotropyTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:qd,G:Wd,B:hv}=ut,pv=class extends ne{static EXTENSION_NAME=Ht;init(){this.extensionName=Ht,this.propertyType="Clearcoat",this.parentTypes=[U.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{clearcoatFactor:0,clearcoatTexture:null,clearcoatTextureInfo:new Ee(this.graph,"clearcoatTextureInfo"),clearcoatRoughnessFactor:0,clearcoatRoughnessTexture:null,clearcoatRoughnessTextureInfo:new Ee(this.graph,"clearcoatRoughnessTextureInfo"),clearcoatNormalScale:1,clearcoatNormalTexture:null,clearcoatNormalTextureInfo:new Ee(this.graph,"clearcoatNormalTextureInfo")})}getClearcoatFactor(){return this.get("clearcoatFactor")}setClearcoatFactor(t){return this.set("clearcoatFactor",t)}getClearcoatTexture(){return this.getRef("clearcoatTexture")}getClearcoatTextureInfo(){return this.getRef("clearcoatTexture")?this.getRef("clearcoatTextureInfo"):null}setClearcoatTexture(t){return this.setRef("clearcoatTexture",t,{channels:qd})}getClearcoatRoughnessFactor(){return this.get("clearcoatRoughnessFactor")}setClearcoatRoughnessFactor(t){return this.set("clearcoatRoughnessFactor",t)}getClearcoatRoughnessTexture(){return this.getRef("clearcoatRoughnessTexture")}getClearcoatRoughnessTextureInfo(){return this.getRef("clearcoatRoughnessTexture")?this.getRef("clearcoatRoughnessTextureInfo"):null}setClearcoatRoughnessTexture(t){return this.setRef("clearcoatRoughnessTexture",t,{channels:Wd})}getClearcoatNormalScale(){return this.get("clearcoatNormalScale")}setClearcoatNormalScale(t){return this.set("clearcoatNormalScale",t)}getClearcoatNormalTexture(){return this.getRef("clearcoatNormalTexture")}getClearcoatNormalTextureInfo(){return this.getRef("clearcoatNormalTexture")?this.getRef("clearcoatNormalTextureInfo"):null}setClearcoatNormalTexture(t){return this.setRef("clearcoatNormalTexture",t,{channels:qd|Wd|hv})}},bv=class extends ve{static EXTENSION_NAME=Ht;extensionName=Ht;prereadTypes=[U.MESH];prewriteTypes=[U.MESH];createClearcoat(){return new pv(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_clearcoat){let i=this.createClearcoat();t.materials[n].setExtension(Ht,i);let o=a.extensions[Ht];if(o.extras&&i.setExtras(o.extras),o.clearcoatFactor!==void 0&&i.setClearcoatFactor(o.clearcoatFactor),o.clearcoatRoughnessFactor!==void 0&&i.setClearcoatRoughnessFactor(o.clearcoatRoughnessFactor),o.clearcoatTexture!==void 0){let c=o.clearcoatTexture,l=t.textures[r[c.index].source];i.setClearcoatTexture(l),t.setTextureInfo(i.getClearcoatTextureInfo(),c)}if(o.clearcoatRoughnessTexture!==void 0){let c=o.clearcoatRoughnessTexture,l=t.textures[r[c.index].source];i.setClearcoatRoughnessTexture(l),t.setTextureInfo(i.getClearcoatRoughnessTextureInfo(),c)}if(o.clearcoatNormalTexture!==void 0){let c=o.clearcoatNormalTexture,l=t.textures[r[c.index].source];i.setClearcoatNormalTexture(l),t.setTextureInfo(i.getClearcoatNormalTextureInfo(),c),c.scale!==void 0&&i.setClearcoatNormalScale(c.scale)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(Ht);if(r){let a=t.materialIndexMap.get(s),n=e.json.materials[a],i=t.createPropertyDef(r);if(n.extensions=n.extensions||{},n.extensions[Ht]=i,i.clearcoatFactor=r.getClearcoatFactor(),i.clearcoatRoughnessFactor=r.getClearcoatRoughnessFactor(),r.getClearcoatTexture()){let o=r.getClearcoatTexture(),c=r.getClearcoatTextureInfo();i.clearcoatTexture=t.createTextureInfoDef(o,c)}if(r.getClearcoatRoughnessTexture()){let o=r.getClearcoatRoughnessTexture(),c=r.getClearcoatRoughnessTextureInfo();i.clearcoatRoughnessTexture=t.createTextureInfoDef(o,c)}if(r.getClearcoatNormalTexture()){let o=r.getClearcoatNormalTexture(),c=r.getClearcoatNormalTextureInfo();i.clearcoatNormalTexture=t.createTextureInfoDef(o,c),r.getClearcoatNormalScale()!==1&&(i.clearcoatNormalTexture.scale=r.getClearcoatNormalScale())}}}),this}},{R:gv,G:mv,B:yv,A:vv}=ut,wv=class extends ne{static EXTENSION_NAME=qt;init(){this.extensionName=qt,this.propertyType="DiffuseTransmission",this.parentTypes=[U.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{diffuseTransmissionFactor:0,diffuseTransmissionTexture:null,diffuseTransmissionTextureInfo:new Ee(this.graph,"diffuseTransmissionTextureInfo"),diffuseTransmissionColorFactor:[1,1,1],diffuseTransmissionColorTexture:null,diffuseTransmissionColorTextureInfo:new Ee(this.graph,"diffuseTransmissionColorTextureInfo")})}getDiffuseTransmissionFactor(){return this.get("diffuseTransmissionFactor")}setDiffuseTransmissionFactor(t){return this.set("diffuseTransmissionFactor",t)}getDiffuseTransmissionTexture(){return this.getRef("diffuseTransmissionTexture")}getDiffuseTransmissionTextureInfo(){return this.getRef("diffuseTransmissionTexture")?this.getRef("diffuseTransmissionTextureInfo"):null}setDiffuseTransmissionTexture(t){return this.setRef("diffuseTransmissionTexture",t,{channels:vv})}getDiffuseTransmissionColorFactor(){return this.get("diffuseTransmissionColorFactor")}setDiffuseTransmissionColorFactor(t){return this.set("diffuseTransmissionColorFactor",t)}getDiffuseTransmissionColorTexture(){return this.getRef("diffuseTransmissionColorTexture")}getDiffuseTransmissionColorTextureInfo(){return this.getRef("diffuseTransmissionColorTexture")?this.getRef("diffuseTransmissionColorTextureInfo"):null}setDiffuseTransmissionColorTexture(t){return this.setRef("diffuseTransmissionColorTexture",t,{channels:gv|mv|yv})}},xv=class extends ve{extensionName=qt;static EXTENSION_NAME=qt;createDiffuseTransmission(){return new wv(this.document.getGraph())}read(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_diffuse_transmission){let i=this.createDiffuseTransmission();t.materials[n].setExtension(qt,i);let o=a.extensions[qt];if(o.extras&&i.setExtras(o.extras),o.diffuseTransmissionFactor!==void 0&&i.setDiffuseTransmissionFactor(o.diffuseTransmissionFactor),o.diffuseTransmissionColorFactor!==void 0&&i.setDiffuseTransmissionColorFactor(o.diffuseTransmissionColorFactor),o.diffuseTransmissionTexture!==void 0){let c=o.diffuseTransmissionTexture,l=t.textures[r[c.index].source];i.setDiffuseTransmissionTexture(l),t.setTextureInfo(i.getDiffuseTransmissionTextureInfo(),c)}if(o.diffuseTransmissionColorTexture!==void 0){let c=o.diffuseTransmissionColorTexture,l=t.textures[r[c.index].source];i.setDiffuseTransmissionColorTexture(l),t.setTextureInfo(i.getDiffuseTransmissionColorTextureInfo(),c)}}}),this}write(t){let e=t.jsonDoc;for(let s of this.document.getRoot().listMaterials()){let r=s.getExtension(qt);if(!r)continue;let a=t.materialIndexMap.get(s),n=e.json.materials[a],i=t.createPropertyDef(r);if(n.extensions=n.extensions||{},n.extensions[qt]=i,i.diffuseTransmissionFactor=r.getDiffuseTransmissionFactor(),i.diffuseTransmissionColorFactor=r.getDiffuseTransmissionColorFactor(),r.getDiffuseTransmissionTexture()){let o=r.getDiffuseTransmissionTexture(),c=r.getDiffuseTransmissionTextureInfo();i.diffuseTransmissionTexture=t.createTextureInfoDef(o,c)}if(r.getDiffuseTransmissionColorTexture()){let o=r.getDiffuseTransmissionColorTexture(),c=r.getDiffuseTransmissionColorTextureInfo();i.diffuseTransmissionColorTexture=t.createTextureInfoDef(o,c)}}return this}},Mv=class extends ne{static EXTENSION_NAME=Wt;init(){this.extensionName=Wt,this.propertyType="Dispersion",this.parentTypes=[U.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{dispersion:0})}getDispersion(){return this.get("dispersion")}setDispersion(t){return this.set("dispersion",t)}},kv=class extends ve{static EXTENSION_NAME=Wt;extensionName=Wt;prereadTypes=[U.MESH];prewriteTypes=[U.MESH];createDispersion(){return new Mv(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){return(t.jsonDoc.json.materials||[]).forEach((e,s)=>{if(e.extensions&&e.extensions.KHR_materials_dispersion){let r=this.createDispersion();t.materials[s].setExtension(Wt,r);let a=e.extensions[Wt];a.extras&&r.setExtras(a.extras),a.dispersion!==void 0&&r.setDispersion(a.dispersion)}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(Wt);if(r){let a=t.materialIndexMap.get(s),n=e.json.materials[a],i=t.createPropertyDef(r);n.extensions=n.extensions||{},n.extensions[Wt]=i,i.dispersion=r.getDispersion()}}),this}},Sv=class extends ne{static EXTENSION_NAME=Xt;init(){this.extensionName=Xt,this.propertyType="EmissiveStrength",this.parentTypes=[U.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{emissiveStrength:1})}getEmissiveStrength(){return this.get("emissiveStrength")}setEmissiveStrength(t){return this.set("emissiveStrength",t)}},Ev=class extends ve{static EXTENSION_NAME=Xt;extensionName=Xt;prereadTypes=[U.MESH];prewriteTypes=[U.MESH];createEmissiveStrength(){return new Sv(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){return(t.jsonDoc.json.materials||[]).forEach((e,s)=>{if(e.extensions&&e.extensions.KHR_materials_emissive_strength){let r=this.createEmissiveStrength();t.materials[s].setExtension(Xt,r);let a=e.extensions[Xt];a.extras&&r.setExtras(a.extras),a.emissiveStrength!==void 0&&r.setEmissiveStrength(a.emissiveStrength)}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(Xt);if(r){let a=t.materialIndexMap.get(s),n=e.json.materials[a],i=t.createPropertyDef(r);n.extensions=n.extensions||{},n.extensions[Xt]=i,i.emissiveStrength=r.getEmissiveStrength()}}),this}},Av=class extends ne{static EXTENSION_NAME=$t;init(){this.extensionName=$t,this.propertyType="IOR",this.parentTypes=[U.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{ior:1.5})}getIOR(){return this.get("ior")}setIOR(t){return this.set("ior",t)}},Tv=class extends ve{static EXTENSION_NAME=$t;extensionName=$t;prereadTypes=[U.MESH];prewriteTypes=[U.MESH];createIOR(){return new Av(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){return(t.jsonDoc.json.materials||[]).forEach((e,s)=>{if(e.extensions&&e.extensions.KHR_materials_ior){let r=this.createIOR();t.materials[s].setExtension($t,r);let a=e.extensions[$t];a.extras&&r.setExtras(a.extras),a.ior!==void 0&&r.setIOR(a.ior)}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension($t);if(r){let a=t.materialIndexMap.get(s),n=e.json.materials[a],i=t.createPropertyDef(r);n.extensions=n.extensions||{},n.extensions[$t]=i,i.ior=r.getIOR()}}),this}},{R:Iv,G:_v}=ut,Rv=class extends ne{static EXTENSION_NAME=Yt;init(){this.extensionName=Yt,this.propertyType="Iridescence",this.parentTypes=[U.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{iridescenceFactor:0,iridescenceTexture:null,iridescenceTextureInfo:new Ee(this.graph,"iridescenceTextureInfo"),iridescenceIOR:1.3,iridescenceThicknessMinimum:100,iridescenceThicknessMaximum:400,iridescenceThicknessTexture:null,iridescenceThicknessTextureInfo:new Ee(this.graph,"iridescenceThicknessTextureInfo")})}getIridescenceFactor(){return this.get("iridescenceFactor")}setIridescenceFactor(t){return this.set("iridescenceFactor",t)}getIridescenceTexture(){return this.getRef("iridescenceTexture")}getIridescenceTextureInfo(){return this.getRef("iridescenceTexture")?this.getRef("iridescenceTextureInfo"):null}setIridescenceTexture(t){return this.setRef("iridescenceTexture",t,{channels:Iv})}getIridescenceIOR(){return this.get("iridescenceIOR")}setIridescenceIOR(t){return this.set("iridescenceIOR",t)}getIridescenceThicknessMinimum(){return this.get("iridescenceThicknessMinimum")}setIridescenceThicknessMinimum(t){return this.set("iridescenceThicknessMinimum",t)}getIridescenceThicknessMaximum(){return this.get("iridescenceThicknessMaximum")}setIridescenceThicknessMaximum(t){return this.set("iridescenceThicknessMaximum",t)}getIridescenceThicknessTexture(){return this.getRef("iridescenceThicknessTexture")}getIridescenceThicknessTextureInfo(){return this.getRef("iridescenceThicknessTexture")?this.getRef("iridescenceThicknessTextureInfo"):null}setIridescenceThicknessTexture(t){return this.setRef("iridescenceThicknessTexture",t,{channels:_v})}},Nv=class extends ve{static EXTENSION_NAME=Yt;extensionName=Yt;prereadTypes=[U.MESH];prewriteTypes=[U.MESH];createIridescence(){return new Rv(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_iridescence){let i=this.createIridescence();t.materials[n].setExtension(Yt,i);let o=a.extensions[Yt];if(o.extras&&i.setExtras(o.extras),o.iridescenceFactor!==void 0&&i.setIridescenceFactor(o.iridescenceFactor),o.iridescenceIor!==void 0&&i.setIridescenceIOR(o.iridescenceIor),o.iridescenceThicknessMinimum!==void 0&&i.setIridescenceThicknessMinimum(o.iridescenceThicknessMinimum),o.iridescenceThicknessMaximum!==void 0&&i.setIridescenceThicknessMaximum(o.iridescenceThicknessMaximum),o.iridescenceTexture!==void 0){let c=o.iridescenceTexture,l=t.textures[r[c.index].source];i.setIridescenceTexture(l),t.setTextureInfo(i.getIridescenceTextureInfo(),c)}if(o.iridescenceThicknessTexture!==void 0){let c=o.iridescenceThicknessTexture,l=t.textures[r[c.index].source];i.setIridescenceThicknessTexture(l),t.setTextureInfo(i.getIridescenceThicknessTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(Yt);if(r){let a=t.materialIndexMap.get(s),n=e.json.materials[a],i=t.createPropertyDef(r);if(n.extensions=n.extensions||{},n.extensions[Yt]=i,r.getIridescenceFactor()>0&&(i.iridescenceFactor=r.getIridescenceFactor()),r.getIridescenceIOR()!==1.3&&(i.iridescenceIor=r.getIridescenceIOR()),r.getIridescenceThicknessMinimum()!==100&&(i.iridescenceThicknessMinimum=r.getIridescenceThicknessMinimum()),r.getIridescenceThicknessMaximum()!==400&&(i.iridescenceThicknessMaximum=r.getIridescenceThicknessMaximum()),r.getIridescenceTexture()){let o=r.getIridescenceTexture(),c=r.getIridescenceTextureInfo();i.iridescenceTexture=t.createTextureInfoDef(o,c)}if(r.getIridescenceThicknessTexture()){let o=r.getIridescenceThicknessTexture(),c=r.getIridescenceThicknessTextureInfo();i.iridescenceThicknessTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:Xd,G:$d,B:Yd,A:Jd}=ut,Cv=class extends ne{static EXTENSION_NAME=Jt;init(){this.extensionName=Jt,this.propertyType="PBRSpecularGlossiness",this.parentTypes=[U.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{diffuseFactor:[1,1,1,1],diffuseTexture:null,diffuseTextureInfo:new Ee(this.graph,"diffuseTextureInfo"),specularFactor:[1,1,1],glossinessFactor:1,specularGlossinessTexture:null,specularGlossinessTextureInfo:new Ee(this.graph,"specularGlossinessTextureInfo")})}getDiffuseFactor(){return this.get("diffuseFactor")}setDiffuseFactor(t){return this.set("diffuseFactor",t)}getDiffuseTexture(){return this.getRef("diffuseTexture")}getDiffuseTextureInfo(){return this.getRef("diffuseTexture")?this.getRef("diffuseTextureInfo"):null}setDiffuseTexture(t){return this.setRef("diffuseTexture",t,{channels:Xd|$d|Yd|Jd,isColor:!0})}getSpecularFactor(){return this.get("specularFactor")}setSpecularFactor(t){return this.set("specularFactor",t)}getGlossinessFactor(){return this.get("glossinessFactor")}setGlossinessFactor(t){return this.set("glossinessFactor",t)}getSpecularGlossinessTexture(){return this.getRef("specularGlossinessTexture")}getSpecularGlossinessTextureInfo(){return this.getRef("specularGlossinessTexture")?this.getRef("specularGlossinessTextureInfo"):null}setSpecularGlossinessTexture(t){return this.setRef("specularGlossinessTexture",t,{channels:Xd|$d|Yd|Jd})}},Bv=class extends ve{static EXTENSION_NAME=Jt;extensionName=Jt;prereadTypes=[U.MESH];prewriteTypes=[U.MESH];createPBRSpecularGlossiness(){return new Cv(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_pbrSpecularGlossiness){let i=this.createPBRSpecularGlossiness();t.materials[n].setExtension(Jt,i);let o=a.extensions[Jt];if(o.extras&&i.setExtras(o.extras),o.diffuseFactor!==void 0&&i.setDiffuseFactor(o.diffuseFactor),o.specularFactor!==void 0&&i.setSpecularFactor(o.specularFactor),o.glossinessFactor!==void 0&&i.setGlossinessFactor(o.glossinessFactor),o.diffuseTexture!==void 0){let c=o.diffuseTexture,l=t.textures[r[c.index].source];i.setDiffuseTexture(l),t.setTextureInfo(i.getDiffuseTextureInfo(),c)}if(o.specularGlossinessTexture!==void 0){let c=o.specularGlossinessTexture,l=t.textures[r[c.index].source];i.setSpecularGlossinessTexture(l),t.setTextureInfo(i.getSpecularGlossinessTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(Jt);if(r){let a=t.materialIndexMap.get(s),n=e.json.materials[a],i=t.createPropertyDef(r);if(n.extensions=n.extensions||{},n.extensions[Jt]=i,i.diffuseFactor=r.getDiffuseFactor(),i.specularFactor=r.getSpecularFactor(),i.glossinessFactor=r.getGlossinessFactor(),r.getDiffuseTexture()){let o=r.getDiffuseTexture(),c=r.getDiffuseTextureInfo();i.diffuseTexture=t.createTextureInfoDef(o,c)}if(r.getSpecularGlossinessTexture()){let o=r.getSpecularGlossinessTexture(),c=r.getSpecularGlossinessTextureInfo();i.specularGlossinessTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:Ov,G:Pv,B:Fv,A:Lv}=ut,jv=class extends ne{static EXTENSION_NAME=Qt;init(){this.extensionName=Qt,this.propertyType="Sheen",this.parentTypes=[U.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{sheenColorFactor:[0,0,0],sheenColorTexture:null,sheenColorTextureInfo:new Ee(this.graph,"sheenColorTextureInfo"),sheenRoughnessFactor:0,sheenRoughnessTexture:null,sheenRoughnessTextureInfo:new Ee(this.graph,"sheenRoughnessTextureInfo")})}getSheenColorFactor(){return this.get("sheenColorFactor")}setSheenColorFactor(t){return this.set("sheenColorFactor",t)}getSheenColorTexture(){return this.getRef("sheenColorTexture")}getSheenColorTextureInfo(){return this.getRef("sheenColorTexture")?this.getRef("sheenColorTextureInfo"):null}setSheenColorTexture(t){return this.setRef("sheenColorTexture",t,{channels:Ov|Pv|Fv,isColor:!0})}getSheenRoughnessFactor(){return this.get("sheenRoughnessFactor")}setSheenRoughnessFactor(t){return this.set("sheenRoughnessFactor",t)}getSheenRoughnessTexture(){return this.getRef("sheenRoughnessTexture")}getSheenRoughnessTextureInfo(){return this.getRef("sheenRoughnessTexture")?this.getRef("sheenRoughnessTextureInfo"):null}setSheenRoughnessTexture(t){return this.setRef("sheenRoughnessTexture",t,{channels:Lv})}},Dv=class extends ve{static EXTENSION_NAME=Qt;extensionName=Qt;prereadTypes=[U.MESH];prewriteTypes=[U.MESH];createSheen(){return new jv(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_sheen){let i=this.createSheen();t.materials[n].setExtension(Qt,i);let o=a.extensions[Qt];if(o.extras&&i.setExtras(o.extras),o.sheenColorFactor!==void 0&&i.setSheenColorFactor(o.sheenColorFactor),o.sheenRoughnessFactor!==void 0&&i.setSheenRoughnessFactor(o.sheenRoughnessFactor),o.sheenColorTexture!==void 0){let c=o.sheenColorTexture,l=t.textures[r[c.index].source];i.setSheenColorTexture(l),t.setTextureInfo(i.getSheenColorTextureInfo(),c)}if(o.sheenRoughnessTexture!==void 0){let c=o.sheenRoughnessTexture,l=t.textures[r[c.index].source];i.setSheenRoughnessTexture(l),t.setTextureInfo(i.getSheenRoughnessTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(Qt);if(r){let a=t.materialIndexMap.get(s),n=e.json.materials[a],i=t.createPropertyDef(r);if(n.extensions=n.extensions||{},n.extensions[Qt]=i,i.sheenColorFactor=r.getSheenColorFactor(),i.sheenRoughnessFactor=r.getSheenRoughnessFactor(),r.getSheenColorTexture()){let o=r.getSheenColorTexture(),c=r.getSheenColorTextureInfo();i.sheenColorTexture=t.createTextureInfoDef(o,c)}if(r.getSheenRoughnessTexture()){let o=r.getSheenRoughnessTexture(),c=r.getSheenRoughnessTextureInfo();i.sheenRoughnessTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:Uv,G:zv,B:Gv,A:Kv}=ut,Vv=class extends ne{static EXTENSION_NAME=Zt;init(){this.extensionName=Zt,this.propertyType="Specular",this.parentTypes=[U.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{specularFactor:1,specularTexture:null,specularTextureInfo:new Ee(this.graph,"specularTextureInfo"),specularColorFactor:[1,1,1],specularColorTexture:null,specularColorTextureInfo:new Ee(this.graph,"specularColorTextureInfo")})}getSpecularFactor(){return this.get("specularFactor")}setSpecularFactor(t){return this.set("specularFactor",t)}getSpecularColorFactor(){return this.get("specularColorFactor")}setSpecularColorFactor(t){return this.set("specularColorFactor",t)}getSpecularTexture(){return this.getRef("specularTexture")}getSpecularTextureInfo(){return this.getRef("specularTexture")?this.getRef("specularTextureInfo"):null}setSpecularTexture(t){return this.setRef("specularTexture",t,{channels:Kv})}getSpecularColorTexture(){return this.getRef("specularColorTexture")}getSpecularColorTextureInfo(){return this.getRef("specularColorTexture")?this.getRef("specularColorTextureInfo"):null}setSpecularColorTexture(t){return this.setRef("specularColorTexture",t,{channels:Uv|zv|Gv,isColor:!0})}},Hv=class extends ve{static EXTENSION_NAME=Zt;extensionName=Zt;prereadTypes=[U.MESH];prewriteTypes=[U.MESH];createSpecular(){return new Vv(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_specular){let i=this.createSpecular();t.materials[n].setExtension(Zt,i);let o=a.extensions[Zt];if(o.extras&&i.setExtras(o.extras),o.specularFactor!==void 0&&i.setSpecularFactor(o.specularFactor),o.specularColorFactor!==void 0&&i.setSpecularColorFactor(o.specularColorFactor),o.specularTexture!==void 0){let c=o.specularTexture,l=t.textures[r[c.index].source];i.setSpecularTexture(l),t.setTextureInfo(i.getSpecularTextureInfo(),c)}if(o.specularColorTexture!==void 0){let c=o.specularColorTexture,l=t.textures[r[c.index].source];i.setSpecularColorTexture(l),t.setTextureInfo(i.getSpecularColorTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(Zt);if(r){let a=t.materialIndexMap.get(s),n=e.json.materials[a],i=t.createPropertyDef(r);if(n.extensions=n.extensions||{},n.extensions[Zt]=i,r.getSpecularFactor()!==1&&(i.specularFactor=r.getSpecularFactor()),Te.eq(r.getSpecularColorFactor(),[1,1,1])||(i.specularColorFactor=r.getSpecularColorFactor()),r.getSpecularTexture()){let o=r.getSpecularTexture(),c=r.getSpecularTextureInfo();i.specularTexture=t.createTextureInfoDef(o,c)}if(r.getSpecularColorTexture()){let o=r.getSpecularColorTexture(),c=r.getSpecularColorTextureInfo();i.specularColorTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:qv}=ut,Wv=class extends ne{static EXTENSION_NAME=es;init(){this.extensionName=es,this.propertyType="Transmission",this.parentTypes=[U.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{transmissionFactor:0,transmissionTexture:null,transmissionTextureInfo:new Ee(this.graph,"transmissionTextureInfo")})}getTransmissionFactor(){return this.get("transmissionFactor")}setTransmissionFactor(t){return this.set("transmissionFactor",t)}getTransmissionTexture(){return this.getRef("transmissionTexture")}getTransmissionTextureInfo(){return this.getRef("transmissionTexture")?this.getRef("transmissionTextureInfo"):null}setTransmissionTexture(t){return this.setRef("transmissionTexture",t,{channels:qv})}},Xv=class extends ve{static EXTENSION_NAME=es;extensionName=es;prereadTypes=[U.MESH];prewriteTypes=[U.MESH];createTransmission(){return new Wv(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_transmission){let i=this.createTransmission();t.materials[n].setExtension(es,i);let o=a.extensions[es];if(o.extras&&i.setExtras(o.extras),o.transmissionFactor!==void 0&&i.setTransmissionFactor(o.transmissionFactor),o.transmissionTexture!==void 0){let c=o.transmissionTexture,l=t.textures[r[c.index].source];i.setTransmissionTexture(l),t.setTextureInfo(i.getTransmissionTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(es);if(r){let a=t.materialIndexMap.get(s),n=e.json.materials[a],i=t.createPropertyDef(r);if(n.extensions=n.extensions||{},n.extensions[es]=i,i.transmissionFactor=r.getTransmissionFactor(),r.getTransmissionTexture()){let o=r.getTransmissionTexture(),c=r.getTransmissionTextureInfo();i.transmissionTexture=t.createTextureInfoDef(o,c)}}}),this}},$v=class extends ne{static EXTENSION_NAME=Os;init(){this.extensionName=Os,this.propertyType="Unlit",this.parentTypes=[U.MATERIAL]}},Yv=class extends ve{static EXTENSION_NAME=Os;extensionName=Os;prereadTypes=[U.MESH];prewriteTypes=[U.MESH];createUnlit(){return new $v(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){return(t.jsonDoc.json.materials||[]).forEach((e,s)=>{e.extensions&&e.extensions.KHR_materials_unlit&&t.materials[s].setExtension(Os,this.createUnlit())}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{if(s.getExtension("KHR_materials_unlit")){let r=t.materialIndexMap.get(s),a=e.json.materials[r];a.extensions=a.extensions||{},a.extensions[Os]={}}}),this}},Jv=class extends ne{static EXTENSION_NAME=at;init(){this.extensionName=at,this.propertyType="Mapping",this.parentTypes=["MappingList"]}getDefaults(){return Object.assign(super.getDefaults(),{material:null,variants:new xe})}getMaterial(){return this.getRef("material")}setMaterial(t){return this.setRef("material",t)}addVariant(t){return this.addRef("variants",t)}removeVariant(t){return this.removeRef("variants",t)}listVariants(){return this.listRefs("variants")}},Qv=class extends ne{static EXTENSION_NAME=at;init(){this.extensionName=at,this.propertyType="MappingList",this.parentTypes=[U.PRIMITIVE]}getDefaults(){return Object.assign(super.getDefaults(),{mappings:new xe})}addMapping(t){return this.addRef("mappings",t)}removeMapping(t){return this.removeRef("mappings",t)}listMappings(){return this.listRefs("mappings")}},Qd=class extends ne{static EXTENSION_NAME=at;init(){this.extensionName=at,this.propertyType="Variant",this.parentTypes=["MappingList"]}},Zv=class extends ve{extensionName=at;static EXTENSION_NAME=at;createMappingList(){return new Qv(this.document.getGraph())}createVariant(t=""){return new Qd(this.document.getGraph(),t)}createMapping(){return new Jv(this.document.getGraph())}listVariants(){return Array.from(this.properties).filter(t=>t instanceof Qd)}read(t){let e=t.jsonDoc;if(!e.json.extensions||!e.json.extensions.KHR_materials_variants)return this;let s=(e.json.extensions.KHR_materials_variants.variants||[]).map(r=>this.createVariant().setName(r.name||""));return(e.json.meshes||[]).forEach((r,a)=>{let n=t.meshes[a];(r.primitives||[]).forEach((i,o)=>{if(!i.extensions||!i.extensions.KHR_materials_variants)return;let c=this.createMappingList(),l=i.extensions[at];for(let d of l.mappings){let f=this.createMapping();d.material!==void 0&&f.setMaterial(t.materials[d.material]);for(let b of d.variants||[])f.addVariant(s[b]);c.addMapping(f)}n.listPrimitives()[o].setExtension(at,c)})}),this}write(t){let e=t.jsonDoc,s=this.listVariants();if(!s.length)return this;let r=[],a=new Map;for(let n of s)a.set(n,r.length),r.push(t.createPropertyDef(n));for(let n of this.document.getRoot().listMeshes()){let i=t.meshIndexMap.get(n);n.listPrimitives().forEach((o,c)=>{let l=o.getExtension(at);if(!l)return;let d=t.jsonDoc.json.meshes[i].primitives[c],f=l.listMappings().map(b=>{let m=t.createPropertyDef(b),h=b.getMaterial();return h&&(m.material=t.materialIndexMap.get(h)),m.variants=b.listVariants().map(u=>a.get(u)),m});d.extensions=d.extensions||{},d.extensions[at]={mappings:f}})}return e.json.extensions=e.json.extensions||{},e.json.extensions[at]={variants:r},this}},{G:ew}=ut,tw=class extends ne{static EXTENSION_NAME=ts;init(){this.extensionName=ts,this.propertyType="Volume",this.parentTypes=[U.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{thicknessFactor:0,thicknessTexture:null,thicknessTextureInfo:new Ee(this.graph,"thicknessTexture"),attenuationDistance:1/0,attenuationColor:[1,1,1]})}getThicknessFactor(){return this.get("thicknessFactor")}setThicknessFactor(t){return this.set("thicknessFactor",t)}getThicknessTexture(){return this.getRef("thicknessTexture")}getThicknessTextureInfo(){return this.getRef("thicknessTexture")?this.getRef("thicknessTextureInfo"):null}setThicknessTexture(t){return this.setRef("thicknessTexture",t,{channels:ew})}getAttenuationDistance(){return this.get("attenuationDistance")}setAttenuationDistance(t){return this.set("attenuationDistance",t)}getAttenuationColor(){return this.get("attenuationColor")}setAttenuationColor(t){return this.set("attenuationColor",t)}},sw=class extends ve{static EXTENSION_NAME=ts;extensionName=ts;prereadTypes=[U.MESH];prewriteTypes=[U.MESH];createVolume(){return new tw(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_volume){let i=this.createVolume();t.materials[n].setExtension(ts,i);let o=a.extensions[ts];if(o.extras&&i.setExtras(o.extras),o.thicknessFactor!==void 0&&i.setThicknessFactor(o.thicknessFactor),o.attenuationDistance!==void 0&&i.setAttenuationDistance(o.attenuationDistance),o.attenuationColor!==void 0&&i.setAttenuationColor(o.attenuationColor),o.thicknessTexture!==void 0){let c=o.thicknessTexture,l=t.textures[r[c.index].source];i.setThicknessTexture(l),t.setTextureInfo(i.getThicknessTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(ts);if(r){let a=t.materialIndexMap.get(s),n=e.json.materials[a],i=t.createPropertyDef(r);if(n.extensions=n.extensions||{},n.extensions[ts]=i,r.getThicknessFactor()>0&&(i.thicknessFactor=r.getThicknessFactor()),Number.isFinite(r.getAttenuationDistance())&&(i.attenuationDistance=r.getAttenuationDistance()),Te.eq(r.getAttenuationColor(),[1,1,1])||(i.attenuationColor=r.getAttenuationColor()),r.getThicknessTexture()){let o=r.getThicknessTexture(),c=r.getThicknessTextureInfo();i.thicknessTexture=t.createTextureInfoDef(o,c)}}}),this}},rw=class extends ve{extensionName=Pd;static EXTENSION_NAME=Pd;read(t){return this}write(t){return this}},oo=class extends ve{extensionName=Fd;static EXTENSION_NAME=Fd;read(t){return this}write(t){return this}},aw=class extends ne{static EXTENSION_NAME=ss;init(){this.extensionName=ss,this.propertyType="Visibility",this.parentTypes=[U.NODE]}getDefaults(){return Object.assign(super.getDefaults(),{visible:!0})}getVisible(){return this.get("visible")}setVisible(t){return this.set("visible",t)}},nw=class extends ve{static EXTENSION_NAME=ss;extensionName=ss;createVisibility(){return new aw(this.document.getGraph())}read(t){return(t.jsonDoc.json.nodes||[]).forEach((e,s)=>{if(e.extensions&&e.extensions.KHR_node_visibility){let r=this.createVisibility();t.nodes[s].setExtension(ss,r);let a=e.extensions[ss];a.visible!==void 0&&r.setVisible(a.visible)}}),this}write(t){let e=t.jsonDoc;for(let s of this.document.getRoot().listNodes()){let r=s.getExtension(ss);if(!r)continue;let a=t.nodeIndexMap.get(s),n=e.json.nodes[a];n.extensions=n.extensions||{},n.extensions[ss]={visible:r.getVisible()}}return this}};function iw(t){return t.vkFormat>0&&t.vkFormat<=123}function Zd(t){let e=t.vkFormat===1000066e3&&t.dataFormatDescriptor[0].colorModel===167;return t.vkFormat===0||e}var ow=class{match(t){return t[0]===171&&t[1]===75&&t[2]===84&&t[3]===88&&t[4]===32&&t[5]===50&&t[6]===48&&t[7]===187&&t[8]===13&&t[9]===10&&t[10]===26&&t[11]===10}getSize(t){let e=Ua(t);return[e.pixelWidth,e.pixelHeight]}getChannels(t){let e=Ua(t),s=e.dataFormatDescriptor[0];if(iw(e))return s.samples.length;if(Zd(e))switch(s.colorModel){case 163:return s.samples.length===2&&(s.samples[1].channelType&15)===15?4:3;case 166:return(s.samples[0].channelType&15)===3?4:3;default:throw new Error(`Unexpected KTX2 colorModel, "${s.colorModel}".`)}throw new Error(`Unexpected KTX2 vkFormat, "${e.vkFormat}".`)}getVRAMByteLength(t){let e=Ua(t),s=0;if(Zd(e)){let r=this.getChannels(t)>3;for(let a=0;a<e.levels.length;a++){let n=e.levels[a];if(n.uncompressedByteLength)s+=n.uncompressedByteLength;else{let i=Math.max(1,Math.floor(e.pixelWidth/Math.pow(2,a))),o=Math.max(1,Math.floor(e.pixelHeight/Math.pow(2,a))),c=r?16:8;s+=i/4*(o/4)*c}}}else for(let r of e.levels)e.supercompressionScheme===0?s+=r.levelData.byteLength:s+=r.uncompressedByteLength;return s}},cw=class extends ve{static EXTENSION_NAME=Ka;extensionName=Ka;prereadTypes=[U.TEXTURE];static register(){mt.registerFormat("image/ktx2",new ow)}preread(t){return t.jsonDoc.json.textures&&t.jsonDoc.json.textures.forEach(e=>{e.extensions&&e.extensions.KHR_texture_basisu&&(e.source=e.extensions[Ka].source)}),this}read(t){return this}write(t){let e=t.jsonDoc;return this.document.getRoot().listTextures().forEach(s=>{if(s.getMimeType()==="image/ktx2"){let r=t.imageIndexMap.get(s);e.json.textures.forEach(a=>{a.source===r&&(a.extensions=a.extensions||{},a.extensions[Ka]={source:a.source},delete a.source)})}}),this}},lw=class extends ne{static EXTENSION_NAME=rs;init(){this.extensionName=rs,this.propertyType="Transform",this.parentTypes=[U.TEXTURE_INFO]}getDefaults(){return Object.assign(super.getDefaults(),{offset:[0,0],rotation:0,scale:[1,1],texCoord:null})}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getRotation(){return this.get("rotation")}setRotation(t){return this.set("rotation",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getTexCoord(){return this.get("texCoord")}setTexCoord(t){return this.set("texCoord",t)}},dw=class extends ve{extensionName=rs;static EXTENSION_NAME=rs;createTransform(){return new lw(this.document.getGraph())}read(t){for(let[e,s]of Array.from(t.textureInfos.entries())){if(!s.extensions||!s.extensions.KHR_texture_transform)continue;let r=this.createTransform(),a=s.extensions[rs];a.offset!==void 0&&r.setOffset(a.offset),a.rotation!==void 0&&r.setRotation(a.rotation),a.scale!==void 0&&r.setScale(a.scale),a.texCoord!==void 0&&r.setTexCoord(a.texCoord),e.setExtension(rs,r)}return this}write(t){let e=Array.from(t.textureInfoDefMap.entries());for(let[s,r]of e){let a=s.getExtension(rs);if(!a)continue;r.extensions=r.extensions||{};let n={},i=Te.eq;i(a.getOffset(),[0,0])||(n.offset=a.getOffset()),a.getRotation()!==0&&(n.rotation=a.getRotation()),i(a.getScale(),[1,1])||(n.scale=a.getScale()),a.getTexCoord()!=null&&(n.texCoord=a.getTexCoord()),r.extensions[rs]=n}return this}},uw=[U.ROOT,U.SCENE,U.NODE,U.MESH,U.MATERIAL,U.TEXTURE,U.ANIMATION],fw=class extends ne{static EXTENSION_NAME=ft;init(){this.extensionName=ft,this.propertyType="Packet",this.parentTypes=uw}getDefaults(){return Object.assign(super.getDefaults(),{context:{},properties:{}})}getContext(){return this.get("context")}setContext(t){return this.set("context",{...t})}listProperties(){return Object.keys(this.get("properties"))}getProperty(t){let e=this.get("properties");return t in e?e[t]:null}setProperty(t,e){this._assertContext(t);let s={...this.get("properties")};return e?s[t]=e:delete s[t],this.set("properties",s)}toJSONLD(){return{"@context":to(this.get("context")),...to(this.get("properties"))}}fromJSONLD(t){t=to(t);let e=t["@context"];return e&&this.set("context",e),delete t["@context"],this.set("properties",t)}_assertContext(t){if(!(t.split(":")[0]in this.get("context")))throw new Error(`${ft}: Missing context for term, "${t}".`)}};function to(t){return JSON.parse(JSON.stringify(t))}var hw=class extends ve{extensionName=ft;static EXTENSION_NAME=ft;createPacket(){return new fw(this.document.getGraph())}listPackets(){return Array.from(this.properties)}read(t){let e=t.jsonDoc.json.extensions?.[ft];if(!e||!e.packets)return this;let s=t.jsonDoc.json,r=this.document.getRoot(),a=e.packets.map(o=>this.createPacket().fromJSONLD(o)),n=[[s.asset],s.scenes,s.nodes,s.meshes,s.materials,s.images,s.animations],i=[[r],r.listScenes(),r.listNodes(),r.listMeshes(),r.listMaterials(),r.listTextures(),r.listAnimations()];for(let o=0;o<n.length;o++){let c=n[o]||[];for(let l=0;l<c.length;l++){let d=c[l];if(d.extensions&&d.extensions.KHR_xmp_json_ld){let f=d.extensions[ft];i[o][l].setExtension(ft,a[f.packet])}}}return this}write(t){let{json:e}=t.jsonDoc,s=[];for(let r of this.properties){s.push(r.toJSONLD());for(let a of r.listParents()){let n;switch(a.propertyType){case U.ROOT:n=e.asset;break;case U.SCENE:n=e.scenes[t.sceneIndexMap.get(a)];break;case U.NODE:n=e.nodes[t.nodeIndexMap.get(a)];break;case U.MESH:n=e.meshes[t.meshIndexMap.get(a)];break;case U.MATERIAL:n=e.materials[t.materialIndexMap.get(a)];break;case U.TEXTURE:n=e.images[t.imageIndexMap.get(a)];break;case U.ANIMATION:n=e.animations[t.animationIndexMap.get(a)];break;default:n=null,this.document.getLogger().warn(`[${ft}]: Unsupported parent property, "${a.propertyType}"`);break}n&&(n.extensions=n.extensions||{},n.extensions[ft]={packet:s.length-1})}}return s.length>0&&(e.extensions=e.extensions||{},e.extensions[ft]={packets:s}),this}},pw=[X0,$0,nv,ov,fv,bv,xv,kv,Ev,Tv,Nv,Bv,Hv,Dv,Xv,Yv,Zv,sw,rw,oo,nw,cw,dw,hw],rA=[Wy,no,io,y0,H0,W0,...pw];var MT=(function(){var t="b9H79Tebbbe9ok9Geueu9Geub9Gbb9Gruuuuuuueu9Gvuuuuueu9Gduueu9Gluuuueu9Gvuuuuub9Gouuuuuub9Gluuuub9Giuuueui8AYdilveoveovrrwrrDDoDrbqqbelve9Weiiviebeoweuec;G:Qdkr:nlAo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8F9TW79O9V9Wt9FW9U9J9V9KW9wWVtW949c919M9MWV9mW4W2be8A9TW79O9V9Wt9FW9U9J9V9KW9wWVtW949c919M9MWVbd8F9TW79O9V9Wt9FW9U9J9V9KW9wWVtW949c919M9MWV9c9V919U9KbiE9TW79O9V9Wt9FW9U9J9V9KW9wWVtW949wWV79P9V9UblY9TW79O9V9Wt9FW9U9J9V9KW69U9KW949c919M9MWVbv8E9TW79O9V9Wt9FW9U9J9V9KW69U9KW949c919M9MWV9c9V919U9Kbo8A9TW79O9V9Wt9FW9U9J9V9KW69U9KW949wWV79P9V9UbrE9TW79O9V9Wt9FW9U9J9V9KW69U9KW949tWG91W9U9JWbwa9TW79O9V9Wt9FW9U9J9V9KW69U9KW949tWG91W9U9JW9c9V919U9KbDL9TW79O9V9Wt9FW9U9J9V9KWS9P2tWV9p9JtbqK9TW79O9V9Wt9FW9U9J9V9KWS9P2tWV9r919HtbkL9TW79O9V9Wt9FW9U9J9V9KWS9P2tWVT949WbxE9TW79O9V9Wt9F9V9Wt9P9T9P96W9wWVtW94J9H9J9OWbsa9TW79O9V9Wt9F9V9Wt9P9T9P96W9wWVtW94J9H9J9OW9ttV9P9Wbza9TW79O9V9Wt9F9V9Wt9P9T9P96W9wWVtW94SWt9J9O9sW9T9H9WbHK9TW79O9V9Wt9F79W9Ht9P9H29t9VVt9sW9T9H9WbOl79IV9RbCDwebcekdKLqN9OYdbk:Bhdhud9:8Jjjjjbc;qw9Rgr8KjjjjbcbhwdnaeTmbabcbyd;C:kjjbaoaocb9iEgDc:GeV86bbarc;adfcbcjdz:wjjjb8AdnaiTmbarc;adfadalz:vjjjb8Akarc;abfalfcbcbcjdal9RalcFe0Ez:wjjjb8Aarc;abfarc;adfalz:vjjjb8AarcUf9cb83ibarc8Wf9cb83ibarcyf9cb83ibarcaf9cb83ibarcKf9cb83ibarczf9cb83ibar9cb83iwar9cb83ibcj;abal9Uc;WFbGcjdalca0Ehqdnaicd6mbavcd9imbaDTmbadcefhkaqci2gxal2hmarc;alfclfhParc;qlfceVhsarc;qofclVhzarc;qofcKfhHarc;qofczfhOcbhAincdhCcbhodnavci6mbaH9cb83ibaO9cb83ibar9cb83i;yoar9cb83i;qoadaAfgoybbhXcbhQincbhwcbhLdninaoalfhKaoybbgYaX7aLVhLawcP0meaKhoaYhXawcefgwaQfai6mbkkcbhXarc;qofhwincwh8AcwhEdnaLaX93gocFeGg3cs0mbclhEa3ci0mba3cb9hcethEkdnaocw4cFeGg3cs0mbclh8Aa3ci0mba3cb9hceth8Aka8AaEfh3awydbh5cwh8AcwhEdnaocz4cFeGg8Ecs0mbclhEa8Eci0mba8Ecb9hcethEka3a5fh3dnaocFFFFb0mbclh8AaocFFF8F0mbaocFFFr0ceth8Akawa3aEfa8AfBdbawclfhwaXcefgXcw9hmbkaKhoaYhXaQczfgQai6mbkcbhocehwazhLinawaoaLydbarc;qofaocdtfydb6EhoaLclfhLawcefgwcw9hmbkcihCkcbh3arc;qlfcbcjdz:wjjjb8Aarc;alfcwfcbBdbar9cb83i;alaoclth8Fadhaaqhhakh5inarc;qlfadcba3cufgoaoa30Eal2falz:vjjjb8Aaiahaiah6Ehgdnaqaia39Ra3aqfai6EgYcsfc9WGgoaY9nmbarc;qofaYfcbaoaY9Rz:wjjjb8Akada3al2fh8Jcbh8Kina8Ka8FVcl4hQarc;alfa8Kcdtfh8LaAh8Mcbh8Nina8NaAfhwdndndndndndna8KPldebidkasa8Mc98GgLfhoa5aLfh8Aarc;qlfawc98GgLfRbbhXcwhwinaoRbbawtaXVhXaocefhoawcwfgwca9hmbkaYTmla8Ncith8Ea8JaLfhEcbhKinaERbbhLcwhoa8AhwinawRbbaotaLVhLawcefhwaocwfgoca9hmbkarc;qofaKfaLaX7aQ93a8E486bba8Aalfh8AaEalfhEaLhXaKcefgKaY9hmbxlkkaYTmia8Mc9:Ghoa8NcitcwGhEarc;qlfawceVfRbbcwtarc;qlfawc9:GfRbbVhLarc;qofhwaghXinawa5aofRbbcwtaaaofRbbVg8AaL9RgLcetaLcztcz91cs47cFFiGaE486bbaoalfhoawcefhwa8AhLa3aXcufgX9hmbxikkaYTmda8Jawfhoarc;qlfawfRbbhLarc;qofhwaghXinawaoRbbg8AaL9RgLcetaLcKtcK91cr4786bbawcefhwaoalfhoa8AhLa3aXcufgX9hmbxdkkaYTmeka8LydbhEcbhKarc;qofhoincdhLcbhwinaLaoawfRbbcb9hfhLawcefgwcz9hmbkclhXcbhwinaXaoawfRbbcd0fhXawcefgwcz9hmbkcwh8Acbhwina8AaoawfRbbcP0fh8Aawcefgwcz9hmbkaLaXaLaX6Egwa8Aawa8A6Egwczawcz6EaEfhEaoczfhoaKczfgKaY6mbka8LaEBdbka8Mcefh8Ma8Ncefg8Ncl9hmbka8Kcefg8KaC9hmbkaaamfhaahaxfhha5amfh5a3axfg3ai6mbkcbhocehwaPhLinawaoaLydbarc;alfaocdtfydb6EhoaLclfhLawcefgXhwaCaX9hmbkaraAcd4fa8FcdVaoaocdSE86bbaAclfgAal6mbkkabaefh8Kabcefhoalcd4gecbaDEhkadcefhOarc;abfceVhHcbhmdndninaiam9nmearc;qofcbcjdz:wjjjb8Aa8Kao9Rak6mdadamal2gwfhxcbh8JaOawfhzaocbakz:wjjjbghakfh5aqaiam9Ramaqfai6Egscsfgocl4cifcd4hCaoc9WGg8LThPindndndndndndndndndndnaDTmbara8Jcd4fRbbgLciGPlbedlbkasTmdaxa8Jfhoarc;abfa8JfRbbhLarc;qofhwashXinawaoRbbg8AaL9RgLcetaLcKtcK91cr4786bbawcefhwaoalfhoa8AhLaXcufgXmbxikkasTmia8JcitcwGhEarc;abfa8JceVfRbbcwtarc;abfa8Jc9:GgofRbbVhLaxaofhoarc;qofhwashXinawao8Vbbg8AaL9RgLcetaLcztcz91cs47cFFiGaE486bbawcefhwaoalfhoa8AhLaXcufgXmbxdkkaHa8Jc98GgEfhoazaEfh8Aarc;abfaEfRbbhXcwhwinaoRbbawtaXVhXaocefhoawcwfgwca9hmbkasTmbaLcl4hYa8JcitcKGh3axaEfhEcbhKinaERbbhLcwhoa8AhwinawRbbaotaLVhLawcefhwaocwfgoca9hmbkarc;qofaKfaLaX7aY93a3486bba8Aalfh8AaEalfhEaLhXaKcefgKas9hmbkkaDmbcbhoxlka8LTmbcbhodninarc;qofaofgwcwf8Pibaw8Pib:e9qTmeaoczfgoa8L9pmdxbkkdnavmbcehoxikcbhEaChKaChYinarc;qofaEfgocwf8Pibhyao8Pibh8PcdhLcbhwinaLaoawfRbbcb9hfhLawcefgwcz9hmbkclhXcbhwinaXaoawfRbbcd0fhXawcefgwcz9hmbkcwh8Acbhwina8AaoawfRbbcP0fh8Aawcefgwcz9hmbkaLaXaLaX6Egoa8Aaoa8A6Egoczaocz6EaYfhYaocucbaya8P:e9cb9sEgwaoaw6EaKfhKaEczfgEa8L9pmdxbkkaha8Jcd4fgoaoRbbcda8JcetcoGtV86bbxikdnaKas6mbaYas6mbaha8Jcd4fgoaoRbbcia8JcetcoGtV86bba8Ka59Ras6mra5arc;qofasz:vjjjbasfh5xikaKaY9phokaha8Jcd4fgwawRbbaoa8JcetcoGtV86bbka8Ka59RaC6mla5cbaCz:wjjjbgAaCfhYdndna8LmbaPhoxekdna8KaY9RcK9pmbaPhoxekaocdtc:q1jjbfcj1jjbaDEg5ydxggcetc;:FFFeGh8Fcuh3cuagtcu7cFeGhacbh8Marc;qofhLinarc;qofa8MfhQczhEdndndnagPDbeeeeeeedekcucbaQcwf8PibaQ8Pib:e9cb9sEhExekcbhoa8FhEinaEaaaLaofRbb9nfhEaocefgocz9hmbkkcih8Ecbh8Ainczhwdndndna5a8AcdtfydbgKPDbeeeeeeedekcucbaQcwf8PibaQ8Pib:e9cb9sEhwxekaKcetc;:FFFeGhwcuaKtcu7cFeGhXcbhoinawaXaLaofRbb9nfhwaocefgocz9hmbkkdndnawaE6mbaKa39hmeawaE9hmea5a8EcdtfydbcwSmeka8Ah8EawhEka8Acefg8Aci9hmbkaAa8Mco4fgoaoRbba8Ea8Mci4coGtV86bbdndndna5a8Ecdtfydbg3PDdbbbbbbbebkdncwa39Tg8ETmbcua3tcu7hwdndna3ceSmbcbh8NaLhQinaQhoa8Eh8AcbhXinaoRbbgEawcFeGgKaEaK6EaXa3tVhXaocefhoa8Acufg8AmbkaYaX86bbaQa8EfhQaYcefhYa8Na8Efg8Ncz6mbxdkkcbh8NaLhQinaQhoa8Eh8AcbhXinaoRbbgEawcFeGgKaEaK6EaXcetVhXaocefhoa8Acufg8AmbkaYaX:T9cFe:d9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:9ca188bbaQa8EfhQaYcefhYa8Na8Efg8Ncz6mbkkcbhoinaYaLaofRbbgX86bbaYaXawcFeG9pfhYaocefgocz9hmbxikkdna3ceSmbinaYcb86bbaYcefhYxbkkinaYcb86bbaYcefhYxbkkaYaQ8Pbb83bbaYcwfaQcwf8Pbb83bbaYczfhYka8Mczfg8Ma8L9pgomeaLczfhLa8KaY9RcK9pmbkkaoTmlaYh5aYTmlka8Jcefg8Jal9hmbkarc;abfaxascufal2falz:vjjjb8Aasamfhma5hoa5mbkcbhwxdkdna8Kao9RakalfgwcKcaaDEgLawaL0EgX9pmbcbhwxdkdnawaL9pmbaocbaXaw9Rgwz:wjjjbawfhokaoarc;adfalz:vjjjbalfhodnaDTmbaoaraez:vjjjbaefhokaoab9Rhwxekcbhwkarc;qwf8Kjjjjbawk5babaeadaialcdcbyd;C:kjjbz:bjjjbk9reduaecd4gdaefgicaaica0Eabcj;abae9Uc;WFbGcjdaeca0Egifcufai9Uae2aiadfaicl4cifcd4f2fcefkmbcbabBd;C:kjjbk:Ese5u8Jjjjjbc;ae9Rgl8Kjjjjbcbhvdnaici9UgocHfae0mbabcbyd;m:kjjbgrc;GeV86bbalc;abfcFecjez:wjjjb8AalcUfgw9cu83ibalc8WfgD9cu83ibalcyfgq9cu83ibalcafgk9cu83ibalcKfgx9cu83ibalczfgm9cu83ibal9cu83iwal9cu83ibabaefc9WfhPabcefgsaofhednaiTmbcmcsarcb9kgzEhHcbhOcbhAcbhCcbhXcbhQindnaeaP9nmbcbhvxikaQcufhvadaCcdtfgLydbhKaLcwfydbhYaLclfydbh8AcbhEdndndninalc;abfavcsGcitfgoydlh3dndndnaoydbgoaK9hmba3a8ASmekdnaoa8A9hmba3aY9hmbaEcefhExekaoaY9hmea3aK9hmeaEcdfhEkaEc870mdaXcufhvaLaEciGcx2goc;i1jjbfydbcdtfydbh3aLaoc;e1jjbfydbcdtfydbh8AaLaoc;a1jjbfydbcdtfydbhKcbhodnindnalavcsGcdtfydba39hmbaohYxdkcuhYavcufhvaocefgocz9hmbkkaOa3aOSgvaYce9iaYaH9oVgoGfhOdndndncbcsavEaYaoEgvcs9hmbarce9imba3a3aAa3cefaASgvEgAcefSmecmcsavEhvkasavaEcdtc;WeGV86bbavcs9hmea3aA9Rgvcetavc8F917hvinaeavcFb0crtavcFbGV86bbaecefheavcje6hoavcr4hvaoTmbka3hAxvkcPhvasaEcdtcPV86bba3hAkavTmiavaH9omicdhocehEaQhYxlkavcufhvaEclfgEc;ab9hmbkkdnaLceaYaOSceta8AaOSEcx2gvc;a1jjbfydbcdtfydbgKTaLavc;e1jjbfydbcdtfydbg8AceSGaLavc;i1jjbfydbcdtfydbg3cdSGaOcb9hGazGg5ce9hmbaw9cu83ibaD9cu83ibaq9cu83ibak9cu83ibax9cu83ibam9cu83ibal9cu83iwal9cu83ibcbhOkcbhEaXcufgvhodnindnalaocsGcdtfydba8A9hmbaEhYxdkcuhYaocufhoaEcefgEcz9hmbkkcbhodnindnalavcsGcdtfydba39hmbaohExdkcuhEavcufhvaocefgocz9hmbkkaOaKaOSg8EfhLdndnaYcm0mbaYcefhYxekcbcsa8AaLSgvEhYaLavfhLkdndnaEcm0mbaEcefhExekcbcsa3aLSgvEhEaLavfhLkc9:cua8EEh8FcbhvaEaYcltVgacFeGhodndndninavc:W1jjbfRbbaoSmeavcefgvcz9hmbxdkka5aKaO9havcm0VVmbasavc;WeV86bbxekasa8F86bbaeaa86bbaecefhekdna8EmbaKaA9Rgvcetavc8F917hvinaeavcFb0gocrtavcFbGV86bbavcr4hvaecefheaombkaKhAkdnaYcs9hmba8AaA9Rgvcetavc8F917hvinaeavcFb0gocrtavcFbGV86bbavcr4hvaecefheaombka8AhAkdnaEcs9hmba3aA9Rgvcetavc8F917hvinaeavcFb0gocrtavcFbGV86bbavcr4hvaecefheaombka3hAkalaXcdtfaKBdbaXcefcsGhvdndnaYPzbeeeeeeeeeeeeeebekalavcdtfa8ABdbaXcdfcsGhvkdndnaEPzbeeeeeeeeeeeeeebekalavcdtfa3BdbavcefcsGhvkcihoalc;abfaQcitfgEaKBdlaEa8ABdbaQcefcsGhYcdhEavhXaLhOxekcdhoalaXcdtfa3BdbcehEaXcefcsGhXaQhYkalc;abfaYcitfgva8ABdlava3Bdbalc;abfaQaEfcsGcitfgva3BdlavaKBdbascefhsaQaofcsGhQaCcifgCai6mbkkdnaeaP9nmbcbhvxekcbhvinaeavfavc:W1jjbfRbb86bbavcefgvcz9hmbkaeab9Ravfhvkalc;aef8KjjjjbavkZeeucbhddninadcefgdc8F0meceadtae6mbkkadcrfcFeGcr9Uci2cdfabci9U2cHfkmbcbabBd;m:kjjbk:Adewu8Jjjjjbcz9Rhlcbhvdnaicvfae0mbcbhvabcbRb;m:kjjbc;qeV86bbal9cb83iwabcefhoabaefc98fhrdnaiTmbcbhwcbhDindnaoar6mbcbskadaDcdtfydbgqalcwfawaqav9Rgvavc8F91gv7av9Rc507gwcdtfgkydb9Rgvc8E91c9:Gavcdt7awVhvinaoavcFb0gecrtavcFbGV86bbavcr4hvaocefhoaembkakaqBdbaqhvaDcefgDai9hmbkkdnaoar9nmbcbskaocbBbbaoab9RclfhvkavkBeeucbhddninadcefgdc8F0meceadtae6mbkkadcwfcFeGcr9Uab2cvfk:bvli99dui99ludnaeTmbcuadcetcuftcu7:Zhvdndncuaicuftcu7:ZgoJbbbZMgr:lJbbb9p9DTmbar:Ohwxekcjjjj94hwkcbhicbhDinalclfIdbgrJbbbbJbbjZalIdbgq:lar:lMalcwfIdbgk:lMgr:varJbbbb9BEgrNhxaqarNhrdndnakJbbbb9GTmbaxhqxekJbbjZar:l:tgqaq:maxJbbbb9GEhqJbbjZax:l:tgxax:marJbbbb9GEhrkdndnalcxfIdbgxJbbj:;axJbbj:;9GEgkJbbjZakJbbjZ9FEavNJbbbZJbbb:;axJbbbb9GEMgx:lJbbb9p9DTmbax:Ohmxekcjjjj94hmkdndnaqJbbj:;aqJbbj:;9GEgxJbbjZaxJbbjZ9FEaoNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:OhPxekcjjjj94hPkdndnarJbbj:;arJbbj:;9GEgqJbbjZaqJbbjZ9FEaoNJbbbZJbbb:;arJbbbb9GEMgr:lJbbb9p9DTmbar:Ohsxekcjjjj94hskdndnadcl9hmbabaifgzas86bbazcifam86bbazcdfaw86bbazcefaP86bbxekabaDfgzas87ebazcofam87ebazclfaw87ebazcdfaP87ebkalczfhlaiclfhiaDcwfhDaecufgembkkk;hlld99eud99eudnaeTmbdndncuaicuftcu7:ZgvJbbbZMgo:lJbbb9p9DTmbao:Ohixekcjjjj94hikaic;8FiGhrinabcofcicdalclfIdb:lalIdb:l9EgialcwfIdb:lalaicdtfIdb:l9EEgialcxfIdb:lalaicdtfIdb:l9EEgiarV87ebdndnJbbj:;JbbjZalaicdtfIdbJbbbb9DEgoalaicd7cdtfIdbJ;Zl:1ZNNgwJbbj:;awJbbj:;9GEgDJbbjZaDJbbjZ9FEavNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohqxekcjjjj94hqkabcdfaq87ebdndnalaicefciGcdtfIdbJ;Zl:1ZNaoNgwJbbj:;awJbbj:;9GEgDJbbjZaDJbbjZ9FEavNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohqxekcjjjj94hqkabaq87ebdndnaoalaicufciGcdtfIdbJ;Zl:1ZNNgoJbbj:;aoJbbj:;9GEgwJbbjZawJbbjZ9FEavNJbbbZJbbb:;aoJbbbb9GEMgo:lJbbb9p9DTmbao:Ohixekcjjjj94hikabclfai87ebabcwfhbalczfhlaecufgembkkk;3viDue99eu8Jjjjjbcjd9Rgo8Kjjjjbadcd4hrdndndndnavcd9hmbadcl6meaohwarhDinawc:CuBdbawclfhwaDcufgDmbkaeTmiadcl6mdarcdthqalhkcbhxinaohwakhDarhminawawydbgPcbaDIdbgs:8cL4cFeGc:cufasJbbbb9BEgzaPaz9kEBdbaDclfhDawclfhwamcufgmmbkakaqfhkaxcefgxaeSmixbkkaeTmdxekaeTmekarcdthkavce9hhqadcl6hdcbhxindndndnaqmbadmdc:CuhDalhwarhminaDcbawIdbgs:8cL4cFeGc:cufasJbbbb9BEgPaDaP9kEhDawclfhwamcufgmmbxdkkc:CuhDdndnavPleddbdkadmdaohwalhmarhPinawcbamIdbgs:8cL4cFeGgzc;:bazc;:b0Ec:cufasJbbbb9BEBdbamclfhmawclfhwaPcufgPmbxdkkadmecbhwarhminaoawfcbalawfIdbgs:8cL4cFeGgPc8AaPc8A0Ec:cufasJbbbb9BEBdbawclfhwamcufgmmbkkadmbcbhwarhPinaDhmdnavceSmbaoawfydbhmkdndnalawfIdbgscjjj;8iamai9RcefgmcLt9R::NJbbbZJbbb:;asJbbbb9GEMgs:lJbbb9p9DTmbas:Ohzxekcjjjj94hzkabawfazcFFFrGamcKtVBdbawclfhwaPcufgPmbkkabakfhbalakfhlaxcefgxae9hmbkkaocjdf8Kjjjjbk;YqdXui998Jjjjjbc:qd9Rgv8Kjjjjbavc:Sefcbc;Kbz:wjjjb8AcbhodnadTmbcbhoaiTmbdndnabaeSmbaehrxekavcuadcdtgwadcFFFFi0Ecbyd;u:kjjbHjjjjbbgrBd:SeavceBd:mdaraeawz:vjjjb8Akavc:GefcwfcbBdbav9cb83i:Geavc:Gefaradaiavc:Sefz:ojjjbavyd:GehDadci9Ugqcbyd;u:kjjbHjjjjbbheavc:Sefavyd:mdgkcdtfaeBdbavakcefgwBd:mdaecbaqz:wjjjbhxavc:SefawcdtfcuaicdtaicFFFFi0Ecbyd;u:kjjbHjjjjbbgmBdbavakcdfgPBd:mdalc;ebfhsaDheamhwinawalIdbasaeydbgzcwazcw6EcdtfIdbMUdbaeclfheawclfhwaicufgimbkavc:SefaPcdtfcuaqcdtadcFFFF970Ecbyd;u:kjjbHjjjjbbgPBdbdnadci6mbarheaPhwaqhiinawamaeydbcdtfIdbamaeclfydbcdtfIdbMamaecwfydbcdtfIdbMUdbaecxfheawclfhwaicufgimbkkakcifhoalc;ebfhHavc;qbfhOavheavyd:KehAavyd:OehCcbhzcbhwcbhXcehQinaehLcihkarawci2gKcdtfgeydbhsaeclfydbhdabaXcx2fgicwfaecwfydbgYBdbaiclfadBdbaiasBdbaxawfce86bbaOaYBdwaOadBdlaOasBdbaPawcdtfcbBdbdnazTmbcihkaLhiinaOakcdtfaiydbgeBdbakaeaY9haeas9haead9hGGfhkaiclfhiazcufgzmbkkaXcefhXcbhzinaCaAarazaKfcdtfydbcdtgifydbcdtfgYheaDaifgdydbgshidnasTmbdninaeydbawSmeaeclfheaicufgiTmdxbkkaeaYascdtfc98fydbBdbadadydbcufBdbkazcefgzci9hmbkdndnakTmbcuhwJbbbbh8Acbhdavyd:KehYavyd:OehKindndnaDaOadcdtfydbcdtgzfydbgembadcefhdxekadcs0hiamazfgsIdbhEasalcbadcefgdaiEcdtfIdbaHaecwaecw6EcdtfIdbMg3Udba3aE:th3aecdthiaKaYazfydbcdtfheinaPaeydbgzcdtfgsa3asIdbMgEUdbaEa8Aa8AaE9DgsEh8AazawasEhwaeclfheaic98fgimbkkadak9hmbkawcu9hmekaQaq9pmdindnaxaQfRbbmbaQhwxdkaqaQcefgQ9hmbxikkakczakcz6EhzaOheaLhOawcu9hmbkkaocdtavc:Seffc98fhedninaoTmeaeydbcbyd;q:kjjbH:bjjjbbaec98fheaocufhoxbkkavc:qdf8Kjjjjbk;IlevucuaicdtgvaicFFFFi0Egocbyd;u:kjjbHjjjjbbhralalyd9GgwcdtfarBdbalawcefBd9GabarBdbaocbyd;u:kjjbHjjjjbbhralalyd9GgocdtfarBdbalaocefBd9GabarBdlcuadcdtadcFFFFi0Ecbyd;u:kjjbHjjjjbbhralalyd9GgocdtfarBdbalaocefBd9GabarBdwabydbcbavz:wjjjb8Aadci9UhDdnadTmbabydbhoaehladhrinaoalydbcdtfgvavydbcefBdbalclfhlarcufgrmbkkdnaiTmbabydbhlabydlhrcbhvaihoinaravBdbarclfhralydbavfhvalclfhlaocufgombkkdnadci6mbabydlhrabydwhvcbhlinaecwfydbhoaeclfydbhdaraeydbcdtfgwawydbgwcefBdbavawcdtfalBdbaradcdtfgdadydbgdcefBdbavadcdtfalBdbaraocdtfgoaoydbgocefBdbavaocdtfalBdbaecxfheaDalcefgl9hmbkkdnaiTmbabydlheabydbhlinaeaeydbalydb9RBdbalclfhlaeclfheaicufgimbkkkQbabaeadaic;K1jjbz:njjjbkQbabaeadaic;m:jjjbz:njjjbk9DeeuabcFeaicdtz:wjjjbhlcbhbdnadTmbindnalaeydbcdtfgiydbcu9hmbaiabBdbabcefhbkaeclfheadcufgdmbkkabk:Vvioud9:du8Jjjjjbc;Wa9Rgl8Kjjjjbcbhvalcxfcbc;Kbz:wjjjb8AalcuadcitgoadcFFFFe0Ecbyd;u:kjjbHjjjjbbgrBdxalceBd2araeadaicez:tjjjbalcuaoadcjjjjoGEcbyd;u:kjjbHjjjjbbgwBdzadcdthednadTmbabhiinaiavBdbaiclfhiadavcefgv9hmbkkawaefhDalabBdwalawBdl9cbhqindnadTmbaq9cq9:hkarhvaDhiadheinaiav8Pibak1:NcFrG87ebavcwfhvaicdfhiaecufgembkkalclfaq:NceGcdtfydbhxalclfaq9ce98gq:NceGcdtfydbhmalc;Wbfcbcjaz:wjjjb8AaDhvadhidnadTmbinalc;Wbfav8VebcdtfgeaeydbcefBdbavcdfhvaicufgimbkkcbhvcbhiinalc;WbfavfgeydbhoaeaiBdbaoaifhiavclfgvcja9hmbkadhvdndnadTmbinalc;WbfaDamydbgicetf8VebcdtfgeaeydbgecefBdbaxaecdtfaiBdbamclfhmavcufgvmbkaq9cv9smdcbhvinabawydbcdtfavBdbawclfhwadavcefgv9hmbxdkkaq9cv9smekkclhvdninavc98Smealcxfavfydbcbyd;q:kjjbH:bjjjbbavc98fhvxbkkalc;Waf8Kjjjjbk:Jwliuo99iud9:cbhv8Jjjjjbca9Rgoczfcwfcbyd:8:kjjbBdbaocb8Pd:0:kjjb83izaocwfcbyd;i:kjjbBdbaocb8Pd;a:kjjb83ibaicd4hrdndnadmbJFFuFhwJFFuuhDJFFuuhqJFFuFhkJFFuuhxJFFuFhmxekarcdthPaehsincbhiinaoczfaifgzasaifIdbgwazIdbgDaDaw9EEUdbaoaifgzawazIdbgDaDaw9DEUdbaiclfgicx9hmbkasaPfhsavcefgvad9hmbkaoIdKhDaoIdwhwaoIdChqaoIdlhkaoIdzhxaoIdbhmkdnadTmbJbbbbJbFu9hJbbbbamax:tgmamJbbbb9DEgmakaq:tgkakam9DEgkawaD:tgwawak9DEgw:vawJbbbb9BEhwdnalmbarcdthoindndnaeclfIdbaq:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikai:S9cC:ghHdndnaeIdbax:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikaHai:S:ehHdndnaecwfIdbaD:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikabaHai:T9cy:g:e83ibaeaofheabcwfhbadcufgdmbxdkkarcdthoindndnaeIdbax:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikai:SgH9ca:gaH9cz:g9cjjj;4s:d:eaH9cFe:d:e9cF:bj;4:pj;ar:d9c:bd9:9c:p;G:d;4j:E;ar:d9cH9:9c;d;H:W:y:m:g;d;Hb:d9cv9:9c;j:KM;j:KM;j:Kd:dhOdndnaeclfIdbaq:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikai:SgH9ca:gaH9cz:g9cjjj;4s:d:eaH9cFe:d:e9cF:bj;4:pj;ar:d9c:bd9:9c:p;G:d;4j:E;ar:d9cH9:9c;d;H:W:y:m:g;d;Hb:d9cq9:9cM;j:KM;j:KM;jl:daO:ehOdndnaecwfIdbaD:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikabaOai:SgH9ca:gaH9cz:g9cjjj;4s:d:eaH9cFe:d:e9cF:bj;4:pj;ar:d9c:bd9:9c:p;G:d;4j:E;ar:d9cH9:9c;d;H:W:y:m:g;d;Hb:d9cC9:9c:KM;j:KM;j:KMD:d:e83ibaeaofheabcwfhbadcufgdmbkkk9teiucbcbyd;y:kjjbgeabcifc98GfgbBd;y:kjjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;teeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk:3eedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdxaialBdwaialBdlaialBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabk9teiucbcbyd;y:kjjbgeabcrfc94GfgbBd;y:kjjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik9:eiuZbhedndncbyd;y:kjjbgdaecztgi9nmbcuheadai9RcFFifcz4nbcuSmekadhekcbabae9Rcifc98Gcbyd;y:kjjbfgdBd;y:kjjbdnadZbcztge9nmbadae9RcFFifcz4nb8Akkk;Qddbcjwk;mdbbbbdbbblbbbwbbbbbbbebbbdbbblbbbwbbbbbbbbbbbbbbbb4:h9w9N94:P:gW:j9O:ye9Pbbbbbbebbbdbbbebbbdbbbbbbbdbbbbbbbebbbbbbb:l29hZ;69:9kZ;N;76Z;rg97Z;z;o9xZ8J;B85Z;:;u9yZ;b;k9HZ:2;Z9DZ9e:l9mZ59A8KZ:r;T3Z:A:zYZ79OHZ;j4::8::Y:D9V8:bbbb9s:49:Z8R:hBZ9M9M;M8:L;z;o8:;8:PG89q;x:J878R:hQ8::M:B;e87bbbbbbjZbbjZbbjZ:E;V;N8::Y:DsZ9i;H;68:xd;R8:;h0838:;W:NoZbbbb:WV9O8:uf888:9i;H;68:9c9G;L89;n;m9m89;D8Ko8:bbbbf:8tZ9m836ZS:2AZL;zPZZ818EZ9e:lxZ;U98F8:819E;68:FFuuFFuuFFuuFFuFFFuFFFuFbc;mqkzebbbebbbdbbb9G:vbb",e=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var s,r=WebAssembly.instantiate(a(t),{}).then(function(m){s=m.instance,s.exports.__wasm_call_ctors(),s.exports.meshopt_encodeVertexVersion(0),s.exports.meshopt_encodeIndexVersion(1)});function a(m){for(var h=new Uint8Array(m.length),u=0;u<m.length;++u){var g=m.charCodeAt(u);h[u]=g>96?g-97:g>64?g-39:g+4}for(var p=0,u=0;u<m.length;++u)h[p++]=h[u]<60?e[h[u]]:(h[u]-60)*64+h[++u];return h.buffer.slice(0,p)}function n(m){if(!m)throw new Error("Assertion failed")}function i(m){return new Uint8Array(m.buffer,m.byteOffset,m.byteLength)}function o(m,h,u,g){var p=s.exports.sbrk,y=p(h.length*4),v=p(u*4),w=new Uint8Array(s.exports.memory.buffer),x=i(h);w.set(x,y),g&&g(y,y,h.length,u);var E=m(v,y,h.length,u);w=new Uint8Array(s.exports.memory.buffer);var A=new Uint32Array(u);new Uint8Array(A.buffer).set(w.subarray(v,v+u*4)),x.set(w.subarray(y,y+h.length*4)),p(y-p(0));for(var T=0;T<h.length;++T)h[T]=A[h[T]];return[A,E]}function c(m,h,u,g){var p=s.exports.sbrk,y=p(u*4),v=p(u*g),w=new Uint8Array(s.exports.memory.buffer);w.set(i(h),v),m(y,v,u,g),w=new Uint8Array(s.exports.memory.buffer);var x=new Uint32Array(u);return new Uint8Array(x.buffer).set(w.subarray(y,y+u*4)),p(y-p(0)),x}function l(m,h,u,g,p){var y=s.exports.sbrk,v=y(h),w=y(g*p),x=new Uint8Array(s.exports.memory.buffer);x.set(i(u),w);var E=m(v,h,w,g,p),A=new Uint8Array(E);return A.set(x.subarray(v,v+E)),y(v-y(0)),A}function d(m){for(var h=0,u=0;u<m.length;++u){var g=m[u];h=h<g?g:h}return h}function f(m,h){if(n(h==2||h==4),h==4)return new Uint32Array(m.buffer,m.byteOffset,m.byteLength/4);var u=new Uint16Array(m.buffer,m.byteOffset,m.byteLength/2);return new Uint32Array(u)}function b(m,h,u,g,p,y,v){var w=s.exports.sbrk,x=w(u*g),E=w(u*y),A=new Uint8Array(s.exports.memory.buffer);A.set(i(h),E),m(x,u,g,p,E,v);var T=new Uint8Array(u*g);return T.set(A.subarray(x,x+u*g)),w(x-w(0)),T}return{ready:r,supported:!0,reorderMesh:function(m,h,u){var g=h?u?s.exports.meshopt_optimizeVertexCacheStrip:s.exports.meshopt_optimizeVertexCache:void 0;return o(s.exports.meshopt_optimizeVertexFetchRemap,m,d(m)+1,g)},reorderPoints:function(m,h){return n(m instanceof Float32Array),n(m.length%h==0),n(h>=3),c(s.exports.meshopt_spatialSortRemap,m,m.length/h,h*4)},encodeVertexBuffer:function(m,h,u){n(u>0&&u<=256),n(u%4==0);var g=s.exports.meshopt_encodeVertexBufferBound(h,u);return l(s.exports.meshopt_encodeVertexBuffer,g,m,h,u)},encodeIndexBuffer:function(m,h,u){n(u==2||u==4),n(h%3==0);var g=f(m,u),p=s.exports.meshopt_encodeIndexBufferBound(h,d(g)+1);return l(s.exports.meshopt_encodeIndexBuffer,p,g,h,4)},encodeIndexSequence:function(m,h,u){n(u==2||u==4);var g=f(m,u),p=s.exports.meshopt_encodeIndexSequenceBound(h,d(g)+1);return l(s.exports.meshopt_encodeIndexSequence,p,g,h,4)},encodeGltfBuffer:function(m,h,u,g){var p={ATTRIBUTES:this.encodeVertexBuffer,TRIANGLES:this.encodeIndexBuffer,INDICES:this.encodeIndexSequence};return n(p[g]),p[g](m,h,u)},encodeFilterOct:function(m,h,u,g){return n(u==4||u==8),n(g>=1&&g<=16),b(s.exports.meshopt_encodeFilterOct,m,h,u,g,16)},encodeFilterQuat:function(m,h,u,g){return n(u==8),n(g>=4&&g<=16),b(s.exports.meshopt_encodeFilterQuat,m,h,u,g,16)},encodeFilterExp:function(m,h,u,g,p){n(u>0&&u%4==0),n(g>=1&&g<=24);var y={Separate:0,SharedVector:1,SharedComponent:2,Clamped:3};return b(s.exports.meshopt_encodeFilterExp,m,h,u,g,u,p?y[p]:1)}}})();var Va=(function(){var t="b9H79Tebbbe8Fv9Gbb9Gvuuuuueu9Giuuub9Geueu9Giuuueuikqbeeedddillviebeoweuec:W:Odkr;leDo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9KW9J9V9KW9wWVtW949c919M9MWVbeY9TW79O9V9Wt9F9KW9J9V9KW69U9KW949c919M9MWVbdE9TW79O9V9Wt9F9KW9J9V9KW69U9KW949tWG91W9U9JWbiL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9p9JtblK9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9r919HtbvL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVT949Wbol79IV9Rbrq:S86qdbk;jYi5ud9:du8Jjjjjbcj;kb9Rgv8Kjjjjbc9:hodnalTmbcuhoaiRbbgrc;WeGc:Ge9hmbarcsGgwce0mbc9:hoalcufadcd4cbawEgDadfgrcKcaawEgqaraq0Egk6mbaicefhxcj;abad9Uc;WFbGcjdadca0EhmaialfgPar9Rgoadfhsavaoadz1jjjbgzceVhHcbhOdndninaeaO9nmeaPax9RaD6mdamaeaO9RaOamfgoae6EgAcsfglc9WGhCabaOad2fhXaAcethQaxaDfhiaOaeaoaeao6E9RhLalcl4cifcd4hKazcj;cbfaAfhYcbh8AazcjdfhEaHh3incbhodnawTmbaxa8Acd4fRbbhokaocFeGh5cbh8Eazcj;cbfhqinaih8Fdndndndna5a8Ecet4ciGgoc9:fPdebdkaPa8F9RaA6mrazcj;cbfa8EaA2fa8FaAz1jjjb8Aa8FaAfhixdkazcj;cbfa8EaA2fcbaAz:jjjjb8Aa8FhixekaPa8F9RaK6mva8FaKfhidnaCTmbaPai9RcK6mbaocdtc:q1jjbfcj1jjbawEhaczhrcbhlinargoc9Wfghaqfhrdndndndndndnaaa8Fahco4fRbbalcoG4ciGcdtfydbPDbedvivvvlvkar9cb83bbarcwf9cb83bbxlkarcbaiRbdai8Xbb9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:gg9cjjjjjz:dg8J9qE86bbaqaofgrcGfag9c8F1:NghcKtc8F91aicdfa8J9c8N1:Nfg8KRbbG86bbarcVfcba8KahcjeGcr4fghRbbag9cjjjjjl:dg8J9qE86bbarc7fcbaha8J9c8L1:NfghRbbag9cjjjjjd:dg8J9qE86bbarctfcbaha8J9c8K1:NfghRbbag9cjjjjje:dg8J9qE86bbarc91fcbaha8J9c8J1:NfghRbbag9cjjjj;ab:dg8J9qE86bbarc4fcbaha8J9cg1:NfghRbbag9cjjjja:dg8J9qE86bbarc93fcbaha8J9ch1:NfghRbbag9cjjjjz:dgg9qE86bbarc94fcbahag9ca1:NfghRbbai8Xbe9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:gg9cjjjjjz:dg8J9qE86bbarc95fag9c8F1:NgicKtc8F91aha8J9c8N1:NfghRbbG86bbarc96fcbahaicjeGcr4fgiRbbag9cjjjjjl:dg8J9qE86bbarc97fcbaia8J9c8L1:NfgiRbbag9cjjjjjd:dg8J9qE86bbarc98fcbaia8J9c8K1:NfgiRbbag9cjjjjje:dg8J9qE86bbarc99fcbaia8J9c8J1:NfgiRbbag9cjjjj;ab:dg8J9qE86bbarc9:fcbaia8J9cg1:NfgiRbbag9cjjjja:dg8J9qE86bbarcufcbaia8J9ch1:NfgiRbbag9cjjjjz:dgg9qE86bbaiag9ca1:NfhixikaraiRblaiRbbghco4g8Ka8KciSg8KE86bbaqaofgrcGfaiclfa8Kfg8KRbbahcl4ciGg8La8LciSg8LE86bbarcVfa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc7fa8Ka8Lfg8KRbbahciGghahciSghE86bbarctfa8Kahfg8KRbbaiRbeghco4g8La8LciSg8LE86bbarc91fa8Ka8Lfg8KRbbahcl4ciGg8La8LciSg8LE86bbarc4fa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc93fa8Ka8Lfg8KRbbahciGghahciSghE86bbarc94fa8Kahfg8KRbbaiRbdghco4g8La8LciSg8LE86bbarc95fa8Ka8Lfg8KRbbahcl4ciGg8La8LciSg8LE86bbarc96fa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc97fa8Ka8Lfg8KRbbahciGghahciSghE86bbarc98fa8KahfghRbbaiRbigico4g8Ka8KciSg8KE86bbarc99faha8KfghRbbaicl4ciGg8Ka8KciSg8KE86bbarc9:faha8KfghRbbaicd4ciGg8Ka8KciSg8KE86bbarcufaha8KfgrRbbaiciGgiaiciSgiE86bbaraifhixdkaraiRbwaiRbbghcl4g8Ka8KcsSg8KE86bbaqaofgrcGfaicwfa8Kfg8KRbbahcsGghahcsSghE86bbarcVfa8KahfghRbbaiRbeg8Kcl4g8La8LcsSg8LE86bbarc7faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarctfaha8KfghRbbaiRbdg8Kcl4g8La8LcsSg8LE86bbarc91faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc4faha8KfghRbbaiRbig8Kcl4g8La8LcsSg8LE86bbarc93faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc94faha8KfghRbbaiRblg8Kcl4g8La8LcsSg8LE86bbarc95faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc96faha8KfghRbbaiRbvg8Kcl4g8La8LcsSg8LE86bbarc97faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc98faha8KfghRbbaiRbog8Kcl4g8La8LcsSg8LE86bbarc99faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc9:faha8KfghRbbaiRbrgicl4g8Ka8KcsSg8KE86bbarcufaha8KfgrRbbaicsGgiaicsSgiE86bbaraifhixekarai8Pbb83bbarcwfaicwf8Pbb83bbaiczfhikdnaoaC9pmbalcdfhlaoczfhraPai9RcL0mekkaoaC6moaimexokaCmva8FTmvkaqaAfhqa8Ecefg8Ecl9hmbkdndndndnawTmbasa8Acd4fRbbgociGPlbedrbkaATmdaza8Afh8Fazcj;cbfhhcbh8EaEhaina8FRbbhraahocbhlinaoahalfRbbgqce4cbaqceG9R7arfgr86bbaoadfhoaAalcefgl9hmbkaacefhaa8Fcefh8FahaAfhha8Ecefg8Ecl9hmbxikkaATmeaza8Afhaazcj;cbfhhcbhoceh8EaYh8FinaEaofhlaa8Vbbhrcbhoinala8FaofRbbcwtahaofRbbgqVc;:FiGce4cbaqceG9R7arfgr87bbaladfhlaLaocefgofmbka8FaQfh8FcdhoaacdfhaahaQfhha8EceGhlcbh8EalmbxdkkaATmbcbaocl49Rh8Eaza8AfRbbhqcwhoa3hlinalRbbaotaqVhqalcefhlaocwfgoca9hmbkcbhhaEh8FaYhainazcj;cbfahfRbbhrcwhoaahlinalRbbaotarVhralaAfhlaocwfgoca9hmbkara8E93aq7hqcbhoa8Fhlinalaqao486bbalcefhlaocwfgoca9hmbka8Fadfh8FaacefhaahcefghaA9hmbkkaEclfhEa3clfh3a8Aclfg8Aad6mbkaXazcjdfaAad2z1jjjb8AazazcjdfaAcufad2fadz1jjjb8AaAaOfhOaihxaimbkc9:hoxdkcbc99aPax9RakSEhoxekc9:hokavcj;kbf8Kjjjjbaok:XseHu8Jjjjjbc;ae9Rgv8Kjjjjbc9:hodnaeci9UgrcHfal0mbcuhoaiRbbgwc;WeGc;Ge9hmbawcsGgDce0mbavc;abfcFecjez:jjjjb8AavcUf9cu83ibavc8Wf9cu83ibavcyf9cu83ibavcaf9cu83ibavcKf9cu83ibavczf9cu83ibav9cu83iwav9cu83ibaialfc9WfhqaicefgwarfhldnaeTmbcmcsaDceSEhkcbhxcbhmcbhrcbhicbhoindnalaq9nmbc9:hoxikdndnawRbbgDc;Ve0mbavc;abfaoaDcu7gPcl4fcsGcitfgsydlhzasydbhHdndnaDcsGgsak9pmbavaiaPfcsGcdtfydbaxasEhDaxasTgOfhxxekdndnascsSmbcehOasc987asamffcefhDxekalcefhDal8SbbgscFeGhPdndnascu9mmbaDhlxekalcvfhlaPcFbGhPcrhsdninaD8SbbgOcFbGastaPVhPaOcu9kmeaDcefhDascrfgsc8J9hmbxdkkaDcefhlkcehOaPce4cbaPceG9R7amfhDkaDhmkavc;abfaocitfgsaDBdbasazBdlavaicdtfaDBdbavc;abfaocefcsGcitfgsaHBdbasaDBdlaocdfhoaOaifhidnadcd9hmbabarcetfgsaH87ebasclfaD87ebascdfaz87ebxdkabarcdtfgsaHBdbascwfaDBdbasclfazBdbxekdnaDcpe0mbaxcefgOavaiaqaDcsGfRbbgscl49RcsGcdtfydbascz6gPEhDavaias9RcsGcdtfydbaOaPfgzascsGgOEhsaOThOdndnadcd9hmbabarcetfgHax87ebaHclfas87ebaHcdfaD87ebxekabarcdtfgHaxBdbaHcwfasBdbaHclfaDBdbkavaicdtfaxBdbavc;abfaocitfgHaDBdbaHaxBdlavaicefgicsGcdtfaDBdbavc;abfaocefcsGcitfgHasBdbaHaDBdlavaiaPfgicsGcdtfasBdbavc;abfaocdfcsGcitfgDaxBdbaDasBdlaocifhoaiaOfhiazaOfhxxekaxcbalRbbgHEgAaDc;:eSgDfhzaHcsGhCaHcl4hXdndnaHcs0mbazcefhOxekazhOavaiaX9RcsGcdtfydbhzkdndnaCmbaOcefhxxekaOhxavaiaH9RcsGcdtfydbhOkdndnaDTmbalcefhDxekalcdfhDal8SbegPcFeGhsdnaPcu9kmbalcofhAascFbGhscrhldninaD8SbbgPcFbGaltasVhsaPcu9kmeaDcefhDalcrfglc8J9hmbkaAhDxekaDcefhDkasce4cbasceG9R7amfgmhAkdndnaXcsSmbaDhsxekaDcefhsaD8SbbglcFeGhPdnalcu9kmbaDcvfhzaPcFbGhPcrhldninas8SbbgDcFbGaltaPVhPaDcu9kmeascefhsalcrfglc8J9hmbkazhsxekascefhskaPce4cbaPceG9R7amfgmhzkdndnaCcsSmbashlxekascefhlas8SbbgDcFeGhPdnaDcu9kmbascvfhOaPcFbGhPcrhDdninal8SbbgscFbGaDtaPVhPascu9kmealcefhlaDcrfgDc8J9hmbkaOhlxekalcefhlkaPce4cbaPceG9R7amfgmhOkdndnadcd9hmbabarcetfgDaA87ebaDclfaO87ebaDcdfaz87ebxekabarcdtfgDaABdbaDcwfaOBdbaDclfazBdbkavc;abfaocitfgDazBdbaDaABdlavaicdtfaABdbavc;abfaocefcsGcitfgDaOBdbaDazBdlavaicefgicsGcdtfazBdbavc;abfaocdfcsGcitfgDaABdbaDaOBdlavaiaHcz6aXcsSVfgicsGcdtfaOBdbaiaCTaCcsSVfhiaocifhokawcefhwaocsGhoaicsGhiarcifgrae6mbkkcbc99alaqSEhokavc;aef8Kjjjjbaok:clevu8Jjjjjbcz9Rhvdnaecvfal9nmbc9:skdnaiRbbc;:eGc;qeSmbcuskav9cb83iwaicefhoaialfc98fhrdnaeTmbdnadcdSmbcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcdtfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgiBdbalaiBdbawcefgwae9hmbxdkkcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcetfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgi87ebalaiBdbawcefgwae9hmbkkcbc99aoarSEk:Lvoeue99dud99eud99dndnadcl9hmbaeTmeindndnabcdfgd8Sbb:Yab8Sbbgi:Ygl:l:tabcefgv8Sbbgo:Ygr:l:tgwJbb;:9cawawNJbbbbawawJbbbb9GgDEgq:mgkaqaicb9iEalMgwawNakaqaocb9iEarMgqaqNMM:r:vglNJbbbZJbbb:;aDEMgr:lJbbb9p9DTmbar:Ohixekcjjjj94hikadai86bbdndnaqalNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkavad86bbdndnawalNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohdxekcjjjj94hdkabad86bbabclfhbaecufgembxdkkaeTmbindndnabclfgd8Ueb:Yab8Uebgi:Ygl:l:tabcdfgv8Uebgo:Ygr:l:tgwJb;:FSawawNJbbbbawawJbbbb9GgDEgq:mgkaqaicb9iEalMgwawNakaqaocb9iEarMgqaqNMM:r:vglNJbbbZJbbb:;aDEMgr:lJbbb9p9DTmbar:Ohixekcjjjj94hikadai87ebdndnaqalNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkavad87ebdndnawalNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohdxekcjjjj94hdkabad87ebabcwfhbaecufgembkkk;oiliui99iue99dnaeTmbcbhiabhlindndnJ;Zl81Zalcof8UebgvciV:Y:vgoal8Ueb:YNgrJb;:FSNJbbbZJbbb:;arJbbbb9GEMgw:lJbbb9p9DTmbaw:OhDxekcjjjj94hDkalclf8Uebhqalcdf8UebhkabaiavcefciGfcetfaD87ebdndnaoak:YNgwJb;:FSNJbbbZJbbb:;awJbbbb9GEMgx:lJbbb9p9DTmbax:OhDxekcjjjj94hDkabaiavciGfgkcd7cetfaD87ebdndnaoaq:YNgoJb;:FSNJbbbZJbbb:;aoJbbbb9GEMgx:lJbbb9p9DTmbax:OhDxekcjjjj94hDkabaiavcufciGfcetfaD87ebdndnJbbjZararN:tawawN:taoaoN:tgrJbbbbarJbbbb9GE:rJb;:FSNJbbbZMgr:lJbbb9p9DTmbar:Ohvxekcjjjj94hvkabakcetfav87ebalcwfhlaiclfhiaecufgembkkk9mbdnadcd4ae2gdTmbinababydbgecwtcw91:Yaece91cjjj98Gcjjj;8if::NUdbabclfhbadcufgdmbkkk9teiucbcbyd:K1jjbgeabcifc98GfgbBd:K1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;teeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk:3eedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdxaialBdwaialBdlaialBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabkk81dbcjwk8Kbbbbdbbblbbbwbbbbbbbebbbdbbblbbbwbbbbc:Kwkl8WNbb",e="b9H79TebbbeKl9Gbb9Gvuuuuueu9Giuuub9Geueuikqbbebeedddilve9Weeeviebeoweuec:q:6dkr;leDo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9KW9J9V9KW9wWVtW949c919M9MWVbdY9TW79O9V9Wt9F9KW9J9V9KW69U9KW949c919M9MWVblE9TW79O9V9Wt9F9KW9J9V9KW69U9KW949tWG91W9U9JWbvL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9p9JtboK9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9r919HtbrL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVT949Wbwl79IV9RbDq;G9Mqlbzik9:evu8Jjjjjbcz9Rhbcbheincbhdcbhiinabcwfadfaicjuaead4ceGglE86bbaialfhiadcefgdcw9hmbkaec:q:yjjbfai86bbaecitc:q1jjbfab8Piw83ibaecefgecjd9hmbkk:183lYud97dur978Jjjjjbcj;kb9Rgv8Kjjjjbc9:hodnalTmbcuhoaiRbbgrc;WeGc:Ge9hmbarcsGgwce0mbc9:hoalcufadcd4cbawEgDadfgrcKcaawEgqaraq0Egk6mbaicefhxavaialfgmar9Rgoad;8qbbcj;abad9Uc;WFbGcjdadca0EhPdndndnadTmbaoadfhscbhzinaeaz9nmdamax9RaD6miabazad2fhHaxaDfhOaPaeaz9RazaPfae6EgAcsfgocl4cifcd4hCavcj;cbfaoc9WGgXcetfhQavcj;cbfaXci2fhLavcj;cbfaXfhKcbhYaoc;ab6h8AincbhodnawTmbaxaYcd4fRbbhokaocFeGhEcbh3avcj;cbfh5indndndndnaEa3cet4ciGgoc9:fPdebdkamaO9RaX6mwavcj;cbfa3aX2faOaX;8qbbaOaAfhOxdkavcj;cbfa3aX2fcbaX;8kbxekamaO9RaC6moaoclVcbawEhraOaCfhocbhidna8Ambamao9Rc;Gb6mbcbhlina5alfhidndndndndndnaOalco4fRbbgqciGarfPDbedibledibkaipxbbbbbbbbbbbbbbbbpklbxlkaiaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaoclffahc:q:yjjbfRbbfhoxikaiaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaocwffahc:q:yjjbfRbbfhoxdkaiaopbbbpklbaoczfhoxekaiaopbbdaoRbbgacitc:q1jjbfpbibaac:q:yjjbfRbbgapsaoRbeghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpklbaaaocdffahc:q:yjjbfRbbfhokdndndndndndnaqcd4ciGarfPDbedibledibkaiczfpxbbbbbbbbbbbbbbbbpklbxlkaiczfaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaoclffahc:q:yjjbfRbbfhoxikaiczfaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaocwffahc:q:yjjbfRbbfhoxdkaiczfaopbbbpklbaoczfhoxekaiczfaopbbdaoRbbgacitc:q1jjbfpbibaac:q:yjjbfRbbgapsaoRbeghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpklbaaaocdffahc:q:yjjbfRbbfhokdndndndndndnaqcl4ciGarfPDbedibledibkaicafpxbbbbbbbbbbbbbbbbpklbxlkaicafaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaoclffahc:q:yjjbfRbbfhoxikaicafaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaocwffahc:q:yjjbfRbbfhoxdkaicafaopbbbpklbaoczfhoxekaicafaopbbdaoRbbgacitc:q1jjbfpbibaac:q:yjjbfRbbgapsaoRbeghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpklbaaaocdffahc:q:yjjbfRbbfhokdndndndndndnaqco4arfPDbedibledibkaic8Wfpxbbbbbbbbbbbbbbbbpklbxlkaic8Wfaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngicitc:q1jjbfpbibaic:q:yjjbfRbbgipsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Ngqcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaiaoclffaqc:q:yjjbfRbbfhoxikaic8Wfaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngicitc:q1jjbfpbibaic:q:yjjbfRbbgipsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Ngqcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaiaocwffaqc:q:yjjbfRbbfhoxdkaic8Wfaopbbbpklbaoczfhoxekaic8WfaopbbdaoRbbgicitc:q1jjbfpbibaic:q:yjjbfRbbgipsaoRbegqcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpklbaiaocdffaqc:q:yjjbfRbbfhokalc;abfhialcjefaX0meaihlamao9Rc;Fb0mbkkdnaiaX9pmbaici4hlinamao9RcK6mwa5aifhqdndndndndndnaOaico4fRbbalcoG4ciGarfPDbedibledibkaqpxbbbbbbbbbbbbbbbbpkbbxlkaqaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spkbbaaaoclffahc:q:yjjbfRbbfhoxikaqaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spkbbaaaocwffahc:q:yjjbfRbbfhoxdkaqaopbbbpkbbaoczfhoxekaqaopbbdaoRbbgacitc:q1jjbfpbibaac:q:yjjbfRbbgapsaoRbeghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpkbbaaaocdffahc:q:yjjbfRbbfhokalcdfhlaiczfgiaX6mbkkaohOaoTmoka5aXfh5a3cefg3cl9hmbkdndndndnawTmbasaYcd4fRbbglciGPlbedwbkaXTmdavcjdfaYfhlavaYfpbdbhgcbhoinalavcj;cbfaofpblbg8JaKaofpblbg8KpmbzeHdOiAlCvXoQrLg8LaQaofpblbg8MaLaofpblbg8NpmbzeHdOiAlCvXoQrLgypmbezHdiOAlvCXorQLg8Ecep9Ta8Epxeeeeeeeeeeeeeeeeg8Fp9op9Hp9rg8Eagp9Uggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp9Uggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp9Uggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp9Uggp9Abbbaladfglaga8LaypmwDKYqk8AExm35Ps8E8Fg8Ecep9Ta8Ea8Fp9op9Hp9rg8Ep9Uggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp9Uggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp9Uggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp9Uggp9Abbbaladfglaga8Ja8KpmwKDYq8AkEx3m5P8Es8Fg8Ja8Ma8NpmwKDYq8AkEx3m5P8Es8Fg8KpmbezHdiOAlvCXorQLg8Ecep9Ta8Ea8Fp9op9Hp9rg8Ep9Uggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp9Uggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp9Uggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp9Uggp9Abbbaladfglaga8Ja8KpmwDKYqk8AExm35Ps8E8Fg8Ecep9Ta8Ea8Fp9op9Hp9rg8Ep9Ug8Fp9Abbbaladfgla8Fa8Ea8Epmlvorlvorlvorlvorp9Ug8Fp9Abbbaladfgla8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9Ug8Fp9Abbbaladfgla8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9Uggp9AbbbaladfhlaoczfgoaX6mbxikkaXTmeavcjdfaYfhlavaYfpbdbhgcbhoinalavcj;cbfaofpblbg8JaKaofpblbg8KpmbzeHdOiAlCvXoQrLg8LaQaofpblbg8MaLaofpblbg8NpmbzeHdOiAlCvXoQrLgypmbezHdiOAlvCXorQLg8Ecep:nea8Epxebebebebebebebebg8Fp9op:bep9rg8Eagp:oeggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp:oeggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp:oeggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp:oeggp9Abbbaladfglaga8LaypmwDKYqk8AExm35Ps8E8Fg8Ecep:nea8Ea8Fp9op:bep9rg8Ep:oeggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp:oeggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp:oeggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp:oeggp9Abbbaladfglaga8Ja8KpmwKDYq8AkEx3m5P8Es8Fg8Ja8Ma8NpmwKDYq8AkEx3m5P8Es8Fg8KpmbezHdiOAlvCXorQLg8Ecep:nea8Ea8Fp9op:bep9rg8Ep:oeggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp:oeggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp:oeggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp:oeggp9Abbbaladfglaga8Ja8KpmwDKYqk8AExm35Ps8E8Fg8Ecep:nea8Ea8Fp9op:bep9rg8Ep:oeg8Fp9Abbbaladfgla8Fa8Ea8Epmlvorlvorlvorlvorp:oeg8Fp9Abbbaladfgla8Fa8Ea8EpmwDqkwDqkwDqkwDqkp:oeg8Fp9Abbbaladfgla8Fa8Ea8EpmxmPsxmPsxmPsxmPsp:oeggp9AbbbaladfhlaoczfgoaX6mbxdkkaXTmbcbhocbalcl4gl9Rc8FGhiavcjdfaYfhravaYfpbdbh8Finaravcj;cbfaofpblbggaKaofpblbg8JpmbzeHdOiAlCvXoQrLg8KaQaofpblbg8LaLaofpblbg8MpmbzeHdOiAlCvXoQrLg8NpmbezHdiOAlvCXorQLg8Eaip:Rea8Ealp:Sep9qg8Ea8Fp9rg8Fp9Abbbaradfgra8Fa8Ea8Epmlvorlvorlvorlvorp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9rg8Fp9Abbbaradfgra8Fa8Ka8NpmwDKYqk8AExm35Ps8E8Fg8Eaip:Rea8Ealp:Sep9qg8Ep9rg8Fp9Abbbaradfgra8Fa8Ea8Epmlvorlvorlvorlvorp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9rg8Fp9Abbbaradfgra8Faga8JpmwKDYq8AkEx3m5P8Es8Fgga8La8MpmwKDYq8AkEx3m5P8Es8Fg8JpmbezHdiOAlvCXorQLg8Eaip:Rea8Ealp:Sep9qg8Ep9rg8Fp9Abbbaradfgra8Fa8Ea8Epmlvorlvorlvorlvorp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9rg8Fp9Abbbaradfgra8Faga8JpmwDKYqk8AExm35Ps8E8Fg8Eaip:Rea8Ealp:Sep9qg8Ep9rg8Fp9Abbbaradfgra8Fa8Ea8Epmlvorlvorlvorlvorp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9rg8Fp9AbbbaradfhraoczfgoaX6mbkkaYclfgYad6mbkaHavcjdfaAad2;8qbbavavcjdfaAcufad2fad;8qbbaAazfhzc9:hoaOhxaOmbxlkkaeTmbaDalfhrcbhocuhlinaralaD9RglfaD6mdaPaeao9RaoaPfae6Eaofgoae6mbkaial9Rhxkcbc99amax9RakSEhoxekc9:hokavcj;kbf8Kjjjjbaokwbz:bjjjbk:TseHu8Jjjjjbc;ae9Rgv8Kjjjjbc9:hodnaeci9UgrcHfal0mbcuhoaiRbbgwc;WeGc;Ge9hmbawcsGgDce0mbavc;abfcFecje;8kbavcUf9cu83ibavc8Wf9cu83ibavcyf9cu83ibavcaf9cu83ibavcKf9cu83ibavczf9cu83ibav9cu83iwav9cu83ibaialfc9WfhqaicefgwarfhldnaeTmbcmcsaDceSEhkcbhxcbhmcbhrcbhicbhoindnalaq9nmbc9:hoxikdndnawRbbgDc;Ve0mbavc;abfaoaDcu7gPcl4fcsGcitfgsydlhzasydbhHdndnaDcsGgsak9pmbavaiaPfcsGcdtfydbaxasEhDaxasTgOfhxxekdndnascsSmbcehOasc987asamffcefhDxekalcefhDal8SbbgscFeGhPdndnascu9mmbaDhlxekalcvfhlaPcFbGhPcrhsdninaD8SbbgOcFbGastaPVhPaOcu9kmeaDcefhDascrfgsc8J9hmbxdkkaDcefhlkcehOaPce4cbaPceG9R7amfhDkaDhmkavc;abfaocitfgsaDBdbasazBdlavaicdtfaDBdbavc;abfaocefcsGcitfgsaHBdbasaDBdlaocdfhoaOaifhidnadcd9hmbabarcetfgsaH87ebasclfaD87ebascdfaz87ebxdkabarcdtfgsaHBdbascwfaDBdbasclfazBdbxekdnaDcpe0mbaxcefgOavaiaqaDcsGfRbbgscl49RcsGcdtfydbascz6gPEhDavaias9RcsGcdtfydbaOaPfgzascsGgOEhsaOThOdndnadcd9hmbabarcetfgHax87ebaHclfas87ebaHcdfaD87ebxekabarcdtfgHaxBdbaHcwfasBdbaHclfaDBdbkavaicdtfaxBdbavc;abfaocitfgHaDBdbaHaxBdlavaicefgicsGcdtfaDBdbavc;abfaocefcsGcitfgHasBdbaHaDBdlavaiaPfgicsGcdtfasBdbavc;abfaocdfcsGcitfgDaxBdbaDasBdlaocifhoaiaOfhiazaOfhxxekaxcbalRbbgHEgAaDc;:eSgDfhzaHcsGhCaHcl4hXdndnaHcs0mbazcefhOxekazhOavaiaX9RcsGcdtfydbhzkdndnaCmbaOcefhxxekaOhxavaiaH9RcsGcdtfydbhOkdndnaDTmbalcefhDxekalcdfhDal8SbegPcFeGhsdnaPcu9kmbalcofhAascFbGhscrhldninaD8SbbgPcFbGaltasVhsaPcu9kmeaDcefhDalcrfglc8J9hmbkaAhDxekaDcefhDkasce4cbasceG9R7amfgmhAkdndnaXcsSmbaDhsxekaDcefhsaD8SbbglcFeGhPdnalcu9kmbaDcvfhzaPcFbGhPcrhldninas8SbbgDcFbGaltaPVhPaDcu9kmeascefhsalcrfglc8J9hmbkazhsxekascefhskaPce4cbaPceG9R7amfgmhzkdndnaCcsSmbashlxekascefhlas8SbbgDcFeGhPdnaDcu9kmbascvfhOaPcFbGhPcrhDdninal8SbbgscFbGaDtaPVhPascu9kmealcefhlaDcrfgDc8J9hmbkaOhlxekalcefhlkaPce4cbaPceG9R7amfgmhOkdndnadcd9hmbabarcetfgDaA87ebaDclfaO87ebaDcdfaz87ebxekabarcdtfgDaABdbaDcwfaOBdbaDclfazBdbkavc;abfaocitfgDazBdbaDaABdlavaicdtfaABdbavc;abfaocefcsGcitfgDaOBdbaDazBdlavaicefgicsGcdtfazBdbavc;abfaocdfcsGcitfgDaABdbaDaOBdlavaiaHcz6aXcsSVfgicsGcdtfaOBdbaiaCTaCcsSVfhiaocifhokawcefhwaocsGhoaicsGhiarcifgrae6mbkkcbc99alaqSEhokavc;aef8Kjjjjbaok:clevu8Jjjjjbcz9Rhvdnaecvfal9nmbc9:skdnaiRbbc;:eGc;qeSmbcuskav9cb83iwaicefhoaialfc98fhrdnaeTmbdnadcdSmbcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcdtfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgiBdbalaiBdbawcefgwae9hmbxdkkcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcetfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgi87ebalaiBdbawcefgwae9hmbkkcbc99aoarSEk:SPliuo97eue978Jjjjjbca9Rhiaec98Ghldndnadcl9hmbdnalTmbcbhvabhdinadadpbbbgocKp:RecKp:Sep;6egraocwp:RecKp:Sep;6earp;Geaoczp:RecKp:Sep;6egwp;Gep;Kep;LegDpxbbbbbbbbbbbbbbbbp:2egqarpxbbbjbbbjbbbjbbbjgkp9op9rp;Kegrpxbb;:9cbb;:9cbb;:9cbb;:9cararp;MeaDaDp;Meawaqawakp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFbbbFbbbFbbbFbbbp9oaopxbbbFbbbFbbbFbbbFp9op9qarawp;Meaqp;Kecwp:RepxbFbbbFbbbFbbbFbbp9op9qaDawp;Meaqp;Keczp:RepxbbFbbbFbbbFbbbFbp9op9qpkbbadczfhdavclfgval6mbkkalaeSmeaipxbbbbbbbbbbbbbbbbgqpklbaiabalcdtfgdaeciGglcdtgv;8qbbdnalTmbaiaipblbgocKp:RecKp:Sep;6egraocwp:RecKp:Sep;6earp;Geaoczp:RecKp:Sep;6egwp;Gep;Kep;LegDaqp:2egqarpxbbbjbbbjbbbjbbbjgkp9op9rp;Kegrpxbb;:9cbb;:9cbb;:9cbb;:9cararp;MeaDaDp;Meawaqawakp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFbbbFbbbFbbbFbbbp9oaopxbbbFbbbFbbbFbbbFp9op9qarawp;Meaqp;Kecwp:RepxbFbbbFbbbFbbbFbbp9op9qaDawp;Meaqp;Keczp:RepxbbFbbbFbbbFbbbFbp9op9qpklbkadaiav;8qbbskdnalTmbcbhvabhdinadczfgxaxpbbbgopxbbbbbbFFbbbbbbFFgkp9oadpbbbgDaopmbediwDqkzHOAKY8AEgwczp:Reczp:Sep;6egraDaopmlvorxmPsCXQL358E8FpxFubbFubbFubbFubbp9op;7eawczp:Sep;6egwp;Gearp;Gep;Kep;Legopxbbbbbbbbbbbbbbbbp:2egqarpxbbbjbbbjbbbjbbbjgmp9op9rp;Kegrpxb;:FSb;:FSb;:FSb;:FSararp;Meaoaop;Meawaqawamp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFFbbFFbbFFbbFFbbp9oaoawp;Meaqp;Keczp:Rep9qgoarawp;Meaqp;KepxFFbbFFbbFFbbFFbbp9ogrpmwDKYqk8AExm35Ps8E8Fp9qpkbbadaDakp9oaoarpmbezHdiOAlvCXorQLp9qpkbbadcafhdavclfgval6mbkkalaeSmbaiczfpxbbbbbbbbbbbbbbbbgopklbaiaopklbaiabalcitfgdaeciGglcitgv;8qbbdnalTmbaiaipblzgopxbbbbbbFFbbbbbbFFgkp9oaipblbgDaopmbediwDqkzHOAKY8AEgwczp:Reczp:Sep;6egraDaopmlvorxmPsCXQL358E8FpxFubbFubbFubbFubbp9op;7eawczp:Sep;6egwp;Gearp;Gep;Kep;Legopxbbbbbbbbbbbbbbbbp:2egqarpxbbbjbbbjbbbjbbbjgmp9op9rp;Kegrpxb;:FSb;:FSb;:FSb;:FSararp;Meaoaop;Meawaqawamp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFFbbFFbbFFbbFFbbp9oaoawp;Meaqp;Keczp:Rep9qgoarawp;Meaqp;KepxFFbbFFbbFFbbFFbbp9ogrpmwDKYqk8AExm35Ps8E8Fp9qpklzaiaDakp9oaoarpmbezHdiOAlvCXorQLp9qpklbkadaiav;8qbbkk:oDllue97euv978Jjjjjbc8W9Rhidnaec98GglTmbcbhvabhoinaiaopbbbgraoczfgwpbbbgDpmlvorxmPsCXQL358E8Fgqczp:Segkclp:RepklbaopxbbjZbbjZbbjZbbjZpx;Zl81Z;Zl81Z;Zl81Z;Zl81Zakpxibbbibbbibbbibbbp9qp;6ep;NegkaraDpmbediwDqkzHOAKY8AEgrczp:Reczp:Sep;6ep;MegDaDp;Meakarczp:Sep;6ep;Megxaxp;Meakaqczp:Reczp:Sep;6ep;Megqaqp;Mep;Kep;Kep;Lepxbbbbbbbbbbbbbbbbp:4ep;Jepxb;:FSb;:FSb;:FSb;:FSgkp;Mepxbbn0bbn0bbn0bbn0grp;KepxFFbbFFbbFFbbFFbbgmp9oaxakp;Mearp;Keczp:Rep9qgxaDakp;Mearp;Keamp9oaqakp;Mearp;Keczp:Rep9qgkpmbezHdiOAlvCXorQLgrp5baipblbpEb:T:j83ibaocwfarp5eaipblbpEe:T:j83ibawaxakpmwDKYqk8AExm35Ps8E8Fgkp5baipblbpEd:T:j83ibaocKfakp5eaipblbpEi:T:j83ibaocafhoavclfgval6mbkkdnalaeSmbaiczfpxbbbbbbbbbbbbbbbbgkpklbaiakpklbaiabalcitfgoaeciGgvcitgw;8qbbdnavTmbaiaipblbgraipblzgDpmlvorxmPsCXQL358E8Fgqczp:Segkclp:RepklaaipxbbjZbbjZbbjZbbjZpx;Zl81Z;Zl81Z;Zl81Z;Zl81Zakpxibbbibbbibbbibbbp9qp;6ep;NegkaraDpmbediwDqkzHOAKY8AEgrczp:Reczp:Sep;6ep;MegDaDp;Meakarczp:Sep;6ep;Megxaxp;Meakaqczp:Reczp:Sep;6ep;Megqaqp;Mep;Kep;Kep;Lepxbbbbbbbbbbbbbbbbp:4ep;Jepxb;:FSb;:FSb;:FSb;:FSgkp;Mepxbbn0bbn0bbn0bbn0grp;KepxFFbbFFbbFFbbFFbbgmp9oaxakp;Mearp;Keczp:Rep9qgxaDakp;Mearp;Keamp9oaqakp;Mearp;Keczp:Rep9qgkpmbezHdiOAlvCXorQLgrp5baipblapEb:T:j83ibaiarp5eaipblapEe:T:j83iwaiaxakpmwDKYqk8AExm35Ps8E8Fgkp5baipblapEd:T:j83izaiakp5eaipblapEi:T:j83iKkaoaiaw;8qbbkk;uddiue978Jjjjjbc;ab9Rhidnadcd4ae2glc98GgvTmbcbheabhdinadadpbbbgocwp:Recwp:Sep;6eaocep:SepxbbjFbbjFbbjFbbjFp9opxbbjZbbjZbbjZbbjZp:Uep;Mepkbbadczfhdaeclfgeav6mbkkdnavalSmbaic8WfpxbbbbbbbbbbbbbbbbgopklbaicafaopklbaiczfaopklbaiaopklbaiabavcdtfgdalciGgecdtgv;8qbbdnaeTmbaiaipblbgocwp:Recwp:Sep;6eaocep:SepxbbjFbbjFbbjFbbjFp9opxbbjZbbjZbbjZbbjZp:Uep;Mepklbkadaiav;8qbbkk9teiucbcbydj1jjbgeabcifc98GfgbBdj1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaikkkebcjwklz:Dbb",s=new Uint8Array([0,97,115,109,1,0,0,0,1,4,1,96,0,0,3,3,2,0,0,5,3,1,0,1,12,1,0,10,22,2,12,0,65,0,65,0,65,0,252,10,0,0,11,7,0,65,0,253,15,26,11]),r=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var a=WebAssembly.validate(s)?o(e):o(t),n,i=WebAssembly.instantiate(a,{}).then(function(p){n=p.instance,n.exports.__wasm_call_ctors()});function o(p){for(var y=new Uint8Array(p.length),v=0;v<p.length;++v){var w=p.charCodeAt(v);y[v]=w>96?w-97:w>64?w-39:w+4}for(var x=0,v=0;v<p.length;++v)y[x++]=y[v]<60?r[y[v]]:(y[v]-60)*64+y[++v];return y.buffer.slice(0,x)}function c(p,y,v,w,x,E,A){var T=p.exports.sbrk,R=w+3&-4,I=T(R*x),N=T(E.length),C=new Uint8Array(p.exports.memory.buffer);C.set(E,N);var _=y(I,w,x,N,E.length);if(_==0&&A&&A(I,R,x),v.set(C.subarray(I,I+w*x)),T(I-T(0)),_!=0)throw new Error("Malformed buffer data: "+_)}var l={NONE:"",OCTAHEDRAL:"meshopt_decodeFilterOct",QUATERNION:"meshopt_decodeFilterQuat",EXPONENTIAL:"meshopt_decodeFilterExp"},d={ATTRIBUTES:"meshopt_decodeVertexBuffer",TRIANGLES:"meshopt_decodeIndexBuffer",INDICES:"meshopt_decodeIndexSequence"},f=[],b=0;function m(p){var y={object:new Worker(p),pending:0,requests:{}};return y.object.onmessage=function(v){var w=v.data;y.pending-=w.count,y.requests[w.id][w.action](w.value),delete y.requests[w.id]},y}function h(p){for(var y="self.ready = WebAssembly.instantiate(new Uint8Array(["+new Uint8Array(a)+"]), {}).then(function(result) { result.instance.exports.__wasm_call_ctors(); return result.instance; });self.onmessage = "+g.name+";"+c.toString()+g.toString(),v=new Blob([y],{type:"text/javascript"}),w=URL.createObjectURL(v),x=f.length;x<p;++x)f[x]=m(w);for(var x=p;x<f.length;++x)f[x].object.postMessage({});f.length=p,URL.revokeObjectURL(w)}function u(p,y,v,w,x){for(var E=f[0],A=1;A<f.length;++A)f[A].pending<E.pending&&(E=f[A]);return new Promise(function(T,R){var I=new Uint8Array(v),N=++b;E.pending+=p,E.requests[N]={resolve:T,reject:R},E.object.postMessage({id:N,count:p,size:y,source:I,mode:w,filter:x},[I.buffer])})}function g(p){var y=p.data;if(!y.id)return self.close();self.ready.then(function(v){try{var w=new Uint8Array(y.count*y.size);c(v,v.exports[y.mode],w,y.count,y.size,y.source,v.exports[y.filter]),self.postMessage({id:y.id,count:y.count,action:"resolve",value:w},[w.buffer])}catch(x){self.postMessage({id:y.id,count:y.count,action:"reject",value:x})}})}return{ready:i,supported:!0,useWorkers:function(p){h(p)},decodeVertexBuffer:function(p,y,v,w,x){c(n,n.exports.meshopt_decodeVertexBuffer,p,y,v,w,n.exports[l[x]])},decodeIndexBuffer:function(p,y,v,w){c(n,n.exports.meshopt_decodeIndexBuffer,p,y,v,w)},decodeIndexSequence:function(p,y,v,w){c(n,n.exports.meshopt_decodeIndexSequence,p,y,v,w)},decodeGltfBuffer:function(p,y,v,w,x,E){c(n,n.exports[d[x]],p,y,v,w,n.exports[l[E]])},decodeGltfBufferAsync:function(p,y,v,w,x){return f.length>0?u(p,y,v,d[w],l[x]):i.then(function(){var E=new Uint8Array(p*y);return c(n,n.exports[d[w]],E,p,y,v,n.exports[l[x]]),E})}}})();var ET=(function(){var t="b9H79Tebbbetm9Geueu9Geub9Gbb9Gsuuuuuuuuuuuu99uueu9Gvuuuuub9Gruuuuuuub9Gvuuuuue999Gvuuuuueu9Gquuuuuuu99uueu9Gwuuuuuu99ueu9Giuuue999Gluuuueu9GiuuueuiOHdilvorlwiDqkbxxbelve9Weiiviebeoweuec:G:Pdkr:Tewo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bbz9TW79O9V9Wt9F79P9T9W29P9M95br8E9TW79O9V9Wt9F79P9T9W29P9M959x9Pt9OcttV9P9I91tW7bwQ9TW79O9V9Wt9F79P9T9W29P9M959q9V9P9Ut7bDX9TW79O9V9Wt9F79P9T9W29P9M959t9J9H2Wbqa9TW79O9V9Wt9F9V9Wt9P9T9P96W9wWVtW94SWt9J9O9sW9T9H9Wbkl79IV9RbxDwebcekdzsq;B:xeHdbkM9Hi8Au8A99Au8Jjjjjbc;W;qb9Rgs8Kjjjjbcbhzascxfcbc;Kbz:ojjjb8AdnabaeSmbabaeadcdtz:njjjb8AkdndnamcdGmbascxfhHcbhOxekasalcrfci4gecbyd:m:jjjbHjjjjbbgABdxasceBd2aAcbaez:ojjjbhCcbhlcbhednadTmbcbhlabheadhAinaCaeydbgXci4fgQaQRbbgQceaXcrGgXtV86bbaQcu7aX4ceGalfhlaeclfheaAcufgAmbkcualcdtalcFFFFi0EhekascCfhHasaecbyd:m:jjjbHjjjjbbgOBdzascdBd2alcd4alfhXcehAinaAgecethAaeaX6mbkcdhzcbhLascuaecdtgAaecFFFFi0Ecbyd:m:jjjbHjjjjbbgXBdCasciBd2aXcFeaAz:ojjjbhKdnadTmbaecufhYcbh8AindndnaKabaLcdtfgEydbgQc:v;t;h;Ev2aYGgXcdtfgCydbgAcuSmbceheinaOaAcdtfydbaQSmdaXaefhAaecefheaKaAaYGgXcdtfgCydbgAcu9hmbkkaOa8AcdtfaQBdbaCa8ABdba8AhAa8Acefh8AkaEaABdbaLcefgLad9hmbkkaKcbyd1:jjjbH:bjjjbbascdBd2kcbh3aHcualcefgecdtaecFFFFi0Ecbyd:m:jjjbHjjjjbbg5Bdbasa5BdlasazceVgeBd2ascxfaecdtfcuadcitadcFFFFe0Ecbyd:m:jjjbHjjjjbbg8EBdbasa8EBdwasazcdfgeBd2asclfabadalcbz:cjjjbascxfaecdtfcualcdtgealcFFFFi0Eg8Fcbyd:m:jjjbHjjjjbbgABdbasazcifgXBd2ascxfaXcdtfa8Fcbyd:m:jjjbHjjjjbbgaBdbasazclVBd2aAaaaialavaOascxfz:djjjbalcbyd:m:jjjbHjjjjbbhCascxfasyd2ghcdtfaCBdbasahcefgXBd2ascxfaXcdtfa8Fcbyd:m:jjjbHjjjjbbgXBdbasahcdfgQBd2ascxfaQcdtfa8Fcbyd:m:jjjbHjjjjbbgQBdbasahcifggBd2aXcFeaez:ojjjbh8JaQcFeaez:ojjjbh8KdnalTmba8Ecwfh8Lindna5a3gQcefg3cdtfydbgKa5aQcdtgefydbgXSmbaKaX9Rhza8EaXcitfhHa8Kaefh8Ma8JaefhEcbhYindndnaHaYcitfydbg8AaQ9hmbaEaQBdba8MaQBdbxekdna5a8Acdtg8NfgeclfydbgXaeydbgeSmba8EaecitgKfydbaQSmeaXae9Rhyaecu7aXfhLa8LaKfhXcbheinaLaeSmeaecefheaXydbhKaXcwfhXaKaQ9hmbkaeay6meka8Ka8NfgeaQa8AaeydbcuSEBdbaEa8AaQaEydbcuSEBdbkaYcefgYaz9hmbkka3al9hmbkaAhXaahQa8KhKa8JhYcbheindndnaeaXydbg8A9hmbdnaeaQydbg8A9hmbaYydbh8AdnaKydbgLcu9hmba8Acu9hmbaCaefcb86bbxikaCaefhEdnaeaLSmbaea8ASmbaEce86bbxikaEcl86bbxdkdnaeaaa8AcdtgLfydb9hmbdnaKydbgEcuSmbaeaESmbaYydbgzcuSmbaeazSmba8KaLfydbgHcuSmbaHa8ASmba8JaLfydbgLcuSmbaLa8ASmbdnaAaEcdtfydbg8AaAaLcdtfydb9hmba8AaAazcdtfydbgLSmbaLaAaHcdtfydb9hmbaCaefcd86bbxlkaCaefcl86bbxikaCaefcl86bbxdkaCaefcl86bbxekaCaefaCa8AfRbb86bbkaXclfhXaQclfhQaKclfhKaYclfhYalaecefge9hmbkdnaqTmbdndnaOTmbaOheaAhXalhQindnaqaeydbfRbbTmbaCaXydbfcl86bbkaeclfheaXclfhXaQcufgQmbxdkkaAhealhXindnaqRbbTmbaCaeydbfcl86bbkaqcefhqaeclfheaXcufgXmbkkaAhealhQaChXindnaCaeydbfRbbcl9hmbaXcl86bbkaeclfheaXcefhXaQcufgQmbkkamceGTmbaChealhXindnaeRbbce9hmbaecl86bbkaecefheaXcufgXmbkkascxfagcdtfcualcx2alc;v:Q;v:Qe0Ecbyd:m:jjjbHjjjjbbg3BdbasahclfgHBd2a3aialavaOz:ejjjbh8PdndnaDmbcbhgcbh8Lxekcbh8LawhecbhXindnaeIdbJbbbb9ETmbasc;Wbfa8LcdtfaXBdba8Lcefh8LkaeclfheaDaXcefgX9hmbkascxfaHcdtfcua8Lal2gecdtaecFFFFi0Ecbyd:m:jjjbHjjjjbbggBdbasahcvfgHBd2alTmba8LTmbarcd4hEdnaOTmba8Lcdthzcbh8AaghLinaoaOa8AcdtfydbaE2cdtfhYasc;WbfheaLhXa8LhQinaXaYaeydbcdtgKfIdbawaKfIdbNUdbaeclfheaXclfhXaQcufgQmbkaLazfhLa8Acefg8Aal9hmbxdkka8Lcdthzcbh8AaghLinaoa8AaE2cdtfhYasc;WbfheaLhXa8LhQinaXaYaeydbcdtgKfIdbawaKfIdbNUdbaeclfheaXclfhXaQcufgQmbkaLazfhLa8Acefg8Aal9hmbkkascxfaHcdtfcualc8S2gealc;D;O;f8U0EgQcbyd:m:jjjbHjjjjbbgXBdbasaHcefgKBd2aXcbaez:ojjjbhqdndndna8LTmbascxfaKcdtfaQcbyd:m:jjjbHjjjjbbgvBdbasaHcdfgXBd2avcbaez:ojjjb8AascxfaXcdtfcua8Lal2gecltgXaecFFFFb0Ecbyd:m:jjjbHjjjjbbgiBdbasaHcifBd2aicbaXz:ojjjb8AadmexdkcbhvcbhiadTmekcbhYabhXindna3aXclfydbg8Acx2fgeIdba3aXydbgLcx2fgQIdbgI:tg8Ra3aXcwfydbgEcx2fgKIdlaQIdlg8S:tgRNaKIdbaI:tg8UaeIdla8S:tg8VN:tg8Wa8WNa8VaKIdwaQIdwg8X:tg8YNaRaeIdwa8X:tg8VN:tgRaRNa8Va8UNa8Ya8RN:tg8Ra8RNMM:rg8UJbbbb9ETmba8Wa8U:vh8Wa8Ra8U:vh8RaRa8U:vhRkaqaAaLcdtfydbc8S2fgeaRa8U:rg8UaRNNg8VaeIdbMUdbaea8Ra8Ua8RNg8ZNg8YaeIdlMUdlaea8Wa8Ua8WNg80Ng81aeIdwMUdwaea8ZaRNg8ZaeIdxMUdxaea80aRNgBaeIdzMUdzaea80a8RNg80aeIdCMUdCaeaRa8Ua8Wa8XNaRaINa8Sa8RNMM:mg8SNgINgRaeIdKMUdKaea8RaINg8RaeId3MUd3aea8WaINg8WaeIdaMUdaaeaIa8SNgIaeId8KMUd8Kaea8UaeIdyMUdyaqaAa8Acdtfydbc8S2fgea8VaeIdbMUdbaea8YaeIdlMUdlaea81aeIdwMUdwaea8ZaeIdxMUdxaeaBaeIdzMUdzaea80aeIdCMUdCaeaRaeIdKMUdKaea8RaeId3MUd3aea8WaeIdaMUdaaeaIaeId8KMUd8Kaea8UaeIdyMUdyaqaAaEcdtfydbc8S2fgea8VaeIdbMUdbaea8YaeIdlMUdlaea81aeIdwMUdwaea8ZaeIdxMUdxaeaBaeIdzMUdzaea80aeIdCMUdCaeaRaeIdKMUdKaea8RaeId3MUd3aea8WaeIdaMUdaaeaIaeId8KMUd8Kaea8UaeIdyMUdyaXcxfhXaYcifgYad6mbkcbhzabhLinabazcdtfh8AcbhXinaCa8AaXc;a1jjbfydbcdtfydbgQfRbbhedndnaCaLaXfydbgKfRbbgYc99fcFeGcpe0mbaec99fcFeGc;:e6mekdnaYcufcFeGce0mba8JaKcdtfydbaQ9hmekdnaecufcFeGce0mba8KaQcdtfydbaK9hmekdnaYcv2aefc:G1jjbfRbbTmbaAaQcdtfydbaAaKcdtfydb0mekJbbacJbbacJbbjZaecFeGceSEaYceSEh80dna3a8AaXc;e1jjbfydbcdtfydbcx2fgeIdwa3aKcx2fgYIdwg8S:tg8Wa3aQcx2fgEIdwa8S:tgRaRNaEIdbaYIdbg8X:tg8Ra8RNaEIdlaYIdlg8V:tg8Ua8UNMMgINa8WaRNaeIdba8X:tg81a8RNa8UaeIdla8V:tg8ZNMMg8YaRN:tg8Wa8WNa81aINa8Ya8RN:tgRaRNa8ZaINa8Ya8UN:tg8Ra8RNMM:rg8UJbbbb9ETmba8Wa8U:vh8Wa8Ra8U:vh8RaRa8U:vhRkaqaAaKcdtfydbc8S2fgeaRa80aI:rNg8UaRNNg8YaeIdbMUdbaea8Ra8Ua8RNg80Ng81aeIdlMUdlaea8Wa8Ua8WNgINg8ZaeIdwMUdwaea80aRNg80aeIdxMUdxaeaIaRNgBaeIdzMUdzaeaIa8RNg83aeIdCMUdCaeaRa8Ua8Wa8SNaRa8XNa8Va8RNMM:mg8SNgINgRaeIdKMUdKaea8RaINg8RaeId3MUd3aea8WaINg8WaeIdaMUdaaeaIa8SNgIaeId8KMUd8Kaea8UaeIdyMUdyaqaAaQcdtfydbc8S2fgea8YaeIdbMUdbaea81aeIdlMUdlaea8ZaeIdwMUdwaea80aeIdxMUdxaeaBaeIdzMUdzaea83aeIdCMUdCaeaRaeIdKMUdKaea8RaeId3MUd3aea8WaeIdaMUdaaeaIaeId8KMUd8Kaea8UaeIdyMUdykaXclfgXcx9hmbkaLcxfhLazcifgzad6mbka8LTmbcbhLinJbbbbh8Xa3abaLcdtfgeclfydbgEcx2fgXIdwa3aeydbgzcx2fgQIdwg8Z:tg8Ra8RNaXIdbaQIdbgB:tg8Wa8WNaXIdlaQIdlg83:tg8Ua8UNMMg80a3aecwfydbgHcx2fgeIdwa8Z:tgINa8Ra8RaINa8WaeIdbaB:tg8SNa8UaeIdla83:tg8VNMMgRN:tJbbbbJbbjZa80aIaINa8Sa8SNa8Va8VNMMg81NaRaRN:tg8Y:va8YJbbbb9BEg8YNhUa81a8RNaIaRN:ta8YNh85a80a8VNa8UaRN:ta8YNh86a81a8UNa8VaRN:ta8YNh87a80a8SNa8WaRN:ta8YNh88a81a8WNa8SaRN:ta8YNh89a8Wa8VNa8Sa8UN:tgRaRNa8UaINa8Va8RN:tgRaRNa8Ra8SNaIa8WN:tgRaRNMM:rJbbbZNhRagaza8L2gwcdtfhXagaHa8L2g8NcdtfhQagaEa8L2g5cdtfhKa8Z:mh8:a83:mhZaB:mhncbhYa8Lh8AJbbbbh8VJbbbbh8YJbbbbh80Jbbbbh81Jbbbbh8ZJbbbbhBJbbbbh83JbbbbhcJbbbbh9cinasc;WbfaYfgecwfaRa85aKIdbaXIdbgI:tg8UNaUaQIdbaI:tg8SNMg8RNUdbaeclfaRa87a8UNa86a8SNMg8WNUdbaeaRa89a8UNa88a8SNMg8UNUdbaecxfaRa8:a8RNaZa8WNaIana8UNMMMgINUdbaRa8Ra8WNNa81Mh81aRa8Ra8UNNa8ZMh8ZaRa8Wa8UNNaBMhBaRaIaINNa8XMh8XaRa8RaINNa8VMh8VaRa8WaINNa8YMh8YaRa8UaINNa80Mh80aRa8Ra8RNNa83Mh83aRa8Wa8WNNacMhcaRa8Ua8UNNa9cMh9caXclfhXaKclfhKaQclfhQaYczfhYa8Acufg8Ambkavazc8S2fgea9caeIdbMUdbaeacaeIdlMUdlaea83aeIdwMUdwaeaBaeIdxMUdxaea8ZaeIdzMUdzaea81aeIdCMUdCaea80aeIdKMUdKaea8YaeId3MUd3aea8VaeIdaMUdaaea8XaeId8KMUd8KaeaRaeIdyMUdyavaEc8S2fgea9caeIdbMUdbaeacaeIdlMUdlaea83aeIdwMUdwaeaBaeIdxMUdxaea8ZaeIdzMUdzaea81aeIdCMUdCaea80aeIdKMUdKaea8YaeId3MUd3aea8VaeIdaMUdaaea8XaeId8KMUd8KaeaRaeIdyMUdyavaHc8S2fgea9caeIdbMUdbaeacaeIdlMUdlaea83aeIdwMUdwaeaBaeIdxMUdxaea8ZaeIdzMUdzaea81aeIdCMUdCaea80aeIdKMUdKaea8YaeId3MUd3aea8VaeIdaMUdaaea8XaeId8KMUd8KaeaRaeIdyMUdyaiawcltfh8AcbhXa8LhKina8AaXfgeasc;WbfaXfgQIdbaeIdbMUdbaeclfgYaQclfIdbaYIdbMUdbaecwfgYaQcwfIdbaYIdbMUdbaecxfgeaQcxfIdbaeIdbMUdbaXczfhXaKcufgKmbkaia5cltfh8AcbhXa8LhKina8AaXfgeasc;WbfaXfgQIdbaeIdbMUdbaeclfgYaQclfIdbaYIdbMUdbaecwfgYaQcwfIdbaYIdbMUdbaecxfgeaQcxfIdbaeIdbMUdbaXczfhXaKcufgKmbkaia8Ncltfh8AcbhXa8LhKina8AaXfgeasc;WbfaXfgQIdbaeIdbMUdbaeclfgYaQclfIdbaYIdbMUdbaecwfgYaQcwfIdbaYIdbMUdbaecxfgeaQcxfIdbaeIdbMUdbaXczfhXaKcufgKmbkaLcifgLad6mbkkcbhQdndnamcwGgJmbJbbbbh8Vcbh9ecbhocbhhxekcbh9ea8Fcbyd:m:jjjbHjjjjbbhhascxfasyd2gecdtfahBdbasaecefgXBd2ascxfaXcdtfcuahalabadaAz:fjjjbgKcltaKcjjjjiGEcbyd:m:jjjbHjjjjbbgoBdbasaecdfBd2aoaKaha3alz:gjjjbJFFuuh8VaKTmbaoheaKhXinaeIdbgRa8Va8VaR9EEh8VaeclfheaXcufgXmbkaKh9ekasydlhTdnalTmbaTclfheaTydbhKaChXalhYcbhQincbaeydbg8AaK9RaXRbbcpeGEaQfhQaXcefhXaeclfhea8AhKaYcufgYmbkaQce4hQkcuadaQ9RcifgScx2aSc;v:Q;v:Qe0Ecbyd:m:jjjbHjjjjbbhDascxfasyd2g9hcdtfaDBdbasa9hcefgeBd2ascxfaecdtfcuaScdtaScFFFFi0Ecbyd:m:jjjbHjjjjbbgrBdbasa9hcdfgeBd2ascxfaecdtfa8Fcbyd:m:jjjbHjjjjbbgyBdbasa9hcifgeBd2ascxfaecdtfalcbyd:m:jjjbHjjjjbbg9iBdbasa9hclfg6Bd2axaxNa8PJbbjZamclGEgUaUN:vh9cJbbbbhcdnadak9nmbdnaSci6mba8Lclth9kaDcwfh0Jbbbbh83JbbbbhcinasclfabadalaAz:cjjjbabhzcbh8Ecbh8Finaba8FcdtfhHcbheindnaAazaefydbgQcdtgEfydbgYaAaHaec;q1jjbfydbcdtfydbgXcdtgwfydbg8ASmbaCaXfRbbgLcv2aCaQfRbbgKfc;G1jjbfRbbg5aKcv2aLfg8Nc;G1jjbfRbbg8MVcFeGTmbdna8AaY9nmba8Nc:G1jjbfRbbcFeGmekaKcufhYdnaKaL9hmbaYcFeGce0mba8JaEfydbaX9hmekdndnaKclSmbaLcl9hmekdnaYcFeGce0mba8JaEfydbaX9hmdkaLcufcFeGce0mba8KawfydbaQ9hmekaDa8Ecx2fgKaXaQa8McFeGgYEBdlaKaQaXaYEBdbaKaYa5Gcb9hBdwa8Ecefh8Ekaeclfgecx9hmbkdna8Fcifg8Fad9pmbazcxfhza8EcifaS9nmekka8ETmdcbhLinaqaAaDaLcx2fgKydbgYcdtgzfydbc8S2fgeIdwa3aKydlg8Acx2fgXIdwg8WNaeIdzaXIdbg8UNaeIdaMgRaRMMa8WNaeIdlaXIdlgINaeIdCa8WNaeId3MgRaRMMaINaeIdba8UNaeIdxaINaeIdKMgRaRMMa8UNaeId8KMMM:lhRJbbbbJbbjZaeIdyg8R:va8RJbbbb9BEh8RdndnaKydwgEmbJFFuuh8YxekJbbbbJbbjZaqaAa8Acdtfydbc8S2fgeIdyg8S:va8SJbbbb9BEaeIdwa3aYcx2fgXIdwg8SNaeIdzaXIdbg8XNaeIdaMg8Ya8YMMa8SNaeIdlaXIdlg8YNaeIdCa8SNaeId3Mg8Sa8SMMa8YNaeIdba8XNaeIdxa8YNaeIdKMg8Sa8SMMa8XNaeId8KMMM:lNh8Yka8RaRNh80dna8LTmbavaYc8S2fgQIdwa8WNaQIdza8UNaQIdaMgRaRMMa8WNaQIdlaINaQIdCa8WNaQId3MgRaRMMaINaQIdba8UNaQIdxaINaQIdKMgRaRMMa8UNaQId8KMMMhRaga8Aa8L2gHcdtfhXaiaYa8L2gwcltfheaQIdyh8Sa8LhQinaXIdbg8Ra8Ra8SNaecxfIdba8WaecwfIdbNa8UaeIdbNaIaeclfIdbNMMMg8Ra8RM:tNaRMhRaXclfhXaeczfheaQcufgQmbkdndnaEmbJbbbbh8Rxekava8Ac8S2fgQIdwa3aYcx2fgeIdwg8UNaQIdzaeIdbgINaQIdaMg8Ra8RMMa8UNaQIdlaeIdlg8SNaQIdCa8UNaQId3Mg8Ra8RMMa8SNaQIdbaINaQIdxa8SNaQIdKMg8Ra8RMMaINaQId8KMMMh8RagawcdtfhXaiaHcltfheaQIdyh8Xa8LhQinaXIdbg8Wa8Wa8XNaecxfIdba8UaecwfIdbNaIaeIdbNa8SaeclfIdbNMMMg8Wa8WM:tNa8RMh8RaXclfhXaeczfheaQcufgQmbka8R:lh8Rka80aR:lMh80a8Ya8RMh8YaCaYfRbbcd9hmbdna8Ka8Ja8Jazfydba8ASEaaazfydbgHcdtfydbgzcu9hmbaaa8AcdtfydbhzkavaHc8S2fgQIdwa3azcx2fgeIdwg8WNaQIdzaeIdbg8UNaQIdaMgRaRMMa8WNaQIdlaeIdlgINaQIdCa8WNaQId3MgRaRMMaINaQIdba8UNaQIdxaINaQIdKMgRaRMMa8UNaQId8KMMMhRagaza8L2gwcdtfhXaiaHa8L2g8NcltfheaQIdyh8Sa8LhQinaXIdbg8Ra8Ra8SNaecxfIdba8WaecwfIdbNa8UaeIdbNaIaeclfIdbNMMMg8Ra8RM:tNaRMhRaXclfhXaeczfheaQcufgQmbkdndnaEmbJbbbbh8Rxekavazc8S2fgQIdwa3aHcx2fgeIdwg8UNaQIdzaeIdbgINaQIdaMg8Ra8RMMa8UNaQIdlaeIdlg8SNaQIdCa8UNaQId3Mg8Ra8RMMa8SNaQIdbaINaQIdxa8SNaQIdKMg8Ra8RMMaINaQId8KMMMh8Raga8NcdtfhXaiawcltfheaQIdyh8Xa8LhQinaXIdbg8Wa8Wa8XNaecxfIdba8UaecwfIdbNaIaeIdbNa8SaeclfIdbNMMMg8Wa8WM:tNa8RMh8RaXclfhXaeczfheaQcufgQmbka8R:lh8Rka80aR:lMh80a8Ya8RMh8YkaKa80a8Ya80a8Y9FgeEUdwaKa8AaYaeaETVgeEBdlaKaYa8AaeEBdbaLcefgLa8E9hmbkasc;Wbfcbcj;qbz:ojjjb8Aa0hea8EhXinasc;WbfaeydbcA4cF8FGgQcFAaQcFA6EcdtfgQaQydbcefBdbaecxfheaXcufgXmbkcbhecbhXinasc;WbfaefgQydbhKaQaXBdbaKaXfhXaeclfgecj;qb9hmbkcbhea0hXinasc;WbfaXydbcA4cF8FGgQcFAaQcFA6EcdtfgQaQydbgQcefBdbaraQcdtfaeBdbaXcxfhXa8Eaecefge9hmbkadak9RgQci9Uh9mdnalTmbcbheayhXinaXaeBdbaXclfhXalaecefge9hmbkkcbh9na9icbalz:ojjjbh8FaQcO9Uh9oa9mce4h9pasydwh9qcbh8Mcbh5dninaDara5cdtfydbcx2fg8NIdwgRa9c9Emea8Ma9m9pmeJFFuuh8Rdna9pa8E9pmbaDara9pcdtfydbcx2fIdwJbb;aZNh8RkdnaRa8R9ETmbaRac9ETmba8Ma9o0mdkdna8FaAa8NydlgHcdtg9rfydbgKfg9sRbba8FaAa8Nydbgzcdtg9tfydbgefg9uRbbVmbaCazfRbbh9vdnaTaecdtfgXclfydbgQaXydbgXSmbaQaX9RhYa3aKcx2fhLa3aecx2fhEa9qaXcitfhecbhXcehwdnindnayaeydbcdtfydbgQaKSmbayaeclfydbcdtfydbg8AaKSmbaQa8ASmba3a8Acx2fg8AIdba3aQcx2fgQIdbg8W:tgRaEIdlaQIdlg8U:tg8XNaEIdba8W:tg8Ya8AIdla8U:tg8RN:tgIaRaLIdla8U:tg80NaLIdba8W:tg81a8RN:tg8UNa8RaEIdwaQIdwg8S:tg8ZNa8Xa8AIdwa8S:tg8WN:tg8Xa8RaLIdwa8S:tgBNa80a8WN:tg8RNa8Wa8YNa8ZaRN:tg8Sa8Wa81NaBaRN:tgRNMMaIaINa8Xa8XNa8Sa8SNMMa8Ua8UNa8Ra8RNaRaRNMMN:rJbbj8:N9FmdkaecwfheaXcefgXaY6hwaYaX9hmbkkawceGTmba9pcefh9pxekdndndndna9vc9:fPdebdkazheinayaecdtgefaHBdbaaaefydbgeaz9hmbxikkdna8Ka8Ja8Ja9tfydbaHSEaaa9tfydbgzcdtfydbgecu9hmbaaa9rfydbhekaya9tfaHBdbaehHkayazcdtfaHBdbka9uce86bba9sce86bba8NIdwgRacacaR9DEhca9ncefh9ncecda9vceSEa8Mfh8Mka5cefg5a8E9hmbkka9nTmddnalTmbcbh8AcbhEindnayaEcdtgefydbgQaESmbaAaQcdtfydbhzdnaEaAaefydb9hgHmbaqazc8S2fgeaqaEc8S2fgXIdbaeIdbMUdbaeaXIdlaeIdlMUdlaeaXIdwaeIdwMUdwaeaXIdxaeIdxMUdxaeaXIdzaeIdzMUdzaeaXIdCaeIdCMUdCaeaXIdKaeIdKMUdKaeaXId3aeId3MUd3aeaXIdaaeIdaMUdaaeaXId8KaeId8KMUd8KaeaXIdyaeIdyMUdyka8LTmbavaQc8S2fgeavaEc8S2gwfgXIdbaeIdbMUdbaeaXIdlaeIdlMUdlaeaXIdwaeIdwMUdwaeaXIdxaeIdxMUdxaeaXIdzaeIdzMUdzaeaXIdCaeIdCMUdCaeaXIdKaeIdKMUdKaeaXId3aeId3MUd3aeaXIdaaeIdaMUdaaeaXId8KaeId8KMUd8KaeaXIdyaeIdyMUdya9kaQ2hLaihXa8LhKinaXaLfgeaXa8AfgQIdbaeIdbMUdbaeclfgYaQclfIdbaYIdbMUdbaecwfgYaQcwfIdbaYIdbMUdbaecxfgeaQcxfIdbaeIdbMUdbaXczfhXaKcufgKmbkaHmbJbbbbJbbjZaqawfgeIdygR:vaRJbbbb9BEaeIdwa3azcx2fgXIdwgRNaeIdzaXIdbg8RNaeIdaMg8Wa8WMMaRNaeIdlaXIdlg8WNaeIdCaRNaeId3MgRaRMMa8WNaeIdba8RNaeIdxa8WNaeIdKMgRaRMMa8RNaeId8KMMM:lNgRa83a83aR9DEh83ka8Aa9kfh8AaEcefgEal9hmbkcbhXa8JheindnaeydbgQcuSmbdnaXayaQcdtgKfydbgQ9hmbcuhQa8JaKfydbgKcuSmbayaKcdtfydbhQkaeaQBdbkaeclfhealaXcefgX9hmbkcbhXa8KheindnaeydbgQcuSmbdnaXayaQcdtgKfydbgQ9hmbcuhQa8KaKfydbgKcuSmbayaKcdtfydbhQkaeaQBdbkaeclfhealaXcefgX9hmbkka83aca8LEh83cbhKabhecbhYindnayaeydbcdtfydbgXayaeclfydbcdtfydbgQSmbaXayaecwfydbcdtfydbg8ASmbaQa8ASmbabaKcdtfgLaXBdbaLcwfa8ABdbaLclfaQBdbaKcifhKkaecxfheaYcifgYad6mbkdndnaJTmbaKak9nmba8Va839FTmbcbhdabhecbhXindnaoahaeydbgQcdtfydbcdtfIdba839ETmbabadcdtfgYaQBdbaYclfaeclfydbBdbaYcwfaecwfydbBdbadcifhdkaecxfheaXcifgXaK6mbkJFFuuh8Va9eTmeaohea9ehXJFFuuhRinaeIdbg8RaRaRa8R9EEg8WaRa8Ra839EgQEhRa8Wa8VaQEh8VaeclfheaXcufgXmbxdkkaKhdkadak0mbxdkkasclfabadalaAz:cjjjbkdndnadak0mbadhXxekdnaJmbadhXxekdna8Va9c9FmbadhXxekina8VJbb;aZNgRa9caRa9c9DEh8WJbbbbhRdna9eTmbaohea9ehAinaeIdbg8RaRa8Ra8W9FEaRa8RaR9EEhRaeclfheaAcufgAmbkkcbhXabhecbhAindnaoahaeydbgQcdtfydbcdtfIdba8W9ETmbabaXcdtfgKaQBdbaKclfaeclfydbBdbaKcwfaecwfydbBdbaXcifhXkaecxfheaAcifgAad6mbkJFFuuh8Vdna9eTmbaohea9ehAJFFuuh8RinaeIdbg8Ua8Ra8Ra8U9EEgIa8Ra8Ua8W9EgQEh8RaIa8VaQEh8VaeclfheaAcufgAmbkkdnaXad9hmbadhXxdkaRacacaR9DEhcaXak9nmeaXhda8Va9c9FmbkkdnamcjjjjlGTmbaOmbaXTmbcbh8AabheinaCaeydbgKfRbbc3thLaecwfgEydbhAdndna8JaKcdtgHfydbaeclfgzydbgQSmbcbhYa8KaQcdtfydbaK9hmekcjjjj94hYkaeaLaYVaKVBdbaCaQfRbbc3thLdndna8JaQcdtfydbaASmbcbhYa8KaAcdtfydbaQ9hmekcjjjj94hYkazaLaYVaQVBdbaCaAfRbbc3thYdndna8JaAcdtfydbaKSmbcbhQa8KaHfydbaA9hmekcjjjj94hQkaEaYaQVaAVBdbaecxfhea8Acifg8AaX6mbkkdnaOTmbaXTmbaXheinabaOabydbcdtfydbBdbabclfhbaecufgembkkdnaPTmbaPaUac:rNUdbka9hcdtascxffcxfhednina6Tmeaeydbcbyd1:jjjbH:bjjjbbaec98fhea6cufh6xbkkasc;W;qbf8KjjjjbaXk;Yieouabydlhvabydbclfcbaicdtz:ojjjbhoadci9UhrdnadTmbdnalTmbaehwadhDinaoalawydbcdtfydbcdtfgqaqydbcefBdbawclfhwaDcufgDmbxdkkaehwadhDinaoawydbcdtfgqaqydbcefBdbawclfhwaDcufgDmbkkdnaiTmbcbhDaohwinawydbhqawaDBdbawclfhwaqaDfhDaicufgimbkkdnadci6mbinaecwfydbhwaeclfydbhDaeydbhidnalTmbalawcdtfydbhwalaDcdtfydbhDalaicdtfydbhikavaoaicdtfgqydbcitfaDBdbavaqydbcitfawBdlaqaqydbcefBdbavaoaDcdtfgqydbcitfawBdbavaqydbcitfaiBdlaqaqydbcefBdbavaoawcdtfgwydbcitfaiBdbavawydbcitfaDBdlawawydbcefBdbaecxfhearcufgrmbkkabydbcbBdbk:todDue99aicd4aifhrcehwinawgDcethwaDar6mbkcuaDcdtgraDcFFFFi0Ecbyd:m:jjjbHjjjjbbhwaoaoyd9GgqcefBd9GaoaqcdtfawBdbawcFearz:ojjjbhkdnaiTmbalcd4hlaDcufhxcbhminamhDdnavTmbavamcdtfydbhDkcbadaDal2cdtfgDydlgwawcjjjj94SEgwcH4aw7c:F:b:DD2cbaDydbgwawcjjjj94SEgwcH4aw7c;D;O:B8J27cbaDydwgDaDcjjjj94SEgDcH4aD7c:3F;N8N27axGhwamcdthPdndndnavTmbakawcdtfgrydbgDcuSmeadavaPfydbal2cdtfgsIdbhzcehqinaqhrdnadavaDcdtfydbal2cdtfgqIdbaz9CmbaqIdlasIdl9CmbaqIdwasIdw9BmlkarcefhqakawarfaxGgwcdtfgrydbgDcu9hmbxdkkakawcdtfgrydbgDcuSmbadamal2cdtfgsIdbhzcehqinaqhrdnadaDal2cdtfgqIdbaz9CmbaqIdlasIdl9CmbaqIdwasIdw9BmikarcefhqakawarfaxGgwcdtfgrydbgDcu9hmbkkaramBdbamhDkabaPfaDBdbamcefgmai9hmbkkakcbyd1:jjjbH:bjjjbbaoaoyd9GcufBd9GdnaeTmbaiTmbcbhDaehwinawaDBdbawclfhwaiaDcefgD9hmbkcbhDaehwindnaDabydbgrSmbawaearcdtfgrydbBdbaraDBdbkawclfhwabclfhbaiaDcefgD9hmbkkk;Qodvuv998Jjjjjbca9Rgvczfcwfcbyd11jjbBdbavcb8Pdj1jjb83izavcwfcbydN1jjbBdbavcb8Pd:m1jjb83ibdnadTmbaicd4hodnabmbdnalTmbcbhrinaealarcdtfydbao2cdtfhwcbhiinavczfaifgDawaifIdbgqaDIdbgkakaq9EEUdbavaifgDaqaDIdbgkakaq9DEUdbaiclfgicx9hmbkarcefgrad9hmbxikkaocdthrcbhwincbhiinavczfaifgDaeaifIdbgqaDIdbgkakaq9EEUdbavaifgDaqaDIdbgkakaq9DEUdbaiclfgicx9hmbkaearfheawcefgwad9hmbxdkkdnalTmbcbhrinabarcx2fgiaealarcdtfydbao2cdtfgwIdbUdbaiawIdlUdlaiawIdwUdwcbhiinavczfaifgDawaifIdbgqaDIdbgkakaq9EEUdbavaifgDaqaDIdbgkakaq9DEUdbaiclfgicx9hmbkarcefgrad9hmbxdkkaocdthlcbhraehwinabarcx2fgiaearao2cdtfgDIdbUdbaiaDIdlUdlaiaDIdwUdwcbhiinavczfaifgDawaifIdbgqaDIdbgkakaq9EEUdbavaifgDaqaDIdbgkakaq9DEUdbaiclfgicx9hmbkawalfhwarcefgrad9hmbkkJbbbbavIdbavIdzgk:tgqaqJbbbb9DEgqavIdlavIdCgx:tgmamaq9DEgqavIdwavIdKgm:tgPaPaq9DEhPdnabTmbadTmbJbbbbJbbjZaP:vaPJbbbb9BEhqinabaqabIdbak:tNUdbabclfgvaqavIdbax:tNUdbabcwfgvaqavIdbam:tNUdbabcxfhbadcufgdmbkkaPk:ZlewudnaeTmbcbhvabhoinaoavBdbaoclfhoaeavcefgv9hmbkkdnaiTmbcbhrinadarcdtfhwcbhDinalawaDcdtgvc;a1jjbfydbcdtfydbcdtfydbhodnabalawavfydbcdtfydbgqcdtfgkydbgvaqSmbinakabavgqcdtfgxydbgvBdbaxhkaqav9hmbkkdnabaocdtfgkydbgvaoSmbinakabavgocdtfgxydbgvBdbaxhkaoav9hmbkkdnaqaoSmbabaqaoaqao0Ecdtfaqaoaqao6EBdbkaDcefgDci9hmbkarcifgrai6mbkkdnaembcbskcbhxindnalaxcdtgvfydbax9hmbaxhodnabavfgDydbgvaxSmbaDhqinaqabavgocdtfgkydbgvBdbakhqaoav9hmbkkaDaoBdbkaxcefgxae9hmbkcbhvabhocbhkindndnavalydbgq9hmbdnavaoydbgq9hmbaoakBdbakcefhkxdkaoabaqcdtfydbBdbxekaoabaqcdtfydbBdbkaoclfhoalclfhlaeavcefgv9hmbkakk;Jiilud99duabcbaecltz:ojjjbhvdnalTmbadhoaihralhwinarcwfIdbhDarclfIdbhqavaoydbcltfgkarIdbakIdbMUdbakclfgxaqaxIdbMUdbakcwfgxaDaxIdbMUdbakcxfgkakIdbJbbjZMUdbaoclfhoarcxfhrawcufgwmbkkdnaeTmbavhraehkinarcxfgoIdbhDaocbBdbararIdbJbbbbJbbjZaD:vaDJbbbb9BEgDNUdbarclfgoaDaoIdbNUdbarcwfgoaDaoIdbNUdbarczfhrakcufgkmbkkdnalTmbinavadydbcltfgrcxfgkaicwfIdbarcwfIdb:tgDaDNaiIdbarIdb:tgDaDNaiclfIdbarclfIdb:tgDaDNMMgDakIdbgqaqaD9DEUdbadclfhdaicxfhialcufglmbkkdnaeTmbavcxfhrinabarIdbUdbarczfhrabclfhbaecufgembkkk8MbabaeadaialavcbcbcbcbcbaoarawaDz:bjjjbk8MbabaeadaialavaoarawaDaqakaxamaPz:bjjjbk:DCoDud99rue99iul998Jjjjjbc;Wb9Rgw8KjjjjbdndnarmbcbhDxekawcxfcbc;Kbz:ojjjb8Aawcuadcx2adc;v:Q;v:Qe0Ecbyd:m:jjjbHjjjjbbgqBdxawceBd2aqaeadaicbz:ejjjb8AawcuadcdtadcFFFFi0Egkcbyd:m:jjjbHjjjjbbgxBdzawcdBd2adcd4adfhmceheinaegicetheaiam6mbkcbhPawcuaicdtgsaicFFFFi0Ecbyd:m:jjjbHjjjjbbgzBdCawciBd2dndnar:ZgH:rJbbbZMgO:lJbbb9p9DTmbaO:Ohexekcjjjj94hekaicufhAc:bwhmcbhCadhXcbhQinaChLaeamgKcufaeaK9iEaPgDcefaeaD9kEhYdndnadTmbaYcuf:YhOaqhiaxheadhmindndnaiIdbaONJbbbZMg8A:lJbbb9p9DTmba8A:OhCxekcjjjj94hCkaCcCthCdndnaiclfIdbaONJbbbZMg8A:lJbbb9p9DTmba8A:OhExekcjjjj94hEkaEcqtaCVhCdndnaicwfIdbaONJbbbZMg8A:lJbbb9p9DTmba8A:OhExekcjjjj94hEkaeaCaEVBdbaicxfhiaeclfheamcufgmmbkazcFeasz:ojjjbh3cbh5cbhPindna3axaPcdtfydbgCcm4aC7c:v;t;h;Ev2gics4ai7aAGgmcdtfgEydbgecuSmbaeaCSmbcehiina3amaifaAGgmcdtfgEydbgecuSmeaicefhiaeaC9hmbkkaEaCBdba5aecuSfh5aPcefgPad9hmbxdkkazcFeasz:ojjjb8Acbh5kaDaYa5ar0giEhPaLa5aiEhCdna5arSmbaYaKaiEgmaP9Rcd9imbdndnaQcl0mbdnaX:ZgOaL:Zg8A:taY:Yg8EaD:Y:tg8Fa8EaK:Y:tgaa5:ZghaH:tNNNaOaH:taaNa8Aah:tNa8AaH:ta8FNahaO:tNM:va8EMJbbbZMgO:lJbbb9p9DTmbaO:Ohexdkcjjjj94hexekaPamfcd9Theka5aXaiEhXaQcefgQcs9hmekkdndnaCmbcihicbhDxekcbhiawakcbyd:m:jjjbHjjjjbbg5BdKawclBd2aPcuf:Yh8AdndnadTmbaqhiaxheadhmindndnaiIdba8ANJbbbZMgO:lJbbb9p9DTmbaO:OhCxekcjjjj94hCkaCcCthCdndnaiclfIdba8ANJbbbZMgO:lJbbb9p9DTmbaO:OhExekcjjjj94hEkaEcqtaCVhCdndnaicwfIdba8ANJbbbZMgO:lJbbb9p9DTmbaO:OhExekcjjjj94hEkaeaCaEVBdbaicxfhiaeclfheamcufgmmbkazcFeasz:ojjjbh3cbhDcbhYindndndna3axaYcdtgKfydbgCcm4aC7c:v;t;h;Ev2gics4ai7aAGgmcdtfgEydbgecuSmbcehiinaxaecdtgefydbaCSmdamaifheaicefhia3aeaAGgmcdtfgEydbgecu9hmbkkaEaYBdbaDhiaDcefhDxeka5aefydbhika5aKfaiBdbaYcefgYad9hmbkcuaDc32giaDc;j:KM;jb0EhexekazcFeasz:ojjjb8AcbhDcbhekawaecbyd:m:jjjbHjjjjbbgeBd3awcvBd2aecbaiz:ojjjbhEavcd4hKdnadTmbdnalTmbaKcdth3a5hCaqhealhmadhAinaEaCydbc32fgiaeIdbaiIdbMUdbaiaeclfIdbaiIdlMUdlaiaecwfIdbaiIdwMUdwaiamIdbaiIdxMUdxaiamclfIdbaiIdzMUdzaiamcwfIdbaiIdCMUdCaiaiIdKJbbjZMUdKaCclfhCaecxfheama3fhmaAcufgAmbxdkka5hmaqheadhCinaEamydbc32fgiaeIdbaiIdbMUdbaiaeclfIdbaiIdlMUdlaiaecwfIdbaiIdwMUdwaiaiIdxJbbbbMUdxaiaiIdzJbbbbMUdzaiaiIdCJbbbbMUdCaiaiIdKJbbjZMUdKamclfhmaecxfheaCcufgCmbkkdnaDTmbaEhiaDheinaiaiIdbJbbbbJbbjZaicKfIdbgO:vaOJbbbb9BEgONUdbaiclfgmaOamIdbNUdbaicwfgmaOamIdbNUdbaicxfgmaOamIdbNUdbaiczfgmaOamIdbNUdbaicCfgmaOamIdbNUdbaic3fhiaecufgembkkcbhCawcuaDcdtgYaDcFFFFi0Egicbyd:m:jjjbHjjjjbbgeBdaawcoBd2awaicbyd:m:jjjbHjjjjbbg3Bd8KaecFeaYz:ojjjbhxdnadTmbJbbjZJbbjZa8A:vaPceSEaoNgOaONh8AaKcdthPalheina8Aaec;81jjbalEgmIdwaEa5ydbgAc32fgiIdC:tgOaONamIdbaiIdx:tgOaONamIdlaiIdz:tgOaONMMNaqcwfIdbaiIdw:tgOaONaqIdbaiIdb:tgOaONaqclfIdbaiIdl:tgOaONMMMhOdndnaxaAcdtgifgmydbcuSmba3aifIdbaO9ETmekamaCBdba3aifaOUdbka5clfh5aqcxfhqaeaPfheadaCcefgC9hmbkkabaxaYz:njjjb8AcrhikaicdthiinaiTmeaic98fgiawcxffydbcbyd1:jjjbH:bjjjbbxbkkawc;Wbf8KjjjjbaDk:Ydidui99ducbhi8Jjjjjbca9Rglczfcwfcbyd11jjbBdbalcb8Pdj1jjb83izalcwfcbydN1jjbBdbalcb8Pd:m1jjb83ibdndnaembJbbjFhvJbbjFhoJbbjFhrxekadcd4cdthwincbhdinalczfadfgDabadfIdbgvaDIdbgoaoav9EEUdbaladfgDavaDIdbgoaoav9DEUdbadclfgdcx9hmbkabawfhbaicefgiae9hmbkalIdwalIdK:thralIdlalIdC:thoalIdbalIdz:thvkJbbbbavavJbbbb9DEgvaoaoav9DEgvararav9DEk9DeeuabcFeaicdtz:ojjjbhlcbhbdnadTmbindnalaeydbcdtfgiydbcu9hmbaiabBdbabcefhbkaeclfheadcufgdmbkkabk9teiucbcbyd:q:jjjbgeabcifc98GfgbBd:q:jjjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;teeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk:3eedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdxaialBdwaialBdlaialBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabk9teiucbcbyd:q:jjjbgeabcrfc94GfgbBd:q:jjjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik9:eiuZbhedndncbyd:q:jjjbgdaecztgi9nmbcuheadai9RcFFifcz4nbcuSmekadhekcbabae9Rcifc98Gcbyd:q:jjjbfgdBd:q:jjjbdnadZbcztge9nmbadae9RcFFifcz4nb8Akkk:Iedbcjwk1eFFuuFFuuFFuuFFuFFFuFFFuFbbbbbbbbeeebeebebbeeebebbbbbebebbbbbbbbbebbbdbbbbbbbebbbebbbdbbbbbbbbbbbeeeeebebbebbebebbbeebbbbbbbbbbbbbbbbbbbbbc1Dkxebbbdbbb:GNbb",e=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var s,r=WebAssembly.instantiate(a(t),{}).then(function(h){s=h.instance,s.exports.__wasm_call_ctors()});function a(h){for(var u=new Uint8Array(h.length),g=0;g<h.length;++g){var p=h.charCodeAt(g);u[g]=p>96?p-97:p>64?p-39:p+4}for(var y=0,g=0;g<h.length;++g)u[y++]=u[g]<60?e[u[g]]:(u[g]-60)*64+u[++g];return u.buffer.slice(0,y)}function n(h){if(!h)throw new Error("Assertion failed")}function i(h){return new Uint8Array(h.buffer,h.byteOffset,h.byteLength)}function o(h,u,g){var p=s.exports.sbrk,y=p(u.length*4),v=p(g*4),w=new Uint8Array(s.exports.memory.buffer),x=i(u);w.set(x,y);var E=h(v,y,u.length,g);w=new Uint8Array(s.exports.memory.buffer);var A=new Uint32Array(g);new Uint8Array(A.buffer).set(w.subarray(v,v+g*4)),x.set(w.subarray(y,y+u.length*4)),p(y-p(0));for(var T=0;T<u.length;++T)u[T]=A[u[T]];return[A,E]}function c(h){for(var u=0,g=0;g<h.length;++g){var p=h[g];u=u<p?p:u}return u}function l(h,u,g,p,y,v,w,x,E){var A=s.exports.sbrk,T=A(4),R=A(g*4),I=A(y*v),N=A(g*4),C=new Uint8Array(s.exports.memory.buffer);C.set(i(p),I),C.set(i(u),N);var _=h(R,N,g,I,y,v,w,x,E,T);C=new Uint8Array(s.exports.memory.buffer);var P=new Uint32Array(_);i(P).set(C.subarray(R,R+_*4));var O=new Float32Array(1);return i(O).set(C.subarray(T,T+4)),A(T-A(0)),[P,O[0]]}function d(h,u,g,p,y,v,w,x,E,A,T,R,I){var N=s.exports.sbrk,C=N(4),_=N(g*4),P=N(y*v),O=N(y*x),F=N(E.length*4),G=N(g*4),W=A?N(y):0,X=new Uint8Array(s.exports.memory.buffer);X.set(i(p),P),X.set(i(w),O),X.set(i(E),F),X.set(i(u),G),A&&X.set(i(A),W);var J=h(_,G,g,P,y,v,O,x,F,E.length,W,T,R,I,C);X=new Uint8Array(s.exports.memory.buffer);var se=new Uint32Array(J);i(se).set(X.subarray(_,_+J*4));var ee=new Float32Array(1);return i(ee).set(X.subarray(C,C+4)),N(C-N(0)),[se,ee[0]]}function f(h,u,g,p){var y=s.exports.sbrk,v=y(g*p),w=new Uint8Array(s.exports.memory.buffer);w.set(i(u),v);var x=h(v,g,p);return y(v-y(0)),x}function b(h,u,g,p,y,v,w,x){var E=s.exports.sbrk,A=E(x*4),T=E(g*p),R=E(g*v),I=new Uint8Array(s.exports.memory.buffer);I.set(i(u),T),y&&I.set(i(y),R);var N=h(A,T,g,p,R,v,w,x);I=new Uint8Array(s.exports.memory.buffer);var C=new Uint32Array(N);return i(C).set(I.subarray(A,A+N*4)),E(A-E(0)),C}var m={LockBorder:1,Sparse:2,ErrorAbsolute:4,Prune:8,_InternalDebug:1<<30};return{ready:r,supported:!0,compactMesh:function(h){n(h instanceof Uint32Array||h instanceof Int32Array||h instanceof Uint16Array||h instanceof Int16Array),n(h.length%3==0);var u=h.BYTES_PER_ELEMENT==4?h:new Uint32Array(h);return o(s.exports.meshopt_optimizeVertexFetchRemap,u,c(h)+1)},simplify:function(h,u,g,p,y,v){n(h instanceof Uint32Array||h instanceof Int32Array||h instanceof Uint16Array||h instanceof Int16Array),n(h.length%3==0),n(u instanceof Float32Array),n(u.length%g==0),n(g>=3),n(p>=0&&p<=h.length),n(p%3==0),n(y>=0);for(var w=0,x=0;x<(v?v.length:0);++x)n(v[x]in m),w|=m[v[x]];var E=h.BYTES_PER_ELEMENT==4?h:new Uint32Array(h),A=l(s.exports.meshopt_simplify,E,h.length,u,u.length/g,g*4,p,y,w);return A[0]=h instanceof Uint32Array?A[0]:new h.constructor(A[0]),A},simplifyWithAttributes:function(h,u,g,p,y,v,w,x,E,A){n(h instanceof Uint32Array||h instanceof Int32Array||h instanceof Uint16Array||h instanceof Int16Array),n(h.length%3==0),n(u instanceof Float32Array),n(u.length%g==0),n(g>=3),n(p instanceof Float32Array),n(p.length%y==0),n(y>=0),n(w==null||w instanceof Uint8Array),n(w==null||w.length==u.length/g),n(x>=0&&x<=h.length),n(x%3==0),n(E>=0),n(Array.isArray(v)),n(y>=v.length),n(v.length<=32);for(var T=0;T<v.length;++T)n(v[T]>=0);for(var R=0,T=0;T<(A?A.length:0);++T)n(A[T]in m),R|=m[A[T]];var I=h.BYTES_PER_ELEMENT==4?h:new Uint32Array(h),N=d(s.exports.meshopt_simplifyWithAttributes,I,h.length,u,u.length/g,g*4,p,y*4,new Float32Array(v),w?new Uint8Array(w):null,x,E,R);return N[0]=h instanceof Uint32Array?N[0]:new h.constructor(N[0]),N},getScale:function(h,u){return n(h instanceof Float32Array),n(h.length%u==0),n(u>=3),f(s.exports.meshopt_simplifyScale,h,h.length/u,u*4)},simplifyPoints:function(h,u,g,p,y,v){return n(h instanceof Float32Array),n(h.length%u==0),n(u>=3),n(g>=0&&g<=h.length/u),p?(n(p instanceof Float32Array),n(p.length%y==0),n(y>=3),n(h.length/u==p.length/y),b(s.exports.meshopt_simplifyPoints,h,h.length/u,u*4,p,y*4,v,g)):b(s.exports.meshopt_simplifyPoints,h,h.length/u,u*4,void 0,0,0,g)}}})();var TT=(function(){var t="b9H79TebbbeVx9Geueu9Geub9Gbb9Giuuueu9Gmuuuuuuuuuuu9999eu9Gvuuuuueu9Gwuuuuuuuub9Gxuuuuuuuuuuuueu9Gkuuuuuuuuuu99eu9Gouuuuuub9Gruuuuuuub9GluuuubiOHdilvorwDqqkbiibeilve9Weiiviebeoweuec;G:Odkr:Yewo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9I919P29K9nW79O2Wt79c9V919U9KbeX9TW79O9V9Wt9F9I919P29K9nW79O2Wt7bo39TW79O9V9Wt9F9J9V9T9W91tWJ2917tWV9c9V919U9K7br39TW79O9V9Wt9F9J9V9T9W91tW9nW79O2Wt9c9V919U9K7bDL9TW79O9V9Wt9F9V9Wt9P9T9P96W9nW79O2Wtbql79IV9RbkDwebcekdsPq;Q9BHdbkIbabaec9:fgefcufae9Ugeabci9Uadfcufad9Ugbaeab0Ek:w8KDPue99eux99dui99euo99iu8Jjjjjbc:WD9Rgm8KjjjjbdndnalmbcbhPxekamc:Cwfcbc;Kbz:njjjb8Adndnalcb9imbaoal9nmbamcuaocdtaocFFFFi0Egscbyd;y1jjbHjjjjbbgzBd:CwamceBd;8wamascbyd;y1jjbHjjjjbbgHBd:GwamcdBd;8wamcualcdtalcFFFFi0Ecbyd;y1jjbHjjjjbbgOBd:KwamciBd;8waihsalhAinazasydbcdtfcbBdbasclfhsaAcufgAmbkaihsalhAinazasydbcdtfgCaCydbcefBdbasclfhsaAcufgAmbkaihsalhCcbhXindnazasydbcdtgQfgAydbcb9imbaHaQfaXBdbaAaAydbgQcjjjj94VBdbaQaXfhXkasclfhsaCcufgCmbkalci9UhLdnalci6mbcbhsaihAinaAcwfydbhCaAclfydbhXaHaAydbcdtfgQaQydbgQcefBdbaOaQcdtfasBdbaHaXcdtfgXaXydbgXcefBdbaOaXcdtfasBdbaHaCcdtfgCaCydbgCcefBdbaOaCcdtfasBdbaAcxfhAaLascefgs9hmbkkaihsalhAindnazasydbcdtgCfgXydbgQcu9kmbaXaQcFFFFrGgQBdbaHaCfgCaCydbaQ9RBdbkasclfhsaAcufgAmbxdkkamcuaocdtgsaocFFFFi0EgAcbyd;y1jjbHjjjjbbgzBd:CwamceBd;8wamaAcbyd;y1jjbHjjjjbbgHBd:GwamcdBd;8wamcualcdtalcFFFFi0Ecbyd;y1jjbHjjjjbbgOBd:KwamciBd;8wazcbasz:njjjbhXalci9UhLaihsalhAinaXasydbcdtfgCaCydbcefBdbasclfhsaAcufgAmbkdnaoTmbcbhsaHhAaXhCaohQinaAasBdbaAclfhAaCydbasfhsaCclfhCaQcufgQmbkkdnalci6mbcbhsaihAinaAcwfydbhCaAclfydbhQaHaAydbcdtfgKaKydbgKcefBdbaOaKcdtfasBdbaHaQcdtfgQaQydbgQcefBdbaOaQcdtfasBdbaHaCcdtfgCaCydbgCcefBdbaOaCcdtfasBdbaAcxfhAaLascefgs9hmbkkaoTmbcbhsaohAinaHasfgCaCydbaXasfydb9RBdbasclfhsaAcufgAmbkkamaLcbyd;y1jjbHjjjjbbgsBd:OwamclBd;8wascbaLz:njjjbhYamcuaLcK2alcjjjjd0Ecbyd;y1jjbHjjjjbbg8ABd:SwamcvBd;8wJbbbbhEdnalci6g3mbarcd4hKaihAa8AhsaLhrJbbbbh5inavaAclfydbaK2cdtfgCIdlh8EavaAydbaK2cdtfgXIdlhEavaAcwfydbaK2cdtfgQIdlh8FaCIdwhaaXIdwhhaQIdwhgasaCIdbg8JaXIdbg8KMaQIdbg8LMJbbnn:vUdbasclfaXIdlaCIdlMaQIdlMJbbnn:vUdbaQIdwh8MaCIdwh8NaXIdwhyascxfa8EaE:tg8Eagah:tggNa8FaE:tg8Faaah:tgaN:tgEJbbbbJbbjZa8Ja8K:tg8Ja8FNa8La8K:tg8Ka8EN:tghahNaEaENaaa8KNaga8JN:tgEaENMM:rg8K:va8KJbbbb9BEg8ENUdbasczfaEa8ENUdbascCfaha8ENUdbascwfa8Maya8NMMJbbnn:vUdba5a8KMh5aAcxfhAascKfhsarcufgrmbka5aL:Z:vJbbbZNhEkamcuaLcdtalcFFFF970Ecbyd;y1jjbHjjjjbbgCBd:WwamcoBd;8waEaq:ZNhEdna3mbcbhsaChAinaAasBdbaAclfhAaLascefgs9hmbkkaE:rhhcuh8PamcuaLcltalcFFFFd0Ecbyd;y1jjbHjjjjbbgIBd:0wamcrBd;8wcbaIa8AaCaLz:djjjb8AJFFuuhyJFFuuh8RJFFuuh8Sdnalci6gXmbJFFuuh8Sa8AhsaLhAJFFuuh8RJFFuuhyinascwfIdbgEayayaE9EEhyasclfIdbgEa8Ra8RaE9EEh8RasIdbgEa8Sa8SaE9EEh8SascKfhsaAcufgAmbkkahJbbbZNhgamaocetgscuaocu9kEcbyd;y1jjbHjjjjbbgABd:4waAcFeasz:njjjbhCdnaXmbcbhAJFFuuhEa8Ahscuh8PinascwfIdbay:tghahNasIdba8S:tghahNasclfIdba8R:tghahNMM:rghaEa8PcuSahaE9DVgXEhEaAa8PaXEh8PascKfhsaLaAcefgA9hmbkkamczfcbcjwz:njjjb8Aamcwf9cb83ibam9cb83ibagaxNhRJbbjZak:th8Ncbh8UJbbbbh8VJbbbbh8WJbbbbh8XJbbbbh8YJbbbbh8ZJbbbbh80cbh81cbhPinJbbbbhEdna8UTmbJbbjZa8U:Z:vhEkJbbbbhhdna80a80Na8Ya8YNa8Za8ZNMMg8KJbbbb9BmbJbbjZa8K:r:vhhka8XaENh5a8WaENh8Fa8VaENhaa8PhQdndndndndna8UaPVTmbamydwgBTmea80ahNh8Ja8ZahNh8La8YahNh8Maeamydbcdtfh83cbh3JFFuuhEcvhXcuhQindnaza83a3cdtfydbcdtgsfydbgvTmbaOaHasfydbcdtfhAindndnaCaiaAydbgKcx2fgsclfydbgrcetf8Vebcs4aCasydbgLcetf8Vebcs4faCascwfydbglcetf8Vebcs4fgombcbhsxekcehsazaLcdtfydbgLceSmbcehsazarcdtfydbgrceSmbcehsazalcdtfydbglceSmbdnarcdSaLcdSfalcdSfcd6mbaocefhsxekaocdfhskdnasaX9kmba8AaKcK2fgLIdwa5:thhaLIdla8F:th8KaLIdbaa:th8EdndnakJbbbb9DTmba8E:lg8Ea8K:lg8Ka8Ea8K9EEg8Kah:lgha8Kah9EEag:vJbbjZMhhxekahahNa8Ea8ENa8Ka8KNMM:rag:va8NNJbbjZMJ9VO:d86JbbjZaLIdCa8JNaLIdxa8MNa8LaLIdzNMMakN:tghahJ9VO:d869DENhhkaKaQasaX6ahaE9DVgLEhQasaXaLEhXahaEaLEhEkaAclfhAavcufgvmbkka3cefg3aB9hmbkkaQcu9hmekama5Ud:ODama8FUd:KDamaaUd:GDamcuBd:qDamcFFF;7rBdjDaIcba8AaYamc:GDfakJbbbb9Damc:qDfamcjDfz:ejjjbamyd:qDhQdndnaxJbbbb9ETmba8UaD6mbaQcuSmeceh3amIdjDaR9EmixdkaQcu9hmekdna8UTmbdnamydlgza8Uci2fgsciGTmbadasfcba8Uazcu7fciGcefz:njjjb8AkabaPcltfgzam8Pib83dbazcwfamcwf8Pib83dbaPcefhPkc3hzinazc98Smvamc:Cwfazfydbcbyd;u1jjbH:bjjjbbazc98fhzxbkkcbh3a8Uaq9pmbamydwaCaiaQcx2fgsydbcetf8Vebcs4aCascwfydbcetf8Vebcs4faCasclfydbcetf8Vebcs4ffaw9nmekcbhscbhAdna81TmbcbhAamczfhXinamczfaAcdtfaXydbgLBdbaXclfhXaAaYaLfRbbTfhAa81cufg81mbkkamydwhlamydbhXam9cu83i:GDam9cu83i:ODam9cu83i:qDam9cu83i:yDaAc;8eaAclfc:bd6Eh81inamcjDfasfcFFF;7rBdbasclfgscz9hmbka81cdthBdnalTmbaeaXcdtfhocbhrindnazaoarcdtfydbcdtgsfydbgvTmbaOaHasfydbcdtfhAcuhLcuhsinazaiaAydbgKcx2fgXclfydbcdtfydbazaXydbcdtfydbfazaXcwfydbcdtfydbfgXasaXas6gXEhsaKaLaXEhLaAclfhAavcufgvmbkaLcuSmba8AaLcK2fgAIdway:tgEaENaAIdba8S:tgEaENaAIdla8R:tgEaENMM:rhEcbhAindndnasamc:qDfaAfgvydbgX6mbasaX9hmeaEamcjDfaAfIdb9FTmekavasBdbamc:GDfaAfaLBdbamcjDfaAfaEUdbxdkaAclfgAcz9hmbkkarcefgral9hmbkkamczfaBfhLcbhscbhAindnamc:GDfasfydbgXcuSmbaLaAcdtfaXBdbaAcefhAkasclfgscz9hmbkaAa81fg81TmbJFFuuhhcuhKamczfhsa81hvcuhLina8AasydbgXcK2fgAIdway:tgEaENaAIdba8S:tgEaENaAIdla8R:tgEaENMM:rhEdndnazaiaXcx2fgAclfydbcdtfydbazaAydbcdtfydbfazaAcwfydbcdtfydbfgAaL6mbaAaL9hmeaEah9DTmekaEhhaAhLaXhKkasclfhsavcufgvmbkaKcuSmbaKhQkdnamaiaQcx2fgrydbarclfydbarcwfydbaCabaeadaPawaqa3z:fjjjbTmbaPcefhPJbbbbh8VJbbbbh8WJbbbbh8XJbbbbh8YJbbbbh8ZJbbbbh80kcbhXinaOaHaraXcdtfydbcdtgAfydbcdtfgKhsazaAfgvydbgLhAdnaLTmbdninasydbaQSmeasclfhsaAcufgATmdxbkkasaKaLcdtfc98fydbBdbavavydbcufBdbkaXcefgXci9hmbka8AaQcK2fgsIdbhEasIdlhhasIdwh8KasIdxh8EasIdzh5asIdCh8FaYaQfce86bba80a8FMh80a8Za5Mh8Za8Ya8EMh8Ya8Xa8KMh8Xa8WahMh8Wa8VaEMh8Vamydxh8Uxbkkamc:WDf8KjjjjbaPk;Vvivuv99lu8Jjjjjbca9Rgv8Kjjjjbdndnalcw0mbaiydbhoaeabcitfgralcdtcufBdlaraoBdbdnalcd6mbaiclfhoalcufhwarcxfhrinaoydbhDarcuBdbarc98faDBdbarcwfhraoclfhoawcufgwmbkkalabfhrxekcbhDavczfcwfcbBdbav9cb83izavcwfcbBdbav9cb83ibJbbjZhqJbbjZhkinadaiaDcdtfydbcK2fhwcbhrinavczfarfgoawarfIdbgxaoIdbgm:tgPakNamMgmUdbavarfgoaPaxam:tNaoIdbMUdbarclfgrcx9hmbkJbbjZaqJbbjZMgq:vhkaDcefgDal9hmbkcbhoadcbcecdavIdlgxavIdwgm9GEgravIdbgPam9GEaraPax9GEgscdtgrfhzavczfarfIdbhxaihralhwinaiaocdtfgDydbhHaDarydbgOBdbaraHBdbarclfhraoazaOcK2fIdbax9Dfhoawcufgwmbkaeabcitfhrdndnaocv6mbaoalc98f6mekaraiydbBdbaralcdtcufBdlaiclfhoalcufhwarcxfhrinaoydbhDarcuBdbarc98faDBdbarcwfhraoclfhoawcufgwmbkalabfhrxekaraxUdbararydlc98GasVBdlabcefaeadaiaoz:djjjbhwararydlciGawabcu7fcdtVBdlawaeadaiaocdtfalao9Rz:djjjbhrkavcaf8Kjjjjbark:;idiud99dndnabaecitfgwydlgDciGgqciSmbinabcbaDcd4gDalaqcdtfIdbawIdb:tgkJbbbb9FEgwaecefgefadaialavaoarz:ejjjbak:larIdb9FTmdabawaD7aefgecitfgwydlgDciGgqci9hmbkkabaecitfgeclfhbdnavmbcuhwindnaiaeydbgDfRbbmbadaDcK2fgqIdwalIdw:tgkakNaqIdbalIdb:tgkakNaqIdlalIdl:tgkakNMM:rgkarIdb9DTmbarakUdbaoaDBdbkaecwfheawcefgwabydbcd46mbxdkkcuhwindnaiaeydbgDfRbbmbadaDcK2fgqIdbalIdb:t:lgkaqIdlalIdl:t:lgxakax9EEgkaqIdwalIdw:t:lgxakax9EEgkarIdb9DTmbarakUdbaoaDBdbkaecwfheawcefgwabydbcd46mbkkk;llevudnabydwgxaladcetfgm8Vebcs4alaecetfgP8Vebgscs4falaicetfgz8Vebcs4ffaD0abydxaq9pVakVgDce9hmbavawcltfgxab8Pdb83dbaxcwfabcwfgx8Pdb83dbdnaxydbgqTmbaoabydbcdtfhxaqhsinalaxydbcetfcFFi87ebaxclfhxascufgsmbkkdnabydxglci2gsabydlgxfgkciGTmbarakfcbalaxcu7fciGcefz:njjjb8Aabydxci2hsabydlhxabydwhqkab9cb83dwababydbaqfBdbabascifc98GaxfBdlaP8Vebhscbhxkdnascztcz91cu9kmbabaxcefBdwaPax87ebaoabydbcdtfaxcdtfaeBdbkdnam8Uebcu9kmbababydwgxcefBdwamax87ebaoabydbcdtfaxcdtfadBdbkdnaz8Uebcu9kmbababydwgxcefBdwazax87ebaoabydbcdtfaxcdtfaiBdbkarabydlfabydxci2faPRbb86bbarabydlfabydxci2fcefamRbb86bbarabydlfabydxci2fcdfazRbb86bbababydxcefBdxaDk8LbabaeadaialavaoarawaDaDaqJbbbbz:cjjjbk;Nkovud99euv99eul998Jjjjjbc:W;ae9Rgo8KjjjjbdndnadTmbavcd4hrcbhwcbhDindnaiaeclfydbar2cdtfgvIdbaiaeydbar2cdtfgqIdbgk:tgxaiaecwfydbar2cdtfgmIdlaqIdlgP:tgsNamIdbak:tgzavIdlaP:tgPN:tgkakNaPamIdwaqIdwgH:tgONasavIdwaH:tgHN:tgPaPNaHazNaOaxN:tgxaxNMM:rgsJbbbb9Bmbaoc:W:qefawcx2fgAakas:vUdwaAaxas:vUdlaAaPas:vUdbaoc8Wfawc8K2fgAaq8Pdb83dbaAav8Pdb83dxaAam8Pdb83dKaAcwfaqcwfydbBdbaAcCfavcwfydbBdbaAcafamcwfydbBdbawcefhwkaecxfheaDcifgDad6mbkab9cb83dbabcyf9cb83dbabcaf9cb83dbabcKf9cb83dbabczf9cb83dbabcwf9cb83dbawTmeaocbBd8Sao9cb83iKao9cb83izaoczfaoc8Wfawci2cxaoc8Sfcbcrz1jjjbaoIdKhCaoIdChXaoIdzhQao9cb83iwao9cb83ibaoaoc:W:qefawcxaoc8Sfcbciz1jjjbJbbjZhkaoIdwgPJbbbbJbbjZaPaPNaoIdbgPaPNaoIdlgsasNMM:rgx:vaxJbbbb9BEgzNhxasazNhsaPazNhzaoc:W:qefheawhvinaecwfIdbaxNaeIdbazNasaeclfIdbNMMgPakaPak9DEhkaecxfheavcufgvmbkabaCUdwabaXUdlabaQUdbabaoId3UdxdndnakJ;n;m;m899FmbJbbbbhPaoc:W:qefheaoc8WfhvinaCavcwfIdb:taecwfIdbgHNaQavIdb:taeIdbgONaXavclfIdb:taeclfIdbgLNMMaxaHNazaONasaLNMM:vgHaPaHaP9EEhPavc8KfhvaecxfheawcufgwmbkabaxUd8KabasUdaabazUd3abaCaxaPN:tUdKabaXasaPN:tUdCabaQazaPN:tUdzabJbbjZakakN:t:rgkUdydndnaxJbbj:;axJbbj:;9GEgPJbbjZaPJbbjZ9FEJbb;:9cNJbbbZJbbb:;axJbbbb9GEMgP:lJbbb9p9DTmbaP:Ohexekcjjjj94hekabae86b8UdndnasJbbj:;asJbbj:;9GEgPJbbjZaPJbbjZ9FEJbb;:9cNJbbbZJbbb:;asJbbbb9GEMgP:lJbbb9p9DTmbaP:Ohvxekcjjjj94hvkabav86bRdndnazJbbj:;azJbbj:;9GEgPJbbjZaPJbbjZ9FEJbb;:9cNJbbbZJbbb:;azJbbbb9GEMgP:lJbbb9p9DTmbaP:Ohqxekcjjjj94hqkabaq86b8SdndnaecKtcK91:YJbb;:9c:vax:t:lavcKtcK91:YJbb;:9c:vas:t:laqcKtcK91:YJbb;:9c:vaz:t:lakMMMJbb;:9cNJbbjZMgk:lJbbb9p9DTmbak:Ohexekcjjjj94hekaecFbaecFb9iEhexekabcjjj;8iBdycFbhekabae86b8Vxekab9cb83dbabcyf9cb83dbabcaf9cb83dbabcKf9cb83dbabczf9cb83dbabcwf9cb83dbkaoc:W;aef8Kjjjjbk;Iwwvul99iud99eue99eul998Jjjjjbcje9Rgr8Kjjjjbavcd4hwaicd4hDdndnaoTmbarc;abfcbaocdtgvz:njjjb8Aarc;Gbfcbavz:njjjb8AarhvarcafhiaohqinavcFFF97BdbaicFFF;7rBdbaiclfhiavclfhvaqcufgqmbkdnadTmbcbhkinaeakaD2cdtfgvIdwhxavIdlhmavIdbhPalakaw2cdtfIdbhsarc;abfhzarhiarc;GbfhHarcafhqcj1jjbhvaohOinasavcwfIdbaxNavIdbaPNavclfIdbamNMMgAMhCakhXdnaAas:tgAaqIdbgQ9DgLmbaHydbhXkaHaXBdbakhXdnaCaiIdbgK9EmbazydbhXaKhCkazaXBdbaiaCUdbaqaAaQaLEUdbavcxfhvaqclfhqaHclfhHaiclfhiazclfhzaOcufgOmbkakcefgkad9hmbkkadThkJbbbbhCcbhXarc;abfhvarc;Gbfhicbhqinalavydbgzaw2cdtfIdbalaiydbgHaw2cdtfIdbaeazaD2cdtfgzIdwaeaHaD2cdtfgHIdw:tgsasNazIdbaHIdb:tgsasNazIdlaHIdl:tgsasNMM:rMMgsaCasaC9EgzEhCaqaXazEhXaiclfhiavclfhvaoaqcefgq9hmbkaCJbbbZNhKxekadThkcbhXJbbbbhKkJbbbbhCdnaearc;abfaXcdtgifydbgqaD2cdtfgvIdwaearc;GbfaifydbgzaD2cdtfgiIdwgm:tgsasNavIdbaiIdbgY:tgAaANavIdlaiIdlgP:tgQaQNMM:rgxJbbbb9ETmbaxalaqaw2cdtfIdbMalazaw2cdtfIdb:taxaxM:vhCkasaCNamMhmaQaCNaPMhPaAaCNaYMhYdnakmbaDcdthvawcdthiindnalIdbg8AaecwfIdbam:tgCaCNaeIdbaY:tgsasNaeclfIdbaP:tgAaANMM:rgQMgEaK9ETmbJbbbbhxdnaQJbbbb9ETmbaEaK:taQaQM:vhxkaxaCNamMhmaxaANaPMhPaxasNaYMhYa8AaKaQMMJbbbZNhKkaeavfhealaifhladcufgdmbkkabaKUdxabamUdwabaPUdlabaYUdbarcjef8Kjjjjbkjeeiu8Jjjjjbcj8W9Rgr8Kjjjjbaici2hwdnaiTmbawceawce0EhDarhiinaiaeadRbbcdtfydbBdbadcefhdaiclfhiaDcufgDmbkkabarawaladaoz:hjjjbarcj8Wf8Kjjjjbk:3lequ8JjjjjbcjP9Rgl8Kjjjjbcbhvalcjxfcbaiz:njjjb8AdndnadTmbcjehoaehrincuhwarhDcuhqavhkdninawakaoalcjxfaDcefRbbfRbb9RcFeGci6aoalcjxfaDRbbfRbb9RcFeGci6faoalcjxfaDcdfRbbfRbb9RcFeGci6fgxaq9mgmEhwdnammbaxce0mdkaxaqaxaq9kEhqaDcifhDadakcefgk9hmbkkaeawci2fgDcdfRbbhqaDcefRbbhxaDRbbhkaeavci2fgDcifaDawav9Rci2z:qjjjb8Aakalcjxffaocefgo86bbaxalcjxffao86bbaDcdfaq86bbaDcefax86bbaDak86bbaqalcjxffao86bbarcifhravcefgvad9hmbkalcFeaicetz:njjjbhoadci2gDceaDce0EhqcbhxindnaoaeRbbgkcetfgw8UebgDcu9kmbawax87ebaocjlfaxcdtfabakcdtfydbBdbaxhDaxcefhxkaeaD86bbaecefheaqcufgqmbkaxcdthDxekcbhDkabalcjlfaDz:mjjjb8AalcjPf8Kjjjjbk9teiucbcbyd;C1jjbgeabcifc98GfgbBd;C1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;teeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk:3eedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdxaialBdwaialBdlaialBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabk9teiucbcbyd;C1jjbgeabcrfc94GfgbBd;C1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik9:eiuZbhedndncbyd;C1jjbgdaecztgi9nmbcuheadai9RcFFifcz4nbcuSmekadhekcbabae9Rcifc98Gcbyd;C1jjbfgdBd;C1jjbdnadZbcztge9nmbadae9RcFFifcz4nb8Akk:;Deludndndnadch9pmbabaeSmdaeabadfgi9Rcbadcet9R0mekabaead;8qbbxekaeab7ciGhldndndnabae9pmbdnalTmbadhvabhixikdnabciGmbadhvabhixdkadTmiabaeRbb86bbadcufhvdnabcefgiciGmbaecefhexdkavTmiabaeRbe86beadc9:fhvdnabcdfgiciGmbaecdfhexdkavTmiabaeRbd86bdadc99fhvdnabcifgiciGmbaecifhexdkavTmiabaeRbi86biabclfhiaeclfheadc98fhvxekdnalmbdnaiciGTmbadTmlabadcufgifglaeaifRbb86bbdnalciGmbaihdxekaiTmlabadc9:fgifglaeaifRbb86bbdnalciGmbaihdxekaiTmlabadc99fgifglaeaifRbb86bbdnalciGmbaihdxekaiTmlabadc98fgdfaeadfRbb86bbkadcl6mbdnadc98fgocd4cefciGgiTmbaec98fhlabc98fhvinavadfaladfydbBdbadc98fhdaicufgimbkkaocx6mbaec9Wfhvabc9WfhoinaoadfgicxfavadfglcxfydbBdbaicwfalcwfydbBdbaiclfalclfydbBdbaialydbBdbadc9Wfgdci0mbkkadTmdadhidnadciGglTmbaecufhvabcufhoadhiinaoaifavaifRbb86bbaicufhialcufglmbkkadcl6mdaec98fhlabc98fhvinavaifgecifalaifgdcifRbb86bbaecdfadcdfRbb86bbaecefadcefRbb86bbaeadRbb86bbaic98fgimbxikkavcl6mbdnavc98fglcd4cefcrGgdTmbavadcdt9RhvinaiaeydbBdbaeclfheaiclfhiadcufgdmbkkalc36mbinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaiaeydzBdzaiaeydCBdCaiaeydKBdKaiaeyd3Bd3aecafheaicafhiavc9Gfgvci0mbkkavTmbdndnavcrGgdmbavhlxekavc94GhlinaiaeRbb86bbaicefhiaecefheadcufgdmbkkavcw6mbinaiaeRbb86bbaiaeRbe86beaiaeRbd86bdaiaeRbi86biaiaeRbl86blaiaeRbv86bvaiaeRbo86boaiaeRbr86braicwfhiaecwfhealc94fglmbkkabkk9Tdbcjwk9ubbjZbbbbbbbbbbbbbbjZbbbbbbbbbbbbbbjZ86;nAZ86;nAZ86;nAZ86;nA:;86;nAZ86;nAZ86;nAZ86;nA:;86;nAZ86;nAZ86;nAZ86;nA:;bc;uwkxebbbdbbb9GNbb",e=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var s,r=WebAssembly.instantiate(a(t),{}).then(function(h){s=h.instance,s.exports.__wasm_call_ctors()});function a(h){for(var u=new Uint8Array(h.length),g=0;g<h.length;++g){var p=h.charCodeAt(g);u[g]=p>96?p-97:p>64?p-39:p+4}for(var y=0,g=0;g<h.length;++g)u[y++]=u[g]<60?e[u[g]]:(u[g]-60)*64+u[++g];return u.buffer.slice(0,y)}function n(h){if(!h)throw new Error("Assertion failed")}function i(h){return new Uint8Array(h.buffer,h.byteOffset,h.byteLength)}var o=48,c=16;function l(h,u){var g=h.meshlets[u*4+0],p=h.meshlets[u*4+1],y=h.meshlets[u*4+2],v=h.meshlets[u*4+3];return{vertices:h.vertices.subarray(g,g+y),triangles:h.triangles.subarray(p,p+v*3)}}function d(h,u,g,p,y,v,w){var x=s.exports.sbrk,E=s.exports.meshopt_buildMeshletsBound(h.length,y,v),A=x(E*c),T=x(E*y*4),R=x(E*v*3),I=x(h.byteLength),N=x(u.byteLength),C=new Uint8Array(s.exports.memory.buffer);C.set(i(h),I),C.set(i(u),N);var _=s.exports.meshopt_buildMeshlets(A,T,R,I,h.length,N,g,p,y,v,w);C=new Uint8Array(s.exports.memory.buffer);for(var P=C.subarray(A,A+_*c),O=new Uint32Array(P.buffer,P.byteOffset,P.byteLength/4).slice(),F=0;F<_;++F){var G=O[F*4+0],W=O[F*4+1],g=O[F*4+2],X=O[F*4+3];s.exports.meshopt_optimizeMeshlet(T+G*4,R+W,X,g)}var J=O[(_-1)*4+0],se=O[(_-1)*4+1],ee=O[(_-1)*4+2],$=O[(_-1)*4+3],V=J+ee,oe=se+($*3+3&-4),Se={meshlets:O,vertices:new Uint32Array(C.buffer,T,V).slice(),triangles:new Uint8Array(C.buffer,R,oe*3).slice(),meshletCount:_};return x(A-x(0)),Se}function f(h){var u=new Float32Array(s.exports.memory.buffer,h,o/4);return{centerX:u[0],centerY:u[1],centerZ:u[2],radius:u[3],coneApexX:u[4],coneApexY:u[5],coneApexZ:u[6],coneAxisX:u[7],coneAxisY:u[8],coneAxisZ:u[9],coneCutoff:u[10]}}function b(h,u,g,p){var y=s.exports.sbrk,v=[],w=y(u.byteLength),x=y(h.vertices.byteLength),E=y(h.triangles.byteLength),A=y(o),T=new Uint8Array(s.exports.memory.buffer);T.set(i(u),w),T.set(i(h.vertices),x),T.set(i(h.triangles),E);for(var R=0;R<h.meshletCount;++R){var I=h.meshlets[R*4+0],N=h.meshlets[R*4+0+1],C=h.meshlets[R*4+0+3];s.exports.meshopt_computeMeshletBounds(A,x+I*4,E+N,C,w,g,p),v.push(f(A))}return y(w-y(0)),v}function m(h,u,g,p){var y=s.exports.sbrk,v=y(o),w=y(h.byteLength),x=y(u.byteLength),E=new Uint8Array(s.exports.memory.buffer);E.set(i(h),w),E.set(i(u),x),s.exports.meshopt_computeClusterBounds(v,w,h.length,x,g,p);var A=f(v);return y(v-y(0)),A}return{ready:r,supported:!0,buildMeshlets:function(h,u,g,p,y,v){n(h.length%3==0),n(u instanceof Float32Array),n(u.length%g==0),n(g>=3),n(p<=256||p>0),n(y<=512),n(y%4==0),v=v||0;var w=h.BYTES_PER_ELEMENT==4?h:new Uint32Array(h);return d(w,u,u.length/g,g*4,p,y,v)},computeClusterBounds:function(h,u,g){n(h.length%3==0),n(h.length/3<=512),n(u instanceof Float32Array),n(u.length%g==0),n(g>=3);var p=h.BYTES_PER_ELEMENT==4?h:new Uint32Array(h);return m(p,u,u.length/g,g*4)},computeMeshletBounds:function(h,u,g){return n(h.meshletCount!=0),n(u instanceof Float32Array),n(u.length%g==0),n(g>=3),b(h,u,u.length/g,g*4)},extractMeshlet:function(h,u){return n(u>=0&&u<h.meshletCount),l(h,u)}}})();var cu=new Bd().registerExtensions([no,io,oo]).registerDependencies({"meshopt.decoder":Va});async function lu(t,e={}){await Va.ready;let s;if(e.fetchBytes)s=new Uint8Array(await e.fetchBytes(t));else{let c=await fetch(t,{cache:e.fetchCache||"no-store"});if(!c.ok)throw new Error(`Failed to load ${t}: ${c.status}`);s=new Uint8Array(await c.arrayBuffer())}let r=await cu.readBinary(s),a=[],n=e.componentFeatures||new Map,i=new Map;function o(c,l=""){let d=n.has(c.getName());d&&i.set(c.getName(),(i.get(c.getName())||0)+1);let f=d?c.getName():l,b=c.getMesh();if(b){let m=c.getWorldMatrix();for(let h of b.listPrimitives()){let u=h.getAttribute("POSITION"),g=h.getAttribute("NORMAL"),p=h.getAttribute("_FEATURE_ID_0"),y=h.getAttribute("_FEATURE_ID_1"),v=h.getIndices()?.getArray();if(!u||!v)continue;let w=u.getCount(),x=new Float32Array(w*3),E=new Float32Array(w*3),A=new Uint32Array(w),T=new Uint32Array(w),R=[1/0,1/0,1/0,-1/0,-1/0,-1/0],I=[],N=n.get(f)?.featureId||e.defaultFeatureId||0;for(let _=0;_<w;_+=1)u.getElement(_,I),bw(x,_*3,I,m),R[0]=Math.min(R[0],x[_*3]),R[1]=Math.min(R[1],x[_*3+1]),R[2]=Math.min(R[2],x[_*3+2]),R[3]=Math.max(R[3],x[_*3]),R[4]=Math.max(R[4],x[_*3+1]),R[5]=Math.max(R[5],x[_*3+2]),g?(g.getElement(_,I),gw(E,_*3,I,m)):E.set([0,0,1],_*3),A[_]=Number(p?.getScalar(_)||0),T[_]=Number(y?y.getScalar(_)||0:N);let C=h.getMaterial();a.push({position:x,normal:E,netId:A,objectFeatureId:T,indices:v,designator:f,nodeName:c.getName(),meshName:b.getName(),bounds:R,material:C?{name:C.getName(),baseColor:C.getBaseColorFactor(),metallic:C.getMetallicFactor(),roughness:C.getRoughnessFactor(),emissive:C.getEmissiveFactor()}:{baseColor:e.baseColor||[.55,.58,.64,1],metallic:.05,roughness:.72,emissive:[0,0,0]}})}}for(let m of c.listChildren())o(m,f)}for(let c of r.getRoot().listScenes())for(let l of c.listChildren())o(l);return{byteLength:s.byteLength,primitives:a,componentNodeCounts:i}}function bw(t,e,s,r){let a=r[0]*s[0]+r[4]*s[1]+r[8]*s[2]+r[12],n=r[1]*s[0]+r[5]*s[1]+r[9]*s[2]+r[13],i=r[2]*s[0]+r[6]*s[1]+r[10]*s[2]+r[14];t[e]=a,t[e+1]=-i,t[e+2]=n}function gw(t,e,s,r){let a=r[0]*s[0]+r[4]*s[1]+r[8]*s[2],n=r[1]*s[0]+r[5]*s[1]+r[9]*s[2],i=r[2]*s[0]+r[6]*s[1]+r[10]*s[2],o=Math.hypot(a,n,i)||1;t[e]=a/o,t[e+1]=-i/o,t[e+2]=n/o}function mw(t){let e=1/0,s=1/0,r=1/0,a=-1/0,n=-1/0,i=-1/0;for(let o=0;o<t.length;o+=3){let c=t[o],l=t[o+1],d=t[o+2];c<e&&(e=c),l<s&&(s=l),d<r&&(r=d),c>a&&(a=c),l>n&&(n=l),d>i&&(i=d)}return[e,s,r,a,n,i]}function yw(t,e){let[s,r,a,n,i,o]=t,c=1/0,l=1/0,d=1/0,f=-1/0,b=-1/0,m=-1/0,h=e[0],u=e[1],g=e[2],p=e[3],y=e[4],v=e[5],w=e[6],x=e[7],E=e[8],A=e[9],T=e[10],R=e[11];for(let I=0;I<8;I+=1){let N=I&1?n:s,C=I&2?i:r,_=I&4?o:a,P=h*N+u*C+g*_+p,O=y*N+v*C+w*_+x,F=E*N+A*C+T*_+R;P<c&&(c=P),P>f&&(f=P),O<l&&(l=O),O>b&&(b=O),F<d&&(d=F),F>m&&(m=F)}return[c,l,d,f,b,m]}function iu(t,e,s,r){if(!t){for(let i=0;i<e;i+=1){let o=i*3;s[o]=0,s[o+1]=r,s[o+2]=0}return}let a=t.getArray();if(a instanceof Float32Array&&a.length===e*3&&!t.getNormalized()){s.set(a);return}let n=[0,0,0,0];for(let i=0;i<e;i+=1){t.getElement(i,n);let o=i*3;s[o]=n[0],s[o+1]=n[1],s[o+2]=n[2]}}function ou(t,e,s){if(!t)return;let r=t.getArray();if(r&&r.length===e&&!t.getNormalized()){for(let a=0;a<e;a+=1)s[a]=r[a]||0;return}for(let a=0;a<e;a+=1)s[a]=Number(t.getScalar(a)||0)}async function du(t,e={}){await Va.ready;let s=t instanceof Uint8Array?t:new Uint8Array(t),r=await cu.readBinary(s),a=e.componentFeatures||new Map,n=new Map,i=new Map,o=new Map,c=new WeakMap,l=0;function d(b){if(o.has(b))return o.get(b);let m=b.getAttribute("POSITION"),h=b.getIndices()?.getArray();if(!m||!h)return o.set(b,null),null;let u=b.getAttribute("NORMAL"),g=b.getAttribute("_FEATURE_ID_0"),p=b.getAttribute("_FEATURE_ID_1"),y=m.getCount(),v=new Float32Array(y*3),w=new Float32Array(y*3),x=new Uint32Array(y),E=new Uint32Array(y);iu(m,y,v,0),iu(u,y,w,1),ou(g,y,x),ou(p,y,E);let A=xw(b.getMaterial(),e),T=[mr(v),mr(w),mr(x),mr(E),mr(h),y,h.length,JSON.stringify(A)].join(":"),R=i.get(T),I=R;if(!R||!Mw(R.primitive,v,w,x,E,h)){let N=h instanceof Uint32Array?new Uint32Array(h):Uint32Array.from(h);I={primitive:{position:v,normal:w,netId:x,objectFeatureId:E,indices:N,material:A,bounds:null},placements:[]},c.set(I,mw(v)),i.set(R?`${T}:${i.size}`:T,I)}return o.set(b,I),I}function f(b,m=""){let h=a.has(b.getName());h&&n.set(b.getName(),(n.get(b.getName())||0)+1);let u=h?b.getName():m,g=b.getMesh();if(g){let p=vw(b.getWorldMatrix());p[11]+=Number(e.zOffset||0);let y=Number(a.get(u)?.featureId||e.defaultFeatureId||0),v=l++;for(let w of g.listPrimitives()){let x=d(w);if(!x)continue;let E=c.get(x),A=E?yw(E,p):ww(x.primitive.position,p);x.placements.push({rows:p,featureId:y,designator:u,bounds:A,node:v});let T=x.primitive.bounds;x.primitive.bounds=T?[Math.min(T[0],A[0]),Math.min(T[1],A[1]),Math.min(T[2],A[2]),Math.max(T[3],A[3]),Math.max(T[4],A[4]),Math.max(T[5],A[5])]:[...A]}}for(let p of b.listChildren())f(p,u)}for(let b of r.getRoot().listScenes())for(let m of b.listChildren())f(m);return{byteLength:s.byteLength,models:[...i.values()],componentNodeCounts:n}}function vw(t){return[t[0],t[4],t[8],t[12],-t[2],-t[6],-t[10],-t[14],t[1],t[5],t[9],t[13]]}function ww(t,e){let s=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let r=0;r<t.length;r+=3){let a=t[r],n=t[r+1],i=t[r+2];for(let o=0;o<3;o+=1){let c=o*4,l=e[c]*a+e[c+1]*n+e[c+2]*i+e[c+3];l<s[o]&&(s[o]=l),l>s[o+3]&&(s[o+3]=l)}}return s}function xw(t,e){return t?{name:t.getName(),baseColor:t.getBaseColorFactor(),metallic:t.getMetallicFactor(),roughness:t.getRoughnessFactor(),emissive:t.getEmissiveFactor()}:{baseColor:e.baseColor||[.55,.58,.64,1],metallic:.05,roughness:.72,emissive:[0,0,0]}}function mr(t){let e=t.BYTES_PER_ELEMENT===4?new Uint32Array(t.buffer,t.byteOffset,t.length):t,s=2166136261;for(let r=0;r<e.length;r+=1)s^=e[r],s=Math.imul(s,16777619)>>>0;return s.toString(36)}function Mw(t,e,s,r,a,n){let i=(o,c)=>o.length===c.length&&o.every((l,d)=>l===c[d]);return i(t.position,e)&&i(t.normal,s)&&i(t.netId,r)&&i(t.objectFeatureId,a)&&i(t.indices,n)}var kw=4;function uu(t,e=kw){let s=new Map,r=[];for(let n of t){if(n.placements.length<e){for(let o of n.placements)r.push(Sw(n.primitive,o));continue}let i=`${n.placements.map(o=>o.node).join(",")}|${JSON.stringify(n.primitive.material)}`;s.has(i)||s.set(i,[]),s.get(i).push(n)}return{instanced:[...s.values()].map(n=>({primitive:Ew(n.map(i=>i.primitive)),placements:n[0].placements})),baked:ma(r)}}function Sw(t,e){let{rows:s,featureId:r,bounds:a}=e,n=t.position,i=t.normal,o=t.objectFeatureId,c=n.length/3,l=new Float32Array(c*3),d=new Float32Array(c*3),f=new Uint32Array(c),b=s[0],m=s[1],h=s[2],u=s[3],g=s[4],p=s[5],y=s[6],v=s[7],w=s[8],x=s[9],E=s[10],A=s[11],T=r||0;for(let R=0;R<c;R+=1){let I=R*3,N=n[I],C=n[I+1],_=n[I+2],P=i[I],O=i[I+1],F=i[I+2];l[I]=b*N+m*C+h*_+u,l[I+1]=g*N+p*C+y*_+v,l[I+2]=w*N+x*C+E*_+A;let G=b*P+m*O+h*F,W=g*P+p*O+y*F,X=w*P+x*O+E*F,J=1/(Math.hypot(G,W,X)||1);d[I]=G*J,d[I+1]=W*J,d[I+2]=X*J,f[R]=o[R]||T}return{position:l,normal:d,netId:t.netId,objectFeatureId:f,indices:t.indices,material:t.material,bounds:[...a]}}function Ew(t){if(t.length===1)return t[0];let e=t.reduce((f,b)=>f+b.position.length/3,0),s=t.reduce((f,b)=>f+b.indices.length,0),r=new Float32Array(e*3),a=new Float32Array(e*3),n=new Uint32Array(e),i=new Uint32Array(e),o=new Uint32Array(s),c=[1/0,1/0,1/0,-1/0,-1/0,-1/0],l=0,d=0;for(let f of t){r.set(f.position,l*3),a.set(f.normal,l*3),n.set(f.netId,l),i.set(f.objectFeatureId,l);for(let b=0;b<f.indices.length;b+=1)o[d+b]=f.indices[b]+l;for(let b=0;b<3;b+=1)c[b]=Math.min(c[b],f.bounds[b]),c[b+3]=Math.max(c[b+3],f.bounds[b+3]);l+=f.position.length/3,d+=f.indices.length}return{position:r,normal:a,netId:n,objectFeatureId:i,indices:o,material:t[0].material,bounds:c}}var Aw="prism-semantic-viewer-gltf.js";function Tw(){if(typeof Worker>"u")return null;try{let t=new URL(import.meta.url),e=t.searchParams.get("v");return new URL(`${Aw}${e?`?v=${e}`:""}`,t)}catch{return null}}var Iw=6e4,as=null,Ha=!1,_w=1,_t=new Map;function hu(t){for(let e of _t.values())clearTimeout(e.timer),e.reject(t);_t.clear()}function co(){if(as){try{as.terminate()}catch{}as=null}_t.size&&hu(new Error("GLTF decode worker terminated"))}function Rw(){if(Ha)return null;if(as)return as;let t=Tw();if(!t)return null;try{let e=new Worker(t,{type:"module",name:"prism-gltf-decode"});e.onmessage=({data:r})=>{let a=_t.get(r.id);a&&(_t.delete(r.id),clearTimeout(a.timer),r.error?a.reject(new Error(r.error)):a.resolve(r))};let s=r=>{Ha=!0;try{e.terminate()}catch{}as===e&&(as=null),hu(r)};return e.onerror=()=>s(new Error("GLTF decode worker failed")),e.onmessageerror=()=>s(new Error("GLTF decode worker message error")),as=e,e}catch{return Ha=!0,null}}async function fu(t,e){let s=await du(t,e),r=uu(s.models),a=[];for(let n of s.models)for(let i of n.placements)i.designator&&i.bounds&&a.push([i.designator,i.bounds]);return{byteLength:s.byteLength,draws:r,featureBounds:a,componentNodeCounts:[...s.componentNodeCounts.entries()]}}async function pu(t,e={}){let s=t instanceof Uint8Array?t:new Uint8Array(t),r=Rw();if(!r)return fu(s,e);let a=s.slice().buffer,n=[];for(let[o,c]of e.componentFeatures||[])n.push([o,{featureId:c.featureId}]);let i=_w++;try{return await new Promise((o,c)=>{let l=setTimeout(()=>{_t.has(i)&&(_t.delete(i),co(),c(new Error("GLTF decode worker timed out")))},e.timeoutMs??Iw);_t.set(i,{resolve:o,reject:c,timer:l});try{r.postMessage({id:i,bytes:a,componentFeatureEntries:n,zOffset:e.zOffset||0,defaultFeatureId:e.defaultFeatureId||0},[a])}catch(d){_t.delete(i),clearTimeout(l),c(d)}})}catch(o){if(Ha)return fu(s,e);throw o}}function bu(t,e){if(!t?.glbKey)return null;if(!t.url)return{key:t.glbKey,url:new URL(`/api/catalog/models/${encodeURIComponent(t.glbKey)}.glb`,e).href};let s=new URL(e),r=new URL(t.url,s);if(r.origin!==s.origin||!["http:","https:","blob:"].includes(r.protocol))throw new Error("Model previews must use a same-origin URL");return{key:`url:${r.href}`,url:r.href}}var ns=Object.freeze({mm:.5,deg:15}),lo=Object.freeze([[1,0,0],[0,1,0],[0,0,1]]);function uo(t=ns){let e=Number(t?.mm)>0?Number(t.mm):ns.mm,s=Number(t?.deg)>0?Number(t.deg):ns.deg;return{mm:e,deg:s,fineMm:e/10,fineDeg:1}}function qa(t,e=ns){let s=uo(e);return{mm:Number(t?.mm)>0?Number(t.mm):s.mm,deg:Number(t?.deg)>0?Number(t.deg):s.deg}}function gu(t){return Math.round(t*1e9)/1e9+0}function is(t){let e=Math.hypot(...t.rotation)||1,s=t.rotation.map(a=>a/e),r=[s[3],s[0],s[1],s[2]].find(a=>Math.abs(a)>1e-12)??1;return{translationMm:t.translationMm.map(gu),rotation:s.map(a=>gu(r<0?-a:a))}}function Nw(t){let[e,s,r,a]=t.rotation,[n,i,o]=t.translationMm;return[1-2*(s*s+r*r),2*(e*s+r*a),2*(e*r-s*a),0,2*(e*s-r*a),1-2*(e*e+r*r),2*(s*r+e*a),0,2*(e*r+s*a),2*(s*r-e*a),1-2*(e*e+s*s),0,n,i,o,1]}function mu(t,e){let s=new Array(16);for(let r=0;r<4;r+=1)for(let a=0;a<4;a+=1)s[r*4+a]=t[a]*e[r*4]+t[4+a]*e[r*4+1]+t[8+a]*e[r*4+2]+t[12+a]*e[r*4+3];return s}function fo(t){let e=[t[0],t[4],t[8],0,t[1],t[5],t[9],0,t[2],t[6],t[10],0,0,0,0,1];for(let s=0;s<3;s+=1)e[12+s]=-(e[s]*t[12]+e[4+s]*t[13]+e[8+s]*t[14]);return e}function ho(t,e){return e>0?Math.round(t/e)*e:t}function yu(t,e){let s=e[0]**2+e[1]**2;return s<1e-9?0:(t[0]*e[0]+t[1]*e[1])/s}function vu(t,e,s){let r=Math.atan2(e[1]-t[1],e[0]-t[0]),n=Math.atan2(s[1]-t[1],s[0]-t[0])-r;for(;n>Math.PI;)n-=2*Math.PI;for(;n<-Math.PI;)n+=2*Math.PI;return n}function wu(t,e,s){return Ke(t,e)>=0?-s:s}function xu(t){return lo.map(e=>Di(t.rotation,e))}function Mu(t,e,s){return{translationMm:t.translationMm.map((r,a)=>r+e[a]*s),rotation:[...t.rotation]}}function ku(t,e,s,r){let a=Fl(e,s),n=t.translationMm.map((o,c)=>o-r[c]);return{translationMm:Di(a,n).map((o,c)=>o+r[c]),rotation:wa(a,t.rotation)}}function Su(t,e){if(e==null)return null;let s=t?.occurrences||[];if(!s.some(a=>a.depth!=null))return s.find(a=>a.path===String(e))??null;let r=`/${String(e).split("/")[1]||""}`;return s.find(a=>a.path===r&&a.depth===1)??null}function Eu(t,e,s){let r=t.occurrences.find(o=>o.path===e);if(!r||r.depth!=null&&r.depth!==1)return t;let a=Nw(s),n=mu(a,fo(r.worldMatrix)),i=`${e}/`;return{...t,occurrences:t.occurrences.map(o=>o.path===e?{...o,pose:{...is(s),source:"manual"},worldMatrix:a}:o.path.startsWith(i)?{...o,worldMatrix:mu(n,o.worldMatrix)}:o)}}function Au(t){let e=Math.abs(t[0])<.9?[1,0,0]:[0,1,0];return rt(Qe(t,e))}var Cw=Object.freeze([0,1,1,0]),yr=`
struct Occurrence {
  model: mat4x4f,
  normal: mat4x4f,
  hiddenLayers: vec4u,
  explode: vec4f,
};
@group(0) @binding(2) var<storage, read> layerOffsets: array<f32>;
@group(0) @binding(5) var<storage, read> occurrences: array<Occurrence>;
// The cull pass (SB2-25) lists the occurrences to draw, interleaved by level of
// detail: slot * 4 + list. Components draw for LIST_FULL; copper, barrels,
// silkscreen and paste for LIST_BOARD (full or board); substrate and mask for
// LIST_BODY (full, board or body); the stand-in box for LIST_BOX.
@group(0) @binding(7) var<storage, read> visibleOccurrences: array<u32>;
const LIST_FULL = 0u;
const LIST_BOARD = 1u;
const LIST_BODY = 2u;
const LIST_BOX = 3u;
fn listedOccurrence(list: u32, instance: u32) -> u32 { return visibleOccurrences[instance * 4u + list]; }
// draw.offset.w is the draw's layer id + 1 for copper and paste (0: no layer).
// A draw this occurrence's separation removes: components once exploded, paste whenever separated.
fn explodeHides(occurrence: Occurrence, kind: f32, layerPlusOne: f32) -> bool {
  let explode = occurrence.explode;
  if (explode.w < 0.5) { return false; }
  if (kind > 1.5 && kind < 2.5 && explode.y < 0.5) { return true; }
  return kind < 0.5 && layerPlusOne > 0.5 && explode.x > 0.0;
}
// How far this occurrence lifts a copper or paste draw's layer (0: the draw's own offset stands).
fn explodeLift(occurrence: Occurrence, layerPlusOne: f32) -> f32 {
  if (occurrence.explode.w < 0.5 || layerPlusOne < 0.5) { return 0.0; }
  return layerOffsets[u32(layerPlusOne + 0.5) - 1u] * occurrence.explode.x;
}
fn layerHiddenAt(occurrence: Occurrence, layerPlusOne: f32) -> bool {
  if (layerPlusOne < 0.5) { return false; }
  let layer = u32(layerPlusOne + 0.5) - 1u;
  if (layer >= 128u) { return false; }
  return (occurrence.hiddenLayers[layer / 32u] & (1u << (layer % 32u))) != 0u;
}
`,nt=Object.freeze([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);function Bw(t){let e=t?.matrix??t;if(!e||typeof e.length!="number"||e.length!==16)throw new TypeError("An occurrence matrix must have 16 numbers (column-major)");let s=Array.from(e,Number);if(!s.every(Number.isFinite))throw new TypeError("An occurrence matrix must be finite");if(s[3]!==0||s[7]!==0||s[11]!==0||s[15]!==1)throw new TypeError("An occurrence matrix must be affine (last row 0 0 0 1)");return s}function Ow(t){let[e,s,r,,a,n,i,,o,c,l]=t,d=n*l-c*i,f=c*r-s*l,b=s*i-n*r,m=o*i-a*l,h=e*l-o*r,u=a*r-e*i,g=a*c-o*n,p=o*s-e*c,y=e*n-a*s,v=e*d+a*f+o*b;if(v===0)throw new TypeError("An occurrence matrix must be invertible");let w=v<0?-1:1;return[w*d,w*m,w*g,0,w*f,w*h,w*p,0,w*b,w*u,w*y,0,0,0,0,1]}function Pw(t){let e=new Uint32Array(4);for(let s of t||[]){let r=Number(s);!Number.isInteger(r)||r<0||r>=128||(e[r>>>5]|=1<<(r&31)>>>0)}return e}function Wa(t,e=[],s=[]){let r=new Float32Array(Math.max(1,t.length)*40),a=new Uint32Array(r.buffer);return t.forEach((n,i)=>{let o=i*40;r.set(n,o),r.set(Ow(n),o+16),e[i]&&a.set(Pw(e[i]),o+32),r.set(s[i]||Cw,o+36)}),r}function po(t,e){let[s,r,a]=e;return[t[0]*s+t[4]*r+t[8]*a+t[12],t[1]*s+t[5]*r+t[9]*a+t[13],t[2]*s+t[6]*r+t[10]*a+t[14]]}function Rt(t,e){if(!e)return null;let s=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let r=0;r<8;r+=1){let a=po(t,[e[r&1?3:0],e[r&2?4:1],e[r&4?5:2]]);for(let n=0;n<3;n+=1)s[n]=Math.min(s[n],a[n]),s[n+3]=Math.max(s[n+3],a[n])}return s}function bo(t){return t.every((e,s)=>e===nt[s])}var Fw=0,Lw=4294901759;function Tu(t,e){let s=t>>>0,r=e>>>0;return s===Fw?{kind:"none",occurrenceIndex:-1,featureId:0}:{kind:r?"feature":"board",occurrenceIndex:s-1,featureId:r}}function Iu(t){let e=Array.from(t);if(e.length>Lw)throw new RangeError("Too many occurrences for the pick target");let s=e.map(Bw),r=o=>o&&!Array.isArray(o)&&!ArrayBuffer.isView(o),a=e.map((o,c)=>r(o)&&o.key!=null?String(o.key):String(c));if(new Set(a).size!==a.length)throw new TypeError("Occurrence keys must be unique");let n=e.map(o=>r(o)&&o.hiddenLayers?[...o.hiddenLayers].map(Number):[]),i=e.map(o=>r(o)&&o.explode?[...o.explode].map(Number):null);return{matrices:s,keys:a,hiddenLayers:n,explode:i}}function Xa(t,e,s){let[r,a,n]=e,i=t[0]*r+t[4]*a+t[8]*n+t[12],o=t[1]*r+t[5]*a+t[9]*n+t[13],c=t[2]*r+t[6]*a+t[10]*n+t[14],l=t[3]*r+t[7]*a+t[11]*n+t[15];return!(l>0)||c<0||c>l?null:{x:s.x+(i/l*.5+.5)*s.width,y:s.y+(.5-o/l*.5)*s.height}}var $a=0;var _u=3,go=4,qT=Object.freeze(["full","board","body","box"]),os=Object.freeze({fullPx:140,boardPx:70,boxPx:18,keep:.8});function Ya(t={}){let e=(i,o)=>Number.isFinite(Number(t[i]))?Math.max(0,Number(t[i])):o,s=e("boxPx",os.boxPx),r=Math.max(s,e("boardPx",os.boardPx)),a=Math.max(r,e("fullPx",os.fullPx)),n=Math.min(1,Math.max(.05,e("keep",os.keep)));return{fullPx:a,boardPx:r,boxPx:s,keep:n}}function Ja(t){let e=c=>[t[c],t[4+c],t[8+c],t[12+c]],[s,r,a,n]=[e(0),e(1),e(2),e(3)],i=(c,l)=>c.map((d,f)=>d+l[f]),o=(c,l)=>c.map((d,f)=>d-l[f]);return[i(n,s),o(n,s),i(n,r),o(n,r),a,o(n,a)]}var vr=class{constructor(e,s,r,a=16777216){this.device=e,this.usage=s|Ru.COPY_SRC|Ru.COPY_DST,this.label=r,this.chunkBytes=a,this.chunks=[],this.usedBytes=0,this.generation=0,this.repacks=0}alloc(e){let r={buffer:null,offset:0,size:Math.max(4,Math.ceil(e/4)*4),chunk:null};return this.place(r,null),r}place(e,s){let{size:r}=e,a=null;if(r<=this.chunkBytes/2)for(let o of this.chunks)o===s||o.dedicated||o.free.forEach((c,l)=>{c.size>=r&&(!a||c.size<a.range.size)&&(a={chunk:o,index:l,range:c})});let n,i;if(a)({chunk:n}=a),i=a.range.offset,a.range.size===r?n.free.splice(a.index,1):n.free[a.index]={offset:i+r,size:a.range.size-r};else{let o=r>this.chunkBytes/2,c=o?r:this.chunkBytes;n={buffer:this.device.createBuffer({label:`${this.label}-${this.chunks.length}`,size:c,usage:this.usage}),size:c,free:c>r?[{offset:r,size:c-r}]:[],used:0,live:new Set,dedicated:o},this.chunks.push(n),i=0}n.used+=r,n.live.add(e),this.usedBytes+=r,Object.assign(e,{buffer:n.buffer,offset:i,chunk:n})}write(e,s){this.device.queue.writeBuffer(e.buffer,e.offset,s)}free(e){let{chunk:s}=e;if(!(!s||!s.live.has(e))){if(this.release(s,e),e.chunk=null,!s.live.size){this.drop(s);return}!s.dedicated&&s.used<s.size*.5&&this.chunks.length>1&&this.repack(s)}}release(e,s){e.used-=s.size,e.live.delete(s),this.usedBytes-=s.size;let r=e.free,a=r.findIndex(n=>n.offset>s.offset);a<0&&(a=r.length),r.splice(a,0,{offset:s.offset,size:s.size}),a+1<r.length&&r[a].offset+r[a].size===r[a+1].offset&&(r[a].size+=r[a+1].size,r.splice(a+1,1)),a>0&&r[a-1].offset+r[a-1].size===r[a].offset&&(r[a-1].size+=r[a].size,r.splice(a,1))}drop(e){e.buffer.destroy?.(),this.chunks.splice(this.chunks.indexOf(e),1)}repack(e){let s=this.device.createCommandEncoder({label:`${this.label}-repack`});for(let r of[...e.live]){let a={buffer:r.buffer,offset:r.offset};this.release(e,r),this.place(r,e),s.copyBufferToBuffer(a.buffer,a.offset,r.buffer,r.offset,r.size)}this.device.queue.submit([s.finish()]),this.drop(e),this.generation+=1,this.repacks+=1}reservedBytes(){return this.chunks.reduce((e,s)=>e+s.size,0)}destroy(){for(let e of this.chunks)e.buffer.destroy?.();this.chunks=[],this.usedBytes=0}},Ru=globalThis.GPUBufferUsage||{COPY_SRC:4,COPY_DST:8};var mo=Object.freeze(["decl","vs-out","vs-end","fs-begin","fs-return"]),jw={decl:"decl","vs-out":"vsOut","vs-end":"vsEnd","fs-begin":"fsBegin"},Dw=/^[ \t]*\/\/ @feature:[a-z-]+\n/gm;function Me(t){if(!mo.includes(t))throw new Error(`Unknown shader hook ${t}`);return`// @feature:${t}
`}function Ue(t){return t.replace(Dw,"")}function yo(t){return wr(t).map(e=>e.name).join("+")}function wr(t=[]){let e=new Set;for(let s of t){if(!s?.name||!/^[a-z][a-z0-9-]*$/.test(s.name))throw new Error(`Bad shader feature name ${s?.name}`);if(e.has(s.name))throw new Error(`Shader feature ${s.name} given twice`);e.add(s.name)}return[...t].sort((s,r)=>s.name<r.name?-1:s.name>r.name?1:0)}function Uw(t,e="shader"){for(let s of mo){let r=vo(t,s).length;if(r!==1)throw new Error(`${e}: hook ${s} appears ${r} times, expected once`)}Cu(t,e)}function Nu(t,e=[],s={}){let r=wr(e);if(!r.length)return Ue(t);let a=`${s.family||"shader"}${s.instanced?" (instanced)":""}`;Uw(t,a);let n=t;for(let i of mo){if(i==="fs-return"){let{start:f,end:b,indent:m,expression:h}=Cu(n,a),u=r.reduce((g,p)=>p.fsReturn?p.fsReturn(g,s):g,h);n=`${n.slice(0,f)}${m}return ${u};
${n.slice(b)}`;continue}let o=jw[i],c=r.map(f=>f[o]?.(s)).filter(Boolean),[l]=vo(n,i),d=c.map(f=>f.endsWith(`
`)?f:`${f}
`).join("");n=`${n.slice(0,l.index)}${d}${n.slice(l.index+l[0].length)}`}return Ue(n)}function vo(t,e){return[...t.matchAll(new RegExp(`^[ \\t]*// @feature:${e}\\n`,"gm"))]}function Cu(t,e){let[s]=vo(t,"fs-return"),r=s.index+s[0].length,a=t.slice(r).match(/^([ \t]*)return (.+);\n/);if(!a)throw new Error(`${e}: hook fs-return is not followed by a return line`);return{start:s.index,end:r+a[0].length,indent:a[1],expression:a[2]}}var Qa=64,zw=1,Gw=0,wo=`
fn featureHidden(id: u32) -> bool {
  return id < arrayLength(&hiddenMask) && hiddenMask[id] == 0u;
}
`,Za=Ia;function Bu(t,e=0){let s=0;for(let n of Za(t))s=Math.max(s,n);let r=Qa,a=s+1;for(;r<a;)r*=2;return Math.max(r,Math.floor(e)||0)}function Ou(t,e){let s=Math.max(Qa,Math.floor(e)||0),r=new Uint32Array(s);r.fill(zw);for(let a of Za(t))a<s&&(r[a]=Gw);return r}function Kw(t){let e=Number(t.drillWidthMm)||0,s=Number(t.drillHeightMm)||e,r=Math.min(e,s),a=Math.min(Number(t.outerWidthMm)||0,Number(t.outerHeightMm)||0),n=Number.isFinite(t.platingThicknessMm)?t.platingThicknessMm:Math.max(0,(a-r)/2),i=(Number(t.rotationDeg)||0)*Math.PI/180+(s>e?Math.PI/2:0);return{x:t.centerMm[0]/1e3,y:-t.centerMm[1]/1e3,drillRadius:r/2e3,outerRadius:(r/2+n)/1e3,halfLength:Math.abs(e-s)/2e3,angle:Math.abs(e-s)>0?-i:0,startZ:t.startZMm/1e3,endZ:t.endZMm/1e3,netId:t.netId||0,objectId:t.objectFeatureId||0,startLayerId:t.startLayerId||0,endLayerId:t.endLayerId||0}}function ko(t,e){let s=new Map((e||[]).map(r=>[Number(r.id),Number(r.thickness_mm)||0]));return(t||[]).map(r=>{let a=i=>Math.max(0,(s.get(Number(i))||0)/2-.001),n=r.startZMm>=r.endZMm?1:-1;return{...r,startZMm:r.startZMm+n*a(r.startLayerId),endZMm:r.endZMm-n*a(r.endLayerId)}})}var xr=0,xo=16,Mo=24,Mr=32,Pu=48,Fu=Object.freeze({arrayStride:Pu,stepMode:"instance",attributes:Object.freeze([Object.freeze({shaderLocation:3,offset:xr,format:"float32x4"}),Object.freeze({shaderLocation:4,offset:xo,format:"float32x2"}),Object.freeze({shaderLocation:6,offset:Mo,format:"float32x2"}),Object.freeze({shaderLocation:5,offset:Mr,format:"uint32x4"})])}),So=48,en=`struct Input {
  @location(0) unit: vec3f,
  @location(1) normal: vec3f,
  @location(2) radiusMix: f32,
  @location(3) dimensions: vec4f,
  @location(4) span: vec2f,
  @location(5) ids: vec4u,
  @location(6) shape: vec2f,
};`,Lu=`struct Barrel {
  dimensions: vec4f,
  span: vec2f,
  shape: vec2f,
  ids: vec4u,
};
@group(0) @binding(6) var<storage, read> barrels: array<Barrel>;`;function ju(t,e,s){let r=new ArrayBuffer(Math.max(s,t.length)*e),a=new DataView(r);return t.forEach((n,i)=>{let o=i*e,c=Kw(n);a.setFloat32(o+xr,c.x,!0),a.setFloat32(o+xr+4,c.y,!0),a.setFloat32(o+xr+8,c.drillRadius,!0),a.setFloat32(o+xr+12,c.outerRadius,!0),a.setFloat32(o+xo,c.startZ,!0),a.setFloat32(o+xo+4,c.endZ,!0),a.setFloat32(o+Mo,c.halfLength,!0),a.setFloat32(o+Mo+4,c.angle,!0),a.setUint32(o+Mr,c.netId,!0),a.setUint32(o+Mr+4,c.objectId,!0),a.setUint32(o+Mr+8,c.startLayerId,!0),a.setUint32(o+Mr+12,c.endLayerId,!0)}),r}function Du(t){return ju(t,Pu,0)}function Uu(t){return ju(t,So,1)}var Eo=t=>`
struct Palette {
  ramps: array<vec4f, 512>,
  outline: vec4f,
};
@group(0) @binding(${t}) var<uniform> palette: Palette;
fn ramp(t: f32, which: u32) -> vec3f {
  let x = clamp(t, 0.0, 1.0) * 255.0;
  let i = u32(floor(x));
  let j = min(i + 1u, 255u);
  return mix(palette.ramps[which * 256u + i].rgb, palette.ramps[which * 256u + j].rgb, x - floor(x));
}
fn fieldColor(t: f32) -> vec3f {
  return ramp(t, 0u);
}
`,Vw=Object.freeze([.231,.51,.965]),tn=`const LIT_NET = vec3f(${Vw.join(", ")});
fn litColor(net: u32) -> vec3f {
  if (net != 0u && net < arrayLength(&netMask)) {
    let packed = netMask[net];
    if ((packed >> 24u) != 0u) {
      return vec3f(f32((packed >> 16u) & 255u), f32((packed >> 8u) & 255u), f32(packed & 255u)) / 255.0;
    }
  }
  return LIT_NET;
}`,zu=`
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
${tn}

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

${Eo(10)}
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
`,Hw={compare:"always",passOp:"keep"},sn=Object.freeze({shapeMask:{face:{compare:"always",passOp:"replace",depthFailOp:"keep"},read:255,write:128,reference:128,color:!1,depth:!1,depthTest:!0},fan:{face:{compare:"always",passOp:"invert",depthFailOp:"keep"},read:255,write:64,reference:0,color:!1,depth:!1,depthTest:!0},coverSubtract:{face:{compare:"not-equal",passOp:"replace",failOp:"keep"},read:64,write:192,reference:128,color:!1,depth:!1},shapeAdd:{face:{compare:"greater",passOp:"replace"},read:160,write:33,reference:32,color:!0,depth:!0},coverMark:{face:{compare:"equal",passOp:"replace",failOp:"keep"},read:192,write:1,reference:65,color:!1,depth:!1,depthTest:!0},coverAdd:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:224,write:96,reference:64,color:!0,depth:!0},coverClear:{face:{compare:"always",passOp:"zero"},read:255,write:64,reference:0,color:!1,depth:!1},shapeLay:{face:{compare:"greater",passOp:"replace"},read:160,write:32,reference:32,color:!1,depth:!1,depthTest:!0},coverLay:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:224,write:96,reference:64,color:!1,depth:!1,depthTest:!0},shapeBlend:{face:{compare:"greater",passOp:"replace"},read:160,write:32,reference:32,color:!0,depth:!0},coverBlend:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:224,write:96,reference:64,color:!0,depth:!0},tintCovered:{face:{compare:"equal",passOp:"keep"},read:33,write:0,reference:33,color:!0,depth:!0},tintPlain:{face:{compare:"equal",passOp:"keep"},read:33,write:0,reference:32,color:!0,depth:!0},footShape:{face:{compare:"always",passOp:"replace"},read:0,write:2,reference:2,color:!1,depth:!1},footCover:{face:{compare:"equal",passOp:"replace",failOp:"keep"},read:64,write:2,reference:66,color:!1,depth:!1},tintHigh:{face:{compare:"equal",passOp:"replace"},read:34,write:4,reference:38,color:!0,depth:!0},tintHighCopper:{face:{compare:"equal",passOp:"invert"},read:39,write:4,reference:33,color:!0,depth:!0},tintLow:{face:{compare:"equal",passOp:"replace"},read:34,write:4,reference:36,color:!0,depth:!0},clearLay:{face:{compare:"always",passOp:"zero"},read:0,write:224,reference:0,color:!1,depth:!1},shapeOnFoot:{face:{compare:"equal",passOp:"invert"},read:166,write:32,reference:6,color:!0,depth:!0},shapeOffFoot:{face:{compare:"equal",passOp:"invert"},read:166,write:32,reference:4,color:!0,depth:!0},coverOnFoot:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:230,write:96,reference:70,color:!0,depth:!0},coverOffFoot:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:230,write:96,reference:68,color:!0,depth:!0},clearFoot:{face:{compare:"always",passOp:"zero"},read:0,write:6,reference:0,color:!1,depth:!1},coat:{face:{compare:"equal",passOp:"replace",failOp:"keep",depthFailOp:"keep"},read:2,write:4,reference:4,color:!0,depth:!0},solid:{face:Hw,read:0,write:0,reference:0,color:!0,depth:!0},clear:{face:{compare:"always",passOp:"zero"},read:255,write:224,reference:0,color:!1,depth:!1}});var rn=64,Ao=128,Gu=48,qw=.51,To=6,Ku=`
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
  padding3: u32,
  // The board's side walls (laminate, or plating on a plated edge).
  edgeColor: vec4f,
  // What covers or plugs a via from one side: the solder mask's colour.
  coverColor: vec4f,
  // Distance LOD: (halfCanvasHeightPx, lodRadiusPx, 0, 0). lodRadiusPx <= 0 disables LOD.
  lodParams: vec4f,
};
struct Barrel {
  shape: vec4f,
  size: vec4f,
  // Operation, top layer, bottom layer, flags (BARREL_FLAGS).
  ids: vec4u,
  // A castellated hole's board edge: the board is where dot(xy, edge.xy) <= edge.z.
  edge: vec4f,
};
${tn}
@group(0) @binding(0) var<uniform> globals: Globals;
@group(0) @binding(1) var<uniform> view: View;
@group(0) @binding(2) var<storage, read> barrels: array<Barrel>;
@group(0) @binding(3) var<storage, read> values: array<f32>;
@group(0) @binding(4) var<storage, read> layerOffsets: array<f32>;
@group(0) @binding(5) var<storage, read> nets: array<u32>;
@group(0) @binding(6) var<storage, read> netMask: array<u32>;

const PICK_TAG = ${2147483648}u;
// 1 in the pick pipeline: every barrel stays pickable, ghost or not.
override PICK_PASS: u32 = 0u;
const FAR = 1e30;
fn netLit(operation: u32) -> bool {
  let net = select(0u, nets[operation], operation < arrayLength(&nets));
  let emphasised = net != 0u && net < arrayLength(&netMask) && netMask[net] != 0u;
  return emphasised || (globals.activeNet != 0u && net == globals.activeNet);
}
fn present(value: f32) -> bool { return value < 1e38; }
${Eo(7)}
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
  let unlit = !netLit(b.ids.x);
  if ((PICK_PASS == 0u && (ghosted(b) || useLodBarrel(b, z))) || (view.isolate == 1u && unlit) || ((b.ids.w & UNPLATED) != 0u && view.board == 0u)) {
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
  if (!ghosted(b) || ((b.ids.w & UNPLATED) != 0u && view.board == 0u)) {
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
  return vec4f(view.color.rgb * shade, ${qw});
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
  let unlit = !netLit(b.ids.x);
  if (!useLodBarrel(b, z) || ghosted(b) || (view.isolate == 1u && unlit) || ((b.ids.w & UNPLATED) != 0u && view.board == 0u)) {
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
    let surfaceColor = select(RESIN, view.coverColor.rgb, hit.meets == MEETS_COVER);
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
  out.depth = hitDepth(input.world, hit.dir, hit.t);
  out.pick = vec4u(PICK_TAG, b.ids.x + 1u, 0u, 0u);
  return out;
}
`,Vu=`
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
  // 1 while the board is solid and unseparated: the copper levels' bands show.
  solid: u32,
  range: vec2f,
  padding3: vec2f,
  edgeColor: vec4f,
  coverColor: vec4f,
  lodParams: vec4f,
};
struct Wall {
  ends: vec4f,
  span: vec4f,
  ids: vec4u,
};
@group(0) @binding(0) var<uniform> globals: Globals;
@group(0) @binding(1) var<uniform> view: View;
@group(0) @binding(2) var<storage, read> walls: array<Wall>;
@group(0) @binding(4) var<storage, read> layerOffsets: array<f32>;

struct WallOut {
  @builtin(position) position: vec4f,
  @location(0) world: vec3f,
  @location(1) @interpolate(flat) normal: vec3f,
};

@vertex fn vs_wall(@builtin(vertex_index) vertex: u32, @builtin(instance_index) index: u32) -> WallOut {
  let wall = walls[index];
  var corners = array<vec2f, 6>(vec2f(0.0, 0.0), vec2f(1.0, 0.0), vec2f(1.0, 1.0),
    vec2f(0.0, 0.0), vec2f(1.0, 1.0), vec2f(0.0, 1.0));
  let corner = corners[vertex];
  let offset = 0.5 * (layerOffsets[wall.ids.x] + layerOffsets[wall.ids.y]);
  // A copper level's band (ids.z 1) shows only on a solid board.
  let shown = wall.ids.z == 0u || view.solid == 1u;
  let world = vec3f(mix(wall.ends.xy, wall.ends.zw, corner.x), mix(wall.span.y, wall.span.x, corner.y) + offset);
  let along = wall.ends.zw - wall.ends.xy;
  var out: WallOut;
  out.position = select(vec4f(0.0, 0.0, 2.0, 1.0), globals.viewProjection * vec4f(world, 1.0), shown);
  out.world = world;
  out.normal = vec3f(normalize(vec2f(along.y, -along.x) + vec2f(1e-30, 0.0)), 0.0);
  return out;
}

fn aces(color: vec3f) -> vec3f {
  return clamp((color * (2.51 * color + 0.03)) / (color * (2.43 * color + 0.59) + 0.14), vec3f(0.0), vec3f(1.0));
}

@fragment fn fs_wall(input: WallOut) -> @location(0) vec4f {
  var toward = -view.eye.xyz;
  if (abs(view.eye.w) > 1e-12) { toward = view.eye.xyz / view.eye.w - input.world; }
  let normal = select(-input.normal, input.normal, dot(input.normal, toward) >= 0.0);
  let light = normalize(globals.lightDirection.xyz);
  // Lit and tone mapped as the slabs' faces are (lightNormal's ambient), so
  // an edge turned from the light still reads as laminate, not black.
  let base = view.edgeColor.rgb * (0.62 + max(dot(normal, light), 0.0) * 0.72);
  return vec4f(aces(base), view.wallColor.a);
}
`;var Hu=`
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
${Eo(3)}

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
`;var qu=32,Io=.6,Ww=`
struct Highlight {
  size: vec4f,      // width, height, 1/width, 1/height
  ping: f32,        // seconds since the highlight began (>= PING: none)
  scale: f32,       // device pixels per CSS pixel
  feature: u32,     // the selected component's feature id, or 0
  pad: u32,
};
@group(0) @binding(0) var<uniform> highlight: Highlight;
@group(0) @binding(1) var idTex: texture_2d<u32>;
// The analytic board's operation \u2192 net table, and the net mask (an emphasised
// net's word holds its packed colour; net-emphasis.js packNetEmphasis).
@group(0) @binding(2) var<storage, read> nets: array<u32>;
@group(0) @binding(3) var<storage, read> netMask: array<u32>;

const TAG: u32 = 0x80000000u;
const PING: f32 = ${Io.toFixed(3)};
${tn}

@vertex fn vs(@builtin(vertex_index) vertex: u32) -> @builtin(position) vec4f {
  let uv = vec2f(f32((vertex << 1u) & 2u), f32(vertex & 2u));
  return vec4f(uv * 2.0 - 1.0, 0.0, 1.0);
}

// What is highlighted at p, and its colour: w = 1 for lit copper (in its
// net's colour) or the selected component (Prism blue), 0 for nothing.
fn markAt(p: vec2i) -> vec4f {
  let q = clamp(p, vec2i(0), vec2i(highlight.size.xy) - vec2i(1));
  let id = textureLoad(idTex, q, 0).xy;
  if (id.x == 0u) { return vec4f(0.0); }
  if ((id.x & TAG) != 0u) {
    if (id.y == 0u) { return vec4f(0.0); }
    let op = id.y - 1u;
    return vec4f(litColor(select(0u, nets[op], op < arrayLength(&nets))), 1.0);
  }
  if (highlight.feature != 0u && id.y == highlight.feature) { return vec4f(LIT_NET, 1.0); }
  return vec4f(0.0);
}

// A ring of radius r around p: the highlighted share (w) and those taps' mean colour (rgb).
fn ring(p: vec2i, r: f32, taps: u32, spin: f32) -> vec4f {
  var colour = vec3f(0.0);
  var hits = 0.0;
  for (var i = 0u; i < taps; i += 1u) {
    let a = spin + f32(i) * 6.2831853 / f32(taps);
    let m = markAt(p + vec2i(round(vec2f(cos(a), sin(a)) * r)));
    colour += m.rgb;
    hits += m.w;
  }
  return vec4f(colour / max(hits, 1.0), hits / f32(taps));
}

@fragment fn fs(@builtin(position) position: vec4f) -> @location(0) vec4f {
  let p = vec2i(floor(position.xy));
  let s = highlight.scale;
  if (markAt(p).w > 0.0) { return vec4f(0.0); }
  var colour = vec3f(0.0);
  var alpha = 0.0;
  // A crisp outline within 2 px, lighter than the copper it rims.
  let near = ring(p, 1.0 * s, 8u, 0.0);
  let next = ring(p, 2.0 * s, 8u, 0.39);
  let edge = max(near.w, next.w);
  if (edge > 0.0) {
    colour = mix(select(next.rgb, near.rgb, near.w > 0.0), vec3f(1.0), 0.45);
    alpha = min(1.0, 0.3 + edge * 1.5);
  }
  // A soft halo out to 3 px.
  let h1 = ring(p, 2.5 * s, 12u, 0.2);
  let h2 = ring(p, 3.0 * s, 12u, 0.45);
  let halo = h1.w * 0.65 + h2.w * 0.35;
  if (halo > 0.0 && alpha < 0.3) {
    colour = select(select(h2.rgb, h1.rgb, h1.w > 0.0), colour, alpha > 0.0);
    alpha = max(alpha, min(1.0, halo * 1.3) * 0.3);
  }
  // The ping: one faint ring easing out a short way, then gone.
  if (highlight.ping < PING) {
    let t = clamp(highlight.ping / PING, 0.0, 1.0);
    let r = (3.0 + 18.0 * (1.0 - (1.0 - t) * (1.0 - t))) * s;
    let front = ring(p, r, 16u, 0.1);
    let fade = (1.0 - t) * (1.0 - t);
    if (front.w > 0.0) {
      colour = mix(colour, front.rgb, fade);
      alpha = max(alpha, min(1.0, front.w * 2.5) * 0.3 * fade);
    }
  }
  return vec4f(colour, alpha);
}
`,an=class{constructor(e){this.renderer=e,this.device=e.device,this.width=0,this.height=0,this.targets=null,this.uniform=this.device.createBuffer({label:"highlight",size:qu,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});let s=this.device.createShaderModule({label:"highlight",code:Ww});this.layout=this.device.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"uint"}},{binding:2,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}}]}),this.noNets=this.device.createBuffer({label:"highlight-no-nets",size:16,usage:GPUBufferUsage.STORAGE}),this.pipeline=this.device.createRenderPipeline({label:"highlight",layout:this.device.createPipelineLayout({bindGroupLayouts:[this.layout]}),vertex:{module:s,entryPoint:"vs"},fragment:{module:s,entryPoint:"fs",targets:[{format:e.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"zero",dstFactor:"one",operation:"add"}}}]},primitive:{topology:"triangle-list"}})}ensure(e,s){if(this.targets&&this.width===e&&this.height===s)return this.targets;this.destroyTargets();let r=this.device.createTexture({label:"highlight-ids",size:[e,s],format:"rg32uint",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),a=this.device.createTexture({label:"highlight-depth",size:[e,s],format:this.renderer.depthFormat,usage:GPUTextureUsage.RENDER_ATTACHMENT});return this.width=e,this.height=s,this.targets={ids:r,depth:a,bindGroup:null,bound:null,idsView:r.createView(),depthView:a.createView()},this.targets}bindGroup(e,s){let r=this.targets,a=e||this.noNets;return(!r.bindGroup||r.bound?.nets!==a||r.bound?.netMask!==s)&&(r.bindGroup=this.device.createBindGroup({layout:this.layout,entries:[{binding:0,resource:{buffer:this.uniform}},{binding:1,resource:r.idsView},{binding:2,resource:{buffer:a}},{binding:3,resource:{buffer:s}}]}),r.bound={nets:a,netMask:s}),r.bindGroup}write({width:e,height:s,ping:r,scale:a,feature:n}){let i=new ArrayBuffer(qu),o=new Float32Array(i),c=new Uint32Array(i);o.set([e,s,1/e,1/s,r,a],0),c[6]=n>>>0,this.device.queue.writeBuffer(this.uniform,0,i)}gpuMemoryBytes(){return this.targets?this.width*this.height*(8+(this.renderer.stencil?8:4)):0}destroyTargets(){this.targets&&(this.targets.ids.destroy(),this.targets.depth.destroy(),this.targets=null)}dispose(){this.destroyTargets(),this.uniform.destroy(),this.noNets.destroy()}};var Co=Object.freeze([.35,-.5,.8,0]);function $w(t){let[e,s,r]=Co,a=[0,1,2].map(i=>t[i*4]*e+t[i*4+1]*s+t[i*4+2]*r),n=Math.hypot(...a)||1;return[...a.map(i=>i/n),0]}var Bo=20,yt=256,_o=112,vs="rg32uint",Ps=yt/4,Yw=256,Ro={compare:"always",passOp:"zero"},Jw={compare:"always",passOp:"replace"},Qw={compare:"not-equal",passOp:"keep"},Zw={compare:"equal",passOp:"keep"},Yu="fn dequant(p: vec3f) -> vec3f { return draw.quantMin.xyz + p * draw.quantSize.xyz; }",Ju=32,Qu=`  let plating = input.dimensions.w - input.dimensions.z;
  let rim = select(1.0, ${(1/Math.cos(Math.PI/Ju)).toFixed(6)}, input.radiusMix > 1.5);
  let radius = mix(max(input.dimensions.z - plating, input.dimensions.z * 0.5), input.dimensions.z, min(input.radiusMix, 1.0)) * rim;
  let turn = vec2f(cos(input.shape.y), sin(input.shape.y));
  let local = vec2f(input.unit.x * radius + select(-input.shape.x, input.shape.x, input.unit.x >= 0.0), input.unit.y * radius);
  let planar = vec2f(local.x * turn.x - local.y * turn.y, local.x * turn.y + local.y * turn.x);
  let turnedNormal = vec3f(input.normal.x * turn.x - input.normal.y * turn.y, input.normal.x * turn.y + input.normal.y * turn.x, input.normal.z);
`,ln=`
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
struct Draw {
  color: vec4f,
  material: vec4f,
  offset: vec4f,
  flags: vec4f,
  placement: vec4u,
  quantMin: vec4f,
  quantSize: vec4f,
};
@group(0) @binding(0) var<uniform> globals: Globals;
@group(0) @binding(1) var<uniform> draw: Draw;
${Yu}
@group(0) @binding(3) var<storage, read> hiddenMask: array<u32>;
@group(0) @binding(4) var<storage, read> netMask: array<u32>;
${wo}
${fr}
// Set on the pipeline that draws the solder mask over copper.
override COVERED: bool = false;

${Me("decl")}struct VertexInput {
  @location(0) position: vec3f,
  @location(1) normal: vec3f,
  @location(2) netId: u32,
  @location(3) objectId: u32,
};
struct VertexOutput {
  @builtin(position) position: vec4f,
  @location(0) normal: vec3f,
  @location(1) @interpolate(flat) netId: u32,
  @location(2) @interpolate(flat) objectId: u32,
${Me("vs-out")}  @location(3) world: vec3f,
};
@vertex fn vs(input: VertexInput) -> VertexOutput {
  var output: VertexOutput;
  output.world = dequant(input.position) + draw.offset.xyz;
  output.position = globals.viewProjection * vec4f(output.world, 1.0);
  output.normal = normalize(input.normal);
  output.netId = input.netId;
  output.objectId = input.objectId;
${Me("vs-end")}  return output;
}
fn aces(color: vec3f) -> vec3f {
  let a = 2.51;
  let b = 0.03;
  let c = 2.43;
  let d = 0.59;
  let e = 0.14;
  return clamp((color * (a * color + b)) / (color * (c * color + d) + e), vec3f(0), vec3f(1));
}
@fragment fn fs(input: VertexOutput) -> @location(0) vec4f {
${Me("fs-begin")}  let kind = u32(draw.flags.x);
  let copper = kind == 1u;
  let component = kind == 2u;
  if (component && featureHidden(input.objectId)) { discard; }
  let selected = netEmphasized(input.netId) || (globals.activeNet != 0u && input.netId == globals.activeNet);
  let selectedComponent = component && globals.selectedFeature != 0u && input.objectId == globals.selectedFeature;
  var base = draw.color.rgb;
  if (COVERED) {
    // Mask over copper reads lighter, as in KiCad.
    base = min(base * 1.6 + vec3f(0.03, 0.05, 0.02), vec3f(1.0));
  }
  if (selected && copper) {
    // flags.z: 0 draws all copper, 1 isolates (lit copper keeps its colour), 2 is inner copper
    // that shows only where lit (SB2-85) and pulses like the outer layers.
    if (draw.flags.z < 0.5 || draw.flags.z > 1.5) {
      let pulse = 0.88 + 0.12 * sin(globals.time * 3.2);
      base = vec3f(0.08, 1.0, 0.2) * pulse;
    }
  } else if (globals.hasHighlight > 0.5 && copper) {
    base = mix(base, vec3f(0.12, 0.14, 0.17), 0.58);
  }
  if (selectedComponent) {
    let pulse = 0.84 + 0.16 * sin(globals.time * 3.6);
    base = mix(base, vec3f(0.15, 0.72, 1.0) * pulse, 0.72);
  }
  if (draw.flags.z > 0.5 && copper && !selected) { discard; }
  let normal = normalize(input.normal);
  // Light each side of the board from its own side, as KiCad does, so the
  // bottom reads as clearly as the top.
  let side = vec3f(1.0, 1.0, select(1.0, -1.0, normal.z < 0.0));
  let light = normalize(globals.lightDirection.xyz * side);
  let diffuse = max(dot(normal, light), 0.0);
  let hemi = mix(0.28, 0.62, abs(normal.z) * 0.5 + 0.5);
  let roughness = clamp(draw.material.y, 0.05, 1.0);
  let metallic = clamp(draw.material.x, 0.0, 1.0);
  let specular = pow(max(dot(normal, normalize(light + vec3f(0.3, -0.4, 0.85) * side)), 0.0), mix(96.0, 6.0, roughness));
  let shaded = base * (hemi + diffuse * 0.72) + mix(vec3f(0.04), base, metallic) * specular * 0.5;
  var lit = shaded;
  if (draw.flags.w > 0.5) {
    lit = base;
  }
  var alpha = draw.flags.y;
  // Translucent placeholders (material.z = full component opacity) turn solid when selected.
  if (selectedComponent) { alpha = max(alpha, draw.material.z * 0.9); }
  if (COVERED) { alpha = min(1.0, alpha * 1.2); }
${Me("fs-return")}  return vec4f(aces(lit), alpha);
}
`,ex=Ue(ln),dn=`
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
struct Draw { color: vec4f, material: vec4f, offset: vec4f, flags: vec4f, placement: vec4u, quantMin: vec4f, quantSize: vec4f };
@group(0) @binding(0) var<uniform> globals: Globals;
@group(0) @binding(1) var<uniform> draw: Draw;
${Yu}
@group(0) @binding(3) var<storage, read> hiddenMask: array<u32>;
@group(0) @binding(4) var<storage, read> netMask: array<u32>;
${wo}
${fr}
${Me("decl")}struct Input {
  @location(0) position: vec3f,
  @location(1) normal: vec3f,
  @location(2) netId: u32,
  @location(3) objectId: u32,
};
struct Output {
  @builtin(position) position: vec4f,
  @location(2) @interpolate(flat) netId: u32,
${Me("vs-out")}  @location(0) @interpolate(flat) objectId: u32,
};
@vertex fn vs(input: Input) -> Output {
  var output: Output;
  output.position = globals.viewProjection * vec4f(dequant(input.position) + draw.offset.xyz, 1.0);
  output.objectId = input.objectId;
  output.netId = input.netId;
${Me("vs-end")}  return output;
}
@fragment fn fs(input: Output) -> @location(0) vec2u {
${Me("fs-begin")}  if (u32(draw.flags.x) == 2u && featureHidden(input.objectId)) { discard; }
  // Isolated (flags.z), unlit copper is not drawn, so it is not there to pick (SB2-31e).
  let lit = netEmphasized(input.netId) || (globals.activeNet != 0u && input.netId == globals.activeNet);
  if (u32(draw.flags.x) == 1u && draw.flags.z > 0.5 && !lit) { discard; }
${Me("fs-return")}  return vec2u(1u, input.objectId);
}
`,tx=Ue(dn),Po=`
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
struct Draw { color: vec4f, material: vec4f, offset: vec4f, flags: vec4f };
@group(0) @binding(0) var<uniform> globals: Globals;
@group(0) @binding(1) var<uniform> draw: Draw;
@group(0) @binding(2) var<storage, read> layerOffsets: array<f32>;
@group(0) @binding(4) var<storage, read> netMask: array<u32>;
${fr}
${Me("decl")}${en}
struct Output {
  @builtin(position) position: vec4f,
  @location(0) normal: vec3f,
  @location(1) @interpolate(flat) netId: u32,
  @location(2) @interpolate(flat) objectId: u32,
${Me("vs-out")}  @location(3) @interpolate(flat) visible: u32,
};
@vertex fn vs(input: Input) -> Output {
${Qu}  let z0 = input.span.x + layerOffsets[input.ids.z];
  let z1 = input.span.y + layerOffsets[input.ids.w];
  let world = vec3f(
    input.dimensions.x + planar.x,
    input.dimensions.y + planar.y,
    mix(z0, z1, input.unit.z)
  );
  var output: Output;
  output.position = globals.viewProjection * vec4f(world, 1.0);
  output.normal = turnedNormal;
  output.netId = input.ids.x;
  output.objectId = input.ids.y;
  output.visible = 0u;
  if (globals.selectedLayer == 0u || (globals.selectedLayer >= input.ids.z && globals.selectedLayer <= input.ids.w)) {
    output.visible = 1u;
  }
${Me("vs-end")}  return output;
}
@fragment fn fs(input: Output) -> @location(0) vec4f {
${Me("fs-begin")}  if (input.visible == 0u) { discard; }
  let selected = netEmphasized(input.netId) || (globals.activeNet != 0u && input.netId == globals.activeNet);
  var base = draw.color.rgb;
  if (selected) {
    if (draw.flags.z < 0.5) {
      base = vec3f(0.1, 1.0, 0.22) * (0.88 + 0.12 * sin(globals.time * 3.2));
    }
  } else if (globals.hasHighlight > 0.5) {
    base = mix(base, vec3f(0.12, 0.14, 0.17), 0.58);
  }
  if (draw.flags.z > 0.5 && !selected) { discard; }
  let light = normalize(globals.lightDirection.xyz);
  let lit = base * (0.38 + max(dot(normalize(input.normal), light), 0.0) * 0.72);
${Me("fs-return")}  return vec4f(lit, 1.0);
}
`,sx=Ue(Po),Fo=`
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
struct Draw { color: vec4f, material: vec4f, offset: vec4f, flags: vec4f };
@group(0) @binding(0) var<uniform> globals: Globals;
@group(0) @binding(1) var<uniform> draw: Draw;
@group(0) @binding(2) var<storage, read> layerOffsets: array<f32>;
@group(0) @binding(4) var<storage, read> netMask: array<u32>;
${fr}
${Me("decl")}${en}
struct Output {
  @builtin(position) position: vec4f,
  @location(3) @interpolate(flat) netId: u32,
  @location(0) @interpolate(flat) objectId: u32,
${Me("vs-out")}  @location(1) @interpolate(flat) visible: u32,
};
@vertex fn vs(input: Input) -> Output {
${Qu}  let world = vec3f(
    input.dimensions.x + planar.x,
    input.dimensions.y + planar.y,
    mix(input.span.x + layerOffsets[input.ids.z], input.span.y + layerOffsets[input.ids.w], input.unit.z)
  );
  var output: Output;
  output.position = globals.viewProjection * vec4f(world, 1.0);
  output.objectId = input.ids.y;
  output.netId = input.ids.x;
  output.visible = 0u;
  if (globals.selectedLayer == 0u || (globals.selectedLayer >= input.ids.z && globals.selectedLayer <= input.ids.w)) {
    output.visible = 1u;
  }
${Me("vs-end")}  return output;
}
@fragment fn fs(input: Output) -> @location(0) vec2u {
${Me("fs-begin")}  if (input.visible == 0u) { discard; }
  let lit = netEmphasized(input.netId) || (globals.activeNet != 0u && input.netId == globals.activeNet);
  if (draw.flags.z > 0.5 && !lit) { discard; }
${Me("fs-return")}  return vec2u(1u, input.objectId);
}
`,rx=Ue(Fo);function ws(t,e){return e.reduce((s,[r,a])=>{if(s.split(r).length!==2)throw new Error(`Shader variant anchor not found once: ${r.slice(0,60)}`);return s.replace(r,()=>a)},t)}var Lo=[`  padding0: u32,
  padding1: u32,`,`  selectedOccurrence: u32,
  occurrenceBase: u32,`],un=[["  padding2: u32,","  emphasisStride: u32,"],["fn netEmphasized(id: u32) -> bool {",`${td}fn netEmphasized(id: u32) -> bool {`]],Zu="  let lit = netEmphasized(input.netId) || (globals.activeNet != 0u && input.netId == globals.activeNet);",ef=`  let lit = emphasisOf(input.occurrence, input.netId) != 0u
    || (input.occurrence == globals.selectedOccurrence && globals.activeNet != 0u && input.netId == globals.activeNet);`,jo=ws(ln,[Lo,[`  @location(3) world: vec3f,
};`,`  @location(3) world: vec3f,
  @location(4) @interpolate(flat) occurrence: u32,
  // Mask and silkscreen opacity of this occurrence's own stackup separation (SB2-31f).
  @location(5) @interpolate(flat) fade: f32,
};`],[`@vertex fn vs(input: VertexInput) -> VertexOutput {
  var output: VertexOutput;
  output.world = dequant(input.position) + draw.offset.xyz;
  output.position = globals.viewProjection * vec4f(output.world, 1.0);
  output.normal = normalize(input.normal);`,`${yr}
@vertex fn vs(input: VertexInput, @builtin(instance_index) instance: u32) -> VertexOutput {
  // Full-detail draws (components; inner copper behind an opaque board) list only
  // occurrences at full detail (draw.material.w = LIST_FULL); copper and the
  // like list full or board, substrate and mask full, board or body.
  let index = listedOccurrence(u32(draw.material.w + 0.5), instance);
  let occurrence = occurrences[index];
  var output: VertexOutput;
  let lift = vec3f(0.0, 0.0, explodeLift(occurrence, draw.offset.w));
  output.world = (occurrence.model * vec4f(dequant(input.position) + draw.offset.xyz + lift, 1.0)).xyz;
  output.position = globals.viewProjection * vec4f(output.world, 1.0);
  output.normal = normalize((occurrence.normal * vec4f(input.normal, 0.0)).xyz);
  output.occurrence = index + 1u + globals.occurrenceBase;
  output.fade = select(1.0, occurrence.explode.z, occurrence.explode.w > 0.5 && draw.flags.x < 0.5);
  // A layer this copy hides (SB2-31e), or a draw its separation removes (SB2-31f), collapses outside the clip volume.
  if (layerHiddenAt(occurrence, draw.offset.w) || explodeHides(occurrence, draw.flags.x, draw.offset.w)) {
    output.position = vec4f(0.0, 0.0, 2.0, 1.0);
  }`],[`  let selected = netEmphasized(input.netId) || (globals.activeNet != 0u && input.netId == globals.activeNet);
  let selectedComponent = component && globals.selectedFeature != 0u && input.objectId == globals.selectedFeature;`,`  // The inspected selection lights its own copy; host-highlighted nets light every copy.
  let here = input.occurrence == globals.selectedOccurrence;
  let mark = emphasisOf(input.occurrence, input.netId);
  let selected = mark != 0u || (here && globals.activeNet != 0u && input.netId == globals.activeNet);
  let selectedComponent = here && component && globals.selectedFeature != 0u && input.objectId == globals.selectedFeature;`],...un,["      base = vec3f(0.08, 1.0, 0.2) * pulse;","      base = emphasisColor(mark, vec3f(0.08, 1.0, 0.2)) * pulse;"],["  var alpha = draw.flags.y;","  var alpha = draw.flags.y * input.fade;"]]),tf=Ue(jo),Do=ws(dn,[Lo,[`  @location(0) @interpolate(flat) objectId: u32,
};`,`  @location(0) @interpolate(flat) objectId: u32,
  @location(1) @interpolate(flat) occurrence: u32,
};`],[`@vertex fn vs(input: Input) -> Output {
  var output: Output;
  output.position = globals.viewProjection * vec4f(dequant(input.position) + draw.offset.xyz, 1.0);`,`${yr}
@vertex fn vs(input: Input, @builtin(instance_index) instance: u32) -> Output {
  let index = listedOccurrence(u32(draw.material.w + 0.5), instance);
  let occurrence = occurrences[index];
  let lift = vec3f(0.0, 0.0, explodeLift(occurrence, draw.offset.w));
  let world = (occurrence.model * vec4f(dequant(input.position) + draw.offset.xyz + lift, 1.0)).xyz;
  var output: Output;
  output.position = globals.viewProjection * vec4f(world, 1.0);
  output.occurrence = index + 1u + globals.occurrenceBase;
  if (layerHiddenAt(occurrence, draw.offset.w) || explodeHides(occurrence, draw.flags.x, draw.offset.w)) {
    output.position = vec4f(0.0, 0.0, 2.0, 1.0);
  }`],[`${Me("fs-return")}  return vec2u(1u, input.objectId);`,`  let kind = u32(draw.flags.x);
${Me("fs-return")}  return vec2u(input.occurrence, select(input.objectId, 0u, kind == 0u));`],...un,[Zu,ef]]),sf=Ue(Do),ax=`struct Placement { r0: vec4f, r1: vec4f, r2: vec4f, ids: vec4u };
@group(0) @binding(8) var<storage, read> placements: array<Placement>;
fn place(p: Placement, v: vec3f) -> vec3f {
  return vec3f(dot(p.r0.xyz, v) + p.r0.w, dot(p.r1.xyz, v) + p.r1.w, dot(p.r2.xyz, v) + p.r2.w);
}
fn turn(p: Placement, n: vec3f) -> vec3f {
  return vec3f(dot(p.r0.xyz, n), dot(p.r1.xyz, n), dot(p.r2.xyz, n));
}`,Wu="@group(0) @binding(1) var<uniform> draw: Draw;",fn=[Wu,`${Wu}
${ax}`],hn=["  output.objectId = input.objectId;","  output.objectId = select(placement.ids.x, input.objectId, input.objectId != 0u);"],rf=["  let index = listedOccurrence(u32(draw.material.w + 0.5), instance);",`  let placement = placements[draw.placement.x + instance % draw.placement.y];
  let index = listedOccurrence(u32(draw.material.w + 0.5), instance / draw.placement.y);`],af=ws(ln,[fn,[`@vertex fn vs(input: VertexInput) -> VertexOutput {
  var output: VertexOutput;
  output.world = dequant(input.position) + draw.offset.xyz;`,`@vertex fn vs(input: VertexInput, @builtin(instance_index) instance: u32) -> VertexOutput {
  let placement = placements[draw.placement.x + instance];
  var output: VertexOutput;
  output.world = place(placement, dequant(input.position)) + draw.offset.xyz;`],["  output.normal = normalize(input.normal);","  output.normal = normalize(turn(placement, input.normal));"],hn]),nf=ws(jo,[fn,rf,["occurrence.model * vec4f(dequant(input.position) + draw.offset.xyz + lift, 1.0)","occurrence.model * vec4f(place(placement, dequant(input.position)) + draw.offset.xyz + lift, 1.0)"],["(occurrence.normal * vec4f(input.normal, 0.0))","(occurrence.normal * vec4f(turn(placement, input.normal), 0.0))"],hn]),of=ws(dn,[fn,[`@vertex fn vs(input: Input) -> Output {
  var output: Output;
  output.position = globals.viewProjection * vec4f(dequant(input.position) + draw.offset.xyz, 1.0);`,`@vertex fn vs(input: Input, @builtin(instance_index) instance: u32) -> Output {
  let placement = placements[draw.placement.x + instance];
  var output: Output;
  output.position = globals.viewProjection * vec4f(place(placement, dequant(input.position)) + draw.offset.xyz, 1.0);`],hn]),cf=ws(Do,[fn,rf,["occurrence.model * vec4f(dequant(input.position) + draw.offset.xyz + lift, 1.0)","occurrence.model * vec4f(place(placement, dequant(input.position)) + draw.offset.xyz + lift, 1.0)"],hn]),lf=Ue(af),df=Ue(nf),uf=Ue(of),ff=Ue(cf),No=64,nx=6,ix=`${Lu}
${yr}
struct Input {
  @location(0) unit: vec3f,
  @location(1) normal: vec3f,
  @location(2) radiusMix: f32,
};`;function hf(t,e,s=[]){return ws(t,[Lo,[`@group(0) @binding(2) var<storage, read> layerOffsets: array<f32>;
`,""],[en,ix],["@vertex fn vs(input: Input) -> Output {",`struct Record {
  unit: vec3f,
  normal: vec3f,
  radiusMix: f32,
  dimensions: vec4f,
  span: vec2f,
  shape: vec2f,
  ids: vec4u,
};
@vertex fn vs(vertex: Input, @builtin(instance_index) instance: u32) -> Output {
  let count = arrayLength(&barrels);
  let barrel = barrels[instance % count];
  let index = listedOccurrence(LIST_BOARD, instance / count);
  let occurrence = occurrences[index];
  // An occurrence that explodes itself (SB2-31f) scales the renderer's per-layer steps by its own gap.
  let spread = select(1.0, occurrence.explode.x, occurrence.explode.w > 0.5);
  let input = Record(vertex.unit, vertex.normal, vertex.radiusMix, barrel.dimensions, barrel.span, barrel.shape, barrel.ids);`],[e,e.replace("vec4f(world, 1.0)","vec4f((occurrence.model * vec4f(world, 1.0)).xyz, 1.0)")],["  output.objectId = input.ids.y;",`  output.objectId = input.ids.y;
  output.occurrence = index + 1u + globals.occurrenceBase;`],...s])}var pf=hf(Po,`  output.position = globals.viewProjection * vec4f(world, 1.0);
  output.normal = turnedNormal;`,[[`  let z0 = input.span.x + layerOffsets[input.ids.z];
  let z1 = input.span.y + layerOffsets[input.ids.w];`,`  let z0 = input.span.x + layerOffsets[input.ids.z] * spread;
  let z1 = input.span.y + layerOffsets[input.ids.w] * spread;`],[`  output.normal = turnedNormal;
  output.netId`,`  output.normal = (occurrence.normal * vec4f(turnedNormal, 0.0)).xyz;
  output.netId`],[`  @location(3) @interpolate(flat) visible: u32,
};`,`  @location(3) @interpolate(flat) visible: u32,
  @location(4) @interpolate(flat) occurrence: u32,
};`],["  let selected = netEmphasized(input.netId) || (globals.activeNet != 0u && input.netId == globals.activeNet);",`  let mark = emphasisOf(input.occurrence, input.netId);
  let selected = mark != 0u
    || (input.occurrence == globals.selectedOccurrence && globals.activeNet != 0u && input.netId == globals.activeNet);`],...un,["      base = vec3f(0.1, 1.0, 0.22) * (","      base = emphasisColor(mark, vec3f(0.1, 1.0, 0.22)) * ("]]),bf=hf(Fo,`  output.position = globals.viewProjection * vec4f(world, 1.0);
  output.objectId`,[["mix(input.span.x + layerOffsets[input.ids.z], input.span.y + layerOffsets[input.ids.w], input.unit.z)","mix(input.span.x + layerOffsets[input.ids.z] * spread, input.span.y + layerOffsets[input.ids.w] * spread, input.unit.z)"],[`  @location(1) @interpolate(flat) visible: u32,
};`,`  @location(1) @interpolate(flat) visible: u32,
  @location(2) @interpolate(flat) occurrence: u32,
};`],["  return vec2u(1u, input.objectId);","  return vec2u(input.occurrence, input.objectId);"],...un,[Zu,ef]]),gf=Ue(pf),mf=Ue(bf),yf=`
struct Globals {
  viewProjection: mat4x4f,
  activeNet: u32,
  selectedLayer: u32,
  time: f32,
  hasHighlight: f32,
  selectedFeature: u32,
  selectedOccurrence: u32,
  occurrenceBase: u32,
  padding2: u32,
  lightDirection: vec4f,
};
struct Draw { color: vec4f, material: vec4f, offset: vec4f, flags: vec4f };
@group(0) @binding(0) var<uniform> globals: Globals;
@group(0) @binding(1) var<uniform> draw: Draw;
${yr}
${Me("decl")}struct Input {
  @location(0) corner: vec3f,
  @location(1) normal: vec3f,
};
struct Output {
  @builtin(position) position: vec4f,
  @location(0) normal: vec3f,
${Me("vs-out")}  @location(1) @interpolate(flat) occurrence: u32,
};
@vertex fn vs(input: Input, @builtin(instance_index) instance: u32) -> Output {
  let index = listedOccurrence(LIST_BOX, instance);
  let occurrence = occurrences[index];
  let local = draw.offset.xyz + input.corner * draw.material.xyz;
  var output: Output;
  output.position = globals.viewProjection * vec4f((occurrence.model * vec4f(local, 1.0)).xyz, 1.0);
  output.normal = (occurrence.normal * vec4f(input.normal, 0.0)).xyz;
  output.occurrence = index + 1u + globals.occurrenceBase;
${Me("vs-end")}  return output;
}
`,vf=`${yf}
@fragment fn fs(input: Output) -> @location(0) vec4f {
${Me("fs-begin")}  let light = normalize(globals.lightDirection.xyz);
${Me("fs-return")}  return vec4f(draw.color.rgb * (0.45 + max(dot(normalize(input.normal), light), 0.0) * 0.55), 1.0);
}
`,wf=Ue(vf),xf=`${yf}
@fragment fn fs(input: Output) -> @location(0) vec2u {
${Me("fs-begin")}${Me("fs-return")}  return vec2u(input.occurrence, 0u);
}
`,Mf=Ue(xf),Uo=`
struct Occurrence {
  model: mat4x4f,
  normal: mat4x4f,
  hiddenLayers: vec4u,
  explode: vec4f,
};
struct Cull {
  planes: array<vec4f, 6>,
  eye: vec4f,
  boundsMin: vec4f,
  boundsMax: vec4f,
  lod: vec4f,
  info: vec4u,
  extra: vec4u,
};
@group(0) @binding(0) var<uniform> cull: Cull;
@group(0) @binding(1) var<storage, read> occurrences: array<Occurrence>;
@group(0) @binding(2) var<storage, read_write> lods: array<u32>;
@group(0) @binding(3) var<storage, read_write> lists: array<u32>;
@group(0) @binding(4) var<storage, read_write> counters: array<atomic<u32>, 4>;
@group(0) @binding(5) var<storage, read_write> args: array<u32>;
@group(0) @binding(6) var<storage, read> classes: array<u32>;

fn chooseLod(previous: u32, pixels: f32) -> u32 {
  var limits = array<f32, 3>(cull.lod.y, bitcast<f32>(cull.extra.y), cull.lod.z);
  let keep = cull.lod.w;
  var lod = 3u;
  if (pixels >= limits[2]) { lod = 2u; }
  if (pixels >= limits[1]) { lod = 1u; }
  if (pixels >= limits[0]) { lod = 0u; }
  for (var level = 0u; level < lod; level += 1u) {
    if (previous <= level && pixels >= limits[level] * keep) { return level; }
  }
  return lod;
}

@compute @workgroup_size(64) fn classify(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x;
  if (i >= cull.info.x) { return; }
  let model = occurrences[i].model;
  var lo = vec3f(3.0e38);
  var hi = vec3f(-3.0e38);
  for (var corner = 0u; corner < 8u; corner += 1u) {
    let local = vec3f(
      select(cull.boundsMin.x, cull.boundsMax.x, (corner & 1u) != 0u),
      select(cull.boundsMin.y, cull.boundsMax.y, (corner & 2u) != 0u),
      select(cull.boundsMin.z, cull.boundsMax.z, (corner & 4u) != 0u));
    let point = (model * vec4f(local, 1.0)).xyz;
    lo = min(lo, point);
    hi = max(hi, point);
  }
  var inside = true;
  for (var k = 0u; k < 6u; k += 1u) {
    let plane = cull.planes[k];
    let far = select(lo, hi, plane.xyz >= vec3f(0.0));
    if (dot(plane.xyz, far) + plane.w < 0.0) { inside = false; }
  }
  var lod = 3u;
  if (inside) {
    let center = (lo + hi) * 0.5;
    let radius = length(hi - lo) * 0.5;
    // Perspective: pixels per unit at unit distance over the distance; orthographic: per unit.
    let distance = select(1.0, max(length(center - cull.eye.xyz), 1.0e-6), cull.eye.w > 0.5);
    lod = chooseLod(lods[i], radius * cull.lod.x / distance);
    if (cull.info.z != 0u) { lod = cull.info.z - 1u; }
    if (i + 1u == cull.info.y) { lod = 0u; }
  }
  lods[i] = lod;
  if (lod == 0u) { lists[atomicAdd(&counters[0], 1u) * 4u] = i; }
  if (lod <= 1u) { lists[atomicAdd(&counters[1], 1u) * 4u + 1u] = i; }
  if (lod <= 2u) { lists[atomicAdd(&counters[2], 1u) * 4u + 2u] = i; }
  if (lod == 3u) { lists[atomicAdd(&counters[3], 1u) * 4u + 3u] = i; }
}

@compute @workgroup_size(64) fn writeArgs(@builtin(global_invocation_id) id: vec3u) {
  let slot = id.x;
  if (slot >= cull.info.w) { return; }
  let full = atomicLoad(&counters[0]);
  let board = atomicLoad(&counters[1]);
  let body = atomicLoad(&counters[2]);
  let box = atomicLoad(&counters[3]);
  let kind = classes[slot];
  var count = 0u;
  if (kind == 0u) { count = board; }
  else if (kind == 1u) { count = full; }
  else if (kind == 2u) { count = board * cull.extra.x; }
  else if (kind == 3u) { count = box; }
  else if (kind == 5u) { count = body; }
  else if ((kind & 7u) == 6u) { count = full * (kind >> 3u); }
  args[slot * 5u + 1u] = count;
}
`,Xu=[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:"float32x3"},{shaderLocation:1,offset:12,format:"float32x3"}]}],uI=Object.freeze({main:tf,pick:sf,barrel:gf,barrelPick:mf,box:wf,boxPick:Mf,cull:Uo,component:lf,componentInstanced:df,componentPick:uf,componentPickInstanced:ff}),kf=Object.freeze({main:{output:"color",single:ln,instanced:jo,world:["output.world","output.world"]},pick:{output:"pick",single:dn,instanced:Do,world:["(dequant(input.position) + draw.offset.xyz)","world"]},barrel:{output:"color",single:Po,instanced:pf,world:["world","(occurrence.model * vec4f(world, 1.0)).xyz"]},barrelPick:{output:"pick",single:Fo,instanced:bf,world:["world","(occurrence.model * vec4f(world, 1.0)).xyz"]},component:{output:"color",single:af,instanced:nf,world:["output.world","output.world"]},componentPick:{output:"pick",single:of,instanced:cf,world:["(place(placement, dequant(input.position)) + draw.offset.xyz)","world"]},box:{output:"color",single:null,instanced:vf,world:[null,"(occurrence.model * vec4f(local, 1.0)).xyz"]},boxPick:{output:"pick",single:null,instanced:xf,world:[null,"(occurrence.model * vec4f(local, 1.0)).xyz"]}}),fI=Object.freeze(Object.keys(kf));function nn(t,e,s=[]){let r=kf[t],a=r?.[e?"instanced":"single"];if(!a)throw new Error(`No ${e?"instanced":"one-board"} ${t} shader`);return Nu(a,s,{family:t,instanced:e,output:r.output,world:r.world[e?1:0]})}var hI=Object.freeze({main:ex,pick:tx,barrel:sx,barrelPick:rx,mainInstanced:tf,pickInstanced:sf,barrelInstanced:gf,barrelPickInstanced:mf,component:lf,componentInstanced:df,componentPick:uf,componentPickInstanced:ff,box:wf,boxPick:Mf,cull:Uo}),ox=new Float32Array(256),cs=class t{static async create(e,{sampleCount:s=4}={}){if(!navigator.gpu)throw new Error("WebGPU is unavailable in this browser");let r=await navigator.gpu.requestAdapter({powerPreference:"high-performance"});if(!r)throw new Error("No WebGPU adapter is available");let a=r.features.has("depth32float-stencil8"),n=await r.requestDevice(a?{requiredFeatures:["depth32float-stencil8"]}:void 0);return new t(e,n,{stencil:a,sampleCount:s})}constructor(e,s,{shareFrom:r=null,stencil:a=!1,sampleCount:n=1}={}){if(this.canvas=e,this.device=s,this.shareFrom=r,this.stencil=r?r.stencil:!!a,this.sampleCount=r?r.sampleCount:n===4?4:1,this.activeSampleCount=this.sampleCount,this.disposed=!1,this._interactivePrewarmed=!1,this.depthFormat=this.stencil?"depth32float-stencil8":"depth32float",this.version=0,this.barrelColor=[.55,.35,.16,.78],this.alwaysInstanced=!!r,this.occurrenceBase=0,r?(this.context=r.context,this.format=r.format):(s.addEventListener("uncapturederror",i=>{console.error(`Uncaptured WebGPU error: ${i.error?.message||i.error}`)}),s.lost.then(i=>{i.reason!=="destroyed"&&console.error(`WebGPU device lost: ${i.reason}`,i.message)}),this.context=e.getContext("webgpu"),this.format=navigator.gpu.getPreferredCanvasFormat(),this.context.configure({device:s,format:this.format,alphaMode:"opaque"})),this.entries=[],this.barrels=null,this.drawSlotCapacity=Yw,this.drawSlotBuffer=this.createDrawSlotBuffer(this.drawSlotCapacity),this.drawStaging=new Float32Array(this.drawSlotCapacity*Ps),this.drawStagingU32=new Uint32Array(this.drawStaging.buffer),this.freeDrawSlots=[],this.nextDrawSlot=0,this.lastLayerOffsets=new Float32Array(256),this.layerOffsetsUploaded=!1,this.layerOffsetsVersion=0,this.drawStateCache=null,this.globalBuffer=s.createBuffer({size:_o,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.analyticGlobalBuffer=r?s.createBuffer({label:"analytic-globals",size:_o,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}):null,this.layerOffsetBuffer=s.createBuffer({size:1024,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.occurrenceMatrices=[[...nt]],this.occurrenceKeys=["0"],this.occurrenceHiddenLayers=[[]],this.occurrenceExplode=[null],this.identityOnly=!0,this.occurrenceCapacity=1,this.occurrenceBuffer=this.createOccurrenceBuffer(this.occurrenceCapacity),this.device.queue.writeBuffer(this.occurrenceBuffer,0,Wa(this.occurrenceMatrices)),this.barrelRecordBuffer=s.createBuffer({label:"barrel-records",size:So,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.placementBuffer=s.createBuffer({label:"component-placements",size:No,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.componentPipelineSets=new Map,this.instancedPipelines=null,this.shaderFeatures=[],this.shaderFeatureKey="",this.featurePipelineSets=new Map,this.pipelineSetKinds=new WeakMap,this.listBuffer=this.createListBuffer(this.occurrenceCapacity),this.slotCapacity=0,this.slotArgs=new Uint32Array(0),this.slotClasses=new Uint32Array(0),this.freeSlots=[],this.nextSlot=2,this.argsBuffer=null,this.classesBuffer=null,this.growSlots(256),this.setSlot(0,0,4),this.setSlot(1,0,4),this.cull=null,this.box=null,this.boardBounds=null,this.selectedOccurrence=-1,this.lodOverride=null,this.lodThresholds={...os},this.innerCopperAtFull=!0,this.innerCopperMode="all",this.cullCounts={full:0,board:0,body:0,box:0,culled:0},this.frameStats={triangles:0,draws:0},this.boxColor=[.24,.36,.28,1],r)for(let i of["bindGroupLayout","pipelineLayout","vertexBuffers","pipeline","pickPipeline","barrelPipeline","barrelPickPipeline","singlePipelines"])this[i]=r[i];else this.createSinglePipelines();this.depth=null,this.depthView=null,this.colorTarget=null,this.colorTargetView=null,this.pickDepth=null,this.pickDepthView=null,this.pickTexture=null,this.pickTextureView=null,this.insetColor=null,this.pickSerial=Promise.resolve(),this.bundleCache=new Map,this.globalScratch=new ArrayBuffer(_o),this.globalScratchF32=new Float32Array(this.globalScratch),this.globalScratchView=new DataView(this.globalScratch),this.barrelDrawScratch=new Float32Array(yt/4),this.nextEntryId=1,this.hiddenFeatureIds=new Set,this.showPlaceholders=!0,this.hiddenBoardLayers=new Set,this.featureMaskCapacity=Qa,this.featureMaskBuffer=this.createFeatureMaskBuffer(this.featureMaskCapacity),this.uploadFeatureMask(),this.emphasizedNetIds=new Set,this.occurrenceEmphasis=null,this.emphasisStride=0,this.dimCopper=!1,this.netMaskCapacity=ur,this.netMaskBuffer=this.createNetMaskBuffer(this.netMaskCapacity),this.uploadNetMask(),r&&this.setOccurrences([])}createSinglePipelines(){let e=this.device;this.bindGroupLayout=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:4,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:5,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:6,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:7,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:8,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}]});let s=e.createPipelineLayout({bindGroupLayouts:[this.bindGroupLayout]});this.pipelineLayout=s;let r=this.vertexBuffers=[{arrayStride:Bo,attributes:[{shaderLocation:0,offset:0,format:"unorm16x4"},{shaderLocation:1,offset:8,format:"snorm8x4"},{shaderLocation:2,offset:12,format:"uint32"},{shaderLocation:3,offset:16,format:"uint32"}]}];this.singlePipelines=this.makePipelineSet(!1,[]),this.pipeline=this.singlePipelines.main,this.pickPipeline=this.singlePipelines.pick,this.barrelPipeline=this.singlePipelines.barrel,this.barrelPickPipeline=this.singlePipelines.barrelPick}makeMainPipelines(e,s){let r=this.pipelineLayout,a=this.vertexBuffers,n=(c,l)=>this.makePipeline(r,e,this.format,a,`${c}${s}`,l),i=n("main",{stencil:Ro,blend:!1}),o=n("main-blend");return{main:i,mark:this.stencil?n("main-mark",{stencil:Jw,blend:!1}):i,blend:o,translucent:n("main-translucent",{depthWrite:!1,cullMode:"back"}),mask:this.stencil?n("mask",{stencil:Qw}):o,maskCovered:this.stencil?n("mask-covered",{stencil:Zw,constants:{COVERED:1}}):null}}createOccurrenceBuffer(e){return this.device.createBuffer({label:"occurrences",size:e*160,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}createListBuffer(e){return this.device.createBuffer({label:"visible-occurrences",size:e*4*Uint32Array.BYTES_PER_ELEMENT,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}growSlots(e){let s=new Uint32Array(e*5);s.set(this.slotArgs);let r=new Uint32Array(e).fill(4);r.set(this.slotClasses),this.slotArgs=s,this.slotClasses=r,this.slotCapacity=e,this.argsBuffer?.destroy?.(),this.classesBuffer?.destroy?.(),this.argsBuffer=this.device.createBuffer({label:"indirect-args",size:s.byteLength,usage:GPUBufferUsage.INDIRECT|GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.classesBuffer=this.device.createBuffer({label:"draw-classes",size:r.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.device.queue.writeBuffer(this.argsBuffer,0,s),this.device.queue.writeBuffer(this.classesBuffer,0,r),this.cull&&(this.cull.bindGroup=this.makeCullBindGroup()),this.bundleCache?.clear()}setSlot(e,s,r){this.slotArgs.fill(0,e*5,e*5+5),this.slotArgs[e*5]=s,this.slotClasses[e]=r,this.device.queue.writeBuffer(this.argsBuffer,e*20,this.slotArgs,e*5,5),this.device.queue.writeBuffer(this.classesBuffer,e*4,this.slotClasses,e,1)}allocSlot(e,s){let r=this.freeSlots.length?this.freeSlots.pop():this.nextSlot++;return r>=this.slotCapacity&&this.growSlots(this.slotCapacity*2),this.setSlot(r,e,s),r}get occurrenceCount(){return this.occurrenceMatrices.length}setOccurrences(e){let{matrices:s,keys:r,hiddenLayers:a,explode:n}=Iu(e??[nt]);this.occurrenceMatrices=s,this.occurrenceKeys=r,this.occurrenceHiddenLayers=a,this.occurrenceExplode=n,this.identityOnly=!this.alwaysInstanced&&s.length===1&&bo(s[0]),this.identityOnly||this.ensureInstancedPipelines(),s.length>this.occurrenceCapacity&&(this.occurrenceBuffer?.destroy?.(),this.listBuffer?.destroy?.(),this.occurrenceCapacity=Math.max(s.length,this.occurrenceCapacity*2),this.occurrenceBuffer=this.createOccurrenceBuffer(this.occurrenceCapacity),this.listBuffer=this.createListBuffer(this.occurrenceCapacity),this.cull&&(this.cull.lods.destroy(),this.cull.lods=this.createLodBuffer(this.occurrenceCapacity)),this.rebindAll()),s.length&&this.device.queue.writeBuffer(this.occurrenceBuffer,0,Wa(s,a,n)),this.cull&&this.device.queue.writeBuffer(this.cull.lods,0,new Uint32Array(this.occurrenceCapacity).fill(go)),this.selectedOccurrence>=s.length&&(this.selectedOccurrence=-1),this.bundleCache.clear(),this.invalidate()}setOccurrenceHiddenLayers(e){this.occurrenceHiddenLayers=this.occurrenceMatrices.map((s,r)=>[...e?.[r]||[]].map(Number)),this.writeOccurrenceRecords()}setOccurrenceExplode(e){this.occurrenceExplode=this.occurrenceMatrices.map((s,r)=>e?.[r]?[...e[r]].map(Number):null),this.writeOccurrenceRecords()}writeOccurrenceRecords(){this.occurrenceMatrices.length&&this.device.queue.writeBuffer(this.occurrenceBuffer,0,Wa(this.occurrenceMatrices,this.occurrenceHiddenLayers,this.occurrenceExplode)),this.invalidate()}setInnerCopperMode(e){this.setInnerCopperAtFull(!1),this.innerCopperMode!==e&&(this.innerCopperMode=e,this.invalidate())}setInnerCopperAtFull(e){if(this.innerCopperAtFull!==e){this.innerCopperAtFull=e;for(let s of this.entries)s.innerCopper&&(s.drawClass=$u(s,e),this.setSlot(s.slot,s.indexCount,s.drawClass));this.invalidate()}}setBoardBounds(e){this.boardBounds=e?[...e]:null,this.invalidate()}setLodThresholds(e){this.lodThresholds=Ya({...this.lodThresholds,...e}),this.invalidate()}setAnalytic(e){this.analytic&&this.analytic!==e&&this.analytic.destroy(),this.analytic=e||null,this.bundleCache.clear(),this.invalidate()}analyticView(e){if(!this.alwaysInstanced||this.occurrenceMatrices.length!==1)return e;let s=this.occurrenceMatrices[0];return bo(s)?e:Ft(e,s)}setLodOverride(e){this.lodOverride=e==null?null:Number(e),this.invalidate()}createLodBuffer(e){return this.device.createBuffer({label:"occurrence-lods",size:e*Uint32Array.BYTES_PER_ELEMENT,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}createCull(){let e=this.device,s=this.shareFrom?.cull,r=i=>({visibility:GPUShaderStage.COMPUTE,buffer:{type:i}}),a=s?.layout||e.createBindGroupLayout({label:"cull",entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:"uniform"}},{binding:1,...r("read-only-storage")},{binding:2,...r("storage")},{binding:3,...r("storage")},{binding:4,...r("storage")},{binding:5,...r("storage")},{binding:6,...r("read-only-storage")}]}),n=s&&{layout:a,classify:s.classify,writeArgs:s.writeArgs};if(!n){let i=this.createShaderModule(Uo,"cull"),o=e.createPipelineLayout({bindGroupLayouts:[a]});n={layout:a,classify:e.createComputePipeline({layout:o,compute:{module:i,entryPoint:"classify"}}),writeArgs:e.createComputePipeline({layout:o,compute:{module:i,entryPoint:"writeArgs"}})}}this.cull={...n,uniform:e.createBuffer({label:"cull-params",size:192,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),lods:this.createLodBuffer(this.occurrenceCapacity),counters:e.createBuffer({label:"cull-counters",size:16,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST}),readback:e.createBuffer({label:"cull-readback",size:16,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),scratch:new ArrayBuffer(192),reading:!1,readAt:0,bindGroup:null},e.queue.writeBuffer(this.cull.lods,0,new Uint32Array(this.occurrenceCapacity).fill(go)),this.cull.bindGroup=this.makeCullBindGroup()}makeCullBindGroup(){return this.device.createBindGroup({layout:this.cull.layout,entries:[{binding:0,resource:{buffer:this.cull.uniform}},{binding:1,resource:{buffer:this.occurrenceBuffer}},{binding:2,resource:{buffer:this.cull.lods}},{binding:3,resource:{buffer:this.listBuffer}},{binding:4,resource:{buffer:this.cull.counters}},{binding:5,resource:{buffer:this.argsBuffer}},{binding:6,resource:{buffer:this.classesBuffer}}]})}createBox(){let e=[[[1,0,0],[[1,0,0],[1,1,0],[1,1,1],[1,0,1]]],[[-1,0,0],[[0,0,0],[0,0,1],[0,1,1],[0,1,0]]],[[0,1,0],[[0,1,0],[0,1,1],[1,1,1],[1,1,0]]],[[0,-1,0],[[0,0,0],[1,0,0],[1,0,1],[0,0,1]]],[[0,0,1],[[0,0,1],[1,0,1],[1,1,1],[0,1,1]]],[[0,0,-1],[[0,0,0],[0,1,0],[1,1,0],[1,0,0]]]],s=[],r=[];e.forEach(([l,d],f)=>{for(let m of d)s.push(...m,...l);let b=f*4;r.push(b,b+1,b+2,b,b+2,b+3)});let a=new Float32Array(s),n=new Uint16Array(r),i=this.device.createBuffer({label:"box-vertices",size:a.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),o=this.device.createBuffer({label:"box-indices",size:n.byteLength,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST});this.device.queue.writeBuffer(i,0,a),this.device.queue.writeBuffer(o,0,n);let c=this.device.createBuffer({size:yt,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});this.box={vertexBuffer:i,indexBuffer:o,indexCount:n.length,drawBuffer:c,bindGroup:this.makeBindGroup(c),scratch:new Float32Array(yt/4)},this.setSlot(1,n.length,3)}writeBoxDraw(){let e=this.box.scratch,[s,r,a,n,i,o]=this.boardBounds;e.fill(0),e.set(this.boxColor,0),e.set([n-s,i-r,o-a,0],4),e.set([s,r,a,0],8),this.device.queue.writeBuffer(this.box.drawBuffer,0,e)}encodeCull(e,s){let r=this.cull,a=new Float32Array(r.scratch),n=new Uint32Array(r.scratch);a.fill(0),Ja(s.matrix).forEach((u,g)=>a.set(u,g*4));let i=s.lod;i&&a.set([...i.eye,i.orthographic?0:1],24);let o=this.boardBounds||[-1e6,-1e6,-1e6,1e6,1e6,1e6];a.set([o[0],o[1],o[2],0,o[3],o[4],o[5],0],28);let{fullPx:c,boardPx:l,boxPx:d,keep:f}=this.lodThresholds;a.set([i?.pixelScale||0,c,d,f],36);let b=this.lodOverride!=null?this.lodOverride+1:!i||!this.boardBounds?$a+1:0;n.set([this.occurrenceMatrices.length,this.selectedOccurrence+1,b,this.nextSlot],40),n[44]=this.barrels?.instanceCount||0,a[45]=l,this.device.queue.writeBuffer(r.uniform,0,r.scratch),e.clearBuffer(r.counters);let m=e.beginComputePass({label:"cull"});m.setBindGroup(0,r.bindGroup),m.setPipeline(r.classify),m.dispatchWorkgroups(Math.ceil(this.occurrenceMatrices.length/64)),m.setPipeline(r.writeArgs),m.dispatchWorkgroups(Math.ceil(this.nextSlot/64)),m.end();let h=performance.now();return!r.reading&&h-r.readAt>250?(e.copyBufferToBuffer(r.counters,0,r.readback,0,16),r.readAt=h,!0):!1}readCullCounts(){let e=this.cull;e.reading=!0;let s=this.occurrenceMatrices.length;e.readback.mapAsync(GPUMapMode.READ).then(()=>{let[r,a,n,i]=new Uint32Array(e.readback.getMappedRange().slice(0));e.readback.unmap(),this.cullCounts={full:r,board:a-r,body:n-a,box:i,culled:Math.max(0,s-n-i)}}).catch(()=>{}).finally(()=>{e.reading=!1})}countFor(e){if(this.identityOnly)return e===2?this.barrels?.instanceCount||0:e===3?0:1;let{full:s,board:r,body:a,box:n}=this.cullCounts;return e===5?s+r+a:e===0?s+r:e===1?s:e===2?(s+r)*(this.barrels?.instanceCount||0):n}gpuMemoryBytes(){let e=0;for(let s of this.entries)e+=(s.vertexAllocation?.size||0)+(s.indexAllocation?.size||0);this.shareFrom||(e+=this.arenaSlackBytes());for(let s of[this.barrels?.vertexBuffer,this.barrels?.indexBuffer,this.barrels?.instanceBuffer,this.barrelRecordBuffer,this.occurrenceBuffer,this.listBuffer,this.argsBuffer,this.classesBuffer,this.featureMaskBuffer,this.netMaskBuffer,this.cull?.lods])e+=s?.size||0;return e+=this.analytic?.gpuMemoryBytes()||0,e+=this.meshOverlay?.gpuMemoryBytes()||0,e+=this.canvas.width*this.canvas.height*12,e+=this.highlightPass?.gpuMemoryBytes()||0,e}gpuMemoryBreakdown(){let e={},s=0,r=0;for(let l of this.entries){let d=l.vertexAllocation?.size||0,f=l.indexAllocation?.size||0;s+=d,r+=f;let b=l.kind==="copper"?`copper:${l.layerId??"?"}`:l.boardRole?`${l.kind}:${l.boardRole}`:l.kind||"other";e[b]=(e[b]||0)+d+f}let a=[this.barrels?.vertexBuffer,this.barrels?.indexBuffer,this.barrels?.instanceBuffer,this.barrelRecordBuffer].reduce((l,d)=>l+(d?.size||0),0),n=[this.occurrenceBuffer,this.listBuffer,this.argsBuffer,this.classesBuffer,this.featureMaskBuffer,this.netMaskBuffer,this.cull?.lods].reduce((l,d)=>l+(d?.size||0),0),i=this.shareFrom?null:this.arenaStats(),o=this.analytic?.gpuMemoryBytes()||0,c=this.meshOverlay?.gpuMemoryBytes()||0;return{vertex:s,index:r,geometry:e,barrels:a,occurrences:n,analytic:o,mesh:c,targets:this.canvas.width*this.canvas.height*12,entries:this.entries.length,arena:i}}ensureInstancedPipelines(){if(!this.instancedPipelines){if(this.shareFrom){this.shareFrom.ensureInstancedPipelines(),this.instancedPipelines=this.shareFrom.instancedPipelines,this.createBox(),this.createCull();return}this.instancedPipelines=this.makePipelineSet(!0,[]),this.createBox(),this.createCull()}}makePipelineSet(e,s,r=this.sampleCount){let a=this.activeSampleCount;this.activeSampleCount=r;try{let n=this.pipelineLayout,i=yo(s),o=b=>nn(b,e,s),c=i?`+${i}`:"",l=r!==this.sampleCount?`-s${r}`:"",d=`${e?"-instanced":""}${c}${l}`,f={...this.makeMainPipelines(o("main"),d),pick:this.makePipeline(n,o("pick"),vs,this.vertexBuffers,`pick${d}`),barrel:this.makeBarrelPipeline(n,o("barrel"),this.format,`barrel${d}`,!e),barrelPick:this.makeBarrelPipeline(n,o("barrelPick"),vs,`barrel-pick${d}`,!e)};return e&&(f.box=this.makePipeline(n,o("box"),this.format,Xu,`box${c}${l}`),f.boxPick=this.makePipeline(n,o("boxPick"),vs,Xu,`box-pick${c}${l}`)),this.pipelineSetKinds.set(f,{instanced:e,features:wr(s),key:i,sampleCount:r}),f}finally{this.activeSampleCount=a}}setShaderFeatures(e=[]){let s=wr(e),r=yo(s);r!==this.shaderFeatureKey&&(this.shaderFeatures=s,this.shaderFeatureKey=r,this.bundleCache.clear(),this.invalidate())}pipelinesFor(e,s=this.activeSampleCount||this.sampleCount){let r=this.shareFrom||this;if(e&&this.ensureInstancedPipelines(),s===r.sampleCount){if(!this.shaderFeatureKey)return e?r.instancedPipelines:r.singlePipelines;let i=`${e?"instanced":"single"}|${this.shaderFeatureKey}`,o=r.featurePipelineSets.get(i);return o||(o=r.makePipelineSet(e,this.shaderFeatures,s),r.featurePipelineSets.set(i,o)),o}let a=`${e?"instanced":"single"}|${this.shaderFeatureKey}|s${s}`,n=r.featurePipelineSets.get(a);return n||(n=r.makePipelineSet(e,this.shaderFeatures,s),r.featurePipelineSets.set(a,n)),n}drawSet(e=this.activeSampleCount||this.sampleCount){return this.identityOnly?{pipelines:this.pipelinesFor(!1,e),indirect:!1,barrelInstances:this.barrels?.instanceCount||0}:{pipelines:this.pipelinesFor(!0,e),indirect:!0,barrelInstances:0}}drawEntry(e,s,r){e.setBindGroup(0,s.bindGroup);let a=s.vertexAllocation,n=s.indexAllocation;e.setVertexBuffer(0,a.buffer,a.offset,a.size),e.setIndexBuffer(n.buffer,s.indexFormat,n.offset,n.size),r?e.drawIndexedIndirect(this.argsBuffer,s.slot*20):e.drawIndexed(s.indexCount,s.placementCount||1)}drawBarrels(e,s,r,a){e.setPipeline(s),e.setBindGroup(0,this.barrels.bindGroup),e.setVertexBuffer(0,this.barrels.vertexBuffer),e.setVertexBuffer(1,this.barrels.instanceBuffer),e.setIndexBuffer(this.barrels.indexBuffer,"uint16"),r?e.drawIndexedIndirect(this.argsBuffer,0):e.drawIndexed(this.barrels.indexCount,a)}drawBox(e,s){!this.box||!this.boardBounds||(this.writeBoxDraw(),e.setPipeline(s),e.setBindGroup(0,this.box.bindGroup),e.setVertexBuffer(0,this.box.vertexBuffer),e.setIndexBuffer(this.box.indexBuffer,"uint16"),e.drawIndexedIndirect(this.argsBuffer,20))}createNetMaskBuffer(e){return this.device.createBuffer({label:"net-emphasis-mask",size:e*Uint32Array.BYTES_PER_ELEMENT,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}uploadNetMask(){let e;if(this.occurrenceEmphasis&&!this.identityOnly){let r=sd(this.occurrenceEmphasis);this.emphasisStride=r.stride,e=r.data}else this.emphasisStride=0,e=Jl(this.emphasizedNetIds,this.netMaskCapacity,Zl,this.netColorSlots);if(e.length>this.netMaskCapacity){this.netMaskBuffer?.destroy?.();let r=this.netMaskCapacity;for(;r<e.length;)r*=2;this.netMaskCapacity=r,this.netMaskBuffer=this.createNetMaskBuffer(r),this.rebindAll()}let s=new Uint32Array(this.netMaskCapacity);s.set(e),this.device.queue.writeBuffer(this.netMaskBuffer,0,s)}setOccurrenceEmphasis(e,{dimCopper:s=!1}={}){let r=Array.isArray(e)&&e.some(a=>a&&a.size);this.occurrenceEmphasis=r?e.map(a=>a&&a.size?new Map(a):null):null,this.dimCopper=!!s,this.uploadNetMask(),this.invalidate()}get netHighlightActive(){return!!(this.emphasizedNetIds.size||this.occurrenceEmphasis||this.dimCopper)}setEmphasizedNetIds(e){this.emphasizedNetIds=hr(e),this.netColorSlots=Ql(this.netColorSlots||new Map,this.emphasizedNetIds),this.occurrenceEmphasis=null;let s=Yl(this.emphasizedNetIds,this.netMaskCapacity);s!==this.netMaskCapacity&&(this.netMaskBuffer?.destroy?.(),this.netMaskCapacity=s,this.netMaskBuffer=this.createNetMaskBuffer(s),this.rebindAll()),this.uploadNetMask(),this.invalidate()}rebindAll(){for(let e of this.entries)e.bindGroup=this.makeBindGroup(this.drawSlotBuffer,e.drawSlot*yt);this.barrels&&(this.barrels.bindGroup=this.makeBindGroup(this.barrels.drawBuffer)),this.box&&(this.box.bindGroup=this.makeBindGroup(this.box.drawBuffer)),this.cull&&(this.cull.bindGroup=this.makeCullBindGroup()),this.bundleCache.clear()}createFeatureMaskBuffer(e){return this.device.createBuffer({label:"feature-visibility-mask",size:e*Uint32Array.BYTES_PER_ELEMENT,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}createDrawSlotBuffer(e){return this.device.createBuffer({label:"draw-uniforms",size:e*yt,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})}allocateDrawSlot(){if(this.freeDrawSlots.length)return this.freeDrawSlots.pop();if(this.nextDrawSlot>=this.drawSlotCapacity){let e=this.drawSlotCapacity*2,s=new Float32Array(e*Ps);s.set(this.drawStaging),this.drawSlotBuffer.destroy?.(),this.drawSlotCapacity=e,this.drawSlotBuffer=this.createDrawSlotBuffer(e),this.drawStaging=s,this.drawStagingU32=new Uint32Array(s.buffer),this.rebindAll()}return this.nextDrawSlot++}flushDraws(e){if(!e.length)return;let s=1/0,r=-1;for(let a of e)s=Math.min(s,a.drawSlot),r=Math.max(r,a.drawSlot);this.device.queue.writeBuffer(this.drawSlotBuffer,s*yt,this.drawStaging,s*Ps,(r-s+1)*Ps)}invalidate(){this.version+=1,this.drawStateCache=null}setBarrelColor(e){this.barrelColor=[...e],this.invalidate()}makeBindGroup(e,s=0){return this.device.createBindGroup({layout:this.bindGroupLayout,entries:[{binding:0,resource:{buffer:this.globalBuffer}},{binding:1,resource:{buffer:e,offset:s,size:yt}},{binding:2,resource:{buffer:this.layerOffsetBuffer}},{binding:3,resource:{buffer:this.featureMaskBuffer}},{binding:4,resource:{buffer:this.netMaskBuffer}},{binding:5,resource:{buffer:this.occurrenceBuffer}},{binding:6,resource:{buffer:this.barrelRecordBuffer}},{binding:7,resource:{buffer:this.listBuffer}},{binding:8,resource:{buffer:this.placementBuffer}}]})}uploadFeatureMask(){let e=Ou(this.hiddenFeatureIds,this.featureMaskCapacity);this.device.queue.writeBuffer(this.featureMaskBuffer,0,e)}setHiddenFeatureIds(e){this.hiddenFeatureIds=Za(e);let s=Bu(this.hiddenFeatureIds,this.featureMaskCapacity);s!==this.featureMaskCapacity&&(this.featureMaskBuffer?.destroy?.(),this.featureMaskCapacity=s,this.featureMaskBuffer=this.createFeatureMaskBuffer(s),this.rebindAll()),this.uploadFeatureMask(),this.bundleCache.clear(),this.invalidate()}depthStencilState(e=null,s=!0){let r={format:this.depthFormat,depthWriteEnabled:s,depthCompare:"greater"};return this.stencil&&e&&(r.stencilFront=e,r.stencilBack=e),r}makePipeline(e,s,r,a,n,i={}){let o=this.createShaderModule(s,n);return this.device.createRenderPipeline({layout:e,vertex:{module:o,entryPoint:"vs",buffers:a},fragment:{module:o,entryPoint:"fs",...i.constants?{constants:i.constants}:{},targets:[{format:r,blend:r===vs||i.blend===!1?void 0:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"triangle-list",cullMode:i.cullMode??"none"},depthStencil:this.depthStencilState(i.stencil,i.depthWrite??!0),multisample:{count:this.samplesFor(r)}})}makeBarrelPipeline(e,s,r,a,n=!0){let i=this.createShaderModule(s,a);return this.device.createRenderPipeline({layout:e,vertex:{module:i,entryPoint:"vs",buffers:[{arrayStride:28,attributes:[{shaderLocation:0,offset:0,format:"float32x3"},{shaderLocation:1,offset:12,format:"float32x3"},{shaderLocation:2,offset:24,format:"float32"}]},...n?[Fu]:[]]},fragment:{module:i,entryPoint:"fs",targets:[{format:r,blend:void 0}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:this.depthStencilState(),multisample:{count:this.samplesFor(r)}})}samplesFor(e){return e===vs?1:this.activeSampleCount||this.sampleCount}createShaderModule(e,s){let r=this.device.createShaderModule({label:`pcb-${s}`,code:e});return typeof r.getCompilationInfo=="function"&&r.getCompilationInfo().then(a=>{let n=[...a.messages||[]];if(n.length){console.groupCollapsed(`WebGPU shader compilation info: pcb-${s}`);for(let i of n)console[i.type==="error"?"error":"warn"](`${i.type} ${i.lineNum}:${i.linePos} ${i.message}`);console.groupEnd()}}),r}resize(){let e=Math.min(devicePixelRatio||1,2),s=Math.max(1,Math.floor(this.canvas.clientWidth*e)),r=Math.max(1,Math.floor(this.canvas.clientHeight*e));if(this.canvas.width===s&&this.canvas.height===r)return;this.canvas.width=s,this.canvas.height=r,this.depth?.destroy(),this.colorTarget?.destroy(),this.pickDepth?.destroy(),this.pickTexture?.destroy();let a=this.sampleCount;this.depth=this.device.createTexture({label:"depth",size:[s,r],format:this.depthFormat,sampleCount:a,usage:GPUTextureUsage.RENDER_ATTACHMENT}),this.depthView=this.depth.createView(),this.colorTarget=a>1?this.device.createTexture({label:"color-msaa",size:[s,r],format:this.format,sampleCount:a,usage:GPUTextureUsage.RENDER_ATTACHMENT}):null,this.colorTargetView=this.colorTarget?this.colorTarget.createView():null,this.pickDepth=a>1?this.device.createTexture({label:"pick-depth",size:[s,r],format:this.depthFormat,usage:GPUTextureUsage.RENDER_ATTACHMENT}):this.depth,this.pickDepthView=a>1?this.pickDepth.createView():this.depthView,this.pickTexture=this.device.createTexture({size:[s,r],format:vs,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC}),this.pickTextureView=this.pickTexture.createView()}addPrimitive(e,s){let r=e.position.length/3,a=new ArrayBuffer(r*Bo),n=new Uint32Array(a),i=new Uint16Array(a),o=new Int8Array(a),c=lx(e.position);for(let y=0;y<r;y+=1){let v=y*5,w=y*3;dx(i,v*2,e.position,w,c),ux(o,(v+2)*4,e.normal,w),n[v+3]=e.netId[y]||0,n[v+4]=e.objectFeatureId[y]||0}let l=this.arenas(),d=l.vertex.alloc(a.byteLength);l.vertex.write(d,a);let{indices:f,format:b}=fx(e.indices,r),m=l.index.alloc(f.byteLength);l.index.write(m,f);let h=this.allocateDrawSlot(),u=this.makeBindGroup(this.drawSlotBuffer,h*yt),g=$u(s,this.innerCopperAtFull),p={...s,drawClass:g,slot:this.allocSlot(e.indices.length,s.placements?nx|s.placements<<3:g),placementCount:s.placements||0,placementBase:0,bounds:e.bounds||s.bounds||null,id:this.nextEntryId++,vertexAllocation:d,indexAllocation:m,quantMin:c.min,quantSize:c.size,indexFormat:b,indexCount:e.indices.length,drawSlot:h,bindGroup:u};return this.entries.push(p),this.bundleCache.clear(),this.invalidate(),p}arenas(){let e=this.shareFrom||this;return e.geometryArenas??={vertex:new vr(e.device,GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST,"geometry-vertices"),index:new vr(e.device,GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST,"geometry-indices")},e.geometryArenas}arenaSlackBytes(){let e=this.geometryArenas;return e?e.vertex.reservedBytes()-e.vertex.usedBytes+e.index.reservedBytes()-e.index.usedBytes:0}arenaStats(){let e=this.geometryArenas;if(!e)return{chunks:0,reserved:0,used:0};let s=r=>r.chunks.reduce((a,n)=>a+n.free.filter(i=>i.offset+i.size<n.size).reduce((i,o)=>i+o.size,0),0);return{chunks:e.vertex.chunks.length+e.index.chunks.length,reserved:e.vertex.reservedBytes()+e.index.reservedBytes(),used:e.vertex.usedBytes+e.index.usedBytes,holes:s(e.vertex)+s(e.index)}}ghostPipeline(e,s){let r=this.componentPipelines(e),a=s?"ghost":"bakedGhost";if(!r[a]){let n=this.shareFrom||this,{instanced:i,features:o,key:c,sampleCount:l=n.sampleCount}=n.pipelineSetKinds.get(e),d=n.activeSampleCount;n.activeSampleCount=l;try{r[a]=n.makePipeline(n.pipelineLayout,nn(s?"component":"main",i,o),n.format,n.vertexBuffers,`${s?"component":"baked"}-ghost${i?"-instanced":""}${c?`+${c}`:""}${l!==n.sampleCount?`-s${l}`:""}`,{stencil:Ro,depthWrite:!1})}finally{n.activeSampleCount=d}}return r[a]}componentPipelines(e){let s=this.shareFrom||this,r=s.componentPipelineSets.get(e);if(!r){let{instanced:a,features:n,key:i,sampleCount:o=s.sampleCount}=s.pipelineSetKinds.get(e),c=s.pipelineLayout,l=s.vertexBuffers,d=nn("component",a,n),f=nn("componentPick",a,n),b=`${a?"-instanced":""}${i?`+${i}`:""}${o!==s.sampleCount?`-s${o}`:""}`,m=s.activeSampleCount;s.activeSampleCount=o;try{r={main:s.makePipeline(c,d,s.format,l,`component${b}`,{stencil:Ro,blend:!1}),blend:s.makePipeline(c,d,s.format,l,`component-blend${b}`),pick:s.makePipeline(c,f,vs,l,`component-pick${b}`)}}finally{s.activeSampleCount=m}s.componentPipelineSets.set(e,r)}return r}addInstancedPrimitives(e){let s=e.map(({primitive:r,placements:a,metadata:n})=>{let i=this.addPrimitive(r,{...n,placements:a.length});return i.placementRecords=a,i});return this.writePlacements(),s}writePlacements(){let e=this.entries.filter(o=>o.placementRecords),s=e.reduce((o,c)=>o+c.placementRecords.length,0),r=new ArrayBuffer(Math.max(1,s)*No),a=new Float32Array(r),n=new Uint32Array(r),i=0;for(let o of e){o.placementBase=i;for(let c of o.placementRecords){let l=i*(No/4);a.set(c.rows,l),n[l+12]=c.featureId||0,i+=1}}this.placementBuffer.size<r.byteLength&&(this.placementBuffer.destroy?.(),this.placementBuffer=this.device.createBuffer({label:"component-placements",size:r.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.rebindAll()),this.device.queue.writeBuffer(this.placementBuffer,0,r),this.invalidate()}removeEntries(e){if(!e?.length)return;let s=new Set(e.map(r=>r.id));for(let r of e){let a=this.arenas();r.vertexAllocation&&a.vertex.free(r.vertexAllocation),r.indexAllocation&&a.index.free(r.indexAllocation),this.freeDrawSlots.push(r.drawSlot),r.slot!=null&&(this.setSlot(r.slot,0,4),this.freeSlots.push(r.slot))}this.entries=this.entries.filter(r=>!s.has(r.id)),e.some(r=>r.placementRecords)&&this.writePlacements(),this.bundleCache.clear(),this.invalidate()}prewarmInteractive(){let e=this.shareFrom||this;if(e._interactivePrewarmed||e.sampleCount<=1||e.disposed)return;e._interactivePrewarmed=!0;let s=()=>{if(!e.disposed)try{e.pipelinesFor(!1,1)}catch{}};typeof requestIdleCallback=="function"?requestIdleCallback(s,{timeout:250}):setTimeout(s,16)}dispose(){this.disposed=!0,this.highlightPass?.dispose(),this.highlightPass=null,this.meshOverlay?.destroy(),this.meshOverlay=null,this.removeEntries(this.entries),this.shareFrom||(this.geometryArenas?.vertex.destroy(),this.geometryArenas?.index.destroy(),this.geometryArenas=null),this.barrels&&(this.barrels.vertexBuffer?.destroy?.(),this.barrels.indexBuffer?.destroy?.(),this.barrels.instanceBuffer?.destroy?.(),this.barrels.drawBuffer?.destroy?.(),this.barrels=null),this.depth?.destroy(),this.colorTarget?.destroy(),this.pickDepth!==this.depth&&this.pickDepth?.destroy(),this.insetColor?.texture.destroy(),this.pickTexture?.destroy(),this.featureMaskBuffer?.destroy?.(),this.occurrenceBuffer?.destroy?.(),this.barrelRecordBuffer?.destroy?.(),this.listBuffer?.destroy?.(),this.argsBuffer?.destroy?.(),this.classesBuffer?.destroy?.();for(let e of[this.box?.vertexBuffer,this.box?.indexBuffer,this.box?.drawBuffer,this.cull?.uniform,this.cull?.lods,this.cull?.counters,this.cull?.readback])e?.destroy?.();this.box=null,this.cull=null,this.drawSlotBuffer?.destroy?.(),this.depth=null,this.depthView=null,this.colorTarget=null,this.colorTargetView=null,this.pickDepth=null,this.pickDepthView=null,this.insetColor=null,this.pickTexture=null,this.pickTextureView=null,this.featureMaskBuffer=null,this.drawStateCache=null,this.bundleCache.clear()}setBarrels(e){if(!e?.length)return;let s=Ju,r=[],a=[],n=(u,g,p)=>{let y=r.length/7;for(let v=0;v<s;v+=1){let w=Math.PI*2*(v+.5)/s,x=Math.cos(w),E=Math.sin(w),[A,T,R]=p(x,E);r.push(x,E,g,A,T,R,u)}return y},i=(u,g)=>{for(let p=0;p<s;p+=1){let y=(p+1)%s;a.push(u+p,u+y,g+y,u+p,g+y,g+p)}};for(let u of[0,1]){let g=u?(p,y)=>[-p,-y,0]:(p,y)=>[p,y,0];i(n(u,0,g),n(u,1,g))}for(let[u,g]of[[0,1],[1,-1]]){let p=()=>[0,0,g];i(n(0,u,p),n(2,u,p))}let o=new Float32Array(r),c=new Uint16Array(a),l=Du(e),d=this.device.createBuffer({size:o.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),f=this.device.createBuffer({size:c.byteLength,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST}),b=this.device.createBuffer({size:l.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});this.device.queue.writeBuffer(d,0,o),this.device.queue.writeBuffer(f,0,c),this.device.queue.writeBuffer(b,0,l);let m=Uu(e);this.barrelRecordBuffer?.destroy?.(),this.barrelRecordBuffer=this.device.createBuffer({label:"barrel-records",size:m.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.device.queue.writeBuffer(this.barrelRecordBuffer,0,m);let h=this.device.createBuffer({size:yt,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});this.barrels={records:e,vertexBuffer:d,indexBuffer:f,instanceBuffer:b,indexCount:c.length,instanceCount:e.length,drawBuffer:h,bindGroup:null},this.setSlot(0,c.length,2),this.rebindAll(),this.invalidate()}uploadLayerOffsetsIfChanged(e){if(!e)return;let s=!this.layerOffsetsUploaded,r=Math.min(256,e.length);if(!s){for(let a=0;a<r;a+=1)if(e[a]!==this.lastLayerOffsets[a]){s=!0;break}}if(s){this.lastLayerOffsets.fill(0);for(let a=0;a<r;a+=1)this.lastLayerOffsets[a]=e[a];this.layerOffsetsUploaded=!0,this.layerOffsetsVersion+=1,this.device.queue.writeBuffer(this.layerOffsetBuffer,0,e)}}render(e){let{panels:s,layerOffsets:r}=e;this.resize(),this.uploadLayerOffsetsIfChanged(r);let a=this.context.getCurrentTexture().createView(),n=0,i=0,o=!!(e.highlight&&s.length===1&&!e.compareMode&&this.identityOnly),c=o&&!e.xray?e:{...e,selectionOutline:!1},l=!!(e.interactive&&this.sampleCount>1&&!e.compareMode&&s.length===1&&!this.meshOverlay?.shown&&!this.relief?.ready&&!this.analytic?.arrows&&(this.pickDepthView||this.pickDepth)),d=this.activeSampleCount;this.activeSampleCount=l?1:this.sampleCount;try{s.forEach((f,b)=>{let m=this.device.createCommandEncoder(),h=!this.identityOnly&&this.encodeCull(m,f),u=m.beginRenderPass({colorAttachments:[this.colorAttachment(a,b===0,b===s.length-1)],depthStencilAttachment:this.depthAttachment()}),g=cn(f.viewport,this.canvas.width,this.canvas.height);u.setViewport(g.x,g.y,g.width,g.height,0,1),u.setScissorRect(g.x,g.y,g.width,g.height),this.analytic&&(this.analytic.viewport=g);let p=this.encodeDraws(u,f,c);n+=p.triangles,i+=p.draws,u.end(),this.device.queue.submit([m.finish()]),h&&this.readCullCounts()})}finally{this.activeSampleCount=d}this.frameStats={triangles:Math.round(n),draws:i},o?this.renderHighlight(e):this.highlightPass?.targets&&this.highlightPass.destroyTargets()}renderHighlight(e){let[s]=e.panels,{width:r,height:a}=this.canvas;this.highlightPass||=new an(this);let n=this.highlightPass.ensure(r,a),i=cn(s.viewport,r,a),o=this.canvas.clientWidth?r/this.canvas.clientWidth:1,c=Math.ceil(bx*o),l=this.highlightBox(e),d=l===void 0?i:l&&yx(l,s.matrix,i,c);if(!d){this.frameStats.highlightDraws=0,this.frameStats.highlightPixels=0;return}let f=this.device.createCommandEncoder({label:"highlight"}),b={view:n.depthView,depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard"};this.stencil&&Object.assign(b,{stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"});let m=f.beginRenderPass({colorAttachments:[{view:n.idsView,clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:b});m.setViewport(i.x,i.y,i.width,i.height,0,1),m.setScissorRect(d.x,d.y,d.width,d.height),this.analytic&&(this.analytic.viewport=i);let h=this.encodeHighlightIds(m,s,e);m.end(),this.frameStats.highlightDraws=h+1,this.frameStats.highlightPixels=d.width*d.height;let u=e.xray?0:e.selectedFeatureId||0;this.highlightPass.write({width:r,height:a,ping:e.pingAge??99,scale:o,feature:u});let g=f.beginRenderPass({colorAttachments:[{view:this.context.getCurrentTexture().createView(),loadOp:"load",storeOp:"store"}]});g.setScissorRect(d.x,d.y,d.width,d.height),g.setPipeline(this.highlightPass.pipeline),g.setBindGroup(0,this.highlightPass.bindGroup(this.analytic?.netsBuffer,this.netMaskBuffer)),g.draw(3),g.end(),this.device.queue.submit([f.finish()])}litNets(e){let s=new Set(this.emphasizedNetIds);return e&&s.add(Number(e)),s}selectedEntries(e,s=null){return e?this.entries.filter(r=>r.kind==="component"&&(r.placementRecords?r.placementRecords.some(a=>a.featureId===e):!s||!r.bounds||gx(r.bounds,s))):[]}highlightBox(e){if(e.xray)return this.analytic?this.analytic.litExtent(this.litNets(e.activeNetId),e.layerOffsets):void 0;if(e.selectedBox)return e.selectedBox;let s=null;for(let r of this.selectedEntries(e.selectedFeatureId,null)){if(!r.placementRecords||!r.bounds)return;for(let a of r.placementRecords){if(a.featureId!==e.selectedFeatureId)continue;let n=mx(a.rows,r.bounds);s=s?[0,1,2].map(i=>Math.min(s[i],n[i])).concat([3,4,5].map(i=>Math.max(s[i],n[i]))):n}}return s}encodeHighlightIds(e,s,r){if(this.writeGlobals(s.matrix,r.activeNetId,s.layerId,r.time,r.selectedFeatureId),r.xray){if(!this.analytic)return 0;let o=s.layerId?new Set([s.layerId]):r.visibleLayers;return this.analytic.encodeInto(e,r.layerOffsets,o,!0,{matrix:this.analyticView(s.matrix),panelLayer:s.layerId,isolateNet:!0,showBoard:!1,onlySlices:this.analytic.litFacingSlices(this.litNets(r.activeNetId),o)})}let{pipelines:a,indirect:n}=this.drawSet(),i=this.selectedEntries(r.selectedFeatureId,r.selectedBox).filter(o=>this.visible(o,s.layerId,r.visibleLayers,r.showBoard,r.showComponents,r.componentOpacity,!1,r.visibleTileIds));for(let o of i)this.writeDraw(o,r.activeNetId,r.componentOpacity,r.boardOpacity,r.isolateNet,!1,null);this.flushDraws(i),this.drawStateCache=null;for(let o of i)e.setPipeline(o.placementCount?this.componentPipelines(a).pick:a.pick),this.drawEntry(e,o,n);return i.length}analyticFlatLayers(e){if(!this.analytic||!e.compareMode)return[];let s=[];for(let r of e.visibleLayers||[]){let a=this.analytic.layerZ(Number(r));a!==null&&s.push({layerId:Number(r),offset:e.compareOffsets?.get(r)||e.compareOffsets?.get(Number(r))||[0,0,0],z:a})}return s}encodeFlatLayers(e,s,r,a,n){let i=new Map(r.map(l=>[l.layerId,l])),o={matrix:s,flat:i,isolateNet:a,showBoard:!1},c=this.innerCopperMode;this.innerCopperMode="all";try{return this.analytic.encodeInto(e,ox,new Set(i.keys()),n,o)}finally{this.innerCopperMode=c}}renderInto(e,s,r){if(!this.identityOnly)throw new Error("renderInto: one-board renderer only");let a=this.device.createCommandEncoder({label:"inset"}),n={view:e.depthView,depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard"};this.stencil&&Object.assign(n,{stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"});let i=a.beginRenderPass({colorAttachments:[this.colorAttachment(e.colorView,!0,!0,this.insetColorView(e.width,e.height))],depthStencilAttachment:n}),o=cn(s.viewport,e.width,e.height);i.setViewport(o.x,o.y,o.width,o.height,0,1),i.setScissorRect(o.x,o.y,o.width,o.height),this.analytic&&(this.analytic.viewport=o);let c=this.encodeDraws(i,s,r);return i.end(),this.device.queue.submit([a.finish()]),c}encodeDraws(e,s,{activeNetId:r,selectedFeatureId:a,time:n,visibleLayers:i,showBoard:o,showComponents:c,showPaste:l=!0,componentOpacity:d,boardOpacity:f,isolateNet:b,compareMode:m=!1,compareOffsets:h=new Map,layerAlphas:u=null,visibleTileIds:g=null,layerOffsets:p=null,xray:y=!1,xrayParts:v=null,selectionOutline:w=!1,interactive:x=!1}){let E=0,A=0,T=null;if(this.stencil&&e.setStencilReference(1),this.writeGlobals(s.matrix,r,s.layerId,n,w?0:a),this.relief?.ready&&!m)return{triangles:this.relief.vertexCount/3,draws:this.relief.encode(e,s.matrix)};let{pipelines:R,indirect:I,barrelInstances:N}=this.drawSet(),C=!l||!!(r||this.netHighlightActive),_=!!(y&&this.analytic&&!m),P=m||!!h?.size||!!u?.size,O=this.drawStateCache,F=($,V)=>{if(!V)return $===null;if(!$||$.length!==V.size)return!1;for(let oe=0;oe<$.length;oe+=1)if(!V.has($[oe]))return!1;return!0},G=!P&&O!==null&&O.version===this.version&&O.panelLayer===s.layerId&&O.showBoard===o&&O.showComponents===c&&O.hidePaste===C&&O.ghosting===_&&O.componentOpacity===d&&O.boardOpacity===f&&O.isolateNet===b&&F(O.visibleLayers,i)&&O.visibleTileIds===g&&O.xrayParts===v&&O.layerOffsetsVersion===this.layerOffsetsVersion&&O.indirect===I&&O.shaderFeatureKey===this.shaderFeatureKey&&O.sampleCount===(this.activeSampleCount||this.sampleCount),W,X,J,se,ee=null;if(G)({visibleEntries:W,ghostEntries:X,opaqueEntries:J,blendedEntries:se,opaqueBundle:ee}=O);else{W=this.entries.filter(V=>this.visible(V,s.layerId,i,o,c,d,m,g)&&!(C&&V.boardRole==="paste")&&!(V.side&&this.hiddenBoardLayers?.has(`${V.boardRole}:${V.side}`))),X=_?W.filter(V=>V.kind==="component"&&(!v||!V.placementRecords||V.placementRecords.some(oe=>v.has(oe.featureId)))):[];let $=V=>V.kind==="component"&&d<.999||V.kind==="board"&&V.boardRole!=="paste"&&f<.999||u!=null&&(u.get(V.layerId)??1)<.999;J=W.filter(V=>!on(V)&&!$(V)&&!(_&&V.kind==="component")).sort((V,oe)=>+!!V.stencilMark-+!!oe.stencilMark),se=W.filter(V=>(on(V)||$(V))&&!(_&&V.kind==="component")).sort((V,oe)=>on(V)-on(oe));for(let V of W)this.writeDraw(V,r,d,f,b,m,h.get(V.layerId),u?.get(V.layerId)??1);this.flushDraws(W),J.length>4&&typeof this.device.createRenderBundleEncoder=="function"&&(ee=this.renderBundle(J,s.layerId)),P?this.drawStateCache=null:this.drawStateCache={version:this.version,panelLayer:s.layerId,showBoard:o,showComponents:c,hidePaste:C,ghosting:_,componentOpacity:d,boardOpacity:f,isolateNet:b,visibleLayers:i?[...i]:null,visibleTileIds:g,xrayParts:v,layerOffsetsVersion:this.layerOffsetsVersion,indirect:I,shaderFeatureKey:this.shaderFeatureKey,sampleCount:this.activeSampleCount||this.sampleCount,visibleEntries:W,ghostEntries:X,opaqueEntries:J,blendedEntries:se,opaqueBundle:ee}}ee?e.executeBundles([ee]):this.drawEntries(e,J,R,I);for(let $ of W)E+=$.indexCount/3*this.countFor($.drawClass)*($.placementCount||1);if(A+=W.length,this.analytic&&!m&&(T={matrix:this.analyticView(s.matrix),showBoard:o,boardOpacity:f,hidePaste:C,isolateNet:b,panelLayer:s.layerId,assemblyOpacity:l?1:d,hiddenBoardLayers:this.hiddenBoardLayers,xray:y,litNets:y?this.litNets(r):null,interactive:!!x},A+=this.analytic.encodeInto(e,p,s.layerId?new Set([s.layerId]):i,!1,T),A+=this.analytic.encodeBarrels(e,p,T.matrix),A+=this.analytic.encodeArrows(e)),this.analytic&&m){let $=this.analyticFlatLayers({compareMode:m,visibleLayers:i,compareOffsets:h});$.length&&(A+=this.encodeFlatLayers(e,s.matrix,$,b,!1))}if(!m&&this.barrels&&!this.analytic?.hasBarrels()&&(s.layerId===0||i.has(s.layerId))&&(this.writeBarrelDraw(b),this.drawBarrels(e,R.barrel,I,N),E+=this.barrels.indexCount/3*this.countFor(2),A+=1),I&&!m&&(this.drawBox(e,R.box),E+=12*this.countFor(3),A+=1),T&&(A+=this.analytic.encodeGhostBarrels(e),A+=this.analytic.encodeBlended(e,p,s.layerId?new Set([s.layerId]):i,T)),this.drawBlended(e,se,R,I),X.length)for(let $ of X)e.setPipeline(this.ghostPipeline(R,!!$.placementCount)),this.drawEntry(e,$,I);if(y&&T&&(A+=this.analytic.encodeNetOnTop(e,p,s.layerId?new Set([s.layerId]):i,T)),this.meshOverlay?.shown&&!m){let $=this.meshOverlay.encode(e,this.analyticView(s.matrix),p,s.layerId?new Set([s.layerId]):i);E+=$.triangles,A+=$.draws}return{triangles:E,draws:A}}colorAttachment(e,s=!0,r=!0,a=this.colorTargetView||this.colorTarget?.createView()){let n={view:e,clearValue:{r:.91,g:.93,b:.94,a:1},loadOp:s?"clear":"load",storeOp:"store"};return(this.activeSampleCount||this.sampleCount)===1?n:{...n,view:a,resolveTarget:e,storeOp:r?"discard":"store"}}insetColorView(e,s){if(this.sampleCount!==1){if(this.insetColor?.width!==e||this.insetColor?.height!==s){this.insetColor?.texture.destroy();let r=this.device.createTexture({label:"inset-msaa",size:[e,s],format:this.format,sampleCount:this.sampleCount,usage:GPUTextureUsage.RENDER_ATTACHMENT});this.insetColor={texture:r,view:r.createView(),width:e,height:s}}return this.insetColor.view}}depthAttachment(e=!1){let a={view:e||(this.activeSampleCount||this.sampleCount)===1?this.pickDepthView||this.pickDepth?.createView()||this.depthView||this.depth.createView():this.depthView||this.depth.createView(),depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard"};return this.stencil&&Object.assign(a,{stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"}),a}drawEntries(e,s,r,a){let n=null;for(let i of s){let o=i.placementCount?this.componentPipelines(r).main:i.stencilMark?r.mark:r.main;o!==n&&(e.setPipeline(o),n=o),this.drawEntry(e,i,a)}}drawBlended(e,s,r,a){for(let n of s)if(n.boardRole==="soldermask"&&n.kind==="board")e.setPipeline(r.mask),this.drawEntry(e,n,a),r.maskCovered&&(e.setPipeline(r.maskCovered),this.drawEntry(e,n,a));else{let i=n.translucent?r.translucent??r.blend:r.blend;e.setPipeline(n.placementCount?this.componentPipelines(r).blend:i),this.drawEntry(e,n,a)}}setPlaceholdersVisible(e){this.showPlaceholders=!!e,this.invalidate()}setHiddenBoardLayers(e){this.hiddenBoardLayers=new Set(e||[]),this.invalidate()}visible(e,s,r,a,n,i,o=!1,c=null){return e.placeholder&&!this.showPlaceholders?!1:o?e.kind==="copper"&&r.has(e.layerId):e.kind==="copper"&&this.analytic?.coversLayer(e.layerId)||e.kind==="board"&&this.analytic?.coversRole(e.boardRole)||e.kind==="board"&&e.boardRole==="pad"||e.kind==="copper"&&c&&!c.has(e.tileId)||e.innerCopper&&this.innerCopperMode==="none"?!1:e.boardRole==="paste"?s===0&&r.has(e.layerId):e.kind==="board"?s===0&&a:e.kind==="component"?s===0&&n&&i>.001:s?e.layerId===s:r.has(e.layerId)}writeGlobals(e,s,r,a,n=0){let i=this.globalScratch,o=this.globalScratchF32;o.fill(0),o.set(e,0);let c=this.globalScratchView;if(c.setUint32(64,s||0,!0),c.setUint32(68,r||0,!0),c.setFloat32(72,a,!0),c.setFloat32(76,s||this.netHighlightActive?1:0,!0),c.setUint32(80,n||0,!0),c.setUint32(84,this.selectedOccurrence>=0?this.selectedOccurrence+1+this.occurrenceBase:0,!0),c.setUint32(88,this.occurrenceBase,!0),c.setUint32(92,this.emphasisStride,!0),o.set(Co,24),this.device.queue.writeBuffer(this.globalBuffer,0,i),this.analyticGlobalBuffer&&this.analytic){let l=this.occurrenceMatrices.length===1?this.occurrenceMatrices[0]:null;o.set(this.analyticView(e),0),o.set(l?$w(l):Co,24),this.device.queue.writeBuffer(this.analyticGlobalBuffer,0,i)}}writeDraw(e,s,r,a=1,n=!1,i=!1,o=null,c=1){let l=e.drawSlot*Ps,d=this.drawStaging;d.fill(0,l,l+Ps);let f=e.color||e.material.baseColor;d[l]=f[0],d[l+1]=f[1],d[l+2]=f[2],d[l+3]=f.length>3?f[3]:1,d[l+4]=e.material.metallic||0,d[l+5]=e.material.roughness??.72,d[l+6]=e.opacityScale!=null?r:0,d[l+7]=cx[e.drawClass]??1;let b=px(e);d[l+8]=o?.[0]||0,d[l+9]=o?.[1]||0,d[l+10]=(i?-(e.baseZ||0):e.layerOffset||0)+b,d[l+11]=e.kind==="copper"||e.boardRole==="paste"?Number(e.layerId||0)+1:0;let m=Number.isFinite(f?.[3])?f[3]:1,h=e.kind==="component"?r*(e.opacityScale??1):e.kind==="board"&&e.boardRole!=="paste"?a*hx(e,m):c,u=e.kind==="copper"?1:e.kind==="component"?2:0,g=n?1:e.innerCopper&&this.innerCopperMode==="lit"?2:0;if(d[l+12]=u,d[l+13]=h,d[l+14]=g,d[l+15]=i?1:0,e.placementCount){let v=this.drawStagingU32;v[l+16]=e.placementBase,v[l+17]=e.placementCount}let p=e.quantMin,y=e.quantSize;d[l+20]=p[0],d[l+21]=p[1],d[l+22]=p[2],d[l+24]=y[0],d[l+25]=y[1],d[l+26]=y[2]}writeBarrelDraw(e=!1){let s=this.barrelDrawScratch;s.fill(0),s.set(this.barrelColor,0),s.set([.75,.32,0,0],4),s.set([1,1,e?1:0,0],12),this.device.queue.writeBuffer(this.barrels.drawBuffer,0,s)}renderBundle(e,s){let r=this.activeSampleCount||this.sampleCount,{pipelines:a,indirect:n}=this.drawSet(r),{vertex:i,index:o}=this.arenas(),c=`${s}:${n?"indirect":"single"}:${this.shaderFeatureKey}:s${r}:${i.generation}.${o.generation}:${e.map(b=>b.id).join(",")}`,l=this.bundleCache.get(c);if(l)return l;let d=this.device.createRenderBundleEncoder({colorFormats:[this.format],depthStencilFormat:this.depthFormat,sampleCount:r});this.drawEntries(d,e,a,n);let f=d.finish();return this.bundleCache.set(c,f),this.bundleCache.size>32&&this.bundleCache.delete(this.bundleCache.keys().next().value),f}pick(e,s,r,a){let n=this.pickSerial.then(()=>this.performPick(e,s,r,a));return this.pickSerial=n.catch(()=>0),n}async performPick(e,s,r,a){this.resize();let n=Math.max(0,Math.min(this.canvas.width-1,Math.floor(s))),i=Math.max(0,Math.min(this.canvas.height-1,Math.floor(r)));this.uploadLayerOffsetsIfChanged(a.layerOffsets);let o=this.device.createCommandEncoder(),c=o.beginRenderPass({colorAttachments:[{view:this.pickTextureView||this.pickTexture.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:this.depthAttachment(!0)}),l=cn(e.viewport,this.canvas.width,this.canvas.height);return c.setViewport(l.x,l.y,l.width,l.height,0,1),c.setScissorRect(n,i,1,1),this.analytic&&(this.analytic.viewport=l),this.encodePick(c,e,a),c.end(),this.readPick(o,n,i)}encodePick(e,s,r){if(this.relief?.ready&&!r.compareMode)return;this.writeGlobals(s.matrix,r.activeNetId,s.layerId,performance.now()/1e3,r.selectedFeatureId);let{pipelines:a,indirect:n,barrelInstances:i}=this.drawSet();e.setPipeline(a.pick);let o=[];for(let c of this.entries)this.visible(c,s.layerId,r.visibleLayers,r.showBoard,r.showComponents,r.componentOpacity,r.compareMode,r.visibleTileIds)&&(c.kind==="board"&&(this.identityOnly||c.boardRole!=="substrate")||(this.writeDraw(c,r.activeNetId,r.componentOpacity,r.boardOpacity,r.isolateNet,r.compareMode,r.compareOffsets?.get(c.layerId)),o.push(c)));this.flushDraws(o),this.drawStateCache=null;for(let c of o)e.setPipeline(c.placementCount?this.componentPipelines(a).pick:a.pick),this.drawEntry(e,c,n);if(!r.compareMode&&this.barrels&&!this.analytic?.hasBarrels()&&(this.writeBarrelDraw(r.isolateNet),this.drawBarrels(e,a.barrelPick,n,i)),n&&!r.compareMode&&this.drawBox(e,a.boxPick),this.analytic&&!r.compareMode){let c=s.layerId?new Set([s.layerId]):r.visibleLayers;this.analytic.encodeInto(e,r.layerOffsets,c,!0,{matrix:this.analyticView(s.matrix),panelLayer:s.layerId,isolateNet:r.isolateNet,showBoard:r.showBoard}),this.analytic.encodeBarrels(e,r.layerOffsets,this.analyticView(s.matrix),!0)}if(this.analytic&&r.compareMode){let c=this.analyticFlatLayers(r);c.length&&this.encodeFlatLayers(e,s.matrix,c,r.isolateNet,!0)}}async readPickPixel(e,s,r){let a=this.device.createBuffer({label:"pick-readback",size:256,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});e.copyTextureToBuffer({texture:this.pickTexture,origin:{x:s,y:r}},{buffer:a,bytesPerRow:256},{width:1,height:1}),this.device.queue.submit([e.finish()]);try{await a.mapAsync(GPUMapMode.READ);let n=new DataView(a.getMappedRange());return[n.getUint32(0,!0),n.getUint32(4,!0)]}finally{a.mapState==="mapped"&&a.unmap(),a.destroy()}}async readPick(e,s,r,a=this){let[n,i]=await this.readPickPixel(e,s,r);if(a.analytic&&n&2147483648&&i)return{kind:"analytic",occurrenceIndex:-1,featureId:0,operationIndex:i-1,occurrenceKey:null};let o=Tu(n,i);return{...o,occurrenceKey:o.occurrenceIndex>=0?a.occurrenceKeys[o.occurrenceIndex]??null:null}}},cx=Object.freeze({0:1,1:0,5:2});function lx(t){let e=[1/0,1/0,1/0],s=[-1/0,-1/0,-1/0];for(let r=0;r<t.length;r+=3)for(let a=0;a<3;a+=1){let n=t[r+a];n<e[a]&&(e[a]=n),n>s[a]&&(s[a]=n)}return Number.isFinite(e[0])?{min:e,size:e.map((r,a)=>s[a]>r?s[a]-r:1)}:{min:[0,0,0],size:[1,1,1]}}function dx(t,e,s,r,a){for(let n=0;n<3;n+=1){let i=(s[r+n]-a.min[n])/a.size[n];t[e+n]=Math.max(0,Math.min(65535,Math.round(i*65535)))}t[e+3]=0}function ux(t,e,s,r){for(let a=0;a<3;a+=1){let n=Number(s[r+a])||0;t[e+a]=Math.max(-127,Math.min(127,Math.round(n*127)))}t[e+3]=0}function fx(t,e){if(e<=65536){let s=new Uint16Array(t.length+(t.length&1));return s.set(t),{indices:s,format:"uint16"}}return{indices:t instanceof Uint32Array?t:new Uint32Array(t),format:"uint32"}}function Sf(t,e){return t*Bo+(t<=65536?(e+(e&1))*2:e*4)}function $u(t,e){return t.kind==="component"||t.innerCopper&&e?1:t.kind==="board"&&(t.boardRole==="substrate"||t.boardRole==="soldermask")?5:0}function on(t){return t.translucent?3:t.kind!=="board"?0:t.boardRole==="soldermask"?1:t.boardRole==="silkscreen"?2:0}function hx(t,e){return t.kind!=="board"||t.boardRole==="substrate"?1:t.boardRole==="soldermask"?Math.min(e,.72):t.boardRole==="silkscreen"?Math.min(e,.92):e}function px(t){if(t.kind!=="board"||t.boardRole!=="soldermask"&&t.boardRole!=="silkscreen")return 0;let e=t.bounds,r=(e?(e[2]+e[5])*.5:0)<0?-1:1,a=t.boardRole==="silkscreen"?35e-6:18e-6;return r*a}function cn(t,e,s){let r=Math.max(0,Math.min(e-1,Math.floor(t.x))),a=Math.max(0,Math.min(s-1,Math.floor(t.y)));return{x:r,y:a,width:Math.max(1,Math.min(e-r,Math.floor(t.width))),height:Math.max(1,Math.min(s-a,Math.floor(t.height)))}}var bx=28;function gx(t,e){return t[0]<=e[3]&&e[0]<=t[3]&&t[1]<=e[4]&&e[1]<=t[4]&&t[2]<=e[5]&&e[2]<=t[5]}function mx(t,e){let s=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let r of[e[0],e[3]])for(let a of[e[1],e[4]])for(let n of[e[2],e[5]])for(let i=0;i<3;i+=1){let o=t[i*4]*r+t[i*4+1]*a+t[i*4+2]*n+t[i*4+3];s[i]=Math.min(s[i],o),s[i+3]=Math.max(s[i+3],o)}return s}function yx(t,e,s,r=0){let[a,n,i,o]=[1/0,1/0,-1/0,-1/0];for(let b of[t[0],t[3]])for(let m of[t[1],t[4]])for(let h of[t[2],t[5]]){let u=e[3]*b+e[7]*m+e[11]*h+e[15];if(!(u>1e-9))return s;let g=s.x+((e[0]*b+e[4]*m+e[8]*h+e[12])/u+1)*.5*s.width,p=s.y+(1-(e[1]*b+e[5]*m+e[9]*h+e[13])/u)*.5*s.height;a=Math.min(a,g),i=Math.max(i,g),n=Math.min(n,p),o=Math.max(o,p)}let c=Math.max(s.x,Math.floor(a-r)),l=Math.max(s.y,Math.floor(n-r)),d=Math.min(s.x+s.width,Math.ceil(i+r)),f=Math.min(s.y+s.height,Math.ceil(o+r));return d<=c||f<=l?null:{x:c,y:l,width:d-c,height:f-l}}function Tf(t,e,s,r){let{right:a,up:n,back:i}=t.basis(),o=Math.tan(t.fov/2),c=ke(t.focus,ue(i,t.distance)),l=rt(ke(ke(ue(i,-1),ue(a,e*o*r)),ue(n,s*o)));return{origin:c,direction:l}}function If(t,e,s){let r=pn(Array.from(t,Number));if(!r)return null;let a=l=>{let d=[0,1,2,3].map(f=>r[f]*e+r[4+f]*s+r[8+f]*l+r[12+f]);return d.slice(0,3).map(f=>f/d[3])},n=a(1),o=a(0).map((l,d)=>l-n[d]),c=Math.hypot(...o);return c>0?{origin:n,direction:o.map(l=>l/c)}:null}function pn(t){let e=new Array(16);e[0]=t[5]*t[10]*t[15]-t[5]*t[11]*t[14]-t[9]*t[6]*t[15]+t[9]*t[7]*t[14]+t[13]*t[6]*t[11]-t[13]*t[7]*t[10],e[4]=-t[4]*t[10]*t[15]+t[4]*t[11]*t[14]+t[8]*t[6]*t[15]-t[8]*t[7]*t[14]-t[12]*t[6]*t[11]+t[12]*t[7]*t[10],e[8]=t[4]*t[9]*t[15]-t[4]*t[11]*t[13]-t[8]*t[5]*t[15]+t[8]*t[7]*t[13]+t[12]*t[5]*t[11]-t[12]*t[7]*t[9],e[12]=-t[4]*t[9]*t[14]+t[4]*t[10]*t[13]+t[8]*t[5]*t[14]-t[8]*t[6]*t[13]-t[12]*t[5]*t[10]+t[12]*t[6]*t[9],e[1]=-t[1]*t[10]*t[15]+t[1]*t[11]*t[14]+t[9]*t[2]*t[15]-t[9]*t[3]*t[14]-t[13]*t[2]*t[11]+t[13]*t[3]*t[10],e[5]=t[0]*t[10]*t[15]-t[0]*t[11]*t[14]-t[8]*t[2]*t[15]+t[8]*t[3]*t[14]+t[12]*t[2]*t[11]-t[12]*t[3]*t[10],e[9]=-t[0]*t[9]*t[15]+t[0]*t[11]*t[13]+t[8]*t[1]*t[15]-t[8]*t[3]*t[13]-t[12]*t[1]*t[11]+t[12]*t[3]*t[9],e[13]=t[0]*t[9]*t[14]-t[0]*t[10]*t[13]-t[8]*t[1]*t[14]+t[8]*t[2]*t[13]+t[12]*t[1]*t[10]-t[12]*t[2]*t[9],e[2]=t[1]*t[6]*t[15]-t[1]*t[7]*t[14]-t[5]*t[2]*t[15]+t[5]*t[3]*t[14]+t[13]*t[2]*t[7]-t[13]*t[3]*t[6],e[6]=-t[0]*t[6]*t[15]+t[0]*t[7]*t[14]+t[4]*t[2]*t[15]-t[4]*t[3]*t[14]-t[12]*t[2]*t[7]+t[12]*t[3]*t[6],e[10]=t[0]*t[5]*t[15]-t[0]*t[7]*t[13]-t[4]*t[1]*t[15]+t[4]*t[3]*t[13]+t[12]*t[1]*t[7]-t[12]*t[3]*t[5],e[14]=-t[0]*t[5]*t[14]+t[0]*t[6]*t[13]+t[4]*t[1]*t[14]-t[4]*t[2]*t[13]-t[12]*t[1]*t[6]+t[12]*t[2]*t[5],e[3]=-t[1]*t[6]*t[11]+t[1]*t[7]*t[10]+t[5]*t[2]*t[11]-t[5]*t[3]*t[10]-t[9]*t[2]*t[7]+t[9]*t[3]*t[6],e[7]=t[0]*t[6]*t[11]-t[0]*t[7]*t[10]-t[4]*t[2]*t[11]+t[4]*t[3]*t[10]+t[8]*t[2]*t[7]-t[8]*t[3]*t[6],e[11]=-t[0]*t[5]*t[11]+t[0]*t[7]*t[9]+t[4]*t[1]*t[11]-t[4]*t[3]*t[9]-t[8]*t[1]*t[7]+t[8]*t[3]*t[5],e[15]=t[0]*t[5]*t[10]-t[0]*t[6]*t[9]-t[4]*t[1]*t[10]+t[4]*t[2]*t[9]+t[8]*t[1]*t[6]-t[8]*t[2]*t[5];let s=t[0]*e[0]+t[1]*e[4]+t[2]*e[8]+t[3]*e[12];return Math.abs(s)<1e-30?null:e.map(r=>r/s)}function Ef(t,e){return[0,1,2].map(s=>t[s]*e[0]+t[4+s]*e[1]+t[8+s]*e[2]+t[12+s])}function Af(t,e){return[0,1,2].map(s=>t[s]*e[0]+t[4+s]*e[1]+t[8+s]*e[2])}function vx(t,e,s){let r=-1/0,a=1/0;for(let n=0;n<3;n+=1){if(Math.abs(e[n])<1e-15){if(t[n]<s[n]||t[n]>s[n+3])return!1;continue}let i=(s[n]-t[n])/e[n],o=(s[n+3]-t[n])/e[n];r=Math.max(r,Math.min(i,o)),a=Math.min(a,Math.max(i,o))}return a>=Math.max(r,0)}function wx(t,e,s){let r=null;for(let a of t){if(a.bounds&&!vx(e,s,a.bounds))continue;let n=a.position,i=a.indices,o=i?i.length:n.length/3;for(let c=0;c+2<o;c+=3){let l=(i?i[c]:c)*3,d=(i?i[c+1]:c+1)*3,f=(i?i[c+2]:c+2)*3,b=[n[d]-n[l],n[d+1]-n[l+1],n[d+2]-n[l+2]],m=[n[f]-n[l],n[f+1]-n[l+1],n[f+2]-n[l+2]],h=Qe(s,m),u=Ke(b,h);if(Math.abs(u)<1e-18)continue;let g=[e[0]-n[l],e[1]-n[l+1],e[2]-n[l+2]],p=Ke(g,h)/u;if(p<0||p>1)continue;let y=Qe(g,b),v=Ke(s,y)/u;if(v<0||p+v>1)continue;let w=Ke(m,y)/u;w>1e-12&&(!r||w<r.t)&&(r={t:w,normal:Qe(b,m)})}}return r}function _f(t,e){let s=null;for(let r of t){let a=pn(r.matrix);if(!a)continue;let n=Ef(a,e.origin),i=Af(a,e.direction),o=wx(r.primitives,n,i);if(!o)continue;let c=Ef(r.matrix,ke(n,ue(i,o.t))),l=Math.hypot(...c.map((b,m)=>b-e.origin[m]));if(s&&l>=s.distance)continue;let d=[a[0],a[4],a[8],0,a[1],a[5],a[9],0,a[2],a[6],a[10],0,0,0,0,1],f=rt(Af(d,o.normal));Ke(f,e.direction)>0&&(f=ue(f,-1)),s={key:r.key,point:c,normal:f,distance:l}}return s?{key:s.key,point:s.point,normal:s.normal}:null}function Rf(t,e=12){return t*e+2}function zo(t,e=12){return(t-1)*e*6+2*e*3}function Nf(t){let e=[],s=0,r=0,a=0;for(let m=0;m<t.length;m+=1){let h=Math.floor(t[m].samplesMm.length/3);h<2||(e.push(m),s+=h,r+=Rf(h,t[m].ring),a+=zo(h,t[m].ring))}let n=new Float32Array(Math.max(s,1)*4),i=new ArrayBuffer(Math.max(e.length,1)*32),o=new Uint32Array(i),c=new Float32Array(i),l=new Uint32Array(Math.max(a,3)),d=0,f=0,b=0;return e.forEach((m,h)=>{let u=t[m],g=Math.floor(u.samplesMm.length/3);for(let w=0;w<g;w+=1)n[(d+w)*4]=u.samplesMm[w*3]*.001,n[(d+w)*4+1]=u.samplesMm[w*3+1]*.001,n[(d+w)*4+2]=u.samplesMm[w*3+2]*.001;o[h*8]=d,o[h*8+1]=g,o[h*8+2]=f,o[h*8+3]=h,c[h*8+4]=u.radiusMm*.001;let p=u.ring??12;o[h*8+5]=p;for(let w=0;w+1<g;w+=1){let x=f+w*p;for(let E=0;E<p;E+=1){let A=E+1===p?0:E+1;l[b]=x+E,l[b+1]=x+p+E,l[b+2]=x+p+A,l[b+3]=x+E,l[b+4]=x+p+A,l[b+5]=x+A,b+=6}}let y=f+g*p,v=y-p;for(let w=0;w<p;w+=1){let x=w+1===p?0:w+1;l[b]=y,l[b+1]=f+x,l[b+2]=f+w,l[b+3]=y+1,l[b+4]=v+w,l[b+5]=v+x,b+=6}d+=g,f+=Rf(g,p)}),{samples:n,segments:o,indices:l,kept:e,sampleCount:s,vertexCount:r,indexCount:a}}var Fs=(t,e)=>[t[0]-e[0],t[1]-e[1],t[2]-e[2]],kr=(t,e)=>t[0]*e[0]+t[1]*e[1]+t[2]*e[2],xx=(t,e)=>[t[1]*e[2]-t[2]*e[1],t[2]*e[0]-t[0]*e[2],t[0]*e[1]-t[1]*e[0]],bn=(t,e)=>[t[0]*e,t[1]*e,t[2]*e],Go=t=>{let e=Math.hypot(t[0],t[1],t[2]);return e>1e-12?bn(t,1/e):[0,0,1]};function Ko(t){let e=t.length;return t.map((s,r)=>Go(Fs(t[Math.min(r+1,e-1)],t[Math.max(r-1,0)])))}function Mx(t){let e=Math.abs(t[0]),s=Math.abs(t[1]),r=Math.abs(t[2]),a=e<=s&&e<=r?[1,0,0]:s<=r?[0,1,0]:[0,0,1];return Go(xx(t,a))}function Cf(t){let e=Ko(t),s=[Mx(e[0])];for(let r=0;r+1<t.length;r+=1){let a=Fs(t[r+1],t[r]),n=kr(a,a),i=s[r];if(n<1e-24){s.push(i);continue}let o=Fs(i,bn(a,2/n*kr(a,i))),c=Fs(e[r],bn(a,2/n*kr(a,e[r]))),l=Fs(e[r+1],c),d=kr(l,l);s.push(Go(d<1e-24?o:Fs(o,bn(l,2/d*kr(l,o)))))}return s}var Ho=4294967295,kx=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],Sx=`
struct Segment { start: u32, count: u32, vertexStart: u32, color: u32, radius: f32, ring: u32, p1: u32, p2: u32 };
struct Vertex { position: vec4f, normal: vec4f, surface: vec4f }; // surface: along, cos, sin, radius (scene units)
`,Ex=`${Sx}
const TAU: f32 = 6.283185307179586;
@group(0) @binding(0) var<storage, read> samples: array<vec4f>;
@group(0) @binding(1) var<storage, read> segments: array<Segment>;
@group(0) @binding(2) var<storage, read_write> frames: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> vertices: array<Vertex>;
@group(0) @binding(4) var<uniform> counts: vec4u; // segments, samples, vertices

fn safeNormalize(v: vec3f) -> vec3f {
  let length = sqrt(dot(v, v));
  return select(vec3f(0.0, 0.0, 1.0), v / length, length > 1e-12);
}
fn point(s: Segment, i: u32) -> vec3f { return samples[s.start + i].xyz; }
fn tangent(s: Segment, i: u32) -> vec3f {
  let a = point(s, select(i - 1u, 0u, i == 0u));
  let b = point(s, min(i + 1u, s.count - 1u));
  return safeNormalize(b - a);
}
fn perpendicularTo(t: vec3f) -> vec3f {
  let a = abs(t);
  var axis = vec3f(0.0, 0.0, 1.0);
  if (a.x <= a.y && a.x <= a.z) { axis = vec3f(1.0, 0.0, 0.0); } else if (a.y <= a.z) { axis = vec3f(0.0, 1.0, 0.0); }
  return safeNormalize(cross(t, axis));
}

@compute @workgroup_size(64) fn framesMain(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= counts.x) { return; }
  let s = segments[id.x];
  var r = perpendicularTo(tangent(s, 0u));
  var along = 0.0;
  frames[s.start] = vec4f(r, 0.0);
  for (var i = 0u; i + 1u < s.count; i++) {
    let v1 = point(s, i + 1u) - point(s, i);
    let c1 = dot(v1, v1);
    along += sqrt(c1);
    if (c1 >= 1e-24) {
      let rL = r - (2.0 / c1) * dot(v1, r) * v1;
      let tL = tangent(s, i) - (2.0 / c1) * dot(v1, tangent(s, i)) * v1;
      let v2 = tangent(s, i + 1u) - tL;
      let c2 = dot(v2, v2);
      r = safeNormalize(select(rL - (2.0 / c2) * dot(v2, rL) * v2, rL, c2 < 1e-24));
    }
    frames[s.start + i + 1u] = vec4f(r, along);
  }
}

fn segmentOf(vertex: u32) -> u32 {
  var low = 0u;
  var high = counts.x - 1u;
  loop {
    if (low >= high) { break; }
    let middle = (low + high + 1u) / 2u;
    if (segments[middle].vertexStart <= vertex) { low = middle; } else { high = middle - 1u; }
  }
  return low;
}

@compute @workgroup_size(64) fn ringsMain(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= counts.z) { return; }
  let index = segmentOf(id.x);
  let s = segments[index];
  let local = id.x - s.vertexStart;
  let ringVertices = s.count * s.ring;
  var position: vec3f;
  var normal: vec3f;
  var surface = vec4f(0.0, 0.0, 0.0, s.radius);
  if (local < ringVertices) {
    let i = local / s.ring;
    let angle = TAU * f32(local % s.ring) / f32(s.ring);
    let t = tangent(s, i);
    let frame = frames[s.start + i];
    let r = frame.xyz;
    normal = cos(angle) * r + sin(angle) * cross(t, r);
    position = point(s, i) + s.radius * normal;
    surface = vec4f(frame.w, cos(angle), sin(angle), s.radius);
  } else if (local == ringVertices) {
    normal = -tangent(s, 0u);
    position = point(s, 0u);
  } else {
    normal = tangent(s, s.count - 1u);
    position = point(s, s.count - 1u);
    surface.x = frames[s.start + s.count - 1u].w;
  }
  vertices[id.x] = Vertex(vec4f(position, bitcast<f32>(s.color)), vec4f(normal, 0.0), surface);
}
`,Ax=`
struct Globals { viewProjection: mat4x4f, inverseViewProjection: mat4x4f, light: vec4f, time: vec4f };
@group(0) @binding(0) var<uniform> globals: Globals;
@group(0) @binding(1) var<storage, read> colors: array<vec4f>; // per tube: (rgb, alpha), (pattern, 0, 0, 0)

const TAU: f32 = 6.283185307179586;
const PI: f32 = 3.141592653589793;

struct Out {
  @builtin(position) position: vec4f,
  @location(0) normal: vec3f,
  @location(1) @interpolate(flat) color: u32,
  @location(2) surface: vec4f,
  @location(3) world: vec3f,
  @location(4) toEye: vec3f,
};
@vertex fn vs(@location(0) position: vec4f, @location(1) normal: vec4f, @location(2) surface: vec4f) -> Out {
  var out: Out;
  let clip = globals.viewProjection * vec4f(position.xyz, 1.0);
  out.position = clip;
  out.normal = normal.xyz;
  out.color = bitcast<u32>(position.w);
  out.surface = surface;
  out.world = position.xyz;
  // The eye ray through this vertex (reversed depth: 1 is the near plane), for highlights in any projection.
  let ndc = clip.xy / clip.w;
  let near = globals.inverseViewProjection * vec4f(ndc, 1.0, 1.0);
  let far = globals.inverseViewProjection * vec4f(ndc, 0.0, 1.0);
  out.toEye = near.xyz / near.w - far.xyz / far.w;
  return out;
}

fn hash(p: vec2f) -> f32 {
  return fract(sin(dot(p, vec2f(127.1, 311.7))) * 43758.5453);
}
// Value noise, wrapping every \`period\` cells across x so it stays seamless round the tube.
fn noise(p: vec2f, period: f32) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let u = f * f * (3.0 - 2.0 * f);
  let i1 = vec2f((i.x + 1.0) % period, i.y);
  let i0 = vec2f(i.x % period, i.y);
  return mix(mix(hash(i0), hash(i1), u.x), mix(hash(i0 + vec2f(0.0, 1.0)), hash(i1 + vec2f(0.0, 1.0)), u.x), u.y);
}

// A covering's look at one point: relief height (0..1), albedo scale, gloss (0..1), metal (0 or 1).
struct Look { height: f32, albedo: f32, gloss: f32, metal: f32 };

// How much of a pattern with \`cells\` cells per unit survives a pixel footprint of \`footprint\` units.
fn detail(footprint: f32, cells: f32) -> f32 {
  return 1.0 - smoothstep(0.35, 0.9, footprint * cells);
}

// Interlaced strands crossing as helices, each a flat ribbon of \`ends\` filaments, two over and two under
// (a diamond braid). \`u\` runs along the tube in radii, \`v\` round it in turns; \`fw\` is the pixel footprint
// in strand cells.
fn woven(u: f32, v: f32, carriers: f32, lay: f32, ends: f32, fill: f32, fw: f32) -> Look {
  let x1 = (v + u / lay) * carriers;
  let x2 = (v - u / lay) * carriers;
  let i = i32(floor(x1));
  let j = i32(floor(x2));
  let phase = ((i + j) % 4 + 4) % 4;
  let over = phase < 2; // the first lay's strand is on top
  let across = select(fract(x2), fract(x1), over);
  // Where along its two-cell run over the other lay the top strand is: it rises, crosses and dives.
  let run = select(f32(phase - 2), f32(phase), over);
  let lengthwise = (run + select(fract(x1), fract(x2), over)) / 2.0;
  let ribbon = clamp(1.0 - abs(across - 0.5) * 2.0 / fill, 0.0, 1.0); // 1 mid-strand, 0 at its edges
  let edge = smoothstep(0.0, 0.3, ribbon);
  let t = clamp((across - 0.5) / fill + 0.5, 0.0, 1.0); // across the strand, 0..1
  let filament = mix(1.0, 0.6 + 0.4 * sqrt(abs(sin(PI * t * ends))), detail(fw, ends));
  let arch = 0.35 + 0.65 * sin(PI * lengthwise);
  let height = edge * filament * arch;
  let keep = detail(fw, 1.0);
  return Look(mix(0.5, height, keep), mix(0.85, 0.3 + 0.7 * edge * mix(1.0, arch, 0.5) * filament, keep), 1.0, 0.0);
}

fn covering(kind: u32, u: f32, v: f32, fwU: f32, fwV: f32) -> Look {
  if (kind == 1u) { // braid shield: 16 carriers of 7 tinned wires each, two lays crossing
    var look = woven(u, v, 8.0, 9.0, 7.0, 0.92, max(fwU / 9.0, fwV) * 8.0);
    look.metal = 1.0;
    look.gloss = 0.85;
    return look;
  }
  if (kind == 5u) { // expandable sleeve: fine monofilaments with the core showing between them
    var look = woven(u, v, 18.0, 5.0, 1.0, 0.72, max(fwU / 5.0, fwV) * 18.0);
    look.gloss = 0.6;
    return look;
  }
  if (kind == 2u) { // tape: a helical wrap, each turn's raised edge lying over the last, with a fine grain
    let w = fract(u / 2.4 + v);
    let keep = detail(max(fwU / 2.4, fwV), 1.0);
    let lap = 0.35 * w + 0.65 * smoothstep(0.0, 0.035, w);
    let grain = noise(vec2f(v * 96.0, u * 16.0), 96.0) * detail(max(fwU * 16.0, fwV * 96.0), 1.0);
    let shade = 0.78 + 0.22 * smoothstep(0.0, 0.12, w);
    return Look(mix(0.5, lap + 0.12 * grain, keep), mix(0.9, shade * (0.94 + 0.12 * grain), keep), 0.45, 0.0);
  }
  if (kind == 3u) { // heat-shrink: satin, with the faint wrinkles of shrinking along it
    let wrinkle = noise(vec2f(v * 10.0, u * 0.9), 10.0) * detail(max(fwU * 0.9, fwV * 10.0), 1.0);
    let peel = noise(vec2f(v * 120.0, u * 20.0), 120.0) * detail(max(fwU * 20.0, fwV * 120.0), 1.0);
    return Look(0.6 * wrinkle + 0.1 * peel, 1.0, 0.7, 0.0);
  }
  if (kind == 4u) { // corrugated split loom: rounded ribs, and the slit along one side
    let keep = detail(fwU / 0.75, 1.0);
    let rib = pow(abs(sin(PI * u / 0.75)), 0.6);
    let slit = smoothstep(0.006, 0.014, abs(v - 0.25));
    return Look(mix(0.5, rib, keep) * slit, mix(1.0, 0.7 + 0.3 * rib, keep) * mix(0.25, 1.0, slit), 0.35, 0.0);
  }
  return Look(0.0, 1.0, 0.3, 0.0);
}

// Tilt \`n\` by the screen-space slope of \`height\` over the surface (bump mapping without tangents).
fn bumped(n: vec3f, p: vec3f, dhx: f32, dhy: f32) -> vec3f {
  let dpx = dpdx(p);
  let dpy = dpdy(p);
  let r1 = cross(dpy, n);
  let r2 = cross(n, dpx);
  let det = dot(dpx, r1);
  let gradient = sign(det) * (dhx * r1 + dhy * r2);
  let tilted = abs(det) * n - gradient;
  return select(n, normalize(tilted), dot(tilted, tilted) > 1e-30);
}

@fragment fn fs(input: Out) -> @location(0) vec4f {
  let entry = colors[2u * input.color];
  let kind = u32(colors[2u * input.color + 1u].x);
  let r = max(input.surface.w, 1e-9);
  let u = input.surface.x / r; // along, in radii
  let v = atan2(input.surface.z, input.surface.y) / TAU; // round, in turns
  // Footprints from the continuous coordinates, so the seam where \`v\` wraps leaves no line.
  let fwU = fwidth(u);
  let fwV = length(fwidth(input.surface.yz)) / TAU;
  let capped = input.surface.y == 0.0 && input.surface.z == 0.0;
  var look = covering(select(kind, 0u, capped), u, v, fwU, fwV);
  let relief = select(0.0, select(0.06, 0.1, kind == 4u), kind != 0u && kind != 3u) + select(0.0, 0.015, kind == 3u);
  let height = look.height * relief * r;
  let n0 = normalize(input.normal);
  let n = bumped(n0, input.world, dpdx(height), dpdy(height));
  let l = normalize(globals.light.xyz);
  let e = normalize(input.toEye);
  let h = normalize(l + e);
  let base = entry.rgb * look.albedo;
  let hemi = mix(0.35, 0.7, n.z * 0.5 + 0.5);
  let diffuse = max(dot(n, l), 0.0);
  let shininess = mix(8.0, 90.0, look.gloss);
  let specular = pow(max(dot(n, h), 0.0), shininess) * mix(0.04, 0.6, look.gloss);
  // Metal: little diffuse, highlights and a sky reflection in its own colour.
  let sky = mix(0.45, 1.0, reflect(-e, n).z * 0.5 + 0.5);
  let plain = base * (hemi + 0.6 * diffuse) + vec3f(specular);
  let metal = base * (0.45 * hemi + 0.35 * diffuse + 0.6 * sky) + mix(base, vec3f(1.0), 0.3) * specular * 2.5;
  return vec4f(select(plain, metal, look.metal > 0.5), entry.a);
}
`,Tx=`
struct Globals { viewProjection: mat4x4f, inverseViewProjection: mat4x4f, light: vec4f, time: vec4f };
@group(0) @binding(0) var<uniform> globals: Globals;
struct Out { @builtin(position) position: vec4f, @location(0) @interpolate(flat) tube: u32 };
@vertex fn vs(@location(0) position: vec4f) -> Out {
  return Out(globals.viewProjection * vec4f(position.xyz, 1.0), bitcast<u32>(position.w));
}
@fragment fn fs(input: Out) -> @location(0) vec2u { return vec2u(${Ho}u, input.tube + 1u); }
`,Bf=160,Vo=48,Ix=Object.freeze({braid:1,tape:2,"heat-shrink":3,conduit:4,sleeve:5}),gn=class{constructor(e){this.host=e,this.device=e.device,this.counts={segments:0,samples:0,vertices:0,indices:0},this.dirty=!1,this.kept=[];let s=this.device,r=s.createShaderModule({label:"harness-tubes-compute",code:Ex});this.computeLayout=s.createBindGroupLayout({label:"harness-tubes-compute",entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:"read-only-storage"}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:"read-only-storage"}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:"storage"}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:"storage"}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:"uniform"}}]});let a=s.createPipelineLayout({bindGroupLayouts:[this.computeLayout]});this.framesPipeline=s.createComputePipeline({layout:a,compute:{module:r,entryPoint:"framesMain"}}),this.ringsPipeline=s.createComputePipeline({layout:a,compute:{module:r,entryPoint:"ringsMain"}});let n=s.createShaderModule({label:"harness-tubes-draw",code:Ax});this.drawLayout=s.createBindGroupLayout({label:"harness-tubes-draw",entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}}]}),this.drawModule=n,this.drawPipelineLayout=s.createPipelineLayout({bindGroupLayouts:[this.drawLayout]}),this.drawPipelines=new Map,this.drawPipeline=this.pipelineFor(e.sampleCount,!0),this.tubeSpans=[],this.opaqueRuns=[],this.translucentRuns=[],this.globals=s.createBuffer({label:"harness-tubes-globals",size:Bf,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.countBuffer=s.createBuffer({label:"harness-tubes-counts",size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.buffers={},this.capacity={samples:0,segments:0,vertices:0,indices:0},this.globalScratch=new Float32Array(Bf/4)}pipelineFor(e,s){let r=`${e}:${s?1:0}`,a=this.drawPipelines.get(r);return a||(a=this.device.createRenderPipeline({label:`harness-tubes-${e}x-${s?"opaque":"blend"}`,layout:this.drawPipelineLayout,vertex:{module:this.drawModule,entryPoint:"vs",buffers:[{arrayStride:Vo,attributes:[{shaderLocation:0,offset:0,format:"float32x4"},{shaderLocation:1,offset:16,format:"float32x4"},{shaderLocation:2,offset:32,format:"float32x4"}]}]},fragment:{module:this.drawModule,entryPoint:"fs",targets:[{format:this.host.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"}}}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:this.host.depthStencilState(null,s),multisample:{count:e}}),this.drawPipelines.set(r,a)),a}prewarmInteractive(){this.host.sampleCount<=1||this.drawPipelines.has("1:1")||(this.pipelineFor(1,!0),this.pipelineFor(1,!1))}ensure(e,s,r){let a=this.buffers[e];return a&&a.size>=s?!1:(a?.destroy(),this.buffers[e]=this.device.createBuffer({label:`harness-tubes-${e}`,size:Math.max(256,Math.ceil(s*1.5/4)*4),usage:r}),!0)}setTubes(e,s){let r=Nf(e);if(this.kept=r.kept.map(c=>e[c]),this.counts={segments:r.kept.length,samples:r.sampleCount,vertices:r.vertexCount,indices:r.indexCount},this.tubeSpans=[],this.opaqueRuns=[],this.translucentRuns=[],!this.counts.segments){this.dirty=!1;return}let a=0;for(let c of this.kept){let l=Math.floor(c.samplesMm.length/3),d=zo(l,c.ring);this.tubeSpans.push({firstIndex:a,indexCount:d}),a+=d}let n=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,i=!1;i=this.ensure("samples",r.samples.byteLength,n)||i,i=this.ensure("segments",r.segments.byteLength,n)||i,i=this.ensure("frames",r.samples.byteLength,GPUBufferUsage.STORAGE)||i,i=this.ensure("vertices",this.counts.vertices*Vo,GPUBufferUsage.STORAGE|GPUBufferUsage.VERTEX)||i,this.ensure("indices",r.indices.byteLength,GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST);let o=this.device.queue;o.writeBuffer(this.buffers.samples,0,r.samples),o.writeBuffer(this.buffers.segments,0,r.segments),o.writeBuffer(this.buffers.indices,0,r.indices),o.writeBuffer(this.countBuffer,0,new Uint32Array([this.counts.segments,this.counts.samples,this.counts.vertices,0])),(i||!this.computeGroup)&&(this.computeGroup=this.device.createBindGroup({layout:this.computeLayout,entries:["samples","segments","frames","vertices"].map((c,l)=>({binding:l,resource:{buffer:this.buffers[c]}})).concat([{binding:4,resource:{buffer:this.countBuffer}}])})),this.setColors(s),this.dirty=!0}setColors(e){if(!this.counts.segments)return;let s=new Float32Array(this.counts.segments*8),r=[],a=[],n=(i,o)=>{let c=i[i.length-1];c&&c.firstIndex+c.indexCount===o.firstIndex?c.indexCount+=o.indexCount:i.push({firstIndex:o.firstIndex,indexCount:o.indexCount})};this.kept.forEach((i,o)=>{let c=e(i);s.set(c,o*8),s[o*8+4]=Ix[i.pattern]??0;let l=this.tubeSpans[o];l&&n((c[3]??1)<.999?a:r,l)}),this.opaqueRuns=r,this.translucentRuns=a,(this.ensure("colors",s.byteLength,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST)||!this.drawGroup||this.drawGroupColors!==this.buffers.colors)&&(this.drawGroup=this.device.createBindGroup({layout:this.drawLayout,entries:[{binding:0,resource:{buffer:this.globals}},{binding:1,resource:{buffer:this.buffers.colors}}]}),this.drawGroupColors=this.buffers.colors),this.device.queue.writeBuffer(this.buffers.colors,0,s)}encodeCompute(e){if(!this.dirty||!this.counts.segments)return;let s=e.beginComputePass({label:"harness-tubes"});s.setBindGroup(0,this.computeGroup),s.setPipeline(this.framesPipeline),s.dispatchWorkgroups(Math.ceil(this.counts.segments/64)),s.setPipeline(this.ringsPipeline),s.dispatchWorkgroups(Math.ceil(this.counts.vertices/64)),s.end(),this.dirty=!1}writeGlobals(e,s){let r=this.globalScratch;r.fill(0),r.set(e,0),r.set(pn(Array.from(e,Number))??kx,16),r.set([.35,-.45,.82,0],32),r[36]=s,this.device.queue.writeBuffer(this.globals,0,r)}drawPick(e,s,r){if(!(!this.counts.segments||this.dirty)){if(this.writeGlobals(s,0),!this.pickPipeline){let a=this.device.createShaderModule({label:"harness-tubes-pick",code:Tx});this.pickPipeline=this.device.createRenderPipeline({label:"harness-tubes-pick",layout:this.drawPipelineLayout,vertex:{module:a,entryPoint:"vs",buffers:[{arrayStride:Vo,attributes:[{shaderLocation:0,offset:0,format:"float32x4"}]}]},fragment:{module:a,entryPoint:"fs",targets:[{format:r}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:this.host.depthStencilState()})}e.setPipeline(this.pickPipeline),e.setBindGroup(0,this.drawGroup),e.setVertexBuffer(0,this.buffers.vertices),e.setIndexBuffer(this.buffers.indices,"uint32");for(let a of this.opaqueRuns)e.drawIndexed(a.indexCount,1,a.firstIndex)}}draw(e,s,r=0){if(!this.counts.segments)return 0;this.writeGlobals(s,r);let a=this.host.activeSampleCount||this.host.sampleCount;if(e.setBindGroup(0,this.drawGroup),e.setVertexBuffer(0,this.buffers.vertices),e.setIndexBuffer(this.buffers.indices,"uint32"),this.opaqueRuns.length){e.setPipeline(this.pipelineFor(a,!0));for(let n of this.opaqueRuns)e.drawIndexed(n.indexCount,1,n.firstIndex)}if(this.translucentRuns.length){e.setPipeline(this.pipelineFor(a,!1));for(let n of this.translucentRuns)e.drawIndexed(n.indexCount,1,n.firstIndex)}return this.counts.indices/3}gpuMemoryBytes(){return Object.values(this.buffers).reduce((e,s)=>e+s.size,0)}dispose(){for(let e of Object.values(this.buffers))e.destroy();this.globals.destroy(),this.countBuffer.destroy(),this.buffers={}}};var _x=[0,0,0,1,1,1],yn=class t{static async create(e){return new t(await cs.create(e))}constructor(e){this.host=e,this.canvas=e.canvas,this.device=e.device,e.alwaysInstanced=!0,e.setOccurrences([]),this.assets=new Map,this.order=[],this.frameStats={triangles:0,draws:0},this.lodThresholds={...os},this.tubes=null,this.tubeVersion=0}setTubes(e,s){!e.length&&!this.tubes||(this.tubes??=new gn(this.host),this.tubes.setTubes(e,s),this.tubeVersion+=1)}setTubeColors(e){this.tubes?.setColors(e),this.tubeVersion+=1}asset(e){let s=this.assets.get(e);return s||(s=new cs(this.canvas,this.device,{shareFrom:this.host}),s.setLodThresholds(this.lodThresholds),this.assets.set(e,s)),s}standIn(e,s){let r=this.asset(e);return r.standIn||(r.standIn=!0,r.setBoardBounds(_x),r.setLodOverride(_u)),r.boxColor=[...s],r}removeAsset(e){let s=this.assets.get(e);s&&(s.dispose(),this.assets.delete(e))}get renderers(){return this.order.map(e=>this.assets.get(e)).filter(Boolean)}setOccurrences(e){this.order=[...e.keys()].filter(r=>this.assets.has(r));for(let[r,a]of this.assets)e.has(r)||a.setOccurrences([]);for(let r of this.order)this.assets.get(r).setOccurrences(e.get(r));let s=0;for(let r of this.renderers)r.occurrenceBase=s,s+=r.occurrenceCount;this.occurrenceCount=s}locate(e){for(let s of this.renderers){let r=e-s.occurrenceBase;if(r>=0&&r<s.occurrenceCount)return{renderer:s,local:r}}return null}keyOf(e){let s=this.locate(e);return s?s.renderer.occurrenceKeys[s.local]??null:null}setSelectedOccurrence(e){let s=e>=0?this.locate(e):null;for(let r of this.renderers)r.selectedOccurrence=!r.standIn&&s?.renderer===r?s.local:-1}resize(){this.host.resize()}render(e,s,{interactive:r=!1}={}){let a=this.host;a.resize();let n=this.renderers.filter(g=>g.occurrenceCount>0),i=new Map(n.map(g=>[g,{...s(g),interactive:!!r}])),o=mn(e.viewport,this.canvas);for(let[g,p]of i)qo(g,p),g.analytic&&(g.analytic.viewport=o);let c=!!(r&&a.sampleCount>1&&(a.pickDepthView||a.pickDepth)&&n.every(g=>!g.meshOverlay?.shown&&!g.relief?.ready&&!g.analytic?.arrows)),l=a.activeSampleCount,d=n.map(g=>g.activeSampleCount),f=c?1:a.sampleCount;a.activeSampleCount=f;for(let g of n)g.activeSampleCount=f;let b=this.device.createCommandEncoder(),m=n.filter(g=>g.encodeCull(b,e));this.tubes?.encodeCompute(b);let h=0,u=0;try{let g=b.beginRenderPass({colorAttachments:[a.colorAttachment(a.context.getCurrentTexture().createView())],depthStencilAttachment:a.depthAttachment()});Wo(g,e.viewport,this.canvas);for(let p of n){let y=p.encodeDraws(g,e,i.get(p));h+=y.triangles,u+=y.draws}this.tubes?.counts.segments&&(h+=this.tubes.draw(g,e.matrix,performance.now()/1e3),u+=1),g.end()}finally{a.activeSampleCount=l;for(let g=0;g<n.length;g+=1)n[g].activeSampleCount=d[g]}this.device.queue.submit([b.finish()]);for(let g of m)g.readCullCounts();this.frameStats={triangles:Math.round(h),draws:u}}pick(e,s,r,a){let n=this.host.pickSerial.then(()=>this.performPick(e,s,r,a));return this.host.pickSerial=n.catch(()=>0),n}async pickTube(e,s,r,a){if(!this.tubes?.counts.segments)return null;let n=this.host,i=this.device.createCommandEncoder(),o=i.beginRenderPass({colorAttachments:[{view:n.pickTexture.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:n.depthAttachment(!0)});Wo(o,e.viewport,this.canvas);for(let d of this.renderers){if(d.occurrenceCount===0)continue;let f=a(d);qo(d,f),d.analytic&&(d.analytic.viewport=mn(e.viewport,this.canvas)),d.encodePick(o,e,f)}this.tubes.drawPick(o,e.matrix,n.pickTexture.format),o.end();let[c,l]=await n.readPickPixel(i,s,r);return c===Ho?this.tubes.kept[l-1]??null:null}async performPick(e,s,r,a){let n=this.host;n.resize();let i=Math.max(0,Math.min(this.canvas.width-1,Math.floor(s))),o=Math.max(0,Math.min(this.canvas.height-1,Math.floor(r))),c=await this.pickTube(e,i,o,a);if(c)return{occurrenceIndex:-1,occurrenceKey:null,featureId:0,kind:"tube",tube:c,renderer:null,standIn:!1};for(let l of this.renderers){if(l.occurrenceCount===0)continue;let d=a(l);qo(l,d),l.analytic&&(l.analytic.viewport=mn(e.viewport,this.canvas));let f=this.device.createCommandEncoder(),b=f.beginRenderPass({colorAttachments:[{view:n.pickTexture.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:n.depthAttachment(!0)});Wo(b,e.viewport,this.canvas),l.encodePick(b,e,d),b.end();let m=await n.readPick(f,i,o,l);if(m.kind==="analytic"||m.occurrenceIndex>=0){let h=m.occurrenceIndex-l.occurrenceBase;return{...m,occurrenceKey:h>=0?l.occurrenceKeys[h]??null:l.occurrenceKeys[0]??null,renderer:l,standIn:!!l.standIn}}}return{occurrenceIndex:-1,occurrenceKey:null,featureId:0,kind:"empty",renderer:null,standIn:!1}}gpuMemoryBytes(){let e=0;for(let s of this.renderers)e+=s.gpuMemoryBytes();return e+=this.tubes?.gpuMemoryBytes()||0,e+=this.host.arenaSlackBytes(),e-Math.max(0,this.renderers.length-1)*this.canvas.width*this.canvas.height*12}gpuMemoryBreakdown(){let e={};for(let[s,r]of this.assets){let a=r.gpuMemoryBreakdown();delete a.targets,e[s]=a}return{assets:e,targets:this.canvas.width*this.canvas.height*12,arena:this.host.arenaStats()}}setLodThresholds(e){this.lodThresholds=Ya({...this.lodThresholds,...e});for(let s of this.assets.values())s.setLodThresholds(this.lodThresholds);return{...this.lodThresholds}}cullCounts(){let e={full:0,board:0,body:0,box:0,culled:0};for(let s of this.renderers)if(s.occurrenceCount)for(let r of Object.keys(e))e[r]+=s.cullCounts[r]||0;return e}dispose(){this.tubes?.dispose(),this.tubes=null;for(let e of[...this.assets.keys()])this.removeAsset(e);this.host.dispose(),this.host.context?.unconfigure?.(),this.device.destroy?.()}};function qo(t,e){e?.layerOffsets&&t.device.queue.writeBuffer(t.layerOffsetBuffer,0,e.layerOffsets)}function mn(t,e){let s=Math.max(0,Math.min(e.width-1,Math.floor(t.x))),r=Math.max(0,Math.min(e.height-1,Math.floor(t.y))),a=Math.max(1,Math.min(e.width-s,Math.floor(t.width))),n=Math.max(1,Math.min(e.height-r,Math.floor(t.height)));return{x:s,y:r,width:a,height:n}}function Wo(t,e,s){let r=mn(e,s);t.setViewport(r.x,r.y,r.width,r.height,0,1),t.setScissorRect(r.x,r.y,r.width,r.height)}var Rx=`
struct Globals {
  camera: vec4f,
  viewport: vec2f,
  activeNet: u32,
  _pad: u32,
};
struct Page {
  originSize: vec4f,
  flags: vec4f,
};
@group(0) @binding(0) var<uniform> globals: Globals;
@group(0) @binding(1) var<uniform> page: Page;
@group(0) @binding(2) var pageSampler: sampler;
@group(0) @binding(3) var pageTexture: texture_2d<f32>;

struct VertexOut {
  @builtin(position) position: vec4f,
  @location(0) uv: vec2f,
};

@vertex fn vs(@builtin(vertex_index) index: u32) -> VertexOut {
  var positions = array<vec2f, 6>(
    vec2f(0.0, 0.0), vec2f(1.0, 0.0), vec2f(0.0, 1.0),
    vec2f(0.0, 1.0), vec2f(1.0, 0.0), vec2f(1.0, 1.0)
  );
  let uv = positions[index];
  let world = page.originSize.xy + uv * page.originSize.zw;
  let halfViewport = globals.viewport * globals.camera.z * 0.5;
  let clip = vec2f(
    (world.x - globals.camera.x) / halfViewport.x,
    -(world.y - globals.camera.y) / halfViewport.y
  );
  var out: VertexOut;
  out.position = vec4f(clip, 0.0, 1.0);
  out.uv = uv;
  return out;
}

@fragment fn fs(input: VertexOut) -> @location(0) vec4f {
  let sampled = textureSample(pageTexture, pageSampler, input.uv);
  let edge = min(min(input.uv.x, 1.0 - input.uv.x), min(input.uv.y, 1.0 - input.uv.y));
  let selected = page.flags.x > 0.5;
  let containsNet = page.flags.y > 0.5;
  let hasActiveNet = page.flags.z > 0.5;
  let nativeDetail = page.flags.w > 0.5;
  if (edge < 0.006) {
    if (containsNet) { return vec4f(0.12, 0.92, 0.35, 1.0); }
    if (selected) { return vec4f(0.12, 0.45, 0.95, 1.0); }
    return vec4f(0.28, 0.32, 0.39, 1.0);
  }
  if (nativeDetail) {
    return vec4f(0.925, 0.918, 0.865, 1.0);
  }
  var dim = 1.0;
  if (hasActiveNet) {
    dim = 0.42;
    if (containsNet) {
      dim = 1.0;
    }
  }
  return vec4f(sampled.rgb * dim, 1.0);
}`,Nx=`
struct Globals {
  camera: vec4f,
  viewport: vec2f,
  activeNet: u32,
  _pad: u32,
};
@group(0) @binding(0) var<uniform> globals: Globals;
struct Out { @builtin(position) position: vec4f };
@vertex fn vs(@location(0) world: vec2f) -> Out {
  let halfViewport = globals.viewport * globals.camera.z * 0.5;
  let clip = vec2f(
    (world.x - globals.camera.x) / halfViewport.x,
    -(world.y - globals.camera.y) / halfViewport.y
  );
  var out: Out;
  out.position = vec4f(clip, 0.4, 1.0);
  return out;
}
@fragment fn fs() -> @location(0) vec4f {
  return vec4f(0.22, 0.48, 0.82, 0.82);
}`,Cx=`
struct Globals {
  camera: vec4f,
  viewport: vec2f,
  activeNet: u32,
  _pad: u32,
};
@group(0) @binding(0) var<uniform> globals: Globals;
struct Out { @builtin(position) position: vec4f };
@vertex fn vs(@location(0) world: vec2f) -> Out {
  let halfViewport = globals.viewport * globals.camera.z * 0.5;
  let clip = vec2f(
    (world.x - globals.camera.x) / halfViewport.x,
    -(world.y - globals.camera.y) / halfViewport.y
  );
  var out: Out;
  out.position = vec4f(clip, 0.2, 1.0);
  return out;
}
@fragment fn fs() -> @location(0) vec4f {
  return vec4f(0.08, 1.0, 0.27, 0.96);
}`,Bx=`
struct Globals {
  camera: vec4f,
  viewport: vec2f,
  activeNet: u32,
  _pad: u32,
};
@group(0) @binding(0) var<uniform> globals: Globals;
struct Out {
  @builtin(position) position: vec4f,
  @location(0) distance: f32,
  @location(1) kind: f32,
};
@vertex fn vs(@location(0) world: vec2f, @location(1) flow: vec2f) -> Out {
  let halfViewport = globals.viewport * globals.camera.z * 0.5;
  let clip = vec2f(
    (world.x - globals.camera.x) / halfViewport.x,
    -(world.y - globals.camera.y) / halfViewport.y
  );
  var out: Out;
  out.position = vec4f(clip, 0.05, 1.0);
  out.distance = flow.x;
  out.kind = flow.y;
  return out;
}
@fragment fn fs(input: Out) -> @location(0) vec4f {
  let selected = input.kind > 1.5;
  let intersheet = input.kind > 0.5 && !selected;
  var speed = 0.62;
  var period = 18.0;
  if (intersheet || selected) {
    speed = 0.88;
    period = 28.0;
  }
  let phase = fract(input.distance / period - globals.camera.w * speed);
  let dash = smoothstep(0.04, 0.13, phase) * (1.0 - smoothstep(0.38, 0.52, phase));
  let intraBase = vec3f(0.94, 0.48, 0.12);
  let intraDash = vec3f(1.0, 0.86, 0.24);
  let interBase = vec3f(0.10, 0.46, 0.92);
  let interDash = vec3f(0.42, 0.82, 1.0);
  let selectedBase = vec3f(0.08, 1.0, 0.34);
  let selectedDash = vec3f(0.86, 1.0, 0.72);
  var base = intraBase;
  var bright = intraDash;
  if (intersheet) {
    base = interBase;
    bright = interDash;
  }
  if (selected) {
    base = selectedBase;
    bright = selectedDash;
  }
  let color = base + (bright - base) * dash;
  var alpha = 0.24 + dash * 0.54;
  if (intersheet) {
    alpha = 0.30 + dash * 0.54;
  }
  if (selected) {
    alpha = 0.44 + dash * 0.50;
  }
  return vec4f(color, alpha);
}`,Ox=`
struct Globals {
  camera: vec4f,
  viewport: vec2f,
  activeNet: u32,
  _pad: u32,
};
@group(0) @binding(0) var<uniform> globals: Globals;
struct Out {
  @builtin(position) position: vec4f,
  @location(0) color: vec4f,
};
@vertex fn vs(@location(0) world: vec2f, @location(1) color: vec4f) -> Out {
  let halfViewport = globals.viewport * globals.camera.z * 0.5;
  let clip = vec2f(
    (world.x - globals.camera.x) / halfViewport.x,
    -(world.y - globals.camera.y) / halfViewport.y
  );
  var out: Out;
  out.position = vec4f(clip, 0.1, 1.0);
  out.color = color;
  return out;
}
@fragment fn fs(input: Out) -> @location(0) vec4f {
  return input.color;
}`,Px=`
struct Globals {
  camera: vec4f,
  viewport: vec2f,
  activeNet: u32,
  _pad: u32,
};
struct ImageQuad {
  originSize: vec4f,
  flags: vec4f,
};
@group(0) @binding(0) var<uniform> globals: Globals;
@group(0) @binding(1) var<uniform> imageQuad: ImageQuad;
@group(0) @binding(2) var imageSampler: sampler;
@group(0) @binding(3) var imageTexture: texture_2d<f32>;

struct Out {
  @builtin(position) position: vec4f,
  @location(0) uv: vec2f,
};

@vertex fn vs(@builtin(vertex_index) index: u32) -> Out {
  var positions = array<vec2f, 6>(
    vec2f(0.0, 0.0), vec2f(1.0, 0.0), vec2f(0.0, 1.0),
    vec2f(0.0, 1.0), vec2f(1.0, 0.0), vec2f(1.0, 1.0)
  );
  let uv = positions[index];
  let world = imageQuad.originSize.xy + uv * imageQuad.originSize.zw;
  let halfViewport = globals.viewport * globals.camera.z * 0.5;
  let clip = vec2f(
    (world.x - globals.camera.x) / halfViewport.x,
    -(world.y - globals.camera.y) / halfViewport.y
  );
  var out: Out;
  out.position = vec4f(clip, 0.08, 1.0);
  out.uv = uv;
  return out;
}

@fragment fn fs(input: Out) -> @location(0) vec4f {
  return textureSample(imageTexture, imageSampler, input.uv);
}`,Fx=`
struct Globals {
  camera: vec4f,
  viewport: vec2f,
  activeNet: u32,
  _pad: u32,
};
@group(0) @binding(0) var<uniform> globals: Globals;
struct Out {
  @builtin(position) position: vec4f,
  @location(0) featureId: u32,
};
@vertex fn vs(@location(0) world: vec2f, @location(1) featureId: u32) -> Out {
  let halfViewport = globals.viewport * globals.camera.z * 0.5;
  let clip = vec2f(
    (world.x - globals.camera.x) / halfViewport.x,
    -(world.y - globals.camera.y) / halfViewport.y
  );
  var out: Out;
  out.position = vec4f(clip, 0.0, 1.0);
  out.featureId = featureId;
  return out;
}
@fragment fn fs(input: Out) -> @location(0) u32 {
  return input.featureId;
}`,Lx=6.2,jx=4.6,Dx=3.8,wn=4*1024*1024,Ux=Math.floor(wn/6),Of=Ux*6,vn=512*1024,Pf=512*1024,Ff=96,zx=96,Gx=18,Lf=96*1024*1024,Kx=2,kn=class t{static async create(e,s){if(!navigator.gpu)throw new Error("WebGPU is unavailable in this browser");let r=await navigator.gpu.requestAdapter({powerPreference:"high-performance"});if(!r)throw new Error("No WebGPU adapter is available");let a=await r.requestDevice(),n=await fetch(s,{cache:"default"});if(!n.ok)throw new Error(`Failed to load schematic manifest: ${n.status}`);let i=await n.json();if(!["prism.schematic_world_a0","prism.schematic_vector_a0"].includes(i.schema))throw new Error(`Unsupported schematic scene schema: ${i.schema}`);let o=i.featureTable||i.features,c=await fetch(new URL(o,s),{cache:"default"});if(!c.ok)throw new Error(`Failed to load schematic features: ${c.status}`);let l=Hx(await c.json());return new t(e,a,s,i,l)}constructor(e,s,r,a,n){this.canvas=e,this.device=s,this.manifestUrl=r,this.manifest=a,this.isNativeScene=a.schema==="prism.schematic_vector_a0",this.pages=a.pages||[],this.featuresByPage=n,this.featuresById=new Map;for(let m of Object.values(n))for(let h of m)this.featuresById.set(Number(h.id),h);this.context=e.getContext("webgpu"),this.format=navigator.gpu.getPreferredCanvasFormat(),this.context.configure({device:s,format:this.format,alphaMode:"opaque"}),this.flowCanvas=null,this.flowContext=null,this.globalBuffer=s.createBuffer({size:48,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.bindGroupLayout=s.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.FRAGMENT,sampler:{type:"filtering"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"float"}}]});let i=s.createShaderModule({code:Rx});this.pagePipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.bindGroupLayout]}),vertex:{module:i,entryPoint:"vs"},fragment:{module:i,entryPoint:"fs",targets:[{format:this.format}]},primitive:{topology:"triangle-list"}}),this.edgeLayout=s.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}}]});let o=s.createShaderModule({code:Nx});this.edgePipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:o,entryPoint:"vs",buffers:[{arrayStride:8,attributes:[{shaderLocation:0,offset:0,format:"float32x2"}]}]},fragment:{module:o,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"line-list"}}),this.edgeBindGroup=s.createBindGroup({layout:this.edgeLayout,entries:[{binding:0,resource:{buffer:this.globalBuffer}}]});let c=s.createShaderModule({code:Cx});this.highlightPipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:c,entryPoint:"vs",buffers:[{arrayStride:8,attributes:[{shaderLocation:0,offset:0,format:"float32x2"}]}]},fragment:{module:c,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"line-list"}}),this.highlightBufferSize=4*1024*1024,this.highlightBuffer=s.createBuffer({size:this.highlightBufferSize,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});let l=s.createShaderModule({code:Bx});this.netFlowPipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:l,entryPoint:"vs",buffers:[{arrayStride:16,attributes:[{shaderLocation:0,offset:0,format:"float32x2"},{shaderLocation:1,offset:8,format:"float32x2"}]}]},fragment:{module:l,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"triangle-list"}}),this.netFlowBuffer=s.createBuffer({size:Pf*4,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.globalUniformScratch=new Float32Array(12),this.pageUniformScratch=new Float32Array(8),this.imageUniformScratch=new Float32Array(8),this.vectorScratch=new Float32Array(wn),this.highlightScratch=new Float32Array(this.highlightBufferSize/4),this.netFlowScratch=new Float32Array(Pf),this.netTrackingCache=null,this.selectedIntrasheetLinkIndex=-1,this.truncatedHighlightCount=0,this.truncatedVectorCount=0,this.frameSerial=0,this.querySerial=0;let d=s.createShaderModule({code:Ox});this.vectorPipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:d,entryPoint:"vs",buffers:[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:"float32x2"},{shaderLocation:1,offset:8,format:"float32x4"}]}]},fragment:{module:d,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"triangle-list"}}),this.vectorBuffer=s.createBuffer({size:wn*4,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.vectorBuffers=[this.vectorBuffer];let f=s.createShaderModule({code:Px});this.imagePipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.bindGroupLayout]}),vertex:{module:f,entryPoint:"vs"},fragment:{module:f,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"triangle-list"}});let b=s.createShaderModule({code:Fx});this.pickPipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:b,entryPoint:"vs",buffers:[{arrayStride:12,attributes:[{shaderLocation:0,offset:0,format:"float32x2"},{shaderLocation:1,offset:8,format:"uint32"}]}]},fragment:{module:b,entryPoint:"fs",targets:[{format:"r32uint"}]},primitive:{topology:"triangle-list"}}),this.pickVertexBuffer=s.createBuffer({size:vn*12,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.pickReadBuffer=s.createBuffer({size:256,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),this.pickTexture=null,this.pickTextureSize=[0,0],this.pickPending=!1,this.vectorChunks=new Map,this.failedVectorChunks=new Map,this.nativeDetailState=new Map,this.domDetailPageIds=new Set,this.nativeDetailThresholds=new Map,this.residentVectorBytes=0,this.sampler=s.createSampler({magFilter:"linear",minFilter:"linear",mipmapFilter:"linear"}),this.placeholder=this.createSolidTexture([245,247,249,255]),this.pageResources=new Map,this.imageResources=new Map,this.loading=new Map,this.selectedPageId="",this.selectedFeatureId=0,this.activeNetUid="",this.showHierarchy=!0,this.downloadedBytes=0,this.world=a.worldBoundsMm,this.center=[(this.world.minX+this.world.maxX)/2,(this.world.minY+this.world.maxY)/2],this.scale=Math.max((this.world.maxX-this.world.minX)/900,(this.world.maxY-this.world.minY)/650,.1)*1.16,this.edgeBuffer=this.createEdgeBuffer();for(let m of this.pages)this.createPageResource(m)}createSolidTexture(e){let s=this.device.createTexture({size:[1,1],format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});return this.device.queue.writeTexture({texture:s},new Uint8Array(e),{bytesPerRow:4},[1,1]),s}createPageResource(e){let s=this.device.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),r={page:e,uniform:s,texture:this.placeholder,textureWidth:0,svgBlob:null,bindGroup:null};this.pageResources.set(e.id,r),this.updateBindGroup(r)}createImageResource(e){let s=this.device.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),r={path:e,uniform:s,texture:this.placeholder,loaded:!1,bindGroup:null};return this.imageResources.set(e,r),this.updateBindGroup(r),r}updateBindGroup(e){e.bindGroup=this.device.createBindGroup({layout:this.bindGroupLayout,entries:[{binding:0,resource:{buffer:this.globalBuffer}},{binding:1,resource:{buffer:e.uniform}},{binding:2,resource:this.sampler},{binding:3,resource:e.texture.createView()}]})}async loadImageTexture(e){let s=this.imageResources.get(e)||this.createImageResource(e);if(s.loaded)return s;let r=`image:${e}`;if(this.loading.has(r))return this.loading.get(r);let a=(async()=>{try{let n=await fetch(new URL(e,this.manifestUrl),{cache:"default"});if(!n.ok)throw new Error(`Failed to load schematic image ${e}: ${n.status}`);let i=await n.blob(),o=await createImageBitmap(i),c=this.device.createTexture({size:[o.width,o.height],format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});this.device.queue.copyExternalImageToTexture({source:o},{texture:c},[o.width,o.height]),o.close(),s.texture!==this.placeholder&&s.texture.destroy(),s.texture=c,s.loaded=!0,this.updateBindGroup(s)}finally{this.loading.delete(r)}return s})();return this.loading.set(r,a),a}createEdgeBuffer(){let e=new Map(this.pages.map(n=>[n.id,n])),s=[];for(let n of this.manifest.edges||[]){let i=e.get(n.source),o=e.get(n.target);!i||!o||s.push(i.worldX+i.widthMm/2,i.worldY+i.heightMm,o.worldX+o.widthMm/2,o.worldY)}let r=new Float32Array(s);if(!r.length)return null;let a=this.device.createBuffer({size:r.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});return this.device.queue.writeBuffer(a,0,r),{buffer:a,count:r.length/2}}resize(){let e=Math.min(devicePixelRatio||1,2),s=Math.max(1,Math.floor(this.canvas.clientWidth*e)),r=Math.max(1,Math.floor(this.canvas.clientHeight*e));(this.canvas.width!==s||this.canvas.height!==r)&&(this.canvas.width=s,this.canvas.height=r),this.flowCanvas&&(this.flowCanvas.width!==s||this.flowCanvas.height!==r)&&(this.flowCanvas.width=s,this.flowCanvas.height=r)}setFlowOverlayCanvas(e){e&&(this.flowCanvas=e,this.flowContext=e.getContext("webgpu"),this.flowContext.configure({device:this.device,format:this.format,alphaMode:"premultiplied"}))}writeGlobals(){let e=this.globalUniformScratch;e[0]=this.center[0],e[1]=this.center[1],e[2]=this.scale,e[3]=performance.now()*.001,e[4]=this.canvas.width,e[5]=this.canvas.height,this.device.queue.writeBuffer(this.globalBuffer,0,e)}pagePixelWidth(e){return e.widthMm/this.scale}pageSourcePixelsPerMm(e){let s=this.pagePixelWidth(e)/Math.max(1,e.sourceWidthMm||e.widthMm),r=e.heightMm/this.scale/Math.max(1,e.sourceHeightMm||e.heightMm);return Math.min(s,r)}pageNativeDetailThresholds(e){let s=this.nativeDetailThresholds.get(e.id);if(s)return s;let r=Math.max(1,e.sourceWidthMm||e.widthMm),a=Math.max(1,e.sourceHeightMm||e.heightMm),n=r*a,i=Math.max(0,e.featureCount||e.featureIds?.length||0)/Math.max(1,n),o=de(1-i*72,.84,1.08),c=de(Math.sqrt(Math.max(r,a)/Math.max(1,Math.min(r,a)))/1.18,.92,1.14),l=de(Lx*o*c,5,7.4),d={enter:l,exit:de(Math.min(l-1.2,jx*o),3.8,l-.7),prefetch:de(Math.min(l-2,Dx*o),3,l-1)};return this.nativeDetailThresholds.set(e.id,d),d}pageWantsNativeDetail(e){if(!this.pageHasNativeDetail(e))return!1;let s=this.pageSourcePixelsPerMm(e),r=this.nativeDetailState.get(e.id)===!0,a=this.pageNativeDetailThresholds(e),n=r?a.exit:a.enter,i=s>=n;return i!==r&&this.nativeDetailState.set(e.id,i),i}pageNativeDetailReady(e){if(this.domDetailPageIds.has(e.id)||!this.pageWantsNativeDetail(e))return!1;let s=this.vectorChunks.get(e.id);return!s?.loaded||!s.segments?.length&&!s.fills?.length?!1:this.visibleNativeImagesReady(e,s)}visibleNativeImagesReady(e,s){if(!s?.images?.length)return!0;let r=this.sourceViewportBounds(e,4),a=!0;for(let n of s.images){if(!Nt(n.bounds,r))continue;(this.imageResources.get(n.path)||this.createImageResource(n.path)).loaded||(a=!1,this.loadImageTexture(n.path).catch(()=>{}))}return a}visiblePages(){let e=this.canvas.width*this.scale/2,s=this.canvas.height*this.scale/2,r=this.center[0]-e,a=this.center[0]+e,n=this.center[1]-s,i=this.center[1]+s;return this.pages.filter(o=>o.worldX+o.widthMm>=r&&o.worldX<=a&&o.worldY+o.heightMm>=n&&o.worldY<=i)}worldViewportBounds(e=0){let s=this.canvas.width*this.scale/2,r=this.canvas.height*this.scale/2;return[this.center[0]-s-e,this.center[1]-r-e,this.center[0]+s+e,this.center[1]+r+e]}sourceViewportBounds(e,s=2.5){let r=this.worldViewportBounds(this.scale*8),a=(r[0]-e.worldX)/e.widthMm*e.sourceWidthMm-s,n=(r[1]-e.worldY)/e.heightMm*e.sourceHeightMm-s,i=(r[2]-e.worldX)/e.widthMm*e.sourceWidthMm+s,o=(r[3]-e.worldY)/e.heightMm*e.sourceHeightMm+s;return[Math.max(-s,Math.min(a,i)),Math.max(-s,Math.min(n,o)),Math.min(e.sourceWidthMm+s,Math.max(a,i)),Math.min(e.sourceHeightMm+s,Math.max(n,o))]}render(){this.frameSerial+=1,this.resize(),this.writeGlobals();let e=this.visiblePages(),s=this.device.createCommandEncoder(),r=s.beginRenderPass({colorAttachments:[{view:this.context.getCurrentTexture().createView(),clearValue:{r:.045,g:.055,b:.073,a:1},loadOp:"clear",storeOp:"store"}]});this.showHierarchy&&this.edgeBuffer&&(r.setPipeline(this.edgePipeline),r.setBindGroup(0,this.edgeBindGroup),r.setVertexBuffer(0,this.edgeBuffer.buffer),r.draw(this.edgeBuffer.count)),r.setPipeline(this.pagePipeline);for(let i of e){let o=this.pageResources.get(i.id),c=this.activeNetUid&&i.netUids.includes(this.activeNetUid),l=this.domDetailPageIds.has(i.id),d=!l&&this.pageNativeDetailReady(i),f=this.pageUniformScratch;f[0]=i.worldX,f[1]=i.worldY,f[2]=i.widthMm,f[3]=i.heightMm,f[4]=i.id===this.selectedPageId?1:0,f[5]=c?1:0,f[6]=this.activeNetUid?1:0,f[7]=d||l?1:0,this.device.queue.writeBuffer(o.uniform,0,f),r.setBindGroup(0,o.bindGroup),r.draw(6);let b=de(Math.ceil(this.pagePixelWidth(i)*1.3/512)*512,512,6144);o.textureWidth<b*.82&&this.loadPageTexture(i,b).catch(()=>{})}this.scheduleVisibleVectorLoads(e),this.drawVisibleImages(r,e),this.drawVisibleVectors(r,e);let a=this.writeNetTrackingOverlay();a&&!this.flowContext&&(r.setPipeline(this.netFlowPipeline),r.setBindGroup(0,this.edgeBindGroup),r.setVertexBuffer(0,this.netFlowBuffer),r.draw(a));let n=this.writeNetHighlights(e);return n&&(r.setPipeline(this.highlightPipeline),r.setBindGroup(0,this.edgeBindGroup),r.setVertexBuffer(0,this.highlightBuffer),r.draw(n)),r.end(),this.device.queue.submit([s.finish()]),this.renderFlowOverlay(a),this.evictVectorChunks(e),e}renderFlowOverlay(e){if(!this.flowContext)return;let s=this.device.createCommandEncoder(),r=s.beginRenderPass({colorAttachments:[{view:this.flowContext.getCurrentTexture().createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}]});e&&(r.setPipeline(this.netFlowPipeline),r.setBindGroup(0,this.edgeBindGroup),r.setVertexBuffer(0,this.netFlowBuffer),r.draw(e)),r.end(),this.device.queue.submit([s.finish()])}drawVisibleImages(e,s){if(!this.isNativeScene)return;let r=!1;for(let a of s){if(this.domDetailPageIds.has(a.id)||!this.pageNativeDetailReady(a))continue;let n=this.vectorChunks.get(a.id);if(!n?.images?.length)continue;let i=this.sourceViewportBounds(a,4);for(let o of n.images){if(!Nt(o.bounds,i))continue;let c=this.imageResources.get(o.path)||this.createImageResource(o.path);c.loaded||this.loadImageTexture(o.path).catch(()=>{});let l=o.worldOrigin||this.sourceToWorld(a,[o.xMm,o.yMm]),d=o.worldSize||this.sourceSizeToWorld(a,o.widthMm,o.heightMm),f=this.imageUniformScratch;f[0]=l[0],f[1]=l[1],f[2]=d[0],f[3]=d[1],f[4]=0,f[5]=0,f[6]=0,f[7]=0,this.device.queue.writeBuffer(c.uniform,0,f),r||(e.setPipeline(this.imagePipeline),r=!0),e.setBindGroup(0,c.bindGroup),e.draw(6)}}}drawVisibleVectors(e,s){if(!this.isNativeScene)return 0;let r=this.vectorScratch,a=0,n=0,i=0,o=0,c=!1,l=()=>{if(!a)return;let f=this.vectorBuffers[o];f||(f=this.device.createBuffer({size:wn*4,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.vectorBuffers.push(f)),this.device.queue.writeBuffer(f,0,r,0,a),c||(e.setPipeline(this.vectorPipeline),e.setBindGroup(0,this.edgeBindGroup),c=!0);let b=Math.floor(a/6);e.setVertexBuffer(0,f),e.draw(b),i+=b,o+=1,a=0},d=f=>f>Of||f>r.length?(n+=1,!1):((a+f>Of||a+f>r.length)&&l(),!0);for(let f of s){if(this.domDetailPageIds.has(f.id)||!this.pageHasNativeDetail(f))continue;let b=this.vectorChunks.get(f.id);if(!b?.segments?.length&&!b?.fills?.length||!this.pageNativeDetailReady(f))continue;b.lastUsedFrame=this.frameSerial;let m=this.sourceViewportBounds(f),h=Df(b.spatial,m);for(let u of h.fills){if(!Nt(u.bounds,m)||!d(18))continue;let g=this.featuresById.get(u.featureId),p=this.activeNetUid&&g?.netUid===this.activeNetUid,v=this.selectedFeatureId===u.featureId?[.24,.58,1,1]:p?[.06,1,.24,1]:this.activeNetUid&&Ar(g)?Kf(g,u.kind,u.color):Jo(g,u.kind,u.color),w=u.worldPoints||u.points.map(x=>this.sourceToWorld(f,x));a=c1(r,a,w[0],w[1],w[2],v)}for(let u of h.segments){if(!Nt(u.bounds,m))continue;let g=this.featuresById.get(u.featureId),p=this.activeNetUid&&g?.netUid===this.activeNetUid,y=this.selectedFeatureId===u.featureId,v=y?[.24,.58,1,1]:p?[.06,1,.24,1]:this.activeNetUid&&Ar(g)?Kf(g,u.kind,u.color):Jo(g,u.kind,u.color),w=this.segmentWorldWidth(f,u,g,p||y);for(let x of this.visibleSegmentParts(f,u,g)){if(!d(36))continue;let E=x.worldA||this.sourceToWorld(f,x.a),A=x.worldB||this.sourceToWorld(f,x.b);a=o1(r,a,E,A,w,v)}}}return l(),this.truncatedVectorCount=n,this.vectorTruncated=n>0,this.lastVectorVertices=i,this.lastVectorChunks=o,i}pageHasNativeDetail(e){return this.isNativeScene?e?.nativeDetail?.enabled!==!1:!1}scheduleVisibleVectorLoads(e){if(!this.isNativeScene)return;let s=[...this.vectorChunks.values()].filter(n=>n?.promise&&!n.loaded).length,r=Math.max(0,Kx-s);if(!r)return;let a=e.filter(n=>!this.domDetailPageIds.has(n.id)).filter(n=>this.pageHasNativeDetail(n)&&this.pageSourcePixelsPerMm(n)>=this.pageNativeDetailThresholds(n).prefetch).filter(n=>!this.vectorChunks.get(n.id)?.loaded&&!this.vectorChunks.get(n.id)?.promise).sort((n,i)=>{let o=Math.hypot(n.worldX+n.widthMm/2-this.center[0],n.worldY+n.heightMm/2-this.center[1]),c=Math.hypot(i.worldX+i.widthMm/2-this.center[0],i.worldY+i.heightMm/2-this.center[1]);return o-c});for(let n of a)if(this.loadPageVectors(n).catch(()=>{}),r-=1,!r)break}featurePrimitiveBounds(e,s){let r=this.vectorChunks.get(e.id);if(!r?.segments?.length&&!r?.fills?.length)return null;let a=[],n=[];for(let i of r.segments||[])i.featureId===s&&(a.push(i.a[0],i.b[0]),n.push(i.a[1],i.b[1]));for(let i of r.fills||[])if(i.featureId===s)for(let o of i.points||[])a.push(o[0]),n.push(o[1]);return a.length?[Math.min(...a),Math.min(...n),Math.max(...a),Math.max(...n)]:null}symbolClipBounds(e){if(this._symbolClipBounds||(this._symbolClipBounds=new Map),this._symbolClipBounds.has(e.id))return this._symbolClipBounds.get(e.id);let s=(this.featuresByPage[e.id]||[]).filter(r=>r?.kind==="symbol_body"&&r.boundsMm&&!String(r.sourceId||"").includes(":overplot")).map(r=>{let a=this.featurePrimitiveBounds(e,r.id)||r.boundsMm;return[a[0]-.02,a[1]-.02,a[2]+.02,a[3]+.02]}).filter(r=>{let a=r[2]-r[0],n=r[3]-r[1];return Math.max(a,n)<=12&&a*n<=80});return this._symbolClipBounds.set(e.id,s),s}visibleSegmentParts(e,s,r){if(s._visibleParts)return s._visibleParts;let a=String(r?.kind||""),n=String(r?.semanticRole||"");if(a!=="wire"&&n!=="wire")return s._visibleParts=[s],s._visibleParts;let i=[s];for(let o of this.symbolClipBounds(e)){let c=[];for(let l of i)c.push(...u1(l,o));if(i=c,!i.length)break}for(let o of i)o.worldA=js(e,o.a),o.worldB=js(e,o.b);return s._visibleParts=i,s._visibleParts}netTrackingSegments(){if(!this.activeNetUid)return{netUid:"",anchorsByPage:new Map,segments:[],intrasheetSegments:[]};let e=Number(this.selectedFeatureId||0),s=String(this.selectedFeatureKey||""),r=String(this.selectedSourceId||"");if(this.netTrackingCache?.netUid===this.activeNetUid&&this.netTrackingCache?.selectedFeatureId===e&&this.netTrackingCache?.selectedFeatureKey===s&&this.netTrackingCache?.selectedSourceId===r)return this.netTrackingCache;this.selectedIntrasheetLinkIndex=-1;let a=new Map(this.pages.map(h=>[h.id,h])),n=this.manifest.netToPages?.[this.activeNetUid]||[],i=n.length?n.map(h=>a.get(h)).filter(Boolean):this.pages.filter(h=>h.netUids?.includes(this.activeNetUid)),o=new Map;for(let h of i.slice(0,zx)){let u=this.netTrackingAnchorsForPage(h);u.length&&o.set(h.id,u)}let c=[],l=[];for(let[h,u]of o){let g=zf(r1(u),"intrasheet",h);c.push(...g),l.push(...g)}let d=[...o.entries()].map(([h,u])=>a1(a.get(h),u,{featureId:e,stableKey:s,sourceId:r})).filter(Boolean);c.push(...zf(d,"intersheet",""));let f=l.map((h,u)=>({...h,intrasheetIndex:u})),b=0,m=c.map((h,u)=>{if(h.type!=="intrasheet")return{...h,id:u};let g=b;return b+=1,{...h,id:u,intrasheetIndex:g}});return this.netTrackingCache={netUid:this.activeNetUid,selectedFeatureId:e,selectedFeatureKey:s,selectedSourceId:r,anchorsByPage:o,segments:m,intrasheetSegments:f},this.selectedIntrasheetLinkIndex>=this.netTrackingCache.intrasheetSegments.length&&(this.selectedIntrasheetLinkIndex=-1),this.netTrackingCache}netTrackingAnchorsForPage(e){let s=this.featuresByPage[e.id]||[],r=[];for(let a of s){if(a.netUid!==this.activeNetUid||!a.boundsMm||!t1(a))continue;let n=a.boundsMm,i=[(n[0]+n[2])/2,(n[1]+n[3])/2],o=this.sourceToWorld(e,i);r.push({pageId:e.id,featureId:Number(a.id||0),stableKey:String(a.stableKey||""),sourceId:String(a.sourceId||a.sourceUid||a.objectId||""),kind:a.kind||a.semanticRole||"",source:i,world:o,bounds:n,priority:s1(a)})}return r.sort((a,n)=>n.priority-a.priority||a.source[1]-n.source[1]||a.source[0]-n.source[0]),r}writeNetTrackingOverlay(){let e=this.netTrackingSegments();if(this.lastNetFlowSegments=e.segments.length,this.lastNetFlowIntrasheetSegments=e.intrasheetSegments.length,!e.segments.length)return this.lastNetFlowVertices=0,0;let s=this.worldViewportBounds(this.scale*96),r=this.netFlowScratch,a=0,n=0;for(let i of e.segments){if(!Nt(Gf(i),s))continue;let o=i.type==="intrasheet"&&i.intrasheetIndex===this.selectedIntrasheetLinkIndex,c=o?9.5:i.type==="intersheet"?8:4.8,l=o?2:i.type==="intersheet"?1:0,d=l1(r,a,i.a,i.b,c*this.scale,l,n,this.scale);if(d!==a&&(a=d,n+=Math.hypot(i.b[0]-i.a[0],i.b[1]-i.a[1])/Math.max(this.scale,1e-6),a+24>r.length))break}return a?(this.device.queue.writeBuffer(this.netFlowBuffer,0,r,0,a),this.lastNetFlowVertices=a/4,a/4):(this.lastNetFlowVertices=0,0)}cycleNetIntrasheetLink(e=1){let s=this.netTrackingSegments();if(!s.intrasheetSegments.length)return null;let r=s.intrasheetSegments.length;this.selectedIntrasheetLinkIndex=(this.selectedIntrasheetLinkIndex+e+r)%r;let a=s.intrasheetSegments[this.selectedIntrasheetLinkIndex];if(!a)return null;let n=Gf(a,14*this.scale);return this.center=[(n[0]+n[2])/2,(n[1]+n[3])/2],this.scale=Math.max((n[2]-n[0])/Math.max(1,this.canvas.width*.36),(n[3]-n[1])/Math.max(1,this.canvas.height*.3),this.scale*.35,.025),{pageId:a.pageId,segment:a}}writeNetHighlights(e){if(!this.activeNetUid)return 0;let s=this.highlightScratch,r=0,a=0;for(let n of e){let i=this.sourceViewportBounds(n,5);for(let o of this.featuresByPage[n.id]||[]){if(o.netUid!==this.activeNetUid||!o.boundsMm||!Nt(o.boundsMm,i))continue;let c=this.featureWorldBounds(n,o.boundsMm);if(r+16>s.length){a+=1;continue}s[r++]=c[0],s[r++]=c[1],s[r++]=c[2],s[r++]=c[1],s[r++]=c[2],s[r++]=c[1],s[r++]=c[2],s[r++]=c[3],s[r++]=c[2],s[r++]=c[3],s[r++]=c[0],s[r++]=c[3],s[r++]=c[0],s[r++]=c[3],s[r++]=c[0],s[r++]=c[1]}}return this.truncatedHighlightCount=a,r?(this.device.queue.writeBuffer(this.highlightBuffer,0,s,0,r),r/2):0}featureWorldBounds(e,s){return[e.worldX+s[0]/e.sourceWidthMm*e.widthMm,e.worldY+s[1]/e.sourceHeightMm*e.heightMm,e.worldX+s[2]/e.sourceWidthMm*e.widthMm,e.worldY+s[3]/e.sourceHeightMm*e.heightMm]}sourceToWorld(e,s){return[e.worldX+s[0]/e.sourceWidthMm*e.widthMm,e.worldY+s[1]/e.sourceHeightMm*e.heightMm]}sourceSizeToWorld(e,s,r){return[s/e.sourceWidthMm*e.widthMm,r/e.sourceHeightMm*e.heightMm]}async loadPageVectors(e){if(!this.pageHasNativeDetail(e)||!e.chunks?.lod2)return null;let s=this.vectorChunks.get(e.id);if(s?.loaded)return s;if(s?.promise)return s.promise;let r=(async()=>{try{let a=await fetch(new URL(e.chunks.lod2,this.manifestUrl));if(!a.ok)throw new Error(`Failed to load schematic vector chunk ${e.id}: ${a.status}`);let n=await a.json(),i=qx(n.primitives||[]);Wx(e,i);let c=JSON.stringify(n).length,l={loaded:!0,segments:i.segments,fills:i.fills,images:i.images,spatial:e1(i),unsupported:n.unsupported||[],bytes:c,lastUsedFrame:this.frameSerial};return this.vectorChunks.set(e.id,l),this.failedVectorChunks.delete(e.id),this.residentVectorBytes+=c,l}catch(a){let n=this.failedVectorChunks.get(e.id)||{count:0,message:""};throw this.failedVectorChunks.set(e.id,{count:n.count+1,message:a?.message||String(a)}),this.vectorChunks.delete(e.id),a}})();return this.vectorChunks.set(e.id,{loaded:!1,promise:r,segments:[]}),r}evictVectorChunks(e){if(this.residentVectorBytes<=Lf)return;let s=new Set(e.map(a=>a.id)),r=[...this.vectorChunks.entries()].filter(([,a])=>a?.loaded).filter(([a])=>!s.has(a)&&a!==this.selectedPageId).sort((a,n)=>(a[1].lastUsedFrame||0)-(n[1].lastUsedFrame||0));for(let[a,n]of r)if(this.vectorChunks.delete(a),this.residentVectorBytes=Math.max(0,this.residentVectorBytes-(n.bytes||0)),this.residentVectorBytes<=Lf*.82)break}stats(){let e=this.visiblePages(),s=e.map(a=>this.pageSourcePixelsPerMm(a)),r=e.map(a=>this.pageNativeDetailThresholds(a).enter);return{residentVectorBytes:this.residentVectorBytes,vectorChunks:[...this.vectorChunks.values()].filter(a=>a?.loaded).length,vectorLoads:[...this.vectorChunks.values()].filter(a=>a?.promise&&!a.loaded).length,failedVectorChunks:this.failedVectorChunks.size,vectorVertices:this.lastVectorVertices||0,vectorDrawChunks:this.lastVectorChunks||0,truncatedVectors:this.truncatedVectorCount||0,nativeDetailPages:[...this.nativeDetailState.values()].filter(Boolean).length,nativePxPerMm:Number((Math.max(0,...s)||0).toFixed(2)),nativeThresholdPxPerMm:Number((r.length?Math.min(...r):0).toFixed(2)),domDetailPages:this.domDetailPageIds.size,netFlowSegments:this.lastNetFlowSegments||0,netFlowIntrasheetSegments:this.lastNetFlowIntrasheetSegments||0,netFlowVertices:this.lastNetFlowVertices||0}}setDomDetailPageIds(e){this.domDetailPageIds=new Set(e||[])}async loadPageTexture(e,s){let r=`${e.id}:${s}`;if(this.loading.has(r))return this.loading.get(r);let a=this.pageResources.get(e.id);if(!a||a.textureWidth>=s)return;let n=(async()=>{if(!a.svgBlob){let c=await fetch(new URL(Vx(e),this.manifestUrl));if(!c.ok)throw new Error(`Failed to load schematic page ${e.name}: ${c.status}`);a.svgBlob=await c.blob(),this.downloadedBytes+=a.svgBlob.size}let i=a.svgBlob,o=URL.createObjectURL(i);try{let c=new Image;if(c.decoding="async",c.src=o,await c.decode(),a.textureWidth>=s)return;let l=Math.max(64,Math.round(s*e.heightMm/e.widthMm)),d=new OffscreenCanvas(s,l),f=d.getContext("2d",{alpha:!1});f.fillStyle="#ffffff",f.fillRect(0,0,s,l),f.drawImage(c,0,0,s,l);let b=await createImageBitmap(d),m=this.device.createTexture({size:[s,l],format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});this.device.queue.copyExternalImageToTexture({source:b},{texture:m},[s,l]),b.close(),a.texture!==this.placeholder&&a.texture.destroy(),a.texture=m,a.textureWidth=s,this.updateBindGroup(a)}finally{URL.revokeObjectURL(o),this.loading.delete(r)}})();return this.loading.set(r,n),n}preloadOverview(){let e=[...this.pages],s=async()=>{for(;e.length;){let r=e.shift();await this.loadPageTexture(r,512).catch(()=>{})}};return Promise.all(Array.from({length:Math.min(4,e.length)},s))}screenToWorld(e,s){let r=this.canvas.getBoundingClientRect(),a=(e-r.left)*this.canvas.width/r.width,n=(s-r.top)*this.canvas.height/r.height;return[this.center[0]+(a-this.canvas.width/2)*this.scale,this.center[1]+(n-this.canvas.height/2)*this.scale]}worldToScreen(e,s){let r=this.canvas.clientWidth/this.canvas.width,a=this.canvas.clientHeight/this.canvas.height;return[((e-this.center[0])/this.scale+this.canvas.width/2)*r,((s-this.center[1])/this.scale+this.canvas.height/2)*a]}hitPage(e,s){let[r,a]=this.screenToWorld(e,s);return[...this.pages].reverse().find(n=>r>=n.worldX&&r<=n.worldX+n.widthMm&&a>=n.worldY&&a<=n.worldY+n.heightMm)||null}async pickFeature(e,s){if(!this.isNativeScene)return this.hitFeature(e,s);let r=this.hitPage(e,s);if(!r)return null;if(!this.pageHasNativeDetail(r))return this.hitFeature(e,s);await this.loadPageVectors(r);let a=await this.gpuPickFeature(r,e,s);return a&&!Er(a)?{page:r,feature:a,source:this.clientToSource(r,e,s),native:!0,gpu:!0}:this.hitFeature(e,s)}hitFeature(e,s){let r=this.hitPage(e,s);if(!r)return null;let[a,n]=this.clientToSource(r,e,s),i=Math.max(.45,5*this.scale*this.canvas.width/Math.max(1,this.canvas.clientWidth)*r.sourceWidthMm/r.widthMm),o=this.hitResidentVectorFeature(r,a,n,i);if(o)return{page:r,feature:o,source:[a,n],native:!0};let c=this.hitSymbolInterior(r,a,n);if(c)return{page:r,feature:c,source:[a,n],native:!0,interior:!0};let l=(this.featuresByPage[r.id]||[]).filter(d=>{if(Er(d))return!1;let f=d.boundsMm;return f&&a>=f[0]-i&&a<=f[2]+i&&n>=f[1]-i&&n<=f[3]+i}).map(d=>({feature:d,priority:Sr(d),area:Math.max(1e-4,(d.boundsMm[2]-d.boundsMm[0])*(d.boundsMm[3]-d.boundsMm[1]))})).sort((d,f)=>f.priority-d.priority||d.area-f.area);return{page:r,feature:l[0]?.feature||null,source:[a,n]}}hitSymbolInterior(e,s,r){let a=null;for(let n of this.featuresByPage[e.id]||[]){let i=String(n?.kind||"");if(i!=="symbol_body"&&i!=="symbol_instance"||String(n?.sourceId||"").includes(":overplot"))continue;let o=n.boundsMm;if(!o||s<o[0]||s>o[2]||r<o[1]||r>o[3])continue;let c=Math.max(1e-4,(o[2]-o[0])*(o[3]-o[1])),l=(i==="symbol_body"?0:1e6)+c;(!a||l<a.score)&&(a={feature:n,score:l})}return a?.feature||null}clientToSource(e,s,r){let[a,n]=this.screenToWorld(s,r);return[(a-e.worldX)/e.widthMm*e.sourceWidthMm,(n-e.worldY)/e.heightMm*e.sourceHeightMm]}ensurePickTexture(){this.pickTexture&&this.pickTextureSize[0]===this.canvas.width&&this.pickTextureSize[1]===this.canvas.height||(this.pickTexture&&this.pickTexture.destroy(),this.pickTexture=this.device.createTexture({size:[this.canvas.width,this.canvas.height],format:"r32uint",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC}),this.pickTextureSize=[this.canvas.width,this.canvas.height])}writePickVectors(e){let s=new ArrayBuffer(vn*12),r=new DataView(s),a=0,n=[];for(let i of e){let o=this.vectorChunks.get(i.id);if(!o?.segments?.length&&!o?.fills?.length&&!o?.images?.length)continue;let c=this._pickSourcePointByPage?.get(i.id),l=c?[c[0]-2.5,c[1]-2.5,c[0]+2.5,c[1]+2.5]:[0,0,i.sourceWidthMm,i.sourceHeightMm],d=Df(o.spatial,l);for(let f of d.images){if(!Nt(f.bounds,l))continue;let b=this.featuresById.get(f.featureId);!b||Er(b)||n.push({page:i,image:f,feature:b,priority:Sr(b)-5})}for(let f of d.fills){if(!Nt(f.bounds,l))continue;let b=this.featuresById.get(f.featureId);!b||Er(b)||n.push({page:i,fill:f,feature:b,priority:Sr(b)-2})}for(let f of d.segments){if(!Nt(f.bounds,l))continue;let b=this.featuresById.get(f.featureId);!b||Er(b)||n.push({page:i,segment:f,feature:b,priority:Sr(b)})}}n.sort((i,o)=>i.priority-o.priority);for(let{page:i,segment:o,fill:c,image:l,feature:d}of n){if(a+6>vn)break;if(l){let f=this.sourceToWorld(i,[l.xMm,l.yMm]),b=this.sourceToWorld(i,[l.xMm+l.widthMm,l.yMm]),m=this.sourceToWorld(i,[l.xMm,l.yMm+l.heightMm]),h=this.sourceToWorld(i,[l.xMm+l.widthMm,l.yMm+l.heightMm]);a=Yo(r,a,f,b,m,l.featureId),a=Yo(r,a,m,b,h,l.featureId)}else if(c){let f=c.worldPoints||c.points.map(b=>this.sourceToWorld(i,b));a=Yo(r,a,f[0],f[1],f[2],c.featureId)}else{let f=Math.max(this.segmentWorldWidth(i,o,d,!1),this.scale*7);for(let b of this.visibleSegmentParts(i,o,d)){if(a+6>vn)break;let m=b.worldA||this.sourceToWorld(i,b.a),h=b.worldB||this.sourceToWorld(i,b.b);a=f1(r,a,m,h,f,o.featureId)}}}return a?(this.device.queue.writeBuffer(this.pickVertexBuffer,0,s,0,a*12),a):0}async gpuPickFeature(e,s,r){if(this.pickPending)return null;let a=this.clientToSource(e,s,r);this._pickSourcePointByPage=new Map([[e.id,a]]);let n=this.writePickVectors([e]);if(this._pickSourcePointByPage=null,!n)return null;this.resize(),this.writeGlobals(),this.ensurePickTexture();let i=this.canvas.getBoundingClientRect(),o=Math.max(0,Math.min(this.canvas.width-1,Math.floor((s-i.left)*this.canvas.width/i.width))),c=Math.max(0,Math.min(this.canvas.height-1,Math.floor((r-i.top)*this.canvas.height/i.height))),l=this.device.createCommandEncoder(),d=l.beginRenderPass({colorAttachments:[{view:this.pickTexture.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}]});d.setPipeline(this.pickPipeline),d.setBindGroup(0,this.edgeBindGroup),d.setVertexBuffer(0,this.pickVertexBuffer),d.draw(n),d.end(),l.copyTextureToBuffer({texture:this.pickTexture,origin:{x:o,y:c}},{buffer:this.pickReadBuffer,bytesPerRow:256,rowsPerImage:1},{width:1,height:1,depthOrArrayLayers:1}),this.pickPending=!0,this.device.queue.submit([l.finish()]);try{await this.pickReadBuffer.mapAsync(GPUMapMode.READ);let f=new DataView(this.pickReadBuffer.getMappedRange()).getUint32(0,!0);return this.pickReadBuffer.unmap(),f&&this.featuresById.get(f)||null}finally{this.pickReadBuffer.mapState==="mapped"&&this.pickReadBuffer.unmap(),this.pickPending=!1}}hitResidentVectorFeature(e,s,r,a){if(!this.isNativeScene)return null;let n=this.vectorChunks.get(e.id);if(!n?.loaded)return null;let i=null;for(let o of n.segments){let c=this.featuresById.get(o.featureId),l=Math.max(a,(o.widthMm||0)*.5+a*.45);if(c)for(let d of this.visibleSegmentParts(e,o,c)){let f=d1([s,r],d.a,d.b);if(f>l)continue;let b=f-Sr(c)*.025+(Ar(c)?0:8);(!i||b<i.score)&&(i={feature:c,score:b})}}return i?.feature||null}segmentWorldWidth(e,s,r,a){let n=(s.widthMm||.15)/Math.max(1,e.sourceWidthMm)*e.widthMm;return Math.max(n,this.scale*i1(r,s.kind,a))}pan(e,s){let r=this.canvas.width/Math.max(1,this.canvas.clientWidth);this.center[0]-=e*this.scale*r,this.center[1]-=s*this.scale*r}zoom(e,s,r){let a=this.screenToWorld(s,r);this.scale=de(this.scale*Math.exp(e*.0015),.015,16);let n=this.screenToWorld(s,r);this.center[0]+=a[0]-n[0],this.center[1]+=a[1]-n[1]}framePage(e){e&&(this.resize(),this.center=[e.worldX+e.widthMm/2,e.worldY+e.heightMm/2],this.scale=Math.max(e.widthMm/Math.max(1,this.canvas.width*.88),e.heightMm/Math.max(1,this.canvas.height*.84)))}frameWorld(){this.resize(),this.center=[(this.world.minX+this.world.maxX)/2,(this.world.minY+this.world.maxY)/2],this.scale=Math.max((this.world.maxX-this.world.minX)/Math.max(1,this.canvas.width*.9),(this.world.maxY-this.world.minY)/Math.max(1,this.canvas.height*.88),.05)}};function Vx(t){return t.thumbnail?.path||t.svg}function Hx(t){if(t.schema==="prism.schematic_vector_a0.features"){let e=new Map((t.features||[]).map(r=>[Number(r.id),r])),s={};for(let[r,a]of Object.entries(t.pages||{}))s[r]=a.map(n=>e.get(Number(n))).filter(Boolean);return s}return t.pages||{}}function qx(t){let e=[],s=[],r=[];for(let a of t){let n=Number(a.featureId||0);if(!n)continue;if(a.kind==="plotimage"&&a.image?.path){let y=a.xMm||0,v=a.yMm||0,w=a.widthMm||0,x=a.heightMm||0;r.push({featureId:n,kind:a.kind,xMm:y,yMm:v,widthMm:w,heightMm:x,bounds:[y,v,y+w,v+x],path:a.image.path});continue}let i=String(a.semanticRole||""),o=a.radiusMm||a.diameterMm/2||0,c=String(a.fill||"").toUpperCase()==="FILLED_SHAPE",l=a.widthMm||a.pen_widthMm||(i==="junction"?.08:.15),d=String(a.lineStyle||a.line_style||"DEFAULT").toUpperCase(),f=a.color||a.strokeColor||a.style?.color||"",b=a.fillColor||a.color||a.style?.color||"",m=(y,v)=>Qx(e,{featureId:n,kind:a.kind,widthMm:l,lineStyle:d,color:f},y,v),h=a.x1Mm,u=a.y1Mm,g=a.x2Mm,p=a.y2Mm;if(a.trianglesMm?.length){for(let y of a.trianglesMm)Array.isArray(y)&&y.length===3&&s.push({featureId:n,kind:a.kind,color:b,points:y,bounds:Vf(y)});if(a.pointsMm?.length>=2){for(let y=1;y<a.pointsMm.length;y+=1)m(a.pointsMm[y-1],a.pointsMm[y]);Uf(a)&&m(a.pointsMm[a.pointsMm.length-1],a.pointsMm[0])}}else if(a.pointsMm?.length>=2){c&&a.pointsMm.length>=3&&Jx(s,n,a.kind,a.pointsMm,b);for(let y=1;y<a.pointsMm.length;y+=1)m(a.pointsMm[y-1],a.pointsMm[y]);Uf(a)&&m(a.pointsMm[a.pointsMm.length-1],a.pointsMm[0])}else if(a.polylinesMm?.length){for(let y of a.polylinesMm)if(!(!Array.isArray(y)||y.length<2))for(let v=1;v<y.length;v+=1)m(y[v-1],y[v])}else if(Number.isFinite(h)&&Number.isFinite(u)&&Number.isFinite(g)&&Number.isFinite(p))a.kind==="rect"?(c&&$x(s,n,a.kind,[h,u,g,p],b),m([h,u],[g,u]),m([g,u],[g,p]),m([g,p],[h,p]),m([h,p],[h,u])):m([h,u],[g,p]);else if(Number.isFinite(a.cxMm)&&Number.isFinite(a.cyMm)){let y=a.radiusMm||a.diameterMm/2||.4;c&&Yx(s,n,a.kind,[a.cxMm,a.cyMm],y,b),Zx(e,{featureId:n,kind:a.kind,widthMm:l,lineStyle:d,color:f},[a.cxMm,a.cyMm],y)}else if(a.contoursMm?.length){for(let y of a.contoursMm)if(!(!Array.isArray(y)||y.length<2)){for(let v=1;v<y.length;v+=1)m(y[v-1],y[v]);m(y[y.length-1],y[0])}}else if(Number.isFinite(a.start_xMm)&&Number.isFinite(a.start_yMm)&&Number.isFinite(a.end_xMm)&&Number.isFinite(a.end_yMm))Number.isFinite(a.mid_xMm)&&Number.isFinite(a.mid_yMm)?(m([a.start_xMm,a.start_yMm],[a.mid_xMm,a.mid_yMm]),m([a.mid_xMm,a.mid_yMm],[a.end_xMm,a.end_yMm])):m([a.start_xMm,a.start_yMm],[a.end_xMm,a.end_yMm]);else if(Number.isFinite(a.start_xMm)&&Number.isFinite(a.start_yMm)&&Number.isFinite(a.mid_xMm)&&Number.isFinite(a.mid_yMm)&&Number.isFinite(a.end_xMm)&&Number.isFinite(a.end_yMm))m([a.start_xMm,a.start_yMm],[a.mid_xMm,a.mid_yMm]),m([a.mid_xMm,a.mid_yMm],[a.end_xMm,a.end_yMm]);else if(a.boundsMm&&a.kind!=="text"){let[y,v,w,x]=a.boundsMm;m([y,v],[w,v]),m([w,v],[w,x]),m([w,x],[y,x]),m([y,x],[y,v])}}return{segments:e,fills:s,images:r}}function Wx(t,e){for(let s of e.segments||[])s.worldA=js(t,s.a),s.worldB=js(t,s.b);for(let s of e.fills||[])s.worldPoints=s.points.map(r=>js(t,r));for(let s of e.images||[])s.worldOrigin=js(t,[s.xMm,s.yMm]),s.worldSize=Xx(t,s.widthMm,s.heightMm)}function js(t,e){return[t.worldX+e[0]/t.sourceWidthMm*t.widthMm,t.worldY+e[1]/t.sourceHeightMm*t.heightMm]}function Xx(t,e,s){return[e/t.sourceWidthMm*t.widthMm,s/t.sourceHeightMm*t.heightMm]}function $x(t,e,s,r,a){let[n,i,o,c]=r;t.push({featureId:e,kind:s,color:a,points:[[n,i],[o,i],[n,c]],bounds:[n,i,o,c]},{featureId:e,kind:s,color:a,points:[[n,c],[o,i],[o,c]],bounds:[n,i,o,c]})}function Yx(t,e,s,r,a,n){for(let o=0;o<36;o+=1){let c=o/36*Math.PI*2,l=(o+1)/36*Math.PI*2;t.push({featureId:e,kind:s,color:n,points:[r,[r[0]+Math.cos(c)*a,r[1]+Math.sin(c)*a],[r[0]+Math.cos(l)*a,r[1]+Math.sin(l)*a]],bounds:[r[0]-a,r[1]-a,r[0]+a,r[1]+a]})}}function Jx(t,e,s,r,a){let n=r[0],i=Vf(r);for(let o=2;o<r.length;o+=1)t.push({featureId:e,kind:s,color:a,points:[n,r[o-1],r[o]],bounds:i})}function Qx(t,e,s,r){let a=jf(s,r,e.widthMm||.15),n=e.lineStyle||"DEFAULT";if(!["DASH","DASHED","DOT","DOTTED","DASHDOT","DASH_DOT"].includes(n)){t.push({...e,a:s,b:r,bounds:a});return}let i=r[0]-s[0],o=r[1]-s[1],c=Math.hypot(i,o);if(c<1e-6)return;let l=i/c,d=o/c,f=Math.max(e.widthMm*4,.45),b=n.includes("DOT")?[f*.8,f*.75,f*3,f*.75]:[f*3,f*1.5],m=0,h=0;for(;m<c;){let u=Math.min(b[h%b.length],c-m);if(h%2===0){let g=[s[0]+l*m,s[1]+d*m],p=[s[0]+l*(m+u),s[1]+d*(m+u)];t.push({...e,a:g,b:p,bounds:jf(g,p,e.widthMm||.15)})}m+=u,h+=1}}function Zx(t,e,s,r){for(let n=0;n<32;n+=1){let i=n/32*Math.PI*2,o=(n+1)/32*Math.PI*2;t.push({...e,a:[s[0]+Math.cos(i)*r,s[1]+Math.sin(i)*r],b:[s[0]+Math.cos(o)*r,s[1]+Math.sin(o)*r],bounds:[s[0]-r,s[1]-r,s[0]+r,s[1]+r]})}}function Vf(t,e=0){let s=1/0,r=1/0,a=-1/0,n=-1/0;for(let i of t||[])s=Math.min(s,i[0]),r=Math.min(r,i[1]),a=Math.max(a,i[0]),n=Math.max(n,i[1]);return Number.isFinite(s)?[s-e,r-e,a+e,n+e]:[0,0,0,0]}function jf(t,e,s=0){let r=Math.max(.05,s*.5);return[Math.min(t[0],e[0])-r,Math.min(t[1],e[1])-r,Math.max(t[0],e[0])+r,Math.max(t[1],e[1])+r]}function Nt(t,e){return!t||!e?!0:t[0]<=e[2]&&t[2]>=e[0]&&t[1]<=e[3]&&t[3]>=e[1]}function e1(t){let e={cellSize:Gx,cells:new Map,segments:t.segments||[],fills:t.fills||[],images:t.images||[],queryId:0};for(let s of e.segments)Xo(e,"segments",s);for(let s of e.fills)Xo(e,"fills",s);for(let s of e.images)Xo(e,"images",s);return e}function Xo(t,e,s){let r=s.bounds;if(!r)return;let a=Math.floor(r[0]/t.cellSize),n=Math.floor(r[2]/t.cellSize),i=Math.floor(r[1]/t.cellSize),o=Math.floor(r[3]/t.cellSize);for(let c=i;c<=o;c+=1)for(let l=a;l<=n;l+=1){let d=`${l}:${c}`,f=t.cells.get(d);f||(f={segments:[],fills:[],images:[]},t.cells.set(d,f)),f[e].push(s)}}function Df(t,e){if(!t)return{segments:[],fills:[],images:[]};t.queryId=(t.queryId||0)+1;let s=t.queryId,r={segments:[],fills:[],images:[]},a=Math.floor(e[0]/t.cellSize),n=Math.floor(e[2]/t.cellSize),i=Math.floor(e[1]/t.cellSize),o=Math.floor(e[3]/t.cellSize);for(let c=i;c<=o;c+=1)for(let l=a;l<=n;l+=1){let d=t.cells.get(`${l}:${c}`);d&&($o(d.segments,r.segments,s,"segments"),$o(d.fills,r.fills,s,"fills"),$o(d.images,r.images,s,"images"))}return r}function $o(t,e,s,r){let a=`_${r}QueryId`;for(let n of t)n[a]!==s&&(n[a]=s,e.push(n))}function Uf(t){let e=String(t.kind||"");if(String(t.fill||"").toUpperCase()==="FILLED_SHAPE"||t.closed===!0||["polygon","fill"].includes(e))return!0;let r=t.pointsMm||[];if(r.length>=3){let a=r[0],n=r[r.length-1];return Math.hypot(a[0]-n[0],a[1]-n[1])<1e-6}return!1}function Ar(t){return!!t?.netUid}function t1(t){let e=String(t?.kind||""),s=String(t?.semanticRole||"");return e==="pin"||e==="pin_body"||e==="label"||e==="global_label"||e==="hierarchical_label"||e==="netclass_flag"||e==="power_symbol"||e==="power_port"||s==="label"||s==="global_label"||s==="hierarchical_label"}function s1(t){let e=String(t?.kind||""),s=String(t?.semanticRole||"");return e==="global_label"||s==="global_label"?130:e==="hierarchical_label"||s==="hierarchical_label"?125:e==="label"||s==="label"?118:e==="pin"||e==="pin_body"?106:e==="power_symbol"||e==="power_port"||e==="netclass_flag"?98:50}function r1(t){if(t.length<=Ff)return t;let e=t.slice(0,Ff);return e.sort((s,r)=>s.source[1]-r.source[1]||s.source[0]-r.source[0]),e}function a1(t,e,s={}){if(!t||!e?.length)return null;let r=s.featureId||s.stableKey||s.sourceId?e.find(l=>s.featureId&&Number(l.featureId||0)===Number(s.featureId)||s.stableKey&&l.stableKey===s.stableKey||s.sourceId&&l.sourceId===s.sourceId):null;if(r)return{...r,kind:"selected-net-occurrence",priority:200};let a=e.filter(l=>l.priority>=118).slice(0,16),n=a.length?a:e.slice(0,16),i=0,o=0;for(let l of n)i+=l.world[0],o+=l.world[1];let c=[i/n.length,o/n.length];return{pageId:t.id,featureId:n[0]?.featureId||0,kind:"page-net-occurrence",source:[0,0],world:c,bounds:[c[0],c[1],c[0],c[1]],priority:1}}function zf(t,e,s){if(!t||t.length<2)return[];let r=t.map(i=>({...i})).sort((i,o)=>i.world[1]-o.world[1]||i.world[0]-o.world[0]),a=[],n=r.shift();for(;r.length;){let i=0,o=1/0;for(let l=0;l<r.length;l+=1){let d=r[l],f=Math.hypot(d.world[0]-n.world[0],d.world[1]-n.world[1]);f<o&&(o=f,i=l)}let c=r.splice(i,1)[0];a.push({type:e,pageId:s||n.pageId||c.pageId||"",a:n.world,b:c.world,sourceFeatureIds:[n.featureId,c.featureId].filter(Boolean)}),n=c}return a}function Gf(t,e=0){return[Math.min(t.a[0],t.b[0])-e,Math.min(t.a[1],t.b[1])-e,Math.max(t.a[0],t.b[0])+e,Math.max(t.a[1],t.b[1])+e]}function Sr(t){let e=String(t?.kind||""),r=String(t?.semanticRole||"")||e;return r==="pin_number"||r==="pin_name"?120:r==="pin_body"||e==="pin"?110:r==="symbol_reference"||r==="symbol_value"?92:e==="junction"||e==="no_connect"?88:e==="wire"||e==="bus"||e==="bus_entry"?78:r==="symbol_body"||e==="symbol_body"?45:e==="symbol_instance"||e==="symbol_overplot"?30:e==="text"||String(r).includes("text")?24:10}function Er(t){let e=String(t?.kind||""),s=String(t?.semanticRole||"");if(e==="page"||e==="sheet_header")return!0;if(e==="graphic_rect"&&s==="graphic_rect"&&!t?.netUid&&!t?.componentUid){let r=t.boundsMm||[];return r[2]-r[0]>150&&r[3]-r[1]>120}return!1}function n1(t){if(!t||typeof t!="string")return null;let s=t.trim().match(/^#([0-9a-f]{6})([0-9a-f]{2})?$/i);if(!s)return null;let r=s[1],a=s[2]??"ff";return[parseInt(r.slice(0,2),16)/255,parseInt(r.slice(2,4),16)/255,parseInt(r.slice(4,6),16)/255,parseInt(a,16)/255]}function Jo(t,e,s=""){let r=n1(s||t?.color||"");return t?.kind==="dnp_marker"?r||[.86,.04,.05,.85]:t?.dnp&&["symbol_reference","symbol_value","symbol_text"].includes(String(t?.kind||""))?[.5,.52,.54,.56]:r||(t?.dnp?[.5,.52,.54,.56]:Ar(t)?[.12,.56,.2,.96]:t?.kind==="pin_name"?[0,.28,.31,.96]:t?.kind==="pin_number"?[.45,.17,.16,.96]:t?.kind==="pin_body"?[.28,.18,.18,.88]:t?.kind==="symbol_body"||t?.kind==="symbol_instance"?[.42,.18,.18,.72]:t?.kind==="symbol_reference"||t?.kind==="symbol_value"?[.05,.13,.16,.94]:t?.kind==="text"||String(e||"").startsWith("text")?[.05,.13,.16,.94]:[.16,.17,.19,.7])}function Kf(t,e,s=""){let r=Jo(t,e,s);return[r[0]*.72,r[1]*.72,r[2]*.72,Math.min(r[3],.38)]}function i1(t,e,s){return s?5.5:t?.kind==="dnp_marker"?3:["pin_name","pin_number"].includes(String(t?.kind||""))?1.5:t?.kind==="pin_body"?1.7:String(e||"").startsWith("text")?1.35:e==="bus"||t?.kind==="bus"?4.2:Ar(t)?2.6:t?.kind==="symbol_body"||t?.kind==="symbol_instance"||t?.kind==="sheet"?1.5:1.25}function xn(t,e,s,r){return t[e++]=s[0],t[e++]=s[1],t[e++]=r[0],t[e++]=r[1],t[e++]=r[2],t[e++]=r[3],e}function o1(t,e,s,r,a,n){let i=Hf(s,r,a);if(!i)return e;for(let o of i)e=xn(t,e,o,n);return e}function c1(t,e,s,r,a,n){return e=xn(t,e,s,n),e=xn(t,e,r,n),e=xn(t,e,a,n),e}function Ls(t,e,s,r,a){return t[e++]=s[0],t[e++]=s[1],t[e++]=r,t[e++]=a,e}function l1(t,e,s,r,a,n,i,o){let c=r[0]-s[0],l=r[1]-s[1],d=Math.hypot(c,l);if(d<1e-6||e+24>t.length)return e;let f=a*.5,b=c/d,h=-(l/d)*f,u=b*f,g=[s[0]+h,s[1]+u],p=[s[0]-h,s[1]-u],y=[r[0]+h,r[1]+u],v=[r[0]-h,r[1]-u],w=i+d/Math.max(o,1e-6);return e=Ls(t,e,g,i,n),e=Ls(t,e,p,i,n),e=Ls(t,e,y,w,n),e=Ls(t,e,y,w,n),e=Ls(t,e,p,i,n),e=Ls(t,e,v,w,n),e}function Hf(t,e,s){let r=e[0]-t[0],a=e[1]-t[1],n=Math.hypot(r,a);if(n<1e-6)return null;let i=s*.5,o=r/n*i,c=a/n*i,l=-a/n*i,d=r/n*i,f=[t[0]-o,t[1]-c],b=[e[0]+o,e[1]+c],m=[f[0]+l,f[1]+d],h=[f[0]-l,f[1]-d],u=[b[0]+l,b[1]+d],g=[b[0]-l,b[1]-d];return[m,h,u,u,h,g]}function d1(t,e,s){let r=s[0]-e[0],a=s[1]-e[1],n=r*r+a*a||1,i=de(((t[0]-e[0])*r+(t[1]-e[1])*a)/n,0,1),o=e[0]+r*i,c=e[1]+a*i;return Math.hypot(t[0]-o,t[1]-c)}function u1(t,e){let[s,r,a,n]=e,[i,o]=t.a,[c,l]=t.b,d=1e-6,f=(b,m)=>({...t,a:b,b:m});if(Math.abs(o-l)<=d){let b=o;if(b<r-d||b>n+d)return[t];let m=Math.min(i,c),h=Math.max(i,c),u=Math.max(m,s),g=Math.min(h,a);if(g<=u+d)return[t];let p=[],y=i<=c;if(m<u-d){let v=y?[m,b]:[u,b],w=y?[u,b]:[m,b];p.push(f(v,w))}if(g<h-d){let v=y?[g,b]:[h,b],w=y?[h,b]:[g,b];p.push(f(v,w))}return p}if(Math.abs(i-c)<=d){let b=i;if(b<s-d||b>a+d)return[t];let m=Math.min(o,l),h=Math.max(o,l),u=Math.max(m,r),g=Math.min(h,n);if(g<=u+d)return[t];let p=[],y=o<=l;if(m<u-d){let v=y?[b,m]:[b,u],w=y?[b,u]:[b,m];p.push(f(v,w))}if(g<h-d){let v=y?[b,g]:[b,h],w=y?[b,h]:[b,g];p.push(f(v,w))}return p}return[t]}function Mn(t,e,s,r){let a=e*12;t.setFloat32(a,s[0],!0),t.setFloat32(a+4,s[1],!0),t.setUint32(a+8,r,!0)}function f1(t,e,s,r,a,n){let i=Hf(s,r,a);if(!i)return e;for(let o of i)Mn(t,e,o,n),e+=1;return e}function Yo(t,e,s,r,a,n){return Mn(t,e,s,n),Mn(t,e+1,r,n),Mn(t,e+2,a,n),e+3}function h1(t,e){let s=Array.isArray(t?.layerIds)?t.layerIds:[];if(s.length<2&&t?.startLayerId!=null&&t?.endLayerId!=null&&(s=[t.startLayerId,t.endLayerId]),s.length<2&&t?.layerMask!=null)try{let r=BigInt(String(t.layerMask));s=e.filter((a,n)=>(r&1n<<BigInt(n))!==0n).map(a=>a.id)}catch{s=[]}return s}function p1(t){let e=t?.objectFeatureId??t?.id;if(e!=null&&Number.isFinite(Number(e))&&Number(e)!==0)return`feature:${Number(e)}`;let s=String(t?.sourceUid||"");return s?`source:${s}`:""}function qf(t,e){let s=new Map(t.map((o,c)=>[Number(o.id),c])),r=new Map(t.map(o=>[Number(o.id),o])),a=new Map,n=new Set,i={thru:0,blind:0,buried:0};for(let o of e){let c=p1(o);if(c){if(n.has(c))continue;n.add(c)}let l=[...new Set(h1(o,t).map(Number))].filter(v=>s.has(v)).sort((v,w)=>s.get(v)-s.get(w));if(l.length<2)continue;let d=l[0],f=l[l.length-1],b=s.get(d),m=s.get(f),h=b===0,u=m===t.length-1,g=h&&u?"thru":h||u?"blind":"buried";i[g]+=1;let p=`${d}:${f}:${g}`,y=a.get(p);if(y){y.count+=1;continue}a.set(p,{startId:d,endId:f,startName:r.get(d)?.name||String(d),endName:r.get(f)?.name||String(f),startIndex:b,endIndex:m,type:g,count:1})}return{counts:i,spans:[...a.values()]}}var Tr="http://www.w3.org/2000/svg";var b1=new Set(["script","foreignobject","iframe","object","embed"]),g1=new Set(["href","xlink:href"]),m1=1,y1=18,v1=8,An=class t{static create(e,s,r,a,n={}){return new t(e,s,r,a,n)}constructor(e,s,r,a,n){this.host=e,this.manifestUrl=s,this.manifest=r,this.featuresByPage=a||{},this.callbacks=n,this.activePage=null,this.activeSvgUrl="",this.container=null,this.svg=null,this.overlay=null,this.mountedPages=new Map,this.loadingPages=new Map,this.svgCache=new Map,this.serial=0,this.maxMountedWorldPages=m1,this.maxCachedSvgPages=y1,this.worldHandlersInstalled=!1,this.worldDrag=null,this.view={scale:1,tx:0,ty:0},this.drag=null,this.selected=null,this.highlightedNetUid="",this.index=Yf(),this.lastStats={mountedPages:0,domNodes:0,indexedFeatures:0,indexedNets:0,mountMs:0,coldMounts:0,warmMounts:0,highlightMs:0,selectionMs:0,cachedSvgPages:0,cachedSvgBytes:0,heapMb:null,fallbackReason:""}}get active(){return!!(this.container&&this.activePage)}get worldActive(){return this.mountedPages.size>0}stats(){return{...this.lastStats,activePage:this.activePage?.name||[...this.mountedPages.values()][0]?.page?.name||"-",mountedPages:this.active?1:this.mountedPages.size}}dispose(){this.unmountPage(),this.unmountWorldPages()}unmountPage(){this.container?.remove(),this.container=null,this.svg=null,this.overlay=null,this.activePage=null,this.activeSvgUrl="",this.index=Yf(),this.host.hidden=!0}unmountWorldPages(){for(let e of this.mountedPages.values())e.container.remove();this.mountedPages.clear(),this.loadingPages.clear(),this.active||(this.host.hidden=!0)}async preloadPages(e){let s=performance.now(),r=await Promise.allSettled((e||[]).slice(0,v1).map(a=>this.loadSvgTemplate(a)));this.lastStats.preloadedPages=r.filter(a=>a.status==="fulfilled"&&a.value).length,this.lastStats.preloadMs=performance.now()-s,this.updateCacheStats()}syncWorldPages(e,s,r={}){if(!s)return;this.installWorldHandlers(s);let a=(e||[]).slice(0,r.maxMountedPages||this.maxMountedWorldPages),n=new Set(a.map(i=>i.id));for(let[i,o]of this.mountedPages)n.has(i)||(o.container.remove(),this.mountedPages.delete(i));for(let i of a){let o=this.mountedPages.get(i.id);if(o)o.lastUsed=++this.serial,this.positionWorldEntry(o,s);else if(!this.loadingPages.has(i.id)){let c=this.mountWorldPage(i).then(l=>{l&&n.has(i.id)?this.positionWorldEntry(l,s):l?.container.remove()}).finally(()=>this.loadingPages.delete(i.id));this.loadingPages.set(i.id,c)}}this.pruneMountedWorldPages(n),this.host.hidden=a.length===0&&!this.active,this.setSelection(this.selected),this.setHighlightedNet(r.activeNetUid??this.highlightedNetUid),this.lastStats.mountedPages=this.mountedPages.size,this.updateCacheStats()}async mountWorldPage(e){let s=performance.now(),r=this.hasCachedSvg(e),a=await this.loadImportedSvg(e);if(!a)return null;let n=document.createElement("div");n.className="svg-dom-page svg-dom-world-page",n.dataset.pageId=e.id,n.append(a),this.host.append(n);let i=Xf(a),o=$f(a),c=Wf(a,e,this.featuresByPage[e.id]||[]),l={page:e,container:n,svg:a,overlay:i,selectionOverlay:o,index:c,mountMs:performance.now()-s,lastUsed:++this.serial,warm:r};return this.mountedPages.set(e.id,l),this.lastStats={...this.lastStats,mountedPages:this.mountedPages.size,domNodes:[...this.mountedPages.values()].reduce((d,f)=>d+f.svg.querySelectorAll("*").length,0),indexedFeatures:[...this.mountedPages.values()].reduce((d,f)=>d+f.index.featureToElements.size,0),indexedNets:new Set([...this.mountedPages.values()].flatMap(d=>[...d.index.netToElements.keys()])).size,mountMs:l.mountMs,coldMounts:this.lastStats.coldMounts+(l.warm?0:1),warmMounts:this.lastStats.warmMounts+(l.warm?1:0),fallbackReason:""},this.updateCacheStats(),l}async loadImportedSvg(e){let s=await this.loadSvgTemplate(e);return s?s.cloneNode(!0):null}async loadSvgTemplate(e){let s=this.svgUrlForPage(e),r=this.svgCache.get(s);if(r?.template)return r.lastUsed=++this.serial,r.template;if(r?.promise)return r.promise;let a=performance.now(),n=(async()=>{let i=await fetch(s,{cache:"default"});if(!i.ok)return this.lastStats.fallbackReason=`Failed to load SVG page ${e.id}: ${i.status}`,this.callbacks.onFallback?.(this.lastStats.fallbackReason),null;let o=await i.text(),l=new DOMParser().parseFromString(o,"image/svg+xml"),d=l.documentElement;if(!d||d.localName.toLowerCase()!=="svg"||l.querySelector("parsererror"))return this.lastStats.fallbackReason=`Invalid SVG for page ${e.id}`,this.callbacks.onFallback?.(this.lastStats.fallbackReason),null;w1(l,s,e.id);let f=document.importNode(d,!0);f.classList.add("svg-dom-page-svg"),A1(f);let b=this.svgCache.get(s)||{};return Object.assign(b,{template:f,promise:null,pageId:e.id,byteLength:o.length*2,loadMs:performance.now()-a,lastUsed:++this.serial}),this.svgCache.set(s,b),this.pruneSvgCache(),this.updateCacheStats(),f})();return this.svgCache.set(s,{promise:n,pageId:e.id,byteLength:0,loadMs:0,lastUsed:++this.serial}),n}svgUrlForPage(e){return new URL(e.svg||e.thumbnail?.path,this.manifestUrl).toString()}positionWorldEntry(e,s){let{page:r,container:a}=e,[n,i]=s.worldToScreen(r.worldX,r.worldY),[o,c]=s.worldToScreen(r.worldX+r.widthMm,r.worldY+r.heightMm),l=Math.max(1,o-n),d=Math.max(1,c-i);a.style.transform=`translate3d(${n}px, ${i}px, 0)`,a.style.width=`${l}px`,a.style.height=`${d}px`}installWorldHandlers(e){if(this.worldHandlersInstalled)return;this.worldHandlersInstalled=!0;let s=this.host;s.oncontextmenu=r=>r.preventDefault(),s.onpointerdown=r=>{let a=r.button===0&&!r.shiftKey&&!!r.target.closest?.("text"),i=r.target.closest?.("[data-feature-key]")?null:this.featureAtEvent(r);this.worldDrag={pointerId:r.pointerId,startX:r.clientX,startY:r.clientY,lastX:r.clientX,lastY:r.clientY,button:r.button,moved:!1,pan:!a&&(r.button===0||r.button===1||r.shiftKey),allowTextSelection:a},a||s.setPointerCapture(r.pointerId)},s.onpointermove=r=>{if(!this.worldDrag||this.worldDrag.pointerId!==r.pointerId)return;let a=r.clientX-this.worldDrag.lastX,n=r.clientY-this.worldDrag.lastY;this.worldDrag.lastX=r.clientX,this.worldDrag.lastY=r.clientY,Math.hypot(r.clientX-this.worldDrag.startX,r.clientY-this.worldDrag.startY)>3&&(this.worldDrag.moved=!0),this.worldDrag.pan&&e.pan(a,n)},s.onpointerup=r=>{if(!this.worldDrag||this.worldDrag.pointerId!==r.pointerId)return;let a=this.worldDrag;if(this.worldDrag=null,a.allowTextSelection||s.releasePointerCapture(r.pointerId),a.button!==0||a.moved)return;let n=r.target.closest?.("[data-feature-key]");if(n)this.selectElement(n,r);else{let i=this.featureAtEvent(r);i?this.selectFeature(i.entry,i.feature,r):this.callbacks.onBlank?.()}},s.ondblclick=r=>{let a=r.target.closest?.("[data-feature-key]"),n=a?null:this.featureAtEvent(r),i=n?.entry||this.entryForPoint(r.clientX,r.clientY),o=a?this.selectionFromElement(a):n?this.selectionFromFeature(n.entry,n.feature):this.selected;Jf(o)?this.callbacks.onOpenPage?.(o):o?.netUid?this.callbacks.onHighlightNet?.(o.netUid,o):!n&&i?.page&&this.callbacks.onOpenPage?.({kind:"page",pageId:i.page.id,page:i.page})},s.onwheel=r=>{r.preventDefault(),Math.abs(r.deltaX)>Math.abs(r.deltaY)*.65?e.pan(-r.deltaX,-r.deltaY):e.zoom(r.deltaY,r.clientX,r.clientY)}}async focusPage(e,s={}){if(!e)return!1;if(this.activePage?.id===e.id&&this.active)return s.frame!==!1&&this.fitPage(),!0;let r=performance.now(),a=await this.loadImportedSvg(e);if(!a)return!1;let n=document.createElement("div");return n.className="svg-dom-page",n.append(a),this.host.replaceChildren(n),this.host.hidden=!1,this.container=n,this.svg=a,this.activePage=e,this.activeSvgUrl=new URL(e.svg||e.thumbnail?.path,this.manifestUrl).toString(),this.overlay=Xf(a),this.selectionOverlay=$f(a),this.index=Wf(a,e,this.featuresByPage[e.id]||[]),this.installPageHandlers(),this.fitPage(),this.setSelection(this.selected),this.setHighlightedNet(this.highlightedNetUid),this.lastStats={...this.lastStats,mountedPages:1,domNodes:a.querySelectorAll("*").length,indexedFeatures:this.index.featureToElements.size,indexedNets:this.index.netToElements.size,mountMs:performance.now()-r,fallbackReason:""},this.updateCacheStats(),!0}installPageHandlers(){let e=this.host;e.oncontextmenu=s=>s.preventDefault(),e.onpointerdown=s=>{if(!this.active)return;let r=s.button===0&&!s.shiftKey&&!!s.target.closest?.("text"),a=s.target.closest?.("[data-feature-key]"),n=a?null:this.featureAtEvent(s);this.drag={pointerId:s.pointerId,startX:s.clientX,startY:s.clientY,lastX:s.clientX,lastY:s.clientY,button:s.button,moved:!1,pan:!r&&(s.button===0||s.button===1||s.shiftKey),featureElement:a,allowTextSelection:r},r||e.setPointerCapture(s.pointerId)},e.onpointermove=s=>{if(!this.drag||this.drag.pointerId!==s.pointerId)return;let r=s.clientX-this.drag.lastX,a=s.clientY-this.drag.lastY;this.drag.lastX=s.clientX,this.drag.lastY=s.clientY,Math.hypot(s.clientX-this.drag.startX,s.clientY-this.drag.startY)>3&&(this.drag.moved=!0),this.drag.pan&&(this.view.tx+=r,this.view.ty+=a,this.applyTransform())},e.onpointerup=s=>{if(!this.drag||this.drag.pointerId!==s.pointerId)return;let r=this.drag;if(this.drag=null,r.allowTextSelection||e.releasePointerCapture(s.pointerId),r.button!==0||r.moved)return;let a=s.target.closest?.("[data-feature-key]");if(a)this.selectElement(a,s);else{let n=this.featureAtEvent(s);n?this.selectFeature(n.entry,n.feature,s):this.callbacks.onBlank?.()}},e.ondblclick=s=>{let r=s.target.closest?.("[data-feature-key]"),a=r?null:this.featureAtEvent(s),n=r?this.selectionFromElement(r):a?this.selectionFromFeature(a.entry,a.feature):this.selected;Jf(n)?this.callbacks.onOpenPage?.(n):n?.netUid?this.callbacks.onHighlightNet?.(n.netUid,n):!a&&this.activePage&&this.callbacks.onOpenPage?.({kind:"page",pageId:this.activePage.id,page:this.activePage})},e.onwheel=s=>{if(s.preventDefault(),!this.active)return;if(Math.abs(s.deltaX)>Math.abs(s.deltaY)*.65){this.view.tx-=s.deltaX,this.view.ty-=s.deltaY,this.applyTransform();return}let r=this.host.getBoundingClientRect(),a=s.clientX-r.left,n=s.clientY-r.top,i=this.screenToSvg(a,n),o=Math.exp(-s.deltaY*.0016);this.view.scale=Sn(this.view.scale*o,.02,80),this.view.tx=a-i[0]*this.view.scale,this.view.ty=n-i[1]*this.view.scale,this.applyTransform()}}selectElement(e,s){let r=performance.now(),a=this.selectionFromElement(e);if(this.setSelection(a),s){let n=this.host.getBoundingClientRect();a.anchor={x:s.clientX-n.left,y:s.clientY-n.top}}this.callbacks.onSelect?.(a),this.lastStats.selectionMs=performance.now()-r}selectFeature(e,s,r){let a=performance.now(),n=this.selectionFromFeature(e,s);if(this.setSelection(n),r){let i=this.host.getBoundingClientRect();n.anchor={x:r.clientX-i.left,y:r.clientY-i.top}}this.callbacks.onSelect?.(n),this.lastStats.selectionMs=performance.now()-a}selectionFromElement(e){let s=e.dataset.featureKey||"",r=this.entryForElement(e),a=r.index.featureByKey.get(s)||{};return this.selectionFromFeature(r,a,e)}selectionFromFeature(e,s,r=null){let a=s?.stableKey||r?.dataset?.featureKey||"",n=e?.page||this.activePage,i=s?.kind||r?.dataset?.role||r?.dataset?.primitive||"feature",o=s?.netUid||r?.dataset?.netUid||"",c=s?.netName||r?.dataset?.netName||"";return i==="sheet"?{kind:"sheet",featureKey:a,sheetInstancePath:s?.sheetInstancePath||n?.sheetInstancePath||"",sourceId:s?.sourceId||r?.dataset?.sourceId||r?.dataset?.objectId||r?.dataset?.uuid||"",sheetName:s?.sheet_name||s?.sheetName||r?.dataset?.sheetName||s?.objectId||"",sheetFile:s?.sheet_file||s?.sheetFile||r?.dataset?.sheetFile||"",feature:s}:i==="pin"||i==="pin_body"||i==="pin_name"||i==="pin_number"||r?.dataset?.pin?{kind:"pin",featureKey:a,sheetInstancePath:s?.sheetInstancePath||n?.sheetInstancePath||"",sourceId:s?.sourceId||r?.dataset?.sourceId||r?.dataset?.objectId||r?.dataset?.uuid||"",symbolUuid:s?.symbolUuid||r?.dataset?.symbolUuid||"",reference:s?.reference||r?.dataset?.designator||r?.dataset?.component||r?.dataset?.ref||"",pinNumber:s?.pinNumber||r?.dataset?.pin||"",pinName:s?.pinName||"",netUid:o,netName:c,feature:s}:i==="symbol_body"||i==="symbol_instance"||i==="component"||r?.dataset?.ref?{kind:"component",featureKey:a,sheetInstancePath:s?.sheetInstancePath||n?.sheetInstancePath||"",sourceId:s?.sourceId||r?.dataset?.sourceId||r?.dataset?.objectId||r?.dataset?.uuid||"",symbolUuid:s?.symbolUuid||r?.dataset?.symbolUuid||"",reference:s?.reference||r?.dataset?.designator||r?.dataset?.component||r?.dataset?.ref||"",netUid:o,netName:c,feature:s}:{kind:o?"feature":i,featureKey:a,sheetInstancePath:s?.sheetInstancePath||n?.sheetInstancePath||"",sourceId:s?.sourceId||r?.dataset?.sourceId||r?.dataset?.objectId||r?.dataset?.uuid||"",role:i,netUid:o,netName:c,feature:s}}setSelection(e){this.selected=e||null;for(let r of this.host.querySelectorAll(".prism-svg-selected"))r.classList.remove("prism-svg-selected");for(let r of this.host.querySelectorAll("[data-prism-overlay='selection']"))r.replaceChildren();let s=e?.featureKey||"";if(s){for(let r of this.entries()){for(let a of r.index.featureToElements.get(s)||[])a.classList.add("prism-svg-selected");this.drawSelectionOverlay(r,e)}for(let r of this.index.featureToElements.get(s)||[])r.classList.add("prism-svg-selected");this.drawSelectionOverlay({page:this.activePage,index:this.index,selectionOverlay:this.selectionOverlay},e)}}setHighlightedNet(e){this.highlightedNetUid=e||"";let s=performance.now();for(let r of this.entries())this.updateEntryHighlight(r);if(!this.svg||!this.overlay){this.lastStats.highlightMs=performance.now()-s;return}this.updateEntryHighlight({svg:this.svg,overlay:this.overlay,index:this.index,page:this.activePage}),this.lastStats.highlightMs=performance.now()-s}updateEntryHighlight(e){if(!e?.svg||!e?.overlay||(e.overlay.replaceChildren(),!this.highlightedNetUid))return;let s=En(e.svg,e.page),r=document.createElementNS(Tr,"rect");r.setAttribute("x",String(s[0])),r.setAttribute("y",String(s[1])),r.setAttribute("width",String(s[2])),r.setAttribute("height",String(s[3])),r.setAttribute("class","prism-svg-net-dimmer"),e.overlay.append(r);let n=(e.index.netToElements.get(this.highlightedNetUid)||[]).slice(0,2200);for(let i of n){let o=T1(i);e.overlay.append(o)}}entries(){return[...this.mountedPages.values()]}entryForElement(e){let r=e.closest?.(".svg-dom-page")?.dataset.pageId||"";return this.mountedPages.get(r)||{page:this.activePage,index:this.index,svg:this.svg,overlay:this.overlay,selectionOverlay:this.selectionOverlay}}featureAtEvent(e){let s=this.entryForPoint(e.clientX,e.clientY);if(!s)return null;let r=this.clientToSvg(s,e.clientX,e.clientY);if(!r)return null;let a=Math.max(.18,5*_1(s)),i=s.index.features.filter(o=>(o?.domBoundsMm||o?.boundsMm)&&eh(o)).filter(o=>r[0]>=(o.domBoundsMm||o.boundsMm)[0]-a&&r[0]<=(o.domBoundsMm||o.boundsMm)[2]+a&&r[1]>=(o.domBoundsMm||o.boundsMm)[1]-a&&r[1]<=(o.domBoundsMm||o.boundsMm)[3]+a).map(o=>({feature:o,priority:N1(o),area:Math.max(1e-4,((o.domBoundsMm||o.boundsMm)[2]-(o.domBoundsMm||o.boundsMm)[0])*((o.domBoundsMm||o.boundsMm)[3]-(o.domBoundsMm||o.boundsMm)[1]))})).sort((o,c)=>c.priority-o.priority||o.area-c.area)[0]?.feature;return i?{entry:s,feature:i,point:r}:null}entryForPoint(e,s){for(let r of[...this.entries()].reverse()){let a=r.container.getBoundingClientRect();if(e>=a.left&&e<=a.right&&s>=a.top&&s<=a.bottom)return r}if(this.container){let r=this.container.getBoundingClientRect();if(e>=r.left&&e<=r.right&&s>=r.top&&s<=r.bottom)return{page:this.activePage,container:this.container,svg:this.svg,index:this.index,selectionOverlay:this.selectionOverlay}}return null}clientToSvg(e,s,r){if(!e?.container||!e?.svg||!e?.page)return null;let a=e.container.getBoundingClientRect();if(!a.width||!a.height)return null;let n=En(e.svg,e.page);return[n[0]+(s-a.left)/a.width*n[2],n[1]+(r-a.top)/a.height*n[3]]}drawSelectionOverlay(e,s){if(!e?.selectionOverlay||!s?.featureKey)return;let r=e.index.featureByKey.get(s.featureKey),a=r?.domBoundsMm||r?.boundsMm;if(!a)return;let[n,i,o,c]=a,l=document.createElementNS(Tr,"rect");l.setAttribute("x",String(n)),l.setAttribute("y",String(i)),l.setAttribute("width",String(Math.max(.001,o-n))),l.setAttribute("height",String(Math.max(.001,c-i))),l.setAttribute("rx","0.65"),l.setAttribute("ry","0.65"),l.setAttribute("class","prism-svg-selection-box"),e.selectionOverlay.append(l)}fitPage(){if(!this.svg||!this.activePage)return;let e=En(this.svg,this.activePage),s=e[2]||this.activePage.sourceWidthMm||this.activePage.widthMm||1,r=e[3]||this.activePage.sourceHeightMm||this.activePage.heightMm||1,a=this.host.getBoundingClientRect(),n=Math.min(a.width/s,a.height/r)*.92;this.view.scale=Sn(n,.02,80),this.view.tx=(a.width-s*this.view.scale)/2-e[0]*this.view.scale,this.view.ty=(a.height-r*this.view.scale)/2-e[1]*this.view.scale,this.applyTransform()}frameSelection(e=this.selected){if(!e?.featureKey||!this.active){this.fitPage();return}let s=this.index.featureToElements.get(e.featureKey)||[],r=Zf(s);if(!r)return;let a=this.host.getBoundingClientRect(),n=Math.max(1,r[2]-r[0]),i=Math.max(1,r[3]-r[1]),o=Math.min(a.width/n,a.height/i)*.36;this.view.scale=Sn(o,.04,80),this.view.tx=a.width/2-(r[0]+r[2])/2*this.view.scale,this.view.ty=a.height/2-(r[1]+r[3])/2*this.view.scale,this.applyTransform()}pan(e,s){this.active&&(this.view.tx+=e,this.view.ty+=s,this.applyTransform())}zoom(e,s,r){if(!this.active)return;let a=this.host.getBoundingClientRect(),n=(s??a.left+a.width/2)-a.left,i=(r??a.top+a.height/2)-a.top,o=this.screenToSvg(n,i),c=Math.exp(-e*.0016);this.view.scale=Sn(this.view.scale*c,.02,80),this.view.tx=n-o[0]*this.view.scale,this.view.ty=i-o[1]*this.view.scale,this.applyTransform()}screenToSvg(e,s){return[(e-this.view.tx)/Math.max(1e-6,this.view.scale),(s-this.view.ty)/Math.max(1e-6,this.view.scale)]}applyTransform(){this.container&&(this.container.style.transform=`translate3d(${this.view.tx}px, ${this.view.ty}px, 0) scale(${this.view.scale})`)}hasCachedSvg(e){return!!this.svgCache.get(this.svgUrlForPage(e))?.template}pruneMountedWorldPages(e=new Set){if(this.mountedPages.size<=this.maxMountedWorldPages)return;let s=[...this.mountedPages.entries()].filter(([r])=>!e.has(r)).sort((r,a)=>(r[1].lastUsed||0)-(a[1].lastUsed||0));for(let[r,a]of s){if(this.mountedPages.size<=this.maxMountedWorldPages)break;a.container.remove(),this.mountedPages.delete(r)}}pruneSvgCache(){let e=[...this.svgCache.entries()].filter(([,a])=>a?.template);if(e.length<=this.maxCachedSvgPages)return;let s=new Set([...this.mountedPages.values()].map(a=>this.svgUrlForPage(a.page)));this.activePage&&s.add(this.svgUrlForPage(this.activePage));let r=e.filter(([a])=>!s.has(a)).sort((a,n)=>(a[1].lastUsed||0)-(n[1].lastUsed||0));for(let[a]of r){if([...this.svgCache.values()].filter(n=>n?.template).length<=this.maxCachedSvgPages)break;this.svgCache.delete(a)}}updateCacheStats(){let e=[...this.svgCache.values()].filter(r=>r?.template);this.lastStats.cachedSvgPages=e.length,this.lastStats.cachedSvgBytes=e.reduce((r,a)=>r+(a.byteLength||0),0);let s=performance?.memory;this.lastStats.heapMb=s?.usedJSHeapSize?s.usedJSHeapSize/1048576:null}};function w1(t,e,s){for(let n of[...t.querySelectorAll("*")]){if(b1.has(n.localName.toLowerCase())){n.remove();continue}for(let i of[...n.attributes]){let o=i.name,c=o.toLowerCase(),l=i.value||"";if(c.startsWith("on")){n.removeAttribute(o);continue}if((c==="href"||c==="xlink:href"||c==="src")&&th(l)){if((c==="href"||c==="xlink:href")&&n.localName.toLowerCase()==="image"&&B1(l))continue;n.removeAttribute(o);continue}c==="style"&&n.setAttribute(o,P1(l))}}let r=`prism-${Qo(s)}-`,a=new Map;for(let n of t.querySelectorAll("[id]")){let i=n.getAttribute("id"),o=`${r}${Qo(i)}`;a.set(i,o),n.setAttribute("id",o)}for(let n of t.querySelectorAll("*"))for(let i of[...n.attributes]){let o=i.name.toLowerCase(),c=i.value||"";g1.has(o)&&(c.startsWith("#")&&a.has(c.slice(1))?c=`#${a.get(c.slice(1))}`:O1(c)&&(c=new URL(c,e).toString())),c=F1(c,a),n.setAttribute(i.name,c)}}function Wf(t,e,s){let r=new Map,a=new Map,n=new Map,i=[];for(let d of s){let f=k1(d,e);i.push(f),a.set(f.stableKey,f),n.set(Number(f.id||0),f);for(let b of S1(f))r.has(b)||r.set(b,[]),r.get(b).push(f)}let o=new Map,c=new Map,l=new Map;for(let d of i)l.set(d.stableKey,d);for(let d of t.querySelectorAll("[data-uuid], [data-element-key], [data-primitive], [data-ref], [data-pin], [data-object-id], [data-designator], [data-component]")){let f=x1(d,r,e);if(f&&!eh(f)||!f&&!C1(d))continue;let b=E1(d,e),m=f?.stableKey||b,h=f?.netUid||"",u=f?.netName||"";d.classList.add("prism-feature"),d.dataset.featureKey=m,d.dataset.sourceId=f?.sourceId||d.dataset.uuid||d.dataset.elementKey||"",d.dataset.role=f?.kind||d.dataset.primitive||d.dataset.ref||"feature",f?.id&&(d.dataset.featureId=String(f.id)),h&&(d.dataset.netUid=h),u&&(d.dataset.netName=u),d.id||(d.id=`prism-feature-${Qo(m)}`),Qf(o,m,d),l.set(m,f||{id:0,stableKey:m,kind:d.dataset.role,sourceId:d.dataset.sourceId,sheetInstancePath:e.sheetInstancePath||""}),h&&Qf(c,h,d)}for(let[d,f]of o){let b=l.get(d),m=Zf(f);b&&m&&(b.domBoundsMm=I1(b.boundsMm,m))}return{featureToElements:o,netToElements:c,featureByKey:l,byId:n,bySource:r,features:i}}function x1(t,e,s){let a=[t.dataset.uuid,t.dataset.elementKey,t.dataset.sourceId,t.dataset.objectId,t.dataset.componentUid,t.dataset.componentUuid,t.dataset.ref&&`${t.dataset.ref}:${t.dataset.pin||""}`].filter(Boolean).flatMap(i=>e.get(i)||[]);if(!a.length)return null;let n=String(t.dataset.primitive||t.dataset.ref||t.dataset.pin||"").toLowerCase();return a.map(i=>({feature:i,score:M1(i,n,s)})).sort((i,o)=>o.score-i.score)[0].feature}function M1(t,e,s){let r=0,a=String(t.kind||"").toLowerCase();return t.sheetInstancePath===s.sheetInstancePath&&(r+=20),t.netUid&&(r+=4),e&&a.includes(e)&&(r+=8),e==="symbol"&&a==="symbol_body"&&(r+=12),(e==="label"||e==="port")&&(a.includes("label")||a.includes("port"))&&(r+=12),e==="sheet"&&a==="sheet"&&(r+=12),a!=="record"&&(r+=2),a.includes("pin")&&(r+=2),r}function k1(t,e){let s=t.sourceId||t.sourceUid||t.uuid||t.objectId||t.stableKey||"";return{...t,id:Number(t.id||0),sourceId:s,stableKey:t.stableKey||`${e.sheetInstancePath||e.id}|${s}|0|${t.kind||"feature"}|0`,sheetInstancePath:t.sheetInstancePath||e.sheetInstancePath||""}}function S1(t){let e=new Set([t.sourceId,t.sourceUid,t.uuid,t.objectId,t.stableKey].filter(Boolean).map(String));return t.reference&&t.pinNumber&&e.add(`${t.reference}:${t.pinNumber}`),t.componentDesignator&&e.add(t.componentDesignator),t.reference&&e.add(t.reference),[...e]}function E1(t,e){let s=t.dataset.uuid||t.dataset.elementKey||t.dataset.objectId||t.dataset.ref||t.id||"svg",r=t.dataset.primitive||t.dataset.role||t.localName||"feature";return`${e.sheetInstancePath||e.id}|${s}|0|${r}|0`}function A1(t){let e=document.createElementNS(Tr,"style");e.textContent=`
    .prism-feature { cursor: pointer; }
    .prism-svg-selected { outline: none; filter: drop-shadow(0 0 2.4px rgba(59,130,246,0.98)); }
    .prism-svg-selection-box {
      fill: rgba(59, 130, 246, 0.12);
      stroke: #3b82f6;
      stroke-width: 0.38mm;
      stroke-dasharray: 1.4 0.7;
      vector-effect: non-scaling-stroke;
      pointer-events: none;
    }
    .prism-svg-net-dimmer { fill: rgba(10, 14, 22, 0.055); pointer-events: none; }
    .prism-svg-net-overlay { pointer-events: none; }
    .prism-svg-net-overlay * {
      stroke: #18ef52 !important;
      fill: none !important;
      stroke-width: 0.34mm !important;
      vector-effect: non-scaling-stroke;
      opacity: 0.98;
    }
  `,t.prepend(e)}function Xf(t){let e=document.createElementNS(Tr,"g");return e.setAttribute("class","prism-svg-net-overlay"),e.setAttribute("data-prism-overlay","net-highlight"),t.append(e),e}function $f(t){let e=document.createElementNS(Tr,"g");return e.setAttribute("class","prism-svg-selection-overlay"),e.setAttribute("data-prism-overlay","selection"),e.style.pointerEvents="none",t.append(e),e}function T1(t){let e=t.cloneNode(!0);e.removeAttribute("id"),e.removeAttribute("data-feature-key"),e.removeAttribute("data-net-uid"),e.removeAttribute("data-net-name"),e.classList.add("prism-svg-net-overlay-clone");for(let s of[e,...Array.from(e.querySelectorAll?.("*")||[])])s instanceof SVGElement&&(s.removeAttribute("filter"),s.style.pointerEvents="none",s.style.stroke="#18ef52",s.style.fill="none",s.style.opacity="0.98",s.style.vectorEffect="non-scaling-stroke");return e}function Zf(t){let e=null;for(let s of t)if(s.getBBox)try{let r=s.getBBox(),a=[r.x,r.y,r.x+r.width,r.y+r.height];e=e?[Math.min(e[0],a[0]),Math.min(e[1],a[1]),Math.max(e[2],a[2]),Math.max(e[3],a[3])]:a}catch{}return e}function I1(t,e){return t?e?[Math.min(t[0],e[0]),Math.min(t[1],e[1]),Math.max(t[2],e[2]),Math.max(t[3],e[3])]:t:e}function En(t,e){let s=t.getAttribute("viewBox");if(s){let r=s.trim().split(/[\s,]+/).map(Number);if(r.length===4&&r.every(Number.isFinite))return r}return[0,0,e.sourceWidthMm||e.widthMm||1,e.sourceHeightMm||e.heightMm||1]}function Yf(){return{featureToElements:new Map,netToElements:new Map,featureByKey:new Map,byId:new Map,bySource:new Map,features:[]}}function _1(t){let e=t?.container?.getBoundingClientRect?.();if(!t?.svg||!t?.page||!e?.width||!e?.height)return .1;let s=En(t.svg,t.page);return Math.max(s[2]/e.width,s[3]/e.height)}function R1(t){let e=String(t?.kind||"").toLowerCase(),s=String(t?.semanticRole||"").toLowerCase(),r=`${t?.sourceId||""} ${t?.objectId||""} ${t?.text||""}`.toLowerCase();return e.includes("page")||s.includes("page")||e.includes("background")||s.includes("background")||r.includes("background")||r.includes("sheet_header")||r.includes("sheet header")||r.includes("drawing-sheet")}function N1(t){let e=String(t?.kind||t?.semanticRole||"").toLowerCase();return e.includes("pin")?90:e.includes("label")||e.includes("port")?78:e.includes("wire")||e.includes("bus")||e.includes("junction")?70:e.includes("symbol")||e.includes("component")?54:e.includes("image")?30:20}function eh(t){if(!t||R1(t))return!1;let e=String(t.kind||t.semanticRole||"").toLowerCase();return["pin","label","port","wire","bus","junction","no_connect","symbol","component","sheet","image","text"].some(s=>e.includes(s))}function C1(t){let e=`${t?.dataset?.primitive||""} ${t?.dataset?.ref||""} ${t?.dataset?.role||""} ${t?.dataset?.objectId||""} ${t?.dataset?.text||""}`.toLowerCase();return!e||e.includes("background")||e.includes("sheet_header")||e.includes("sheet header")||e.includes("drawing-sheet")?!1:["pin","label","port","wire","bus","junction","no_connect","symbol","component","sheet","image","text"].some(s=>e.includes(s))}function Jf(t){return String(t?.kind||t?.feature?.kind||"").toLowerCase()==="sheet"}function Qf(t,e,s){t.has(e)||t.set(e,[]),t.get(e).push(s)}function th(t){let e=String(t||"").trim().toLowerCase();return!e||e.startsWith("#")?!1:e.startsWith("javascript:")||e.startsWith("data:")||e.startsWith("http://")||e.startsWith("https://")}function B1(t){return/^data:image\/(?:png|jpe?g|gif|webp);base64,[a-z0-9+/=\s]+$/i.test(String(t||"").trim())}function O1(t){let e=String(t||"").trim();return e&&!e.startsWith("#")&&!/^[a-z][a-z0-9+.-]*:/i.test(e)}function P1(t){return String(t||"").replace(/url\(([^)]+)\)/gi,(e,s)=>{let r=s.trim().replace(/^['"]|['"]$/g,"");return th(r)?"none":e})}function F1(t,e){let s=String(t||"");return s=s.replace(/url\(#([^)]+)\)/g,(r,a)=>e.has(a)?`url(#${e.get(a)})`:r),s=s.replace(/^#(.+)$/,(r,a)=>e.has(a)?`#${e.get(a)}`:r),s}function Qo(t){return String(t||"").trim().replace(/[^a-zA-Z0-9_-]+/g,"-").replace(/^-+|-+$/g,"").slice(0,96)||"item"}function Sn(t,e,s){return Math.max(e,Math.min(s,t))}function rh(t,e,s=0){return[t/1e3,-e/1e3,s]}function L1({rotation:t=0,mirror:e=!1,tilt:s=0}){let r=e?[-1,0,0]:[1,0,0],a=[0,1,0],n=e?[0,0,-1]:[0,0,1],i=Math.cos(t),o=Math.sin(t),c=r.map((h,u)=>i*h+o*a[u]),l=a.map((h,u)=>-o*r[u]+i*h),d=Math.cos(s),f=Math.sin(s),b=n.map((h,u)=>d*h-f*l[u]),m=l.map((h,u)=>f*n[u]+d*h);return{right:c,up:m,back:b}}function ec(t,e,s,r,a=0){let{up:n,back:i}=L1(t),o=rh(t.center[0],t.center[1],a),c=r*3,l=o.map((b,m)=>b+i[m]*c),d=1/(t.zoom*1e3),f=Sa(e*d,s*d,-r*40,r*40);return Ft(f,ka(l,o,n))}function j1(t,e,s,r){let[a,n,i]=r,o=t[0]*a+t[4]*n+t[8]*i+t[12],c=t[1]*a+t[5]*n+t[9]*i+t[13],l=t[3]*a+t[7]*n+t[11]*i+t[15];return l>0?[(o/l+1)/2*e,(1-c/l)/2*s]:null}function Ir(t){let e=t[0]*1e3,s=t[3]*1e3,r=-t[4]*1e3,a=-t[1]*1e3;return{box:{x:e,y:r,w:s-e,h:a-r},bottom:t[2]+t[5]<0}}function tc(t,e){return t?e?t[2]:t[5]:0}function ah(t,e,s,r,a){let n=Lt(t),i=ec(e,s,r,n,e.focusZ??0);return j1(i,s,r,rh(a[0],a[1],e.focusZ??0))}var D1=([t,e,s,r])=>({x:Math.min(t,s),y:Math.min(e,r),w:Math.abs(s-t),h:Math.abs(r-e)}),Zo=t=>[t.x+t.w/2,t.y+t.h/2],sh=new WeakMap;function U1(t,e){let s=sh.get(t);if(s)return s;let r=new Map,a=new Map;for(let c of t.features.values()){if(c.sourceUid&&r.set(String(c.sourceUid),c),c.kind!=="pad")continue;let l=/^(.*):pad:\d+:(.+)$/.exec(String(c.sourceUid||""));if(!l)continue;let d=`${l[1]}\0${l[2]}`;a.has(d)||a.set(d,[]),a.get(d).push(c)}let n=new Map;for(let c of e?.physical_objects||[])c.kind==="footprint_body"&&c.designator&&c.bbox_mm?.length===4&&n.set(c.designator,c);let i=new Map((e?.physical_objects||[]).map(c=>[c.uid,c])),o={bySource:r,padsByFootprintPin:a,bodies:n,objects:i};return sh.set(t,o),o}function nh({scene:t,topology:e},s,r){let a=String(s),n=t.componentFeatures.get(a);if(!n)return null;let i=U1(t,e),o=t.features.get(Number(n.featureId)),c=i.bodies.get(a),l=o?.bounds?Ir(o.bounds).box:c?D1(c.bbox_mm.map(Number)):null,d=o?.bounds?Ir(o.bounds).bottom:String(c?.layer||"").startsWith("B."),f=null;if(r!=null&&r!==""){let m=(e?.terminals||[]).find(u=>u.designator===a&&String(u.pin)===String(r)),h=m?.pcb_pad_id?i.objects.get(m.pcb_pad_id):null;if(f=h?.source_ids?.[0]&&i.bySource.get(String(h.source_ids[0]))||null,!f){let u=i.padsByFootprintPin.get(`${n.footprint}\0${r}`)||[],g=l?Zo(l):null,p=1/0;for(let y of u){let v=Zo(Ir(y.bounds).box),w=g?Math.hypot(v[0]-g[0],v[1]-g[1]):0;w<p&&([p,f]=[w,y])}}}let b=f?.bounds?Ir(f.bounds).box:null;return!l&&b&&(l=b,d=Ir(f.bounds).bottom),l?{reference:a,pin:f?String(r):null,focus:l,anchor:Zo(b||l),anchorBox:b,bottom:d,surfaceZ:tc(t.runtimeBounds,d)}:null}var Tn=class{#e=new Map;constructor(e=3e3){this.ttlMs=e}get size(){return this.#e.size}record(e,s,r){this.#e.set(e,{matrix:s,at:r})}release(e){this.#e.delete(e)}clear(){this.#e.clear()}active(e){let s=[];for(let[r,a]of this.#e)e-a.at>this.ttlMs?this.#e.delete(r):s.push(a.matrix);return s}};var Nn=1.5*1024*1024*1024;function sc(t){let e=Number(t);return Number.isFinite(e)&&e>0?e:Nn}function ih(t,e){if(e.netName||e.netUid){let s=e.netUid&&t.find(r=>r.uid===e.netUid)||e.netName&&gs(t,e.netName);return s?{kind:"net",id:Number(s.id)}:{kind:"unresolved"}}return e.netId?{kind:"net",id:Number(e.netId)}:e.featureId?{kind:"feature",id:Number(e.featureId)}:e.reference?{kind:"component",reference:String(e.reference)}:{kind:"board"}}function oh(t,e){if(!t||!e||t.occurrence!=null)return!1;let s=r=>String(r??"");return t.reference||e.reference?s(t.reference)===s(e.reference)&&s(t.pin)===s(e.pin):t.featureId&&e.featureId?Number(t.featureId)===Number(e.featureId):t.netName&&e.netName?s(t.netName)===s(e.netName):t.netCode&&e.netCode?Number(t.netCode)===Number(e.netCode):!1}function ch(t,e){if(e.kind==="net")t.selectNet(e.id,!0);else if(e.kind==="feature")t.selectFeature(e.id,!0);else if(e.kind==="component")t.selectComponent(e.reference,!0);else return!1;return!0}function lh(t,e){return e&&!t?"enter":!e&&t?"leave":null}function z1(t){return(Array.isArray(t)?t:[]).map((e,s)=>{let r=Ki(e?.color??Cs[s%Cs.length]);return{key:String(e?.key??s),mark:r,color:`#${(r&16777215).toString(16).padStart(6,"0")}`,members:(Array.isArray(e?.members)?e.members:[]).filter(a=>a&&typeof a.occurrence=="string"&&typeof a.net=="string")}})}function rc(){return{selection:null,gpuBudget:null,navigationSensitivity:null}}var G1=Object.freeze(["setSelection","resize","getViewState","setLayerVisible","applyLayerPreset","setShowBoard","setShowComponents","setShowPlaceholders","setRealisticColors","setBoardLayerVisible","setSeparation","setNavigationSensitivity","showNetLayers","setNetIsolation","setStatsOverlay","getStats","setLodOverride","setGpuBudget","pickAt","projectComponent","projectPoint"]),In=class{#e=null;constructor(e=rc()){this.shared=e}get attachedPort(){return this.#e}get port(){let e=this.#e;return e?.isCurrent?.()===!1?null:e}attach(e){if(!e)throw new TypeError("A mode controller attaches to a mounted scene port");this.detach(),this.#e=e,this.replay(e)}detach(){let e=this.#e;this.#e=null,this.release(),e?.dispose?.()}replay(){}release(){}setSelection(e){this.shared.selection=e||null;let s=this.port;s?.takeEcho?.(this.shared.selection)||s&&s.quietly(()=>this.applySelection(s,this.shared.selection))}setGpuBudget(e){this.shared.gpuBudget=e,this.port?.setGpuBudget(sc(e))}resize(){this.port?.resize()}getViewState(){return this.port?.getViewState()??null}setLayerVisible(e,s,r=null){this.port?.setLayerVisible(e,s,r)}applyLayerPreset(e,s=null){this.port?.applyLayerPreset(e,s)}setShowBoard(e){this.port?.setShowBoard(e)}setShowComponents(e){this.port?.setShowComponents(e)}setShowPlaceholders(e){this.port?.setShowPlaceholders(e)}setRealisticColors(e){this.port?.setRealisticColors(e)}setBoardLayerVisible(e,s,r){this.port?.setBoardLayerVisible(e,s,r)}setSeparation(e,s=null){this.port?.setSeparation(e,s)}setNavigationSensitivity(e){this.shared.navigationSensitivity=e,this.port?.setNavigationSensitivity(e)}showNetLayers(){this.port?.showNetLayers()}setNetIsolation(e){this.port?.setNetIsolation(e)}setStatsOverlay(e){this.port?.setStatsOverlay(e)}getStats(){return this.port?.stats()??null}setLodOverride(e){this.port?.setLodOverride(e)}pickAt(e,s){return Promise.resolve(this.port?.pickAt(e,s)??null)}projectComponent(e,s){return this.port?.projectComponent(e,s)??null}projectPoint(e,s){return this.port?.projectPoint(e,s)??null}},K1=Object.freeze(["setHighlightedNets","setHiddenComponents","getComponentReferences","setViewMode","renderInset","insetReady","insetSurfaceZ","releaseInset","insetTarget","projectInset","onSceneChange","insetStats","insetSettings","gpuIdle","loadAnalyticPack","setAnalyticOverlay","setAnalyticVectors","setAnalyticStyle","analyticColormaps","setAnalyticRelief","setClickSelect","analyticProbe","analyticAt","analyticStats","unloadAnalyticPack","loadMeshPack","meshPacks","setMeshPack","setMeshStyle","setMeshSelection","meshElement","meshElementAt","meshWorst","frameMeshElement","meshMarkers","meshStats","unloadMeshPack","cameraState","setCameraState"]),_n=class extends In{#e=[];#r=null;#a="pcb";#o=new Set;#c=null;#t=null;#l=!0;#n=null;#i=new Map;#s={shown:null,style:null,selection:null};attach(e,{workspace:s="pcb"}={}){this.#a=s,super.attach(e)}replay(e){this.#c=e.onSceneChange?.(()=>this.#u())??null,this.#u(),e.setWorkspace(this.#a),this.#r&&e.setHiddenComponents(this.#r),this.shared.gpuBudget!=null&&e.setGpuBudget(sc(this.shared.gpuBudget)),this.shared.navigationSensitivity!=null&&e.setNavigationSensitivity(this.shared.navigationSensitivity),this.shared.selection&&e.quietly(()=>this.applySelection(e,this.shared.selection)),this.#e.length&&this.#d(e,this.#e),this.#t&&this.#f(e,this.#t),this.#i.size&&this.#h(e),this.#l||e.setClickSelect(!1)}async#f(e,s){await e.loadAnalyticPack(s.bytes,s.options),s.overlay&&e.setAnalyticOverlay(s.overlay),this.#n&&e.setAnalyticRelief(this.#n),s.style&&e.setAnalyticStyle(s.style),s.vectors&&e.setAnalyticVectors(s.vectors)}async#h(e){for(let[s,r]of this.#i)await e.loadMeshPack(r,{key:s});this.port===e&&(this.#s.style&&e.setMeshStyle(this.#s.style),this.#s.shown!=null&&e.setMeshPack(this.#s.shown),this.#s.selection!=null&&e.setMeshSelection(this.#s.selection))}release(){this.#c?.(),this.#c=null}applySelection(e,s){s?.occurrence!=null&&e.selectOccurrence(s.occurrence),s?ch(e,ih(e.nets(),s)):e.clearSelection()}setWorkspace(e){this.#a=e,this.port?.setWorkspace(e)}setHighlightedNets(e){this.#e=Array.isArray(e)?[...e]:[];let s=this.port;s&&this.#d(s,this.#e)}#d(e,s){let r=ed(e.nets(),s),a=e.anyEmphasis();e.setHighlightedNetIds(r);let n=e.anyEmphasis(),i=lh(a,n);i==="enter"?e.showNetProbe():i==="leave"&&e.restoreVisibility(),e.isolating()&&n&&e.isolateLitNets()}setHiddenComponents(e){this.#r=Array.isArray(e)?[...e]:[],this.port?.setHiddenComponents(this.#r)}getComponentReferences(){return this.port?.getComponentReferences()??[]}setViewMode(e){this.port?.setViewMode(e)}renderInset(e,s,r){return!!this.port?.renderInset(e,s,r)}insetReady(){return!!this.port?.insetReady()}insetSurfaceZ(e){let s=this.port;return s?tc(s.insetBoard().scene.runtimeBounds,!!e):0}releaseInset(e){this.port?.releaseInset(String(e))}insetTarget(e,s){let r=this.port;return r?nh(r.insetBoard(),e,s):null}projectInset(e,s,r,a){let n=this.port;return n?ah(n.insetBoard().scene.runtimeBounds,e,s,r,a):null}onSceneChange(e){return this.#o.add(e),()=>this.#o.delete(e)}#u(){for(let e of this.#o)e()}insetStats(){return this.port?.insetStats()??null}insetSettings(e){return this.port?.insetSettings(e)??null}gpuIdle(){return this.port?.gpuIdle()??Promise.resolve()}async loadAnalyticPack(e,s={}){let r=e instanceof Uint8Array?e:new Uint8Array(e);return this.#t={bytes:r,options:s,overlay:null,vectors:null,style:this.#t?.style??null},this.port?this.port.loadAnalyticPack(r,s):null}setAnalyticOverlay(e){return this.#t&&(this.#t.overlay=e),this.port?.setAnalyticOverlay(e)??null}setAnalyticVectors(e){return this.#t&&(this.#t.vectors=e),this.port?.setAnalyticVectors(e)??null}setAnalyticStyle(e){return this.#t&&(this.#t.style={...this.#t.style||{},...e}),this.port?.setAnalyticStyle(e)??null}analyticColormaps(){return this.port?.analyticColormaps()??null}setAnalyticRelief(e){return this.#n=e||null,this.port?.setAnalyticRelief(this.#n)??null}setClickSelect(e){this.#l=e!==!1,this.port?.setClickSelect(this.#l)}analyticProbe(e,s){return this.port?.analyticProbe(e,s)??null}analyticAt(e,s){return this.port?.analyticAt(e,s)??Promise.resolve(null)}analyticStats(){return this.port?.analyticStats()??null}unloadAnalyticPack(){this.#t=null,this.port?.unloadAnalyticPack()}cameraState(){return this.port?.cameraState()??null}setCameraState(e){return!!this.port?.setCameraState(e)}async loadMeshPack(e,s={}){let r=e instanceof Uint8Array?e.slice():new Uint8Array(e),a=this.port;if(!a){let i=String(s.key??`mesh ${this.#i.size+1}`);return this.#i.set(i,r),null}let n=await a.loadMeshPack(r,s);return n&&this.#i.set(n.key,r),n}meshPacks(){return this.port?.meshPacks()??[]}setMeshPack(e){return this.#s.shown=e??null,this.#s.selection=null,this.port?.setMeshPack(this.#s.shown)??null}setMeshStyle(e){return this.#s.style={...this.#s.style||{},...e||{}},this.port?.setMeshStyle(e)??null}setMeshSelection(e){this.#s.selection=Number.isInteger(e)?e:null,this.port?.setMeshSelection(this.#s.selection)}meshElement(e){return this.port?.meshElement(e)??null}meshElementAt(e,s){return this.port?.meshElementAt(e,s)??null}meshWorst(e){return this.port?.meshWorst(e)??[]}frameMeshElement(e,s){let r=!!this.port?.frameMeshElement(e,s);return r&&(this.#s.selection=Number(e)),r}meshMarkers(){return this.port?.meshMarkers()??[]}meshStats(){return this.port?.meshStats()??null}unloadMeshPack(e){this.#i.delete(String(e)),this.#s.shown===String(e)&&(this.#s.shown=null),this.port?.unloadMeshPack(e)}},V1=Object.freeze(["setSystemScene","setNetEmphasis","frameNetEmphasis","frameAll","frameBoard","frameParts","setMoveMode","setMoveSpace","previewPose","cancelMove","getMoveState","setAssemblyExplode","setMoveSnap","pickSurfaceAt","setRouteMode","setHarnessEmphasis","setLabelsVisible","setHelpVisible","isHelpVisible","viewAxis"]),Rn=class extends In{#e=null;#r=null;#a=null;#o=!1;#c=!1;#t=null;#l=0;#n={...ns};attach(e,{moveAllowed:s=!1}={}){this.#o=!!s,super.attach(e)}replay(e){this.shared.gpuBudget!=null&&e.setGpuBudget(sc(this.shared.gpuBudget)),this.shared.navigationSensitivity!=null&&e.setNavigationSensitivity(this.shared.navigationSensitivity),this.#e&&e.setSystemScene(this.#e),this.#r&&this.#i(e,this.#r),e.setMoveAllowed(this.#o),e.setRouteMode(this.#c),this.#t&&e.setHarnessEmphasis(this.#t),e.setAssemblyExplode(this.#l),e.setMoveSnap({...this.#n}),this.#a!=null&&e.setLabelsVisible(this.#a)}applySelection(e,s){if(!s){e.clearSelection();return}if(e.focusPlacement(s.occurrence)!=="board")return;let r=ih(e.nets(),s);r.kind==="board"?e.selectBoardContext():ch(e,r)}setSystemScene(e){this.#e=e||null,e&&this.port?.setSystemScene(e)}setNetEmphasis(e){this.#r=Array.isArray(e)?e:[];let s=this.port;return s?this.#i(s,this.#r):[]}#i(e,s){let r=e.anyEmphasis(),a=e.setEmphasisSets(z1(s));if(!a)return[];let n=e.anyEmphasis(),i=lh(r,n);return i==="enter"?e.showNetProbe():i==="leave"&&(e.isolating()&&e.setNetIsolation(!1),e.restoreVisibility()),e.isolating()&&n&&e.isolateLitNets(),a}frameNetEmphasis(e=null,s=null){return this.port?.frameNetEmphasis(e,s)??!1}frameAll(){this.port?.frameAll()}frameBoard(e){return this.port?.frameBoard(e)??!1}frameParts(e){return this.port?.frameParts(e)??!1}setMoveAllowed(e){this.#o=!!e,this.port?.setMoveAllowed(this.#o)}setMoveMode(e,s){this.port?.setMoveMode(e,s)}setMoveSpace(e){this.port?.setMoveSpace(e)}setRouteMode(e){this.#c=!!e,this.port?.setRouteMode(this.#c)}setHarnessEmphasis(e){this.#t=e??{},this.port?.setHarnessEmphasis(this.#t)}previewPose(e){this.port?.previewPose(e)}cancelMove(){this.port?.cancelMove()}getMoveState(){return this.port?.getMoveState()??null}setAssemblyExplode(e){this.#l=Math.max(0,Math.min(1,Number(e)||0)),this.port?.setAssemblyExplode(this.#l)}setMoveSnap(e){this.#n=qa(e,this.#n),this.port?.setMoveSnap({...this.#n})}pickSurfaceAt(e,s){return this.port?.pickSurfaceAt(e,s)??null}setLabelsVisible(e){this.#a=!!e,this.port?.setLabelsVisible(this.#a)}setHelpVisible(e){this.port?.setHelpVisible(e)}isHelpVisible(){return!!this.port?.isHelpVisible()}viewAxis(e,s=!1){this.port?.viewAxis(e,s)}};function dh(t){let e=(s,r)=>{for(let a of s)Object.defineProperty(t,a,{configurable:!0,writable:!0,value(...n){return r(this)[a](...n)}})};e(G1,s=>s.activeMode),e(K1,s=>s.modes.board),e(V1,s=>s.modes.system)}var ac=Object.freeze({viridis:["#440154","#482878","#3e4989","#31688e","#26828e","#1f9e89","#35b779","#6ece58","#b5de2b","#fde725"],inferno:["#000004","#1b0c41","#4a0c6b","#781c6d","#a52c60","#cf4446","#ed6925","#fb9b06","#f7d13d","#fcffa4"],magma:["#000004","#180f3d","#440f76","#721f81","#9e2f7f","#cd4071","#f1605d","#fd9668","#feca8d","#fcfdbf"],plasma:["#0d0887","#46039f","#7201a8","#9c179e","#bd3786","#d8576b","#ed7953","#fb9f3a","#fdca26","#f0f921"],cividis:["#00224e","#123570","#3b496c","#575d6d","#707173","#8a8678","#a59c74","#c3b369","#e1cc55","#fee838"],turbo:["#30123b","#4662d7","#36aaf9","#1ae4b6","#72fe5e","#c8ef34","#faba39","#f66b19","#ca2a04","#7a0403"],coolwarm:["#3b4cc0","#6788ee","#9abbff","#c9d7f0","#edd1c2","#f7a889","#e26952","#b40426"],ember:["#e0e3ed","#ff9e1f","#db141a"],ice:["#f4f7fb","#9ecae1","#2171b5","#08306b"],white:["#fafaf5","#fafaf5"],greys:["#f7f7f7","#bdbdbd","#737373","#252525"]}),ct=256,xs=Object.freeze({fieldColormap:"viridis",arrowColormap:"ember",arrowDensity:70,arrowWidth:.07,arrowMinLength:.3,arrowOutline:[.05,.05,.07,.85]});function uh(t){let e=String(t).replace(/^#/,"");if(!/^[0-9a-fA-F]{6}$/.test(e))throw new TypeError(`colour ${t} is not #rrggbb`);return[0,2,4].map(s=>Number.parseInt(e.slice(s,s+2),16)/255)}function _r(t){if(Array.isArray(t)){if(t.length<2)throw new TypeError("a colormap needs two or more stops");return t.forEach(uh),[...t]}let e=ac[t];if(!e)throw new TypeError(`unknown colormap ${t}`);return[...e]}function Ds(t,e=ct){let s=_r(t).map(uh),r=new Float32Array(e*4);for(let a=0;a<e;a++){let n=a/(e-1)*(s.length-1),i=Math.min(s.length-2,Math.floor(n)),o=n-i;for(let c=0;c<3;c++)r[a*4+c]=s[i][c]*(1-o)+s[i+1][c]*o;r[a*4+3]=1}return r}function nc(t={},e=xs){let s={...e,...t||{}};_r(s.fieldColormap),_r(s.arrowColormap);let r=(a,n)=>{if(!(Number(s[a])>0&&Number(s[a])<=n))throw new RangeError(`${a} must be in (0, ${n}]`);s[a]=Number(s[a])};if(r("arrowDensity",400),r("arrowWidth",.5),r("arrowMinLength",1),!Array.isArray(s.arrowOutline)||s.arrowOutline.length!==4)throw new TypeError("arrowOutline is [r, g, b, a]");return s}var Us=class{__destroy_into_raw(){let e=this.__wbg_ptr;return this.__wbg_ptr=0,fh.unregister(this),e}free(){let e=this.__destroy_into_raw();Q.__wbg_analyticpack_free(e,0)}barrelRecords(){let e=Q.analyticpack_barrelRecords(this.__wbg_ptr);return Pr.__wrap(e)}bindingJson(e){let s,r;try{let i=Q.analyticpack_bindingJson(this.__wbg_ptr,e);var a=i[0],n=i[1];if(i[3])throw a=0,n=0,Cn(i[2]);return s=a,r=n,Lr(a,n)}finally{Q.__wbindgen_free(s,r,1)}}headerJson(){let e,s;try{let n=Q.analyticpack_headerJson(this.__wbg_ptr);var r=n[0],a=n[1];if(n[3])throw r=0,a=0,Cn(n[2]);return e=r,s=a,Lr(r,a)}finally{Q.__wbindgen_free(e,s,1)}}lowerSlice(e,s){let r=$1(e,Q.__wbindgen_malloc,Q.__wbindgen_realloc),a=jr,n=Q.analyticpack_lowerSlice(this.__wbg_ptr,r,a,s);if(n[2])throw Cn(n[1]);return Fr.__wrap(n[0])}constructor(e){let s=X1(e,Q.__wbindgen_malloc),r=jr,a=Q.analyticpack_new(s,r);if(a[2])throw Cn(a[1]);return this.__wbg_ptr=a[0],fh.register(this,this.__wbg_ptr,this),this}operationNetIndices(e){let s=Q.analyticpack_operationNetIndices(this.__wbg_ptr,e);var r=vt(s[0],s[1]).slice();return Q.__wbindgen_free(s[0],s[1]*4,4),r}};Symbol.dispose&&(Us.prototype[Symbol.dispose]=Us.prototype.free);var Pr=class t{static __wrap(e){let s=Object.create(t.prototype);return s.__wbg_ptr=e,hh.register(s,s.__wbg_ptr,s),s}__destroy_into_raw(){let e=this.__wbg_ptr;return this.__wbg_ptr=0,hh.unregister(this),e}free(){let e=this.__destroy_into_raw();Q.__wbg_barrelrecords_free(e,0)}floats(){let e=Q.barrelrecords_floats(this.__wbg_ptr);var s=Bn(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),s}skipped(){return Q.barrelrecords_skipped(this.__wbg_ptr)>>>0}words(){let e=Q.barrelrecords_words(this.__wbg_ptr);var s=vt(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),s}};Symbol.dispose&&(Pr.prototype[Symbol.dispose]=Pr.prototype.free);var Fr=class t{static __wrap(e){let s=Object.create(t.prototype);return s.__wbg_ptr=e,ph.register(s,s.__wbg_ptr,s),s}__destroy_into_raw(){let e=this.__wbg_ptr;return this.__wbg_ptr=0,ph.unregister(this),e}free(){let e=this.__destroy_into_raw();Q.__wbg_loweredslicerecords_free(e,0)}batches(){let e=Q.loweredslicerecords_batches(this.__wbg_ptr);var s=vt(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),s}contourEdgeOperations(){let e=Q.loweredslicerecords_contourEdgeOperations(this.__wbg_ptr);var s=vt(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),s}contourEdges(){let e=Q.loweredslicerecords_contourEdges(this.__wbg_ptr);var s=Bn(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),s}covers(){let e=Q.loweredslicerecords_covers(this.__wbg_ptr);var s=vt(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),s}cutIndices(){let e=Q.loweredslicerecords_cutIndices(this.__wbg_ptr);var s=vt(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),s}edgeCuts(){let e=Q.loweredslicerecords_edgeCuts(this.__wbg_ptr);var s=vt(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),s}fanVertices(){let e=Q.loweredslicerecords_fanVertices(this.__wbg_ptr);var s=Bn(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),s}outlineEdges(){let e=Q.loweredslicerecords_outlineEdges(this.__wbg_ptr);var s=Bn(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),s}outlineShapes(){let e=Q.loweredslicerecords_outlineShapes(this.__wbg_ptr);var s=vt(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),s}shapeCuts(){let e=Q.loweredslicerecords_shapeCuts(this.__wbg_ptr);var s=vt(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),s}shapes(){let e=Q.loweredslicerecords_shapes(this.__wbg_ptr);var s=vt(e[0],e[1]).slice();return Q.__wbindgen_free(e[0],e[1]*4,4),s}statsJson(){let e,s;try{let r=Q.loweredslicerecords_statsJson(this.__wbg_ptr);return e=r[0],s=r[1],Lr(r[0],r[1])}finally{Q.__wbindgen_free(e,s,1)}}subtractShapes(){return Q.loweredslicerecords_subtractShapes(this.__wbg_ptr)>>>0}};Symbol.dispose&&(Fr.prototype[Symbol.dispose]=Fr.prototype.free);function H1(){return{__proto__:null,"./prism_kicad_analytic_bg.js":{__proto__:null,__wbg___wbindgen_throw_bb96b2010945f0bc:function(e,s){throw new Error(Lr(e,s))},__wbindgen_cast_0000000000000001:function(e,s){return Lr(e,s)},__wbindgen_init_externref_table:function(){let e=Q.__wbindgen_externrefs,s=e.grow(4);e.set(0,void 0),e.set(s+0,void 0),e.set(s+1,null),e.set(s+2,!0),e.set(s+3,!1)}}}}var fh=typeof FinalizationRegistry>"u"?{register:()=>{},unregister:()=>{}}:new FinalizationRegistry(t=>Q.__wbg_analyticpack_free(t,1)),hh=typeof FinalizationRegistry>"u"?{register:()=>{},unregister:()=>{}}:new FinalizationRegistry(t=>Q.__wbg_barrelrecords_free(t,1)),ph=typeof FinalizationRegistry>"u"?{register:()=>{},unregister:()=>{}}:new FinalizationRegistry(t=>Q.__wbg_loweredslicerecords_free(t,1));function Bn(t,e){return t=t>>>0,q1().subarray(t/4,t/4+e)}function vt(t,e){return t=t>>>0,W1().subarray(t/4,t/4+e)}var Rr=null;function q1(){return(Rr===null||Rr.byteLength===0)&&(Rr=new Float32Array(Q.memory.buffer)),Rr}function Lr(t,e){return J1(t>>>0,e)}var Nr=null;function W1(){return(Nr===null||Nr.byteLength===0)&&(Nr=new Uint32Array(Q.memory.buffer)),Nr}var Cr=null;function Br(){return(Cr===null||Cr.byteLength===0)&&(Cr=new Uint8Array(Q.memory.buffer)),Cr}function X1(t,e){let s=e(t.length*1,1)>>>0;return Br().set(t,s/1),jr=t.length,s}function $1(t,e,s){if(s===void 0){let o=Or.encode(t),c=e(o.length,1)>>>0;return Br().subarray(c,c+o.length).set(o),jr=o.length,c}let r=t.length,a=e(r,1)>>>0,n=Br(),i=0;for(;i<r;i++){let o=t.charCodeAt(i);if(o>127)break;n[a+i]=o}if(i!==r){i!==0&&(t=t.slice(i)),a=s(a,r,r=i+t.length*3,1)>>>0;let o=Br().subarray(a+i,a+r),c=Or.encodeInto(t,o);i+=c.written,a=s(a,r,i,1)>>>0}return jr=i,a}function Cn(t){let e=Q.__wbindgen_externrefs.get(t);return Q.__externref_table_dealloc(t),e}var On=new TextDecoder("utf-8",{ignoreBOM:!0,fatal:!0});On.decode();var Y1=2146435072,ic=0;function J1(t,e){return ic+=e,ic>=Y1&&(On=new TextDecoder("utf-8",{ignoreBOM:!0,fatal:!0}),On.decode(),ic=e),On.decode(Br().subarray(t,t+e))}var Or=new TextEncoder;"encodeInto"in Or||(Or.encodeInto=function(t,e){let s=Or.encode(t);return e.set(s),{read:t.length,written:s.length}});var jr=0,Q1,Z1,Q;function eM(t,e){return Z1=t,Q=t.exports,Q1=e,Rr=null,Nr=null,Cr=null,Q.__wbindgen_start(),Q}async function tM(t,e){if(typeof Response=="function"&&t instanceof Response){if(!t.ok)throw new Error(`failed to fetch Wasm: ${t.status} ${t.statusText} fetching '${t.url}'`);if(typeof WebAssembly.instantiateStreaming=="function")try{return await WebAssembly.instantiateStreaming(t,e)}catch(a){if(s(t.type)&&t.headers.get("Content-Type")!=="application/wasm")console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n",a);else throw a}let r=await t.arrayBuffer();return await WebAssembly.instantiate(r,e)}else{let r=await WebAssembly.instantiate(t,e);return r instanceof WebAssembly.Instance?{instance:r,module:t}:r}function s(r){switch(r){case"basic":case"cors":case"default":return!0}return!1}}async function bh(t){if(Q!==void 0)return Q;t!==void 0&&(Object.getPrototypeOf(t)===Object.prototype?{module_or_path:t}=t:console.warn("using deprecated parameters for the initialization function; pass a single object instead")),t===void 0&&(t=new URL("prism_kicad_analytic_bg.wasm",import.meta.url));let e=H1();(typeof t=="string"||typeof Request=="function"&&t instanceof Request||typeof URL=="function"&&t instanceof URL)&&(t=fetch(t));let{instance:s,module:r}=await tM(await t,e);return eM(s,r)}var gh={schema:"prism.vendored_wasm.a0",purpose:"Reads materialization packs (kicad_monkey.materialization.a1 and a0) in the browser and lowers their slices for the analytic renderer.",source:{repository:"this repository",crate:"prism-kicad-wasm",native_src_rs_tree:"d8f684e585bc47d497a1be2034e52cb86ae3c61f",license:"MIT"},build:{target:"wasm32-unknown-unknown",profile:"release",features:["materialization"],wasm_bindgen:"0.2.127",rustc:"rustc 1.98.0 (88d9e12ae 2026-08-18)",command:"node scripts/build-analytic-wasm.mjs"},files:{"prism_kicad_analytic.js":"c93b31ad6ad5e7bc4ef2b0e658e1f514c81a9124dfc6a42db5ea1c5fa96d5fd9","prism_kicad_analytic_bg.wasm":"ff0e82c8f0083a32dd47bd265aff6d4a3f0ce0972f8080d9144cc9fd1e410934"}};var mh="prism-kicad-analytic.wasm",rM=Object.freeze(["kicad_monkey.materialization.a1","kicad_monkey.materialization.a0"]),Ms=1e3,oc=null;function zs(){return String(gh.files?.["prism_kicad_analytic_bg.wasm"]||"").slice(0,16)}function xh(){let t=zs();try{return new URL(`${mh}?v=${t}`,import.meta.url)}catch{return`/${mh}?v=${t}`}}function aM(t=xh()){return oc??=bh({module_or_path:t}).catch(e=>{throw oc=null,e}),oc}function nM(t,e,s=Ms){let r=t.lowerSlice(e,s);try{return{shapes:new Uint32Array(r.shapes()),subtractShapes:r.subtractShapes(),fanVertices:new Float32Array(r.fanVertices()),covers:new Uint32Array(r.covers()),batches:new Uint32Array(r.batches()),contourEdges:new Float32Array(r.contourEdges()),contourEdgeOperations:new Uint32Array(r.contourEdgeOperations()),shapeCuts:new Uint32Array(r.shapeCuts()),edgeCuts:new Uint32Array(r.edgeCuts()),cutIndices:new Uint32Array(r.cutIndices()),outlineEdges:new Float32Array(r.outlineEdges()),outlineShapes:new Uint32Array(r.outlineShapes()),stats:JSON.parse(r.statsJson())}}finally{r.free()}}function Dr(){return String(xh())}async function Ur(t,{wasm:e}={}){await aM(e);let s=new Us(t instanceof Uint8Array?t:new Uint8Array(t)),r=JSON.parse(s.headerJson());if(!rM.includes(r.schema))throw new Error(`unsupported materialization schema ${r.schema}`);return{header:r,lowerSlice(a,n=Ms){return nM(s,a,n)},barrels(){let a=s.barrelRecords();try{return{floats:new Float32Array(a.floats()),words:new Uint32Array(a.words()),skipped:a.skipped()}}finally{a.free()}},binding(a){return JSON.parse(s.bindingJson(a))},netIndices(){return new Uint32Array(s.operationNetIndices(Gs(r)))},free(){s.free()}}}function Gs(t){return(t.chunks||[]).reduce((e,s)=>e+Number(s.operation_count||0),0)}function iM(t,e){let s=null;for(let r of t.chunks||[]){if(r.slice_key!==e)continue;let a=r.bounds,n=[a.min_x_nm,a.min_y_nm,a.max_x_nm,a.max_y_nm].map(i=>i/1e6);s=s?[Math.min(s[0],n[0]),Math.min(s[1],n[1]),Math.max(s[2],n[2]),Math.max(s[3],n[3])]:n}return s}var oM={conductor:"copper",solder_mask:"mask",silkscreen:"silk",paste:"paste",dielectric:"dielectric"},Mh=1e-6,kh=2e-6,yh=1e-7,vh={"fr4 natural":[109,116,75],"ptfe natural":[252,252,250],polyimide:[205,130,0],"phenolic natural":[92,17,6],aluminum:[213,213,213]};function cM(t){let e=String(t||"").trim(),s=/^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(e);return[...(s?[0,2,4].map(a=>parseInt(s[1].slice(a,a+2),16)):vh[e.toLowerCase()]||vh["fr4 natural"]).map(a=>a/255),1]}function Sh(t,e,s=0){let r=new Map((e||[]).map(u=>[String(u.name),u])),a=[...t.stack?.slices||[]].sort((u,g)=>u.order-g.order),n=a.filter(u=>u.role==="conductor"),i=u=>Number(r.get(String(u?.kicad_layer||""))?.id||0),o=i(n[0]),c=i(n[n.length-1]),l=[],d=[];for(let u of a){let g=oM[u.role],p=r.get(String(u.kicad_layer||"")),y=iM(t,u.key);if(!g||!p||!y){g&&d.push(u.key);continue}let v=Number(p.z_mm||0)/1e3+s,w=(Number(p.thickness_mm)||Number(u.thickness_nm||0)/1e6)/2e3,x=u.side==="back"||g!=="dielectric"&&g!=="copper"&&v<s,E={key:u.key,role:g,layerId:Number(p.id),side:u.side||null,bounds:y};if(g==="dielectric"){E.color=cM(p.color);let A=[...n].reverse().find(N=>N.order<u.order),T=n.find(N=>N.order>u.order),R=[i(A)||i(T),i(T)||i(A)],I={zTop:v+w,zBottom:v-w};l.push({...E,...I,face:"top",z:v+w-yh,faceDown:!1,outer:!1,offsetLayers:R}),l.push({...E,...I,face:"bottom",z:v-w+yh,faceDown:!0,outer:!1,offsetLayers:R})}else if(g==="copper"){let A=n.indexOf(u),T=A===n.length-1&&n.length>1,R=A===0||T,I={...E,bottom:T,outer:R,zTop:v+w,zBottom:v-w,offsetLayers:[Number(p.id),Number(p.id)]};l.push({...I,face:"top",z:v+w,faceDown:!1,mark:R&&!T,walls:!T}),l.push({...I,face:"bottom",z:v-w,faceDown:!0,mark:T,walls:T})}else{let A=g==="silk"?kh:g==="paste"?Mh:0,T=x?c:o;l.push({...E,z:x?v-w-A:v+w+A,faceDown:x,outer:!1,thickness:w*2,offsetLayers:[T,T]})}}lM(l);let f=l.filter(u=>u.role==="dielectric"),b=f.filter(u=>!u.faceDown).sort((u,g)=>g.z-u.z)[0],m=f.filter(u=>u.faceDown).sort((u,g)=>u.z-g.z)[0];for(let u of f)u.skin=u===b||u===m;let h={dielectric:0,copper:1,mask:2,paste:3,silk:4};return l.sort((u,g)=>h[u.role]-h[g.role]),{planned:l,unmatched:d}}function lM(t){for(let e of t){if(e.role!=="mask"&&e.role!=="silk"&&e.role!=="paste")continue;let s=t.find(c=>c.role==="copper"&&c.mark&&c.faceDown===e.faceDown);if(!s)continue;let r=e.faceDown?-1:1,a=e.faceDown?s.zTop:s.zBottom,n=e.faceDown?s.zBottom:s.zTop,o=t.find(c=>c.role==="mask"&&c.faceDown===e.faceDown)?.thickness||0;e.role==="mask"?(e.coat=o,e.zLow=a+r*o):e.role==="silk"?e.zLow=a+r*(o+kh):e.z=n+r*Mh}}function uc(t,e){let s=new Float32Array(Math.max(1,e)).fill(Number.NaN);if(ArrayBuffer.isView(t)||Array.isArray(t))for(let r=0;r<Math.min(e,t.length);r+=1)s[r]=Number(t[r]);else for(let[r,a]of Object.entries(t||{})){let n=Number(r);Number.isInteger(n)&&n>=0&&n<e&&(s[n]=Number(a))}return s}function Ks(t){let e=1/0,s=-1/0;for(let r of t)Number.isFinite(r)&&(e=Math.min(e,r),s=Math.max(s,r));return Number.isFinite(e)?[e,s]:[0,1]}function Fn(t){let e=new Map,s=1e3;for(let r of t.slices||[]){if(!(r.nx>0&&r.ny>0)||r.values.length!==r.nx*r.ny)throw new Error(`grid field slice ${r.slice_key} has ${r.values.length} values for ${r.nx} x ${r.ny} cells`);e.set(r.slice_key,{originMm:[(t.origin_x_m+r.ix0*t.dx_m)*s,(t.origin_y_m+r.iy0*t.dy_m)*s],pitchMm:[t.dx_m*s,t.dy_m*s],width:r.nx,height:r.ny,values:r.values})}return e}function Eh(t){let e=new Map;for(let r of t||[])e.has(r.slice_key)||e.set(r.slice_key,[]),e.get(r.slice_key).push(r);let s=new Map;for(let[r,a]of e){let n=Number(a[0].pitch_nm);if(!(n>0)||a.some(b=>Number(b.pitch_nm)!==n))throw new Error(`field tiles of ${r} must share one positive pitch`);let i=Math.min(...a.map(b=>b.origin_nm[0])),o=Math.min(...a.map(b=>b.origin_nm[1])),c=(b,m)=>{let h=(b-m)/n;if(!Number.isInteger(h))throw new Error(`field tile of ${r} is off its pitch grid`);return h},l=Math.max(...a.map(b=>c(b.origin_nm[0],i)+b.width)),d=Math.max(...a.map(b=>c(b.origin_nm[1],o)+b.height)),f=new Float32Array(l*d).fill(Number.NaN);for(let b of a){let m=c(b.origin_nm[0],i),h=c(b.origin_nm[1],o);for(let u=0;u<b.height;u+=1)f.set(b.values.subarray?b.values.subarray(u*b.width,(u+1)*b.width):b.values.slice(u*b.width,(u+1)*b.width),(h+u)*l+m)}s.set(r,{originMm:[i/1e6,o/1e6],pitchMm:n/1e6,width:l,height:d,values:f})}return s}var cc=8,Pn=8,wh=4294967295,dM=Object.freeze({unplated:2,tentedFront:4,tentedBack:8,coveredFront:16,coveredBack:32,pluggedFront:64,pluggedBack:128,filled:256,capped:512,castellated:1024}),lc=16;function uM(t,e,s){let r=null;for(let a=0;t&&a+3<t.length;a+=4){let n=[t[a],t[a+1]],i=[t[a+2],t[a+3]],o=[i[0]-n[0],i[1]-n[1]],c=o[0]*o[0]+o[1]*o[1];if(c<=0)continue;let l=Math.max(0,Math.min(1,((e[0]-n[0])*o[0]+(e[1]-n[1])*o[1])/c)),d=Math.hypot(e[0]-n[0]-l*o[0],e[1]-n[1]-l*o[1]);if(d>s||r&&d>=r.distance)continue;let f=Math.sqrt(c),b=[o[1]/f,o[0]/f];r={distance:d,normal:b,offset:(b[0]*n[0]-b[1]*n[1])/1e3}}return r&&{normal:r.normal,offset:r.offset}}function Ah(t,e,s,r=null){let a=(t.stack?.slices||[]).filter(m=>m.role==="conductor").sort((m,h)=>m.order-h.order),n=new Map((s||[]).filter(m=>m.role===void 0||m.role==="copper").map(m=>[m.key,m])),i=m=>{let h=n.get(m.key);if(!h)return null;if(h.zTop!==void 0)return{top:h.zTop,bottom:h.zBottom,layerId:h.layerId};let u=Number(m.thickness_nm||0)/1e9;return h.bottom?{top:h.z+u,bottom:h.z,layerId:h.layerId}:{top:h.z,bottom:h.z-u,layerId:h.layerId}},o=Math.floor(e.floats.length/cc),c=new ArrayBuffer(o*lc*4),l=new Float32Array(c),d=new Uint32Array(c),f=0,b=e.skipped||0;for(let m=0;m<o;m+=1){let h=e.floats.subarray(m*cc,(m+1)*cc),u=e.words.subarray(m*Pn,(m+1)*Pn),[g,p]=[Math.min(u[1],u[2]),Math.max(u[1],u[2])],y=a.filter(A=>A.order>=g&&A.order<=p&&(u[3]===wh||A.order>u[3])&&(u[4]===wh||A.order<u[4])),v=y.length?i(y[0]):null,w=y.length?i(y[y.length-1]):null;if(!v||!w){b+=1;continue}let x=f*lc;l.set([h[0]/1e3,-h[1]/1e3,h[2]/1e3,-h[3],h[4]/1e3,h[5]/1e3,v.top,w.bottom],x),d.set([u[0],v.layerId,w.layerId,u[5]],x+8);let E=u[5]&dM.castellated?uM(r,[h[0],h[1]],h[4]+h[2]):null;l.set(E?[E.normal[0],E.normal[1],E.offset,0]:[0,0,1,0],x+12),f+=1}return{data:c.slice(0,f*lc*4),count:f,skipped:b}}var dc=12,fM=0,hM=1;function Th(t,e,s,r=0){let a=(s||[]).filter(m=>m.role==="soldermask").map(m=>Number(m.z_mm)/1e3+r+Math.sign(Number(m.z_mm))*Number(m.thickness_mm||0)/2e3),n=a.length?Math.max(...a):null,i=a.length?Math.min(...a):null,o=t.filter(m=>m.role==="dielectric"&&m.face==="top"&&e.get(m.key)?.contourEdges?.length),c=[],l=(m,h,u,g,p,y)=>{let v=e.get(m.key).contourEdges;for(let w=0;w+3<v.length;w+=4)c.push([v[w],v[w+1],v[w+2],v[w+3],h,u,g,p,y])};for(let m of o)l(m,m.zTop,m.zBottom,m.offsetLayers[0],m.offsetLayers[1],fM);for(let m of t.filter(h=>h.role==="copper"&&h.face==="top")){let h=w=>Math.min(Math.abs(w.zBottom-m.zTop),Math.abs(w.zTop-m.zBottom)),u=[...o].sort((w,x)=>h(w)-h(x))[0];if(!u)continue;let g=m.outer&&!m.bottom,p=m.outer&&m.bottom,y=g&&n!=null?Math.max(n,m.zTop):m.zTop,v=p&&i!=null?Math.min(i,m.zBottom):m.zBottom;l(u,y,v,m.layerId,m.layerId,hM)}let d=new ArrayBuffer(c.length*dc*4),f=new Float32Array(d),b=new Uint32Array(d);return c.forEach(([m,h,u,g,p,y,v,w,x],E)=>{f.set([m/1e3,-h/1e3,u/1e3,-g/1e3,p,y,0,0],E*dc),b.set([v,w,x,0],E*dc+8)}),{data:d,count:c.length}}function Ih(t,e){let s=new Map;for(let o of e||[])for(let c of o?.aliases||[])s.has(String(c))||s.set(String(c),Number(o.id));for(let o of e||[])o?.name&&s.set(String(o.name),Number(o.id));let r=t.header.nets||[];if(typeof t.netIndices=="function"){let o=new Uint32Array(r.length+1);r.forEach((d,f)=>{o[f+1]=s.get(d.name??d.key)||s.get(d.key)||0});let c=t.netIndices(),l=new Uint32Array(c.length);for(let d=0;d<c.length;d+=1)l[d]=o[c[d]];return l}let a=new Map(r.map(o=>[o.key,o.name])),n=Gs(t.header),i=new Uint32Array(n);for(let o=0;o<n;o+=1){let c=t.binding(o)?.net_key;c&&(i[o]=s.get(a.get(c)??c)||0)}return i}var _h={Uint32Array,Float32Array},zr=".board";function Rh(t,e,s){return{header:t,barrelFloats:e.floats,barrelWords:e.words,barrelSkipped:e.skipped,netIndices:s}}function Ln(t,e,s,r){return`analytic-lowered-a1/${t}/${e}/${s}/${r}`}function pM(t){let e=[],s=[];for(let[d,f]of Object.entries(t)){if(!ArrayBuffer.isView(f))continue;let b=f.constructor.name;if(!_h[b])throw new TypeError(`cannot cache a ${b} (${d})`);e.push({name:d,kind:b,length:f.length}),s.push(new Uint8Array(f.buffer,f.byteOffset,f.byteLength))}let r=Object.fromEntries(Object.entries(t).filter(([,d])=>!ArrayBuffer.isView(d))),a=new TextEncoder().encode(JSON.stringify({fields:e,rest:r})),n=Math.ceil(a.length/4)*4,i=8+n+s.reduce((d,f)=>d+Math.ceil(f.length/4)*4,0),o=new Uint8Array(i),c=new DataView(o.buffer);c.setUint32(0,1280527440,!0),c.setUint32(4,a.length,!0),o.set(a,8);let l=8+n;for(let d of s)o.set(d,l),l+=Math.ceil(d.length/4)*4;return o}function jn(t){let e=t instanceof Uint8Array?t:new Uint8Array(t);if(e.length<8)return null;let s=new DataView(e.buffer,e.byteOffset,e.byteLength);if(s.getUint32(0,!0)!==1280527440)return null;let r=s.getUint32(4,!0),a;try{a=JSON.parse(new TextDecoder().decode(e.subarray(8,8+r)))}catch{return null}let n={...a.rest},i=8+Math.ceil(r/4)*4;for(let{name:o,kind:c,length:l}of a.fields){let d=_h[c];if(!d)return null;let f=l*d.BYTES_PER_ELEMENT;if(i+f>e.length||(e.byteOffset+i)%d.BYTES_PER_ELEMENT)return null;n[o]=new d(e.buffer,e.byteOffset+i,l),i+=Math.ceil(f/4)*4}return n}async function Gr(t,{cacheKey:e,wasmKey:s,toleranceNm:r},a){let n=new Map;return!t?.read||!e||await Promise.all(a.map(async i=>{try{let o=await t.read(Ln(e,s,r,i)),c=o?jn(o):null;c&&n.set(i,c)}catch{}})),n}function fc(t,{cacheKey:e,wasmKey:s,toleranceNm:r},a){return!t?.write||!e?Promise.resolve():Promise.all([...a].map(([n,i])=>t.write(Ln(e,s,r,n),i instanceof Uint8Array?i:pM(i)).catch(()=>{}))).then(()=>{})}function Nh(t,e,s){return`analytic-lowered-a1/${t}/${e}/${s}/.complete`}async function Ch(t,{cacheKey:e,wasmKey:s,toleranceNm:r}){if(!t?.read||!e)return!1;try{return!!await t.read(Nh(e,s,r))}catch{return!1}}async function Bh(t,{cacheKey:e,wasmKey:s,toleranceNm:r},a=Promise.resolve()){!t?.write||!e||(await a,await t.write(Nh(e,s,r),new Uint8Array([1])).catch(()=>{}))}var bM="prism-semantic-viewer-lower.js",Dn=3;function gM(){if(typeof Worker>"u")return null;try{let t=new URL(import.meta.url),e=t.searchParams.get("v");return new URL(`${bM}${e?`?v=${e}`:""}`,t)}catch{return null}}function Un(t,e=globalThis.navigator?.hardwareConcurrency||4){return Math.max(1,Math.min(Dn,Math.max(1,e-1),t))}function mM(t,e,s){let r=Array.from({length:Math.max(1,s)},()=>({keys:[],load:0})),a=new Map(t.map((i,o)=>[i,o])),n=[...t].sort((i,o)=>(e.get(o)||1)-(e.get(i)||1)||a.get(i)-a.get(o));for(let i of n){let o=r.reduce((c,l)=>l.load<c.load?l:c,r[0]);o.keys.push(i),o.load+=e.get(i)||1}return r.filter(i=>i.keys.length).map(i=>i.keys.sort((o,c)=>a.get(o)-a.get(c)))}function Oh(t){let e=new Map;for(let s of t?.chunks||[])e.set(s.slice_key,(e.get(s.slice_key)||0)+Number(s.operation_count||0));return e}var hc=new Map;function bc(t){if(!hc.has(t)){let e=typeof WebAssembly?.compileStreaming=="function"&&typeof fetch=="function"?WebAssembly.compileStreaming(fetch(t)).catch(()=>null):Promise.resolve(null);hc.set(t,e)}return hc.get(t)}var Kr=class t{static start(e,s,r=Un(Dn)){let a=gM();if(!a||typeof s!="string")return null;let n=[],i=bc(s);for(let o=0;o<r;o+=1){let c;try{c=new Worker(a,{type:"module",name:`analytic-lower-${o}`})}catch{break}let l={worker:c,pending:new Map,alive:!0};c.onmessage=({data:f})=>{let b=l.pending.get(f.id);l.pending.delete(f.id),b?.(f)},c.onerror=f=>{f.preventDefault?.(),pc(l,"worker failed")},l.opened=new Promise(f=>l.pending.set(0,b=>f(b.error?null:b.header)));let d=(e instanceof Uint8Array?e:new Uint8Array(e)).slice();i.then(f=>c.postMessage({type:"open",bytes:d.buffer,wasmUrl:s,wasmModule:f},[d.buffer])),n.push(l)}return n.length?new t(n):null}constructor(e){this.members=e,this.nextId=1}async header(){for(let e of this.members){let s=await e.opened;if(s&&e.alive)return s}return null}async host(){for(let e of this.members)if(await e.opened&&e.alive)return e;return null}async ask(e,s={},r=[],a=null){let n=a||await this.host();if(!n)throw new Error("no lowering worker has the pack open");return new Promise((i,o)=>{let c=this.nextId++;n.pending.set(c,l=>l.error?o(new Error(l.error)):i(l)),n.worker.postMessage({type:e,id:c,...s},r)})}async steps(e,s=null,r=[]){let a=[];for(let o of this.members)await o.opened&&o.alive&&a.push(o);let n=(o,c)=>Object.fromEntries(c.map(l=>[l,ArrayBuffer.isView(o[l])?o[l].slice():o[l]])),i=["shapes","subtractShapes","contourEdges","contourEdgeOperations","outlineEdges","outlineShapes"];return Promise.all(e.map(([o,c],l)=>{if(!a.length)return null;let d={key:r[l],store:s?.identity??null,copper:n(o,i),mask:n(c,["shapes","subtractShapes"])},f=a[l%a.length];return s&&s.writes.push(this.stored(f,this.nextId,s)),this.ask("step",d,[],f).then(b=>b.step,()=>null)}))}stored(e,s,r){return new Promise(a=>e.pending.set(-s,n=>{for(let[i,o]of n.stored||[])r.adopt(i,o);a()}))}async release(){let e=await this.host();for(let s of this.members)s!==e&&pc(s,"worker released");this.members=e?[e]:[]}async lower(e,s,r=new Map,a=null){if(!e.length)return new Map;let n=await Promise.all(this.members.map(d=>d.opened)),i=this.members.filter((d,f)=>n[f]&&d.alive);if(!i.length)return null;let o=mM(e,r,i.length),c=await Promise.all(o.map((d,f)=>new Promise(b=>{let m=i[f],h=this.nextId++;a&&a.writes.push(this.stored(m,h,a)),m.pending.set(h,u=>b(u.error?null:new Map(Object.entries(u.lowered)))),m.worker.postMessage({type:"lower",id:h,keys:d,toleranceNm:s,store:a?.identity??null})})));if(c.every(d=>d===null))return null;let l=new Map;for(let d of c)for(let[f,b]of d||[])l.set(f,b);return l}close(){for(let e of this.members)pc(e,"worker closed");this.members=[]}};function pc(t,e){t.alive=!1,t.worker.terminate();let s=[...t.pending.values()];t.pending.clear();for(let r of s)r({error:e})}async function Ph(t){let e=await t.header();if(!e)return null;let s=Gs(e);return{header:e,hosted:!0,async barrels(){return(await t.ask("barrels")).barrels},async netIndices(){return(await t.ask("netIndices",{count:s})).indices},async binding(r){return(await t.ask("binding",{index:r})).binding},free(){t.close()}}}function Fh(t,e){return{header:t.header,hosted:!0,async barrels(){return{floats:t.barrelFloats,words:t.barrelWords,skipped:t.barrelSkipped}},async netIndices(){return t.netIndices},async binding(s){if(!e)throw new Error("no worker holds the pack");return(await e.ask("binding",{index:s})).binding},free(){e?.close()}}}async function Lh(t,e,s,r,{weights:a=new Map,workers:n}={}){if(!e.length)return new Map;let i=Kr.start(t,r,n??Un(e.length));if(!i)return null;try{return await i.lower(e,s,a)}finally{i.close()}}function jh(t,e){let s=new Float32Array(t.buffer,t.byteOffset+e*20*4,20),[r,a,n,i,o,c]=[s[4],s[5],s[6],s[7],s[8],s[9]],l=[1/0,1/0,-1/0,-1/0];for(let[d,f]of[[s[10],s[11]],[s[12],s[11]],[s[10],s[13]],[s[12],s[13]]]){let b=r*d+a*f+o,m=n*d+i*f+c;l[0]=Math.min(l[0],b),l[1]=Math.min(l[1],m),l[2]=Math.max(l[2],b),l[3]=Math.max(l[3],m)}return l}function Uh(t){let e=t.contourEdges||new Float32Array(0),s=t.contourEdgeOperations||new Uint32Array(0),r=t.shapeCuts||new Uint32Array(0),a=t.edgeCuts||new Uint32Array(0),n=t.cutIndices||new Uint32Array(0),i=r.length,o=new Uint32Array(Math.max(1,i+n.length));for(let g=0;g<i;g+=2)o[g]=r[g]+i,o[g+1]=r[g+1];o.set(n,i);let c=t.outlineEdges||new Float32Array(0),l=t.outlineShapes||new Uint32Array(0),d=Math.min(e.length/4,s.length),f=new Uint32Array(Math.max(1,d+l.length)*7),b=new Uint32Array(e.buffer,e.byteOffset,e.length),m=0;for(let g=0;g<d;g+=1){if(s[g]&2147483648)continue;let p=m*7;f[p]=b[g*4],f[p+1]=b[g*4+1],f[p+2]=b[g*4+2],f[p+3]=b[g*4+3],f[p+4]=s[g],f[p+5]=(a[g*2]??0)+i,f[p+6]=a[g*2+1]??0,m+=1}let h=m,u=new Uint32Array(c.buffer,c.byteOffset,c.length);for(let g=0;g<l.length;g+=1){let p=m*7;f[p]=u[g*4],f[p+1]=u[g*4+1],f[p+2]=u[g*4+2],f[p+3]=u[g*4+3],f[p+4]=(1073741824|l[g])>>>0,m+=1}return{edgeWords:f,cutWords:o,regionEdges:h,skirtEdges:m-h}}function gc(t){return t.edgeWords?t:Object.assign(t,Uh(t))}function zh(t,e,s=.05){let r=e.shapes.subarray(0,e.subtractShapes*20),a=t.shapes.length/20,n=new Uint32Array(t.shapes.length+r.length);n.set(t.shapes),n.set(r,t.shapes.length);let i=r.length/20,o=new Float64Array(i*4),[c,l,d,f]=[1/0,1/0,-1/0,-1/0];for(let _=0;_<i;_+=1){let P=jh(r,_);o.set(P,_*4),c=Math.min(c,P[0]),l=Math.min(l,P[1]),d=Math.max(d,P[2]),f=Math.max(f,P[3])}let[b,m]=[Math.floor(c),Math.floor(l)],h=i?Math.floor(d)-b+1:0,u=i?Math.floor(f)-m+1:0,g=(_,P,O)=>Math.min(O-1,Math.max(0,Math.floor(_)-P)),p=new Uint32Array(h*u+1),y=(_,P)=>{let[O,F]=[g(o[_*4],b,h),g(o[_*4+2],b,h)],[G,W]=[g(o[_*4+1],m,u),g(o[_*4+3],m,u)];for(let X=O;X<=F;X+=1)for(let J=G;J<=W;J+=1)P(X*u+J)};for(let _=0;_<i;_+=1)y(_,P=>{p[P+1]+=1});for(let _=0;_<h*u;_+=1)p[_+1]+=p[_];let v=new Uint32Array(p[h*u]),w=p.slice(0,h*u);for(let _=0;_<i;_+=1)y(_,P=>{v[w[P]++]=_});let x=[],E=[],A=new Uint32Array(i),T=0,R=(_,P,O,F)=>{let G=x.length;if(T+=1,i&&Math.floor(O)>=b&&Math.floor(_)<=b+h-1&&Math.floor(F)>=m&&Math.floor(P)<=m+u-1){let[W,X]=[g(_,b,h),g(O,b,h)],[J,se]=[g(P,m,u),g(F,m,u)];for(let ee=W;ee<=X;ee+=1)for(let $=J;$<=se;$+=1){let V=ee*u+$;for(let oe=p[V];oe<p[V+1];oe+=1){let Se=v[oe];A[Se]!==T&&(A[Se]=T,o[Se*4]<=O&&_<=o[Se*4+2]&&o[Se*4+1]<=F&&P<=o[Se*4+3]&&x.push(a+Se))}}}E.push(G,x.length-G)};for(let _=t.subtractShapes;_<a;_+=1){let P=jh(t.shapes,_);R(P[0]-s,P[1]-s,P[2]+s,P[3]+s)}let I=a-t.subtractShapes,N=t.contourEdges||new Float32Array(0);for(let _=0;_+3<N.length;_+=4)R(Math.min(N[_],N[_+2])-s,Math.min(N[_+1],N[_+3])-s,Math.max(N[_],N[_+2])+s,Math.max(N[_+1],N[_+3])+s);let C=Uh({...t,shapeCuts:new Uint32Array(E.slice(0,I*2)),edgeCuts:new Uint32Array(E.slice(I*2)),cutIndices:new Uint32Array(x)});return{shapes:n,...C}}function Gh(t){let e=[];for(let s of t){if(s.role!=="mask"||s.zLow===void 0)continue;let r=t.find(a=>a.role==="copper"&&a.mark&&a.faceDown===s.faceDown);r&&e.push([s,r])}return e}function zn(t,e){return`step:${t.key}:${e.key}`}function Kh(t){let e=t.contourEdges||new Float32Array(0),s=t.contourEdgeOperations||new Uint32Array(0),r=[];for(let f=0;f<s.length&&f*4+3<e.length;f+=1)s[f]&2147483648||r.push(f);if(!r.length)return null;let[a,n]=[e[r[0]*4],e[r[0]*4+1]],i=new Float32Array(r.length*6),o=[1/0,1/0,-1/0,-1/0],c=new Float32Array(r.length*4),l=new Uint32Array(r.length);r.forEach((f,b)=>{let[m,h,u,g]=e.subarray(f*4,f*4+4);i.set([a,n,m,h,u,g],b*6),c.set([m,h,u,g],b*4),l[b]=s[f],o[0]=Math.min(o[0],m,u),o[1]=Math.min(o[1],h,g),o[2]=Math.max(o[2],m,u),o[3]=Math.max(o[3],h,g)});let d=new Uint32Array(6);return d[0]=s[r[0]],d.set(new Uint32Array(Float32Array.from(o).buffer),2),gc({shapes:new Uint32Array(0),subtractShapes:0,fanVertices:i,covers:d,batches:new Uint32Array([0,0,r.length*3,0,1]),contourEdges:c,contourEdgeOperations:l})}var Yn={color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}};function mc(t){let e=Float32Array.from(t);for(let s=0;s<e.length;s+=1)Number.isFinite(e[s])||(e[s]=3e38);return e}var Kn=2,yM=[.5,.55,.64],vM=.5,wM=5e-4,xM={mask:"soldermask",silk:"silkscreen",paste:"paste"};function MM(t,e){let s=xM[e.role];return!!(t?.size&&s)&&t.has(SM(s,e.faceDown?"back":"front"))}function kM(t,e){let s=e?.soldermask?.front;return!t.soldermask&&s?.length>=3&&(t.soldermask={color:s,metallic:0,roughness:.6}),!t.paste&&e?.paste?.length>=3&&(t.paste={color:e.paste,metallic:0,roughness:.45}),!t.silkscreen&&e?.silkscreen?.length>=3&&(t.silkscreen={color:e.silkscreen,metallic:0,roughness:.8}),t}function SM(t,e){return`${t}:${e}`}var EM=128*1048576,wc=class{constructor(e){this.budget=e,this.entries=new Map,this.generation=0}texture(e,s){let r=e.values,a=this.entries.get(r);return a?this.entries.delete(r):a={texture:s(),bytes:e.width*e.height*4},a.used=this.generation,this.entries.set(r,a),a.texture}bytes(){let e=0;for(let s of this.entries.values())e+=s.bytes;return e}trim(){let e=this.bytes();for(let[s,r]of this.entries){if(e<=this.budget)break;r.used!==this.generation&&(r.texture.destroy(),e-=r.bytes,this.entries.delete(s))}this.generation+=1}clear(){for(let e of this.entries.values())e.texture.destroy();this.entries.clear()}},qr=.3,AM=2.5,TM=3.5,Re=8,fe=Re*Re,Wr=512,IM=256,tp=1536,Xr=512,Vn=15e-5,Hn=1e-5,qn=1e-4;function Wn(t,e,s,r,a,n,i){for(let o=0;o<6;o+=1){let c=t[o],l=c[0],d=c[1],f=c[2],b=c[3],m=l>=0?a:e,h=d>=0?n:s,u=f>=0?i:r;if(l*m+d*h+f*u+b<0)return!0}return!1}function $h(t,e,s,r,a,n,i,o,c,l){if(!t||!e)return 1/0;let d=t[0],f=t[1],b=t[3],m=t[4],h=t[5],u=t[7],g=t[8],p=t[9],y=t[11],v=t[12],w=t[13],x=t[15],E=e.width*.5,A=e.height*.5,T=0,R=c-n>l*2?2:1;for(let I=0;I<R;I+=1){let N=I===0?n:c,C=N+l,_=g*N+v,P=p*N+w,O=y*N+x,F=g*C+v,G=p*C+w,W=y*C+x;for(let X=0;X<4;X+=1){let J=X&1?i:r,se=X&2?o:a,ee=b*J+u*se,$=ee+O,V=ee+W;if(!($>1e-9)||!(V>1e-9))return 1/0;let oe=d*J+m*se,Se=f*J+h*se,Xe=((oe+F)/V-(oe+_)/$)*E,Fe=((Se+G)/V-(Se+P)/$)*A,B=Math.hypot(Xe,Fe);B>T&&(T=B)}}if(s?.[3]){let I=1/s[3],N=Math.min(i,Math.max(r,s[0]*I)),C=Math.min(o,Math.max(a,s[1]*I)),_=Math.min(c,Math.max(n,s[2]*I)),P=_+l,O=b*N+u*C,F=O+y*_+x,G=O+y*P+x;if(!(F>1e-9)||!(G>1e-9))return 1/0;let W=d*N+m*C,X=f*N+h*C,J=((W+g*P+v)/G-(W+g*_+v)/F)*E,se=((X+p*P+w)/G-(X+p*_+w)/F)*A,ee=Math.hypot(J,se);ee>T&&(T=ee)}return T}function Yh(t,e,s,r){if(r<Wr)return null;let a=new Float32Array(t.buffer,t.byteOffset,t.byteLength/4),n=1/0,i=1/0,o=-1/0,c=-1/0;for(let A=0;A<r;A+=1){let T=(s+A)*7,R=a[T],I=a[T+1],N=a[T+2],C=a[T+3];R<n&&(n=R),N<n&&(n=N),R>o&&(o=R),N>o&&(o=N),I<i&&(i=I),C<i&&(i=C),I>c&&(c=I),C>c&&(c=C)}let l=o-n,d=c-i;if(!(l>1e-6)||!(d>1e-6))return null;let f=Re/l,b=Re/d,m=new Uint32Array(fe),h=new Uint8Array(r);for(let A=0;A<r;A+=1){let T=(s+A)*7,R=.5*(a[T]+a[T+2]),I=.5*(a[T+1]+a[T+3]),N=Math.min(Re-1,Math.max(0,(R-n)*f|0)),_=Math.min(Re-1,Math.max(0,(I-i)*b|0))*Re+N;h[A]=_,m[_]+=1}let u=new Uint32Array(fe),g=s;for(let A=0;A<fe;A+=1)u[A]=g,g+=m[A];let p=new Uint32Array(u),y=new Float32Array(fe).fill(1/0),v=new Float32Array(fe).fill(1/0),w=new Float32Array(fe).fill(-1/0),x=new Float32Array(fe).fill(-1/0);for(let A=0;A<r;A+=1){let T=h[A],R=(s+A)*7,I=p[T]*7;p[T]+=1;for(let O=0;O<7;O+=1)e[I+O]=t[R+O];let N=a[R],C=a[R+1],_=a[R+2],P=a[R+3];N<y[T]&&(y[T]=N),_<y[T]&&(y[T]=_),N>w[T]&&(w[T]=N),_>w[T]&&(w[T]=_),C<v[T]&&(v[T]=C),P<v[T]&&(v[T]=P),C>x[T]&&(x[T]=C),P>x[T]&&(x[T]=P)}let E=[];for(let A=0;A<fe;A+=1)m[A]&&E.push({first:u[A],count:m[A],x0:y[A]*.001-Vn,y0:-x[A]*.001-Vn,x1:w[A]*.001+Vn,y1:-v[A]*.001+Vn});return E}function _M(t,e){if(e<IM)return{data:t,tiles:null};let s=rn/4,r=new Uint32Array(t.buffer||t,t.byteOffset||0,e*s),a=new Float32Array(t.buffer||t,t.byteOffset||0,e*s),n=1/0,i=1/0,o=-1/0,c=-1/0;for(let N=0;N<e;N+=1){let C=N*s,_=a[C],P=a[C+1];_<n&&(n=_),_>o&&(o=_),P<i&&(i=P),P>c&&(c=P)}let l=o-n,d=c-i;if(!(l>1e-6)||!(d>1e-6))return{data:t,tiles:null};let f=Re/l,b=Re/d,m=new Uint32Array(fe),h=new Uint8Array(e);for(let N=0;N<e;N+=1){let C=N*s,_=Math.min(Re-1,Math.max(0,(a[C]-n)*f|0)),O=Math.min(Re-1,Math.max(0,(a[C+1]-i)*b|0))*Re+_;h[N]=O,m[O]+=1}let u=new Uint32Array(fe),g=0;for(let N=0;N<fe;N+=1)u[N]=g,g+=m[N];let p=new Uint32Array(u),y=new ArrayBuffer(e*rn),v=new Uint32Array(y),w=new Float32Array(fe).fill(1/0),x=new Float32Array(fe).fill(1/0),E=new Float32Array(fe).fill(1/0),A=new Float32Array(fe).fill(-1/0),T=new Float32Array(fe).fill(-1/0),R=new Float32Array(fe).fill(-1/0);for(let N=0;N<e;N+=1){let C=h[N],_=N*s,P=p[C]*s;p[C]+=1;for(let $=0;$<s;$+=1)v[P+$]=r[_+$];let O=a[_],F=a[_+1],G=a[_+2],W=(a[_+4]+G)*1.02+1e-5,X=a[_+6],J=a[_+7],se=X<J?X:J,ee=X>J?X:J;O-W<w[C]&&(w[C]=O-W),O+W>A[C]&&(A[C]=O+W),F-W<x[C]&&(x[C]=F-W),F+W>T[C]&&(T[C]=F+W),se<E[C]&&(E[C]=se),ee>R[C]&&(R[C]=ee)}let I=[];for(let N=0;N<fe;N+=1)m[N]&&I.push({first:u[N],count:m[N],x0:w[N],y0:x[N],z0:E[N],x1:A[N],y1:T[N],z1:R[N]});return{data:y,tiles:I}}function RM(t,e,s,r){if(r<tp||r%3!==0)return null;let a=r/3,n=1/0,i=1/0,o=-1/0,c=-1/0,l=s*2,d=l+r*2;for(let I=l;I<d;I+=2){let N=t[I],C=t[I+1];N<n&&(n=N),N>o&&(o=N),C<i&&(i=C),C>c&&(c=C)}let f=o-n,b=c-i;if(!(f>1e-6)||!(b>1e-6))return null;let m=Re/f,h=Re/b,u=new Uint32Array(fe),g=new Uint8Array(a),p=1/3;for(let I=0;I<a;I+=1){let N=l+I*6,C=(t[N]+t[N+2]+t[N+4])*p,_=(t[N+1]+t[N+3]+t[N+5])*p,P=Math.min(Re-1,Math.max(0,(C-n)*m|0)),F=Math.min(Re-1,Math.max(0,(_-i)*h|0))*Re+P;g[I]=F,u[F]+=1}let y=new Uint32Array(fe),v=s;for(let I=0;I<fe;I+=1)y[I]=v,v+=u[I]*3;let w=new Uint32Array(y),x=new Float32Array(fe).fill(1/0),E=new Float32Array(fe).fill(1/0),A=new Float32Array(fe).fill(-1/0),T=new Float32Array(fe).fill(-1/0);for(let I=0;I<a;I+=1){let N=g[I],C=l+I*6,_=w[N]*2;w[N]+=3;let P=t[C],O=t[C+1],F=t[C+2],G=t[C+3],W=t[C+4],X=t[C+5];e[_]=P,e[_+1]=O,e[_+2]=F,e[_+3]=G,e[_+4]=W,e[_+5]=X;let J=P<F?P:F;W<J&&(J=W);let se=P>F?P:F;W>se&&(se=W);let ee=O<G?O:G;X<ee&&(ee=X);let $=O>G?O:G;X>$&&($=X),J<x[N]&&(x[N]=J),se>A[N]&&(A[N]=se),ee<E[N]&&(E[N]=ee),$>T[N]&&(T[N]=$)}let R=[];for(let I=0;I<fe;I+=1)u[I]&&R.push({firstVertex:y[I],vertexCount:u[I]*3,x0:x[I]*.001-Hn,y0:-T[I]*.001-Hn,x1:A[I]*.001+Hn,y1:-E[I]*.001+Hn});return R}function Jh(t,e,s,r,a=null){if(r<Xr)return null;let n=new Float32Array(t.buffer,t.byteOffset,t.byteLength/4),i=new Float32Array(r),o=new Float32Array(r),c=new Float32Array(r),l=new Float32Array(r),d=1/0,f=1/0,b=-1/0,m=-1/0;for(let C=0;C<r;C+=1){let _=(s+C)*20,P=n[_+4],O=n[_+5],F=n[_+6],G=n[_+7],W=n[_+8],X=n[_+9],J=n[_+10],se=n[_+11],ee=n[_+12],$=n[_+13],V=P*J+O*se+W,oe=F*J+G*se+X,Se=P*ee+O*se+W,Xe=F*ee+G*se+X,Fe=P*J+O*$+W,B=F*J+G*$+X,j=P*ee+O*$+W,K=F*ee+G*$+X,te=V<Se?V:Se;Fe<te&&(te=Fe),j<te&&(te=j);let le=V>Se?V:Se;Fe>le&&(le=Fe),j>le&&(le=j);let pe=oe<Xe?oe:Xe;B<pe&&(pe=B),K<pe&&(pe=K);let Ie=oe>Xe?oe:Xe;B>Ie&&(Ie=B),K>Ie&&(Ie=K),i[C]=te,o[C]=pe,c[C]=le,l[C]=Ie,te<d&&(d=te),le>b&&(b=le),pe<f&&(f=pe),Ie>m&&(m=Ie)}let h=b-d,u=m-f;if(!(h>1e-6)||!(u>1e-6))return null;let g=Re/h,p=Re/u,y=new Uint32Array(fe),v=new Uint8Array(r);for(let C=0;C<r;C+=1){let _=.5*(i[C]+c[C]),P=.5*(o[C]+l[C]),O=Math.min(Re-1,Math.max(0,(_-d)*g|0)),G=Math.min(Re-1,Math.max(0,(P-f)*p|0))*Re+O;v[C]=G,y[G]+=1}let w=new Uint32Array(fe),x=s;for(let C=0;C<fe;C+=1)w[C]=x,x+=y[C];let E=new Uint32Array(w),A=new Float32Array(fe).fill(1/0),T=new Float32Array(fe).fill(1/0),R=new Float32Array(fe).fill(-1/0),I=new Float32Array(fe).fill(-1/0);for(let C=0;C<r;C+=1){let _=v[C],P=E[_];E[_]+=1,a&&(a[C]=P-s);let O=(s+C)*20,F=P*20;for(let G=0;G<20;G+=1)e[F+G]=t[O+G];i[C]<A[_]&&(A[_]=i[C]),c[C]>R[_]&&(R[_]=c[C]),o[C]<T[_]&&(T[_]=o[C]),l[C]>I[_]&&(I[_]=l[C])}let N=[];for(let C=0;C<fe;C+=1)y[C]&&N.push({first:w[C],count:y[C],x0:A[C]*.001-qn,y0:-I[C]*.001-qn,x1:R[C]*.001+qn,y1:-T[C]*.001+qn});return N}var Qh=new WeakMap,Zh=new WeakMap;function xc(t){let e=Qh.get(t);return e||(e={layout:t.createBindGroupLayout({label:"analytic",entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:4,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:5,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"unfilterable-float"}},{binding:6,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:7,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:8,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:9,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:10,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:11,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"uint"}}]}),module:t.createShaderModule({label:"analytic",code:zu}),barrelLayout:null,barrelPipelineLayout:null,barrelModule:null,wallModule:null},Qh.set(t,e)),e}function sp(t){let e=xc(t);if(!e.barrelLayout){let s=GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT;e.barrelLayout=t.createBindGroupLayout({label:"analytic-barrels",entries:[{binding:0,visibility:s,buffer:{type:"uniform"}},{binding:1,visibility:s,buffer:{type:"uniform"}},{binding:2,visibility:s,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:4,visibility:s,buffer:{type:"read-only-storage"}},{binding:5,visibility:s,buffer:{type:"read-only-storage"}},{binding:6,visibility:s,buffer:{type:"read-only-storage"}},{binding:7,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}}]}),e.barrelPipelineLayout=t.createPipelineLayout({bindGroupLayouts:[e.barrelLayout]}),e.barrelModule=t.createShaderModule({label:"analytic-barrels",code:Ku}),e.wallModule=t.createShaderModule({label:"analytic-walls",code:Vu})}return e}function Xn(t,e,s=t.sampleCount||1){let{barrelPipelineLayout:r,barrelModule:a,wallModule:n}=sp(t.device),i=t.depthFormat,o=(l,d)=>e({label:`analytic-barrel${d?"-pick":""}`,layout:r,vertex:{module:a,entryPoint:"vs_barrel",constants:{PICK_PASS:d?1:0}},fragment:{module:a,entryPoint:d?"fs_barrel_pick":"fs_barrel",targets:[{format:l}]},primitive:{topology:"triangle-list",cullMode:"back"},depthStencil:{format:i,depthWriteEnabled:!0,depthCompare:"greater"},multisample:{count:d?1:s}}),c=l=>e({label:`analytic-wall${l?"-blend":""}`,layout:r,vertex:{module:n,entryPoint:"vs_wall"},fragment:{module:n,entryPoint:"fs_wall",targets:[{format:t.format,...l?{blend:Yn}:{}}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:i,depthWriteEnabled:!0,depthCompare:"greater"},multisample:{count:s}});return{barrelColor:o(t.format,!1),barrelLod:e({label:"analytic-barrel-lod",layout:r,vertex:{module:a,entryPoint:"vs_barrel_lod"},fragment:{module:a,entryPoint:"fs_barrel_lod",targets:[{format:t.format}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:i,depthWriteEnabled:!0,depthCompare:"greater"},multisample:{count:s}}),barrelPick:o("rg32uint",!0),ghost:e({label:"analytic-ghost-barrel",layout:r,vertex:{module:a,entryPoint:"vs_ghost"},fragment:{module:a,entryPoint:"fs_ghost",targets:[{format:t.format,blend:Yn}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:i,depthWriteEnabled:!1,depthCompare:"greater"},multisample:{count:s}}),wallOpaque:c(!1),wallBlend:c(!0)}}function yc(t,e=t.sampleCount||1){let s=xc(t.device);return{device:t.device,depthFormat:t.depthFormat,stencil:t.stencil,samples:e,layout:s.layout,module:s.module}}function Mc(t,e=t.sampleCount||1){return`${t.format}|${e}|${t.depthFormat}|${t.stencil?1:0}`}function kc(t){let e=Zh.get(t);return e||(e=new Map,Zh.set(t,e)),e}function vc(t,e=t.sampleCount||1){return kc(t.device).get(Mc(t,e))?.ready||null}function ep(t,e,s=t.sampleCount||1){let r=kc(t.device),a=Mc(t,s);return r.get(a)?.ready||r.set(a,{ready:e,promise:Promise.resolve(e)}),e}function $n(t,e,s,r){let a=t.device.createPipelineLayout({bindGroupLayouts:[t.layout]}),n=(o,c,l,d,f=[],b=!1,m="none")=>{let h=sn[d],u={format:t.depthFormat,depthWriteEnabled:h.depth,depthCompare:h.depth||h.depthTest?"greater":"always"};return t.stencil&&Object.assign(u,{stencilFront:h.face,stencilBack:h.face,stencilReadMask:h.read,stencilWriteMask:h.write}),r({label:`analytic-${o}${s?"-pick":""}`,layout:a,vertex:{module:t.module,entryPoint:c,buffers:f},fragment:{module:t.module,entryPoint:s?`${l}_pick`:l,...s?{}:{constants:{SAMPLES:t.samples}},targets:[{format:e,writeMask:h.color?GPUColorWrite.ALL:0,...b&&!s?{blend:Yn}:{}}]},primitive:{topology:"triangle-list",cullMode:m},depthStencil:u,multisample:{count:s?1:t.samples}})},i=[{arrayStride:8,attributes:[{shaderLocation:0,offset:0,format:"float32x2"}]}];return{shapeMask:n("shape-mask","vs_shape","fs_shape_mask","shapeMask"),shapeAdd:n("shape","vs_shape","fs_shape","shapeAdd"),fan:n("fan","vs_fan","fs_plain_mask","fan",i),coverSubtract:n("cover-subtract","vs_cover","fs_plain_mask","coverSubtract"),coverMark:n("cover-mark","vs_cover","fs_plain_mask","coverMark"),coverAdd:n("cover","vs_cover","fs_cover","coverAdd"),coverClear:n("cover-clear","vs_cover","fs_plain_mask","coverClear"),clear:n("clear","vs_clear","fs_plain_mask","clear"),regionWall:n("region-wall","vs_region_wall","fs_region_wall","solid"),skirt:n("skirt","vs_skirt","fs_skirt","solid"),...s?{}:{shapeLay:n("shape-lay","vs_shape","fs_shape_mask","shapeLay"),coverLay:n("cover-lay","vs_cover","fs_cover_mask","coverLay"),shapeBlend:n("shape-blend","vs_shape","fs_shape","shapeBlend",[],!0),coverBlend:n("cover-blend","vs_cover","fs_cover","coverBlend",[],!0),tintCovered:n("tint-covered","vs_clear","fs_tint_covered","tintCovered",[],!0),tintPlain:n("tint-plain","vs_clear","fs_tint_plain","tintPlain",[],!0),footShape:n("foot-shape","vs_shape","fs_shape_mask","footShape"),footCover:n("foot-cover","vs_cover","fs_cover_mask","footCover"),tintHigh:n("tint-high","vs_clear","fs_tint_covered","tintHigh",[],!0),tintHighCopper:n("tint-high-copper","vs_clear","fs_tint_covered","tintHighCopper",[],!0),tintLow:n("tint-low","vs_clear","fs_tint_plain","tintLow",[],!0),regionStep:n("region-step","vs_region_step","fs_region_step","coat"),step:n("step","vs_step","fs_step","coat"),clearLay:n("clear-lay","vs_clear","fs_plain_mask","clearLay"),clearFoot:n("clear-foot","vs_clear","fs_plain_mask","clearFoot"),shapeOnFoot:n("shape-on-foot","vs_shape","fs_shape","shapeOnFoot",[],!0),shapeOffFoot:n("shape-off-foot","vs_shape","fs_shape","shapeOffFoot",[],!0),coverOnFoot:n("cover-on-foot","vs_cover","fs_cover","coverOnFoot",[],!0),coverOffFoot:n("cover-off-foot","vs_cover","fs_cover","coverOffFoot",[],!0)}}}var ls=class t{constructor(e){this.renderer=e,this.device=e.device,this.stencil=e.stencil,this.samples=e.sampleCount||1,this.slices=[],this.skin=null,this.eye=null,this.viewMatrix=null,this.extent=null,this.overlay={mode:0,range:[0,1]};let s=xc(this.device);this.layout=s.layout,this.module=s.module,this.boardClip=null,this.emptyClip=this.device.createTexture({label:"analytic-clip-none",size:[1,1],format:"r8uint",usage:GPUTextureUsage.TEXTURE_BINDING}),this.palette=this.device.createBuffer({label:"analytic-palette",size:8208,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.style=nc(xs),this.writePalette();let r=vc(e);this.pipelines=r||ep(e,{color:this.makePipelines(e.format,!1),pick:this.makePipelines("rg32uint",!0),aux:Xn(e,a=>this.device.createRenderPipeline(a))}),this.emptyValues=this.buffer(new Float32Array([3e38]),GPUBufferUsage.STORAGE,"analytic-values-empty"),this.valuesBuffer=this.emptyValues,this.emptyField=this.fieldTexture(1,1,new Float32Array([3e38])),this.uniformScratch=new ArrayBuffer(256),this.uniformF32=new Float32Array(this.uniformScratch),this.uniformU32=new Uint32Array(this.uniformScratch),this.layerOffsetsScratch=new Float32Array(256),this.lastLayerOffsets=new Float32Array(256),this.layerOffsetsUploaded=!1,this._lastViewMatrix=null,this._lastViewLayerOffsets=null,this._lastViewContext=null,this._frameCopperLooks=null,this._frameBoardLooks=null,this._wallPixelsMatrix=null,this._wallPixelsCache=new Map,this._frustumPlanes=null,this._liftMin=0,this._liftMax=0,this._lodRadiusPx=0,this.faintBySamples=new Map,this.netsBuffer=this.buffer(new Uint32Array(1),GPUBufferUsage.STORAGE,"analytic-nets"),this.fieldCache=new wc(EM),this.makeBarrelPipelines(),this.drawnLayers=new Uint32Array(256),this.drawnLayersBuffer=null,this.arrowLayout=null,this.arrowPipeline=null,this.arrows=null}globals(){return this.renderer.analyticGlobalBuffer||this.renderer.globalBuffer}ensureArrowPipeline(){if(this.arrowPipeline)return;this.arrowLayout=this.device.createBindGroupLayout({label:"analytic-arrows",entries:[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}]}),this.drawnLayersBuffer=this.buffer(this.drawnLayers,GPUBufferUsage.STORAGE,"analytic-drawn-layers");let e=this.device.createShaderModule({label:"analytic-arrows",code:Hu});this.arrowPipeline=this.device.createRenderPipeline({label:"analytic-arrow",layout:this.device.createPipelineLayout({bindGroupLayouts:[this.arrowLayout]}),vertex:{module:e,entryPoint:"vs_arrow"},fragment:{module:e,entryPoint:"fs_arrow",targets:[{format:this.renderer.format,blend:Yn}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:this.renderer.depthFormat,depthWriteEnabled:!1,depthCompare:"greater-equal"},multisample:{count:this.samples}})}writePalette(){let e=new Float32Array(8208/4);e.set(Ds(this.style.fieldColormap,ct),0),e.set(Ds(this.style.arrowColormap,ct),ct*4),e.set(this.style.arrowOutline,2*ct*4),this.device.queue.writeBuffer(this.palette,0,e),this.renderer.invalidate?.()}setStyle(e){return this.style=nc(e,this.style),this.writePalette(),this.style}setArrows(e){this.arrows?.buffer.destroy(),this.arrows=e?.count?{buffer:this.buffer(new Uint8Array(e.data),GPUBufferUsage.STORAGE,"analytic-arrows"),count:e.count}:null,this.arrows&&(this.ensureArrowPipeline(),this.arrows.bindGroup=this.device.createBindGroup({layout:this.arrowLayout,entries:[{binding:0,resource:{buffer:this.globals()}},{binding:1,resource:{buffer:this.arrows.buffer}},{binding:2,resource:{buffer:this.layerOffsets}},{binding:3,resource:{buffer:this.palette}},{binding:4,resource:{buffer:this.drawnLayersBuffer}}]})),this.renderer.invalidate?.()}encodeArrows(e){return this.arrows?(this.device.queue.writeBuffer(this.drawnLayersBuffer,0,this.drawnLayers),e.setPipeline(this.arrowPipeline),e.setBindGroup(0,this.arrows.bindGroup),e.draw(9,2*this.arrows.count),1):0}makeBarrelPipelines(){this.barrelLayout=sp(this.device).barrelLayout;let e=this.pipelines.aux||Xn(this.renderer,s=>this.device.createRenderPipeline(s),this.samples);this.pipelines.aux=e,this.barrelPipelines={color:e.barrelColor,lod:e.barrelLod,pick:e.barrelPick},this.ghostPipeline=e.ghost,this.barrelView=this.device.createBuffer({label:"analytic-barrel-view",size:Ao,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.layerOffsets=this.device.createBuffer({label:"analytic-layer-offsets",size:256*4,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.viewScratch=new ArrayBuffer(Ao),this.viewF32=new Float32Array(this.viewScratch),this.viewU32=new Uint32Array(this.viewScratch),this.barrels=null,this.wallPipelines={opaque:e.wallOpaque,blend:e.wallBlend},this.walls=null}activeSet(e=this.renderer?.activeSampleCount||this.samples){if(!this.renderer||e===this.samples)return this.pipelines;let s=vc(this.renderer,e);return s||ep(this.renderer,{color:this.makePipelines(this.renderer.format,!1,e),pick:this.pipelines.pick,aux:Xn(this.renderer,r=>this.device.createRenderPipeline(r),e)},e)}setWalls({data:e,count:s}){this.walls?.buffer.destroy(),this.walls=s?{buffer:this.buffer(new Uint8Array(e),GPUBufferUsage.STORAGE,"analytic-walls"),count:s,bindGroup:null}:null,this.walls&&(this.walls.bindGroup=this.wallBindGroup()),this.renderer.invalidate?.()}wallBindGroup(){return this.device.createBindGroup({layout:this.barrelLayout,entries:[{binding:0,resource:{buffer:this.globals()}},{binding:1,resource:{buffer:this.barrelView}},{binding:2,resource:{buffer:this.walls.buffer}},{binding:3,resource:{buffer:this.valuesBuffer}},{binding:4,resource:{buffer:this.layerOffsets}},{binding:5,resource:{buffer:this.netsBuffer}},{binding:6,resource:{buffer:this.renderer.netMaskBuffer}},{binding:7,resource:{buffer:this.palette}}]})}encodeWalls(e,s){if(!this.walls)return 0;let r=this.activeSet().aux;return e.setPipeline(s?r.wallBlend:r.wallOpaque),e.setBindGroup(0,this.walls.bindGroup),e.draw(6,this.walls.count),1}writeView(e,s,r={}){if(e&&e===this._lastViewMatrix&&s===this._lastViewLayerOffsets&&r===this._lastViewContext)return;this._lastViewMatrix=e,this._lastViewLayerOffsets=s,this._lastViewContext=r;let a=this.layerOffsetsScratch||(this.layerOffsetsScratch=new Float32Array(256));if(a.fill(0),s){let E=Math.min(256,s.length||0);for(let A=0;A<E;A+=1)a[A]=s[A]||0}let n=!this.layerOffsetsUploaded;if(!n){for(let E=0;E<256;E+=1)if(a[E]!==this.lastLayerOffsets[E]){n=!0;break}}n&&(this.lastLayerOffsets.set(a),this.layerOffsetsUploaded=!0,this.device.queue.writeBuffer(this.layerOffsets,0,a));let i=this.viewF32||(this.viewF32=new Float32Array(this.viewScratch)),o=this.viewU32||(this.viewU32=new Uint32Array(this.viewScratch));i.fill(0),this.eye=BM(e),this.viewMatrix=e,this._frustumPlanes=Ja(e),this._wallPixelsMatrix=null,this._wallPixelsCache?.clear();let c=0,l=0;if(s){let E=Math.min(256,s.length||0);for(let A=0;A<E;A+=1){let T=s[A]||0;T<c&&(c=T),T>l&&(l=T)}}this._liftMin=c,this._liftMax=l,i.set(this.eye,0);let d=this.renderer.barrelColor||[.55,.35,.16,1];i.set(d,4);let f=this._frameBoardLooks||this.boardLooks(),b=this.laminateColor()||f.substrate?.color||[.3,.32,.25,1],m=(r.boardOpacity??1)*(.15+.85*(r.assemblyOpacity??1));i[8]=b[0],i[9]=b[1],i[10]=b[2],i[11]=m;let h=this.overlay.mode===1||this.overlay.mode===2&&this.valuesBuffer!==this.emptyValues;o[12]=h?1:0,o[13]=r.isolateNet||r.xray?1:0,o[14]=this.boardShown(r)?1:0,o[15]=this.boardShown(r)&&(r.boardOpacity??1)>=.999&&this.renderer.innerCopperMode!=="all"?1:0,i[16]=this.overlay.range[0],i[17]=this.overlay.range[1];let u=!1;if(s){let E=s.length||0;for(let A=0;A<E;A+=1)if(Math.abs(s[A])>1e-12){u=!0;break}}this.separated=u,o[18]=this.separated?1:0;let g=this.edgePlated?d:b;i[20]=g[0],i[21]=g[1],i[22]=g[2],i[23]=m;let p=f.soldermask?.color||[.06,.16,.11];i[24]=p[0],i[25]=p[1],i[26]=p[2],i[27]=1;let y=this.renderer.canvas,v=y?.height?y.height*.5:0,w=y?.clientHeight>0?Math.max(1,y.height/y.clientHeight):1,x=v>0&&!r.flat?(r.interactive?TM:AM)*w:0;this._lodRadiusPx=x,i[28]=v,i[29]=x,i[30]=0,i[31]=0,this.device.queue.writeBuffer(this.barrelView,0,this.viewScratch)}setBarrels({data:e,count:s,skipped:r=0}){if(this.barrels?.buffer.destroy(),!s){this.barrels=null,this.renderer.invalidate?.();return}let a=_M(e,s);this.barrels={buffer:this.buffer(new Uint8Array(a.data),GPUBufferUsage.STORAGE,"analytic-barrels"),count:s,skipped:r,tiles:a.tiles,bindGroup:null},this.barrels.bindGroup=this.barrelBindGroup(),this.renderer.invalidate?.()}hasBarrels(){return!!this.barrels}barrelBindGroup(){return this.device.createBindGroup({layout:this.barrelLayout,entries:[{binding:0,resource:{buffer:this.globals()}},{binding:1,resource:{buffer:this.barrelView}},{binding:2,resource:{buffer:this.barrels.buffer}},{binding:3,resource:{buffer:this.valuesBuffer}},{binding:4,resource:{buffer:this.layerOffsets}},{binding:5,resource:{buffer:this.netsBuffer}},{binding:6,resource:{buffer:this.renderer.netMaskBuffer}},{binding:7,resource:{buffer:this.palette}}]})}drawBarrelTiles(e,s,r=!1){let a=this.barrels.tiles,n=r?null:this._frustumPlanes;if(!a||!n){e.draw(s,this.barrels.count);return}let i=this._liftMin||0,o=this._liftMax||0,c=-1,l=0;for(let d=0;d<a.length;d+=1){let f=a[d];Wn(n,f.x0,f.y0,f.z0+i,f.x1,f.y1,f.z1+o)||(c>=0&&c+l===f.first?l+=f.count:(l>0&&e.draw(s,l,0,c),c=f.first,l=f.count))}l>0&&e.draw(s,l,0,c)}encodeBarrels(e,s,r,a=!1){if(!this.barrels)return 0;r&&this.writeView(r,s,this.context);let n=this.activeSet().aux;return e.setBindGroup(0,this.barrels.bindGroup),!a&&this._lodRadiusPx>0&&n.barrelLod&&(e.setPipeline(n.barrelLod),this.drawBarrelTiles(e,To,!1)),e.setPipeline(a?n.barrelPick:n.barrelColor),this.drawBarrelTiles(e,36,a),1}encodeGhostBarrels(e){return!this.barrels||!this.separated?0:(e.setPipeline(this.activeSet().aux.ghost),e.setBindGroup(0,this.barrels.bindGroup),this.drawBarrelTiles(e,To,!1),1)}buffer(e,s,r){let a=Math.max(16,Math.ceil(e.byteLength/4)*4),n=this.device.createBuffer({label:r,size:a,usage:s|GPUBufferUsage.COPY_DST});return e.byteLength&&this.device.queue.writeBuffer(n,0,e),n}fieldTexture(e,s,r){let a=this.device.createTexture({label:"analytic-field",size:[e,s],format:"r32float",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});return this.device.queue.writeTexture({texture:a},r,{bytesPerRow:e*4},[e,s]),a}makePipelines(e,s,r=this.samples){return $n(yc(this.renderer,r),e,s,a=>this.device.createRenderPipeline(a))}static hasCachedPipelines(e,s=e.sampleCount||1){return!!vc(e,s)}static prewarm(e,s=e.sampleCount||1){let r=Mc(e,s),a=kc(e.device),n=a.get(r);if(n)return n.promise;let i=yc(e,s),o=d=>e.device.createRenderPipelineAsync(d),c=async d=>Object.fromEntries(await Promise.all(Object.entries(d).map(async([f,b])=>[f,await b]))),l={ready:null,promise:null};return l.promise=Promise.all([c($n(i,e.format,!1,o)),s===(e.sampleCount||1)?c($n(i,"rg32uint",!0,o)):Promise.resolve(null),c(Xn(e,o,s))]).then(([d,f,b])=>(l.ready={color:d,pick:f,aux:b},l.ready)).catch(()=>(a.delete(r),null)),a.set(r,l),s>1&&t.prewarm(e,1),l.promise}setSlices(e){this.releaseSlices();let s=new Map;this.slices=e.map(c=>this.uploadSlice(c,s));let r=new Map;for(let c of this.slices)if((c.role===void 0||c.role==="copper")&&c.zTop!==void 0&&c.zBottom!==void 0){let l=r.get(c.layerId)||0;l|=c.faceDown?2:1,r.set(c.layerId,l)}for(let c of this.slices)(c.role===void 0||c.role==="copper")&&r.get(c.layerId)===3&&(c.pairedSlab=!0);this.makePlainSlabs(s),this.makeTwins();let a=e.map(c=>c.z),n=e.flatMap(c=>[c.bounds[0],c.bounds[2]]),i=e.flatMap(c=>[c.bounds[1],c.bounds[3]]);this.extent=e.length?[[Math.min(...n)/1e3,-Math.max(...i)/1e3,Math.min(...a)],[Math.max(...n)/1e3,-Math.min(...i)/1e3,Math.max(...a)]]:null;let o=e.filter(c=>c.skin);this.skin=o.length===2?{top:Math.max(...o.map(c=>c.z)),bottom:Math.min(...o.map(c=>c.z))}:null,this.renderer.invalidate?.()}makeTwins(){this.twinBuffers?.forEach(s=>s.destroy()),this.twinBuffers=[];let e=(s,r)=>{let a={...s,...r,uniform:this.device.createBuffer({label:`analytic-twin-${s.key}`,size:256,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),field:null};return a.bindGroup=this.bindGroup(a),a};this.twins=new Map;for(let s of this.slices){if(s.zLow===void 0||s.role!=="mask"&&s.role!=="silk")continue;let r={low:e(s,{z:s.zLow})},a=s.role==="mask"&&this.slices.find(n=>n.role==="copper"&&n.mark&&n.faceDown===s.faceDown);if(a){let n=this.uploadOpenings(a,s,s.step),i=s.faceDown?a.zTop:a.zBottom;r.foot=e(a,{role:"footprint",z:s.z,dilate:wM,mark:!1,walls:!1,zTop:Math.max(s.z,i),zBottom:Math.min(s.z,i),...n})}this.twins.set(s,r)}}uploadOpenings(e,s,r=null){let a=r||zh(e.lowered,s.lowered),n=this.uploadEdges(a,`${e.key}-step`),i=this.buffer(a.shapes,GPUBufferUsage.STORAGE,`analytic-step-shapes-${e.key}`);return this.twinBuffers.push(i,n.edges,n.cuts),{...n,shapes:i,subtractShapeTiles:null,addShapeTiles:null}}uploadSlice(e,s=new Map){let{lowered:r}=e,a=GPUBufferUsage.STORAGE;if(!s.has(r)){let i=[],o=r.fanVertices,c=!1;for(let p=0;p<r.batches.length;p+=5){let[y,v,w,x,E]=r.batches.subarray(p,p+5),A=null;o.length&&w>=tp&&w%3===0&&(c||(o=new Float32Array(r.fanVertices),c=!0),A=RM(r.fanVertices,o,v,w)),i.push({subtract:y===1,firstVertex:v,vertexCount:w,firstCover:x,coverCount:E,tiles:A})}let l=r.shapes.length/20,d=r.subtractShapes||0,f=l-d,b=r.shapes,m=null,h=null,u=null,g=null;(d>=Xr||f>=Xr)&&(b=new Uint32Array(r.shapes),d>=Xr&&(u=new Uint32Array(d),m=Jh(r.shapes,b,0,d,u),m||(u=null)),f>=Xr&&(g=new Uint32Array(f),h=Jh(r.shapes,b,d,f,g),h||(g=null))),s.set(r,{shapes:this.buffer(b,a,`analytic-shapes-${e.key}`),subtractShapeTiles:m,addShapeTiles:h,covers:this.buffer(r.covers,a,`analytic-covers-${e.key}`),fans:o.length?this.buffer(o,GPUBufferUsage.VERTEX,`analytic-fans-${e.key}`):null,batches:i,...this.uploadEdges(r,e.key,{subMap:u,addMap:g,addCount:f})})}let n={...e,...s.get(r),uniform:this.device.createBuffer({label:`analytic-slice-${e.key}`,size:256,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),shapeCount:r.shapes.length/20,subtractShapes:r.subtractShapes,field:null};return n.bindGroup=this.bindGroup(n),n}uploadEdges(e,s,{subMap:r=null,addMap:a=null,addCount:n=0}={}){let{edgeWords:i,cutWords:o,regionEdges:c,skirtEdges:l}=gc(e),d=i,f=null,b=null;if((c>=Wr||l>=Wr||!!(a&&l>0))&&(d=new Uint32Array(i),c>=Wr&&(f=Yh(i,d,0,c)),l>=Wr&&(b=Yh(i,d,c,l)),a&&l>0))for(let u=c;u<c+l;u+=1){let g=d[u*7+4];if(g&1073741824){let p=g&-1073741825;p<a.length&&(d[u*7+4]=(1073741824|a[p])>>>0)}}let h=o;if((r||a)&&o.length>0){let u=e.shapeCuts?e.shapeCuts.length:n>0&&o.length>=n*2&&o[0]>=n*2?n*2:0;if(a&&u===n*2||r&&o.length>u){if(h=new Uint32Array(o),a&&u===n*2)for(let g=0;g<n;g+=1){let p=a[g];h[p*2]=o[g*2],h[p*2+1]=o[g*2+1]}if(r)for(let g=u;g<h.length;g+=1){let p=o[g];p<r.length&&(h[g]=r[p])}}}return{edges:this.buffer(d,GPUBufferUsage.STORAGE,`analytic-edges-${s}`),regionEdges:c,skirtEdges:l,regionTiles:f,skirtTiles:b,cuts:this.buffer(h,GPUBufferUsage.STORAGE,`analytic-cuts-${s}`)}}bindGroup(e){return this.device.createBindGroup({layout:this.layout,entries:[{binding:0,resource:{buffer:this.globals()}},{binding:1,resource:{buffer:e.uniform}},{binding:2,resource:{buffer:e.shapes}},{binding:3,resource:{buffer:e.covers}},{binding:4,resource:{buffer:this.valuesBuffer}},{binding:5,resource:(e.field?.texture||this.emptyField).createView()},{binding:6,resource:{buffer:this.netsBuffer}},{binding:7,resource:{buffer:this.renderer.netMaskBuffer}},{binding:8,resource:{buffer:e.edges}},{binding:9,resource:{buffer:e.cuts}},{binding:10,resource:{buffer:this.palette}},{binding:11,resource:(this.boardClip?.texture||this.emptyClip).createView()}]})}setBoardClipMask(e){if(!e)return this.setBoardClip(null),null;let{data:s,width:r,height:a}=NM(e),n=[e.originMm[0]-e.pitchMm,e.originMm[1]-e.pitchMm],i=Math.ceil(r/256)*256,o=i===r?s:new Uint8Array(i*a);if(o!==s)for(let l=0;l<a;l+=1)o.set(s.subarray(l*r,(l+1)*r),l*i);let c=this.device.createTexture({label:"analytic-clip",size:[r,a],format:"r8uint",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});return this.device.queue.writeTexture({texture:c},o,{bytesPerRow:i},[r,a]),this.setBoardClip({texture:c,originMm:n,pitchMm:e.pitchMm,width:r,height:a}),this.boardClip}setBoardClip(e){this.boardClip&&this.boardClip!==e&&this.boardClip.texture.destroy(),this.boardClip=e;for(let s of this.slices)s.bindGroup=this.bindGroup(s),s.plain&&(s.plain.bindGroup=this.bindGroup(s.plain));this.renderer.invalidate?.()}coversLayer(e){return this.slices.some(s=>s.role!==void 0?s.role==="copper"&&s.layerId===Number(e):s.layerId===Number(e))}coversRole(e){let s={substrate:"dielectric",soldermask:"mask",silkscreen:"silk",paste:"paste"}[e];return!!s&&this.slices.some(r=>r.role===s)}setOperationValues(e,s){this.clearOverlay(),this.valuesBuffer=this.buffer(mc(e),GPUBufferUsage.STORAGE,"analytic-values"),this.overlay={mode:1,range:s},this.rebind()}setFieldRasters(e,s,r=null){this.clearOverlay(!1),r&&(this.valuesBuffer=this.buffer(mc(r),GPUBufferUsage.STORAGE,"analytic-values"));for(let a of this.slices){let n=e.get(a.key);if(!n)continue;let i=this.fieldCache.texture(n,()=>this.fieldTexture(n.width,n.height,mc(n.values)));a.field={...n,texture:i}}this.fieldCache.trim(),this.overlay={mode:2,range:s},this.rebind()}clearOverlay(e=!0){this.valuesBuffer!==this.emptyValues&&this.valuesBuffer.destroy(),this.valuesBuffer=this.emptyValues;for(let s of this.slices)s.field=null;this.overlay={mode:0,range:[0,1]},e&&this.rebind()}setOperationNets(e){this.operationNets=e,this.litIndex=null,this.netsBuffer.destroy(),this.netsBuffer=this.buffer(e.length?e:new Uint32Array(1),GPUBufferUsage.STORAGE,"analytic-nets"),this.rebind()}rebind(){for(let e of this.onTopTwins?.values()||[])e.uniform.destroy();this.onTopTwins=null,this.boundNetMask=this.renderer.netMaskBuffer;for(let e of this.slices)e.bindGroup=this.bindGroup(e),e.plain&&(e.plain.bindGroup=this.bindGroup(e.plain));for(let e of this.twins?.values()||[])for(let s of Object.values(e))s.bindGroup=this.bindGroup(s);this.barrels&&(this.barrels.bindGroup=this.barrelBindGroup()),this.walls&&(this.walls.bindGroup=this.wallBindGroup()),this.renderer.invalidate?.()}writeSlice(e,s,r=null){let a=this.uniformF32||(this.uniformF32=new Float32Array(this.uniformScratch)),n=this.uniformU32||(this.uniformU32=new Uint32Array(this.uniformScratch));a.fill(0);let i=r?.color||e.color;a[0]=i[0],a[1]=i[1],a[2]=i[2],a[3]=i.length>3?i[3]:1;let o=e.offsetLayers,c=o?o[0]:e.layerId,l=o?o[1]:e.layerId;a[4]=e.z+.5*((s?.[c]||0)+(s?.[l]||0));let d=this.context?.flat?.get(e.layerId);d&&(a[4]=e.z-d.z,a[44]=d.offset[0]||0,a[45]=d.offset[1]||0);let f=e.role===void 0||e.role==="copper";n[5]=f?this.overlay.mode:0;let m=(this.context||{}).isolateNet||!e.outer&&this.renderer.innerCopperMode==="lit";n[7]=f?2|(m?1:0):0;let h=f?e.field:null;if(n[6]=h?1:0,h){a[8]=h.originMm[0],a[9]=h.originMm[1];let p=h.pitchMm,y=Array.isArray(p);a[10]=y?p[0]:p,a[11]=y?p[1]:p,n[12]=h.width,n[13]=h.height}a[16]=this.overlay.range[0],a[17]=this.overlay.range[1];let u=e.bounds;if(a[20]=u[0],a[21]=u[1],a[22]=u[2],a[23]=u[3],a[24]=r?.metallic??0,a[25]=r?.roughness??.72,a[26]=e.faceDown??e.bottom?-1:1,a[27]=f?1:0,e.zTop!==void 0){let p=a[4]-e.z;a[28]=e.zBottom+p,a[29]=e.zTop+p}n[30]=e.subtractShapes||0,a[31]=e.dilate||0,this.eye&&(a[32]=this.eye[0],a[33]=this.eye[1],a[34]=this.eye[2],a[35]=this.eye[3]);let g=e.role!=="dielectric"?this.boardClip:null;g&&(a[36]=g.originMm[0],a[37]=g.originMm[1],a[38]=g.pitchMm,a[39]=g.pitchMm,n[40]=g.width,n[41]=g.height,n[42]=1),this.device.queue.writeBuffer(e.uniform,0,this.uniformScratch)}copperLooks(){let e=new Map;for(let s of this.renderer.entries||[]){let r=Number(s.layerId);if(s.kind!=="copper"||e.has(r))continue;let a=s.color||s.material?.baseColor;e.set(r,{color:a&&a.length<4?[...a,1]:a,metallic:s.material?.metallic||0,roughness:s.material?.roughness??.72})}for(let[s,r]of this.renderer.copperColors||[])e.has(s)||e.set(s,{color:r.length<4?[...r,1]:r,metallic:0,roughness:.72});return e}boardLooks(){let e={};for(let s of this.renderer.entries||[]){if(s.kind!=="board"||e[s.boardRole])continue;let r=s.color||s.material?.baseColor;e[s.boardRole]={color:r&&r.length<4?[...r,1]:r,metallic:s.material?.metallic||0,roughness:s.material?.roughness??.72}}return kM(e,this.renderer.stackupLooks)}laminateColor(){return this.slices.find(e=>e.role==="dielectric"&&e.color)?.color||null}lookFor(e,s,r,a){if(e.role===void 0||e.role==="copper"){let c=s.get(e.layerId);if(!a.xray||!c)return c;let l=Math.max(1,this.xrayFaces||1);return{...c,metallic:0,color:[...yM,1-(1-vM)**(1/l)]}}let n=a.boardOpacity??1,i=(c,l)=>{let d=r[c];if(!d)return null;let f=d.color||[1,1,1,1];return{...d,color:[f[0],f[1],f[2],l(Number.isFinite(f[3])?f[3]:1)]}};if(e.role==="dielectric"){let c=n*(.15+.85*(a.assemblyOpacity??1));return e.color?{...r.substrate||{metallic:0,roughness:.72},color:[...e.color.slice(0,3),c]}:i("substrate",()=>c)}let o=a.assemblyOpacity??1;return e.role==="mask"?i("soldermask",c=>Math.min(c,.72)*n*o):e.role==="silk"?i("silkscreen",c=>Math.min(c,.92)*n*o):i("paste",c=>c)}slabBackFace(e,s){if(!e.pairedSlab||!this.eye)return!1;let[,,r,a]=this.eye;if(a){let n=r/a,i=e.offsetLayers,o=i?i[0]:e.layerId,c=i?i[1]:e.layerId,l=.5*((s?.[o]||0)+(s?.[c]||0));return e.faceDown?n>e.zTop+l:n<e.zBottom+l}return e.faceDown?r<-1e-6:r>1e-6}encodeInto(e,s,r,a=!1,n={}){this.context=n,this.renderer.netMaskBuffer!==this.boundNetMask&&this.rebind();let i=this.copperLooks(),o=this.boardLooks();this._frameCopperLooks=i,this._frameBoardLooks=o,n.matrix&&this.writeView(n.matrix,s,n);let c=this.activeSet(),l=a?this.pipelines.pick:c.color,f=this.boardShown(n)&&(n.boardOpacity??1)>=.999,b=0;a||this.drawnLayers.fill(0);let m=this.slices;if(!a&&!n.flat&&this.eye){let[,,u,g]=this.eye;(g?u<0:u>0)&&(m=[...this.slices].reverse())}let h=!a&&!n.flat?new Set:null;for(let u of m){let g=u.role===void 0||u.role==="copper";if((g?r&&!r.has(u.layerId):a||u.role!=="dielectric"||!f)||g&&n.xray&&!a||n.onlySlices&&!n.onlySlices.has(u)||g&&!u.outer&&u.role!==void 0&&this.renderer.innerCopperMode==="none"||u.role==="dielectric"&&!u.skin&&this.renderer.innerCopperMode!=="all"||this.behindBoard(u,n)||!a&&!n.flat&&!n.onlySlices&&g&&this.slabBackFace(u,s))continue;let p=!a&&!n.flat&&(u.walls||g&&u.pairedSlab)&&(!h||!h.has(u.layerId));this.encodeSlice(e,l,u,"opaque",s,this.lookFor(u,i,o,n),p),p&&h&&h.add(u.layerId),!a&&g&&(u.face===(u.bottom?"bottom":"top")||u.pairedSlab)&&(this.drawnLayers[u.layerId]=1),b+=1}return f&&!a&&(b+=this.encodeWalls(e,!1)),this.stencil&&e.setStencilReference(1),b}layerZ(e){let s=this.slices.filter(r=>(r.role===void 0||r.role==="copper")&&r.layerId===e).map(r=>r.z);return s.length?(Math.min(...s)+Math.max(...s))/2:null}boardShown(e){return(e.showBoard??!0)&&!e.panelLayer}behindBoard(e,s){if(!this.skin||!this.eye||this.renderer.innerCopperMode==="all"||!this.boardShown(s)||(s.boardOpacity??1)<.999)return!1;let[,,r,a]=this.eye,n=a?r>this.skin.top:r<0,i=a?r<this.skin.bottom:r>0;return e.faceDown?n:i}encodeBlended(e,s,r,a={}){if(!this.stencil)return 0;this.context=a;let n=a===this._lastViewContext&&this._frameCopperLooks?this._frameCopperLooks:this.copperLooks(),i=a===this._lastViewContext&&this._frameBoardLooks?this._frameBoardLooks:this.boardLooks(),o=this.boardShown(a),c=o&&(a.boardOpacity??1)<.999,l=0,d=a.xray?this.faintPipelines():this.activeSet().color,f=(u,g)=>{this.behindBoard(u,a)||(this.encodeSlice(e,d,u,g,s,this.lookFor(u,n,i,a)),l+=1)};for(let u of this.slices)c&&u.role==="dielectric"&&(!a.xray||u.skin)&&f(u,"blend");if(c&&(l+=this.encodeWalls(e,!0)),a.xray){let u=this.copperBackToFront(r,{oneFace:!0});this.xrayFaces=u.length;for(let g of u)f(g,"blend");return e.setStencilReference(1),l}let b=o&&(a.assemblyOpacity??1)>.01,m=u=>!MM(a.hiddenBoardLayers,u),h=new Set;for(let u of this.slices){if(u.role!=="mask"||!b||!m(u)||this.behindBoard(u,a))continue;let g=this.twins.get(u);if(!g?.foot||a.interactive){f(u,"mask");continue}let p=this.slices.filter(y=>y.role==="silk"&&y.faceDown===u.faceDown&&m(y)&&!this.behindBoard(y,a));for(let y of p)h.add(y);l+=this.encodeConformal(e,u,g,p,s,y=>this.lookFor(y,n,i,a))}for(let u of this.slices)u.role==="paste"&&m(u)&&!a.hidePaste&&!a.panelLayer&&(!r||r.has(u.offsetLayers?.[0]))&&f(u,"blend");for(let u of this.slices)u.role==="silk"&&b&&m(u)&&!h.has(u)&&f(u,"blend");return e.setStencilReference(1),l}copperBackToFront(e,{oneFace:s=!1,only:r=null}={}){let a=this.slices.filter(d=>(d.role===void 0||d.role==="copper")&&(!e||e.has(d.layerId))&&!(!d.outer&&d.role!==void 0&&this.renderer.innerCopperMode==="none")),[,,n,i]=this.eye||[0,0,1,1],o=a.length?a.reduce((d,f)=>d+f.z,0)/a.length:0,c=i?n>o:n<0,l=c?"top":"bottom";return a.filter(d=>(!s||!d.face||d.face===l||!a.some(f=>f!==d&&f.layerId===d.layerId&&f.face===l))&&(!r||r.has(d))).sort((d,f)=>c?d.z-f.z:f.z-d.z)}netIndex(){if(this.litIndex)return this.litIndex;let e=new Map,s=new Map,r=this.operationNets||[],a=(n,i,o,c,l,d)=>{if(!n)return;let f=e.get(n);f||e.set(n,f=new Set),f.add(i);let b=s.get(n);b?(b[0]=Math.min(b[0],o,l),b[1]=Math.min(b[1],c,d),b[2]=Math.max(b[2],o,l),b[3]=Math.max(b[3],c,d)):s.set(n,[Math.min(o,l),Math.min(c,d),Math.max(o,l),Math.max(c,d)])};for(let n of this.slices){if(!(n.role===void 0||n.role==="copper")||!n.lowered)continue;let{shapes:i,covers:o}=n.lowered,c=new Uint32Array(i.buffer,i.byteOffset,i.byteLength/4),l=new Float32Array(i.buffer,i.byteOffset,i.byteLength/4);for(let b=0;b+20<=c.length;b+=20){let m=r[c[b+1]]||0;if(!m)continue;let[h,u,g,p,y,v,w,x,E,A]=[l[b+4],l[b+5],l[b+6],l[b+7],l[b+8],l[b+9],l[b+10],l[b+11],l[b+12],l[b+13]],T=[h*w+u*x,h*E+u*x,h*w+u*A,h*E+u*A],R=[g*w+p*x,g*E+p*x,g*w+p*A,g*E+p*A];a(m,n,Math.min(...T)+y,Math.min(...R)+v,Math.max(...T)+y,Math.max(...R)+v)}let d=new Uint32Array(o.buffer,o.byteOffset,o.byteLength/4),f=new Float32Array(o.buffer,o.byteOffset,o.byteLength/4);for(let b=0;b+6<=d.length;b+=6)a(r[d[b]]||0,n,f[b+2],f[b+3],f[b+4],f[b+5])}return this.litIndex={slices:e,extents:s},this.litIndex}litFacingSlices(e,s=null){return new Set(this.copperBackToFront(s,{oneFace:!0,only:this.litSlices(e)}))}litSlices(e){let{slices:s}=this.netIndex(),r=new Set;for(let a of e)for(let n of s.get(a)||[])r.add(n);return r}litExtent(e,s){let{extents:r}=this.netIndex(),a=null;for(let o of e){let c=r.get(o);c&&(a=a?[Math.min(a[0],c[0]),Math.min(a[1],c[1]),Math.max(a[2],c[2]),Math.max(a[3],c[3])]:[...c])}if(!a)return null;let n=1/0,i=-1/0;for(let o of this.litSlices(e)){let[c,l]=o.offsetLayers||[o.layerId,o.layerId],d=.5*((s?.[c]||0)+(s?.[l]||0));n=Math.min(n,(o.zBottom??o.z)+d),i=Math.max(i,(o.zTop??o.z)+d)}return[a[0]/1e3,-a[3]/1e3,n,a[2]/1e3,-a[1]/1e3,i]}encodeNetOnTop(e,s,r,a={}){if(!this.stencil)return 0;this.context={...a,isolateNet:!0};let n=this.activeSet().color,i=this.copperLooks(),o=0;for(let c of this.copperBackToFront(r,{oneFace:!0,only:a.litNets?this.litSlices(a.litNets):null})){let l=this.onTopTwin(this.drawnSlice(c)),d=i.get(c.layerId),f=this.sliceRect(l,s);f!==null&&(f&&e.setScissorRect(f.x,f.y,f.width,f.height),this.writeSlice(l,s,d),e.setBindGroup(0,l.bindGroup),this.encodeStencilled(e,n,l,"blend",s,!this.context?.flat),f&&e.setScissorRect(this.viewport.x,this.viewport.y,this.viewport.width,this.viewport.height),o+=1)}return e.setStencilReference(1),this.context=a,o}faintPipelines(e=this.renderer?.activeSampleCount||this.samples){let s=this.faintBySamples.get(e);if(!s){let r=new Set(["shapeMask","fan","coverSubtract","shapeBlend","coverBlend","coverClear","clear"]),a=$n(yc(this.renderer,e),this.renderer.format,!1,n=>n);s={};for(let[n,i]of Object.entries(a))r.has(n)&&(s[n]=this.device.createRenderPipeline({...i,label:`${i.label}-faint`,depthStencil:{...i.depthStencil,depthWriteEnabled:!1}}));this.faintBySamples.set(e,s)}return s}onTopTwin(e){this.onTopTwins||=new Map;let s=this.onTopTwins.get(e);return s||(s={...e,uniform:this.device.createBuffer({label:`analytic-on-top-${e.key}`,size:256,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),field:null},s.bindGroup=this.bindGroup(s),this.onTopTwins.set(e,s)),s}encodeSlice(e,s,r,a,n,i,o=r.walls){let c=this.drawnSlice(r),l=s===this.pipelines.pick?void 0:this.sliceRect(c,n);l!==null&&(l&&e.setScissorRect(l.x,l.y,l.width,l.height),this.encodeSliceIn(e,s,c,a,n,i,o),l&&e.setScissorRect(this.viewport.x,this.viewport.y,this.viewport.width,this.viewport.height))}sliceRect(e,s){let r=this.viewport,a=this.viewMatrix;if(!r||!a||!e.bounds||this.context?.flat)return;let n=e.offsetLayers,i=n?n[0]:e.layerId,o=n?n[1]:e.layerId,c=.5*((s?.[i]||0)+(s?.[o]||0)),l=e.z+c,d=(e.zBottom??e.z)+c,f=(e.zTop??e.z)+c,b=(e.zLow??e.z)+c,m=Math.min(l,d,f,b),h=Math.max(l,d,f,b),u=e.bounds,g=u[0]*.001,p=u[2]*.001,y=-u[1]*.001,v=-u[3]*.001,w=a[0],x=a[1],E=a[3],A=a[4],T=a[5],R=a[7],I=a[8],N=a[9],C=a[11],_=a[12],P=a[13],O=a[15],F=r.x,G=r.y,W=.5*r.width,X=.5*r.height,J=1/0,se=1/0,ee=-1/0,$=-1/0;for(let Fe=0;Fe<8;Fe+=1){let B=Fe&1?p:g,j=Fe&2?v:y,K=Fe&4?h:m,te=E*B+R*j+C*K+O;if(!(te>1e-9))return;let le=1/te,pe=F+((w*B+A*j+I*K+_)*le+1)*W,Ie=G+(1-(x*B+T*j+N*K+P)*le)*X;pe<J&&(J=pe),pe>ee&&(ee=pe),Ie<se&&(se=Ie),Ie>$&&($=Ie)}let V=Math.max(F,Math.floor(J-Kn)),oe=Math.max(G,Math.floor(se-Kn)),Se=Math.min(F+r.width,Math.ceil(ee+Kn)),Xe=Math.min(G+r.height,Math.ceil($+Kn));return Se<=V||Xe<=oe?null:{x:V,y:oe,width:Se-V,height:Xe-oe}}encodeSliceIn(e,s,r,a,n,i,o=r.walls){this.writeSlice(r,n,i),e.setBindGroup(0,r.bindGroup);let c=s!==this.pipelines.pick&&!this.context?.flat;this.stencil?this.encodeStencilled(e,s,r,a,n,c):this.encodeAddsOnly(e,s,r),a==="opaque"&&o&&this.encodeSlabWalls(e,s,r,n)}drawWallTiles(e,s,r,a,n,i,o,c){let l=this._frustumPlanes,d=o-i;if(!r||!l){if(c>0&&this.wallPixels(d)<c)return;e.draw(s,n,0,a);return}let f=this.viewMatrix,b=this.renderer.canvas,m=this.eye,h=-1,u=0;for(let g=0;g<r.length;g+=1){let p=r[g];Wn(l,p.x0,p.y0,i,p.x1,p.y1,o)||c>0&&$h(f,b,m,p.x0,p.y0,i,p.x1,p.y1,o,d)<c||(h>=0&&h+u===p.first?u+=p.count:(u>0&&e.draw(s,u,0,h),h=p.first,u=p.count))}u>0&&e.draw(s,u,0,h)}wallPixels(e){let s=this.viewMatrix,r=this.renderer.canvas;if(!s||!this.extent||!r)return 1/0;if(this._wallPixelsMatrix===s&&this._wallPixelsCache?.has(e))return this._wallPixelsCache.get(e);let[a,n]=this.extent,i=$h(s,r,this.eye,a[0],a[1],a[2],n[0],n[1],n[2],e);return this._wallPixelsCache&&(this._wallPixelsMatrix!==s&&(this._wallPixelsMatrix=s,this._wallPixelsCache.clear()),this._wallPixelsCache.set(e,i)),i}wallMinPixels(e="region"){let s=this.renderer?.canvas,r=s?.clientHeight>0?Math.max(1,s.height/s.clientHeight):1;return this.context?.interactive?e==="skirt"?Math.max(qr,2.5*r):Math.max(qr,1.5*r):e==="skirt"?r>1?Math.max(qr,.85*r):qr:qr*r}encodeSlabWalls(e,s,r,a=null){let n=r.offsetLayers,i=n?n[0]:r.layerId,o=n?n[1]:r.layerId,c=.5*((a?.[i]||0)+(a?.[o]||0)),l=(r.zBottom??r.z)+c,d=(r.zTop??r.z)+c,f=d-l,b=this.wallMinPixels("region"),m=this.wallMinPixels("skirt");!r.regionTiles&&!r.skirtTiles&&this.wallPixels(f)<Math.min(b,m)||(this.stencil&&e.setStencilReference(0),r.regionEdges&&Number.isFinite(b)&&(e.setPipeline(s.regionWall),this.drawWallTiles(e,6,r.regionTiles,0,r.regionEdges,l,d,b)),r.skirtEdges&&Number.isFinite(m)&&(e.setPipeline(s.skirt),this.drawWallTiles(e,12,r.skirtTiles,r.regionEdges,r.skirtEdges,l,d,m)))}encodeAddsOnly(e,s,r){let a=r.shapeCount-r.subtractShapes;a&&(e.setPipeline(s.shapeAdd),e.draw(6,a,0,r.subtractShapes))}encodeStencilled(e,s,r,a="opaque",n=null,i=!1){let o=(c,l=sn[c].reference)=>{e.setPipeline(s[c]),e.setStencilReference(l)};this.encodeFill(e,r,o,a,n,i),a==="mask"&&(o("tintCovered"),e.draw(6),o("tintPlain"),e.draw(6)),o("clear"),e.draw(6)}drawShapeTiles(e,s,r,a,n,i){if(!s||!i){e.draw(6,a,0,r);return}let o=-1,c=0;for(let l=0;l<s.length;l+=1){let d=s[l];Wn(i,d.x0,d.y0,n,d.x1,d.y1,n)||(o>=0&&o+c===d.first?c+=d.count:(c>0&&e.draw(6,c,0,o),o=d.first,c=d.count))}c>0&&e.draw(6,c,0,o)}encodeFill(e,s,r,a,n=null,i=!1){let o=a==="footprint",c=i?this._frustumPlanes:null,l=s.z||0;if(c&&n){let f=s.offsetLayers,b=f?f[0]:s.layerId,m=f?f[1]:s.layerId;l+=.5*((n[b]||0)+(n[m]||0))}s.subtractShapes&&!o&&(r("shapeMask"),this.drawShapeTiles(e,s.subtractShapeTiles,0,s.subtractShapes,l,c)),o||this.encodeBatches(e,s,!0,r,a,n,i);let d=s.shapeCount-s.subtractShapes;d&&(a==="opaque"?r("shapeAdd",s.mark?33:32):r({mask:"shapeLay",blend:"shapeBlend",footprint:"footShape",onFoot:"shapeOnFoot",offFoot:"shapeOffFoot"}[a]),this.drawShapeTiles(e,s.addShapeTiles,s.subtractShapes,d,l,c)),this.encodeBatches(e,s,!1,r,a,n,i)}encodeConformal(e,s,{low:r,foot:a},n,i,o){let c=[s,r,a,...n,...n.map(f=>this.twins.get(f)?.low).filter(Boolean)],l=CM(c.map(f=>this.sliceRect(f,i)));if(l===null)return 0;l&&e.setScissorRect(l.x,l.y,l.width,l.height);let d=this.encodeConformalIn(e,s,{low:r,foot:a},n,i,o);return l&&e.setScissorRect(this.viewport.x,this.viewport.y,this.viewport.width,this.viewport.height),d}encodeConformalIn(e,s,{low:r,foot:a},n,i,o){let c=this.activeSet().color,l=E=>sn[E==="step"||E==="regionStep"?"coat":E],d=(E,A=l(E).reference)=>{e.setPipeline(c[E]),e.setStencilReference(A)},f=(E,A)=>{this.writeSlice(E,i,A),e.setBindGroup(0,E.bindGroup)},b=o(s),m=!this.context?.flat;f(a,b),this.encodeFill(e,a,d,"footprint",i,m),f(s,b),this.encodeFill(e,s,d,"mask",i,m),d("tintHigh"),e.draw(6),e.setBindGroup(0,a.bindGroup);let h=a.offsetLayers,u=h?h[0]:a.layerId,g=h?h[1]:a.layerId,p=.5*((i?.[u]||0)+(i?.[g]||0)),y=(a.zBottom??a.z??0)+p,v=(a.zTop??a.z??0)+p,w=this.wallMinPixels("region"),x=this.wallMinPixels("skirt");a.regionEdges&&Number.isFinite(w)&&(d("regionStep"),this.drawWallTiles(e,6,a.regionTiles,0,a.regionEdges,y,v,a.regionTiles?w:0)),a.skirtEdges&&Number.isFinite(x)&&(a.skirtTiles||this.wallPixels(v-y)>=x)&&(d("step"),this.drawWallTiles(e,12,a.skirtTiles,a.regionEdges,a.skirtEdges,y,v,x)),e.setBindGroup(0,s.bindGroup),d("tintHighCopper"),e.draw(6),d("clearLay"),e.draw(6),f(r,b),this.encodeFill(e,r,d,"mask",i,m),d("tintLow"),e.draw(6),d("clearLay"),e.draw(6);for(let E of n){let A=o(E);f(E,A),this.encodeFill(e,E,d,"onFoot",i,m),d("clear"),e.draw(6);let T=this.twins.get(E)?.low;T&&(f(T,A),this.encodeFill(e,T,d,"offFoot",i,m),d("clear"),e.draw(6))}return e.setBindGroup(0,s.bindGroup),d("clearFoot"),e.draw(6),e.setStencilReference(1),1+n.length}drawFanTiles(e,s,r,a){let n=s.tiles;if(!n||!a)return e.draw(s.vertexCount,1,s.firstVertex,0),s.vertexCount;let i=-1,o=0,c=0;for(let l=0;l<n.length;l+=1){let d=n[l];Wn(a,d.x0,d.y0,r,d.x1,d.y1,r)||(i>=0&&i+o===d.firstVertex?o+=d.vertexCount:(o>0&&(e.draw(o,1,i,0),c+=o),i=d.firstVertex,o=d.vertexCount))}return o>0&&(e.draw(o,1,i,0),c+=o),c}encodeBatches(e,s,r,a,n="opaque",i=null,o=!1){let c=s.batches.findLast(f=>!f.subtract),l=o?this._frustumPlanes:null,d=s.z||0;if(l&&i){let f=s.offsetLayers,b=f?f[0]:s.layerId,m=f?f[1]:s.layerId;d+=.5*((i[b]||0)+(i[m]||0))}for(let f of s.batches){if(f.subtract!==r||!s.fans||(a("fan"),e.setVertexBuffer(0,s.fans),this.drawFanTiles(e,f,d,l)===0&&f.tiles&&l))continue;!r&&n==="opaque"&&(s.mark||s.role==="dielectric")&&(a("coverMark",s.mark?65:64),e.draw(6,f.coverCount,0,f.firstCover));let m={opaque:"coverAdd",blend:"coverBlend",mask:"coverLay",footprint:"footCover",onFoot:"coverOnFoot",offFoot:"coverOffFoot"}[n];a(r?"coverSubtract":m),e.draw(6,f.coverCount,0,f.firstCover),!r&&(f!==c||n==="footprint")&&(a("coverClear"),e.draw(6,f.coverCount,0,f.firstCover))}}gpuMemoryBytes(){let e=this.valuesBuffer===this.emptyValues?0:this.valuesBuffer.size;this.barrels&&(e+=this.barrels.count*rn),this.walls&&(e+=this.walls.count*Gu);let s=new Set;for(let r of this.slices.flatMap(a=>a.plain?[a,a.plain]:[a]))for(let a of[r.shapes,r.covers,r.fans,r.uniform,r.edges,r.cuts])a&&s.add(a);for(let r of s)e+=r.size;return e+this.fieldCache.bytes()}stats(){return{slices:this.slices.map(e=>({key:e.key,role:e.role||"copper",face:e.face,layerId:e.layerId,z:e.z,shapes:e.shapeCount,subtractShapes:e.subtractShapes,regionBatches:e.batches.length,fanVertices:e.lowered.fanVertices.length/2,covers:e.lowered.covers.length/6,approximations:e.lowered.stats})),overlay:this.overlay.mode,barrels:this.barrels?{count:this.barrels.count,skipped:this.barrels.skipped}:null,walls:this.walls?.count||0,gpuMemoryBytes:this.gpuMemoryBytes(),degraded:!this.stencil}}makePlainSlabs(e){let s=new Map;for(let r of this.slices){if(r.role!=="dielectric"||!r.lowered)continue;s.has(r.lowered)||s.set(r.lowered,Kh(r.lowered));let a=s.get(r.lowered);a&&(r.plain=this.uploadSlice({...r,lowered:a,plain:null},e))}}drawnSlice(e){return this.separated&&e.plain?e.plain:e}releaseSlices(){for(let s of this.onTopTwins?.values()||[])s.uniform.destroy();this.onTopTwins=null;for(let s of this.twins?.values()||[])for(let r of Object.values(s))r.uniform.destroy();this.twinBuffers?.forEach(s=>s.destroy()),this.twinBuffers=[],this.twins=new Map;let e=new Set;for(let s of this.slices.flatMap(r=>r.plain?[r,r.plain]:[r]))for(let r of[s.shapes,s.covers,s.fans,s.uniform,s.edges,s.cuts])r&&e.add(r);for(let s of e)s.destroy();this.fieldCache?.clear(),this.slices=[]}destroy(){this.releaseSlices(),this.barrels?.buffer.destroy(),this.walls?.buffer.destroy(),this.arrows?.buffer.destroy(),this.drawnLayersBuffer?.destroy(),this.palette?.destroy(),this.netsBuffer?.destroy(),this.barrelView?.destroy(),this.layerOffsets?.destroy(),this.valuesBuffer&&this.valuesBuffer!==this.emptyValues&&this.valuesBuffer.destroy(),this.emptyValues?.destroy(),this.emptyField?.destroy(),this.boardClip?.texture.destroy(),this.emptyClip?.destroy()}};function NM({data:t,width:e,height:s}){let r=e+2,a=s+2,n=new Uint8Array(r*a);for(let i=0;i<s;i+=1)for(let o=0;o<e;o+=1)if(t[i*e+o])for(let c=0;c<3;c+=1)n.fill(1,(i+c)*r+o,(i+c)*r+o+3);return{data:n,width:r,height:a}}function CM(t){let e=null;for(let s of t){if(s===void 0)return;if(!s)continue;if(!e){e={...s};continue}let r=Math.min(e.x,s.x),a=Math.min(e.y,s.y);e={x:r,y:a,width:Math.max(e.x+e.width,s.x+s.width)-r,height:Math.max(e.y+e.height,s.y+s.height)-a}}return e}function BM(t){let e=OM(Array.from(t,Number));if(!e)return[0,0,-1,0];let s=l=>[0,1,2,3].map(d=>e[d]*l[0]+e[4+d]*l[1]+e[8+d]*l[2]+e[12+d]*l[3]),r=s([0,0,1,0]),a=Math.hypot(r[0],r[1],r[2]);if(Math.abs(r[3])>1e-9*Math.max(a,1e-30))return[r[0]/r[3],r[1]/r[3],r[2]/r[3],1];let n=s([0,0,1,1]),i=s([0,0,0,1]),o=[0,1,2].map(l=>i[l]/i[3]-n[l]/n[3]),c=Math.hypot(...o)||1;return[...o.map(l=>l/c),0]}function OM(t){let e=new Array(16);e[0]=t[5]*t[10]*t[15]-t[5]*t[11]*t[14]-t[9]*t[6]*t[15]+t[9]*t[7]*t[14]+t[13]*t[6]*t[11]-t[13]*t[7]*t[10],e[4]=-t[4]*t[10]*t[15]+t[4]*t[11]*t[14]+t[8]*t[6]*t[15]-t[8]*t[7]*t[14]-t[12]*t[6]*t[11]+t[12]*t[7]*t[10],e[8]=t[4]*t[9]*t[15]-t[4]*t[11]*t[13]-t[8]*t[5]*t[15]+t[8]*t[7]*t[13]+t[12]*t[5]*t[11]-t[12]*t[7]*t[9],e[12]=-t[4]*t[9]*t[14]+t[4]*t[10]*t[13]+t[8]*t[5]*t[14]-t[8]*t[6]*t[13]-t[12]*t[5]*t[10]+t[12]*t[6]*t[9],e[1]=-t[1]*t[10]*t[15]+t[1]*t[11]*t[14]+t[9]*t[2]*t[15]-t[9]*t[3]*t[14]-t[13]*t[2]*t[11]+t[13]*t[3]*t[10],e[5]=t[0]*t[10]*t[15]-t[0]*t[11]*t[14]-t[8]*t[2]*t[15]+t[8]*t[3]*t[14]+t[12]*t[2]*t[11]-t[12]*t[3]*t[10],e[9]=-t[0]*t[9]*t[15]+t[0]*t[11]*t[13]+t[8]*t[1]*t[15]-t[8]*t[3]*t[13]-t[12]*t[1]*t[11]+t[12]*t[3]*t[9],e[13]=t[0]*t[9]*t[14]-t[0]*t[10]*t[13]-t[8]*t[1]*t[14]+t[8]*t[2]*t[13]+t[12]*t[1]*t[10]-t[12]*t[2]*t[9],e[2]=t[1]*t[6]*t[15]-t[1]*t[7]*t[14]-t[5]*t[2]*t[15]+t[5]*t[3]*t[14]+t[13]*t[2]*t[7]-t[13]*t[3]*t[6],e[6]=-t[0]*t[6]*t[15]+t[0]*t[7]*t[14]+t[4]*t[2]*t[15]-t[4]*t[3]*t[14]-t[12]*t[2]*t[7]+t[12]*t[3]*t[6],e[10]=t[0]*t[5]*t[15]-t[0]*t[7]*t[13]-t[4]*t[1]*t[15]+t[4]*t[3]*t[13]+t[12]*t[1]*t[7]-t[12]*t[3]*t[5],e[14]=-t[0]*t[5]*t[14]+t[0]*t[6]*t[13]+t[4]*t[1]*t[14]-t[4]*t[2]*t[13]-t[12]*t[1]*t[6]+t[12]*t[2]*t[5],e[3]=-t[1]*t[6]*t[11]+t[1]*t[7]*t[10]+t[5]*t[2]*t[11]-t[5]*t[3]*t[10]-t[9]*t[2]*t[7]+t[9]*t[3]*t[6],e[7]=t[0]*t[6]*t[11]-t[0]*t[7]*t[10]-t[4]*t[2]*t[11]+t[4]*t[3]*t[10]+t[8]*t[2]*t[7]-t[8]*t[3]*t[6],e[11]=-t[0]*t[5]*t[11]+t[0]*t[7]*t[9]+t[4]*t[1]*t[11]-t[4]*t[3]*t[9]-t[8]*t[1]*t[7]+t[8]*t[3]*t[5],e[15]=t[0]*t[5]*t[10]-t[0]*t[6]*t[9]-t[4]*t[1]*t[10]+t[4]*t[2]*t[9]+t[8]*t[1]*t[6]-t[8]*t[2]*t[5];let s=t[0]*e[0]+t[1]*e[4]+t[2]*e[8]+t[3]*e[12];return s?e.map(r=>r/s):null}function rp(t,e=1536){if(!t||t.length<12)return null;let[s,r,a,n]=[1/0,1/0,-1/0,-1/0];for(let m=0;m+3<t.length;m+=4)s=Math.min(s,t[m],t[m+2]),a=Math.max(a,t[m],t[m+2]),r=Math.min(r,t[m+1],t[m+3]),n=Math.max(n,t[m+1],t[m+3]);let i=1;[s,r,a,n]=[s-i,r-i,a+i,n+i];let o=Math.max(Math.max(a-s,n-r)/e,.02),c=Math.max(1,Math.ceil((a-s)/o)),l=Math.max(1,Math.ceil((n-r)/o)),d=new Uint8Array(c*l),f=Array.from({length:l},()=>[]);for(let m=0;m+3<t.length;m+=4){let[h,u,g,p]=[t[m],t[m+1],t[m+2],t[m+3]];if(u===p)continue;let y=Math.max(0,Math.ceil((Math.min(u,p)-r)/o-.5)),v=Math.min(l-1,Math.floor((Math.max(u,p)-r)/o-.5));for(let w=y;w<=v;w+=1)f[w].push(m)}let b=[];for(let m=0;m<l;m+=1){let h=r+(m+.5)*o;b.length=0;for(let u of f[m]){let[g,p,y,v]=[t[u],t[u+1],t[u+2],t[u+3]];p<=h!=v<=h&&b.push(g+(h-p)/(v-p)*(y-g))}b.sort((u,g)=>u-g);for(let u=0;u+1<b.length;u+=2){let g=Math.max(0,Math.ceil((b[u]-s)/o-.5)),p=Math.min(c-1,Math.floor((b[u+1]-s)/o-.5));p>=g&&d.fill(1,m*c+g,m*c+p+1)}}return{data:d,width:c,height:l,originMm:[s,r],pitchMm:o}}function PM(t,e,s=0){let r=new Map((e||[]).map(a=>[Number(a.id),a]));for(let a of t||[]){let n=r.get(Number(a.layerId));if(a.kind!=="copper"||!n||!a.quantMin||!a.quantSize)continue;let i=a.quantSize[2]===1;return a.quantMin[2]+(i?0:a.quantSize[2]/2)-Number(n.z_mm||0)/1e3}return Number(s||0)/1e3}async function Ec({renderer:t,layers:e,colorFor:s,bytes:r,wasm:a,toleranceNm:n,nets:i=[],features:o=[],boardZOffsetMm:c=0,pack:l=null,cache:d=null,pool:f=null,netIds:b=null}){let m={},h=performance.now(),u=q=>{let ye=performance.now();m[q]=Math.round(ye-h),h=ye},g=l||await Ur(r,{wasm:a}),p=g.lowerSlice?g:null,y=async()=>p??=await Ur(r,{wasm:a});u("open");let v=PM(t.entries,e,c),{planned:w,unmatched:x}=Sh(g.header,e,v),E=new Map(e.map(q=>[Number(q.id),q])),A=performance.now(),T=[...new Set(w.map(q=>q.key))],R=n??Ms,I=new Map,N=d?{cacheKey:d.cacheKey,wasmKey:zs(),toleranceNm:R}:null;if(N){let q=T.filter(ye=>!I.has(ye));for(let[ye,dt]of await Gr(d.store,N,q))I.set(ye,dt);m.cached=T.filter(ye=>I.has(ye)).length}let C=T.filter(q=>!I.has(q)),_=Oh(g.header),P=new Set,O=N&&typeof d.store.adopt=="function"&&d.store.enabled!==!1?{identity:N,writes:[],adopt(q,ye){d.store.adopt(Ln(N.cacheKey,N.wasmKey,N.toleranceNm,q),ye),P.add(q)}}:null,F=C.length?f?await f.lower(C,R,_,O):await Lh(r,C,R,a??Dr(),{weights:_}):new Map;m.lowerIn=C.length?F?"workers":"main":"none";let G=new Map;for(let q of C){let ye=F?.get(q);G.set(q,ye||(await y()).lowerSlice(q,n)),I.set(q,ye?jn(ye):G.get(q))}let W=w.map(q=>({...q,color:q.role==="copper"?s(E.get(q.layerId)):q.color||[1,1,1,1],lowered:I.get(q.key)})),X=Gh(W),J=X.map(([q,ye])=>zn(q,ye)),se=N?await Gr(d.store,N,J):new Map,ee=X.filter((q,ye)=>!se.has(J[ye])),$=ee.length&&f?await f.steps(ee.map(([q,ye])=>[ye.lowered,q.lowered]),O,ee.map(([q,ye])=>zn(q,ye))):[],V=new Map;ee.forEach(([q,ye],dt)=>{$[dt]&&V.set(zn(q,ye),$[dt])}),X.forEach(([q],ye)=>{let dt=V.get(J[ye]);q.step=se.get(J[ye])||dt&&jn(dt)||null}),m.steps=`${se.size} cached, ${V.size} in workers, ${X.length-se.size-V.size} here`;let oe=q=>!!F?.get(q)||V.has(q),Se=new Map([...G,...V].filter(([q])=>!(O&&oe(q)))),Xe=N&&Se.size?fc(d.store,N,Se):Promise.resolve(),Fe=performance.now()-A;u("lower"),await ls.prewarm(t);let B=new ls(t);B.setSlices(W),u("slices");let j=W.find(q=>q.role==="dielectric"&&q.lowered?.contourEdges?.length)?.lowered.contourEdges,K=rp(j),te=await g.barrels();B.setBarrels(Ah(g.header,te,W,j)),B.setBoardClipMask(K),u("barrels");let le=new Set;for(let q=0;q<te.words.length;q+=Pn)le.add(te.words[q]);B.edgePlated=!!g.header.stack?.edge_plating,B.setWalls(Th(W,I,e,v)),u("walls");let pe=b?null:await g.netIndices?.(),Ie=b||Ih(pe?{header:g.header,netIndices:()=>pe}:g,i);B.setOperationNets(Ie),u("nets");let _s=Promise.resolve();if(N){let q=pe?fc(d.store,N,new Map([[zr,Rh(g.header,te,pe)]])):Promise.resolve(),ye=O?[...G.keys(),...V.keys()].filter(oe):[];_s=Promise.all([Xe,q,...O?.writes||[]]).then(()=>{if(ye.every(dt=>P.has(dt)))return Bh(d.store,N)})}let At=new Map;for(let q of o||[])q?.sourceUid&&(At.has(q.sourceUid)||At.set(q.sourceUid,[]),At.get(q.sourceUid).push(q));return u("features"),p&&p!==g&&p.free(),{cacheWrites:_s,pack:g,analytic:B,unmatched:x,lowerMs:Fe,timings:m,zOffset:v,operations:Gs(g.header),overlay:null,netIds:Ie,featuresBySource:At,barrelOperations:le,lowered:I}}async function Jn(t,e){let s=(await t.pack.binding(e))?.source_uid,r=s?t.featuresBySource?.get(s)||[]:[],a=t.netIds?.[e]||0,n=r.find(i=>Number(i.netId)===a)||r[0];return n?Number(n.id):0}async function Ac(t,e,s){let r=Al+e;if(s.features.has(r))return r;let a=await t.pack.binding(e);if(!a)return 0;let n=String(a.refdes||""),i=String(a.pad_number||"");if(n&&!i)return Number(s.componentFeatures.get(n)?.featureId||0);let o=Number(t.netIds?.[e]||0);return!i&&!o?0:(s.features.set(r,{id:r,kind:String(a.source_kind||"copper"),...n?{designator:n}:{},...i?{padNumber:i}:{},netId:o,sourceUid:String(a.source_uid||""),bounds:null}),r)}function ip(t,e){if(!e)return t.analytic.clearOverlay(),t.overlay=null,null;if(e.kind==="operation_values"){let s=uc(e.values,t.operations),r=e.range||Ks(s);t.analytic.setOperationValues(s,r),t.overlay={...e,values:s,range:r}}else if(e.kind==="field_tiles"){let s=Eh(e.tiles),r=e.range||Ks([...s.values()].flatMap(a=>[...Ks(a.values)]));t.analytic.setFieldRasters(s,r),t.overlay={...e,range:r,slices:[...s.keys()]}}else if(e.kind==="field_grid"){let s=Fn(e.grid),r=e.range||Ks([...s.values()].flatMap(n=>[...Ks(n.values)])),a=e.values?uc(e.values,t.operations):null;t.analytic.setFieldRasters(s,r,a),t.overlay={kind:e.kind,quantity:e.quantity,units:e.units,range:r,slices:[...s.keys()],barrels:a,net:e.grid?.net??null}}else throw new TypeError(`unknown analytic overlay kind ${e.kind}`);return{kind:e.kind,range:t.overlay.range}}function Sc(t,e,s=!1){let[r,a]=Array.isArray(t.pitchMm)?t.pitchMm:[t.pitchMm,t.pitchMm],n=(e[0]-t.originMm[0])/r-.5,i=(e[1]-t.originMm[1])/a-.5,o=(g,p)=>g<0||p<0||g>=t.width||p>=t.height?NaN:t.values[p*t.width+g],[c,l]=[Math.floor(n),Math.floor(i)],[d,f]=[n-c,i-l],b=o(c,l),m=o(c+1,l),h=o(c,l+1),u=o(c+1,l+1);return[b,m,h,u].every(Number.isFinite)?(b*(1-d)+m*d)*(1-f)+(h*(1-d)+u*d)*f:s?NaN:o(Math.floor(n+.5),Math.floor(i+.5))}function FM(t,e,s){let[r,a]=Array.isArray(t.pitchMm)?t.pitchMm:[t.pitchMm,t.pitchMm],n=(e[0]-t.originMm[0])/r-.5,i=(e[1]-t.originMm[1])/a-.5,o=NaN,c=1/0;for(let l=Math.floor(i)-s+1;l<=Math.floor(i)+s;l+=1)for(let d=Math.floor(n)-s+1;d<=Math.floor(n)+s;d+=1){if(d<0||l<0||d>=t.width||l>=t.height)continue;let f=t.values[l*t.width+d],b=(d-n)**2+(l-i)**2;Number.isFinite(f)&&b<c&&([o,c]=[f,b])}return o}function op(t){let e=new Map;for(let s of t.analytic.slices){if(!s.field||!(s.role===void 0||s.role==="copper"))continue;let r=e.get(s.layerId);(!r||s.z>r.z)&&e.set(s.layerId,s)}return[...e.values()].map(s=>({slice:s,key:s.key,layerId:s.layerId,cells:s.field.values.reduce((r,a)=>r+(Number.isFinite(a)?1:0),0)}))}function cp(t,e){if(!e)return 0;let s=(t||[]).find(r=>r?.name===e)||(t||[]).find(r=>(r?.aliases||[]).includes(e));return s&&Number(s.id)||0}var ap=48,LM=70,np=2e-6,jM=.95;function DM(t,e,s,{spacingMm:r=null,floor:a=.001,density:n=LM,width:i=.07,minLength:o=.3}={}){let c=t.filter(v=>v.role==="copper"&&e.has(v.key)&&s.has(v.key)&&v.face===(v.bottom?"bottom":"top"));if(!c.length)return{data:new ArrayBuffer(0),count:0,spacingMm:0,max:0,reference:0};let l=c.reduce((v,w)=>[Math.min(v[0],w.bounds[0]),Math.min(v[1],w.bounds[1]),Math.max(v[2],w.bounds[2]),Math.max(v[3],w.bounds[3])],[1/0,1/0,-1/0,-1/0]),d=r||Math.max(l[2]-l[0],l[3]-l[1])/n,f=[];for(let v of c){let[w,x]=[e.get(v.key),s.get(v.key)],[E,A,T,R]=v.bounds;for(let I=l[0]+Math.ceil((E-l[0])/d)*d+d/2;I<=T;I+=d)for(let N=l[1]+Math.ceil((A-l[1])/d)*d+d/2;N<=R;N+=d){let C=Sc(w,[I,N],!0),_=Sc(x,[I,N],!0),P=Math.hypot(C,_);P>0&&f.push({face:v,x:I,y:N,jx:C,jy:_,size:P})}}let b=f.map(v=>v.size).sort((v,w)=>v-w),m=b.length?b[b.length-1]:0,h=b.length?b[Math.min(b.length-1,Math.floor(jM*b.length))]:0,u=f.filter(v=>v.size>=a*h),g=new ArrayBuffer(u.length*ap),p=new Float32Array(g),y=new Uint32Array(g);return u.forEach((v,w)=>{let x=w*(ap/4),[E,A]=v.face.offsetLayers||[v.face.layerId,v.face.layerId],T=v.face.bottom?-np:np,R=Math.min(1,v.size/h),I=.9*d*(o+(1-o)*Math.sqrt(R))/1e3;p.set([v.x/1e3,-v.y/1e3,v.face.z+T,i*d/1e3,v.jx/v.size,-v.jy/v.size,I,R],x),y.set([E,A,0,0],x+8)}),{data:g,count:u.length,spacingMm:d,max:m,reference:h}}function Tc(t,e){if(!e)return t.analytic.setArrows(null),t.vectors=null,t.vectorInput=null,null;let s=t.analytic.style,r=DM(t.analytic.slices,Fn(e.x),Fn(e.y),{density:s.arrowDensity,width:s.arrowWidth,minLength:s.arrowMinLength});return t.analytic.setArrows(r),t.vectorInput=e,t.vectors={quantity:e.quantity,units:e.units,max:r.max,reference:r.reference,spacingMm:r.spacingMm},{count:r.count,max:r.max,reference:r.reference,spacingMm:r.spacingMm}}function lp(t,e){let s=t.analytic.style,r=t.analytic.setStyle(e);return["arrowDensity","arrowWidth","arrowMinLength"].some(n=>s[n]!==r[n])&&t.vectorInput&&Tc(t,t.vectorInput),r}function dp(t,e){for(let s of t?.chunks||[]){let r=Number(s.first_operation_index);if(e>=r&&e<r+Number(s.operation_count||0))return s.slice_key}return null}function Qn(t,e,s,r=null,a=null,n=0){let i=null;for(let o of t.analytic.slices){if(!o.field||Math.abs(e.direction[2])<1e-12||r&&o.key!==r||a&&!a.has(Number(o.layerId)))continue;let[c,l]=o.offsetLayers||[o.layerId,o.layerId],d=o.z+.5*((s?.[c]||0)+(s?.[l]||0)),f=(d-e.origin[2])/e.direction[2];if(!r&&!(f>0)||i&&f>=i.t)continue;let b=[e.origin[0]+f*e.direction[0],e.origin[1]+f*e.direction[1],d],m=[b[0]*1e3,-b[1]*1e3],h=Sc(o.field,m);!Number.isFinite(h)&&n>0&&(h=FM(o.field,m,n)),Number.isFinite(h)&&(i={t:f,value:h,sliceKey:o.key,boardMm:m,world:b})}return i&&{value:i.value,sliceKey:i.sliceKey,boardMm:i.boardMm,world:i.world}}async function Ic(t,e,s=null){let r=t.overlay,a=r?.kind==="operation_values"?r.values[e]:r?.barrels?.[e],n=r?.kind!=="operation_values"&&Number.isFinite(a)&&(!t.barrelOperations||t.barrelOperations.has(e)),i=r?.kind==="operation_values"||n?a:s?.value;return n&&(s={...s,sliceKey:"via barrel"}),{operationIndex:e,featureId:await Jn(t,e)||null,binding:await t.pack.binding(e),...Number.isFinite(i)?{value:i,quantity:r.quantity,units:r.units}:{},...s?{sliceKey:s.sliceKey,boardMm:s.boardMm,world:s.world}:{}}}var UM=2048,zM=.22,up=2,fp=1024,hp=160;function GM(t,e,s){let r=Float32Array.from(t,o=>Number.isFinite(o)?o:NaN),a=new Int32Array(e*s),n=0,i=0;for(let o=0;o<r.length;o+=1)Number.isFinite(r[o])&&(a[i++]=o);for(;n<i;){let o=a[n++],c=o%e,l=(o-c)/e;for(let[d,f]of[[c-1,l],[c+1,l],[c,l-1],[c,l+1]]){if(d<0||f<0||d>=e||f>=s)continue;let b=f*e+d;Number.isFinite(r[b])||(r[b]=r[o],a[i++]=b)}}return r}function KM(t,e,s){let[r,a,n,i]=t,o=(n-r)/1e3,c=(i-a)/1e3,l=(r+n)/2e3,d=-(a+i)/2e3,f=s-e||1;return new Float32Array([2/o,0,0,0,0,2/c,0,0,0,0,1/f,0,-2*l/o,-2*d/c,-e/f,1])}function VM(t,e=UM){let s=t[2]-t[0],r=t[3]-t[1],a=e/Math.max(s,r,1e-9);return[Math.max(1,Math.round(s*a)),Math.max(1,Math.round(r*a))]}var HM=`
const PICK_TAG = ${2147483648}u;
struct Chosen { net: u32, pad0: u32, pad1: u32, pad2: u32 };
@group(0) @binding(0) var picked: texture_2d<u32>;
@group(0) @binding(1) var<storage, read> nets: array<u32>;
@group(0) @binding(2) var<uniform> chosen: Chosen;

@vertex fn vs_full(@builtin(vertex_index) vertex: u32) -> @builtin(position) vec4f {
  let p = vec2f(f32((vertex << 1u) & 2u), f32(vertex & 2u));
  return vec4f(p * 2.0 - 1.0, 0.0, 1.0);
}

@fragment fn fs_net(@builtin(position) position: vec4f) -> @location(0) vec4f {
  let hit = textureLoad(picked, vec2u(position.xy), 0);
  if ((hit.x & PICK_TAG) == 0u || hit.y == 0u) { return vec4f(0.0); }
  let operation = hit.y - 1u;
  if (chosen.net != 0u) {
    let net = select(0u, nets[operation], operation < arrayLength(&nets));
    if (net != chosen.net) { return vec4f(0.0); }
  }
  return vec4f(1.0);
}
`,Zn=`
struct Relief {
  viewProjection: mat4x4f,
  // Board millimetres the grid and the mask span: x0, y0, x1, y1.
  bounds: vec4f,
  // The raster: origin (mm), pitch (mm).
  fieldOrigin: vec2f,
  fieldPitch: vec2f,
  fieldSize: vec2u,
  grid: vec2u,
  // Value range, base height (m), full height (m).
  range: vec2f,
  base: f32,
  height: f32,
  light: vec4f,
};
@group(0) @binding(0) var<uniform> relief: Relief;
@group(0) @binding(1) var field: texture_2d<f32>;
@group(0) @binding(2) var mask: texture_2d<f32>;
@group(0) @binding(3) var maskSampler: sampler;

const ABSENT = 3e38;
fn present(value: f32) -> bool { return value < 1e38; }

PALETTE

fn cell(i: i32, j: i32) -> f32 {
  let size = vec2i(relief.fieldSize);
  if (i < 0 || j < 0 || i >= size.x || j >= size.y) { return ABSENT; }
  return textureLoad(field, vec2i(i, j), 0).r;
}

// The raster at a board point (mm): bilinear where all four cells hold a
// value, else the nearest that does, else absent.
fn sampleField(board: vec2f) -> f32 {
  let uv = (board - relief.fieldOrigin) / relief.fieldPitch - vec2f(0.5);
  let base = vec2i(floor(uv));
  let f = uv - floor(uv);
  let s00 = cell(base.x, base.y);
  let s10 = cell(base.x + 1, base.y);
  let s01 = cell(base.x, base.y + 1);
  let s11 = cell(base.x + 1, base.y + 1);
  if (present(s00) && present(s10) && present(s01) && present(s11)) {
    return mix(mix(s00, s10, f.x), mix(s01, s11, f.x), f.y);
  }
  let nearest = vec2i(floor(uv + vec2f(0.5)));
  return cell(nearest.x, nearest.y);
}

fn share(value: f32) -> f32 {
  return clamp((value - relief.range.x) / max(relief.range.y - relief.range.x, 1e-30), 0.0, 1.0);
}

fn lift(board: vec2f) -> f32 {
  let value = sampleField(board);
  return relief.base + select(0.0, share(value) * relief.height, present(value));
}

struct ReliefOut {
  @builtin(position) position: vec4f,
  @location(0) board: vec2f,
  @location(1) normal: vec3f,
};

// The grid is drawn in patches of PATCH x PATCH quads, instanced, from one
// shared index buffer. Each point's height and normal were computed once per
// field (cs_grid in GRID_SHADER, as (z, normal)): a vertex reads one entry.
@group(0) @binding(5) var<storage, read> patchGrid: array<vec4f>;
const PATCH = PATCH_SIZEu;

@vertex fn vs_relief_patch(@builtin(vertex_index) vertex: u32, @builtin(instance_index) patchIndex: u32) -> ReliefOut {
  let cells = relief.grid - vec2u(1u);
  let patches = (cells + vec2u(PATCH - 1u)) / PATCH;
  let local = vec2u(vertex % (PATCH + 1u), vertex / (PATCH + 1u));
  // Past the grid's last point a patch folds onto it: zero-area triangles.
  let at = min(vec2u(patchIndex % patches.x, patchIndex / patches.x) * PATCH + local, cells);
  let t = vec2f(at) / vec2f(cells);
  let board = mix(relief.bounds.xy, relief.bounds.zw, t);
  let point = patchGrid[at.y * relief.grid.x + at.x];
  var out: ReliefOut;
  out.position = relief.viewProjection * vec4f(board.x * 0.001, -board.y * 0.001, point.x, 1.0);
  out.board = board;
  out.normal = point.yzw;
  return out;
}

@fragment fn fs_relief(input: ReliefOut) -> @location(0) vec4f {
  let uv = (input.board - relief.bounds.xy) / (relief.bounds.zw - relief.bounds.xy);
  if (textureSampleLevel(mask, maskSampler, uv, 0.0).r < 0.5) { discard; }
  let value = sampleField(input.board);
  if (!present(value)) { discard; }
  let normal = normalize(input.normal);
  let diffuse = max(dot(normal, normalize(relief.light.xyz)), 0.0);
  let color = fieldColor(share(value)) * (0.72 + 0.38 * diffuse);
  return vec4f(min(color, vec3f(1.0)), 1.0);
}
`,wt=64,qM=`
struct Relief {
  viewProjection: mat4x4f,
  bounds: vec4f,
  fieldOrigin: vec2f,
  fieldPitch: vec2f,
  fieldSize: vec2u,
  grid: vec2u,
  range: vec2f,
  base: f32,
  height: f32,
  light: vec4f,
};
@group(0) @binding(0) var<uniform> relief: Relief;
@group(0) @binding(1) var field: texture_2d<f32>;
@group(0) @binding(2) var<storage, read_write> outGrid: array<vec4f>;
const ABSENT = 3e38;
fn present(value: f32) -> bool { return value < 1e38; }
${Zn.slice(Zn.indexOf("fn cell("),Zn.indexOf("struct ReliefOut"))}
@compute @workgroup_size(8, 8) fn cs_grid(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= relief.grid.x || id.y >= relief.grid.y) { return; }
  let cells = relief.grid - vec2u(1u);
  let t = vec2f(id.xy) / vec2f(cells);
  let board = mix(relief.bounds.xy, relief.bounds.zw, t);
  let z = lift(board);
  let step = (relief.bounds.zw - relief.bounds.xy) / vec2f(cells);
  let dx = (lift(board + vec2f(step.x, 0.0)) - lift(board - vec2f(step.x, 0.0))) / (0.002 * step.x);
  let dy = (lift(board + vec2f(0.0, step.y)) - lift(board - vec2f(0.0, step.y))) / (0.002 * step.y);
  outGrid[id.y * relief.grid.x + id.x] = vec4f(z, normalize(vec3f(-dx, dy, 1.0)));
}
`,WM=`
struct Palette {
  ramps: array<vec4f, 512>,
  outline: vec4f,
};
@group(0) @binding(4) var<uniform> palette: Palette;
fn ramp(t: f32, which: u32) -> vec3f {
  let x = clamp(t, 0.0, 1.0) * 255.0;
  let i = u32(floor(x));
  let j = min(i + 1u, 255u);
  return mix(palette.ramps[which * 256u + i].rgb, palette.ramps[which * 256u + j].rgb, x - floor(x));
}
fn fieldColor(t: f32) -> vec3f {
  return ramp(t, 0u);
}
`,ei=class{constructor(e){this.analytic=e,this.renderer=e.renderer,this.device=e.device,this.uniform=this.device.createBuffer({label:"relief",size:hp,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.scratch=new ArrayBuffer(hp),this.sampler=this.device.createSampler({magFilter:"linear",minFilter:"linear"}),this.layer=null,this.vertexCount=0}get ready(){return this.vertexCount>0}pipeline(){if(this.reliefPipeline)return this.reliefPipeline;let e=this.device.createShaderModule({label:"relief",code:Zn.replace("PALETTE",WM).replace("PATCH_SIZE",String(wt))});return this.reliefPipeline=this.device.createRenderPipeline({label:"relief",layout:"auto",vertex:{module:e,entryPoint:"vs_relief_patch"},fragment:{module:e,entryPoint:"fs_relief",targets:[{format:this.renderer.format}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:this.renderer.depthFormat,depthWriteEnabled:!0,depthCompare:"greater"},multisample:{count:this.renderer.sampleCount||1}}),this.reliefPipeline}gridPipeline(){if(this.gridComputePipeline)return this.gridComputePipeline;let e=this.device.createShaderModule({label:"relief-grid",code:qM});return this.gridComputePipeline=this.device.createComputePipeline({label:"relief-grid",layout:"auto",compute:{module:e,entryPoint:"cs_grid"}}),this.gridComputePipeline}patchIndices(){if(this.patchIndexBuffer)return this.patchIndexBuffer;let e=wt+1,s=new Uint16Array(wt*wt*6),r=0;for(let a=0;a<wt;a+=1)for(let n=0;n<wt;n+=1){let i=a*e+n;s.set([i,i+1,i+e,i+e,i+1,i+e+1],r),r+=6}return this.patchIndexBuffer=this.device.createBuffer({label:"relief-patch-indices",size:s.byteLength,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST}),this.device.queue.writeBuffer(this.patchIndexBuffer,0,s),this.patchIndexBuffer}computeGrid(){let[e,s]=this.grid;this.points=this.device.createBuffer({label:"relief-points",size:e*s*16,usage:GPUBufferUsage.STORAGE}),this.writeUniform(new Float32Array(16));let r=this.gridPipeline(),a=this.device.createBindGroup({layout:r.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:this.uniform}},{binding:1,resource:this.field.createView()},{binding:2,resource:{buffer:this.points}}]}),n=this.device.createCommandEncoder(),i=n.beginComputePass({label:"relief-grid"});i.setPipeline(r),i.setBindGroup(0,a),i.dispatchWorkgroups(Math.ceil(e/8),Math.ceil(s/8)),i.end(),this.device.queue.submit([n.finish()])}netPipeline(){if(this.netMaskPipeline)return this.netMaskPipeline;let e=this.device.createShaderModule({label:"relief-net-mask",code:HM});return this.netMaskPipeline=this.device.createRenderPipeline({label:"relief-net-mask",layout:"auto",vertex:{module:e,entryPoint:"vs_full"},fragment:{module:e,entryPoint:"fs_net",targets:[{format:"r8unorm"}]},primitive:{topology:"triangle-list"}}),this.netMaskPipeline}build(e,{range:s,netId:r=0,heightShare:a=zM}={}){let n=this.maskKey,i=this.mask&&n?.slices===this.analytic.slices&&n.nets===this.analytic.netsBuffer&&n.layer===e?.layerId&&n.net===r,o=i?this.mask:null;i&&(this.mask=null),this.release();let c=e?.field;if(!c)return o?.destroy(),!1;let l=this.boundsOf(e),[d,f]=VM(l);if(o)this.mask=o;else{let y=this.renderMask(e.layerId,l,d,f);this.mask=this.filterMask(y,d,f,r),y.destroy(),this.maskKey={slices:this.analytic.slices,nets:this.analytic.netsBuffer,layer:e.layerId,net:r}}let b=GM(c.values,c.width,c.height),m=Float32Array.from(b,y=>Number.isFinite(y)?y:3e38);this.field=this.device.createTexture({label:"relief-field",size:[c.width,c.height],format:"r32float",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST}),this.device.queue.writeTexture({texture:this.field},m,{bytesPerRow:c.width*4},[c.width,c.height]);let[h,u]=Array.isArray(c.pitchMm)?c.pitchMm:[c.pitchMm,c.pitchMm],g=Math.max(l[2]-l[0],l[3]-l[1])/1e3,p=[Math.min(fp,Math.max(2,Math.ceil((l[2]-l[0])/h*up)+1)),Math.min(fp,Math.max(2,Math.ceil((l[3]-l[1])/u*up)+1))];return this.layer=e.layerId,this.sliceKey=e.key,this.boundsMm=l,this.base=e.z,this.height=g*a,this.grid=p,this.vertexCount=(p[0]-1)*(p[1]-1)*6,this.params={field:c,pitch:[h,u],range:s||[0,1]},this.computeGrid(),this.patches=Math.ceil((p[0]-1)/wt)*Math.ceil((p[1]-1)/wt),this.bindGroup=this.device.createBindGroup({layout:this.pipeline().getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:this.uniform}},{binding:1,resource:this.field.createView()},{binding:2,resource:this.mask.createView()},{binding:3,resource:this.sampler},{binding:4,resource:{buffer:this.analytic.palette}},{binding:5,resource:{buffer:this.points}}]}),this.renderer.invalidate?.(),!0}boundsOf(e){let s=this.analytic.slices.filter(n=>n.layerId===e.layerId&&(n.role===void 0||n.role==="copper")),r=(s.length?s:[e]).map(n=>n.bounds),a=.05;return[Math.min(...r.map(n=>n[0]))-a,Math.min(...r.map(n=>n[1]))-a,Math.max(...r.map(n=>n[2]))+a,Math.max(...r.map(n=>n[3]))+a]}renderMask(e,s,r,a){let{analytic:n,renderer:i,device:o}=this,c=n.extent,l=(c?.[0][2]??-.01)-.001,d=(c?.[1][2]??.01)+.001,f=KM(s,l,d),b=o.createTexture({label:"relief-pick",size:[r,a],format:"rg32uint",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),m=o.createTexture({label:"relief-pick-depth",size:[r,a],format:i.depthFormat,usage:GPUTextureUsage.RENDER_ATTACHMENT}),h={view:m.createView(),depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard"};i.stencil&&Object.assign(h,{stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"});let u=o.createCommandEncoder(),g=u.beginRenderPass({colorAttachments:[{view:b.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:h}),p=i.innerCopperMode;i.innerCopperMode="all";try{i.writeGlobals(f,0,0,0,0),i.stencil&&g.setStencilReference(1),n.encodeInto(g,null,new Set([e]),!0,{matrix:f,showBoard:!1})}finally{i.innerCopperMode=p}return g.end(),o.queue.submit([u.finish()]),m.destroy(),b}filterMask(e,s,r,a){let{device:n}=this,i=n.createTexture({label:"relief-mask",size:[s,r],format:"r8unorm",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),o=n.createBuffer({label:"relief-net",size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});n.queue.writeBuffer(o,0,new Uint32Array([a>>>0,0,0,0]));let c=this.netPipeline(),l=n.createBindGroup({layout:c.getBindGroupLayout(0),entries:[{binding:0,resource:e.createView()},{binding:1,resource:{buffer:this.analytic.netsBuffer}},{binding:2,resource:{buffer:o}}]}),d=n.createCommandEncoder(),f=d.beginRenderPass({colorAttachments:[{view:i.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}]});return f.setPipeline(c),f.setBindGroup(0,l),f.draw(3),f.end(),n.queue.submit([d.finish()]),o.destroy(),i}encode(e,s){return this.ready?(this.writeUniform(s),e.setPipeline(this.pipeline()),e.setBindGroup(0,this.bindGroup),e.setIndexBuffer(this.patchIndices(),"uint16"),e.drawIndexed(wt*wt*6,this.patches),1):0}writeUniform(e){let s=new Float32Array(this.scratch),r=new Uint32Array(this.scratch);s.set(e,0),s.set(this.boundsMm,16),s.set(this.params.field.originMm,20),s.set(this.params.pitch,22),r[24]=this.params.field.width,r[25]=this.params.field.height,r[26]=this.grid[0],r[27]=this.grid[1],s.set(this.params.range,28),s[30]=this.base,s[31]=this.height,s.set([.35,.45,.82,0],32),this.device.queue.writeBuffer(this.uniform,0,this.scratch)}worldBounds(){if(!this.ready)return null;let[e,s,r,a]=this.boundsMm;return[e/1e3,-a/1e3,this.base,r/1e3,-s/1e3,this.base+this.height]}release(){this.mask?.destroy(),this.field?.destroy(),this.points?.destroy(),this.points=null,this.mask=null,this.field=null,this.bindGroup=null,this.vertexCount=0,this.layer=null}destroy(){this.release(),this.uniform.destroy(),this.patchIndexBuffer?.destroy()}};var XM="PRSMSH01",$M="prism.sim.mesh-pack",YM=Object.freeze({size:"descending",min_angle:"ascending",cut_fraction:"ascending",slaved:"descending",pieces:"descending",indicator:"descending"});function bp(t){let e=t instanceof Uint8Array?t:new Uint8Array(t);if(e.length<8)return!1;for(let s=0;s<8;s+=1)if(e[s]!==XM.charCodeAt(s))return!1;return!0}async function JM(t){let e=t instanceof Uint8Array?t:new Uint8Array(t);if(bp(e))return e.buffer.slice(e.byteOffset,e.byteOffset+e.byteLength);let s=new Blob([e]).stream().pipeThrough(new DecompressionStream("deflate"));return new Response(s).arrayBuffer()}function QM(t){let e=new Uint8Array(t);if(!bp(e))throw new Error(`not a mesh pack (${JSON.stringify(new TextDecoder().decode(e.subarray(0,8)))})`);let s=new DataView(t).getUint32(8,!0),r=JSON.parse(new TextDecoder().decode(e.subarray(12,12+s)));if(r.schema!==$M)throw new Error(`unexpected schema ${r.schema}`);if(r.version!=="a0")throw new Error(`unsupported mesh pack version ${r.version}`);let a=Math.ceil((12+s)/8)*8,n=(x,E,A,T)=>{let R=Number(E?.offset);if(!Number.isInteger(R)||R<0||R%8)throw new Error(`${T}: offset ${E?.offset} is not 8-aligned`);let I=a+R+A*x.BYTES_PER_ELEMENT;if(I>t.byteLength)throw new Error(`${T}: runs past the data (${I} > ${t.byteLength})`);return new x(t,a+R,A)},i=Yr(r.nodes,"nodes"),o=r.triangles||!r.quads?Yr(r.triangles,"triangles"):0,c=r.quads?Yr(r.quads,"quads"):0,l=o+c,d=n(Int32Array,r.nodes,i*2,"nodes"),f=r.triangles?n(Uint32Array,r.triangles,o*3,"triangles"):new Uint32Array(0);ti(f,i,"triangles");let b=c?n(Uint32Array,r.quads,c*4,"quads"):new Uint32Array(0);ti(b,i,"quads");let m=(x,E)=>{if((x.dtype||"f32")!=="f32")throw new Error(`${E} ${x.name}: dtype ${x.dtype} is not f32`);return{name:String(x.name),unit:x.unit??"",values:n(Float32Array,x,l,`${E} ${x.name}`)}},h=(x,E)=>{let A=Yr(x.piece_vertices,`${E} piece_vertices`),T=Yr(x.piece_triangles,`${E} piece_triangles`),R={sliceKey:String(x.slice_key),netKey:x.net_key==null?"":String(x.net_key),vertices:n(Int32Array,x.piece_vertices,A*2,`${E} piece_vertices`),triangles:n(Uint32Array,x.piece_triangles,T*3,`${E} piece_triangles`),element:n(Uint32Array,x.piece_element,T,`${E} piece_element`),piece:x.piece_id?n(Uint32Array,x.piece_id,T,`${E} piece_id`):null,pieceCount:T,vertexCount:A};return ti(R.triangles,A,`${E} piece_triangles`),ti(R.element,l,`${E} piece_element`),Number.isFinite(Number(x.exact_area_nm2))&&(R.exactAreaNm2=Number(x.exact_area_nm2)),R.fields=(x.element_fields||[]).map(I=>m(I,`${E} element field`)),R.elementBase=0,R},u=(r.layers||[]).map((x,E)=>h(x,`layers[${E}] (${x.slice_key}, ${x.net_key})`)),g=r.domain?h({slice_key:"",net_key:"",...r.domain},"domain"):null,p=(r.element_fields||[]).map(x=>m(x,"element field")),y=new Uint32Array(l+1);for(let x=0;x<l;x+=1)y[x+1]=y[x]+(x<o?3:4);let v=new Uint32Array(f.length+b.length);v.set(f,0),v.set(b,f.length);let w=[...new Set(u.map(x=>x.sliceKey))];return{header:r,buffer:t,dataStart:a,nodes:d,triangles:f,quads:b,corners:v,cornerStart:y,nodeCount:i,triangleCount:o,quadCount:c,elementCount:l,group:r.group==null?null:String(r.group),edgeRanges:w.map(x=>({sliceKey:x,first:0,count:l})),layers:u,domain:g,fields:p,markers:(r.markers||[]).map(x=>({kind:String(x.kind??"marker"),id:x.id,x:Number(x.x)||0,y:Number(x.y)||0,radius:Number(x.radius)||0,sliceKeys:(x.slice_keys||[]).map(String),netKey:x.net_key==null?"":String(x.net_key)}))}}function Yr(t,e){let s=Number(t?.count);if(!Number.isInteger(s)||s<0)throw new Error(`${e}: count ${t?.count} is not a whole number`);return s}function ti(t,e,s){for(let r=0;r<t.length;r+=1)if(t[r]>=e)throw new Error(`${s}: index ${t[r]} at ${r} is out of range (${e})`)}async function gp(t){return QM(await JM(t))}function pp(t){let e=1/0,s=-1/0;for(let r=0;r<t.length;r+=1){let a=t[r];a<e&&(e=a),a>s&&(s=a)}return e<=s?[e,s]:null}function ZM(t){if(Number.isFinite(t.exactAreaNm2))return t.exactAreaNm2*1e-12;let{vertices:e,triangles:s}=t,r=0;for(let a=0;a+2<s.length;a+=3){let n=2*s[a],i=2*s[a+1],o=2*s[a+2];r+=Math.abs((e[i]-e[n])*(e[o+1]-e[n+1])-(e[o]-e[n])*(e[i+1]-e[n+1]))}return r*5e-13}function mp(t,e){let{header:s}=t;return{key:e,label:s.label??"",run:s.run??null,pass:s.pass??null,kind:s.kind??null,bundleSha256:s.bundle_sha256??null,producer:s.producer??null,nodes:t.nodeCount,elements:t.elementCount,pieceTriangles:t.layers.reduce((r,a)=>r+a.pieceCount,0),layers:t.layers.map(r=>({sliceKey:r.sliceKey,netKey:r.netKey,pieceTriangles:r.pieceCount,areaMm2:ZM(r),fields:(r.fields||[]).map(a=>a.name)})),group:t.group??null,quads:t.quadCount||0,domain:!!t.domain,fields:Jr(t),markers:t.markers.length,summary:s.summary??null}}function Vs(t,e){return t.fields.find(s=>s.name===e)||null}function yp(t,e,{count:s=20,order:r=null}={}){let a=Vs(t,e),n=(r||YM[e]||"descending")==="ascending",i=a?[{values:a.values,base:0,layer:null}]:rk(t,e).map(({layer:c,field:l})=>({values:l.values,base:c.elementBase||0,layer:t.layers.indexOf(c)}));if(!i.length)throw new Error(`the mesh pack has no element field ${e}`);let o=[];for(let c of i)for(let l=0;l<c.values.length;l+=1)Number.isFinite(c.values[l])&&o.push({index:c.base+l,value:c.values[l],...c.layer==null?{}:{layer:c.layer}});return o.sort(n?(c,l)=>c.value-l.value||c.index-l.index:(c,l)=>l.value-c.value||c.index-l.index),o.slice(0,Math.max(0,s))}function vp(t,e){return t?Number.isFinite(e)?t.hide==="above"?e<=t.value:e>=t.value:!1:!0}function wp(t,e){return Array.from(t.corners.subarray(t.cornerStart[e],t.cornerStart[e+1]))}function ek(t,e){return wp(t,e).map(s=>[t.nodes[s*2],t.nodes[s*2+1]])}function Rc(t,e){if(!(e>=0&&e<t.elementCount))return null;let s=ek(t,e),r={};for(let l of t.fields){let d=l.values[e];r[l.name]=Number.isFinite(d)?d:null}let a=[];for(let l of t.layers){let d=e-(l.elementBase||0);if(!l.fields?.length||d<0||d>=l.fields[0].values.length)continue;let f=Object.fromEntries(l.fields.map(b=>[b.name,Number.isFinite(b.values[d])?b.values[d]:null]));Object.values(f).some(b=>b!==null)&&a.push({sliceKey:l.sliceKey,netKey:l.netKey,fields:f})}let n=s.map(l=>l[0]),i=s.map(l=>l[1]),o=l=>l.reduce((d,f)=>d+f,0)/l.length/1e6,c=t.sources?.find(l=>e>=l.elementBase&&e<l.elementBase+l.elementCount);return{index:e,...c?{source:c.key,sourceIndex:e-c.elementBase}:{},nodes:wp(t,e),cornersMm:s.map(([l,d])=>[l/1e6,d/1e6]),centroidMm:[o(n),o(i)],boundsMm:[Math.min(...n)/1e6,Math.min(...i)/1e6,Math.max(...n)/1e6,Math.max(...i)/1e6],fields:r,...a.length?{layers:a}:{},units:Object.fromEntries(Jr(t).map(l=>[l.name,l.unit]))}}function _c(t,e,s,r,a,n){return(s-t)*(n-e)-(r-e)*(a-t)}function xp(t,e,s,r,a,n,i,o){let c=_c(t,e,s,r,i,o),l=_c(s,r,a,n,i,o),d=_c(a,n,t,e,i,o),f=c<0||l<0||d<0,b=c>0||l>0||d>0;return!(f&&b)}function tk(t,e,s,r){let a=1/0,n=1/0,i=-1/0,o=-1/0;for(let x=0;x<t.length;x+=2)t[x]<a&&(a=t[x]),t[x]>i&&(i=t[x]),t[x+1]<n&&(n=t[x+1]),t[x+1]>o&&(o=t[x+1]);if(!(a<=i)||!r)return{x0:0,y0:0,size:1,nx:0,ny:0,start:new Uint32Array(1),cells:new Uint32Array(0)};let c=Math.max(1,i-a),l=Math.max(1,o-n),d=Math.max(1,Math.sqrt(c*l*2/r)),f=Math.min(4096,Math.max(1,Math.ceil(c/d))),b=Math.min(4096,Math.max(1,Math.ceil(l/d))),m=c/f,h=l/b,u=new Int32Array(r*4),g=new Uint32Array(f*b+1),p=(x,E,A,T)=>Math.min(T-1,Math.max(0,Math.floor((x-E)/A)));for(let x=0;x<r;x+=1){let E=1/0,A=1/0,T=-1/0,R=-1/0;for(let P=s[x];P<s[x+1];P+=1){let O=t[e[P]*2],F=t[e[P]*2+1];O<E&&(E=O),O>T&&(T=O),F<A&&(A=F),F>R&&(R=F)}let I=p(E,a,m,f),N=p(T,a,m,f),C=p(A,n,h,b),_=p(R,n,h,b);u.set([I,N,C,_],x*4);for(let P=C;P<=_;P+=1)for(let O=I;O<=N;O+=1)g[P*f+O+1]+=1}for(let x=1;x<g.length;x+=1)g[x]+=g[x-1];let y=g.slice(),v=g.slice(0,f*b),w=new Uint32Array(y[f*b]);for(let x=0;x<r;x+=1){let[E,A,T,R]=u.subarray(x*4,x*4+4);for(let I=T;I<=R;I+=1)for(let N=E;N<=A;N+=1)w[v[I*f+N]++]=x}return{x0:a,y0:n,sx:m,sy:h,nx:f,ny:b,start:y,cells:w}}function Mp(t,e,s,r=null){t.grid??=tk(t.nodes,t.corners,t.cornerStart,t.elementCount);let{grid:a,nodes:n,corners:i,cornerStart:o}=t;if(!a.nx)return-1;let c=(e-a.x0)/a.sx,l=(s-a.y0)/a.sy;if(!(c>=0&&l>=0&&c<=a.nx&&l<=a.ny))return-1;let d=Math.min(a.ny-1,Math.floor(l))*a.nx+Math.min(a.nx-1,Math.floor(c));for(let f=a.start[d];f<a.start[d+1];f+=1){let b=a.cells[f],m=o[b],h=i[m]*2;for(let u=m+1;u+1<o[b+1];u+=1){let g=i[u]*2,p=i[u+1]*2;if(xp(n[h],n[h+1],n[g],n[g+1],n[p],n[p+1],e,s)&&(!r||r(b)))return b}}return-1}function sk(t,e){if(t.byElement)return t.byElement;let s=new Uint32Array(e+1);for(let n=0;n<t.pieceCount;n+=1)s[t.element[n]+1]+=1;for(let n=1;n<s.length;n+=1)s[n]+=s[n-1];let r=s.slice(0,e),a=new Uint32Array(t.pieceCount);for(let n=0;n<t.pieceCount;n+=1)a[r[t.element[n]]++]=n;return t.byElement={start:s,items:a},t.byElement}function kp(t,e,s,r,a){let{start:n,items:i}=sk(e,t.elementCount),o=e.vertices;for(let c=n[s];c<n[s+1];c+=1){let l=i[c],d=e.triangles[l*3]*2,f=e.triangles[l*3+1]*2,b=e.triangles[l*3+2]*2;if(xp(o[d],o[d+1],o[f],o[f+1],o[b],o[b+1],r,a))return{triangle:l,piece:e.piece?e.piece[l]:0}}return null}function Sp(t){let e=[];for(let s of[...t.layers.map(r=>r.sliceKey),...t.markers.flatMap(r=>r.sliceKeys)])e.includes(s)||e.push(s);return e}function Ep(t){return[...new Set(t.layers.map(e=>e.netKey))]}function Ap(t){if(t.length===1)return t[0].pack;let e=t.reduce((p,{pack:y})=>p+y.nodeCount,0),s=t.reduce((p,{pack:y})=>p+y.elementCount,0),r=t.reduce((p,{pack:y})=>p+y.corners.length,0),a=new Int32Array(e*2),n=new Uint32Array(r),i=new Uint32Array(s+1),o=[];for(let{pack:p}of t)for(let y of p.fields)o.some(v=>v.name===y.name)||o.push({name:y.name,unit:y.unit});let c=o.map(({name:p,unit:y})=>({name:p,unit:y,values:new Float32Array(s).fill(NaN)})),l=[],d=[],f=[],b=[],m=0,h=0,u=0;for(let{key:p,pack:y}of t){a.set(y.nodes,m*2);for(let v=0;v<y.corners.length;v+=1)n[u+v]=y.corners[v]+m;for(let v=0;v<y.elementCount;v+=1)i[h+v+1]=u+y.cornerStart[v+1];for(let v of y.fields)c.find(w=>w.name===v.name).values.set(v.values,h);for(let v of y.layers){let w=new Uint32Array(v.element.length);for(let x=0;x<w.length;x+=1)w[x]=v.element[x]+h;l.push({...v,element:w,elementBase:h+v.elementBase,byElement:void 0,source:p})}d.push(...y.markers);for(let v of y.edgeRanges)f.push({...v,first:v.first+h});b.push({key:p,elementBase:h,elementCount:y.elementCount}),m+=y.nodeCount,h+=y.elementCount,u+=y.corners.length}let g=t[0].pack;return{header:{...g.header,label:g.header.group?`group ${g.header.group}`:g.header.label},nodes:a,corners:n,cornerStart:i,nodeCount:e,elementCount:s,group:g.group,edgeRanges:f,layers:l,domain:null,fields:c,markers:d,sources:b}}function rk(t,e){return t.layers.map(s=>({layer:s,field:s.fields?.find(r=>r.name===e)||null})).filter(s=>s.field)}function Jr(t){let e=t.fields.map(s=>({name:s.name,unit:s.unit,scope:"element",range:pp(s.values)}));for(let s of t.layers)for(let r of s.fields||[]){let a=e.find(i=>i.name===r.name),n=pp(r.values);a?a.scope==="layer"&&n&&(a.range=a.range?[Math.min(a.range[0],n[0]),Math.max(a.range[1],n[1])]:n):e.push({name:r.name,unit:r.unit,scope:"layer",range:n})}return e}var ak=2e-6,nk=3e-6,Tp=3e38,si=4294967295,Ip=192,Cc=ct,Nc=48,ik=Object.freeze({edges:"copper",pieces:"layers",markers:!0,edgeWidth:1.25,edgeFadePx:3,edgeColor:"#14181d",edgeOpacity:.85,copperEdgeColor:"#7a3e0c",highlight:"#ff3b30",colorBy:null,colormap:xs.fieldColormap,range:null,threshold:null});function Hs(t){let e=String(t).replace(/^#/,"");if(!/^[0-9a-fA-F]{6}$/.test(e))throw new TypeError(`colour ${t} is not #rrggbb`);return[0,2,4].map(s=>Number.parseInt(e.slice(s,s+2),16)/255)}function _p(t={},e=ik,s=null){let r={...e,...t||{}};if(_r(r.colormap),Hs(r.edgeColor),Hs(r.highlight),Hs(r.copperEdgeColor),r.edges===!0&&(r.edges="copper"),r.edges===!1&&(r.edges="off"),!["off","copper","all"].includes(r.edges))throw new TypeError(`edges must be off, copper or all, not ${r.edges}`);if(!["layers","domain","none"].includes(r.pieces))throw new TypeError(`pieces must be layers, domain or none, not ${r.pieces}`);for(let a of["edgeWidth","edgeFadePx"]){if(!(Number(r[a])>=0&&Number(r[a])<=32))throw new RangeError(`${a} must be in [0, 32]`);r[a]=Number(r[a])}if(r.edgeOpacity=Math.min(1,Math.max(0,Number(r.edgeOpacity))),r.range!=null&&!(Array.isArray(r.range)&&r.range.length===2&&r.range.every(Number.isFinite)))throw new TypeError("range is [min, max] or null");if(r.threshold!=null){let{value:a,hide:n="below",field:i=null}=r.threshold;if(!Number.isFinite(Number(a)))throw new TypeError("threshold.value must be a number");if(n!=="below"&&n!=="above")throw new TypeError("threshold.hide is below or above");r.threshold={value:Number(a),hide:n,field:i??null}}if(s){for(let a of[r.colorBy,r.threshold&&(r.threshold.field??r.colorBy)])if(a&&!Jr(s).some(n=>n.name===a))throw new Error(`the mesh pack has no element field ${a}`);if(r.threshold&&!(r.threshold.field??r.colorBy))throw new Error("a threshold needs a field (threshold.field or colorBy)")}return r}function ok(t){let e=Cs[t%Cs.length],s=[.86,.87,.88];return e.map((r,a)=>r*.3+s[a]*.7)}function ck(t,e){let s=new Map;for(let r of t){let a=(e||[]).filter(d=>d.key===r&&(d.role===void 0||d.role==="copper"));if(!a.length)continue;let n=a[0],i=!!n.bottom,o=i?-1:1,c=i?n.zBottom??Math.min(...a.map(d=>d.z)):n.zTop??Math.max(...a.map(d=>d.z)),l=0;if(n.outer)for(let d of e)(d.role==="mask"||d.role==="paste"||d.role==="silk")&&!!d.faceDown===i&&(l=Math.max(l,o*(d.z-c)));s.set(r,{layerId:Number(n.layerId),face:c,sign:o,coat:l})}return s}var lk=`
struct View {
  matrix: mat4x4f,
  viewport: vec2f,
  edgeWidth: f32,
  fadePx: f32,
  edgeColor: vec4f,
  highlight: vec4f,
  range: vec2f,
  threshold: f32,
  selected: u32,
  colorMode: u32,
  thresholdMode: u32,
  // Where each mesh value list starts in \`values\`: the colour field, the threshold's, the piece vertices'.
  colorBase: u32,
  limitBase: u32,
  vertexBase: u32,
  // 1 when the threshold reads a per-layer field (each place's limitBase), not a mesh one.
  limitLayer: u32,
  // 0 no edges, 1 on copper (drawn in the piece pass, inside the pieces), 2 the whole mesh.
  edgeMode: u32,
  // Where the elements' corners and the nodes start in \`elementData\` (corner rows first).
  cornersBase: u32,
  copperEdge: vec4f,
  nodesBase: u32,
  pad1: u32,
  pad2: u32,
  pad3: u32,
};
// Per slice (edges, markers) and per layer (pieces): heights with the
// stackup offset in, whether it is shown, the pieces' tint, and for a layer
// where its own per-element values start (NONE: none) and the first element
// they index from (a merged group's layer covers its pack's elements only).
struct Place { zPiece: f32, zEdge: f32, shown: f32, tint: vec4f, colorBase: u32, limitBase: u32, elementBase: u32, fill: u32 };

@group(0) @binding(0) var<uniform> view: View;
// The colour ramp (PALETTE entries), then two entries a place.
@group(0) @binding(1) var<storage, read> table: array<vec4f>;
// Value lists end to end (see the bases in View): one float an element for
// colouring and for the threshold, and one a piece vertex (colorMode 2), the
// slot solved fields will fill (spec 11 \xA74, \`layers[].piece_fields\`).
@group(0) @binding(2) var<storage, read> values: array<f32>;
@group(0) @binding(3) var<storage, read> points: array<vec2i>;
@group(0) @binding(4) var<storage, read> corners: array<u32>;
@group(0) @binding(5) var<storage, read> owners: array<u32>;
@group(0) @binding(6) var<storage, read> markers: array<vec4f>;
// Each element's corner rows (E + 1 starts), its corner nodes, then the nodes (x, y as i32 bits).
@group(0) @binding(7) var<storage, read> elementData: array<u32>;

const PALETTE = ${Cc}u;

const NONE = 0xffffffffu;

fn placeAt(index: u32) -> Place {
  let low = table[PALETTE + index * 3u];
  let bases = bitcast<vec4u>(table[PALETTE + index * 3u + 2u]);
  return Place(low.x, low.y, low.z, table[PALETTE + index * 3u + 1u], bases.x, bases.y, bases.z, bases.w);
}

/** A layer's own value for an element (\xA75 \`layers[].element_fields\`), or absent. */
fn layerValue(base: u32, at: Place, element: u32) -> f32 {
  if (base == NONE) { return ABSENT; }
  return values[base + element - at.elementBase];
}

fn colorValue(element: u32) -> f32 { return values[view.colorBase + element]; }
fn limitValue(element: u32) -> f32 { return values[view.limitBase + element]; }
fn vertexValue(vertex: u32) -> f32 { return values[view.vertexBase + vertex]; }

const ABSENT = 3e38;
const OFF = vec4f(2.0, 2.0, 2.0, 1.0);

fn present(value: f32) -> bool { return value < 1e38; }

fn passes(value: f32) -> bool {
  if (!present(value)) { return false; }
  if (view.thresholdMode == 1u) { return value >= view.threshold; }
  return value <= view.threshold;
}

/** Whether an element shows: a threshold on a mesh field hides it everywhere. */
fn kept(element: u32) -> bool {
  if (view.thresholdMode == 0u || view.limitLayer == 1u) { return true; }
  return passes(limitValue(element));
}

/** Whether a piece shows: its element is kept, and a threshold on a per-layer field keeps it on its layer. */
fn keptOn(element: u32, at: Place) -> bool {
  if (view.thresholdMode == 0u) { return true; }
  if (view.limitLayer == 1u) { return passes(layerValue(at.limitBase, at, element)); }
  return kept(element);
}

fn ramp(value: f32) -> vec3f {
  let t = clamp((value - view.range.x) / max(view.range.y - view.range.x, 1e-30), 0.0, 1.0) * ${ct-1}.0;
  let i = u32(floor(t));
  let j = min(i + 1u, ${ct-1}u);
  return mix(table[i].rgb, table[j].rgb, t - floor(t));
}

fn place(point: vec2i, z: f32) -> vec4f {
  // Board nanometres (Y down) to world metres (Y up), as the analytic copper.
  return view.matrix * vec4f(f32(point.x) * 1e-9, -f32(point.y) * 1e-9, z, 1.0);
}

struct EdgeOut {
  @builtin(position) position: vec4f,
  @location(0) bary: vec3f,
  @location(1) @interpolate(flat) element: u32,
  @location(2) @interpolate(flat) outline: u32,
};

// Elements are drawn as outline triangles: a triangle as itself, a quad as
// two halves. Each carries its element (low 29 bits) and which of its sides
// are the element's outline (bit k: the side opposite corner k), so a quad's
// diagonal is never drawn.
@vertex fn vs_element(@builtin(vertex_index) vertex: u32, @builtin(instance_index) slot: u32) -> EdgeOut {
  let owner = owners[vertex / 3u];
  let element = owner & 0x1fffffffu;
  let corner = vertex % 3u;
  var out: EdgeOut;
  out.element = element;
  out.outline = owner >> 29u;
  out.bary = vec3f(f32(corner == 0u), f32(corner == 1u), f32(corner == 2u));
  let at = placeAt(slot);
  if (at.shown < 0.5 || !kept(element)) {
    out.position = OFF;
    return out;
  }
  out.position = place(points[corners[vertex]], at.zEdge);
  return out;
}

@fragment fn fs_element(input: EdgeOut) -> @location(0) vec4f {
  let width = fwidth(input.bary);
  let inner = vec3f(f32((input.outline & 1u) == 0u), f32((input.outline & 2u) == 0u), f32((input.outline & 4u) == 0u));
  let distance = input.bary / max(width, vec3f(1e-7)) + inner * 1e9;
  let nearest = min(distance.x, min(distance.y, distance.z));
  // About the element's smallest height, in pixels.
  let across = 1.0 / max(width.x, max(width.y, width.z));
  let selected = input.element == view.selected;
  let half = select(0.5 * view.edgeWidth, 1.25 * view.edgeWidth + 0.75, selected);
  let line = 1.0 - smoothstep(half - 0.5, half + 0.5, nearest);
  let fade = select(smoothstep(view.fadePx, 2.5 * view.fadePx, across), 1.0, selected);
  let edge = select(view.edgeColor, view.highlight, selected);
  let edgeAlpha = line * fade * edge.a;
  var fill = vec4f(0.0);
  if (view.colorMode == 1u) {
    let value = colorValue(input.element);
    if (present(value)) { fill = vec4f(ramp(value), 0.35); }
  }
  if (selected) { fill = vec4f(view.highlight.rgb, max(fill.a, 0.3)); }
  let alpha = edgeAlpha + fill.a * (1.0 - edgeAlpha);
  if (alpha < 0.004) { discard; }
  return vec4f((edge.rgb * edgeAlpha + fill.rgb * fill.a * (1.0 - edgeAlpha)) / alpha, alpha);
}

struct PieceOut {
  @builtin(position) position: vec4f,
  @location(0) @interpolate(flat) element: u32,
  @location(1) @interpolate(flat) layer: u32,
  @location(2) value: f32,
  // The piece triangle's barycentrics, for its copper-boundary sides.
  @location(3) bary: vec3f,
  // Signed distances (nm) to the owning element's sides (a triangle's fourth repeats its first):
  // affine across the piece, so interpolation keeps them exact.
  @location(4) sides: vec4f,
  @location(5) @interpolate(flat) outline: u32,
  @location(6) @interpolate(flat) heightNm: f32,
};

fn nodeAt(node: u32) -> vec2i {
  let at = view.nodesBase + node * 2u;
  return vec2i(bitcast<i32>(elementData[at]), bitcast<i32>(elementData[at + 1u]));
}

// Distance (nm) from p to the line through a and b, from differences, so it
// stays exact to a nanometre for points near the element.
fn sideDistance(p: vec2i, a: vec2i, b: vec2i) -> f32 {
  let d = vec2f(p - a);
  let e = vec2f(b - a);
  return (d.x * e.y - d.y * e.x) / max(length(e), 1.0);
}

@vertex fn vs_piece(@builtin(vertex_index) vertex: u32, @builtin(instance_index) layer: u32) -> PieceOut {
  let owner = owners[vertex / 3u];
  let element = owner & 0x1fffffffu;
  let corner = vertex % 3u;
  var out: PieceOut;
  out.element = element;
  out.layer = layer;
  out.outline = owner >> 29u;
  out.bary = vec3f(f32(corner == 0u), f32(corner == 1u), f32(corner == 2u));
  let at = placeAt(layer);
  if (at.shown < 0.5 || !keptOn(element, at)) {
    out.position = OFF;
    return out;
  }
  let point = corners[vertex];
  let p = points[point];
  out.position = place(p, at.zPiece);
  // Interpolated across the piece triangle: one value an element (the mesh's,
  // or this layer's own), or one a piece vertex.
  var value = colorValue(element);
  if (view.colorMode == 2u) { value = vertexValue(point); }
  if (view.colorMode == 3u) { value = layerValue(at.colorBase, at, element); }
  out.value = value;
  // The element's sides, for its edges drawn on this copper only.
  let first = elementData[element];
  let count = elementData[element + 1u] - first;
  let c0 = nodeAt(elementData[view.cornersBase + first]);
  let c1 = nodeAt(elementData[view.cornersBase + first + 1u]);
  let c2 = nodeAt(elementData[view.cornersBase + first + 2u]);
  var c3 = c0;
  if (count > 3u) { c3 = nodeAt(elementData[view.cornersBase + first + 3u]); }
  let last = select(c2, c3, count > 3u);
  out.sides = vec4f(sideDistance(p, c0, c1), sideDistance(p, c1, c2), sideDistance(p, c2, select(c0, c3, count > 3u)), sideDistance(p, last, c0));
  // About the element's smallest height: twice its area over its longest side.
  let span = max(max(length(vec2f(c1 - c0)), length(vec2f(c2 - c1))), max(length(vec2f(last - c2)), length(vec2f(c0 - last))));
  let area = abs(sideDistance(c2, c0, c1)) * length(vec2f(c1 - c0)) * select(0.5, 1.0, count > 3u);
  out.heightNm = 2.0 * area / max(span, 1.0);
  return out;
}

@fragment fn fs_piece(input: PieceOut) -> @location(0) vec4f {
  // Derivatives first, in uniform control flow.
  let sideWidth = fwidth(input.sides);
  let baryWidth = fwidth(input.bary);
  let at = placeAt(input.layer);
  let selected = input.element == view.selected;
  var color = at.tint.rgb;
  if (view.colorMode != 0u && present(input.value)) { color = ramp(input.value); }
  if (selected) { color = mix(color, view.highlight.rgb, 0.45); }
  var alpha = select(0.0, 1.0, at.fill == 1u);
  if (view.edgeMode != 0u) {
    // The copper's own boundary, where it cuts the element: heavier, in its own tone.
    let open = vec3f(f32((input.outline & 1u) == 0u), f32((input.outline & 2u) == 0u), f32((input.outline & 4u) == 0u));
    let toCopper = min(min(input.bary.x / max(baryWidth.x, 1e-7) + open.x * 1e9, input.bary.y / max(baryWidth.y, 1e-7) + open.y * 1e9), input.bary.z / max(baryWidth.z, 1e-7) + open.z * 1e9);
    let copperLine = (1.0 - smoothstep(0.75 * view.edgeWidth - 0.5, 0.75 * view.edgeWidth + 0.5, toCopper)) * view.copperEdge.a;
    color = mix(color, view.copperEdge.rgb, copperLine);
    alpha = max(alpha, copperLine);
  }
  if (view.edgeMode == 1u) {
    // The element's sides, only where this layer has copper (this fragment is in a piece).
    let px = abs(input.sides) / max(sideWidth, vec4f(1e-6));
    let nearest = min(min(px.x, px.y), min(px.z, px.w));
    let across = input.heightNm / max(max(sideWidth.x, sideWidth.y), 1e-6);
    let half = select(0.5 * view.edgeWidth, 1.25 * view.edgeWidth + 0.75, selected);
    let fade = select(smoothstep(view.fadePx, 2.5 * view.fadePx, across), 1.0, selected);
    let edge = select(view.edgeColor, view.highlight, selected);
    let line = (1.0 - smoothstep(half - 0.5, half + 0.5, nearest)) * fade * edge.a;
    color = mix(color, edge.rgb, line);
    alpha = max(alpha, line);
  }
  if (alpha < 0.004) { discard; }
  return vec4f(color, alpha);
}

struct RingOut {
  @builtin(position) position: vec4f,
  @location(0) local: vec2f,
  @location(1) @interpolate(flat) radius: f32,
};

// One ring a marker and slice: x, y (world metres), radius (metres), slot.
@vertex fn vs_marker(@builtin(vertex_index) vertex: u32, @builtin(instance_index) index: u32) -> RingOut {
  let marker = markers[index];
  let at = placeAt(u32(marker.w));
  var out: RingOut;
  if (at.shown < 0.5) {
    out.position = OFF;
    return out;
  }
  var quad = array<vec2f, 6>(vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0), vec2f(-1.0, -1.0), vec2f(1.0, 1.0), vec2f(-1.0, 1.0));
  let corner = quad[vertex];
  // Pixels a metre on the board's plane here, so the ring is at least a few
  // pixels across; drawn in the plane, so it meets the copper's depth as it does.
  let centre = view.matrix * vec4f(marker.x, marker.y, at.zEdge, 1.0);
  let side = view.matrix * vec4f(marker.x + 1e-4, marker.y, at.zEdge, 1.0);
  let perMetre = max(length((side.xy / side.w - centre.xy / centre.w) * 0.5 * view.viewport) / 1e-4, 1e-3);
  let radius = max(marker.z * perMetre, 6.0);
  let reach = radius + 2.0;
  out.position = view.matrix * vec4f(marker.x + corner.x * reach / perMetre, marker.y + corner.y * reach / perMetre, at.zEdge, 1.0);
  out.local = corner * reach;
  out.radius = radius;
  return out;
}

@fragment fn fs_marker(input: RingOut) -> @location(0) vec4f {
  let off = abs(length(input.local) - input.radius);
  let alpha = 1.0 - smoothstep(0.75, 1.75, off);
  if (alpha < 0.01) { discard; }
  return vec4f(1.0, 0.55, 0.08, alpha);
}
`,dk={color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}},ri=class{constructor(e){this.renderer=e,this.device=e.device,this.pack=null,this.style=_p(),this.selected=-1,this.viewScratch=new ArrayBuffer(Ip),this.view=this.device.createBuffer({label:"mesh-view",size:Ip,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.empty=this.storage(new Float32Array([Tp,0,0,0]),"mesh-empty"),this.buffers=[],this.values=null,this.paletteData=Ds(this.style.colormap,ct)}get shown(){return!!this.pack}storage(e,s){let r=this.device.createBuffer({label:s,size:Math.max(16,Math.ceil(e.byteLength/4)*4),usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});return e.byteLength&&this.device.queue.writeBuffer(r,0,e.buffer,e.byteOffset,e.byteLength),r}pipelines(){if(this.compiled)return this.compiled;let{device:e,renderer:s}=this,r=Array.from({length:8},(o,c)=>({binding:c,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:c===0?"uniform":"read-only-storage"}}));this.layout=e.createBindGroupLayout({label:"mesh",entries:r});let a=e.createPipelineLayout({bindGroupLayouts:[this.layout]}),n=e.createShaderModule({label:"mesh",code:lk}),i=(o,c,l,{blend:d=!1,depthWrite:f=!1}={})=>e.createRenderPipeline({label:`mesh-${o}`,layout:a,vertex:{module:n,entryPoint:c},fragment:{module:n,entryPoint:l,targets:[{format:s.format,...d?{blend:dk}:{}}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:s.depthFormat,depthWriteEnabled:f,depthCompare:"greater-equal"},multisample:{count:s.sampleCount||1}});return this.compiled={pieces:i("pieces","vs_piece","fs_piece",{blend:!0,depthWrite:!0}),elements:i("elements","vs_element","fs_element",{blend:!0}),markers:i("markers","vs_marker","fs_marker",{blend:!0})},this.compiled}setPack(e){if(e===this.pack)return;if(this.release(),this.pack=e||null,this.selected=-1,!e){this.renderer.invalidate?.();return}this.slices=Sp(e);let s=Ep(e),r=u=>(this.buffers.push(u),u);this.nodes=r(this.storage(e.nodes,"mesh-nodes"));let a=new Uint32Array(e.cornerStart.length+e.corners.length+e.nodes.length);a.set(e.cornerStart,0),a.set(e.corners,e.cornerStart.length),a.set(new Uint32Array(e.nodes.buffer,e.nodes.byteOffset,e.nodes.length),e.cornerStart.length+e.corners.length),this.elementBases={corners:e.cornerStart.length,nodes:e.cornerStart.length+e.corners.length},this.elementData=r(this.storage(a,"mesh-element-data"));let n=uk(e);this.outlineStart=n.start,this.outlineCorners=r(this.storage(n.corners,"mesh-outline-corners")),this.outlineOwners=r(this.storage(n.owners,"mesh-outline-owners")),this.edgeRanges=e.edgeRanges.map(u=>({slot:this.slices.indexOf(u.sliceKey),first:n.start[u.first]*3,count:(n.start[u.first+u.count]-n.start[u.first])*3}));let i=e.layers.map(u=>({...u,tint:ok(s.indexOf(u.netKey))}));if(e.domain)for(let u of this.slices)i.push({...e.domain,sliceKey:u,tint:[.78,.79,.8],domain:!0});let o=i.reduce((u,g)=>u+g.vertices.length,0),c=i.reduce((u,g)=>u+g.triangles.length,0),l=new Int32Array(o),d=new Uint32Array(c),f=new Uint32Array(c/3);this.layers=[];let b=0,m=0;for(let u of i){l.set(u.vertices,b);let g=b/2;for(let y=0;y<u.triangles.length;y+=1)d[m+y]=u.triangles[y]+g;let p=fk(u,e);for(let y=0;y<u.element.length;y+=1)f[m/3+y]=(u.element[y]|p[y]<<29)>>>0;this.layers.push({sliceKey:u.sliceKey,tint:u.tint,domain:!!u.domain,fields:u.domain?[]:u.fields||[],elementBase:u.elementBase||0,first:m,count:u.triangles.length}),b+=u.vertices.length,m+=u.triangles.length}this.pieceVertices=r(this.storage(l,"mesh-piece-vertices")),this.pieceTriangles=r(this.storage(d,"mesh-piece-triangles")),this.pieceOwners=r(this.storage(f,"mesh-piece-owners"));let h=[];for(let u of e.markers)for(let g of u.sliceKeys)h.push(u.x*1e-9,-u.y*1e-9,u.radius*1e-9,this.slices.indexOf(g));this.ringCount=h.length/4,this.rings=r(this.storage(Float32Array.from(h),"mesh-markers")),this.placeCount=this.slices.length+this.layers.length,this.placeData=new Float32Array(this.placeCount*(Nc/4)),this.placeWords=new Uint32Array(this.placeData.buffer),this.table=r(this.device.createBuffer({label:"mesh-table",size:Cc*16+Math.max(Nc,this.placeData.byteLength),usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})),this.writePalette(),this.placements=null,this.placementsFor=null,this.bindGroups=null,this.applyStyle()}setStyle(e){let s=_p(e,this.style,this.pack),r=s.colormap!==this.style.colormap;return this.style=s,r&&this.writePalette(),this.applyStyle(),this.style}setSelection(e){this.selected=Number.isInteger(e)&&e>=0?e:-1,this.renderer.invalidate?.()}writePalette(){this.paletteData=Ds(this.style.colormap,ct),this.table&&this.device.queue.writeBuffer(this.table,0,this.paletteData),this.renderer.invalidate?.()}valuesBuffer(){let{pack:e}=this;if(!this.style.colorBy&&!this.style.threshold)return this.values?.buffer||this.empty;if(this.values)return this.values.buffer;let s=[...e.fields.map(o=>({field:o,layer:null})),...this.layers.flatMap(o=>o.fields.map(c=>({field:c,layer:o})))],r=s.reduce((o,{field:c})=>o+c.values.length,0),a=new Float32Array(r+4).fill(Tp),n=new Map,i=0;for(let{field:o,layer:c}of s){for(let l=0;l<o.values.length;l+=1)Number.isFinite(o.values[l])&&(a[i+l]=o.values[l]);n.set(c?`${this.layers.indexOf(c)}:${o.name}`:o.name,i),i+=o.values.length}return this.values={buffer:this.storage(a,"mesh-values"),bases:n,vertexBase:r},this.values.buffer}fieldBase(e){return(e&&this.values?.bases.get(e))??this.values?.vertexBase??0}layerBase(e,s){return(s?this.values?.bases.get(`${e}:${s}`):void 0)??si}scopeOf(e){return!e||!this.pack?null:Vs(this.pack,e)?"element":"layer"}colorRange(){let{colorBy:e,range:s}=this.style;return!e||!this.pack?[0,1]:s||Jr(this.pack).find(r=>r.name===e)?.range||[0,1]}thresholdField(){let{threshold:e,colorBy:s}=this.style;return e?e.field??s:null}applyStyle(){if(!this.pack)return;this.pipelines();let e=this.valuesBuffer();if(this.bindGroups?.values===e){this.renderer.invalidate?.();return}let s=(r,a,n)=>this.device.createBindGroup({layout:this.layout,entries:[this.view,this.table,e,r,a,n,this.rings,this.elementData].map((i,o)=>({binding:o,resource:{buffer:i}}))});this.bindGroups={elements:s(this.nodes,this.outlineCorners,this.outlineOwners),pieces:s(this.pieceVertices,this.pieceTriangles,this.pieceOwners),values:e},this.renderer.invalidate?.()}slicePlacements(){let e=this.renderer.analytic?.slices||null;return this.placementsFor!==e&&(this.placements=ck(this.slices,e),this.placementsFor=e),this.placements}unmatchedSlices(){if(!this.pack)return[];let e=this.slicePlacements();return this.slices.filter(s=>!e.has(s))}sliceZ(e,s,r=!0){let a=this.slicePlacements().get(e);if(!a)return null;let n=s?.[a.layerId]||0;return a.face+n+a.sign*(a.coat+(r?nk:ak))}sliceShown(e,s){let r=this.slicePlacements().get(e);return!!r&&(!s||s.has(r.layerId))}encode(e,s,r,a){if(!this.pack||!this.bindGroups)return{draws:0,triangles:0};let n=this.pipelines(),{style:i}=this,o=this.placeData,c=this.placeWords,l=Nc/4,d=new Set,f=(E,A,T,R,I,N)=>{let C=E*l;o.set([A??0,T??0,R?1:0,0],C),o.set(I,C+4),c.set(N,C+8)};this.slices.forEach((E,A)=>{let T=this.sliceShown(E,a);f(A,this.sliceZ(E,r,!1),this.sliceZ(E,r,!0),T,[0,0,0,0],[si,si,0,0]),T&&d.add(A)});let b=this.scopeOf(i.colorBy)==="layer"?i.colorBy:null,m=this.scopeOf(this.thresholdField())==="layer"?this.thresholdField():null,h=[],u=i.pieces==="none"?"layers":i.pieces,g=i.pieces!=="none",p=g||i.edges!=="off";this.layers.forEach((E,A)=>{let T=this.slices.length+A,R=p&&u===(E.domain?"domain":"layers")&&this.sliceShown(E.sliceKey,a);f(T,this.sliceZ(E.sliceKey,r,!1),0,R,[...E.tint,1],[this.layerBase(A,b),this.layerBase(A,m),E.elementBase,g?1:0]),R&&E.count&&h.push({slot:T,layer:E})}),this.device.queue.writeBuffer(this.table,Cc*16,o),this.writeView(s,{colorLayer:b,limitLayer:m});let y=0,v=0;if(h.length){e.setPipeline(n.pieces),e.setBindGroup(0,this.bindGroups.pieces);for(let{slot:E,layer:A}of h)e.draw(A.count,1,A.first,E),y+=1,v+=A.count/3}let w=i.edges==="all"?this.edgeRanges.filter(E=>d.has(E.slot)&&E.count):[],x=this.selected;if(i.edges!=="all"&&x>=0&&x<this.pack.elementCount){let E=this.outlineStart[x]*3,A=(this.outlineStart[x+1]-this.outlineStart[x])*3;w=this.pack.edgeRanges.filter(R=>x>=R.first&&x<R.first+R.count).map(R=>({slot:this.slices.indexOf(R.sliceKey),first:E,count:A})).filter(R=>d.has(R.slot))}if(w.length){e.setPipeline(n.elements),e.setBindGroup(0,this.bindGroups.elements);for(let E of w)e.draw(E.count,1,E.first,E.slot),y+=1,v+=E.count/3}return i.markers&&this.ringCount&&d.size&&(e.setPipeline(n.markers),e.setBindGroup(0,this.bindGroups.elements),e.draw(6,this.ringCount),y+=1,v+=this.ringCount*2),{draws:y,triangles:v}}writeView(e,{colorLayer:s=null,limitLayer:r=null}={}){let a=new Float32Array(this.viewScratch),n=new Uint32Array(this.viewScratch),{style:i}=this;a.fill(0),a.set(e,0),a.set([this.renderer.canvas?.width||1,this.renderer.canvas?.height||1],16),a[18]=i.edgeWidth,a[19]=i.edgeFadePx,a.set([...Hs(i.edgeColor),i.edgeOpacity],20),a.set([...Hs(i.highlight),1],24),a.set(this.colorRange(),28),a[30]=i.threshold?.value??0,n[31]=this.selected>=0?this.selected:si,n[32]=i.colorBy?s?3:1:0,n[33]=i.threshold?i.threshold.hide==="above"?2:1:0,n[34]=this.fieldBase(s?null:i.colorBy),n[35]=this.fieldBase(r?null:this.thresholdField()),n[36]=this.values?.vertexBase??0,n[37]=r?1:0,n[38]={off:0,copper:1,all:2}[i.edges],n[39]=this.elementBases?.corners??0,a.set([...Hs(i.copperEdgeColor),.95],40),n[44]=this.elementBases?.nodes??0,this.device.queue.writeBuffer(this.view,0,this.viewScratch)}gpuMemoryBytes(){if(!this.pack)return 0;let e=this.view.size+(this.values?.buffer.size||0);for(let s of this.buffers)e+=s.size;return e}release(){for(let e of this.buffers)e.destroy();this.values?.buffer.destroy(),this.values=null,this.buffers=[],this.table=null,this.bindGroups=null,this.pack=null}destroy(){this.release(),this.view.destroy(),this.empty.destroy()}};function uk(t){let{corners:e,cornerStart:s,elementCount:r}=t,a=new Uint32Array(r+1);for(let c=0;c<r;c+=1)a[c+1]=a[c]+(s[c+1]-s[c]-2);let n=a[r],i=new Uint32Array(n*3),o=new Uint32Array(n);for(let c=0;c<r;c+=1){let l=s[c],d=s[c+1]-l,f=a[c];if(d===3){i.set(e.subarray(l,l+3),f*3),o[f]=(c|7<<29)>>>0;continue}let[b,m,h,u]=e.subarray(l,l+4);i.set([b,m,h],f*3),o[f]=(c|5<<29)>>>0,f+=1,i.set([b,h,u],f*3),o[f]=(c|3<<29)>>>0}return{start:a,corners:i,owners:o}}function fk(t,e){let{vertices:s,triangles:r,element:a}=t,n=r.length/3,i=new Int32Array(s.length/2),o=new Map;for(let b=0;b<i.length;b+=1){let m=`${s[b*2]},${s[b*2+1]}`,h=o.get(m);h===void 0&&o.set(m,h=o.size),i[b]=h}let c=o.size+1,l=(b,m)=>i[b]<i[m]?i[b]*c+i[m]:i[m]*c+i[b],d=new Map;for(let b=0;b<n;b+=1)for(let m=0;m<3;m+=1){let h=l(r[b*3+(m+1)%3],r[b*3+(m+2)%3]);d.set(h,(d.get(h)||0)+1)}let f=new Uint8Array(n);for(let b=0;b<n;b+=1){let m=a[b];for(let h=0;h<3;h+=1){let u=r[b*3+(h+1)%3],g=r[b*3+(h+2)%3];d.get(l(u,g))===1&&(hk(e,m,s[u*2],s[u*2+1],s[g*2],s[g*2+1])||(f[b]|=1<<h))}}return f}function hk(t,e,s,r,a,n){let i=t.cornerStart[e],o=t.cornerStart[e+1]-i;for(let c=0;c<o;c+=1){let l=t.corners[i+c]*2,d=t.corners[i+(c+1)%o]*2,[f,b,m,h]=[t.nodes[l],t.nodes[l+1],t.nodes[d],t.nodes[d+1]],u=Math.hypot(m-f,h-b)||1,g=(p,y)=>Math.abs((m-f)*(y-b)-(h-b)*(p-f))/u;if(g(s,r)<=2&&g(a,n)<=2)return!0}return!1}function Rp(t){let e=new Map,s=null,r={},a=-1,n=null,i=u=>{let g=e.get(u);return g?.group?[...e].filter(([,p])=>p.group===g.group).map(([p,y])=>({key:p,pack:y})):[{key:u,pack:g}]},o=()=>{let u=t.renderer();return u?(u.meshOverlay??=new ri(u),u.meshOverlay):null},c=()=>s?n:null,l=u=>{let g=e.get(u);if(!g)return null;let p=mp(g,u),y=o(),v=g.group?i(u).map(E=>E.key):null,w=u===s||!!(s&&v?.includes(s)),x=w&&y?.pack?Object.fromEntries([...y.slicePlacements()].map(([E,A])=>[E,A.layerId])):null;return{...p,groupMembers:v,shown:w,sliceLayers:x,unmatchedSlices:u===s&&y?y.unmatchedSlices():null}},d=()=>{let u=o(),g=c();if(!u||!g)return[];let p=t.visibleLayers();return u.slices.filter(y=>u.sliceShown(y,p))},f=u=>{let g=o(),p=g?.style.threshold,y=g?.thresholdField();if(!p||!y||!Vs(u,y))return null;let v=Vs(u,y).values;return w=>vp(p,v[w])},b=(u,g,p=null)=>{let y=Rc(u,g);return y?{pack:s,...y,...p?{sliceKey:p}:{}}:null},m=u=>{a=Number.isInteger(u)?u:-1,o()?.setSelection(a)},h=u=>{let g=o();if(s=u!=null&&e.has(String(u))?String(u):null,a=-1,n=s?Ap(i(s)):null,!g)return s?l(s):null;if(g.setPack(c()),s)try{g.setStyle(r)}catch{r={},g.setStyle({colorBy:null,threshold:null,range:null})}return s?l(s):null};return{async loadMeshPack(u,{key:g=null}={}){let p=await gp(u instanceof Uint8Array?u:new Uint8Array(u)),y=String(g??(p.header.label||`mesh ${e.size+1}`));e.set(y,p);let v=s&&p.group&&e.get(s)?.group===p.group;return(y===s||v)&&h(s),l(y)},meshPacks(){return[...e.keys()].map(l)},setMeshPack:h,setMeshStyle(u){r={...r,...u||{}};let g=o();return!g||!c()?{...r}:g.setStyle(u||{})},setMeshSelection:m,meshElement(u){let g=c();return g?b(g,Number(u)):null},meshElementAt(u,g){let p=c(),y=o(),v=p&&y?t.worldRay(u,g):null;if(!v||Math.abs(v.direction[2])<1e-12)return null;let w=t.layerOffsets(),x=d().map(A=>({key:A,t:(y.sliceZ(A,w)-v.origin[2])/v.direction[2]})).filter(A=>A.t>0).sort((A,T)=>A.t-T.t),E=f(p);for(let{key:A,t:T}of x){let R=(v.origin[0]+T*v.direction[0])*1e9,I=-(v.origin[1]+T*v.direction[1])*1e9,N=p.edgeRanges.filter(O=>O.sliceKey===A),_=Mp(p,R,I,O=>N.some(F=>O>=F.first&&O<F.first+F.count)&&(!E||E(O)));if(_<0)continue;let P=p.layers.filter(O=>O.sliceKey===A).map(O=>({layer:O,hit:kp(p,O,_,R,I)})).filter(O=>O.hit).map(({layer:O,hit:F})=>({netKey:O.netKey,piece:F.piece,...O.fields?.length?{fields:Object.fromEntries(O.fields.map(G=>{let W=G.values[_-(O.elementBase||0)];return[G.name,Number.isFinite(W)?W:null]}))}:{}}));return{...b(p,_,A),pointMm:[R/1e6,I/1e6],copper:P}}return null},meshWorst({field:u,count:g=20,order:p=null}={}){let y=c();return y?yp(y,u,{count:g,order:p}):[]},frameMeshElement(u,{context:g=8,spanMm:p=null}={}){let y=c(),v=o(),w=y?Rc(y,Number(u)):null,x=y?y.edgeRanges.filter(F=>Number(u)>=F.first&&Number(u)<F.first+F.count).map(F=>F.sliceKey):[],E=d(),A=x.find(F=>E.includes(F))||x[0]||E[0],T=A?v.sliceZ(A,t.layerOffsets()):null;if(!w||T==null)return!1;let[R,I,N,C]=w.boundsMm,_=(p??Math.max(N-R,C-I)*g)/2,[P,O]=w.centroidMm;return t.frame([(P-_)/1e3,-(O+_)/1e3,T,(P+_)/1e3,-(O-_)/1e3,T]),m(w.index),!0},meshMarkers(){let u=c(),g=o();if(!u||!g)return[];let p=t.layerOffsets(),y=new Set(d());return u.markers.map(v=>{let w=v.sliceKeys.find(E=>y.has(E)),x=w?g.sliceZ(w,p):null;return{...v,client:x==null?null:t.project([v.x*1e-9,-v.y*1e-9,x])}})},meshStats(){let u=t.renderer()?.meshOverlay;return{packs:e.size,shown:s,selection:a,gpuMemoryBytes:u?.gpuMemoryBytes()||0,unmatchedSlices:u?.unmatchedSlices()||[],style:u?.pack?u.style:{...r}}},unloadMeshPack(u){let g=String(u);e.delete(g),g===s&&h(null)}}}var pk=Object.freeze([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),bk=30,Qr=Object.freeze({restricted:{color:[.55,.57,.6,1],label:"Restricted"},loading:{color:[.7,.76,.82,1],label:"Loading\u2026"},building:{color:[.62,.72,.84,1],label:"Building 3D view\u2026"},missing:{color:[.78,.76,.7,1],label:"No 3D view"},failed:{color:[.86,.6,.56,1],label:"3D view failed"},unknown:{color:[.78,.76,.7,1],label:""}}),Np=Object.freeze([.001,0,0,0,0,.001,0,0,0,0,.001,0,0,0,0,1]);function qs(t,e){let s=new Array(16);for(let r=0;r<4;r+=1)for(let a=0;a<4;a+=1)s[r*4+a]=t[a]*e[r*4]+t[4+a]*e[r*4+1]+t[8+a]*e[r*4+2]+t[12+a]*e[r*4+3];return s}function gk([t,e,s]){return[1,0,0,0,0,1,0,0,0,0,1,0,t,e,s,1]}function mk([t,e,s]){return[t,0,0,0,0,e,0,0,0,0,s,0,0,0,0,1]}function Bc(t,e){return qs(Np,qs(t,e))}function Cp(t,e){return qs(t,e||pk)}function ai(t,e){let s=e.minMm,r=e.maxMm.map((a,n)=>Math.max(a-s[n],.2));return qs(Np,qs(t,qs(gk(s),mk(r))))}function Bp(t){let e=Number(t?.[2])||0,s=Number(t?.[5])||0;return[1e3,0,0,0,0,1e3,0,0,0,0,1e3,0,0,0,-1e3*(e+s)/2+0,1]}function Op(t,e,s){return t.restricted?"restricted":!t.assetId||!e?"missing":s==="loaded"?null:s==="failed"?"failed":e.status==="ready"?e.bundleUrl?"loading":"building":Qr[e.status]?e.status:"unknown"}function Oc(t){return!!(t&&t.status==="ready"&&t.bundleUrl)}function Pp(t,e){return!t||t.bundleUrl!==e.bundleUrl||t.loadState==="failed"?"create":t.loadState==="waiting"&&Oc(e)?"load":"keep"}function Fp(t){return(t?.occurrences||[]).filter(e=>e.kind==="board"||e.kind==="entry"||e.restricted||(e.kind==="body"||e.kind==="part")&&e.model!=null)}function yk(t,e){if(!t)return[0,0,0];let s=Number(t.depth)||0,r=t.axis||[0,0,0],a=s*Math.max(0,Math.min(1,Number(e)||0))*bk;return[0,1,2].map(n=>(Number(r[n])||0)*a)}function Lp(t,e,s){let r=yk(e,s);if(!r[0]&&!r[1]&&!r[2])return t;let a=[...t];return a[12]+=r[0],a[13]+=r[1],a[14]+=r[2],a}var Dp=[.96,.62,.04,1],vk=[.22,.74,.97,1],wk=.45,xk=new Set(["waypoint","branch-point","auto"]),Mk=new Set(["bend","clearance"]),xt=t=>Array.isArray(t)?t:[],ks=t=>Number.isFinite(t),Pc=t=>!!(t&&t.length>=3&&ks(t[0])&&ks(t[1])&&ks(t[2])),Up=t=>Array.isArray(t)&&t.length>=3?[Number(t[0])||0,Number(t[1])||0,Number(t[2])||0,t.length>3?Math.max(0,Math.min(1,Number(t[3]))):1]:[...Dp];function kk(t){let e=s=>ks(s)?s:0;return xt(t).filter(s=>s?.radiusMm>0&&ks(s.radiusMm)).map(s=>({id:String(s.id??""),xMm:e(s.xMm),yMm:e(s.yMm),radiusMm:s.radiusMm,color:Up(s.color),ringMm:e(s.ringMm),layMm:e(s.layMm),phase:e(s.phase),cover:!!s.cover,...typeof s.pattern=="string"?{pattern:s.pattern}:{},...Array.isArray(s.wires)?{wires:s.wires}:{},...Array.isArray(s.trimMm)?{trimMm:s.trimMm.map(e)}:{},...Array.isArray(s.reachMm)?{reachMm:s.reachMm.map(e)}:{},...Array.isArray(s.endsMm)?{endsMm:s.endsMm.map(r=>Pc(r)?r:null)}:{}}))}var Sk=.18,jp=.12;function zp(t,e){let{selected:s,lit:r}=e??{},a=`${t.harness}/${t.strand??t.id}`,n=t.selected||!!(s?.has(a)||s?.has(`${t.harness}/${t.id}`)),i=n?vk:t.color||Dp,o=t.preview?wk:ks(i[3])?i[3]:1;if(n)return[i[0],i[1],i[2],o];let c=l=>xt(t.wires).some(d=>l.has(`${t.harness}/${d}`));return t.cover&&s?.size&&c(s)?o=jp:r&&!(t.strand?r.has(a):!t.cover&&c(r))&&(o=t.cover?jp:Sk),[i[0],i[1],i[2],o]}function Gp(t){let e=[];for(let s of xt(t)){let r=s?.harness;if(typeof r=="string")for(let a of xt(s.segments)){let n=a?.samplesMm;if(!Array.isArray(n)||n.length<6||n.length%3!==0||!n.every(ks))continue;let i=Number(a.radiusMm);i>0&&e.push({harness:r,id:String(a.id??e.length),samplesMm:[...n],radiusMm:i,color:Up(a.color),selected:!!a.selected,preview:!!a.preview,strands:kk(a.strands),nodes:xt(a.nodes),wires:xt(a.wires)})}}return e}function Kp(t){let e=[],s=[];for(let r of xt(t)){let a=r?.harness;if(typeof a=="string"){for(let n of xt(r.handles))Pc(n?.positionMm)&&e.push({harness:a,id:String(n.id??`${a}:handle:${e.length}`),kind:xk.has(n.kind)?n.kind:"waypoint",positionMm:n.positionMm.slice(0,3).map(Number),selected:!!n.selected});for(let n of xt(r.flags))!Pc(n?.atMm)||!Mk.has(n.kind)||s.push({harness:a,id:String(n.id??`${a}:flag:${s.length}`),kind:n.kind,atMm:n.atMm.slice(0,3).map(Number),label:String(n.label??"")})}}return{handles:e,flags:s}}function Vp(t,e){return JSON.stringify([!!t,xt(e)])}var Ek=(t,e)=>t.length===e.length&&t.every((s,r)=>Math.abs(s-e[r])<1e-4);function Ak(t,e){let s=new Array(16);for(let r=0;r<4;r+=1)for(let a=0;a<4;a+=1)s[r*4+a]=[0,1,2,3].reduce((n,i)=>n+t[i*4+a]*e[r*4+i],0);return s}function Hp(t,e){let s=new Map,r=new Map((t?.occurrences??[]).map(a=>[a.path,a.harnessMatrix??a.worldMatrix]));for(let a of e?.occurrences??[]){let n=r.get(a.path);n&&a.worldMatrix&&!Ek(n,a.worldMatrix)&&s.set(a.path,Ak(a.worldMatrix,fo(n)))}return s}function qp(t,e,s){let[r,a,n]=[e[3*s],e[3*s+1],e[3*s+2]];return[0,1,2].map(i=>t[i]*r+t[4+i]*a+t[8+i]*n+t[12+i]-e[3*s+i])}var Tk=t=>t*t*(3-2*t);function Ik(t,e,s){let r=t.length/3,a=[0];for(let o=1;o<r;o+=1)a.push(a[o-1]+Math.hypot(...[0,1,2].map(c=>t[3*o+c]-t[3*o-3+c])));let n=a[r-1]||1,i=[...t];for(let o=0;o<r;o+=1){let c=Tk(a[o]/n);for(let[l,d]of[[e,1-c],[s,c]])l&&d&&qp(l,t,o).forEach((f,b)=>{i[3*o+b]+=d*f})}return i}function Wp(t,e){return!e?.size||!Array.isArray(t)?t:t.map(s=>{let r=!1,a=(s.segments??[]).map(n=>{let[i,o]=[0,1].map(l=>e.get(n.ends?.[l])??null);if(!i&&!o)return n;r=!0;let c=(l,d)=>l&&d?d.map((f,b)=>f+qp(l,d,0)[b]):d;return{...n,samplesMm:Ik(n.samplesMm,i,o),strands:n.strands?.map(l=>l.endsMm?{...l,endsMm:[c(i,l.endsMm[0]),c(o,l.endsMm[1])]}:l)}});return r?{...s,segments:a}:s})}var Lc=1e5,_k=10,Xp=24,Rk=12,Nk=15,Ck=10,Fc=8,Bk=2,Ok=t=>t<=0?0:t>=1?1:t*t*(3-2*t),$p=(t,e)=>Math.hypot(e[0]-t[0],e[1]-t[1],e[2]-t[2]),Zr=t=>t.ringMm>0&&t.layMm>0;function Pk(t){let e=[],s=[];for(let m=0;m+2<t.samplesMm.length;m+=3){let h=[t.samplesMm[m],t.samplesMm[m+1],t.samplesMm[m+2]],u=e.length?$p(e[e.length-1],h):0;e.length&&u<1e-6||(s.push(e.length?s[s.length-1]+u:0),e.push(h))}if(e.length<2)return null;let r=s[s.length-1],a=[0,1].map(m=>{let h=m?e[e.length-1]:e[0],u=Math.max(0,...t.strands.map(g=>g.endsMm?.[m]?$p(g.endsMm[m],h):0));return Math.min(r/3,u?Math.max(Nk,1.2*u):Ck)}),n=s.map(m=>[m,!0]);for(let m=1;m<=Fc;m+=1)n.push([a[0]*m/Fc,!0],[r-a[1]*m/Fc,!0]);let i=t.strands.filter(Zr).map(m=>m.layMm);if(i.length)for(let m=Math.min(...i)/Rk,h=m;h<r;h+=m)n.push([h,!1]);n.sort((m,h)=>m[0]-h[0]||Number(h[1])-Number(m[1]));let o=[],c=[];for(let[m,h]of n){let u=o.length-1;u>=0&&m-o[u]<.001?c[u]||=h:(o.push(m),c.push(h))}let l=0,d=o.map(m=>{for(;l+2<e.length&&s[l+1]<m;)l+=1;let h=(m-s[l])/(s[l+1]-s[l]);return e[l].map((u,g)=>u+(e[l+1][g]-u)*h)}),f=Ko(d),b=Cf(d);return{points:d,arc:o,coarse:c,length:r,fans:a,n:b,b:d.map((m,h)=>Qe(f[h],b[h]))}}function Yp(t,e){let s=Zr(t)?(t.phase||0)+2*Math.PI*e/t.layMm:0;return Zr(t)?[t.xMm+t.ringMm*Math.cos(s),t.yMm+t.ringMm*Math.sin(s)]:[t.xMm,t.yMm]}var Fk=(t,e,[s,r])=>[0,1,2].map(a=>t.points[e][a]+s*t.n[e][a]+r*t.b[e][a]);function Lk(t,e,s){let{points:r,arc:a,coarse:n,length:i,fans:o,n:c,b:l}=t,d=r.length-1,f=s.map((y,v)=>{if(!y)return null;let w=v?d:0,x=y.map((E,A)=>E-r[w][A]);return[c[w],l[w]].map(E=>x[0]*E[0]+x[1]*E[1]+x[2]*E[2])}),[b,m]=[e.trimMm?.[0]||0,i-(e.trimMm?.[1]||0)];e.reachMm?[b,m]=e.reachMm[1]?[Math.max(0,i-e.reachMm[1]),i]:[0,Math.min(i,e.reachMm[0])]:m-b<Bk&&([b,m]=[i/4,3*i/4]);let h=Zr(e),u=[],g=(y,v,w,x)=>{let[E,A]=Yp(e,y);f.forEach((R,I)=>{let N=R?1-Ok((I?i-y:y)/o[I]):0;N&&([E,A]=[E+(R[0]-E)*N,A+(R[1]-A)*N])});let T=(R,I)=>R[v][I]+(R[w][I]-R[v][I])*x;for(let R=0;R<3;R+=1)u.push(T(r,R)+E*T(c,R)+A*T(l,R))},p=y=>{let v=0;for(;v+1<d&&a[v+1]<y;)v+=1;g(y,v,v+1,(y-a[v])/(a[v+1]-a[v]))};b>0&&p(b);for(let y=0;y<=d;y+=1)(h||n[y])&&a[y]>b-1e-9&&a[y]<m+1e-9&&g(a[y],y,y,0);return m<i&&p(m),u}var jk=(t,e)=>{let s=t.coarse.filter(Boolean).length;return e.reduce((r,a)=>r+(Zr(a)?t.arc.length:s),0)};function Dk(t){let e=new Map;for(let{tube:r,line:a}of t)a&&[0,a.points.length-1].forEach((n,i)=>{let o=r.nodes?.[i];if(o!=null)for(let c of r.strands){if(c.cover||c.endsMm?.[i])continue;let l=`${o} ${c.id}`;e.set(l,[...e.get(l)??[],Fk(a,n,Yp(c,a.arc[n]))])}});let s=new Map;for(let[r,a]of e)a.length>1&&s.set(r,[0,1,2].map(n=>a.reduce((i,o)=>i+o[n],0)/a.length));return s}function Jp(t,e=Lc){let s=0,r=t.map(i=>{let o=i.strands?.length?Pk(i):null,c=o?jk(o,i.strands):0;return!o||s+c>e?{tube:i,line:null}:(s+=c,{tube:i,line:o})}),a=Dk(r),n=[];for(let{tube:i,line:o}of r){if(!o){n.push({...i,ring:Xp,strand:null});continue}for(let c of i.strands){let l=c.cover?[null,null]:[0,1].map(f=>c.endsMm?.[f]??a.get(`${i.nodes?.[f]} ${c.id}`)??null),d=Lk(o,c,l);d.length<6||n.push({harness:i.harness,id:i.id,strand:c.cover?null:c.id,wires:c.wires??i.wires,samplesMm:d,radiusMm:c.radiusMm,color:c.color,...c.pattern?{pattern:c.pattern}:{},ring:c.cover?Xp:_k,cover:!!c.cover,selected:i.selected,preview:i.preview})}}return{tubes:n,used:s}}function Qp(t,e,s,r,{right:a,up:n}){if(!(r>0))return[...t];let i=e/r,o=-s/r;return t.map((c,l)=>c+a[l]*i+n[l]*o)}function Zp(t,e,s=3){return Math.hypot(e[0]-t[0],e[1]-t[1])>=s}function eb({harness:t,target:e,fromMm:s,startPx:r,basis:a,pxPerMm:n}){return{harness:t,target:{kind:e.kind,id:e.id},fromMm:[...s],pointMm:[...s],startPx:[...r],basis:{right:[...a.right],up:[...a.up]},pxPerMm:n,moved:!1}}function tb(t,e,s=3){if(!t||!t.moved&&!Zp(t.startPx,e,s))return null;let r=Qp(t.fromMm,e[0]-t.startPx[0],e[1]-t.startPx[1],t.pxPerMm,t.basis);return{drag:{...t,moved:!0,pointMm:r},phase:t.moved?"move":"start"}}function sb(t){return{harness:t.harness,target:t.target,fromMm:[...t.fromMm],pointMm:[...t.pointMm]}}function Uk(t,e,s){let r=e[0]-t[0],a=e[1]-t[1],n=r*r+a*a,i=n>0?Math.max(0,Math.min(1,((s[0]-t[0])*r+(s[1]-t[1])*a)/n)):0;return{t:i,distance:Math.hypot(t[0]+i*r-s[0],t[1]+i*a-s[1])}}function rb(t,e,s,r,a=5){let n=null;return t.forEach((i,o)=>{let c=i.samplesMm,l=Math.floor(c.length/3),d=l?s([c[0],c[1],c[2]]):null;for(let f=0;f+1<l;f+=1){let b=[c[f*3+3],c[f*3+4],c[f*3+5]],m=s(b);if(d&&m){let{t:h,distance:u}=Uk(d,m,e),g=[0,1,2].map(y=>c[f*3+y]+h*(b[y]-c[f*3+y])),p=a+i.radiusMm*r(g);u<=p&&(!n||u<n.distancePx)&&(n={index:o,sample:f,t:h,pointMm:g,distancePx:u})}d=m}}),n}var yR=512*1024*1024;var kb=230,Jc=document,Ot,z,Je,fi,hi,pi,Si,Ei,kt,oi,ra,bt,je,Ge,zk,ta,aa,ge,Gc,me,Ai,Ti,tt,Xs,As,Mt,ca,Bt,ce=t=>Jc.querySelector(t),Es=t=>Jc.querySelectorAll(t);function Sb(t=document){Jc=t,Ot=ce("#app"),z=ce("#viewport"),Je=ce("#schematic-viewport"),fi=ce("#schematic-dom-layer"),hi=ce("#schematic-flow-overlay"),pi=ce("#bom-view"),Si=ce("#status")||{set textContent(e){}},Ei=ce("#viewer-kind")||{set textContent(e){}},kt=ce("#selection")||{set textContent(e){}},oi=ce("#diagnostics")||{set innerHTML(e){}},ra=ce("#scene-stats"),bt=ce("#layers"),je=ce("#search-controls"),Ge=ce("#view-controls"),tt=ce("#stackup-workspace-view"),zk=ce("#fallback"),ta=ce("#panel-labels"),aa=ce("#schematic-labels"),ge=ce("#axis-gizmo"),Gc=ce("#nav-gizmo"),me=ce("#selection-card"),Ai=ce("#primary-heading"),Ti=ce("#primary-description"),Xs=ce("#mode-switch"),As=ce("#system-labels"),Mt=ce("#move-gizmo"),ca=ce("#harness-overlay"),Bt=ce("#system-help"),Ot.classList.add("workspace-pcb")}var Gk=Object.freeze([{role:"soldermask",side:"front",name:"F.Mask"},{role:"soldermask",side:"back",name:"B.Mask"},{role:"silkscreen",side:"front",name:"F.SilkS"},{role:"silkscreen",side:"back",name:"B.SilkS"},{role:"paste",side:"front",name:"F.Paste"},{role:"paste",side:"back",name:"B.Paste"}]),Kk={soldermask:"#1f6b45",silkscreen:"#f2f2f2",paste:"#a0a3a8"},Eb="prism.3d.navigationSensitivity";function Vk(){try{let t=globalThis.localStorage?.getItem(Eb);return t==null?dr:Ea(t)}catch{return dr}}function Hk(t){try{globalThis.localStorage?.setItem(Eb,String(t))}catch{}}function Ab(){return{workspace:"pcb",clickSelect:!0,mode:"3d",activeNetId:0,selectedFeatureId:0,selectedOccurrence:0,selectionAnchor:null,showBoard:!0,showComponents:!0,showPlaceholders:!0,realisticColors:!0,hiddenBoardLayers:[],isolateNet:!1,savedShowBoard:!0,savedShowComponents:!0,preIsolationShowBoard:null,separation:0,navigationSensitivity:Vk(),dragging:!1,dragMode:"orbit",lastX:0,lastY:0,pointerStartX:0,pointerStartY:0,frameCpuMs:0,frameCpuP95Ms:0,frameIntervalMs:0,frameIntervalP95Ms:0,frameSamples:[],fps:0,frames:0,fpsAt:performance.now(),activeTab:"layers",selectedPageId:"",selectedSchematicFeature:null,schematicDragging:!1,schematicLastX:0,schematicLastY:0,schematicStartX:0,schematicStartY:0}}function sr(t={}){return{key:t.key??"board",topology:t.topology||window.__TOPOLOGY__||{},semanticGeometry:t.semanticGeometry||window.__SEMANTIC_GEOMETRY__||{},viewerReadiness:t.readiness||{stage:"semantic-ready",progress:100},assetCache:t.assetCache||null,deferComponents:!!t.deferComponents,scene:qk(),renderer:null,compareLayers:new Set,desiredCompareLayers:new Set,visible3dLayers:new Set,preIsolation3dLayers:null,preIsolationCompareLayers:null,highlightedNetIds:new Set,hiddenComponents:new Set,hiddenComponentRequest:null,loadedBytes:0,triangles:0,residentTileBytes:0,residentTileGpuBytes:0,residentTileTriangles:0,tileLoads:0,tileEvictions:0,tileSchedulerMs:0,lastTileScheduleAt:0,visibleTileIds:new Set,gpuBytes:0,analytic:null,analyticSource:null,analyticGeneration:0,asset:null,bundleUrl:"",loadState:"",abort:null}}function qk(){return{manifest:null,manifestUrl:"",layers:[],copperLayers:[],nets:[],features:new Map,tiles:new Map,loaded:new Set,loading:new Map,failed:new Map,residentTiles:new Map,componentFeatures:new Map,componentModelCounts:new Map,componentTier:"idle",componentFailures:0,componentRetryAt:0,componentEntries:[],componentsWantedAt:0,componentEvictions:0,runtimeBounds:null,layerZOffsets:new Float32Array(256),layerZOffsetSignature:""}}function Tb(){return{key:"",started:0,from:new Map,current:new Map}}function Ib(){return{phase:"idle",previous:new Set,target:new Set,previousOffsets:new Map,started:0}}function _b(){return{manifest:null,manifestUrl:"",pages:[],byId:new Map,activeNetUid:"",visiblePages:[],fitted:!1,rendererMode:new URLSearchParams(location.search).get("schematicRenderer")||"svg-dom",domFallbackReason:""}}var M=Ab(),S=sr(),k=null,ze=Tb(),ie=Ib(),Y=_b(),bi=[],Wk=5e3;var D,he,gt,L,Ae,ps=new Map,Ct=performance.now(),He=0,$s=0,la=null,gi=null,mi=null,jc=!1,Ve=!1,Kc=null,da=()=>!0,na=!0;function Rb(t){let e=new Map((t.components||[]).map(r=>[r.uid,r])),s={};for(let r of t.terminals||[]){let a=r.net_uid;if(!a)continue;let n=e.get(r.component_uid)||{},i={designator:r.designator||n.designator||"",pin:r.pin||"",value:n.value||"",pcb_pad_id:r.pcb_pad_id||"",pcb_pad_source_uid:r.pcb_pad_source_uid||""};s[a]||(s[a]={terminals:[]});let o=s[a].terminals;o.some(c=>c.designator===i.designator&&c.pin===i.pin)||o.push(i)}return s}function Xk(t,e=S){if(!t||!e.scene?.features)return 0;let s=t.pcb_pad_source_uid||"";if(!s&&t.pcb_pad_id&&(s=(e.topology?.physical_objects||[]).find(a=>a.uid===t.pcb_pad_id)?.source_ids?.[0]||""),!s)return 0;for(let[r,a]of e.scene.features.entries())if(a.sourceUid===s&&a.kind==="pad")return r;return 0}function Qc(t,e=S){return!t||!e.topology||!e.topology.components?null:e.topology.components.find(s=>s.designator===t)}function ni(t,e){for(let s of Object.keys(t))delete t[s];Object.assign(t,e)}function Nb(){if($s&&(cancelAnimationFrame($s),$s=0),window.removeEventListener("keydown",sm),k){for(let t of k.boards.values())t.abort?.abort(),ia(t);k.scene.dispose(),k=null,S.renderer=null}ia(),co(),S.renderer?.dispose?.(),S.renderer=null,D=null,he?.dispose?.(),he=null,gt=null,la=null,da=()=>!0,na=!0}function Cb(){return He+=1,Nb(),ni(M,Ab()),S=sr(),ni(ze,Tb()),ni(ie,Ib()),ni(Y,_b()),bi=[],it=null,fs=!1,Js=!1,qc=NaN,Wc=NaN,Xc="",hs=null,Ne.at=0,Ne.movedAt=0,Ne.interactive=!1,Ne.key="",L=null,Ae=null,ps=new Map,Ct=performance.now(),He}function Bb(t){t===He&&(He+=1,Nb())}function Ys(t){t!==He||$s||($s=requestAnimationFrame(e=>{$s=0,oE(e,t)}))}function Ce(t){return t===He}async function Ob(t={}){let e=Cb(),s={};if(S.topology=t.topology||window.__TOPOLOGY__||{},S.topology&&!S.topology.net_details&&(S.topology.net_details=Rb(S.topology)),S.semanticGeometry=t.semanticGeometry||window.__SEMANTIC_GEOMETRY__||{},S.viewerReadiness=t.readiness||S.semanticGeometry.readiness||{stage:"semantic-ready",progress:100},la=typeof t.onSelectionChange=="function"?t.onSelectionChange:null,mi=typeof t.onContextMenu=="function"?t.onContextMenu:null,gi=typeof t.onViewStateChange=="function"?t.onViewStateChange:null,da=typeof t.isActive=="function"?t.isActive:()=>!0,na=t.workspaceScope!=="3d",S.assetCache=t.assetCache||null,M.gpuBudgetBytes=Nn,Sb(t.root||document),!Ot||!z)throw new Error("Semantic viewer shell is missing required DOM nodes");return await qS(e,s,t.onPerformanceEvent),{performance:s,...hg(e),cameraState(){return L?{focus:[...L.targetFocus],azimuth:L.targetAzimuth,polar:L.targetPolar,distance:L.targetDistance,orthoScale:L.targetOrthoScale}:null},setCameraState(r){if(!L||!r||!Array.isArray(r.focus)||r.focus.length!==3)return!1;let a=[...r.focus,r.azimuth,r.polar,r.distance,r.orthoScale].map(Number);return a.every(Number.isFinite)?([L.targetFocus,L.targetAzimuth,L.targetPolar,L.targetDistance,L.targetOrthoScale]=[a.slice(0,3),...a.slice(3)],L.snap(),S.renderer?.invalidate?.(),!0):!1},...Rp({renderer:()=>Ce(e)?S.renderer:null,visibleLayers:()=>M.mode==="3d"?S.visible3dLayers:null,layerOffsets:()=>sa(),worldRay:Uc,frame:r=>L?.frame(r),project:r=>us(r,nt)}),selectOccurrence:HS,setHighlightedNetIds(r){S.highlightedNetIds=r,S.renderer?.setEmphasizedNetIds(r)},resize(){S.renderer?.resize(),D?.resize(),M.workspace==="pcb"&&M.mode==="layer"&&ul()},setWorkspace(r){let a=r==="stackup"?"stackup":"pcb";M.workspace!==a&&Jg(a)},setHiddenComponents:$g,getComponentReferences(){return[...S.scene.componentFeatures.keys()]},async loadAnalyticPack(r,a={}){if(!S.renderer)return null;let n=performance.now();ia();let i=Math.round(performance.now()-n),o=++S.analyticGeneration,c=await Ec({renderer:S.renderer,layers:S.scene.layers,colorFor:d=>{let f=vi(d,S);return f.length>=4?f.slice(0,4):[...f,1]},bytes:r,wasm:a.wasm,toleranceNm:a.toleranceNm,nets:S.scene.manifest?.nets,features:S.scene.manifest?.objectFeatures,boardZOffsetMm:S.scene.manifest?.boardZOffsetMm});if(o!==S.analyticGeneration||!S.renderer)return c.analytic.destroy(),c.pack.free(),null;let l=performance.now();return S.renderer.setAnalytic(c.analytic),c.timings.attach=Math.round(performance.now()-l),S.analytic=c,S.analytic.timings={release:i,...S.analytic.timings},ab()},setAnalyticOverlay(r){if(!S.analytic)return null;let a=ip(S.analytic,r);return S.reliefOptions&&nb(!1),a},setAnalyticRelief(r){return S.reliefOptions=r||null,nb(!0)},setAnalyticVectors(r){return S.analytic?Tc(S.analytic,r):null},setAnalyticStyle(r){return S.analytic?lp(S.analytic,r):null},analyticColormaps(){return{colormaps:ac,defaults:xs}},setClickSelect(r){M.clickSelect=r!==!1},analyticProbe(r,a){if(!S.analytic?.overlay||S.analytic.overlay.kind==="operation_values")return null;let n=Uc(r,a);if(!n)return null;let i=M.mode==="3d"?S.visible3dLayers:null,o=Qn(S.analytic,n,sa(),null,i,1);if(!o)return null;let{quantity:c,units:l}=S.analytic.overlay;return{value:o.value,quantity:c,units:l,sliceKey:o.sliceKey,boardMm:o.boardMm,world:o.world,marker:yb(o.world)}},async analyticAt(r,a){if(!S.analytic)return null;let n=await em(r,a);if(n?.kind!=="analytic")return null;let i=Uc(r,a);if(!i||S.analytic.overlay?.kind==="operation_values")return Ic(S.analytic,n.operationIndex);let o=sa(),c=dp(S.analytic.pack.header,n.operationIndex),l=c&&Qn(S.analytic,i,o,c)||Qn(S.analytic,i,o),d=await Ic(S.analytic,n.operationIndex,l);return l?{...d,marker:yb(l.world)}:d},analyticStats:ab,unloadAnalyticPack(){S.analyticGeneration+=1,ia()},setLodOverride(r){S.renderer?.setLodOverride(r)},projectComponent(r){return tm(S,r,a=>us(a,nt))},projectPoint(r){return us(r,nt)},setViewMode:Dg,renderInset:bE,insetReady:Og,releaseInset(r){wi.release(r)},insetBoard:()=>({scene:S.scene,topology:S.topology}),onSceneChange(r){return xi.add(r),()=>xi.delete(r)},insetStats(){return{...ci,views:wi.size,targets:[we.width,we.height]}},insetSettings(r){return Object.assign(bb,r||{}),{...bb}},gpuIdle(){return S.renderer?.device.queue.onSubmittedWorkDone()??Promise.resolve()},dispose(){VS(),Bb(e)}}}function ab(){let t=S.analytic;return t?{operations:t.operations,lowerMs:t.lowerMs,timings:t.timings,zOffset:t.zOffset,unmatched:t.unmatched,...t.analytic.stats()}:null}function nb(t){let e=S.renderer;if(!e)return null;let s=S.reliefOptions,r=S.analytic?.overlay;if(!s||!r||r.kind==="operation_values"){let i=e.relief?.ready;return e.relief?.release(),i&&t&&L.frame(bs()),e.invalidate?.(),null}let a=op(S.analytic).sort((i,o)=>o.cells-i.cells),n=a.find(i=>i.key===s.sliceKey)||a[0];return n?(e.relief??=new ei(S.analytic.analytic),e.relief.build(n.slice,{range:r.range,netId:cp(S.scene.manifest?.nets,r.net),heightShare:s.heightShare}),t&&L.frame(e.relief.worldBounds()),e.invalidate?.(),{sliceKey:n.key,slices:a.map(i=>({key:i.key,layerId:i.layerId,cells:i.cells}))}):(e.relief?.release(),e.invalidate?.(),{sliceKey:null,slices:[]})}async function Pb(t,e=S){return k?.boards.get(e.key)===e?(await $k(t,e)).slice():Fb(t,e)}function $k(t,e){let s=k.downloads.get(t);return s||(s=Fb(t,e),k.downloads.set(t,s),s.then(()=>k?.downloads.delete(t),()=>k?.downloads.delete(t))),s}async function Fb(t,e){let s=Hc(e);if(s)return new Uint8Array(await s(t));let r=await fetch(t,{cache:"default"});if(!r.ok)throw new Error(`Failed to load ${t}: ${r.status}`);return new Uint8Array(await r.arrayBuffer())}async function Yk(t,e,s){let r=t.semanticGeometry.assets||{};if(!r.analytic_pack)throw new Error("The analytic bundle names no pack");bc(Dr());let a=performance.now(),[n,i]=await Promise.all([Pb(r.analytic_pack,t),r.stackup?wg(r.stackup,t).catch(()=>null):null]);if(s.analytic_pack_fetch_ms=performance.now()-a,s.analytic_pack_bytes=n.byteLength,t.loadedBytes+=n.byteLength,!Ce(e))return!1;let o=t.semanticGeometry.cache_key||"",c=t.assetCache&&o?await Ch(t.assetCache,{cacheKey:o,wasmKey:zs(),toleranceNm:Ms}):!1;s.analytic_lowering_cached=c;let l=Kr.start(n,Dr(),c?1:Un(Dn));a=performance.now();let d=c?(await Gr(t.assetCache,{cacheKey:o,wasmKey:zs(),toleranceNm:Ms},[zr])).get(zr):null,f=d&&Fh(d,l)||l&&await Ph(l)||await Ur(n);if(s.analytic_pack_from_cache=!!d,s.analytic_pack_open_ms=performance.now()-a,s.analytic_pack_hosted=!!f.hosted,!Ce(e))return f.free(),l?.close(),!1;let b=f.free.bind(f),m=!1;return f.free=()=>{m||(m=!0,b())},t.analyticSource={bytes:n,pack:f,stackup:i,pool:l,attaching:!1},t.scene.manifest=Tl(f.header,i),!0}async function Lb(t,e,s){let r=e.analyticSource,a=++e.analyticGeneration;e.renderer.stackupLooks=Il(r.stackup);let n=e.semanticGeometry.cache_key||"",i={renderer:e.renderer,layers:e.scene.layers,colorFor:d=>{let f=vi(d,e);return f.length>=4?f.slice(0,4):[...f,1]},bytes:r.bytes,pack:r.pack,nets:e.scene.nets,cache:e.assetCache&&n?{store:e.assetCache,cacheKey:n}:null,pool:r.pool},o=performance.now(),c;r.attaching=!0;try{c=await Ec(i)}catch(d){throw r.attaching=!1,jb(e,r),d}r.attaching=!1;let l=r.pool;if(l&&c.pack.hosted){let d=()=>l.release();c.cacheWrites.then(d,d)}else l?.close();return r.pool=null,e.analyticSource===r&&(e.analyticSource=null),a!==e.analyticGeneration||!Ce(t)||!e.renderer?(c.analytic.destroy(),c.pack.free(),null):(e.renderer.setAnalytic(c.analytic),e.analytic=c,s.analytic_board_ms=performance.now()-o,s.analytic_board=c.timings,or(e.scene.manifest.bbox))}function jb(t=S,e=t.analyticSource){e&&(t.analyticSource===e&&(t.analyticSource=null),!e.attaching&&(e.pool?.close(),e.pool=null,e.pack?.free()))}function ia(t=S){jb(t),t.renderer?.relief?.destroy(),t.renderer&&(t.renderer.relief=null),t.renderer?.setAnalytic(null),t.analytic?.pack.free(),t.analytic=null,t.netPartCache=null,t.xrayKey=null}var Jk="prism.system_scene.a0",ib="model-proxy",Qk=[.42,.45,.5,1],Zk=Object.freeze([1e3,0,0,0,0,0,-1e3,0,0,1e3,0,0,0,0,0,1]);function st(){return k?[...k.boards.values()].filter(t=>t.renderer&&t.loadState==="loaded"):[]}async function Db(t={}){let e=Cb();if(la=typeof t.onSelectionChange=="function"?t.onSelectionChange:null,mi=typeof t.onContextMenu=="function"?t.onContextMenu:null,gi=typeof t.onViewStateChange=="function"?t.onViewStateChange:null,da=typeof t.isActive=="function"?t.isActive:()=>!0,na=!1,M.gpuBudgetBytes=Nn,Sb(t.root||document),!Ot||!z)throw new Error("Semantic viewer shell is missing required DOM nodes");if(typeof t.loadBundle!="function")throw new Error("A system scene needs a bundle loader");let s=await yn.create(z);return Ce(e)?(ls.prewarm(s.host),k={scene:s,loadBundle:t.loadBundle,onEmphasis:typeof t.onEmphasis=="function"?t.onEmphasis:null,onMove:typeof t.onMove=="function"?t.onMove:null,onHarness:typeof t.onHarness=="function"?t.onHarness:null,onModelError:typeof t.onModelError=="function"?t.onModelError:null,baseDescriptor:null,descriptor:null,move:kS(),gizmo:null,routeMode:!1,showHarnesses:!0,harnesses:[],harnessTubes:[],drawnHarnesses:new Map,harnessSignature:"",harnessMoved:"",harnessEmphasis:null,harnessDrag:null,harnessClicked:!1,harnessOverlay:{signature:"",items:[]},standInKey:null,bodyKey:null,showLabels:!0,explode:0,boards:new Map,models:new Map,downloads:new Map,groups:new Map,placed:[],placements:new Map,hiddenLayers:new Map,separation:new Map,bounds:null,framed:!1,snapped:!1,boardSelected:!1,inputs:new Map,emphasisSets:[],emphasisBounds:new Map,emphasisReport:null},S=sr({key:""}),L=new lr([-.1,-.1,-.01,.1,.1,.01]),L.setNavigationSensitivity(M.navigationSensitivity),fl(),Yg(),qg(),rm(),US(),Si.textContent="System scene",Ys(e),{...hg(e),focusPlacement:oS,selectBoardContext:Vc,setEmphasisSets:gS,setSystemScene:eS,frameNetEmphasis:mS,frameAll:yS,setMoveAllowed:SS,setMoveMode:yi,setMoveSpace:eg,setRouteMode:FS,setHarnessEmphasis:PS,previewPose:ES,cancelMove:nl,getMoveState:()=>k?Zb():null,setAssemblyExplode:hS,setMoveSnap:pS,pickSurfaceAt:KE,setLabelsVisible:OS,setHelpVisible:rg,isHelpVisible:()=>!!(Bt&&!Bt.hidden),frameBoard:vS,frameParts:wS,resize(){k?.scene.resize()},setLodOverride(r){for(let a of st())a.renderer.setLodOverride(r)},viewAxis(r,a=!1){!k||!["x","y","z"].includes(r)||(L.setAxis(r,!!a),k.bounds&&L.frame(k.bounds))},projectPoint(r,a){return db(r,a)},projectComponent(r,a){let n=k?.placements.get(String(a));return n?.board?tm(n.board,r,i=>db(i,a)):null},dispose(){Bb(e)}}):(s.dispose(),null)}function eS(t){if(!k)return;if(t?.schema!==Jk)throw new Error(`Unsupported system scene schema: ${t?.schema||"missing"}`);k.baseDescriptor=t,k.harnesses=Array.isArray(t.harnesses)?t.harnesses:[],k.showHarnesses=t.showHarnesses!==!1;let e=k.move.target?(t.occurrences||[]).find(r=>r.path===k.move.target):null;e?!k.move.drag&&Jb(k.move.preview,e.pose)&&(k.move.preview=null):(k.move.drag=null,k.move.preview=null,k.move.target=null),k.descriptor=Qb();let s=new Set;for(let r of t.assets||[]){s.add(r.assetId);let a=k.boards.get(r.assetId),n=Pp(a,r);if(n!=="create"){a.asset=r,n==="load"&&cb(a,He);continue}a&&ob(r.assetId);let i=sr({key:r.assetId,topology:{},semanticGeometry:{},deferComponents:!0});Object.assign(i,{asset:r,bundleUrl:r.bundleUrl,loadState:"waiting",abort:null}),k.boards.set(r.assetId,i),Oc(r)&&cb(i,He)}for(let r of[...k.boards.keys()])s.has(r)||ob(r);Qs(),ag(),k.move.enabled&&(fa({quiet:!0}),St("sync"))}function ob(t){let e=k.boards.get(t);e?.abort?.abort(),k.boards.delete(t),k.scene.removeAsset(t),e&&(ia(e),e.renderer=null),S===e&&Zc()}async function cb(t,e){t.loadState="loading",t.abort=new AbortController;let s=()=>Ce(e)&&k?.boards.get(t.key)===t&&!t.abort.signal.aborted;try{let r=await k.loadBundle(t.bundleUrl,t.abort.signal);if(!s())return;t.topology=r.topology||{},t.topology.net_details||(t.topology.net_details=Rb(t.topology)),t.semanticGeometry=r.semanticGeometry||{},t.viewerReadiness=r.readiness||t.semanticGeometry.readiness||{stage:"semantic-ready",progress:100},t.assetCache=r.assetCache||null;let a={};if(!await vg(t,e,a)||!s())return;t.renderer=k.scene.asset(t.key),t.renderer.setBarrels(ko(t.scene.manifest.barrels,t.scene.manifest.layers)),t.renderer.setHiddenBoardLayers(M.hiddenBoardLayers),t.renderer.setPlaceholdersVisible(M.showPlaceholders),ba(t);let n=await Lb(e,t,a);if(!s())return;t.scene.runtimeBounds=n||or(t.scene.manifest.bbox),t.renderer.setBoardBounds(t.scene.runtimeBounds),t.bundleToBoard=Bp(t.scene.runtimeBounds),t.loadState="loaded",t.performance=a,Qs(),dl(e,t).catch(i=>console.warn("Failed to load components",i))}catch(r){if(!s())return;console.warn(`[prism-semantic-viewer] system board ${t.key} failed to load`,r),t.loadState="failed",t.error=r?.message||String(r),k.scene.removeAsset(t.key),t.renderer=null,S===t&&Zc(),Qs()}}function Qs({relabel:t=!0}={}){let e=k?.descriptor;if(!e)return;let s=Ii(),r=new Map((e.assets||[]).map(d=>[d.assetId,d])),a=new Map,n=[],i=new Map((e.occurrences||[]).map(d=>[d.path,d])),o=new Map,c=(d,f=new Set)=>{let b=o.get(d.path);if(b)return b;let m,h=d.parent!=null?i.get(d.parent):null;return h&&h!==d&&!f.has(h.path)?m=Cp(c(h,new Set(f).add(d.path)),d.localMatrix):m=Lp(d.worldMatrix,d.explode,k.explode),o.set(d.path,m),m};for(let d of Fp(e)){let f=c(d);if(d.kind==="entry"&&!d.restricted){if(!d.boundsMm)continue;let x=ai(f,d.boundsMm),E=d.group?null:"loading",A=E?`stand-in:${E}`:null;A&&(k.scene.standIn(A,Qr[E].color),a.has(A)||a.set(A,[]),a.get(A).push({matrix:x,key:d.path,hiddenLayers:[],explode:null})),n.push({occurrence:d,world:f,rendererId:A,board:null,matrix:x,worldBounds:Rt(x,[0,0,0,1,1,1]),standIn:E,child:!1,parent:null,group:!!d.group});continue}let b=d.kind!=="board"&&!d.restricted?tS(d,f):null;if(b){a.has(b.rendererId)||a.set(b.rendererId,[]),a.get(b.rendererId).push({matrix:b.matrix,key:d.path,hiddenLayers:[],explode:null}),n.push({occurrence:d,world:f,rendererId:b.rendererId,board:null,matrix:b.matrix,worldBounds:b.worldBounds,standIn:null,model:!0,child:d.parent!=null,parent:d.parent??null,primitives:b.primitives});continue}if(d.kind==="body"||d.kind==="part")continue;let m=d.assetId?r.get(d.assetId):null,h=d.assetId?k.boards.get(d.assetId):null,u=Op(d,m,h?.loadState),g,p,y,v=m?.bundleToBoard??h?.bundleToBoard;if(!u&&h?.renderer&&v)g=h.key,p=Bc(f,v),y=Rt(p,h.scene.runtimeBounds);else{if(!d.boundsMm)continue;let x=u||"loading";g=`stand-in:${x}`,k.scene.standIn(g,Qr[x].color),p=ai(f,d.boundsMm),y=Rt(p,[0,0,0,1,1,1])}a.has(g)||a.set(g,[]);let w=u?[]:[...k.hiddenLayers.get(d.path)||[]];a.get(g).push({matrix:p,key:d.path,hiddenLayers:w,explode:u?null:tl(h,k.separation.get(d.path)||0)}),n.push({occurrence:d,world:f,rendererId:g,board:u?null:h,matrix:p,worldBounds:y,standIn:u,child:d.parent!=null,parent:d.parent??null})}for(let d of k.scene.assets.keys())a.has(d)||a.set(d,[]);k.scene.setOccurrences(a),k.groups=a;let l=k.placements;if(k.placed=n,k.placements=new Map(n.map(d=>[d.occurrence.path,d])),k.standInKey&&!k.placements.has(k.standInKey)&&(k.standInKey=null),k.bodyKey&&!k.placements.has(k.bodyKey)&&(k.bodyKey=null),t||!l)zS();else for(let d of n)d.label=l.get(d.occurrence.path)?.label;k.bounds=Ns(n.map(d=>d.worldBounds)),k.bounds&&(L.sceneRadius=Lt(k.bounds),k.framed||(L.frame(k.bounds),k.snapped||L.snap(),k.snapped=!0,n.some(d=>d.standIn==="loading")||(k.framed=!0)));for(let d of st())_i(d);s!=null&&(k.placements.get(s)?.board===S?M.selectedOccurrence=S.renderer.occurrenceKeys.indexOf(s):Zc()),Yb(),Et()}function tS(t,e){let s=t.model;if(!s?.glbKey)return null;let r=Ft(e,s.matrixMm||nt),a=bu(s,location.href),n=k.models.get(a.key);if(n||sS(a),n?.state==="ready"){let i=Bc(r,Zk);return{rendererId:`model:${a.key}`,matrix:i,primitives:n.primitives,worldBounds:Rt(i,n.bounds)}}if(s.boundsMm){k.scene.standIn(ib,Qk);let i=ai(r,s.boundsMm);return{rendererId:ib,matrix:i,primitives:null,worldBounds:Rt(i,[0,0,0,1,1,1])}}return null}async function sS({key:t,url:e}){k.models.set(t,{state:"loading"});let s=He;try{let r=await lu(e,{fetchCache:"force-cache"});if(!Ce(s)||!k)return;if(!r.primitives.length)throw new Error("no primitives");let a=k.scene.asset(`model:${t}`);a.model=!0,a.setLodOverride($a);let n=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let i of r.primitives){for(let o=0;o<3;o+=1)n[o]=Math.min(n[o],i.bounds[o]),n[o+3]=Math.max(n[o+3],i.bounds[o+3]);a.addPrimitive(i,{kind:"component",layerId:0,material:i.material,color:i.material.baseColor})}a.setBoardBounds(n),k.models.set(t,{state:"ready",bounds:n,primitives:r.primitives})}catch(r){if(!Ce(s)||!k)return;console.warn("[prism-semantic-viewer] model failed",t,r),k.models.set(t,{state:"failed"}),k.onModelError?.(r)}k?.descriptor&&Qs()}function Ii(){return!k||!S.renderer||!Ub()?null:S.renderer.occurrenceKeys[M.selectedOccurrence]??null}function lb(){return k?k.bodyKey??k.standInKey??Ii():null}function Ub(){return!!(M.selectedFeatureId||M.activeNetId||k?.boardSelected)}function zb(t){if(S===t){k.standInKey=null,k.bodyKey=null;return}let e=Ve;Ve=!0;try{qe()}finally{Ve=e}k.standInKey=null,k.bodyKey=null,S=t,We()}function Zc(){qe(),S=sr({key:""}),We()}function rS(t,e){let s=performance.now(),r=Math.max(0,t-Ct),a=Math.min(.05,(t-Ct)/1e3);if(Ct=t,!L)return;L.update(a),k.scene.resize(),Ae={layerId:0,viewport:{x:0,y:0,width:z.width,height:z.height},matrix:L.matrix(z.width,z.height,!1),lod:Sg(z.height/Math.min(devicePixelRatio||1,2),!1)};let n=ar(),i=new Map;for(let o of st()){let c=o.analytic?$b(o):0,l=o.analytic?dS(o,c):Xb(o);o.scene.copperRealism!==Zs(o)&&ba(o),o.renderer.setInnerCopperMode(xg(!M.showBoard||uS(o),Wb(o).size>0)),o.renderer.dimCopper=n;let d=o===S;i.set(o.renderer,{activeNetId:d?M.activeNetId:0,selectedFeatureId:d?M.selectedFeatureId:0,time:t/1e3,layerOffsets:l,visibleLayers:o.visible3dLayers,showBoard:M.showBoard,showComponents:M.showComponents,showPaste:c===0,componentOpacity:de(1-c/.1,0,1),boardOpacity:n?.34:1-c*.72,isolateNet:M.isolateNet,compareMode:!1,compareOffsets:new Map,layerAlphas:null,visibleTileIds:o.visibleTileIds})}k.inputs=i,k.scene.setSelectedOccurrence(S.renderer&&Ub()?S.renderer.occurrenceBase+M.selectedOccurrence:-1),KS(t,i,n)&&(k.scene.render(Ae,o=>i.get(o)||Kb(o,t),{interactive:Be.interactive}),k.scene.host?.prewarmInteractive?.(),Ws(),GS()),DS(),TS();for(let o of st())Ig(t,o);$c(r,performance.now()-s),Yc(t),Ys(e)}function Gb(t){return{activeNetId:0,selectedFeatureId:0,time:t/1e3,visibleLayers:new Set,showBoard:!0,showComponents:!1,componentOpacity:1,boardOpacity:1,isolateNet:!1}}function aS(t){return{...Gb(t),showBoard:!1,showComponents:!0}}function Kb(t,e){return t.model?aS(e):Gb(e)}function nS(t,e){let s=performance.now();return k.scene.pick(Ae,t,e,r=>k.inputs.get(r)||Kb(r,s))}function iS(t){let e=t.occurrenceKey!=null?k.placements.get(t.occurrenceKey):null;if(!e)return qe();let s=e.parent!=null?e.occurrence.path:null,r=Vb(t.occurrenceKey);if(!r)return qe();if(r.standIn)return Hb(r);if(!r.board){qb(r),Vc(s);return}let a=r.board;if(M.isolateNet&&!cS(a,r.occurrence.path,t.featureId))return qe();zb(a),M.selectedOccurrence=a.renderer.occurrenceKeys.indexOf(r.occurrence.path),t.featureId&&!k.move.enabled?Is(t.featureId,!0):Vc(s)}function Vb(t){let e=t!=null?k?.placements.get(String(t))??null:null,s=new Set;for(;e?.parent&&!s.has(e.parent);)s.add(e.parent),e=k.placements.get(e.parent)??null;return e??null}function oS(t){let e=Vb(t);return e?e.standIn?(Hb(e),"stand-in"):e.board?(zb(e.board),M.selectedOccurrence=S.renderer.occurrenceKeys.indexOf(e.occurrence.path),"board"):(qb(e),"board"):null}function Hb(t){let e=Ve;Ve=!0;try{qe()}finally{Ve=e}k.standInKey=t.occurrence.path,k.bodyKey=null,k.move.enabled&&fa(),Ve||la?.({kind:"board",sourceContext:"3D",occurrence:t.occurrence.path,standIn:t.standIn})}function qb(t){if(!k)return;let e=Ve;Ve=!0;try{qe()}finally{Ve=e}S=sr({key:""}),We(),k.standInKey=null,k.bodyKey=t.occurrence.path,k.move.enabled&&fa()}function Vc(t=null){let e=k?.bodyKey!=null?k.placements.get(k.bodyKey)??null:null,s=M.selectedOccurrence,r=Ve;Ve=!0;try{qe()}finally{Ve=r}M.selectedOccurrence=s,k&&(k.bodyKey=e&&!e.standIn?e.occurrence.path:null,k.boardSelected=!e),Ri({kind:"board",sourceContext:"3D"},t)}function cS(t,e,s){let r=Number(t.scene.features.get(Number(s))?.netId)||0;if(!r)return!1;let a=t.renderer.occurrenceKeys.indexOf(e);return a<0?!1:t.renderer.occurrenceEmphasis?.[a]?.has(r)?!0:t===S&&a===M.selectedOccurrence&&r===Number(M.activeNetId)}function db(t,e){let s=k?.placements.get(String(e));return s?us(t,s.matrix):null}function Wb(t=S){if(!k)return oa();let e=new Set(t===S?oa():[]);for(let s of t.renderer?.occurrenceEmphasis||[])if(s)for(let r of s.keys())e.add(Number(r));return e}function _i(t){let e=k.groups.get(t.key)||[],s=new Set;for(let r of t.scene.copperLayers){let a=Number(r.id);e.some(n=>!k.hiddenLayers.get(n.key)?.has(a))&&s.add(a)}if(M.isolateNet){let r=new Set;for(let a of Wb(t))for(let n of hl(a,t))r.add(n);t.visible3dLayers=r.size?new Set([...s].filter(a=>r.has(a))):s}else t.visible3dLayers=s}function el(t,e){let s=t??(k.groups.get(S.key)||[]).map(r=>r.key);for(let r of s){let a=new Set(k.hiddenLayers.get(String(r))||[]);e(a,k.placements.get(String(r))?.board),k.hiddenLayers.set(String(r),a)}for(let r of st()){let a=k.groups.get(r.key)||[];for(let n of a)n.hiddenLayers=[...k.hiddenLayers.get(n.key)||[]];r.renderer.setOccurrenceHiddenLayers(a.map(n=>n.hiddenLayers)),_i(r)}We(),Et()}function lS(){let t=Ii();if(t==null||!M.activeNetId)return;let e=hl(M.activeNetId,S);e.size&&el([t],s=>{s.clear();for(let r of S.scene.copperLayers)e.has(Number(r.id))||s.add(Number(r.id))})}function Xb(t){if(t.scene.layerSteps)return t.scene.layerSteps;let e=new Float32Array(256),s=(t.scene.copperLayers.length-1)/2;return t.scene.copperLayers.forEach((r,a)=>{e[Number(r.id)]=s-a}),t.scene.layerSteps=e,e}function $b(t){let e=(k.groups.get(t.key)||[])[0]?.key;return e==null?0:k.separation.get(e)||0}function dS(t,e){let s=tl(t,e)[0],r=`${s}:${t.scene.copperLayers.length}`;if(t.scene.analyticOffsets??=new Float32Array(256),t.scene.analyticOffsetSignature===r)return t.scene.analyticOffsets;let a=Xb(t);for(let n=0;n<a.length;n+=1)t.scene.analyticOffsets[n]=a[n]*s;return t.scene.analyticOffsetSignature=r,t.scene.analyticOffsets}function tl(t,e){let s=t?.scene.runtimeBounds,r=s?Math.hypot((s[3]-s[0])*1e3,(s[4]-s[1])*1e3):0;return[e*e*de(r*.12,8,25)/1e3,e<.0999?1:0,1-e*.72,1]}function uS(t){return(k.groups.get(t.key)||[]).some(e=>(k.separation.get(e.key)||0)>.001)}function fS(t,e){let s=e!=null?[String(e)]:(k.groups.get(S.key)||[]).map(r=>r.key);for(let r of s)k.separation.set(r,t);for(let r of st()){let a=k.groups.get(r.key)||[];r.renderer.setOccurrenceExplode(a.map(n=>tl(r,k.separation.get(n.key)||0)))}Et()}function hS(t){if(!k)return;let e=de(Number(t)||0,0,1);e!==k.explode&&(k.explode=e,Qs({relabel:!1}))}function pS(t){k&&(k.move.snap=qa(t,k.move.snap))}function bS(){return k.placed.map(t=>{let e=k.hiddenLayers.get(t.occurrence.path)||new Set,s=t.board;return{key:t.occurrence.path,name:t.occurrence.label||t.occurrence.displayPath||t.occurrence.path,standIn:t.standIn||null,separation:k.separation.get(t.occurrence.path)||0,layers:s?s.scene.copperLayers.map(r=>({id:Number(r.id),name:String(r.name),color:Ci(Ni(r,s)),visible:!e.has(Number(r.id))})):[]}})}function gS(t){return k?(k.emphasisSets=t,Yb()):null}function Yb(){if(!k)return[];let t=new Map;for(let[n,i]of k.groups)t.set(n,i.map(()=>null));let e=new Map;for(let n of k.groups.values())n.forEach((i,o)=>e.set(i.key,o));k.emphasisBounds=new Map;let s=k.emphasisSets.map(n=>{let i={key:n.key,color:n.color,lit:0,unresolved:[]},o=[];k.emphasisBounds.set(n.key,o);for(let c of n.members){let l=k.placements.get(c.occurrence),d=l?.board;if(!d){let g=l?l.standIn==="loading"||l.standIn==="building"?"loading":l.standIn==="restricted"?"restricted":"not-drawn":"not-drawn";i.unresolved.push({occurrence:c.occurrence,net:c.net,reason:g});continue}let f=gs(d.scene.nets,c.net),b=Number(f?.id)||0;if(!b){i.unresolved.push({occurrence:c.occurrence,net:c.net,reason:"unknown-net"});continue}let m=t.get(d.key),h=e.get(c.occurrence);if(!m||h==null)continue;m[h]=m[h]||new Map,m[h].has(b)||m[h].set(b,n.mark),i.lit+=1;let u=Rs(f.boundsMm);u&&o.push({occurrence:c.occurrence,box:Rt(l.matrix,u)})}return i}),r=k.emphasisSets.length>0;for(let n of st())n.renderer.setOccurrenceEmphasis(r&&t.get(n.key)||null,{dimCopper:r});if(M.isolateNet)for(let n of st())_i(n);let a=JSON.stringify(s)!==JSON.stringify(k.emphasisReport);return k.emphasisReport=s,a&&k.onEmphasis?.(s),s}function mS(t=null,e=null){let s=[];for(let[a,n]of k?.emphasisBounds||[])if(!(t!=null&&a!==String(t)))for(let i of n)(e==null||i.occurrence===e)&&s.push(i.box);let r=Ns(s);return r?(L.frame(r),!0):!1}function yS(){k?.bounds&&L.frame(k.bounds)}function vS(t){let e=k?.placements.get(String(t));return e&&L.frame(e.worldBounds),!!e}function wS(t){let e=[];for(let r of Array.isArray(t)?t:[]){let a=k?.placements.get(String(r?.occurrence));if(a&&!r?.reference){a.worldBounds&&e.push(a.worldBounds);continue}let n=a?.board?.scene.componentFeatures.get(String(r?.reference)),i=n?a.board.scene.features.get(Number(n.featureId))?.bounds:null;i&&e.push(Rt(a.matrix,i))}let s=Ns(e);return s?(L.frame(s),!0):!1}var sl=.001,xS=90,ub=["#e5484d","#30a46c","#3e63dd"],Dc=["X","Y","Z"],MS="http://www.w3.org/2000/svg";function Jb(t,e){if(!t||!e)return!1;let s=is(t),r=is(e),a=[...s.translationMm,...s.rotation],n=[...r.translationMm,...r.rotation];return a.every((i,o)=>Math.abs(i-n[o])<1e-6)}function kS(){return{allowed:!1,enabled:!1,space:"world",target:null,preview:null,drag:null,snap:{...ns}}}function Qb(){let t=k.baseDescriptor;return!t||!k.move.target||!k.move.preview?t:Eu(t,k.move.target,k.move.preview)}function ua(){k.baseDescriptor&&(k.descriptor=Qb(),Qs({relabel:!1}),ag())}function rl(){let t=k.move.target;return t?k.baseDescriptor?.occurrences.find(e=>e.path===t)??null:null}function Zb(){let t=k.move,e=rl();return{allowed:t.allowed,enabled:t.enabled,space:t.space,snap:{...t.snap},dragging:!!t.drag,target:e?{occurrence:e.path,instanceId:e.instanceId,displayPath:e.displayPath,label:e.label,kind:e.kind,restricted:!!e.restricted,pose:is(t.preview??e.pose),source:t.preview?"manual":e.pose?.source??"default",unsaved:!!t.preview}:null}}function St(t){k.onMove?.({phase:t,...Zb()})}function SS(t){k.move.allowed=!!t,k.move.allowed||rr(),!k.move.allowed&&k.move.enabled&&yi(!1)}function yi(t,{space:e}={}){let s=!!t&&k.move.allowed;s!==k.move.enabled&&(s||tg(),k.move.enabled=s,e&&(k.move.space=e==="local"?"local":"world"),s&&(k.boardSelected=!0,fa({quiet:!0})),St("mode"))}function eg(t){k.move.space=t==="local"?"local":"world",St("mode")}function al(){return k.bodyKey??k.standInKey??Ii()}function fa({quiet:t=!1}={}){if(!k)return;let e=al(),s=k.move.enabled&&e!=null?Su(k.baseDescriptor,e):null,r=s?.movable===!0&&s.parent==null?s.path:null;r!==k.move.target&&(tg(),k.move.target=r,t||St("target"))}function tg(){let t=!!k.move.preview;k.move.drag=null,k.move.preview=null,k.move.target=null,t&&ua()}function ES(t){k?.move.target&&(k.move.preview=t?is(t):null,ua(),St("preview"))}function nl(){!k||!k.move.preview&&!k.move.drag||(k.move.drag=null,k.move.preview=null,ua(),St("cancel"))}function AS(){let t=`${k.move.target}/`,e=Ns(k.placed.filter(s=>s.occurrence.path===k.move.target||s.occurrence.path.startsWith(t)).map(s=>s.worldBounds));return e?[0,1,2].map(s=>(e[s]+e[s+3])/2/sl):null}function ds(t){if(!Ae)return null;let e=Xa(Ae.matrix,ue(t,sl),Ae.viewport);if(!e)return null;let s=z.getBoundingClientRect();return[e.x*s.width/z.width,e.y*s.height/z.height]}function TS(){let t=Mt;if(!t)return;let e=k?.move.enabled?rl():null,s=e&&typeof e.move=="object"?e.move:null,r=s?k.move.preview??e.pose:null,a=k?.move.enabled&&e&&Ae?s?.pivot==="origin"?[...r.translationMm]:AS():null,n=a?ds(a):null;if(!n){t.toggleAttribute("hidden",!0),k&&(k.gizmo=null);return}t.toggleAttribute("hidden",!1),t.firstChild||IS(t);let{right:i,back:o}=L.basis(),c=ds(ke(a,i)),l=c?Math.hypot(c[0]-n[0],c[1]-n[1]):0;if(!(l>1e-6)){t.toggleAttribute("hidden",!0);return}let d=xS/l,f=e?k.move.preview??e.pose:null,b=f&&(s||k.move.space==="local")?xu(f):lo,m=[];b.forEach((u,g)=>{let p=ds(ke(a,ue(u,d))),y=t.querySelector(`[data-part="t${g}"]`),v=p&&Math.hypot(p[0]-n[0],p[1]-n[1])>12&&(!s||(s.translate||[]).includes(g));if(y.style.display=v?"":"none",v){let T=y.querySelector("line");T.setAttribute("x1",n[0]),T.setAttribute("y1",n[1]),T.setAttribute("x2",p[0]),T.setAttribute("y2",p[1]),y.querySelector("circle").setAttribute("cx",p[0]),y.querySelector("circle").setAttribute("cy",p[1]),y.querySelector("text").setAttribute("x",p[0]+9),y.querySelector("text").setAttribute("y",p[1]-7)}let w=Au(u),x=Qe(u,w),E=[];for(let T=0;T<=64;T+=1){let R=T/64*Math.PI*2,I=ds(ke(a,ue(ke(ue(w,Math.cos(R)),ue(x,Math.sin(R))),d*.7)));I&&E.push(`${I[0].toFixed(1)},${I[1].toFixed(1)}`)}let A=t.querySelector(`[data-part="r${g}"]`);A.setAttribute("points",E.join(" ")),A.style.display=s&&!(s.rotate||[]).includes(g)?"none":"",m.push({axis:u,pxPerMm:p?[(p[0]-n[0])/d,(p[1]-n[1])/d]:[0,0]})});let h=t.querySelector('[data-part="pivot"]');h.setAttribute("cx",n[0]),h.setAttribute("cy",n[1]),k.gizmo={center:n,pivot:a,handles:m,back:o,limits:s}}function IS(t){let e=(s,r)=>{let a=document.createElementNS(MS,s);for(let[n,i]of Object.entries(r))a.setAttribute(n,i);return a};ub.forEach((s,r)=>{let a=e("polyline",{"data-part":`r${r}`,class:"ring",stroke:s,fill:"none"}),n=e("title",{});n.textContent=`Rotate about ${Dc[r]}`,a.append(n),t.append(a)}),ub.forEach((s,r)=>{let a=e("g",{"data-part":`t${r}`,class:"arrow",stroke:s,fill:s}),n=e("title",{});n.textContent=`Move along ${Dc[r]}`;let i=e("text",{stroke:"none"});i.textContent=Dc[r],a.append(n,e("line",{}),e("circle",{r:6}),i),t.append(a)}),t.append(e("circle",{"data-part":"pivot",r:4,class:"pivot"})),t.append(e("text",{"data-part":"readout",class:"readout"})),t.addEventListener("pointerdown",_S),t.addEventListener("pointermove",RS),t.addEventListener("pointerup",CS),t.addEventListener("pointercancel",()=>sg())}function _S(t){let e=t.target.closest?.("[data-part]")?.dataset.part;if(!k||!e||!k.gizmo||!/^[tr][012]$/.test(e))return;let s=rl();if(!s)return;t.preventDefault(),t.stopPropagation();let r=k.gizmo.limits;if(r&&!((e[0]==="t"?r.translate:r.rotate)||[]).includes(Number(e[1])))return;let a=Mt.getBoundingClientRect();k.move.drag={kind:e[0]==="t"?"translate":"rotate",snapDeg:r?.rotateSnapDeg??null,handle:k.gizmo.handles[Number(e[1])],start:[t.clientX-a.left,t.clientY-a.top],startPose:is(k.move.preview??s.pose),hadPreview:!!k.move.preview,center:k.gizmo.center,pivot:k.gizmo.pivot,back:k.gizmo.back,changed:!1};try{Mt.setPointerCapture(t.pointerId)}catch{}}function RS(t){let e=k?.move.drag;if(!e)return;let s=Mt.getBoundingClientRect(),r=[t.clientX-s.left,t.clientY-s.top],a=t.shiftKey,n=uo(k.move.snap),i,o;if(e.kind==="translate"){let c=a?n.fineMm:n.mm,l=ho(yu([r[0]-e.start[0],r[1]-e.start[1]],e.handle.pxPerMm),c);i=Mu(e.startPose,e.handle.axis,l),o=`${l>=0?"+":""}${l.toFixed(a||c<1?1:0)} mm`}else{let c=wu(e.handle.axis,e.back,vu(e.center,e.start,r))*180/Math.PI,l=e.snapDeg??(a?n.fineDeg:n.deg),d=ho(c,l);i=ku(e.startPose,e.handle.axis,d*Math.PI/180,e.pivot),o=`${d>=0?"+":""}${d.toFixed(0)}\xB0`}e.changed=e.changed||!Jb(i,e.startPose),k.move.preview=is(i),NS(o,r),ua(),St("preview")}function NS(t,e){let s=Mt.querySelector('[data-part="readout"]');s.textContent=t,s.setAttribute("x",e[0]+14),s.setAttribute("y",e[1]-10)}function CS(t){let e=k?.move.drag;e&&(Mt.hasPointerCapture?.(t.pointerId)&&Mt.releasePointerCapture(t.pointerId),k.move.drag=null,Mt.querySelector('[data-part="readout"]').textContent="",e.changed?St("commit"):e.hadPreview||nl())}function sg(){let t=k?.move.drag;return t?(k.move.drag=null,k.move.preview=t.hadPreview?t.startPose:null,Mt.querySelector('[data-part="readout"]').textContent="",ua(),St("cancel"),!0):!1}function BS(t,e){let s=k.move;if(e==="escape"){if(Bt&&!Bt.hidden)Bt.hidden=!0;else if(!rr()){if(!sg())if(s.preview)nl();else if(s.enabled)yi(!1);else return!1}return!0}if(e==="m"&&s.allowed)yi(!s.enabled);else if(e==="l"&&s.enabled)eg(s.space==="world"?"local":"world");else if(e==="enter"&&s.preview&&!s.drag)St("commit");else if(t.key==="?")rg(!!Bt?.hidden);else if(e==="a")L.frame(k.bounds||bs());else return!1;return!0}function rg(t){Bt&&(Bt.hidden=!t)}function OS(t){k&&(k.showLabels=!!t,As&&(As.hidden=!k.showLabels))}function ag(){if(!k)return;let t=Hp(k.baseDescriptor,k.descriptor),e=JSON.stringify([...t]),s=Vp(k.showHarnesses,k.harnesses);if(s===k.harnessSignature&&e===k.harnessMoved)return;s!==k.harnessSignature&&(k.drawnHarnesses=new Map),k.harnessSignature=s,k.harnessMoved=e,k.showHarnesses||rr(),k.harnessTubes=[];let r=Lc;for(let a of k.showHarnesses?Wp(k.harnesses,t):[]){let n=k.drawnHarnesses.get(a.harness);(n?.entry!==a||n.used>r)&&(n={entry:a,...Jp(Gp([a]),r)},k.drawnHarnesses.set(a.harness,n)),r-=n.used;for(let i of n.tubes)k.harnessTubes.push(i)}k.scene.setTubes(k.harnessTubes,ng),k.harnessOverlay.signature="",fg(),Be.key=""}var ng=t=>zp(t,k.harnessEmphasis);function PS({selected:t=[],lit:e=null}={}){k&&(k.harnessEmphasis={selected:new Set(t),lit:e&&new Set(e)},k.scene.setTubeColors(ng),Be.key="")}function FS(t){k&&(k.routeMode=!!t,k.routeMode||(rr(),z?.style.cursor==="grab"&&(z.style.cursor="")))}function ig(t){let{right:e}=L.basis(),s=ds(t),r=ds(ke(t,e));return s&&r?Math.hypot(r[0]-s[0],r[1]-s[1]):0}function il(t){if(!k?.harnessTubes.length||!Ae)return null;let e=z.getBoundingClientRect(),s=k.routeMode?10:5,r=rb(k.harnessTubes,[t.clientX-e.left,t.clientY-e.top],ds,ig,s);return r?{tube:k.harnessTubes[r.index],pointMm:r.pointMm}:null}function og(t,e=!1){k&&(qe(),k.onHarness?.({type:"select",harness:t.harness,kind:t.kind,id:String(t.id),...t.pointMm?{pointMm:[...t.pointMm]}:{},shiftKey:!!e}))}function ol(t,e){k?.onHarness?.({type:"drag",phase:t,...sb(e)})}function cg(t,e){let s=eb({harness:e.harness,target:e,fromMm:e.fromMm,startPx:[t.clientX,t.clientY],basis:L.basis(),pxPerMm:ig(e.fromMm)});return s.pointerId=t.pointerId,s.capture=e.capture||"canvas",k.harnessDrag=s,s}function lg(t){let e=k?.harnessDrag;if(!e)return!1;let s=tb(e,[t.clientX,t.clientY]);return s&&(k.harnessDrag={...s.drag,pointerId:e.pointerId,capture:e.capture}),s&&k.routeMode&&k.move.allowed&&ol(s.phase,k.harnessDrag),!0}function dg(t){let e=t?.capture==="overlay"?ca:z;try{t?.pointerId!=null&&e?.hasPointerCapture?.(t.pointerId)&&e.releasePointerCapture(t.pointerId)}catch{}}function ug(t){let e=k?.harnessDrag;if(!e)return!1;if(dg(e),k.harnessDrag=null,k.routeMode&&k.move.allowed&&e.moved)return ol("end",e),!0;let s=e.target.kind==="segment"?{...e.target,harness:e.harness,pointMm:e.fromMm}:{...e.target,harness:e.harness};return og(s,t.shiftKey),!0}function rr(){let t=k?.harnessDrag;return t?(dg(t),k.harnessDrag=null,t.moved&&k.routeMode&&k.move.allowed&&ol("cancel",t),!0):!1}function LS(t){!k?.routeMode||!z||(z.style.cursor=il(t)?"grab":"")}var jS="http://www.w3.org/2000/svg";function pt(t,e={}){let s=document.createElementNS(jS,t);for(let[r,a]of Object.entries(e))s.setAttribute(r,a);return s}function fg(){let t=ca;if(!k||!t)return;if(!k.showHarnesses){t.replaceChildren(),t.toggleAttribute("hidden",!0),k.harnessOverlay={signature:"",items:[]};return}let e=JSON.stringify(k.harnesses.map(i=>[i.harness,i.handles??null,i.flags??null]));if(e===k.harnessOverlay.signature)return;let{handles:s,flags:r}=Kp(k.harnesses),a=[],n=[];for(let i of r){let o=pt("g",{class:`harness-flag ${i.kind}`});o.append(pt("circle",{r:15,class:"flag-ring"}));let c=Math.max(26,i.label.length*5.6+10);o.append(pt("rect",{x:20,y:-9,width:c.toFixed(1),height:18,rx:9,class:"flag-pill"}));let l=pt("text",{x:25,y:4,class:"flag-label"});l.textContent=i.label,o.append(l),a.push(o),n.push({key:`flag:${i.harness}:${i.kind}:${i.id}`,atMm:i.atMm,node:o})}for(let i of s){let o=`handle:${i.harness}:${i.kind}:${i.id}`,c=pt("g",{class:`harness-handle ${i.kind}${i.selected?" selected":""}`,"data-harness-handle":o,role:"button"});i.selected&&c.append(pt("circle",{r:11,class:"handle-halo"})),i.kind==="branch-point"?c.append(pt("polygon",{points:"0,-6.5 6.5,0 0,6.5 -6.5,0",class:"handle-body"})):i.kind==="auto"?c.append(pt("circle",{r:6,class:"handle-body auto"})):c.append(pt("circle",{r:6,class:"handle-body"}),pt("circle",{r:2,class:"handle-dot"}));let l=pt("title");l.textContent=i.kind==="waypoint"?"Waypoint":i.kind==="branch-point"?"Branch point":"Automatic breakout",c.append(l),a.push(c),n.push({key:o,harness:i.harness,kind:i.kind,id:i.id,positionMm:i.positionMm,atMm:i.positionMm,node:c})}t.replaceChildren(...a),t.toggleAttribute("hidden",!n.length),k.harnessOverlay={signature:e,items:n}}function DS(){let t=ca;if(!t||!k)return;if(!k.showHarnesses){t.toggleAttribute("hidden",!0);return}fg();let e=k.harnessOverlay.items;if(t.toggleAttribute("hidden",!e.length),!(!e.length||!Ae))for(let s of e){let r=ds(s.atMm);s.node.style.display=r?"":"none",r&&s.node.setAttribute("transform",`translate(${r[0].toFixed(1)} ${r[1].toFixed(1)})`)}}function US(){let t=ca;t&&(t.addEventListener("pointerdown",e=>{let s=e.target.closest?.("[data-harness-handle]");if(!k||!s)return;let r=k.harnessOverlay.items.find(a=>a.key===s.dataset.harnessHandle);if(!(!r||r.positionMm==null)){e.preventDefault(),e.stopPropagation(),cg(e,{harness:r.harness,kind:r.kind,id:r.id,fromMm:r.positionMm,capture:"overlay"});try{t.setPointerCapture(e.pointerId)}catch{}}}),t.addEventListener("pointermove",e=>{lg(e)&&e.preventDefault()}),t.addEventListener("pointerup",e=>{ug(e)&&e.preventDefault()}),t.addEventListener("pointercancel",()=>rr()))}function zS(){As&&(k.labelsDrawn=null,As.replaceChildren(...k.placed.filter(t=>!t.child).map(t=>{let e=document.createElement("div");e.className=`scene-label${t.standIn?` stand-in ${t.standIn}`:""}`;let s=document.createElement("strong");s.textContent=t.occurrence.label||t.occurrence.displayPath||t.occurrence.path,e.append(s);let r=t.standIn?Qr[t.standIn]?.label:"";if(r){let a=document.createElement("span");a.textContent=r,e.append(a)}return t.label=e,e})))}function GS(){if(!As||!Ae)return;if(As.hidden=!k.showLabels,!k.showLabels){k.labelsDrawn=null;return}let t=z.getBoundingClientRect(),e=al(),s=`${e}|${t.width}x${t.height}|${Array.prototype.join.call(Ae.matrix,",")}`;if(k.labelsDrawn?.placed===k.placed&&k.labelsDrawn.key===s)return;k.labelsDrawn={placed:k.placed,key:s};let r=t.width/Math.max(1,z.width),a=t.height/Math.max(1,z.height);for(let n of k.placed){if(!n.label)continue;let[i,o,,c,l,d]=n.worldBounds,f=Xa(Ae.matrix,[(i+c)/2,(o+l)/2,d],Ae.viewport),b=f&&f.x>=0&&f.y>=0&&f.x<=z.width&&f.y<=z.height;n.label.hidden=!b,b&&(n.label.style.transform=`translate(${(f.x*r).toFixed(1)}px, ${(f.y*a).toFixed(1)}px) translate(-50%, -100%)`),n.label.classList.toggle("selected",e===n.occurrence.path)}}var Be={scene:null,key:"",matrix:new Float32Array(16),at:0,movedAt:0,interactive:!1};function KS(t,e,s){let r=Ae.matrix,a=!1;for(let h=0;h<16;h+=1)if(r[h]!==Be.matrix[h]){a=!0;break}let n=!1;if(Be.scene!==k.scene&&(Be.scene=k.scene,n=!0,a=!0),a){let h=!n&&Be.at>0;return Be.matrix.set(r),Be.key="",Be.at=t,h&&(Be.movedAt=t),Be.interactive=h,!0}let i=[z.width,z.height,M.showBoard,M.showComponents,M.isolateNet,M.activeNetId,M.selectedFeatureId,M.selectedOccurrence,k.showLabels,k.explode,s,Zs(),al(),k.scene.tubeVersion];for(let h of k.scene.renderers){let u=e.get(h);i.push(h.version,h.occurrenceCount,h.selectedOccurrence,h.dimCopper,h.standIn?h.boxColor.join(","):"",u?[...u.visibleLayers].join(","):"",u?.layerOffsets?Array.prototype.join.call(u.layerOffsets,","):"")}let o=i.join("|"),c=!!(s||M.activeNetId||M.selectedFeatureId),l=o!==Be.key,d=c&&t-Be.at>=Cg,f=Be.interactive&&t-Be.movedAt>=Bg;if(!(f||l||d||t-Be.at>Ng))return!1;let m=Be.interactive&&!f&&M.dragging;return Be.interactive=m,Be.key=o,Be.at=t,!0}function hg(t){return{isCurrent(){return Ce(t)},nets:()=>S.scene.nets,quietly(e){Ve=!0;try{e()}finally{Ve=!1}},takeEcho(e){let s=oh(e,Kc);return Kc=null,s},selectNet:bl,selectFeature:Is,selectComponent:gl,clearSelection:qe,anyEmphasis:ar,showNetProbe:ll,restoreVisibility:yg,isolating:()=>M.isolateNet,isolateLitNets:er,setNetIsolation:nr,setGpuBudget(e){M.gpuBudgetBytes=e;for(let s of k?k.boards.values():[S])s.tiersCheckedAt=0},setStatsOverlay:Ag,stats:Eg,pickAt(e,s){return em(e,s)},getViewState:pg,setLayerVisible:Ug,applyLayerPreset:zg,setShowBoard:Gg,setShowComponents:Kg,setShowPlaceholders:_E,setRealisticColors:CE,setBoardLayerVisible:NE,setSeparation:Vg,setNavigationSensitivity:Hg,showNetLayers:pl}}function VS(){we.depth?.destroy(),Object.assign(we,{canvas:null,context:null,depth:null,depthView:null,width:0,height:0}),wi.clear(),xi.clear(),hs=null}function Et(){!gi||jc||(jc=!0,queueMicrotask(()=>{jc=!1,gi?.(pg())}))}function pg(){let t=M.mode==="3d"?S.visible3dLayers:S.desiredCompareLayers;return{mode:M.mode,layers:S.scene.copperLayers.map(e=>({id:Number(e.id),name:String(e.name),color:Ci(Ni(e)),visible:t.has(Number(e.id))})),boardLayers:RE(),showBoard:M.showBoard,showComponents:M.showComponents,showPlaceholders:M.showPlaceholders,realisticColors:M.realisticColors,separation:k?k.separation.get(lb())||0:M.separation,navigationSensitivity:M.navigationSensitivity,isolateNet:M.isolateNet,hasNet:!!M.activeNetId||ar(),...k?{boards:bS(),selectedBoard:lb()}:{}}}function Ri(t,e=null){if(k?.move.enabled&&fa(),Ve)return;Kc=t;let s=k?.bodyKey??(S.renderer&&!S.renderer.identityOnly?S.renderer.occurrenceKeys[M.selectedOccurrence]:null),r=t&&s!=null?{...t,occurrence:s}:t;la?.(r&&e?{...r,part:e}:r)}function HS(t){let e=S.renderer?.occurrenceKeys.indexOf(String(t))??-1;e>=0&&(M.selectedOccurrence=e)}function cl(t){if(!t||!S.renderer||S.renderer.identityOnly)return t;let e=S.renderer.occurrenceMatrices[M.selectedOccurrence];return e?Rt(e,t):t}function bg(t,e=null){return t?{kind:"net",sourceContext:"3D",netName:String(t.name||""),netUid:String(t.uid||"")||void 0,netCode:Number(t.id||0)||void 0,featureId:Number(e?.id||0)||void 0,uuid:String(e?.sourceUid||"")||void 0}:null}function gg(t,e=S){if(!t)return null;let s=tr(t),r=String(t.padNumber||t.pin||t.pinNumber||""),a=e.scene.nets.find(n=>Number(n.id)===Number(t.netId||0));if(s&&r)return{kind:"terminal",sourceContext:"3D",reference:s,pin:r,netUid:a?.uid,netName:a?.name,netCode:a?Number(a.id):void 0,uuid:String(t.sourceUid||"")||void 0,featureId:Number(t.id||0)||void 0};if(s){let n=Qc(s,e);return{kind:"component",sourceContext:"3D",reference:s,componentUid:n?.uid,uuid:String(t.sourceUid||"")||void 0,featureId:Number(t.id||0)||void 0}}return bg(a,t)}function mg(){M.showBoard=!0,M.showComponents=!0,Ts(),typeof We=="function"&&We()}function ar(){return oa().size>0||!!k?.emphasisSets.length}function oa(){let t=new Set(S.highlightedNetIds);return M.activeNetId&&t.add(Number(M.activeNetId)),t}function ll(){if(!k&&S.analytic){(M.showBoard||M.showComponents)&&(M.savedShowBoard=M.showBoard,M.savedShowComponents=M.showComponents);return}Hl(M),Ts(),typeof We=="function"&&We()}function yg(){ql(M),Ts(),typeof We=="function"&&We()}async function vg(t,e,s={}){let r=t.semanticGeometry.assets?.scene_manifest||t.semanticGeometry.semantic_gltf?.path,a=performance.now();if(t.semanticGeometry.analytic){if(!await Yk(t,e,s))return!1}else if(r){if(t.scene.manifestUrl=new URL(r,location.href).toString(),t.scene.manifest=await wg(t.scene.manifestUrl,t),s.scene_manifest_fetch_parse_ms=performance.now()-a,!Ce(e))return!1;if(t.scene.manifest.schema!=="prism.semantic_gltf_a0")throw new Error(`Unsupported scene schema: ${t.scene.manifest.schema}`)}else t.scene.manifest={schema:"prism.semantic_gltf_partial.a0",bbox:null,layers:[],nets:[],objectFeatures:[],components:[],tiles:[],barrels:[]},s.scene_manifest_fetch_parse_ms=0;a=performance.now(),t.scene.layers=t.scene.manifest.layers||[],t.scene.copperLayers=t.scene.layers.filter(i=>i.role==="copper"||String(i.name).endsWith(".Cu")),t.scene.nets=t.scene.manifest.nets||[];for(let i of t.scene.manifest.objectFeatures||[])t.scene.features.set(Number(i.id),{...i,bounds:Rs(i.boundsMm)});for(let i of t.scene.manifest.components||[])t.scene.componentFeatures.set(i.designator,i),t.scene.features.set(Number(i.featureId),{...i,kind:"component",sourceUid:i.uid,netId:0,bounds:Rs(i.boundsMm)});for(let i of t.scene.manifest.tiles||[])t.scene.tiles.set(i.id,i);s.scene_manifest_index_ms=performance.now()-a;let n=kg(t);for(let i of n)t.compareLayers.add(i),t.desiredCompareLayers.add(i);for(let i of t.scene.copperLayers)t.visible3dLayers.add(Number(i.id));return!0}async function qS(t,e={},s=null){let r=performance.now(),a=S.semanticGeometry.assets?.components_glb,n=typeof navigator<"u"&&typeof navigator.deviceMemory=="number"&&navigator.deviceMemory<=4,i=a&&!S.deferComponents&&!n?Pb(a,S).catch(()=>null):null,o=S.semanticGeometry.analytic?cs.create(z).then(f=>(ls.prewarm(f),f)):null;if(!await vg(S,t,e)){o&&o.then(f=>f?.dispose?.()).catch(()=>{});return}let c=performance.now();if(S.renderer=o?await o:await cs.create(z),e.webgpu_renderer_create_ms=performance.now()-c,!Ce(t)){S.renderer?.dispose?.(),S.renderer=null;return}S.renderer.setBarrels(ko(S.scene.manifest.barrels,S.scene.manifest.layers)),ba(),c=performance.now();let l=await Lb(t,S,e);if(e.board_fetch_parse_upload_ms=performance.now()-c,!Ce(t)||(S.scene.runtimeBounds=l||or(S.scene.manifest.bbox),L=new lr(S.scene.runtimeBounds),L.setNavigationSensitivity(M.navigationSensitivity),na&&(await WS(t),!Ce(t)||(await XS(t),!Ce(t)))))return;c=performance.now(),fl(),Yg(),na&&(UE(),DE()),qg(),rm(),e.controls_and_bindings_ms=performance.now()-c;let d={"board-ready":"Board ready \xB7 components and semantic layers are still generating","components-ready":"Board and components ready \xB7 semantic layers are still generating","semantic-ready":"WebGPU semantic glTF active"};if(Si.textContent=d[S.viewerReadiness.stage]||"Loading 3D assets",Ys(t),S.semanticGeometry.assets?.components_glb&&!S.deferComponents){let f=performance.now();dl(t,S,i).then(()=>{Ce(t)&&(pb(l),S.renderer?.invalidate?.(),s?.({schema:"prism.semantic_viewer_performance.a0",milestone:"components-loaded",readiness_stage:S.viewerReadiness.stage,elapsed_ms:performance.now()-f,bytes_loaded:S.loadedBytes}))}).catch(()=>{})}else pb(l);c=performance.now(),await new Promise(f=>requestAnimationFrame(f)),e.first_frame_wait_ms=performance.now()-c,e.boot_total_ms=performance.now()-r}async function WS(t=He){let e=S.semanticGeometry.assets?.schematic_native_manifest||S.semanticGeometry.schematic_vector?.path||S.semanticGeometry.schematic_scene?.path,s=S.semanticGeometry.assets?.schematic_manifest||S.semanticGeometry.schematic_world?.path,r=ce("[data-workspace=schematic]");if(!e&&!s){r.disabled=!0,r.title="No schematic world assets are available";return}let a=[e,s].filter(Boolean),n=null;for(let o of a)try{Y.manifestUrl=new URL(o,location.href).toString();let c=await kn.create(Je,Y.manifestUrl);if(!Ce(t))return;D=c,D.setFlowOverlayCanvas(hi);break}catch(c){if(n=c,D=null,o===s)throw c}if(!D)throw n||new Error("Failed to load schematic viewer assets");Y.manifest=D.manifest,Y.pages=D.pages,Y.byId=new Map(Y.pages.map(o=>[o.id,o])),M.selectedPageId=Y.pages[0]?.id||"",D.selectedPageId=M.selectedPageId,!["native","legacy","webgpu"].includes(String(Y.rendererMode).toLowerCase())&&(he=An.create(fi,Y.manifestUrl,Y.manifest,D.featuresByPage,{onSelect:AE,onBlank:pa,onHighlightNet:Lg,onOpenPage:SE,onFallback:o=>{Y.domFallbackReason=o,console.warn(o)}}),he.preloadPages(Y.pages)),D.preloadOverview()}async function XS(t=He){let e=S.semanticGeometry.assets?.bom||S.semanticGeometry.bom?.path,s=ce("[data-workspace=bom]");if(!e){s&&(s.disabled=!0,s.title="No BoM artifact is available");return}try{let r=await Aa.create(pi,new URL(e,location.href).toString(),{onSelectReference:a=>gl(a,!0)});if(!Ce(t))return;gt=r}catch(r){if(!Ce(t))return;console.warn(r),s&&(s.disabled=!0,s.title=r?.message||"BoM artifact could not be loaded")}}async function wg(t,e=S){if(e.assetCache)return e.assetCache.fetchJson(String(t));let s=await fetch(t,{cache:"default"});if(!s.ok)throw new Error(`Failed to load ${t}: ${s.status}`);return s.json()}var $S=24*1024*1024,Ss={bytes:0,waiting:null};async function YS(t){for(;;){if(Ss.bytes===0||Ss.bytes+t<=$S){Ss.bytes+=t,Ss.waiting??=new Promise(e=>requestAnimationFrame(()=>{Ss.bytes=0,Ss.waiting=null,e()}));return}await Ss.waiting}}function JS(t){return Sf(t.position.length/3,t.indices.length)}function xg(t,e){return t?"all":e?"lit":"none"}function Mg(){return M.mode!=="layer"?S.visible3dLayers:ie.phase==="reveal"?ZS(ie.previous,ie.target):S.compareLayers}function kg(t=S){let e=t.scene.copperLayers.map(s=>Number(s.id)).filter(Number.isFinite);return e.length?e.length===1?new Set([e[0]]):new Set([e[0],e[e.length-1]]):new Set}function QS(){let t=S.desiredCompareLayers.size?S.desiredCompareLayers:S.compareLayers;return t.size?new Set([...t].map(Number)):kg()}function ZS(...t){let e=new Set;for(let s of t)for(let r of s||[])e.add(Number(r));return e}function bs(t=S){return t.scene.runtimeBounds||or(t.scene.manifest?.bbox)}function Sg(t,e){let{back:s}=L.basis(),r=!!(e||L.orthographic);return{eye:ke(L.focus,ue(s,L.distance)),orthographic:r,pixelScale:r?t/Math.max(1e-9,L.orthoScale):t/2/Math.tan(L.fov/2)}}function Eg(){if(k)return eE();let t=S.renderer?.cullCounts||{full:0,board:0,body:0,box:0,culled:0},e=!S.renderer||S.renderer.identityOnly;return{occurrences:S.renderer?.occurrenceMatrices.length||0,lod:e?{full:1,board:0,body:0,box:0,culled:0}:{...t},triangles:S.renderer?.frameStats.triangles||0,draws:S.renderer?.frameStats.draws||0,highlightDraws:S.renderer?.frameStats.highlightDraws||0,highlightPixels:S.renderer?.frameStats.highlightPixels||0,gpuMemoryBytes:S.renderer?.gpuMemoryBytes()||0,gpuBreakdown:S.renderer?.gpuMemoryBreakdown()||null,gpuBudgetBytes:M.gpuBudgetBytes,componentTier:S.scene.componentTier,componentEvictions:S.scene.componentEvictions,tileEvictions:S.tileEvictions,visibleTileMisses:S.visibleTileMisses||0,cache:S.assetCache?S.assetCache.summary():{enabled:!1},frameIntervalMs:M.frameIntervalMs,frameIntervalP95Ms:M.frameIntervalP95Ms,frameCpuMs:M.frameCpuMs,frameCpuP95Ms:M.frameCpuP95Ms,fps:M.fps}}function eE(){let t=st(),e=t.map(s=>s.scene.componentTier);return{occurrences:k.scene.occurrenceCount||0,lod:k.scene.cullCounts(),triangles:k.scene.frameStats.triangles,draws:k.scene.frameStats.draws,gpuMemoryBytes:k.scene.gpuMemoryBytes(),gpuBreakdown:k.scene.gpuMemoryBreakdown(),gpuBudgetBytes:M.gpuBudgetBytes,componentTier:`${e.filter(s=>s==="loaded").length}/${t.length} loaded`,componentEvictions:t.reduce((s,r)=>s+r.scene.componentEvictions,0),tileEvictions:t.reduce((s,r)=>s+r.tileEvictions,0),visibleTileMisses:t.reduce((s,r)=>s+(r.visibleTileMisses||0),0),cache:t.find(s=>s.assetCache)?.assetCache.summary()||{enabled:!1},frameIntervalMs:M.frameIntervalMs,frameIntervalP95Ms:M.frameIntervalP95Ms,frameCpuMs:M.frameCpuMs,frameCpuP95Ms:M.frameCpuP95Ms,fps:M.fps}}function Ag(t){M.showStats=!!t,ra&&(ra.hidden=!M.showStats),Tg()}function Tg(){if(!ra||!M.showStats)return;let t=Eg(),{full:e,board:s,body:r,box:a,culled:n}=t.lod,i=[["Occurrences",`${t.occurrences} (${e+s+r+a} visible)`],["Detail",`${e} full \xB7 ${s} board \xB7 ${r} body \xB7 ${a} box \xB7 ${n} culled`],["Triangles",t.triangles.toLocaleString()],["Draws",t.draws.toLocaleString()],["GPU memory",`${(t.gpuMemoryBytes/1048576).toFixed(1)} / ${(t.gpuBudgetBytes/1048576).toFixed(0)} MB`],["Components",`${t.componentTier}${t.componentEvictions?` \xB7 ${t.componentEvictions} evicted`:""}`],["Cache",t.cache.enabled?`${t.cache.hits} hits \xB7 ${t.cache.misses} misses \xB7 ${(t.cache.bytes/1048576).toFixed(0)} MB`:"off"],["Frame",`${t.frameIntervalMs.toFixed(1)} ms \xB7 p95 ${t.frameIntervalP95Ms.toFixed(1)}`],["CPU",`${t.frameCpuMs.toFixed(2)} ms \xB7 p95 ${t.frameCpuP95Ms.toFixed(2)}`],["FPS",t.fps.toFixed(0)]];ra.innerHTML=i.map(([o,c])=>`<dt>${o}</dt><dd>${c}</dd>`).join("")}async function dl(t=He,e=S,s=null){let r=e.semanticGeometry.assets?.components_glb;if(!r||e.scene.componentTier!=="idle")return;e.scene.componentTier="loading";let a;try{let d=new URL(r,location.href).toString(),f=(s?await s:null)||await(Hc(e)?Hc(e)(d):fetch(d,{cache:"no-store"}).then(b=>{if(!b.ok)throw new Error(`Failed to load ${d}: ${b.status}`);return b.arrayBuffer()}));if(!Ce(t)){e.scene.componentTier="idle";return}a=await pu(f,{componentFeatures:e.scene.componentFeatures,zOffset:Number(e.scene.manifest?.componentsZOffsetMm||0)/1e3})}catch(d){if(Ce(t)){let f=Kl(e.scene.componentFailures,performance.now());e.scene.componentFailures=f.failures,e.scene.componentRetryAt=f.retryAt,e.scene.componentTier="failed"}throw d}if(!Ce(t))return;if(!e.renderer){e.scene.componentTier="idle";return}let{draws:n,byteLength:i,featureBounds:o,componentNodeCounts:c}=a;if(await YS([...n.instanced.map(d=>d.primitive),...n.baked].reduce((d,f)=>d+JS(f),0)),!Ce(t))return;if(!e.renderer){e.scene.componentTier="idle";return}e.scene.componentTier="loaded",e.scene.componentFailures=0,e.scene.componentRetryAt=0,e.loadedBytes+=i;for(let[d,f]of o||[]){let b=e.scene.componentFeatures.get(d);b&&rE(b.featureId,f,e)}for(let[d,f]of c||[])e.scene.componentModelCounts.set(d,f);e.hiddenComponentRequest&&$g(e.hiddenComponentRequest);let l=d=>({kind:"component",layerId:0,material:d.material,color:d.material.baseColor});e.scene.componentEntries=[...e.renderer.addInstancedPrimitives(n.instanced.map(d=>({primitive:d.primitive,placements:d.placements,metadata:l(d.primitive)}))),...n.baked.map(d=>e.renderer.addPrimitive(d,l(d)))]}function Hc(t=S){return t.assetCache?e=>t.assetCache.fetchBytes(e):void 0}function Ig(t,e=S){if(!e.renderer||t-(e.tiersCheckedAt||0)<250)return;e.tiersCheckedAt=t;let s=e.renderer.cullCounts,r=s.board+s.body>0,a=e.renderer.identityOnly&&!e.deferComponents||!e.renderer.identityOnly&&(s.full>0||r);a&&(e.scene.componentsWantedAt=t),e.scene.componentTier==="failed"&&Vl(t,e.scene.componentFailures,e.scene.componentRetryAt)&&(e.scene.componentTier="idle"),a&&e.scene.componentTier==="idle"&&e.semanticGeometry.assets?.components_glb&&dl(He,e).catch(i=>console.warn("Failed to load components",i));let n=()=>e.renderer.gpuMemoryBytes();e.gpuBytes=n(),!(e.gpuBytes<=M.gpuBudgetBytes)&&e.scene.componentTier==="loaded"&&t-e.scene.componentsWantedAt>Wk&&(e.renderer.removeEntries(e.scene.componentEntries),e.scene.componentEntries=[],e.scene.componentTier="idle",e.scene.componentEvictions+=1,e.gpuBytes=n())}var fb=4e-4,hb=5e-5,tE={baseColor:[.62,.7,.8,1],metallic:0,roughness:.8,emissive:[0,0,0]};function pb(t,e=S){if(!e.renderer)return;let s=new Map;for(let i of e.topology.physical_objects||[])i.kind==="footprint_body"&&i.designator&&i.bbox_mm?.length===4&&s.set(i.designator,i);let r=(t?.[5]??8e-4)+hb,a=(t?.[2]??-8e-4)-hb,n=[];for(let i of e.scene.componentFeatures.values()){let o=Number(i.featureId),c=e.scene.features.get(o),l=s.get(i.designator);if(!c||c.bounds||!l)continue;let[d,f,b,m]=l.bbox_mm.map(Number),h=String(l.layer||"").startsWith("B."),u=[d/1e3,-m/1e3,h?a-fb:r,b/1e3,-f/1e3,h?a:r+fb];c.bounds=u,c.placeholder=!0,n.push(sE(u,o))}if(n.length)for(let i of ma(n))e.renderer.addPrimitive(i,{kind:"component",layerId:0,material:i.material,color:i.material.baseColor,opacityScale:.3,translucent:!0,placeholder:!0})}function sE([t,e,s,r,a,n],i){let o=[[[0,0,1],[[t,e,n],[r,e,n],[r,a,n],[t,a,n]]],[[0,0,-1],[[t,a,s],[r,a,s],[r,e,s],[t,e,s]]],[[1,0,0],[[r,e,s],[r,a,s],[r,a,n],[r,e,n]]],[[-1,0,0],[[t,a,s],[t,e,s],[t,e,n],[t,a,n]]],[[0,1,0],[[r,a,s],[t,a,s],[t,a,n],[r,a,n]]],[[0,-1,0],[[t,e,s],[r,e,s],[r,e,n],[t,e,n]]]],c=new Float32Array(72),l=new Float32Array(72),d=new Uint32Array(36);return o.forEach(([f,b],m)=>{b.forEach((u,g)=>{c.set(u,(m*4+g)*3),l.set(f,(m*4+g)*3)});let h=m*4;d.set([h,h+1,h+2,h,h+2,h+3],m*6)}),{position:c,normal:l,netId:new Uint32Array(24),objectFeatureId:new Uint32Array(24).fill(i),indices:d,material:tE,bounds:[t,e,s,r,a,n]}}function rE(t,e,s=S){let r=s.scene.features.get(Number(t));if(!r||!e.length)return;let a=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let n=0;n<e.length;n+=3)a[0]=Math.min(a[0],e[n]),a[1]=Math.min(a[1],e[n+1]),a[2]=Math.min(a[2],e[n+2]),a[3]=Math.max(a[3],e[n]),a[4]=Math.max(a[4],e[n+1]),a[5]=Math.max(a[5],e[n+2]);r.bounds=r.bounds?[Math.min(r.bounds[0],a[0]),Math.min(r.bounds[1],a[1]),Math.min(r.bounds[2],a[2]),Math.max(r.bounds[3],a[3]),Math.max(r.bounds[4],a[4]),Math.max(r.bounds[5],a[5])]:a}function Ni(t,e=S){return xl(t,e.scene.copperLayers)}var aE=[.55,.35,.16,.78];function _g(t=S){return Ml(t.topology?.board?.stackup?.copper_finish)}function nE(t,e=S){return kl(t,e.scene.copperLayers)}var iE=.25;function Zs(t=S){if(!M.realisticColors||M.mode==="layer"||!M.showBoard)return 0;let e=k&&k.boards.get(t.key)===t?$b(t):M.separation;return 1-de(e/iE,0,1)}function vi(t,e=S){let s=nE(t,e)?_g(e):ir.copper;return Rg(Ni(t,e),s,Zs(e))}function Rg(t,e,s){return t.map((r,a)=>r+(e[a]-r)*s)}function oE(t,e=He){if(e===He&&k&&L){rS(t,e);return}if(e!==He||!S.renderer||!L)return;if(!da()&&hs){Ct=t,Ys(e);return}let s=performance.now(),r=Math.max(0,t-Ct);if(M.workspace==="schematic"&&D){Ct=t;let b=D.visiblePages(),m=he?vE(b):[];D.setDomDetailPageIds(m.map(h=>h.id)),Y.visiblePages=D.render(),he?.syncWorldPages(m,D,{activeNetUid:Y.activeNetUid}),am(),$c(r,performance.now()-s),Yc(t),Ys(e);return}let a=Math.min(.05,(t-Ct)/1e3);Ct=t,L.update(a),S.renderer.resize();let n=sa();S.scene.copperRealism!==Zs()&&ba();for(let b of S.renderer.entries)b.layerOffset=n[b.layerId]||0;wE(t),ps=Pg(t);let i=xE(t);Ae={layerId:0,viewport:{x:0,y:0,width:z.width,height:z.height},matrix:L.matrix(z.width,z.height,M.mode==="layer"),lod:Sg(z.height,M.mode==="layer")},S.renderer.selectedOccurrence=M.selectedFeatureId||M.activeNetId?M.selectedOccurrence:-1;let o=oa(),c=o.size>0&&!!S.analytic&&!!S.renderer.stencil&&M.mode==="3d",l=M.mode==="3d"?hE(t,o):1/0;dE(c?o:null),S.renderer.setInnerCopperMode(xg(!M.showBoard||M.separation>.001||c,o.size>0));let d=M.mode==="3d"?S.visible3dLayers:Mg(),f={panels:[Ae],activeNetId:M.activeNetId,selectedFeatureId:M.selectedFeatureId,time:t/1e3,layerOffsets:n,visibleLayers:d,showBoard:M.showBoard&&!c,showComponents:M.showComponents,showPaste:M.separation===0,componentOpacity:c?lE:de(1-M.separation/.1,0,1),xrayParts:c?S.xrayParts:null,boardOpacity:c?cE:o.size?.34:1-M.separation*.72,isolateNet:M.isolateNet,compareMode:M.mode==="layer",compareOffsets:ps,layerAlphas:i,visibleTileIds:M.mode==="3d"?S.visibleTileIds:null,xray:c,highlight:M.mode==="3d"&&(c||!!M.selectedFeatureId),selectionOutline:M.mode==="3d",selectedBox:M.selectedFeatureId&&S.scene.features.get(Number(M.selectedFeatureId))?.bounds||null,pingAge:l};if(hs=f,gE(t,f)){S.renderer.render(f),S.renderer.prewarmInteractive?.(),Ws(),qE();for(let b of xi)b()}Ig(t),$c(r,performance.now()-s),Yc(t),Ys(e)}var Ng=1e3,Cg=1e3/30,Bg=24,cE=.12,lE=.28;function dE(t){let e=t?[...t].sort((o,c)=>o-c).join(","):"";if(e===S.xrayKey||!S.renderer)return;S.xrayKey=e;let s=Xg(),r=Gi(S.hiddenComponentRequest||[],s).hiddenFeatureIds;if(!t){S.xrayParts=null,S.renderer.setHiddenFeatureIds(r);return}let a=o=>{let c=Gl(s,o,r);S.xrayParts=c.shownFeatureIds,S.renderer.setHiddenFeatureIds(c.hiddenFeatureIds)};a([]);let n=S,i=S.analytic;uE(n,t).then(o=>{S!==n||n.analytic!==i||S.xrayKey!==e||a(o)}).catch(()=>{})}async function uE(t,e){let s=t.analytic;if(!s?.pack||!s.netIds)return[];let r=t.netPartCache||=new Map,a=new Set;return await Promise.all([...e].map(async n=>{let i=r.get(n);i||(i=fE(s,n),r.set(n,i));for(let o of await i)a.add(o)})),a}async function fE(t,e){let s=t.netIds,r=[];for(let n=0;n<s.length;n+=1)s[n]===e&&r.push(Promise.resolve().then(()=>t.pack.binding(n)).catch(()=>null));let a=new Set;for(let n of await Promise.all(r))n?.refdes&&n.pad_number!==void 0&&n.pad_number!==""&&a.add(String(n.refdes));return a}var ii={key:"",at:-1/0};function hE(t,e){let s=`${[...e].sort((r,a)=>r-a).join(",")}|${M.selectedFeatureId||0}`;return s!==ii.key&&(ii.key=s,ii.at=s==="|0"?-1/0:t),(t-ii.at)/1e3}var Ne={key:"",matrix:new Float32Array(16),tiles:null,at:0,movedAt:0,interactive:!1},hs=null,we={canvas:null,context:null,depth:null,depthView:null,width:0,height:0},wi=new Tn(3e3),xi=new Set,ci={frames:0,cpuMs:0,gpuMs:0,lastTriangles:0},bb={cullTiles:!0};function pE(t,e){let s=S.renderer;we.canvas||(we.canvas=document.createElement("canvas"),we.context=we.canvas.getContext("webgpu")),!(we.width>=t&&we.height>=e&&we.depth)&&(we.width=Math.max(we.width,t),we.height=Math.max(we.height,e),we.canvas.width=we.width,we.canvas.height=we.height,we.context.configure({device:s.device,format:s.format,alphaMode:"opaque"}),we.depth?.destroy(),we.depth=s.device.createTexture({label:"inset-depth",size:[we.width,we.height],format:s.depthFormat,sampleCount:s.sampleCount,usage:GPUTextureUsage.RENDER_ATTACHMENT}),we.depthView=we.depth.createView())}function Og(){return!!(S.renderer&&hs&&M.workspace==="pcb")}function bE(t,e,s="inset"){if(!Og())return!1;let r=t.clientWidth,a=t.clientHeight;if(!r||!a)return!1;let n=performance.now(),i=Math.min(devicePixelRatio||1,2),o=Math.round(r*i),c=Math.round(a*i);pE(o,c);let l=Lt(S.scene.runtimeBounds),d=ec(e,r,a,l,e.focusZ??0);wi.record(s,d,n);let f={layerId:0,viewport:{x:0,y:0,width:o,height:c},matrix:d,lod:hs.panels[0].lod},b=hs.visibleTileIds,m=S.renderer.renderInto({colorView:we.context.getCurrentTexture().createView(),depthView:we.depthView,width:we.width,height:we.height},f,{...hs,panels:[f],visibleTileIds:b,interactive:!1});return t.width!==o&&(t.width=o),t.height!==c&&(t.height=c),t.getContext("2d").drawImage(we.canvas,0,0,o,c,0,0,o,c),ci.frames+=1,ci.cpuMs+=performance.now()-n,ci.lastTriangles=m.triangles,!0}function gE(t,e){let s=e.panels[0].matrix,r=!1;for(let f=0;f<16;f+=1)if(s[f]!==Ne.matrix[f]){r=!0;break}if(r){let f=Ne.at>0&&M.mode==="3d"&&!e.compareMode;return e.interactive=f,Ne.matrix.set(s),Ne.key="",Ne.at=t,f&&(Ne.movedAt=t),Ne.interactive=f,!0}let a=[z.width,z.height,S.renderer.version,S.renderer.selectedOccurrence,M.workspace,M.mode,e.activeNetId,e.selectedFeatureId,e.showBoard,e.showComponents,e.showPaste,e.componentOpacity,e.boardOpacity,e.isolateNet,S.scene.layerZOffsetSignature,[...e.visibleLayers].join(","),[...e.compareOffsets].map(([f,b])=>`${f}:${b}`).join(";"),e.layerAlphas?[...e.layerAlphas].join(";"):""].join("|"),n=!!(e.activeNetId||S.renderer.emphasizedNetIds.size),o=(e.highlight?e.pingAge<Io||!e.xray&&n:!!(n||e.selectedFeatureId))&&t-Ne.at>=Cg,c=Ne.interactive&&t-Ne.movedAt>=Bg;if(!(c||o||a!==Ne.key||!mE(e.visibleTileIds,Ne.tiles)||t-Ne.at>Ng))return!1;let d=Ne.interactive&&!c&&M.dragging&&M.mode==="3d"&&!e.compareMode;return e.interactive=d,Ne.interactive=d,Ne.key=a,Ne.tiles=e.visibleTileIds,Ne.at=t,!0}function mE(t,e){if(!t||!e)return t===e;if(t.size!==e.size)return!1;for(let s of t)if(!e.has(s))return!1;return!0}function yE(t){if(!D||!t)return{widthPx:0,heightPx:0,sourcePxPerMm:0,area:0};let e=D.pagePixelWidth(t),s=t.heightMm/Math.max(1e-6,D.scale),r=D.pageSourcePixelsPerMm(t);return{widthPx:e,heightPx:s,sourcePxPerMm:r,area:e*s}}function vE(t){if(!he||!D)return[];let e=t||[],s=Math.max(1,Je.clientWidth*Je.clientHeight);return e.map(n=>({page:n,...yE(n)})).filter(n=>n.widthPx>=760&&n.heightPx>=520&&n.area>=s*.36&&n.sourcePxPerMm>=1.25).sort((n,i)=>i.area-n.area).slice(0,1).map(n=>n.page)}function sa(t=S){let e=bs(t),s=Math.hypot((e[3]-e[0])*1e3,(e[4]-e[1])*1e3),r=M.separation*M.separation*de(s*.12,8,25)/1e3,a=`${M.separation}:${r}:${t.scene.copperLayers.length}`;if(t.scene.layerZOffsetSignature===a)return t.scene.layerZOffsets;let n=t.scene.layerZOffsets;n.fill(0);let i=(t.scene.copperLayers.length-1)/2;return t.scene.copperLayers.forEach((o,c)=>{n[Number(o.id)]=(i-c)*r}),t.scene.layerZOffsetSignature=a,n}function Pg(t){if(M.mode!=="layer")return ze.key="3d",ze.current.clear(),new Map;let e=S.scene.copperLayers.filter(g=>S.compareLayers.has(Number(g.id))),s=Math.max(1,e.length),r=z.width/Math.max(1,z.height),a=1;s===2?a=r>=1?2:1:s===3||s===4?a=2:s>4&&(a=Math.ceil(Math.sqrt(s*r)));let n=Math.ceil(s/a),i=bs(),o=i[3]-i[0],c=i[4]-i[1],l=o*1.18,d=c*1.22,f=e.map((g,p)=>{let y=p%a,v=Math.floor(p/a);return{layer:g,layerId:Number(g.id),column:y,row:v,offset:[(y-(a-1)/2)*l,((n-1)/2-v)*d,0]}}),b=`${a}x${n}:${f.map(g=>g.layerId).join(",")}`;if(b!==ze.key){ze.key=b,ze.started=t,ze.from=new Map(ze.current);let g=a*o+(a-1)*(l-o),p=n*c+(n-1)*(d-c);L.targetFocus=[(i[0]+i[3])/2,(i[1]+i[4])/2,(i[2]+i[5])/2],L.targetOrthoScale=Math.max(p,g/r)*1.08}let m=de((t-ze.started)/420,0,1),h=1-Math.pow(1-m,3),u=new Map;for(let g of f){let p=ze.from.get(g.layerId)||[0,0,0],y=g.offset.map((v,w)=>p[w]+(v-p[w])*h);u.set(g.layerId,y),ze.current.set(g.layerId,y)}if(ie.phase==="reveal")for(let g of ie.previous)u.has(Number(g))||u.set(Number(g),ie.previousOffsets.get(Number(g))||[0,0,0]);for(let g of[...ze.current.keys()])f.some(p=>p.layerId===g)||ze.current.delete(g);return u}function ha(t){let e=new Set([...t].map(Number));if(!(gb(e,S.desiredCompareLayers)&&ie.phase!=="idle")){if(S.desiredCompareLayers=e,gb(e,S.compareLayers)){ie.phase="idle",ie.previous.clear(),ie.target.clear();return}ie.phase="preload",ie.previous=new Set(S.compareLayers),ie.target=new Set(e),ie.previousOffsets=new Map(ze.current),ie.started=performance.now()}}function ul({snap:t=!0}={}){M.mode="layer";let e=QS();S.desiredCompareLayers=new Set(e),!S.compareLayers.size&&e.size&&(S.compareLayers=new Set(e)),ie.phase="idle",ie.previous.clear(),ie.target.clear(),ze.key="",L.setAxis("z",!1),S.renderer?.resize(),ps=Pg(performance.now()),t&&L.snap()}function wE(t){if(!(M.mode!=="layer"||ie.phase==="idle")){if(ie.phase==="preload"){ie.phase="reveal",ie.started=t,ie.previousOffsets=new Map(ze.current),S.compareLayers=new Set(ie.target),ze.key="";return}ie.phase==="reveal"&&t-ie.started>=kb&&(S.compareLayers=new Set(ie.target),ie.phase="idle",ie.previous.clear(),ie.target.clear(),ie.previousOffsets.clear())}}function xE(t){if(M.mode!=="layer"||ie.phase!=="reveal")return null;let e=de((t-ie.started)/kb,0,1),s=e*e*(3-2*e),r=new Map;for(let a of ie.previous)r.set(Number(a),ie.target.has(Number(a))?1:1-s);for(let a of ie.target)r.set(Number(a),ie.previous.has(Number(a))?1:s);return r}function gb(t,e){if(t.size!==e.size)return!1;for(let s of t)if(!e.has(s))return!1;return!0}function fl(){if(M.workspace==="schematic"){kE();return}if(M.workspace==="bom"){ME();return}if(M.workspace==="stackup")return;Ei.textContent=S.viewerReadiness.stage==="semantic-ready"?"Semantic GLTF A0":"Prism staged 3D",Ai.textContent="Layers",Ti.textContent="Visibility and compare",ce('[data-panel="search"] .section-heading span').textContent="Nets, components and pins",ce('[data-panel="view"] .section-heading span').textContent="Camera and stackup";let t=`
    <div class="mode-toolbar">
      <button data-mode="layer">PCB</button>
      <button data-mode="3d">3D</button>
    </div>`;Xs&&(Xs.innerHTML=t),bt.innerHTML=`
    ${Xs?"":t}
    <div class="layer-presets">
      <button data-preset="all">All</button><button data-preset="none">None</button>
      <button data-preset="outer">Outer</button><button data-preset="inner">Inner</button>
    </div>
    <div class="layer-list"></div>`,je.innerHTML=`
    <label class="control-field"><span>Search</span>
      <input id="entity-search" class="layer-select" type="search" placeholder="Net, component or pin">
      <div id="search-results" class="search-results"></div>
    </label>
    <div class="quick-actions">
      <button id="frame-selection">Frame</button>
      <button id="show-net-layers">Net layers</button>
      <button id="isolate-net" aria-keyshortcuts="I" title="Toggle isolated net view (I)">Isolate</button>
      <button id="clear-selection">Clear</button>
    </div>`,Ge.innerHTML=`
    <div class="toggle-list">
      <label class="toggle-row"><input id="show-board" type="checkbox"><span>Board substrate</span></label>
      <label class="toggle-row"><input id="show-components" type="checkbox"><span>Components</span></label>
    </div>
    <label class="control-field range-field"><span>Stackup separation</span>
      <input id="separation" type="range" min="0" max="1" step="0.002">
    </label>
    <label class="control-field range-field"><span>Pan &amp; orbit sensitivity</span>
      <input id="navigation-sensitivity" type="range" min="0.2" max="2" step="0.05">
    </label>`,We(),BE()}function ME(){Ei.textContent="BoM A0",Ai.textContent="Bill of Materials",Ti.textContent="Grouped procurement view",ce('[data-panel="search"] .section-heading span').textContent="Search inside the BoM table",ce('[data-panel="view"] .section-heading span').textContent="BoM actions";let t=gt?.payload?.counts||{};bt.innerHTML=`
    <div class="selection-properties">
      <div class="selection-property"><small>Rows</small><strong>${t.rows||0}</strong></div>
      <div class="selection-property"><small>Components</small><strong>${t.components||0}</strong></div>
      <div class="selection-property"><small>DNP</small><strong>${t.dnpComponents||0}</strong></div>
    </div>
    <div class="selection-section">
      <span class="selection-section-title">Columns</span>
      <div class="selection-empty">Primary procurement and thermal columns are shown first. Additional symbol and footprint metadata is available in the row detail panel.</div>
    </div>`,je.innerHTML=`
    <div class="selection-empty">Use the BoM search box in the main view. Reference chips update the shared PCB and schematic selection without changing workspaces.</div>
    <div class="quick-actions">
      <button id="clear-selection">Clear</button>
    </div>`,Ge.innerHTML=`
    <div class="selection-section">
      <span class="selection-section-title">Cross-probing</span>
      <div class="selection-table">
        <div class="selection-row"><span><strong>PCB/Schematic</strong></span><span>Select component</span><span>Highlights matching BoM row</span></div>
        <div class="selection-row"><span><strong>BoM reference</strong></span><span>Click chip</span><span>Holds component selection for PCB and schematic</span></div>
      </div>
    </div>`,je.querySelector("#clear-selection")?.addEventListener("click",qe)}function kE(){Ei.textContent=he?"Schematic SVG DOM":Y.manifest?.schema==="prism.schematic_vector_a0"?"Schematic Vector A0":"Schematic World A0",Ai.textContent="Pages",Ti.textContent=`${Y.pages.length} hierarchy instances`,ce('[data-panel="search"] .section-heading span').textContent="Pages, nets and components",ce('[data-panel="view"] .section-heading span').textContent="World navigation",bt.innerHTML=`
    <div class="layer-presets">
      <button data-page-action="world">Fit world</button>
      <button data-page-action="parent">Parent</button>
      <button data-page-action="previous">Previous</button>
      <button data-page-action="next">Next</button>
    </div>
    <div class="page-list">${Y.pages.map(t=>`
      <button class="page-row ${t.id===M.selectedPageId?"active":""}" data-page="${t.id}">
        <span>${t.sheetNumber}</span>
        <strong>${H(t.name)}</strong>
        <small>L${t.depth}</small>
      </button>`).join("")}</div>`,je.innerHTML=`
    <label class="control-field"><span>Search</span>
      <input id="entity-search" class="layer-select" type="search" placeholder="Page, net or component">
      <div id="search-results" class="search-results"></div>
    </label>
    <div class="quick-actions">
      <button id="frame-selection">Frame</button>
      <button id="clear-selection">Clear</button>
    </div>`,Ge.innerHTML=`
    <div class="toggle-list">
      <label class="toggle-row"><input id="show-hierarchy" type="checkbox" checked><span>Hierarchy links</span></label>
    </div>
    <div class="selection-section">
      <span class="selection-section-title">Navigation</span>
      <div class="selection-table">
        <div class="selection-row"><span><strong>Home</strong></span><span>World</span><span>Frame every page</span></div>
        <div class="selection-row"><span><strong>[ / ]</strong></span><span>Pages</span><span>Previous or next instance</span></div>
        <div class="selection-row"><span><strong>Alt+Up</strong></span><span>Parent</span><span>Move up hierarchy</span></div>
      </div>
    </div>`,bt.querySelectorAll("[data-page]").forEach(t=>{t.addEventListener("click",()=>Pt(t.dataset.page,!0))}),bt.querySelectorAll("[data-page-action]").forEach(t=>{t.addEventListener("click",()=>li(t.dataset.pageAction))}),je.querySelector("#entity-search").addEventListener("input",t=>{EE(t.target.value)}),je.querySelector("#frame-selection").addEventListener("click",jg),je.querySelector("#clear-selection").addEventListener("click",pa),Ge.querySelector("#show-hierarchy").checked=D?.showHierarchy??!0,Ge.querySelector("#show-hierarchy").addEventListener("change",t=>{D.showHierarchy=t.target.checked})}function Pt(t,e){let s=Y.byId.get(t);!s||!D||(M.selectedPageId=s.id,M.selectedSchematicFeature=null,D.selectedPageId=s.id,D.selectedFeatureId=0,kt.textContent=JSON.stringify(s,null,2),e&&D.framePage(s),bt.querySelectorAll("[data-page]").forEach(r=>{r.classList.toggle("active",r.dataset.page===s.id)}))}function li(t){if(!D)return;if(t==="world"){D.frameWorld();return}let e=Math.max(0,Y.pages.findIndex(r=>r.id===M.selectedPageId)),s=null;t==="previous"?s=Y.pages[(e-1+Y.pages.length)%Y.pages.length]:t==="next"?s=Y.pages[(e+1)%Y.pages.length]:t==="parent"&&(s=Y.byId.get(Y.pages[e]?.parentId)),s&&Pt(s.id,!0)}function SE(t){if(!t||!D)return;if(pa(),t.kind==="page"&&t.pageId){Pt(t.pageId,!0);return}if(t.kind!=="sheet")return;let e=Y.pages.find(n=>n.sheetInstancePath===t.sheetInstancePath)||Y.byId.get(M.selectedPageId),s=String(t.sheetFile||t.feature?.sheet_file||"").replace(/\\/g,"/"),r=String(t.sheetName||t.feature?.sheet_name||t.feature?.objectId||""),a=Y.pages.find(n=>{if(e&&n.parentId&&n.parentId!==e.id)return!1;let i=String(n.sourcePath||"").replace(/\\/g,"/");return s&&i.endsWith(s)||r&&n.name===r})||Y.pages.find(n=>{let i=String(n.sourcePath||"").replace(/\\/g,"/");return s&&i.endsWith(s)||r&&n.name===r});a&&Pt(a.id,!0)}function EE(t){let e=je.querySelector("#search-results"),s=t.trim().toLowerCase();if(!s){e.innerHTML="";return}let r=Y.pages.filter(n=>`${n.name} ${n.sheetPath}`.toLowerCase().includes(s)).slice(0,8),a=S.scene.nets.filter(n=>String(n.name).toLowerCase().includes(s)).slice(0,8);e.innerHTML=[...r.map(n=>`<button data-page="${n.id}"><b>${H(n.name)}</b><span>Page ${n.sheetNumber}</span></button>`),...a.map(n=>`<button data-schematic-net="${n.id}"><b>${H(n.name)}</b><span>${(Y.manifest.netToPages?.[n.uid]||[]).length} pages</span></button>`)].join(""),e.querySelectorAll("[data-page]").forEach(n=>{n.addEventListener("click",()=>Pt(n.dataset.page,!0))}),e.querySelectorAll("[data-schematic-net]").forEach(n=>{n.addEventListener("click",()=>Fg(Number(n.dataset.schematicNet),!0))})}function Fg(t,e){let s=S.scene.nets.find(a=>Number(a.id)===t);if(!s||!D)return;M.activeNetId=t,M.selectedFeatureId=0,M.selectedSchematicFeature=null,D.selectedFeatureId=0,D.selectedFeatureKey="",D.selectedSourceId="",Y.activeNetUid=s.uid,D.activeNetUid=s.uid,he?.setHighlightedNet(s.uid),kt.textContent=JSON.stringify(s,null,2),lt();let r=Y.manifest.netToPages?.[s.uid]||[];e&&r.length&&Pt(r[0],!0)}function Lg(t,e=null){let s=S.scene.nets.find(r=>r.uid===t);s&&(M.activeNetId=Number(s.id),Y.activeNetUid=s.uid,D&&(D.activeNetUid=s.uid,D.selectedFeatureId=Number(e?.feature?.id||e?.featureId||0),D.selectedFeatureKey=e?.feature?.stableKey||e?.featureKey||"",D.selectedSourceId=e?.feature?.sourceId||e?.sourceId||""),he?.setHighlightedNet(s.uid),e&&(M.selectedSchematicFeature={...e,pageId:M.selectedPageId}),kt.textContent=JSON.stringify(e?{...e,net:s}:s,null,2),lt())}function pa(){M.activeNetId=0,M.selectedFeatureId=0,M.selectedSchematicFeature=null,Y.activeNetUid="",D&&(D.activeNetUid="",D.selectedFeatureId=0,D.selectedFeatureKey="",D.selectedSourceId=""),he?.setSelection(null),he?.setHighlightedNet(""),kt.textContent="No object selected",lt()}function jg(){let t=Y.byId.get(M.selectedPageId);t?D.framePage(t):D.frameWorld()}function AE(t){M.selectedPageId=t.sheetInstancePath&&Y.pages.find(r=>r.sheetInstancePath===t.sheetInstancePath)?.id||M.selectedPageId,M.selectedFeatureId=0,M.selectedSchematicFeature={...t,pageId:M.selectedPageId},t.anchor&&(M.selectionAnchor=t.anchor),D&&(D.selectedPageId=M.selectedPageId,D.selectedFeatureId=Number(t.feature?.id||0));let e=t.netUid?S.scene.nets.find(r=>r.uid===t.netUid):null,s=t.reference?S.scene.componentFeatures.get(t.reference):null;s&&(M.selectedFeatureId=Number(s.featureId||0),gt?.setSelectionByReference(t.reference,{scroll:M.workspace==="bom"})),kt.textContent=JSON.stringify({...t,net:e,component:s},null,2),lt()}function TE(t){let{page:e,feature:s}=t;if(!s){M.selectedSchematicFeature=null,D.selectedFeatureId=0,Pt(e.id,!1),lt();return}let r=Number(s.id||0);if(M.selectedPageId=e.id,D.selectedPageId=e.id,D.selectedFeatureId=r,M.selectedSchematicFeature={...s,pageId:e.id},M.selectionAnchor=null,s.netUid){let a=S.scene.nets.find(n=>n.uid===s.netUid);if(a){Fg(Number(a.id),!1),M.selectedSchematicFeature={...s,pageId:e.id},D.selectedFeatureId=r;return}}if(s.reference){let a=S.scene.componentFeatures.get(s.reference);if(a){Is(Number(a.featureId),!1),M.selectedSchematicFeature={...s,pageId:e.id},D.selectedFeatureId=r;return}}M.activeNetId=0,M.selectedFeatureId=0,D.activeNetUid="",kt.textContent=JSON.stringify({page:e.name,...s},null,2),lt()}function Ts(){let t=M.isolateNet,e=je?.querySelector?.("#isolate-net");e?.classList.toggle("active",t),e?.setAttribute("aria-pressed",String(t));let s=me?.querySelector?.("[data-action=isolate]");s?.classList.toggle("active",t),s?.setAttribute("aria-pressed",String(t));let r=Ge?.querySelector?.("#show-board");r&&(r.checked=M.showBoard);let a=Ge?.querySelector?.("#show-components");a&&(a.checked=M.showComponents),Et()}function IE(){let t=new Set;for(let e of oa())for(let s of hl(e))t.add(s);return t}function hl(t,e=S){let s=new Set,r=e.scene.nets.find(n=>Number(n.id)===Number(t)),a=new Set(e.scene.copperLayers.map(n=>Number(n.id)));for(let n of Object.keys(r?.layerBoundsMm||{})){let i=Number(n);a.has(i)&&s.add(i)}if(!s.size){let n=new Map(e.scene.copperLayers.map(i=>[i.name,Number(i.id)]));for(let i of r?.metrics?.layers||[]){let o=n.get(i);o!=null&&s.add(o)}}return s}function er(){if(k){for(let e of st())_i(e);return}let t=IE();t.size&&(S.visible3dLayers=new Set(t),M.mode==="layer"?ha(t):(S.compareLayers=new Set(t),S.desiredCompareLayers=new Set(t)))}function nr(t){let e=!!(t&&ar()),s=M.isolateNet;if(e&&!M.isolateNet&&!k&&(S.preIsolation3dLayers=new Set(S.visible3dLayers),S.preIsolationCompareLayers=new Set(S.desiredCompareLayers.size?S.desiredCompareLayers:S.compareLayers)),M.isolateNet=e,k)er();else if(M.isolateNet)er();else if(S.preIsolation3dLayers||S.preIsolationCompareLayers){if(S.preIsolation3dLayers&&(S.visible3dLayers=new Set(S.preIsolation3dLayers)),S.preIsolationCompareLayers){let r=new Set(S.preIsolationCompareLayers);M.mode==="layer"?ha(r):(S.compareLayers=r,S.desiredCompareLayers=new Set(r))}S.preIsolation3dLayers=null,S.preIsolationCompareLayers=null}Wl(M,s,e),Ts(),We()}function We(){(Xs||bt).querySelectorAll("[data-mode]").forEach(r=>{let a=r.dataset.mode===M.mode;r.classList.toggle("active",a),r.setAttribute("aria-pressed",String(a))}),Ge.querySelector("#show-board").checked=M.showBoard,Ge.querySelector("#show-components").checked=M.showComponents,Ge.querySelector("#separation").value=M.separation;let t=Ge.querySelector("#navigation-sensitivity");t&&(t.value=M.navigationSensitivity);let e=bt.querySelector(".layer-list"),s=M.mode==="3d"?S.visible3dLayers:S.desiredCompareLayers;e.innerHTML=S.scene.copperLayers.map((r,a)=>`
    <label class="layer-row">
      <input type="checkbox" data-layer="${r.id}" ${s.has(Number(r.id))?"checked":""}>
      <span class="swatch" style="background:${Ci(Ni(r))}"></span>
      <span>${H(r.name)}</span><small>${a+1}</small>
    </label>`).join(""),e.querySelectorAll("[data-layer]").forEach(r=>r.addEventListener("change",()=>{Ug(Number(r.dataset.layer),r.checked)})),Ts()}function Dg(t){t==="layer"?ul():(M.mode="3d",L.frame(bs()),L.snap(),S.visibleTileIds=new Set),We()}function Ug(t,e,s=null){if(k){let r=Number(t);el(s==null?null:[s],a=>e?a.delete(r):a.add(r));return}if(M.mode==="3d")e?S.visible3dLayers.add(t):S.visible3dLayers.delete(t),S.renderer?.invalidate?.();else{let r=new Set(S.desiredCompareLayers);e?r.add(t):r.delete(t),ha(r)}We()}function zg(t,e=null){if(k){el(e==null?null:[e],(r,a)=>{let n=a?.scene.copperLayers||[];r.clear(),n.forEach((i,o)=>{t==="all"||t==="outer"&&(o===0||o===n.length-1)||t==="inner"&&o>0&&o<n.length-1||r.add(Number(i.id))})});return}let s=M.mode==="3d"?S.visible3dLayers:new Set;s.clear();for(let[r,a]of S.scene.copperLayers.entries())(t==="all"||t==="outer"&&(r===0||r===S.scene.copperLayers.length-1)||t==="inner"&&r>0&&r<S.scene.copperLayers.length-1)&&s.add(Number(a.id));M.mode==="3d"?S.renderer?.invalidate?.():ha(s),We()}function Gg(t){Xl(M,t,()=>nr(!1)),Ts()}function Kg(t){M.showComponents=!!t,M.savedShowComponents=M.showComponents,Ts()}function _E(t){M.showPlaceholders=!!t;for(let e of k?st():[S])e.renderer?.setPlaceholdersVisible(M.showPlaceholders);Et()}function RE(){let t=new Set((S.scene?.layers||[]).map(r=>String(r.name))),e=new Set(M.hiddenBoardLayers),s=r=>{let a=(S.renderer?.entries||[]).find(i=>i.kind==="board"&&i.boardRole===r),n=a?.color||a?.material?.baseColor;return n?Ci(n):Kk[r]};return Gk.filter(r=>!t.size||t.has(r.name)).map(r=>({...r,color:s(r.role),visible:!e.has(`${r.role}:${r.side}`)}))}function NE(t,e,s){let r=`${t}:${e}`,a=new Set(M.hiddenBoardLayers);s?a.delete(r):a.add(r),M.hiddenBoardLayers=[...a];for(let n of k?st():[S])n.renderer?.setHiddenBoardLayers(M.hiddenBoardLayers);Et()}function CE(t){M.realisticColors=!!t;for(let e of k?st():[S])ba(e);Et()}function ba(t=S){if(!t.renderer)return;let e=new Map(t.scene.layers.map(s=>[Number(s.id),s]));for(let s of t.renderer.entries)s.kind==="copper"&&(s.color=vi(e.get(Number(s.layerId)),t));t.renderer.copperColors=new Map([...e].map(([s,r])=>[s,vi(r,t)])),t.renderer.invalidate?.(),t.renderer.setBarrelColor(Rg(aE,[..._g(t).slice(0,3),.78],Zs(t))),t.scene.copperRealism=Zs(t)}function Vg(t,e=null){if(k){fS(de(Number(t)||0,0,1),e);return}M.separation=de(Number(t)||0,0,1),Et()}function Hg(t){let e=Ea(t);M.navigationSensitivity=e,L?.setNavigationSensitivity(e),Hk(e);let s=Ge?.querySelector("#navigation-sensitivity");s&&(s.value=e),Et()}function BE(){(Xs||bt).querySelectorAll("[data-mode]").forEach(e=>e.addEventListener("click",()=>{Dg(e.dataset.mode)})),bt.querySelectorAll("[data-preset]").forEach(e=>e.addEventListener("click",()=>{zg(e.dataset.preset)})),Ge.querySelector("#show-board").addEventListener("change",e=>{Gg(e.target.checked)}),Ge.querySelector("#show-components").addEventListener("change",e=>{Kg(e.target.checked)}),Ge.querySelector("#separation").addEventListener("input",e=>{Vg(e.target.value)}),Ge.querySelector("#navigation-sensitivity")?.addEventListener("input",e=>{Hg(e.target.value)}),je.querySelector("#clear-selection").addEventListener("click",qe),je.querySelector("#isolate-net").addEventListener("click",()=>{nr(!M.isolateNet)}),je.querySelector("#frame-selection").addEventListener("click",vl),je.querySelector("#show-net-layers").addEventListener("click",pl);let t=je.querySelector("#entity-search");t.addEventListener("input",()=>Wg(t.value))}function qg(){Es(".rail-tab").forEach(t=>t.addEventListener("click",()=>{let e=t.dataset.tab,s=M.activeTab===e&&!Ot.classList.contains("panel-collapsed");M.activeTab=e,Ot.classList.toggle("panel-collapsed",s),Es(".rail-tab").forEach(r=>{r.classList.toggle("active",!s&&r.dataset.tab===e)}),Es(".tab-panel").forEach(r=>{r.classList.toggle("active",!s&&r.dataset.panel===e)})}))}function pl(){if(k){lS();return}let t=S.scene.nets.find(r=>Number(r.id)===M.activeNetId);if(!t)return;let e=new Set(t.metrics?.layers||[]),s=M.mode==="3d"?S.visible3dLayers:new Set;s.clear();for(let r of S.scene.copperLayers)e.has(r.name)&&s.add(Number(r.id));M.mode==="3d"?S.renderer?.invalidate?.():ha(s),We()}function Wg(t){let e=je.querySelector("#search-results"),s=t.trim().toLowerCase();if(!s){e.innerHTML="";return}let r=S.scene.nets.filter(n=>String(n.name).toLowerCase().includes(s)).slice(0,8),a=[...S.scene.componentFeatures.values()].filter(n=>!S.hiddenComponents.has(String(n.designator||""))&&`${n.designator} ${n.value} ${n.footprint}`.toLowerCase().includes(s)).slice(0,6);e.innerHTML=[...r.map(n=>`<button data-net="${n.id}"><b>${H(n.name)}</b><span>${H(n.netClass||"")}</span></button>`),...a.map(n=>`<button data-feature="${n.featureId}"><b>${H(n.designator)}</b><span>${H(n.value)}</span></button>`)].join(""),e.querySelectorAll("[data-net]").forEach(n=>{n.addEventListener("click",()=>bl(Number(n.dataset.net),!0))}),e.querySelectorAll("[data-feature]").forEach(n=>{n.addEventListener("click",()=>Is(Number(n.dataset.feature),!0))})}function bl(t,e){e&&(M.selectionAnchor=null),M.activeNetId=t,M.selectedFeatureId=0;let s=S.scene.nets.find(r=>Number(r.id)===t);M.workspace==="schematic"&&s&&D&&(Y.activeNetUid=s.uid,D.activeNetUid=s.uid),ll(),kt.textContent=JSON.stringify(s||{},null,2),lt(),M.isolateNet&&er(),e&&s?.boundsMm&&L.frame(ml(cl(Rs(s.boundsMm)))),Ri(bg(s))}function Is(t,e=!1){let s=S.scene.features.get(t);if(s?.kind==="component"&&Ta(tr(s),S.hiddenComponents))return;e&&(M.selectionAnchor=null),M.selectedFeatureId=t,M.activeNetId=Number(s?.netId||0);let r=tr(s);r&&gt?.setSelectionByReference(r,{scroll:M.workspace==="bom"});let a=gg(s);a?.kind==="net"||a?.kind==="terminal"&&M.activeNetId?ll():mg(),kt.textContent=s?JSON.stringify(s,null,2):"No object selected",lt(),M.isolateNet&&M.activeNetId&&er(),e&&s?.bounds&&yl(s),Ri(a)}function gl(t,e=!1){if(Ta(t,S.hiddenComponents))return;let s=S.scene.componentFeatures.get(t);if(gt?.setSelectionByReference(t,{scroll:M.workspace==="bom"}),!s?.featureId)return;mg(),Is(Number(s.featureId),!1);let r=OE(t);if(r){let{page:a,feature:n}=r;M.selectedPageId=a.id,M.selectedSchematicFeature={...n,pageId:a.id},D&&(D.selectedPageId=a.id,D.selectedFeatureId=Number(n.id||0)),he?.setSelection?.({kind:"component",featureKey:n.stableKey||"",sheetInstancePath:n.sheetInstancePath||a.sheetInstancePath||"",sourceId:n.sourceId||n.uuid||"",reference:t,feature:n,pageId:a.id}),e&&M.workspace==="schematic"&&(Pt(a.id,!0),he?.frameSelection?.())}if(e&&M.workspace==="pcb"){let a=S.scene.features.get(Number(s.featureId));a?.bounds&&yl(a,!0)}lt()}function tr(t){return t?.designator||t?.reference||t?.componentDesignator||""}function Xg(t=S){return zl(t.scene.manifest?.components||[],t.scene.componentModelCounts)}function $g(t){S.hiddenComponentRequest=t;let e=Gi(t,Xg());S.hiddenComponents=e.hiddenReferences,S.renderer?.setHiddenFeatureIds(e.hiddenFeatureIds),S.xrayKey=null,e.ambiguous.length&&console.warn(`[prism-semantic-viewer] keeping ambiguous components visible: ${e.ambiguous.join(", ")}`),e.unknown.length&&console.warn(`[prism-semantic-viewer] ignoring unknown components: ${e.unknown.join(", ")}`);let s=tr(S.scene.features.get(M.selectedFeatureId));Ta(s,S.hiddenComponents)&&qe();let r=je.querySelector("input");return r?.value&&Wg(r.value),e}function ml(t,e=[...ps.keys()]){if(M.mode!=="layer"||!t)return t;let s=[];for(let r of e){let a=ps.get(Number(r));a&&s.push([t[0]+a[0],t[1]+a[1],0,t[3]+a[0],t[4]+a[1],0])}return s.length?Ns(s):t}function yl(t,e=!1){if(!t?.bounds)return;let s=cl(t.bounds),r=e||t.kind==="component"||!!tr(t);if(M.mode==="layer"){let a=S.scene.copperLayers,n=(s[2]+s[5])*.5<0?a[a.length-1]:a[0];L.frame(ml(s,r&&n?[Number(n.id)]:void 0));return}if(r){let n=(s[2]+s[5])*.5<0,i=L.isBelow();n!==i&&L.setAxis("z",n)}L.frame(s)}function OE(t){if(!t||!D?.featuresByPage)return null;let e=Y.byId.get(M.selectedPageId),s=[...e?[e]:[],...(Y.pages||[]).filter(a=>a.id!==e?.id)],r=a=>{let n=String(a.kind||"").toLowerCase();return n==="component"||n==="symbol_body"||n==="symbol_instance"?0:n==="symbol_reference"?1:n.startsWith("pin")?2:3};for(let a of s){let n=(D.featuresByPage[a.id]||[]).filter(i=>String(i.reference||i.designator||i.componentDesignator||"")===t).sort((i,o)=>r(i)-r(o));if(n.length)return{page:a,feature:n[0]}}return null}function qe(){M.activeNetId=0,M.selectedFeatureId=0,M.selectedSchematicFeature=null,M.selectionAnchor=null;let t=ar(),e=M.isolateNet;t?e&&er():(e&&nr(!1),yg()),Y.activeNetUid="",D&&(D.activeNetUid=""),he?.setSelection(null),he?.setHighlightedNet(""),kt.textContent="No object selected",gt?.clearSelection?.(),lt(),Ri(null)}function di(t){return`<div class="selection-properties">${t.map(([e,s])=>`
    <div class="selection-property">
      <small>${H(e)}</small>
      <strong title="${H(String(s))}">${H(String(s))}</strong>
    </div>`).join("")}</div>`}function Mi(t,e,s){return`
    <div class="selection-card-head">
      <span class="selection-card-accent" style="background:${s}"></span>
      <div class="selection-card-drag-handle" title="Drag to move card">
        <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
          <circle cx="2" cy="2" r="1"/>
          <circle cx="6" cy="2" r="1"/>
          <circle cx="10" cy="2" r="1"/>
          <circle cx="2" cy="6" r="1"/>
          <circle cx="6" cy="6" r="1"/>
          <circle cx="10" cy="6" r="1"/>
          <circle cx="2" cy="10" r="1"/>
          <circle cx="6" cy="10" r="1"/>
          <circle cx="10" cy="10" r="1"/>
        </svg>
      </div>
      <div class="selection-card-title"><small>${H(t)}</small><strong>${H(e)}</strong></div>
      <button class="selection-card-close" type="button" aria-label="Clear selection">&times;</button>
    </div>`}function PE(t){let s=(S.topology.net_details?.[t.uid]||{}).terminals||[],r=t.metrics||{},a=Number(r.traceLengthMm||0).toFixed(2),n=r.objectCounts?.via||0,i=s.length,c=/^(VCC|VDD|GND|3V3|5V|12V|VIN|POWER)/i.test(t.name)?"#10b981":"#8b5cf6",l=t.netClass||"Default",d=s.length?s.map(f=>`
      <div class="selection-row pin-row-interactive" data-ref="${H(f.designator)}" data-pin="${H(f.pin)}">
        <span class="refdes-col"><strong>${H(f.designator)}</strong></span>
        <span class="pin-col">Pin ${H(f.pin)}</span>
        <span class="val-col" title="${H(f.value||"")}">${H(f.value||"-")}</span>
      </div>`).join(""):'<div class="selection-empty">No connected pin metadata is available.</div>';return`
    ${Mi("Net",t.name,c)}
    <div class="selection-net-dashboard">
      <div class="net-metric-grid">
        <div class="metric-card">
          <small>Length</small>
          <strong>${a} <span class="unit">mm</span></strong>
        </div>
        <div class="metric-card">
          <small>Vias</small>
          <strong>${n}</strong>
        </div>
        <div class="metric-card">
          <small>Pins</small>
          <strong>${i}</strong>
        </div>
        <div class="metric-card">
          <small>Class</small>
          <strong title="${H(l)}">${H(l)}</strong>
        </div>
      </div>
      
      <div class="selection-section">
        <span class="selection-section-title">Layers</span>
        <div class="net-layers-badges">
          ${(r.layers||[]).length?r.layers.map(f=>`<span class="layer-badge">${H(f)}</span>`).join(""):'<span class="layer-badge unknown">None</span>'}
        </div>
      </div>

      <div class="selection-section">
        <span class="selection-section-title">Connected Pins</span>
        <div class="selection-table compact-scroll" style="max-height: 120px;">
          ${d}
        </div>
      </div>
    </div>`}function FE(t,e=null){let s=Qc(t.designator),r=s?s.value:t.value||"Not specified",a=s?s.footprint:t.footprint||"Not specified",n=s?.parameters||{},i=n.Manufacturer||n.Mfr||"",o=n["Manufacturer Part Number"]||n.MPN||n["Part Number"]||"",c=n.kicad_dnp==="true"||n.DNP==="true"||n.kicad_in_bom==="false",l="";(i||o)&&(l=`
      <div class="selection-section">
        <span class="selection-section-title">Component details</span>
        <div class="selection-table">
          <div class="selection-row">
            <span><strong>Manufacturer</strong></span>
            <span title="${H(i)}">${H(i||"-")}</span>
          </div>
          <div class="selection-row">
            <span><strong>Part Number</strong></span>
            <span title="${H(o)}">${H(o||"-")}</span>
          </div>
        </div>
      </div>`);let d="";return e&&(d=`
      <div class="selection-section">
        <span class="selection-section-title">Selected Pin</span>
        <div class="selection-table">
          <div class="selection-row">
            <span><strong>Pin</strong></span>
            <span>Pin ${H(e.pinNumber||e.pin||"")}</span>
            <span title="${H(e.pinName||"")}">${H(e.pinName||"No name")}</span>
          </div>
          <div class="selection-row">
            <span><strong>Net</strong></span>
            <span class="net-ref-interactive" data-net-name="${H(e.netName||"")}">${H(e.netName||"Not connected")}</span>
          </div>
        </div>
      </div>`),`
    ${Mi("Component",t.designator||"Unknown","#3b82f6")}
    <div class="selection-component-dashboard">
      ${c?'<div class="dnp-banner" style="background:#b45309;color:#fff;font-size:9px;font-weight:750;text-align:center;padding:3px;margin-bottom:8px;border-radius:2px;text-transform:uppercase;letter-spacing:0.05em;">DNP (Do Not Populate)</div>':""}
      ${di([["Value",r],["Footprint",a.split(":").pop()||a]])}
      ${l}
      ${d}
    </div>`}function LE(t,e){let s=String(t.kind||"").toLowerCase(),r=s.startsWith("pin");if(s==="component"||s.includes("symbol"))return`
      ${Mi("Component",t.reference||t.componentDesignator||"Unknown","#3b82f6")}
      ${di([["Value",t.value||t.componentValue||"Not specified"],["Footprint",t.componentFootprint||t.footprint||"Not specified"],["Library",t.libraryRef||"Not specified"],["UID",t.componentUid||t.uuid||t.sourceId||"Not resolved"]])}
      <div class="selection-section">
        <span class="selection-section-title">Schematic placement</span>
        ${di([["Page",e?.name||"Unknown"],["Sheet",t.sheetInstancePath||"/"]])}
      </div>`;let n=r?[["Symbol",t.reference||t.designator||"Unknown"],["Value",t.value||t.componentValue||"Not specified"],["Pin",`${t.pinNumber||"-"}${t.pinName?` ${t.pinName}`:""}`],["Net",t.netName||"Not connected"],["PCB Pad",t.pcbPadId||"Not resolved"],["Component UID",t.componentUid||"Not resolved"]]:[["Page",e?.name||"Unknown"],["Kind",t.kind.replaceAll("_"," ")],["Net",t.netName||"Not connected"]];return`
    ${Mi(t.kind.replaceAll("_"," "),t.pinName||t.reference||t.designator||t.text||t.netName||"Schematic object","#3b82f6")}
    ${di(n)}
    <div class="selection-section">
      <span class="selection-section-title">Source identity</span>
      <div class="selection-table">
        <div class="selection-row">
          <span><strong>${r?"Pin UUID":"UUID"}</strong></span>
          <span title="${H(t.uuid||t.sourceId||"")}">${H(t.uuid||t.sourceId||"-")}</span>
          <span title="${H(t.objectId||"")}">${H(t.objectId||"No object ID")}</span>
        </div>
        <div class="selection-row">
          <span><strong>Sheet</strong></span>
          <span>${H(e?.name||"Unknown")}</span>
          <span title="${H(t.sheetInstancePath||"")}">${H(t.sheetInstancePath||"/")}</span>
        </div>
      </div>
    </div>`}function lt(){if(Et(),M.workspace==="bom"){me.hidden=!0,me.innerHTML="";return}let t=S.scene.features.get(M.selectedFeatureId),e=t?.kind==="component"?t:null,s=M.workspace==="schematic"?M.selectedSchematicFeature:null,r=s?Y.byId.get(s.pageId):null,a=M.activeNetId?S.scene.nets.find(f=>Number(f.id)===M.activeNetId):null;if(!a&&s&&(s.netUid?a=S.scene.nets.find(f=>f.uid===s.netUid):s.netName&&(a=gs(S.scene.nets,s.netName))),!e&&s){let f=s.reference||s.componentDesignator||s.designator;f&&(e=S.scene.componentFeatures.get(f)||{designator:f})}if(!e&&!a&&!s){me.hidden=!0,me.innerHTML="";return}let n="";if(a)n=PE(a);else if(e){let f=s?.kind?.startsWith("pin")?s:null;n=FE(e,f)}else s&&(n=LE(s,r));me.innerHTML=`
    ${n}
    <div class="selection-card-actions">
      ${a?`
        <button type="button" data-action="isolate" aria-keyshortcuts="I" title="Toggle isolated net view (I)" class="${M.isolateNet?"active":""}">Isolate</button>
        <button type="button" data-action="net-layers">Layers</button>
      `:""}
      <button type="button" data-action="frame">Frame selection</button>
    </div>`,me.hidden=!1;let i=M.workspace==="schematic"?Je:z,o=M.selectionAnchor,c=me.offsetWidth||360,l=me.offsetHeight||330;if(o){let f=Math.max(16,i.clientWidth-c-24),b=Math.max(16,i.clientHeight-l-24);me.style.left=`${de(o.x+18,16,f)}px`,me.style.top=`${de(o.y+18,16,b)}px`}else me.style.left="20px",me.style.top="20px";if(me.querySelector(".selection-card-close").addEventListener("click",qe),me.querySelector("[data-action=frame]").addEventListener("click",vl),a){let f=me.querySelector("[data-action=isolate]");f&&f.addEventListener("click",()=>{nr(!M.isolateNet)});let b=me.querySelector("[data-action=net-layers]");b&&b.addEventListener("click",pl),me.querySelectorAll(".pin-row-interactive").forEach(m=>{m.addEventListener("click",()=>{let h=m.dataset.ref,u=m.dataset.pin;if(!h)return;let y=((S.topology.net_details?.[a.uid]||{}).terminals||[]).find(w=>w.designator===h&&w.pin===u),v=Xk(y);v?Is(v,!0):gl(h,!0)})})}let d=me.querySelector(".net-ref-interactive");d&&d.addEventListener("click",()=>{let f=d.dataset.netName;if(!f)return;let b=gs(S.scene.nets,f);b&&bl(Number(b.id),!0)})}function vl(){if(M.workspace==="schematic"){jg();return}let t=S.scene.features.get(M.selectedFeatureId);if(t?.bounds)yl(t);else{let e=S.scene.nets.find(s=>Number(s.id)===M.activeNetId);e?.boundsMm&&L.frame(ml(cl(Rs(e.boundsMm))))}}function mb(t){let e=z.getBoundingClientRect(),s=Math.max(1,e.width||z.clientWidth||1),r=Math.max(1,e.height||z.clientHeight||1),a=(t.clientX-e.left)/s*2-1,n=1-(t.clientY-e.top)/r*2;return{ndcX:a,ndcY:n,width:s,height:r}}function ui(){return k&&k.bounds||bs()}function Yg(){z.addEventListener("contextmenu",t=>t.preventDefault()),z.addEventListener("pointerdown",t=>{if(k){k.framed=!0;let s=t.button===0&&k.routeMode&&k.move.allowed&&!t.shiftKey?il(t):null;if(s){cg(t,{harness:s.tube.harness,kind:"segment",id:s.tube.id,fromMm:s.pointMm}),z.setPointerCapture(t.pointerId);return}}if(M.dragging=!0,M.lastX=t.clientX,M.lastY=t.clientY,M.pointerStartX=t.clientX,M.pointerStartY=t.clientY,M.dragMode=M.mode==="layer"||t.shiftKey||t.button!==0?"pan":"orbit",M.dragMode==="orbit"&&L){let{ndcX:e,ndcY:s,width:r,height:a}=mb(t);L.beginOrbitPivot(e,s,r,a,M.mode==="layer",ui())}else L?.clearOrbitPivot?.();z.setPointerCapture(t.pointerId)}),z.addEventListener("pointermove",t=>{if(k?.harnessDrag&&lg(t))return;if(!M.dragging){LS(t);return}let e=t.clientX-M.lastX,s=t.clientY-M.lastY;M.lastX=t.clientX,M.lastY=t.clientY,M.dragMode==="pan"?L.pan(e,s,z.clientHeight,M.mode==="layer"):L.orbit(e,s)}),z.addEventListener("pointerup",async t=>{if(k?.harnessDrag){ug(t),z.hasPointerCapture?.(t.pointerId)&&z.releasePointerCapture(t.pointerId);return}M.dragging=!1,L?.clearOrbitPivot?.(),z.releasePointerCapture(t.pointerId),!(Math.hypot(t.clientX-M.pointerStartX,t.clientY-M.pointerStartY)>=3)&&M.clickSelect&&(t.button===0?await wb(t):t.button===2&&await zE(t))}),z.addEventListener("pointercancel",()=>{rr(),M.dragging=!1,L?.clearOrbitPivot?.()}),z.addEventListener("dblclick",async t=>{M.clickSelect&&(k?.harnessClicked||(await wb(t),M.selectedFeatureId||M.activeNetId?vl():L?.frame(ui())))}),z.addEventListener("wheel",t=>{if(!L)return;k&&(k.framed=!0),t.preventDefault();let e=M.mode==="layer",s=t.deltaMode===1?16:t.deltaMode===2?Math.max(1,z.clientHeight):1,r=t.deltaX*s,a=t.deltaY*s,{ndcX:n,ndcY:i,width:o,height:c}=mb(t),l=ui(),d=l?(l[2]+l[5])*.5:0;if(t.ctrlKey){L.dollyAt(a*3.5,n,i,o,c,e,d);return}if(t.shiftKey||Math.abs(r)>.5&&Math.abs(r)>Math.abs(a)*.35){let f=t.shiftKey&&Math.abs(r)<.5?-a:-r,b=t.shiftKey&&Math.abs(r)<.5?0:-a;L.pan(f,b,z.clientHeight,e)}else L.dollyAt(a,n,i,o,c,e,d)},{passive:!1}),window.addEventListener("keydown",sm),jE()}function jE(){let t=!1,e,s,r=0,a=0;me.addEventListener("pointerdown",n=>{if(!n.target.closest(".selection-card-head")||n.target.closest(".selection-card-close"))return;t=!0,me.classList.add("dragging");let o=me.getBoundingClientRect();r=o.left,a=o.top,e=n.clientX,s=n.clientY,me.setPointerCapture(n.pointerId),n.stopPropagation()}),me.addEventListener("pointermove",n=>{if(!t)return;let i=n.clientX-e,o=n.clientY-s,c=M.workspace==="schematic"?Je:z,l=me.offsetWidth||360,d=me.offsetHeight||330,f=Math.max(16,c.clientWidth-l-24),b=Math.max(16,c.clientHeight-d-24),m=de(r+i,16,f),h=de(a+o,16,b);me.style.left=`${m}px`,me.style.top=`${h}px`,M.selectionAnchor={x:m-18,y:h-18},n.stopPropagation()}),me.addEventListener("pointerup",n=>{t&&(t=!1,me.classList.remove("dragging"),me.releasePointerCapture(n.pointerId),n.stopPropagation())})}function DE(){Es("[data-workspace]").forEach(t=>{t.addEventListener("click",()=>Jg(t.dataset.workspace))})}function Jg(t){if(t==="schematic"&&!D||t==="bom"&&!gt)return;M.workspace=t,Ot.classList.remove("workspace-pcb","workspace-schematic","workspace-bom","workspace-stackup"),Ot.classList.add(`workspace-${t}`),(t==="schematic"&&(M.activeTab==="view"||M.activeTab==="inspect"||M.activeTab==="stats")||t==="bom"||t==="stackup")&&ki("layers");let e=ce('.rail-tab[data-tab="layers"]');e&&(t==="schematic"?(e.textContent="Pages",e.title="Schematic pages"):t==="bom"?(e.textContent="Summary",e.title="BoM summary"):(e.textContent="Layers",e.title="Layers and compare"));let s=t==="schematic",r=t==="bom",a=t==="stackup";if(z.hidden=s||r||a,Je&&(Je.hidden=!s),fi&&(fi.hidden=!s||!he),hi&&(hi.hidden=!s),pi&&(pi.hidden=!r),tt&&(tt.hidden=!a),ge.hidden=s||r||a,Gc&&(Gc.hidden=s||r||a),ta.hidden=s||r||a,aa&&(aa.hidden=!s),Es("[data-workspace]").forEach(n=>{n.classList.toggle("active",n.dataset.workspace===t)}),Si.textContent=r?"Semantic BoM active":s?he?"SVG DOM + WebGPU schematic world active":"WebGPU schematic world active":a?"Layer Stackup active":"WebGPU semantic glTF active",s&&!Y.fitted&&(D.resize(),D.frameWorld(),Y.fitted=!0),!s&&!r&&!a&&(S.renderer?.resize(),M.mode==="layer"&&ul()),a)try{XE()}catch(n){console.error("Failed to render stackup workspace",n),tt&&(tt.innerHTML=`
          <div class="selection-empty" style="padding:40px;text-align:center;">
            Stackup view failed to render. ${H(n?.message||String(n))}
          </div>
        `)}fl(),lt()}function UE(){Je.addEventListener("pointerdown",t=>{he?.worldActive||he?.active||(M.schematicDragging=!0,M.schematicLastX=t.clientX,M.schematicLastY=t.clientY,M.schematicStartX=t.clientX,M.schematicStartY=t.clientY,Je.setPointerCapture(t.pointerId))}),Je.addEventListener("pointermove",t=>{if(he?.worldActive||he?.active||!M.schematicDragging||!D)return;let e=t.clientX-M.schematicLastX,s=t.clientY-M.schematicLastY;M.schematicLastX=t.clientX,M.schematicLastY=t.clientY,D.pan(e,s)}),Je.addEventListener("pointerup",async t=>{if(!(he?.worldActive||he?.active)&&(M.schematicDragging=!1,Je.releasePointerCapture(t.pointerId),Math.hypot(t.clientX-M.schematicStartX,t.clientY-M.schematicStartY)<3)){let e=await D.pickFeature(t.clientX,t.clientY);e?TE(e):pa()}}),Je.addEventListener("dblclick",t=>{if(he?.worldActive||he?.active)return;let e=D.hitPage(t.clientX,t.clientY);e&&Pt(e.id,!0)}),Je.addEventListener("wheel",t=>{he?.worldActive||he?.active||(t.preventDefault(),D.zoom(t.deltaY,t.clientX,t.clientY))},{passive:!1})}function yb(t,e=11,s=32){let r=us(t,nt),a=us([t[0]+1e-4,t[1],t[2]],nt),n=us([t[0],t[1]+1e-4,t[2]],nt);if(!r||!a||!n)return null;let i=Math.max(Math.hypot(a.x-r.x,a.y-r.y),Math.hypot(n.x-r.x,n.y-r.y))/1e-4;if(!(i>0))return null;let o=e/i,c=[];for(let l=0;l<s;l++){let d=2*Math.PI*l/s,f=us([t[0]+o*Math.cos(d),t[1]+o*Math.sin(d),t[2]],nt);if(!f)return null;c.push(f)}return{centre:r,ring:c}}function Uc(t,e){if(!Ae||!z)return null;let s=z.getBoundingClientRect(),r=(t-s.left)/s.width*2-1,a=1-(e-s.top)/s.height*2;return If(Ae.matrix,r,a)}var vb=0;async function wb(t){if(!Ae)return;let e=++vb,s=z.getBoundingClientRect();M.selectionAnchor={x:t.clientX-s.left,y:t.clientY-s.top};let r=await Qg(t);if(e===vb){if(k){let a=r.kind==="tube"?r.tube:r.occurrenceKey==null&&r.kind!=="analytic"?il(t)?.tube:null;k.harnessClicked=!!a,a?og({harness:a.harness,kind:a.strand?"wire":"segment",id:a.strand??a.id},t.shiftKey):iS(r);return}(r.kind==="feature"||r.kind==="board")&&(M.selectedOccurrence=r.occurrenceIndex),r.featureId?Is(r.featureId,!0):qe()}}async function zE(t){if(!Ae||!mi)return;let e=await Qg(t),s=k?k.placements.get(e.occurrenceKey)?.board:S;if(!s)return;let r=s.scene.features.get(e.featureId),a=tr(r),n=a?Qc(a,s):null;mi({clientX:t.clientX,clientY:t.clientY,reference:a||void 0,value:String(n?.value||r?.value||"")||void 0})}function Qg(t){let e=z.getBoundingClientRect();return Zg((t.clientX-e.left)*z.width/e.width,(t.clientY-e.top)*z.height/e.height)}async function Zg(t,e){if(k){let r=await nS(t,e);if(r?.kind!=="analytic"||!r.renderer)return r;let a=st().find(i=>i.renderer===r.renderer);if(!a?.analytic)return r;let n=await Jn(a.analytic,r.operationIndex)||await Ac(a.analytic,r.operationIndex,a.scene);return{...r,featureId:n||null}}let s=await GE(t,e);if(s?.kind==="analytic"&&S.analytic){let r=await Jn(S.analytic,s.operationIndex)||await Ac(S.analytic,s.operationIndex,S.scene);return{...s,featureId:r||null}}return s}function GE(t,e){return S.renderer.pick(Ae,t,e,{activeNetId:M.activeNetId,selectedFeatureId:M.selectedFeatureId,layerOffsets:sa(),visibleLayers:M.mode==="3d"?S.visible3dLayers:S.compareLayers,showBoard:M.showBoard,showComponents:M.showComponents,componentOpacity:de(1-M.separation/.1,0,1),boardOpacity:1-M.separation*.72,isolateNet:M.isolateNet,compareMode:M.mode==="layer",compareOffsets:ps,visibleTileIds:M.mode==="3d"?S.visibleTileIds:null})}async function em(t,e){if(!Ae||!(k||S.renderer))return null;let s=z.getBoundingClientRect(),r=await Zg((t-s.left)*z.width/s.width,(e-s.top)*z.height/s.height),a=k?k.placements.get(r.occurrenceKey)?.board:S,n=r.featureId&&a?gg(a.scene.features.get(r.featureId),a):null;return{...r,renderer:void 0,selection:n}}function tm(t,e,s){let r=t.scene.componentFeatures.get(String(e)),a=r?t.scene.features.get(Number(r.featureId))?.bounds:null;if(!a)return null;let n=a[2]+a[5]>=0;return s([(a[0]+a[3])/2,(a[1]+a[4])/2,n?a[5]:a[2]])}function us(t,e){if(!Ae)return null;let s=Xa(Ae.matrix,po(e,t),Ae.viewport);if(!s)return null;let r=z.getBoundingClientRect();return{x:r.left+s.x*r.width/z.width,y:r.top+s.y*r.height/z.height}}function KE(t,e){if(!k||!z)return null;let s=z.getBoundingClientRect(),r=(t-s.left)/s.width*2-1,a=1-(e-s.top)/s.height*2,n=Tf(L,r,a,s.width/Math.max(s.height,1)),i=k.placed.filter(c=>c.primitives&&c.occurrence.pickSurface).map(c=>({key:c.occurrence.path,matrix:c.matrix,primitives:c.primitives})),o=_f(i,n);return o?{occurrence:o.key,pointMm:o.point.map(c=>c/sl),normal:o.normal,toCamera:n.direction.map(c=>-c)}:null}function sm(t){if(!da())return;if(rd(t)){t.key==="Escape"&&t.target instanceof HTMLInputElement&&t.target.blur();return}if(ad(t))return;let e=t.key.toLowerCase();if(M.workspace==="schematic"){if(e==="/")t.preventDefault(),ki("search"),je.querySelector("#entity-search")?.focus();else if(e==="escape")Y.activeNetUid?(Y.activeNetUid="",M.activeNetId=0,D.activeNetUid="",he?.setHighlightedNet(""),lt()):pa();else if(e==="~"||t.key==="~"){t.preventDefault();let s=M.selectedSchematicFeature?.netUid;s&&(Y.activeNetUid===s?(Y.activeNetUid="",M.activeNetId=0,D.activeNetUid="",he?.setHighlightedNet("")):Lg(s,M.selectedSchematicFeature))}else if(e==="home")D?.frameWorld();else if(e==="[")li("previous");else if(e==="]")li("next");else if(e==="n"){t.preventDefault();let s=D?.cycleNetIntrasheetLink(t.shiftKey?-1:1);s?.pageId&&(M.selectedPageId=s.pageId,D.selectedPageId=s.pageId,am())}else if(t.altKey&&e==="arrowup")li("parent");else if(t.key.startsWith("Arrow")){t.preventDefault();let s=t.key==="ArrowRight"?32:t.key==="ArrowLeft"?-32:0,r=t.key==="ArrowDown"?32:t.key==="ArrowUp"?-32:0;D?.pan(s,r)}return}if(k&&BS(t,e)){t.preventDefault();return}if(e==="/")t.preventDefault(),ki("search"),je.querySelector("#entity-search").focus();else if(e==="escape")qe();else if(e==="i"&&M.workspace==="pcb"&&ar())t.preventDefault(),nr(!M.isolateNet);else if(e==="home")L.frame(ui());else if(e==="`")Ag(!M.showStats);else if(e==="5"&&M.mode==="3d")HE();else if(["x","y","z"].includes(e))L.setAxis(e,t.shiftKey);else if(e==="f")L.flip();else if(e==="r")L.rotateZ(t.shiftKey?-1:1);else if(e===" "){t.preventDefault();let s=S.scene.features.get(M.selectedFeatureId);s?.bounds&&L.setFocus([(s.bounds[0]+s.bounds[3])/2,(s.bounds[1]+s.bounds[4])/2,(s.bounds[2]+s.bounds[5])/2])}else if(t.key.startsWith("Arrow")){t.preventDefault();let s=t.key==="ArrowRight"?32:t.key==="ArrowLeft"?-32:0,r=t.key==="ArrowDown"?32:t.key==="ArrowUp"?-32:0;L.pan(s,r,z.clientHeight,M.mode==="layer")}}function ki(t){M.activeTab=t,Ot.classList.remove("panel-collapsed"),Es(".rail-tab").forEach(e=>{e.classList.toggle("active",e.dataset.tab===t)}),Es(".tab-panel").forEach(e=>{e.classList.toggle("active",e.dataset.panel===t)})}var qc=NaN,Wc=NaN,Xc="",it=null,fs=!1,Js=!1,ea=96,VE={"x:1":"Right (+X)","x:-1":"Left (-X)","y:1":"Back (+Y)","y:-1":"Front (-Y)","z:1":"Top (+Z)","z:-1":"Bottom (-Z)"};function HE(){!L||M.mode==="layer"||L.setOrthographic(!L.orthographic)}function Ws(){if(!ge||!L)return;let t=Math.min(window.devicePixelRatio||1,2),e=Math.round(ea*t),s=it?`${it.axis}:${it.sign}`:"",r=`${t}|${s}|${fs?1:0}|${Js?1:0}`;if(L.azimuth===qc&&L.polar===Wc&&ge.width===e&&ge.height===e&&r===Xc)return;(ge.width!==e||ge.height!==e)&&(ge.width=e,ge.height=e),qc=L.azimuth,Wc=L.polar,Xc=r;let a=ge.getContext("2d");a.setTransform(t,0,0,t,0,0),a.clearRect(0,0,ea,ea);let n=ea/2,i=ea/2,o=31;a.beginPath(),a.arc(n,i,44,0,Math.PI*2),a.fillStyle=Js?"rgba(15, 23, 42, 0.42)":fs?"rgba(15, 23, 42, 0.28)":"rgba(15, 23, 42, 0.14)",a.fill(),a.lineWidth=1,a.strokeStyle=Js||fs?"rgba(226, 232, 240, 0.34)":"rgba(148, 163, 184, 0.22)",a.stroke();let c=L.basis(),l=[{axis:"x",label:"X",color:"#ef4444",vector:[1,0,0]},{axis:"y",label:"Y",color:"#22c55e",vector:[0,1,0]},{axis:"z",label:"Z",color:"#3b82f6",vector:[0,0,1]}],d=[];for(let h of l)for(let u of[-1,1]){let g=h.vector.map(w=>w*u),p=zc(g,c.right),y=-zc(g,c.up),v=zc(g,c.back);d.push({...h,sign:u,depth:v,point:[n+p*o,i+y*o]})}let f=d.sort((h,u)=>h.depth-u.depth),b=!1,m=()=>{b||(b=!0,a.beginPath(),a.arc(n,i,2.5,0,Math.PI*2),a.fillStyle="rgba(226, 232, 240, 0.72)",a.fill())};bi=[];for(let h of f){h.depth>=0&&m();let u=h.sign===1,g=!!(it&&it.axis===h.axis&&it.sign===h.sign),p=de((h.depth+1)*.5,0,1),y=(u?10.5:8.2)+(g?1.4:0),v=h.point[0]-n,w=h.point[1]-i,x=Math.hypot(v,w);if(x>y*.5&&(u||g||h.depth>.1)){let A=Math.max(0,x-y+1),T=n+v/x*A,R=i+w/x*A;a.save(),a.beginPath(),a.moveTo(n,i),a.lineTo(T,R),a.lineCap="round",a.strokeStyle=h.color,a.lineWidth=u?g?2.8:2.3:1.4,a.globalAlpha=u?.55+p*.45:g?.75:.32*p,a.stroke(),a.restore()}a.save(),a.beginPath(),a.arc(h.point[0],h.point[1],y,0,Math.PI*2),u?(a.globalAlpha=.62+p*.38,a.fillStyle=h.color,a.fill(),a.lineWidth=g?2:1.25,a.strokeStyle=g?"#ffffff":"rgba(15, 23, 42, 0.42)",a.stroke()):(a.globalAlpha=g?.95:.48+p*.42,a.fillStyle=g?h.color:"rgba(15, 23, 42, 0.72)",a.fill(),a.lineWidth=g?2:1.75,a.strokeStyle=g?"#ffffff":h.color,a.stroke()),a.restore();let E=!u&&(g||h.depth>.35);(u||E)&&(a.save(),a.fillStyle="#ffffff",a.font=u?"700 11px Inter, system-ui, -apple-system, sans-serif":"700 9px Inter, system-ui, -apple-system, sans-serif",a.textAlign="center",a.textBaseline="middle",a.globalAlpha=u?.72+p*.28:g?1:.9,a.fillText(u?h.label:`-${h.label}`,h.point[0],h.point[1]+.5),a.restore()),bi.push({...h,radius:y+4})}m()}function xb(t){let e=ge.getBoundingClientRect(),s=t.clientX-e.left,r=t.clientY-e.top,a=null;for(let n of bi){let i=Math.hypot(s-n.point[0],r-n.point[1]);i>n.radius||(!a||n.depth>a.item.depth+.05||Math.abs(n.depth-a.item.depth)<=.05&&i<a.dist)&&(a={item:n,dist:i})}return a?.item||null}function rm(){if(!ge||ge.dataset.bound==="true")return;ge.dataset.bound="true";let t=!1,e=!1,s=0,r=0,a=0,n=0;ge.addEventListener("pointerenter",()=>{fs=!0,Ws()}),ge.addEventListener("pointerleave",()=>{t||(fs=!1,it=null,ge.classList.remove("axis-hover"),ge.title="Click an axis to align \xB7 drag to orbit",Ws())}),ge.addEventListener("pointerdown",o=>{o.button!==0||!L||(o.stopPropagation(),t=!0,e=!1,s=a=o.clientX,r=n=o.clientY,fs=!0,ge.setPointerCapture?.(o.pointerId))}),ge.addEventListener("pointermove",o=>{if(t&&L){let d=o.clientX-a,f=o.clientY-n;a=o.clientX,n=o.clientY,!e&&Math.hypot(o.clientX-s,o.clientY-r)>=3&&(e=!0,Js=!0,it=null,ge.classList.remove("axis-hover"),ge.classList.add("dragging"),L.clearOrbitPivot(),M.dragging=!0),e&&(k&&(k.framed=!0),M.mode==="layer"?L.pan(d,f,z.clientHeight,!0):L.orbit(d,f));return}let c=xb(o);(c?.axis!==it?.axis||c?.sign!==it?.sign)&&(it=c?{axis:c.axis,sign:c.sign}:null,ge.classList.toggle("axis-hover",!!c),ge.title=c?`${VE[`${c.axis}:${c.sign}`]} \xB7 click to align, drag to orbit`:"Click an axis to align \xB7 drag to orbit",Ws())});let i=(o,c=!1)=>{if(!t)return;t=!1;let l=e;e=!1,Js=!1,M.dragging=!1,ge.classList.remove("dragging"),ge.hasPointerCapture?.(o.pointerId)&&ge.releasePointerCapture(o.pointerId);let d=ge.getBoundingClientRect(),f=!c&&o.clientX>=d.left&&o.clientX<=d.right&&o.clientY>=d.top&&o.clientY<=d.bottom;if(fs=f,f||(it=null,ge.classList.remove("axis-hover")),!c&&!l&&L){let b=xb(o);if(b){k&&(k.framed=!0);let m=b.sign<0,h=L.isAlignedWith(b.axis,m);L.setAxis(b.axis,h?!m:m)}}Ws()};ge.addEventListener("pointerup",o=>i(o,!1)),ge.addEventListener("pointercancel",o=>i(o,!0))}function qE(){if(M.mode!=="layer"||!Ae){ta.firstChild&&(ta.textContent="");return}let t=bs(),e=Mg();ta.innerHTML=S.scene.copperLayers.filter(s=>e.has(Number(s.id))).map(s=>{let r=ps.get(Number(s.id))||[0,0,0],a=WE([t[0]+r[0],t[4]+r[1],0],Ae.matrix,z.clientWidth,z.clientHeight);return!a||a[0]<-100||a[0]>z.clientWidth+100||a[1]<-100||a[1]>z.clientHeight+100?"":`<span style="left:${a[0]}px;top:${a[1]}px">${H(s.name)}</span>`}).join("")}function am(){if(M.workspace!=="schematic"||!D){aa.innerHTML="";return}aa.innerHTML=Y.visiblePages.filter(t=>D.pagePixelWidth(t)>120).map(t=>{let[e,s]=D.worldToScreen(t.worldX+8*D.scale,t.worldY-6*D.scale),r=t.id===M.selectedPageId,n=Y.activeNetUid&&t.netUids.includes(Y.activeNetUid)?"#18ef52":r?"#3b82f6":"#4b8de8";return`<div class="schematic-page-label" style="left:${e}px;top:${s}px;border-left-color:${n}">
        <strong>${H(t.name)}</strong>
        <small>Page ${t.sheetNumber} &middot; ${t.featureCount.toLocaleString()} features</small>
      </div>`}).join("")}function WE(t,e,s,r){let a=t[0],n=t[1],i=t[2],o=e[0]*a+e[4]*n+e[8]*i+e[12],c=e[1]*a+e[5]*n+e[9]*i+e[13],l=e[3]*a+e[7]*n+e[11]*i+e[15];return Math.abs(l)<1e-8?null:[(o/l*.5+.5)*s,(.5-c/l*.5)*r]}function zc(t,e){return t[0]*e[0]+t[1]*e[1]+t[2]*e[2]}function $c(t,e){M.frameSamples.push({intervalMs:t,cpuMs:e}),M.frameSamples.length>180&&M.frameSamples.shift()}function Mb(t,e){if(!t.length)return 0;let s=[...t].sort((r,a)=>r-a);return s[Math.min(s.length-1,Math.floor((s.length-1)*e))]}function Yc(t){if(!oi||(M.frames+=1,t-M.fpsAt<=500))return;M.fps=M.frames*1e3/(t-M.fpsAt);let e=M.frameSamples;if(M.frameIntervalMs=e.length?e.reduce((n,i)=>n+i.intervalMs,0)/e.length:0,M.frameCpuMs=e.length?e.reduce((n,i)=>n+i.cpuMs,0)/e.length:0,M.frameIntervalP95Ms=Mb(e.map(n=>n.intervalMs),.95),M.frameCpuP95Ms=Mb(e.map(n=>n.cpuMs),.95),M.frames=0,M.fpsAt=t,Tg(),M.workspace==="bom"){let n=gt?.payload?.counts||{},i=[["Renderer","BoM DOM table"],["Schema",gt?.payload?.schema||"-"],["Grouped rows",n.rows||0],["Components",n.components||0],["DNP components",n.dnpComponents||0],["Extra columns",gt?.payload?.extraColumns?.length||0],["Frame interval",`${M.frameIntervalMs.toFixed(2)} ms avg / ${M.frameIntervalP95Ms.toFixed(2)} p95`],["CPU frame",`${M.frameCpuMs.toFixed(2)} ms avg / ${M.frameCpuP95Ms.toFixed(2)} p95`],["FPS",M.fps.toFixed(1)]];oi.innerHTML=i.map(([o,c])=>`<dt>${o}</dt><dd>${c}</dd>`).join("");return}let s=M.workspace==="schematic"&&D?D.stats():null,r=M.workspace==="schematic"&&he?he.stats():null,a=M.workspace==="schematic"&&D?he?.active?[["Renderer","SVG DOM schematic detail"],["Pages",Y.pages.length],["Mounted pages",r.mountedPages],["Active page",r.activePage],["DOM nodes",r.domNodes.toLocaleString()],["Indexed features",r.indexedFeatures.toLocaleString()],["Indexed nets",r.indexedNets.toLocaleString()],["SVG cache",`${r.cachedSvgPages} pages / ${(r.cachedSvgBytes/1048576).toFixed(1)} MB`],["Selection",`${r.selectionMs.toFixed(1)} ms`],["Active net",S.scene.nets.find(n=>n.uid===Y.activeNetUid)?.name||"-"],["Tracking links",`${s.netFlowSegments} total / ${s.netFlowIntrasheetSegments} local`],["Tracking verts",s.netFlowVertices.toLocaleString()],["Mount",`${r.mountMs.toFixed(1)} ms`],["Highlight",`${r.highlightMs.toFixed(1)} ms`],["Fallback",r.fallbackReason||"-"],["Frame interval",`${M.frameIntervalMs.toFixed(2)} ms avg / ${M.frameIntervalP95Ms.toFixed(2)} p95`],["CPU frame",`${M.frameCpuMs.toFixed(2)} ms avg / ${M.frameCpuP95Ms.toFixed(2)} p95`],["FPS",M.fps.toFixed(1)]]:[["Renderer",he?"SVG DOM + WebGPU world":"WebGPU schematic world"],["Pages",Y.pages.length],["Visible pages",Y.visiblePages.length],["DOM pages",r?r.mountedPages:0],["DOM nodes",r?r.domNodes.toLocaleString():"0"],["Indexed SVG features",r?r.indexedFeatures.toLocaleString():"0"],["SVG cache",r?`${r.cachedSvgPages} pages / ${(r.cachedSvgBytes/1048576).toFixed(1)} MB`:"0 pages"],["JS heap",r?.heapMb?`${r.heapMb.toFixed(1)} MB`:"-"],["Hierarchy links",Y.manifest.edges?.length||0],["Selected page",Y.byId.get(M.selectedPageId)?.name||"-"],["Active net",S.scene.nets.find(n=>n.uid===Y.activeNetUid)?.name||"-"],["Tracking links",`${s.netFlowSegments} total / ${s.netFlowIntrasheetSegments} local`],["Downloaded",`${(D.downloadedBytes/1048576).toFixed(1)} MB`],["Resident vectors",`${(s.residentVectorBytes/1048576).toFixed(1)} MB`],["Vector pages",`${s.vectorChunks} loaded / ${s.vectorLoads} loading`],["Vector draw",`${s.vectorVertices.toLocaleString()} verts / ${s.vectorDrawChunks} chunks`],["Native detail",`${s.nativeDetailPages} pages @ ${s.nativePxPerMm} / ${s.nativeThresholdPxPerMm} px/mm`],["Vector failures",s.failedVectorChunks],["Truncated",s.truncatedVectors],["Frame interval",`${M.frameIntervalMs.toFixed(2)} ms avg / ${M.frameIntervalP95Ms.toFixed(2)} p95`],["CPU frame",`${M.frameCpuMs.toFixed(2)} ms avg / ${M.frameCpuP95Ms.toFixed(2)} p95`],["FPS",M.fps.toFixed(1)]]:[["Renderer","WebGPU semantic glTF"],["Mode",M.mode==="3d"?"3D":"Layer Compare"],["Visible layers",M.mode==="3d"?S.visible3dLayers.size:S.compareLayers.size],["Resident tiles",S.scene.loaded.size],["Loading tiles",S.scene.loading.size],["Failed tiles",S.scene.failed.size],["Triangles",Math.round(S.triangles).toLocaleString()],["Downloaded",`${(S.loadedBytes/1048576).toFixed(1)} MB`],["Resident GLB",`${(S.residentTileBytes/1048576).toFixed(1)} MB`],["Resident GPU",`${(S.residentTileGpuBytes/1048576).toFixed(1)} MB`],["Tile loads",S.tileLoads.toLocaleString()],["Tile evictions",S.tileEvictions.toLocaleString()],["Tile scheduler",`${S.tileSchedulerMs.toFixed(2)} ms`],["Active net",S.scene.nets.find(n=>Number(n.id)===M.activeNetId)?.name||"-"],["Frame interval",`${M.frameIntervalMs.toFixed(2)} ms avg / ${M.frameIntervalP95Ms.toFixed(2)} p95`],["CPU frame",`${M.frameCpuMs.toFixed(2)} ms avg / ${M.frameCpuP95Ms.toFixed(2)} p95`],["FPS",M.fps.toFixed(1)]];oi.innerHTML=a.map(([n,i])=>`<dt>${n}</dt><dd>${i}</dd>`).join("")}function Ci(t){return`rgb(${t.slice(0,3).map(e=>Math.round(e*255)).join(" ")})`}function XE(){if(!tt)return;let t=S.scene.layers||[];if(!t.length){tt.innerHTML='<div class="selection-empty" style="padding:40px;text-align:center;">No stackup information available for this board.</div>';return}let e=t.filter(B=>["copper","dielectric","paste","silkscreen","soldermask"].includes(B.role)),s=S.topology.board?.stackup||{},r=B=>{if(B==null||B==="")return"None";let j=String(B);return H(j.includes(".")?j.split(".").pop():j)},a=(B,j=4)=>{let K=Number(B);return Number.isFinite(K)&&K>0?K.toFixed(j):"-"},n=(B,j=3)=>{let K=Number(B);return Number.isFinite(K)?K.toFixed(j):"-"},i=B=>{if(B==null||B==="")return"No";if(typeof B=="boolean")return B?"Yes":"No";let j=String(B).trim().toLowerCase(),K=j.includes(".")?j.split(".").pop():j;return["0","false","no","n","off","none"].includes(K)?"No":(["1","true","yes","y","on"].includes(K),"Yes")},o=B=>({copper:"Copper",dielectric:"Dielectric",paste:"Paste",silkscreen:"Silkscreen",soldermask:"Solder mask"})[B]||String(B||"Layer"),c=B=>B.role!=="dielectric"?"":B.type==="core"?"Core":B.type==="prepreg"||(B.material||"").toLowerCase().includes("prepreg")?"Prepreg":"Core",l=(B,j=4)=>{let K=Number(B.thickness_mm);return Number.isFinite(K)&&K>0?`${K.toFixed(j)} mm`:"Not specified"},d=B=>{let j=o(B.role),K=String(B.material||"").trim(),te=K&&K.toLowerCase()!==String(B.role||"").toLowerCase();if(B.role==="dielectric"){let le=[te?K:"",a(B.epsilon_r,3)!=="-"?`\u03B5r ${a(B.epsilon_r,3)}`:"",a(B.loss_tangent,4)!=="-"?`tan \u03B4 ${a(B.loss_tangent,4)}`:""].filter(Boolean).join(" \xB7 ");return{primary:`${B.name} \xB7 ${c(B)}`,secondary:le}}return{primary:[B.name,j,te?K:""].filter(Boolean).join(" \xB7 "),secondary:""}},f=0,b=0,m=0,h=0;e.forEach(B=>{h+=B.thickness_mm||0,B.role==="copper"?B.name.toLowerCase().includes("gnd")||B.name.toLowerCase().includes("pwr")||B.name.toLowerCase().includes("plane")?b++:f++:B.role==="dielectric"&&m++});let u=S.scene.copperLayers||[],g=0,p=0,y=0,v=[...(S.scene.manifest?.barrels||[]).filter(B=>B.kind==="via"),...[...S.scene.features.values()].filter(B=>B.kind==="via")],w=qf(u,v);g=w.counts.thru,p=w.counts.blind,y=w.counts.buried;let x=w.spans,E=30,A=E,T=[],R=new Map(e.map((B,j)=>[B,j])),I=$E(e),N=(B,j)=>{let K=I.get(B.name);if(K!==void 0)return K;let te=Number(B.stack_index);return Number.isFinite(te)?te:j+1e5},C=[...e].sort((B,j)=>{let K=N(B,R.get(B)||0),te=N(j,R.get(j)||0);return K!==te?K-te:(j.z_mm||0)-(B.z_mm||0)});C.forEach(B=>{let j=12;B.role==="dielectric"?j=Math.max(160,Math.min(360,(B.thickness_mm||.1)*140)):B.role==="copper"?j=22:B.role==="soldermask"&&(j=14),T.push({...B,svgY:A,svgHeight:j}),A+=j});let _=800,P=130,O=240,F=P+O+16,G=F+84,W="";T.forEach(B=>{let j=B.color||"#7f7f7f";B.role==="copper"?j=B.color||"#f97316":B.role==="dielectric"?j="#a98d5c":B.role==="paste"?j="#cbd5e1":B.role==="soldermask"?j="#1b4332":B.role==="silkscreen"&&(j="#e2e8f0");let K=u.findIndex(um=>um.name===B.name),te=d(B),le=B.svgY+B.svgHeight/2,pe=!!te.secondary&&B.svgHeight>=38,Ie=pe?le-5:le+3,_s=H(B.id),At=H(B.name),q=Number.isFinite(Number(B.thickness_mm))&&Number(B.thickness_mm)>0,ye=H(q?l(B):"\u2014"),dt=H([te.primary,te.secondary,`Thickness ${l(B)}`].filter(Boolean).join("; "));W+=`
      <g class="stackup-svg-layer" data-layer-id="${_s}" data-layer-name="${At}">
        <title>${dt}</title>
        <rect x="${P}" y="${B.svgY}" width="${O}" height="${B.svgHeight}" fill="${j}" opacity="0.85" rx="1"/>
        <text x="${P-8}" y="${B.svgY+B.svgHeight/2+3}" fill="var(--muted)" font-size="9px" text-anchor="end" font-weight="700">
          ${B.role==="copper"?K+1:""}
        </text>
        <path class="stackup-layer-dimension" d="M ${F+6} ${B.svgY+1} H ${F} V ${B.svgY+B.svgHeight-1} H ${F+6}" />
        <text class="stackup-layer-thickness" x="${F+10}" y="${le+3}" fill="var(--muted)" font-size="8.5px" font-weight="650">
          ${ye}
        </text>
        <text class="stackup-layer-name" x="${G}" y="${Ie}" fill="var(--foreground)" font-size="9px" font-weight="650">
          ${H(te.primary)}
        </text>
        ${pe?`<text class="stackup-layer-metadata" x="${G}" y="${le+10}" fill="var(--muted)" font-size="8px">${H(te.secondary)}</text>`:""}
      </g>
    `});let X="",J=T.filter(B=>B.role==="copper");x.forEach((B,j)=>{let K=T.find(q=>q.name===B.startName),te=T.find(q=>q.name===B.endName);if(!K||!te)return;let le=K.svgY,pe=te.svgY+te.svgHeight,Ie=P+(j+1)*O/(x.length+1),_s=B.type==="thru"?"Thru":B.type==="blind"?"Blind":"Buried",At=`var(--stackup-via-${B.type})`;X+=`
      <g class="stackup-svg-via" data-via-type="${B.type}">
        <title>${_s}: ${B.startName} \u2192 ${B.endName}</title>
        ${J.map(q=>q.svgY>=K.svgY&&q.svgY<=te.svgY?`<rect x="${Ie-5}" y="${q.svgY}" width="10" height="${q.svgHeight}" fill="${At}" rx="0.5" />`:"").join("")}
        <rect x="${Ie-2}" y="${le}" width="4" height="${pe-le}" fill="${At}" opacity="0.95" />
        <rect x="${Ie-.75}" y="${le-1}" width="1.5" height="${pe-le+2}" fill="var(--panel)" opacity="0.9" />
      </g>
    `});let se=`
    <svg class="stackup-visual-svg" viewBox="0 0 ${_} ${A+10}" width="${_}" height="${A+10}">
      <g class="stackup-svg-column-headings" aria-hidden="true">
        <text x="${F+10}" y="15">Thickness</text>
        <text x="${G}" y="15">Layer / material properties</text>
      </g>
      <g class="stackup-total-dimension" aria-label="Total board thickness ${h.toFixed(4)} millimetres">
        <path d="M 76 ${E} H 68 V ${A} H 76" />
        <text x="68" y="15">Total ${h.toFixed(4)} mm</text>
      </g>
      ${W}
      ${X}
    </svg>
    <div class="stackup-via-legend" aria-label="Via span legend">
      <span><i data-via-type="thru"></i>Thru</span>
      <span><i data-via-type="blind"></i>Blind</span>
      <span><i data-via-type="buried"></i>Buried</span>
    </div>
  `,ee="";C.forEach(B=>{let j="silk";B.role==="copper"?j="copper":B.role==="dielectric"?j="dielectric":B.role==="paste"?j="paste":B.role==="soldermask"&&(j="mask");let K=c(B),te=H(B.id),le=H(B.name),pe=d(B);ee+=`
      <tr data-layer-id="${te}" data-layer-name="${le}" tabindex="0" aria-label="${H(`${pe.primary}; thickness ${l(B)}`)}">
        <td><strong>${le}</strong></td>
        <td><span class="stackup-badge ${j}">${B.role}</span></td>
        <td>${K||"-"}</td>
        <td>${H(B.material||"-")}</td>
        <td>${B.role==="dielectric"?a(B.epsilon_r,3):"-"}</td>
        <td>${B.role==="dielectric"?a(B.loss_tangent,4):"-"}</td>
        <td>${B.thickness_mm?B.thickness_mm.toFixed(4)+" mm":"-"}</td>
      </tr>
    `});let $="",V=S.topology.board?.net_classes||[],oe=B=>{let j=n(B);return j==="-"?j:`${j} mm`};V.length?V.forEach(B=>{$+=`
        <tr>
          <td><strong>${B.name}</strong></td>
          <td>${oe(B.track_width)}</td>
          <td>${oe(B.clearance)}</td>
          <td>${oe(B.diff_pair_width)}</td>
          <td>${oe(B.diff_pair_gap)}</td>
          <td>${Number.isFinite(Number(B.via_diameter))?`${n(B.via_drill)}/${n(B.via_diameter)} mm`:"-"}</td>
        </tr>
      `}):$=`
      <tr>
        <td colspan="6" class="selection-empty" style="text-align: center;">No design rules or impedance classes defined.</td>
      </tr>
    `,tt.innerHTML=`
    <div class="stackup-header">
      <div class="stackup-header-title">
        <h1>Layer Stackup</h1>
        <p>Board cross-section profile, layer properties & design rules</p>
      </div>
    </div>

    <div class="stackup-workspace-body">
      <div class="stackup-diagram-card">
        <span class="stackup-section-title">Cross-Section Profile</span>
        ${se}
      </div>
      <aside class="stackup-side-panel">
      <div class="stackup-summary-grid">
        <div class="stackup-summary-card">
          <label>Total Thickness</label>
          <span>${h.toFixed(4)} mm</span>
        </div>
        <div class="stackup-summary-card">
          <label>Copper Layers</label>
          <span>${u.length} (${f} Sig / ${b} Plane)</span>
        </div>
        <div class="stackup-summary-card">
          <label>Dielectrics</label>
          <span>${m} Layers</span>
        </div>
        <div class="stackup-summary-card">
          <label>Thru Vias</label>
          <span>${g}</span>
        </div>
        <div class="stackup-summary-card">
          <label>Blind Vias</label>
          <span>${p}</span>
        </div>
        <div class="stackup-summary-card">
          <label>Buried Vias</label>
          <span>${y}</span>
        </div>
      </div>
      <span class="stackup-section-title stackup-section-heading">Fabrication</span>
      <div class="stackup-summary-grid">
        <div class="stackup-summary-card">
          <label>Copper Finish</label>
          <span>${r(s.copper_finish)}</span>
        </div>
        <div class="stackup-summary-card">
          <label>Edge Connector</label>
          <span>${i(s.edge_connector)}</span>
        </div>
        <div class="stackup-summary-card">
          <label>Castellated Holes</label>
          <span>${i(s.castellated_pads)}</span>
        </div>
        <div class="stackup-summary-card">
          <label>Edge Plating</label>
          <span>${i(s.edge_plating)}</span>
        </div>
      </div>
      <div class="stackup-tables-container">
        <div class="stackup-table-section">
          <div class="stackup-section-title stackup-section-heading">
            <span>Layers Stackup</span>
            <small>Hover or focus a row to locate it</small>
          </div>
          <div class="stackup-table-wrapper">
            <table class="stackup-table">
              <thead>
                <tr>
                  <th>Layer</th>
                  <th>Type</th>
                  <th>Subtype</th>
                  <th>Material</th>
                  <th>\u03B5r</th>
                  <th>tan \u03B4</th>
                  <th>Thickness</th>
                </tr>
              </thead>
              <tbody>
                ${ee}
              </tbody>
            </table>
          </div>
        </div>

        <div class="stackup-table-section">
          <span class="stackup-section-title stackup-section-heading">Impedance Net Classes</span>
          <div class="stackup-table-wrapper">
            <table class="stackup-table">
              <thead>
                <tr>
                  <th>Class</th>
                  <th>Width</th>
                  <th>Clearance</th>
                  <th>Diff W</th>
                  <th>Diff Gap</th>
                  <th>Drill/Dia</th>
                </tr>
              </thead>
              <tbody>
                ${$}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      </aside>
    </div>
  `;let Se=(B,j)=>{tt.querySelectorAll(".stackup-svg-layer").forEach(K=>{let te=K.dataset.layerId===B;K.classList.toggle("active",te&&j)}),tt.querySelectorAll(".stackup-table tbody tr[data-layer-id]").forEach(K=>{let te=K.dataset.layerId===B;K.classList.toggle("active",te&&j)})},Xe=B=>{let j=tt.querySelector(".stackup-diagram-card"),K=tt.querySelector(`.stackup-svg-layer[data-layer-id="${CSS.escape(B)}"]`);if(!j||!K||j.scrollHeight<=j.clientHeight)return;let te=j.getBoundingClientRect(),le=K.getBoundingClientRect(),pe=j.scrollTop+le.top-te.top-(j.clientHeight-le.height)/2,Ie=window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;j.scrollTo({top:Math.max(0,pe),behavior:Ie?"auto":"smooth"})},Fe=(B,{revealDiagram:j=!1}={})=>{B.forEach(K=>{let te=()=>{let pe=K.dataset.layerId;Se(pe,!0),j&&Xe(pe)},le=()=>Se(null,!1);K.addEventListener("mouseenter",te),K.addEventListener("mouseleave",le),j&&(K.addEventListener("focus",te),K.addEventListener("blur",le))})};Fe(tt.querySelectorAll(".stackup-svg-layer")),Fe(tt.querySelectorAll(".stackup-table tbody tr[data-layer-id]"),{revealDiagram:!0})}function $E(t){let e=t.filter(a=>a.role==="dielectric");if(!(e.length===1&&e[0]?.name==="Board"))return new Map;let r=new Map;return["F.SilkS","F.Paste","F.Mask","F.Cu","Board","B.Cu","B.Mask","B.Paste","B.SilkS"].forEach((a,n)=>r.set(a,n)),r}function nm({observed:t,intersecting:e,active:s}){return t?!!e:!!s}function im({shown:t,mounted:e,isCurrent:s}){return!!t&&!!e&&typeof s=="function"&&!s()}function om(){let t=null;return{begin(){return t?.abort(),t=new AbortController,t},owns(e){return e!==null&&e===t&&!e.signal.aborted},cancel(){t?.abort(),t=null}}}async function cm(t,e,{owner:s,bundleUrl:r,loadBundle:a,now:n=()=>performance.now()}){let i=n(),o={},{signal:c}=e,l=()=>s.owns(e)&&t.isConnected;try{t.renderLoading();let d=n(),{bundle:f,topology:b,semanticGeometry:m,assetCache:h}=await a(r,o,c);if(o.bundle_group_total_ms=n()-d,!l())return;t.renderShell();let u=n(),g=await t.mountViewer({topology:b,semanticGeometry:m,readiness:f.readiness,assetCache:h,signal:c});if(!l()){g?.dispose?.();return}t.publishController(g),o.mount_and_first_frame_ms=n()-u,Object.assign(o,g?.performance||{}),o.reload_to_visible_ms=n()-i,t.emitReady({schema:"prism.semantic_viewer_performance.a0",milestone:"board-visible",readiness_stage:f.readiness?.stage||"semantic-ready",readiness_progress:f.readiness?.progress??100,timings:o})}catch(d){if(!l())return;t.renderError(d),t.emitError(d)}}function YE(){return`
    <style>
      ${_l}
      #app { grid-template-columns: minmax(0, 1fr) 376px; }
      #app.panel-collapsed { grid-template-columns: minmax(0, 1fr) 46px; }
      #app.workspace-stackup { grid-template-columns: minmax(0, 1fr); }
      #selection-card { display: none !important; }
      #scene-stats {
        position: absolute; top: 52px; right: 122px; z-index: 4; margin: 0; padding: 8px 10px;
        display: grid; grid-template-columns: auto auto; gap: 2px 12px;
        background: rgb(15 20 28 / 0.82); color: #dbe4f0; border-radius: 6px;
        font: 11px/1.4 "SFMono-Regular", Consolas, monospace; font-variant-numeric: tabular-nums;
        pointer-events: none;
      }
      #scene-stats[hidden] { display: none; }
      #scene-stats dt { color: #8a97a8; }
      #scene-stats dd { margin: 0; text-align: right; }
      /* System mode (SB2-31f): board labels, the move gizmo and the key list. */
      #system-labels { position: absolute; inset: 0; z-index: 2; pointer-events: none; overflow: hidden; }
      #system-labels[hidden] { display: none; }
      .scene-label {
        position: absolute; left: 0; top: 0; display: flex; flex-direction: column; align-items: center;
        padding: 2px 7px; border-radius: 5px; background: rgb(15 20 28 / 0.72); color: #f1f5f9;
        font: 500 11px/1.35 system-ui, -apple-system, "Segoe UI", sans-serif; white-space: nowrap; margin-top: -6px;
      }
      .scene-label[hidden] { display: none; }
      .scene-label span { font-weight: 400; color: #cbd5e1; font-size: 10px; }
      .scene-label.stand-in { background: rgb(71 85 105 / 0.78); }
      .scene-label.restricted { background: rgb(55 65 81 / 0.85); }
      .scene-label.failed { background: rgb(153 27 27 / 0.8); }
      .scene-label.selected { background: rgb(37 99 235 / 0.92); }
      #move-gizmo { position: absolute; inset: 0; z-index: 3; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
      #move-gizmo[hidden] { display: none; }
      #move-gizmo .ring { stroke-width: 2.5; opacity: 0.75; pointer-events: stroke; cursor: grab; }
      #move-gizmo .ring:hover { stroke-width: 5; opacity: 1; }
      #move-gizmo .arrow { pointer-events: visiblePainted; cursor: grab; }
      #move-gizmo .arrow line { stroke-width: 4; stroke-linecap: round; }
      #move-gizmo .arrow:hover line { stroke-width: 6; }
      #move-gizmo .arrow text { font: 700 11px system-ui, -apple-system, "Segoe UI", sans-serif; paint-order: stroke; }
      #move-gizmo .pivot { fill: #0f172a; stroke: #fff; stroke-width: 1.5; }
      #move-gizmo .readout { font: 600 12px system-ui, -apple-system, "Segoe UI", sans-serif; fill: #0f172a;
        paint-order: stroke; stroke: #fff; stroke-width: 3px; }
      /* Harness handles and flags (4c): an overlay projected every frame. */
      #harness-overlay { position: absolute; inset: 0; z-index: 3; width: 100%; height: 100%; overflow: visible; pointer-events: none; }
      #harness-overlay[hidden] { display: none; }
      #harness-overlay .harness-handle { pointer-events: all; cursor: pointer; }
      #harness-overlay .handle-body { fill: #fff; stroke: #0f172a; stroke-width: 1.5; }
      #harness-overlay .handle-dot { fill: #0f172a; pointer-events: none; }
      #harness-overlay .harness-handle.auto .handle-body { fill: rgb(255 255 255 / 0.8); stroke-dasharray: 3 2; }
      #harness-overlay .handle-halo { fill: none; stroke: #38bdf8; stroke-width: 3; opacity: 0.9; }
      #harness-overlay .harness-flag { pointer-events: none; }
      #harness-overlay .flag-ring { fill: rgb(220 38 38 / 0.12); stroke: #dc2626; stroke-width: 2; stroke-dasharray: 4 3; }
      #harness-overlay .flag-pill { fill: #dc2626; }
      #harness-overlay .flag-label { fill: #fff; font: 600 10px system-ui, -apple-system, "Segoe UI", sans-serif; }
      #system-help { position: absolute; right: 12px; bottom: 12px; z-index: 4; margin: 0; padding: 10px 12px; max-width: 340px;
        display: grid; grid-template-columns: auto 1fr; gap: 3px 12px;
        background: rgb(15 20 28 / 0.9); color: #e2e8f0; border-radius: 8px;
        font: 12px/1.45 system-ui, -apple-system, "Segoe UI", sans-serif; }
      #system-help[hidden] { display: none; }
      #system-help h2 { grid-column: 1 / -1; margin: 0 0 4px; font-size: 12px; font-weight: 600; }
      #system-help kbd { font: 600 11px "SFMono-Regular", Consolas, monospace; color: #fff; }
      #system-help dd { margin: 0; color: #cbd5e1; }
      /* The host renders the PCB controls itself (see getViewState). */
      :host([hide-panel]) #app,
      :host([hide-panel]) #app.panel-collapsed { grid-template-columns: minmax(0, 1fr); }
      :host([hide-panel]) .panel { display: none !important; }
    </style>
    <main id="app">
      <section class="viewport-shell">
        <canvas id="viewport"></canvas>
        <div id="stackup-workspace-view" hidden></div>
        <div id="panel-labels"></div>
        <div id="selection-card" hidden></div>
        <div id="nav-gizmo">
          <canvas id="axis-gizmo" width="192" height="192" title="Click an axis to align \xB7 drag to orbit"></canvas>
        </div>
        <dl id="scene-stats" hidden></dl>
        <div id="system-labels" hidden></div>
        <svg id="move-gizmo" hidden aria-hidden="true"></svg>
        <svg id="harness-overlay" hidden aria-hidden="true"></svg>
        <dl id="system-help" hidden aria-label="Keyboard shortcuts">
          <h2>Keyboard</h2>
          <dt><kbd>Home</kbd> <kbd>A</kbd></dt><dd>Frame every board</dd>
          <dt><kbd>Double-click</kbd></dt><dd>Select and frame</dd>
          <dt><kbd>X</kbd> <kbd>Y</kbd> <kbd>Z</kbd></dt><dd>Look along an axis (Shift: from the other side)</dd>
          <dt><kbd>5</kbd></dt><dd>Toggle Perspective / Orthographic projection</dd>
          <dt><kbd>F</kbd> <kbd>R</kbd></dt><dd>Flip the view, turn it a quarter</dd>
          <dt><kbd>I</kbd></dt><dd>Isolate the lit nets' copper, or back</dd>
          <dt><kbd>M</kbd></dt><dd>Move mode on or off (editors)</dd>
          <dt><kbd>L</kbd></dt><dd>Gizmo axes: world or the board's own</dd>
          <dt><kbd>Shift</kbd></dt><dd>While dragging: the fine steps</dd>
          <dt><kbd>Enter</kbd></dt><dd>Save the shown position</dd>
          <dt><kbd>Esc</kbd></dt><dd>Undo the drag, leave move mode, or clear the selection</dd>
          <dt><kbd>\`</kbd></dt><dd>Scene stats</dd>
          <dt><kbd>?</kbd></dt><dd>This list</dd>
        </dl>
        <div id="fallback" hidden></div>
      </section>
      <aside class="panel">
        <nav class="panel-rail" aria-label="Viewer tools">
          <button class="rail-tab active" data-tab="layers" title="Layers">Layers</button>
          <button class="rail-tab" data-tab="search" title="Search and selection">Find</button>
          <button class="rail-tab" data-tab="view" title="View controls">View</button>
        </nav>
        <div class="panel-drawer">
          <header class="panel-mode-header">
            <div id="mode-switch"></div>
          </header>
          <section class="tab-panel active" data-panel="layers">
            <div class="section-heading"><h2 id="primary-heading">Layers</h2><span id="primary-description">Visibility and compare</span></div>
            <div id="layers"></div>
          </section>
          <section class="tab-panel" data-panel="search">
            <div class="section-heading"><h2>Find</h2><span>Nets, components and pins</span></div>
            <div id="search-controls"></div>
          </section>
          <section class="tab-panel" data-panel="view">
            <div class="section-heading"><h2>View</h2><span>Camera and stackup</span></div>
            <div id="view-controls"></div>
          </section>
        </div>
      </aside>
    </main>
  `}async function JE(t,e=null,s="fetch",r=void 0){let a=performance.now(),n=await fetch(t,{cache:"default",signal:r});if(!n.ok)throw new Error(`Failed to load ${t}: ${n.status}`);let i=await n.json();return e&&(e[`${s}_fetch_parse_ms`]=performance.now()-a,e[`${s}_content_length`]=Number(n.headers.get("content-length")||0)),i}async function lm(t,e,s){let r=new URL(t,document.baseURI).toString(),a=new URL(r).searchParams.get("viewer")||"",n=va.open(),i=await n.peekJson(r).catch(()=>null),o=!!i;i||(i=await JE(r,e,"bundle",s),ji(i)&&n.store(r,new TextEncoder().encode(JSON.stringify(i)))),e&&(e.bundle_from_cache=o);let c=ji(i)&&n.enabled?n:null;if(i.schema!==El)throw new Error(`Unsupported visualizer bundle schema: ${i.schema||"missing"}`);let l={analytic:!0,cache_key:i.cache_key||"",readiness:i.readiness,assets:i.assets||{}};return{bundle:i,topology:{},semanticGeometry:Pl(l,r,i,a),assetCache:c}}var Bi=class extends HTMLElement{static get observedAttributes(){return["bundle-url","workspace","mode","move-allowed","active"]}constructor(){super(),this.attachShadow({mode:"open"}),this.reloadOwner=om(),this.reloadQueued=!1,this.reloadSource=null;let e=rc();this.modes=Object.freeze({board:new _n(e),system:new Rn(e)}),this.mounted=null,this.intersecting=!1,this.visibilityObserver=null}get activeMode(){return this.mounted??(this.systemMode?this.modes.system:this.modes.board)}detachModes(){this.modes.board.detach(),this.modes.system.detach(),this.mounted=null}connectedCallback(){this.#e(),this.queueReload()}disconnectedCallback(){this.visibilityObserver?.disconnect(),this.visibilityObserver=null,this.intersecting=!1,this.reloadOwner.cancel(),this.detachModes(),this.reloadSource=null}#e(){this.visibilityObserver||typeof IntersectionObserver!="function"||(this.visibilityObserver=new IntersectionObserver(e=>{let s=e[e.length-1];s&&(this.intersecting=s.isIntersecting,s.isIntersecting&&this.queueReload())}),this.visibilityObserver.observe(this))}get shown(){return nm({observed:!!this.visibilityObserver,intersecting:this.intersecting,active:this.getAttribute("active")==="true"})}attributeChangedCallback(e,s,r){if(!(!this.isConnected||s===r)){if(e==="workspace"){this.modes.board.setWorkspace(this.workspace);return}if(e==="move-allowed"){this.modes.system.setMoveAllowed(r==="true");return}if(e==="active"){r==="true"&&this.queueReload();return}this.queueReload()}}get workspace(){return this.getAttribute("workspace")==="stackup"?"stackup":"pcb"}get systemMode(){return this.getAttribute("mode")==="system"}queueReload(){let e=this.systemMode?"system":this.getAttribute("bundle-url");if(!e)return;let s=im({shown:this.shown,mounted:this.mounted,isCurrent:()=>this.mounted?.attachedPort?.isCurrent?.()??!0});e===this.reloadSource&&!s||(this.reloadSource=e,!this.reloadQueued&&(this.reloadQueued=!0,queueMicrotask(()=>{this.reloadQueued=!1,this.isConnected&&this.reload()})))}async reload(){let e=this.getAttribute("bundle-url"),s=this.reloadOwner.begin();if(this.detachModes(),this.systemMode){await this.reloadSystem(s);return}if(!e){this.shadowRoot.innerHTML="<style>:host{display:block;height:100%;font:14px system-ui;color:#94a3b8}</style><div>Semantic bundle URL is missing.</div>";return}await cm(this,s,{owner:this.reloadOwner,bundleUrl:e,loadBundle:lm})}async reloadSystem(e){let{signal:s}=e,r=()=>this.reloadOwner.owns(e)&&this.isConnected;try{this.renderShell();let a=await Db({root:this.shadowRoot,loadBundle:(i,o)=>lm(i,null,o),isActive:()=>this.getAttribute("active")==="true",onSelectionChange:i=>{s.aborted||this.emit("selectionchange",{selection:i})},onContextMenu:i=>{s.aborted||this.emit("contextmenu",i)},onViewStateChange:i=>{s.aborted||this.emitViewState(i)},onModelError:i=>{s.aborted||this.emitError(i)},onEmphasis:i=>{s.aborted||this.emit("emphasis",{results:i})},onMove:i=>{s.aborted||this.emit("move",i)},onHarness:i=>{if(s.aborted||!i)return;let{type:o,...c}=i;o==="select"?this.emit("harness-select",c):o==="drag"&&this.emit("harness-drag",c)}});if(!r()){a?.dispose?.();return}this.mounted=this.modes.system,this.mounted.attach(a,{moveAllowed:this.getAttribute("move-allowed")==="true"});let n=this.getViewState();n&&this.emitViewState(n),this.emitReady({schema:"prism.semantic_viewer_performance.a0",milestone:"system-mounted"})}catch(a){if(!r())return;this.renderError(a),this.emitError(a)}}emit(e,s){this.dispatchEvent(new CustomEvent(`prism-semantic-viewer:${e}`,{bubbles:!0,composed:!0,detail:s}))}renderLoading(){this.shadowRoot.innerHTML='<style>:host{display:block;height:100%;background:#020817;color:#e5e7eb;font:14px system-ui}</style><div style="display:grid;place-items:center;height:100%">Loading semantic visualizer...</div>'}renderShell(){this.shadowRoot.innerHTML=YE()}renderError(e){console.error(e),this.shadowRoot.innerHTML=`
      <style>
        :host{display:block;height:100%;background:#020817;color:#e5e7eb;font:14px system-ui}
        .error{height:100%;display:grid;place-items:center;padding:24px}
        pre{max-width:100%;white-space:pre-wrap;color:#fecaca;background:#111827;border:1px solid #374151;padding:16px}
      </style>
      <div class="error"><pre>${H(e?.stack||e?.message||String(e))}</pre></div>
    `}mountViewer({topology:e,semanticGeometry:s,readiness:r,assetCache:a=null,signal:n}){return Ob({root:this.shadowRoot,topology:e,semanticGeometry:s,readiness:r,workspaceScope:"3d",assetCache:a,isActive:()=>this.getAttribute("active")==="true",onSelectionChange:i=>{n.aborted||this.dispatchEvent(new CustomEvent("prism-semantic-viewer:selectionchange",{bubbles:!0,composed:!0,detail:{selection:i}}))},onContextMenu:i=>{n.aborted||this.dispatchEvent(new CustomEvent("prism-semantic-viewer:contextmenu",{bubbles:!0,composed:!0,detail:i}))},onViewStateChange:i=>{n.aborted||this.emitViewState(i)},onPerformanceEvent:i=>{n.aborted||(console.info("[prism-3d-perf]",i),this.dispatchEvent(new CustomEvent("prism-semantic-viewer:performance",{bubbles:!0,composed:!0,detail:i})))}})}publishController(e){this.mounted=this.modes.board,this.mounted.attach(e,{workspace:this.workspace});let s=this.getViewState();s&&this.emitViewState(s)}emitViewState(e){this.dispatchEvent(new CustomEvent("prism-semantic-viewer:viewstatechange",{bubbles:!0,composed:!0,detail:e}))}emitReady(e){console.info("[prism-3d-perf]",e),this.dispatchEvent(new CustomEvent("prism-semantic-viewer:ready",{bubbles:!0,composed:!0,detail:e}))}emitError(e){this.dispatchEvent(new CustomEvent("prism-semantic-viewer:error",{bubbles:!0,detail:{error:e}}))}};dh(Bi.prototype);function dm(){customElements.get("prism-semantic-viewer")||customElements.define("prism-semantic-viewer",Bi)}window.__PRISM_SEMANTIC_VIEWER_MANUAL_BOOT__=!0;dm();
