function xr(t,e=()=>""){let s=new Map;for(let r of t){let a=`${e(r)}:${JSON.stringify(r.material)}`;s.has(a)||s.set(a,[]),s.get(a).push(r)}return[...s.values()].map(r=>{let n=r.reduce((b,u)=>b+u.position.length/3,0),a=r.reduce((b,u)=>b+u.indices.length,0),i=new Float32Array(n*3),o=new Float32Array(n*3),c=new Uint32Array(n),l=new Uint32Array(n),d=new Uint32Array(a),f=0,h=0,g=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let b of r){let u=b.position.length/3;i.set(b.position,f*3),o.set(b.normal,f*3),c.set(b.netId,f),l.set(b.objectFeatureId,f);for(let m=0;m<b.indices.length;m+=1)d[h+m]=Number(b.indices[m])+f;b.bounds&&(g[0]=Math.min(g[0],b.bounds[0]),g[1]=Math.min(g[1],b.bounds[1]),g[2]=Math.min(g[2],b.bounds[2]),g[3]=Math.max(g[3],b.bounds[3]),g[4]=Math.max(g[4],b.bounds[4]),g[5]=Math.max(g[5],b.bounds[5])),f+=u,h+=b.indices.length}return{position:i,normal:o,netId:c,objectFeatureId:l,indices:d,material:r[0].material,groupKey:e(r[0]),bounds:Number.isFinite(g[0])?g:null}})}function Ds(t){return!t||t.length!==6?null:[t[0]/1e3,-t[4]/1e3,t[2]/1e3,t[3]/1e3,-t[1]/1e3,t[5]/1e3]}function wr(t){let e=t?.min||[0,0,0],s=t?.max||[.08,.0016,.05];return[e[0],-s[2],e[1],s[0],-e[2],s[1]]}function ks(t){let e=t.filter(s=>Array.isArray(s)&&s.length===6);return e.length?e.reduce((s,r)=>[Math.min(s[0],r[0]),Math.min(s[1],r[1]),Math.min(s[2],r[2]),Math.max(s[3],r[3]),Math.max(s[4],r[4]),Math.max(s[5],r[5])],[...e[0]]):null}function $l(t){let e=t.replace("#","");return[0,2,4].map(s=>parseInt(e.slice(s,s+2),16)/255)}var m0="#c83434",y0="#4d7fc4",Bn=["#7fc87f","#ce7d2c","#4fcbcb","#db628b","#a7a5c6","#28ccd9","#e8b2a7","#f2eda1","#8dcb81","#ed7c33","#5bc3eb","#f76f8e","#a7a5c6","#28ccd9","#e8b2a7","#f2eda1","#ed7c33","#5bc3eb","#f76f8e","#a7a5c6","#28ccd9","#e8b2a7","#f2eda1","#ed7c33","#5bc3eb","#f76f8e","#a7a5c6","#28ccd9","#e8b2a7","#f2eda1"];function no(t,e=0){if(t==="F.Cu")return m0;if(t==="B.Cu")return y0;let s=/^In(\d+)\.Cu$/.exec(String(t||""))?.[1],r=s?Number(s)-1:e;return Bn[(r%Bn.length+Bn.length)%Bn.length]}function Yl(t,e){if(typeof t?.color=="string"&&/^#[0-9a-fA-F]{6}$/.test(t.color))return[...$l(t.color),1];let s=String(t?.name||""),r=Math.max(0,e.findIndex(n=>n.name===s)-1);return[...$l(no(s,r)),1]}var vr=Object.freeze({gold:[.83,.69,.37,1],silver:[.74,.75,.77,1],copper:[.76,.47,.28,1]});function Jl(t){let e=String(t||"").toLowerCase();return/hasl|hal\b|tin|silver|lead/.test(e)?vr.silver:/osp|bare|none/.test(e)?vr.copper:vr.gold}function Ql(t,e){let s=String(t?.name||"");return!!s&&(s===e[0]?.name||s===e[e.length-1]?.name)}var ed="prism.viewer_3d.analytic.a0",io={"F.SilkS":"#f2f2f2","B.SilkS":"#dddddd","F.Mask":"#316d4f","B.Mask":"#275840","F.Paste":"#c5cbd3","B.Paste":"#aeb7c2"},v0="#2f6b4f",x0={green:"#316d4f",red:"#a5272a",blue:"#1f4f8a",yellow:"#c9a227",white:"#e6e6e6",black:"#1a1a1a",purple:"#5b2d7a"},w0={conductor:"copper",dielectric:"dielectric",solder_mask:"soldermask",silkscreen:"silkscreen",paste:"paste"},M0={copper:"copper",dielectric:"FR4",soldermask:"soldermask",silkscreen:"ink",paste:"paste"};function k0(t,e){let s=String(t?.maskColors?.[e]||"").trim();return/^#[0-9a-f]{6}$/i.test(s)?s:x0[s.toLowerCase()]||(e==="back"?io["B.Mask"]:io["F.Mask"])}function S0(t,e=null){let s=[...t?.stack?.slices||[]].sort((c,l)=>c.order-l.order),r=c=>Number(c.thickness_nm||0)/1e6,a=s.reduce((c,l)=>c+r(l),0)/2,i=0,o=[];for(let c of s){let l=w0[c.role],d=r(c),f=a-d/2;if(a-=d,!l)continue;let h=String(c.kicad_layer||c.key),g=io[h];l==="copper"&&(g=no(h,h==="F.Cu"||h==="B.Cu"?0:i++)),l==="soldermask"&&(g=k0(e,c.side==="back"?"back":"front")),l==="dielectric"&&(g=c.color||v0),o.push({id:o.length+1,uid:`layer_${c.key}`,name:h,role:l,z_mm:+f.toFixed(6)||0,thickness_mm:+d.toFixed(6),material:c.material_name||M0[l],color:g||"#8a8a8a",visibility_group:l==="dielectric"?"board":l,stack_index:c.order,side:c.side||null,sliceKey:c.key})}return o}function E0(t){let e=t?.chunks||[],s=e.filter(n=>String(n.slice_key||"").startsWith("dielectric")),r=null;for(let n of s.length?s:e){let a=n.bounds;if(!a)continue;let i=[a.min_x_nm,a.min_y_nm,a.max_x_nm,a.max_y_nm].map(o=>Number(o)/1e6);r=r?[Math.min(r[0],i[0]),Math.min(r[1],i[1]),Math.max(r[2],i[2]),Math.max(r[3],i[3])]:i}return r}var T0=1,td=1073741824;function A0(t,e){let s=t?.body_bounds,r=t?.affine;if(!s||!r)return null;let[n,a,i,o]=[1/0,1/0,-1/0,-1/0];for(let[h,g]of[[s.min_x_nm,s.min_y_nm],[s.max_x_nm,s.min_y_nm],[s.min_x_nm,s.max_y_nm],[s.max_x_nm,s.max_y_nm]]){let b=(r.m11*h+r.m12*g+Number(r.tx_nm))/1e6,u=(r.m21*h+r.m22*g+Number(r.ty_nm))/1e6;[n,a,i,o]=[Math.min(n,b),Math.min(a,u),Math.max(i,b),Math.max(o,u)]}let c=t.body_height_nm?Number(t.body_height_nm)/1e6:1,l=e/2,[d,f]=t.side==="back"?[-l-c,-l]:[l,l+c];return[n,a,d,i,o,f]}function sd(t,e=null){let s=S0(t,e),r=[{id:0,uid:"",name:"",netClass:""}];for(let c of t?.nets||[])c?.name&&r.push({id:r.length,uid:String(c.key||c.name),name:String(c.name),netClass:String(c.net_class||""),aliases:[]});let n=Number(t?.stack?.board_thickness_nm||0)/1e6,a=(t?.components||[]).map((c,l)=>({id:l+1,featureId:T0+l,uid:String(c.source_uid||""),designator:String(c.refdes||""),footprint:String(c.footprint||""),side:c.side||null,nodeIndex:null,meshNames:[],boundsMm:A0(c,n)})),i=E0(t);return{schema:"prism.analytic_scene.a0",bbox:i?{min:[i[0]/1e3,-n/2e3,i[1]/1e3],max:[i[2]/1e3,n/2e3,i[3]/1e3]}:null,componentsZOffsetMm:-n/2,layers:s,copperLayerIds:s.filter(c=>c.role==="copper").map(c=>c.id),nets:r,objectFeatures:[],components:a,tiles:[],barrels:[]}}var ao={green:[.06,.16,.11,.83],red:[.52,.05,.05,.83],blue:[.05,.12,.42,.83],black:[.05,.05,.05,.85],white:[.9,.9,.9,.83],purple:[.3,.1,.4,.83],yellow:[.7,.62,.1,.83]},I0=[.62,.63,.65,1],_0=[.9,.9,.88,1],R0=t=>{let e=t/255;return e<=.04045?e/12.92:((e+.055)/1.055)**2.4};function Zl(t){let e=String(t||"").trim().toLowerCase(),s=/^#([0-9a-f]{6})([0-9a-f]{2})?$/.exec(e);if(s){let r=[0,2,4].map(a=>parseInt(s[1].slice(a,a+2),16)),n=s[2]?parseInt(s[2],16)/255:ao.green[3];return[...r.map(a=>+R0(a).toFixed(4)),+n.toFixed(4)]}return[...ao[e]||ao.green]}function rd(t){let e=t?.maskColors?.front||"";return{soldermask:{front:Zl(e),back:Zl(t?.maskColors?.back||e)},paste:[...I0],silkscreen:[..._0]}}var nd=`:host,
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
`;var N0={"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"};function V(t){return String(t??"").replace(/[&<>"']/g,e=>N0[e])}var C0=/\/api\/projects\/([^/]+)\/webgpu-3d\/assets\/([^/]+)\/([^/]+)\/(.+)$/,O0="prism-bundle-cache-a0";var Mr="manifest.json",P0="prism.bundle_cache_manifest.a0",F0="prism-asset-cache",L0=600*1e3,cd=720*60*60*1e3,ld=2*1024*1024*1024;function oo(t){let e;try{e=new URL(t,"http://cache.invalid/")}catch{return null}let s=C0.exec(e.pathname);if(!s)return null;let[,r,n,a,i]=s.map(decodeURIComponent);if(i.split("/").some(c=>!c||c==="."||c===".."))return null;let o=e.searchParams.get("viewer")||"";return`${r}/${n}/${a}/${i}${o?`?viewer=${o}`:""}`}function Nn(t){return`a_${encodeURIComponent(t)}`}function ad(t){if(!t.startsWith("a_"))return null;try{return decodeURIComponent(t.slice(2))}catch{return null}}function j0(t,e,{maxAgeMs:s=cd,maxBytes:r=ld}={}){let n=new Set,a=[];for(let[o,c]of Object.entries(t))e-Number(c.lastUsed||0)<=s?a.push([o,c]):n.add(o);a.sort((o,c)=>Number(c[1].lastUsed)-Number(o[1].lastUsed));let i=0;for(let[o,c]of a)i+=Number(c.bytes||0),i>r&&n.add(o);return[...n]}function id(t,e,s){let r=Number(t?.[e]||0);return r>0&&Number(s?.lastUsed||0)<=r}function od(t={},e={},s={}){let r={};for(let[n,a]of Object.entries(e))id(s,n,a)||(r[n]=a);for(let[n,a]of Object.entries(t))id(s,n,a)||Number(a?.lastUsed||0)>=Number(r[n]?.lastUsed||0)&&(r[n]=a);return r}function D0(t,e,s,r=L0){return t.filter(n=>!e.has(n.name)&&!(s-Number(n.lastModified||0)<=r)).map(n=>n.name)}var Cn=class t{static open(e={}){return t.shared||(t.shared=new t(e)),t.shared}constructor({maxAgeMs:e=cd,maxBytes:s=ld}={}){this.maxAgeMs=e,this.maxBytes=s,this.stats={hits:0,misses:0,bypassed:0,cachedBytes:0,networkBytes:0,writeErrors:0},this.removed={},this.ready=this.init(),this.flushTimer=null}async init(){try{let e=globalThis.navigator?.storage;if(!e?.getDirectory)return null;let r=await(await e.getDirectory()).getDirectoryHandle(O0,{create:!0});if(typeof(await r.getFileHandle(Mr,{create:!0})).createWritable!="function")return null;this.directory=r,this.entries=await this.#r();let a=()=>void this.prune().catch(()=>{});return typeof globalThis.requestIdleCallback=="function"?globalThis.requestIdleCallback(a,{timeout:5e3}):setTimeout(a,4e3),globalThis.addEventListener?.("pagehide",()=>void this.flush()),r}catch{return null}}get enabled(){return!!this.directory}async fetchBytes(e,{store:s=!0,signal:r}={}){let n=oo(e);if(await this.ready,n&&this.directory){let c=await this.read(n);if(c)return this.stats.hits+=1,this.stats.cachedBytes+=c.byteLength,c;this.stats.misses+=1}else this.stats.bypassed+=1;let a=await fetch(e,{cache:"no-store",signal:r});if(!a.ok)throw new Error(`Failed to load ${e}: ${a.status}`);let i=await a.arrayBuffer(),o=Number(a.headers.get("content-length")||0);return this.stats.networkBytes+=i.byteLength,s&&n&&this.directory&&(!o||o===i.byteLength)&&this.write(n,i),i}async fetchJson(e,s={}){let r=await this.fetchBytes(e,s);return JSON.parse(new TextDecoder().decode(r))}async peekJson(e){let s=oo(e);if(await this.ready,!s||!this.directory)return null;let r=await this.read(s);return r?(this.stats.hits+=1,this.stats.cachedBytes+=r.byteLength,JSON.parse(new TextDecoder().decode(r))):null}async store(e,s){let r=oo(e);await this.ready,r&&this.directory&&await this.write(r,s)}async read(e){let s=this.entries[e];if(!s)return null;try{let r=await(await this.directory.getFileHandle(Nn(e))).getFile();return r.size!==s.bytes?null:(s.lastUsed=Date.now(),this.scheduleFlush(),await r.arrayBuffer())}catch{return delete this.entries[e],null}}async write(e,s){let r=s instanceof ArrayBuffer?s.slice(0):s.buffer.slice(s.byteOffset,s.byteOffset+s.byteLength);try{let a=await(await this.directory.getFileHandle(Nn(e),{create:!0})).createWritable();await a.write(r),await a.close(),this.entries[e]={bytes:r.byteLength,lastUsed:Date.now()},this.scheduleFlush()}catch{this.stats.writeErrors+=1}}adopt(e,s){this.directory&&(this.entries[e]={bytes:s,lastUsed:Date.now()},this.scheduleFlush())}async prune(e=Date.now()){if(!this.directory)return[];let s=[];try{await this.#e(async()=>{this.entries=od(this.entries,await this.#r(),this.removed),s=j0(this.entries,e,{maxAgeMs:this.maxAgeMs,maxBytes:this.maxBytes});for(let i of s)delete this.entries[i],this.removed[i]=e,await this.directory.removeEntry(Nn(i)).catch(()=>{});let r=new Set(Object.keys(this.entries).map(Nn)),n=[];for await(let i of this.directory.keys()){if(i===Mr||r.has(i))continue;let o=await this.directory.getFileHandle(i).then(c=>c.getFile()).catch(()=>null);n.push({name:i,lastModified:o?.lastModified||0})}let a=D0(n,r,e);for(let i of a){let o=ad(i);o&&(this.removed[o]=e),await this.directory.removeEntry(i).catch(()=>{})}(s.length||a.length)&&await this.#n(this.entries)})}catch{this.stats.writeErrors+=1}return s}async clear(){if(await this.ready,!this.directory)return;let e=Date.now(),s=Object.keys(this.entries||{});this.entries={};try{await this.#e(async()=>{for(let r of[...s,...Object.keys(await this.#r())])this.removed[r]=e;for await(let r of this.directory.keys()){if(r===Mr)continue;let n=ad(r);n&&(this.removed[n]=e),await this.directory.removeEntry(r).catch(()=>{})}await this.#n({})})}catch{this.stats.writeErrors+=1}}summary(){let e=Object.values(this.entries||{});return{enabled:this.enabled,files:e.length,bytes:e.reduce((s,r)=>s+Number(r.bytes||0),0),...this.stats}}scheduleFlush(){this.flushTimer||(this.flushTimer=setTimeout(()=>{this.flushTimer=null,this.flush()},1e3))}#e(e){let s=globalThis.navigator?.locks;return typeof s?.request!="function"?e():s.request(F0,e)}async#r(){try{let s=await(await(await this.directory.getFileHandle(Mr,{create:!0})).getFile()).text();return s?JSON.parse(s).entries||{}:{}}catch{return{}}}async#n(e){let r=await(await this.directory.getFileHandle(Mr,{create:!0})).createWritable();await r.write(JSON.stringify({schema:P0,entries:e})),await r.close()}async flush(){if(this.directory)try{await this.#e(async()=>{this.entries=od(this.entries,await this.#r(),this.removed),await this.#n(this.entries)})}catch{this.stats.writeErrors+=1}}};function U0(t,e){if(!e)return t;let s=new URL(t);return s.searchParams.set("viewer",e),s.toString()}function dd(t,e,s,r){let n=new URL(s.asset_base||"./",e),a=structuredClone(t||{}),i=o=>!o||typeof o!="string"?o:U0(new URL(o,n).toString(),r);for(let o of["assets","semantic_gltf","schematic_world","schematic_vector","schematic_scene","bom"]){let c=a[o];if(!(!c||typeof c!="object"))for(let[l,d]of Object.entries(c))c[l]=i(d)}return a}function co(t){return(t?.readiness?.stage||"semantic-ready")==="semantic-ready"&&(t?.readiness?.progress??100)>=100}var pe=(t,e,s)=>Math.max(e,Math.min(s,t)),Pn=(t,e,s)=>t+(e-t)*s;function ie(t,e){return[t[0]+e[0],t[1]+e[1],t[2]+e[2]]}function Be(t,e){return[t[0]-e[0],t[1]-e[1],t[2]-e[2]]}function Z(t,e){return[t[0]*e,t[1]*e,t[2]*e]}function Ss(t){return Math.hypot(t[0],t[1],t[2])}function rt(t){let e=Ss(t)||1;return Z(t,1/e)}function Ve(t,e){return[t[1]*e[2]-t[2]*e[1],t[2]*e[0]-t[0]*e[2],t[0]*e[1]-t[1]*e[0]]}function te(t,e){return t[0]*e[0]+t[1]*e[1]+t[2]*e[2]}function ud(t,e){let s=e/2,r=Math.sin(s),n=rt(t);return[n[0]*r,n[1]*r,n[2]*r,Math.cos(s)]}function On(t,e){return[t[3]*e[0]+t[0]*e[3]+t[1]*e[2]-t[2]*e[1],t[3]*e[1]-t[0]*e[2]+t[1]*e[3]+t[2]*e[0],t[3]*e[2]+t[0]*e[1]-t[1]*e[0]+t[2]*e[3],t[3]*e[3]-t[0]*e[0]-t[1]*e[1]-t[2]*e[2]]}function lo(t,e){let s=[e[0],e[1],e[2],0],r=[-t[0],-t[1],-t[2],t[3]];return On(On(t,s),r).slice(0,3)}function yt(t,e){let s=new Float32Array(16);for(let r=0;r<4;r+=1)for(let n=0;n<4;n+=1)s[r*4+n]=t[n]*e[r*4]+t[4+n]*e[r*4+1]+t[8+n]*e[r*4+2]+t[12+n]*e[r*4+3];return s}function ct(t,e){let s=new Array(16);for(let r=0;r<4;r+=1)for(let n=0;n<4;n+=1)s[r*4+n]=t[n]*e[r*4]+t[4+n]*e[r*4+1]+t[8+n]*e[r*4+2]+t[12+n]*e[r*4+3];return s}function Us(t,e,s){let r=rt(Be(t,e)),n=rt(Ve(s,r)),a=Ve(r,n);return new Float32Array([n[0],a[0],r[0],0,n[1],a[1],r[1],0,n[2],a[2],r[2],0,-te(n,t),-te(a,t),-te(r,t),1])}function fd(t,e,s,r){let n=1/Math.tan(t/2);return new Float32Array([n/e,0,0,0,0,n,0,0,0,0,s/(r-s),-1,0,0,s*r/(r-s),0])}function zs(t,e,s,r){return new Float32Array([2/t,0,0,0,0,2/e,0,0,0,0,1/(r-s),0,0,0,1,1])}function uo(t){return[(t[0]+t[3])/2,(t[1]+t[4])/2,(t[2]+t[5])/2]}function Vt(t){return Math.max(.001,Math.hypot(t[3]-t[0],t[4]-t[1],t[5]-t[2])/2)}var Sr=.65,z0=.2,G0=2;function Fn(t){let e=Number(t);return!Number.isFinite(e)||e<=0?Sr:pe(e,z0,G0)}var kr=class{constructor(e){let s=uo(e),r=Vt(e);this.focus=[...s],this.targetFocus=[...s],this.azimuth=-.62,this.targetAzimuth=this.azimuth,this.polar=.72,this.targetPolar=this.polar,this.distance=r*2.8,this.targetDistance=this.distance,this.fov=Math.PI/4,this.orthoScale=2*this.distance*Math.tan(this.fov/2),this.targetOrthoScale=this.orthoScale,this.sceneRadius=r,this.orthographic=!1,this.navigationSensitivity=Sr,this._orbitPivot=null}setNavigationSensitivity(e){return this.navigationSensitivity=Fn(e),this.navigationSensitivity}update(e){let s=1-Math.exp(-e*14);this.focus=this.focus.map((r,n)=>Pn(r,this.targetFocus[n],s)),this.azimuth=bd(this.azimuth,this.targetAzimuth,s),this.polar=bd(this.polar,this.targetPolar,s),this.distance=Pn(this.distance,this.targetDistance,s),this.orthoScale=Pn(this.orthoScale,this.targetOrthoScale,s),this.settled()&&this.snap()}settled(){let e=Math.max(this.distance,1e-9),s=(r,n,a)=>Math.abs(r-n)<=a;return this.focus.every((r,n)=>s(r,this.targetFocus[n],1e-5*e))&&Math.abs(Math.atan2(Math.sin(this.targetAzimuth-this.azimuth),Math.cos(this.targetAzimuth-this.azimuth)))<=1e-5&&Math.abs(Math.atan2(Math.sin(this.targetPolar-this.polar),Math.cos(this.targetPolar-this.polar)))<=1e-5&&s(this.distance,this.targetDistance,1e-5*e)&&s(this.orthoScale,this.targetOrthoScale,1e-5*Math.max(this.orthoScale,1e-9))}inActiveMotion(){let e=Math.max(this.distance,1e-9),s=(r,n,a)=>Math.abs(r-n)>a;return this.focus.some((r,n)=>s(r,this.targetFocus[n],.0025*e))||Math.abs(Math.atan2(Math.sin(this.targetAzimuth-this.azimuth),Math.cos(this.targetAzimuth-this.azimuth)))>.0025||Math.abs(Math.atan2(Math.sin(this.targetPolar-this.polar),Math.cos(this.targetPolar-this.polar)))>.0025||s(this.distance,this.targetDistance,.0025*e)||s(this.orthoScale,this.targetOrthoScale,.0025*Math.max(this.orthoScale,1e-9))}snap(){this.focus=[...this.targetFocus],this.azimuth=this.targetAzimuth,this.polar=this.targetPolar,this.distance=this.targetDistance,this.orthoScale=this.targetOrthoScale}basis(){return hd(this.azimuth,this.polar)}targetBasis(){return hd(this.targetAzimuth,this.targetPolar)}matrix(e,s,r=!1,n=1){let a=Math.max(.01,e/Math.max(1,s)),i=!!(r||this.orthographic),{up:o,back:c}=this.basis(),l=i?Math.max(this.distance,this.sceneRadius*4):this.distance,d=ie(this.focus,Z(c,l)),f=Us(d,this.focus,o),h=Math.max(this.sceneRadius*5e-5,Math.min(this.distance*.005,Math.max(this.distance*.001,this.distance-this.sceneRadius*3.5))),g=i?zs(this.orthoScale*n*a,this.orthoScale*n,-this.sceneRadius*40,this.sceneRadius*40):fd(this.fov,a,h,this.distance+this.sceneRadius*4.5);return yt(g,f)}setOrthographic(e){let s=!!e;if(this.orthographic===s)return;let r=Math.tan(this.fov/2);s?(this.targetOrthoScale=pe(2*this.targetDistance*r,this.sceneRadius*.004,this.sceneRadius*24),this.orthoScale=this.targetOrthoScale):(this.targetDistance=pe(this.targetOrthoScale/(2*r),this.sceneRadius*.004,this.sceneRadius*48),this.distance=this.targetDistance),this.orthographic=s,this._orbitPivot=null}screenRay(e,s,r,n,a=!1){let i=Math.max(.01,r/Math.max(1,n)),o=!!(a||this.orthographic),{right:c,up:l,back:d}=this.targetBasis();if(o){let b=this.targetOrthoScale*.5,u=Math.max(this.targetDistance,this.sceneRadius*4);return{origin:ie(ie(this.targetFocus,ie(Z(c,e*b*i),Z(l,s*b))),Z(d,u)),direction:Z(d,-1)}}let f=Math.tan(this.fov/2),h=ie(this.targetFocus,Z(d,this.targetDistance)),g=rt(ie(ie(Z(c,e*f*i),Z(l,s*f)),Z(d,-1)));return{origin:h,direction:g}}planePoint(e,s,r,n,a=!1,i=null,o=null){let c=!!(a||this.orthographic),l=i??this.targetFocus[2],{origin:d,direction:f}=this.screenRay(e,s,r,n,c);if(Math.abs(f[2])>.08){let m=(l-d[2])/f[2],p=Math.max(this.targetDistance*4,this.sceneRadius*8);if(m>0&&m<p){let y=ie(d,Z(f,m));if(!o||y[0]>=o[0]&&y[0]<=o[3]&&y[1]>=o[1]&&y[1]<=o[4])return y}}if(o)return null;let h=Math.max(.01,r/Math.max(1,n)),{right:g,up:b}=this.targetBasis(),u=c?this.targetOrthoScale*.5:this.targetDistance*Math.tan(this.fov/2);return ie(this.targetFocus,ie(Z(g,e*u*h),Z(b,s*u)))}beginOrbitPivot(e,s,r,n,a=!1,i=null){if(this._orbitPivot=null,!i)return null;let o=this.sceneRadius*.35,c=[i[0]-o,i[1]-o,i[2]-o,i[3]+o,i[4]+o,i[5]+o],l=(i[2]+i[5])*.5,d=this.planePoint(e,s,r,n,a,l,c);if(!d)return null;let{right:f,up:h,back:g}=this.targetBasis(),b=Be(this.targetFocus,d);return this._orbitPivot={point:d,local:[te(b,f),te(b,h),te(b,g)]},d}surfacePoint(e,s,r,n,a=!1,i=[]){let{origin:o,direction:c}=this.screenRay(e,s,r,n,a),l=1/0;for(let d of i){let f=K0(o,c,d);f!==null&&f<l&&(l=f)}return l<1/0?ie(o,Z(c,l)):null}depthOf(e){if(!e)return null;let{back:s}=this.targetBasis(),r=-te(Be(e,ie(this.targetFocus,Z(s,this.targetDistance))),s);return r>0?r:null}beginOrbitPivotAt(e){let{right:s,up:r,back:n}=this.targetBasis(),a=Be(this.targetFocus,e);return this._orbitPivot={point:[...e],local:[te(a,s),te(a,r),te(a,n)]},this._orbitPivot.point}clearOrbitPivot(){this._orbitPivot=null}targetMatrix(e,s,r=!1,n=0){let a=(l,d)=>d+(d-l)*n,i=[this.focus,this.azimuth,this.polar,this.distance,this.orthoScale];this.focus=this.focus.map((l,d)=>a(l,this.targetFocus[d]));let o=(l,d)=>d+Math.atan2(Math.sin(d-l),Math.cos(d-l))*n;this.azimuth=o(this.azimuth,this.targetAzimuth),this.polar=o(this.polar,this.targetPolar),this.distance=Math.max(this.sceneRadius*.001,a(this.distance,this.targetDistance)),this.orthoScale=Math.max(this.sceneRadius*.001,a(this.orthoScale,this.targetOrthoScale));let c=this.matrix(e,s,r);return[this.focus,this.azimuth,this.polar,this.distance,this.orthoScale]=i,c}moving(){let e=(s,r)=>Math.abs(s-r)<=Math.max(1e-9,Math.abs(r)*1e-4);return!(this.focus.every((s,r)=>e(s,this.targetFocus[r]))&&e(this.azimuth,this.targetAzimuth)&&e(this.polar,this.targetPolar)&&e(this.distance,this.targetDistance)&&e(this.orthoScale,this.targetOrthoScale))}orbit(e,s){let r=Math.sin(this.targetPolar)<0?-1:1,n=.006*this.navigationSensitivity;if(this.targetAzimuth-=r*e*n,this.targetPolar=pd(this.targetPolar-s*n),this._orbitPivot){let{right:a,up:i,back:o}=this.targetBasis(),[c,l,d]=this._orbitPivot.local;this.targetFocus=ie(this._orbitPivot.point,ie(ie(Z(a,c),Z(i,l)),Z(o,d)))}}isBelow(){return Math.cos(this.targetPolar)<0}pan(e,s,r,n=!1,a=null,i=!1){this._orbitPivot=null;let o=!!(n||this.orthographic),{right:c,up:l}=this.targetBasis(),f=!o&&a>0?2*a*Math.tan(this.fov/2)/Math.max(1,r)*(i?this.navigationSensitivity:1):(o?this.targetOrthoScale/Math.max(1,r):2*this.targetDistance*Math.tan(this.fov/2)/Math.max(1,r))*this.navigationSensitivity,h=ie(Z(c,-e*f),Z(l,s*f));this.targetFocus=ie(this.targetFocus,h)}dolly(e,s=!1){this._orbitPivot=null;let r=!!(s||this.orthographic),n=Math.exp(e*.0028),a=Math.tan(this.fov/2);r?(this.targetOrthoScale=pe(this.targetOrthoScale*n,this.sceneRadius*.004,this.sceneRadius*24),this.targetDistance=pe(this.targetOrthoScale/(2*a),this.sceneRadius*.004,this.sceneRadius*48)):(this.targetDistance=pe(this.targetDistance*n,this.sceneRadius*.004,this.sceneRadius*48),this.targetOrthoScale=pe(2*this.targetDistance*a,this.sceneRadius*.004,this.sceneRadius*24))}dollyAt(e,s,r,n,a,i=!1,o=null,c=null){let l=!!(i||this.orthographic),d=l?this.targetOrthoScale:this.targetDistance,f=c??this.planePoint(s,r,n,a,l,o);this.dolly(e,l);let h=l?this.targetOrthoScale:this.targetDistance;if(!f||!(d>1e-12)||h===d)return;let g=h/d;this.targetFocus=ie(f,Z(Be(this.targetFocus,f),g))}frame(e){if(!e)return;this._orbitPivot=null;let s=Vt(e);this.targetFocus=uo(e),this.targetDistance=Math.max(s*2.8,this.sceneRadius*.02),this.targetOrthoScale=Math.max(2*this.targetDistance*Math.tan(this.fov/2),this.sceneRadius*.02)}setFocus(e){this._orbitPivot=null,this.targetFocus=[...e]}isAlignedWith(e,s=!1,r=.04){let{back:n}=this.targetBasis(),a=s?-1:1;return te(n,e==="x"?[a,0,0]:e==="y"?[0,a,0]:[0,0,a])>=1-r}setAxis(e,s=!1){this._orbitPivot=null,e==="z"?(this.targetAzimuth=0,this.targetPolar=s?Math.PI:0):e==="x"?(this.targetAzimuth=s?-Math.PI/2:Math.PI/2,this.targetPolar=Math.PI/2):(this.targetAzimuth=s?0:Math.PI,this.targetPolar=Math.PI/2)}rotateZ(e=1){this._orbitPivot=null,this.targetAzimuth+=e*Math.PI/2}flip(){this._orbitPivot=null,this.targetPolar=pd(Math.PI-this.targetPolar)}};function hd(t,e){let s=Math.sin(e),r=Math.cos(e),n=rt([s*Math.sin(t),-s*Math.cos(t),r]),a=rt([Math.cos(t),Math.sin(t),0]),i=rt(Ve(n,a));return{right:a,up:i,back:n}}function pd(t){return Math.atan2(Math.sin(t),Math.cos(t))}function bd(t,e,s){let r=Math.atan2(Math.sin(e-t),Math.cos(e-t));return t+r*s}function K0(t,e,s){let r=-1/0,n=1/0;for(let a=0;a<3;a+=1){let[i,o]=[s[a],s[a+3]];if(Math.abs(e[a])<1e-12){if(t[a]<i||t[a]>o)return null;continue}let c=(i-t[a])/e[a],l=(o-t[a])/e[a];r=Math.max(r,Math.min(c,l)),n=Math.min(n,Math.max(c,l))}return r<=n&&r>0?r:null}var Ln=class t{static async create(e,s,r={}){let n=await fetch(s,{cache:"default"});if(!n.ok)throw new Error(`Failed to load BoM ${s}: ${n.status}`);let a=await n.json();if(a.schema!=="prism.bom_a0")throw new Error(`Unsupported BoM schema: ${a.schema||"missing"}`);let i=new t(e,a,r);return i.render(),i}constructor(e,s,r){this.container=e,this.payload=s,this.callbacks=r,this.query="",this.selectedRowId="",this.selectedReference="",this.rowsById=new Map((s.rows||[]).map(n=>[n.id,n])),this.componentIndex=new Map(Object.entries(s.componentIndex||{}))}setSelectionByReference(e,s={}){let r=this.componentIndex.get(e);r&&(this.selectedReference=e,this.selectedRowId=r.rowId,this.renderContent(),s.scroll&&this.container.querySelector(`[data-row-id="${q0(r.rowId)}"]`)?.scrollIntoView({block:"center",behavior:"smooth"}))}clearSelection(){this.selectedReference="",this.selectedRowId="",this.renderContent()}render(){let e=this.filteredRows();this.container.innerHTML=`
      <section class="bom-workspace">
        <header class="bom-toolbar">
          <div>
            <p class="eyebrow">Prism BoM A0</p>
            <h2>Bill of Materials</h2>
            <span data-bom-count>${e.length} of ${(this.payload.rows||[]).length} grouped rows \xB7 ${(this.payload.components||[]).length} components</span>
          </div>
          <label class="bom-search">
            <span>Search</span>
            <input id="bom-search" type="search" value="${V(this.query)}" placeholder="Reference, value, footprint, manufacturer..." />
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
            <tr>${s.map(n=>`<th>${V(n)}</th>`).join("")}</tr>
          </thead>
          <tbody>
            ${e.map(n=>this.rowHtml(n,s)).join("")}
          </tbody>
        </table>
      </div>
      ${r?`<aside class="bom-detail">${this.detailHtml(r)}</aside>`:""}
    `}filteredRows(){let e=this.query.trim().toLowerCase(),s=this.payload.rows||[];return e?s.filter(r=>JSON.stringify(r).toLowerCase().includes(e)):s}rowHtml(e,s){return`
      <tr class="${e.id===this.selectedRowId?"selected":""}" data-row-id="${V(e.id)}">
        ${s.map(n=>{let a=e.fields?.[n]||"";return n==="Reference"?`<td class="bom-reference-cell">${(e.references||[]).map(i=>`
              <button class="bom-ref-chip ${i===this.selectedReference?"active":""}" data-reference="${V(i)}">${V(i)}</button>
            `).join("")}</td>`:!a&&H0(n)?'<td><span class="bom-missing">Missing</span></td>':`<td title="${V(a)}">${V(a)}</td>`}).join("")}
      </tr>
    `}detailHtml(e){let s=V0(e,this.payload.displayColumns||[],this.payload.extraColumns||[]);return`
      <div class="bom-detail-head">
        <p class="eyebrow">Line item</p>
        <h3>${V((e.references||[]).join(", "))}</h3>
        <span>${e.qty} component${e.qty===1?"":"s"}${e.dnp?" \xB7 DNP":""}</span>
      </div>
      <div class="bom-ref-list">
        ${(e.references||[]).map(r=>`
          <button class="bom-ref-chip detail ${r===this.selectedReference?"active":""}" data-reference="${V(r)}">${V(r)}</button>
        `).join("")}
      </div>
      <dl class="bom-field-list">
        ${s.map(([r,n])=>`
          <div>
            <dt>${V(r)}</dt>
            <dd>${V(n)}</dd>
          </div>
        `).join("")}
      </dl>
    `}bind(){let e=this.container.querySelector("#bom-search");e?.addEventListener("input",()=>{this.query=e.value,this.renderContent()}),this.bindContent(this.container)}bindContent(e){e.querySelectorAll("[data-row-id]").forEach(s=>{s.addEventListener("click",r=>{r.target.closest("[data-reference]")||(this.selectedRowId=s.dataset.rowId,this.selectedReference="",this.renderContent())})}),e.querySelectorAll("[data-reference]").forEach(s=>{s.addEventListener("click",r=>{r.stopPropagation();let n=s.dataset.reference;this.setSelectionByReference(n),this.callbacks.onSelectReference?.(n)})})}};function V0(t,e,s){let r=[],n=new Set(["Reference","Qty"].map(fo));for(let i of e){if(i==="Reference"||i==="Qty")continue;let o=t.fields?.[i]||"";o&&(r.push([i,o]),n.add(fo(i)))}let a=t.canonicalFields||{};for(let i of s){let o=a[i]||"";if(!o)continue;let c=fo(i);n.has(c)||(n.add(c),r.push([i,o]))}return r}function fo(t){return String(t||"").toLowerCase().replace(/[\s_\-()[\]/]+/g,"")}function H0(t){return["Manufacturer Part Number","Vendor Part Number","Datasheet","Footprint","Value"].includes(t)}function q0(t){return String(t).replace(/["\\]/g,"\\$&")}function gd(t,e=new Map){let s=new Map;for(let n of t||[]){let a=String(n?.designator||"");if(!a)continue;let i=s.get(a)||{reference:a,featureIds:new Set,modelCount:0},o=Number(n?.featureId)||0;o>0&&i.featureIds.add(o),s.set(a,i)}for(let[n,a]of e||[]){let i=s.get(String(n));i&&(i.modelCount=Math.max(i.modelCount,Number(a)||0))}let r=new Map;for(let[n,a]of s)r.set(n,{reference:n,featureIds:[...a.featureIds].sort((i,o)=>i-o),ambiguous:a.featureIds.size>1||a.modelCount>1});return r}function ho(t,e){let s=[...new Set((Array.isArray(t)?t:[]).map(c=>String(c||"")).filter(Boolean))],r=[],n=[],a=[],i=new Set,o=new Set;for(let c of s){let l=e.get(c);if(!l){a.push(c);continue}if(l.ambiguous){n.push(c);continue}r.push(c),o.add(c);for(let d of l.featureIds)i.add(d)}return{requested:s,applied:r,ambiguous:n,unknown:a,hiddenFeatureIds:i,hiddenReferences:o}}function jn(t,e){return!!t&&e.has(String(t))}function md(t,e,s=new Set){let r=new Set([...e||[]].map(String)),n=new Set(s),a=new Set;for(let[i,o]of t){let c=r.has(i)?a:n;for(let l of o.featureIds)c.add(l)}for(let i of n)a.delete(i);return{hiddenFeatureIds:n,shownFeatureIds:a}}function W0(t){return 2e3*4**(Math.max(1,Math.floor(Number(t)||0))-1)}function yd(t,e){let s=Math.max(0,Math.floor(Number(t)||0))+1;return{failures:s,retryAt:Number(e)+W0(s)}}function vd(t,e,s){return Math.max(0,Math.floor(Number(e)||0))<3&&Number(t)>=Number(s)}function xd(t){(t.showBoard||t.showComponents)&&(t.savedShowBoard=t.showBoard,t.savedShowComponents=t.showComponents),t.showBoard=!1,t.showComponents=!1}function wd(t){t.showBoard=t.savedShowBoard!==!1,t.showComponents=t.savedShowComponents!==!1}function Md(t,e,s){s&&!e?(t.preIsolationShowBoard=t.showBoard,t.showBoard=!1):!s&&e&&(typeof t.preIsolationShowBoard=="boolean"&&(t.showBoard=t.preIsolationShowBoard),t.preIsolationShowBoard=null)}function kd(t,e,s){let r=!!e,n=r&&!!t.isolateNet;return n&&s(),t.showBoard=r,t.savedShowBoard=r,n&&(t.preIsolationShowBoard=null),n}function Dn(t){let e=new Set;if(t==null)return e;for(let s of t){let r=Number(s);!Number.isInteger(r)||r<=0||r>4294967295||e.add(r)}return e}var Er=64,Sd=1,X0=0,Tr=`
fn netEmphasized(id: u32) -> bool {
  return id != 0u && id < arrayLength(&netMask) && netMask[id] != 0u;
}
`,Ar=Dn;function Ed(t,e=0){let s=0;for(let n of Ar(t))s=Math.max(s,n);let r=Er;for(;r<s+1;)r*=2;return Math.max(r,Math.floor(e)||0)}function Td(t,e,s=null,r=null){let n=Math.max(Er,Math.floor(e)||0),a=new Uint32Array(n);a.fill(X0);let i=0;for(let o of Ar(t)){let c=r?.get(o)??i;o<n&&(a[o]=s?.length?bo(s[c%s.length]):Sd),i+=1}return a}function Ad(t,e){let s=Ar(e);for(let a of[...t.keys()])s.has(a)||t.delete(a);let r=new Set(t.values()),n=0;for(let a of s)if(!t.has(a)){for(;r.has(n);)n+=1;t.set(a,n),r.add(n)}return t}var Ir=Object.freeze(["#3B82F6","#F59E0B","#EC4899","#10B981","#8B5CF6","#F97316","#06B6D4","#84CC16"]);function Es(t,e){return!Array.isArray(t)||!e?null:t.find(s=>s.name===e||Array.isArray(s.aliases)&&s.aliases.includes(e))||null}function Id(t,e){let s=new Set;if(!Array.isArray(t)||!Array.isArray(e))return s;for(let r of e){if(!r)continue;let n=r.netUid&&t.find(i=>i.uid===r.netUid)||r.netName&&Es(t,r.netName),a=Number(n?.id);Number.isInteger(a)&&a>0&&s.add(a)}return s}var po=Object.freeze([[.08,1,.2],[1,.72,.1],[.2,.75,1],[1,.3,.75],[.65,.45,1],[1,.45,.2],[.3,1,.85],[.95,.95,.3]]),_d=`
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
`;function bo(t){let e=null;return Array.isArray(t)&&t.length>=3&&t.slice(0,3).every(s=>Number.isFinite(Number(s)))?e=t.slice(0,3).map(s=>Math.round(Math.min(1,Math.max(0,Number(s)))*255)):typeof t=="string"&&/^#[0-9a-f]{6}$/i.test(t)&&(e=[1,3,5].map(s=>parseInt(t.slice(s,s+2),16))),e?(1<<24|e[0]<<16|e[1]<<8|e[2])>>>0:Sd}function Rd(t){let e=1;for(let r of t)for(let n of r?.keys()||[])e=Math.max(e,n+1);let s=new Uint32Array(Math.max(Er,t.length*e));return t.forEach((r,n)=>{for(let[a,i]of r||[])Number.isInteger(a)&&a>0&&(s[n*e+a]=i>>>0)}),{stride:e,data:s}}function $0(t){return(typeof t.composedPath=="function"?t.composedPath():[])[0]??t.target??null}function Bd(t){let e=$0(t);if(!e||typeof e!="object")return!1;let s=typeof e.tagName=="string"?e.tagName.toUpperCase():"";return s==="INPUT"||s==="TEXTAREA"||s==="SELECT"||e.isContentEditable===!0}function Nd(t){return!!(t.metaKey||t.ctrlKey)}var Cd=class{_listeners={};addEventListener(t,e){let s=this._listeners;return s[t]===void 0&&(s[t]=[]),s[t].indexOf(e)===-1&&s[t].push(e),this}removeEventListener(t,e){let s=this._listeners[t];if(s!==void 0){let r=s.indexOf(e);r!==-1&&s.splice(r,1)}return this}dispatchEvent(t){let e=this._listeners[t.type];if(e!==void 0){let s=e.slice(0);for(let r=0,n=s.length;r<n;r++)s[r].call(this,t)}return this}dispose(){for(let t in this._listeners)delete this._listeners[t]}},qt=class{_disposed=!1;_name;_parent;_child;_attributes;constructor(t,e,s,r={}){if(this._name=t,this._parent=e,this._child=s,this._attributes=r,!e.isOnGraph(s))throw new Error("Cannot connect disconnected graphs.")}getName(){return this._name}getParent(){return this._parent}getChild(){return this._child}setChild(t){return this._child=t,this}getAttributes(){return this._attributes}dispose(){this._disposed||(this._parent._destroyRef(this),this._disposed=!0)}isDisposed(){return this._disposed}},go=class extends Cd{_emptySet=new Set;_edges=new Set;_parentEdges=new Map;_childEdges=new Map;listEdges(){return Array.from(this._edges)}listParentEdges(t){return Array.from(this._childEdges.get(t)||this._emptySet)}listParents(t){let e=new Set;for(let s of this.listParentEdges(t))e.add(s.getParent());return Array.from(e)}listChildEdges(t){return Array.from(this._parentEdges.get(t)||this._emptySet)}listChildren(t){let e=new Set;for(let s of this.listChildEdges(t))e.add(s.getChild());return Array.from(e)}disconnectParents(t,e){for(let s of this.listParentEdges(t))(!e||e(s.getParent()))&&s.dispose();return this}_createEdge(t,e,s,r){let n=new qt(t,e,s,r);this._edges.add(n);let a=n.getParent();this._parentEdges.has(a)||this._parentEdges.set(a,new Set),this._parentEdges.get(a).add(n);let i=n.getChild();return this._childEdges.has(i)||this._childEdges.set(i,new Set),this._childEdges.get(i).add(n),n}_destroyEdge(t){return this._edges.delete(t),this._parentEdges.get(t.getParent()).delete(t),this._childEdges.get(t.getChild()).delete(t),this}},He=class{list=[];constructor(t){if(t)for(let e of t)this.list.push(e)}add(t){this.list.push(t)}remove(t){let e=this.list.indexOf(t);e>=0&&this.list.splice(e,1)}removeChild(t){let e=[];for(let s of this.list)s.getChild()===t&&e.push(s);for(let s of e)this.remove(s);return e}listRefsByChild(t){let e=[];for(let s of this.list)s.getChild()===t&&e.push(s);return e}values(){return this.list}},Ee=class{set=new Set;map=new Map;constructor(t){if(t)for(let e of t)this.add(e)}add(t){let e=t.getChild();this.removeChild(e),this.set.add(t),this.map.set(e,t)}remove(t){this.set.delete(t),this.map.delete(t.getChild())}removeChild(t){let e=this.map.get(t)||null;return e&&this.remove(e),e}getRefByChild(t){return this.map.get(t)||null}values(){return Array.from(this.set)}},Ue=class{map={};constructor(t){t&&Object.assign(this.map,t)}set(t,e){this.map[t]=e}delete(t){delete this.map[t]}get(t){return this.map[t]||null}keys(){return Object.keys(this.map)}values(){return Object.values(this.map)}},ve=Symbol("attributes"),Ht=Symbol("immutableKeys"),Od=class Pd extends Cd{_disposed=!1;graph;[ve];[Ht];constructor(e){super(),this.graph=e,this[Ht]=new Set,this[ve]=this._createAttributes()}getDefaults(){return{}}_createAttributes(){let e=this.getDefaults(),s={};for(let r in e){let n=e[r];if(n instanceof Pd){let a=this.graph._createEdge(r,this,n);this[Ht].add(r),s[r]=a}else s[r]=n}return s}isOnGraph(e){return this.graph===e.graph}isDisposed(){return this._disposed}dispose(){this._disposed||(this.graph.listChildEdges(this).forEach(e=>e.dispose()),this.graph.disconnectParents(this),this._disposed=!0,this.dispatchEvent({type:"dispose"}))}detach(){return this.graph.disconnectParents(this),this}swap(e,s){for(let r in this[ve]){let n=this[ve][r];if(n instanceof qt){let a=n;a.getChild()===e&&this.setRef(r,s,a.getAttributes())}else if(n instanceof He)for(let a of n.listRefsByChild(e)){let i=a.getAttributes();this.removeRef(r,e),this.addRef(r,s,i)}else if(n instanceof Ee){let a=n.getRefByChild(e);if(a){let i=a.getAttributes();this.removeRef(r,e),this.addRef(r,s,i)}}else if(n instanceof Ue)for(let a of n.keys()){let i=n.get(a);i.getChild()===e&&this.setRefMap(r,a,s,i.getAttributes())}}return this}get(e){return this[ve][e]}set(e,s){return this[ve][e]=s,this.dispatchEvent({type:"change",attribute:e})}getRef(e){let s=this[ve][e];return s?s.getChild():null}setRef(e,s,r){if(this[Ht].has(e))throw new Error(`Cannot overwrite immutable attribute, "${e}".`);let n=this[ve][e];if(n&&n.dispose(),!s)return this;let a=this.graph._createEdge(e,this,s,r);return this[ve][e]=a,this.dispatchEvent({type:"change",attribute:e})}listRefs(e){return this.assertRefList(e).values().map(s=>s.getChild())}addRef(e,s,r){let n=this.graph._createEdge(e,this,s,r);return this.assertRefList(e).add(n),this.dispatchEvent({type:"change",attribute:e})}removeRef(e,s){let r=this.assertRefList(e);if(r instanceof He)for(let n of r.listRefsByChild(s))n.dispose();else{let n=r.getRefByChild(s);n&&n.dispose()}return this}assertRefList(e){let s=this[ve][e];if(s instanceof He||s instanceof Ee)return s;throw new Error(`Expected RefList or RefSet for attribute "${e}"`)}listRefMapKeys(e){return this.assertRefMap(e).keys()}listRefMapValues(e){return this.assertRefMap(e).values().map(s=>s.getChild())}getRefMap(e,s){let r=this.assertRefMap(e).get(s);return r?r.getChild():null}setRefMap(e,s,r,n){let a=this.assertRefMap(e),i=a.get(s);if(i&&i.dispose(),!r)return this;n=Object.assign(n||{},{key:s});let o=this.graph._createEdge(e,this,r,{...n,key:s});return a.set(s,o),this.dispatchEvent({type:"change",attribute:e,key:s})}assertRefMap(e){let s=this[ve][e];if(s instanceof Ue)return s;throw new Error(`Expected RefMap for attribute "${e}"`)}dispatchEvent(e){return super.dispatchEvent({...e,target:this}),this.graph.dispatchEvent({...e,target:this,type:`node:${e.type}`}),this}_destroyRef(e){let s=e.getName();if(this[ve][s]===e)this[ve][s]=null,this[Ht].has(s)&&e.getChild().dispose();else if(this[ve][s]instanceof He)this[ve][s].remove(e);else if(this[ve][s]instanceof Ee)this[ve][s].remove(e);else if(this[ve][s]instanceof Ue){let r=this[ve][s];for(let n of r.keys())r.get(n)===e&&r.delete(n)}else return;this.graph._destroyEdge(e),this.dispatchEvent({type:"change",attribute:s})}};var Gd="v4.4.2",Xt="@glb.bin",z=(function(t){return t.ACCESSOR="Accessor",t.ANIMATION="Animation",t.ANIMATION_CHANNEL="AnimationChannel",t.ANIMATION_SAMPLER="AnimationSampler",t.BUFFER="Buffer",t.CAMERA="Camera",t.MATERIAL="Material",t.MESH="Mesh",t.PRIMITIVE="Primitive",t.PRIMITIVE_TARGET="PrimitiveTarget",t.NODE="Node",t.ROOT="Root",t.SCENE="Scene",t.SKIN="Skin",t.TEXTURE="Texture",t.TEXTURE_INFO="TextureInfo",t})({});var Y0=(function(t){return t.ARRAY_BUFFER="ARRAY_BUFFER",t.ELEMENT_ARRAY_BUFFER="ELEMENT_ARRAY_BUFFER",t.INVERSE_BIND_MATRICES="INVERSE_BIND_MATRICES",t.OTHER="OTHER",t.SPARSE="SPARSE",t})({}),vt=(function(t){return t[t.R=4096]="R",t[t.G=256]="G",t[t.B=16]="B",t[t.A=1]="A",t})({});var J0=class extends Float32Array{constructor(){throw super(),new Error("Unsupported typed array instantiation.")}},Wn={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5131:typeof Float16Array<"u"?Float16Array:J0,5126:Float32Array,5130:Float64Array},ne=class{static createBufferFromDataURI(t){if(typeof Buffer>"u"){let e=atob(t.split(",")[1]),s=new Uint8Array(e.length);for(let r=0;r<e.length;r++)s[r]=e.charCodeAt(r);return s}else{let e=t.split(",")[1],s=t.indexOf("base64")>=0;return Buffer.from(e,s?"base64":"utf8")}}static encodeText(t){return new TextEncoder().encode(t)}static decodeText(t){return new TextDecoder().decode(t)}static concat(t){let e=0;for(let n of t)e+=n.byteLength;let s=new Uint8Array(e),r=0;for(let n of t)s.set(n,r),r+=n.byteLength;return s}static pad(t,e=0){let s=this.padNumber(t.byteLength);if(s===t.byteLength)return t;let r=new Uint8Array(s);if(r.set(t),e!==0)for(let n=t.byteLength;n<s;n++)r[n]=e;return r}static padNumber(t){return Math.ceil(t/4)*4}static equals(t,e){if(t===e)return!0;if(t.byteLength!==e.byteLength)return!1;let s=t.byteLength;for(;s--;)if(t[s]!==e[s])return!1;return!0}static toView(t,e=0,s=1/0){return new Uint8Array(t.buffer,t.byteOffset+e,Math.min(t.byteLength,s))}static assertView(t){if(t&&!ArrayBuffer.isView(t))throw new Error(`Method requires Uint8Array parameter; received "${typeof t}".`);return t}};var Q0=class{match(t){return t.length>=3&&t[0]===255&&t[1]===216&&t[2]===255}getSize(t){let e=new DataView(t.buffer,t.byteOffset+4),s,r;for(;e.byteLength;){if(s=e.getUint16(0,!1),ey(e,s),r=e.getUint8(s+1),r===192||r===193||r===194)return[e.getUint16(s+7,!1),e.getUint16(s+5,!1)];e=new DataView(t.buffer,e.byteOffset+s+2)}throw new TypeError("Invalid JPG, no size found")}getChannels(t){return 3}},Z0=class Kd{static PNG_FRIED_CHUNK_NAME="CgBI";match(e){return e.length>=8&&e[0]===137&&e[1]===80&&e[2]===78&&e[3]===71&&e[4]===13&&e[5]===10&&e[6]===26&&e[7]===10}getSize(e){let s=new DataView(e.buffer,e.byteOffset);return ne.decodeText(e.slice(12,16))===Kd.PNG_FRIED_CHUNK_NAME?[s.getUint32(32,!1),s.getUint32(36,!1)]:[s.getUint32(16,!1),s.getUint32(20,!1)]}getChannels(e){return 4}},Tt=class{static impls={"image/jpeg":new Q0,"image/png":new Z0};static registerFormat(t,e){this.impls[t]=e}static getMimeType(t){for(let e in this.impls)if(this.impls[e].match(t))return e;return null}static getSize(t,e){return this.impls[e]?this.impls[e].getSize(t):null}static getChannels(t,e){return this.impls[e]?this.impls[e].getChannels(t):null}static getVRAMByteLength(t,e){if(!this.impls[e])return null;if(this.impls[e].getVRAMByteLength)return this.impls[e].getVRAMByteLength(t);let s=0,r=4,n=this.getSize(t,e);if(!n)return null;for(;n[0]>1||n[1]>1;)s+=n[0]*n[1]*r,n[0]=Math.max(Math.floor(n[0]/2),1),n[1]=Math.max(Math.floor(n[1]/2),1);return s+=1*r,s}static mimeTypeToExtension(t){return t==="image/jpeg"?"jpg":t.split("/").pop()}static extensionToMimeType(t){return t==="jpg"?"image/jpeg":t?`image/${t}`:""}};function ey(t,e){if(e>t.byteLength)throw new TypeError("Corrupt JPG, exceeded buffer limits");if(t.getUint8(e)!==255)throw new TypeError("Invalid JPG, marker table corrupted");return t}var Gs=class{static basename(t){let e=t.split(/[\\/]/).pop();return e.substring(0,e.lastIndexOf("."))}static extension(t){if(t.startsWith("data:image/")){let e=t.match(/data:(image\/\w+)/)[1];return Tt.mimeTypeToExtension(e)}else{if(t.startsWith("data:model/gltf+json"))return"gltf";if(t.startsWith("data:model/gltf-binary"))return"glb";if(t.startsWith("data:application/"))return"bin"}return t.split(/[\\/]/).pop().split(/[.]/).pop()}},vo=typeof Float32Array<"u"?Float32Array:Array;Math.PI/180;180/Math.PI;function ty(){var t=new vo(3);return vo!=Float32Array&&(t[0]=0,t[1]=0,t[2]=0),t}function mo(t){var e=t[0],s=t[1],r=t[2];return Math.sqrt(e*e+s*s+r*r)}function sy(t,e,s){var r=e[0],n=e[1],a=e[2],i=s[3]*r+s[7]*n+s[11]*a+s[15];return i=i||1,t[0]=(s[0]*r+s[4]*n+s[8]*a+s[12])/i,t[1]=(s[1]*r+s[5]*n+s[9]*a+s[13])/i,t[2]=(s[2]*r+s[6]*n+s[10]*a+s[14])/i,t}(function(){var t=ty();return function(e,s,r,n,a,i){var o,c;for(s||(s=3),r||(r=0),n?c=Math.min(n*s+r,e.length):c=e.length,o=r;o<c;o+=s)t[0]=e[o],t[1]=e[o+1],t[2]=e[o+2],a(t,t,i),e[o]=t[0],e[o+1]=t[1],e[o+2]=t[2];return e}})();function Vd(t){let e=Hd(),s=t.propertyType==="Node"?[t]:t.listChildren();for(let r of s)r.traverse(n=>{let a=n.getMesh();if(!a)return;let i=ry(a,n.getWorldMatrix());i.min.every(isFinite)&&i.max.every(isFinite)&&(xo(i.min,e),xo(i.max,e))});return e}function ry(t,e){let s=Hd();for(let r of t.listPrimitives()){let n=r.getAttribute("POSITION"),a=r.getIndices();if(!n)continue;let i=[0,0,0],o=[0,0,0];for(let c=0,l=a?a.getCount():n.getCount();c<l;c++){let d=a?a.getScalar(c):c;i=n.getElement(d,i),o=sy(o,i,e),xo(o,s)}}return s}function xo(t,e){for(let s=0;s<3;s++)e.min[s]=Math.min(t[s],e.min[s]),e.max[s]=Math.max(t[s],e.max[s])}function Hd(){return{min:[1/0,1/0,1/0],max:[-1/0,-1/0,-1/0]}}var Fd="https://null.example",yo=class{static DEFAULT_INIT={};static PROTOCOL_REGEXP=/^[a-zA-Z]+:\/\//;static dirname(t){let e=t.lastIndexOf("/");return e===-1?"./":t.substring(0,e+1)}static basename(t){return Gs.basename(new URL(t,Fd).pathname)}static extension(t){return Gs.extension(new URL(t,Fd).pathname)}static resolve(t,e){if(!this.isRelativePath(e))return e;let s=t.split("/"),r=e.split("/");s.pop();for(let n=0;n<r.length;n++)r[n]!=="."&&(r[n]===".."?s.pop():s.push(r[n]));return s.join("/")}static isAbsoluteURL(t){return this.PROTOCOL_REGEXP.test(t)}static isRelativePath(t){return!/^(?:[a-zA-Z]+:)?\//.test(t)}};function Ld(t){return Object.prototype.toString.call(t)==="[object Object]"}function Ts(t){if(Ld(t)===!1)return!1;let e=t.constructor;if(e===void 0)return!0;let s=e.prototype;return!(Ld(s)===!1||Object.hasOwn(s,"isPrototypeOf")===!1)}var ny=(function(t){return t[t.SILENT=4]="SILENT",t[t.ERROR=3]="ERROR",t[t.WARN=2]="WARN",t[t.INFO=1]="INFO",t[t.DEBUG=0]="DEBUG",t})({}),Xn=class qd{verbosity;static Verbosity=ny;static DEFAULT_INSTANCE=new qd(1);constructor(e){this.verbosity=e}debug(e){this.verbosity<=0&&console.debug(e)}info(e){this.verbosity<=1&&console.info(e)}warn(e){this.verbosity<=2&&console.warn(e)}error(e){this.verbosity<=3&&console.error(e)}};function ay(t){var e=t[0],s=t[1],r=t[2],n=t[3],a=t[4],i=t[5],o=t[6],c=t[7],l=t[8],d=t[9],f=t[10],h=t[11],g=t[12],b=t[13],u=t[14],m=t[15],p=e*i-s*a,y=e*o-r*a,v=s*o-r*i,x=l*b-d*g,M=l*u-f*g,S=d*u-f*b,T=e*S-s*M+r*x,A=a*S-i*M+o*x,_=l*v-d*y+f*p,I=g*v-b*y+u*p;return c*T-n*A+m*_-h*I}function iy(t,e,s){var r=e[0],n=e[1],a=e[2],i=e[3],o=e[4],c=e[5],l=e[6],d=e[7],f=e[8],h=e[9],g=e[10],b=e[11],u=e[12],m=e[13],p=e[14],y=e[15],v=s[0],x=s[1],M=s[2],S=s[3];return t[0]=v*r+x*o+M*f+S*u,t[1]=v*n+x*c+M*h+S*m,t[2]=v*a+x*l+M*g+S*p,t[3]=v*i+x*d+M*b+S*y,v=s[4],x=s[5],M=s[6],S=s[7],t[4]=v*r+x*o+M*f+S*u,t[5]=v*n+x*c+M*h+S*m,t[6]=v*a+x*l+M*g+S*p,t[7]=v*i+x*d+M*b+S*y,v=s[8],x=s[9],M=s[10],S=s[11],t[8]=v*r+x*o+M*f+S*u,t[9]=v*n+x*c+M*h+S*m,t[10]=v*a+x*l+M*g+S*p,t[11]=v*i+x*d+M*b+S*y,v=s[12],x=s[13],M=s[14],S=s[15],t[12]=v*r+x*o+M*f+S*u,t[13]=v*n+x*c+M*h+S*m,t[14]=v*a+x*l+M*g+S*p,t[15]=v*i+x*d+M*b+S*y,t}function oy(t,e){var s=e[0],r=e[1],n=e[2],a=e[4],i=e[5],o=e[6],c=e[8],l=e[9],d=e[10];return t[0]=Math.sqrt(s*s+r*r+n*n),t[1]=Math.sqrt(a*a+i*i+o*o),t[2]=Math.sqrt(c*c+l*l+d*d),t}function cy(t,e){var s=new vo(3);oy(s,e);var r=1/s[0],n=1/s[1],a=1/s[2],i=e[0]*r,o=e[1]*n,c=e[2]*a,l=e[4]*r,d=e[5]*n,f=e[6]*a,h=e[8]*r,g=e[9]*n,b=e[10]*a,u=i+d+b,m=0;return u>0?(m=Math.sqrt(u+1)*2,t[3]=.25*m,t[0]=(f-g)/m,t[1]=(h-c)/m,t[2]=(o-l)/m):i>d&&i>b?(m=Math.sqrt(1+i-d-b)*2,t[3]=(f-g)/m,t[0]=.25*m,t[1]=(o+l)/m,t[2]=(h+c)/m):d>b?(m=Math.sqrt(1+d-i-b)*2,t[3]=(h-c)/m,t[0]=(o+l)/m,t[1]=.25*m,t[2]=(f+g)/m):(m=Math.sqrt(1+b-i-d)*2,t[3]=(o-l)/m,t[0]=(h+c)/m,t[1]=(f+g)/m,t[2]=.25*m),t}var Re=class _r{static identity(e){return e}static eq(e,s,r=1e-5){if(e.length!==s.length)return!1;for(let n=0;n<e.length;n++)if(Math.abs(e[n]-s[n])>r)return!1;return!0}static clamp(e,s,r){return e<s?s:e>r?r:e}static decodeNormalizedInt(e,s){switch(s){case 5126:return e;case 5123:return e/65535;case 5121:return e/255;case 5122:return Math.max(e/32767,-1);case 5120:return Math.max(e/127,-1);default:throw new Error("Invalid component type.")}}static encodeNormalizedInt(e,s){switch(s){case 5126:return e;case 5123:return Math.round(_r.clamp(e,0,1)*65535);case 5121:return Math.round(_r.clamp(e,0,1)*255);case 5122:return Math.round(_r.clamp(e,-1,1)*32767);case 5120:return Math.round(_r.clamp(e,-1,1)*127);default:throw new Error("Invalid component type.")}}static decompose(e,s,r,n){let a=mo([e[0],e[1],e[2]]),i=mo([e[4],e[5],e[6]]),o=mo([e[8],e[9],e[10]]);ay(e)<0&&(a=-a),s[0]=e[12],s[1]=e[13],s[2]=e[14];let c=e.slice(),l=1/a,d=1/i,f=1/o;c[0]*=l,c[1]*=l,c[2]*=l,c[4]*=d,c[5]*=d,c[6]*=d,c[8]*=f,c[9]*=f,c[10]*=f,cy(r,c),n[0]=a,n[1]=i,n[2]=o}static compose(e,s,r,n){let a=n,i=s[0],o=s[1],c=s[2],l=s[3],d=i+i,f=o+o,h=c+c,g=i*d,b=i*f,u=i*h,m=o*f,p=o*h,y=c*h,v=l*d,x=l*f,M=l*h,S=r[0],T=r[1],A=r[2];return a[0]=(1-(m+y))*S,a[1]=(b+M)*S,a[2]=(u-x)*S,a[3]=0,a[4]=(b-M)*T,a[5]=(1-(g+y))*T,a[6]=(p+v)*T,a[7]=0,a[8]=(u+x)*A,a[9]=(p-v)*A,a[10]=(1-(g+m))*A,a[11]=0,a[12]=e[0],a[13]=e[1],a[14]=e[2],a[15]=1,a}};function ly(t,e){if(!!t!=!!e)return!1;let s=t.getChild(),r=e.getChild();return s===r||s.equals(r)}function dy(t,e){if(!!t!=!!e)return!1;let s=t.values(),r=e.values();if(s.length!==r.length)return!1;for(let n=0;n<s.length;n++){let a=s[n],i=r[n];if(a.getChild()!==i.getChild()&&!a.getChild().equals(i.getChild()))return!1}return!0}function uy(t,e){if(!!t!=!!e)return!1;let s=t.keys(),r=e.keys();if(s.length!==r.length)return!1;for(let n of s){let a=t.get(n),i=e.get(n);if(!!a!=!!i)return!1;let o=a.getChild(),c=i.getChild();if(o!==c&&!o.equals(c))return!1}return!0}function Wd(t,e){if(t===e)return!0;if(!!t!=!!e||!t||!e||t.length!==e.length)return!1;for(let s=0;s<t.length;s++)if(t[s]!==e[s])return!1;return!0}function Xd(t,e){if(t===e)return!0;if(!!t!=!!e)return!1;if(!Ts(t)||!Ts(e))return t===e;let s=t,r=e,n=0,a=0,i;for(i in s)n++;for(i in r)a++;if(n!==a)return!1;for(i in s){let o=s[i],c=r[i];if(Hn(o)&&Hn(c)){if(!Wd(o,c))return!1}else if(Ts(o)&&Ts(c)){if(!Xd(o,c))return!1}else if(o!==c)return!1}return!0}function Hn(t){return Array.isArray(t)||ArrayBuffer.isView(t)}var fy="23456789abdegjkmnpqrvwxyzABDEGJKMNPQRVWXYZ",hy=999,py=6,jd=new Set,by=function(){let t="";for(let e=0;e<py;e++)t+=fy.charAt(Math.floor(Math.random()*42));return t},gy=function(){for(let t=0;t<hy;t++){let e=by();if(!jd.has(e))return jd.add(e),e}return""},$t=t=>t,my=new Set,ko=class extends Od{constructor(t,e=""){super(t),this[ve].name=e,this.init(),this.dispatchEvent({type:"create"})}getGraph(){return this.graph}getDefaults(){return Object.assign(super.getDefaults(),{name:"",extras:{}})}set(t,e){return Array.isArray(e)&&(e=e.slice()),super.set(t,e)}getName(){return this.get("name")}setName(t){return this.set("name",t)}getExtras(){return this.get("extras")}setExtras(t){return this.set("extras",t)}clone(){let t=this.constructor;return new t(this.graph).copy(this,$t)}copy(t,e=$t){for(let s in this[ve]){let r=this[ve][s];if(r instanceof qt)this[Ht].has(s)||r.dispose();else if(r instanceof He||r instanceof Ee)for(let n of r.values())n.dispose();else if(r instanceof Ue)for(let n of r.values())n.dispose()}for(let s in t[ve]){let r=this[ve][s],n=t[ve][s];if(n instanceof qt)this[Ht].has(s)?r.getChild().copy(e(n.getChild()),e):this.setRef(s,e(n.getChild()),n.getAttributes());else if(n instanceof Ee||n instanceof He)for(let a of n.values())this.addRef(s,e(a.getChild()),a.getAttributes());else if(n instanceof Ue)for(let a of n.keys()){let i=n.get(a);this.setRefMap(s,a,e(i.getChild()),i.getAttributes())}else Ts(n)?this[ve][s]=JSON.parse(JSON.stringify(n)):Array.isArray(n)||n instanceof ArrayBuffer||ArrayBuffer.isView(n)?this[ve][s]=n.slice():this[ve][s]=n}return this}equals(t,e=my){if(this===t)return!0;if(this.propertyType!==t.propertyType)return!1;for(let s in this[ve]){if(e.has(s))continue;let r=this[ve][s],n=t[ve][s];if(r instanceof qt||n instanceof qt){if(!ly(r,n))return!1}else if(r instanceof Ee||n instanceof Ee||r instanceof He||n instanceof He){if(!dy(r,n))return!1}else if(r instanceof Ue||n instanceof Ue){if(!uy(r,n))return!1}else if(Ts(r)||Ts(n)){if(!Xd(r,n))return!1}else if(Hn(r)||Hn(n)){if(!Wd(r,n))return!1}else if(r!==n)return!1}return!0}detach(){return this.graph.disconnectParents(this,t=>t.propertyType!=="Root"),this}listParents(){return this.graph.listParents(this)}},Ze=class extends ko{getDefaults(){return Object.assign(super.getDefaults(),{extensions:new Ue})}getExtension(t){return this.getRefMap("extensions",t)}setExtension(t,e){return e&&e._validateParent(this),this.setRefMap("extensions",t,e)}listExtensions(){return this.listRefMapValues("extensions")}},Q=class ze extends Ze{static Type={SCALAR:"SCALAR",VEC2:"VEC2",VEC3:"VEC3",VEC4:"VEC4",MAT2:"MAT2",MAT3:"MAT3",MAT4:"MAT4"};static ComponentType={BYTE:5120,UNSIGNED_BYTE:5121,SHORT:5122,UNSIGNED_SHORT:5123,UNSIGNED_INT:5125,FLOAT:5126,FLOAT16:5131,FLOAT64:5130};init(){this.propertyType="Accessor"}getDefaults(){return Object.assign(super.getDefaults(),{array:null,type:ze.Type.SCALAR,componentType:ze.ComponentType.FLOAT,normalized:!1,sparse:!1,buffer:null})}static getElementSize(e){switch(e){case ze.Type.SCALAR:return 1;case ze.Type.VEC2:return 2;case ze.Type.VEC3:return 3;case ze.Type.VEC4:return 4;case ze.Type.MAT2:return 4;case ze.Type.MAT3:return 9;case ze.Type.MAT4:return 16;default:throw new Error("Unexpected type: "+e)}}static getComponentSize(e){switch(e){case ze.ComponentType.BYTE:case ze.ComponentType.UNSIGNED_BYTE:return 1;case ze.ComponentType.SHORT:case ze.ComponentType.UNSIGNED_SHORT:return 2;case ze.ComponentType.UNSIGNED_INT:case ze.ComponentType.FLOAT:return 4;case ze.ComponentType.FLOAT16:return 2;case ze.ComponentType.FLOAT64:return 8;default:throw new Error("Unexpected component type: "+e)}}getMinNormalized(e){let s=this.getNormalized(),r=this.getElementSize(),n=this.getComponentType();if(this.getMin(e),s)for(let a=0;a<r;a++)e[a]=Re.decodeNormalizedInt(e[a],n);return e}getMin(e){let s=this.getArray(),r=this.getCount(),n=this.getElementSize();for(let a=0;a<n;a++)e[a]=1/0;for(let a=0;a<r*n;a+=n)for(let i=0;i<n;i++){let o=s[a+i];Number.isFinite(o)&&(e[i]=Math.min(e[i],o))}return e}getMaxNormalized(e){let s=this.getNormalized(),r=this.getElementSize(),n=this.getComponentType();if(this.getMax(e),s)for(let a=0;a<r;a++)e[a]=Re.decodeNormalizedInt(e[a],n);return e}getMax(e){let s=this.get("array"),r=this.getCount(),n=this.getElementSize();for(let a=0;a<n;a++)e[a]=-1/0;for(let a=0;a<r*n;a+=n)for(let i=0;i<n;i++){let o=s[a+i];Number.isFinite(o)&&(e[i]=Math.max(e[i],o))}return e}getCount(){let e=this.get("array");return e?e.length/this.getElementSize():0}getType(){return this.get("type")}setType(e){return this.set("type",e)}getElementSize(){return ze.getElementSize(this.get("type"))}getComponentSize(){return this.get("array").BYTES_PER_ELEMENT}getComponentType(){return this.get("componentType")}getNormalized(){return this.get("normalized")}setNormalized(e){return this.set("normalized",e)}getScalar(e){let s=this.getElementSize(),r=this.getComponentType(),n=this.getArray();return this.getNormalized()?Re.decodeNormalizedInt(n[e*s],r):n[e*s]}setScalar(e,s){let r=this.getElementSize(),n=this.getComponentType(),a=this.getArray();return this.getNormalized()?a[e*r]=Re.encodeNormalizedInt(s,n):a[e*r]=s,this}getElement(e,s){let r=this.getNormalized(),n=this.getElementSize(),a=this.getComponentType(),i=this.getArray();for(let o=0;o<n;o++)r?s[o]=Re.decodeNormalizedInt(i[e*n+o],a):s[o]=i[e*n+o];return s}setElement(e,s){let r=this.getNormalized(),n=this.getElementSize(),a=this.getComponentType(),i=this.getArray();for(let o=0;o<n;o++)r?i[e*n+o]=Re.encodeNormalizedInt(s[o],a):i[e*n+o]=s[o];return this}getSparse(){return this.get("sparse")}setSparse(e){return this.set("sparse",e)}getBuffer(){return this.getRef("buffer")}setBuffer(e){return this.setRef("buffer",e)}getArray(){return this.get("array")}setArray(e){return this.set("componentType",e?yy(e):ze.ComponentType.FLOAT),this.set("array",e),this}getByteLength(){let e=this.get("array");return e?e.byteLength:0}};function yy(t){switch(t.constructor){case Float32Array:return Q.ComponentType.FLOAT;case Uint32Array:return Q.ComponentType.UNSIGNED_INT;case Uint16Array:return Q.ComponentType.UNSIGNED_SHORT;case Uint8Array:return Q.ComponentType.UNSIGNED_BYTE;case Int16Array:return Q.ComponentType.SHORT;case Int8Array:return Q.ComponentType.BYTE;case Float64Array:return Q.ComponentType.FLOAT64}if(typeof Float16Array<"u"&&t.constructor===Float16Array)return Q.ComponentType.FLOAT16;throw new Error("Unknown accessor componentType.")}var $d=class extends Ze{init(){this.propertyType="Animation"}getDefaults(){return Object.assign(super.getDefaults(),{channels:new Ee,samplers:new Ee})}addChannel(t){return this.addRef("channels",t)}removeChannel(t){return this.removeRef("channels",t)}listChannels(){return this.listRefs("channels")}addSampler(t){return this.addRef("samplers",t)}removeSampler(t){return this.removeRef("samplers",t)}listSamplers(){return this.listRefs("samplers")}},So=class extends Ze{static TargetPath={TRANSLATION:"translation",ROTATION:"rotation",SCALE:"scale",WEIGHTS:"weights"};init(){this.propertyType="AnimationChannel"}getDefaults(){return Object.assign(super.getDefaults(),{targetPath:null,targetNode:null,sampler:null})}getTargetPath(){return this.get("targetPath")}setTargetPath(t){return this.set("targetPath",t)}getTargetNode(){return this.getRef("targetNode")}setTargetNode(t){return this.setRef("targetNode",t)}getSampler(){return this.getRef("sampler")}setSampler(t){return this.setRef("sampler",t)}},$n=class Yd extends Ze{static Interpolation={LINEAR:"LINEAR",STEP:"STEP",CUBICSPLINE:"CUBICSPLINE"};init(){this.propertyType="AnimationSampler"}getDefaultAttributes(){return Object.assign(super.getDefaults(),{interpolation:Yd.Interpolation.LINEAR,input:null,output:null})}getInterpolation(){return this.get("interpolation")}setInterpolation(e){return this.set("interpolation",e)}getInput(){return this.getRef("input")}setInput(e){return this.setRef("input",e,{usage:"OTHER"})}getOutput(){return this.getRef("output")}setOutput(e){return this.setRef("output",e,{usage:"OTHER"})}},Jd=class extends Ze{init(){this.propertyType="Buffer"}getDefaults(){return Object.assign(super.getDefaults(),{uri:""})}getURI(){return this.get("uri")}setURI(t){return this.set("uri",t)}},Yn=class Qd extends Ze{static Type={PERSPECTIVE:"perspective",ORTHOGRAPHIC:"orthographic"};init(){this.propertyType="Camera"}getDefaults(){return Object.assign(super.getDefaults(),{type:Qd.Type.PERSPECTIVE,znear:.1,zfar:100,aspectRatio:null,yfov:Math.PI*2*50/360,xmag:1,ymag:1})}getType(){return this.get("type")}setType(e){return this.set("type",e)}getZNear(){return this.get("znear")}setZNear(e){return this.set("znear",e)}getZFar(){return this.get("zfar")}setZFar(e){return this.set("zfar",e)}getAspectRatio(){return this.get("aspectRatio")}setAspectRatio(e){return this.set("aspectRatio",e)}getYFov(){return this.get("yfov")}setYFov(e){return this.set("yfov",e)}getXMag(){return this.get("xmag")}setXMag(e){return this.set("xmag",e)}getYMag(){return this.get("ymag")}setYMag(e){return this.set("ymag",e)}},oe=class extends ko{static EXTENSION_NAME;_validateParent(t){if(!this.parentTypes.includes(t.propertyType))throw new Error(`Parent "${t.propertyType}" invalid for child "${this.propertyType}".`)}},Ie=class wo extends Ze{static WrapMode={CLAMP_TO_EDGE:33071,MIRRORED_REPEAT:33648,REPEAT:10497};static MagFilter={NEAREST:9728,LINEAR:9729};static MinFilter={NEAREST:9728,LINEAR:9729,NEAREST_MIPMAP_NEAREST:9984,LINEAR_MIPMAP_NEAREST:9985,NEAREST_MIPMAP_LINEAR:9986,LINEAR_MIPMAP_LINEAR:9987};init(){this.propertyType="TextureInfo"}getDefaults(){return Object.assign(super.getDefaults(),{texCoord:0,magFilter:null,minFilter:null,wrapS:wo.WrapMode.REPEAT,wrapT:wo.WrapMode.REPEAT})}getTexCoord(){return this.get("texCoord")}setTexCoord(e){return this.set("texCoord",e)}getMagFilter(){return this.get("magFilter")}setMagFilter(e){return this.set("magFilter",e)}getMinFilter(){return this.get("minFilter")}setMinFilter(e){return this.set("minFilter",e)}getWrapS(){return this.get("wrapS")}setWrapS(e){return this.set("wrapS",e)}getWrapT(){return this.get("wrapT")}setWrapT(e){return this.set("wrapT",e)}},{R:Un,G:zn,B:Gn,A:vy}=vt,qn=class Zd extends Ze{static AlphaMode={OPAQUE:"OPAQUE",MASK:"MASK",BLEND:"BLEND"};init(){this.propertyType="Material"}getDefaults(){return Object.assign(super.getDefaults(),{alphaMode:Zd.AlphaMode.OPAQUE,alphaCutoff:.5,doubleSided:!1,baseColorFactor:[1,1,1,1],baseColorTexture:null,baseColorTextureInfo:new Ie(this.graph,"baseColorTextureInfo"),emissiveFactor:[0,0,0],emissiveTexture:null,emissiveTextureInfo:new Ie(this.graph,"emissiveTextureInfo"),normalScale:1,normalTexture:null,normalTextureInfo:new Ie(this.graph,"normalTextureInfo"),occlusionStrength:1,occlusionTexture:null,occlusionTextureInfo:new Ie(this.graph,"occlusionTextureInfo"),roughnessFactor:1,metallicFactor:1,metallicRoughnessTexture:null,metallicRoughnessTextureInfo:new Ie(this.graph,"metallicRoughnessTextureInfo")})}getDoubleSided(){return this.get("doubleSided")}setDoubleSided(e){return this.set("doubleSided",e)}getAlpha(){return this.get("baseColorFactor")[3]}setAlpha(e){let s=this.get("baseColorFactor").slice();return s[3]=e,this.set("baseColorFactor",s)}getAlphaMode(){return this.get("alphaMode")}setAlphaMode(e){return this.set("alphaMode",e)}getAlphaCutoff(){return this.get("alphaCutoff")}setAlphaCutoff(e){return this.set("alphaCutoff",e)}getBaseColorFactor(){return this.get("baseColorFactor")}setBaseColorFactor(e){return this.set("baseColorFactor",e)}getBaseColorTexture(){return this.getRef("baseColorTexture")}getBaseColorTextureInfo(){return this.getRef("baseColorTexture")?this.getRef("baseColorTextureInfo"):null}setBaseColorTexture(e){return this.setRef("baseColorTexture",e,{channels:Un|zn|Gn|vy,isColor:!0})}getEmissiveFactor(){return this.get("emissiveFactor")}setEmissiveFactor(e){return this.set("emissiveFactor",e)}getEmissiveTexture(){return this.getRef("emissiveTexture")}getEmissiveTextureInfo(){return this.getRef("emissiveTexture")?this.getRef("emissiveTextureInfo"):null}setEmissiveTexture(e){return this.setRef("emissiveTexture",e,{channels:Un|zn|Gn,isColor:!0})}getNormalScale(){return this.get("normalScale")}setNormalScale(e){return this.set("normalScale",e)}getNormalTexture(){return this.getRef("normalTexture")}getNormalTextureInfo(){return this.getRef("normalTexture")?this.getRef("normalTextureInfo"):null}setNormalTexture(e){return this.setRef("normalTexture",e,{channels:Un|zn|Gn})}getOcclusionStrength(){return this.get("occlusionStrength")}setOcclusionStrength(e){return this.set("occlusionStrength",e)}getOcclusionTexture(){return this.getRef("occlusionTexture")}getOcclusionTextureInfo(){return this.getRef("occlusionTexture")?this.getRef("occlusionTextureInfo"):null}setOcclusionTexture(e){return this.setRef("occlusionTexture",e,{channels:Un})}getRoughnessFactor(){return this.get("roughnessFactor")}setRoughnessFactor(e){return this.set("roughnessFactor",e)}getMetallicFactor(){return this.get("metallicFactor")}setMetallicFactor(e){return this.set("metallicFactor",e)}getMetallicRoughnessTexture(){return this.getRef("metallicRoughnessTexture")}getMetallicRoughnessTextureInfo(){return this.getRef("metallicRoughnessTexture")?this.getRef("metallicRoughnessTextureInfo"):null}setMetallicRoughnessTexture(e){return this.setRef("metallicRoughnessTexture",e,{channels:zn|Gn})}},eu=class extends Ze{init(){this.propertyType="Mesh"}getDefaults(){return Object.assign(super.getDefaults(),{weights:[],primitives:new Ee})}addPrimitive(t){return this.addRef("primitives",t)}removePrimitive(t){return this.removeRef("primitives",t)}listPrimitives(){return this.listRefs("primitives")}getWeights(){return this.get("weights")}setWeights(t){return this.set("weights",t)}},tu=class extends Ze{init(){this.propertyType="Node"}getDefaults(){return Object.assign(super.getDefaults(),{translation:[0,0,0],rotation:[0,0,0,1],scale:[1,1,1],weights:[],camera:null,mesh:null,skin:null,children:new Ee})}copy(t,e=$t){if(e===$t)throw new Error("Node cannot be copied.");return super.copy(t,e)}getTranslation(){return this.get("translation")}getRotation(){return this.get("rotation")}getScale(){return this.get("scale")}setTranslation(t){return this.set("translation",t)}setRotation(t){return this.set("rotation",t)}setScale(t){return this.set("scale",t)}getMatrix(){return Re.compose(this.get("translation"),this.get("rotation"),this.get("scale"),[])}setMatrix(t){let e=this.get("translation").slice(),s=this.get("rotation").slice(),r=this.get("scale").slice();return Re.decompose(t,e,s,r),this.set("translation",e).set("rotation",s).set("scale",r)}getWorldTranslation(){let t=[0,0,0];return Re.decompose(this.getWorldMatrix(),t,[0,0,0,1],[1,1,1]),t}getWorldRotation(){let t=[0,0,0,1];return Re.decompose(this.getWorldMatrix(),[0,0,0],t,[1,1,1]),t}getWorldScale(){let t=[1,1,1];return Re.decompose(this.getWorldMatrix(),[0,0,0],[0,0,0,1],t),t}getWorldMatrix(){let t=[];for(let r=this;r!=null;r=r.getParentNode())t.push(r);let e,s=t.pop().getMatrix();for(;e=t.pop();)iy(s,s,e.getMatrix());return s}addChild(t){let e=t.getParentNode();e&&e.removeChild(t);for(let s of t.listParents())s.propertyType==="Scene"&&s.removeChild(t);return this.addRef("children",t)}removeChild(t){return this.removeRef("children",t)}listChildren(){return this.listRefs("children")}getParentNode(){for(let t of this.listParents())if(t.propertyType==="Node")return t;return null}getMesh(){return this.getRef("mesh")}setMesh(t){return this.setRef("mesh",t)}getCamera(){return this.getRef("camera")}setCamera(t){return this.setRef("camera",t)}getSkin(){return this.getRef("skin")}setSkin(t){return this.setRef("skin",t)}getWeights(){return this.get("weights")}setWeights(t){return this.set("weights",t)}traverse(t){t(this);for(let e of this.listChildren())e.traverse(t);return this}},Rr=class su extends Ze{static Mode={POINTS:0,LINES:1,LINE_LOOP:2,LINE_STRIP:3,TRIANGLES:4,TRIANGLE_STRIP:5,TRIANGLE_FAN:6};init(){this.propertyType="Primitive"}getDefaults(){return Object.assign(super.getDefaults(),{mode:su.Mode.TRIANGLES,material:null,indices:null,attributes:new Ue,targets:new Ee})}getIndices(){return this.getRef("indices")}setIndices(e){return this.setRef("indices",e,{usage:"ELEMENT_ARRAY_BUFFER"})}getAttribute(e){return this.getRefMap("attributes",e)}setAttribute(e,s){return this.setRefMap("attributes",e,s,{usage:"ARRAY_BUFFER"})}listAttributes(){return this.listRefMapValues("attributes")}listSemantics(){return this.listRefMapKeys("attributes")}getMaterial(){return this.getRef("material")}setMaterial(e){return this.setRef("material",e)}getMode(){return this.get("mode")}setMode(e){return this.set("mode",e)}listTargets(){return this.listRefs("targets")}addTarget(e){return this.addRef("targets",e)}removeTarget(e){return this.removeRef("targets",e)}},xy=class extends ko{init(){this.propertyType="PrimitiveTarget"}getDefaults(){return Object.assign(super.getDefaults(),{attributes:new Ue})}getAttribute(t){return this.getRefMap("attributes",t)}setAttribute(t,e){return this.setRefMap("attributes",t,e,{usage:"ARRAY_BUFFER"})}listAttributes(){return this.listRefMapValues("attributes")}listSemantics(){return this.listRefMapKeys("attributes")}},ru=class extends Ze{init(){this.propertyType="Scene"}getDefaults(){return Object.assign(super.getDefaults(),{children:new Ee})}copy(t,e=$t){if(e===$t)throw new Error("Scene cannot be copied.");return super.copy(t,e)}addChild(t){let e=t.getParentNode();return e&&e.removeChild(t),this.addRef("children",t)}removeChild(t){return this.removeRef("children",t)}listChildren(){return this.listRefs("children")}traverse(t){for(let e of this.listChildren())e.traverse(t);return this}},nu=class extends Ze{init(){this.propertyType="Skin"}getDefaults(){return Object.assign(super.getDefaults(),{skeleton:null,inverseBindMatrices:null,joints:new Ee})}getSkeleton(){return this.getRef("skeleton")}setSkeleton(t){return this.setRef("skeleton",t)}getInverseBindMatrices(){return this.getRef("inverseBindMatrices")}setInverseBindMatrices(t){return this.setRef("inverseBindMatrices",t,{usage:"INVERSE_BIND_MATRICES"})}addJoint(t){return this.addRef("joints",t)}removeJoint(t){return this.removeRef("joints",t)}listJoints(){return this.listRefs("joints")}},au=class extends Ze{init(){this.propertyType="Texture"}getDefaults(){return Object.assign(super.getDefaults(),{image:null,mimeType:"",uri:""})}getMimeType(){return this.get("mimeType")||Tt.extensionToMimeType(Gs.extension(this.get("uri")))}setMimeType(t){return this.set("mimeType",t)}getURI(){return this.get("uri")}setURI(t){this.set("uri",t);let e=Tt.extensionToMimeType(Gs.extension(t));return e&&this.set("mimeType",e),this}getImage(){return this.get("image")}setImage(t){return this.set("image",ne.assertView(t))}getSize(){let t=this.get("image");return t?Tt.getSize(t,this.getMimeType()):null}},Eo=class extends Ze{_extensions=new Set;init(){this.propertyType="Root"}getDefaults(){return Object.assign(super.getDefaults(),{asset:{generator:`glTF-Transform ${Gd}`,version:"2.0"},defaultScene:null,accessors:new Ee,animations:new Ee,buffers:new Ee,cameras:new Ee,materials:new Ee,meshes:new Ee,nodes:new Ee,scenes:new Ee,skins:new Ee,textures:new Ee})}constructor(t){super(t),t.addEventListener("node:create",e=>{this._addChildOfRoot(e.target)})}clone(){throw new Error("Root cannot be cloned.")}copy(t,e=$t){if(e===$t)throw new Error("Root cannot be copied.");this.set("asset",{...t.get("asset")}),this.setName(t.getName()),this.setExtras({...t.getExtras()}),this.setDefaultScene(t.getDefaultScene()?e(t.getDefaultScene()):null);for(let s of t.listRefMapKeys("extensions")){let r=t.getExtension(s);this.setExtension(s,e(r))}return this}_addChildOfRoot(t){return t instanceof ru?this.addRef("scenes",t):t instanceof tu?this.addRef("nodes",t):t instanceof Yn?this.addRef("cameras",t):t instanceof nu?this.addRef("skins",t):t instanceof eu?this.addRef("meshes",t):t instanceof qn?this.addRef("materials",t):t instanceof au?this.addRef("textures",t):t instanceof $d?this.addRef("animations",t):t instanceof Q?this.addRef("accessors",t):t instanceof Jd&&this.addRef("buffers",t),this}getAsset(){return this.get("asset")}listExtensionsUsed(){return Array.from(this._extensions)}listExtensionsRequired(){return this.listExtensionsUsed().filter(t=>t.isRequired())}_enableExtension(t){return this._extensions.add(t),this}_disableExtension(t){return this._extensions.delete(t),this}listScenes(){return this.listRefs("scenes")}setDefaultScene(t){return this.setRef("defaultScene",t)}getDefaultScene(){return this.getRef("defaultScene")}listNodes(){return this.listRefs("nodes")}listCameras(){return this.listRefs("cameras")}listSkins(){return this.listRefs("skins")}listMeshes(){return this.listRefs("meshes")}listMaterials(){return this.listRefs("materials")}listTextures(){return this.listRefs("textures")}listAnimations(){return this.listRefs("animations")}listAccessors(){return this.listRefs("accessors")}listBuffers(){return this.listRefs("buffers")}},wy=class Mo{_graph=new go;_root=new Eo(this._graph);_logger=Xn.DEFAULT_INSTANCE;static _GRAPH_DOCUMENTS=new WeakMap;static fromGraph(e){return Mo._GRAPH_DOCUMENTS.get(e)||null}constructor(){Mo._GRAPH_DOCUMENTS.set(this._graph,this)}getRoot(){return this._root}getGraph(){return this._graph}getLogger(){return this._logger}setLogger(e){return this._logger=e,this}clone(){throw new Error("Use 'cloneDocument(source)' from '@gltf-transform/functions'.")}merge(e){throw new Error("Use 'mergeDocuments(target, source)' from '@gltf-transform/functions'.")}async transform(...e){let s=e.map(r=>r.name);for(let r of e)await r(this,{stack:s});return this}hasExtension(e){return this.getRoot().listExtensionsUsed().some(s=>s.extensionName===e)}createExtension(e){let s=e.EXTENSION_NAME;return this.getRoot().listExtensionsUsed().find(r=>r.extensionName===s)||new e(this)}disposeExtension(e){let s=this.getRoot().listExtensionsUsed().find(r=>r.extensionName===e);s&&s.dispose()}createScene(e=""){return new ru(this._graph,e)}createNode(e=""){return new tu(this._graph,e)}createCamera(e=""){return new Yn(this._graph,e)}createSkin(e=""){return new nu(this._graph,e)}createMesh(e=""){return new eu(this._graph,e)}createPrimitive(){return new Rr(this._graph)}createPrimitiveTarget(e=""){return new xy(this._graph,e)}createMaterial(e=""){return new qn(this._graph,e)}createTexture(e=""){return new au(this._graph,e)}createAnimation(e=""){return new $d(this._graph,e)}createAnimationChannel(e=""){return new So(this._graph,e)}createAnimationSampler(e=""){return new $n(this._graph,e)}createAccessor(e="",s=null){return s||(s=this.getRoot().listBuffers()[0]),new Q(this._graph,e).setBuffer(s)}createBuffer(e=""){return new Jd(this._graph,e)}},ke=class{static EXTENSION_NAME;extensionName="";prereadTypes=[];prewriteTypes=[];readDependencies=[];writeDependencies=[];document;required=!1;properties=new Set;_listener;constructor(t){this.document=t,t.getRoot()._enableExtension(this),this._listener=s=>{let r=s,n=r.target;n instanceof oe&&n.extensionName===this.extensionName&&(r.type==="node:create"&&this._addExtensionProperty(n),r.type==="node:dispose"&&this._removeExtensionProperty(n))};let e=t.getGraph();e.addEventListener("node:create",this._listener),e.addEventListener("node:dispose",this._listener)}dispose(){this.document.getRoot()._disableExtension(this);let t=this.document.getGraph();t.removeEventListener("node:create",this._listener),t.removeEventListener("node:dispose",this._listener);for(let e of this.properties)e.dispose()}static register(){}isRequired(){return this.required}setRequired(t){return this.required=t,this}listProperties(){return Array.from(this.properties)}_addExtensionProperty(t){return this.properties.add(t),this}_removeExtensionProperty(t){return this.properties.delete(t),this}install(t,e){return this}preread(t,e){return this}prewrite(t,e){return this}},My=class{jsonDoc;buffers=[];bufferViews=[];bufferViewBuffers=[];accessors=[];textures=[];textureInfos=new Map;materials=[];meshes=[];cameras=[];nodes=[];skins=[];animations=[];scenes=[];constructor(t){this.jsonDoc=t}setTextureInfo(t,e){this.textureInfos.set(t,e),e.texCoord!==void 0&&t.setTexCoord(e.texCoord),e.extras!==void 0&&t.setExtras(e.extras);let s=this.jsonDoc.json.textures[e.index];if(s.sampler===void 0)return;let r=this.jsonDoc.json.samplers[s.sampler];r.magFilter!==void 0&&t.setMagFilter(r.magFilter),r.minFilter!==void 0&&t.setMinFilter(r.minFilter),r.wrapS!==void 0&&t.setWrapS(r.wrapS),r.wrapT!==void 0&&t.setWrapT(r.wrapT)}},Dd={logger:Xn.DEFAULT_INSTANCE,extensions:[],dependencies:{}},ky=new Set(["Buffer","Texture","Material","Mesh","Primitive","Node","Scene"]),Sy=class{static read(t,e=Dd){let s={...Dd,...e},{json:r}=t,n=new wy().setLogger(s.logger);this.validate(t,s);let a=new My(t),i=r.asset,o=n.getRoot().getAsset();i.copyright&&(o.copyright=i.copyright),i.extras&&(o.extras=i.extras),r.extras!==void 0&&n.getRoot().setExtras({...r.extras});let c=r.extensionsUsed||[],l=r.extensionsRequired||[];s.extensions.sort((p,y)=>p.EXTENSION_NAME>y.EXTENSION_NAME?1:-1);for(let p of s.extensions)if(c.includes(p.EXTENSION_NAME)){let y=n.createExtension(p).setRequired(l.includes(p.EXTENSION_NAME)),v=y.prereadTypes.filter(x=>!ky.has(x));v.length&&s.logger.warn(`Preread hooks for some types (${v.join()}), requested by extension ${y.extensionName}, are unsupported. Please file an issue or a PR.`);for(let x of y.readDependencies)y.install(x,s.dependencies[x])}let d=r.buffers||[];n.getRoot().listExtensionsUsed().filter(p=>p.prereadTypes.includes("Buffer")).forEach(p=>p.preread(a,"Buffer")),a.buffers=d.map(p=>{let y=n.createBuffer(p.name);return p.extras&&y.setExtras(p.extras),p.uri&&p.uri.indexOf("__")!==0&&y.setURI(p.uri),y}),a.bufferViewBuffers=(r.bufferViews||[]).map((p,y)=>{if(!a.bufferViews[y]){let v=t.json.buffers[p.buffer],x=v.uri?t.resources[v.uri]:t.resources[Xt],M=p.byteOffset||0;a.bufferViews[y]=ne.toView(x,M,p.byteLength)}return a.buffers[p.buffer]});let f=r.accessors||[];a.accessors=f.map(p=>{let y=a.bufferViewBuffers[p.bufferView],v=n.createAccessor(p.name,y).setType(p.type);return p.extras&&v.setExtras(p.extras),p.normalized!==void 0&&v.setNormalized(p.normalized),p.bufferView===void 0||v.setArray(Vn(p,a)),v});let h=r.images||[],g=r.textures||[];n.getRoot().listExtensionsUsed().filter(p=>p.prereadTypes.includes("Texture")).forEach(p=>p.preread(a,"Texture")),a.textures=h.map(p=>{let y=n.createTexture(p.name);if(p.extras&&y.setExtras(p.extras),p.bufferView!==void 0){let v=r.bufferViews[p.bufferView],x=t.json.buffers[v.buffer],M=x.uri?t.resources[x.uri]:t.resources[Xt],S=v.byteOffset||0,T=v.byteLength,A=M.slice(S,S+T);y.setImage(A)}else p.uri!==void 0&&(y.setImage(t.resources[p.uri]),p.uri.indexOf("__")!==0&&y.setURI(p.uri));if(p.mimeType!==void 0)y.setMimeType(p.mimeType);else if(p.uri){let v=Gs.extension(p.uri);y.setMimeType(Tt.extensionToMimeType(v))}return y}),n.getRoot().listExtensionsUsed().filter(p=>p.prereadTypes.includes("Material")).forEach(p=>p.preread(a,"Material")),a.materials=(r.materials||[]).map(p=>{let y=n.createMaterial(p.name);p.extras&&y.setExtras(p.extras),p.alphaMode!==void 0&&y.setAlphaMode(p.alphaMode),p.alphaCutoff!==void 0&&y.setAlphaCutoff(p.alphaCutoff),p.doubleSided!==void 0&&y.setDoubleSided(p.doubleSided);let v=p.pbrMetallicRoughness||{};if(v.baseColorFactor!==void 0&&y.setBaseColorFactor(v.baseColorFactor),p.emissiveFactor!==void 0&&y.setEmissiveFactor(p.emissiveFactor),v.metallicFactor!==void 0&&y.setMetallicFactor(v.metallicFactor),v.roughnessFactor!==void 0&&y.setRoughnessFactor(v.roughnessFactor),v.baseColorTexture!==void 0){let x=v.baseColorTexture,M=a.textures[g[x.index].source];y.setBaseColorTexture(M),a.setTextureInfo(y.getBaseColorTextureInfo(),x)}if(p.emissiveTexture!==void 0){let x=p.emissiveTexture,M=a.textures[g[x.index].source];y.setEmissiveTexture(M),a.setTextureInfo(y.getEmissiveTextureInfo(),x)}if(p.normalTexture!==void 0){let x=p.normalTexture,M=a.textures[g[x.index].source];y.setNormalTexture(M),a.setTextureInfo(y.getNormalTextureInfo(),x),p.normalTexture.scale!==void 0&&y.setNormalScale(p.normalTexture.scale)}if(p.occlusionTexture!==void 0){let x=p.occlusionTexture,M=a.textures[g[x.index].source];y.setOcclusionTexture(M),a.setTextureInfo(y.getOcclusionTextureInfo(),x),p.occlusionTexture.strength!==void 0&&y.setOcclusionStrength(p.occlusionTexture.strength)}if(v.metallicRoughnessTexture!==void 0){let x=v.metallicRoughnessTexture,M=a.textures[g[x.index].source];y.setMetallicRoughnessTexture(M),a.setTextureInfo(y.getMetallicRoughnessTextureInfo(),x)}return y}),n.getRoot().listExtensionsUsed().filter(p=>p.prereadTypes.includes("Mesh")).forEach(p=>p.preread(a,"Mesh"));let b=r.meshes||[];n.getRoot().listExtensionsUsed().filter(p=>p.prereadTypes.includes("Primitive")).forEach(p=>p.preread(a,"Primitive")),a.meshes=b.map(p=>{let y=n.createMesh(p.name);return p.extras&&y.setExtras(p.extras),p.weights!==void 0&&y.setWeights(p.weights),(p.primitives||[]).forEach(v=>{let x=n.createPrimitive();v.extras&&x.setExtras(v.extras),v.material!==void 0&&x.setMaterial(a.materials[v.material]),v.mode!==void 0&&x.setMode(v.mode);for(let[S,T]of Object.entries(v.attributes||{}))x.setAttribute(S,a.accessors[T]);v.indices!==void 0&&x.setIndices(a.accessors[v.indices]);let M=p.extras&&p.extras.targetNames||[];(v.targets||[]).forEach((S,T)=>{let A=M[T]||T.toString(),_=n.createPrimitiveTarget(A);for(let[I,R]of Object.entries(S))_.setAttribute(I,a.accessors[R]);x.addTarget(_)}),y.addPrimitive(x)}),y}),a.cameras=(r.cameras||[]).map(p=>{let y=n.createCamera(p.name).setType(p.type);if(p.extras&&y.setExtras(p.extras),p.type===Yn.Type.PERSPECTIVE){let v=p.perspective;y.setYFov(v.yfov),y.setZNear(v.znear),v.zfar!==void 0&&y.setZFar(v.zfar),v.aspectRatio!==void 0&&y.setAspectRatio(v.aspectRatio)}else{let v=p.orthographic;y.setZNear(v.znear).setZFar(v.zfar).setXMag(v.xmag).setYMag(v.ymag)}return y});let u=r.nodes||[];n.getRoot().listExtensionsUsed().filter(p=>p.prereadTypes.includes("Node")).forEach(p=>p.preread(a,"Node")),a.nodes=u.map(p=>{let y=n.createNode(p.name);if(p.extras&&y.setExtras(p.extras),p.translation!==void 0&&y.setTranslation(p.translation),p.rotation!==void 0&&y.setRotation(p.rotation),p.scale!==void 0&&y.setScale(p.scale),p.matrix!==void 0){let v=[0,0,0],x=[0,0,0,1],M=[1,1,1];Re.decompose(p.matrix,v,x,M),y.setTranslation(v),y.setRotation(x),y.setScale(M)}return p.weights!==void 0&&y.setWeights(p.weights),y}),a.skins=(r.skins||[]).map(p=>{let y=n.createSkin(p.name);p.extras&&y.setExtras(p.extras),p.inverseBindMatrices!==void 0&&y.setInverseBindMatrices(a.accessors[p.inverseBindMatrices]),p.skeleton!==void 0&&y.setSkeleton(a.nodes[p.skeleton]);for(let v of p.joints)y.addJoint(a.nodes[v]);return y}),u.map((p,y)=>{let v=a.nodes[y];(p.children||[]).forEach(x=>v.addChild(a.nodes[x])),p.mesh!==void 0&&v.setMesh(a.meshes[p.mesh]),p.camera!==void 0&&v.setCamera(a.cameras[p.camera]),p.skin!==void 0&&v.setSkin(a.skins[p.skin])}),a.animations=(r.animations||[]).map(p=>{let y=n.createAnimation(p.name);p.extras&&y.setExtras(p.extras);let v=(p.samplers||[]).map(x=>{let M=n.createAnimationSampler().setInput(a.accessors[x.input]).setOutput(a.accessors[x.output]).setInterpolation(x.interpolation||$n.Interpolation.LINEAR);return x.extras&&M.setExtras(x.extras),y.addSampler(M),M});return(p.channels||[]).forEach(x=>{let M=n.createAnimationChannel().setSampler(v[x.sampler]).setTargetPath(x.target.path);x.target.node!==void 0&&M.setTargetNode(a.nodes[x.target.node]),x.extras&&M.setExtras(x.extras),y.addChannel(M)}),y});let m=r.scenes||[];return n.getRoot().listExtensionsUsed().filter(p=>p.prereadTypes.includes("Scene")).forEach(p=>p.preread(a,"Scene")),a.scenes=m.map(p=>{let y=n.createScene(p.name);return p.extras&&y.setExtras(p.extras),(p.nodes||[]).map(v=>a.nodes[v]).forEach(v=>y.addChild(v)),y}),r.scene!==void 0&&n.getRoot().setDefaultScene(a.scenes[r.scene]),n.getRoot().listExtensionsUsed().forEach(p=>p.read(a)),f.forEach((p,y)=>{let v=a.accessors[y],x=!!p.sparse,M=!p.bufferView&&!v.getArray();(x||M)&&v.setSparse(!0).setArray(Ty(p,a))}),n}static validate(t,e){let s=t.json;if(s.asset.version!=="2.0")throw new Error(`Unsupported glTF version, "${s.asset.version}".`);if(s.extensionsRequired){for(let r of s.extensionsRequired)if(!e.extensions.find(n=>n.EXTENSION_NAME===r))throw new Error(`Missing required extension, "${r}".`)}if(s.extensionsUsed)for(let r of s.extensionsUsed)e.extensions.find(n=>n.EXTENSION_NAME===r)||e.logger.warn(`Missing optional extension, "${r}".`)}};function Ey(t,e){let s=e.jsonDoc,r=e.bufferViews[t.bufferView],n=s.json.bufferViews[t.bufferView],a=Wn[t.componentType],i=Q.getElementSize(t.type),o=a.BYTES_PER_ELEMENT,c=t.byteOffset||0,l=new a(t.count*i),d=new DataView(r.buffer,r.byteOffset,r.byteLength),f=n.byteStride;for(let h=0;h<t.count;h++)for(let g=0;g<i;g++){let b=c+h*f+g*o,u;switch(t.componentType){case Q.ComponentType.FLOAT:u=d.getFloat32(b,!0);break;case Q.ComponentType.UNSIGNED_INT:u=d.getUint32(b,!0);break;case Q.ComponentType.UNSIGNED_SHORT:u=d.getUint16(b,!0);break;case Q.ComponentType.UNSIGNED_BYTE:u=d.getUint8(b);break;case Q.ComponentType.SHORT:u=d.getInt16(b,!0);break;case Q.ComponentType.BYTE:u=d.getInt8(b);break;case Q.ComponentType.FLOAT16:u=d.getFloat16(b,!0);break;case Q.ComponentType.FLOAT64:u=d.getFloat64(b,!0);break;default:throw new Error(`Unexpected componentType "${t.componentType}".`)}l[h*i+g]=u}return l}function Vn(t,e){let s=e.jsonDoc,r=e.bufferViews[t.bufferView],n=s.json.bufferViews[t.bufferView],a=Wn[t.componentType],i=Q.getElementSize(t.type),o=a.BYTES_PER_ELEMENT,c=i*o;if(n.byteStride!==void 0&&n.byteStride!==c)return Ey(t,e);let l=r.byteOffset+(t.byteOffset||0),d=t.count*i*o;return new a(r.buffer.slice(l,l+d))}function Ty(t,e){let s=Wn[t.componentType],r=Q.getElementSize(t.type),n;t.bufferView!==void 0?n=Vn(t,e):n=new s(t.count*r);let a=t.sparse;if(!a)return n;let i=a.count,o={...t,...a.indices,count:i,type:"SCALAR"},c={...t,...a.values,count:i},l=Vn(o,e),d=Vn(c,e);for(let f=0;f<o.count;f++)for(let h=0;h<r;h++)n[l[f]*r+h]=d[f*r+h];return n}var iu=(function(t){return t[t.ARRAY_BUFFER=34962]="ARRAY_BUFFER",t[t.ELEMENT_ARRAY_BUFFER=34963]="ELEMENT_ARRAY_BUFFER",t})(iu||{}),Wt=class{_doc;jsonDoc;options;static BufferViewTarget=iu;static BufferViewUsage=Y0;static USAGE_TO_TARGET={ARRAY_BUFFER:34962,ELEMENT_ARRAY_BUFFER:34963};accessorIndexMap=new Map;animationIndexMap=new Map;bufferIndexMap=new Map;cameraIndexMap=new Map;skinIndexMap=new Map;materialIndexMap=new Map;meshIndexMap=new Map;nodeIndexMap=new Map;imageIndexMap=new Map;textureDefIndexMap=new Map;textureInfoDefMap=new Map;samplerDefIndexMap=new Map;sceneIndexMap=new Map;imageBufferViews=[];otherBufferViews=new Map;otherBufferViewsIndexMap=new Map;extensionData={};bufferURIGenerator;imageURIGenerator;logger;_accessorUsageMap=new Map;accessorUsageGroupedByParent=new Set(["ARRAY_BUFFER"]);accessorParents=new Map;constructor(t,e,s){this._doc=t,this.jsonDoc=e,this.options=s;let r=t.getRoot(),n=r.listBuffers().length,a=r.listTextures().length;this.bufferURIGenerator=new Ud(n>1,()=>s.basename||"buffer"),this.imageURIGenerator=new Ud(a>1,i=>Ay(t,i)||s.basename||"texture"),this.logger=t.getLogger()}createTextureInfoDef(t,e){let s={magFilter:e.getMagFilter()||void 0,minFilter:e.getMinFilter()||void 0,wrapS:e.getWrapS(),wrapT:e.getWrapT()},r=JSON.stringify(s);this.samplerDefIndexMap.has(r)||(this.samplerDefIndexMap.set(r,this.jsonDoc.json.samplers.length),this.jsonDoc.json.samplers.push(s));let n={source:this.imageIndexMap.get(t),sampler:this.samplerDefIndexMap.get(r)},a=JSON.stringify(n);this.textureDefIndexMap.has(a)||(this.textureDefIndexMap.set(a,this.jsonDoc.json.textures.length),this.jsonDoc.json.textures.push(n));let i={index:this.textureDefIndexMap.get(a)};return e.getTexCoord()!==0&&(i.texCoord=e.getTexCoord()),Object.keys(e.getExtras()).length>0&&(i.extras=e.getExtras()),this.textureInfoDefMap.set(e,i),i}createPropertyDef(t){let e={};return t.getName()&&(e.name=t.getName()),Object.keys(t.getExtras()).length>0&&(e.extras=t.getExtras()),e}createAccessorDef(t){let e=this.createPropertyDef(t);return e.type=t.getType(),e.componentType=t.getComponentType(),e.count=t.getCount(),this._doc.getGraph().listParentEdges(t).some(s=>s.getName()==="attributes"&&s.getAttributes().key==="POSITION"||s.getName()==="input")&&(e.max=t.getMax([]).map(Math.fround),e.min=t.getMin([]).map(Math.fround)),t.getNormalized()&&(e.normalized=t.getNormalized()),e}createImageData(t,e,s){if(this.options.format==="GLB")this.imageBufferViews.push(e),t.bufferView=this.jsonDoc.json.bufferViews.length,this.jsonDoc.json.bufferViews.push({buffer:0,byteOffset:-1,byteLength:e.byteLength});else{let r=Tt.mimeTypeToExtension(s.getMimeType());t.uri=this.imageURIGenerator.createURI(s,r),this.assignResourceURI(t.uri,e,!1)}}assignResourceURI(t,e,s){let r=this.jsonDoc.resources;if(!(t in r)){r[t]=e;return}if(e===r[t]){this.logger.warn(`Duplicate resource URI, "${t}".`);return}let n=`Resource URI "${t}" already assigned to different data.`;if(!s){this.logger.warn(n);return}throw new Error(n)}getAccessorUsage(t){let e=this._accessorUsageMap.get(t);if(e)return e;if(t.getSparse())return"SPARSE";for(let s of this._doc.getGraph().listParentEdges(t)){let{usage:r}=s.getAttributes();if(r)return r;s.getParent().propertyType!=="Root"&&this.logger.warn(`Missing attribute ".usage" on edge, "${s.getName()}".`)}return"OTHER"}addAccessorToUsageGroup(t,e){let s=this._accessorUsageMap.get(t);if(s&&s!==e)throw new Error(`Accessor with usage "${s}" cannot be reused as "${e}".`);return this._accessorUsageMap.set(t,e),this}},Ud=class{multiple;basename;counter={};constructor(t,e){this.multiple=t,this.basename=e}createURI(t,e){if(t.getURI())return t.getURI();if(this.multiple){let s=this.basename(t);return this.counter[s]=this.counter[s]||1,`${s}_${this.counter[s]++}.${e}`}else return`${this.basename(t)}.${e}`}};function Ay(t,e){let s=t.getGraph().listParentEdges(e).find(r=>r.getParent()!==t.getRoot());return s?s.getName().replace(/texture$/i,""):""}var{BufferViewUsage:Kn}=Wt,{UNSIGNED_INT:Iy,UNSIGNED_SHORT:_y,UNSIGNED_BYTE:Ry}=Q.ComponentType,By=new Set(["Accessor","Buffer","Material","Mesh"]),Ny=class{static write(t,e){let s=t.getGraph(),r=t.getRoot(),n={asset:{generator:`glTF-Transform ${Gd}`,...r.getAsset()},extras:{...r.getExtras()}},a={json:n,resources:{}},i=new Wt(t,a,e),o=e.logger||Xn.DEFAULT_INSTANCE,c=new Set(e.extensions.map(u=>u.EXTENSION_NAME)),l=t.getRoot().listExtensionsUsed().filter(u=>c.has(u.extensionName)).sort((u,m)=>u.extensionName>m.extensionName?1:-1),d=t.getRoot().listExtensionsRequired().filter(u=>c.has(u.extensionName)).sort((u,m)=>u.extensionName>m.extensionName?1:-1);l.length<t.getRoot().listExtensionsUsed().length&&o.warn("Some extensions were not registered for I/O, and will not be written.");for(let u of l){let m=u.prewriteTypes.filter(p=>!By.has(p));m.length&&o.warn(`Prewrite hooks for some types (${m.join()}), requested by extension ${u.extensionName}, are unsupported. Please file an issue or a PR.`);for(let p of u.writeDependencies)u.install(p,e.dependencies[p])}function f(u,m,p,y){let v=[],x=0;for(let S of u){let T=i.createAccessorDef(S);T.bufferView=n.bufferViews.length;let A=S.getArray(),_=ne.pad(ne.toView(A));T.byteOffset=x,x+=_.byteLength,v.push(_),i.accessorIndexMap.set(S,n.accessors.length),n.accessors.push(T)}let M={buffer:m,byteOffset:p,byteLength:ne.concat(v).byteLength};return y&&(M.target=y),n.bufferViews.push(M),{buffers:v,byteLength:x}}function h(u,m,p){let y=u[0].getCount(),v=0;for(let A of u){let _=i.createAccessorDef(A);_.bufferView=n.bufferViews.length,_.byteOffset=v;let I=A.getElementSize(),R=A.getComponentSize();v+=ne.padNumber(I*R),i.accessorIndexMap.set(A,n.accessors.length),n.accessors.push(_)}let x=y*v,M=new ArrayBuffer(x),S=new DataView(M);for(let A=0;A<y;A++){let _=0;for(let I of u){let R=I.getElementSize(),N=I.getComponentSize(),B=I.getComponentType(),O=I.getArray();for(let P=0;P<R;P++){let F=A*v+_+P*N,K=O[A*R+P];switch(B){case Q.ComponentType.FLOAT:S.setFloat32(F,K,!0);break;case Q.ComponentType.BYTE:S.setInt8(F,K);break;case Q.ComponentType.SHORT:S.setInt16(F,K,!0);break;case Q.ComponentType.UNSIGNED_BYTE:S.setUint8(F,K);break;case Q.ComponentType.UNSIGNED_SHORT:S.setUint16(F,K,!0);break;case Q.ComponentType.UNSIGNED_INT:S.setUint32(F,K,!0);break;case Q.ComponentType.FLOAT16:S.setFloat16(F,K,!0);break;case Q.ComponentType.FLOAT64:S.setFloat64(F,K,!0);break;default:throw new Error("Unexpected component type: "+B)}}_+=ne.padNumber(R*N)}}let T={buffer:m,byteOffset:p,byteLength:x,byteStride:v,target:Wt.BufferViewTarget.ARRAY_BUFFER};return n.bufferViews.push(T),{byteLength:x,buffers:[new Uint8Array(M)]}}function g(u,m,p){let y=[],v=0,x=new Map,M=-1/0,S=!1;for(let B of u){let O=i.createAccessorDef(B);n.accessors.push(O),i.accessorIndexMap.set(B,n.accessors.length-1);let P=[],F=[],K=[],$=new Array(B.getElementSize()).fill(0);for(let ee=0,ae=B.getCount();ee<ae;ee++)if(B.getElement(ee,K),!Re.eq(K,$,0)){M=Math.max(ee,M),P.push(ee);for(let ue=0;ue<K.length;ue++)F.push(K[ue])}let W=P.length,J={accessorDef:O,count:W};if(x.set(B,J),W===0)continue;W>B.getCount()/2&&(S=!0);let re=Wn[B.getComponentType()];J.indices=P,J.values=new re(F)}if(!Number.isFinite(M))return{buffers:y,byteLength:v};S&&o.warn("Some sparse accessors have >50% non-zero elements, which may increase file size.");let T=M<255?Uint8Array:M<65535?Uint16Array:Uint32Array,A=M<255?Ry:M<65535?_y:Iy,_={buffer:m,byteOffset:p+v,byteLength:0};for(let B of u){let O=x.get(B);if(O.count===0)continue;O.indicesByteOffset=_.byteLength;let P=ne.pad(ne.toView(new T(O.indices)));y.push(P),v+=P.byteLength,_.byteLength+=P.byteLength}n.bufferViews.push(_);let I=n.bufferViews.length-1,R={buffer:m,byteOffset:p+v,byteLength:0};for(let B of u){let O=x.get(B);if(O.count===0)continue;O.valuesByteOffset=R.byteLength;let P=ne.pad(ne.toView(O.values));y.push(P),v+=P.byteLength,R.byteLength+=P.byteLength}n.bufferViews.push(R);let N=n.bufferViews.length-1;for(let B of u){let O=x.get(B);O.count!==0&&(O.accessorDef.sparse={count:O.count,indices:{bufferView:I,byteOffset:O.indicesByteOffset,componentType:A},values:{bufferView:N,byteOffset:O.valuesByteOffset}})}return{buffers:y,byteLength:v}}if(n.accessors=[],n.bufferViews=[],n.samplers=[],n.textures=[],n.images=r.listTextures().map((u,m)=>{let p=i.createPropertyDef(u);u.getMimeType()&&(p.mimeType=u.getMimeType());let y=u.getImage();return y&&i.createImageData(p,y,u),i.imageIndexMap.set(u,m),p}),l.filter(u=>u.prewriteTypes.includes("Accessor")).forEach(u=>u.prewrite(i,"Accessor")),r.listAccessors().forEach(u=>{let m=i.accessorUsageGroupedByParent,p=i.accessorParents;if(i.accessorIndexMap.has(u))return;let y=i.getAccessorUsage(u);if(i.addAccessorToUsageGroup(u,y),m.has(y)){let v=s.listParents(u).find(x=>x.propertyType!=="Root");p.set(u,v)}}),l.filter(u=>u.prewriteTypes.includes("Buffer")).forEach(u=>u.prewrite(i,"Buffer")),(r.listAccessors().length>0||i.otherBufferViews.size>0||r.listTextures().length>0&&e.format==="GLB")&&r.listBuffers().length===0)throw new Error("Buffer required for Document resources, but none was found.");n.buffers=[],r.listBuffers().forEach((u,m)=>{let p=i.createPropertyDef(u),y=i.accessorUsageGroupedByParent,v=u.listParents().filter(I=>I instanceof Q),x=new Set(v.map(I=>i.accessorParents.get(I))),M=new Map(Array.from(x).map((I,R)=>[I,R])),S={};for(let I of v){if(i.accessorIndexMap.has(I))continue;let R=i.getAccessorUsage(I),N=R;if(y.has(R)){let B=i.accessorParents.get(I);N+=`:${M.get(B)}`}S[N]||={usage:R,accessors:[]},S[N].accessors.push(I)}let T=[],A=n.buffers.length,_=0;for(let{usage:I,accessors:R}of Object.values(S))if(I===Kn.ARRAY_BUFFER&&e.vertexLayout==="interleaved"){let N=h(R,A,_);_+=N.byteLength;for(let B of N.buffers)T.push(B)}else if(I===Kn.ARRAY_BUFFER)for(let N of R){let B=h([N],A,_);_+=B.byteLength;for(let O of B.buffers)T.push(O)}else if(I===Kn.SPARSE){let N=g(R,A,_);_+=N.byteLength;for(let B of N.buffers)T.push(B)}else if(I===Kn.ELEMENT_ARRAY_BUFFER){let N=Wt.BufferViewTarget.ELEMENT_ARRAY_BUFFER,B=f(R,A,_,N);_+=B.byteLength;for(let O of B.buffers)T.push(O)}else{let N=f(R,A,_);_+=N.byteLength;for(let B of N.buffers)T.push(B)}if(i.imageBufferViews.length&&m===0){for(let I=0;I<i.imageBufferViews.length;I++)if(n.bufferViews[n.images[I].bufferView].byteOffset=_,_+=i.imageBufferViews[I].byteLength,T.push(i.imageBufferViews[I]),_%8){let R=8-_%8;_+=R,T.push(new Uint8Array(R))}}if(i.otherBufferViews.has(u))for(let I of i.otherBufferViews.get(u))n.bufferViews.push({buffer:A,byteOffset:_,byteLength:I.byteLength}),i.otherBufferViewsIndexMap.set(I,n.bufferViews.length-1),_+=I.byteLength,T.push(I);if(_){let I;e.format==="GLB"?I=Xt:(I=i.bufferURIGenerator.createURI(u,"bin"),p.uri=I),p.byteLength=_,i.assignResourceURI(I,ne.concat(T),!0)}n.buffers.push(p),i.bufferIndexMap.set(u,m)}),r.listAccessors().find(u=>!u.getBuffer())&&o.warn("Skipped writing one or more Accessors: no Buffer assigned."),l.filter(u=>u.prewriteTypes.includes("Material")).forEach(u=>u.prewrite(i,"Material")),n.materials=r.listMaterials().map((u,m)=>{let p=i.createPropertyDef(u);if(u.getAlphaMode()!==qn.AlphaMode.OPAQUE&&(p.alphaMode=u.getAlphaMode()),u.getAlphaMode()===qn.AlphaMode.MASK&&(p.alphaCutoff=u.getAlphaCutoff()),u.getDoubleSided()&&(p.doubleSided=!0),p.pbrMetallicRoughness={},Re.eq(u.getBaseColorFactor(),[1,1,1,1])||(p.pbrMetallicRoughness.baseColorFactor=u.getBaseColorFactor()),Re.eq(u.getEmissiveFactor(),[0,0,0])||(p.emissiveFactor=u.getEmissiveFactor()),u.getRoughnessFactor()!==1&&(p.pbrMetallicRoughness.roughnessFactor=u.getRoughnessFactor()),u.getMetallicFactor()!==1&&(p.pbrMetallicRoughness.metallicFactor=u.getMetallicFactor()),u.getBaseColorTexture()){let y=u.getBaseColorTexture(),v=u.getBaseColorTextureInfo();p.pbrMetallicRoughness.baseColorTexture=i.createTextureInfoDef(y,v)}if(u.getEmissiveTexture()){let y=u.getEmissiveTexture(),v=u.getEmissiveTextureInfo();p.emissiveTexture=i.createTextureInfoDef(y,v)}if(u.getNormalTexture()){let y=u.getNormalTexture(),v=u.getNormalTextureInfo(),x=i.createTextureInfoDef(y,v);u.getNormalScale()!==1&&(x.scale=u.getNormalScale()),p.normalTexture=x}if(u.getOcclusionTexture()){let y=u.getOcclusionTexture(),v=u.getOcclusionTextureInfo(),x=i.createTextureInfoDef(y,v);u.getOcclusionStrength()!==1&&(x.strength=u.getOcclusionStrength()),p.occlusionTexture=x}if(u.getMetallicRoughnessTexture()){let y=u.getMetallicRoughnessTexture(),v=u.getMetallicRoughnessTextureInfo();p.pbrMetallicRoughness.metallicRoughnessTexture=i.createTextureInfoDef(y,v)}return i.materialIndexMap.set(u,m),p}),l.filter(u=>u.prewriteTypes.includes("Mesh")).forEach(u=>u.prewrite(i,"Mesh")),n.meshes=r.listMeshes().map((u,m)=>{let p=i.createPropertyDef(u),y=null;return p.primitives=u.listPrimitives().map(v=>{let x={attributes:{}};x.mode=v.getMode();let M=v.getMaterial();M&&(x.material=i.materialIndexMap.get(M)),Object.keys(v.getExtras()).length&&(x.extras=v.getExtras());let S=v.getIndices();S&&(x.indices=i.accessorIndexMap.get(S));for(let T of v.listSemantics())x.attributes[T]=i.accessorIndexMap.get(v.getAttribute(T));for(let T of v.listTargets()){let A={};for(let _ of T.listSemantics())A[_]=i.accessorIndexMap.get(T.getAttribute(_));x.targets=x.targets||[],x.targets.push(A)}return v.listTargets().length&&!y&&(y=v.listTargets().map(T=>T.getName())),x}),u.getWeights().length&&(p.weights=u.getWeights()),y&&(p.extras=p.extras||{},p.extras.targetNames=y),i.meshIndexMap.set(u,m),p}),n.cameras=r.listCameras().map((u,m)=>{let p=i.createPropertyDef(u);if(p.type=u.getType(),p.type===Yn.Type.PERSPECTIVE){p.perspective={znear:u.getZNear(),zfar:u.getZFar(),yfov:u.getYFov()};let y=u.getAspectRatio();y!==null&&(p.perspective.aspectRatio=y)}else p.orthographic={znear:u.getZNear(),zfar:u.getZFar(),xmag:u.getXMag(),ymag:u.getYMag()};return i.cameraIndexMap.set(u,m),p}),n.nodes=r.listNodes().map((u,m)=>{let p=i.createPropertyDef(u);return Re.eq(u.getTranslation(),[0,0,0])||(p.translation=u.getTranslation()),Re.eq(u.getRotation(),[0,0,0,1])||(p.rotation=u.getRotation()),Re.eq(u.getScale(),[1,1,1])||(p.scale=u.getScale()),u.getWeights().length&&(p.weights=u.getWeights()),i.nodeIndexMap.set(u,m),p}),n.skins=r.listSkins().map((u,m)=>{let p=i.createPropertyDef(u),y=u.getInverseBindMatrices();y&&(p.inverseBindMatrices=i.accessorIndexMap.get(y));let v=u.getSkeleton();return v&&(p.skeleton=i.nodeIndexMap.get(v)),p.joints=u.listJoints().map(x=>i.nodeIndexMap.get(x)),i.skinIndexMap.set(u,m),p}),r.listNodes().forEach((u,m)=>{let p=n.nodes[m],y=u.getMesh();y&&(p.mesh=i.meshIndexMap.get(y));let v=u.getCamera();v&&(p.camera=i.cameraIndexMap.get(v));let x=u.getSkin();x&&(p.skin=i.skinIndexMap.get(x)),u.listChildren().length>0&&(p.children=u.listChildren().map(M=>i.nodeIndexMap.get(M)))}),n.animations=r.listAnimations().map((u,m)=>{let p=i.createPropertyDef(u),y=new Map;return p.samplers=u.listSamplers().map((v,x)=>{let M=i.createPropertyDef(v);return M.input=i.accessorIndexMap.get(v.getInput()),M.output=i.accessorIndexMap.get(v.getOutput()),M.interpolation=v.getInterpolation(),y.set(v,x),M}),p.channels=u.listChannels().map(v=>{let x=i.createPropertyDef(v);return x.sampler=y.get(v.getSampler()),x.target={node:i.nodeIndexMap.get(v.getTargetNode()),path:v.getTargetPath()},x}),i.animationIndexMap.set(u,m),p}),n.scenes=r.listScenes().map((u,m)=>{let p=i.createPropertyDef(u);return p.nodes=u.listChildren().map(y=>i.nodeIndexMap.get(y)),i.sceneIndexMap.set(u,m),p});let b=r.getDefaultScene();return b&&(n.scene=r.listScenes().indexOf(b)),n.extensionsUsed=l.map(u=>u.extensionName),n.extensionsRequired=d.map(u=>u.extensionName),l.forEach(u=>u.write(i)),Cy(n),a}};function Cy(t){let e=[];for(let s in t){let r=t[s];(Array.isArray(r)&&r.length===0||r===null||r===""||r&&typeof r=="object"&&Object.keys(r).length===0)&&e.push(s)}for(let s of e)delete t[s]}var Oy=class{_logger=Xn.DEFAULT_INSTANCE;_extensions=new Set;_dependencies={};_vertexLayout="interleaved";_strictResources=!0;lastReadBytes=0;lastWriteBytes=0;setLogger(t){return this._logger=t,this}registerExtensions(t){for(let e of t)this._extensions.add(e),e.register();return this}registerDependencies(t){return Object.assign(this._dependencies,t),this}setVertexLayout(t){return this._vertexLayout=t,this}setStrictResources(t){return this._strictResources=t,this}async read(t){return await this.readJSON(await this.readAsJSON(t))}async readAsJSON(t){let e=await this.readURI(t,"view");this.lastReadBytes=e.byteLength;let s=zd(e)?this._binaryToJSON(e):{json:JSON.parse(ne.decodeText(e)),resources:{}};return await this._readResourcesExternal(s,this.dirname(t)),this._readResourcesInternal(s),s}async readJSON(t){return t=this._copyJSON(t),this._readResourcesInternal(t),Sy.read(t,{extensions:Array.from(this._extensions),dependencies:this._dependencies,logger:this._logger})}async binaryToJSON(t){let e=this._binaryToJSON(ne.assertView(t));this._readResourcesInternal(e);let s=e.json;if(s.buffers&&s.buffers.some(r=>Py(e,r)))throw new Error("Cannot resolve external buffers with binaryToJSON().");if(s.images&&s.images.some(r=>Fy(e,r)))throw new Error("Cannot resolve external images with binaryToJSON().");return e}async readBinary(t){return this.readJSON(await this.binaryToJSON(ne.assertView(t)))}async writeJSON(t,e={}){if(e.format==="GLB"&&t.getRoot().listBuffers().length>1)throw new Error("GLB must have 0\u20131 buffers.");return Ny.write(t,{format:e.format||"GLTF",basename:e.basename||"",logger:this._logger,vertexLayout:this._vertexLayout,dependencies:{...this._dependencies},extensions:Array.from(this._extensions)})}async writeBinary(t){let{json:e,resources:s}=await this.writeJSON(t,{format:"GLB"}),r=new Uint32Array([1179937895,2,12]),n=JSON.stringify(e),a=ne.pad(ne.encodeText(n),32),i=ne.toView(new Uint32Array([a.byteLength,1313821514])),o=ne.concat([i,a]);r[r.length-1]+=o.byteLength;let c=Object.values(s)[0];if(!c||!c.byteLength)return ne.concat([ne.toView(r),o]);let l=ne.pad(c,0),d=ne.toView(new Uint32Array([l.byteLength,5130562])),f=ne.concat([d,l]);return r[r.length-1]+=f.byteLength,ne.concat([ne.toView(r),o,f])}async _readResourcesExternal(t,e){let s=t.json.images||[],r=t.json.buffers||[],n=[...s,...r].map(async a=>{let i=a.uri;if(!i||i.match(/data:/))return Promise.resolve();try{t.resources[i]=await this.readURI(this.resolve(e,i),"view"),this.lastReadBytes+=t.resources[i].byteLength}catch(o){if(!this._strictResources&&s.includes(a))this._logger.warn(`Failed to load image URI, "${i}". ${o}`),t.resources[i]=null;else throw o}});await Promise.all(n)}_readResourcesInternal(t){function e(s){if(s.uri){if(s.uri in t.resources){ne.assertView(t.resources[s.uri]);return}if(s.uri.match(/data:/)){let r=`__${gy()}.${Gs.extension(s.uri)}`;t.resources[r]=ne.createBufferFromDataURI(s.uri),s.uri=r}}}(t.json.images||[]).forEach(s=>{if(s.bufferView===void 0&&s.uri===void 0)throw new Error("Missing resource URI or buffer view.");e(s)}),(t.json.buffers||[]).forEach(e)}_copyJSON(t){let{images:e,buffers:s}=t.json;return t={json:{...t.json},resources:{...t.resources}},e&&(t.json.images=e.map(r=>({...r}))),s&&(t.json.buffers=s.map(r=>({...r}))),t}_binaryToJSON(t){if(!zd(t))throw new Error("Invalid glTF 2.0 binary.");let e=new Uint32Array(t.buffer,t.byteOffset+12,2);if(e[1]!==1313821514)throw new Error("Missing required GLB JSON chunk.");let s=20,r=e[0],n=ne.decodeText(ne.toView(t,s,r)),a=JSON.parse(n),i=s+r;if(t.byteLength<=i)return{json:a,resources:{}};let o=new Uint32Array(t.buffer,t.byteOffset+i,2);if(o[1]!==5130562)return{json:a,resources:{}};let c=o[0],l=ne.toView(t,i+8,c);return{json:a,resources:{[Xt]:l}}}};function Py(t,e){return e.uri!==void 0&&!(e.uri in t.resources)}function Fy(t,e){return e.uri!==void 0&&!(e.uri in t.resources)&&e.bufferView===void 0}function zd(t){if(t.byteLength<3*Uint32Array.BYTES_PER_ELEMENT)return!1;let e=new Uint32Array(t.buffer,t.byteOffset,3);return e[0]===1179937895&&e[1]===2}var ou=class extends Oy{_fetchConfig;constructor(t=yo.DEFAULT_INIT){super(),this._fetchConfig=t}async readURI(t,e){let s=await fetch(t,this._fetchConfig);switch(e){case"view":return new Uint8Array(await s.arrayBuffer());case"text":return s.text()}}resolve(t,e){return yo.resolve(t,e)}dirname(t){return yo.dirname(t)}};function Ly(){return{vkFormat:0,typeSize:1,pixelWidth:0,pixelHeight:0,pixelDepth:0,layerCount:0,faceCount:1,levelCount:0,supercompressionScheme:0,levels:[],dataFormatDescriptor:[{vendorId:0,descriptorType:0,versionNumber:2,colorModel:0,colorPrimaries:1,transferFunction:2,flags:0,texelBlockDimension:[0,0,0,0],bytesPlane:[0,0,0,0,0,0,0,0],samples:[]}],keyValue:{},globalData:null}}var As=class{constructor(e,s,r,n){this._dataView=void 0,this._littleEndian=void 0,this._offset=void 0,this._dataView=new DataView(e.buffer,e.byteOffset+s,r),this._littleEndian=n,this._offset=0}_nextUint8(){let e=this._dataView.getUint8(this._offset);return this._offset+=1,e}_nextUint16(){let e=this._dataView.getUint16(this._offset,this._littleEndian);return this._offset+=2,e}_nextUint32(){let e=this._dataView.getUint32(this._offset,this._littleEndian);return this._offset+=4,e}_nextUint64(){let e=this._dataView.getUint32(this._offset,this._littleEndian),s=this._dataView.getUint32(this._offset+4,this._littleEndian),r=e+2**32*s;return this._offset+=8,r}_nextInt32(){let e=this._dataView.getInt32(this._offset,this._littleEndian);return this._offset+=4,e}_nextUint8Array(e){let s=new Uint8Array(this._dataView.buffer,this._dataView.byteOffset+this._offset,e);return this._offset+=e,s}_skip(e){return this._offset+=e,this}_scan(e,s=0){let r=this._offset,n=0;for(;this._dataView.getUint8(this._offset)!==s&&n<e;)n++,this._offset++;return n<e&&this._offset++,new Uint8Array(this._dataView.buffer,this._dataView.byteOffset+r,n)}};var SA=new Uint8Array([0]),et=[171,75,84,88,32,50,48,187,13,10,26,10];function cu(t){return new TextDecoder().decode(t)}function Jn(t){let e=new Uint8Array(t.buffer,t.byteOffset,et.length);if(e[0]!==et[0]||e[1]!==et[1]||e[2]!==et[2]||e[3]!==et[3]||e[4]!==et[4]||e[5]!==et[5]||e[6]!==et[6]||e[7]!==et[7]||e[8]!==et[8]||e[9]!==et[9]||e[10]!==et[10]||e[11]!==et[11])throw new Error("Missing KTX 2.0 identifier.");let s=Ly(),r=17*Uint32Array.BYTES_PER_ELEMENT,n=new As(t,et.length,r,!0);s.vkFormat=n._nextUint32(),s.typeSize=n._nextUint32(),s.pixelWidth=n._nextUint32(),s.pixelHeight=n._nextUint32(),s.pixelDepth=n._nextUint32(),s.layerCount=n._nextUint32(),s.faceCount=n._nextUint32(),s.levelCount=n._nextUint32(),s.supercompressionScheme=n._nextUint32();let a=n._nextUint32(),i=n._nextUint32(),o=n._nextUint32(),c=n._nextUint32(),l=n._nextUint64(),d=n._nextUint64(),f=Math.max(s.levelCount,1)*3*8,h=new As(t,et.length+r,f,!0);for(let L=0,j=Math.max(s.levelCount,1);L<j;L++)s.levels.push({levelData:new Uint8Array(t.buffer,t.byteOffset+h._nextUint64(),h._nextUint64()),uncompressedByteLength:h._nextUint64()});let g=new As(t,a,i,!0);g._skip(4);let b=g._nextUint16(),u=g._nextUint16(),m=g._nextUint16(),p=g._nextUint16(),y=g._nextUint8(),v=g._nextUint8(),x=g._nextUint8(),M=g._nextUint8(),S=[g._nextUint8(),g._nextUint8(),g._nextUint8(),g._nextUint8()],T=[g._nextUint8(),g._nextUint8(),g._nextUint8(),g._nextUint8(),g._nextUint8(),g._nextUint8(),g._nextUint8(),g._nextUint8()],_={vendorId:b,descriptorType:u,versionNumber:m,colorModel:y,colorPrimaries:v,transferFunction:x,flags:M,texelBlockDimension:S,bytesPlane:T,samples:[]},N=(p/4-6)/4;for(let L=0;L<N;L++){let j={bitOffset:g._nextUint16(),bitLength:g._nextUint8(),channelType:g._nextUint8(),samplePosition:[g._nextUint8(),g._nextUint8(),g._nextUint8(),g._nextUint8()],sampleLower:Number.NEGATIVE_INFINITY,sampleUpper:Number.POSITIVE_INFINITY};j.channelType&64?(j.sampleLower=g._nextInt32(),j.sampleUpper=g._nextInt32()):(j.sampleLower=g._nextUint32(),j.sampleUpper=g._nextUint32()),_.samples[L]=j}s.dataFormatDescriptor.length=0,s.dataFormatDescriptor.push(_);let B=new As(t,o,c,!0);for(;B._offset<c;){let L=B._nextUint32(),j=B._scan(L),q=cu(j);if(s.keyValue[q]=B._nextUint8Array(L-j.byteLength-1),q.match(/^ktx/i)){let ye=cu(s.keyValue[q]);s.keyValue[q]=ye.substring(0,ye.lastIndexOf("\0"))}let he=L%4?4-L%4:0;B._skip(he)}if(d<=0)return s;let O=new As(t,l,d,!0),P=O._nextUint16(),F=O._nextUint16(),K=O._nextUint32(),$=O._nextUint32(),W=O._nextUint32(),J=O._nextUint32(),re=[];for(let L=0,j=Math.max(s.levelCount,1);L<j;L++)re.push({imageFlags:O._nextUint32(),rgbSliceByteOffset:O._nextUint32(),rgbSliceByteLength:O._nextUint32(),alphaSliceByteOffset:O._nextUint32(),alphaSliceByteLength:O._nextUint32()});let ee=l+O._offset,ae=ee+K,ue=ae+$,ce=ue+W,be=new Uint8Array(t.buffer,t.byteOffset+ee,K),Pe=new Uint8Array(t.buffer,t.byteOffset+ae,$),Ne=new Uint8Array(t.buffer,t.byteOffset+ue,W),C=new Uint8Array(t.buffer,t.byteOffset+ce,J);return s.globalData={endpointCount:P,selectorCount:F,imageDescs:re,endpointsData:be,selectorsData:Pe,tablesData:Ne,extendedData:C},s}var Yt="EXT_mesh_gpu_instancing",Lt="EXT_mesh_features",nt="EXT_meshopt_compression",se="EXT_structural_metadata",Qn="EXT_texture_webp",Zn="EXT_texture_avif",Ky="KHR_accessor_float16",Vy="KHR_accessor_float64",Fe="KHR_draco_mesh_compression",Ft="KHR_lights_punctual",Jt="KHR_materials_anisotropy",Qt="KHR_materials_clearcoat",Zt="KHR_materials_diffuse_transmission",es="KHR_materials_dispersion",ts="KHR_materials_emissive_strength",ss="KHR_materials_ior",rs="KHR_materials_iridescence",ns="KHR_materials_pbrSpecularGlossiness",as="KHR_materials_sheen",is="KHR_materials_specular",os="KHR_materials_transmission",Ks="KHR_materials_unlit",cs="KHR_materials_volume",lt="KHR_materials_variants",lu="KHR_mesh_primitive_restart",du="KHR_mesh_quantization",ls="KHR_node_visibility",ea="KHR_texture_basisu",ds="KHR_texture_transform",xt="KHR_xmp_json_ld",Hy=class extends oe{static EXTENSION_NAME=Lt;init(){this.extensionName=Lt,this.propertyType="FeatureID",this.parentTypes=["Features"]}getDefaults(){return Object.assign(super.getDefaults(),{nullFeatureId:null,label:"",attribute:null,texture:null,propertyTable:null})}getFeatureCount(){return this.get("featureCount")}setFeatureCount(t){return this.set("featureCount",t)}getNullFeatureID(){return this.get("nullFeatureId")}setNullFeatureID(t){return this.set("nullFeatureId",t)}getLabel(){return this.get("label")}setLabel(t){return this.set("label",t)}getAttribute(){return this.get("attribute")}setAttribute(t){return this.set("attribute",t)}getTexture(){return this.getRef("texture")}setTexture(t){return this.setRef("texture",t)}getPropertyTable(){return this.getRef("propertyTable")}setPropertyTable(t){return this.setRef("propertyTable",t)}},qy=class extends oe{static EXTENSION_NAME=Lt;init(){this.extensionName=Lt,this.propertyType="FeatureIDTexture",this.parentTypes=["FeatureID"]}getDefaults(){let t=new Ie(this.graph,"textureInfo");return t.setMinFilter(Ie.MagFilter.NEAREST),t.setMagFilter(Ie.MagFilter.NEAREST),Object.assign(super.getDefaults(),{channels:[0],texture:null,textureInfo:t})}getChannels(){return this.get("channels")}setChannels(t){return this.set("channels",t)}getTexture(){return this.getRef("texture")}setTexture(t){return this.setRef("texture",t)}getTextureInfo(){return this.getRef("texture")?this.getRef("textureInfo"):null}},Wy=class extends oe{static EXTENSION_NAME=Lt;init(){this.extensionName=Lt,this.propertyType="Features",this.parentTypes=[z.PRIMITIVE]}getDefaults(){return Object.assign(super.getDefaults(),{featureIds:new Ee([])})}listFeatureIDs(){return this.listRefs("featureIds")}addFeatureID(t){return this.addRef("featureIds",t)}removeFeatureID(t){return this.removeRef("featureIds",t)}},Br=Lt,Bo=class extends ke{extensionName=Lt;static EXTENSION_NAME=Lt;createFeatures(){return new Wy(this.document.getGraph())}createFeatureID(){return new Hy(this.document.getGraph())}createFeatureIDTexture(){return new qy(this.document.getGraph())}read(t){return(t.jsonDoc.json.meshes||[]).forEach((e,s)=>{(e.primitives||[]).forEach((r,n)=>{this._readPrimitive(t,s,r,n)})}),this}_readPrimitive(t,e,s,r){if(!s.extensions||!s.extensions[Br])return;let n=this.createFeatures(),a=s.extensions[Br];for(let i of a.featureIds){let o=Xy(this.document,this,t,i);n.addFeatureID(o)}t.meshes[e].listPrimitives()[r].setExtension(Br,n)}write(t){let e=t.jsonDoc.json.meshes;if(!e)return this;for(let s of this.document.getRoot().listMeshes()){let r=e[t.meshIndexMap.get(s)];s.listPrimitives().forEach((n,a)=>{let i=r.primitives[a];this._writePrimitive(t,n,i)})}return this}_writePrimitive(t,e,s){let r=e.getExtension(Br);if(!r)return;let n={featureIds:[]};r.listFeatureIDs().forEach(a=>{n.featureIds.push(Yy(this.document,t,a))}),s.extensions=s.extensions||{},s.extensions[Br]=n}};function Xy(t,e,s,r){let n=e.createFeatureID().setFeatureCount(r.featureCount);r.nullFeatureId!==void 0&&n.setNullFeatureID(r.nullFeatureId),r.label!==void 0&&n.setLabel(r.label),r.attribute!==void 0&&n.setAttribute(r.attribute);let a=r.texture;if(a!==void 0){let i=$y(e,s,a);n.setTexture(i)}if(r.propertyTable!==void 0){let i=t.getRoot().getExtension(se).listPropertyTables();n.setPropertyTable(i[r.propertyTable])}return n}function $y(t,e,s){let r=t.createFeatureIDTexture(),{json:n}=e.jsonDoc;if(s.channels&&r.setChannels(s.channels),s.index!==void 0){let a=n.textures[s.index].source;r.setTexture(e.textures[a]),e.setTextureInfo(r.getTextureInfo(),s)}return r}function Yy(t,e,s){let r=t.getRoot(),n={featureCount:s.getFeatureCount()};if(s.getNullFeatureID()!=null&&(n.nullFeatureId=s.getNullFeatureID()),s.getLabel()&&(n.label=s.getLabel()),s.getAttribute()!=null&&(n.attribute=s.getAttribute()),s.getTexture()){let a=s.getTexture(),i=a.getTexture(),o=a.getTextureInfo();n.texture=e.createTextureInfoDef(i,o);let c=a.getChannels();Re.eq(c,[0])||(n.texture.channels=c)}if(s.getPropertyTable()){let a=r.getExtension(se),i=s.getPropertyTable();n.propertyTable=a.listPropertyTables().indexOf(i)}return n}var Io="INSTANCE_ATTRIBUTE",Jy=class extends oe{static EXTENSION_NAME=Yt;init(){this.extensionName=Yt,this.propertyType="InstancedMesh",this.parentTypes=[z.NODE]}getDefaults(){return Object.assign(super.getDefaults(),{attributes:new Ue})}getAttribute(t){return this.getRefMap("attributes",t)}setAttribute(t,e){return this.setRefMap("attributes",t,e,{usage:Io})}listAttributes(){return this.listRefMapValues("attributes")}listSemantics(){return this.listRefMapKeys("attributes")}},Qy=class extends ke{static EXTENSION_NAME=Yt;extensionName=Yt;prewriteTypes=[z.ACCESSOR];createInstancedMesh(){return new Jy(this.document.getGraph())}read(t){return(t.jsonDoc.json.nodes||[]).forEach((e,s)=>{if(!e.extensions||!e.extensions.EXT_mesh_gpu_instancing)return;let r=e.extensions[Yt],n=this.createInstancedMesh();for(let a in r.attributes)n.setAttribute(a,t.accessors[r.attributes[a]]);t.nodes[s].setExtension(Yt,n)}),this}prewrite(t){t.accessorUsageGroupedByParent.add(Io);for(let e of this.properties)for(let s of e.listAttributes())t.addAccessorToUsageGroup(s,Io);return this}write(t){let e=t.jsonDoc;return this.document.getRoot().listNodes().forEach(s=>{let r=s.getExtension(Yt);if(r){let n=t.nodeIndexMap.get(s),a=e.json.nodes[n],i={attributes:{}};r.listSemantics().forEach(o=>{let c=r.getAttribute(o);i.attributes[o]=t.accessorIndexMap.get(c)}),a.extensions=a.extensions||{},a.extensions[Yt]=i}}),this}},Zy=(function(t){return t.QUANTIZE="quantize",t.FILTER="filter",t})({});function ev(t){return!t.extensions||!t.extensions.EXT_meshopt_compression?!1:!!t.extensions[nt].fallback}var{BYTE:tv,SHORT:uu,FLOAT:sv}=Q.ComponentType,{encodeNormalizedInt:fu,decodeNormalizedInt:_o}=Re;function rv(t,e,s,r){let{filter:n,bits:a}=r,i={array:t.getArray(),byteStride:t.getElementSize()*t.getComponentSize(),componentType:t.getComponentType(),normalized:t.getNormalized()};if(s!=="ATTRIBUTES")return i;if(n!=="NONE"){let o=t.getNormalized()?nv(t):new Float32Array(i.array);switch(n){case"EXPONENTIAL":i.byteStride=t.getElementSize()*4,i.componentType=sv,i.normalized=!1,i.array=e.encodeFilterExp(o,t.getCount(),i.byteStride,a);break;case"OCTAHEDRAL":i.byteStride=a>8?8:4,i.componentType=a>8?uu:tv,i.normalized=!0,o=t.getElementSize()===3?iv(o):o,i.array=e.encodeFilterOct(o,t.getCount(),i.byteStride,a);break;case"QUATERNION":i.byteStride=8,i.componentType=uu,i.normalized=!0,i.array=e.encodeFilterQuat(o,t.getCount(),i.byteStride,a);break;default:throw new Error("Invalid filter.")}i.min=t.getMin([]),i.max=t.getMax([]),t.getNormalized()&&(i.min=i.min.map(c=>_o(c,t.getComponentType())),i.max=i.max.map(c=>_o(c,t.getComponentType()))),i.normalized&&(i.min=i.min.map(c=>fu(c,i.componentType)),i.max=i.max.map(c=>fu(c,i.componentType)))}else i.byteStride%4&&(i.array=av(i.array,t.getElementSize()),i.byteStride=i.array.byteLength/t.getCount());return i}function nv(t){let e=t.getComponentType(),s=t.getArray(),r=new Float32Array(s.length);for(let n=0;n<s.length;n++)r[n]=_o(s[n],e);return r}function av(t,e){let s=ne.padNumber(t.BYTES_PER_ELEMENT*e)/t.BYTES_PER_ELEMENT,r=t.length/e,n=new t.constructor(r*s);for(let a=0;a*e<t.length;a++)for(let i=0;i<e;i++)n[a*s+i]=t[a*e+i];return n}function iv(t){let e=new Float32Array(t.length*4/3);for(let s=0,r=t.length/3;s<r;s++)e[s*4]=t[s*3],e[s*4+1]=t[s*3+1],e[s*4+2]=t[s*3+2];return e}function ov(t,e){return e===Wt.BufferViewUsage.ELEMENT_ARRAY_BUFFER?t.listParents().some(s=>s instanceof Rr&&s.getMode()===Rr.Mode.TRIANGLES)?"TRIANGLES":"INDICES":"ATTRIBUTES"}function cv(t,e){let s=e.getGraph().listParentEdges(t).filter(r=>!(r.getParent()instanceof Eo));for(let r of s){let n=r.getName(),a=r.getAttributes().key||"",i=r.getParent().propertyType===z.PRIMITIVE_TARGET;if(n==="indices")return{filter:"NONE"};if(n==="attributes"){if(a==="POSITION")return{filter:"NONE"};if(a==="TEXCOORD_0")return{filter:"NONE"};if(a.startsWith("JOINTS_"))return{filter:"NONE"};if(a.startsWith("WEIGHTS_"))return{filter:"NONE"};if(a==="NORMAL"||a==="TANGENT")return i?{filter:"NONE"}:{filter:"OCTAHEDRAL",bits:8}}if(n==="output"){let o=_u(t);return o==="rotation"?{filter:"QUATERNION",bits:16}:o==="translation"?{filter:"EXPONENTIAL",bits:12}:o==="scale"?{filter:"EXPONENTIAL",bits:12}:{filter:"NONE"}}if(n==="input")return{filter:"NONE"};if(n==="inverseBindMatrices")return{filter:"NONE"}}return{filter:"NONE"}}function _u(t){for(let e of t.listParents())if(e instanceof $n){for(let s of e.listParents())if(s instanceof So)return s.getTargetPath()}return null}var hu={method:"quantize"},No=class extends ke{extensionName=nt;prereadTypes=[z.BUFFER,z.PRIMITIVE];prewriteTypes=[z.BUFFER,z.ACCESSOR];readDependencies=["meshopt.decoder"];writeDependencies=["meshopt.encoder"];static EXTENSION_NAME=nt;static EncoderMethod=Zy;_decoder=null;_decoderFallbackBufferMap=new Map;_encoder=null;_encoderOptions=hu;_encoderFallbackBuffer=null;_encoderBufferViews={};_encoderBufferViewData={};_encoderBufferViewAccessors={};install(t,e){return t==="meshopt.decoder"&&(this._decoder=e),t==="meshopt.encoder"&&(this._encoder=e),this}setEncoderOptions(t){return this._encoderOptions={...hu,...t},this}preread(t,e){if(!this._decoder){if(!this.isRequired())return this;throw new Error(`[${nt}] Please install extension dependency, "meshopt.decoder".`)}if(!this._decoder.supported){if(!this.isRequired())return this;throw new Error(`[${nt}]: Missing WASM support.`)}return e===z.BUFFER?this._prereadBuffers(t):e===z.PRIMITIVE&&this._prereadPrimitives(t),this}_prereadBuffers(t){let e=t.jsonDoc;(e.json.bufferViews||[]).forEach((s,r)=>{if(!s.extensions||!s.extensions.EXT_meshopt_compression)return;let n=s.extensions[nt],a=n.byteOffset||0,i=n.byteLength||0,o=n.count,c=n.byteStride,l=new Uint8Array(o*c),d=e.json.buffers[n.buffer],f=d.uri?e.resources[d.uri]:e.resources[Xt],h=ne.toView(f,a,i);this._decoder.decodeGltfBuffer(l,o,c,h,n.mode,n.filter),t.bufferViews[r]=l})}_prereadPrimitives(t){let e=t.jsonDoc;(e.json.bufferViews||[]).forEach(s=>{if(!s.extensions||!s.extensions.EXT_meshopt_compression)return;let r=s.extensions[nt],n=t.buffers[r.buffer],a=t.buffers[s.buffer],i=e.json.buffers[s.buffer];ev(i)&&this._decoderFallbackBufferMap.set(a,n)})}read(t){if(!this.isRequired())return this;for(let[e,s]of this._decoderFallbackBufferMap){for(let r of e.listParents())r instanceof Q&&r.swap(e,s);e.dispose()}return this}prewrite(t,e){return e===z.ACCESSOR?this._prewriteAccessors(t):e===z.BUFFER&&this._prewriteBuffers(t),this}_prewriteAccessors(t){let e=t.jsonDoc.json,s=this._encoder,r=this._encoderOptions,n=this.document.getGraph(),a=this.document.createBuffer(),i=this.document.getRoot().listBuffers().indexOf(a),o=1,c=new Map,l=d=>{for(let f of n.listParents(d)){if(f.propertyType===z.ROOT)continue;let h=c.get(d);return h===void 0&&c.set(d,h=o++),h}return-1};this._encoderFallbackBuffer=a,this._encoderBufferViews={},this._encoderBufferViewData={},this._encoderBufferViewAccessors={};for(let d of this.document.getRoot().listAccessors()){if(_u(d)==="weights"||d.getSparse())continue;let f=t.getAccessorUsage(d),h=t.accessorUsageGroupedByParent.has(f)?l(d):null,g=ov(d,f),b=r.method==="filter"?cv(d,this.document):{filter:"NONE"},u=rv(d,s,g,b),{array:m,byteStride:p}=u,y=d.getBuffer();if(!y)throw new Error(`${nt}: Missing buffer for accessor.`);let v=this.document.getRoot().listBuffers().indexOf(y),x=[f,h,g,b.filter,p,v].join(":"),M=this._encoderBufferViews[x],S=this._encoderBufferViewData[x],T=this._encoderBufferViewAccessors[x];(!M||!S)&&(T=this._encoderBufferViewAccessors[x]=[],S=this._encoderBufferViewData[x]=[],M=this._encoderBufferViews[x]={buffer:i,target:Wt.USAGE_TO_TARGET[f],byteOffset:0,byteLength:0,byteStride:f===Wt.BufferViewUsage.ARRAY_BUFFER?p:void 0,extensions:{[nt]:{buffer:v,byteOffset:0,byteLength:0,mode:g,filter:b.filter!=="NONE"?b.filter:void 0,byteStride:p,count:0}}});let A=t.createAccessorDef(d);A.componentType=u.componentType,A.normalized=u.normalized,A.byteOffset=M.byteLength,A.min&&u.min&&(A.min=u.min),A.max&&u.max&&(A.max=u.max),t.accessorIndexMap.set(d,e.accessors.length),e.accessors.push(A),T.push(A),S.push(new Uint8Array(m.buffer,m.byteOffset,m.byteLength)),M.byteLength+=m.byteLength,M.extensions.EXT_meshopt_compression.count+=d.getCount()}}_prewriteBuffers(t){let e=this._encoder;for(let s in this._encoderBufferViews){let r=this._encoderBufferViews[s],n=this._encoderBufferViewData[s],a=this.document.getRoot().listBuffers()[r.extensions[nt].buffer],i=t.otherBufferViews.get(a)||[],{count:o,byteStride:c,mode:l}=r.extensions[nt],d=ne.concat(n),f=e.encodeGltfBuffer(d,o,c,l),h=ne.pad(f);r.extensions[nt].byteLength=f.byteLength,n.length=0,n.push(h),i.push(h),t.otherBufferViews.set(a,i)}}write(t){let e=0;for(let a in this._encoderBufferViews){let i=this._encoderBufferViews[a],o=this._encoderBufferViewData[a][0],c=t.otherBufferViewsIndexMap.get(o),l=this._encoderBufferViewAccessors[a];for(let g of l)g.bufferView=c;let d=t.jsonDoc.json.bufferViews[c],f=d.byteOffset||0;Object.assign(d,i),d.byteOffset=e;let h=d.extensions[nt];h.byteOffset=f,e+=ne.padNumber(i.byteLength)}let s=this._encoderFallbackBuffer,r=t.bufferIndexMap.get(s),n=t.jsonDoc.json.buffers[r];return n.byteLength=e,n.extensions={[nt]:{fallback:!0}},s.dispose(),this}},lv=class extends oe{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="StructuralMetadata",this.parentTypes=[z.ROOT]}getDefaults(){return Object.assign(super.getDefaults(),{schema:null,schemaUri:"",propertyTables:new He,propertyTextures:new He,propertyAttributes:new He})}getSchema(){return this.getRef("schema")}setSchema(t){return this.setRef("schema",t)}getSchemaUri(){return this.get("schemaUri")}setSchemaUri(t){return this.set("schemaUri",t)}listPropertyTables(){return this.listRefs("propertyTables")}addPropertyTable(t){return this.addRef("propertyTables",t)}removePropertyTable(t){return this.removeRef("propertyTables",t)}listPropertyTextures(){return this.listRefs("propertyTextures")}addPropertyTexture(t){return this.addRef("propertyTextures",t)}removePropertyTexture(t){return this.removeRef("propertyTextures",t)}listPropertyAttributes(){return this.listRefs("propertyAttributes")}addPropertyAttribute(t){return this.addRef("propertyAttributes",t)}removePropertyAttribute(t){return this.removeRef("propertyAttributes",t)}},dv=class extends oe{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="Schema",this.parentTypes=["StructuralMetadata"]}getDefaults(){return Object.assign(super.getDefaults(),{description:"",version:"",classes:new Ue,enums:new Ue})}getId(){return this.get("id")}setId(t){return this.set("id",t)}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}getVersion(){return this.get("version")}setVersion(t){return this.set("version",t)}setClass(t,e){return this.setRefMap("classes",t,e)}getClass(t){return this.getRefMap("classes",t)}listClassKeys(){return this.listRefMapKeys("classes")}listClassValues(){return this.listRefMapValues("classes")}setEnum(t,e){return this.setRefMap("enums",t,e)}getEnum(t){return this.getRefMap("enums",t)}listEnumKeys(){return this.listRefMapKeys("enums")}listEnumValues(){return this.listRefMapValues("enums")}},uv=class extends oe{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="Class",this.parentTypes=["Schema"]}getDefaults(){return Object.assign(super.getDefaults(),{description:"",properties:new Ue})}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}setProperty(t,e){return this.setRefMap("properties",t,e)}getProperty(t){return this.getRefMap("properties",t)}listPropertyKeys(){return this.listRefMapKeys("properties")}listPropertyValues(){return this.listRefMapValues("properties")}},fv=class extends oe{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="ClassProperty",this.parentTypes=["Class"]}getDefaults(){return Object.assign(super.getDefaults(),{description:"",componentType:null,enumType:null,array:null,count:null,normalized:null,offset:null,scale:null,max:null,min:null,required:null,noData:null,default:null})}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}getType(){return this.get("type")}setType(t){return this.set("type",t)}getComponentType(){return this.get("componentType")}setComponentType(t){return this.set("componentType",t)}getEnumType(){return this.get("enumType")}setEnumType(t){return this.set("enumType",t)}getArray(){return this.get("array")}setArray(t){return this.set("array",t)}getCount(){return this.get("count")}setCount(t){return this.set("count",t)}getNormalized(){return this.get("normalized")}setNormalized(t){return this.set("normalized",t)}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getMax(){return this.get("max")}setMax(t){return this.set("max",t)}getMin(){return this.get("min")}setMin(t){return this.set("min",t)}getRequired(){return this.get("required")}setRequired(t){return this.set("required",t)}getNoData(){return this.get("noData")}setNoData(t){return this.set("noData",t)}getDefault(){return this.get("default")}setDefault(t){return this.set("default",t)}},hv=class extends oe{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="Enum",this.parentTypes=["Schema"]}getDefaults(){return Object.assign(super.getDefaults(),{description:"",valueType:"UINT16",values:new He})}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}getValueType(){return this.get("valueType")}setValueType(t){return this.set("valueType",t)}listValues(){return this.listRefs("values")}addEnumValue(t){return this.addRef("values",t)}removeEnumValue(t){return this.removeRef("values",t)}},pv=class extends oe{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="EnumValue",this.parentTypes=["Enum"]}getDefaults(){return Object.assign(super.getDefaults(),{description:null})}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}getValue(){return this.get("value")}setValue(t){return this.set("value",t)}},bv=class extends oe{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="PropertyTable",this.parentTypes=["StructuralMetadata"]}getDefaults(){return Object.assign(super.getDefaults(),{properties:new Ue})}getClass(){return this.get("class")}setClass(t){return this.set("class",t)}getCount(){return this.get("count")}setCount(t){return this.set("count",t)}setProperty(t,e){return this.setRefMap("properties",t,e)}getProperty(t){return this.getRefMap("properties",t)}listPropertyKeys(){return this.listRefMapKeys("properties")}listPropertyValues(){return this.listRefMapValues("properties")}},gv=class extends oe{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="PropertyTableProperty",this.parentTypes=["PropertyTable"]}getDefaults(){return Object.assign(super.getDefaults(),{arrayOffsets:null,stringOffsets:null,arrayOffsetType:null,stringOffsetType:null,offset:null,scale:null,max:null,min:null})}getValues(){return this.get("values")}setValues(t){return this.set("values",t)}getArrayOffsets(){return this.get("arrayOffsets")}setArrayOffsets(t){return this.set("arrayOffsets",t)}getStringOffsets(){return this.get("stringOffsets")}setStringOffsets(t){return this.set("stringOffsets",t)}getArrayOffsetType(){return this.get("arrayOffsetType")}setArrayOffsetType(t){return this.set("arrayOffsetType",t)}getStringOffsetType(){return this.get("stringOffsetType")}setStringOffsetType(t){return this.set("stringOffsetType",t)}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getMax(){return this.get("max")}setMax(t){return this.set("max",t)}getMin(){return this.get("min")}setMin(t){return this.set("min",t)}},mv=class extends oe{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="PropertyTexture",this.parentTypes=["StructuralMetadata"]}getDefaults(){return Object.assign(super.getDefaults(),{properties:new Ue})}getClass(){return this.get("class")}setClass(t){return this.set("class",t)}setProperty(t,e){return this.setRefMap("properties",t,e)}getProperty(t){return this.getRefMap("properties",t)}listPropertyKeys(){return this.listRefMapKeys("properties")}listPropertyValues(){return this.listRefMapValues("properties")}},yv=class extends oe{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="PropertyTextureProperty",this.parentTypes=["PropertyTexture"]}getDefaults(){let t=new Ie(this.graph,"textureInfo");return t.setMinFilter(Ie.MagFilter.NEAREST),t.setMagFilter(Ie.MagFilter.NEAREST),Object.assign(super.getDefaults(),{channels:[0],texture:null,textureInfo:t,offset:null,scale:null,max:null,min:null})}getChannels(){return this.get("channels")}setChannels(t){return this.set("channels",t)}getTexture(){return this.getRef("texture")}setTexture(t){return this.setRef("texture",t)}getTextureInfo(){return this.getRef("texture")?this.getRef("textureInfo"):null}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getMax(){return this.get("max")}setMax(t){return this.set("max",t)}getMin(){return this.get("min")}setMin(t){return this.set("min",t)}},vv=class extends oe{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="PropertyAttribute",this.parentTypes=["StructuralMetadata"]}getDefaults(){return Object.assign(super.getDefaults(),{properties:new Ue})}getClass(){return this.get("class")}setClass(t){return this.set("class",t)}setProperty(t,e){return this.setRefMap("properties",t,e)}getProperty(t){return this.getRefMap("properties",t)}listPropertyKeys(){return this.listRefMapKeys("properties")}listPropertyValues(){return this.listRefMapValues("properties")}},xv=class extends oe{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="PropertyAttributeProperty",this.parentTypes=["PropertyAttribute"]}getDefaults(){return Object.assign(super.getDefaults(),{offset:null,scale:null,max:null,min:null})}getAttribute(){return this.get("attribute")}setAttribute(t){return this.set("attribute",t)}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getMax(){return this.get("max")}setMax(t){return this.set("max",t)}getMin(){return this.get("min")}setMin(t){return this.set("min",t)}},wv=class extends oe{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="NodeStructuralMetadata",this.parentTypes=[z.NODE]}getDefaults(){return Object.assign(super.getDefaults(),{class:"",properties:{}})}getClass(){return this.get("class")}setClass(t){return this.set("class",t)}getProperties(){return this.get("properties")}setProperties(t){return this.set("properties",t)}},Mv=class extends oe{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="MeshPrimitiveStructuralMetadata",this.parentTypes=[z.PRIMITIVE]}getDefaults(){return Object.assign(super.getDefaults(),{propertyTextures:new He,propertyAttributes:new He})}listPropertyTextures(){return this.listRefs("propertyTextures")}addPropertyTexture(t){return this.addRef("propertyTextures",t)}removePropertyTexture(t){return this.removeRef("propertyTextures",t)}listPropertyAttributes(){return this.listRefs("propertyAttributes")}addPropertyAttribute(t){return this.addRef("propertyAttributes",t)}removePropertyAttribute(t){return this.removeRef("propertyAttributes",t)}},kv=class extends ke{extensionName=se;static EXTENSION_NAME=se;prewriteTypes=[z.BUFFER];prereadTypes=[z.SCENE];createStructuralMetadata(){return new lv(this.document.getGraph())}createSchema(){return new dv(this.document.getGraph())}createClass(){return new uv(this.document.getGraph())}createClassProperty(){return new fv(this.document.getGraph())}createEnum(){return new hv(this.document.getGraph())}createEnumValue(){return new pv(this.document.getGraph())}createPropertyTable(){return new bv(this.document.getGraph())}createPropertyTableProperty(){return new gv(this.document.getGraph())}createPropertyTexture(){return new mv(this.document.getGraph())}createPropertyTextureProperty(){return new yv(this.document.getGraph())}createPropertyAttribute(){return new vv(this.document.getGraph())}createPropertyAttributeProperty(){return new xv(this.document.getGraph())}createNodeStructuralMetadata(){return new wv(this.document.getGraph())}createMeshPrimitiveStructuralMetadata(){return new Mv(this.document.getGraph())}read(t){return this}preread(t){let e=this.document.getRoot(),{json:s}=t.jsonDoc,r=s.extensions[se],n=Sv(this,t,r);return e.setExtension(se,n),(s.meshes||[]).forEach((a,i)=>{let o=t.meshes[i].listPrimitives();(a.primitives||[]).forEach((c,l)=>{let d=o[l];this._readPrimitive(n,d,c)})}),(s.nodes||[]).forEach((a,i)=>{this._readNode(t.nodes[i],a)}),this}_readPrimitive(t,e,s){if(!s.extensions||!s.extensions.EXT_structural_metadata)return;let r=this.createMeshPrimitiveStructuralMetadata(),n=s.extensions[se],a=t.listPropertyTextures(),i=n.propertyTextures||[];for(let l of i){let d=a[l];r.addPropertyTexture(d)}let o=t.listPropertyAttributes(),c=n.propertyAttributes||[];for(let l of c){let d=o[l];r.addPropertyAttribute(d)}e.setExtension(se,r)}_readNode(t,e){if(!e.extensions||!e.extensions.EXT_structural_metadata)return;let s=e.extensions[se],r=this.createNodeStructuralMetadata().setClass(s.class).setProperties(s.properties);t.setExtension(se,r)}write(t){let e=this.document.getRoot(),s=e.getExtension(se);if(!s)return this;let r=t.jsonDoc.json,n=Fv(t,s);r.extensions=r.extensions||{},r.extensions[se]=n;let a=e.listMeshes(),i=r.meshes;if(i)for(let l of a){let d=i[t.meshIndexMap.get(l)];l.listPrimitives().forEach((f,h)=>{let g=d.primitives[h];this._writePrimitive(s,f,g)})}let o=e.listNodes(),c=r.nodes;if(c)for(let l of o){let d=t.nodeIndexMap.get(l);this._writeNode(l,c[d])}return this}_writePrimitive(t,e,s){let r=e.getExtension(se);if(!r)return;let n=t.listPropertyTextures(),a=t.listPropertyAttributes(),i,o,c=r.listPropertyTextures();if(c.length>0){i=[];for(let f of c){let h=n.indexOf(f);if(h>=0)i.push(h);else throw new Error(`${se}: Invalid property texture in mesh primitive`)}}let l=r.listPropertyAttributes();if(l.length>0){o=[];for(let f of l){let h=a.indexOf(f);if(h>=0)o.push(h);else throw new Error(`${se}: Invalid property attribute in mesh primitive`)}}let d={propertyTextures:i,propertyAttributes:o};s.extensions=s.extensions||{},s.extensions[se]=d}_writeNode(t,e){let s=t.getExtension("EXT_structural_metadata");s&&(e.extensions=e.extensions||{},e.extensions[se]={class:s.getClass(),properties:s.getProperties()})}prewrite(t,e){return e===z.BUFFER&&this._prewriteBuffers(t),this}_prewriteBuffers(t){let e=this.document,s=e.getRoot().getExtension(se);t.jsonDoc.json.bufferViews||=[];for(let r of s.listPropertyTables())for(let n of r.listPropertyValues()){let a=Xv(e,t);a.push(n.getValues());let i=n.getArrayOffsets();i&&a.push(i);let o=n.getStringOffsets();o&&a.push(o)}}};function Sv(t,e,s){let r=t.createStructuralMetadata();if(s.schema!==void 0){let o=Ev(t,s.schema);r.setSchema(o)}else if(s.schemaUri){let o=s.schemaUri;r.setSchemaUri(o)}let n=s.propertyTextures||[];for(let o of n){let c=Rv(t,e,o);r.addPropertyTexture(c)}let a=s.propertyTables||[];for(let o of a){let c=Nv(t,e,o);r.addPropertyTable(c)}let i=s.propertyAttributes||[];for(let o of i){let c=Ov(t,o);r.addPropertyAttribute(c)}return r}function Ev(t,e){let s=t.createSchema().setId(e.id);e.name!==void 0&&s.setName(e.name),e.description!==void 0&&s.setDescription(e.description),e.version!==void 0&&s.setVersion(e.version);let r=e.classes||{};for(let a of Object.keys(r)){let i=r[a];s.setClass(a,Tv(t,i))}let n=e.enums||{};for(let a of Object.keys(n))s.setEnum(a,Iv(t,n[a]));return s}function Tv(t,e){let s=t.createClass();e.name!==void 0&&s.setName(e.name),e.description!==void 0&&s.setDescription(e.description);let r=e.properties||{};for(let n of Object.keys(r)){let a=Av(t,r[n]);s.setProperty(n,a)}return s}function Av(t,e){let s=t.createClassProperty().setType(e.type);return e.name!==void 0&&s.setName(e.name),e.description!==void 0&&s.setDescription(e.description),e.componentType!==void 0&&s.setComponentType(e.componentType),e.enumType!==void 0&&s.setEnumType(e.enumType),e.array!==void 0&&s.setArray(e.array),e.count!==void 0&&s.setCount(e.count),e.normalized!==void 0&&s.setNormalized(e.normalized),e.offset!==void 0&&s.setOffset(e.offset),e.scale!==void 0&&s.setScale(e.scale),e.max!==void 0&&s.setMax(e.max),e.min!==void 0&&s.setMin(e.min),e.required!==void 0&&s.setRequired(e.required),e.noData!==void 0&&s.setNoData(e.noData),e.default!==void 0&&s.setDefault(e.default),s}function Iv(t,e){let s=t.createEnum();e.name!==void 0&&s.setName(e.name),e.description!==void 0&&s.setDescription(e.description),e.valueType!==void 0&&s.setValueType(e.valueType);let r=e.values||{};for(let n of r)s.addEnumValue(_v(t,n));return s}function _v(t,e){let s=t.createEnumValue();return e.name!==void 0&&s.setName(e.name),e.description!==void 0&&s.setDescription(e.description),e.value!==void 0&&s.setValue(e.value),s}function Rv(t,e,s){let r=t.createPropertyTexture();r.setClass(s.class),s.name!==void 0&&r.setName(s.name);let n=s.properties||{};for(let a of Object.keys(n)){let i=Bv(t,e,n[a]);r.setProperty(a,i)}return r}function Bv(t,e,s){let r=t.createPropertyTextureProperty(),n=e.jsonDoc.json.textures||[];s.channels&&r.setChannels(s.channels);let a=n[s.index].source;if(a!==void 0){let i=e.textures[a];r.setTexture(i);let o=r.getTextureInfo();o&&e.setTextureInfo(o,s)}return s.offset!==void 0&&r.setOffset(s.offset),s.scale!==void 0&&r.setScale(s.scale),s.max!==void 0&&r.setMax(s.max),s.min!==void 0&&r.setMin(s.min),r}function Nv(t,e,s){let r=t.createPropertyTable().setClass(s.class).setCount(s.count);s.name!==void 0&&r.setName(s.name);let n=s.properties||{};for(let a of Object.keys(n)){let i=Cv(t,e,n[a]);r.setProperty(a,i)}return r}function Cv(t,e,s){let r=t.createPropertyTableProperty(),n=To(e,s.values);if(r.setValues(n),s.arrayOffsets!==void 0){let a=To(e,s.arrayOffsets);r.setArrayOffsets(a)}if(s.stringOffsets!==void 0){let a=To(e,s.stringOffsets);r.setStringOffsets(a)}return s.arrayOffsetType!==void 0&&r.setArrayOffsetType(s.arrayOffsetType),s.stringOffsetType!==void 0&&r.setStringOffsetType(s.stringOffsetType),s.offset!==void 0&&r.setOffset(s.offset),s.scale!==void 0&&r.setScale(s.scale),s.max!==void 0&&r.setMax(s.max),s.min!==void 0&&r.setMin(s.min),r}function Ov(t,e){let s=t.createPropertyAttribute();s.setClass(e.class),e.name!==void 0&&s.setName(e.name);let r=e.properties||{};for(let n of Object.keys(r)){let a=Pv(t,r[n]);s.setProperty(n,a)}return s}function Pv(t,e){let s=t.createPropertyAttributeProperty();return s.setAttribute(e.attribute),e.offset!==void 0&&s.setOffset(e.offset),e.scale!==void 0&&s.setScale(e.scale),e.max!==void 0&&s.setMax(e.max),e.min!==void 0&&s.setMin(e.min),s}function Fv(t,e){let s={},r=e.getSchema();r&&(s.schema=Lv(r));let n=e.getSchemaUri();n&&(s.schemaUri=n);let a=e.listPropertyTables();if(a.length>0){let c=[];for(let l of a){let d=Gv(t,l);c.push(d)}s.propertyTables=c}let i=e.listPropertyTextures();if(i.length>0){let c=[];for(let l of i){let d=qv(t,l);c.push(d)}s.propertyTextures=c}let o=e.listPropertyAttributes();if(o.length>0){let c=[];for(let l of o){let d=Vv(l);c.push(d)}s.propertyAttributes=c}return s}function Lv(t){let e={id:t.getId()},s=t.listClassKeys();if(s.length>0){e.classes={};for(let n of s){let a=jv(t.getClass(n));e.classes[n]=a}}let r=t.listEnumKeys();if(r.length>0){e.enums={};for(let n of r){let a=Uv(t.getEnum(n));e.enums[n]=a}}return t.getName()&&(e.name=t.getName()),t.getDescription()&&(e.description=t.getDescription()),t.getVersion()&&(e.version=t.getVersion()),e}function jv(t){let e={},s=t.listPropertyKeys();if(s.length>0){e.properties={};for(let r of s){let n=t.getProperty(r);e.properties[r]=Dv(n)}}return t.getName()&&(e.name=t.getName()),t.getDescription()&&(e.description=t.getDescription()),e}function Dv(t){let e={type:t.getType()};return t.getArray()&&(e.array=t.getArray()),t.getNormalized()&&(e.normalized=t.getNormalized()),t.getRequired()&&(e.required=t.getRequired()),t.getName()&&(e.name=t.getName()),t.getDescription()&&(e.description=t.getDescription()),t.getComponentType()!=null&&(e.componentType=t.getComponentType()),t.getEnumType()!=null&&(e.enumType=t.getEnumType()),t.getCount()!=null&&(e.count=t.getCount()),t.getOffset()!=null&&(e.offset=t.getOffset()),t.getScale()!=null&&(e.scale=t.getScale()),t.getMax()!=null&&(e.max=t.getMax()),t.getMin()!=null&&(e.min=t.getMin()),t.getNoData()!=null&&(e.noData=t.getNoData()),t.getDefault()!=null&&(e.default=t.getDefault()),e}function Uv(t){let e={values:t.listValues().map(zv)};return t.getName()&&(e.name=t.getName()),t.getDescription()&&(e.description=t.getDescription()),t.getValueType()!=="UINT16"&&(e.valueType=t.getValueType()),e}function zv(t){let e={name:t.getName(),value:t.getValue()};return t.getDescription()&&(e.description=t.getDescription()),e}function Gv(t,e){let s={class:e.getClass(),count:e.getCount()};e.getName()&&(s.name=e.getName());let r=e.listPropertyKeys();if(r.length>0){s.properties={};for(let n of r){let a=Kv(t,e.getProperty(n));s.properties[n]=a}}return s}function Kv(t,e){let s=e.getValues(),r={values:t.otherBufferViewsIndexMap.get(s)};if(e.getArrayOffsets()){let n=e.getArrayOffsets();r.arrayOffsets=t.otherBufferViewsIndexMap.get(n)}if(e.getStringOffsets()){let n=e.getStringOffsets();r.stringOffsets=t.otherBufferViewsIndexMap.get(n)}return e.getArrayOffsetType()!=null&&(r.arrayOffsetType=e.getArrayOffsetType()),e.getStringOffsetType()!=null&&(r.stringOffsetType=e.getStringOffsetType()),e.getOffset()!=null&&(r.offset=e.getOffset()),e.getScale()!=null&&(r.scale=e.getScale()),e.getMax()!=null&&(r.max=e.getMax()),e.getMin()!=null&&(r.min=e.getMin()),r}function Vv(t){let e={class:t.getClass()};t.getName()&&(e.name=t.getName());let s=t.listPropertyKeys();if(s.length>0){e.properties={};for(let r of s){let n=Hv(t.getProperty(r));e.properties[r]=n}}return e}function Hv(t){let e={attribute:t.getAttribute()};return t.getOffset()!=null&&(e.offset=t.getOffset()),t.getScale()!=null&&(e.scale=t.getScale()),t.getMax()!=null&&(e.max=t.getMax()),t.getMin()!=null&&(e.min=t.getMin()),e}function qv(t,e){let s={class:e.getClass()};e.getName()&&(s.name=e.getName());let r=e.listPropertyKeys();if(r.length>0){s.properties={};for(let n of r){let a=Wv(t,e.getProperty(n));s.properties[n]=a}}return s}function Wv(t,e){let s=e.getTexture(),r=e.getTextureInfo(),n=e.getChannels(),a=t.createTextureInfoDef(s,r);return Re.eq(n,[0])||(a.channels=n),e.getOffset()!=null&&(a.offset=e.getOffset()),e.getScale()!=null&&(a.scale=e.getScale()),e.getMax()!=null&&(a.max=e.getMax()),e.getMin()!=null&&(a.min=e.getMin()),a}function To(t,e){let s=t.jsonDoc,r=s.json.buffers||[],n=(s.json.bufferViews||[])[e],a=r[n.buffer],i=a.uri?s.resources[a.uri]:s.resources[Xt],o=n.byteOffset||0,c=n.byteLength;return i.slice(o,o+c)}function Xv(t,e){let s=t.getRoot().listBuffers()[0],r=e.otherBufferViews.get(s);return r||(r=[],e.otherBufferViews.set(s,r)),r}var $v=class{match(t){return t.length>=12&&ne.decodeText(t.slice(4,12))==="ftypavif"}getSize(t){if(!this.match(t))return null;let e=new DataView(t.buffer,t.byteOffset,t.byteLength),s=pu(e,0);if(!s)return null;let r=s.end;for(;s=pu(e,r);)if(s.type==="meta")r=s.start+4;else if(s.type==="iprp"||s.type==="ipco")r=s.start;else{if(s.type==="ispe")return[e.getUint32(s.start+4),e.getUint32(s.start+8)];if(s.type==="mdat")break;r=s.end}return null}getChannels(t){return 4}},Yv=class extends ke{extensionName=Zn;prereadTypes=[z.TEXTURE];static EXTENSION_NAME=Zn;static register(){Tt.registerFormat("image/avif",new $v)}preread(t){return(t.jsonDoc.json.textures||[]).forEach(e=>{e.extensions&&e.extensions.EXT_texture_avif&&(e.source=e.extensions[Zn].source)}),this}read(t){return this}write(t){let e=t.jsonDoc;return this.document.getRoot().listTextures().forEach(s=>{if(s.getMimeType()==="image/avif"){let r=t.imageIndexMap.get(s);(e.json.textures||[]).forEach(n=>{n.source===r&&(n.extensions=n.extensions||{},n.extensions[Zn]={source:n.source},delete n.source)})}}),this}};function pu(t,e){if(t.byteLength<4+e)return null;let s=t.getUint32(e);return t.byteLength<s+e||s<8?null:{type:ne.decodeText(new Uint8Array(t.buffer,t.byteOffset+e+4,4)),start:e+8,end:e+s}}var Jv=class{match(t){return t.length>=12&&t[8]===87&&t[9]===69&&t[10]===66&&t[11]===80}getSize(t){let e=ne.decodeText(t.slice(0,4)),s=ne.decodeText(t.slice(8,12));if(e!=="RIFF"||s!=="WEBP")return null;let r=new DataView(t.buffer,t.byteOffset),n=12;for(;n<r.byteLength;){let a=ne.decodeText(new Uint8Array([r.getUint8(n),r.getUint8(n+1),r.getUint8(n+2),r.getUint8(n+3)])),i=r.getUint32(n+4,!0);if(a==="VP8 ")return[r.getInt16(n+14,!0)&16383,r.getInt16(n+16,!0)&16383];if(a==="VP8L"){let o=r.getUint8(n+9),c=r.getUint8(n+10),l=r.getUint8(n+11),d=r.getUint8(n+12);return[1+((c&63)<<8|o),1+((d&15)<<10|l<<2|(c&192)>>6)]}n+=8+i+i%2}return null}getChannels(t){return 4}},Qv=class extends ke{extensionName=Qn;prereadTypes=[z.TEXTURE];static EXTENSION_NAME=Qn;static register(){Tt.registerFormat("image/webp",new Jv)}preread(t){return(t.jsonDoc.json.textures||[]).forEach(e=>{e.extensions&&e.extensions.EXT_texture_webp&&(e.source=e.extensions[Qn].source)}),this}read(t){return this}write(t){let e=t.jsonDoc;return this.document.getRoot().listTextures().forEach(s=>{if(s.getMimeType()==="image/webp"){let r=t.imageIndexMap.get(s);(e.json.textures||[]).forEach(n=>{n.source===r&&(n.extensions=n.extensions||{},n.extensions[Qn]={source:n.source},delete n.source)})}}),this}},bu=Ky,Zv=class extends ke{extensionName=bu;static EXTENSION_NAME=bu;read(t){return this}write(t){return this}},gu=Vy,ex=class extends ke{extensionName=gu;static EXTENSION_NAME=gu;read(t){return this}write(t){return this}},Ge,Ru,Bu;function tx(t,e){let s=new Ge.DecoderBuffer;try{if(s.Init(e,e.length),t.GetEncodedGeometryType(s)!==Ge.TRIANGULAR_MESH)throw new Error(`[${Fe}] Unknown geometry type.`);let r=new Ge.Mesh;if(!t.DecodeBufferToMesh(s,r).ok()||r.ptr===0)throw new Error(`[${Fe}] Decoding failure.`);return r}finally{Ge.destroy(s)}}function sx(t,e){let s=e.num_faces()*3,r,n;if(e.num_points()<=65534){let a=s*Uint16Array.BYTES_PER_ELEMENT;r=Ge._malloc(a),t.GetTrianglesUInt16Array(e,a,r),n=new Uint16Array(Ge.HEAPU16.buffer,r,s).slice()}else{let a=s*Uint32Array.BYTES_PER_ELEMENT;r=Ge._malloc(a),t.GetTrianglesUInt32Array(e,a,r),n=new Uint32Array(Ge.HEAPU32.buffer,r,s).slice()}return Ge._free(r),n}function rx(t,e,s,r){let n=Bu[r.componentType],a=Ru[r.componentType],i=s.num_components(),o=e.num_points()*i,c=o*a.BYTES_PER_ELEMENT,l=Ge._malloc(c);t.GetAttributeDataArrayForAllPoints(e,s,n,c,l);let d=new a(Ge.HEAPF32.buffer,l,o).slice();return Ge._free(l),d}function nx(t){Ge=t,Ru={[Q.ComponentType.FLOAT]:Float32Array,[Q.ComponentType.UNSIGNED_INT]:Uint32Array,[Q.ComponentType.UNSIGNED_SHORT]:Uint16Array,[Q.ComponentType.UNSIGNED_BYTE]:Uint8Array,[Q.ComponentType.SHORT]:Int16Array,[Q.ComponentType.BYTE]:Int8Array},Bu={[Q.ComponentType.FLOAT]:Ge.DT_FLOAT32,[Q.ComponentType.UNSIGNED_INT]:Ge.DT_UINT32,[Q.ComponentType.UNSIGNED_SHORT]:Ge.DT_UINT16,[Q.ComponentType.UNSIGNED_BYTE]:Ge.DT_UINT8,[Q.ComponentType.SHORT]:Ge.DT_INT16,[Q.ComponentType.BYTE]:Ge.DT_INT8}}var ht,ax=(function(t){return t[t.EDGEBREAKER=1]="EDGEBREAKER",t[t.SEQUENTIAL=0]="SEQUENTIAL",t})({}),Nu={POSITION:14,NORMAL:10,COLOR:8,TEX_COORD:12,GENERIC:12},mu={decodeSpeed:5,encodeSpeed:5,method:1,quantizationBits:Nu,quantizationVolume:"mesh"};function ix(t){ht=t}function ox(t,e=mu){let s={...mu,...e};s.quantizationBits={...Nu,...e.quantizationBits};let r=new ht.MeshBuilder,n=new ht.Mesh,a=new ht.ExpertEncoder(n),i={},o=new ht.DracoInt8Array,c=t.listTargets().length>0,l=!1;for(let u of t.listSemantics()){let m=t.getAttribute(u);if(m.getSparse()){l=!0;continue}let p=cx(u),y=lx(r,m.getComponentType(),n,ht[p],m.getCount(),m.getElementSize(),m.getArray());if(y===-1)throw new Error(`Error compressing "${u}" attribute.`);if(i[u]=y,s.quantizationVolume==="mesh"||u!=="POSITION")a.SetAttributeQuantization(y,s.quantizationBits[p]);else if(typeof s.quantizationVolume=="object"){let{quantizationVolume:v}=s,x=Math.max(v.max[0]-v.min[0],v.max[1]-v.min[1],v.max[2]-v.min[2]);a.SetAttributeExplicitQuantization(y,s.quantizationBits[p],m.getElementSize(),v.min,x)}else throw new Error("Invalid quantization volume state.")}let d=t.getIndices();if(!d)throw new Ro("Primitive must have indices.");r.AddFacesToMesh(n,d.getCount()/3,d.getArray()),a.SetSpeedOptions(s.encodeSpeed,s.decodeSpeed),a.SetTrackEncodedProperties(!0),s.method===0||c||l?a.SetEncodingMethod(ht.MESH_SEQUENTIAL_ENCODING):a.SetEncodingMethod(ht.MESH_EDGEBREAKER_ENCODING);let f=a.EncodeToDracoBuffer(!(c||l),o);if(f<=0)throw new Ro("Error applying Draco compression.");let h=new Uint8Array(f);for(let u=0;u<f;++u)h[u]=o.GetValue(u);let g=a.GetNumberOfEncodedPoints(),b=a.GetNumberOfEncodedFaces()*3;return ht.destroy(o),ht.destroy(n),ht.destroy(r),ht.destroy(a),{numVertices:g,numIndices:b,data:h,attributeIDs:i}}function cx(t){return t==="POSITION"?"POSITION":t==="NORMAL"?"NORMAL":t.startsWith("COLOR_")?"COLOR":t.startsWith("TEXCOORD_")?"TEX_COORD":"GENERIC"}function lx(t,e,s,r,n,a,i){switch(e){case Q.ComponentType.UNSIGNED_BYTE:return t.AddUInt8Attribute(s,r,n,a,i);case Q.ComponentType.BYTE:return t.AddInt8Attribute(s,r,n,a,i);case Q.ComponentType.UNSIGNED_SHORT:return t.AddUInt16Attribute(s,r,n,a,i);case Q.ComponentType.SHORT:return t.AddInt16Attribute(s,r,n,a,i);case Q.ComponentType.UNSIGNED_INT:return t.AddUInt32Attribute(s,r,n,a,i);case Q.ComponentType.FLOAT:return t.AddFloatAttribute(s,r,n,a,i);default:throw new Error(`Unexpected component type, "${e}".`)}}var Ro=class extends Error{},dx=class extends ke{extensionName=Fe;prereadTypes=[z.PRIMITIVE];prewriteTypes=[z.ACCESSOR];readDependencies=["draco3d.decoder"];writeDependencies=["draco3d.encoder"];static EXTENSION_NAME=Fe;static EncoderMethod=ax;_decoderModule=null;_encoderModule=null;_encoderOptions={};install(t,e){return t==="draco3d.decoder"&&(this._decoderModule=e,nx(this._decoderModule)),t==="draco3d.encoder"&&(this._encoderModule=e,ix(this._encoderModule)),this}setEncoderOptions(t){return this._encoderOptions=t,this}preread(t){if(!this._decoderModule)throw new Error(`[${Fe}] Please install extension dependency, "draco3d.decoder".`);let e=this.document.getLogger(),s=t.jsonDoc,r=new Map;try{let n=s.json.meshes||[];for(let a of n)for(let i of a.primitives){if(!i.extensions||!i.extensions.KHR_draco_mesh_compression)continue;let o=i.extensions[Fe],[c,l]=r.get(o.bufferView)||[];if(!l||!c){let d=s.json.bufferViews[o.bufferView],f=s.json.buffers[d.buffer],h=f.uri?s.resources[f.uri]:s.resources[Xt],g=d.byteOffset||0,b=d.byteLength,u=ne.toView(h,g,b);c=new this._decoderModule.Decoder,l=tx(c,u),r.set(o.bufferView,[c,l]),e.debug(`[${Fe}] Decompressed ${u.byteLength} bytes.`)}for(let d in o.attributes){let f=t.jsonDoc.json.accessors[i.attributes[d]],h=c.GetAttributeByUniqueId(l,o.attributes[d]),g=rx(c,l,h,f);t.accessors[i.attributes[d]].setArray(g)}i.indices!==void 0&&t.accessors[i.indices].setArray(sx(c,l))}}finally{for(let[n,a]of Array.from(r.values()))this._decoderModule.destroy(n),this._decoderModule.destroy(a)}return this}read(t){return this}prewrite(t,e){if(!this._encoderModule)throw new Error(`[${Fe}] Please install extension dependency, "draco3d.encoder".`);let s=this.document.getLogger();s.debug(`[${Fe}] Compression options: ${JSON.stringify(this._encoderOptions)}`);let r=ux(this.document),n=new Map,a="mesh";this._encoderOptions.quantizationVolume==="scene"&&(this.document.getRoot().listScenes().length!==1?s.warn(`[${Fe}]: quantizationVolume=scene requires exactly 1 scene.`):a=Vd(this.document.getRoot().listScenes().pop()));for(let i of Array.from(r.keys())){let o=r.get(i);if(!o)throw new Error("Unexpected primitive.");if(n.has(o)){n.set(o,n.get(o));continue}let c=i.getIndices(),l=t.jsonDoc.json.accessors,d;try{d=ox(i,{...this._encoderOptions,quantizationVolume:a})}catch(g){if(g instanceof Ro){s.warn(`[${Fe}]: ${g.message} Skipping primitive compression.`);continue}throw g}n.set(o,d);let f=t.createAccessorDef(c);f.count=d.numIndices,t.accessorIndexMap.set(c,l.length),l.push(f),d.numVertices>65534&&Q.getComponentSize(f.componentType)<=2?f.componentType=Q.ComponentType.UNSIGNED_INT:d.numVertices>254&&Q.getComponentSize(f.componentType)<=1&&(f.componentType=Q.ComponentType.UNSIGNED_SHORT);for(let g of i.listSemantics()){let b=i.getAttribute(g);if(d.attributeIDs[g]===void 0)continue;let u=t.createAccessorDef(b);u.count=d.numVertices,t.accessorIndexMap.set(b,l.length),l.push(u)}let h=i.getAttribute("POSITION").getBuffer()||this.document.getRoot().listBuffers()[0];t.otherBufferViews.has(h)||t.otherBufferViews.set(h,[]),t.otherBufferViews.get(h).push(d.data)}return s.debug(`[${Fe}] Compressed ${r.size} primitives.`),t.extensionData[Fe]={primitiveHashMap:r,primitiveEncodingMap:n},this}write(t){let e=t.extensionData[Fe];for(let s of this.document.getRoot().listMeshes()){let r=t.jsonDoc.json.meshes[t.meshIndexMap.get(s)];for(let n=0;n<s.listPrimitives().length;n++){let a=s.listPrimitives()[n],i=r.primitives[n],o=e.primitiveHashMap.get(a);if(!o)continue;let c=e.primitiveEncodingMap.get(o);c&&(i.extensions=i.extensions||{},i.extensions[Fe]={bufferView:t.otherBufferViewsIndexMap.get(c.data),attributes:c.attributeIDs})}}if(!e.primitiveHashMap.size){let s=t.jsonDoc.json;s.extensionsUsed=(s.extensionsUsed||[]).filter(r=>r!==Fe),s.extensionsRequired=(s.extensionsRequired||[]).filter(r=>r!==Fe)}return this}};function ux(t){let e=t.getLogger(),s=new Set,r=new Set,n=0,a=0;for(let f of t.getRoot().listMeshes())for(let h of f.listPrimitives())h.getIndices()?h.getMode()!==Rr.Mode.TRIANGLES?(r.add(h),a++):s.add(h):(r.add(h),n++);n>0&&e.warn(`[${Fe}] Skipping Draco compression of ${n} non-indexed primitives.`),a>0&&e.warn(`[${Fe}] Skipping Draco compression of ${a} non-TRIANGLES primitives.`);let i=t.getRoot().listAccessors(),o=new Map;for(let f=0;f<i.length;f++)o.set(i[f],f);let c=new Map,l=new Set,d=new Map;for(let f of Array.from(s)){let h=yu(f,o);if(l.has(h)){d.set(f,h);continue}if(c.has(f.getIndices())){let g=f.getIndices(),b=g.clone();o.set(b,t.getRoot().listAccessors().length-1),f.swap(g,b)}for(let g of f.listAttributes())if(c.has(g)){let b=g.clone();o.set(b,t.getRoot().listAccessors().length-1),f.swap(g,b)}h=yu(f,o),l.add(h),d.set(f,h),c.set(f.getIndices(),h);for(let g of f.listAttributes())c.set(g,h)}for(let f of Array.from(c.keys())){let h=new Set(f.listParents().map(g=>g.propertyType));if(h.size!==2||!h.has(z.PRIMITIVE)||!h.has(z.ROOT))throw new Error(`[${Fe}] Compressed accessors must only be used as indices or vertex attributes.`)}for(let f of Array.from(s)){let h=d.get(f),g=f.getIndices();if(c.get(g)!==h||f.listAttributes().some(b=>c.get(b)!==h))throw new Error(`[${Fe}] Draco primitives must share all, or no, accessors.`)}for(let f of Array.from(r)){let h=f.getIndices();if(c.has(h)||f.listAttributes().some(g=>c.has(g)))throw new Error(`[${Fe}] Accessor cannot be shared by compressed and uncompressed primitives.`)}return d}function yu(t,e){let s=[],r=t.getIndices();s.push(e.get(r));for(let n of t.listAttributes())s.push(e.get(n));return s.sort().join("|")}var vu=class Cu extends oe{static EXTENSION_NAME=Ft;static Type={POINT:"point",SPOT:"spot",DIRECTIONAL:"directional"};init(){this.extensionName=Ft,this.propertyType="Light",this.parentTypes=[z.NODE]}getDefaults(){return Object.assign(super.getDefaults(),{color:[1,1,1],intensity:1,type:Cu.Type.POINT,range:null,innerConeAngle:0,outerConeAngle:Math.PI/4})}getColor(){return this.get("color")}setColor(e){return this.set("color",e)}getIntensity(){return this.get("intensity")}setIntensity(e){return this.set("intensity",e)}getType(){return this.get("type")}setType(e){return this.set("type",e)}getRange(){return this.get("range")}setRange(e){return this.set("range",e)}getInnerConeAngle(){return this.get("innerConeAngle")}setInnerConeAngle(e){return this.set("innerConeAngle",e)}getOuterConeAngle(){return this.get("outerConeAngle")}setOuterConeAngle(e){return this.set("outerConeAngle",e)}},fx=class extends ke{extensionName=Ft;static EXTENSION_NAME=Ft;createLight(t=""){return new vu(this.document.getGraph(),t)}read(t){let e=t.jsonDoc;if(!e.json.extensions||!e.json.extensions.KHR_lights_punctual)return this;let s=(e.json.extensions.KHR_lights_punctual.lights||[]).map(r=>{let n=this.createLight().setName(r.name||"").setType(r.type);return r.extras&&n.setExtras(r.extras),r.color!==void 0&&n.setColor(r.color),r.intensity!==void 0&&n.setIntensity(r.intensity),r.range!==void 0&&n.setRange(r.range),r.spot?.innerConeAngle!==void 0&&n.setInnerConeAngle(r.spot.innerConeAngle),r.spot?.outerConeAngle!==void 0&&n.setOuterConeAngle(r.spot.outerConeAngle),n});return e.json.nodes.forEach((r,n)=>{if(!r.extensions||!r.extensions.KHR_lights_punctual)return;let a=r.extensions[Ft];t.nodes[n].setExtension(Ft,s[a.light])}),this}write(t){let e=t.jsonDoc;if(this.properties.size===0)return this;let s=[],r=new Map;for(let n of this.properties){let a=n,i=t.createPropertyDef(n);i.type=a.getType(),Re.eq(a.getColor(),[1,1,1])||(i.color=a.getColor()),a.getIntensity()!==1&&(i.intensity=a.getIntensity()),a.getRange()!=null&&(i.range=a.getRange()),a.getName()&&(i.name=a.getName()),a.getType()===vu.Type.SPOT&&(i.spot={innerConeAngle:a.getInnerConeAngle(),outerConeAngle:a.getOuterConeAngle()}),s.push(i),r.set(a,s.length-1)}return this.document.getRoot().listNodes().forEach(n=>{let a=n.getExtension(Ft);if(a){let i=t.nodeIndexMap.get(n),o=e.json.nodes[i];o.extensions=o.extensions||{},o.extensions[Ft]={light:r.get(a)}}}),e.json.extensions=e.json.extensions||{},e.json.extensions[Ft]={lights:s},this}},{R:hx,G:px,B:bx}=vt,gx=class extends oe{static EXTENSION_NAME=Jt;init(){this.extensionName=Jt,this.propertyType="Anisotropy",this.parentTypes=[z.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{anisotropyStrength:0,anisotropyRotation:0,anisotropyTexture:null,anisotropyTextureInfo:new Ie(this.graph,"anisotropyTextureInfo")})}getAnisotropyStrength(){return this.get("anisotropyStrength")}setAnisotropyStrength(t){return this.set("anisotropyStrength",t)}getAnisotropyRotation(){return this.get("anisotropyRotation")}setAnisotropyRotation(t){return this.set("anisotropyRotation",t)}getAnisotropyTexture(){return this.getRef("anisotropyTexture")}getAnisotropyTextureInfo(){return this.getRef("anisotropyTexture")?this.getRef("anisotropyTextureInfo"):null}setAnisotropyTexture(t){return this.setRef("anisotropyTexture",t,{channels:hx|px|bx})}},mx=class extends ke{static EXTENSION_NAME=Jt;extensionName=Jt;prereadTypes=[z.MESH];prewriteTypes=[z.MESH];createAnisotropy(){return new gx(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_anisotropy){let i=this.createAnisotropy();t.materials[a].setExtension(Jt,i);let o=n.extensions[Jt];if(o.extras&&i.setExtras(o.extras),o.anisotropyStrength!==void 0&&i.setAnisotropyStrength(o.anisotropyStrength),o.anisotropyRotation!==void 0&&i.setAnisotropyRotation(o.anisotropyRotation),o.anisotropyTexture!==void 0){let c=o.anisotropyTexture,l=t.textures[r[c.index].source];i.setAnisotropyTexture(l),t.setTextureInfo(i.getAnisotropyTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(Jt);if(r){let n=t.materialIndexMap.get(s),a=e.json.materials[n],i=t.createPropertyDef(r);if(a.extensions=a.extensions||{},a.extensions[Jt]=i,r.getAnisotropyStrength()>0&&(i.anisotropyStrength=r.getAnisotropyStrength()),r.getAnisotropyRotation()!==0&&(i.anisotropyRotation=r.getAnisotropyRotation()),r.getAnisotropyTexture()){let o=r.getAnisotropyTexture(),c=r.getAnisotropyTextureInfo();i.anisotropyTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:xu,G:wu,B:yx}=vt,vx=class extends oe{static EXTENSION_NAME=Qt;init(){this.extensionName=Qt,this.propertyType="Clearcoat",this.parentTypes=[z.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{clearcoatFactor:0,clearcoatTexture:null,clearcoatTextureInfo:new Ie(this.graph,"clearcoatTextureInfo"),clearcoatRoughnessFactor:0,clearcoatRoughnessTexture:null,clearcoatRoughnessTextureInfo:new Ie(this.graph,"clearcoatRoughnessTextureInfo"),clearcoatNormalScale:1,clearcoatNormalTexture:null,clearcoatNormalTextureInfo:new Ie(this.graph,"clearcoatNormalTextureInfo")})}getClearcoatFactor(){return this.get("clearcoatFactor")}setClearcoatFactor(t){return this.set("clearcoatFactor",t)}getClearcoatTexture(){return this.getRef("clearcoatTexture")}getClearcoatTextureInfo(){return this.getRef("clearcoatTexture")?this.getRef("clearcoatTextureInfo"):null}setClearcoatTexture(t){return this.setRef("clearcoatTexture",t,{channels:xu})}getClearcoatRoughnessFactor(){return this.get("clearcoatRoughnessFactor")}setClearcoatRoughnessFactor(t){return this.set("clearcoatRoughnessFactor",t)}getClearcoatRoughnessTexture(){return this.getRef("clearcoatRoughnessTexture")}getClearcoatRoughnessTextureInfo(){return this.getRef("clearcoatRoughnessTexture")?this.getRef("clearcoatRoughnessTextureInfo"):null}setClearcoatRoughnessTexture(t){return this.setRef("clearcoatRoughnessTexture",t,{channels:wu})}getClearcoatNormalScale(){return this.get("clearcoatNormalScale")}setClearcoatNormalScale(t){return this.set("clearcoatNormalScale",t)}getClearcoatNormalTexture(){return this.getRef("clearcoatNormalTexture")}getClearcoatNormalTextureInfo(){return this.getRef("clearcoatNormalTexture")?this.getRef("clearcoatNormalTextureInfo"):null}setClearcoatNormalTexture(t){return this.setRef("clearcoatNormalTexture",t,{channels:xu|wu|yx})}},xx=class extends ke{static EXTENSION_NAME=Qt;extensionName=Qt;prereadTypes=[z.MESH];prewriteTypes=[z.MESH];createClearcoat(){return new vx(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_clearcoat){let i=this.createClearcoat();t.materials[a].setExtension(Qt,i);let o=n.extensions[Qt];if(o.extras&&i.setExtras(o.extras),o.clearcoatFactor!==void 0&&i.setClearcoatFactor(o.clearcoatFactor),o.clearcoatRoughnessFactor!==void 0&&i.setClearcoatRoughnessFactor(o.clearcoatRoughnessFactor),o.clearcoatTexture!==void 0){let c=o.clearcoatTexture,l=t.textures[r[c.index].source];i.setClearcoatTexture(l),t.setTextureInfo(i.getClearcoatTextureInfo(),c)}if(o.clearcoatRoughnessTexture!==void 0){let c=o.clearcoatRoughnessTexture,l=t.textures[r[c.index].source];i.setClearcoatRoughnessTexture(l),t.setTextureInfo(i.getClearcoatRoughnessTextureInfo(),c)}if(o.clearcoatNormalTexture!==void 0){let c=o.clearcoatNormalTexture,l=t.textures[r[c.index].source];i.setClearcoatNormalTexture(l),t.setTextureInfo(i.getClearcoatNormalTextureInfo(),c),c.scale!==void 0&&i.setClearcoatNormalScale(c.scale)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(Qt);if(r){let n=t.materialIndexMap.get(s),a=e.json.materials[n],i=t.createPropertyDef(r);if(a.extensions=a.extensions||{},a.extensions[Qt]=i,i.clearcoatFactor=r.getClearcoatFactor(),i.clearcoatRoughnessFactor=r.getClearcoatRoughnessFactor(),r.getClearcoatTexture()){let o=r.getClearcoatTexture(),c=r.getClearcoatTextureInfo();i.clearcoatTexture=t.createTextureInfoDef(o,c)}if(r.getClearcoatRoughnessTexture()){let o=r.getClearcoatRoughnessTexture(),c=r.getClearcoatRoughnessTextureInfo();i.clearcoatRoughnessTexture=t.createTextureInfoDef(o,c)}if(r.getClearcoatNormalTexture()){let o=r.getClearcoatNormalTexture(),c=r.getClearcoatNormalTextureInfo();i.clearcoatNormalTexture=t.createTextureInfoDef(o,c),r.getClearcoatNormalScale()!==1&&(i.clearcoatNormalTexture.scale=r.getClearcoatNormalScale())}}}),this}},{R:wx,G:Mx,B:kx,A:Sx}=vt,Ex=class extends oe{static EXTENSION_NAME=Zt;init(){this.extensionName=Zt,this.propertyType="DiffuseTransmission",this.parentTypes=[z.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{diffuseTransmissionFactor:0,diffuseTransmissionTexture:null,diffuseTransmissionTextureInfo:new Ie(this.graph,"diffuseTransmissionTextureInfo"),diffuseTransmissionColorFactor:[1,1,1],diffuseTransmissionColorTexture:null,diffuseTransmissionColorTextureInfo:new Ie(this.graph,"diffuseTransmissionColorTextureInfo")})}getDiffuseTransmissionFactor(){return this.get("diffuseTransmissionFactor")}setDiffuseTransmissionFactor(t){return this.set("diffuseTransmissionFactor",t)}getDiffuseTransmissionTexture(){return this.getRef("diffuseTransmissionTexture")}getDiffuseTransmissionTextureInfo(){return this.getRef("diffuseTransmissionTexture")?this.getRef("diffuseTransmissionTextureInfo"):null}setDiffuseTransmissionTexture(t){return this.setRef("diffuseTransmissionTexture",t,{channels:Sx})}getDiffuseTransmissionColorFactor(){return this.get("diffuseTransmissionColorFactor")}setDiffuseTransmissionColorFactor(t){return this.set("diffuseTransmissionColorFactor",t)}getDiffuseTransmissionColorTexture(){return this.getRef("diffuseTransmissionColorTexture")}getDiffuseTransmissionColorTextureInfo(){return this.getRef("diffuseTransmissionColorTexture")?this.getRef("diffuseTransmissionColorTextureInfo"):null}setDiffuseTransmissionColorTexture(t){return this.setRef("diffuseTransmissionColorTexture",t,{channels:wx|Mx|kx})}},Tx=class extends ke{extensionName=Zt;static EXTENSION_NAME=Zt;createDiffuseTransmission(){return new Ex(this.document.getGraph())}read(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_diffuse_transmission){let i=this.createDiffuseTransmission();t.materials[a].setExtension(Zt,i);let o=n.extensions[Zt];if(o.extras&&i.setExtras(o.extras),o.diffuseTransmissionFactor!==void 0&&i.setDiffuseTransmissionFactor(o.diffuseTransmissionFactor),o.diffuseTransmissionColorFactor!==void 0&&i.setDiffuseTransmissionColorFactor(o.diffuseTransmissionColorFactor),o.diffuseTransmissionTexture!==void 0){let c=o.diffuseTransmissionTexture,l=t.textures[r[c.index].source];i.setDiffuseTransmissionTexture(l),t.setTextureInfo(i.getDiffuseTransmissionTextureInfo(),c)}if(o.diffuseTransmissionColorTexture!==void 0){let c=o.diffuseTransmissionColorTexture,l=t.textures[r[c.index].source];i.setDiffuseTransmissionColorTexture(l),t.setTextureInfo(i.getDiffuseTransmissionColorTextureInfo(),c)}}}),this}write(t){let e=t.jsonDoc;for(let s of this.document.getRoot().listMaterials()){let r=s.getExtension(Zt);if(!r)continue;let n=t.materialIndexMap.get(s),a=e.json.materials[n],i=t.createPropertyDef(r);if(a.extensions=a.extensions||{},a.extensions[Zt]=i,i.diffuseTransmissionFactor=r.getDiffuseTransmissionFactor(),i.diffuseTransmissionColorFactor=r.getDiffuseTransmissionColorFactor(),r.getDiffuseTransmissionTexture()){let o=r.getDiffuseTransmissionTexture(),c=r.getDiffuseTransmissionTextureInfo();i.diffuseTransmissionTexture=t.createTextureInfoDef(o,c)}if(r.getDiffuseTransmissionColorTexture()){let o=r.getDiffuseTransmissionColorTexture(),c=r.getDiffuseTransmissionColorTextureInfo();i.diffuseTransmissionColorTexture=t.createTextureInfoDef(o,c)}}return this}},Ax=class extends oe{static EXTENSION_NAME=es;init(){this.extensionName=es,this.propertyType="Dispersion",this.parentTypes=[z.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{dispersion:0})}getDispersion(){return this.get("dispersion")}setDispersion(t){return this.set("dispersion",t)}},Ix=class extends ke{static EXTENSION_NAME=es;extensionName=es;prereadTypes=[z.MESH];prewriteTypes=[z.MESH];createDispersion(){return new Ax(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){return(t.jsonDoc.json.materials||[]).forEach((e,s)=>{if(e.extensions&&e.extensions.KHR_materials_dispersion){let r=this.createDispersion();t.materials[s].setExtension(es,r);let n=e.extensions[es];n.extras&&r.setExtras(n.extras),n.dispersion!==void 0&&r.setDispersion(n.dispersion)}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(es);if(r){let n=t.materialIndexMap.get(s),a=e.json.materials[n],i=t.createPropertyDef(r);a.extensions=a.extensions||{},a.extensions[es]=i,i.dispersion=r.getDispersion()}}),this}},_x=class extends oe{static EXTENSION_NAME=ts;init(){this.extensionName=ts,this.propertyType="EmissiveStrength",this.parentTypes=[z.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{emissiveStrength:1})}getEmissiveStrength(){return this.get("emissiveStrength")}setEmissiveStrength(t){return this.set("emissiveStrength",t)}},Rx=class extends ke{static EXTENSION_NAME=ts;extensionName=ts;prereadTypes=[z.MESH];prewriteTypes=[z.MESH];createEmissiveStrength(){return new _x(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){return(t.jsonDoc.json.materials||[]).forEach((e,s)=>{if(e.extensions&&e.extensions.KHR_materials_emissive_strength){let r=this.createEmissiveStrength();t.materials[s].setExtension(ts,r);let n=e.extensions[ts];n.extras&&r.setExtras(n.extras),n.emissiveStrength!==void 0&&r.setEmissiveStrength(n.emissiveStrength)}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(ts);if(r){let n=t.materialIndexMap.get(s),a=e.json.materials[n],i=t.createPropertyDef(r);a.extensions=a.extensions||{},a.extensions[ts]=i,i.emissiveStrength=r.getEmissiveStrength()}}),this}},Bx=class extends oe{static EXTENSION_NAME=ss;init(){this.extensionName=ss,this.propertyType="IOR",this.parentTypes=[z.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{ior:1.5})}getIOR(){return this.get("ior")}setIOR(t){return this.set("ior",t)}},Nx=class extends ke{static EXTENSION_NAME=ss;extensionName=ss;prereadTypes=[z.MESH];prewriteTypes=[z.MESH];createIOR(){return new Bx(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){return(t.jsonDoc.json.materials||[]).forEach((e,s)=>{if(e.extensions&&e.extensions.KHR_materials_ior){let r=this.createIOR();t.materials[s].setExtension(ss,r);let n=e.extensions[ss];n.extras&&r.setExtras(n.extras),n.ior!==void 0&&r.setIOR(n.ior)}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(ss);if(r){let n=t.materialIndexMap.get(s),a=e.json.materials[n],i=t.createPropertyDef(r);a.extensions=a.extensions||{},a.extensions[ss]=i,i.ior=r.getIOR()}}),this}},{R:Cx,G:Ox}=vt,Px=class extends oe{static EXTENSION_NAME=rs;init(){this.extensionName=rs,this.propertyType="Iridescence",this.parentTypes=[z.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{iridescenceFactor:0,iridescenceTexture:null,iridescenceTextureInfo:new Ie(this.graph,"iridescenceTextureInfo"),iridescenceIOR:1.3,iridescenceThicknessMinimum:100,iridescenceThicknessMaximum:400,iridescenceThicknessTexture:null,iridescenceThicknessTextureInfo:new Ie(this.graph,"iridescenceThicknessTextureInfo")})}getIridescenceFactor(){return this.get("iridescenceFactor")}setIridescenceFactor(t){return this.set("iridescenceFactor",t)}getIridescenceTexture(){return this.getRef("iridescenceTexture")}getIridescenceTextureInfo(){return this.getRef("iridescenceTexture")?this.getRef("iridescenceTextureInfo"):null}setIridescenceTexture(t){return this.setRef("iridescenceTexture",t,{channels:Cx})}getIridescenceIOR(){return this.get("iridescenceIOR")}setIridescenceIOR(t){return this.set("iridescenceIOR",t)}getIridescenceThicknessMinimum(){return this.get("iridescenceThicknessMinimum")}setIridescenceThicknessMinimum(t){return this.set("iridescenceThicknessMinimum",t)}getIridescenceThicknessMaximum(){return this.get("iridescenceThicknessMaximum")}setIridescenceThicknessMaximum(t){return this.set("iridescenceThicknessMaximum",t)}getIridescenceThicknessTexture(){return this.getRef("iridescenceThicknessTexture")}getIridescenceThicknessTextureInfo(){return this.getRef("iridescenceThicknessTexture")?this.getRef("iridescenceThicknessTextureInfo"):null}setIridescenceThicknessTexture(t){return this.setRef("iridescenceThicknessTexture",t,{channels:Ox})}},Fx=class extends ke{static EXTENSION_NAME=rs;extensionName=rs;prereadTypes=[z.MESH];prewriteTypes=[z.MESH];createIridescence(){return new Px(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_iridescence){let i=this.createIridescence();t.materials[a].setExtension(rs,i);let o=n.extensions[rs];if(o.extras&&i.setExtras(o.extras),o.iridescenceFactor!==void 0&&i.setIridescenceFactor(o.iridescenceFactor),o.iridescenceIor!==void 0&&i.setIridescenceIOR(o.iridescenceIor),o.iridescenceThicknessMinimum!==void 0&&i.setIridescenceThicknessMinimum(o.iridescenceThicknessMinimum),o.iridescenceThicknessMaximum!==void 0&&i.setIridescenceThicknessMaximum(o.iridescenceThicknessMaximum),o.iridescenceTexture!==void 0){let c=o.iridescenceTexture,l=t.textures[r[c.index].source];i.setIridescenceTexture(l),t.setTextureInfo(i.getIridescenceTextureInfo(),c)}if(o.iridescenceThicknessTexture!==void 0){let c=o.iridescenceThicknessTexture,l=t.textures[r[c.index].source];i.setIridescenceThicknessTexture(l),t.setTextureInfo(i.getIridescenceThicknessTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(rs);if(r){let n=t.materialIndexMap.get(s),a=e.json.materials[n],i=t.createPropertyDef(r);if(a.extensions=a.extensions||{},a.extensions[rs]=i,r.getIridescenceFactor()>0&&(i.iridescenceFactor=r.getIridescenceFactor()),r.getIridescenceIOR()!==1.3&&(i.iridescenceIor=r.getIridescenceIOR()),r.getIridescenceThicknessMinimum()!==100&&(i.iridescenceThicknessMinimum=r.getIridescenceThicknessMinimum()),r.getIridescenceThicknessMaximum()!==400&&(i.iridescenceThicknessMaximum=r.getIridescenceThicknessMaximum()),r.getIridescenceTexture()){let o=r.getIridescenceTexture(),c=r.getIridescenceTextureInfo();i.iridescenceTexture=t.createTextureInfoDef(o,c)}if(r.getIridescenceThicknessTexture()){let o=r.getIridescenceThicknessTexture(),c=r.getIridescenceThicknessTextureInfo();i.iridescenceThicknessTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:Mu,G:ku,B:Su,A:Eu}=vt,Lx=class extends oe{static EXTENSION_NAME=ns;init(){this.extensionName=ns,this.propertyType="PBRSpecularGlossiness",this.parentTypes=[z.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{diffuseFactor:[1,1,1,1],diffuseTexture:null,diffuseTextureInfo:new Ie(this.graph,"diffuseTextureInfo"),specularFactor:[1,1,1],glossinessFactor:1,specularGlossinessTexture:null,specularGlossinessTextureInfo:new Ie(this.graph,"specularGlossinessTextureInfo")})}getDiffuseFactor(){return this.get("diffuseFactor")}setDiffuseFactor(t){return this.set("diffuseFactor",t)}getDiffuseTexture(){return this.getRef("diffuseTexture")}getDiffuseTextureInfo(){return this.getRef("diffuseTexture")?this.getRef("diffuseTextureInfo"):null}setDiffuseTexture(t){return this.setRef("diffuseTexture",t,{channels:Mu|ku|Su|Eu,isColor:!0})}getSpecularFactor(){return this.get("specularFactor")}setSpecularFactor(t){return this.set("specularFactor",t)}getGlossinessFactor(){return this.get("glossinessFactor")}setGlossinessFactor(t){return this.set("glossinessFactor",t)}getSpecularGlossinessTexture(){return this.getRef("specularGlossinessTexture")}getSpecularGlossinessTextureInfo(){return this.getRef("specularGlossinessTexture")?this.getRef("specularGlossinessTextureInfo"):null}setSpecularGlossinessTexture(t){return this.setRef("specularGlossinessTexture",t,{channels:Mu|ku|Su|Eu})}},jx=class extends ke{static EXTENSION_NAME=ns;extensionName=ns;prereadTypes=[z.MESH];prewriteTypes=[z.MESH];createPBRSpecularGlossiness(){return new Lx(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_pbrSpecularGlossiness){let i=this.createPBRSpecularGlossiness();t.materials[a].setExtension(ns,i);let o=n.extensions[ns];if(o.extras&&i.setExtras(o.extras),o.diffuseFactor!==void 0&&i.setDiffuseFactor(o.diffuseFactor),o.specularFactor!==void 0&&i.setSpecularFactor(o.specularFactor),o.glossinessFactor!==void 0&&i.setGlossinessFactor(o.glossinessFactor),o.diffuseTexture!==void 0){let c=o.diffuseTexture,l=t.textures[r[c.index].source];i.setDiffuseTexture(l),t.setTextureInfo(i.getDiffuseTextureInfo(),c)}if(o.specularGlossinessTexture!==void 0){let c=o.specularGlossinessTexture,l=t.textures[r[c.index].source];i.setSpecularGlossinessTexture(l),t.setTextureInfo(i.getSpecularGlossinessTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(ns);if(r){let n=t.materialIndexMap.get(s),a=e.json.materials[n],i=t.createPropertyDef(r);if(a.extensions=a.extensions||{},a.extensions[ns]=i,i.diffuseFactor=r.getDiffuseFactor(),i.specularFactor=r.getSpecularFactor(),i.glossinessFactor=r.getGlossinessFactor(),r.getDiffuseTexture()){let o=r.getDiffuseTexture(),c=r.getDiffuseTextureInfo();i.diffuseTexture=t.createTextureInfoDef(o,c)}if(r.getSpecularGlossinessTexture()){let o=r.getSpecularGlossinessTexture(),c=r.getSpecularGlossinessTextureInfo();i.specularGlossinessTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:Dx,G:Ux,B:zx,A:Gx}=vt,Kx=class extends oe{static EXTENSION_NAME=as;init(){this.extensionName=as,this.propertyType="Sheen",this.parentTypes=[z.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{sheenColorFactor:[0,0,0],sheenColorTexture:null,sheenColorTextureInfo:new Ie(this.graph,"sheenColorTextureInfo"),sheenRoughnessFactor:0,sheenRoughnessTexture:null,sheenRoughnessTextureInfo:new Ie(this.graph,"sheenRoughnessTextureInfo")})}getSheenColorFactor(){return this.get("sheenColorFactor")}setSheenColorFactor(t){return this.set("sheenColorFactor",t)}getSheenColorTexture(){return this.getRef("sheenColorTexture")}getSheenColorTextureInfo(){return this.getRef("sheenColorTexture")?this.getRef("sheenColorTextureInfo"):null}setSheenColorTexture(t){return this.setRef("sheenColorTexture",t,{channels:Dx|Ux|zx,isColor:!0})}getSheenRoughnessFactor(){return this.get("sheenRoughnessFactor")}setSheenRoughnessFactor(t){return this.set("sheenRoughnessFactor",t)}getSheenRoughnessTexture(){return this.getRef("sheenRoughnessTexture")}getSheenRoughnessTextureInfo(){return this.getRef("sheenRoughnessTexture")?this.getRef("sheenRoughnessTextureInfo"):null}setSheenRoughnessTexture(t){return this.setRef("sheenRoughnessTexture",t,{channels:Gx})}},Vx=class extends ke{static EXTENSION_NAME=as;extensionName=as;prereadTypes=[z.MESH];prewriteTypes=[z.MESH];createSheen(){return new Kx(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_sheen){let i=this.createSheen();t.materials[a].setExtension(as,i);let o=n.extensions[as];if(o.extras&&i.setExtras(o.extras),o.sheenColorFactor!==void 0&&i.setSheenColorFactor(o.sheenColorFactor),o.sheenRoughnessFactor!==void 0&&i.setSheenRoughnessFactor(o.sheenRoughnessFactor),o.sheenColorTexture!==void 0){let c=o.sheenColorTexture,l=t.textures[r[c.index].source];i.setSheenColorTexture(l),t.setTextureInfo(i.getSheenColorTextureInfo(),c)}if(o.sheenRoughnessTexture!==void 0){let c=o.sheenRoughnessTexture,l=t.textures[r[c.index].source];i.setSheenRoughnessTexture(l),t.setTextureInfo(i.getSheenRoughnessTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(as);if(r){let n=t.materialIndexMap.get(s),a=e.json.materials[n],i=t.createPropertyDef(r);if(a.extensions=a.extensions||{},a.extensions[as]=i,i.sheenColorFactor=r.getSheenColorFactor(),i.sheenRoughnessFactor=r.getSheenRoughnessFactor(),r.getSheenColorTexture()){let o=r.getSheenColorTexture(),c=r.getSheenColorTextureInfo();i.sheenColorTexture=t.createTextureInfoDef(o,c)}if(r.getSheenRoughnessTexture()){let o=r.getSheenRoughnessTexture(),c=r.getSheenRoughnessTextureInfo();i.sheenRoughnessTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:Hx,G:qx,B:Wx,A:Xx}=vt,$x=class extends oe{static EXTENSION_NAME=is;init(){this.extensionName=is,this.propertyType="Specular",this.parentTypes=[z.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{specularFactor:1,specularTexture:null,specularTextureInfo:new Ie(this.graph,"specularTextureInfo"),specularColorFactor:[1,1,1],specularColorTexture:null,specularColorTextureInfo:new Ie(this.graph,"specularColorTextureInfo")})}getSpecularFactor(){return this.get("specularFactor")}setSpecularFactor(t){return this.set("specularFactor",t)}getSpecularColorFactor(){return this.get("specularColorFactor")}setSpecularColorFactor(t){return this.set("specularColorFactor",t)}getSpecularTexture(){return this.getRef("specularTexture")}getSpecularTextureInfo(){return this.getRef("specularTexture")?this.getRef("specularTextureInfo"):null}setSpecularTexture(t){return this.setRef("specularTexture",t,{channels:Xx})}getSpecularColorTexture(){return this.getRef("specularColorTexture")}getSpecularColorTextureInfo(){return this.getRef("specularColorTexture")?this.getRef("specularColorTextureInfo"):null}setSpecularColorTexture(t){return this.setRef("specularColorTexture",t,{channels:Hx|qx|Wx,isColor:!0})}},Yx=class extends ke{static EXTENSION_NAME=is;extensionName=is;prereadTypes=[z.MESH];prewriteTypes=[z.MESH];createSpecular(){return new $x(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_specular){let i=this.createSpecular();t.materials[a].setExtension(is,i);let o=n.extensions[is];if(o.extras&&i.setExtras(o.extras),o.specularFactor!==void 0&&i.setSpecularFactor(o.specularFactor),o.specularColorFactor!==void 0&&i.setSpecularColorFactor(o.specularColorFactor),o.specularTexture!==void 0){let c=o.specularTexture,l=t.textures[r[c.index].source];i.setSpecularTexture(l),t.setTextureInfo(i.getSpecularTextureInfo(),c)}if(o.specularColorTexture!==void 0){let c=o.specularColorTexture,l=t.textures[r[c.index].source];i.setSpecularColorTexture(l),t.setTextureInfo(i.getSpecularColorTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(is);if(r){let n=t.materialIndexMap.get(s),a=e.json.materials[n],i=t.createPropertyDef(r);if(a.extensions=a.extensions||{},a.extensions[is]=i,r.getSpecularFactor()!==1&&(i.specularFactor=r.getSpecularFactor()),Re.eq(r.getSpecularColorFactor(),[1,1,1])||(i.specularColorFactor=r.getSpecularColorFactor()),r.getSpecularTexture()){let o=r.getSpecularTexture(),c=r.getSpecularTextureInfo();i.specularTexture=t.createTextureInfoDef(o,c)}if(r.getSpecularColorTexture()){let o=r.getSpecularColorTexture(),c=r.getSpecularColorTextureInfo();i.specularColorTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:Jx}=vt,Qx=class extends oe{static EXTENSION_NAME=os;init(){this.extensionName=os,this.propertyType="Transmission",this.parentTypes=[z.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{transmissionFactor:0,transmissionTexture:null,transmissionTextureInfo:new Ie(this.graph,"transmissionTextureInfo")})}getTransmissionFactor(){return this.get("transmissionFactor")}setTransmissionFactor(t){return this.set("transmissionFactor",t)}getTransmissionTexture(){return this.getRef("transmissionTexture")}getTransmissionTextureInfo(){return this.getRef("transmissionTexture")?this.getRef("transmissionTextureInfo"):null}setTransmissionTexture(t){return this.setRef("transmissionTexture",t,{channels:Jx})}},Zx=class extends ke{static EXTENSION_NAME=os;extensionName=os;prereadTypes=[z.MESH];prewriteTypes=[z.MESH];createTransmission(){return new Qx(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_transmission){let i=this.createTransmission();t.materials[a].setExtension(os,i);let o=n.extensions[os];if(o.extras&&i.setExtras(o.extras),o.transmissionFactor!==void 0&&i.setTransmissionFactor(o.transmissionFactor),o.transmissionTexture!==void 0){let c=o.transmissionTexture,l=t.textures[r[c.index].source];i.setTransmissionTexture(l),t.setTextureInfo(i.getTransmissionTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(os);if(r){let n=t.materialIndexMap.get(s),a=e.json.materials[n],i=t.createPropertyDef(r);if(a.extensions=a.extensions||{},a.extensions[os]=i,i.transmissionFactor=r.getTransmissionFactor(),r.getTransmissionTexture()){let o=r.getTransmissionTexture(),c=r.getTransmissionTextureInfo();i.transmissionTexture=t.createTextureInfoDef(o,c)}}}),this}},ew=class extends oe{static EXTENSION_NAME=Ks;init(){this.extensionName=Ks,this.propertyType="Unlit",this.parentTypes=[z.MATERIAL]}},tw=class extends ke{static EXTENSION_NAME=Ks;extensionName=Ks;prereadTypes=[z.MESH];prewriteTypes=[z.MESH];createUnlit(){return new ew(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){return(t.jsonDoc.json.materials||[]).forEach((e,s)=>{e.extensions&&e.extensions.KHR_materials_unlit&&t.materials[s].setExtension(Ks,this.createUnlit())}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{if(s.getExtension("KHR_materials_unlit")){let r=t.materialIndexMap.get(s),n=e.json.materials[r];n.extensions=n.extensions||{},n.extensions[Ks]={}}}),this}},sw=class extends oe{static EXTENSION_NAME=lt;init(){this.extensionName=lt,this.propertyType="Mapping",this.parentTypes=["MappingList"]}getDefaults(){return Object.assign(super.getDefaults(),{material:null,variants:new Ee})}getMaterial(){return this.getRef("material")}setMaterial(t){return this.setRef("material",t)}addVariant(t){return this.addRef("variants",t)}removeVariant(t){return this.removeRef("variants",t)}listVariants(){return this.listRefs("variants")}},rw=class extends oe{static EXTENSION_NAME=lt;init(){this.extensionName=lt,this.propertyType="MappingList",this.parentTypes=[z.PRIMITIVE]}getDefaults(){return Object.assign(super.getDefaults(),{mappings:new Ee})}addMapping(t){return this.addRef("mappings",t)}removeMapping(t){return this.removeRef("mappings",t)}listMappings(){return this.listRefs("mappings")}},Tu=class extends oe{static EXTENSION_NAME=lt;init(){this.extensionName=lt,this.propertyType="Variant",this.parentTypes=["MappingList"]}},nw=class extends ke{extensionName=lt;static EXTENSION_NAME=lt;createMappingList(){return new rw(this.document.getGraph())}createVariant(t=""){return new Tu(this.document.getGraph(),t)}createMapping(){return new sw(this.document.getGraph())}listVariants(){return Array.from(this.properties).filter(t=>t instanceof Tu)}read(t){let e=t.jsonDoc;if(!e.json.extensions||!e.json.extensions.KHR_materials_variants)return this;let s=(e.json.extensions.KHR_materials_variants.variants||[]).map(r=>this.createVariant().setName(r.name||""));return(e.json.meshes||[]).forEach((r,n)=>{let a=t.meshes[n];(r.primitives||[]).forEach((i,o)=>{if(!i.extensions||!i.extensions.KHR_materials_variants)return;let c=this.createMappingList(),l=i.extensions[lt];for(let d of l.mappings){let f=this.createMapping();d.material!==void 0&&f.setMaterial(t.materials[d.material]);for(let h of d.variants||[])f.addVariant(s[h]);c.addMapping(f)}a.listPrimitives()[o].setExtension(lt,c)})}),this}write(t){let e=t.jsonDoc,s=this.listVariants();if(!s.length)return this;let r=[],n=new Map;for(let a of s)n.set(a,r.length),r.push(t.createPropertyDef(a));for(let a of this.document.getRoot().listMeshes()){let i=t.meshIndexMap.get(a);a.listPrimitives().forEach((o,c)=>{let l=o.getExtension(lt);if(!l)return;let d=t.jsonDoc.json.meshes[i].primitives[c],f=l.listMappings().map(h=>{let g=t.createPropertyDef(h),b=h.getMaterial();return b&&(g.material=t.materialIndexMap.get(b)),g.variants=h.listVariants().map(u=>n.get(u)),g});d.extensions=d.extensions||{},d.extensions[lt]={mappings:f}})}return e.json.extensions=e.json.extensions||{},e.json.extensions[lt]={variants:r},this}},{G:aw}=vt,iw=class extends oe{static EXTENSION_NAME=cs;init(){this.extensionName=cs,this.propertyType="Volume",this.parentTypes=[z.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{thicknessFactor:0,thicknessTexture:null,thicknessTextureInfo:new Ie(this.graph,"thicknessTexture"),attenuationDistance:1/0,attenuationColor:[1,1,1]})}getThicknessFactor(){return this.get("thicknessFactor")}setThicknessFactor(t){return this.set("thicknessFactor",t)}getThicknessTexture(){return this.getRef("thicknessTexture")}getThicknessTextureInfo(){return this.getRef("thicknessTexture")?this.getRef("thicknessTextureInfo"):null}setThicknessTexture(t){return this.setRef("thicknessTexture",t,{channels:aw})}getAttenuationDistance(){return this.get("attenuationDistance")}setAttenuationDistance(t){return this.set("attenuationDistance",t)}getAttenuationColor(){return this.get("attenuationColor")}setAttenuationColor(t){return this.set("attenuationColor",t)}},ow=class extends ke{static EXTENSION_NAME=cs;extensionName=cs;prereadTypes=[z.MESH];prewriteTypes=[z.MESH];createVolume(){return new iw(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_volume){let i=this.createVolume();t.materials[a].setExtension(cs,i);let o=n.extensions[cs];if(o.extras&&i.setExtras(o.extras),o.thicknessFactor!==void 0&&i.setThicknessFactor(o.thicknessFactor),o.attenuationDistance!==void 0&&i.setAttenuationDistance(o.attenuationDistance),o.attenuationColor!==void 0&&i.setAttenuationColor(o.attenuationColor),o.thicknessTexture!==void 0){let c=o.thicknessTexture,l=t.textures[r[c.index].source];i.setThicknessTexture(l),t.setTextureInfo(i.getThicknessTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(cs);if(r){let n=t.materialIndexMap.get(s),a=e.json.materials[n],i=t.createPropertyDef(r);if(a.extensions=a.extensions||{},a.extensions[cs]=i,r.getThicknessFactor()>0&&(i.thicknessFactor=r.getThicknessFactor()),Number.isFinite(r.getAttenuationDistance())&&(i.attenuationDistance=r.getAttenuationDistance()),Re.eq(r.getAttenuationColor(),[1,1,1])||(i.attenuationColor=r.getAttenuationColor()),r.getThicknessTexture()){let o=r.getThicknessTexture(),c=r.getThicknessTextureInfo();i.thicknessTexture=t.createTextureInfoDef(o,c)}}}),this}},cw=class extends ke{extensionName=lu;static EXTENSION_NAME=lu;read(t){return this}write(t){return this}},Co=class extends ke{extensionName=du;static EXTENSION_NAME=du;read(t){return this}write(t){return this}},lw=class extends oe{static EXTENSION_NAME=ls;init(){this.extensionName=ls,this.propertyType="Visibility",this.parentTypes=[z.NODE]}getDefaults(){return Object.assign(super.getDefaults(),{visible:!0})}getVisible(){return this.get("visible")}setVisible(t){return this.set("visible",t)}},dw=class extends ke{static EXTENSION_NAME=ls;extensionName=ls;createVisibility(){return new lw(this.document.getGraph())}read(t){return(t.jsonDoc.json.nodes||[]).forEach((e,s)=>{if(e.extensions&&e.extensions.KHR_node_visibility){let r=this.createVisibility();t.nodes[s].setExtension(ls,r);let n=e.extensions[ls];n.visible!==void 0&&r.setVisible(n.visible)}}),this}write(t){let e=t.jsonDoc;for(let s of this.document.getRoot().listNodes()){let r=s.getExtension(ls);if(!r)continue;let n=t.nodeIndexMap.get(s),a=e.json.nodes[n];a.extensions=a.extensions||{},a.extensions[ls]={visible:r.getVisible()}}return this}};function uw(t){return t.vkFormat>0&&t.vkFormat<=123}function Au(t){let e=t.vkFormat===1000066e3&&t.dataFormatDescriptor[0].colorModel===167;return t.vkFormat===0||e}var fw=class{match(t){return t[0]===171&&t[1]===75&&t[2]===84&&t[3]===88&&t[4]===32&&t[5]===50&&t[6]===48&&t[7]===187&&t[8]===13&&t[9]===10&&t[10]===26&&t[11]===10}getSize(t){let e=Jn(t);return[e.pixelWidth,e.pixelHeight]}getChannels(t){let e=Jn(t),s=e.dataFormatDescriptor[0];if(uw(e))return s.samples.length;if(Au(e))switch(s.colorModel){case 163:return s.samples.length===2&&(s.samples[1].channelType&15)===15?4:3;case 166:return(s.samples[0].channelType&15)===3?4:3;default:throw new Error(`Unexpected KTX2 colorModel, "${s.colorModel}".`)}throw new Error(`Unexpected KTX2 vkFormat, "${e.vkFormat}".`)}getVRAMByteLength(t){let e=Jn(t),s=0;if(Au(e)){let r=this.getChannels(t)>3;for(let n=0;n<e.levels.length;n++){let a=e.levels[n];if(a.uncompressedByteLength)s+=a.uncompressedByteLength;else{let i=Math.max(1,Math.floor(e.pixelWidth/Math.pow(2,n))),o=Math.max(1,Math.floor(e.pixelHeight/Math.pow(2,n))),c=r?16:8;s+=i/4*(o/4)*c}}}else for(let r of e.levels)e.supercompressionScheme===0?s+=r.levelData.byteLength:s+=r.uncompressedByteLength;return s}},hw=class extends ke{static EXTENSION_NAME=ea;extensionName=ea;prereadTypes=[z.TEXTURE];static register(){Tt.registerFormat("image/ktx2",new fw)}preread(t){return t.jsonDoc.json.textures&&t.jsonDoc.json.textures.forEach(e=>{e.extensions&&e.extensions.KHR_texture_basisu&&(e.source=e.extensions[ea].source)}),this}read(t){return this}write(t){let e=t.jsonDoc;return this.document.getRoot().listTextures().forEach(s=>{if(s.getMimeType()==="image/ktx2"){let r=t.imageIndexMap.get(s);e.json.textures.forEach(n=>{n.source===r&&(n.extensions=n.extensions||{},n.extensions[ea]={source:n.source},delete n.source)})}}),this}},pw=class extends oe{static EXTENSION_NAME=ds;init(){this.extensionName=ds,this.propertyType="Transform",this.parentTypes=[z.TEXTURE_INFO]}getDefaults(){return Object.assign(super.getDefaults(),{offset:[0,0],rotation:0,scale:[1,1],texCoord:null})}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getRotation(){return this.get("rotation")}setRotation(t){return this.set("rotation",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getTexCoord(){return this.get("texCoord")}setTexCoord(t){return this.set("texCoord",t)}},bw=class extends ke{extensionName=ds;static EXTENSION_NAME=ds;createTransform(){return new pw(this.document.getGraph())}read(t){for(let[e,s]of Array.from(t.textureInfos.entries())){if(!s.extensions||!s.extensions.KHR_texture_transform)continue;let r=this.createTransform(),n=s.extensions[ds];n.offset!==void 0&&r.setOffset(n.offset),n.rotation!==void 0&&r.setRotation(n.rotation),n.scale!==void 0&&r.setScale(n.scale),n.texCoord!==void 0&&r.setTexCoord(n.texCoord),e.setExtension(ds,r)}return this}write(t){let e=Array.from(t.textureInfoDefMap.entries());for(let[s,r]of e){let n=s.getExtension(ds);if(!n)continue;r.extensions=r.extensions||{};let a={},i=Re.eq;i(n.getOffset(),[0,0])||(a.offset=n.getOffset()),n.getRotation()!==0&&(a.rotation=n.getRotation()),i(n.getScale(),[1,1])||(a.scale=n.getScale()),n.getTexCoord()!=null&&(a.texCoord=n.getTexCoord()),r.extensions[ds]=a}return this}},gw=[z.ROOT,z.SCENE,z.NODE,z.MESH,z.MATERIAL,z.TEXTURE,z.ANIMATION],mw=class extends oe{static EXTENSION_NAME=xt;init(){this.extensionName=xt,this.propertyType="Packet",this.parentTypes=gw}getDefaults(){return Object.assign(super.getDefaults(),{context:{},properties:{}})}getContext(){return this.get("context")}setContext(t){return this.set("context",{...t})}listProperties(){return Object.keys(this.get("properties"))}getProperty(t){let e=this.get("properties");return t in e?e[t]:null}setProperty(t,e){this._assertContext(t);let s={...this.get("properties")};return e?s[t]=e:delete s[t],this.set("properties",s)}toJSONLD(){return{"@context":Ao(this.get("context")),...Ao(this.get("properties"))}}fromJSONLD(t){t=Ao(t);let e=t["@context"];return e&&this.set("context",e),delete t["@context"],this.set("properties",t)}_assertContext(t){if(!(t.split(":")[0]in this.get("context")))throw new Error(`${xt}: Missing context for term, "${t}".`)}};function Ao(t){return JSON.parse(JSON.stringify(t))}var yw=class extends ke{extensionName=xt;static EXTENSION_NAME=xt;createPacket(){return new mw(this.document.getGraph())}listPackets(){return Array.from(this.properties)}read(t){let e=t.jsonDoc.json.extensions?.[xt];if(!e||!e.packets)return this;let s=t.jsonDoc.json,r=this.document.getRoot(),n=e.packets.map(o=>this.createPacket().fromJSONLD(o)),a=[[s.asset],s.scenes,s.nodes,s.meshes,s.materials,s.images,s.animations],i=[[r],r.listScenes(),r.listNodes(),r.listMeshes(),r.listMaterials(),r.listTextures(),r.listAnimations()];for(let o=0;o<a.length;o++){let c=a[o]||[];for(let l=0;l<c.length;l++){let d=c[l];if(d.extensions&&d.extensions.KHR_xmp_json_ld){let f=d.extensions[xt];i[o][l].setExtension(xt,n[f.packet])}}}return this}write(t){let{json:e}=t.jsonDoc,s=[];for(let r of this.properties){s.push(r.toJSONLD());for(let n of r.listParents()){let a;switch(n.propertyType){case z.ROOT:a=e.asset;break;case z.SCENE:a=e.scenes[t.sceneIndexMap.get(n)];break;case z.NODE:a=e.nodes[t.nodeIndexMap.get(n)];break;case z.MESH:a=e.meshes[t.meshIndexMap.get(n)];break;case z.MATERIAL:a=e.materials[t.materialIndexMap.get(n)];break;case z.TEXTURE:a=e.images[t.imageIndexMap.get(n)];break;case z.ANIMATION:a=e.animations[t.animationIndexMap.get(n)];break;default:a=null,this.document.getLogger().warn(`[${xt}]: Unsupported parent property, "${n.propertyType}"`);break}a&&(a.extensions=a.extensions||{},a.extensions[xt]={packet:s.length-1})}}return s.length>0&&(e.extensions=e.extensions||{},e.extensions[xt]={packets:s}),this}},vw=[Zv,ex,dx,fx,mx,xx,Tx,Ix,Rx,Nx,Fx,jx,Yx,Vx,Zx,tw,nw,ow,cw,Co,dw,hw,bw,yw],IA=[Qy,Bo,No,kv,Yv,Qv,...vw];var WI=(function(){var t="b9H79Tebbbe9ok9Geueu9Geub9Gbb9Gruuuuuuueu9Gvuuuuueu9Gduueu9Gluuuueu9Gvuuuuub9Gouuuuuub9Gluuuub9Giuuueui8AYdilveoveovrrwrrDDoDrbqqbelve9Weiiviebeoweuec;G:Qdkr:nlAo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8F9TW79O9V9Wt9FW9U9J9V9KW9wWVtW949c919M9MWV9mW4W2be8A9TW79O9V9Wt9FW9U9J9V9KW9wWVtW949c919M9MWVbd8F9TW79O9V9Wt9FW9U9J9V9KW9wWVtW949c919M9MWV9c9V919U9KbiE9TW79O9V9Wt9FW9U9J9V9KW9wWVtW949wWV79P9V9UblY9TW79O9V9Wt9FW9U9J9V9KW69U9KW949c919M9MWVbv8E9TW79O9V9Wt9FW9U9J9V9KW69U9KW949c919M9MWV9c9V919U9Kbo8A9TW79O9V9Wt9FW9U9J9V9KW69U9KW949wWV79P9V9UbrE9TW79O9V9Wt9FW9U9J9V9KW69U9KW949tWG91W9U9JWbwa9TW79O9V9Wt9FW9U9J9V9KW69U9KW949tWG91W9U9JW9c9V919U9KbDL9TW79O9V9Wt9FW9U9J9V9KWS9P2tWV9p9JtbqK9TW79O9V9Wt9FW9U9J9V9KWS9P2tWV9r919HtbkL9TW79O9V9Wt9FW9U9J9V9KWS9P2tWVT949WbxE9TW79O9V9Wt9F9V9Wt9P9T9P96W9wWVtW94J9H9J9OWbsa9TW79O9V9Wt9F9V9Wt9P9T9P96W9wWVtW94J9H9J9OW9ttV9P9Wbza9TW79O9V9Wt9F9V9Wt9P9T9P96W9wWVtW94SWt9J9O9sW9T9H9WbHK9TW79O9V9Wt9F79W9Ht9P9H29t9VVt9sW9T9H9WbOl79IV9RbCDwebcekdKLqN9OYdbk:Bhdhud9:8Jjjjjbc;qw9Rgr8KjjjjbcbhwdnaeTmbabcbyd;C:kjjbaoaocb9iEgDc:GeV86bbarc;adfcbcjdz:wjjjb8AdnaiTmbarc;adfadalz:vjjjb8Akarc;abfalfcbcbcjdal9RalcFe0Ez:wjjjb8Aarc;abfarc;adfalz:vjjjb8AarcUf9cb83ibarc8Wf9cb83ibarcyf9cb83ibarcaf9cb83ibarcKf9cb83ibarczf9cb83ibar9cb83iwar9cb83ibcj;abal9Uc;WFbGcjdalca0Ehqdnaicd6mbavcd9imbaDTmbadcefhkaqci2gxal2hmarc;alfclfhParc;qlfceVhsarc;qofclVhzarc;qofcKfhHarc;qofczfhOcbhAincdhCcbhodnavci6mbaH9cb83ibaO9cb83ibar9cb83i;yoar9cb83i;qoadaAfgoybbhXcbhQincbhwcbhLdninaoalfhKaoybbgYaX7aLVhLawcP0meaKhoaYhXawcefgwaQfai6mbkkcbhXarc;qofhwincwh8AcwhEdnaLaX93gocFeGg3cs0mbclhEa3ci0mba3cb9hcethEkdnaocw4cFeGg3cs0mbclh8Aa3ci0mba3cb9hceth8Aka8AaEfh3awydbh5cwh8AcwhEdnaocz4cFeGg8Ecs0mbclhEa8Eci0mba8Ecb9hcethEka3a5fh3dnaocFFFFb0mbclh8AaocFFF8F0mbaocFFFr0ceth8Akawa3aEfa8AfBdbawclfhwaXcefgXcw9hmbkaKhoaYhXaQczfgQai6mbkcbhocehwazhLinawaoaLydbarc;qofaocdtfydb6EhoaLclfhLawcefgwcw9hmbkcihCkcbh3arc;qlfcbcjdz:wjjjb8Aarc;alfcwfcbBdbar9cb83i;alaoclth8Fadhaaqhhakh5inarc;qlfadcba3cufgoaoa30Eal2falz:vjjjb8Aaiahaiah6Ehgdnaqaia39Ra3aqfai6EgYcsfc9WGgoaY9nmbarc;qofaYfcbaoaY9Rz:wjjjb8Akada3al2fh8Jcbh8Kina8Ka8FVcl4hQarc;alfa8Kcdtfh8LaAh8Mcbh8Nina8NaAfhwdndndndndndna8KPldebidkasa8Mc98GgLfhoa5aLfh8Aarc;qlfawc98GgLfRbbhXcwhwinaoRbbawtaXVhXaocefhoawcwfgwca9hmbkaYTmla8Ncith8Ea8JaLfhEcbhKinaERbbhLcwhoa8AhwinawRbbaotaLVhLawcefhwaocwfgoca9hmbkarc;qofaKfaLaX7aQ93a8E486bba8Aalfh8AaEalfhEaLhXaKcefgKaY9hmbxlkkaYTmia8Mc9:Ghoa8NcitcwGhEarc;qlfawceVfRbbcwtarc;qlfawc9:GfRbbVhLarc;qofhwaghXinawa5aofRbbcwtaaaofRbbVg8AaL9RgLcetaLcztcz91cs47cFFiGaE486bbaoalfhoawcefhwa8AhLa3aXcufgX9hmbxikkaYTmda8Jawfhoarc;qlfawfRbbhLarc;qofhwaghXinawaoRbbg8AaL9RgLcetaLcKtcK91cr4786bbawcefhwaoalfhoa8AhLa3aXcufgX9hmbxdkkaYTmeka8LydbhEcbhKarc;qofhoincdhLcbhwinaLaoawfRbbcb9hfhLawcefgwcz9hmbkclhXcbhwinaXaoawfRbbcd0fhXawcefgwcz9hmbkcwh8Acbhwina8AaoawfRbbcP0fh8Aawcefgwcz9hmbkaLaXaLaX6Egwa8Aawa8A6Egwczawcz6EaEfhEaoczfhoaKczfgKaY6mbka8LaEBdbka8Mcefh8Ma8Ncefg8Ncl9hmbka8Kcefg8KaC9hmbkaaamfhaahaxfhha5amfh5a3axfg3ai6mbkcbhocehwaPhLinawaoaLydbarc;alfaocdtfydb6EhoaLclfhLawcefgXhwaCaX9hmbkaraAcd4fa8FcdVaoaocdSE86bbaAclfgAal6mbkkabaefh8Kabcefhoalcd4gecbaDEhkadcefhOarc;abfceVhHcbhmdndninaiam9nmearc;qofcbcjdz:wjjjb8Aa8Kao9Rak6mdadamal2gwfhxcbh8JaOawfhzaocbakz:wjjjbghakfh5aqaiam9Ramaqfai6Egscsfgocl4cifcd4hCaoc9WGg8LThPindndndndndndndndndndnaDTmbara8Jcd4fRbbgLciGPlbedlbkasTmdaxa8Jfhoarc;abfa8JfRbbhLarc;qofhwashXinawaoRbbg8AaL9RgLcetaLcKtcK91cr4786bbawcefhwaoalfhoa8AhLaXcufgXmbxikkasTmia8JcitcwGhEarc;abfa8JceVfRbbcwtarc;abfa8Jc9:GgofRbbVhLaxaofhoarc;qofhwashXinawao8Vbbg8AaL9RgLcetaLcztcz91cs47cFFiGaE486bbawcefhwaoalfhoa8AhLaXcufgXmbxdkkaHa8Jc98GgEfhoazaEfh8Aarc;abfaEfRbbhXcwhwinaoRbbawtaXVhXaocefhoawcwfgwca9hmbkasTmbaLcl4hYa8JcitcKGh3axaEfhEcbhKinaERbbhLcwhoa8AhwinawRbbaotaLVhLawcefhwaocwfgoca9hmbkarc;qofaKfaLaX7aY93a3486bba8Aalfh8AaEalfhEaLhXaKcefgKas9hmbkkaDmbcbhoxlka8LTmbcbhodninarc;qofaofgwcwf8Pibaw8Pib:e9qTmeaoczfgoa8L9pmdxbkkdnavmbcehoxikcbhEaChKaChYinarc;qofaEfgocwf8Pibhyao8Pibh8PcdhLcbhwinaLaoawfRbbcb9hfhLawcefgwcz9hmbkclhXcbhwinaXaoawfRbbcd0fhXawcefgwcz9hmbkcwh8Acbhwina8AaoawfRbbcP0fh8Aawcefgwcz9hmbkaLaXaLaX6Egoa8Aaoa8A6Egoczaocz6EaYfhYaocucbaya8P:e9cb9sEgwaoaw6EaKfhKaEczfgEa8L9pmdxbkkaha8Jcd4fgoaoRbbcda8JcetcoGtV86bbxikdnaKas6mbaYas6mbaha8Jcd4fgoaoRbbcia8JcetcoGtV86bba8Ka59Ras6mra5arc;qofasz:vjjjbasfh5xikaKaY9phokaha8Jcd4fgwawRbbaoa8JcetcoGtV86bbka8Ka59RaC6mla5cbaCz:wjjjbgAaCfhYdndna8LmbaPhoxekdna8KaY9RcK9pmbaPhoxekaocdtc:q1jjbfcj1jjbaDEg5ydxggcetc;:FFFeGh8Fcuh3cuagtcu7cFeGhacbh8Marc;qofhLinarc;qofa8MfhQczhEdndndnagPDbeeeeeeedekcucbaQcwf8PibaQ8Pib:e9cb9sEhExekcbhoa8FhEinaEaaaLaofRbb9nfhEaocefgocz9hmbkkcih8Ecbh8Ainczhwdndndna5a8AcdtfydbgKPDbeeeeeeedekcucbaQcwf8PibaQ8Pib:e9cb9sEhwxekaKcetc;:FFFeGhwcuaKtcu7cFeGhXcbhoinawaXaLaofRbb9nfhwaocefgocz9hmbkkdndnawaE6mbaKa39hmeawaE9hmea5a8EcdtfydbcwSmeka8Ah8EawhEka8Acefg8Aci9hmbkaAa8Mco4fgoaoRbba8Ea8Mci4coGtV86bbdndndna5a8Ecdtfydbg3PDdbbbbbbbebkdncwa39Tg8ETmbcua3tcu7hwdndna3ceSmbcbh8NaLhQinaQhoa8Eh8AcbhXinaoRbbgEawcFeGgKaEaK6EaXa3tVhXaocefhoa8Acufg8AmbkaYaX86bbaQa8EfhQaYcefhYa8Na8Efg8Ncz6mbxdkkcbh8NaLhQinaQhoa8Eh8AcbhXinaoRbbgEawcFeGgKaEaK6EaXcetVhXaocefhoa8Acufg8AmbkaYaX:T9cFe:d9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:9ca188bbaQa8EfhQaYcefhYa8Na8Efg8Ncz6mbkkcbhoinaYaLaofRbbgX86bbaYaXawcFeG9pfhYaocefgocz9hmbxikkdna3ceSmbinaYcb86bbaYcefhYxbkkinaYcb86bbaYcefhYxbkkaYaQ8Pbb83bbaYcwfaQcwf8Pbb83bbaYczfhYka8Mczfg8Ma8L9pgomeaLczfhLa8KaY9RcK9pmbkkaoTmlaYh5aYTmlka8Jcefg8Jal9hmbkarc;abfaxascufal2falz:vjjjb8Aasamfhma5hoa5mbkcbhwxdkdna8Kao9RakalfgwcKcaaDEgLawaL0EgX9pmbcbhwxdkdnawaL9pmbaocbaXaw9Rgwz:wjjjbawfhokaoarc;adfalz:vjjjbalfhodnaDTmbaoaraez:vjjjbaefhokaoab9Rhwxekcbhwkarc;qwf8Kjjjjbawk5babaeadaialcdcbyd;C:kjjbz:bjjjbk9reduaecd4gdaefgicaaica0Eabcj;abae9Uc;WFbGcjdaeca0Egifcufai9Uae2aiadfaicl4cifcd4f2fcefkmbcbabBd;C:kjjbk:Ese5u8Jjjjjbc;ae9Rgl8Kjjjjbcbhvdnaici9UgocHfae0mbabcbyd;m:kjjbgrc;GeV86bbalc;abfcFecjez:wjjjb8AalcUfgw9cu83ibalc8WfgD9cu83ibalcyfgq9cu83ibalcafgk9cu83ibalcKfgx9cu83ibalczfgm9cu83ibal9cu83iwal9cu83ibabaefc9WfhPabcefgsaofhednaiTmbcmcsarcb9kgzEhHcbhOcbhAcbhCcbhXcbhQindnaeaP9nmbcbhvxikaQcufhvadaCcdtfgLydbhKaLcwfydbhYaLclfydbh8AcbhEdndndninalc;abfavcsGcitfgoydlh3dndndnaoydbgoaK9hmba3a8ASmekdnaoa8A9hmba3aY9hmbaEcefhExekaoaY9hmea3aK9hmeaEcdfhEkaEc870mdaXcufhvaLaEciGcx2goc;i1jjbfydbcdtfydbh3aLaoc;e1jjbfydbcdtfydbh8AaLaoc;a1jjbfydbcdtfydbhKcbhodnindnalavcsGcdtfydba39hmbaohYxdkcuhYavcufhvaocefgocz9hmbkkaOa3aOSgvaYce9iaYaH9oVgoGfhOdndndncbcsavEaYaoEgvcs9hmbarce9imba3a3aAa3cefaASgvEgAcefSmecmcsavEhvkasavaEcdtc;WeGV86bbavcs9hmea3aA9Rgvcetavc8F917hvinaeavcFb0crtavcFbGV86bbaecefheavcje6hoavcr4hvaoTmbka3hAxvkcPhvasaEcdtcPV86bba3hAkavTmiavaH9omicdhocehEaQhYxlkavcufhvaEclfgEc;ab9hmbkkdnaLceaYaOSceta8AaOSEcx2gvc;a1jjbfydbcdtfydbgKTaLavc;e1jjbfydbcdtfydbg8AceSGaLavc;i1jjbfydbcdtfydbg3cdSGaOcb9hGazGg5ce9hmbaw9cu83ibaD9cu83ibaq9cu83ibak9cu83ibax9cu83ibam9cu83ibal9cu83iwal9cu83ibcbhOkcbhEaXcufgvhodnindnalaocsGcdtfydba8A9hmbaEhYxdkcuhYaocufhoaEcefgEcz9hmbkkcbhodnindnalavcsGcdtfydba39hmbaohExdkcuhEavcufhvaocefgocz9hmbkkaOaKaOSg8EfhLdndnaYcm0mbaYcefhYxekcbcsa8AaLSgvEhYaLavfhLkdndnaEcm0mbaEcefhExekcbcsa3aLSgvEhEaLavfhLkc9:cua8EEh8FcbhvaEaYcltVgacFeGhodndndninavc:W1jjbfRbbaoSmeavcefgvcz9hmbxdkka5aKaO9havcm0VVmbasavc;WeV86bbxekasa8F86bbaeaa86bbaecefhekdna8EmbaKaA9Rgvcetavc8F917hvinaeavcFb0gocrtavcFbGV86bbavcr4hvaecefheaombkaKhAkdnaYcs9hmba8AaA9Rgvcetavc8F917hvinaeavcFb0gocrtavcFbGV86bbavcr4hvaecefheaombka8AhAkdnaEcs9hmba3aA9Rgvcetavc8F917hvinaeavcFb0gocrtavcFbGV86bbavcr4hvaecefheaombka3hAkalaXcdtfaKBdbaXcefcsGhvdndnaYPzbeeeeeeeeeeeeeebekalavcdtfa8ABdbaXcdfcsGhvkdndnaEPzbeeeeeeeeeeeeeebekalavcdtfa3BdbavcefcsGhvkcihoalc;abfaQcitfgEaKBdlaEa8ABdbaQcefcsGhYcdhEavhXaLhOxekcdhoalaXcdtfa3BdbcehEaXcefcsGhXaQhYkalc;abfaYcitfgva8ABdlava3Bdbalc;abfaQaEfcsGcitfgva3BdlavaKBdbascefhsaQaofcsGhQaCcifgCai6mbkkdnaeaP9nmbcbhvxekcbhvinaeavfavc:W1jjbfRbb86bbavcefgvcz9hmbkaeab9Ravfhvkalc;aef8KjjjjbavkZeeucbhddninadcefgdc8F0meceadtae6mbkkadcrfcFeGcr9Uci2cdfabci9U2cHfkmbcbabBd;m:kjjbk:Adewu8Jjjjjbcz9Rhlcbhvdnaicvfae0mbcbhvabcbRb;m:kjjbc;qeV86bbal9cb83iwabcefhoabaefc98fhrdnaiTmbcbhwcbhDindnaoar6mbcbskadaDcdtfydbgqalcwfawaqav9Rgvavc8F91gv7av9Rc507gwcdtfgkydb9Rgvc8E91c9:Gavcdt7awVhvinaoavcFb0gecrtavcFbGV86bbavcr4hvaocefhoaembkakaqBdbaqhvaDcefgDai9hmbkkdnaoar9nmbcbskaocbBbbaoab9RclfhvkavkBeeucbhddninadcefgdc8F0meceadtae6mbkkadcwfcFeGcr9Uab2cvfk:bvli99dui99ludnaeTmbcuadcetcuftcu7:Zhvdndncuaicuftcu7:ZgoJbbbZMgr:lJbbb9p9DTmbar:Ohwxekcjjjj94hwkcbhicbhDinalclfIdbgrJbbbbJbbjZalIdbgq:lar:lMalcwfIdbgk:lMgr:varJbbbb9BEgrNhxaqarNhrdndnakJbbbb9GTmbaxhqxekJbbjZar:l:tgqaq:maxJbbbb9GEhqJbbjZax:l:tgxax:marJbbbb9GEhrkdndnalcxfIdbgxJbbj:;axJbbj:;9GEgkJbbjZakJbbjZ9FEavNJbbbZJbbb:;axJbbbb9GEMgx:lJbbb9p9DTmbax:Ohmxekcjjjj94hmkdndnaqJbbj:;aqJbbj:;9GEgxJbbjZaxJbbjZ9FEaoNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:OhPxekcjjjj94hPkdndnarJbbj:;arJbbj:;9GEgqJbbjZaqJbbjZ9FEaoNJbbbZJbbb:;arJbbbb9GEMgr:lJbbb9p9DTmbar:Ohsxekcjjjj94hskdndnadcl9hmbabaifgzas86bbazcifam86bbazcdfaw86bbazcefaP86bbxekabaDfgzas87ebazcofam87ebazclfaw87ebazcdfaP87ebkalczfhlaiclfhiaDcwfhDaecufgembkkk;hlld99eud99eudnaeTmbdndncuaicuftcu7:ZgvJbbbZMgo:lJbbb9p9DTmbao:Ohixekcjjjj94hikaic;8FiGhrinabcofcicdalclfIdb:lalIdb:l9EgialcwfIdb:lalaicdtfIdb:l9EEgialcxfIdb:lalaicdtfIdb:l9EEgiarV87ebdndnJbbj:;JbbjZalaicdtfIdbJbbbb9DEgoalaicd7cdtfIdbJ;Zl:1ZNNgwJbbj:;awJbbj:;9GEgDJbbjZaDJbbjZ9FEavNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohqxekcjjjj94hqkabcdfaq87ebdndnalaicefciGcdtfIdbJ;Zl:1ZNaoNgwJbbj:;awJbbj:;9GEgDJbbjZaDJbbjZ9FEavNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohqxekcjjjj94hqkabaq87ebdndnaoalaicufciGcdtfIdbJ;Zl:1ZNNgoJbbj:;aoJbbj:;9GEgwJbbjZawJbbjZ9FEavNJbbbZJbbb:;aoJbbbb9GEMgo:lJbbb9p9DTmbao:Ohixekcjjjj94hikabclfai87ebabcwfhbalczfhlaecufgembkkk;3viDue99eu8Jjjjjbcjd9Rgo8Kjjjjbadcd4hrdndndndnavcd9hmbadcl6meaohwarhDinawc:CuBdbawclfhwaDcufgDmbkaeTmiadcl6mdarcdthqalhkcbhxinaohwakhDarhminawawydbgPcbaDIdbgs:8cL4cFeGc:cufasJbbbb9BEgzaPaz9kEBdbaDclfhDawclfhwamcufgmmbkakaqfhkaxcefgxaeSmixbkkaeTmdxekaeTmekarcdthkavce9hhqadcl6hdcbhxindndndnaqmbadmdc:CuhDalhwarhminaDcbawIdbgs:8cL4cFeGc:cufasJbbbb9BEgPaDaP9kEhDawclfhwamcufgmmbxdkkc:CuhDdndnavPleddbdkadmdaohwalhmarhPinawcbamIdbgs:8cL4cFeGgzc;:bazc;:b0Ec:cufasJbbbb9BEBdbamclfhmawclfhwaPcufgPmbxdkkadmecbhwarhminaoawfcbalawfIdbgs:8cL4cFeGgPc8AaPc8A0Ec:cufasJbbbb9BEBdbawclfhwamcufgmmbkkadmbcbhwarhPinaDhmdnavceSmbaoawfydbhmkdndnalawfIdbgscjjj;8iamai9RcefgmcLt9R::NJbbbZJbbb:;asJbbbb9GEMgs:lJbbb9p9DTmbas:Ohzxekcjjjj94hzkabawfazcFFFrGamcKtVBdbawclfhwaPcufgPmbkkabakfhbalakfhlaxcefgxae9hmbkkaocjdf8Kjjjjbk;YqdXui998Jjjjjbc:qd9Rgv8Kjjjjbavc:Sefcbc;Kbz:wjjjb8AcbhodnadTmbcbhoaiTmbdndnabaeSmbaehrxekavcuadcdtgwadcFFFFi0Ecbyd;u:kjjbHjjjjbbgrBd:SeavceBd:mdaraeawz:vjjjb8Akavc:GefcwfcbBdbav9cb83i:Geavc:Gefaradaiavc:Sefz:ojjjbavyd:GehDadci9Ugqcbyd;u:kjjbHjjjjbbheavc:Sefavyd:mdgkcdtfaeBdbavakcefgwBd:mdaecbaqz:wjjjbhxavc:SefawcdtfcuaicdtaicFFFFi0Ecbyd;u:kjjbHjjjjbbgmBdbavakcdfgPBd:mdalc;ebfhsaDheamhwinawalIdbasaeydbgzcwazcw6EcdtfIdbMUdbaeclfheawclfhwaicufgimbkavc:SefaPcdtfcuaqcdtadcFFFF970Ecbyd;u:kjjbHjjjjbbgPBdbdnadci6mbarheaPhwaqhiinawamaeydbcdtfIdbamaeclfydbcdtfIdbMamaecwfydbcdtfIdbMUdbaecxfheawclfhwaicufgimbkkakcifhoalc;ebfhHavc;qbfhOavheavyd:KehAavyd:OehCcbhzcbhwcbhXcehQinaehLcihkarawci2gKcdtfgeydbhsaeclfydbhdabaXcx2fgicwfaecwfydbgYBdbaiclfadBdbaiasBdbaxawfce86bbaOaYBdwaOadBdlaOasBdbaPawcdtfcbBdbdnazTmbcihkaLhiinaOakcdtfaiydbgeBdbakaeaY9haeas9haead9hGGfhkaiclfhiazcufgzmbkkaXcefhXcbhzinaCaAarazaKfcdtfydbcdtgifydbcdtfgYheaDaifgdydbgshidnasTmbdninaeydbawSmeaeclfheaicufgiTmdxbkkaeaYascdtfc98fydbBdbadadydbcufBdbkazcefgzci9hmbkdndnakTmbcuhwJbbbbh8Acbhdavyd:KehYavyd:OehKindndnaDaOadcdtfydbcdtgzfydbgembadcefhdxekadcs0hiamazfgsIdbhEasalcbadcefgdaiEcdtfIdbaHaecwaecw6EcdtfIdbMg3Udba3aE:th3aecdthiaKaYazfydbcdtfheinaPaeydbgzcdtfgsa3asIdbMgEUdbaEa8Aa8AaE9DgsEh8AazawasEhwaeclfheaic98fgimbkkadak9hmbkawcu9hmekaQaq9pmdindnaxaQfRbbmbaQhwxdkaqaQcefgQ9hmbxikkakczakcz6EhzaOheaLhOawcu9hmbkkaocdtavc:Seffc98fhedninaoTmeaeydbcbyd;q:kjjbH:bjjjbbaec98fheaocufhoxbkkavc:qdf8Kjjjjbk;IlevucuaicdtgvaicFFFFi0Egocbyd;u:kjjbHjjjjbbhralalyd9GgwcdtfarBdbalawcefBd9GabarBdbaocbyd;u:kjjbHjjjjbbhralalyd9GgocdtfarBdbalaocefBd9GabarBdlcuadcdtadcFFFFi0Ecbyd;u:kjjbHjjjjbbhralalyd9GgocdtfarBdbalaocefBd9GabarBdwabydbcbavz:wjjjb8Aadci9UhDdnadTmbabydbhoaehladhrinaoalydbcdtfgvavydbcefBdbalclfhlarcufgrmbkkdnaiTmbabydbhlabydlhrcbhvaihoinaravBdbarclfhralydbavfhvalclfhlaocufgombkkdnadci6mbabydlhrabydwhvcbhlinaecwfydbhoaeclfydbhdaraeydbcdtfgwawydbgwcefBdbavawcdtfalBdbaradcdtfgdadydbgdcefBdbavadcdtfalBdbaraocdtfgoaoydbgocefBdbavaocdtfalBdbaecxfheaDalcefgl9hmbkkdnaiTmbabydlheabydbhlinaeaeydbalydb9RBdbalclfhlaeclfheaicufgimbkkkQbabaeadaic;K1jjbz:njjjbkQbabaeadaic;m:jjjbz:njjjbk9DeeuabcFeaicdtz:wjjjbhlcbhbdnadTmbindnalaeydbcdtfgiydbcu9hmbaiabBdbabcefhbkaeclfheadcufgdmbkkabk:Vvioud9:du8Jjjjjbc;Wa9Rgl8Kjjjjbcbhvalcxfcbc;Kbz:wjjjb8AalcuadcitgoadcFFFFe0Ecbyd;u:kjjbHjjjjbbgrBdxalceBd2araeadaicez:tjjjbalcuaoadcjjjjoGEcbyd;u:kjjbHjjjjbbgwBdzadcdthednadTmbabhiinaiavBdbaiclfhiadavcefgv9hmbkkawaefhDalabBdwalawBdl9cbhqindnadTmbaq9cq9:hkarhvaDhiadheinaiav8Pibak1:NcFrG87ebavcwfhvaicdfhiaecufgembkkalclfaq:NceGcdtfydbhxalclfaq9ce98gq:NceGcdtfydbhmalc;Wbfcbcjaz:wjjjb8AaDhvadhidnadTmbinalc;Wbfav8VebcdtfgeaeydbcefBdbavcdfhvaicufgimbkkcbhvcbhiinalc;WbfavfgeydbhoaeaiBdbaoaifhiavclfgvcja9hmbkadhvdndnadTmbinalc;WbfaDamydbgicetf8VebcdtfgeaeydbgecefBdbaxaecdtfaiBdbamclfhmavcufgvmbkaq9cv9smdcbhvinabawydbcdtfavBdbawclfhwadavcefgv9hmbxdkkaq9cv9smekkclhvdninavc98Smealcxfavfydbcbyd;q:kjjbH:bjjjbbavc98fhvxbkkalc;Waf8Kjjjjbk:Jwliuo99iud9:cbhv8Jjjjjbca9Rgoczfcwfcbyd:8:kjjbBdbaocb8Pd:0:kjjb83izaocwfcbyd;i:kjjbBdbaocb8Pd;a:kjjb83ibaicd4hrdndnadmbJFFuFhwJFFuuhDJFFuuhqJFFuFhkJFFuuhxJFFuFhmxekarcdthPaehsincbhiinaoczfaifgzasaifIdbgwazIdbgDaDaw9EEUdbaoaifgzawazIdbgDaDaw9DEUdbaiclfgicx9hmbkasaPfhsavcefgvad9hmbkaoIdKhDaoIdwhwaoIdChqaoIdlhkaoIdzhxaoIdbhmkdnadTmbJbbbbJbFu9hJbbbbamax:tgmamJbbbb9DEgmakaq:tgkakam9DEgkawaD:tgwawak9DEgw:vawJbbbb9BEhwdnalmbarcdthoindndnaeclfIdbaq:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikai:S9cC:ghHdndnaeIdbax:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikaHai:S:ehHdndnaecwfIdbaD:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikabaHai:T9cy:g:e83ibaeaofheabcwfhbadcufgdmbxdkkarcdthoindndnaeIdbax:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikai:SgH9ca:gaH9cz:g9cjjj;4s:d:eaH9cFe:d:e9cF:bj;4:pj;ar:d9c:bd9:9c:p;G:d;4j:E;ar:d9cH9:9c;d;H:W:y:m:g;d;Hb:d9cv9:9c;j:KM;j:KM;j:Kd:dhOdndnaeclfIdbaq:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikai:SgH9ca:gaH9cz:g9cjjj;4s:d:eaH9cFe:d:e9cF:bj;4:pj;ar:d9c:bd9:9c:p;G:d;4j:E;ar:d9cH9:9c;d;H:W:y:m:g;d;Hb:d9cq9:9cM;j:KM;j:KM;jl:daO:ehOdndnaecwfIdbaD:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikabaOai:SgH9ca:gaH9cz:g9cjjj;4s:d:eaH9cFe:d:e9cF:bj;4:pj;ar:d9c:bd9:9c:p;G:d;4j:E;ar:d9cH9:9c;d;H:W:y:m:g;d;Hb:d9cC9:9c:KM;j:KM;j:KMD:d:e83ibaeaofheabcwfhbadcufgdmbkkk9teiucbcbyd;y:kjjbgeabcifc98GfgbBd;y:kjjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;teeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk:3eedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdxaialBdwaialBdlaialBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabk9teiucbcbyd;y:kjjbgeabcrfc94GfgbBd;y:kjjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik9:eiuZbhedndncbyd;y:kjjbgdaecztgi9nmbcuheadai9RcFFifcz4nbcuSmekadhekcbabae9Rcifc98Gcbyd;y:kjjbfgdBd;y:kjjbdnadZbcztge9nmbadae9RcFFifcz4nb8Akkk;Qddbcjwk;mdbbbbdbbblbbbwbbbbbbbebbbdbbblbbbwbbbbbbbbbbbbbbbb4:h9w9N94:P:gW:j9O:ye9Pbbbbbbebbbdbbbebbbdbbbbbbbdbbbbbbbebbbbbbb:l29hZ;69:9kZ;N;76Z;rg97Z;z;o9xZ8J;B85Z;:;u9yZ;b;k9HZ:2;Z9DZ9e:l9mZ59A8KZ:r;T3Z:A:zYZ79OHZ;j4::8::Y:D9V8:bbbb9s:49:Z8R:hBZ9M9M;M8:L;z;o8:;8:PG89q;x:J878R:hQ8::M:B;e87bbbbbbjZbbjZbbjZ:E;V;N8::Y:DsZ9i;H;68:xd;R8:;h0838:;W:NoZbbbb:WV9O8:uf888:9i;H;68:9c9G;L89;n;m9m89;D8Ko8:bbbbf:8tZ9m836ZS:2AZL;zPZZ818EZ9e:lxZ;U98F8:819E;68:FFuuFFuuFFuuFFuFFFuFFFuFbc;mqkzebbbebbbdbbb9G:vbb",e=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var s,r=WebAssembly.instantiate(n(t),{}).then(function(g){s=g.instance,s.exports.__wasm_call_ctors(),s.exports.meshopt_encodeVertexVersion(0),s.exports.meshopt_encodeIndexVersion(1)});function n(g){for(var b=new Uint8Array(g.length),u=0;u<g.length;++u){var m=g.charCodeAt(u);b[u]=m>96?m-97:m>64?m-39:m+4}for(var p=0,u=0;u<g.length;++u)b[p++]=b[u]<60?e[b[u]]:(b[u]-60)*64+b[++u];return b.buffer.slice(0,p)}function a(g){if(!g)throw new Error("Assertion failed")}function i(g){return new Uint8Array(g.buffer,g.byteOffset,g.byteLength)}function o(g,b,u,m){var p=s.exports.sbrk,y=p(b.length*4),v=p(u*4),x=new Uint8Array(s.exports.memory.buffer),M=i(b);x.set(M,y),m&&m(y,y,b.length,u);var S=g(v,y,b.length,u);x=new Uint8Array(s.exports.memory.buffer);var T=new Uint32Array(u);new Uint8Array(T.buffer).set(x.subarray(v,v+u*4)),M.set(x.subarray(y,y+b.length*4)),p(y-p(0));for(var A=0;A<b.length;++A)b[A]=T[b[A]];return[T,S]}function c(g,b,u,m){var p=s.exports.sbrk,y=p(u*4),v=p(u*m),x=new Uint8Array(s.exports.memory.buffer);x.set(i(b),v),g(y,v,u,m),x=new Uint8Array(s.exports.memory.buffer);var M=new Uint32Array(u);return new Uint8Array(M.buffer).set(x.subarray(y,y+u*4)),p(y-p(0)),M}function l(g,b,u,m,p){var y=s.exports.sbrk,v=y(b),x=y(m*p),M=new Uint8Array(s.exports.memory.buffer);M.set(i(u),x);var S=g(v,b,x,m,p),T=new Uint8Array(S);return T.set(M.subarray(v,v+S)),y(v-y(0)),T}function d(g){for(var b=0,u=0;u<g.length;++u){var m=g[u];b=b<m?m:b}return b}function f(g,b){if(a(b==2||b==4),b==4)return new Uint32Array(g.buffer,g.byteOffset,g.byteLength/4);var u=new Uint16Array(g.buffer,g.byteOffset,g.byteLength/2);return new Uint32Array(u)}function h(g,b,u,m,p,y,v){var x=s.exports.sbrk,M=x(u*m),S=x(u*y),T=new Uint8Array(s.exports.memory.buffer);T.set(i(b),S),g(M,u,m,p,S,v);var A=new Uint8Array(u*m);return A.set(T.subarray(M,M+u*m)),x(M-x(0)),A}return{ready:r,supported:!0,reorderMesh:function(g,b,u){var m=b?u?s.exports.meshopt_optimizeVertexCacheStrip:s.exports.meshopt_optimizeVertexCache:void 0;return o(s.exports.meshopt_optimizeVertexFetchRemap,g,d(g)+1,m)},reorderPoints:function(g,b){return a(g instanceof Float32Array),a(g.length%b==0),a(b>=3),c(s.exports.meshopt_spatialSortRemap,g,g.length/b,b*4)},encodeVertexBuffer:function(g,b,u){a(u>0&&u<=256),a(u%4==0);var m=s.exports.meshopt_encodeVertexBufferBound(b,u);return l(s.exports.meshopt_encodeVertexBuffer,m,g,b,u)},encodeIndexBuffer:function(g,b,u){a(u==2||u==4),a(b%3==0);var m=f(g,u),p=s.exports.meshopt_encodeIndexBufferBound(b,d(m)+1);return l(s.exports.meshopt_encodeIndexBuffer,p,m,b,4)},encodeIndexSequence:function(g,b,u){a(u==2||u==4);var m=f(g,u),p=s.exports.meshopt_encodeIndexSequenceBound(b,d(m)+1);return l(s.exports.meshopt_encodeIndexSequence,p,m,b,4)},encodeGltfBuffer:function(g,b,u,m){var p={ATTRIBUTES:this.encodeVertexBuffer,TRIANGLES:this.encodeIndexBuffer,INDICES:this.encodeIndexSequence};return a(p[m]),p[m](g,b,u)},encodeFilterOct:function(g,b,u,m){return a(u==4||u==8),a(m>=1&&m<=16),h(s.exports.meshopt_encodeFilterOct,g,b,u,m,16)},encodeFilterQuat:function(g,b,u,m){return a(u==8),a(m>=4&&m<=16),h(s.exports.meshopt_encodeFilterQuat,g,b,u,m,16)},encodeFilterExp:function(g,b,u,m,p){a(u>0&&u%4==0),a(m>=1&&m<=24);var y={Separate:0,SharedVector:1,SharedComponent:2,Clamped:3};return h(s.exports.meshopt_encodeFilterExp,g,b,u,m,u,p?y[p]:1)}}})();var ta=(function(){var t="b9H79Tebbbe8Fv9Gbb9Gvuuuuueu9Giuuub9Geueu9Giuuueuikqbeeedddillviebeoweuec:W:Odkr;leDo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9KW9J9V9KW9wWVtW949c919M9MWVbeY9TW79O9V9Wt9F9KW9J9V9KW69U9KW949c919M9MWVbdE9TW79O9V9Wt9F9KW9J9V9KW69U9KW949tWG91W9U9JWbiL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9p9JtblK9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9r919HtbvL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVT949Wbol79IV9Rbrq:S86qdbk;jYi5ud9:du8Jjjjjbcj;kb9Rgv8Kjjjjbc9:hodnalTmbcuhoaiRbbgrc;WeGc:Ge9hmbarcsGgwce0mbc9:hoalcufadcd4cbawEgDadfgrcKcaawEgqaraq0Egk6mbaicefhxcj;abad9Uc;WFbGcjdadca0EhmaialfgPar9Rgoadfhsavaoadz1jjjbgzceVhHcbhOdndninaeaO9nmeaPax9RaD6mdamaeaO9RaOamfgoae6EgAcsfglc9WGhCabaOad2fhXaAcethQaxaDfhiaOaeaoaeao6E9RhLalcl4cifcd4hKazcj;cbfaAfhYcbh8AazcjdfhEaHh3incbhodnawTmbaxa8Acd4fRbbhokaocFeGh5cbh8Eazcj;cbfhqinaih8Fdndndndna5a8Ecet4ciGgoc9:fPdebdkaPa8F9RaA6mrazcj;cbfa8EaA2fa8FaAz1jjjb8Aa8FaAfhixdkazcj;cbfa8EaA2fcbaAz:jjjjb8Aa8FhixekaPa8F9RaK6mva8FaKfhidnaCTmbaPai9RcK6mbaocdtc:q1jjbfcj1jjbawEhaczhrcbhlinargoc9Wfghaqfhrdndndndndndnaaa8Fahco4fRbbalcoG4ciGcdtfydbPDbedvivvvlvkar9cb83bbarcwf9cb83bbxlkarcbaiRbdai8Xbb9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:gg9cjjjjjz:dg8J9qE86bbaqaofgrcGfag9c8F1:NghcKtc8F91aicdfa8J9c8N1:Nfg8KRbbG86bbarcVfcba8KahcjeGcr4fghRbbag9cjjjjjl:dg8J9qE86bbarc7fcbaha8J9c8L1:NfghRbbag9cjjjjjd:dg8J9qE86bbarctfcbaha8J9c8K1:NfghRbbag9cjjjjje:dg8J9qE86bbarc91fcbaha8J9c8J1:NfghRbbag9cjjjj;ab:dg8J9qE86bbarc4fcbaha8J9cg1:NfghRbbag9cjjjja:dg8J9qE86bbarc93fcbaha8J9ch1:NfghRbbag9cjjjjz:dgg9qE86bbarc94fcbahag9ca1:NfghRbbai8Xbe9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:gg9cjjjjjz:dg8J9qE86bbarc95fag9c8F1:NgicKtc8F91aha8J9c8N1:NfghRbbG86bbarc96fcbahaicjeGcr4fgiRbbag9cjjjjjl:dg8J9qE86bbarc97fcbaia8J9c8L1:NfgiRbbag9cjjjjjd:dg8J9qE86bbarc98fcbaia8J9c8K1:NfgiRbbag9cjjjjje:dg8J9qE86bbarc99fcbaia8J9c8J1:NfgiRbbag9cjjjj;ab:dg8J9qE86bbarc9:fcbaia8J9cg1:NfgiRbbag9cjjjja:dg8J9qE86bbarcufcbaia8J9ch1:NfgiRbbag9cjjjjz:dgg9qE86bbaiag9ca1:NfhixikaraiRblaiRbbghco4g8Ka8KciSg8KE86bbaqaofgrcGfaiclfa8Kfg8KRbbahcl4ciGg8La8LciSg8LE86bbarcVfa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc7fa8Ka8Lfg8KRbbahciGghahciSghE86bbarctfa8Kahfg8KRbbaiRbeghco4g8La8LciSg8LE86bbarc91fa8Ka8Lfg8KRbbahcl4ciGg8La8LciSg8LE86bbarc4fa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc93fa8Ka8Lfg8KRbbahciGghahciSghE86bbarc94fa8Kahfg8KRbbaiRbdghco4g8La8LciSg8LE86bbarc95fa8Ka8Lfg8KRbbahcl4ciGg8La8LciSg8LE86bbarc96fa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc97fa8Ka8Lfg8KRbbahciGghahciSghE86bbarc98fa8KahfghRbbaiRbigico4g8Ka8KciSg8KE86bbarc99faha8KfghRbbaicl4ciGg8Ka8KciSg8KE86bbarc9:faha8KfghRbbaicd4ciGg8Ka8KciSg8KE86bbarcufaha8KfgrRbbaiciGgiaiciSgiE86bbaraifhixdkaraiRbwaiRbbghcl4g8Ka8KcsSg8KE86bbaqaofgrcGfaicwfa8Kfg8KRbbahcsGghahcsSghE86bbarcVfa8KahfghRbbaiRbeg8Kcl4g8La8LcsSg8LE86bbarc7faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarctfaha8KfghRbbaiRbdg8Kcl4g8La8LcsSg8LE86bbarc91faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc4faha8KfghRbbaiRbig8Kcl4g8La8LcsSg8LE86bbarc93faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc94faha8KfghRbbaiRblg8Kcl4g8La8LcsSg8LE86bbarc95faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc96faha8KfghRbbaiRbvg8Kcl4g8La8LcsSg8LE86bbarc97faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc98faha8KfghRbbaiRbog8Kcl4g8La8LcsSg8LE86bbarc99faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc9:faha8KfghRbbaiRbrgicl4g8Ka8KcsSg8KE86bbarcufaha8KfgrRbbaicsGgiaicsSgiE86bbaraifhixekarai8Pbb83bbarcwfaicwf8Pbb83bbaiczfhikdnaoaC9pmbalcdfhlaoczfhraPai9RcL0mekkaoaC6moaimexokaCmva8FTmvkaqaAfhqa8Ecefg8Ecl9hmbkdndndndnawTmbasa8Acd4fRbbgociGPlbedrbkaATmdaza8Afh8Fazcj;cbfhhcbh8EaEhaina8FRbbhraahocbhlinaoahalfRbbgqce4cbaqceG9R7arfgr86bbaoadfhoaAalcefgl9hmbkaacefhaa8Fcefh8FahaAfhha8Ecefg8Ecl9hmbxikkaATmeaza8Afhaazcj;cbfhhcbhoceh8EaYh8FinaEaofhlaa8Vbbhrcbhoinala8FaofRbbcwtahaofRbbgqVc;:FiGce4cbaqceG9R7arfgr87bbaladfhlaLaocefgofmbka8FaQfh8FcdhoaacdfhaahaQfhha8EceGhlcbh8EalmbxdkkaATmbcbaocl49Rh8Eaza8AfRbbhqcwhoa3hlinalRbbaotaqVhqalcefhlaocwfgoca9hmbkcbhhaEh8FaYhainazcj;cbfahfRbbhrcwhoaahlinalRbbaotarVhralaAfhlaocwfgoca9hmbkara8E93aq7hqcbhoa8Fhlinalaqao486bbalcefhlaocwfgoca9hmbka8Fadfh8FaacefhaahcefghaA9hmbkkaEclfhEa3clfh3a8Aclfg8Aad6mbkaXazcjdfaAad2z1jjjb8AazazcjdfaAcufad2fadz1jjjb8AaAaOfhOaihxaimbkc9:hoxdkcbc99aPax9RakSEhoxekc9:hokavcj;kbf8Kjjjjbaok:XseHu8Jjjjjbc;ae9Rgv8Kjjjjbc9:hodnaeci9UgrcHfal0mbcuhoaiRbbgwc;WeGc;Ge9hmbawcsGgDce0mbavc;abfcFecjez:jjjjb8AavcUf9cu83ibavc8Wf9cu83ibavcyf9cu83ibavcaf9cu83ibavcKf9cu83ibavczf9cu83ibav9cu83iwav9cu83ibaialfc9WfhqaicefgwarfhldnaeTmbcmcsaDceSEhkcbhxcbhmcbhrcbhicbhoindnalaq9nmbc9:hoxikdndnawRbbgDc;Ve0mbavc;abfaoaDcu7gPcl4fcsGcitfgsydlhzasydbhHdndnaDcsGgsak9pmbavaiaPfcsGcdtfydbaxasEhDaxasTgOfhxxekdndnascsSmbcehOasc987asamffcefhDxekalcefhDal8SbbgscFeGhPdndnascu9mmbaDhlxekalcvfhlaPcFbGhPcrhsdninaD8SbbgOcFbGastaPVhPaOcu9kmeaDcefhDascrfgsc8J9hmbxdkkaDcefhlkcehOaPce4cbaPceG9R7amfhDkaDhmkavc;abfaocitfgsaDBdbasazBdlavaicdtfaDBdbavc;abfaocefcsGcitfgsaHBdbasaDBdlaocdfhoaOaifhidnadcd9hmbabarcetfgsaH87ebasclfaD87ebascdfaz87ebxdkabarcdtfgsaHBdbascwfaDBdbasclfazBdbxekdnaDcpe0mbaxcefgOavaiaqaDcsGfRbbgscl49RcsGcdtfydbascz6gPEhDavaias9RcsGcdtfydbaOaPfgzascsGgOEhsaOThOdndnadcd9hmbabarcetfgHax87ebaHclfas87ebaHcdfaD87ebxekabarcdtfgHaxBdbaHcwfasBdbaHclfaDBdbkavaicdtfaxBdbavc;abfaocitfgHaDBdbaHaxBdlavaicefgicsGcdtfaDBdbavc;abfaocefcsGcitfgHasBdbaHaDBdlavaiaPfgicsGcdtfasBdbavc;abfaocdfcsGcitfgDaxBdbaDasBdlaocifhoaiaOfhiazaOfhxxekaxcbalRbbgHEgAaDc;:eSgDfhzaHcsGhCaHcl4hXdndnaHcs0mbazcefhOxekazhOavaiaX9RcsGcdtfydbhzkdndnaCmbaOcefhxxekaOhxavaiaH9RcsGcdtfydbhOkdndnaDTmbalcefhDxekalcdfhDal8SbegPcFeGhsdnaPcu9kmbalcofhAascFbGhscrhldninaD8SbbgPcFbGaltasVhsaPcu9kmeaDcefhDalcrfglc8J9hmbkaAhDxekaDcefhDkasce4cbasceG9R7amfgmhAkdndnaXcsSmbaDhsxekaDcefhsaD8SbbglcFeGhPdnalcu9kmbaDcvfhzaPcFbGhPcrhldninas8SbbgDcFbGaltaPVhPaDcu9kmeascefhsalcrfglc8J9hmbkazhsxekascefhskaPce4cbaPceG9R7amfgmhzkdndnaCcsSmbashlxekascefhlas8SbbgDcFeGhPdnaDcu9kmbascvfhOaPcFbGhPcrhDdninal8SbbgscFbGaDtaPVhPascu9kmealcefhlaDcrfgDc8J9hmbkaOhlxekalcefhlkaPce4cbaPceG9R7amfgmhOkdndnadcd9hmbabarcetfgDaA87ebaDclfaO87ebaDcdfaz87ebxekabarcdtfgDaABdbaDcwfaOBdbaDclfazBdbkavc;abfaocitfgDazBdbaDaABdlavaicdtfaABdbavc;abfaocefcsGcitfgDaOBdbaDazBdlavaicefgicsGcdtfazBdbavc;abfaocdfcsGcitfgDaABdbaDaOBdlavaiaHcz6aXcsSVfgicsGcdtfaOBdbaiaCTaCcsSVfhiaocifhokawcefhwaocsGhoaicsGhiarcifgrae6mbkkcbc99alaqSEhokavc;aef8Kjjjjbaok:clevu8Jjjjjbcz9Rhvdnaecvfal9nmbc9:skdnaiRbbc;:eGc;qeSmbcuskav9cb83iwaicefhoaialfc98fhrdnaeTmbdnadcdSmbcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcdtfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgiBdbalaiBdbawcefgwae9hmbxdkkcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcetfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgi87ebalaiBdbawcefgwae9hmbkkcbc99aoarSEk:Lvoeue99dud99eud99dndnadcl9hmbaeTmeindndnabcdfgd8Sbb:Yab8Sbbgi:Ygl:l:tabcefgv8Sbbgo:Ygr:l:tgwJbb;:9cawawNJbbbbawawJbbbb9GgDEgq:mgkaqaicb9iEalMgwawNakaqaocb9iEarMgqaqNMM:r:vglNJbbbZJbbb:;aDEMgr:lJbbb9p9DTmbar:Ohixekcjjjj94hikadai86bbdndnaqalNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkavad86bbdndnawalNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohdxekcjjjj94hdkabad86bbabclfhbaecufgembxdkkaeTmbindndnabclfgd8Ueb:Yab8Uebgi:Ygl:l:tabcdfgv8Uebgo:Ygr:l:tgwJb;:FSawawNJbbbbawawJbbbb9GgDEgq:mgkaqaicb9iEalMgwawNakaqaocb9iEarMgqaqNMM:r:vglNJbbbZJbbb:;aDEMgr:lJbbb9p9DTmbar:Ohixekcjjjj94hikadai87ebdndnaqalNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkavad87ebdndnawalNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohdxekcjjjj94hdkabad87ebabcwfhbaecufgembkkk;oiliui99iue99dnaeTmbcbhiabhlindndnJ;Zl81Zalcof8UebgvciV:Y:vgoal8Ueb:YNgrJb;:FSNJbbbZJbbb:;arJbbbb9GEMgw:lJbbb9p9DTmbaw:OhDxekcjjjj94hDkalclf8Uebhqalcdf8UebhkabaiavcefciGfcetfaD87ebdndnaoak:YNgwJb;:FSNJbbbZJbbb:;awJbbbb9GEMgx:lJbbb9p9DTmbax:OhDxekcjjjj94hDkabaiavciGfgkcd7cetfaD87ebdndnaoaq:YNgoJb;:FSNJbbbZJbbb:;aoJbbbb9GEMgx:lJbbb9p9DTmbax:OhDxekcjjjj94hDkabaiavcufciGfcetfaD87ebdndnJbbjZararN:tawawN:taoaoN:tgrJbbbbarJbbbb9GE:rJb;:FSNJbbbZMgr:lJbbb9p9DTmbar:Ohvxekcjjjj94hvkabakcetfav87ebalcwfhlaiclfhiaecufgembkkk9mbdnadcd4ae2gdTmbinababydbgecwtcw91:Yaece91cjjj98Gcjjj;8if::NUdbabclfhbadcufgdmbkkk9teiucbcbyd:K1jjbgeabcifc98GfgbBd:K1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;teeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk:3eedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdxaialBdwaialBdlaialBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabkk81dbcjwk8Kbbbbdbbblbbbwbbbbbbbebbbdbbblbbbwbbbbc:Kwkl8WNbb",e="b9H79TebbbeKl9Gbb9Gvuuuuueu9Giuuub9Geueuikqbbebeedddilve9Weeeviebeoweuec:q:6dkr;leDo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9KW9J9V9KW9wWVtW949c919M9MWVbdY9TW79O9V9Wt9F9KW9J9V9KW69U9KW949c919M9MWVblE9TW79O9V9Wt9F9KW9J9V9KW69U9KW949tWG91W9U9JWbvL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9p9JtboK9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9r919HtbrL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVT949Wbwl79IV9RbDq;G9Mqlbzik9:evu8Jjjjjbcz9Rhbcbheincbhdcbhiinabcwfadfaicjuaead4ceGglE86bbaialfhiadcefgdcw9hmbkaec:q:yjjbfai86bbaecitc:q1jjbfab8Piw83ibaecefgecjd9hmbkk:183lYud97dur978Jjjjjbcj;kb9Rgv8Kjjjjbc9:hodnalTmbcuhoaiRbbgrc;WeGc:Ge9hmbarcsGgwce0mbc9:hoalcufadcd4cbawEgDadfgrcKcaawEgqaraq0Egk6mbaicefhxavaialfgmar9Rgoad;8qbbcj;abad9Uc;WFbGcjdadca0EhPdndndnadTmbaoadfhscbhzinaeaz9nmdamax9RaD6miabazad2fhHaxaDfhOaPaeaz9RazaPfae6EgAcsfgocl4cifcd4hCavcj;cbfaoc9WGgXcetfhQavcj;cbfaXci2fhLavcj;cbfaXfhKcbhYaoc;ab6h8AincbhodnawTmbaxaYcd4fRbbhokaocFeGhEcbh3avcj;cbfh5indndndndnaEa3cet4ciGgoc9:fPdebdkamaO9RaX6mwavcj;cbfa3aX2faOaX;8qbbaOaAfhOxdkavcj;cbfa3aX2fcbaX;8kbxekamaO9RaC6moaoclVcbawEhraOaCfhocbhidna8Ambamao9Rc;Gb6mbcbhlina5alfhidndndndndndnaOalco4fRbbgqciGarfPDbedibledibkaipxbbbbbbbbbbbbbbbbpklbxlkaiaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaoclffahc:q:yjjbfRbbfhoxikaiaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaocwffahc:q:yjjbfRbbfhoxdkaiaopbbbpklbaoczfhoxekaiaopbbdaoRbbgacitc:q1jjbfpbibaac:q:yjjbfRbbgapsaoRbeghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpklbaaaocdffahc:q:yjjbfRbbfhokdndndndndndnaqcd4ciGarfPDbedibledibkaiczfpxbbbbbbbbbbbbbbbbpklbxlkaiczfaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaoclffahc:q:yjjbfRbbfhoxikaiczfaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaocwffahc:q:yjjbfRbbfhoxdkaiczfaopbbbpklbaoczfhoxekaiczfaopbbdaoRbbgacitc:q1jjbfpbibaac:q:yjjbfRbbgapsaoRbeghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpklbaaaocdffahc:q:yjjbfRbbfhokdndndndndndnaqcl4ciGarfPDbedibledibkaicafpxbbbbbbbbbbbbbbbbpklbxlkaicafaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaoclffahc:q:yjjbfRbbfhoxikaicafaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaocwffahc:q:yjjbfRbbfhoxdkaicafaopbbbpklbaoczfhoxekaicafaopbbdaoRbbgacitc:q1jjbfpbibaac:q:yjjbfRbbgapsaoRbeghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpklbaaaocdffahc:q:yjjbfRbbfhokdndndndndndnaqco4arfPDbedibledibkaic8Wfpxbbbbbbbbbbbbbbbbpklbxlkaic8Wfaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngicitc:q1jjbfpbibaic:q:yjjbfRbbgipsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Ngqcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaiaoclffaqc:q:yjjbfRbbfhoxikaic8Wfaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngicitc:q1jjbfpbibaic:q:yjjbfRbbgipsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Ngqcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaiaocwffaqc:q:yjjbfRbbfhoxdkaic8Wfaopbbbpklbaoczfhoxekaic8WfaopbbdaoRbbgicitc:q1jjbfpbibaic:q:yjjbfRbbgipsaoRbegqcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpklbaiaocdffaqc:q:yjjbfRbbfhokalc;abfhialcjefaX0meaihlamao9Rc;Fb0mbkkdnaiaX9pmbaici4hlinamao9RcK6mwa5aifhqdndndndndndnaOaico4fRbbalcoG4ciGarfPDbedibledibkaqpxbbbbbbbbbbbbbbbbpkbbxlkaqaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spkbbaaaoclffahc:q:yjjbfRbbfhoxikaqaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spkbbaaaocwffahc:q:yjjbfRbbfhoxdkaqaopbbbpkbbaoczfhoxekaqaopbbdaoRbbgacitc:q1jjbfpbibaac:q:yjjbfRbbgapsaoRbeghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpkbbaaaocdffahc:q:yjjbfRbbfhokalcdfhlaiczfgiaX6mbkkaohOaoTmoka5aXfh5a3cefg3cl9hmbkdndndndnawTmbasaYcd4fRbbglciGPlbedwbkaXTmdavcjdfaYfhlavaYfpbdbhgcbhoinalavcj;cbfaofpblbg8JaKaofpblbg8KpmbzeHdOiAlCvXoQrLg8LaQaofpblbg8MaLaofpblbg8NpmbzeHdOiAlCvXoQrLgypmbezHdiOAlvCXorQLg8Ecep9Ta8Epxeeeeeeeeeeeeeeeeg8Fp9op9Hp9rg8Eagp9Uggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp9Uggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp9Uggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp9Uggp9Abbbaladfglaga8LaypmwDKYqk8AExm35Ps8E8Fg8Ecep9Ta8Ea8Fp9op9Hp9rg8Ep9Uggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp9Uggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp9Uggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp9Uggp9Abbbaladfglaga8Ja8KpmwKDYq8AkEx3m5P8Es8Fg8Ja8Ma8NpmwKDYq8AkEx3m5P8Es8Fg8KpmbezHdiOAlvCXorQLg8Ecep9Ta8Ea8Fp9op9Hp9rg8Ep9Uggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp9Uggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp9Uggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp9Uggp9Abbbaladfglaga8Ja8KpmwDKYqk8AExm35Ps8E8Fg8Ecep9Ta8Ea8Fp9op9Hp9rg8Ep9Ug8Fp9Abbbaladfgla8Fa8Ea8Epmlvorlvorlvorlvorp9Ug8Fp9Abbbaladfgla8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9Ug8Fp9Abbbaladfgla8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9Uggp9AbbbaladfhlaoczfgoaX6mbxikkaXTmeavcjdfaYfhlavaYfpbdbhgcbhoinalavcj;cbfaofpblbg8JaKaofpblbg8KpmbzeHdOiAlCvXoQrLg8LaQaofpblbg8MaLaofpblbg8NpmbzeHdOiAlCvXoQrLgypmbezHdiOAlvCXorQLg8Ecep:nea8Epxebebebebebebebebg8Fp9op:bep9rg8Eagp:oeggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp:oeggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp:oeggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp:oeggp9Abbbaladfglaga8LaypmwDKYqk8AExm35Ps8E8Fg8Ecep:nea8Ea8Fp9op:bep9rg8Ep:oeggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp:oeggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp:oeggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp:oeggp9Abbbaladfglaga8Ja8KpmwKDYq8AkEx3m5P8Es8Fg8Ja8Ma8NpmwKDYq8AkEx3m5P8Es8Fg8KpmbezHdiOAlvCXorQLg8Ecep:nea8Ea8Fp9op:bep9rg8Ep:oeggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp:oeggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp:oeggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp:oeggp9Abbbaladfglaga8Ja8KpmwDKYqk8AExm35Ps8E8Fg8Ecep:nea8Ea8Fp9op:bep9rg8Ep:oeg8Fp9Abbbaladfgla8Fa8Ea8Epmlvorlvorlvorlvorp:oeg8Fp9Abbbaladfgla8Fa8Ea8EpmwDqkwDqkwDqkwDqkp:oeg8Fp9Abbbaladfgla8Fa8Ea8EpmxmPsxmPsxmPsxmPsp:oeggp9AbbbaladfhlaoczfgoaX6mbxdkkaXTmbcbhocbalcl4gl9Rc8FGhiavcjdfaYfhravaYfpbdbh8Finaravcj;cbfaofpblbggaKaofpblbg8JpmbzeHdOiAlCvXoQrLg8KaQaofpblbg8LaLaofpblbg8MpmbzeHdOiAlCvXoQrLg8NpmbezHdiOAlvCXorQLg8Eaip:Rea8Ealp:Sep9qg8Ea8Fp9rg8Fp9Abbbaradfgra8Fa8Ea8Epmlvorlvorlvorlvorp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9rg8Fp9Abbbaradfgra8Fa8Ka8NpmwDKYqk8AExm35Ps8E8Fg8Eaip:Rea8Ealp:Sep9qg8Ep9rg8Fp9Abbbaradfgra8Fa8Ea8Epmlvorlvorlvorlvorp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9rg8Fp9Abbbaradfgra8Faga8JpmwKDYq8AkEx3m5P8Es8Fgga8La8MpmwKDYq8AkEx3m5P8Es8Fg8JpmbezHdiOAlvCXorQLg8Eaip:Rea8Ealp:Sep9qg8Ep9rg8Fp9Abbbaradfgra8Fa8Ea8Epmlvorlvorlvorlvorp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9rg8Fp9Abbbaradfgra8Faga8JpmwDKYqk8AExm35Ps8E8Fg8Eaip:Rea8Ealp:Sep9qg8Ep9rg8Fp9Abbbaradfgra8Fa8Ea8Epmlvorlvorlvorlvorp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9rg8Fp9AbbbaradfhraoczfgoaX6mbkkaYclfgYad6mbkaHavcjdfaAad2;8qbbavavcjdfaAcufad2fad;8qbbaAazfhzc9:hoaOhxaOmbxlkkaeTmbaDalfhrcbhocuhlinaralaD9RglfaD6mdaPaeao9RaoaPfae6Eaofgoae6mbkaial9Rhxkcbc99amax9RakSEhoxekc9:hokavcj;kbf8Kjjjjbaokwbz:bjjjbk:TseHu8Jjjjjbc;ae9Rgv8Kjjjjbc9:hodnaeci9UgrcHfal0mbcuhoaiRbbgwc;WeGc;Ge9hmbawcsGgDce0mbavc;abfcFecje;8kbavcUf9cu83ibavc8Wf9cu83ibavcyf9cu83ibavcaf9cu83ibavcKf9cu83ibavczf9cu83ibav9cu83iwav9cu83ibaialfc9WfhqaicefgwarfhldnaeTmbcmcsaDceSEhkcbhxcbhmcbhrcbhicbhoindnalaq9nmbc9:hoxikdndnawRbbgDc;Ve0mbavc;abfaoaDcu7gPcl4fcsGcitfgsydlhzasydbhHdndnaDcsGgsak9pmbavaiaPfcsGcdtfydbaxasEhDaxasTgOfhxxekdndnascsSmbcehOasc987asamffcefhDxekalcefhDal8SbbgscFeGhPdndnascu9mmbaDhlxekalcvfhlaPcFbGhPcrhsdninaD8SbbgOcFbGastaPVhPaOcu9kmeaDcefhDascrfgsc8J9hmbxdkkaDcefhlkcehOaPce4cbaPceG9R7amfhDkaDhmkavc;abfaocitfgsaDBdbasazBdlavaicdtfaDBdbavc;abfaocefcsGcitfgsaHBdbasaDBdlaocdfhoaOaifhidnadcd9hmbabarcetfgsaH87ebasclfaD87ebascdfaz87ebxdkabarcdtfgsaHBdbascwfaDBdbasclfazBdbxekdnaDcpe0mbaxcefgOavaiaqaDcsGfRbbgscl49RcsGcdtfydbascz6gPEhDavaias9RcsGcdtfydbaOaPfgzascsGgOEhsaOThOdndnadcd9hmbabarcetfgHax87ebaHclfas87ebaHcdfaD87ebxekabarcdtfgHaxBdbaHcwfasBdbaHclfaDBdbkavaicdtfaxBdbavc;abfaocitfgHaDBdbaHaxBdlavaicefgicsGcdtfaDBdbavc;abfaocefcsGcitfgHasBdbaHaDBdlavaiaPfgicsGcdtfasBdbavc;abfaocdfcsGcitfgDaxBdbaDasBdlaocifhoaiaOfhiazaOfhxxekaxcbalRbbgHEgAaDc;:eSgDfhzaHcsGhCaHcl4hXdndnaHcs0mbazcefhOxekazhOavaiaX9RcsGcdtfydbhzkdndnaCmbaOcefhxxekaOhxavaiaH9RcsGcdtfydbhOkdndnaDTmbalcefhDxekalcdfhDal8SbegPcFeGhsdnaPcu9kmbalcofhAascFbGhscrhldninaD8SbbgPcFbGaltasVhsaPcu9kmeaDcefhDalcrfglc8J9hmbkaAhDxekaDcefhDkasce4cbasceG9R7amfgmhAkdndnaXcsSmbaDhsxekaDcefhsaD8SbbglcFeGhPdnalcu9kmbaDcvfhzaPcFbGhPcrhldninas8SbbgDcFbGaltaPVhPaDcu9kmeascefhsalcrfglc8J9hmbkazhsxekascefhskaPce4cbaPceG9R7amfgmhzkdndnaCcsSmbashlxekascefhlas8SbbgDcFeGhPdnaDcu9kmbascvfhOaPcFbGhPcrhDdninal8SbbgscFbGaDtaPVhPascu9kmealcefhlaDcrfgDc8J9hmbkaOhlxekalcefhlkaPce4cbaPceG9R7amfgmhOkdndnadcd9hmbabarcetfgDaA87ebaDclfaO87ebaDcdfaz87ebxekabarcdtfgDaABdbaDcwfaOBdbaDclfazBdbkavc;abfaocitfgDazBdbaDaABdlavaicdtfaABdbavc;abfaocefcsGcitfgDaOBdbaDazBdlavaicefgicsGcdtfazBdbavc;abfaocdfcsGcitfgDaABdbaDaOBdlavaiaHcz6aXcsSVfgicsGcdtfaOBdbaiaCTaCcsSVfhiaocifhokawcefhwaocsGhoaicsGhiarcifgrae6mbkkcbc99alaqSEhokavc;aef8Kjjjjbaok:clevu8Jjjjjbcz9Rhvdnaecvfal9nmbc9:skdnaiRbbc;:eGc;qeSmbcuskav9cb83iwaicefhoaialfc98fhrdnaeTmbdnadcdSmbcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcdtfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgiBdbalaiBdbawcefgwae9hmbxdkkcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcetfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgi87ebalaiBdbawcefgwae9hmbkkcbc99aoarSEk:SPliuo97eue978Jjjjjbca9Rhiaec98Ghldndnadcl9hmbdnalTmbcbhvabhdinadadpbbbgocKp:RecKp:Sep;6egraocwp:RecKp:Sep;6earp;Geaoczp:RecKp:Sep;6egwp;Gep;Kep;LegDpxbbbbbbbbbbbbbbbbp:2egqarpxbbbjbbbjbbbjbbbjgkp9op9rp;Kegrpxbb;:9cbb;:9cbb;:9cbb;:9cararp;MeaDaDp;Meawaqawakp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFbbbFbbbFbbbFbbbp9oaopxbbbFbbbFbbbFbbbFp9op9qarawp;Meaqp;Kecwp:RepxbFbbbFbbbFbbbFbbp9op9qaDawp;Meaqp;Keczp:RepxbbFbbbFbbbFbbbFbp9op9qpkbbadczfhdavclfgval6mbkkalaeSmeaipxbbbbbbbbbbbbbbbbgqpklbaiabalcdtfgdaeciGglcdtgv;8qbbdnalTmbaiaipblbgocKp:RecKp:Sep;6egraocwp:RecKp:Sep;6earp;Geaoczp:RecKp:Sep;6egwp;Gep;Kep;LegDaqp:2egqarpxbbbjbbbjbbbjbbbjgkp9op9rp;Kegrpxbb;:9cbb;:9cbb;:9cbb;:9cararp;MeaDaDp;Meawaqawakp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFbbbFbbbFbbbFbbbp9oaopxbbbFbbbFbbbFbbbFp9op9qarawp;Meaqp;Kecwp:RepxbFbbbFbbbFbbbFbbp9op9qaDawp;Meaqp;Keczp:RepxbbFbbbFbbbFbbbFbp9op9qpklbkadaiav;8qbbskdnalTmbcbhvabhdinadczfgxaxpbbbgopxbbbbbbFFbbbbbbFFgkp9oadpbbbgDaopmbediwDqkzHOAKY8AEgwczp:Reczp:Sep;6egraDaopmlvorxmPsCXQL358E8FpxFubbFubbFubbFubbp9op;7eawczp:Sep;6egwp;Gearp;Gep;Kep;Legopxbbbbbbbbbbbbbbbbp:2egqarpxbbbjbbbjbbbjbbbjgmp9op9rp;Kegrpxb;:FSb;:FSb;:FSb;:FSararp;Meaoaop;Meawaqawamp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFFbbFFbbFFbbFFbbp9oaoawp;Meaqp;Keczp:Rep9qgoarawp;Meaqp;KepxFFbbFFbbFFbbFFbbp9ogrpmwDKYqk8AExm35Ps8E8Fp9qpkbbadaDakp9oaoarpmbezHdiOAlvCXorQLp9qpkbbadcafhdavclfgval6mbkkalaeSmbaiczfpxbbbbbbbbbbbbbbbbgopklbaiaopklbaiabalcitfgdaeciGglcitgv;8qbbdnalTmbaiaipblzgopxbbbbbbFFbbbbbbFFgkp9oaipblbgDaopmbediwDqkzHOAKY8AEgwczp:Reczp:Sep;6egraDaopmlvorxmPsCXQL358E8FpxFubbFubbFubbFubbp9op;7eawczp:Sep;6egwp;Gearp;Gep;Kep;Legopxbbbbbbbbbbbbbbbbp:2egqarpxbbbjbbbjbbbjbbbjgmp9op9rp;Kegrpxb;:FSb;:FSb;:FSb;:FSararp;Meaoaop;Meawaqawamp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFFbbFFbbFFbbFFbbp9oaoawp;Meaqp;Keczp:Rep9qgoarawp;Meaqp;KepxFFbbFFbbFFbbFFbbp9ogrpmwDKYqk8AExm35Ps8E8Fp9qpklzaiaDakp9oaoarpmbezHdiOAlvCXorQLp9qpklbkadaiav;8qbbkk:oDllue97euv978Jjjjjbc8W9Rhidnaec98GglTmbcbhvabhoinaiaopbbbgraoczfgwpbbbgDpmlvorxmPsCXQL358E8Fgqczp:Segkclp:RepklbaopxbbjZbbjZbbjZbbjZpx;Zl81Z;Zl81Z;Zl81Z;Zl81Zakpxibbbibbbibbbibbbp9qp;6ep;NegkaraDpmbediwDqkzHOAKY8AEgrczp:Reczp:Sep;6ep;MegDaDp;Meakarczp:Sep;6ep;Megxaxp;Meakaqczp:Reczp:Sep;6ep;Megqaqp;Mep;Kep;Kep;Lepxbbbbbbbbbbbbbbbbp:4ep;Jepxb;:FSb;:FSb;:FSb;:FSgkp;Mepxbbn0bbn0bbn0bbn0grp;KepxFFbbFFbbFFbbFFbbgmp9oaxakp;Mearp;Keczp:Rep9qgxaDakp;Mearp;Keamp9oaqakp;Mearp;Keczp:Rep9qgkpmbezHdiOAlvCXorQLgrp5baipblbpEb:T:j83ibaocwfarp5eaipblbpEe:T:j83ibawaxakpmwDKYqk8AExm35Ps8E8Fgkp5baipblbpEd:T:j83ibaocKfakp5eaipblbpEi:T:j83ibaocafhoavclfgval6mbkkdnalaeSmbaiczfpxbbbbbbbbbbbbbbbbgkpklbaiakpklbaiabalcitfgoaeciGgvcitgw;8qbbdnavTmbaiaipblbgraipblzgDpmlvorxmPsCXQL358E8Fgqczp:Segkclp:RepklaaipxbbjZbbjZbbjZbbjZpx;Zl81Z;Zl81Z;Zl81Z;Zl81Zakpxibbbibbbibbbibbbp9qp;6ep;NegkaraDpmbediwDqkzHOAKY8AEgrczp:Reczp:Sep;6ep;MegDaDp;Meakarczp:Sep;6ep;Megxaxp;Meakaqczp:Reczp:Sep;6ep;Megqaqp;Mep;Kep;Kep;Lepxbbbbbbbbbbbbbbbbp:4ep;Jepxb;:FSb;:FSb;:FSb;:FSgkp;Mepxbbn0bbn0bbn0bbn0grp;KepxFFbbFFbbFFbbFFbbgmp9oaxakp;Mearp;Keczp:Rep9qgxaDakp;Mearp;Keamp9oaqakp;Mearp;Keczp:Rep9qgkpmbezHdiOAlvCXorQLgrp5baipblapEb:T:j83ibaiarp5eaipblapEe:T:j83iwaiaxakpmwDKYqk8AExm35Ps8E8Fgkp5baipblapEd:T:j83izaiakp5eaipblapEi:T:j83iKkaoaiaw;8qbbkk;uddiue978Jjjjjbc;ab9Rhidnadcd4ae2glc98GgvTmbcbheabhdinadadpbbbgocwp:Recwp:Sep;6eaocep:SepxbbjFbbjFbbjFbbjFp9opxbbjZbbjZbbjZbbjZp:Uep;Mepkbbadczfhdaeclfgeav6mbkkdnavalSmbaic8WfpxbbbbbbbbbbbbbbbbgopklbaicafaopklbaiczfaopklbaiaopklbaiabavcdtfgdalciGgecdtgv;8qbbdnaeTmbaiaipblbgocwp:Recwp:Sep;6eaocep:SepxbbjFbbjFbbjFbbjFp9opxbbjZbbjZbbjZbbjZp:Uep;Mepklbkadaiav;8qbbkk9teiucbcbydj1jjbgeabcifc98GfgbBdj1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaikkkebcjwklz:Dbb",s=new Uint8Array([0,97,115,109,1,0,0,0,1,4,1,96,0,0,3,3,2,0,0,5,3,1,0,1,12,1,0,10,22,2,12,0,65,0,65,0,65,0,252,10,0,0,11,7,0,65,0,253,15,26,11]),r=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var n=WebAssembly.validate(s)?o(e):o(t),a,i=WebAssembly.instantiate(n,{}).then(function(p){a=p.instance,a.exports.__wasm_call_ctors()});function o(p){for(var y=new Uint8Array(p.length),v=0;v<p.length;++v){var x=p.charCodeAt(v);y[v]=x>96?x-97:x>64?x-39:x+4}for(var M=0,v=0;v<p.length;++v)y[M++]=y[v]<60?r[y[v]]:(y[v]-60)*64+y[++v];return y.buffer.slice(0,M)}function c(p,y,v,x,M,S,T){var A=p.exports.sbrk,_=x+3&-4,I=A(_*M),R=A(S.length),N=new Uint8Array(p.exports.memory.buffer);N.set(S,R);var B=y(I,x,M,R,S.length);if(B==0&&T&&T(I,_,M),v.set(N.subarray(I,I+x*M)),A(I-A(0)),B!=0)throw new Error("Malformed buffer data: "+B)}var l={NONE:"",OCTAHEDRAL:"meshopt_decodeFilterOct",QUATERNION:"meshopt_decodeFilterQuat",EXPONENTIAL:"meshopt_decodeFilterExp"},d={ATTRIBUTES:"meshopt_decodeVertexBuffer",TRIANGLES:"meshopt_decodeIndexBuffer",INDICES:"meshopt_decodeIndexSequence"},f=[],h=0;function g(p){var y={object:new Worker(p),pending:0,requests:{}};return y.object.onmessage=function(v){var x=v.data;y.pending-=x.count,y.requests[x.id][x.action](x.value),delete y.requests[x.id]},y}function b(p){for(var y="self.ready = WebAssembly.instantiate(new Uint8Array(["+new Uint8Array(n)+"]), {}).then(function(result) { result.instance.exports.__wasm_call_ctors(); return result.instance; });self.onmessage = "+m.name+";"+c.toString()+m.toString(),v=new Blob([y],{type:"text/javascript"}),x=URL.createObjectURL(v),M=f.length;M<p;++M)f[M]=g(x);for(var M=p;M<f.length;++M)f[M].object.postMessage({});f.length=p,URL.revokeObjectURL(x)}function u(p,y,v,x,M){for(var S=f[0],T=1;T<f.length;++T)f[T].pending<S.pending&&(S=f[T]);return new Promise(function(A,_){var I=new Uint8Array(v),R=++h;S.pending+=p,S.requests[R]={resolve:A,reject:_},S.object.postMessage({id:R,count:p,size:y,source:I,mode:x,filter:M},[I.buffer])})}function m(p){var y=p.data;if(!y.id)return self.close();self.ready.then(function(v){try{var x=new Uint8Array(y.count*y.size);c(v,v.exports[y.mode],x,y.count,y.size,y.source,v.exports[y.filter]),self.postMessage({id:y.id,count:y.count,action:"resolve",value:x},[x.buffer])}catch(M){self.postMessage({id:y.id,count:y.count,action:"reject",value:M})}})}return{ready:i,supported:!0,useWorkers:function(p){b(p)},decodeVertexBuffer:function(p,y,v,x,M){c(a,a.exports.meshopt_decodeVertexBuffer,p,y,v,x,a.exports[l[M]])},decodeIndexBuffer:function(p,y,v,x){c(a,a.exports.meshopt_decodeIndexBuffer,p,y,v,x)},decodeIndexSequence:function(p,y,v,x){c(a,a.exports.meshopt_decodeIndexSequence,p,y,v,x)},decodeGltfBuffer:function(p,y,v,x,M,S){c(a,a.exports[d[M]],p,y,v,x,a.exports[l[S]])},decodeGltfBufferAsync:function(p,y,v,x,M){return f.length>0?u(p,y,v,d[x],l[M]):i.then(function(){var S=new Uint8Array(p*y);return c(a,a.exports[d[x]],S,p,y,v,a.exports[l[M]]),S})}}})();var YI=(function(){var t="b9H79Tebbbetm9Geueu9Geub9Gbb9Gsuuuuuuuuuuuu99uueu9Gvuuuuub9Gruuuuuuub9Gvuuuuue999Gvuuuuueu9Gquuuuuuu99uueu9Gwuuuuuu99ueu9Giuuue999Gluuuueu9GiuuueuiOHdilvorlwiDqkbxxbelve9Weiiviebeoweuec:G:Pdkr:Tewo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bbz9TW79O9V9Wt9F79P9T9W29P9M95br8E9TW79O9V9Wt9F79P9T9W29P9M959x9Pt9OcttV9P9I91tW7bwQ9TW79O9V9Wt9F79P9T9W29P9M959q9V9P9Ut7bDX9TW79O9V9Wt9F79P9T9W29P9M959t9J9H2Wbqa9TW79O9V9Wt9F9V9Wt9P9T9P96W9wWVtW94SWt9J9O9sW9T9H9Wbkl79IV9RbxDwebcekdzsq;B:xeHdbkM9Hi8Au8A99Au8Jjjjjbc;W;qb9Rgs8Kjjjjbcbhzascxfcbc;Kbz:ojjjb8AdnabaeSmbabaeadcdtz:njjjb8AkdndnamcdGmbascxfhHcbhOxekasalcrfci4gecbyd:m:jjjbHjjjjbbgABdxasceBd2aAcbaez:ojjjbhCcbhlcbhednadTmbcbhlabheadhAinaCaeydbgXci4fgQaQRbbgQceaXcrGgXtV86bbaQcu7aX4ceGalfhlaeclfheaAcufgAmbkcualcdtalcFFFFi0EhekascCfhHasaecbyd:m:jjjbHjjjjbbgOBdzascdBd2alcd4alfhXcehAinaAgecethAaeaX6mbkcdhzcbhLascuaecdtgAaecFFFFi0Ecbyd:m:jjjbHjjjjbbgXBdCasciBd2aXcFeaAz:ojjjbhKdnadTmbaecufhYcbh8AindndnaKabaLcdtfgEydbgQc:v;t;h;Ev2aYGgXcdtfgCydbgAcuSmbceheinaOaAcdtfydbaQSmdaXaefhAaecefheaKaAaYGgXcdtfgCydbgAcu9hmbkkaOa8AcdtfaQBdbaCa8ABdba8AhAa8Acefh8AkaEaABdbaLcefgLad9hmbkkaKcbyd1:jjjbH:bjjjbbascdBd2kcbh3aHcualcefgecdtaecFFFFi0Ecbyd:m:jjjbHjjjjbbg5Bdbasa5BdlasazceVgeBd2ascxfaecdtfcuadcitadcFFFFe0Ecbyd:m:jjjbHjjjjbbg8EBdbasa8EBdwasazcdfgeBd2asclfabadalcbz:cjjjbascxfaecdtfcualcdtgealcFFFFi0Eg8Fcbyd:m:jjjbHjjjjbbgABdbasazcifgXBd2ascxfaXcdtfa8Fcbyd:m:jjjbHjjjjbbgaBdbasazclVBd2aAaaaialavaOascxfz:djjjbalcbyd:m:jjjbHjjjjbbhCascxfasyd2ghcdtfaCBdbasahcefgXBd2ascxfaXcdtfa8Fcbyd:m:jjjbHjjjjbbgXBdbasahcdfgQBd2ascxfaQcdtfa8Fcbyd:m:jjjbHjjjjbbgQBdbasahcifggBd2aXcFeaez:ojjjbh8JaQcFeaez:ojjjbh8KdnalTmba8Ecwfh8Lindna5a3gQcefg3cdtfydbgKa5aQcdtgefydbgXSmbaKaX9Rhza8EaXcitfhHa8Kaefh8Ma8JaefhEcbhYindndnaHaYcitfydbg8AaQ9hmbaEaQBdba8MaQBdbxekdna5a8Acdtg8NfgeclfydbgXaeydbgeSmba8EaecitgKfydbaQSmeaXae9Rhyaecu7aXfhLa8LaKfhXcbheinaLaeSmeaecefheaXydbhKaXcwfhXaKaQ9hmbkaeay6meka8Ka8NfgeaQa8AaeydbcuSEBdbaEa8AaQaEydbcuSEBdbkaYcefgYaz9hmbkka3al9hmbkaAhXaahQa8KhKa8JhYcbheindndnaeaXydbg8A9hmbdnaeaQydbg8A9hmbaYydbh8AdnaKydbgLcu9hmba8Acu9hmbaCaefcb86bbxikaCaefhEdnaeaLSmbaea8ASmbaEce86bbxikaEcl86bbxdkdnaeaaa8AcdtgLfydb9hmbdnaKydbgEcuSmbaeaESmbaYydbgzcuSmbaeazSmba8KaLfydbgHcuSmbaHa8ASmba8JaLfydbgLcuSmbaLa8ASmbdnaAaEcdtfydbg8AaAaLcdtfydb9hmba8AaAazcdtfydbgLSmbaLaAaHcdtfydb9hmbaCaefcd86bbxlkaCaefcl86bbxikaCaefcl86bbxdkaCaefcl86bbxekaCaefaCa8AfRbb86bbkaXclfhXaQclfhQaKclfhKaYclfhYalaecefge9hmbkdnaqTmbdndnaOTmbaOheaAhXalhQindnaqaeydbfRbbTmbaCaXydbfcl86bbkaeclfheaXclfhXaQcufgQmbxdkkaAhealhXindnaqRbbTmbaCaeydbfcl86bbkaqcefhqaeclfheaXcufgXmbkkaAhealhQaChXindnaCaeydbfRbbcl9hmbaXcl86bbkaeclfheaXcefhXaQcufgQmbkkamceGTmbaChealhXindnaeRbbce9hmbaecl86bbkaecefheaXcufgXmbkkascxfagcdtfcualcx2alc;v:Q;v:Qe0Ecbyd:m:jjjbHjjjjbbg3BdbasahclfgHBd2a3aialavaOz:ejjjbh8PdndnaDmbcbhgcbh8Lxekcbh8LawhecbhXindnaeIdbJbbbb9ETmbasc;Wbfa8LcdtfaXBdba8Lcefh8LkaeclfheaDaXcefgX9hmbkascxfaHcdtfcua8Lal2gecdtaecFFFFi0Ecbyd:m:jjjbHjjjjbbggBdbasahcvfgHBd2alTmba8LTmbarcd4hEdnaOTmba8Lcdthzcbh8AaghLinaoaOa8AcdtfydbaE2cdtfhYasc;WbfheaLhXa8LhQinaXaYaeydbcdtgKfIdbawaKfIdbNUdbaeclfheaXclfhXaQcufgQmbkaLazfhLa8Acefg8Aal9hmbxdkka8Lcdthzcbh8AaghLinaoa8AaE2cdtfhYasc;WbfheaLhXa8LhQinaXaYaeydbcdtgKfIdbawaKfIdbNUdbaeclfheaXclfhXaQcufgQmbkaLazfhLa8Acefg8Aal9hmbkkascxfaHcdtfcualc8S2gealc;D;O;f8U0EgQcbyd:m:jjjbHjjjjbbgXBdbasaHcefgKBd2aXcbaez:ojjjbhqdndndna8LTmbascxfaKcdtfaQcbyd:m:jjjbHjjjjbbgvBdbasaHcdfgXBd2avcbaez:ojjjb8AascxfaXcdtfcua8Lal2gecltgXaecFFFFb0Ecbyd:m:jjjbHjjjjbbgiBdbasaHcifBd2aicbaXz:ojjjb8AadmexdkcbhvcbhiadTmekcbhYabhXindna3aXclfydbg8Acx2fgeIdba3aXydbgLcx2fgQIdbgI:tg8Ra3aXcwfydbgEcx2fgKIdlaQIdlg8S:tgRNaKIdbaI:tg8UaeIdla8S:tg8VN:tg8Wa8WNa8VaKIdwaQIdwg8X:tg8YNaRaeIdwa8X:tg8VN:tgRaRNa8Va8UNa8Ya8RN:tg8Ra8RNMM:rg8UJbbbb9ETmba8Wa8U:vh8Wa8Ra8U:vh8RaRa8U:vhRkaqaAaLcdtfydbc8S2fgeaRa8U:rg8UaRNNg8VaeIdbMUdbaea8Ra8Ua8RNg8ZNg8YaeIdlMUdlaea8Wa8Ua8WNg80Ng81aeIdwMUdwaea8ZaRNg8ZaeIdxMUdxaea80aRNgBaeIdzMUdzaea80a8RNg80aeIdCMUdCaeaRa8Ua8Wa8XNaRaINa8Sa8RNMM:mg8SNgINgRaeIdKMUdKaea8RaINg8RaeId3MUd3aea8WaINg8WaeIdaMUdaaeaIa8SNgIaeId8KMUd8Kaea8UaeIdyMUdyaqaAa8Acdtfydbc8S2fgea8VaeIdbMUdbaea8YaeIdlMUdlaea81aeIdwMUdwaea8ZaeIdxMUdxaeaBaeIdzMUdzaea80aeIdCMUdCaeaRaeIdKMUdKaea8RaeId3MUd3aea8WaeIdaMUdaaeaIaeId8KMUd8Kaea8UaeIdyMUdyaqaAaEcdtfydbc8S2fgea8VaeIdbMUdbaea8YaeIdlMUdlaea81aeIdwMUdwaea8ZaeIdxMUdxaeaBaeIdzMUdzaea80aeIdCMUdCaeaRaeIdKMUdKaea8RaeId3MUd3aea8WaeIdaMUdaaeaIaeId8KMUd8Kaea8UaeIdyMUdyaXcxfhXaYcifgYad6mbkcbhzabhLinabazcdtfh8AcbhXinaCa8AaXc;a1jjbfydbcdtfydbgQfRbbhedndnaCaLaXfydbgKfRbbgYc99fcFeGcpe0mbaec99fcFeGc;:e6mekdnaYcufcFeGce0mba8JaKcdtfydbaQ9hmekdnaecufcFeGce0mba8KaQcdtfydbaK9hmekdnaYcv2aefc:G1jjbfRbbTmbaAaQcdtfydbaAaKcdtfydb0mekJbbacJbbacJbbjZaecFeGceSEaYceSEh80dna3a8AaXc;e1jjbfydbcdtfydbcx2fgeIdwa3aKcx2fgYIdwg8S:tg8Wa3aQcx2fgEIdwa8S:tgRaRNaEIdbaYIdbg8X:tg8Ra8RNaEIdlaYIdlg8V:tg8Ua8UNMMgINa8WaRNaeIdba8X:tg81a8RNa8UaeIdla8V:tg8ZNMMg8YaRN:tg8Wa8WNa81aINa8Ya8RN:tgRaRNa8ZaINa8Ya8UN:tg8Ra8RNMM:rg8UJbbbb9ETmba8Wa8U:vh8Wa8Ra8U:vh8RaRa8U:vhRkaqaAaKcdtfydbc8S2fgeaRa80aI:rNg8UaRNNg8YaeIdbMUdbaea8Ra8Ua8RNg80Ng81aeIdlMUdlaea8Wa8Ua8WNgINg8ZaeIdwMUdwaea80aRNg80aeIdxMUdxaeaIaRNgBaeIdzMUdzaeaIa8RNg83aeIdCMUdCaeaRa8Ua8Wa8SNaRa8XNa8Va8RNMM:mg8SNgINgRaeIdKMUdKaea8RaINg8RaeId3MUd3aea8WaINg8WaeIdaMUdaaeaIa8SNgIaeId8KMUd8Kaea8UaeIdyMUdyaqaAaQcdtfydbc8S2fgea8YaeIdbMUdbaea81aeIdlMUdlaea8ZaeIdwMUdwaea80aeIdxMUdxaeaBaeIdzMUdzaea83aeIdCMUdCaeaRaeIdKMUdKaea8RaeId3MUd3aea8WaeIdaMUdaaeaIaeId8KMUd8Kaea8UaeIdyMUdykaXclfgXcx9hmbkaLcxfhLazcifgzad6mbka8LTmbcbhLinJbbbbh8Xa3abaLcdtfgeclfydbgEcx2fgXIdwa3aeydbgzcx2fgQIdwg8Z:tg8Ra8RNaXIdbaQIdbgB:tg8Wa8WNaXIdlaQIdlg83:tg8Ua8UNMMg80a3aecwfydbgHcx2fgeIdwa8Z:tgINa8Ra8RaINa8WaeIdbaB:tg8SNa8UaeIdla83:tg8VNMMgRN:tJbbbbJbbjZa80aIaINa8Sa8SNa8Va8VNMMg81NaRaRN:tg8Y:va8YJbbbb9BEg8YNhUa81a8RNaIaRN:ta8YNh85a80a8VNa8UaRN:ta8YNh86a81a8UNa8VaRN:ta8YNh87a80a8SNa8WaRN:ta8YNh88a81a8WNa8SaRN:ta8YNh89a8Wa8VNa8Sa8UN:tgRaRNa8UaINa8Va8RN:tgRaRNa8Ra8SNaIa8WN:tgRaRNMM:rJbbbZNhRagaza8L2gwcdtfhXagaHa8L2g8NcdtfhQagaEa8L2g5cdtfhKa8Z:mh8:a83:mhZaB:mhncbhYa8Lh8AJbbbbh8VJbbbbh8YJbbbbh80Jbbbbh81Jbbbbh8ZJbbbbhBJbbbbh83JbbbbhcJbbbbh9cinasc;WbfaYfgecwfaRa85aKIdbaXIdbgI:tg8UNaUaQIdbaI:tg8SNMg8RNUdbaeclfaRa87a8UNa86a8SNMg8WNUdbaeaRa89a8UNa88a8SNMg8UNUdbaecxfaRa8:a8RNaZa8WNaIana8UNMMMgINUdbaRa8Ra8WNNa81Mh81aRa8Ra8UNNa8ZMh8ZaRa8Wa8UNNaBMhBaRaIaINNa8XMh8XaRa8RaINNa8VMh8VaRa8WaINNa8YMh8YaRa8UaINNa80Mh80aRa8Ra8RNNa83Mh83aRa8Wa8WNNacMhcaRa8Ua8UNNa9cMh9caXclfhXaKclfhKaQclfhQaYczfhYa8Acufg8Ambkavazc8S2fgea9caeIdbMUdbaeacaeIdlMUdlaea83aeIdwMUdwaeaBaeIdxMUdxaea8ZaeIdzMUdzaea81aeIdCMUdCaea80aeIdKMUdKaea8YaeId3MUd3aea8VaeIdaMUdaaea8XaeId8KMUd8KaeaRaeIdyMUdyavaEc8S2fgea9caeIdbMUdbaeacaeIdlMUdlaea83aeIdwMUdwaeaBaeIdxMUdxaea8ZaeIdzMUdzaea81aeIdCMUdCaea80aeIdKMUdKaea8YaeId3MUd3aea8VaeIdaMUdaaea8XaeId8KMUd8KaeaRaeIdyMUdyavaHc8S2fgea9caeIdbMUdbaeacaeIdlMUdlaea83aeIdwMUdwaeaBaeIdxMUdxaea8ZaeIdzMUdzaea81aeIdCMUdCaea80aeIdKMUdKaea8YaeId3MUd3aea8VaeIdaMUdaaea8XaeId8KMUd8KaeaRaeIdyMUdyaiawcltfh8AcbhXa8LhKina8AaXfgeasc;WbfaXfgQIdbaeIdbMUdbaeclfgYaQclfIdbaYIdbMUdbaecwfgYaQcwfIdbaYIdbMUdbaecxfgeaQcxfIdbaeIdbMUdbaXczfhXaKcufgKmbkaia5cltfh8AcbhXa8LhKina8AaXfgeasc;WbfaXfgQIdbaeIdbMUdbaeclfgYaQclfIdbaYIdbMUdbaecwfgYaQcwfIdbaYIdbMUdbaecxfgeaQcxfIdbaeIdbMUdbaXczfhXaKcufgKmbkaia8Ncltfh8AcbhXa8LhKina8AaXfgeasc;WbfaXfgQIdbaeIdbMUdbaeclfgYaQclfIdbaYIdbMUdbaecwfgYaQcwfIdbaYIdbMUdbaecxfgeaQcxfIdbaeIdbMUdbaXczfhXaKcufgKmbkaLcifgLad6mbkkcbhQdndnamcwGgJmbJbbbbh8Vcbh9ecbhocbhhxekcbh9ea8Fcbyd:m:jjjbHjjjjbbhhascxfasyd2gecdtfahBdbasaecefgXBd2ascxfaXcdtfcuahalabadaAz:fjjjbgKcltaKcjjjjiGEcbyd:m:jjjbHjjjjbbgoBdbasaecdfBd2aoaKaha3alz:gjjjbJFFuuh8VaKTmbaoheaKhXinaeIdbgRa8Va8VaR9EEh8VaeclfheaXcufgXmbkaKh9ekasydlhTdnalTmbaTclfheaTydbhKaChXalhYcbhQincbaeydbg8AaK9RaXRbbcpeGEaQfhQaXcefhXaeclfhea8AhKaYcufgYmbkaQce4hQkcuadaQ9RcifgScx2aSc;v:Q;v:Qe0Ecbyd:m:jjjbHjjjjbbhDascxfasyd2g9hcdtfaDBdbasa9hcefgeBd2ascxfaecdtfcuaScdtaScFFFFi0Ecbyd:m:jjjbHjjjjbbgrBdbasa9hcdfgeBd2ascxfaecdtfa8Fcbyd:m:jjjbHjjjjbbgyBdbasa9hcifgeBd2ascxfaecdtfalcbyd:m:jjjbHjjjjbbg9iBdbasa9hclfg6Bd2axaxNa8PJbbjZamclGEgUaUN:vh9cJbbbbhcdnadak9nmbdnaSci6mba8Lclth9kaDcwfh0Jbbbbh83JbbbbhcinasclfabadalaAz:cjjjbabhzcbh8Ecbh8Finaba8FcdtfhHcbheindnaAazaefydbgQcdtgEfydbgYaAaHaec;q1jjbfydbcdtfydbgXcdtgwfydbg8ASmbaCaXfRbbgLcv2aCaQfRbbgKfc;G1jjbfRbbg5aKcv2aLfg8Nc;G1jjbfRbbg8MVcFeGTmbdna8AaY9nmba8Nc:G1jjbfRbbcFeGmekaKcufhYdnaKaL9hmbaYcFeGce0mba8JaEfydbaX9hmekdndnaKclSmbaLcl9hmekdnaYcFeGce0mba8JaEfydbaX9hmdkaLcufcFeGce0mba8KawfydbaQ9hmekaDa8Ecx2fgKaXaQa8McFeGgYEBdlaKaQaXaYEBdbaKaYa5Gcb9hBdwa8Ecefh8Ekaeclfgecx9hmbkdna8Fcifg8Fad9pmbazcxfhza8EcifaS9nmekka8ETmdcbhLinaqaAaDaLcx2fgKydbgYcdtgzfydbc8S2fgeIdwa3aKydlg8Acx2fgXIdwg8WNaeIdzaXIdbg8UNaeIdaMgRaRMMa8WNaeIdlaXIdlgINaeIdCa8WNaeId3MgRaRMMaINaeIdba8UNaeIdxaINaeIdKMgRaRMMa8UNaeId8KMMM:lhRJbbbbJbbjZaeIdyg8R:va8RJbbbb9BEh8RdndnaKydwgEmbJFFuuh8YxekJbbbbJbbjZaqaAa8Acdtfydbc8S2fgeIdyg8S:va8SJbbbb9BEaeIdwa3aYcx2fgXIdwg8SNaeIdzaXIdbg8XNaeIdaMg8Ya8YMMa8SNaeIdlaXIdlg8YNaeIdCa8SNaeId3Mg8Sa8SMMa8YNaeIdba8XNaeIdxa8YNaeIdKMg8Sa8SMMa8XNaeId8KMMM:lNh8Yka8RaRNh80dna8LTmbavaYc8S2fgQIdwa8WNaQIdza8UNaQIdaMgRaRMMa8WNaQIdlaINaQIdCa8WNaQId3MgRaRMMaINaQIdba8UNaQIdxaINaQIdKMgRaRMMa8UNaQId8KMMMhRaga8Aa8L2gHcdtfhXaiaYa8L2gwcltfheaQIdyh8Sa8LhQinaXIdbg8Ra8Ra8SNaecxfIdba8WaecwfIdbNa8UaeIdbNaIaeclfIdbNMMMg8Ra8RM:tNaRMhRaXclfhXaeczfheaQcufgQmbkdndnaEmbJbbbbh8Rxekava8Ac8S2fgQIdwa3aYcx2fgeIdwg8UNaQIdzaeIdbgINaQIdaMg8Ra8RMMa8UNaQIdlaeIdlg8SNaQIdCa8UNaQId3Mg8Ra8RMMa8SNaQIdbaINaQIdxa8SNaQIdKMg8Ra8RMMaINaQId8KMMMh8RagawcdtfhXaiaHcltfheaQIdyh8Xa8LhQinaXIdbg8Wa8Wa8XNaecxfIdba8UaecwfIdbNaIaeIdbNa8SaeclfIdbNMMMg8Wa8WM:tNa8RMh8RaXclfhXaeczfheaQcufgQmbka8R:lh8Rka80aR:lMh80a8Ya8RMh8YaCaYfRbbcd9hmbdna8Ka8Ja8Jazfydba8ASEaaazfydbgHcdtfydbgzcu9hmbaaa8AcdtfydbhzkavaHc8S2fgQIdwa3azcx2fgeIdwg8WNaQIdzaeIdbg8UNaQIdaMgRaRMMa8WNaQIdlaeIdlgINaQIdCa8WNaQId3MgRaRMMaINaQIdba8UNaQIdxaINaQIdKMgRaRMMa8UNaQId8KMMMhRagaza8L2gwcdtfhXaiaHa8L2g8NcltfheaQIdyh8Sa8LhQinaXIdbg8Ra8Ra8SNaecxfIdba8WaecwfIdbNa8UaeIdbNaIaeclfIdbNMMMg8Ra8RM:tNaRMhRaXclfhXaeczfheaQcufgQmbkdndnaEmbJbbbbh8Rxekavazc8S2fgQIdwa3aHcx2fgeIdwg8UNaQIdzaeIdbgINaQIdaMg8Ra8RMMa8UNaQIdlaeIdlg8SNaQIdCa8UNaQId3Mg8Ra8RMMa8SNaQIdbaINaQIdxa8SNaQIdKMg8Ra8RMMaINaQId8KMMMh8Raga8NcdtfhXaiawcltfheaQIdyh8Xa8LhQinaXIdbg8Wa8Wa8XNaecxfIdba8UaecwfIdbNaIaeIdbNa8SaeclfIdbNMMMg8Wa8WM:tNa8RMh8RaXclfhXaeczfheaQcufgQmbka8R:lh8Rka80aR:lMh80a8Ya8RMh8YkaKa80a8Ya80a8Y9FgeEUdwaKa8AaYaeaETVgeEBdlaKaYa8AaeEBdbaLcefgLa8E9hmbkasc;Wbfcbcj;qbz:ojjjb8Aa0hea8EhXinasc;WbfaeydbcA4cF8FGgQcFAaQcFA6EcdtfgQaQydbcefBdbaecxfheaXcufgXmbkcbhecbhXinasc;WbfaefgQydbhKaQaXBdbaKaXfhXaeclfgecj;qb9hmbkcbhea0hXinasc;WbfaXydbcA4cF8FGgQcFAaQcFA6EcdtfgQaQydbgQcefBdbaraQcdtfaeBdbaXcxfhXa8Eaecefge9hmbkadak9RgQci9Uh9mdnalTmbcbheayhXinaXaeBdbaXclfhXalaecefge9hmbkkcbh9na9icbalz:ojjjbh8FaQcO9Uh9oa9mce4h9pasydwh9qcbh8Mcbh5dninaDara5cdtfydbcx2fg8NIdwgRa9c9Emea8Ma9m9pmeJFFuuh8Rdna9pa8E9pmbaDara9pcdtfydbcx2fIdwJbb;aZNh8RkdnaRa8R9ETmbaRac9ETmba8Ma9o0mdkdna8FaAa8NydlgHcdtg9rfydbgKfg9sRbba8FaAa8Nydbgzcdtg9tfydbgefg9uRbbVmbaCazfRbbh9vdnaTaecdtfgXclfydbgQaXydbgXSmbaQaX9RhYa3aKcx2fhLa3aecx2fhEa9qaXcitfhecbhXcehwdnindnayaeydbcdtfydbgQaKSmbayaeclfydbcdtfydbg8AaKSmbaQa8ASmba3a8Acx2fg8AIdba3aQcx2fgQIdbg8W:tgRaEIdlaQIdlg8U:tg8XNaEIdba8W:tg8Ya8AIdla8U:tg8RN:tgIaRaLIdla8U:tg80NaLIdba8W:tg81a8RN:tg8UNa8RaEIdwaQIdwg8S:tg8ZNa8Xa8AIdwa8S:tg8WN:tg8Xa8RaLIdwa8S:tgBNa80a8WN:tg8RNa8Wa8YNa8ZaRN:tg8Sa8Wa81NaBaRN:tgRNMMaIaINa8Xa8XNa8Sa8SNMMa8Ua8UNa8Ra8RNaRaRNMMN:rJbbj8:N9FmdkaecwfheaXcefgXaY6hwaYaX9hmbkkawceGTmba9pcefh9pxekdndndndna9vc9:fPdebdkazheinayaecdtgefaHBdbaaaefydbgeaz9hmbxikkdna8Ka8Ja8Ja9tfydbaHSEaaa9tfydbgzcdtfydbgecu9hmbaaa9rfydbhekaya9tfaHBdbaehHkayazcdtfaHBdbka9uce86bba9sce86bba8NIdwgRacacaR9DEhca9ncefh9ncecda9vceSEa8Mfh8Mka5cefg5a8E9hmbkka9nTmddnalTmbcbh8AcbhEindnayaEcdtgefydbgQaESmbaAaQcdtfydbhzdnaEaAaefydb9hgHmbaqazc8S2fgeaqaEc8S2fgXIdbaeIdbMUdbaeaXIdlaeIdlMUdlaeaXIdwaeIdwMUdwaeaXIdxaeIdxMUdxaeaXIdzaeIdzMUdzaeaXIdCaeIdCMUdCaeaXIdKaeIdKMUdKaeaXId3aeId3MUd3aeaXIdaaeIdaMUdaaeaXId8KaeId8KMUd8KaeaXIdyaeIdyMUdyka8LTmbavaQc8S2fgeavaEc8S2gwfgXIdbaeIdbMUdbaeaXIdlaeIdlMUdlaeaXIdwaeIdwMUdwaeaXIdxaeIdxMUdxaeaXIdzaeIdzMUdzaeaXIdCaeIdCMUdCaeaXIdKaeIdKMUdKaeaXId3aeId3MUd3aeaXIdaaeIdaMUdaaeaXId8KaeId8KMUd8KaeaXIdyaeIdyMUdya9kaQ2hLaihXa8LhKinaXaLfgeaXa8AfgQIdbaeIdbMUdbaeclfgYaQclfIdbaYIdbMUdbaecwfgYaQcwfIdbaYIdbMUdbaecxfgeaQcxfIdbaeIdbMUdbaXczfhXaKcufgKmbkaHmbJbbbbJbbjZaqawfgeIdygR:vaRJbbbb9BEaeIdwa3azcx2fgXIdwgRNaeIdzaXIdbg8RNaeIdaMg8Wa8WMMaRNaeIdlaXIdlg8WNaeIdCaRNaeId3MgRaRMMa8WNaeIdba8RNaeIdxa8WNaeIdKMgRaRMMa8RNaeId8KMMM:lNgRa83a83aR9DEh83ka8Aa9kfh8AaEcefgEal9hmbkcbhXa8JheindnaeydbgQcuSmbdnaXayaQcdtgKfydbgQ9hmbcuhQa8JaKfydbgKcuSmbayaKcdtfydbhQkaeaQBdbkaeclfhealaXcefgX9hmbkcbhXa8KheindnaeydbgQcuSmbdnaXayaQcdtgKfydbgQ9hmbcuhQa8KaKfydbgKcuSmbayaKcdtfydbhQkaeaQBdbkaeclfhealaXcefgX9hmbkka83aca8LEh83cbhKabhecbhYindnayaeydbcdtfydbgXayaeclfydbcdtfydbgQSmbaXayaecwfydbcdtfydbg8ASmbaQa8ASmbabaKcdtfgLaXBdbaLcwfa8ABdbaLclfaQBdbaKcifhKkaecxfheaYcifgYad6mbkdndnaJTmbaKak9nmba8Va839FTmbcbhdabhecbhXindnaoahaeydbgQcdtfydbcdtfIdba839ETmbabadcdtfgYaQBdbaYclfaeclfydbBdbaYcwfaecwfydbBdbadcifhdkaecxfheaXcifgXaK6mbkJFFuuh8Va9eTmeaohea9ehXJFFuuhRinaeIdbg8RaRaRa8R9EEg8WaRa8Ra839EgQEhRa8Wa8VaQEh8VaeclfheaXcufgXmbxdkkaKhdkadak0mbxdkkasclfabadalaAz:cjjjbkdndnadak0mbadhXxekdnaJmbadhXxekdna8Va9c9FmbadhXxekina8VJbb;aZNgRa9caRa9c9DEh8WJbbbbhRdna9eTmbaohea9ehAinaeIdbg8RaRa8Ra8W9FEaRa8RaR9EEhRaeclfheaAcufgAmbkkcbhXabhecbhAindnaoahaeydbgQcdtfydbcdtfIdba8W9ETmbabaXcdtfgKaQBdbaKclfaeclfydbBdbaKcwfaecwfydbBdbaXcifhXkaecxfheaAcifgAad6mbkJFFuuh8Vdna9eTmbaohea9ehAJFFuuh8RinaeIdbg8Ua8Ra8Ra8U9EEgIa8Ra8Ua8W9EgQEh8RaIa8VaQEh8VaeclfheaAcufgAmbkkdnaXad9hmbadhXxdkaRacacaR9DEhcaXak9nmeaXhda8Va9c9FmbkkdnamcjjjjlGTmbaOmbaXTmbcbh8AabheinaCaeydbgKfRbbc3thLaecwfgEydbhAdndna8JaKcdtgHfydbaeclfgzydbgQSmbcbhYa8KaQcdtfydbaK9hmekcjjjj94hYkaeaLaYVaKVBdbaCaQfRbbc3thLdndna8JaQcdtfydbaASmbcbhYa8KaAcdtfydbaQ9hmekcjjjj94hYkazaLaYVaQVBdbaCaAfRbbc3thYdndna8JaAcdtfydbaKSmbcbhQa8KaHfydbaA9hmekcjjjj94hQkaEaYaQVaAVBdbaecxfhea8Acifg8AaX6mbkkdnaOTmbaXTmbaXheinabaOabydbcdtfydbBdbabclfhbaecufgembkkdnaPTmbaPaUac:rNUdbka9hcdtascxffcxfhednina6Tmeaeydbcbyd1:jjjbH:bjjjbbaec98fhea6cufh6xbkkasc;W;qbf8KjjjjbaXk;Yieouabydlhvabydbclfcbaicdtz:ojjjbhoadci9UhrdnadTmbdnalTmbaehwadhDinaoalawydbcdtfydbcdtfgqaqydbcefBdbawclfhwaDcufgDmbxdkkaehwadhDinaoawydbcdtfgqaqydbcefBdbawclfhwaDcufgDmbkkdnaiTmbcbhDaohwinawydbhqawaDBdbawclfhwaqaDfhDaicufgimbkkdnadci6mbinaecwfydbhwaeclfydbhDaeydbhidnalTmbalawcdtfydbhwalaDcdtfydbhDalaicdtfydbhikavaoaicdtfgqydbcitfaDBdbavaqydbcitfawBdlaqaqydbcefBdbavaoaDcdtfgqydbcitfawBdbavaqydbcitfaiBdlaqaqydbcefBdbavaoawcdtfgwydbcitfaiBdbavawydbcitfaDBdlawawydbcefBdbaecxfhearcufgrmbkkabydbcbBdbk:todDue99aicd4aifhrcehwinawgDcethwaDar6mbkcuaDcdtgraDcFFFFi0Ecbyd:m:jjjbHjjjjbbhwaoaoyd9GgqcefBd9GaoaqcdtfawBdbawcFearz:ojjjbhkdnaiTmbalcd4hlaDcufhxcbhminamhDdnavTmbavamcdtfydbhDkcbadaDal2cdtfgDydlgwawcjjjj94SEgwcH4aw7c:F:b:DD2cbaDydbgwawcjjjj94SEgwcH4aw7c;D;O:B8J27cbaDydwgDaDcjjjj94SEgDcH4aD7c:3F;N8N27axGhwamcdthPdndndnavTmbakawcdtfgrydbgDcuSmeadavaPfydbal2cdtfgsIdbhzcehqinaqhrdnadavaDcdtfydbal2cdtfgqIdbaz9CmbaqIdlasIdl9CmbaqIdwasIdw9BmlkarcefhqakawarfaxGgwcdtfgrydbgDcu9hmbxdkkakawcdtfgrydbgDcuSmbadamal2cdtfgsIdbhzcehqinaqhrdnadaDal2cdtfgqIdbaz9CmbaqIdlasIdl9CmbaqIdwasIdw9BmikarcefhqakawarfaxGgwcdtfgrydbgDcu9hmbkkaramBdbamhDkabaPfaDBdbamcefgmai9hmbkkakcbyd1:jjjbH:bjjjbbaoaoyd9GcufBd9GdnaeTmbaiTmbcbhDaehwinawaDBdbawclfhwaiaDcefgD9hmbkcbhDaehwindnaDabydbgrSmbawaearcdtfgrydbBdbaraDBdbkawclfhwabclfhbaiaDcefgD9hmbkkk;Qodvuv998Jjjjjbca9Rgvczfcwfcbyd11jjbBdbavcb8Pdj1jjb83izavcwfcbydN1jjbBdbavcb8Pd:m1jjb83ibdnadTmbaicd4hodnabmbdnalTmbcbhrinaealarcdtfydbao2cdtfhwcbhiinavczfaifgDawaifIdbgqaDIdbgkakaq9EEUdbavaifgDaqaDIdbgkakaq9DEUdbaiclfgicx9hmbkarcefgrad9hmbxikkaocdthrcbhwincbhiinavczfaifgDaeaifIdbgqaDIdbgkakaq9EEUdbavaifgDaqaDIdbgkakaq9DEUdbaiclfgicx9hmbkaearfheawcefgwad9hmbxdkkdnalTmbcbhrinabarcx2fgiaealarcdtfydbao2cdtfgwIdbUdbaiawIdlUdlaiawIdwUdwcbhiinavczfaifgDawaifIdbgqaDIdbgkakaq9EEUdbavaifgDaqaDIdbgkakaq9DEUdbaiclfgicx9hmbkarcefgrad9hmbxdkkaocdthlcbhraehwinabarcx2fgiaearao2cdtfgDIdbUdbaiaDIdlUdlaiaDIdwUdwcbhiinavczfaifgDawaifIdbgqaDIdbgkakaq9EEUdbavaifgDaqaDIdbgkakaq9DEUdbaiclfgicx9hmbkawalfhwarcefgrad9hmbkkJbbbbavIdbavIdzgk:tgqaqJbbbb9DEgqavIdlavIdCgx:tgmamaq9DEgqavIdwavIdKgm:tgPaPaq9DEhPdnabTmbadTmbJbbbbJbbjZaP:vaPJbbbb9BEhqinabaqabIdbak:tNUdbabclfgvaqavIdbax:tNUdbabcwfgvaqavIdbam:tNUdbabcxfhbadcufgdmbkkaPk:ZlewudnaeTmbcbhvabhoinaoavBdbaoclfhoaeavcefgv9hmbkkdnaiTmbcbhrinadarcdtfhwcbhDinalawaDcdtgvc;a1jjbfydbcdtfydbcdtfydbhodnabalawavfydbcdtfydbgqcdtfgkydbgvaqSmbinakabavgqcdtfgxydbgvBdbaxhkaqav9hmbkkdnabaocdtfgkydbgvaoSmbinakabavgocdtfgxydbgvBdbaxhkaoav9hmbkkdnaqaoSmbabaqaoaqao0Ecdtfaqaoaqao6EBdbkaDcefgDci9hmbkarcifgrai6mbkkdnaembcbskcbhxindnalaxcdtgvfydbax9hmbaxhodnabavfgDydbgvaxSmbaDhqinaqabavgocdtfgkydbgvBdbakhqaoav9hmbkkaDaoBdbkaxcefgxae9hmbkcbhvabhocbhkindndnavalydbgq9hmbdnavaoydbgq9hmbaoakBdbakcefhkxdkaoabaqcdtfydbBdbxekaoabaqcdtfydbBdbkaoclfhoalclfhlaeavcefgv9hmbkakk;Jiilud99duabcbaecltz:ojjjbhvdnalTmbadhoaihralhwinarcwfIdbhDarclfIdbhqavaoydbcltfgkarIdbakIdbMUdbakclfgxaqaxIdbMUdbakcwfgxaDaxIdbMUdbakcxfgkakIdbJbbjZMUdbaoclfhoarcxfhrawcufgwmbkkdnaeTmbavhraehkinarcxfgoIdbhDaocbBdbararIdbJbbbbJbbjZaD:vaDJbbbb9BEgDNUdbarclfgoaDaoIdbNUdbarcwfgoaDaoIdbNUdbarczfhrakcufgkmbkkdnalTmbinavadydbcltfgrcxfgkaicwfIdbarcwfIdb:tgDaDNaiIdbarIdb:tgDaDNaiclfIdbarclfIdb:tgDaDNMMgDakIdbgqaqaD9DEUdbadclfhdaicxfhialcufglmbkkdnaeTmbavcxfhrinabarIdbUdbarczfhrabclfhbaecufgembkkk8MbabaeadaialavcbcbcbcbcbaoarawaDz:bjjjbk8MbabaeadaialavaoarawaDaqakaxamaPz:bjjjbk:DCoDud99rue99iul998Jjjjjbc;Wb9Rgw8KjjjjbdndnarmbcbhDxekawcxfcbc;Kbz:ojjjb8Aawcuadcx2adc;v:Q;v:Qe0Ecbyd:m:jjjbHjjjjbbgqBdxawceBd2aqaeadaicbz:ejjjb8AawcuadcdtadcFFFFi0Egkcbyd:m:jjjbHjjjjbbgxBdzawcdBd2adcd4adfhmceheinaegicetheaiam6mbkcbhPawcuaicdtgsaicFFFFi0Ecbyd:m:jjjbHjjjjbbgzBdCawciBd2dndnar:ZgH:rJbbbZMgO:lJbbb9p9DTmbaO:Ohexekcjjjj94hekaicufhAc:bwhmcbhCadhXcbhQinaChLaeamgKcufaeaK9iEaPgDcefaeaD9kEhYdndnadTmbaYcuf:YhOaqhiaxheadhmindndnaiIdbaONJbbbZMg8A:lJbbb9p9DTmba8A:OhCxekcjjjj94hCkaCcCthCdndnaiclfIdbaONJbbbZMg8A:lJbbb9p9DTmba8A:OhExekcjjjj94hEkaEcqtaCVhCdndnaicwfIdbaONJbbbZMg8A:lJbbb9p9DTmba8A:OhExekcjjjj94hEkaeaCaEVBdbaicxfhiaeclfheamcufgmmbkazcFeasz:ojjjbh3cbh5cbhPindna3axaPcdtfydbgCcm4aC7c:v;t;h;Ev2gics4ai7aAGgmcdtfgEydbgecuSmbaeaCSmbcehiina3amaifaAGgmcdtfgEydbgecuSmeaicefhiaeaC9hmbkkaEaCBdba5aecuSfh5aPcefgPad9hmbxdkkazcFeasz:ojjjb8Acbh5kaDaYa5ar0giEhPaLa5aiEhCdna5arSmbaYaKaiEgmaP9Rcd9imbdndnaQcl0mbdnaX:ZgOaL:Zg8A:taY:Yg8EaD:Y:tg8Fa8EaK:Y:tgaa5:ZghaH:tNNNaOaH:taaNa8Aah:tNa8AaH:ta8FNahaO:tNM:va8EMJbbbZMgO:lJbbb9p9DTmbaO:Ohexdkcjjjj94hexekaPamfcd9Theka5aXaiEhXaQcefgQcs9hmekkdndnaCmbcihicbhDxekcbhiawakcbyd:m:jjjbHjjjjbbg5BdKawclBd2aPcuf:Yh8AdndnadTmbaqhiaxheadhmindndnaiIdba8ANJbbbZMgO:lJbbb9p9DTmbaO:OhCxekcjjjj94hCkaCcCthCdndnaiclfIdba8ANJbbbZMgO:lJbbb9p9DTmbaO:OhExekcjjjj94hEkaEcqtaCVhCdndnaicwfIdba8ANJbbbZMgO:lJbbb9p9DTmbaO:OhExekcjjjj94hEkaeaCaEVBdbaicxfhiaeclfheamcufgmmbkazcFeasz:ojjjbh3cbhDcbhYindndndna3axaYcdtgKfydbgCcm4aC7c:v;t;h;Ev2gics4ai7aAGgmcdtfgEydbgecuSmbcehiinaxaecdtgefydbaCSmdamaifheaicefhia3aeaAGgmcdtfgEydbgecu9hmbkkaEaYBdbaDhiaDcefhDxeka5aefydbhika5aKfaiBdbaYcefgYad9hmbkcuaDc32giaDc;j:KM;jb0EhexekazcFeasz:ojjjb8AcbhDcbhekawaecbyd:m:jjjbHjjjjbbgeBd3awcvBd2aecbaiz:ojjjbhEavcd4hKdnadTmbdnalTmbaKcdth3a5hCaqhealhmadhAinaEaCydbc32fgiaeIdbaiIdbMUdbaiaeclfIdbaiIdlMUdlaiaecwfIdbaiIdwMUdwaiamIdbaiIdxMUdxaiamclfIdbaiIdzMUdzaiamcwfIdbaiIdCMUdCaiaiIdKJbbjZMUdKaCclfhCaecxfheama3fhmaAcufgAmbxdkka5hmaqheadhCinaEamydbc32fgiaeIdbaiIdbMUdbaiaeclfIdbaiIdlMUdlaiaecwfIdbaiIdwMUdwaiaiIdxJbbbbMUdxaiaiIdzJbbbbMUdzaiaiIdCJbbbbMUdCaiaiIdKJbbjZMUdKamclfhmaecxfheaCcufgCmbkkdnaDTmbaEhiaDheinaiaiIdbJbbbbJbbjZaicKfIdbgO:vaOJbbbb9BEgONUdbaiclfgmaOamIdbNUdbaicwfgmaOamIdbNUdbaicxfgmaOamIdbNUdbaiczfgmaOamIdbNUdbaicCfgmaOamIdbNUdbaic3fhiaecufgembkkcbhCawcuaDcdtgYaDcFFFFi0Egicbyd:m:jjjbHjjjjbbgeBdaawcoBd2awaicbyd:m:jjjbHjjjjbbg3Bd8KaecFeaYz:ojjjbhxdnadTmbJbbjZJbbjZa8A:vaPceSEaoNgOaONh8AaKcdthPalheina8Aaec;81jjbalEgmIdwaEa5ydbgAc32fgiIdC:tgOaONamIdbaiIdx:tgOaONamIdlaiIdz:tgOaONMMNaqcwfIdbaiIdw:tgOaONaqIdbaiIdb:tgOaONaqclfIdbaiIdl:tgOaONMMMhOdndnaxaAcdtgifgmydbcuSmba3aifIdbaO9ETmekamaCBdba3aifaOUdbka5clfh5aqcxfhqaeaPfheadaCcefgC9hmbkkabaxaYz:njjjb8AcrhikaicdthiinaiTmeaic98fgiawcxffydbcbyd1:jjjbH:bjjjbbxbkkawc;Wbf8KjjjjbaDk:Ydidui99ducbhi8Jjjjjbca9Rglczfcwfcbyd11jjbBdbalcb8Pdj1jjb83izalcwfcbydN1jjbBdbalcb8Pd:m1jjb83ibdndnaembJbbjFhvJbbjFhoJbbjFhrxekadcd4cdthwincbhdinalczfadfgDabadfIdbgvaDIdbgoaoav9EEUdbaladfgDavaDIdbgoaoav9DEUdbadclfgdcx9hmbkabawfhbaicefgiae9hmbkalIdwalIdK:thralIdlalIdC:thoalIdbalIdz:thvkJbbbbavavJbbbb9DEgvaoaoav9DEgvararav9DEk9DeeuabcFeaicdtz:ojjjbhlcbhbdnadTmbindnalaeydbcdtfgiydbcu9hmbaiabBdbabcefhbkaeclfheadcufgdmbkkabk9teiucbcbyd:q:jjjbgeabcifc98GfgbBd:q:jjjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;teeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk:3eedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdxaialBdwaialBdlaialBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabk9teiucbcbyd:q:jjjbgeabcrfc94GfgbBd:q:jjjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik9:eiuZbhedndncbyd:q:jjjbgdaecztgi9nmbcuheadai9RcFFifcz4nbcuSmekadhekcbabae9Rcifc98Gcbyd:q:jjjbfgdBd:q:jjjbdnadZbcztge9nmbadae9RcFFifcz4nb8Akkk:Iedbcjwk1eFFuuFFuuFFuuFFuFFFuFFFuFbbbbbbbbeeebeebebbeeebebbbbbebebbbbbbbbbebbbdbbbbbbbebbbebbbdbbbbbbbbbbbeeeeebebbebbebebbbeebbbbbbbbbbbbbbbbbbbbbc1Dkxebbbdbbb:GNbb",e=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var s,r=WebAssembly.instantiate(n(t),{}).then(function(b){s=b.instance,s.exports.__wasm_call_ctors()});function n(b){for(var u=new Uint8Array(b.length),m=0;m<b.length;++m){var p=b.charCodeAt(m);u[m]=p>96?p-97:p>64?p-39:p+4}for(var y=0,m=0;m<b.length;++m)u[y++]=u[m]<60?e[u[m]]:(u[m]-60)*64+u[++m];return u.buffer.slice(0,y)}function a(b){if(!b)throw new Error("Assertion failed")}function i(b){return new Uint8Array(b.buffer,b.byteOffset,b.byteLength)}function o(b,u,m){var p=s.exports.sbrk,y=p(u.length*4),v=p(m*4),x=new Uint8Array(s.exports.memory.buffer),M=i(u);x.set(M,y);var S=b(v,y,u.length,m);x=new Uint8Array(s.exports.memory.buffer);var T=new Uint32Array(m);new Uint8Array(T.buffer).set(x.subarray(v,v+m*4)),M.set(x.subarray(y,y+u.length*4)),p(y-p(0));for(var A=0;A<u.length;++A)u[A]=T[u[A]];return[T,S]}function c(b){for(var u=0,m=0;m<b.length;++m){var p=b[m];u=u<p?p:u}return u}function l(b,u,m,p,y,v,x,M,S){var T=s.exports.sbrk,A=T(4),_=T(m*4),I=T(y*v),R=T(m*4),N=new Uint8Array(s.exports.memory.buffer);N.set(i(p),I),N.set(i(u),R);var B=b(_,R,m,I,y,v,x,M,S,A);N=new Uint8Array(s.exports.memory.buffer);var O=new Uint32Array(B);i(O).set(N.subarray(_,_+B*4));var P=new Float32Array(1);return i(P).set(N.subarray(A,A+4)),T(A-T(0)),[O,P[0]]}function d(b,u,m,p,y,v,x,M,S,T,A,_,I){var R=s.exports.sbrk,N=R(4),B=R(m*4),O=R(y*v),P=R(y*M),F=R(S.length*4),K=R(m*4),$=T?R(y):0,W=new Uint8Array(s.exports.memory.buffer);W.set(i(p),O),W.set(i(x),P),W.set(i(S),F),W.set(i(u),K),T&&W.set(i(T),$);var J=b(B,K,m,O,y,v,P,M,F,S.length,$,A,_,I,N);W=new Uint8Array(s.exports.memory.buffer);var re=new Uint32Array(J);i(re).set(W.subarray(B,B+J*4));var ee=new Float32Array(1);return i(ee).set(W.subarray(N,N+4)),R(N-R(0)),[re,ee[0]]}function f(b,u,m,p){var y=s.exports.sbrk,v=y(m*p),x=new Uint8Array(s.exports.memory.buffer);x.set(i(u),v);var M=b(v,m,p);return y(v-y(0)),M}function h(b,u,m,p,y,v,x,M){var S=s.exports.sbrk,T=S(M*4),A=S(m*p),_=S(m*v),I=new Uint8Array(s.exports.memory.buffer);I.set(i(u),A),y&&I.set(i(y),_);var R=b(T,A,m,p,_,v,x,M);I=new Uint8Array(s.exports.memory.buffer);var N=new Uint32Array(R);return i(N).set(I.subarray(T,T+R*4)),S(T-S(0)),N}var g={LockBorder:1,Sparse:2,ErrorAbsolute:4,Prune:8,_InternalDebug:1<<30};return{ready:r,supported:!0,compactMesh:function(b){a(b instanceof Uint32Array||b instanceof Int32Array||b instanceof Uint16Array||b instanceof Int16Array),a(b.length%3==0);var u=b.BYTES_PER_ELEMENT==4?b:new Uint32Array(b);return o(s.exports.meshopt_optimizeVertexFetchRemap,u,c(b)+1)},simplify:function(b,u,m,p,y,v){a(b instanceof Uint32Array||b instanceof Int32Array||b instanceof Uint16Array||b instanceof Int16Array),a(b.length%3==0),a(u instanceof Float32Array),a(u.length%m==0),a(m>=3),a(p>=0&&p<=b.length),a(p%3==0),a(y>=0);for(var x=0,M=0;M<(v?v.length:0);++M)a(v[M]in g),x|=g[v[M]];var S=b.BYTES_PER_ELEMENT==4?b:new Uint32Array(b),T=l(s.exports.meshopt_simplify,S,b.length,u,u.length/m,m*4,p,y,x);return T[0]=b instanceof Uint32Array?T[0]:new b.constructor(T[0]),T},simplifyWithAttributes:function(b,u,m,p,y,v,x,M,S,T){a(b instanceof Uint32Array||b instanceof Int32Array||b instanceof Uint16Array||b instanceof Int16Array),a(b.length%3==0),a(u instanceof Float32Array),a(u.length%m==0),a(m>=3),a(p instanceof Float32Array),a(p.length%y==0),a(y>=0),a(x==null||x instanceof Uint8Array),a(x==null||x.length==u.length/m),a(M>=0&&M<=b.length),a(M%3==0),a(S>=0),a(Array.isArray(v)),a(y>=v.length),a(v.length<=32);for(var A=0;A<v.length;++A)a(v[A]>=0);for(var _=0,A=0;A<(T?T.length:0);++A)a(T[A]in g),_|=g[T[A]];var I=b.BYTES_PER_ELEMENT==4?b:new Uint32Array(b),R=d(s.exports.meshopt_simplifyWithAttributes,I,b.length,u,u.length/m,m*4,p,y*4,new Float32Array(v),x?new Uint8Array(x):null,M,S,_);return R[0]=b instanceof Uint32Array?R[0]:new b.constructor(R[0]),R},getScale:function(b,u){return a(b instanceof Float32Array),a(b.length%u==0),a(u>=3),f(s.exports.meshopt_simplifyScale,b,b.length/u,u*4)},simplifyPoints:function(b,u,m,p,y,v){return a(b instanceof Float32Array),a(b.length%u==0),a(u>=3),a(m>=0&&m<=b.length/u),p?(a(p instanceof Float32Array),a(p.length%y==0),a(y>=3),a(b.length/u==p.length/y),h(s.exports.meshopt_simplifyPoints,b,b.length/u,u*4,p,y*4,v,m)):h(s.exports.meshopt_simplifyPoints,b,b.length/u,u*4,void 0,0,0,m)}}})();var QI=(function(){var t="b9H79TebbbeVx9Geueu9Geub9Gbb9Giuuueu9Gmuuuuuuuuuuu9999eu9Gvuuuuueu9Gwuuuuuuuub9Gxuuuuuuuuuuuueu9Gkuuuuuuuuuu99eu9Gouuuuuub9Gruuuuuuub9GluuuubiOHdilvorwDqqkbiibeilve9Weiiviebeoweuec;G:Odkr:Yewo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9I919P29K9nW79O2Wt79c9V919U9KbeX9TW79O9V9Wt9F9I919P29K9nW79O2Wt7bo39TW79O9V9Wt9F9J9V9T9W91tWJ2917tWV9c9V919U9K7br39TW79O9V9Wt9F9J9V9T9W91tW9nW79O2Wt9c9V919U9K7bDL9TW79O9V9Wt9F9V9Wt9P9T9P96W9nW79O2Wtbql79IV9RbkDwebcekdsPq;Q9BHdbkIbabaec9:fgefcufae9Ugeabci9Uadfcufad9Ugbaeab0Ek:w8KDPue99eux99dui99euo99iu8Jjjjjbc:WD9Rgm8KjjjjbdndnalmbcbhPxekamc:Cwfcbc;Kbz:njjjb8Adndnalcb9imbaoal9nmbamcuaocdtaocFFFFi0Egscbyd;y1jjbHjjjjbbgzBd:CwamceBd;8wamascbyd;y1jjbHjjjjbbgHBd:GwamcdBd;8wamcualcdtalcFFFFi0Ecbyd;y1jjbHjjjjbbgOBd:KwamciBd;8waihsalhAinazasydbcdtfcbBdbasclfhsaAcufgAmbkaihsalhAinazasydbcdtfgCaCydbcefBdbasclfhsaAcufgAmbkaihsalhCcbhXindnazasydbcdtgQfgAydbcb9imbaHaQfaXBdbaAaAydbgQcjjjj94VBdbaQaXfhXkasclfhsaCcufgCmbkalci9UhLdnalci6mbcbhsaihAinaAcwfydbhCaAclfydbhXaHaAydbcdtfgQaQydbgQcefBdbaOaQcdtfasBdbaHaXcdtfgXaXydbgXcefBdbaOaXcdtfasBdbaHaCcdtfgCaCydbgCcefBdbaOaCcdtfasBdbaAcxfhAaLascefgs9hmbkkaihsalhAindnazasydbcdtgCfgXydbgQcu9kmbaXaQcFFFFrGgQBdbaHaCfgCaCydbaQ9RBdbkasclfhsaAcufgAmbxdkkamcuaocdtgsaocFFFFi0EgAcbyd;y1jjbHjjjjbbgzBd:CwamceBd;8wamaAcbyd;y1jjbHjjjjbbgHBd:GwamcdBd;8wamcualcdtalcFFFFi0Ecbyd;y1jjbHjjjjbbgOBd:KwamciBd;8wazcbasz:njjjbhXalci9UhLaihsalhAinaXasydbcdtfgCaCydbcefBdbasclfhsaAcufgAmbkdnaoTmbcbhsaHhAaXhCaohQinaAasBdbaAclfhAaCydbasfhsaCclfhCaQcufgQmbkkdnalci6mbcbhsaihAinaAcwfydbhCaAclfydbhQaHaAydbcdtfgKaKydbgKcefBdbaOaKcdtfasBdbaHaQcdtfgQaQydbgQcefBdbaOaQcdtfasBdbaHaCcdtfgCaCydbgCcefBdbaOaCcdtfasBdbaAcxfhAaLascefgs9hmbkkaoTmbcbhsaohAinaHasfgCaCydbaXasfydb9RBdbasclfhsaAcufgAmbkkamaLcbyd;y1jjbHjjjjbbgsBd:OwamclBd;8wascbaLz:njjjbhYamcuaLcK2alcjjjjd0Ecbyd;y1jjbHjjjjbbg8ABd:SwamcvBd;8wJbbbbhEdnalci6g3mbarcd4hKaihAa8AhsaLhrJbbbbh5inavaAclfydbaK2cdtfgCIdlh8EavaAydbaK2cdtfgXIdlhEavaAcwfydbaK2cdtfgQIdlh8FaCIdwhaaXIdwhhaQIdwhgasaCIdbg8JaXIdbg8KMaQIdbg8LMJbbnn:vUdbasclfaXIdlaCIdlMaQIdlMJbbnn:vUdbaQIdwh8MaCIdwh8NaXIdwhyascxfa8EaE:tg8Eagah:tggNa8FaE:tg8Faaah:tgaN:tgEJbbbbJbbjZa8Ja8K:tg8Ja8FNa8La8K:tg8Ka8EN:tghahNaEaENaaa8KNaga8JN:tgEaENMM:rg8K:va8KJbbbb9BEg8ENUdbasczfaEa8ENUdbascCfaha8ENUdbascwfa8Maya8NMMJbbnn:vUdba5a8KMh5aAcxfhAascKfhsarcufgrmbka5aL:Z:vJbbbZNhEkamcuaLcdtalcFFFF970Ecbyd;y1jjbHjjjjbbgCBd:WwamcoBd;8waEaq:ZNhEdna3mbcbhsaChAinaAasBdbaAclfhAaLascefgs9hmbkkaE:rhhcuh8PamcuaLcltalcFFFFd0Ecbyd;y1jjbHjjjjbbgIBd:0wamcrBd;8wcbaIa8AaCaLz:djjjb8AJFFuuhyJFFuuh8RJFFuuh8Sdnalci6gXmbJFFuuh8Sa8AhsaLhAJFFuuh8RJFFuuhyinascwfIdbgEayayaE9EEhyasclfIdbgEa8Ra8RaE9EEh8RasIdbgEa8Sa8SaE9EEh8SascKfhsaAcufgAmbkkahJbbbZNhgamaocetgscuaocu9kEcbyd;y1jjbHjjjjbbgABd:4waAcFeasz:njjjbhCdnaXmbcbhAJFFuuhEa8Ahscuh8PinascwfIdbay:tghahNasIdba8S:tghahNasclfIdba8R:tghahNMM:rghaEa8PcuSahaE9DVgXEhEaAa8PaXEh8PascKfhsaLaAcefgA9hmbkkamczfcbcjwz:njjjb8Aamcwf9cb83ibam9cb83ibagaxNhRJbbjZak:th8Ncbh8UJbbbbh8VJbbbbh8WJbbbbh8XJbbbbh8YJbbbbh8ZJbbbbh80cbh81cbhPinJbbbbhEdna8UTmbJbbjZa8U:Z:vhEkJbbbbhhdna80a80Na8Ya8YNa8Za8ZNMMg8KJbbbb9BmbJbbjZa8K:r:vhhka8XaENh5a8WaENh8Fa8VaENhaa8PhQdndndndndna8UaPVTmbamydwgBTmea80ahNh8Ja8ZahNh8La8YahNh8Maeamydbcdtfh83cbh3JFFuuhEcvhXcuhQindnaza83a3cdtfydbcdtgsfydbgvTmbaOaHasfydbcdtfhAindndnaCaiaAydbgKcx2fgsclfydbgrcetf8Vebcs4aCasydbgLcetf8Vebcs4faCascwfydbglcetf8Vebcs4fgombcbhsxekcehsazaLcdtfydbgLceSmbcehsazarcdtfydbgrceSmbcehsazalcdtfydbglceSmbdnarcdSaLcdSfalcdSfcd6mbaocefhsxekaocdfhskdnasaX9kmba8AaKcK2fgLIdwa5:thhaLIdla8F:th8KaLIdbaa:th8EdndnakJbbbb9DTmba8E:lg8Ea8K:lg8Ka8Ea8K9EEg8Kah:lgha8Kah9EEag:vJbbjZMhhxekahahNa8Ea8ENa8Ka8KNMM:rag:va8NNJbbjZMJ9VO:d86JbbjZaLIdCa8JNaLIdxa8MNa8LaLIdzNMMakN:tghahJ9VO:d869DENhhkaKaQasaX6ahaE9DVgLEhQasaXaLEhXahaEaLEhEkaAclfhAavcufgvmbkka3cefg3aB9hmbkkaQcu9hmekama5Ud:ODama8FUd:KDamaaUd:GDamcuBd:qDamcFFF;7rBdjDaIcba8AaYamc:GDfakJbbbb9Damc:qDfamcjDfz:ejjjbamyd:qDhQdndnaxJbbbb9ETmba8UaD6mbaQcuSmeceh3amIdjDaR9EmixdkaQcu9hmekdna8UTmbdnamydlgza8Uci2fgsciGTmbadasfcba8Uazcu7fciGcefz:njjjb8AkabaPcltfgzam8Pib83dbazcwfamcwf8Pib83dbaPcefhPkc3hzinazc98Smvamc:Cwfazfydbcbyd;u1jjbH:bjjjbbazc98fhzxbkkcbh3a8Uaq9pmbamydwaCaiaQcx2fgsydbcetf8Vebcs4aCascwfydbcetf8Vebcs4faCasclfydbcetf8Vebcs4ffaw9nmekcbhscbhAdna81TmbcbhAamczfhXinamczfaAcdtfaXydbgLBdbaXclfhXaAaYaLfRbbTfhAa81cufg81mbkkamydwhlamydbhXam9cu83i:GDam9cu83i:ODam9cu83i:qDam9cu83i:yDaAc;8eaAclfc:bd6Eh81inamcjDfasfcFFF;7rBdbasclfgscz9hmbka81cdthBdnalTmbaeaXcdtfhocbhrindnazaoarcdtfydbcdtgsfydbgvTmbaOaHasfydbcdtfhAcuhLcuhsinazaiaAydbgKcx2fgXclfydbcdtfydbazaXydbcdtfydbfazaXcwfydbcdtfydbfgXasaXas6gXEhsaKaLaXEhLaAclfhAavcufgvmbkaLcuSmba8AaLcK2fgAIdway:tgEaENaAIdba8S:tgEaENaAIdla8R:tgEaENMM:rhEcbhAindndnasamc:qDfaAfgvydbgX6mbasaX9hmeaEamcjDfaAfIdb9FTmekavasBdbamc:GDfaAfaLBdbamcjDfaAfaEUdbxdkaAclfgAcz9hmbkkarcefgral9hmbkkamczfaBfhLcbhscbhAindnamc:GDfasfydbgXcuSmbaLaAcdtfaXBdbaAcefhAkasclfgscz9hmbkaAa81fg81TmbJFFuuhhcuhKamczfhsa81hvcuhLina8AasydbgXcK2fgAIdway:tgEaENaAIdba8S:tgEaENaAIdla8R:tgEaENMM:rhEdndnazaiaXcx2fgAclfydbcdtfydbazaAydbcdtfydbfazaAcwfydbcdtfydbfgAaL6mbaAaL9hmeaEah9DTmekaEhhaAhLaXhKkasclfhsavcufgvmbkaKcuSmbaKhQkdnamaiaQcx2fgrydbarclfydbarcwfydbaCabaeadaPawaqa3z:fjjjbTmbaPcefhPJbbbbh8VJbbbbh8WJbbbbh8XJbbbbh8YJbbbbh8ZJbbbbh80kcbhXinaOaHaraXcdtfydbcdtgAfydbcdtfgKhsazaAfgvydbgLhAdnaLTmbdninasydbaQSmeasclfhsaAcufgATmdxbkkasaKaLcdtfc98fydbBdbavavydbcufBdbkaXcefgXci9hmbka8AaQcK2fgsIdbhEasIdlhhasIdwh8KasIdxh8EasIdzh5asIdCh8FaYaQfce86bba80a8FMh80a8Za5Mh8Za8Ya8EMh8Ya8Xa8KMh8Xa8WahMh8Wa8VaEMh8Vamydxh8Uxbkkamc:WDf8KjjjjbaPk;Vvivuv99lu8Jjjjjbca9Rgv8Kjjjjbdndnalcw0mbaiydbhoaeabcitfgralcdtcufBdlaraoBdbdnalcd6mbaiclfhoalcufhwarcxfhrinaoydbhDarcuBdbarc98faDBdbarcwfhraoclfhoawcufgwmbkkalabfhrxekcbhDavczfcwfcbBdbav9cb83izavcwfcbBdbav9cb83ibJbbjZhqJbbjZhkinadaiaDcdtfydbcK2fhwcbhrinavczfarfgoawarfIdbgxaoIdbgm:tgPakNamMgmUdbavarfgoaPaxam:tNaoIdbMUdbarclfgrcx9hmbkJbbjZaqJbbjZMgq:vhkaDcefgDal9hmbkcbhoadcbcecdavIdlgxavIdwgm9GEgravIdbgPam9GEaraPax9GEgscdtgrfhzavczfarfIdbhxaihralhwinaiaocdtfgDydbhHaDarydbgOBdbaraHBdbarclfhraoazaOcK2fIdbax9Dfhoawcufgwmbkaeabcitfhrdndnaocv6mbaoalc98f6mekaraiydbBdbaralcdtcufBdlaiclfhoalcufhwarcxfhrinaoydbhDarcuBdbarc98faDBdbarcwfhraoclfhoawcufgwmbkalabfhrxekaraxUdbararydlc98GasVBdlabcefaeadaiaoz:djjjbhwararydlciGawabcu7fcdtVBdlawaeadaiaocdtfalao9Rz:djjjbhrkavcaf8Kjjjjbark:;idiud99dndnabaecitfgwydlgDciGgqciSmbinabcbaDcd4gDalaqcdtfIdbawIdb:tgkJbbbb9FEgwaecefgefadaialavaoarz:ejjjbak:larIdb9FTmdabawaD7aefgecitfgwydlgDciGgqci9hmbkkabaecitfgeclfhbdnavmbcuhwindnaiaeydbgDfRbbmbadaDcK2fgqIdwalIdw:tgkakNaqIdbalIdb:tgkakNaqIdlalIdl:tgkakNMM:rgkarIdb9DTmbarakUdbaoaDBdbkaecwfheawcefgwabydbcd46mbxdkkcuhwindnaiaeydbgDfRbbmbadaDcK2fgqIdbalIdb:t:lgkaqIdlalIdl:t:lgxakax9EEgkaqIdwalIdw:t:lgxakax9EEgkarIdb9DTmbarakUdbaoaDBdbkaecwfheawcefgwabydbcd46mbkkk;llevudnabydwgxaladcetfgm8Vebcs4alaecetfgP8Vebgscs4falaicetfgz8Vebcs4ffaD0abydxaq9pVakVgDce9hmbavawcltfgxab8Pdb83dbaxcwfabcwfgx8Pdb83dbdnaxydbgqTmbaoabydbcdtfhxaqhsinalaxydbcetfcFFi87ebaxclfhxascufgsmbkkdnabydxglci2gsabydlgxfgkciGTmbarakfcbalaxcu7fciGcefz:njjjb8Aabydxci2hsabydlhxabydwhqkab9cb83dwababydbaqfBdbabascifc98GaxfBdlaP8Vebhscbhxkdnascztcz91cu9kmbabaxcefBdwaPax87ebaoabydbcdtfaxcdtfaeBdbkdnam8Uebcu9kmbababydwgxcefBdwamax87ebaoabydbcdtfaxcdtfadBdbkdnaz8Uebcu9kmbababydwgxcefBdwazax87ebaoabydbcdtfaxcdtfaiBdbkarabydlfabydxci2faPRbb86bbarabydlfabydxci2fcefamRbb86bbarabydlfabydxci2fcdfazRbb86bbababydxcefBdxaDk8LbabaeadaialavaoarawaDaDaqJbbbbz:cjjjbk;Nkovud99euv99eul998Jjjjjbc:W;ae9Rgo8KjjjjbdndnadTmbavcd4hrcbhwcbhDindnaiaeclfydbar2cdtfgvIdbaiaeydbar2cdtfgqIdbgk:tgxaiaecwfydbar2cdtfgmIdlaqIdlgP:tgsNamIdbak:tgzavIdlaP:tgPN:tgkakNaPamIdwaqIdwgH:tgONasavIdwaH:tgHN:tgPaPNaHazNaOaxN:tgxaxNMM:rgsJbbbb9Bmbaoc:W:qefawcx2fgAakas:vUdwaAaxas:vUdlaAaPas:vUdbaoc8Wfawc8K2fgAaq8Pdb83dbaAav8Pdb83dxaAam8Pdb83dKaAcwfaqcwfydbBdbaAcCfavcwfydbBdbaAcafamcwfydbBdbawcefhwkaecxfheaDcifgDad6mbkab9cb83dbabcyf9cb83dbabcaf9cb83dbabcKf9cb83dbabczf9cb83dbabcwf9cb83dbawTmeaocbBd8Sao9cb83iKao9cb83izaoczfaoc8Wfawci2cxaoc8Sfcbcrz1jjjbaoIdKhCaoIdChXaoIdzhQao9cb83iwao9cb83ibaoaoc:W:qefawcxaoc8Sfcbciz1jjjbJbbjZhkaoIdwgPJbbbbJbbjZaPaPNaoIdbgPaPNaoIdlgsasNMM:rgx:vaxJbbbb9BEgzNhxasazNhsaPazNhzaoc:W:qefheawhvinaecwfIdbaxNaeIdbazNasaeclfIdbNMMgPakaPak9DEhkaecxfheavcufgvmbkabaCUdwabaXUdlabaQUdbabaoId3UdxdndnakJ;n;m;m899FmbJbbbbhPaoc:W:qefheaoc8WfhvinaCavcwfIdb:taecwfIdbgHNaQavIdb:taeIdbgONaXavclfIdb:taeclfIdbgLNMMaxaHNazaONasaLNMM:vgHaPaHaP9EEhPavc8KfhvaecxfheawcufgwmbkabaxUd8KabasUdaabazUd3abaCaxaPN:tUdKabaXasaPN:tUdCabaQazaPN:tUdzabJbbjZakakN:t:rgkUdydndnaxJbbj:;axJbbj:;9GEgPJbbjZaPJbbjZ9FEJbb;:9cNJbbbZJbbb:;axJbbbb9GEMgP:lJbbb9p9DTmbaP:Ohexekcjjjj94hekabae86b8UdndnasJbbj:;asJbbj:;9GEgPJbbjZaPJbbjZ9FEJbb;:9cNJbbbZJbbb:;asJbbbb9GEMgP:lJbbb9p9DTmbaP:Ohvxekcjjjj94hvkabav86bRdndnazJbbj:;azJbbj:;9GEgPJbbjZaPJbbjZ9FEJbb;:9cNJbbbZJbbb:;azJbbbb9GEMgP:lJbbb9p9DTmbaP:Ohqxekcjjjj94hqkabaq86b8SdndnaecKtcK91:YJbb;:9c:vax:t:lavcKtcK91:YJbb;:9c:vas:t:laqcKtcK91:YJbb;:9c:vaz:t:lakMMMJbb;:9cNJbbjZMgk:lJbbb9p9DTmbak:Ohexekcjjjj94hekaecFbaecFb9iEhexekabcjjj;8iBdycFbhekabae86b8Vxekab9cb83dbabcyf9cb83dbabcaf9cb83dbabcKf9cb83dbabczf9cb83dbabcwf9cb83dbkaoc:W;aef8Kjjjjbk;Iwwvul99iud99eue99eul998Jjjjjbcje9Rgr8Kjjjjbavcd4hwaicd4hDdndnaoTmbarc;abfcbaocdtgvz:njjjb8Aarc;Gbfcbavz:njjjb8AarhvarcafhiaohqinavcFFF97BdbaicFFF;7rBdbaiclfhiavclfhvaqcufgqmbkdnadTmbcbhkinaeakaD2cdtfgvIdwhxavIdlhmavIdbhPalakaw2cdtfIdbhsarc;abfhzarhiarc;GbfhHarcafhqcj1jjbhvaohOinasavcwfIdbaxNavIdbaPNavclfIdbamNMMgAMhCakhXdnaAas:tgAaqIdbgQ9DgLmbaHydbhXkaHaXBdbakhXdnaCaiIdbgK9EmbazydbhXaKhCkazaXBdbaiaCUdbaqaAaQaLEUdbavcxfhvaqclfhqaHclfhHaiclfhiazclfhzaOcufgOmbkakcefgkad9hmbkkadThkJbbbbhCcbhXarc;abfhvarc;Gbfhicbhqinalavydbgzaw2cdtfIdbalaiydbgHaw2cdtfIdbaeazaD2cdtfgzIdwaeaHaD2cdtfgHIdw:tgsasNazIdbaHIdb:tgsasNazIdlaHIdl:tgsasNMM:rMMgsaCasaC9EgzEhCaqaXazEhXaiclfhiavclfhvaoaqcefgq9hmbkaCJbbbZNhKxekadThkcbhXJbbbbhKkJbbbbhCdnaearc;abfaXcdtgifydbgqaD2cdtfgvIdwaearc;GbfaifydbgzaD2cdtfgiIdwgm:tgsasNavIdbaiIdbgY:tgAaANavIdlaiIdlgP:tgQaQNMM:rgxJbbbb9ETmbaxalaqaw2cdtfIdbMalazaw2cdtfIdb:taxaxM:vhCkasaCNamMhmaQaCNaPMhPaAaCNaYMhYdnakmbaDcdthvawcdthiindnalIdbg8AaecwfIdbam:tgCaCNaeIdbaY:tgsasNaeclfIdbaP:tgAaANMM:rgQMgEaK9ETmbJbbbbhxdnaQJbbbb9ETmbaEaK:taQaQM:vhxkaxaCNamMhmaxaANaPMhPaxasNaYMhYa8AaKaQMMJbbbZNhKkaeavfhealaifhladcufgdmbkkabaKUdxabamUdwabaPUdlabaYUdbarcjef8Kjjjjbkjeeiu8Jjjjjbcj8W9Rgr8Kjjjjbaici2hwdnaiTmbawceawce0EhDarhiinaiaeadRbbcdtfydbBdbadcefhdaiclfhiaDcufgDmbkkabarawaladaoz:hjjjbarcj8Wf8Kjjjjbk:3lequ8JjjjjbcjP9Rgl8Kjjjjbcbhvalcjxfcbaiz:njjjb8AdndnadTmbcjehoaehrincuhwarhDcuhqavhkdninawakaoalcjxfaDcefRbbfRbb9RcFeGci6aoalcjxfaDRbbfRbb9RcFeGci6faoalcjxfaDcdfRbbfRbb9RcFeGci6fgxaq9mgmEhwdnammbaxce0mdkaxaqaxaq9kEhqaDcifhDadakcefgk9hmbkkaeawci2fgDcdfRbbhqaDcefRbbhxaDRbbhkaeavci2fgDcifaDawav9Rci2z:qjjjb8Aakalcjxffaocefgo86bbaxalcjxffao86bbaDcdfaq86bbaDcefax86bbaDak86bbaqalcjxffao86bbarcifhravcefgvad9hmbkalcFeaicetz:njjjbhoadci2gDceaDce0EhqcbhxindnaoaeRbbgkcetfgw8UebgDcu9kmbawax87ebaocjlfaxcdtfabakcdtfydbBdbaxhDaxcefhxkaeaD86bbaecefheaqcufgqmbkaxcdthDxekcbhDkabalcjlfaDz:mjjjb8AalcjPf8Kjjjjbk9teiucbcbyd;C1jjbgeabcifc98GfgbBd;C1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;teeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk:3eedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdxaialBdwaialBdlaialBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabk9teiucbcbyd;C1jjbgeabcrfc94GfgbBd;C1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik9:eiuZbhedndncbyd;C1jjbgdaecztgi9nmbcuheadai9RcFFifcz4nbcuSmekadhekcbabae9Rcifc98Gcbyd;C1jjbfgdBd;C1jjbdnadZbcztge9nmbadae9RcFFifcz4nb8Akk:;Deludndndnadch9pmbabaeSmdaeabadfgi9Rcbadcet9R0mekabaead;8qbbxekaeab7ciGhldndndnabae9pmbdnalTmbadhvabhixikdnabciGmbadhvabhixdkadTmiabaeRbb86bbadcufhvdnabcefgiciGmbaecefhexdkavTmiabaeRbe86beadc9:fhvdnabcdfgiciGmbaecdfhexdkavTmiabaeRbd86bdadc99fhvdnabcifgiciGmbaecifhexdkavTmiabaeRbi86biabclfhiaeclfheadc98fhvxekdnalmbdnaiciGTmbadTmlabadcufgifglaeaifRbb86bbdnalciGmbaihdxekaiTmlabadc9:fgifglaeaifRbb86bbdnalciGmbaihdxekaiTmlabadc99fgifglaeaifRbb86bbdnalciGmbaihdxekaiTmlabadc98fgdfaeadfRbb86bbkadcl6mbdnadc98fgocd4cefciGgiTmbaec98fhlabc98fhvinavadfaladfydbBdbadc98fhdaicufgimbkkaocx6mbaec9Wfhvabc9WfhoinaoadfgicxfavadfglcxfydbBdbaicwfalcwfydbBdbaiclfalclfydbBdbaialydbBdbadc9Wfgdci0mbkkadTmdadhidnadciGglTmbaecufhvabcufhoadhiinaoaifavaifRbb86bbaicufhialcufglmbkkadcl6mdaec98fhlabc98fhvinavaifgecifalaifgdcifRbb86bbaecdfadcdfRbb86bbaecefadcefRbb86bbaeadRbb86bbaic98fgimbxikkavcl6mbdnavc98fglcd4cefcrGgdTmbavadcdt9RhvinaiaeydbBdbaeclfheaiclfhiadcufgdmbkkalc36mbinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaiaeydzBdzaiaeydCBdCaiaeydKBdKaiaeyd3Bd3aecafheaicafhiavc9Gfgvci0mbkkavTmbdndnavcrGgdmbavhlxekavc94GhlinaiaeRbb86bbaicefhiaecefheadcufgdmbkkavcw6mbinaiaeRbb86bbaiaeRbe86beaiaeRbd86bdaiaeRbi86biaiaeRbl86blaiaeRbv86bvaiaeRbo86boaiaeRbr86braicwfhiaecwfhealc94fglmbkkabkk9Tdbcjwk9ubbjZbbbbbbbbbbbbbbjZbbbbbbbbbbbbbbjZ86;nAZ86;nAZ86;nAZ86;nA:;86;nAZ86;nAZ86;nAZ86;nA:;86;nAZ86;nAZ86;nAZ86;nA:;bc;uwkxebbbdbbb9GNbb",e=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var s,r=WebAssembly.instantiate(n(t),{}).then(function(b){s=b.instance,s.exports.__wasm_call_ctors()});function n(b){for(var u=new Uint8Array(b.length),m=0;m<b.length;++m){var p=b.charCodeAt(m);u[m]=p>96?p-97:p>64?p-39:p+4}for(var y=0,m=0;m<b.length;++m)u[y++]=u[m]<60?e[u[m]]:(u[m]-60)*64+u[++m];return u.buffer.slice(0,y)}function a(b){if(!b)throw new Error("Assertion failed")}function i(b){return new Uint8Array(b.buffer,b.byteOffset,b.byteLength)}var o=48,c=16;function l(b,u){var m=b.meshlets[u*4+0],p=b.meshlets[u*4+1],y=b.meshlets[u*4+2],v=b.meshlets[u*4+3];return{vertices:b.vertices.subarray(m,m+y),triangles:b.triangles.subarray(p,p+v*3)}}function d(b,u,m,p,y,v,x){var M=s.exports.sbrk,S=s.exports.meshopt_buildMeshletsBound(b.length,y,v),T=M(S*c),A=M(S*y*4),_=M(S*v*3),I=M(b.byteLength),R=M(u.byteLength),N=new Uint8Array(s.exports.memory.buffer);N.set(i(b),I),N.set(i(u),R);var B=s.exports.meshopt_buildMeshlets(T,A,_,I,b.length,R,m,p,y,v,x);N=new Uint8Array(s.exports.memory.buffer);for(var O=N.subarray(T,T+B*c),P=new Uint32Array(O.buffer,O.byteOffset,O.byteLength/4).slice(),F=0;F<B;++F){var K=P[F*4+0],$=P[F*4+1],m=P[F*4+2],W=P[F*4+3];s.exports.meshopt_optimizeMeshlet(A+K*4,_+$,W,m)}var J=P[(B-1)*4+0],re=P[(B-1)*4+1],ee=P[(B-1)*4+2],ae=P[(B-1)*4+3],ue=J+ee,ce=re+(ae*3+3&-4),be={meshlets:P,vertices:new Uint32Array(N.buffer,A,ue).slice(),triangles:new Uint8Array(N.buffer,_,ce*3).slice(),meshletCount:B};return M(T-M(0)),be}function f(b){var u=new Float32Array(s.exports.memory.buffer,b,o/4);return{centerX:u[0],centerY:u[1],centerZ:u[2],radius:u[3],coneApexX:u[4],coneApexY:u[5],coneApexZ:u[6],coneAxisX:u[7],coneAxisY:u[8],coneAxisZ:u[9],coneCutoff:u[10]}}function h(b,u,m,p){var y=s.exports.sbrk,v=[],x=y(u.byteLength),M=y(b.vertices.byteLength),S=y(b.triangles.byteLength),T=y(o),A=new Uint8Array(s.exports.memory.buffer);A.set(i(u),x),A.set(i(b.vertices),M),A.set(i(b.triangles),S);for(var _=0;_<b.meshletCount;++_){var I=b.meshlets[_*4+0],R=b.meshlets[_*4+0+1],N=b.meshlets[_*4+0+3];s.exports.meshopt_computeMeshletBounds(T,M+I*4,S+R,N,x,m,p),v.push(f(T))}return y(x-y(0)),v}function g(b,u,m,p){var y=s.exports.sbrk,v=y(o),x=y(b.byteLength),M=y(u.byteLength),S=new Uint8Array(s.exports.memory.buffer);S.set(i(b),x),S.set(i(u),M),s.exports.meshopt_computeClusterBounds(v,x,b.length,M,m,p);var T=f(v);return y(v-y(0)),T}return{ready:r,supported:!0,buildMeshlets:function(b,u,m,p,y,v){a(b.length%3==0),a(u instanceof Float32Array),a(u.length%m==0),a(m>=3),a(p<=256||p>0),a(y<=512),a(y%4==0),v=v||0;var x=b.BYTES_PER_ELEMENT==4?b:new Uint32Array(b);return d(x,u,u.length/m,m*4,p,y,v)},computeClusterBounds:function(b,u,m){a(b.length%3==0),a(b.length/3<=512),a(u instanceof Float32Array),a(u.length%m==0),a(m>=3);var p=b.BYTES_PER_ELEMENT==4?b:new Uint32Array(b);return g(p,u,u.length/m,m*4)},computeMeshletBounds:function(b,u,m){return a(b.meshletCount!=0),a(u instanceof Float32Array),a(u.length%m==0),a(m>=3),h(b,u,u.length/m,m*4)},extractMeshlet:function(b,u){return a(u>=0&&u<b.meshletCount),l(b,u)}}})();var Fu=new ou().registerExtensions([Bo,No,Co]).registerDependencies({"meshopt.decoder":ta});async function Lu(t,e={}){await ta.ready;let s;if(e.fetchBytes)s=new Uint8Array(await e.fetchBytes(t));else{let c=await fetch(t,{cache:e.fetchCache||"no-store"});if(!c.ok)throw new Error(`Failed to load ${t}: ${c.status}`);s=new Uint8Array(await c.arrayBuffer())}let r=await Fu.readBinary(s),n=[],a=e.componentFeatures||new Map,i=new Map;function o(c,l=""){let d=a.has(c.getName());d&&i.set(c.getName(),(i.get(c.getName())||0)+1);let f=d?c.getName():l,h=c.getMesh();if(h){let g=c.getWorldMatrix();for(let b of h.listPrimitives()){let u=b.getAttribute("POSITION"),m=b.getAttribute("NORMAL"),p=b.getAttribute("_FEATURE_ID_0"),y=b.getAttribute("_FEATURE_ID_1"),v=b.getIndices()?.getArray();if(!u||!v)continue;let x=u.getCount(),M=new Float32Array(x*3),S=new Float32Array(x*3),T=new Uint32Array(x),A=new Uint32Array(x),_=[1/0,1/0,1/0,-1/0,-1/0,-1/0],I=[],R=a.get(f)?.featureId||e.defaultFeatureId||0;for(let B=0;B<x;B+=1)u.getElement(B,I),xw(M,B*3,I,g),_[0]=Math.min(_[0],M[B*3]),_[1]=Math.min(_[1],M[B*3+1]),_[2]=Math.min(_[2],M[B*3+2]),_[3]=Math.max(_[3],M[B*3]),_[4]=Math.max(_[4],M[B*3+1]),_[5]=Math.max(_[5],M[B*3+2]),m?(m.getElement(B,I),ww(S,B*3,I,g)):S.set([0,0,1],B*3),T[B]=Number(p?.getScalar(B)||0),A[B]=Number(y?y.getScalar(B)||0:R);let N=b.getMaterial();n.push({position:M,normal:S,netId:T,objectFeatureId:A,indices:v,designator:f,nodeName:c.getName(),meshName:h.getName(),bounds:_,material:N?{name:N.getName(),baseColor:N.getBaseColorFactor(),metallic:N.getMetallicFactor(),roughness:N.getRoughnessFactor(),emissive:N.getEmissiveFactor()}:{baseColor:e.baseColor||[.55,.58,.64,1],metallic:.05,roughness:.72,emissive:[0,0,0]}})}}for(let g of c.listChildren())o(g,f)}for(let c of r.getRoot().listScenes())for(let l of c.listChildren())o(l);return{byteLength:s.byteLength,primitives:n,componentNodeCounts:i}}function xw(t,e,s,r){let n=r[0]*s[0]+r[4]*s[1]+r[8]*s[2]+r[12],a=r[1]*s[0]+r[5]*s[1]+r[9]*s[2]+r[13],i=r[2]*s[0]+r[6]*s[1]+r[10]*s[2]+r[14];t[e]=n,t[e+1]=-i,t[e+2]=a}function ww(t,e,s,r){let n=r[0]*s[0]+r[4]*s[1]+r[8]*s[2],a=r[1]*s[0]+r[5]*s[1]+r[9]*s[2],i=r[2]*s[0]+r[6]*s[1]+r[10]*s[2],o=Math.hypot(n,a,i)||1;t[e]=n/o,t[e+1]=-i/o,t[e+2]=a/o}function Mw(t){let e=1/0,s=1/0,r=1/0,n=-1/0,a=-1/0,i=-1/0;for(let o=0;o<t.length;o+=3){let c=t[o],l=t[o+1],d=t[o+2];c<e&&(e=c),l<s&&(s=l),d<r&&(r=d),c>n&&(n=c),l>a&&(a=l),d>i&&(i=d)}return[e,s,r,n,a,i]}function kw(t,e){let[s,r,n,a,i,o]=t,c=1/0,l=1/0,d=1/0,f=-1/0,h=-1/0,g=-1/0,b=e[0],u=e[1],m=e[2],p=e[3],y=e[4],v=e[5],x=e[6],M=e[7],S=e[8],T=e[9],A=e[10],_=e[11];for(let I=0;I<8;I+=1){let R=I&1?a:s,N=I&2?i:r,B=I&4?o:n,O=b*R+u*N+m*B+p,P=y*R+v*N+x*B+M,F=S*R+T*N+A*B+_;O<c&&(c=O),O>f&&(f=O),P<l&&(l=P),P>h&&(h=P),F<d&&(d=F),F>g&&(g=F)}return[c,l,d,f,h,g]}function Ou(t,e,s,r){if(!t){for(let i=0;i<e;i+=1){let o=i*3;s[o]=0,s[o+1]=r,s[o+2]=0}return}let n=t.getArray();if(n instanceof Float32Array&&n.length===e*3&&!t.getNormalized()){s.set(n);return}let a=[0,0,0,0];for(let i=0;i<e;i+=1){t.getElement(i,a);let o=i*3;s[o]=a[0],s[o+1]=a[1],s[o+2]=a[2]}}function Pu(t,e,s){if(!t)return;let r=t.getArray();if(r&&r.length===e&&!t.getNormalized()){for(let n=0;n<e;n+=1)s[n]=r[n]||0;return}for(let n=0;n<e;n+=1)s[n]=Number(t.getScalar(n)||0)}async function ju(t,e={}){await ta.ready;let s=t instanceof Uint8Array?t:new Uint8Array(t),r=await Fu.readBinary(s),n=e.componentFeatures||new Map,a=new Map,i=new Map,o=new Map,c=new WeakMap,l=0;function d(h){if(o.has(h))return o.get(h);let g=h.getAttribute("POSITION"),b=h.getIndices()?.getArray();if(!g||!b)return o.set(h,null),null;let u=h.getAttribute("NORMAL"),m=h.getAttribute("_FEATURE_ID_0"),p=h.getAttribute("_FEATURE_ID_1"),y=g.getCount(),v=new Float32Array(y*3),x=new Float32Array(y*3),M=new Uint32Array(y),S=new Uint32Array(y);Ou(g,y,v,0),Ou(u,y,x,1),Pu(m,y,M),Pu(p,y,S);let T=Tw(h.getMaterial(),e),A=[Nr(v),Nr(x),Nr(M),Nr(S),Nr(b),y,b.length,JSON.stringify(T)].join(":"),_=i.get(A),I=_;if(!_||!Aw(_.primitive,v,x,M,S,b)){let R=b instanceof Uint32Array?new Uint32Array(b):Uint32Array.from(b);I={primitive:{position:v,normal:x,netId:M,objectFeatureId:S,indices:R,material:T,bounds:null},placements:[]},c.set(I,Mw(v)),i.set(_?`${A}:${i.size}`:A,I)}return o.set(h,I),I}function f(h,g=""){let b=n.has(h.getName());b&&a.set(h.getName(),(a.get(h.getName())||0)+1);let u=b?h.getName():g,m=h.getMesh();if(m){let p=Sw(h.getWorldMatrix());p[11]+=Number(e.zOffset||0);let y=Number(n.get(u)?.featureId||e.defaultFeatureId||0),v=l++;for(let x of m.listPrimitives()){let M=d(x);if(!M)continue;let S=c.get(M),T=S?kw(S,p):Ew(M.primitive.position,p);M.placements.push({rows:p,featureId:y,designator:u,bounds:T,node:v});let A=M.primitive.bounds;M.primitive.bounds=A?[Math.min(A[0],T[0]),Math.min(A[1],T[1]),Math.min(A[2],T[2]),Math.max(A[3],T[3]),Math.max(A[4],T[4]),Math.max(A[5],T[5])]:[...T]}}for(let p of h.listChildren())f(p,u)}for(let h of r.getRoot().listScenes())for(let g of h.listChildren())f(g);return{byteLength:s.byteLength,models:[...i.values()],componentNodeCounts:a}}function Sw(t){return[t[0],t[4],t[8],t[12],-t[2],-t[6],-t[10],-t[14],t[1],t[5],t[9],t[13]]}function Ew(t,e){let s=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let r=0;r<t.length;r+=3){let n=t[r],a=t[r+1],i=t[r+2];for(let o=0;o<3;o+=1){let c=o*4,l=e[c]*n+e[c+1]*a+e[c+2]*i+e[c+3];l<s[o]&&(s[o]=l),l>s[o+3]&&(s[o+3]=l)}}return s}function Tw(t,e){return t?{name:t.getName(),baseColor:t.getBaseColorFactor(),metallic:t.getMetallicFactor(),roughness:t.getRoughnessFactor(),emissive:t.getEmissiveFactor()}:{baseColor:e.baseColor||[.55,.58,.64,1],metallic:.05,roughness:.72,emissive:[0,0,0]}}function Nr(t){let e=t.BYTES_PER_ELEMENT===4?new Uint32Array(t.buffer,t.byteOffset,t.length):t,s=2166136261;for(let r=0;r<e.length;r+=1)s^=e[r],s=Math.imul(s,16777619)>>>0;return s.toString(36)}function Aw(t,e,s,r,n,a){let i=(o,c)=>o.length===c.length&&o.every((l,d)=>l===c[d]);return i(t.position,e)&&i(t.normal,s)&&i(t.netId,r)&&i(t.objectFeatureId,n)&&i(t.indices,a)}var Oo=[.22,.24,.28,1],Iw=[.35,-.5,.8];function Po(t){if(!t||t.length<6)return!0;let e=Math.max(0,t[3]-t[0]),s=Math.max(0,t[4]-t[1]);return Math.max(0,t[5]-t[2])>=.0035||e*s>=64e-6}function _w(t){if(!t?.length)return[...Oo];let e=null,s=-1;for(let r of t){let n=r.material?.baseColor;if(!n||n.length<3)continue;let a=Number(r.material?.metallic??0),i=Math.max(1,Number(r.weight||1))*(a<.6?2:1);i>s&&(s=i,e=[n[0],n[1],n[2],n[3]??1])}return e||[...Oo]}function Fo(t){return t.node!=null?`n:${t.node}`:t.designator?`d:${t.designator}`:`f:${t.featureId||0}:${(t.bounds||[]).join(",")}`}function Lo(t,e=4){let s=new Map;for(let r of t||[]){let n=Math.max(1,(r.primitive?.indices?.length||3)/3),a=(r.placements?.length||0)<e;for(let i of r.placements||[]){if(!i.bounds)continue;let o=Fo(i),c=s.get(o);if(!c)c={bounds:[...i.bounds],featureId:i.featureId||0,baked:a,hero:a,samples:[]},s.set(o,c);else{for(let l=0;l<3;l+=1)c.bounds[l]=Math.min(c.bounds[l],i.bounds[l]),c.bounds[l+3]=Math.max(c.bounds[l+3],i.bounds[l+3]);a&&(c.baked=!0),!c.featureId&&i.featureId&&(c.featureId=i.featureId)}c.samples.push({material:r.primitive?.material,weight:n})}}for(let r of s.values())r.hero=r.baked||Po(r.bounds);return s}function Du(t,e=4){let s=Lo(t,e),r=[];for(let n of s.values()){let[a,i,o,c,l,d]=n.bounds;(c>a||l>i||d>o)&&r.push({bounds:n.bounds,color:_w(n.samples),featureId:n.featureId,hero:n.hero})}return r}var Rw=[{n:[0,0,1],c:[[0,0,1],[1,0,1],[1,1,1],[0,1,1]]},{n:[0,0,-1],c:[[0,1,0],[1,1,0],[1,0,0],[0,0,0]]},{n:[1,0,0],c:[[1,0,0],[1,1,0],[1,1,1],[1,0,1]]},{n:[-1,0,0],c:[[0,1,0],[0,0,0],[0,0,1],[0,1,1]]},{n:[0,1,0],c:[[1,1,0],[0,1,0],[0,1,1],[1,1,1]]},{n:[0,-1,0],c:[[0,0,0],[1,0,0],[1,0,1],[0,0,1]]}],Uu=11,zu=Uu*4;function Bw(t){let e=[],s=[];for(let h of t||[])h.hero?s.push(h):e.push(h);let r=[...e,...s],n=r.length,a=new ArrayBuffer(n*24*zu),i=new Float32Array(a),o=new Uint32Array(a),c=n*24>65535,l=c?new Uint32Array(n*36):new Uint16Array(n*36),d=0,f=0;for(let h of r){let[g,b,u,m,p,y]=h.bounds,v=[g,m],x=[b,p],M=[u,y],[S,T,A,_=1]=h.color||Oo,I=h.featureId||0;for(let R of Rw){let N=d;for(let[B,O,P]of R.c){let F=d*Uu;i[F]=v[B],i[F+1]=x[O],i[F+2]=M[P],i[F+3]=R.n[0],i[F+4]=R.n[1],i[F+5]=R.n[2],i[F+6]=S,i[F+7]=T,i[F+8]=A,i[F+9]=_,o[F+10]=I,d+=1}l[f++]=N,l[f++]=N+1,l[f++]=N+2,l[f++]=N,l[f++]=N+2,l[f++]=N+3}}return{vertices:a,indices:l,indexFormat:c?"uint32":"uint16",passiveCount:e.length,heroCount:s.length,passiveIndexCount:e.length*36,totalIndexCount:n*36}}var Nw=`
struct Uniforms {
  mvp: mat4x4f,
  light: vec4f,
  params: vec4f, // x: opacity, y: time, z: selectedFeature (as bitcast u32), w: unused
};
@group(0) @binding(0) var<uniform> u: Uniforms;
@group(0) @binding(1) var<storage, read> featureMask: array<u32>;

struct In {
  @location(0) pos: vec3f,
  @location(1) normal: vec3f,
  @location(2) color: vec4f,
  @location(3) featureId: u32,
};
struct Out {
  @builtin(position) pos: vec4f,
  @location(0) normal: vec3f,
  @location(1) color: vec4f,
  @location(2) @interpolate(flat) featureId: u32,
};

fn featureHidden(id: u32) -> bool {
  if (id == 0u) { return false; }
  let word = id >> 5u;
  if (word >= arrayLength(&featureMask)) { return false; }
  return (featureMask[word] & (1u << (id & 31u))) != 0u;
}

fn aces(color: vec3f) -> vec3f {
  let a = 2.51;
  let b = 0.03;
  let c = 2.43;
  let d = 0.59;
  let e = 0.14;
  return clamp((color * (a * color + b)) / (color * (c * color + d) + e), vec3f(0.0), vec3f(1.0));
}

@vertex fn vs(in: In) -> Out {
  var out: Out;
  out.pos = u.mvp * vec4f(in.pos, 1.0);
  out.normal = in.normal;
  out.color = in.color;
  out.featureId = in.featureId;
  return out;
}

@fragment fn fs(in: Out) -> @location(0) vec4f {
  if (featureHidden(in.featureId)) { discard; }
  var base = in.color.rgb;
  let selectedId = bitcast<u32>(u.params.z);
  if (selectedId != 0u && in.featureId == selectedId) {
    let pulse = 0.84 + 0.16 * sin(u.params.y * 3.6);
    base = mix(base, vec3f(0.15, 0.72, 1.0) * pulse, 0.72);
  }
  let normal = normalize(in.normal);
  let side = vec3f(1.0, 1.0, select(1.0, -1.0, normal.z < 0.0));
  let light = normalize(u.light.xyz * side);
  let diffuse = max(dot(normal, light), 0.0);
  let hemi = mix(0.28, 0.62, abs(normal.z) * 0.5 + 0.5);
  let specular = pow(max(dot(normal, normalize(light + vec3f(0.3, -0.4, 0.85) * side)), 0.0), 24.0);
  let lit = base * (hemi + diffuse * 0.72) + vec3f(0.04) * specular * 0.4;
  return vec4f(aces(lit), in.color.a * u.params.x);
}
`,sa=class{constructor(e){this.renderer=e,this.device=e.device,this.vertexBuffer=null,this.indexBuffer=null,this.indexFormat="uint16",this.passiveCount=0,this.heroCount=0,this.passiveIndexCount=0,this.totalIndexCount=0,this.vertexBytes=0,this.indexBytes=0,this.uniformBuffer=this.device.createBuffer({label:"component-proxy-uniforms",size:96,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.uniformScratch=new ArrayBuffer(96),this.uniformF32=new Float32Array(this.uniformScratch),this.uniformU32=new Uint32Array(this.uniformScratch),this.boundFeatureMask=null,this.bindGroup=null,this.shared=this.ensureShared(e.shareFrom||e)}ensureShared(e){if(e._componentProxyShared)return e._componentProxyShared;let s=this.device,r=s.createShaderModule({label:"component-proxy",code:Nw}),n=s.createBindGroupLayout({label:"component-proxy-bgl",entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}}]}),a=s.createPipelineLayout({bindGroupLayouts:[n]}),i=new Map,o=(c,l)=>{let d=`${c}:${l?1:0}`,f=i.get(d);return f||(f=s.createRenderPipeline({label:`component-proxy-${c}x-${l?"blend":"opaque"}`,layout:a,vertex:{module:r,entryPoint:"vs",buffers:[{arrayStride:zu,attributes:[{shaderLocation:0,offset:0,format:"float32x3"},{shaderLocation:1,offset:12,format:"float32x3"},{shaderLocation:2,offset:24,format:"float32x4"},{shaderLocation:3,offset:40,format:"uint32"}]}]},fragment:{module:r,entryPoint:"fs",targets:[{format:e.format,blend:l?{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"}}:void 0}]},primitive:{topology:"triangle-list",frontFace:"ccw",cullMode:"back"},depthStencil:{format:e.depthFormat,depthWriteEnabled:!l,depthCompare:"greater"},multisample:{count:c}}),i.set(d,f),f)};return e._componentProxyShared={bgl:n,pipelineFor:o},e._componentProxyShared}setBoxes(e){if(this.vertexBuffer?.destroy(),this.indexBuffer?.destroy(),this.vertexBuffer=null,this.indexBuffer=null,this.passiveCount=0,this.heroCount=0,this.passiveIndexCount=0,this.totalIndexCount=0,this.vertexBytes=0,this.indexBytes=0,!e?.length)return;let s=Bw(e);if(!s.totalIndexCount)return;let r=n=>Math.max(4,Math.ceil(n/4)*4);this.vertexBytes=r(s.vertices.byteLength),this.indexBytes=r(s.indices.byteLength),this.vertexBuffer=this.device.createBuffer({label:"component-proxy-vertices",size:this.vertexBytes,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.indexBuffer=this.device.createBuffer({label:"component-proxy-indices",size:this.indexBytes,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST}),this.device.queue.writeBuffer(this.vertexBuffer,0,s.vertices),this.device.queue.writeBuffer(this.indexBuffer,0,s.indices),this.indexFormat=s.indexFormat,this.passiveCount=s.passiveCount,this.heroCount=s.heroCount,this.passiveIndexCount=s.passiveIndexCount,this.totalIndexCount=s.totalIndexCount}ensureBindGroup(){let e=this.renderer.featureMaskBuffer;return this.bindGroup&&this.boundFeatureMask===e?this.bindGroup:(this.boundFeatureMask=e,this.bindGroup=this.device.createBindGroup({label:"component-proxy-bg",layout:this.shared.bgl,entries:[{binding:0,resource:{buffer:this.uniformBuffer}},{binding:1,resource:{buffer:e}}]}),this.bindGroup)}draw(e,s,r="passive",{opacity:n=1,time:a=0,selectedFeatureId:i=0,lightDirection:o=Iw}={}){let c=r==="all"?this.totalIndexCount:this.passiveIndexCount;if(!c||!this.vertexBuffer||!this.indexBuffer||n<=.001)return{triangles:0,draws:0};this.uniformF32.set(s,0),this.uniformF32[16]=o[0],this.uniformF32[17]=o[1],this.uniformF32[18]=o[2],this.uniformF32[19]=0,this.uniformF32[20]=n,this.uniformF32[21]=a,this.uniformU32[22]=i||0,this.uniformF32[23]=0,this.device.queue.writeBuffer(this.uniformBuffer,0,this.uniformScratch);let l=this.renderer.activeSampleCount||this.renderer.sampleCount,d=n<.999;return e.setPipeline(this.shared.pipelineFor(l,d)),e.setBindGroup(0,this.ensureBindGroup()),e.setVertexBuffer(0,this.vertexBuffer),e.setIndexBuffer(this.indexBuffer,this.indexFormat),e.drawIndexed(c,1,0),{triangles:c/3,draws:1}}gpuMemoryBytes(){return this.vertexBytes+this.indexBytes}dispose(){this.vertexBuffer?.destroy(),this.indexBuffer?.destroy(),this.uniformBuffer?.destroy(),this.vertexBuffer=null,this.indexBuffer=null,this.bindGroup=null,this.vertexBytes=0,this.indexBytes=0,this.passiveIndexCount=0,this.totalIndexCount=0}};var Cw=4;function Gu(t,e=Cw){let s=Lo(t,e),r=new Map,n=[];for(let i of t){if(i.placements.length<e){for(let c of i.placements)n.push(Ow(i.primitive,c));continue}let o=`${i.placements.map(c=>c.node).join(",")}|${JSON.stringify(i.primitive.material)}`;r.has(o)||r.set(o,[]),r.get(o).push(i)}return{instanced:[...r.values()].map(i=>{let o=Pw(i.map(d=>d.primitive)),c=i[0].placements,l=c.some(d=>s.get(Fo(d))?.hero)||!s.size&&Po(o.bounds);return{primitive:o,placements:c,tier:l?"hero":"passive"}}),baked:xr(n)}}function Ow(t,e){let{rows:s,featureId:r,bounds:n}=e,a=t.position,i=t.normal,o=t.objectFeatureId,c=a.length/3,l=new Float32Array(c*3),d=new Float32Array(c*3),f=new Uint32Array(c),h=s[0],g=s[1],b=s[2],u=s[3],m=s[4],p=s[5],y=s[6],v=s[7],x=s[8],M=s[9],S=s[10],T=s[11],A=r||0;for(let _=0;_<c;_+=1){let I=_*3,R=a[I],N=a[I+1],B=a[I+2],O=i[I],P=i[I+1],F=i[I+2];l[I]=h*R+g*N+b*B+u,l[I+1]=m*R+p*N+y*B+v,l[I+2]=x*R+M*N+S*B+T;let K=h*O+g*P+b*F,$=m*O+p*P+y*F,W=x*O+M*P+S*F,J=1/(Math.hypot(K,$,W)||1);d[I]=K*J,d[I+1]=$*J,d[I+2]=W*J,f[_]=o[_]||A}return{position:l,normal:d,netId:t.netId,objectFeatureId:f,indices:t.indices,material:t.material,bounds:[...n]}}function Pw(t){if(t.length===1)return t[0];let e=t.reduce((f,h)=>f+h.position.length/3,0),s=t.reduce((f,h)=>f+h.indices.length,0),r=new Float32Array(e*3),n=new Float32Array(e*3),a=new Uint32Array(e),i=new Uint32Array(e),o=new Uint32Array(s),c=[1/0,1/0,1/0,-1/0,-1/0,-1/0],l=0,d=0;for(let f of t){r.set(f.position,l*3),n.set(f.normal,l*3),a.set(f.netId,l),i.set(f.objectFeatureId,l);for(let h=0;h<f.indices.length;h+=1)o[d+h]=f.indices[h]+l;for(let h=0;h<3;h+=1)c[h]=Math.min(c[h],f.bounds[h]),c[h+3]=Math.max(c[h+3],f.bounds[h+3]);l+=f.position.length/3,d+=f.indices.length}return{position:r,normal:n,netId:a,objectFeatureId:i,indices:o,material:t[0].material,bounds:c}}var Fw="prism-semantic-viewer-gltf.js";function Lw(){if(typeof Worker>"u")return null;try{let t=new URL(import.meta.url),e=t.searchParams.get("v");return new URL(`${Fw}${e?`?v=${e}`:""}`,t)}catch{return null}}var jw=6e4,us=null,ra=!1,Dw=1,jt=new Map;function Vu(t){for(let e of jt.values())clearTimeout(e.timer),e.reject(t);jt.clear()}function jo(){if(us){try{us.terminate()}catch{}us=null}jt.size&&Vu(new Error("GLTF decode worker terminated"))}function Uw(){if(ra)return null;if(us)return us;let t=Lw();if(!t)return null;try{let e=new Worker(t,{type:"module",name:"prism-gltf-decode"});e.onmessage=({data:r})=>{let n=jt.get(r.id);n&&(jt.delete(r.id),clearTimeout(n.timer),r.error?n.reject(new Error(r.error)):n.resolve(r))};let s=r=>{ra=!0;try{e.terminate()}catch{}us===e&&(us=null),Vu(r)};return e.onerror=()=>s(new Error("GLTF decode worker failed")),e.onmessageerror=()=>s(new Error("GLTF decode worker message error")),us=e,e}catch{return ra=!0,null}}async function Ku(t,e){let s=await ju(t,e),r=Gu(s.models),n=Du(s.models),a=[];for(let i of s.models)for(let o of i.placements)o.designator&&o.bounds&&a.push([o.designator,o.bounds]);return{byteLength:s.byteLength,draws:r,componentBoxes:n,featureBounds:a,componentNodeCounts:[...s.componentNodeCounts.entries()]}}async function Hu(t,e={}){let s=t instanceof Uint8Array?t:new Uint8Array(t),r=Uw();if(!r)return Ku(s,e);let n=s.slice().buffer,a=[];for(let[o,c]of e.componentFeatures||[])a.push([o,{featureId:c.featureId}]);let i=Dw++;try{return await new Promise((o,c)=>{let l=setTimeout(()=>{jt.has(i)&&(jt.delete(i),jo(),c(new Error("GLTF decode worker timed out")))},e.timeoutMs??jw);jt.set(i,{resolve:o,reject:c,timer:l});try{r.postMessage({id:i,bytes:n,componentFeatureEntries:a,zOffset:e.zOffset||0,defaultFeatureId:e.defaultFeatureId||0},[n])}catch(d){jt.delete(i),clearTimeout(l),c(d)}})}catch(o){if(ra)return Ku(s,e);throw o}}var fs=Object.freeze({mm:.5,deg:15}),na=Object.freeze([[1,0,0],[0,1,0],[0,0,1]]);function Do(t=fs){let e=Number(t?.mm)>0?Number(t.mm):fs.mm,s=Number(t?.deg)>0?Number(t.deg):fs.deg;return{mm:e,deg:s,fineMm:e/10,fineDeg:1}}function aa(t,e=fs){let s=Do(e);return{mm:Number(t?.mm)>0?Number(t.mm):s.mm,deg:Number(t?.deg)>0?Number(t.deg):s.deg}}function qu(t){return Math.round(t*1e9)/1e9+0}function hs(t){let e=Math.hypot(...t.rotation)||1,s=t.rotation.map(n=>n/e),r=[s[3],s[0],s[1],s[2]].find(n=>Math.abs(n)>1e-12)??1;return{translationMm:t.translationMm.map(qu),rotation:s.map(n=>qu(r<0?-n:n))}}function zw(t){let[e,s,r,n]=t.rotation,[a,i,o]=t.translationMm;return[1-2*(s*s+r*r),2*(e*s+r*n),2*(e*r-s*n),0,2*(e*s-r*n),1-2*(e*e+r*r),2*(s*r+e*n),0,2*(e*r+s*n),2*(s*r-e*n),1-2*(e*e+s*s),0,a,i,o,1]}function Uo(t){let e=[t[0],t[4],t[8],0,t[1],t[5],t[9],0,t[2],t[6],t[10],0,0,0,0,1];for(let s=0;s<3;s+=1)e[12+s]=-(e[s]*t[12]+e[4+s]*t[13]+e[8+s]*t[14]);return e}function Cr(t,e){return e>0?Math.round(t/e)*e:t}function ia(t,e){let s=e[0]**2+e[1]**2;return s<1e-9?0:(t[0]*e[0]+t[1]*e[1])/s}function Wu(t,e,s){let r=Math.atan2(e[1]-t[1],e[0]-t[0]),a=Math.atan2(s[1]-t[1],s[0]-t[0])-r;for(;a>Math.PI;)a-=2*Math.PI;for(;a<-Math.PI;)a+=2*Math.PI;return a}function Xu(t,e,s){return te(t,e)>=0?-s:s}function $u(t){return na.map(e=>lo(t.rotation,e))}function Yu(t,e,s){return{translationMm:t.translationMm.map((r,n)=>r+e[n]*s),rotation:[...t.rotation]}}function Ju(t,e,s,r){let n=ud(e,s),a=t.translationMm.map((o,c)=>o-r[c]);return{translationMm:lo(n,a).map((o,c)=>o+r[c]),rotation:On(n,t.rotation)}}function Qu(t,e){if(e==null)return null;let s=t?.occurrences||[];if(!s.some(n=>n.depth!=null))return s.find(n=>n.path===String(e))??null;let r=`/${String(e).split("/")[1]||""}`;return s.find(n=>n.path===r&&n.depth===1)??null}function Zu(t,e,s){let r=t.occurrences.find(c=>c.path===e);if(!r||r.depth!=null&&r.depth!==1)return t;let n=zw(s),a=ct(n,Uo(r.worldMatrix)),i=[e,...t.occurrences.filter(c=>c.moveWith===e).map(c=>c.path)],o=c=>i.some(l=>c.path===l||c.path.startsWith(`${l}/`));return{...t,occurrences:t.occurrences.map(c=>c.path===e?{...c,pose:{...hs(s),source:"manual"},worldMatrix:n}:o(c)?{...c,worldMatrix:ct(a,c.worldMatrix)}:c)}}function ef(t){let e=Math.abs(t[0])<.9?[1,0,0]:[0,1,0];return rt(Ve(t,e))}var Gw=Object.freeze([0,1,1,0]),Or=`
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
`,dt=Object.freeze([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);function Kw(t){let e=t?.matrix??t;if(!e||typeof e.length!="number"||e.length!==16)throw new TypeError("An occurrence matrix must have 16 numbers (column-major)");let s=Array.from(e,Number);if(!s.every(Number.isFinite))throw new TypeError("An occurrence matrix must be finite");if(s[3]!==0||s[7]!==0||s[11]!==0||s[15]!==1)throw new TypeError("An occurrence matrix must be affine (last row 0 0 0 1)");return s}function Vw(t){let[e,s,r,,n,a,i,,o,c,l]=t,d=a*l-c*i,f=c*r-s*l,h=s*i-a*r,g=o*i-n*l,b=e*l-o*r,u=n*r-e*i,m=n*c-o*a,p=o*s-e*c,y=e*a-n*s,v=e*d+n*f+o*h;if(v===0)throw new TypeError("An occurrence matrix must be invertible");let x=v<0?-1:1;return[x*d,x*g,x*m,0,x*f,x*b,x*p,0,x*h,x*u,x*y,0,0,0,0,1]}function Hw(t){let e=new Uint32Array(4);for(let s of t||[]){let r=Number(s);!Number.isInteger(r)||r<0||r>=128||(e[r>>>5]|=1<<(r&31)>>>0)}return e}function oa(t,e=[],s=[]){let r=new Float32Array(Math.max(1,t.length)*40),n=new Uint32Array(r.buffer);return t.forEach((a,i)=>{let o=i*40;r.set(a,o),r.set(Vw(a),o+16),e[i]&&n.set(Hw(e[i]),o+32),r.set(s[i]||Gw,o+36)}),r}function zo(t,e){let[s,r,n]=e;return[t[0]*s+t[4]*r+t[8]*n+t[12],t[1]*s+t[5]*r+t[9]*n+t[13],t[2]*s+t[6]*r+t[10]*n+t[14]]}function ut(t,e){if(!e)return null;let s=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let r=0;r<8;r+=1){let n=zo(t,[e[r&1?3:0],e[r&2?4:1],e[r&4?5:2]]);for(let a=0;a<3;a+=1)s[a]=Math.min(s[a],n[a]),s[a+3]=Math.max(s[a+3],n[a])}return s}function Go(t){return t.every((e,s)=>e===dt[s])}var qw=0,Ww=4294901759;function tf(t,e){let s=t>>>0,r=e>>>0;return s===qw?{kind:"none",occurrenceIndex:-1,featureId:0}:{kind:r?"feature":"board",occurrenceIndex:s-1,featureId:r}}function sf(t){let e=Array.from(t);if(e.length>Ww)throw new RangeError("Too many occurrences for the pick target");let s=e.map(Kw),r=o=>o&&!Array.isArray(o)&&!ArrayBuffer.isView(o),n=e.map((o,c)=>r(o)&&o.key!=null?String(o.key):String(c));if(new Set(n).size!==n.length)throw new TypeError("Occurrence keys must be unique");let a=e.map(o=>r(o)&&o.hiddenLayers?[...o.hiddenLayers].map(Number):[]),i=e.map(o=>r(o)&&o.explode?[...o.explode].map(Number):null);return{matrices:s,keys:n,hiddenLayers:a,explode:i}}function Vs(t,e,s){let[r,n,a]=e,i=t[0]*r+t[4]*n+t[8]*a+t[12],o=t[1]*r+t[5]*n+t[9]*a+t[13],c=t[2]*r+t[6]*n+t[10]*a+t[14],l=t[3]*r+t[7]*n+t[11]*a+t[15];return!(l>0)||c<0||c>l?null:{x:s.x+(i/l*.5+.5)*s.width,y:s.y+(.5-o/l*.5)*s.height}}var ps=0,rf=1,Ko=2,Vo=3,ca=4,v_=Object.freeze(["full","board","body","box"]),Dt=Object.freeze({fullPx:42,boardPx:18,boxPx:7,keep:.65});function nf(t,e,s=Dt){let{fullPx:r,boardPx:n,boxPx:a,keep:i}=s,o=[r,n,a],c=o.findIndex(l=>e>=l);c<0&&(c=Vo);for(let l=ps;l<c;l+=1)if(t<=l&&e>=o[l]*i)return l;return c}function la(t={}){let e=(i,o)=>Number.isFinite(Number(t[i]))?Math.max(0,Number(t[i])):o,s=e("boxPx",Dt.boxPx),r=Math.max(s,e("boardPx",Dt.boardPx)),n=Math.max(r,e("fullPx",Dt.fullPx)),a=Math.min(1,Math.max(.05,e("keep",Dt.keep)));return{fullPx:n,boardPx:r,boxPx:s,keep:a}}function da(t){let e=c=>[t[c],t[4+c],t[8+c],t[12+c]],[s,r,n,a]=[e(0),e(1),e(2),e(3)],i=(c,l)=>c.map((d,f)=>d+l[f]),o=(c,l)=>c.map((d,f)=>d-l[f]);return[i(a,s),o(a,s),i(a,r),o(a,r),n,o(a,n)]}var Xw=1024,$w=128,At=1e-4,af=2e-5;function Yw(t,e=Xw,s=$w){let r=Math.max(1e-6,t[3]-t[0]+At*2),n=Math.max(1e-6,t[4]-t[1]+At*2),a,i;r>=n?(a=e,i=Math.round(e*(n/r))):(i=e,a=Math.round(e*(r/n))),a=Math.max(s,Math.min(e,a+(a&1))),i=Math.max(s,Math.min(e,i+(i&1)));let o=Math.floor(Math.log2(Math.max(a,i)))+1;return{width:a,height:i,mipLevelCount:o}}function Jw(t,e){let s=t[0]-At,r=t[1]-At,n=t[3]+At,a=t[4]+At,i=t[2],o=t[5],c=(s+n)*.5,l=(r+a)*.5,d=(i+o)*.5,f=Math.max(1e-6,n-s),h=Math.max(1e-6,a-r),g=Math.max(1e-4,o-i),b=Math.max(.002,g*2),u=e==="bottom"?i-b:o+b,m=Us([c,l,u],[c,l,d],[0,1,0]),p=zs(f,h,0,g+b*2);return yt(p,m)}var of=[.35,-.5,.8];function cf(t){let e=t?.occurrenceMatrices?.length===1?t.occurrenceMatrices[0]:null;if(!e)return[...of,0];let[s,r,n]=of,a=[0,1,2].map(o=>e[o*4]*s+e[o*4+1]*r+e[o*4+2]*n),i=Math.hypot(...a)||1;return[a[0]/i,a[1]/i,a[2]/i,0]}function lf(t){let[e,s,r]=cf(t);return`${e.toFixed(3)},${s.toFixed(3)},${r.toFixed(3)}`}function df({copperRealism:t,visibleLayers:e,hiddenBoardLayers:s,showPaste:r=!0,lightKey:n="",sliceCount:a=0}){let i=e?[...e].sort((c,l)=>c-l).join(","):"*",o=s?.size?[...s].sort().join(","):"";return`${+!!t}|${+!!r}|${i}|${o}|${n}|${a}`}function Qw(t){let e=t[0]-At,s=t[1]-At,r=t[3]+At,n=t[4]+At,a=t[5]+af,i=t[2]-af;return new Float32Array([e,s,a,0,1,0,r,s,a,1,1,0,r,n,a,1,0,0,e,s,a,0,1,0,r,n,a,1,0,0,e,n,a,0,0,0,r,s,i,0,1,1,e,s,i,1,1,1,e,n,i,1,0,1,r,s,i,0,1,1,e,n,i,1,0,1,r,n,i,0,0,1])}var Zw=`
@group(0) @binding(0) var srcTex: texture_2d<f32>;
@group(0) @binding(1) var srcSamp: sampler;

struct Out { @builtin(position) pos: vec4f, @location(0) uv: vec2f };

@vertex fn vs(@builtin(vertex_index) i: u32) -> Out {
  let x = select(-1.0, 3.0, i == 1u);
  let y = select(-1.0, 3.0, i == 2u);
  var out: Out;
  out.pos = vec4f(x, y, 0.0, 1.0);
  out.uv = vec2f(x * 0.5 + 0.5, 0.5 - y * 0.5);
  return out;
}

@fragment fn fs(in: Out) -> @location(0) vec4f {
  return textureSample(srcTex, srcSamp, in.uv);
}
`,e1=`
struct Uniforms { mvp: mat4x4f };
@group(0) @binding(0) var<uniform> u: Uniforms;
@group(0) @binding(1) var topTex: texture_2d<f32>;
@group(0) @binding(2) var botTex: texture_2d<f32>;
@group(0) @binding(3) var faceSamp: sampler;

struct In {
  @location(0) pos: vec3f,
  @location(1) uv: vec2f,
  @location(2) face: f32,
};
struct Out {
  @builtin(position) pos: vec4f,
  @location(0) uv: vec2f,
  @location(1) face: f32,
};

@vertex fn vs(in: In) -> Out {
  var out: Out;
  out.pos = u.mvp * vec4f(in.pos, 1.0);
  out.uv = in.uv;
  out.face = in.face;
  return out;
}

@fragment fn fs(in: Out) -> @location(0) vec4f {
  let topSample = textureSample(topTex, faceSamp, in.uv);
  let botSample = textureSample(botTex, faceSamp, in.uv);
  let c = select(topSample, botSample, in.face > 0.5);
  if (c.a < 0.25) { discard; }
  return vec4f(c.rgb / max(c.a, 0.25), 1.0);
}
`,ua=class{constructor(e){this.renderer=e,this.device=e.device,this.key="",this.ready=!1,this.width=0,this.height=0,this.mipLevelCount=0,this.topTexture=null,this.bottomTexture=null,this.vertexBuffer=null,this.uniformBuffer=this.device.createBuffer({label:"board-impostor-uniforms",size:64,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.bindGroup=null,this.shared=this.ensureShared(e.shareFrom||e)}ensureShared(e){if(e._impostorShared)return e._impostorShared;let s=this.device,r=s.createShaderModule({label:"board-impostor-mip",code:Zw}),n=s.createRenderPipeline({label:"board-impostor-mip",layout:"auto",vertex:{module:r,entryPoint:"vs"},fragment:{module:r,entryPoint:"fs",targets:[{format:e.format}]},primitive:{topology:"triangle-list"}}),a=s.createSampler({minFilter:"linear",magFilter:"linear"}),i=s.createSampler({minFilter:"linear",magFilter:"linear",mipmapFilter:"linear",maxAnisotropy:8}),o=s.createShaderModule({label:"board-impostor-draw",code:e1}),c=s.createBindGroupLayout({label:"board-impostor-bgl",entries:[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"float"}},{binding:2,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"float"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,sampler:{type:"filtering"}}]}),l=s.createPipelineLayout({bindGroupLayouts:[c]}),d=new Map,f=h=>{let g=d.get(h);return g||(g=s.createRenderPipeline({label:`board-impostor-draw-${h}x`,layout:l,vertex:{module:o,entryPoint:"vs",buffers:[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:"float32x3"},{shaderLocation:1,offset:12,format:"float32x2"},{shaderLocation:2,offset:20,format:"float32"}]}]},fragment:{module:o,entryPoint:"fs",targets:[{format:e.format}]},primitive:{topology:"triangle-list",frontFace:"ccw",cullMode:"back"},depthStencil:{format:e.depthFormat,depthWriteEnabled:!0,depthCompare:"greater"},multisample:{count:h}}),d.set(h,g),g)};return e._impostorShared={mipPipeline:n,mipSampler:a,faceSampler:i,drawBgl:c,pipelineFor:f},e._impostorShared}bake(e,s){let r=this.renderer,n=r.analytic,a=r.boardBounds;if(!n||!a||!r.stencil)return!1;if(this.ready&&this.key===s)return!0;let{width:i,height:o,mipLevelCount:c}=Yw(a);if(this.width!==i||this.height!==o||!this.topTexture||!this.bottomTexture){this.topTexture?.destroy(),this.bottomTexture?.destroy();let v={size:[i,o],mipLevelCount:c,format:r.format,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING};this.topTexture=this.device.createTexture({...v,label:"board-impostor-top"}),this.bottomTexture=this.device.createTexture({...v,label:"board-impostor-bottom"}),this.width=i,this.height=o,this.mipLevelCount=c,this.bindGroup=this.device.createBindGroup({label:"board-impostor-bg",layout:this.shared.drawBgl,entries:[{binding:0,resource:{buffer:this.uniformBuffer}},{binding:1,resource:this.topTexture.createView()},{binding:2,resource:this.bottomTexture.createView()},{binding:3,resource:this.shared.faceSampler}]})}let l=Qw(a);this.vertexBuffer||(this.vertexBuffer=this.device.createBuffer({label:"board-impostor-verts",size:l.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST})),this.device.queue.writeBuffer(this.vertexBuffer,0,l);let d=this.device.createTexture({label:"board-impostor-bake-depth",size:[i,o],format:r.depthFormat,usage:GPUTextureUsage.RENDER_ATTACHMENT}),f=d.createView(),h=r.activeSampleCount,g=n.viewport,b=r.netHighlightActive;r.activeSampleCount=1,n.viewport={x:0,y:0,width:i,height:o};let u=r.analyticGlobalBuffer||r.globalBuffer,m=new ArrayBuffer(112),p=new Float32Array(m),y=cf(r);try{let v=(x,M)=>{let S=Jw(a,x);p.fill(0),p.set(S,0),p.set(y,24),this.device.queue.writeBuffer(u,0,m);let T=this.device.createCommandEncoder({label:`board-impostor-bake-${x}`}),A=T.beginRenderPass({colorAttachments:[{view:M.createView({baseMipLevel:0,mipLevelCount:1}),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{view:f,depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard",stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"}});A.setViewport(0,0,i,o,0,1),A.setScissorRect(0,0,i,o),A.setStencilReference(1);let _={matrix:S,showBoard:!0,boardOpacity:1,hidePaste:!e.showPaste,isolateNet:!1,panelLayer:0,assemblyOpacity:1,hiddenBoardLayers:r.hiddenBoardLayers,xray:!1,litNets:null,interactive:!1,bodyOnly:!1};n.encodeInto(A,null,e.visibleLayers,!1,_),n.encodeBarrels(A,null,S),n.encodeBlended(A,null,e.visibleLayers,_),A.end(),this.encodeMipmaps(T,M,c),this.device.queue.submit([T.finish()])};return v("top",this.topTexture),v("bottom",this.bottomTexture),this.key=s,this.ready=!0,!0}finally{n._lastViewMatrix=null,r.activeSampleCount=h,n.viewport=g,d.destroy()}}encodeMipmaps(e,s,r){let{mipPipeline:n,mipSampler:a}=this.shared;for(let i=1;i<r;i+=1){let o=this.device.createBindGroup({layout:n.getBindGroupLayout(0),entries:[{binding:0,resource:s.createView({baseMipLevel:i-1,mipLevelCount:1})},{binding:1,resource:a}]}),c=e.beginRenderPass({colorAttachments:[{view:s.createView({baseMipLevel:i,mipLevelCount:1}),loadOp:"clear",storeOp:"store",clearValue:{r:0,g:0,b:0,a:0}}]});c.setPipeline(n),c.setBindGroup(0,o),c.draw(3),c.end()}}draw(e,s){if(!this.ready||!this.bindGroup||!this.vertexBuffer)return 0;let r=this.renderer.activeSampleCount||this.renderer.sampleCount;return this.device.queue.writeBuffer(this.uniformBuffer,0,s instanceof Float32Array?s:new Float32Array(s)),e.setPipeline(this.shared.pipelineFor(r)),e.setBindGroup(0,this.bindGroup),e.setVertexBuffer(0,this.vertexBuffer),e.draw(12),1}gpuMemoryBytes(){return this.ready?Math.round(this.width*this.height*4*(4/3)*2):0}dispose(){this.topTexture?.destroy(),this.bottomTexture?.destroy(),this.vertexBuffer?.destroy(),this.uniformBuffer?.destroy(),this.topTexture=null,this.bottomTexture=null,this.vertexBuffer=null,this.bindGroup=null,this.ready=!1}};var Pr=class{constructor(e,s,r,n=16777216){this.device=e,this.usage=s|uf.COPY_SRC|uf.COPY_DST,this.label=r,this.chunkBytes=n,this.chunks=[],this.usedBytes=0,this.generation=0,this.repacks=0}alloc(e){let r={buffer:null,offset:0,size:Math.max(4,Math.ceil(e/4)*4),chunk:null};return this.place(r,null),r}place(e,s){let{size:r}=e,n=null;if(r<=this.chunkBytes/2)for(let o of this.chunks)o===s||o.dedicated||o.free.forEach((c,l)=>{c.size>=r&&(!n||c.size<n.range.size)&&(n={chunk:o,index:l,range:c})});let a,i;if(n)({chunk:a}=n),i=n.range.offset,n.range.size===r?a.free.splice(n.index,1):a.free[n.index]={offset:i+r,size:n.range.size-r};else{let o=r>this.chunkBytes/2,c=o?r:this.chunkBytes;a={buffer:this.device.createBuffer({label:`${this.label}-${this.chunks.length}`,size:c,usage:this.usage}),size:c,free:c>r?[{offset:r,size:c-r}]:[],used:0,live:new Set,dedicated:o},this.chunks.push(a),i=0}a.used+=r,a.live.add(e),this.usedBytes+=r,Object.assign(e,{buffer:a.buffer,offset:i,chunk:a})}write(e,s){this.device.queue.writeBuffer(e.buffer,e.offset,s)}free(e){let{chunk:s}=e;if(!(!s||!s.live.has(e))){if(this.release(s,e),e.chunk=null,!s.live.size){this.drop(s);return}!s.dedicated&&s.used<s.size*.5&&this.chunks.length>1&&this.repack(s)}}release(e,s){e.used-=s.size,e.live.delete(s),this.usedBytes-=s.size;let r=e.free,n=r.findIndex(a=>a.offset>s.offset);n<0&&(n=r.length),r.splice(n,0,{offset:s.offset,size:s.size}),n+1<r.length&&r[n].offset+r[n].size===r[n+1].offset&&(r[n].size+=r[n+1].size,r.splice(n+1,1)),n>0&&r[n-1].offset+r[n-1].size===r[n].offset&&(r[n-1].size+=r[n].size,r.splice(n,1))}drop(e){e.buffer.destroy?.(),this.chunks.splice(this.chunks.indexOf(e),1)}repack(e){let s=this.device.createCommandEncoder({label:`${this.label}-repack`});for(let r of[...e.live]){let n={buffer:r.buffer,offset:r.offset};this.release(e,r),this.place(r,e),s.copyBufferToBuffer(n.buffer,n.offset,r.buffer,r.offset,r.size)}this.device.queue.submit([s.finish()]),this.drop(e),this.generation+=1,this.repacks+=1}reservedBytes(){return this.chunks.reduce((e,s)=>e+s.size,0)}destroy(){for(let e of this.chunks)e.buffer.destroy?.();this.chunks=[],this.usedBytes=0}},uf=globalThis.GPUBufferUsage||{COPY_SRC:4,COPY_DST:8};var Ho=Object.freeze(["decl","vs-out","vs-end","fs-begin","fs-return"]),t1={decl:"decl","vs-out":"vsOut","vs-end":"vsEnd","fs-begin":"fsBegin"},s1=/^[ \t]*\/\/ @feature:[a-z-]+\n/gm;function Te(t){if(!Ho.includes(t))throw new Error(`Unknown shader hook ${t}`);return`// @feature:${t}
`}function qe(t){return t.replace(s1,"")}function qo(t){return Fr(t).map(e=>e.name).join("+")}function Fr(t=[]){let e=new Set;for(let s of t){if(!s?.name||!/^[a-z][a-z0-9-]*$/.test(s.name))throw new Error(`Bad shader feature name ${s?.name}`);if(e.has(s.name))throw new Error(`Shader feature ${s.name} given twice`);e.add(s.name)}return[...t].sort((s,r)=>s.name<r.name?-1:s.name>r.name?1:0)}function r1(t,e="shader"){for(let s of Ho){let r=Wo(t,s).length;if(r!==1)throw new Error(`${e}: hook ${s} appears ${r} times, expected once`)}hf(t,e)}function ff(t,e=[],s={}){let r=Fr(e);if(!r.length)return qe(t);let n=`${s.family||"shader"}${s.instanced?" (instanced)":""}`;r1(t,n);let a=t;for(let i of Ho){if(i==="fs-return"){let{start:f,end:h,indent:g,expression:b}=hf(a,n),u=r.reduce((m,p)=>p.fsReturn?p.fsReturn(m,s):m,b);a=`${a.slice(0,f)}${g}return ${u};
${a.slice(h)}`;continue}let o=t1[i],c=r.map(f=>f[o]?.(s)).filter(Boolean),[l]=Wo(a,i),d=c.map(f=>f.endsWith(`
`)?f:`${f}
`).join("");a=`${a.slice(0,l.index)}${d}${a.slice(l.index+l[0].length)}`}return qe(a)}function Wo(t,e){return[...t.matchAll(new RegExp(`^[ \\t]*// @feature:${e}\\n`,"gm"))]}function hf(t,e){let[s]=Wo(t,"fs-return"),r=s.index+s[0].length,n=t.slice(r).match(/^([ \t]*)return (.+);\n/);if(!n)throw new Error(`${e}: hook fs-return is not followed by a return line`);return{start:s.index,end:r+n[0].length,indent:n[1],expression:n[2]}}var fa=64,n1=1,a1=0,Xo=`
fn featureHidden(id: u32) -> bool {
  return id < arrayLength(&hiddenMask) && hiddenMask[id] == 0u;
}
`,ha=Dn;function pf(t,e=0){let s=0;for(let a of ha(t))s=Math.max(s,a);let r=fa,n=s+1;for(;r<n;)r*=2;return Math.max(r,Math.floor(e)||0)}function bf(t,e){let s=Math.max(fa,Math.floor(e)||0),r=new Uint32Array(s);r.fill(n1);for(let n of ha(t))n<s&&(r[n]=a1);return r}function i1(t){let e=Number(t.drillWidthMm)||0,s=Number(t.drillHeightMm)||e,r=Math.min(e,s),n=Math.min(Number(t.outerWidthMm)||0,Number(t.outerHeightMm)||0),a=Number.isFinite(t.platingThicknessMm)?t.platingThicknessMm:Math.max(0,(n-r)/2),i=(Number(t.rotationDeg)||0)*Math.PI/180+(s>e?Math.PI/2:0);return{x:t.centerMm[0]/1e3,y:-t.centerMm[1]/1e3,drillRadius:r/2e3,outerRadius:(r/2+a)/1e3,halfLength:Math.abs(e-s)/2e3,angle:Math.abs(e-s)>0?-i:0,startZ:t.startZMm/1e3,endZ:t.endZMm/1e3,netId:t.netId||0,objectId:t.objectFeatureId||0,startLayerId:t.startLayerId||0,endLayerId:t.endLayerId||0}}function Jo(t,e){let s=new Map((e||[]).map(r=>[Number(r.id),Number(r.thickness_mm)||0]));return(t||[]).map(r=>{let n=i=>Math.max(0,(s.get(Number(i))||0)/2-.001),a=r.startZMm>=r.endZMm?1:-1;return{...r,startZMm:r.startZMm+a*n(r.startLayerId),endZMm:r.endZMm-a*n(r.endLayerId)}})}var Lr=0,$o=16,Yo=24,jr=32,gf=48,mf=Object.freeze({arrayStride:gf,stepMode:"instance",attributes:Object.freeze([Object.freeze({shaderLocation:3,offset:Lr,format:"float32x4"}),Object.freeze({shaderLocation:4,offset:$o,format:"float32x2"}),Object.freeze({shaderLocation:6,offset:Yo,format:"float32x2"}),Object.freeze({shaderLocation:5,offset:jr,format:"uint32x4"})])}),Qo=48,pa=`struct Input {
  @location(0) unit: vec3f,
  @location(1) normal: vec3f,
  @location(2) radiusMix: f32,
  @location(3) dimensions: vec4f,
  @location(4) span: vec2f,
  @location(5) ids: vec4u,
  @location(6) shape: vec2f,
};`,yf=`struct Barrel {
  dimensions: vec4f,
  span: vec2f,
  shape: vec2f,
  ids: vec4u,
};
@group(0) @binding(6) var<storage, read> barrels: array<Barrel>;`;function vf(t,e,s){let r=new ArrayBuffer(Math.max(s,t.length)*e),n=new DataView(r);return t.forEach((a,i)=>{let o=i*e,c=i1(a);n.setFloat32(o+Lr,c.x,!0),n.setFloat32(o+Lr+4,c.y,!0),n.setFloat32(o+Lr+8,c.drillRadius,!0),n.setFloat32(o+Lr+12,c.outerRadius,!0),n.setFloat32(o+$o,c.startZ,!0),n.setFloat32(o+$o+4,c.endZ,!0),n.setFloat32(o+Yo,c.halfLength,!0),n.setFloat32(o+Yo+4,c.angle,!0),n.setUint32(o+jr,c.netId,!0),n.setUint32(o+jr+4,c.objectId,!0),n.setUint32(o+jr+8,c.startLayerId,!0),n.setUint32(o+jr+12,c.endLayerId,!0)}),r}function xf(t){return vf(t,gf,0)}function wf(t){return vf(t,Qo,1)}var Zo=t=>`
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
`,o1=Object.freeze([.231,.51,.965]),ba=`const LIT_NET = vec3f(${o1.join(", ")});
fn litColor(net: u32) -> vec3f {
  if (net != 0u && net < arrayLength(&netMask)) {
    let packed = netMask[net];
    if ((packed >> 24u) != 0u) {
      return vec3f(f32((packed >> 16u) & 255u), f32((packed >> 8u) & 255u), f32(packed & 255u)) / 255.0;
    }
  }
  return LIT_NET;
}`,Mf=`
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
${ba}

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

${Zo(10)}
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
`,c1={compare:"always",passOp:"keep"},ga=Object.freeze({shapeMask:{face:{compare:"always",passOp:"replace",depthFailOp:"keep"},read:255,write:128,reference:128,color:!1,depth:!1,depthTest:!0},fan:{face:{compare:"always",passOp:"invert",depthFailOp:"keep"},read:255,write:64,reference:0,color:!1,depth:!1,depthTest:!0},coverSubtract:{face:{compare:"not-equal",passOp:"replace",failOp:"keep"},read:64,write:192,reference:128,color:!1,depth:!1},shapeAdd:{face:{compare:"greater",passOp:"replace"},read:160,write:33,reference:32,color:!0,depth:!0},coverMark:{face:{compare:"equal",passOp:"replace",failOp:"keep"},read:192,write:1,reference:65,color:!1,depth:!1,depthTest:!0},coverAdd:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:224,write:96,reference:64,color:!0,depth:!0},coverClear:{face:{compare:"always",passOp:"zero"},read:255,write:64,reference:0,color:!1,depth:!1},shapeLay:{face:{compare:"greater",passOp:"replace"},read:160,write:32,reference:32,color:!1,depth:!1,depthTest:!0},coverLay:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:224,write:96,reference:64,color:!1,depth:!1,depthTest:!0},shapeBlend:{face:{compare:"greater",passOp:"replace"},read:160,write:32,reference:32,color:!0,depth:!0},coverBlend:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:224,write:96,reference:64,color:!0,depth:!0},tintCovered:{face:{compare:"equal",passOp:"keep"},read:33,write:0,reference:33,color:!0,depth:!0},tintPlain:{face:{compare:"equal",passOp:"keep"},read:33,write:0,reference:32,color:!0,depth:!0},footShape:{face:{compare:"always",passOp:"replace"},read:0,write:2,reference:2,color:!1,depth:!1},footCover:{face:{compare:"equal",passOp:"replace",failOp:"keep"},read:64,write:2,reference:66,color:!1,depth:!1},tintHigh:{face:{compare:"equal",passOp:"replace"},read:34,write:4,reference:38,color:!0,depth:!0},tintHighCopper:{face:{compare:"equal",passOp:"invert"},read:39,write:4,reference:33,color:!0,depth:!0},tintLow:{face:{compare:"equal",passOp:"replace"},read:34,write:4,reference:36,color:!0,depth:!0},clearLay:{face:{compare:"always",passOp:"zero"},read:0,write:224,reference:0,color:!1,depth:!1},shapeOnFoot:{face:{compare:"equal",passOp:"invert"},read:166,write:32,reference:6,color:!0,depth:!0},shapeOffFoot:{face:{compare:"equal",passOp:"invert"},read:166,write:32,reference:4,color:!0,depth:!0},coverOnFoot:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:230,write:96,reference:70,color:!0,depth:!0},coverOffFoot:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:230,write:96,reference:68,color:!0,depth:!0},clearFoot:{face:{compare:"always",passOp:"zero"},read:0,write:6,reference:0,color:!1,depth:!1},coat:{face:{compare:"equal",passOp:"replace",failOp:"keep",depthFailOp:"keep"},read:2,write:4,reference:4,color:!0,depth:!0},solid:{face:c1,read:0,write:0,reference:0,color:!0,depth:!0},clear:{face:{compare:"always",passOp:"zero"},read:255,write:224,reference:0,color:!1,depth:!1}});var ma=64,ec=128,kf=48,l1=.51,tc=6,Sf=`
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
${ba}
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
${Zo(7)}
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
  return vec4f(view.color.rgb * shade, ${l1});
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
`,Ef=`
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
`;var Tf=`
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
${Zo(3)}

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
`;var Af=32,va=.6,d1=`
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
const PING: f32 = ${va.toFixed(3)};
${ba}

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
`,ya=class{constructor(e){this.renderer=e,this.device=e.device,this.width=0,this.height=0,this.targets=null,this.uniform=this.device.createBuffer({label:"highlight",size:Af,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});let s=this.device.createShaderModule({label:"highlight",code:d1});this.layout=this.device.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"uint"}},{binding:2,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}}]}),this.noNets=this.device.createBuffer({label:"highlight-no-nets",size:16,usage:GPUBufferUsage.STORAGE}),this.pipeline=this.device.createRenderPipeline({label:"highlight",layout:this.device.createPipelineLayout({bindGroupLayouts:[this.layout]}),vertex:{module:s,entryPoint:"vs"},fragment:{module:s,entryPoint:"fs",targets:[{format:e.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"zero",dstFactor:"one",operation:"add"}}}]},primitive:{topology:"triangle-list"}})}ensure(e,s){if(this.targets&&this.width===e&&this.height===s)return this.targets;this.destroyTargets();let r=this.device.createTexture({label:"highlight-ids",size:[e,s],format:"rg32uint",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),n=this.device.createTexture({label:"highlight-depth",size:[e,s],format:this.renderer.depthFormat,usage:GPUTextureUsage.RENDER_ATTACHMENT});return this.width=e,this.height=s,this.targets={ids:r,depth:n,bindGroup:null,bound:null,idsView:r.createView(),depthView:n.createView()},this.targets}bindGroup(e,s){let r=this.targets,n=e||this.noNets;return(!r.bindGroup||r.bound?.nets!==n||r.bound?.netMask!==s)&&(r.bindGroup=this.device.createBindGroup({layout:this.layout,entries:[{binding:0,resource:{buffer:this.uniform}},{binding:1,resource:r.idsView},{binding:2,resource:{buffer:n}},{binding:3,resource:{buffer:s}}]}),r.bound={nets:n,netMask:s}),r.bindGroup}write({width:e,height:s,ping:r,scale:n,feature:a}){let i=new ArrayBuffer(Af),o=new Float32Array(i),c=new Uint32Array(i);o.set([e,s,1/e,1/s,r,n],0),c[6]=a>>>0,this.device.queue.writeBuffer(this.uniform,0,i)}gpuMemoryBytes(){return this.targets?this.width*this.height*(8+(this.renderer.stencil?8:4)):0}destroyTargets(){this.targets&&(this.targets.ids.destroy(),this.targets.depth.destroy(),this.targets=null)}dispose(){this.destroyTargets(),this.uniform.destroy(),this.noNets.destroy()}};var ka=Object.freeze([.35,-.5,.8,0]);function If(t){let[e,s,r]=ka,n=[0,1,2].map(i=>t[i*4]*e+t[i*4+1]*s+t[i*4+2]*r),a=Math.hypot(...n)||1;return[...n.map(i=>i/a),0]}var ac=20,It=256,sc=112,Is="rg32uint",Hs=It/4,f1=256,rc={compare:"always",passOp:"zero"},h1={compare:"always",passOp:"replace"},p1={compare:"not-equal",passOp:"keep"},b1={compare:"equal",passOp:"keep"},Nf="fn dequant(p: vec3f) -> vec3f { return draw.quantMin.xyz + p * draw.quantSize.xyz; }",Cf=32,Of=`  let plating = input.dimensions.w - input.dimensions.z;
  let rim = select(1.0, ${(1/Math.cos(Math.PI/Cf)).toFixed(6)}, input.radiusMix > 1.5);
  let radius = mix(max(input.dimensions.z - plating, input.dimensions.z * 0.5), input.dimensions.z, min(input.radiusMix, 1.0)) * rim;
  let turn = vec2f(cos(input.shape.y), sin(input.shape.y));
  let local = vec2f(input.unit.x * radius + select(-input.shape.x, input.shape.x, input.unit.x >= 0.0), input.unit.y * radius);
  let planar = vec2f(local.x * turn.x - local.y * turn.y, local.x * turn.y + local.y * turn.x);
  let turnedNormal = vec3f(input.normal.x * turn.x - input.normal.y * turn.y, input.normal.x * turn.y + input.normal.y * turn.x, input.normal.z);
`,Sa=`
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
${Nf}
@group(0) @binding(3) var<storage, read> hiddenMask: array<u32>;
@group(0) @binding(4) var<storage, read> netMask: array<u32>;
${Xo}
${Tr}
// Set on the pipeline that draws the solder mask over copper.
override COVERED: bool = false;

${Te("decl")}struct VertexInput {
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
${Te("vs-out")}  @location(3) world: vec3f,
};
@vertex fn vs(input: VertexInput) -> VertexOutput {
  var output: VertexOutput;
  output.world = dequant(input.position) + draw.offset.xyz;
  output.position = globals.viewProjection * vec4f(output.world, 1.0);
  output.normal = normalize(input.normal);
  output.netId = input.netId;
  output.objectId = input.objectId;
${Te("vs-end")}  return output;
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
${Te("fs-begin")}  let kind = u32(draw.flags.x);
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
${Te("fs-return")}  return vec4f(aces(lit), alpha);
}
`,g1=qe(Sa),Ea=`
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
${Nf}
@group(0) @binding(3) var<storage, read> hiddenMask: array<u32>;
@group(0) @binding(4) var<storage, read> netMask: array<u32>;
${Xo}
${Tr}
${Te("decl")}struct Input {
  @location(0) position: vec3f,
  @location(1) normal: vec3f,
  @location(2) netId: u32,
  @location(3) objectId: u32,
};
struct Output {
  @builtin(position) position: vec4f,
  @location(2) @interpolate(flat) netId: u32,
${Te("vs-out")}  @location(0) @interpolate(flat) objectId: u32,
};
@vertex fn vs(input: Input) -> Output {
  var output: Output;
  output.position = globals.viewProjection * vec4f(dequant(input.position) + draw.offset.xyz, 1.0);
  output.objectId = input.objectId;
  output.netId = input.netId;
${Te("vs-end")}  return output;
}
@fragment fn fs(input: Output) -> @location(0) vec2u {
${Te("fs-begin")}  if (u32(draw.flags.x) == 2u && featureHidden(input.objectId)) { discard; }
  // Isolated (flags.z), unlit copper is not drawn, so it is not there to pick (SB2-31e).
  let lit = netEmphasized(input.netId) || (globals.activeNet != 0u && input.netId == globals.activeNet);
  if (u32(draw.flags.x) == 1u && draw.flags.z > 0.5 && !lit) { discard; }
${Te("fs-return")}  return vec2u(1u, input.objectId);
}
`,m1=qe(Ea),oc=`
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
${Tr}
${Te("decl")}${pa}
struct Output {
  @builtin(position) position: vec4f,
  @location(0) normal: vec3f,
  @location(1) @interpolate(flat) netId: u32,
  @location(2) @interpolate(flat) objectId: u32,
${Te("vs-out")}  @location(3) @interpolate(flat) visible: u32,
};
@vertex fn vs(input: Input) -> Output {
${Of}  let z0 = input.span.x + layerOffsets[input.ids.z];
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
${Te("vs-end")}  return output;
}
@fragment fn fs(input: Output) -> @location(0) vec4f {
${Te("fs-begin")}  if (input.visible == 0u) { discard; }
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
${Te("fs-return")}  return vec4f(lit, 1.0);
}
`,y1=qe(oc),cc=`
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
${Tr}
${Te("decl")}${pa}
struct Output {
  @builtin(position) position: vec4f,
  @location(3) @interpolate(flat) netId: u32,
  @location(0) @interpolate(flat) objectId: u32,
${Te("vs-out")}  @location(1) @interpolate(flat) visible: u32,
};
@vertex fn vs(input: Input) -> Output {
${Of}  let world = vec3f(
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
${Te("vs-end")}  return output;
}
@fragment fn fs(input: Output) -> @location(0) vec2u {
${Te("fs-begin")}  if (input.visible == 0u) { discard; }
  let lit = netEmphasized(input.netId) || (globals.activeNet != 0u && input.netId == globals.activeNet);
  if (draw.flags.z > 0.5 && !lit) { discard; }
${Te("fs-return")}  return vec2u(1u, input.objectId);
}
`,v1=qe(cc);function _s(t,e){return e.reduce((s,[r,n])=>{if(s.split(r).length!==2)throw new Error(`Shader variant anchor not found once: ${r.slice(0,60)}`);return s.replace(r,()=>n)},t)}var lc=[`  padding0: u32,
  padding1: u32,`,`  selectedOccurrence: u32,
  occurrenceBase: u32,`],Ta=[["  padding2: u32,","  emphasisStride: u32,"],["fn netEmphasized(id: u32) -> bool {",`${_d}fn netEmphasized(id: u32) -> bool {`]],Pf="  let lit = netEmphasized(input.netId) || (globals.activeNet != 0u && input.netId == globals.activeNet);",Ff=`  let lit = emphasisOf(input.occurrence, input.netId) != 0u
    || (input.occurrence == globals.selectedOccurrence && globals.activeNet != 0u && input.netId == globals.activeNet);`,dc=_s(Sa,[lc,[`  @location(3) world: vec3f,
};`,`  @location(3) world: vec3f,
  @location(4) @interpolate(flat) occurrence: u32,
  // Mask and silkscreen opacity of this occurrence's own stackup separation (SB2-31f).
  @location(5) @interpolate(flat) fade: f32,
};`],[`@vertex fn vs(input: VertexInput) -> VertexOutput {
  var output: VertexOutput;
  output.world = dequant(input.position) + draw.offset.xyz;
  output.position = globals.viewProjection * vec4f(output.world, 1.0);
  output.normal = normalize(input.normal);`,`${Or}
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
  let selectedComponent = here && component && globals.selectedFeature != 0u && input.objectId == globals.selectedFeature;`],...Ta,["      base = vec3f(0.08, 1.0, 0.2) * pulse;","      base = emphasisColor(mark, vec3f(0.08, 1.0, 0.2)) * pulse;"],["  var alpha = draw.flags.y;","  var alpha = draw.flags.y * input.fade;"]]),Lf=qe(dc),uc=_s(Ea,[lc,[`  @location(0) @interpolate(flat) objectId: u32,
};`,`  @location(0) @interpolate(flat) objectId: u32,
  @location(1) @interpolate(flat) occurrence: u32,
};`],[`@vertex fn vs(input: Input) -> Output {
  var output: Output;
  output.position = globals.viewProjection * vec4f(dequant(input.position) + draw.offset.xyz, 1.0);`,`${Or}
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
  }`],[`${Te("fs-return")}  return vec2u(1u, input.objectId);`,`  let kind = u32(draw.flags.x);
${Te("fs-return")}  return vec2u(input.occurrence, select(input.objectId, 0u, kind == 0u));`],...Ta,[Pf,Ff]]),jf=qe(uc),x1=`struct Placement { r0: vec4f, r1: vec4f, r2: vec4f, ids: vec4u };
@group(0) @binding(8) var<storage, read> placements: array<Placement>;
fn place(p: Placement, v: vec3f) -> vec3f {
  return vec3f(dot(p.r0.xyz, v) + p.r0.w, dot(p.r1.xyz, v) + p.r1.w, dot(p.r2.xyz, v) + p.r2.w);
}
fn turn(p: Placement, n: vec3f) -> vec3f {
  return vec3f(dot(p.r0.xyz, n), dot(p.r1.xyz, n), dot(p.r2.xyz, n));
}`,_f="@group(0) @binding(1) var<uniform> draw: Draw;",Aa=[_f,`${_f}
${x1}`],Ia=["  output.objectId = input.objectId;","  output.objectId = select(placement.ids.x, input.objectId, input.objectId != 0u);"],Df=["  let index = listedOccurrence(u32(draw.material.w + 0.5), instance);",`  let placement = placements[draw.placement.x + instance % draw.placement.y];
  let index = listedOccurrence(u32(draw.material.w + 0.5), instance / draw.placement.y);`],Uf=_s(Sa,[Aa,[`@vertex fn vs(input: VertexInput) -> VertexOutput {
  var output: VertexOutput;
  output.world = dequant(input.position) + draw.offset.xyz;`,`@vertex fn vs(input: VertexInput, @builtin(instance_index) instance: u32) -> VertexOutput {
  let placement = placements[draw.placement.x + instance];
  var output: VertexOutput;
  output.world = place(placement, dequant(input.position)) + draw.offset.xyz;`],["  output.normal = normalize(input.normal);","  output.normal = normalize(turn(placement, input.normal));"],Ia]),zf=_s(dc,[Aa,Df,["occurrence.model * vec4f(dequant(input.position) + draw.offset.xyz + lift, 1.0)","occurrence.model * vec4f(place(placement, dequant(input.position)) + draw.offset.xyz + lift, 1.0)"],["(occurrence.normal * vec4f(input.normal, 0.0))","(occurrence.normal * vec4f(turn(placement, input.normal), 0.0))"],Ia]),Gf=_s(Ea,[Aa,[`@vertex fn vs(input: Input) -> Output {
  var output: Output;
  output.position = globals.viewProjection * vec4f(dequant(input.position) + draw.offset.xyz, 1.0);`,`@vertex fn vs(input: Input, @builtin(instance_index) instance: u32) -> Output {
  let placement = placements[draw.placement.x + instance];
  var output: Output;
  output.position = globals.viewProjection * vec4f(place(placement, dequant(input.position)) + draw.offset.xyz, 1.0);`],Ia]),Kf=_s(uc,[Aa,Df,["occurrence.model * vec4f(dequant(input.position) + draw.offset.xyz + lift, 1.0)","occurrence.model * vec4f(place(placement, dequant(input.position)) + draw.offset.xyz + lift, 1.0)"],Ia]),Vf=qe(Uf),Hf=qe(zf),qf=qe(Gf),Wf=qe(Kf),nc=64,w1=6,M1=`${yf}
${Or}
struct Input {
  @location(0) unit: vec3f,
  @location(1) normal: vec3f,
  @location(2) radiusMix: f32,
};`;function Xf(t,e,s=[]){return _s(t,[lc,[`@group(0) @binding(2) var<storage, read> layerOffsets: array<f32>;
`,""],[pa,M1],["@vertex fn vs(input: Input) -> Output {",`struct Record {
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
  output.occurrence = index + 1u + globals.occurrenceBase;`],...s])}var $f=Xf(oc,`  output.position = globals.viewProjection * vec4f(world, 1.0);
  output.normal = turnedNormal;`,[[`  let z0 = input.span.x + layerOffsets[input.ids.z];
  let z1 = input.span.y + layerOffsets[input.ids.w];`,`  let z0 = input.span.x + layerOffsets[input.ids.z] * spread;
  let z1 = input.span.y + layerOffsets[input.ids.w] * spread;`],[`  output.normal = turnedNormal;
  output.netId`,`  output.normal = (occurrence.normal * vec4f(turnedNormal, 0.0)).xyz;
  output.netId`],[`  @location(3) @interpolate(flat) visible: u32,
};`,`  @location(3) @interpolate(flat) visible: u32,
  @location(4) @interpolate(flat) occurrence: u32,
};`],["  let selected = netEmphasized(input.netId) || (globals.activeNet != 0u && input.netId == globals.activeNet);",`  let mark = emphasisOf(input.occurrence, input.netId);
  let selected = mark != 0u
    || (input.occurrence == globals.selectedOccurrence && globals.activeNet != 0u && input.netId == globals.activeNet);`],...Ta,["      base = vec3f(0.1, 1.0, 0.22) * (","      base = emphasisColor(mark, vec3f(0.1, 1.0, 0.22)) * ("]]),Yf=Xf(cc,`  output.position = globals.viewProjection * vec4f(world, 1.0);
  output.objectId`,[["mix(input.span.x + layerOffsets[input.ids.z], input.span.y + layerOffsets[input.ids.w], input.unit.z)","mix(input.span.x + layerOffsets[input.ids.z] * spread, input.span.y + layerOffsets[input.ids.w] * spread, input.unit.z)"],[`  @location(1) @interpolate(flat) visible: u32,
};`,`  @location(1) @interpolate(flat) visible: u32,
  @location(2) @interpolate(flat) occurrence: u32,
};`],["  return vec2u(1u, input.objectId);","  return vec2u(input.occurrence, input.objectId);"],...Ta,[Pf,Ff]]),Jf=qe($f),Qf=qe(Yf),Zf=`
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
${Or}
${Te("decl")}struct Input {
  @location(0) corner: vec3f,
  @location(1) normal: vec3f,
};
struct Output {
  @builtin(position) position: vec4f,
  @location(0) normal: vec3f,
${Te("vs-out")}  @location(1) @interpolate(flat) occurrence: u32,
};
@vertex fn vs(input: Input, @builtin(instance_index) instance: u32) -> Output {
  let index = listedOccurrence(LIST_BOX, instance);
  let occurrence = occurrences[index];
  let local = draw.offset.xyz + input.corner * draw.material.xyz;
  var output: Output;
  output.position = globals.viewProjection * vec4f((occurrence.model * vec4f(local, 1.0)).xyz, 1.0);
  output.normal = (occurrence.normal * vec4f(input.normal, 0.0)).xyz;
  output.occurrence = index + 1u + globals.occurrenceBase;
${Te("vs-end")}  return output;
}
`,eh=`${Zf}
@fragment fn fs(input: Output) -> @location(0) vec4f {
${Te("fs-begin")}  let light = normalize(globals.lightDirection.xyz);
${Te("fs-return")}  return vec4f(draw.color.rgb * (0.45 + max(dot(normalize(input.normal), light), 0.0) * 0.55), 1.0);
}
`,th=qe(eh),sh=`${Zf}
@fragment fn fs(input: Output) -> @location(0) vec2u {
${Te("fs-begin")}${Te("fs-return")}  return vec2u(input.occurrence, 0u);
}
`,rh=qe(sh),fc=`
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
`,Rf=[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:"float32x3"},{shaderLocation:1,offset:12,format:"float32x3"}]}],G_=Object.freeze({main:Lf,pick:jf,barrel:Jf,barrelPick:Qf,box:th,boxPick:rh,cull:fc,component:Vf,componentInstanced:Hf,componentPick:qf,componentPickInstanced:Wf}),nh=Object.freeze({main:{output:"color",single:Sa,instanced:dc,world:["output.world","output.world"]},pick:{output:"pick",single:Ea,instanced:uc,world:["(dequant(input.position) + draw.offset.xyz)","world"]},barrel:{output:"color",single:oc,instanced:$f,world:["world","(occurrence.model * vec4f(world, 1.0)).xyz"]},barrelPick:{output:"pick",single:cc,instanced:Yf,world:["world","(occurrence.model * vec4f(world, 1.0)).xyz"]},component:{output:"color",single:Uf,instanced:zf,world:["output.world","output.world"]},componentPick:{output:"pick",single:Gf,instanced:Kf,world:["(place(placement, dequant(input.position)) + draw.offset.xyz)","world"]},box:{output:"color",single:null,instanced:eh,world:[null,"(occurrence.model * vec4f(local, 1.0)).xyz"]},boxPick:{output:"pick",single:null,instanced:sh,world:[null,"(occurrence.model * vec4f(local, 1.0)).xyz"]}}),K_=Object.freeze(Object.keys(nh));function xa(t,e,s=[]){let r=nh[t],n=r?.[e?"instanced":"single"];if(!n)throw new Error(`No ${e?"instanced":"one-board"} ${t} shader`);return ff(n,s,{family:t,instanced:e,output:r.output,world:r.world[e?1:0]})}var V_=Object.freeze({main:g1,pick:m1,barrel:y1,barrelPick:v1,mainInstanced:Lf,pickInstanced:jf,barrelInstanced:Jf,barrelPickInstanced:Qf,component:Vf,componentInstanced:Hf,componentPick:qf,componentPickInstanced:Wf,box:th,boxPick:rh,cull:fc}),k1=new Float32Array(256),bs=class t{static async create(e,{sampleCount:s=4}={}){if(!navigator.gpu)throw new Error("WebGPU is unavailable in this browser");let r=await navigator.gpu.requestAdapter({powerPreference:"high-performance"});if(!r)throw new Error("No WebGPU adapter is available");let n=r.features.has("depth32float-stencil8"),a=await r.requestDevice(n?{requiredFeatures:["depth32float-stencil8"]}:void 0);return new t(e,a,{stencil:n,sampleCount:s})}constructor(e,s,{shareFrom:r=null,stencil:n=!1,sampleCount:a=1}={}){if(this.canvas=e,this.device=s,this.shareFrom=r,this.stencil=r?r.stencil:!!n,this.sampleCount=r?r.sampleCount:a===4?4:1,this.activeSampleCount=this.sampleCount,this.disposed=!1,this._interactivePrewarmed=!1,this.depthFormat=this.stencil?"depth32float-stencil8":"depth32float",this.version=0,this.barrelColor=[.55,.35,.16,.78],this.alwaysInstanced=!!r,this.occurrenceBase=0,r?(this.context=r.context,this.format=r.format):(s.addEventListener("uncapturederror",i=>{console.error(`Uncaptured WebGPU error: ${i.error?.message||i.error}`)}),s.lost.then(i=>{i.reason!=="destroyed"&&console.error(`WebGPU device lost: ${i.reason}`,i.message)}),this.context=e.getContext("webgpu"),this.format=navigator.gpu.getPreferredCanvasFormat(),this.context.configure({device:s,format:this.format,alphaMode:"opaque"})),this.entries=[],this.barrels=null,this.drawSlotCapacity=f1,this.drawSlotBuffer=this.createDrawSlotBuffer(this.drawSlotCapacity),this.drawStaging=new Float32Array(this.drawSlotCapacity*Hs),this.drawStagingU32=new Uint32Array(this.drawStaging.buffer),this.freeDrawSlots=[],this.nextDrawSlot=0,this.lastLayerOffsets=new Float32Array(256),this.layerOffsetsUploaded=!1,this.layerOffsetsVersion=0,this.drawStateCache=null,this.globalBuffer=s.createBuffer({size:sc,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.analyticGlobalBuffer=r?s.createBuffer({label:"analytic-globals",size:sc,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}):null,this.layerOffsetBuffer=s.createBuffer({size:1024,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.occurrenceMatrices=[[...dt]],this.occurrenceKeys=["0"],this.occurrenceHiddenLayers=[[]],this.occurrenceExplode=[null],this.identityOnly=!0,this.occurrenceCapacity=1,this.occurrenceBuffer=this.createOccurrenceBuffer(this.occurrenceCapacity),this.device.queue.writeBuffer(this.occurrenceBuffer,0,oa(this.occurrenceMatrices)),this.barrelRecordBuffer=s.createBuffer({label:"barrel-records",size:Qo,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.placementBuffer=s.createBuffer({label:"component-placements",size:nc,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.componentPipelineSets=new Map,this.instancedPipelines=null,this.shaderFeatures=[],this.shaderFeatureKey="",this.featurePipelineSets=new Map,this.pipelineSetKinds=new WeakMap,this.listBuffer=this.createListBuffer(this.occurrenceCapacity),this.slotCapacity=0,this.slotArgs=new Uint32Array(0),this.slotClasses=new Uint32Array(0),this.freeSlots=[],this.nextSlot=2,this.argsBuffer=null,this.classesBuffer=null,this.growSlots(256),this.setSlot(0,0,4),this.setSlot(1,0,4),this.cull=null,this.box=null,this.boardBounds=null,this.selectedOccurrence=-1,this.lodOverride=null,this.lodThresholds={...Dt},this.innerCopperAtFull=!0,this.innerCopperMode="all",this.cullCounts={full:0,board:0,body:0,box:0,culled:0},this._cpuLod=ca,this.frameStats={triangles:0,draws:0},this.impostor=null,this.componentProxy=null,this.boxColor=[.24,.36,.28,1],r)for(let i of["bindGroupLayout","pipelineLayout","vertexBuffers","pipeline","pickPipeline","barrelPipeline","barrelPickPipeline","singlePipelines"])this[i]=r[i];else this.createSinglePipelines();this.depth=null,this.depthView=null,this.colorTarget=null,this.colorTargetView=null,this.pickDepth=null,this.pickDepthView=null,this.pickTexture=null,this.pickTextureView=null,this.insetColor=null,this.pickSerial=Promise.resolve(),this.bundleCache=new Map,this.globalScratch=new ArrayBuffer(sc),this.globalScratchF32=new Float32Array(this.globalScratch),this.globalScratchView=new DataView(this.globalScratch),this.barrelDrawScratch=new Float32Array(It/4),this.nextEntryId=1,this.hiddenFeatureIds=new Set,this.showPlaceholders=!0,this.hiddenBoardLayers=new Set,this.featureMaskCapacity=fa,this.featureMaskBuffer=this.createFeatureMaskBuffer(this.featureMaskCapacity),this.uploadFeatureMask(),this.emphasizedNetIds=new Set,this.occurrenceEmphasis=null,this.emphasisStride=0,this.dimCopper=!1,this.netMaskCapacity=Er,this.netMaskBuffer=this.createNetMaskBuffer(this.netMaskCapacity),this.uploadNetMask(),r&&this.setOccurrences([])}createSinglePipelines(){let e=this.device;this.bindGroupLayout=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:4,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:5,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:6,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:7,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:8,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}]});let s=e.createPipelineLayout({bindGroupLayouts:[this.bindGroupLayout]});this.pipelineLayout=s;let r=this.vertexBuffers=[{arrayStride:ac,attributes:[{shaderLocation:0,offset:0,format:"unorm16x4"},{shaderLocation:1,offset:8,format:"snorm8x4"},{shaderLocation:2,offset:12,format:"uint32"},{shaderLocation:3,offset:16,format:"uint32"}]}];this.singlePipelines=this.makePipelineSet(!1,[]),this.pipeline=this.singlePipelines.main,this.pickPipeline=this.singlePipelines.pick,this.barrelPipeline=this.singlePipelines.barrel,this.barrelPickPipeline=this.singlePipelines.barrelPick}makeMainPipelines(e,s){let r=this.pipelineLayout,n=this.vertexBuffers,a=(c,l)=>this.makePipeline(r,e,this.format,n,`${c}${s}`,l),i=a("main",{stencil:rc,blend:!1}),o=a("main-blend");return{main:i,mark:this.stencil?a("main-mark",{stencil:h1,blend:!1}):i,blend:o,translucent:a("main-translucent",{depthWrite:!1,cullMode:"back"}),mask:this.stencil?a("mask",{stencil:p1}):o,maskCovered:this.stencil?a("mask-covered",{stencil:b1,constants:{COVERED:1}}):null}}createOccurrenceBuffer(e){return this.device.createBuffer({label:"occurrences",size:e*160,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}createListBuffer(e){return this.device.createBuffer({label:"visible-occurrences",size:e*4*Uint32Array.BYTES_PER_ELEMENT,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}growSlots(e){let s=new Uint32Array(e*5);s.set(this.slotArgs);let r=new Uint32Array(e).fill(4);r.set(this.slotClasses),this.slotArgs=s,this.slotClasses=r,this.slotCapacity=e,this.argsBuffer?.destroy?.(),this.classesBuffer?.destroy?.(),this.argsBuffer=this.device.createBuffer({label:"indirect-args",size:s.byteLength,usage:GPUBufferUsage.INDIRECT|GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.classesBuffer=this.device.createBuffer({label:"draw-classes",size:r.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.device.queue.writeBuffer(this.argsBuffer,0,s),this.device.queue.writeBuffer(this.classesBuffer,0,r),this.cull&&(this.cull.bindGroup=this.makeCullBindGroup()),this.bundleCache?.clear()}setSlot(e,s,r){this.slotArgs.fill(0,e*5,e*5+5),this.slotArgs[e*5]=s,this.slotClasses[e]=r,this.device.queue.writeBuffer(this.argsBuffer,e*20,this.slotArgs,e*5,5),this.device.queue.writeBuffer(this.classesBuffer,e*4,this.slotClasses,e,1)}allocSlot(e,s){let r=this.freeSlots.length?this.freeSlots.pop():this.nextSlot++;return r>=this.slotCapacity&&this.growSlots(this.slotCapacity*2),this.setSlot(r,e,s),r}get occurrenceCount(){return this.occurrenceMatrices.length}setOccurrences(e){let{matrices:s,keys:r,hiddenLayers:n,explode:a}=sf(e??[dt]);this.occurrenceMatrices=s,this.occurrenceKeys=r,this.occurrenceHiddenLayers=n,this.occurrenceExplode=a,this.identityOnly=!this.alwaysInstanced&&s.length===1&&Go(s[0]),this.identityOnly||this.ensureInstancedPipelines(),s.length>this.occurrenceCapacity&&(this.occurrenceBuffer?.destroy?.(),this.listBuffer?.destroy?.(),this.occurrenceCapacity=Math.max(s.length,this.occurrenceCapacity*2),this.occurrenceBuffer=this.createOccurrenceBuffer(this.occurrenceCapacity),this.listBuffer=this.createListBuffer(this.occurrenceCapacity),this.cull&&(this.cull.lods.destroy(),this.cull.lods=this.createLodBuffer(this.occurrenceCapacity)),this.rebindAll()),s.length&&this.device.queue.writeBuffer(this.occurrenceBuffer,0,oa(s,n,a)),this.cull&&this.device.queue.writeBuffer(this.cull.lods,0,new Uint32Array(this.occurrenceCapacity).fill(ca)),this.selectedOccurrence>=s.length&&(this.selectedOccurrence=-1),this.bundleCache.clear(),this.invalidate()}setOccurrenceHiddenLayers(e){this.occurrenceHiddenLayers=this.occurrenceMatrices.map((s,r)=>[...e?.[r]||[]].map(Number)),this.writeOccurrenceRecords()}setOccurrenceExplode(e){this.occurrenceExplode=this.occurrenceMatrices.map((s,r)=>e?.[r]?[...e[r]].map(Number):null),this.writeOccurrenceRecords()}writeOccurrenceRecords(){this.occurrenceMatrices.length&&this.device.queue.writeBuffer(this.occurrenceBuffer,0,oa(this.occurrenceMatrices,this.occurrenceHiddenLayers,this.occurrenceExplode)),this.invalidate()}setInnerCopperMode(e){this.setInnerCopperAtFull(!1),this.innerCopperMode!==e&&(this.innerCopperMode=e,this.invalidate())}setInnerCopperAtFull(e){if(this.innerCopperAtFull!==e){this.innerCopperAtFull=e;for(let s of this.entries)s.innerCopper&&(s.drawClass=Bf(s,e),this.setSlot(s.slot,s.indexCount,s.drawClass));this.invalidate()}}setBoardBounds(e){this.boardBounds=e?[...e]:null,this.invalidate()}setLodThresholds(e){this.lodThresholds=la({...this.lodThresholds,...e}),this.invalidate()}setAnalytic(e){this.analytic&&this.analytic!==e&&this.analytic.destroy(),this.analytic=e||null,this.bundleCache.clear(),this.invalidate()}analyticView(e){if(!this.alwaysInstanced||this.occurrenceMatrices.length!==1)return e;let s=this.occurrenceMatrices[0];return Go(s)?e:yt(e,s)}setLodOverride(e){this.lodOverride=e==null?null:Number(e),this.invalidate()}createLodBuffer(e){return this.device.createBuffer({label:"occurrence-lods",size:e*Uint32Array.BYTES_PER_ELEMENT,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}createCull(){let e=this.device,s=this.shareFrom?.cull,r=i=>({visibility:GPUShaderStage.COMPUTE,buffer:{type:i}}),n=s?.layout||e.createBindGroupLayout({label:"cull",entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:"uniform"}},{binding:1,...r("read-only-storage")},{binding:2,...r("storage")},{binding:3,...r("storage")},{binding:4,...r("storage")},{binding:5,...r("storage")},{binding:6,...r("read-only-storage")}]}),a=s&&{layout:n,classify:s.classify,writeArgs:s.writeArgs};if(!a){let i=this.createShaderModule(fc,"cull"),o=e.createPipelineLayout({bindGroupLayouts:[n]});a={layout:n,classify:e.createComputePipeline({layout:o,compute:{module:i,entryPoint:"classify"}}),writeArgs:e.createComputePipeline({layout:o,compute:{module:i,entryPoint:"writeArgs"}})}}this.cull={...a,uniform:e.createBuffer({label:"cull-params",size:192,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),lods:this.createLodBuffer(this.occurrenceCapacity),counters:e.createBuffer({label:"cull-counters",size:16,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST}),readback:e.createBuffer({label:"cull-readback",size:16,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),scratch:new ArrayBuffer(192),reading:!1,readAt:0,bindGroup:null},e.queue.writeBuffer(this.cull.lods,0,new Uint32Array(this.occurrenceCapacity).fill(ca)),this.cull.bindGroup=this.makeCullBindGroup()}makeCullBindGroup(){return this.device.createBindGroup({layout:this.cull.layout,entries:[{binding:0,resource:{buffer:this.cull.uniform}},{binding:1,resource:{buffer:this.occurrenceBuffer}},{binding:2,resource:{buffer:this.cull.lods}},{binding:3,resource:{buffer:this.listBuffer}},{binding:4,resource:{buffer:this.cull.counters}},{binding:5,resource:{buffer:this.argsBuffer}},{binding:6,resource:{buffer:this.classesBuffer}}]})}createBox(){let e=[[[1,0,0],[[1,0,0],[1,1,0],[1,1,1],[1,0,1]]],[[-1,0,0],[[0,0,0],[0,0,1],[0,1,1],[0,1,0]]],[[0,1,0],[[0,1,0],[0,1,1],[1,1,1],[1,1,0]]],[[0,-1,0],[[0,0,0],[1,0,0],[1,0,1],[0,0,1]]],[[0,0,1],[[0,0,1],[1,0,1],[1,1,1],[0,1,1]]],[[0,0,-1],[[0,0,0],[0,1,0],[1,1,0],[1,0,0]]]],s=[],r=[];e.forEach(([l,d],f)=>{for(let g of d)s.push(...g,...l);let h=f*4;r.push(h,h+1,h+2,h,h+2,h+3)});let n=new Float32Array(s),a=new Uint16Array(r),i=this.device.createBuffer({label:"box-vertices",size:n.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),o=this.device.createBuffer({label:"box-indices",size:a.byteLength,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST});this.device.queue.writeBuffer(i,0,n),this.device.queue.writeBuffer(o,0,a);let c=this.device.createBuffer({size:It,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});this.box={vertexBuffer:i,indexBuffer:o,indexCount:a.length,drawBuffer:c,bindGroup:this.makeBindGroup(c),scratch:new Float32Array(It/4)},this.setSlot(1,a.length,3)}writeBoxDraw(){let e=this.box.scratch,[s,r,n,a,i,o]=this.boardBounds;e.fill(0),e.set(this.boxColor,0),e.set([a-s,i-r,o-n,0],4),e.set([s,r,n,0],8),this.device.queue.writeBuffer(this.box.drawBuffer,0,e)}encodeCull(e,s){let r=this.cull,n=new Float32Array(r.scratch),a=new Uint32Array(r.scratch);n.fill(0),da(s.matrix).forEach((u,m)=>n.set(u,m*4));let i=s.lod;i&&n.set([...i.eye,i.orthographic?0:1],24);let o=this.boardBounds||[-1e6,-1e6,-1e6,1e6,1e6,1e6];n.set([o[0],o[1],o[2],0,o[3],o[4],o[5],0],28);let{fullPx:c,boardPx:l,boxPx:d,keep:f}=this.lodThresholds;n.set([i?.pixelScale||0,c,d,f],36);let h=this.lodOverride!=null?this.lodOverride+1:!i||!this.boardBounds?ps+1:0;a.set([this.occurrenceMatrices.length,this.selectedOccurrence+1,h,this.nextSlot],40),a[44]=this.barrels?.instanceCount||0,n[45]=l,this.device.queue.writeBuffer(r.uniform,0,r.scratch),e.clearBuffer(r.counters);let g=e.beginComputePass({label:"cull"});g.setBindGroup(0,r.bindGroup),g.setPipeline(r.classify),g.dispatchWorkgroups(Math.ceil(this.occurrenceMatrices.length/64)),g.setPipeline(r.writeArgs),g.dispatchWorkgroups(Math.ceil(this.nextSlot/64)),g.end();let b=performance.now();return!r.reading&&b-r.readAt>250?(e.copyBufferToBuffer(r.counters,0,r.readback,0,16),r.readAt=b,!0):!1}readCullCounts(){let e=this.cull;e.reading=!0;let s=this.occurrenceMatrices.length;e.readback.mapAsync(GPUMapMode.READ).then(()=>{let[r,n,a,i]=new Uint32Array(e.readback.getMappedRange().slice(0));e.readback.unmap(),this.cullCounts={full:r,board:n-r,body:a-n,box:i,culled:Math.max(0,s-a-i)}}).catch(()=>{}).finally(()=>{e.reading=!1})}countFor(e){if(this.identityOnly)return e===2?this.barrels?.instanceCount||0:e===3?0:1;let{full:s,board:r,body:n,box:a}=this.cullCounts;return e===5?s+r+n:e===0?s+r:e===1?s:e===2?(s+r)*(this.barrels?.instanceCount||0):a}gpuMemoryBytes(){let e=0;for(let s of this.entries)e+=(s.vertexAllocation?.size||0)+(s.indexAllocation?.size||0);this.shareFrom||(e+=this.arenaSlackBytes());for(let s of[this.barrels?.vertexBuffer,this.barrels?.indexBuffer,this.barrels?.instanceBuffer,this.barrelRecordBuffer,this.occurrenceBuffer,this.listBuffer,this.argsBuffer,this.classesBuffer,this.featureMaskBuffer,this.netMaskBuffer,this.cull?.lods])e+=s?.size||0;return e+=this.analytic?.gpuMemoryBytes()||0,e+=this.meshOverlay?.gpuMemoryBytes()||0,e+=this.impostor?.gpuMemoryBytes()||0,e+=this.componentProxy?.gpuMemoryBytes()||0,e+=this.canvas.width*this.canvas.height*12,e+=this.highlightPass?.gpuMemoryBytes()||0,e}gpuMemoryBreakdown(){let e={},s=0,r=0;for(let l of this.entries){let d=l.vertexAllocation?.size||0,f=l.indexAllocation?.size||0;s+=d,r+=f;let h=l.kind==="copper"?`copper:${l.layerId??"?"}`:l.boardRole?`${l.kind}:${l.boardRole}`:l.kind||"other";e[h]=(e[h]||0)+d+f}let n=[this.barrels?.vertexBuffer,this.barrels?.indexBuffer,this.barrels?.instanceBuffer,this.barrelRecordBuffer].reduce((l,d)=>l+(d?.size||0),0),a=[this.occurrenceBuffer,this.listBuffer,this.argsBuffer,this.classesBuffer,this.featureMaskBuffer,this.netMaskBuffer,this.cull?.lods].reduce((l,d)=>l+(d?.size||0),0),i=this.shareFrom?null:this.arenaStats(),o=this.analytic?.gpuMemoryBytes()||0,c=this.meshOverlay?.gpuMemoryBytes()||0;return{vertex:s,index:r,geometry:e,barrels:n,occurrences:a,analytic:o,mesh:c,targets:this.canvas.width*this.canvas.height*12,entries:this.entries.length,arena:i}}ensureInstancedPipelines(){if(!this.instancedPipelines){if(this.shareFrom){this.shareFrom.ensureInstancedPipelines(),this.instancedPipelines=this.shareFrom.instancedPipelines,this.createBox(),this.createCull();return}this.instancedPipelines=this.makePipelineSet(!0,[]),this.createBox(),this.createCull()}}makePipelineSet(e,s,r=this.sampleCount){let n=this.activeSampleCount;this.activeSampleCount=r;try{let a=this.pipelineLayout,i=qo(s),o=h=>xa(h,e,s),c=i?`+${i}`:"",l=r!==this.sampleCount?`-s${r}`:"",d=`${e?"-instanced":""}${c}${l}`,f={...this.makeMainPipelines(o("main"),d),pick:this.makePipeline(a,o("pick"),Is,this.vertexBuffers,`pick${d}`),barrel:this.makeBarrelPipeline(a,o("barrel"),this.format,`barrel${d}`,!e),barrelPick:this.makeBarrelPipeline(a,o("barrelPick"),Is,`barrel-pick${d}`,!e)};return e&&(f.box=this.makePipeline(a,o("box"),this.format,Rf,`box${c}${l}`),f.boxPick=this.makePipeline(a,o("boxPick"),Is,Rf,`box-pick${c}${l}`)),this.pipelineSetKinds.set(f,{instanced:e,features:Fr(s),key:i,sampleCount:r}),f}finally{this.activeSampleCount=n}}setShaderFeatures(e=[]){let s=Fr(e),r=qo(s);r!==this.shaderFeatureKey&&(this.shaderFeatures=s,this.shaderFeatureKey=r,this.bundleCache.clear(),this.invalidate())}pipelinesFor(e,s=this.activeSampleCount||this.sampleCount){let r=this.shareFrom||this;if(e&&this.ensureInstancedPipelines(),s===r.sampleCount){if(!this.shaderFeatureKey)return e?r.instancedPipelines:r.singlePipelines;let i=`${e?"instanced":"single"}|${this.shaderFeatureKey}`,o=r.featurePipelineSets.get(i);return o||(o=r.makePipelineSet(e,this.shaderFeatures,s),r.featurePipelineSets.set(i,o)),o}let n=`${e?"instanced":"single"}|${this.shaderFeatureKey}|s${s}`,a=r.featurePipelineSets.get(n);return a||(a=r.makePipelineSet(e,this.shaderFeatures,s),r.featurePipelineSets.set(n,a)),a}drawSet(e=this.activeSampleCount||this.sampleCount){return this.identityOnly?{pipelines:this.pipelinesFor(!1,e),indirect:!1,barrelInstances:this.barrels?.instanceCount||0}:{pipelines:this.pipelinesFor(!0,e),indirect:!0,barrelInstances:0}}drawEntry(e,s,r){e.setBindGroup(0,s.bindGroup);let n=s.vertexAllocation,a=s.indexAllocation;e.setVertexBuffer(0,n.buffer,n.offset,n.size),e.setIndexBuffer(a.buffer,s.indexFormat,a.offset,a.size),r?e.drawIndexedIndirect(this.argsBuffer,s.slot*20):e.drawIndexed(s.indexCount,s.placementCount||1)}drawBarrels(e,s,r,n){e.setPipeline(s),e.setBindGroup(0,this.barrels.bindGroup),e.setVertexBuffer(0,this.barrels.vertexBuffer),e.setVertexBuffer(1,this.barrels.instanceBuffer),e.setIndexBuffer(this.barrels.indexBuffer,"uint16"),r?e.drawIndexedIndirect(this.argsBuffer,0):e.drawIndexed(this.barrels.indexCount,n)}drawBox(e,s){!this.box||!this.boardBounds||(this.writeBoxDraw(),e.setPipeline(s),e.setBindGroup(0,this.box.bindGroup),e.setVertexBuffer(0,this.box.vertexBuffer),e.setIndexBuffer(this.box.indexBuffer,"uint16"),e.drawIndexedIndirect(this.argsBuffer,20))}createNetMaskBuffer(e){return this.device.createBuffer({label:"net-emphasis-mask",size:e*Uint32Array.BYTES_PER_ELEMENT,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}uploadNetMask(){let e;if(this.occurrenceEmphasis&&!this.identityOnly){let r=Rd(this.occurrenceEmphasis);this.emphasisStride=r.stride,e=r.data}else this.emphasisStride=0,e=Td(this.emphasizedNetIds,this.netMaskCapacity,Ir,this.netColorSlots);if(e.length>this.netMaskCapacity){this.netMaskBuffer?.destroy?.();let r=this.netMaskCapacity;for(;r<e.length;)r*=2;this.netMaskCapacity=r,this.netMaskBuffer=this.createNetMaskBuffer(r),this.rebindAll()}let s=new Uint32Array(this.netMaskCapacity);s.set(e),this.device.queue.writeBuffer(this.netMaskBuffer,0,s)}setOccurrenceEmphasis(e,{dimCopper:s=!1}={}){let r=Array.isArray(e)&&e.some(n=>n&&n.size);this.occurrenceEmphasis=r?e.map(n=>n&&n.size?new Map(n):null):null,this.dimCopper=!!s,this.uploadNetMask(),this.invalidate()}get netHighlightActive(){return!!(this.emphasizedNetIds.size||this.occurrenceEmphasis||this.dimCopper)}setEmphasizedNetIds(e){this.emphasizedNetIds=Ar(e),this.netColorSlots=Ad(this.netColorSlots||new Map,this.emphasizedNetIds),this.occurrenceEmphasis=null;let s=Ed(this.emphasizedNetIds,this.netMaskCapacity);s!==this.netMaskCapacity&&(this.netMaskBuffer?.destroy?.(),this.netMaskCapacity=s,this.netMaskBuffer=this.createNetMaskBuffer(s),this.rebindAll()),this.uploadNetMask(),this.invalidate()}rebindAll(){for(let e of this.entries)e.bindGroup=this.makeBindGroup(this.drawSlotBuffer,e.drawSlot*It);this.barrels&&(this.barrels.bindGroup=this.makeBindGroup(this.barrels.drawBuffer)),this.box&&(this.box.bindGroup=this.makeBindGroup(this.box.drawBuffer)),this.cull&&(this.cull.bindGroup=this.makeCullBindGroup()),this.bundleCache.clear()}createFeatureMaskBuffer(e){return this.device.createBuffer({label:"feature-visibility-mask",size:e*Uint32Array.BYTES_PER_ELEMENT,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}createDrawSlotBuffer(e){return this.device.createBuffer({label:"draw-uniforms",size:e*It,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})}allocateDrawSlot(){if(this.freeDrawSlots.length)return this.freeDrawSlots.pop();if(this.nextDrawSlot>=this.drawSlotCapacity){let e=this.drawSlotCapacity*2,s=new Float32Array(e*Hs);s.set(this.drawStaging),this.drawSlotBuffer.destroy?.(),this.drawSlotCapacity=e,this.drawSlotBuffer=this.createDrawSlotBuffer(e),this.drawStaging=s,this.drawStagingU32=new Uint32Array(s.buffer),this.rebindAll()}return this.nextDrawSlot++}flushDraws(e){if(!e.length)return;let s=1/0,r=-1;for(let n of e)s=Math.min(s,n.drawSlot),r=Math.max(r,n.drawSlot);this.device.queue.writeBuffer(this.drawSlotBuffer,s*It,this.drawStaging,s*Hs,(r-s+1)*Hs)}invalidate(){this.version+=1,this.drawStateCache=null}setBarrelColor(e){this.barrelColor=[...e],this.invalidate()}makeBindGroup(e,s=0){return this.device.createBindGroup({layout:this.bindGroupLayout,entries:[{binding:0,resource:{buffer:this.globalBuffer}},{binding:1,resource:{buffer:e,offset:s,size:It}},{binding:2,resource:{buffer:this.layerOffsetBuffer}},{binding:3,resource:{buffer:this.featureMaskBuffer}},{binding:4,resource:{buffer:this.netMaskBuffer}},{binding:5,resource:{buffer:this.occurrenceBuffer}},{binding:6,resource:{buffer:this.barrelRecordBuffer}},{binding:7,resource:{buffer:this.listBuffer}},{binding:8,resource:{buffer:this.placementBuffer}}]})}uploadFeatureMask(){let e=bf(this.hiddenFeatureIds,this.featureMaskCapacity);this.device.queue.writeBuffer(this.featureMaskBuffer,0,e)}setHiddenFeatureIds(e){this.hiddenFeatureIds=ha(e);let s=pf(this.hiddenFeatureIds,this.featureMaskCapacity);s!==this.featureMaskCapacity&&(this.featureMaskBuffer?.destroy?.(),this.featureMaskCapacity=s,this.featureMaskBuffer=this.createFeatureMaskBuffer(s),this.rebindAll()),this.uploadFeatureMask(),this.bundleCache.clear(),this.invalidate()}depthStencilState(e=null,s=!0){let r={format:this.depthFormat,depthWriteEnabled:s,depthCompare:"greater"};return this.stencil&&e&&(r.stencilFront=e,r.stencilBack=e),r}makePipeline(e,s,r,n,a,i={}){let o=this.createShaderModule(s,a);return this.device.createRenderPipeline({layout:e,vertex:{module:o,entryPoint:"vs",buffers:n},fragment:{module:o,entryPoint:"fs",...i.constants?{constants:i.constants}:{},targets:[{format:r,blend:r===Is||i.blend===!1?void 0:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"triangle-list",cullMode:i.cullMode??"none"},depthStencil:this.depthStencilState(i.stencil,i.depthWrite??!0),multisample:{count:this.samplesFor(r)}})}makeBarrelPipeline(e,s,r,n,a=!0){let i=this.createShaderModule(s,n);return this.device.createRenderPipeline({layout:e,vertex:{module:i,entryPoint:"vs",buffers:[{arrayStride:28,attributes:[{shaderLocation:0,offset:0,format:"float32x3"},{shaderLocation:1,offset:12,format:"float32x3"},{shaderLocation:2,offset:24,format:"float32"}]},...a?[mf]:[]]},fragment:{module:i,entryPoint:"fs",targets:[{format:r,blend:void 0}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:this.depthStencilState(),multisample:{count:this.samplesFor(r)}})}samplesFor(e){return e===Is?1:this.activeSampleCount||this.sampleCount}createShaderModule(e,s){let r=this.device.createShaderModule({label:`pcb-${s}`,code:e});return typeof r.getCompilationInfo=="function"&&r.getCompilationInfo().then(n=>{let a=[...n.messages||[]];if(a.length){console.groupCollapsed(`WebGPU shader compilation info: pcb-${s}`);for(let i of a)console[i.type==="error"?"error":"warn"](`${i.type} ${i.lineNum}:${i.linePos} ${i.message}`);console.groupEnd()}}),r}resize(){let e=Math.min(devicePixelRatio||1,2),s=Math.max(1,Math.floor(this.canvas.clientWidth*e)),r=Math.max(1,Math.floor(this.canvas.clientHeight*e));if(this.canvas.width===s&&this.canvas.height===r)return;this.canvas.width=s,this.canvas.height=r,this.depth?.destroy(),this.colorTarget?.destroy(),this.pickDepth?.destroy(),this.pickTexture?.destroy();let n=this.sampleCount;this.depth=this.device.createTexture({label:"depth",size:[s,r],format:this.depthFormat,sampleCount:n,usage:GPUTextureUsage.RENDER_ATTACHMENT}),this.depthView=this.depth.createView(),this.colorTarget=n>1?this.device.createTexture({label:"color-msaa",size:[s,r],format:this.format,sampleCount:n,usage:GPUTextureUsage.RENDER_ATTACHMENT}):null,this.colorTargetView=this.colorTarget?this.colorTarget.createView():null,this.pickDepth=n>1?this.device.createTexture({label:"pick-depth",size:[s,r],format:this.depthFormat,usage:GPUTextureUsage.RENDER_ATTACHMENT}):this.depth,this.pickDepthView=n>1?this.pickDepth.createView():this.depthView,this.pickTexture=this.device.createTexture({size:[s,r],format:Is,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC}),this.pickTextureView=this.pickTexture.createView()}addPrimitive(e,s){let r=e.position.length/3,n=new ArrayBuffer(r*ac),a=new Uint32Array(n),i=new Uint16Array(n),o=new Int8Array(n),c=E1(e.position);for(let y=0;y<r;y+=1){let v=y*5,x=y*3;T1(i,v*2,e.position,x,c),A1(o,(v+2)*4,e.normal,x),a[v+3]=e.netId[y]||0,a[v+4]=e.objectFeatureId[y]||0}let l=this.arenas(),d=l.vertex.alloc(n.byteLength);l.vertex.write(d,n);let{indices:f,format:h}=I1(e.indices,r),g=l.index.alloc(f.byteLength);l.index.write(g,f);let b=this.allocateDrawSlot(),u=this.makeBindGroup(this.drawSlotBuffer,b*It),m=Bf(s,this.innerCopperAtFull),p={...s,drawClass:m,slot:this.allocSlot(e.indices.length,s.placements?w1|s.placements<<3:m),placementCount:s.placements||0,placementBase:0,bounds:e.bounds||s.bounds||null,id:this.nextEntryId++,vertexAllocation:d,indexAllocation:g,quantMin:c.min,quantSize:c.size,indexFormat:h,indexCount:e.indices.length,drawSlot:b,bindGroup:u};return this.entries.push(p),this.bundleCache.clear(),this.invalidate(),p}arenas(){let e=this.shareFrom||this;return e.geometryArenas??={vertex:new Pr(e.device,GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST,"geometry-vertices"),index:new Pr(e.device,GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST,"geometry-indices")},e.geometryArenas}arenaSlackBytes(){let e=this.geometryArenas;return e?e.vertex.reservedBytes()-e.vertex.usedBytes+e.index.reservedBytes()-e.index.usedBytes:0}arenaStats(){let e=this.geometryArenas;if(!e)return{chunks:0,reserved:0,used:0};let s=r=>r.chunks.reduce((n,a)=>n+a.free.filter(i=>i.offset+i.size<a.size).reduce((i,o)=>i+o.size,0),0);return{chunks:e.vertex.chunks.length+e.index.chunks.length,reserved:e.vertex.reservedBytes()+e.index.reservedBytes(),used:e.vertex.usedBytes+e.index.usedBytes,holes:s(e.vertex)+s(e.index)}}ghostPipeline(e,s){let r=this.componentPipelines(e),n=s?"ghost":"bakedGhost";if(!r[n]){let a=this.shareFrom||this,{instanced:i,features:o,key:c,sampleCount:l=a.sampleCount}=a.pipelineSetKinds.get(e),d=a.activeSampleCount;a.activeSampleCount=l;try{r[n]=a.makePipeline(a.pipelineLayout,xa(s?"component":"main",i,o),a.format,a.vertexBuffers,`${s?"component":"baked"}-ghost${i?"-instanced":""}${c?`+${c}`:""}${l!==a.sampleCount?`-s${l}`:""}`,{stencil:rc,depthWrite:!1})}finally{a.activeSampleCount=d}}return r[n]}componentPipelines(e){let s=this.shareFrom||this,r=s.componentPipelineSets.get(e);if(!r){let{instanced:n,features:a,key:i,sampleCount:o=s.sampleCount}=s.pipelineSetKinds.get(e),c=s.pipelineLayout,l=s.vertexBuffers,d=xa("component",n,a),f=xa("componentPick",n,a),h=`${n?"-instanced":""}${i?`+${i}`:""}${o!==s.sampleCount?`-s${o}`:""}`,g=s.activeSampleCount;s.activeSampleCount=o;try{r={main:s.makePipeline(c,d,s.format,l,`component${h}`,{stencil:rc,blend:!1}),blend:s.makePipeline(c,d,s.format,l,`component-blend${h}`),pick:s.makePipeline(c,f,Is,l,`component-pick${h}`)}}finally{s.activeSampleCount=g}s.componentPipelineSets.set(e,r)}return r}addInstancedPrimitives(e){let s=e.map(({primitive:r,placements:n,metadata:a})=>{let i=this.addPrimitive(r,{...a,placements:n.length});return i.placementRecords=n,i});return this.writePlacements(),s}writePlacements(){let e=this.entries.filter(o=>o.placementRecords),s=e.reduce((o,c)=>o+c.placementRecords.length,0),r=new ArrayBuffer(Math.max(1,s)*nc),n=new Float32Array(r),a=new Uint32Array(r),i=0;for(let o of e){o.placementBase=i;for(let c of o.placementRecords){let l=i*(nc/4);n.set(c.rows,l),a[l+12]=c.featureId||0,i+=1}}this.placementBuffer.size<r.byteLength&&(this.placementBuffer.destroy?.(),this.placementBuffer=this.device.createBuffer({label:"component-placements",size:r.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.rebindAll()),this.device.queue.writeBuffer(this.placementBuffer,0,r),this.invalidate()}removeEntries(e){if(!e?.length)return;let s=new Set(e.map(r=>r.id));for(let r of e){let n=this.arenas();r.vertexAllocation&&n.vertex.free(r.vertexAllocation),r.indexAllocation&&n.index.free(r.indexAllocation),this.freeDrawSlots.push(r.drawSlot),r.slot!=null&&(this.setSlot(r.slot,0,4),this.freeSlots.push(r.slot))}this.entries=this.entries.filter(r=>!s.has(r.id)),e.some(r=>r.placementRecords)&&this.writePlacements(),this.bundleCache.clear(),this.invalidate()}prewarmInteractive(){let e=this.shareFrom||this;if(e._interactivePrewarmed||e.sampleCount<=1||e.disposed)return;e._interactivePrewarmed=!0;let s=()=>{if(!e.disposed)try{e.pipelinesFor(!1,1)}catch{}};typeof requestIdleCallback=="function"?requestIdleCallback(s,{timeout:250}):setTimeout(s,16)}singleOccurrenceLod(e){if(this.lodOverride!=null)return this._cpuLod=this.lodOverride;if(!e?.lod||!this.boardBounds)return this._cpuLod=ps;if(this.selectedOccurrence===0)return this._cpuLod=ps;let s=this.occurrenceMatrices[0],r=s?ut(s,this.boardBounds):this.boardBounds;if(!r)return this._cpuLod=ps;let n=(r[0]+r[3])*.5,a=(r[1]+r[4])*.5,i=(r[2]+r[5])*.5,o=Math.hypot(r[3]-r[0],r[4]-r[1],r[5]-r[2])*.5,{eye:c,orthographic:l,pixelScale:d}=e.lod,f=l?1:Math.max(Math.hypot(n-c[0],a-c[1],i-c[2]),1e-6),h=o*(d||0)/f;return this._cpuLod=nf(this._cpuLod,h,this.lodThresholds),this._cpuLod}setComponentProxies(e){if(!e?.length){this.componentProxy?.dispose(),this.componentProxy=null;return}this.componentProxy??=new sa(this),this.componentProxy.setBoxes(e)}ensureBoardImpostor(e,s){return!this.analytic||!this.boardBounds||!this.stencil||this.impostor?.ready&&this.impostor.key===s?!1:(this.impostor??=new ua(this),this.impostor.bake(e,s))}dispose(){this.disposed=!0,this.impostor?.dispose(),this.impostor=null,this.componentProxy?.dispose(),this.componentProxy=null,this.highlightPass?.dispose(),this.highlightPass=null,this.meshOverlay?.destroy(),this.meshOverlay=null,this.removeEntries(this.entries),this.shareFrom||(this.geometryArenas?.vertex.destroy(),this.geometryArenas?.index.destroy(),this.geometryArenas=null),this.barrels&&(this.barrels.vertexBuffer?.destroy?.(),this.barrels.indexBuffer?.destroy?.(),this.barrels.instanceBuffer?.destroy?.(),this.barrels.drawBuffer?.destroy?.(),this.barrels=null),this.depth?.destroy(),this.colorTarget?.destroy(),this.pickDepth!==this.depth&&this.pickDepth?.destroy(),this.insetColor?.texture.destroy(),this.pickTexture?.destroy(),this.featureMaskBuffer?.destroy?.(),this.occurrenceBuffer?.destroy?.(),this.barrelRecordBuffer?.destroy?.(),this.listBuffer?.destroy?.(),this.argsBuffer?.destroy?.(),this.classesBuffer?.destroy?.();for(let e of[this.box?.vertexBuffer,this.box?.indexBuffer,this.box?.drawBuffer,this.cull?.uniform,this.cull?.lods,this.cull?.counters,this.cull?.readback])e?.destroy?.();this.box=null,this.cull=null,this.drawSlotBuffer?.destroy?.(),this.depth=null,this.depthView=null,this.colorTarget=null,this.colorTargetView=null,this.pickDepth=null,this.pickDepthView=null,this.insetColor=null,this.pickTexture=null,this.pickTextureView=null,this.featureMaskBuffer=null,this.drawStateCache=null,this.bundleCache.clear()}setBarrels(e){if(!e?.length)return;let s=Cf,r=[],n=[],a=(u,m,p)=>{let y=r.length/7;for(let v=0;v<s;v+=1){let x=Math.PI*2*(v+.5)/s,M=Math.cos(x),S=Math.sin(x),[T,A,_]=p(M,S);r.push(M,S,m,T,A,_,u)}return y},i=(u,m)=>{for(let p=0;p<s;p+=1){let y=(p+1)%s;n.push(u+p,u+y,m+y,u+p,m+y,m+p)}};for(let u of[0,1]){let m=u?(p,y)=>[-p,-y,0]:(p,y)=>[p,y,0];i(a(u,0,m),a(u,1,m))}for(let[u,m]of[[0,1],[1,-1]]){let p=()=>[0,0,m];i(a(0,u,p),a(2,u,p))}let o=new Float32Array(r),c=new Uint16Array(n),l=xf(e),d=this.device.createBuffer({size:o.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),f=this.device.createBuffer({size:c.byteLength,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST}),h=this.device.createBuffer({size:l.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});this.device.queue.writeBuffer(d,0,o),this.device.queue.writeBuffer(f,0,c),this.device.queue.writeBuffer(h,0,l);let g=wf(e);this.barrelRecordBuffer?.destroy?.(),this.barrelRecordBuffer=this.device.createBuffer({label:"barrel-records",size:g.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.device.queue.writeBuffer(this.barrelRecordBuffer,0,g);let b=this.device.createBuffer({size:It,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});this.barrels={records:e,vertexBuffer:d,indexBuffer:f,instanceBuffer:h,indexCount:c.length,instanceCount:e.length,drawBuffer:b,bindGroup:null},this.setSlot(0,c.length,2),this.rebindAll(),this.invalidate()}uploadLayerOffsetsIfChanged(e){if(!e)return;let s=!this.layerOffsetsUploaded,r=Math.min(256,e.length);if(!s){for(let n=0;n<r;n+=1)if(e[n]!==this.lastLayerOffsets[n]){s=!0;break}}if(s){this.lastLayerOffsets.fill(0);for(let n=0;n<r;n+=1)this.lastLayerOffsets[n]=e[n];this.layerOffsetsUploaded=!0,this.layerOffsetsVersion+=1,this.device.queue.writeBuffer(this.layerOffsetBuffer,0,e)}}render(e){let{panels:s,layerOffsets:r}=e;this.resize(),this.uploadLayerOffsetsIfChanged(r);let n=this.context.getCurrentTexture().createView(),a=0,i=0,o=this.identityOnly||e.xray&&this.analytic&&this.occurrenceMatrices.length===1,c=!!(e.highlight&&s.length===1&&!e.compareMode&&o),l=c&&!e.xray?e:{...e,selectionOutline:!1},d=!!(e.interactive&&this.sampleCount>1&&!e.compareMode&&s.length===1&&!this.meshOverlay?.shown&&!this.relief?.ready&&!this.analytic?.arrows&&(this.pickDepthView||this.pickDepth)),f=this.activeSampleCount;this.activeSampleCount=d?1:this.sampleCount;try{s.forEach((h,g)=>{let b=this.device.createCommandEncoder(),u=!this.identityOnly&&this.encodeCull(b,h),m=b.beginRenderPass({colorAttachments:[this.colorAttachment(n,g===0,g===s.length-1)],depthStencilAttachment:this.depthAttachment()}),p=Ma(h.viewport,this.canvas.width,this.canvas.height);m.setViewport(p.x,p.y,p.width,p.height,0,1),m.setScissorRect(p.x,p.y,p.width,p.height),this.analytic&&(this.analytic.viewport=p);let y=this.encodeDraws(m,h,l);a+=y.triangles,i+=y.draws,m.end(),this.device.queue.submit([b.finish()]),u&&this.readCullCounts()})}finally{this.activeSampleCount=f}this.frameStats={triangles:Math.round(a),draws:i},c?this.renderHighlight(e):this.highlightPass?.targets&&this.highlightPass.destroyTargets()}renderHighlight(e){let[s]=e.panels,{width:r,height:n}=this.canvas;this.highlightPass||=new ya(this);let a=this.highlightPass.ensure(r,n),i=Ma(s.viewport,r,n),o=this.canvas.clientWidth?r/this.canvas.clientWidth:1,c=Math.ceil(B1*o),l=this.highlightBox(e),d=e.xray?this.analyticView(s.matrix):!this.identityOnly&&this.occurrenceMatrices?.length===1?yt(s.matrix,this.occurrenceMatrices[0]):s.matrix,f=l===void 0?i:l&&O1(l,d,i,c);if(!f){this.frameStats.highlightDraws=0,this.frameStats.highlightPixels=0;return}let h=this.device.createCommandEncoder({label:"highlight"}),g={view:a.depthView,depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard"};this.stencil&&Object.assign(g,{stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"});let b=h.beginRenderPass({colorAttachments:[{view:a.idsView,clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:g});b.setViewport(i.x,i.y,i.width,i.height,0,1),b.setScissorRect(f.x,f.y,f.width,f.height),this.analytic&&(this.analytic.viewport=i);let u=this.encodeHighlightIds(b,s,e);b.end(),this.frameStats.highlightDraws=u+1,this.frameStats.highlightPixels=f.width*f.height;let m=e.xray?0:e.selectedFeatureId||0;this.highlightPass.write({width:r,height:n,ping:e.pingAge??99,scale:o,feature:m});let p=h.beginRenderPass({colorAttachments:[{view:this.context.getCurrentTexture().createView(),loadOp:"load",storeOp:"store"}]});p.setScissorRect(f.x,f.y,f.width,f.height),p.setPipeline(this.highlightPass.pipeline),p.setBindGroup(0,this.highlightPass.bindGroup(this.analytic?.netsBuffer,this.netMaskBuffer)),p.draw(3),p.end(),this.device.queue.submit([h.finish()])}litNets(e){let s=new Set(this.emphasizedNetIds);e&&s.add(Number(e));for(let r of this.occurrenceEmphasis||[])if(r)for(let n of r.keys())s.add(Number(n));return s}selectedEntries(e,s=null){return e?this.entries.filter(r=>r.kind==="component"&&(r.placementRecords?r.placementRecords.some(n=>n.featureId===e):!s||!r.bounds||N1(r.bounds,s))):[]}highlightBox(e){if(e.xray)return this.analytic?this.analytic.litExtent(this.litNets(e.activeNetId),e.layerOffsets):void 0;if(e.selectedBox)return e.selectedBox;let s=null;for(let r of this.selectedEntries(e.selectedFeatureId,null)){if(!r.placementRecords||!r.bounds)return;for(let n of r.placementRecords){if(n.featureId!==e.selectedFeatureId)continue;let a=C1(n.rows,r.bounds);s=s?[0,1,2].map(i=>Math.min(s[i],a[i])).concat([3,4,5].map(i=>Math.max(s[i],a[i]))):a}}return s}encodeHighlightIds(e,s,r){if(this.writeGlobals(s.matrix,r.activeNetId,s.layerId,r.time,r.selectedFeatureId),r.xray){if(!this.analytic)return 0;let o=s.layerId?new Set([s.layerId]):r.visibleLayers;return this.analytic.encodeInto(e,r.layerOffsets,o,!0,{matrix:this.analyticView(s.matrix),panelLayer:s.layerId,isolateNet:!0,showBoard:!1,onlySlices:this.analytic.litFacingSlices(this.litNets(r.activeNetId),o)})}let{pipelines:n,indirect:a}=this.drawSet(),i=this.selectedEntries(r.selectedFeatureId,r.selectedBox).filter(o=>this.visible(o,s.layerId,r.visibleLayers,r.showBoard,r.showComponents,r.componentOpacity,!1,r.visibleTileIds));for(let o of i)this.writeDraw(o,r.activeNetId,r.componentOpacity,r.boardOpacity,r.isolateNet,!1,null);this.flushDraws(i),this.drawStateCache=null;for(let o of i)e.setPipeline(o.placementCount?this.componentPipelines(n).pick:n.pick),this.drawEntry(e,o,a);return i.length}analyticFlatLayers(e){if(!this.analytic||!e.compareMode)return[];let s=[];for(let r of e.visibleLayers||[]){let n=this.analytic.layerZ(Number(r));n!==null&&s.push({layerId:Number(r),offset:e.compareOffsets?.get(r)||e.compareOffsets?.get(Number(r))||[0,0,0],z:n})}return s}encodeFlatLayers(e,s,r,n,a){let i=new Map(r.map(l=>[l.layerId,l])),o={matrix:s,flat:i,isolateNet:n,showBoard:!1},c=this.innerCopperMode;this.innerCopperMode="all";try{return this.analytic.encodeInto(e,k1,new Set(i.keys()),a,o)}finally{this.innerCopperMode=c}}renderInto(e,s,r){if(!this.identityOnly)throw new Error("renderInto: one-board renderer only");let n=this.device.createCommandEncoder({label:"inset"}),a={view:e.depthView,depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard"};this.stencil&&Object.assign(a,{stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"});let i=n.beginRenderPass({colorAttachments:[this.colorAttachment(e.colorView,!0,!0,this.insetColorView(e.width,e.height))],depthStencilAttachment:a}),o=Ma(s.viewport,e.width,e.height);i.setViewport(o.x,o.y,o.width,o.height,0,1),i.setScissorRect(o.x,o.y,o.width,o.height),this.analytic&&(this.analytic.viewport=o);let c=this.encodeDraws(i,s,r);return i.end(),this.device.queue.submit([n.finish()]),c}encodeDraws(e,s,{activeNetId:r,selectedFeatureId:n,time:a,visibleLayers:i,showBoard:o,showComponents:c,showPaste:l=!0,componentOpacity:d,boardOpacity:f,isolateNet:h,compareMode:g=!1,compareOffsets:b=new Map,layerAlphas:u=null,visibleTileIds:m=null,layerOffsets:p=null,xray:y=!1,xrayParts:v=null,selectionOutline:x=!1,interactive:M=!1,bodyOnly:S=!1}){let T=0,A=0,_=null;if(this.stencil&&e.setStencilReference(1),this.writeGlobals(s.matrix,r,s.layerId,a,x?0:n),this.relief?.ready&&!g)return{triangles:this.relief.vertexCount/3,draws:this.relief.encode(e,s.matrix)};let{pipelines:I,indirect:R,barrelInstances:N}=this.drawSet(),B=!l||!!(r||this.netHighlightActive),O=!!(y&&this.analytic&&!g),P=g||!!b?.size||!!u?.size,F=this.drawStateCache,K=(L,j)=>{if(!j)return L===null;if(!L||L.length!==j.size)return!1;for(let q=0;q<L.length;q+=1)if(!j.has(L[q]))return!1;return!0},$=!this.identityOnly&&this.occurrenceMatrices.length===1,W=this.identityOnly||$,J=$?this.singleOccurrenceLod(s):null,re=!!($&&c&&d>.001&&!y&&!g&&s.layerId===0&&this.componentProxy?.totalIndexCount&&(J===rf||J===Ko)),ee=!!(M&&W&&c&&d>.001&&!y&&!g&&s.layerId===0&&this.componentProxy?.passiveIndexCount&&!re),ae=!!(this.impostor?.ready&&this.analytic&&W&&!g&&!y&&!r&&!this.netHighlightActive&&!h&&!this.analytic.separated&&o&&f>=.999&&s.layerId===0&&!this.analytic.arrows&&!this.meshOverlay?.shown&&(S||M&&!this.identityOnly||J===Ko)),ue=!P&&F!==null&&F.version===this.version&&F.panelLayer===s.layerId&&F.showBoard===o&&F.showComponents===c&&F.hidePaste===B&&F.ghosting===O&&F.simplifyPassives===ee&&F.componentOpacity===d&&F.boardOpacity===f&&F.isolateNet===h&&K(F.visibleLayers,i)&&F.visibleTileIds===m&&F.xrayParts===v&&F.layerOffsetsVersion===this.layerOffsetsVersion&&F.indirect===R&&F.shaderFeatureKey===this.shaderFeatureKey&&F.sampleCount===(this.activeSampleCount||this.sampleCount),ce,be,Pe,Ne,C=null;if(ue)({visibleEntries:ce,ghostEntries:be,opaqueEntries:Pe,blendedEntries:Ne,opaqueBundle:C}=F);else{ce=this.entries.filter(j=>this.visible(j,s.layerId,i,o,c,d,g,m)&&!(ee&&j.kind==="component"&&j.componentTier==="passive")&&!(B&&j.boardRole==="paste")&&!(j.side&&this.hiddenBoardLayers?.has(`${j.boardRole}:${j.side}`))),be=O?ce.filter(j=>j.kind==="component"&&(!v||!j.placementRecords||j.placementRecords.some(q=>v.has(q.featureId)))):[];let L=j=>j.kind==="component"&&d<.999||j.kind==="board"&&j.boardRole!=="paste"&&f<.999||u!=null&&(u.get(j.layerId)??1)<.999;Pe=ce.filter(j=>!wa(j)&&!L(j)&&!(O&&j.kind==="component")).sort((j,q)=>+!!j.stencilMark-+!!q.stencilMark),Ne=ce.filter(j=>(wa(j)||L(j))&&!(O&&j.kind==="component")).sort((j,q)=>wa(j)-wa(q));for(let j of ce)this.writeDraw(j,r,d,f,h,g,b.get(j.layerId),u?.get(j.layerId)??1);this.flushDraws(ce),Pe.length>4&&typeof this.device.createRenderBundleEncoder=="function"&&(C=this.renderBundle(Pe,s.layerId)),P?this.drawStateCache=null:this.drawStateCache={version:this.version,panelLayer:s.layerId,showBoard:o,showComponents:c,hidePaste:B,ghosting:O,simplifyPassives:ee,componentOpacity:d,boardOpacity:f,isolateNet:h,visibleLayers:i?[...i]:null,visibleTileIds:m,xrayParts:v,layerOffsetsVersion:this.layerOffsetsVersion,indirect:R,shaderFeatureKey:this.shaderFeatureKey,sampleCount:this.activeSampleCount||this.sampleCount,visibleEntries:ce,ghostEntries:be,opaqueEntries:Pe,blendedEntries:Ne,opaqueBundle:C}}C?e.executeBundles([C]):this.drawEntries(e,Pe,I,R);for(let L of ce)T+=L.indexCount/3*this.countFor(L.drawClass)*(L.placementCount||1);if(A+=ce.length,this.analytic&&!g){let L=this.analyticView(s.matrix);_={matrix:L,showBoard:o,boardOpacity:f,hidePaste:B,isolateNet:h,panelLayer:s.layerId,assemblyOpacity:l?1:d,hiddenBoardLayers:this.hiddenBoardLayers,xray:y,litNets:y?this.litNets(r):null,interactive:!!M,bodyOnly:!!S},ae?(this.analytic.boundNetMask!==this.netMaskBuffer&&this.analytic.rebind(),this.analytic.context=_,this.analytic.writeView(L,p,_),A+=this.impostor.draw(e,L),T+=4,A+=this.analytic.encodeWalls(e,!1),this.stencil&&e.setStencilReference(1)):(A+=this.analytic.encodeInto(e,p,s.layerId?new Set([s.layerId]):i,!1,_),A+=this.analytic.encodeBarrels(e,p,L),A+=this.analytic.encodeArrows(e))}if(re||ee){let L=this.analyticView(s.matrix),j=!this.identityOnly&&this.occurrenceMatrices.length===1?If(this.occurrenceMatrices[0]):ka,q=this.componentProxy.draw(e,L,re?"all":"passive",{opacity:d,time:a,selectedFeatureId:x?0:n,lightDirection:j});T+=q.triangles,A+=q.draws}if(this.analytic&&g){let L=this.analyticFlatLayers({compareMode:g,visibleLayers:i,compareOffsets:b});L.length&&(A+=this.encodeFlatLayers(e,s.matrix,L,h,!1))}if(!g&&this.barrels&&!this.analytic?.hasBarrels()&&(s.layerId===0||i.has(s.layerId))&&(this.writeBarrelDraw(h),this.drawBarrels(e,I.barrel,R,N),T+=this.barrels.indexCount/3*this.countFor(2),A+=1),R&&!g&&(this.drawBox(e,I.box),T+=12*this.countFor(3),A+=1),_&&!ae&&(A+=this.analytic.encodeGhostBarrels(e),A+=this.analytic.encodeBlended(e,p,s.layerId?new Set([s.layerId]):i,_)),this.drawBlended(e,Ne,I,R),be.length)for(let L of be)e.setPipeline(this.ghostPipeline(I,!!L.placementCount)),this.drawEntry(e,L,R);if(y&&_&&(A+=this.analytic.encodeNetOnTop(e,p,s.layerId?new Set([s.layerId]):i,_)),this.meshOverlay?.shown&&!g){let L=this.meshOverlay.encode(e,this.analyticView(s.matrix),p,s.layerId?new Set([s.layerId]):i);T+=L.triangles,A+=L.draws}return{triangles:T,draws:A}}colorAttachment(e,s=!0,r=!0,n=this.colorTargetView||this.colorTarget?.createView()){let a={view:e,clearValue:{r:.91,g:.93,b:.94,a:1},loadOp:s?"clear":"load",storeOp:"store"};return(this.activeSampleCount||this.sampleCount)===1?a:{...a,view:n,resolveTarget:e,storeOp:r?"discard":"store"}}insetColorView(e,s){if(this.sampleCount!==1){if(this.insetColor?.width!==e||this.insetColor?.height!==s){this.insetColor?.texture.destroy();let r=this.device.createTexture({label:"inset-msaa",size:[e,s],format:this.format,sampleCount:this.sampleCount,usage:GPUTextureUsage.RENDER_ATTACHMENT});this.insetColor={texture:r,view:r.createView(),width:e,height:s}}return this.insetColor.view}}depthAttachment(e=!1){let n={view:e||(this.activeSampleCount||this.sampleCount)===1?this.pickDepthView||this.pickDepth?.createView()||this.depthView||this.depth.createView():this.depthView||this.depth.createView(),depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard"};return this.stencil&&Object.assign(n,{stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"}),n}drawEntries(e,s,r,n){let a=null;for(let i of s){let o=i.placementCount?this.componentPipelines(r).main:i.stencilMark?r.mark:r.main;o!==a&&(e.setPipeline(o),a=o),this.drawEntry(e,i,n)}}drawBlended(e,s,r,n){for(let a of s)if(a.boardRole==="soldermask"&&a.kind==="board")e.setPipeline(r.mask),this.drawEntry(e,a,n),r.maskCovered&&(e.setPipeline(r.maskCovered),this.drawEntry(e,a,n));else{let i=a.translucent?r.translucent??r.blend:r.blend;e.setPipeline(a.placementCount?this.componentPipelines(r).blend:i),this.drawEntry(e,a,n)}}setPlaceholdersVisible(e){this.showPlaceholders=!!e,this.invalidate()}setHiddenBoardLayers(e){this.hiddenBoardLayers=new Set(e||[]),this.invalidate()}visible(e,s,r,n,a,i,o=!1,c=null){return e.placeholder&&!this.showPlaceholders?!1:o?e.kind==="copper"&&r.has(e.layerId):e.kind==="copper"&&this.analytic?.coversLayer(e.layerId)||e.kind==="board"&&this.analytic?.coversRole(e.boardRole)||e.kind==="board"&&e.boardRole==="pad"||e.kind==="copper"&&c&&!c.has(e.tileId)||e.innerCopper&&this.innerCopperMode==="none"?!1:e.boardRole==="paste"?s===0&&r.has(e.layerId):e.kind==="board"?s===0&&n:e.kind==="component"?s===0&&a&&i>.001:s?e.layerId===s:r.has(e.layerId)}writeGlobals(e,s,r,n,a=0){let i=this.globalScratch,o=this.globalScratchF32;o.fill(0),o.set(e,0);let c=this.globalScratchView;if(c.setUint32(64,s||0,!0),c.setUint32(68,r||0,!0),c.setFloat32(72,n,!0),c.setFloat32(76,s||this.netHighlightActive?1:0,!0),c.setUint32(80,a||0,!0),c.setUint32(84,this.selectedOccurrence>=0?this.selectedOccurrence+1+this.occurrenceBase:0,!0),c.setUint32(88,this.occurrenceBase,!0),c.setUint32(92,this.emphasisStride,!0),o.set(ka,24),this.device.queue.writeBuffer(this.globalBuffer,0,i),this.analyticGlobalBuffer&&this.analytic){let l=this.occurrenceMatrices.length===1?this.occurrenceMatrices[0]:null;o.set(this.analyticView(e),0),o.set(l?If(l):ka,24),this.device.queue.writeBuffer(this.analyticGlobalBuffer,0,i)}}writeDraw(e,s,r,n=1,a=!1,i=!1,o=null,c=1){let l=e.drawSlot*Hs,d=this.drawStaging;d.fill(0,l,l+Hs);let f=e.color||e.material.baseColor;d[l]=f[0],d[l+1]=f[1],d[l+2]=f[2],d[l+3]=f.length>3?f[3]:1,d[l+4]=e.material.metallic||0,d[l+5]=e.material.roughness??.72,d[l+6]=e.opacityScale!=null?r:0,d[l+7]=S1[e.drawClass]??1;let h=R1(e);d[l+8]=o?.[0]||0,d[l+9]=o?.[1]||0,d[l+10]=(i?-(e.baseZ||0):e.layerOffset||0)+h,d[l+11]=e.kind==="copper"||e.boardRole==="paste"?Number(e.layerId||0)+1:0;let g=Number.isFinite(f?.[3])?f[3]:1,b=e.kind==="component"?r*(e.opacityScale??1):e.kind==="board"&&e.boardRole!=="paste"?n*_1(e,g):c,u=e.kind==="copper"?1:e.kind==="component"?2:0,m=a?1:e.innerCopper&&this.innerCopperMode==="lit"?2:0;if(d[l+12]=u,d[l+13]=b,d[l+14]=m,d[l+15]=i?1:0,e.placementCount){let v=this.drawStagingU32;v[l+16]=e.placementBase,v[l+17]=e.placementCount}let p=e.quantMin,y=e.quantSize;d[l+20]=p[0],d[l+21]=p[1],d[l+22]=p[2],d[l+24]=y[0],d[l+25]=y[1],d[l+26]=y[2]}writeBarrelDraw(e=!1){let s=this.barrelDrawScratch;s.fill(0),s.set(this.barrelColor,0),s.set([.75,.32,0,0],4),s.set([1,1,e?1:0,0],12),this.device.queue.writeBuffer(this.barrels.drawBuffer,0,s)}renderBundle(e,s){let r=this.activeSampleCount||this.sampleCount,{pipelines:n,indirect:a}=this.drawSet(r),{vertex:i,index:o}=this.arenas(),c=`${s}:${a?"indirect":"single"}:${this.shaderFeatureKey}:s${r}:${i.generation}.${o.generation}:${e.map(h=>h.id).join(",")}`,l=this.bundleCache.get(c);if(l)return l;let d=this.device.createRenderBundleEncoder({colorFormats:[this.format],depthStencilFormat:this.depthFormat,sampleCount:r});this.drawEntries(d,e,n,a);let f=d.finish();return this.bundleCache.set(c,f),this.bundleCache.size>32&&this.bundleCache.delete(this.bundleCache.keys().next().value),f}pick(e,s,r,n){let a=this.pickSerial.then(()=>this.performPick(e,s,r,n));return this.pickSerial=a.catch(()=>0),a}async performPick(e,s,r,n){this.resize();let a=Math.max(0,Math.min(this.canvas.width-1,Math.floor(s))),i=Math.max(0,Math.min(this.canvas.height-1,Math.floor(r)));this.uploadLayerOffsetsIfChanged(n.layerOffsets);let o=this.device.createCommandEncoder(),c=o.beginRenderPass({colorAttachments:[{view:this.pickTextureView||this.pickTexture.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:this.depthAttachment(!0)}),l=Ma(e.viewport,this.canvas.width,this.canvas.height);return c.setViewport(l.x,l.y,l.width,l.height,0,1),c.setScissorRect(a,i,1,1),this.analytic&&(this.analytic.viewport=l),this.encodePick(c,e,n),c.end(),this.readPick(o,a,i)}encodePick(e,s,r){if(this.relief?.ready&&!r.compareMode)return;this.writeGlobals(s.matrix,r.activeNetId,s.layerId,performance.now()/1e3,r.selectedFeatureId);let{pipelines:n,indirect:a,barrelInstances:i}=this.drawSet();e.setPipeline(n.pick);let o=[];for(let c of this.entries)this.visible(c,s.layerId,r.visibleLayers,r.showBoard,r.showComponents,r.componentOpacity,r.compareMode,r.visibleTileIds)&&(c.kind==="board"&&(this.identityOnly||c.boardRole!=="substrate")||(this.writeDraw(c,r.activeNetId,r.componentOpacity,r.boardOpacity,r.isolateNet,r.compareMode,r.compareOffsets?.get(c.layerId)),o.push(c)));this.flushDraws(o),this.drawStateCache=null;for(let c of o)e.setPipeline(c.placementCount?this.componentPipelines(n).pick:n.pick),this.drawEntry(e,c,a);if(!r.compareMode&&this.barrels&&!this.analytic?.hasBarrels()&&(this.writeBarrelDraw(r.isolateNet),this.drawBarrels(e,n.barrelPick,a,i)),a&&!r.compareMode&&this.drawBox(e,n.boxPick),this.analytic&&!r.compareMode){let c=s.layerId?new Set([s.layerId]):r.visibleLayers;this.analytic.encodeInto(e,r.layerOffsets,c,!0,{matrix:this.analyticView(s.matrix),panelLayer:s.layerId,isolateNet:r.isolateNet,showBoard:r.showBoard}),this.analytic.encodeBarrels(e,r.layerOffsets,this.analyticView(s.matrix),!0)}if(this.analytic&&r.compareMode){let c=this.analyticFlatLayers(r);c.length&&this.encodeFlatLayers(e,s.matrix,c,r.isolateNet,!0)}}async readPick(e,s,r,n=this){let a=this.device.createBuffer({label:"pick-readback",size:256,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});e.copyTextureToBuffer({texture:this.pickTexture,origin:{x:s,y:r}},{buffer:a,bytesPerRow:256},{width:1,height:1}),this.device.queue.submit([e.finish()]);try{await a.mapAsync(GPUMapMode.READ);let i=new DataView(a.getMappedRange()),o=i.getUint32(0,!0),c=i.getUint32(4,!0);if(a.unmap(),n.analytic&&o&2147483648&&c)return{kind:"analytic",occurrenceIndex:-1,featureId:0,operationIndex:c-1,occurrenceKey:null};let l=tf(o,c);return{...l,occurrenceKey:l.occurrenceIndex>=0?n.occurrenceKeys[l.occurrenceIndex]??null:null}}finally{a.mapState==="mapped"&&a.unmap(),a.destroy()}}},S1=Object.freeze({0:1,1:0,5:2});function E1(t){let e=[1/0,1/0,1/0],s=[-1/0,-1/0,-1/0];for(let r=0;r<t.length;r+=3)for(let n=0;n<3;n+=1){let a=t[r+n];a<e[n]&&(e[n]=a),a>s[n]&&(s[n]=a)}return Number.isFinite(e[0])?{min:e,size:e.map((r,n)=>s[n]>r?s[n]-r:1)}:{min:[0,0,0],size:[1,1,1]}}function T1(t,e,s,r,n){for(let a=0;a<3;a+=1){let i=(s[r+a]-n.min[a])/n.size[a];t[e+a]=Math.max(0,Math.min(65535,Math.round(i*65535)))}t[e+3]=0}function A1(t,e,s,r){for(let n=0;n<3;n+=1){let a=Number(s[r+n])||0;t[e+n]=Math.max(-127,Math.min(127,Math.round(a*127)))}t[e+3]=0}function I1(t,e){if(e<=65536){let s=new Uint16Array(t.length+(t.length&1));return s.set(t),{indices:s,format:"uint16"}}return{indices:t instanceof Uint32Array?t:new Uint32Array(t),format:"uint32"}}function ah(t,e){return t*ac+(t<=65536?(e+(e&1))*2:e*4)}function Bf(t,e){return t.kind==="component"||t.innerCopper&&e?1:t.kind==="board"&&(t.boardRole==="substrate"||t.boardRole==="soldermask")?5:0}function wa(t){return t.translucent?3:t.kind!=="board"?0:t.boardRole==="soldermask"?1:t.boardRole==="silkscreen"?2:0}function _1(t,e){return t.kind!=="board"||t.boardRole==="substrate"?1:t.boardRole==="soldermask"?Math.min(e,.72):t.boardRole==="silkscreen"?Math.min(e,.92):e}function R1(t){if(t.kind!=="board"||t.boardRole!=="soldermask"&&t.boardRole!=="silkscreen")return 0;let e=t.bounds,r=(e?(e[2]+e[5])*.5:0)<0?-1:1,n=t.boardRole==="silkscreen"?35e-6:18e-6;return r*n}function Ma(t,e,s){let r=Math.max(0,Math.min(e-1,Math.floor(t.x))),n=Math.max(0,Math.min(s-1,Math.floor(t.y)));return{x:r,y:n,width:Math.max(1,Math.min(e-r,Math.floor(t.width))),height:Math.max(1,Math.min(s-n,Math.floor(t.height)))}}var B1=28;function N1(t,e){return t[0]<=e[3]&&e[0]<=t[3]&&t[1]<=e[4]&&e[1]<=t[4]&&t[2]<=e[5]&&e[2]<=t[5]}function C1(t,e){let s=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let r of[e[0],e[3]])for(let n of[e[1],e[4]])for(let a of[e[2],e[5]])for(let i=0;i<3;i+=1){let o=t[i*4]*r+t[i*4+1]*n+t[i*4+2]*a+t[i*4+3];s[i]=Math.min(s[i],o),s[i+3]=Math.max(s[i+3],o)}return s}function O1(t,e,s,r=0){let[n,a,i,o]=[1/0,1/0,-1/0,-1/0];for(let h of[t[0],t[3]])for(let g of[t[1],t[4]])for(let b of[t[2],t[5]]){let u=e[3]*h+e[7]*g+e[11]*b+e[15];if(!(u>1e-9))return s;let m=s.x+((e[0]*h+e[4]*g+e[8]*b+e[12])/u+1)*.5*s.width,p=s.y+(1-(e[1]*h+e[5]*g+e[9]*b+e[13])/u)*.5*s.height;n=Math.min(n,m),i=Math.max(i,m),a=Math.min(a,p),o=Math.max(o,p)}let c=Math.max(s.x,Math.floor(n-r)),l=Math.max(s.y,Math.floor(a-r)),d=Math.min(s.x+s.width,Math.ceil(i+r)),f=Math.min(s.y+s.height,Math.ceil(o+r));return d<=c||f<=l?null:{x:c,y:l,width:d-c,height:f-l}}function ch(t,e,s,r){let{right:n,up:a,back:i}=t.basis(),o=Math.tan(t.fov/2),c=ie(t.focus,Z(i,t.distance)),l=rt(ie(ie(Z(i,-1),Z(n,e*o*r)),Z(a,s*o)));return{origin:c,direction:l}}function lh(t,e,s){let r=Ws(Array.from(t,Number));if(!r)return null;let n=l=>{let d=[0,1,2,3].map(f=>r[f]*e+r[4+f]*s+r[8+f]*l+r[12+f]);return d.slice(0,3).map(f=>f/d[3])},a=n(1),o=n(0).map((l,d)=>l-a[d]),c=Math.hypot(...o);return c>0?{origin:a,direction:o.map(l=>l/c)}:null}function Ws(t){let e=new Array(16);e[0]=t[5]*t[10]*t[15]-t[5]*t[11]*t[14]-t[9]*t[6]*t[15]+t[9]*t[7]*t[14]+t[13]*t[6]*t[11]-t[13]*t[7]*t[10],e[4]=-t[4]*t[10]*t[15]+t[4]*t[11]*t[14]+t[8]*t[6]*t[15]-t[8]*t[7]*t[14]-t[12]*t[6]*t[11]+t[12]*t[7]*t[10],e[8]=t[4]*t[9]*t[15]-t[4]*t[11]*t[13]-t[8]*t[5]*t[15]+t[8]*t[7]*t[13]+t[12]*t[5]*t[11]-t[12]*t[7]*t[9],e[12]=-t[4]*t[9]*t[14]+t[4]*t[10]*t[13]+t[8]*t[5]*t[14]-t[8]*t[6]*t[13]-t[12]*t[5]*t[10]+t[12]*t[6]*t[9],e[1]=-t[1]*t[10]*t[15]+t[1]*t[11]*t[14]+t[9]*t[2]*t[15]-t[9]*t[3]*t[14]-t[13]*t[2]*t[11]+t[13]*t[3]*t[10],e[5]=t[0]*t[10]*t[15]-t[0]*t[11]*t[14]-t[8]*t[2]*t[15]+t[8]*t[3]*t[14]+t[12]*t[2]*t[11]-t[12]*t[3]*t[10],e[9]=-t[0]*t[9]*t[15]+t[0]*t[11]*t[13]+t[8]*t[1]*t[15]-t[8]*t[3]*t[13]-t[12]*t[1]*t[11]+t[12]*t[3]*t[9],e[13]=t[0]*t[9]*t[14]-t[0]*t[10]*t[13]-t[8]*t[1]*t[14]+t[8]*t[2]*t[13]+t[12]*t[1]*t[10]-t[12]*t[2]*t[9],e[2]=t[1]*t[6]*t[15]-t[1]*t[7]*t[14]-t[5]*t[2]*t[15]+t[5]*t[3]*t[14]+t[13]*t[2]*t[7]-t[13]*t[3]*t[6],e[6]=-t[0]*t[6]*t[15]+t[0]*t[7]*t[14]+t[4]*t[2]*t[15]-t[4]*t[3]*t[14]-t[12]*t[2]*t[7]+t[12]*t[3]*t[6],e[10]=t[0]*t[5]*t[15]-t[0]*t[7]*t[13]-t[4]*t[1]*t[15]+t[4]*t[3]*t[13]+t[12]*t[1]*t[7]-t[12]*t[3]*t[5],e[14]=-t[0]*t[5]*t[14]+t[0]*t[6]*t[13]+t[4]*t[1]*t[14]-t[4]*t[2]*t[13]-t[12]*t[1]*t[6]+t[12]*t[2]*t[5],e[3]=-t[1]*t[6]*t[11]+t[1]*t[7]*t[10]+t[5]*t[2]*t[11]-t[5]*t[3]*t[10]-t[9]*t[2]*t[7]+t[9]*t[3]*t[6],e[7]=t[0]*t[6]*t[11]-t[0]*t[7]*t[10]-t[4]*t[2]*t[11]+t[4]*t[3]*t[10]+t[8]*t[2]*t[7]-t[8]*t[3]*t[6],e[11]=-t[0]*t[5]*t[11]+t[0]*t[7]*t[9]+t[4]*t[1]*t[11]-t[4]*t[3]*t[9]-t[8]*t[1]*t[7]+t[8]*t[3]*t[5],e[15]=t[0]*t[5]*t[10]-t[0]*t[6]*t[9]-t[4]*t[1]*t[10]+t[4]*t[2]*t[9]+t[8]*t[1]*t[6]-t[8]*t[2]*t[5];let s=t[0]*e[0]+t[1]*e[4]+t[2]*e[8]+t[3]*e[12];return Math.abs(s)<1e-30?null:e.map(r=>r/s)}function qs(t,e){return[0,1,2].map(s=>t[s]*e[0]+t[4+s]*e[1]+t[8+s]*e[2]+t[12+s])}function Ba(t,e){return[0,1,2].map(s=>t[s]*e[0]+t[4+s]*e[1]+t[8+s]*e[2])}function _a(t,e,s){let r=-1/0,n=1/0;for(let a=0;a<3;a+=1){if(Math.abs(e[a])<1e-15){if(t[a]<s[a]||t[a]>s[a+3])return null;continue}let i=(s[a]-t[a])/e[a],o=(s[a+3]-t[a])/e[a];r=Math.max(r,Math.min(i,o)),n=Math.min(n,Math.max(i,o))}return n<Math.max(r,0)?null:r>0?r:0}var P1=48,F1=8,Ra=new WeakMap;function dh(t){if(Ra.has(t))return Ra.get(t);let e=t.position,s=t.indices,r=Math.floor((s?s.length:e.length/3)/3);if(r<=P1)return Ra.set(t,null),null;let n=new Uint32Array(r),a=new Float32Array(r*3),i=new Float32Array(r*6);for(let l=0;l<r;l+=1){n[l]=l;let d=(s?s[l*3]:l*3)*3,f=(s?s[l*3+1]:l*3+1)*3,h=(s?s[l*3+2]:l*3+2)*3;for(let g=0;g<3;g+=1){let b=e[d+g],u=e[f+g],m=e[h+g];i[l*6+g]=Math.min(b,u,m),i[l*6+g+3]=Math.max(b,u,m),a[l*3+g]=(b+u+m)/3}}let o=(l,d)=>{let f=[1/0,1/0,1/0,-1/0,-1/0,-1/0],h=[1/0,1/0,1/0],g=[-1/0,-1/0,-1/0];for(let v=l;v<d;v+=1){let x=n[v];for(let M=0;M<3;M+=1){i[x*6+M]<f[M]&&(f[M]=i[x*6+M]),i[x*6+M+3]>f[M+3]&&(f[M+3]=i[x*6+M+3]);let S=a[x*3+M];S<h[M]&&(h[M]=S),S>g[M]&&(g[M]=S)}}if(d-l<=F1)return{box:f,start:l,end:d};let b=0,u=g[0]-h[0];if(g[1]-h[1]>u&&(b=1,u=g[1]-h[1]),g[2]-h[2]>u&&(b=2,u=g[2]-h[2]),u<1e-12)return{box:f,start:l,end:d};let m=(h[b]+g[b])*.5,p=l,y=d-1;for(;p<=y;)if(a[n[p]*3+b]<m)p+=1;else{let v=n[p];n[p]=n[y],n[y]=v,y-=1}return(p===l||p===d)&&(p=l+d>>1),{box:f,left:o(l,p),right:o(p,d)}},c={order:n,root:o(0,r)};return Ra.set(t,c),c}function ih(t,e,s,r,n,a){let i=s*3,o=(e?e[i]:i)*3,c=(e?e[i+1]:i+1)*3,l=(e?e[i+2]:i+2)*3,d=[t[c]-t[o],t[c+1]-t[o+1],t[c+2]-t[o+2]],f=[t[l]-t[o],t[l+1]-t[o+1],t[l+2]-t[o+2]],h=Ve(n,f),g=te(d,h);if(Math.abs(g)<1e-18)return a;let b=[r[0]-t[o],r[1]-t[o+1],r[2]-t[o+2]],u=te(b,h)/g;if(u<0||u>1)return a;let m=Ve(b,d),p=te(n,m)/g;if(p<0||u+p>1)return a;let y=te(f,m)/g;return y>1e-12&&(!a||y<a.t)?{t:y,normal:Ve(d,f)}:a}function L1(t,e,s){let r=null;for(let n of t){if(n.bounds){let l=_a(e,s,n.bounds);if(l===null||r&&l>=r.t)continue}let a=n.position,i=n.indices,o=dh(n);if(o){let l=[o.root];for(;l.length;){let d=l.pop(),f=_a(e,s,d.box);if(!(f===null||r&&f>=r.t))if(d.left){let h=_a(e,s,d.left.box),g=_a(e,s,d.right.box);h!==null&&g!==null?h<g?l.push(d.right,d.left):l.push(d.left,d.right):h!==null?l.push(d.left):g!==null&&l.push(d.right)}else for(let h=d.start;h<d.end;h+=1)r=ih(a,i,o.order[h],e,s,r)}continue}let c=Math.floor((i?i.length:a.length/3)/3);for(let l=0;l<c;l+=1)r=ih(a,i,l,e,s,r)}return r}function j1(t,e,s){let r=-1/0,n=1/0,a=0,i=1,o=0,c=1;for(let g=0;g<3;g+=1){if(Math.abs(e[g])<1e-15){if(t[g]<s[g]||t[g]>s[g+3])return null;continue}let b=(s[g]-t[g])/e[g],u=(s[g+3]-t[g])/e[g],m=b<=u?b:u,p=b<=u?u:b,y=b<=u?-1:1,v=b<=u?1:-1;m>r&&(r=m,a=g,i=y),p<n&&(n=p,o=g,c=v)}if(n<Math.max(r,1e-12))return null;let l=r>1e-12?r:n,d=r>1e-12?a:o,f=r>1e-12?i:c,h=[0,0,0];return h[d]=f,{t:l,normal:h}}function D1(t,e){let s=null;for(let r of t){if(!r?.bounds||r.bounds.length<6)continue;let n=Ws(r.matrix);if(!n)continue;let a=qs(n,e.origin),i=Ba(n,e.direction),o=j1(a,i,r.bounds);if(!o)continue;let c=qs(r.matrix,ie(a,Z(i,o.t))),l=Math.hypot(c[0]-e.origin[0],c[1]-e.origin[1],c[2]-e.origin[2]);if(s&&l>=s.distance)continue;let d=[n[0],n[4],n[8],0,n[1],n[5],n[9],0,n[2],n[6],n[10],0,0,0,0,1],f=rt(Ba(d,o.normal));te(f,e.direction)>0&&(f=Z(f,-1)),s={key:r.key,point:c,normal:f,distance:l}}return s?{key:s.key,point:s.point,normal:s.normal}:null}function uh(t,e,s){let r=t.length?pc(t,s):null,n=e.length?D1(e,s):null;if(!r)return n;if(!n)return r;let a=Math.hypot(r.point[0]-s.origin[0],r.point[1]-s.origin[1],r.point[2]-s.origin[2]),i=Math.hypot(n.point[0]-s.origin[0],n.point[1]-s.origin[1],n.point[2]-s.origin[2]);return a<=i?r:n}function pc(t,e){let s=null;for(let r of t){let n=Ws(r.matrix);if(!n)continue;let a=qs(n,e.origin),i=Ba(n,e.direction),o=L1(r.primitives,a,i);if(!o)continue;let c=qs(r.matrix,ie(a,Z(i,o.t))),l=Math.hypot(...c.map((h,g)=>h-e.origin[g]));if(s&&l>=s.distance)continue;let d=[n[0],n[4],n[8],0,n[1],n[5],n[9],0,n[2],n[6],n[10],0,0,0,0,1],f=rt(Ba(d,o.normal));te(f,e.direction)>0&&(f=Z(f,-1)),s={key:r.key,point:c,normal:f,distance:l}}return s?{key:s.key,point:s.point,normal:s.normal}:null}function oh(t,e){return t[0]<=e[3]&&t[3]>=e[0]&&t[1]<=e[4]&&t[4]>=e[1]&&t[2]<=e[5]&&t[5]>=e[2]}function hc(t,e,s,r){let n=[s[0]-e[0],s[1]-e[1],s[2]-e[2]],a=[r[0]-e[0],r[1]-e[1],r[2]-e[2]],i=[t[0]-e[0],t[1]-e[1],t[2]-e[2]],o=te(n,i),c=te(a,i);if(o<=0&&c<=0)return te(i,i);let l=[t[0]-s[0],t[1]-s[1],t[2]-s[2]],d=te(n,l),f=te(a,l);if(d>=0&&f<=d)return te(l,l);let h=o*f-d*c;if(h<=0&&o>=0&&d<=0){let S=o/(o-d),T=[e[0]+S*n[0]-t[0],e[1]+S*n[1]-t[1],e[2]+S*n[2]-t[2]];return te(T,T)}let g=[t[0]-r[0],t[1]-r[1],t[2]-r[2]],b=te(n,g),u=te(a,g);if(u>=0&&b<=u)return te(g,g);let m=b*c-o*u;if(m<=0&&c>=0&&u<=0){let S=c/(c-u),T=[e[0]+S*a[0]-t[0],e[1]+S*a[1]-t[1],e[2]+S*a[2]-t[2]];return te(T,T)}let p=d*u-b*f;if(p<=0&&f-d>=0&&b-u>=0){let S=(f-d)/(f-d+(b-u)),T=[s[0]+S*(r[0]-s[0])-t[0],s[1]+S*(r[1]-s[1])-t[1],s[2]+S*(r[2]-s[2])-t[2]];return te(T,T)}let y=1/(p+m+h),v=m*y,x=h*y,M=[e[0]+n[0]*v+a[0]*x-t[0],e[1]+n[1]*v+a[1]*x-t[1],e[2]+n[2]*v+a[2]*x-t[2]];return te(M,M)}function U1(t,e,s,r,n){let a=[e[0]-t[0],e[1]-t[1],e[2]-t[2]],i=Math.hypot(a[0],a[1],a[2]);if(i>1e-12){let c=[a[0]/i,a[1]/i,a[2]/i],l=[r[0]-s[0],r[1]-s[1],r[2]-s[2]],d=[n[0]-s[0],n[1]-s[1],n[2]-s[2]],f=Ve(c,d),h=te(l,f);if(Math.abs(h)>1e-15){let g=[t[0]-s[0],t[1]-s[1],t[2]-s[2]],b=te(g,f)/h;if(b>=0&&b<=1){let u=Ve(g,l),m=te(c,u)/h;if(m>=0&&b+m<=1){let p=te(d,u)/h;if(p>=0&&p<=i)return 0}}}}let o=[(t[0]+e[0])*.5,(t[1]+e[1])*.5,(t[2]+e[2])*.5];return Math.min(hc(t,s,r,n),hc(e,s,r,n),hc(o,s,r,n))}function z1(t,e,s,r,n){if(t.bounds&&!oh(t.bounds,r))return 1/0;let a=t.position,i=t.indices,o=n,c=f=>{let h=f*3,g=(i?i[h]:h)*3,b=(i?i[h+1]:h+1)*3,u=(i?i[h+2]:h+2)*3,m=[a[g],a[g+1],a[g+2]],p=[a[b],a[b+1],a[b+2]],y=[a[u],a[u+1],a[u+2]],v=U1(e,s,m,p,y);v<o&&(o=v)},l=dh(t);if(l){let f=[l.root];for(;f.length>0&&o>0;){let h=f.pop();if(oh(h.box,r))if(h.left)f.push(h.left,h.right);else for(let g=h.start;g<h.end&&(c(l.order[g]),o!==0);g+=1);}return o}let d=Math.floor((i?i.length:a.length/3)/3);for(let f=0;f<d&&(c(f),o!==0);f+=1);return o}function fh(t,e,{clearanceMm:s=0,unitScale:r=.001}={}){if(!t?.length||!e?.length)return[];let n=[];for(let i of e){if(!i?.primitives?.length||!i.matrix)continue;let o=Ws(i.matrix);if(!o)continue;let c=Math.max(Math.hypot(o[0],o[1],o[2]),Math.hypot(o[4],o[5],o[6]),Math.hypot(o[8],o[9],o[10])),l=c>1e-12?c:1;n.push({key:i.key,inverse:o,invScale:l,primitives:i.primitives})}if(!n.length)return[];let a=[];for(let i of t){if(!i||i.violation||i.harness==="@pathways"||i.harness==="@airwires"||String(i.id).includes(":"))continue;let o=i.samplesMm,c=Math.floor((o?.length??0)/3);if(c<2)continue;let l=(Number(i.radiusMm)||1.5)+Math.max(0,Number(s)||0),d=l*r;for(let f of n){let h=d*f.invScale,g=h*h,b=null,u=c>4?1:0,m=c>4?c-2:c-1;for(let p=u;p<m;p+=1){let y=[o[p*3]*r,o[p*3+1]*r,o[p*3+2]*r],v=[o[p*3+3]*r,o[p*3+4]*r,o[p*3+5]*r],x=qs(f.inverse,y),M=qs(f.inverse,v),S=[Math.min(x[0],M[0])-h,Math.min(x[1],M[1])-h,Math.min(x[2],M[2])-h,Math.max(x[0],M[0])+h,Math.max(x[1],M[1])+h,Math.max(x[2],M[2])+h];for(let T of f.primitives){let A=z1(T,x,M,S,g);if(A<g){let _=Math.sqrt(A)/(f.invScale*r),I=Math.max(.01,Math.round((l-_)*100)/100);(!b||I>b.penetrationMm)&&(b={harness:i.harness,bundle:String(i.id),occurrence:f.key,atMm:[Math.round((o[p*3]+o[p*3+3])*.5*100)/100,Math.round((o[p*3+1]+o[p*3+4])*.5*100)/100,Math.round((o[p*3+2]+o[p*3+5])*.5*100)/100],penetrationMm:I})}}}b&&a.push(b)}}return a}var pt=24,Na=.001;function hh(t){return t*pt+2}function ph(t){let e=[],s=0,r=0,n=0;for(let g=0;g<t.length;g+=1){let b=Math.floor(t[g].samplesMm.length/3);b<2||(e.push(g),s+=b,r+=hh(b),n+=(b-1)*pt*6+2*pt*3)}let a=new Float32Array(Math.max(s,1)*4),i=new ArrayBuffer(Math.max(e.length,1)*32),o=new Uint32Array(i),c=new Float32Array(i),l=new Uint32Array(Math.max(n,3)),d=0,f=0,h=0;return e.forEach((g,b)=>{let u=t[g],m=Math.floor(u.samplesMm.length/3);for(let v=0;v<m;v+=1)a[(d+v)*4]=u.samplesMm[v*3]*Na,a[(d+v)*4+1]=u.samplesMm[v*3+1]*Na,a[(d+v)*4+2]=u.samplesMm[v*3+2]*Na;o[b*8]=d,o[b*8+1]=m,o[b*8+2]=f,o[b*8+3]=b,c[b*8+4]=u.radiusMm*Na;let p=(v,x)=>f+v*pt+x%pt;for(let v=0;v+1<m;v+=1)for(let x=0;x<pt;x+=1)l.set([p(v,x),p(v+1,x),p(v+1,x+1),p(v,x),p(v+1,x+1),p(v,x+1)],h),h+=6;let y=f+m*pt;for(let v=0;v<pt;v+=1)l.set([y,p(0,v+1),p(0,v)],h),l.set([y+1,p(m-1,v),p(m-1,v+1)],h+3),h+=6;d+=m,f+=hh(m)}),{samples:a,segments:o,indices:l,kept:e,sampleCount:s,vertexCount:r,indexCount:n}}var bc=t=>{let e=Math.hypot(t[0],t[1],t[2]);return e>1e-12?Z(t,1/e):[0,0,1]};function gc(t){let e=t.length;return t.map((s,r)=>bc(Be(t[Math.min(r+1,e-1)],t[Math.max(r-1,0)])))}function G1(t){let e=Math.abs(t[0]),s=Math.abs(t[1]),r=Math.abs(t[2]),n=e<=s&&e<=r?[1,0,0]:s<=r?[0,1,0]:[0,0,1];return bc(Ve(t,n))}function bh(t){let e=gc(t),s=[G1(e[0])];for(let r=0;r+1<t.length;r+=1){let n=Be(t[r+1],t[r]),a=te(n,n),i=s[r];if(a<1e-24){s.push(i);continue}let o=Be(i,Z(n,2/a*te(n,i))),c=Be(e[r],Z(n,2/a*te(n,e[r]))),l=Be(e[r+1],c),d=te(l,l);s.push(bc(d<1e-24?o:Be(o,Z(l,2/d*te(l,o)))))}return s}var K1=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],V1=`
struct Segment { start: u32, count: u32, vertexStart: u32, color: u32, radius: f32, p0: u32, p1: u32, p2: u32 };
struct Vertex { position: vec4f, normal: vec4f, surface: vec4f }; // surface: along, cos, sin, radius (scene units)
`,H1=`${V1}
const RING: u32 = ${pt}u;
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
  let ringVertices = s.count * RING;
  var position: vec3f;
  var normal: vec3f;
  var surface = vec4f(0.0, 0.0, 0.0, s.radius);
  if (local < ringVertices) {
    let i = local / RING;
    let angle = TAU * f32(local % RING) / f32(RING);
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
`,q1=`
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
`,gh=160,mh=48,W1=Object.freeze({braid:1,tape:2,"heat-shrink":3,conduit:4,sleeve:5}),Ca=class{constructor(e){this.host=e,this.device=e.device,this.counts={segments:0,samples:0,vertices:0,indices:0},this.dirty=!1,this.kept=[];let s=this.device,r=s.createShaderModule({label:"harness-tubes-compute",code:H1});this.computeLayout=s.createBindGroupLayout({label:"harness-tubes-compute",entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:"read-only-storage"}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:"read-only-storage"}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:"storage"}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:"storage"}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:"uniform"}}]});let n=s.createPipelineLayout({bindGroupLayouts:[this.computeLayout]});this.framesPipeline=s.createComputePipeline({layout:n,compute:{module:r,entryPoint:"framesMain"}}),this.ringsPipeline=s.createComputePipeline({layout:n,compute:{module:r,entryPoint:"ringsMain"}});let a=s.createShaderModule({label:"harness-tubes-draw",code:q1});this.drawLayout=s.createBindGroupLayout({label:"harness-tubes-draw",entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}}]}),this.drawModule=a,this.drawPipelineLayout=s.createPipelineLayout({bindGroupLayouts:[this.drawLayout]}),this.drawPipelines=new Map,this.drawPipeline=this.pipelineFor(e.sampleCount,!0),this.tubeSpans=[],this.opaqueRuns=[],this.translucentRuns=[],this.globals=s.createBuffer({label:"harness-tubes-globals",size:gh,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.countBuffer=s.createBuffer({label:"harness-tubes-counts",size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.buffers={},this.capacity={samples:0,segments:0,vertices:0,indices:0},this.globalScratch=new Float32Array(gh/4)}pipelineFor(e,s){let r=`${e}:${s?1:0}`,n=this.drawPipelines.get(r);return n||(n=this.device.createRenderPipeline({label:`harness-tubes-${e}x-${s?"opaque":"blend"}`,layout:this.drawPipelineLayout,vertex:{module:this.drawModule,entryPoint:"vs",buffers:[{arrayStride:mh,attributes:[{shaderLocation:0,offset:0,format:"float32x4"},{shaderLocation:1,offset:16,format:"float32x4"},{shaderLocation:2,offset:32,format:"float32x4"}]}]},fragment:{module:this.drawModule,entryPoint:"fs",targets:[{format:this.host.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"}}}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:this.host.depthStencilState(null,s),multisample:{count:e}}),this.drawPipelines.set(r,n)),n}prewarmInteractive(){this.host.sampleCount<=1||this.drawPipelines.has("1:1")||(this.pipelineFor(1,!0),this.pipelineFor(1,!1))}ensure(e,s,r){let n=this.buffers[e];return n&&n.size>=s?!1:(n?.destroy(),this.buffers[e]=this.device.createBuffer({label:`harness-tubes-${e}`,size:Math.max(256,Math.ceil(s*1.5/4)*4),usage:r}),!0)}setTubes(e,s){let r=ph(e);if(this.kept=r.kept.map(c=>e[c]),this.counts={segments:r.kept.length,samples:r.sampleCount,vertices:r.vertexCount,indices:r.indexCount},this.tubeSpans=[],this.opaqueRuns=[],this.translucentRuns=[],!this.counts.segments){this.dirty=!1;return}let n=0;for(let c of this.kept){let d=(Math.floor(c.samplesMm.length/3)-1)*pt*6+2*pt*3;this.tubeSpans.push({firstIndex:n,indexCount:d}),n+=d}let a=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,i=!1;i=this.ensure("samples",r.samples.byteLength,a)||i,i=this.ensure("segments",r.segments.byteLength,a)||i,i=this.ensure("frames",r.samples.byteLength,GPUBufferUsage.STORAGE)||i,i=this.ensure("vertices",this.counts.vertices*mh,GPUBufferUsage.STORAGE|GPUBufferUsage.VERTEX)||i,this.ensure("indices",r.indices.byteLength,GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST);let o=this.device.queue;o.writeBuffer(this.buffers.samples,0,r.samples),o.writeBuffer(this.buffers.segments,0,r.segments),o.writeBuffer(this.buffers.indices,0,r.indices),o.writeBuffer(this.countBuffer,0,new Uint32Array([this.counts.segments,this.counts.samples,this.counts.vertices,0])),(i||!this.computeGroup)&&(this.computeGroup=this.device.createBindGroup({layout:this.computeLayout,entries:["samples","segments","frames","vertices"].map((c,l)=>({binding:l,resource:{buffer:this.buffers[c]}})).concat([{binding:4,resource:{buffer:this.countBuffer}}])})),this.setColors(s),this.dirty=!0}setColors(e){if(!this.counts.segments)return;let s=new Float32Array(this.counts.segments*8),r=[],n=[],a=(i,o)=>{let c=i[i.length-1];c&&c.firstIndex+c.indexCount===o.firstIndex?c.indexCount+=o.indexCount:i.push({firstIndex:o.firstIndex,indexCount:o.indexCount})};this.kept.forEach((i,o)=>{let c=e(i);s.set(c,o*8),s[o*8+4]=W1[i.pattern]??0;let l=this.tubeSpans[o];l&&a((c[3]??1)<.999?n:r,l)}),this.opaqueRuns=r,this.translucentRuns=n,(this.ensure("colors",s.byteLength,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST)||!this.drawGroup||this.drawGroupColors!==this.buffers.colors)&&(this.drawGroup=this.device.createBindGroup({layout:this.drawLayout,entries:[{binding:0,resource:{buffer:this.globals}},{binding:1,resource:{buffer:this.buffers.colors}}]}),this.drawGroupColors=this.buffers.colors),this.device.queue.writeBuffer(this.buffers.colors,0,s)}encodeCompute(e){if(!this.dirty||!this.counts.segments)return;let s=e.beginComputePass({label:"harness-tubes"});s.setBindGroup(0,this.computeGroup),s.setPipeline(this.framesPipeline),s.dispatchWorkgroups(Math.ceil(this.counts.segments/64)),s.setPipeline(this.ringsPipeline),s.dispatchWorkgroups(Math.ceil(this.counts.vertices/64)),s.end(),this.dirty=!1}draw(e,s,r=0){if(!this.counts.segments)return 0;let n=this.globalScratch;n.fill(0),n.set(s,0),n.set(Ws(Array.from(s,Number))??K1,16),n.set([.35,-.45,.82,0],32),n[36]=r,this.device.queue.writeBuffer(this.globals,0,n);let a=this.host.activeSampleCount||this.host.sampleCount;if(e.setBindGroup(0,this.drawGroup),e.setVertexBuffer(0,this.buffers.vertices),e.setIndexBuffer(this.buffers.indices,"uint32"),this.opaqueRuns.length){e.setPipeline(this.pipelineFor(a,!0));for(let i of this.opaqueRuns)e.drawIndexed(i.indexCount,1,i.firstIndex)}if(this.translucentRuns.length){e.setPipeline(this.pipelineFor(a,!1));for(let i of this.translucentRuns)e.drawIndexed(i.indexCount,1,i.firstIndex)}return this.counts.indices/3}gpuMemoryBytes(){return Object.values(this.buffers).reduce((e,s)=>e+s.size,0)}dispose(){for(let e of Object.values(this.buffers))e.destroy();this.globals.destroy(),this.countBuffer.destroy(),this.buffers={}}};var X1=[0,0,0,1,1,1],xh=3e7;function $1(t,e=xh){let s=[...t].sort((a,i)=>i.size-a.size),r=new Set,n=0;for(let a of s)r.size&&n+a.weight>e||(r.add(a.key),n+=a.weight);return r}function Y1(t,e){let s=ut(t.occurrenceMatrices?.[0]||J1,t.boardBounds);if(!s)return 0;let r=1/0,n=1/0,a=-1/0,i=-1/0;for(let o=0;o<8;o+=1){let c=Vs(e.matrix,[s[o&1?3:0],s[o&2?4:1],s[o&4?5:2]],e.viewport);if(!c)return 1/0;r=Math.min(r,c.x),n=Math.min(n,c.y),a=Math.max(a,c.x),i=Math.max(i,c.y)}return Math.max(a-r,i-n)}var J1=Object.freeze([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),Oa=class t{static async create(e){return new t(await bs.create(e))}constructor(e){this.host=e,this.canvas=e.canvas,this.device=e.device,e.alwaysInstanced=!0,e.setOccurrences([]),this.assets=new Map,this.order=[],this.frameStats={triangles:0,draws:0},this.lodThresholds={...Dt},this.tubes=null,this.tubeVersion=0}setTubes(e,s){!e.length&&!this.tubes||(this.tubes??=new Ca(this.host),this.tubes.setTubes(e,s),this.tubeVersion+=1)}setTubeColors(e){this.tubes?.setColors(e),this.tubeVersion+=1}asset(e){let s=this.assets.get(e);return s||(s=new bs(this.canvas,this.device,{shareFrom:this.host}),s.setLodThresholds(this.lodThresholds),this.assets.set(e,s)),s}standIn(e,s){let r=this.asset(e);return r.standIn||(r.standIn=!0,r.setBoardBounds(X1),r.setLodOverride(Vo)),r.boxColor=[...s],r}removeAsset(e){let s=this.assets.get(e);s&&(s.dispose(),this.assets.delete(e))}get renderers(){return this.order.map(e=>this.assets.get(e)).filter(Boolean)}setOccurrences(e){this.order=[...e.keys()].filter(r=>this.assets.has(r));for(let[r,n]of this.assets)e.has(r)||n.setOccurrences([]);for(let r of this.order)this.assets.get(r).setOccurrences(e.get(r));let s=0;for(let r of this.renderers)r.occurrenceBase=s,s+=r.occurrenceCount;this.occurrenceCount=s}locate(e){for(let s of this.renderers){let r=e-s.occurrenceBase;if(r>=0&&r<s.occurrenceCount)return{renderer:s,local:r}}return null}keyOf(e){let s=this.locate(e);return s?s.renderer.occurrenceKeys[s.local]??null:null}setSelectedOccurrence(e){let s=e>=0?this.locate(e):null;for(let r of this.renderers)r.selectedOccurrence=!r.standIn&&s?.renderer===r?s.local:-1}resize(){this.host.resize()}render(e,s,{interactive:r=!1}={}){let n=this.host;n.resize();let a=this.renderers.filter(p=>p.occurrenceCount>0);r?this.copperKept||=$1(a.filter(p=>p.analytic).map(p=>({key:p,size:Y1(p,e),weight:p.analytic.copperWeight()})),this.copperBudget??xh):this.copperKept=null;let i=this.copperKept,o=new Map(a.map(p=>{let y=s(p);return[p,{...y,interactive:!!r,bodyOnly:!!(i&&p.analytic&&!i.has(p)&&!y.xray)}]})),c=mc(e.viewport,this.canvas);for(let[p,y]of o)yh(p,y),p.analytic&&(p.analytic.viewport=c);let l=!!(r&&n.sampleCount>1&&(n.pickDepthView||n.pickDepth)&&a.every(p=>!p.meshOverlay?.shown&&!p.relief?.ready&&!p.analytic?.arrows)),d=n.activeSampleCount,f=a.map(p=>p.activeSampleCount),h=l?1:n.sampleCount;n.activeSampleCount=h;for(let p of a)p.activeSampleCount=h;let g=this.device.createCommandEncoder(),b=a.filter(p=>p.encodeCull(g,e));this.tubes?.encodeCompute(g);let u=0,m=0;try{let p=g.beginRenderPass({colorAttachments:[n.colorAttachment(n.context.getCurrentTexture().createView())],depthStencilAttachment:n.depthAttachment()});vh(p,e.viewport,this.canvas);for(let y of a){let v=y.encodeDraws(p,e,o.get(y));u+=v.triangles,m+=v.draws}this.tubes?.counts.segments&&(u+=this.tubes.draw(p,e.matrix,performance.now()/1e3),m+=this.tubes.opaqueRuns.length+this.tubes.translucentRuns.length),p.end()}finally{n.activeSampleCount=d;for(let p=0;p<a.length;p+=1)a[p].activeSampleCount=f[p]}this.device.queue.submit([g.finish()]);for(let p of b)p.readCullCounts();this.frameStats={triangles:Math.round(u),draws:m,copperBoards:i?i.size:null};for(let p of a){let y=o.get(p);Q1(p,y)?(p.frameStats||={},p.renderHighlight({...y,panels:[e]})):p.highlightPass?.targets&&p.highlightPass.destroyTargets()}}pick(e,s,r,n){let a=this.host.pickSerial.then(()=>this.performPick(e,s,r,n));return this.host.pickSerial=a.catch(()=>0),a}async performPick(e,s,r,n){let a=this.host;a.resize();let i=Math.max(0,Math.min(this.canvas.width-1,Math.floor(s))),o=Math.max(0,Math.min(this.canvas.height-1,Math.floor(r))),c=null,l=!0;for(let d of this.renderers){if(d.occurrenceCount===0)continue;let f=n(d);yh(d,f),d.analytic&&(d.analytic.viewport=mc(e.viewport,this.canvas));let h=this.device.createCommandEncoder(),g={...a.depthAttachment(!0),depthLoadOp:l?"clear":"load",depthStoreOp:"store"};l=!1;let b=h.beginRenderPass({colorAttachments:[{view:a.pickTexture.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:g});vh(b,e.viewport,this.canvas),d.encodePick(b,e,f),b.end();let u=await a.readPick(h,i,o,d);if(u.kind==="analytic"||u.occurrenceIndex>=0){let m=u.occurrenceIndex-d.occurrenceBase;c={...u,occurrenceKey:m>=0?d.occurrenceKeys[m]??null:d.occurrenceKeys[0]??null,renderer:d,standIn:!!d.standIn}}}return c??{occurrenceIndex:-1,occurrenceKey:null,featureId:0,kind:"empty",renderer:null,standIn:!1}}gpuMemoryBytes(){let e=0;for(let s of this.renderers)e+=s.gpuMemoryBytes();return e+=this.tubes?.gpuMemoryBytes()||0,e+=this.host.arenaSlackBytes(),e-Math.max(0,this.renderers.length-1)*this.canvas.width*this.canvas.height*12}gpuMemoryBreakdown(){let e={};for(let[s,r]of this.assets){let n=r.gpuMemoryBreakdown();delete n.targets,e[s]=n}return{assets:e,targets:this.canvas.width*this.canvas.height*12,arena:this.host.arenaStats()}}setLodThresholds(e){this.lodThresholds=la({...this.lodThresholds,...e});for(let s of this.assets.values())s.setLodThresholds(this.lodThresholds);return{...this.lodThresholds}}cullCounts(){let e={full:0,board:0,body:0,box:0,culled:0};for(let s of this.renderers)if(s.occurrenceCount)for(let r of Object.keys(e))e[r]+=s.cullCounts[r]||0;return e}dispose(){this.tubes?.dispose(),this.tubes=null;for(let e of[...this.assets.keys()])this.removeAsset(e);this.host.dispose(),this.host.context?.unconfigure?.(),this.device.destroy?.()}};function yh(t,e){e?.layerOffsets&&t.device.queue.writeBuffer(t.layerOffsetBuffer,0,e.layerOffsets)}function Q1(t,e){return!!(e?.highlight&&e.xray&&!e.bodyOnly&&t.analytic&&t.stencil&&t.occurrenceMatrices?.length===1)}function mc(t,e){let s=Math.max(0,Math.min(e.width-1,Math.floor(t.x))),r=Math.max(0,Math.min(e.height-1,Math.floor(t.y))),n=Math.max(1,Math.min(e.width-s,Math.floor(t.width))),a=Math.max(1,Math.min(e.height-r,Math.floor(t.height)));return{x:s,y:r,width:n,height:a}}function vh(t,e,s){let r=mc(e,s);t.setViewport(r.x,r.y,r.width,r.height,0,1),t.setScissorRect(r.x,r.y,r.width,r.height)}var Z1=`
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
}`,eM=`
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
}`,tM=`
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
}`,sM=`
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
}`,rM=`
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
}`,nM=`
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
}`,aM=`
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
}`,iM=6.2,oM=4.6,cM=3.8,Fa=4*1024*1024,lM=Math.floor(Fa/6),wh=lM*6,Pa=512*1024,Mh=512*1024,kh=96,dM=96,uM=18,Sh=96*1024*1024,fM=2,Da=class t{static async create(e,s){if(!navigator.gpu)throw new Error("WebGPU is unavailable in this browser");let r=await navigator.gpu.requestAdapter({powerPreference:"high-performance"});if(!r)throw new Error("No WebGPU adapter is available");let n=await r.requestDevice(),a=await fetch(s,{cache:"default"});if(!a.ok)throw new Error(`Failed to load schematic manifest: ${a.status}`);let i=await a.json();if(!["prism.schematic_world_a0","prism.schematic_vector_a0"].includes(i.schema))throw new Error(`Unsupported schematic scene schema: ${i.schema}`);let o=i.featureTable||i.features,c=await fetch(new URL(o,s),{cache:"default"});if(!c.ok)throw new Error(`Failed to load schematic features: ${c.status}`);let l=pM(await c.json());return new t(e,n,s,i,l)}constructor(e,s,r,n,a){this.canvas=e,this.device=s,this.manifestUrl=r,this.manifest=n,this.isNativeScene=n.schema==="prism.schematic_vector_a0",this.pages=n.pages||[],this.featuresByPage=a,this.featuresById=new Map;for(let g of Object.values(a))for(let b of g)this.featuresById.set(Number(b.id),b);this.context=e.getContext("webgpu"),this.format=navigator.gpu.getPreferredCanvasFormat(),this.context.configure({device:s,format:this.format,alphaMode:"opaque"}),this.flowCanvas=null,this.flowContext=null,this.globalBuffer=s.createBuffer({size:48,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.bindGroupLayout=s.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.FRAGMENT,sampler:{type:"filtering"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"float"}}]});let i=s.createShaderModule({code:Z1});this.pagePipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.bindGroupLayout]}),vertex:{module:i,entryPoint:"vs"},fragment:{module:i,entryPoint:"fs",targets:[{format:this.format}]},primitive:{topology:"triangle-list"}}),this.edgeLayout=s.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}}]});let o=s.createShaderModule({code:eM});this.edgePipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:o,entryPoint:"vs",buffers:[{arrayStride:8,attributes:[{shaderLocation:0,offset:0,format:"float32x2"}]}]},fragment:{module:o,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"line-list"}}),this.edgeBindGroup=s.createBindGroup({layout:this.edgeLayout,entries:[{binding:0,resource:{buffer:this.globalBuffer}}]});let c=s.createShaderModule({code:tM});this.highlightPipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:c,entryPoint:"vs",buffers:[{arrayStride:8,attributes:[{shaderLocation:0,offset:0,format:"float32x2"}]}]},fragment:{module:c,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"line-list"}}),this.highlightBufferSize=4*1024*1024,this.highlightBuffer=s.createBuffer({size:this.highlightBufferSize,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});let l=s.createShaderModule({code:sM});this.netFlowPipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:l,entryPoint:"vs",buffers:[{arrayStride:16,attributes:[{shaderLocation:0,offset:0,format:"float32x2"},{shaderLocation:1,offset:8,format:"float32x2"}]}]},fragment:{module:l,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"triangle-list"}}),this.netFlowBuffer=s.createBuffer({size:Mh*4,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.globalUniformScratch=new Float32Array(12),this.pageUniformScratch=new Float32Array(8),this.imageUniformScratch=new Float32Array(8),this.vectorScratch=new Float32Array(Fa),this.highlightScratch=new Float32Array(this.highlightBufferSize/4),this.netFlowScratch=new Float32Array(Mh),this.netTrackingCache=null,this.selectedIntrasheetLinkIndex=-1,this.truncatedHighlightCount=0,this.truncatedVectorCount=0,this.frameSerial=0,this.querySerial=0;let d=s.createShaderModule({code:rM});this.vectorPipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:d,entryPoint:"vs",buffers:[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:"float32x2"},{shaderLocation:1,offset:8,format:"float32x4"}]}]},fragment:{module:d,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"triangle-list"}}),this.vectorBuffer=s.createBuffer({size:Fa*4,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.vectorBuffers=[this.vectorBuffer];let f=s.createShaderModule({code:nM});this.imagePipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.bindGroupLayout]}),vertex:{module:f,entryPoint:"vs"},fragment:{module:f,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"triangle-list"}});let h=s.createShaderModule({code:aM});this.pickPipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:h,entryPoint:"vs",buffers:[{arrayStride:12,attributes:[{shaderLocation:0,offset:0,format:"float32x2"},{shaderLocation:1,offset:8,format:"uint32"}]}]},fragment:{module:h,entryPoint:"fs",targets:[{format:"r32uint"}]},primitive:{topology:"triangle-list"}}),this.pickVertexBuffer=s.createBuffer({size:Pa*12,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.pickReadBuffer=s.createBuffer({size:256,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),this.pickTexture=null,this.pickTextureSize=[0,0],this.pickPending=!1,this.vectorChunks=new Map,this.failedVectorChunks=new Map,this.nativeDetailState=new Map,this.domDetailPageIds=new Set,this.nativeDetailThresholds=new Map,this.residentVectorBytes=0,this.sampler=s.createSampler({magFilter:"linear",minFilter:"linear",mipmapFilter:"linear"}),this.placeholder=this.createSolidTexture([245,247,249,255]),this.pageResources=new Map,this.imageResources=new Map,this.loading=new Map,this.selectedPageId="",this.selectedFeatureId=0,this.activeNetUid="",this.showHierarchy=!0,this.downloadedBytes=0,this.world=n.worldBoundsMm,this.center=[(this.world.minX+this.world.maxX)/2,(this.world.minY+this.world.maxY)/2],this.scale=Math.max((this.world.maxX-this.world.minX)/900,(this.world.maxY-this.world.minY)/650,.1)*1.16,this.edgeBuffer=this.createEdgeBuffer();for(let g of this.pages)this.createPageResource(g)}createSolidTexture(e){let s=this.device.createTexture({size:[1,1],format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});return this.device.queue.writeTexture({texture:s},new Uint8Array(e),{bytesPerRow:4},[1,1]),s}createPageResource(e){let s=this.device.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),r={page:e,uniform:s,texture:this.placeholder,textureWidth:0,svgBlob:null,bindGroup:null};this.pageResources.set(e.id,r),this.updateBindGroup(r)}createImageResource(e){let s=this.device.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),r={path:e,uniform:s,texture:this.placeholder,loaded:!1,bindGroup:null};return this.imageResources.set(e,r),this.updateBindGroup(r),r}updateBindGroup(e){e.bindGroup=this.device.createBindGroup({layout:this.bindGroupLayout,entries:[{binding:0,resource:{buffer:this.globalBuffer}},{binding:1,resource:{buffer:e.uniform}},{binding:2,resource:this.sampler},{binding:3,resource:e.texture.createView()}]})}async loadImageTexture(e){let s=this.imageResources.get(e)||this.createImageResource(e);if(s.loaded)return s;let r=`image:${e}`;if(this.loading.has(r))return this.loading.get(r);let n=(async()=>{try{let a=await fetch(new URL(e,this.manifestUrl),{cache:"default"});if(!a.ok)throw new Error(`Failed to load schematic image ${e}: ${a.status}`);let i=await a.blob(),o=await createImageBitmap(i),c=this.device.createTexture({size:[o.width,o.height],format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});this.device.queue.copyExternalImageToTexture({source:o},{texture:c},[o.width,o.height]),o.close(),s.texture!==this.placeholder&&s.texture.destroy(),s.texture=c,s.loaded=!0,this.updateBindGroup(s)}finally{this.loading.delete(r)}return s})();return this.loading.set(r,n),n}createEdgeBuffer(){let e=new Map(this.pages.map(a=>[a.id,a])),s=[];for(let a of this.manifest.edges||[]){let i=e.get(a.source),o=e.get(a.target);!i||!o||s.push(i.worldX+i.widthMm/2,i.worldY+i.heightMm,o.worldX+o.widthMm/2,o.worldY)}let r=new Float32Array(s);if(!r.length)return null;let n=this.device.createBuffer({size:r.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});return this.device.queue.writeBuffer(n,0,r),{buffer:n,count:r.length/2}}resize(){let e=Math.min(devicePixelRatio||1,2),s=Math.max(1,Math.floor(this.canvas.clientWidth*e)),r=Math.max(1,Math.floor(this.canvas.clientHeight*e));(this.canvas.width!==s||this.canvas.height!==r)&&(this.canvas.width=s,this.canvas.height=r),this.flowCanvas&&(this.flowCanvas.width!==s||this.flowCanvas.height!==r)&&(this.flowCanvas.width=s,this.flowCanvas.height=r)}setFlowOverlayCanvas(e){e&&(this.flowCanvas=e,this.flowContext=e.getContext("webgpu"),this.flowContext.configure({device:this.device,format:this.format,alphaMode:"premultiplied"}))}writeGlobals(){let e=this.globalUniformScratch;e[0]=this.center[0],e[1]=this.center[1],e[2]=this.scale,e[3]=performance.now()*.001,e[4]=this.canvas.width,e[5]=this.canvas.height,this.device.queue.writeBuffer(this.globalBuffer,0,e)}pagePixelWidth(e){return e.widthMm/this.scale}pageSourcePixelsPerMm(e){let s=this.pagePixelWidth(e)/Math.max(1,e.sourceWidthMm||e.widthMm),r=e.heightMm/this.scale/Math.max(1,e.sourceHeightMm||e.heightMm);return Math.min(s,r)}pageNativeDetailThresholds(e){let s=this.nativeDetailThresholds.get(e.id);if(s)return s;let r=Math.max(1,e.sourceWidthMm||e.widthMm),n=Math.max(1,e.sourceHeightMm||e.heightMm),a=r*n,i=Math.max(0,e.featureCount||e.featureIds?.length||0)/Math.max(1,a),o=pe(1-i*72,.84,1.08),c=pe(Math.sqrt(Math.max(r,n)/Math.max(1,Math.min(r,n)))/1.18,.92,1.14),l=pe(iM*o*c,5,7.4),d={enter:l,exit:pe(Math.min(l-1.2,oM*o),3.8,l-.7),prefetch:pe(Math.min(l-2,cM*o),3,l-1)};return this.nativeDetailThresholds.set(e.id,d),d}pageWantsNativeDetail(e){if(!this.pageHasNativeDetail(e))return!1;let s=this.pageSourcePixelsPerMm(e),r=this.nativeDetailState.get(e.id)===!0,n=this.pageNativeDetailThresholds(e),a=r?n.exit:n.enter,i=s>=a;return i!==r&&this.nativeDetailState.set(e.id,i),i}pageNativeDetailReady(e){if(this.domDetailPageIds.has(e.id)||!this.pageWantsNativeDetail(e))return!1;let s=this.vectorChunks.get(e.id);return!s?.loaded||!s.segments?.length&&!s.fills?.length?!1:this.visibleNativeImagesReady(e,s)}visibleNativeImagesReady(e,s){if(!s?.images?.length)return!0;let r=this.sourceViewportBounds(e,4),n=!0;for(let a of s.images){if(!Ut(a.bounds,r))continue;(this.imageResources.get(a.path)||this.createImageResource(a.path)).loaded||(n=!1,this.loadImageTexture(a.path).catch(()=>{}))}return n}visiblePages(){let e=this.canvas.width*this.scale/2,s=this.canvas.height*this.scale/2,r=this.center[0]-e,n=this.center[0]+e,a=this.center[1]-s,i=this.center[1]+s;return this.pages.filter(o=>o.worldX+o.widthMm>=r&&o.worldX<=n&&o.worldY+o.heightMm>=a&&o.worldY<=i)}worldViewportBounds(e=0){let s=this.canvas.width*this.scale/2,r=this.canvas.height*this.scale/2;return[this.center[0]-s-e,this.center[1]-r-e,this.center[0]+s+e,this.center[1]+r+e]}sourceViewportBounds(e,s=2.5){let r=this.worldViewportBounds(this.scale*8),n=(r[0]-e.worldX)/e.widthMm*e.sourceWidthMm-s,a=(r[1]-e.worldY)/e.heightMm*e.sourceHeightMm-s,i=(r[2]-e.worldX)/e.widthMm*e.sourceWidthMm+s,o=(r[3]-e.worldY)/e.heightMm*e.sourceHeightMm+s;return[Math.max(-s,Math.min(n,i)),Math.max(-s,Math.min(a,o)),Math.min(e.sourceWidthMm+s,Math.max(n,i)),Math.min(e.sourceHeightMm+s,Math.max(a,o))]}render(){this.frameSerial+=1,this.resize(),this.writeGlobals();let e=this.visiblePages(),s=this.device.createCommandEncoder(),r=s.beginRenderPass({colorAttachments:[{view:this.context.getCurrentTexture().createView(),clearValue:{r:.045,g:.055,b:.073,a:1},loadOp:"clear",storeOp:"store"}]});this.showHierarchy&&this.edgeBuffer&&(r.setPipeline(this.edgePipeline),r.setBindGroup(0,this.edgeBindGroup),r.setVertexBuffer(0,this.edgeBuffer.buffer),r.draw(this.edgeBuffer.count)),r.setPipeline(this.pagePipeline);for(let i of e){let o=this.pageResources.get(i.id),c=this.activeNetUid&&i.netUids.includes(this.activeNetUid),l=this.domDetailPageIds.has(i.id),d=!l&&this.pageNativeDetailReady(i),f=this.pageUniformScratch;f[0]=i.worldX,f[1]=i.worldY,f[2]=i.widthMm,f[3]=i.heightMm,f[4]=i.id===this.selectedPageId?1:0,f[5]=c?1:0,f[6]=this.activeNetUid?1:0,f[7]=d||l?1:0,this.device.queue.writeBuffer(o.uniform,0,f),r.setBindGroup(0,o.bindGroup),r.draw(6);let h=pe(Math.ceil(this.pagePixelWidth(i)*1.3/512)*512,512,6144);o.textureWidth<h*.82&&this.loadPageTexture(i,h).catch(()=>{})}this.scheduleVisibleVectorLoads(e),this.drawVisibleImages(r,e),this.drawVisibleVectors(r,e);let n=this.writeNetTrackingOverlay();n&&!this.flowContext&&(r.setPipeline(this.netFlowPipeline),r.setBindGroup(0,this.edgeBindGroup),r.setVertexBuffer(0,this.netFlowBuffer),r.draw(n));let a=this.writeNetHighlights(e);return a&&(r.setPipeline(this.highlightPipeline),r.setBindGroup(0,this.edgeBindGroup),r.setVertexBuffer(0,this.highlightBuffer),r.draw(a)),r.end(),this.device.queue.submit([s.finish()]),this.renderFlowOverlay(n),this.evictVectorChunks(e),e}renderFlowOverlay(e){if(!this.flowContext)return;let s=this.device.createCommandEncoder(),r=s.beginRenderPass({colorAttachments:[{view:this.flowContext.getCurrentTexture().createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}]});e&&(r.setPipeline(this.netFlowPipeline),r.setBindGroup(0,this.edgeBindGroup),r.setVertexBuffer(0,this.netFlowBuffer),r.draw(e)),r.end(),this.device.queue.submit([s.finish()])}drawVisibleImages(e,s){if(!this.isNativeScene)return;let r=!1;for(let n of s){if(this.domDetailPageIds.has(n.id)||!this.pageNativeDetailReady(n))continue;let a=this.vectorChunks.get(n.id);if(!a?.images?.length)continue;let i=this.sourceViewportBounds(n,4);for(let o of a.images){if(!Ut(o.bounds,i))continue;let c=this.imageResources.get(o.path)||this.createImageResource(o.path);c.loaded||this.loadImageTexture(o.path).catch(()=>{});let l=o.worldOrigin||this.sourceToWorld(n,[o.xMm,o.yMm]),d=o.worldSize||this.sourceSizeToWorld(n,o.widthMm,o.heightMm),f=this.imageUniformScratch;f[0]=l[0],f[1]=l[1],f[2]=d[0],f[3]=d[1],f[4]=0,f[5]=0,f[6]=0,f[7]=0,this.device.queue.writeBuffer(c.uniform,0,f),r||(e.setPipeline(this.imagePipeline),r=!0),e.setBindGroup(0,c.bindGroup),e.draw(6)}}}drawVisibleVectors(e,s){if(!this.isNativeScene)return 0;let r=this.vectorScratch,n=0,a=0,i=0,o=0,c=!1,l=()=>{if(!n)return;let f=this.vectorBuffers[o];f||(f=this.device.createBuffer({size:Fa*4,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.vectorBuffers.push(f)),this.device.queue.writeBuffer(f,0,r,0,n),c||(e.setPipeline(this.vectorPipeline),e.setBindGroup(0,this.edgeBindGroup),c=!0);let h=Math.floor(n/6);e.setVertexBuffer(0,f),e.draw(h),i+=h,o+=1,n=0},d=f=>f>wh||f>r.length?(a+=1,!1):((n+f>wh||n+f>r.length)&&l(),!0);for(let f of s){if(this.domDetailPageIds.has(f.id)||!this.pageHasNativeDetail(f))continue;let h=this.vectorChunks.get(f.id);if(!h?.segments?.length&&!h?.fills?.length||!this.pageNativeDetailReady(f))continue;h.lastUsedFrame=this.frameSerial;let g=this.sourceViewportBounds(f),b=Th(h.spatial,g);for(let u of b.fills){if(!Ut(u.bounds,g)||!d(18))continue;let m=this.featuresById.get(u.featureId),p=this.activeNetUid&&m?.netUid===this.activeNetUid,v=this.selectedFeatureId===u.featureId?[.24,.58,1,1]:p?[.06,1,.24,1]:this.activeNetUid&&zr(m)?Rh(m,u.kind,u.color):wc(m,u.kind,u.color),x=u.worldPoints||u.points.map(M=>this.sourceToWorld(f,M));n=BM(r,n,x[0],x[1],x[2],v)}for(let u of b.segments){if(!Ut(u.bounds,g))continue;let m=this.featuresById.get(u.featureId),p=this.activeNetUid&&m?.netUid===this.activeNetUid,y=this.selectedFeatureId===u.featureId,v=y?[.24,.58,1,1]:p?[.06,1,.24,1]:this.activeNetUid&&zr(m)?Rh(m,u.kind,u.color):wc(m,u.kind,u.color),x=this.segmentWorldWidth(f,u,m,p||y);for(let M of this.visibleSegmentParts(f,u,m)){if(!d(36))continue;let S=M.worldA||this.sourceToWorld(f,M.a),T=M.worldB||this.sourceToWorld(f,M.b);n=RM(r,n,S,T,x,v)}}}return l(),this.truncatedVectorCount=a,this.vectorTruncated=a>0,this.lastVectorVertices=i,this.lastVectorChunks=o,i}pageHasNativeDetail(e){return this.isNativeScene?e?.nativeDetail?.enabled!==!1:!1}scheduleVisibleVectorLoads(e){if(!this.isNativeScene)return;let s=[...this.vectorChunks.values()].filter(a=>a?.promise&&!a.loaded).length,r=Math.max(0,fM-s);if(!r)return;let n=e.filter(a=>!this.domDetailPageIds.has(a.id)).filter(a=>this.pageHasNativeDetail(a)&&this.pageSourcePixelsPerMm(a)>=this.pageNativeDetailThresholds(a).prefetch).filter(a=>!this.vectorChunks.get(a.id)?.loaded&&!this.vectorChunks.get(a.id)?.promise).sort((a,i)=>{let o=Math.hypot(a.worldX+a.widthMm/2-this.center[0],a.worldY+a.heightMm/2-this.center[1]),c=Math.hypot(i.worldX+i.widthMm/2-this.center[0],i.worldY+i.heightMm/2-this.center[1]);return o-c});for(let a of n)if(this.loadPageVectors(a).catch(()=>{}),r-=1,!r)break}featurePrimitiveBounds(e,s){let r=this.vectorChunks.get(e.id);if(!r?.segments?.length&&!r?.fills?.length)return null;let n=[],a=[];for(let i of r.segments||[])i.featureId===s&&(n.push(i.a[0],i.b[0]),a.push(i.a[1],i.b[1]));for(let i of r.fills||[])if(i.featureId===s)for(let o of i.points||[])n.push(o[0]),a.push(o[1]);return n.length?[Math.min(...n),Math.min(...a),Math.max(...n),Math.max(...a)]:null}symbolClipBounds(e){if(this._symbolClipBounds||(this._symbolClipBounds=new Map),this._symbolClipBounds.has(e.id))return this._symbolClipBounds.get(e.id);let s=(this.featuresByPage[e.id]||[]).filter(r=>r?.kind==="symbol_body"&&r.boundsMm&&!String(r.sourceId||"").includes(":overplot")).map(r=>{let n=this.featurePrimitiveBounds(e,r.id)||r.boundsMm;return[n[0]-.02,n[1]-.02,n[2]+.02,n[3]+.02]}).filter(r=>{let n=r[2]-r[0],a=r[3]-r[1];return Math.max(n,a)<=12&&n*a<=80});return this._symbolClipBounds.set(e.id,s),s}visibleSegmentParts(e,s,r){if(s._visibleParts)return s._visibleParts;let n=String(r?.kind||""),a=String(r?.semanticRole||"");if(n!=="wire"&&a!=="wire")return s._visibleParts=[s],s._visibleParts;let i=[s];for(let o of this.symbolClipBounds(e)){let c=[];for(let l of i)c.push(...OM(l,o));if(i=c,!i.length)break}for(let o of i)o.worldA=$s(e,o.a),o.worldB=$s(e,o.b);return s._visibleParts=i,s._visibleParts}netTrackingSegments(){if(!this.activeNetUid)return{netUid:"",anchorsByPage:new Map,segments:[],intrasheetSegments:[]};let e=Number(this.selectedFeatureId||0),s=String(this.selectedFeatureKey||""),r=String(this.selectedSourceId||"");if(this.netTrackingCache?.netUid===this.activeNetUid&&this.netTrackingCache?.selectedFeatureId===e&&this.netTrackingCache?.selectedFeatureKey===s&&this.netTrackingCache?.selectedSourceId===r)return this.netTrackingCache;this.selectedIntrasheetLinkIndex=-1;let n=new Map(this.pages.map(b=>[b.id,b])),a=this.manifest.netToPages?.[this.activeNetUid]||[],i=a.length?a.map(b=>n.get(b)).filter(Boolean):this.pages.filter(b=>b.netUids?.includes(this.activeNetUid)),o=new Map;for(let b of i.slice(0,dM)){let u=this.netTrackingAnchorsForPage(b);u.length&&o.set(b.id,u)}let c=[],l=[];for(let[b,u]of o){let m=Ih(TM(u),"intrasheet",b);c.push(...m),l.push(...m)}let d=[...o.entries()].map(([b,u])=>AM(n.get(b),u,{featureId:e,stableKey:s,sourceId:r})).filter(Boolean);c.push(...Ih(d,"intersheet",""));let f=l.map((b,u)=>({...b,intrasheetIndex:u})),h=0,g=c.map((b,u)=>{if(b.type!=="intrasheet")return{...b,id:u};let m=h;return h+=1,{...b,id:u,intrasheetIndex:m}});return this.netTrackingCache={netUid:this.activeNetUid,selectedFeatureId:e,selectedFeatureKey:s,selectedSourceId:r,anchorsByPage:o,segments:g,intrasheetSegments:f},this.selectedIntrasheetLinkIndex>=this.netTrackingCache.intrasheetSegments.length&&(this.selectedIntrasheetLinkIndex=-1),this.netTrackingCache}netTrackingAnchorsForPage(e){let s=this.featuresByPage[e.id]||[],r=[];for(let n of s){if(n.netUid!==this.activeNetUid||!n.boundsMm||!SM(n))continue;let a=n.boundsMm,i=[(a[0]+a[2])/2,(a[1]+a[3])/2],o=this.sourceToWorld(e,i);r.push({pageId:e.id,featureId:Number(n.id||0),stableKey:String(n.stableKey||""),sourceId:String(n.sourceId||n.sourceUid||n.objectId||""),kind:n.kind||n.semanticRole||"",source:i,world:o,bounds:a,priority:EM(n)})}return r.sort((n,a)=>a.priority-n.priority||n.source[1]-a.source[1]||n.source[0]-a.source[0]),r}writeNetTrackingOverlay(){let e=this.netTrackingSegments();if(this.lastNetFlowSegments=e.segments.length,this.lastNetFlowIntrasheetSegments=e.intrasheetSegments.length,!e.segments.length)return this.lastNetFlowVertices=0,0;let s=this.worldViewportBounds(this.scale*96),r=this.netFlowScratch,n=0,a=0;for(let i of e.segments){if(!Ut(_h(i),s))continue;let o=i.type==="intrasheet"&&i.intrasheetIndex===this.selectedIntrasheetLinkIndex,c=o?9.5:i.type==="intersheet"?8:4.8,l=o?2:i.type==="intersheet"?1:0,d=NM(r,n,i.a,i.b,c*this.scale,l,a,this.scale);if(d!==n&&(n=d,a+=Math.hypot(i.b[0]-i.a[0],i.b[1]-i.a[1])/Math.max(this.scale,1e-6),n+24>r.length))break}return n?(this.device.queue.writeBuffer(this.netFlowBuffer,0,r,0,n),this.lastNetFlowVertices=n/4,n/4):(this.lastNetFlowVertices=0,0)}cycleNetIntrasheetLink(e=1){let s=this.netTrackingSegments();if(!s.intrasheetSegments.length)return null;let r=s.intrasheetSegments.length;this.selectedIntrasheetLinkIndex=(this.selectedIntrasheetLinkIndex+e+r)%r;let n=s.intrasheetSegments[this.selectedIntrasheetLinkIndex];if(!n)return null;let a=_h(n,14*this.scale);return this.center=[(a[0]+a[2])/2,(a[1]+a[3])/2],this.scale=Math.max((a[2]-a[0])/Math.max(1,this.canvas.width*.36),(a[3]-a[1])/Math.max(1,this.canvas.height*.3),this.scale*.35,.025),{pageId:n.pageId,segment:n}}writeNetHighlights(e){if(!this.activeNetUid)return 0;let s=this.highlightScratch,r=0,n=0;for(let a of e){let i=this.sourceViewportBounds(a,5);for(let o of this.featuresByPage[a.id]||[]){if(o.netUid!==this.activeNetUid||!o.boundsMm||!Ut(o.boundsMm,i))continue;let c=this.featureWorldBounds(a,o.boundsMm);if(r+16>s.length){n+=1;continue}s[r++]=c[0],s[r++]=c[1],s[r++]=c[2],s[r++]=c[1],s[r++]=c[2],s[r++]=c[1],s[r++]=c[2],s[r++]=c[3],s[r++]=c[2],s[r++]=c[3],s[r++]=c[0],s[r++]=c[3],s[r++]=c[0],s[r++]=c[3],s[r++]=c[0],s[r++]=c[1]}}return this.truncatedHighlightCount=n,r?(this.device.queue.writeBuffer(this.highlightBuffer,0,s,0,r),r/2):0}featureWorldBounds(e,s){return[e.worldX+s[0]/e.sourceWidthMm*e.widthMm,e.worldY+s[1]/e.sourceHeightMm*e.heightMm,e.worldX+s[2]/e.sourceWidthMm*e.widthMm,e.worldY+s[3]/e.sourceHeightMm*e.heightMm]}sourceToWorld(e,s){return[e.worldX+s[0]/e.sourceWidthMm*e.widthMm,e.worldY+s[1]/e.sourceHeightMm*e.heightMm]}sourceSizeToWorld(e,s,r){return[s/e.sourceWidthMm*e.widthMm,r/e.sourceHeightMm*e.heightMm]}async loadPageVectors(e){if(!this.pageHasNativeDetail(e)||!e.chunks?.lod2)return null;let s=this.vectorChunks.get(e.id);if(s?.loaded)return s;if(s?.promise)return s.promise;let r=(async()=>{try{let n=await fetch(new URL(e.chunks.lod2,this.manifestUrl));if(!n.ok)throw new Error(`Failed to load schematic vector chunk ${e.id}: ${n.status}`);let a=await n.json(),i=bM(a.primitives||[]);gM(e,i);let c=JSON.stringify(a).length,l={loaded:!0,segments:i.segments,fills:i.fills,images:i.images,spatial:kM(i),unsupported:a.unsupported||[],bytes:c,lastUsedFrame:this.frameSerial};return this.vectorChunks.set(e.id,l),this.failedVectorChunks.delete(e.id),this.residentVectorBytes+=c,l}catch(n){let a=this.failedVectorChunks.get(e.id)||{count:0,message:""};throw this.failedVectorChunks.set(e.id,{count:a.count+1,message:n?.message||String(n)}),this.vectorChunks.delete(e.id),n}})();return this.vectorChunks.set(e.id,{loaded:!1,promise:r,segments:[]}),r}evictVectorChunks(e){if(this.residentVectorBytes<=Sh)return;let s=new Set(e.map(n=>n.id)),r=[...this.vectorChunks.entries()].filter(([,n])=>n?.loaded).filter(([n])=>!s.has(n)&&n!==this.selectedPageId).sort((n,a)=>(n[1].lastUsedFrame||0)-(a[1].lastUsedFrame||0));for(let[n,a]of r)if(this.vectorChunks.delete(n),this.residentVectorBytes=Math.max(0,this.residentVectorBytes-(a.bytes||0)),this.residentVectorBytes<=Sh*.82)break}stats(){let e=this.visiblePages(),s=e.map(n=>this.pageSourcePixelsPerMm(n)),r=e.map(n=>this.pageNativeDetailThresholds(n).enter);return{residentVectorBytes:this.residentVectorBytes,vectorChunks:[...this.vectorChunks.values()].filter(n=>n?.loaded).length,vectorLoads:[...this.vectorChunks.values()].filter(n=>n?.promise&&!n.loaded).length,failedVectorChunks:this.failedVectorChunks.size,vectorVertices:this.lastVectorVertices||0,vectorDrawChunks:this.lastVectorChunks||0,truncatedVectors:this.truncatedVectorCount||0,nativeDetailPages:[...this.nativeDetailState.values()].filter(Boolean).length,nativePxPerMm:Number((Math.max(0,...s)||0).toFixed(2)),nativeThresholdPxPerMm:Number((r.length?Math.min(...r):0).toFixed(2)),domDetailPages:this.domDetailPageIds.size,netFlowSegments:this.lastNetFlowSegments||0,netFlowIntrasheetSegments:this.lastNetFlowIntrasheetSegments||0,netFlowVertices:this.lastNetFlowVertices||0}}setDomDetailPageIds(e){this.domDetailPageIds=new Set(e||[])}async loadPageTexture(e,s){let r=`${e.id}:${s}`;if(this.loading.has(r))return this.loading.get(r);let n=this.pageResources.get(e.id);if(!n||n.textureWidth>=s)return;let a=(async()=>{if(!n.svgBlob){let c=await fetch(new URL(hM(e),this.manifestUrl));if(!c.ok)throw new Error(`Failed to load schematic page ${e.name}: ${c.status}`);n.svgBlob=await c.blob(),this.downloadedBytes+=n.svgBlob.size}let i=n.svgBlob,o=URL.createObjectURL(i);try{let c=new Image;if(c.decoding="async",c.src=o,await c.decode(),n.textureWidth>=s)return;let l=Math.max(64,Math.round(s*e.heightMm/e.widthMm)),d=new OffscreenCanvas(s,l),f=d.getContext("2d",{alpha:!1});f.fillStyle="#ffffff",f.fillRect(0,0,s,l),f.drawImage(c,0,0,s,l);let h=await createImageBitmap(d),g=this.device.createTexture({size:[s,l],format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});this.device.queue.copyExternalImageToTexture({source:h},{texture:g},[s,l]),h.close(),n.texture!==this.placeholder&&n.texture.destroy(),n.texture=g,n.textureWidth=s,this.updateBindGroup(n)}finally{URL.revokeObjectURL(o),this.loading.delete(r)}})();return this.loading.set(r,a),a}preloadOverview(){let e=[...this.pages],s=async()=>{for(;e.length;){let r=e.shift();await this.loadPageTexture(r,512).catch(()=>{})}};return Promise.all(Array.from({length:Math.min(4,e.length)},s))}screenToWorld(e,s){let r=this.canvas.getBoundingClientRect(),n=(e-r.left)*this.canvas.width/r.width,a=(s-r.top)*this.canvas.height/r.height;return[this.center[0]+(n-this.canvas.width/2)*this.scale,this.center[1]+(a-this.canvas.height/2)*this.scale]}worldToScreen(e,s){let r=this.canvas.clientWidth/this.canvas.width,n=this.canvas.clientHeight/this.canvas.height;return[((e-this.center[0])/this.scale+this.canvas.width/2)*r,((s-this.center[1])/this.scale+this.canvas.height/2)*n]}hitPage(e,s){let[r,n]=this.screenToWorld(e,s);return[...this.pages].reverse().find(a=>r>=a.worldX&&r<=a.worldX+a.widthMm&&n>=a.worldY&&n<=a.worldY+a.heightMm)||null}async pickFeature(e,s){if(!this.isNativeScene)return this.hitFeature(e,s);let r=this.hitPage(e,s);if(!r)return null;if(!this.pageHasNativeDetail(r))return this.hitFeature(e,s);await this.loadPageVectors(r);let n=await this.gpuPickFeature(r,e,s);return n&&!Ur(n)?{page:r,feature:n,source:this.clientToSource(r,e,s),native:!0,gpu:!0}:this.hitFeature(e,s)}hitFeature(e,s){let r=this.hitPage(e,s);if(!r)return null;let[n,a]=this.clientToSource(r,e,s),i=Math.max(.45,5*this.scale*this.canvas.width/Math.max(1,this.canvas.clientWidth)*r.sourceWidthMm/r.widthMm),o=this.hitResidentVectorFeature(r,n,a,i);if(o)return{page:r,feature:o,source:[n,a],native:!0};let c=this.hitSymbolInterior(r,n,a);if(c)return{page:r,feature:c,source:[n,a],native:!0,interior:!0};let l=(this.featuresByPage[r.id]||[]).filter(d=>{if(Ur(d))return!1;let f=d.boundsMm;return f&&n>=f[0]-i&&n<=f[2]+i&&a>=f[1]-i&&a<=f[3]+i}).map(d=>({feature:d,priority:Dr(d),area:Math.max(1e-4,(d.boundsMm[2]-d.boundsMm[0])*(d.boundsMm[3]-d.boundsMm[1]))})).sort((d,f)=>f.priority-d.priority||d.area-f.area);return{page:r,feature:l[0]?.feature||null,source:[n,a]}}hitSymbolInterior(e,s,r){let n=null;for(let a of this.featuresByPage[e.id]||[]){let i=String(a?.kind||"");if(i!=="symbol_body"&&i!=="symbol_instance"||String(a?.sourceId||"").includes(":overplot"))continue;let o=a.boundsMm;if(!o||s<o[0]||s>o[2]||r<o[1]||r>o[3])continue;let c=Math.max(1e-4,(o[2]-o[0])*(o[3]-o[1])),l=(i==="symbol_body"?0:1e6)+c;(!n||l<n.score)&&(n={feature:a,score:l})}return n?.feature||null}clientToSource(e,s,r){let[n,a]=this.screenToWorld(s,r);return[(n-e.worldX)/e.widthMm*e.sourceWidthMm,(a-e.worldY)/e.heightMm*e.sourceHeightMm]}ensurePickTexture(){this.pickTexture&&this.pickTextureSize[0]===this.canvas.width&&this.pickTextureSize[1]===this.canvas.height||(this.pickTexture&&this.pickTexture.destroy(),this.pickTexture=this.device.createTexture({size:[this.canvas.width,this.canvas.height],format:"r32uint",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC}),this.pickTextureSize=[this.canvas.width,this.canvas.height])}writePickVectors(e){let s=new ArrayBuffer(Pa*12),r=new DataView(s),n=0,a=[];for(let i of e){let o=this.vectorChunks.get(i.id);if(!o?.segments?.length&&!o?.fills?.length&&!o?.images?.length)continue;let c=this._pickSourcePointByPage?.get(i.id),l=c?[c[0]-2.5,c[1]-2.5,c[0]+2.5,c[1]+2.5]:[0,0,i.sourceWidthMm,i.sourceHeightMm],d=Th(o.spatial,l);for(let f of d.images){if(!Ut(f.bounds,l))continue;let h=this.featuresById.get(f.featureId);!h||Ur(h)||a.push({page:i,image:f,feature:h,priority:Dr(h)-5})}for(let f of d.fills){if(!Ut(f.bounds,l))continue;let h=this.featuresById.get(f.featureId);!h||Ur(h)||a.push({page:i,fill:f,feature:h,priority:Dr(h)-2})}for(let f of d.segments){if(!Ut(f.bounds,l))continue;let h=this.featuresById.get(f.featureId);!h||Ur(h)||a.push({page:i,segment:f,feature:h,priority:Dr(h)})}}a.sort((i,o)=>i.priority-o.priority);for(let{page:i,segment:o,fill:c,image:l,feature:d}of a){if(n+6>Pa)break;if(l){let f=this.sourceToWorld(i,[l.xMm,l.yMm]),h=this.sourceToWorld(i,[l.xMm+l.widthMm,l.yMm]),g=this.sourceToWorld(i,[l.xMm,l.yMm+l.heightMm]),b=this.sourceToWorld(i,[l.xMm+l.widthMm,l.yMm+l.heightMm]);n=xc(r,n,f,h,g,l.featureId),n=xc(r,n,g,h,b,l.featureId)}else if(c){let f=c.worldPoints||c.points.map(h=>this.sourceToWorld(i,h));n=xc(r,n,f[0],f[1],f[2],c.featureId)}else{let f=Math.max(this.segmentWorldWidth(i,o,d,!1),this.scale*7);for(let h of this.visibleSegmentParts(i,o,d)){if(n+6>Pa)break;let g=h.worldA||this.sourceToWorld(i,h.a),b=h.worldB||this.sourceToWorld(i,h.b);n=PM(r,n,g,b,f,o.featureId)}}}return n?(this.device.queue.writeBuffer(this.pickVertexBuffer,0,s,0,n*12),n):0}async gpuPickFeature(e,s,r){if(this.pickPending)return null;let n=this.clientToSource(e,s,r);this._pickSourcePointByPage=new Map([[e.id,n]]);let a=this.writePickVectors([e]);if(this._pickSourcePointByPage=null,!a)return null;this.resize(),this.writeGlobals(),this.ensurePickTexture();let i=this.canvas.getBoundingClientRect(),o=Math.max(0,Math.min(this.canvas.width-1,Math.floor((s-i.left)*this.canvas.width/i.width))),c=Math.max(0,Math.min(this.canvas.height-1,Math.floor((r-i.top)*this.canvas.height/i.height))),l=this.device.createCommandEncoder(),d=l.beginRenderPass({colorAttachments:[{view:this.pickTexture.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}]});d.setPipeline(this.pickPipeline),d.setBindGroup(0,this.edgeBindGroup),d.setVertexBuffer(0,this.pickVertexBuffer),d.draw(a),d.end(),l.copyTextureToBuffer({texture:this.pickTexture,origin:{x:o,y:c}},{buffer:this.pickReadBuffer,bytesPerRow:256,rowsPerImage:1},{width:1,height:1,depthOrArrayLayers:1}),this.pickPending=!0,this.device.queue.submit([l.finish()]);try{await this.pickReadBuffer.mapAsync(GPUMapMode.READ);let f=new DataView(this.pickReadBuffer.getMappedRange()).getUint32(0,!0);return this.pickReadBuffer.unmap(),f&&this.featuresById.get(f)||null}finally{this.pickReadBuffer.mapState==="mapped"&&this.pickReadBuffer.unmap(),this.pickPending=!1}}hitResidentVectorFeature(e,s,r,n){if(!this.isNativeScene)return null;let a=this.vectorChunks.get(e.id);if(!a?.loaded)return null;let i=null;for(let o of a.segments){let c=this.featuresById.get(o.featureId),l=Math.max(n,(o.widthMm||0)*.5+n*.45);if(c)for(let d of this.visibleSegmentParts(e,o,c)){let f=CM([s,r],d.a,d.b);if(f>l)continue;let h=f-Dr(c)*.025+(zr(c)?0:8);(!i||h<i.score)&&(i={feature:c,score:h})}}return i?.feature||null}segmentWorldWidth(e,s,r,n){let a=(s.widthMm||.15)/Math.max(1,e.sourceWidthMm)*e.widthMm;return Math.max(a,this.scale*_M(r,s.kind,n))}pan(e,s){let r=this.canvas.width/Math.max(1,this.canvas.clientWidth);this.center[0]-=e*this.scale*r,this.center[1]-=s*this.scale*r}zoom(e,s,r){let n=this.screenToWorld(s,r);this.scale=pe(this.scale*Math.exp(e*.0015),.015,16);let a=this.screenToWorld(s,r);this.center[0]+=n[0]-a[0],this.center[1]+=n[1]-a[1]}framePage(e){e&&(this.resize(),this.center=[e.worldX+e.widthMm/2,e.worldY+e.heightMm/2],this.scale=Math.max(e.widthMm/Math.max(1,this.canvas.width*.88),e.heightMm/Math.max(1,this.canvas.height*.84)))}frameWorld(){this.resize(),this.center=[(this.world.minX+this.world.maxX)/2,(this.world.minY+this.world.maxY)/2],this.scale=Math.max((this.world.maxX-this.world.minX)/Math.max(1,this.canvas.width*.9),(this.world.maxY-this.world.minY)/Math.max(1,this.canvas.height*.88),.05)}};function hM(t){return t.thumbnail?.path||t.svg}function pM(t){if(t.schema==="prism.schematic_vector_a0.features"){let e=new Map((t.features||[]).map(r=>[Number(r.id),r])),s={};for(let[r,n]of Object.entries(t.pages||{}))s[r]=n.map(a=>e.get(Number(a))).filter(Boolean);return s}return t.pages||{}}function bM(t){let e=[],s=[],r=[];for(let n of t){let a=Number(n.featureId||0);if(!a)continue;if(n.kind==="plotimage"&&n.image?.path){let y=n.xMm||0,v=n.yMm||0,x=n.widthMm||0,M=n.heightMm||0;r.push({featureId:a,kind:n.kind,xMm:y,yMm:v,widthMm:x,heightMm:M,bounds:[y,v,y+x,v+M],path:n.image.path});continue}let i=String(n.semanticRole||""),o=n.radiusMm||n.diameterMm/2||0,c=String(n.fill||"").toUpperCase()==="FILLED_SHAPE",l=n.widthMm||n.pen_widthMm||(i==="junction"?.08:.15),d=String(n.lineStyle||n.line_style||"DEFAULT").toUpperCase(),f=n.color||n.strokeColor||n.style?.color||"",h=n.fillColor||n.color||n.style?.color||"",g=(y,v)=>wM(e,{featureId:a,kind:n.kind,widthMm:l,lineStyle:d,color:f},y,v),b=n.x1Mm,u=n.y1Mm,m=n.x2Mm,p=n.y2Mm;if(n.trianglesMm?.length){for(let y of n.trianglesMm)Array.isArray(y)&&y.length===3&&s.push({featureId:a,kind:n.kind,color:h,points:y,bounds:Bh(y)});if(n.pointsMm?.length>=2){for(let y=1;y<n.pointsMm.length;y+=1)g(n.pointsMm[y-1],n.pointsMm[y]);Ah(n)&&g(n.pointsMm[n.pointsMm.length-1],n.pointsMm[0])}}else if(n.pointsMm?.length>=2){c&&n.pointsMm.length>=3&&xM(s,a,n.kind,n.pointsMm,h);for(let y=1;y<n.pointsMm.length;y+=1)g(n.pointsMm[y-1],n.pointsMm[y]);Ah(n)&&g(n.pointsMm[n.pointsMm.length-1],n.pointsMm[0])}else if(n.polylinesMm?.length){for(let y of n.polylinesMm)if(!(!Array.isArray(y)||y.length<2))for(let v=1;v<y.length;v+=1)g(y[v-1],y[v])}else if(Number.isFinite(b)&&Number.isFinite(u)&&Number.isFinite(m)&&Number.isFinite(p))n.kind==="rect"?(c&&yM(s,a,n.kind,[b,u,m,p],h),g([b,u],[m,u]),g([m,u],[m,p]),g([m,p],[b,p]),g([b,p],[b,u])):g([b,u],[m,p]);else if(Number.isFinite(n.cxMm)&&Number.isFinite(n.cyMm)){let y=n.radiusMm||n.diameterMm/2||.4;c&&vM(s,a,n.kind,[n.cxMm,n.cyMm],y,h),MM(e,{featureId:a,kind:n.kind,widthMm:l,lineStyle:d,color:f},[n.cxMm,n.cyMm],y)}else if(n.contoursMm?.length){for(let y of n.contoursMm)if(!(!Array.isArray(y)||y.length<2)){for(let v=1;v<y.length;v+=1)g(y[v-1],y[v]);g(y[y.length-1],y[0])}}else if(Number.isFinite(n.start_xMm)&&Number.isFinite(n.start_yMm)&&Number.isFinite(n.end_xMm)&&Number.isFinite(n.end_yMm))Number.isFinite(n.mid_xMm)&&Number.isFinite(n.mid_yMm)?(g([n.start_xMm,n.start_yMm],[n.mid_xMm,n.mid_yMm]),g([n.mid_xMm,n.mid_yMm],[n.end_xMm,n.end_yMm])):g([n.start_xMm,n.start_yMm],[n.end_xMm,n.end_yMm]);else if(Number.isFinite(n.start_xMm)&&Number.isFinite(n.start_yMm)&&Number.isFinite(n.mid_xMm)&&Number.isFinite(n.mid_yMm)&&Number.isFinite(n.end_xMm)&&Number.isFinite(n.end_yMm))g([n.start_xMm,n.start_yMm],[n.mid_xMm,n.mid_yMm]),g([n.mid_xMm,n.mid_yMm],[n.end_xMm,n.end_yMm]);else if(n.boundsMm&&n.kind!=="text"){let[y,v,x,M]=n.boundsMm;g([y,v],[x,v]),g([x,v],[x,M]),g([x,M],[y,M]),g([y,M],[y,v])}}return{segments:e,fills:s,images:r}}function gM(t,e){for(let s of e.segments||[])s.worldA=$s(t,s.a),s.worldB=$s(t,s.b);for(let s of e.fills||[])s.worldPoints=s.points.map(r=>$s(t,r));for(let s of e.images||[])s.worldOrigin=$s(t,[s.xMm,s.yMm]),s.worldSize=mM(t,s.widthMm,s.heightMm)}function $s(t,e){return[t.worldX+e[0]/t.sourceWidthMm*t.widthMm,t.worldY+e[1]/t.sourceHeightMm*t.heightMm]}function mM(t,e,s){return[e/t.sourceWidthMm*t.widthMm,s/t.sourceHeightMm*t.heightMm]}function yM(t,e,s,r,n){let[a,i,o,c]=r;t.push({featureId:e,kind:s,color:n,points:[[a,i],[o,i],[a,c]],bounds:[a,i,o,c]},{featureId:e,kind:s,color:n,points:[[a,c],[o,i],[o,c]],bounds:[a,i,o,c]})}function vM(t,e,s,r,n,a){for(let o=0;o<36;o+=1){let c=o/36*Math.PI*2,l=(o+1)/36*Math.PI*2;t.push({featureId:e,kind:s,color:a,points:[r,[r[0]+Math.cos(c)*n,r[1]+Math.sin(c)*n],[r[0]+Math.cos(l)*n,r[1]+Math.sin(l)*n]],bounds:[r[0]-n,r[1]-n,r[0]+n,r[1]+n]})}}function xM(t,e,s,r,n){let a=r[0],i=Bh(r);for(let o=2;o<r.length;o+=1)t.push({featureId:e,kind:s,color:n,points:[a,r[o-1],r[o]],bounds:i})}function wM(t,e,s,r){let n=Eh(s,r,e.widthMm||.15),a=e.lineStyle||"DEFAULT";if(!["DASH","DASHED","DOT","DOTTED","DASHDOT","DASH_DOT"].includes(a)){t.push({...e,a:s,b:r,bounds:n});return}let i=r[0]-s[0],o=r[1]-s[1],c=Math.hypot(i,o);if(c<1e-6)return;let l=i/c,d=o/c,f=Math.max(e.widthMm*4,.45),h=a.includes("DOT")?[f*.8,f*.75,f*3,f*.75]:[f*3,f*1.5],g=0,b=0;for(;g<c;){let u=Math.min(h[b%h.length],c-g);if(b%2===0){let m=[s[0]+l*g,s[1]+d*g],p=[s[0]+l*(g+u),s[1]+d*(g+u)];t.push({...e,a:m,b:p,bounds:Eh(m,p,e.widthMm||.15)})}g+=u,b+=1}}function MM(t,e,s,r){for(let a=0;a<32;a+=1){let i=a/32*Math.PI*2,o=(a+1)/32*Math.PI*2;t.push({...e,a:[s[0]+Math.cos(i)*r,s[1]+Math.sin(i)*r],b:[s[0]+Math.cos(o)*r,s[1]+Math.sin(o)*r],bounds:[s[0]-r,s[1]-r,s[0]+r,s[1]+r]})}}function Bh(t,e=0){let s=1/0,r=1/0,n=-1/0,a=-1/0;for(let i of t||[])s=Math.min(s,i[0]),r=Math.min(r,i[1]),n=Math.max(n,i[0]),a=Math.max(a,i[1]);return Number.isFinite(s)?[s-e,r-e,n+e,a+e]:[0,0,0,0]}function Eh(t,e,s=0){let r=Math.max(.05,s*.5);return[Math.min(t[0],e[0])-r,Math.min(t[1],e[1])-r,Math.max(t[0],e[0])+r,Math.max(t[1],e[1])+r]}function Ut(t,e){return!t||!e?!0:t[0]<=e[2]&&t[2]>=e[0]&&t[1]<=e[3]&&t[3]>=e[1]}function kM(t){let e={cellSize:uM,cells:new Map,segments:t.segments||[],fills:t.fills||[],images:t.images||[],queryId:0};for(let s of e.segments)yc(e,"segments",s);for(let s of e.fills)yc(e,"fills",s);for(let s of e.images)yc(e,"images",s);return e}function yc(t,e,s){let r=s.bounds;if(!r)return;let n=Math.floor(r[0]/t.cellSize),a=Math.floor(r[2]/t.cellSize),i=Math.floor(r[1]/t.cellSize),o=Math.floor(r[3]/t.cellSize);for(let c=i;c<=o;c+=1)for(let l=n;l<=a;l+=1){let d=`${l}:${c}`,f=t.cells.get(d);f||(f={segments:[],fills:[],images:[]},t.cells.set(d,f)),f[e].push(s)}}function Th(t,e){if(!t)return{segments:[],fills:[],images:[]};t.queryId=(t.queryId||0)+1;let s=t.queryId,r={segments:[],fills:[],images:[]},n=Math.floor(e[0]/t.cellSize),a=Math.floor(e[2]/t.cellSize),i=Math.floor(e[1]/t.cellSize),o=Math.floor(e[3]/t.cellSize);for(let c=i;c<=o;c+=1)for(let l=n;l<=a;l+=1){let d=t.cells.get(`${l}:${c}`);d&&(vc(d.segments,r.segments,s,"segments"),vc(d.fills,r.fills,s,"fills"),vc(d.images,r.images,s,"images"))}return r}function vc(t,e,s,r){let n=`_${r}QueryId`;for(let a of t)a[n]!==s&&(a[n]=s,e.push(a))}function Ah(t){let e=String(t.kind||"");if(String(t.fill||"").toUpperCase()==="FILLED_SHAPE"||t.closed===!0||["polygon","fill"].includes(e))return!0;let r=t.pointsMm||[];if(r.length>=3){let n=r[0],a=r[r.length-1];return Math.hypot(n[0]-a[0],n[1]-a[1])<1e-6}return!1}function zr(t){return!!t?.netUid}function SM(t){let e=String(t?.kind||""),s=String(t?.semanticRole||"");return e==="pin"||e==="pin_body"||e==="label"||e==="global_label"||e==="hierarchical_label"||e==="netclass_flag"||e==="power_symbol"||e==="power_port"||s==="label"||s==="global_label"||s==="hierarchical_label"}function EM(t){let e=String(t?.kind||""),s=String(t?.semanticRole||"");return e==="global_label"||s==="global_label"?130:e==="hierarchical_label"||s==="hierarchical_label"?125:e==="label"||s==="label"?118:e==="pin"||e==="pin_body"?106:e==="power_symbol"||e==="power_port"||e==="netclass_flag"?98:50}function TM(t){if(t.length<=kh)return t;let e=t.slice(0,kh);return e.sort((s,r)=>s.source[1]-r.source[1]||s.source[0]-r.source[0]),e}function AM(t,e,s={}){if(!t||!e?.length)return null;let r=s.featureId||s.stableKey||s.sourceId?e.find(l=>s.featureId&&Number(l.featureId||0)===Number(s.featureId)||s.stableKey&&l.stableKey===s.stableKey||s.sourceId&&l.sourceId===s.sourceId):null;if(r)return{...r,kind:"selected-net-occurrence",priority:200};let n=e.filter(l=>l.priority>=118).slice(0,16),a=n.length?n:e.slice(0,16),i=0,o=0;for(let l of a)i+=l.world[0],o+=l.world[1];let c=[i/a.length,o/a.length];return{pageId:t.id,featureId:a[0]?.featureId||0,kind:"page-net-occurrence",source:[0,0],world:c,bounds:[c[0],c[1],c[0],c[1]],priority:1}}function Ih(t,e,s){if(!t||t.length<2)return[];let r=t.map(i=>({...i})).sort((i,o)=>i.world[1]-o.world[1]||i.world[0]-o.world[0]),n=[],a=r.shift();for(;r.length;){let i=0,o=1/0;for(let l=0;l<r.length;l+=1){let d=r[l],f=Math.hypot(d.world[0]-a.world[0],d.world[1]-a.world[1]);f<o&&(o=f,i=l)}let c=r.splice(i,1)[0];n.push({type:e,pageId:s||a.pageId||c.pageId||"",a:a.world,b:c.world,sourceFeatureIds:[a.featureId,c.featureId].filter(Boolean)}),a=c}return n}function _h(t,e=0){return[Math.min(t.a[0],t.b[0])-e,Math.min(t.a[1],t.b[1])-e,Math.max(t.a[0],t.b[0])+e,Math.max(t.a[1],t.b[1])+e]}function Dr(t){let e=String(t?.kind||""),r=String(t?.semanticRole||"")||e;return r==="pin_number"||r==="pin_name"?120:r==="pin_body"||e==="pin"?110:r==="symbol_reference"||r==="symbol_value"?92:e==="junction"||e==="no_connect"?88:e==="wire"||e==="bus"||e==="bus_entry"?78:r==="symbol_body"||e==="symbol_body"?45:e==="symbol_instance"||e==="symbol_overplot"?30:e==="text"||String(r).includes("text")?24:10}function Ur(t){let e=String(t?.kind||""),s=String(t?.semanticRole||"");if(e==="page"||e==="sheet_header")return!0;if(e==="graphic_rect"&&s==="graphic_rect"&&!t?.netUid&&!t?.componentUid){let r=t.boundsMm||[];return r[2]-r[0]>150&&r[3]-r[1]>120}return!1}function IM(t){if(!t||typeof t!="string")return null;let s=t.trim().match(/^#([0-9a-f]{6})([0-9a-f]{2})?$/i);if(!s)return null;let r=s[1],n=s[2]??"ff";return[parseInt(r.slice(0,2),16)/255,parseInt(r.slice(2,4),16)/255,parseInt(r.slice(4,6),16)/255,parseInt(n,16)/255]}function wc(t,e,s=""){let r=IM(s||t?.color||"");return t?.kind==="dnp_marker"?r||[.86,.04,.05,.85]:t?.dnp&&["symbol_reference","symbol_value","symbol_text"].includes(String(t?.kind||""))?[.5,.52,.54,.56]:r||(t?.dnp?[.5,.52,.54,.56]:zr(t)?[.12,.56,.2,.96]:t?.kind==="pin_name"?[0,.28,.31,.96]:t?.kind==="pin_number"?[.45,.17,.16,.96]:t?.kind==="pin_body"?[.28,.18,.18,.88]:t?.kind==="symbol_body"||t?.kind==="symbol_instance"?[.42,.18,.18,.72]:t?.kind==="symbol_reference"||t?.kind==="symbol_value"?[.05,.13,.16,.94]:t?.kind==="text"||String(e||"").startsWith("text")?[.05,.13,.16,.94]:[.16,.17,.19,.7])}function Rh(t,e,s=""){let r=wc(t,e,s);return[r[0]*.72,r[1]*.72,r[2]*.72,Math.min(r[3],.38)]}function _M(t,e,s){return s?5.5:t?.kind==="dnp_marker"?3:["pin_name","pin_number"].includes(String(t?.kind||""))?1.5:t?.kind==="pin_body"?1.7:String(e||"").startsWith("text")?1.35:e==="bus"||t?.kind==="bus"?4.2:zr(t)?2.6:t?.kind==="symbol_body"||t?.kind==="symbol_instance"||t?.kind==="sheet"?1.5:1.25}function La(t,e,s,r){return t[e++]=s[0],t[e++]=s[1],t[e++]=r[0],t[e++]=r[1],t[e++]=r[2],t[e++]=r[3],e}function RM(t,e,s,r,n,a){let i=Nh(s,r,n);if(!i)return e;for(let o of i)e=La(t,e,o,a);return e}function BM(t,e,s,r,n,a){return e=La(t,e,s,a),e=La(t,e,r,a),e=La(t,e,n,a),e}function Xs(t,e,s,r,n){return t[e++]=s[0],t[e++]=s[1],t[e++]=r,t[e++]=n,e}function NM(t,e,s,r,n,a,i,o){let c=r[0]-s[0],l=r[1]-s[1],d=Math.hypot(c,l);if(d<1e-6||e+24>t.length)return e;let f=n*.5,h=c/d,b=-(l/d)*f,u=h*f,m=[s[0]+b,s[1]+u],p=[s[0]-b,s[1]-u],y=[r[0]+b,r[1]+u],v=[r[0]-b,r[1]-u],x=i+d/Math.max(o,1e-6);return e=Xs(t,e,m,i,a),e=Xs(t,e,p,i,a),e=Xs(t,e,y,x,a),e=Xs(t,e,y,x,a),e=Xs(t,e,p,i,a),e=Xs(t,e,v,x,a),e}function Nh(t,e,s){let r=e[0]-t[0],n=e[1]-t[1],a=Math.hypot(r,n);if(a<1e-6)return null;let i=s*.5,o=r/a*i,c=n/a*i,l=-n/a*i,d=r/a*i,f=[t[0]-o,t[1]-c],h=[e[0]+o,e[1]+c],g=[f[0]+l,f[1]+d],b=[f[0]-l,f[1]-d],u=[h[0]+l,h[1]+d],m=[h[0]-l,h[1]-d];return[g,b,u,u,b,m]}function CM(t,e,s){let r=s[0]-e[0],n=s[1]-e[1],a=r*r+n*n||1,i=pe(((t[0]-e[0])*r+(t[1]-e[1])*n)/a,0,1),o=e[0]+r*i,c=e[1]+n*i;return Math.hypot(t[0]-o,t[1]-c)}function OM(t,e){let[s,r,n,a]=e,[i,o]=t.a,[c,l]=t.b,d=1e-6,f=(h,g)=>({...t,a:h,b:g});if(Math.abs(o-l)<=d){let h=o;if(h<r-d||h>a+d)return[t];let g=Math.min(i,c),b=Math.max(i,c),u=Math.max(g,s),m=Math.min(b,n);if(m<=u+d)return[t];let p=[],y=i<=c;if(g<u-d){let v=y?[g,h]:[u,h],x=y?[u,h]:[g,h];p.push(f(v,x))}if(m<b-d){let v=y?[m,h]:[b,h],x=y?[b,h]:[m,h];p.push(f(v,x))}return p}if(Math.abs(i-c)<=d){let h=i;if(h<s-d||h>n+d)return[t];let g=Math.min(o,l),b=Math.max(o,l),u=Math.max(g,r),m=Math.min(b,a);if(m<=u+d)return[t];let p=[],y=o<=l;if(g<u-d){let v=y?[h,g]:[h,u],x=y?[h,u]:[h,g];p.push(f(v,x))}if(m<b-d){let v=y?[h,m]:[h,b],x=y?[h,b]:[h,m];p.push(f(v,x))}return p}return[t]}function ja(t,e,s,r){let n=e*12;t.setFloat32(n,s[0],!0),t.setFloat32(n+4,s[1],!0),t.setUint32(n+8,r,!0)}function PM(t,e,s,r,n,a){let i=Nh(s,r,n);if(!i)return e;for(let o of i)ja(t,e,o,a),e+=1;return e}function xc(t,e,s,r,n,a){return ja(t,e,s,a),ja(t,e+1,r,a),ja(t,e+2,n,a),e+3}function FM(t,e){let s=Array.isArray(t?.layerIds)?t.layerIds:[];if(s.length<2&&t?.startLayerId!=null&&t?.endLayerId!=null&&(s=[t.startLayerId,t.endLayerId]),s.length<2&&t?.layerMask!=null)try{let r=BigInt(String(t.layerMask));s=e.filter((n,a)=>(r&1n<<BigInt(a))!==0n).map(n=>n.id)}catch{s=[]}return s}function LM(t){let e=t?.objectFeatureId??t?.id;if(e!=null&&Number.isFinite(Number(e))&&Number(e)!==0)return`feature:${Number(e)}`;let s=String(t?.sourceUid||"");return s?`source:${s}`:""}function Ch(t,e){let s=new Map(t.map((o,c)=>[Number(o.id),c])),r=new Map(t.map(o=>[Number(o.id),o])),n=new Map,a=new Set,i={thru:0,blind:0,buried:0};for(let o of e){let c=LM(o);if(c){if(a.has(c))continue;a.add(c)}let l=[...new Set(FM(o,t).map(Number))].filter(v=>s.has(v)).sort((v,x)=>s.get(v)-s.get(x));if(l.length<2)continue;let d=l[0],f=l[l.length-1],h=s.get(d),g=s.get(f),b=h===0,u=g===t.length-1,m=b&&u?"thru":b||u?"blind":"buried";i[m]+=1;let p=`${d}:${f}:${m}`,y=n.get(p);if(y){y.count+=1;continue}n.set(p,{startId:d,endId:f,startName:r.get(d)?.name||String(d),endName:r.get(f)?.name||String(f),startIndex:h,endIndex:g,type:m,count:1})}return{counts:i,spans:[...n.values()]}}var Gr="http://www.w3.org/2000/svg";var jM=new Set(["script","foreignobject","iframe","object","embed"]),DM=new Set(["href","xlink:href"]),UM=1,zM=18,GM=8,Ga=class t{static create(e,s,r,n,a={}){return new t(e,s,r,n,a)}constructor(e,s,r,n,a){this.host=e,this.manifestUrl=s,this.manifest=r,this.featuresByPage=n||{},this.callbacks=a,this.activePage=null,this.activeSvgUrl="",this.container=null,this.svg=null,this.overlay=null,this.mountedPages=new Map,this.loadingPages=new Map,this.svgCache=new Map,this.serial=0,this.maxMountedWorldPages=UM,this.maxCachedSvgPages=zM,this.worldHandlersInstalled=!1,this.worldDrag=null,this.view={scale:1,tx:0,ty:0},this.drag=null,this.selected=null,this.highlightedNetUid="",this.index=Lh(),this.lastStats={mountedPages:0,domNodes:0,indexedFeatures:0,indexedNets:0,mountMs:0,coldMounts:0,warmMounts:0,highlightMs:0,selectionMs:0,cachedSvgPages:0,cachedSvgBytes:0,heapMb:null,fallbackReason:""}}get active(){return!!(this.container&&this.activePage)}get worldActive(){return this.mountedPages.size>0}stats(){return{...this.lastStats,activePage:this.activePage?.name||[...this.mountedPages.values()][0]?.page?.name||"-",mountedPages:this.active?1:this.mountedPages.size}}dispose(){this.unmountPage(),this.unmountWorldPages()}unmountPage(){this.container?.remove(),this.container=null,this.svg=null,this.overlay=null,this.activePage=null,this.activeSvgUrl="",this.index=Lh(),this.host.hidden=!0}unmountWorldPages(){for(let e of this.mountedPages.values())e.container.remove();this.mountedPages.clear(),this.loadingPages.clear(),this.active||(this.host.hidden=!0)}async preloadPages(e){let s=performance.now(),r=await Promise.allSettled((e||[]).slice(0,GM).map(n=>this.loadSvgTemplate(n)));this.lastStats.preloadedPages=r.filter(n=>n.status==="fulfilled"&&n.value).length,this.lastStats.preloadMs=performance.now()-s,this.updateCacheStats()}syncWorldPages(e,s,r={}){if(!s)return;this.installWorldHandlers(s);let n=(e||[]).slice(0,r.maxMountedPages||this.maxMountedWorldPages),a=new Set(n.map(i=>i.id));for(let[i,o]of this.mountedPages)a.has(i)||(o.container.remove(),this.mountedPages.delete(i));for(let i of n){let o=this.mountedPages.get(i.id);if(o)o.lastUsed=++this.serial,this.positionWorldEntry(o,s);else if(!this.loadingPages.has(i.id)){let c=this.mountWorldPage(i).then(l=>{l&&a.has(i.id)?this.positionWorldEntry(l,s):l?.container.remove()}).finally(()=>this.loadingPages.delete(i.id));this.loadingPages.set(i.id,c)}}this.pruneMountedWorldPages(a),this.host.hidden=n.length===0&&!this.active,this.setSelection(this.selected),this.setHighlightedNet(r.activeNetUid??this.highlightedNetUid),this.lastStats.mountedPages=this.mountedPages.size,this.updateCacheStats()}async mountWorldPage(e){let s=performance.now(),r=this.hasCachedSvg(e),n=await this.loadImportedSvg(e);if(!n)return null;let a=document.createElement("div");a.className="svg-dom-page svg-dom-world-page",a.dataset.pageId=e.id,a.append(n),this.host.append(a);let i=Ph(n),o=Fh(n),c=Oh(n,e,this.featuresByPage[e.id]||[]),l={page:e,container:a,svg:n,overlay:i,selectionOverlay:o,index:c,mountMs:performance.now()-s,lastUsed:++this.serial,warm:r};return this.mountedPages.set(e.id,l),this.lastStats={...this.lastStats,mountedPages:this.mountedPages.size,domNodes:[...this.mountedPages.values()].reduce((d,f)=>d+f.svg.querySelectorAll("*").length,0),indexedFeatures:[...this.mountedPages.values()].reduce((d,f)=>d+f.index.featureToElements.size,0),indexedNets:new Set([...this.mountedPages.values()].flatMap(d=>[...d.index.netToElements.keys()])).size,mountMs:l.mountMs,coldMounts:this.lastStats.coldMounts+(l.warm?0:1),warmMounts:this.lastStats.warmMounts+(l.warm?1:0),fallbackReason:""},this.updateCacheStats(),l}async loadImportedSvg(e){let s=await this.loadSvgTemplate(e);return s?s.cloneNode(!0):null}async loadSvgTemplate(e){let s=this.svgUrlForPage(e),r=this.svgCache.get(s);if(r?.template)return r.lastUsed=++this.serial,r.template;if(r?.promise)return r.promise;let n=performance.now(),a=(async()=>{let i=await fetch(s,{cache:"default"});if(!i.ok)return this.lastStats.fallbackReason=`Failed to load SVG page ${e.id}: ${i.status}`,this.callbacks.onFallback?.(this.lastStats.fallbackReason),null;let o=await i.text(),l=new DOMParser().parseFromString(o,"image/svg+xml"),d=l.documentElement;if(!d||d.localName.toLowerCase()!=="svg"||l.querySelector("parsererror"))return this.lastStats.fallbackReason=`Invalid SVG for page ${e.id}`,this.callbacks.onFallback?.(this.lastStats.fallbackReason),null;KM(l,s,e.id);let f=document.importNode(d,!0);f.classList.add("svg-dom-page-svg"),$M(f);let h=this.svgCache.get(s)||{};return Object.assign(h,{template:f,promise:null,pageId:e.id,byteLength:o.length*2,loadMs:performance.now()-n,lastUsed:++this.serial}),this.svgCache.set(s,h),this.pruneSvgCache(),this.updateCacheStats(),f})();return this.svgCache.set(s,{promise:a,pageId:e.id,byteLength:0,loadMs:0,lastUsed:++this.serial}),a}svgUrlForPage(e){return new URL(e.svg||e.thumbnail?.path,this.manifestUrl).toString()}positionWorldEntry(e,s){let{page:r,container:n}=e,[a,i]=s.worldToScreen(r.worldX,r.worldY),[o,c]=s.worldToScreen(r.worldX+r.widthMm,r.worldY+r.heightMm),l=Math.max(1,o-a),d=Math.max(1,c-i);n.style.transform=`translate3d(${a}px, ${i}px, 0)`,n.style.width=`${l}px`,n.style.height=`${d}px`}installWorldHandlers(e){if(this.worldHandlersInstalled)return;this.worldHandlersInstalled=!0;let s=this.host;s.oncontextmenu=r=>r.preventDefault(),s.onpointerdown=r=>{let n=r.button===0&&!r.shiftKey&&!!r.target.closest?.("text"),i=r.target.closest?.("[data-feature-key]")?null:this.featureAtEvent(r);this.worldDrag={pointerId:r.pointerId,startX:r.clientX,startY:r.clientY,lastX:r.clientX,lastY:r.clientY,button:r.button,moved:!1,pan:!n&&(r.button===0||r.button===1||r.shiftKey),allowTextSelection:n},n||s.setPointerCapture(r.pointerId)},s.onpointermove=r=>{if(!this.worldDrag||this.worldDrag.pointerId!==r.pointerId)return;let n=r.clientX-this.worldDrag.lastX,a=r.clientY-this.worldDrag.lastY;this.worldDrag.lastX=r.clientX,this.worldDrag.lastY=r.clientY,Math.hypot(r.clientX-this.worldDrag.startX,r.clientY-this.worldDrag.startY)>3&&(this.worldDrag.moved=!0),this.worldDrag.pan&&e.pan(n,a)},s.onpointerup=r=>{if(!this.worldDrag||this.worldDrag.pointerId!==r.pointerId)return;let n=this.worldDrag;if(this.worldDrag=null,n.allowTextSelection||s.releasePointerCapture(r.pointerId),n.button!==0||n.moved)return;let a=r.target.closest?.("[data-feature-key]");if(a)this.selectElement(a,r);else{let i=this.featureAtEvent(r);i?this.selectFeature(i.entry,i.feature,r):this.callbacks.onBlank?.()}},s.ondblclick=r=>{let n=r.target.closest?.("[data-feature-key]"),a=n?null:this.featureAtEvent(r),i=a?.entry||this.entryForPoint(r.clientX,r.clientY),o=n?this.selectionFromElement(n):a?this.selectionFromFeature(a.entry,a.feature):this.selected;jh(o)?this.callbacks.onOpenPage?.(o):o?.netUid?this.callbacks.onHighlightNet?.(o.netUid,o):!a&&i?.page&&this.callbacks.onOpenPage?.({kind:"page",pageId:i.page.id,page:i.page})},s.onwheel=r=>{r.preventDefault(),Math.abs(r.deltaX)>Math.abs(r.deltaY)*.65?e.pan(-r.deltaX,-r.deltaY):e.zoom(r.deltaY,r.clientX,r.clientY)}}async focusPage(e,s={}){if(!e)return!1;if(this.activePage?.id===e.id&&this.active)return s.frame!==!1&&this.fitPage(),!0;let r=performance.now(),n=await this.loadImportedSvg(e);if(!n)return!1;let a=document.createElement("div");return a.className="svg-dom-page",a.append(n),this.host.replaceChildren(a),this.host.hidden=!1,this.container=a,this.svg=n,this.activePage=e,this.activeSvgUrl=new URL(e.svg||e.thumbnail?.path,this.manifestUrl).toString(),this.overlay=Ph(n),this.selectionOverlay=Fh(n),this.index=Oh(n,e,this.featuresByPage[e.id]||[]),this.installPageHandlers(),this.fitPage(),this.setSelection(this.selected),this.setHighlightedNet(this.highlightedNetUid),this.lastStats={...this.lastStats,mountedPages:1,domNodes:n.querySelectorAll("*").length,indexedFeatures:this.index.featureToElements.size,indexedNets:this.index.netToElements.size,mountMs:performance.now()-r,fallbackReason:""},this.updateCacheStats(),!0}installPageHandlers(){let e=this.host;e.oncontextmenu=s=>s.preventDefault(),e.onpointerdown=s=>{if(!this.active)return;let r=s.button===0&&!s.shiftKey&&!!s.target.closest?.("text"),n=s.target.closest?.("[data-feature-key]"),a=n?null:this.featureAtEvent(s);this.drag={pointerId:s.pointerId,startX:s.clientX,startY:s.clientY,lastX:s.clientX,lastY:s.clientY,button:s.button,moved:!1,pan:!r&&(s.button===0||s.button===1||s.shiftKey),featureElement:n,allowTextSelection:r},r||e.setPointerCapture(s.pointerId)},e.onpointermove=s=>{if(!this.drag||this.drag.pointerId!==s.pointerId)return;let r=s.clientX-this.drag.lastX,n=s.clientY-this.drag.lastY;this.drag.lastX=s.clientX,this.drag.lastY=s.clientY,Math.hypot(s.clientX-this.drag.startX,s.clientY-this.drag.startY)>3&&(this.drag.moved=!0),this.drag.pan&&(this.view.tx+=r,this.view.ty+=n,this.applyTransform())},e.onpointerup=s=>{if(!this.drag||this.drag.pointerId!==s.pointerId)return;let r=this.drag;if(this.drag=null,r.allowTextSelection||e.releasePointerCapture(s.pointerId),r.button!==0||r.moved)return;let n=s.target.closest?.("[data-feature-key]");if(n)this.selectElement(n,s);else{let a=this.featureAtEvent(s);a?this.selectFeature(a.entry,a.feature,s):this.callbacks.onBlank?.()}},e.ondblclick=s=>{let r=s.target.closest?.("[data-feature-key]"),n=r?null:this.featureAtEvent(s),a=r?this.selectionFromElement(r):n?this.selectionFromFeature(n.entry,n.feature):this.selected;jh(a)?this.callbacks.onOpenPage?.(a):a?.netUid?this.callbacks.onHighlightNet?.(a.netUid,a):!n&&this.activePage&&this.callbacks.onOpenPage?.({kind:"page",pageId:this.activePage.id,page:this.activePage})},e.onwheel=s=>{if(s.preventDefault(),!this.active)return;if(Math.abs(s.deltaX)>Math.abs(s.deltaY)*.65){this.view.tx-=s.deltaX,this.view.ty-=s.deltaY,this.applyTransform();return}let r=this.host.getBoundingClientRect(),n=s.clientX-r.left,a=s.clientY-r.top,i=this.screenToSvg(n,a),o=Math.exp(-s.deltaY*.0016);this.view.scale=Ua(this.view.scale*o,.02,80),this.view.tx=n-i[0]*this.view.scale,this.view.ty=a-i[1]*this.view.scale,this.applyTransform()}}selectElement(e,s){let r=performance.now(),n=this.selectionFromElement(e);if(this.setSelection(n),s){let a=this.host.getBoundingClientRect();n.anchor={x:s.clientX-a.left,y:s.clientY-a.top}}this.callbacks.onSelect?.(n),this.lastStats.selectionMs=performance.now()-r}selectFeature(e,s,r){let n=performance.now(),a=this.selectionFromFeature(e,s);if(this.setSelection(a),r){let i=this.host.getBoundingClientRect();a.anchor={x:r.clientX-i.left,y:r.clientY-i.top}}this.callbacks.onSelect?.(a),this.lastStats.selectionMs=performance.now()-n}selectionFromElement(e){let s=e.dataset.featureKey||"",r=this.entryForElement(e),n=r.index.featureByKey.get(s)||{};return this.selectionFromFeature(r,n,e)}selectionFromFeature(e,s,r=null){let n=s?.stableKey||r?.dataset?.featureKey||"",a=e?.page||this.activePage,i=s?.kind||r?.dataset?.role||r?.dataset?.primitive||"feature",o=s?.netUid||r?.dataset?.netUid||"",c=s?.netName||r?.dataset?.netName||"";return i==="sheet"?{kind:"sheet",featureKey:n,sheetInstancePath:s?.sheetInstancePath||a?.sheetInstancePath||"",sourceId:s?.sourceId||r?.dataset?.sourceId||r?.dataset?.objectId||r?.dataset?.uuid||"",sheetName:s?.sheet_name||s?.sheetName||r?.dataset?.sheetName||s?.objectId||"",sheetFile:s?.sheet_file||s?.sheetFile||r?.dataset?.sheetFile||"",feature:s}:i==="pin"||i==="pin_body"||i==="pin_name"||i==="pin_number"||r?.dataset?.pin?{kind:"pin",featureKey:n,sheetInstancePath:s?.sheetInstancePath||a?.sheetInstancePath||"",sourceId:s?.sourceId||r?.dataset?.sourceId||r?.dataset?.objectId||r?.dataset?.uuid||"",symbolUuid:s?.symbolUuid||r?.dataset?.symbolUuid||"",reference:s?.reference||r?.dataset?.designator||r?.dataset?.component||r?.dataset?.ref||"",pinNumber:s?.pinNumber||r?.dataset?.pin||"",pinName:s?.pinName||"",netUid:o,netName:c,feature:s}:i==="symbol_body"||i==="symbol_instance"||i==="component"||r?.dataset?.ref?{kind:"component",featureKey:n,sheetInstancePath:s?.sheetInstancePath||a?.sheetInstancePath||"",sourceId:s?.sourceId||r?.dataset?.sourceId||r?.dataset?.objectId||r?.dataset?.uuid||"",symbolUuid:s?.symbolUuid||r?.dataset?.symbolUuid||"",reference:s?.reference||r?.dataset?.designator||r?.dataset?.component||r?.dataset?.ref||"",netUid:o,netName:c,feature:s}:{kind:o?"feature":i,featureKey:n,sheetInstancePath:s?.sheetInstancePath||a?.sheetInstancePath||"",sourceId:s?.sourceId||r?.dataset?.sourceId||r?.dataset?.objectId||r?.dataset?.uuid||"",role:i,netUid:o,netName:c,feature:s}}setSelection(e){this.selected=e||null;for(let r of this.host.querySelectorAll(".prism-svg-selected"))r.classList.remove("prism-svg-selected");for(let r of this.host.querySelectorAll("[data-prism-overlay='selection']"))r.replaceChildren();let s=e?.featureKey||"";if(s){for(let r of this.entries()){for(let n of r.index.featureToElements.get(s)||[])n.classList.add("prism-svg-selected");this.drawSelectionOverlay(r,e)}for(let r of this.index.featureToElements.get(s)||[])r.classList.add("prism-svg-selected");this.drawSelectionOverlay({page:this.activePage,index:this.index,selectionOverlay:this.selectionOverlay},e)}}setHighlightedNet(e){this.highlightedNetUid=e||"";let s=performance.now();for(let r of this.entries())this.updateEntryHighlight(r);if(!this.svg||!this.overlay){this.lastStats.highlightMs=performance.now()-s;return}this.updateEntryHighlight({svg:this.svg,overlay:this.overlay,index:this.index,page:this.activePage}),this.lastStats.highlightMs=performance.now()-s}updateEntryHighlight(e){if(!e?.svg||!e?.overlay||(e.overlay.replaceChildren(),!this.highlightedNetUid))return;let s=za(e.svg,e.page),r=document.createElementNS(Gr,"rect");r.setAttribute("x",String(s[0])),r.setAttribute("y",String(s[1])),r.setAttribute("width",String(s[2])),r.setAttribute("height",String(s[3])),r.setAttribute("class","prism-svg-net-dimmer"),e.overlay.append(r);let a=(e.index.netToElements.get(this.highlightedNetUid)||[]).slice(0,2200);for(let i of a){let o=YM(i);e.overlay.append(o)}}entries(){return[...this.mountedPages.values()]}entryForElement(e){let r=e.closest?.(".svg-dom-page")?.dataset.pageId||"";return this.mountedPages.get(r)||{page:this.activePage,index:this.index,svg:this.svg,overlay:this.overlay,selectionOverlay:this.selectionOverlay}}featureAtEvent(e){let s=this.entryForPoint(e.clientX,e.clientY);if(!s)return null;let r=this.clientToSvg(s,e.clientX,e.clientY);if(!r)return null;let n=Math.max(.18,5*QM(s)),i=s.index.features.filter(o=>(o?.domBoundsMm||o?.boundsMm)&&zh(o)).filter(o=>r[0]>=(o.domBoundsMm||o.boundsMm)[0]-n&&r[0]<=(o.domBoundsMm||o.boundsMm)[2]+n&&r[1]>=(o.domBoundsMm||o.boundsMm)[1]-n&&r[1]<=(o.domBoundsMm||o.boundsMm)[3]+n).map(o=>({feature:o,priority:e2(o),area:Math.max(1e-4,((o.domBoundsMm||o.boundsMm)[2]-(o.domBoundsMm||o.boundsMm)[0])*((o.domBoundsMm||o.boundsMm)[3]-(o.domBoundsMm||o.boundsMm)[1]))})).sort((o,c)=>c.priority-o.priority||o.area-c.area)[0]?.feature;return i?{entry:s,feature:i,point:r}:null}entryForPoint(e,s){for(let r of[...this.entries()].reverse()){let n=r.container.getBoundingClientRect();if(e>=n.left&&e<=n.right&&s>=n.top&&s<=n.bottom)return r}if(this.container){let r=this.container.getBoundingClientRect();if(e>=r.left&&e<=r.right&&s>=r.top&&s<=r.bottom)return{page:this.activePage,container:this.container,svg:this.svg,index:this.index,selectionOverlay:this.selectionOverlay}}return null}clientToSvg(e,s,r){if(!e?.container||!e?.svg||!e?.page)return null;let n=e.container.getBoundingClientRect();if(!n.width||!n.height)return null;let a=za(e.svg,e.page);return[a[0]+(s-n.left)/n.width*a[2],a[1]+(r-n.top)/n.height*a[3]]}drawSelectionOverlay(e,s){if(!e?.selectionOverlay||!s?.featureKey)return;let r=e.index.featureByKey.get(s.featureKey),n=r?.domBoundsMm||r?.boundsMm;if(!n)return;let[a,i,o,c]=n,l=document.createElementNS(Gr,"rect");l.setAttribute("x",String(a)),l.setAttribute("y",String(i)),l.setAttribute("width",String(Math.max(.001,o-a))),l.setAttribute("height",String(Math.max(.001,c-i))),l.setAttribute("rx","0.65"),l.setAttribute("ry","0.65"),l.setAttribute("class","prism-svg-selection-box"),e.selectionOverlay.append(l)}fitPage(){if(!this.svg||!this.activePage)return;let e=za(this.svg,this.activePage),s=e[2]||this.activePage.sourceWidthMm||this.activePage.widthMm||1,r=e[3]||this.activePage.sourceHeightMm||this.activePage.heightMm||1,n=this.host.getBoundingClientRect(),a=Math.min(n.width/s,n.height/r)*.92;this.view.scale=Ua(a,.02,80),this.view.tx=(n.width-s*this.view.scale)/2-e[0]*this.view.scale,this.view.ty=(n.height-r*this.view.scale)/2-e[1]*this.view.scale,this.applyTransform()}frameSelection(e=this.selected){if(!e?.featureKey||!this.active){this.fitPage();return}let s=this.index.featureToElements.get(e.featureKey)||[],r=Uh(s);if(!r)return;let n=this.host.getBoundingClientRect(),a=Math.max(1,r[2]-r[0]),i=Math.max(1,r[3]-r[1]),o=Math.min(n.width/a,n.height/i)*.36;this.view.scale=Ua(o,.04,80),this.view.tx=n.width/2-(r[0]+r[2])/2*this.view.scale,this.view.ty=n.height/2-(r[1]+r[3])/2*this.view.scale,this.applyTransform()}pan(e,s){this.active&&(this.view.tx+=e,this.view.ty+=s,this.applyTransform())}zoom(e,s,r){if(!this.active)return;let n=this.host.getBoundingClientRect(),a=(s??n.left+n.width/2)-n.left,i=(r??n.top+n.height/2)-n.top,o=this.screenToSvg(a,i),c=Math.exp(-e*.0016);this.view.scale=Ua(this.view.scale*c,.02,80),this.view.tx=a-o[0]*this.view.scale,this.view.ty=i-o[1]*this.view.scale,this.applyTransform()}screenToSvg(e,s){return[(e-this.view.tx)/Math.max(1e-6,this.view.scale),(s-this.view.ty)/Math.max(1e-6,this.view.scale)]}applyTransform(){this.container&&(this.container.style.transform=`translate3d(${this.view.tx}px, ${this.view.ty}px, 0) scale(${this.view.scale})`)}hasCachedSvg(e){return!!this.svgCache.get(this.svgUrlForPage(e))?.template}pruneMountedWorldPages(e=new Set){if(this.mountedPages.size<=this.maxMountedWorldPages)return;let s=[...this.mountedPages.entries()].filter(([r])=>!e.has(r)).sort((r,n)=>(r[1].lastUsed||0)-(n[1].lastUsed||0));for(let[r,n]of s){if(this.mountedPages.size<=this.maxMountedWorldPages)break;n.container.remove(),this.mountedPages.delete(r)}}pruneSvgCache(){let e=[...this.svgCache.entries()].filter(([,n])=>n?.template);if(e.length<=this.maxCachedSvgPages)return;let s=new Set([...this.mountedPages.values()].map(n=>this.svgUrlForPage(n.page)));this.activePage&&s.add(this.svgUrlForPage(this.activePage));let r=e.filter(([n])=>!s.has(n)).sort((n,a)=>(n[1].lastUsed||0)-(a[1].lastUsed||0));for(let[n]of r){if([...this.svgCache.values()].filter(a=>a?.template).length<=this.maxCachedSvgPages)break;this.svgCache.delete(n)}}updateCacheStats(){let e=[...this.svgCache.values()].filter(r=>r?.template);this.lastStats.cachedSvgPages=e.length,this.lastStats.cachedSvgBytes=e.reduce((r,n)=>r+(n.byteLength||0),0);let s=performance?.memory;this.lastStats.heapMb=s?.usedJSHeapSize?s.usedJSHeapSize/1048576:null}};function KM(t,e,s){for(let a of[...t.querySelectorAll("*")]){if(jM.has(a.localName.toLowerCase())){a.remove();continue}for(let i of[...a.attributes]){let o=i.name,c=o.toLowerCase(),l=i.value||"";if(c.startsWith("on")){a.removeAttribute(o);continue}if((c==="href"||c==="xlink:href"||c==="src")&&Gh(l)){if((c==="href"||c==="xlink:href")&&a.localName.toLowerCase()==="image"&&s2(l))continue;a.removeAttribute(o);continue}c==="style"&&a.setAttribute(o,n2(l))}}let r=`prism-${Mc(s)}-`,n=new Map;for(let a of t.querySelectorAll("[id]")){let i=a.getAttribute("id"),o=`${r}${Mc(i)}`;n.set(i,o),a.setAttribute("id",o)}for(let a of t.querySelectorAll("*"))for(let i of[...a.attributes]){let o=i.name.toLowerCase(),c=i.value||"";DM.has(o)&&(c.startsWith("#")&&n.has(c.slice(1))?c=`#${n.get(c.slice(1))}`:r2(c)&&(c=new URL(c,e).toString())),c=a2(c,n),a.setAttribute(i.name,c)}}function Oh(t,e,s){let r=new Map,n=new Map,a=new Map,i=[];for(let d of s){let f=qM(d,e);i.push(f),n.set(f.stableKey,f),a.set(Number(f.id||0),f);for(let h of WM(f))r.has(h)||r.set(h,[]),r.get(h).push(f)}let o=new Map,c=new Map,l=new Map;for(let d of i)l.set(d.stableKey,d);for(let d of t.querySelectorAll("[data-uuid], [data-element-key], [data-primitive], [data-ref], [data-pin], [data-object-id], [data-designator], [data-component]")){let f=VM(d,r,e);if(f&&!zh(f)||!f&&!t2(d))continue;let h=XM(d,e),g=f?.stableKey||h,b=f?.netUid||"",u=f?.netName||"";d.classList.add("prism-feature"),d.dataset.featureKey=g,d.dataset.sourceId=f?.sourceId||d.dataset.uuid||d.dataset.elementKey||"",d.dataset.role=f?.kind||d.dataset.primitive||d.dataset.ref||"feature",f?.id&&(d.dataset.featureId=String(f.id)),b&&(d.dataset.netUid=b),u&&(d.dataset.netName=u),d.id||(d.id=`prism-feature-${Mc(g)}`),Dh(o,g,d),l.set(g,f||{id:0,stableKey:g,kind:d.dataset.role,sourceId:d.dataset.sourceId,sheetInstancePath:e.sheetInstancePath||""}),b&&Dh(c,b,d)}for(let[d,f]of o){let h=l.get(d),g=Uh(f);h&&g&&(h.domBoundsMm=JM(h.boundsMm,g))}return{featureToElements:o,netToElements:c,featureByKey:l,byId:a,bySource:r,features:i}}function VM(t,e,s){let n=[t.dataset.uuid,t.dataset.elementKey,t.dataset.sourceId,t.dataset.objectId,t.dataset.componentUid,t.dataset.componentUuid,t.dataset.ref&&`${t.dataset.ref}:${t.dataset.pin||""}`].filter(Boolean).flatMap(i=>e.get(i)||[]);if(!n.length)return null;let a=String(t.dataset.primitive||t.dataset.ref||t.dataset.pin||"").toLowerCase();return n.map(i=>({feature:i,score:HM(i,a,s)})).sort((i,o)=>o.score-i.score)[0].feature}function HM(t,e,s){let r=0,n=String(t.kind||"").toLowerCase();return t.sheetInstancePath===s.sheetInstancePath&&(r+=20),t.netUid&&(r+=4),e&&n.includes(e)&&(r+=8),e==="symbol"&&n==="symbol_body"&&(r+=12),(e==="label"||e==="port")&&(n.includes("label")||n.includes("port"))&&(r+=12),e==="sheet"&&n==="sheet"&&(r+=12),n!=="record"&&(r+=2),n.includes("pin")&&(r+=2),r}function qM(t,e){let s=t.sourceId||t.sourceUid||t.uuid||t.objectId||t.stableKey||"";return{...t,id:Number(t.id||0),sourceId:s,stableKey:t.stableKey||`${e.sheetInstancePath||e.id}|${s}|0|${t.kind||"feature"}|0`,sheetInstancePath:t.sheetInstancePath||e.sheetInstancePath||""}}function WM(t){let e=new Set([t.sourceId,t.sourceUid,t.uuid,t.objectId,t.stableKey].filter(Boolean).map(String));return t.reference&&t.pinNumber&&e.add(`${t.reference}:${t.pinNumber}`),t.componentDesignator&&e.add(t.componentDesignator),t.reference&&e.add(t.reference),[...e]}function XM(t,e){let s=t.dataset.uuid||t.dataset.elementKey||t.dataset.objectId||t.dataset.ref||t.id||"svg",r=t.dataset.primitive||t.dataset.role||t.localName||"feature";return`${e.sheetInstancePath||e.id}|${s}|0|${r}|0`}function $M(t){let e=document.createElementNS(Gr,"style");e.textContent=`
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
  `,t.prepend(e)}function Ph(t){let e=document.createElementNS(Gr,"g");return e.setAttribute("class","prism-svg-net-overlay"),e.setAttribute("data-prism-overlay","net-highlight"),t.append(e),e}function Fh(t){let e=document.createElementNS(Gr,"g");return e.setAttribute("class","prism-svg-selection-overlay"),e.setAttribute("data-prism-overlay","selection"),e.style.pointerEvents="none",t.append(e),e}function YM(t){let e=t.cloneNode(!0);e.removeAttribute("id"),e.removeAttribute("data-feature-key"),e.removeAttribute("data-net-uid"),e.removeAttribute("data-net-name"),e.classList.add("prism-svg-net-overlay-clone");for(let s of[e,...Array.from(e.querySelectorAll?.("*")||[])])s instanceof SVGElement&&(s.removeAttribute("filter"),s.style.pointerEvents="none",s.style.stroke="#18ef52",s.style.fill="none",s.style.opacity="0.98",s.style.vectorEffect="non-scaling-stroke");return e}function Uh(t){let e=null;for(let s of t)if(s.getBBox)try{let r=s.getBBox(),n=[r.x,r.y,r.x+r.width,r.y+r.height];e=e?[Math.min(e[0],n[0]),Math.min(e[1],n[1]),Math.max(e[2],n[2]),Math.max(e[3],n[3])]:n}catch{}return e}function JM(t,e){return t?e?[Math.min(t[0],e[0]),Math.min(t[1],e[1]),Math.max(t[2],e[2]),Math.max(t[3],e[3])]:t:e}function za(t,e){let s=t.getAttribute("viewBox");if(s){let r=s.trim().split(/[\s,]+/).map(Number);if(r.length===4&&r.every(Number.isFinite))return r}return[0,0,e.sourceWidthMm||e.widthMm||1,e.sourceHeightMm||e.heightMm||1]}function Lh(){return{featureToElements:new Map,netToElements:new Map,featureByKey:new Map,byId:new Map,bySource:new Map,features:[]}}function QM(t){let e=t?.container?.getBoundingClientRect?.();if(!t?.svg||!t?.page||!e?.width||!e?.height)return .1;let s=za(t.svg,t.page);return Math.max(s[2]/e.width,s[3]/e.height)}function ZM(t){let e=String(t?.kind||"").toLowerCase(),s=String(t?.semanticRole||"").toLowerCase(),r=`${t?.sourceId||""} ${t?.objectId||""} ${t?.text||""}`.toLowerCase();return e.includes("page")||s.includes("page")||e.includes("background")||s.includes("background")||r.includes("background")||r.includes("sheet_header")||r.includes("sheet header")||r.includes("drawing-sheet")}function e2(t){let e=String(t?.kind||t?.semanticRole||"").toLowerCase();return e.includes("pin")?90:e.includes("label")||e.includes("port")?78:e.includes("wire")||e.includes("bus")||e.includes("junction")?70:e.includes("symbol")||e.includes("component")?54:e.includes("image")?30:20}function zh(t){if(!t||ZM(t))return!1;let e=String(t.kind||t.semanticRole||"").toLowerCase();return["pin","label","port","wire","bus","junction","no_connect","symbol","component","sheet","image","text"].some(s=>e.includes(s))}function t2(t){let e=`${t?.dataset?.primitive||""} ${t?.dataset?.ref||""} ${t?.dataset?.role||""} ${t?.dataset?.objectId||""} ${t?.dataset?.text||""}`.toLowerCase();return!e||e.includes("background")||e.includes("sheet_header")||e.includes("sheet header")||e.includes("drawing-sheet")?!1:["pin","label","port","wire","bus","junction","no_connect","symbol","component","sheet","image","text"].some(s=>e.includes(s))}function jh(t){return String(t?.kind||t?.feature?.kind||"").toLowerCase()==="sheet"}function Dh(t,e,s){t.has(e)||t.set(e,[]),t.get(e).push(s)}function Gh(t){let e=String(t||"").trim().toLowerCase();return!e||e.startsWith("#")?!1:e.startsWith("javascript:")||e.startsWith("data:")||e.startsWith("http://")||e.startsWith("https://")}function s2(t){return/^data:image\/(?:png|jpe?g|gif|webp);base64,[a-z0-9+/=\s]+$/i.test(String(t||"").trim())}function r2(t){let e=String(t||"").trim();return e&&!e.startsWith("#")&&!/^[a-z][a-z0-9+.-]*:/i.test(e)}function n2(t){return String(t||"").replace(/url\(([^)]+)\)/gi,(e,s)=>{let r=s.trim().replace(/^['"]|['"]$/g,"");return Gh(r)?"none":e})}function a2(t,e){let s=String(t||"");return s=s.replace(/url\(#([^)]+)\)/g,(r,n)=>e.has(n)?`url(#${e.get(n)})`:r),s=s.replace(/^#(.+)$/,(r,n)=>e.has(n)?`#${e.get(n)}`:r),s}function Mc(t){return String(t||"").trim().replace(/[^a-zA-Z0-9_-]+/g,"-").replace(/^-+|-+$/g,"").slice(0,96)||"item"}function Ua(t,e,s){return Math.max(e,Math.min(s,t))}function Vh(t,e,s=0){return[t/1e3,-e/1e3,s]}function i2({rotation:t=0,mirror:e=!1,tilt:s=0}){let r=e?[-1,0,0]:[1,0,0],n=[0,1,0],a=e?[0,0,-1]:[0,0,1],i=Math.cos(t),o=Math.sin(t),c=r.map((b,u)=>i*b+o*n[u]),l=n.map((b,u)=>-o*r[u]+i*b),d=Math.cos(s),f=Math.sin(s),h=a.map((b,u)=>d*b-f*l[u]),g=l.map((b,u)=>f*a[u]+d*b);return{right:c,up:g,back:h}}function Sc(t,e,s,r,n=0){let{up:a,back:i}=i2(t),o=Vh(t.center[0],t.center[1],n),c=r*3,l=o.map((h,g)=>h+i[g]*c),d=1/(t.zoom*1e3),f=zs(e*d,s*d,-r*40,r*40);return yt(f,Us(l,o,a))}function o2(t,e,s,r){let[n,a,i]=r,o=t[0]*n+t[4]*a+t[8]*i+t[12],c=t[1]*n+t[5]*a+t[9]*i+t[13],l=t[3]*n+t[7]*a+t[11]*i+t[15];return l>0?[(o/l+1)/2*e,(1-c/l)/2*s]:null}function Kr(t){let e=t[0]*1e3,s=t[3]*1e3,r=-t[4]*1e3,n=-t[1]*1e3;return{box:{x:e,y:r,w:s-e,h:n-r},bottom:t[2]+t[5]<0}}function Ec(t,e){return t?e?t[2]:t[5]:0}function Hh(t,e,s,r,n){let a=Vt(t),i=Sc(e,s,r,a,e.focusZ??0);return o2(i,s,r,Vh(n[0],n[1],e.focusZ??0))}var c2=([t,e,s,r])=>({x:Math.min(t,s),y:Math.min(e,r),w:Math.abs(s-t),h:Math.abs(r-e)}),kc=t=>[t.x+t.w/2,t.y+t.h/2],Kh=new WeakMap;function l2(t,e){let s=Kh.get(t);if(s)return s;let r=new Map,n=new Map;for(let c of t.features.values()){if(c.sourceUid&&r.set(String(c.sourceUid),c),c.kind!=="pad")continue;let l=/^(.*):pad:\d+:(.+)$/.exec(String(c.sourceUid||""));if(!l)continue;let d=`${l[1]}\0${l[2]}`;n.has(d)||n.set(d,[]),n.get(d).push(c)}let a=new Map;for(let c of e?.physical_objects||[])c.kind==="footprint_body"&&c.designator&&c.bbox_mm?.length===4&&a.set(c.designator,c);let i=new Map((e?.physical_objects||[]).map(c=>[c.uid,c])),o={bySource:r,padsByFootprintPin:n,bodies:a,objects:i};return Kh.set(t,o),o}function qh({scene:t,topology:e},s,r){let n=String(s),a=t.componentFeatures.get(n);if(!a)return null;let i=l2(t,e),o=t.features.get(Number(a.featureId)),c=i.bodies.get(n),l=o?.bounds?Kr(o.bounds).box:c?c2(c.bbox_mm.map(Number)):null,d=o?.bounds?Kr(o.bounds).bottom:String(c?.layer||"").startsWith("B."),f=null;if(r!=null&&r!==""){let g=(e?.terminals||[]).find(u=>u.designator===n&&String(u.pin)===String(r)),b=g?.pcb_pad_id?i.objects.get(g.pcb_pad_id):null;if(f=b?.source_ids?.[0]&&i.bySource.get(String(b.source_ids[0]))||null,!f){let u=i.padsByFootprintPin.get(`${a.footprint}\0${r}`)||[],m=l?kc(l):null,p=1/0;for(let y of u){let v=kc(Kr(y.bounds).box),x=m?Math.hypot(v[0]-m[0],v[1]-m[1]):0;x<p&&([p,f]=[x,y])}}}let h=f?.bounds?Kr(f.bounds).box:null;return!l&&h&&(l=h,d=Kr(f.bounds).bottom),l?{reference:n,pin:f?String(r):null,focus:l,anchor:kc(h||l),anchorBox:h,bottom:d,surfaceZ:Ec(t.runtimeBounds,d)}:null}var Ka=class{#e=new Map;constructor(e=3e3){this.ttlMs=e}get size(){return this.#e.size}record(e,s,r){this.#e.set(e,{matrix:s,at:r})}release(e){this.#e.delete(e)}clear(){this.#e.clear()}active(e){let s=[];for(let[r,n]of this.#e)e-n.at>this.ttlMs?this.#e.delete(r):s.push(n.matrix);return s}};var Wa=1.5*1024*1024*1024;function Tc(t){let e=Number(t);return Number.isFinite(e)&&e>0?e:Wa}function Wh(t,e){if(e.netName||e.netUid){let s=e.netUid&&t.find(r=>r.uid===e.netUid)||e.netName&&Es(t,e.netName);return s?{kind:"net",id:Number(s.id)}:{kind:"unresolved"}}return e.netId?{kind:"net",id:Number(e.netId)}:e.featureId?{kind:"feature",id:Number(e.featureId)}:e.reference?{kind:"component",reference:String(e.reference)}:{kind:"board"}}function Xh(t,e){if(!t||!e||t.occurrence!=null)return!1;let s=r=>String(r??"");return t.reference||e.reference?s(t.reference)===s(e.reference)&&s(t.pin)===s(e.pin):t.featureId&&e.featureId?Number(t.featureId)===Number(e.featureId):t.netName&&e.netName?s(t.netName)===s(e.netName):t.netCode&&e.netCode?Number(t.netCode)===Number(e.netCode):!1}function $h(t,e){if(e.kind==="net")t.selectNet(e.id,!0);else if(e.kind==="feature")t.selectFeature(e.id,!0);else if(e.kind==="component")t.selectComponent(e.reference,!0);else return!1;return!0}function Yh(t,e){return e&&!t?"enter":!e&&t?"leave":null}function d2(t){return(Array.isArray(t)?t:[]).map((e,s)=>{let r=bo(e?.color??Ir[s%Ir.length]);return{key:String(e?.key??s),mark:r,color:`#${(r&16777215).toString(16).padStart(6,"0")}`,members:(Array.isArray(e?.members)?e.members:[]).filter(n=>n&&typeof n.occurrence=="string"&&typeof n.net=="string")}})}function Ac(){return{selection:null,gpuBudget:null,navigationSensitivity:null}}var u2=Object.freeze(["setSelection","resize","getViewState","setLayerVisible","applyLayerPreset","setShowBoard","setShowComponents","setShowPlaceholders","setRealisticColors","setBoardLayerVisible","setSeparation","setNavigationSensitivity","showNetLayers","setNetIsolation","setStatsOverlay","getStats","setLodOverride","setGpuBudget","pickAt","projectComponent","projectPoint"]),Va=class{#e=null;constructor(e=Ac()){this.shared=e}get attachedPort(){return this.#e}get port(){let e=this.#e;return e?.isCurrent?.()===!1?null:e}attach(e){if(!e)throw new TypeError("A mode controller attaches to a mounted scene port");this.detach(),this.#e=e,this.replay(e)}detach(){let e=this.#e;this.#e=null,this.release(),e?.dispose?.()}replay(){}release(){}setSelection(e){this.shared.selection=e||null;let s=this.port;s?.takeEcho?.(this.shared.selection)||s&&s.quietly(()=>this.applySelection(s,this.shared.selection))}setGpuBudget(e){this.shared.gpuBudget=e,this.port?.setGpuBudget(Tc(e))}resize(){this.port?.resize()}getViewState(){return this.port?.getViewState()??null}setLayerVisible(e,s,r=null){this.port?.setLayerVisible(e,s,r)}applyLayerPreset(e,s=null){this.port?.applyLayerPreset(e,s)}setShowBoard(e){this.port?.setShowBoard(e)}setShowComponents(e){this.port?.setShowComponents(e)}setShowPlaceholders(e){this.port?.setShowPlaceholders(e)}setRealisticColors(e){this.port?.setRealisticColors(e)}setBoardLayerVisible(e,s,r){this.port?.setBoardLayerVisible(e,s,r)}setSeparation(e,s=null){this.port?.setSeparation(e,s)}setNavigationSensitivity(e){this.shared.navigationSensitivity=e,this.port?.setNavigationSensitivity(e)}showNetLayers(){this.port?.showNetLayers()}setNetIsolation(e){this.port?.setNetIsolation(e)}setStatsOverlay(e){this.port?.setStatsOverlay(e)}getStats(){return this.port?.stats()??null}setLodOverride(e){this.port?.setLodOverride(e)}pickAt(e,s){return Promise.resolve(this.port?.pickAt(e,s)??null)}projectComponent(e,s){return this.port?.projectComponent(e,s)??null}projectPoint(e,s){return this.port?.projectPoint(e,s)??null}},f2=Object.freeze(["setHighlightedNets","setHiddenComponents","getComponentReferences","setViewMode","renderInset","insetReady","insetSurfaceZ","releaseInset","insetTarget","projectInset","onSceneChange","insetStats","insetSettings","gpuIdle","loadAnalyticPack","setAnalyticOverlay","setAnalyticVectors","setAnalyticStyle","analyticColormaps","setAnalyticRelief","setClickSelect","analyticProbe","analyticAt","analyticStats","unloadAnalyticPack","loadMeshPack","meshPacks","setMeshPack","setMeshStyle","setMeshSelection","meshElement","meshElementAt","meshWorst","frameMeshElement","meshMarkers","meshStats","unloadMeshPack","cameraState","setCameraState"]),Ha=class extends Va{#e=[];#r=null;#n="pcb";#o=new Set;#c=null;#t=null;#l=!0;#a=null;#i=new Map;#s={shown:null,style:null,selection:null};attach(e,{workspace:s="pcb"}={}){this.#n=s,super.attach(e)}replay(e){this.#c=e.onSceneChange?.(()=>this.#u())??null,this.#u(),e.setWorkspace(this.#n),this.#r&&e.setHiddenComponents(this.#r),this.shared.gpuBudget!=null&&e.setGpuBudget(Tc(this.shared.gpuBudget)),this.shared.navigationSensitivity!=null&&e.setNavigationSensitivity(this.shared.navigationSensitivity),this.shared.selection&&e.quietly(()=>this.applySelection(e,this.shared.selection)),this.#e.length&&this.#d(e,this.#e),this.#t&&this.#f(e,this.#t),this.#i.size&&this.#h(e),this.#l||e.setClickSelect(!1)}async#f(e,s){await e.loadAnalyticPack(s.bytes,s.options),s.overlay&&e.setAnalyticOverlay(s.overlay),this.#a&&e.setAnalyticRelief(this.#a),s.style&&e.setAnalyticStyle(s.style),s.vectors&&e.setAnalyticVectors(s.vectors)}async#h(e){for(let[s,r]of this.#i)await e.loadMeshPack(r,{key:s});this.port===e&&(this.#s.style&&e.setMeshStyle(this.#s.style),this.#s.shown!=null&&e.setMeshPack(this.#s.shown),this.#s.selection!=null&&e.setMeshSelection(this.#s.selection))}release(){this.#c?.(),this.#c=null}applySelection(e,s){s?.occurrence!=null&&e.selectOccurrence(s.occurrence),s?$h(e,Wh(e.nets(),s)):e.clearSelection()}setWorkspace(e){this.#n=e,this.port?.setWorkspace(e)}setHighlightedNets(e){this.#e=Array.isArray(e)?[...e]:[];let s=this.port;s&&this.#d(s,this.#e)}#d(e,s){let r=Id(e.nets(),s),n=e.anyEmphasis();e.setHighlightedNetIds(r);let a=e.anyEmphasis(),i=Yh(n,a);i==="enter"?e.showNetProbe():i==="leave"&&e.restoreVisibility(),e.isolating()&&a&&e.isolateLitNets()}setHiddenComponents(e){this.#r=Array.isArray(e)?[...e]:[],this.port?.setHiddenComponents(this.#r)}getComponentReferences(){return this.port?.getComponentReferences()??[]}setViewMode(e){this.port?.setViewMode(e)}renderInset(e,s,r){return!!this.port?.renderInset(e,s,r)}insetReady(){return!!this.port?.insetReady()}insetSurfaceZ(e){let s=this.port;return s?Ec(s.insetBoard().scene.runtimeBounds,!!e):0}releaseInset(e){this.port?.releaseInset(String(e))}insetTarget(e,s){let r=this.port;return r?qh(r.insetBoard(),e,s):null}projectInset(e,s,r,n){let a=this.port;return a?Hh(a.insetBoard().scene.runtimeBounds,e,s,r,n):null}onSceneChange(e){return this.#o.add(e),()=>this.#o.delete(e)}#u(){for(let e of this.#o)e()}insetStats(){return this.port?.insetStats()??null}insetSettings(e){return this.port?.insetSettings(e)??null}gpuIdle(){return this.port?.gpuIdle()??Promise.resolve()}async loadAnalyticPack(e,s={}){let r=e instanceof Uint8Array?e:new Uint8Array(e);return this.#t={bytes:r,options:s,overlay:null,vectors:null,style:this.#t?.style??null},this.port?this.port.loadAnalyticPack(r,s):null}setAnalyticOverlay(e){return this.#t&&(this.#t.overlay=e),this.port?.setAnalyticOverlay(e)??null}setAnalyticVectors(e){return this.#t&&(this.#t.vectors=e),this.port?.setAnalyticVectors(e)??null}setAnalyticStyle(e){return this.#t&&(this.#t.style={...this.#t.style||{},...e}),this.port?.setAnalyticStyle(e)??null}analyticColormaps(){return this.port?.analyticColormaps()??null}setAnalyticRelief(e){return this.#a=e||null,this.port?.setAnalyticRelief(this.#a)??null}setClickSelect(e){this.#l=e!==!1,this.port?.setClickSelect(this.#l)}analyticProbe(e,s){return this.port?.analyticProbe(e,s)??null}analyticAt(e,s){return this.port?.analyticAt(e,s)??Promise.resolve(null)}analyticStats(){return this.port?.analyticStats()??null}unloadAnalyticPack(){this.#t=null,this.port?.unloadAnalyticPack()}cameraState(){return this.port?.cameraState()??null}setCameraState(e){return!!this.port?.setCameraState(e)}async loadMeshPack(e,s={}){let r=e instanceof Uint8Array?e.slice():new Uint8Array(e),n=this.port;if(!n){let i=String(s.key??`mesh ${this.#i.size+1}`);return this.#i.set(i,r),null}let a=await n.loadMeshPack(r,s);return a&&this.#i.set(a.key,r),a}meshPacks(){return this.port?.meshPacks()??[]}setMeshPack(e){return this.#s.shown=e??null,this.#s.selection=null,this.port?.setMeshPack(this.#s.shown)??null}setMeshStyle(e){return this.#s.style={...this.#s.style||{},...e||{}},this.port?.setMeshStyle(e)??null}setMeshSelection(e){this.#s.selection=Number.isInteger(e)?e:null,this.port?.setMeshSelection(this.#s.selection)}meshElement(e){return this.port?.meshElement(e)??null}meshElementAt(e,s){return this.port?.meshElementAt(e,s)??null}meshWorst(e){return this.port?.meshWorst(e)??[]}frameMeshElement(e,s){let r=!!this.port?.frameMeshElement(e,s);return r&&(this.#s.selection=Number(e)),r}meshMarkers(){return this.port?.meshMarkers()??[]}meshStats(){return this.port?.meshStats()??null}unloadMeshPack(e){this.#i.delete(String(e)),this.#s.shown===String(e)&&(this.#s.shown=null),this.port?.unloadMeshPack(e)}},h2=Object.freeze(["setSystemScene","setNetEmphasis","frameNetEmphasis","frameAll","frameBoard","frameParts","setMoveMode","setMoveSpace","previewPose","cancelMove","getMoveState","setAssemblyExplode","setMoveSnap","pickSurfaceAt","checkHarnessClashes","setRouteMode","setRouteOptions","clearHarnessPreview","setLabelsVisible","setHelpVisible","isHelpVisible","viewAxis"]),qa=class extends Va{#e=null;#r=null;#n=null;#o=!1;#c=!1;#t=null;#l=0;#a={...fs};attach(e,{moveAllowed:s=!1}={}){this.#o=!!s,super.attach(e)}replay(e){this.shared.gpuBudget!=null&&e.setGpuBudget(Tc(this.shared.gpuBudget)),this.shared.navigationSensitivity!=null&&e.setNavigationSensitivity(this.shared.navigationSensitivity),this.#e&&e.setSystemScene(this.#e),this.#r&&this.#i(e,this.#r),e.setMoveAllowed(this.#o),e.setRouteMode(this.#c),this.#t&&e.setRouteOptions?.({...this.#t}),e.setAssemblyExplode(this.#l),e.setMoveSnap({...this.#a}),this.#n!=null&&e.setLabelsVisible(this.#n)}applySelection(e,s){if(!s){e.clearSelection();return}if(e.focusPlacement(s.occurrence)!=="board")return;let r=Wh(e.nets(),s);r.kind==="board"?e.selectBoardContext():$h(e,r)}setSystemScene(e){this.#e=e||null,e&&this.port?.setSystemScene(e)}setNetEmphasis(e){this.#r=Array.isArray(e)?e:[];let s=this.port;return s?this.#i(s,this.#r):[]}#i(e,s){let r=e.anyEmphasis(),n=e.setEmphasisSets(d2(s));if(!n)return[];let a=e.anyEmphasis(),i=Yh(r,a);return i==="enter"?e.showNetProbe():i==="leave"&&(e.isolating()&&e.setNetIsolation(!1),e.restoreVisibility()),e.isolating()&&a&&e.isolateLitNets(),n}frameNetEmphasis(e=null,s=null){return this.port?.frameNetEmphasis(e,s)??!1}frameAll(){this.port?.frameAll()}frameBoard(e){return this.port?.frameBoard(e)??!1}frameParts(e){return this.port?.frameParts(e)??!1}setMoveAllowed(e){this.#o=!!e,this.port?.setMoveAllowed(this.#o)}setMoveMode(e,s){this.port?.setMoveMode(e,s)}setMoveSpace(e){this.port?.setMoveSpace(e)}checkHarnessClashes(e=0){return this.port?.checkHarnessClashes?.(e)??[]}setRouteMode(e){this.#c=!!e,this.port?.setRouteMode(this.#c)}setRouteOptions(e={}){let s=Number(e?.surfaceOffsetMm),r=Number(e?.snapThresholdMm),n=this.#t??{surfaceOffsetMm:2.5,snapToTrunk:!0,snapThresholdMm:8,pathwaySketch:!1,injectMode:!1,activeBundle:null};this.#t={surfaceOffsetMm:Number.isFinite(s)&&s>=0?s:n.surfaceOffsetMm,snapToTrunk:e?.snapToTrunk!==void 0?!!e.snapToTrunk:n.snapToTrunk,snapThresholdMm:Number.isFinite(r)&&r>0?r:n.snapThresholdMm,pathwaySketch:!!e?.pathwaySketch,injectMode:!!e?.injectMode,activeBundle:e?.activeBundle??null},this.port?.setRouteOptions?.({...this.#t})}clearHarnessPreview(){this.port?.clearHarnessPreview()}previewPose(e){this.port?.previewPose(e)}cancelMove(){this.port?.cancelMove()}getMoveState(){return this.port?.getMoveState()??null}setAssemblyExplode(e){this.#l=Math.max(0,Math.min(1,Number(e)||0)),this.port?.setAssemblyExplode(this.#l)}setMoveSnap(e){this.#a=aa(e,this.#a),this.port?.setMoveSnap({...this.#a})}pickSurfaceAt(e,s,r){return this.port?.pickSurfaceAt(e,s,r)??null}setLabelsVisible(e){this.#n=!!e,this.port?.setLabelsVisible(this.#n)}setHelpVisible(e){this.port?.setHelpVisible(e)}isHelpVisible(){return!!this.port?.isHelpVisible()}viewAxis(e,s=!1){this.port?.viewAxis(e,s)}};function Jh(t){let e=(s,r)=>{for(let n of s)Object.defineProperty(t,n,{configurable:!0,writable:!0,value(...a){return r(this)[n](...a)}})};e(u2,s=>s.activeMode),e(f2,s=>s.modes.board),e(h2,s=>s.modes.system)}var Ic=Object.freeze({viridis:["#440154","#482878","#3e4989","#31688e","#26828e","#1f9e89","#35b779","#6ece58","#b5de2b","#fde725"],inferno:["#000004","#1b0c41","#4a0c6b","#781c6d","#a52c60","#cf4446","#ed6925","#fb9b06","#f7d13d","#fcffa4"],magma:["#000004","#180f3d","#440f76","#721f81","#9e2f7f","#cd4071","#f1605d","#fd9668","#feca8d","#fcfdbf"],plasma:["#0d0887","#46039f","#7201a8","#9c179e","#bd3786","#d8576b","#ed7953","#fb9f3a","#fdca26","#f0f921"],cividis:["#00224e","#123570","#3b496c","#575d6d","#707173","#8a8678","#a59c74","#c3b369","#e1cc55","#fee838"],turbo:["#30123b","#4662d7","#36aaf9","#1ae4b6","#72fe5e","#c8ef34","#faba39","#f66b19","#ca2a04","#7a0403"],coolwarm:["#3b4cc0","#6788ee","#9abbff","#c9d7f0","#edd1c2","#f7a889","#e26952","#b40426"],ember:["#e0e3ed","#ff9e1f","#db141a"],ice:["#f4f7fb","#9ecae1","#2171b5","#08306b"],white:["#fafaf5","#fafaf5"],greys:["#f7f7f7","#bdbdbd","#737373","#252525"]}),bt=256,Rs=Object.freeze({fieldColormap:"viridis",arrowColormap:"ember",arrowDensity:70,arrowWidth:.07,arrowMinLength:.3,arrowOutline:[.05,.05,.07,.85]});function Qh(t){let e=String(t).replace(/^#/,"");if(!/^[0-9a-fA-F]{6}$/.test(e))throw new TypeError(`colour ${t} is not #rrggbb`);return[0,2,4].map(s=>Number.parseInt(e.slice(s,s+2),16)/255)}function Vr(t){if(Array.isArray(t)){if(t.length<2)throw new TypeError("a colormap needs two or more stops");return t.forEach(Qh),[...t]}let e=Ic[t];if(!e)throw new TypeError(`unknown colormap ${t}`);return[...e]}function Ys(t,e=bt){let s=Vr(t).map(Qh),r=new Float32Array(e*4);for(let n=0;n<e;n++){let a=n/(e-1)*(s.length-1),i=Math.min(s.length-2,Math.floor(a)),o=a-i;for(let c=0;c<3;c++)r[n*4+c]=s[i][c]*(1-o)+s[i+1][c]*o;r[n*4+3]=1}return r}function _c(t={},e=Rs){let s={...e,...t||{}};Vr(s.fieldColormap),Vr(s.arrowColormap);let r=(n,a)=>{if(!(Number(s[n])>0&&Number(s[n])<=a))throw new RangeError(`${n} must be in (0, ${a}]`);s[n]=Number(s[n])};if(r("arrowDensity",400),r("arrowWidth",.5),r("arrowMinLength",1),!Array.isArray(s.arrowOutline)||s.arrowOutline.length!==4)throw new TypeError("arrowOutline is [r, g, b, a]");return s}var Js=class{__destroy_into_raw(){let e=this.__wbg_ptr;return this.__wbg_ptr=0,Zh.unregister(this),e}free(){let e=this.__destroy_into_raw();Y.__wbg_analyticpack_free(e,0)}barrelRecords(){let e=Y.analyticpack_barrelRecords(this.__wbg_ptr);return Yr.__wrap(e)}bindingJson(e){let s,r;try{let i=Y.analyticpack_bindingJson(this.__wbg_ptr,e);var n=i[0],a=i[1];if(i[3])throw n=0,a=0,Xa(i[2]);return s=n,r=a,Qr(n,a)}finally{Y.__wbindgen_free(s,r,1)}}headerJson(){let e,s;try{let a=Y.analyticpack_headerJson(this.__wbg_ptr);var r=a[0],n=a[1];if(a[3])throw r=0,n=0,Xa(a[2]);return e=r,s=n,Qr(r,n)}finally{Y.__wbindgen_free(e,s,1)}}lowerSlice(e,s){let r=y2(e,Y.__wbindgen_malloc,Y.__wbindgen_realloc),n=Zr,a=Y.analyticpack_lowerSlice(this.__wbg_ptr,r,n,s);if(a[2])throw Xa(a[1]);return Jr.__wrap(a[0])}constructor(e){let s=m2(e,Y.__wbindgen_malloc),r=Zr,n=Y.analyticpack_new(s,r);if(n[2])throw Xa(n[1]);return this.__wbg_ptr=n[0],Zh.register(this,this.__wbg_ptr,this),this}operationNetIndices(e){let s=Y.analyticpack_operationNetIndices(this.__wbg_ptr,e);var r=_t(s[0],s[1]).slice();return Y.__wbindgen_free(s[0],s[1]*4,4),r}};Symbol.dispose&&(Js.prototype[Symbol.dispose]=Js.prototype.free);var Yr=class t{static __wrap(e){let s=Object.create(t.prototype);return s.__wbg_ptr=e,ep.register(s,s.__wbg_ptr,s),s}__destroy_into_raw(){let e=this.__wbg_ptr;return this.__wbg_ptr=0,ep.unregister(this),e}free(){let e=this.__destroy_into_raw();Y.__wbg_barrelrecords_free(e,0)}floats(){let e=Y.barrelrecords_floats(this.__wbg_ptr);var s=$a(e[0],e[1]).slice();return Y.__wbindgen_free(e[0],e[1]*4,4),s}skipped(){return Y.barrelrecords_skipped(this.__wbg_ptr)>>>0}words(){let e=Y.barrelrecords_words(this.__wbg_ptr);var s=_t(e[0],e[1]).slice();return Y.__wbindgen_free(e[0],e[1]*4,4),s}};Symbol.dispose&&(Yr.prototype[Symbol.dispose]=Yr.prototype.free);var Jr=class t{static __wrap(e){let s=Object.create(t.prototype);return s.__wbg_ptr=e,tp.register(s,s.__wbg_ptr,s),s}__destroy_into_raw(){let e=this.__wbg_ptr;return this.__wbg_ptr=0,tp.unregister(this),e}free(){let e=this.__destroy_into_raw();Y.__wbg_loweredslicerecords_free(e,0)}batches(){let e=Y.loweredslicerecords_batches(this.__wbg_ptr);var s=_t(e[0],e[1]).slice();return Y.__wbindgen_free(e[0],e[1]*4,4),s}contourEdgeOperations(){let e=Y.loweredslicerecords_contourEdgeOperations(this.__wbg_ptr);var s=_t(e[0],e[1]).slice();return Y.__wbindgen_free(e[0],e[1]*4,4),s}contourEdges(){let e=Y.loweredslicerecords_contourEdges(this.__wbg_ptr);var s=$a(e[0],e[1]).slice();return Y.__wbindgen_free(e[0],e[1]*4,4),s}covers(){let e=Y.loweredslicerecords_covers(this.__wbg_ptr);var s=_t(e[0],e[1]).slice();return Y.__wbindgen_free(e[0],e[1]*4,4),s}cutIndices(){let e=Y.loweredslicerecords_cutIndices(this.__wbg_ptr);var s=_t(e[0],e[1]).slice();return Y.__wbindgen_free(e[0],e[1]*4,4),s}edgeCuts(){let e=Y.loweredslicerecords_edgeCuts(this.__wbg_ptr);var s=_t(e[0],e[1]).slice();return Y.__wbindgen_free(e[0],e[1]*4,4),s}fanVertices(){let e=Y.loweredslicerecords_fanVertices(this.__wbg_ptr);var s=$a(e[0],e[1]).slice();return Y.__wbindgen_free(e[0],e[1]*4,4),s}outlineEdges(){let e=Y.loweredslicerecords_outlineEdges(this.__wbg_ptr);var s=$a(e[0],e[1]).slice();return Y.__wbindgen_free(e[0],e[1]*4,4),s}outlineShapes(){let e=Y.loweredslicerecords_outlineShapes(this.__wbg_ptr);var s=_t(e[0],e[1]).slice();return Y.__wbindgen_free(e[0],e[1]*4,4),s}shapeCuts(){let e=Y.loweredslicerecords_shapeCuts(this.__wbg_ptr);var s=_t(e[0],e[1]).slice();return Y.__wbindgen_free(e[0],e[1]*4,4),s}shapes(){let e=Y.loweredslicerecords_shapes(this.__wbg_ptr);var s=_t(e[0],e[1]).slice();return Y.__wbindgen_free(e[0],e[1]*4,4),s}statsJson(){let e,s;try{let r=Y.loweredslicerecords_statsJson(this.__wbg_ptr);return e=r[0],s=r[1],Qr(r[0],r[1])}finally{Y.__wbindgen_free(e,s,1)}}subtractShapes(){return Y.loweredslicerecords_subtractShapes(this.__wbg_ptr)>>>0}};Symbol.dispose&&(Jr.prototype[Symbol.dispose]=Jr.prototype.free);function p2(){return{__proto__:null,"./prism_kicad_analytic_bg.js":{__proto__:null,__wbg___wbindgen_throw_bb96b2010945f0bc:function(e,s){throw new Error(Qr(e,s))},__wbindgen_cast_0000000000000001:function(e,s){return Qr(e,s)},__wbindgen_init_externref_table:function(){let e=Y.__wbindgen_externrefs,s=e.grow(4);e.set(0,void 0),e.set(s+0,void 0),e.set(s+1,null),e.set(s+2,!0),e.set(s+3,!1)}}}}var Zh=typeof FinalizationRegistry>"u"?{register:()=>{},unregister:()=>{}}:new FinalizationRegistry(t=>Y.__wbg_analyticpack_free(t,1)),ep=typeof FinalizationRegistry>"u"?{register:()=>{},unregister:()=>{}}:new FinalizationRegistry(t=>Y.__wbg_barrelrecords_free(t,1)),tp=typeof FinalizationRegistry>"u"?{register:()=>{},unregister:()=>{}}:new FinalizationRegistry(t=>Y.__wbg_loweredslicerecords_free(t,1));function $a(t,e){return t=t>>>0,b2().subarray(t/4,t/4+e)}function _t(t,e){return t=t>>>0,g2().subarray(t/4,t/4+e)}var Hr=null;function b2(){return(Hr===null||Hr.byteLength===0)&&(Hr=new Float32Array(Y.memory.buffer)),Hr}function Qr(t,e){return x2(t>>>0,e)}var qr=null;function g2(){return(qr===null||qr.byteLength===0)&&(qr=new Uint32Array(Y.memory.buffer)),qr}var Wr=null;function Xr(){return(Wr===null||Wr.byteLength===0)&&(Wr=new Uint8Array(Y.memory.buffer)),Wr}function m2(t,e){let s=e(t.length*1,1)>>>0;return Xr().set(t,s/1),Zr=t.length,s}function y2(t,e,s){if(s===void 0){let o=$r.encode(t),c=e(o.length,1)>>>0;return Xr().subarray(c,c+o.length).set(o),Zr=o.length,c}let r=t.length,n=e(r,1)>>>0,a=Xr(),i=0;for(;i<r;i++){let o=t.charCodeAt(i);if(o>127)break;a[n+i]=o}if(i!==r){i!==0&&(t=t.slice(i)),n=s(n,r,r=i+t.length*3,1)>>>0;let o=Xr().subarray(n+i,n+r),c=$r.encodeInto(t,o);i+=c.written,n=s(n,r,i,1)>>>0}return Zr=i,n}function Xa(t){let e=Y.__wbindgen_externrefs.get(t);return Y.__externref_table_dealloc(t),e}var Ya=new TextDecoder("utf-8",{ignoreBOM:!0,fatal:!0});Ya.decode();var v2=2146435072,Rc=0;function x2(t,e){return Rc+=e,Rc>=v2&&(Ya=new TextDecoder("utf-8",{ignoreBOM:!0,fatal:!0}),Ya.decode(),Rc=e),Ya.decode(Xr().subarray(t,t+e))}var $r=new TextEncoder;"encodeInto"in $r||($r.encodeInto=function(t,e){let s=$r.encode(t);return e.set(s),{read:t.length,written:s.length}});var Zr=0,w2,M2,Y;function k2(t,e){return M2=t,Y=t.exports,w2=e,Hr=null,qr=null,Wr=null,Y.__wbindgen_start(),Y}async function S2(t,e){if(typeof Response=="function"&&t instanceof Response){if(!t.ok)throw new Error(`failed to fetch Wasm: ${t.status} ${t.statusText} fetching '${t.url}'`);if(typeof WebAssembly.instantiateStreaming=="function")try{return await WebAssembly.instantiateStreaming(t,e)}catch(n){if(s(t.type)&&t.headers.get("Content-Type")!=="application/wasm")console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n",n);else throw n}let r=await t.arrayBuffer();return await WebAssembly.instantiate(r,e)}else{let r=await WebAssembly.instantiate(t,e);return r instanceof WebAssembly.Instance?{instance:r,module:t}:r}function s(r){switch(r){case"basic":case"cors":case"default":return!0}return!1}}async function sp(t){if(Y!==void 0)return Y;t!==void 0&&(Object.getPrototypeOf(t)===Object.prototype?{module_or_path:t}=t:console.warn("using deprecated parameters for the initialization function; pass a single object instead")),t===void 0&&(t=new URL("prism_kicad_analytic_bg.wasm",import.meta.url));let e=p2();(typeof t=="string"||typeof Request=="function"&&t instanceof Request||typeof URL=="function"&&t instanceof URL)&&(t=fetch(t));let{instance:s,module:r}=await S2(await t,e);return k2(s,r)}var rp={schema:"prism.vendored_wasm.a0",purpose:"Reads materialization packs (kicad_monkey.materialization.a1 and a0) in the browser and lowers their slices for the analytic renderer.",source:{repository:"this repository",crate:"prism-kicad-wasm",native_src_rs_tree:"d8f684e585bc47d497a1be2034e52cb86ae3c61f",license:"MIT"},build:{target:"wasm32-unknown-unknown",profile:"release",features:["materialization"],wasm_bindgen:"0.2.127",rustc:"rustc 1.98.0 (88d9e12ae 2026-08-18)",command:"node scripts/build-analytic-wasm.mjs"},files:{"prism_kicad_analytic.js":"c93b31ad6ad5e7bc4ef2b0e658e1f514c81a9124dfc6a42db5ea1c5fa96d5fd9","prism_kicad_analytic_bg.wasm":"ff0e82c8f0083a32dd47bd265aff6d4a3f0ce0972f8080d9144cc9fd1e410934"}};var np="prism-kicad-analytic.wasm",T2=Object.freeze(["kicad_monkey.materialization.a1","kicad_monkey.materialization.a0"]),Bs=1e3,Bc=null;function Qs(){return String(rp.files?.["prism_kicad_analytic_bg.wasm"]||"").slice(0,16)}function cp(){let t=Qs();try{return new URL(`${np}?v=${t}`,import.meta.url)}catch{return`/${np}?v=${t}`}}function A2(t=cp()){return Bc??=sp({module_or_path:t}).catch(e=>{throw Bc=null,e}),Bc}function I2(t,e,s=Bs){let r=t.lowerSlice(e,s);try{return{shapes:new Uint32Array(r.shapes()),subtractShapes:r.subtractShapes(),fanVertices:new Float32Array(r.fanVertices()),covers:new Uint32Array(r.covers()),batches:new Uint32Array(r.batches()),contourEdges:new Float32Array(r.contourEdges()),contourEdgeOperations:new Uint32Array(r.contourEdgeOperations()),shapeCuts:new Uint32Array(r.shapeCuts()),edgeCuts:new Uint32Array(r.edgeCuts()),cutIndices:new Uint32Array(r.cutIndices()),outlineEdges:new Float32Array(r.outlineEdges()),outlineShapes:new Uint32Array(r.outlineShapes()),stats:JSON.parse(r.statsJson())}}finally{r.free()}}function en(){return String(cp())}async function tn(t,{wasm:e}={}){await A2(e);let s=new Js(t instanceof Uint8Array?t:new Uint8Array(t)),r=JSON.parse(s.headerJson());if(!T2.includes(r.schema))throw new Error(`unsupported materialization schema ${r.schema}`);return{header:r,lowerSlice(n,a=Bs){return I2(s,n,a)},barrels(){let n=s.barrelRecords();try{return{floats:new Float32Array(n.floats()),words:new Uint32Array(n.words()),skipped:n.skipped()}}finally{n.free()}},binding(n){return JSON.parse(s.bindingJson(n))},netIndices(){return new Uint32Array(s.operationNetIndices(Zs(r)))},free(){s.free()}}}function Zs(t){return(t.chunks||[]).reduce((e,s)=>e+Number(s.operation_count||0),0)}function _2(t,e){let s=null;for(let r of t.chunks||[]){if(r.slice_key!==e)continue;let n=r.bounds,a=[n.min_x_nm,n.min_y_nm,n.max_x_nm,n.max_y_nm].map(i=>i/1e6);s=s?[Math.min(s[0],a[0]),Math.min(s[1],a[1]),Math.max(s[2],a[2]),Math.max(s[3],a[3])]:a}return s}var R2={conductor:"copper",solder_mask:"mask",silkscreen:"silk",paste:"paste",dielectric:"dielectric"},lp=1e-6,dp=2e-6,ap=1e-7,ip={"fr4 natural":[109,116,75],"ptfe natural":[252,252,250],polyimide:[205,130,0],"phenolic natural":[92,17,6],aluminum:[213,213,213]};function B2(t){let e=String(t||"").trim(),s=/^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(e);return[...(s?[0,2,4].map(n=>parseInt(s[1].slice(n,n+2),16)):ip[e.toLowerCase()]||ip["fr4 natural"]).map(n=>n/255),1]}function up(t,e,s=0){let r=new Map((e||[]).map(u=>[String(u.name),u])),n=[...t.stack?.slices||[]].sort((u,m)=>u.order-m.order),a=n.filter(u=>u.role==="conductor"),i=u=>Number(r.get(String(u?.kicad_layer||""))?.id||0),o=i(a[0]),c=i(a[a.length-1]),l=[],d=[];for(let u of n){let m=R2[u.role],p=r.get(String(u.kicad_layer||"")),y=_2(t,u.key);if(!m||!p||!y){m&&d.push(u.key);continue}let v=Number(p.z_mm||0)/1e3+s,x=(Number(p.thickness_mm)||Number(u.thickness_nm||0)/1e6)/2e3,M=u.side==="back"||m!=="dielectric"&&m!=="copper"&&v<s,S={key:u.key,role:m,layerId:Number(p.id),side:u.side||null,bounds:y};if(m==="dielectric"){S.color=B2(p.color);let T=[...a].reverse().find(R=>R.order<u.order),A=a.find(R=>R.order>u.order),_=[i(T)||i(A),i(A)||i(T)],I={zTop:v+x,zBottom:v-x};l.push({...S,...I,face:"top",z:v+x-ap,faceDown:!1,outer:!1,offsetLayers:_}),l.push({...S,...I,face:"bottom",z:v-x+ap,faceDown:!0,outer:!1,offsetLayers:_})}else if(m==="copper"){let T=a.indexOf(u),A=T===a.length-1&&a.length>1,_=T===0||A,I={...S,bottom:A,outer:_,zTop:v+x,zBottom:v-x,offsetLayers:[Number(p.id),Number(p.id)]};l.push({...I,face:"top",z:v+x,faceDown:!1,mark:_&&!A,walls:!A}),l.push({...I,face:"bottom",z:v-x,faceDown:!0,mark:A,walls:A})}else{let T=m==="silk"?dp:m==="paste"?lp:0,A=M?c:o;l.push({...S,z:M?v-x-T:v+x+T,faceDown:M,outer:!1,thickness:x*2,offsetLayers:[A,A]})}}N2(l);let f=l.filter(u=>u.role==="dielectric"),h=f.filter(u=>!u.faceDown).sort((u,m)=>m.z-u.z)[0],g=f.filter(u=>u.faceDown).sort((u,m)=>u.z-m.z)[0];for(let u of f)u.skin=u===h||u===g;let b={dielectric:0,copper:1,mask:2,paste:3,silk:4};return l.sort((u,m)=>b[u.role]-b[m.role]),{planned:l,unmatched:d}}function N2(t){for(let e of t){if(e.role!=="mask"&&e.role!=="silk"&&e.role!=="paste")continue;let s=t.find(c=>c.role==="copper"&&c.mark&&c.faceDown===e.faceDown);if(!s)continue;let r=e.faceDown?-1:1,n=e.faceDown?s.zTop:s.zBottom,a=e.faceDown?s.zBottom:s.zTop,o=t.find(c=>c.role==="mask"&&c.faceDown===e.faceDown)?.thickness||0;e.role==="mask"?(e.coat=o,e.zLow=n+r*o):e.role==="silk"?e.zLow=n+r*(o+dp):e.z=a+r*lp}}function Pc(t,e){let s=new Float32Array(Math.max(1,e)).fill(Number.NaN);if(ArrayBuffer.isView(t)||Array.isArray(t))for(let r=0;r<Math.min(e,t.length);r+=1)s[r]=Number(t[r]);else for(let[r,n]of Object.entries(t||{})){let a=Number(r);Number.isInteger(a)&&a>=0&&a<e&&(s[a]=Number(n))}return s}function er(t){let e=1/0,s=-1/0;for(let r of t)Number.isFinite(r)&&(e=Math.min(e,r),s=Math.max(s,r));return Number.isFinite(e)?[e,s]:[0,1]}function Qa(t){let e=new Map,s=1e3;for(let r of t.slices||[]){if(!(r.nx>0&&r.ny>0)||r.values.length!==r.nx*r.ny)throw new Error(`grid field slice ${r.slice_key} has ${r.values.length} values for ${r.nx} x ${r.ny} cells`);e.set(r.slice_key,{originMm:[(t.origin_x_m+r.ix0*t.dx_m)*s,(t.origin_y_m+r.iy0*t.dy_m)*s],pitchMm:[t.dx_m*s,t.dy_m*s],width:r.nx,height:r.ny,values:r.values})}return e}function fp(t){let e=new Map;for(let r of t||[])e.has(r.slice_key)||e.set(r.slice_key,[]),e.get(r.slice_key).push(r);let s=new Map;for(let[r,n]of e){let a=Number(n[0].pitch_nm);if(!(a>0)||n.some(h=>Number(h.pitch_nm)!==a))throw new Error(`field tiles of ${r} must share one positive pitch`);let i=Math.min(...n.map(h=>h.origin_nm[0])),o=Math.min(...n.map(h=>h.origin_nm[1])),c=(h,g)=>{let b=(h-g)/a;if(!Number.isInteger(b))throw new Error(`field tile of ${r} is off its pitch grid`);return b},l=Math.max(...n.map(h=>c(h.origin_nm[0],i)+h.width)),d=Math.max(...n.map(h=>c(h.origin_nm[1],o)+h.height)),f=new Float32Array(l*d).fill(Number.NaN);for(let h of n){let g=c(h.origin_nm[0],i),b=c(h.origin_nm[1],o);for(let u=0;u<h.height;u+=1)f.set(h.values.subarray?h.values.subarray(u*h.width,(u+1)*h.width):h.values.slice(u*h.width,(u+1)*h.width),(b+u)*l+g)}s.set(r,{originMm:[i/1e6,o/1e6],pitchMm:a/1e6,width:l,height:d,values:f})}return s}var Nc=8,Ja=8,op=4294967295,C2=Object.freeze({unplated:2,tentedFront:4,tentedBack:8,coveredFront:16,coveredBack:32,pluggedFront:64,pluggedBack:128,filled:256,capped:512,castellated:1024}),Cc=16;function O2(t,e,s){let r=null;for(let n=0;t&&n+3<t.length;n+=4){let a=[t[n],t[n+1]],i=[t[n+2],t[n+3]],o=[i[0]-a[0],i[1]-a[1]],c=o[0]*o[0]+o[1]*o[1];if(c<=0)continue;let l=Math.max(0,Math.min(1,((e[0]-a[0])*o[0]+(e[1]-a[1])*o[1])/c)),d=Math.hypot(e[0]-a[0]-l*o[0],e[1]-a[1]-l*o[1]);if(d>s||r&&d>=r.distance)continue;let f=Math.sqrt(c),h=[o[1]/f,o[0]/f];r={distance:d,normal:h,offset:(h[0]*a[0]-h[1]*a[1])/1e3}}return r&&{normal:r.normal,offset:r.offset}}function hp(t,e,s,r=null){let n=(t.stack?.slices||[]).filter(g=>g.role==="conductor").sort((g,b)=>g.order-b.order),a=new Map((s||[]).filter(g=>g.role===void 0||g.role==="copper").map(g=>[g.key,g])),i=g=>{let b=a.get(g.key);if(!b)return null;if(b.zTop!==void 0)return{top:b.zTop,bottom:b.zBottom,layerId:b.layerId};let u=Number(g.thickness_nm||0)/1e9;return b.bottom?{top:b.z+u,bottom:b.z,layerId:b.layerId}:{top:b.z,bottom:b.z-u,layerId:b.layerId}},o=Math.floor(e.floats.length/Nc),c=new ArrayBuffer(o*Cc*4),l=new Float32Array(c),d=new Uint32Array(c),f=0,h=e.skipped||0;for(let g=0;g<o;g+=1){let b=e.floats.subarray(g*Nc,(g+1)*Nc),u=e.words.subarray(g*Ja,(g+1)*Ja),[m,p]=[Math.min(u[1],u[2]),Math.max(u[1],u[2])],y=n.filter(T=>T.order>=m&&T.order<=p&&(u[3]===op||T.order>u[3])&&(u[4]===op||T.order<u[4])),v=y.length?i(y[0]):null,x=y.length?i(y[y.length-1]):null;if(!v||!x){h+=1;continue}let M=f*Cc;l.set([b[0]/1e3,-b[1]/1e3,b[2]/1e3,-b[3],b[4]/1e3,b[5]/1e3,v.top,x.bottom],M),d.set([u[0],v.layerId,x.layerId,u[5]],M+8);let S=u[5]&C2.castellated?O2(r,[b[0],b[1]],b[4]+b[2]):null;l.set(S?[S.normal[0],S.normal[1],S.offset,0]:[0,0,1,0],M+12),f+=1}return{data:c.slice(0,f*Cc*4),count:f,skipped:h}}var Oc=12,P2=0,F2=1;function pp(t,e,s,r=0){let n=(s||[]).filter(g=>g.role==="soldermask").map(g=>Number(g.z_mm)/1e3+r+Math.sign(Number(g.z_mm))*Number(g.thickness_mm||0)/2e3),a=n.length?Math.max(...n):null,i=n.length?Math.min(...n):null,o=t.filter(g=>g.role==="dielectric"&&g.face==="top"&&e.get(g.key)?.contourEdges?.length),c=[],l=(g,b,u,m,p,y)=>{let v=e.get(g.key).contourEdges;for(let x=0;x+3<v.length;x+=4)c.push([v[x],v[x+1],v[x+2],v[x+3],b,u,m,p,y])};for(let g of o)l(g,g.zTop,g.zBottom,g.offsetLayers[0],g.offsetLayers[1],P2);for(let g of t.filter(b=>b.role==="copper"&&b.face==="top")){let b=x=>Math.min(Math.abs(x.zBottom-g.zTop),Math.abs(x.zTop-g.zBottom)),u=[...o].sort((x,M)=>b(x)-b(M))[0];if(!u)continue;let m=g.outer&&!g.bottom,p=g.outer&&g.bottom,y=m&&a!=null?Math.max(a,g.zTop):g.zTop,v=p&&i!=null?Math.min(i,g.zBottom):g.zBottom;l(u,y,v,g.layerId,g.layerId,F2)}let d=new ArrayBuffer(c.length*Oc*4),f=new Float32Array(d),h=new Uint32Array(d);return c.forEach(([g,b,u,m,p,y,v,x,M],S)=>{f.set([g/1e3,-b/1e3,u/1e3,-m/1e3,p,y,0,0],S*Oc),h.set([v,x,M,0],S*Oc+8)}),{data:d,count:c.length}}function bp(t,e){let s=new Map;for(let o of e||[])for(let c of o?.aliases||[])s.has(String(c))||s.set(String(c),Number(o.id));for(let o of e||[])o?.name&&s.set(String(o.name),Number(o.id));let r=t.header.nets||[];if(typeof t.netIndices=="function"){let o=new Uint32Array(r.length+1);r.forEach((d,f)=>{o[f+1]=s.get(d.name??d.key)||s.get(d.key)||0});let c=t.netIndices(),l=new Uint32Array(c.length);for(let d=0;d<c.length;d+=1)l[d]=o[c[d]];return l}let n=new Map(r.map(o=>[o.key,o.name])),a=Zs(t.header),i=new Uint32Array(a);for(let o=0;o<a;o+=1){let c=t.binding(o)?.net_key;c&&(i[o]=s.get(n.get(c)??c)||0)}return i}var gp={Uint32Array,Float32Array},sn=".board";function mp(t,e,s){return{header:t,barrelFloats:e.floats,barrelWords:e.words,barrelSkipped:e.skipped,netIndices:s}}function Za(t,e,s,r){return`analytic-lowered-a1/${t}/${e}/${s}/${r}`}function L2(t){let e=[],s=[];for(let[d,f]of Object.entries(t)){if(!ArrayBuffer.isView(f))continue;let h=f.constructor.name;if(!gp[h])throw new TypeError(`cannot cache a ${h} (${d})`);e.push({name:d,kind:h,length:f.length}),s.push(new Uint8Array(f.buffer,f.byteOffset,f.byteLength))}let r=Object.fromEntries(Object.entries(t).filter(([,d])=>!ArrayBuffer.isView(d))),n=new TextEncoder().encode(JSON.stringify({fields:e,rest:r})),a=Math.ceil(n.length/4)*4,i=8+a+s.reduce((d,f)=>d+Math.ceil(f.length/4)*4,0),o=new Uint8Array(i),c=new DataView(o.buffer);c.setUint32(0,1280527440,!0),c.setUint32(4,n.length,!0),o.set(n,8);let l=8+a;for(let d of s)o.set(d,l),l+=Math.ceil(d.length/4)*4;return o}function ei(t){let e=t instanceof Uint8Array?t:new Uint8Array(t);if(e.length<8)return null;let s=new DataView(e.buffer,e.byteOffset,e.byteLength);if(s.getUint32(0,!0)!==1280527440)return null;let r=s.getUint32(4,!0),n;try{n=JSON.parse(new TextDecoder().decode(e.subarray(8,8+r)))}catch{return null}let a={...n.rest},i=8+Math.ceil(r/4)*4;for(let{name:o,kind:c,length:l}of n.fields){let d=gp[c];if(!d)return null;let f=l*d.BYTES_PER_ELEMENT;if(i+f>e.length||(e.byteOffset+i)%d.BYTES_PER_ELEMENT)return null;a[o]=new d(e.buffer,e.byteOffset+i,l),i+=Math.ceil(f/4)*4}return a}async function rn(t,{cacheKey:e,wasmKey:s,toleranceNm:r},n){let a=new Map;return!t?.read||!e||await Promise.all(n.map(async i=>{try{let o=await t.read(Za(e,s,r,i)),c=o?ei(o):null;c&&a.set(i,c)}catch{}})),a}function Fc(t,{cacheKey:e,wasmKey:s,toleranceNm:r},n){return!t?.write||!e?Promise.resolve():Promise.all([...n].map(([a,i])=>t.write(Za(e,s,r,a),i instanceof Uint8Array?i:L2(i)).catch(()=>{}))).then(()=>{})}function yp(t,e,s){return`analytic-lowered-a1/${t}/${e}/${s}/.complete`}async function vp(t,{cacheKey:e,wasmKey:s,toleranceNm:r}){if(!t?.read||!e)return!1;try{return!!await t.read(yp(e,s,r))}catch{return!1}}async function xp(t,{cacheKey:e,wasmKey:s,toleranceNm:r},n=Promise.resolve()){!t?.write||!e||(await n,await t.write(yp(e,s,r),new Uint8Array([1])).catch(()=>{}))}var j2="prism-semantic-viewer-lower.js",ti=3;function D2(){if(typeof Worker>"u")return null;try{let t=new URL(import.meta.url),e=t.searchParams.get("v");return new URL(`${j2}${e?`?v=${e}`:""}`,t)}catch{return null}}function si(t,e=globalThis.navigator?.hardwareConcurrency||4){return Math.max(1,Math.min(ti,Math.max(1,e-1),t))}function U2(t,e,s){let r=Array.from({length:Math.max(1,s)},()=>({keys:[],load:0})),n=new Map(t.map((i,o)=>[i,o])),a=[...t].sort((i,o)=>(e.get(o)||1)-(e.get(i)||1)||n.get(i)-n.get(o));for(let i of a){let o=r.reduce((c,l)=>l.load<c.load?l:c,r[0]);o.keys.push(i),o.load+=e.get(i)||1}return r.filter(i=>i.keys.length).map(i=>i.keys.sort((o,c)=>n.get(o)-n.get(c)))}function wp(t){let e=new Map;for(let s of t?.chunks||[])e.set(s.slice_key,(e.get(s.slice_key)||0)+Number(s.operation_count||0));return e}var Lc=new Map;function Dc(t){if(!Lc.has(t)){let e=typeof WebAssembly?.compileStreaming=="function"&&typeof fetch=="function"?WebAssembly.compileStreaming(fetch(t)).catch(()=>null):Promise.resolve(null);Lc.set(t,e)}return Lc.get(t)}var nn=class t{static start(e,s,r=si(ti)){let n=D2();if(!n||typeof s!="string")return null;let a=[],i=Dc(s);for(let o=0;o<r;o+=1){let c;try{c=new Worker(n,{type:"module",name:`analytic-lower-${o}`})}catch{break}let l={worker:c,pending:new Map,alive:!0};c.onmessage=({data:f})=>{let h=l.pending.get(f.id);l.pending.delete(f.id),h?.(f)},c.onerror=f=>{f.preventDefault?.(),jc(l,"worker failed")},l.opened=new Promise(f=>l.pending.set(0,h=>f(h.error?null:h.header)));let d=(e instanceof Uint8Array?e:new Uint8Array(e)).slice();i.then(f=>c.postMessage({type:"open",bytes:d.buffer,wasmUrl:s,wasmModule:f},[d.buffer])),a.push(l)}return a.length?new t(a):null}constructor(e){this.members=e,this.nextId=1}async header(){for(let e of this.members){let s=await e.opened;if(s&&e.alive)return s}return null}async host(){for(let e of this.members)if(await e.opened&&e.alive)return e;return null}async ask(e,s={},r=[],n=null){let a=n||await this.host();if(!a)throw new Error("no lowering worker has the pack open");return new Promise((i,o)=>{let c=this.nextId++;a.pending.set(c,l=>l.error?o(new Error(l.error)):i(l)),a.worker.postMessage({type:e,id:c,...s},r)})}async steps(e,s=null,r=[]){let n=[];for(let o of this.members)await o.opened&&o.alive&&n.push(o);let a=(o,c)=>Object.fromEntries(c.map(l=>[l,ArrayBuffer.isView(o[l])?o[l].slice():o[l]])),i=["shapes","subtractShapes","contourEdges","contourEdgeOperations","outlineEdges","outlineShapes"];return Promise.all(e.map(([o,c],l)=>{if(!n.length)return null;let d={key:r[l],store:s?.identity??null,copper:a(o,i),mask:a(c,["shapes","subtractShapes"])},f=n[l%n.length];return s&&s.writes.push(this.stored(f,this.nextId,s)),this.ask("step",d,[],f).then(h=>h.step,()=>null)}))}stored(e,s,r){return new Promise(n=>e.pending.set(-s,a=>{for(let[i,o]of a.stored||[])r.adopt(i,o);n()}))}async release(){let e=await this.host();for(let s of this.members)s!==e&&jc(s,"worker released");this.members=e?[e]:[]}async lower(e,s,r=new Map,n=null){if(!e.length)return new Map;let a=await Promise.all(this.members.map(d=>d.opened)),i=this.members.filter((d,f)=>a[f]&&d.alive);if(!i.length)return null;let o=U2(e,r,i.length),c=await Promise.all(o.map((d,f)=>new Promise(h=>{let g=i[f],b=this.nextId++;n&&n.writes.push(this.stored(g,b,n)),g.pending.set(b,u=>h(u.error?null:new Map(Object.entries(u.lowered)))),g.worker.postMessage({type:"lower",id:b,keys:d,toleranceNm:s,store:n?.identity??null})})));if(c.every(d=>d===null))return null;let l=new Map;for(let d of c)for(let[f,h]of d||[])l.set(f,h);return l}close(){for(let e of this.members)jc(e,"worker closed");this.members=[]}};function jc(t,e){t.alive=!1,t.worker.terminate();let s=[...t.pending.values()];t.pending.clear();for(let r of s)r({error:e})}async function Mp(t){let e=await t.header();if(!e)return null;let s=Zs(e);return{header:e,hosted:!0,async barrels(){return(await t.ask("barrels")).barrels},async netIndices(){return(await t.ask("netIndices",{count:s})).indices},async binding(r){return(await t.ask("binding",{index:r})).binding},free(){t.close()}}}function kp(t,e){return{header:t.header,hosted:!0,async barrels(){return{floats:t.barrelFloats,words:t.barrelWords,skipped:t.barrelSkipped}},async netIndices(){return t.netIndices},async binding(s){if(!e)throw new Error("no worker holds the pack");return(await e.ask("binding",{index:s})).binding},free(){e?.close()}}}async function Sp(t,e,s,r,{weights:n=new Map,workers:a}={}){if(!e.length)return new Map;let i=nn.start(t,r,a??si(e.length));if(!i)return null;try{return await i.lower(e,s,n)}finally{i.close()}}function Ep(t,e){let s=new Float32Array(t.buffer,t.byteOffset+e*20*4,20),[r,n,a,i,o,c]=[s[4],s[5],s[6],s[7],s[8],s[9]],l=[1/0,1/0,-1/0,-1/0];for(let[d,f]of[[s[10],s[11]],[s[12],s[11]],[s[10],s[13]],[s[12],s[13]]]){let h=r*d+n*f+o,g=a*d+i*f+c;l[0]=Math.min(l[0],h),l[1]=Math.min(l[1],g),l[2]=Math.max(l[2],h),l[3]=Math.max(l[3],g)}return l}function Ap(t){let e=t.contourEdges||new Float32Array(0),s=t.contourEdgeOperations||new Uint32Array(0),r=t.shapeCuts||new Uint32Array(0),n=t.edgeCuts||new Uint32Array(0),a=t.cutIndices||new Uint32Array(0),i=r.length,o=new Uint32Array(Math.max(1,i+a.length));for(let m=0;m<i;m+=2)o[m]=r[m]+i,o[m+1]=r[m+1];o.set(a,i);let c=t.outlineEdges||new Float32Array(0),l=t.outlineShapes||new Uint32Array(0),d=Math.min(e.length/4,s.length),f=new Uint32Array(Math.max(1,d+l.length)*7),h=new Uint32Array(e.buffer,e.byteOffset,e.length),g=0;for(let m=0;m<d;m+=1){if(s[m]&2147483648)continue;let p=g*7;f[p]=h[m*4],f[p+1]=h[m*4+1],f[p+2]=h[m*4+2],f[p+3]=h[m*4+3],f[p+4]=s[m],f[p+5]=(n[m*2]??0)+i,f[p+6]=n[m*2+1]??0,g+=1}let b=g,u=new Uint32Array(c.buffer,c.byteOffset,c.length);for(let m=0;m<l.length;m+=1){let p=g*7;f[p]=u[m*4],f[p+1]=u[m*4+1],f[p+2]=u[m*4+2],f[p+3]=u[m*4+3],f[p+4]=(1073741824|l[m])>>>0,g+=1}return{edgeWords:f,cutWords:o,regionEdges:b,skirtEdges:g-b}}function Uc(t){return t.edgeWords?t:Object.assign(t,Ap(t))}function Ip(t,e,s=.05){let r=e.shapes.subarray(0,e.subtractShapes*20),n=t.shapes.length/20,a=new Uint32Array(t.shapes.length+r.length);a.set(t.shapes),a.set(r,t.shapes.length);let i=r.length/20,o=new Float64Array(i*4),[c,l,d,f]=[1/0,1/0,-1/0,-1/0];for(let B=0;B<i;B+=1){let O=Ep(r,B);o.set(O,B*4),c=Math.min(c,O[0]),l=Math.min(l,O[1]),d=Math.max(d,O[2]),f=Math.max(f,O[3])}let[h,g]=[Math.floor(c),Math.floor(l)],b=i?Math.floor(d)-h+1:0,u=i?Math.floor(f)-g+1:0,m=(B,O,P)=>Math.min(P-1,Math.max(0,Math.floor(B)-O)),p=new Uint32Array(b*u+1),y=(B,O)=>{let[P,F]=[m(o[B*4],h,b),m(o[B*4+2],h,b)],[K,$]=[m(o[B*4+1],g,u),m(o[B*4+3],g,u)];for(let W=P;W<=F;W+=1)for(let J=K;J<=$;J+=1)O(W*u+J)};for(let B=0;B<i;B+=1)y(B,O=>{p[O+1]+=1});for(let B=0;B<b*u;B+=1)p[B+1]+=p[B];let v=new Uint32Array(p[b*u]),x=p.slice(0,b*u);for(let B=0;B<i;B+=1)y(B,O=>{v[x[O]++]=B});let M=[],S=[],T=new Uint32Array(i),A=0,_=(B,O,P,F)=>{let K=M.length;if(A+=1,i&&Math.floor(P)>=h&&Math.floor(B)<=h+b-1&&Math.floor(F)>=g&&Math.floor(O)<=g+u-1){let[$,W]=[m(B,h,b),m(P,h,b)],[J,re]=[m(O,g,u),m(F,g,u)];for(let ee=$;ee<=W;ee+=1)for(let ae=J;ae<=re;ae+=1){let ue=ee*u+ae;for(let ce=p[ue];ce<p[ue+1];ce+=1){let be=v[ce];T[be]!==A&&(T[be]=A,o[be*4]<=P&&B<=o[be*4+2]&&o[be*4+1]<=F&&O<=o[be*4+3]&&M.push(n+be))}}}S.push(K,M.length-K)};for(let B=t.subtractShapes;B<n;B+=1){let O=Ep(t.shapes,B);_(O[0]-s,O[1]-s,O[2]+s,O[3]+s)}let I=n-t.subtractShapes,R=t.contourEdges||new Float32Array(0);for(let B=0;B+3<R.length;B+=4)_(Math.min(R[B],R[B+2])-s,Math.min(R[B+1],R[B+3])-s,Math.max(R[B],R[B+2])+s,Math.max(R[B+1],R[B+3])+s);let N=Ap({...t,shapeCuts:new Uint32Array(S.slice(0,I*2)),edgeCuts:new Uint32Array(S.slice(I*2)),cutIndices:new Uint32Array(M)});return{shapes:a,...N}}function _p(t){let e=[];for(let s of t){if(s.role!=="mask"||s.zLow===void 0)continue;let r=t.find(n=>n.role==="copper"&&n.mark&&n.faceDown===s.faceDown);r&&e.push([s,r])}return e}function ri(t,e){return`step:${t.key}:${e.key}`}function Rp(t){let e=t.contourEdges||new Float32Array(0),s=t.contourEdgeOperations||new Uint32Array(0),r=[];for(let f=0;f<s.length&&f*4+3<e.length;f+=1)s[f]&2147483648||r.push(f);if(!r.length)return null;let[n,a]=[e[r[0]*4],e[r[0]*4+1]],i=new Float32Array(r.length*6),o=[1/0,1/0,-1/0,-1/0],c=new Float32Array(r.length*4),l=new Uint32Array(r.length);r.forEach((f,h)=>{let[g,b,u,m]=e.subarray(f*4,f*4+4);i.set([n,a,g,b,u,m],h*6),c.set([g,b,u,m],h*4),l[h]=s[f],o[0]=Math.min(o[0],g,u),o[1]=Math.min(o[1],b,m),o[2]=Math.max(o[2],g,u),o[3]=Math.max(o[3],b,m)});let d=new Uint32Array(6);return d[0]=s[r[0]],d.set(new Uint32Array(Float32Array.from(o).buffer),2),Uc({shapes:new Uint32Array(0),subtractShapes:0,fanVertices:i,covers:d,batches:new Uint32Array([0,0,r.length*3,0,1]),contourEdges:c,contourEdgeOperations:l})}var z2=5e3,Fp=["shapes","covers","fans","edges","cuts"];function G2(t){return t.role==="copper"&&!t.outer||t.role==="dielectric"&&!t.skin}var fi={color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}};function zc(t){let e=Float32Array.from(t);for(let s=0;s<e.length;s+=1)Number.isFinite(e[s])||(e[s]=3e38);return e}var ai=2,K2=[.5,.55,.64],V2=.5,H2=5e-4,q2={mask:"soldermask",silk:"silkscreen",paste:"paste"};function W2(t,e){let s=q2[e.role];return!!(t?.size&&s)&&t.has($2(s,e.faceDown?"back":"front"))}function X2(t,e){let s=e?.soldermask?.front;return!t.soldermask&&s?.length>=3&&(t.soldermask={color:s,metallic:0,roughness:.6}),!t.paste&&e?.paste?.length>=3&&(t.paste={color:e.paste,metallic:0,roughness:.45}),!t.silkscreen&&e?.silkscreen?.length>=3&&(t.silkscreen={color:e.silkscreen,metallic:0,roughness:.8}),t}function $2(t,e){return`${t}:${e}`}var Y2=128*1048576,Vc=class{constructor(e){this.budget=e,this.entries=new Map,this.generation=0}texture(e,s){let r=e.values,n=this.entries.get(r);return n?this.entries.delete(r):n={texture:s(),bytes:e.width*e.height*4},n.used=this.generation,this.entries.set(r,n),n.texture}bytes(){let e=0;for(let s of this.entries.values())e+=s.bytes;return e}trim(){let e=this.bytes();for(let[s,r]of this.entries){if(e<=this.budget)break;r.used!==this.generation&&(r.texture.destroy(),e-=r.bytes,this.entries.delete(s))}this.generation+=1}clear(){for(let e of this.entries.values())e.texture.destroy();this.entries.clear()}},cn=.3,J2=2.5,Q2=3.5,Le=8,ge=Le*Le,ln=512,Z2=256,Kp=1536,dn=512,ii=15e-5,oi=1e-5,ci=1e-4;function li(t,e,s,r,n,a,i){for(let o=0;o<6;o+=1){let c=t[o],l=c[0],d=c[1],f=c[2],h=c[3],g=l>=0?n:e,b=d>=0?a:s,u=f>=0?i:r;if(l*g+d*b+f*u+h<0)return!0}return!1}function Lp(t,e,s,r,n,a,i,o,c,l){if(!t||!e)return 1/0;let d=t[0],f=t[1],h=t[3],g=t[4],b=t[5],u=t[7],m=t[8],p=t[9],y=t[11],v=t[12],x=t[13],M=t[15],S=e.width*.5,T=e.height*.5,A=0,_=c-a>l*2?2:1;for(let I=0;I<_;I+=1){let R=I===0?a:c,N=R+l,B=m*R+v,O=p*R+x,P=y*R+M,F=m*N+v,K=p*N+x,$=y*N+M;for(let W=0;W<4;W+=1){let J=W&1?i:r,re=W&2?o:n,ee=h*J+u*re,ae=ee+P,ue=ee+$;if(!(ae>1e-9)||!(ue>1e-9))return 1/0;let ce=d*J+g*re,be=f*J+b*re,Pe=((ce+F)/ue-(ce+B)/ae)*S,Ne=((be+K)/ue-(be+O)/ae)*T,C=Math.hypot(Pe,Ne);C>A&&(A=C)}}if(s?.[3]){let I=1/s[3],R=Math.min(i,Math.max(r,s[0]*I)),N=Math.min(o,Math.max(n,s[1]*I)),B=Math.min(c,Math.max(a,s[2]*I)),O=B+l,P=h*R+u*N,F=P+y*B+M,K=P+y*O+M;if(!(F>1e-9)||!(K>1e-9))return 1/0;let $=d*R+g*N,W=f*R+b*N,J=(($+m*O+v)/K-($+m*B+v)/F)*S,re=((W+p*O+x)/K-(W+p*B+x)/F)*T,ee=Math.hypot(J,re);ee>A&&(A=ee)}return A}function jp(t,e,s,r){if(r<ln)return null;let n=new Float32Array(t.buffer,t.byteOffset,t.byteLength/4),a=1/0,i=1/0,o=-1/0,c=-1/0;for(let T=0;T<r;T+=1){let A=(s+T)*7,_=n[A],I=n[A+1],R=n[A+2],N=n[A+3];_<a&&(a=_),R<a&&(a=R),_>o&&(o=_),R>o&&(o=R),I<i&&(i=I),N<i&&(i=N),I>c&&(c=I),N>c&&(c=N)}let l=o-a,d=c-i;if(!(l>1e-6)||!(d>1e-6))return null;let f=Le/l,h=Le/d,g=new Uint32Array(ge),b=new Uint8Array(r);for(let T=0;T<r;T+=1){let A=(s+T)*7,_=.5*(n[A]+n[A+2]),I=.5*(n[A+1]+n[A+3]),R=Math.min(Le-1,Math.max(0,(_-a)*f|0)),B=Math.min(Le-1,Math.max(0,(I-i)*h|0))*Le+R;b[T]=B,g[B]+=1}let u=new Uint32Array(ge),m=s;for(let T=0;T<ge;T+=1)u[T]=m,m+=g[T];let p=new Uint32Array(u),y=new Float32Array(ge).fill(1/0),v=new Float32Array(ge).fill(1/0),x=new Float32Array(ge).fill(-1/0),M=new Float32Array(ge).fill(-1/0);for(let T=0;T<r;T+=1){let A=b[T],_=(s+T)*7,I=p[A]*7;p[A]+=1;for(let P=0;P<7;P+=1)e[I+P]=t[_+P];let R=n[_],N=n[_+1],B=n[_+2],O=n[_+3];R<y[A]&&(y[A]=R),B<y[A]&&(y[A]=B),R>x[A]&&(x[A]=R),B>x[A]&&(x[A]=B),N<v[A]&&(v[A]=N),O<v[A]&&(v[A]=O),N>M[A]&&(M[A]=N),O>M[A]&&(M[A]=O)}let S=[];for(let T=0;T<ge;T+=1)g[T]&&S.push({first:u[T],count:g[T],x0:y[T]*.001-ii,y0:-M[T]*.001-ii,x1:x[T]*.001+ii,y1:-v[T]*.001+ii});return S}function ek(t,e){if(e<Z2)return{data:t,tiles:null};let s=ma/4,r=new Uint32Array(t.buffer||t,t.byteOffset||0,e*s),n=new Float32Array(t.buffer||t,t.byteOffset||0,e*s),a=1/0,i=1/0,o=-1/0,c=-1/0;for(let R=0;R<e;R+=1){let N=R*s,B=n[N],O=n[N+1];B<a&&(a=B),B>o&&(o=B),O<i&&(i=O),O>c&&(c=O)}let l=o-a,d=c-i;if(!(l>1e-6)||!(d>1e-6))return{data:t,tiles:null};let f=Le/l,h=Le/d,g=new Uint32Array(ge),b=new Uint8Array(e);for(let R=0;R<e;R+=1){let N=R*s,B=Math.min(Le-1,Math.max(0,(n[N]-a)*f|0)),P=Math.min(Le-1,Math.max(0,(n[N+1]-i)*h|0))*Le+B;b[R]=P,g[P]+=1}let u=new Uint32Array(ge),m=0;for(let R=0;R<ge;R+=1)u[R]=m,m+=g[R];let p=new Uint32Array(u),y=new ArrayBuffer(e*ma),v=new Uint32Array(y),x=new Float32Array(ge).fill(1/0),M=new Float32Array(ge).fill(1/0),S=new Float32Array(ge).fill(1/0),T=new Float32Array(ge).fill(-1/0),A=new Float32Array(ge).fill(-1/0),_=new Float32Array(ge).fill(-1/0);for(let R=0;R<e;R+=1){let N=b[R],B=R*s,O=p[N]*s;p[N]+=1;for(let ae=0;ae<s;ae+=1)v[O+ae]=r[B+ae];let P=n[B],F=n[B+1],K=n[B+2],$=(n[B+4]+K)*1.02+1e-5,W=n[B+6],J=n[B+7],re=W<J?W:J,ee=W>J?W:J;P-$<x[N]&&(x[N]=P-$),P+$>T[N]&&(T[N]=P+$),F-$<M[N]&&(M[N]=F-$),F+$>A[N]&&(A[N]=F+$),re<S[N]&&(S[N]=re),ee>_[N]&&(_[N]=ee)}let I=[];for(let R=0;R<ge;R+=1)g[R]&&I.push({first:u[R],count:g[R],x0:x[R],y0:M[R],z0:S[R],x1:T[R],y1:A[R],z1:_[R]});return{data:y,tiles:I}}function tk(t,e,s,r){if(r<Kp||r%3!==0)return null;let n=r/3,a=1/0,i=1/0,o=-1/0,c=-1/0,l=s*2,d=l+r*2;for(let I=l;I<d;I+=2){let R=t[I],N=t[I+1];R<a&&(a=R),R>o&&(o=R),N<i&&(i=N),N>c&&(c=N)}let f=o-a,h=c-i;if(!(f>1e-6)||!(h>1e-6))return null;let g=Le/f,b=Le/h,u=new Uint32Array(ge),m=new Uint8Array(n),p=1/3;for(let I=0;I<n;I+=1){let R=l+I*6,N=(t[R]+t[R+2]+t[R+4])*p,B=(t[R+1]+t[R+3]+t[R+5])*p,O=Math.min(Le-1,Math.max(0,(N-a)*g|0)),F=Math.min(Le-1,Math.max(0,(B-i)*b|0))*Le+O;m[I]=F,u[F]+=1}let y=new Uint32Array(ge),v=s;for(let I=0;I<ge;I+=1)y[I]=v,v+=u[I]*3;let x=new Uint32Array(y),M=new Float32Array(ge).fill(1/0),S=new Float32Array(ge).fill(1/0),T=new Float32Array(ge).fill(-1/0),A=new Float32Array(ge).fill(-1/0);for(let I=0;I<n;I+=1){let R=m[I],N=l+I*6,B=x[R]*2;x[R]+=3;let O=t[N],P=t[N+1],F=t[N+2],K=t[N+3],$=t[N+4],W=t[N+5];e[B]=O,e[B+1]=P,e[B+2]=F,e[B+3]=K,e[B+4]=$,e[B+5]=W;let J=O<F?O:F;$<J&&(J=$);let re=O>F?O:F;$>re&&(re=$);let ee=P<K?P:K;W<ee&&(ee=W);let ae=P>K?P:K;W>ae&&(ae=W),J<M[R]&&(M[R]=J),re>T[R]&&(T[R]=re),ee<S[R]&&(S[R]=ee),ae>A[R]&&(A[R]=ae)}let _=[];for(let I=0;I<ge;I+=1)u[I]&&_.push({firstVertex:y[I],vertexCount:u[I]*3,x0:M[I]*.001-oi,y0:-A[I]*.001-oi,x1:T[I]*.001+oi,y1:-S[I]*.001+oi});return _}function Dp(t,e,s,r,n=null){if(r<dn)return null;let a=new Float32Array(t.buffer,t.byteOffset,t.byteLength/4),i=new Float32Array(r),o=new Float32Array(r),c=new Float32Array(r),l=new Float32Array(r),d=1/0,f=1/0,h=-1/0,g=-1/0;for(let N=0;N<r;N+=1){let B=(s+N)*20,O=a[B+4],P=a[B+5],F=a[B+6],K=a[B+7],$=a[B+8],W=a[B+9],J=a[B+10],re=a[B+11],ee=a[B+12],ae=a[B+13],ue=O*J+P*re+$,ce=F*J+K*re+W,be=O*ee+P*re+$,Pe=F*ee+K*re+W,Ne=O*J+P*ae+$,C=F*J+K*ae+W,L=O*ee+P*ae+$,j=F*ee+K*ae+W,q=ue<be?ue:be;Ne<q&&(q=Ne),L<q&&(q=L);let he=ue>be?ue:be;Ne>he&&(he=Ne),L>he&&(he=L);let ye=ce<Pe?ce:Pe;C<ye&&(ye=C),j<ye&&(ye=j);let Oe=ce>Pe?ce:Pe;C>Oe&&(Oe=C),j>Oe&&(Oe=j),i[N]=q,o[N]=ye,c[N]=he,l[N]=Oe,q<d&&(d=q),he>h&&(h=he),ye<f&&(f=ye),Oe>g&&(g=Oe)}let b=h-d,u=g-f;if(!(b>1e-6)||!(u>1e-6))return null;let m=Le/b,p=Le/u,y=new Uint32Array(ge),v=new Uint8Array(r);for(let N=0;N<r;N+=1){let B=.5*(i[N]+c[N]),O=.5*(o[N]+l[N]),P=Math.min(Le-1,Math.max(0,(B-d)*m|0)),K=Math.min(Le-1,Math.max(0,(O-f)*p|0))*Le+P;v[N]=K,y[K]+=1}let x=new Uint32Array(ge),M=s;for(let N=0;N<ge;N+=1)x[N]=M,M+=y[N];let S=new Uint32Array(x),T=new Float32Array(ge).fill(1/0),A=new Float32Array(ge).fill(1/0),_=new Float32Array(ge).fill(-1/0),I=new Float32Array(ge).fill(-1/0);for(let N=0;N<r;N+=1){let B=v[N],O=S[B];S[B]+=1,n&&(n[N]=O-s);let P=(s+N)*20,F=O*20;for(let K=0;K<20;K+=1)e[F+K]=t[P+K];i[N]<T[B]&&(T[B]=i[N]),c[N]>_[B]&&(_[B]=c[N]),o[N]<A[B]&&(A[B]=o[N]),l[N]>I[B]&&(I[B]=l[N])}let R=[];for(let N=0;N<ge;N+=1)y[N]&&R.push({first:x[N],count:y[N],x0:T[N]*.001-ci,y0:-I[N]*.001-ci,x1:_[N]*.001+ci,y1:-A[N]*.001+ci});return R}var Up=new WeakMap,zp=new WeakMap;function Hc(t){let e=Up.get(t);return e||(e={layout:t.createBindGroupLayout({label:"analytic",entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:4,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:5,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"unfilterable-float"}},{binding:6,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:7,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:8,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:9,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:10,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:11,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"uint"}}]}),module:t.createShaderModule({label:"analytic",code:Mf}),barrelLayout:null,barrelPipelineLayout:null,barrelModule:null,wallModule:null},Up.set(t,e)),e}function Vp(t){let e=Hc(t);if(!e.barrelLayout){let s=GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT;e.barrelLayout=t.createBindGroupLayout({label:"analytic-barrels",entries:[{binding:0,visibility:s,buffer:{type:"uniform"}},{binding:1,visibility:s,buffer:{type:"uniform"}},{binding:2,visibility:s,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:4,visibility:s,buffer:{type:"read-only-storage"}},{binding:5,visibility:s,buffer:{type:"read-only-storage"}},{binding:6,visibility:s,buffer:{type:"read-only-storage"}},{binding:7,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}}]}),e.barrelPipelineLayout=t.createPipelineLayout({bindGroupLayouts:[e.barrelLayout]}),e.barrelModule=t.createShaderModule({label:"analytic-barrels",code:Sf}),e.wallModule=t.createShaderModule({label:"analytic-walls",code:Ef})}return e}function di(t,e,s=t.sampleCount||1){let{barrelPipelineLayout:r,barrelModule:n,wallModule:a}=Vp(t.device),i=t.depthFormat,o=(l,d)=>e({label:`analytic-barrel${d?"-pick":""}`,layout:r,vertex:{module:n,entryPoint:"vs_barrel",constants:{PICK_PASS:d?1:0}},fragment:{module:n,entryPoint:d?"fs_barrel_pick":"fs_barrel",targets:[{format:l}]},primitive:{topology:"triangle-list",cullMode:"back"},depthStencil:{format:i,depthWriteEnabled:!0,depthCompare:"greater"},multisample:{count:d?1:s}}),c=l=>e({label:`analytic-wall${l?"-blend":""}`,layout:r,vertex:{module:a,entryPoint:"vs_wall"},fragment:{module:a,entryPoint:"fs_wall",targets:[{format:t.format,...l?{blend:fi}:{}}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:i,depthWriteEnabled:!0,depthCompare:"greater"},multisample:{count:s}});return{barrelColor:o(t.format,!1),barrelLod:e({label:"analytic-barrel-lod",layout:r,vertex:{module:n,entryPoint:"vs_barrel_lod"},fragment:{module:n,entryPoint:"fs_barrel_lod",targets:[{format:t.format}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:i,depthWriteEnabled:!0,depthCompare:"greater"},multisample:{count:s}}),barrelPick:o("rg32uint",!0),ghost:e({label:"analytic-ghost-barrel",layout:r,vertex:{module:n,entryPoint:"vs_ghost"},fragment:{module:n,entryPoint:"fs_ghost",targets:[{format:t.format,blend:fi}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:i,depthWriteEnabled:!1,depthCompare:"greater"},multisample:{count:s}}),wallOpaque:c(!1),wallBlend:c(!0)}}function Gc(t,e=t.sampleCount||1){let s=Hc(t.device);return{device:t.device,depthFormat:t.depthFormat,stencil:t.stencil,samples:e,layout:s.layout,module:s.module}}function qc(t,e=t.sampleCount||1){return`${t.format}|${e}|${t.depthFormat}|${t.stencil?1:0}`}function Wc(t){let e=zp.get(t);return e||(e=new Map,zp.set(t,e)),e}function Kc(t,e=t.sampleCount||1){return Wc(t.device).get(qc(t,e))?.ready||null}function Gp(t,e,s=t.sampleCount||1){let r=Wc(t.device),n=qc(t,s);return r.get(n)?.ready||r.set(n,{ready:e,promise:Promise.resolve(e)}),e}function ui(t,e,s,r){let n=t.device.createPipelineLayout({bindGroupLayouts:[t.layout]}),a=(o,c,l,d,f=[],h=!1,g="none")=>{let b=ga[d],u={format:t.depthFormat,depthWriteEnabled:b.depth,depthCompare:b.depth||b.depthTest?"greater":"always"};return t.stencil&&Object.assign(u,{stencilFront:b.face,stencilBack:b.face,stencilReadMask:b.read,stencilWriteMask:b.write}),r({label:`analytic-${o}${s?"-pick":""}`,layout:n,vertex:{module:t.module,entryPoint:c,buffers:f},fragment:{module:t.module,entryPoint:s?`${l}_pick`:l,...s?{}:{constants:{SAMPLES:t.samples}},targets:[{format:e,writeMask:b.color?GPUColorWrite.ALL:0,...h&&!s?{blend:fi}:{}}]},primitive:{topology:"triangle-list",cullMode:g},depthStencil:u,multisample:{count:s?1:t.samples}})},i=[{arrayStride:8,attributes:[{shaderLocation:0,offset:0,format:"float32x2"}]}];return{shapeMask:a("shape-mask","vs_shape","fs_shape_mask","shapeMask"),shapeAdd:a("shape","vs_shape","fs_shape","shapeAdd"),fan:a("fan","vs_fan","fs_plain_mask","fan",i),coverSubtract:a("cover-subtract","vs_cover","fs_plain_mask","coverSubtract"),coverMark:a("cover-mark","vs_cover","fs_plain_mask","coverMark"),coverAdd:a("cover","vs_cover","fs_cover","coverAdd"),coverClear:a("cover-clear","vs_cover","fs_plain_mask","coverClear"),clear:a("clear","vs_clear","fs_plain_mask","clear"),regionWall:a("region-wall","vs_region_wall","fs_region_wall","solid"),skirt:a("skirt","vs_skirt","fs_skirt","solid"),...s?{}:{shapeLay:a("shape-lay","vs_shape","fs_shape_mask","shapeLay"),coverLay:a("cover-lay","vs_cover","fs_cover_mask","coverLay"),shapeBlend:a("shape-blend","vs_shape","fs_shape","shapeBlend",[],!0),coverBlend:a("cover-blend","vs_cover","fs_cover","coverBlend",[],!0),tintCovered:a("tint-covered","vs_clear","fs_tint_covered","tintCovered",[],!0),tintPlain:a("tint-plain","vs_clear","fs_tint_plain","tintPlain",[],!0),footShape:a("foot-shape","vs_shape","fs_shape_mask","footShape"),footCover:a("foot-cover","vs_cover","fs_cover_mask","footCover"),tintHigh:a("tint-high","vs_clear","fs_tint_covered","tintHigh",[],!0),tintHighCopper:a("tint-high-copper","vs_clear","fs_tint_covered","tintHighCopper",[],!0),tintLow:a("tint-low","vs_clear","fs_tint_plain","tintLow",[],!0),regionStep:a("region-step","vs_region_step","fs_region_step","coat"),step:a("step","vs_step","fs_step","coat"),clearLay:a("clear-lay","vs_clear","fs_plain_mask","clearLay"),clearFoot:a("clear-foot","vs_clear","fs_plain_mask","clearFoot"),shapeOnFoot:a("shape-on-foot","vs_shape","fs_shape","shapeOnFoot",[],!0),shapeOffFoot:a("shape-off-foot","vs_shape","fs_shape","shapeOffFoot",[],!0),coverOnFoot:a("cover-on-foot","vs_cover","fs_cover","coverOnFoot",[],!0),coverOffFoot:a("cover-off-foot","vs_cover","fs_cover","coverOffFoot",[],!0)}}}var gs=class t{constructor(e){this.renderer=e,this.device=e.device,this.stencil=e.stencil,this.samples=e.sampleCount||1,this.slices=[],this.skin=null,this.eye=null,this.viewMatrix=null,this.extent=null,this.overlay={mode:0,range:[0,1]};let s=Hc(this.device);this.layout=s.layout,this.module=s.module,this.boardClip=null,this.emptyClip=this.device.createTexture({label:"analytic-clip-none",size:[1,1],format:"r8uint",usage:GPUTextureUsage.TEXTURE_BINDING}),this.palette=this.device.createBuffer({label:"analytic-palette",size:8208,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.style=_c(Rs),this.writePalette();let r=Kc(e);this.pipelines=r||Gp(e,{color:this.makePipelines(e.format,!1),pick:this.makePipelines("rg32uint",!0),aux:di(e,n=>this.device.createRenderPipeline(n))}),this.emptyValues=this.buffer(new Float32Array([3e38]),GPUBufferUsage.STORAGE,"analytic-values-empty"),this.valuesBuffer=this.emptyValues,this.emptyField=this.fieldTexture(1,1,new Float32Array([3e38])),this.uniformScratch=new ArrayBuffer(256),this.uniformF32=new Float32Array(this.uniformScratch),this.uniformU32=new Uint32Array(this.uniformScratch),this.layerOffsetsScratch=new Float32Array(256),this.lastLayerOffsets=new Float32Array(256),this.layerOffsetsUploaded=!1,this._lastViewMatrix=null,this._lastViewLayerOffsets=null,this._lastViewContext=null,this._frameCopperLooks=null,this._frameBoardLooks=null,this._wallPixelsMatrix=null,this._wallPixelsCache=new Map,this._frustumPlanes=null,this._liftMin=0,this._liftMax=0,this._lodRadiusPx=0,this.faintBySamples=new Map,this.netsBuffer=this.buffer(new Uint32Array(1),GPUBufferUsage.STORAGE,"analytic-nets"),this.fieldCache=new Vc(Y2),this.makeBarrelPipelines(),this.drawnLayers=new Uint32Array(256),this.drawnLayersBuffer=null,this.arrowLayout=null,this.arrowPipeline=null,this.arrows=null}globals(){return this.renderer.analyticGlobalBuffer||this.renderer.globalBuffer}ensureArrowPipeline(){if(this.arrowPipeline)return;this.arrowLayout=this.device.createBindGroupLayout({label:"analytic-arrows",entries:[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}]}),this.drawnLayersBuffer=this.buffer(this.drawnLayers,GPUBufferUsage.STORAGE,"analytic-drawn-layers");let e=this.device.createShaderModule({label:"analytic-arrows",code:Tf});this.arrowPipeline=this.device.createRenderPipeline({label:"analytic-arrow",layout:this.device.createPipelineLayout({bindGroupLayouts:[this.arrowLayout]}),vertex:{module:e,entryPoint:"vs_arrow"},fragment:{module:e,entryPoint:"fs_arrow",targets:[{format:this.renderer.format,blend:fi}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:this.renderer.depthFormat,depthWriteEnabled:!1,depthCompare:"greater-equal"},multisample:{count:this.samples}})}writePalette(){let e=new Float32Array(8208/4);e.set(Ys(this.style.fieldColormap,bt),0),e.set(Ys(this.style.arrowColormap,bt),bt*4),e.set(this.style.arrowOutline,2*bt*4),this.device.queue.writeBuffer(this.palette,0,e),this.renderer.invalidate?.()}setStyle(e){return this.style=_c(e,this.style),this.writePalette(),this.style}setArrows(e){this.arrows?.buffer.destroy(),this.arrows=e?.count?{buffer:this.buffer(new Uint8Array(e.data),GPUBufferUsage.STORAGE,"analytic-arrows"),count:e.count}:null,this.arrows&&(this.ensureArrowPipeline(),this.arrows.bindGroup=this.device.createBindGroup({layout:this.arrowLayout,entries:[{binding:0,resource:{buffer:this.globals()}},{binding:1,resource:{buffer:this.arrows.buffer}},{binding:2,resource:{buffer:this.layerOffsets}},{binding:3,resource:{buffer:this.palette}},{binding:4,resource:{buffer:this.drawnLayersBuffer}}]})),this.renderer.invalidate?.()}encodeArrows(e){return this.arrows?(this.device.queue.writeBuffer(this.drawnLayersBuffer,0,this.drawnLayers),e.setPipeline(this.arrowPipeline),e.setBindGroup(0,this.arrows.bindGroup),e.draw(9,2*this.arrows.count),1):0}makeBarrelPipelines(){this.barrelLayout=Vp(this.device).barrelLayout;let e=this.pipelines.aux||di(this.renderer,s=>this.device.createRenderPipeline(s),this.samples);this.pipelines.aux=e,this.barrelPipelines={color:e.barrelColor,lod:e.barrelLod,pick:e.barrelPick},this.ghostPipeline=e.ghost,this.barrelView=this.device.createBuffer({label:"analytic-barrel-view",size:ec,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.layerOffsets=this.device.createBuffer({label:"analytic-layer-offsets",size:256*4,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.viewScratch=new ArrayBuffer(ec),this.viewF32=new Float32Array(this.viewScratch),this.viewU32=new Uint32Array(this.viewScratch),this.barrels=null,this.wallPipelines={opaque:e.wallOpaque,blend:e.wallBlend},this.walls=null}activeSet(e=this.renderer?.activeSampleCount||this.samples){if(!this.renderer||e===this.samples)return this.pipelines;let s=Kc(this.renderer,e);return s||Gp(this.renderer,{color:this.makePipelines(this.renderer.format,!1,e),pick:this.pipelines.pick,aux:di(this.renderer,r=>this.device.createRenderPipeline(r),e)},e)}setWalls({data:e,count:s}){this.walls?.buffer.destroy(),this.walls=s?{buffer:this.buffer(new Uint8Array(e),GPUBufferUsage.STORAGE,"analytic-walls"),count:s,bindGroup:null}:null,this.walls&&(this.walls.bindGroup=this.wallBindGroup()),this.renderer.invalidate?.()}wallBindGroup(){return this.device.createBindGroup({layout:this.barrelLayout,entries:[{binding:0,resource:{buffer:this.globals()}},{binding:1,resource:{buffer:this.barrelView}},{binding:2,resource:{buffer:this.walls.buffer}},{binding:3,resource:{buffer:this.valuesBuffer}},{binding:4,resource:{buffer:this.layerOffsets}},{binding:5,resource:{buffer:this.netsBuffer}},{binding:6,resource:{buffer:this.renderer.netMaskBuffer}},{binding:7,resource:{buffer:this.palette}}]})}encodeWalls(e,s){if(!this.walls)return 0;let r=this.activeSet().aux;return e.setPipeline(s?r.wallBlend:r.wallOpaque),e.setBindGroup(0,this.walls.bindGroup),e.draw(6,this.walls.count),1}writeView(e,s,r={}){if(e&&e===this._lastViewMatrix&&s===this._lastViewLayerOffsets&&r===this._lastViewContext)return;this._lastViewMatrix=e,this._lastViewLayerOffsets=s,this._lastViewContext=r;let n=this.layerOffsetsScratch||(this.layerOffsetsScratch=new Float32Array(256));if(n.fill(0),s){let S=Math.min(256,s.length||0);for(let T=0;T<S;T+=1)n[T]=s[T]||0}let a=!this.layerOffsetsUploaded;if(!a){for(let S=0;S<256;S+=1)if(n[S]!==this.lastLayerOffsets[S]){a=!0;break}}a&&(this.lastLayerOffsets.set(n),this.layerOffsetsUploaded=!0,this.device.queue.writeBuffer(this.layerOffsets,0,n));let i=this.viewF32||(this.viewF32=new Float32Array(this.viewScratch)),o=this.viewU32||(this.viewU32=new Uint32Array(this.viewScratch));i.fill(0),this.eye=nk(e),this.viewMatrix=e,this._frustumPlanes=da(e),this._wallPixelsMatrix=null,this._wallPixelsCache?.clear();let c=0,l=0;if(s){let S=Math.min(256,s.length||0);for(let T=0;T<S;T+=1){let A=s[T]||0;A<c&&(c=A),A>l&&(l=A)}}this._liftMin=c,this._liftMax=l,i.set(this.eye,0);let d=this.renderer.barrelColor||[.55,.35,.16,1];i.set(d,4);let f=this._frameBoardLooks||this.boardLooks(),h=this.laminateColor()||f.substrate?.color||[.3,.32,.25,1],g=(r.boardOpacity??1)*(.15+.85*(r.assemblyOpacity??1));i[8]=h[0],i[9]=h[1],i[10]=h[2],i[11]=g;let b=this.overlay.mode===1||this.overlay.mode===2&&this.valuesBuffer!==this.emptyValues;o[12]=b?1:0,o[13]=r.isolateNet||r.xray?1:0,o[14]=this.boardShown(r)?1:0,o[15]=this.boardShown(r)&&(r.boardOpacity??1)>=.999&&this.renderer.innerCopperMode!=="all"?1:0,i[16]=this.overlay.range[0],i[17]=this.overlay.range[1];let u=!1;if(s){let S=s.length||0;for(let T=0;T<S;T+=1)if(Math.abs(s[T])>1e-12){u=!0;break}}this.separated=u,o[18]=this.separated?1:0;let m=this.edgePlated?d:h;i[20]=m[0],i[21]=m[1],i[22]=m[2],i[23]=g;let p=f.soldermask?.color||[.06,.16,.11];i[24]=p[0],i[25]=p[1],i[26]=p[2],i[27]=1;let y=this.renderer.canvas,v=y?.height?y.height*.5:0,x=y?.clientHeight>0?Math.max(1,y.height/y.clientHeight):1,M=v>0&&!r.flat?(r.interactive?Q2:J2)*x:0;this._lodRadiusPx=M,i[28]=v,i[29]=M,i[30]=0,i[31]=0,this.device.queue.writeBuffer(this.barrelView,0,this.viewScratch)}setBarrels({data:e,count:s,skipped:r=0}){if(this.barrels?.buffer.destroy(),!s){this.barrels=null,this.renderer.invalidate?.();return}let n=ek(e,s);this.barrels={buffer:this.buffer(new Uint8Array(n.data),GPUBufferUsage.STORAGE,"analytic-barrels"),count:s,skipped:r,tiles:n.tiles,bindGroup:null},this.barrels.bindGroup=this.barrelBindGroup(),this.renderer.invalidate?.()}hasBarrels(){return!!this.barrels}barrelBindGroup(){return this.device.createBindGroup({layout:this.barrelLayout,entries:[{binding:0,resource:{buffer:this.globals()}},{binding:1,resource:{buffer:this.barrelView}},{binding:2,resource:{buffer:this.barrels.buffer}},{binding:3,resource:{buffer:this.valuesBuffer}},{binding:4,resource:{buffer:this.layerOffsets}},{binding:5,resource:{buffer:this.netsBuffer}},{binding:6,resource:{buffer:this.renderer.netMaskBuffer}},{binding:7,resource:{buffer:this.palette}}]})}drawBarrelTiles(e,s,r=!1){let n=this.barrels.tiles,a=r?null:this._frustumPlanes;if(!n||!a){e.draw(s,this.barrels.count);return}let i=this._liftMin||0,o=this._liftMax||0,c=-1,l=0;for(let d=0;d<n.length;d+=1){let f=n[d];li(a,f.x0,f.y0,f.z0+i,f.x1,f.y1,f.z1+o)||(c>=0&&c+l===f.first?l+=f.count:(l>0&&e.draw(s,l,0,c),c=f.first,l=f.count))}l>0&&e.draw(s,l,0,c)}encodeBarrels(e,s,r,n=!1){if(!this.barrels||!n&&this.bodyOnly(this.context||{}))return 0;r&&this.writeView(r,s,this.context);let a=this.activeSet().aux;return e.setBindGroup(0,this.barrels.bindGroup),!n&&this._lodRadiusPx>0&&a.barrelLod&&(e.setPipeline(a.barrelLod),this.drawBarrelTiles(e,tc,!1)),e.setPipeline(n?a.barrelPick:a.barrelColor),this.drawBarrelTiles(e,36,n),1}encodeGhostBarrels(e){return!this.barrels||!this.separated?0:(e.setPipeline(this.activeSet().aux.ghost),e.setBindGroup(0,this.barrels.bindGroup),this.drawBarrelTiles(e,tc,!1),1)}buffer(e,s,r){let n=Math.max(16,Math.ceil(e.byteLength/4)*4),a=this.device.createBuffer({label:r,size:n,usage:s|GPUBufferUsage.COPY_DST});return e.byteLength&&this.device.queue.writeBuffer(a,0,e),a}fieldTexture(e,s,r){let n=this.device.createTexture({label:"analytic-field",size:[e,s],format:"r32float",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});return this.device.queue.writeTexture({texture:n},r,{bytesPerRow:e*4},[e,s]),n}makePipelines(e,s,r=this.samples){return ui(Gc(this.renderer,r),e,s,n=>this.device.createRenderPipeline(n))}static hasCachedPipelines(e,s=e.sampleCount||1){return!!Kc(e,s)}static prewarm(e,s=e.sampleCount||1){let r=qc(e,s),n=Wc(e.device),a=n.get(r);if(a)return a.promise;let i=Gc(e,s),o=d=>e.device.createRenderPipelineAsync(d),c=async d=>Object.fromEntries(await Promise.all(Object.entries(d).map(async([f,h])=>[f,await h]))),l={ready:null,promise:null};return l.promise=Promise.all([c(ui(i,e.format,!1,o)),s===(e.sampleCount||1)?c(ui(i,"rg32uint",!0,o)):Promise.resolve(null),c(di(e,o,s))]).then(([d,f,h])=>(l.ready={color:d,pick:f,aux:h},l.ready)).catch(()=>(n.delete(r),null)),n.set(r,l),s>1&&t.prewarm(e,1),l.promise}setSlices(e){this.releaseSlices();let s=new Map;this.slices=e.map(c=>this.uploadSlice(c,s));let r=new Map;for(let c of this.slices)if((c.role===void 0||c.role==="copper")&&c.zTop!==void 0&&c.zBottom!==void 0){let l=r.get(c.layerId)||0;l|=c.faceDown?2:1,r.set(c.layerId,l)}for(let c of this.slices)(c.role===void 0||c.role==="copper")&&r.get(c.layerId)===3&&(c.pairedSlab=!0);this.makePlainSlabs(s),this.residency=[...s.values()],this.makeTwins();let n=e.map(c=>c.z),a=e.flatMap(c=>[c.bounds[0],c.bounds[2]]),i=e.flatMap(c=>[c.bounds[1],c.bounds[3]]);this.extent=e.length?[[Math.min(...a)/1e3,-Math.max(...i)/1e3,Math.min(...n)],[Math.max(...a)/1e3,-Math.min(...i)/1e3,Math.max(...n)]]:null;let o=e.filter(c=>c.skin);this.skin=o.length===2?{top:Math.max(...o.map(c=>c.z)),bottom:Math.min(...o.map(c=>c.z))}:null,this.renderer.invalidate?.()}makeTwins(){this.twinBuffers?.forEach(s=>s.destroy()),this.twinBuffers=[];let e=(s,r)=>{let n={...s,...r,residency:null,uniform:this.device.createBuffer({label:`analytic-twin-${s.key}`,size:256,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),field:null};return n.bindGroup=this.bindGroup(n),n};this.twins=new Map;for(let s of this.slices){if(s.zLow===void 0||s.role!=="mask"&&s.role!=="silk")continue;let r={low:e(s,{z:s.zLow})},n=s.role==="mask"&&this.slices.find(a=>a.role==="copper"&&a.mark&&a.faceDown===s.faceDown);if(n){let a=this.uploadOpenings(n,s,s.step),i=s.faceDown?n.zTop:n.zBottom;r.foot=e(n,{role:"footprint",z:s.z,dilate:H2,mark:!1,walls:!1,zTop:Math.max(s.z,i),zBottom:Math.min(s.z,i),...a})}this.twins.set(s,r)}}uploadOpenings(e,s,r=null){let n=r||Ip(e.lowered,s.lowered),a=this.uploadEdges(n,`${e.key}-step`),i=this.buffer(n.shapes,GPUBufferUsage.STORAGE,`analytic-step-shapes-${e.key}`);return this.twinBuffers.push(i,a.edges,a.cuts),{...a,shapes:i,subtractShapeTiles:null,addShapeTiles:null}}uploadSlice(e,s=new Map){let{lowered:r}=e,n=s.get(r);n||(n={lowered:r,key:e.key,prepared:this.prepareSlice(r),buffers:null,users:[],deferred:!0,lastUsed:0},s.set(r,n)),G2(e)||(n.deferred=!1);let{batches:a,subtractShapeTiles:i,addShapeTiles:o,edges:c}=n.prepared,l={...e,residency:n,batches:a,subtractShapeTiles:i,addShapeTiles:o,regionEdges:c.regionEdges,skirtEdges:c.skirtEdges,regionTiles:c.regionTiles,skirtTiles:c.skirtTiles,uniform:this.device.createBuffer({label:`analytic-slice-${e.key}`,size:256,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),shapeCount:r.shapes.length/20,subtractShapes:r.subtractShapes,field:null};return n.users.push(l),n.buffers||!n.deferred?this.makeResident(n):l.bindGroup=null,l}prepareSlice(e){let s=[],r=e.fanVertices,n=!1;for(let g=0;g<e.batches.length;g+=5){let[b,u,m,p,y]=e.batches.subarray(g,g+5),v=null;r.length&&m>=Kp&&m%3===0&&(n||(r=new Float32Array(e.fanVertices),n=!0),v=tk(e.fanVertices,r,u,m)),s.push({subtract:b===1,firstVertex:u,vertexCount:m,firstCover:p,coverCount:y,tiles:v})}let a=e.shapes.length/20,i=e.subtractShapes||0,o=a-i,c=e.shapes,l=null,d=null,f=null,h=null;return(i>=dn||o>=dn)&&(c=new Uint32Array(e.shapes),i>=dn&&(f=new Uint32Array(i),l=Dp(e.shapes,c,0,i,f),l||(f=null)),o>=dn&&(h=new Uint32Array(o),d=Dp(e.shapes,c,i,o,h),d||(h=null))),{batches:s,shapeWords:c,subtractShapeTiles:l,addShapeTiles:d,fanData:r,edges:this.prepareEdges(e,{subMap:f,addMap:h,addCount:o})}}makeResident(e){if(!e.buffers){let{lowered:s,key:r,prepared:n}=e,a=GPUBufferUsage.STORAGE;e.buffers={shapes:this.buffer(n.shapeWords,a,`analytic-shapes-${r}`),covers:this.buffer(s.covers,a,`analytic-covers-${r}`),fans:n.fanData.length?this.buffer(n.fanData,GPUBufferUsage.VERTEX,`analytic-fans-${r}`):null,edges:this.buffer(n.edges.words,a,`analytic-edges-${r}`),cuts:this.buffer(n.edges.cuts,a,`analytic-cuts-${r}`)},e.deferred||(e.prepared={...n,shapeWords:null,fanData:null,edges:{...n.edges,words:null,cuts:null}})}for(let s of e.users)s.shapes!==e.buffers.shapes&&(Object.assign(s,e.buffers),s.bindGroup=this.bindGroup(s))}resident(e){let{residency:s}=e;s&&(s.lastUsed=performance.now(),(!s.buffers||e.shapes!==s.buffers.shapes)&&this.makeResident(s))}releaseIdle(e=performance.now()){for(let s of this.residency||[])if(!(!s.deferred||!s.buffers||e-s.lastUsed<z2)){for(let r of Fp)s.buffers[r]?.destroy();s.buffers=null;for(let r of s.users){for(let a of Fp)r[a]=null;r.bindGroup=null;let n=this.onTopTwins?.get(r);n&&(n.uniform.destroy(),this.onTopTwins.delete(r))}}}uploadEdges(e,s,r={}){let{words:n,cuts:a,...i}=this.prepareEdges(e,r);return{...i,edges:this.buffer(n,GPUBufferUsage.STORAGE,`analytic-edges-${s}`),cuts:this.buffer(a,GPUBufferUsage.STORAGE,`analytic-cuts-${s}`)}}prepareEdges(e,{subMap:s=null,addMap:r=null,addCount:n=0}={}){let{edgeWords:a,cutWords:i,regionEdges:o,skirtEdges:c}=Uc(e),l=a,d=null,f=null;if((o>=ln||c>=ln||!!(r&&c>0))&&(l=new Uint32Array(a),o>=ln&&(d=jp(a,l,0,o)),c>=ln&&(f=jp(a,l,o,c)),r&&c>0))for(let b=o;b<o+c;b+=1){let u=l[b*7+4];if(u&1073741824){let m=u&-1073741825;m<r.length&&(l[b*7+4]=(1073741824|r[m])>>>0)}}let g=i;if((s||r)&&i.length>0){let b=e.shapeCuts?e.shapeCuts.length:n>0&&i.length>=n*2&&i[0]>=n*2?n*2:0;if(r&&b===n*2||s&&i.length>b){if(g=new Uint32Array(i),r&&b===n*2)for(let u=0;u<n;u+=1){let m=r[u];g[m*2]=i[u*2],g[m*2+1]=i[u*2+1]}if(s)for(let u=b;u<g.length;u+=1){let m=i[u];m<s.length&&(g[u]=s[m])}}}return{words:l,cuts:g,regionEdges:o,skirtEdges:c,regionTiles:d,skirtTiles:f}}bindGroup(e){return e.shapes?this.device.createBindGroup({layout:this.layout,entries:[{binding:0,resource:{buffer:this.globals()}},{binding:1,resource:{buffer:e.uniform}},{binding:2,resource:{buffer:e.shapes}},{binding:3,resource:{buffer:e.covers}},{binding:4,resource:{buffer:this.valuesBuffer}},{binding:5,resource:(e.field?.texture||this.emptyField).createView()},{binding:6,resource:{buffer:this.netsBuffer}},{binding:7,resource:{buffer:this.renderer.netMaskBuffer}},{binding:8,resource:{buffer:e.edges}},{binding:9,resource:{buffer:e.cuts}},{binding:10,resource:{buffer:this.palette}},{binding:11,resource:(this.boardClip?.texture||this.emptyClip).createView()}]}):null}setBoardClipMask(e){if(!e)return this.setBoardClip(null),null;let{data:s,width:r,height:n}=sk(e),a=[e.originMm[0]-e.pitchMm,e.originMm[1]-e.pitchMm],i=Math.ceil(r/256)*256,o=i===r?s:new Uint8Array(i*n);if(o!==s)for(let l=0;l<n;l+=1)o.set(s.subarray(l*r,(l+1)*r),l*i);let c=this.device.createTexture({label:"analytic-clip",size:[r,n],format:"r8uint",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});return this.device.queue.writeTexture({texture:c},o,{bytesPerRow:i},[r,n]),this.setBoardClip({texture:c,originMm:a,pitchMm:e.pitchMm,width:r,height:n}),this.boardClip}setBoardClip(e){this.boardClip&&this.boardClip!==e&&this.boardClip.texture.destroy(),this.boardClip=e;for(let s of this.slices)s.bindGroup=this.bindGroup(s),s.plain&&(s.plain.bindGroup=this.bindGroup(s.plain));this.renderer.invalidate?.()}coversLayer(e){return this.slices.some(s=>s.role!==void 0?s.role==="copper"&&s.layerId===Number(e):s.layerId===Number(e))}coversRole(e){let s={substrate:"dielectric",soldermask:"mask",silkscreen:"silk",paste:"paste"}[e];return!!s&&this.slices.some(r=>r.role===s)}setOperationValues(e,s){this.clearOverlay(),this.valuesBuffer=this.buffer(zc(e),GPUBufferUsage.STORAGE,"analytic-values"),this.overlay={mode:1,range:s},this.rebind()}setFieldRasters(e,s,r=null){this.clearOverlay(!1),r&&(this.valuesBuffer=this.buffer(zc(r),GPUBufferUsage.STORAGE,"analytic-values"));for(let n of this.slices){let a=e.get(n.key);if(!a)continue;let i=this.fieldCache.texture(a,()=>this.fieldTexture(a.width,a.height,zc(a.values)));n.field={...a,texture:i}}this.fieldCache.trim(),this.overlay={mode:2,range:s},this.rebind()}clearOverlay(e=!0){this.valuesBuffer!==this.emptyValues&&this.valuesBuffer.destroy(),this.valuesBuffer=this.emptyValues;for(let s of this.slices)s.field=null;this.overlay={mode:0,range:[0,1]},e&&this.rebind()}setOperationNets(e){this.operationNets=e,this.litIndex=null,this.netsBuffer.destroy(),this.netsBuffer=this.buffer(e.length?e:new Uint32Array(1),GPUBufferUsage.STORAGE,"analytic-nets"),this.rebind()}rebind(){for(let e of this.onTopTwins?.values()||[])e.uniform.destroy();this.onTopTwins=null,this.boundNetMask=this.renderer.netMaskBuffer;for(let e of this.slices)e.bindGroup=this.bindGroup(e),e.plain&&(e.plain.bindGroup=this.bindGroup(e.plain));for(let e of this.twins?.values()||[])for(let s of Object.values(e))s.bindGroup=this.bindGroup(s);this.barrels&&(this.barrels.bindGroup=this.barrelBindGroup()),this.walls&&(this.walls.bindGroup=this.wallBindGroup()),this.renderer.invalidate?.()}writeSlice(e,s,r=null){let n=this.uniformF32||(this.uniformF32=new Float32Array(this.uniformScratch)),a=this.uniformU32||(this.uniformU32=new Uint32Array(this.uniformScratch));n.fill(0);let i=r?.color||e.color;n[0]=i[0],n[1]=i[1],n[2]=i[2],n[3]=i.length>3?i[3]:1;let o=e.offsetLayers,c=o?o[0]:e.layerId,l=o?o[1]:e.layerId;n[4]=e.z+.5*((s?.[c]||0)+(s?.[l]||0));let d=this.context?.flat?.get(e.layerId);d&&(n[4]=e.z-d.z,n[44]=d.offset[0]||0,n[45]=d.offset[1]||0);let f=e.role===void 0||e.role==="copper";a[5]=f?this.overlay.mode:0;let g=(this.context||{}).isolateNet||!e.outer&&this.renderer.innerCopperMode==="lit";a[7]=f?2|(g?1:0):0;let b=f?e.field:null;if(a[6]=b?1:0,b){n[8]=b.originMm[0],n[9]=b.originMm[1];let p=b.pitchMm,y=Array.isArray(p);n[10]=y?p[0]:p,n[11]=y?p[1]:p,a[12]=b.width,a[13]=b.height}n[16]=this.overlay.range[0],n[17]=this.overlay.range[1];let u=e.bounds;if(n[20]=u[0],n[21]=u[1],n[22]=u[2],n[23]=u[3],n[24]=r?.metallic??0,n[25]=r?.roughness??.72,n[26]=e.faceDown??e.bottom?-1:1,n[27]=f?1:0,e.zTop!==void 0){let p=n[4]-e.z;n[28]=e.zBottom+p,n[29]=e.zTop+p}a[30]=e.subtractShapes||0,n[31]=e.dilate||0,this.eye&&(n[32]=this.eye[0],n[33]=this.eye[1],n[34]=this.eye[2],n[35]=this.eye[3]);let m=e.role!=="dielectric"?this.boardClip:null;m&&(n[36]=m.originMm[0],n[37]=m.originMm[1],n[38]=m.pitchMm,n[39]=m.pitchMm,a[40]=m.width,a[41]=m.height,a[42]=1),this.device.queue.writeBuffer(e.uniform,0,this.uniformScratch)}copperLooks(){let e=new Map;for(let s of this.renderer.entries||[]){let r=Number(s.layerId);if(s.kind!=="copper"||e.has(r))continue;let n=s.color||s.material?.baseColor;e.set(r,{color:n&&n.length<4?[...n,1]:n,metallic:s.material?.metallic||0,roughness:s.material?.roughness??.72})}for(let[s,r]of this.renderer.copperColors||[])e.has(s)||e.set(s,{color:r.length<4?[...r,1]:r,metallic:0,roughness:.72});return e}boardLooks(){let e={};for(let s of this.renderer.entries||[]){if(s.kind!=="board"||e[s.boardRole])continue;let r=s.color||s.material?.baseColor;e[s.boardRole]={color:r&&r.length<4?[...r,1]:r,metallic:s.material?.metallic||0,roughness:s.material?.roughness??.72}}return X2(e,this.renderer.stackupLooks)}laminateColor(){return this.slices.find(e=>e.role==="dielectric"&&e.color)?.color||null}lookFor(e,s,r,n){if(e.role===void 0||e.role==="copper"){let c=s.get(e.layerId);if(!n.xray||!c)return c;let l=Math.max(1,this.xrayFaces||1);return{...c,metallic:0,color:[...K2,1-(1-V2)**(1/l)]}}let a=n.boardOpacity??1,i=(c,l)=>{let d=r[c];if(!d)return null;let f=d.color||[1,1,1,1];return{...d,color:[f[0],f[1],f[2],l(Number.isFinite(f[3])?f[3]:1)]}};if(e.role==="dielectric"){let c=a*(.15+.85*(n.assemblyOpacity??1));return e.color?{...r.substrate||{metallic:0,roughness:.72},color:[...e.color.slice(0,3),c]}:i("substrate",()=>c)}let o=n.assemblyOpacity??1;return e.role==="mask"?i("soldermask",c=>Math.min(c,.72)*a*o):e.role==="silk"?i("silkscreen",c=>Math.min(c,.92)*a*o):i("paste",c=>c)}slabBackFace(e,s){if(!e.pairedSlab||!this.eye)return!1;let[,,r,n]=this.eye;if(n){let a=r/n,i=e.offsetLayers,o=i?i[0]:e.layerId,c=i?i[1]:e.layerId,l=.5*((s?.[o]||0)+(s?.[c]||0));return e.faceDown?a>e.zTop+l:a<e.zBottom+l}return e.faceDown?r<-1e-6:r>1e-6}encodeInto(e,s,r,n=!1,a={}){this.context=a,n||this.releaseIdle(),this.renderer.netMaskBuffer!==this.boundNetMask&&this.rebind();let i=this.copperLooks(),o=this.boardLooks();this._frameCopperLooks=i,this._frameBoardLooks=o,a.matrix&&this.writeView(a.matrix,s,a);let c=this.activeSet(),l=n?this.pipelines.pick:c.color,f=this.boardShown(a)&&(a.boardOpacity??1)>=.999,h=this.bodyOnly(a,n),g=0;if(n||this.drawnLayers.fill(0),h){let m=this.bodyLook(o);for(let p of this.slices)p.role!=="dielectric"||!p.skin||this.behindBoard(p,a)||(this.encodeSlice(e,l,p.plain||p,"opaque",s,m,!1),g+=1);return g+=this.encodeWalls(e,!1),this.stencil&&e.setStencilReference(1),g}let b=this.slices;if(!n&&!a.flat&&this.eye){let[,,m,p]=this.eye;(p?m<0:m>0)&&(b=[...this.slices].reverse())}let u=!n&&!a.flat?new Set:null;for(let m of b){let p=m.role===void 0||m.role==="copper";if((p?r&&!r.has(m.layerId):n||m.role!=="dielectric"||!f)||p&&a.xray&&!n||a.onlySlices&&!a.onlySlices.has(m)||p&&!m.outer&&m.role!==void 0&&this.renderer.innerCopperMode==="none"||m.role==="dielectric"&&!m.skin&&this.renderer.innerCopperMode!=="all"||this.behindBoard(m,a)||!n&&!a.flat&&!a.onlySlices&&p&&this.slabBackFace(m,s))continue;let y=!n&&!a.flat&&(m.walls||p&&m.pairedSlab)&&(!u||!u.has(m.layerId));this.encodeSlice(e,l,m,"opaque",s,this.lookFor(m,i,o,a),y),y&&u&&u.add(m.layerId),!n&&p&&(m.face===(m.bottom?"bottom":"top")||m.pairedSlab)&&(this.drawnLayers[m.layerId]=1),g+=1}return f&&!n&&(g+=this.encodeWalls(e,!1)),this.stencil&&e.setStencilReference(1),g}bodyOnly(e,s=!1){return!!e.bodyOnly&&!s&&!e.flat&&!e.xray&&!e.onlySlices&&this.boardShown(e)&&(e.boardOpacity??1)>=.999&&!this.separated}bodyLook(e){let s=e.substrate||{metallic:0,roughness:.72,color:[...(this.laminateColor()||[.3,.3,.25]).slice(0,3),1]},r=e.soldermask,n=s.color||[.3,.3,.25,1];if(!r?.color)return{...s,color:[n[0],n[1],n[2],1]};let a=Math.min(Number.isFinite(r.color[3])?r.color[3]:1,.72),i=o=>r.color[o]*a+n[o]*(1-a);return{...r,color:[i(0),i(1),i(2),1]}}copperWeight(){if(this._copperWeight!=null)return this._copperWeight;let e=0;for(let s of this.slices)if(s.role===void 0||s.role==="copper"?s.outer||s.role===void 0:s.role==="mask"){for(let n of s.batches||[])e+=n.vertexCount+6*n.coverCount;e+=6*(s.shapeCount||0)}return this._copperWeight=e,e}layerZ(e){let s=this.slices.filter(r=>(r.role===void 0||r.role==="copper")&&r.layerId===e).map(r=>r.z);return s.length?(Math.min(...s)+Math.max(...s))/2:null}boardShown(e){return(e.showBoard??!0)&&!e.panelLayer}behindBoard(e,s){if(!this.skin||!this.eye||this.renderer.innerCopperMode==="all"||!this.boardShown(s)||(s.boardOpacity??1)<.999)return!1;let[,,r,n]=this.eye,a=n?r>this.skin.top:r<0,i=n?r<this.skin.bottom:r>0;return e.faceDown?a:i}encodeBlended(e,s,r,n={}){if(!this.stencil)return 0;this.context=n;let a=n===this._lastViewContext&&this._frameCopperLooks?this._frameCopperLooks:this.copperLooks(),i=n===this._lastViewContext&&this._frameBoardLooks?this._frameBoardLooks:this.boardLooks();if(this.bodyOnly(n))return 0;let o=this.boardShown(n),c=o&&(n.boardOpacity??1)<.999,l=0,d=n.xray?this.faintPipelines():this.activeSet().color,f=(u,m)=>{this.behindBoard(u,n)||(this.encodeSlice(e,d,u,m,s,this.lookFor(u,a,i,n)),l+=1)};for(let u of this.slices)c&&u.role==="dielectric"&&(!n.xray||u.skin)&&f(u,"blend");if(c&&(l+=this.encodeWalls(e,!0)),n.xray){let u=this.copperBackToFront(r,{oneFace:!0});this.xrayFaces=u.length;for(let m of u)f(m,"blend");return e.setStencilReference(1),l}let h=o&&(n.assemblyOpacity??1)>.01,g=u=>!W2(n.hiddenBoardLayers,u),b=new Set;for(let u of this.slices){if(u.role!=="mask"||!h||!g(u)||this.behindBoard(u,n))continue;let m=this.twins.get(u);if(!m?.foot||n.interactive){f(u,"mask");continue}let p=this.slices.filter(y=>y.role==="silk"&&y.faceDown===u.faceDown&&g(y)&&!this.behindBoard(y,n));for(let y of p)b.add(y);l+=this.encodeConformal(e,u,m,p,s,y=>this.lookFor(y,a,i,n))}for(let u of this.slices)u.role==="paste"&&g(u)&&!n.hidePaste&&!n.panelLayer&&(!r||r.has(u.offsetLayers?.[0]))&&f(u,"blend");for(let u of this.slices)u.role==="silk"&&h&&g(u)&&!b.has(u)&&f(u,"blend");return e.setStencilReference(1),l}copperBackToFront(e,{oneFace:s=!1,only:r=null}={}){let n=this.slices.filter(d=>(d.role===void 0||d.role==="copper")&&(!e||e.has(d.layerId))&&!(!d.outer&&d.role!==void 0&&this.renderer.innerCopperMode==="none")),[,,a,i]=this.eye||[0,0,1,1],o=n.length?n.reduce((d,f)=>d+f.z,0)/n.length:0,c=i?a>o:a<0,l=c?"top":"bottom";return n.filter(d=>(!s||!d.face||d.face===l||!n.some(f=>f!==d&&f.layerId===d.layerId&&f.face===l))&&(!r||r.has(d))).sort((d,f)=>c?d.z-f.z:f.z-d.z)}netIndex(){if(this.litIndex)return this.litIndex;let e=new Map,s=new Map,r=this.operationNets||[],n=(a,i,o,c,l,d)=>{if(!a)return;let f=e.get(a);f||e.set(a,f=new Set),f.add(i);let h=s.get(a);h?(h[0]=Math.min(h[0],o,l),h[1]=Math.min(h[1],c,d),h[2]=Math.max(h[2],o,l),h[3]=Math.max(h[3],c,d)):s.set(a,[Math.min(o,l),Math.min(c,d),Math.max(o,l),Math.max(c,d)])};for(let a of this.slices){if(!(a.role===void 0||a.role==="copper")||!a.lowered)continue;let{shapes:i,covers:o}=a.lowered,c=new Uint32Array(i.buffer,i.byteOffset,i.byteLength/4),l=new Float32Array(i.buffer,i.byteOffset,i.byteLength/4);for(let h=0;h+20<=c.length;h+=20){let g=r[c[h+1]]||0;if(!g)continue;let[b,u,m,p,y,v,x,M,S,T]=[l[h+4],l[h+5],l[h+6],l[h+7],l[h+8],l[h+9],l[h+10],l[h+11],l[h+12],l[h+13]],A=[b*x+u*M,b*S+u*M,b*x+u*T,b*S+u*T],_=[m*x+p*M,m*S+p*M,m*x+p*T,m*S+p*T];n(g,a,Math.min(...A)+y,Math.min(..._)+v,Math.max(...A)+y,Math.max(..._)+v)}let d=new Uint32Array(o.buffer,o.byteOffset,o.byteLength/4),f=new Float32Array(o.buffer,o.byteOffset,o.byteLength/4);for(let h=0;h+6<=d.length;h+=6)n(r[d[h]]||0,a,f[h+2],f[h+3],f[h+4],f[h+5])}return this.litIndex={slices:e,extents:s},this.litIndex}litFacingSlices(e,s=null){return new Set(this.copperBackToFront(s,{oneFace:!0,only:this.litSlices(e)}))}litSlices(e){let{slices:s}=this.netIndex(),r=new Set;for(let n of e)for(let a of s.get(n)||[])r.add(a);return r}litExtent(e,s){let{extents:r}=this.netIndex(),n=null;for(let o of e){let c=r.get(o);c&&(n=n?[Math.min(n[0],c[0]),Math.min(n[1],c[1]),Math.max(n[2],c[2]),Math.max(n[3],c[3])]:[...c])}if(!n)return null;let a=1/0,i=-1/0;for(let o of this.litSlices(e)){let[c,l]=o.offsetLayers||[o.layerId,o.layerId],d=.5*((s?.[c]||0)+(s?.[l]||0));a=Math.min(a,(o.zBottom??o.z)+d),i=Math.max(i,(o.zTop??o.z)+d)}return[n[0]/1e3,-n[3]/1e3,a,n[2]/1e3,-n[1]/1e3,i]}encodeNetOnTop(e,s,r,n={}){if(!this.stencil)return 0;this.context={...n,isolateNet:!0};let a=this.activeSet().color,i=this.copperLooks(),o=0;for(let c of this.copperBackToFront(r,{oneFace:!0,only:n.litNets?this.litSlices(n.litNets):null})){let l=this.onTopTwin(this.drawnSlice(c)),d=i.get(c.layerId),f=this.sliceRect(l,s);f!==null&&(f&&e.setScissorRect(f.x,f.y,f.width,f.height),this.writeSlice(l,s,d),e.setBindGroup(0,l.bindGroup),this.encodeStencilled(e,a,l,"blend",s,!this.context?.flat),f&&e.setScissorRect(this.viewport.x,this.viewport.y,this.viewport.width,this.viewport.height),o+=1)}return e.setStencilReference(1),this.context=n,o}faintPipelines(e=this.renderer?.activeSampleCount||this.samples){let s=this.faintBySamples.get(e);if(!s){let r=new Set(["shapeMask","fan","coverSubtract","shapeBlend","coverBlend","coverClear","clear"]),n=ui(Gc(this.renderer,e),this.renderer.format,!1,a=>a);s={};for(let[a,i]of Object.entries(n))r.has(a)&&(s[a]=this.device.createRenderPipeline({...i,label:`${i.label}-faint`,depthStencil:{...i.depthStencil,depthWriteEnabled:!1}}));this.faintBySamples.set(e,s)}return s}onTopTwin(e){this.onTopTwins||=new Map,this.resident(e);let s=this.onTopTwins.get(e);return s||(s={...e,uniform:this.device.createBuffer({label:`analytic-on-top-${e.key}`,size:256,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),field:null},s.bindGroup=this.bindGroup(s),this.onTopTwins.set(e,s)),s}encodeSlice(e,s,r,n,a,i,o=r.walls){let c=this.drawnSlice(r),l=s===this.pipelines.pick?void 0:this.sliceRect(c,a);l!==null&&(l&&e.setScissorRect(l.x,l.y,l.width,l.height),this.encodeSliceIn(e,s,c,n,a,i,o),l&&e.setScissorRect(this.viewport.x,this.viewport.y,this.viewport.width,this.viewport.height))}sliceRect(e,s){let r=this.viewport,n=this.viewMatrix;if(!r||!n||!e.bounds||this.context?.flat)return;let a=e.offsetLayers,i=a?a[0]:e.layerId,o=a?a[1]:e.layerId,c=.5*((s?.[i]||0)+(s?.[o]||0)),l=e.z+c,d=(e.zBottom??e.z)+c,f=(e.zTop??e.z)+c,h=(e.zLow??e.z)+c,g=Math.min(l,d,f,h),b=Math.max(l,d,f,h),u=e.bounds,m=u[0]*.001,p=u[2]*.001,y=-u[1]*.001,v=-u[3]*.001,x=n[0],M=n[1],S=n[3],T=n[4],A=n[5],_=n[7],I=n[8],R=n[9],N=n[11],B=n[12],O=n[13],P=n[15],F=r.x,K=r.y,$=.5*r.width,W=.5*r.height,J=1/0,re=1/0,ee=-1/0,ae=-1/0;for(let Ne=0;Ne<8;Ne+=1){let C=Ne&1?p:m,L=Ne&2?v:y,j=Ne&4?b:g,q=S*C+_*L+N*j+P;if(!(q>1e-9))return;let he=1/q,ye=F+((x*C+T*L+I*j+B)*he+1)*$,Oe=K+(1-(M*C+A*L+R*j+O)*he)*W;ye<J&&(J=ye),ye>ee&&(ee=ye),Oe<re&&(re=Oe),Oe>ae&&(ae=Oe)}let ue=Math.max(F,Math.floor(J-ai)),ce=Math.max(K,Math.floor(re-ai)),be=Math.min(F+r.width,Math.ceil(ee+ai)),Pe=Math.min(K+r.height,Math.ceil(ae+ai));return be<=ue||Pe<=ce?null:{x:ue,y:ce,width:be-ue,height:Pe-ce}}encodeSliceIn(e,s,r,n,a,i,o=r.walls){this.resident(r),this.writeSlice(r,a,i),e.setBindGroup(0,r.bindGroup);let c=s!==this.pipelines.pick&&!this.context?.flat;this.stencil?this.encodeStencilled(e,s,r,n,a,c):this.encodeAddsOnly(e,s,r),n==="opaque"&&o&&this.encodeSlabWalls(e,s,r,a)}drawWallTiles(e,s,r,n,a,i,o,c){let l=this._frustumPlanes,d=o-i;if(!r||!l){if(c>0&&this.wallPixels(d)<c)return;e.draw(s,a,0,n);return}let f=this.viewMatrix,h=this.renderer.canvas,g=this.eye,b=-1,u=0;for(let m=0;m<r.length;m+=1){let p=r[m];li(l,p.x0,p.y0,i,p.x1,p.y1,o)||c>0&&Lp(f,h,g,p.x0,p.y0,i,p.x1,p.y1,o,d)<c||(b>=0&&b+u===p.first?u+=p.count:(u>0&&e.draw(s,u,0,b),b=p.first,u=p.count))}u>0&&e.draw(s,u,0,b)}wallPixels(e){let s=this.viewMatrix,r=this.renderer.canvas;if(!s||!this.extent||!r)return 1/0;if(this._wallPixelsMatrix===s&&this._wallPixelsCache?.has(e))return this._wallPixelsCache.get(e);let[n,a]=this.extent,i=Lp(s,r,this.eye,n[0],n[1],n[2],a[0],a[1],a[2],e);return this._wallPixelsCache&&(this._wallPixelsMatrix!==s&&(this._wallPixelsMatrix=s,this._wallPixelsCache.clear()),this._wallPixelsCache.set(e,i)),i}wallMinPixels(e="region"){let s=this.renderer?.canvas,r=s?.clientHeight>0?Math.max(1,s.height/s.clientHeight):1;return this.context?.interactive?e==="skirt"?Math.max(cn,2.5*r):Math.max(cn,1.5*r):e==="skirt"?r>1?Math.max(cn,.85*r):cn:cn*r}encodeSlabWalls(e,s,r,n=null){let a=r.offsetLayers,i=a?a[0]:r.layerId,o=a?a[1]:r.layerId,c=.5*((n?.[i]||0)+(n?.[o]||0)),l=(r.zBottom??r.z)+c,d=(r.zTop??r.z)+c,f=d-l,h=this.wallMinPixels("region"),g=this.wallMinPixels("skirt");!r.regionTiles&&!r.skirtTiles&&this.wallPixels(f)<Math.min(h,g)||(this.stencil&&e.setStencilReference(0),r.regionEdges&&Number.isFinite(h)&&(e.setPipeline(s.regionWall),this.drawWallTiles(e,6,r.regionTiles,0,r.regionEdges,l,d,h)),r.skirtEdges&&Number.isFinite(g)&&(e.setPipeline(s.skirt),this.drawWallTiles(e,12,r.skirtTiles,r.regionEdges,r.skirtEdges,l,d,g)))}encodeAddsOnly(e,s,r){let n=r.shapeCount-r.subtractShapes;n&&(e.setPipeline(s.shapeAdd),e.draw(6,n,0,r.subtractShapes))}encodeStencilled(e,s,r,n="opaque",a=null,i=!1){let o=(c,l=ga[c].reference)=>{e.setPipeline(s[c]),e.setStencilReference(l)};this.encodeFill(e,r,o,n,a,i),n==="mask"&&(o("tintCovered"),e.draw(6),o("tintPlain"),e.draw(6)),o("clear"),e.draw(6)}drawShapeTiles(e,s,r,n,a,i){if(!s||!i){e.draw(6,n,0,r);return}let o=-1,c=0;for(let l=0;l<s.length;l+=1){let d=s[l];li(i,d.x0,d.y0,a,d.x1,d.y1,a)||(o>=0&&o+c===d.first?c+=d.count:(c>0&&e.draw(6,c,0,o),o=d.first,c=d.count))}c>0&&e.draw(6,c,0,o)}encodeFill(e,s,r,n,a=null,i=!1){let o=n==="footprint",c=i?this._frustumPlanes:null,l=s.z||0;if(c&&a){let f=s.offsetLayers,h=f?f[0]:s.layerId,g=f?f[1]:s.layerId;l+=.5*((a[h]||0)+(a[g]||0))}s.subtractShapes&&!o&&(r("shapeMask"),this.drawShapeTiles(e,s.subtractShapeTiles,0,s.subtractShapes,l,c)),o||this.encodeBatches(e,s,!0,r,n,a,i);let d=s.shapeCount-s.subtractShapes;d&&(n==="opaque"?r("shapeAdd",s.mark?33:32):r({mask:"shapeLay",blend:"shapeBlend",footprint:"footShape",onFoot:"shapeOnFoot",offFoot:"shapeOffFoot"}[n]),this.drawShapeTiles(e,s.addShapeTiles,s.subtractShapes,d,l,c)),this.encodeBatches(e,s,!1,r,n,a,i)}encodeConformal(e,s,{low:r,foot:n},a,i,o){let c=[s,r,n,...a,...a.map(f=>this.twins.get(f)?.low).filter(Boolean)],l=rk(c.map(f=>this.sliceRect(f,i)));if(l===null)return 0;l&&e.setScissorRect(l.x,l.y,l.width,l.height);let d=this.encodeConformalIn(e,s,{low:r,foot:n},a,i,o);return l&&e.setScissorRect(this.viewport.x,this.viewport.y,this.viewport.width,this.viewport.height),d}encodeConformalIn(e,s,{low:r,foot:n},a,i,o){let c=this.activeSet().color,l=S=>ga[S==="step"||S==="regionStep"?"coat":S],d=(S,T=l(S).reference)=>{e.setPipeline(c[S]),e.setStencilReference(T)},f=(S,T)=>{this.writeSlice(S,i,T),e.setBindGroup(0,S.bindGroup)},h=o(s),g=!this.context?.flat;f(n,h),this.encodeFill(e,n,d,"footprint",i,g),f(s,h),this.encodeFill(e,s,d,"mask",i,g),d("tintHigh"),e.draw(6),e.setBindGroup(0,n.bindGroup);let b=n.offsetLayers,u=b?b[0]:n.layerId,m=b?b[1]:n.layerId,p=.5*((i?.[u]||0)+(i?.[m]||0)),y=(n.zBottom??n.z??0)+p,v=(n.zTop??n.z??0)+p,x=this.wallMinPixels("region"),M=this.wallMinPixels("skirt");n.regionEdges&&Number.isFinite(x)&&(d("regionStep"),this.drawWallTiles(e,6,n.regionTiles,0,n.regionEdges,y,v,n.regionTiles?x:0)),n.skirtEdges&&Number.isFinite(M)&&(n.skirtTiles||this.wallPixels(v-y)>=M)&&(d("step"),this.drawWallTiles(e,12,n.skirtTiles,n.regionEdges,n.skirtEdges,y,v,M)),e.setBindGroup(0,s.bindGroup),d("tintHighCopper"),e.draw(6),d("clearLay"),e.draw(6),f(r,h),this.encodeFill(e,r,d,"mask",i,g),d("tintLow"),e.draw(6),d("clearLay"),e.draw(6);for(let S of a){let T=o(S);f(S,T),this.encodeFill(e,S,d,"onFoot",i,g),d("clear"),e.draw(6);let A=this.twins.get(S)?.low;A&&(f(A,T),this.encodeFill(e,A,d,"offFoot",i,g),d("clear"),e.draw(6))}return e.setBindGroup(0,s.bindGroup),d("clearFoot"),e.draw(6),e.setStencilReference(1),1+a.length}drawFanTiles(e,s,r,n){let a=s.tiles;if(!a||!n)return e.draw(s.vertexCount,1,s.firstVertex,0),s.vertexCount;let i=-1,o=0,c=0;for(let l=0;l<a.length;l+=1){let d=a[l];li(n,d.x0,d.y0,r,d.x1,d.y1,r)||(i>=0&&i+o===d.firstVertex?o+=d.vertexCount:(o>0&&(e.draw(o,1,i,0),c+=o),i=d.firstVertex,o=d.vertexCount))}return o>0&&(e.draw(o,1,i,0),c+=o),c}encodeBatches(e,s,r,n,a="opaque",i=null,o=!1){let c=s.batches.findLast(f=>!f.subtract),l=o?this._frustumPlanes:null,d=s.z||0;if(l&&i){let f=s.offsetLayers,h=f?f[0]:s.layerId,g=f?f[1]:s.layerId;d+=.5*((i[h]||0)+(i[g]||0))}for(let f of s.batches){if(f.subtract!==r||!s.fans||(n("fan"),e.setVertexBuffer(0,s.fans),this.drawFanTiles(e,f,d,l)===0&&f.tiles&&l))continue;!r&&a==="opaque"&&(s.mark||s.role==="dielectric")&&(n("coverMark",s.mark?65:64),e.draw(6,f.coverCount,0,f.firstCover));let g={opaque:"coverAdd",blend:"coverBlend",mask:"coverLay",footprint:"footCover",onFoot:"coverOnFoot",offFoot:"coverOffFoot"}[a];n(r?"coverSubtract":g),e.draw(6,f.coverCount,0,f.firstCover),!r&&(f!==c||a==="footprint")&&(n("coverClear"),e.draw(6,f.coverCount,0,f.firstCover))}}gpuMemoryBytes(){let e=this.valuesBuffer===this.emptyValues?0:this.valuesBuffer.size;this.barrels&&(e+=this.barrels.count*ma),this.walls&&(e+=this.walls.count*kf);let s=new Set;for(let r of this.slices.flatMap(n=>n.plain?[n,n.plain]:[n]))for(let n of[r.shapes,r.covers,r.fans,r.uniform,r.edges,r.cuts])n&&s.add(n);for(let r of s)e+=r.size;return e+this.fieldCache.bytes()}stats(){return{slices:this.slices.map(e=>({key:e.key,role:e.role||"copper",face:e.face,layerId:e.layerId,z:e.z,shapes:e.shapeCount,subtractShapes:e.subtractShapes,regionBatches:e.batches.length,fanVertices:e.lowered.fanVertices.length/2,covers:e.lowered.covers.length/6,approximations:e.lowered.stats})),overlay:this.overlay.mode,barrels:this.barrels?{count:this.barrels.count,skipped:this.barrels.skipped}:null,walls:this.walls?.count||0,gpuMemoryBytes:this.gpuMemoryBytes(),degraded:!this.stencil}}makePlainSlabs(e){let s=new Map;for(let r of this.slices){if(r.role!=="dielectric"||!r.lowered)continue;s.has(r.lowered)||s.set(r.lowered,Rp(r.lowered));let n=s.get(r.lowered);n&&(r.plain=this.uploadSlice({...r,lowered:n,plain:null},e))}}drawnSlice(e){return this.separated&&e.plain?e.plain:e}releaseSlices(){for(let s of this.onTopTwins?.values()||[])s.uniform.destroy();this.onTopTwins=null;for(let s of this.twins?.values()||[])for(let r of Object.values(s))r.uniform.destroy();this.twinBuffers?.forEach(s=>s.destroy()),this.twinBuffers=[],this.twins=new Map;let e=new Set;for(let s of this.slices.flatMap(r=>r.plain?[r,r.plain]:[r]))for(let r of[s.shapes,s.covers,s.fans,s.uniform,s.edges,s.cuts])r&&e.add(r);for(let s of e)s.destroy();this.fieldCache?.clear(),this.slices=[],this.residency=[],this._copperWeight=null}destroy(){this.releaseSlices(),this.barrels?.buffer.destroy(),this.walls?.buffer.destroy(),this.arrows?.buffer.destroy(),this.drawnLayersBuffer?.destroy(),this.palette?.destroy(),this.netsBuffer?.destroy(),this.barrelView?.destroy(),this.layerOffsets?.destroy(),this.valuesBuffer&&this.valuesBuffer!==this.emptyValues&&this.valuesBuffer.destroy(),this.emptyValues?.destroy(),this.emptyField?.destroy(),this.boardClip?.texture.destroy(),this.emptyClip?.destroy()}};function sk({data:t,width:e,height:s}){let r=e+2,n=s+2,a=new Uint8Array(r*n);for(let i=0;i<s;i+=1)for(let o=0;o<e;o+=1)if(t[i*e+o])for(let c=0;c<3;c+=1)a.fill(1,(i+c)*r+o,(i+c)*r+o+3);return{data:a,width:r,height:n}}function rk(t){let e=null;for(let s of t){if(s===void 0)return;if(!s)continue;if(!e){e={...s};continue}let r=Math.min(e.x,s.x),n=Math.min(e.y,s.y);e={x:r,y:n,width:Math.max(e.x+e.width,s.x+s.width)-r,height:Math.max(e.y+e.height,s.y+s.height)-n}}return e}function nk(t){let e=ak(Array.from(t,Number));if(!e)return[0,0,-1,0];let s=l=>[0,1,2,3].map(d=>e[d]*l[0]+e[4+d]*l[1]+e[8+d]*l[2]+e[12+d]*l[3]),r=s([0,0,1,0]),n=Math.hypot(r[0],r[1],r[2]);if(Math.abs(r[3])>1e-9*Math.max(n,1e-30))return[r[0]/r[3],r[1]/r[3],r[2]/r[3],1];let a=s([0,0,1,1]),i=s([0,0,0,1]),o=[0,1,2].map(l=>i[l]/i[3]-a[l]/a[3]),c=Math.hypot(...o)||1;return[...o.map(l=>l/c),0]}function ak(t){let e=new Array(16);e[0]=t[5]*t[10]*t[15]-t[5]*t[11]*t[14]-t[9]*t[6]*t[15]+t[9]*t[7]*t[14]+t[13]*t[6]*t[11]-t[13]*t[7]*t[10],e[4]=-t[4]*t[10]*t[15]+t[4]*t[11]*t[14]+t[8]*t[6]*t[15]-t[8]*t[7]*t[14]-t[12]*t[6]*t[11]+t[12]*t[7]*t[10],e[8]=t[4]*t[9]*t[15]-t[4]*t[11]*t[13]-t[8]*t[5]*t[15]+t[8]*t[7]*t[13]+t[12]*t[5]*t[11]-t[12]*t[7]*t[9],e[12]=-t[4]*t[9]*t[14]+t[4]*t[10]*t[13]+t[8]*t[5]*t[14]-t[8]*t[6]*t[13]-t[12]*t[5]*t[10]+t[12]*t[6]*t[9],e[1]=-t[1]*t[10]*t[15]+t[1]*t[11]*t[14]+t[9]*t[2]*t[15]-t[9]*t[3]*t[14]-t[13]*t[2]*t[11]+t[13]*t[3]*t[10],e[5]=t[0]*t[10]*t[15]-t[0]*t[11]*t[14]-t[8]*t[2]*t[15]+t[8]*t[3]*t[14]+t[12]*t[2]*t[11]-t[12]*t[3]*t[10],e[9]=-t[0]*t[9]*t[15]+t[0]*t[11]*t[13]+t[8]*t[1]*t[15]-t[8]*t[3]*t[13]-t[12]*t[1]*t[11]+t[12]*t[3]*t[9],e[13]=t[0]*t[9]*t[14]-t[0]*t[10]*t[13]-t[8]*t[1]*t[14]+t[8]*t[2]*t[13]+t[12]*t[1]*t[10]-t[12]*t[2]*t[9],e[2]=t[1]*t[6]*t[15]-t[1]*t[7]*t[14]-t[5]*t[2]*t[15]+t[5]*t[3]*t[14]+t[13]*t[2]*t[7]-t[13]*t[3]*t[6],e[6]=-t[0]*t[6]*t[15]+t[0]*t[7]*t[14]+t[4]*t[2]*t[15]-t[4]*t[3]*t[14]-t[12]*t[2]*t[7]+t[12]*t[3]*t[6],e[10]=t[0]*t[5]*t[15]-t[0]*t[7]*t[13]-t[4]*t[1]*t[15]+t[4]*t[3]*t[13]+t[12]*t[1]*t[7]-t[12]*t[3]*t[5],e[14]=-t[0]*t[5]*t[14]+t[0]*t[6]*t[13]+t[4]*t[1]*t[14]-t[4]*t[2]*t[13]-t[12]*t[1]*t[6]+t[12]*t[2]*t[5],e[3]=-t[1]*t[6]*t[11]+t[1]*t[7]*t[10]+t[5]*t[2]*t[11]-t[5]*t[3]*t[10]-t[9]*t[2]*t[7]+t[9]*t[3]*t[6],e[7]=t[0]*t[6]*t[11]-t[0]*t[7]*t[10]-t[4]*t[2]*t[11]+t[4]*t[3]*t[10]+t[8]*t[2]*t[7]-t[8]*t[3]*t[6],e[11]=-t[0]*t[5]*t[11]+t[0]*t[7]*t[9]+t[4]*t[1]*t[11]-t[4]*t[3]*t[9]-t[8]*t[1]*t[7]+t[8]*t[3]*t[5],e[15]=t[0]*t[5]*t[10]-t[0]*t[6]*t[9]-t[4]*t[1]*t[10]+t[4]*t[2]*t[9]+t[8]*t[1]*t[6]-t[8]*t[2]*t[5];let s=t[0]*e[0]+t[1]*e[4]+t[2]*e[8]+t[3]*e[12];return s?e.map(r=>r/s):null}function Hp(t,e=1536){if(!t||t.length<12)return null;let[s,r,n,a]=[1/0,1/0,-1/0,-1/0];for(let g=0;g+3<t.length;g+=4)s=Math.min(s,t[g],t[g+2]),n=Math.max(n,t[g],t[g+2]),r=Math.min(r,t[g+1],t[g+3]),a=Math.max(a,t[g+1],t[g+3]);let i=1;[s,r,n,a]=[s-i,r-i,n+i,a+i];let o=Math.max(Math.max(n-s,a-r)/e,.02),c=Math.max(1,Math.ceil((n-s)/o)),l=Math.max(1,Math.ceil((a-r)/o)),d=new Uint8Array(c*l),f=Array.from({length:l},()=>[]);for(let g=0;g+3<t.length;g+=4){let[b,u,m,p]=[t[g],t[g+1],t[g+2],t[g+3]];if(u===p)continue;let y=Math.max(0,Math.ceil((Math.min(u,p)-r)/o-.5)),v=Math.min(l-1,Math.floor((Math.max(u,p)-r)/o-.5));for(let x=y;x<=v;x+=1)f[x].push(g)}let h=[];for(let g=0;g<l;g+=1){let b=r+(g+.5)*o;h.length=0;for(let u of f[g]){let[m,p,y,v]=[t[u],t[u+1],t[u+2],t[u+3]];p<=b!=v<=b&&h.push(m+(b-p)/(v-p)*(y-m))}h.sort((u,m)=>u-m);for(let u=0;u+1<h.length;u+=2){let m=Math.max(0,Math.ceil((h[u]-s)/o-.5)),p=Math.min(c-1,Math.floor((h[u+1]-s)/o-.5));p>=m&&d.fill(1,g*c+m,g*c+p+1)}}return{data:d,width:c,height:l,originMm:[s,r],pitchMm:o}}function ik(t,e,s=0){let r=new Map((e||[]).map(n=>[Number(n.id),n]));for(let n of t||[]){let a=r.get(Number(n.layerId));if(n.kind!=="copper"||!a||!n.quantMin||!n.quantSize)continue;let i=n.quantSize[2]===1;return n.quantMin[2]+(i?0:n.quantSize[2]/2)-Number(a.z_mm||0)/1e3}return Number(s||0)/1e3}async function $c({renderer:t,layers:e,colorFor:s,bytes:r,wasm:n,toleranceNm:a,nets:i=[],features:o=[],boardZOffsetMm:c=0,pack:l=null,cache:d=null,pool:f=null,netIds:h=null}){let g={},b=performance.now(),u=H=>{let Me=performance.now();g[H]=Math.round(Me-b),b=Me},m=l||await tn(r,{wasm:n}),p=m.lowerSlice?m:null,y=async()=>p??=await tn(r,{wasm:n});u("open");let v=ik(t.entries,e,c),{planned:x,unmatched:M}=up(m.header,e,v),S=new Map(e.map(H=>[Number(H.id),H])),T=performance.now(),A=[...new Set(x.map(H=>H.key))],_=a??Bs,I=new Map,R=d?{cacheKey:d.cacheKey,wasmKey:Qs(),toleranceNm:_}:null;if(R){let H=A.filter(Me=>!I.has(Me));for(let[Me,mt]of await rn(d.store,R,H))I.set(Me,mt);g.cached=A.filter(Me=>I.has(Me)).length}let N=A.filter(H=>!I.has(H)),B=wp(m.header),O=new Set,P=R&&typeof d.store.adopt=="function"&&d.store.enabled!==!1?{identity:R,writes:[],adopt(H,Me){d.store.adopt(Za(R.cacheKey,R.wasmKey,R.toleranceNm,H),Me),O.add(H)}}:null,F=N.length?f?await f.lower(N,_,B,P):await Sp(r,N,_,n??en(),{weights:B}):new Map;g.lowerIn=N.length?F?"workers":"main":"none";let K=new Map;for(let H of N){let Me=F?.get(H);K.set(H,Me||(await y()).lowerSlice(H,a)),I.set(H,Me?ei(Me):K.get(H))}let $=x.map(H=>({...H,color:H.role==="copper"?s(S.get(H.layerId)):H.color||[1,1,1,1],lowered:I.get(H.key)})),W=_p($),J=W.map(([H,Me])=>ri(H,Me)),re=R?await rn(d.store,R,J):new Map,ee=W.filter((H,Me)=>!re.has(J[Me])),ae=ee.length&&f?await f.steps(ee.map(([H,Me])=>[Me.lowered,H.lowered]),P,ee.map(([H,Me])=>ri(H,Me))):[],ue=new Map;ee.forEach(([H,Me],mt)=>{ae[mt]&&ue.set(ri(H,Me),ae[mt])}),W.forEach(([H],Me)=>{let mt=ue.get(J[Me]);H.step=re.get(J[Me])||mt&&ei(mt)||null}),g.steps=`${re.size} cached, ${ue.size} in workers, ${W.length-re.size-ue.size} here`;let ce=H=>!!F?.get(H)||ue.has(H),be=new Map([...K,...ue].filter(([H])=>!(P&&ce(H)))),Pe=R&&be.size?Fc(d.store,R,be):Promise.resolve(),Ne=performance.now()-T;u("lower"),await gs.prewarm(t);let C=new gs(t);C.setSlices($),u("slices");let L=$.find(H=>H.role==="dielectric"&&H.lowered?.contourEdges?.length)?.lowered.contourEdges,j=Hp(L),q=await m.barrels();C.setBarrels(hp(m.header,q,$,L)),C.setBoardClipMask(j),u("barrels");let he=new Set;for(let H=0;H<q.words.length;H+=Ja)he.add(q.words[H]);C.edgePlated=!!m.header.stack?.edge_plating,C.setWalls(pp($,I,e,v)),u("walls");let ye=h?null:await m.netIndices?.(),Oe=h||bp(ye?{header:m.header,netIndices:()=>ye}:m,i);C.setOperationNets(Oe),u("nets");let js=Promise.resolve();if(R){let H=ye?Fc(d.store,R,new Map([[sn,mp(m.header,q,ye)]])):Promise.resolve(),Me=P?[...K.keys(),...ue.keys()].filter(ce):[];js=Promise.all([Pe,H,...P?.writes||[]]).then(()=>{if(Me.every(mt=>O.has(mt)))return xp(d.store,R)})}let Pt=new Map;for(let H of o||[])H?.sourceUid&&(Pt.has(H.sourceUid)||Pt.set(H.sourceUid,[]),Pt.get(H.sourceUid).push(H));return u("features"),p&&p!==m&&p.free(),{cacheWrites:js,pack:m,analytic:C,unmatched:M,lowerMs:Ne,timings:g,zOffset:v,operations:Zs(m.header),overlay:null,netIds:Oe,featuresBySource:Pt,barrelOperations:he,lowered:I}}async function hi(t,e){let s=(await t.pack.binding(e))?.source_uid,r=s?t.featuresBySource?.get(s)||[]:[],n=t.netIds?.[e]||0,a=r.find(i=>Number(i.netId)===n)||r[0];return a?Number(a.id):0}async function Yc(t,e,s){let r=td+e;if(s.features.has(r))return r;let n=await t.pack.binding(e);if(!n)return 0;let a=String(n.refdes||""),i=String(n.pad_number||"");if(a&&!i)return Number(s.componentFeatures.get(a)?.featureId||0);let o=Number(t.netIds?.[e]||0);return!i&&!o?0:(s.features.set(r,{id:r,kind:String(n.source_kind||"copper"),...a?{designator:a}:{},...i?{padNumber:i}:{},netId:o,sourceUid:String(n.source_uid||""),bounds:null}),r)}function Xp(t,e){if(!e)return t.analytic.clearOverlay(),t.overlay=null,null;if(e.kind==="operation_values"){let s=Pc(e.values,t.operations),r=e.range||er(s);t.analytic.setOperationValues(s,r),t.overlay={...e,values:s,range:r}}else if(e.kind==="field_tiles"){let s=fp(e.tiles),r=e.range||er([...s.values()].flatMap(n=>[...er(n.values)]));t.analytic.setFieldRasters(s,r),t.overlay={...e,range:r,slices:[...s.keys()]}}else if(e.kind==="field_grid"){let s=Qa(e.grid),r=e.range||er([...s.values()].flatMap(a=>[...er(a.values)])),n=e.values?Pc(e.values,t.operations):null;t.analytic.setFieldRasters(s,r,n),t.overlay={kind:e.kind,quantity:e.quantity,units:e.units,range:r,slices:[...s.keys()],barrels:n,net:e.grid?.net??null}}else throw new TypeError(`unknown analytic overlay kind ${e.kind}`);return{kind:e.kind,range:t.overlay.range}}function Xc(t,e,s=!1){let[r,n]=Array.isArray(t.pitchMm)?t.pitchMm:[t.pitchMm,t.pitchMm],a=(e[0]-t.originMm[0])/r-.5,i=(e[1]-t.originMm[1])/n-.5,o=(m,p)=>m<0||p<0||m>=t.width||p>=t.height?NaN:t.values[p*t.width+m],[c,l]=[Math.floor(a),Math.floor(i)],[d,f]=[a-c,i-l],h=o(c,l),g=o(c+1,l),b=o(c,l+1),u=o(c+1,l+1);return[h,g,b,u].every(Number.isFinite)?(h*(1-d)+g*d)*(1-f)+(b*(1-d)+u*d)*f:s?NaN:o(Math.floor(a+.5),Math.floor(i+.5))}function ok(t,e,s){let[r,n]=Array.isArray(t.pitchMm)?t.pitchMm:[t.pitchMm,t.pitchMm],a=(e[0]-t.originMm[0])/r-.5,i=(e[1]-t.originMm[1])/n-.5,o=NaN,c=1/0;for(let l=Math.floor(i)-s+1;l<=Math.floor(i)+s;l+=1)for(let d=Math.floor(a)-s+1;d<=Math.floor(a)+s;d+=1){if(d<0||l<0||d>=t.width||l>=t.height)continue;let f=t.values[l*t.width+d],h=(d-a)**2+(l-i)**2;Number.isFinite(f)&&h<c&&([o,c]=[f,h])}return o}function $p(t){let e=new Map;for(let s of t.analytic.slices){if(!s.field||!(s.role===void 0||s.role==="copper"))continue;let r=e.get(s.layerId);(!r||s.z>r.z)&&e.set(s.layerId,s)}return[...e.values()].map(s=>({slice:s,key:s.key,layerId:s.layerId,cells:s.field.values.reduce((r,n)=>r+(Number.isFinite(n)?1:0),0)}))}function Yp(t,e){if(!e)return 0;let s=(t||[]).find(r=>r?.name===e)||(t||[]).find(r=>(r?.aliases||[]).includes(e));return s&&Number(s.id)||0}var qp=48,ck=70,Wp=2e-6,lk=.95;function dk(t,e,s,{spacingMm:r=null,floor:n=.001,density:a=ck,width:i=.07,minLength:o=.3}={}){let c=t.filter(v=>v.role==="copper"&&e.has(v.key)&&s.has(v.key)&&v.face===(v.bottom?"bottom":"top"));if(!c.length)return{data:new ArrayBuffer(0),count:0,spacingMm:0,max:0,reference:0};let l=c.reduce((v,x)=>[Math.min(v[0],x.bounds[0]),Math.min(v[1],x.bounds[1]),Math.max(v[2],x.bounds[2]),Math.max(v[3],x.bounds[3])],[1/0,1/0,-1/0,-1/0]),d=r||Math.max(l[2]-l[0],l[3]-l[1])/a,f=[];for(let v of c){let[x,M]=[e.get(v.key),s.get(v.key)],[S,T,A,_]=v.bounds;for(let I=l[0]+Math.ceil((S-l[0])/d)*d+d/2;I<=A;I+=d)for(let R=l[1]+Math.ceil((T-l[1])/d)*d+d/2;R<=_;R+=d){let N=Xc(x,[I,R],!0),B=Xc(M,[I,R],!0),O=Math.hypot(N,B);O>0&&f.push({face:v,x:I,y:R,jx:N,jy:B,size:O})}}let h=f.map(v=>v.size).sort((v,x)=>v-x),g=h.length?h[h.length-1]:0,b=h.length?h[Math.min(h.length-1,Math.floor(lk*h.length))]:0,u=f.filter(v=>v.size>=n*b),m=new ArrayBuffer(u.length*qp),p=new Float32Array(m),y=new Uint32Array(m);return u.forEach((v,x)=>{let M=x*(qp/4),[S,T]=v.face.offsetLayers||[v.face.layerId,v.face.layerId],A=v.face.bottom?-Wp:Wp,_=Math.min(1,v.size/b),I=.9*d*(o+(1-o)*Math.sqrt(_))/1e3;p.set([v.x/1e3,-v.y/1e3,v.face.z+A,i*d/1e3,v.jx/v.size,-v.jy/v.size,I,_],M),y.set([S,T,0,0],M+8)}),{data:m,count:u.length,spacingMm:d,max:g,reference:b}}function Jc(t,e){if(!e)return t.analytic.setArrows(null),t.vectors=null,t.vectorInput=null,null;let s=t.analytic.style,r=dk(t.analytic.slices,Qa(e.x),Qa(e.y),{density:s.arrowDensity,width:s.arrowWidth,minLength:s.arrowMinLength});return t.analytic.setArrows(r),t.vectorInput=e,t.vectors={quantity:e.quantity,units:e.units,max:r.max,reference:r.reference,spacingMm:r.spacingMm},{count:r.count,max:r.max,reference:r.reference,spacingMm:r.spacingMm}}function Jp(t,e){let s=t.analytic.style,r=t.analytic.setStyle(e);return["arrowDensity","arrowWidth","arrowMinLength"].some(a=>s[a]!==r[a])&&t.vectorInput&&Jc(t,t.vectorInput),r}function Qp(t,e){for(let s of t?.chunks||[]){let r=Number(s.first_operation_index);if(e>=r&&e<r+Number(s.operation_count||0))return s.slice_key}return null}function pi(t,e,s,r=null,n=null,a=0){let i=null;for(let o of t.analytic.slices){if(!o.field||Math.abs(e.direction[2])<1e-12||r&&o.key!==r||n&&!n.has(Number(o.layerId)))continue;let[c,l]=o.offsetLayers||[o.layerId,o.layerId],d=o.z+.5*((s?.[c]||0)+(s?.[l]||0)),f=(d-e.origin[2])/e.direction[2];if(!r&&!(f>0)||i&&f>=i.t)continue;let h=[e.origin[0]+f*e.direction[0],e.origin[1]+f*e.direction[1],d],g=[h[0]*1e3,-h[1]*1e3],b=Xc(o.field,g);!Number.isFinite(b)&&a>0&&(b=ok(o.field,g,a)),Number.isFinite(b)&&(i={t:f,value:b,sliceKey:o.key,boardMm:g,world:h})}return i&&{value:i.value,sliceKey:i.sliceKey,boardMm:i.boardMm,world:i.world}}async function Qc(t,e,s=null){let r=t.overlay,n=r?.kind==="operation_values"?r.values[e]:r?.barrels?.[e],a=r?.kind!=="operation_values"&&Number.isFinite(n)&&(!t.barrelOperations||t.barrelOperations.has(e)),i=r?.kind==="operation_values"||a?n:s?.value;return a&&(s={...s,sliceKey:"via barrel"}),{operationIndex:e,featureId:await hi(t,e)||null,binding:await t.pack.binding(e),...Number.isFinite(i)?{value:i,quantity:r.quantity,units:r.units}:{},...s?{sliceKey:s.sliceKey,boardMm:s.boardMm,world:s.world}:{}}}var uk=2048,fk=.22,Zp=2,eb=1024,tb=160;function hk(t,e,s){let r=Float32Array.from(t,o=>Number.isFinite(o)?o:NaN),n=new Int32Array(e*s),a=0,i=0;for(let o=0;o<r.length;o+=1)Number.isFinite(r[o])&&(n[i++]=o);for(;a<i;){let o=n[a++],c=o%e,l=(o-c)/e;for(let[d,f]of[[c-1,l],[c+1,l],[c,l-1],[c,l+1]]){if(d<0||f<0||d>=e||f>=s)continue;let h=f*e+d;Number.isFinite(r[h])||(r[h]=r[o],n[i++]=h)}}return r}function pk(t,e,s){let[r,n,a,i]=t,o=(a-r)/1e3,c=(i-n)/1e3,l=(r+a)/2e3,d=-(n+i)/2e3,f=s-e||1;return new Float32Array([2/o,0,0,0,0,2/c,0,0,0,0,1/f,0,-2*l/o,-2*d/c,-e/f,1])}function bk(t,e=uk){let s=t[2]-t[0],r=t[3]-t[1],n=e/Math.max(s,r,1e-9);return[Math.max(1,Math.round(s*n)),Math.max(1,Math.round(r*n))]}var gk=`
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
`,bi=`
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
`,Rt=64,mk=`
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
${bi.slice(bi.indexOf("fn cell("),bi.indexOf("struct ReliefOut"))}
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
`,yk=`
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
`,gi=class{constructor(e){this.analytic=e,this.renderer=e.renderer,this.device=e.device,this.uniform=this.device.createBuffer({label:"relief",size:tb,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.scratch=new ArrayBuffer(tb),this.sampler=this.device.createSampler({magFilter:"linear",minFilter:"linear"}),this.layer=null,this.vertexCount=0}get ready(){return this.vertexCount>0}pipeline(){if(this.reliefPipeline)return this.reliefPipeline;let e=this.device.createShaderModule({label:"relief",code:bi.replace("PALETTE",yk).replace("PATCH_SIZE",String(Rt))});return this.reliefPipeline=this.device.createRenderPipeline({label:"relief",layout:"auto",vertex:{module:e,entryPoint:"vs_relief_patch"},fragment:{module:e,entryPoint:"fs_relief",targets:[{format:this.renderer.format}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:this.renderer.depthFormat,depthWriteEnabled:!0,depthCompare:"greater"},multisample:{count:this.renderer.sampleCount||1}}),this.reliefPipeline}gridPipeline(){if(this.gridComputePipeline)return this.gridComputePipeline;let e=this.device.createShaderModule({label:"relief-grid",code:mk});return this.gridComputePipeline=this.device.createComputePipeline({label:"relief-grid",layout:"auto",compute:{module:e,entryPoint:"cs_grid"}}),this.gridComputePipeline}patchIndices(){if(this.patchIndexBuffer)return this.patchIndexBuffer;let e=Rt+1,s=new Uint16Array(Rt*Rt*6),r=0;for(let n=0;n<Rt;n+=1)for(let a=0;a<Rt;a+=1){let i=n*e+a;s.set([i,i+1,i+e,i+e,i+1,i+e+1],r),r+=6}return this.patchIndexBuffer=this.device.createBuffer({label:"relief-patch-indices",size:s.byteLength,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST}),this.device.queue.writeBuffer(this.patchIndexBuffer,0,s),this.patchIndexBuffer}computeGrid(){let[e,s]=this.grid;this.points=this.device.createBuffer({label:"relief-points",size:e*s*16,usage:GPUBufferUsage.STORAGE}),this.writeUniform(new Float32Array(16));let r=this.gridPipeline(),n=this.device.createBindGroup({layout:r.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:this.uniform}},{binding:1,resource:this.field.createView()},{binding:2,resource:{buffer:this.points}}]}),a=this.device.createCommandEncoder(),i=a.beginComputePass({label:"relief-grid"});i.setPipeline(r),i.setBindGroup(0,n),i.dispatchWorkgroups(Math.ceil(e/8),Math.ceil(s/8)),i.end(),this.device.queue.submit([a.finish()])}netPipeline(){if(this.netMaskPipeline)return this.netMaskPipeline;let e=this.device.createShaderModule({label:"relief-net-mask",code:gk});return this.netMaskPipeline=this.device.createRenderPipeline({label:"relief-net-mask",layout:"auto",vertex:{module:e,entryPoint:"vs_full"},fragment:{module:e,entryPoint:"fs_net",targets:[{format:"r8unorm"}]},primitive:{topology:"triangle-list"}}),this.netMaskPipeline}build(e,{range:s,netId:r=0,heightShare:n=fk}={}){let a=this.maskKey,i=this.mask&&a?.slices===this.analytic.slices&&a.nets===this.analytic.netsBuffer&&a.layer===e?.layerId&&a.net===r,o=i?this.mask:null;i&&(this.mask=null),this.release();let c=e?.field;if(!c)return o?.destroy(),!1;let l=this.boundsOf(e),[d,f]=bk(l);if(o)this.mask=o;else{let y=this.renderMask(e.layerId,l,d,f);this.mask=this.filterMask(y,d,f,r),y.destroy(),this.maskKey={slices:this.analytic.slices,nets:this.analytic.netsBuffer,layer:e.layerId,net:r}}let h=hk(c.values,c.width,c.height),g=Float32Array.from(h,y=>Number.isFinite(y)?y:3e38);this.field=this.device.createTexture({label:"relief-field",size:[c.width,c.height],format:"r32float",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST}),this.device.queue.writeTexture({texture:this.field},g,{bytesPerRow:c.width*4},[c.width,c.height]);let[b,u]=Array.isArray(c.pitchMm)?c.pitchMm:[c.pitchMm,c.pitchMm],m=Math.max(l[2]-l[0],l[3]-l[1])/1e3,p=[Math.min(eb,Math.max(2,Math.ceil((l[2]-l[0])/b*Zp)+1)),Math.min(eb,Math.max(2,Math.ceil((l[3]-l[1])/u*Zp)+1))];return this.layer=e.layerId,this.sliceKey=e.key,this.boundsMm=l,this.base=e.z,this.height=m*n,this.grid=p,this.vertexCount=(p[0]-1)*(p[1]-1)*6,this.params={field:c,pitch:[b,u],range:s||[0,1]},this.computeGrid(),this.patches=Math.ceil((p[0]-1)/Rt)*Math.ceil((p[1]-1)/Rt),this.bindGroup=this.device.createBindGroup({layout:this.pipeline().getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:this.uniform}},{binding:1,resource:this.field.createView()},{binding:2,resource:this.mask.createView()},{binding:3,resource:this.sampler},{binding:4,resource:{buffer:this.analytic.palette}},{binding:5,resource:{buffer:this.points}}]}),this.renderer.invalidate?.(),!0}boundsOf(e){let s=this.analytic.slices.filter(a=>a.layerId===e.layerId&&(a.role===void 0||a.role==="copper")),r=(s.length?s:[e]).map(a=>a.bounds),n=.05;return[Math.min(...r.map(a=>a[0]))-n,Math.min(...r.map(a=>a[1]))-n,Math.max(...r.map(a=>a[2]))+n,Math.max(...r.map(a=>a[3]))+n]}renderMask(e,s,r,n){let{analytic:a,renderer:i,device:o}=this,c=a.extent,l=(c?.[0][2]??-.01)-.001,d=(c?.[1][2]??.01)+.001,f=pk(s,l,d),h=o.createTexture({label:"relief-pick",size:[r,n],format:"rg32uint",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),g=o.createTexture({label:"relief-pick-depth",size:[r,n],format:i.depthFormat,usage:GPUTextureUsage.RENDER_ATTACHMENT}),b={view:g.createView(),depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard"};i.stencil&&Object.assign(b,{stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"});let u=o.createCommandEncoder(),m=u.beginRenderPass({colorAttachments:[{view:h.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:b}),p=i.innerCopperMode;i.innerCopperMode="all";try{i.writeGlobals(f,0,0,0,0),i.stencil&&m.setStencilReference(1),a.encodeInto(m,null,new Set([e]),!0,{matrix:f,showBoard:!1})}finally{i.innerCopperMode=p}return m.end(),o.queue.submit([u.finish()]),g.destroy(),h}filterMask(e,s,r,n){let{device:a}=this,i=a.createTexture({label:"relief-mask",size:[s,r],format:"r8unorm",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),o=a.createBuffer({label:"relief-net",size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});a.queue.writeBuffer(o,0,new Uint32Array([n>>>0,0,0,0]));let c=this.netPipeline(),l=a.createBindGroup({layout:c.getBindGroupLayout(0),entries:[{binding:0,resource:e.createView()},{binding:1,resource:{buffer:this.analytic.netsBuffer}},{binding:2,resource:{buffer:o}}]}),d=a.createCommandEncoder(),f=d.beginRenderPass({colorAttachments:[{view:i.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}]});return f.setPipeline(c),f.setBindGroup(0,l),f.draw(3),f.end(),a.queue.submit([d.finish()]),o.destroy(),i}encode(e,s){return this.ready?(this.writeUniform(s),e.setPipeline(this.pipeline()),e.setBindGroup(0,this.bindGroup),e.setIndexBuffer(this.patchIndices(),"uint16"),e.drawIndexed(Rt*Rt*6,this.patches),1):0}writeUniform(e){let s=new Float32Array(this.scratch),r=new Uint32Array(this.scratch);s.set(e,0),s.set(this.boundsMm,16),s.set(this.params.field.originMm,20),s.set(this.params.pitch,22),r[24]=this.params.field.width,r[25]=this.params.field.height,r[26]=this.grid[0],r[27]=this.grid[1],s.set(this.params.range,28),s[30]=this.base,s[31]=this.height,s.set([.35,.45,.82,0],32),this.device.queue.writeBuffer(this.uniform,0,this.scratch)}worldBounds(){if(!this.ready)return null;let[e,s,r,n]=this.boundsMm;return[e/1e3,-n/1e3,this.base,r/1e3,-s/1e3,this.base+this.height]}release(){this.mask?.destroy(),this.field?.destroy(),this.points?.destroy(),this.points=null,this.mask=null,this.field=null,this.bindGroup=null,this.vertexCount=0,this.layer=null}destroy(){this.release(),this.uniform.destroy(),this.patchIndexBuffer?.destroy()}};var vk="PRSMSH01",xk="prism.sim.mesh-pack",wk=Object.freeze({size:"descending",min_angle:"ascending",cut_fraction:"ascending",slaved:"descending",pieces:"descending",indicator:"descending"});function rb(t){let e=t instanceof Uint8Array?t:new Uint8Array(t);if(e.length<8)return!1;for(let s=0;s<8;s+=1)if(e[s]!==vk.charCodeAt(s))return!1;return!0}async function Mk(t){let e=t instanceof Uint8Array?t:new Uint8Array(t);if(rb(e))return e.buffer.slice(e.byteOffset,e.byteOffset+e.byteLength);let s=new Blob([e]).stream().pipeThrough(new DecompressionStream("deflate"));return new Response(s).arrayBuffer()}function kk(t){let e=new Uint8Array(t);if(!rb(e))throw new Error(`not a mesh pack (${JSON.stringify(new TextDecoder().decode(e.subarray(0,8)))})`);let s=new DataView(t).getUint32(8,!0),r=JSON.parse(new TextDecoder().decode(e.subarray(12,12+s)));if(r.schema!==xk)throw new Error(`unexpected schema ${r.schema}`);if(r.version!=="a0")throw new Error(`unsupported mesh pack version ${r.version}`);let n=Math.ceil((12+s)/8)*8,a=(M,S,T,A)=>{let _=Number(S?.offset);if(!Number.isInteger(_)||_<0||_%8)throw new Error(`${A}: offset ${S?.offset} is not 8-aligned`);let I=n+_+T*M.BYTES_PER_ELEMENT;if(I>t.byteLength)throw new Error(`${A}: runs past the data (${I} > ${t.byteLength})`);return new M(t,n+_,T)},i=fn(r.nodes,"nodes"),o=r.triangles||!r.quads?fn(r.triangles,"triangles"):0,c=r.quads?fn(r.quads,"quads"):0,l=o+c,d=a(Int32Array,r.nodes,i*2,"nodes"),f=r.triangles?a(Uint32Array,r.triangles,o*3,"triangles"):new Uint32Array(0);mi(f,i,"triangles");let h=c?a(Uint32Array,r.quads,c*4,"quads"):new Uint32Array(0);mi(h,i,"quads");let g=(M,S)=>{if((M.dtype||"f32")!=="f32")throw new Error(`${S} ${M.name}: dtype ${M.dtype} is not f32`);return{name:String(M.name),unit:M.unit??"",values:a(Float32Array,M,l,`${S} ${M.name}`)}},b=(M,S)=>{let T=fn(M.piece_vertices,`${S} piece_vertices`),A=fn(M.piece_triangles,`${S} piece_triangles`),_={sliceKey:String(M.slice_key),netKey:M.net_key==null?"":String(M.net_key),vertices:a(Int32Array,M.piece_vertices,T*2,`${S} piece_vertices`),triangles:a(Uint32Array,M.piece_triangles,A*3,`${S} piece_triangles`),element:a(Uint32Array,M.piece_element,A,`${S} piece_element`),piece:M.piece_id?a(Uint32Array,M.piece_id,A,`${S} piece_id`):null,pieceCount:A,vertexCount:T};return mi(_.triangles,T,`${S} piece_triangles`),mi(_.element,l,`${S} piece_element`),Number.isFinite(Number(M.exact_area_nm2))&&(_.exactAreaNm2=Number(M.exact_area_nm2)),_.fields=(M.element_fields||[]).map(I=>g(I,`${S} element field`)),_.elementBase=0,_},u=(r.layers||[]).map((M,S)=>b(M,`layers[${S}] (${M.slice_key}, ${M.net_key})`)),m=r.domain?b({slice_key:"",net_key:"",...r.domain},"domain"):null,p=(r.element_fields||[]).map(M=>g(M,"element field")),y=new Uint32Array(l+1);for(let M=0;M<l;M+=1)y[M+1]=y[M]+(M<o?3:4);let v=new Uint32Array(f.length+h.length);v.set(f,0),v.set(h,f.length);let x=[...new Set(u.map(M=>M.sliceKey))];return{header:r,buffer:t,dataStart:n,nodes:d,triangles:f,quads:h,corners:v,cornerStart:y,nodeCount:i,triangleCount:o,quadCount:c,elementCount:l,group:r.group==null?null:String(r.group),edgeRanges:x.map(M=>({sliceKey:M,first:0,count:l})),layers:u,domain:m,fields:p,markers:(r.markers||[]).map(M=>({kind:String(M.kind??"marker"),id:M.id,x:Number(M.x)||0,y:Number(M.y)||0,radius:Number(M.radius)||0,sliceKeys:(M.slice_keys||[]).map(String),netKey:M.net_key==null?"":String(M.net_key)}))}}function fn(t,e){let s=Number(t?.count);if(!Number.isInteger(s)||s<0)throw new Error(`${e}: count ${t?.count} is not a whole number`);return s}function mi(t,e,s){for(let r=0;r<t.length;r+=1)if(t[r]>=e)throw new Error(`${s}: index ${t[r]} at ${r} is out of range (${e})`)}async function nb(t){return kk(await Mk(t))}function sb(t){let e=1/0,s=-1/0;for(let r=0;r<t.length;r+=1){let n=t[r];n<e&&(e=n),n>s&&(s=n)}return e<=s?[e,s]:null}function Sk(t){if(Number.isFinite(t.exactAreaNm2))return t.exactAreaNm2*1e-12;let{vertices:e,triangles:s}=t,r=0;for(let n=0;n+2<s.length;n+=3){let a=2*s[n],i=2*s[n+1],o=2*s[n+2];r+=Math.abs((e[i]-e[a])*(e[o+1]-e[a+1])-(e[o]-e[a])*(e[i+1]-e[a+1]))}return r*5e-13}function ab(t,e){let{header:s}=t;return{key:e,label:s.label??"",run:s.run??null,pass:s.pass??null,kind:s.kind??null,bundleSha256:s.bundle_sha256??null,producer:s.producer??null,nodes:t.nodeCount,elements:t.elementCount,pieceTriangles:t.layers.reduce((r,n)=>r+n.pieceCount,0),layers:t.layers.map(r=>({sliceKey:r.sliceKey,netKey:r.netKey,pieceTriangles:r.pieceCount,areaMm2:Sk(r),fields:(r.fields||[]).map(n=>n.name)})),group:t.group??null,quads:t.quadCount||0,domain:!!t.domain,fields:hn(t),markers:t.markers.length,summary:s.summary??null}}function tr(t,e){return t.fields.find(s=>s.name===e)||null}function ib(t,e,{count:s=20,order:r=null}={}){let n=tr(t,e),a=(r||wk[e]||"descending")==="ascending",i=n?[{values:n.values,base:0,layer:null}]:Ik(t,e).map(({layer:c,field:l})=>({values:l.values,base:c.elementBase||0,layer:t.layers.indexOf(c)}));if(!i.length)throw new Error(`the mesh pack has no element field ${e}`);let o=[];for(let c of i)for(let l=0;l<c.values.length;l+=1)Number.isFinite(c.values[l])&&o.push({index:c.base+l,value:c.values[l],...c.layer==null?{}:{layer:c.layer}});return o.sort(a?(c,l)=>c.value-l.value||c.index-l.index:(c,l)=>l.value-c.value||c.index-l.index),o.slice(0,Math.max(0,s))}function ob(t,e){return t?Number.isFinite(e)?t.hide==="above"?e<=t.value:e>=t.value:!1:!0}function cb(t,e){return Array.from(t.corners.subarray(t.cornerStart[e],t.cornerStart[e+1]))}function Ek(t,e){return cb(t,e).map(s=>[t.nodes[s*2],t.nodes[s*2+1]])}function el(t,e){if(!(e>=0&&e<t.elementCount))return null;let s=Ek(t,e),r={};for(let l of t.fields){let d=l.values[e];r[l.name]=Number.isFinite(d)?d:null}let n=[];for(let l of t.layers){let d=e-(l.elementBase||0);if(!l.fields?.length||d<0||d>=l.fields[0].values.length)continue;let f=Object.fromEntries(l.fields.map(h=>[h.name,Number.isFinite(h.values[d])?h.values[d]:null]));Object.values(f).some(h=>h!==null)&&n.push({sliceKey:l.sliceKey,netKey:l.netKey,fields:f})}let a=s.map(l=>l[0]),i=s.map(l=>l[1]),o=l=>l.reduce((d,f)=>d+f,0)/l.length/1e6,c=t.sources?.find(l=>e>=l.elementBase&&e<l.elementBase+l.elementCount);return{index:e,...c?{source:c.key,sourceIndex:e-c.elementBase}:{},nodes:cb(t,e),cornersMm:s.map(([l,d])=>[l/1e6,d/1e6]),centroidMm:[o(a),o(i)],boundsMm:[Math.min(...a)/1e6,Math.min(...i)/1e6,Math.max(...a)/1e6,Math.max(...i)/1e6],fields:r,...n.length?{layers:n}:{},units:Object.fromEntries(hn(t).map(l=>[l.name,l.unit]))}}function Zc(t,e,s,r,n,a){return(s-t)*(a-e)-(r-e)*(n-t)}function lb(t,e,s,r,n,a,i,o){let c=Zc(t,e,s,r,i,o),l=Zc(s,r,n,a,i,o),d=Zc(n,a,t,e,i,o),f=c<0||l<0||d<0,h=c>0||l>0||d>0;return!(f&&h)}function Tk(t,e,s,r){let n=1/0,a=1/0,i=-1/0,o=-1/0;for(let M=0;M<t.length;M+=2)t[M]<n&&(n=t[M]),t[M]>i&&(i=t[M]),t[M+1]<a&&(a=t[M+1]),t[M+1]>o&&(o=t[M+1]);if(!(n<=i)||!r)return{x0:0,y0:0,size:1,nx:0,ny:0,start:new Uint32Array(1),cells:new Uint32Array(0)};let c=Math.max(1,i-n),l=Math.max(1,o-a),d=Math.max(1,Math.sqrt(c*l*2/r)),f=Math.min(4096,Math.max(1,Math.ceil(c/d))),h=Math.min(4096,Math.max(1,Math.ceil(l/d))),g=c/f,b=l/h,u=new Int32Array(r*4),m=new Uint32Array(f*h+1),p=(M,S,T,A)=>Math.min(A-1,Math.max(0,Math.floor((M-S)/T)));for(let M=0;M<r;M+=1){let S=1/0,T=1/0,A=-1/0,_=-1/0;for(let O=s[M];O<s[M+1];O+=1){let P=t[e[O]*2],F=t[e[O]*2+1];P<S&&(S=P),P>A&&(A=P),F<T&&(T=F),F>_&&(_=F)}let I=p(S,n,g,f),R=p(A,n,g,f),N=p(T,a,b,h),B=p(_,a,b,h);u.set([I,R,N,B],M*4);for(let O=N;O<=B;O+=1)for(let P=I;P<=R;P+=1)m[O*f+P+1]+=1}for(let M=1;M<m.length;M+=1)m[M]+=m[M-1];let y=m.slice(),v=m.slice(0,f*h),x=new Uint32Array(y[f*h]);for(let M=0;M<r;M+=1){let[S,T,A,_]=u.subarray(M*4,M*4+4);for(let I=A;I<=_;I+=1)for(let R=S;R<=T;R+=1)x[v[I*f+R]++]=M}return{x0:n,y0:a,sx:g,sy:b,nx:f,ny:h,start:y,cells:x}}function db(t,e,s,r=null){t.grid??=Tk(t.nodes,t.corners,t.cornerStart,t.elementCount);let{grid:n,nodes:a,corners:i,cornerStart:o}=t;if(!n.nx)return-1;let c=(e-n.x0)/n.sx,l=(s-n.y0)/n.sy;if(!(c>=0&&l>=0&&c<=n.nx&&l<=n.ny))return-1;let d=Math.min(n.ny-1,Math.floor(l))*n.nx+Math.min(n.nx-1,Math.floor(c));for(let f=n.start[d];f<n.start[d+1];f+=1){let h=n.cells[f],g=o[h],b=i[g]*2;for(let u=g+1;u+1<o[h+1];u+=1){let m=i[u]*2,p=i[u+1]*2;if(lb(a[b],a[b+1],a[m],a[m+1],a[p],a[p+1],e,s)&&(!r||r(h)))return h}}return-1}function Ak(t,e){if(t.byElement)return t.byElement;let s=new Uint32Array(e+1);for(let a=0;a<t.pieceCount;a+=1)s[t.element[a]+1]+=1;for(let a=1;a<s.length;a+=1)s[a]+=s[a-1];let r=s.slice(0,e),n=new Uint32Array(t.pieceCount);for(let a=0;a<t.pieceCount;a+=1)n[r[t.element[a]]++]=a;return t.byElement={start:s,items:n},t.byElement}function ub(t,e,s,r,n){let{start:a,items:i}=Ak(e,t.elementCount),o=e.vertices;for(let c=a[s];c<a[s+1];c+=1){let l=i[c],d=e.triangles[l*3]*2,f=e.triangles[l*3+1]*2,h=e.triangles[l*3+2]*2;if(lb(o[d],o[d+1],o[f],o[f+1],o[h],o[h+1],r,n))return{triangle:l,piece:e.piece?e.piece[l]:0}}return null}function fb(t){let e=[];for(let s of[...t.layers.map(r=>r.sliceKey),...t.markers.flatMap(r=>r.sliceKeys)])e.includes(s)||e.push(s);return e}function hb(t){return[...new Set(t.layers.map(e=>e.netKey))]}function pb(t){if(t.length===1)return t[0].pack;let e=t.reduce((p,{pack:y})=>p+y.nodeCount,0),s=t.reduce((p,{pack:y})=>p+y.elementCount,0),r=t.reduce((p,{pack:y})=>p+y.corners.length,0),n=new Int32Array(e*2),a=new Uint32Array(r),i=new Uint32Array(s+1),o=[];for(let{pack:p}of t)for(let y of p.fields)o.some(v=>v.name===y.name)||o.push({name:y.name,unit:y.unit});let c=o.map(({name:p,unit:y})=>({name:p,unit:y,values:new Float32Array(s).fill(NaN)})),l=[],d=[],f=[],h=[],g=0,b=0,u=0;for(let{key:p,pack:y}of t){n.set(y.nodes,g*2);for(let v=0;v<y.corners.length;v+=1)a[u+v]=y.corners[v]+g;for(let v=0;v<y.elementCount;v+=1)i[b+v+1]=u+y.cornerStart[v+1];for(let v of y.fields)c.find(x=>x.name===v.name).values.set(v.values,b);for(let v of y.layers){let x=new Uint32Array(v.element.length);for(let M=0;M<x.length;M+=1)x[M]=v.element[M]+b;l.push({...v,element:x,elementBase:b+v.elementBase,byElement:void 0,source:p})}d.push(...y.markers);for(let v of y.edgeRanges)f.push({...v,first:v.first+b});h.push({key:p,elementBase:b,elementCount:y.elementCount}),g+=y.nodeCount,b+=y.elementCount,u+=y.corners.length}let m=t[0].pack;return{header:{...m.header,label:m.header.group?`group ${m.header.group}`:m.header.label},nodes:n,corners:a,cornerStart:i,nodeCount:e,elementCount:s,group:m.group,edgeRanges:f,layers:l,domain:null,fields:c,markers:d,sources:h}}function Ik(t,e){return t.layers.map(s=>({layer:s,field:s.fields?.find(r=>r.name===e)||null})).filter(s=>s.field)}function hn(t){let e=t.fields.map(s=>({name:s.name,unit:s.unit,scope:"element",range:sb(s.values)}));for(let s of t.layers)for(let r of s.fields||[]){let n=e.find(i=>i.name===r.name),a=sb(r.values);n?n.scope==="layer"&&a&&(n.range=n.range?[Math.min(n.range[0],a[0]),Math.max(n.range[1],a[1])]:a):e.push({name:r.name,unit:r.unit,scope:"layer",range:a})}return e}var _k=2e-6,Rk=3e-6,bb=3e38,yi=4294967295,gb=192,sl=bt,tl=48,Bk=Object.freeze({edges:"copper",pieces:"layers",markers:!0,edgeWidth:1.25,edgeFadePx:3,edgeColor:"#14181d",edgeOpacity:.85,copperEdgeColor:"#7a3e0c",highlight:"#ff3b30",colorBy:null,colormap:Rs.fieldColormap,range:null,threshold:null});function sr(t){let e=String(t).replace(/^#/,"");if(!/^[0-9a-fA-F]{6}$/.test(e))throw new TypeError(`colour ${t} is not #rrggbb`);return[0,2,4].map(s=>Number.parseInt(e.slice(s,s+2),16)/255)}function mb(t={},e=Bk,s=null){let r={...e,...t||{}};if(Vr(r.colormap),sr(r.edgeColor),sr(r.highlight),sr(r.copperEdgeColor),r.edges===!0&&(r.edges="copper"),r.edges===!1&&(r.edges="off"),!["off","copper","all"].includes(r.edges))throw new TypeError(`edges must be off, copper or all, not ${r.edges}`);if(!["layers","domain","none"].includes(r.pieces))throw new TypeError(`pieces must be layers, domain or none, not ${r.pieces}`);for(let n of["edgeWidth","edgeFadePx"]){if(!(Number(r[n])>=0&&Number(r[n])<=32))throw new RangeError(`${n} must be in [0, 32]`);r[n]=Number(r[n])}if(r.edgeOpacity=Math.min(1,Math.max(0,Number(r.edgeOpacity))),r.range!=null&&!(Array.isArray(r.range)&&r.range.length===2&&r.range.every(Number.isFinite)))throw new TypeError("range is [min, max] or null");if(r.threshold!=null){let{value:n,hide:a="below",field:i=null}=r.threshold;if(!Number.isFinite(Number(n)))throw new TypeError("threshold.value must be a number");if(a!=="below"&&a!=="above")throw new TypeError("threshold.hide is below or above");r.threshold={value:Number(n),hide:a,field:i??null}}if(s){for(let n of[r.colorBy,r.threshold&&(r.threshold.field??r.colorBy)])if(n&&!hn(s).some(a=>a.name===n))throw new Error(`the mesh pack has no element field ${n}`);if(r.threshold&&!(r.threshold.field??r.colorBy))throw new Error("a threshold needs a field (threshold.field or colorBy)")}return r}function Nk(t){let e=po[t%po.length],s=[.86,.87,.88];return e.map((r,n)=>r*.3+s[n]*.7)}function Ck(t,e){let s=new Map;for(let r of t){let n=(e||[]).filter(d=>d.key===r&&(d.role===void 0||d.role==="copper"));if(!n.length)continue;let a=n[0],i=!!a.bottom,o=i?-1:1,c=i?a.zBottom??Math.min(...n.map(d=>d.z)):a.zTop??Math.max(...n.map(d=>d.z)),l=0;if(a.outer)for(let d of e)(d.role==="mask"||d.role==="paste"||d.role==="silk")&&!!d.faceDown===i&&(l=Math.max(l,o*(d.z-c)));s.set(r,{layerId:Number(a.layerId),face:c,sign:o,coat:l})}return s}var Ok=`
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

const PALETTE = ${sl}u;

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
  let t = clamp((value - view.range.x) / max(view.range.y - view.range.x, 1e-30), 0.0, 1.0) * ${bt-1}.0;
  let i = u32(floor(t));
  let j = min(i + 1u, ${bt-1}u);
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
`,Pk={color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}},vi=class{constructor(e){this.renderer=e,this.device=e.device,this.pack=null,this.style=mb(),this.selected=-1,this.viewScratch=new ArrayBuffer(gb),this.view=this.device.createBuffer({label:"mesh-view",size:gb,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.empty=this.storage(new Float32Array([bb,0,0,0]),"mesh-empty"),this.buffers=[],this.values=null,this.paletteData=Ys(this.style.colormap,bt)}get shown(){return!!this.pack}storage(e,s){let r=this.device.createBuffer({label:s,size:Math.max(16,Math.ceil(e.byteLength/4)*4),usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});return e.byteLength&&this.device.queue.writeBuffer(r,0,e.buffer,e.byteOffset,e.byteLength),r}pipelines(){if(this.compiled)return this.compiled;let{device:e,renderer:s}=this,r=Array.from({length:8},(o,c)=>({binding:c,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:c===0?"uniform":"read-only-storage"}}));this.layout=e.createBindGroupLayout({label:"mesh",entries:r});let n=e.createPipelineLayout({bindGroupLayouts:[this.layout]}),a=e.createShaderModule({label:"mesh",code:Ok}),i=(o,c,l,{blend:d=!1,depthWrite:f=!1}={})=>e.createRenderPipeline({label:`mesh-${o}`,layout:n,vertex:{module:a,entryPoint:c},fragment:{module:a,entryPoint:l,targets:[{format:s.format,...d?{blend:Pk}:{}}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:s.depthFormat,depthWriteEnabled:f,depthCompare:"greater-equal"},multisample:{count:s.sampleCount||1}});return this.compiled={pieces:i("pieces","vs_piece","fs_piece",{blend:!0,depthWrite:!0}),elements:i("elements","vs_element","fs_element",{blend:!0}),markers:i("markers","vs_marker","fs_marker",{blend:!0})},this.compiled}setPack(e){if(e===this.pack)return;if(this.release(),this.pack=e||null,this.selected=-1,!e){this.renderer.invalidate?.();return}this.slices=fb(e);let s=hb(e),r=u=>(this.buffers.push(u),u);this.nodes=r(this.storage(e.nodes,"mesh-nodes"));let n=new Uint32Array(e.cornerStart.length+e.corners.length+e.nodes.length);n.set(e.cornerStart,0),n.set(e.corners,e.cornerStart.length),n.set(new Uint32Array(e.nodes.buffer,e.nodes.byteOffset,e.nodes.length),e.cornerStart.length+e.corners.length),this.elementBases={corners:e.cornerStart.length,nodes:e.cornerStart.length+e.corners.length},this.elementData=r(this.storage(n,"mesh-element-data"));let a=Fk(e);this.outlineStart=a.start,this.outlineCorners=r(this.storage(a.corners,"mesh-outline-corners")),this.outlineOwners=r(this.storage(a.owners,"mesh-outline-owners")),this.edgeRanges=e.edgeRanges.map(u=>({slot:this.slices.indexOf(u.sliceKey),first:a.start[u.first]*3,count:(a.start[u.first+u.count]-a.start[u.first])*3}));let i=e.layers.map(u=>({...u,tint:Nk(s.indexOf(u.netKey))}));if(e.domain)for(let u of this.slices)i.push({...e.domain,sliceKey:u,tint:[.78,.79,.8],domain:!0});let o=i.reduce((u,m)=>u+m.vertices.length,0),c=i.reduce((u,m)=>u+m.triangles.length,0),l=new Int32Array(o),d=new Uint32Array(c),f=new Uint32Array(c/3);this.layers=[];let h=0,g=0;for(let u of i){l.set(u.vertices,h);let m=h/2;for(let y=0;y<u.triangles.length;y+=1)d[g+y]=u.triangles[y]+m;let p=Lk(u,e);for(let y=0;y<u.element.length;y+=1)f[g/3+y]=(u.element[y]|p[y]<<29)>>>0;this.layers.push({sliceKey:u.sliceKey,tint:u.tint,domain:!!u.domain,fields:u.domain?[]:u.fields||[],elementBase:u.elementBase||0,first:g,count:u.triangles.length}),h+=u.vertices.length,g+=u.triangles.length}this.pieceVertices=r(this.storage(l,"mesh-piece-vertices")),this.pieceTriangles=r(this.storage(d,"mesh-piece-triangles")),this.pieceOwners=r(this.storage(f,"mesh-piece-owners"));let b=[];for(let u of e.markers)for(let m of u.sliceKeys)b.push(u.x*1e-9,-u.y*1e-9,u.radius*1e-9,this.slices.indexOf(m));this.ringCount=b.length/4,this.rings=r(this.storage(Float32Array.from(b),"mesh-markers")),this.placeCount=this.slices.length+this.layers.length,this.placeData=new Float32Array(this.placeCount*(tl/4)),this.placeWords=new Uint32Array(this.placeData.buffer),this.table=r(this.device.createBuffer({label:"mesh-table",size:sl*16+Math.max(tl,this.placeData.byteLength),usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})),this.writePalette(),this.placements=null,this.placementsFor=null,this.bindGroups=null,this.applyStyle()}setStyle(e){let s=mb(e,this.style,this.pack),r=s.colormap!==this.style.colormap;return this.style=s,r&&this.writePalette(),this.applyStyle(),this.style}setSelection(e){this.selected=Number.isInteger(e)&&e>=0?e:-1,this.renderer.invalidate?.()}writePalette(){this.paletteData=Ys(this.style.colormap,bt),this.table&&this.device.queue.writeBuffer(this.table,0,this.paletteData),this.renderer.invalidate?.()}valuesBuffer(){let{pack:e}=this;if(!this.style.colorBy&&!this.style.threshold)return this.values?.buffer||this.empty;if(this.values)return this.values.buffer;let s=[...e.fields.map(o=>({field:o,layer:null})),...this.layers.flatMap(o=>o.fields.map(c=>({field:c,layer:o})))],r=s.reduce((o,{field:c})=>o+c.values.length,0),n=new Float32Array(r+4).fill(bb),a=new Map,i=0;for(let{field:o,layer:c}of s){for(let l=0;l<o.values.length;l+=1)Number.isFinite(o.values[l])&&(n[i+l]=o.values[l]);a.set(c?`${this.layers.indexOf(c)}:${o.name}`:o.name,i),i+=o.values.length}return this.values={buffer:this.storage(n,"mesh-values"),bases:a,vertexBase:r},this.values.buffer}fieldBase(e){return(e&&this.values?.bases.get(e))??this.values?.vertexBase??0}layerBase(e,s){return(s?this.values?.bases.get(`${e}:${s}`):void 0)??yi}scopeOf(e){return!e||!this.pack?null:tr(this.pack,e)?"element":"layer"}colorRange(){let{colorBy:e,range:s}=this.style;return!e||!this.pack?[0,1]:s||hn(this.pack).find(r=>r.name===e)?.range||[0,1]}thresholdField(){let{threshold:e,colorBy:s}=this.style;return e?e.field??s:null}applyStyle(){if(!this.pack)return;this.pipelines();let e=this.valuesBuffer();if(this.bindGroups?.values===e){this.renderer.invalidate?.();return}let s=(r,n,a)=>this.device.createBindGroup({layout:this.layout,entries:[this.view,this.table,e,r,n,a,this.rings,this.elementData].map((i,o)=>({binding:o,resource:{buffer:i}}))});this.bindGroups={elements:s(this.nodes,this.outlineCorners,this.outlineOwners),pieces:s(this.pieceVertices,this.pieceTriangles,this.pieceOwners),values:e},this.renderer.invalidate?.()}slicePlacements(){let e=this.renderer.analytic?.slices||null;return this.placementsFor!==e&&(this.placements=Ck(this.slices,e),this.placementsFor=e),this.placements}unmatchedSlices(){if(!this.pack)return[];let e=this.slicePlacements();return this.slices.filter(s=>!e.has(s))}sliceZ(e,s,r=!0){let n=this.slicePlacements().get(e);if(!n)return null;let a=s?.[n.layerId]||0;return n.face+a+n.sign*(n.coat+(r?Rk:_k))}sliceShown(e,s){let r=this.slicePlacements().get(e);return!!r&&(!s||s.has(r.layerId))}encode(e,s,r,n){if(!this.pack||!this.bindGroups)return{draws:0,triangles:0};let a=this.pipelines(),{style:i}=this,o=this.placeData,c=this.placeWords,l=tl/4,d=new Set,f=(S,T,A,_,I,R)=>{let N=S*l;o.set([T??0,A??0,_?1:0,0],N),o.set(I,N+4),c.set(R,N+8)};this.slices.forEach((S,T)=>{let A=this.sliceShown(S,n);f(T,this.sliceZ(S,r,!1),this.sliceZ(S,r,!0),A,[0,0,0,0],[yi,yi,0,0]),A&&d.add(T)});let h=this.scopeOf(i.colorBy)==="layer"?i.colorBy:null,g=this.scopeOf(this.thresholdField())==="layer"?this.thresholdField():null,b=[],u=i.pieces==="none"?"layers":i.pieces,m=i.pieces!=="none",p=m||i.edges!=="off";this.layers.forEach((S,T)=>{let A=this.slices.length+T,_=p&&u===(S.domain?"domain":"layers")&&this.sliceShown(S.sliceKey,n);f(A,this.sliceZ(S.sliceKey,r,!1),0,_,[...S.tint,1],[this.layerBase(T,h),this.layerBase(T,g),S.elementBase,m?1:0]),_&&S.count&&b.push({slot:A,layer:S})}),this.device.queue.writeBuffer(this.table,sl*16,o),this.writeView(s,{colorLayer:h,limitLayer:g});let y=0,v=0;if(b.length){e.setPipeline(a.pieces),e.setBindGroup(0,this.bindGroups.pieces);for(let{slot:S,layer:T}of b)e.draw(T.count,1,T.first,S),y+=1,v+=T.count/3}let x=i.edges==="all"?this.edgeRanges.filter(S=>d.has(S.slot)&&S.count):[],M=this.selected;if(i.edges!=="all"&&M>=0&&M<this.pack.elementCount){let S=this.outlineStart[M]*3,T=(this.outlineStart[M+1]-this.outlineStart[M])*3;x=this.pack.edgeRanges.filter(_=>M>=_.first&&M<_.first+_.count).map(_=>({slot:this.slices.indexOf(_.sliceKey),first:S,count:T})).filter(_=>d.has(_.slot))}if(x.length){e.setPipeline(a.elements),e.setBindGroup(0,this.bindGroups.elements);for(let S of x)e.draw(S.count,1,S.first,S.slot),y+=1,v+=S.count/3}return i.markers&&this.ringCount&&d.size&&(e.setPipeline(a.markers),e.setBindGroup(0,this.bindGroups.elements),e.draw(6,this.ringCount),y+=1,v+=this.ringCount*2),{draws:y,triangles:v}}writeView(e,{colorLayer:s=null,limitLayer:r=null}={}){let n=new Float32Array(this.viewScratch),a=new Uint32Array(this.viewScratch),{style:i}=this;n.fill(0),n.set(e,0),n.set([this.renderer.canvas?.width||1,this.renderer.canvas?.height||1],16),n[18]=i.edgeWidth,n[19]=i.edgeFadePx,n.set([...sr(i.edgeColor),i.edgeOpacity],20),n.set([...sr(i.highlight),1],24),n.set(this.colorRange(),28),n[30]=i.threshold?.value??0,a[31]=this.selected>=0?this.selected:yi,a[32]=i.colorBy?s?3:1:0,a[33]=i.threshold?i.threshold.hide==="above"?2:1:0,a[34]=this.fieldBase(s?null:i.colorBy),a[35]=this.fieldBase(r?null:this.thresholdField()),a[36]=this.values?.vertexBase??0,a[37]=r?1:0,a[38]={off:0,copper:1,all:2}[i.edges],a[39]=this.elementBases?.corners??0,n.set([...sr(i.copperEdgeColor),.95],40),a[44]=this.elementBases?.nodes??0,this.device.queue.writeBuffer(this.view,0,this.viewScratch)}gpuMemoryBytes(){if(!this.pack)return 0;let e=this.view.size+(this.values?.buffer.size||0);for(let s of this.buffers)e+=s.size;return e}release(){for(let e of this.buffers)e.destroy();this.values?.buffer.destroy(),this.values=null,this.buffers=[],this.table=null,this.bindGroups=null,this.pack=null}destroy(){this.release(),this.view.destroy(),this.empty.destroy()}};function Fk(t){let{corners:e,cornerStart:s,elementCount:r}=t,n=new Uint32Array(r+1);for(let c=0;c<r;c+=1)n[c+1]=n[c]+(s[c+1]-s[c]-2);let a=n[r],i=new Uint32Array(a*3),o=new Uint32Array(a);for(let c=0;c<r;c+=1){let l=s[c],d=s[c+1]-l,f=n[c];if(d===3){i.set(e.subarray(l,l+3),f*3),o[f]=(c|7<<29)>>>0;continue}let[h,g,b,u]=e.subarray(l,l+4);i.set([h,g,b],f*3),o[f]=(c|5<<29)>>>0,f+=1,i.set([h,b,u],f*3),o[f]=(c|3<<29)>>>0}return{start:n,corners:i,owners:o}}function Lk(t,e){let{vertices:s,triangles:r,element:n}=t,a=r.length/3,i=new Int32Array(s.length/2),o=new Map;for(let h=0;h<i.length;h+=1){let g=`${s[h*2]},${s[h*2+1]}`,b=o.get(g);b===void 0&&o.set(g,b=o.size),i[h]=b}let c=o.size+1,l=(h,g)=>i[h]<i[g]?i[h]*c+i[g]:i[g]*c+i[h],d=new Map;for(let h=0;h<a;h+=1)for(let g=0;g<3;g+=1){let b=l(r[h*3+(g+1)%3],r[h*3+(g+2)%3]);d.set(b,(d.get(b)||0)+1)}let f=new Uint8Array(a);for(let h=0;h<a;h+=1){let g=n[h];for(let b=0;b<3;b+=1){let u=r[h*3+(b+1)%3],m=r[h*3+(b+2)%3];d.get(l(u,m))===1&&(jk(e,g,s[u*2],s[u*2+1],s[m*2],s[m*2+1])||(f[h]|=1<<b))}}return f}function jk(t,e,s,r,n,a){let i=t.cornerStart[e],o=t.cornerStart[e+1]-i;for(let c=0;c<o;c+=1){let l=t.corners[i+c]*2,d=t.corners[i+(c+1)%o]*2,[f,h,g,b]=[t.nodes[l],t.nodes[l+1],t.nodes[d],t.nodes[d+1]],u=Math.hypot(g-f,b-h)||1,m=(p,y)=>Math.abs((g-f)*(y-h)-(b-h)*(p-f))/u;if(m(s,r)<=2&&m(n,a)<=2)return!0}return!1}function yb(t){let e=new Map,s=null,r={},n=-1,a=null,i=u=>{let m=e.get(u);return m?.group?[...e].filter(([,p])=>p.group===m.group).map(([p,y])=>({key:p,pack:y})):[{key:u,pack:m}]},o=()=>{let u=t.renderer();return u?(u.meshOverlay??=new vi(u),u.meshOverlay):null},c=()=>s?a:null,l=u=>{let m=e.get(u);if(!m)return null;let p=ab(m,u),y=o(),v=m.group?i(u).map(S=>S.key):null,x=u===s||!!(s&&v?.includes(s)),M=x&&y?.pack?Object.fromEntries([...y.slicePlacements()].map(([S,T])=>[S,T.layerId])):null;return{...p,groupMembers:v,shown:x,sliceLayers:M,unmatchedSlices:u===s&&y?y.unmatchedSlices():null}},d=()=>{let u=o(),m=c();if(!u||!m)return[];let p=t.visibleLayers();return u.slices.filter(y=>u.sliceShown(y,p))},f=u=>{let m=o(),p=m?.style.threshold,y=m?.thresholdField();if(!p||!y||!tr(u,y))return null;let v=tr(u,y).values;return x=>ob(p,v[x])},h=(u,m,p=null)=>{let y=el(u,m);return y?{pack:s,...y,...p?{sliceKey:p}:{}}:null},g=u=>{n=Number.isInteger(u)?u:-1,o()?.setSelection(n)},b=u=>{let m=o();if(s=u!=null&&e.has(String(u))?String(u):null,n=-1,a=s?pb(i(s)):null,!m)return s?l(s):null;if(m.setPack(c()),s)try{m.setStyle(r)}catch{r={},m.setStyle({colorBy:null,threshold:null,range:null})}return s?l(s):null};return{async loadMeshPack(u,{key:m=null}={}){let p=await nb(u instanceof Uint8Array?u:new Uint8Array(u)),y=String(m??(p.header.label||`mesh ${e.size+1}`));e.set(y,p);let v=s&&p.group&&e.get(s)?.group===p.group;return(y===s||v)&&b(s),l(y)},meshPacks(){return[...e.keys()].map(l)},setMeshPack:b,setMeshStyle(u){r={...r,...u||{}};let m=o();return!m||!c()?{...r}:m.setStyle(u||{})},setMeshSelection:g,meshElement(u){let m=c();return m?h(m,Number(u)):null},meshElementAt(u,m){let p=c(),y=o(),v=p&&y?t.worldRay(u,m):null;if(!v||Math.abs(v.direction[2])<1e-12)return null;let x=t.layerOffsets(),M=d().map(T=>({key:T,t:(y.sliceZ(T,x)-v.origin[2])/v.direction[2]})).filter(T=>T.t>0).sort((T,A)=>T.t-A.t),S=f(p);for(let{key:T,t:A}of M){let _=(v.origin[0]+A*v.direction[0])*1e9,I=-(v.origin[1]+A*v.direction[1])*1e9,R=p.edgeRanges.filter(P=>P.sliceKey===T),B=db(p,_,I,P=>R.some(F=>P>=F.first&&P<F.first+F.count)&&(!S||S(P)));if(B<0)continue;let O=p.layers.filter(P=>P.sliceKey===T).map(P=>({layer:P,hit:ub(p,P,B,_,I)})).filter(P=>P.hit).map(({layer:P,hit:F})=>({netKey:P.netKey,piece:F.piece,...P.fields?.length?{fields:Object.fromEntries(P.fields.map(K=>{let $=K.values[B-(P.elementBase||0)];return[K.name,Number.isFinite($)?$:null]}))}:{}}));return{...h(p,B,T),pointMm:[_/1e6,I/1e6],copper:O}}return null},meshWorst({field:u,count:m=20,order:p=null}={}){let y=c();return y?ib(y,u,{count:m,order:p}):[]},frameMeshElement(u,{context:m=8,spanMm:p=null}={}){let y=c(),v=o(),x=y?el(y,Number(u)):null,M=y?y.edgeRanges.filter(F=>Number(u)>=F.first&&Number(u)<F.first+F.count).map(F=>F.sliceKey):[],S=d(),T=M.find(F=>S.includes(F))||M[0]||S[0],A=T?v.sliceZ(T,t.layerOffsets()):null;if(!x||A==null)return!1;let[_,I,R,N]=x.boundsMm,B=(p??Math.max(R-_,N-I)*m)/2,[O,P]=x.centroidMm;return t.frame([(O-B)/1e3,-(P+B)/1e3,A,(O+B)/1e3,-(P-B)/1e3,A]),g(x.index),!0},meshMarkers(){let u=c(),m=o();if(!u||!m)return[];let p=t.layerOffsets(),y=new Set(d());return u.markers.map(v=>{let x=v.sliceKeys.find(S=>y.has(S)),M=x?m.sliceZ(x,p):null;return{...v,client:M==null?null:t.project([v.x*1e-9,-v.y*1e-9,M])}})},meshStats(){let u=t.renderer()?.meshOverlay;return{packs:e.size,shown:s,selection:n,gpuMemoryBytes:u?.gpuMemoryBytes()||0,unmatchedSlices:u?.unmatchedSlices()||[],style:u?.pack?u.style:{...r}}},unloadMeshPack(u){let m=String(u);e.delete(m),m===s&&b(null)}}}var rl=.001,vb=Object.freeze([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),Dk=30,pn=Object.freeze({restricted:{color:[.55,.57,.6,1],label:"Restricted"},loading:{color:[.7,.76,.82,1],label:"Loading\u2026"},building:{color:[.62,.72,.84,1],label:"Building 3D view\u2026"},missing:{color:[.78,.76,.7,1],label:"No 3D view"},failed:{color:[.86,.6,.56,1],label:"3D view failed"},unknown:{color:[.78,.76,.7,1],label:""}}),xb=Object.freeze([rl,0,0,0,0,rl,0,0,0,0,rl,0,0,0,0,1]);function Uk([t,e,s]){return[1,0,0,0,0,1,0,0,0,0,1,0,t,e,s,1]}function zk([t,e,s]){return[t,0,0,0,0,e,0,0,0,0,s,0,0,0,0,1]}function nl(t,e){return ct(xb,ct(t,e))}var Gk=Object.freeze([1e3,0,0,0,0,0,-1e3,0,0,1e3,0,0,0,0,0,1]),Kk=Object.freeze([1,0,0,0,0,0,-1,0,0,1,0,0,0,0,0,1]);function wb(t,e){let s=ct(t,e.matrixMm||vb);return nl(s,e.url?Kk:Gk)}function Mb(t,e){return ct(t,e||vb)}function xi(t,e){let s=e.minMm,r=e.maxMm.map((n,a)=>Math.max(n-s[a],.2));return ct(xb,ct(t,ct(Uk(s),zk(r))))}function kb(t){return[1e3,0,0,0,0,1e3,0,0,0,0,1e3,0,0,0,-1e3*(Number(t?.[5])||0)+0,1]}function Sb(t,e,s){return t.restricted?"restricted":!t.assetId||!e?"missing":s==="loaded"?null:s==="failed"?"failed":e.status==="ready"?e.bundleUrl?"loading":"building":pn[e.status]?e.status:"unknown"}function al(t){return!!(t&&t.status==="ready"&&t.bundleUrl)}function Eb(t,e){return!t||t.bundleUrl!==e.bundleUrl||t.loadState==="failed"?"create":t.loadState==="waiting"&&al(e)?"load":"keep"}function Tb(t){return(t?.occurrences||[]).filter(e=>e.kind==="board"||e.kind==="entry"||e.restricted||(e.kind==="body"||e.kind==="part")&&e.model!=null)}function Vk(t,e){if(!t)return[0,0,0];let s=Number(t.depth)||0,r=t.axis||[0,0,0],n=s*Math.max(0,Math.min(1,Number(e)||0))*Dk;return[0,1,2].map(a=>(Number(r[a])||0)*n)}function Ab(t,e,s){let r=Vk(e,s);if(!r[0]&&!r[1]&&!r[2])return t;let n=[...t];return n[12]+=r[0],n[13]+=r[1],n[14]+=r[2],n}var je=10,Hk=10,wi=t=>{let e=Ss(t);return e>1e-9?Z(t,1/e):null};function _b(t,e,s,r=je,n=je){if(t.length<2)return t;let a=(c,l,d,f)=>{let h=d&&f>0?wi(d):null;if(!h)return null;let g=Ss(Be(l,c))/2;return g>1e-6?ie(c,Z(h,Math.min(f,g))):null},i=a(t[0],t[1],e,r),o=a(t[t.length-1],t[t.length-2],s,n);return[t[0],...i?[i]:[],...t.slice(1,-1),...o?[o]:[],t[t.length-1]]}function Ib(t){let e=0;for(let s=1;s<t.length;s+=1)e+=Ss(Be(t[s],t[s-1]));return e}function Rb(t,e=0){if(t.length<3)return{samples:[...t],lengthMm:Ib(t),minRadiusMm:null,violations:[]};let s=[t[0]],r=null,n=[];for(let a=1;a<t.length-1;a+=1){let[i,o,c]=[t[a-1],t[a],t[a+1]],l=Ss(Be(o,i)),d=Ss(Be(c,o)),f=wi(Be(o,i)),h=wi(Be(c,o));if(!f||!h){s.push(o);continue}let g=Math.acos(Math.max(-1,Math.min(1,te(f,h))));if(g<1e-6){s.push(o);continue}if(Math.PI-g<1e-6){if(s.push(o),r=0,e>0){let _=Math.min(l,d)*.25,I=Be(o,Z(f,_)),R=ie(o,Z(h,_));n.push({atMm:o,radiusMm:0,arcSamplesMm:[...I,...o,...R]})}continue}let b=Math.min(l,d)/2,u=b/Math.tan(g/2);(r===null||u<r)&&(r=u);let m=Be(o,Z(f,b)),p=ie(o,Z(h,b)),y=wi(Be(h,f));if(!y){s.push(o);continue}let v=ie(o,Z(y,Math.hypot(b,u))),x=Be(m,v),M=Be(p,v),S=Math.max(2,Math.ceil(g*180/Math.PI/Hk)),T=Math.sin(g),A=[];for(let _=0;_<=S;_+=1){let I=_/S,R=ie(v,ie(Z(x,Math.sin((1-I)*g)/T),Z(M,Math.sin(I*g)/T)));s.push(R),A.push(R)}e>0&&u<e&&n.push({atMm:A[Math.floor(A.length/2)],radiusMm:u,arcSamplesMm:A.flat()})}return s.push(t[t.length-1]),{samples:s,lengthMm:Ib(s),minRadiusMm:r,violations:n}}function Bb(t,e=null,s=null,r=je,n=je){return Rb(_b(t,e,s,r,n),0).samples}function rr(t,{normalA:e=null,normalB:s=null,exitA:r=je,exitB:n=je,minBendRadiusMm:a=0}={}){return Rb(_b(t,e,s,r,n),a)}var il=[.96,.62,.04,1],Nb=[.22,.74,.97,1],qk=[.94,.15,.18,.96],Cb=.45,Wk=new Set(["waypoint","branch-point","auto"]),Xk=new Set(["bend","clearance"]),Mt=t=>Array.isArray(t)?t:[],ms=t=>Number.isFinite(t),bn=t=>!!(t&&t.length>=3&&ms(t[0])&&ms(t[1])&&ms(t[2])),Ob=t=>Array.isArray(t)&&t.length>=3?[Number(t[0])||0,Number(t[1])||0,Number(t[2])||0,t.length>3?Math.max(0,Math.min(1,Number(t[3]))):1]:[...il];function $k(t){let e=t?.exitMm;if(Array.isArray(e)&&e.length>=2)return[Number.isFinite(Number(e[0]))&&Number(e[0])>=0?Number(e[0]):je,Number.isFinite(Number(e[1]))&&Number(e[1])>=0?Number(e[1]):je];if(e!=null&&Number.isFinite(Number(e))&&Number(e)>=0){let s=Number(e);return[s,s]}return[je,je]}function Pb(t){let e=Mt(t.pathMm);if(e.length<2||!e.every(bn))return{};let s=i=>bn(i)?i.slice(0,3).map(Number):null,r=Array.isArray(t.normals)?[s(t.normals[0]),s(t.normals[1])]:[null,null],n=$k(t),a=Number(t.minBendRadiusMm)>0?Number(t.minBendRadiusMm):0;return{pathMm:e.map(i=>i.slice(0,3).map(Number)),normals:r,exitMm:n,...a>0?{minBendRadiusMm:a}:{}}}function Yk(t){let e=[];for(let s of Mt(t)){let r=Number(s?.radiusMm);if(!(r>0))continue;let n=o=>ms(Number(o))?Number(o):0,a=o=>bn(o)?o.slice(0,3).map(Number):null,i=Array.isArray(s.endsMm)?[a(s.endsMm[0]),a(s.endsMm[1])]:null;e.push({xMm:n(s.xMm),yMm:n(s.yMm),radiusMm:r,color:Ob(s.color),ringMm:n(s.ringMm),layMm:n(s.layMm),phase:n(s.phase),...i&&(i[0]||i[1])?{endsMm:i}:{}})}return e.length?{strands:e}:{}}function Mi(t){let e=t?.samplesMm;if(Array.isArray(e)&&e.length>=6&&e.length%3===0&&e.every(ms))return[...e];let s=Pb(t);if(!s.pathMm)return null;let[r,n]=s.exitMm??[je,je],a=Bb(s.pathMm,s.normals[0],s.normals[1],r,n).flat();return a.length>=6&&a.every(ms)?a:null}function Fb(t){let e=[];for(let s of Mt(t)){let r=s?.harness;if(typeof r=="string")for(let n of Mt(s.segments)){let a=Pb(n),i=Number(n.radiusMm);if(!(i>0))continue;let o=null,c=[];if(Array.isArray(n?.samplesMm)&&n.samplesMm.length>=6&&n.samplesMm.length%3===0&&n.samplesMm.every(ms)){if(o=[...n.samplesMm],a.pathMm&&a.minBendRadiusMm>0){let[d,f]=a.exitMm??[je,je];c=rr(a.pathMm,{normalA:a.normals[0],normalB:a.normals[1],exitA:d,exitB:f,minBendRadiusMm:a.minBendRadiusMm}).violations}}else if(a.pathMm){let[d,f]=a.exitMm??[je,je],h=rr(a.pathMm,{normalA:a.normals[0],normalB:a.normals[1],exitA:d,exitB:f,minBendRadiusMm:a.minBendRadiusMm??0}),g=h.samples.flat();g.length>=6&&g.every(ms)&&(o=g,c=h.violations)}if(!o)continue;let l=String(n.id??e.length);e.push({harness:r,id:l,samplesMm:o,radiusMm:i,color:Ob(n.color),selected:!!n.selected,preview:!!n.preview,...typeof n.pattern=="string"?{pattern:n.pattern}:{},...Yk(n.strands),...a}),c.forEach((d,f)=>{d.arcSamplesMm.length>=6&&e.push({harness:r,id:`${l}:mbr:${f}`,samplesMm:d.arcSamplesMm,radiusMm:i*1.18,color:[...qk],selected:!1,preview:!!n.preview,violation:!0})})}}return e}function Lb(t){let e=[],s=[];for(let r of Mt(t)){let n=r?.harness;if(typeof n=="string"){for(let a of Mt(r.handles))bn(a?.positionMm)&&e.push({harness:n,id:String(a.id??`${n}:handle:${e.length}`),kind:Wk.has(a.kind)?a.kind:"waypoint",positionMm:a.positionMm.slice(0,3).map(Number),selected:!!a.selected});for(let a of Mt(r.flags))!bn(a?.atMm)||!Xk.has(a.kind)||s.push({harness:n,id:String(a.id??`${n}:flag:${s.length}`),kind:a.kind,atMm:a.atMm.slice(0,3).map(Number),label:String(a.label??"")})}}return{handles:e,flags:s}}function jb(t,e){return JSON.stringify([!!t,Mt(e)])}function Db(t,e){return t?JSON.stringify(Mt(e).map(s=>({harness:s?.harness,segments:Mt(s?.segments).map(r=>({id:r?.id,samplesMm:r?.samplesMm,pathMm:r?.pathMm,normals:r?.normals,exitMm:r?.exitMm,minBendRadiusMm:r?.minBendRadiusMm,radiusMm:r?.radiusMm,strands:Mt(r?.strands).map(n=>({xMm:n?.xMm,yMm:n?.yMm,radiusMm:n?.radiusMm,ringMm:n?.ringMm,layMm:n?.layMm,phase:n?.phase,endsMm:n?.endsMm}))}))}))):"off"}var Jk=(t,e)=>t.length===e.length&&t.every((s,r)=>Math.abs(s-e[r])<1e-9);function zb(t,e){let s=new Map;if(!t||!e||t===e)return s;let r=new Map((t.occurrences??[]).map(n=>[n.path,n.worldMatrix]));for(let n of e.occurrences??[]){let a=r.get(n.path);a&&n.worldMatrix&&!Jk(a,n.worldMatrix)&&s.set(n.path,ct(n.worldMatrix,Uo(a)))}return s}function ol(t,e,s){let[r,n,a]=[e[3*s],e[3*s+1],e[3*s+2]];return[t[0]*r+t[4]*n+t[8]*a+t[12]-r,t[1]*r+t[5]*n+t[9]*a+t[13]-n,t[2]*r+t[6]*n+t[10]*a+t[14]-a]}function Qk(t,e){let s=t.length/3;return e.map(r=>{let n=0,a=1/0;for(let i=0;i<s;i+=1){let o=Math.hypot(t[3*i]-r[0],t[3*i+1]-r[1],t[3*i+2]-r[2]);o<a&&([n,a]=[i,o])}return n}).sort((r,n)=>r-n)}var Ub=t=>t*t*(3-2*t);function Zk(t,e,s,r){let n=t.length/3,a=[0];for(let d=1;d<n;d+=1)a.push(a[d-1]+Math.hypot(t[3*d]-t[3*d-3],t[3*d+1]-t[3*d-2],t[3*d+2]-t[3*d-1]));let i=a[r.length?r[0]:n-1],o=a[r.length?r[r.length-1]:0],c=a[n-1],l=[...t];for(let d=0;d<n;d+=1){let f=a[d],h=e&&i>0?Ub(Math.max(0,1-f/i)):0,g=s&&c-o>0?Ub(Math.max(0,(f-o)/(c-o))):0,b=h?ol(e,t,d):[0,0,0],u=g?ol(s,t,d):[0,0,0];for(let m=0;m<3;m+=1)l[3*d+m]+=h*b[m]+g*u[m]}return l}function Gb(t,e){return!e?.size||!Array.isArray(t)?t:t.map(s=>{let r=!1,n=(s.segments??[]).map(a=>{let[i,o]=Array.isArray(a.ends)?a.ends:[],c=i!=null&&e.get(i)||null,l=o!=null&&e.get(o)||null,d=Mi(a);if(!c&&!l||!d)return a;r=!0;let f=`${a.id}:`,h=(s.handles??[]).filter(m=>m.kind==="waypoint"&&String(m.id).startsWith(f)),g=Qk(d,h.map(m=>m.positionMm)),b=(m,p)=>m&&p?p.map((y,v)=>p[v]+ol(m,p,0)[v]):p,u=Array.isArray(a.strands)?a.strands.map(m=>m.endsMm?{...m,endsMm:[b(c,m.endsMm[0]),b(l,m.endsMm[1])]}:m):a.strands;return{...a,samplesMm:Zk(d,c,l,g),...u?{strands:u}:{}}});return r?{...s,segments:n}:s})}var eS=12e4,Vb=16,tS=15,Hb=10,Kb=t=>t<=0?0:t>=1?1:t*t*(3-2*t);function sS(t){let e=[];for(let s=0;s+2<t.length;s+=3)e.push([t[s],t[s+1],t[s+2]]);return e}function rS(t,e){if(!(e>0))return t;let s=[t[0]];for(let r=1;r<t.length;r+=1){let[n,a]=[t[r-1],t[r]],i=Math.max(1,Math.ceil(Math.hypot(a[0]-n[0],a[1]-n[1],a[2]-n[2])/e));for(let o=1;o<=i;o+=1)s.push([0,1,2].map(c=>n[c]+(a[c]-n[c])*o/i))}return s}function qb(t){let e=0;for(let s of t)s.ringMm>0&&s.layMm>0&&(!e||s.layMm<e)&&(e=s.layMm);return e}function nS(t,e){let s=qb(e),r=sS(t),n=r.slice(1).reduce((u,m,p)=>u+Math.hypot(m[0]-r[p][0],m[1]-r[p][1],m[2]-r[p][2]),0),a=e.some(u=>u.endsMm)?Math.min(tS,n/3):0,i=[s/Vb,a/Hb].filter(u=>u>0),o=rS(r,i.length?Math.min(...i):0);if(o.length<2)return e.map(()=>[]);let c=gc(o),l=bh(o),d=o.map((u,m)=>Ve(c[m],l[m])),f=[0];for(let u=1;u<o.length;u+=1){let[m,p]=[o[u-1],o[u]];f.push(f[u-1]+Math.hypot(p[0]-m[0],p[1]-m[1],p[2]-m[2]))}let h=o.length-1,g=f[h],b=(u,m)=>{let p=[0,1,2].map(y=>u[y]-o[m][y]);return[0,1,2].reduce((y,v)=>[y[0]+p[v]*l[m][v],y[1]+p[v]*d[m][v]],[0,0])};return e.map(u=>{let m=new Array(o.length*3),p=u.ringMm>0&&u.layMm>0,[y,v]=u.endsMm??[null,null],[x,M]=[y?b(y,0):null,v?b(v,h):null];for(let S=0;S<o.length;S+=1){let T=p?(u.phase||0)+2*Math.PI*f[S]/u.layMm:0,A=(u.xMm||0)+(p?u.ringMm*Math.cos(T):0),_=(u.yMm||0)+(p?u.ringMm*Math.sin(T):0),I=x&&a?1-Kb(f[S]/a):0,R=M&&a?1-Kb((g-f[S])/a):0;I&&([A,_]=[A+(x[0]-A)*I,_+(x[1]-_)*I]),R&&([A,_]=[A+(M[0]-A)*R,_+(M[1]-_)*R]);for(let N=0;N<3;N+=1)m[S*3+N]=o[S][N]+A*l[S][N]+_*d[S][N]}return m})}function aS(t){let e=qb(t.strands),s=Math.floor(t.samplesMm.length/3),r=t.strands.some(a=>a.endsMm)?2*Hb:0;if(!e)return(s+r)*t.strands.length;let n=0;for(let a=3;a+2<t.samplesMm.length;a+=3)n+=Math.hypot(t.samplesMm[a]-t.samplesMm[a-3],t.samplesMm[a+1]-t.samplesMm[a-2],t.samplesMm[a+2]-t.samplesMm[a-1]);return(s+r+Math.ceil(n*Vb/e))*t.strands.length}function Wb(t,e=eS){let s=[],r=e;return t.forEach((n,a)=>{let i=n.strands?.length?aS(n):0;if(!i||i>r){s.push({...n,sourceIndex:a,strandIndex:-1});return}r-=i,nS(n.samplesMm,n.strands).forEach((o,c)=>{let l=n.strands[c];s.push({harness:n.harness,id:n.id,samplesMm:o,radiusMm:l.radiusMm,color:l.color,selected:n.selected,preview:n.preview,sourceIndex:a,strandIndex:c})})}),s}function Xb(t,e,s,r,{right:n,up:a}){if(!(r>0))return[...t];let i=e/r,o=-s/r;return t.map((c,l)=>c+n[l]*i+a[l]*o)}function $b(t,e,s=3){return Math.hypot(e[0]-t[0],e[1]-t[1])>=s}function Jb({harness:t,target:e,fromMm:s,startPx:r,basis:n,pxPerMm:a,axis:i=null,axisPxPerMm:o=null}){return{harness:t,target:{kind:e.kind,id:e.id},fromMm:[...s],pointMm:[...s],startPx:[...r],basis:{right:[...n.right],up:[...n.up]},pxPerMm:a,axis:i?[...i]:null,axisPxPerMm:o?[...o]:null,moved:!1}}function Qb(t,e,s=3,r={}){if(!t||!t.moved&&!$b(t.startPx,e,s))return null;let n;if(r.surfacePointMm)n=[...r.surfacePointMm];else if(t.axis&&t.axisPxPerMm){let a=ia([e[0]-t.startPx[0],e[1]-t.startPx[1]],t.axisPxPerMm),i=r.snapMm>0?Cr(a,r.snapMm):a;n=[t.fromMm[0]+t.axis[0]*i,t.fromMm[1]+t.axis[1]*i,t.fromMm[2]+t.axis[2]*i]}else n=Xb(t.fromMm,e[0]-t.startPx[0],e[1]-t.startPx[1],t.pxPerMm,t.basis);return{drag:{...t,moved:!0,pointMm:n},phase:t.moved?"move":"start"}}function Zb(t){return{harness:t.harness,target:t.target,fromMm:[...t.fromMm],pointMm:[...t.pointMm]}}function eg(t,e){if(!e?.moved||!Array.isArray(t))return t;let s=[0,1,2].map(i=>e.pointMm[i]-e.fromMm[i]),{kind:r,id:n}=e.target,a=r==="waypoint"?String(n).slice(0,String(n).lastIndexOf(":")):n;return t.map(i=>{if(i?.harness!==e.harness)return i;let o=(i.segments??[]).map(l=>{let d=sg(l,r,n,l.id===a,e);if(d){let g=l.normals??[null,null],b=l.exitMm,u=Array.isArray(b)?Number(b[0]):b!=null?Number(b):je,m=Array.isArray(b)?Number(b[1]):b!=null?Number(b):je,p=rr(d,{normalA:g[0],normalB:g[1],exitA:u,exitB:m}).samples.flat();return{...l,pathMm:d,samplesMm:p}}let f=Mi(l),h=oS(f,r,l.id===a,e.fromMm);return h==null?l:{...l,samplesMm:cS(f,h,s)}}),c=(i.handles??[]).map(l=>l.id===n&&r!=="segment"?{...l,positionMm:[...e.pointMm]}:l);return{...i,segments:o,handles:c}})}function tg(t,e){if(!e?.moved||!Array.isArray(t))return null;let s=t.find(b=>b?.harness===e.harness);if(!s)return null;let{kind:r,id:n}=e.target,a=r==="waypoint"?String(n).slice(0,String(n).lastIndexOf(":")):n,i=(s.segments??[]).find(b=>b.id===a);if(!i)return null;let o=sg(i,r,n,!0,e);if(!o)return null;let c=i.normals??[null,null],l=i.exitMm,d=Array.isArray(l)?Number(l[0]):l!=null?Number(l):je,f=Array.isArray(l)?Number(l[1]):l!=null?Number(l):je,h=Number(i.minBendRadiusMm)>0?Number(i.minBendRadiusMm):0,g=rr(o,{normalA:c[0],normalB:c[1],exitA:d,exitB:f,minBendRadiusMm:h});return{bundle:a,lengthMm:Math.round(g.lengthMm*10)/10,minBendMm:g.minRadiusMm!=null?Math.round(g.minRadiusMm*10)/10:null,violations:g.violations.length}}var cl=.5,ki=(t,e)=>Math.hypot(t[0]-e[0],t[1]-e[1],t[2]-e[2])<=cl;function Yb(t,e,s){let r=[0,1,2].map(o=>s[o]-e[o]),n=[0,1,2].map(o=>t[o]-e[o]),a=r[0]**2+r[1]**2+r[2]**2,i=a>0?Math.max(0,Math.min(1,(n[0]*r[0]+n[1]*r[1]+n[2]*r[2])/a)):0;return Math.hypot(n[0]-i*r[0],n[1]-i*r[1],n[2]-i*r[2])}function iS(t,e,s){let r=[s[0]-e[0],s[1]-e[1],s[2]-e[2]],n=[t[0]-e[0],t[1]-e[1],t[2]-e[2]],a=r[0]**2+r[1]**2+r[2]**2,i=a>1e-12?Math.max(0,Math.min(1,(n[0]*r[0]+n[1]*r[1]+n[2]*r[2])/a)):0,o=[e[0]+r[0]*i,e[1]+r[1]*i,e[2]+r[2]*i];return{pt:o,d:Math.hypot(t[0]-o[0],t[1]-o[1],t[2]-o[2])}}function ll(t,e,s=8){if(!Array.isArray(t)||!Array.isArray(e)||!(s>0))return null;let r=null;for(let n of e){let a=n?.points;if(!(!Array.isArray(a)||a.length<2))for(let i=0;i+1<a.length;i+=1){let{pt:o,d:c}=iS(t,a[i],a[i+1]);c<=s&&(!r||c<r.distanceMm)&&(r={pointMm:o,trunkId:String(n.id??""),distanceMm:c})}}return r}function sg(t,e,s,r,n){let a=Array.isArray(t.pathMm)&&t.pathMm.length>=2?t.pathMm.map(c=>[...c]):null;if(!a)return null;let i=[...n.pointMm];if(e==="branch-point"){let c=a.length-1;return!ki(a[0],n.fromMm)&&!ki(a[c],n.fromMm)?null:(ki(a[0],n.fromMm)&&(a[0]=i),ki(a[c],n.fromMm)&&(a[c]=i),a)}if(!r)return null;if(e==="waypoint"){let c=Number(String(s).slice(String(s).lastIndexOf(":")+1));return!Number.isInteger(c)||c+1>=a.length-1?null:(a[c+1]=i,a)}let o=0;for(let c=1;c+1<a.length;c+=1)Yb(n.fromMm,a[c],a[c+1])<Yb(n.fromMm,a[o],a[o+1])&&(o=c);return a.splice(o+1,0,i),a}function oS(t,e,s,r){if(!Array.isArray(t)||t.length<6)return null;let n=t.length/3,a=o=>Math.hypot(t[3*o]-r[0],t[3*o+1]-r[1],t[3*o+2]-r[2]);if(e==="branch-point")return a(0)<=cl?0:a(n-1)<=cl?n-1:null;if(!s)return null;let i=0;for(let o=1;o<n;o+=1)a(o)<a(i)&&(i=o);return i}function cS(t,e,s){let r=t.length/3,n=[0];for(let c=1;c<r;c+=1)n.push(n[c-1]+Math.hypot(t[3*c]-t[3*c-3],t[3*c+1]-t[3*c-2],t[3*c+2]-t[3*c-1]));let a=n[r-1],i=n[e],o=[...t];for(let c=0;c<r;c+=1){let l=n[c],d=l<=i?i>0?l/i:1:a>i?(a-l)/(a-i):1,f=d*d*(3-2*d);for(let h=0;h<3;h+=1)o[3*c+h]+=s[h]*f}return o}function lS(t,e,s){let r=e[0]-t[0],n=e[1]-t[1],a=r*r+n*n,i=a>0?Math.max(0,Math.min(1,((s[0]-t[0])*r+(s[1]-t[1])*n)/a)):0;return{t:i,distance:Math.hypot(t[0]+i*r-s[0],t[1]+i*n-s[1])}}function dS(t,e){let s=Math.floor(t.length/3),r=Math.max(0,Math.min(s-2,e)),n=t[r*3+3]-t[r*3],a=t[r*3+4]-t[r*3+1],i=t[r*3+5]-t[r*3+2],o=Math.hypot(n,a,i);return o>1e-9?[n/o,a/o,i/o]:[1,0,0]}function uS(t){let e=Math.floor(t.length/3),s=0;for(let r=0;r+1<e;r+=1){let n=t[r*3+3]-t[r*3],a=t[r*3+4]-t[r*3+1],i=t[r*3+5]-t[r*3+2];s+=Math.hypot(n,a,i)}return s}function rg(t,e,s,r,n=5){let a=null;if(t.forEach((d,f)=>{let h=d.samplesMm,g=Math.floor(h.length/3),b=g?s([h[0],h[1],h[2]]):null;for(let u=0;u+1<g;u+=1){let m=[h[u*3+3],h[u*3+4],h[u*3+5]],p=s(m);if(b&&p){let{t:y,distance:v}=lS(b,p,e),x=[0,1,2].map(S=>h[u*3+S]+y*(m[S]-h[u*3+S])),M=n+d.radiusMm*r(x);v<=M&&(!a||v<a.distancePx)&&(a={index:f,sample:u,t:y,pointMm:x,distancePx:v})}b=p}}),!a)return null;let i=t[a.index].samplesMm,o=fS(i,a.sample,a.t),c=uS(i),l=c>1e-6?Math.max(0,Math.min(1,o/c)):.5;return{...a,tangent:dS(i,a.sample),arcLengthMm:o,totalLengthMm:c,stationT:l}}function fS(t,e,s){let r=0,n=o=>[t[o*3],t[o*3+1],t[o*3+2]];for(let o=0;o<e;o+=1){let c=n(o),l=n(o+1);r+=Math.hypot(l[0]-c[0],l[1]-c[1],l[2]-c[2])}let a=n(e),i=n(e+1);return r+s*Math.hypot(i[0]-a[0],i[1]-a[1],i[2]-a[2])}var a3=512*1024*1024;var kg=230,El=document,Gt,G,tt,Ri,Bi,Ni,Hi,qi,Ct,Ei,xn,kt,Ke,Xe,hS,mn,wn,xe,hl,we,Wi,Xi,it,ar,Ps,Nt,En,zt,fe=t=>El.querySelector(t),Cs=t=>El.querySelectorAll(t);function Sg(t=document){El=t,Gt=fe("#app"),G=fe("#viewport"),tt=fe("#schematic-viewport"),Ri=fe("#schematic-dom-layer"),Bi=fe("#schematic-flow-overlay"),Ni=fe("#bom-view"),Hi=fe("#status")||{set textContent(e){}},qi=fe("#viewer-kind")||{set textContent(e){}},Ct=fe("#selection")||{set textContent(e){}},Ei=fe("#diagnostics")||{set innerHTML(e){}},xn=fe("#scene-stats"),kt=fe("#layers"),Ke=fe("#search-controls"),Xe=fe("#view-controls"),it=fe("#stackup-workspace-view"),hS=fe("#fallback"),mn=fe("#panel-labels"),wn=fe("#schematic-labels"),xe=fe("#axis-gizmo"),hl=fe("#nav-gizmo"),we=fe("#selection-card"),Wi=fe("#primary-heading"),Xi=fe("#primary-description"),ar=fe("#mode-switch"),Ps=fe("#system-labels"),Nt=fe("#move-gizmo"),En=fe("#harness-overlay"),zt=fe("#system-help"),Gt.classList.add("workspace-pcb")}var pS=Object.freeze([{role:"soldermask",side:"front",name:"F.Mask"},{role:"soldermask",side:"back",name:"B.Mask"},{role:"silkscreen",side:"front",name:"F.SilkS"},{role:"silkscreen",side:"back",name:"B.SilkS"},{role:"paste",side:"front",name:"F.Paste"},{role:"paste",side:"back",name:"B.Paste"}]),bS={soldermask:"#1f6b45",silkscreen:"#f2f2f2",paste:"#a0a3a8"},Eg="prism.3d.navigationSensitivity";function gS(){try{let t=globalThis.localStorage?.getItem(Eg);return t==null?Sr:Fn(t)}catch{return Sr}}function mS(t){try{globalThis.localStorage?.setItem(Eg,String(t))}catch{}}function Tg(){return{workspace:"pcb",clickSelect:!0,mode:"3d",activeNetId:0,selectedFeatureId:0,selectedOccurrence:0,selectionAnchor:null,showBoard:!0,showComponents:!0,showPlaceholders:!0,realisticColors:!0,hiddenBoardLayers:[],isolateNet:!1,savedShowBoard:!0,savedShowComponents:!0,preIsolationShowBoard:null,separation:0,navigationSensitivity:gS(),dragging:!1,dragMode:"orbit",panDepth:null,lastX:0,lastY:0,pointerStartX:0,pointerStartY:0,frameCpuMs:0,frameCpuP95Ms:0,frameIntervalMs:0,frameIntervalP95Ms:0,frameSamples:[],fps:0,frames:0,fpsAt:performance.now(),activeTab:"layers",selectedPageId:"",selectedSchematicFeature:null,schematicDragging:!1,schematicLastX:0,schematicLastY:0,schematicStartX:0,schematicStartY:0}}function hr(t={}){return{key:t.key??"board",topology:t.topology||window.__TOPOLOGY__||{},semanticGeometry:t.semanticGeometry||window.__SEMANTIC_GEOMETRY__||{},viewerReadiness:t.readiness||{stage:"semantic-ready",progress:100},assetCache:t.assetCache||null,deferComponents:!!t.deferComponents,scene:yS(),renderer:null,compareLayers:new Set,desiredCompareLayers:new Set,visible3dLayers:new Set,preIsolation3dLayers:null,preIsolationCompareLayers:null,highlightedNetIds:new Set,hiddenComponents:new Set,hiddenComponentRequest:null,loadedBytes:0,triangles:0,residentTileBytes:0,residentTileGpuBytes:0,residentTileTriangles:0,tileLoads:0,tileEvictions:0,tileSchedulerMs:0,lastTileScheduleAt:0,visibleTileIds:new Set,gpuBytes:0,analytic:null,analyticSource:null,analyticGeneration:0,asset:null,bundleUrl:"",loadState:"",abort:null}}function yS(){return{manifest:null,manifestUrl:"",layers:[],copperLayers:[],nets:[],features:new Map,tiles:new Map,loaded:new Set,loading:new Map,failed:new Map,residentTiles:new Map,componentFeatures:new Map,componentModelCounts:new Map,componentTier:"idle",componentFailures:0,componentRetryAt:0,componentEntries:[],componentsWantedAt:0,componentEvictions:0,runtimeBounds:null,layerZOffsets:new Float32Array(256),layerZOffsetSignature:""}}function Ag(){return{key:"",started:0,from:new Map,current:new Map}}function Ig(){return{phase:"idle",previous:new Set,target:new Set,previousOffsets:new Map,started:0}}function _g(){return{manifest:null,manifestUrl:"",pages:[],byId:new Map,activeNetUid:"",visiblePages:[],fitted:!1,rendererMode:new URLSearchParams(location.search).get("schematicRenderer")||"svg-dom",domFallbackReason:""}}var k=Tg(),E=hr(),w=null,We=Ag(),de=Ig(),X=_g(),Ci=[],vS=5e3;var U,me,St,D,_e,ws=new Map,Bt=performance.now(),$e=0,ir=0,Tn=null,Oi=null,Pi=null,dl=!1,Ye=!1,pl=null,pr=()=>!0,Mn=!0;function Rg(t){let e=new Map((t.components||[]).map(r=>[r.uid,r])),s={};for(let r of t.terminals||[]){let n=r.net_uid;if(!n)continue;let a=e.get(r.component_uid)||{},i={designator:r.designator||a.designator||"",pin:r.pin||"",value:a.value||"",pcb_pad_id:r.pcb_pad_id||"",pcb_pad_source_uid:r.pcb_pad_source_uid||""};s[n]||(s[n]={terminals:[]});let o=s[n].terminals;o.some(c=>c.designator===i.designator&&c.pin===i.pin)||o.push(i)}return s}function xS(t,e=E){if(!t||!e.scene?.features)return 0;let s=t.pcb_pad_source_uid||"";if(!s&&t.pcb_pad_id&&(s=(e.topology?.physical_objects||[]).find(n=>n.uid===t.pcb_pad_id)?.source_ids?.[0]||""),!s)return 0;for(let[r,n]of e.scene.features.entries())if(n.sourceUid===s&&n.kind==="pad")return r;return 0}function Tl(t,e=E){return!t||!e.topology||!e.topology.components?null:e.topology.components.find(s=>s.designator===t)}function Si(t,e){for(let s of Object.keys(t))delete t[s];Object.assign(t,e)}function Bg(){if(ir&&(cancelAnimationFrame(ir),ir=0),window.removeEventListener("keydown",o0),w){for(let t of w.boards.values())t.abort?.abort(),kn(t);w.scene.dispose(),w=null,E.renderer=null}kn(),jo(),E.renderer?.dispose?.(),E.renderer=null,U=null,me?.dispose?.(),me=null,St=null,Tn=null,pr=()=>!0,Mn=!0}function Ng(){return $e+=1,Bg(),Si(k,Tg()),E=hr(),Si(We,Ag()),Si(de,Ig()),Si(X,_g()),Ci=[],ft=null,vs=!1,cr=!1,xl=NaN,wl=NaN,Ml="",xs=null,Ce.at=0,Ce.movedAt=0,Ce.interactive=!1,Ce.key="",D=null,_e=null,ws=new Map,Bt=performance.now(),$e}function Cg(t){t===$e&&($e+=1,Bg())}function Os(t){t!==$e||ir||(ir=requestAnimationFrame(e=>{ir=0,FE(e,t)}))}function De(t){return t===$e}async function Og(t={}){let e=Ng(),s={};if(E.topology=t.topology||window.__TOPOLOGY__||{},E.topology&&!E.topology.net_details&&(E.topology.net_details=Rg(E.topology)),E.semanticGeometry=t.semanticGeometry||window.__SEMANTIC_GEOMETRY__||{},E.viewerReadiness=t.readiness||E.semanticGeometry.readiness||{stage:"semantic-ready",progress:100},Tn=typeof t.onSelectionChange=="function"?t.onSelectionChange:null,Pi=typeof t.onContextMenu=="function"?t.onContextMenu:null,Oi=typeof t.onViewStateChange=="function"?t.onViewStateChange:null,pr=typeof t.isActive=="function"?t.isActive:()=>!0,Mn=t.workspaceScope!=="3d",E.assetCache=t.assetCache||null,k.gpuBudgetBytes=Wa,Sg(t.root||document),!Gt||!G)throw new Error("Semantic viewer shell is missing required DOM nodes");return await wE(e,s,t.onPerformanceEvent),{performance:s,...pm(e),cameraState(){return D?{focus:[...D.targetFocus],azimuth:D.targetAzimuth,polar:D.targetPolar,distance:D.targetDistance,orthoScale:D.targetOrthoScale}:null},setCameraState(r){if(!D||!r||!Array.isArray(r.focus)||r.focus.length!==3)return!1;let n=[...r.focus,r.azimuth,r.polar,r.distance,r.orthoScale].map(Number);return n.every(Number.isFinite)?([D.targetFocus,D.targetAzimuth,D.targetPolar,D.targetDistance,D.targetOrthoScale]=[n.slice(0,3),...n.slice(3)],D.snap(),E.renderer?.invalidate?.(),!0):!1},...yb({renderer:()=>De(e)?E.renderer:null,visibleLayers:()=>k.mode==="3d"?E.visible3dLayers:null,layerOffsets:()=>vn(),worldRay:ul,frame:r=>D?.frame(r),project:r=>ys(r,dt)}),selectOccurrence:xE,setHighlightedNetIds(r){E.highlightedNetIds=r,E.renderer?.setEmphasizedNetIds(r)},resize(){E.renderer?.resize(),U?.resize(),k.workspace==="pcb"&&k.mode==="layer"&&Ul()},setWorkspace(r){let n=r==="stackup"?"stackup":"pcb";k.workspace!==n&&s0(n)},setHiddenComponents:Zm,getComponentReferences(){return[...E.scene.componentFeatures.keys()]},async loadAnalyticPack(r,n={}){if(!E.renderer)return null;let a=performance.now();kn();let i=Math.round(performance.now()-a),o=++E.analyticGeneration,c=await $c({renderer:E.renderer,layers:E.scene.layers,colorFor:d=>{let f=Di(d,E);return f.length>=4?f.slice(0,4):[...f,1]},bytes:r,wasm:n.wasm,toleranceNm:n.toleranceNm,nets:E.scene.manifest?.nets,features:E.scene.manifest?.objectFeatures,boardZOffsetMm:E.scene.manifest?.boardZOffsetMm});if(o!==E.analyticGeneration||!E.renderer)return c.analytic.destroy(),c.pack.free(),null;let l=performance.now();return E.renderer.setAnalytic(c.analytic),c.timings.attach=Math.round(performance.now()-l),E.analytic=c,E.analytic.timings={release:i,...E.analytic.timings},ng()},setAnalyticOverlay(r){if(!E.analytic)return null;let n=Xp(E.analytic,r);return E.reliefOptions&&ag(!1),n},setAnalyticRelief(r){return E.reliefOptions=r||null,ag(!0)},setAnalyticVectors(r){return E.analytic?Jc(E.analytic,r):null},setAnalyticStyle(r){return E.analytic?Jp(E.analytic,r):null},analyticColormaps(){return{colormaps:Ic,defaults:Rs}},setClickSelect(r){k.clickSelect=r!==!1},analyticProbe(r,n){if(!E.analytic?.overlay||E.analytic.overlay.kind==="operation_values")return null;let a=ul(r,n);if(!a)return null;let i=k.mode==="3d"?E.visible3dLayers:null,o=pi(E.analytic,a,vn(),null,i,1);if(!o)return null;let{quantity:c,units:l}=E.analytic.overlay;return{value:o.value,quantity:c,units:l,sliceKey:o.sliceKey,boardMm:o.boardMm,world:o.world,marker:yg(o.world)}},async analyticAt(r,n){if(!E.analytic)return null;let a=await a0(r,n);if(a?.kind!=="analytic")return null;let i=ul(r,n);if(!i||E.analytic.overlay?.kind==="operation_values")return Qc(E.analytic,a.operationIndex);let o=vn(),c=Qp(E.analytic.pack.header,a.operationIndex),l=c&&pi(E.analytic,i,o,c)||pi(E.analytic,i,o),d=await Qc(E.analytic,a.operationIndex,l);return l?{...d,marker:yg(l.world)}:d},analyticStats:ng,unloadAnalyticPack(){E.analyticGeneration+=1,kn()},setLodOverride(r){E.renderer?.setLodOverride(r)},projectComponent(r){return i0(E,r,n=>ys(n,dt))},projectPoint(r){return ys(r,dt)},setViewMode:Km,renderInset:zE,insetReady:jm,releaseInset(r){zi.release(r)},insetBoard:()=>({scene:E.scene,topology:E.topology}),onSceneChange(r){return Gi.add(r),()=>Gi.delete(r)},insetStats(){return{...Ti,views:zi.size,targets:[Se.width,Se.height]}},insetSettings(r){return Object.assign(bg,r||{}),{...bg}},gpuIdle(){return E.renderer?.device.queue.onSubmittedWorkDone()??Promise.resolve()},dispose(){vE(),Cg(e)}}}function ng(){let t=E.analytic;return t?{operations:t.operations,lowerMs:t.lowerMs,timings:t.timings,zOffset:t.zOffset,unmatched:t.unmatched,...t.analytic.stats()}:null}function ag(t){let e=E.renderer;if(!e)return null;let s=E.reliefOptions,r=E.analytic?.overlay;if(!s||!r||r.kind==="operation_values"){let i=e.relief?.ready;return e.relief?.release(),i&&t&&D.frame(Ms()),e.invalidate?.(),null}let n=$p(E.analytic).sort((i,o)=>o.cells-i.cells),a=n.find(i=>i.key===s.sliceKey)||n[0];return a?(e.relief??=new gi(E.analytic.analytic),e.relief.build(a.slice,{range:r.range,netId:Yp(E.scene.manifest?.nets,r.net),heightShare:s.heightShare}),t&&D.frame(e.relief.worldBounds()),e.invalidate?.(),{sliceKey:a.key,slices:n.map(i=>({key:i.key,layerId:i.layerId,cells:i.cells}))}):(e.relief?.release(),e.invalidate?.(),{sliceKey:null,slices:[]})}async function Pg(t,e=E){return w?.boards.get(e.key)===e?(await wS(t,e)).slice():Fg(t,e)}function wS(t,e){let s=w.downloads.get(t);return s||(s=Fg(t,e),w.downloads.set(t,s),s.then(()=>w?.downloads.delete(t),()=>w?.downloads.delete(t))),s}async function Fg(t,e){let s=yl(e);if(s)return new Uint8Array(await s(t));let r=await fetch(t,{cache:"default"});if(!r.ok)throw new Error(`Failed to load ${t}: ${r.status}`);return new Uint8Array(await r.arrayBuffer())}async function MS(t,e,s){let r=t.semanticGeometry.assets||{};if(!r.analytic_pack)throw new Error("The analytic bundle names no pack");Dc(en());let n=performance.now(),[a,i]=await Promise.all([Pg(r.analytic_pack,t),r.stackup?wm(r.stackup,t).catch(()=>null):null]);if(s.analytic_pack_fetch_ms=performance.now()-n,s.analytic_pack_bytes=a.byteLength,t.loadedBytes+=a.byteLength,!De(e))return!1;let o=t.semanticGeometry.cache_key||"",c=t.assetCache&&o?await vp(t.assetCache,{cacheKey:o,wasmKey:Qs(),toleranceNm:Bs}):!1;s.analytic_lowering_cached=c;let l=nn.start(a,en(),c?1:si(ti));n=performance.now();let d=c?(await rn(t.assetCache,{cacheKey:o,wasmKey:Qs(),toleranceNm:Bs},[sn])).get(sn):null,f=d&&kp(d,l)||l&&await Mp(l)||await tn(a);if(s.analytic_pack_from_cache=!!d,s.analytic_pack_open_ms=performance.now()-n,s.analytic_pack_hosted=!!f.hosted,!De(e))return f.free(),l?.close(),!1;let h=f.free.bind(f),g=!1;return f.free=()=>{g||(g=!0,h())},t.analyticSource={bytes:a,pack:f,stackup:i,pool:l,attaching:!1},t.scene.manifest=sd(f.header,i),!0}async function Lg(t,e,s){let r=e.analyticSource,n=++e.analyticGeneration;e.renderer.stackupLooks=rd(r.stackup);let a=e.semanticGeometry.cache_key||"",i={renderer:e.renderer,layers:e.scene.layers,colorFor:d=>{let f=Di(d,e);return f.length>=4?f.slice(0,4):[...f,1]},bytes:r.bytes,pack:r.pack,nets:e.scene.nets,cache:e.assetCache&&a?{store:e.assetCache,cacheKey:a}:null,pool:r.pool},o=performance.now(),c;r.attaching=!0;try{c=await $c(i)}catch(d){throw r.attaching=!1,jg(e,r),d}r.attaching=!1;let l=r.pool;if(l&&c.pack.hosted){let d=()=>l.release();c.cacheWrites.then(d,d)}else l?.close();return r.pool=null,e.analyticSource===r&&(e.analyticSource=null),n!==e.analyticGeneration||!De(t)||!e.renderer?(c.analytic.destroy(),c.pack.free(),null):(e.renderer.setAnalytic(c.analytic),e.analytic=c,s.analytic_board_ms=performance.now()-o,s.analytic_board=c.timings,wr(e.scene.manifest.bbox))}function jg(t=E,e=t.analyticSource){e&&(t.analyticSource===e&&(t.analyticSource=null),!e.attaching&&(e.pool?.close(),e.pool=null,e.pack?.free()))}function kn(t=E){jg(t),t.renderer?.relief?.destroy(),t.renderer&&(t.renderer.relief=null),t.renderer?.setAnalytic(null),t.analytic?.pack.free(),t.analytic=null,t.netPartCache=null,t.xrayKey=null}var kS="prism.system_scene.a0",ig="model-proxy",SS=[.42,.45,.5,1],Dg=1;function Je(){return w?[...w.boards.values()].filter(t=>t.renderer&&t.loadState==="loaded"):[]}async function Ug(t={}){let e=Ng();if(Tn=typeof t.onSelectionChange=="function"?t.onSelectionChange:null,Pi=typeof t.onContextMenu=="function"?t.onContextMenu:null,Oi=typeof t.onViewStateChange=="function"?t.onViewStateChange:null,pr=typeof t.isActive=="function"?t.isActive:()=>!0,Mn=!1,k.gpuBudgetBytes=Wa,Sg(t.root||document),!Gt||!G)throw new Error("Semantic viewer shell is missing required DOM nodes");if(typeof t.loadBundle!="function")throw new Error("A system scene needs a bundle loader");let s=await Oa.create(G);return De(e)?(gs.prewarm(s.host),w={scene:s,loadBundle:t.loadBundle,onEmphasis:typeof t.onEmphasis=="function"?t.onEmphasis:null,onMove:typeof t.onMove=="function"?t.onMove:null,onHarness:typeof t.onHarness=="function"?t.onHarness:null,baseDescriptor:null,descriptor:null,move:YS(),gizmo:null,routeMode:!1,routeOptions:{surfaceOffsetMm:2.5,snapToTrunk:!0,snapThresholdMm:8,pathwaySketch:!1,injectMode:!1,activeBundle:null},surfaceHover:null,injectHover:null,waypointGizmo:null,showHarnesses:!0,harnesses:[],harnessTubes:[],drawnHarnessTubes:[],harnessSignature:"",harnessGeometrySignature:"",harnessDrag:null,harnessPreview:null,harnessCarry:null,harnessClick:null,harnessOverlay:{signature:"",items:[]},standInKey:null,bodyKey:null,showLabels:!0,explode:0,boards:new Map,models:new Map,downloads:new Map,groups:new Map,placed:[],placements:new Map,hiddenLayers:new Map,separation:new Map,bounds:null,framed:!1,snapped:!1,boardSelected:!1,inputs:new Map,emphasisSets:[],emphasisBounds:new Map,emphasisReport:null},E=hr({key:""}),D=new kr([-.1,-.1,-.01,.1,.1,.01]),D.setNavigationSensitivity(k.navigationSensitivity),zl(),t0(),Ym(),c0(),hE(),Hi.textContent="System scene",Os(e),{...pm(e),focusPlacement:OS,selectBoardContext:bl,setEmphasisSets:KS,setSystemScene:ES,frameNetEmphasis:VS,frameAll:HS,setMoveAllowed:JS,clearHarnessPreview:()=>Cl(null),setMoveMode:Fi,setMoveSpace:em,setRouteMode:lE,setRouteOptions:dE,previewPose:ZS,cancelMove:Nl,getMoveState:()=>w?Zg():null,setAssemblyExplode:US,setMoveSnap:zS,pickSurfaceAt:to,checkHarnessClashes:im,setLabelsVisible:cE,setHelpVisible:rm,isHelpVisible:()=>!!(zt&&!zt.hidden),frameBoard:qS,frameParts:WS,resize(){w?.scene.resize()},setLodOverride(r){for(let n of Je())n.renderer.setLodOverride(r)},viewAxis(r,n=!1){!w||!["x","y","z"].includes(r)||(D.setAxis(r,!!n),w.bounds&&D.frame(w.bounds))},projectPoint(r,n){return dg(r,n)},projectComponent(r,n){let a=w?.placements.get(String(n));return a?.board?i0(a.board,r,i=>dg(i,n)):null},dispose(){Cg(e)}}):(s.dispose(),null)}function ES(t){if(!w)return;if(t?.schema!==kS)throw new Error(`Unsupported system scene schema: ${t?.schema||"missing"}`);w.baseDescriptor=t,w.harnesses=Array.isArray(t.harnesses)?t.harnesses:[],w.harnessDrag||(w.harnessPreview=null),w.showHarnesses=t.showHarnesses!==!1;let e=w.move.target?(t.occurrences||[]).find(r=>r.path===w.move.target):null;e?!w.move.drag&&Jg(w.move.preview,e.pose)&&(w.move.preview=null):(w.move.drag=null,w.move.preview=null,w.move.target=null),w.descriptor=Qg(),am();let s=new Set;for(let r of t.assets||[]){s.add(r.assetId);let n=w.boards.get(r.assetId),a=Eb(n,r);if(a!=="create"){n.asset=r,a==="load"&&cg(n,$e);continue}n&&og(r.assetId);let i=hr({key:r.assetId,topology:{},semanticGeometry:{},deferComponents:!0});Object.assign(i,{asset:r,bundleUrl:r.bundleUrl,loadState:"waiting",abort:null}),w.boards.set(r.assetId,i),al(r)&&cg(i,$e)}for(let r of[...w.boards.keys()])s.has(r)||og(r);lr(),Ol(),w.move.enabled&&(br({quiet:!0}),Ot("sync"))}function og(t){let e=w.boards.get(t);e?.abort?.abort(),w.boards.delete(t),w.scene.removeAsset(t),e&&(kn(e),e.renderer=null),E===e&&Il()}async function cg(t,e){t.loadState="loading",t.abort=new AbortController;let s=()=>De(e)&&w?.boards.get(t.key)===t&&!t.abort.signal.aborted;try{let r=await w.loadBundle(t.bundleUrl,t.abort.signal);if(!s())return;t.topology=r.topology||{},t.topology.net_details||(t.topology.net_details=Rg(t.topology)),t.semanticGeometry=r.semanticGeometry||{},t.viewerReadiness=r.readiness||t.semanticGeometry.readiness||{stage:"semantic-ready",progress:100},t.assetCache=r.assetCache||null;let n={};if(!await xm(t,e,n)||!s())return;t.renderer=w.scene.asset(t.key),t.renderer.setBarrels(Jo(t.scene.manifest.barrels,t.scene.manifest.layers)),t.renderer.setHiddenBoardLayers(k.hiddenBoardLayers),t.renderer.setPlaceholdersVisible(k.showPlaceholders),Rn(t);let a=await Lg(e,t,n);if(!s())return;t.scene.runtimeBounds=a||wr(t.scene.manifest.bbox),t.renderer.setBoardBounds(t.scene.runtimeBounds),t.bundleToBoard=kb(t.scene.runtimeBounds),t.loadState="loaded",t.performance=n,lr(),Dl(e,t).catch(i=>console.warn("Failed to load components",i))}catch(r){if(!s())return;console.warn(`[prism-semantic-viewer] system board ${t.key} failed to load`,r),t.loadState="failed",t.error=r?.message||String(r),w.scene.removeAsset(t.key),t.renderer=null,E===t&&Il(),lr()}}function lr({relabel:t=!0}={}){let e=w?.descriptor;if(!e)return;let s=$i(),r=new Map((e.assets||[]).map(d=>[d.assetId,d])),n=new Map,a=[],i=new Map((e.occurrences||[]).map(d=>[d.path,d])),o=new Map,c=(d,f=new Set)=>{let h=o.get(d.path);if(h)return h;let g,b=d.parent!=null?i.get(d.parent):null;return b&&b!==d&&!f.has(b.path)?g=Mb(c(b,new Set(f).add(d.path)),d.localMatrix):g=Ab(d.worldMatrix,d.explode,w.explode),o.set(d.path,g),g};for(let d of Tb(e)){let f=c(d);if(d.kind==="entry"&&!d.restricted){if(!d.boundsMm){d.group&&a.push({occurrence:d,world:f,rendererId:null,board:null,matrix:f,worldBounds:null,standIn:null,child:d.parent!=null,parent:d.parent??null,group:!0});continue}let M=xi(f,d.boundsMm),S=d.group?null:"loading",T=S?`stand-in:${S}`:null;T&&(w.scene.standIn(T,pn[S].color),n.has(T)||n.set(T,[]),n.get(T).push({matrix:M,key:d.path,hiddenLayers:[],explode:null})),a.push({occurrence:d,world:f,rendererId:T,board:null,matrix:M,worldBounds:ut(M,[0,0,0,1,1,1]),standIn:S,child:!1,parent:null,group:!!d.group});continue}let h=d.kind!=="board"&&!d.restricted?TS(d,f):null;if(h){n.has(h.rendererId)||n.set(h.rendererId,[]),n.get(h.rendererId).push({matrix:h.matrix,key:d.path,hiddenLayers:[],explode:null}),a.push({occurrence:d,world:f,rendererId:h.rendererId,board:null,matrix:h.matrix,worldBounds:h.worldBounds,standIn:null,model:!0,child:d.parent!=null,parent:d.parent??null,primitives:h.primitives});continue}if(d.kind==="body"||d.kind==="part")continue;let g=d.assetId?r.get(d.assetId):null,b=d.assetId?w.boards.get(d.assetId):null,u=Sb(d,g,b?.loadState),m,p,y,v=g?.bundleToBoard??b?.bundleToBoard;if(!u&&b?.renderer&&v)m=b.key,p=nl(f,v),y=ut(p,b.scene.runtimeBounds);else{if(!d.boundsMm)continue;let M=u||"loading";m=`stand-in:${M}`,w.scene.standIn(m,pn[M].color),p=xi(f,d.boundsMm),y=ut(p,[0,0,0,1,1,1])}n.has(m)||n.set(m,[]);let x=u?[]:[...w.hiddenLayers.get(d.path)||[]];n.get(m).push({matrix:p,key:d.path,hiddenLayers:x,explode:u?null:Rl(b,w.separation.get(d.path)||0)}),a.push({occurrence:d,world:f,rendererId:m,board:u?null:b,matrix:p,worldBounds:y,standIn:u,child:d.parent!=null,parent:d.parent??null})}CS(a);for(let d of w.scene.assets.keys())n.has(d)||n.set(d,[]);w.scene.setOccurrences(n),w.groups=n;let l=w.placements;if(w.placed=a,w.placements=new Map(a.map(d=>[d.occurrence.path,d])),w.standInKey&&!w.placements.has(w.standInKey)&&(w.standInKey=null),w.bodyKey&&!w.placements.has(w.bodyKey)&&(w.bodyKey=null),t||!l)pE();else for(let d of a)d.label=l.get(d.occurrence.path)?.label;w.bounds=ks(a.map(d=>d.worldBounds)),w.bounds&&(D.sceneRadius=Vt(w.bounds),w.framed||(D.frame(w.bounds),w.snapped||D.snap(),w.snapped=!0,a.some(d=>d.standIn==="loading")||(w.framed=!0)));for(let d of Je())Yi(d);s!=null&&(w.placements.get(s)?.board===E?k.selectedOccurrence=E.renderer.occurrenceKeys.indexOf(s):Il()),Yg(),Et(),om()}function TS(t,e){if(t.visible===!1)return null;let s=t.model;if(!s?.glbKey)return null;let r=yt(e,s.matrixMm||dt),n=w.models.get(s.glbKey);if(n||AS(s.glbKey,s.url),n?.state==="ready"){let a=wb(e,s),i=w.scene.assets.get(`model:${s.glbKey}`);return i&&(i.modelOpacity=typeof t.opacity=="number"?pe(t.opacity,0,1):1),{rendererId:`model:${s.glbKey}`,matrix:a,primitives:n.primitives,worldBounds:ut(a,n.bounds)}}if(s.boundsMm){w.scene.standIn(ig,SS);let a=xi(r,s.boundsMm);return{rendererId:ig,matrix:a,primitives:null,worldBounds:ut(a,[0,0,0,1,1,1])}}return null}async function AS(t,e=null){w.models.set(t,{state:"loading"});let s=$e;try{let r=await Lu(new URL(e||`/api/catalog/models/${encodeURIComponent(t)}.glb`,location.href).toString(),{fetchCache:e?"default":"force-cache",defaultFeatureId:Dg});if(!De(s)||!w)return;if(!r.primitives.length)throw new Error("no primitives");let n=w.scene.asset(`model:${t}`);n.model=!0,n.setLodOverride(ps);let a=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let i of xr(r.primitives)){for(let o=0;o<3;o+=1)a[o]=Math.min(a[o],i.bounds[o]),a[o+3]=Math.max(a[o+3],i.bounds[o+3]);n.addPrimitive(i,{kind:"component",layerId:0,material:i.material,color:i.material.baseColor})}n.setBoardBounds(a),w.models.set(t,{state:"ready",bounds:a,primitives:r.primitives})}catch(r){console.warn("[prism-semantic-viewer] catalog model failed",t,r),w&&w.models.set(t,{state:"failed"})}w?.descriptor&&lr()}function $i(){return!w||!E.renderer||!Al()?null:E.renderer.occurrenceKeys[k.selectedOccurrence]??null}function lg(){return w?w.bodyKey??w.standInKey??$i():null}function Al(){return!!(k.selectedFeatureId||k.activeNetId||w?.boardSelected)}function zg(t){if(E===t){w.standInKey=null,w.bodyKey=null;return}let e=Ye;Ye=!0;try{st()}finally{Ye=e}w.standInKey=null,w.bodyKey=null,E=t,Qe()}function Il(){st(),E=hr({key:""}),Qe()}function IS(t,e){if(e!==$e||!w)return;if(!pr()&&w.inputs){Bt=t,Os(e);return}let s=performance.now(),r=Math.max(0,t-Bt),n=Math.min(.05,(t-Bt)/1e3);if(Bt=t,!D)return;D.update(n),w.scene.resize(),_e={layerId:0,viewport:{x:0,y:0,width:G.width,height:G.height},matrix:D.matrix(G.width,G.height,!1),lod:Em(G.height/Math.min(devicePixelRatio||1,2),!1)};let a=mr(),i=new Map;for(let o of Je()){let c=o.analytic?$g(o):0,l=o.analytic?LS(o,c):Xg(o);o.scene.copperRealism!==dr(o)&&Rn(o);let d=Wg(o),f=d.size>0&&!!o.analytic&&!!o.renderer.stencil;o.renderer.setInnerCopperMode(Mm(!k.showBoard||jS(o)||f,d.size>0)),o.renderer.dimCopper=a;let h=o===E;Fm(f?d:null,o),i.set(o.renderer,{activeNetId:h?k.activeNetId:0,selectedFeatureId:h?k.selectedFeatureId:0,time:t/1e3,layerOffsets:l,visibleLayers:o.visible3dLayers,showBoard:k.showBoard&&!f,showComponents:k.showComponents,showPaste:c===0,componentOpacity:f?Pm:pe(1-c/.1,0,1),xrayParts:f?o.xrayParts:null,boardOpacity:f?Om:a?.34:1-c*.72,xray:f,highlight:f,pingAge:f?Lm(t,d,o.highlightPing||={key:"",at:-1/0}):1/0,isolateNet:k.isolateNet,compareMode:!1,compareOffsets:new Map,layerAlphas:null,visibleTileIds:o.visibleTileIds})}if(w.inputs=i,w.scene.setSelectedOccurrence(E.renderer&&Al()?E.renderer.occurrenceBase+k.selectedOccurrence:RS()),yE(t,i,a))w.scene.render(_e,o=>i.get(o)||Kg(o,t),{interactive:le.interactive}),w.scene.host?.prewarmInteractive?.(),w.scene.tubes?.prewarmInteractive?.(),nr(),bE();else if(!le.interactive&&!k.dragging&&!a&&k.showBoard)for(let o of Je()){let c=i.get(o.renderer);if(!(o.renderer&&(o.renderer.identityOnly||o.renderer.occurrenceMatrices.length===1))||!o.renderer.analytic||!c||c.xray||o.renderer.analytic.separated)continue;let d=df({copperRealism:o.scene.copperRealism,visibleLayers:c.visibleLayers,hiddenBoardLayers:o.renderer.hiddenBoardLayers,showPaste:c.showPaste,lightKey:lf(o.renderer),sliceCount:o.renderer.analytic.slices?.length||0});if(o.renderer.ensureBoardImpostor(c,d))break}or(),tE();for(let o of Je())_m(t,o);kl(r,performance.now()-s),Sl(t),Os(e)}function Gg(t){return{activeNetId:0,selectedFeatureId:0,time:t/1e3,visibleLayers:new Set,showBoard:!0,showComponents:!1,componentOpacity:1,boardOpacity:1,isolateNet:!1}}function _S(t,e,s=1){let r=pe(s,0,1);return{...Gg(t),showBoard:!1,showComponents:r>0,componentOpacity:r,selectedFeatureId:e?Dg:0}}function Kg(t,e){return t.model?_S(e,t.selectedOccurrence>=0,t.modelOpacity??1):Gg(e)}function RS(){let t=w.bodyKey!=null?w.placements.get(w.bodyKey):null,e=t?.rendererId?w.scene.assets.get(t.rendererId):null;if(!e?.model)return-1;let s=e.occurrenceKeys.indexOf(t.occurrence.path);return s>=0?e.occurrenceBase+s:-1}function BS(t,e){let s=performance.now();return w.scene.pick(_e,t,e,r=>w.inputs.get(r)||Kg(r,s))}function NS(t){let e=t.occurrenceKey!=null?w.placements.get(t.occurrenceKey):null;if(!e)return st();let s=Vg(t.occurrenceKey);if(!s)return st();let r=s!==e?e.occurrence.path:null;if(s.standIn)return Hg(s);if(!s.board){qg(s),bl(r);return}let n=s.board;if(k.isolateNet&&!PS(n,s.occurrence.path,t.featureId))return st();zg(n),k.selectedOccurrence=n.renderer.occurrenceKeys.indexOf(s.occurrence.path),t.featureId&&!w.move.enabled?Ls(t.featureId,!0):bl(r)}function CS(t){let e=new Map(t.map(r=>[r.occurrence.path,r])),s=new Map(t.filter(r=>r.group&&!r.worldBounds).map(r=>[r,[]]));if(s.size){for(let r of t){if(!r.worldBounds)continue;let n=new Set,a=r.parent!=null?e.get(r.parent):null;for(;a&&!n.has(a);)n.add(a),s.get(a)?.push(r.worldBounds),a=a.parent!=null?e.get(a.parent):null}for(let[r,n]of s)r.worldBounds=ks(n)}}function Vg(t){let e=t!=null?w?.placements.get(String(t))??null:null,s=new Set;for(;e?.parent&&!e.board&&!s.has(e.parent);)s.add(e.parent),e=w.placements.get(e.parent)??null;return e??null}function OS(t){let e=Vg(t);return e?e.standIn?(Hg(e),"stand-in"):e.board?(zg(e.board),k.selectedOccurrence=E.renderer.occurrenceKeys.indexOf(e.occurrence.path),"board"):(qg(e),"board"):null}function Hg(t){let e=Ye;Ye=!0;try{st()}finally{Ye=e}w.standInKey=t.occurrence.path,w.bodyKey=null,w.move.enabled&&br(),Ye||Tn?.({kind:"board",sourceContext:"3D",occurrence:t.occurrence.path,standIn:t.standIn})}function qg(t){if(!w)return;let e=Ye;Ye=!0;try{st()}finally{Ye=e}E=hr({key:""}),Qe(),w.standInKey=null,w.bodyKey=t.occurrence.path,w.move.enabled&&br()}function bl(t=null){let e=w?.bodyKey!=null?w.placements.get(w.bodyKey)??null:null,s=k.selectedOccurrence,r=Ye;Ye=!0;try{st()}finally{Ye=r}k.selectedOccurrence=s,w&&(w.bodyKey=e&&!e.standIn?e.occurrence.path:null,w.boardSelected=!e),Zi({kind:"board",sourceContext:"3D"},t)}function PS(t,e,s){let r=Number(t.scene.features.get(Number(s))?.netId)||0;if(!r)return!1;let n=t.renderer.occurrenceKeys.indexOf(e);return n<0?!1:t.renderer.occurrenceEmphasis?.[n]?.has(r)?!0:t===E&&n===k.selectedOccurrence&&r===Number(k.activeNetId)}function dg(t,e){let s=w?.placements.get(String(e));return s?ys(t,s.matrix):null}function Wg(t=E){if(!w)return Sn();let e=new Set(t===E?Sn():[]);for(let s of t.renderer?.occurrenceEmphasis||[])if(s)for(let r of s.keys())e.add(Number(r));return e}function Yi(t){let e=w.groups.get(t.key)||[],s=new Set;for(let r of t.scene.copperLayers){let n=Number(r.id);e.some(a=>!w.hiddenLayers.get(a.key)?.has(n))&&s.add(n)}if(k.isolateNet){let r=new Set;for(let n of Wg(t))for(let a of Gl(n,t))r.add(a);t.visible3dLayers=r.size?new Set([...s].filter(n=>r.has(n))):s}else t.visible3dLayers=s}function _l(t,e){let s=t??(w.groups.get(E.key)||[]).map(r=>r.key);for(let r of s){let n=new Set(w.hiddenLayers.get(String(r))||[]);e(n,w.placements.get(String(r))?.board),w.hiddenLayers.set(String(r),n)}for(let r of Je()){let n=w.groups.get(r.key)||[];for(let a of n)a.hiddenLayers=[...w.hiddenLayers.get(a.key)||[]];r.renderer.setOccurrenceHiddenLayers(n.map(a=>a.hiddenLayers)),Yi(r)}Qe(),Et()}function FS(){let t=$i();if(t==null||!k.activeNetId)return;let e=Gl(k.activeNetId,E);e.size&&_l([t],s=>{s.clear();for(let r of E.scene.copperLayers)e.has(Number(r.id))||s.add(Number(r.id))})}function Xg(t){if(t.scene.layerSteps)return t.scene.layerSteps;let e=new Float32Array(256),s=(t.scene.copperLayers.length-1)/2;return t.scene.copperLayers.forEach((r,n)=>{e[Number(r.id)]=s-n}),t.scene.layerSteps=e,e}function $g(t){let e=(w.groups.get(t.key)||[])[0]?.key;return e==null?0:w.separation.get(e)||0}function LS(t,e){let s=Rl(t,e)[0],r=`${s}:${t.scene.copperLayers.length}`;if(t.scene.analyticOffsets??=new Float32Array(256),t.scene.analyticOffsetSignature===r)return t.scene.analyticOffsets;let n=Xg(t);for(let a=0;a<n.length;a+=1)t.scene.analyticOffsets[a]=n[a]*s;return t.scene.analyticOffsetSignature=r,t.scene.analyticOffsets}function Rl(t,e){let s=t?.scene.runtimeBounds,r=s?Math.hypot((s[3]-s[0])*1e3,(s[4]-s[1])*1e3):0;return[e*e*pe(r*.12,8,25)/1e3,e<.0999?1:0,1-e*.72,1]}function jS(t){return(w.groups.get(t.key)||[]).some(e=>(w.separation.get(e.key)||0)>.001)}function DS(t,e){let s=e!=null?[String(e)]:(w.groups.get(E.key)||[]).map(r=>r.key);for(let r of s)w.separation.set(r,t);for(let r of Je()){let n=w.groups.get(r.key)||[];r.renderer.setOccurrenceExplode(n.map(a=>Rl(r,w.separation.get(a.key)||0)))}Et()}function US(t){if(!w)return;let e=pe(Number(t)||0,0,1);e!==w.explode&&(w.explode=e,lr({relabel:!1}))}function zS(t){w&&(w.move.snap=aa(t,w.move.snap))}function GS(){return w.placed.map(t=>{let e=w.hiddenLayers.get(t.occurrence.path)||new Set,s=t.board;return{key:t.occurrence.path,name:t.occurrence.label||t.occurrence.displayPath||t.occurrence.path,standIn:t.standIn||null,separation:w.separation.get(t.occurrence.path)||0,layers:s?s.scene.copperLayers.map(r=>({id:Number(r.id),name:String(r.name),color:so(eo(r,s)),visible:!e.has(Number(r.id))})):[]}})}function KS(t){return w?(w.emphasisSets=t,Yg()):null}function Yg(){if(!w)return[];let t=new Map;for(let[a,i]of w.groups)t.set(a,i.map(()=>null));let e=new Map;for(let a of w.groups.values())a.forEach((i,o)=>e.set(i.key,o));w.emphasisBounds=new Map;let s=w.emphasisSets.map(a=>{let i={key:a.key,color:a.color,lit:0,unresolved:[]},o=[];w.emphasisBounds.set(a.key,o);for(let c of a.members){let l=w.placements.get(c.occurrence),d=l?.board;if(!d){let m=l?l.standIn==="loading"||l.standIn==="building"?"loading":l.standIn==="restricted"?"restricted":"not-drawn":"not-drawn";i.unresolved.push({occurrence:c.occurrence,net:c.net,reason:m});continue}let f=Es(d.scene.nets,c.net),h=Number(f?.id)||0;if(!h){i.unresolved.push({occurrence:c.occurrence,net:c.net,reason:"unknown-net"});continue}let g=t.get(d.key),b=e.get(c.occurrence);if(!g||b==null)continue;g[b]=g[b]||new Map,g[b].has(h)||g[b].set(h,a.mark),i.lit+=1;let u=Ds(f.boundsMm)??d.renderer.analytic?.litExtent(new Set([h]),null)??null;u&&o.push({occurrence:c.occurrence,box:ut(l.matrix,u)})}return i}),r=w.emphasisSets.length>0;for(let a of Je())a.renderer.setOccurrenceEmphasis(r&&t.get(a.key)||null,{dimCopper:r});if(k.isolateNet)for(let a of Je())Yi(a);let n=JSON.stringify(s)!==JSON.stringify(w.emphasisReport);return w.emphasisReport=s,n&&w.onEmphasis?.(s),s}function VS(t=null,e=null){let s=[];for(let[n,a]of w?.emphasisBounds||[])if(!(t!=null&&n!==String(t)))for(let i of a)(e==null||i.occurrence===e)&&s.push(i.box);let r=ks(s);return r?(D.frame(r),!0):!1}function HS(){w?.bounds&&D.frame(w.bounds)}function qS(t){let e=w?.placements.get(String(t));return e?.worldBounds&&D.frame(e.worldBounds),!!e}function WS(t){let e=[];for(let r of Array.isArray(t)?t:[]){let n=w?.placements.get(String(r?.occurrence));if(n&&!r?.reference){n.worldBounds&&e.push(n.worldBounds);continue}let a=n?.board?.scene.componentFeatures.get(String(r?.reference)),i=a?n.board.scene.features.get(Number(a.featureId))?.bounds:null;i&&e.push(ut(n.matrix,i))}let s=ks(e);return s?(D.frame(s),!0):!1}var Ji=.001,XS=90,gl=["#e5484d","#30a46c","#3e63dd"],yn=["X","Y","Z"],$S="http://www.w3.org/2000/svg";function Jg(t,e){if(!t||!e)return!1;let s=hs(t),r=hs(e),n=[...s.translationMm,...s.rotation],a=[...r.translationMm,...r.rotation];return n.every((i,o)=>Math.abs(i-a[o])<1e-6)}function YS(){return{allowed:!1,enabled:!1,space:"world",target:null,preview:null,drag:null,snap:{...fs}}}function Qg(){let t=w.baseDescriptor;return!t||!w.move.target||!w.move.preview?t:Zu(t,w.move.target,w.move.preview)}function An(){w.baseDescriptor&&(w.descriptor=Qg(),am(),Ol(),lr({relabel:!1}))}function Bl(){let t=w.move.target;return t?w.baseDescriptor?.occurrences.find(e=>e.path===t)??null:null}function Zg(){let t=w.move,e=Bl();return{allowed:t.allowed,enabled:t.enabled,space:t.space,snap:{...t.snap},dragging:!!t.drag,target:e?{occurrence:e.path,instanceId:e.instanceId,displayPath:e.displayPath,label:e.label,kind:e.kind,restricted:!!e.restricted,pose:hs(t.preview??e.pose),source:t.preview?"manual":e.pose?.source??"default",unsaved:!!t.preview}:null}}function Ot(t){w.onMove?.({phase:t,...Zg()})}function JS(t){w.move.allowed=!!t,w.move.allowed||gr(),!w.move.allowed&&w.move.enabled&&Fi(!1)}function Fi(t,{space:e}={}){let s=!!t&&w.move.allowed;s!==w.move.enabled&&(s||tm(),w.move.enabled=s,e&&(w.move.space=e==="local"?"local":"world"),s&&(w.boardSelected=!0,br({quiet:!0})),Ot("mode"))}function em(t){w.move.space=t==="local"?"local":"world",Ot("mode")}function Qi(){return w.bodyKey??w.standInKey??$i()}function QS(t,e){let s=Qu(t,e),r=new Set;for(;s&&!s.movable;){let n=s.moveWith??(s.kind==="board"?s.parent:null);if(n==null||r.has(n))break;r.add(n),s=t.occurrences.find(a=>a.path===n)??null}return s}function br({quiet:t=!1}={}){if(!w)return;let e=Qi(),s=w.move.enabled&&e!=null?QS(w.baseDescriptor,e):null,r=s?.movable===!0&&s.parent==null?s.path:null;r!==w.move.target&&(tm(),w.move.target=r,t||Ot("target"))}function tm(){let t=!!w.move.preview;w.move.drag=null,w.move.preview=null,w.move.target=null,t&&An()}function ZS(t){w?.move.target&&(w.move.preview=t?hs(t):null,An(),Ot("preview"))}function Nl(){!w||!w.move.preview&&!w.move.drag||(w.move.drag=null,w.move.preview=null,An(),Ot("cancel"))}function eE(){let t=`${w.move.target}/`,e=ks(w.placed.filter(s=>s.occurrence.path===w.move.target||s.occurrence.path.startsWith(t)).map(s=>s.worldBounds));return e?[0,1,2].map(s=>(e[s]+e[s+3])/2/Ji):null}function ot(t){if(!_e)return null;let e=Vs(_e.matrix,Z(t,Ji),_e.viewport);if(!e)return null;let s=G.getBoundingClientRect();return[e.x*s.width/G.width,e.y*s.height/G.height]}function tE(){let t=Nt;if(!t)return;let e=w?.move.enabled?Bl():null,s=e&&typeof e.move=="object"?e.move:null,r=s?w.move.preview??e.pose:null,n=w?.move.enabled&&e&&_e?s?.pivot==="origin"?[...r.translationMm]:eE():null,a=n?ot(n):null;if(!a){t.toggleAttribute("hidden",!0),w&&(w.gizmo=null);return}t.toggleAttribute("hidden",!1),t.firstChild||sE(t);let{right:i,back:o}=D.basis(),c=ot(ie(n,i)),l=c?Math.hypot(c[0]-a[0],c[1]-a[1]):0;if(!(l>1e-6)){t.toggleAttribute("hidden",!0);return}let d=XS/l,f=e?w.move.preview??e.pose:null,h=f&&(s||w.move.space==="local")?$u(f):na,g=[];h.forEach((u,m)=>{let p=ot(ie(n,Z(u,d))),y=t.querySelector(`[data-part="t${m}"]`),v=p&&Math.hypot(p[0]-a[0],p[1]-a[1])>12&&(!s||(s.translate||[]).includes(m));if(y.style.display=v?"":"none",v){let A=y.querySelector("line");A.setAttribute("x1",a[0]),A.setAttribute("y1",a[1]),A.setAttribute("x2",p[0]),A.setAttribute("y2",p[1]),y.querySelector("circle").setAttribute("cx",p[0]),y.querySelector("circle").setAttribute("cy",p[1]),y.querySelector("text").setAttribute("x",p[0]+9),y.querySelector("text").setAttribute("y",p[1]-7)}let x=ef(u),M=Ve(u,x),S=[];for(let A=0;A<=64;A+=1){let _=A/64*Math.PI*2,I=ot(ie(n,Z(ie(Z(x,Math.cos(_)),Z(M,Math.sin(_))),d*.7)));I&&S.push(`${I[0].toFixed(1)},${I[1].toFixed(1)}`)}let T=t.querySelector(`[data-part="r${m}"]`);T.setAttribute("points",S.join(" ")),T.style.display=s&&!(s.rotate||[]).includes(m)?"none":"",g.push({axis:u,pxPerMm:p?[(p[0]-a[0])/d,(p[1]-a[1])/d]:[0,0]})});let b=t.querySelector('[data-part="pivot"]');b.setAttribute("cx",a[0]),b.setAttribute("cy",a[1]),w.gizmo={center:a,pivot:n,handles:g,back:o,limits:s}}function sE(t){let e=(s,r)=>{let n=document.createElementNS($S,s);for(let[a,i]of Object.entries(r))n.setAttribute(a,i);return n};gl.forEach((s,r)=>{let n=e("polyline",{"data-part":`r${r}`,class:"ring",stroke:s,fill:"none"}),a=e("title",{});a.textContent=`Rotate about ${yn[r]}`,n.append(a),t.append(n)}),gl.forEach((s,r)=>{let n=e("g",{"data-part":`t${r}`,class:"arrow",stroke:s,fill:s}),a=e("title",{});a.textContent=`Move along ${yn[r]}`;let i=e("text",{stroke:"none"});i.textContent=yn[r],n.append(a,e("line",{}),e("circle",{r:6}),i),t.append(n)}),t.append(e("circle",{"data-part":"pivot",r:4,class:"pivot"})),t.append(e("text",{"data-part":"readout",class:"readout"})),t.addEventListener("pointerdown",rE),t.addEventListener("pointermove",nE),t.addEventListener("pointerup",iE),t.addEventListener("pointercancel",()=>sm())}function rE(t){let e=t.target.closest?.("[data-part]")?.dataset.part;if(!w||!e||!w.gizmo||!/^[tr][012]$/.test(e))return;let s=Bl();if(!s)return;t.preventDefault(),t.stopPropagation();let r=w.gizmo.limits;if(r&&!((e[0]==="t"?r.translate:r.rotate)||[]).includes(Number(e[1])))return;let n=Nt.getBoundingClientRect();w.move.drag={kind:e[0]==="t"?"translate":"rotate",snapDeg:r?.rotateSnapDeg??null,handle:w.gizmo.handles[Number(e[1])],start:[t.clientX-n.left,t.clientY-n.top],startPose:hs(w.move.preview??s.pose),hadPreview:!!w.move.preview,center:w.gizmo.center,pivot:w.gizmo.pivot,back:w.gizmo.back,changed:!1};try{Nt.setPointerCapture(t.pointerId)}catch{}}function nE(t){let e=w?.move.drag;if(!e)return;let s=Nt.getBoundingClientRect(),r=[t.clientX-s.left,t.clientY-s.top],n=t.shiftKey,a=Do(w.move.snap),i,o;if(e.kind==="translate"){let c=n?a.fineMm:a.mm,l=Cr(ia([r[0]-e.start[0],r[1]-e.start[1]],e.handle.pxPerMm),c);i=Yu(e.startPose,e.handle.axis,l),o=`${l>=0?"+":""}${l.toFixed(n||c<1?1:0)} mm`}else{let c=Xu(e.handle.axis,e.back,Wu(e.center,e.start,r))*180/Math.PI,l=e.snapDeg??(n?a.fineDeg:a.deg),d=Cr(c,l);i=Ju(e.startPose,e.handle.axis,d*Math.PI/180,e.pivot),o=`${d>=0?"+":""}${d.toFixed(0)}\xB0`}e.changed=e.changed||!Jg(i,e.startPose),w.move.preview=hs(i),aE(o,r),An(),Ot("preview")}function aE(t,e){let s=Nt.querySelector('[data-part="readout"]');s.textContent=t,s.setAttribute("x",e[0]+14),s.setAttribute("y",e[1]-10)}function iE(t){let e=w?.move.drag;e&&(Nt.hasPointerCapture?.(t.pointerId)&&Nt.releasePointerCapture(t.pointerId),w.move.drag=null,Nt.querySelector('[data-part="readout"]').textContent="",e.changed?Ot("commit"):e.hadPreview||Nl())}function sm(){let t=w?.move.drag;return t?(w.move.drag=null,w.move.preview=t.hadPreview?t.startPose:null,Nt.querySelector('[data-part="readout"]').textContent="",An(),Ot("cancel"),!0):!1}function oE(t,e){let s=w.move;if(e==="escape"){if(zt&&!zt.hidden)zt.hidden=!0;else if(!gr()){if(!sm())if(s.preview)Nl();else if(s.enabled&&Qi()==null&&!Al())Fi(!1);else return!1}return!0}if(e==="m"&&s.allowed)Fi(!s.enabled);else if(e==="l"&&s.enabled)em(s.space==="world"?"local":"world");else if(e==="enter"&&s.preview&&!s.drag)Ot("commit");else if(t.key==="?")rm(!!zt?.hidden);else if(e==="a")D.frame(w.bounds||Ms());else return!1;return!0}function rm(t){zt&&(zt.hidden=!t)}function cE(t){w&&(w.showLabels=!!t,Ps&&(Ps.hidden=!w.showLabels),Et())}function nm(){return w.harnessPreview??w.harnessCarry??w.harnesses}function am(){let t=zb(w.baseDescriptor,w.descriptor);w.harnessCarry=t.size?Gb(w.harnesses,t):null}function Cl(t){w&&(w.harnessPreview=t?eg(w.harnesses,t):null,Ol())}function Ol(){if(!w)return;let t=nm(),e=jb(w.showHarnesses,t);if(e===w.harnessSignature)return;w.harnessSignature=e,w.showHarnesses||gr();let s=Db(w.showHarnesses,t),r=Fb(w.showHarnesses?t:[]);if(w.harnessTubes=r,s===w.harnessGeometrySignature&&w.drawnHarnessTubes.length){for(let n of w.drawnHarnessTubes){let a=r[n.sourceIndex];a&&(n.color=n.strandIndex>=0?a.strands?.[n.strandIndex]?.color??a.color:a.color,n.selected=a.selected,n.preview=a.preview,n.strandIndex<0&&(n.pattern=a.pattern))}w.scene.setTubeColors(ug)}else w.harnessGeometrySignature=s,w.drawnHarnessTubes=Wb(r),w.scene.setTubes(w.drawnHarnessTubes,ug);w.harnessOverlay.signature="",hm(),le.key="",om()}function im(t=0){if(!w?.harnessTubes?.length||!w.placed?.length)return[];let e=w.placed.filter(s=>s.primitives&&s.occurrence.visible!==!1).map(s=>({key:s.occurrence.path,matrix:s.matrix,primitives:s.primitives}));return e.length?fh(w.harnessTubes,e,{clearanceMm:Number(t)||0,unitScale:Ji}):[]}function om(){if(!w)return;let t=im(0),e=JSON.stringify(t);e!==w.lastClashSignature&&(w.lastClashSignature=e,w.onHarness?.({type:"clashes",clashes:t}))}function ug(t){let e=t.selected?Nb:t.color||il,s=t.preview?Cb:Number.isFinite(e[3])?e[3]:1;return[e[0],e[1],e[2],s]}function lE(t){w&&(w.routeMode=!!t,w.routeMode||(gr(),w.surfaceHover=null,w.waypointGizmo=null,G&&(G.style.cursor==="grab"||G.style.cursor==="crosshair")&&(G.style.cursor="")),or())}function dE(t={}){if(!w)return;let e=Number(t?.surfaceOffsetMm),s=Number(t?.snapThresholdMm);w.routeOptions={surfaceOffsetMm:Number.isFinite(e)&&e>=0?e:w.routeOptions.surfaceOffsetMm,snapToTrunk:t?.snapToTrunk!==void 0?!!t.snapToTrunk:w.routeOptions.snapToTrunk,snapThresholdMm:Number.isFinite(s)&&s>0?s:w.routeOptions.snapThresholdMm,pathwaySketch:!!t?.pathwaySketch,injectMode:!!t?.injectMode,activeBundle:t?.activeBundle??null},!w.routeOptions.activeBundle&&!w.routeOptions.pathwaySketch&&(w.surfaceHover=null),w.routeOptions.injectMode||(w.injectHover=null),or()}function cm(t=null,e=null){let s=[];for(let r of w?.harnesses??[])if(!(!r||r.harness==="@airwires")){for(let n of r.segments??[])if(!(r.harness===t&&n.id===e)){if(Array.isArray(n.pathMm)&&n.pathMm.length>=2)s.push({id:r.harness==="@pathways"?n.id:`${r.harness}/${n.id}`,points:n.pathMm});else if(Array.isArray(n.samplesMm)&&n.samplesMm.length>=6){let a=[];for(let i=0;i+2<n.samplesMm.length;i+=3)a.push([n.samplesMm[i],n.samplesMm[i+1],n.samplesMm[i+2]]);s.push({id:r.harness==="@pathways"?n.id:`${r.harness}/${n.id}`,points:a})}}}return s}function Li(t){let{right:e}=D.basis(),s=ot(t),r=ot(ie(t,e));return s&&r?Math.hypot(r[0]-s[0],r[1]-s[1]):0}function ji(t,{realBundlesOnly:e=!1}={}){if(!w?.harnessTubes.length||!_e)return null;let s=w.harnessTubes.filter(i=>i.violation?!1:e?i.harness==="@pathways"||i.harness==="@airwires"?!1:!String(i.id).includes(":"):!0);if(!s.length)return null;let r=G.getBoundingClientRect(),n=w.routeMode?10:5,a=rg(s,[t.clientX-r.left,t.clientY-r.top],ot,Li,n);return a?{tube:s[a.index],pointMm:a.pointMm,tangent:a.tangent,arcLengthMm:a.arcLengthMm,totalLengthMm:a.totalLengthMm,stationT:a.stationT}:null}function Pl(t,e=1.5,s=null,r=null){let n=w?.routeOptions??{},a=(Number(e)>0?Number(e):1.5)+(n.surfaceOffsetMm??2.5),i=[t.pointMm[0]+t.normal[0]*a,t.pointMm[1]+t.normal[1]*a,t.pointMm[2]+t.normal[2]*a],o=null;if(n.snapToTrunk&&!n.pathwaySketch){let c=ll(i,cm(s,r),n.snapThresholdMm??8);c&&(i=c.pointMm,o=c.trunkId)}return{surfaceMm:t.pointMm,pointMm:i,normal:t.normal,occurrence:t.occurrence,standoffMm:a,snappedTrunk:o}}function lm(t,e=!1){w&&(st(),w.onHarness?.({type:"select",harness:t.harness,kind:t.kind,id:String(t.id),...t.pointMm?{pointMm:[...t.pointMm]}:{},shiftKey:!!e}))}function Fl(t,e){let s=t==="start"||t==="move"?tg(w?.harnesses,e):null;w?.onHarness?.({type:"drag",phase:t,...Zb(e),...s?{liveMetrics:s}:{}})}function ml(t,e){let s=Jb({harness:e.harness,target:e,fromMm:e.fromMm,startPx:[t.clientX,t.clientY],basis:D.basis(),pxPerMm:Li(e.fromMm),axis:e.axis||null,axisPxPerMm:e.axisPxPerMm||null});return s.pointerId=t.pointerId,s.capture=e.capture||"canvas",w.harnessDrag=s,w.surfaceHover=null,s}function dm(t){let e=w?.harnessDrag;if(!e)return!1;let s=null;if(t.altKey&&!e.axis&&(e.target.kind==="waypoint"||e.target.kind==="branch-point")){let a=to(t.clientX,t.clientY,{allBodies:!0});if(a){let i=w.routeOptions?.activeBundle?.radiusMm??1.5;s=Pl(a,i).pointMm}}let r=e.axis?t.shiftKey?.1:.5:0,n=Qb(e,[t.clientX,t.clientY],3,{surfacePointMm:s,snapMm:r});if(n){let a=n.drag.pointMm;if(!e.axis&&w.routeOptions?.snapToTrunk&&e.harness!=="@pathways"&&e.harness!=="@airwires"){let i=e.target.kind==="waypoint"?String(e.target.id).slice(0,String(e.target.id).lastIndexOf(":")):e.target.id,o=ll(a,cm(e.harness,i),w.routeOptions.snapThresholdMm??8);o&&(a=o.pointMm)}w.harnessDrag={...n.drag,pointMm:a,pointerId:e.pointerId,capture:e.capture}}return n&&w.routeMode&&w.move.allowed&&(Cl(w.harnessDrag),Fl(n.phase,w.harnessDrag)),!0}function um(t){let e=t?.capture==="overlay"?En:G;try{t?.pointerId!=null&&e?.hasPointerCapture?.(t.pointerId)&&e.releasePointerCapture(t.pointerId)}catch{}}function fm(t){let e=w?.harnessDrag;if(!e)return!1;if(um(e),w.harnessDrag=null,w.routeMode&&w.move.allowed&&e.moved)return Fl("end",e),!0;let s=e.target.kind==="segment"?{...e.target,harness:e.harness,pointMm:e.fromMm}:{...e.target,harness:e.harness};return lm(s,t.shiftKey),!0}function gr(){let t=w?.harnessDrag;return t?(um(t),w.harnessDrag=null,t.moved&&w.routeMode&&w.move.allowed&&(Cl(null),Fl("cancel",t)),!0):!1}function uE(t){if(!w?.routeMode||!G)return;if(w.move.allowed&&w.routeOptions?.injectMode){w.surfaceHover=null;let r=ji(t,{realBundlesOnly:!0});w.injectHover=r?{harness:r.tube.harness,bundle:r.tube.id,pointMm:r.pointMm,tangent:r.tangent,arcLengthMm:r.arcLengthMm,totalLengthMm:r.totalLengthMm,stationT:r.stationT}:null,G.style.cursor=w.injectHover?"crosshair":"",or();return}if(w.injectHover=null,!w.routeOptions?.pathwaySketch&&ji(t)){w.surfaceHover=null,G.style.cursor="grab",or();return}let e=w.move.allowed?w.routeOptions?.activeBundle:null,s=!!(w.move.allowed&&w.routeOptions?.pathwaySketch);if(e||s){let r=to(t.clientX,t.clientY,{allBodies:!0});w.surfaceHover=r?Pl(r,s?.8:e.radiusMm,e?.harness??null,e?.bundle??null):null,G.style.cursor=w.surfaceHover?"crosshair":"",or();return}w.surfaceHover=null,G.style.cursor=""}var fE="http://www.w3.org/2000/svg";function Ae(t,e={}){let s=document.createElementNS(fE,t);for(let[r,n]of Object.entries(e))s.setAttribute(r,n);return s}function hm(){let t=En;if(!w||!t)return;if(!w.showHarnesses){t.replaceChildren(),t.toggleAttribute("hidden",!0),w.harnessOverlay={signature:"",items:[]};return}let e=nm(),s=!!w.routeMode,r=JSON.stringify([s,e.map(h=>[h.harness,s?h.handles??null:null,h.flags??null])]);if(r===w.harnessOverlay.signature)return;let n=Lb(e),a=n.flags,i=s?n.handles:[],o=[],c=[];for(let h of a){let g=Ae("g",{class:`harness-flag ${h.kind}`});g.append(Ae("circle",{r:15,class:"flag-ring"}));let b=Math.max(26,h.label.length*5.6+10);g.append(Ae("rect",{x:20,y:-9,width:b.toFixed(1),height:18,rx:9,class:"flag-pill"}));let u=Ae("text",{x:25,y:4,class:"flag-label"});u.textContent=h.label,g.append(u),o.push(g),c.push({key:`flag:${h.harness}:${h.kind}:${h.id}`,atMm:h.atMm,node:g})}for(let h of i){let g=`handle:${h.harness}:${h.kind}:${h.id}`,b=Ae("g",{class:`harness-handle ${h.kind}${h.selected?" selected":""}`,"data-harness-handle":g,role:"button"});h.selected&&b.append(Ae("circle",{r:11,class:"handle-halo"})),h.kind==="branch-point"?b.append(Ae("polygon",{points:"0,-6.5 6.5,0 0,6.5 -6.5,0",class:"handle-body"})):h.kind==="auto"?b.append(Ae("circle",{r:6,class:"handle-body auto"})):b.append(Ae("circle",{r:6,class:"handle-body"}),Ae("circle",{r:2,class:"handle-dot"}));let u=Ae("title");u.textContent=h.kind==="waypoint"?"Waypoint":h.kind==="branch-point"?"Branch point":"Automatic breakout",b.append(u),o.push(b),c.push({key:g,harness:h.harness,kind:h.kind,id:h.id,positionMm:h.positionMm,atMm:h.positionMm,node:b})}let l=Ae("g",{class:"waypoint-gizmo","data-waypoint-gizmo":"true"});gl.forEach((h,g)=>{let b=Ae("g",{class:"wp-axis","data-wp-axis":String(g),stroke:h,fill:h}),u=Ae("title");u.textContent=`Move waypoint along ${yn[g]} (Shift: 0.1 mm)`;let m=Ae("text",{stroke:"none"});m.textContent=yn[g],b.append(u,Ae("line",{}),Ae("circle",{r:4.5}),m),l.append(b)}),l.style.display="none",o.push(l);let d=Ae("g",{class:"surface-reticle","data-surface-reticle":"true"});d.append(Ae("circle",{r:6,class:"reticle-contact"}),Ae("line",{class:"reticle-stem"}),Ae("circle",{r:4.5,class:"reticle-target"}),Ae("rect",{rx:4,height:16,class:"reticle-pill"}),Ae("text",{class:"reticle-label"})),d.style.display="none",o.push(d);let f=Ae("g",{class:"inject-station","data-inject-station":"true"});f.append(Ae("circle",{r:9,fill:"none",stroke:"#0ea5e9","stroke-width":"2.2"}),Ae("circle",{r:3.5,fill:"#0ea5e9"}),Ae("line",{class:"inject-tangent",stroke:"#38bdf8","stroke-width":"2.2","stroke-linecap":"round"}),Ae("rect",{rx:4,height:18,fill:"rgb(15 23 42 / 0.92)",stroke:"#0ea5e9","stroke-width":"1",class:"inject-pill"}),Ae("text",{fill:"#f8fafc","font-size":"10","font-family":"ui-monospace, monospace",class:"inject-label"})),f.style.display="none",o.push(f),t.replaceChildren(...o),t.toggleAttribute("hidden",!c.length&&!w.surfaceHover&&!w.injectHover),w.harnessOverlay={signature:r,items:c,wpGizmoGroup:l,reticleGroup:d,injectGroup:f}}function or(){let t=En;if(!t||!w)return;if(!w.showHarnesses){t.toggleAttribute("hidden",!0);return}hm();let{items:e,wpGizmoGroup:s,reticleGroup:r,injectGroup:n}=w.harnessOverlay,a=!!(w.routeMode&&w.move.allowed&&w.surfaceHover&&!w.harnessDrag),i=!!(w.routeMode&&w.move.allowed&&w.injectHover&&!w.harnessDrag);if(t.toggleAttribute("hidden",!e.length&&!a&&!i),!_e)return;let o=null;for(let c of e){let l=ot(c.atMm);c.node.style.display=l?"":"none",l&&c.node.setAttribute("transform",`translate(${l[0].toFixed(1)} ${l[1].toFixed(1)})`),c.positionMm&&c.node.classList.contains("selected")&&(c.kind==="waypoint"||c.kind==="branch-point")&&(o=c)}if(s){let c=!!(w.routeMode&&w.move.allowed&&o),l=c?ot(o.positionMm):null,d=c?Li(o.positionMm):0;if(l&&d>1e-6){s.style.display="";let f=44/d,h=[];na.forEach((g,b)=>{let u=ot(ie(o.positionMm,Z(g,f))),m=s.querySelector(`[data-wp-axis="${b}"]`),p=u&&Math.hypot(u[0]-l[0],u[1]-l[1])>10;if(m.style.display=p?"":"none",p){let y=m.querySelector("line");y.setAttribute("x1",l[0].toFixed(1)),y.setAttribute("y1",l[1].toFixed(1)),y.setAttribute("x2",u[0].toFixed(1)),y.setAttribute("y2",u[1].toFixed(1));let v=m.querySelector("circle");v.setAttribute("cx",u[0].toFixed(1)),v.setAttribute("cy",u[1].toFixed(1));let x=m.querySelector("text");x.setAttribute("x",(u[0]+7).toFixed(1)),x.setAttribute("y",(u[1]-5).toFixed(1))}h.push({axis:g,pxPerMm:u?[(u[0]-l[0])/f,(u[1]-l[1])/f]:[0,0]})}),w.waypointGizmo={item:o,axes:h}}else s.style.display="none",w.waypointGizmo=null}if(r)if(a){let c=ot(w.surfaceHover.surfaceMm),l=ot(w.surfaceHover.pointMm);if(c&&l){r.style.display="";let d=r.querySelector(".reticle-contact");d.setAttribute("cx",c[0].toFixed(1)),d.setAttribute("cy",c[1].toFixed(1));let f=r.querySelector(".reticle-stem");f.setAttribute("x1",c[0].toFixed(1)),f.setAttribute("y1",c[1].toFixed(1)),f.setAttribute("x2",l[0].toFixed(1)),f.setAttribute("y2",l[1].toFixed(1));let h=r.querySelector(".reticle-target");h.setAttribute("cx",l[0].toFixed(1)),h.setAttribute("cy",l[1].toFixed(1));let g=w.surfaceHover.snappedTrunk,b=g?`Snap \xB7 ${g}`:`+${(w.routeOptions?.surfaceOffsetMm??2.5).toFixed(1)}mm`,u=Math.max(46,b.length*6.2+12),m=r.querySelector(".reticle-pill");m.setAttribute("x",(l[0]+9).toFixed(1)),m.setAttribute("y",(l[1]-8).toFixed(1)),m.setAttribute("width",u.toFixed(1)),m.style.fill=g?"rgb(6 95 70 / 0.92)":"";let p=r.querySelector(".reticle-label");p.setAttribute("x",(l[0]+14).toFixed(1)),p.setAttribute("y",(l[1]+3.5).toFixed(1)),p.textContent=b}else r.style.display="none"}else r.style.display="none";if(n)if(i){let c=w.injectHover,l=ot(c.pointMm),d=Li(c.pointMm);if(l){n.style.display="",n.querySelectorAll("circle").forEach(x=>{x.setAttribute("cx",l[0].toFixed(1)),x.setAttribute("cy",l[1].toFixed(1))});let h=n.querySelector(".inject-tangent"),g=d>1e-6?20/d:10,b=ot(ie(c.pointMm,Z(c.tangent,g)));b?(h.style.display="",h.setAttribute("x1",l[0].toFixed(1)),h.setAttribute("y1",l[1].toFixed(1)),h.setAttribute("x2",b[0].toFixed(1)),h.setAttribute("y2",b[1].toFixed(1))):h.style.display="none";let u=Math.round(c.stationT*100),m=`${Math.round(c.arcLengthMm)}mm (${u}%) \xB7 Click to inject`,p=Math.max(120,m.length*6.1+14),y=n.querySelector(".inject-pill");y.setAttribute("x",(l[0]+13).toFixed(1)),y.setAttribute("y",(l[1]-9).toFixed(1)),y.setAttribute("width",p.toFixed(1));let v=n.querySelector(".inject-label");v.setAttribute("x",(l[0]+19).toFixed(1)),v.setAttribute("y",(l[1]+3.5).toFixed(1)),v.textContent=m}else n.style.display="none"}else n.style.display="none"}function hE(){let t=En;t&&(t.addEventListener("pointerdown",e=>{let s=e.target.closest?.("[data-wp-axis]");if(w&&s&&w.waypointGizmo){let a=Number(s.dataset.wpAxis),i=w.waypointGizmo.axes[a],o=w.waypointGizmo.item;if(i&&o){e.preventDefault(),e.stopPropagation(),ml(e,{harness:o.harness,kind:o.kind,id:o.id,fromMm:o.positionMm,capture:"overlay",axis:i.axis,axisPxPerMm:i.pxPerMm});try{t.setPointerCapture(e.pointerId)}catch{}return}}let r=e.target.closest?.("[data-harness-handle]");if(!w||!r)return;let n=w.harnessOverlay.items.find(a=>a.key===r.dataset.harnessHandle);if(!(!n||n.positionMm==null)){e.preventDefault(),e.stopPropagation(),ml(e,{harness:n.harness,kind:n.kind,id:n.id,fromMm:n.positionMm,capture:"overlay"});try{t.setPointerCapture(e.pointerId)}catch{}}}),t.addEventListener("pointermove",e=>{dm(e)&&e.preventDefault()}),t.addEventListener("pointerup",e=>{fm(e)&&e.preventDefault()}),t.addEventListener("pointercancel",()=>gr()))}function pE(){Ps&&(w.labelsDrawn=null,Ps.replaceChildren(...w.placed.filter(t=>!t.child).map(t=>{let e=document.createElement("div");e.className=`scene-label${t.standIn?` stand-in ${t.standIn}`:""}`;let s=document.createElement("strong");s.textContent=t.occurrence.label||t.occurrence.displayPath||t.occurrence.path,e.append(s);let r=t.standIn?pn[t.standIn]?.label:"";if(r){let n=document.createElement("span");n.textContent=r,e.append(n)}return t.label=e,e})))}function bE(){if(!Ps||!_e)return;if(Ps.hidden=!w.showLabels,!w.showLabels){w.labelsDrawn=null;return}let t=G.getBoundingClientRect(),e=Qi(),s=`${e}|${t.width}x${t.height}|${Array.prototype.join.call(_e.matrix,",")}`;if(w.labelsDrawn?.placed===w.placed&&w.labelsDrawn.key===s)return;w.labelsDrawn={placed:w.placed,key:s};let r=t.width/Math.max(1,G.width),n=t.height/Math.max(1,G.height);for(let a of w.placed){if(!a.label||!a.worldBounds)continue;let[i,o,,c,l,d]=a.worldBounds,f=Vs(_e.matrix,[(i+c)/2,(o+l)/2,d],_e.viewport),h=f&&f.x>=0&&f.y>=0&&f.x<=G.width&&f.y<=G.height;a.label.hidden=!h,h&&(a.label.style.transform=`translate(${(f.x*r).toFixed(1)}px, ${(f.y*n).toFixed(1)}px) translate(-50%, -100%)`),a.label.classList.toggle("selected",e===a.occurrence.path)}}var gE=26,mE=2,le={scene:null,key:"",matrix:new Float32Array(16),at:0,movedAt:0,interactive:!1,degrade:!1,slowFrames:0};function yE(t,e,s){let r=_e.matrix,n=!1;for(let b=0;b<16;b+=1)if(r[b]!==le.matrix[b]){n=!0;break}let a=!1;if(le.scene!==w.scene&&(le.scene=w.scene,le.degrade=!1,le.slowFrames=0,a=!0,n=!0),n){let b=le.at>0?t-le.at:0,u=k.dragging||!!D?.inActiveMotion?.();!a&&le.at>0&&u&&b>0&&b<200&&(b>gE?(le.slowFrames+=1,le.slowFrames>=mE&&(le.degrade=!0)):le.degrade||(le.slowFrames=0));let m=!a&&le.at>0&&le.degrade&&(u||le.interactive&&t-le.movedAt<Ui);return le.matrix.set(r),le.key="",le.at=t,u&&(le.movedAt=t),le.interactive=m,!m&&!u&&(le.degrade=!1,le.slowFrames=0),!0}let i=[G.width,G.height,k.showBoard,k.showComponents,k.isolateNet,k.activeNetId,k.selectedFeatureId,k.selectedOccurrence,w.showLabels,w.explode,s,dr(),Qi(),w.scene.tubeVersion];for(let b of w.scene.renderers){let u=e.get(b);i.push(b.version,b.occurrenceCount,b.selectedOccurrence,b.dimCopper,b._cpuLod??-1,b.impostor?.ready?1:0,b.model?b.modelOpacity??1:1,b.standIn?b.boxColor.join(","):"",u?[...u.visibleLayers].join(","):"",u?.layerOffsets?Array.prototype.join.call(u.layerOffsets,","):"",u?.xrayParts?u.xrayParts.size:-1)}let o=i.join("|"),c=!1;for(let[b,u]of e)if(u.highlight){if(u.pingAge<va){c=!0;break}}else if(!b.analytic&&(u.activeNetId||u.selectedFeatureId||b.occurrenceEmphasis?.some(m=>m?.size))){c=!0;break}let l=o!==le.key,d=c&&t-le.at>=Cm,f=le.interactive&&t-le.movedAt>=Ui;if(!(f||l||d||t-le.at>Nm))return!1;let g=le.interactive&&!f;return le.interactive=g,g||(le.degrade=!1,le.slowFrames=0),le.key=o,le.at=t,!0}function pm(t){return{isCurrent(){return De(t)},nets:()=>E.scene.nets,quietly(e){Ye=!0;try{e()}finally{Ye=!1}},takeEcho(e){let s=Xh(e,pl);return pl=null,s},selectNet:Vl,selectFeature:Ls,selectComponent:Hl,clearSelection:e0,anyEmphasis:mr,showNetProbe:jl,restoreVisibility:vm,isolating:()=>k.isolateNet,isolateLitNets:ur,setNetIsolation:yr,setGpuBudget(e){k.gpuBudgetBytes=e;for(let s of w?w.boards.values():[E])s.tiersCheckedAt=0},setStatsOverlay:Am,stats:Tm,pickAt(e,s){return a0(e,s)},getViewState:bm,setLayerVisible:Vm,applyLayerPreset:Hm,setShowBoard:qm,setShowComponents:Wm,setShowPlaceholders:tT,setRealisticColors:nT,setBoardLayerVisible:rT,setSeparation:Xm,setNavigationSensitivity:$m,showNetLayers:Kl}}function vE(){Se.depth?.destroy(),Object.assign(Se,{canvas:null,context:null,depth:null,depthView:null,width:0,height:0}),zi.clear(),Gi.clear(),xs=null}function Et(){!Oi||dl||(dl=!0,queueMicrotask(()=>{dl=!1,Oi?.(bm())}))}function bm(){let t=k.mode==="3d"?E.visible3dLayers:E.desiredCompareLayers;return{mode:k.mode,layers:E.scene.copperLayers.map(e=>({id:Number(e.id),name:String(e.name),color:so(eo(e)),visible:t.has(Number(e.id))})),boardLayers:sT(),showBoard:k.showBoard,showComponents:k.showComponents,showPlaceholders:k.showPlaceholders,realisticColors:k.realisticColors,separation:w?w.separation.get(lg())||0:k.separation,navigationSensitivity:k.navigationSensitivity,isolateNet:k.isolateNet,hasNet:!!k.activeNetId||mr(),...w?{boards:GS(),selectedBoard:lg(),labelsVisible:w.showLabels}:{}}}function Zi(t,e=null){if(w?.move.enabled&&br(),Ye)return;pl=t;let s=w?.bodyKey??(E.renderer&&!E.renderer.identityOnly?E.renderer.occurrenceKeys[k.selectedOccurrence]:null),r=t&&s!=null?{...t,occurrence:s}:t;Tn?.(r&&e?{...r,part:e}:r)}function xE(t){let e=E.renderer?.occurrenceKeys.indexOf(String(t))??-1;e>=0&&(k.selectedOccurrence=e)}function Ll(t){if(!t||!E.renderer||E.renderer.identityOnly)return t;let e=E.renderer.occurrenceMatrices[k.selectedOccurrence];return e?ut(e,t):t}function gm(t,e=null){return t?{kind:"net",sourceContext:"3D",netName:String(t.name||""),netUid:String(t.uid||"")||void 0,netCode:Number(t.id||0)||void 0,featureId:Number(e?.id||0)||void 0,uuid:String(e?.sourceUid||"")||void 0}:null}function mm(t,e=E){if(!t)return null;let s=fr(t),r=String(t.padNumber||t.pin||t.pinNumber||""),n=e.scene.nets.find(a=>Number(a.id)===Number(t.netId||0));if(s&&r)return{kind:"terminal",sourceContext:"3D",reference:s,pin:r,netUid:n?.uid,netName:n?.name,netCode:n?Number(n.id):void 0,uuid:String(t.sourceUid||"")||void 0,featureId:Number(t.id||0)||void 0};if(s){let a=Tl(s,e);return{kind:"component",sourceContext:"3D",reference:s,componentUid:a?.uid,uuid:String(t.sourceUid||"")||void 0,featureId:Number(t.id||0)||void 0}}return gm(n,t)}function ym(){k.showBoard=!0,k.showComponents=!0,Fs(),typeof Qe=="function"&&Qe()}function mr(){return Sn().size>0||!!w?.emphasisSets.length}function Sn(){let t=new Set(E.highlightedNetIds);return k.activeNetId&&t.add(Number(k.activeNetId)),t}function jl(){if(w?Je().some(t=>t.analytic):E.analytic){(k.showBoard||k.showComponents)&&(k.savedShowBoard=k.showBoard,k.savedShowComponents=k.showComponents);return}xd(k),Fs(),typeof Qe=="function"&&Qe()}function vm(){wd(k),Fs(),typeof Qe=="function"&&Qe()}async function xm(t,e,s={}){let r=t.semanticGeometry.assets?.scene_manifest||t.semanticGeometry.semantic_gltf?.path,n=performance.now();if(t.semanticGeometry.analytic){if(!await MS(t,e,s))return!1}else if(r){if(t.scene.manifestUrl=new URL(r,location.href).toString(),t.scene.manifest=await wm(t.scene.manifestUrl,t),s.scene_manifest_fetch_parse_ms=performance.now()-n,!De(e))return!1;if(t.scene.manifest.schema!=="prism.semantic_gltf_a0")throw new Error(`Unsupported scene schema: ${t.scene.manifest.schema}`)}else t.scene.manifest={schema:"prism.semantic_gltf_partial.a0",bbox:null,layers:[],nets:[],objectFeatures:[],components:[],tiles:[],barrels:[]},s.scene_manifest_fetch_parse_ms=0;n=performance.now(),t.scene.layers=t.scene.manifest.layers||[],t.scene.copperLayers=t.scene.layers.filter(i=>i.role==="copper"||String(i.name).endsWith(".Cu")),t.scene.nets=t.scene.manifest.nets||[];for(let i of t.scene.manifest.objectFeatures||[])t.scene.features.set(Number(i.id),{...i,bounds:Ds(i.boundsMm)});for(let i of t.scene.manifest.components||[])t.scene.componentFeatures.set(i.designator,i),t.scene.features.set(Number(i.featureId),{...i,kind:"component",sourceUid:i.uid,netId:0,bounds:Ds(i.boundsMm)});for(let i of t.scene.manifest.tiles||[])t.scene.tiles.set(i.id,i);s.scene_manifest_index_ms=performance.now()-n;let a=Sm(t);for(let i of a)t.compareLayers.add(i),t.desiredCompareLayers.add(i);for(let i of t.scene.copperLayers)t.visible3dLayers.add(Number(i.id));return!0}async function wE(t,e={},s=null){let r=performance.now(),n=E.semanticGeometry.assets?.components_glb,a=typeof navigator<"u"&&typeof navigator.deviceMemory=="number"&&navigator.deviceMemory<=4,i=n&&!E.deferComponents&&!a?Pg(n,E).catch(()=>null):null,o=E.semanticGeometry.analytic?bs.create(G).then(f=>(gs.prewarm(f),f)):null;if(!await xm(E,t,e)){o&&o.then(f=>f?.dispose?.()).catch(()=>{});return}let c=performance.now();if(E.renderer=o?await o:await bs.create(G),e.webgpu_renderer_create_ms=performance.now()-c,!De(t)){E.renderer?.dispose?.(),E.renderer=null;return}E.renderer.setBarrels(Jo(E.scene.manifest.barrels,E.scene.manifest.layers)),Rn(),c=performance.now();let l=await Lg(t,E,e);if(e.board_fetch_parse_upload_ms=performance.now()-c,!De(t)||(E.scene.runtimeBounds=l||wr(E.scene.manifest.bbox),D=new kr(E.scene.runtimeBounds),D.setNavigationSensitivity(k.navigationSensitivity),Mn&&(await ME(t),!De(t)||(await kE(t),!De(t)))))return;c=performance.now(),zl(),t0(),Mn&&(fT(),uT()),Ym(),c0(),e.controls_and_bindings_ms=performance.now()-c;let d={"board-ready":"Board ready \xB7 components and semantic layers are still generating","components-ready":"Board and components ready \xB7 semantic layers are still generating","semantic-ready":"WebGPU semantic glTF active"};if(Hi.textContent=d[E.viewerReadiness.stage]||"Loading 3D assets",Os(t),E.semanticGeometry.assets?.components_glb&&!E.deferComponents){let f=performance.now();Dl(t,E,i).then(()=>{De(t)&&(pg(l),E.renderer?.invalidate?.(),s?.({schema:"prism.semantic_viewer_performance.a0",milestone:"components-loaded",readiness_stage:E.viewerReadiness.stage,elapsed_ms:performance.now()-f,bytes_loaded:E.loadedBytes}))}).catch(()=>{})}else pg(l);c=performance.now(),await new Promise(f=>requestAnimationFrame(f)),e.first_frame_wait_ms=performance.now()-c,e.boot_total_ms=performance.now()-r}async function ME(t=$e){let e=E.semanticGeometry.assets?.schematic_native_manifest||E.semanticGeometry.schematic_vector?.path||E.semanticGeometry.schematic_scene?.path,s=E.semanticGeometry.assets?.schematic_manifest||E.semanticGeometry.schematic_world?.path,r=fe("[data-workspace=schematic]");if(!e&&!s){r.disabled=!0,r.title="No schematic world assets are available";return}let n=[e,s].filter(Boolean),a=null;for(let o of n)try{X.manifestUrl=new URL(o,location.href).toString();let c=await Da.create(tt,X.manifestUrl);if(!De(t))return;U=c,U.setFlowOverlayCanvas(Bi);break}catch(c){if(a=c,U=null,o===s)throw c}if(!U)throw a||new Error("Failed to load schematic viewer assets");X.manifest=U.manifest,X.pages=U.pages,X.byId=new Map(X.pages.map(o=>[o.id,o])),k.selectedPageId=X.pages[0]?.id||"",U.selectedPageId=k.selectedPageId,!["native","legacy","webgpu"].includes(String(X.rendererMode).toLowerCase())&&(me=Ga.create(Ri,X.manifestUrl,X.manifest,U.featuresByPage,{onSelect:QE,onBlank:_n,onHighlightNet:zm,onOpenPage:YE,onFallback:o=>{X.domFallbackReason=o,console.warn(o)}}),me.preloadPages(X.pages)),U.preloadOverview()}async function kE(t=$e){let e=E.semanticGeometry.assets?.bom||E.semanticGeometry.bom?.path,s=fe("[data-workspace=bom]");if(!e){s&&(s.disabled=!0,s.title="No BoM artifact is available");return}try{let r=await Ln.create(Ni,new URL(e,location.href).toString(),{onSelectReference:n=>Hl(n,!0)});if(!De(t))return;St=r}catch(r){if(!De(t))return;console.warn(r),s&&(s.disabled=!0,s.title=r?.message||"BoM artifact could not be loaded")}}async function wm(t,e=E){if(e.assetCache)return e.assetCache.fetchJson(String(t));let s=await fetch(t,{cache:"default"});if(!s.ok)throw new Error(`Failed to load ${t}: ${s.status}`);return s.json()}var SE=24*1024*1024,Ns={bytes:0,waiting:null};async function EE(t){for(;;){if(Ns.bytes===0||Ns.bytes+t<=SE){Ns.bytes+=t,Ns.waiting??=new Promise(e=>requestAnimationFrame(()=>{Ns.bytes=0,Ns.waiting=null,e()}));return}await Ns.waiting}}function TE(t){return ah(t.position.length/3,t.indices.length)}function Mm(t,e){return t?"all":e?"lit":"none"}function km(){return k.mode!=="layer"?E.visible3dLayers:de.phase==="reveal"?IE(de.previous,de.target):E.compareLayers}function Sm(t=E){let e=t.scene.copperLayers.map(s=>Number(s.id)).filter(Number.isFinite);return e.length?e.length===1?new Set([e[0]]):new Set([e[0],e[e.length-1]]):new Set}function AE(){let t=E.desiredCompareLayers.size?E.desiredCompareLayers:E.compareLayers;return t.size?new Set([...t].map(Number)):Sm()}function IE(...t){let e=new Set;for(let s of t)for(let r of s||[])e.add(Number(r));return e}function Ms(t=E){return t.scene.runtimeBounds||wr(t.scene.manifest?.bbox)}function Em(t,e){let{back:s}=D.basis(),r=!!(e||D.orthographic);return{eye:ie(D.focus,Z(s,D.distance)),orthographic:r,pixelScale:r?t/Math.max(1e-9,D.orthoScale):t/2/Math.tan(D.fov/2)}}function Tm(){if(w)return _E();let t=E.renderer?.cullCounts||{full:0,board:0,body:0,box:0,culled:0},e=!E.renderer||E.renderer.identityOnly;return{occurrences:E.renderer?.occurrenceMatrices.length||0,lod:e?{full:1,board:0,body:0,box:0,culled:0}:{...t},triangles:E.renderer?.frameStats.triangles||0,draws:E.renderer?.frameStats.draws||0,highlightDraws:E.renderer?.frameStats.highlightDraws||0,highlightPixels:E.renderer?.frameStats.highlightPixels||0,gpuMemoryBytes:E.renderer?.gpuMemoryBytes()||0,gpuBreakdown:E.renderer?.gpuMemoryBreakdown()||null,gpuBudgetBytes:k.gpuBudgetBytes,componentTier:E.scene.componentTier,componentEvictions:E.scene.componentEvictions,tileEvictions:E.tileEvictions,visibleTileMisses:E.visibleTileMisses||0,cache:E.assetCache?E.assetCache.summary():{enabled:!1},frameIntervalMs:k.frameIntervalMs,frameIntervalP95Ms:k.frameIntervalP95Ms,frameCpuMs:k.frameCpuMs,frameCpuP95Ms:k.frameCpuP95Ms,fps:k.fps}}function _E(){let t=Je(),e=t.map(s=>s.scene.componentTier);return{occurrences:w.scene.occurrenceCount||0,lod:w.scene.cullCounts(),triangles:w.scene.frameStats.triangles,draws:w.scene.frameStats.draws,gpuMemoryBytes:w.scene.gpuMemoryBytes(),gpuBreakdown:w.scene.gpuMemoryBreakdown(),gpuBudgetBytes:k.gpuBudgetBytes,componentTier:`${e.filter(s=>s==="loaded").length}/${t.length} loaded`,componentEvictions:t.reduce((s,r)=>s+r.scene.componentEvictions,0),tileEvictions:t.reduce((s,r)=>s+r.tileEvictions,0),visibleTileMisses:t.reduce((s,r)=>s+(r.visibleTileMisses||0),0),cache:t.find(s=>s.assetCache)?.assetCache.summary()||{enabled:!1},frameIntervalMs:k.frameIntervalMs,frameIntervalP95Ms:k.frameIntervalP95Ms,frameCpuMs:k.frameCpuMs,frameCpuP95Ms:k.frameCpuP95Ms,fps:k.fps}}function Am(t){k.showStats=!!t,xn&&(xn.hidden=!k.showStats),Im()}function Im(){if(!xn||!k.showStats)return;let t=Tm(),{full:e,board:s,body:r,box:n,culled:a}=t.lod,i=[["Occurrences",`${t.occurrences} (${e+s+r+n} visible)`],["Detail",`${e} full \xB7 ${s} board \xB7 ${r} body \xB7 ${n} box \xB7 ${a} culled`],["Triangles",t.triangles.toLocaleString()],["Draws",t.draws.toLocaleString()],["GPU memory",`${(t.gpuMemoryBytes/1048576).toFixed(1)} / ${(t.gpuBudgetBytes/1048576).toFixed(0)} MB`],["Components",`${t.componentTier}${t.componentEvictions?` \xB7 ${t.componentEvictions} evicted`:""}`],["Cache",t.cache.enabled?`${t.cache.hits} hits \xB7 ${t.cache.misses} misses \xB7 ${(t.cache.bytes/1048576).toFixed(0)} MB`:"off"],["Frame",`${t.frameIntervalMs.toFixed(1)} ms \xB7 p95 ${t.frameIntervalP95Ms.toFixed(1)}`],["CPU",`${t.frameCpuMs.toFixed(2)} ms \xB7 p95 ${t.frameCpuP95Ms.toFixed(2)}`],["FPS",t.fps.toFixed(0)]];xn.innerHTML=i.map(([o,c])=>`<dt>${o}</dt><dd>${c}</dd>`).join("")}async function Dl(t=$e,e=E,s=null){let r=e.semanticGeometry.assets?.components_glb;if(!r||e.scene.componentTier!=="idle")return;e.scene.componentTier="loading";let n;try{let f=new URL(r,location.href).toString(),h=(s?await s:null)||await(yl(e)?yl(e)(f):fetch(f,{cache:"no-store"}).then(g=>{if(!g.ok)throw new Error(`Failed to load ${f}: ${g.status}`);return g.arrayBuffer()}));if(!De(t)){e.scene.componentTier="idle";return}n=await Hu(h,{componentFeatures:e.scene.componentFeatures,zOffset:Number(e.scene.manifest?.componentsZOffsetMm||0)/1e3})}catch(f){if(De(t)){let h=yd(e.scene.componentFailures,performance.now());e.scene.componentFailures=h.failures,e.scene.componentRetryAt=h.retryAt,e.scene.componentTier="failed"}throw f}if(!De(t))return;if(!e.renderer){e.scene.componentTier="idle";return}let{draws:a,componentBoxes:i,byteLength:o,featureBounds:c,componentNodeCounts:l}=n;if(await EE([...a.instanced.map(f=>f.primitive),...a.baked].reduce((f,h)=>f+TE(h),0)),!De(t))return;if(!e.renderer){e.scene.componentTier="idle";return}e.scene.componentTier="loaded",e.scene.componentFailures=0,e.scene.componentRetryAt=0,e.loadedBytes+=o;for(let[f,h]of c||[]){let g=e.scene.componentFeatures.get(f);g&&NE(g.featureId,h,e)}for(let[f,h]of l||[])e.scene.componentModelCounts.set(f,h);e.hiddenComponentRequest&&Zm(e.hiddenComponentRequest);let d=(f,h="hero")=>({kind:"component",layerId:0,material:f.material,color:f.material.baseColor,componentTier:h});e.scene.componentEntries=[...e.renderer.addInstancedPrimitives(a.instanced.map(f=>({primitive:f.primitive,placements:f.placements,metadata:d(f.primitive,f.tier||"hero")}))),...a.baked.map(f=>e.renderer.addPrimitive(f,d(f,"hero")))],e.renderer.setComponentProxies(i)}function yl(t=E){return t.assetCache?e=>t.assetCache.fetchBytes(e):void 0}function _m(t,e=E){if(!e.renderer||t-(e.tiersCheckedAt||0)<250)return;e.tiersCheckedAt=t;let s=e.renderer.cullCounts,r=s.board+s.body>0,n=e.renderer.identityOnly&&!e.deferComponents||!e.renderer.identityOnly&&(s.full>0||r);n&&(e.scene.componentsWantedAt=t),e.scene.componentTier==="failed"&&vd(t,e.scene.componentFailures,e.scene.componentRetryAt)&&(e.scene.componentTier="idle"),n&&e.scene.componentTier==="idle"&&e.semanticGeometry.assets?.components_glb&&Dl($e,e).catch(i=>console.warn("Failed to load components",i));let a=()=>e.renderer.gpuMemoryBytes();e.gpuBytes=a(),!(e.gpuBytes<=k.gpuBudgetBytes)&&e.scene.componentTier==="loaded"&&t-e.scene.componentsWantedAt>vS&&(e.renderer.removeEntries(e.scene.componentEntries),e.scene.componentEntries=[],e.scene.componentTier="idle",e.scene.componentEvictions+=1,e.gpuBytes=a())}var fg=4e-4,hg=5e-5,RE={baseColor:[.62,.7,.8,1],metallic:0,roughness:.8,emissive:[0,0,0]};function pg(t,e=E){if(!e.renderer)return;let s=new Map;for(let i of e.topology.physical_objects||[])i.kind==="footprint_body"&&i.designator&&i.bbox_mm?.length===4&&s.set(i.designator,i);let r=(t?.[5]??8e-4)+hg,n=(t?.[2]??-8e-4)-hg,a=[];for(let i of e.scene.componentFeatures.values()){let o=Number(i.featureId),c=e.scene.features.get(o),l=s.get(i.designator);if(!c||c.bounds||!l)continue;let[d,f,h,g]=l.bbox_mm.map(Number),b=String(l.layer||"").startsWith("B."),u=[d/1e3,-g/1e3,b?n-fg:r,h/1e3,-f/1e3,b?n:r+fg];c.bounds=u,c.placeholder=!0,a.push(BE(u,o))}if(a.length)for(let i of xr(a))e.renderer.addPrimitive(i,{kind:"component",layerId:0,material:i.material,color:i.material.baseColor,opacityScale:.3,translucent:!0,placeholder:!0})}function BE([t,e,s,r,n,a],i){let o=[[[0,0,1],[[t,e,a],[r,e,a],[r,n,a],[t,n,a]]],[[0,0,-1],[[t,n,s],[r,n,s],[r,e,s],[t,e,s]]],[[1,0,0],[[r,e,s],[r,n,s],[r,n,a],[r,e,a]]],[[-1,0,0],[[t,n,s],[t,e,s],[t,e,a],[t,n,a]]],[[0,1,0],[[r,n,s],[t,n,s],[t,n,a],[r,n,a]]],[[0,-1,0],[[t,e,s],[r,e,s],[r,e,a],[t,e,a]]]],c=new Float32Array(72),l=new Float32Array(72),d=new Uint32Array(36);return o.forEach(([f,h],g)=>{h.forEach((u,m)=>{c.set(u,(g*4+m)*3),l.set(f,(g*4+m)*3)});let b=g*4;d.set([b,b+1,b+2,b,b+2,b+3],g*6)}),{position:c,normal:l,netId:new Uint32Array(24),objectFeatureId:new Uint32Array(24).fill(i),indices:d,material:RE,bounds:[t,e,s,r,n,a]}}function NE(t,e,s=E){let r=s.scene.features.get(Number(t));if(!r||!e.length)return;let n=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let a=0;a<e.length;a+=3)n[0]=Math.min(n[0],e[a]),n[1]=Math.min(n[1],e[a+1]),n[2]=Math.min(n[2],e[a+2]),n[3]=Math.max(n[3],e[a]),n[4]=Math.max(n[4],e[a+1]),n[5]=Math.max(n[5],e[a+2]);r.bounds=r.bounds?[Math.min(r.bounds[0],n[0]),Math.min(r.bounds[1],n[1]),Math.min(r.bounds[2],n[2]),Math.max(r.bounds[3],n[3]),Math.max(r.bounds[4],n[4]),Math.max(r.bounds[5],n[5])]:n}function eo(t,e=E){return Yl(t,e.scene.copperLayers)}var CE=[.55,.35,.16,.78];function Rm(t=E){return Jl(t.topology?.board?.stackup?.copper_finish)}function OE(t,e=E){return Ql(t,e.scene.copperLayers)}var PE=.25;function dr(t=E){if(!k.realisticColors||k.mode==="layer"||!k.showBoard)return 0;let e=w&&w.boards.get(t.key)===t?$g(t):k.separation;return 1-pe(e/PE,0,1)}function Di(t,e=E){let s=OE(t,e)?Rm(e):vr.copper;return Bm(eo(t,e),s,dr(e))}function Bm(t,e,s){return t.map((r,n)=>r+(e[n]-r)*s)}function FE(t,e=$e){if(e===$e&&w&&D){IS(t,e);return}if(e!==$e||!E.renderer||!D)return;if(!pr()&&xs){Bt=t,Os(e);return}let s=performance.now(),r=Math.max(0,t-Bt);if(k.workspace==="schematic"&&U){Bt=t;let h=U.visiblePages(),g=me?HE(h):[];U.setDomDetailPageIds(g.map(b=>b.id)),X.visiblePages=U.render(),me?.syncWorldPages(g,U,{activeNetUid:X.activeNetUid}),l0(),kl(r,performance.now()-s),Sl(t),Os(e);return}let n=Math.min(.05,(t-Bt)/1e3);Bt=t,D.update(n),E.renderer.resize();let a=vn();E.scene.copperRealism!==dr()&&Rn();for(let h of E.renderer.entries)h.layerOffset=a[h.layerId]||0;qE(t),ws=Dm(t);let i=WE(t);_e={layerId:0,viewport:{x:0,y:0,width:G.width,height:G.height},matrix:D.matrix(G.width,G.height,k.mode==="layer"),lod:Em(G.height,k.mode==="layer")},E.renderer.selectedOccurrence=k.selectedFeatureId||k.activeNetId?k.selectedOccurrence:-1;let o=Sn(),c=o.size>0&&!!E.analytic&&!!E.renderer.stencil&&k.mode==="3d",l=k.mode==="3d"?Lm(t,o):1/0;Fm(c?o:null),E.renderer.setInnerCopperMode(Mm(!k.showBoard||k.separation>.001||c,o.size>0));let d=k.mode==="3d"?E.visible3dLayers:km(),f={panels:[_e],activeNetId:k.activeNetId,selectedFeatureId:k.selectedFeatureId,time:t/1e3,layerOffsets:a,visibleLayers:d,showBoard:k.showBoard&&!c,showComponents:k.showComponents,showPaste:k.separation===0,componentOpacity:c?Pm:pe(1-k.separation/.1,0,1),xrayParts:c?E.xrayParts:null,boardOpacity:c?Om:o.size?.34:1-k.separation*.72,isolateNet:k.isolateNet,compareMode:k.mode==="layer",compareOffsets:ws,layerAlphas:i,visibleTileIds:k.mode==="3d"?E.visibleTileIds:null,xray:c,highlight:k.mode==="3d"&&(c||!!k.selectedFeatureId),selectionOutline:k.mode==="3d",selectedBox:k.selectedFeatureId&&E.scene.features.get(Number(k.selectedFeatureId))?.bounds||null,pingAge:l};if(xs=f,GE(t,f)){E.renderer.render(f),E.renderer.prewarmInteractive?.(),nr(),mT();for(let h of Gi)h()}_m(t),kl(r,performance.now()-s),Sl(t),Os(e)}var Nm=1e3,Cm=1e3/30,Ui=96,Om=.12,Pm=.28;function Fm(t,e=E){let s=t?[...t].sort((o,c)=>o-c).join(","):"";if(s===e.xrayKey||!e.renderer)return;e.xrayKey=s;let r=Qm(e),n=ho(e.hiddenComponentRequest||[],r).hiddenFeatureIds;if(!t){e.xrayParts=null,e.renderer.setHiddenFeatureIds(n);return}let a=o=>{let c=md(r,o,n);e.xrayParts=c.shownFeatureIds,e.renderer.setHiddenFeatureIds(c.hiddenFeatureIds)};a([]);let i=e.analytic;LE(e,t).then(o=>{e.analytic!==i||e.xrayKey!==s||a(o)}).catch(()=>{})}async function LE(t,e){let s=t.analytic;if(!s?.pack||!s.netIds)return[];let r=t.netPartCache||=new Map,n=new Set;return await Promise.all([...e].map(async a=>{let i=r.get(a);i||(i=jE(s,a),r.set(a,i));for(let o of await i)n.add(o)})),n}async function jE(t,e){let s=t.netIds,r=[];for(let a=0;a<s.length;a+=1)s[a]===e&&r.push(Promise.resolve().then(()=>t.pack.binding(a)).catch(()=>null));let n=new Set;for(let a of await Promise.all(r))a?.refdes&&a.pad_number!==void 0&&a.pad_number!==""&&n.add(String(a.refdes));return n}var DE={key:"",at:-1/0};function Lm(t,e,s=DE){let r=`${[...e].sort((n,a)=>n-a).join(",")}|${k.selectedFeatureId||0}`;return r!==s.key&&(s.key=r,s.at=r==="|0"?-1/0:t),(t-s.at)/1e3}var Ce={key:"",matrix:new Float32Array(16),tiles:null,at:0,movedAt:0,interactive:!1},xs=null,Se={canvas:null,context:null,depth:null,depthView:null,width:0,height:0},zi=new Ka(3e3),Gi=new Set,Ti={frames:0,cpuMs:0,gpuMs:0,lastTriangles:0},bg={cullTiles:!0};function UE(t,e){let s=E.renderer;Se.canvas||(Se.canvas=document.createElement("canvas"),Se.context=Se.canvas.getContext("webgpu")),!(Se.width>=t&&Se.height>=e&&Se.depth)&&(Se.width=Math.max(Se.width,t),Se.height=Math.max(Se.height,e),Se.canvas.width=Se.width,Se.canvas.height=Se.height,Se.context.configure({device:s.device,format:s.format,alphaMode:"opaque"}),Se.depth?.destroy(),Se.depth=s.device.createTexture({label:"inset-depth",size:[Se.width,Se.height],format:s.depthFormat,sampleCount:s.sampleCount,usage:GPUTextureUsage.RENDER_ATTACHMENT}),Se.depthView=Se.depth.createView())}function jm(){return!!(E.renderer&&xs&&k.workspace==="pcb")}function zE(t,e,s="inset"){if(!jm())return!1;let r=t.clientWidth,n=t.clientHeight;if(!r||!n)return!1;let a=performance.now(),i=Math.min(devicePixelRatio||1,2),o=Math.round(r*i),c=Math.round(n*i);UE(o,c);let l=Vt(E.scene.runtimeBounds),d=Sc(e,r,n,l,e.focusZ??0);zi.record(s,d,a);let f={layerId:0,viewport:{x:0,y:0,width:o,height:c},matrix:d,lod:xs.panels[0].lod},h=xs.visibleTileIds,g=E.renderer.renderInto({colorView:Se.context.getCurrentTexture().createView(),depthView:Se.depthView,width:Se.width,height:Se.height},f,{...xs,panels:[f],visibleTileIds:h,interactive:!1});return t.width!==o&&(t.width=o),t.height!==c&&(t.height=c),t.getContext("2d").drawImage(Se.canvas,0,0,o,c,0,0,o,c),Ti.frames+=1,Ti.cpuMs+=performance.now()-a,Ti.lastTriangles=g.triangles,!0}function GE(t,e){let s=e.panels[0].matrix,r=!1;for(let f=0;f<16;f+=1)if(s[f]!==Ce.matrix[f]){r=!0;break}if(r){let f=k.dragging||!!D?.inActiveMotion?.(),h=Ce.at>0&&k.mode==="3d"&&!e.compareMode&&(f||Ce.interactive&&t-Ce.movedAt<Ui);return e.interactive=h,Ce.matrix.set(s),Ce.key="",Ce.at=t,f&&(Ce.movedAt=t),Ce.interactive=h,!0}let n=[G.width,G.height,E.renderer.version,E.renderer.selectedOccurrence,k.workspace,k.mode,e.activeNetId,e.selectedFeatureId,e.showBoard,e.showComponents,e.showPaste,e.componentOpacity,e.boardOpacity,e.isolateNet,E.scene.layerZOffsetSignature,[...e.visibleLayers].join(","),[...e.compareOffsets].map(([f,h])=>`${f}:${h}`).join(";"),e.layerAlphas?[...e.layerAlphas].join(";"):""].join("|"),a=!!(e.activeNetId||E.renderer.emphasizedNetIds.size),o=(e.highlight?e.pingAge<va||!e.xray&&a:!!(a||e.selectedFeatureId))&&t-Ce.at>=Cm,c=Ce.interactive&&t-Ce.movedAt>=Ui;if(!(c||o||n!==Ce.key||!KE(e.visibleTileIds,Ce.tiles)||t-Ce.at>Nm))return!1;let d=Ce.interactive&&!c&&k.mode==="3d"&&!e.compareMode;return e.interactive=d,Ce.interactive=d,Ce.key=n,Ce.tiles=e.visibleTileIds,Ce.at=t,!0}function KE(t,e){if(!t||!e)return t===e;if(t.size!==e.size)return!1;for(let s of t)if(!e.has(s))return!1;return!0}function VE(t){if(!U||!t)return{widthPx:0,heightPx:0,sourcePxPerMm:0,area:0};let e=U.pagePixelWidth(t),s=t.heightMm/Math.max(1e-6,U.scale),r=U.pageSourcePixelsPerMm(t);return{widthPx:e,heightPx:s,sourcePxPerMm:r,area:e*s}}function HE(t){if(!me||!U)return[];let e=t||[],s=Math.max(1,tt.clientWidth*tt.clientHeight);return e.map(a=>({page:a,...VE(a)})).filter(a=>a.widthPx>=760&&a.heightPx>=520&&a.area>=s*.36&&a.sourcePxPerMm>=1.25).sort((a,i)=>i.area-a.area).slice(0,1).map(a=>a.page)}function vn(t=E){let e=Ms(t),s=Math.hypot((e[3]-e[0])*1e3,(e[4]-e[1])*1e3),r=k.separation*k.separation*pe(s*.12,8,25)/1e3,n=`${k.separation}:${r}:${t.scene.copperLayers.length}`;if(t.scene.layerZOffsetSignature===n)return t.scene.layerZOffsets;let a=t.scene.layerZOffsets;a.fill(0);let i=(t.scene.copperLayers.length-1)/2;return t.scene.copperLayers.forEach((o,c)=>{a[Number(o.id)]=(i-c)*r}),t.scene.layerZOffsetSignature=n,a}function Dm(t){if(k.mode!=="layer")return We.key="3d",We.current.clear(),new Map;let e=E.scene.copperLayers.filter(m=>E.compareLayers.has(Number(m.id))),s=Math.max(1,e.length),r=G.width/Math.max(1,G.height),n=1;s===2?n=r>=1?2:1:s===3||s===4?n=2:s>4&&(n=Math.ceil(Math.sqrt(s*r)));let a=Math.ceil(s/n),i=Ms(),o=i[3]-i[0],c=i[4]-i[1],l=o*1.18,d=c*1.22,f=e.map((m,p)=>{let y=p%n,v=Math.floor(p/n);return{layer:m,layerId:Number(m.id),column:y,row:v,offset:[(y-(n-1)/2)*l,((a-1)/2-v)*d,0]}}),h=`${n}x${a}:${f.map(m=>m.layerId).join(",")}`;if(h!==We.key){We.key=h,We.started=t,We.from=new Map(We.current);let m=n*o+(n-1)*(l-o),p=a*c+(a-1)*(d-c);D.targetFocus=[(i[0]+i[3])/2,(i[1]+i[4])/2,(i[2]+i[5])/2],D.targetOrthoScale=Math.max(p,m/r)*1.08}let g=pe((t-We.started)/420,0,1),b=1-Math.pow(1-g,3),u=new Map;for(let m of f){let p=We.from.get(m.layerId)||[0,0,0],y=m.offset.map((v,x)=>p[x]+(v-p[x])*b);u.set(m.layerId,y),We.current.set(m.layerId,y)}if(de.phase==="reveal")for(let m of de.previous)u.has(Number(m))||u.set(Number(m),de.previousOffsets.get(Number(m))||[0,0,0]);for(let m of[...We.current.keys()])f.some(p=>p.layerId===m)||We.current.delete(m);return u}function In(t){let e=new Set([...t].map(Number));if(!(gg(e,E.desiredCompareLayers)&&de.phase!=="idle")){if(E.desiredCompareLayers=e,gg(e,E.compareLayers)){de.phase="idle",de.previous.clear(),de.target.clear();return}de.phase="preload",de.previous=new Set(E.compareLayers),de.target=new Set(e),de.previousOffsets=new Map(We.current),de.started=performance.now()}}function Ul({snap:t=!0}={}){k.mode="layer";let e=AE();E.desiredCompareLayers=new Set(e),!E.compareLayers.size&&e.size&&(E.compareLayers=new Set(e)),de.phase="idle",de.previous.clear(),de.target.clear(),We.key="",D.setAxis("z",!1),E.renderer?.resize(),ws=Dm(performance.now()),t&&D.snap()}function qE(t){if(!(k.mode!=="layer"||de.phase==="idle")){if(de.phase==="preload"){de.phase="reveal",de.started=t,de.previousOffsets=new Map(We.current),E.compareLayers=new Set(de.target),We.key="";return}de.phase==="reveal"&&t-de.started>=kg&&(E.compareLayers=new Set(de.target),de.phase="idle",de.previous.clear(),de.target.clear(),de.previousOffsets.clear())}}function WE(t){if(k.mode!=="layer"||de.phase!=="reveal")return null;let e=pe((t-de.started)/kg,0,1),s=e*e*(3-2*e),r=new Map;for(let n of de.previous)r.set(Number(n),de.target.has(Number(n))?1:1-s);for(let n of de.target)r.set(Number(n),de.previous.has(Number(n))?1:s);return r}function gg(t,e){if(t.size!==e.size)return!1;for(let s of t)if(!e.has(s))return!1;return!0}function zl(){if(k.workspace==="schematic"){$E();return}if(k.workspace==="bom"){XE();return}if(k.workspace==="stackup")return;qi.textContent=E.viewerReadiness.stage==="semantic-ready"?"Semantic GLTF A0":"Prism staged 3D",Wi.textContent="Layers",Xi.textContent="Visibility and compare",fe('[data-panel="search"] .section-heading span').textContent="Nets, components and pins",fe('[data-panel="view"] .section-heading span').textContent="Camera and stackup";let t=`
    <div class="mode-toolbar">
      <button data-mode="layer">PCB</button>
      <button data-mode="3d">3D</button>
    </div>`;ar&&(ar.innerHTML=t),kt.innerHTML=`
    ${ar?"":t}
    <div class="layer-presets">
      <button data-preset="all">All</button><button data-preset="none">None</button>
      <button data-preset="outer">Outer</button><button data-preset="inner">Inner</button>
    </div>
    <div class="layer-list"></div>`,Ke.innerHTML=`
    <label class="control-field"><span>Search</span>
      <input id="entity-search" class="layer-select" type="search" placeholder="Net, component or pin">
      <div id="search-results" class="search-results"></div>
    </label>
    <div class="quick-actions">
      <button id="frame-selection">Frame</button>
      <button id="show-net-layers">Net layers</button>
      <button id="isolate-net" aria-keyshortcuts="I" title="Toggle isolated net view (I)">Isolate</button>
      <button id="clear-selection">Clear</button>
    </div>`,Xe.innerHTML=`
    <div class="toggle-list">
      <label class="toggle-row"><input id="show-board" type="checkbox"><span>Board substrate</span></label>
      <label class="toggle-row"><input id="show-components" type="checkbox"><span>Components</span></label>
    </div>
    <label class="control-field range-field"><span>Stackup separation</span>
      <input id="separation" type="range" min="0" max="1" step="0.002">
    </label>
    <label class="control-field range-field"><span>Pan &amp; orbit sensitivity</span>
      <input id="navigation-sensitivity" type="range" min="0.2" max="2" step="0.05">
    </label>`,Qe(),aT()}function XE(){qi.textContent="BoM A0",Wi.textContent="Bill of Materials",Xi.textContent="Grouped procurement view",fe('[data-panel="search"] .section-heading span').textContent="Search inside the BoM table",fe('[data-panel="view"] .section-heading span').textContent="BoM actions";let t=St?.payload?.counts||{};kt.innerHTML=`
    <div class="selection-properties">
      <div class="selection-property"><small>Rows</small><strong>${t.rows||0}</strong></div>
      <div class="selection-property"><small>Components</small><strong>${t.components||0}</strong></div>
      <div class="selection-property"><small>DNP</small><strong>${t.dnpComponents||0}</strong></div>
    </div>
    <div class="selection-section">
      <span class="selection-section-title">Columns</span>
      <div class="selection-empty">Primary procurement and thermal columns are shown first. Additional symbol and footprint metadata is available in the row detail panel.</div>
    </div>`,Ke.innerHTML=`
    <div class="selection-empty">Use the BoM search box in the main view. Reference chips update the shared PCB and schematic selection without changing workspaces.</div>
    <div class="quick-actions">
      <button id="clear-selection">Clear</button>
    </div>`,Xe.innerHTML=`
    <div class="selection-section">
      <span class="selection-section-title">Cross-probing</span>
      <div class="selection-table">
        <div class="selection-row"><span><strong>PCB/Schematic</strong></span><span>Select component</span><span>Highlights matching BoM row</span></div>
        <div class="selection-row"><span><strong>BoM reference</strong></span><span>Click chip</span><span>Holds component selection for PCB and schematic</span></div>
      </div>
    </div>`,Ke.querySelector("#clear-selection")?.addEventListener("click",st)}function $E(){qi.textContent=me?"Schematic SVG DOM":X.manifest?.schema==="prism.schematic_vector_a0"?"Schematic Vector A0":"Schematic World A0",Wi.textContent="Pages",Xi.textContent=`${X.pages.length} hierarchy instances`,fe('[data-panel="search"] .section-heading span').textContent="Pages, nets and components",fe('[data-panel="view"] .section-heading span').textContent="World navigation",kt.innerHTML=`
    <div class="layer-presets">
      <button data-page-action="world">Fit world</button>
      <button data-page-action="parent">Parent</button>
      <button data-page-action="previous">Previous</button>
      <button data-page-action="next">Next</button>
    </div>
    <div class="page-list">${X.pages.map(t=>`
      <button class="page-row ${t.id===k.selectedPageId?"active":""}" data-page="${t.id}">
        <span>${t.sheetNumber}</span>
        <strong>${V(t.name)}</strong>
        <small>L${t.depth}</small>
      </button>`).join("")}</div>`,Ke.innerHTML=`
    <label class="control-field"><span>Search</span>
      <input id="entity-search" class="layer-select" type="search" placeholder="Page, net or component">
      <div id="search-results" class="search-results"></div>
    </label>
    <div class="quick-actions">
      <button id="frame-selection">Frame</button>
      <button id="clear-selection">Clear</button>
    </div>`,Xe.innerHTML=`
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
    </div>`,kt.querySelectorAll("[data-page]").forEach(t=>{t.addEventListener("click",()=>Kt(t.dataset.page,!0))}),kt.querySelectorAll("[data-page-action]").forEach(t=>{t.addEventListener("click",()=>Ai(t.dataset.pageAction))}),Ke.querySelector("#entity-search").addEventListener("input",t=>{JE(t.target.value)}),Ke.querySelector("#frame-selection").addEventListener("click",Gm),Ke.querySelector("#clear-selection").addEventListener("click",_n),Xe.querySelector("#show-hierarchy").checked=U?.showHierarchy??!0,Xe.querySelector("#show-hierarchy").addEventListener("change",t=>{U.showHierarchy=t.target.checked})}function Kt(t,e){let s=X.byId.get(t);!s||!U||(k.selectedPageId=s.id,k.selectedSchematicFeature=null,U.selectedPageId=s.id,U.selectedFeatureId=0,Ct.textContent=JSON.stringify(s,null,2),e&&U.framePage(s),kt.querySelectorAll("[data-page]").forEach(r=>{r.classList.toggle("active",r.dataset.page===s.id)}))}function Ai(t){if(!U)return;if(t==="world"){U.frameWorld();return}let e=Math.max(0,X.pages.findIndex(r=>r.id===k.selectedPageId)),s=null;t==="previous"?s=X.pages[(e-1+X.pages.length)%X.pages.length]:t==="next"?s=X.pages[(e+1)%X.pages.length]:t==="parent"&&(s=X.byId.get(X.pages[e]?.parentId)),s&&Kt(s.id,!0)}function YE(t){if(!t||!U)return;if(_n(),t.kind==="page"&&t.pageId){Kt(t.pageId,!0);return}if(t.kind!=="sheet")return;let e=X.pages.find(a=>a.sheetInstancePath===t.sheetInstancePath)||X.byId.get(k.selectedPageId),s=String(t.sheetFile||t.feature?.sheet_file||"").replace(/\\/g,"/"),r=String(t.sheetName||t.feature?.sheet_name||t.feature?.objectId||""),n=X.pages.find(a=>{if(e&&a.parentId&&a.parentId!==e.id)return!1;let i=String(a.sourcePath||"").replace(/\\/g,"/");return s&&i.endsWith(s)||r&&a.name===r})||X.pages.find(a=>{let i=String(a.sourcePath||"").replace(/\\/g,"/");return s&&i.endsWith(s)||r&&a.name===r});n&&Kt(n.id,!0)}function JE(t){let e=Ke.querySelector("#search-results"),s=t.trim().toLowerCase();if(!s){e.innerHTML="";return}let r=X.pages.filter(a=>`${a.name} ${a.sheetPath}`.toLowerCase().includes(s)).slice(0,8),n=E.scene.nets.filter(a=>String(a.name).toLowerCase().includes(s)).slice(0,8);e.innerHTML=[...r.map(a=>`<button data-page="${a.id}"><b>${V(a.name)}</b><span>Page ${a.sheetNumber}</span></button>`),...n.map(a=>`<button data-schematic-net="${a.id}"><b>${V(a.name)}</b><span>${(X.manifest.netToPages?.[a.uid]||[]).length} pages</span></button>`)].join(""),e.querySelectorAll("[data-page]").forEach(a=>{a.addEventListener("click",()=>Kt(a.dataset.page,!0))}),e.querySelectorAll("[data-schematic-net]").forEach(a=>{a.addEventListener("click",()=>Um(Number(a.dataset.schematicNet),!0))})}function Um(t,e){let s=E.scene.nets.find(n=>Number(n.id)===t);if(!s||!U)return;k.activeNetId=t,k.selectedFeatureId=0,k.selectedSchematicFeature=null,U.selectedFeatureId=0,U.selectedFeatureKey="",U.selectedSourceId="",X.activeNetUid=s.uid,U.activeNetUid=s.uid,me?.setHighlightedNet(s.uid),Ct.textContent=JSON.stringify(s,null,2),gt();let r=X.manifest.netToPages?.[s.uid]||[];e&&r.length&&Kt(r[0],!0)}function zm(t,e=null){let s=E.scene.nets.find(r=>r.uid===t);s&&(k.activeNetId=Number(s.id),X.activeNetUid=s.uid,U&&(U.activeNetUid=s.uid,U.selectedFeatureId=Number(e?.feature?.id||e?.featureId||0),U.selectedFeatureKey=e?.feature?.stableKey||e?.featureKey||"",U.selectedSourceId=e?.feature?.sourceId||e?.sourceId||""),me?.setHighlightedNet(s.uid),e&&(k.selectedSchematicFeature={...e,pageId:k.selectedPageId}),Ct.textContent=JSON.stringify(e?{...e,net:s}:s,null,2),gt())}function _n(){k.activeNetId=0,k.selectedFeatureId=0,k.selectedSchematicFeature=null,X.activeNetUid="",U&&(U.activeNetUid="",U.selectedFeatureId=0,U.selectedFeatureKey="",U.selectedSourceId=""),me?.setSelection(null),me?.setHighlightedNet(""),Ct.textContent="No object selected",gt()}function Gm(){let t=X.byId.get(k.selectedPageId);t?U.framePage(t):U.frameWorld()}function QE(t){k.selectedPageId=t.sheetInstancePath&&X.pages.find(r=>r.sheetInstancePath===t.sheetInstancePath)?.id||k.selectedPageId,k.selectedFeatureId=0,k.selectedSchematicFeature={...t,pageId:k.selectedPageId},t.anchor&&(k.selectionAnchor=t.anchor),U&&(U.selectedPageId=k.selectedPageId,U.selectedFeatureId=Number(t.feature?.id||0));let e=t.netUid?E.scene.nets.find(r=>r.uid===t.netUid):null,s=t.reference?E.scene.componentFeatures.get(t.reference):null;s&&(k.selectedFeatureId=Number(s.featureId||0),St?.setSelectionByReference(t.reference,{scroll:k.workspace==="bom"})),Ct.textContent=JSON.stringify({...t,net:e,component:s},null,2),gt()}function ZE(t){let{page:e,feature:s}=t;if(!s){k.selectedSchematicFeature=null,U.selectedFeatureId=0,Kt(e.id,!1),gt();return}let r=Number(s.id||0);if(k.selectedPageId=e.id,U.selectedPageId=e.id,U.selectedFeatureId=r,k.selectedSchematicFeature={...s,pageId:e.id},k.selectionAnchor=null,s.netUid){let n=E.scene.nets.find(a=>a.uid===s.netUid);if(n){Um(Number(n.id),!1),k.selectedSchematicFeature={...s,pageId:e.id},U.selectedFeatureId=r;return}}if(s.reference){let n=E.scene.componentFeatures.get(s.reference);if(n){Ls(Number(n.featureId),!1),k.selectedSchematicFeature={...s,pageId:e.id},U.selectedFeatureId=r;return}}k.activeNetId=0,k.selectedFeatureId=0,U.activeNetUid="",Ct.textContent=JSON.stringify({page:e.name,...s},null,2),gt()}function Fs(){let t=k.isolateNet,e=Ke?.querySelector?.("#isolate-net");e?.classList.toggle("active",t),e?.setAttribute("aria-pressed",String(t));let s=we?.querySelector?.("[data-action=isolate]");s?.classList.toggle("active",t),s?.setAttribute("aria-pressed",String(t));let r=Xe?.querySelector?.("#show-board");r&&(r.checked=k.showBoard);let n=Xe?.querySelector?.("#show-components");n&&(n.checked=k.showComponents),Et()}function eT(){let t=new Set;for(let e of Sn())for(let s of Gl(e))t.add(s);return t}function Gl(t,e=E){let s=new Set,r=e.scene.nets.find(a=>Number(a.id)===Number(t)),n=new Set(e.scene.copperLayers.map(a=>Number(a.id)));for(let a of Object.keys(r?.layerBoundsMm||{})){let i=Number(a);n.has(i)&&s.add(i)}if(!s.size){let a=new Map(e.scene.copperLayers.map(i=>[i.name,Number(i.id)]));for(let i of r?.metrics?.layers||[]){let o=a.get(i);o!=null&&s.add(o)}}return s}function ur(){if(w){for(let e of Je())Yi(e);return}let t=eT();t.size&&(E.visible3dLayers=new Set(t),k.mode==="layer"?In(t):(E.compareLayers=new Set(t),E.desiredCompareLayers=new Set(t)))}function yr(t){let e=!!(t&&mr()),s=k.isolateNet;if(e&&!k.isolateNet&&!w&&(E.preIsolation3dLayers=new Set(E.visible3dLayers),E.preIsolationCompareLayers=new Set(E.desiredCompareLayers.size?E.desiredCompareLayers:E.compareLayers)),k.isolateNet=e,w)ur();else if(k.isolateNet)ur();else if(E.preIsolation3dLayers||E.preIsolationCompareLayers){if(E.preIsolation3dLayers&&(E.visible3dLayers=new Set(E.preIsolation3dLayers)),E.preIsolationCompareLayers){let r=new Set(E.preIsolationCompareLayers);k.mode==="layer"?In(r):(E.compareLayers=r,E.desiredCompareLayers=new Set(r))}E.preIsolation3dLayers=null,E.preIsolationCompareLayers=null}Md(k,s,e),Fs(),Qe()}function Qe(){(ar||kt).querySelectorAll("[data-mode]").forEach(r=>{let n=r.dataset.mode===k.mode;r.classList.toggle("active",n),r.setAttribute("aria-pressed",String(n))}),Xe.querySelector("#show-board").checked=k.showBoard,Xe.querySelector("#show-components").checked=k.showComponents,Xe.querySelector("#separation").value=k.separation;let t=Xe.querySelector("#navigation-sensitivity");t&&(t.value=k.navigationSensitivity);let e=kt.querySelector(".layer-list"),s=k.mode==="3d"?E.visible3dLayers:E.desiredCompareLayers;e.innerHTML=E.scene.copperLayers.map((r,n)=>`
    <label class="layer-row">
      <input type="checkbox" data-layer="${r.id}" ${s.has(Number(r.id))?"checked":""}>
      <span class="swatch" style="background:${so(eo(r))}"></span>
      <span>${V(r.name)}</span><small>${n+1}</small>
    </label>`).join(""),e.querySelectorAll("[data-layer]").forEach(r=>r.addEventListener("change",()=>{Vm(Number(r.dataset.layer),r.checked)})),Fs()}function Km(t){t==="layer"?Ul():(k.mode="3d",D.frame(Ms()),D.snap(),E.visibleTileIds=new Set),Qe()}function Vm(t,e,s=null){if(w){let r=Number(t);_l(s==null?null:[s],n=>e?n.delete(r):n.add(r));return}if(k.mode==="3d")e?E.visible3dLayers.add(t):E.visible3dLayers.delete(t),E.renderer?.invalidate?.();else{let r=new Set(E.desiredCompareLayers);e?r.add(t):r.delete(t),In(r)}Qe()}function Hm(t,e=null){if(w){_l(e==null?null:[e],(r,n)=>{let a=n?.scene.copperLayers||[];r.clear(),a.forEach((i,o)=>{t==="all"||t==="outer"&&(o===0||o===a.length-1)||t==="inner"&&o>0&&o<a.length-1||r.add(Number(i.id))})});return}let s=k.mode==="3d"?E.visible3dLayers:new Set;s.clear();for(let[r,n]of E.scene.copperLayers.entries())(t==="all"||t==="outer"&&(r===0||r===E.scene.copperLayers.length-1)||t==="inner"&&r>0&&r<E.scene.copperLayers.length-1)&&s.add(Number(n.id));k.mode==="3d"?E.renderer?.invalidate?.():In(s),Qe()}function qm(t){kd(k,t,()=>yr(!1)),Fs()}function Wm(t){k.showComponents=!!t,k.savedShowComponents=k.showComponents,Fs()}function tT(t){k.showPlaceholders=!!t;for(let e of w?Je():[E])e.renderer?.setPlaceholdersVisible(k.showPlaceholders);Et()}function sT(){let t=new Set((E.scene?.layers||[]).map(r=>String(r.name))),e=new Set(k.hiddenBoardLayers),s=r=>{let n=(E.renderer?.entries||[]).find(i=>i.kind==="board"&&i.boardRole===r),a=n?.color||n?.material?.baseColor;return a?so(a):bS[r]};return pS.filter(r=>!t.size||t.has(r.name)).map(r=>({...r,color:s(r.role),visible:!e.has(`${r.role}:${r.side}`)}))}function rT(t,e,s){let r=`${t}:${e}`,n=new Set(k.hiddenBoardLayers);s?n.delete(r):n.add(r),k.hiddenBoardLayers=[...n];for(let a of w?Je():[E])a.renderer?.setHiddenBoardLayers(k.hiddenBoardLayers);Et()}function nT(t){k.realisticColors=!!t;for(let e of w?Je():[E])Rn(e);Et()}function Rn(t=E){if(!t.renderer)return;let e=new Map(t.scene.layers.map(s=>[Number(s.id),s]));for(let s of t.renderer.entries)s.kind==="copper"&&(s.color=Di(e.get(Number(s.layerId)),t));t.renderer.copperColors=new Map([...e].map(([s,r])=>[s,Di(r,t)])),t.renderer.invalidate?.(),t.renderer.setBarrelColor(Bm(CE,[...Rm(t).slice(0,3),.78],dr(t))),t.scene.copperRealism=dr(t)}function Xm(t,e=null){if(w){DS(pe(Number(t)||0,0,1),e);return}k.separation=pe(Number(t)||0,0,1),Et()}function $m(t){let e=Fn(t);k.navigationSensitivity=e,D?.setNavigationSensitivity(e),mS(e);let s=Xe?.querySelector("#navigation-sensitivity");s&&(s.value=e),Et()}function aT(){(ar||kt).querySelectorAll("[data-mode]").forEach(e=>e.addEventListener("click",()=>{Km(e.dataset.mode)})),kt.querySelectorAll("[data-preset]").forEach(e=>e.addEventListener("click",()=>{Hm(e.dataset.preset)})),Xe.querySelector("#show-board").addEventListener("change",e=>{qm(e.target.checked)}),Xe.querySelector("#show-components").addEventListener("change",e=>{Wm(e.target.checked)}),Xe.querySelector("#separation").addEventListener("input",e=>{Xm(e.target.value)}),Xe.querySelector("#navigation-sensitivity")?.addEventListener("input",e=>{$m(e.target.value)}),Ke.querySelector("#clear-selection").addEventListener("click",st),Ke.querySelector("#isolate-net").addEventListener("click",()=>{yr(!k.isolateNet)}),Ke.querySelector("#frame-selection").addEventListener("click",Xl),Ke.querySelector("#show-net-layers").addEventListener("click",Kl);let t=Ke.querySelector("#entity-search");t.addEventListener("input",()=>Jm(t.value))}function Ym(){Cs(".rail-tab").forEach(t=>t.addEventListener("click",()=>{let e=t.dataset.tab,s=k.activeTab===e&&!Gt.classList.contains("panel-collapsed");k.activeTab=e,Gt.classList.toggle("panel-collapsed",s),Cs(".rail-tab").forEach(r=>{r.classList.toggle("active",!s&&r.dataset.tab===e)}),Cs(".tab-panel").forEach(r=>{r.classList.toggle("active",!s&&r.dataset.panel===e)})}))}function Kl(){if(w){FS();return}let t=E.scene.nets.find(r=>Number(r.id)===k.activeNetId);if(!t)return;let e=new Set(t.metrics?.layers||[]),s=k.mode==="3d"?E.visible3dLayers:new Set;s.clear();for(let r of E.scene.copperLayers)e.has(r.name)&&s.add(Number(r.id));k.mode==="3d"?E.renderer?.invalidate?.():In(s),Qe()}function Jm(t){let e=Ke.querySelector("#search-results"),s=t.trim().toLowerCase();if(!s){e.innerHTML="";return}let r=E.scene.nets.filter(a=>String(a.name).toLowerCase().includes(s)).slice(0,8),n=[...E.scene.componentFeatures.values()].filter(a=>!E.hiddenComponents.has(String(a.designator||""))&&`${a.designator} ${a.value} ${a.footprint}`.toLowerCase().includes(s)).slice(0,6);e.innerHTML=[...r.map(a=>`<button data-net="${a.id}"><b>${V(a.name)}</b><span>${V(a.netClass||"")}</span></button>`),...n.map(a=>`<button data-feature="${a.featureId}"><b>${V(a.designator)}</b><span>${V(a.value)}</span></button>`)].join(""),e.querySelectorAll("[data-net]").forEach(a=>{a.addEventListener("click",()=>Vl(Number(a.dataset.net),!0))}),e.querySelectorAll("[data-feature]").forEach(a=>{a.addEventListener("click",()=>Ls(Number(a.dataset.feature),!0))})}function Vl(t,e){e&&(k.selectionAnchor=null),k.activeNetId=t,k.selectedFeatureId=0;let s=E.scene.nets.find(r=>Number(r.id)===t);k.workspace==="schematic"&&s&&U&&(X.activeNetUid=s.uid,U.activeNetUid=s.uid),jl(),Ct.textContent=JSON.stringify(s||{},null,2),gt(),k.isolateNet&&ur(),e&&s?.boundsMm&&D.frame(ql(Ll(Ds(s.boundsMm)))),Zi(gm(s))}function Ls(t,e=!1){let s=E.scene.features.get(t);if(s?.kind==="component"&&jn(fr(s),E.hiddenComponents))return;e&&(k.selectionAnchor=null),k.selectedFeatureId=t,k.activeNetId=Number(s?.netId||0);let r=fr(s);r&&St?.setSelectionByReference(r,{scroll:k.workspace==="bom"});let n=mm(s);n?.kind==="net"||n?.kind==="terminal"&&k.activeNetId?jl():ym(),Ct.textContent=s?JSON.stringify(s,null,2):"No object selected",gt(),k.isolateNet&&k.activeNetId&&ur(),e&&s?.bounds&&Wl(s),Zi(n)}function Hl(t,e=!1){if(jn(t,E.hiddenComponents))return;let s=E.scene.componentFeatures.get(t);if(St?.setSelectionByReference(t,{scroll:k.workspace==="bom"}),!s?.featureId)return;ym(),Ls(Number(s.featureId),!1);let r=iT(t);if(r){let{page:n,feature:a}=r;k.selectedPageId=n.id,k.selectedSchematicFeature={...a,pageId:n.id},U&&(U.selectedPageId=n.id,U.selectedFeatureId=Number(a.id||0)),me?.setSelection?.({kind:"component",featureKey:a.stableKey||"",sheetInstancePath:a.sheetInstancePath||n.sheetInstancePath||"",sourceId:a.sourceId||a.uuid||"",reference:t,feature:a,pageId:n.id}),e&&k.workspace==="schematic"&&(Kt(n.id,!0),me?.frameSelection?.())}if(e&&k.workspace==="pcb"){let n=E.scene.features.get(Number(s.featureId));n?.bounds&&Wl(n,!0)}gt()}function fr(t){return t?.designator||t?.reference||t?.componentDesignator||""}function Qm(t=E){return gd(t.scene.manifest?.components||[],t.scene.componentModelCounts)}function Zm(t){E.hiddenComponentRequest=t;let e=ho(t,Qm());E.hiddenComponents=e.hiddenReferences,E.renderer?.setHiddenFeatureIds(e.hiddenFeatureIds),E.xrayKey=null,e.ambiguous.length&&console.warn(`[prism-semantic-viewer] keeping ambiguous components visible: ${e.ambiguous.join(", ")}`),e.unknown.length&&console.warn(`[prism-semantic-viewer] ignoring unknown components: ${e.unknown.join(", ")}`);let s=fr(E.scene.features.get(k.selectedFeatureId));jn(s,E.hiddenComponents)&&st();let r=Ke.querySelector("input");return r?.value&&Jm(r.value),e}function ql(t,e=[...ws.keys()]){if(k.mode!=="layer"||!t)return t;let s=[];for(let r of e){let n=ws.get(Number(r));n&&s.push([t[0]+n[0],t[1]+n[1],0,t[3]+n[0],t[4]+n[1],0])}return s.length?ks(s):t}function Wl(t,e=!1){if(!t?.bounds)return;let s=Ll(t.bounds),r=e||t.kind==="component"||!!fr(t);if(k.mode==="layer"){let n=E.scene.copperLayers,a=(s[2]+s[5])*.5<0?n[n.length-1]:n[0];D.frame(ql(s,r&&a?[Number(a.id)]:void 0));return}if(r){let a=(s[2]+s[5])*.5<0,i=D.isBelow();a!==i&&D.setAxis("z",a)}D.frame(s)}function iT(t){if(!t||!U?.featuresByPage)return null;let e=X.byId.get(k.selectedPageId),s=[...e?[e]:[],...(X.pages||[]).filter(n=>n.id!==e?.id)],r=n=>{let a=String(n.kind||"").toLowerCase();return a==="component"||a==="symbol_body"||a==="symbol_instance"?0:a==="symbol_reference"?1:a.startsWith("pin")?2:3};for(let n of s){let a=(U.featuresByPage[n.id]||[]).filter(i=>String(i.reference||i.designator||i.componentDesignator||"")===t).sort((i,o)=>r(i)-r(o));if(a.length)return{page:n,feature:a[0]}}return null}function st(){k.activeNetId=0,k.selectedFeatureId=0,k.selectedSchematicFeature=null,k.selectionAnchor=null;let t=mr(),e=k.isolateNet;t?e&&ur():(e&&yr(!1),vm()),X.activeNetUid="",U&&(U.activeNetUid=""),me?.setSelection(null),me?.setHighlightedNet(""),Ct.textContent="No object selected",St?.clearSelection?.(),gt(),Zi(null)}function e0(){st(),w&&(w.bodyKey=null,w.standInKey=null,w.boardSelected=!1,br())}function Ii(t){return`<div class="selection-properties">${t.map(([e,s])=>`
    <div class="selection-property">
      <small>${V(e)}</small>
      <strong title="${V(String(s))}">${V(String(s))}</strong>
    </div>`).join("")}</div>`}function Ki(t,e,s){return`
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
      <div class="selection-card-title"><small>${V(t)}</small><strong>${V(e)}</strong></div>
      <button class="selection-card-close" type="button" aria-label="Clear selection">&times;</button>
    </div>`}function oT(t){let s=(E.topology.net_details?.[t.uid]||{}).terminals||[],r=t.metrics||{},n=Number(r.traceLengthMm||0).toFixed(2),a=r.objectCounts?.via||0,i=s.length,c=/^(VCC|VDD|GND|3V3|5V|12V|VIN|POWER)/i.test(t.name)?"#10b981":"#8b5cf6",l=t.netClass||"Default",d=s.length?s.map(f=>`
      <div class="selection-row pin-row-interactive" data-ref="${V(f.designator)}" data-pin="${V(f.pin)}">
        <span class="refdes-col"><strong>${V(f.designator)}</strong></span>
        <span class="pin-col">Pin ${V(f.pin)}</span>
        <span class="val-col" title="${V(f.value||"")}">${V(f.value||"-")}</span>
      </div>`).join(""):'<div class="selection-empty">No connected pin metadata is available.</div>';return`
    ${Ki("Net",t.name,c)}
    <div class="selection-net-dashboard">
      <div class="net-metric-grid">
        <div class="metric-card">
          <small>Length</small>
          <strong>${n} <span class="unit">mm</span></strong>
        </div>
        <div class="metric-card">
          <small>Vias</small>
          <strong>${a}</strong>
        </div>
        <div class="metric-card">
          <small>Pins</small>
          <strong>${i}</strong>
        </div>
        <div class="metric-card">
          <small>Class</small>
          <strong title="${V(l)}">${V(l)}</strong>
        </div>
      </div>
      
      <div class="selection-section">
        <span class="selection-section-title">Layers</span>
        <div class="net-layers-badges">
          ${(r.layers||[]).length?r.layers.map(f=>`<span class="layer-badge">${V(f)}</span>`).join(""):'<span class="layer-badge unknown">None</span>'}
        </div>
      </div>

      <div class="selection-section">
        <span class="selection-section-title">Connected Pins</span>
        <div class="selection-table compact-scroll" style="max-height: 120px;">
          ${d}
        </div>
      </div>
    </div>`}function cT(t,e=null){let s=Tl(t.designator),r=s?s.value:t.value||"Not specified",n=s?s.footprint:t.footprint||"Not specified",a=s?.parameters||{},i=a.Manufacturer||a.Mfr||"",o=a["Manufacturer Part Number"]||a.MPN||a["Part Number"]||"",c=a.kicad_dnp==="true"||a.DNP==="true"||a.kicad_in_bom==="false",l="";(i||o)&&(l=`
      <div class="selection-section">
        <span class="selection-section-title">Component details</span>
        <div class="selection-table">
          <div class="selection-row">
            <span><strong>Manufacturer</strong></span>
            <span title="${V(i)}">${V(i||"-")}</span>
          </div>
          <div class="selection-row">
            <span><strong>Part Number</strong></span>
            <span title="${V(o)}">${V(o||"-")}</span>
          </div>
        </div>
      </div>`);let d="";return e&&(d=`
      <div class="selection-section">
        <span class="selection-section-title">Selected Pin</span>
        <div class="selection-table">
          <div class="selection-row">
            <span><strong>Pin</strong></span>
            <span>Pin ${V(e.pinNumber||e.pin||"")}</span>
            <span title="${V(e.pinName||"")}">${V(e.pinName||"No name")}</span>
          </div>
          <div class="selection-row">
            <span><strong>Net</strong></span>
            <span class="net-ref-interactive" data-net-name="${V(e.netName||"")}">${V(e.netName||"Not connected")}</span>
          </div>
        </div>
      </div>`),`
    ${Ki("Component",t.designator||"Unknown","#3b82f6")}
    <div class="selection-component-dashboard">
      ${c?'<div class="dnp-banner" style="background:#b45309;color:#fff;font-size:9px;font-weight:750;text-align:center;padding:3px;margin-bottom:8px;border-radius:2px;text-transform:uppercase;letter-spacing:0.05em;">DNP (Do Not Populate)</div>':""}
      ${Ii([["Value",r],["Footprint",n.split(":").pop()||n]])}
      ${l}
      ${d}
    </div>`}function lT(t,e){let s=String(t.kind||"").toLowerCase(),r=s.startsWith("pin");if(s==="component"||s.includes("symbol"))return`
      ${Ki("Component",t.reference||t.componentDesignator||"Unknown","#3b82f6")}
      ${Ii([["Value",t.value||t.componentValue||"Not specified"],["Footprint",t.componentFootprint||t.footprint||"Not specified"],["Library",t.libraryRef||"Not specified"],["UID",t.componentUid||t.uuid||t.sourceId||"Not resolved"]])}
      <div class="selection-section">
        <span class="selection-section-title">Schematic placement</span>
        ${Ii([["Page",e?.name||"Unknown"],["Sheet",t.sheetInstancePath||"/"]])}
      </div>`;let a=r?[["Symbol",t.reference||t.designator||"Unknown"],["Value",t.value||t.componentValue||"Not specified"],["Pin",`${t.pinNumber||"-"}${t.pinName?` ${t.pinName}`:""}`],["Net",t.netName||"Not connected"],["PCB Pad",t.pcbPadId||"Not resolved"],["Component UID",t.componentUid||"Not resolved"]]:[["Page",e?.name||"Unknown"],["Kind",t.kind.replaceAll("_"," ")],["Net",t.netName||"Not connected"]];return`
    ${Ki(t.kind.replaceAll("_"," "),t.pinName||t.reference||t.designator||t.text||t.netName||"Schematic object","#3b82f6")}
    ${Ii(a)}
    <div class="selection-section">
      <span class="selection-section-title">Source identity</span>
      <div class="selection-table">
        <div class="selection-row">
          <span><strong>${r?"Pin UUID":"UUID"}</strong></span>
          <span title="${V(t.uuid||t.sourceId||"")}">${V(t.uuid||t.sourceId||"-")}</span>
          <span title="${V(t.objectId||"")}">${V(t.objectId||"No object ID")}</span>
        </div>
        <div class="selection-row">
          <span><strong>Sheet</strong></span>
          <span>${V(e?.name||"Unknown")}</span>
          <span title="${V(t.sheetInstancePath||"")}">${V(t.sheetInstancePath||"/")}</span>
        </div>
      </div>
    </div>`}function gt(){if(Et(),k.workspace==="bom"){we.hidden=!0,we.innerHTML="";return}let t=E.scene.features.get(k.selectedFeatureId),e=t?.kind==="component"?t:null,s=k.workspace==="schematic"?k.selectedSchematicFeature:null,r=s?X.byId.get(s.pageId):null,n=k.activeNetId?E.scene.nets.find(f=>Number(f.id)===k.activeNetId):null;if(!n&&s&&(s.netUid?n=E.scene.nets.find(f=>f.uid===s.netUid):s.netName&&(n=Es(E.scene.nets,s.netName))),!e&&s){let f=s.reference||s.componentDesignator||s.designator;f&&(e=E.scene.componentFeatures.get(f)||{designator:f})}if(!e&&!n&&!s){we.hidden=!0,we.innerHTML="";return}let a="";if(n)a=oT(n);else if(e){let f=s?.kind?.startsWith("pin")?s:null;a=cT(e,f)}else s&&(a=lT(s,r));we.innerHTML=`
    ${a}
    <div class="selection-card-actions">
      ${n?`
        <button type="button" data-action="isolate" aria-keyshortcuts="I" title="Toggle isolated net view (I)" class="${k.isolateNet?"active":""}">Isolate</button>
        <button type="button" data-action="net-layers">Layers</button>
      `:""}
      <button type="button" data-action="frame">Frame selection</button>
    </div>`,we.hidden=!1;let i=k.workspace==="schematic"?tt:G,o=k.selectionAnchor,c=we.offsetWidth||360,l=we.offsetHeight||330;if(o){let f=Math.max(16,i.clientWidth-c-24),h=Math.max(16,i.clientHeight-l-24);we.style.left=`${pe(o.x+18,16,f)}px`,we.style.top=`${pe(o.y+18,16,h)}px`}else we.style.left="20px",we.style.top="20px";if(we.querySelector(".selection-card-close").addEventListener("click",st),we.querySelector("[data-action=frame]").addEventListener("click",Xl),n){let f=we.querySelector("[data-action=isolate]");f&&f.addEventListener("click",()=>{yr(!k.isolateNet)});let h=we.querySelector("[data-action=net-layers]");h&&h.addEventListener("click",Kl),we.querySelectorAll(".pin-row-interactive").forEach(g=>{g.addEventListener("click",()=>{let b=g.dataset.ref,u=g.dataset.pin;if(!b)return;let y=((E.topology.net_details?.[n.uid]||{}).terminals||[]).find(x=>x.designator===b&&x.pin===u),v=xS(y);v?Ls(v,!0):Hl(b,!0)})})}let d=we.querySelector(".net-ref-interactive");d&&d.addEventListener("click",()=>{let f=d.dataset.netName;if(!f)return;let h=Es(E.scene.nets,f);h&&Vl(Number(h.id),!0)})}function Xl(){if(k.workspace==="schematic"){Gm();return}let t=E.scene.features.get(k.selectedFeatureId);if(t?.bounds)Wl(t);else{let e=E.scene.nets.find(s=>Number(s.id)===k.activeNetId);e?.boundsMm&&D.frame(ql(Ll(Ds(e.boundsMm))))}}function vl(t){let e=G.getBoundingClientRect(),s=Math.max(1,e.width||G.clientWidth||1),r=Math.max(1,e.height||G.clientHeight||1),n=(t.clientX-e.left)/s*2-1,a=1-(t.clientY-e.top)/r*2;return{ndcX:n,ndcY:a,width:s,height:r}}function mg(t){if(!w?.placed?.length||!D||k.mode==="layer")return null;let{ndcX:e,ndcY:s,width:r,height:n}=vl(t),a=[];for(let i of w.placed)i.worldBounds&&!i.group&&a.push(i.worldBounds);return D.surfacePoint(e,s,r,n,!1,a)}function _i(){return w&&w.bounds||Ms()}function t0(){G.addEventListener("contextmenu",t=>t.preventDefault()),G.addEventListener("pointerdown",t=>{if(w){w.framed=!0;let s=!!(w.routeMode&&w.move.allowed&&w.routeOptions?.injectMode),r=t.button===0?ji(t,{realBundlesOnly:s}):null;if(r&&w.routeMode&&w.move.allowed&&!s&&!t.shiftKey){ml(t,{harness:r.tube.harness,kind:"segment",id:r.tube.id,fromMm:r.pointMm}),G.setPointerCapture(t.pointerId);return}w.harnessClick=r}k.dragging=!0,k.lastX=t.clientX,k.lastY=t.clientY,k.pointerStartX=t.clientX,k.pointerStartY=t.clientY,k.dragMode=k.mode==="layer"||t.shiftKey||t.button!==0?"pan":"orbit";let e=mg(t);if(k.panDepth=null,k.dragMode==="orbit"&&D){let{ndcX:s,ndcY:r,width:n,height:a}=vl(t);e?D.beginOrbitPivotAt(e):D.beginOrbitPivot(s,r,n,a,k.mode==="layer",_i())}else D?.clearOrbitPivot?.(),k.panDepth=D?.depthOf(e)??null;G.setPointerCapture(t.pointerId)}),G.addEventListener("pointermove",t=>{if(w?.harnessDrag&&dm(t))return;if(!k.dragging){uE(t);return}let e=t.clientX-k.lastX,s=t.clientY-k.lastY;k.lastX=t.clientX,k.lastY=t.clientY,k.dragMode==="pan"?D.pan(e,s,G.clientHeight,k.mode==="layer",k.panDepth):D.orbit(e,s)}),G.addEventListener("pointerup",async t=>{if(w?.harnessDrag){fm(t),G.hasPointerCapture?.(t.pointerId)&&G.releasePointerCapture(t.pointerId);return}if(k.dragging=!1,D?.clearOrbitPivot?.(),G.releasePointerCapture(t.pointerId),Math.hypot(t.clientX-k.pointerStartX,t.clientY-k.pointerStartY)>=3){w&&(w.harnessClick=null);return}let e=w?.harnessClick||null;if(w&&(w.harnessClick=null),e){if(w?.routeMode&&w.move.allowed&&w.routeOptions?.injectMode){w.onHarness?.({type:"inject-point",harness:e.tube.harness,bundle:e.tube.id,pointMm:[...e.pointMm],tangent:[...e.tangent],stationT:e.stationT,arcLengthMm:e.arcLengthMm,totalLengthMm:e.totalLengthMm,clientX:t.clientX,clientY:t.clientY});return}lm({harness:e.tube.harness,kind:"segment",id:e.tube.id,pointMm:e.pointMm},t.shiftKey);return}let s=!!(w?.routeMode&&w.move.allowed&&w.routeOptions?.pathwaySketch),r=w?.routeMode&&w.move.allowed?w.routeOptions?.activeBundle:null;if(t.button===0&&(s||r)){let n=to(t.clientX,t.clientY,{allBodies:!0});if(n){let a=Pl(n,s?.8:r.radiusMm,r?.harness??null,r?.bundle??null);w.onHarness?.({type:"route-point",harness:s?"@pathways":r.harness,bundle:s?"@sketch":r.bundle,pointMm:a.pointMm,surfaceMm:a.surfaceMm,normal:a.normal,occurrence:a.occurrence,...a.snappedTrunk?{snappedTrunk:a.snappedTrunk}:{}});return}}k.clickSelect&&(t.button===0?await xg(t):t.button===2&&await hT(t))}),G.addEventListener("pointercancel",()=>{gr(),k.dragging=!1,D?.clearOrbitPivot?.(),w&&(w.harnessClick=null)}),G.addEventListener("dblclick",async t=>{k.clickSelect&&(w&&ji(t)||(await xg(t),k.selectedFeatureId||k.activeNetId?Xl():D?.frame(_i())))}),G.addEventListener("wheel",t=>{if(!D)return;w&&(w.framed=!0),t.preventDefault();let e=k.mode==="layer",s=t.deltaMode===1?16:t.deltaMode===2?Math.max(1,G.clientHeight):1,r=t.deltaX*s,n=t.deltaY*s,{ndcX:a,ndcY:i,width:o,height:c}=vl(t),l=_i(),d=l?(l[2]+l[5])*.5:0,f=mg(t);if(t.ctrlKey){D.dollyAt(n*3.5,a,i,o,c,e,d,f);return}if(t.shiftKey||Math.abs(r)>.5&&Math.abs(r)>Math.abs(n)*.35){let h=t.shiftKey&&Math.abs(r)<.5?-n:-r,g=t.shiftKey&&Math.abs(r)<.5?0:-n;D.pan(h,g,G.clientHeight,e,D.depthOf(f),!0)}else D.dollyAt(n,a,i,o,c,e,d,f)},{passive:!1}),window.addEventListener("keydown",o0),dT()}function dT(){let t=!1,e,s,r=0,n=0;we.addEventListener("pointerdown",a=>{if(!a.target.closest(".selection-card-head")||a.target.closest(".selection-card-close"))return;t=!0,we.classList.add("dragging");let o=we.getBoundingClientRect();r=o.left,n=o.top,e=a.clientX,s=a.clientY,we.setPointerCapture(a.pointerId),a.stopPropagation()}),we.addEventListener("pointermove",a=>{if(!t)return;let i=a.clientX-e,o=a.clientY-s,c=k.workspace==="schematic"?tt:G,l=we.offsetWidth||360,d=we.offsetHeight||330,f=Math.max(16,c.clientWidth-l-24),h=Math.max(16,c.clientHeight-d-24),g=pe(r+i,16,f),b=pe(n+o,16,h);we.style.left=`${g}px`,we.style.top=`${b}px`,k.selectionAnchor={x:g-18,y:b-18},a.stopPropagation()}),we.addEventListener("pointerup",a=>{t&&(t=!1,we.classList.remove("dragging"),we.releasePointerCapture(a.pointerId),a.stopPropagation())})}function uT(){Cs("[data-workspace]").forEach(t=>{t.addEventListener("click",()=>s0(t.dataset.workspace))})}function s0(t){if(t==="schematic"&&!U||t==="bom"&&!St)return;k.workspace=t,Gt.classList.remove("workspace-pcb","workspace-schematic","workspace-bom","workspace-stackup"),Gt.classList.add(`workspace-${t}`),(t==="schematic"&&(k.activeTab==="view"||k.activeTab==="inspect"||k.activeTab==="stats")||t==="bom"||t==="stackup")&&Vi("layers");let e=fe('.rail-tab[data-tab="layers"]');e&&(t==="schematic"?(e.textContent="Pages",e.title="Schematic pages"):t==="bom"?(e.textContent="Summary",e.title="BoM summary"):(e.textContent="Layers",e.title="Layers and compare"));let s=t==="schematic",r=t==="bom",n=t==="stackup";if(G.hidden=s||r||n,tt&&(tt.hidden=!s),Ri&&(Ri.hidden=!s||!me),Bi&&(Bi.hidden=!s),Ni&&(Ni.hidden=!r),it&&(it.hidden=!n),xe.hidden=s||r||n,hl&&(hl.hidden=s||r||n),mn.hidden=s||r||n,wn&&(wn.hidden=!s),Cs("[data-workspace]").forEach(a=>{a.classList.toggle("active",a.dataset.workspace===t)}),Hi.textContent=r?"Semantic BoM active":s?me?"SVG DOM + WebGPU schematic world active":"WebGPU schematic world active":n?"Layer Stackup active":"WebGPU semantic glTF active",s&&!X.fitted&&(U.resize(),U.frameWorld(),X.fitted=!0),!s&&!r&&!n&&(E.renderer?.resize(),k.mode==="layer"&&Ul()),n)try{vT()}catch(a){console.error("Failed to render stackup workspace",a),it&&(it.innerHTML=`
          <div class="selection-empty" style="padding:40px;text-align:center;">
            Stackup view failed to render. ${V(a?.message||String(a))}
          </div>
        `)}zl(),gt()}function fT(){tt.addEventListener("pointerdown",t=>{me?.worldActive||me?.active||(k.schematicDragging=!0,k.schematicLastX=t.clientX,k.schematicLastY=t.clientY,k.schematicStartX=t.clientX,k.schematicStartY=t.clientY,tt.setPointerCapture(t.pointerId))}),tt.addEventListener("pointermove",t=>{if(me?.worldActive||me?.active||!k.schematicDragging||!U)return;let e=t.clientX-k.schematicLastX,s=t.clientY-k.schematicLastY;k.schematicLastX=t.clientX,k.schematicLastY=t.clientY,U.pan(e,s)}),tt.addEventListener("pointerup",async t=>{if(!(me?.worldActive||me?.active)&&(k.schematicDragging=!1,tt.releasePointerCapture(t.pointerId),Math.hypot(t.clientX-k.schematicStartX,t.clientY-k.schematicStartY)<3)){let e=await U.pickFeature(t.clientX,t.clientY);e?ZE(e):_n()}}),tt.addEventListener("dblclick",t=>{if(me?.worldActive||me?.active)return;let e=U.hitPage(t.clientX,t.clientY);e&&Kt(e.id,!0)}),tt.addEventListener("wheel",t=>{me?.worldActive||me?.active||(t.preventDefault(),U.zoom(t.deltaY,t.clientX,t.clientY))},{passive:!1})}function yg(t,e=11,s=32){let r=ys(t,dt),n=ys([t[0]+1e-4,t[1],t[2]],dt),a=ys([t[0],t[1]+1e-4,t[2]],dt);if(!r||!n||!a)return null;let i=Math.max(Math.hypot(n.x-r.x,n.y-r.y),Math.hypot(a.x-r.x,a.y-r.y))/1e-4;if(!(i>0))return null;let o=e/i,c=[];for(let l=0;l<s;l++){let d=2*Math.PI*l/s,f=ys([t[0]+o*Math.cos(d),t[1]+o*Math.sin(d),t[2]],dt);if(!f)return null;c.push(f)}return{centre:r,ring:c}}function ul(t,e){if(!_e||!G)return null;let s=G.getBoundingClientRect(),r=(t-s.left)/s.width*2-1,n=1-(e-s.top)/s.height*2;return lh(_e.matrix,r,n)}var vg=0;async function xg(t){if(!_e)return;let e=++vg,s=G.getBoundingClientRect();k.selectionAnchor={x:t.clientX-s.left,y:t.clientY-s.top};let r=await r0(t);if(e===vg){if(w){NS(r);return}(r.kind==="feature"||r.kind==="board")&&(k.selectedOccurrence=r.occurrenceIndex),r.featureId?Ls(r.featureId,!0):st()}}async function hT(t){if(!_e||!Pi)return;let e=await r0(t),s=w?w.placements.get(e.occurrenceKey)?.board:E;if(!s)return;let r=s.scene.features.get(e.featureId),n=fr(r),a=n?Tl(n,s):null;Pi({clientX:t.clientX,clientY:t.clientY,reference:n||void 0,value:String(a?.value||r?.value||"")||void 0})}function r0(t){let e=G.getBoundingClientRect();return n0((t.clientX-e.left)*G.width/e.width,(t.clientY-e.top)*G.height/e.height)}async function n0(t,e){if(w){let r=await BS(t,e);if(r?.kind!=="analytic"||!r.renderer)return r;let n=Je().find(i=>i.renderer===r.renderer);if(!n?.analytic)return r;let a=await hi(n.analytic,r.operationIndex)||await Yc(n.analytic,r.operationIndex,n.scene);return{...r,featureId:a||null}}let s=await pT(t,e);if(s?.kind==="analytic"&&E.analytic){let r=await hi(E.analytic,s.operationIndex)||await Yc(E.analytic,s.operationIndex,E.scene);return{...s,featureId:r||null}}return s}function pT(t,e){return E.renderer.pick(_e,t,e,{activeNetId:k.activeNetId,selectedFeatureId:k.selectedFeatureId,layerOffsets:vn(),visibleLayers:k.mode==="3d"?E.visible3dLayers:E.compareLayers,showBoard:k.showBoard,showComponents:k.showComponents,componentOpacity:pe(1-k.separation/.1,0,1),boardOpacity:1-k.separation*.72,isolateNet:k.isolateNet,compareMode:k.mode==="layer",compareOffsets:ws,visibleTileIds:k.mode==="3d"?E.visibleTileIds:null})}async function a0(t,e){if(!_e||!(w||E.renderer))return null;let s=G.getBoundingClientRect(),r=await n0((t-s.left)*G.width/s.width,(e-s.top)*G.height/s.height),n=w?w.placements.get(r.occurrenceKey)?.board:E,a=r.featureId&&n?mm(n.scene.features.get(r.featureId),n):null;return{...r,renderer:void 0,selection:a}}function i0(t,e,s){let r=t.scene.componentFeatures.get(String(e)),n=r?t.scene.features.get(Number(r.featureId))?.bounds:null;if(!n)return null;let a=n[2]+n[5]>=0;return s([(n[0]+n[3])/2,(n[1]+n[4])/2,a?n[5]:n[2]])}function ys(t,e){if(!_e)return null;let s=Vs(_e.matrix,zo(e,t),_e.viewport);if(!s)return null;let r=G.getBoundingClientRect();return{x:r.left+s.x*r.width/G.width,y:r.top+s.y*r.height/G.height}}function to(t,e,s={}){if(!w||!G)return null;let r=G.getBoundingClientRect(),n=(t-r.left)/r.width*2-1,a=1-(e-r.top)/r.height*2,i=ch(D,n,a,r.width/Math.max(r.height,1)),o=!!s?.allBodies,c=w.placed.filter(f=>f.primitives&&(o||f.occurrence.pickSurface)).map(f=>({key:f.occurrence.path,matrix:f.matrix,primitives:f.primitives})),l=o?w.placed.filter(f=>!f.primitives&&!f.group&&f.matrix&&(f.board?.scene?.runtimeBounds||f.standIn)).map(f=>({key:f.occurrence.path,matrix:f.matrix,bounds:f.board?.scene?.runtimeBounds??[0,0,0,1,1,1]})):[],d=o?uh(c,l,i):pc(c,i);return d?{occurrence:d.key,pointMm:d.point.map(f=>f/Ji),normal:d.normal,toCamera:i.direction.map(f=>-f)}:null}function o0(t){if(!pr())return;if(Bd(t)){t.key==="Escape"&&t.target instanceof HTMLInputElement&&t.target.blur();return}if(Nd(t))return;let e=t.key.toLowerCase();if(k.workspace==="schematic"){if(e==="/")t.preventDefault(),Vi("search"),Ke.querySelector("#entity-search")?.focus();else if(e==="escape")X.activeNetUid?(X.activeNetUid="",k.activeNetId=0,U.activeNetUid="",me?.setHighlightedNet(""),gt()):_n();else if(e==="~"||t.key==="~"){t.preventDefault();let s=k.selectedSchematicFeature?.netUid;s&&(X.activeNetUid===s?(X.activeNetUid="",k.activeNetId=0,U.activeNetUid="",me?.setHighlightedNet("")):zm(s,k.selectedSchematicFeature))}else if(e==="home")U?.frameWorld();else if(e==="[")Ai("previous");else if(e==="]")Ai("next");else if(e==="n"){t.preventDefault();let s=U?.cycleNetIntrasheetLink(t.shiftKey?-1:1);s?.pageId&&(k.selectedPageId=s.pageId,U.selectedPageId=s.pageId,l0())}else if(t.altKey&&e==="arrowup")Ai("parent");else if(t.key.startsWith("Arrow")){t.preventDefault();let s=t.key==="ArrowRight"?32:t.key==="ArrowLeft"?-32:0,r=t.key==="ArrowDown"?32:t.key==="ArrowUp"?-32:0;U?.pan(s,r)}return}if(w&&oE(t,e)){t.preventDefault();return}if(e==="/")t.preventDefault(),Vi("search"),Ke.querySelector("#entity-search").focus();else if(e==="escape")e0();else if(e==="i"&&k.workspace==="pcb"&&mr())t.preventDefault(),yr(!k.isolateNet);else if(e==="home")D.frame(_i());else if(e==="`")Am(!k.showStats);else if(e==="5"&&k.mode==="3d")gT();else if(["x","y","z"].includes(e))D.setAxis(e,t.shiftKey);else if(e==="f")D.flip();else if(e==="r")D.rotateZ(t.shiftKey?-1:1);else if(e===" "){t.preventDefault();let s=E.scene.features.get(k.selectedFeatureId);s?.bounds&&D.setFocus([(s.bounds[0]+s.bounds[3])/2,(s.bounds[1]+s.bounds[4])/2,(s.bounds[2]+s.bounds[5])/2])}else if(t.key.startsWith("Arrow")){t.preventDefault();let s=t.key==="ArrowRight"?32:t.key==="ArrowLeft"?-32:0,r=t.key==="ArrowDown"?32:t.key==="ArrowUp"?-32:0;D.pan(s,r,G.clientHeight,k.mode==="layer")}}function Vi(t){k.activeTab=t,Gt.classList.remove("panel-collapsed"),Cs(".rail-tab").forEach(e=>{e.classList.toggle("active",e.dataset.tab===t)}),Cs(".tab-panel").forEach(e=>{e.classList.toggle("active",e.dataset.panel===t)})}var xl=NaN,wl=NaN,Ml="",ft=null,vs=!1,cr=!1,gn=96,bT={"x:1":"Right (+X)","x:-1":"Left (-X)","y:1":"Back (+Y)","y:-1":"Front (-Y)","z:1":"Top (+Z)","z:-1":"Bottom (-Z)"};function gT(){!D||k.mode==="layer"||D.setOrthographic(!D.orthographic)}function nr(){if(!xe||!D)return;let t=Math.min(window.devicePixelRatio||1,2),e=Math.round(gn*t),s=ft?`${ft.axis}:${ft.sign}`:"",r=`${t}|${s}|${vs?1:0}|${cr?1:0}`;if(D.azimuth===xl&&D.polar===wl&&xe.width===e&&xe.height===e&&r===Ml)return;(xe.width!==e||xe.height!==e)&&(xe.width=e,xe.height=e),xl=D.azimuth,wl=D.polar,Ml=r;let n=xe.getContext("2d");n.setTransform(t,0,0,t,0,0),n.clearRect(0,0,gn,gn);let a=gn/2,i=gn/2,o=31;n.beginPath(),n.arc(a,i,44,0,Math.PI*2),n.fillStyle=cr?"rgba(15, 23, 42, 0.42)":vs?"rgba(15, 23, 42, 0.28)":"rgba(15, 23, 42, 0.14)",n.fill(),n.lineWidth=1,n.strokeStyle=cr||vs?"rgba(226, 232, 240, 0.34)":"rgba(148, 163, 184, 0.22)",n.stroke();let c=D.basis(),l=[{axis:"x",label:"X",color:"#ef4444",vector:[1,0,0]},{axis:"y",label:"Y",color:"#22c55e",vector:[0,1,0]},{axis:"z",label:"Z",color:"#3b82f6",vector:[0,0,1]}],d=[];for(let b of l)for(let u of[-1,1]){let m=b.vector.map(x=>x*u),p=fl(m,c.right),y=-fl(m,c.up),v=fl(m,c.back);d.push({...b,sign:u,depth:v,point:[a+p*o,i+y*o]})}let f=d.sort((b,u)=>b.depth-u.depth),h=!1,g=()=>{h||(h=!0,n.beginPath(),n.arc(a,i,2.5,0,Math.PI*2),n.fillStyle="rgba(226, 232, 240, 0.72)",n.fill())};Ci=[];for(let b of f){b.depth>=0&&g();let u=b.sign===1,m=!!(ft&&ft.axis===b.axis&&ft.sign===b.sign),p=pe((b.depth+1)*.5,0,1),y=(u?10.5:8.2)+(m?1.4:0),v=b.point[0]-a,x=b.point[1]-i,M=Math.hypot(v,x);if(M>y*.5&&(u||m||b.depth>.1)){let T=Math.max(0,M-y+1),A=a+v/M*T,_=i+x/M*T;n.save(),n.beginPath(),n.moveTo(a,i),n.lineTo(A,_),n.lineCap="round",n.strokeStyle=b.color,n.lineWidth=u?m?2.8:2.3:1.4,n.globalAlpha=u?.55+p*.45:m?.75:.32*p,n.stroke(),n.restore()}n.save(),n.beginPath(),n.arc(b.point[0],b.point[1],y,0,Math.PI*2),u?(n.globalAlpha=.62+p*.38,n.fillStyle=b.color,n.fill(),n.lineWidth=m?2:1.25,n.strokeStyle=m?"#ffffff":"rgba(15, 23, 42, 0.42)",n.stroke()):(n.globalAlpha=m?.95:.48+p*.42,n.fillStyle=m?b.color:"rgba(15, 23, 42, 0.72)",n.fill(),n.lineWidth=m?2:1.75,n.strokeStyle=m?"#ffffff":b.color,n.stroke()),n.restore();let S=!u&&(m||b.depth>.35);(u||S)&&(n.save(),n.fillStyle="#ffffff",n.font=u?"700 11px Inter, system-ui, -apple-system, sans-serif":"700 9px Inter, system-ui, -apple-system, sans-serif",n.textAlign="center",n.textBaseline="middle",n.globalAlpha=u?.72+p*.28:m?1:.9,n.fillText(u?b.label:`-${b.label}`,b.point[0],b.point[1]+.5),n.restore()),Ci.push({...b,radius:y+4})}g()}function wg(t){let e=xe.getBoundingClientRect(),s=t.clientX-e.left,r=t.clientY-e.top,n=null;for(let a of Ci){let i=Math.hypot(s-a.point[0],r-a.point[1]);i>a.radius||(!n||a.depth>n.item.depth+.05||Math.abs(a.depth-n.item.depth)<=.05&&i<n.dist)&&(n={item:a,dist:i})}return n?.item||null}function c0(){if(!xe||xe.dataset.bound==="true")return;xe.dataset.bound="true";let t=!1,e=!1,s=0,r=0,n=0,a=0;xe.addEventListener("pointerenter",()=>{vs=!0,nr()}),xe.addEventListener("pointerleave",()=>{t||(vs=!1,ft=null,xe.classList.remove("axis-hover"),xe.title="Click an axis to align \xB7 drag to orbit",nr())}),xe.addEventListener("pointerdown",o=>{o.button!==0||!D||(o.stopPropagation(),t=!0,e=!1,s=n=o.clientX,r=a=o.clientY,vs=!0,xe.setPointerCapture?.(o.pointerId))}),xe.addEventListener("pointermove",o=>{if(t&&D){let d=o.clientX-n,f=o.clientY-a;n=o.clientX,a=o.clientY,!e&&Math.hypot(o.clientX-s,o.clientY-r)>=3&&(e=!0,cr=!0,ft=null,xe.classList.remove("axis-hover"),xe.classList.add("dragging"),D.clearOrbitPivot(),k.dragging=!0),e&&(w&&(w.framed=!0),k.mode==="layer"?D.pan(d,f,G.clientHeight,!0):D.orbit(d,f));return}let c=wg(o);(c?.axis!==ft?.axis||c?.sign!==ft?.sign)&&(ft=c?{axis:c.axis,sign:c.sign}:null,xe.classList.toggle("axis-hover",!!c),xe.title=c?`${bT[`${c.axis}:${c.sign}`]} \xB7 click to align, drag to orbit`:"Click an axis to align \xB7 drag to orbit",nr())});let i=(o,c=!1)=>{if(!t)return;t=!1;let l=e;e=!1,cr=!1,k.dragging=!1,xe.classList.remove("dragging"),xe.hasPointerCapture?.(o.pointerId)&&xe.releasePointerCapture(o.pointerId);let d=xe.getBoundingClientRect(),f=!c&&o.clientX>=d.left&&o.clientX<=d.right&&o.clientY>=d.top&&o.clientY<=d.bottom;if(vs=f,f||(ft=null,xe.classList.remove("axis-hover")),!c&&!l&&D){let h=wg(o);if(h){w&&(w.framed=!0);let g=h.sign<0,b=D.isAlignedWith(h.axis,g);D.setAxis(h.axis,b?!g:g)}}nr()};xe.addEventListener("pointerup",o=>i(o,!1)),xe.addEventListener("pointercancel",o=>i(o,!0))}function mT(){if(k.mode!=="layer"||!_e){mn.firstChild&&(mn.textContent="");return}let t=Ms(),e=km();mn.innerHTML=E.scene.copperLayers.filter(s=>e.has(Number(s.id))).map(s=>{let r=ws.get(Number(s.id))||[0,0,0],n=yT([t[0]+r[0],t[4]+r[1],0],_e.matrix,G.clientWidth,G.clientHeight);return!n||n[0]<-100||n[0]>G.clientWidth+100||n[1]<-100||n[1]>G.clientHeight+100?"":`<span style="left:${n[0]}px;top:${n[1]}px">${V(s.name)}</span>`}).join("")}function l0(){if(k.workspace!=="schematic"||!U){wn.innerHTML="";return}wn.innerHTML=X.visiblePages.filter(t=>U.pagePixelWidth(t)>120).map(t=>{let[e,s]=U.worldToScreen(t.worldX+8*U.scale,t.worldY-6*U.scale),r=t.id===k.selectedPageId,a=X.activeNetUid&&t.netUids.includes(X.activeNetUid)?"#18ef52":r?"#3b82f6":"#4b8de8";return`<div class="schematic-page-label" style="left:${e}px;top:${s}px;border-left-color:${a}">
        <strong>${V(t.name)}</strong>
        <small>Page ${t.sheetNumber} &middot; ${t.featureCount.toLocaleString()} features</small>
      </div>`}).join("")}function yT(t,e,s,r){let n=t[0],a=t[1],i=t[2],o=e[0]*n+e[4]*a+e[8]*i+e[12],c=e[1]*n+e[5]*a+e[9]*i+e[13],l=e[3]*n+e[7]*a+e[11]*i+e[15];return Math.abs(l)<1e-8?null:[(o/l*.5+.5)*s,(.5-c/l*.5)*r]}function fl(t,e){return t[0]*e[0]+t[1]*e[1]+t[2]*e[2]}function kl(t,e){k.frameSamples.push({intervalMs:t,cpuMs:e}),k.frameSamples.length>180&&k.frameSamples.shift()}function Mg(t,e){if(!t.length)return 0;let s=[...t].sort((r,n)=>r-n);return s[Math.min(s.length-1,Math.floor((s.length-1)*e))]}function Sl(t){if(!Ei||(k.frames+=1,t-k.fpsAt<=500))return;k.fps=k.frames*1e3/(t-k.fpsAt);let e=k.frameSamples;if(k.frameIntervalMs=e.length?e.reduce((a,i)=>a+i.intervalMs,0)/e.length:0,k.frameCpuMs=e.length?e.reduce((a,i)=>a+i.cpuMs,0)/e.length:0,k.frameIntervalP95Ms=Mg(e.map(a=>a.intervalMs),.95),k.frameCpuP95Ms=Mg(e.map(a=>a.cpuMs),.95),k.frames=0,k.fpsAt=t,Im(),k.workspace==="bom"){let a=St?.payload?.counts||{},i=[["Renderer","BoM DOM table"],["Schema",St?.payload?.schema||"-"],["Grouped rows",a.rows||0],["Components",a.components||0],["DNP components",a.dnpComponents||0],["Extra columns",St?.payload?.extraColumns?.length||0],["Frame interval",`${k.frameIntervalMs.toFixed(2)} ms avg / ${k.frameIntervalP95Ms.toFixed(2)} p95`],["CPU frame",`${k.frameCpuMs.toFixed(2)} ms avg / ${k.frameCpuP95Ms.toFixed(2)} p95`],["FPS",k.fps.toFixed(1)]];Ei.innerHTML=i.map(([o,c])=>`<dt>${o}</dt><dd>${c}</dd>`).join("");return}let s=k.workspace==="schematic"&&U?U.stats():null,r=k.workspace==="schematic"&&me?me.stats():null,n=k.workspace==="schematic"&&U?me?.active?[["Renderer","SVG DOM schematic detail"],["Pages",X.pages.length],["Mounted pages",r.mountedPages],["Active page",r.activePage],["DOM nodes",r.domNodes.toLocaleString()],["Indexed features",r.indexedFeatures.toLocaleString()],["Indexed nets",r.indexedNets.toLocaleString()],["SVG cache",`${r.cachedSvgPages} pages / ${(r.cachedSvgBytes/1048576).toFixed(1)} MB`],["Selection",`${r.selectionMs.toFixed(1)} ms`],["Active net",E.scene.nets.find(a=>a.uid===X.activeNetUid)?.name||"-"],["Tracking links",`${s.netFlowSegments} total / ${s.netFlowIntrasheetSegments} local`],["Tracking verts",s.netFlowVertices.toLocaleString()],["Mount",`${r.mountMs.toFixed(1)} ms`],["Highlight",`${r.highlightMs.toFixed(1)} ms`],["Fallback",r.fallbackReason||"-"],["Frame interval",`${k.frameIntervalMs.toFixed(2)} ms avg / ${k.frameIntervalP95Ms.toFixed(2)} p95`],["CPU frame",`${k.frameCpuMs.toFixed(2)} ms avg / ${k.frameCpuP95Ms.toFixed(2)} p95`],["FPS",k.fps.toFixed(1)]]:[["Renderer",me?"SVG DOM + WebGPU world":"WebGPU schematic world"],["Pages",X.pages.length],["Visible pages",X.visiblePages.length],["DOM pages",r?r.mountedPages:0],["DOM nodes",r?r.domNodes.toLocaleString():"0"],["Indexed SVG features",r?r.indexedFeatures.toLocaleString():"0"],["SVG cache",r?`${r.cachedSvgPages} pages / ${(r.cachedSvgBytes/1048576).toFixed(1)} MB`:"0 pages"],["JS heap",r?.heapMb?`${r.heapMb.toFixed(1)} MB`:"-"],["Hierarchy links",X.manifest.edges?.length||0],["Selected page",X.byId.get(k.selectedPageId)?.name||"-"],["Active net",E.scene.nets.find(a=>a.uid===X.activeNetUid)?.name||"-"],["Tracking links",`${s.netFlowSegments} total / ${s.netFlowIntrasheetSegments} local`],["Downloaded",`${(U.downloadedBytes/1048576).toFixed(1)} MB`],["Resident vectors",`${(s.residentVectorBytes/1048576).toFixed(1)} MB`],["Vector pages",`${s.vectorChunks} loaded / ${s.vectorLoads} loading`],["Vector draw",`${s.vectorVertices.toLocaleString()} verts / ${s.vectorDrawChunks} chunks`],["Native detail",`${s.nativeDetailPages} pages @ ${s.nativePxPerMm} / ${s.nativeThresholdPxPerMm} px/mm`],["Vector failures",s.failedVectorChunks],["Truncated",s.truncatedVectors],["Frame interval",`${k.frameIntervalMs.toFixed(2)} ms avg / ${k.frameIntervalP95Ms.toFixed(2)} p95`],["CPU frame",`${k.frameCpuMs.toFixed(2)} ms avg / ${k.frameCpuP95Ms.toFixed(2)} p95`],["FPS",k.fps.toFixed(1)]]:[["Renderer","WebGPU semantic glTF"],["Mode",k.mode==="3d"?"3D":"Layer Compare"],["Visible layers",k.mode==="3d"?E.visible3dLayers.size:E.compareLayers.size],["Resident tiles",E.scene.loaded.size],["Loading tiles",E.scene.loading.size],["Failed tiles",E.scene.failed.size],["Triangles",Math.round(E.triangles).toLocaleString()],["Downloaded",`${(E.loadedBytes/1048576).toFixed(1)} MB`],["Resident GLB",`${(E.residentTileBytes/1048576).toFixed(1)} MB`],["Resident GPU",`${(E.residentTileGpuBytes/1048576).toFixed(1)} MB`],["Tile loads",E.tileLoads.toLocaleString()],["Tile evictions",E.tileEvictions.toLocaleString()],["Tile scheduler",`${E.tileSchedulerMs.toFixed(2)} ms`],["Active net",E.scene.nets.find(a=>Number(a.id)===k.activeNetId)?.name||"-"],["Frame interval",`${k.frameIntervalMs.toFixed(2)} ms avg / ${k.frameIntervalP95Ms.toFixed(2)} p95`],["CPU frame",`${k.frameCpuMs.toFixed(2)} ms avg / ${k.frameCpuP95Ms.toFixed(2)} p95`],["FPS",k.fps.toFixed(1)]];Ei.innerHTML=n.map(([a,i])=>`<dt>${a}</dt><dd>${i}</dd>`).join("")}function so(t){return`rgb(${t.slice(0,3).map(e=>Math.round(e*255)).join(" ")})`}function vT(){if(!it)return;let t=E.scene.layers||[];if(!t.length){it.innerHTML='<div class="selection-empty" style="padding:40px;text-align:center;">No stackup information available for this board.</div>';return}let e=t.filter(C=>["copper","dielectric","paste","silkscreen","soldermask"].includes(C.role)),s=E.topology.board?.stackup||{},r=C=>{if(C==null||C==="")return"None";let L=String(C);return V(L.includes(".")?L.split(".").pop():L)},n=(C,L=4)=>{let j=Number(C);return Number.isFinite(j)&&j>0?j.toFixed(L):"-"},a=(C,L=3)=>{let j=Number(C);return Number.isFinite(j)?j.toFixed(L):"-"},i=C=>{if(C==null||C==="")return"No";if(typeof C=="boolean")return C?"Yes":"No";let L=String(C).trim().toLowerCase(),j=L.includes(".")?L.split(".").pop():L;return["0","false","no","n","off","none"].includes(j)?"No":(["1","true","yes","y","on"].includes(j),"Yes")},o=C=>({copper:"Copper",dielectric:"Dielectric",paste:"Paste",silkscreen:"Silkscreen",soldermask:"Solder mask"})[C]||String(C||"Layer"),c=C=>C.role!=="dielectric"?"":C.type==="core"?"Core":C.type==="prepreg"||(C.material||"").toLowerCase().includes("prepreg")?"Prepreg":"Core",l=(C,L=4)=>{let j=Number(C.thickness_mm);return Number.isFinite(j)&&j>0?`${j.toFixed(L)} mm`:"Not specified"},d=C=>{let L=o(C.role),j=String(C.material||"").trim(),q=j&&j.toLowerCase()!==String(C.role||"").toLowerCase();if(C.role==="dielectric"){let he=[q?j:"",n(C.epsilon_r,3)!=="-"?`\u03B5r ${n(C.epsilon_r,3)}`:"",n(C.loss_tangent,4)!=="-"?`tan \u03B4 ${n(C.loss_tangent,4)}`:""].filter(Boolean).join(" \xB7 ");return{primary:`${C.name} \xB7 ${c(C)}`,secondary:he}}return{primary:[C.name,L,q?j:""].filter(Boolean).join(" \xB7 "),secondary:""}},f=0,h=0,g=0,b=0;e.forEach(C=>{b+=C.thickness_mm||0,C.role==="copper"?C.name.toLowerCase().includes("gnd")||C.name.toLowerCase().includes("pwr")||C.name.toLowerCase().includes("plane")?h++:f++:C.role==="dielectric"&&g++});let u=E.scene.copperLayers||[],m=0,p=0,y=0,v=[...(E.scene.manifest?.barrels||[]).filter(C=>C.kind==="via"),...[...E.scene.features.values()].filter(C=>C.kind==="via")],x=Ch(u,v);m=x.counts.thru,p=x.counts.blind,y=x.counts.buried;let M=x.spans,S=30,T=S,A=[],_=new Map(e.map((C,L)=>[C,L])),I=xT(e),R=(C,L)=>{let j=I.get(C.name);if(j!==void 0)return j;let q=Number(C.stack_index);return Number.isFinite(q)?q:L+1e5},N=[...e].sort((C,L)=>{let j=R(C,_.get(C)||0),q=R(L,_.get(L)||0);return j!==q?j-q:(L.z_mm||0)-(C.z_mm||0)});N.forEach(C=>{let L=12;C.role==="dielectric"?L=Math.max(160,Math.min(360,(C.thickness_mm||.1)*140)):C.role==="copper"?L=22:C.role==="soldermask"&&(L=14),A.push({...C,svgY:T,svgHeight:L}),T+=L});let B=800,O=130,P=240,F=O+P+16,K=F+84,$="";A.forEach(C=>{let L=C.color||"#7f7f7f";C.role==="copper"?L=C.color||"#f97316":C.role==="dielectric"?L="#a98d5c":C.role==="paste"?L="#cbd5e1":C.role==="soldermask"?L="#1b4332":C.role==="silkscreen"&&(L="#e2e8f0");let j=u.findIndex(g0=>g0.name===C.name),q=d(C),he=C.svgY+C.svgHeight/2,ye=!!q.secondary&&C.svgHeight>=38,Oe=ye?he-5:he+3,js=V(C.id),Pt=V(C.name),H=Number.isFinite(Number(C.thickness_mm))&&Number(C.thickness_mm)>0,Me=V(H?l(C):"\u2014"),mt=V([q.primary,q.secondary,`Thickness ${l(C)}`].filter(Boolean).join("; "));$+=`
      <g class="stackup-svg-layer" data-layer-id="${js}" data-layer-name="${Pt}">
        <title>${mt}</title>
        <rect x="${O}" y="${C.svgY}" width="${P}" height="${C.svgHeight}" fill="${L}" opacity="0.85" rx="1"/>
        <text x="${O-8}" y="${C.svgY+C.svgHeight/2+3}" fill="var(--muted)" font-size="9px" text-anchor="end" font-weight="700">
          ${C.role==="copper"?j+1:""}
        </text>
        <path class="stackup-layer-dimension" d="M ${F+6} ${C.svgY+1} H ${F} V ${C.svgY+C.svgHeight-1} H ${F+6}" />
        <text class="stackup-layer-thickness" x="${F+10}" y="${he+3}" fill="var(--muted)" font-size="8.5px" font-weight="650">
          ${Me}
        </text>
        <text class="stackup-layer-name" x="${K}" y="${Oe}" fill="var(--foreground)" font-size="9px" font-weight="650">
          ${V(q.primary)}
        </text>
        ${ye?`<text class="stackup-layer-metadata" x="${K}" y="${he+10}" fill="var(--muted)" font-size="8px">${V(q.secondary)}</text>`:""}
      </g>
    `});let W="",J=A.filter(C=>C.role==="copper");M.forEach((C,L)=>{let j=A.find(H=>H.name===C.startName),q=A.find(H=>H.name===C.endName);if(!j||!q)return;let he=j.svgY,ye=q.svgY+q.svgHeight,Oe=O+(L+1)*P/(M.length+1),js=C.type==="thru"?"Thru":C.type==="blind"?"Blind":"Buried",Pt=`var(--stackup-via-${C.type})`;W+=`
      <g class="stackup-svg-via" data-via-type="${C.type}">
        <title>${js}: ${C.startName} \u2192 ${C.endName}</title>
        ${J.map(H=>H.svgY>=j.svgY&&H.svgY<=q.svgY?`<rect x="${Oe-5}" y="${H.svgY}" width="10" height="${H.svgHeight}" fill="${Pt}" rx="0.5" />`:"").join("")}
        <rect x="${Oe-2}" y="${he}" width="4" height="${ye-he}" fill="${Pt}" opacity="0.95" />
        <rect x="${Oe-.75}" y="${he-1}" width="1.5" height="${ye-he+2}" fill="var(--panel)" opacity="0.9" />
      </g>
    `});let re=`
    <svg class="stackup-visual-svg" viewBox="0 0 ${B} ${T+10}" width="${B}" height="${T+10}">
      <g class="stackup-svg-column-headings" aria-hidden="true">
        <text x="${F+10}" y="15">Thickness</text>
        <text x="${K}" y="15">Layer / material properties</text>
      </g>
      <g class="stackup-total-dimension" aria-label="Total board thickness ${b.toFixed(4)} millimetres">
        <path d="M 76 ${S} H 68 V ${T} H 76" />
        <text x="68" y="15">Total ${b.toFixed(4)} mm</text>
      </g>
      ${$}
      ${W}
    </svg>
    <div class="stackup-via-legend" aria-label="Via span legend">
      <span><i data-via-type="thru"></i>Thru</span>
      <span><i data-via-type="blind"></i>Blind</span>
      <span><i data-via-type="buried"></i>Buried</span>
    </div>
  `,ee="";N.forEach(C=>{let L="silk";C.role==="copper"?L="copper":C.role==="dielectric"?L="dielectric":C.role==="paste"?L="paste":C.role==="soldermask"&&(L="mask");let j=c(C),q=V(C.id),he=V(C.name),ye=d(C);ee+=`
      <tr data-layer-id="${q}" data-layer-name="${he}" tabindex="0" aria-label="${V(`${ye.primary}; thickness ${l(C)}`)}">
        <td><strong>${he}</strong></td>
        <td><span class="stackup-badge ${L}">${C.role}</span></td>
        <td>${j||"-"}</td>
        <td>${V(C.material||"-")}</td>
        <td>${C.role==="dielectric"?n(C.epsilon_r,3):"-"}</td>
        <td>${C.role==="dielectric"?n(C.loss_tangent,4):"-"}</td>
        <td>${C.thickness_mm?C.thickness_mm.toFixed(4)+" mm":"-"}</td>
      </tr>
    `});let ae="",ue=E.topology.board?.net_classes||[],ce=C=>{let L=a(C);return L==="-"?L:`${L} mm`};ue.length?ue.forEach(C=>{ae+=`
        <tr>
          <td><strong>${C.name}</strong></td>
          <td>${ce(C.track_width)}</td>
          <td>${ce(C.clearance)}</td>
          <td>${ce(C.diff_pair_width)}</td>
          <td>${ce(C.diff_pair_gap)}</td>
          <td>${Number.isFinite(Number(C.via_diameter))?`${a(C.via_drill)}/${a(C.via_diameter)} mm`:"-"}</td>
        </tr>
      `}):ae=`
      <tr>
        <td colspan="6" class="selection-empty" style="text-align: center;">No design rules or impedance classes defined.</td>
      </tr>
    `,it.innerHTML=`
    <div class="stackup-header">
      <div class="stackup-header-title">
        <h1>Layer Stackup</h1>
        <p>Board cross-section profile, layer properties & design rules</p>
      </div>
    </div>

    <div class="stackup-workspace-body">
      <div class="stackup-diagram-card">
        <span class="stackup-section-title">Cross-Section Profile</span>
        ${re}
      </div>
      <aside class="stackup-side-panel">
      <div class="stackup-summary-grid">
        <div class="stackup-summary-card">
          <label>Total Thickness</label>
          <span>${b.toFixed(4)} mm</span>
        </div>
        <div class="stackup-summary-card">
          <label>Copper Layers</label>
          <span>${u.length} (${f} Sig / ${h} Plane)</span>
        </div>
        <div class="stackup-summary-card">
          <label>Dielectrics</label>
          <span>${g} Layers</span>
        </div>
        <div class="stackup-summary-card">
          <label>Thru Vias</label>
          <span>${m}</span>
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
                ${ae}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      </aside>
    </div>
  `;let be=(C,L)=>{it.querySelectorAll(".stackup-svg-layer").forEach(j=>{let q=j.dataset.layerId===C;j.classList.toggle("active",q&&L)}),it.querySelectorAll(".stackup-table tbody tr[data-layer-id]").forEach(j=>{let q=j.dataset.layerId===C;j.classList.toggle("active",q&&L)})},Pe=C=>{let L=it.querySelector(".stackup-diagram-card"),j=it.querySelector(`.stackup-svg-layer[data-layer-id="${CSS.escape(C)}"]`);if(!L||!j||L.scrollHeight<=L.clientHeight)return;let q=L.getBoundingClientRect(),he=j.getBoundingClientRect(),ye=L.scrollTop+he.top-q.top-(L.clientHeight-he.height)/2,Oe=window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;L.scrollTo({top:Math.max(0,ye),behavior:Oe?"auto":"smooth"})},Ne=(C,{revealDiagram:L=!1}={})=>{C.forEach(j=>{let q=()=>{let ye=j.dataset.layerId;be(ye,!0),L&&Pe(ye)},he=()=>be(null,!1);j.addEventListener("mouseenter",q),j.addEventListener("mouseleave",he),L&&(j.addEventListener("focus",q),j.addEventListener("blur",he))})};Ne(it.querySelectorAll(".stackup-svg-layer")),Ne(it.querySelectorAll(".stackup-table tbody tr[data-layer-id]"),{revealDiagram:!0})}function xT(t){let e=t.filter(n=>n.role==="dielectric");if(!(e.length===1&&e[0]?.name==="Board"))return new Map;let r=new Map;return["F.SilkS","F.Paste","F.Mask","F.Cu","Board","B.Cu","B.Mask","B.Paste","B.SilkS"].forEach((n,a)=>r.set(n,a)),r}function d0({observed:t,intersecting:e,active:s}){return t?!!e:!!s}function u0({shown:t,mounted:e,isCurrent:s}){return!!t&&!!e&&typeof s=="function"&&!s()}function f0(){let t=null;return{begin(){return t?.abort(),t=new AbortController,t},owns(e){return e!==null&&e===t&&!e.signal.aborted},cancel(){t?.abort(),t=null}}}async function h0(t,e,{owner:s,bundleUrl:r,loadBundle:n,now:a=()=>performance.now()}){let i=a(),o={},{signal:c}=e,l=()=>s.owns(e)&&t.isConnected;try{t.renderLoading();let d=a(),{bundle:f,topology:h,semanticGeometry:g,assetCache:b}=await n(r,o,c);if(o.bundle_group_total_ms=a()-d,!l())return;t.renderShell();let u=a(),m=await t.mountViewer({topology:h,semanticGeometry:g,readiness:f.readiness,assetCache:b,signal:c});if(!l()){m?.dispose?.();return}t.publishController(m),o.mount_and_first_frame_ms=a()-u,Object.assign(o,m?.performance||{}),o.reload_to_visible_ms=a()-i,t.emitReady({schema:"prism.semantic_viewer_performance.a0",milestone:"board-visible",readiness_stage:f.readiness?.stage||"semantic-ready",readiness_progress:f.readiness?.progress??100,timings:o})}catch(d){if(!l())return;t.renderError(d),t.emitError(d)}}function wT(){return`
    <style>
      ${nd}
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
      #harness-overlay .wp-axis { pointer-events: visiblePainted; cursor: grab; }
      #harness-overlay .wp-axis line { stroke-width: 3; stroke-linecap: round; }
      #harness-overlay .wp-axis:hover line { stroke-width: 5; }
      #harness-overlay .wp-axis text { font: 700 10px system-ui, -apple-system, "Segoe UI", sans-serif; }
      #harness-overlay .surface-reticle { pointer-events: none; }
      #harness-overlay .reticle-contact { fill: rgb(6 182 212 / 0.16); stroke: #06b6d4; stroke-width: 1.8; }
      #harness-overlay .reticle-stem { stroke: #06b6d4; stroke-width: 1.5; stroke-dasharray: 3 2; }
      #harness-overlay .reticle-target { fill: #fff; stroke: #0284c7; stroke-width: 2; }
      #harness-overlay .reticle-pill { fill: rgb(15 23 42 / 0.88); }
      #harness-overlay .reticle-label { fill: #e0f2fe; font: 600 10px "SFMono-Regular", Consolas, monospace; }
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
  `}async function MT(t,e=null,s="fetch",r=void 0){let n=performance.now(),a=await fetch(t,{cache:"default",signal:r});if(!a.ok)throw new Error(`Failed to load ${t}: ${a.status}`);let i=await a.json();return e&&(e[`${s}_fetch_parse_ms`]=performance.now()-n,e[`${s}_content_length`]=Number(a.headers.get("content-length")||0)),i}async function p0(t,e,s){let r=new URL(t,document.baseURI).toString(),n=new URL(r).searchParams.get("viewer")||"",a=Cn.open(),i=await a.peekJson(r).catch(()=>null),o=!!i;i||(i=await MT(r,e,"bundle",s),co(i)&&a.store(r,new TextEncoder().encode(JSON.stringify(i)))),e&&(e.bundle_from_cache=o);let c=co(i)&&a.enabled?a:null;if(i.schema!==ed)throw new Error(`Unsupported visualizer bundle schema: ${i.schema||"missing"}`);let l={analytic:!0,cache_key:i.cache_key||"",readiness:i.readiness,assets:i.assets||{}};return{bundle:i,topology:{},semanticGeometry:dd(l,r,i,n),assetCache:c}}var ro=class extends HTMLElement{static get observedAttributes(){return["bundle-url","workspace","mode","move-allowed","active"]}constructor(){super(),this.attachShadow({mode:"open"}),this.reloadOwner=f0(),this.reloadQueued=!1,this.reloadSource=null;let e=Ac();this.modes=Object.freeze({board:new Ha(e),system:new qa(e)}),this.mounted=null,this.intersecting=!1,this.visibilityObserver=null}get activeMode(){return this.mounted??(this.systemMode?this.modes.system:this.modes.board)}detachModes(){this.modes.board.detach(),this.modes.system.detach(),this.mounted=null}connectedCallback(){this.#e(),this.queueReload()}disconnectedCallback(){this.visibilityObserver?.disconnect(),this.visibilityObserver=null,this.intersecting=!1,this.reloadOwner.cancel(),this.detachModes(),this.reloadSource=null}#e(){this.visibilityObserver||typeof IntersectionObserver!="function"||(this.visibilityObserver=new IntersectionObserver(e=>{let s=e[e.length-1];s&&(this.intersecting=s.isIntersecting,s.isIntersecting&&this.queueReload())}),this.visibilityObserver.observe(this))}get shown(){return d0({observed:!!this.visibilityObserver,intersecting:this.intersecting,active:this.getAttribute("active")==="true"})}attributeChangedCallback(e,s,r){if(!(!this.isConnected||s===r)){if(e==="workspace"){this.modes.board.setWorkspace(this.workspace);return}if(e==="move-allowed"){this.modes.system.setMoveAllowed(r==="true");return}if(e==="active"){r==="true"&&this.queueReload();return}this.queueReload()}}get workspace(){return this.getAttribute("workspace")==="stackup"?"stackup":"pcb"}get systemMode(){return this.getAttribute("mode")==="system"}queueReload(){let e=this.systemMode?"system":this.getAttribute("bundle-url");if(!e)return;let s=u0({shown:this.shown,mounted:this.mounted,isCurrent:()=>this.mounted?.attachedPort?.isCurrent?.()??!0});e===this.reloadSource&&!s||(this.reloadSource=e,!this.reloadQueued&&(this.reloadQueued=!0,queueMicrotask(()=>{this.reloadQueued=!1,this.isConnected&&this.reload()})))}async reload(){let e=this.getAttribute("bundle-url"),s=this.reloadOwner.begin();if(this.detachModes(),this.systemMode){await this.reloadSystem(s);return}if(!e){this.shadowRoot.innerHTML="<style>:host{display:block;height:100%;font:14px system-ui;color:#94a3b8}</style><div>Semantic bundle URL is missing.</div>";return}await h0(this,s,{owner:this.reloadOwner,bundleUrl:e,loadBundle:p0})}async reloadSystem(e){let{signal:s}=e,r=()=>this.reloadOwner.owns(e)&&this.isConnected;try{this.renderShell();let n=await Ug({root:this.shadowRoot,loadBundle:(i,o)=>p0(i,null,o),isActive:()=>this.getAttribute("active")==="true",onSelectionChange:i=>{s.aborted||this.emit("selectionchange",{selection:i})},onContextMenu:i=>{s.aborted||this.emit("contextmenu",i)},onViewStateChange:i=>{s.aborted||this.emitViewState(i)},onEmphasis:i=>{s.aborted||this.emit("emphasis",{results:i})},onMove:i=>{s.aborted||this.emit("move",i)},onHarness:i=>{if(s.aborted||!i)return;let{type:o,...c}=i;o==="select"?this.emit("harness-select",c):o==="drag"?this.emit("harness-drag",c):o==="route-point"?this.emit("harness-route-point",c):o==="inject-point"?this.emit("harness-inject-point",c):o==="clashes"&&this.emit("harness-clashes",c)}});if(!r()){n?.dispose?.();return}this.mounted=this.modes.system,this.mounted.attach(n,{moveAllowed:this.getAttribute("move-allowed")==="true"});let a=this.getViewState();a&&this.emitViewState(a),this.emitReady({schema:"prism.semantic_viewer_performance.a0",milestone:"system-mounted"})}catch(n){if(!r())return;this.renderError(n),this.emitError(n)}}emit(e,s){this.dispatchEvent(new CustomEvent(`prism-semantic-viewer:${e}`,{bubbles:!0,composed:!0,detail:s}))}renderLoading(){this.shadowRoot.innerHTML='<style>:host{display:block;height:100%;background:#020817;color:#e5e7eb;font:14px system-ui}</style><div style="display:grid;place-items:center;height:100%">Loading semantic visualizer...</div>'}renderShell(){this.shadowRoot.innerHTML=wT()}renderError(e){console.error(e),this.shadowRoot.innerHTML=`
      <style>
        :host{display:block;height:100%;background:#020817;color:#e5e7eb;font:14px system-ui}
        .error{height:100%;display:grid;place-items:center;padding:24px}
        pre{max-width:100%;white-space:pre-wrap;color:#fecaca;background:#111827;border:1px solid #374151;padding:16px}
      </style>
      <div class="error"><pre>${V(e?.stack||e?.message||String(e))}</pre></div>
    `}mountViewer({topology:e,semanticGeometry:s,readiness:r,assetCache:n=null,signal:a}){return Og({root:this.shadowRoot,topology:e,semanticGeometry:s,readiness:r,workspaceScope:"3d",assetCache:n,isActive:()=>this.getAttribute("active")==="true",onSelectionChange:i=>{a.aborted||this.dispatchEvent(new CustomEvent("prism-semantic-viewer:selectionchange",{bubbles:!0,composed:!0,detail:{selection:i}}))},onContextMenu:i=>{a.aborted||this.dispatchEvent(new CustomEvent("prism-semantic-viewer:contextmenu",{bubbles:!0,composed:!0,detail:i}))},onViewStateChange:i=>{a.aborted||this.emitViewState(i)},onPerformanceEvent:i=>{a.aborted||(console.info("[prism-3d-perf]",i),this.dispatchEvent(new CustomEvent("prism-semantic-viewer:performance",{bubbles:!0,composed:!0,detail:i})))}})}publishController(e){this.mounted=this.modes.board,this.mounted.attach(e,{workspace:this.workspace});let s=this.getViewState();s&&this.emitViewState(s)}emitViewState(e){this.dispatchEvent(new CustomEvent("prism-semantic-viewer:viewstatechange",{bubbles:!0,composed:!0,detail:e}))}emitReady(e){console.info("[prism-3d-perf]",e),this.dispatchEvent(new CustomEvent("prism-semantic-viewer:ready",{bubbles:!0,composed:!0,detail:e}))}emitError(e){this.dispatchEvent(new CustomEvent("prism-semantic-viewer:error",{bubbles:!0,detail:{error:e}}))}};Jh(ro.prototype);function b0(){customElements.get("prism-semantic-viewer")||customElements.define("prism-semantic-viewer",ro)}window.__PRISM_SEMANTIC_VIEWER_MANUAL_BOOT__=!0;b0();
