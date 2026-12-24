function Cn(t,e=()=>""){let s=new Map;for(let r of t){let a=`${e(r)}:${JSON.stringify(r.material)}`;s.has(a)||s.set(a,[]),s.get(a).push(r)}return[...s.values()].map(r=>{let n=r.reduce((b,u)=>b+u.position.length/3,0),a=r.reduce((b,u)=>b+u.indices.length,0),i=new Float32Array(n*3),o=new Float32Array(n*3),c=new Uint32Array(n),l=new Uint32Array(n),d=new Uint32Array(a),f=0,p=0,y=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let b of r){let u=b.position.length/3;i.set(b.position,f*3),o.set(b.normal,f*3),c.set(b.netId,f),l.set(b.objectFeatureId,f);for(let g=0;g<b.indices.length;g+=1)d[p+g]=Number(b.indices[g])+f;b.bounds&&(y[0]=Math.min(y[0],b.bounds[0]),y[1]=Math.min(y[1],b.bounds[1]),y[2]=Math.min(y[2],b.bounds[2]),y[3]=Math.max(y[3],b.bounds[3]),y[4]=Math.max(y[4],b.bounds[4]),y[5]=Math.max(y[5],b.bounds[5])),f+=u,p+=b.indices.length}return{position:i,normal:o,netId:c,objectFeatureId:l,indices:d,material:r[0].material,groupKey:e(r[0]),bounds:Number.isFinite(y[0])?y:null}})}function Ds(t){return!t||t.length!==6?null:[t[0]/1e3,-t[4]/1e3,t[2]/1e3,t[3]/1e3,-t[1]/1e3,t[5]/1e3]}function yr(t){let e=t?.min||[0,0,0],s=t?.max||[.08,.0016,.05];return[e[0],-s[2],e[1],s[0],-e[2],s[1]]}function zs(t){let e=t.filter(s=>Array.isArray(s)&&s.length===6);return e.length?e.reduce((s,r)=>[Math.min(s[0],r[0]),Math.min(s[1],r[1]),Math.min(s[2],r[2]),Math.max(s[3],r[3]),Math.max(s[4],r[4]),Math.max(s[5],r[5])],[...e[0]]):null}function ed(t){let e=t.replace("#","");return[0,2,4].map(s=>parseInt(e.slice(s,s+2),16)/255)}var Ym="#c83434",Jm="#4d7fc4",Nn=["#7fc87f","#ce7d2c","#4fcbcb","#db628b","#a7a5c6","#28ccd9","#e8b2a7","#f2eda1","#8dcb81","#ed7c33","#5bc3eb","#f76f8e","#a7a5c6","#28ccd9","#e8b2a7","#f2eda1","#ed7c33","#5bc3eb","#f76f8e","#a7a5c6","#28ccd9","#e8b2a7","#f2eda1","#ed7c33","#5bc3eb","#f76f8e","#a7a5c6","#28ccd9","#e8b2a7","#f2eda1"];function no(t,e=0){if(t==="F.Cu")return Ym;if(t==="B.Cu")return Jm;let s=/^In(\d+)\.Cu$/.exec(String(t||""))?.[1],r=s?Number(s)-1:e;return Nn[(r%Nn.length+Nn.length)%Nn.length]}function td(t,e){if(typeof t?.color=="string"&&/^#[0-9a-fA-F]{6}$/.test(t.color))return[...ed(t.color),1];let s=String(t?.name||""),r=Math.max(0,e.findIndex(n=>n.name===s)-1);return[...ed(no(s,r)),1]}var mr=Object.freeze({gold:[.83,.69,.37,1],silver:[.74,.75,.77,1],copper:[.76,.47,.28,1]});function sd(t){let e=String(t||"").toLowerCase();return/hasl|hal\b|tin|silver|lead/.test(e)?mr.silver:/osp|bare|none/.test(e)?mr.copper:mr.gold}function rd(t,e){let s=String(t?.name||"");return!!s&&(s===e[0]?.name||s===e[e.length-1]?.name)}var ad="prism.viewer_3d.analytic.a0",io={"F.SilkS":"#f2f2f2","B.SilkS":"#dddddd","F.Mask":"#316d4f","B.Mask":"#275840","F.Paste":"#c5cbd3","B.Paste":"#aeb7c2"},Qm="#2f6b4f",Zm={green:"#316d4f",red:"#a5272a",blue:"#1f4f8a",yellow:"#c9a227",white:"#e6e6e6",black:"#1a1a1a",purple:"#5b2d7a"},ey={conductor:"copper",dielectric:"dielectric",solder_mask:"soldermask",silkscreen:"silkscreen",paste:"paste"},ty={copper:"copper",dielectric:"FR4",soldermask:"soldermask",silkscreen:"ink",paste:"paste"};function sy(t,e){let s=String(t?.maskColors?.[e]||"").trim();return/^#[0-9a-f]{6}$/i.test(s)?s:Zm[s.toLowerCase()]||(e==="back"?io["B.Mask"]:io["F.Mask"])}function ry(t,e=null){let s=[...t?.stack?.slices||[]].sort((c,l)=>c.order-l.order),r=c=>Number(c.thickness_nm||0)/1e6,a=s.reduce((c,l)=>c+r(l),0)/2,i=0,o=[];for(let c of s){let l=ey[c.role],d=r(c),f=a-d/2;if(a-=d,!l)continue;let p=String(c.kicad_layer||c.key),y=io[p];l==="copper"&&(y=no(p,p==="F.Cu"||p==="B.Cu"?0:i++)),l==="soldermask"&&(y=sy(e,c.side==="back"?"back":"front")),l==="dielectric"&&(y=c.color||Qm),o.push({id:o.length+1,uid:`layer_${c.key}`,name:p,role:l,z_mm:+f.toFixed(6)||0,thickness_mm:+d.toFixed(6),material:c.material_name||ty[l],color:y||"#8a8a8a",visibility_group:l==="dielectric"?"board":l,stack_index:c.order,side:c.side||null,sliceKey:c.key})}return o}function ny(t){let e=t?.chunks||[],s=e.filter(n=>String(n.slice_key||"").startsWith("dielectric")),r=null;for(let n of s.length?s:e){let a=n.bounds;if(!a)continue;let i=[a.min_x_nm,a.min_y_nm,a.max_x_nm,a.max_y_nm].map(o=>Number(o)/1e6);r=r?[Math.min(r[0],i[0]),Math.min(r[1],i[1]),Math.max(r[2],i[2]),Math.max(r[3],i[3])]:i}return r}var ay=1,id=1073741824;function iy(t,e){let s=t?.body_bounds,r=t?.affine;if(!s||!r)return null;let[n,a,i,o]=[1/0,1/0,-1/0,-1/0];for(let[p,y]of[[s.min_x_nm,s.min_y_nm],[s.max_x_nm,s.min_y_nm],[s.min_x_nm,s.max_y_nm],[s.max_x_nm,s.max_y_nm]]){let b=(r.m11*p+r.m12*y+Number(r.tx_nm))/1e6,u=(r.m21*p+r.m22*y+Number(r.ty_nm))/1e6;[n,a,i,o]=[Math.min(n,b),Math.min(a,u),Math.max(i,b),Math.max(o,u)]}let c=t.body_height_nm?Number(t.body_height_nm)/1e6:1,l=e/2,[d,f]=t.side==="back"?[-l-c,-l]:[l,l+c];return[n,a,d,i,o,f]}function oo(t,e=null){let s=ry(t,e),r=[{id:0,uid:"",name:"",netClass:""}];for(let c of t?.nets||[])c?.name&&r.push({id:r.length,uid:String(c.key||c.name),name:String(c.name),netClass:String(c.net_class||""),aliases:[]});let n=Number(t?.stack?.board_thickness_nm||0)/1e6,a=(t?.components||[]).map((c,l)=>({id:l+1,featureId:ay+l,uid:String(c.source_uid||""),designator:String(c.refdes||""),footprint:String(c.footprint||""),side:c.side||null,nodeIndex:null,meshNames:[],boundsMm:iy(c,n)})),i=ny(t);return{schema:"prism.analytic_scene.a0",bbox:i?{min:[i[0]/1e3,-n/2e3,i[1]/1e3],max:[i[2]/1e3,n/2e3,i[3]/1e3]}:null,componentsZOffsetMm:-n/2,layers:s,copperLayerIds:s.filter(c=>c.role==="copper").map(c=>c.id),nets:r,objectFeatures:[],components:a,tiles:[],barrels:[]}}var ao={green:[.06,.16,.11,.83],red:[.52,.05,.05,.83],blue:[.05,.12,.42,.83],black:[.05,.05,.05,.85],white:[.9,.9,.9,.83],purple:[.3,.1,.4,.83],yellow:[.7,.62,.1,.83]},oy=[.62,.63,.65,1],cy=[.9,.9,.88,1],ly=t=>{let e=t/255;return e<=.04045?e/12.92:((e+.055)/1.055)**2.4};function nd(t){let e=String(t||"").trim().toLowerCase(),s=/^#([0-9a-f]{6})([0-9a-f]{2})?$/.exec(e);if(s){let r=[0,2,4].map(a=>parseInt(s[1].slice(a,a+2),16)),n=s[2]?parseInt(s[2],16)/255:ao.green[3];return[...r.map(a=>+ly(a).toFixed(4)),+n.toFixed(4)]}return[...ao[e]||ao.green]}function od(t){let e=t?.maskColors?.front||"";return{soldermask:{front:nd(e),back:nd(t?.maskColors?.back||e)},paste:[...oy],silkscreen:[...cy]}}var cd=`:host,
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
`;var uy={"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"};function q(t){return String(t??"").replace(/[&<>"']/g,e=>uy[e])}var fy=/\/api\/projects\/([^/]+)\/webgpu-3d\/assets\/([^/]+)\/([^/]+)\/(.+)$/,hy="prism-bundle-cache-a0";var wr="manifest.json",py="prism.bundle_cache_manifest.a0",by="prism-asset-cache",gy=600*1e3,fd=720*60*60*1e3,hd=2*1024*1024*1024;function co(t){let e;try{e=new URL(t,"http://cache.invalid/")}catch{return null}let s=fy.exec(e.pathname);if(!s)return null;let[,r,n,a,i]=s.map(decodeURIComponent);if(i.split("/").some(c=>!c||c==="."||c===".."))return null;let o=e.searchParams.get("viewer")||"";return`${r}/${n}/${a}/${i}${o?`?viewer=${o}`:""}`}function Bn(t){return`a_${encodeURIComponent(t)}`}function ld(t){if(!t.startsWith("a_"))return null;try{return decodeURIComponent(t.slice(2))}catch{return null}}function my(t,e,{maxAgeMs:s=fd,maxBytes:r=hd}={}){let n=new Set,a=[];for(let[o,c]of Object.entries(t))e-Number(c.lastUsed||0)<=s?a.push([o,c]):n.add(o);a.sort((o,c)=>Number(c[1].lastUsed)-Number(o[1].lastUsed));let i=0;for(let[o,c]of a)i+=Number(c.bytes||0),i>r&&n.add(o);return[...n]}function dd(t,e,s){let r=Number(t?.[e]||0);return r>0&&Number(s?.lastUsed||0)<=r}function ud(t={},e={},s={}){let r={};for(let[n,a]of Object.entries(e))dd(s,n,a)||(r[n]=a);for(let[n,a]of Object.entries(t))dd(s,n,a)||Number(a?.lastUsed||0)>=Number(r[n]?.lastUsed||0)&&(r[n]=a);return r}function yy(t,e,s,r=gy){return t.filter(n=>!e.has(n.name)&&!(s-Number(n.lastModified||0)<=r)).map(n=>n.name)}var On=class t{static open(e={}){return t.shared||(t.shared=new t(e)),t.shared}constructor({maxAgeMs:e=fd,maxBytes:s=hd}={}){this.maxAgeMs=e,this.maxBytes=s,this.stats={hits:0,misses:0,bypassed:0,cachedBytes:0,networkBytes:0,writeErrors:0},this.removed={},this.ready=this.init(),this.flushTimer=null}async init(){try{let e=globalThis.navigator?.storage;if(!e?.getDirectory)return null;let r=await(await e.getDirectory()).getDirectoryHandle(hy,{create:!0});if(typeof(await r.getFileHandle(wr,{create:!0})).createWritable!="function")return null;this.directory=r,this.entries=await this.#r();let a=()=>void this.prune().catch(()=>{});return typeof globalThis.requestIdleCallback=="function"?globalThis.requestIdleCallback(a,{timeout:5e3}):setTimeout(a,4e3),globalThis.addEventListener?.("pagehide",()=>void this.flush()),r}catch{return null}}get enabled(){return!!this.directory}async fetchBytes(e,{store:s=!0,signal:r}={}){let n=co(e);if(await this.ready,n&&this.directory){let c=await this.read(n);if(c)return this.stats.hits+=1,this.stats.cachedBytes+=c.byteLength,c;this.stats.misses+=1}else this.stats.bypassed+=1;let a=await fetch(e,{cache:"default",signal:r});if(!a.ok)throw new Error(`Failed to load ${e}: ${a.status}`);let i=await a.arrayBuffer(),o=Number(a.headers.get("content-length")||0);return this.stats.networkBytes+=i.byteLength,s&&n&&this.directory&&(!o||o===i.byteLength)&&this.write(n,i),i}async fetchJson(e,s={}){let r=await this.fetchBytes(e,s);return JSON.parse(new TextDecoder().decode(r))}async peekJson(e){let s=co(e);if(await this.ready,!s||!this.directory)return null;let r=await this.read(s);return r?(this.stats.hits+=1,this.stats.cachedBytes+=r.byteLength,JSON.parse(new TextDecoder().decode(r))):null}async store(e,s){let r=co(e);await this.ready,r&&this.directory&&await this.write(r,s)}async read(e){let s=this.entries[e];if(!s)return null;try{let r=await(await this.directory.getFileHandle(Bn(e))).getFile();return r.size!==s.bytes?null:(s.lastUsed=Date.now(),this.scheduleFlush(),await r.arrayBuffer())}catch{return delete this.entries[e],null}}async write(e,s){let r=s instanceof ArrayBuffer?s.slice(0):s.buffer.slice(s.byteOffset,s.byteOffset+s.byteLength);try{let a=await(await this.directory.getFileHandle(Bn(e),{create:!0})).createWritable();await a.write(r),await a.close(),this.entries[e]={bytes:r.byteLength,lastUsed:Date.now()},this.scheduleFlush()}catch{this.stats.writeErrors+=1}}adopt(e,s){this.directory&&(this.entries[e]={bytes:s,lastUsed:Date.now()},this.scheduleFlush())}async prune(e=Date.now()){if(!this.directory)return[];let s=[];try{await this.#e(async()=>{this.entries=ud(this.entries,await this.#r(),this.removed),s=my(this.entries,e,{maxAgeMs:this.maxAgeMs,maxBytes:this.maxBytes});for(let i of s)delete this.entries[i],this.removed[i]=e,await this.directory.removeEntry(Bn(i)).catch(()=>{});let r=new Set(Object.keys(this.entries).map(Bn)),n=[];for await(let i of this.directory.keys()){if(i===wr||r.has(i))continue;let o=await this.directory.getFileHandle(i).then(c=>c.getFile()).catch(()=>null);n.push({name:i,lastModified:o?.lastModified||0})}let a=yy(n,r,e);for(let i of a){let o=ld(i);o&&(this.removed[o]=e),await this.directory.removeEntry(i).catch(()=>{})}(s.length||a.length)&&await this.#n(this.entries)})}catch{this.stats.writeErrors+=1}return s}async clear(){if(await this.ready,!this.directory)return;let e=Date.now(),s=Object.keys(this.entries||{});this.entries={};try{await this.#e(async()=>{for(let r of[...s,...Object.keys(await this.#r())])this.removed[r]=e;for await(let r of this.directory.keys()){if(r===wr)continue;let n=ld(r);n&&(this.removed[n]=e),await this.directory.removeEntry(r).catch(()=>{})}await this.#n({})})}catch{this.stats.writeErrors+=1}}summary(){let e=Object.values(this.entries||{});return{enabled:this.enabled,files:e.length,bytes:e.reduce((s,r)=>s+Number(r.bytes||0),0),...this.stats}}scheduleFlush(){this.flushTimer||(this.flushTimer=setTimeout(()=>{this.flushTimer=null,this.flush()},1e3))}#e(e){let s=globalThis.navigator?.locks;return typeof s?.request!="function"?e():s.request(by,e)}async#r(){try{let s=await(await(await this.directory.getFileHandle(wr,{create:!0})).getFile()).text();return s?JSON.parse(s).entries||{}:{}}catch{return{}}}async#n(e){let r=await(await this.directory.getFileHandle(wr,{create:!0})).createWritable();await r.write(JSON.stringify({schema:py,entries:e})),await r.close()}async flush(){if(this.directory)try{await this.#e(async()=>{this.entries=ud(this.entries,await this.#r(),this.removed),await this.#n(this.entries)})}catch{this.stats.writeErrors+=1}}};function wy(t,e){if(!e)return t;let s=new URL(t);return s.searchParams.set("viewer",e),s.toString()}function pd(t,e,s,r){let n=new URL(s.asset_base||"./",e),a=structuredClone(t||{}),i=o=>!o||typeof o!="string"?o:wy(new URL(o,n).toString(),r);for(let o of["assets","semantic_gltf","schematic_world","schematic_vector","schematic_scene","bom"]){let c=a[o];if(!(!c||typeof c!="object"))for(let[l,d]of Object.entries(c))c[l]=i(d)}return a}function lo(t){return(t?.readiness?.stage||"semantic-ready")==="semantic-ready"&&(t?.readiness?.progress??100)>=100}var ge=(t,e,s)=>Math.max(e,Math.min(s,t)),Fn=(t,e,s)=>t+(e-t)*s;function Ae(t,e){return[t[0]+e[0],t[1]+e[1],t[2]+e[2]]}function Ln(t,e){return[t[0]-e[0],t[1]-e[1],t[2]-e[2]]}function me(t,e){return[t[0]*e,t[1]*e,t[2]*e]}function vy(t){return Math.hypot(t[0],t[1],t[2])}function ot(t){let e=vy(t)||1;return me(t,1/e)}function tt(t,e){return[t[1]*e[2]-t[2]*e[1],t[2]*e[0]-t[0]*e[2],t[0]*e[1]-t[1]*e[0]]}function Xe(t,e){return t[0]*e[0]+t[1]*e[1]+t[2]*e[2]}function bd(t,e){let s=e/2,r=Math.sin(s),n=ot(t);return[n[0]*r,n[1]*r,n[2]*r,Math.cos(s)]}function Pn(t,e){return[t[3]*e[0]+t[0]*e[3]+t[1]*e[2]-t[2]*e[1],t[3]*e[1]-t[0]*e[2]+t[1]*e[3]+t[2]*e[0],t[3]*e[2]+t[0]*e[1]-t[1]*e[0]+t[2]*e[3],t[3]*e[3]-t[0]*e[0]-t[1]*e[1]-t[2]*e[2]]}function uo(t,e){let s=[e[0],e[1],e[2],0],r=[-t[0],-t[1],-t[2],t[3]];return Pn(Pn(t,s),r).slice(0,3)}function Dt(t,e){let s=new Float32Array(16);for(let r=0;r<4;r+=1)for(let n=0;n<4;n+=1)s[r*4+n]=t[n]*e[r*4]+t[4+n]*e[r*4+1]+t[8+n]*e[r*4+2]+t[12+n]*e[r*4+3];return s}function jn(t,e,s){let r=ot(Ln(t,e)),n=ot(tt(s,r)),a=tt(r,n);return new Float32Array([n[0],a[0],r[0],0,n[1],a[1],r[1],0,n[2],a[2],r[2],0,-Xe(n,t),-Xe(a,t),-Xe(r,t),1])}function gd(t,e,s,r){let n=1/Math.tan(t/2);return new Float32Array([n/e,0,0,0,0,n,0,0,0,0,s/(r-s),-1,0,0,s*r/(r-s),0])}function Un(t,e,s,r){return new Float32Array([2/t,0,0,0,0,2/e,0,0,0,0,1/(r-s),0,0,0,1,1])}function fo(t){return[(t[0]+t[3])/2,(t[1]+t[4])/2,(t[2]+t[5])/2]}function zt(t){return Math.max(.001,Math.hypot(t[3]-t[0],t[4]-t[1],t[5]-t[2])/2)}var xr=.65,xy=.2,My=2;function Dn(t){let e=Number(t);return!Number.isFinite(e)||e<=0?xr:ge(e,xy,My)}var vr=class{constructor(e){let s=fo(e),r=zt(e);this.focus=[...s],this.targetFocus=[...s],this.azimuth=-.62,this.targetAzimuth=this.azimuth,this.polar=.72,this.targetPolar=this.polar,this.distance=r*2.8,this.targetDistance=this.distance,this.fov=Math.PI/4,this.orthoScale=2*this.distance*Math.tan(this.fov/2),this.targetOrthoScale=this.orthoScale,this.sceneRadius=r,this.orthographic=!1,this.navigationSensitivity=xr,this._orbitPivot=null}setNavigationSensitivity(e){return this.navigationSensitivity=Dn(e),this.navigationSensitivity}update(e){let s=1-Math.exp(-e*14);this.focus=this.focus.map((r,n)=>Fn(r,this.targetFocus[n],s)),this.azimuth=wd(this.azimuth,this.targetAzimuth,s),this.polar=wd(this.polar,this.targetPolar,s),this.distance=Fn(this.distance,this.targetDistance,s),this.orthoScale=Fn(this.orthoScale,this.targetOrthoScale,s),this.settled()&&this.snap()}settled(){let e=Math.max(this.distance,1e-9),s=(r,n,a)=>Math.abs(r-n)<=a;return this.focus.every((r,n)=>s(r,this.targetFocus[n],1e-5*e))&&Math.abs(Math.atan2(Math.sin(this.targetAzimuth-this.azimuth),Math.cos(this.targetAzimuth-this.azimuth)))<=1e-5&&Math.abs(Math.atan2(Math.sin(this.targetPolar-this.polar),Math.cos(this.targetPolar-this.polar)))<=1e-5&&s(this.distance,this.targetDistance,1e-5*e)&&s(this.orthoScale,this.targetOrthoScale,1e-5*Math.max(this.orthoScale,1e-9))}snap(){this.focus=[...this.targetFocus],this.azimuth=this.targetAzimuth,this.polar=this.targetPolar,this.distance=this.targetDistance,this.orthoScale=this.targetOrthoScale}basis(){return md(this.azimuth,this.polar)}targetBasis(){return md(this.targetAzimuth,this.targetPolar)}matrix(e,s,r=!1,n=1){let a=Math.max(.01,e/Math.max(1,s)),i=!!(r||this.orthographic),{up:o,back:c}=this.basis(),l=i?Math.max(this.distance,this.sceneRadius*4):this.distance,d=Ae(this.focus,me(c,l)),f=jn(d,this.focus,o),p=Math.max(this.sceneRadius*5e-5,Math.min(this.distance*.05,Math.max(this.distance*.01,this.distance-this.sceneRadius*3.5))),y=i?Un(this.orthoScale*n*a,this.orthoScale*n,-this.sceneRadius*40,this.sceneRadius*40):gd(this.fov,a,p,this.distance+this.sceneRadius*4.5);return Dt(y,f)}setOrthographic(e){let s=!!e;if(this.orthographic===s)return;let r=Math.tan(this.fov/2);s?(this.targetOrthoScale=ge(2*this.targetDistance*r,this.sceneRadius*.004,this.sceneRadius*24),this.orthoScale=this.targetOrthoScale):(this.targetDistance=ge(this.targetOrthoScale/(2*r),this.sceneRadius*.004,this.sceneRadius*48),this.distance=this.targetDistance),this.orthographic=s,this._orbitPivot=null}screenRay(e,s,r,n,a=!1){let i=Math.max(.01,r/Math.max(1,n)),o=!!(a||this.orthographic),{right:c,up:l,back:d}=this.targetBasis();if(o){let b=this.targetOrthoScale*.5,u=Math.max(this.targetDistance,this.sceneRadius*4);return{origin:Ae(Ae(this.targetFocus,Ae(me(c,e*b*i),me(l,s*b))),me(d,u)),direction:me(d,-1)}}let f=Math.tan(this.fov/2),p=Ae(this.targetFocus,me(d,this.targetDistance)),y=ot(Ae(Ae(me(c,e*f*i),me(l,s*f)),me(d,-1)));return{origin:p,direction:y}}planePoint(e,s,r,n,a=!1,i=null,o=null){let c=!!(a||this.orthographic),l=i??this.targetFocus[2],{origin:d,direction:f}=this.screenRay(e,s,r,n,c);if(Math.abs(f[2])>.08){let g=(l-d[2])/f[2],h=Math.max(this.targetDistance*4,this.sceneRadius*8);if(g>0&&g<h){let m=Ae(d,me(f,g));if(!o||m[0]>=o[0]&&m[0]<=o[3]&&m[1]>=o[1]&&m[1]<=o[4])return m}}if(o)return null;let p=Math.max(.01,r/Math.max(1,n)),{right:y,up:b}=this.targetBasis(),u=c?this.targetOrthoScale*.5:this.targetDistance*Math.tan(this.fov/2);return Ae(this.targetFocus,Ae(me(y,e*u*p),me(b,s*u)))}beginOrbitPivot(e,s,r,n,a=!1,i=null){if(this._orbitPivot=null,!i)return null;let o=this.sceneRadius*.35,c=[i[0]-o,i[1]-o,i[2]-o,i[3]+o,i[4]+o,i[5]+o],l=(i[2]+i[5])*.5,d=this.planePoint(e,s,r,n,a,l,c);if(!d)return null;let{right:f,up:p,back:y}=this.targetBasis(),b=Ln(this.targetFocus,d);return this._orbitPivot={point:d,local:[Xe(b,f),Xe(b,p),Xe(b,y)]},d}clearOrbitPivot(){this._orbitPivot=null}targetMatrix(e,s,r=!1,n=0){let a=(l,d)=>d+(d-l)*n,i=[this.focus,this.azimuth,this.polar,this.distance,this.orthoScale];this.focus=this.focus.map((l,d)=>a(l,this.targetFocus[d]));let o=(l,d)=>d+Math.atan2(Math.sin(d-l),Math.cos(d-l))*n;this.azimuth=o(this.azimuth,this.targetAzimuth),this.polar=o(this.polar,this.targetPolar),this.distance=Math.max(this.sceneRadius*.001,a(this.distance,this.targetDistance)),this.orthoScale=Math.max(this.sceneRadius*.001,a(this.orthoScale,this.targetOrthoScale));let c=this.matrix(e,s,r);return[this.focus,this.azimuth,this.polar,this.distance,this.orthoScale]=i,c}moving(){let e=(s,r)=>Math.abs(s-r)<=Math.max(1e-9,Math.abs(r)*1e-4);return!(this.focus.every((s,r)=>e(s,this.targetFocus[r]))&&e(this.azimuth,this.targetAzimuth)&&e(this.polar,this.targetPolar)&&e(this.distance,this.targetDistance)&&e(this.orthoScale,this.targetOrthoScale))}orbit(e,s){let r=Math.sin(this.targetPolar)<0?-1:1,n=.006*this.navigationSensitivity;if(this.targetAzimuth-=r*e*n,this.targetPolar=yd(this.targetPolar-s*n),this._orbitPivot){let{right:a,up:i,back:o}=this.targetBasis(),[c,l,d]=this._orbitPivot.local;this.targetFocus=Ae(this._orbitPivot.point,Ae(Ae(me(a,c),me(i,l)),me(o,d)))}}isBelow(){return Math.cos(this.targetPolar)<0}pan(e,s,r,n=!1){this._orbitPivot=null;let a=!!(n||this.orthographic),{right:i,up:o}=this.targetBasis(),c=(a?this.targetOrthoScale/Math.max(1,r):2*this.targetDistance*Math.tan(this.fov/2)/Math.max(1,r))*this.navigationSensitivity,l=Ae(me(i,-e*c),me(o,s*c));this.targetFocus=Ae(this.targetFocus,l)}dolly(e,s=!1){this._orbitPivot=null;let r=!!(s||this.orthographic),n=Math.exp(e*.0028),a=Math.tan(this.fov/2);r?(this.targetOrthoScale=ge(this.targetOrthoScale*n,this.sceneRadius*.004,this.sceneRadius*24),this.targetDistance=ge(this.targetOrthoScale/(2*a),this.sceneRadius*.004,this.sceneRadius*48)):(this.targetDistance=ge(this.targetDistance*n,this.sceneRadius*.004,this.sceneRadius*48),this.targetOrthoScale=ge(2*this.targetDistance*a,this.sceneRadius*.004,this.sceneRadius*24))}dollyAt(e,s,r,n,a,i=!1,o=null){let c=!!(i||this.orthographic),l=c?this.targetOrthoScale:this.targetDistance,d=this.planePoint(s,r,n,a,c,o);this.dolly(e,c);let f=c?this.targetOrthoScale:this.targetDistance;if(!d||!(l>1e-12)||f===l)return;let p=f/l;this.targetFocus=Ae(d,me(Ln(this.targetFocus,d),p))}frame(e){if(!e)return;this._orbitPivot=null;let s=zt(e);this.targetFocus=fo(e),this.targetDistance=Math.max(s*2.8,this.sceneRadius*.02),this.targetOrthoScale=Math.max(2*this.targetDistance*Math.tan(this.fov/2),this.sceneRadius*.02)}setFocus(e){this._orbitPivot=null,this.targetFocus=[...e]}isAlignedWith(e,s=!1,r=.04){let{back:n}=this.targetBasis(),a=s?-1:1;return Xe(n,e==="x"?[a,0,0]:e==="y"?[0,a,0]:[0,0,a])>=1-r}setAxis(e,s=!1){this._orbitPivot=null,e==="z"?(this.targetAzimuth=0,this.targetPolar=s?Math.PI:0):e==="x"?(this.targetAzimuth=s?-Math.PI/2:Math.PI/2,this.targetPolar=Math.PI/2):(this.targetAzimuth=s?0:Math.PI,this.targetPolar=Math.PI/2)}rotateZ(e=1){this._orbitPivot=null,this.targetAzimuth+=e*Math.PI/2}flip(){this._orbitPivot=null,this.targetPolar=yd(Math.PI-this.targetPolar)}};function md(t,e){let s=Math.sin(e),r=Math.cos(e),n=ot([s*Math.sin(t),-s*Math.cos(t),r]),a=ot([Math.cos(t),Math.sin(t),0]),i=ot(tt(n,a));return{right:a,up:i,back:n}}function yd(t){return Math.atan2(Math.sin(t),Math.cos(t))}function wd(t,e,s){let r=Math.atan2(Math.sin(e-t),Math.cos(e-t));return t+r*s}var zn=class t{static async create(e,s,r={}){let n=await fetch(s,{cache:"default"});if(!n.ok)throw new Error(`Failed to load BoM ${s}: ${n.status}`);let a=await n.json();if(a.schema!=="prism.bom_a0")throw new Error(`Unsupported BoM schema: ${a.schema||"missing"}`);let i=new t(e,a,r);return i.render(),i}constructor(e,s,r){this.container=e,this.payload=s,this.callbacks=r,this.query="",this.selectedRowId="",this.selectedReference="",this.rowsById=new Map((s.rows||[]).map(n=>[n.id,n])),this.componentIndex=new Map(Object.entries(s.componentIndex||{}))}setSelectionByReference(e,s={}){let r=this.componentIndex.get(e);r&&(this.selectedReference=e,this.selectedRowId=r.rowId,this.renderContent(),s.scroll&&this.container.querySelector(`[data-row-id="${Ey(r.rowId)}"]`)?.scrollIntoView({block:"center",behavior:"smooth"}))}clearSelection(){this.selectedReference="",this.selectedRowId="",this.renderContent()}render(){let e=this.filteredRows();this.container.innerHTML=`
      <section class="bom-workspace">
        <header class="bom-toolbar">
          <div>
            <p class="eyebrow">Prism BoM A0</p>
            <h2>Bill of Materials</h2>
            <span data-bom-count>${e.length} of ${(this.payload.rows||[]).length} grouped rows \xB7 ${(this.payload.components||[]).length} components</span>
          </div>
          <label class="bom-search">
            <span>Search</span>
            <input id="bom-search" type="search" value="${q(this.query)}" placeholder="Reference, value, footprint, manufacturer..." />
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
            <tr>${s.map(n=>`<th>${q(n)}</th>`).join("")}</tr>
          </thead>
          <tbody>
            ${e.map(n=>this.rowHtml(n,s)).join("")}
          </tbody>
        </table>
      </div>
      ${r?`<aside class="bom-detail">${this.detailHtml(r)}</aside>`:""}
    `}filteredRows(){let e=this.query.trim().toLowerCase(),s=this.payload.rows||[];return e?s.filter(r=>JSON.stringify(r).toLowerCase().includes(e)):s}rowHtml(e,s){return`
      <tr class="${e.id===this.selectedRowId?"selected":""}" data-row-id="${q(e.id)}">
        ${s.map(n=>{let a=e.fields?.[n]||"";return n==="Reference"?`<td class="bom-reference-cell">${(e.references||[]).map(i=>`
              <button class="bom-ref-chip ${i===this.selectedReference?"active":""}" data-reference="${q(i)}">${q(i)}</button>
            `).join("")}</td>`:!a&&Sy(n)?'<td><span class="bom-missing">Missing</span></td>':`<td title="${q(a)}">${q(a)}</td>`}).join("")}
      </tr>
    `}detailHtml(e){let s=ky(e,this.payload.displayColumns||[],this.payload.extraColumns||[]);return`
      <div class="bom-detail-head">
        <p class="eyebrow">Line item</p>
        <h3>${q((e.references||[]).join(", "))}</h3>
        <span>${e.qty} component${e.qty===1?"":"s"}${e.dnp?" \xB7 DNP":""}</span>
      </div>
      <div class="bom-ref-list">
        ${(e.references||[]).map(r=>`
          <button class="bom-ref-chip detail ${r===this.selectedReference?"active":""}" data-reference="${q(r)}">${q(r)}</button>
        `).join("")}
      </div>
      <dl class="bom-field-list">
        ${s.map(([r,n])=>`
          <div>
            <dt>${q(r)}</dt>
            <dd>${q(n)}</dd>
          </div>
        `).join("")}
      </dl>
    `}bind(){let e=this.container.querySelector("#bom-search");e?.addEventListener("input",()=>{this.query=e.value,this.renderContent()}),this.bindContent(this.container)}bindContent(e){e.querySelectorAll("[data-row-id]").forEach(s=>{s.addEventListener("click",r=>{r.target.closest("[data-reference]")||(this.selectedRowId=s.dataset.rowId,this.selectedReference="",this.renderContent())})}),e.querySelectorAll("[data-reference]").forEach(s=>{s.addEventListener("click",r=>{r.stopPropagation();let n=s.dataset.reference;this.setSelectionByReference(n),this.callbacks.onSelectReference?.(n)})})}};function ky(t,e,s){let r=[],n=new Set(["Reference","Qty"].map(ho));for(let i of e){if(i==="Reference"||i==="Qty")continue;let o=t.fields?.[i]||"";o&&(r.push([i,o]),n.add(ho(i)))}let a=t.canonicalFields||{};for(let i of s){let o=a[i]||"";if(!o)continue;let c=ho(i);n.has(c)||(n.add(c),r.push([i,o]))}return r}function ho(t){return String(t||"").toLowerCase().replace(/[\s_\-()[\]/]+/g,"")}function Sy(t){return["Manufacturer Part Number","Vendor Part Number","Datasheet","Footprint","Value"].includes(t)}function Ey(t){return String(t).replace(/["\\]/g,"\\$&")}function vd(t,e=new Map){let s=new Map;for(let n of t||[]){let a=String(n?.designator||"");if(!a)continue;let i=s.get(a)||{reference:a,featureIds:new Set,modelCount:0},o=Number(n?.featureId)||0;o>0&&i.featureIds.add(o),s.set(a,i)}for(let[n,a]of e||[]){let i=s.get(String(n));i&&(i.modelCount=Math.max(i.modelCount,Number(a)||0))}let r=new Map;for(let[n,a]of s)r.set(n,{reference:n,featureIds:[...a.featureIds].sort((i,o)=>i-o),ambiguous:a.featureIds.size>1||a.modelCount>1});return r}function po(t,e){let s=[...new Set((Array.isArray(t)?t:[]).map(c=>String(c||"")).filter(Boolean))],r=[],n=[],a=[],i=new Set,o=new Set;for(let c of s){let l=e.get(c);if(!l){a.push(c);continue}if(l.ambiguous){n.push(c);continue}r.push(c),o.add(c);for(let d of l.featureIds)i.add(d)}return{requested:s,applied:r,ambiguous:n,unknown:a,hiddenFeatureIds:i,hiddenReferences:o}}function Gn(t,e){return!!t&&e.has(String(t))}function xd(t,e,s=new Set){let r=new Set([...e||[]].map(String)),n=new Set(s),a=new Set;for(let[i,o]of t){let c=r.has(i)?a:n;for(let l of o.featureIds)c.add(l)}for(let i of n)a.delete(i);return{hiddenFeatureIds:n,shownFeatureIds:a}}function Ty(t){return 2e3*4**(Math.max(1,Math.floor(Number(t)||0))-1)}function Md(t,e){let s=Math.max(0,Math.floor(Number(t)||0))+1;return{failures:s,retryAt:Number(e)+Ty(s)}}function bo(t,e,s){return Math.max(0,Math.floor(Number(e)||0))<3&&Number(t)>=Number(s)}function kd(t){(t.showBoard||t.showComponents)&&(t.savedShowBoard=t.showBoard,t.savedShowComponents=t.showComponents),t.showBoard=!1,t.showComponents=!1}function Sd(t){t.showBoard=t.savedShowBoard!==!1,t.showComponents=t.savedShowComponents!==!1}function Ed(t,e,s){s&&!e?(t.preIsolationShowBoard=t.showBoard,t.showBoard=!1):!s&&e&&(typeof t.preIsolationShowBoard=="boolean"&&(t.showBoard=t.preIsolationShowBoard),t.preIsolationShowBoard=null)}function Td(t,e,s){let r=!!e,n=r&&!!t.isolateNet;return n&&s(),t.showBoard=r,t.savedShowBoard=r,n&&(t.preIsolationShowBoard=null),n}function Kn(t){let e=new Set;if(t==null)return e;for(let s of t){let r=Number(s);!Number.isInteger(r)||r<=0||r>4294967295||e.add(r)}return e}var Mr=64,Ad=1,Ay=0,kr=`
fn netEmphasized(id: u32) -> bool {
  return id != 0u && id < arrayLength(&netMask) && netMask[id] != 0u;
}
`,Sr=Kn;function Id(t,e=0){let s=0;for(let n of Sr(t))s=Math.max(s,n);let r=Mr;for(;r<s+1;)r*=2;return Math.max(r,Math.floor(e)||0)}function _d(t,e,s=null,r=null){let n=Math.max(Mr,Math.floor(e)||0),a=new Uint32Array(n);a.fill(Ay);let i=0;for(let o of Sr(t)){let c=r?.get(o)??i;o<n&&(a[o]=s?.length?mo(s[c%s.length]):Ad),i+=1}return a}function Rd(t,e){let s=Sr(e);for(let a of[...t.keys()])s.has(a)||t.delete(a);let r=new Set(t.values()),n=0;for(let a of s)if(!t.has(a)){for(;r.has(n);)n+=1;t.set(a,n),r.add(n)}return t}var Er=Object.freeze(["#3B82F6","#F59E0B","#EC4899","#10B981","#8B5CF6","#F97316","#06B6D4","#84CC16"]);function ks(t,e){return!Array.isArray(t)||!e?null:t.find(s=>s.name===e||Array.isArray(s.aliases)&&s.aliases.includes(e))||null}function Nd(t,e){let s=new Set;if(!Array.isArray(t)||!Array.isArray(e))return s;for(let r of e){if(!r)continue;let n=r.netUid&&t.find(i=>i.uid===r.netUid)||r.netName&&ks(t,r.netName),a=Number(n?.id);Number.isInteger(a)&&a>0&&s.add(a)}return s}var go=Object.freeze([[.08,1,.2],[1,.72,.1],[.2,.75,1],[1,.3,.75],[.65,.45,1],[1,.45,.2],[.3,1,.85],[.95,.95,.3]]),Cd=`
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
`;function mo(t){let e=null;return Array.isArray(t)&&t.length>=3&&t.slice(0,3).every(s=>Number.isFinite(Number(s)))?e=t.slice(0,3).map(s=>Math.round(Math.min(1,Math.max(0,Number(s)))*255)):typeof t=="string"&&/^#[0-9a-f]{6}$/i.test(t)&&(e=[1,3,5].map(s=>parseInt(t.slice(s,s+2),16))),e?(1<<24|e[0]<<16|e[1]<<8|e[2])>>>0:Ad}function Bd(t){let e=1;for(let r of t)for(let n of r?.keys()||[])e=Math.max(e,n+1);let s=new Uint32Array(Math.max(Mr,t.length*e));return t.forEach((r,n)=>{for(let[a,i]of r||[])Number.isInteger(a)&&a>0&&(s[n*e+a]=i>>>0)}),{stride:e,data:s}}function Iy(t){return(typeof t.composedPath=="function"?t.composedPath():[])[0]??t.target??null}function Od(t){let e=Iy(t);if(!e||typeof e!="object")return!1;let s=typeof e.tagName=="string"?e.tagName.toUpperCase():"";return s==="INPUT"||s==="TEXTAREA"||s==="SELECT"||e.isContentEditable===!0}function Pd(t){return!!(t.metaKey||t.ctrlKey)}var Fd=class{_listeners={};addEventListener(t,e){let s=this._listeners;return s[t]===void 0&&(s[t]=[]),s[t].indexOf(e)===-1&&s[t].push(e),this}removeEventListener(t,e){let s=this._listeners[t];if(s!==void 0){let r=s.indexOf(e);r!==-1&&s.splice(r,1)}return this}dispatchEvent(t){let e=this._listeners[t.type];if(e!==void 0){let s=e.slice(0);for(let r=0,n=s.length;r<n;r++)s[r].call(this,t)}return this}dispose(){for(let t in this._listeners)delete this._listeners[t]}},Kt=class{_disposed=!1;_name;_parent;_child;_attributes;constructor(t,e,s,r={}){if(this._name=t,this._parent=e,this._child=s,this._attributes=r,!e.isOnGraph(s))throw new Error("Cannot connect disconnected graphs.")}getName(){return this._name}getParent(){return this._parent}getChild(){return this._child}setChild(t){return this._child=t,this}getAttributes(){return this._attributes}dispose(){this._disposed||(this._parent._destroyRef(this),this._disposed=!0)}isDisposed(){return this._disposed}},yo=class extends Fd{_emptySet=new Set;_edges=new Set;_parentEdges=new Map;_childEdges=new Map;listEdges(){return Array.from(this._edges)}listParentEdges(t){return Array.from(this._childEdges.get(t)||this._emptySet)}listParents(t){let e=new Set;for(let s of this.listParentEdges(t))e.add(s.getParent());return Array.from(e)}listChildEdges(t){return Array.from(this._parentEdges.get(t)||this._emptySet)}listChildren(t){let e=new Set;for(let s of this.listChildEdges(t))e.add(s.getChild());return Array.from(e)}disconnectParents(t,e){for(let s of this.listParentEdges(t))(!e||e(s.getParent()))&&s.dispose();return this}_createEdge(t,e,s,r){let n=new Kt(t,e,s,r);this._edges.add(n);let a=n.getParent();this._parentEdges.has(a)||this._parentEdges.set(a,new Set),this._parentEdges.get(a).add(n);let i=n.getChild();return this._childEdges.has(i)||this._childEdges.set(i,new Set),this._childEdges.get(i).add(n),n}_destroyEdge(t){return this._edges.delete(t),this._parentEdges.get(t.getParent()).delete(t),this._childEdges.get(t.getChild()).delete(t),this}},Ke=class{list=[];constructor(t){if(t)for(let e of t)this.list.push(e)}add(t){this.list.push(t)}remove(t){let e=this.list.indexOf(t);e>=0&&this.list.splice(e,1)}removeChild(t){let e=[];for(let s of this.list)s.getChild()===t&&e.push(s);for(let s of e)this.remove(s);return e}listRefsByChild(t){let e=[];for(let s of this.list)s.getChild()===t&&e.push(s);return e}values(){return this.list}},Ee=class{set=new Set;map=new Map;constructor(t){if(t)for(let e of t)this.add(e)}add(t){let e=t.getChild();this.removeChild(e),this.set.add(t),this.map.set(e,t)}remove(t){this.set.delete(t),this.map.delete(t.getChild())}removeChild(t){let e=this.map.get(t)||null;return e&&this.remove(e),e}getRefByChild(t){return this.map.get(t)||null}values(){return Array.from(this.set)}},je=class{map={};constructor(t){t&&Object.assign(this.map,t)}set(t,e){this.map[t]=e}delete(t){delete this.map[t]}get(t){return this.map[t]||null}keys(){return Object.keys(this.map)}values(){return Object.values(this.map)}},ve=Symbol("attributes"),Gt=Symbol("immutableKeys"),Ld=class jd extends Fd{_disposed=!1;graph;[ve];[Gt];constructor(e){super(),this.graph=e,this[Gt]=new Set,this[ve]=this._createAttributes()}getDefaults(){return{}}_createAttributes(){let e=this.getDefaults(),s={};for(let r in e){let n=e[r];if(n instanceof jd){let a=this.graph._createEdge(r,this,n);this[Gt].add(r),s[r]=a}else s[r]=n}return s}isOnGraph(e){return this.graph===e.graph}isDisposed(){return this._disposed}dispose(){this._disposed||(this.graph.listChildEdges(this).forEach(e=>e.dispose()),this.graph.disconnectParents(this),this._disposed=!0,this.dispatchEvent({type:"dispose"}))}detach(){return this.graph.disconnectParents(this),this}swap(e,s){for(let r in this[ve]){let n=this[ve][r];if(n instanceof Kt){let a=n;a.getChild()===e&&this.setRef(r,s,a.getAttributes())}else if(n instanceof Ke)for(let a of n.listRefsByChild(e)){let i=a.getAttributes();this.removeRef(r,e),this.addRef(r,s,i)}else if(n instanceof Ee){let a=n.getRefByChild(e);if(a){let i=a.getAttributes();this.removeRef(r,e),this.addRef(r,s,i)}}else if(n instanceof je)for(let a of n.keys()){let i=n.get(a);i.getChild()===e&&this.setRefMap(r,a,s,i.getAttributes())}}return this}get(e){return this[ve][e]}set(e,s){return this[ve][e]=s,this.dispatchEvent({type:"change",attribute:e})}getRef(e){let s=this[ve][e];return s?s.getChild():null}setRef(e,s,r){if(this[Gt].has(e))throw new Error(`Cannot overwrite immutable attribute, "${e}".`);let n=this[ve][e];if(n&&n.dispose(),!s)return this;let a=this.graph._createEdge(e,this,s,r);return this[ve][e]=a,this.dispatchEvent({type:"change",attribute:e})}listRefs(e){return this.assertRefList(e).values().map(s=>s.getChild())}addRef(e,s,r){let n=this.graph._createEdge(e,this,s,r);return this.assertRefList(e).add(n),this.dispatchEvent({type:"change",attribute:e})}removeRef(e,s){let r=this.assertRefList(e);if(r instanceof Ke)for(let n of r.listRefsByChild(s))n.dispose();else{let n=r.getRefByChild(s);n&&n.dispose()}return this}assertRefList(e){let s=this[ve][e];if(s instanceof Ke||s instanceof Ee)return s;throw new Error(`Expected RefList or RefSet for attribute "${e}"`)}listRefMapKeys(e){return this.assertRefMap(e).keys()}listRefMapValues(e){return this.assertRefMap(e).values().map(s=>s.getChild())}getRefMap(e,s){let r=this.assertRefMap(e).get(s);return r?r.getChild():null}setRefMap(e,s,r,n){let a=this.assertRefMap(e),i=a.get(s);if(i&&i.dispose(),!r)return this;n=Object.assign(n||{},{key:s});let o=this.graph._createEdge(e,this,r,{...n,key:s});return a.set(s,o),this.dispatchEvent({type:"change",attribute:e,key:s})}assertRefMap(e){let s=this[ve][e];if(s instanceof je)return s;throw new Error(`Expected RefMap for attribute "${e}"`)}dispatchEvent(e){return super.dispatchEvent({...e,target:this}),this.graph.dispatchEvent({...e,target:this,type:`node:${e.type}`}),this}_destroyRef(e){let s=e.getName();if(this[ve][s]===e)this[ve][s]=null,this[Gt].has(s)&&e.getChild().dispose();else if(this[ve][s]instanceof Ke)this[ve][s].remove(e);else if(this[ve][s]instanceof Ee)this[ve][s].remove(e);else if(this[ve][s]instanceof je){let r=this[ve][s];for(let n of r.keys())r.get(n)===e&&r.delete(n)}else return;this.graph._destroyEdge(e),this.dispatchEvent({type:"change",attribute:s})}};var Hd="v4.4.2",Ht="@glb.bin",D=(function(t){return t.ACCESSOR="Accessor",t.ANIMATION="Animation",t.ANIMATION_CHANNEL="AnimationChannel",t.ANIMATION_SAMPLER="AnimationSampler",t.BUFFER="Buffer",t.CAMERA="Camera",t.MATERIAL="Material",t.MESH="Mesh",t.PRIMITIVE="Primitive",t.PRIMITIVE_TARGET="PrimitiveTarget",t.NODE="Node",t.ROOT="Root",t.SCENE="Scene",t.SKIN="Skin",t.TEXTURE="Texture",t.TEXTURE_INFO="TextureInfo",t})({});var _y=(function(t){return t.ARRAY_BUFFER="ARRAY_BUFFER",t.ELEMENT_ARRAY_BUFFER="ELEMENT_ARRAY_BUFFER",t.INVERSE_BIND_MATRICES="INVERSE_BIND_MATRICES",t.OTHER="OTHER",t.SPARSE="SPARSE",t})({}),bt=(function(t){return t[t.R=4096]="R",t[t.G=256]="G",t[t.B=16]="B",t[t.A=1]="A",t})({});var Ry=class extends Float32Array{constructor(){throw super(),new Error("Unsupported typed array instantiation.")}},Jn={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5131:typeof Float16Array<"u"?Float16Array:Ry,5126:Float32Array,5130:Float64Array},re=class{static createBufferFromDataURI(t){if(typeof Buffer>"u"){let e=atob(t.split(",")[1]),s=new Uint8Array(e.length);for(let r=0;r<e.length;r++)s[r]=e.charCodeAt(r);return s}else{let e=t.split(",")[1],s=t.indexOf("base64")>=0;return Buffer.from(e,s?"base64":"utf8")}}static encodeText(t){return new TextEncoder().encode(t)}static decodeText(t){return new TextDecoder().decode(t)}static concat(t){let e=0;for(let n of t)e+=n.byteLength;let s=new Uint8Array(e),r=0;for(let n of t)s.set(n,r),r+=n.byteLength;return s}static pad(t,e=0){let s=this.padNumber(t.byteLength);if(s===t.byteLength)return t;let r=new Uint8Array(s);if(r.set(t),e!==0)for(let n=t.byteLength;n<s;n++)r[n]=e;return r}static padNumber(t){return Math.ceil(t/4)*4}static equals(t,e){if(t===e)return!0;if(t.byteLength!==e.byteLength)return!1;let s=t.byteLength;for(;s--;)if(t[s]!==e[s])return!1;return!0}static toView(t,e=0,s=1/0){return new Uint8Array(t.buffer,t.byteOffset+e,Math.min(t.byteLength,s))}static assertView(t){if(t&&!ArrayBuffer.isView(t))throw new Error(`Method requires Uint8Array parameter; received "${typeof t}".`);return t}};var Ny=class{match(t){return t.length>=3&&t[0]===255&&t[1]===216&&t[2]===255}getSize(t){let e=new DataView(t.buffer,t.byteOffset+4),s,r;for(;e.byteLength;){if(s=e.getUint16(0,!1),By(e,s),r=e.getUint8(s+1),r===192||r===193||r===194)return[e.getUint16(s+7,!1),e.getUint16(s+5,!1)];e=new DataView(t.buffer,e.byteOffset+s+2)}throw new TypeError("Invalid JPG, no size found")}getChannels(t){return 3}},Cy=class qd{static PNG_FRIED_CHUNK_NAME="CgBI";match(e){return e.length>=8&&e[0]===137&&e[1]===80&&e[2]===78&&e[3]===71&&e[4]===13&&e[5]===10&&e[6]===26&&e[7]===10}getSize(e){let s=new DataView(e.buffer,e.byteOffset);return re.decodeText(e.slice(12,16))===qd.PNG_FRIED_CHUNK_NAME?[s.getUint32(32,!1),s.getUint32(36,!1)]:[s.getUint32(16,!1),s.getUint32(20,!1)]}getChannels(e){return 4}},vt=class{static impls={"image/jpeg":new Ny,"image/png":new Cy};static registerFormat(t,e){this.impls[t]=e}static getMimeType(t){for(let e in this.impls)if(this.impls[e].match(t))return e;return null}static getSize(t,e){return this.impls[e]?this.impls[e].getSize(t):null}static getChannels(t,e){return this.impls[e]?this.impls[e].getChannels(t):null}static getVRAMByteLength(t,e){if(!this.impls[e])return null;if(this.impls[e].getVRAMByteLength)return this.impls[e].getVRAMByteLength(t);let s=0,r=4,n=this.getSize(t,e);if(!n)return null;for(;n[0]>1||n[1]>1;)s+=n[0]*n[1]*r,n[0]=Math.max(Math.floor(n[0]/2),1),n[1]=Math.max(Math.floor(n[1]/2),1);return s+=1*r,s}static mimeTypeToExtension(t){return t==="image/jpeg"?"jpg":t.split("/").pop()}static extensionToMimeType(t){return t==="jpg"?"image/jpeg":t?`image/${t}`:""}};function By(t,e){if(e>t.byteLength)throw new TypeError("Corrupt JPG, exceeded buffer limits");if(t.getUint8(e)!==255)throw new TypeError("Invalid JPG, marker table corrupted");return t}var Gs=class{static basename(t){let e=t.split(/[\\/]/).pop();return e.substring(0,e.lastIndexOf("."))}static extension(t){if(t.startsWith("data:image/")){let e=t.match(/data:(image\/\w+)/)[1];return vt.mimeTypeToExtension(e)}else{if(t.startsWith("data:model/gltf+json"))return"gltf";if(t.startsWith("data:model/gltf-binary"))return"glb";if(t.startsWith("data:application/"))return"bin"}return t.split(/[\\/]/).pop().split(/[.]/).pop()}},xo=typeof Float32Array<"u"?Float32Array:Array;Math.PI/180;180/Math.PI;function Oy(){var t=new xo(3);return xo!=Float32Array&&(t[0]=0,t[1]=0,t[2]=0),t}function wo(t){var e=t[0],s=t[1],r=t[2];return Math.sqrt(e*e+s*s+r*r)}function Py(t,e,s){var r=e[0],n=e[1],a=e[2],i=s[3]*r+s[7]*n+s[11]*a+s[15];return i=i||1,t[0]=(s[0]*r+s[4]*n+s[8]*a+s[12])/i,t[1]=(s[1]*r+s[5]*n+s[9]*a+s[13])/i,t[2]=(s[2]*r+s[6]*n+s[10]*a+s[14])/i,t}(function(){var t=Oy();return function(e,s,r,n,a,i){var o,c;for(s||(s=3),r||(r=0),n?c=Math.min(n*s+r,e.length):c=e.length,o=r;o<c;o+=s)t[0]=e[o],t[1]=e[o+1],t[2]=e[o+2],a(t,t,i),e[o]=t[0],e[o+1]=t[1],e[o+2]=t[2];return e}})();function Wd(t){let e=Xd(),s=t.propertyType==="Node"?[t]:t.listChildren();for(let r of s)r.traverse(n=>{let a=n.getMesh();if(!a)return;let i=Fy(a,n.getWorldMatrix());i.min.every(isFinite)&&i.max.every(isFinite)&&(Mo(i.min,e),Mo(i.max,e))});return e}function Fy(t,e){let s=Xd();for(let r of t.listPrimitives()){let n=r.getAttribute("POSITION"),a=r.getIndices();if(!n)continue;let i=[0,0,0],o=[0,0,0];for(let c=0,l=a?a.getCount():n.getCount();c<l;c++){let d=a?a.getScalar(c):c;i=n.getElement(d,i),o=Py(o,i,e),Mo(o,s)}}return s}function Mo(t,e){for(let s=0;s<3;s++)e.min[s]=Math.min(t[s],e.min[s]),e.max[s]=Math.max(t[s],e.max[s])}function Xd(){return{min:[1/0,1/0,1/0],max:[-1/0,-1/0,-1/0]}}var Ud="https://null.example",vo=class{static DEFAULT_INIT={};static PROTOCOL_REGEXP=/^[a-zA-Z]+:\/\//;static dirname(t){let e=t.lastIndexOf("/");return e===-1?"./":t.substring(0,e+1)}static basename(t){return Gs.basename(new URL(t,Ud).pathname)}static extension(t){return Gs.extension(new URL(t,Ud).pathname)}static resolve(t,e){if(!this.isRelativePath(e))return e;let s=t.split("/"),r=e.split("/");s.pop();for(let n=0;n<r.length;n++)r[n]!=="."&&(r[n]===".."?s.pop():s.push(r[n]));return s.join("/")}static isAbsoluteURL(t){return this.PROTOCOL_REGEXP.test(t)}static isRelativePath(t){return!/^(?:[a-zA-Z]+:)?\//.test(t)}};function Dd(t){return Object.prototype.toString.call(t)==="[object Object]"}function Ss(t){if(Dd(t)===!1)return!1;let e=t.constructor;if(e===void 0)return!0;let s=e.prototype;return!(Dd(s)===!1||Object.hasOwn(s,"isPrototypeOf")===!1)}var Ly=(function(t){return t[t.SILENT=4]="SILENT",t[t.ERROR=3]="ERROR",t[t.WARN=2]="WARN",t[t.INFO=1]="INFO",t[t.DEBUG=0]="DEBUG",t})({}),Qn=class $d{verbosity;static Verbosity=Ly;static DEFAULT_INSTANCE=new $d(1);constructor(e){this.verbosity=e}debug(e){this.verbosity<=0&&console.debug(e)}info(e){this.verbosity<=1&&console.info(e)}warn(e){this.verbosity<=2&&console.warn(e)}error(e){this.verbosity<=3&&console.error(e)}};function jy(t){var e=t[0],s=t[1],r=t[2],n=t[3],a=t[4],i=t[5],o=t[6],c=t[7],l=t[8],d=t[9],f=t[10],p=t[11],y=t[12],b=t[13],u=t[14],g=t[15],h=e*i-s*a,m=e*o-r*a,w=s*o-r*i,v=l*b-d*y,x=l*u-f*y,T=d*u-f*b,S=e*T-s*x+r*v,A=a*T-i*x+o*v,N=l*w-d*m+f*h,R=y*w-b*m+u*h;return c*S-n*A+g*N-p*R}function Uy(t,e,s){var r=e[0],n=e[1],a=e[2],i=e[3],o=e[4],c=e[5],l=e[6],d=e[7],f=e[8],p=e[9],y=e[10],b=e[11],u=e[12],g=e[13],h=e[14],m=e[15],w=s[0],v=s[1],x=s[2],T=s[3];return t[0]=w*r+v*o+x*f+T*u,t[1]=w*n+v*c+x*p+T*g,t[2]=w*a+v*l+x*y+T*h,t[3]=w*i+v*d+x*b+T*m,w=s[4],v=s[5],x=s[6],T=s[7],t[4]=w*r+v*o+x*f+T*u,t[5]=w*n+v*c+x*p+T*g,t[6]=w*a+v*l+x*y+T*h,t[7]=w*i+v*d+x*b+T*m,w=s[8],v=s[9],x=s[10],T=s[11],t[8]=w*r+v*o+x*f+T*u,t[9]=w*n+v*c+x*p+T*g,t[10]=w*a+v*l+x*y+T*h,t[11]=w*i+v*d+x*b+T*m,w=s[12],v=s[13],x=s[14],T=s[15],t[12]=w*r+v*o+x*f+T*u,t[13]=w*n+v*c+x*p+T*g,t[14]=w*a+v*l+x*y+T*h,t[15]=w*i+v*d+x*b+T*m,t}function Dy(t,e){var s=e[0],r=e[1],n=e[2],a=e[4],i=e[5],o=e[6],c=e[8],l=e[9],d=e[10];return t[0]=Math.sqrt(s*s+r*r+n*n),t[1]=Math.sqrt(a*a+i*i+o*o),t[2]=Math.sqrt(c*c+l*l+d*d),t}function zy(t,e){var s=new xo(3);Dy(s,e);var r=1/s[0],n=1/s[1],a=1/s[2],i=e[0]*r,o=e[1]*n,c=e[2]*a,l=e[4]*r,d=e[5]*n,f=e[6]*a,p=e[8]*r,y=e[9]*n,b=e[10]*a,u=i+d+b,g=0;return u>0?(g=Math.sqrt(u+1)*2,t[3]=.25*g,t[0]=(f-y)/g,t[1]=(p-c)/g,t[2]=(o-l)/g):i>d&&i>b?(g=Math.sqrt(1+i-d-b)*2,t[3]=(f-y)/g,t[0]=.25*g,t[1]=(o+l)/g,t[2]=(p+c)/g):d>b?(g=Math.sqrt(1+d-i-b)*2,t[3]=(p-c)/g,t[0]=(o+l)/g,t[1]=.25*g,t[2]=(f+y)/g):(g=Math.sqrt(1+b-i-d)*2,t[3]=(o-l)/g,t[0]=(p+c)/g,t[1]=(f+y)/g,t[2]=.25*g),t}var Re=class Tr{static identity(e){return e}static eq(e,s,r=1e-5){if(e.length!==s.length)return!1;for(let n=0;n<e.length;n++)if(Math.abs(e[n]-s[n])>r)return!1;return!0}static clamp(e,s,r){return e<s?s:e>r?r:e}static decodeNormalizedInt(e,s){switch(s){case 5126:return e;case 5123:return e/65535;case 5121:return e/255;case 5122:return Math.max(e/32767,-1);case 5120:return Math.max(e/127,-1);default:throw new Error("Invalid component type.")}}static encodeNormalizedInt(e,s){switch(s){case 5126:return e;case 5123:return Math.round(Tr.clamp(e,0,1)*65535);case 5121:return Math.round(Tr.clamp(e,0,1)*255);case 5122:return Math.round(Tr.clamp(e,-1,1)*32767);case 5120:return Math.round(Tr.clamp(e,-1,1)*127);default:throw new Error("Invalid component type.")}}static decompose(e,s,r,n){let a=wo([e[0],e[1],e[2]]),i=wo([e[4],e[5],e[6]]),o=wo([e[8],e[9],e[10]]);jy(e)<0&&(a=-a),s[0]=e[12],s[1]=e[13],s[2]=e[14];let c=e.slice(),l=1/a,d=1/i,f=1/o;c[0]*=l,c[1]*=l,c[2]*=l,c[4]*=d,c[5]*=d,c[6]*=d,c[8]*=f,c[9]*=f,c[10]*=f,zy(r,c),n[0]=a,n[1]=i,n[2]=o}static compose(e,s,r,n){let a=n,i=s[0],o=s[1],c=s[2],l=s[3],d=i+i,f=o+o,p=c+c,y=i*d,b=i*f,u=i*p,g=o*f,h=o*p,m=c*p,w=l*d,v=l*f,x=l*p,T=r[0],S=r[1],A=r[2];return a[0]=(1-(g+m))*T,a[1]=(b+x)*T,a[2]=(u-v)*T,a[3]=0,a[4]=(b-x)*S,a[5]=(1-(y+m))*S,a[6]=(h+w)*S,a[7]=0,a[8]=(u+v)*A,a[9]=(h-w)*A,a[10]=(1-(y+g))*A,a[11]=0,a[12]=e[0],a[13]=e[1],a[14]=e[2],a[15]=1,a}};function Gy(t,e){if(!!t!=!!e)return!1;let s=t.getChild(),r=e.getChild();return s===r||s.equals(r)}function Ky(t,e){if(!!t!=!!e)return!1;let s=t.values(),r=e.values();if(s.length!==r.length)return!1;for(let n=0;n<s.length;n++){let a=s[n],i=r[n];if(a.getChild()!==i.getChild()&&!a.getChild().equals(i.getChild()))return!1}return!0}function Vy(t,e){if(!!t!=!!e)return!1;let s=t.keys(),r=e.keys();if(s.length!==r.length)return!1;for(let n of s){let a=t.get(n),i=e.get(n);if(!!a!=!!i)return!1;let o=a.getChild(),c=i.getChild();if(o!==c&&!o.equals(c))return!1}return!0}function Yd(t,e){if(t===e)return!0;if(!!t!=!!e||!t||!e||t.length!==e.length)return!1;for(let s=0;s<t.length;s++)if(t[s]!==e[s])return!1;return!0}function Jd(t,e){if(t===e)return!0;if(!!t!=!!e)return!1;if(!Ss(t)||!Ss(e))return t===e;let s=t,r=e,n=0,a=0,i;for(i in s)n++;for(i in r)a++;if(n!==a)return!1;for(i in s){let o=s[i],c=r[i];if($n(o)&&$n(c)){if(!Yd(o,c))return!1}else if(Ss(o)&&Ss(c)){if(!Jd(o,c))return!1}else if(o!==c)return!1}return!0}function $n(t){return Array.isArray(t)||ArrayBuffer.isView(t)}var Hy="23456789abdegjkmnpqrvwxyzABDEGJKMNPQRVWXYZ",qy=999,Wy=6,zd=new Set,Xy=function(){let t="";for(let e=0;e<Wy;e++)t+=Hy.charAt(Math.floor(Math.random()*42));return t},$y=function(){for(let t=0;t<qy;t++){let e=Xy();if(!zd.has(e))return zd.add(e),e}return""},qt=t=>t,Yy=new Set,Eo=class extends Ld{constructor(t,e=""){super(t),this[ve].name=e,this.init(),this.dispatchEvent({type:"create"})}getGraph(){return this.graph}getDefaults(){return Object.assign(super.getDefaults(),{name:"",extras:{}})}set(t,e){return Array.isArray(e)&&(e=e.slice()),super.set(t,e)}getName(){return this.get("name")}setName(t){return this.set("name",t)}getExtras(){return this.get("extras")}setExtras(t){return this.set("extras",t)}clone(){let t=this.constructor;return new t(this.graph).copy(this,qt)}copy(t,e=qt){for(let s in this[ve]){let r=this[ve][s];if(r instanceof Kt)this[Gt].has(s)||r.dispose();else if(r instanceof Ke||r instanceof Ee)for(let n of r.values())n.dispose();else if(r instanceof je)for(let n of r.values())n.dispose()}for(let s in t[ve]){let r=this[ve][s],n=t[ve][s];if(n instanceof Kt)this[Gt].has(s)?r.getChild().copy(e(n.getChild()),e):this.setRef(s,e(n.getChild()),n.getAttributes());else if(n instanceof Ee||n instanceof Ke)for(let a of n.values())this.addRef(s,e(a.getChild()),a.getAttributes());else if(n instanceof je)for(let a of n.keys()){let i=n.get(a);this.setRefMap(s,a,e(i.getChild()),i.getAttributes())}else Ss(n)?this[ve][s]=JSON.parse(JSON.stringify(n)):Array.isArray(n)||n instanceof ArrayBuffer||ArrayBuffer.isView(n)?this[ve][s]=n.slice():this[ve][s]=n}return this}equals(t,e=Yy){if(this===t)return!0;if(this.propertyType!==t.propertyType)return!1;for(let s in this[ve]){if(e.has(s))continue;let r=this[ve][s],n=t[ve][s];if(r instanceof Kt||n instanceof Kt){if(!Gy(r,n))return!1}else if(r instanceof Ee||n instanceof Ee||r instanceof Ke||n instanceof Ke){if(!Ky(r,n))return!1}else if(r instanceof je||n instanceof je){if(!Vy(r,n))return!1}else if(Ss(r)||Ss(n)){if(!Jd(r,n))return!1}else if($n(r)||$n(n)){if(!Yd(r,n))return!1}else if(r!==n)return!1}return!0}detach(){return this.graph.disconnectParents(this,t=>t.propertyType!=="Root"),this}listParents(){return this.graph.listParents(this)}},Qe=class extends Eo{getDefaults(){return Object.assign(super.getDefaults(),{extensions:new je})}getExtension(t){return this.getRefMap("extensions",t)}setExtension(t,e){return e&&e._validateParent(this),this.setRefMap("extensions",t,e)}listExtensions(){return this.listRefMapValues("extensions")}},J=class Ue extends Qe{static Type={SCALAR:"SCALAR",VEC2:"VEC2",VEC3:"VEC3",VEC4:"VEC4",MAT2:"MAT2",MAT3:"MAT3",MAT4:"MAT4"};static ComponentType={BYTE:5120,UNSIGNED_BYTE:5121,SHORT:5122,UNSIGNED_SHORT:5123,UNSIGNED_INT:5125,FLOAT:5126,FLOAT16:5131,FLOAT64:5130};init(){this.propertyType="Accessor"}getDefaults(){return Object.assign(super.getDefaults(),{array:null,type:Ue.Type.SCALAR,componentType:Ue.ComponentType.FLOAT,normalized:!1,sparse:!1,buffer:null})}static getElementSize(e){switch(e){case Ue.Type.SCALAR:return 1;case Ue.Type.VEC2:return 2;case Ue.Type.VEC3:return 3;case Ue.Type.VEC4:return 4;case Ue.Type.MAT2:return 4;case Ue.Type.MAT3:return 9;case Ue.Type.MAT4:return 16;default:throw new Error("Unexpected type: "+e)}}static getComponentSize(e){switch(e){case Ue.ComponentType.BYTE:case Ue.ComponentType.UNSIGNED_BYTE:return 1;case Ue.ComponentType.SHORT:case Ue.ComponentType.UNSIGNED_SHORT:return 2;case Ue.ComponentType.UNSIGNED_INT:case Ue.ComponentType.FLOAT:return 4;case Ue.ComponentType.FLOAT16:return 2;case Ue.ComponentType.FLOAT64:return 8;default:throw new Error("Unexpected component type: "+e)}}getMinNormalized(e){let s=this.getNormalized(),r=this.getElementSize(),n=this.getComponentType();if(this.getMin(e),s)for(let a=0;a<r;a++)e[a]=Re.decodeNormalizedInt(e[a],n);return e}getMin(e){let s=this.getArray(),r=this.getCount(),n=this.getElementSize();for(let a=0;a<n;a++)e[a]=1/0;for(let a=0;a<r*n;a+=n)for(let i=0;i<n;i++){let o=s[a+i];Number.isFinite(o)&&(e[i]=Math.min(e[i],o))}return e}getMaxNormalized(e){let s=this.getNormalized(),r=this.getElementSize(),n=this.getComponentType();if(this.getMax(e),s)for(let a=0;a<r;a++)e[a]=Re.decodeNormalizedInt(e[a],n);return e}getMax(e){let s=this.get("array"),r=this.getCount(),n=this.getElementSize();for(let a=0;a<n;a++)e[a]=-1/0;for(let a=0;a<r*n;a+=n)for(let i=0;i<n;i++){let o=s[a+i];Number.isFinite(o)&&(e[i]=Math.max(e[i],o))}return e}getCount(){let e=this.get("array");return e?e.length/this.getElementSize():0}getType(){return this.get("type")}setType(e){return this.set("type",e)}getElementSize(){return Ue.getElementSize(this.get("type"))}getComponentSize(){return this.get("array").BYTES_PER_ELEMENT}getComponentType(){return this.get("componentType")}getNormalized(){return this.get("normalized")}setNormalized(e){return this.set("normalized",e)}getScalar(e){let s=this.getElementSize(),r=this.getComponentType(),n=this.getArray();return this.getNormalized()?Re.decodeNormalizedInt(n[e*s],r):n[e*s]}setScalar(e,s){let r=this.getElementSize(),n=this.getComponentType(),a=this.getArray();return this.getNormalized()?a[e*r]=Re.encodeNormalizedInt(s,n):a[e*r]=s,this}getElement(e,s){let r=this.getNormalized(),n=this.getElementSize(),a=this.getComponentType(),i=this.getArray();for(let o=0;o<n;o++)r?s[o]=Re.decodeNormalizedInt(i[e*n+o],a):s[o]=i[e*n+o];return s}setElement(e,s){let r=this.getNormalized(),n=this.getElementSize(),a=this.getComponentType(),i=this.getArray();for(let o=0;o<n;o++)r?i[e*n+o]=Re.encodeNormalizedInt(s[o],a):i[e*n+o]=s[o];return this}getSparse(){return this.get("sparse")}setSparse(e){return this.set("sparse",e)}getBuffer(){return this.getRef("buffer")}setBuffer(e){return this.setRef("buffer",e)}getArray(){return this.get("array")}setArray(e){return this.set("componentType",e?Jy(e):Ue.ComponentType.FLOAT),this.set("array",e),this}getByteLength(){let e=this.get("array");return e?e.byteLength:0}};function Jy(t){switch(t.constructor){case Float32Array:return J.ComponentType.FLOAT;case Uint32Array:return J.ComponentType.UNSIGNED_INT;case Uint16Array:return J.ComponentType.UNSIGNED_SHORT;case Uint8Array:return J.ComponentType.UNSIGNED_BYTE;case Int16Array:return J.ComponentType.SHORT;case Int8Array:return J.ComponentType.BYTE;case Float64Array:return J.ComponentType.FLOAT64}if(typeof Float16Array<"u"&&t.constructor===Float16Array)return J.ComponentType.FLOAT16;throw new Error("Unknown accessor componentType.")}var Qd=class extends Qe{init(){this.propertyType="Animation"}getDefaults(){return Object.assign(super.getDefaults(),{channels:new Ee,samplers:new Ee})}addChannel(t){return this.addRef("channels",t)}removeChannel(t){return this.removeRef("channels",t)}listChannels(){return this.listRefs("channels")}addSampler(t){return this.addRef("samplers",t)}removeSampler(t){return this.removeRef("samplers",t)}listSamplers(){return this.listRefs("samplers")}},To=class extends Qe{static TargetPath={TRANSLATION:"translation",ROTATION:"rotation",SCALE:"scale",WEIGHTS:"weights"};init(){this.propertyType="AnimationChannel"}getDefaults(){return Object.assign(super.getDefaults(),{targetPath:null,targetNode:null,sampler:null})}getTargetPath(){return this.get("targetPath")}setTargetPath(t){return this.set("targetPath",t)}getTargetNode(){return this.getRef("targetNode")}setTargetNode(t){return this.setRef("targetNode",t)}getSampler(){return this.getRef("sampler")}setSampler(t){return this.setRef("sampler",t)}},Zn=class Zd extends Qe{static Interpolation={LINEAR:"LINEAR",STEP:"STEP",CUBICSPLINE:"CUBICSPLINE"};init(){this.propertyType="AnimationSampler"}getDefaultAttributes(){return Object.assign(super.getDefaults(),{interpolation:Zd.Interpolation.LINEAR,input:null,output:null})}getInterpolation(){return this.get("interpolation")}setInterpolation(e){return this.set("interpolation",e)}getInput(){return this.getRef("input")}setInput(e){return this.setRef("input",e,{usage:"OTHER"})}getOutput(){return this.getRef("output")}setOutput(e){return this.setRef("output",e,{usage:"OTHER"})}},eu=class extends Qe{init(){this.propertyType="Buffer"}getDefaults(){return Object.assign(super.getDefaults(),{uri:""})}getURI(){return this.get("uri")}setURI(t){return this.set("uri",t)}},ea=class tu extends Qe{static Type={PERSPECTIVE:"perspective",ORTHOGRAPHIC:"orthographic"};init(){this.propertyType="Camera"}getDefaults(){return Object.assign(super.getDefaults(),{type:tu.Type.PERSPECTIVE,znear:.1,zfar:100,aspectRatio:null,yfov:Math.PI*2*50/360,xmag:1,ymag:1})}getType(){return this.get("type")}setType(e){return this.set("type",e)}getZNear(){return this.get("znear")}setZNear(e){return this.set("znear",e)}getZFar(){return this.get("zfar")}setZFar(e){return this.set("zfar",e)}getAspectRatio(){return this.get("aspectRatio")}setAspectRatio(e){return this.set("aspectRatio",e)}getYFov(){return this.get("yfov")}setYFov(e){return this.set("yfov",e)}getXMag(){return this.get("xmag")}setXMag(e){return this.set("xmag",e)}getYMag(){return this.get("ymag")}setYMag(e){return this.set("ymag",e)}},ce=class extends Eo{static EXTENSION_NAME;_validateParent(t){if(!this.parentTypes.includes(t.propertyType))throw new Error(`Parent "${t.propertyType}" invalid for child "${this.propertyType}".`)}},Ie=class ko extends Qe{static WrapMode={CLAMP_TO_EDGE:33071,MIRRORED_REPEAT:33648,REPEAT:10497};static MagFilter={NEAREST:9728,LINEAR:9729};static MinFilter={NEAREST:9728,LINEAR:9729,NEAREST_MIPMAP_NEAREST:9984,LINEAR_MIPMAP_NEAREST:9985,NEAREST_MIPMAP_LINEAR:9986,LINEAR_MIPMAP_LINEAR:9987};init(){this.propertyType="TextureInfo"}getDefaults(){return Object.assign(super.getDefaults(),{texCoord:0,magFilter:null,minFilter:null,wrapS:ko.WrapMode.REPEAT,wrapT:ko.WrapMode.REPEAT})}getTexCoord(){return this.get("texCoord")}setTexCoord(e){return this.set("texCoord",e)}getMagFilter(){return this.get("magFilter")}setMagFilter(e){return this.set("magFilter",e)}getMinFilter(){return this.get("minFilter")}setMinFilter(e){return this.set("minFilter",e)}getWrapS(){return this.get("wrapS")}setWrapS(e){return this.set("wrapS",e)}getWrapT(){return this.get("wrapT")}setWrapT(e){return this.set("wrapT",e)}},{R:Vn,G:Hn,B:qn,A:Qy}=bt,Yn=class su extends Qe{static AlphaMode={OPAQUE:"OPAQUE",MASK:"MASK",BLEND:"BLEND"};init(){this.propertyType="Material"}getDefaults(){return Object.assign(super.getDefaults(),{alphaMode:su.AlphaMode.OPAQUE,alphaCutoff:.5,doubleSided:!1,baseColorFactor:[1,1,1,1],baseColorTexture:null,baseColorTextureInfo:new Ie(this.graph,"baseColorTextureInfo"),emissiveFactor:[0,0,0],emissiveTexture:null,emissiveTextureInfo:new Ie(this.graph,"emissiveTextureInfo"),normalScale:1,normalTexture:null,normalTextureInfo:new Ie(this.graph,"normalTextureInfo"),occlusionStrength:1,occlusionTexture:null,occlusionTextureInfo:new Ie(this.graph,"occlusionTextureInfo"),roughnessFactor:1,metallicFactor:1,metallicRoughnessTexture:null,metallicRoughnessTextureInfo:new Ie(this.graph,"metallicRoughnessTextureInfo")})}getDoubleSided(){return this.get("doubleSided")}setDoubleSided(e){return this.set("doubleSided",e)}getAlpha(){return this.get("baseColorFactor")[3]}setAlpha(e){let s=this.get("baseColorFactor").slice();return s[3]=e,this.set("baseColorFactor",s)}getAlphaMode(){return this.get("alphaMode")}setAlphaMode(e){return this.set("alphaMode",e)}getAlphaCutoff(){return this.get("alphaCutoff")}setAlphaCutoff(e){return this.set("alphaCutoff",e)}getBaseColorFactor(){return this.get("baseColorFactor")}setBaseColorFactor(e){return this.set("baseColorFactor",e)}getBaseColorTexture(){return this.getRef("baseColorTexture")}getBaseColorTextureInfo(){return this.getRef("baseColorTexture")?this.getRef("baseColorTextureInfo"):null}setBaseColorTexture(e){return this.setRef("baseColorTexture",e,{channels:Vn|Hn|qn|Qy,isColor:!0})}getEmissiveFactor(){return this.get("emissiveFactor")}setEmissiveFactor(e){return this.set("emissiveFactor",e)}getEmissiveTexture(){return this.getRef("emissiveTexture")}getEmissiveTextureInfo(){return this.getRef("emissiveTexture")?this.getRef("emissiveTextureInfo"):null}setEmissiveTexture(e){return this.setRef("emissiveTexture",e,{channels:Vn|Hn|qn,isColor:!0})}getNormalScale(){return this.get("normalScale")}setNormalScale(e){return this.set("normalScale",e)}getNormalTexture(){return this.getRef("normalTexture")}getNormalTextureInfo(){return this.getRef("normalTexture")?this.getRef("normalTextureInfo"):null}setNormalTexture(e){return this.setRef("normalTexture",e,{channels:Vn|Hn|qn})}getOcclusionStrength(){return this.get("occlusionStrength")}setOcclusionStrength(e){return this.set("occlusionStrength",e)}getOcclusionTexture(){return this.getRef("occlusionTexture")}getOcclusionTextureInfo(){return this.getRef("occlusionTexture")?this.getRef("occlusionTextureInfo"):null}setOcclusionTexture(e){return this.setRef("occlusionTexture",e,{channels:Vn})}getRoughnessFactor(){return this.get("roughnessFactor")}setRoughnessFactor(e){return this.set("roughnessFactor",e)}getMetallicFactor(){return this.get("metallicFactor")}setMetallicFactor(e){return this.set("metallicFactor",e)}getMetallicRoughnessTexture(){return this.getRef("metallicRoughnessTexture")}getMetallicRoughnessTextureInfo(){return this.getRef("metallicRoughnessTexture")?this.getRef("metallicRoughnessTextureInfo"):null}setMetallicRoughnessTexture(e){return this.setRef("metallicRoughnessTexture",e,{channels:Hn|qn})}},ru=class extends Qe{init(){this.propertyType="Mesh"}getDefaults(){return Object.assign(super.getDefaults(),{weights:[],primitives:new Ee})}addPrimitive(t){return this.addRef("primitives",t)}removePrimitive(t){return this.removeRef("primitives",t)}listPrimitives(){return this.listRefs("primitives")}getWeights(){return this.get("weights")}setWeights(t){return this.set("weights",t)}},nu=class extends Qe{init(){this.propertyType="Node"}getDefaults(){return Object.assign(super.getDefaults(),{translation:[0,0,0],rotation:[0,0,0,1],scale:[1,1,1],weights:[],camera:null,mesh:null,skin:null,children:new Ee})}copy(t,e=qt){if(e===qt)throw new Error("Node cannot be copied.");return super.copy(t,e)}getTranslation(){return this.get("translation")}getRotation(){return this.get("rotation")}getScale(){return this.get("scale")}setTranslation(t){return this.set("translation",t)}setRotation(t){return this.set("rotation",t)}setScale(t){return this.set("scale",t)}getMatrix(){return Re.compose(this.get("translation"),this.get("rotation"),this.get("scale"),[])}setMatrix(t){let e=this.get("translation").slice(),s=this.get("rotation").slice(),r=this.get("scale").slice();return Re.decompose(t,e,s,r),this.set("translation",e).set("rotation",s).set("scale",r)}getWorldTranslation(){let t=[0,0,0];return Re.decompose(this.getWorldMatrix(),t,[0,0,0,1],[1,1,1]),t}getWorldRotation(){let t=[0,0,0,1];return Re.decompose(this.getWorldMatrix(),[0,0,0],t,[1,1,1]),t}getWorldScale(){let t=[1,1,1];return Re.decompose(this.getWorldMatrix(),[0,0,0],[0,0,0,1],t),t}getWorldMatrix(){let t=[];for(let r=this;r!=null;r=r.getParentNode())t.push(r);let e,s=t.pop().getMatrix();for(;e=t.pop();)Uy(s,s,e.getMatrix());return s}addChild(t){let e=t.getParentNode();e&&e.removeChild(t);for(let s of t.listParents())s.propertyType==="Scene"&&s.removeChild(t);return this.addRef("children",t)}removeChild(t){return this.removeRef("children",t)}listChildren(){return this.listRefs("children")}getParentNode(){for(let t of this.listParents())if(t.propertyType==="Node")return t;return null}getMesh(){return this.getRef("mesh")}setMesh(t){return this.setRef("mesh",t)}getCamera(){return this.getRef("camera")}setCamera(t){return this.setRef("camera",t)}getSkin(){return this.getRef("skin")}setSkin(t){return this.setRef("skin",t)}getWeights(){return this.get("weights")}setWeights(t){return this.set("weights",t)}traverse(t){t(this);for(let e of this.listChildren())e.traverse(t);return this}},Ar=class au extends Qe{static Mode={POINTS:0,LINES:1,LINE_LOOP:2,LINE_STRIP:3,TRIANGLES:4,TRIANGLE_STRIP:5,TRIANGLE_FAN:6};init(){this.propertyType="Primitive"}getDefaults(){return Object.assign(super.getDefaults(),{mode:au.Mode.TRIANGLES,material:null,indices:null,attributes:new je,targets:new Ee})}getIndices(){return this.getRef("indices")}setIndices(e){return this.setRef("indices",e,{usage:"ELEMENT_ARRAY_BUFFER"})}getAttribute(e){return this.getRefMap("attributes",e)}setAttribute(e,s){return this.setRefMap("attributes",e,s,{usage:"ARRAY_BUFFER"})}listAttributes(){return this.listRefMapValues("attributes")}listSemantics(){return this.listRefMapKeys("attributes")}getMaterial(){return this.getRef("material")}setMaterial(e){return this.setRef("material",e)}getMode(){return this.get("mode")}setMode(e){return this.set("mode",e)}listTargets(){return this.listRefs("targets")}addTarget(e){return this.addRef("targets",e)}removeTarget(e){return this.removeRef("targets",e)}},Zy=class extends Eo{init(){this.propertyType="PrimitiveTarget"}getDefaults(){return Object.assign(super.getDefaults(),{attributes:new je})}getAttribute(t){return this.getRefMap("attributes",t)}setAttribute(t,e){return this.setRefMap("attributes",t,e,{usage:"ARRAY_BUFFER"})}listAttributes(){return this.listRefMapValues("attributes")}listSemantics(){return this.listRefMapKeys("attributes")}},iu=class extends Qe{init(){this.propertyType="Scene"}getDefaults(){return Object.assign(super.getDefaults(),{children:new Ee})}copy(t,e=qt){if(e===qt)throw new Error("Scene cannot be copied.");return super.copy(t,e)}addChild(t){let e=t.getParentNode();return e&&e.removeChild(t),this.addRef("children",t)}removeChild(t){return this.removeRef("children",t)}listChildren(){return this.listRefs("children")}traverse(t){for(let e of this.listChildren())e.traverse(t);return this}},ou=class extends Qe{init(){this.propertyType="Skin"}getDefaults(){return Object.assign(super.getDefaults(),{skeleton:null,inverseBindMatrices:null,joints:new Ee})}getSkeleton(){return this.getRef("skeleton")}setSkeleton(t){return this.setRef("skeleton",t)}getInverseBindMatrices(){return this.getRef("inverseBindMatrices")}setInverseBindMatrices(t){return this.setRef("inverseBindMatrices",t,{usage:"INVERSE_BIND_MATRICES"})}addJoint(t){return this.addRef("joints",t)}removeJoint(t){return this.removeRef("joints",t)}listJoints(){return this.listRefs("joints")}},cu=class extends Qe{init(){this.propertyType="Texture"}getDefaults(){return Object.assign(super.getDefaults(),{image:null,mimeType:"",uri:""})}getMimeType(){return this.get("mimeType")||vt.extensionToMimeType(Gs.extension(this.get("uri")))}setMimeType(t){return this.set("mimeType",t)}getURI(){return this.get("uri")}setURI(t){this.set("uri",t);let e=vt.extensionToMimeType(Gs.extension(t));return e&&this.set("mimeType",e),this}getImage(){return this.get("image")}setImage(t){return this.set("image",re.assertView(t))}getSize(){let t=this.get("image");return t?vt.getSize(t,this.getMimeType()):null}},Ao=class extends Qe{_extensions=new Set;init(){this.propertyType="Root"}getDefaults(){return Object.assign(super.getDefaults(),{asset:{generator:`glTF-Transform ${Hd}`,version:"2.0"},defaultScene:null,accessors:new Ee,animations:new Ee,buffers:new Ee,cameras:new Ee,materials:new Ee,meshes:new Ee,nodes:new Ee,scenes:new Ee,skins:new Ee,textures:new Ee})}constructor(t){super(t),t.addEventListener("node:create",e=>{this._addChildOfRoot(e.target)})}clone(){throw new Error("Root cannot be cloned.")}copy(t,e=qt){if(e===qt)throw new Error("Root cannot be copied.");this.set("asset",{...t.get("asset")}),this.setName(t.getName()),this.setExtras({...t.getExtras()}),this.setDefaultScene(t.getDefaultScene()?e(t.getDefaultScene()):null);for(let s of t.listRefMapKeys("extensions")){let r=t.getExtension(s);this.setExtension(s,e(r))}return this}_addChildOfRoot(t){return t instanceof iu?this.addRef("scenes",t):t instanceof nu?this.addRef("nodes",t):t instanceof ea?this.addRef("cameras",t):t instanceof ou?this.addRef("skins",t):t instanceof ru?this.addRef("meshes",t):t instanceof Yn?this.addRef("materials",t):t instanceof cu?this.addRef("textures",t):t instanceof Qd?this.addRef("animations",t):t instanceof J?this.addRef("accessors",t):t instanceof eu&&this.addRef("buffers",t),this}getAsset(){return this.get("asset")}listExtensionsUsed(){return Array.from(this._extensions)}listExtensionsRequired(){return this.listExtensionsUsed().filter(t=>t.isRequired())}_enableExtension(t){return this._extensions.add(t),this}_disableExtension(t){return this._extensions.delete(t),this}listScenes(){return this.listRefs("scenes")}setDefaultScene(t){return this.setRef("defaultScene",t)}getDefaultScene(){return this.getRef("defaultScene")}listNodes(){return this.listRefs("nodes")}listCameras(){return this.listRefs("cameras")}listSkins(){return this.listRefs("skins")}listMeshes(){return this.listRefs("meshes")}listMaterials(){return this.listRefs("materials")}listTextures(){return this.listRefs("textures")}listAnimations(){return this.listRefs("animations")}listAccessors(){return this.listRefs("accessors")}listBuffers(){return this.listRefs("buffers")}},e0=class So{_graph=new yo;_root=new Ao(this._graph);_logger=Qn.DEFAULT_INSTANCE;static _GRAPH_DOCUMENTS=new WeakMap;static fromGraph(e){return So._GRAPH_DOCUMENTS.get(e)||null}constructor(){So._GRAPH_DOCUMENTS.set(this._graph,this)}getRoot(){return this._root}getGraph(){return this._graph}getLogger(){return this._logger}setLogger(e){return this._logger=e,this}clone(){throw new Error("Use 'cloneDocument(source)' from '@gltf-transform/functions'.")}merge(e){throw new Error("Use 'mergeDocuments(target, source)' from '@gltf-transform/functions'.")}async transform(...e){let s=e.map(r=>r.name);for(let r of e)await r(this,{stack:s});return this}hasExtension(e){return this.getRoot().listExtensionsUsed().some(s=>s.extensionName===e)}createExtension(e){let s=e.EXTENSION_NAME;return this.getRoot().listExtensionsUsed().find(r=>r.extensionName===s)||new e(this)}disposeExtension(e){let s=this.getRoot().listExtensionsUsed().find(r=>r.extensionName===e);s&&s.dispose()}createScene(e=""){return new iu(this._graph,e)}createNode(e=""){return new nu(this._graph,e)}createCamera(e=""){return new ea(this._graph,e)}createSkin(e=""){return new ou(this._graph,e)}createMesh(e=""){return new ru(this._graph,e)}createPrimitive(){return new Ar(this._graph)}createPrimitiveTarget(e=""){return new Zy(this._graph,e)}createMaterial(e=""){return new Yn(this._graph,e)}createTexture(e=""){return new cu(this._graph,e)}createAnimation(e=""){return new Qd(this._graph,e)}createAnimationChannel(e=""){return new To(this._graph,e)}createAnimationSampler(e=""){return new Zn(this._graph,e)}createAccessor(e="",s=null){return s||(s=this.getRoot().listBuffers()[0]),new J(this._graph,e).setBuffer(s)}createBuffer(e=""){return new eu(this._graph,e)}},ke=class{static EXTENSION_NAME;extensionName="";prereadTypes=[];prewriteTypes=[];readDependencies=[];writeDependencies=[];document;required=!1;properties=new Set;_listener;constructor(t){this.document=t,t.getRoot()._enableExtension(this),this._listener=s=>{let r=s,n=r.target;n instanceof ce&&n.extensionName===this.extensionName&&(r.type==="node:create"&&this._addExtensionProperty(n),r.type==="node:dispose"&&this._removeExtensionProperty(n))};let e=t.getGraph();e.addEventListener("node:create",this._listener),e.addEventListener("node:dispose",this._listener)}dispose(){this.document.getRoot()._disableExtension(this);let t=this.document.getGraph();t.removeEventListener("node:create",this._listener),t.removeEventListener("node:dispose",this._listener);for(let e of this.properties)e.dispose()}static register(){}isRequired(){return this.required}setRequired(t){return this.required=t,this}listProperties(){return Array.from(this.properties)}_addExtensionProperty(t){return this.properties.add(t),this}_removeExtensionProperty(t){return this.properties.delete(t),this}install(t,e){return this}preread(t,e){return this}prewrite(t,e){return this}},t0=class{jsonDoc;buffers=[];bufferViews=[];bufferViewBuffers=[];accessors=[];textures=[];textureInfos=new Map;materials=[];meshes=[];cameras=[];nodes=[];skins=[];animations=[];scenes=[];constructor(t){this.jsonDoc=t}setTextureInfo(t,e){this.textureInfos.set(t,e),e.texCoord!==void 0&&t.setTexCoord(e.texCoord),e.extras!==void 0&&t.setExtras(e.extras);let s=this.jsonDoc.json.textures[e.index];if(s.sampler===void 0)return;let r=this.jsonDoc.json.samplers[s.sampler];r.magFilter!==void 0&&t.setMagFilter(r.magFilter),r.minFilter!==void 0&&t.setMinFilter(r.minFilter),r.wrapS!==void 0&&t.setWrapS(r.wrapS),r.wrapT!==void 0&&t.setWrapT(r.wrapT)}},Gd={logger:Qn.DEFAULT_INSTANCE,extensions:[],dependencies:{}},s0=new Set(["Buffer","Texture","Material","Mesh","Primitive","Node","Scene"]),r0=class{static read(t,e=Gd){let s={...Gd,...e},{json:r}=t,n=new e0().setLogger(s.logger);this.validate(t,s);let a=new t0(t),i=r.asset,o=n.getRoot().getAsset();i.copyright&&(o.copyright=i.copyright),i.extras&&(o.extras=i.extras),r.extras!==void 0&&n.getRoot().setExtras({...r.extras});let c=r.extensionsUsed||[],l=r.extensionsRequired||[];s.extensions.sort((h,m)=>h.EXTENSION_NAME>m.EXTENSION_NAME?1:-1);for(let h of s.extensions)if(c.includes(h.EXTENSION_NAME)){let m=n.createExtension(h).setRequired(l.includes(h.EXTENSION_NAME)),w=m.prereadTypes.filter(v=>!s0.has(v));w.length&&s.logger.warn(`Preread hooks for some types (${w.join()}), requested by extension ${m.extensionName}, are unsupported. Please file an issue or a PR.`);for(let v of m.readDependencies)m.install(v,s.dependencies[v])}let d=r.buffers||[];n.getRoot().listExtensionsUsed().filter(h=>h.prereadTypes.includes("Buffer")).forEach(h=>h.preread(a,"Buffer")),a.buffers=d.map(h=>{let m=n.createBuffer(h.name);return h.extras&&m.setExtras(h.extras),h.uri&&h.uri.indexOf("__")!==0&&m.setURI(h.uri),m}),a.bufferViewBuffers=(r.bufferViews||[]).map((h,m)=>{if(!a.bufferViews[m]){let w=t.json.buffers[h.buffer],v=w.uri?t.resources[w.uri]:t.resources[Ht],x=h.byteOffset||0;a.bufferViews[m]=re.toView(v,x,h.byteLength)}return a.buffers[h.buffer]});let f=r.accessors||[];a.accessors=f.map(h=>{let m=a.bufferViewBuffers[h.bufferView],w=n.createAccessor(h.name,m).setType(h.type);return h.extras&&w.setExtras(h.extras),h.normalized!==void 0&&w.setNormalized(h.normalized),h.bufferView===void 0||w.setArray(Xn(h,a)),w});let p=r.images||[],y=r.textures||[];n.getRoot().listExtensionsUsed().filter(h=>h.prereadTypes.includes("Texture")).forEach(h=>h.preread(a,"Texture")),a.textures=p.map(h=>{let m=n.createTexture(h.name);if(h.extras&&m.setExtras(h.extras),h.bufferView!==void 0){let w=r.bufferViews[h.bufferView],v=t.json.buffers[w.buffer],x=v.uri?t.resources[v.uri]:t.resources[Ht],T=w.byteOffset||0,S=w.byteLength,A=x.slice(T,T+S);m.setImage(A)}else h.uri!==void 0&&(m.setImage(t.resources[h.uri]),h.uri.indexOf("__")!==0&&m.setURI(h.uri));if(h.mimeType!==void 0)m.setMimeType(h.mimeType);else if(h.uri){let w=Gs.extension(h.uri);m.setMimeType(vt.extensionToMimeType(w))}return m}),n.getRoot().listExtensionsUsed().filter(h=>h.prereadTypes.includes("Material")).forEach(h=>h.preread(a,"Material")),a.materials=(r.materials||[]).map(h=>{let m=n.createMaterial(h.name);h.extras&&m.setExtras(h.extras),h.alphaMode!==void 0&&m.setAlphaMode(h.alphaMode),h.alphaCutoff!==void 0&&m.setAlphaCutoff(h.alphaCutoff),h.doubleSided!==void 0&&m.setDoubleSided(h.doubleSided);let w=h.pbrMetallicRoughness||{};if(w.baseColorFactor!==void 0&&m.setBaseColorFactor(w.baseColorFactor),h.emissiveFactor!==void 0&&m.setEmissiveFactor(h.emissiveFactor),w.metallicFactor!==void 0&&m.setMetallicFactor(w.metallicFactor),w.roughnessFactor!==void 0&&m.setRoughnessFactor(w.roughnessFactor),w.baseColorTexture!==void 0){let v=w.baseColorTexture,x=a.textures[y[v.index].source];m.setBaseColorTexture(x),a.setTextureInfo(m.getBaseColorTextureInfo(),v)}if(h.emissiveTexture!==void 0){let v=h.emissiveTexture,x=a.textures[y[v.index].source];m.setEmissiveTexture(x),a.setTextureInfo(m.getEmissiveTextureInfo(),v)}if(h.normalTexture!==void 0){let v=h.normalTexture,x=a.textures[y[v.index].source];m.setNormalTexture(x),a.setTextureInfo(m.getNormalTextureInfo(),v),h.normalTexture.scale!==void 0&&m.setNormalScale(h.normalTexture.scale)}if(h.occlusionTexture!==void 0){let v=h.occlusionTexture,x=a.textures[y[v.index].source];m.setOcclusionTexture(x),a.setTextureInfo(m.getOcclusionTextureInfo(),v),h.occlusionTexture.strength!==void 0&&m.setOcclusionStrength(h.occlusionTexture.strength)}if(w.metallicRoughnessTexture!==void 0){let v=w.metallicRoughnessTexture,x=a.textures[y[v.index].source];m.setMetallicRoughnessTexture(x),a.setTextureInfo(m.getMetallicRoughnessTextureInfo(),v)}return m}),n.getRoot().listExtensionsUsed().filter(h=>h.prereadTypes.includes("Mesh")).forEach(h=>h.preread(a,"Mesh"));let b=r.meshes||[];n.getRoot().listExtensionsUsed().filter(h=>h.prereadTypes.includes("Primitive")).forEach(h=>h.preread(a,"Primitive")),a.meshes=b.map(h=>{let m=n.createMesh(h.name);return h.extras&&m.setExtras(h.extras),h.weights!==void 0&&m.setWeights(h.weights),(h.primitives||[]).forEach(w=>{let v=n.createPrimitive();w.extras&&v.setExtras(w.extras),w.material!==void 0&&v.setMaterial(a.materials[w.material]),w.mode!==void 0&&v.setMode(w.mode);for(let[T,S]of Object.entries(w.attributes||{}))v.setAttribute(T,a.accessors[S]);w.indices!==void 0&&v.setIndices(a.accessors[w.indices]);let x=h.extras&&h.extras.targetNames||[];(w.targets||[]).forEach((T,S)=>{let A=x[S]||S.toString(),N=n.createPrimitiveTarget(A);for(let[R,_]of Object.entries(T))N.setAttribute(R,a.accessors[_]);v.addTarget(N)}),m.addPrimitive(v)}),m}),a.cameras=(r.cameras||[]).map(h=>{let m=n.createCamera(h.name).setType(h.type);if(h.extras&&m.setExtras(h.extras),h.type===ea.Type.PERSPECTIVE){let w=h.perspective;m.setYFov(w.yfov),m.setZNear(w.znear),w.zfar!==void 0&&m.setZFar(w.zfar),w.aspectRatio!==void 0&&m.setAspectRatio(w.aspectRatio)}else{let w=h.orthographic;m.setZNear(w.znear).setZFar(w.zfar).setXMag(w.xmag).setYMag(w.ymag)}return m});let u=r.nodes||[];n.getRoot().listExtensionsUsed().filter(h=>h.prereadTypes.includes("Node")).forEach(h=>h.preread(a,"Node")),a.nodes=u.map(h=>{let m=n.createNode(h.name);if(h.extras&&m.setExtras(h.extras),h.translation!==void 0&&m.setTranslation(h.translation),h.rotation!==void 0&&m.setRotation(h.rotation),h.scale!==void 0&&m.setScale(h.scale),h.matrix!==void 0){let w=[0,0,0],v=[0,0,0,1],x=[1,1,1];Re.decompose(h.matrix,w,v,x),m.setTranslation(w),m.setRotation(v),m.setScale(x)}return h.weights!==void 0&&m.setWeights(h.weights),m}),a.skins=(r.skins||[]).map(h=>{let m=n.createSkin(h.name);h.extras&&m.setExtras(h.extras),h.inverseBindMatrices!==void 0&&m.setInverseBindMatrices(a.accessors[h.inverseBindMatrices]),h.skeleton!==void 0&&m.setSkeleton(a.nodes[h.skeleton]);for(let w of h.joints)m.addJoint(a.nodes[w]);return m}),u.map((h,m)=>{let w=a.nodes[m];(h.children||[]).forEach(v=>w.addChild(a.nodes[v])),h.mesh!==void 0&&w.setMesh(a.meshes[h.mesh]),h.camera!==void 0&&w.setCamera(a.cameras[h.camera]),h.skin!==void 0&&w.setSkin(a.skins[h.skin])}),a.animations=(r.animations||[]).map(h=>{let m=n.createAnimation(h.name);h.extras&&m.setExtras(h.extras);let w=(h.samplers||[]).map(v=>{let x=n.createAnimationSampler().setInput(a.accessors[v.input]).setOutput(a.accessors[v.output]).setInterpolation(v.interpolation||Zn.Interpolation.LINEAR);return v.extras&&x.setExtras(v.extras),m.addSampler(x),x});return(h.channels||[]).forEach(v=>{let x=n.createAnimationChannel().setSampler(w[v.sampler]).setTargetPath(v.target.path);v.target.node!==void 0&&x.setTargetNode(a.nodes[v.target.node]),v.extras&&x.setExtras(v.extras),m.addChannel(x)}),m});let g=r.scenes||[];return n.getRoot().listExtensionsUsed().filter(h=>h.prereadTypes.includes("Scene")).forEach(h=>h.preread(a,"Scene")),a.scenes=g.map(h=>{let m=n.createScene(h.name);return h.extras&&m.setExtras(h.extras),(h.nodes||[]).map(w=>a.nodes[w]).forEach(w=>m.addChild(w)),m}),r.scene!==void 0&&n.getRoot().setDefaultScene(a.scenes[r.scene]),n.getRoot().listExtensionsUsed().forEach(h=>h.read(a)),f.forEach((h,m)=>{let w=a.accessors[m],v=!!h.sparse,x=!h.bufferView&&!w.getArray();(v||x)&&w.setSparse(!0).setArray(a0(h,a))}),n}static validate(t,e){let s=t.json;if(s.asset.version!=="2.0")throw new Error(`Unsupported glTF version, "${s.asset.version}".`);if(s.extensionsRequired){for(let r of s.extensionsRequired)if(!e.extensions.find(n=>n.EXTENSION_NAME===r))throw new Error(`Missing required extension, "${r}".`)}if(s.extensionsUsed)for(let r of s.extensionsUsed)e.extensions.find(n=>n.EXTENSION_NAME===r)||e.logger.warn(`Missing optional extension, "${r}".`)}};function n0(t,e){let s=e.jsonDoc,r=e.bufferViews[t.bufferView],n=s.json.bufferViews[t.bufferView],a=Jn[t.componentType],i=J.getElementSize(t.type),o=a.BYTES_PER_ELEMENT,c=t.byteOffset||0,l=new a(t.count*i),d=new DataView(r.buffer,r.byteOffset,r.byteLength),f=n.byteStride;for(let p=0;p<t.count;p++)for(let y=0;y<i;y++){let b=c+p*f+y*o,u;switch(t.componentType){case J.ComponentType.FLOAT:u=d.getFloat32(b,!0);break;case J.ComponentType.UNSIGNED_INT:u=d.getUint32(b,!0);break;case J.ComponentType.UNSIGNED_SHORT:u=d.getUint16(b,!0);break;case J.ComponentType.UNSIGNED_BYTE:u=d.getUint8(b);break;case J.ComponentType.SHORT:u=d.getInt16(b,!0);break;case J.ComponentType.BYTE:u=d.getInt8(b);break;case J.ComponentType.FLOAT16:u=d.getFloat16(b,!0);break;case J.ComponentType.FLOAT64:u=d.getFloat64(b,!0);break;default:throw new Error(`Unexpected componentType "${t.componentType}".`)}l[p*i+y]=u}return l}function Xn(t,e){let s=e.jsonDoc,r=e.bufferViews[t.bufferView],n=s.json.bufferViews[t.bufferView],a=Jn[t.componentType],i=J.getElementSize(t.type),o=a.BYTES_PER_ELEMENT,c=i*o;if(n.byteStride!==void 0&&n.byteStride!==c)return n0(t,e);let l=r.byteOffset+(t.byteOffset||0),d=t.count*i*o;return new a(r.buffer.slice(l,l+d))}function a0(t,e){let s=Jn[t.componentType],r=J.getElementSize(t.type),n;t.bufferView!==void 0?n=Xn(t,e):n=new s(t.count*r);let a=t.sparse;if(!a)return n;let i=a.count,o={...t,...a.indices,count:i,type:"SCALAR"},c={...t,...a.values,count:i},l=Xn(o,e),d=Xn(c,e);for(let f=0;f<o.count;f++)for(let p=0;p<r;p++)n[l[f]*r+p]=d[f*r+p];return n}var lu=(function(t){return t[t.ARRAY_BUFFER=34962]="ARRAY_BUFFER",t[t.ELEMENT_ARRAY_BUFFER=34963]="ELEMENT_ARRAY_BUFFER",t})(lu||{}),Vt=class{_doc;jsonDoc;options;static BufferViewTarget=lu;static BufferViewUsage=_y;static USAGE_TO_TARGET={ARRAY_BUFFER:34962,ELEMENT_ARRAY_BUFFER:34963};accessorIndexMap=new Map;animationIndexMap=new Map;bufferIndexMap=new Map;cameraIndexMap=new Map;skinIndexMap=new Map;materialIndexMap=new Map;meshIndexMap=new Map;nodeIndexMap=new Map;imageIndexMap=new Map;textureDefIndexMap=new Map;textureInfoDefMap=new Map;samplerDefIndexMap=new Map;sceneIndexMap=new Map;imageBufferViews=[];otherBufferViews=new Map;otherBufferViewsIndexMap=new Map;extensionData={};bufferURIGenerator;imageURIGenerator;logger;_accessorUsageMap=new Map;accessorUsageGroupedByParent=new Set(["ARRAY_BUFFER"]);accessorParents=new Map;constructor(t,e,s){this._doc=t,this.jsonDoc=e,this.options=s;let r=t.getRoot(),n=r.listBuffers().length,a=r.listTextures().length;this.bufferURIGenerator=new Kd(n>1,()=>s.basename||"buffer"),this.imageURIGenerator=new Kd(a>1,i=>i0(t,i)||s.basename||"texture"),this.logger=t.getLogger()}createTextureInfoDef(t,e){let s={magFilter:e.getMagFilter()||void 0,minFilter:e.getMinFilter()||void 0,wrapS:e.getWrapS(),wrapT:e.getWrapT()},r=JSON.stringify(s);this.samplerDefIndexMap.has(r)||(this.samplerDefIndexMap.set(r,this.jsonDoc.json.samplers.length),this.jsonDoc.json.samplers.push(s));let n={source:this.imageIndexMap.get(t),sampler:this.samplerDefIndexMap.get(r)},a=JSON.stringify(n);this.textureDefIndexMap.has(a)||(this.textureDefIndexMap.set(a,this.jsonDoc.json.textures.length),this.jsonDoc.json.textures.push(n));let i={index:this.textureDefIndexMap.get(a)};return e.getTexCoord()!==0&&(i.texCoord=e.getTexCoord()),Object.keys(e.getExtras()).length>0&&(i.extras=e.getExtras()),this.textureInfoDefMap.set(e,i),i}createPropertyDef(t){let e={};return t.getName()&&(e.name=t.getName()),Object.keys(t.getExtras()).length>0&&(e.extras=t.getExtras()),e}createAccessorDef(t){let e=this.createPropertyDef(t);return e.type=t.getType(),e.componentType=t.getComponentType(),e.count=t.getCount(),this._doc.getGraph().listParentEdges(t).some(s=>s.getName()==="attributes"&&s.getAttributes().key==="POSITION"||s.getName()==="input")&&(e.max=t.getMax([]).map(Math.fround),e.min=t.getMin([]).map(Math.fround)),t.getNormalized()&&(e.normalized=t.getNormalized()),e}createImageData(t,e,s){if(this.options.format==="GLB")this.imageBufferViews.push(e),t.bufferView=this.jsonDoc.json.bufferViews.length,this.jsonDoc.json.bufferViews.push({buffer:0,byteOffset:-1,byteLength:e.byteLength});else{let r=vt.mimeTypeToExtension(s.getMimeType());t.uri=this.imageURIGenerator.createURI(s,r),this.assignResourceURI(t.uri,e,!1)}}assignResourceURI(t,e,s){let r=this.jsonDoc.resources;if(!(t in r)){r[t]=e;return}if(e===r[t]){this.logger.warn(`Duplicate resource URI, "${t}".`);return}let n=`Resource URI "${t}" already assigned to different data.`;if(!s){this.logger.warn(n);return}throw new Error(n)}getAccessorUsage(t){let e=this._accessorUsageMap.get(t);if(e)return e;if(t.getSparse())return"SPARSE";for(let s of this._doc.getGraph().listParentEdges(t)){let{usage:r}=s.getAttributes();if(r)return r;s.getParent().propertyType!=="Root"&&this.logger.warn(`Missing attribute ".usage" on edge, "${s.getName()}".`)}return"OTHER"}addAccessorToUsageGroup(t,e){let s=this._accessorUsageMap.get(t);if(s&&s!==e)throw new Error(`Accessor with usage "${s}" cannot be reused as "${e}".`);return this._accessorUsageMap.set(t,e),this}},Kd=class{multiple;basename;counter={};constructor(t,e){this.multiple=t,this.basename=e}createURI(t,e){if(t.getURI())return t.getURI();if(this.multiple){let s=this.basename(t);return this.counter[s]=this.counter[s]||1,`${s}_${this.counter[s]++}.${e}`}else return`${this.basename(t)}.${e}`}};function i0(t,e){let s=t.getGraph().listParentEdges(e).find(r=>r.getParent()!==t.getRoot());return s?s.getName().replace(/texture$/i,""):""}var{BufferViewUsage:Wn}=Vt,{UNSIGNED_INT:o0,UNSIGNED_SHORT:c0,UNSIGNED_BYTE:l0}=J.ComponentType,d0=new Set(["Accessor","Buffer","Material","Mesh"]),u0=class{static write(t,e){let s=t.getGraph(),r=t.getRoot(),n={asset:{generator:`glTF-Transform ${Hd}`,...r.getAsset()},extras:{...r.getExtras()}},a={json:n,resources:{}},i=new Vt(t,a,e),o=e.logger||Qn.DEFAULT_INSTANCE,c=new Set(e.extensions.map(u=>u.EXTENSION_NAME)),l=t.getRoot().listExtensionsUsed().filter(u=>c.has(u.extensionName)).sort((u,g)=>u.extensionName>g.extensionName?1:-1),d=t.getRoot().listExtensionsRequired().filter(u=>c.has(u.extensionName)).sort((u,g)=>u.extensionName>g.extensionName?1:-1);l.length<t.getRoot().listExtensionsUsed().length&&o.warn("Some extensions were not registered for I/O, and will not be written.");for(let u of l){let g=u.prewriteTypes.filter(h=>!d0.has(h));g.length&&o.warn(`Prewrite hooks for some types (${g.join()}), requested by extension ${u.extensionName}, are unsupported. Please file an issue or a PR.`);for(let h of u.writeDependencies)u.install(h,e.dependencies[h])}function f(u,g,h,m){let w=[],v=0;for(let T of u){let S=i.createAccessorDef(T);S.bufferView=n.bufferViews.length;let A=T.getArray(),N=re.pad(re.toView(A));S.byteOffset=v,v+=N.byteLength,w.push(N),i.accessorIndexMap.set(T,n.accessors.length),n.accessors.push(S)}let x={buffer:g,byteOffset:h,byteLength:re.concat(w).byteLength};return m&&(x.target=m),n.bufferViews.push(x),{buffers:w,byteLength:v}}function p(u,g,h){let m=u[0].getCount(),w=0;for(let A of u){let N=i.createAccessorDef(A);N.bufferView=n.bufferViews.length,N.byteOffset=w;let R=A.getElementSize(),_=A.getComponentSize();w+=re.padNumber(R*_),i.accessorIndexMap.set(A,n.accessors.length),n.accessors.push(N)}let v=m*w,x=new ArrayBuffer(v),T=new DataView(x);for(let A=0;A<m;A++){let N=0;for(let R of u){let _=R.getElementSize(),C=R.getComponentSize(),I=R.getComponentType(),B=R.getArray();for(let P=0;P<_;P++){let F=A*w+N+P*C,V=B[A*_+P];switch(I){case J.ComponentType.FLOAT:T.setFloat32(F,V,!0);break;case J.ComponentType.BYTE:T.setInt8(F,V);break;case J.ComponentType.SHORT:T.setInt16(F,V,!0);break;case J.ComponentType.UNSIGNED_BYTE:T.setUint8(F,V);break;case J.ComponentType.UNSIGNED_SHORT:T.setUint16(F,V,!0);break;case J.ComponentType.UNSIGNED_INT:T.setUint32(F,V,!0);break;case J.ComponentType.FLOAT16:T.setFloat16(F,V,!0);break;case J.ComponentType.FLOAT64:T.setFloat64(F,V,!0);break;default:throw new Error("Unexpected component type: "+I)}}N+=re.padNumber(_*C)}}let S={buffer:g,byteOffset:h,byteLength:v,byteStride:w,target:Vt.BufferViewTarget.ARRAY_BUFFER};return n.bufferViews.push(S),{byteLength:v,buffers:[new Uint8Array(x)]}}function y(u,g,h){let m=[],w=0,v=new Map,x=-1/0,T=!1;for(let I of u){let B=i.createAccessorDef(I);n.accessors.push(B),i.accessorIndexMap.set(I,n.accessors.length-1);let P=[],F=[],V=[],W=new Array(I.getElementSize()).fill(0);for(let Y=0,ee=I.getCount();Y<ee;Y++)if(I.getElement(Y,V),!Re.eq(V,W,0)){x=Math.max(Y,x),P.push(Y);for(let ie=0;ie<V.length;ie++)F.push(V[ie])}let G=P.length,Z={accessorDef:B,count:G};if(v.set(I,Z),G===0)continue;G>I.getCount()/2&&(T=!0);let ne=Jn[I.getComponentType()];Z.indices=P,Z.values=new ne(F)}if(!Number.isFinite(x))return{buffers:m,byteLength:w};T&&o.warn("Some sparse accessors have >50% non-zero elements, which may increase file size.");let S=x<255?Uint8Array:x<65535?Uint16Array:Uint32Array,A=x<255?l0:x<65535?c0:o0,N={buffer:g,byteOffset:h+w,byteLength:0};for(let I of u){let B=v.get(I);if(B.count===0)continue;B.indicesByteOffset=N.byteLength;let P=re.pad(re.toView(new S(B.indices)));m.push(P),w+=P.byteLength,N.byteLength+=P.byteLength}n.bufferViews.push(N);let R=n.bufferViews.length-1,_={buffer:g,byteOffset:h+w,byteLength:0};for(let I of u){let B=v.get(I);if(B.count===0)continue;B.valuesByteOffset=_.byteLength;let P=re.pad(re.toView(B.values));m.push(P),w+=P.byteLength,_.byteLength+=P.byteLength}n.bufferViews.push(_);let C=n.bufferViews.length-1;for(let I of u){let B=v.get(I);B.count!==0&&(B.accessorDef.sparse={count:B.count,indices:{bufferView:R,byteOffset:B.indicesByteOffset,componentType:A},values:{bufferView:C,byteOffset:B.valuesByteOffset}})}return{buffers:m,byteLength:w}}if(n.accessors=[],n.bufferViews=[],n.samplers=[],n.textures=[],n.images=r.listTextures().map((u,g)=>{let h=i.createPropertyDef(u);u.getMimeType()&&(h.mimeType=u.getMimeType());let m=u.getImage();return m&&i.createImageData(h,m,u),i.imageIndexMap.set(u,g),h}),l.filter(u=>u.prewriteTypes.includes("Accessor")).forEach(u=>u.prewrite(i,"Accessor")),r.listAccessors().forEach(u=>{let g=i.accessorUsageGroupedByParent,h=i.accessorParents;if(i.accessorIndexMap.has(u))return;let m=i.getAccessorUsage(u);if(i.addAccessorToUsageGroup(u,m),g.has(m)){let w=s.listParents(u).find(v=>v.propertyType!=="Root");h.set(u,w)}}),l.filter(u=>u.prewriteTypes.includes("Buffer")).forEach(u=>u.prewrite(i,"Buffer")),(r.listAccessors().length>0||i.otherBufferViews.size>0||r.listTextures().length>0&&e.format==="GLB")&&r.listBuffers().length===0)throw new Error("Buffer required for Document resources, but none was found.");n.buffers=[],r.listBuffers().forEach((u,g)=>{let h=i.createPropertyDef(u),m=i.accessorUsageGroupedByParent,w=u.listParents().filter(R=>R instanceof J),v=new Set(w.map(R=>i.accessorParents.get(R))),x=new Map(Array.from(v).map((R,_)=>[R,_])),T={};for(let R of w){if(i.accessorIndexMap.has(R))continue;let _=i.getAccessorUsage(R),C=_;if(m.has(_)){let I=i.accessorParents.get(R);C+=`:${x.get(I)}`}T[C]||={usage:_,accessors:[]},T[C].accessors.push(R)}let S=[],A=n.buffers.length,N=0;for(let{usage:R,accessors:_}of Object.values(T))if(R===Wn.ARRAY_BUFFER&&e.vertexLayout==="interleaved"){let C=p(_,A,N);N+=C.byteLength;for(let I of C.buffers)S.push(I)}else if(R===Wn.ARRAY_BUFFER)for(let C of _){let I=p([C],A,N);N+=I.byteLength;for(let B of I.buffers)S.push(B)}else if(R===Wn.SPARSE){let C=y(_,A,N);N+=C.byteLength;for(let I of C.buffers)S.push(I)}else if(R===Wn.ELEMENT_ARRAY_BUFFER){let C=Vt.BufferViewTarget.ELEMENT_ARRAY_BUFFER,I=f(_,A,N,C);N+=I.byteLength;for(let B of I.buffers)S.push(B)}else{let C=f(_,A,N);N+=C.byteLength;for(let I of C.buffers)S.push(I)}if(i.imageBufferViews.length&&g===0){for(let R=0;R<i.imageBufferViews.length;R++)if(n.bufferViews[n.images[R].bufferView].byteOffset=N,N+=i.imageBufferViews[R].byteLength,S.push(i.imageBufferViews[R]),N%8){let _=8-N%8;N+=_,S.push(new Uint8Array(_))}}if(i.otherBufferViews.has(u))for(let R of i.otherBufferViews.get(u))n.bufferViews.push({buffer:A,byteOffset:N,byteLength:R.byteLength}),i.otherBufferViewsIndexMap.set(R,n.bufferViews.length-1),N+=R.byteLength,S.push(R);if(N){let R;e.format==="GLB"?R=Ht:(R=i.bufferURIGenerator.createURI(u,"bin"),h.uri=R),h.byteLength=N,i.assignResourceURI(R,re.concat(S),!0)}n.buffers.push(h),i.bufferIndexMap.set(u,g)}),r.listAccessors().find(u=>!u.getBuffer())&&o.warn("Skipped writing one or more Accessors: no Buffer assigned."),l.filter(u=>u.prewriteTypes.includes("Material")).forEach(u=>u.prewrite(i,"Material")),n.materials=r.listMaterials().map((u,g)=>{let h=i.createPropertyDef(u);if(u.getAlphaMode()!==Yn.AlphaMode.OPAQUE&&(h.alphaMode=u.getAlphaMode()),u.getAlphaMode()===Yn.AlphaMode.MASK&&(h.alphaCutoff=u.getAlphaCutoff()),u.getDoubleSided()&&(h.doubleSided=!0),h.pbrMetallicRoughness={},Re.eq(u.getBaseColorFactor(),[1,1,1,1])||(h.pbrMetallicRoughness.baseColorFactor=u.getBaseColorFactor()),Re.eq(u.getEmissiveFactor(),[0,0,0])||(h.emissiveFactor=u.getEmissiveFactor()),u.getRoughnessFactor()!==1&&(h.pbrMetallicRoughness.roughnessFactor=u.getRoughnessFactor()),u.getMetallicFactor()!==1&&(h.pbrMetallicRoughness.metallicFactor=u.getMetallicFactor()),u.getBaseColorTexture()){let m=u.getBaseColorTexture(),w=u.getBaseColorTextureInfo();h.pbrMetallicRoughness.baseColorTexture=i.createTextureInfoDef(m,w)}if(u.getEmissiveTexture()){let m=u.getEmissiveTexture(),w=u.getEmissiveTextureInfo();h.emissiveTexture=i.createTextureInfoDef(m,w)}if(u.getNormalTexture()){let m=u.getNormalTexture(),w=u.getNormalTextureInfo(),v=i.createTextureInfoDef(m,w);u.getNormalScale()!==1&&(v.scale=u.getNormalScale()),h.normalTexture=v}if(u.getOcclusionTexture()){let m=u.getOcclusionTexture(),w=u.getOcclusionTextureInfo(),v=i.createTextureInfoDef(m,w);u.getOcclusionStrength()!==1&&(v.strength=u.getOcclusionStrength()),h.occlusionTexture=v}if(u.getMetallicRoughnessTexture()){let m=u.getMetallicRoughnessTexture(),w=u.getMetallicRoughnessTextureInfo();h.pbrMetallicRoughness.metallicRoughnessTexture=i.createTextureInfoDef(m,w)}return i.materialIndexMap.set(u,g),h}),l.filter(u=>u.prewriteTypes.includes("Mesh")).forEach(u=>u.prewrite(i,"Mesh")),n.meshes=r.listMeshes().map((u,g)=>{let h=i.createPropertyDef(u),m=null;return h.primitives=u.listPrimitives().map(w=>{let v={attributes:{}};v.mode=w.getMode();let x=w.getMaterial();x&&(v.material=i.materialIndexMap.get(x)),Object.keys(w.getExtras()).length&&(v.extras=w.getExtras());let T=w.getIndices();T&&(v.indices=i.accessorIndexMap.get(T));for(let S of w.listSemantics())v.attributes[S]=i.accessorIndexMap.get(w.getAttribute(S));for(let S of w.listTargets()){let A={};for(let N of S.listSemantics())A[N]=i.accessorIndexMap.get(S.getAttribute(N));v.targets=v.targets||[],v.targets.push(A)}return w.listTargets().length&&!m&&(m=w.listTargets().map(S=>S.getName())),v}),u.getWeights().length&&(h.weights=u.getWeights()),m&&(h.extras=h.extras||{},h.extras.targetNames=m),i.meshIndexMap.set(u,g),h}),n.cameras=r.listCameras().map((u,g)=>{let h=i.createPropertyDef(u);if(h.type=u.getType(),h.type===ea.Type.PERSPECTIVE){h.perspective={znear:u.getZNear(),zfar:u.getZFar(),yfov:u.getYFov()};let m=u.getAspectRatio();m!==null&&(h.perspective.aspectRatio=m)}else h.orthographic={znear:u.getZNear(),zfar:u.getZFar(),xmag:u.getXMag(),ymag:u.getYMag()};return i.cameraIndexMap.set(u,g),h}),n.nodes=r.listNodes().map((u,g)=>{let h=i.createPropertyDef(u);return Re.eq(u.getTranslation(),[0,0,0])||(h.translation=u.getTranslation()),Re.eq(u.getRotation(),[0,0,0,1])||(h.rotation=u.getRotation()),Re.eq(u.getScale(),[1,1,1])||(h.scale=u.getScale()),u.getWeights().length&&(h.weights=u.getWeights()),i.nodeIndexMap.set(u,g),h}),n.skins=r.listSkins().map((u,g)=>{let h=i.createPropertyDef(u),m=u.getInverseBindMatrices();m&&(h.inverseBindMatrices=i.accessorIndexMap.get(m));let w=u.getSkeleton();return w&&(h.skeleton=i.nodeIndexMap.get(w)),h.joints=u.listJoints().map(v=>i.nodeIndexMap.get(v)),i.skinIndexMap.set(u,g),h}),r.listNodes().forEach((u,g)=>{let h=n.nodes[g],m=u.getMesh();m&&(h.mesh=i.meshIndexMap.get(m));let w=u.getCamera();w&&(h.camera=i.cameraIndexMap.get(w));let v=u.getSkin();v&&(h.skin=i.skinIndexMap.get(v)),u.listChildren().length>0&&(h.children=u.listChildren().map(x=>i.nodeIndexMap.get(x)))}),n.animations=r.listAnimations().map((u,g)=>{let h=i.createPropertyDef(u),m=new Map;return h.samplers=u.listSamplers().map((w,v)=>{let x=i.createPropertyDef(w);return x.input=i.accessorIndexMap.get(w.getInput()),x.output=i.accessorIndexMap.get(w.getOutput()),x.interpolation=w.getInterpolation(),m.set(w,v),x}),h.channels=u.listChannels().map(w=>{let v=i.createPropertyDef(w);return v.sampler=m.get(w.getSampler()),v.target={node:i.nodeIndexMap.get(w.getTargetNode()),path:w.getTargetPath()},v}),i.animationIndexMap.set(u,g),h}),n.scenes=r.listScenes().map((u,g)=>{let h=i.createPropertyDef(u);return h.nodes=u.listChildren().map(m=>i.nodeIndexMap.get(m)),i.sceneIndexMap.set(u,g),h});let b=r.getDefaultScene();return b&&(n.scene=r.listScenes().indexOf(b)),n.extensionsUsed=l.map(u=>u.extensionName),n.extensionsRequired=d.map(u=>u.extensionName),l.forEach(u=>u.write(i)),f0(n),a}};function f0(t){let e=[];for(let s in t){let r=t[s];(Array.isArray(r)&&r.length===0||r===null||r===""||r&&typeof r=="object"&&Object.keys(r).length===0)&&e.push(s)}for(let s of e)delete t[s]}var h0=class{_logger=Qn.DEFAULT_INSTANCE;_extensions=new Set;_dependencies={};_vertexLayout="interleaved";_strictResources=!0;lastReadBytes=0;lastWriteBytes=0;setLogger(t){return this._logger=t,this}registerExtensions(t){for(let e of t)this._extensions.add(e),e.register();return this}registerDependencies(t){return Object.assign(this._dependencies,t),this}setVertexLayout(t){return this._vertexLayout=t,this}setStrictResources(t){return this._strictResources=t,this}async read(t){return await this.readJSON(await this.readAsJSON(t))}async readAsJSON(t){let e=await this.readURI(t,"view");this.lastReadBytes=e.byteLength;let s=Vd(e)?this._binaryToJSON(e):{json:JSON.parse(re.decodeText(e)),resources:{}};return await this._readResourcesExternal(s,this.dirname(t)),this._readResourcesInternal(s),s}async readJSON(t){return t=this._copyJSON(t),this._readResourcesInternal(t),r0.read(t,{extensions:Array.from(this._extensions),dependencies:this._dependencies,logger:this._logger})}async binaryToJSON(t){let e=this._binaryToJSON(re.assertView(t));this._readResourcesInternal(e);let s=e.json;if(s.buffers&&s.buffers.some(r=>p0(e,r)))throw new Error("Cannot resolve external buffers with binaryToJSON().");if(s.images&&s.images.some(r=>b0(e,r)))throw new Error("Cannot resolve external images with binaryToJSON().");return e}async readBinary(t){return this.readJSON(await this.binaryToJSON(re.assertView(t)))}async writeJSON(t,e={}){if(e.format==="GLB"&&t.getRoot().listBuffers().length>1)throw new Error("GLB must have 0\u20131 buffers.");return u0.write(t,{format:e.format||"GLTF",basename:e.basename||"",logger:this._logger,vertexLayout:this._vertexLayout,dependencies:{...this._dependencies},extensions:Array.from(this._extensions)})}async writeBinary(t){let{json:e,resources:s}=await this.writeJSON(t,{format:"GLB"}),r=new Uint32Array([1179937895,2,12]),n=JSON.stringify(e),a=re.pad(re.encodeText(n),32),i=re.toView(new Uint32Array([a.byteLength,1313821514])),o=re.concat([i,a]);r[r.length-1]+=o.byteLength;let c=Object.values(s)[0];if(!c||!c.byteLength)return re.concat([re.toView(r),o]);let l=re.pad(c,0),d=re.toView(new Uint32Array([l.byteLength,5130562])),f=re.concat([d,l]);return r[r.length-1]+=f.byteLength,re.concat([re.toView(r),o,f])}async _readResourcesExternal(t,e){let s=t.json.images||[],r=t.json.buffers||[],n=[...s,...r].map(async a=>{let i=a.uri;if(!i||i.match(/data:/))return Promise.resolve();try{t.resources[i]=await this.readURI(this.resolve(e,i),"view"),this.lastReadBytes+=t.resources[i].byteLength}catch(o){if(!this._strictResources&&s.includes(a))this._logger.warn(`Failed to load image URI, "${i}". ${o}`),t.resources[i]=null;else throw o}});await Promise.all(n)}_readResourcesInternal(t){function e(s){if(s.uri){if(s.uri in t.resources){re.assertView(t.resources[s.uri]);return}if(s.uri.match(/data:/)){let r=`__${$y()}.${Gs.extension(s.uri)}`;t.resources[r]=re.createBufferFromDataURI(s.uri),s.uri=r}}}(t.json.images||[]).forEach(s=>{if(s.bufferView===void 0&&s.uri===void 0)throw new Error("Missing resource URI or buffer view.");e(s)}),(t.json.buffers||[]).forEach(e)}_copyJSON(t){let{images:e,buffers:s}=t.json;return t={json:{...t.json},resources:{...t.resources}},e&&(t.json.images=e.map(r=>({...r}))),s&&(t.json.buffers=s.map(r=>({...r}))),t}_binaryToJSON(t){if(!Vd(t))throw new Error("Invalid glTF 2.0 binary.");let e=new Uint32Array(t.buffer,t.byteOffset+12,2);if(e[1]!==1313821514)throw new Error("Missing required GLB JSON chunk.");let s=20,r=e[0],n=re.decodeText(re.toView(t,s,r)),a=JSON.parse(n),i=s+r;if(t.byteLength<=i)return{json:a,resources:{}};let o=new Uint32Array(t.buffer,t.byteOffset+i,2);if(o[1]!==5130562)return{json:a,resources:{}};let c=o[0],l=re.toView(t,i+8,c);return{json:a,resources:{[Ht]:l}}}};function p0(t,e){return e.uri!==void 0&&!(e.uri in t.resources)}function b0(t,e){return e.uri!==void 0&&!(e.uri in t.resources)&&e.bufferView===void 0}function Vd(t){if(t.byteLength<3*Uint32Array.BYTES_PER_ELEMENT)return!1;let e=new Uint32Array(t.buffer,t.byteOffset,3);return e[0]===1179937895&&e[1]===2}var du=class extends h0{_fetchConfig;constructor(t=vo.DEFAULT_INIT){super(),this._fetchConfig=t}async readURI(t,e){let s=await fetch(t,this._fetchConfig);switch(e){case"view":return new Uint8Array(await s.arrayBuffer());case"text":return s.text()}}resolve(t,e){return vo.resolve(t,e)}dirname(t){return vo.dirname(t)}};function g0(){return{vkFormat:0,typeSize:1,pixelWidth:0,pixelHeight:0,pixelDepth:0,layerCount:0,faceCount:1,levelCount:0,supercompressionScheme:0,levels:[],dataFormatDescriptor:[{vendorId:0,descriptorType:0,versionNumber:2,colorModel:0,colorPrimaries:1,transferFunction:2,flags:0,texelBlockDimension:[0,0,0,0],bytesPlane:[0,0,0,0,0,0,0,0],samples:[]}],keyValue:{},globalData:null}}var Es=class{constructor(e,s,r,n){this._dataView=void 0,this._littleEndian=void 0,this._offset=void 0,this._dataView=new DataView(e.buffer,e.byteOffset+s,r),this._littleEndian=n,this._offset=0}_nextUint8(){let e=this._dataView.getUint8(this._offset);return this._offset+=1,e}_nextUint16(){let e=this._dataView.getUint16(this._offset,this._littleEndian);return this._offset+=2,e}_nextUint32(){let e=this._dataView.getUint32(this._offset,this._littleEndian);return this._offset+=4,e}_nextUint64(){let e=this._dataView.getUint32(this._offset,this._littleEndian),s=this._dataView.getUint32(this._offset+4,this._littleEndian),r=e+2**32*s;return this._offset+=8,r}_nextInt32(){let e=this._dataView.getInt32(this._offset,this._littleEndian);return this._offset+=4,e}_nextUint8Array(e){let s=new Uint8Array(this._dataView.buffer,this._dataView.byteOffset+this._offset,e);return this._offset+=e,s}_skip(e){return this._offset+=e,this}_scan(e,s=0){let r=this._offset,n=0;for(;this._dataView.getUint8(this._offset)!==s&&n<e;)n++,this._offset++;return n<e&&this._offset++,new Uint8Array(this._dataView.buffer,this._dataView.byteOffset+r,n)}};var QT=new Uint8Array([0]),Ze=[171,75,84,88,32,50,48,187,13,10,26,10];function uu(t){return new TextDecoder().decode(t)}function ta(t){let e=new Uint8Array(t.buffer,t.byteOffset,Ze.length);if(e[0]!==Ze[0]||e[1]!==Ze[1]||e[2]!==Ze[2]||e[3]!==Ze[3]||e[4]!==Ze[4]||e[5]!==Ze[5]||e[6]!==Ze[6]||e[7]!==Ze[7]||e[8]!==Ze[8]||e[9]!==Ze[9]||e[10]!==Ze[10]||e[11]!==Ze[11])throw new Error("Missing KTX 2.0 identifier.");let s=g0(),r=17*Uint32Array.BYTES_PER_ELEMENT,n=new Es(t,Ze.length,r,!0);s.vkFormat=n._nextUint32(),s.typeSize=n._nextUint32(),s.pixelWidth=n._nextUint32(),s.pixelHeight=n._nextUint32(),s.pixelDepth=n._nextUint32(),s.layerCount=n._nextUint32(),s.faceCount=n._nextUint32(),s.levelCount=n._nextUint32(),s.supercompressionScheme=n._nextUint32();let a=n._nextUint32(),i=n._nextUint32(),o=n._nextUint32(),c=n._nextUint32(),l=n._nextUint64(),d=n._nextUint64(),f=Math.max(s.levelCount,1)*3*8,p=new Es(t,Ze.length+r,f,!0);for(let j=0,H=Math.max(s.levelCount,1);j<H;j++)s.levels.push({levelData:new Uint8Array(t.buffer,t.byteOffset+p._nextUint64(),p._nextUint64()),uncompressedByteLength:p._nextUint64()});let y=new Es(t,a,i,!0);y._skip(4);let b=y._nextUint16(),u=y._nextUint16(),g=y._nextUint16(),h=y._nextUint16(),m=y._nextUint8(),w=y._nextUint8(),v=y._nextUint8(),x=y._nextUint8(),T=[y._nextUint8(),y._nextUint8(),y._nextUint8(),y._nextUint8()],S=[y._nextUint8(),y._nextUint8(),y._nextUint8(),y._nextUint8(),y._nextUint8(),y._nextUint8(),y._nextUint8(),y._nextUint8()],N={vendorId:b,descriptorType:u,versionNumber:g,colorModel:m,colorPrimaries:w,transferFunction:v,flags:x,texelBlockDimension:T,bytesPlane:S,samples:[]},C=(h/4-6)/4;for(let j=0;j<C;j++){let H={bitOffset:y._nextUint16(),bitLength:y._nextUint8(),channelType:y._nextUint8(),samplePosition:[y._nextUint8(),y._nextUint8(),y._nextUint8(),y._nextUint8()],sampleLower:Number.NEGATIVE_INFINITY,sampleUpper:Number.POSITIVE_INFINITY};H.channelType&64?(H.sampleLower=y._nextInt32(),H.sampleUpper=y._nextInt32()):(H.sampleLower=y._nextUint32(),H.sampleUpper=y._nextUint32()),N.samples[j]=H}s.dataFormatDescriptor.length=0,s.dataFormatDescriptor.push(N);let I=new Es(t,o,c,!0);for(;I._offset<c;){let j=I._nextUint32(),H=I._scan(j),te=uu(H);if(s.keyValue[te]=I._nextUint8Array(j-H.byteLength-1),te.match(/^ktx/i)){let be=uu(s.keyValue[te]);s.keyValue[te]=be.substring(0,be.lastIndexOf("\0"))}let pe=j%4?4-j%4:0;I._skip(pe)}if(d<=0)return s;let B=new Es(t,l,d,!0),P=B._nextUint16(),F=B._nextUint16(),V=B._nextUint32(),W=B._nextUint32(),G=B._nextUint32(),Z=B._nextUint32(),ne=[];for(let j=0,H=Math.max(s.levelCount,1);j<H;j++)ne.push({imageFlags:B._nextUint32(),rgbSliceByteOffset:B._nextUint32(),rgbSliceByteLength:B._nextUint32(),alphaSliceByteOffset:B._nextUint32(),alphaSliceByteLength:B._nextUint32()});let Y=l+B._offset,ee=Y+V,ie=ee+W,he=ie+G,le=new Uint8Array(t.buffer,t.byteOffset+Y,V),oe=new Uint8Array(t.buffer,t.byteOffset+ee,W),Q=new Uint8Array(t.buffer,t.byteOffset+ie,G),O=new Uint8Array(t.buffer,t.byteOffset+he,Z);return s.globalData={endpointCount:P,selectorCount:F,imageDescs:ne,endpointsData:le,selectorsData:oe,tablesData:Q,extendedData:O},s}var Wt="EXT_mesh_gpu_instancing",Nt="EXT_mesh_features",st="EXT_meshopt_compression",se="EXT_structural_metadata",sa="EXT_texture_webp",ra="EXT_texture_avif",M0="KHR_accessor_float16",k0="KHR_accessor_float64",Oe="KHR_draco_mesh_compression",Rt="KHR_lights_punctual",Xt="KHR_materials_anisotropy",$t="KHR_materials_clearcoat",Yt="KHR_materials_diffuse_transmission",Jt="KHR_materials_dispersion",Qt="KHR_materials_emissive_strength",Zt="KHR_materials_ior",es="KHR_materials_iridescence",ts="KHR_materials_pbrSpecularGlossiness",ss="KHR_materials_sheen",rs="KHR_materials_specular",ns="KHR_materials_transmission",Ks="KHR_materials_unlit",as="KHR_materials_volume",ct="KHR_materials_variants",fu="KHR_mesh_primitive_restart",hu="KHR_mesh_quantization",is="KHR_node_visibility",na="KHR_texture_basisu",os="KHR_texture_transform",gt="KHR_xmp_json_ld",S0=class extends ce{static EXTENSION_NAME=Nt;init(){this.extensionName=Nt,this.propertyType="FeatureID",this.parentTypes=["Features"]}getDefaults(){return Object.assign(super.getDefaults(),{nullFeatureId:null,label:"",attribute:null,texture:null,propertyTable:null})}getFeatureCount(){return this.get("featureCount")}setFeatureCount(t){return this.set("featureCount",t)}getNullFeatureID(){return this.get("nullFeatureId")}setNullFeatureID(t){return this.set("nullFeatureId",t)}getLabel(){return this.get("label")}setLabel(t){return this.set("label",t)}getAttribute(){return this.get("attribute")}setAttribute(t){return this.set("attribute",t)}getTexture(){return this.getRef("texture")}setTexture(t){return this.setRef("texture",t)}getPropertyTable(){return this.getRef("propertyTable")}setPropertyTable(t){return this.setRef("propertyTable",t)}},E0=class extends ce{static EXTENSION_NAME=Nt;init(){this.extensionName=Nt,this.propertyType="FeatureIDTexture",this.parentTypes=["FeatureID"]}getDefaults(){let t=new Ie(this.graph,"textureInfo");return t.setMinFilter(Ie.MagFilter.NEAREST),t.setMagFilter(Ie.MagFilter.NEAREST),Object.assign(super.getDefaults(),{channels:[0],texture:null,textureInfo:t})}getChannels(){return this.get("channels")}setChannels(t){return this.set("channels",t)}getTexture(){return this.getRef("texture")}setTexture(t){return this.setRef("texture",t)}getTextureInfo(){return this.getRef("texture")?this.getRef("textureInfo"):null}},T0=class extends ce{static EXTENSION_NAME=Nt;init(){this.extensionName=Nt,this.propertyType="Features",this.parentTypes=[D.PRIMITIVE]}getDefaults(){return Object.assign(super.getDefaults(),{featureIds:new Ee([])})}listFeatureIDs(){return this.listRefs("featureIds")}addFeatureID(t){return this.addRef("featureIds",t)}removeFeatureID(t){return this.removeRef("featureIds",t)}},Ir=Nt,Bo=class extends ke{extensionName=Nt;static EXTENSION_NAME=Nt;createFeatures(){return new T0(this.document.getGraph())}createFeatureID(){return new S0(this.document.getGraph())}createFeatureIDTexture(){return new E0(this.document.getGraph())}read(t){return(t.jsonDoc.json.meshes||[]).forEach((e,s)=>{(e.primitives||[]).forEach((r,n)=>{this._readPrimitive(t,s,r,n)})}),this}_readPrimitive(t,e,s,r){if(!s.extensions||!s.extensions[Ir])return;let n=this.createFeatures(),a=s.extensions[Ir];for(let i of a.featureIds){let o=A0(this.document,this,t,i);n.addFeatureID(o)}t.meshes[e].listPrimitives()[r].setExtension(Ir,n)}write(t){let e=t.jsonDoc.json.meshes;if(!e)return this;for(let s of this.document.getRoot().listMeshes()){let r=e[t.meshIndexMap.get(s)];s.listPrimitives().forEach((n,a)=>{let i=r.primitives[a];this._writePrimitive(t,n,i)})}return this}_writePrimitive(t,e,s){let r=e.getExtension(Ir);if(!r)return;let n={featureIds:[]};r.listFeatureIDs().forEach(a=>{n.featureIds.push(_0(this.document,t,a))}),s.extensions=s.extensions||{},s.extensions[Ir]=n}};function A0(t,e,s,r){let n=e.createFeatureID().setFeatureCount(r.featureCount);r.nullFeatureId!==void 0&&n.setNullFeatureID(r.nullFeatureId),r.label!==void 0&&n.setLabel(r.label),r.attribute!==void 0&&n.setAttribute(r.attribute);let a=r.texture;if(a!==void 0){let i=I0(e,s,a);n.setTexture(i)}if(r.propertyTable!==void 0){let i=t.getRoot().getExtension(se).listPropertyTables();n.setPropertyTable(i[r.propertyTable])}return n}function I0(t,e,s){let r=t.createFeatureIDTexture(),{json:n}=e.jsonDoc;if(s.channels&&r.setChannels(s.channels),s.index!==void 0){let a=n.textures[s.index].source;r.setTexture(e.textures[a]),e.setTextureInfo(r.getTextureInfo(),s)}return r}function _0(t,e,s){let r=t.getRoot(),n={featureCount:s.getFeatureCount()};if(s.getNullFeatureID()!=null&&(n.nullFeatureId=s.getNullFeatureID()),s.getLabel()&&(n.label=s.getLabel()),s.getAttribute()!=null&&(n.attribute=s.getAttribute()),s.getTexture()){let a=s.getTexture(),i=a.getTexture(),o=a.getTextureInfo();n.texture=e.createTextureInfoDef(i,o);let c=a.getChannels();Re.eq(c,[0])||(n.texture.channels=c)}if(s.getPropertyTable()){let a=r.getExtension(se),i=s.getPropertyTable();n.propertyTable=a.listPropertyTables().indexOf(i)}return n}var Ro="INSTANCE_ATTRIBUTE",R0=class extends ce{static EXTENSION_NAME=Wt;init(){this.extensionName=Wt,this.propertyType="InstancedMesh",this.parentTypes=[D.NODE]}getDefaults(){return Object.assign(super.getDefaults(),{attributes:new je})}getAttribute(t){return this.getRefMap("attributes",t)}setAttribute(t,e){return this.setRefMap("attributes",t,e,{usage:Ro})}listAttributes(){return this.listRefMapValues("attributes")}listSemantics(){return this.listRefMapKeys("attributes")}},N0=class extends ke{static EXTENSION_NAME=Wt;extensionName=Wt;prewriteTypes=[D.ACCESSOR];createInstancedMesh(){return new R0(this.document.getGraph())}read(t){return(t.jsonDoc.json.nodes||[]).forEach((e,s)=>{if(!e.extensions||!e.extensions.EXT_mesh_gpu_instancing)return;let r=e.extensions[Wt],n=this.createInstancedMesh();for(let a in r.attributes)n.setAttribute(a,t.accessors[r.attributes[a]]);t.nodes[s].setExtension(Wt,n)}),this}prewrite(t){t.accessorUsageGroupedByParent.add(Ro);for(let e of this.properties)for(let s of e.listAttributes())t.addAccessorToUsageGroup(s,Ro);return this}write(t){let e=t.jsonDoc;return this.document.getRoot().listNodes().forEach(s=>{let r=s.getExtension(Wt);if(r){let n=t.nodeIndexMap.get(s),a=e.json.nodes[n],i={attributes:{}};r.listSemantics().forEach(o=>{let c=r.getAttribute(o);i.attributes[o]=t.accessorIndexMap.get(c)}),a.extensions=a.extensions||{},a.extensions[Wt]=i}}),this}},C0=(function(t){return t.QUANTIZE="quantize",t.FILTER="filter",t})({});function B0(t){return!t.extensions||!t.extensions.EXT_meshopt_compression?!1:!!t.extensions[st].fallback}var{BYTE:O0,SHORT:pu,FLOAT:P0}=J.ComponentType,{encodeNormalizedInt:bu,decodeNormalizedInt:No}=Re;function F0(t,e,s,r){let{filter:n,bits:a}=r,i={array:t.getArray(),byteStride:t.getElementSize()*t.getComponentSize(),componentType:t.getComponentType(),normalized:t.getNormalized()};if(s!=="ATTRIBUTES")return i;if(n!=="NONE"){let o=t.getNormalized()?L0(t):new Float32Array(i.array);switch(n){case"EXPONENTIAL":i.byteStride=t.getElementSize()*4,i.componentType=P0,i.normalized=!1,i.array=e.encodeFilterExp(o,t.getCount(),i.byteStride,a);break;case"OCTAHEDRAL":i.byteStride=a>8?8:4,i.componentType=a>8?pu:O0,i.normalized=!0,o=t.getElementSize()===3?U0(o):o,i.array=e.encodeFilterOct(o,t.getCount(),i.byteStride,a);break;case"QUATERNION":i.byteStride=8,i.componentType=pu,i.normalized=!0,i.array=e.encodeFilterQuat(o,t.getCount(),i.byteStride,a);break;default:throw new Error("Invalid filter.")}i.min=t.getMin([]),i.max=t.getMax([]),t.getNormalized()&&(i.min=i.min.map(c=>No(c,t.getComponentType())),i.max=i.max.map(c=>No(c,t.getComponentType()))),i.normalized&&(i.min=i.min.map(c=>bu(c,i.componentType)),i.max=i.max.map(c=>bu(c,i.componentType)))}else i.byteStride%4&&(i.array=j0(i.array,t.getElementSize()),i.byteStride=i.array.byteLength/t.getCount());return i}function L0(t){let e=t.getComponentType(),s=t.getArray(),r=new Float32Array(s.length);for(let n=0;n<s.length;n++)r[n]=No(s[n],e);return r}function j0(t,e){let s=re.padNumber(t.BYTES_PER_ELEMENT*e)/t.BYTES_PER_ELEMENT,r=t.length/e,n=new t.constructor(r*s);for(let a=0;a*e<t.length;a++)for(let i=0;i<e;i++)n[a*s+i]=t[a*e+i];return n}function U0(t){let e=new Float32Array(t.length*4/3);for(let s=0,r=t.length/3;s<r;s++)e[s*4]=t[s*3],e[s*4+1]=t[s*3+1],e[s*4+2]=t[s*3+2];return e}function D0(t,e){return e===Vt.BufferViewUsage.ELEMENT_ARRAY_BUFFER?t.listParents().some(s=>s instanceof Ar&&s.getMode()===Ar.Mode.TRIANGLES)?"TRIANGLES":"INDICES":"ATTRIBUTES"}function z0(t,e){let s=e.getGraph().listParentEdges(t).filter(r=>!(r.getParent()instanceof Ao));for(let r of s){let n=r.getName(),a=r.getAttributes().key||"",i=r.getParent().propertyType===D.PRIMITIVE_TARGET;if(n==="indices")return{filter:"NONE"};if(n==="attributes"){if(a==="POSITION")return{filter:"NONE"};if(a==="TEXCOORD_0")return{filter:"NONE"};if(a.startsWith("JOINTS_"))return{filter:"NONE"};if(a.startsWith("WEIGHTS_"))return{filter:"NONE"};if(a==="NORMAL"||a==="TANGENT")return i?{filter:"NONE"}:{filter:"OCTAHEDRAL",bits:8}}if(n==="output"){let o=Cu(t);return o==="rotation"?{filter:"QUATERNION",bits:16}:o==="translation"?{filter:"EXPONENTIAL",bits:12}:o==="scale"?{filter:"EXPONENTIAL",bits:12}:{filter:"NONE"}}if(n==="input")return{filter:"NONE"};if(n==="inverseBindMatrices")return{filter:"NONE"}}return{filter:"NONE"}}function Cu(t){for(let e of t.listParents())if(e instanceof Zn){for(let s of e.listParents())if(s instanceof To)return s.getTargetPath()}return null}var gu={method:"quantize"},Oo=class extends ke{extensionName=st;prereadTypes=[D.BUFFER,D.PRIMITIVE];prewriteTypes=[D.BUFFER,D.ACCESSOR];readDependencies=["meshopt.decoder"];writeDependencies=["meshopt.encoder"];static EXTENSION_NAME=st;static EncoderMethod=C0;_decoder=null;_decoderFallbackBufferMap=new Map;_encoder=null;_encoderOptions=gu;_encoderFallbackBuffer=null;_encoderBufferViews={};_encoderBufferViewData={};_encoderBufferViewAccessors={};install(t,e){return t==="meshopt.decoder"&&(this._decoder=e),t==="meshopt.encoder"&&(this._encoder=e),this}setEncoderOptions(t){return this._encoderOptions={...gu,...t},this}preread(t,e){if(!this._decoder){if(!this.isRequired())return this;throw new Error(`[${st}] Please install extension dependency, "meshopt.decoder".`)}if(!this._decoder.supported){if(!this.isRequired())return this;throw new Error(`[${st}]: Missing WASM support.`)}return e===D.BUFFER?this._prereadBuffers(t):e===D.PRIMITIVE&&this._prereadPrimitives(t),this}_prereadBuffers(t){let e=t.jsonDoc;(e.json.bufferViews||[]).forEach((s,r)=>{if(!s.extensions||!s.extensions.EXT_meshopt_compression)return;let n=s.extensions[st],a=n.byteOffset||0,i=n.byteLength||0,o=n.count,c=n.byteStride,l=new Uint8Array(o*c),d=e.json.buffers[n.buffer],f=d.uri?e.resources[d.uri]:e.resources[Ht],p=re.toView(f,a,i);this._decoder.decodeGltfBuffer(l,o,c,p,n.mode,n.filter),t.bufferViews[r]=l})}_prereadPrimitives(t){let e=t.jsonDoc;(e.json.bufferViews||[]).forEach(s=>{if(!s.extensions||!s.extensions.EXT_meshopt_compression)return;let r=s.extensions[st],n=t.buffers[r.buffer],a=t.buffers[s.buffer],i=e.json.buffers[s.buffer];B0(i)&&this._decoderFallbackBufferMap.set(a,n)})}read(t){if(!this.isRequired())return this;for(let[e,s]of this._decoderFallbackBufferMap){for(let r of e.listParents())r instanceof J&&r.swap(e,s);e.dispose()}return this}prewrite(t,e){return e===D.ACCESSOR?this._prewriteAccessors(t):e===D.BUFFER&&this._prewriteBuffers(t),this}_prewriteAccessors(t){let e=t.jsonDoc.json,s=this._encoder,r=this._encoderOptions,n=this.document.getGraph(),a=this.document.createBuffer(),i=this.document.getRoot().listBuffers().indexOf(a),o=1,c=new Map,l=d=>{for(let f of n.listParents(d)){if(f.propertyType===D.ROOT)continue;let p=c.get(d);return p===void 0&&c.set(d,p=o++),p}return-1};this._encoderFallbackBuffer=a,this._encoderBufferViews={},this._encoderBufferViewData={},this._encoderBufferViewAccessors={};for(let d of this.document.getRoot().listAccessors()){if(Cu(d)==="weights"||d.getSparse())continue;let f=t.getAccessorUsage(d),p=t.accessorUsageGroupedByParent.has(f)?l(d):null,y=D0(d,f),b=r.method==="filter"?z0(d,this.document):{filter:"NONE"},u=F0(d,s,y,b),{array:g,byteStride:h}=u,m=d.getBuffer();if(!m)throw new Error(`${st}: Missing buffer for accessor.`);let w=this.document.getRoot().listBuffers().indexOf(m),v=[f,p,y,b.filter,h,w].join(":"),x=this._encoderBufferViews[v],T=this._encoderBufferViewData[v],S=this._encoderBufferViewAccessors[v];(!x||!T)&&(S=this._encoderBufferViewAccessors[v]=[],T=this._encoderBufferViewData[v]=[],x=this._encoderBufferViews[v]={buffer:i,target:Vt.USAGE_TO_TARGET[f],byteOffset:0,byteLength:0,byteStride:f===Vt.BufferViewUsage.ARRAY_BUFFER?h:void 0,extensions:{[st]:{buffer:w,byteOffset:0,byteLength:0,mode:y,filter:b.filter!=="NONE"?b.filter:void 0,byteStride:h,count:0}}});let A=t.createAccessorDef(d);A.componentType=u.componentType,A.normalized=u.normalized,A.byteOffset=x.byteLength,A.min&&u.min&&(A.min=u.min),A.max&&u.max&&(A.max=u.max),t.accessorIndexMap.set(d,e.accessors.length),e.accessors.push(A),S.push(A),T.push(new Uint8Array(g.buffer,g.byteOffset,g.byteLength)),x.byteLength+=g.byteLength,x.extensions.EXT_meshopt_compression.count+=d.getCount()}}_prewriteBuffers(t){let e=this._encoder;for(let s in this._encoderBufferViews){let r=this._encoderBufferViews[s],n=this._encoderBufferViewData[s],a=this.document.getRoot().listBuffers()[r.extensions[st].buffer],i=t.otherBufferViews.get(a)||[],{count:o,byteStride:c,mode:l}=r.extensions[st],d=re.concat(n),f=e.encodeGltfBuffer(d,o,c,l),p=re.pad(f);r.extensions[st].byteLength=f.byteLength,n.length=0,n.push(p),i.push(p),t.otherBufferViews.set(a,i)}}write(t){let e=0;for(let a in this._encoderBufferViews){let i=this._encoderBufferViews[a],o=this._encoderBufferViewData[a][0],c=t.otherBufferViewsIndexMap.get(o),l=this._encoderBufferViewAccessors[a];for(let y of l)y.bufferView=c;let d=t.jsonDoc.json.bufferViews[c],f=d.byteOffset||0;Object.assign(d,i),d.byteOffset=e;let p=d.extensions[st];p.byteOffset=f,e+=re.padNumber(i.byteLength)}let s=this._encoderFallbackBuffer,r=t.bufferIndexMap.get(s),n=t.jsonDoc.json.buffers[r];return n.byteLength=e,n.extensions={[st]:{fallback:!0}},s.dispose(),this}},G0=class extends ce{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="StructuralMetadata",this.parentTypes=[D.ROOT]}getDefaults(){return Object.assign(super.getDefaults(),{schema:null,schemaUri:"",propertyTables:new Ke,propertyTextures:new Ke,propertyAttributes:new Ke})}getSchema(){return this.getRef("schema")}setSchema(t){return this.setRef("schema",t)}getSchemaUri(){return this.get("schemaUri")}setSchemaUri(t){return this.set("schemaUri",t)}listPropertyTables(){return this.listRefs("propertyTables")}addPropertyTable(t){return this.addRef("propertyTables",t)}removePropertyTable(t){return this.removeRef("propertyTables",t)}listPropertyTextures(){return this.listRefs("propertyTextures")}addPropertyTexture(t){return this.addRef("propertyTextures",t)}removePropertyTexture(t){return this.removeRef("propertyTextures",t)}listPropertyAttributes(){return this.listRefs("propertyAttributes")}addPropertyAttribute(t){return this.addRef("propertyAttributes",t)}removePropertyAttribute(t){return this.removeRef("propertyAttributes",t)}},K0=class extends ce{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="Schema",this.parentTypes=["StructuralMetadata"]}getDefaults(){return Object.assign(super.getDefaults(),{description:"",version:"",classes:new je,enums:new je})}getId(){return this.get("id")}setId(t){return this.set("id",t)}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}getVersion(){return this.get("version")}setVersion(t){return this.set("version",t)}setClass(t,e){return this.setRefMap("classes",t,e)}getClass(t){return this.getRefMap("classes",t)}listClassKeys(){return this.listRefMapKeys("classes")}listClassValues(){return this.listRefMapValues("classes")}setEnum(t,e){return this.setRefMap("enums",t,e)}getEnum(t){return this.getRefMap("enums",t)}listEnumKeys(){return this.listRefMapKeys("enums")}listEnumValues(){return this.listRefMapValues("enums")}},V0=class extends ce{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="Class",this.parentTypes=["Schema"]}getDefaults(){return Object.assign(super.getDefaults(),{description:"",properties:new je})}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}setProperty(t,e){return this.setRefMap("properties",t,e)}getProperty(t){return this.getRefMap("properties",t)}listPropertyKeys(){return this.listRefMapKeys("properties")}listPropertyValues(){return this.listRefMapValues("properties")}},H0=class extends ce{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="ClassProperty",this.parentTypes=["Class"]}getDefaults(){return Object.assign(super.getDefaults(),{description:"",componentType:null,enumType:null,array:null,count:null,normalized:null,offset:null,scale:null,max:null,min:null,required:null,noData:null,default:null})}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}getType(){return this.get("type")}setType(t){return this.set("type",t)}getComponentType(){return this.get("componentType")}setComponentType(t){return this.set("componentType",t)}getEnumType(){return this.get("enumType")}setEnumType(t){return this.set("enumType",t)}getArray(){return this.get("array")}setArray(t){return this.set("array",t)}getCount(){return this.get("count")}setCount(t){return this.set("count",t)}getNormalized(){return this.get("normalized")}setNormalized(t){return this.set("normalized",t)}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getMax(){return this.get("max")}setMax(t){return this.set("max",t)}getMin(){return this.get("min")}setMin(t){return this.set("min",t)}getRequired(){return this.get("required")}setRequired(t){return this.set("required",t)}getNoData(){return this.get("noData")}setNoData(t){return this.set("noData",t)}getDefault(){return this.get("default")}setDefault(t){return this.set("default",t)}},q0=class extends ce{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="Enum",this.parentTypes=["Schema"]}getDefaults(){return Object.assign(super.getDefaults(),{description:"",valueType:"UINT16",values:new Ke})}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}getValueType(){return this.get("valueType")}setValueType(t){return this.set("valueType",t)}listValues(){return this.listRefs("values")}addEnumValue(t){return this.addRef("values",t)}removeEnumValue(t){return this.removeRef("values",t)}},W0=class extends ce{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="EnumValue",this.parentTypes=["Enum"]}getDefaults(){return Object.assign(super.getDefaults(),{description:null})}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}getValue(){return this.get("value")}setValue(t){return this.set("value",t)}},X0=class extends ce{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="PropertyTable",this.parentTypes=["StructuralMetadata"]}getDefaults(){return Object.assign(super.getDefaults(),{properties:new je})}getClass(){return this.get("class")}setClass(t){return this.set("class",t)}getCount(){return this.get("count")}setCount(t){return this.set("count",t)}setProperty(t,e){return this.setRefMap("properties",t,e)}getProperty(t){return this.getRefMap("properties",t)}listPropertyKeys(){return this.listRefMapKeys("properties")}listPropertyValues(){return this.listRefMapValues("properties")}},$0=class extends ce{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="PropertyTableProperty",this.parentTypes=["PropertyTable"]}getDefaults(){return Object.assign(super.getDefaults(),{arrayOffsets:null,stringOffsets:null,arrayOffsetType:null,stringOffsetType:null,offset:null,scale:null,max:null,min:null})}getValues(){return this.get("values")}setValues(t){return this.set("values",t)}getArrayOffsets(){return this.get("arrayOffsets")}setArrayOffsets(t){return this.set("arrayOffsets",t)}getStringOffsets(){return this.get("stringOffsets")}setStringOffsets(t){return this.set("stringOffsets",t)}getArrayOffsetType(){return this.get("arrayOffsetType")}setArrayOffsetType(t){return this.set("arrayOffsetType",t)}getStringOffsetType(){return this.get("stringOffsetType")}setStringOffsetType(t){return this.set("stringOffsetType",t)}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getMax(){return this.get("max")}setMax(t){return this.set("max",t)}getMin(){return this.get("min")}setMin(t){return this.set("min",t)}},Y0=class extends ce{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="PropertyTexture",this.parentTypes=["StructuralMetadata"]}getDefaults(){return Object.assign(super.getDefaults(),{properties:new je})}getClass(){return this.get("class")}setClass(t){return this.set("class",t)}setProperty(t,e){return this.setRefMap("properties",t,e)}getProperty(t){return this.getRefMap("properties",t)}listPropertyKeys(){return this.listRefMapKeys("properties")}listPropertyValues(){return this.listRefMapValues("properties")}},J0=class extends ce{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="PropertyTextureProperty",this.parentTypes=["PropertyTexture"]}getDefaults(){let t=new Ie(this.graph,"textureInfo");return t.setMinFilter(Ie.MagFilter.NEAREST),t.setMagFilter(Ie.MagFilter.NEAREST),Object.assign(super.getDefaults(),{channels:[0],texture:null,textureInfo:t,offset:null,scale:null,max:null,min:null})}getChannels(){return this.get("channels")}setChannels(t){return this.set("channels",t)}getTexture(){return this.getRef("texture")}setTexture(t){return this.setRef("texture",t)}getTextureInfo(){return this.getRef("texture")?this.getRef("textureInfo"):null}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getMax(){return this.get("max")}setMax(t){return this.set("max",t)}getMin(){return this.get("min")}setMin(t){return this.set("min",t)}},Q0=class extends ce{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="PropertyAttribute",this.parentTypes=["StructuralMetadata"]}getDefaults(){return Object.assign(super.getDefaults(),{properties:new je})}getClass(){return this.get("class")}setClass(t){return this.set("class",t)}setProperty(t,e){return this.setRefMap("properties",t,e)}getProperty(t){return this.getRefMap("properties",t)}listPropertyKeys(){return this.listRefMapKeys("properties")}listPropertyValues(){return this.listRefMapValues("properties")}},Z0=class extends ce{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="PropertyAttributeProperty",this.parentTypes=["PropertyAttribute"]}getDefaults(){return Object.assign(super.getDefaults(),{offset:null,scale:null,max:null,min:null})}getAttribute(){return this.get("attribute")}setAttribute(t){return this.set("attribute",t)}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getMax(){return this.get("max")}setMax(t){return this.set("max",t)}getMin(){return this.get("min")}setMin(t){return this.set("min",t)}},ew=class extends ce{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="NodeStructuralMetadata",this.parentTypes=[D.NODE]}getDefaults(){return Object.assign(super.getDefaults(),{class:"",properties:{}})}getClass(){return this.get("class")}setClass(t){return this.set("class",t)}getProperties(){return this.get("properties")}setProperties(t){return this.set("properties",t)}},tw=class extends ce{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="MeshPrimitiveStructuralMetadata",this.parentTypes=[D.PRIMITIVE]}getDefaults(){return Object.assign(super.getDefaults(),{propertyTextures:new Ke,propertyAttributes:new Ke})}listPropertyTextures(){return this.listRefs("propertyTextures")}addPropertyTexture(t){return this.addRef("propertyTextures",t)}removePropertyTexture(t){return this.removeRef("propertyTextures",t)}listPropertyAttributes(){return this.listRefs("propertyAttributes")}addPropertyAttribute(t){return this.addRef("propertyAttributes",t)}removePropertyAttribute(t){return this.removeRef("propertyAttributes",t)}},sw=class extends ke{extensionName=se;static EXTENSION_NAME=se;prewriteTypes=[D.BUFFER];prereadTypes=[D.SCENE];createStructuralMetadata(){return new G0(this.document.getGraph())}createSchema(){return new K0(this.document.getGraph())}createClass(){return new V0(this.document.getGraph())}createClassProperty(){return new H0(this.document.getGraph())}createEnum(){return new q0(this.document.getGraph())}createEnumValue(){return new W0(this.document.getGraph())}createPropertyTable(){return new X0(this.document.getGraph())}createPropertyTableProperty(){return new $0(this.document.getGraph())}createPropertyTexture(){return new Y0(this.document.getGraph())}createPropertyTextureProperty(){return new J0(this.document.getGraph())}createPropertyAttribute(){return new Q0(this.document.getGraph())}createPropertyAttributeProperty(){return new Z0(this.document.getGraph())}createNodeStructuralMetadata(){return new ew(this.document.getGraph())}createMeshPrimitiveStructuralMetadata(){return new tw(this.document.getGraph())}read(t){return this}preread(t){let e=this.document.getRoot(),{json:s}=t.jsonDoc,r=s.extensions[se],n=rw(this,t,r);return e.setExtension(se,n),(s.meshes||[]).forEach((a,i)=>{let o=t.meshes[i].listPrimitives();(a.primitives||[]).forEach((c,l)=>{let d=o[l];this._readPrimitive(n,d,c)})}),(s.nodes||[]).forEach((a,i)=>{this._readNode(t.nodes[i],a)}),this}_readPrimitive(t,e,s){if(!s.extensions||!s.extensions.EXT_structural_metadata)return;let r=this.createMeshPrimitiveStructuralMetadata(),n=s.extensions[se],a=t.listPropertyTextures(),i=n.propertyTextures||[];for(let l of i){let d=a[l];r.addPropertyTexture(d)}let o=t.listPropertyAttributes(),c=n.propertyAttributes||[];for(let l of c){let d=o[l];r.addPropertyAttribute(d)}e.setExtension(se,r)}_readNode(t,e){if(!e.extensions||!e.extensions.EXT_structural_metadata)return;let s=e.extensions[se],r=this.createNodeStructuralMetadata().setClass(s.class).setProperties(s.properties);t.setExtension(se,r)}write(t){let e=this.document.getRoot(),s=e.getExtension(se);if(!s)return this;let r=t.jsonDoc.json,n=bw(t,s);r.extensions=r.extensions||{},r.extensions[se]=n;let a=e.listMeshes(),i=r.meshes;if(i)for(let l of a){let d=i[t.meshIndexMap.get(l)];l.listPrimitives().forEach((f,p)=>{let y=d.primitives[p];this._writePrimitive(s,f,y)})}let o=e.listNodes(),c=r.nodes;if(c)for(let l of o){let d=t.nodeIndexMap.get(l);this._writeNode(l,c[d])}return this}_writePrimitive(t,e,s){let r=e.getExtension(se);if(!r)return;let n=t.listPropertyTextures(),a=t.listPropertyAttributes(),i,o,c=r.listPropertyTextures();if(c.length>0){i=[];for(let f of c){let p=n.indexOf(f);if(p>=0)i.push(p);else throw new Error(`${se}: Invalid property texture in mesh primitive`)}}let l=r.listPropertyAttributes();if(l.length>0){o=[];for(let f of l){let p=a.indexOf(f);if(p>=0)o.push(p);else throw new Error(`${se}: Invalid property attribute in mesh primitive`)}}let d={propertyTextures:i,propertyAttributes:o};s.extensions=s.extensions||{},s.extensions[se]=d}_writeNode(t,e){let s=t.getExtension("EXT_structural_metadata");s&&(e.extensions=e.extensions||{},e.extensions[se]={class:s.getClass(),properties:s.getProperties()})}prewrite(t,e){return e===D.BUFFER&&this._prewriteBuffers(t),this}_prewriteBuffers(t){let e=this.document,s=e.getRoot().getExtension(se);t.jsonDoc.json.bufferViews||=[];for(let r of s.listPropertyTables())for(let n of r.listPropertyValues()){let a=Aw(e,t);a.push(n.getValues());let i=n.getArrayOffsets();i&&a.push(i);let o=n.getStringOffsets();o&&a.push(o)}}};function rw(t,e,s){let r=t.createStructuralMetadata();if(s.schema!==void 0){let o=nw(t,s.schema);r.setSchema(o)}else if(s.schemaUri){let o=s.schemaUri;r.setSchemaUri(o)}let n=s.propertyTextures||[];for(let o of n){let c=lw(t,e,o);r.addPropertyTexture(c)}let a=s.propertyTables||[];for(let o of a){let c=uw(t,e,o);r.addPropertyTable(c)}let i=s.propertyAttributes||[];for(let o of i){let c=hw(t,o);r.addPropertyAttribute(c)}return r}function nw(t,e){let s=t.createSchema().setId(e.id);e.name!==void 0&&s.setName(e.name),e.description!==void 0&&s.setDescription(e.description),e.version!==void 0&&s.setVersion(e.version);let r=e.classes||{};for(let a of Object.keys(r)){let i=r[a];s.setClass(a,aw(t,i))}let n=e.enums||{};for(let a of Object.keys(n))s.setEnum(a,ow(t,n[a]));return s}function aw(t,e){let s=t.createClass();e.name!==void 0&&s.setName(e.name),e.description!==void 0&&s.setDescription(e.description);let r=e.properties||{};for(let n of Object.keys(r)){let a=iw(t,r[n]);s.setProperty(n,a)}return s}function iw(t,e){let s=t.createClassProperty().setType(e.type);return e.name!==void 0&&s.setName(e.name),e.description!==void 0&&s.setDescription(e.description),e.componentType!==void 0&&s.setComponentType(e.componentType),e.enumType!==void 0&&s.setEnumType(e.enumType),e.array!==void 0&&s.setArray(e.array),e.count!==void 0&&s.setCount(e.count),e.normalized!==void 0&&s.setNormalized(e.normalized),e.offset!==void 0&&s.setOffset(e.offset),e.scale!==void 0&&s.setScale(e.scale),e.max!==void 0&&s.setMax(e.max),e.min!==void 0&&s.setMin(e.min),e.required!==void 0&&s.setRequired(e.required),e.noData!==void 0&&s.setNoData(e.noData),e.default!==void 0&&s.setDefault(e.default),s}function ow(t,e){let s=t.createEnum();e.name!==void 0&&s.setName(e.name),e.description!==void 0&&s.setDescription(e.description),e.valueType!==void 0&&s.setValueType(e.valueType);let r=e.values||{};for(let n of r)s.addEnumValue(cw(t,n));return s}function cw(t,e){let s=t.createEnumValue();return e.name!==void 0&&s.setName(e.name),e.description!==void 0&&s.setDescription(e.description),e.value!==void 0&&s.setValue(e.value),s}function lw(t,e,s){let r=t.createPropertyTexture();r.setClass(s.class),s.name!==void 0&&r.setName(s.name);let n=s.properties||{};for(let a of Object.keys(n)){let i=dw(t,e,n[a]);r.setProperty(a,i)}return r}function dw(t,e,s){let r=t.createPropertyTextureProperty(),n=e.jsonDoc.json.textures||[];s.channels&&r.setChannels(s.channels);let a=n[s.index].source;if(a!==void 0){let i=e.textures[a];r.setTexture(i);let o=r.getTextureInfo();o&&e.setTextureInfo(o,s)}return s.offset!==void 0&&r.setOffset(s.offset),s.scale!==void 0&&r.setScale(s.scale),s.max!==void 0&&r.setMax(s.max),s.min!==void 0&&r.setMin(s.min),r}function uw(t,e,s){let r=t.createPropertyTable().setClass(s.class).setCount(s.count);s.name!==void 0&&r.setName(s.name);let n=s.properties||{};for(let a of Object.keys(n)){let i=fw(t,e,n[a]);r.setProperty(a,i)}return r}function fw(t,e,s){let r=t.createPropertyTableProperty(),n=Io(e,s.values);if(r.setValues(n),s.arrayOffsets!==void 0){let a=Io(e,s.arrayOffsets);r.setArrayOffsets(a)}if(s.stringOffsets!==void 0){let a=Io(e,s.stringOffsets);r.setStringOffsets(a)}return s.arrayOffsetType!==void 0&&r.setArrayOffsetType(s.arrayOffsetType),s.stringOffsetType!==void 0&&r.setStringOffsetType(s.stringOffsetType),s.offset!==void 0&&r.setOffset(s.offset),s.scale!==void 0&&r.setScale(s.scale),s.max!==void 0&&r.setMax(s.max),s.min!==void 0&&r.setMin(s.min),r}function hw(t,e){let s=t.createPropertyAttribute();s.setClass(e.class),e.name!==void 0&&s.setName(e.name);let r=e.properties||{};for(let n of Object.keys(r)){let a=pw(t,r[n]);s.setProperty(n,a)}return s}function pw(t,e){let s=t.createPropertyAttributeProperty();return s.setAttribute(e.attribute),e.offset!==void 0&&s.setOffset(e.offset),e.scale!==void 0&&s.setScale(e.scale),e.max!==void 0&&s.setMax(e.max),e.min!==void 0&&s.setMin(e.min),s}function bw(t,e){let s={},r=e.getSchema();r&&(s.schema=gw(r));let n=e.getSchemaUri();n&&(s.schemaUri=n);let a=e.listPropertyTables();if(a.length>0){let c=[];for(let l of a){let d=xw(t,l);c.push(d)}s.propertyTables=c}let i=e.listPropertyTextures();if(i.length>0){let c=[];for(let l of i){let d=Ew(t,l);c.push(d)}s.propertyTextures=c}let o=e.listPropertyAttributes();if(o.length>0){let c=[];for(let l of o){let d=kw(l);c.push(d)}s.propertyAttributes=c}return s}function gw(t){let e={id:t.getId()},s=t.listClassKeys();if(s.length>0){e.classes={};for(let n of s){let a=mw(t.getClass(n));e.classes[n]=a}}let r=t.listEnumKeys();if(r.length>0){e.enums={};for(let n of r){let a=ww(t.getEnum(n));e.enums[n]=a}}return t.getName()&&(e.name=t.getName()),t.getDescription()&&(e.description=t.getDescription()),t.getVersion()&&(e.version=t.getVersion()),e}function mw(t){let e={},s=t.listPropertyKeys();if(s.length>0){e.properties={};for(let r of s){let n=t.getProperty(r);e.properties[r]=yw(n)}}return t.getName()&&(e.name=t.getName()),t.getDescription()&&(e.description=t.getDescription()),e}function yw(t){let e={type:t.getType()};return t.getArray()&&(e.array=t.getArray()),t.getNormalized()&&(e.normalized=t.getNormalized()),t.getRequired()&&(e.required=t.getRequired()),t.getName()&&(e.name=t.getName()),t.getDescription()&&(e.description=t.getDescription()),t.getComponentType()!=null&&(e.componentType=t.getComponentType()),t.getEnumType()!=null&&(e.enumType=t.getEnumType()),t.getCount()!=null&&(e.count=t.getCount()),t.getOffset()!=null&&(e.offset=t.getOffset()),t.getScale()!=null&&(e.scale=t.getScale()),t.getMax()!=null&&(e.max=t.getMax()),t.getMin()!=null&&(e.min=t.getMin()),t.getNoData()!=null&&(e.noData=t.getNoData()),t.getDefault()!=null&&(e.default=t.getDefault()),e}function ww(t){let e={values:t.listValues().map(vw)};return t.getName()&&(e.name=t.getName()),t.getDescription()&&(e.description=t.getDescription()),t.getValueType()!=="UINT16"&&(e.valueType=t.getValueType()),e}function vw(t){let e={name:t.getName(),value:t.getValue()};return t.getDescription()&&(e.description=t.getDescription()),e}function xw(t,e){let s={class:e.getClass(),count:e.getCount()};e.getName()&&(s.name=e.getName());let r=e.listPropertyKeys();if(r.length>0){s.properties={};for(let n of r){let a=Mw(t,e.getProperty(n));s.properties[n]=a}}return s}function Mw(t,e){let s=e.getValues(),r={values:t.otherBufferViewsIndexMap.get(s)};if(e.getArrayOffsets()){let n=e.getArrayOffsets();r.arrayOffsets=t.otherBufferViewsIndexMap.get(n)}if(e.getStringOffsets()){let n=e.getStringOffsets();r.stringOffsets=t.otherBufferViewsIndexMap.get(n)}return e.getArrayOffsetType()!=null&&(r.arrayOffsetType=e.getArrayOffsetType()),e.getStringOffsetType()!=null&&(r.stringOffsetType=e.getStringOffsetType()),e.getOffset()!=null&&(r.offset=e.getOffset()),e.getScale()!=null&&(r.scale=e.getScale()),e.getMax()!=null&&(r.max=e.getMax()),e.getMin()!=null&&(r.min=e.getMin()),r}function kw(t){let e={class:t.getClass()};t.getName()&&(e.name=t.getName());let s=t.listPropertyKeys();if(s.length>0){e.properties={};for(let r of s){let n=Sw(t.getProperty(r));e.properties[r]=n}}return e}function Sw(t){let e={attribute:t.getAttribute()};return t.getOffset()!=null&&(e.offset=t.getOffset()),t.getScale()!=null&&(e.scale=t.getScale()),t.getMax()!=null&&(e.max=t.getMax()),t.getMin()!=null&&(e.min=t.getMin()),e}function Ew(t,e){let s={class:e.getClass()};e.getName()&&(s.name=e.getName());let r=e.listPropertyKeys();if(r.length>0){s.properties={};for(let n of r){let a=Tw(t,e.getProperty(n));s.properties[n]=a}}return s}function Tw(t,e){let s=e.getTexture(),r=e.getTextureInfo(),n=e.getChannels(),a=t.createTextureInfoDef(s,r);return Re.eq(n,[0])||(a.channels=n),e.getOffset()!=null&&(a.offset=e.getOffset()),e.getScale()!=null&&(a.scale=e.getScale()),e.getMax()!=null&&(a.max=e.getMax()),e.getMin()!=null&&(a.min=e.getMin()),a}function Io(t,e){let s=t.jsonDoc,r=s.json.buffers||[],n=(s.json.bufferViews||[])[e],a=r[n.buffer],i=a.uri?s.resources[a.uri]:s.resources[Ht],o=n.byteOffset||0,c=n.byteLength;return i.slice(o,o+c)}function Aw(t,e){let s=t.getRoot().listBuffers()[0],r=e.otherBufferViews.get(s);return r||(r=[],e.otherBufferViews.set(s,r)),r}var Iw=class{match(t){return t.length>=12&&re.decodeText(t.slice(4,12))==="ftypavif"}getSize(t){if(!this.match(t))return null;let e=new DataView(t.buffer,t.byteOffset,t.byteLength),s=mu(e,0);if(!s)return null;let r=s.end;for(;s=mu(e,r);)if(s.type==="meta")r=s.start+4;else if(s.type==="iprp"||s.type==="ipco")r=s.start;else{if(s.type==="ispe")return[e.getUint32(s.start+4),e.getUint32(s.start+8)];if(s.type==="mdat")break;r=s.end}return null}getChannels(t){return 4}},_w=class extends ke{extensionName=ra;prereadTypes=[D.TEXTURE];static EXTENSION_NAME=ra;static register(){vt.registerFormat("image/avif",new Iw)}preread(t){return(t.jsonDoc.json.textures||[]).forEach(e=>{e.extensions&&e.extensions.EXT_texture_avif&&(e.source=e.extensions[ra].source)}),this}read(t){return this}write(t){let e=t.jsonDoc;return this.document.getRoot().listTextures().forEach(s=>{if(s.getMimeType()==="image/avif"){let r=t.imageIndexMap.get(s);(e.json.textures||[]).forEach(n=>{n.source===r&&(n.extensions=n.extensions||{},n.extensions[ra]={source:n.source},delete n.source)})}}),this}};function mu(t,e){if(t.byteLength<4+e)return null;let s=t.getUint32(e);return t.byteLength<s+e||s<8?null:{type:re.decodeText(new Uint8Array(t.buffer,t.byteOffset+e+4,4)),start:e+8,end:e+s}}var Rw=class{match(t){return t.length>=12&&t[8]===87&&t[9]===69&&t[10]===66&&t[11]===80}getSize(t){let e=re.decodeText(t.slice(0,4)),s=re.decodeText(t.slice(8,12));if(e!=="RIFF"||s!=="WEBP")return null;let r=new DataView(t.buffer,t.byteOffset),n=12;for(;n<r.byteLength;){let a=re.decodeText(new Uint8Array([r.getUint8(n),r.getUint8(n+1),r.getUint8(n+2),r.getUint8(n+3)])),i=r.getUint32(n+4,!0);if(a==="VP8 ")return[r.getInt16(n+14,!0)&16383,r.getInt16(n+16,!0)&16383];if(a==="VP8L"){let o=r.getUint8(n+9),c=r.getUint8(n+10),l=r.getUint8(n+11),d=r.getUint8(n+12);return[1+((c&63)<<8|o),1+((d&15)<<10|l<<2|(c&192)>>6)]}n+=8+i+i%2}return null}getChannels(t){return 4}},Nw=class extends ke{extensionName=sa;prereadTypes=[D.TEXTURE];static EXTENSION_NAME=sa;static register(){vt.registerFormat("image/webp",new Rw)}preread(t){return(t.jsonDoc.json.textures||[]).forEach(e=>{e.extensions&&e.extensions.EXT_texture_webp&&(e.source=e.extensions[sa].source)}),this}read(t){return this}write(t){let e=t.jsonDoc;return this.document.getRoot().listTextures().forEach(s=>{if(s.getMimeType()==="image/webp"){let r=t.imageIndexMap.get(s);(e.json.textures||[]).forEach(n=>{n.source===r&&(n.extensions=n.extensions||{},n.extensions[sa]={source:n.source},delete n.source)})}}),this}},yu=M0,Cw=class extends ke{extensionName=yu;static EXTENSION_NAME=yu;read(t){return this}write(t){return this}},wu=k0,Bw=class extends ke{extensionName=wu;static EXTENSION_NAME=wu;read(t){return this}write(t){return this}},ze,Bu,Ou;function Ow(t,e){let s=new ze.DecoderBuffer;try{if(s.Init(e,e.length),t.GetEncodedGeometryType(s)!==ze.TRIANGULAR_MESH)throw new Error(`[${Oe}] Unknown geometry type.`);let r=new ze.Mesh;if(!t.DecodeBufferToMesh(s,r).ok()||r.ptr===0)throw new Error(`[${Oe}] Decoding failure.`);return r}finally{ze.destroy(s)}}function Pw(t,e){let s=e.num_faces()*3,r,n;if(e.num_points()<=65534){let a=s*Uint16Array.BYTES_PER_ELEMENT;r=ze._malloc(a),t.GetTrianglesUInt16Array(e,a,r),n=new Uint16Array(ze.HEAPU16.buffer,r,s).slice()}else{let a=s*Uint32Array.BYTES_PER_ELEMENT;r=ze._malloc(a),t.GetTrianglesUInt32Array(e,a,r),n=new Uint32Array(ze.HEAPU32.buffer,r,s).slice()}return ze._free(r),n}function Fw(t,e,s,r){let n=Ou[r.componentType],a=Bu[r.componentType],i=s.num_components(),o=e.num_points()*i,c=o*a.BYTES_PER_ELEMENT,l=ze._malloc(c);t.GetAttributeDataArrayForAllPoints(e,s,n,c,l);let d=new a(ze.HEAPF32.buffer,l,o).slice();return ze._free(l),d}function Lw(t){ze=t,Bu={[J.ComponentType.FLOAT]:Float32Array,[J.ComponentType.UNSIGNED_INT]:Uint32Array,[J.ComponentType.UNSIGNED_SHORT]:Uint16Array,[J.ComponentType.UNSIGNED_BYTE]:Uint8Array,[J.ComponentType.SHORT]:Int16Array,[J.ComponentType.BYTE]:Int8Array},Ou={[J.ComponentType.FLOAT]:ze.DT_FLOAT32,[J.ComponentType.UNSIGNED_INT]:ze.DT_UINT32,[J.ComponentType.UNSIGNED_SHORT]:ze.DT_UINT16,[J.ComponentType.UNSIGNED_BYTE]:ze.DT_UINT8,[J.ComponentType.SHORT]:ze.DT_INT16,[J.ComponentType.BYTE]:ze.DT_INT8}}var ut,jw=(function(t){return t[t.EDGEBREAKER=1]="EDGEBREAKER",t[t.SEQUENTIAL=0]="SEQUENTIAL",t})({}),Pu={POSITION:14,NORMAL:10,COLOR:8,TEX_COORD:12,GENERIC:12},vu={decodeSpeed:5,encodeSpeed:5,method:1,quantizationBits:Pu,quantizationVolume:"mesh"};function Uw(t){ut=t}function Dw(t,e=vu){let s={...vu,...e};s.quantizationBits={...Pu,...e.quantizationBits};let r=new ut.MeshBuilder,n=new ut.Mesh,a=new ut.ExpertEncoder(n),i={},o=new ut.DracoInt8Array,c=t.listTargets().length>0,l=!1;for(let u of t.listSemantics()){let g=t.getAttribute(u);if(g.getSparse()){l=!0;continue}let h=zw(u),m=Gw(r,g.getComponentType(),n,ut[h],g.getCount(),g.getElementSize(),g.getArray());if(m===-1)throw new Error(`Error compressing "${u}" attribute.`);if(i[u]=m,s.quantizationVolume==="mesh"||u!=="POSITION")a.SetAttributeQuantization(m,s.quantizationBits[h]);else if(typeof s.quantizationVolume=="object"){let{quantizationVolume:w}=s,v=Math.max(w.max[0]-w.min[0],w.max[1]-w.min[1],w.max[2]-w.min[2]);a.SetAttributeExplicitQuantization(m,s.quantizationBits[h],g.getElementSize(),w.min,v)}else throw new Error("Invalid quantization volume state.")}let d=t.getIndices();if(!d)throw new Co("Primitive must have indices.");r.AddFacesToMesh(n,d.getCount()/3,d.getArray()),a.SetSpeedOptions(s.encodeSpeed,s.decodeSpeed),a.SetTrackEncodedProperties(!0),s.method===0||c||l?a.SetEncodingMethod(ut.MESH_SEQUENTIAL_ENCODING):a.SetEncodingMethod(ut.MESH_EDGEBREAKER_ENCODING);let f=a.EncodeToDracoBuffer(!(c||l),o);if(f<=0)throw new Co("Error applying Draco compression.");let p=new Uint8Array(f);for(let u=0;u<f;++u)p[u]=o.GetValue(u);let y=a.GetNumberOfEncodedPoints(),b=a.GetNumberOfEncodedFaces()*3;return ut.destroy(o),ut.destroy(n),ut.destroy(r),ut.destroy(a),{numVertices:y,numIndices:b,data:p,attributeIDs:i}}function zw(t){return t==="POSITION"?"POSITION":t==="NORMAL"?"NORMAL":t.startsWith("COLOR_")?"COLOR":t.startsWith("TEXCOORD_")?"TEX_COORD":"GENERIC"}function Gw(t,e,s,r,n,a,i){switch(e){case J.ComponentType.UNSIGNED_BYTE:return t.AddUInt8Attribute(s,r,n,a,i);case J.ComponentType.BYTE:return t.AddInt8Attribute(s,r,n,a,i);case J.ComponentType.UNSIGNED_SHORT:return t.AddUInt16Attribute(s,r,n,a,i);case J.ComponentType.SHORT:return t.AddInt16Attribute(s,r,n,a,i);case J.ComponentType.UNSIGNED_INT:return t.AddUInt32Attribute(s,r,n,a,i);case J.ComponentType.FLOAT:return t.AddFloatAttribute(s,r,n,a,i);default:throw new Error(`Unexpected component type, "${e}".`)}}var Co=class extends Error{},Kw=class extends ke{extensionName=Oe;prereadTypes=[D.PRIMITIVE];prewriteTypes=[D.ACCESSOR];readDependencies=["draco3d.decoder"];writeDependencies=["draco3d.encoder"];static EXTENSION_NAME=Oe;static EncoderMethod=jw;_decoderModule=null;_encoderModule=null;_encoderOptions={};install(t,e){return t==="draco3d.decoder"&&(this._decoderModule=e,Lw(this._decoderModule)),t==="draco3d.encoder"&&(this._encoderModule=e,Uw(this._encoderModule)),this}setEncoderOptions(t){return this._encoderOptions=t,this}preread(t){if(!this._decoderModule)throw new Error(`[${Oe}] Please install extension dependency, "draco3d.decoder".`);let e=this.document.getLogger(),s=t.jsonDoc,r=new Map;try{let n=s.json.meshes||[];for(let a of n)for(let i of a.primitives){if(!i.extensions||!i.extensions.KHR_draco_mesh_compression)continue;let o=i.extensions[Oe],[c,l]=r.get(o.bufferView)||[];if(!l||!c){let d=s.json.bufferViews[o.bufferView],f=s.json.buffers[d.buffer],p=f.uri?s.resources[f.uri]:s.resources[Ht],y=d.byteOffset||0,b=d.byteLength,u=re.toView(p,y,b);c=new this._decoderModule.Decoder,l=Ow(c,u),r.set(o.bufferView,[c,l]),e.debug(`[${Oe}] Decompressed ${u.byteLength} bytes.`)}for(let d in o.attributes){let f=t.jsonDoc.json.accessors[i.attributes[d]],p=c.GetAttributeByUniqueId(l,o.attributes[d]),y=Fw(c,l,p,f);t.accessors[i.attributes[d]].setArray(y)}i.indices!==void 0&&t.accessors[i.indices].setArray(Pw(c,l))}}finally{for(let[n,a]of Array.from(r.values()))this._decoderModule.destroy(n),this._decoderModule.destroy(a)}return this}read(t){return this}prewrite(t,e){if(!this._encoderModule)throw new Error(`[${Oe}] Please install extension dependency, "draco3d.encoder".`);let s=this.document.getLogger();s.debug(`[${Oe}] Compression options: ${JSON.stringify(this._encoderOptions)}`);let r=Vw(this.document),n=new Map,a="mesh";this._encoderOptions.quantizationVolume==="scene"&&(this.document.getRoot().listScenes().length!==1?s.warn(`[${Oe}]: quantizationVolume=scene requires exactly 1 scene.`):a=Wd(this.document.getRoot().listScenes().pop()));for(let i of Array.from(r.keys())){let o=r.get(i);if(!o)throw new Error("Unexpected primitive.");if(n.has(o)){n.set(o,n.get(o));continue}let c=i.getIndices(),l=t.jsonDoc.json.accessors,d;try{d=Dw(i,{...this._encoderOptions,quantizationVolume:a})}catch(y){if(y instanceof Co){s.warn(`[${Oe}]: ${y.message} Skipping primitive compression.`);continue}throw y}n.set(o,d);let f=t.createAccessorDef(c);f.count=d.numIndices,t.accessorIndexMap.set(c,l.length),l.push(f),d.numVertices>65534&&J.getComponentSize(f.componentType)<=2?f.componentType=J.ComponentType.UNSIGNED_INT:d.numVertices>254&&J.getComponentSize(f.componentType)<=1&&(f.componentType=J.ComponentType.UNSIGNED_SHORT);for(let y of i.listSemantics()){let b=i.getAttribute(y);if(d.attributeIDs[y]===void 0)continue;let u=t.createAccessorDef(b);u.count=d.numVertices,t.accessorIndexMap.set(b,l.length),l.push(u)}let p=i.getAttribute("POSITION").getBuffer()||this.document.getRoot().listBuffers()[0];t.otherBufferViews.has(p)||t.otherBufferViews.set(p,[]),t.otherBufferViews.get(p).push(d.data)}return s.debug(`[${Oe}] Compressed ${r.size} primitives.`),t.extensionData[Oe]={primitiveHashMap:r,primitiveEncodingMap:n},this}write(t){let e=t.extensionData[Oe];for(let s of this.document.getRoot().listMeshes()){let r=t.jsonDoc.json.meshes[t.meshIndexMap.get(s)];for(let n=0;n<s.listPrimitives().length;n++){let a=s.listPrimitives()[n],i=r.primitives[n],o=e.primitiveHashMap.get(a);if(!o)continue;let c=e.primitiveEncodingMap.get(o);c&&(i.extensions=i.extensions||{},i.extensions[Oe]={bufferView:t.otherBufferViewsIndexMap.get(c.data),attributes:c.attributeIDs})}}if(!e.primitiveHashMap.size){let s=t.jsonDoc.json;s.extensionsUsed=(s.extensionsUsed||[]).filter(r=>r!==Oe),s.extensionsRequired=(s.extensionsRequired||[]).filter(r=>r!==Oe)}return this}};function Vw(t){let e=t.getLogger(),s=new Set,r=new Set,n=0,a=0;for(let f of t.getRoot().listMeshes())for(let p of f.listPrimitives())p.getIndices()?p.getMode()!==Ar.Mode.TRIANGLES?(r.add(p),a++):s.add(p):(r.add(p),n++);n>0&&e.warn(`[${Oe}] Skipping Draco compression of ${n} non-indexed primitives.`),a>0&&e.warn(`[${Oe}] Skipping Draco compression of ${a} non-TRIANGLES primitives.`);let i=t.getRoot().listAccessors(),o=new Map;for(let f=0;f<i.length;f++)o.set(i[f],f);let c=new Map,l=new Set,d=new Map;for(let f of Array.from(s)){let p=xu(f,o);if(l.has(p)){d.set(f,p);continue}if(c.has(f.getIndices())){let y=f.getIndices(),b=y.clone();o.set(b,t.getRoot().listAccessors().length-1),f.swap(y,b)}for(let y of f.listAttributes())if(c.has(y)){let b=y.clone();o.set(b,t.getRoot().listAccessors().length-1),f.swap(y,b)}p=xu(f,o),l.add(p),d.set(f,p),c.set(f.getIndices(),p);for(let y of f.listAttributes())c.set(y,p)}for(let f of Array.from(c.keys())){let p=new Set(f.listParents().map(y=>y.propertyType));if(p.size!==2||!p.has(D.PRIMITIVE)||!p.has(D.ROOT))throw new Error(`[${Oe}] Compressed accessors must only be used as indices or vertex attributes.`)}for(let f of Array.from(s)){let p=d.get(f),y=f.getIndices();if(c.get(y)!==p||f.listAttributes().some(b=>c.get(b)!==p))throw new Error(`[${Oe}] Draco primitives must share all, or no, accessors.`)}for(let f of Array.from(r)){let p=f.getIndices();if(c.has(p)||f.listAttributes().some(y=>c.has(y)))throw new Error(`[${Oe}] Accessor cannot be shared by compressed and uncompressed primitives.`)}return d}function xu(t,e){let s=[],r=t.getIndices();s.push(e.get(r));for(let n of t.listAttributes())s.push(e.get(n));return s.sort().join("|")}var Mu=class Fu extends ce{static EXTENSION_NAME=Rt;static Type={POINT:"point",SPOT:"spot",DIRECTIONAL:"directional"};init(){this.extensionName=Rt,this.propertyType="Light",this.parentTypes=[D.NODE]}getDefaults(){return Object.assign(super.getDefaults(),{color:[1,1,1],intensity:1,type:Fu.Type.POINT,range:null,innerConeAngle:0,outerConeAngle:Math.PI/4})}getColor(){return this.get("color")}setColor(e){return this.set("color",e)}getIntensity(){return this.get("intensity")}setIntensity(e){return this.set("intensity",e)}getType(){return this.get("type")}setType(e){return this.set("type",e)}getRange(){return this.get("range")}setRange(e){return this.set("range",e)}getInnerConeAngle(){return this.get("innerConeAngle")}setInnerConeAngle(e){return this.set("innerConeAngle",e)}getOuterConeAngle(){return this.get("outerConeAngle")}setOuterConeAngle(e){return this.set("outerConeAngle",e)}},Hw=class extends ke{extensionName=Rt;static EXTENSION_NAME=Rt;createLight(t=""){return new Mu(this.document.getGraph(),t)}read(t){let e=t.jsonDoc;if(!e.json.extensions||!e.json.extensions.KHR_lights_punctual)return this;let s=(e.json.extensions.KHR_lights_punctual.lights||[]).map(r=>{let n=this.createLight().setName(r.name||"").setType(r.type);return r.extras&&n.setExtras(r.extras),r.color!==void 0&&n.setColor(r.color),r.intensity!==void 0&&n.setIntensity(r.intensity),r.range!==void 0&&n.setRange(r.range),r.spot?.innerConeAngle!==void 0&&n.setInnerConeAngle(r.spot.innerConeAngle),r.spot?.outerConeAngle!==void 0&&n.setOuterConeAngle(r.spot.outerConeAngle),n});return e.json.nodes.forEach((r,n)=>{if(!r.extensions||!r.extensions.KHR_lights_punctual)return;let a=r.extensions[Rt];t.nodes[n].setExtension(Rt,s[a.light])}),this}write(t){let e=t.jsonDoc;if(this.properties.size===0)return this;let s=[],r=new Map;for(let n of this.properties){let a=n,i=t.createPropertyDef(n);i.type=a.getType(),Re.eq(a.getColor(),[1,1,1])||(i.color=a.getColor()),a.getIntensity()!==1&&(i.intensity=a.getIntensity()),a.getRange()!=null&&(i.range=a.getRange()),a.getName()&&(i.name=a.getName()),a.getType()===Mu.Type.SPOT&&(i.spot={innerConeAngle:a.getInnerConeAngle(),outerConeAngle:a.getOuterConeAngle()}),s.push(i),r.set(a,s.length-1)}return this.document.getRoot().listNodes().forEach(n=>{let a=n.getExtension(Rt);if(a){let i=t.nodeIndexMap.get(n),o=e.json.nodes[i];o.extensions=o.extensions||{},o.extensions[Rt]={light:r.get(a)}}}),e.json.extensions=e.json.extensions||{},e.json.extensions[Rt]={lights:s},this}},{R:qw,G:Ww,B:Xw}=bt,$w=class extends ce{static EXTENSION_NAME=Xt;init(){this.extensionName=Xt,this.propertyType="Anisotropy",this.parentTypes=[D.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{anisotropyStrength:0,anisotropyRotation:0,anisotropyTexture:null,anisotropyTextureInfo:new Ie(this.graph,"anisotropyTextureInfo")})}getAnisotropyStrength(){return this.get("anisotropyStrength")}setAnisotropyStrength(t){return this.set("anisotropyStrength",t)}getAnisotropyRotation(){return this.get("anisotropyRotation")}setAnisotropyRotation(t){return this.set("anisotropyRotation",t)}getAnisotropyTexture(){return this.getRef("anisotropyTexture")}getAnisotropyTextureInfo(){return this.getRef("anisotropyTexture")?this.getRef("anisotropyTextureInfo"):null}setAnisotropyTexture(t){return this.setRef("anisotropyTexture",t,{channels:qw|Ww|Xw})}},Yw=class extends ke{static EXTENSION_NAME=Xt;extensionName=Xt;prereadTypes=[D.MESH];prewriteTypes=[D.MESH];createAnisotropy(){return new $w(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_anisotropy){let i=this.createAnisotropy();t.materials[a].setExtension(Xt,i);let o=n.extensions[Xt];if(o.extras&&i.setExtras(o.extras),o.anisotropyStrength!==void 0&&i.setAnisotropyStrength(o.anisotropyStrength),o.anisotropyRotation!==void 0&&i.setAnisotropyRotation(o.anisotropyRotation),o.anisotropyTexture!==void 0){let c=o.anisotropyTexture,l=t.textures[r[c.index].source];i.setAnisotropyTexture(l),t.setTextureInfo(i.getAnisotropyTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(Xt);if(r){let n=t.materialIndexMap.get(s),a=e.json.materials[n],i=t.createPropertyDef(r);if(a.extensions=a.extensions||{},a.extensions[Xt]=i,r.getAnisotropyStrength()>0&&(i.anisotropyStrength=r.getAnisotropyStrength()),r.getAnisotropyRotation()!==0&&(i.anisotropyRotation=r.getAnisotropyRotation()),r.getAnisotropyTexture()){let o=r.getAnisotropyTexture(),c=r.getAnisotropyTextureInfo();i.anisotropyTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:ku,G:Su,B:Jw}=bt,Qw=class extends ce{static EXTENSION_NAME=$t;init(){this.extensionName=$t,this.propertyType="Clearcoat",this.parentTypes=[D.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{clearcoatFactor:0,clearcoatTexture:null,clearcoatTextureInfo:new Ie(this.graph,"clearcoatTextureInfo"),clearcoatRoughnessFactor:0,clearcoatRoughnessTexture:null,clearcoatRoughnessTextureInfo:new Ie(this.graph,"clearcoatRoughnessTextureInfo"),clearcoatNormalScale:1,clearcoatNormalTexture:null,clearcoatNormalTextureInfo:new Ie(this.graph,"clearcoatNormalTextureInfo")})}getClearcoatFactor(){return this.get("clearcoatFactor")}setClearcoatFactor(t){return this.set("clearcoatFactor",t)}getClearcoatTexture(){return this.getRef("clearcoatTexture")}getClearcoatTextureInfo(){return this.getRef("clearcoatTexture")?this.getRef("clearcoatTextureInfo"):null}setClearcoatTexture(t){return this.setRef("clearcoatTexture",t,{channels:ku})}getClearcoatRoughnessFactor(){return this.get("clearcoatRoughnessFactor")}setClearcoatRoughnessFactor(t){return this.set("clearcoatRoughnessFactor",t)}getClearcoatRoughnessTexture(){return this.getRef("clearcoatRoughnessTexture")}getClearcoatRoughnessTextureInfo(){return this.getRef("clearcoatRoughnessTexture")?this.getRef("clearcoatRoughnessTextureInfo"):null}setClearcoatRoughnessTexture(t){return this.setRef("clearcoatRoughnessTexture",t,{channels:Su})}getClearcoatNormalScale(){return this.get("clearcoatNormalScale")}setClearcoatNormalScale(t){return this.set("clearcoatNormalScale",t)}getClearcoatNormalTexture(){return this.getRef("clearcoatNormalTexture")}getClearcoatNormalTextureInfo(){return this.getRef("clearcoatNormalTexture")?this.getRef("clearcoatNormalTextureInfo"):null}setClearcoatNormalTexture(t){return this.setRef("clearcoatNormalTexture",t,{channels:ku|Su|Jw})}},Zw=class extends ke{static EXTENSION_NAME=$t;extensionName=$t;prereadTypes=[D.MESH];prewriteTypes=[D.MESH];createClearcoat(){return new Qw(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_clearcoat){let i=this.createClearcoat();t.materials[a].setExtension($t,i);let o=n.extensions[$t];if(o.extras&&i.setExtras(o.extras),o.clearcoatFactor!==void 0&&i.setClearcoatFactor(o.clearcoatFactor),o.clearcoatRoughnessFactor!==void 0&&i.setClearcoatRoughnessFactor(o.clearcoatRoughnessFactor),o.clearcoatTexture!==void 0){let c=o.clearcoatTexture,l=t.textures[r[c.index].source];i.setClearcoatTexture(l),t.setTextureInfo(i.getClearcoatTextureInfo(),c)}if(o.clearcoatRoughnessTexture!==void 0){let c=o.clearcoatRoughnessTexture,l=t.textures[r[c.index].source];i.setClearcoatRoughnessTexture(l),t.setTextureInfo(i.getClearcoatRoughnessTextureInfo(),c)}if(o.clearcoatNormalTexture!==void 0){let c=o.clearcoatNormalTexture,l=t.textures[r[c.index].source];i.setClearcoatNormalTexture(l),t.setTextureInfo(i.getClearcoatNormalTextureInfo(),c),c.scale!==void 0&&i.setClearcoatNormalScale(c.scale)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension($t);if(r){let n=t.materialIndexMap.get(s),a=e.json.materials[n],i=t.createPropertyDef(r);if(a.extensions=a.extensions||{},a.extensions[$t]=i,i.clearcoatFactor=r.getClearcoatFactor(),i.clearcoatRoughnessFactor=r.getClearcoatRoughnessFactor(),r.getClearcoatTexture()){let o=r.getClearcoatTexture(),c=r.getClearcoatTextureInfo();i.clearcoatTexture=t.createTextureInfoDef(o,c)}if(r.getClearcoatRoughnessTexture()){let o=r.getClearcoatRoughnessTexture(),c=r.getClearcoatRoughnessTextureInfo();i.clearcoatRoughnessTexture=t.createTextureInfoDef(o,c)}if(r.getClearcoatNormalTexture()){let o=r.getClearcoatNormalTexture(),c=r.getClearcoatNormalTextureInfo();i.clearcoatNormalTexture=t.createTextureInfoDef(o,c),r.getClearcoatNormalScale()!==1&&(i.clearcoatNormalTexture.scale=r.getClearcoatNormalScale())}}}),this}},{R:ev,G:tv,B:sv,A:rv}=bt,nv=class extends ce{static EXTENSION_NAME=Yt;init(){this.extensionName=Yt,this.propertyType="DiffuseTransmission",this.parentTypes=[D.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{diffuseTransmissionFactor:0,diffuseTransmissionTexture:null,diffuseTransmissionTextureInfo:new Ie(this.graph,"diffuseTransmissionTextureInfo"),diffuseTransmissionColorFactor:[1,1,1],diffuseTransmissionColorTexture:null,diffuseTransmissionColorTextureInfo:new Ie(this.graph,"diffuseTransmissionColorTextureInfo")})}getDiffuseTransmissionFactor(){return this.get("diffuseTransmissionFactor")}setDiffuseTransmissionFactor(t){return this.set("diffuseTransmissionFactor",t)}getDiffuseTransmissionTexture(){return this.getRef("diffuseTransmissionTexture")}getDiffuseTransmissionTextureInfo(){return this.getRef("diffuseTransmissionTexture")?this.getRef("diffuseTransmissionTextureInfo"):null}setDiffuseTransmissionTexture(t){return this.setRef("diffuseTransmissionTexture",t,{channels:rv})}getDiffuseTransmissionColorFactor(){return this.get("diffuseTransmissionColorFactor")}setDiffuseTransmissionColorFactor(t){return this.set("diffuseTransmissionColorFactor",t)}getDiffuseTransmissionColorTexture(){return this.getRef("diffuseTransmissionColorTexture")}getDiffuseTransmissionColorTextureInfo(){return this.getRef("diffuseTransmissionColorTexture")?this.getRef("diffuseTransmissionColorTextureInfo"):null}setDiffuseTransmissionColorTexture(t){return this.setRef("diffuseTransmissionColorTexture",t,{channels:ev|tv|sv})}},av=class extends ke{extensionName=Yt;static EXTENSION_NAME=Yt;createDiffuseTransmission(){return new nv(this.document.getGraph())}read(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_diffuse_transmission){let i=this.createDiffuseTransmission();t.materials[a].setExtension(Yt,i);let o=n.extensions[Yt];if(o.extras&&i.setExtras(o.extras),o.diffuseTransmissionFactor!==void 0&&i.setDiffuseTransmissionFactor(o.diffuseTransmissionFactor),o.diffuseTransmissionColorFactor!==void 0&&i.setDiffuseTransmissionColorFactor(o.diffuseTransmissionColorFactor),o.diffuseTransmissionTexture!==void 0){let c=o.diffuseTransmissionTexture,l=t.textures[r[c.index].source];i.setDiffuseTransmissionTexture(l),t.setTextureInfo(i.getDiffuseTransmissionTextureInfo(),c)}if(o.diffuseTransmissionColorTexture!==void 0){let c=o.diffuseTransmissionColorTexture,l=t.textures[r[c.index].source];i.setDiffuseTransmissionColorTexture(l),t.setTextureInfo(i.getDiffuseTransmissionColorTextureInfo(),c)}}}),this}write(t){let e=t.jsonDoc;for(let s of this.document.getRoot().listMaterials()){let r=s.getExtension(Yt);if(!r)continue;let n=t.materialIndexMap.get(s),a=e.json.materials[n],i=t.createPropertyDef(r);if(a.extensions=a.extensions||{},a.extensions[Yt]=i,i.diffuseTransmissionFactor=r.getDiffuseTransmissionFactor(),i.diffuseTransmissionColorFactor=r.getDiffuseTransmissionColorFactor(),r.getDiffuseTransmissionTexture()){let o=r.getDiffuseTransmissionTexture(),c=r.getDiffuseTransmissionTextureInfo();i.diffuseTransmissionTexture=t.createTextureInfoDef(o,c)}if(r.getDiffuseTransmissionColorTexture()){let o=r.getDiffuseTransmissionColorTexture(),c=r.getDiffuseTransmissionColorTextureInfo();i.diffuseTransmissionColorTexture=t.createTextureInfoDef(o,c)}}return this}},iv=class extends ce{static EXTENSION_NAME=Jt;init(){this.extensionName=Jt,this.propertyType="Dispersion",this.parentTypes=[D.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{dispersion:0})}getDispersion(){return this.get("dispersion")}setDispersion(t){return this.set("dispersion",t)}},ov=class extends ke{static EXTENSION_NAME=Jt;extensionName=Jt;prereadTypes=[D.MESH];prewriteTypes=[D.MESH];createDispersion(){return new iv(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){return(t.jsonDoc.json.materials||[]).forEach((e,s)=>{if(e.extensions&&e.extensions.KHR_materials_dispersion){let r=this.createDispersion();t.materials[s].setExtension(Jt,r);let n=e.extensions[Jt];n.extras&&r.setExtras(n.extras),n.dispersion!==void 0&&r.setDispersion(n.dispersion)}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(Jt);if(r){let n=t.materialIndexMap.get(s),a=e.json.materials[n],i=t.createPropertyDef(r);a.extensions=a.extensions||{},a.extensions[Jt]=i,i.dispersion=r.getDispersion()}}),this}},cv=class extends ce{static EXTENSION_NAME=Qt;init(){this.extensionName=Qt,this.propertyType="EmissiveStrength",this.parentTypes=[D.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{emissiveStrength:1})}getEmissiveStrength(){return this.get("emissiveStrength")}setEmissiveStrength(t){return this.set("emissiveStrength",t)}},lv=class extends ke{static EXTENSION_NAME=Qt;extensionName=Qt;prereadTypes=[D.MESH];prewriteTypes=[D.MESH];createEmissiveStrength(){return new cv(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){return(t.jsonDoc.json.materials||[]).forEach((e,s)=>{if(e.extensions&&e.extensions.KHR_materials_emissive_strength){let r=this.createEmissiveStrength();t.materials[s].setExtension(Qt,r);let n=e.extensions[Qt];n.extras&&r.setExtras(n.extras),n.emissiveStrength!==void 0&&r.setEmissiveStrength(n.emissiveStrength)}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(Qt);if(r){let n=t.materialIndexMap.get(s),a=e.json.materials[n],i=t.createPropertyDef(r);a.extensions=a.extensions||{},a.extensions[Qt]=i,i.emissiveStrength=r.getEmissiveStrength()}}),this}},dv=class extends ce{static EXTENSION_NAME=Zt;init(){this.extensionName=Zt,this.propertyType="IOR",this.parentTypes=[D.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{ior:1.5})}getIOR(){return this.get("ior")}setIOR(t){return this.set("ior",t)}},uv=class extends ke{static EXTENSION_NAME=Zt;extensionName=Zt;prereadTypes=[D.MESH];prewriteTypes=[D.MESH];createIOR(){return new dv(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){return(t.jsonDoc.json.materials||[]).forEach((e,s)=>{if(e.extensions&&e.extensions.KHR_materials_ior){let r=this.createIOR();t.materials[s].setExtension(Zt,r);let n=e.extensions[Zt];n.extras&&r.setExtras(n.extras),n.ior!==void 0&&r.setIOR(n.ior)}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(Zt);if(r){let n=t.materialIndexMap.get(s),a=e.json.materials[n],i=t.createPropertyDef(r);a.extensions=a.extensions||{},a.extensions[Zt]=i,i.ior=r.getIOR()}}),this}},{R:fv,G:hv}=bt,pv=class extends ce{static EXTENSION_NAME=es;init(){this.extensionName=es,this.propertyType="Iridescence",this.parentTypes=[D.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{iridescenceFactor:0,iridescenceTexture:null,iridescenceTextureInfo:new Ie(this.graph,"iridescenceTextureInfo"),iridescenceIOR:1.3,iridescenceThicknessMinimum:100,iridescenceThicknessMaximum:400,iridescenceThicknessTexture:null,iridescenceThicknessTextureInfo:new Ie(this.graph,"iridescenceThicknessTextureInfo")})}getIridescenceFactor(){return this.get("iridescenceFactor")}setIridescenceFactor(t){return this.set("iridescenceFactor",t)}getIridescenceTexture(){return this.getRef("iridescenceTexture")}getIridescenceTextureInfo(){return this.getRef("iridescenceTexture")?this.getRef("iridescenceTextureInfo"):null}setIridescenceTexture(t){return this.setRef("iridescenceTexture",t,{channels:fv})}getIridescenceIOR(){return this.get("iridescenceIOR")}setIridescenceIOR(t){return this.set("iridescenceIOR",t)}getIridescenceThicknessMinimum(){return this.get("iridescenceThicknessMinimum")}setIridescenceThicknessMinimum(t){return this.set("iridescenceThicknessMinimum",t)}getIridescenceThicknessMaximum(){return this.get("iridescenceThicknessMaximum")}setIridescenceThicknessMaximum(t){return this.set("iridescenceThicknessMaximum",t)}getIridescenceThicknessTexture(){return this.getRef("iridescenceThicknessTexture")}getIridescenceThicknessTextureInfo(){return this.getRef("iridescenceThicknessTexture")?this.getRef("iridescenceThicknessTextureInfo"):null}setIridescenceThicknessTexture(t){return this.setRef("iridescenceThicknessTexture",t,{channels:hv})}},bv=class extends ke{static EXTENSION_NAME=es;extensionName=es;prereadTypes=[D.MESH];prewriteTypes=[D.MESH];createIridescence(){return new pv(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_iridescence){let i=this.createIridescence();t.materials[a].setExtension(es,i);let o=n.extensions[es];if(o.extras&&i.setExtras(o.extras),o.iridescenceFactor!==void 0&&i.setIridescenceFactor(o.iridescenceFactor),o.iridescenceIor!==void 0&&i.setIridescenceIOR(o.iridescenceIor),o.iridescenceThicknessMinimum!==void 0&&i.setIridescenceThicknessMinimum(o.iridescenceThicknessMinimum),o.iridescenceThicknessMaximum!==void 0&&i.setIridescenceThicknessMaximum(o.iridescenceThicknessMaximum),o.iridescenceTexture!==void 0){let c=o.iridescenceTexture,l=t.textures[r[c.index].source];i.setIridescenceTexture(l),t.setTextureInfo(i.getIridescenceTextureInfo(),c)}if(o.iridescenceThicknessTexture!==void 0){let c=o.iridescenceThicknessTexture,l=t.textures[r[c.index].source];i.setIridescenceThicknessTexture(l),t.setTextureInfo(i.getIridescenceThicknessTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(es);if(r){let n=t.materialIndexMap.get(s),a=e.json.materials[n],i=t.createPropertyDef(r);if(a.extensions=a.extensions||{},a.extensions[es]=i,r.getIridescenceFactor()>0&&(i.iridescenceFactor=r.getIridescenceFactor()),r.getIridescenceIOR()!==1.3&&(i.iridescenceIor=r.getIridescenceIOR()),r.getIridescenceThicknessMinimum()!==100&&(i.iridescenceThicknessMinimum=r.getIridescenceThicknessMinimum()),r.getIridescenceThicknessMaximum()!==400&&(i.iridescenceThicknessMaximum=r.getIridescenceThicknessMaximum()),r.getIridescenceTexture()){let o=r.getIridescenceTexture(),c=r.getIridescenceTextureInfo();i.iridescenceTexture=t.createTextureInfoDef(o,c)}if(r.getIridescenceThicknessTexture()){let o=r.getIridescenceThicknessTexture(),c=r.getIridescenceThicknessTextureInfo();i.iridescenceThicknessTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:Eu,G:Tu,B:Au,A:Iu}=bt,gv=class extends ce{static EXTENSION_NAME=ts;init(){this.extensionName=ts,this.propertyType="PBRSpecularGlossiness",this.parentTypes=[D.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{diffuseFactor:[1,1,1,1],diffuseTexture:null,diffuseTextureInfo:new Ie(this.graph,"diffuseTextureInfo"),specularFactor:[1,1,1],glossinessFactor:1,specularGlossinessTexture:null,specularGlossinessTextureInfo:new Ie(this.graph,"specularGlossinessTextureInfo")})}getDiffuseFactor(){return this.get("diffuseFactor")}setDiffuseFactor(t){return this.set("diffuseFactor",t)}getDiffuseTexture(){return this.getRef("diffuseTexture")}getDiffuseTextureInfo(){return this.getRef("diffuseTexture")?this.getRef("diffuseTextureInfo"):null}setDiffuseTexture(t){return this.setRef("diffuseTexture",t,{channels:Eu|Tu|Au|Iu,isColor:!0})}getSpecularFactor(){return this.get("specularFactor")}setSpecularFactor(t){return this.set("specularFactor",t)}getGlossinessFactor(){return this.get("glossinessFactor")}setGlossinessFactor(t){return this.set("glossinessFactor",t)}getSpecularGlossinessTexture(){return this.getRef("specularGlossinessTexture")}getSpecularGlossinessTextureInfo(){return this.getRef("specularGlossinessTexture")?this.getRef("specularGlossinessTextureInfo"):null}setSpecularGlossinessTexture(t){return this.setRef("specularGlossinessTexture",t,{channels:Eu|Tu|Au|Iu})}},mv=class extends ke{static EXTENSION_NAME=ts;extensionName=ts;prereadTypes=[D.MESH];prewriteTypes=[D.MESH];createPBRSpecularGlossiness(){return new gv(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_pbrSpecularGlossiness){let i=this.createPBRSpecularGlossiness();t.materials[a].setExtension(ts,i);let o=n.extensions[ts];if(o.extras&&i.setExtras(o.extras),o.diffuseFactor!==void 0&&i.setDiffuseFactor(o.diffuseFactor),o.specularFactor!==void 0&&i.setSpecularFactor(o.specularFactor),o.glossinessFactor!==void 0&&i.setGlossinessFactor(o.glossinessFactor),o.diffuseTexture!==void 0){let c=o.diffuseTexture,l=t.textures[r[c.index].source];i.setDiffuseTexture(l),t.setTextureInfo(i.getDiffuseTextureInfo(),c)}if(o.specularGlossinessTexture!==void 0){let c=o.specularGlossinessTexture,l=t.textures[r[c.index].source];i.setSpecularGlossinessTexture(l),t.setTextureInfo(i.getSpecularGlossinessTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(ts);if(r){let n=t.materialIndexMap.get(s),a=e.json.materials[n],i=t.createPropertyDef(r);if(a.extensions=a.extensions||{},a.extensions[ts]=i,i.diffuseFactor=r.getDiffuseFactor(),i.specularFactor=r.getSpecularFactor(),i.glossinessFactor=r.getGlossinessFactor(),r.getDiffuseTexture()){let o=r.getDiffuseTexture(),c=r.getDiffuseTextureInfo();i.diffuseTexture=t.createTextureInfoDef(o,c)}if(r.getSpecularGlossinessTexture()){let o=r.getSpecularGlossinessTexture(),c=r.getSpecularGlossinessTextureInfo();i.specularGlossinessTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:yv,G:wv,B:vv,A:xv}=bt,Mv=class extends ce{static EXTENSION_NAME=ss;init(){this.extensionName=ss,this.propertyType="Sheen",this.parentTypes=[D.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{sheenColorFactor:[0,0,0],sheenColorTexture:null,sheenColorTextureInfo:new Ie(this.graph,"sheenColorTextureInfo"),sheenRoughnessFactor:0,sheenRoughnessTexture:null,sheenRoughnessTextureInfo:new Ie(this.graph,"sheenRoughnessTextureInfo")})}getSheenColorFactor(){return this.get("sheenColorFactor")}setSheenColorFactor(t){return this.set("sheenColorFactor",t)}getSheenColorTexture(){return this.getRef("sheenColorTexture")}getSheenColorTextureInfo(){return this.getRef("sheenColorTexture")?this.getRef("sheenColorTextureInfo"):null}setSheenColorTexture(t){return this.setRef("sheenColorTexture",t,{channels:yv|wv|vv,isColor:!0})}getSheenRoughnessFactor(){return this.get("sheenRoughnessFactor")}setSheenRoughnessFactor(t){return this.set("sheenRoughnessFactor",t)}getSheenRoughnessTexture(){return this.getRef("sheenRoughnessTexture")}getSheenRoughnessTextureInfo(){return this.getRef("sheenRoughnessTexture")?this.getRef("sheenRoughnessTextureInfo"):null}setSheenRoughnessTexture(t){return this.setRef("sheenRoughnessTexture",t,{channels:xv})}},kv=class extends ke{static EXTENSION_NAME=ss;extensionName=ss;prereadTypes=[D.MESH];prewriteTypes=[D.MESH];createSheen(){return new Mv(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_sheen){let i=this.createSheen();t.materials[a].setExtension(ss,i);let o=n.extensions[ss];if(o.extras&&i.setExtras(o.extras),o.sheenColorFactor!==void 0&&i.setSheenColorFactor(o.sheenColorFactor),o.sheenRoughnessFactor!==void 0&&i.setSheenRoughnessFactor(o.sheenRoughnessFactor),o.sheenColorTexture!==void 0){let c=o.sheenColorTexture,l=t.textures[r[c.index].source];i.setSheenColorTexture(l),t.setTextureInfo(i.getSheenColorTextureInfo(),c)}if(o.sheenRoughnessTexture!==void 0){let c=o.sheenRoughnessTexture,l=t.textures[r[c.index].source];i.setSheenRoughnessTexture(l),t.setTextureInfo(i.getSheenRoughnessTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(ss);if(r){let n=t.materialIndexMap.get(s),a=e.json.materials[n],i=t.createPropertyDef(r);if(a.extensions=a.extensions||{},a.extensions[ss]=i,i.sheenColorFactor=r.getSheenColorFactor(),i.sheenRoughnessFactor=r.getSheenRoughnessFactor(),r.getSheenColorTexture()){let o=r.getSheenColorTexture(),c=r.getSheenColorTextureInfo();i.sheenColorTexture=t.createTextureInfoDef(o,c)}if(r.getSheenRoughnessTexture()){let o=r.getSheenRoughnessTexture(),c=r.getSheenRoughnessTextureInfo();i.sheenRoughnessTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:Sv,G:Ev,B:Tv,A:Av}=bt,Iv=class extends ce{static EXTENSION_NAME=rs;init(){this.extensionName=rs,this.propertyType="Specular",this.parentTypes=[D.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{specularFactor:1,specularTexture:null,specularTextureInfo:new Ie(this.graph,"specularTextureInfo"),specularColorFactor:[1,1,1],specularColorTexture:null,specularColorTextureInfo:new Ie(this.graph,"specularColorTextureInfo")})}getSpecularFactor(){return this.get("specularFactor")}setSpecularFactor(t){return this.set("specularFactor",t)}getSpecularColorFactor(){return this.get("specularColorFactor")}setSpecularColorFactor(t){return this.set("specularColorFactor",t)}getSpecularTexture(){return this.getRef("specularTexture")}getSpecularTextureInfo(){return this.getRef("specularTexture")?this.getRef("specularTextureInfo"):null}setSpecularTexture(t){return this.setRef("specularTexture",t,{channels:Av})}getSpecularColorTexture(){return this.getRef("specularColorTexture")}getSpecularColorTextureInfo(){return this.getRef("specularColorTexture")?this.getRef("specularColorTextureInfo"):null}setSpecularColorTexture(t){return this.setRef("specularColorTexture",t,{channels:Sv|Ev|Tv,isColor:!0})}},_v=class extends ke{static EXTENSION_NAME=rs;extensionName=rs;prereadTypes=[D.MESH];prewriteTypes=[D.MESH];createSpecular(){return new Iv(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_specular){let i=this.createSpecular();t.materials[a].setExtension(rs,i);let o=n.extensions[rs];if(o.extras&&i.setExtras(o.extras),o.specularFactor!==void 0&&i.setSpecularFactor(o.specularFactor),o.specularColorFactor!==void 0&&i.setSpecularColorFactor(o.specularColorFactor),o.specularTexture!==void 0){let c=o.specularTexture,l=t.textures[r[c.index].source];i.setSpecularTexture(l),t.setTextureInfo(i.getSpecularTextureInfo(),c)}if(o.specularColorTexture!==void 0){let c=o.specularColorTexture,l=t.textures[r[c.index].source];i.setSpecularColorTexture(l),t.setTextureInfo(i.getSpecularColorTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(rs);if(r){let n=t.materialIndexMap.get(s),a=e.json.materials[n],i=t.createPropertyDef(r);if(a.extensions=a.extensions||{},a.extensions[rs]=i,r.getSpecularFactor()!==1&&(i.specularFactor=r.getSpecularFactor()),Re.eq(r.getSpecularColorFactor(),[1,1,1])||(i.specularColorFactor=r.getSpecularColorFactor()),r.getSpecularTexture()){let o=r.getSpecularTexture(),c=r.getSpecularTextureInfo();i.specularTexture=t.createTextureInfoDef(o,c)}if(r.getSpecularColorTexture()){let o=r.getSpecularColorTexture(),c=r.getSpecularColorTextureInfo();i.specularColorTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:Rv}=bt,Nv=class extends ce{static EXTENSION_NAME=ns;init(){this.extensionName=ns,this.propertyType="Transmission",this.parentTypes=[D.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{transmissionFactor:0,transmissionTexture:null,transmissionTextureInfo:new Ie(this.graph,"transmissionTextureInfo")})}getTransmissionFactor(){return this.get("transmissionFactor")}setTransmissionFactor(t){return this.set("transmissionFactor",t)}getTransmissionTexture(){return this.getRef("transmissionTexture")}getTransmissionTextureInfo(){return this.getRef("transmissionTexture")?this.getRef("transmissionTextureInfo"):null}setTransmissionTexture(t){return this.setRef("transmissionTexture",t,{channels:Rv})}},Cv=class extends ke{static EXTENSION_NAME=ns;extensionName=ns;prereadTypes=[D.MESH];prewriteTypes=[D.MESH];createTransmission(){return new Nv(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_transmission){let i=this.createTransmission();t.materials[a].setExtension(ns,i);let o=n.extensions[ns];if(o.extras&&i.setExtras(o.extras),o.transmissionFactor!==void 0&&i.setTransmissionFactor(o.transmissionFactor),o.transmissionTexture!==void 0){let c=o.transmissionTexture,l=t.textures[r[c.index].source];i.setTransmissionTexture(l),t.setTextureInfo(i.getTransmissionTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(ns);if(r){let n=t.materialIndexMap.get(s),a=e.json.materials[n],i=t.createPropertyDef(r);if(a.extensions=a.extensions||{},a.extensions[ns]=i,i.transmissionFactor=r.getTransmissionFactor(),r.getTransmissionTexture()){let o=r.getTransmissionTexture(),c=r.getTransmissionTextureInfo();i.transmissionTexture=t.createTextureInfoDef(o,c)}}}),this}},Bv=class extends ce{static EXTENSION_NAME=Ks;init(){this.extensionName=Ks,this.propertyType="Unlit",this.parentTypes=[D.MATERIAL]}},Ov=class extends ke{static EXTENSION_NAME=Ks;extensionName=Ks;prereadTypes=[D.MESH];prewriteTypes=[D.MESH];createUnlit(){return new Bv(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){return(t.jsonDoc.json.materials||[]).forEach((e,s)=>{e.extensions&&e.extensions.KHR_materials_unlit&&t.materials[s].setExtension(Ks,this.createUnlit())}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{if(s.getExtension("KHR_materials_unlit")){let r=t.materialIndexMap.get(s),n=e.json.materials[r];n.extensions=n.extensions||{},n.extensions[Ks]={}}}),this}},Pv=class extends ce{static EXTENSION_NAME=ct;init(){this.extensionName=ct,this.propertyType="Mapping",this.parentTypes=["MappingList"]}getDefaults(){return Object.assign(super.getDefaults(),{material:null,variants:new Ee})}getMaterial(){return this.getRef("material")}setMaterial(t){return this.setRef("material",t)}addVariant(t){return this.addRef("variants",t)}removeVariant(t){return this.removeRef("variants",t)}listVariants(){return this.listRefs("variants")}},Fv=class extends ce{static EXTENSION_NAME=ct;init(){this.extensionName=ct,this.propertyType="MappingList",this.parentTypes=[D.PRIMITIVE]}getDefaults(){return Object.assign(super.getDefaults(),{mappings:new Ee})}addMapping(t){return this.addRef("mappings",t)}removeMapping(t){return this.removeRef("mappings",t)}listMappings(){return this.listRefs("mappings")}},_u=class extends ce{static EXTENSION_NAME=ct;init(){this.extensionName=ct,this.propertyType="Variant",this.parentTypes=["MappingList"]}},Lv=class extends ke{extensionName=ct;static EXTENSION_NAME=ct;createMappingList(){return new Fv(this.document.getGraph())}createVariant(t=""){return new _u(this.document.getGraph(),t)}createMapping(){return new Pv(this.document.getGraph())}listVariants(){return Array.from(this.properties).filter(t=>t instanceof _u)}read(t){let e=t.jsonDoc;if(!e.json.extensions||!e.json.extensions.KHR_materials_variants)return this;let s=(e.json.extensions.KHR_materials_variants.variants||[]).map(r=>this.createVariant().setName(r.name||""));return(e.json.meshes||[]).forEach((r,n)=>{let a=t.meshes[n];(r.primitives||[]).forEach((i,o)=>{if(!i.extensions||!i.extensions.KHR_materials_variants)return;let c=this.createMappingList(),l=i.extensions[ct];for(let d of l.mappings){let f=this.createMapping();d.material!==void 0&&f.setMaterial(t.materials[d.material]);for(let p of d.variants||[])f.addVariant(s[p]);c.addMapping(f)}a.listPrimitives()[o].setExtension(ct,c)})}),this}write(t){let e=t.jsonDoc,s=this.listVariants();if(!s.length)return this;let r=[],n=new Map;for(let a of s)n.set(a,r.length),r.push(t.createPropertyDef(a));for(let a of this.document.getRoot().listMeshes()){let i=t.meshIndexMap.get(a);a.listPrimitives().forEach((o,c)=>{let l=o.getExtension(ct);if(!l)return;let d=t.jsonDoc.json.meshes[i].primitives[c],f=l.listMappings().map(p=>{let y=t.createPropertyDef(p),b=p.getMaterial();return b&&(y.material=t.materialIndexMap.get(b)),y.variants=p.listVariants().map(u=>n.get(u)),y});d.extensions=d.extensions||{},d.extensions[ct]={mappings:f}})}return e.json.extensions=e.json.extensions||{},e.json.extensions[ct]={variants:r},this}},{G:jv}=bt,Uv=class extends ce{static EXTENSION_NAME=as;init(){this.extensionName=as,this.propertyType="Volume",this.parentTypes=[D.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{thicknessFactor:0,thicknessTexture:null,thicknessTextureInfo:new Ie(this.graph,"thicknessTexture"),attenuationDistance:1/0,attenuationColor:[1,1,1]})}getThicknessFactor(){return this.get("thicknessFactor")}setThicknessFactor(t){return this.set("thicknessFactor",t)}getThicknessTexture(){return this.getRef("thicknessTexture")}getThicknessTextureInfo(){return this.getRef("thicknessTexture")?this.getRef("thicknessTextureInfo"):null}setThicknessTexture(t){return this.setRef("thicknessTexture",t,{channels:jv})}getAttenuationDistance(){return this.get("attenuationDistance")}setAttenuationDistance(t){return this.set("attenuationDistance",t)}getAttenuationColor(){return this.get("attenuationColor")}setAttenuationColor(t){return this.set("attenuationColor",t)}},Dv=class extends ke{static EXTENSION_NAME=as;extensionName=as;prereadTypes=[D.MESH];prewriteTypes=[D.MESH];createVolume(){return new Uv(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_volume){let i=this.createVolume();t.materials[a].setExtension(as,i);let o=n.extensions[as];if(o.extras&&i.setExtras(o.extras),o.thicknessFactor!==void 0&&i.setThicknessFactor(o.thicknessFactor),o.attenuationDistance!==void 0&&i.setAttenuationDistance(o.attenuationDistance),o.attenuationColor!==void 0&&i.setAttenuationColor(o.attenuationColor),o.thicknessTexture!==void 0){let c=o.thicknessTexture,l=t.textures[r[c.index].source];i.setThicknessTexture(l),t.setTextureInfo(i.getThicknessTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(as);if(r){let n=t.materialIndexMap.get(s),a=e.json.materials[n],i=t.createPropertyDef(r);if(a.extensions=a.extensions||{},a.extensions[as]=i,r.getThicknessFactor()>0&&(i.thicknessFactor=r.getThicknessFactor()),Number.isFinite(r.getAttenuationDistance())&&(i.attenuationDistance=r.getAttenuationDistance()),Re.eq(r.getAttenuationColor(),[1,1,1])||(i.attenuationColor=r.getAttenuationColor()),r.getThicknessTexture()){let o=r.getThicknessTexture(),c=r.getThicknessTextureInfo();i.thicknessTexture=t.createTextureInfoDef(o,c)}}}),this}},zv=class extends ke{extensionName=fu;static EXTENSION_NAME=fu;read(t){return this}write(t){return this}},Po=class extends ke{extensionName=hu;static EXTENSION_NAME=hu;read(t){return this}write(t){return this}},Gv=class extends ce{static EXTENSION_NAME=is;init(){this.extensionName=is,this.propertyType="Visibility",this.parentTypes=[D.NODE]}getDefaults(){return Object.assign(super.getDefaults(),{visible:!0})}getVisible(){return this.get("visible")}setVisible(t){return this.set("visible",t)}},Kv=class extends ke{static EXTENSION_NAME=is;extensionName=is;createVisibility(){return new Gv(this.document.getGraph())}read(t){return(t.jsonDoc.json.nodes||[]).forEach((e,s)=>{if(e.extensions&&e.extensions.KHR_node_visibility){let r=this.createVisibility();t.nodes[s].setExtension(is,r);let n=e.extensions[is];n.visible!==void 0&&r.setVisible(n.visible)}}),this}write(t){let e=t.jsonDoc;for(let s of this.document.getRoot().listNodes()){let r=s.getExtension(is);if(!r)continue;let n=t.nodeIndexMap.get(s),a=e.json.nodes[n];a.extensions=a.extensions||{},a.extensions[is]={visible:r.getVisible()}}return this}};function Vv(t){return t.vkFormat>0&&t.vkFormat<=123}function Ru(t){let e=t.vkFormat===1000066e3&&t.dataFormatDescriptor[0].colorModel===167;return t.vkFormat===0||e}var Hv=class{match(t){return t[0]===171&&t[1]===75&&t[2]===84&&t[3]===88&&t[4]===32&&t[5]===50&&t[6]===48&&t[7]===187&&t[8]===13&&t[9]===10&&t[10]===26&&t[11]===10}getSize(t){let e=ta(t);return[e.pixelWidth,e.pixelHeight]}getChannels(t){let e=ta(t),s=e.dataFormatDescriptor[0];if(Vv(e))return s.samples.length;if(Ru(e))switch(s.colorModel){case 163:return s.samples.length===2&&(s.samples[1].channelType&15)===15?4:3;case 166:return(s.samples[0].channelType&15)===3?4:3;default:throw new Error(`Unexpected KTX2 colorModel, "${s.colorModel}".`)}throw new Error(`Unexpected KTX2 vkFormat, "${e.vkFormat}".`)}getVRAMByteLength(t){let e=ta(t),s=0;if(Ru(e)){let r=this.getChannels(t)>3;for(let n=0;n<e.levels.length;n++){let a=e.levels[n];if(a.uncompressedByteLength)s+=a.uncompressedByteLength;else{let i=Math.max(1,Math.floor(e.pixelWidth/Math.pow(2,n))),o=Math.max(1,Math.floor(e.pixelHeight/Math.pow(2,n))),c=r?16:8;s+=i/4*(o/4)*c}}}else for(let r of e.levels)e.supercompressionScheme===0?s+=r.levelData.byteLength:s+=r.uncompressedByteLength;return s}},qv=class extends ke{static EXTENSION_NAME=na;extensionName=na;prereadTypes=[D.TEXTURE];static register(){vt.registerFormat("image/ktx2",new Hv)}preread(t){return t.jsonDoc.json.textures&&t.jsonDoc.json.textures.forEach(e=>{e.extensions&&e.extensions.KHR_texture_basisu&&(e.source=e.extensions[na].source)}),this}read(t){return this}write(t){let e=t.jsonDoc;return this.document.getRoot().listTextures().forEach(s=>{if(s.getMimeType()==="image/ktx2"){let r=t.imageIndexMap.get(s);e.json.textures.forEach(n=>{n.source===r&&(n.extensions=n.extensions||{},n.extensions[na]={source:n.source},delete n.source)})}}),this}},Wv=class extends ce{static EXTENSION_NAME=os;init(){this.extensionName=os,this.propertyType="Transform",this.parentTypes=[D.TEXTURE_INFO]}getDefaults(){return Object.assign(super.getDefaults(),{offset:[0,0],rotation:0,scale:[1,1],texCoord:null})}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getRotation(){return this.get("rotation")}setRotation(t){return this.set("rotation",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getTexCoord(){return this.get("texCoord")}setTexCoord(t){return this.set("texCoord",t)}},Xv=class extends ke{extensionName=os;static EXTENSION_NAME=os;createTransform(){return new Wv(this.document.getGraph())}read(t){for(let[e,s]of Array.from(t.textureInfos.entries())){if(!s.extensions||!s.extensions.KHR_texture_transform)continue;let r=this.createTransform(),n=s.extensions[os];n.offset!==void 0&&r.setOffset(n.offset),n.rotation!==void 0&&r.setRotation(n.rotation),n.scale!==void 0&&r.setScale(n.scale),n.texCoord!==void 0&&r.setTexCoord(n.texCoord),e.setExtension(os,r)}return this}write(t){let e=Array.from(t.textureInfoDefMap.entries());for(let[s,r]of e){let n=s.getExtension(os);if(!n)continue;r.extensions=r.extensions||{};let a={},i=Re.eq;i(n.getOffset(),[0,0])||(a.offset=n.getOffset()),n.getRotation()!==0&&(a.rotation=n.getRotation()),i(n.getScale(),[1,1])||(a.scale=n.getScale()),n.getTexCoord()!=null&&(a.texCoord=n.getTexCoord()),r.extensions[os]=a}return this}},$v=[D.ROOT,D.SCENE,D.NODE,D.MESH,D.MATERIAL,D.TEXTURE,D.ANIMATION],Yv=class extends ce{static EXTENSION_NAME=gt;init(){this.extensionName=gt,this.propertyType="Packet",this.parentTypes=$v}getDefaults(){return Object.assign(super.getDefaults(),{context:{},properties:{}})}getContext(){return this.get("context")}setContext(t){return this.set("context",{...t})}listProperties(){return Object.keys(this.get("properties"))}getProperty(t){let e=this.get("properties");return t in e?e[t]:null}setProperty(t,e){this._assertContext(t);let s={...this.get("properties")};return e?s[t]=e:delete s[t],this.set("properties",s)}toJSONLD(){return{"@context":_o(this.get("context")),..._o(this.get("properties"))}}fromJSONLD(t){t=_o(t);let e=t["@context"];return e&&this.set("context",e),delete t["@context"],this.set("properties",t)}_assertContext(t){if(!(t.split(":")[0]in this.get("context")))throw new Error(`${gt}: Missing context for term, "${t}".`)}};function _o(t){return JSON.parse(JSON.stringify(t))}var Jv=class extends ke{extensionName=gt;static EXTENSION_NAME=gt;createPacket(){return new Yv(this.document.getGraph())}listPackets(){return Array.from(this.properties)}read(t){let e=t.jsonDoc.json.extensions?.[gt];if(!e||!e.packets)return this;let s=t.jsonDoc.json,r=this.document.getRoot(),n=e.packets.map(o=>this.createPacket().fromJSONLD(o)),a=[[s.asset],s.scenes,s.nodes,s.meshes,s.materials,s.images,s.animations],i=[[r],r.listScenes(),r.listNodes(),r.listMeshes(),r.listMaterials(),r.listTextures(),r.listAnimations()];for(let o=0;o<a.length;o++){let c=a[o]||[];for(let l=0;l<c.length;l++){let d=c[l];if(d.extensions&&d.extensions.KHR_xmp_json_ld){let f=d.extensions[gt];i[o][l].setExtension(gt,n[f.packet])}}}return this}write(t){let{json:e}=t.jsonDoc,s=[];for(let r of this.properties){s.push(r.toJSONLD());for(let n of r.listParents()){let a;switch(n.propertyType){case D.ROOT:a=e.asset;break;case D.SCENE:a=e.scenes[t.sceneIndexMap.get(n)];break;case D.NODE:a=e.nodes[t.nodeIndexMap.get(n)];break;case D.MESH:a=e.meshes[t.meshIndexMap.get(n)];break;case D.MATERIAL:a=e.materials[t.materialIndexMap.get(n)];break;case D.TEXTURE:a=e.images[t.imageIndexMap.get(n)];break;case D.ANIMATION:a=e.animations[t.animationIndexMap.get(n)];break;default:a=null,this.document.getLogger().warn(`[${gt}]: Unsupported parent property, "${n.propertyType}"`);break}a&&(a.extensions=a.extensions||{},a.extensions[gt]={packet:s.length-1})}}return s.length>0&&(e.extensions=e.extensions||{},e.extensions[gt]={packets:s}),this}},Qv=[Cw,Bw,Kw,Hw,Yw,Zw,av,ov,lv,uv,bv,mv,_v,kv,Cv,Ov,Lv,Dv,zv,Po,Kv,qv,Xv,Jv],sA=[N0,Bo,Oo,sw,_w,Nw,...Qv];var xI=(function(){var t="b9H79Tebbbe9ok9Geueu9Geub9Gbb9Gruuuuuuueu9Gvuuuuueu9Gduueu9Gluuuueu9Gvuuuuub9Gouuuuuub9Gluuuub9Giuuueui8AYdilveoveovrrwrrDDoDrbqqbelve9Weiiviebeoweuec;G:Qdkr:nlAo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8F9TW79O9V9Wt9FW9U9J9V9KW9wWVtW949c919M9MWV9mW4W2be8A9TW79O9V9Wt9FW9U9J9V9KW9wWVtW949c919M9MWVbd8F9TW79O9V9Wt9FW9U9J9V9KW9wWVtW949c919M9MWV9c9V919U9KbiE9TW79O9V9Wt9FW9U9J9V9KW9wWVtW949wWV79P9V9UblY9TW79O9V9Wt9FW9U9J9V9KW69U9KW949c919M9MWVbv8E9TW79O9V9Wt9FW9U9J9V9KW69U9KW949c919M9MWV9c9V919U9Kbo8A9TW79O9V9Wt9FW9U9J9V9KW69U9KW949wWV79P9V9UbrE9TW79O9V9Wt9FW9U9J9V9KW69U9KW949tWG91W9U9JWbwa9TW79O9V9Wt9FW9U9J9V9KW69U9KW949tWG91W9U9JW9c9V919U9KbDL9TW79O9V9Wt9FW9U9J9V9KWS9P2tWV9p9JtbqK9TW79O9V9Wt9FW9U9J9V9KWS9P2tWV9r919HtbkL9TW79O9V9Wt9FW9U9J9V9KWS9P2tWVT949WbxE9TW79O9V9Wt9F9V9Wt9P9T9P96W9wWVtW94J9H9J9OWbsa9TW79O9V9Wt9F9V9Wt9P9T9P96W9wWVtW94J9H9J9OW9ttV9P9Wbza9TW79O9V9Wt9F9V9Wt9P9T9P96W9wWVtW94SWt9J9O9sW9T9H9WbHK9TW79O9V9Wt9F79W9Ht9P9H29t9VVt9sW9T9H9WbOl79IV9RbCDwebcekdKLqN9OYdbk:Bhdhud9:8Jjjjjbc;qw9Rgr8KjjjjbcbhwdnaeTmbabcbyd;C:kjjbaoaocb9iEgDc:GeV86bbarc;adfcbcjdz:wjjjb8AdnaiTmbarc;adfadalz:vjjjb8Akarc;abfalfcbcbcjdal9RalcFe0Ez:wjjjb8Aarc;abfarc;adfalz:vjjjb8AarcUf9cb83ibarc8Wf9cb83ibarcyf9cb83ibarcaf9cb83ibarcKf9cb83ibarczf9cb83ibar9cb83iwar9cb83ibcj;abal9Uc;WFbGcjdalca0Ehqdnaicd6mbavcd9imbaDTmbadcefhkaqci2gxal2hmarc;alfclfhParc;qlfceVhsarc;qofclVhzarc;qofcKfhHarc;qofczfhOcbhAincdhCcbhodnavci6mbaH9cb83ibaO9cb83ibar9cb83i;yoar9cb83i;qoadaAfgoybbhXcbhQincbhwcbhLdninaoalfhKaoybbgYaX7aLVhLawcP0meaKhoaYhXawcefgwaQfai6mbkkcbhXarc;qofhwincwh8AcwhEdnaLaX93gocFeGg3cs0mbclhEa3ci0mba3cb9hcethEkdnaocw4cFeGg3cs0mbclh8Aa3ci0mba3cb9hceth8Aka8AaEfh3awydbh5cwh8AcwhEdnaocz4cFeGg8Ecs0mbclhEa8Eci0mba8Ecb9hcethEka3a5fh3dnaocFFFFb0mbclh8AaocFFF8F0mbaocFFFr0ceth8Akawa3aEfa8AfBdbawclfhwaXcefgXcw9hmbkaKhoaYhXaQczfgQai6mbkcbhocehwazhLinawaoaLydbarc;qofaocdtfydb6EhoaLclfhLawcefgwcw9hmbkcihCkcbh3arc;qlfcbcjdz:wjjjb8Aarc;alfcwfcbBdbar9cb83i;alaoclth8Fadhaaqhhakh5inarc;qlfadcba3cufgoaoa30Eal2falz:vjjjb8Aaiahaiah6Ehgdnaqaia39Ra3aqfai6EgYcsfc9WGgoaY9nmbarc;qofaYfcbaoaY9Rz:wjjjb8Akada3al2fh8Jcbh8Kina8Ka8FVcl4hQarc;alfa8Kcdtfh8LaAh8Mcbh8Nina8NaAfhwdndndndndndna8KPldebidkasa8Mc98GgLfhoa5aLfh8Aarc;qlfawc98GgLfRbbhXcwhwinaoRbbawtaXVhXaocefhoawcwfgwca9hmbkaYTmla8Ncith8Ea8JaLfhEcbhKinaERbbhLcwhoa8AhwinawRbbaotaLVhLawcefhwaocwfgoca9hmbkarc;qofaKfaLaX7aQ93a8E486bba8Aalfh8AaEalfhEaLhXaKcefgKaY9hmbxlkkaYTmia8Mc9:Ghoa8NcitcwGhEarc;qlfawceVfRbbcwtarc;qlfawc9:GfRbbVhLarc;qofhwaghXinawa5aofRbbcwtaaaofRbbVg8AaL9RgLcetaLcztcz91cs47cFFiGaE486bbaoalfhoawcefhwa8AhLa3aXcufgX9hmbxikkaYTmda8Jawfhoarc;qlfawfRbbhLarc;qofhwaghXinawaoRbbg8AaL9RgLcetaLcKtcK91cr4786bbawcefhwaoalfhoa8AhLa3aXcufgX9hmbxdkkaYTmeka8LydbhEcbhKarc;qofhoincdhLcbhwinaLaoawfRbbcb9hfhLawcefgwcz9hmbkclhXcbhwinaXaoawfRbbcd0fhXawcefgwcz9hmbkcwh8Acbhwina8AaoawfRbbcP0fh8Aawcefgwcz9hmbkaLaXaLaX6Egwa8Aawa8A6Egwczawcz6EaEfhEaoczfhoaKczfgKaY6mbka8LaEBdbka8Mcefh8Ma8Ncefg8Ncl9hmbka8Kcefg8KaC9hmbkaaamfhaahaxfhha5amfh5a3axfg3ai6mbkcbhocehwaPhLinawaoaLydbarc;alfaocdtfydb6EhoaLclfhLawcefgXhwaCaX9hmbkaraAcd4fa8FcdVaoaocdSE86bbaAclfgAal6mbkkabaefh8Kabcefhoalcd4gecbaDEhkadcefhOarc;abfceVhHcbhmdndninaiam9nmearc;qofcbcjdz:wjjjb8Aa8Kao9Rak6mdadamal2gwfhxcbh8JaOawfhzaocbakz:wjjjbghakfh5aqaiam9Ramaqfai6Egscsfgocl4cifcd4hCaoc9WGg8LThPindndndndndndndndndndnaDTmbara8Jcd4fRbbgLciGPlbedlbkasTmdaxa8Jfhoarc;abfa8JfRbbhLarc;qofhwashXinawaoRbbg8AaL9RgLcetaLcKtcK91cr4786bbawcefhwaoalfhoa8AhLaXcufgXmbxikkasTmia8JcitcwGhEarc;abfa8JceVfRbbcwtarc;abfa8Jc9:GgofRbbVhLaxaofhoarc;qofhwashXinawao8Vbbg8AaL9RgLcetaLcztcz91cs47cFFiGaE486bbawcefhwaoalfhoa8AhLaXcufgXmbxdkkaHa8Jc98GgEfhoazaEfh8Aarc;abfaEfRbbhXcwhwinaoRbbawtaXVhXaocefhoawcwfgwca9hmbkasTmbaLcl4hYa8JcitcKGh3axaEfhEcbhKinaERbbhLcwhoa8AhwinawRbbaotaLVhLawcefhwaocwfgoca9hmbkarc;qofaKfaLaX7aY93a3486bba8Aalfh8AaEalfhEaLhXaKcefgKas9hmbkkaDmbcbhoxlka8LTmbcbhodninarc;qofaofgwcwf8Pibaw8Pib:e9qTmeaoczfgoa8L9pmdxbkkdnavmbcehoxikcbhEaChKaChYinarc;qofaEfgocwf8Pibhyao8Pibh8PcdhLcbhwinaLaoawfRbbcb9hfhLawcefgwcz9hmbkclhXcbhwinaXaoawfRbbcd0fhXawcefgwcz9hmbkcwh8Acbhwina8AaoawfRbbcP0fh8Aawcefgwcz9hmbkaLaXaLaX6Egoa8Aaoa8A6Egoczaocz6EaYfhYaocucbaya8P:e9cb9sEgwaoaw6EaKfhKaEczfgEa8L9pmdxbkkaha8Jcd4fgoaoRbbcda8JcetcoGtV86bbxikdnaKas6mbaYas6mbaha8Jcd4fgoaoRbbcia8JcetcoGtV86bba8Ka59Ras6mra5arc;qofasz:vjjjbasfh5xikaKaY9phokaha8Jcd4fgwawRbbaoa8JcetcoGtV86bbka8Ka59RaC6mla5cbaCz:wjjjbgAaCfhYdndna8LmbaPhoxekdna8KaY9RcK9pmbaPhoxekaocdtc:q1jjbfcj1jjbaDEg5ydxggcetc;:FFFeGh8Fcuh3cuagtcu7cFeGhacbh8Marc;qofhLinarc;qofa8MfhQczhEdndndnagPDbeeeeeeedekcucbaQcwf8PibaQ8Pib:e9cb9sEhExekcbhoa8FhEinaEaaaLaofRbb9nfhEaocefgocz9hmbkkcih8Ecbh8Ainczhwdndndna5a8AcdtfydbgKPDbeeeeeeedekcucbaQcwf8PibaQ8Pib:e9cb9sEhwxekaKcetc;:FFFeGhwcuaKtcu7cFeGhXcbhoinawaXaLaofRbb9nfhwaocefgocz9hmbkkdndnawaE6mbaKa39hmeawaE9hmea5a8EcdtfydbcwSmeka8Ah8EawhEka8Acefg8Aci9hmbkaAa8Mco4fgoaoRbba8Ea8Mci4coGtV86bbdndndna5a8Ecdtfydbg3PDdbbbbbbbebkdncwa39Tg8ETmbcua3tcu7hwdndna3ceSmbcbh8NaLhQinaQhoa8Eh8AcbhXinaoRbbgEawcFeGgKaEaK6EaXa3tVhXaocefhoa8Acufg8AmbkaYaX86bbaQa8EfhQaYcefhYa8Na8Efg8Ncz6mbxdkkcbh8NaLhQinaQhoa8Eh8AcbhXinaoRbbgEawcFeGgKaEaK6EaXcetVhXaocefhoa8Acufg8AmbkaYaX:T9cFe:d9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:9ca188bbaQa8EfhQaYcefhYa8Na8Efg8Ncz6mbkkcbhoinaYaLaofRbbgX86bbaYaXawcFeG9pfhYaocefgocz9hmbxikkdna3ceSmbinaYcb86bbaYcefhYxbkkinaYcb86bbaYcefhYxbkkaYaQ8Pbb83bbaYcwfaQcwf8Pbb83bbaYczfhYka8Mczfg8Ma8L9pgomeaLczfhLa8KaY9RcK9pmbkkaoTmlaYh5aYTmlka8Jcefg8Jal9hmbkarc;abfaxascufal2falz:vjjjb8Aasamfhma5hoa5mbkcbhwxdkdna8Kao9RakalfgwcKcaaDEgLawaL0EgX9pmbcbhwxdkdnawaL9pmbaocbaXaw9Rgwz:wjjjbawfhokaoarc;adfalz:vjjjbalfhodnaDTmbaoaraez:vjjjbaefhokaoab9Rhwxekcbhwkarc;qwf8Kjjjjbawk5babaeadaialcdcbyd;C:kjjbz:bjjjbk9reduaecd4gdaefgicaaica0Eabcj;abae9Uc;WFbGcjdaeca0Egifcufai9Uae2aiadfaicl4cifcd4f2fcefkmbcbabBd;C:kjjbk:Ese5u8Jjjjjbc;ae9Rgl8Kjjjjbcbhvdnaici9UgocHfae0mbabcbyd;m:kjjbgrc;GeV86bbalc;abfcFecjez:wjjjb8AalcUfgw9cu83ibalc8WfgD9cu83ibalcyfgq9cu83ibalcafgk9cu83ibalcKfgx9cu83ibalczfgm9cu83ibal9cu83iwal9cu83ibabaefc9WfhPabcefgsaofhednaiTmbcmcsarcb9kgzEhHcbhOcbhAcbhCcbhXcbhQindnaeaP9nmbcbhvxikaQcufhvadaCcdtfgLydbhKaLcwfydbhYaLclfydbh8AcbhEdndndninalc;abfavcsGcitfgoydlh3dndndnaoydbgoaK9hmba3a8ASmekdnaoa8A9hmba3aY9hmbaEcefhExekaoaY9hmea3aK9hmeaEcdfhEkaEc870mdaXcufhvaLaEciGcx2goc;i1jjbfydbcdtfydbh3aLaoc;e1jjbfydbcdtfydbh8AaLaoc;a1jjbfydbcdtfydbhKcbhodnindnalavcsGcdtfydba39hmbaohYxdkcuhYavcufhvaocefgocz9hmbkkaOa3aOSgvaYce9iaYaH9oVgoGfhOdndndncbcsavEaYaoEgvcs9hmbarce9imba3a3aAa3cefaASgvEgAcefSmecmcsavEhvkasavaEcdtc;WeGV86bbavcs9hmea3aA9Rgvcetavc8F917hvinaeavcFb0crtavcFbGV86bbaecefheavcje6hoavcr4hvaoTmbka3hAxvkcPhvasaEcdtcPV86bba3hAkavTmiavaH9omicdhocehEaQhYxlkavcufhvaEclfgEc;ab9hmbkkdnaLceaYaOSceta8AaOSEcx2gvc;a1jjbfydbcdtfydbgKTaLavc;e1jjbfydbcdtfydbg8AceSGaLavc;i1jjbfydbcdtfydbg3cdSGaOcb9hGazGg5ce9hmbaw9cu83ibaD9cu83ibaq9cu83ibak9cu83ibax9cu83ibam9cu83ibal9cu83iwal9cu83ibcbhOkcbhEaXcufgvhodnindnalaocsGcdtfydba8A9hmbaEhYxdkcuhYaocufhoaEcefgEcz9hmbkkcbhodnindnalavcsGcdtfydba39hmbaohExdkcuhEavcufhvaocefgocz9hmbkkaOaKaOSg8EfhLdndnaYcm0mbaYcefhYxekcbcsa8AaLSgvEhYaLavfhLkdndnaEcm0mbaEcefhExekcbcsa3aLSgvEhEaLavfhLkc9:cua8EEh8FcbhvaEaYcltVgacFeGhodndndninavc:W1jjbfRbbaoSmeavcefgvcz9hmbxdkka5aKaO9havcm0VVmbasavc;WeV86bbxekasa8F86bbaeaa86bbaecefhekdna8EmbaKaA9Rgvcetavc8F917hvinaeavcFb0gocrtavcFbGV86bbavcr4hvaecefheaombkaKhAkdnaYcs9hmba8AaA9Rgvcetavc8F917hvinaeavcFb0gocrtavcFbGV86bbavcr4hvaecefheaombka8AhAkdnaEcs9hmba3aA9Rgvcetavc8F917hvinaeavcFb0gocrtavcFbGV86bbavcr4hvaecefheaombka3hAkalaXcdtfaKBdbaXcefcsGhvdndnaYPzbeeeeeeeeeeeeeebekalavcdtfa8ABdbaXcdfcsGhvkdndnaEPzbeeeeeeeeeeeeeebekalavcdtfa3BdbavcefcsGhvkcihoalc;abfaQcitfgEaKBdlaEa8ABdbaQcefcsGhYcdhEavhXaLhOxekcdhoalaXcdtfa3BdbcehEaXcefcsGhXaQhYkalc;abfaYcitfgva8ABdlava3Bdbalc;abfaQaEfcsGcitfgva3BdlavaKBdbascefhsaQaofcsGhQaCcifgCai6mbkkdnaeaP9nmbcbhvxekcbhvinaeavfavc:W1jjbfRbb86bbavcefgvcz9hmbkaeab9Ravfhvkalc;aef8KjjjjbavkZeeucbhddninadcefgdc8F0meceadtae6mbkkadcrfcFeGcr9Uci2cdfabci9U2cHfkmbcbabBd;m:kjjbk:Adewu8Jjjjjbcz9Rhlcbhvdnaicvfae0mbcbhvabcbRb;m:kjjbc;qeV86bbal9cb83iwabcefhoabaefc98fhrdnaiTmbcbhwcbhDindnaoar6mbcbskadaDcdtfydbgqalcwfawaqav9Rgvavc8F91gv7av9Rc507gwcdtfgkydb9Rgvc8E91c9:Gavcdt7awVhvinaoavcFb0gecrtavcFbGV86bbavcr4hvaocefhoaembkakaqBdbaqhvaDcefgDai9hmbkkdnaoar9nmbcbskaocbBbbaoab9RclfhvkavkBeeucbhddninadcefgdc8F0meceadtae6mbkkadcwfcFeGcr9Uab2cvfk:bvli99dui99ludnaeTmbcuadcetcuftcu7:Zhvdndncuaicuftcu7:ZgoJbbbZMgr:lJbbb9p9DTmbar:Ohwxekcjjjj94hwkcbhicbhDinalclfIdbgrJbbbbJbbjZalIdbgq:lar:lMalcwfIdbgk:lMgr:varJbbbb9BEgrNhxaqarNhrdndnakJbbbb9GTmbaxhqxekJbbjZar:l:tgqaq:maxJbbbb9GEhqJbbjZax:l:tgxax:marJbbbb9GEhrkdndnalcxfIdbgxJbbj:;axJbbj:;9GEgkJbbjZakJbbjZ9FEavNJbbbZJbbb:;axJbbbb9GEMgx:lJbbb9p9DTmbax:Ohmxekcjjjj94hmkdndnaqJbbj:;aqJbbj:;9GEgxJbbjZaxJbbjZ9FEaoNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:OhPxekcjjjj94hPkdndnarJbbj:;arJbbj:;9GEgqJbbjZaqJbbjZ9FEaoNJbbbZJbbb:;arJbbbb9GEMgr:lJbbb9p9DTmbar:Ohsxekcjjjj94hskdndnadcl9hmbabaifgzas86bbazcifam86bbazcdfaw86bbazcefaP86bbxekabaDfgzas87ebazcofam87ebazclfaw87ebazcdfaP87ebkalczfhlaiclfhiaDcwfhDaecufgembkkk;hlld99eud99eudnaeTmbdndncuaicuftcu7:ZgvJbbbZMgo:lJbbb9p9DTmbao:Ohixekcjjjj94hikaic;8FiGhrinabcofcicdalclfIdb:lalIdb:l9EgialcwfIdb:lalaicdtfIdb:l9EEgialcxfIdb:lalaicdtfIdb:l9EEgiarV87ebdndnJbbj:;JbbjZalaicdtfIdbJbbbb9DEgoalaicd7cdtfIdbJ;Zl:1ZNNgwJbbj:;awJbbj:;9GEgDJbbjZaDJbbjZ9FEavNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohqxekcjjjj94hqkabcdfaq87ebdndnalaicefciGcdtfIdbJ;Zl:1ZNaoNgwJbbj:;awJbbj:;9GEgDJbbjZaDJbbjZ9FEavNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohqxekcjjjj94hqkabaq87ebdndnaoalaicufciGcdtfIdbJ;Zl:1ZNNgoJbbj:;aoJbbj:;9GEgwJbbjZawJbbjZ9FEavNJbbbZJbbb:;aoJbbbb9GEMgo:lJbbb9p9DTmbao:Ohixekcjjjj94hikabclfai87ebabcwfhbalczfhlaecufgembkkk;3viDue99eu8Jjjjjbcjd9Rgo8Kjjjjbadcd4hrdndndndnavcd9hmbadcl6meaohwarhDinawc:CuBdbawclfhwaDcufgDmbkaeTmiadcl6mdarcdthqalhkcbhxinaohwakhDarhminawawydbgPcbaDIdbgs:8cL4cFeGc:cufasJbbbb9BEgzaPaz9kEBdbaDclfhDawclfhwamcufgmmbkakaqfhkaxcefgxaeSmixbkkaeTmdxekaeTmekarcdthkavce9hhqadcl6hdcbhxindndndnaqmbadmdc:CuhDalhwarhminaDcbawIdbgs:8cL4cFeGc:cufasJbbbb9BEgPaDaP9kEhDawclfhwamcufgmmbxdkkc:CuhDdndnavPleddbdkadmdaohwalhmarhPinawcbamIdbgs:8cL4cFeGgzc;:bazc;:b0Ec:cufasJbbbb9BEBdbamclfhmawclfhwaPcufgPmbxdkkadmecbhwarhminaoawfcbalawfIdbgs:8cL4cFeGgPc8AaPc8A0Ec:cufasJbbbb9BEBdbawclfhwamcufgmmbkkadmbcbhwarhPinaDhmdnavceSmbaoawfydbhmkdndnalawfIdbgscjjj;8iamai9RcefgmcLt9R::NJbbbZJbbb:;asJbbbb9GEMgs:lJbbb9p9DTmbas:Ohzxekcjjjj94hzkabawfazcFFFrGamcKtVBdbawclfhwaPcufgPmbkkabakfhbalakfhlaxcefgxae9hmbkkaocjdf8Kjjjjbk;YqdXui998Jjjjjbc:qd9Rgv8Kjjjjbavc:Sefcbc;Kbz:wjjjb8AcbhodnadTmbcbhoaiTmbdndnabaeSmbaehrxekavcuadcdtgwadcFFFFi0Ecbyd;u:kjjbHjjjjbbgrBd:SeavceBd:mdaraeawz:vjjjb8Akavc:GefcwfcbBdbav9cb83i:Geavc:Gefaradaiavc:Sefz:ojjjbavyd:GehDadci9Ugqcbyd;u:kjjbHjjjjbbheavc:Sefavyd:mdgkcdtfaeBdbavakcefgwBd:mdaecbaqz:wjjjbhxavc:SefawcdtfcuaicdtaicFFFFi0Ecbyd;u:kjjbHjjjjbbgmBdbavakcdfgPBd:mdalc;ebfhsaDheamhwinawalIdbasaeydbgzcwazcw6EcdtfIdbMUdbaeclfheawclfhwaicufgimbkavc:SefaPcdtfcuaqcdtadcFFFF970Ecbyd;u:kjjbHjjjjbbgPBdbdnadci6mbarheaPhwaqhiinawamaeydbcdtfIdbamaeclfydbcdtfIdbMamaecwfydbcdtfIdbMUdbaecxfheawclfhwaicufgimbkkakcifhoalc;ebfhHavc;qbfhOavheavyd:KehAavyd:OehCcbhzcbhwcbhXcehQinaehLcihkarawci2gKcdtfgeydbhsaeclfydbhdabaXcx2fgicwfaecwfydbgYBdbaiclfadBdbaiasBdbaxawfce86bbaOaYBdwaOadBdlaOasBdbaPawcdtfcbBdbdnazTmbcihkaLhiinaOakcdtfaiydbgeBdbakaeaY9haeas9haead9hGGfhkaiclfhiazcufgzmbkkaXcefhXcbhzinaCaAarazaKfcdtfydbcdtgifydbcdtfgYheaDaifgdydbgshidnasTmbdninaeydbawSmeaeclfheaicufgiTmdxbkkaeaYascdtfc98fydbBdbadadydbcufBdbkazcefgzci9hmbkdndnakTmbcuhwJbbbbh8Acbhdavyd:KehYavyd:OehKindndnaDaOadcdtfydbcdtgzfydbgembadcefhdxekadcs0hiamazfgsIdbhEasalcbadcefgdaiEcdtfIdbaHaecwaecw6EcdtfIdbMg3Udba3aE:th3aecdthiaKaYazfydbcdtfheinaPaeydbgzcdtfgsa3asIdbMgEUdbaEa8Aa8AaE9DgsEh8AazawasEhwaeclfheaic98fgimbkkadak9hmbkawcu9hmekaQaq9pmdindnaxaQfRbbmbaQhwxdkaqaQcefgQ9hmbxikkakczakcz6EhzaOheaLhOawcu9hmbkkaocdtavc:Seffc98fhedninaoTmeaeydbcbyd;q:kjjbH:bjjjbbaec98fheaocufhoxbkkavc:qdf8Kjjjjbk;IlevucuaicdtgvaicFFFFi0Egocbyd;u:kjjbHjjjjbbhralalyd9GgwcdtfarBdbalawcefBd9GabarBdbaocbyd;u:kjjbHjjjjbbhralalyd9GgocdtfarBdbalaocefBd9GabarBdlcuadcdtadcFFFFi0Ecbyd;u:kjjbHjjjjbbhralalyd9GgocdtfarBdbalaocefBd9GabarBdwabydbcbavz:wjjjb8Aadci9UhDdnadTmbabydbhoaehladhrinaoalydbcdtfgvavydbcefBdbalclfhlarcufgrmbkkdnaiTmbabydbhlabydlhrcbhvaihoinaravBdbarclfhralydbavfhvalclfhlaocufgombkkdnadci6mbabydlhrabydwhvcbhlinaecwfydbhoaeclfydbhdaraeydbcdtfgwawydbgwcefBdbavawcdtfalBdbaradcdtfgdadydbgdcefBdbavadcdtfalBdbaraocdtfgoaoydbgocefBdbavaocdtfalBdbaecxfheaDalcefgl9hmbkkdnaiTmbabydlheabydbhlinaeaeydbalydb9RBdbalclfhlaeclfheaicufgimbkkkQbabaeadaic;K1jjbz:njjjbkQbabaeadaic;m:jjjbz:njjjbk9DeeuabcFeaicdtz:wjjjbhlcbhbdnadTmbindnalaeydbcdtfgiydbcu9hmbaiabBdbabcefhbkaeclfheadcufgdmbkkabk:Vvioud9:du8Jjjjjbc;Wa9Rgl8Kjjjjbcbhvalcxfcbc;Kbz:wjjjb8AalcuadcitgoadcFFFFe0Ecbyd;u:kjjbHjjjjbbgrBdxalceBd2araeadaicez:tjjjbalcuaoadcjjjjoGEcbyd;u:kjjbHjjjjbbgwBdzadcdthednadTmbabhiinaiavBdbaiclfhiadavcefgv9hmbkkawaefhDalabBdwalawBdl9cbhqindnadTmbaq9cq9:hkarhvaDhiadheinaiav8Pibak1:NcFrG87ebavcwfhvaicdfhiaecufgembkkalclfaq:NceGcdtfydbhxalclfaq9ce98gq:NceGcdtfydbhmalc;Wbfcbcjaz:wjjjb8AaDhvadhidnadTmbinalc;Wbfav8VebcdtfgeaeydbcefBdbavcdfhvaicufgimbkkcbhvcbhiinalc;WbfavfgeydbhoaeaiBdbaoaifhiavclfgvcja9hmbkadhvdndnadTmbinalc;WbfaDamydbgicetf8VebcdtfgeaeydbgecefBdbaxaecdtfaiBdbamclfhmavcufgvmbkaq9cv9smdcbhvinabawydbcdtfavBdbawclfhwadavcefgv9hmbxdkkaq9cv9smekkclhvdninavc98Smealcxfavfydbcbyd;q:kjjbH:bjjjbbavc98fhvxbkkalc;Waf8Kjjjjbk:Jwliuo99iud9:cbhv8Jjjjjbca9Rgoczfcwfcbyd:8:kjjbBdbaocb8Pd:0:kjjb83izaocwfcbyd;i:kjjbBdbaocb8Pd;a:kjjb83ibaicd4hrdndnadmbJFFuFhwJFFuuhDJFFuuhqJFFuFhkJFFuuhxJFFuFhmxekarcdthPaehsincbhiinaoczfaifgzasaifIdbgwazIdbgDaDaw9EEUdbaoaifgzawazIdbgDaDaw9DEUdbaiclfgicx9hmbkasaPfhsavcefgvad9hmbkaoIdKhDaoIdwhwaoIdChqaoIdlhkaoIdzhxaoIdbhmkdnadTmbJbbbbJbFu9hJbbbbamax:tgmamJbbbb9DEgmakaq:tgkakam9DEgkawaD:tgwawak9DEgw:vawJbbbb9BEhwdnalmbarcdthoindndnaeclfIdbaq:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikai:S9cC:ghHdndnaeIdbax:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikaHai:S:ehHdndnaecwfIdbaD:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikabaHai:T9cy:g:e83ibaeaofheabcwfhbadcufgdmbxdkkarcdthoindndnaeIdbax:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikai:SgH9ca:gaH9cz:g9cjjj;4s:d:eaH9cFe:d:e9cF:bj;4:pj;ar:d9c:bd9:9c:p;G:d;4j:E;ar:d9cH9:9c;d;H:W:y:m:g;d;Hb:d9cv9:9c;j:KM;j:KM;j:Kd:dhOdndnaeclfIdbaq:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikai:SgH9ca:gaH9cz:g9cjjj;4s:d:eaH9cFe:d:e9cF:bj;4:pj;ar:d9c:bd9:9c:p;G:d;4j:E;ar:d9cH9:9c;d;H:W:y:m:g;d;Hb:d9cq9:9cM;j:KM;j:KM;jl:daO:ehOdndnaecwfIdbaD:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikabaOai:SgH9ca:gaH9cz:g9cjjj;4s:d:eaH9cFe:d:e9cF:bj;4:pj;ar:d9c:bd9:9c:p;G:d;4j:E;ar:d9cH9:9c;d;H:W:y:m:g;d;Hb:d9cC9:9c:KM;j:KM;j:KMD:d:e83ibaeaofheabcwfhbadcufgdmbkkk9teiucbcbyd;y:kjjbgeabcifc98GfgbBd;y:kjjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;teeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk:3eedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdxaialBdwaialBdlaialBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabk9teiucbcbyd;y:kjjbgeabcrfc94GfgbBd;y:kjjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik9:eiuZbhedndncbyd;y:kjjbgdaecztgi9nmbcuheadai9RcFFifcz4nbcuSmekadhekcbabae9Rcifc98Gcbyd;y:kjjbfgdBd;y:kjjbdnadZbcztge9nmbadae9RcFFifcz4nb8Akkk;Qddbcjwk;mdbbbbdbbblbbbwbbbbbbbebbbdbbblbbbwbbbbbbbbbbbbbbbb4:h9w9N94:P:gW:j9O:ye9Pbbbbbbebbbdbbbebbbdbbbbbbbdbbbbbbbebbbbbbb:l29hZ;69:9kZ;N;76Z;rg97Z;z;o9xZ8J;B85Z;:;u9yZ;b;k9HZ:2;Z9DZ9e:l9mZ59A8KZ:r;T3Z:A:zYZ79OHZ;j4::8::Y:D9V8:bbbb9s:49:Z8R:hBZ9M9M;M8:L;z;o8:;8:PG89q;x:J878R:hQ8::M:B;e87bbbbbbjZbbjZbbjZ:E;V;N8::Y:DsZ9i;H;68:xd;R8:;h0838:;W:NoZbbbb:WV9O8:uf888:9i;H;68:9c9G;L89;n;m9m89;D8Ko8:bbbbf:8tZ9m836ZS:2AZL;zPZZ818EZ9e:lxZ;U98F8:819E;68:FFuuFFuuFFuuFFuFFFuFFFuFbc;mqkzebbbebbbdbbb9G:vbb",e=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var s,r=WebAssembly.instantiate(n(t),{}).then(function(y){s=y.instance,s.exports.__wasm_call_ctors(),s.exports.meshopt_encodeVertexVersion(0),s.exports.meshopt_encodeIndexVersion(1)});function n(y){for(var b=new Uint8Array(y.length),u=0;u<y.length;++u){var g=y.charCodeAt(u);b[u]=g>96?g-97:g>64?g-39:g+4}for(var h=0,u=0;u<y.length;++u)b[h++]=b[u]<60?e[b[u]]:(b[u]-60)*64+b[++u];return b.buffer.slice(0,h)}function a(y){if(!y)throw new Error("Assertion failed")}function i(y){return new Uint8Array(y.buffer,y.byteOffset,y.byteLength)}function o(y,b,u,g){var h=s.exports.sbrk,m=h(b.length*4),w=h(u*4),v=new Uint8Array(s.exports.memory.buffer),x=i(b);v.set(x,m),g&&g(m,m,b.length,u);var T=y(w,m,b.length,u);v=new Uint8Array(s.exports.memory.buffer);var S=new Uint32Array(u);new Uint8Array(S.buffer).set(v.subarray(w,w+u*4)),x.set(v.subarray(m,m+b.length*4)),h(m-h(0));for(var A=0;A<b.length;++A)b[A]=S[b[A]];return[S,T]}function c(y,b,u,g){var h=s.exports.sbrk,m=h(u*4),w=h(u*g),v=new Uint8Array(s.exports.memory.buffer);v.set(i(b),w),y(m,w,u,g),v=new Uint8Array(s.exports.memory.buffer);var x=new Uint32Array(u);return new Uint8Array(x.buffer).set(v.subarray(m,m+u*4)),h(m-h(0)),x}function l(y,b,u,g,h){var m=s.exports.sbrk,w=m(b),v=m(g*h),x=new Uint8Array(s.exports.memory.buffer);x.set(i(u),v);var T=y(w,b,v,g,h),S=new Uint8Array(T);return S.set(x.subarray(w,w+T)),m(w-m(0)),S}function d(y){for(var b=0,u=0;u<y.length;++u){var g=y[u];b=b<g?g:b}return b}function f(y,b){if(a(b==2||b==4),b==4)return new Uint32Array(y.buffer,y.byteOffset,y.byteLength/4);var u=new Uint16Array(y.buffer,y.byteOffset,y.byteLength/2);return new Uint32Array(u)}function p(y,b,u,g,h,m,w){var v=s.exports.sbrk,x=v(u*g),T=v(u*m),S=new Uint8Array(s.exports.memory.buffer);S.set(i(b),T),y(x,u,g,h,T,w);var A=new Uint8Array(u*g);return A.set(S.subarray(x,x+u*g)),v(x-v(0)),A}return{ready:r,supported:!0,reorderMesh:function(y,b,u){var g=b?u?s.exports.meshopt_optimizeVertexCacheStrip:s.exports.meshopt_optimizeVertexCache:void 0;return o(s.exports.meshopt_optimizeVertexFetchRemap,y,d(y)+1,g)},reorderPoints:function(y,b){return a(y instanceof Float32Array),a(y.length%b==0),a(b>=3),c(s.exports.meshopt_spatialSortRemap,y,y.length/b,b*4)},encodeVertexBuffer:function(y,b,u){a(u>0&&u<=256),a(u%4==0);var g=s.exports.meshopt_encodeVertexBufferBound(b,u);return l(s.exports.meshopt_encodeVertexBuffer,g,y,b,u)},encodeIndexBuffer:function(y,b,u){a(u==2||u==4),a(b%3==0);var g=f(y,u),h=s.exports.meshopt_encodeIndexBufferBound(b,d(g)+1);return l(s.exports.meshopt_encodeIndexBuffer,h,g,b,4)},encodeIndexSequence:function(y,b,u){a(u==2||u==4);var g=f(y,u),h=s.exports.meshopt_encodeIndexSequenceBound(b,d(g)+1);return l(s.exports.meshopt_encodeIndexSequence,h,g,b,4)},encodeGltfBuffer:function(y,b,u,g){var h={ATTRIBUTES:this.encodeVertexBuffer,TRIANGLES:this.encodeIndexBuffer,INDICES:this.encodeIndexSequence};return a(h[g]),h[g](y,b,u)},encodeFilterOct:function(y,b,u,g){return a(u==4||u==8),a(g>=1&&g<=16),p(s.exports.meshopt_encodeFilterOct,y,b,u,g,16)},encodeFilterQuat:function(y,b,u,g){return a(u==8),a(g>=4&&g<=16),p(s.exports.meshopt_encodeFilterQuat,y,b,u,g,16)},encodeFilterExp:function(y,b,u,g,h){a(u>0&&u%4==0),a(g>=1&&g<=24);var m={Separate:0,SharedVector:1,SharedComponent:2,Clamped:3};return p(s.exports.meshopt_encodeFilterExp,y,b,u,g,u,h?m[h]:1)}}})();var aa=(function(){var t="b9H79Tebbbe8Fv9Gbb9Gvuuuuueu9Giuuub9Geueu9Giuuueuikqbeeedddillviebeoweuec:W:Odkr;leDo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9KW9J9V9KW9wWVtW949c919M9MWVbeY9TW79O9V9Wt9F9KW9J9V9KW69U9KW949c919M9MWVbdE9TW79O9V9Wt9F9KW9J9V9KW69U9KW949tWG91W9U9JWbiL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9p9JtblK9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9r919HtbvL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVT949Wbol79IV9Rbrq:S86qdbk;jYi5ud9:du8Jjjjjbcj;kb9Rgv8Kjjjjbc9:hodnalTmbcuhoaiRbbgrc;WeGc:Ge9hmbarcsGgwce0mbc9:hoalcufadcd4cbawEgDadfgrcKcaawEgqaraq0Egk6mbaicefhxcj;abad9Uc;WFbGcjdadca0EhmaialfgPar9Rgoadfhsavaoadz1jjjbgzceVhHcbhOdndninaeaO9nmeaPax9RaD6mdamaeaO9RaOamfgoae6EgAcsfglc9WGhCabaOad2fhXaAcethQaxaDfhiaOaeaoaeao6E9RhLalcl4cifcd4hKazcj;cbfaAfhYcbh8AazcjdfhEaHh3incbhodnawTmbaxa8Acd4fRbbhokaocFeGh5cbh8Eazcj;cbfhqinaih8Fdndndndna5a8Ecet4ciGgoc9:fPdebdkaPa8F9RaA6mrazcj;cbfa8EaA2fa8FaAz1jjjb8Aa8FaAfhixdkazcj;cbfa8EaA2fcbaAz:jjjjb8Aa8FhixekaPa8F9RaK6mva8FaKfhidnaCTmbaPai9RcK6mbaocdtc:q1jjbfcj1jjbawEhaczhrcbhlinargoc9Wfghaqfhrdndndndndndnaaa8Fahco4fRbbalcoG4ciGcdtfydbPDbedvivvvlvkar9cb83bbarcwf9cb83bbxlkarcbaiRbdai8Xbb9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:gg9cjjjjjz:dg8J9qE86bbaqaofgrcGfag9c8F1:NghcKtc8F91aicdfa8J9c8N1:Nfg8KRbbG86bbarcVfcba8KahcjeGcr4fghRbbag9cjjjjjl:dg8J9qE86bbarc7fcbaha8J9c8L1:NfghRbbag9cjjjjjd:dg8J9qE86bbarctfcbaha8J9c8K1:NfghRbbag9cjjjjje:dg8J9qE86bbarc91fcbaha8J9c8J1:NfghRbbag9cjjjj;ab:dg8J9qE86bbarc4fcbaha8J9cg1:NfghRbbag9cjjjja:dg8J9qE86bbarc93fcbaha8J9ch1:NfghRbbag9cjjjjz:dgg9qE86bbarc94fcbahag9ca1:NfghRbbai8Xbe9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:gg9cjjjjjz:dg8J9qE86bbarc95fag9c8F1:NgicKtc8F91aha8J9c8N1:NfghRbbG86bbarc96fcbahaicjeGcr4fgiRbbag9cjjjjjl:dg8J9qE86bbarc97fcbaia8J9c8L1:NfgiRbbag9cjjjjjd:dg8J9qE86bbarc98fcbaia8J9c8K1:NfgiRbbag9cjjjjje:dg8J9qE86bbarc99fcbaia8J9c8J1:NfgiRbbag9cjjjj;ab:dg8J9qE86bbarc9:fcbaia8J9cg1:NfgiRbbag9cjjjja:dg8J9qE86bbarcufcbaia8J9ch1:NfgiRbbag9cjjjjz:dgg9qE86bbaiag9ca1:NfhixikaraiRblaiRbbghco4g8Ka8KciSg8KE86bbaqaofgrcGfaiclfa8Kfg8KRbbahcl4ciGg8La8LciSg8LE86bbarcVfa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc7fa8Ka8Lfg8KRbbahciGghahciSghE86bbarctfa8Kahfg8KRbbaiRbeghco4g8La8LciSg8LE86bbarc91fa8Ka8Lfg8KRbbahcl4ciGg8La8LciSg8LE86bbarc4fa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc93fa8Ka8Lfg8KRbbahciGghahciSghE86bbarc94fa8Kahfg8KRbbaiRbdghco4g8La8LciSg8LE86bbarc95fa8Ka8Lfg8KRbbahcl4ciGg8La8LciSg8LE86bbarc96fa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc97fa8Ka8Lfg8KRbbahciGghahciSghE86bbarc98fa8KahfghRbbaiRbigico4g8Ka8KciSg8KE86bbarc99faha8KfghRbbaicl4ciGg8Ka8KciSg8KE86bbarc9:faha8KfghRbbaicd4ciGg8Ka8KciSg8KE86bbarcufaha8KfgrRbbaiciGgiaiciSgiE86bbaraifhixdkaraiRbwaiRbbghcl4g8Ka8KcsSg8KE86bbaqaofgrcGfaicwfa8Kfg8KRbbahcsGghahcsSghE86bbarcVfa8KahfghRbbaiRbeg8Kcl4g8La8LcsSg8LE86bbarc7faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarctfaha8KfghRbbaiRbdg8Kcl4g8La8LcsSg8LE86bbarc91faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc4faha8KfghRbbaiRbig8Kcl4g8La8LcsSg8LE86bbarc93faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc94faha8KfghRbbaiRblg8Kcl4g8La8LcsSg8LE86bbarc95faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc96faha8KfghRbbaiRbvg8Kcl4g8La8LcsSg8LE86bbarc97faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc98faha8KfghRbbaiRbog8Kcl4g8La8LcsSg8LE86bbarc99faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc9:faha8KfghRbbaiRbrgicl4g8Ka8KcsSg8KE86bbarcufaha8KfgrRbbaicsGgiaicsSgiE86bbaraifhixekarai8Pbb83bbarcwfaicwf8Pbb83bbaiczfhikdnaoaC9pmbalcdfhlaoczfhraPai9RcL0mekkaoaC6moaimexokaCmva8FTmvkaqaAfhqa8Ecefg8Ecl9hmbkdndndndnawTmbasa8Acd4fRbbgociGPlbedrbkaATmdaza8Afh8Fazcj;cbfhhcbh8EaEhaina8FRbbhraahocbhlinaoahalfRbbgqce4cbaqceG9R7arfgr86bbaoadfhoaAalcefgl9hmbkaacefhaa8Fcefh8FahaAfhha8Ecefg8Ecl9hmbxikkaATmeaza8Afhaazcj;cbfhhcbhoceh8EaYh8FinaEaofhlaa8Vbbhrcbhoinala8FaofRbbcwtahaofRbbgqVc;:FiGce4cbaqceG9R7arfgr87bbaladfhlaLaocefgofmbka8FaQfh8FcdhoaacdfhaahaQfhha8EceGhlcbh8EalmbxdkkaATmbcbaocl49Rh8Eaza8AfRbbhqcwhoa3hlinalRbbaotaqVhqalcefhlaocwfgoca9hmbkcbhhaEh8FaYhainazcj;cbfahfRbbhrcwhoaahlinalRbbaotarVhralaAfhlaocwfgoca9hmbkara8E93aq7hqcbhoa8Fhlinalaqao486bbalcefhlaocwfgoca9hmbka8Fadfh8FaacefhaahcefghaA9hmbkkaEclfhEa3clfh3a8Aclfg8Aad6mbkaXazcjdfaAad2z1jjjb8AazazcjdfaAcufad2fadz1jjjb8AaAaOfhOaihxaimbkc9:hoxdkcbc99aPax9RakSEhoxekc9:hokavcj;kbf8Kjjjjbaok:XseHu8Jjjjjbc;ae9Rgv8Kjjjjbc9:hodnaeci9UgrcHfal0mbcuhoaiRbbgwc;WeGc;Ge9hmbawcsGgDce0mbavc;abfcFecjez:jjjjb8AavcUf9cu83ibavc8Wf9cu83ibavcyf9cu83ibavcaf9cu83ibavcKf9cu83ibavczf9cu83ibav9cu83iwav9cu83ibaialfc9WfhqaicefgwarfhldnaeTmbcmcsaDceSEhkcbhxcbhmcbhrcbhicbhoindnalaq9nmbc9:hoxikdndnawRbbgDc;Ve0mbavc;abfaoaDcu7gPcl4fcsGcitfgsydlhzasydbhHdndnaDcsGgsak9pmbavaiaPfcsGcdtfydbaxasEhDaxasTgOfhxxekdndnascsSmbcehOasc987asamffcefhDxekalcefhDal8SbbgscFeGhPdndnascu9mmbaDhlxekalcvfhlaPcFbGhPcrhsdninaD8SbbgOcFbGastaPVhPaOcu9kmeaDcefhDascrfgsc8J9hmbxdkkaDcefhlkcehOaPce4cbaPceG9R7amfhDkaDhmkavc;abfaocitfgsaDBdbasazBdlavaicdtfaDBdbavc;abfaocefcsGcitfgsaHBdbasaDBdlaocdfhoaOaifhidnadcd9hmbabarcetfgsaH87ebasclfaD87ebascdfaz87ebxdkabarcdtfgsaHBdbascwfaDBdbasclfazBdbxekdnaDcpe0mbaxcefgOavaiaqaDcsGfRbbgscl49RcsGcdtfydbascz6gPEhDavaias9RcsGcdtfydbaOaPfgzascsGgOEhsaOThOdndnadcd9hmbabarcetfgHax87ebaHclfas87ebaHcdfaD87ebxekabarcdtfgHaxBdbaHcwfasBdbaHclfaDBdbkavaicdtfaxBdbavc;abfaocitfgHaDBdbaHaxBdlavaicefgicsGcdtfaDBdbavc;abfaocefcsGcitfgHasBdbaHaDBdlavaiaPfgicsGcdtfasBdbavc;abfaocdfcsGcitfgDaxBdbaDasBdlaocifhoaiaOfhiazaOfhxxekaxcbalRbbgHEgAaDc;:eSgDfhzaHcsGhCaHcl4hXdndnaHcs0mbazcefhOxekazhOavaiaX9RcsGcdtfydbhzkdndnaCmbaOcefhxxekaOhxavaiaH9RcsGcdtfydbhOkdndnaDTmbalcefhDxekalcdfhDal8SbegPcFeGhsdnaPcu9kmbalcofhAascFbGhscrhldninaD8SbbgPcFbGaltasVhsaPcu9kmeaDcefhDalcrfglc8J9hmbkaAhDxekaDcefhDkasce4cbasceG9R7amfgmhAkdndnaXcsSmbaDhsxekaDcefhsaD8SbbglcFeGhPdnalcu9kmbaDcvfhzaPcFbGhPcrhldninas8SbbgDcFbGaltaPVhPaDcu9kmeascefhsalcrfglc8J9hmbkazhsxekascefhskaPce4cbaPceG9R7amfgmhzkdndnaCcsSmbashlxekascefhlas8SbbgDcFeGhPdnaDcu9kmbascvfhOaPcFbGhPcrhDdninal8SbbgscFbGaDtaPVhPascu9kmealcefhlaDcrfgDc8J9hmbkaOhlxekalcefhlkaPce4cbaPceG9R7amfgmhOkdndnadcd9hmbabarcetfgDaA87ebaDclfaO87ebaDcdfaz87ebxekabarcdtfgDaABdbaDcwfaOBdbaDclfazBdbkavc;abfaocitfgDazBdbaDaABdlavaicdtfaABdbavc;abfaocefcsGcitfgDaOBdbaDazBdlavaicefgicsGcdtfazBdbavc;abfaocdfcsGcitfgDaABdbaDaOBdlavaiaHcz6aXcsSVfgicsGcdtfaOBdbaiaCTaCcsSVfhiaocifhokawcefhwaocsGhoaicsGhiarcifgrae6mbkkcbc99alaqSEhokavc;aef8Kjjjjbaok:clevu8Jjjjjbcz9Rhvdnaecvfal9nmbc9:skdnaiRbbc;:eGc;qeSmbcuskav9cb83iwaicefhoaialfc98fhrdnaeTmbdnadcdSmbcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcdtfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgiBdbalaiBdbawcefgwae9hmbxdkkcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcetfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgi87ebalaiBdbawcefgwae9hmbkkcbc99aoarSEk:Lvoeue99dud99eud99dndnadcl9hmbaeTmeindndnabcdfgd8Sbb:Yab8Sbbgi:Ygl:l:tabcefgv8Sbbgo:Ygr:l:tgwJbb;:9cawawNJbbbbawawJbbbb9GgDEgq:mgkaqaicb9iEalMgwawNakaqaocb9iEarMgqaqNMM:r:vglNJbbbZJbbb:;aDEMgr:lJbbb9p9DTmbar:Ohixekcjjjj94hikadai86bbdndnaqalNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkavad86bbdndnawalNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohdxekcjjjj94hdkabad86bbabclfhbaecufgembxdkkaeTmbindndnabclfgd8Ueb:Yab8Uebgi:Ygl:l:tabcdfgv8Uebgo:Ygr:l:tgwJb;:FSawawNJbbbbawawJbbbb9GgDEgq:mgkaqaicb9iEalMgwawNakaqaocb9iEarMgqaqNMM:r:vglNJbbbZJbbb:;aDEMgr:lJbbb9p9DTmbar:Ohixekcjjjj94hikadai87ebdndnaqalNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkavad87ebdndnawalNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohdxekcjjjj94hdkabad87ebabcwfhbaecufgembkkk;oiliui99iue99dnaeTmbcbhiabhlindndnJ;Zl81Zalcof8UebgvciV:Y:vgoal8Ueb:YNgrJb;:FSNJbbbZJbbb:;arJbbbb9GEMgw:lJbbb9p9DTmbaw:OhDxekcjjjj94hDkalclf8Uebhqalcdf8UebhkabaiavcefciGfcetfaD87ebdndnaoak:YNgwJb;:FSNJbbbZJbbb:;awJbbbb9GEMgx:lJbbb9p9DTmbax:OhDxekcjjjj94hDkabaiavciGfgkcd7cetfaD87ebdndnaoaq:YNgoJb;:FSNJbbbZJbbb:;aoJbbbb9GEMgx:lJbbb9p9DTmbax:OhDxekcjjjj94hDkabaiavcufciGfcetfaD87ebdndnJbbjZararN:tawawN:taoaoN:tgrJbbbbarJbbbb9GE:rJb;:FSNJbbbZMgr:lJbbb9p9DTmbar:Ohvxekcjjjj94hvkabakcetfav87ebalcwfhlaiclfhiaecufgembkkk9mbdnadcd4ae2gdTmbinababydbgecwtcw91:Yaece91cjjj98Gcjjj;8if::NUdbabclfhbadcufgdmbkkk9teiucbcbyd:K1jjbgeabcifc98GfgbBd:K1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;teeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk:3eedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdxaialBdwaialBdlaialBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabkk81dbcjwk8Kbbbbdbbblbbbwbbbbbbbebbbdbbblbbbwbbbbc:Kwkl8WNbb",e="b9H79TebbbeKl9Gbb9Gvuuuuueu9Giuuub9Geueuikqbbebeedddilve9Weeeviebeoweuec:q:6dkr;leDo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9KW9J9V9KW9wWVtW949c919M9MWVbdY9TW79O9V9Wt9F9KW9J9V9KW69U9KW949c919M9MWVblE9TW79O9V9Wt9F9KW9J9V9KW69U9KW949tWG91W9U9JWbvL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9p9JtboK9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9r919HtbrL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVT949Wbwl79IV9RbDq;G9Mqlbzik9:evu8Jjjjjbcz9Rhbcbheincbhdcbhiinabcwfadfaicjuaead4ceGglE86bbaialfhiadcefgdcw9hmbkaec:q:yjjbfai86bbaecitc:q1jjbfab8Piw83ibaecefgecjd9hmbkk:183lYud97dur978Jjjjjbcj;kb9Rgv8Kjjjjbc9:hodnalTmbcuhoaiRbbgrc;WeGc:Ge9hmbarcsGgwce0mbc9:hoalcufadcd4cbawEgDadfgrcKcaawEgqaraq0Egk6mbaicefhxavaialfgmar9Rgoad;8qbbcj;abad9Uc;WFbGcjdadca0EhPdndndnadTmbaoadfhscbhzinaeaz9nmdamax9RaD6miabazad2fhHaxaDfhOaPaeaz9RazaPfae6EgAcsfgocl4cifcd4hCavcj;cbfaoc9WGgXcetfhQavcj;cbfaXci2fhLavcj;cbfaXfhKcbhYaoc;ab6h8AincbhodnawTmbaxaYcd4fRbbhokaocFeGhEcbh3avcj;cbfh5indndndndnaEa3cet4ciGgoc9:fPdebdkamaO9RaX6mwavcj;cbfa3aX2faOaX;8qbbaOaAfhOxdkavcj;cbfa3aX2fcbaX;8kbxekamaO9RaC6moaoclVcbawEhraOaCfhocbhidna8Ambamao9Rc;Gb6mbcbhlina5alfhidndndndndndnaOalco4fRbbgqciGarfPDbedibledibkaipxbbbbbbbbbbbbbbbbpklbxlkaiaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaoclffahc:q:yjjbfRbbfhoxikaiaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaocwffahc:q:yjjbfRbbfhoxdkaiaopbbbpklbaoczfhoxekaiaopbbdaoRbbgacitc:q1jjbfpbibaac:q:yjjbfRbbgapsaoRbeghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpklbaaaocdffahc:q:yjjbfRbbfhokdndndndndndnaqcd4ciGarfPDbedibledibkaiczfpxbbbbbbbbbbbbbbbbpklbxlkaiczfaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaoclffahc:q:yjjbfRbbfhoxikaiczfaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaocwffahc:q:yjjbfRbbfhoxdkaiczfaopbbbpklbaoczfhoxekaiczfaopbbdaoRbbgacitc:q1jjbfpbibaac:q:yjjbfRbbgapsaoRbeghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpklbaaaocdffahc:q:yjjbfRbbfhokdndndndndndnaqcl4ciGarfPDbedibledibkaicafpxbbbbbbbbbbbbbbbbpklbxlkaicafaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaoclffahc:q:yjjbfRbbfhoxikaicafaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaocwffahc:q:yjjbfRbbfhoxdkaicafaopbbbpklbaoczfhoxekaicafaopbbdaoRbbgacitc:q1jjbfpbibaac:q:yjjbfRbbgapsaoRbeghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpklbaaaocdffahc:q:yjjbfRbbfhokdndndndndndnaqco4arfPDbedibledibkaic8Wfpxbbbbbbbbbbbbbbbbpklbxlkaic8Wfaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngicitc:q1jjbfpbibaic:q:yjjbfRbbgipsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Ngqcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaiaoclffaqc:q:yjjbfRbbfhoxikaic8Wfaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngicitc:q1jjbfpbibaic:q:yjjbfRbbgipsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Ngqcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaiaocwffaqc:q:yjjbfRbbfhoxdkaic8Wfaopbbbpklbaoczfhoxekaic8WfaopbbdaoRbbgicitc:q1jjbfpbibaic:q:yjjbfRbbgipsaoRbegqcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpklbaiaocdffaqc:q:yjjbfRbbfhokalc;abfhialcjefaX0meaihlamao9Rc;Fb0mbkkdnaiaX9pmbaici4hlinamao9RcK6mwa5aifhqdndndndndndnaOaico4fRbbalcoG4ciGarfPDbedibledibkaqpxbbbbbbbbbbbbbbbbpkbbxlkaqaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spkbbaaaoclffahc:q:yjjbfRbbfhoxikaqaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spkbbaaaocwffahc:q:yjjbfRbbfhoxdkaqaopbbbpkbbaoczfhoxekaqaopbbdaoRbbgacitc:q1jjbfpbibaac:q:yjjbfRbbgapsaoRbeghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpkbbaaaocdffahc:q:yjjbfRbbfhokalcdfhlaiczfgiaX6mbkkaohOaoTmoka5aXfh5a3cefg3cl9hmbkdndndndnawTmbasaYcd4fRbbglciGPlbedwbkaXTmdavcjdfaYfhlavaYfpbdbhgcbhoinalavcj;cbfaofpblbg8JaKaofpblbg8KpmbzeHdOiAlCvXoQrLg8LaQaofpblbg8MaLaofpblbg8NpmbzeHdOiAlCvXoQrLgypmbezHdiOAlvCXorQLg8Ecep9Ta8Epxeeeeeeeeeeeeeeeeg8Fp9op9Hp9rg8Eagp9Uggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp9Uggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp9Uggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp9Uggp9Abbbaladfglaga8LaypmwDKYqk8AExm35Ps8E8Fg8Ecep9Ta8Ea8Fp9op9Hp9rg8Ep9Uggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp9Uggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp9Uggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp9Uggp9Abbbaladfglaga8Ja8KpmwKDYq8AkEx3m5P8Es8Fg8Ja8Ma8NpmwKDYq8AkEx3m5P8Es8Fg8KpmbezHdiOAlvCXorQLg8Ecep9Ta8Ea8Fp9op9Hp9rg8Ep9Uggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp9Uggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp9Uggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp9Uggp9Abbbaladfglaga8Ja8KpmwDKYqk8AExm35Ps8E8Fg8Ecep9Ta8Ea8Fp9op9Hp9rg8Ep9Ug8Fp9Abbbaladfgla8Fa8Ea8Epmlvorlvorlvorlvorp9Ug8Fp9Abbbaladfgla8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9Ug8Fp9Abbbaladfgla8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9Uggp9AbbbaladfhlaoczfgoaX6mbxikkaXTmeavcjdfaYfhlavaYfpbdbhgcbhoinalavcj;cbfaofpblbg8JaKaofpblbg8KpmbzeHdOiAlCvXoQrLg8LaQaofpblbg8MaLaofpblbg8NpmbzeHdOiAlCvXoQrLgypmbezHdiOAlvCXorQLg8Ecep:nea8Epxebebebebebebebebg8Fp9op:bep9rg8Eagp:oeggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp:oeggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp:oeggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp:oeggp9Abbbaladfglaga8LaypmwDKYqk8AExm35Ps8E8Fg8Ecep:nea8Ea8Fp9op:bep9rg8Ep:oeggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp:oeggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp:oeggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp:oeggp9Abbbaladfglaga8Ja8KpmwKDYq8AkEx3m5P8Es8Fg8Ja8Ma8NpmwKDYq8AkEx3m5P8Es8Fg8KpmbezHdiOAlvCXorQLg8Ecep:nea8Ea8Fp9op:bep9rg8Ep:oeggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp:oeggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp:oeggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp:oeggp9Abbbaladfglaga8Ja8KpmwDKYqk8AExm35Ps8E8Fg8Ecep:nea8Ea8Fp9op:bep9rg8Ep:oeg8Fp9Abbbaladfgla8Fa8Ea8Epmlvorlvorlvorlvorp:oeg8Fp9Abbbaladfgla8Fa8Ea8EpmwDqkwDqkwDqkwDqkp:oeg8Fp9Abbbaladfgla8Fa8Ea8EpmxmPsxmPsxmPsxmPsp:oeggp9AbbbaladfhlaoczfgoaX6mbxdkkaXTmbcbhocbalcl4gl9Rc8FGhiavcjdfaYfhravaYfpbdbh8Finaravcj;cbfaofpblbggaKaofpblbg8JpmbzeHdOiAlCvXoQrLg8KaQaofpblbg8LaLaofpblbg8MpmbzeHdOiAlCvXoQrLg8NpmbezHdiOAlvCXorQLg8Eaip:Rea8Ealp:Sep9qg8Ea8Fp9rg8Fp9Abbbaradfgra8Fa8Ea8Epmlvorlvorlvorlvorp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9rg8Fp9Abbbaradfgra8Fa8Ka8NpmwDKYqk8AExm35Ps8E8Fg8Eaip:Rea8Ealp:Sep9qg8Ep9rg8Fp9Abbbaradfgra8Fa8Ea8Epmlvorlvorlvorlvorp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9rg8Fp9Abbbaradfgra8Faga8JpmwKDYq8AkEx3m5P8Es8Fgga8La8MpmwKDYq8AkEx3m5P8Es8Fg8JpmbezHdiOAlvCXorQLg8Eaip:Rea8Ealp:Sep9qg8Ep9rg8Fp9Abbbaradfgra8Fa8Ea8Epmlvorlvorlvorlvorp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9rg8Fp9Abbbaradfgra8Faga8JpmwDKYqk8AExm35Ps8E8Fg8Eaip:Rea8Ealp:Sep9qg8Ep9rg8Fp9Abbbaradfgra8Fa8Ea8Epmlvorlvorlvorlvorp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9rg8Fp9AbbbaradfhraoczfgoaX6mbkkaYclfgYad6mbkaHavcjdfaAad2;8qbbavavcjdfaAcufad2fad;8qbbaAazfhzc9:hoaOhxaOmbxlkkaeTmbaDalfhrcbhocuhlinaralaD9RglfaD6mdaPaeao9RaoaPfae6Eaofgoae6mbkaial9Rhxkcbc99amax9RakSEhoxekc9:hokavcj;kbf8Kjjjjbaokwbz:bjjjbk:TseHu8Jjjjjbc;ae9Rgv8Kjjjjbc9:hodnaeci9UgrcHfal0mbcuhoaiRbbgwc;WeGc;Ge9hmbawcsGgDce0mbavc;abfcFecje;8kbavcUf9cu83ibavc8Wf9cu83ibavcyf9cu83ibavcaf9cu83ibavcKf9cu83ibavczf9cu83ibav9cu83iwav9cu83ibaialfc9WfhqaicefgwarfhldnaeTmbcmcsaDceSEhkcbhxcbhmcbhrcbhicbhoindnalaq9nmbc9:hoxikdndnawRbbgDc;Ve0mbavc;abfaoaDcu7gPcl4fcsGcitfgsydlhzasydbhHdndnaDcsGgsak9pmbavaiaPfcsGcdtfydbaxasEhDaxasTgOfhxxekdndnascsSmbcehOasc987asamffcefhDxekalcefhDal8SbbgscFeGhPdndnascu9mmbaDhlxekalcvfhlaPcFbGhPcrhsdninaD8SbbgOcFbGastaPVhPaOcu9kmeaDcefhDascrfgsc8J9hmbxdkkaDcefhlkcehOaPce4cbaPceG9R7amfhDkaDhmkavc;abfaocitfgsaDBdbasazBdlavaicdtfaDBdbavc;abfaocefcsGcitfgsaHBdbasaDBdlaocdfhoaOaifhidnadcd9hmbabarcetfgsaH87ebasclfaD87ebascdfaz87ebxdkabarcdtfgsaHBdbascwfaDBdbasclfazBdbxekdnaDcpe0mbaxcefgOavaiaqaDcsGfRbbgscl49RcsGcdtfydbascz6gPEhDavaias9RcsGcdtfydbaOaPfgzascsGgOEhsaOThOdndnadcd9hmbabarcetfgHax87ebaHclfas87ebaHcdfaD87ebxekabarcdtfgHaxBdbaHcwfasBdbaHclfaDBdbkavaicdtfaxBdbavc;abfaocitfgHaDBdbaHaxBdlavaicefgicsGcdtfaDBdbavc;abfaocefcsGcitfgHasBdbaHaDBdlavaiaPfgicsGcdtfasBdbavc;abfaocdfcsGcitfgDaxBdbaDasBdlaocifhoaiaOfhiazaOfhxxekaxcbalRbbgHEgAaDc;:eSgDfhzaHcsGhCaHcl4hXdndnaHcs0mbazcefhOxekazhOavaiaX9RcsGcdtfydbhzkdndnaCmbaOcefhxxekaOhxavaiaH9RcsGcdtfydbhOkdndnaDTmbalcefhDxekalcdfhDal8SbegPcFeGhsdnaPcu9kmbalcofhAascFbGhscrhldninaD8SbbgPcFbGaltasVhsaPcu9kmeaDcefhDalcrfglc8J9hmbkaAhDxekaDcefhDkasce4cbasceG9R7amfgmhAkdndnaXcsSmbaDhsxekaDcefhsaD8SbbglcFeGhPdnalcu9kmbaDcvfhzaPcFbGhPcrhldninas8SbbgDcFbGaltaPVhPaDcu9kmeascefhsalcrfglc8J9hmbkazhsxekascefhskaPce4cbaPceG9R7amfgmhzkdndnaCcsSmbashlxekascefhlas8SbbgDcFeGhPdnaDcu9kmbascvfhOaPcFbGhPcrhDdninal8SbbgscFbGaDtaPVhPascu9kmealcefhlaDcrfgDc8J9hmbkaOhlxekalcefhlkaPce4cbaPceG9R7amfgmhOkdndnadcd9hmbabarcetfgDaA87ebaDclfaO87ebaDcdfaz87ebxekabarcdtfgDaABdbaDcwfaOBdbaDclfazBdbkavc;abfaocitfgDazBdbaDaABdlavaicdtfaABdbavc;abfaocefcsGcitfgDaOBdbaDazBdlavaicefgicsGcdtfazBdbavc;abfaocdfcsGcitfgDaABdbaDaOBdlavaiaHcz6aXcsSVfgicsGcdtfaOBdbaiaCTaCcsSVfhiaocifhokawcefhwaocsGhoaicsGhiarcifgrae6mbkkcbc99alaqSEhokavc;aef8Kjjjjbaok:clevu8Jjjjjbcz9Rhvdnaecvfal9nmbc9:skdnaiRbbc;:eGc;qeSmbcuskav9cb83iwaicefhoaialfc98fhrdnaeTmbdnadcdSmbcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcdtfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgiBdbalaiBdbawcefgwae9hmbxdkkcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcetfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgi87ebalaiBdbawcefgwae9hmbkkcbc99aoarSEk:SPliuo97eue978Jjjjjbca9Rhiaec98Ghldndnadcl9hmbdnalTmbcbhvabhdinadadpbbbgocKp:RecKp:Sep;6egraocwp:RecKp:Sep;6earp;Geaoczp:RecKp:Sep;6egwp;Gep;Kep;LegDpxbbbbbbbbbbbbbbbbp:2egqarpxbbbjbbbjbbbjbbbjgkp9op9rp;Kegrpxbb;:9cbb;:9cbb;:9cbb;:9cararp;MeaDaDp;Meawaqawakp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFbbbFbbbFbbbFbbbp9oaopxbbbFbbbFbbbFbbbFp9op9qarawp;Meaqp;Kecwp:RepxbFbbbFbbbFbbbFbbp9op9qaDawp;Meaqp;Keczp:RepxbbFbbbFbbbFbbbFbp9op9qpkbbadczfhdavclfgval6mbkkalaeSmeaipxbbbbbbbbbbbbbbbbgqpklbaiabalcdtfgdaeciGglcdtgv;8qbbdnalTmbaiaipblbgocKp:RecKp:Sep;6egraocwp:RecKp:Sep;6earp;Geaoczp:RecKp:Sep;6egwp;Gep;Kep;LegDaqp:2egqarpxbbbjbbbjbbbjbbbjgkp9op9rp;Kegrpxbb;:9cbb;:9cbb;:9cbb;:9cararp;MeaDaDp;Meawaqawakp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFbbbFbbbFbbbFbbbp9oaopxbbbFbbbFbbbFbbbFp9op9qarawp;Meaqp;Kecwp:RepxbFbbbFbbbFbbbFbbp9op9qaDawp;Meaqp;Keczp:RepxbbFbbbFbbbFbbbFbp9op9qpklbkadaiav;8qbbskdnalTmbcbhvabhdinadczfgxaxpbbbgopxbbbbbbFFbbbbbbFFgkp9oadpbbbgDaopmbediwDqkzHOAKY8AEgwczp:Reczp:Sep;6egraDaopmlvorxmPsCXQL358E8FpxFubbFubbFubbFubbp9op;7eawczp:Sep;6egwp;Gearp;Gep;Kep;Legopxbbbbbbbbbbbbbbbbp:2egqarpxbbbjbbbjbbbjbbbjgmp9op9rp;Kegrpxb;:FSb;:FSb;:FSb;:FSararp;Meaoaop;Meawaqawamp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFFbbFFbbFFbbFFbbp9oaoawp;Meaqp;Keczp:Rep9qgoarawp;Meaqp;KepxFFbbFFbbFFbbFFbbp9ogrpmwDKYqk8AExm35Ps8E8Fp9qpkbbadaDakp9oaoarpmbezHdiOAlvCXorQLp9qpkbbadcafhdavclfgval6mbkkalaeSmbaiczfpxbbbbbbbbbbbbbbbbgopklbaiaopklbaiabalcitfgdaeciGglcitgv;8qbbdnalTmbaiaipblzgopxbbbbbbFFbbbbbbFFgkp9oaipblbgDaopmbediwDqkzHOAKY8AEgwczp:Reczp:Sep;6egraDaopmlvorxmPsCXQL358E8FpxFubbFubbFubbFubbp9op;7eawczp:Sep;6egwp;Gearp;Gep;Kep;Legopxbbbbbbbbbbbbbbbbp:2egqarpxbbbjbbbjbbbjbbbjgmp9op9rp;Kegrpxb;:FSb;:FSb;:FSb;:FSararp;Meaoaop;Meawaqawamp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFFbbFFbbFFbbFFbbp9oaoawp;Meaqp;Keczp:Rep9qgoarawp;Meaqp;KepxFFbbFFbbFFbbFFbbp9ogrpmwDKYqk8AExm35Ps8E8Fp9qpklzaiaDakp9oaoarpmbezHdiOAlvCXorQLp9qpklbkadaiav;8qbbkk:oDllue97euv978Jjjjjbc8W9Rhidnaec98GglTmbcbhvabhoinaiaopbbbgraoczfgwpbbbgDpmlvorxmPsCXQL358E8Fgqczp:Segkclp:RepklbaopxbbjZbbjZbbjZbbjZpx;Zl81Z;Zl81Z;Zl81Z;Zl81Zakpxibbbibbbibbbibbbp9qp;6ep;NegkaraDpmbediwDqkzHOAKY8AEgrczp:Reczp:Sep;6ep;MegDaDp;Meakarczp:Sep;6ep;Megxaxp;Meakaqczp:Reczp:Sep;6ep;Megqaqp;Mep;Kep;Kep;Lepxbbbbbbbbbbbbbbbbp:4ep;Jepxb;:FSb;:FSb;:FSb;:FSgkp;Mepxbbn0bbn0bbn0bbn0grp;KepxFFbbFFbbFFbbFFbbgmp9oaxakp;Mearp;Keczp:Rep9qgxaDakp;Mearp;Keamp9oaqakp;Mearp;Keczp:Rep9qgkpmbezHdiOAlvCXorQLgrp5baipblbpEb:T:j83ibaocwfarp5eaipblbpEe:T:j83ibawaxakpmwDKYqk8AExm35Ps8E8Fgkp5baipblbpEd:T:j83ibaocKfakp5eaipblbpEi:T:j83ibaocafhoavclfgval6mbkkdnalaeSmbaiczfpxbbbbbbbbbbbbbbbbgkpklbaiakpklbaiabalcitfgoaeciGgvcitgw;8qbbdnavTmbaiaipblbgraipblzgDpmlvorxmPsCXQL358E8Fgqczp:Segkclp:RepklaaipxbbjZbbjZbbjZbbjZpx;Zl81Z;Zl81Z;Zl81Z;Zl81Zakpxibbbibbbibbbibbbp9qp;6ep;NegkaraDpmbediwDqkzHOAKY8AEgrczp:Reczp:Sep;6ep;MegDaDp;Meakarczp:Sep;6ep;Megxaxp;Meakaqczp:Reczp:Sep;6ep;Megqaqp;Mep;Kep;Kep;Lepxbbbbbbbbbbbbbbbbp:4ep;Jepxb;:FSb;:FSb;:FSb;:FSgkp;Mepxbbn0bbn0bbn0bbn0grp;KepxFFbbFFbbFFbbFFbbgmp9oaxakp;Mearp;Keczp:Rep9qgxaDakp;Mearp;Keamp9oaqakp;Mearp;Keczp:Rep9qgkpmbezHdiOAlvCXorQLgrp5baipblapEb:T:j83ibaiarp5eaipblapEe:T:j83iwaiaxakpmwDKYqk8AExm35Ps8E8Fgkp5baipblapEd:T:j83izaiakp5eaipblapEi:T:j83iKkaoaiaw;8qbbkk;uddiue978Jjjjjbc;ab9Rhidnadcd4ae2glc98GgvTmbcbheabhdinadadpbbbgocwp:Recwp:Sep;6eaocep:SepxbbjFbbjFbbjFbbjFp9opxbbjZbbjZbbjZbbjZp:Uep;Mepkbbadczfhdaeclfgeav6mbkkdnavalSmbaic8WfpxbbbbbbbbbbbbbbbbgopklbaicafaopklbaiczfaopklbaiaopklbaiabavcdtfgdalciGgecdtgv;8qbbdnaeTmbaiaipblbgocwp:Recwp:Sep;6eaocep:SepxbbjFbbjFbbjFbbjFp9opxbbjZbbjZbbjZbbjZp:Uep;Mepklbkadaiav;8qbbkk9teiucbcbydj1jjbgeabcifc98GfgbBdj1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaikkkebcjwklz:Dbb",s=new Uint8Array([0,97,115,109,1,0,0,0,1,4,1,96,0,0,3,3,2,0,0,5,3,1,0,1,12,1,0,10,22,2,12,0,65,0,65,0,65,0,252,10,0,0,11,7,0,65,0,253,15,26,11]),r=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var n=WebAssembly.validate(s)?o(e):o(t),a,i=WebAssembly.instantiate(n,{}).then(function(h){a=h.instance,a.exports.__wasm_call_ctors()});function o(h){for(var m=new Uint8Array(h.length),w=0;w<h.length;++w){var v=h.charCodeAt(w);m[w]=v>96?v-97:v>64?v-39:v+4}for(var x=0,w=0;w<h.length;++w)m[x++]=m[w]<60?r[m[w]]:(m[w]-60)*64+m[++w];return m.buffer.slice(0,x)}function c(h,m,w,v,x,T,S){var A=h.exports.sbrk,N=v+3&-4,R=A(N*x),_=A(T.length),C=new Uint8Array(h.exports.memory.buffer);C.set(T,_);var I=m(R,v,x,_,T.length);if(I==0&&S&&S(R,N,x),w.set(C.subarray(R,R+v*x)),A(R-A(0)),I!=0)throw new Error("Malformed buffer data: "+I)}var l={NONE:"",OCTAHEDRAL:"meshopt_decodeFilterOct",QUATERNION:"meshopt_decodeFilterQuat",EXPONENTIAL:"meshopt_decodeFilterExp"},d={ATTRIBUTES:"meshopt_decodeVertexBuffer",TRIANGLES:"meshopt_decodeIndexBuffer",INDICES:"meshopt_decodeIndexSequence"},f=[],p=0;function y(h){var m={object:new Worker(h),pending:0,requests:{}};return m.object.onmessage=function(w){var v=w.data;m.pending-=v.count,m.requests[v.id][v.action](v.value),delete m.requests[v.id]},m}function b(h){for(var m="self.ready = WebAssembly.instantiate(new Uint8Array(["+new Uint8Array(n)+"]), {}).then(function(result) { result.instance.exports.__wasm_call_ctors(); return result.instance; });self.onmessage = "+g.name+";"+c.toString()+g.toString(),w=new Blob([m],{type:"text/javascript"}),v=URL.createObjectURL(w),x=f.length;x<h;++x)f[x]=y(v);for(var x=h;x<f.length;++x)f[x].object.postMessage({});f.length=h,URL.revokeObjectURL(v)}function u(h,m,w,v,x){for(var T=f[0],S=1;S<f.length;++S)f[S].pending<T.pending&&(T=f[S]);return new Promise(function(A,N){var R=new Uint8Array(w),_=++p;T.pending+=h,T.requests[_]={resolve:A,reject:N},T.object.postMessage({id:_,count:h,size:m,source:R,mode:v,filter:x},[R.buffer])})}function g(h){var m=h.data;if(!m.id)return self.close();self.ready.then(function(w){try{var v=new Uint8Array(m.count*m.size);c(w,w.exports[m.mode],v,m.count,m.size,m.source,w.exports[m.filter]),self.postMessage({id:m.id,count:m.count,action:"resolve",value:v},[v.buffer])}catch(x){self.postMessage({id:m.id,count:m.count,action:"reject",value:x})}})}return{ready:i,supported:!0,useWorkers:function(h){b(h)},decodeVertexBuffer:function(h,m,w,v,x){c(a,a.exports.meshopt_decodeVertexBuffer,h,m,w,v,a.exports[l[x]])},decodeIndexBuffer:function(h,m,w,v){c(a,a.exports.meshopt_decodeIndexBuffer,h,m,w,v)},decodeIndexSequence:function(h,m,w,v){c(a,a.exports.meshopt_decodeIndexSequence,h,m,w,v)},decodeGltfBuffer:function(h,m,w,v,x,T){c(a,a.exports[d[x]],h,m,w,v,a.exports[l[T]])},decodeGltfBufferAsync:function(h,m,w,v,x){return f.length>0?u(h,m,w,d[v],l[x]):i.then(function(){var T=new Uint8Array(h*m);return c(a,a.exports[d[v]],T,h,m,w,a.exports[l[x]]),T})}}})();var SI=(function(){var t="b9H79Tebbbetm9Geueu9Geub9Gbb9Gsuuuuuuuuuuuu99uueu9Gvuuuuub9Gruuuuuuub9Gvuuuuue999Gvuuuuueu9Gquuuuuuu99uueu9Gwuuuuuu99ueu9Giuuue999Gluuuueu9GiuuueuiOHdilvorlwiDqkbxxbelve9Weiiviebeoweuec:G:Pdkr:Tewo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bbz9TW79O9V9Wt9F79P9T9W29P9M95br8E9TW79O9V9Wt9F79P9T9W29P9M959x9Pt9OcttV9P9I91tW7bwQ9TW79O9V9Wt9F79P9T9W29P9M959q9V9P9Ut7bDX9TW79O9V9Wt9F79P9T9W29P9M959t9J9H2Wbqa9TW79O9V9Wt9F9V9Wt9P9T9P96W9wWVtW94SWt9J9O9sW9T9H9Wbkl79IV9RbxDwebcekdzsq;B:xeHdbkM9Hi8Au8A99Au8Jjjjjbc;W;qb9Rgs8Kjjjjbcbhzascxfcbc;Kbz:ojjjb8AdnabaeSmbabaeadcdtz:njjjb8AkdndnamcdGmbascxfhHcbhOxekasalcrfci4gecbyd:m:jjjbHjjjjbbgABdxasceBd2aAcbaez:ojjjbhCcbhlcbhednadTmbcbhlabheadhAinaCaeydbgXci4fgQaQRbbgQceaXcrGgXtV86bbaQcu7aX4ceGalfhlaeclfheaAcufgAmbkcualcdtalcFFFFi0EhekascCfhHasaecbyd:m:jjjbHjjjjbbgOBdzascdBd2alcd4alfhXcehAinaAgecethAaeaX6mbkcdhzcbhLascuaecdtgAaecFFFFi0Ecbyd:m:jjjbHjjjjbbgXBdCasciBd2aXcFeaAz:ojjjbhKdnadTmbaecufhYcbh8AindndnaKabaLcdtfgEydbgQc:v;t;h;Ev2aYGgXcdtfgCydbgAcuSmbceheinaOaAcdtfydbaQSmdaXaefhAaecefheaKaAaYGgXcdtfgCydbgAcu9hmbkkaOa8AcdtfaQBdbaCa8ABdba8AhAa8Acefh8AkaEaABdbaLcefgLad9hmbkkaKcbyd1:jjjbH:bjjjbbascdBd2kcbh3aHcualcefgecdtaecFFFFi0Ecbyd:m:jjjbHjjjjbbg5Bdbasa5BdlasazceVgeBd2ascxfaecdtfcuadcitadcFFFFe0Ecbyd:m:jjjbHjjjjbbg8EBdbasa8EBdwasazcdfgeBd2asclfabadalcbz:cjjjbascxfaecdtfcualcdtgealcFFFFi0Eg8Fcbyd:m:jjjbHjjjjbbgABdbasazcifgXBd2ascxfaXcdtfa8Fcbyd:m:jjjbHjjjjbbgaBdbasazclVBd2aAaaaialavaOascxfz:djjjbalcbyd:m:jjjbHjjjjbbhCascxfasyd2ghcdtfaCBdbasahcefgXBd2ascxfaXcdtfa8Fcbyd:m:jjjbHjjjjbbgXBdbasahcdfgQBd2ascxfaQcdtfa8Fcbyd:m:jjjbHjjjjbbgQBdbasahcifggBd2aXcFeaez:ojjjbh8JaQcFeaez:ojjjbh8KdnalTmba8Ecwfh8Lindna5a3gQcefg3cdtfydbgKa5aQcdtgefydbgXSmbaKaX9Rhza8EaXcitfhHa8Kaefh8Ma8JaefhEcbhYindndnaHaYcitfydbg8AaQ9hmbaEaQBdba8MaQBdbxekdna5a8Acdtg8NfgeclfydbgXaeydbgeSmba8EaecitgKfydbaQSmeaXae9Rhyaecu7aXfhLa8LaKfhXcbheinaLaeSmeaecefheaXydbhKaXcwfhXaKaQ9hmbkaeay6meka8Ka8NfgeaQa8AaeydbcuSEBdbaEa8AaQaEydbcuSEBdbkaYcefgYaz9hmbkka3al9hmbkaAhXaahQa8KhKa8JhYcbheindndnaeaXydbg8A9hmbdnaeaQydbg8A9hmbaYydbh8AdnaKydbgLcu9hmba8Acu9hmbaCaefcb86bbxikaCaefhEdnaeaLSmbaea8ASmbaEce86bbxikaEcl86bbxdkdnaeaaa8AcdtgLfydb9hmbdnaKydbgEcuSmbaeaESmbaYydbgzcuSmbaeazSmba8KaLfydbgHcuSmbaHa8ASmba8JaLfydbgLcuSmbaLa8ASmbdnaAaEcdtfydbg8AaAaLcdtfydb9hmba8AaAazcdtfydbgLSmbaLaAaHcdtfydb9hmbaCaefcd86bbxlkaCaefcl86bbxikaCaefcl86bbxdkaCaefcl86bbxekaCaefaCa8AfRbb86bbkaXclfhXaQclfhQaKclfhKaYclfhYalaecefge9hmbkdnaqTmbdndnaOTmbaOheaAhXalhQindnaqaeydbfRbbTmbaCaXydbfcl86bbkaeclfheaXclfhXaQcufgQmbxdkkaAhealhXindnaqRbbTmbaCaeydbfcl86bbkaqcefhqaeclfheaXcufgXmbkkaAhealhQaChXindnaCaeydbfRbbcl9hmbaXcl86bbkaeclfheaXcefhXaQcufgQmbkkamceGTmbaChealhXindnaeRbbce9hmbaecl86bbkaecefheaXcufgXmbkkascxfagcdtfcualcx2alc;v:Q;v:Qe0Ecbyd:m:jjjbHjjjjbbg3BdbasahclfgHBd2a3aialavaOz:ejjjbh8PdndnaDmbcbhgcbh8Lxekcbh8LawhecbhXindnaeIdbJbbbb9ETmbasc;Wbfa8LcdtfaXBdba8Lcefh8LkaeclfheaDaXcefgX9hmbkascxfaHcdtfcua8Lal2gecdtaecFFFFi0Ecbyd:m:jjjbHjjjjbbggBdbasahcvfgHBd2alTmba8LTmbarcd4hEdnaOTmba8Lcdthzcbh8AaghLinaoaOa8AcdtfydbaE2cdtfhYasc;WbfheaLhXa8LhQinaXaYaeydbcdtgKfIdbawaKfIdbNUdbaeclfheaXclfhXaQcufgQmbkaLazfhLa8Acefg8Aal9hmbxdkka8Lcdthzcbh8AaghLinaoa8AaE2cdtfhYasc;WbfheaLhXa8LhQinaXaYaeydbcdtgKfIdbawaKfIdbNUdbaeclfheaXclfhXaQcufgQmbkaLazfhLa8Acefg8Aal9hmbkkascxfaHcdtfcualc8S2gealc;D;O;f8U0EgQcbyd:m:jjjbHjjjjbbgXBdbasaHcefgKBd2aXcbaez:ojjjbhqdndndna8LTmbascxfaKcdtfaQcbyd:m:jjjbHjjjjbbgvBdbasaHcdfgXBd2avcbaez:ojjjb8AascxfaXcdtfcua8Lal2gecltgXaecFFFFb0Ecbyd:m:jjjbHjjjjbbgiBdbasaHcifBd2aicbaXz:ojjjb8AadmexdkcbhvcbhiadTmekcbhYabhXindna3aXclfydbg8Acx2fgeIdba3aXydbgLcx2fgQIdbgI:tg8Ra3aXcwfydbgEcx2fgKIdlaQIdlg8S:tgRNaKIdbaI:tg8UaeIdla8S:tg8VN:tg8Wa8WNa8VaKIdwaQIdwg8X:tg8YNaRaeIdwa8X:tg8VN:tgRaRNa8Va8UNa8Ya8RN:tg8Ra8RNMM:rg8UJbbbb9ETmba8Wa8U:vh8Wa8Ra8U:vh8RaRa8U:vhRkaqaAaLcdtfydbc8S2fgeaRa8U:rg8UaRNNg8VaeIdbMUdbaea8Ra8Ua8RNg8ZNg8YaeIdlMUdlaea8Wa8Ua8WNg80Ng81aeIdwMUdwaea8ZaRNg8ZaeIdxMUdxaea80aRNgBaeIdzMUdzaea80a8RNg80aeIdCMUdCaeaRa8Ua8Wa8XNaRaINa8Sa8RNMM:mg8SNgINgRaeIdKMUdKaea8RaINg8RaeId3MUd3aea8WaINg8WaeIdaMUdaaeaIa8SNgIaeId8KMUd8Kaea8UaeIdyMUdyaqaAa8Acdtfydbc8S2fgea8VaeIdbMUdbaea8YaeIdlMUdlaea81aeIdwMUdwaea8ZaeIdxMUdxaeaBaeIdzMUdzaea80aeIdCMUdCaeaRaeIdKMUdKaea8RaeId3MUd3aea8WaeIdaMUdaaeaIaeId8KMUd8Kaea8UaeIdyMUdyaqaAaEcdtfydbc8S2fgea8VaeIdbMUdbaea8YaeIdlMUdlaea81aeIdwMUdwaea8ZaeIdxMUdxaeaBaeIdzMUdzaea80aeIdCMUdCaeaRaeIdKMUdKaea8RaeId3MUd3aea8WaeIdaMUdaaeaIaeId8KMUd8Kaea8UaeIdyMUdyaXcxfhXaYcifgYad6mbkcbhzabhLinabazcdtfh8AcbhXinaCa8AaXc;a1jjbfydbcdtfydbgQfRbbhedndnaCaLaXfydbgKfRbbgYc99fcFeGcpe0mbaec99fcFeGc;:e6mekdnaYcufcFeGce0mba8JaKcdtfydbaQ9hmekdnaecufcFeGce0mba8KaQcdtfydbaK9hmekdnaYcv2aefc:G1jjbfRbbTmbaAaQcdtfydbaAaKcdtfydb0mekJbbacJbbacJbbjZaecFeGceSEaYceSEh80dna3a8AaXc;e1jjbfydbcdtfydbcx2fgeIdwa3aKcx2fgYIdwg8S:tg8Wa3aQcx2fgEIdwa8S:tgRaRNaEIdbaYIdbg8X:tg8Ra8RNaEIdlaYIdlg8V:tg8Ua8UNMMgINa8WaRNaeIdba8X:tg81a8RNa8UaeIdla8V:tg8ZNMMg8YaRN:tg8Wa8WNa81aINa8Ya8RN:tgRaRNa8ZaINa8Ya8UN:tg8Ra8RNMM:rg8UJbbbb9ETmba8Wa8U:vh8Wa8Ra8U:vh8RaRa8U:vhRkaqaAaKcdtfydbc8S2fgeaRa80aI:rNg8UaRNNg8YaeIdbMUdbaea8Ra8Ua8RNg80Ng81aeIdlMUdlaea8Wa8Ua8WNgINg8ZaeIdwMUdwaea80aRNg80aeIdxMUdxaeaIaRNgBaeIdzMUdzaeaIa8RNg83aeIdCMUdCaeaRa8Ua8Wa8SNaRa8XNa8Va8RNMM:mg8SNgINgRaeIdKMUdKaea8RaINg8RaeId3MUd3aea8WaINg8WaeIdaMUdaaeaIa8SNgIaeId8KMUd8Kaea8UaeIdyMUdyaqaAaQcdtfydbc8S2fgea8YaeIdbMUdbaea81aeIdlMUdlaea8ZaeIdwMUdwaea80aeIdxMUdxaeaBaeIdzMUdzaea83aeIdCMUdCaeaRaeIdKMUdKaea8RaeId3MUd3aea8WaeIdaMUdaaeaIaeId8KMUd8Kaea8UaeIdyMUdykaXclfgXcx9hmbkaLcxfhLazcifgzad6mbka8LTmbcbhLinJbbbbh8Xa3abaLcdtfgeclfydbgEcx2fgXIdwa3aeydbgzcx2fgQIdwg8Z:tg8Ra8RNaXIdbaQIdbgB:tg8Wa8WNaXIdlaQIdlg83:tg8Ua8UNMMg80a3aecwfydbgHcx2fgeIdwa8Z:tgINa8Ra8RaINa8WaeIdbaB:tg8SNa8UaeIdla83:tg8VNMMgRN:tJbbbbJbbjZa80aIaINa8Sa8SNa8Va8VNMMg81NaRaRN:tg8Y:va8YJbbbb9BEg8YNhUa81a8RNaIaRN:ta8YNh85a80a8VNa8UaRN:ta8YNh86a81a8UNa8VaRN:ta8YNh87a80a8SNa8WaRN:ta8YNh88a81a8WNa8SaRN:ta8YNh89a8Wa8VNa8Sa8UN:tgRaRNa8UaINa8Va8RN:tgRaRNa8Ra8SNaIa8WN:tgRaRNMM:rJbbbZNhRagaza8L2gwcdtfhXagaHa8L2g8NcdtfhQagaEa8L2g5cdtfhKa8Z:mh8:a83:mhZaB:mhncbhYa8Lh8AJbbbbh8VJbbbbh8YJbbbbh80Jbbbbh81Jbbbbh8ZJbbbbhBJbbbbh83JbbbbhcJbbbbh9cinasc;WbfaYfgecwfaRa85aKIdbaXIdbgI:tg8UNaUaQIdbaI:tg8SNMg8RNUdbaeclfaRa87a8UNa86a8SNMg8WNUdbaeaRa89a8UNa88a8SNMg8UNUdbaecxfaRa8:a8RNaZa8WNaIana8UNMMMgINUdbaRa8Ra8WNNa81Mh81aRa8Ra8UNNa8ZMh8ZaRa8Wa8UNNaBMhBaRaIaINNa8XMh8XaRa8RaINNa8VMh8VaRa8WaINNa8YMh8YaRa8UaINNa80Mh80aRa8Ra8RNNa83Mh83aRa8Wa8WNNacMhcaRa8Ua8UNNa9cMh9caXclfhXaKclfhKaQclfhQaYczfhYa8Acufg8Ambkavazc8S2fgea9caeIdbMUdbaeacaeIdlMUdlaea83aeIdwMUdwaeaBaeIdxMUdxaea8ZaeIdzMUdzaea81aeIdCMUdCaea80aeIdKMUdKaea8YaeId3MUd3aea8VaeIdaMUdaaea8XaeId8KMUd8KaeaRaeIdyMUdyavaEc8S2fgea9caeIdbMUdbaeacaeIdlMUdlaea83aeIdwMUdwaeaBaeIdxMUdxaea8ZaeIdzMUdzaea81aeIdCMUdCaea80aeIdKMUdKaea8YaeId3MUd3aea8VaeIdaMUdaaea8XaeId8KMUd8KaeaRaeIdyMUdyavaHc8S2fgea9caeIdbMUdbaeacaeIdlMUdlaea83aeIdwMUdwaeaBaeIdxMUdxaea8ZaeIdzMUdzaea81aeIdCMUdCaea80aeIdKMUdKaea8YaeId3MUd3aea8VaeIdaMUdaaea8XaeId8KMUd8KaeaRaeIdyMUdyaiawcltfh8AcbhXa8LhKina8AaXfgeasc;WbfaXfgQIdbaeIdbMUdbaeclfgYaQclfIdbaYIdbMUdbaecwfgYaQcwfIdbaYIdbMUdbaecxfgeaQcxfIdbaeIdbMUdbaXczfhXaKcufgKmbkaia5cltfh8AcbhXa8LhKina8AaXfgeasc;WbfaXfgQIdbaeIdbMUdbaeclfgYaQclfIdbaYIdbMUdbaecwfgYaQcwfIdbaYIdbMUdbaecxfgeaQcxfIdbaeIdbMUdbaXczfhXaKcufgKmbkaia8Ncltfh8AcbhXa8LhKina8AaXfgeasc;WbfaXfgQIdbaeIdbMUdbaeclfgYaQclfIdbaYIdbMUdbaecwfgYaQcwfIdbaYIdbMUdbaecxfgeaQcxfIdbaeIdbMUdbaXczfhXaKcufgKmbkaLcifgLad6mbkkcbhQdndnamcwGgJmbJbbbbh8Vcbh9ecbhocbhhxekcbh9ea8Fcbyd:m:jjjbHjjjjbbhhascxfasyd2gecdtfahBdbasaecefgXBd2ascxfaXcdtfcuahalabadaAz:fjjjbgKcltaKcjjjjiGEcbyd:m:jjjbHjjjjbbgoBdbasaecdfBd2aoaKaha3alz:gjjjbJFFuuh8VaKTmbaoheaKhXinaeIdbgRa8Va8VaR9EEh8VaeclfheaXcufgXmbkaKh9ekasydlhTdnalTmbaTclfheaTydbhKaChXalhYcbhQincbaeydbg8AaK9RaXRbbcpeGEaQfhQaXcefhXaeclfhea8AhKaYcufgYmbkaQce4hQkcuadaQ9RcifgScx2aSc;v:Q;v:Qe0Ecbyd:m:jjjbHjjjjbbhDascxfasyd2g9hcdtfaDBdbasa9hcefgeBd2ascxfaecdtfcuaScdtaScFFFFi0Ecbyd:m:jjjbHjjjjbbgrBdbasa9hcdfgeBd2ascxfaecdtfa8Fcbyd:m:jjjbHjjjjbbgyBdbasa9hcifgeBd2ascxfaecdtfalcbyd:m:jjjbHjjjjbbg9iBdbasa9hclfg6Bd2axaxNa8PJbbjZamclGEgUaUN:vh9cJbbbbhcdnadak9nmbdnaSci6mba8Lclth9kaDcwfh0Jbbbbh83JbbbbhcinasclfabadalaAz:cjjjbabhzcbh8Ecbh8Finaba8FcdtfhHcbheindnaAazaefydbgQcdtgEfydbgYaAaHaec;q1jjbfydbcdtfydbgXcdtgwfydbg8ASmbaCaXfRbbgLcv2aCaQfRbbgKfc;G1jjbfRbbg5aKcv2aLfg8Nc;G1jjbfRbbg8MVcFeGTmbdna8AaY9nmba8Nc:G1jjbfRbbcFeGmekaKcufhYdnaKaL9hmbaYcFeGce0mba8JaEfydbaX9hmekdndnaKclSmbaLcl9hmekdnaYcFeGce0mba8JaEfydbaX9hmdkaLcufcFeGce0mba8KawfydbaQ9hmekaDa8Ecx2fgKaXaQa8McFeGgYEBdlaKaQaXaYEBdbaKaYa5Gcb9hBdwa8Ecefh8Ekaeclfgecx9hmbkdna8Fcifg8Fad9pmbazcxfhza8EcifaS9nmekka8ETmdcbhLinaqaAaDaLcx2fgKydbgYcdtgzfydbc8S2fgeIdwa3aKydlg8Acx2fgXIdwg8WNaeIdzaXIdbg8UNaeIdaMgRaRMMa8WNaeIdlaXIdlgINaeIdCa8WNaeId3MgRaRMMaINaeIdba8UNaeIdxaINaeIdKMgRaRMMa8UNaeId8KMMM:lhRJbbbbJbbjZaeIdyg8R:va8RJbbbb9BEh8RdndnaKydwgEmbJFFuuh8YxekJbbbbJbbjZaqaAa8Acdtfydbc8S2fgeIdyg8S:va8SJbbbb9BEaeIdwa3aYcx2fgXIdwg8SNaeIdzaXIdbg8XNaeIdaMg8Ya8YMMa8SNaeIdlaXIdlg8YNaeIdCa8SNaeId3Mg8Sa8SMMa8YNaeIdba8XNaeIdxa8YNaeIdKMg8Sa8SMMa8XNaeId8KMMM:lNh8Yka8RaRNh80dna8LTmbavaYc8S2fgQIdwa8WNaQIdza8UNaQIdaMgRaRMMa8WNaQIdlaINaQIdCa8WNaQId3MgRaRMMaINaQIdba8UNaQIdxaINaQIdKMgRaRMMa8UNaQId8KMMMhRaga8Aa8L2gHcdtfhXaiaYa8L2gwcltfheaQIdyh8Sa8LhQinaXIdbg8Ra8Ra8SNaecxfIdba8WaecwfIdbNa8UaeIdbNaIaeclfIdbNMMMg8Ra8RM:tNaRMhRaXclfhXaeczfheaQcufgQmbkdndnaEmbJbbbbh8Rxekava8Ac8S2fgQIdwa3aYcx2fgeIdwg8UNaQIdzaeIdbgINaQIdaMg8Ra8RMMa8UNaQIdlaeIdlg8SNaQIdCa8UNaQId3Mg8Ra8RMMa8SNaQIdbaINaQIdxa8SNaQIdKMg8Ra8RMMaINaQId8KMMMh8RagawcdtfhXaiaHcltfheaQIdyh8Xa8LhQinaXIdbg8Wa8Wa8XNaecxfIdba8UaecwfIdbNaIaeIdbNa8SaeclfIdbNMMMg8Wa8WM:tNa8RMh8RaXclfhXaeczfheaQcufgQmbka8R:lh8Rka80aR:lMh80a8Ya8RMh8YaCaYfRbbcd9hmbdna8Ka8Ja8Jazfydba8ASEaaazfydbgHcdtfydbgzcu9hmbaaa8AcdtfydbhzkavaHc8S2fgQIdwa3azcx2fgeIdwg8WNaQIdzaeIdbg8UNaQIdaMgRaRMMa8WNaQIdlaeIdlgINaQIdCa8WNaQId3MgRaRMMaINaQIdba8UNaQIdxaINaQIdKMgRaRMMa8UNaQId8KMMMhRagaza8L2gwcdtfhXaiaHa8L2g8NcltfheaQIdyh8Sa8LhQinaXIdbg8Ra8Ra8SNaecxfIdba8WaecwfIdbNa8UaeIdbNaIaeclfIdbNMMMg8Ra8RM:tNaRMhRaXclfhXaeczfheaQcufgQmbkdndnaEmbJbbbbh8Rxekavazc8S2fgQIdwa3aHcx2fgeIdwg8UNaQIdzaeIdbgINaQIdaMg8Ra8RMMa8UNaQIdlaeIdlg8SNaQIdCa8UNaQId3Mg8Ra8RMMa8SNaQIdbaINaQIdxa8SNaQIdKMg8Ra8RMMaINaQId8KMMMh8Raga8NcdtfhXaiawcltfheaQIdyh8Xa8LhQinaXIdbg8Wa8Wa8XNaecxfIdba8UaecwfIdbNaIaeIdbNa8SaeclfIdbNMMMg8Wa8WM:tNa8RMh8RaXclfhXaeczfheaQcufgQmbka8R:lh8Rka80aR:lMh80a8Ya8RMh8YkaKa80a8Ya80a8Y9FgeEUdwaKa8AaYaeaETVgeEBdlaKaYa8AaeEBdbaLcefgLa8E9hmbkasc;Wbfcbcj;qbz:ojjjb8Aa0hea8EhXinasc;WbfaeydbcA4cF8FGgQcFAaQcFA6EcdtfgQaQydbcefBdbaecxfheaXcufgXmbkcbhecbhXinasc;WbfaefgQydbhKaQaXBdbaKaXfhXaeclfgecj;qb9hmbkcbhea0hXinasc;WbfaXydbcA4cF8FGgQcFAaQcFA6EcdtfgQaQydbgQcefBdbaraQcdtfaeBdbaXcxfhXa8Eaecefge9hmbkadak9RgQci9Uh9mdnalTmbcbheayhXinaXaeBdbaXclfhXalaecefge9hmbkkcbh9na9icbalz:ojjjbh8FaQcO9Uh9oa9mce4h9pasydwh9qcbh8Mcbh5dninaDara5cdtfydbcx2fg8NIdwgRa9c9Emea8Ma9m9pmeJFFuuh8Rdna9pa8E9pmbaDara9pcdtfydbcx2fIdwJbb;aZNh8RkdnaRa8R9ETmbaRac9ETmba8Ma9o0mdkdna8FaAa8NydlgHcdtg9rfydbgKfg9sRbba8FaAa8Nydbgzcdtg9tfydbgefg9uRbbVmbaCazfRbbh9vdnaTaecdtfgXclfydbgQaXydbgXSmbaQaX9RhYa3aKcx2fhLa3aecx2fhEa9qaXcitfhecbhXcehwdnindnayaeydbcdtfydbgQaKSmbayaeclfydbcdtfydbg8AaKSmbaQa8ASmba3a8Acx2fg8AIdba3aQcx2fgQIdbg8W:tgRaEIdlaQIdlg8U:tg8XNaEIdba8W:tg8Ya8AIdla8U:tg8RN:tgIaRaLIdla8U:tg80NaLIdba8W:tg81a8RN:tg8UNa8RaEIdwaQIdwg8S:tg8ZNa8Xa8AIdwa8S:tg8WN:tg8Xa8RaLIdwa8S:tgBNa80a8WN:tg8RNa8Wa8YNa8ZaRN:tg8Sa8Wa81NaBaRN:tgRNMMaIaINa8Xa8XNa8Sa8SNMMa8Ua8UNa8Ra8RNaRaRNMMN:rJbbj8:N9FmdkaecwfheaXcefgXaY6hwaYaX9hmbkkawceGTmba9pcefh9pxekdndndndna9vc9:fPdebdkazheinayaecdtgefaHBdbaaaefydbgeaz9hmbxikkdna8Ka8Ja8Ja9tfydbaHSEaaa9tfydbgzcdtfydbgecu9hmbaaa9rfydbhekaya9tfaHBdbaehHkayazcdtfaHBdbka9uce86bba9sce86bba8NIdwgRacacaR9DEhca9ncefh9ncecda9vceSEa8Mfh8Mka5cefg5a8E9hmbkka9nTmddnalTmbcbh8AcbhEindnayaEcdtgefydbgQaESmbaAaQcdtfydbhzdnaEaAaefydb9hgHmbaqazc8S2fgeaqaEc8S2fgXIdbaeIdbMUdbaeaXIdlaeIdlMUdlaeaXIdwaeIdwMUdwaeaXIdxaeIdxMUdxaeaXIdzaeIdzMUdzaeaXIdCaeIdCMUdCaeaXIdKaeIdKMUdKaeaXId3aeId3MUd3aeaXIdaaeIdaMUdaaeaXId8KaeId8KMUd8KaeaXIdyaeIdyMUdyka8LTmbavaQc8S2fgeavaEc8S2gwfgXIdbaeIdbMUdbaeaXIdlaeIdlMUdlaeaXIdwaeIdwMUdwaeaXIdxaeIdxMUdxaeaXIdzaeIdzMUdzaeaXIdCaeIdCMUdCaeaXIdKaeIdKMUdKaeaXId3aeId3MUd3aeaXIdaaeIdaMUdaaeaXId8KaeId8KMUd8KaeaXIdyaeIdyMUdya9kaQ2hLaihXa8LhKinaXaLfgeaXa8AfgQIdbaeIdbMUdbaeclfgYaQclfIdbaYIdbMUdbaecwfgYaQcwfIdbaYIdbMUdbaecxfgeaQcxfIdbaeIdbMUdbaXczfhXaKcufgKmbkaHmbJbbbbJbbjZaqawfgeIdygR:vaRJbbbb9BEaeIdwa3azcx2fgXIdwgRNaeIdzaXIdbg8RNaeIdaMg8Wa8WMMaRNaeIdlaXIdlg8WNaeIdCaRNaeId3MgRaRMMa8WNaeIdba8RNaeIdxa8WNaeIdKMgRaRMMa8RNaeId8KMMM:lNgRa83a83aR9DEh83ka8Aa9kfh8AaEcefgEal9hmbkcbhXa8JheindnaeydbgQcuSmbdnaXayaQcdtgKfydbgQ9hmbcuhQa8JaKfydbgKcuSmbayaKcdtfydbhQkaeaQBdbkaeclfhealaXcefgX9hmbkcbhXa8KheindnaeydbgQcuSmbdnaXayaQcdtgKfydbgQ9hmbcuhQa8KaKfydbgKcuSmbayaKcdtfydbhQkaeaQBdbkaeclfhealaXcefgX9hmbkka83aca8LEh83cbhKabhecbhYindnayaeydbcdtfydbgXayaeclfydbcdtfydbgQSmbaXayaecwfydbcdtfydbg8ASmbaQa8ASmbabaKcdtfgLaXBdbaLcwfa8ABdbaLclfaQBdbaKcifhKkaecxfheaYcifgYad6mbkdndnaJTmbaKak9nmba8Va839FTmbcbhdabhecbhXindnaoahaeydbgQcdtfydbcdtfIdba839ETmbabadcdtfgYaQBdbaYclfaeclfydbBdbaYcwfaecwfydbBdbadcifhdkaecxfheaXcifgXaK6mbkJFFuuh8Va9eTmeaohea9ehXJFFuuhRinaeIdbg8RaRaRa8R9EEg8WaRa8Ra839EgQEhRa8Wa8VaQEh8VaeclfheaXcufgXmbxdkkaKhdkadak0mbxdkkasclfabadalaAz:cjjjbkdndnadak0mbadhXxekdnaJmbadhXxekdna8Va9c9FmbadhXxekina8VJbb;aZNgRa9caRa9c9DEh8WJbbbbhRdna9eTmbaohea9ehAinaeIdbg8RaRa8Ra8W9FEaRa8RaR9EEhRaeclfheaAcufgAmbkkcbhXabhecbhAindnaoahaeydbgQcdtfydbcdtfIdba8W9ETmbabaXcdtfgKaQBdbaKclfaeclfydbBdbaKcwfaecwfydbBdbaXcifhXkaecxfheaAcifgAad6mbkJFFuuh8Vdna9eTmbaohea9ehAJFFuuh8RinaeIdbg8Ua8Ra8Ra8U9EEgIa8Ra8Ua8W9EgQEh8RaIa8VaQEh8VaeclfheaAcufgAmbkkdnaXad9hmbadhXxdkaRacacaR9DEhcaXak9nmeaXhda8Va9c9FmbkkdnamcjjjjlGTmbaOmbaXTmbcbh8AabheinaCaeydbgKfRbbc3thLaecwfgEydbhAdndna8JaKcdtgHfydbaeclfgzydbgQSmbcbhYa8KaQcdtfydbaK9hmekcjjjj94hYkaeaLaYVaKVBdbaCaQfRbbc3thLdndna8JaQcdtfydbaASmbcbhYa8KaAcdtfydbaQ9hmekcjjjj94hYkazaLaYVaQVBdbaCaAfRbbc3thYdndna8JaAcdtfydbaKSmbcbhQa8KaHfydbaA9hmekcjjjj94hQkaEaYaQVaAVBdbaecxfhea8Acifg8AaX6mbkkdnaOTmbaXTmbaXheinabaOabydbcdtfydbBdbabclfhbaecufgembkkdnaPTmbaPaUac:rNUdbka9hcdtascxffcxfhednina6Tmeaeydbcbyd1:jjjbH:bjjjbbaec98fhea6cufh6xbkkasc;W;qbf8KjjjjbaXk;Yieouabydlhvabydbclfcbaicdtz:ojjjbhoadci9UhrdnadTmbdnalTmbaehwadhDinaoalawydbcdtfydbcdtfgqaqydbcefBdbawclfhwaDcufgDmbxdkkaehwadhDinaoawydbcdtfgqaqydbcefBdbawclfhwaDcufgDmbkkdnaiTmbcbhDaohwinawydbhqawaDBdbawclfhwaqaDfhDaicufgimbkkdnadci6mbinaecwfydbhwaeclfydbhDaeydbhidnalTmbalawcdtfydbhwalaDcdtfydbhDalaicdtfydbhikavaoaicdtfgqydbcitfaDBdbavaqydbcitfawBdlaqaqydbcefBdbavaoaDcdtfgqydbcitfawBdbavaqydbcitfaiBdlaqaqydbcefBdbavaoawcdtfgwydbcitfaiBdbavawydbcitfaDBdlawawydbcefBdbaecxfhearcufgrmbkkabydbcbBdbk:todDue99aicd4aifhrcehwinawgDcethwaDar6mbkcuaDcdtgraDcFFFFi0Ecbyd:m:jjjbHjjjjbbhwaoaoyd9GgqcefBd9GaoaqcdtfawBdbawcFearz:ojjjbhkdnaiTmbalcd4hlaDcufhxcbhminamhDdnavTmbavamcdtfydbhDkcbadaDal2cdtfgDydlgwawcjjjj94SEgwcH4aw7c:F:b:DD2cbaDydbgwawcjjjj94SEgwcH4aw7c;D;O:B8J27cbaDydwgDaDcjjjj94SEgDcH4aD7c:3F;N8N27axGhwamcdthPdndndnavTmbakawcdtfgrydbgDcuSmeadavaPfydbal2cdtfgsIdbhzcehqinaqhrdnadavaDcdtfydbal2cdtfgqIdbaz9CmbaqIdlasIdl9CmbaqIdwasIdw9BmlkarcefhqakawarfaxGgwcdtfgrydbgDcu9hmbxdkkakawcdtfgrydbgDcuSmbadamal2cdtfgsIdbhzcehqinaqhrdnadaDal2cdtfgqIdbaz9CmbaqIdlasIdl9CmbaqIdwasIdw9BmikarcefhqakawarfaxGgwcdtfgrydbgDcu9hmbkkaramBdbamhDkabaPfaDBdbamcefgmai9hmbkkakcbyd1:jjjbH:bjjjbbaoaoyd9GcufBd9GdnaeTmbaiTmbcbhDaehwinawaDBdbawclfhwaiaDcefgD9hmbkcbhDaehwindnaDabydbgrSmbawaearcdtfgrydbBdbaraDBdbkawclfhwabclfhbaiaDcefgD9hmbkkk;Qodvuv998Jjjjjbca9Rgvczfcwfcbyd11jjbBdbavcb8Pdj1jjb83izavcwfcbydN1jjbBdbavcb8Pd:m1jjb83ibdnadTmbaicd4hodnabmbdnalTmbcbhrinaealarcdtfydbao2cdtfhwcbhiinavczfaifgDawaifIdbgqaDIdbgkakaq9EEUdbavaifgDaqaDIdbgkakaq9DEUdbaiclfgicx9hmbkarcefgrad9hmbxikkaocdthrcbhwincbhiinavczfaifgDaeaifIdbgqaDIdbgkakaq9EEUdbavaifgDaqaDIdbgkakaq9DEUdbaiclfgicx9hmbkaearfheawcefgwad9hmbxdkkdnalTmbcbhrinabarcx2fgiaealarcdtfydbao2cdtfgwIdbUdbaiawIdlUdlaiawIdwUdwcbhiinavczfaifgDawaifIdbgqaDIdbgkakaq9EEUdbavaifgDaqaDIdbgkakaq9DEUdbaiclfgicx9hmbkarcefgrad9hmbxdkkaocdthlcbhraehwinabarcx2fgiaearao2cdtfgDIdbUdbaiaDIdlUdlaiaDIdwUdwcbhiinavczfaifgDawaifIdbgqaDIdbgkakaq9EEUdbavaifgDaqaDIdbgkakaq9DEUdbaiclfgicx9hmbkawalfhwarcefgrad9hmbkkJbbbbavIdbavIdzgk:tgqaqJbbbb9DEgqavIdlavIdCgx:tgmamaq9DEgqavIdwavIdKgm:tgPaPaq9DEhPdnabTmbadTmbJbbbbJbbjZaP:vaPJbbbb9BEhqinabaqabIdbak:tNUdbabclfgvaqavIdbax:tNUdbabcwfgvaqavIdbam:tNUdbabcxfhbadcufgdmbkkaPk:ZlewudnaeTmbcbhvabhoinaoavBdbaoclfhoaeavcefgv9hmbkkdnaiTmbcbhrinadarcdtfhwcbhDinalawaDcdtgvc;a1jjbfydbcdtfydbcdtfydbhodnabalawavfydbcdtfydbgqcdtfgkydbgvaqSmbinakabavgqcdtfgxydbgvBdbaxhkaqav9hmbkkdnabaocdtfgkydbgvaoSmbinakabavgocdtfgxydbgvBdbaxhkaoav9hmbkkdnaqaoSmbabaqaoaqao0Ecdtfaqaoaqao6EBdbkaDcefgDci9hmbkarcifgrai6mbkkdnaembcbskcbhxindnalaxcdtgvfydbax9hmbaxhodnabavfgDydbgvaxSmbaDhqinaqabavgocdtfgkydbgvBdbakhqaoav9hmbkkaDaoBdbkaxcefgxae9hmbkcbhvabhocbhkindndnavalydbgq9hmbdnavaoydbgq9hmbaoakBdbakcefhkxdkaoabaqcdtfydbBdbxekaoabaqcdtfydbBdbkaoclfhoalclfhlaeavcefgv9hmbkakk;Jiilud99duabcbaecltz:ojjjbhvdnalTmbadhoaihralhwinarcwfIdbhDarclfIdbhqavaoydbcltfgkarIdbakIdbMUdbakclfgxaqaxIdbMUdbakcwfgxaDaxIdbMUdbakcxfgkakIdbJbbjZMUdbaoclfhoarcxfhrawcufgwmbkkdnaeTmbavhraehkinarcxfgoIdbhDaocbBdbararIdbJbbbbJbbjZaD:vaDJbbbb9BEgDNUdbarclfgoaDaoIdbNUdbarcwfgoaDaoIdbNUdbarczfhrakcufgkmbkkdnalTmbinavadydbcltfgrcxfgkaicwfIdbarcwfIdb:tgDaDNaiIdbarIdb:tgDaDNaiclfIdbarclfIdb:tgDaDNMMgDakIdbgqaqaD9DEUdbadclfhdaicxfhialcufglmbkkdnaeTmbavcxfhrinabarIdbUdbarczfhrabclfhbaecufgembkkk8MbabaeadaialavcbcbcbcbcbaoarawaDz:bjjjbk8MbabaeadaialavaoarawaDaqakaxamaPz:bjjjbk:DCoDud99rue99iul998Jjjjjbc;Wb9Rgw8KjjjjbdndnarmbcbhDxekawcxfcbc;Kbz:ojjjb8Aawcuadcx2adc;v:Q;v:Qe0Ecbyd:m:jjjbHjjjjbbgqBdxawceBd2aqaeadaicbz:ejjjb8AawcuadcdtadcFFFFi0Egkcbyd:m:jjjbHjjjjbbgxBdzawcdBd2adcd4adfhmceheinaegicetheaiam6mbkcbhPawcuaicdtgsaicFFFFi0Ecbyd:m:jjjbHjjjjbbgzBdCawciBd2dndnar:ZgH:rJbbbZMgO:lJbbb9p9DTmbaO:Ohexekcjjjj94hekaicufhAc:bwhmcbhCadhXcbhQinaChLaeamgKcufaeaK9iEaPgDcefaeaD9kEhYdndnadTmbaYcuf:YhOaqhiaxheadhmindndnaiIdbaONJbbbZMg8A:lJbbb9p9DTmba8A:OhCxekcjjjj94hCkaCcCthCdndnaiclfIdbaONJbbbZMg8A:lJbbb9p9DTmba8A:OhExekcjjjj94hEkaEcqtaCVhCdndnaicwfIdbaONJbbbZMg8A:lJbbb9p9DTmba8A:OhExekcjjjj94hEkaeaCaEVBdbaicxfhiaeclfheamcufgmmbkazcFeasz:ojjjbh3cbh5cbhPindna3axaPcdtfydbgCcm4aC7c:v;t;h;Ev2gics4ai7aAGgmcdtfgEydbgecuSmbaeaCSmbcehiina3amaifaAGgmcdtfgEydbgecuSmeaicefhiaeaC9hmbkkaEaCBdba5aecuSfh5aPcefgPad9hmbxdkkazcFeasz:ojjjb8Acbh5kaDaYa5ar0giEhPaLa5aiEhCdna5arSmbaYaKaiEgmaP9Rcd9imbdndnaQcl0mbdnaX:ZgOaL:Zg8A:taY:Yg8EaD:Y:tg8Fa8EaK:Y:tgaa5:ZghaH:tNNNaOaH:taaNa8Aah:tNa8AaH:ta8FNahaO:tNM:va8EMJbbbZMgO:lJbbb9p9DTmbaO:Ohexdkcjjjj94hexekaPamfcd9Theka5aXaiEhXaQcefgQcs9hmekkdndnaCmbcihicbhDxekcbhiawakcbyd:m:jjjbHjjjjbbg5BdKawclBd2aPcuf:Yh8AdndnadTmbaqhiaxheadhmindndnaiIdba8ANJbbbZMgO:lJbbb9p9DTmbaO:OhCxekcjjjj94hCkaCcCthCdndnaiclfIdba8ANJbbbZMgO:lJbbb9p9DTmbaO:OhExekcjjjj94hEkaEcqtaCVhCdndnaicwfIdba8ANJbbbZMgO:lJbbb9p9DTmbaO:OhExekcjjjj94hEkaeaCaEVBdbaicxfhiaeclfheamcufgmmbkazcFeasz:ojjjbh3cbhDcbhYindndndna3axaYcdtgKfydbgCcm4aC7c:v;t;h;Ev2gics4ai7aAGgmcdtfgEydbgecuSmbcehiinaxaecdtgefydbaCSmdamaifheaicefhia3aeaAGgmcdtfgEydbgecu9hmbkkaEaYBdbaDhiaDcefhDxeka5aefydbhika5aKfaiBdbaYcefgYad9hmbkcuaDc32giaDc;j:KM;jb0EhexekazcFeasz:ojjjb8AcbhDcbhekawaecbyd:m:jjjbHjjjjbbgeBd3awcvBd2aecbaiz:ojjjbhEavcd4hKdnadTmbdnalTmbaKcdth3a5hCaqhealhmadhAinaEaCydbc32fgiaeIdbaiIdbMUdbaiaeclfIdbaiIdlMUdlaiaecwfIdbaiIdwMUdwaiamIdbaiIdxMUdxaiamclfIdbaiIdzMUdzaiamcwfIdbaiIdCMUdCaiaiIdKJbbjZMUdKaCclfhCaecxfheama3fhmaAcufgAmbxdkka5hmaqheadhCinaEamydbc32fgiaeIdbaiIdbMUdbaiaeclfIdbaiIdlMUdlaiaecwfIdbaiIdwMUdwaiaiIdxJbbbbMUdxaiaiIdzJbbbbMUdzaiaiIdCJbbbbMUdCaiaiIdKJbbjZMUdKamclfhmaecxfheaCcufgCmbkkdnaDTmbaEhiaDheinaiaiIdbJbbbbJbbjZaicKfIdbgO:vaOJbbbb9BEgONUdbaiclfgmaOamIdbNUdbaicwfgmaOamIdbNUdbaicxfgmaOamIdbNUdbaiczfgmaOamIdbNUdbaicCfgmaOamIdbNUdbaic3fhiaecufgembkkcbhCawcuaDcdtgYaDcFFFFi0Egicbyd:m:jjjbHjjjjbbgeBdaawcoBd2awaicbyd:m:jjjbHjjjjbbg3Bd8KaecFeaYz:ojjjbhxdnadTmbJbbjZJbbjZa8A:vaPceSEaoNgOaONh8AaKcdthPalheina8Aaec;81jjbalEgmIdwaEa5ydbgAc32fgiIdC:tgOaONamIdbaiIdx:tgOaONamIdlaiIdz:tgOaONMMNaqcwfIdbaiIdw:tgOaONaqIdbaiIdb:tgOaONaqclfIdbaiIdl:tgOaONMMMhOdndnaxaAcdtgifgmydbcuSmba3aifIdbaO9ETmekamaCBdba3aifaOUdbka5clfh5aqcxfhqaeaPfheadaCcefgC9hmbkkabaxaYz:njjjb8AcrhikaicdthiinaiTmeaic98fgiawcxffydbcbyd1:jjjbH:bjjjbbxbkkawc;Wbf8KjjjjbaDk:Ydidui99ducbhi8Jjjjjbca9Rglczfcwfcbyd11jjbBdbalcb8Pdj1jjb83izalcwfcbydN1jjbBdbalcb8Pd:m1jjb83ibdndnaembJbbjFhvJbbjFhoJbbjFhrxekadcd4cdthwincbhdinalczfadfgDabadfIdbgvaDIdbgoaoav9EEUdbaladfgDavaDIdbgoaoav9DEUdbadclfgdcx9hmbkabawfhbaicefgiae9hmbkalIdwalIdK:thralIdlalIdC:thoalIdbalIdz:thvkJbbbbavavJbbbb9DEgvaoaoav9DEgvararav9DEk9DeeuabcFeaicdtz:ojjjbhlcbhbdnadTmbindnalaeydbcdtfgiydbcu9hmbaiabBdbabcefhbkaeclfheadcufgdmbkkabk9teiucbcbyd:q:jjjbgeabcifc98GfgbBd:q:jjjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;teeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk:3eedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdxaialBdwaialBdlaialBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabk9teiucbcbyd:q:jjjbgeabcrfc94GfgbBd:q:jjjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik9:eiuZbhedndncbyd:q:jjjbgdaecztgi9nmbcuheadai9RcFFifcz4nbcuSmekadhekcbabae9Rcifc98Gcbyd:q:jjjbfgdBd:q:jjjbdnadZbcztge9nmbadae9RcFFifcz4nb8Akkk:Iedbcjwk1eFFuuFFuuFFuuFFuFFFuFFFuFbbbbbbbbeeebeebebbeeebebbbbbebebbbbbbbbbebbbdbbbbbbbebbbebbbdbbbbbbbbbbbeeeeebebbebbebebbbeebbbbbbbbbbbbbbbbbbbbbc1Dkxebbbdbbb:GNbb",e=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var s,r=WebAssembly.instantiate(n(t),{}).then(function(b){s=b.instance,s.exports.__wasm_call_ctors()});function n(b){for(var u=new Uint8Array(b.length),g=0;g<b.length;++g){var h=b.charCodeAt(g);u[g]=h>96?h-97:h>64?h-39:h+4}for(var m=0,g=0;g<b.length;++g)u[m++]=u[g]<60?e[u[g]]:(u[g]-60)*64+u[++g];return u.buffer.slice(0,m)}function a(b){if(!b)throw new Error("Assertion failed")}function i(b){return new Uint8Array(b.buffer,b.byteOffset,b.byteLength)}function o(b,u,g){var h=s.exports.sbrk,m=h(u.length*4),w=h(g*4),v=new Uint8Array(s.exports.memory.buffer),x=i(u);v.set(x,m);var T=b(w,m,u.length,g);v=new Uint8Array(s.exports.memory.buffer);var S=new Uint32Array(g);new Uint8Array(S.buffer).set(v.subarray(w,w+g*4)),x.set(v.subarray(m,m+u.length*4)),h(m-h(0));for(var A=0;A<u.length;++A)u[A]=S[u[A]];return[S,T]}function c(b){for(var u=0,g=0;g<b.length;++g){var h=b[g];u=u<h?h:u}return u}function l(b,u,g,h,m,w,v,x,T){var S=s.exports.sbrk,A=S(4),N=S(g*4),R=S(m*w),_=S(g*4),C=new Uint8Array(s.exports.memory.buffer);C.set(i(h),R),C.set(i(u),_);var I=b(N,_,g,R,m,w,v,x,T,A);C=new Uint8Array(s.exports.memory.buffer);var B=new Uint32Array(I);i(B).set(C.subarray(N,N+I*4));var P=new Float32Array(1);return i(P).set(C.subarray(A,A+4)),S(A-S(0)),[B,P[0]]}function d(b,u,g,h,m,w,v,x,T,S,A,N,R){var _=s.exports.sbrk,C=_(4),I=_(g*4),B=_(m*w),P=_(m*x),F=_(T.length*4),V=_(g*4),W=S?_(m):0,G=new Uint8Array(s.exports.memory.buffer);G.set(i(h),B),G.set(i(v),P),G.set(i(T),F),G.set(i(u),V),S&&G.set(i(S),W);var Z=b(I,V,g,B,m,w,P,x,F,T.length,W,A,N,R,C);G=new Uint8Array(s.exports.memory.buffer);var ne=new Uint32Array(Z);i(ne).set(G.subarray(I,I+Z*4));var Y=new Float32Array(1);return i(Y).set(G.subarray(C,C+4)),_(C-_(0)),[ne,Y[0]]}function f(b,u,g,h){var m=s.exports.sbrk,w=m(g*h),v=new Uint8Array(s.exports.memory.buffer);v.set(i(u),w);var x=b(w,g,h);return m(w-m(0)),x}function p(b,u,g,h,m,w,v,x){var T=s.exports.sbrk,S=T(x*4),A=T(g*h),N=T(g*w),R=new Uint8Array(s.exports.memory.buffer);R.set(i(u),A),m&&R.set(i(m),N);var _=b(S,A,g,h,N,w,v,x);R=new Uint8Array(s.exports.memory.buffer);var C=new Uint32Array(_);return i(C).set(R.subarray(S,S+_*4)),T(S-T(0)),C}var y={LockBorder:1,Sparse:2,ErrorAbsolute:4,Prune:8,_InternalDebug:1<<30};return{ready:r,supported:!0,compactMesh:function(b){a(b instanceof Uint32Array||b instanceof Int32Array||b instanceof Uint16Array||b instanceof Int16Array),a(b.length%3==0);var u=b.BYTES_PER_ELEMENT==4?b:new Uint32Array(b);return o(s.exports.meshopt_optimizeVertexFetchRemap,u,c(b)+1)},simplify:function(b,u,g,h,m,w){a(b instanceof Uint32Array||b instanceof Int32Array||b instanceof Uint16Array||b instanceof Int16Array),a(b.length%3==0),a(u instanceof Float32Array),a(u.length%g==0),a(g>=3),a(h>=0&&h<=b.length),a(h%3==0),a(m>=0);for(var v=0,x=0;x<(w?w.length:0);++x)a(w[x]in y),v|=y[w[x]];var T=b.BYTES_PER_ELEMENT==4?b:new Uint32Array(b),S=l(s.exports.meshopt_simplify,T,b.length,u,u.length/g,g*4,h,m,v);return S[0]=b instanceof Uint32Array?S[0]:new b.constructor(S[0]),S},simplifyWithAttributes:function(b,u,g,h,m,w,v,x,T,S){a(b instanceof Uint32Array||b instanceof Int32Array||b instanceof Uint16Array||b instanceof Int16Array),a(b.length%3==0),a(u instanceof Float32Array),a(u.length%g==0),a(g>=3),a(h instanceof Float32Array),a(h.length%m==0),a(m>=0),a(v==null||v instanceof Uint8Array),a(v==null||v.length==u.length/g),a(x>=0&&x<=b.length),a(x%3==0),a(T>=0),a(Array.isArray(w)),a(m>=w.length),a(w.length<=32);for(var A=0;A<w.length;++A)a(w[A]>=0);for(var N=0,A=0;A<(S?S.length:0);++A)a(S[A]in y),N|=y[S[A]];var R=b.BYTES_PER_ELEMENT==4?b:new Uint32Array(b),_=d(s.exports.meshopt_simplifyWithAttributes,R,b.length,u,u.length/g,g*4,h,m*4,new Float32Array(w),v?new Uint8Array(v):null,x,T,N);return _[0]=b instanceof Uint32Array?_[0]:new b.constructor(_[0]),_},getScale:function(b,u){return a(b instanceof Float32Array),a(b.length%u==0),a(u>=3),f(s.exports.meshopt_simplifyScale,b,b.length/u,u*4)},simplifyPoints:function(b,u,g,h,m,w){return a(b instanceof Float32Array),a(b.length%u==0),a(u>=3),a(g>=0&&g<=b.length/u),h?(a(h instanceof Float32Array),a(h.length%m==0),a(m>=3),a(b.length/u==h.length/m),p(s.exports.meshopt_simplifyPoints,b,b.length/u,u*4,h,m*4,w,g)):p(s.exports.meshopt_simplifyPoints,b,b.length/u,u*4,void 0,0,0,g)}}})();var TI=(function(){var t="b9H79TebbbeVx9Geueu9Geub9Gbb9Giuuueu9Gmuuuuuuuuuuu9999eu9Gvuuuuueu9Gwuuuuuuuub9Gxuuuuuuuuuuuueu9Gkuuuuuuuuuu99eu9Gouuuuuub9Gruuuuuuub9GluuuubiOHdilvorwDqqkbiibeilve9Weiiviebeoweuec;G:Odkr:Yewo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9I919P29K9nW79O2Wt79c9V919U9KbeX9TW79O9V9Wt9F9I919P29K9nW79O2Wt7bo39TW79O9V9Wt9F9J9V9T9W91tWJ2917tWV9c9V919U9K7br39TW79O9V9Wt9F9J9V9T9W91tW9nW79O2Wt9c9V919U9K7bDL9TW79O9V9Wt9F9V9Wt9P9T9P96W9nW79O2Wtbql79IV9RbkDwebcekdsPq;Q9BHdbkIbabaec9:fgefcufae9Ugeabci9Uadfcufad9Ugbaeab0Ek:w8KDPue99eux99dui99euo99iu8Jjjjjbc:WD9Rgm8KjjjjbdndnalmbcbhPxekamc:Cwfcbc;Kbz:njjjb8Adndnalcb9imbaoal9nmbamcuaocdtaocFFFFi0Egscbyd;y1jjbHjjjjbbgzBd:CwamceBd;8wamascbyd;y1jjbHjjjjbbgHBd:GwamcdBd;8wamcualcdtalcFFFFi0Ecbyd;y1jjbHjjjjbbgOBd:KwamciBd;8waihsalhAinazasydbcdtfcbBdbasclfhsaAcufgAmbkaihsalhAinazasydbcdtfgCaCydbcefBdbasclfhsaAcufgAmbkaihsalhCcbhXindnazasydbcdtgQfgAydbcb9imbaHaQfaXBdbaAaAydbgQcjjjj94VBdbaQaXfhXkasclfhsaCcufgCmbkalci9UhLdnalci6mbcbhsaihAinaAcwfydbhCaAclfydbhXaHaAydbcdtfgQaQydbgQcefBdbaOaQcdtfasBdbaHaXcdtfgXaXydbgXcefBdbaOaXcdtfasBdbaHaCcdtfgCaCydbgCcefBdbaOaCcdtfasBdbaAcxfhAaLascefgs9hmbkkaihsalhAindnazasydbcdtgCfgXydbgQcu9kmbaXaQcFFFFrGgQBdbaHaCfgCaCydbaQ9RBdbkasclfhsaAcufgAmbxdkkamcuaocdtgsaocFFFFi0EgAcbyd;y1jjbHjjjjbbgzBd:CwamceBd;8wamaAcbyd;y1jjbHjjjjbbgHBd:GwamcdBd;8wamcualcdtalcFFFFi0Ecbyd;y1jjbHjjjjbbgOBd:KwamciBd;8wazcbasz:njjjbhXalci9UhLaihsalhAinaXasydbcdtfgCaCydbcefBdbasclfhsaAcufgAmbkdnaoTmbcbhsaHhAaXhCaohQinaAasBdbaAclfhAaCydbasfhsaCclfhCaQcufgQmbkkdnalci6mbcbhsaihAinaAcwfydbhCaAclfydbhQaHaAydbcdtfgKaKydbgKcefBdbaOaKcdtfasBdbaHaQcdtfgQaQydbgQcefBdbaOaQcdtfasBdbaHaCcdtfgCaCydbgCcefBdbaOaCcdtfasBdbaAcxfhAaLascefgs9hmbkkaoTmbcbhsaohAinaHasfgCaCydbaXasfydb9RBdbasclfhsaAcufgAmbkkamaLcbyd;y1jjbHjjjjbbgsBd:OwamclBd;8wascbaLz:njjjbhYamcuaLcK2alcjjjjd0Ecbyd;y1jjbHjjjjbbg8ABd:SwamcvBd;8wJbbbbhEdnalci6g3mbarcd4hKaihAa8AhsaLhrJbbbbh5inavaAclfydbaK2cdtfgCIdlh8EavaAydbaK2cdtfgXIdlhEavaAcwfydbaK2cdtfgQIdlh8FaCIdwhaaXIdwhhaQIdwhgasaCIdbg8JaXIdbg8KMaQIdbg8LMJbbnn:vUdbasclfaXIdlaCIdlMaQIdlMJbbnn:vUdbaQIdwh8MaCIdwh8NaXIdwhyascxfa8EaE:tg8Eagah:tggNa8FaE:tg8Faaah:tgaN:tgEJbbbbJbbjZa8Ja8K:tg8Ja8FNa8La8K:tg8Ka8EN:tghahNaEaENaaa8KNaga8JN:tgEaENMM:rg8K:va8KJbbbb9BEg8ENUdbasczfaEa8ENUdbascCfaha8ENUdbascwfa8Maya8NMMJbbnn:vUdba5a8KMh5aAcxfhAascKfhsarcufgrmbka5aL:Z:vJbbbZNhEkamcuaLcdtalcFFFF970Ecbyd;y1jjbHjjjjbbgCBd:WwamcoBd;8waEaq:ZNhEdna3mbcbhsaChAinaAasBdbaAclfhAaLascefgs9hmbkkaE:rhhcuh8PamcuaLcltalcFFFFd0Ecbyd;y1jjbHjjjjbbgIBd:0wamcrBd;8wcbaIa8AaCaLz:djjjb8AJFFuuhyJFFuuh8RJFFuuh8Sdnalci6gXmbJFFuuh8Sa8AhsaLhAJFFuuh8RJFFuuhyinascwfIdbgEayayaE9EEhyasclfIdbgEa8Ra8RaE9EEh8RasIdbgEa8Sa8SaE9EEh8SascKfhsaAcufgAmbkkahJbbbZNhgamaocetgscuaocu9kEcbyd;y1jjbHjjjjbbgABd:4waAcFeasz:njjjbhCdnaXmbcbhAJFFuuhEa8Ahscuh8PinascwfIdbay:tghahNasIdba8S:tghahNasclfIdba8R:tghahNMM:rghaEa8PcuSahaE9DVgXEhEaAa8PaXEh8PascKfhsaLaAcefgA9hmbkkamczfcbcjwz:njjjb8Aamcwf9cb83ibam9cb83ibagaxNhRJbbjZak:th8Ncbh8UJbbbbh8VJbbbbh8WJbbbbh8XJbbbbh8YJbbbbh8ZJbbbbh80cbh81cbhPinJbbbbhEdna8UTmbJbbjZa8U:Z:vhEkJbbbbhhdna80a80Na8Ya8YNa8Za8ZNMMg8KJbbbb9BmbJbbjZa8K:r:vhhka8XaENh5a8WaENh8Fa8VaENhaa8PhQdndndndndna8UaPVTmbamydwgBTmea80ahNh8Ja8ZahNh8La8YahNh8Maeamydbcdtfh83cbh3JFFuuhEcvhXcuhQindnaza83a3cdtfydbcdtgsfydbgvTmbaOaHasfydbcdtfhAindndnaCaiaAydbgKcx2fgsclfydbgrcetf8Vebcs4aCasydbgLcetf8Vebcs4faCascwfydbglcetf8Vebcs4fgombcbhsxekcehsazaLcdtfydbgLceSmbcehsazarcdtfydbgrceSmbcehsazalcdtfydbglceSmbdnarcdSaLcdSfalcdSfcd6mbaocefhsxekaocdfhskdnasaX9kmba8AaKcK2fgLIdwa5:thhaLIdla8F:th8KaLIdbaa:th8EdndnakJbbbb9DTmba8E:lg8Ea8K:lg8Ka8Ea8K9EEg8Kah:lgha8Kah9EEag:vJbbjZMhhxekahahNa8Ea8ENa8Ka8KNMM:rag:va8NNJbbjZMJ9VO:d86JbbjZaLIdCa8JNaLIdxa8MNa8LaLIdzNMMakN:tghahJ9VO:d869DENhhkaKaQasaX6ahaE9DVgLEhQasaXaLEhXahaEaLEhEkaAclfhAavcufgvmbkka3cefg3aB9hmbkkaQcu9hmekama5Ud:ODama8FUd:KDamaaUd:GDamcuBd:qDamcFFF;7rBdjDaIcba8AaYamc:GDfakJbbbb9Damc:qDfamcjDfz:ejjjbamyd:qDhQdndnaxJbbbb9ETmba8UaD6mbaQcuSmeceh3amIdjDaR9EmixdkaQcu9hmekdna8UTmbdnamydlgza8Uci2fgsciGTmbadasfcba8Uazcu7fciGcefz:njjjb8AkabaPcltfgzam8Pib83dbazcwfamcwf8Pib83dbaPcefhPkc3hzinazc98Smvamc:Cwfazfydbcbyd;u1jjbH:bjjjbbazc98fhzxbkkcbh3a8Uaq9pmbamydwaCaiaQcx2fgsydbcetf8Vebcs4aCascwfydbcetf8Vebcs4faCasclfydbcetf8Vebcs4ffaw9nmekcbhscbhAdna81TmbcbhAamczfhXinamczfaAcdtfaXydbgLBdbaXclfhXaAaYaLfRbbTfhAa81cufg81mbkkamydwhlamydbhXam9cu83i:GDam9cu83i:ODam9cu83i:qDam9cu83i:yDaAc;8eaAclfc:bd6Eh81inamcjDfasfcFFF;7rBdbasclfgscz9hmbka81cdthBdnalTmbaeaXcdtfhocbhrindnazaoarcdtfydbcdtgsfydbgvTmbaOaHasfydbcdtfhAcuhLcuhsinazaiaAydbgKcx2fgXclfydbcdtfydbazaXydbcdtfydbfazaXcwfydbcdtfydbfgXasaXas6gXEhsaKaLaXEhLaAclfhAavcufgvmbkaLcuSmba8AaLcK2fgAIdway:tgEaENaAIdba8S:tgEaENaAIdla8R:tgEaENMM:rhEcbhAindndnasamc:qDfaAfgvydbgX6mbasaX9hmeaEamcjDfaAfIdb9FTmekavasBdbamc:GDfaAfaLBdbamcjDfaAfaEUdbxdkaAclfgAcz9hmbkkarcefgral9hmbkkamczfaBfhLcbhscbhAindnamc:GDfasfydbgXcuSmbaLaAcdtfaXBdbaAcefhAkasclfgscz9hmbkaAa81fg81TmbJFFuuhhcuhKamczfhsa81hvcuhLina8AasydbgXcK2fgAIdway:tgEaENaAIdba8S:tgEaENaAIdla8R:tgEaENMM:rhEdndnazaiaXcx2fgAclfydbcdtfydbazaAydbcdtfydbfazaAcwfydbcdtfydbfgAaL6mbaAaL9hmeaEah9DTmekaEhhaAhLaXhKkasclfhsavcufgvmbkaKcuSmbaKhQkdnamaiaQcx2fgrydbarclfydbarcwfydbaCabaeadaPawaqa3z:fjjjbTmbaPcefhPJbbbbh8VJbbbbh8WJbbbbh8XJbbbbh8YJbbbbh8ZJbbbbh80kcbhXinaOaHaraXcdtfydbcdtgAfydbcdtfgKhsazaAfgvydbgLhAdnaLTmbdninasydbaQSmeasclfhsaAcufgATmdxbkkasaKaLcdtfc98fydbBdbavavydbcufBdbkaXcefgXci9hmbka8AaQcK2fgsIdbhEasIdlhhasIdwh8KasIdxh8EasIdzh5asIdCh8FaYaQfce86bba80a8FMh80a8Za5Mh8Za8Ya8EMh8Ya8Xa8KMh8Xa8WahMh8Wa8VaEMh8Vamydxh8Uxbkkamc:WDf8KjjjjbaPk;Vvivuv99lu8Jjjjjbca9Rgv8Kjjjjbdndnalcw0mbaiydbhoaeabcitfgralcdtcufBdlaraoBdbdnalcd6mbaiclfhoalcufhwarcxfhrinaoydbhDarcuBdbarc98faDBdbarcwfhraoclfhoawcufgwmbkkalabfhrxekcbhDavczfcwfcbBdbav9cb83izavcwfcbBdbav9cb83ibJbbjZhqJbbjZhkinadaiaDcdtfydbcK2fhwcbhrinavczfarfgoawarfIdbgxaoIdbgm:tgPakNamMgmUdbavarfgoaPaxam:tNaoIdbMUdbarclfgrcx9hmbkJbbjZaqJbbjZMgq:vhkaDcefgDal9hmbkcbhoadcbcecdavIdlgxavIdwgm9GEgravIdbgPam9GEaraPax9GEgscdtgrfhzavczfarfIdbhxaihralhwinaiaocdtfgDydbhHaDarydbgOBdbaraHBdbarclfhraoazaOcK2fIdbax9Dfhoawcufgwmbkaeabcitfhrdndnaocv6mbaoalc98f6mekaraiydbBdbaralcdtcufBdlaiclfhoalcufhwarcxfhrinaoydbhDarcuBdbarc98faDBdbarcwfhraoclfhoawcufgwmbkalabfhrxekaraxUdbararydlc98GasVBdlabcefaeadaiaoz:djjjbhwararydlciGawabcu7fcdtVBdlawaeadaiaocdtfalao9Rz:djjjbhrkavcaf8Kjjjjbark:;idiud99dndnabaecitfgwydlgDciGgqciSmbinabcbaDcd4gDalaqcdtfIdbawIdb:tgkJbbbb9FEgwaecefgefadaialavaoarz:ejjjbak:larIdb9FTmdabawaD7aefgecitfgwydlgDciGgqci9hmbkkabaecitfgeclfhbdnavmbcuhwindnaiaeydbgDfRbbmbadaDcK2fgqIdwalIdw:tgkakNaqIdbalIdb:tgkakNaqIdlalIdl:tgkakNMM:rgkarIdb9DTmbarakUdbaoaDBdbkaecwfheawcefgwabydbcd46mbxdkkcuhwindnaiaeydbgDfRbbmbadaDcK2fgqIdbalIdb:t:lgkaqIdlalIdl:t:lgxakax9EEgkaqIdwalIdw:t:lgxakax9EEgkarIdb9DTmbarakUdbaoaDBdbkaecwfheawcefgwabydbcd46mbkkk;llevudnabydwgxaladcetfgm8Vebcs4alaecetfgP8Vebgscs4falaicetfgz8Vebcs4ffaD0abydxaq9pVakVgDce9hmbavawcltfgxab8Pdb83dbaxcwfabcwfgx8Pdb83dbdnaxydbgqTmbaoabydbcdtfhxaqhsinalaxydbcetfcFFi87ebaxclfhxascufgsmbkkdnabydxglci2gsabydlgxfgkciGTmbarakfcbalaxcu7fciGcefz:njjjb8Aabydxci2hsabydlhxabydwhqkab9cb83dwababydbaqfBdbabascifc98GaxfBdlaP8Vebhscbhxkdnascztcz91cu9kmbabaxcefBdwaPax87ebaoabydbcdtfaxcdtfaeBdbkdnam8Uebcu9kmbababydwgxcefBdwamax87ebaoabydbcdtfaxcdtfadBdbkdnaz8Uebcu9kmbababydwgxcefBdwazax87ebaoabydbcdtfaxcdtfaiBdbkarabydlfabydxci2faPRbb86bbarabydlfabydxci2fcefamRbb86bbarabydlfabydxci2fcdfazRbb86bbababydxcefBdxaDk8LbabaeadaialavaoarawaDaDaqJbbbbz:cjjjbk;Nkovud99euv99eul998Jjjjjbc:W;ae9Rgo8KjjjjbdndnadTmbavcd4hrcbhwcbhDindnaiaeclfydbar2cdtfgvIdbaiaeydbar2cdtfgqIdbgk:tgxaiaecwfydbar2cdtfgmIdlaqIdlgP:tgsNamIdbak:tgzavIdlaP:tgPN:tgkakNaPamIdwaqIdwgH:tgONasavIdwaH:tgHN:tgPaPNaHazNaOaxN:tgxaxNMM:rgsJbbbb9Bmbaoc:W:qefawcx2fgAakas:vUdwaAaxas:vUdlaAaPas:vUdbaoc8Wfawc8K2fgAaq8Pdb83dbaAav8Pdb83dxaAam8Pdb83dKaAcwfaqcwfydbBdbaAcCfavcwfydbBdbaAcafamcwfydbBdbawcefhwkaecxfheaDcifgDad6mbkab9cb83dbabcyf9cb83dbabcaf9cb83dbabcKf9cb83dbabczf9cb83dbabcwf9cb83dbawTmeaocbBd8Sao9cb83iKao9cb83izaoczfaoc8Wfawci2cxaoc8Sfcbcrz1jjjbaoIdKhCaoIdChXaoIdzhQao9cb83iwao9cb83ibaoaoc:W:qefawcxaoc8Sfcbciz1jjjbJbbjZhkaoIdwgPJbbbbJbbjZaPaPNaoIdbgPaPNaoIdlgsasNMM:rgx:vaxJbbbb9BEgzNhxasazNhsaPazNhzaoc:W:qefheawhvinaecwfIdbaxNaeIdbazNasaeclfIdbNMMgPakaPak9DEhkaecxfheavcufgvmbkabaCUdwabaXUdlabaQUdbabaoId3UdxdndnakJ;n;m;m899FmbJbbbbhPaoc:W:qefheaoc8WfhvinaCavcwfIdb:taecwfIdbgHNaQavIdb:taeIdbgONaXavclfIdb:taeclfIdbgLNMMaxaHNazaONasaLNMM:vgHaPaHaP9EEhPavc8KfhvaecxfheawcufgwmbkabaxUd8KabasUdaabazUd3abaCaxaPN:tUdKabaXasaPN:tUdCabaQazaPN:tUdzabJbbjZakakN:t:rgkUdydndnaxJbbj:;axJbbj:;9GEgPJbbjZaPJbbjZ9FEJbb;:9cNJbbbZJbbb:;axJbbbb9GEMgP:lJbbb9p9DTmbaP:Ohexekcjjjj94hekabae86b8UdndnasJbbj:;asJbbj:;9GEgPJbbjZaPJbbjZ9FEJbb;:9cNJbbbZJbbb:;asJbbbb9GEMgP:lJbbb9p9DTmbaP:Ohvxekcjjjj94hvkabav86bRdndnazJbbj:;azJbbj:;9GEgPJbbjZaPJbbjZ9FEJbb;:9cNJbbbZJbbb:;azJbbbb9GEMgP:lJbbb9p9DTmbaP:Ohqxekcjjjj94hqkabaq86b8SdndnaecKtcK91:YJbb;:9c:vax:t:lavcKtcK91:YJbb;:9c:vas:t:laqcKtcK91:YJbb;:9c:vaz:t:lakMMMJbb;:9cNJbbjZMgk:lJbbb9p9DTmbak:Ohexekcjjjj94hekaecFbaecFb9iEhexekabcjjj;8iBdycFbhekabae86b8Vxekab9cb83dbabcyf9cb83dbabcaf9cb83dbabcKf9cb83dbabczf9cb83dbabcwf9cb83dbkaoc:W;aef8Kjjjjbk;Iwwvul99iud99eue99eul998Jjjjjbcje9Rgr8Kjjjjbavcd4hwaicd4hDdndnaoTmbarc;abfcbaocdtgvz:njjjb8Aarc;Gbfcbavz:njjjb8AarhvarcafhiaohqinavcFFF97BdbaicFFF;7rBdbaiclfhiavclfhvaqcufgqmbkdnadTmbcbhkinaeakaD2cdtfgvIdwhxavIdlhmavIdbhPalakaw2cdtfIdbhsarc;abfhzarhiarc;GbfhHarcafhqcj1jjbhvaohOinasavcwfIdbaxNavIdbaPNavclfIdbamNMMgAMhCakhXdnaAas:tgAaqIdbgQ9DgLmbaHydbhXkaHaXBdbakhXdnaCaiIdbgK9EmbazydbhXaKhCkazaXBdbaiaCUdbaqaAaQaLEUdbavcxfhvaqclfhqaHclfhHaiclfhiazclfhzaOcufgOmbkakcefgkad9hmbkkadThkJbbbbhCcbhXarc;abfhvarc;Gbfhicbhqinalavydbgzaw2cdtfIdbalaiydbgHaw2cdtfIdbaeazaD2cdtfgzIdwaeaHaD2cdtfgHIdw:tgsasNazIdbaHIdb:tgsasNazIdlaHIdl:tgsasNMM:rMMgsaCasaC9EgzEhCaqaXazEhXaiclfhiavclfhvaoaqcefgq9hmbkaCJbbbZNhKxekadThkcbhXJbbbbhKkJbbbbhCdnaearc;abfaXcdtgifydbgqaD2cdtfgvIdwaearc;GbfaifydbgzaD2cdtfgiIdwgm:tgsasNavIdbaiIdbgY:tgAaANavIdlaiIdlgP:tgQaQNMM:rgxJbbbb9ETmbaxalaqaw2cdtfIdbMalazaw2cdtfIdb:taxaxM:vhCkasaCNamMhmaQaCNaPMhPaAaCNaYMhYdnakmbaDcdthvawcdthiindnalIdbg8AaecwfIdbam:tgCaCNaeIdbaY:tgsasNaeclfIdbaP:tgAaANMM:rgQMgEaK9ETmbJbbbbhxdnaQJbbbb9ETmbaEaK:taQaQM:vhxkaxaCNamMhmaxaANaPMhPaxasNaYMhYa8AaKaQMMJbbbZNhKkaeavfhealaifhladcufgdmbkkabaKUdxabamUdwabaPUdlabaYUdbarcjef8Kjjjjbkjeeiu8Jjjjjbcj8W9Rgr8Kjjjjbaici2hwdnaiTmbawceawce0EhDarhiinaiaeadRbbcdtfydbBdbadcefhdaiclfhiaDcufgDmbkkabarawaladaoz:hjjjbarcj8Wf8Kjjjjbk:3lequ8JjjjjbcjP9Rgl8Kjjjjbcbhvalcjxfcbaiz:njjjb8AdndnadTmbcjehoaehrincuhwarhDcuhqavhkdninawakaoalcjxfaDcefRbbfRbb9RcFeGci6aoalcjxfaDRbbfRbb9RcFeGci6faoalcjxfaDcdfRbbfRbb9RcFeGci6fgxaq9mgmEhwdnammbaxce0mdkaxaqaxaq9kEhqaDcifhDadakcefgk9hmbkkaeawci2fgDcdfRbbhqaDcefRbbhxaDRbbhkaeavci2fgDcifaDawav9Rci2z:qjjjb8Aakalcjxffaocefgo86bbaxalcjxffao86bbaDcdfaq86bbaDcefax86bbaDak86bbaqalcjxffao86bbarcifhravcefgvad9hmbkalcFeaicetz:njjjbhoadci2gDceaDce0EhqcbhxindnaoaeRbbgkcetfgw8UebgDcu9kmbawax87ebaocjlfaxcdtfabakcdtfydbBdbaxhDaxcefhxkaeaD86bbaecefheaqcufgqmbkaxcdthDxekcbhDkabalcjlfaDz:mjjjb8AalcjPf8Kjjjjbk9teiucbcbyd;C1jjbgeabcifc98GfgbBd;C1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;teeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk:3eedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdxaialBdwaialBdlaialBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabk9teiucbcbyd;C1jjbgeabcrfc94GfgbBd;C1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik9:eiuZbhedndncbyd;C1jjbgdaecztgi9nmbcuheadai9RcFFifcz4nbcuSmekadhekcbabae9Rcifc98Gcbyd;C1jjbfgdBd;C1jjbdnadZbcztge9nmbadae9RcFFifcz4nb8Akk:;Deludndndnadch9pmbabaeSmdaeabadfgi9Rcbadcet9R0mekabaead;8qbbxekaeab7ciGhldndndnabae9pmbdnalTmbadhvabhixikdnabciGmbadhvabhixdkadTmiabaeRbb86bbadcufhvdnabcefgiciGmbaecefhexdkavTmiabaeRbe86beadc9:fhvdnabcdfgiciGmbaecdfhexdkavTmiabaeRbd86bdadc99fhvdnabcifgiciGmbaecifhexdkavTmiabaeRbi86biabclfhiaeclfheadc98fhvxekdnalmbdnaiciGTmbadTmlabadcufgifglaeaifRbb86bbdnalciGmbaihdxekaiTmlabadc9:fgifglaeaifRbb86bbdnalciGmbaihdxekaiTmlabadc99fgifglaeaifRbb86bbdnalciGmbaihdxekaiTmlabadc98fgdfaeadfRbb86bbkadcl6mbdnadc98fgocd4cefciGgiTmbaec98fhlabc98fhvinavadfaladfydbBdbadc98fhdaicufgimbkkaocx6mbaec9Wfhvabc9WfhoinaoadfgicxfavadfglcxfydbBdbaicwfalcwfydbBdbaiclfalclfydbBdbaialydbBdbadc9Wfgdci0mbkkadTmdadhidnadciGglTmbaecufhvabcufhoadhiinaoaifavaifRbb86bbaicufhialcufglmbkkadcl6mdaec98fhlabc98fhvinavaifgecifalaifgdcifRbb86bbaecdfadcdfRbb86bbaecefadcefRbb86bbaeadRbb86bbaic98fgimbxikkavcl6mbdnavc98fglcd4cefcrGgdTmbavadcdt9RhvinaiaeydbBdbaeclfheaiclfhiadcufgdmbkkalc36mbinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaiaeydzBdzaiaeydCBdCaiaeydKBdKaiaeyd3Bd3aecafheaicafhiavc9Gfgvci0mbkkavTmbdndnavcrGgdmbavhlxekavc94GhlinaiaeRbb86bbaicefhiaecefheadcufgdmbkkavcw6mbinaiaeRbb86bbaiaeRbe86beaiaeRbd86bdaiaeRbi86biaiaeRbl86blaiaeRbv86bvaiaeRbo86boaiaeRbr86braicwfhiaecwfhealc94fglmbkkabkk9Tdbcjwk9ubbjZbbbbbbbbbbbbbbjZbbbbbbbbbbbbbbjZ86;nAZ86;nAZ86;nAZ86;nA:;86;nAZ86;nAZ86;nAZ86;nA:;86;nAZ86;nAZ86;nAZ86;nA:;bc;uwkxebbbdbbb9GNbb",e=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var s,r=WebAssembly.instantiate(n(t),{}).then(function(b){s=b.instance,s.exports.__wasm_call_ctors()});function n(b){for(var u=new Uint8Array(b.length),g=0;g<b.length;++g){var h=b.charCodeAt(g);u[g]=h>96?h-97:h>64?h-39:h+4}for(var m=0,g=0;g<b.length;++g)u[m++]=u[g]<60?e[u[g]]:(u[g]-60)*64+u[++g];return u.buffer.slice(0,m)}function a(b){if(!b)throw new Error("Assertion failed")}function i(b){return new Uint8Array(b.buffer,b.byteOffset,b.byteLength)}var o=48,c=16;function l(b,u){var g=b.meshlets[u*4+0],h=b.meshlets[u*4+1],m=b.meshlets[u*4+2],w=b.meshlets[u*4+3];return{vertices:b.vertices.subarray(g,g+m),triangles:b.triangles.subarray(h,h+w*3)}}function d(b,u,g,h,m,w,v){var x=s.exports.sbrk,T=s.exports.meshopt_buildMeshletsBound(b.length,m,w),S=x(T*c),A=x(T*m*4),N=x(T*w*3),R=x(b.byteLength),_=x(u.byteLength),C=new Uint8Array(s.exports.memory.buffer);C.set(i(b),R),C.set(i(u),_);var I=s.exports.meshopt_buildMeshlets(S,A,N,R,b.length,_,g,h,m,w,v);C=new Uint8Array(s.exports.memory.buffer);for(var B=C.subarray(S,S+I*c),P=new Uint32Array(B.buffer,B.byteOffset,B.byteLength/4).slice(),F=0;F<I;++F){var V=P[F*4+0],W=P[F*4+1],g=P[F*4+2],G=P[F*4+3];s.exports.meshopt_optimizeMeshlet(A+V*4,N+W,G,g)}var Z=P[(I-1)*4+0],ne=P[(I-1)*4+1],Y=P[(I-1)*4+2],ee=P[(I-1)*4+3],ie=Z+Y,he=ne+(ee*3+3&-4),le={meshlets:P,vertices:new Uint32Array(C.buffer,A,ie).slice(),triangles:new Uint8Array(C.buffer,N,he*3).slice(),meshletCount:I};return x(S-x(0)),le}function f(b){var u=new Float32Array(s.exports.memory.buffer,b,o/4);return{centerX:u[0],centerY:u[1],centerZ:u[2],radius:u[3],coneApexX:u[4],coneApexY:u[5],coneApexZ:u[6],coneAxisX:u[7],coneAxisY:u[8],coneAxisZ:u[9],coneCutoff:u[10]}}function p(b,u,g,h){var m=s.exports.sbrk,w=[],v=m(u.byteLength),x=m(b.vertices.byteLength),T=m(b.triangles.byteLength),S=m(o),A=new Uint8Array(s.exports.memory.buffer);A.set(i(u),v),A.set(i(b.vertices),x),A.set(i(b.triangles),T);for(var N=0;N<b.meshletCount;++N){var R=b.meshlets[N*4+0],_=b.meshlets[N*4+0+1],C=b.meshlets[N*4+0+3];s.exports.meshopt_computeMeshletBounds(S,x+R*4,T+_,C,v,g,h),w.push(f(S))}return m(v-m(0)),w}function y(b,u,g,h){var m=s.exports.sbrk,w=m(o),v=m(b.byteLength),x=m(u.byteLength),T=new Uint8Array(s.exports.memory.buffer);T.set(i(b),v),T.set(i(u),x),s.exports.meshopt_computeClusterBounds(w,v,b.length,x,g,h);var S=f(w);return m(w-m(0)),S}return{ready:r,supported:!0,buildMeshlets:function(b,u,g,h,m,w){a(b.length%3==0),a(u instanceof Float32Array),a(u.length%g==0),a(g>=3),a(h<=256||h>0),a(m<=512),a(m%4==0),w=w||0;var v=b.BYTES_PER_ELEMENT==4?b:new Uint32Array(b);return d(v,u,u.length/g,g*4,h,m,w)},computeClusterBounds:function(b,u,g){a(b.length%3==0),a(b.length/3<=512),a(u instanceof Float32Array),a(u.length%g==0),a(g>=3);var h=b.BYTES_PER_ELEMENT==4?b:new Uint32Array(b);return y(h,u,u.length/g,g*4)},computeMeshletBounds:function(b,u,g){return a(b.meshletCount!=0),a(u instanceof Float32Array),a(u.length%g==0),a(g>=3),p(b,u,u.length/g,g*4)},extractMeshlet:function(b,u){return a(u>=0&&u<b.meshletCount),l(b,u)}}})();var Zv=new Map([[5123,Uint16Array],[5125,Uint32Array],[5126,Float32Array]]),ex={SCALAR:1,VEC3:3},tx=new Set(["POSITION","NORMAL"]);function Lu(t){let e=sx(t);if(!e)return null;let{json:s,bin:r}=e;if(s.extensionsUsed?.length||s.extensionsRequired?.length||(s.buffers||[]).length>1||s.buffers?.[0]?.uri||(s.nodes||[]).some(d=>d.matrix||d.skin!==void 0||d.weights))return null;let n=(s.accessors||[]).map(d=>rx(s,r,d));if(n.includes(null))return null;let a=(s.materials||[]).map(nx),i=new Map,o=[];for(let d of s.meshes||[]){let f=[];for(let p of d.primitives){let{attributes:y,indices:b,material:u,mode:g=4,targets:h}=p;if(g!==4||h||Object.keys(y).some(w=>!tx.has(w)))return null;let m=`${y.POSITION},${y.NORMAL},${b},${u}`;i.has(m)||i.set(m,{getAttribute:w=>n[y[w]]||null,getIndices:()=>n[b]||null,getMaterial:()=>a[u]||null}),f.push(i.get(m))}o.push({listPrimitives:()=>f})}let c=(d,f)=>{let p=s.nodes[d],y=ax(p),b=f?ix(f,y):y;return{getName:()=>p.name||"",getMesh:()=>o[p.mesh]||null,getWorldMatrix:()=>b,listChildren:()=>(p.children||[]).map(u=>c(u,b))}},l=(s.scenes||[]).map(d=>({listChildren:()=>(d.nodes||[]).map(f=>c(f,null))}));return{getRoot:()=>({listScenes:()=>l})}}function sx(t){let e=new DataView(t.buffer,t.byteOffset,t.byteLength);if(t.byteLength<20||e.getUint32(0,!0)!==1179937895||e.getUint32(4,!0)!==2)return null;let s=null,r=null;for(let n=12;n+8<=t.byteLength;){let a=e.getUint32(n,!0),i=e.getUint32(n+4,!0),o=t.subarray(n+8,n+8+a);if(o.byteLength!==a)return null;i===1313821514?s??=JSON.parse(new TextDecoder().decode(o)):i===5130562&&(r??=o),n+=8+a}return s&&{json:s,bin:r}}function rx(t,e,s){let r=Zv.get(s.componentType),n=ex[s.type],a=t.bufferViews?.[s.bufferView];if(!r||!n||!a||!e||s.sparse||s.normalized)return null;let i=n*r.BYTES_PER_ELEMENT;if(a.byteStride&&a.byteStride!==i)return null;let o=(a.byteOffset||0)+(s.byteOffset||0);if(o+s.count*i>e.byteLength)return null;let c=null;return{getCount:()=>s.count,getNormalized:()=>!1,getArray:()=>c??=new r(e.slice(o,o+s.count*i).buffer)}}function nx(t){let e=t.pbrMetallicRoughness||{};return{getName:()=>t.name||"",getBaseColorFactor:()=>e.baseColorFactor||[1,1,1,1],getMetallicFactor:()=>e.metallicFactor??1,getRoughnessFactor:()=>e.roughnessFactor??1,getEmissiveFactor:()=>t.emissiveFactor||[0,0,0]}}function ax({translation:[t,e,s]=[0,0,0],rotation:[r,n,a,i]=[0,0,0,1],scale:[o,c,l]=[1,1,1]}){return[(1-2*(n*n+a*a))*o,2*(r*n+i*a)*o,2*(r*a-i*n)*o,0,2*(r*n-i*a)*c,(1-2*(r*r+a*a))*c,2*(n*a+i*r)*c,0,2*(r*a+i*n)*l,2*(n*a-i*r)*l,(1-2*(r*r+n*n))*l,0,t,e,s,1]}function ix(t,e){let s=new Array(16);for(let r=0;r<16;r+=4)for(let n=0;n<4;n+=1)s[r+n]=t[n]*e[r]+t[n+4]*e[r+1]+t[n+8]*e[r+2]+t[n+12]*e[r+3];return s}var Du=new du().registerExtensions([Bo,Oo,Po]).registerDependencies({"meshopt.decoder":aa});async function zu(t,e={}){await aa.ready;let s;if(e.fetchBytes)s=new Uint8Array(await e.fetchBytes(t));else{let c=await fetch(t,{cache:e.fetchCache||"no-store"});if(!c.ok)throw new Error(`Failed to load ${t}: ${c.status}`);s=new Uint8Array(await c.arrayBuffer())}let r=await Du.readBinary(s),n=[],a=e.componentFeatures||new Map,i=new Map;function o(c,l=""){let d=a.has(c.getName());d&&i.set(c.getName(),(i.get(c.getName())||0)+1);let f=d?c.getName():l,p=c.getMesh();if(p){let y=c.getWorldMatrix();for(let b of p.listPrimitives()){let u=b.getAttribute("POSITION"),g=b.getAttribute("NORMAL"),h=b.getAttribute("_FEATURE_ID_0"),m=b.getAttribute("_FEATURE_ID_1"),w=b.getIndices()?.getArray();if(!u||!w)continue;let v=u.getCount(),x=new Float32Array(v*3),T=new Float32Array(v*3),S=new Uint32Array(v),A=new Uint32Array(v),N=[1/0,1/0,1/0,-1/0,-1/0,-1/0],R=[],_=a.get(f)?.featureId||e.defaultFeatureId||0;for(let I=0;I<v;I+=1)u.getElement(I,R),ox(x,I*3,R,y),N[0]=Math.min(N[0],x[I*3]),N[1]=Math.min(N[1],x[I*3+1]),N[2]=Math.min(N[2],x[I*3+2]),N[3]=Math.max(N[3],x[I*3]),N[4]=Math.max(N[4],x[I*3+1]),N[5]=Math.max(N[5],x[I*3+2]),g?(g.getElement(I,R),cx(T,I*3,R,y)):T.set([0,0,1],I*3),S[I]=Number(h?.getScalar(I)||0),A[I]=Number(m?m.getScalar(I)||0:_);let C=b.getMaterial();n.push({position:x,normal:T,netId:S,objectFeatureId:A,indices:w,designator:f,nodeName:c.getName(),meshName:p.getName(),bounds:N,material:C?{name:C.getName(),baseColor:C.getBaseColorFactor(),metallic:C.getMetallicFactor(),roughness:C.getRoughnessFactor(),emissive:C.getEmissiveFactor()}:{baseColor:e.baseColor||[.55,.58,.64,1],metallic:.05,roughness:.72,emissive:[0,0,0]}})}}for(let y of c.listChildren())o(y,f)}for(let c of r.getRoot().listScenes())for(let l of c.listChildren())o(l);return{byteLength:s.byteLength,primitives:n,componentNodeCounts:i}}function ox(t,e,s,r){let n=r[0]*s[0]+r[4]*s[1]+r[8]*s[2]+r[12],a=r[1]*s[0]+r[5]*s[1]+r[9]*s[2]+r[13],i=r[2]*s[0]+r[6]*s[1]+r[10]*s[2]+r[14];t[e]=n,t[e+1]=-i,t[e+2]=a}function cx(t,e,s,r){let n=r[0]*s[0]+r[4]*s[1]+r[8]*s[2],a=r[1]*s[0]+r[5]*s[1]+r[9]*s[2],i=r[2]*s[0]+r[6]*s[1]+r[10]*s[2],o=Math.hypot(n,a,i)||1;t[e]=n/o,t[e+1]=-i/o,t[e+2]=a/o}function lx(t){let e=1/0,s=1/0,r=1/0,n=-1/0,a=-1/0,i=-1/0;for(let o=0;o<t.length;o+=3){let c=t[o],l=t[o+1],d=t[o+2];c<e&&(e=c),l<s&&(s=l),d<r&&(r=d),c>n&&(n=c),l>a&&(a=l),d>i&&(i=d)}return[e,s,r,n,a,i]}function dx(t,e){let[s,r,n,a,i,o]=t,c=1/0,l=1/0,d=1/0,f=-1/0,p=-1/0,y=-1/0,b=e[0],u=e[1],g=e[2],h=e[3],m=e[4],w=e[5],v=e[6],x=e[7],T=e[8],S=e[9],A=e[10],N=e[11];for(let R=0;R<8;R+=1){let _=R&1?a:s,C=R&2?i:r,I=R&4?o:n,B=b*_+u*C+g*I+h,P=m*_+w*C+v*I+x,F=T*_+S*C+A*I+N;B<c&&(c=B),B>f&&(f=B),P<l&&(l=P),P>p&&(p=P),F<d&&(d=F),F>y&&(y=F)}return[c,l,d,f,p,y]}function ju(t,e,s,r){if(!t){for(let i=0;i<e;i+=1){let o=i*3;s[o]=0,s[o+1]=r,s[o+2]=0}return}let n=t.getArray();if(n instanceof Float32Array&&n.length===e*3&&!t.getNormalized()){s.set(n);return}let a=[0,0,0,0];for(let i=0;i<e;i+=1){t.getElement(i,a);let o=i*3;s[o]=a[0],s[o+1]=a[1],s[o+2]=a[2]}}function Uu(t,e,s){if(!t)return;let r=t.getArray();if(r&&r.length===e&&!t.getNormalized()){for(let n=0;n<e;n+=1)s[n]=r[n]||0;return}for(let n=0;n<e;n+=1)s[n]=Number(t.getScalar(n)||0)}async function ux(t){return await aa.ready,Du.readBinary(t)}async function Gu(t,e={}){let s=t instanceof Uint8Array?t:new Uint8Array(t),r=Lu(s)||await ux(s),n=e.componentFeatures||new Map,a=new Map,i=new Map,o=new Map,c=new WeakMap,l=0;function d(p){if(o.has(p))return o.get(p);let y=p.getAttribute("POSITION"),b=p.getIndices()?.getArray();if(!y||!b)return o.set(p,null),null;let u=p.getAttribute("NORMAL"),g=p.getAttribute("_FEATURE_ID_0"),h=p.getAttribute("_FEATURE_ID_1"),m=y.getCount(),w=new Float32Array(m*3),v=new Float32Array(m*3),x=new Uint32Array(m),T=new Uint32Array(m);ju(y,m,w,0),ju(u,m,v,1),Uu(g,m,x),Uu(h,m,T);let S=px(p.getMaterial(),e),A=[_r(w),_r(v),_r(x),_r(T),_r(b),m,b.length,JSON.stringify(S)].join(":"),N=i.get(A),R=N;if(!N||!bx(N.primitive,w,v,x,T,b)){let _=b instanceof Uint32Array?new Uint32Array(b):Uint32Array.from(b);R={primitive:{position:w,normal:v,netId:x,objectFeatureId:T,indices:_,material:S,bounds:null},placements:[]},c.set(R,lx(w)),i.set(N?`${A}:${i.size}`:A,R)}return o.set(p,R),R}function f(p,y=""){let b=n.has(p.getName());b&&a.set(p.getName(),(a.get(p.getName())||0)+1);let u=b?p.getName():y,g=p.getMesh();if(g){let h=fx(p.getWorldMatrix());h[11]+=Number(e.zOffset||0);let m=Number(n.get(u)?.featureId||e.defaultFeatureId||0),w=l++;for(let v of g.listPrimitives()){let x=d(v);if(!x)continue;let T=c.get(x),S=T?dx(T,h):hx(x.primitive.position,h);x.placements.push({rows:h,featureId:m,designator:u,bounds:S,node:w});let A=x.primitive.bounds;x.primitive.bounds=A?[Math.min(A[0],S[0]),Math.min(A[1],S[1]),Math.min(A[2],S[2]),Math.max(A[3],S[3]),Math.max(A[4],S[4]),Math.max(A[5],S[5])]:[...S]}}for(let h of p.listChildren())f(h,u)}for(let p of r.getRoot().listScenes())for(let y of p.listChildren())f(y);return{byteLength:s.byteLength,models:[...i.values()],componentNodeCounts:a}}function fx(t){return[t[0],t[4],t[8],t[12],-t[2],-t[6],-t[10],-t[14],t[1],t[5],t[9],t[13]]}function hx(t,e){let s=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let r=0;r<t.length;r+=3){let n=t[r],a=t[r+1],i=t[r+2];for(let o=0;o<3;o+=1){let c=o*4,l=e[c]*n+e[c+1]*a+e[c+2]*i+e[c+3];l<s[o]&&(s[o]=l),l>s[o+3]&&(s[o+3]=l)}}return s}function px(t,e){return t?{name:t.getName(),baseColor:t.getBaseColorFactor(),metallic:t.getMetallicFactor(),roughness:t.getRoughnessFactor(),emissive:t.getEmissiveFactor()}:{baseColor:e.baseColor||[.55,.58,.64,1],metallic:.05,roughness:.72,emissive:[0,0,0]}}function _r(t){let e=t.BYTES_PER_ELEMENT===4?new Uint32Array(t.buffer,t.byteOffset,t.length):t,s=2166136261;for(let r=0;r<e.length;r+=1)s^=e[r],s=Math.imul(s,16777619)>>>0;return s.toString(36)}function bx(t,e,s,r,n,a){let i=(o,c)=>o.length===c.length&&o.every((l,d)=>l===c[d]);return i(t.position,e)&&i(t.normal,s)&&i(t.netId,r)&&i(t.objectFeatureId,n)&&i(t.indices,a)}var gx=4;function Ku(t,e=gx){let s=new Map,r=[];for(let a of t){if(a.placements.length<e){for(let o of a.placements)r.push(mx(a.primitive,o));continue}let i=`${a.placements.map(o=>o.node).join(",")}|${JSON.stringify(a.primitive.material)}`;s.has(i)||s.set(i,[]),s.get(i).push(a)}return{instanced:[...s.values()].map(a=>({primitive:yx(a.map(i=>i.primitive)),placements:a[0].placements})),baked:Cn(r)}}function Vu(t){let e=new Map;for(let{placements:s}of t)for(let{designator:r,bounds:n}of s){if(!r||!n)continue;let a=e.get(r);if(!a)e.set(r,[...n]);else for(let i=0;i<3;i+=1)a[i]=Math.min(a[i],n[i]),a[i+3]=Math.max(a[i+3],n[i+3])}return[...e]}function mx(t,e){let{rows:s,featureId:r,bounds:n}=e,a=t.position,i=t.normal,o=t.objectFeatureId,c=a.length/3,l=new Float32Array(c*3),d=new Float32Array(c*3),f=new Uint32Array(c),p=s[0],y=s[1],b=s[2],u=s[3],g=s[4],h=s[5],m=s[6],w=s[7],v=s[8],x=s[9],T=s[10],S=s[11],A=r||0;for(let N=0;N<c;N+=1){let R=N*3,_=a[R],C=a[R+1],I=a[R+2],B=i[R],P=i[R+1],F=i[R+2];l[R]=p*_+y*C+b*I+u,l[R+1]=g*_+h*C+m*I+w,l[R+2]=v*_+x*C+T*I+S;let V=p*B+y*P+b*F,W=g*B+h*P+m*F,G=v*B+x*P+T*F,Z=1/(Math.hypot(V,W,G)||1);d[R]=V*Z,d[R+1]=W*Z,d[R+2]=G*Z,f[N]=o[N]||A}return{position:l,normal:d,netId:t.netId,objectFeatureId:f,indices:t.indices,material:t.material,bounds:[...n]}}function yx(t){if(t.length===1)return t[0];let e=t.reduce((f,p)=>f+p.position.length/3,0),s=t.reduce((f,p)=>f+p.indices.length,0),r=new Float32Array(e*3),n=new Float32Array(e*3),a=new Uint32Array(e),i=new Uint32Array(e),o=new Uint32Array(s),c=[1/0,1/0,1/0,-1/0,-1/0,-1/0],l=0,d=0;for(let f of t){r.set(f.position,l*3),n.set(f.normal,l*3),a.set(f.netId,l),i.set(f.objectFeatureId,l);for(let p=0;p<f.indices.length;p+=1)o[d+p]=f.indices[p]+l;for(let p=0;p<3;p+=1)c[p]=Math.min(c[p],f.bounds[p]),c[p+3]=Math.max(c[p+3],f.bounds[p+3]);l+=f.position.length/3,d+=f.indices.length}return{position:r,normal:n,netId:a,objectFeatureId:i,indices:o,material:t[0].material,bounds:c}}var wx="prism-semantic-viewer-gltf.js";function vx(){if(typeof Worker>"u")return null;try{let t=new URL(import.meta.url),e=t.searchParams.get("v");return new URL(`${wx}${e?`?v=${e}`:""}`,t)}catch{return null}}var xx=6e4,cs=null,ia=!1,Mx=1,Ct=new Map;function qu(t){for(let e of Ct.values())clearTimeout(e.timer),e.reject(t);Ct.clear()}function Fo(){if(cs){try{cs.terminate()}catch{}cs=null}Ct.size&&qu(new Error("GLTF decode worker terminated"))}function kx(){if(ia)return null;if(cs)return cs;let t=vx();if(!t)return null;try{let e=new Worker(t,{type:"module",name:"prism-gltf-decode"});e.onmessage=({data:r})=>{let n=Ct.get(r.id);n&&(Ct.delete(r.id),clearTimeout(n.timer),r.error?n.reject(new Error(r.error)):n.resolve(r))};let s=r=>{ia=!0;try{e.terminate()}catch{}cs===e&&(cs=null),qu(r)};return e.onerror=()=>s(new Error("GLTF decode worker failed")),e.onmessageerror=()=>s(new Error("GLTF decode worker message error")),cs=e,e}catch{return ia=!0,null}}async function Hu(t,e){let s=await Gu(t,e),r=Ku(s.models);return{byteLength:s.byteLength,draws:r,featureBounds:Vu(s.models),componentNodeCounts:[...s.componentNodeCounts.entries()]}}async function Wu(t,e={}){let s=t instanceof Uint8Array?t:new Uint8Array(t),r=kx();if(!r)return Hu(s,e);let n=s.slice().buffer,a=[];for(let[o,c]of e.componentFeatures||[])a.push([o,{featureId:c.featureId}]);let i=Mx++;try{return await new Promise((o,c)=>{let l=setTimeout(()=>{Ct.has(i)&&(Ct.delete(i),Fo(),c(new Error("GLTF decode worker timed out")))},e.timeoutMs??xx);Ct.set(i,{resolve:o,reject:c,timer:l});try{r.postMessage({id:i,bytes:n,componentFeatureEntries:a,zOffset:e.zOffset||0,defaultFeatureId:e.defaultFeatureId||0},[n])}catch(d){Ct.delete(i),clearTimeout(l),c(d)}})}catch(o){if(ia)return Hu(s,e);throw o}}function Xu(t,e){if(!t?.glbKey)return null;if(!t.url)return{key:t.glbKey,url:new URL(`/api/catalog/models/${encodeURIComponent(t.glbKey)}.glb`,e).href};let s=new URL(e),r=new URL(t.url,s);if(r.origin!==s.origin||!["http:","https:","blob:"].includes(r.protocol))throw new Error("Model previews must use a same-origin URL");return{key:`url:${r.href}`,url:r.href}}var ls=Object.freeze({mm:.5,deg:15}),Lo=Object.freeze([[1,0,0],[0,1,0],[0,0,1]]);function jo(t=ls){let e=Number(t?.mm)>0?Number(t.mm):ls.mm,s=Number(t?.deg)>0?Number(t.deg):ls.deg;return{mm:e,deg:s,fineMm:e/10,fineDeg:1}}function oa(t,e=ls){let s=jo(e);return{mm:Number(t?.mm)>0?Number(t.mm):s.mm,deg:Number(t?.deg)>0?Number(t.deg):s.deg}}function $u(t){return Math.round(t*1e9)/1e9+0}function ds(t){let e=Math.hypot(...t.rotation)||1,s=t.rotation.map(n=>n/e),r=[s[3],s[0],s[1],s[2]].find(n=>Math.abs(n)>1e-12)??1;return{translationMm:t.translationMm.map($u),rotation:s.map(n=>$u(r<0?-n:n))}}function Sx(t){let[e,s,r,n]=t.rotation,[a,i,o]=t.translationMm;return[1-2*(s*s+r*r),2*(e*s+r*n),2*(e*r-s*n),0,2*(e*s-r*n),1-2*(e*e+r*r),2*(s*r+e*n),0,2*(e*r+s*n),2*(s*r-e*n),1-2*(e*e+s*s),0,a,i,o,1]}function Yu(t,e){let s=new Array(16);for(let r=0;r<4;r+=1)for(let n=0;n<4;n+=1)s[r*4+n]=t[n]*e[r*4]+t[4+n]*e[r*4+1]+t[8+n]*e[r*4+2]+t[12+n]*e[r*4+3];return s}function Uo(t){let e=[t[0],t[4],t[8],0,t[1],t[5],t[9],0,t[2],t[6],t[10],0,0,0,0,1];for(let s=0;s<3;s+=1)e[12+s]=-(e[s]*t[12]+e[4+s]*t[13]+e[8+s]*t[14]);return e}function Do(t,e){return e>0?Math.round(t/e)*e:t}function Ju(t,e){let s=e[0]**2+e[1]**2;return s<1e-9?0:(t[0]*e[0]+t[1]*e[1])/s}function Qu(t,e,s){let r=Math.atan2(e[1]-t[1],e[0]-t[0]),a=Math.atan2(s[1]-t[1],s[0]-t[0])-r;for(;a>Math.PI;)a-=2*Math.PI;for(;a<-Math.PI;)a+=2*Math.PI;return a}function Zu(t,e,s){return Xe(t,e)>=0?-s:s}function ef(t){return Lo.map(e=>uo(t.rotation,e))}function tf(t,e,s){return{translationMm:t.translationMm.map((r,n)=>r+e[n]*s),rotation:[...t.rotation]}}function sf(t,e,s,r){let n=bd(e,s),a=t.translationMm.map((o,c)=>o-r[c]);return{translationMm:uo(n,a).map((o,c)=>o+r[c]),rotation:Pn(n,t.rotation)}}function rf(t,e){if(e==null)return null;let s=t?.occurrences||[];if(!s.some(n=>n.depth!=null))return s.find(n=>n.path===String(e))??null;let r=`/${String(e).split("/")[1]||""}`;return s.find(n=>n.path===r&&n.depth===1)??null}function nf(t,e,s){let r=t.occurrences.find(o=>o.path===e);if(!r||r.depth!=null&&r.depth!==1)return t;let n=Sx(s),a=Yu(n,Uo(r.worldMatrix)),i=`${e}/`;return{...t,occurrences:t.occurrences.map(o=>o.path===e?{...o,pose:{...ds(s),source:"manual"},worldMatrix:n}:o.path.startsWith(i)?{...o,worldMatrix:Yu(a,o.worldMatrix)}:o)}}function af(t){let e=Math.abs(t[0])<.9?[1,0,0]:[0,1,0];return ot(tt(t,e))}var Ex=Object.freeze([0,1,1,0]),Rr=`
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
`,lt=Object.freeze([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);function Tx(t){let e=t?.matrix??t;if(!e||typeof e.length!="number"||e.length!==16)throw new TypeError("An occurrence matrix must have 16 numbers (column-major)");let s=Array.from(e,Number);if(!s.every(Number.isFinite))throw new TypeError("An occurrence matrix must be finite");if(s[3]!==0||s[7]!==0||s[11]!==0||s[15]!==1)throw new TypeError("An occurrence matrix must be affine (last row 0 0 0 1)");return s}function Ax(t){let[e,s,r,,n,a,i,,o,c,l]=t,d=a*l-c*i,f=c*r-s*l,p=s*i-a*r,y=o*i-n*l,b=e*l-o*r,u=n*r-e*i,g=n*c-o*a,h=o*s-e*c,m=e*a-n*s,w=e*d+n*f+o*p;if(w===0)throw new TypeError("An occurrence matrix must be invertible");let v=w<0?-1:1;return[v*d,v*y,v*g,0,v*f,v*b,v*h,0,v*p,v*u,v*m,0,0,0,0,1]}function Ix(t){let e=new Uint32Array(4);for(let s of t||[]){let r=Number(s);!Number.isInteger(r)||r<0||r>=128||(e[r>>>5]|=1<<(r&31)>>>0)}return e}function ca(t,e=[],s=[]){let r=new Float32Array(Math.max(1,t.length)*40),n=new Uint32Array(r.buffer);return t.forEach((a,i)=>{let o=i*40;r.set(a,o),r.set(Ax(a),o+16),e[i]&&n.set(Ix(e[i]),o+32),r.set(s[i]||Ex,o+36)}),r}function zo(t,e){let[s,r,n]=e;return[t[0]*s+t[4]*r+t[8]*n+t[12],t[1]*s+t[5]*r+t[9]*n+t[13],t[2]*s+t[6]*r+t[10]*n+t[14]]}function Bt(t,e){if(!e)return null;let s=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let r=0;r<8;r+=1){let n=zo(t,[e[r&1?3:0],e[r&2?4:1],e[r&4?5:2]]);for(let a=0;a<3;a+=1)s[a]=Math.min(s[a],n[a]),s[a+3]=Math.max(s[a+3],n[a])}return s}function la(t){return t.every((e,s)=>e===lt[s])}var _x=0,Rx=4294901759;function of(t,e){let s=t>>>0,r=e>>>0;return s===_x?{kind:"none",occurrenceIndex:-1,featureId:0}:{kind:r?"feature":"board",occurrenceIndex:s-1,featureId:r}}function cf(t){let e=Array.from(t);if(e.length>Rx)throw new RangeError("Too many occurrences for the pick target");let s=e.map(Tx),r=o=>o&&!Array.isArray(o)&&!ArrayBuffer.isView(o),n=e.map((o,c)=>r(o)&&o.key!=null?String(o.key):String(c));if(new Set(n).size!==n.length)throw new TypeError("Occurrence keys must be unique");let a=e.map(o=>r(o)&&o.hiddenLayers?[...o.hiddenLayers].map(Number):[]),i=e.map(o=>r(o)&&o.explode?[...o.explode].map(Number):null);return{matrices:s,keys:n,hiddenLayers:a,explode:i}}function lf(t,e,s,r,n){let a=(o,c)=>o===c||o?.length===c?.length&&o?.every((l,d)=>l===c[d]);return s.length>0&&a(t.occurrenceKeys,s)&&r.every((o,c)=>a(t.occurrenceHiddenLayers?.[c],o))&&n.every((o,c)=>a(t.occurrenceExplode?.[c],o))?e.every((o,c)=>a(t.occurrenceMatrices[c],o))?"none":!t.identityOnly&&!(e.length===1&&la(e[0]))?"moved":"all":"all"}function da(t,e,s){let[r,n,a]=e,i=t[0]*r+t[4]*n+t[8]*a+t[12],o=t[1]*r+t[5]*n+t[9]*a+t[13],c=t[2]*r+t[6]*n+t[10]*a+t[14],l=t[3]*r+t[7]*n+t[11]*a+t[15];return!(l>0)||c<0||c>l?null:{x:s.x+(i/l*.5+.5)*s.width,y:s.y+(.5-o/l*.5)*s.height}}var ua=0;var df=3,Go=4,WI=Object.freeze(["full","board","body","box"]),us=Object.freeze({fullPx:140,boardPx:70,boxPx:18,keep:.8});function fa(t={}){let e=(i,o)=>Number.isFinite(Number(t[i]))?Math.max(0,Number(t[i])):o,s=e("boxPx",us.boxPx),r=Math.max(s,e("boardPx",us.boardPx)),n=Math.max(r,e("fullPx",us.fullPx)),a=Math.min(1,Math.max(.05,e("keep",us.keep)));return{fullPx:n,boardPx:r,boxPx:s,keep:a}}function ha(t){let e=c=>[t[c],t[4+c],t[8+c],t[12+c]],[s,r,n,a]=[e(0),e(1),e(2),e(3)],i=(c,l)=>c.map((d,f)=>d+l[f]),o=(c,l)=>c.map((d,f)=>d-l[f]);return[i(a,s),o(a,s),i(a,r),o(a,r),n,o(a,n)]}var Nr=class{constructor(e,s,r,n=16777216){this.device=e,this.usage=s|uf.COPY_SRC|uf.COPY_DST,this.label=r,this.chunkBytes=n,this.chunks=[],this.usedBytes=0,this.generation=0,this.repacks=0}alloc(e){let r={buffer:null,offset:0,size:Math.max(4,Math.ceil(e/4)*4),chunk:null};return this.place(r,null),r}place(e,s){let{size:r}=e,n=null;if(r<=this.chunkBytes/2)for(let o of this.chunks)o===s||o.dedicated||o.free.forEach((c,l)=>{c.size>=r&&(!n||c.size<n.range.size)&&(n={chunk:o,index:l,range:c})});let a,i;if(n)({chunk:a}=n),i=n.range.offset,n.range.size===r?a.free.splice(n.index,1):a.free[n.index]={offset:i+r,size:n.range.size-r};else{let o=r>this.chunkBytes/2,c=o?r:this.chunkBytes;a={buffer:this.device.createBuffer({label:`${this.label}-${this.chunks.length}`,size:c,usage:this.usage}),size:c,free:c>r?[{offset:r,size:c-r}]:[],used:0,live:new Set,dedicated:o},this.chunks.push(a),i=0}a.used+=r,a.live.add(e),this.usedBytes+=r,Object.assign(e,{buffer:a.buffer,offset:i,chunk:a})}write(e,s){this.device.queue.writeBuffer(e.buffer,e.offset,s)}free(e){let{chunk:s}=e;if(!(!s||!s.live.has(e))){if(this.release(s,e),e.chunk=null,!s.live.size){this.drop(s);return}!s.dedicated&&s.used<s.size*.5&&this.chunks.length>1&&this.repack(s)}}release(e,s){e.used-=s.size,e.live.delete(s),this.usedBytes-=s.size;let r=e.free,n=r.findIndex(a=>a.offset>s.offset);n<0&&(n=r.length),r.splice(n,0,{offset:s.offset,size:s.size}),n+1<r.length&&r[n].offset+r[n].size===r[n+1].offset&&(r[n].size+=r[n+1].size,r.splice(n+1,1)),n>0&&r[n-1].offset+r[n-1].size===r[n].offset&&(r[n-1].size+=r[n].size,r.splice(n,1))}drop(e){e.buffer.destroy?.(),this.chunks.splice(this.chunks.indexOf(e),1)}repack(e){let s=this.device.createCommandEncoder({label:`${this.label}-repack`});for(let r of[...e.live]){let n={buffer:r.buffer,offset:r.offset};this.release(e,r),this.place(r,e),s.copyBufferToBuffer(n.buffer,n.offset,r.buffer,r.offset,r.size)}this.device.queue.submit([s.finish()]),this.drop(e),this.generation+=1,this.repacks+=1}reservedBytes(){return this.chunks.reduce((e,s)=>e+s.size,0)}destroy(){for(let e of this.chunks)e.buffer.destroy?.();this.chunks=[],this.usedBytes=0}},uf=globalThis.GPUBufferUsage||{COPY_SRC:4,COPY_DST:8};var Ko=Object.freeze(["decl","vs-out","vs-end","fs-begin","fs-return"]),Nx={decl:"decl","vs-out":"vsOut","vs-end":"vsEnd","fs-begin":"fsBegin"},Cx=/^[ \t]*\/\/ @feature:[a-z-]+\n/gm;function Te(t){if(!Ko.includes(t))throw new Error(`Unknown shader hook ${t}`);return`// @feature:${t}
`}function Ve(t){return t.replace(Cx,"")}function Vo(t){return Cr(t).map(e=>e.name).join("+")}function Cr(t=[]){let e=new Set;for(let s of t){if(!s?.name||!/^[a-z][a-z0-9-]*$/.test(s.name))throw new Error(`Bad shader feature name ${s?.name}`);if(e.has(s.name))throw new Error(`Shader feature ${s.name} given twice`);e.add(s.name)}return[...t].sort((s,r)=>s.name<r.name?-1:s.name>r.name?1:0)}function Bx(t,e="shader"){for(let s of Ko){let r=Ho(t,s).length;if(r!==1)throw new Error(`${e}: hook ${s} appears ${r} times, expected once`)}hf(t,e)}function ff(t,e=[],s={}){let r=Cr(e);if(!r.length)return Ve(t);let n=`${s.family||"shader"}${s.instanced?" (instanced)":""}`;Bx(t,n);let a=t;for(let i of Ko){if(i==="fs-return"){let{start:f,end:p,indent:y,expression:b}=hf(a,n),u=r.reduce((g,h)=>h.fsReturn?h.fsReturn(g,s):g,b);a=`${a.slice(0,f)}${y}return ${u};
${a.slice(p)}`;continue}let o=Nx[i],c=r.map(f=>f[o]?.(s)).filter(Boolean),[l]=Ho(a,i),d=c.map(f=>f.endsWith(`
`)?f:`${f}
`).join("");a=`${a.slice(0,l.index)}${d}${a.slice(l.index+l[0].length)}`}return Ve(a)}function Ho(t,e){return[...t.matchAll(new RegExp(`^[ \\t]*// @feature:${e}\\n`,"gm"))]}function hf(t,e){let[s]=Ho(t,"fs-return"),r=s.index+s[0].length,n=t.slice(r).match(/^([ \t]*)return (.+);\n/);if(!n)throw new Error(`${e}: hook fs-return is not followed by a return line`);return{start:s.index,end:r+n[0].length,indent:n[1],expression:n[2]}}var pa=64,Ox=1,Px=0,qo=`
fn featureHidden(id: u32) -> bool {
  return id < arrayLength(&hiddenMask) && hiddenMask[id] == 0u;
}
`,ba=Kn;function pf(t,e=0){let s=0;for(let a of ba(t))s=Math.max(s,a);let r=pa,n=s+1;for(;r<n;)r*=2;return Math.max(r,Math.floor(e)||0)}function bf(t,e){let s=Math.max(pa,Math.floor(e)||0),r=new Uint32Array(s);r.fill(Ox);for(let n of ba(t))n<s&&(r[n]=Px);return r}function Fx(t){let e=Number(t.drillWidthMm)||0,s=Number(t.drillHeightMm)||e,r=Math.min(e,s),n=Math.min(Number(t.outerWidthMm)||0,Number(t.outerHeightMm)||0),a=Number.isFinite(t.platingThicknessMm)?t.platingThicknessMm:Math.max(0,(n-r)/2),i=(Number(t.rotationDeg)||0)*Math.PI/180+(s>e?Math.PI/2:0);return{x:t.centerMm[0]/1e3,y:-t.centerMm[1]/1e3,drillRadius:r/2e3,outerRadius:(r/2+a)/1e3,halfLength:Math.abs(e-s)/2e3,angle:Math.abs(e-s)>0?-i:0,startZ:t.startZMm/1e3,endZ:t.endZMm/1e3,netId:t.netId||0,objectId:t.objectFeatureId||0,startLayerId:t.startLayerId||0,endLayerId:t.endLayerId||0}}function $o(t,e){let s=new Map((e||[]).map(r=>[Number(r.id),Number(r.thickness_mm)||0]));return(t||[]).map(r=>{let n=i=>Math.max(0,(s.get(Number(i))||0)/2-.001),a=r.startZMm>=r.endZMm?1:-1;return{...r,startZMm:r.startZMm+a*n(r.startLayerId),endZMm:r.endZMm-a*n(r.endLayerId)}})}var Br=0,Wo=16,Xo=24,Or=32,gf=48,mf=Object.freeze({arrayStride:gf,stepMode:"instance",attributes:Object.freeze([Object.freeze({shaderLocation:3,offset:Br,format:"float32x4"}),Object.freeze({shaderLocation:4,offset:Wo,format:"float32x2"}),Object.freeze({shaderLocation:6,offset:Xo,format:"float32x2"}),Object.freeze({shaderLocation:5,offset:Or,format:"uint32x4"})])}),Yo=48,ga=`struct Input {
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
@group(0) @binding(6) var<storage, read> barrels: array<Barrel>;`;function wf(t,e,s){let r=new ArrayBuffer(Math.max(s,t.length)*e),n=new DataView(r);return t.forEach((a,i)=>{let o=i*e,c=Fx(a);n.setFloat32(o+Br,c.x,!0),n.setFloat32(o+Br+4,c.y,!0),n.setFloat32(o+Br+8,c.drillRadius,!0),n.setFloat32(o+Br+12,c.outerRadius,!0),n.setFloat32(o+Wo,c.startZ,!0),n.setFloat32(o+Wo+4,c.endZ,!0),n.setFloat32(o+Xo,c.halfLength,!0),n.setFloat32(o+Xo+4,c.angle,!0),n.setUint32(o+Or,c.netId,!0),n.setUint32(o+Or+4,c.objectId,!0),n.setUint32(o+Or+8,c.startLayerId,!0),n.setUint32(o+Or+12,c.endLayerId,!0)}),r}function vf(t){return wf(t,gf,0)}function xf(t){return wf(t,Yo,1)}var Jo=t=>`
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
`,Lx=Object.freeze([.231,.51,.965]),ma=`const LIT_NET = vec3f(${Lx.join(", ")});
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
${ma}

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

${Jo(10)}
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
`,jx={compare:"always",passOp:"keep"},ya=Object.freeze({shapeMask:{face:{compare:"always",passOp:"replace",depthFailOp:"keep"},read:255,write:128,reference:128,color:!1,depth:!1,depthTest:!0},fan:{face:{compare:"always",passOp:"invert",depthFailOp:"keep"},read:255,write:64,reference:0,color:!1,depth:!1,depthTest:!0},coverSubtract:{face:{compare:"not-equal",passOp:"replace",failOp:"keep"},read:64,write:192,reference:128,color:!1,depth:!1},shapeAdd:{face:{compare:"greater",passOp:"replace"},read:160,write:33,reference:32,color:!0,depth:!0},coverMark:{face:{compare:"equal",passOp:"replace",failOp:"keep"},read:192,write:1,reference:65,color:!1,depth:!1,depthTest:!0},coverAdd:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:224,write:96,reference:64,color:!0,depth:!0},coverClear:{face:{compare:"always",passOp:"zero"},read:255,write:64,reference:0,color:!1,depth:!1},shapeLay:{face:{compare:"greater",passOp:"replace"},read:160,write:32,reference:32,color:!1,depth:!1,depthTest:!0},coverLay:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:224,write:96,reference:64,color:!1,depth:!1,depthTest:!0},shapeBlend:{face:{compare:"greater",passOp:"replace"},read:160,write:32,reference:32,color:!0,depth:!0},coverBlend:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:224,write:96,reference:64,color:!0,depth:!0},tintCovered:{face:{compare:"equal",passOp:"keep"},read:33,write:0,reference:33,color:!0,depth:!0},tintPlain:{face:{compare:"equal",passOp:"keep"},read:33,write:0,reference:32,color:!0,depth:!0},footShape:{face:{compare:"always",passOp:"replace"},read:0,write:2,reference:2,color:!1,depth:!1},footCover:{face:{compare:"equal",passOp:"replace",failOp:"keep"},read:64,write:2,reference:66,color:!1,depth:!1},tintHigh:{face:{compare:"equal",passOp:"replace"},read:34,write:4,reference:38,color:!0,depth:!0},tintHighCopper:{face:{compare:"equal",passOp:"invert"},read:39,write:4,reference:33,color:!0,depth:!0},tintLow:{face:{compare:"equal",passOp:"replace"},read:34,write:4,reference:36,color:!0,depth:!0},clearLay:{face:{compare:"always",passOp:"zero"},read:0,write:224,reference:0,color:!1,depth:!1},shapeOnFoot:{face:{compare:"equal",passOp:"invert"},read:166,write:32,reference:6,color:!0,depth:!0},shapeOffFoot:{face:{compare:"equal",passOp:"invert"},read:166,write:32,reference:4,color:!0,depth:!0},coverOnFoot:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:230,write:96,reference:70,color:!0,depth:!0},coverOffFoot:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:230,write:96,reference:68,color:!0,depth:!0},clearFoot:{face:{compare:"always",passOp:"zero"},read:0,write:6,reference:0,color:!1,depth:!1},coat:{face:{compare:"equal",passOp:"replace",failOp:"keep",depthFailOp:"keep"},read:2,write:4,reference:4,color:!0,depth:!0},solid:{face:jx,read:0,write:0,reference:0,color:!0,depth:!0},clear:{face:{compare:"always",passOp:"zero"},read:255,write:224,reference:0,color:!1,depth:!1}});var wa=64,Qo=128,kf=48,Ux=.51,Zo=6,Sf=`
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
${ma}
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
${Jo(7)}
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
  return vec4f(view.color.rgb * shade, ${Ux});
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
${Jo(3)}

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
`;var Af=32,xa=.6,Dx=`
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
const PING: f32 = ${xa.toFixed(3)};
${ma}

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
`,va=class{constructor(e){this.renderer=e,this.device=e.device,this.width=0,this.height=0,this.targets=null,this.uniform=this.device.createBuffer({label:"highlight",size:Af,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});let s=this.device.createShaderModule({label:"highlight",code:Dx});this.layout=this.device.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"uint"}},{binding:2,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}}]}),this.noNets=this.device.createBuffer({label:"highlight-no-nets",size:16,usage:GPUBufferUsage.STORAGE}),this.pipeline=this.device.createRenderPipeline({label:"highlight",layout:this.device.createPipelineLayout({bindGroupLayouts:[this.layout]}),vertex:{module:s,entryPoint:"vs"},fragment:{module:s,entryPoint:"fs",targets:[{format:e.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"zero",dstFactor:"one",operation:"add"}}}]},primitive:{topology:"triangle-list"}})}ensure(e,s){if(this.targets&&this.width===e&&this.height===s)return this.targets;this.destroyTargets();let r=this.device.createTexture({label:"highlight-ids",size:[e,s],format:"rg32uint",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),n=this.device.createTexture({label:"highlight-depth",size:[e,s],format:this.renderer.depthFormat,usage:GPUTextureUsage.RENDER_ATTACHMENT});return this.width=e,this.height=s,this.targets={ids:r,depth:n,bindGroups:new Map,idsView:r.createView(),depthView:n.createView()},this.targets}bindGroup(e,s){let r=this.targets,n=e||this.noNets,a=r.bindGroups.get(n);if(a?.netMask!==s){let i=this.device.createBindGroup({layout:this.layout,entries:[{binding:0,resource:{buffer:this.uniform}},{binding:1,resource:r.idsView},{binding:2,resource:{buffer:n}},{binding:3,resource:{buffer:s}}]});a={netMask:s,group:i},r.bindGroups.set(n,a)}return a.group}write({width:e,height:s,ping:r,scale:n,feature:a}){let i=new ArrayBuffer(Af),o=new Float32Array(i),c=new Uint32Array(i);o.set([e,s,1/e,1/s,r,n],0),c[6]=a>>>0,this.device.queue.writeBuffer(this.uniform,0,i)}gpuMemoryBytes(){return this.targets?this.width*this.height*(8+(this.renderer.stencil?8:4)):0}destroyTargets(){this.targets&&(this.targets.ids.destroy(),this.targets.depth.destroy(),this.targets=null)}dispose(){this.destroyTargets(),this.uniform.destroy(),this.noNets.destroy()}};var rc=Object.freeze([.35,-.5,.8,0]);function Gx(t){let[e,s,r]=rc,n=[0,1,2].map(i=>t[i*4]*e+t[i*4+1]*s+t[i*4+2]*r),a=Math.hypot(...n)||1;return[...n.map(i=>i/a),0]}var nc=20,xt=256,ec=112,Ts="rg32uint",Vs=xt/4,Kx=256,tc={compare:"always",passOp:"zero"},Vx={compare:"always",passOp:"replace"},Hx={compare:"not-equal",passOp:"keep"},qx={compare:"equal",passOp:"keep"},Nf="fn dequant(p: vec3f) -> vec3f { return draw.quantMin.xyz + p * draw.quantSize.xyz; }",Cf=32,Bf=`  let plating = input.dimensions.w - input.dimensions.z;
  let rim = select(1.0, ${(1/Math.cos(Math.PI/Cf)).toFixed(6)}, input.radiusMix > 1.5);
  let radius = mix(max(input.dimensions.z - plating, input.dimensions.z * 0.5), input.dimensions.z, min(input.radiusMix, 1.0)) * rim;
  let turn = vec2f(cos(input.shape.y), sin(input.shape.y));
  let local = vec2f(input.unit.x * radius + select(-input.shape.x, input.shape.x, input.unit.x >= 0.0), input.unit.y * radius);
  let planar = vec2f(local.x * turn.x - local.y * turn.y, local.x * turn.y + local.y * turn.x);
  let turnedNormal = vec3f(input.normal.x * turn.x - input.normal.y * turn.y, input.normal.x * turn.y + input.normal.y * turn.x, input.normal.z);
`,Ea=`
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
${qo}
${kr}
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
`,Wx=Ve(Ea),Ta=`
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
${qo}
${kr}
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
`,Xx=Ve(Ta),ic=`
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
${kr}
${Te("decl")}${ga}
struct Output {
  @builtin(position) position: vec4f,
  @location(0) normal: vec3f,
  @location(1) @interpolate(flat) netId: u32,
  @location(2) @interpolate(flat) objectId: u32,
${Te("vs-out")}  @location(3) @interpolate(flat) visible: u32,
};
@vertex fn vs(input: Input) -> Output {
${Bf}  let z0 = input.span.x + layerOffsets[input.ids.z];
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
`,$x=Ve(ic),oc=`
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
${kr}
${Te("decl")}${ga}
struct Output {
  @builtin(position) position: vec4f,
  @location(3) @interpolate(flat) netId: u32,
  @location(0) @interpolate(flat) objectId: u32,
${Te("vs-out")}  @location(1) @interpolate(flat) visible: u32,
};
@vertex fn vs(input: Input) -> Output {
${Bf}  let world = vec3f(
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
`,Yx=Ve(oc);function As(t,e){return e.reduce((s,[r,n])=>{if(s.split(r).length!==2)throw new Error(`Shader variant anchor not found once: ${r.slice(0,60)}`);return s.replace(r,()=>n)},t)}var cc=[`  padding0: u32,
  padding1: u32,`,`  selectedOccurrence: u32,
  occurrenceBase: u32,`],Aa=[["  padding2: u32,","  emphasisStride: u32,"],["fn netEmphasized(id: u32) -> bool {",`${Cd}fn netEmphasized(id: u32) -> bool {`]],Of="  let lit = netEmphasized(input.netId) || (globals.activeNet != 0u && input.netId == globals.activeNet);",Pf=`  let lit = emphasisOf(input.occurrence, input.netId) != 0u
    || (input.occurrence == globals.selectedOccurrence && globals.activeNet != 0u && input.netId == globals.activeNet);`,lc=As(Ea,[cc,[`  @location(3) world: vec3f,
};`,`  @location(3) world: vec3f,
  @location(4) @interpolate(flat) occurrence: u32,
  // Mask and silkscreen opacity of this occurrence's own stackup separation (SB2-31f).
  @location(5) @interpolate(flat) fade: f32,
};`],[`@vertex fn vs(input: VertexInput) -> VertexOutput {
  var output: VertexOutput;
  output.world = dequant(input.position) + draw.offset.xyz;
  output.position = globals.viewProjection * vec4f(output.world, 1.0);
  output.normal = normalize(input.normal);`,`${Rr}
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
  let selectedComponent = here && component && globals.selectedFeature != 0u && input.objectId == globals.selectedFeature;`],...Aa,["      base = vec3f(0.08, 1.0, 0.2) * pulse;","      base = emphasisColor(mark, vec3f(0.08, 1.0, 0.2)) * pulse;"],["  var alpha = draw.flags.y;","  var alpha = draw.flags.y * input.fade;"]]),Ff=Ve(lc),dc=As(Ta,[cc,[`  @location(0) @interpolate(flat) objectId: u32,
};`,`  @location(0) @interpolate(flat) objectId: u32,
  @location(1) @interpolate(flat) occurrence: u32,
};`],[`@vertex fn vs(input: Input) -> Output {
  var output: Output;
  output.position = globals.viewProjection * vec4f(dequant(input.position) + draw.offset.xyz, 1.0);`,`${Rr}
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
${Te("fs-return")}  return vec2u(input.occurrence, select(input.objectId, 0u, kind == 0u));`],...Aa,[Of,Pf]]),Lf=Ve(dc),Jx=`struct Placement { r0: vec4f, r1: vec4f, r2: vec4f, ids: vec4u };
@group(0) @binding(8) var<storage, read> placements: array<Placement>;
fn place(p: Placement, v: vec3f) -> vec3f {
  return vec3f(dot(p.r0.xyz, v) + p.r0.w, dot(p.r1.xyz, v) + p.r1.w, dot(p.r2.xyz, v) + p.r2.w);
}
fn turn(p: Placement, n: vec3f) -> vec3f {
  return vec3f(dot(p.r0.xyz, n), dot(p.r1.xyz, n), dot(p.r2.xyz, n));
}`,If="@group(0) @binding(1) var<uniform> draw: Draw;",Ia=[If,`${If}
${Jx}`],_a=["  output.objectId = input.objectId;","  output.objectId = select(placement.ids.x, input.objectId, input.objectId != 0u);"],jf=["  let index = listedOccurrence(u32(draw.material.w + 0.5), instance);",`  let placement = placements[draw.placement.x + instance % draw.placement.y];
  let index = listedOccurrence(u32(draw.material.w + 0.5), instance / draw.placement.y);`],Uf=As(Ea,[Ia,[`@vertex fn vs(input: VertexInput) -> VertexOutput {
  var output: VertexOutput;
  output.world = dequant(input.position) + draw.offset.xyz;`,`@vertex fn vs(input: VertexInput, @builtin(instance_index) instance: u32) -> VertexOutput {
  let placement = placements[draw.placement.x + instance];
  var output: VertexOutput;
  output.world = place(placement, dequant(input.position)) + draw.offset.xyz;`],["  output.normal = normalize(input.normal);","  output.normal = normalize(turn(placement, input.normal));"],_a]),Df=As(lc,[Ia,jf,["occurrence.model * vec4f(dequant(input.position) + draw.offset.xyz + lift, 1.0)","occurrence.model * vec4f(place(placement, dequant(input.position)) + draw.offset.xyz + lift, 1.0)"],["(occurrence.normal * vec4f(input.normal, 0.0))","(occurrence.normal * vec4f(turn(placement, input.normal), 0.0))"],_a]),zf=As(Ta,[Ia,[`@vertex fn vs(input: Input) -> Output {
  var output: Output;
  output.position = globals.viewProjection * vec4f(dequant(input.position) + draw.offset.xyz, 1.0);`,`@vertex fn vs(input: Input, @builtin(instance_index) instance: u32) -> Output {
  let placement = placements[draw.placement.x + instance];
  var output: Output;
  output.position = globals.viewProjection * vec4f(place(placement, dequant(input.position)) + draw.offset.xyz, 1.0);`],_a]),Gf=As(dc,[Ia,jf,["occurrence.model * vec4f(dequant(input.position) + draw.offset.xyz + lift, 1.0)","occurrence.model * vec4f(place(placement, dequant(input.position)) + draw.offset.xyz + lift, 1.0)"],_a]),Kf=Ve(Uf),Vf=Ve(Df),Hf=Ve(zf),qf=Ve(Gf),sc=64,Qx=6,Zx=`${yf}
${Rr}
struct Input {
  @location(0) unit: vec3f,
  @location(1) normal: vec3f,
  @location(2) radiusMix: f32,
};`;function Wf(t,e,s=[]){return As(t,[cc,[`@group(0) @binding(2) var<storage, read> layerOffsets: array<f32>;
`,""],[ga,Zx],["@vertex fn vs(input: Input) -> Output {",`struct Record {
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
  output.occurrence = index + 1u + globals.occurrenceBase;`],...s])}var Xf=Wf(ic,`  output.position = globals.viewProjection * vec4f(world, 1.0);
  output.normal = turnedNormal;`,[[`  let z0 = input.span.x + layerOffsets[input.ids.z];
  let z1 = input.span.y + layerOffsets[input.ids.w];`,`  let z0 = input.span.x + layerOffsets[input.ids.z] * spread;
  let z1 = input.span.y + layerOffsets[input.ids.w] * spread;`],[`  output.normal = turnedNormal;
  output.netId`,`  output.normal = (occurrence.normal * vec4f(turnedNormal, 0.0)).xyz;
  output.netId`],[`  @location(3) @interpolate(flat) visible: u32,
};`,`  @location(3) @interpolate(flat) visible: u32,
  @location(4) @interpolate(flat) occurrence: u32,
};`],["  let selected = netEmphasized(input.netId) || (globals.activeNet != 0u && input.netId == globals.activeNet);",`  let mark = emphasisOf(input.occurrence, input.netId);
  let selected = mark != 0u
    || (input.occurrence == globals.selectedOccurrence && globals.activeNet != 0u && input.netId == globals.activeNet);`],...Aa,["      base = vec3f(0.1, 1.0, 0.22) * (","      base = emphasisColor(mark, vec3f(0.1, 1.0, 0.22)) * ("]]),$f=Wf(oc,`  output.position = globals.viewProjection * vec4f(world, 1.0);
  output.objectId`,[["mix(input.span.x + layerOffsets[input.ids.z], input.span.y + layerOffsets[input.ids.w], input.unit.z)","mix(input.span.x + layerOffsets[input.ids.z] * spread, input.span.y + layerOffsets[input.ids.w] * spread, input.unit.z)"],[`  @location(1) @interpolate(flat) visible: u32,
};`,`  @location(1) @interpolate(flat) visible: u32,
  @location(2) @interpolate(flat) occurrence: u32,
};`],["  return vec2u(1u, input.objectId);","  return vec2u(input.occurrence, input.objectId);"],...Aa,[Of,Pf]]),Yf=Ve(Xf),Jf=Ve($f),Qf=`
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
${Rr}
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
`,Zf=`${Qf}
@fragment fn fs(input: Output) -> @location(0) vec4f {
${Te("fs-begin")}  let light = normalize(globals.lightDirection.xyz);
${Te("fs-return")}  return vec4f(draw.color.rgb * (0.45 + max(dot(normalize(input.normal), light), 0.0) * 0.55), 1.0);
}
`,eh=Ve(Zf),th=`${Qf}
@fragment fn fs(input: Output) -> @location(0) vec2u {
${Te("fs-begin")}${Te("fs-return")}  return vec2u(input.occurrence, 0u);
}
`,sh=Ve(th),uc=`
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
`,_f=[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:"float32x3"},{shaderLocation:1,offset:12,format:"float32x3"}]}],f_=Object.freeze({main:Ff,pick:Lf,barrel:Yf,barrelPick:Jf,box:eh,boxPick:sh,cull:uc,component:Kf,componentInstanced:Vf,componentPick:Hf,componentPickInstanced:qf}),rh=Object.freeze({main:{output:"color",single:Ea,instanced:lc,world:["output.world","output.world"]},pick:{output:"pick",single:Ta,instanced:dc,world:["(dequant(input.position) + draw.offset.xyz)","world"]},barrel:{output:"color",single:ic,instanced:Xf,world:["world","(occurrence.model * vec4f(world, 1.0)).xyz"]},barrelPick:{output:"pick",single:oc,instanced:$f,world:["world","(occurrence.model * vec4f(world, 1.0)).xyz"]},component:{output:"color",single:Uf,instanced:Df,world:["output.world","output.world"]},componentPick:{output:"pick",single:zf,instanced:Gf,world:["(place(placement, dequant(input.position)) + draw.offset.xyz)","world"]},box:{output:"color",single:null,instanced:Zf,world:[null,"(occurrence.model * vec4f(local, 1.0)).xyz"]},boxPick:{output:"pick",single:null,instanced:th,world:[null,"(occurrence.model * vec4f(local, 1.0)).xyz"]}}),h_=Object.freeze(Object.keys(rh));function Ma(t,e,s=[]){let r=rh[t],n=r?.[e?"instanced":"single"];if(!n)throw new Error(`No ${e?"instanced":"one-board"} ${t} shader`);return ff(n,s,{family:t,instanced:e,output:r.output,world:r.world[e?1:0]})}var p_=Object.freeze({main:Wx,pick:Xx,barrel:$x,barrelPick:Yx,mainInstanced:Ff,pickInstanced:Lf,barrelInstanced:Yf,barrelPickInstanced:Jf,component:Kf,componentInstanced:Vf,componentPick:Hf,componentPickInstanced:qf,box:eh,boxPick:sh,cull:uc}),e1=new Float32Array(256),fs=class t{static async create(e,{sampleCount:s=4}={}){if(!navigator.gpu)throw new Error("WebGPU is unavailable in this browser");let r=await navigator.gpu.requestAdapter({powerPreference:"high-performance"});if(!r)throw new Error("No WebGPU adapter is available");let n=r.features.has("depth32float-stencil8"),a=await r.requestDevice(n?{requiredFeatures:["depth32float-stencil8"]}:void 0);return new t(e,a,{stencil:n,sampleCount:s})}constructor(e,s,{shareFrom:r=null,stencil:n=!1,sampleCount:a=1}={}){if(this.canvas=e,this.device=s,this.shareFrom=r,this.stencil=r?r.stencil:!!n,this.sampleCount=r?r.sampleCount:a===4?4:1,this.activeSampleCount=this.sampleCount,this.disposed=!1,this._interactivePrewarmed=!1,this.depthFormat=this.stencil?"depth32float-stencil8":"depth32float",this.version=0,this.barrelColor=[.55,.35,.16,.78],this.alwaysInstanced=!!r,this.occurrenceBase=0,r?(this.context=r.context,this.format=r.format):(s.addEventListener("uncapturederror",i=>{console.error(`Uncaptured WebGPU error: ${i.error?.message||i.error}`)}),s.lost.then(i=>{i.reason!=="destroyed"&&console.error(`WebGPU device lost: ${i.reason}`,i.message)}),this.context=e.getContext("webgpu"),this.format=navigator.gpu.getPreferredCanvasFormat(),this.context.configure({device:s,format:this.format,alphaMode:"opaque"})),this.entries=[],this.barrels=null,this.drawSlotCapacity=Kx,this.drawSlotBuffer=this.createDrawSlotBuffer(this.drawSlotCapacity),this.drawStaging=new Float32Array(this.drawSlotCapacity*Vs),this.drawStagingU32=new Uint32Array(this.drawStaging.buffer),this.freeDrawSlots=[],this.nextDrawSlot=0,this.lastLayerOffsets=new Float32Array(256),this.layerOffsetsUploaded=!1,this.layerOffsetsVersion=0,this.drawStateCache=null,this.globalBuffer=s.createBuffer({size:ec,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.analyticGlobalBuffer=r?s.createBuffer({label:"analytic-globals",size:ec,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}):null,this.layerOffsetBuffer=s.createBuffer({size:1024,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.occurrenceMatrices=[[...lt]],this.occurrenceKeys=["0"],this.occurrenceHiddenLayers=[[]],this.occurrenceExplode=[null],this.identityOnly=!0,this.occurrenceCapacity=1,this.occurrenceBuffer=this.createOccurrenceBuffer(this.occurrenceCapacity),this.device.queue.writeBuffer(this.occurrenceBuffer,0,ca(this.occurrenceMatrices)),this.barrelRecordBuffer=s.createBuffer({label:"barrel-records",size:Yo,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.placementBuffer=s.createBuffer({label:"component-placements",size:sc,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.componentPipelineSets=new Map,this.instancedPipelines=null,this.shaderFeatures=[],this.shaderFeatureKey="",this.featurePipelineSets=new Map,this.pipelineSetKinds=new WeakMap,this.listBuffer=this.createListBuffer(this.occurrenceCapacity),this.slotCapacity=0,this.slotArgs=new Uint32Array(0),this.slotClasses=new Uint32Array(0),this.freeSlots=[],this.nextSlot=2,this.argsBuffer=null,this.classesBuffer=null,this.growSlots(256),this.setSlot(0,0,4),this.setSlot(1,0,4),this.cull=null,this.box=null,this.boardBounds=null,this.selectedOccurrence=-1,this.lodOverride=null,this.lodThresholds={...us},this.innerCopperAtFull=!0,this.innerCopperMode="all",this.cullCounts={full:0,board:0,body:0,box:0,culled:0},this.frameStats={triangles:0,draws:0},this.boxColor=[.24,.36,.28,1],r)for(let i of["bindGroupLayout","pipelineLayout","vertexBuffers","pipeline","pickPipeline","barrelPipeline","barrelPickPipeline","singlePipelines"])this[i]=r[i];else this.createSinglePipelines();this.depth=null,this.depthView=null,this.colorTarget=null,this.colorTargetView=null,this.pickDepth=null,this.pickDepthView=null,this.pickTexture=null,this.pickTextureView=null,this.insetColor=null,this.pickSerial=Promise.resolve(),this.bundleCache=new Map,this.globalScratch=new ArrayBuffer(ec),this.globalScratchF32=new Float32Array(this.globalScratch),this.globalScratchView=new DataView(this.globalScratch),this.barrelDrawScratch=new Float32Array(xt/4),this.nextEntryId=1,this.hiddenFeatureIds=new Set,this.showPlaceholders=!0,this.hiddenBoardLayers=new Set,this.featureMaskCapacity=pa,this.featureMaskBuffer=this.createFeatureMaskBuffer(this.featureMaskCapacity),this.uploadFeatureMask(),this.emphasizedNetIds=new Set,this.occurrenceEmphasis=null,this.emphasisStride=0,this.dimCopper=!1,this.netMaskCapacity=Mr,this.netMaskBuffer=this.createNetMaskBuffer(this.netMaskCapacity),this.uploadNetMask(),r&&this.setOccurrences([])}createSinglePipelines(){let e=this.device;this.bindGroupLayout=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:4,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:5,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:6,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:7,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:8,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}]});let s=e.createPipelineLayout({bindGroupLayouts:[this.bindGroupLayout]});this.pipelineLayout=s;let r=this.vertexBuffers=[{arrayStride:nc,attributes:[{shaderLocation:0,offset:0,format:"unorm16x4"},{shaderLocation:1,offset:8,format:"snorm8x4"},{shaderLocation:2,offset:12,format:"uint32"},{shaderLocation:3,offset:16,format:"uint32"}]}];this.singlePipelines=this.makePipelineSet(!1,[]),this.pipeline=this.singlePipelines.main,this.pickPipeline=this.singlePipelines.pick,this.barrelPipeline=this.singlePipelines.barrel,this.barrelPickPipeline=this.singlePipelines.barrelPick}makeMainPipelines(e,s){let r=this.pipelineLayout,n=this.vertexBuffers,a=(c,l)=>this.makePipeline(r,e,this.format,n,`${c}${s}`,l),i=a("main",{stencil:tc,blend:!1}),o=a("main-blend");return{main:i,mark:this.stencil?a("main-mark",{stencil:Vx,blend:!1}):i,blend:o,translucent:a("main-translucent",{depthWrite:!1,cullMode:"back"}),mask:this.stencil?a("mask",{stencil:Hx}):o,maskCovered:this.stencil?a("mask-covered",{stencil:qx,constants:{COVERED:1}}):null}}createOccurrenceBuffer(e){return this.device.createBuffer({label:"occurrences",size:e*160,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}createListBuffer(e){return this.device.createBuffer({label:"visible-occurrences",size:e*4*Uint32Array.BYTES_PER_ELEMENT,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}growSlots(e){let s=new Uint32Array(e*5);s.set(this.slotArgs);let r=new Uint32Array(e).fill(4);r.set(this.slotClasses),this.slotArgs=s,this.slotClasses=r,this.slotCapacity=e,this.argsBuffer?.destroy?.(),this.classesBuffer?.destroy?.(),this.argsBuffer=this.device.createBuffer({label:"indirect-args",size:s.byteLength,usage:GPUBufferUsage.INDIRECT|GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.classesBuffer=this.device.createBuffer({label:"draw-classes",size:r.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.device.queue.writeBuffer(this.argsBuffer,0,s),this.device.queue.writeBuffer(this.classesBuffer,0,r),this.cull&&(this.cull.bindGroup=this.makeCullBindGroup()),this.bundleCache?.clear()}setSlot(e,s,r){this.slotArgs.fill(0,e*5,e*5+5),this.slotArgs[e*5]=s,this.slotClasses[e]=r,this.device.queue.writeBuffer(this.argsBuffer,e*20,this.slotArgs,e*5,5),this.device.queue.writeBuffer(this.classesBuffer,e*4,this.slotClasses,e,1)}allocSlot(e,s){let r=this.freeSlots.length?this.freeSlots.pop():this.nextSlot++;return r>=this.slotCapacity&&this.growSlots(this.slotCapacity*2),this.setSlot(r,e,s),r}get occurrenceCount(){return this.occurrenceMatrices.length}setOccurrences(e){let{matrices:s,keys:r,hiddenLayers:n,explode:a}=cf(e??[lt]),i=lf(this,s,r,n,a);if(i!=="none"){if(this.occurrenceMatrices=s,this.occurrenceKeys=r,this.occurrenceHiddenLayers=n,this.occurrenceExplode=a,this.identityOnly=!this.alwaysInstanced&&s.length===1&&la(s[0]),this.identityOnly||this.ensureInstancedPipelines(),s.length>this.occurrenceCapacity&&(this.occurrenceBuffer?.destroy?.(),this.listBuffer?.destroy?.(),this.occurrenceCapacity=Math.max(s.length,this.occurrenceCapacity*2),this.occurrenceBuffer=this.createOccurrenceBuffer(this.occurrenceCapacity),this.listBuffer=this.createListBuffer(this.occurrenceCapacity),this.cull&&(this.cull.lods.destroy(),this.cull.lods=this.createLodBuffer(this.occurrenceCapacity)),this.rebindAll()),s.length&&this.device.queue.writeBuffer(this.occurrenceBuffer,0,ca(s,n,a)),i==="moved"){this.invalidate();return}this.cull&&this.device.queue.writeBuffer(this.cull.lods,0,new Uint32Array(this.occurrenceCapacity).fill(Go)),this.selectedOccurrence>=s.length&&(this.selectedOccurrence=-1),this.bundleCache.clear(),this.invalidate()}}setOccurrenceHiddenLayers(e){this.occurrenceHiddenLayers=this.occurrenceMatrices.map((s,r)=>[...e?.[r]||[]].map(Number)),this.writeOccurrenceRecords()}setOccurrenceExplode(e){this.occurrenceExplode=this.occurrenceMatrices.map((s,r)=>e?.[r]?[...e[r]].map(Number):null),this.writeOccurrenceRecords()}writeOccurrenceRecords(){this.occurrenceMatrices.length&&this.device.queue.writeBuffer(this.occurrenceBuffer,0,ca(this.occurrenceMatrices,this.occurrenceHiddenLayers,this.occurrenceExplode)),this.invalidate()}setInnerCopperMode(e){this.setInnerCopperAtFull(!1),this.innerCopperMode!==e&&(this.innerCopperMode=e,this.invalidate())}setInnerCopperAtFull(e){if(this.innerCopperAtFull!==e){this.innerCopperAtFull=e;for(let s of this.entries)s.innerCopper&&(s.drawClass=Rf(s,e),this.setSlot(s.slot,s.indexCount,s.drawClass));this.invalidate()}}setBoardBounds(e){this.boardBounds=e?[...e]:null,this.invalidate()}setLodThresholds(e){this.lodThresholds=fa({...this.lodThresholds,...e}),this.invalidate()}setAnalytic(e){this.analytic&&this.analytic!==e&&this.analytic.destroy(),this.analytic=e||null,this.bundleCache.clear(),this.invalidate()}analyticView(e){if(!this.alwaysInstanced||this.occurrenceMatrices.length!==1)return e;let s=this.occurrenceMatrices[0];return la(s)?e:Dt(e,s)}setLodOverride(e){this.lodOverride=e==null?null:Number(e),this.invalidate()}createLodBuffer(e){return this.device.createBuffer({label:"occurrence-lods",size:e*Uint32Array.BYTES_PER_ELEMENT,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}createCull(){let e=this.device,s=this.shareFrom?.cull,r=i=>({visibility:GPUShaderStage.COMPUTE,buffer:{type:i}}),n=s?.layout||e.createBindGroupLayout({label:"cull",entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:"uniform"}},{binding:1,...r("read-only-storage")},{binding:2,...r("storage")},{binding:3,...r("storage")},{binding:4,...r("storage")},{binding:5,...r("storage")},{binding:6,...r("read-only-storage")}]}),a=s&&{layout:n,classify:s.classify,writeArgs:s.writeArgs};if(!a){let i=this.createShaderModule(uc,"cull"),o=e.createPipelineLayout({bindGroupLayouts:[n]});a={layout:n,classify:e.createComputePipeline({layout:o,compute:{module:i,entryPoint:"classify"}}),writeArgs:e.createComputePipeline({layout:o,compute:{module:i,entryPoint:"writeArgs"}})}}this.cull={...a,uniform:e.createBuffer({label:"cull-params",size:192,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),lods:this.createLodBuffer(this.occurrenceCapacity),counters:e.createBuffer({label:"cull-counters",size:16,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST}),readback:e.createBuffer({label:"cull-readback",size:16,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),scratch:new ArrayBuffer(192),reading:!1,readAt:0,bindGroup:null},e.queue.writeBuffer(this.cull.lods,0,new Uint32Array(this.occurrenceCapacity).fill(Go)),this.cull.bindGroup=this.makeCullBindGroup()}makeCullBindGroup(){return this.device.createBindGroup({layout:this.cull.layout,entries:[{binding:0,resource:{buffer:this.cull.uniform}},{binding:1,resource:{buffer:this.occurrenceBuffer}},{binding:2,resource:{buffer:this.cull.lods}},{binding:3,resource:{buffer:this.listBuffer}},{binding:4,resource:{buffer:this.cull.counters}},{binding:5,resource:{buffer:this.argsBuffer}},{binding:6,resource:{buffer:this.classesBuffer}}]})}createBox(){let e=[[[1,0,0],[[1,0,0],[1,1,0],[1,1,1],[1,0,1]]],[[-1,0,0],[[0,0,0],[0,0,1],[0,1,1],[0,1,0]]],[[0,1,0],[[0,1,0],[0,1,1],[1,1,1],[1,1,0]]],[[0,-1,0],[[0,0,0],[1,0,0],[1,0,1],[0,0,1]]],[[0,0,1],[[0,0,1],[1,0,1],[1,1,1],[0,1,1]]],[[0,0,-1],[[0,0,0],[0,1,0],[1,1,0],[1,0,0]]]],s=[],r=[];e.forEach(([l,d],f)=>{for(let y of d)s.push(...y,...l);let p=f*4;r.push(p,p+1,p+2,p,p+2,p+3)});let n=new Float32Array(s),a=new Uint16Array(r),i=this.device.createBuffer({label:"box-vertices",size:n.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),o=this.device.createBuffer({label:"box-indices",size:a.byteLength,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST});this.device.queue.writeBuffer(i,0,n),this.device.queue.writeBuffer(o,0,a);let c=this.device.createBuffer({size:xt,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});this.box={vertexBuffer:i,indexBuffer:o,indexCount:a.length,drawBuffer:c,bindGroup:this.makeBindGroup(c),scratch:new Float32Array(xt/4)},this.setSlot(1,a.length,3)}writeBoxDraw(){let e=this.box.scratch,[s,r,n,a,i,o]=this.boardBounds;e.fill(0),e.set(this.boxColor,0),e.set([a-s,i-r,o-n,0],4),e.set([s,r,n,0],8),this.device.queue.writeBuffer(this.box.drawBuffer,0,e)}encodeCull(e,s){let r=this.cull,n=new Float32Array(r.scratch),a=new Uint32Array(r.scratch);n.fill(0),ha(s.matrix).forEach((u,g)=>n.set(u,g*4));let i=s.lod;i&&n.set([...i.eye,i.orthographic?0:1],24);let o=this.boardBounds||[-1e6,-1e6,-1e6,1e6,1e6,1e6];n.set([o[0],o[1],o[2],0,o[3],o[4],o[5],0],28);let{fullPx:c,boardPx:l,boxPx:d,keep:f}=this.lodThresholds;n.set([i?.pixelScale||0,c,d,f],36);let p=this.lodOverride!=null?this.lodOverride+1:!i||!this.boardBounds?ua+1:0;a.set([this.occurrenceMatrices.length,this.selectedOccurrence+1,p,this.nextSlot],40),a[44]=this.barrels?.instanceCount||0,n[45]=l,this.device.queue.writeBuffer(r.uniform,0,r.scratch),e.clearBuffer(r.counters);let y=e.beginComputePass({label:"cull"});y.setBindGroup(0,r.bindGroup),y.setPipeline(r.classify),y.dispatchWorkgroups(Math.ceil(this.occurrenceMatrices.length/64)),y.setPipeline(r.writeArgs),y.dispatchWorkgroups(Math.ceil(this.nextSlot/64)),y.end();let b=performance.now();return!r.reading&&b-r.readAt>250?(e.copyBufferToBuffer(r.counters,0,r.readback,0,16),r.readAt=b,!0):!1}readCullCounts(){let e=this.cull;e.reading=!0;let s=this.occurrenceMatrices.length;e.readback.mapAsync(GPUMapMode.READ).then(()=>{let[r,n,a,i]=new Uint32Array(e.readback.getMappedRange().slice(0));e.readback.unmap(),this.cullCounts={full:r,board:n-r,body:a-n,box:i,culled:Math.max(0,s-a-i)}}).catch(()=>{}).finally(()=>{e.reading=!1})}countFor(e){if(this.identityOnly)return e===2?this.barrels?.instanceCount||0:e===3?0:1;let{full:s,board:r,body:n,box:a}=this.cullCounts;return e===5?s+r+n:e===0?s+r:e===1?s:e===2?(s+r)*(this.barrels?.instanceCount||0):a}targetMemoryBytes(){let e=(this.canvas?.width||0)*(this.canvas?.height||0),s=this.stencil?8:4,r=this.sampleCount||1,n=s*r+(r>1?4*r+s:0)+8;return e*n}gpuMemoryBytes(){let e=0;for(let s of this.entries)e+=(s.vertexAllocation?.size||0)+(s.indexAllocation?.size||0);this.shareFrom||(e+=this.arenaSlackBytes());for(let s of[this.barrels?.vertexBuffer,this.barrels?.indexBuffer,this.barrels?.instanceBuffer,this.barrelRecordBuffer,this.occurrenceBuffer,this.placementBuffer,this.drawSlotBuffer,this.listBuffer,this.argsBuffer,this.classesBuffer,this.featureMaskBuffer,this.netMaskBuffer,this.cull?.lods])e+=s?.size||0;return e+=this.analytic?.gpuMemoryBytes()||0,e+=this.meshOverlay?.gpuMemoryBytes()||0,e+=this.targetMemoryBytes(),e+=this.highlightPass?.gpuMemoryBytes()||0,e}gpuMemoryBreakdown(){let e={},s=0,r=0;for(let l of this.entries){let d=l.vertexAllocation?.size||0,f=l.indexAllocation?.size||0;s+=d,r+=f;let p=l.kind==="copper"?`copper:${l.layerId??"?"}`:l.boardRole?`${l.kind}:${l.boardRole}`:l.kind||"other";e[p]=(e[p]||0)+d+f}let n=[this.barrels?.vertexBuffer,this.barrels?.indexBuffer,this.barrels?.instanceBuffer,this.barrelRecordBuffer].reduce((l,d)=>l+(d?.size||0),0),a=[this.occurrenceBuffer,this.placementBuffer,this.drawSlotBuffer,this.listBuffer,this.argsBuffer,this.classesBuffer,this.featureMaskBuffer,this.netMaskBuffer,this.cull?.lods].reduce((l,d)=>l+(d?.size||0),0),i=this.shareFrom?null:this.arenaStats(),o=this.analytic?.gpuMemoryBytes()||0,c=this.meshOverlay?.gpuMemoryBytes()||0;return{vertex:s,index:r,geometry:e,barrels:n,occurrences:a,analytic:o,mesh:c,targets:this.targetMemoryBytes(),entries:this.entries.length,arena:i}}ensureInstancedPipelines(){if(!this.instancedPipelines){if(this.shareFrom){this.shareFrom.ensureInstancedPipelines(),this.instancedPipelines=this.shareFrom.instancedPipelines,this.createBox(),this.createCull();return}this.instancedPipelines=this.makePipelineSet(!0,[]),this.createBox(),this.createCull()}}makePipelineSet(e,s,r=this.sampleCount){let n=this.activeSampleCount;this.activeSampleCount=r;try{let a=this.pipelineLayout,i=Vo(s),o=p=>Ma(p,e,s),c=i?`+${i}`:"",l=r!==this.sampleCount?`-s${r}`:"",d=`${e?"-instanced":""}${c}${l}`,f={...this.makeMainPipelines(o("main"),d),pick:this.makePipeline(a,o("pick"),Ts,this.vertexBuffers,`pick${d}`),barrel:this.makeBarrelPipeline(a,o("barrel"),this.format,`barrel${d}`,!e),barrelPick:this.makeBarrelPipeline(a,o("barrelPick"),Ts,`barrel-pick${d}`,!e)};return e&&(f.box=this.makePipeline(a,o("box"),this.format,_f,`box${c}${l}`),f.boxPick=this.makePipeline(a,o("boxPick"),Ts,_f,`box-pick${c}${l}`)),this.pipelineSetKinds.set(f,{instanced:e,features:Cr(s),key:i,sampleCount:r}),f}finally{this.activeSampleCount=n}}setShaderFeatures(e=[]){let s=Cr(e),r=Vo(s);r!==this.shaderFeatureKey&&(this.shaderFeatures=s,this.shaderFeatureKey=r,this.bundleCache.clear(),this.invalidate())}pipelinesFor(e,s=this.activeSampleCount||this.sampleCount){let r=this.shareFrom||this;if(e&&this.ensureInstancedPipelines(),s===r.sampleCount){if(!this.shaderFeatureKey)return e?r.instancedPipelines:r.singlePipelines;let i=`${e?"instanced":"single"}|${this.shaderFeatureKey}`,o=r.featurePipelineSets.get(i);return o||(o=r.makePipelineSet(e,this.shaderFeatures,s),r.featurePipelineSets.set(i,o)),o}let n=`${e?"instanced":"single"}|${this.shaderFeatureKey}|s${s}`,a=r.featurePipelineSets.get(n);return a||(a=r.makePipelineSet(e,this.shaderFeatures,s),r.featurePipelineSets.set(n,a)),a}drawSet(e=this.activeSampleCount||this.sampleCount){return this.identityOnly?{pipelines:this.pipelinesFor(!1,e),indirect:!1,barrelInstances:this.barrels?.instanceCount||0}:{pipelines:this.pipelinesFor(!0,e),indirect:!0,barrelInstances:0}}drawEntry(e,s,r){e.setBindGroup(0,s.bindGroup);let n=s.vertexAllocation,a=s.indexAllocation;e.setVertexBuffer(0,n.buffer,n.offset,n.size),e.setIndexBuffer(a.buffer,s.indexFormat,a.offset,a.size),r?e.drawIndexedIndirect(this.argsBuffer,s.slot*20):e.drawIndexed(s.indexCount,s.placementCount||1)}drawBarrels(e,s,r,n){e.setPipeline(s),e.setBindGroup(0,this.barrels.bindGroup),e.setVertexBuffer(0,this.barrels.vertexBuffer),e.setVertexBuffer(1,this.barrels.instanceBuffer),e.setIndexBuffer(this.barrels.indexBuffer,"uint16"),r?e.drawIndexedIndirect(this.argsBuffer,0):e.drawIndexed(this.barrels.indexCount,n)}drawBox(e,s){!this.box||!this.boardBounds||(this.writeBoxDraw(),e.setPipeline(s),e.setBindGroup(0,this.box.bindGroup),e.setVertexBuffer(0,this.box.vertexBuffer),e.setIndexBuffer(this.box.indexBuffer,"uint16"),e.drawIndexedIndirect(this.argsBuffer,20))}createNetMaskBuffer(e){return this.device.createBuffer({label:"net-emphasis-mask",size:e*Uint32Array.BYTES_PER_ELEMENT,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}uploadNetMask(){let e;if(this.occurrenceEmphasis&&!this.identityOnly){let r=Bd(this.occurrenceEmphasis);this.emphasisStride=r.stride,e=r.data}else this.emphasisStride=0,e=_d(this.emphasizedNetIds,this.netMaskCapacity,Er,this.netColorSlots);if(e.length>this.netMaskCapacity){this.netMaskBuffer?.destroy?.();let r=this.netMaskCapacity;for(;r<e.length;)r*=2;this.netMaskCapacity=r,this.netMaskBuffer=this.createNetMaskBuffer(r),this.rebindAll()}let s=new Uint32Array(this.netMaskCapacity);s.set(e),this.device.queue.writeBuffer(this.netMaskBuffer,0,s)}setOccurrenceEmphasis(e,{dimCopper:s=!1}={}){let r=Array.isArray(e)&&e.some(n=>n&&n.size);this.occurrenceEmphasis=r?e.map(n=>n&&n.size?new Map(n):null):null,this.dimCopper=!!s,this.uploadNetMask(),this.invalidate()}get netHighlightActive(){return!!(this.emphasizedNetIds.size||this.occurrenceEmphasis||this.dimCopper)}setEmphasizedNetIds(e){this.emphasizedNetIds=Sr(e),this.netColorSlots=Rd(this.netColorSlots||new Map,this.emphasizedNetIds),this.occurrenceEmphasis=null;let s=Id(this.emphasizedNetIds,this.netMaskCapacity);s!==this.netMaskCapacity&&(this.netMaskBuffer?.destroy?.(),this.netMaskCapacity=s,this.netMaskBuffer=this.createNetMaskBuffer(s),this.rebindAll()),this.uploadNetMask(),this.invalidate()}rebindAll(){for(let e of this.entries)e.bindGroup=this.makeBindGroup(this.drawSlotBuffer,e.drawSlot*xt);this.barrels&&(this.barrels.bindGroup=this.makeBindGroup(this.barrels.drawBuffer)),this.box&&(this.box.bindGroup=this.makeBindGroup(this.box.drawBuffer)),this.cull&&(this.cull.bindGroup=this.makeCullBindGroup()),this.bundleCache.clear()}createFeatureMaskBuffer(e){return this.device.createBuffer({label:"feature-visibility-mask",size:e*Uint32Array.BYTES_PER_ELEMENT,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}createDrawSlotBuffer(e){return this.device.createBuffer({label:"draw-uniforms",size:e*xt,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})}allocateDrawSlot(){if(this.freeDrawSlots.length)return this.freeDrawSlots.pop();if(this.nextDrawSlot>=this.drawSlotCapacity){let e=this.drawSlotCapacity*2,s=new Float32Array(e*Vs);s.set(this.drawStaging),this.drawSlotBuffer.destroy?.(),this.drawSlotCapacity=e,this.drawSlotBuffer=this.createDrawSlotBuffer(e),this.drawStaging=s,this.drawStagingU32=new Uint32Array(s.buffer),this.rebindAll()}return this.nextDrawSlot++}flushDraws(e){if(!e.length)return;let s=1/0,r=-1;for(let n of e)s=Math.min(s,n.drawSlot),r=Math.max(r,n.drawSlot);this.device.queue.writeBuffer(this.drawSlotBuffer,s*xt,this.drawStaging,s*Vs,(r-s+1)*Vs)}invalidate(){this.version+=1,this.drawStateCache=null}setBarrelColor(e){this.barrelColor=[...e],this.invalidate()}makeBindGroup(e,s=0){return this.device.createBindGroup({layout:this.bindGroupLayout,entries:[{binding:0,resource:{buffer:this.globalBuffer}},{binding:1,resource:{buffer:e,offset:s,size:xt}},{binding:2,resource:{buffer:this.layerOffsetBuffer}},{binding:3,resource:{buffer:this.featureMaskBuffer}},{binding:4,resource:{buffer:this.netMaskBuffer}},{binding:5,resource:{buffer:this.occurrenceBuffer}},{binding:6,resource:{buffer:this.barrelRecordBuffer}},{binding:7,resource:{buffer:this.listBuffer}},{binding:8,resource:{buffer:this.placementBuffer}}]})}uploadFeatureMask(){let e=bf(this.hiddenFeatureIds,this.featureMaskCapacity);this.device.queue.writeBuffer(this.featureMaskBuffer,0,e)}setHiddenFeatureIds(e){this.hiddenFeatureIds=ba(e);let s=pf(this.hiddenFeatureIds,this.featureMaskCapacity);s!==this.featureMaskCapacity&&(this.featureMaskBuffer?.destroy?.(),this.featureMaskCapacity=s,this.featureMaskBuffer=this.createFeatureMaskBuffer(s),this.rebindAll()),this.uploadFeatureMask(),this.bundleCache.clear(),this.invalidate()}depthStencilState(e=null,s=!0){let r={format:this.depthFormat,depthWriteEnabled:s,depthCompare:"greater"};return this.stencil&&e&&(r.stencilFront=e,r.stencilBack=e),r}makePipeline(e,s,r,n,a,i={}){let o=this.createShaderModule(s,a);return this.device.createRenderPipeline({layout:e,vertex:{module:o,entryPoint:"vs",buffers:n},fragment:{module:o,entryPoint:"fs",...i.constants?{constants:i.constants}:{},targets:[{format:r,blend:r===Ts||i.blend===!1?void 0:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"triangle-list",cullMode:i.cullMode??"none"},depthStencil:this.depthStencilState(i.stencil,i.depthWrite??!0),multisample:{count:this.samplesFor(r)}})}makeBarrelPipeline(e,s,r,n,a=!0){let i=this.createShaderModule(s,n);return this.device.createRenderPipeline({layout:e,vertex:{module:i,entryPoint:"vs",buffers:[{arrayStride:28,attributes:[{shaderLocation:0,offset:0,format:"float32x3"},{shaderLocation:1,offset:12,format:"float32x3"},{shaderLocation:2,offset:24,format:"float32"}]},...a?[mf]:[]]},fragment:{module:i,entryPoint:"fs",targets:[{format:r,blend:void 0}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:this.depthStencilState(),multisample:{count:this.samplesFor(r)}})}samplesFor(e){return e===Ts?1:this.activeSampleCount||this.sampleCount}createShaderModule(e,s){let r=this.device.createShaderModule({label:`pcb-${s}`,code:e});return typeof r.getCompilationInfo=="function"&&r.getCompilationInfo().then(n=>{let a=[...n.messages||[]];if(a.length){console.groupCollapsed(`WebGPU shader compilation info: pcb-${s}`);for(let i of a)console[i.type==="error"?"error":"warn"](`${i.type} ${i.lineNum}:${i.linePos} ${i.message}`);console.groupEnd()}}),r}resize(){let e=Math.min(devicePixelRatio||1,2),s=Math.max(1,Math.floor(this.canvas.clientWidth*e)),r=Math.max(1,Math.floor(this.canvas.clientHeight*e));if(this.canvas.width===s&&this.canvas.height===r)return;this.canvas.width=s,this.canvas.height=r,this.depth?.destroy(),this.colorTarget?.destroy(),this.pickDepth?.destroy(),this.pickTexture?.destroy();let n=this.sampleCount;this.depth=this.device.createTexture({label:"depth",size:[s,r],format:this.depthFormat,sampleCount:n,usage:GPUTextureUsage.RENDER_ATTACHMENT}),this.depthView=this.depth.createView(),this.colorTarget=n>1?this.device.createTexture({label:"color-msaa",size:[s,r],format:this.format,sampleCount:n,usage:GPUTextureUsage.RENDER_ATTACHMENT}):null,this.colorTargetView=this.colorTarget?this.colorTarget.createView():null,this.pickDepth=n>1?this.device.createTexture({label:"pick-depth",size:[s,r],format:this.depthFormat,usage:GPUTextureUsage.RENDER_ATTACHMENT}):this.depth,this.pickDepthView=n>1?this.pickDepth.createView():this.depthView,this.pickTexture=this.device.createTexture({size:[s,r],format:Ts,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC}),this.pickTextureView=this.pickTexture.createView()}addPrimitive(e,s){let r=e.position.length/3,n=new ArrayBuffer(r*nc),a=new Uint32Array(n),i=new Uint16Array(n),o=new Int8Array(n),c=s1(e.position);for(let m=0;m<r;m+=1){let w=m*5,v=m*3;r1(i,w*2,e.position,v,c),n1(o,(w+2)*4,e.normal,v),a[w+3]=e.netId[m]||0,a[w+4]=e.objectFeatureId[m]||0}let l=this.arenas(),d=l.vertex.alloc(n.byteLength);l.vertex.write(d,n);let{indices:f,format:p}=a1(e.indices,r),y=l.index.alloc(f.byteLength);l.index.write(y,f);let b=this.allocateDrawSlot(),u=this.makeBindGroup(this.drawSlotBuffer,b*xt),g=Rf(s,this.innerCopperAtFull),h={...s,drawClass:g,slot:this.allocSlot(e.indices.length,s.placements?Qx|s.placements<<3:g),placementCount:s.placements||0,placementBase:0,bounds:e.bounds||s.bounds||null,id:this.nextEntryId++,vertexAllocation:d,indexAllocation:y,quantMin:c.min,quantSize:c.size,indexFormat:p,indexCount:e.indices.length,drawSlot:b,bindGroup:u};return this.entries.push(h),this.bundleCache.clear(),this.invalidate(),h}arenas(){let e=this.shareFrom||this;return e.geometryArenas??={vertex:new Nr(e.device,GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST,"geometry-vertices"),index:new Nr(e.device,GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST,"geometry-indices")},e.geometryArenas}arenaSlackBytes(){let e=this.geometryArenas;return e?e.vertex.reservedBytes()-e.vertex.usedBytes+e.index.reservedBytes()-e.index.usedBytes:0}arenaStats(){let e=this.geometryArenas;if(!e)return{chunks:0,reserved:0,used:0};let s=r=>r.chunks.reduce((n,a)=>n+a.free.filter(i=>i.offset+i.size<a.size).reduce((i,o)=>i+o.size,0),0);return{chunks:e.vertex.chunks.length+e.index.chunks.length,reserved:e.vertex.reservedBytes()+e.index.reservedBytes(),used:e.vertex.usedBytes+e.index.usedBytes,holes:s(e.vertex)+s(e.index)}}ghostPipeline(e,s){let r=this.componentPipelines(e),n=s?"ghost":"bakedGhost";if(!r[n]){let a=this.shareFrom||this,{instanced:i,features:o,key:c,sampleCount:l=a.sampleCount}=a.pipelineSetKinds.get(e),d=a.activeSampleCount;a.activeSampleCount=l;try{r[n]=a.makePipeline(a.pipelineLayout,Ma(s?"component":"main",i,o),a.format,a.vertexBuffers,`${s?"component":"baked"}-ghost${i?"-instanced":""}${c?`+${c}`:""}${l!==a.sampleCount?`-s${l}`:""}`,{stencil:tc,depthWrite:!1})}finally{a.activeSampleCount=d}}return r[n]}componentPipelines(e){let s=this.shareFrom||this,r=s.componentPipelineSets.get(e);if(!r){let{instanced:n,features:a,key:i,sampleCount:o=s.sampleCount}=s.pipelineSetKinds.get(e),c=s.pipelineLayout,l=s.vertexBuffers,d=Ma("component",n,a),f=Ma("componentPick",n,a),p=`${n?"-instanced":""}${i?`+${i}`:""}${o!==s.sampleCount?`-s${o}`:""}`,y=s.activeSampleCount;s.activeSampleCount=o;try{r={main:s.makePipeline(c,d,s.format,l,`component${p}`,{stencil:tc,blend:!1}),blend:s.makePipeline(c,d,s.format,l,`component-blend${p}`),pick:s.makePipeline(c,f,Ts,l,`component-pick${p}`)}}finally{s.activeSampleCount=y}s.componentPipelineSets.set(e,r)}return r}addInstancedPrimitives(e){let s=e.map(({primitive:r,placements:n,metadata:a})=>{let i=this.addPrimitive(r,{...a,placements:n.length});return i.placementRecords=n,i});return this.writePlacements(),s}writePlacements(){let e=this.entries.filter(o=>o.placementRecords),s=e.reduce((o,c)=>o+c.placementRecords.length,0),r=new ArrayBuffer(Math.max(1,s)*sc),n=new Float32Array(r),a=new Uint32Array(r),i=0;for(let o of e){o.placementBase=i;for(let c of o.placementRecords){let l=i*(sc/4);n.set(c.rows,l),a[l+12]=c.featureId||0,i+=1}}this.placementBuffer.size<r.byteLength&&(this.placementBuffer.destroy?.(),this.placementBuffer=this.device.createBuffer({label:"component-placements",size:r.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.rebindAll()),this.device.queue.writeBuffer(this.placementBuffer,0,r),this.invalidate()}removeEntries(e){if(!e?.length)return;let s=new Set(e.map(r=>r.id));for(let r of e){let n=this.arenas();r.vertexAllocation&&n.vertex.free(r.vertexAllocation),r.indexAllocation&&n.index.free(r.indexAllocation),this.freeDrawSlots.push(r.drawSlot),r.slot!=null&&(this.setSlot(r.slot,0,4),this.freeSlots.push(r.slot))}this.entries=this.entries.filter(r=>!s.has(r.id)),e.some(r=>r.placementRecords)&&this.writePlacements(),this.bundleCache.clear(),this.invalidate()}prewarmInteractive(){let e=this.shareFrom||this;if(e._interactivePrewarmed||e.sampleCount<=1||e.disposed)return;e._interactivePrewarmed=!0;let s=()=>{if(!e.disposed)try{e.pipelinesFor(!1,1)}catch{}};typeof requestIdleCallback=="function"?requestIdleCallback(s,{timeout:250}):setTimeout(s,16)}dispose(){this.disposed=!0,this.highlightPass?.dispose(),this.highlightPass=null,this.meshOverlay?.destroy(),this.meshOverlay=null,this.removeEntries(this.entries),this.shareFrom||(this.geometryArenas?.vertex.destroy(),this.geometryArenas?.index.destroy(),this.geometryArenas=null),this.barrels&&(this.barrels.vertexBuffer?.destroy?.(),this.barrels.indexBuffer?.destroy?.(),this.barrels.instanceBuffer?.destroy?.(),this.barrels.drawBuffer?.destroy?.(),this.barrels=null),this.depth?.destroy(),this.colorTarget?.destroy(),this.pickDepth!==this.depth&&this.pickDepth?.destroy(),this.insetColor?.texture.destroy(),this.pickTexture?.destroy(),this.featureMaskBuffer?.destroy?.(),this.occurrenceBuffer?.destroy?.(),this.barrelRecordBuffer?.destroy?.(),this.listBuffer?.destroy?.(),this.argsBuffer?.destroy?.(),this.classesBuffer?.destroy?.();for(let e of[this.box?.vertexBuffer,this.box?.indexBuffer,this.box?.drawBuffer,this.cull?.uniform,this.cull?.lods,this.cull?.counters,this.cull?.readback])e?.destroy?.();this.box=null,this.cull=null,this.drawSlotBuffer?.destroy?.(),this.depth=null,this.depthView=null,this.colorTarget=null,this.colorTargetView=null,this.pickDepth=null,this.pickDepthView=null,this.insetColor=null,this.pickTexture=null,this.pickTextureView=null,this.featureMaskBuffer=null,this.drawStateCache=null,this.bundleCache.clear()}setBarrels(e){if(!e?.length)return;let s=Cf,r=[],n=[],a=(u,g,h)=>{let m=r.length/7;for(let w=0;w<s;w+=1){let v=Math.PI*2*(w+.5)/s,x=Math.cos(v),T=Math.sin(v),[S,A,N]=h(x,T);r.push(x,T,g,S,A,N,u)}return m},i=(u,g)=>{for(let h=0;h<s;h+=1){let m=(h+1)%s;n.push(u+h,u+m,g+m,u+h,g+m,g+h)}};for(let u of[0,1]){let g=u?(h,m)=>[-h,-m,0]:(h,m)=>[h,m,0];i(a(u,0,g),a(u,1,g))}for(let[u,g]of[[0,1],[1,-1]]){let h=()=>[0,0,g];i(a(0,u,h),a(2,u,h))}let o=new Float32Array(r),c=new Uint16Array(n),l=vf(e),d=this.device.createBuffer({size:o.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),f=this.device.createBuffer({size:c.byteLength,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST}),p=this.device.createBuffer({size:l.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});this.device.queue.writeBuffer(d,0,o),this.device.queue.writeBuffer(f,0,c),this.device.queue.writeBuffer(p,0,l);let y=xf(e);this.barrelRecordBuffer?.destroy?.(),this.barrelRecordBuffer=this.device.createBuffer({label:"barrel-records",size:y.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.device.queue.writeBuffer(this.barrelRecordBuffer,0,y);let b=this.device.createBuffer({size:xt,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});this.barrels={records:e,vertexBuffer:d,indexBuffer:f,instanceBuffer:p,indexCount:c.length,instanceCount:e.length,drawBuffer:b,bindGroup:null},this.setSlot(0,c.length,2),this.rebindAll(),this.invalidate()}uploadLayerOffsetsIfChanged(e){if(!e)return;let s=!this.layerOffsetsUploaded,r=Math.min(256,e.length);if(!s){for(let n=0;n<r;n+=1)if(e[n]!==this.lastLayerOffsets[n]){s=!0;break}}if(s){this.lastLayerOffsets.fill(0);for(let n=0;n<r;n+=1)this.lastLayerOffsets[n]=e[n];this.layerOffsetsUploaded=!0,this.layerOffsetsVersion+=1,this.device.queue.writeBuffer(this.layerOffsetBuffer,0,e)}}render(e){let{panels:s,layerOffsets:r}=e;this.resize(),this.uploadLayerOffsetsIfChanged(r);let n=this.context.getCurrentTexture().createView(),a=0,i=0,o=!!(e.highlight&&s.length===1&&!e.compareMode&&this.identityOnly),c=o&&!e.xray?e:{...e,selectionOutline:!1},l=!!(e.interactive&&this.sampleCount>1&&!e.compareMode&&s.length===1&&!this.meshOverlay?.shown&&!this.relief?.ready&&!this.analytic?.arrows&&(this.pickDepthView||this.pickDepth)),d=this.activeSampleCount;this.activeSampleCount=l?1:this.sampleCount;try{s.forEach((f,p)=>{let y=this.device.createCommandEncoder(),b=!this.identityOnly&&this.encodeCull(y,f),u=y.beginRenderPass({colorAttachments:[this.colorAttachment(n,p===0,p===s.length-1)],depthStencilAttachment:this.depthAttachment()}),g=Sa(f.viewport,this.canvas.width,this.canvas.height);u.setViewport(g.x,g.y,g.width,g.height,0,1),u.setScissorRect(g.x,g.y,g.width,g.height),this.analytic&&(this.analytic.viewport=g);let h=this.encodeDraws(u,f,c);a+=h.triangles,i+=h.draws,u.end(),this.device.queue.submit([y.finish()]),b&&this.readCullCounts()})}finally{this.activeSampleCount=d}this.frameStats={triangles:Math.round(a),draws:i},o?this.renderHighlight(e):this.highlightPass?.targets&&this.highlightPass.destroyTargets()}renderHighlight(e,s=this){let[r]=e.panels,{width:n,height:a}=this.canvas;s.highlightPass||=new va(s);let i=s.highlightPass,o=i.ensure(n,a),c=Sa(r.viewport,n,a),l=this.canvas.clientWidth?n/this.canvas.clientWidth:1,d=Math.ceil(c1*l),f=this.highlightBox(e),p=f===void 0?c:f&&u1(f,this.analyticView(r.matrix),c,d);if(!p){this.frameStats.highlightDraws=0,this.frameStats.highlightPixels=0;return}let y=this.device.createCommandEncoder({label:"highlight"}),b={view:o.depthView,depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard"};this.stencil&&Object.assign(b,{stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"});let u=y.beginRenderPass({colorAttachments:[{view:o.idsView,clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:b});u.setViewport(c.x,c.y,c.width,c.height,0,1),u.setScissorRect(p.x,p.y,p.width,p.height),this.analytic&&(this.analytic.viewport=c);let g=this.encodeHighlightIds(u,r,e);u.end(),this.frameStats.highlightDraws=g+1,this.frameStats.highlightPixels=p.width*p.height;let h=e.xray?0:e.selectedFeatureId||0;i.write({width:n,height:a,ping:e.pingAge??99,scale:l,feature:h});let m=y.beginRenderPass({colorAttachments:[{view:s.context.getCurrentTexture().createView(),loadOp:"load",storeOp:"store"}]});m.setScissorRect(p.x,p.y,p.width,p.height),m.setPipeline(i.pipeline),m.setBindGroup(0,i.bindGroup(this.analytic?.netsBuffer,this.netMaskBuffer)),m.draw(3),m.end(),this.device.queue.submit([y.finish()])}litNets(e){let s=new Set(this.occurrenceEmphasis?this.occurrenceEmphasis[0]?.keys():this.emphasizedNetIds);return e&&s.add(Number(e)),s}selectedEntries(e,s=null){return e?this.entries.filter(r=>r.kind==="component"&&(r.placementRecords?r.placementRecords.some(n=>n.featureId===e):!s||!r.bounds||l1(r.bounds,s))):[]}highlightBox(e){if(e.xray)return this.analytic?this.analytic.litExtent(this.litNets(e.activeNetId),e.layerOffsets):void 0;if(e.selectedBox)return e.selectedBox;let s=null;for(let r of this.selectedEntries(e.selectedFeatureId,null)){if(!r.placementRecords||!r.bounds)return;for(let n of r.placementRecords){if(n.featureId!==e.selectedFeatureId)continue;let a=d1(n.rows,r.bounds);s=s?[0,1,2].map(i=>Math.min(s[i],a[i])).concat([3,4,5].map(i=>Math.max(s[i],a[i]))):a}}return s}encodeHighlightIds(e,s,r){if(this.writeGlobals(s.matrix,r.activeNetId,s.layerId,r.time,r.selectedFeatureId),r.xray){if(!this.analytic)return 0;let o=s.layerId?new Set([s.layerId]):r.visibleLayers;return this.analytic.encodeInto(e,r.layerOffsets,o,!0,{matrix:this.analyticView(s.matrix),panelLayer:s.layerId,isolateNet:!0,showBoard:!1,onlySlices:this.analytic.litFacingSlices(this.litNets(r.activeNetId),o)})}let{pipelines:n,indirect:a}=this.drawSet(),i=this.selectedEntries(r.selectedFeatureId,r.selectedBox).filter(o=>this.visible(o,s.layerId,r.visibleLayers,r.showBoard,r.showComponents,r.componentOpacity,!1,r.visibleTileIds));for(let o of i)this.writeDraw(o,r.activeNetId,r.componentOpacity,r.boardOpacity,r.isolateNet,!1,null);this.flushDraws(i),this.drawStateCache=null;for(let o of i)e.setPipeline(o.placementCount?this.componentPipelines(n).pick:n.pick),this.drawEntry(e,o,a);return i.length}analyticFlatLayers(e){if(!this.analytic||!e.compareMode)return[];let s=[];for(let r of e.visibleLayers||[]){let n=this.analytic.layerZ(Number(r));n!==null&&s.push({layerId:Number(r),offset:e.compareOffsets?.get(r)||e.compareOffsets?.get(Number(r))||[0,0,0],z:n})}return s}encodeFlatLayers(e,s,r,n,a){let i=new Map(r.map(l=>[l.layerId,l])),o={matrix:s,flat:i,isolateNet:n,showBoard:!1},c=this.innerCopperMode;this.innerCopperMode="all";try{return this.analytic.encodeInto(e,e1,new Set(i.keys()),a,o)}finally{this.innerCopperMode=c}}renderInto(e,s,r){if(!this.identityOnly)throw new Error("renderInto: one-board renderer only");let n=this.device.createCommandEncoder({label:"inset"}),a={view:e.depthView,depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard"};this.stencil&&Object.assign(a,{stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"});let i=n.beginRenderPass({colorAttachments:[this.colorAttachment(e.colorView,!0,!0,this.insetColorView(e.width,e.height))],depthStencilAttachment:a}),o=Sa(s.viewport,e.width,e.height);i.setViewport(o.x,o.y,o.width,o.height,0,1),i.setScissorRect(o.x,o.y,o.width,o.height),this.analytic&&(this.analytic.viewport=o);let c=this.encodeDraws(i,s,r);return i.end(),this.device.queue.submit([n.finish()]),c}encodeDraws(e,s,{activeNetId:r,selectedFeatureId:n,time:a,visibleLayers:i,showBoard:o,showComponents:c,showPaste:l=!0,componentOpacity:d,boardOpacity:f,isolateNet:p,compareMode:y=!1,compareOffsets:b=new Map,layerAlphas:u=null,visibleTileIds:g=null,layerOffsets:h=null,xray:m=!1,xrayParts:w=null,selectionOutline:v=!1,interactive:x=!1,quiet:T=!1,haze:S,faintFaces:A,deferNets:N=!1}){let R=0,_=0,C=null;if(this.stencil&&e.setStencilReference(1),this.writeGlobals(s.matrix,r,s.layerId,a,v?0:n),this.relief?.ready&&!y)return{triangles:this.relief.vertexCount/3,draws:this.relief.encode(e,s.matrix)};let{pipelines:I,indirect:B,barrelInstances:P}=this.drawSet(),F=!l||!!(r||this.netHighlightActive),V=!!(m&&!y),W=y||!!b?.size||!!u?.size,G=this.drawStateCache,Z=(oe,Q)=>{if(!Q)return oe===null;if(!oe||oe.length!==Q.size)return!1;for(let O=0;O<oe.length;O+=1)if(!Q.has(oe[O]))return!1;return!0},ne=!W&&G!==null&&G.version===this.version&&G.panelLayer===s.layerId&&G.showBoard===o&&G.showComponents===c&&G.hidePaste===F&&G.ghosting===V&&G.componentOpacity===d&&G.boardOpacity===f&&G.isolateNet===p&&Z(G.visibleLayers,i)&&G.visibleTileIds===g&&G.xrayParts===w&&G.layerOffsetsVersion===this.layerOffsetsVersion&&G.indirect===B&&G.shaderFeatureKey===this.shaderFeatureKey&&G.sampleCount===(this.activeSampleCount||this.sampleCount),Y,ee,ie,he,le=null;if(ne)({visibleEntries:Y,ghostEntries:ee,opaqueEntries:ie,blendedEntries:he,opaqueBundle:le}=G);else{Y=this.entries.filter(Q=>this.visible(Q,s.layerId,i,o,c,d,y,g)&&!(F&&Q.boardRole==="paste")&&!(Q.side&&this.hiddenBoardLayers?.has(`${Q.boardRole}:${Q.side}`))),ee=V?Y.filter(Q=>Q.kind==="component"&&(!w||!Q.placementRecords||Q.placementRecords.some(O=>w.has(O.featureId)))):[];let oe=Q=>Q.kind==="component"&&d<.999||Q.kind==="board"&&Q.boardRole!=="paste"&&f<.999||u!=null&&(u.get(Q.layerId)??1)<.999;ie=Y.filter(Q=>!ka(Q)&&!oe(Q)&&!(V&&Q.kind==="component")).sort((Q,O)=>+!!Q.stencilMark-+!!O.stencilMark),he=Y.filter(Q=>(ka(Q)||oe(Q))&&!(V&&Q.kind==="component")).sort((Q,O)=>ka(Q)-ka(O));for(let Q of Y)this.writeDraw(Q,r,d,f,p,y,b.get(Q.layerId),u?.get(Q.layerId)??1);this.flushDraws(Y),ie.length>4&&typeof this.device.createRenderBundleEncoder=="function"&&(le=this.renderBundle(ie,s.layerId)),W?this.drawStateCache=null:this.drawStateCache={version:this.version,panelLayer:s.layerId,showBoard:o,showComponents:c,hidePaste:F,ghosting:V,componentOpacity:d,boardOpacity:f,isolateNet:p,visibleLayers:i?[...i]:null,visibleTileIds:g,xrayParts:w,layerOffsetsVersion:this.layerOffsetsVersion,indirect:B,shaderFeatureKey:this.shaderFeatureKey,sampleCount:this.activeSampleCount||this.sampleCount,visibleEntries:Y,ghostEntries:ee,opaqueEntries:ie,blendedEntries:he,opaqueBundle:le}}le?e.executeBundles([le]):this.drawEntries(e,ie,I,B);for(let oe of Y)R+=oe.indexCount/3*this.countFor(oe.drawClass)*(oe.placementCount||1);if(_+=Y.length,this.analytic&&!y&&(C={matrix:this.analyticView(s.matrix),showBoard:o,boardOpacity:f,hidePaste:F,isolateNet:p,panelLayer:s.layerId,assemblyOpacity:l?1:d,hiddenBoardLayers:this.hiddenBoardLayers,xray:m,litNets:m?this.litNets(r):null,quiet:T,haze:S,faintFaces:A,interactive:!!x},_+=this.analytic.encodeInto(e,h,s.layerId?new Set([s.layerId]):i,!1,C),_+=this.analytic.encodeBarrels(e,h,C.matrix),_+=this.analytic.encodeArrows(e)),this.analytic&&y){let oe=this.analyticFlatLayers({compareMode:y,visibleLayers:i,compareOffsets:b});oe.length&&(_+=this.encodeFlatLayers(e,s.matrix,oe,p,!1))}if(!y&&this.barrels&&!this.analytic?.hasBarrels()&&(s.layerId===0||i.has(s.layerId))&&(this.writeBarrelDraw(p),this.drawBarrels(e,I.barrel,B,P),R+=this.barrels.indexCount/3*this.countFor(2),_+=1),B&&!y&&(this.drawBox(e,I.box),R+=12*this.countFor(3),_+=1),C&&(_+=this.analytic.encodeGhostBarrels(e),_+=this.analytic.encodeBlended(e,h,s.layerId?new Set([s.layerId]):i,C)),this.drawBlended(e,he,I,B),ee.length)for(let oe of ee)e.setPipeline(this.ghostPipeline(I,!!oe.placementCount)),this.drawEntry(e,oe,B);if(C&&(this.netContext=C),m&&C&&!N&&(_+=this.analytic.encodeNetOnTop(e,h,s.layerId?new Set([s.layerId]):i,C)),this.meshOverlay?.shown&&!y){let oe=this.meshOverlay.encode(e,this.analyticView(s.matrix),h,s.layerId?new Set([s.layerId]):i);R+=oe.triangles,_+=oe.draws}return{triangles:R,draws:_}}encodeNets(e,s,{xray:r,visibleLayers:n,layerOffsets:a}){return!r||!this.analytic||!this.netContext?.litNets?.size?0:this.analytic.encodeNetOnTop(e,a,s.layerId?new Set([s.layerId]):n,this.netContext)}picksBody(e){return!!(this.analytic&&e.showBoard&&!e.compareMode&&(e.boardOpacity??1)>=.999)}encodeBodyPick(e,s,r){this.writeGlobals(s.matrix,r.activeNetId,s.layerId,performance.now()/1e3,r.selectedFeatureId),this.analytic.encodeBodyPick(e,r.layerOffsets,{matrix:this.analyticView(s.matrix),panelLayer:s.layerId,isolateNet:r.isolateNet,showBoard:!0,boardOpacity:r.boardOpacity})}colorAttachment(e,s=!0,r=!0,n=this.colorTargetView||this.colorTarget?.createView()){let a={view:e,clearValue:{r:.91,g:.93,b:.94,a:1},loadOp:s?"clear":"load",storeOp:"store"};return(this.activeSampleCount||this.sampleCount)===1?a:{...a,view:n,resolveTarget:e,storeOp:r?"discard":"store"}}insetColorView(e,s){if(this.sampleCount!==1){if(this.insetColor?.width!==e||this.insetColor?.height!==s){this.insetColor?.texture.destroy();let r=this.device.createTexture({label:"inset-msaa",size:[e,s],format:this.format,sampleCount:this.sampleCount,usage:GPUTextureUsage.RENDER_ATTACHMENT});this.insetColor={texture:r,view:r.createView(),width:e,height:s}}return this.insetColor.view}}depthAttachment(e=!1){let n={view:e||(this.activeSampleCount||this.sampleCount)===1?this.pickDepthView||this.pickDepth?.createView()||this.depthView||this.depth.createView():this.depthView||this.depth.createView(),depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard"};return this.stencil&&Object.assign(n,{stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"}),n}drawEntries(e,s,r,n){let a=null;for(let i of s){let o=i.placementCount?this.componentPipelines(r).main:i.stencilMark?r.mark:r.main;o!==a&&(e.setPipeline(o),a=o),this.drawEntry(e,i,n)}}drawBlended(e,s,r,n){for(let a of s)if(a.boardRole==="soldermask"&&a.kind==="board")e.setPipeline(r.mask),this.drawEntry(e,a,n),r.maskCovered&&(e.setPipeline(r.maskCovered),this.drawEntry(e,a,n));else{let i=a.translucent?r.translucent??r.blend:r.blend;e.setPipeline(a.placementCount?this.componentPipelines(r).blend:i),this.drawEntry(e,a,n)}}setPlaceholdersVisible(e){this.showPlaceholders=!!e,this.invalidate()}setHiddenBoardLayers(e){this.hiddenBoardLayers=new Set(e||[]),this.invalidate()}visible(e,s,r,n,a,i,o=!1,c=null){return e.placeholder&&!this.showPlaceholders?!1:o?e.kind==="copper"&&r.has(e.layerId):e.kind==="copper"&&this.analytic?.coversLayer(e.layerId)||e.kind==="board"&&this.analytic?.coversRole(e.boardRole)||e.kind==="board"&&e.boardRole==="pad"||e.kind==="copper"&&c&&!c.has(e.tileId)||e.innerCopper&&this.innerCopperMode==="none"?!1:e.boardRole==="paste"?s===0&&r.has(e.layerId):e.kind==="board"?s===0&&n:e.kind==="component"?s===0&&a&&i>.001:s?e.layerId===s:r.has(e.layerId)}writeGlobals(e,s,r,n,a=0){let i=this.globalScratch,o=this.globalScratchF32;o.fill(0),o.set(e,0);let c=this.globalScratchView;if(c.setUint32(64,s||0,!0),c.setUint32(68,r||0,!0),c.setFloat32(72,n,!0),c.setFloat32(76,s||this.netHighlightActive?1:0,!0),c.setUint32(80,a||0,!0),c.setUint32(84,this.selectedOccurrence>=0?this.selectedOccurrence+1+this.occurrenceBase:0,!0),c.setUint32(88,this.occurrenceBase,!0),c.setUint32(92,this.emphasisStride,!0),o.set(rc,24),this.device.queue.writeBuffer(this.globalBuffer,0,i),this.analyticGlobalBuffer&&this.analytic){let l=this.occurrenceMatrices.length===1?this.occurrenceMatrices[0]:null;o.set(this.analyticView(e),0),o.set(l?Gx(l):rc,24),this.device.queue.writeBuffer(this.analyticGlobalBuffer,0,i)}}writeDraw(e,s,r,n=1,a=!1,i=!1,o=null,c=1){let l=e.drawSlot*Vs,d=this.drawStaging;d.fill(0,l,l+Vs);let f=e.color||e.material.baseColor;d[l]=f[0],d[l+1]=f[1],d[l+2]=f[2],d[l+3]=f.length>3?f[3]:1,d[l+4]=e.material.metallic||0,d[l+5]=e.material.roughness??.72,d[l+6]=e.opacityScale!=null?r:0,d[l+7]=t1[e.drawClass]??1;let p=o1(e);d[l+8]=o?.[0]||0,d[l+9]=o?.[1]||0,d[l+10]=(i?-(e.baseZ||0):e.layerOffset||0)+p,d[l+11]=e.kind==="copper"||e.boardRole==="paste"?Number(e.layerId||0)+1:0;let y=Number.isFinite(f?.[3])?f[3]:1,b=e.kind==="component"?r*(e.opacityScale??1):e.kind==="board"&&e.boardRole!=="paste"?n*i1(e,y):c,u=e.kind==="copper"?1:e.kind==="component"?2:0,g=a?1:e.innerCopper&&this.innerCopperMode==="lit"?2:0;if(d[l+12]=u,d[l+13]=b,d[l+14]=g,d[l+15]=i?1:0,e.placementCount){let w=this.drawStagingU32;w[l+16]=e.placementBase,w[l+17]=e.placementCount}let h=e.quantMin,m=e.quantSize;d[l+20]=h[0],d[l+21]=h[1],d[l+22]=h[2],d[l+24]=m[0],d[l+25]=m[1],d[l+26]=m[2]}writeBarrelDraw(e=!1){let s=this.barrelDrawScratch;s.fill(0),s.set(this.barrelColor,0),s.set([.75,.32,0,0],4),s.set([1,1,e?1:0,0],12),this.device.queue.writeBuffer(this.barrels.drawBuffer,0,s)}renderBundle(e,s){let r=this.activeSampleCount||this.sampleCount,{pipelines:n,indirect:a}=this.drawSet(r),{vertex:i,index:o}=this.arenas(),c=`${s}:${a?"indirect":"single"}:${this.shaderFeatureKey}:s${r}:${i.generation}.${o.generation}:${e.map(p=>p.id).join(",")}`,l=this.bundleCache.get(c);if(l)return l;let d=this.device.createRenderBundleEncoder({colorFormats:[this.format],depthStencilFormat:this.depthFormat,sampleCount:r});this.drawEntries(d,e,n,a);let f=d.finish();return this.bundleCache.set(c,f),this.bundleCache.size>32&&this.bundleCache.delete(this.bundleCache.keys().next().value),f}pick(e,s,r,n){let a=this.pickSerial.then(()=>this.performPick(e,s,r,n));return this.pickSerial=a.catch(()=>0),a}async performPick(e,s,r,n){this.resize();let a=Math.max(0,Math.min(this.canvas.width-1,Math.floor(s))),i=Math.max(0,Math.min(this.canvas.height-1,Math.floor(r)));this.uploadLayerOffsetsIfChanged(n.layerOffsets);let o=this.device.createCommandEncoder(),c=o.beginRenderPass({colorAttachments:[{view:this.pickTextureView||this.pickTexture.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:this.depthAttachment(!0)}),l=Sa(e.viewport,this.canvas.width,this.canvas.height);return c.setViewport(l.x,l.y,l.width,l.height,0,1),c.setScissorRect(a,i,1,1),this.analytic&&(this.analytic.viewport=l),this.encodePick(c,e,n),c.end(),this.readPick(o,a,i)}encodePick(e,s,r){if(this.relief?.ready&&!r.compareMode)return;this.writeGlobals(s.matrix,r.activeNetId,s.layerId,performance.now()/1e3,r.selectedFeatureId);let{pipelines:n,indirect:a,barrelInstances:i}=this.drawSet();e.setPipeline(n.pick);let o=[];for(let c of this.entries)this.visible(c,s.layerId,r.visibleLayers,r.showBoard,r.showComponents,r.componentOpacity,r.compareMode,r.visibleTileIds)&&(c.kind==="board"&&(this.identityOnly||c.boardRole!=="substrate")||(this.writeDraw(c,r.activeNetId,r.componentOpacity,r.boardOpacity,r.isolateNet,r.compareMode,r.compareOffsets?.get(c.layerId)),o.push(c)));this.flushDraws(o),this.drawStateCache=null;for(let c of o)e.setPipeline(c.placementCount?this.componentPipelines(n).pick:n.pick),this.drawEntry(e,c,a);if(!r.compareMode&&this.barrels&&!this.analytic?.hasBarrels()&&(this.writeBarrelDraw(r.isolateNet),this.drawBarrels(e,n.barrelPick,a,i)),a&&!r.compareMode&&this.drawBox(e,n.boxPick),this.analytic&&!r.compareMode){let c=s.layerId?new Set([s.layerId]):r.visibleLayers;this.analytic.encodeInto(e,r.layerOffsets,c,!0,{matrix:this.analyticView(s.matrix),panelLayer:s.layerId,isolateNet:r.isolateNet,showBoard:r.showBoard,quiet:r.quiet}),this.analytic.encodeBarrels(e,r.layerOffsets,this.analyticView(s.matrix),!0)}if(this.analytic&&r.compareMode){let c=this.analyticFlatLayers(r);c.length&&this.encodeFlatLayers(e,s.matrix,c,r.isolateNet,!0)}}async readPickPixel(e,s,r){let n=this.device.createBuffer({label:"pick-readback",size:256,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});e.copyTextureToBuffer({texture:this.pickTexture,origin:{x:s,y:r}},{buffer:n,bytesPerRow:256},{width:1,height:1}),this.device.queue.submit([e.finish()]);try{await n.mapAsync(GPUMapMode.READ);let a=new DataView(n.getMappedRange());return[a.getUint32(0,!0),a.getUint32(4,!0)]}finally{n.mapState==="mapped"&&n.unmap(),n.destroy()}}async readPick(e,s,r,n=this){let[a,i]=await this.readPickPixel(e,s,r);return this.decodePickTexel(a,i,n)}decodePickTexel(e,s,r=this){if(r.analytic&&e&2147483648&&s)return{kind:"analytic",occurrenceIndex:-1,featureId:0,operationIndex:s-1,occurrenceKey:null};let n=of(e,s);return{...n,occurrenceKey:n.occurrenceIndex>=0?r.occurrenceKeys[n.occurrenceIndex]??null:null}}},t1=Object.freeze({0:1,1:0,5:2});function s1(t){let e=[1/0,1/0,1/0],s=[-1/0,-1/0,-1/0];for(let r=0;r<t.length;r+=3)for(let n=0;n<3;n+=1){let a=t[r+n];a<e[n]&&(e[n]=a),a>s[n]&&(s[n]=a)}return Number.isFinite(e[0])?{min:e,size:e.map((r,n)=>s[n]>r?s[n]-r:1)}:{min:[0,0,0],size:[1,1,1]}}function r1(t,e,s,r,n){for(let a=0;a<3;a+=1){let i=(s[r+a]-n.min[a])/n.size[a];t[e+a]=Math.max(0,Math.min(65535,Math.round(i*65535)))}t[e+3]=0}function n1(t,e,s,r){for(let n=0;n<3;n+=1){let a=Number(s[r+n])||0;t[e+n]=Math.max(-127,Math.min(127,Math.round(a*127)))}t[e+3]=0}function a1(t,e){if(e<=65536){let s=new Uint16Array(t.length+(t.length&1));return s.set(t),{indices:s,format:"uint16"}}return{indices:t instanceof Uint32Array?t:new Uint32Array(t),format:"uint32"}}function nh(t,e){return t*nc+(t<=65536?(e+(e&1))*2:e*4)}function Rf(t,e){return t.kind==="component"||t.innerCopper&&e?1:t.kind==="board"&&(t.boardRole==="substrate"||t.boardRole==="soldermask")?5:0}function ka(t){return t.translucent?3:t.kind!=="board"?0:t.boardRole==="soldermask"?1:t.boardRole==="silkscreen"?2:0}function i1(t,e){return t.kind!=="board"||t.boardRole==="substrate"?1:t.boardRole==="soldermask"?Math.min(e,.72):t.boardRole==="silkscreen"?Math.min(e,.92):e}function o1(t){if(t.kind!=="board"||t.boardRole!=="soldermask"&&t.boardRole!=="silkscreen")return 0;let e=t.bounds,r=(e?(e[2]+e[5])*.5:0)<0?-1:1,n=t.boardRole==="silkscreen"?35e-6:18e-6;return r*n}function Sa(t,e,s){let r=Math.max(0,Math.min(e-1,Math.floor(t.x))),n=Math.max(0,Math.min(s-1,Math.floor(t.y)));return{x:r,y:n,width:Math.max(1,Math.min(e-r,Math.floor(t.width))),height:Math.max(1,Math.min(s-n,Math.floor(t.height)))}}var c1=28;function l1(t,e){return t[0]<=e[3]&&e[0]<=t[3]&&t[1]<=e[4]&&e[1]<=t[4]&&t[2]<=e[5]&&e[2]<=t[5]}function d1(t,e){let s=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let r of[e[0],e[3]])for(let n of[e[1],e[4]])for(let a of[e[2],e[5]])for(let i=0;i<3;i+=1){let o=t[i*4]*r+t[i*4+1]*n+t[i*4+2]*a+t[i*4+3];s[i]=Math.min(s[i],o),s[i+3]=Math.max(s[i+3],o)}return s}function u1(t,e,s,r=0){let[n,a,i,o]=[1/0,1/0,-1/0,-1/0];for(let p of[t[0],t[3]])for(let y of[t[1],t[4]])for(let b of[t[2],t[5]]){let u=e[3]*p+e[7]*y+e[11]*b+e[15];if(!(u>1e-9))return s;let g=s.x+((e[0]*p+e[4]*y+e[8]*b+e[12])/u+1)*.5*s.width,h=s.y+(1-(e[1]*p+e[5]*y+e[9]*b+e[13])/u)*.5*s.height;n=Math.min(n,g),i=Math.max(i,g),a=Math.min(a,h),o=Math.max(o,h)}let c=Math.max(s.x,Math.floor(n-r)),l=Math.max(s.y,Math.floor(a-r)),d=Math.min(s.x+s.width,Math.ceil(i+r)),f=Math.min(s.y+s.height,Math.ceil(o+r));return d<=c||f<=l?null:{x:c,y:l,width:d-c,height:f-l}}function oh(t,e,s,r){let{right:n,up:a,back:i}=t.basis(),o=Math.tan(t.fov/2),c=Ae(t.focus,me(i,t.distance)),l=ot(Ae(Ae(me(i,-1),me(n,e*o*r)),me(a,s*o)));return{origin:c,direction:l}}function ch(t,e,s){let r=Ra(Array.from(t,Number));if(!r)return null;let n=l=>{let d=[0,1,2,3].map(f=>r[f]*e+r[4+f]*s+r[8+f]*l+r[12+f]);return d.slice(0,3).map(f=>f/d[3])},a=n(1),o=n(0).map((l,d)=>l-a[d]),c=Math.hypot(...o);return c>0?{origin:a,direction:o.map(l=>l/c)}:null}function Ra(t){let e=new Array(16);e[0]=t[5]*t[10]*t[15]-t[5]*t[11]*t[14]-t[9]*t[6]*t[15]+t[9]*t[7]*t[14]+t[13]*t[6]*t[11]-t[13]*t[7]*t[10],e[4]=-t[4]*t[10]*t[15]+t[4]*t[11]*t[14]+t[8]*t[6]*t[15]-t[8]*t[7]*t[14]-t[12]*t[6]*t[11]+t[12]*t[7]*t[10],e[8]=t[4]*t[9]*t[15]-t[4]*t[11]*t[13]-t[8]*t[5]*t[15]+t[8]*t[7]*t[13]+t[12]*t[5]*t[11]-t[12]*t[7]*t[9],e[12]=-t[4]*t[9]*t[14]+t[4]*t[10]*t[13]+t[8]*t[5]*t[14]-t[8]*t[6]*t[13]-t[12]*t[5]*t[10]+t[12]*t[6]*t[9],e[1]=-t[1]*t[10]*t[15]+t[1]*t[11]*t[14]+t[9]*t[2]*t[15]-t[9]*t[3]*t[14]-t[13]*t[2]*t[11]+t[13]*t[3]*t[10],e[5]=t[0]*t[10]*t[15]-t[0]*t[11]*t[14]-t[8]*t[2]*t[15]+t[8]*t[3]*t[14]+t[12]*t[2]*t[11]-t[12]*t[3]*t[10],e[9]=-t[0]*t[9]*t[15]+t[0]*t[11]*t[13]+t[8]*t[1]*t[15]-t[8]*t[3]*t[13]-t[12]*t[1]*t[11]+t[12]*t[3]*t[9],e[13]=t[0]*t[9]*t[14]-t[0]*t[10]*t[13]-t[8]*t[1]*t[14]+t[8]*t[2]*t[13]+t[12]*t[1]*t[10]-t[12]*t[2]*t[9],e[2]=t[1]*t[6]*t[15]-t[1]*t[7]*t[14]-t[5]*t[2]*t[15]+t[5]*t[3]*t[14]+t[13]*t[2]*t[7]-t[13]*t[3]*t[6],e[6]=-t[0]*t[6]*t[15]+t[0]*t[7]*t[14]+t[4]*t[2]*t[15]-t[4]*t[3]*t[14]-t[12]*t[2]*t[7]+t[12]*t[3]*t[6],e[10]=t[0]*t[5]*t[15]-t[0]*t[7]*t[13]-t[4]*t[1]*t[15]+t[4]*t[3]*t[13]+t[12]*t[1]*t[7]-t[12]*t[3]*t[5],e[14]=-t[0]*t[5]*t[14]+t[0]*t[6]*t[13]+t[4]*t[1]*t[14]-t[4]*t[2]*t[13]-t[12]*t[1]*t[6]+t[12]*t[2]*t[5],e[3]=-t[1]*t[6]*t[11]+t[1]*t[7]*t[10]+t[5]*t[2]*t[11]-t[5]*t[3]*t[10]-t[9]*t[2]*t[7]+t[9]*t[3]*t[6],e[7]=t[0]*t[6]*t[11]-t[0]*t[7]*t[10]-t[4]*t[2]*t[11]+t[4]*t[3]*t[10]+t[8]*t[2]*t[7]-t[8]*t[3]*t[6],e[11]=-t[0]*t[5]*t[11]+t[0]*t[7]*t[9]+t[4]*t[1]*t[11]-t[4]*t[3]*t[9]-t[8]*t[1]*t[7]+t[8]*t[3]*t[5],e[15]=t[0]*t[5]*t[10]-t[0]*t[6]*t[9]-t[4]*t[1]*t[10]+t[4]*t[2]*t[9]+t[8]*t[1]*t[6]-t[8]*t[2]*t[5];let s=t[0]*e[0]+t[1]*e[4]+t[2]*e[8]+t[3]*e[12];return Math.abs(s)<1e-30?null:e.map(r=>r/s)}function ah(t,e){return[0,1,2].map(s=>t[s]*e[0]+t[4+s]*e[1]+t[8+s]*e[2]+t[12+s])}function ih(t,e){return[0,1,2].map(s=>t[s]*e[0]+t[4+s]*e[1]+t[8+s]*e[2])}function f1(t,e,s){let r=-1/0,n=1/0;for(let a=0;a<3;a+=1){if(Math.abs(e[a])<1e-15){if(t[a]<s[a]||t[a]>s[a+3])return!1;continue}let i=(s[a]-t[a])/e[a],o=(s[a+3]-t[a])/e[a];r=Math.max(r,Math.min(i,o)),n=Math.min(n,Math.max(i,o))}return n>=Math.max(r,0)}function h1(t,e,s){let r=null;for(let n of t){if(n.bounds&&!f1(e,s,n.bounds))continue;let a=n.position,i=n.indices,o=i?i.length:a.length/3;for(let c=0;c+2<o;c+=3){let l=(i?i[c]:c)*3,d=(i?i[c+1]:c+1)*3,f=(i?i[c+2]:c+2)*3,p=[a[d]-a[l],a[d+1]-a[l+1],a[d+2]-a[l+2]],y=[a[f]-a[l],a[f+1]-a[l+1],a[f+2]-a[l+2]],b=tt(s,y),u=Xe(p,b);if(Math.abs(u)<1e-18)continue;let g=[e[0]-a[l],e[1]-a[l+1],e[2]-a[l+2]],h=Xe(g,b)/u;if(h<0||h>1)continue;let m=tt(g,p),w=Xe(s,m)/u;if(w<0||h+w>1)continue;let v=Xe(y,m)/u;v>1e-12&&(!r||v<r.t)&&(r={t:v,normal:tt(p,y)})}}return r}function lh(t,e){let s=null;for(let r of t){let n=Ra(r.matrix);if(!n)continue;let a=ah(n,e.origin),i=ih(n,e.direction),o=h1(r.primitives,a,i);if(!o)continue;let c=ah(r.matrix,Ae(a,me(i,o.t))),l=Math.hypot(...c.map((p,y)=>p-e.origin[y]));if(s&&l>=s.distance)continue;let d=[n[0],n[4],n[8],0,n[1],n[5],n[9],0,n[2],n[6],n[10],0,0,0,0,1],f=ot(ih(d,o.normal));Xe(f,e.direction)>0&&(f=me(f,-1)),s={key:r.key,point:c,normal:f,distance:l}}return s?{key:s.key,point:s.point,normal:s.normal}:null}function fc(t,e=12){return t*e+2}function hc(t,e=12){return(t-1)*e*6+2*e*3}var pc=64*1024*1024;function dh(t,e=pc,s=48){if(!t?.length||!(e>0))return t;let r=d=>{let f=0;for(let p=0;p<d.length;p+=1){let y=Math.floor(d[p].samplesMm.length/3);y>=2&&(f+=fc(y,d[p].ring??12))}return f*s};if(r(t)<=e)return t;let n=t;for(let d of[12,8,6,4])if(n=n.map(f=>(f.ring??12)>d?{...f,ring:d}:f),r(n)<=e)return n;let a=Math.max(1,Math.floor(e/s)),i=n.reduce((d,f)=>{let p=Math.floor(f.samplesMm.length/3);return p>=2?d+p:d},0),o=n.reduce((d,f)=>d+(Math.floor(f.samplesMm.length/3)>=2?1:0),0),c=Math.max(o*2,Math.floor((a-o*2)/4)),l=Math.min(1,c/Math.max(1,i));return n.map(d=>{let f=Math.floor(d.samplesMm.length/3);if(f<=2)return d;let p=Math.max(2,Math.floor(f*l));if(p>=f)return d;let y=new Float32Array(p*3);for(let b=0;b<p;b+=1){let u=b===p-1?f-1:Math.floor(b*(f-1)/(p-1));y[b*3]=d.samplesMm[u*3],y[b*3+1]=d.samplesMm[u*3+1],y[b*3+2]=d.samplesMm[u*3+2]}return{...d,samplesMm:y}})}function uh(t,e=null){let s=[],r=0,n=0,a=0;for(let u=0;u<t.length;u+=1){let g=Math.floor(t[u].samplesMm.length/3);g<2||(s.push(u),r+=g,n+=fc(g,t[u].ring),a+=hc(g,t[u].ring))}let i=new Float32Array(Math.max(r,1)*4),o=new ArrayBuffer(Math.max(s.length,1)*32),c=new Uint32Array(o),l=new Float32Array(o),d=s.map(u=>`${Math.floor(t[u].samplesMm.length/3)}/${t[u].ring??12}`).join(),f=d===e?null:new Uint32Array(Math.max(a,3)),p=0,y=0,b=0;return s.forEach((u,g)=>{let h=t[u],m=Math.floor(h.samplesMm.length/3);for(let S=0;S<m;S+=1)i[(p+S)*4]=h.samplesMm[S*3]*.001,i[(p+S)*4+1]=h.samplesMm[S*3+1]*.001,i[(p+S)*4+2]=h.samplesMm[S*3+2]*.001;c[g*8]=p,c[g*8+1]=m,c[g*8+2]=y,c[g*8+3]=g,l[g*8+4]=h.radiusMm*.001;let w=h.ring??12;c[g*8+5]=w,h.box&&(l[g*8+6]=h.box.halfMm*.001,l[g*8+7]=p1(h)),p+=m;let v=y;if(y+=fc(m,w),!f)return;for(let S=0;S+1<m;S+=1){let A=v+S*w;for(let N=0;N<w;N+=1){let R=N+1===w?0:N+1;f[b]=A+N,f[b+1]=A+w+N,f[b+2]=A+w+R,f[b+3]=A+N,f[b+4]=A+w+R,f[b+5]=A+R,b+=6}}let x=v+m*w,T=x-w;for(let S=0;S<w;S+=1){let A=S+1===w?0:S+1;f[b]=x,f[b+1]=v+A,f[b+2]=v+S,f[b+3]=x+1,f[b+4]=T+S,f[b+5]=T+A,b+=6}}),{samples:i,segments:c,indices:f,shape:d,kept:s,sampleCount:r,vertexCount:n,indexCount:a}}var Is=(t,e)=>[t[0]-e[0],t[1]-e[1],t[2]-e[2]],_s=(t,e)=>t[0]*e[0]+t[1]*e[1]+t[2]*e[2],fh=(t,e)=>[t[1]*e[2]-t[2]*e[1],t[2]*e[0]-t[0]*e[2],t[0]*e[1]-t[1]*e[0]],Na=(t,e)=>[t[0]*e,t[1]*e,t[2]*e],Ca=t=>{let e=Math.hypot(t[0],t[1],t[2]);return e>1e-12?Na(t,1/e):[0,0,1]};function bc(t){let e=t.length;return t.map((s,r)=>Ca(Is(t[Math.min(r+1,e-1)],t[Math.max(r-1,0)])))}function hh(t){let e=Math.abs(t[0]),s=Math.abs(t[1]),r=Math.abs(t[2]),n=e<=s&&e<=r?[1,0,0]:s<=r?[0,1,0]:[0,0,1];return Ca(fh(t,n))}function ph(t){let e=bc(t),s=[hh(e[0])];for(let r=0;r+1<t.length;r+=1){let n=Is(t[r+1],t[r]),a=_s(n,n),i=s[r];if(a<1e-24){s.push(i);continue}let o=Is(i,Na(n,2/a*_s(n,i))),c=Is(e[r],Na(n,2/a*_s(n,e[r]))),l=Is(e[r+1],c),d=_s(l,l);s.push(Ca(d<1e-24?o:Is(o,Na(l,2/d*_s(l,o)))))}return s}function p1({samplesMm:t,box:e}){let s=Ca([t[3]-t[0],t[4]-t[1],t[5]-t[2]]),r=hh(s),n=Is(e.acrossMm,t);return Math.atan2(_s(n,fh(s,r)),_s(n,r))}var gc=4294967295,b1=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],g1=`
struct Segment { start: u32, count: u32, vertexStart: u32, color: u32, radius: f32, ring: u32, half: f32, turn: f32 }; // half: a box's other half size, 0 for a tube
struct Vertex { position: vec4f, normal: vec4f, surface: vec4f }; // surface: along, cos, sin, radius (scene units)
`,m1=`${g1}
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
    if (s.half > 0.0) {
      // A box: a quarter of the ring round each of its edges.
      let across = cos(s.turn) * r + sin(s.turn) * cross(t, r);
      let quarter = s.ring / 4u;
      let corner = (local % s.ring) / quarter;
      let round = 0.12 * min(s.radius, s.half);
      let a = TAU * (f32(corner) + f32((local % s.ring) % quarter) / f32(quarter - 1u)) / 4.0;
      let side = vec2f(select(-1.0, 1.0, corner == 0u || corner == 3u), select(-1.0, 1.0, corner < 2u));
      let off = side * (vec2f(s.radius, s.half) - round) + round * vec2f(cos(a), sin(a));
      normal = cos(a) * across + sin(a) * cross(t, across);
      position = point(s, i) + off.x * across + off.y * cross(t, across);
    }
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
`,y1=`
struct Globals { viewProjection: mat4x4f, inverseViewProjection: mat4x4f, light: vec4f, time: vec4f };
@group(0) @binding(0) var<uniform> globals: Globals;
@group(0) @binding(1) var<storage, read> colors: array<vec4f>; // per tube: (rgb, alpha), (pattern, is a box, 0, 0)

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
  // Out here because a derivative may not depend on a condition.
  let facet = cross(dpdx(input.world), dpdy(input.world));
  var n0 = normalize(input.normal);
  if (colors[2u * input.color + 1u].y > 0.5) { // flat faces, each lit as it lies
    n0 = normalize(facet);
    n0 = select(-n0, n0, dot(n0, input.toEye) > 0.0);
  }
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
`,w1=`
struct Globals { viewProjection: mat4x4f, inverseViewProjection: mat4x4f, light: vec4f, time: vec4f };
@group(0) @binding(0) var<uniform> globals: Globals;
struct Out { @builtin(position) position: vec4f, @location(0) @interpolate(flat) tube: u32 };
@vertex fn vs(@location(0) position: vec4f) -> Out {
  return Out(globals.viewProjection * vec4f(position.xyz, 1.0), bitcast<u32>(position.w));
}
@fragment fn fs(input: Out) -> @location(0) vec2u { return vec2u(${gc}u, input.tube + 1u); }
`,bh=160,Ba=48,v1=Object.freeze({braid:1,tape:2,"heat-shrink":3,conduit:4,sleeve:5}),Oa=class{constructor(e){this.host=e,this.device=e.device,this.counts={segments:0,samples:0,vertices:0,indices:0},this.dirty=!1,this.kept=[];let s=this.device,r=s.createShaderModule({label:"harness-tubes-compute",code:m1});this.computeLayout=s.createBindGroupLayout({label:"harness-tubes-compute",entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:"read-only-storage"}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:"read-only-storage"}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:"storage"}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:"storage"}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:"uniform"}}]});let n=s.createPipelineLayout({bindGroupLayouts:[this.computeLayout]});this.framesPipeline=s.createComputePipeline({layout:n,compute:{module:r,entryPoint:"framesMain"}}),this.ringsPipeline=s.createComputePipeline({layout:n,compute:{module:r,entryPoint:"ringsMain"}});let a=s.createShaderModule({label:"harness-tubes-draw",code:y1});this.drawLayout=s.createBindGroupLayout({label:"harness-tubes-draw",entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}}]}),this.drawModule=a,this.drawPipelineLayout=s.createPipelineLayout({bindGroupLayouts:[this.drawLayout]}),this.drawPipelines=new Map,this.drawPipeline=this.pipelineFor(e.sampleCount,!0),this.tubeSpans=[],this.opaqueRuns=[],this.translucentRuns=[],this.globals=s.createBuffer({label:"harness-tubes-globals",size:bh,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.countBuffer=s.createBuffer({label:"harness-tubes-counts",size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.buffers={},this.capacity={samples:0,segments:0,vertices:0,indices:0},this.globalScratch=new Float32Array(bh/4)}pipelineFor(e,s){let r=`${e}:${s?1:0}`,n=this.drawPipelines.get(r);return n||(n=this.device.createRenderPipeline({label:`harness-tubes-${e}x-${s?"opaque":"blend"}`,layout:this.drawPipelineLayout,vertex:{module:this.drawModule,entryPoint:"vs",buffers:[{arrayStride:Ba,attributes:[{shaderLocation:0,offset:0,format:"float32x4"},{shaderLocation:1,offset:16,format:"float32x4"},{shaderLocation:2,offset:32,format:"float32x4"}]}]},fragment:{module:this.drawModule,entryPoint:"fs",targets:[{format:this.host.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"}}}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:this.host.depthStencilState(null,s),multisample:{count:e}}),this.drawPipelines.set(r,n)),n}prewarmInteractive(){this.host.sampleCount<=1||this.drawPipelines.has("1:1")||(this.pipelineFor(1,!0),this.pipelineFor(1,!1))}ensure(e,s,r,n=1/0){let a=this.buffers[e];if(a&&a.size>=s)return!1;a?.destroy();let i=Math.max(256,Math.ceil(s*1.5/4)*4),o=Number.isFinite(n)&&s<=n?Math.min(n,i):i;return this.buffers[e]=this.device.createBuffer({label:`harness-tubes-${e}`,size:o,usage:r}),!0}setTubes(e,s){let r=this.device.limits?.maxStorageBufferBindingSize||134217728,n=Math.min(pc,r),a=dh(e,n,Ba),i=uh(a,this.shape);if(this.shape=i.shape,this.kept=i.kept.map(f=>a[f]),this.counts={segments:i.kept.length,samples:i.sampleCount,vertices:i.vertexCount,indices:i.indexCount},this.tubeSpans=[],this.opaqueRuns=[],this.translucentRuns=[],!this.counts.segments){this.dirty=!1;return}let o=0;for(let f of this.kept){let p=Math.floor(f.samplesMm.length/3),y=hc(p,f.ring);this.tubeSpans.push({firstIndex:o,indexCount:y}),o+=y}let c=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,l=!1;l=this.ensure("samples",i.samples.byteLength,c,r)||l,l=this.ensure("segments",i.segments.byteLength,c,r)||l,l=this.ensure("frames",i.samples.byteLength,GPUBufferUsage.STORAGE,r)||l,l=this.ensure("vertices",this.counts.vertices*Ba,GPUBufferUsage.STORAGE|GPUBufferUsage.VERTEX,n)||l,i.indices&&this.ensure("indices",i.indices.byteLength,GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST);let d=this.device.queue;d.writeBuffer(this.buffers.samples,0,i.samples),d.writeBuffer(this.buffers.segments,0,i.segments),i.indices&&d.writeBuffer(this.buffers.indices,0,i.indices),d.writeBuffer(this.countBuffer,0,new Uint32Array([this.counts.segments,this.counts.samples,this.counts.vertices,0])),(l||!this.computeGroup)&&(this.computeGroup=this.device.createBindGroup({layout:this.computeLayout,entries:["samples","segments","frames","vertices"].map((f,p)=>({binding:p,resource:{buffer:this.buffers[f]}})).concat([{binding:4,resource:{buffer:this.countBuffer}}])})),this.setColors(s),this.dirty=!0}setColors(e){if(!this.counts.segments)return;let s=new Float32Array(this.counts.segments*8),r=[],n=[],a=(i,o)=>{let c=i[i.length-1];c&&c.firstIndex+c.indexCount===o.firstIndex?c.indexCount+=o.indexCount:i.push({firstIndex:o.firstIndex,indexCount:o.indexCount})};this.kept.forEach((i,o)=>{let c=e(i);s.set(c,o*8),s[o*8+4]=v1[i.pattern]??0,s[o*8+5]=i.box?1:0;let l=this.tubeSpans[o];l&&a((c[3]??1)<.999?n:r,l)}),this.opaqueRuns=r,this.translucentRuns=n,(this.ensure("colors",s.byteLength,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST)||!this.drawGroup||this.drawGroupColors!==this.buffers.colors)&&(this.drawGroup=this.device.createBindGroup({layout:this.drawLayout,entries:[{binding:0,resource:{buffer:this.globals}},{binding:1,resource:{buffer:this.buffers.colors}}]}),this.drawGroupColors=this.buffers.colors),this.device.queue.writeBuffer(this.buffers.colors,0,s)}encodeCompute(e){if(!this.dirty||!this.counts.segments)return;let s=e.beginComputePass({label:"harness-tubes"});s.setBindGroup(0,this.computeGroup),s.setPipeline(this.framesPipeline),s.dispatchWorkgroups(Math.ceil(this.counts.segments/64)),s.setPipeline(this.ringsPipeline),s.dispatchWorkgroups(Math.ceil(this.counts.vertices/64)),s.end(),this.dirty=!1}writeGlobals(e,s){let r=this.globalScratch;r.fill(0),r.set(e,0),r.set(Ra(Array.from(e,Number))??b1,16),r.set([.35,-.45,.82,0],32),r[36]=s,this.device.queue.writeBuffer(this.globals,0,r)}drawPick(e,s,r){if(!(!this.counts.segments||this.dirty)){if(this.writeGlobals(s,0),!this.pickPipeline){let n=this.device.createShaderModule({label:"harness-tubes-pick",code:w1});this.pickPipeline=this.device.createRenderPipeline({label:"harness-tubes-pick",layout:this.drawPipelineLayout,vertex:{module:n,entryPoint:"vs",buffers:[{arrayStride:Ba,attributes:[{shaderLocation:0,offset:0,format:"float32x4"}]}]},fragment:{module:n,entryPoint:"fs",targets:[{format:r}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:this.host.depthStencilState()})}e.setPipeline(this.pickPipeline),e.setBindGroup(0,this.drawGroup),e.setVertexBuffer(0,this.buffers.vertices),e.setIndexBuffer(this.buffers.indices,"uint32");for(let n of this.opaqueRuns)e.drawIndexed(n.indexCount,1,n.firstIndex)}}draw(e,s,r=0){if(!this.counts.segments)return 0;this.writeGlobals(s,r);let n=this.host.activeSampleCount||this.host.sampleCount;if(e.setBindGroup(0,this.drawGroup),e.setVertexBuffer(0,this.buffers.vertices),e.setIndexBuffer(this.buffers.indices,"uint32"),this.opaqueRuns.length){e.setPipeline(this.pipelineFor(n,!0));for(let a of this.opaqueRuns)e.drawIndexed(a.indexCount,1,a.firstIndex)}if(this.translucentRuns.length){e.setPipeline(this.pipelineFor(n,!1));for(let a of this.translucentRuns)e.drawIndexed(a.indexCount,1,a.firstIndex)}return this.counts.indices/3}gpuMemoryBytes(){return Object.values(this.buffers).reduce((e,s)=>e+s.size,0)}dispose(){for(let e of Object.values(this.buffers))e.destroy();this.globals.destroy(),this.countBuffer.destroy(),this.buffers={}}};var x1=[0,0,0,1,1,1],Pa=class t{static async create(e){return new t(await fs.create(e))}constructor(e){this.host=e,this.canvas=e.canvas,this.device=e.device,e.alwaysInstanced=!0,e.setOccurrences([]),this.assets=new Map,this.order=[],this.frameStats={triangles:0,draws:0},this.lodThresholds={...us},this.tubes=null,this.tubeVersion=0}setTubes(e,s){!e.length&&!this.tubes||(this.tubes??=new Oa(this.host),this.tubes.setTubes(e,s),this.tubeVersion+=1)}setTubeColors(e){this.tubes?.setColors(e),this.tubeVersion+=1}asset(e){let s=this.assets.get(e);return s||(s=new fs(this.canvas,this.device,{shareFrom:this.host}),s.setLodThresholds(this.lodThresholds),this.assets.set(e,s)),s}standIn(e,s){let r=this.asset(e);return r.standIn||(r.standIn=!0,r.setBoardBounds(x1),r.setLodOverride(df)),r.boxColor=[...s],r}removeAsset(e){let s=this.assets.get(e);s&&(s.dispose(),this.assets.delete(e))}get renderers(){return this.order.map(e=>this.assets.get(e)).filter(Boolean)}setOccurrences(e){this.order=[...e.keys()].filter(r=>this.assets.has(r));for(let[r,n]of this.assets)e.has(r)||n.setOccurrences([]);for(let r of this.order)this.assets.get(r).setOccurrences(e.get(r));let s=0;for(let r of this.renderers)r.occurrenceBase=s,s+=r.occurrenceCount;this.occurrenceCount=s}locate(e){for(let s of this.renderers){let r=e-s.occurrenceBase;if(r>=0&&r<s.occurrenceCount)return{renderer:s,local:r}}return null}keyOf(e){let s=this.locate(e);return s?s.renderer.occurrenceKeys[s.local]??null:null}setSelectedOccurrence(e){let s=e>=0?this.locate(e):null;for(let r of this.renderers)r.selectedOccurrence=!r.standIn&&s?.renderer===r?s.local:-1}resize(){this.host.resize()}render(e,s,{interactive:r=!1}={}){let n=this.host;n.resize();let a=this.renderers.filter(m=>m.occurrenceCount>0),i=new Map(a.map(m=>[m,{...s(m),interactive:!!r}])),o=mc(e.viewport,this.canvas),c=a.filter(m=>i.get(m).xray&&!i.get(m).quiet).length;for(let[m,w]of i)r&&c&&(w.faintFaces=k1(c)),gh(m,w),m.analytic&&(m.analytic.viewport=o);let l=!!(r&&n.sampleCount>1&&(n.pickDepthView||n.pickDepth)&&a.every(m=>!m.meshOverlay?.shown&&!m.relief?.ready&&!m.analytic?.arrows)),d=n.activeSampleCount,f=a.map(m=>m.activeSampleCount),p=l?1:n.sampleCount;n.activeSampleCount=p;for(let m of a)m.activeSampleCount=p;let y=this.device.createCommandEncoder(),b=a.filter(m=>m.encodeCull(y,e));this.tubes?.encodeCompute(y);let u=0,g=0;try{let m=y.beginRenderPass({colorAttachments:[n.colorAttachment(n.context.getCurrentTexture().createView())],depthStencilAttachment:n.depthAttachment()});mh(m,e.viewport,this.canvas);let w=a.some(v=>i.get(v).xray);for(let v of w?E1(a,e.matrix):a){let x=v.encodeDraws(m,e,w?{...i.get(v),deferNets:!0}:i.get(v));u+=x.triangles,g+=x.draws}if(w)for(let v of a)g+=v.encodeNets(m,e,i.get(v));this.tubes?.counts.segments&&(u+=this.tubes.draw(m,e.matrix,performance.now()/1e3),g+=1),m.end()}finally{n.activeSampleCount=d;for(let m=0;m<a.length;m+=1)a[m].activeSampleCount=f[m]}this.device.queue.submit([y.finish()]);for(let m of b)m.readCullCounts();this.frameStats={triangles:Math.round(u),draws:g};let h=r?[]:a.filter(m=>i.get(m).highlight);for(let m of h)m.renderHighlight({...i.get(m),panels:[e]},n);c||n.highlightPass?.destroyTargets()}pick(e,s,r,n){let a=this.host.pickSerial.then(()=>this.performPick(e,s,r,n));return this.host.pickSerial=a.catch(()=>0),a}async performPick(e,s,r,n){let a=this.host;a.resize();let i=Math.max(0,Math.min(this.canvas.width-1,Math.floor(s))),o=Math.max(0,Math.min(this.canvas.height-1,Math.floor(r))),c=[];for(let h of this.renderers){if(h.occurrenceCount===0)continue;let m=n(h);gh(h,m),h.analytic&&(h.analytic.viewport=mc(e.viewport,this.canvas)),h.picksBody(m)&&c.push({kind:"body",renderer:h,draw:w=>h.encodeBodyPick(w,e,m)}),c.push({kind:"asset",renderer:h,draw:w=>h.encodePick(w,e,m)})}this.tubes?.counts.segments&&c.push({kind:"tube",renderer:null,draw:h=>this.tubes.drawPick(h,e.matrix,a.pickTexture.format)});let l=await this.pickTexels(e,i,o,c),d=S1(l);if(d<0)return{occurrenceIndex:-1,occurrenceKey:null,featureId:0,kind:"empty",renderer:null,standIn:!1};let{kind:f,renderer:p}=c[d],[y,b]=l[d];if(f==="tube"){let h=y===gc?this.tubes.kept[b-1]??null:null;return{occurrenceIndex:-1,occurrenceKey:null,featureId:0,kind:h?"tube":"empty",tube:h,renderer:null,standIn:!1}}if(f==="body")return{occurrenceIndex:p.occurrenceBase,occurrenceKey:p.occurrenceKeys[0]??null,featureId:0,kind:"board",renderer:p,standIn:!1};let u=a.decodePickTexel(y,b,p),g=u.occurrenceIndex-p.occurrenceBase;return{...u,occurrenceKey:g>=0?p.occurrenceKeys[g]??null:p.occurrenceKeys[0]??null,renderer:p,standIn:!!p.standIn}}async pickTexels(e,s,r,n){if(!n.length)return[];let a=this.host,i=this.device.createCommandEncoder({label:"scene-pick"}),o=this.device.createBuffer({label:"pick-readback",size:256*n.length,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),c=a.pickTexture.createView();n.forEach((l,d)=>{let f=i.beginRenderPass({colorAttachments:[{view:c,clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{...a.depthAttachment(!0),depthLoadOp:d?"load":"clear",depthStoreOp:"store"}});mh(f,e.viewport,this.canvas),f.setScissorRect(s,r,1,1),l.draw(f),f.end(),i.copyTextureToBuffer({texture:a.pickTexture,origin:{x:s,y:r}},{buffer:o,offset:256*d,bytesPerRow:256},{width:1,height:1})}),this.device.queue.submit([i.finish()]);try{await o.mapAsync(GPUMapMode.READ);let l=new DataView(o.getMappedRange());return n.map((d,f)=>[l.getUint32(256*f,!0),l.getUint32(256*f+4,!0)])}finally{o.mapState==="mapped"&&o.unmap(),o.destroy()}}gpuMemoryBytes(){let e=0;for(let r of this.renderers)e+=r.gpuMemoryBytes();e+=this.tubes?.gpuMemoryBytes()||0,e+=this.host.arenaSlackBytes();let s=this.host.targetMemoryBytes();return e-Math.max(0,this.renderers.length-1)*s}gpuMemoryBreakdown(){let e={};for(let[s,r]of this.assets){let n=r.gpuMemoryBreakdown();delete n.targets,e[s]=n}return{assets:e,targets:this.host.targetMemoryBytes(),arena:this.host.arenaStats()}}setLodThresholds(e){this.lodThresholds=fa({...this.lodThresholds,...e});for(let s of this.assets.values())s.setLodThresholds(this.lodThresholds);return{...this.lodThresholds}}cullCounts(){let e={full:0,board:0,body:0,box:0,culled:0};for(let s of this.renderers)if(s.occurrenceCount)for(let r of Object.keys(e))e[r]+=s.cullCounts[r]||0;return e}dispose(){this.tubes?.dispose(),this.tubes=null;for(let e of[...this.assets.keys()])this.removeAsset(e);this.host.dispose(),this.host.context?.unconfigure?.(),this.device.destroy?.()}},M1=12;function k1(t){return Math.max(1,Math.floor(M1/t))}function S1(t){return t.findLastIndex(([e])=>e!==0)}function E1(t,e){let s=r=>{let n=r.occurrenceMatrices?.[0];return n?e[3]*n[12]+e[7]*n[13]+e[11]*n[14]+e[15]:0};return t.map(r=>[s(r),r]).sort((r,n)=>n[0]-r[0]).map(([,r])=>r)}function gh(t,e){e?.layerOffsets&&t.device.queue.writeBuffer(t.layerOffsetBuffer,0,e.layerOffsets)}function mc(t,e){let s=Math.max(0,Math.min(e.width-1,Math.floor(t.x))),r=Math.max(0,Math.min(e.height-1,Math.floor(t.y))),n=Math.max(1,Math.min(e.width-s,Math.floor(t.width))),a=Math.max(1,Math.min(e.height-r,Math.floor(t.height)));return{x:s,y:r,width:n,height:a}}function mh(t,e,s){let r=mc(e,s);t.setViewport(r.x,r.y,r.width,r.height,0,1),t.setScissorRect(r.x,r.y,r.width,r.height)}var T1=`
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
}`,A1=`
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
}`,I1=`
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
}`,_1=`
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
}`,R1=`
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
}`,N1=`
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
}`,C1=`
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
}`,B1=6.2,O1=4.6,P1=3.8,La=4*1024*1024,F1=Math.floor(La/6),yh=F1*6,Fa=512*1024,wh=512*1024,vh=96,L1=96,j1=18,xh=96*1024*1024,U1=2,Da=class t{static async create(e,s){if(!navigator.gpu)throw new Error("WebGPU is unavailable in this browser");let r=await navigator.gpu.requestAdapter({powerPreference:"high-performance"});if(!r)throw new Error("No WebGPU adapter is available");let n=await r.requestDevice(),a=await fetch(s,{cache:"default"});if(!a.ok)throw new Error(`Failed to load schematic manifest: ${a.status}`);let i=await a.json();if(!["prism.schematic_world_a0","prism.schematic_vector_a0"].includes(i.schema))throw new Error(`Unsupported schematic scene schema: ${i.schema}`);let o=i.featureTable||i.features,c=await fetch(new URL(o,s),{cache:"default"});if(!c.ok)throw new Error(`Failed to load schematic features: ${c.status}`);let l=z1(await c.json());return new t(e,n,s,i,l)}constructor(e,s,r,n,a){this.canvas=e,this.device=s,this.manifestUrl=r,this.manifest=n,this.isNativeScene=n.schema==="prism.schematic_vector_a0",this.pages=n.pages||[],this.featuresByPage=a,this.featuresById=new Map;for(let y of Object.values(a))for(let b of y)this.featuresById.set(Number(b.id),b);this.context=e.getContext("webgpu"),this.format=navigator.gpu.getPreferredCanvasFormat(),this.context.configure({device:s,format:this.format,alphaMode:"opaque"}),this.flowCanvas=null,this.flowContext=null,this.globalBuffer=s.createBuffer({size:48,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.bindGroupLayout=s.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.FRAGMENT,sampler:{type:"filtering"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"float"}}]});let i=s.createShaderModule({code:T1});this.pagePipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.bindGroupLayout]}),vertex:{module:i,entryPoint:"vs"},fragment:{module:i,entryPoint:"fs",targets:[{format:this.format}]},primitive:{topology:"triangle-list"}}),this.edgeLayout=s.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}}]});let o=s.createShaderModule({code:A1});this.edgePipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:o,entryPoint:"vs",buffers:[{arrayStride:8,attributes:[{shaderLocation:0,offset:0,format:"float32x2"}]}]},fragment:{module:o,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"line-list"}}),this.edgeBindGroup=s.createBindGroup({layout:this.edgeLayout,entries:[{binding:0,resource:{buffer:this.globalBuffer}}]});let c=s.createShaderModule({code:I1});this.highlightPipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:c,entryPoint:"vs",buffers:[{arrayStride:8,attributes:[{shaderLocation:0,offset:0,format:"float32x2"}]}]},fragment:{module:c,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"line-list"}}),this.highlightBufferSize=4*1024*1024,this.highlightBuffer=s.createBuffer({size:this.highlightBufferSize,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});let l=s.createShaderModule({code:_1});this.netFlowPipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:l,entryPoint:"vs",buffers:[{arrayStride:16,attributes:[{shaderLocation:0,offset:0,format:"float32x2"},{shaderLocation:1,offset:8,format:"float32x2"}]}]},fragment:{module:l,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"triangle-list"}}),this.netFlowBuffer=s.createBuffer({size:wh*4,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.globalUniformScratch=new Float32Array(12),this.pageUniformScratch=new Float32Array(8),this.imageUniformScratch=new Float32Array(8),this.vectorScratch=new Float32Array(La),this.highlightScratch=new Float32Array(this.highlightBufferSize/4),this.netFlowScratch=new Float32Array(wh),this.netTrackingCache=null,this.selectedIntrasheetLinkIndex=-1,this.truncatedHighlightCount=0,this.truncatedVectorCount=0,this.frameSerial=0,this.querySerial=0;let d=s.createShaderModule({code:R1});this.vectorPipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:d,entryPoint:"vs",buffers:[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:"float32x2"},{shaderLocation:1,offset:8,format:"float32x4"}]}]},fragment:{module:d,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"triangle-list"}}),this.vectorBuffer=s.createBuffer({size:La*4,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.vectorBuffers=[this.vectorBuffer];let f=s.createShaderModule({code:N1});this.imagePipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.bindGroupLayout]}),vertex:{module:f,entryPoint:"vs"},fragment:{module:f,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"triangle-list"}});let p=s.createShaderModule({code:C1});this.pickPipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:p,entryPoint:"vs",buffers:[{arrayStride:12,attributes:[{shaderLocation:0,offset:0,format:"float32x2"},{shaderLocation:1,offset:8,format:"uint32"}]}]},fragment:{module:p,entryPoint:"fs",targets:[{format:"r32uint"}]},primitive:{topology:"triangle-list"}}),this.pickVertexBuffer=s.createBuffer({size:Fa*12,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.pickReadBuffer=s.createBuffer({size:256,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),this.pickTexture=null,this.pickTextureSize=[0,0],this.pickPending=!1,this.vectorChunks=new Map,this.failedVectorChunks=new Map,this.nativeDetailState=new Map,this.domDetailPageIds=new Set,this.nativeDetailThresholds=new Map,this.residentVectorBytes=0,this.sampler=s.createSampler({magFilter:"linear",minFilter:"linear",mipmapFilter:"linear"}),this.placeholder=this.createSolidTexture([245,247,249,255]),this.pageResources=new Map,this.imageResources=new Map,this.loading=new Map,this.selectedPageId="",this.selectedFeatureId=0,this.activeNetUid="",this.showHierarchy=!0,this.downloadedBytes=0,this.world=n.worldBoundsMm,this.center=[(this.world.minX+this.world.maxX)/2,(this.world.minY+this.world.maxY)/2],this.scale=Math.max((this.world.maxX-this.world.minX)/900,(this.world.maxY-this.world.minY)/650,.1)*1.16,this.edgeBuffer=this.createEdgeBuffer();for(let y of this.pages)this.createPageResource(y)}createSolidTexture(e){let s=this.device.createTexture({size:[1,1],format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});return this.device.queue.writeTexture({texture:s},new Uint8Array(e),{bytesPerRow:4},[1,1]),s}createPageResource(e){let s=this.device.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),r={page:e,uniform:s,texture:this.placeholder,textureWidth:0,svgBlob:null,bindGroup:null};this.pageResources.set(e.id,r),this.updateBindGroup(r)}createImageResource(e){let s=this.device.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),r={path:e,uniform:s,texture:this.placeholder,loaded:!1,bindGroup:null};return this.imageResources.set(e,r),this.updateBindGroup(r),r}updateBindGroup(e){e.bindGroup=this.device.createBindGroup({layout:this.bindGroupLayout,entries:[{binding:0,resource:{buffer:this.globalBuffer}},{binding:1,resource:{buffer:e.uniform}},{binding:2,resource:this.sampler},{binding:3,resource:e.texture.createView()}]})}async loadImageTexture(e){let s=this.imageResources.get(e)||this.createImageResource(e);if(s.loaded)return s;let r=`image:${e}`;if(this.loading.has(r))return this.loading.get(r);let n=(async()=>{try{let a=await fetch(new URL(e,this.manifestUrl),{cache:"default"});if(!a.ok)throw new Error(`Failed to load schematic image ${e}: ${a.status}`);let i=await a.blob(),o=await createImageBitmap(i),c=this.device.createTexture({size:[o.width,o.height],format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});this.device.queue.copyExternalImageToTexture({source:o},{texture:c},[o.width,o.height]),o.close(),s.texture!==this.placeholder&&s.texture.destroy(),s.texture=c,s.loaded=!0,this.updateBindGroup(s)}finally{this.loading.delete(r)}return s})();return this.loading.set(r,n),n}createEdgeBuffer(){let e=new Map(this.pages.map(a=>[a.id,a])),s=[];for(let a of this.manifest.edges||[]){let i=e.get(a.source),o=e.get(a.target);!i||!o||s.push(i.worldX+i.widthMm/2,i.worldY+i.heightMm,o.worldX+o.widthMm/2,o.worldY)}let r=new Float32Array(s);if(!r.length)return null;let n=this.device.createBuffer({size:r.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});return this.device.queue.writeBuffer(n,0,r),{buffer:n,count:r.length/2}}resize(){let e=Math.min(devicePixelRatio||1,2),s=Math.max(1,Math.floor(this.canvas.clientWidth*e)),r=Math.max(1,Math.floor(this.canvas.clientHeight*e));(this.canvas.width!==s||this.canvas.height!==r)&&(this.canvas.width=s,this.canvas.height=r),this.flowCanvas&&(this.flowCanvas.width!==s||this.flowCanvas.height!==r)&&(this.flowCanvas.width=s,this.flowCanvas.height=r)}setFlowOverlayCanvas(e){e&&(this.flowCanvas=e,this.flowContext=e.getContext("webgpu"),this.flowContext.configure({device:this.device,format:this.format,alphaMode:"premultiplied"}))}writeGlobals(){let e=this.globalUniformScratch;e[0]=this.center[0],e[1]=this.center[1],e[2]=this.scale,e[3]=performance.now()*.001,e[4]=this.canvas.width,e[5]=this.canvas.height,this.device.queue.writeBuffer(this.globalBuffer,0,e)}pagePixelWidth(e){return e.widthMm/this.scale}pageSourcePixelsPerMm(e){let s=this.pagePixelWidth(e)/Math.max(1,e.sourceWidthMm||e.widthMm),r=e.heightMm/this.scale/Math.max(1,e.sourceHeightMm||e.heightMm);return Math.min(s,r)}pageNativeDetailThresholds(e){let s=this.nativeDetailThresholds.get(e.id);if(s)return s;let r=Math.max(1,e.sourceWidthMm||e.widthMm),n=Math.max(1,e.sourceHeightMm||e.heightMm),a=r*n,i=Math.max(0,e.featureCount||e.featureIds?.length||0)/Math.max(1,a),o=ge(1-i*72,.84,1.08),c=ge(Math.sqrt(Math.max(r,n)/Math.max(1,Math.min(r,n)))/1.18,.92,1.14),l=ge(B1*o*c,5,7.4),d={enter:l,exit:ge(Math.min(l-1.2,O1*o),3.8,l-.7),prefetch:ge(Math.min(l-2,P1*o),3,l-1)};return this.nativeDetailThresholds.set(e.id,d),d}pageWantsNativeDetail(e){if(!this.pageHasNativeDetail(e))return!1;let s=this.pageSourcePixelsPerMm(e),r=this.nativeDetailState.get(e.id)===!0,n=this.pageNativeDetailThresholds(e),a=r?n.exit:n.enter,i=s>=a;return i!==r&&this.nativeDetailState.set(e.id,i),i}pageNativeDetailReady(e){if(this.domDetailPageIds.has(e.id)||!this.pageWantsNativeDetail(e))return!1;let s=this.vectorChunks.get(e.id);return!s?.loaded||!s.segments?.length&&!s.fills?.length?!1:this.visibleNativeImagesReady(e,s)}visibleNativeImagesReady(e,s){if(!s?.images?.length)return!0;let r=this.sourceViewportBounds(e,4),n=!0;for(let a of s.images){if(!Ot(a.bounds,r))continue;(this.imageResources.get(a.path)||this.createImageResource(a.path)).loaded||(n=!1,this.loadImageTexture(a.path).catch(()=>{}))}return n}visiblePages(){let e=this.canvas.width*this.scale/2,s=this.canvas.height*this.scale/2,r=this.center[0]-e,n=this.center[0]+e,a=this.center[1]-s,i=this.center[1]+s;return this.pages.filter(o=>o.worldX+o.widthMm>=r&&o.worldX<=n&&o.worldY+o.heightMm>=a&&o.worldY<=i)}worldViewportBounds(e=0){let s=this.canvas.width*this.scale/2,r=this.canvas.height*this.scale/2;return[this.center[0]-s-e,this.center[1]-r-e,this.center[0]+s+e,this.center[1]+r+e]}sourceViewportBounds(e,s=2.5){let r=this.worldViewportBounds(this.scale*8),n=(r[0]-e.worldX)/e.widthMm*e.sourceWidthMm-s,a=(r[1]-e.worldY)/e.heightMm*e.sourceHeightMm-s,i=(r[2]-e.worldX)/e.widthMm*e.sourceWidthMm+s,o=(r[3]-e.worldY)/e.heightMm*e.sourceHeightMm+s;return[Math.max(-s,Math.min(n,i)),Math.max(-s,Math.min(a,o)),Math.min(e.sourceWidthMm+s,Math.max(n,i)),Math.min(e.sourceHeightMm+s,Math.max(a,o))]}render(){this.frameSerial+=1,this.resize(),this.writeGlobals();let e=this.visiblePages(),s=this.device.createCommandEncoder(),r=s.beginRenderPass({colorAttachments:[{view:this.context.getCurrentTexture().createView(),clearValue:{r:.045,g:.055,b:.073,a:1},loadOp:"clear",storeOp:"store"}]});this.showHierarchy&&this.edgeBuffer&&(r.setPipeline(this.edgePipeline),r.setBindGroup(0,this.edgeBindGroup),r.setVertexBuffer(0,this.edgeBuffer.buffer),r.draw(this.edgeBuffer.count)),r.setPipeline(this.pagePipeline);for(let i of e){let o=this.pageResources.get(i.id),c=this.activeNetUid&&i.netUids.includes(this.activeNetUid),l=this.domDetailPageIds.has(i.id),d=!l&&this.pageNativeDetailReady(i),f=this.pageUniformScratch;f[0]=i.worldX,f[1]=i.worldY,f[2]=i.widthMm,f[3]=i.heightMm,f[4]=i.id===this.selectedPageId?1:0,f[5]=c?1:0,f[6]=this.activeNetUid?1:0,f[7]=d||l?1:0,this.device.queue.writeBuffer(o.uniform,0,f),r.setBindGroup(0,o.bindGroup),r.draw(6);let p=ge(Math.ceil(this.pagePixelWidth(i)*1.3/512)*512,512,6144);o.textureWidth<p*.82&&this.loadPageTexture(i,p).catch(()=>{})}this.scheduleVisibleVectorLoads(e),this.drawVisibleImages(r,e),this.drawVisibleVectors(r,e);let n=this.writeNetTrackingOverlay();n&&!this.flowContext&&(r.setPipeline(this.netFlowPipeline),r.setBindGroup(0,this.edgeBindGroup),r.setVertexBuffer(0,this.netFlowBuffer),r.draw(n));let a=this.writeNetHighlights(e);return a&&(r.setPipeline(this.highlightPipeline),r.setBindGroup(0,this.edgeBindGroup),r.setVertexBuffer(0,this.highlightBuffer),r.draw(a)),r.end(),this.device.queue.submit([s.finish()]),this.renderFlowOverlay(n),this.evictVectorChunks(e),e}renderFlowOverlay(e){if(!this.flowContext)return;let s=this.device.createCommandEncoder(),r=s.beginRenderPass({colorAttachments:[{view:this.flowContext.getCurrentTexture().createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}]});e&&(r.setPipeline(this.netFlowPipeline),r.setBindGroup(0,this.edgeBindGroup),r.setVertexBuffer(0,this.netFlowBuffer),r.draw(e)),r.end(),this.device.queue.submit([s.finish()])}drawVisibleImages(e,s){if(!this.isNativeScene)return;let r=!1;for(let n of s){if(this.domDetailPageIds.has(n.id)||!this.pageNativeDetailReady(n))continue;let a=this.vectorChunks.get(n.id);if(!a?.images?.length)continue;let i=this.sourceViewportBounds(n,4);for(let o of a.images){if(!Ot(o.bounds,i))continue;let c=this.imageResources.get(o.path)||this.createImageResource(o.path);c.loaded||this.loadImageTexture(o.path).catch(()=>{});let l=o.worldOrigin||this.sourceToWorld(n,[o.xMm,o.yMm]),d=o.worldSize||this.sourceSizeToWorld(n,o.widthMm,o.heightMm),f=this.imageUniformScratch;f[0]=l[0],f[1]=l[1],f[2]=d[0],f[3]=d[1],f[4]=0,f[5]=0,f[6]=0,f[7]=0,this.device.queue.writeBuffer(c.uniform,0,f),r||(e.setPipeline(this.imagePipeline),r=!0),e.setBindGroup(0,c.bindGroup),e.draw(6)}}}drawVisibleVectors(e,s){if(!this.isNativeScene)return 0;let r=this.vectorScratch,n=0,a=0,i=0,o=0,c=!1,l=()=>{if(!n)return;let f=this.vectorBuffers[o];f||(f=this.device.createBuffer({size:La*4,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.vectorBuffers.push(f)),this.device.queue.writeBuffer(f,0,r,0,n),c||(e.setPipeline(this.vectorPipeline),e.setBindGroup(0,this.edgeBindGroup),c=!0);let p=Math.floor(n/6);e.setVertexBuffer(0,f),e.draw(p),i+=p,o+=1,n=0},d=f=>f>yh||f>r.length?(a+=1,!1):((n+f>yh||n+f>r.length)&&l(),!0);for(let f of s){if(this.domDetailPageIds.has(f.id)||!this.pageHasNativeDetail(f))continue;let p=this.vectorChunks.get(f.id);if(!p?.segments?.length&&!p?.fills?.length||!this.pageNativeDetailReady(f))continue;p.lastUsedFrame=this.frameSerial;let y=this.sourceViewportBounds(f),b=kh(p.spatial,y);for(let u of b.fills){if(!Ot(u.bounds,y)||!d(18))continue;let g=this.featuresById.get(u.featureId),h=this.activeNetUid&&g?.netUid===this.activeNetUid,w=this.selectedFeatureId===u.featureId?[.24,.58,1,1]:h?[.06,1,.24,1]:this.activeNetUid&&Lr(g)?Ah(g,u.kind,u.color):xc(g,u.kind,u.color),v=u.worldPoints||u.points.map(x=>this.sourceToWorld(f,x));n=nM(r,n,v[0],v[1],v[2],w)}for(let u of b.segments){if(!Ot(u.bounds,y))continue;let g=this.featuresById.get(u.featureId),h=this.activeNetUid&&g?.netUid===this.activeNetUid,m=this.selectedFeatureId===u.featureId,w=m?[.24,.58,1,1]:h?[.06,1,.24,1]:this.activeNetUid&&Lr(g)?Ah(g,u.kind,u.color):xc(g,u.kind,u.color),v=this.segmentWorldWidth(f,u,g,h||m);for(let x of this.visibleSegmentParts(f,u,g)){if(!d(36))continue;let T=x.worldA||this.sourceToWorld(f,x.a),S=x.worldB||this.sourceToWorld(f,x.b);n=rM(r,n,T,S,v,w)}}}return l(),this.truncatedVectorCount=a,this.vectorTruncated=a>0,this.lastVectorVertices=i,this.lastVectorChunks=o,i}pageHasNativeDetail(e){return this.isNativeScene?e?.nativeDetail?.enabled!==!1:!1}scheduleVisibleVectorLoads(e){if(!this.isNativeScene)return;let s=[...this.vectorChunks.values()].filter(a=>a?.promise&&!a.loaded).length,r=Math.max(0,U1-s);if(!r)return;let n=e.filter(a=>!this.domDetailPageIds.has(a.id)).filter(a=>this.pageHasNativeDetail(a)&&this.pageSourcePixelsPerMm(a)>=this.pageNativeDetailThresholds(a).prefetch).filter(a=>!this.vectorChunks.get(a.id)?.loaded&&!this.vectorChunks.get(a.id)?.promise).sort((a,i)=>{let o=Math.hypot(a.worldX+a.widthMm/2-this.center[0],a.worldY+a.heightMm/2-this.center[1]),c=Math.hypot(i.worldX+i.widthMm/2-this.center[0],i.worldY+i.heightMm/2-this.center[1]);return o-c});for(let a of n)if(this.loadPageVectors(a).catch(()=>{}),r-=1,!r)break}featurePrimitiveBounds(e,s){let r=this.vectorChunks.get(e.id);if(!r?.segments?.length&&!r?.fills?.length)return null;let n=[],a=[];for(let i of r.segments||[])i.featureId===s&&(n.push(i.a[0],i.b[0]),a.push(i.a[1],i.b[1]));for(let i of r.fills||[])if(i.featureId===s)for(let o of i.points||[])n.push(o[0]),a.push(o[1]);return n.length?[Math.min(...n),Math.min(...a),Math.max(...n),Math.max(...a)]:null}symbolClipBounds(e){if(this._symbolClipBounds||(this._symbolClipBounds=new Map),this._symbolClipBounds.has(e.id))return this._symbolClipBounds.get(e.id);let s=(this.featuresByPage[e.id]||[]).filter(r=>r?.kind==="symbol_body"&&r.boundsMm&&!String(r.sourceId||"").includes(":overplot")).map(r=>{let n=this.featurePrimitiveBounds(e,r.id)||r.boundsMm;return[n[0]-.02,n[1]-.02,n[2]+.02,n[3]+.02]}).filter(r=>{let n=r[2]-r[0],a=r[3]-r[1];return Math.max(n,a)<=12&&n*a<=80});return this._symbolClipBounds.set(e.id,s),s}visibleSegmentParts(e,s,r){if(s._visibleParts)return s._visibleParts;let n=String(r?.kind||""),a=String(r?.semanticRole||"");if(n!=="wire"&&a!=="wire")return s._visibleParts=[s],s._visibleParts;let i=[s];for(let o of this.symbolClipBounds(e)){let c=[];for(let l of i)c.push(...oM(l,o));if(i=c,!i.length)break}for(let o of i)o.worldA=qs(e,o.a),o.worldB=qs(e,o.b);return s._visibleParts=i,s._visibleParts}netTrackingSegments(){if(!this.activeNetUid)return{netUid:"",anchorsByPage:new Map,segments:[],intrasheetSegments:[]};let e=Number(this.selectedFeatureId||0),s=String(this.selectedFeatureKey||""),r=String(this.selectedSourceId||"");if(this.netTrackingCache?.netUid===this.activeNetUid&&this.netTrackingCache?.selectedFeatureId===e&&this.netTrackingCache?.selectedFeatureKey===s&&this.netTrackingCache?.selectedSourceId===r)return this.netTrackingCache;this.selectedIntrasheetLinkIndex=-1;let n=new Map(this.pages.map(b=>[b.id,b])),a=this.manifest.netToPages?.[this.activeNetUid]||[],i=a.length?a.map(b=>n.get(b)).filter(Boolean):this.pages.filter(b=>b.netUids?.includes(this.activeNetUid)),o=new Map;for(let b of i.slice(0,L1)){let u=this.netTrackingAnchorsForPage(b);u.length&&o.set(b.id,u)}let c=[],l=[];for(let[b,u]of o){let g=Eh(Z1(u),"intrasheet",b);c.push(...g),l.push(...g)}let d=[...o.entries()].map(([b,u])=>eM(n.get(b),u,{featureId:e,stableKey:s,sourceId:r})).filter(Boolean);c.push(...Eh(d,"intersheet",""));let f=l.map((b,u)=>({...b,intrasheetIndex:u})),p=0,y=c.map((b,u)=>{if(b.type!=="intrasheet")return{...b,id:u};let g=p;return p+=1,{...b,id:u,intrasheetIndex:g}});return this.netTrackingCache={netUid:this.activeNetUid,selectedFeatureId:e,selectedFeatureKey:s,selectedSourceId:r,anchorsByPage:o,segments:y,intrasheetSegments:f},this.selectedIntrasheetLinkIndex>=this.netTrackingCache.intrasheetSegments.length&&(this.selectedIntrasheetLinkIndex=-1),this.netTrackingCache}netTrackingAnchorsForPage(e){let s=this.featuresByPage[e.id]||[],r=[];for(let n of s){if(n.netUid!==this.activeNetUid||!n.boundsMm||!J1(n))continue;let a=n.boundsMm,i=[(a[0]+a[2])/2,(a[1]+a[3])/2],o=this.sourceToWorld(e,i);r.push({pageId:e.id,featureId:Number(n.id||0),stableKey:String(n.stableKey||""),sourceId:String(n.sourceId||n.sourceUid||n.objectId||""),kind:n.kind||n.semanticRole||"",source:i,world:o,bounds:a,priority:Q1(n)})}return r.sort((n,a)=>a.priority-n.priority||n.source[1]-a.source[1]||n.source[0]-a.source[0]),r}writeNetTrackingOverlay(){let e=this.netTrackingSegments();if(this.lastNetFlowSegments=e.segments.length,this.lastNetFlowIntrasheetSegments=e.intrasheetSegments.length,!e.segments.length)return this.lastNetFlowVertices=0,0;let s=this.worldViewportBounds(this.scale*96),r=this.netFlowScratch,n=0,a=0;for(let i of e.segments){if(!Ot(Th(i),s))continue;let o=i.type==="intrasheet"&&i.intrasheetIndex===this.selectedIntrasheetLinkIndex,c=o?9.5:i.type==="intersheet"?8:4.8,l=o?2:i.type==="intersheet"?1:0,d=aM(r,n,i.a,i.b,c*this.scale,l,a,this.scale);if(d!==n&&(n=d,a+=Math.hypot(i.b[0]-i.a[0],i.b[1]-i.a[1])/Math.max(this.scale,1e-6),n+24>r.length))break}return n?(this.device.queue.writeBuffer(this.netFlowBuffer,0,r,0,n),this.lastNetFlowVertices=n/4,n/4):(this.lastNetFlowVertices=0,0)}cycleNetIntrasheetLink(e=1){let s=this.netTrackingSegments();if(!s.intrasheetSegments.length)return null;let r=s.intrasheetSegments.length;this.selectedIntrasheetLinkIndex=(this.selectedIntrasheetLinkIndex+e+r)%r;let n=s.intrasheetSegments[this.selectedIntrasheetLinkIndex];if(!n)return null;let a=Th(n,14*this.scale);return this.center=[(a[0]+a[2])/2,(a[1]+a[3])/2],this.scale=Math.max((a[2]-a[0])/Math.max(1,this.canvas.width*.36),(a[3]-a[1])/Math.max(1,this.canvas.height*.3),this.scale*.35,.025),{pageId:n.pageId,segment:n}}writeNetHighlights(e){if(!this.activeNetUid)return 0;let s=this.highlightScratch,r=0,n=0;for(let a of e){let i=this.sourceViewportBounds(a,5);for(let o of this.featuresByPage[a.id]||[]){if(o.netUid!==this.activeNetUid||!o.boundsMm||!Ot(o.boundsMm,i))continue;let c=this.featureWorldBounds(a,o.boundsMm);if(r+16>s.length){n+=1;continue}s[r++]=c[0],s[r++]=c[1],s[r++]=c[2],s[r++]=c[1],s[r++]=c[2],s[r++]=c[1],s[r++]=c[2],s[r++]=c[3],s[r++]=c[2],s[r++]=c[3],s[r++]=c[0],s[r++]=c[3],s[r++]=c[0],s[r++]=c[3],s[r++]=c[0],s[r++]=c[1]}}return this.truncatedHighlightCount=n,r?(this.device.queue.writeBuffer(this.highlightBuffer,0,s,0,r),r/2):0}featureWorldBounds(e,s){return[e.worldX+s[0]/e.sourceWidthMm*e.widthMm,e.worldY+s[1]/e.sourceHeightMm*e.heightMm,e.worldX+s[2]/e.sourceWidthMm*e.widthMm,e.worldY+s[3]/e.sourceHeightMm*e.heightMm]}sourceToWorld(e,s){return[e.worldX+s[0]/e.sourceWidthMm*e.widthMm,e.worldY+s[1]/e.sourceHeightMm*e.heightMm]}sourceSizeToWorld(e,s,r){return[s/e.sourceWidthMm*e.widthMm,r/e.sourceHeightMm*e.heightMm]}async loadPageVectors(e){if(!this.pageHasNativeDetail(e)||!e.chunks?.lod2)return null;let s=this.vectorChunks.get(e.id);if(s?.loaded)return s;if(s?.promise)return s.promise;let r=(async()=>{try{let n=await fetch(new URL(e.chunks.lod2,this.manifestUrl));if(!n.ok)throw new Error(`Failed to load schematic vector chunk ${e.id}: ${n.status}`);let a=await n.json(),i=G1(a.primitives||[]);K1(e,i);let c=JSON.stringify(a).length,l={loaded:!0,segments:i.segments,fills:i.fills,images:i.images,spatial:Y1(i),unsupported:a.unsupported||[],bytes:c,lastUsedFrame:this.frameSerial};return this.vectorChunks.set(e.id,l),this.failedVectorChunks.delete(e.id),this.residentVectorBytes+=c,l}catch(n){let a=this.failedVectorChunks.get(e.id)||{count:0,message:""};throw this.failedVectorChunks.set(e.id,{count:a.count+1,message:n?.message||String(n)}),this.vectorChunks.delete(e.id),n}})();return this.vectorChunks.set(e.id,{loaded:!1,promise:r,segments:[]}),r}evictVectorChunks(e){if(this.residentVectorBytes<=xh)return;let s=new Set(e.map(n=>n.id)),r=[...this.vectorChunks.entries()].filter(([,n])=>n?.loaded).filter(([n])=>!s.has(n)&&n!==this.selectedPageId).sort((n,a)=>(n[1].lastUsedFrame||0)-(a[1].lastUsedFrame||0));for(let[n,a]of r)if(this.vectorChunks.delete(n),this.residentVectorBytes=Math.max(0,this.residentVectorBytes-(a.bytes||0)),this.residentVectorBytes<=xh*.82)break}stats(){let e=this.visiblePages(),s=e.map(n=>this.pageSourcePixelsPerMm(n)),r=e.map(n=>this.pageNativeDetailThresholds(n).enter);return{residentVectorBytes:this.residentVectorBytes,vectorChunks:[...this.vectorChunks.values()].filter(n=>n?.loaded).length,vectorLoads:[...this.vectorChunks.values()].filter(n=>n?.promise&&!n.loaded).length,failedVectorChunks:this.failedVectorChunks.size,vectorVertices:this.lastVectorVertices||0,vectorDrawChunks:this.lastVectorChunks||0,truncatedVectors:this.truncatedVectorCount||0,nativeDetailPages:[...this.nativeDetailState.values()].filter(Boolean).length,nativePxPerMm:Number((Math.max(0,...s)||0).toFixed(2)),nativeThresholdPxPerMm:Number((r.length?Math.min(...r):0).toFixed(2)),domDetailPages:this.domDetailPageIds.size,netFlowSegments:this.lastNetFlowSegments||0,netFlowIntrasheetSegments:this.lastNetFlowIntrasheetSegments||0,netFlowVertices:this.lastNetFlowVertices||0}}setDomDetailPageIds(e){this.domDetailPageIds=new Set(e||[])}async loadPageTexture(e,s){let r=`${e.id}:${s}`;if(this.loading.has(r))return this.loading.get(r);let n=this.pageResources.get(e.id);if(!n||n.textureWidth>=s)return;let a=(async()=>{if(!n.svgBlob){let c=await fetch(new URL(D1(e),this.manifestUrl));if(!c.ok)throw new Error(`Failed to load schematic page ${e.name}: ${c.status}`);n.svgBlob=await c.blob(),this.downloadedBytes+=n.svgBlob.size}let i=n.svgBlob,o=URL.createObjectURL(i);try{let c=new Image;if(c.decoding="async",c.src=o,await c.decode(),n.textureWidth>=s)return;let l=Math.max(64,Math.round(s*e.heightMm/e.widthMm)),d=new OffscreenCanvas(s,l),f=d.getContext("2d",{alpha:!1});f.fillStyle="#ffffff",f.fillRect(0,0,s,l),f.drawImage(c,0,0,s,l);let p=await createImageBitmap(d),y=this.device.createTexture({size:[s,l],format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});this.device.queue.copyExternalImageToTexture({source:p},{texture:y},[s,l]),p.close(),n.texture!==this.placeholder&&n.texture.destroy(),n.texture=y,n.textureWidth=s,this.updateBindGroup(n)}finally{URL.revokeObjectURL(o),this.loading.delete(r)}})();return this.loading.set(r,a),a}preloadOverview(){let e=[...this.pages],s=async()=>{for(;e.length;){let r=e.shift();await this.loadPageTexture(r,512).catch(()=>{})}};return Promise.all(Array.from({length:Math.min(4,e.length)},s))}screenToWorld(e,s){let r=this.canvas.getBoundingClientRect(),n=(e-r.left)*this.canvas.width/r.width,a=(s-r.top)*this.canvas.height/r.height;return[this.center[0]+(n-this.canvas.width/2)*this.scale,this.center[1]+(a-this.canvas.height/2)*this.scale]}worldToScreen(e,s){let r=this.canvas.clientWidth/this.canvas.width,n=this.canvas.clientHeight/this.canvas.height;return[((e-this.center[0])/this.scale+this.canvas.width/2)*r,((s-this.center[1])/this.scale+this.canvas.height/2)*n]}hitPage(e,s){let[r,n]=this.screenToWorld(e,s);return[...this.pages].reverse().find(a=>r>=a.worldX&&r<=a.worldX+a.widthMm&&n>=a.worldY&&n<=a.worldY+a.heightMm)||null}async pickFeature(e,s){if(!this.isNativeScene)return this.hitFeature(e,s);let r=this.hitPage(e,s);if(!r)return null;if(!this.pageHasNativeDetail(r))return this.hitFeature(e,s);await this.loadPageVectors(r);let n=await this.gpuPickFeature(r,e,s);return n&&!Fr(n)?{page:r,feature:n,source:this.clientToSource(r,e,s),native:!0,gpu:!0}:this.hitFeature(e,s)}hitFeature(e,s){let r=this.hitPage(e,s);if(!r)return null;let[n,a]=this.clientToSource(r,e,s),i=Math.max(.45,5*this.scale*this.canvas.width/Math.max(1,this.canvas.clientWidth)*r.sourceWidthMm/r.widthMm),o=this.hitResidentVectorFeature(r,n,a,i);if(o)return{page:r,feature:o,source:[n,a],native:!0};let c=this.hitSymbolInterior(r,n,a);if(c)return{page:r,feature:c,source:[n,a],native:!0,interior:!0};let l=(this.featuresByPage[r.id]||[]).filter(d=>{if(Fr(d))return!1;let f=d.boundsMm;return f&&n>=f[0]-i&&n<=f[2]+i&&a>=f[1]-i&&a<=f[3]+i}).map(d=>({feature:d,priority:Pr(d),area:Math.max(1e-4,(d.boundsMm[2]-d.boundsMm[0])*(d.boundsMm[3]-d.boundsMm[1]))})).sort((d,f)=>f.priority-d.priority||d.area-f.area);return{page:r,feature:l[0]?.feature||null,source:[n,a]}}hitSymbolInterior(e,s,r){let n=null;for(let a of this.featuresByPage[e.id]||[]){let i=String(a?.kind||"");if(i!=="symbol_body"&&i!=="symbol_instance"||String(a?.sourceId||"").includes(":overplot"))continue;let o=a.boundsMm;if(!o||s<o[0]||s>o[2]||r<o[1]||r>o[3])continue;let c=Math.max(1e-4,(o[2]-o[0])*(o[3]-o[1])),l=(i==="symbol_body"?0:1e6)+c;(!n||l<n.score)&&(n={feature:a,score:l})}return n?.feature||null}clientToSource(e,s,r){let[n,a]=this.screenToWorld(s,r);return[(n-e.worldX)/e.widthMm*e.sourceWidthMm,(a-e.worldY)/e.heightMm*e.sourceHeightMm]}ensurePickTexture(){this.pickTexture&&this.pickTextureSize[0]===this.canvas.width&&this.pickTextureSize[1]===this.canvas.height||(this.pickTexture&&this.pickTexture.destroy(),this.pickTexture=this.device.createTexture({size:[this.canvas.width,this.canvas.height],format:"r32uint",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC}),this.pickTextureSize=[this.canvas.width,this.canvas.height])}writePickVectors(e){let s=new ArrayBuffer(Fa*12),r=new DataView(s),n=0,a=[];for(let i of e){let o=this.vectorChunks.get(i.id);if(!o?.segments?.length&&!o?.fills?.length&&!o?.images?.length)continue;let c=this._pickSourcePointByPage?.get(i.id),l=c?[c[0]-2.5,c[1]-2.5,c[0]+2.5,c[1]+2.5]:[0,0,i.sourceWidthMm,i.sourceHeightMm],d=kh(o.spatial,l);for(let f of d.images){if(!Ot(f.bounds,l))continue;let p=this.featuresById.get(f.featureId);!p||Fr(p)||a.push({page:i,image:f,feature:p,priority:Pr(p)-5})}for(let f of d.fills){if(!Ot(f.bounds,l))continue;let p=this.featuresById.get(f.featureId);!p||Fr(p)||a.push({page:i,fill:f,feature:p,priority:Pr(p)-2})}for(let f of d.segments){if(!Ot(f.bounds,l))continue;let p=this.featuresById.get(f.featureId);!p||Fr(p)||a.push({page:i,segment:f,feature:p,priority:Pr(p)})}}a.sort((i,o)=>i.priority-o.priority);for(let{page:i,segment:o,fill:c,image:l,feature:d}of a){if(n+6>Fa)break;if(l){let f=this.sourceToWorld(i,[l.xMm,l.yMm]),p=this.sourceToWorld(i,[l.xMm+l.widthMm,l.yMm]),y=this.sourceToWorld(i,[l.xMm,l.yMm+l.heightMm]),b=this.sourceToWorld(i,[l.xMm+l.widthMm,l.yMm+l.heightMm]);n=vc(r,n,f,p,y,l.featureId),n=vc(r,n,y,p,b,l.featureId)}else if(c){let f=c.worldPoints||c.points.map(p=>this.sourceToWorld(i,p));n=vc(r,n,f[0],f[1],f[2],c.featureId)}else{let f=Math.max(this.segmentWorldWidth(i,o,d,!1),this.scale*7);for(let p of this.visibleSegmentParts(i,o,d)){if(n+6>Fa)break;let y=p.worldA||this.sourceToWorld(i,p.a),b=p.worldB||this.sourceToWorld(i,p.b);n=cM(r,n,y,b,f,o.featureId)}}}return n?(this.device.queue.writeBuffer(this.pickVertexBuffer,0,s,0,n*12),n):0}async gpuPickFeature(e,s,r){if(this.pickPending)return null;let n=this.clientToSource(e,s,r);this._pickSourcePointByPage=new Map([[e.id,n]]);let a=this.writePickVectors([e]);if(this._pickSourcePointByPage=null,!a)return null;this.resize(),this.writeGlobals(),this.ensurePickTexture();let i=this.canvas.getBoundingClientRect(),o=Math.max(0,Math.min(this.canvas.width-1,Math.floor((s-i.left)*this.canvas.width/i.width))),c=Math.max(0,Math.min(this.canvas.height-1,Math.floor((r-i.top)*this.canvas.height/i.height))),l=this.device.createCommandEncoder(),d=l.beginRenderPass({colorAttachments:[{view:this.pickTexture.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}]});d.setPipeline(this.pickPipeline),d.setBindGroup(0,this.edgeBindGroup),d.setVertexBuffer(0,this.pickVertexBuffer),d.draw(a),d.end(),l.copyTextureToBuffer({texture:this.pickTexture,origin:{x:o,y:c}},{buffer:this.pickReadBuffer,bytesPerRow:256,rowsPerImage:1},{width:1,height:1,depthOrArrayLayers:1}),this.pickPending=!0,this.device.queue.submit([l.finish()]);try{await this.pickReadBuffer.mapAsync(GPUMapMode.READ);let f=new DataView(this.pickReadBuffer.getMappedRange()).getUint32(0,!0);return this.pickReadBuffer.unmap(),f&&this.featuresById.get(f)||null}finally{this.pickReadBuffer.mapState==="mapped"&&this.pickReadBuffer.unmap(),this.pickPending=!1}}hitResidentVectorFeature(e,s,r,n){if(!this.isNativeScene)return null;let a=this.vectorChunks.get(e.id);if(!a?.loaded)return null;let i=null;for(let o of a.segments){let c=this.featuresById.get(o.featureId),l=Math.max(n,(o.widthMm||0)*.5+n*.45);if(c)for(let d of this.visibleSegmentParts(e,o,c)){let f=iM([s,r],d.a,d.b);if(f>l)continue;let p=f-Pr(c)*.025+(Lr(c)?0:8);(!i||p<i.score)&&(i={feature:c,score:p})}}return i?.feature||null}segmentWorldWidth(e,s,r,n){let a=(s.widthMm||.15)/Math.max(1,e.sourceWidthMm)*e.widthMm;return Math.max(a,this.scale*sM(r,s.kind,n))}pan(e,s){let r=this.canvas.width/Math.max(1,this.canvas.clientWidth);this.center[0]-=e*this.scale*r,this.center[1]-=s*this.scale*r}zoom(e,s,r){let n=this.screenToWorld(s,r);this.scale=ge(this.scale*Math.exp(e*.0015),.015,16);let a=this.screenToWorld(s,r);this.center[0]+=n[0]-a[0],this.center[1]+=n[1]-a[1]}framePage(e){e&&(this.resize(),this.center=[e.worldX+e.widthMm/2,e.worldY+e.heightMm/2],this.scale=Math.max(e.widthMm/Math.max(1,this.canvas.width*.88),e.heightMm/Math.max(1,this.canvas.height*.84)))}frameWorld(){this.resize(),this.center=[(this.world.minX+this.world.maxX)/2,(this.world.minY+this.world.maxY)/2],this.scale=Math.max((this.world.maxX-this.world.minX)/Math.max(1,this.canvas.width*.9),(this.world.maxY-this.world.minY)/Math.max(1,this.canvas.height*.88),.05)}};function D1(t){return t.thumbnail?.path||t.svg}function z1(t){if(t.schema==="prism.schematic_vector_a0.features"){let e=new Map((t.features||[]).map(r=>[Number(r.id),r])),s={};for(let[r,n]of Object.entries(t.pages||{}))s[r]=n.map(a=>e.get(Number(a))).filter(Boolean);return s}return t.pages||{}}function G1(t){let e=[],s=[],r=[];for(let n of t){let a=Number(n.featureId||0);if(!a)continue;if(n.kind==="plotimage"&&n.image?.path){let m=n.xMm||0,w=n.yMm||0,v=n.widthMm||0,x=n.heightMm||0;r.push({featureId:a,kind:n.kind,xMm:m,yMm:w,widthMm:v,heightMm:x,bounds:[m,w,m+v,w+x],path:n.image.path});continue}let i=String(n.semanticRole||""),o=n.radiusMm||n.diameterMm/2||0,c=String(n.fill||"").toUpperCase()==="FILLED_SHAPE",l=n.widthMm||n.pen_widthMm||(i==="junction"?.08:.15),d=String(n.lineStyle||n.line_style||"DEFAULT").toUpperCase(),f=n.color||n.strokeColor||n.style?.color||"",p=n.fillColor||n.color||n.style?.color||"",y=(m,w)=>X1(e,{featureId:a,kind:n.kind,widthMm:l,lineStyle:d,color:f},m,w),b=n.x1Mm,u=n.y1Mm,g=n.x2Mm,h=n.y2Mm;if(n.trianglesMm?.length){for(let m of n.trianglesMm)Array.isArray(m)&&m.length===3&&s.push({featureId:a,kind:n.kind,color:p,points:m,bounds:Ih(m)});if(n.pointsMm?.length>=2){for(let m=1;m<n.pointsMm.length;m+=1)y(n.pointsMm[m-1],n.pointsMm[m]);Sh(n)&&y(n.pointsMm[n.pointsMm.length-1],n.pointsMm[0])}}else if(n.pointsMm?.length>=2){c&&n.pointsMm.length>=3&&W1(s,a,n.kind,n.pointsMm,p);for(let m=1;m<n.pointsMm.length;m+=1)y(n.pointsMm[m-1],n.pointsMm[m]);Sh(n)&&y(n.pointsMm[n.pointsMm.length-1],n.pointsMm[0])}else if(n.polylinesMm?.length){for(let m of n.polylinesMm)if(!(!Array.isArray(m)||m.length<2))for(let w=1;w<m.length;w+=1)y(m[w-1],m[w])}else if(Number.isFinite(b)&&Number.isFinite(u)&&Number.isFinite(g)&&Number.isFinite(h))n.kind==="rect"?(c&&H1(s,a,n.kind,[b,u,g,h],p),y([b,u],[g,u]),y([g,u],[g,h]),y([g,h],[b,h]),y([b,h],[b,u])):y([b,u],[g,h]);else if(Number.isFinite(n.cxMm)&&Number.isFinite(n.cyMm)){let m=n.radiusMm||n.diameterMm/2||.4;c&&q1(s,a,n.kind,[n.cxMm,n.cyMm],m,p),$1(e,{featureId:a,kind:n.kind,widthMm:l,lineStyle:d,color:f},[n.cxMm,n.cyMm],m)}else if(n.contoursMm?.length){for(let m of n.contoursMm)if(!(!Array.isArray(m)||m.length<2)){for(let w=1;w<m.length;w+=1)y(m[w-1],m[w]);y(m[m.length-1],m[0])}}else if(Number.isFinite(n.start_xMm)&&Number.isFinite(n.start_yMm)&&Number.isFinite(n.end_xMm)&&Number.isFinite(n.end_yMm))Number.isFinite(n.mid_xMm)&&Number.isFinite(n.mid_yMm)?(y([n.start_xMm,n.start_yMm],[n.mid_xMm,n.mid_yMm]),y([n.mid_xMm,n.mid_yMm],[n.end_xMm,n.end_yMm])):y([n.start_xMm,n.start_yMm],[n.end_xMm,n.end_yMm]);else if(Number.isFinite(n.start_xMm)&&Number.isFinite(n.start_yMm)&&Number.isFinite(n.mid_xMm)&&Number.isFinite(n.mid_yMm)&&Number.isFinite(n.end_xMm)&&Number.isFinite(n.end_yMm))y([n.start_xMm,n.start_yMm],[n.mid_xMm,n.mid_yMm]),y([n.mid_xMm,n.mid_yMm],[n.end_xMm,n.end_yMm]);else if(n.boundsMm&&n.kind!=="text"){let[m,w,v,x]=n.boundsMm;y([m,w],[v,w]),y([v,w],[v,x]),y([v,x],[m,x]),y([m,x],[m,w])}}return{segments:e,fills:s,images:r}}function K1(t,e){for(let s of e.segments||[])s.worldA=qs(t,s.a),s.worldB=qs(t,s.b);for(let s of e.fills||[])s.worldPoints=s.points.map(r=>qs(t,r));for(let s of e.images||[])s.worldOrigin=qs(t,[s.xMm,s.yMm]),s.worldSize=V1(t,s.widthMm,s.heightMm)}function qs(t,e){return[t.worldX+e[0]/t.sourceWidthMm*t.widthMm,t.worldY+e[1]/t.sourceHeightMm*t.heightMm]}function V1(t,e,s){return[e/t.sourceWidthMm*t.widthMm,s/t.sourceHeightMm*t.heightMm]}function H1(t,e,s,r,n){let[a,i,o,c]=r;t.push({featureId:e,kind:s,color:n,points:[[a,i],[o,i],[a,c]],bounds:[a,i,o,c]},{featureId:e,kind:s,color:n,points:[[a,c],[o,i],[o,c]],bounds:[a,i,o,c]})}function q1(t,e,s,r,n,a){for(let o=0;o<36;o+=1){let c=o/36*Math.PI*2,l=(o+1)/36*Math.PI*2;t.push({featureId:e,kind:s,color:a,points:[r,[r[0]+Math.cos(c)*n,r[1]+Math.sin(c)*n],[r[0]+Math.cos(l)*n,r[1]+Math.sin(l)*n]],bounds:[r[0]-n,r[1]-n,r[0]+n,r[1]+n]})}}function W1(t,e,s,r,n){let a=r[0],i=Ih(r);for(let o=2;o<r.length;o+=1)t.push({featureId:e,kind:s,color:n,points:[a,r[o-1],r[o]],bounds:i})}function X1(t,e,s,r){let n=Mh(s,r,e.widthMm||.15),a=e.lineStyle||"DEFAULT";if(!["DASH","DASHED","DOT","DOTTED","DASHDOT","DASH_DOT"].includes(a)){t.push({...e,a:s,b:r,bounds:n});return}let i=r[0]-s[0],o=r[1]-s[1],c=Math.hypot(i,o);if(c<1e-6)return;let l=i/c,d=o/c,f=Math.max(e.widthMm*4,.45),p=a.includes("DOT")?[f*.8,f*.75,f*3,f*.75]:[f*3,f*1.5],y=0,b=0;for(;y<c;){let u=Math.min(p[b%p.length],c-y);if(b%2===0){let g=[s[0]+l*y,s[1]+d*y],h=[s[0]+l*(y+u),s[1]+d*(y+u)];t.push({...e,a:g,b:h,bounds:Mh(g,h,e.widthMm||.15)})}y+=u,b+=1}}function $1(t,e,s,r){for(let a=0;a<32;a+=1){let i=a/32*Math.PI*2,o=(a+1)/32*Math.PI*2;t.push({...e,a:[s[0]+Math.cos(i)*r,s[1]+Math.sin(i)*r],b:[s[0]+Math.cos(o)*r,s[1]+Math.sin(o)*r],bounds:[s[0]-r,s[1]-r,s[0]+r,s[1]+r]})}}function Ih(t,e=0){let s=1/0,r=1/0,n=-1/0,a=-1/0;for(let i of t||[])s=Math.min(s,i[0]),r=Math.min(r,i[1]),n=Math.max(n,i[0]),a=Math.max(a,i[1]);return Number.isFinite(s)?[s-e,r-e,n+e,a+e]:[0,0,0,0]}function Mh(t,e,s=0){let r=Math.max(.05,s*.5);return[Math.min(t[0],e[0])-r,Math.min(t[1],e[1])-r,Math.max(t[0],e[0])+r,Math.max(t[1],e[1])+r]}function Ot(t,e){return!t||!e?!0:t[0]<=e[2]&&t[2]>=e[0]&&t[1]<=e[3]&&t[3]>=e[1]}function Y1(t){let e={cellSize:j1,cells:new Map,segments:t.segments||[],fills:t.fills||[],images:t.images||[],queryId:0};for(let s of e.segments)yc(e,"segments",s);for(let s of e.fills)yc(e,"fills",s);for(let s of e.images)yc(e,"images",s);return e}function yc(t,e,s){let r=s.bounds;if(!r)return;let n=Math.floor(r[0]/t.cellSize),a=Math.floor(r[2]/t.cellSize),i=Math.floor(r[1]/t.cellSize),o=Math.floor(r[3]/t.cellSize);for(let c=i;c<=o;c+=1)for(let l=n;l<=a;l+=1){let d=`${l}:${c}`,f=t.cells.get(d);f||(f={segments:[],fills:[],images:[]},t.cells.set(d,f)),f[e].push(s)}}function kh(t,e){if(!t)return{segments:[],fills:[],images:[]};t.queryId=(t.queryId||0)+1;let s=t.queryId,r={segments:[],fills:[],images:[]},n=Math.floor(e[0]/t.cellSize),a=Math.floor(e[2]/t.cellSize),i=Math.floor(e[1]/t.cellSize),o=Math.floor(e[3]/t.cellSize);for(let c=i;c<=o;c+=1)for(let l=n;l<=a;l+=1){let d=t.cells.get(`${l}:${c}`);d&&(wc(d.segments,r.segments,s,"segments"),wc(d.fills,r.fills,s,"fills"),wc(d.images,r.images,s,"images"))}return r}function wc(t,e,s,r){let n=`_${r}QueryId`;for(let a of t)a[n]!==s&&(a[n]=s,e.push(a))}function Sh(t){let e=String(t.kind||"");if(String(t.fill||"").toUpperCase()==="FILLED_SHAPE"||t.closed===!0||["polygon","fill"].includes(e))return!0;let r=t.pointsMm||[];if(r.length>=3){let n=r[0],a=r[r.length-1];return Math.hypot(n[0]-a[0],n[1]-a[1])<1e-6}return!1}function Lr(t){return!!t?.netUid}function J1(t){let e=String(t?.kind||""),s=String(t?.semanticRole||"");return e==="pin"||e==="pin_body"||e==="label"||e==="global_label"||e==="hierarchical_label"||e==="netclass_flag"||e==="power_symbol"||e==="power_port"||s==="label"||s==="global_label"||s==="hierarchical_label"}function Q1(t){let e=String(t?.kind||""),s=String(t?.semanticRole||"");return e==="global_label"||s==="global_label"?130:e==="hierarchical_label"||s==="hierarchical_label"?125:e==="label"||s==="label"?118:e==="pin"||e==="pin_body"?106:e==="power_symbol"||e==="power_port"||e==="netclass_flag"?98:50}function Z1(t){if(t.length<=vh)return t;let e=t.slice(0,vh);return e.sort((s,r)=>s.source[1]-r.source[1]||s.source[0]-r.source[0]),e}function eM(t,e,s={}){if(!t||!e?.length)return null;let r=s.featureId||s.stableKey||s.sourceId?e.find(l=>s.featureId&&Number(l.featureId||0)===Number(s.featureId)||s.stableKey&&l.stableKey===s.stableKey||s.sourceId&&l.sourceId===s.sourceId):null;if(r)return{...r,kind:"selected-net-occurrence",priority:200};let n=e.filter(l=>l.priority>=118).slice(0,16),a=n.length?n:e.slice(0,16),i=0,o=0;for(let l of a)i+=l.world[0],o+=l.world[1];let c=[i/a.length,o/a.length];return{pageId:t.id,featureId:a[0]?.featureId||0,kind:"page-net-occurrence",source:[0,0],world:c,bounds:[c[0],c[1],c[0],c[1]],priority:1}}function Eh(t,e,s){if(!t||t.length<2)return[];let r=t.map(i=>({...i})).sort((i,o)=>i.world[1]-o.world[1]||i.world[0]-o.world[0]),n=[],a=r.shift();for(;r.length;){let i=0,o=1/0;for(let l=0;l<r.length;l+=1){let d=r[l],f=Math.hypot(d.world[0]-a.world[0],d.world[1]-a.world[1]);f<o&&(o=f,i=l)}let c=r.splice(i,1)[0];n.push({type:e,pageId:s||a.pageId||c.pageId||"",a:a.world,b:c.world,sourceFeatureIds:[a.featureId,c.featureId].filter(Boolean)}),a=c}return n}function Th(t,e=0){return[Math.min(t.a[0],t.b[0])-e,Math.min(t.a[1],t.b[1])-e,Math.max(t.a[0],t.b[0])+e,Math.max(t.a[1],t.b[1])+e]}function Pr(t){let e=String(t?.kind||""),r=String(t?.semanticRole||"")||e;return r==="pin_number"||r==="pin_name"?120:r==="pin_body"||e==="pin"?110:r==="symbol_reference"||r==="symbol_value"?92:e==="junction"||e==="no_connect"?88:e==="wire"||e==="bus"||e==="bus_entry"?78:r==="symbol_body"||e==="symbol_body"?45:e==="symbol_instance"||e==="symbol_overplot"?30:e==="text"||String(r).includes("text")?24:10}function Fr(t){let e=String(t?.kind||""),s=String(t?.semanticRole||"");if(e==="page"||e==="sheet_header")return!0;if(e==="graphic_rect"&&s==="graphic_rect"&&!t?.netUid&&!t?.componentUid){let r=t.boundsMm||[];return r[2]-r[0]>150&&r[3]-r[1]>120}return!1}function tM(t){if(!t||typeof t!="string")return null;let s=t.trim().match(/^#([0-9a-f]{6})([0-9a-f]{2})?$/i);if(!s)return null;let r=s[1],n=s[2]??"ff";return[parseInt(r.slice(0,2),16)/255,parseInt(r.slice(2,4),16)/255,parseInt(r.slice(4,6),16)/255,parseInt(n,16)/255]}function xc(t,e,s=""){let r=tM(s||t?.color||"");return t?.kind==="dnp_marker"?r||[.86,.04,.05,.85]:t?.dnp&&["symbol_reference","symbol_value","symbol_text"].includes(String(t?.kind||""))?[.5,.52,.54,.56]:r||(t?.dnp?[.5,.52,.54,.56]:Lr(t)?[.12,.56,.2,.96]:t?.kind==="pin_name"?[0,.28,.31,.96]:t?.kind==="pin_number"?[.45,.17,.16,.96]:t?.kind==="pin_body"?[.28,.18,.18,.88]:t?.kind==="symbol_body"||t?.kind==="symbol_instance"?[.42,.18,.18,.72]:t?.kind==="symbol_reference"||t?.kind==="symbol_value"?[.05,.13,.16,.94]:t?.kind==="text"||String(e||"").startsWith("text")?[.05,.13,.16,.94]:[.16,.17,.19,.7])}function Ah(t,e,s=""){let r=xc(t,e,s);return[r[0]*.72,r[1]*.72,r[2]*.72,Math.min(r[3],.38)]}function sM(t,e,s){return s?5.5:t?.kind==="dnp_marker"?3:["pin_name","pin_number"].includes(String(t?.kind||""))?1.5:t?.kind==="pin_body"?1.7:String(e||"").startsWith("text")?1.35:e==="bus"||t?.kind==="bus"?4.2:Lr(t)?2.6:t?.kind==="symbol_body"||t?.kind==="symbol_instance"||t?.kind==="sheet"?1.5:1.25}function ja(t,e,s,r){return t[e++]=s[0],t[e++]=s[1],t[e++]=r[0],t[e++]=r[1],t[e++]=r[2],t[e++]=r[3],e}function rM(t,e,s,r,n,a){let i=_h(s,r,n);if(!i)return e;for(let o of i)e=ja(t,e,o,a);return e}function nM(t,e,s,r,n,a){return e=ja(t,e,s,a),e=ja(t,e,r,a),e=ja(t,e,n,a),e}function Hs(t,e,s,r,n){return t[e++]=s[0],t[e++]=s[1],t[e++]=r,t[e++]=n,e}function aM(t,e,s,r,n,a,i,o){let c=r[0]-s[0],l=r[1]-s[1],d=Math.hypot(c,l);if(d<1e-6||e+24>t.length)return e;let f=n*.5,p=c/d,b=-(l/d)*f,u=p*f,g=[s[0]+b,s[1]+u],h=[s[0]-b,s[1]-u],m=[r[0]+b,r[1]+u],w=[r[0]-b,r[1]-u],v=i+d/Math.max(o,1e-6);return e=Hs(t,e,g,i,a),e=Hs(t,e,h,i,a),e=Hs(t,e,m,v,a),e=Hs(t,e,m,v,a),e=Hs(t,e,h,i,a),e=Hs(t,e,w,v,a),e}function _h(t,e,s){let r=e[0]-t[0],n=e[1]-t[1],a=Math.hypot(r,n);if(a<1e-6)return null;let i=s*.5,o=r/a*i,c=n/a*i,l=-n/a*i,d=r/a*i,f=[t[0]-o,t[1]-c],p=[e[0]+o,e[1]+c],y=[f[0]+l,f[1]+d],b=[f[0]-l,f[1]-d],u=[p[0]+l,p[1]+d],g=[p[0]-l,p[1]-d];return[y,b,u,u,b,g]}function iM(t,e,s){let r=s[0]-e[0],n=s[1]-e[1],a=r*r+n*n||1,i=ge(((t[0]-e[0])*r+(t[1]-e[1])*n)/a,0,1),o=e[0]+r*i,c=e[1]+n*i;return Math.hypot(t[0]-o,t[1]-c)}function oM(t,e){let[s,r,n,a]=e,[i,o]=t.a,[c,l]=t.b,d=1e-6,f=(p,y)=>({...t,a:p,b:y});if(Math.abs(o-l)<=d){let p=o;if(p<r-d||p>a+d)return[t];let y=Math.min(i,c),b=Math.max(i,c),u=Math.max(y,s),g=Math.min(b,n);if(g<=u+d)return[t];let h=[],m=i<=c;if(y<u-d){let w=m?[y,p]:[u,p],v=m?[u,p]:[y,p];h.push(f(w,v))}if(g<b-d){let w=m?[g,p]:[b,p],v=m?[b,p]:[g,p];h.push(f(w,v))}return h}if(Math.abs(i-c)<=d){let p=i;if(p<s-d||p>n+d)return[t];let y=Math.min(o,l),b=Math.max(o,l),u=Math.max(y,r),g=Math.min(b,a);if(g<=u+d)return[t];let h=[],m=o<=l;if(y<u-d){let w=m?[p,y]:[p,u],v=m?[p,u]:[p,y];h.push(f(w,v))}if(g<b-d){let w=m?[p,g]:[p,b],v=m?[p,b]:[p,g];h.push(f(w,v))}return h}return[t]}function Ua(t,e,s,r){let n=e*12;t.setFloat32(n,s[0],!0),t.setFloat32(n+4,s[1],!0),t.setUint32(n+8,r,!0)}function cM(t,e,s,r,n,a){let i=_h(s,r,n);if(!i)return e;for(let o of i)Ua(t,e,o,a),e+=1;return e}function vc(t,e,s,r,n,a){return Ua(t,e,s,a),Ua(t,e+1,r,a),Ua(t,e+2,n,a),e+3}function lM(t,e){let s=Array.isArray(t?.layerIds)?t.layerIds:[];if(s.length<2&&t?.startLayerId!=null&&t?.endLayerId!=null&&(s=[t.startLayerId,t.endLayerId]),s.length<2&&t?.layerMask!=null)try{let r=BigInt(String(t.layerMask));s=e.filter((n,a)=>(r&1n<<BigInt(a))!==0n).map(n=>n.id)}catch{s=[]}return s}function dM(t){let e=t?.objectFeatureId??t?.id;if(e!=null&&Number.isFinite(Number(e))&&Number(e)!==0)return`feature:${Number(e)}`;let s=String(t?.sourceUid||"");return s?`source:${s}`:""}function Rh(t,e){let s=new Map(t.map((o,c)=>[Number(o.id),c])),r=new Map(t.map(o=>[Number(o.id),o])),n=new Map,a=new Set,i={thru:0,blind:0,buried:0};for(let o of e){let c=dM(o);if(c){if(a.has(c))continue;a.add(c)}let l=[...new Set(lM(o,t).map(Number))].filter(w=>s.has(w)).sort((w,v)=>s.get(w)-s.get(v));if(l.length<2)continue;let d=l[0],f=l[l.length-1],p=s.get(d),y=s.get(f),b=p===0,u=y===t.length-1,g=b&&u?"thru":b||u?"blind":"buried";i[g]+=1;let h=`${d}:${f}:${g}`,m=n.get(h);if(m){m.count+=1;continue}n.set(h,{startId:d,endId:f,startName:r.get(d)?.name||String(d),endName:r.get(f)?.name||String(f),startIndex:p,endIndex:y,type:g,count:1})}return{counts:i,spans:[...n.values()]}}var jr="http://www.w3.org/2000/svg";var uM=new Set(["script","foreignobject","iframe","object","embed"]),fM=new Set(["href","xlink:href"]),hM=1,pM=18,bM=8,Ka=class t{static create(e,s,r,n,a={}){return new t(e,s,r,n,a)}constructor(e,s,r,n,a){this.host=e,this.manifestUrl=s,this.manifest=r,this.featuresByPage=n||{},this.callbacks=a,this.activePage=null,this.activeSvgUrl="",this.container=null,this.svg=null,this.overlay=null,this.mountedPages=new Map,this.loadingPages=new Map,this.svgCache=new Map,this.serial=0,this.maxMountedWorldPages=hM,this.maxCachedSvgPages=pM,this.worldHandlersInstalled=!1,this.worldDrag=null,this.view={scale:1,tx:0,ty:0},this.drag=null,this.selected=null,this.highlightedNetUid="",this.index=Oh(),this.lastStats={mountedPages:0,domNodes:0,indexedFeatures:0,indexedNets:0,mountMs:0,coldMounts:0,warmMounts:0,highlightMs:0,selectionMs:0,cachedSvgPages:0,cachedSvgBytes:0,heapMb:null,fallbackReason:""}}get active(){return!!(this.container&&this.activePage)}get worldActive(){return this.mountedPages.size>0}stats(){return{...this.lastStats,activePage:this.activePage?.name||[...this.mountedPages.values()][0]?.page?.name||"-",mountedPages:this.active?1:this.mountedPages.size}}dispose(){this.unmountPage(),this.unmountWorldPages()}unmountPage(){this.container?.remove(),this.container=null,this.svg=null,this.overlay=null,this.activePage=null,this.activeSvgUrl="",this.index=Oh(),this.host.hidden=!0}unmountWorldPages(){for(let e of this.mountedPages.values())e.container.remove();this.mountedPages.clear(),this.loadingPages.clear(),this.active||(this.host.hidden=!0)}async preloadPages(e){let s=performance.now(),r=await Promise.allSettled((e||[]).slice(0,bM).map(n=>this.loadSvgTemplate(n)));this.lastStats.preloadedPages=r.filter(n=>n.status==="fulfilled"&&n.value).length,this.lastStats.preloadMs=performance.now()-s,this.updateCacheStats()}syncWorldPages(e,s,r={}){if(!s)return;this.installWorldHandlers(s);let n=(e||[]).slice(0,r.maxMountedPages||this.maxMountedWorldPages),a=new Set(n.map(i=>i.id));for(let[i,o]of this.mountedPages)a.has(i)||(o.container.remove(),this.mountedPages.delete(i));for(let i of n){let o=this.mountedPages.get(i.id);if(o)o.lastUsed=++this.serial,this.positionWorldEntry(o,s);else if(!this.loadingPages.has(i.id)){let c=this.mountWorldPage(i).then(l=>{l&&a.has(i.id)?this.positionWorldEntry(l,s):l?.container.remove()}).finally(()=>this.loadingPages.delete(i.id));this.loadingPages.set(i.id,c)}}this.pruneMountedWorldPages(a),this.host.hidden=n.length===0&&!this.active,this.setSelection(this.selected),this.setHighlightedNet(r.activeNetUid??this.highlightedNetUid),this.lastStats.mountedPages=this.mountedPages.size,this.updateCacheStats()}async mountWorldPage(e){let s=performance.now(),r=this.hasCachedSvg(e),n=await this.loadImportedSvg(e);if(!n)return null;let a=document.createElement("div");a.className="svg-dom-page svg-dom-world-page",a.dataset.pageId=e.id,a.append(n),this.host.append(a);let i=Ch(n),o=Bh(n),c=Nh(n,e,this.featuresByPage[e.id]||[]),l={page:e,container:a,svg:n,overlay:i,selectionOverlay:o,index:c,mountMs:performance.now()-s,lastUsed:++this.serial,warm:r};return this.mountedPages.set(e.id,l),this.lastStats={...this.lastStats,mountedPages:this.mountedPages.size,domNodes:[...this.mountedPages.values()].reduce((d,f)=>d+f.svg.querySelectorAll("*").length,0),indexedFeatures:[...this.mountedPages.values()].reduce((d,f)=>d+f.index.featureToElements.size,0),indexedNets:new Set([...this.mountedPages.values()].flatMap(d=>[...d.index.netToElements.keys()])).size,mountMs:l.mountMs,coldMounts:this.lastStats.coldMounts+(l.warm?0:1),warmMounts:this.lastStats.warmMounts+(l.warm?1:0),fallbackReason:""},this.updateCacheStats(),l}async loadImportedSvg(e){let s=await this.loadSvgTemplate(e);return s?s.cloneNode(!0):null}async loadSvgTemplate(e){let s=this.svgUrlForPage(e),r=this.svgCache.get(s);if(r?.template)return r.lastUsed=++this.serial,r.template;if(r?.promise)return r.promise;let n=performance.now(),a=(async()=>{let i=await fetch(s,{cache:"default"});if(!i.ok)return this.lastStats.fallbackReason=`Failed to load SVG page ${e.id}: ${i.status}`,this.callbacks.onFallback?.(this.lastStats.fallbackReason),null;let o=await i.text(),l=new DOMParser().parseFromString(o,"image/svg+xml"),d=l.documentElement;if(!d||d.localName.toLowerCase()!=="svg"||l.querySelector("parsererror"))return this.lastStats.fallbackReason=`Invalid SVG for page ${e.id}`,this.callbacks.onFallback?.(this.lastStats.fallbackReason),null;gM(l,s,e.id);let f=document.importNode(d,!0);f.classList.add("svg-dom-page-svg"),MM(f);let p=this.svgCache.get(s)||{};return Object.assign(p,{template:f,promise:null,pageId:e.id,byteLength:o.length*2,loadMs:performance.now()-n,lastUsed:++this.serial}),this.svgCache.set(s,p),this.pruneSvgCache(),this.updateCacheStats(),f})();return this.svgCache.set(s,{promise:a,pageId:e.id,byteLength:0,loadMs:0,lastUsed:++this.serial}),a}svgUrlForPage(e){return new URL(e.svg||e.thumbnail?.path,this.manifestUrl).toString()}positionWorldEntry(e,s){let{page:r,container:n}=e,[a,i]=s.worldToScreen(r.worldX,r.worldY),[o,c]=s.worldToScreen(r.worldX+r.widthMm,r.worldY+r.heightMm),l=Math.max(1,o-a),d=Math.max(1,c-i);n.style.transform=`translate3d(${a}px, ${i}px, 0)`,n.style.width=`${l}px`,n.style.height=`${d}px`}installWorldHandlers(e){if(this.worldHandlersInstalled)return;this.worldHandlersInstalled=!0;let s=this.host;s.oncontextmenu=r=>r.preventDefault(),s.onpointerdown=r=>{let n=r.button===0&&!r.shiftKey&&!!r.target.closest?.("text"),i=r.target.closest?.("[data-feature-key]")?null:this.featureAtEvent(r);this.worldDrag={pointerId:r.pointerId,startX:r.clientX,startY:r.clientY,lastX:r.clientX,lastY:r.clientY,button:r.button,moved:!1,pan:!n&&(r.button===0||r.button===1||r.shiftKey),allowTextSelection:n},n||s.setPointerCapture(r.pointerId)},s.onpointermove=r=>{if(!this.worldDrag||this.worldDrag.pointerId!==r.pointerId)return;let n=r.clientX-this.worldDrag.lastX,a=r.clientY-this.worldDrag.lastY;this.worldDrag.lastX=r.clientX,this.worldDrag.lastY=r.clientY,Math.hypot(r.clientX-this.worldDrag.startX,r.clientY-this.worldDrag.startY)>3&&(this.worldDrag.moved=!0),this.worldDrag.pan&&e.pan(n,a)},s.onpointerup=r=>{if(!this.worldDrag||this.worldDrag.pointerId!==r.pointerId)return;let n=this.worldDrag;if(this.worldDrag=null,n.allowTextSelection||s.releasePointerCapture(r.pointerId),n.button!==0||n.moved)return;let a=r.target.closest?.("[data-feature-key]");if(a)this.selectElement(a,r);else{let i=this.featureAtEvent(r);i?this.selectFeature(i.entry,i.feature,r):this.callbacks.onBlank?.()}},s.ondblclick=r=>{let n=r.target.closest?.("[data-feature-key]"),a=n?null:this.featureAtEvent(r),i=a?.entry||this.entryForPoint(r.clientX,r.clientY),o=n?this.selectionFromElement(n):a?this.selectionFromFeature(a.entry,a.feature):this.selected;Ph(o)?this.callbacks.onOpenPage?.(o):o?.netUid?this.callbacks.onHighlightNet?.(o.netUid,o):!a&&i?.page&&this.callbacks.onOpenPage?.({kind:"page",pageId:i.page.id,page:i.page})},s.onwheel=r=>{r.preventDefault(),Math.abs(r.deltaX)>Math.abs(r.deltaY)*.65?e.pan(-r.deltaX,-r.deltaY):e.zoom(r.deltaY,r.clientX,r.clientY)}}async focusPage(e,s={}){if(!e)return!1;if(this.activePage?.id===e.id&&this.active)return s.frame!==!1&&this.fitPage(),!0;let r=performance.now(),n=await this.loadImportedSvg(e);if(!n)return!1;let a=document.createElement("div");return a.className="svg-dom-page",a.append(n),this.host.replaceChildren(a),this.host.hidden=!1,this.container=a,this.svg=n,this.activePage=e,this.activeSvgUrl=new URL(e.svg||e.thumbnail?.path,this.manifestUrl).toString(),this.overlay=Ch(n),this.selectionOverlay=Bh(n),this.index=Nh(n,e,this.featuresByPage[e.id]||[]),this.installPageHandlers(),this.fitPage(),this.setSelection(this.selected),this.setHighlightedNet(this.highlightedNetUid),this.lastStats={...this.lastStats,mountedPages:1,domNodes:n.querySelectorAll("*").length,indexedFeatures:this.index.featureToElements.size,indexedNets:this.index.netToElements.size,mountMs:performance.now()-r,fallbackReason:""},this.updateCacheStats(),!0}installPageHandlers(){let e=this.host;e.oncontextmenu=s=>s.preventDefault(),e.onpointerdown=s=>{if(!this.active)return;let r=s.button===0&&!s.shiftKey&&!!s.target.closest?.("text"),n=s.target.closest?.("[data-feature-key]"),a=n?null:this.featureAtEvent(s);this.drag={pointerId:s.pointerId,startX:s.clientX,startY:s.clientY,lastX:s.clientX,lastY:s.clientY,button:s.button,moved:!1,pan:!r&&(s.button===0||s.button===1||s.shiftKey),featureElement:n,allowTextSelection:r},r||e.setPointerCapture(s.pointerId)},e.onpointermove=s=>{if(!this.drag||this.drag.pointerId!==s.pointerId)return;let r=s.clientX-this.drag.lastX,n=s.clientY-this.drag.lastY;this.drag.lastX=s.clientX,this.drag.lastY=s.clientY,Math.hypot(s.clientX-this.drag.startX,s.clientY-this.drag.startY)>3&&(this.drag.moved=!0),this.drag.pan&&(this.view.tx+=r,this.view.ty+=n,this.applyTransform())},e.onpointerup=s=>{if(!this.drag||this.drag.pointerId!==s.pointerId)return;let r=this.drag;if(this.drag=null,r.allowTextSelection||e.releasePointerCapture(s.pointerId),r.button!==0||r.moved)return;let n=s.target.closest?.("[data-feature-key]");if(n)this.selectElement(n,s);else{let a=this.featureAtEvent(s);a?this.selectFeature(a.entry,a.feature,s):this.callbacks.onBlank?.()}},e.ondblclick=s=>{let r=s.target.closest?.("[data-feature-key]"),n=r?null:this.featureAtEvent(s),a=r?this.selectionFromElement(r):n?this.selectionFromFeature(n.entry,n.feature):this.selected;Ph(a)?this.callbacks.onOpenPage?.(a):a?.netUid?this.callbacks.onHighlightNet?.(a.netUid,a):!n&&this.activePage&&this.callbacks.onOpenPage?.({kind:"page",pageId:this.activePage.id,page:this.activePage})},e.onwheel=s=>{if(s.preventDefault(),!this.active)return;if(Math.abs(s.deltaX)>Math.abs(s.deltaY)*.65){this.view.tx-=s.deltaX,this.view.ty-=s.deltaY,this.applyTransform();return}let r=this.host.getBoundingClientRect(),n=s.clientX-r.left,a=s.clientY-r.top,i=this.screenToSvg(n,a),o=Math.exp(-s.deltaY*.0016);this.view.scale=za(this.view.scale*o,.02,80),this.view.tx=n-i[0]*this.view.scale,this.view.ty=a-i[1]*this.view.scale,this.applyTransform()}}selectElement(e,s){let r=performance.now(),n=this.selectionFromElement(e);if(this.setSelection(n),s){let a=this.host.getBoundingClientRect();n.anchor={x:s.clientX-a.left,y:s.clientY-a.top}}this.callbacks.onSelect?.(n),this.lastStats.selectionMs=performance.now()-r}selectFeature(e,s,r){let n=performance.now(),a=this.selectionFromFeature(e,s);if(this.setSelection(a),r){let i=this.host.getBoundingClientRect();a.anchor={x:r.clientX-i.left,y:r.clientY-i.top}}this.callbacks.onSelect?.(a),this.lastStats.selectionMs=performance.now()-n}selectionFromElement(e){let s=e.dataset.featureKey||"",r=this.entryForElement(e),n=r.index.featureByKey.get(s)||{};return this.selectionFromFeature(r,n,e)}selectionFromFeature(e,s,r=null){let n=s?.stableKey||r?.dataset?.featureKey||"",a=e?.page||this.activePage,i=s?.kind||r?.dataset?.role||r?.dataset?.primitive||"feature",o=s?.netUid||r?.dataset?.netUid||"",c=s?.netName||r?.dataset?.netName||"";return i==="sheet"?{kind:"sheet",featureKey:n,sheetInstancePath:s?.sheetInstancePath||a?.sheetInstancePath||"",sourceId:s?.sourceId||r?.dataset?.sourceId||r?.dataset?.objectId||r?.dataset?.uuid||"",sheetName:s?.sheet_name||s?.sheetName||r?.dataset?.sheetName||s?.objectId||"",sheetFile:s?.sheet_file||s?.sheetFile||r?.dataset?.sheetFile||"",feature:s}:i==="pin"||i==="pin_body"||i==="pin_name"||i==="pin_number"||r?.dataset?.pin?{kind:"pin",featureKey:n,sheetInstancePath:s?.sheetInstancePath||a?.sheetInstancePath||"",sourceId:s?.sourceId||r?.dataset?.sourceId||r?.dataset?.objectId||r?.dataset?.uuid||"",symbolUuid:s?.symbolUuid||r?.dataset?.symbolUuid||"",reference:s?.reference||r?.dataset?.designator||r?.dataset?.component||r?.dataset?.ref||"",pinNumber:s?.pinNumber||r?.dataset?.pin||"",pinName:s?.pinName||"",netUid:o,netName:c,feature:s}:i==="symbol_body"||i==="symbol_instance"||i==="component"||r?.dataset?.ref?{kind:"component",featureKey:n,sheetInstancePath:s?.sheetInstancePath||a?.sheetInstancePath||"",sourceId:s?.sourceId||r?.dataset?.sourceId||r?.dataset?.objectId||r?.dataset?.uuid||"",symbolUuid:s?.symbolUuid||r?.dataset?.symbolUuid||"",reference:s?.reference||r?.dataset?.designator||r?.dataset?.component||r?.dataset?.ref||"",netUid:o,netName:c,feature:s}:{kind:o?"feature":i,featureKey:n,sheetInstancePath:s?.sheetInstancePath||a?.sheetInstancePath||"",sourceId:s?.sourceId||r?.dataset?.sourceId||r?.dataset?.objectId||r?.dataset?.uuid||"",role:i,netUid:o,netName:c,feature:s}}setSelection(e){this.selected=e||null;for(let r of this.host.querySelectorAll(".prism-svg-selected"))r.classList.remove("prism-svg-selected");for(let r of this.host.querySelectorAll("[data-prism-overlay='selection']"))r.replaceChildren();let s=e?.featureKey||"";if(s){for(let r of this.entries()){for(let n of r.index.featureToElements.get(s)||[])n.classList.add("prism-svg-selected");this.drawSelectionOverlay(r,e)}for(let r of this.index.featureToElements.get(s)||[])r.classList.add("prism-svg-selected");this.drawSelectionOverlay({page:this.activePage,index:this.index,selectionOverlay:this.selectionOverlay},e)}}setHighlightedNet(e){this.highlightedNetUid=e||"";let s=performance.now();for(let r of this.entries())this.updateEntryHighlight(r);if(!this.svg||!this.overlay){this.lastStats.highlightMs=performance.now()-s;return}this.updateEntryHighlight({svg:this.svg,overlay:this.overlay,index:this.index,page:this.activePage}),this.lastStats.highlightMs=performance.now()-s}updateEntryHighlight(e){if(!e?.svg||!e?.overlay||(e.overlay.replaceChildren(),!this.highlightedNetUid))return;let s=Ga(e.svg,e.page),r=document.createElementNS(jr,"rect");r.setAttribute("x",String(s[0])),r.setAttribute("y",String(s[1])),r.setAttribute("width",String(s[2])),r.setAttribute("height",String(s[3])),r.setAttribute("class","prism-svg-net-dimmer"),e.overlay.append(r);let a=(e.index.netToElements.get(this.highlightedNetUid)||[]).slice(0,2200);for(let i of a){let o=kM(i);e.overlay.append(o)}}entries(){return[...this.mountedPages.values()]}entryForElement(e){let r=e.closest?.(".svg-dom-page")?.dataset.pageId||"";return this.mountedPages.get(r)||{page:this.activePage,index:this.index,svg:this.svg,overlay:this.overlay,selectionOverlay:this.selectionOverlay}}featureAtEvent(e){let s=this.entryForPoint(e.clientX,e.clientY);if(!s)return null;let r=this.clientToSvg(s,e.clientX,e.clientY);if(!r)return null;let n=Math.max(.18,5*EM(s)),i=s.index.features.filter(o=>(o?.domBoundsMm||o?.boundsMm)&&jh(o)).filter(o=>r[0]>=(o.domBoundsMm||o.boundsMm)[0]-n&&r[0]<=(o.domBoundsMm||o.boundsMm)[2]+n&&r[1]>=(o.domBoundsMm||o.boundsMm)[1]-n&&r[1]<=(o.domBoundsMm||o.boundsMm)[3]+n).map(o=>({feature:o,priority:AM(o),area:Math.max(1e-4,((o.domBoundsMm||o.boundsMm)[2]-(o.domBoundsMm||o.boundsMm)[0])*((o.domBoundsMm||o.boundsMm)[3]-(o.domBoundsMm||o.boundsMm)[1]))})).sort((o,c)=>c.priority-o.priority||o.area-c.area)[0]?.feature;return i?{entry:s,feature:i,point:r}:null}entryForPoint(e,s){for(let r of[...this.entries()].reverse()){let n=r.container.getBoundingClientRect();if(e>=n.left&&e<=n.right&&s>=n.top&&s<=n.bottom)return r}if(this.container){let r=this.container.getBoundingClientRect();if(e>=r.left&&e<=r.right&&s>=r.top&&s<=r.bottom)return{page:this.activePage,container:this.container,svg:this.svg,index:this.index,selectionOverlay:this.selectionOverlay}}return null}clientToSvg(e,s,r){if(!e?.container||!e?.svg||!e?.page)return null;let n=e.container.getBoundingClientRect();if(!n.width||!n.height)return null;let a=Ga(e.svg,e.page);return[a[0]+(s-n.left)/n.width*a[2],a[1]+(r-n.top)/n.height*a[3]]}drawSelectionOverlay(e,s){if(!e?.selectionOverlay||!s?.featureKey)return;let r=e.index.featureByKey.get(s.featureKey),n=r?.domBoundsMm||r?.boundsMm;if(!n)return;let[a,i,o,c]=n,l=document.createElementNS(jr,"rect");l.setAttribute("x",String(a)),l.setAttribute("y",String(i)),l.setAttribute("width",String(Math.max(.001,o-a))),l.setAttribute("height",String(Math.max(.001,c-i))),l.setAttribute("rx","0.65"),l.setAttribute("ry","0.65"),l.setAttribute("class","prism-svg-selection-box"),e.selectionOverlay.append(l)}fitPage(){if(!this.svg||!this.activePage)return;let e=Ga(this.svg,this.activePage),s=e[2]||this.activePage.sourceWidthMm||this.activePage.widthMm||1,r=e[3]||this.activePage.sourceHeightMm||this.activePage.heightMm||1,n=this.host.getBoundingClientRect(),a=Math.min(n.width/s,n.height/r)*.92;this.view.scale=za(a,.02,80),this.view.tx=(n.width-s*this.view.scale)/2-e[0]*this.view.scale,this.view.ty=(n.height-r*this.view.scale)/2-e[1]*this.view.scale,this.applyTransform()}frameSelection(e=this.selected){if(!e?.featureKey||!this.active){this.fitPage();return}let s=this.index.featureToElements.get(e.featureKey)||[],r=Lh(s);if(!r)return;let n=this.host.getBoundingClientRect(),a=Math.max(1,r[2]-r[0]),i=Math.max(1,r[3]-r[1]),o=Math.min(n.width/a,n.height/i)*.36;this.view.scale=za(o,.04,80),this.view.tx=n.width/2-(r[0]+r[2])/2*this.view.scale,this.view.ty=n.height/2-(r[1]+r[3])/2*this.view.scale,this.applyTransform()}pan(e,s){this.active&&(this.view.tx+=e,this.view.ty+=s,this.applyTransform())}zoom(e,s,r){if(!this.active)return;let n=this.host.getBoundingClientRect(),a=(s??n.left+n.width/2)-n.left,i=(r??n.top+n.height/2)-n.top,o=this.screenToSvg(a,i),c=Math.exp(-e*.0016);this.view.scale=za(this.view.scale*c,.02,80),this.view.tx=a-o[0]*this.view.scale,this.view.ty=i-o[1]*this.view.scale,this.applyTransform()}screenToSvg(e,s){return[(e-this.view.tx)/Math.max(1e-6,this.view.scale),(s-this.view.ty)/Math.max(1e-6,this.view.scale)]}applyTransform(){this.container&&(this.container.style.transform=`translate3d(${this.view.tx}px, ${this.view.ty}px, 0) scale(${this.view.scale})`)}hasCachedSvg(e){return!!this.svgCache.get(this.svgUrlForPage(e))?.template}pruneMountedWorldPages(e=new Set){if(this.mountedPages.size<=this.maxMountedWorldPages)return;let s=[...this.mountedPages.entries()].filter(([r])=>!e.has(r)).sort((r,n)=>(r[1].lastUsed||0)-(n[1].lastUsed||0));for(let[r,n]of s){if(this.mountedPages.size<=this.maxMountedWorldPages)break;n.container.remove(),this.mountedPages.delete(r)}}pruneSvgCache(){let e=[...this.svgCache.entries()].filter(([,n])=>n?.template);if(e.length<=this.maxCachedSvgPages)return;let s=new Set([...this.mountedPages.values()].map(n=>this.svgUrlForPage(n.page)));this.activePage&&s.add(this.svgUrlForPage(this.activePage));let r=e.filter(([n])=>!s.has(n)).sort((n,a)=>(n[1].lastUsed||0)-(a[1].lastUsed||0));for(let[n]of r){if([...this.svgCache.values()].filter(a=>a?.template).length<=this.maxCachedSvgPages)break;this.svgCache.delete(n)}}updateCacheStats(){let e=[...this.svgCache.values()].filter(r=>r?.template);this.lastStats.cachedSvgPages=e.length,this.lastStats.cachedSvgBytes=e.reduce((r,n)=>r+(n.byteLength||0),0);let s=performance?.memory;this.lastStats.heapMb=s?.usedJSHeapSize?s.usedJSHeapSize/1048576:null}};function gM(t,e,s){for(let a of[...t.querySelectorAll("*")]){if(uM.has(a.localName.toLowerCase())){a.remove();continue}for(let i of[...a.attributes]){let o=i.name,c=o.toLowerCase(),l=i.value||"";if(c.startsWith("on")){a.removeAttribute(o);continue}if((c==="href"||c==="xlink:href"||c==="src")&&Uh(l)){if((c==="href"||c==="xlink:href")&&a.localName.toLowerCase()==="image"&&_M(l))continue;a.removeAttribute(o);continue}c==="style"&&a.setAttribute(o,NM(l))}}let r=`prism-${Mc(s)}-`,n=new Map;for(let a of t.querySelectorAll("[id]")){let i=a.getAttribute("id"),o=`${r}${Mc(i)}`;n.set(i,o),a.setAttribute("id",o)}for(let a of t.querySelectorAll("*"))for(let i of[...a.attributes]){let o=i.name.toLowerCase(),c=i.value||"";fM.has(o)&&(c.startsWith("#")&&n.has(c.slice(1))?c=`#${n.get(c.slice(1))}`:RM(c)&&(c=new URL(c,e).toString())),c=CM(c,n),a.setAttribute(i.name,c)}}function Nh(t,e,s){let r=new Map,n=new Map,a=new Map,i=[];for(let d of s){let f=wM(d,e);i.push(f),n.set(f.stableKey,f),a.set(Number(f.id||0),f);for(let p of vM(f))r.has(p)||r.set(p,[]),r.get(p).push(f)}let o=new Map,c=new Map,l=new Map;for(let d of i)l.set(d.stableKey,d);for(let d of t.querySelectorAll("[data-uuid], [data-element-key], [data-primitive], [data-ref], [data-pin], [data-object-id], [data-designator], [data-component]")){let f=mM(d,r,e);if(f&&!jh(f)||!f&&!IM(d))continue;let p=xM(d,e),y=f?.stableKey||p,b=f?.netUid||"",u=f?.netName||"";d.classList.add("prism-feature"),d.dataset.featureKey=y,d.dataset.sourceId=f?.sourceId||d.dataset.uuid||d.dataset.elementKey||"",d.dataset.role=f?.kind||d.dataset.primitive||d.dataset.ref||"feature",f?.id&&(d.dataset.featureId=String(f.id)),b&&(d.dataset.netUid=b),u&&(d.dataset.netName=u),d.id||(d.id=`prism-feature-${Mc(y)}`),Fh(o,y,d),l.set(y,f||{id:0,stableKey:y,kind:d.dataset.role,sourceId:d.dataset.sourceId,sheetInstancePath:e.sheetInstancePath||""}),b&&Fh(c,b,d)}for(let[d,f]of o){let p=l.get(d),y=Lh(f);p&&y&&(p.domBoundsMm=SM(p.boundsMm,y))}return{featureToElements:o,netToElements:c,featureByKey:l,byId:a,bySource:r,features:i}}function mM(t,e,s){let n=[t.dataset.uuid,t.dataset.elementKey,t.dataset.sourceId,t.dataset.objectId,t.dataset.componentUid,t.dataset.componentUuid,t.dataset.ref&&`${t.dataset.ref}:${t.dataset.pin||""}`].filter(Boolean).flatMap(i=>e.get(i)||[]);if(!n.length)return null;let a=String(t.dataset.primitive||t.dataset.ref||t.dataset.pin||"").toLowerCase();return n.map(i=>({feature:i,score:yM(i,a,s)})).sort((i,o)=>o.score-i.score)[0].feature}function yM(t,e,s){let r=0,n=String(t.kind||"").toLowerCase();return t.sheetInstancePath===s.sheetInstancePath&&(r+=20),t.netUid&&(r+=4),e&&n.includes(e)&&(r+=8),e==="symbol"&&n==="symbol_body"&&(r+=12),(e==="label"||e==="port")&&(n.includes("label")||n.includes("port"))&&(r+=12),e==="sheet"&&n==="sheet"&&(r+=12),n!=="record"&&(r+=2),n.includes("pin")&&(r+=2),r}function wM(t,e){let s=t.sourceId||t.sourceUid||t.uuid||t.objectId||t.stableKey||"";return{...t,id:Number(t.id||0),sourceId:s,stableKey:t.stableKey||`${e.sheetInstancePath||e.id}|${s}|0|${t.kind||"feature"}|0`,sheetInstancePath:t.sheetInstancePath||e.sheetInstancePath||""}}function vM(t){let e=new Set([t.sourceId,t.sourceUid,t.uuid,t.objectId,t.stableKey].filter(Boolean).map(String));return t.reference&&t.pinNumber&&e.add(`${t.reference}:${t.pinNumber}`),t.componentDesignator&&e.add(t.componentDesignator),t.reference&&e.add(t.reference),[...e]}function xM(t,e){let s=t.dataset.uuid||t.dataset.elementKey||t.dataset.objectId||t.dataset.ref||t.id||"svg",r=t.dataset.primitive||t.dataset.role||t.localName||"feature";return`${e.sheetInstancePath||e.id}|${s}|0|${r}|0`}function MM(t){let e=document.createElementNS(jr,"style");e.textContent=`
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
  `,t.prepend(e)}function Ch(t){let e=document.createElementNS(jr,"g");return e.setAttribute("class","prism-svg-net-overlay"),e.setAttribute("data-prism-overlay","net-highlight"),t.append(e),e}function Bh(t){let e=document.createElementNS(jr,"g");return e.setAttribute("class","prism-svg-selection-overlay"),e.setAttribute("data-prism-overlay","selection"),e.style.pointerEvents="none",t.append(e),e}function kM(t){let e=t.cloneNode(!0);e.removeAttribute("id"),e.removeAttribute("data-feature-key"),e.removeAttribute("data-net-uid"),e.removeAttribute("data-net-name"),e.classList.add("prism-svg-net-overlay-clone");for(let s of[e,...Array.from(e.querySelectorAll?.("*")||[])])s instanceof SVGElement&&(s.removeAttribute("filter"),s.style.pointerEvents="none",s.style.stroke="#18ef52",s.style.fill="none",s.style.opacity="0.98",s.style.vectorEffect="non-scaling-stroke");return e}function Lh(t){let e=null;for(let s of t)if(s.getBBox)try{let r=s.getBBox(),n=[r.x,r.y,r.x+r.width,r.y+r.height];e=e?[Math.min(e[0],n[0]),Math.min(e[1],n[1]),Math.max(e[2],n[2]),Math.max(e[3],n[3])]:n}catch{}return e}function SM(t,e){return t?e?[Math.min(t[0],e[0]),Math.min(t[1],e[1]),Math.max(t[2],e[2]),Math.max(t[3],e[3])]:t:e}function Ga(t,e){let s=t.getAttribute("viewBox");if(s){let r=s.trim().split(/[\s,]+/).map(Number);if(r.length===4&&r.every(Number.isFinite))return r}return[0,0,e.sourceWidthMm||e.widthMm||1,e.sourceHeightMm||e.heightMm||1]}function Oh(){return{featureToElements:new Map,netToElements:new Map,featureByKey:new Map,byId:new Map,bySource:new Map,features:[]}}function EM(t){let e=t?.container?.getBoundingClientRect?.();if(!t?.svg||!t?.page||!e?.width||!e?.height)return .1;let s=Ga(t.svg,t.page);return Math.max(s[2]/e.width,s[3]/e.height)}function TM(t){let e=String(t?.kind||"").toLowerCase(),s=String(t?.semanticRole||"").toLowerCase(),r=`${t?.sourceId||""} ${t?.objectId||""} ${t?.text||""}`.toLowerCase();return e.includes("page")||s.includes("page")||e.includes("background")||s.includes("background")||r.includes("background")||r.includes("sheet_header")||r.includes("sheet header")||r.includes("drawing-sheet")}function AM(t){let e=String(t?.kind||t?.semanticRole||"").toLowerCase();return e.includes("pin")?90:e.includes("label")||e.includes("port")?78:e.includes("wire")||e.includes("bus")||e.includes("junction")?70:e.includes("symbol")||e.includes("component")?54:e.includes("image")?30:20}function jh(t){if(!t||TM(t))return!1;let e=String(t.kind||t.semanticRole||"").toLowerCase();return["pin","label","port","wire","bus","junction","no_connect","symbol","component","sheet","image","text"].some(s=>e.includes(s))}function IM(t){let e=`${t?.dataset?.primitive||""} ${t?.dataset?.ref||""} ${t?.dataset?.role||""} ${t?.dataset?.objectId||""} ${t?.dataset?.text||""}`.toLowerCase();return!e||e.includes("background")||e.includes("sheet_header")||e.includes("sheet header")||e.includes("drawing-sheet")?!1:["pin","label","port","wire","bus","junction","no_connect","symbol","component","sheet","image","text"].some(s=>e.includes(s))}function Ph(t){return String(t?.kind||t?.feature?.kind||"").toLowerCase()==="sheet"}function Fh(t,e,s){t.has(e)||t.set(e,[]),t.get(e).push(s)}function Uh(t){let e=String(t||"").trim().toLowerCase();return!e||e.startsWith("#")?!1:e.startsWith("javascript:")||e.startsWith("data:")||e.startsWith("http://")||e.startsWith("https://")}function _M(t){return/^data:image\/(?:png|jpe?g|gif|webp);base64,[a-z0-9+/=\s]+$/i.test(String(t||"").trim())}function RM(t){let e=String(t||"").trim();return e&&!e.startsWith("#")&&!/^[a-z][a-z0-9+.-]*:/i.test(e)}function NM(t){return String(t||"").replace(/url\(([^)]+)\)/gi,(e,s)=>{let r=s.trim().replace(/^['"]|['"]$/g,"");return Uh(r)?"none":e})}function CM(t,e){let s=String(t||"");return s=s.replace(/url\(#([^)]+)\)/g,(r,n)=>e.has(n)?`url(#${e.get(n)})`:r),s=s.replace(/^#(.+)$/,(r,n)=>e.has(n)?`#${e.get(n)}`:r),s}function Mc(t){return String(t||"").trim().replace(/[^a-zA-Z0-9_-]+/g,"-").replace(/^-+|-+$/g,"").slice(0,96)||"item"}function za(t,e,s){return Math.max(e,Math.min(s,t))}function zh(t,e,s=0){return[t/1e3,-e/1e3,s]}function BM({rotation:t=0,mirror:e=!1,tilt:s=0}){let r=e?[-1,0,0]:[1,0,0],n=[0,1,0],a=e?[0,0,-1]:[0,0,1],i=Math.cos(t),o=Math.sin(t),c=r.map((b,u)=>i*b+o*n[u]),l=n.map((b,u)=>-o*r[u]+i*b),d=Math.cos(s),f=Math.sin(s),p=a.map((b,u)=>d*b-f*l[u]),y=l.map((b,u)=>f*a[u]+d*b);return{right:c,up:y,back:p}}function Sc(t,e,s,r,n=0){let{up:a,back:i}=BM(t),o=zh(t.center[0],t.center[1],n),c=r*3,l=o.map((p,y)=>p+i[y]*c),d=1/(t.zoom*1e3),f=Un(e*d,s*d,-r*40,r*40);return Dt(f,jn(l,o,a))}function OM(t,e,s,r){let[n,a,i]=r,o=t[0]*n+t[4]*a+t[8]*i+t[12],c=t[1]*n+t[5]*a+t[9]*i+t[13],l=t[3]*n+t[7]*a+t[11]*i+t[15];return l>0?[(o/l+1)/2*e,(1-c/l)/2*s]:null}function Ur(t){let e=t[0]*1e3,s=t[3]*1e3,r=-t[4]*1e3,n=-t[1]*1e3;return{box:{x:e,y:r,w:s-e,h:n-r},bottom:t[2]+t[5]<0}}function Ec(t,e){return t?e?t[2]:t[5]:0}function Gh(t,e,s,r,n){let a=zt(t),i=Sc(e,s,r,a,e.focusZ??0);return OM(i,s,r,zh(n[0],n[1],e.focusZ??0))}var PM=([t,e,s,r])=>({x:Math.min(t,s),y:Math.min(e,r),w:Math.abs(s-t),h:Math.abs(r-e)}),kc=t=>[t.x+t.w/2,t.y+t.h/2],Dh=new WeakMap;function FM(t,e){let s=Dh.get(t);if(s)return s;let r=new Map,n=new Map;for(let c of t.features.values()){if(c.sourceUid&&r.set(String(c.sourceUid),c),c.kind!=="pad")continue;let l=/^(.*):pad:\d+:(.+)$/.exec(String(c.sourceUid||""));if(!l)continue;let d=`${l[1]}\0${l[2]}`;n.has(d)||n.set(d,[]),n.get(d).push(c)}let a=new Map;for(let c of e?.physical_objects||[])c.kind==="footprint_body"&&c.designator&&c.bbox_mm?.length===4&&a.set(c.designator,c);let i=new Map((e?.physical_objects||[]).map(c=>[c.uid,c])),o={bySource:r,padsByFootprintPin:n,bodies:a,objects:i};return Dh.set(t,o),o}function Kh({scene:t,topology:e},s,r){let n=String(s),a=t.componentFeatures.get(n);if(!a)return null;let i=FM(t,e),o=t.features.get(Number(a.featureId)),c=i.bodies.get(n),l=o?.bounds?Ur(o.bounds).box:c?PM(c.bbox_mm.map(Number)):null,d=o?.bounds?Ur(o.bounds).bottom:String(c?.layer||"").startsWith("B."),f=null;if(r!=null&&r!==""){let y=(e?.terminals||[]).find(u=>u.designator===n&&String(u.pin)===String(r)),b=y?.pcb_pad_id?i.objects.get(y.pcb_pad_id):null;if(f=b?.source_ids?.[0]&&i.bySource.get(String(b.source_ids[0]))||null,!f){let u=i.padsByFootprintPin.get(`${a.footprint}\0${r}`)||[],g=l?kc(l):null,h=1/0;for(let m of u){let w=kc(Ur(m.bounds).box),v=g?Math.hypot(w[0]-g[0],w[1]-g[1]):0;v<h&&([h,f]=[v,m])}}}let p=f?.bounds?Ur(f.bounds).box:null;return!l&&p&&(l=p,d=Ur(f.bounds).bottom),l?{reference:n,pin:f?String(r):null,focus:l,anchor:kc(p||l),anchorBox:p,bottom:d,surfaceZ:Ec(t.runtimeBounds,d)}:null}var Va=class{#e=new Map;constructor(e=3e3){this.ttlMs=e}get size(){return this.#e.size}record(e,s,r){this.#e.set(e,{matrix:s,at:r})}release(e){this.#e.delete(e)}clear(){this.#e.clear()}active(e){let s=[];for(let[r,n]of this.#e)e-n.at>this.ttlMs?this.#e.delete(r):s.push(n.matrix);return s}};var Xa=1.5*1024*1024*1024;function Tc(t){let e=Number(t);return Number.isFinite(e)&&e>0?e:Xa}function Vh(t,e){if(e.netName||e.netUid){let s=e.netUid&&t.find(r=>r.uid===e.netUid)||e.netName&&ks(t,e.netName);return s?{kind:"net",id:Number(s.id)}:{kind:"unresolved"}}return e.netId?{kind:"net",id:Number(e.netId)}:e.featureId?{kind:"feature",id:Number(e.featureId)}:e.reference?{kind:"component",reference:String(e.reference)}:{kind:"board"}}function Hh(t,e){if(!t||!e||t.occurrence!=null)return!1;let s=r=>String(r??"");return t.reference||e.reference?s(t.reference)===s(e.reference)&&s(t.pin)===s(e.pin):t.featureId&&e.featureId?Number(t.featureId)===Number(e.featureId):t.netName&&e.netName?s(t.netName)===s(e.netName):t.netCode&&e.netCode?Number(t.netCode)===Number(e.netCode):!1}function qh(t,e){if(e.kind==="net")t.selectNet(e.id,!0);else if(e.kind==="feature")t.selectFeature(e.id,!0);else if(e.kind==="component")t.selectComponent(e.reference,!0);else return!1;return!0}function Wh(t,e){return e&&!t?"enter":!e&&t?"leave":null}function LM(t){return(Array.isArray(t)?t:[]).map((e,s)=>{let r=mo(e?.color??Er[s%Er.length]);return{key:String(e?.key??s),mark:r,color:`#${(r&16777215).toString(16).padStart(6,"0")}`,members:(Array.isArray(e?.members)?e.members:[]).filter(n=>n&&typeof n.occurrence=="string"&&typeof n.net=="string")}})}function Ac(){return{selection:null,gpuBudget:null,navigationSensitivity:null}}var jM=Object.freeze(["setSelection","resize","getViewState","setLayerVisible","applyLayerPreset","setShowBoard","setShowComponents","setShowPlaceholders","setRealisticColors","setBoardLayerVisible","setSeparation","setNavigationSensitivity","showNetLayers","setNetIsolation","setStatsOverlay","getStats","setLodOverride","setGpuBudget","pickAt","projectComponent","projectPoint"]),Ha=class{#e=null;constructor(e=Ac()){this.shared=e}get attachedPort(){return this.#e}get port(){let e=this.#e;return e?.isCurrent?.()===!1?null:e}attach(e){if(!e)throw new TypeError("A mode controller attaches to a mounted scene port");this.detach(),this.#e=e,this.replay(e)}detach(){let e=this.#e;this.#e=null,this.release(),e?.dispose?.()}replay(){}release(){}setSelection(e){this.shared.selection=e||null;let s=this.port;s?.takeEcho?.(this.shared.selection)||s&&s.quietly(()=>this.applySelection(s,this.shared.selection))}setGpuBudget(e){this.shared.gpuBudget=e,this.port?.setGpuBudget(Tc(e))}resize(){this.port?.resize()}getViewState(){return this.port?.getViewState()??null}setLayerVisible(e,s,r=null){this.port?.setLayerVisible(e,s,r)}applyLayerPreset(e,s=null){this.port?.applyLayerPreset(e,s)}setShowBoard(e){this.port?.setShowBoard(e)}setShowComponents(e){this.port?.setShowComponents(e)}setShowPlaceholders(e){this.port?.setShowPlaceholders(e)}setRealisticColors(e){this.port?.setRealisticColors(e)}setBoardLayerVisible(e,s,r){this.port?.setBoardLayerVisible(e,s,r)}setSeparation(e,s=null){this.port?.setSeparation(e,s)}setNavigationSensitivity(e){this.shared.navigationSensitivity=e,this.port?.setNavigationSensitivity(e)}showNetLayers(){this.port?.showNetLayers()}setNetIsolation(e){this.port?.setNetIsolation(e)}setStatsOverlay(e){this.port?.setStatsOverlay(e)}getStats(){return this.port?.stats()??null}setLodOverride(e){this.port?.setLodOverride(e)}pickAt(e,s){return Promise.resolve(this.port?.pickAt(e,s)??null)}projectComponent(e,s){return this.port?.projectComponent(e,s)??null}projectPoint(e,s){return this.port?.projectPoint(e,s)??null}},UM=Object.freeze(["setHighlightedNets","setHiddenComponents","getComponentReferences","setViewMode","renderInset","insetReady","insetSurfaceZ","releaseInset","insetTarget","projectInset","onSceneChange","insetStats","insetSettings","gpuIdle","loadAnalyticPack","setAnalyticOverlay","setAnalyticVectors","setAnalyticStyle","analyticColormaps","setAnalyticRelief","setClickSelect","analyticProbe","analyticAt","analyticStats","unloadAnalyticPack","loadMeshPack","meshPacks","setMeshPack","setMeshStyle","setMeshSelection","meshElement","meshElementAt","meshWorst","frameMeshElement","meshMarkers","meshStats","unloadMeshPack","cameraState","setCameraState"]),qa=class extends Ha{#e=[];#r=null;#n="pcb";#o=new Set;#c=null;#t=null;#l=!0;#a=null;#i=new Map;#s={shown:null,style:null,selection:null};attach(e,{workspace:s="pcb"}={}){this.#n=s,super.attach(e)}replay(e){this.#c=e.onSceneChange?.(()=>this.#u())??null,this.#u(),e.setWorkspace(this.#n),this.#r&&e.setHiddenComponents(this.#r),this.shared.gpuBudget!=null&&e.setGpuBudget(Tc(this.shared.gpuBudget)),this.shared.navigationSensitivity!=null&&e.setNavigationSensitivity(this.shared.navigationSensitivity),this.shared.selection&&e.quietly(()=>this.applySelection(e,this.shared.selection)),this.#e.length&&this.#d(e,this.#e),this.#t&&this.#f(e,this.#t),this.#i.size&&this.#h(e),this.#l||e.setClickSelect(!1)}async#f(e,s){await e.loadAnalyticPack(s.bytes,s.options),s.overlay&&e.setAnalyticOverlay(s.overlay),this.#a&&e.setAnalyticRelief(this.#a),s.style&&e.setAnalyticStyle(s.style),s.vectors&&e.setAnalyticVectors(s.vectors)}async#h(e){for(let[s,r]of this.#i)await e.loadMeshPack(r,{key:s});this.port===e&&(this.#s.style&&e.setMeshStyle(this.#s.style),this.#s.shown!=null&&e.setMeshPack(this.#s.shown),this.#s.selection!=null&&e.setMeshSelection(this.#s.selection))}release(){this.#c?.(),this.#c=null}applySelection(e,s){s?.occurrence!=null&&e.selectOccurrence(s.occurrence),s?qh(e,Vh(e.nets(),s)):e.clearSelection()}setWorkspace(e){this.#n=e,this.port?.setWorkspace(e)}setHighlightedNets(e){this.#e=Array.isArray(e)?[...e]:[];let s=this.port;s&&this.#d(s,this.#e)}#d(e,s){let r=Nd(e.nets(),s),n=e.anyEmphasis();e.setHighlightedNetIds(r);let a=e.anyEmphasis(),i=Wh(n,a);i==="enter"?e.showNetProbe():i==="leave"&&e.restoreVisibility(),e.isolating()&&a&&e.isolateLitNets()}setHiddenComponents(e){this.#r=Array.isArray(e)?[...e]:[],this.port?.setHiddenComponents(this.#r)}getComponentReferences(){return this.port?.getComponentReferences()??[]}setViewMode(e){this.port?.setViewMode(e)}renderInset(e,s,r){return!!this.port?.renderInset(e,s,r)}insetReady(){return!!this.port?.insetReady()}insetSurfaceZ(e){let s=this.port;return s?Ec(s.insetBoard().scene.runtimeBounds,!!e):0}releaseInset(e){this.port?.releaseInset(String(e))}insetTarget(e,s){let r=this.port;return r?Kh(r.insetBoard(),e,s):null}projectInset(e,s,r,n){let a=this.port;return a?Gh(a.insetBoard().scene.runtimeBounds,e,s,r,n):null}onSceneChange(e){return this.#o.add(e),()=>this.#o.delete(e)}#u(){for(let e of this.#o)e()}insetStats(){return this.port?.insetStats()??null}insetSettings(e){return this.port?.insetSettings(e)??null}gpuIdle(){return this.port?.gpuIdle()??Promise.resolve()}async loadAnalyticPack(e,s={}){let r=e instanceof Uint8Array?e:new Uint8Array(e);return this.#t={bytes:r,options:s,overlay:null,vectors:null,style:this.#t?.style??null},this.port?this.port.loadAnalyticPack(r,s):null}setAnalyticOverlay(e){return this.#t&&(this.#t.overlay=e),this.port?.setAnalyticOverlay(e)??null}setAnalyticVectors(e){return this.#t&&(this.#t.vectors=e),this.port?.setAnalyticVectors(e)??null}setAnalyticStyle(e){return this.#t&&(this.#t.style={...this.#t.style||{},...e}),this.port?.setAnalyticStyle(e)??null}analyticColormaps(){return this.port?.analyticColormaps()??null}setAnalyticRelief(e){return this.#a=e||null,this.port?.setAnalyticRelief(this.#a)??null}setClickSelect(e){this.#l=e!==!1,this.port?.setClickSelect(this.#l)}analyticProbe(e,s){return this.port?.analyticProbe(e,s)??null}analyticAt(e,s){return this.port?.analyticAt(e,s)??Promise.resolve(null)}analyticStats(){return this.port?.analyticStats()??null}unloadAnalyticPack(){this.#t=null,this.port?.unloadAnalyticPack()}cameraState(){return this.port?.cameraState()??null}setCameraState(e){return!!this.port?.setCameraState(e)}async loadMeshPack(e,s={}){let r=e instanceof Uint8Array?e.slice():new Uint8Array(e),n=this.port;if(!n){let i=String(s.key??`mesh ${this.#i.size+1}`);return this.#i.set(i,r),null}let a=await n.loadMeshPack(r,s);return a&&this.#i.set(a.key,r),a}meshPacks(){return this.port?.meshPacks()??[]}setMeshPack(e){return this.#s.shown=e??null,this.#s.selection=null,this.port?.setMeshPack(this.#s.shown)??null}setMeshStyle(e){return this.#s.style={...this.#s.style||{},...e||{}},this.port?.setMeshStyle(e)??null}setMeshSelection(e){this.#s.selection=Number.isInteger(e)?e:null,this.port?.setMeshSelection(this.#s.selection)}meshElement(e){return this.port?.meshElement(e)??null}meshElementAt(e,s){return this.port?.meshElementAt(e,s)??null}meshWorst(e){return this.port?.meshWorst(e)??[]}frameMeshElement(e,s){let r=!!this.port?.frameMeshElement(e,s);return r&&(this.#s.selection=Number(e)),r}meshMarkers(){return this.port?.meshMarkers()??[]}meshStats(){return this.port?.meshStats()??null}unloadMeshPack(e){this.#i.delete(String(e)),this.#s.shown===String(e)&&(this.#s.shown=null),this.port?.unloadMeshPack(e)}},DM=Object.freeze(["setSystemScene","setNetEmphasis","frameNetEmphasis","frameAll","frameBoard","frameParts","setMoveMode","setMoveSpace","previewPose","cancelMove","getMoveState","setAssemblyExplode","setMoveSnap","pickSurfaceAt","setRouteMode","setHarnessEmphasis","setLabelsVisible","setHelpVisible","isHelpVisible","viewAxis"]),Wa=class extends Ha{#e=null;#r=null;#n=null;#o=!1;#c=!1;#t=null;#l=0;#a={...ls};attach(e,{moveAllowed:s=!1}={}){this.#o=!!s,super.attach(e)}replay(e){this.shared.gpuBudget!=null&&e.setGpuBudget(Tc(this.shared.gpuBudget)),this.shared.navigationSensitivity!=null&&e.setNavigationSensitivity(this.shared.navigationSensitivity),this.#e&&e.setSystemScene(this.#e),this.#r&&this.#i(e,this.#r),e.setMoveAllowed(this.#o),e.setRouteMode(this.#c),this.#t&&e.setHarnessEmphasis(this.#t),e.setAssemblyExplode(this.#l),e.setMoveSnap({...this.#a}),this.#n!=null&&e.setLabelsVisible(this.#n)}applySelection(e,s){if(!s){e.clearSelection();return}if(e.focusPlacement(s.occurrence)!=="board")return;let r=Vh(e.nets(),s);r.kind==="board"?e.selectBoardContext():qh(e,r)}setSystemScene(e){this.#e=e||null,e&&this.port?.setSystemScene(e)}setNetEmphasis(e){this.#r=Array.isArray(e)?e:[];let s=this.port;return s?this.#i(s,this.#r):[]}#i(e,s){let r=e.anyEmphasis(),n=e.setEmphasisSets(LM(s));if(!n)return[];let a=e.anyEmphasis(),i=Wh(r,a);return i==="enter"?e.showNetProbe():i==="leave"&&(e.isolating()&&e.setNetIsolation(!1),e.restoreVisibility()),e.isolating()&&a&&e.isolateLitNets(),n}frameNetEmphasis(e=null,s=null){return this.port?.frameNetEmphasis(e,s)??!1}frameAll(){this.port?.frameAll()}frameBoard(e){return this.port?.frameBoard(e)??!1}frameParts(e){return this.port?.frameParts(e)??!1}setMoveAllowed(e){this.#o=!!e,this.port?.setMoveAllowed(this.#o)}setMoveMode(e,s){this.port?.setMoveMode(e,s)}setMoveSpace(e){this.port?.setMoveSpace(e)}setRouteMode(e){this.#c=!!e,this.port?.setRouteMode(this.#c)}setHarnessEmphasis(e){this.#t=e??{},this.port?.setHarnessEmphasis(this.#t)}previewPose(e){this.port?.previewPose(e)}cancelMove(){this.port?.cancelMove()}getMoveState(){return this.port?.getMoveState()??null}setAssemblyExplode(e){this.#l=Math.max(0,Math.min(1,Number(e)||0)),this.port?.setAssemblyExplode(this.#l)}setMoveSnap(e){this.#a=oa(e,this.#a),this.port?.setMoveSnap({...this.#a})}pickSurfaceAt(e,s){return this.port?.pickSurfaceAt(e,s)??null}setLabelsVisible(e){this.#n=!!e,this.port?.setLabelsVisible(this.#n)}setHelpVisible(e){this.port?.setHelpVisible(e)}isHelpVisible(){return!!this.port?.isHelpVisible()}viewAxis(e,s=!1){this.port?.viewAxis(e,s)}};function Xh(t){let e=(s,r)=>{for(let n of s)Object.defineProperty(t,n,{configurable:!0,writable:!0,value(...a){return r(this)[n](...a)}})};e(jM,s=>s.activeMode),e(UM,s=>s.modes.board),e(DM,s=>s.modes.system)}var Ic=Object.freeze({viridis:["#440154","#482878","#3e4989","#31688e","#26828e","#1f9e89","#35b779","#6ece58","#b5de2b","#fde725"],inferno:["#000004","#1b0c41","#4a0c6b","#781c6d","#a52c60","#cf4446","#ed6925","#fb9b06","#f7d13d","#fcffa4"],magma:["#000004","#180f3d","#440f76","#721f81","#9e2f7f","#cd4071","#f1605d","#fd9668","#feca8d","#fcfdbf"],plasma:["#0d0887","#46039f","#7201a8","#9c179e","#bd3786","#d8576b","#ed7953","#fb9f3a","#fdca26","#f0f921"],cividis:["#00224e","#123570","#3b496c","#575d6d","#707173","#8a8678","#a59c74","#c3b369","#e1cc55","#fee838"],turbo:["#30123b","#4662d7","#36aaf9","#1ae4b6","#72fe5e","#c8ef34","#faba39","#f66b19","#ca2a04","#7a0403"],coolwarm:["#3b4cc0","#6788ee","#9abbff","#c9d7f0","#edd1c2","#f7a889","#e26952","#b40426"],ember:["#e0e3ed","#ff9e1f","#db141a"],ice:["#f4f7fb","#9ecae1","#2171b5","#08306b"],white:["#fafaf5","#fafaf5"],greys:["#f7f7f7","#bdbdbd","#737373","#252525"]}),ft=256,Rs=Object.freeze({fieldColormap:"viridis",arrowColormap:"ember",arrowDensity:70,arrowWidth:.07,arrowMinLength:.3,arrowOutline:[.05,.05,.07,.85]});function $h(t){let e=String(t).replace(/^#/,"");if(!/^[0-9a-fA-F]{6}$/.test(e))throw new TypeError(`colour ${t} is not #rrggbb`);return[0,2,4].map(s=>Number.parseInt(e.slice(s,s+2),16)/255)}function Dr(t){if(Array.isArray(t)){if(t.length<2)throw new TypeError("a colormap needs two or more stops");return t.forEach($h),[...t]}let e=Ic[t];if(!e)throw new TypeError(`unknown colormap ${t}`);return[...e]}function Ws(t,e=ft){let s=Dr(t).map($h),r=new Float32Array(e*4);for(let n=0;n<e;n++){let a=n/(e-1)*(s.length-1),i=Math.min(s.length-2,Math.floor(a)),o=a-i;for(let c=0;c<3;c++)r[n*4+c]=s[i][c]*(1-o)+s[i+1][c]*o;r[n*4+3]=1}return r}function _c(t={},e=Rs){let s={...e,...t||{}};Dr(s.fieldColormap),Dr(s.arrowColormap);let r=(n,a)=>{if(!(Number(s[n])>0&&Number(s[n])<=a))throw new RangeError(`${n} must be in (0, ${a}]`);s[n]=Number(s[n])};if(r("arrowDensity",400),r("arrowWidth",.5),r("arrowMinLength",1),!Array.isArray(s.arrowOutline)||s.arrowOutline.length!==4)throw new TypeError("arrowOutline is [r, g, b, a]");return s}var Xs=class{__destroy_into_raw(){let e=this.__wbg_ptr;return this.__wbg_ptr=0,Yh.unregister(this),e}free(){let e=this.__destroy_into_raw();$.__wbg_analyticpack_free(e,0)}barrelRecords(){let e=$.analyticpack_barrelRecords(this.__wbg_ptr);return qr.__wrap(e)}bindingJson(e){let s,r;try{let i=$.analyticpack_bindingJson(this.__wbg_ptr,e);var n=i[0],a=i[1];if(i[3])throw n=0,a=0,$a(i[2]);return s=n,r=a,Xr(n,a)}finally{$.__wbindgen_free(s,r,1)}}headerJson(){let e,s;try{let a=$.analyticpack_headerJson(this.__wbg_ptr);var r=a[0],n=a[1];if(a[3])throw r=0,n=0,$a(a[2]);return e=r,s=n,Xr(r,n)}finally{$.__wbindgen_free(e,s,1)}}lowerSlice(e,s){let r=HM(e,$.__wbindgen_malloc,$.__wbindgen_realloc),n=$r,a=$.analyticpack_lowerSlice(this.__wbg_ptr,r,n,s);if(a[2])throw $a(a[1]);return Wr.__wrap(a[0])}constructor(e){let s=VM(e,$.__wbindgen_malloc),r=$r,n=$.analyticpack_new(s,r);if(n[2])throw $a(n[1]);return this.__wbg_ptr=n[0],Yh.register(this,this.__wbg_ptr,this),this}operationNetIndices(e){let s=$.analyticpack_operationNetIndices(this.__wbg_ptr,e);var r=Mt(s[0],s[1]).slice();return $.__wbindgen_free(s[0],s[1]*4,4),r}};Symbol.dispose&&(Xs.prototype[Symbol.dispose]=Xs.prototype.free);var qr=class t{static __wrap(e){let s=Object.create(t.prototype);return s.__wbg_ptr=e,Jh.register(s,s.__wbg_ptr,s),s}__destroy_into_raw(){let e=this.__wbg_ptr;return this.__wbg_ptr=0,Jh.unregister(this),e}free(){let e=this.__destroy_into_raw();$.__wbg_barrelrecords_free(e,0)}floats(){let e=$.barrelrecords_floats(this.__wbg_ptr);var s=Ya(e[0],e[1]).slice();return $.__wbindgen_free(e[0],e[1]*4,4),s}skipped(){return $.barrelrecords_skipped(this.__wbg_ptr)>>>0}words(){let e=$.barrelrecords_words(this.__wbg_ptr);var s=Mt(e[0],e[1]).slice();return $.__wbindgen_free(e[0],e[1]*4,4),s}};Symbol.dispose&&(qr.prototype[Symbol.dispose]=qr.prototype.free);var Wr=class t{static __wrap(e){let s=Object.create(t.prototype);return s.__wbg_ptr=e,Qh.register(s,s.__wbg_ptr,s),s}__destroy_into_raw(){let e=this.__wbg_ptr;return this.__wbg_ptr=0,Qh.unregister(this),e}free(){let e=this.__destroy_into_raw();$.__wbg_loweredslicerecords_free(e,0)}batches(){let e=$.loweredslicerecords_batches(this.__wbg_ptr);var s=Mt(e[0],e[1]).slice();return $.__wbindgen_free(e[0],e[1]*4,4),s}contourEdgeOperations(){let e=$.loweredslicerecords_contourEdgeOperations(this.__wbg_ptr);var s=Mt(e[0],e[1]).slice();return $.__wbindgen_free(e[0],e[1]*4,4),s}contourEdges(){let e=$.loweredslicerecords_contourEdges(this.__wbg_ptr);var s=Ya(e[0],e[1]).slice();return $.__wbindgen_free(e[0],e[1]*4,4),s}covers(){let e=$.loweredslicerecords_covers(this.__wbg_ptr);var s=Mt(e[0],e[1]).slice();return $.__wbindgen_free(e[0],e[1]*4,4),s}cutIndices(){let e=$.loweredslicerecords_cutIndices(this.__wbg_ptr);var s=Mt(e[0],e[1]).slice();return $.__wbindgen_free(e[0],e[1]*4,4),s}edgeCuts(){let e=$.loweredslicerecords_edgeCuts(this.__wbg_ptr);var s=Mt(e[0],e[1]).slice();return $.__wbindgen_free(e[0],e[1]*4,4),s}fanVertices(){let e=$.loweredslicerecords_fanVertices(this.__wbg_ptr);var s=Ya(e[0],e[1]).slice();return $.__wbindgen_free(e[0],e[1]*4,4),s}outlineEdges(){let e=$.loweredslicerecords_outlineEdges(this.__wbg_ptr);var s=Ya(e[0],e[1]).slice();return $.__wbindgen_free(e[0],e[1]*4,4),s}outlineShapes(){let e=$.loweredslicerecords_outlineShapes(this.__wbg_ptr);var s=Mt(e[0],e[1]).slice();return $.__wbindgen_free(e[0],e[1]*4,4),s}shapeCuts(){let e=$.loweredslicerecords_shapeCuts(this.__wbg_ptr);var s=Mt(e[0],e[1]).slice();return $.__wbindgen_free(e[0],e[1]*4,4),s}shapes(){let e=$.loweredslicerecords_shapes(this.__wbg_ptr);var s=Mt(e[0],e[1]).slice();return $.__wbindgen_free(e[0],e[1]*4,4),s}statsJson(){let e,s;try{let r=$.loweredslicerecords_statsJson(this.__wbg_ptr);return e=r[0],s=r[1],Xr(r[0],r[1])}finally{$.__wbindgen_free(e,s,1)}}subtractShapes(){return $.loweredslicerecords_subtractShapes(this.__wbg_ptr)>>>0}};Symbol.dispose&&(Wr.prototype[Symbol.dispose]=Wr.prototype.free);function zM(){return{__proto__:null,"./prism_kicad_analytic_bg.js":{__proto__:null,__wbg___wbindgen_throw_bb96b2010945f0bc:function(e,s){throw new Error(Xr(e,s))},__wbindgen_cast_0000000000000001:function(e,s){return Xr(e,s)},__wbindgen_init_externref_table:function(){let e=$.__wbindgen_externrefs,s=e.grow(4);e.set(0,void 0),e.set(s+0,void 0),e.set(s+1,null),e.set(s+2,!0),e.set(s+3,!1)}}}}var Yh=typeof FinalizationRegistry>"u"?{register:()=>{},unregister:()=>{}}:new FinalizationRegistry(t=>$.__wbg_analyticpack_free(t,1)),Jh=typeof FinalizationRegistry>"u"?{register:()=>{},unregister:()=>{}}:new FinalizationRegistry(t=>$.__wbg_barrelrecords_free(t,1)),Qh=typeof FinalizationRegistry>"u"?{register:()=>{},unregister:()=>{}}:new FinalizationRegistry(t=>$.__wbg_loweredslicerecords_free(t,1));function Ya(t,e){return t=t>>>0,GM().subarray(t/4,t/4+e)}function Mt(t,e){return t=t>>>0,KM().subarray(t/4,t/4+e)}var zr=null;function GM(){return(zr===null||zr.byteLength===0)&&(zr=new Float32Array($.memory.buffer)),zr}function Xr(t,e){return WM(t>>>0,e)}var Gr=null;function KM(){return(Gr===null||Gr.byteLength===0)&&(Gr=new Uint32Array($.memory.buffer)),Gr}var Kr=null;function Vr(){return(Kr===null||Kr.byteLength===0)&&(Kr=new Uint8Array($.memory.buffer)),Kr}function VM(t,e){let s=e(t.length*1,1)>>>0;return Vr().set(t,s/1),$r=t.length,s}function HM(t,e,s){if(s===void 0){let o=Hr.encode(t),c=e(o.length,1)>>>0;return Vr().subarray(c,c+o.length).set(o),$r=o.length,c}let r=t.length,n=e(r,1)>>>0,a=Vr(),i=0;for(;i<r;i++){let o=t.charCodeAt(i);if(o>127)break;a[n+i]=o}if(i!==r){i!==0&&(t=t.slice(i)),n=s(n,r,r=i+t.length*3,1)>>>0;let o=Vr().subarray(n+i,n+r),c=Hr.encodeInto(t,o);i+=c.written,n=s(n,r,i,1)>>>0}return $r=i,n}function $a(t){let e=$.__wbindgen_externrefs.get(t);return $.__externref_table_dealloc(t),e}var Ja=new TextDecoder("utf-8",{ignoreBOM:!0,fatal:!0});Ja.decode();var qM=2146435072,Rc=0;function WM(t,e){return Rc+=e,Rc>=qM&&(Ja=new TextDecoder("utf-8",{ignoreBOM:!0,fatal:!0}),Ja.decode(),Rc=e),Ja.decode(Vr().subarray(t,t+e))}var Hr=new TextEncoder;"encodeInto"in Hr||(Hr.encodeInto=function(t,e){let s=Hr.encode(t);return e.set(s),{read:t.length,written:s.length}});var $r=0,XM,$M,$;function YM(t,e){return $M=t,$=t.exports,XM=e,zr=null,Gr=null,Kr=null,$.__wbindgen_start(),$}async function JM(t,e){if(typeof Response=="function"&&t instanceof Response){if(!t.ok)throw new Error(`failed to fetch Wasm: ${t.status} ${t.statusText} fetching '${t.url}'`);if(typeof WebAssembly.instantiateStreaming=="function")try{return await WebAssembly.instantiateStreaming(t,e)}catch(n){if(s(t.type)&&t.headers.get("Content-Type")!=="application/wasm")console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n",n);else throw n}let r=await t.arrayBuffer();return await WebAssembly.instantiate(r,e)}else{let r=await WebAssembly.instantiate(t,e);return r instanceof WebAssembly.Instance?{instance:r,module:t}:r}function s(r){switch(r){case"basic":case"cors":case"default":return!0}return!1}}async function Zh(t){if($!==void 0)return $;t!==void 0&&(Object.getPrototypeOf(t)===Object.prototype?{module_or_path:t}=t:console.warn("using deprecated parameters for the initialization function; pass a single object instead")),t===void 0&&(t=new URL("prism_kicad_analytic_bg.wasm",import.meta.url));let e=zM();(typeof t=="string"||typeof Request=="function"&&t instanceof Request||typeof URL=="function"&&t instanceof URL)&&(t=fetch(t));let{instance:s,module:r}=await JM(await t,e);return YM(s,r)}var ep={schema:"prism.vendored_wasm.a0",purpose:"Reads materialization packs (kicad_monkey.materialization.a1 and a0) in the browser and lowers their slices for the analytic renderer.",source:{repository:"this repository",crate:"prism-kicad-wasm",native_src_rs_tree:"d8f684e585bc47d497a1be2034e52cb86ae3c61f",license:"MIT"},build:{target:"wasm32-unknown-unknown",profile:"release",features:["materialization"],wasm_bindgen:"0.2.127",rustc:"rustc 1.98.0 (88d9e12ae 2026-08-18)",command:"node scripts/build-analytic-wasm.mjs"},files:{"prism_kicad_analytic.js":"c93b31ad6ad5e7bc4ef2b0e658e1f514c81a9124dfc6a42db5ea1c5fa96d5fd9","prism_kicad_analytic_bg.wasm":"ff0e82c8f0083a32dd47bd265aff6d4a3f0ce0972f8080d9144cc9fd1e410934"}};var tp="prism-kicad-analytic.wasm",ZM=Object.freeze(["kicad_monkey.materialization.a1","kicad_monkey.materialization.a0"]),Ns=1e3,Nc=null;function $s(){return String(ep.files?.["prism_kicad_analytic_bg.wasm"]||"").slice(0,16)}function ap(){let t=$s();try{return new URL(`${tp}?v=${t}`,import.meta.url)}catch{return`/${tp}?v=${t}`}}function ek(t=ap()){return Nc??=Zh({module_or_path:t}).catch(e=>{throw Nc=null,e}),Nc}function tk(t,e,s=Ns){let r=t.lowerSlice(e,s);try{return{shapes:new Uint32Array(r.shapes()),subtractShapes:r.subtractShapes(),fanVertices:new Float32Array(r.fanVertices()),covers:new Uint32Array(r.covers()),batches:new Uint32Array(r.batches()),contourEdges:new Float32Array(r.contourEdges()),contourEdgeOperations:new Uint32Array(r.contourEdgeOperations()),shapeCuts:new Uint32Array(r.shapeCuts()),edgeCuts:new Uint32Array(r.edgeCuts()),cutIndices:new Uint32Array(r.cutIndices()),outlineEdges:new Float32Array(r.outlineEdges()),outlineShapes:new Uint32Array(r.outlineShapes()),stats:JSON.parse(r.statsJson())}}finally{r.free()}}function Ys(){return String(ap())}async function Js(t,{wasm:e}={}){await ek(e);let s=new Xs(t instanceof Uint8Array?t:new Uint8Array(t)),r=JSON.parse(s.headerJson());if(!ZM.includes(r.schema))throw new Error(`unsupported materialization schema ${r.schema}`);return{header:r,lowerSlice(n,a=Ns){return tk(s,n,a)},barrels(){let n=s.barrelRecords();try{return{floats:new Float32Array(n.floats()),words:new Uint32Array(n.words()),skipped:n.skipped()}}finally{n.free()}},binding(n){return JSON.parse(s.bindingJson(n))},netIndices(){return new Uint32Array(s.operationNetIndices(Qs(r)))},free(){s.free()}}}function Qs(t){return(t.chunks||[]).reduce((e,s)=>e+Number(s.operation_count||0),0)}function sk(t,e){let s=null;for(let r of t.chunks||[]){if(r.slice_key!==e)continue;let n=r.bounds,a=[n.min_x_nm,n.min_y_nm,n.max_x_nm,n.max_y_nm].map(i=>i/1e6);s=s?[Math.min(s[0],a[0]),Math.min(s[1],a[1]),Math.max(s[2],a[2]),Math.max(s[3],a[3])]:a}return s}var rk={conductor:"copper",solder_mask:"mask",silkscreen:"silk",paste:"paste",dielectric:"dielectric"},ip=1e-6,op=2e-6,sp=1e-7,rp={"fr4 natural":[109,116,75],"ptfe natural":[252,252,250],polyimide:[205,130,0],"phenolic natural":[92,17,6],aluminum:[213,213,213]};function nk(t){let e=String(t||"").trim(),s=/^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(e);return[...(s?[0,2,4].map(n=>parseInt(s[1].slice(n,n+2),16)):rp[e.toLowerCase()]||rp["fr4 natural"]).map(n=>n/255),1]}function cp(t,e,s=0){let r=new Map((e||[]).map(u=>[String(u.name),u])),n=[...t.stack?.slices||[]].sort((u,g)=>u.order-g.order),a=n.filter(u=>u.role==="conductor"),i=u=>Number(r.get(String(u?.kicad_layer||""))?.id||0),o=i(a[0]),c=i(a[a.length-1]),l=[],d=[];for(let u of n){let g=rk[u.role],h=r.get(String(u.kicad_layer||"")),m=sk(t,u.key);if(!g||!h||!m){g&&d.push(u.key);continue}let w=Number(h.z_mm||0)/1e3+s,v=(Number(h.thickness_mm)||Number(u.thickness_nm||0)/1e6)/2e3,x=u.side==="back"||g!=="dielectric"&&g!=="copper"&&w<s,T={key:u.key,role:g,layerId:Number(h.id),side:u.side||null,bounds:m};if(g==="dielectric"){T.color=nk(h.color);let S=[...a].reverse().find(_=>_.order<u.order),A=a.find(_=>_.order>u.order),N=[i(S)||i(A),i(A)||i(S)],R={zTop:w+v,zBottom:w-v};l.push({...T,...R,face:"top",z:w+v-sp,faceDown:!1,outer:!1,offsetLayers:N}),l.push({...T,...R,face:"bottom",z:w-v+sp,faceDown:!0,outer:!1,offsetLayers:N})}else if(g==="copper"){let S=a.indexOf(u),A=S===a.length-1&&a.length>1,N=S===0||A,R={...T,bottom:A,outer:N,zTop:w+v,zBottom:w-v,offsetLayers:[Number(h.id),Number(h.id)]};l.push({...R,face:"top",z:w+v,faceDown:!1,mark:N&&!A,walls:!A}),l.push({...R,face:"bottom",z:w-v,faceDown:!0,mark:A,walls:A})}else{let S=g==="silk"?op:g==="paste"?ip:0,A=x?c:o;l.push({...T,z:x?w-v-S:w+v+S,faceDown:x,outer:!1,thickness:v*2,offsetLayers:[A,A]})}}ak(l);let f=l.filter(u=>u.role==="dielectric"),p=f.filter(u=>!u.faceDown).sort((u,g)=>g.z-u.z)[0],y=f.filter(u=>u.faceDown).sort((u,g)=>u.z-g.z)[0];for(let u of f)u.skin=u===p||u===y;let b={dielectric:0,copper:1,mask:2,paste:3,silk:4};return l.sort((u,g)=>b[u.role]-b[g.role]),{planned:l,unmatched:d}}function Pc(t){return t.role==="mask"||t.role==="silk"||t.role==="paste"?!0:t.role==="dielectric"?!!t.skin:!!t.outer}function ak(t){for(let e of t){if(e.role!=="mask"&&e.role!=="silk"&&e.role!=="paste")continue;let s=t.find(c=>c.role==="copper"&&c.mark&&c.faceDown===e.faceDown);if(!s)continue;let r=e.faceDown?-1:1,n=e.faceDown?s.zTop:s.zBottom,a=e.faceDown?s.zBottom:s.zTop,o=t.find(c=>c.role==="mask"&&c.faceDown===e.faceDown)?.thickness||0;e.role==="mask"?(e.coat=o,e.zLow=n+r*o):e.role==="silk"?e.zLow=n+r*(o+op):e.z=a+r*ip}}function Fc(t,e){let s=new Float32Array(Math.max(1,e)).fill(Number.NaN);if(ArrayBuffer.isView(t)||Array.isArray(t))for(let r=0;r<Math.min(e,t.length);r+=1)s[r]=Number(t[r]);else for(let[r,n]of Object.entries(t||{})){let a=Number(r);Number.isInteger(a)&&a>=0&&a<e&&(s[a]=Number(n))}return s}function Zs(t){let e=1/0,s=-1/0;for(let r of t)Number.isFinite(r)&&(e=Math.min(e,r),s=Math.max(s,r));return Number.isFinite(e)?[e,s]:[0,1]}function Za(t){let e=new Map,s=1e3;for(let r of t.slices||[]){if(!(r.nx>0&&r.ny>0)||r.values.length!==r.nx*r.ny)throw new Error(`grid field slice ${r.slice_key} has ${r.values.length} values for ${r.nx} x ${r.ny} cells`);e.set(r.slice_key,{originMm:[(t.origin_x_m+r.ix0*t.dx_m)*s,(t.origin_y_m+r.iy0*t.dy_m)*s],pitchMm:[t.dx_m*s,t.dy_m*s],width:r.nx,height:r.ny,values:r.values})}return e}function lp(t){let e=new Map;for(let r of t||[])e.has(r.slice_key)||e.set(r.slice_key,[]),e.get(r.slice_key).push(r);let s=new Map;for(let[r,n]of e){let a=Number(n[0].pitch_nm);if(!(a>0)||n.some(p=>Number(p.pitch_nm)!==a))throw new Error(`field tiles of ${r} must share one positive pitch`);let i=Math.min(...n.map(p=>p.origin_nm[0])),o=Math.min(...n.map(p=>p.origin_nm[1])),c=(p,y)=>{let b=(p-y)/a;if(!Number.isInteger(b))throw new Error(`field tile of ${r} is off its pitch grid`);return b},l=Math.max(...n.map(p=>c(p.origin_nm[0],i)+p.width)),d=Math.max(...n.map(p=>c(p.origin_nm[1],o)+p.height)),f=new Float32Array(l*d).fill(Number.NaN);for(let p of n){let y=c(p.origin_nm[0],i),b=c(p.origin_nm[1],o);for(let u=0;u<p.height;u+=1)f.set(p.values.subarray?p.values.subarray(u*p.width,(u+1)*p.width):p.values.slice(u*p.width,(u+1)*p.width),(b+u)*l+y)}s.set(r,{originMm:[i/1e6,o/1e6],pitchMm:a/1e6,width:l,height:d,values:f})}return s}var Cc=8,Qa=8,np=4294967295,ik=Object.freeze({unplated:2,tentedFront:4,tentedBack:8,coveredFront:16,coveredBack:32,pluggedFront:64,pluggedBack:128,filled:256,capped:512,castellated:1024}),Bc=16;function ok(t,e,s){let r=null;for(let n=0;t&&n+3<t.length;n+=4){let a=[t[n],t[n+1]],i=[t[n+2],t[n+3]],o=[i[0]-a[0],i[1]-a[1]],c=o[0]*o[0]+o[1]*o[1];if(c<=0)continue;let l=Math.max(0,Math.min(1,((e[0]-a[0])*o[0]+(e[1]-a[1])*o[1])/c)),d=Math.hypot(e[0]-a[0]-l*o[0],e[1]-a[1]-l*o[1]);if(d>s||r&&d>=r.distance)continue;let f=Math.sqrt(c),p=[o[1]/f,o[0]/f];r={distance:d,normal:p,offset:(p[0]*a[0]-p[1]*a[1])/1e3}}return r&&{normal:r.normal,offset:r.offset}}function dp(t,e,s,r=null){let n=(t.stack?.slices||[]).filter(y=>y.role==="conductor").sort((y,b)=>y.order-b.order),a=new Map((s||[]).filter(y=>y.role===void 0||y.role==="copper").map(y=>[y.key,y])),i=y=>{let b=a.get(y.key);if(!b)return null;if(b.zTop!==void 0)return{top:b.zTop,bottom:b.zBottom,layerId:b.layerId};let u=Number(y.thickness_nm||0)/1e9;return b.bottom?{top:b.z+u,bottom:b.z,layerId:b.layerId}:{top:b.z,bottom:b.z-u,layerId:b.layerId}},o=Math.floor(e.floats.length/Cc),c=new ArrayBuffer(o*Bc*4),l=new Float32Array(c),d=new Uint32Array(c),f=0,p=e.skipped||0;for(let y=0;y<o;y+=1){let b=e.floats.subarray(y*Cc,(y+1)*Cc),u=e.words.subarray(y*Qa,(y+1)*Qa),[g,h]=[Math.min(u[1],u[2]),Math.max(u[1],u[2])],m=n.filter(S=>S.order>=g&&S.order<=h&&(u[3]===np||S.order>u[3])&&(u[4]===np||S.order<u[4])),w=m.length?i(m[0]):null,v=m.length?i(m[m.length-1]):null;if(!w||!v){p+=1;continue}let x=f*Bc;l.set([b[0]/1e3,-b[1]/1e3,b[2]/1e3,-b[3],b[4]/1e3,b[5]/1e3,w.top,v.bottom],x),d.set([u[0],w.layerId,v.layerId,u[5]],x+8);let T=u[5]&ik.castellated?ok(r,[b[0],b[1]],b[4]+b[2]):null;l.set(T?[T.normal[0],T.normal[1],T.offset,0]:[0,0,1,0],x+12),f+=1}return{data:c.slice(0,f*Bc*4),count:f,skipped:p}}var Oc=12,ck=0,lk=1;function Lc(t,e,s,r=0){let n=(s||[]).filter(u=>u.role==="soldermask").map(u=>Number(u.z_mm)/1e3+r+Math.sign(Number(u.z_mm))*Number(u.thickness_mm||0)/2e3),a=n.length?Math.max(...n):null,i=n.length?Math.min(...n):null,o=t.filter(u=>u.role==="dielectric"&&u.face==="top"),c=o.find(u=>e.get(u.key)?.contourEdges?.length),l=c?e.get(c.key).contourEdges:null,d=[],f=(u,g,h,m,w,v)=>{let x=e.get(u.key)?.contourEdges||l;if(x?.length)for(let T=0;T+3<x.length;T+=4)d.push([x[T],x[T+1],x[T+2],x[T+3],g,h,m,w,v])};for(let u of o)f(u,u.zTop,u.zBottom,u.offsetLayers[0],u.offsetLayers[1],ck);for(let u of t.filter(g=>g.role==="copper"&&g.face==="top")){let g=T=>Math.min(Math.abs(T.zBottom-u.zTop),Math.abs(T.zTop-u.zBottom)),h=[...o].sort((T,S)=>g(T)-g(S))[0];if(!h)continue;let m=u.outer&&!u.bottom,w=u.outer&&u.bottom,v=m&&a!=null?Math.max(a,u.zTop):u.zTop,x=w&&i!=null?Math.min(i,u.zBottom):u.zBottom;f(h,v,x,u.layerId,u.layerId,lk)}let p=new ArrayBuffer(d.length*Oc*4),y=new Float32Array(p),b=new Uint32Array(p);return d.forEach(([u,g,h,m,w,v,x,T,S],A)=>{y.set([u/1e3,-g/1e3,h/1e3,-m/1e3,w,v,0,0],A*Oc),b.set([x,T,S,0],A*Oc+8)}),{data:p,count:d.length}}function up(t,e){let s=new Map;for(let o of e||[])for(let c of o?.aliases||[])s.has(String(c))||s.set(String(c),Number(o.id));for(let o of e||[])o?.name&&s.set(String(o.name),Number(o.id));let r=t.header.nets||[];if(typeof t.netIndices=="function"){let o=new Uint32Array(r.length+1);r.forEach((d,f)=>{o[f+1]=s.get(d.name??d.key)||s.get(d.key)||0});let c=t.netIndices(),l=new Uint32Array(c.length);for(let d=0;d<c.length;d+=1)l[d]=o[c[d]];return l}let n=new Map(r.map(o=>[o.key,o.name])),a=Qs(t.header),i=new Uint32Array(a);for(let o=0;o<a;o+=1){let c=t.binding(o)?.net_key;c&&(i[o]=s.get(n.get(c)??c)||0)}return i}var fp={Uint32Array,Float32Array},Yr=".board";function hp(t,e,s){return{header:t,barrelFloats:e.floats,barrelWords:e.words,barrelSkipped:e.skipped,netIndices:s}}function ei(t,e,s,r){return`analytic-lowered-a1/${t}/${e}/${s}/${r}`}function dk(t){let e=[],s=[];for(let[d,f]of Object.entries(t)){if(!ArrayBuffer.isView(f))continue;let p=f.constructor.name;if(!fp[p])throw new TypeError(`cannot cache a ${p} (${d})`);e.push({name:d,kind:p,length:f.length}),s.push(new Uint8Array(f.buffer,f.byteOffset,f.byteLength))}let r=Object.fromEntries(Object.entries(t).filter(([,d])=>!ArrayBuffer.isView(d))),n=new TextEncoder().encode(JSON.stringify({fields:e,rest:r})),a=Math.ceil(n.length/4)*4,i=8+a+s.reduce((d,f)=>d+Math.ceil(f.length/4)*4,0),o=new Uint8Array(i),c=new DataView(o.buffer);c.setUint32(0,1280527440,!0),c.setUint32(4,n.length,!0),o.set(n,8);let l=8+a;for(let d of s)o.set(d,l),l+=Math.ceil(d.length/4)*4;return o}function Jr(t){let e=t instanceof Uint8Array?t:new Uint8Array(t);if(e.length<8)return null;let s=new DataView(e.buffer,e.byteOffset,e.byteLength);if(s.getUint32(0,!0)!==1280527440)return null;let r=s.getUint32(4,!0),n;try{n=JSON.parse(new TextDecoder().decode(e.subarray(8,8+r)))}catch{return null}let a={...n.rest},i=8+Math.ceil(r/4)*4;for(let{name:o,kind:c,length:l}of n.fields){let d=fp[c];if(!d)return null;let f=l*d.BYTES_PER_ELEMENT;if(i+f>e.length||(e.byteOffset+i)%d.BYTES_PER_ELEMENT)return null;a[o]=new d(e.buffer,e.byteOffset+i,l),i+=Math.ceil(f/4)*4}return a}async function Cs(t,{cacheKey:e,wasmKey:s,toleranceNm:r},n){let a=new Map;return!t?.read||!e||await Promise.all(n.map(async i=>{try{let o=await t.read(ei(e,s,r,i)),c=o?Jr(o):null;c&&a.set(i,c)}catch{}})),a}function Qr(t,{cacheKey:e,wasmKey:s,toleranceNm:r},n){return!t?.write||!e?Promise.resolve():Promise.all([...n].map(([a,i])=>t.write(ei(e,s,r,a),i instanceof Uint8Array?i:dk(i)).catch(()=>{}))).then(()=>{})}function pp(t,e,s){return`analytic-lowered-a1/${t}/${e}/${s}/.complete`}async function bp(t,{cacheKey:e,wasmKey:s,toleranceNm:r}){if(!t?.read||!e)return!1;try{return!!await t.read(pp(e,s,r))}catch{return!1}}async function gp(t,{cacheKey:e,wasmKey:s,toleranceNm:r},n=Promise.resolve()){!t?.write||!e||(await n,await t.write(pp(e,s,r),new Uint8Array([1])).catch(()=>{}))}var uk="prism-semantic-viewer-lower.js",ti=3;function fk(){if(typeof Worker>"u")return null;try{let t=new URL(import.meta.url),e=t.searchParams.get("v");return new URL(`${uk}${e?`?v=${e}`:""}`,t)}catch{return null}}function si(t,e=globalThis.navigator?.hardwareConcurrency||4){return Math.max(1,Math.min(ti,Math.max(1,e-1),t))}function hk(t,e,s){let r=Array.from({length:Math.max(1,s)},()=>({keys:[],load:0})),n=new Map(t.map((i,o)=>[i,o])),a=[...t].sort((i,o)=>(e.get(o)||1)-(e.get(i)||1)||n.get(i)-n.get(o));for(let i of a){let o=r.reduce((c,l)=>l.load<c.load?l:c,r[0]);o.keys.push(i),o.load+=e.get(i)||1}return r.filter(i=>i.keys.length).map(i=>i.keys.sort((o,c)=>n.get(o)-n.get(c)))}function mp(t){let e=new Map;for(let s of t?.chunks||[])e.set(s.slice_key,(e.get(s.slice_key)||0)+Number(s.operation_count||0));return e}var jc=new Map;function Dc(t){if(!jc.has(t)){let e=typeof WebAssembly?.compileStreaming=="function"&&typeof fetch=="function"?WebAssembly.compileStreaming(fetch(t)).catch(()=>null):Promise.resolve(null);jc.set(t,e)}return jc.get(t)}var Zr=class t{static start(e,s,r=si(ti)){let n=fk();if(!n||typeof s!="string")return null;let a=[],i=Dc(s);for(let o=0;o<r;o+=1){let c;try{c=new Worker(n,{type:"module",name:`analytic-lower-${o}`})}catch{break}let l={worker:c,pending:new Map,alive:!0};c.onmessage=({data:f})=>{let p=l.pending.get(f.id);l.pending.delete(f.id),p?.(f)},c.onerror=f=>{f.preventDefault?.(),Uc(l,"worker failed")},l.opened=new Promise(f=>l.pending.set(0,p=>f(p.error?null:p.header)));let d=(e instanceof Uint8Array?e:new Uint8Array(e)).slice();i.then(f=>c.postMessage({type:"open",bytes:d.buffer,wasmUrl:s,wasmModule:f},[d.buffer])),a.push(l)}return a.length?new t(a):null}constructor(e){this.members=e,this.nextId=1}async header(){for(let e of this.members){let s=await e.opened;if(s&&e.alive)return s}return null}async host(){for(let e of this.members)if(await e.opened&&e.alive)return e;return null}async ask(e,s={},r=[],n=null){let a=n||await this.host();if(!a)throw new Error("no lowering worker has the pack open");return new Promise((i,o)=>{let c=this.nextId++;a.pending.set(c,l=>l.error?o(new Error(l.error)):i(l)),a.worker.postMessage({type:e,id:c,...s},r)})}async steps(e,s=null,r=[]){let n=[];for(let o of this.members)await o.opened&&o.alive&&n.push(o);let a=(o,c)=>Object.fromEntries(c.map(l=>[l,ArrayBuffer.isView(o[l])?o[l].slice():o[l]])),i=["shapes","subtractShapes","contourEdges","contourEdgeOperations","outlineEdges","outlineShapes"];return Promise.all(e.map(([o,c],l)=>{if(!n.length)return null;let d={key:r[l],store:s?.identity??null,copper:a(o,i),mask:a(c,["shapes","subtractShapes"])},f=n[l%n.length];return s&&s.writes.push(this.stored(f,this.nextId,s)),this.ask("step",d,[],f).then(p=>p.step,()=>null)}))}stored(e,s,r){return new Promise(n=>e.pending.set(-s,a=>{for(let[i,o]of a.stored||[])r.adopt(i,o);n()}))}async release(){let e=await this.host();for(let s of this.members)s!==e&&Uc(s,"worker released");this.members=e?[e]:[]}async lower(e,s,r=new Map,n=null,a=null){if(!e.length)return new Map;let i=await Promise.all(this.members.map(f=>f.opened)),o=this.members.filter((f,p)=>i[p]&&f.alive);if(!o.length)return null;let c=hk(e,r,o.length),l=await Promise.all(c.map((f,p)=>new Promise(y=>{let b=o[p],u=this.nextId++;n&&n.writes.push(this.stored(b,u,n)),b.pending.set(u,h=>y(h.error?null:new Map(Object.entries(h.lowered))));let g=a?f.filter(h=>a.has(h)):void 0;b.worker.postMessage({type:"lower",id:u,keys:f,toleranceNm:s,store:n?.identity??null,...g?{edgeKeys:g}:{}})})));if(l.every(f=>f===null))return null;let d=new Map;for(let f of l)for(let[p,y]of f||[])d.set(p,y);return d}close(){for(let e of this.members)Uc(e,"worker closed");this.members=[]}};function Uc(t,e){t.alive=!1,t.worker.terminate();let s=[...t.pending.values()];t.pending.clear();for(let r of s)r({error:e})}async function yp(t){let e=await t.header();if(!e)return null;let s=Qs(e);return{header:e,hosted:!0,async barrels(){return(await t.ask("barrels")).barrels},async netIndices(){return(await t.ask("netIndices",{count:s})).indices},async binding(r){return(await t.ask("binding",{index:r})).binding},free(){t.close()}}}function wp(t,e){return{header:t.header,hosted:!0,async barrels(){return{floats:t.barrelFloats,words:t.barrelWords,skipped:t.barrelSkipped}},async netIndices(){return t.netIndices},async binding(s){if(!e)throw new Error("no worker holds the pack");return(await e.ask("binding",{index:s})).binding},free(){e?.close()}}}async function zc(t,e,s,r,{weights:n=new Map,workers:a,edgeKeys:i=null}={}){if(!e.length)return new Map;let o=Zr.start(t,r,a??si(e.length));if(!o)return null;try{return await o.lower(e,s,n,null,i)}finally{o.close()}}var ri=class{constructor(){this.entries=new Map}take(e,s){let r=this.entries.get(e);return r||(r={uploaded:s(),users:0},this.entries.set(e,r)),r.users+=1,r.uploaded}release(e){let s=this.entries.get(e);if(s&&(s.users-=1,!s.users)){this.entries.delete(e);for(let r of vp(s.uploaded))r.destroy()}}bytes(e){let s=this.entries.get(e);return s?vp(s.uploaded).reduce((r,n)=>r+n.size,0)/s.users:0}},vp=({shapes:t,covers:e,fans:s,edges:r,cuts:n})=>[t,e,s,r,n].filter(Boolean);function Gc(t,e={holds:0}){e.holds+=1;let s=!1;return{...t,again:()=>Gc(t,e),free(){s||(s=!0,e.holds-=1,e.holds||t.free())}}}function xp(t,e){let s=new Float32Array(t.buffer,t.byteOffset+e*20*4,20),[r,n,a,i,o,c]=[s[4],s[5],s[6],s[7],s[8],s[9]],l=[1/0,1/0,-1/0,-1/0];for(let[d,f]of[[s[10],s[11]],[s[12],s[11]],[s[10],s[13]],[s[12],s[13]]]){let p=r*d+n*f+o,y=a*d+i*f+c;l[0]=Math.min(l[0],p),l[1]=Math.min(l[1],y),l[2]=Math.max(l[2],p),l[3]=Math.max(l[3],y)}return l}function kp(t){let e=t.contourEdges||new Float32Array(0),s=t.contourEdgeOperations||new Uint32Array(0),r=t.shapeCuts||new Uint32Array(0),n=t.edgeCuts||new Uint32Array(0),a=t.cutIndices||new Uint32Array(0),i=r.length,o=new Uint32Array(Math.max(1,i+a.length));for(let g=0;g<i;g+=2)o[g]=r[g]+i,o[g+1]=r[g+1];o.set(a,i);let c=t.outlineEdges||new Float32Array(0),l=t.outlineShapes||new Uint32Array(0),d=Math.min(e.length/4,s.length),f=new Uint32Array(Math.max(1,d+l.length)*7),p=new Uint32Array(e.buffer,e.byteOffset,e.length),y=0;for(let g=0;g<d;g+=1){if(s[g]&2147483648)continue;let h=y*7;f[h]=p[g*4],f[h+1]=p[g*4+1],f[h+2]=p[g*4+2],f[h+3]=p[g*4+3],f[h+4]=s[g],f[h+5]=(n[g*2]??0)+i,f[h+6]=n[g*2+1]??0,y+=1}let b=y,u=new Uint32Array(c.buffer,c.byteOffset,c.length);for(let g=0;g<l.length;g+=1){let h=y*7;f[h]=u[g*4],f[h+1]=u[g*4+1],f[h+2]=u[g*4+2],f[h+3]=u[g*4+3],f[h+4]=(1073741824|l[g])>>>0,y+=1}return{edgeWords:f,cutWords:o,regionEdges:b,skirtEdges:y-b}}function Kc(t){return t.edgeWords?t:Object.assign(t,kp(t))}function sn(t,e,s=.05){let r=e.shapes.subarray(0,e.subtractShapes*20),n=t.shapes.length/20,a=new Uint32Array(t.shapes.length+r.length);a.set(t.shapes),a.set(r,t.shapes.length);let i=r.length/20,o=new Float64Array(i*4),[c,l,d,f]=[1/0,1/0,-1/0,-1/0];for(let I=0;I<i;I+=1){let B=xp(r,I);o.set(B,I*4),c=Math.min(c,B[0]),l=Math.min(l,B[1]),d=Math.max(d,B[2]),f=Math.max(f,B[3])}let[p,y]=[Math.floor(c),Math.floor(l)],b=i?Math.floor(d)-p+1:0,u=i?Math.floor(f)-y+1:0,g=(I,B,P)=>Math.min(P-1,Math.max(0,Math.floor(I)-B)),h=new Uint32Array(b*u+1),m=(I,B)=>{let[P,F]=[g(o[I*4],p,b),g(o[I*4+2],p,b)],[V,W]=[g(o[I*4+1],y,u),g(o[I*4+3],y,u)];for(let G=P;G<=F;G+=1)for(let Z=V;Z<=W;Z+=1)B(G*u+Z)};for(let I=0;I<i;I+=1)m(I,B=>{h[B+1]+=1});for(let I=0;I<b*u;I+=1)h[I+1]+=h[I];let w=new Uint32Array(h[b*u]),v=h.slice(0,b*u);for(let I=0;I<i;I+=1)m(I,B=>{w[v[B]++]=I});let x=[],T=[],S=new Uint32Array(i),A=0,N=(I,B,P,F)=>{let V=x.length;if(A+=1,i&&Math.floor(P)>=p&&Math.floor(I)<=p+b-1&&Math.floor(F)>=y&&Math.floor(B)<=y+u-1){let[W,G]=[g(I,p,b),g(P,p,b)],[Z,ne]=[g(B,y,u),g(F,y,u)];for(let Y=W;Y<=G;Y+=1)for(let ee=Z;ee<=ne;ee+=1){let ie=Y*u+ee;for(let he=h[ie];he<h[ie+1];he+=1){let le=w[he];S[le]!==A&&(S[le]=A,o[le*4]<=P&&I<=o[le*4+2]&&o[le*4+1]<=F&&B<=o[le*4+3]&&x.push(n+le))}}}T.push(V,x.length-V)};for(let I=t.subtractShapes;I<n;I+=1){let B=xp(t.shapes,I);N(B[0]-s,B[1]-s,B[2]+s,B[3]+s)}let R=n-t.subtractShapes,_=t.contourEdges||new Float32Array(0);for(let I=0;I+3<_.length;I+=4)N(Math.min(_[I],_[I+2])-s,Math.min(_[I+1],_[I+3])-s,Math.max(_[I],_[I+2])+s,Math.max(_[I+1],_[I+3])+s);let C=kp({...t,shapeCuts:new Uint32Array(T.slice(0,R*2)),edgeCuts:new Uint32Array(T.slice(R*2)),cutIndices:new Uint32Array(x)});return{shapes:a,...C}}function Sp(t){let e=[];for(let s of t){if(s.role!=="mask"||s.zLow===void 0)continue;let r=t.find(n=>n.role==="copper"&&n.mark&&n.faceDown===s.faceDown);r&&e.push([s,r])}return e}function rn(t,e){return`step:${t.key}:${e.key}`}function Vc(t){let e=t.contourEdges||new Float32Array(0),s=t.contourEdgeOperations||new Uint32Array(0),r=[];for(let f=0;f<s.length&&f*4+3<e.length;f+=1)s[f]&2147483648||r.push(f);if(!r.length)return null;let[n,a]=[e[r[0]*4],e[r[0]*4+1]],i=new Float32Array(r.length*6),o=[1/0,1/0,-1/0,-1/0],c=new Float32Array(r.length*4),l=new Uint32Array(r.length);r.forEach((f,p)=>{let[y,b,u,g]=e.subarray(f*4,f*4+4);i.set([n,a,y,b,u,g],p*6),c.set([y,b,u,g],p*4),l[p]=s[f],o[0]=Math.min(o[0],y,u),o[1]=Math.min(o[1],b,g),o[2]=Math.max(o[2],y,u),o[3]=Math.max(o[3],b,g)});let d=new Uint32Array(6);return d[0]=s[r[0]],d.set(new Uint32Array(Float32Array.from(o).buffer),2),Kc({shapes:new Uint32Array(0),subtractShapes:0,fanVertices:i,covers:d,batches:new Uint32Array([0,0,r.length*3,0,1]),contourEdges:c,contourEdgeOperations:l})}var hi={color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}};function Hc(t){let e=Float32Array.from(t);for(let s=0;s<e.length;s+=1)Number.isFinite(e[s])||(e[s]=3e38);return e}var ai=2,pk=[.5,.55,.64],bk=.5,gk=.08,mk=5e-4,yk={mask:"soldermask",silk:"silkscreen",paste:"paste"};function wk(t,e){let s=yk[e.role];return!!(t?.size&&s)&&t.has(xk(s,e.faceDown?"back":"front"))}function vk(t,e){let s=e?.soldermask?.front;return!t.soldermask&&s?.length>=3&&(t.soldermask={color:s,metallic:0,roughness:.6}),!t.paste&&e?.paste?.length>=3&&(t.paste={color:e.paste,metallic:0,roughness:.45}),!t.silkscreen&&e?.silkscreen?.length>=3&&(t.silkscreen={color:e.silkscreen,metallic:0,roughness:.8}),t}function xk(t,e){return`${t}:${e}`}var Mk=128*1048576,Xc=class{constructor(e){this.budget=e,this.entries=new Map,this.generation=0}texture(e,s){let r=e.values,n=this.entries.get(r);return n?this.entries.delete(r):n={texture:s(),bytes:e.width*e.height*4},n.used=this.generation,this.entries.set(r,n),n.texture}bytes(){let e=0;for(let s of this.entries.values())e+=s.bytes;return e}trim(){let e=this.bytes();for(let[s,r]of this.entries){if(e<=this.budget)break;r.used!==this.generation&&(r.texture.destroy(),e-=r.bytes,this.entries.delete(s))}this.generation+=1}clear(){for(let e of this.entries.values())e.texture.destroy();this.entries.clear()}},nn=.3,kk=2.5,Sk=3.5,Pe=8,ye=Pe*Pe,an=512,Ek=256,Fp=1536,on=512,ii=15e-5,oi=1e-5,ci=1e-4;function li(t,e,s,r,n,a,i){for(let o=0;o<6;o+=1){let c=t[o],l=c[0],d=c[1],f=c[2],p=c[3],y=l>=0?n:e,b=d>=0?a:s,u=f>=0?i:r;if(l*y+d*b+f*u+p<0)return!0}return!1}function Rp(t,e,s,r,n,a,i,o,c,l){if(!t||!e)return 1/0;let d=t[0],f=t[1],p=t[3],y=t[4],b=t[5],u=t[7],g=t[8],h=t[9],m=t[11],w=t[12],v=t[13],x=t[15],T=e.width*.5,S=e.height*.5,A=0,N=c-a>l*2?2:1;for(let R=0;R<N;R+=1){let _=R===0?a:c,C=_+l,I=g*_+w,B=h*_+v,P=m*_+x,F=g*C+w,V=h*C+v,W=m*C+x;for(let G=0;G<4;G+=1){let Z=G&1?i:r,ne=G&2?o:n,Y=p*Z+u*ne,ee=Y+P,ie=Y+W;if(!(ee>1e-9)||!(ie>1e-9))return 1/0;let he=d*Z+y*ne,le=f*Z+b*ne,oe=((he+F)/ie-(he+I)/ee)*T,Q=((le+V)/ie-(le+B)/ee)*S,O=Math.hypot(oe,Q);O>A&&(A=O)}}if(s?.[3]){let R=1/s[3],_=Math.min(i,Math.max(r,s[0]*R)),C=Math.min(o,Math.max(n,s[1]*R)),I=Math.min(c,Math.max(a,s[2]*R)),B=I+l,P=p*_+u*C,F=P+m*I+x,V=P+m*B+x;if(!(F>1e-9)||!(V>1e-9))return 1/0;let W=d*_+y*C,G=f*_+b*C,Z=((W+g*B+w)/V-(W+g*I+w)/F)*T,ne=((G+h*B+v)/V-(G+h*I+v)/F)*S,Y=Math.hypot(Z,ne);Y>A&&(A=Y)}return A}function Np(t,e,s,r){if(r<an)return null;let n=new Float32Array(t.buffer,t.byteOffset,t.byteLength/4),a=1/0,i=1/0,o=-1/0,c=-1/0;for(let S=0;S<r;S+=1){let A=(s+S)*7,N=n[A],R=n[A+1],_=n[A+2],C=n[A+3];N<a&&(a=N),_<a&&(a=_),N>o&&(o=N),_>o&&(o=_),R<i&&(i=R),C<i&&(i=C),R>c&&(c=R),C>c&&(c=C)}let l=o-a,d=c-i;if(!(l>1e-6)||!(d>1e-6))return null;let f=Pe/l,p=Pe/d,y=new Uint32Array(ye),b=new Uint8Array(r);for(let S=0;S<r;S+=1){let A=(s+S)*7,N=.5*(n[A]+n[A+2]),R=.5*(n[A+1]+n[A+3]),_=Math.min(Pe-1,Math.max(0,(N-a)*f|0)),I=Math.min(Pe-1,Math.max(0,(R-i)*p|0))*Pe+_;b[S]=I,y[I]+=1}let u=new Uint32Array(ye),g=s;for(let S=0;S<ye;S+=1)u[S]=g,g+=y[S];let h=new Uint32Array(u),m=new Float32Array(ye).fill(1/0),w=new Float32Array(ye).fill(1/0),v=new Float32Array(ye).fill(-1/0),x=new Float32Array(ye).fill(-1/0);for(let S=0;S<r;S+=1){let A=b[S],N=(s+S)*7,R=h[A]*7;h[A]+=1;for(let P=0;P<7;P+=1)e[R+P]=t[N+P];let _=n[N],C=n[N+1],I=n[N+2],B=n[N+3];_<m[A]&&(m[A]=_),I<m[A]&&(m[A]=I),_>v[A]&&(v[A]=_),I>v[A]&&(v[A]=I),C<w[A]&&(w[A]=C),B<w[A]&&(w[A]=B),C>x[A]&&(x[A]=C),B>x[A]&&(x[A]=B)}let T=[];for(let S=0;S<ye;S+=1)y[S]&&T.push({first:u[S],count:y[S],x0:m[S]*.001-ii,y0:-x[S]*.001-ii,x1:v[S]*.001+ii,y1:-w[S]*.001+ii});return T}function Tk(t,e){if(e<Ek)return{data:t,tiles:null};let s=wa/4,r=new Uint32Array(t.buffer||t,t.byteOffset||0,e*s),n=new Float32Array(t.buffer||t,t.byteOffset||0,e*s),a=1/0,i=1/0,o=-1/0,c=-1/0;for(let _=0;_<e;_+=1){let C=_*s,I=n[C],B=n[C+1];I<a&&(a=I),I>o&&(o=I),B<i&&(i=B),B>c&&(c=B)}let l=o-a,d=c-i;if(!(l>1e-6)||!(d>1e-6))return{data:t,tiles:null};let f=Pe/l,p=Pe/d,y=new Uint32Array(ye),b=new Uint8Array(e);for(let _=0;_<e;_+=1){let C=_*s,I=Math.min(Pe-1,Math.max(0,(n[C]-a)*f|0)),P=Math.min(Pe-1,Math.max(0,(n[C+1]-i)*p|0))*Pe+I;b[_]=P,y[P]+=1}let u=new Uint32Array(ye),g=0;for(let _=0;_<ye;_+=1)u[_]=g,g+=y[_];let h=new Uint32Array(u),m=new ArrayBuffer(e*wa),w=new Uint32Array(m),v=new Float32Array(ye).fill(1/0),x=new Float32Array(ye).fill(1/0),T=new Float32Array(ye).fill(1/0),S=new Float32Array(ye).fill(-1/0),A=new Float32Array(ye).fill(-1/0),N=new Float32Array(ye).fill(-1/0);for(let _=0;_<e;_+=1){let C=b[_],I=_*s,B=h[C]*s;h[C]+=1;for(let ee=0;ee<s;ee+=1)w[B+ee]=r[I+ee];let P=n[I],F=n[I+1],V=n[I+2],W=(n[I+4]+V)*1.02+1e-5,G=n[I+6],Z=n[I+7],ne=G<Z?G:Z,Y=G>Z?G:Z;P-W<v[C]&&(v[C]=P-W),P+W>S[C]&&(S[C]=P+W),F-W<x[C]&&(x[C]=F-W),F+W>A[C]&&(A[C]=F+W),ne<T[C]&&(T[C]=ne),Y>N[C]&&(N[C]=Y)}let R=[];for(let _=0;_<ye;_+=1)y[_]&&R.push({first:u[_],count:y[_],x0:v[_],y0:x[_],z0:T[_],x1:S[_],y1:A[_],z1:N[_]});return{data:m,tiles:R}}function Ak(t,e,s,r){if(r<Fp||r%3!==0)return null;let n=r/3,a=1/0,i=1/0,o=-1/0,c=-1/0,l=s*2,d=l+r*2;for(let R=l;R<d;R+=2){let _=t[R],C=t[R+1];_<a&&(a=_),_>o&&(o=_),C<i&&(i=C),C>c&&(c=C)}let f=o-a,p=c-i;if(!(f>1e-6)||!(p>1e-6))return null;let y=Pe/f,b=Pe/p,u=new Uint32Array(ye),g=new Uint8Array(n),h=1/3;for(let R=0;R<n;R+=1){let _=l+R*6,C=(t[_]+t[_+2]+t[_+4])*h,I=(t[_+1]+t[_+3]+t[_+5])*h,B=Math.min(Pe-1,Math.max(0,(C-a)*y|0)),F=Math.min(Pe-1,Math.max(0,(I-i)*b|0))*Pe+B;g[R]=F,u[F]+=1}let m=new Uint32Array(ye),w=s;for(let R=0;R<ye;R+=1)m[R]=w,w+=u[R]*3;let v=new Uint32Array(m),x=new Float32Array(ye).fill(1/0),T=new Float32Array(ye).fill(1/0),S=new Float32Array(ye).fill(-1/0),A=new Float32Array(ye).fill(-1/0);for(let R=0;R<n;R+=1){let _=g[R],C=l+R*6,I=v[_]*2;v[_]+=3;let B=t[C],P=t[C+1],F=t[C+2],V=t[C+3],W=t[C+4],G=t[C+5];e[I]=B,e[I+1]=P,e[I+2]=F,e[I+3]=V,e[I+4]=W,e[I+5]=G;let Z=B<F?B:F;W<Z&&(Z=W);let ne=B>F?B:F;W>ne&&(ne=W);let Y=P<V?P:V;G<Y&&(Y=G);let ee=P>V?P:V;G>ee&&(ee=G),Z<x[_]&&(x[_]=Z),ne>S[_]&&(S[_]=ne),Y<T[_]&&(T[_]=Y),ee>A[_]&&(A[_]=ee)}let N=[];for(let R=0;R<ye;R+=1)u[R]&&N.push({firstVertex:m[R],vertexCount:u[R]*3,x0:x[R]*.001-oi,y0:-A[R]*.001-oi,x1:S[R]*.001+oi,y1:-T[R]*.001+oi});return N}function Cp(t,e,s,r,n=null){if(r<on)return null;let a=new Float32Array(t.buffer,t.byteOffset,t.byteLength/4),i=new Float32Array(r),o=new Float32Array(r),c=new Float32Array(r),l=new Float32Array(r),d=1/0,f=1/0,p=-1/0,y=-1/0;for(let C=0;C<r;C+=1){let I=(s+C)*20,B=a[I+4],P=a[I+5],F=a[I+6],V=a[I+7],W=a[I+8],G=a[I+9],Z=a[I+10],ne=a[I+11],Y=a[I+12],ee=a[I+13],ie=B*Z+P*ne+W,he=F*Z+V*ne+G,le=B*Y+P*ne+W,oe=F*Y+V*ne+G,Q=B*Z+P*ee+W,O=F*Z+V*ee+G,j=B*Y+P*ee+W,H=F*Y+V*ee+G,te=ie<le?ie:le;Q<te&&(te=Q),j<te&&(te=j);let pe=ie>le?ie:le;Q>pe&&(pe=Q),j>pe&&(pe=j);let be=he<oe?he:oe;O<be&&(be=O),H<be&&(be=H);let ue=he>oe?he:oe;O>ue&&(ue=O),H>ue&&(ue=H),i[C]=te,o[C]=be,c[C]=pe,l[C]=ue,te<d&&(d=te),pe>p&&(p=pe),be<f&&(f=be),ue>y&&(y=ue)}let b=p-d,u=y-f;if(!(b>1e-6)||!(u>1e-6))return null;let g=Pe/b,h=Pe/u,m=new Uint32Array(ye),w=new Uint8Array(r);for(let C=0;C<r;C+=1){let I=.5*(i[C]+c[C]),B=.5*(o[C]+l[C]),P=Math.min(Pe-1,Math.max(0,(I-d)*g|0)),V=Math.min(Pe-1,Math.max(0,(B-f)*h|0))*Pe+P;w[C]=V,m[V]+=1}let v=new Uint32Array(ye),x=s;for(let C=0;C<ye;C+=1)v[C]=x,x+=m[C];let T=new Uint32Array(v),S=new Float32Array(ye).fill(1/0),A=new Float32Array(ye).fill(1/0),N=new Float32Array(ye).fill(-1/0),R=new Float32Array(ye).fill(-1/0);for(let C=0;C<r;C+=1){let I=w[C],B=T[I];T[I]+=1,n&&(n[C]=B-s);let P=(s+C)*20,F=B*20;for(let V=0;V<20;V+=1)e[F+V]=t[P+V];i[C]<S[I]&&(S[I]=i[C]),c[C]>N[I]&&(N[I]=c[C]),o[C]<A[I]&&(A[I]=o[C]),l[C]>R[I]&&(R[I]=l[C])}let _=[];for(let C=0;C<ye;C+=1)m[C]&&_.push({first:v[C],count:m[C],x0:S[C]*.001-ci,y0:-R[C]*.001-ci,x1:N[C]*.001+ci,y1:-A[C]*.001+ci});return _}var Bp=new WeakMap,Op=new WeakMap,er=new WeakMap,di=new WeakMap;function $c(t){let e=Bp.get(t);return e||(e={geometry:new ri,layout:t.createBindGroupLayout({label:"analytic",entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:4,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:5,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"unfilterable-float"}},{binding:6,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:7,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:8,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:9,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:10,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:11,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"uint"}}]}),module:t.createShaderModule({label:"analytic",code:Mf}),barrelLayout:null,barrelPipelineLayout:null,barrelModule:null,wallModule:null},Bp.set(t,e)),e}function Lp(t){let e=$c(t);if(!e.barrelLayout){let s=GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT;e.barrelLayout=t.createBindGroupLayout({label:"analytic-barrels",entries:[{binding:0,visibility:s,buffer:{type:"uniform"}},{binding:1,visibility:s,buffer:{type:"uniform"}},{binding:2,visibility:s,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:4,visibility:s,buffer:{type:"read-only-storage"}},{binding:5,visibility:s,buffer:{type:"read-only-storage"}},{binding:6,visibility:s,buffer:{type:"read-only-storage"}},{binding:7,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}}]}),e.barrelPipelineLayout=t.createPipelineLayout({bindGroupLayouts:[e.barrelLayout]}),e.barrelModule=t.createShaderModule({label:"analytic-barrels",code:Sf}),e.wallModule=t.createShaderModule({label:"analytic-walls",code:Ef})}return e}function ui(t,e,s=t.sampleCount||1){let{barrelPipelineLayout:r,barrelModule:n,wallModule:a}=Lp(t.device),i=t.depthFormat,o=(l,d)=>e({label:`analytic-barrel${d?"-pick":""}`,layout:r,vertex:{module:n,entryPoint:"vs_barrel",constants:{PICK_PASS:d?1:0}},fragment:{module:n,entryPoint:d?"fs_barrel_pick":"fs_barrel",targets:[{format:l}]},primitive:{topology:"triangle-list",cullMode:"back"},depthStencil:{format:i,depthWriteEnabled:!0,depthCompare:"greater"},multisample:{count:d?1:s}}),c=l=>e({label:`analytic-wall${l?"-blend":""}`,layout:r,vertex:{module:a,entryPoint:"vs_wall"},fragment:{module:a,entryPoint:"fs_wall",targets:[{format:t.format,...l?{blend:hi}:{}}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:i,depthWriteEnabled:!0,depthCompare:"greater"},multisample:{count:s}});return{barrelColor:o(t.format,!1),barrelLod:e({label:"analytic-barrel-lod",layout:r,vertex:{module:n,entryPoint:"vs_barrel_lod"},fragment:{module:n,entryPoint:"fs_barrel_lod",targets:[{format:t.format}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:i,depthWriteEnabled:!0,depthCompare:"greater"},multisample:{count:s}}),barrelPick:o("rg32uint",!0),ghost:e({label:"analytic-ghost-barrel",layout:r,vertex:{module:n,entryPoint:"vs_ghost"},fragment:{module:n,entryPoint:"fs_ghost",targets:[{format:t.format,blend:hi}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:i,depthWriteEnabled:!1,depthCompare:"greater"},multisample:{count:s}}),wallOpaque:c(!1),wallBlend:c(!0)}}function qc(t,e=t.sampleCount||1){let s=$c(t.device);return{device:t.device,depthFormat:t.depthFormat,stencil:t.stencil,samples:e,layout:s.layout,module:s.module}}function Yc(t,e=t.sampleCount||1){return`${t.format}|${e}|${t.depthFormat}|${t.stencil?1:0}`}function Jc(t){let e=Op.get(t);return e||(e=new Map,Op.set(t,e)),e}function Wc(t,e=t.sampleCount||1){return Jc(t.device).get(Yc(t,e))?.ready||null}function Pp(t,e,s=t.sampleCount||1){let r=Jc(t.device),n=Yc(t,s);return r.get(n)?.ready||r.set(n,{ready:e,promise:Promise.resolve(e)}),e}function fi(t,e,s,r){let n=t.device.createPipelineLayout({bindGroupLayouts:[t.layout]}),a=(o,c,l,d,f=[],p=!1,y="none")=>{let b=ya[d],u={format:t.depthFormat,depthWriteEnabled:b.depth,depthCompare:b.depth||b.depthTest?"greater":"always"};return t.stencil&&Object.assign(u,{stencilFront:b.face,stencilBack:b.face,stencilReadMask:b.read,stencilWriteMask:b.write}),r({label:`analytic-${o}${s?"-pick":""}`,layout:n,vertex:{module:t.module,entryPoint:c,buffers:f},fragment:{module:t.module,entryPoint:s?`${l}_pick`:l,...s?{}:{constants:{SAMPLES:t.samples}},targets:[{format:e,writeMask:b.color?GPUColorWrite.ALL:0,...p&&!s?{blend:hi}:{}}]},primitive:{topology:"triangle-list",cullMode:y},depthStencil:u,multisample:{count:s?1:t.samples}})},i=[{arrayStride:8,attributes:[{shaderLocation:0,offset:0,format:"float32x2"}]}];return{shapeMask:a("shape-mask","vs_shape","fs_shape_mask","shapeMask"),shapeAdd:a("shape","vs_shape","fs_shape","shapeAdd"),fan:a("fan","vs_fan","fs_plain_mask","fan",i),coverSubtract:a("cover-subtract","vs_cover","fs_plain_mask","coverSubtract"),coverMark:a("cover-mark","vs_cover","fs_plain_mask","coverMark"),coverAdd:a("cover","vs_cover","fs_cover","coverAdd"),coverClear:a("cover-clear","vs_cover","fs_plain_mask","coverClear"),clear:a("clear","vs_clear","fs_plain_mask","clear"),regionWall:a("region-wall","vs_region_wall","fs_region_wall","solid"),skirt:a("skirt","vs_skirt","fs_skirt","solid"),...s?{}:{shapeLay:a("shape-lay","vs_shape","fs_shape_mask","shapeLay"),coverLay:a("cover-lay","vs_cover","fs_cover_mask","coverLay"),shapeBlend:a("shape-blend","vs_shape","fs_shape","shapeBlend",[],!0),coverBlend:a("cover-blend","vs_cover","fs_cover","coverBlend",[],!0),tintCovered:a("tint-covered","vs_clear","fs_tint_covered","tintCovered",[],!0),tintPlain:a("tint-plain","vs_clear","fs_tint_plain","tintPlain",[],!0),footShape:a("foot-shape","vs_shape","fs_shape_mask","footShape"),footCover:a("foot-cover","vs_cover","fs_cover_mask","footCover"),tintHigh:a("tint-high","vs_clear","fs_tint_covered","tintHigh",[],!0),tintHighCopper:a("tint-high-copper","vs_clear","fs_tint_covered","tintHighCopper",[],!0),tintLow:a("tint-low","vs_clear","fs_tint_plain","tintLow",[],!0),regionStep:a("region-step","vs_region_step","fs_region_step","coat"),step:a("step","vs_step","fs_step","coat"),clearLay:a("clear-lay","vs_clear","fs_plain_mask","clearLay"),clearFoot:a("clear-foot","vs_clear","fs_plain_mask","clearFoot"),shapeOnFoot:a("shape-on-foot","vs_shape","fs_shape","shapeOnFoot",[],!0),shapeOffFoot:a("shape-off-foot","vs_shape","fs_shape","shapeOffFoot",[],!0),coverOnFoot:a("cover-on-foot","vs_cover","fs_cover","coverOnFoot",[],!0),coverOffFoot:a("cover-off-foot","vs_cover","fs_cover","coverOffFoot",[],!0)}}}var hs=class t{constructor(e){this.renderer=e,this.device=e.device,this.stencil=e.stencil,this.samples=e.sampleCount||1,this.slices=[],this.skin=null,this.eye=null,this.viewMatrix=null,this.extent=null,this.overlay={mode:0,range:[0,1]};let s=$c(this.device);this.layout=s.layout,this.module=s.module,this.geometry=s.geometry,this.held=new Set,this.boardClip=null,this.emptyClip=this.device.createTexture({label:"analytic-clip-none",size:[1,1],format:"r8uint",usage:GPUTextureUsage.TEXTURE_BINDING}),this.palette=this.device.createBuffer({label:"analytic-palette",size:8208,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.style=_c(Rs),this.writePalette();let r=Wc(e);this.pipelines=r||Pp(e,{color:this.makePipelines(e.format,!1),pick:this.makePipelines("rg32uint",!0),aux:ui(e,n=>this.device.createRenderPipeline(n))}),this.emptyValues=this.buffer(new Float32Array([3e38]),GPUBufferUsage.STORAGE,"analytic-values-empty"),this.valuesBuffer=this.emptyValues,this.emptyEdges=this.buffer(new Uint32Array(7),GPUBufferUsage.STORAGE,"analytic-edges-empty"),this.emptyCuts=this.buffer(new Uint32Array(1),GPUBufferUsage.STORAGE,"analytic-cuts-empty"),this.emptyField=this.fieldTexture(1,1,new Float32Array([3e38])),this.detailWalls=new Map,this.detailSteps=new Map,this.lastWallUseAt=0,this.hasInnerSlices=!1,this.innerLoaded=!0,this.innerPending=!1,this.lastInnerUseAt=0,this.outerLayerIds=new Set,this.onRequestInnerSlices=null,this.deferBindGroups=!1,this.uniformScratch=new ArrayBuffer(256),this.uniformF32=new Float32Array(this.uniformScratch),this.uniformU32=new Uint32Array(this.uniformScratch),this.layerOffsetsScratch=new Float32Array(256),this.lastLayerOffsets=new Float32Array(256),this.layerOffsetsUploaded=!1,this._lastViewMatrix=null,this._lastViewLayerOffsets=null,this._lastViewContext=null,this._frameCopperLooks=null,this._frameBoardLooks=null,this._wallPixelsMatrix=null,this._wallPixelsCache=new Map,this._frustumPlanes=null,this._liftMin=0,this._liftMax=0,this._lodRadiusPx=0,this.faintBySamples=new Map,this.netsBuffer=this.buffer(new Uint32Array(1),GPUBufferUsage.STORAGE,"analytic-nets"),this.fieldCache=new Xc(Mk),this.makeBarrelPipelines(),this.drawnLayers=new Uint32Array(256),this.drawnLayersBuffer=null,this.arrowLayout=null,this.arrowPipeline=null,this.arrows=null}globals(){return this.renderer.analyticGlobalBuffer||this.renderer.globalBuffer}ensureArrowPipeline(){if(this.arrowPipeline)return;this.arrowLayout=this.device.createBindGroupLayout({label:"analytic-arrows",entries:[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}]}),this.drawnLayersBuffer=this.buffer(this.drawnLayers,GPUBufferUsage.STORAGE,"analytic-drawn-layers");let e=this.device.createShaderModule({label:"analytic-arrows",code:Tf});this.arrowPipeline=this.device.createRenderPipeline({label:"analytic-arrow",layout:this.device.createPipelineLayout({bindGroupLayouts:[this.arrowLayout]}),vertex:{module:e,entryPoint:"vs_arrow"},fragment:{module:e,entryPoint:"fs_arrow",targets:[{format:this.renderer.format,blend:hi}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:this.renderer.depthFormat,depthWriteEnabled:!1,depthCompare:"greater-equal"},multisample:{count:this.samples}})}writePalette(){let e=new Float32Array(8208/4);e.set(Ws(this.style.fieldColormap,ft),0),e.set(Ws(this.style.arrowColormap,ft),ft*4),e.set(this.style.arrowOutline,2*ft*4),this.device.queue.writeBuffer(this.palette,0,e),this.renderer.invalidate?.()}setStyle(e){return this.style=_c(e,this.style),this.writePalette(),this.style}setArrows(e){this.arrows?.buffer.destroy(),this.arrows=e?.count?{buffer:this.buffer(new Uint8Array(e.data),GPUBufferUsage.STORAGE,"analytic-arrows"),count:e.count}:null,this.arrows&&(this.ensureArrowPipeline(),this.arrows.bindGroup=this.device.createBindGroup({layout:this.arrowLayout,entries:[{binding:0,resource:{buffer:this.globals()}},{binding:1,resource:{buffer:this.arrows.buffer}},{binding:2,resource:{buffer:this.layerOffsets}},{binding:3,resource:{buffer:this.palette}},{binding:4,resource:{buffer:this.drawnLayersBuffer}}]})),this.renderer.invalidate?.()}encodeArrows(e){return this.arrows?(this.device.queue.writeBuffer(this.drawnLayersBuffer,0,this.drawnLayers),e.setPipeline(this.arrowPipeline),e.setBindGroup(0,this.arrows.bindGroup),e.draw(9,2*this.arrows.count),1):0}makeBarrelPipelines(){this.barrelLayout=Lp(this.device).barrelLayout;let e=this.pipelines.aux||ui(this.renderer,s=>this.device.createRenderPipeline(s),this.samples);this.pipelines.aux=e,this.barrelPipelines={color:e.barrelColor,lod:e.barrelLod,pick:e.barrelPick},this.ghostPipeline=e.ghost,this.barrelView=this.device.createBuffer({label:"analytic-barrel-view",size:Qo,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.layerOffsets=this.device.createBuffer({label:"analytic-layer-offsets",size:256*4,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.viewScratch=new ArrayBuffer(Qo),this.viewF32=new Float32Array(this.viewScratch),this.viewU32=new Uint32Array(this.viewScratch),this.barrels=null,this.wallPipelines={opaque:e.wallOpaque,blend:e.wallBlend},this.walls=null}activeSet(e=this.renderer?.activeSampleCount||this.samples){if(!this.renderer||e===this.samples)return this.pipelines;let s=Wc(this.renderer,e);return s||Pp(this.renderer,{color:this.makePipelines(this.renderer.format,!1,e),pick:this.pipelines.pick,aux:ui(this.renderer,r=>this.device.createRenderPipeline(r),e)},e)}setWalls({data:e,count:s}){this.walls?.buffer.destroy(),this.walls=s?{buffer:this.buffer(new Uint8Array(e),GPUBufferUsage.STORAGE,"analytic-walls"),count:s,bindGroup:null}:null,this.walls&&!this.deferBindGroups&&(this.walls.bindGroup=this.wallBindGroup()),this.renderer.invalidate?.()}wallBindGroup(){return this.device.createBindGroup({layout:this.barrelLayout,entries:[{binding:0,resource:{buffer:this.globals()}},{binding:1,resource:{buffer:this.barrelView}},{binding:2,resource:{buffer:this.walls.buffer}},{binding:3,resource:{buffer:this.valuesBuffer}},{binding:4,resource:{buffer:this.layerOffsets}},{binding:5,resource:{buffer:this.netsBuffer}},{binding:6,resource:{buffer:this.renderer.netMaskBuffer}},{binding:7,resource:{buffer:this.palette}}]})}encodeWalls(e,s){if(!this.walls)return 0;let r=this.activeSet().aux;return e.setPipeline(s?r.wallBlend:r.wallOpaque),e.setBindGroup(0,this.walls.bindGroup),e.draw(6,this.walls.count),1}writeView(e,s,r={}){if(e&&e===this._lastViewMatrix&&s===this._lastViewLayerOffsets&&r===this._lastViewContext)return;this._lastViewMatrix=e,this._lastViewLayerOffsets=s,this._lastViewContext=r;let n=this.layerOffsetsScratch||(this.layerOffsetsScratch=new Float32Array(256));if(n.fill(0),s){let T=Math.min(256,s.length||0);for(let S=0;S<T;S+=1)n[S]=s[S]||0}let a=!this.layerOffsetsUploaded;if(!a){for(let T=0;T<256;T+=1)if(n[T]!==this.lastLayerOffsets[T]){a=!0;break}}a&&(this.lastLayerOffsets.set(n),this.layerOffsetsUploaded=!0,this.device.queue.writeBuffer(this.layerOffsets,0,n));let i=this.viewF32||(this.viewF32=new Float32Array(this.viewScratch)),o=this.viewU32||(this.viewU32=new Uint32Array(this.viewScratch));i.fill(0),this.eye=Rk(e),this.viewMatrix=e,this._frustumPlanes=ha(e),this._wallPixelsMatrix=null,this._wallPixelsCache?.clear();let c=0,l=0;if(s){let T=Math.min(256,s.length||0);for(let S=0;S<T;S+=1){let A=s[S]||0;A<c&&(c=A),A>l&&(l=A)}}this._liftMin=c,this._liftMax=l,i.set(this.eye,0);let d=this.renderer.barrelColor||[.55,.35,.16,1];i.set(d,4);let f=this._frameBoardLooks||this.boardLooks(),p=this.laminateColor()||f.substrate?.color||[.3,.32,.25,1],y=(r.boardOpacity??1)*(.15+.85*(r.assemblyOpacity??1));i[8]=p[0],i[9]=p[1],i[10]=p[2],i[11]=y;let b=this.overlay.mode===1||this.overlay.mode===2&&this.valuesBuffer!==this.emptyValues;o[12]=b?1:0,o[13]=r.isolateNet||r.xray?1:0,o[14]=this.boardShown(r)?1:0,o[15]=this.boardShown(r)&&(r.boardOpacity??1)>=.999&&this.renderer.innerCopperMode!=="all"?1:0,i[16]=this.overlay.range[0],i[17]=this.overlay.range[1];let u=!1;if(s){let T=s.length||0;for(let S=0;S<T;S+=1)if(Math.abs(s[S])>1e-12){u=!0;break}}this.separated=u,o[18]=this.separated?1:0;let g=this.edgePlated?d:p;i[20]=g[0],i[21]=g[1],i[22]=g[2],i[23]=y;let h=f.soldermask?.color||[.06,.16,.11];i[24]=h[0],i[25]=h[1],i[26]=h[2],i[27]=1;let m=this.renderer.canvas,w=m?.height?m.height*.5:0,v=m?.clientHeight>0?Math.max(1,m.height/m.clientHeight):1,x=w>0&&!r.flat?(r.interactive?Sk:kk)*v:0;this._lodRadiusPx=x,i[28]=w,i[29]=x,i[30]=0,i[31]=0,this.device.queue.writeBuffer(this.barrelView,0,this.viewScratch)}setBarrels({data:e,count:s,skipped:r=0}){if(this.barrels?.buffer.destroy(),!s){this.barrels=null,this.renderer.invalidate?.();return}let n=Tk(e,s);this.barrels={buffer:this.buffer(new Uint8Array(n.data),GPUBufferUsage.STORAGE,"analytic-barrels"),count:s,skipped:r,tiles:n.tiles,bindGroup:null},this.deferBindGroups||(this.barrels.bindGroup=this.barrelBindGroup()),this.renderer.invalidate?.()}hasBarrels(){return!!this.barrels}barrelBindGroup(){return this.device.createBindGroup({layout:this.barrelLayout,entries:[{binding:0,resource:{buffer:this.globals()}},{binding:1,resource:{buffer:this.barrelView}},{binding:2,resource:{buffer:this.barrels.buffer}},{binding:3,resource:{buffer:this.valuesBuffer}},{binding:4,resource:{buffer:this.layerOffsets}},{binding:5,resource:{buffer:this.netsBuffer}},{binding:6,resource:{buffer:this.renderer.netMaskBuffer}},{binding:7,resource:{buffer:this.palette}}]})}drawBarrelTiles(e,s,r=!1){let n=this.barrels.tiles,a=r?null:this._frustumPlanes;if(!n||!a){e.draw(s,this.barrels.count);return}let i=this._liftMin||0,o=this._liftMax||0,c=-1,l=0;for(let d=0;d<n.length;d+=1){let f=n[d];li(a,f.x0,f.y0,f.z0+i,f.x1,f.y1,f.z1+o)||(c>=0&&c+l===f.first?l+=f.count:(l>0&&e.draw(s,l,0,c),c=f.first,l=f.count))}l>0&&e.draw(s,l,0,c)}encodeBarrels(e,s,r,n=!1){if(!this.barrels)return 0;r&&this.writeView(r,s,this.context);let a=this.activeSet().aux;return e.setBindGroup(0,this.barrels.bindGroup),!n&&this._lodRadiusPx>0&&a.barrelLod&&(e.setPipeline(a.barrelLod),this.drawBarrelTiles(e,Zo,!1)),e.setPipeline(n?a.barrelPick:a.barrelColor),this.drawBarrelTiles(e,36,n),1}encodeGhostBarrels(e){return!this.barrels||!this.separated?0:(e.setPipeline(this.activeSet().aux.ghost),e.setBindGroup(0,this.barrels.bindGroup),this.drawBarrelTiles(e,Zo,!1),1)}buffer(e,s,r){let n=Math.max(16,Math.ceil(e.byteLength/4)*4),a=this.device.createBuffer({label:r,size:n,usage:s|GPUBufferUsage.COPY_DST});return e.byteLength&&this.device.queue.writeBuffer(a,0,e),a}fieldTexture(e,s,r){let n=this.device.createTexture({label:"analytic-field",size:[e,s],format:"r32float",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});return this.device.queue.writeTexture({texture:n},r,{bytesPerRow:e*4},[e,s]),n}makePipelines(e,s,r=this.samples){return fi(qc(this.renderer,r),e,s,n=>this.device.createRenderPipeline(n))}static hasCachedPipelines(e,s=e.sampleCount||1){return!!Wc(e,s)}static prewarm(e,s=e.sampleCount||1){let r=Yc(e,s),n=Jc(e.device),a=n.get(r);if(a)return a.promise;let i=qc(e,s),o=d=>e.device.createRenderPipelineAsync(d),c=async d=>Object.fromEntries(await Promise.all(Object.entries(d).map(async([f,p])=>[f,await p]))),l={ready:null,promise:null};return l.promise=Promise.all([c(fi(i,e.format,!1,o)),s===(e.sampleCount||1)?c(fi(i,"rg32uint",!0,o)):Promise.resolve(null),c(ui(e,o,s))]).then(([d,f,p])=>(l.ready={color:d,pick:f,aux:p},l.ready)).catch(()=>(n.delete(r),null)),n.set(r,l),s>1&&t.prewarm(e,1),l.promise}refreshPairedSlabs(){let e=new Map;for(let s of this.slices)if((s.role===void 0||s.role==="copper")&&s.zTop!==void 0&&s.zBottom!==void 0){let r=e.get(s.layerId)||0;r|=s.faceDown?2:1,e.set(s.layerId,r)}for(let s of this.slices)(s.role===void 0||s.role==="copper")&&(s.pairedSlab=e.get(s.layerId)===3)}setSlices(e){this.releaseSlices(),this.slices=e.map(i=>this.uploadSlice(i)),this.refreshPairedSlabs(),this.makePlainSlabs(),this.makeTwins();let s=e.map(i=>i.z),r=e.flatMap(i=>[i.bounds[0],i.bounds[2]]),n=e.flatMap(i=>[i.bounds[1],i.bounds[3]]);this.extent=e.length?[[Math.min(...r)/1e3,-Math.max(...n)/1e3,Math.min(...s)],[Math.max(...r)/1e3,-Math.min(...n)/1e3,Math.max(...s)]]:null;let a=e.filter(i=>i.skin);this.skin=a.length===2?{top:Math.max(...a.map(i=>i.z)),bottom:Math.min(...a.map(i=>i.z))}:null,this.renderer.invalidate?.()}makeTwins(){let e=(s,r)=>{let n={...s,...r,uniform:this.device.createBuffer({label:`analytic-twin-${s.key}`,size:256,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),field:null};return n.bindGroup=this.deferBindGroups?null:this.bindGroup(n),n};this.twins=new Map;for(let s of this.slices){if(s.zLow===void 0||s.role!=="mask"&&s.role!=="silk")continue;let r={low:e(s,{z:s.zLow})},n=s.role==="mask"&&this.slices.find(a=>a.role==="copper"&&a.mark&&a.faceDown===s.faceDown);if(n){let a=s.faceDown?n.zTop:n.zBottom;r.copper=n,r.stepLoaded=!1,r.stepPending=!1,r.foot=e(n,{role:"footprint",z:s.z,dilate:mk,mark:!1,walls:!1,zTop:Math.max(s.z,a),zBottom:Math.min(s.z,a),edges:this.emptyEdges,cuts:this.emptyCuts,regionEdges:0,skirtEdges:0,regionTiles:null,skirtTiles:null}),s.step&&!this.deferWalls&&this.applyMaskStep(s,r,s.step)}this.twins.set(s,r)}}ensureSliceWalls(e){if(!e||e.role!==void 0&&e.role!=="copper")return!1;if(this.lastWallUseAt=performance.now(),e.wallsLoaded)return!0;let s=e.lowered,r=this.detailWalls.get(s);if(r)return Object.assign(e,r.uploaded),e.wallsLoaded=!0,e.bindGroup=this.deferBindGroups?null:this.bindGroup(e),!0;if(!s)return!1;let n=this.hold(s,()=>this.uploadEdges(s,e.key,{subMap:e.subMap,addMap:e.addMap,addCount:e.addCount}),"edges");return this.detailWalls.set(s,{uploaded:n}),Object.assign(e,n),e.wallsLoaded=!0,e.bindGroup=this.deferBindGroups?null:this.bindGroup(e),!0}applyMaskStep(e,s,r){if(!s?.foot||s.stepLoaded||!r)return!1;let n=s.copper,a=this.uploadOpenings(n,e,r);return Object.assign(s.foot,a),s.foot.bindGroup=this.deferBindGroups?null:this.bindGroup(s.foot),s.stepLoaded=!0,s.stepPending=!1,this.detailSteps.set(e,r),this.lastWallUseAt=performance.now(),this.renderer.invalidate?.(),!0}ensureMaskStep(e,s){if(!s?.foot)return!1;if(this.lastWallUseAt=performance.now(),s.stepLoaded)return!0;let r=s.copper;if(!r)return!1;let n=e.step||this.detailSteps.get(e);return n?this.applyMaskStep(e,s,n):s.stepPending?!1:typeof this.onRequestStep=="function"?(s.stepPending=!0,this.onRequestStep(e,r).then(a=>{a&&this.twins?.get(e)===s?this.applyMaskStep(e,s,a):s.stepPending=!1},()=>{s.stepPending=!1}),!1):!r.lowered||!e.lowered?!1:this.applyMaskStep(e,s,sn(r.lowered,e.lowered))}evictDetailBuffers(){let e=0;for(let s of this.slices)if(s.wallsLoaded&&s.lowered){let r=this._edgeTag(s.lowered);this.held.has(r)&&(this.geometry.release(r),this.held.delete(r)),s.edges=this.emptyEdges,s.cuts=this.emptyCuts,s.regionEdges=0,s.skirtEdges=0,s.regionTiles=null,s.skirtTiles=null,s.wallsLoaded=!1,s.bindGroup=this.bindGroup(s),e+=1}this.detailWalls.clear();for(let[s,r]of this.twins||[]){if(!r.stepLoaded||!r.copper)continue;let n=this.detailSteps.get(s)||s.step;n&&this.held.has(n)&&(this.geometry.release(n),this.held.delete(n)),r.foot.shapes=r.copper.shapes,r.foot.edges=this.emptyEdges,r.foot.cuts=this.emptyCuts,r.foot.regionEdges=0,r.foot.skirtEdges=0,r.foot.regionTiles=null,r.foot.skirtTiles=null,r.foot.subtractShapeTiles=r.copper.subtractShapeTiles,r.foot.addShapeTiles=r.copper.addShapeTiles,r.foot.bindGroup=this.bindGroup(r.foot),r.stepLoaded=!1,r.stepPending=!1,e+=1}return this.detailSteps.clear(),e&&this.renderer.invalidate?.(),e}uploadOpenings(e,s,r=null){let n=r||sn(e.lowered,s.lowered);return this.hold(n,()=>({...this.uploadEdges(n,`${e.key}-step`),shapes:this.buffer(n.shapes,GPUBufferUsage.STORAGE,`analytic-step-shapes-${e.key}`),subtractShapeTiles:null,addShapeTiles:null}))}hold(e,s,r="fill"){let n=r==="fill"?e:this._edgeTag(e);return this.held.has(n)?this.geometry.entries.get(n).uploaded:(this.held.add(n),this.geometry.take(n,s))}_edgeTag(e){let s=di.get(e);return s||(s={kind:"edges",source:e},di.set(e,s)),s}uploadSlice(e){let{lowered:s}=e,r=e.role===void 0||e.role==="copper",n=GPUBufferUsage.STORAGE,a=this.hold(s,()=>{let c=[],l=s.fanVertices,d=!1;for(let w=0;w<s.batches.length;w+=5){let[v,x,T,S,A]=s.batches.subarray(w,w+5),N=null;l.length&&T>=Fp&&T%3===0&&(d||(l=new Float32Array(s.fanVertices),d=!0),N=Ak(s.fanVertices,l,x,T)),c.push({subtract:v===1,firstVertex:x,vertexCount:T,firstCover:S,coverCount:A,tiles:N})}let f=s.shapes.length/20,p=s.subtractShapes||0,y=f-p,b=s.shapes,u=null,g=null,h=null,m=null;return(p>=on||y>=on)&&(b=new Uint32Array(s.shapes),p>=on&&(h=new Uint32Array(p),u=Cp(s.shapes,b,0,p,h),u||(h=null)),y>=on&&(m=new Uint32Array(y),g=Cp(s.shapes,b,p,y,m),g||(m=null))),{shapes:this.buffer(b,n,`analytic-shapes-${e.key}`),subtractShapeTiles:u,addShapeTiles:g,covers:this.buffer(s.covers,n,`analytic-covers-${e.key}`),fans:l.length?this.buffer(l,GPUBufferUsage.VERTEX,`analytic-fans-${e.key}`):null,batches:c,subMap:h,addMap:m,addCount:y}}),i={edges:this.emptyEdges,cuts:this.emptyCuts,regionEdges:0,skirtEdges:0,regionTiles:null,skirtTiles:null,wallsLoaded:!1};r&&!this.deferWalls&&(i={...this.hold(s,()=>this.uploadEdges(s,e.key,{subMap:a.subMap,addMap:a.addMap,addCount:a.addCount}),"edges"),wallsLoaded:!0});let o={...e,...a,...i,uniform:this.device.createBuffer({label:`analytic-slice-${e.key}`,size:256,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),shapeCount:s.shapes.length/20,subtractShapes:s.subtractShapes,field:null};return o.bindGroup=this.deferBindGroups?null:this.bindGroup(o),o}uploadEdges(e,s,{subMap:r=null,addMap:n=null,addCount:a=0}={}){let{edgeWords:i,cutWords:o,regionEdges:c,skirtEdges:l}=Kc(e),d=i,f=null,p=null;if((c>=an||l>=an||!!(n&&l>0))&&(d=new Uint32Array(i),c>=an&&(f=Np(i,d,0,c)),l>=an&&(p=Np(i,d,c,l)),n&&l>0))for(let u=c;u<c+l;u+=1){let g=d[u*7+4];if(g&1073741824){let h=g&-1073741825;h<n.length&&(d[u*7+4]=(1073741824|n[h])>>>0)}}let b=o;if((r||n)&&o.length>0){let u=e.shapeCuts?e.shapeCuts.length:a>0&&o.length>=a*2&&o[0]>=a*2?a*2:0;if(n&&u===a*2||r&&o.length>u){if(b=new Uint32Array(o),n&&u===a*2)for(let g=0;g<a;g+=1){let h=n[g];b[h*2]=o[g*2],b[h*2+1]=o[g*2+1]}if(r)for(let g=u;g<b.length;g+=1){let h=o[g];h<r.length&&(b[g]=r[h])}}}return{edges:this.buffer(d,GPUBufferUsage.STORAGE,`analytic-edges-${s}`),regionEdges:c,skirtEdges:l,regionTiles:f,skirtTiles:p,cuts:this.buffer(b,GPUBufferUsage.STORAGE,`analytic-cuts-${s}`)}}bindGroup(e){return this.device.createBindGroup({layout:this.layout,entries:[{binding:0,resource:{buffer:this.globals()}},{binding:1,resource:{buffer:e.uniform}},{binding:2,resource:{buffer:e.shapes}},{binding:3,resource:{buffer:e.covers}},{binding:4,resource:{buffer:this.valuesBuffer}},{binding:5,resource:(e.field?.texture||this.emptyField).createView()},{binding:6,resource:{buffer:this.netsBuffer}},{binding:7,resource:{buffer:this.renderer.netMaskBuffer}},{binding:8,resource:{buffer:e.edges}},{binding:9,resource:{buffer:e.cuts}},{binding:10,resource:{buffer:this.palette}},{binding:11,resource:(this.boardClip?.texture||this.emptyClip).createView()}]})}setBoardClipMask(e){if(!e)return this.setBoardClip(null),null;let{data:s,width:r,height:n}=Ik(e),a=[e.originMm[0]-e.pitchMm,e.originMm[1]-e.pitchMm],i=Math.ceil(r/256)*256,o=i===r?s:new Uint8Array(i*n);if(o!==s)for(let l=0;l<n;l+=1)o.set(s.subarray(l*r,(l+1)*r),l*i);let c=this.device.createTexture({label:"analytic-clip",size:[r,n],format:"r8uint",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});return this.device.queue.writeTexture({texture:c},o,{bytesPerRow:i},[r,n]),this.setBoardClip({texture:c,originMm:a,pitchMm:e.pitchMm,width:r,height:n}),this.boardClip}innerNeeded(e,s=null){if(!this.hasInnerSlices)return!1;if(e?.compareMode||e?.xray||e&&e.showBoard===!1||this.renderer?.innerCopperMode&&this.renderer.innerCopperMode!=="none"||this.separated)return!0;if(s&&s.size&&this.outerLayerIds?.size){let r=!1,n=!1;for(let a of s)this.outerLayerIds.has(a)?r=!0:n=!0;if(n&&!r)return!0}return!1}ensureInnerSlices(){return this.hasInnerSlices?(this.lastInnerUseAt=performance.now(),this.innerLoaded?!0:(this.innerPending||typeof this.onRequestInnerSlices!="function"||(this.innerPending=!0,Promise.resolve(this.onRequestInnerSlices()).then(e=>{this.destroyed||(Array.isArray(e)?this.attachInnerSlices(e):e?.slices?(this.attachInnerSlices(e.slices),e.walls&&this.setWalls(e.walls)):this.innerPending=!1)},()=>{this.innerPending=!1})),!1)):!1}attachInnerSlices(e){if(this.innerLoaded)return this.innerPending=!1,0;let s=[];for(let r of e||[]){let n=this.uploadSlice({...r,tier:1});if(n.role==="dielectric"&&n.lowered){er.has(n.lowered)||er.set(n.lowered,Vc(n.lowered));let a=er.get(n.lowered);a&&(n.plain=this.uploadSlice({...n,lowered:a,plain:null,tier:1}))}this.slices.push(n),s.push(n)}this.slices.sort((r,n)=>(r.planIndex??0)-(n.planIndex??0)),this.refreshPairedSlabs();for(let r of this.onTopTwins?.values()||[])r.uniform.destroy();return this.onTopTwins=null,this.litIndex=null,this.innerLoaded=!0,this.innerPending=!1,this.lastInnerUseAt=performance.now(),this.renderer.invalidate?.(),s.length}evictInnerSlices(){if(!this.hasInnerSlices||!this.innerLoaded||this.innerPending)return 0;let e=[],s=[];for(let a of this.slices)a.tier===1?s.push(a):e.push(a);if(!s.length)return 0;let r=new Set;for(let a of e){if(a.lowered){r.add(a.lowered);let i=di.get(a.lowered);i&&r.add(i)}a.plain?.lowered&&r.add(a.plain.lowered)}let n=new Set;for(let a of s){if(a.uniform.destroy(),a.plain?.uniform?.destroy(),a.lowered){n.add(a.lowered),this.detailWalls?.delete(a.lowered);let i=di.get(a.lowered);i&&n.add(i)}a.plain?.lowered&&n.add(a.plain.lowered)}for(let a of n)!r.has(a)&&this.held.has(a)&&(this.geometry.release(a),this.held.delete(a));for(let a of this.onTopTwins?.values()||[])a.uniform.destroy();return this.onTopTwins=null,this.slices=e,this.refreshPairedSlabs(),this.litIndex=null,this.innerLoaded=!1,this.renderer.invalidate?.(),s.length}setBoardClip(e){if(this.boardClip&&this.boardClip!==e&&this.boardClip.texture.destroy(),this.boardClip=e,!this.deferBindGroups){for(let s of this.slices)s.bindGroup=this.bindGroup(s),s.plain&&(s.plain.bindGroup=this.bindGroup(s.plain));this.renderer.invalidate?.()}}coversLayer(e){return this.slices.some(s=>s.role!==void 0?s.role==="copper"&&s.layerId===Number(e):s.layerId===Number(e))}coversRole(e){let s={substrate:"dielectric",soldermask:"mask",silkscreen:"silk",paste:"paste"}[e];return!!s&&this.slices.some(r=>r.role===s)}setOperationValues(e,s){this.clearOverlay(),this.valuesBuffer=this.buffer(Hc(e),GPUBufferUsage.STORAGE,"analytic-values"),this.overlay={mode:1,range:s},this.rebind()}setFieldRasters(e,s,r=null){this.clearOverlay(!1),r&&(this.valuesBuffer=this.buffer(Hc(r),GPUBufferUsage.STORAGE,"analytic-values"));for(let n of this.slices){let a=e.get(n.key);if(!a)continue;let i=this.fieldCache.texture(a,()=>this.fieldTexture(a.width,a.height,Hc(a.values)));n.field={...a,texture:i}}this.fieldCache.trim(),this.overlay={mode:2,range:s},this.rebind()}clearOverlay(e=!0){this.valuesBuffer!==this.emptyValues&&this.valuesBuffer.destroy(),this.valuesBuffer=this.emptyValues;for(let s of this.slices)s.field=null;this.overlay={mode:0,range:[0,1]},e&&this.rebind()}setOperationNets(e){this.operationNets=e,this.litIndex=null,this.netsBuffer.destroy(),this.netsBuffer=this.buffer(e.length?e:new Uint32Array(1),GPUBufferUsage.STORAGE,"analytic-nets"),this.deferBindGroups||this.rebind()}rebind(){for(let e of this.onTopTwins?.values()||[])e.uniform.destroy();this.onTopTwins=null,this.boundNetMask=this.renderer.netMaskBuffer;for(let e of this.slices)e.bindGroup=this.bindGroup(e),e.plain&&(e.plain.bindGroup=this.bindGroup(e.plain));for(let e of this.twins?.values()||[])e.low&&(e.low.bindGroup=this.bindGroup(e.low)),e.foot&&(e.foot.bindGroup=this.bindGroup(e.foot));this.barrels&&(this.barrels.bindGroup=this.barrelBindGroup()),this.walls&&(this.walls.bindGroup=this.wallBindGroup()),this.renderer.invalidate?.()}writeSlice(e,s,r=null){let n=this.uniformF32||(this.uniformF32=new Float32Array(this.uniformScratch)),a=this.uniformU32||(this.uniformU32=new Uint32Array(this.uniformScratch));n.fill(0);let i=r?.color||e.color;n[0]=i[0],n[1]=i[1],n[2]=i[2],n[3]=i.length>3?i[3]:1;let o=e.offsetLayers,c=o?o[0]:e.layerId,l=o?o[1]:e.layerId;n[4]=e.z+.5*((s?.[c]||0)+(s?.[l]||0));let d=this.context?.flat?.get(e.layerId);d&&(n[4]=e.z-d.z,n[44]=d.offset[0]||0,n[45]=d.offset[1]||0);let f=e.role===void 0||e.role==="copper";a[5]=f?this.overlay.mode:0;let y=(this.context||{}).isolateNet||!e.outer&&this.renderer.innerCopperMode==="lit";a[7]=f?2|(y?1:0):0;let b=f?e.field:null;if(a[6]=b?1:0,b){n[8]=b.originMm[0],n[9]=b.originMm[1];let h=b.pitchMm,m=Array.isArray(h);n[10]=m?h[0]:h,n[11]=m?h[1]:h,a[12]=b.width,a[13]=b.height}n[16]=this.overlay.range[0],n[17]=this.overlay.range[1];let u=e.bounds;if(n[20]=u[0],n[21]=u[1],n[22]=u[2],n[23]=u[3],n[24]=r?.metallic??0,n[25]=r?.roughness??.72,n[26]=e.faceDown??e.bottom?-1:1,n[27]=f?1:0,e.zTop!==void 0){let h=n[4]-e.z;n[28]=e.zBottom+h,n[29]=e.zTop+h}a[30]=e.subtractShapes||0,n[31]=e.dilate||0,this.eye&&(n[32]=this.eye[0],n[33]=this.eye[1],n[34]=this.eye[2],n[35]=this.eye[3]);let g=e.role!=="dielectric"?this.boardClip:null;g&&(n[36]=g.originMm[0],n[37]=g.originMm[1],n[38]=g.pitchMm,n[39]=g.pitchMm,a[40]=g.width,a[41]=g.height,a[42]=1),this.device.queue.writeBuffer(e.uniform,0,this.uniformScratch)}copperLooks(){let e=new Map;for(let s of this.renderer.entries||[]){let r=Number(s.layerId);if(s.kind!=="copper"||e.has(r))continue;let n=s.color||s.material?.baseColor;e.set(r,{color:n&&n.length<4?[...n,1]:n,metallic:s.material?.metallic||0,roughness:s.material?.roughness??.72})}for(let[s,r]of this.renderer.copperColors||[])e.has(s)||e.set(s,{color:r.length<4?[...r,1]:r,metallic:0,roughness:.72});return e}boardLooks(){let e={};for(let s of this.renderer.entries||[]){if(s.kind!=="board"||e[s.boardRole])continue;let r=s.color||s.material?.baseColor;e[s.boardRole]={color:r&&r.length<4?[...r,1]:r,metallic:s.material?.metallic||0,roughness:s.material?.roughness??.72}}return vk(e,this.renderer.stackupLooks)}laminateColor(){return this.slices.find(e=>e.role==="dielectric"&&e.color)?.color||null}lookFor(e,s,r,n){if(e.role===void 0||e.role==="copper"){let c=s.get(e.layerId);if(!n.xray||!c)return c;let l=Math.max(1,this.xrayFaces||1);return{...c,metallic:0,color:[...pk,n.quiet?gk:1-(1-(n.haze??bk))**(1/l)]}}let a=n.boardOpacity??1,i=(c,l)=>{let d=r[c];if(!d)return null;let f=d.color||[1,1,1,1];return{...d,color:[f[0],f[1],f[2],l(Number.isFinite(f[3])?f[3]:1)]}};if(e.role==="dielectric"){let c=a*(.15+.85*(n.assemblyOpacity??1));return e.color?{...r.substrate||{metallic:0,roughness:.72},color:[...e.color.slice(0,3),c]}:i("substrate",()=>c)}let o=n.assemblyOpacity??1;return e.role==="mask"?i("soldermask",c=>Math.min(c,.72)*a*o):e.role==="silk"?i("silkscreen",c=>Math.min(c,.92)*a*o):i("paste",c=>c)}slabBackFace(e,s){if(!e.pairedSlab||!this.eye)return!1;let[,,r,n]=this.eye;if(n){let a=r/n,i=e.offsetLayers,o=i?i[0]:e.layerId,c=i?i[1]:e.layerId,l=.5*((s?.[o]||0)+(s?.[c]||0));return e.faceDown?a>e.zTop+l:a<e.zBottom+l}return e.faceDown?r<-1e-6:r>1e-6}encodeInto(e,s,r,n=!1,a={}){this.context=a,this.renderer.netMaskBuffer!==this.boundNetMask&&this.rebind();let i=this.copperLooks(),o=this.boardLooks();this._frameCopperLooks=i,this._frameBoardLooks=o,a.matrix&&this.writeView(a.matrix,s,a),!n&&this.innerNeeded(a,r)&&this.ensureInnerSlices();let c=this.activeSet(),l=n?this.pipelines.pick:c.color,f=this.boardShown(a)&&(a.boardOpacity??1)>=.999,p=0;n||this.drawnLayers.fill(0);let y=this.slices;if(!n&&!a.flat&&this.eye){let[,,g,h]=this.eye;(h?g<0:g>0)&&(y=[...this.slices].reverse())}let b=!n&&!a.flat?new Set:null,u=n&&a.quiet?new Set(this.copperBackToFront(r,{oneFace:!0}).slice(-1)):null;for(let g of y){let h=g.role===void 0||g.role==="copper";if((h?r&&!r.has(g.layerId):n||g.role!=="dielectric"||!f)||h&&a.xray&&!n||a.onlySlices&&!a.onlySlices.has(g)||u&&!u.has(g)||h&&!g.outer&&g.role!==void 0&&this.renderer.innerCopperMode==="none"||g.role==="dielectric"&&!g.skin&&this.renderer.innerCopperMode!=="all"||this.behindBoard(g,a)||!n&&!a.flat&&!a.onlySlices&&h&&this.slabBackFace(g,s))continue;let m=!n&&!a.flat&&(g.walls||h&&g.pairedSlab)&&(!b||!b.has(g.layerId));this.encodeSlice(e,l,g,"opaque",s,this.lookFor(g,i,o,a),m),m&&b&&b.add(g.layerId),!n&&h&&(g.face===(g.bottom?"bottom":"top")||g.pairedSlab)&&(this.drawnLayers[g.layerId]=1),p+=1}return f&&!n&&(p+=this.encodeWalls(e,!1)),this.stencil&&e.setStencilReference(1),p}encodeBodyPick(e,s,r){this.context=r,this.renderer.netMaskBuffer!==this.boundNetMask&&this.rebind(),this.writeView(r.matrix,s,r);let[n,a]=[this.copperLooks(),this.boardLooks()];for(let i of this.slices)i.role!=="dielectric"||!i.skin||this.behindBoard(i,r)||this.encodeSlice(e,this.pipelines.pick,i,"opaque",s,this.lookFor(i,n,a,r),!1);this.stencil&&e.setStencilReference(1)}layerZ(e){let s=this.slices.filter(r=>(r.role===void 0||r.role==="copper")&&r.layerId===e).map(r=>r.z);return s.length?(Math.min(...s)+Math.max(...s))/2:null}boardShown(e){return(e.showBoard??!0)&&!e.panelLayer}behindBoard(e,s){if(!this.skin||!this.eye||this.renderer.innerCopperMode==="all"||!this.boardShown(s)||(s.boardOpacity??1)<.999)return!1;let[,,r,n]=this.eye,a=n?r>this.skin.top:r<0,i=n?r<this.skin.bottom:r>0;return e.faceDown?a:i}encodeBlended(e,s,r,n={}){if(!this.stencil)return 0;this.context=n;let a=n===this._lastViewContext&&this._frameCopperLooks?this._frameCopperLooks:this.copperLooks(),i=n===this._lastViewContext&&this._frameBoardLooks?this._frameBoardLooks:this.boardLooks(),o=this.boardShown(n),c=o&&(n.boardOpacity??1)<.999,l=0,d=n.xray?this.faintPipelines():this.activeSet().color,f=(u,g)=>{this.behindBoard(u,n)||(this.encodeSlice(e,d,u,g,s,this.lookFor(u,a,i,n)),l+=1)};this.innerNeeded(n,r)&&this.ensureInnerSlices();for(let u of this.slices)c&&u.role==="dielectric"&&(!n.xray||u.skin)&&f(u,"blend");if(c&&(l+=this.encodeWalls(e,!0)),n.xray){let u=this.copperBackToFront(r,{oneFace:!0}).slice(n.quiet?-1:-(n.faintFaces??1/0));this.xrayFaces=u.length;for(let g of u)f(g,"blend");return e.setStencilReference(1),l}let p=o&&(n.assemblyOpacity??1)>.01,y=u=>!wk(n.hiddenBoardLayers,u),b=new Set;for(let u of this.slices){if(u.role!=="mask"||!p||!y(u)||this.behindBoard(u,n))continue;let g=this.twins.get(u);if(!g?.foot||n.interactive){f(u,"mask");continue}let h=this.slices.filter(m=>m.role==="silk"&&m.faceDown===u.faceDown&&y(m)&&!this.behindBoard(m,n));for(let m of h)b.add(m);l+=this.encodeConformal(e,u,g,h,s,m=>this.lookFor(m,a,i,n))}for(let u of this.slices)u.role==="paste"&&y(u)&&!n.hidePaste&&!n.panelLayer&&(!r||r.has(u.offsetLayers?.[0]))&&f(u,"blend");for(let u of this.slices)u.role==="silk"&&p&&y(u)&&!b.has(u)&&f(u,"blend");return e.setStencilReference(1),l}copperBackToFront(e,{oneFace:s=!1,only:r=null}={}){let n=this.slices.filter(d=>(d.role===void 0||d.role==="copper")&&(!e||e.has(d.layerId))&&!(!d.outer&&d.role!==void 0&&this.renderer.innerCopperMode==="none")),[,,a,i]=this.eye||[0,0,1,1],o=n.length?n.reduce((d,f)=>d+f.z,0)/n.length:0,c=i?a>o:a<0,l=c?"top":"bottom";return n.filter(d=>(!s||!d.face||d.face===l||!n.some(f=>f!==d&&f.layerId===d.layerId&&f.face===l))&&(!r||r.has(d))).sort((d,f)=>c?d.z-f.z:f.z-d.z)}netIndex(){if(this.litIndex)return this.litIndex;let e=new Map,s=new Map,r=this.operationNets||[],n=(a,i,o,c,l,d)=>{if(!a)return;let f=e.get(a);f||e.set(a,f=new Set),f.add(i);let p=s.get(a);p?(p[0]=Math.min(p[0],o,l),p[1]=Math.min(p[1],c,d),p[2]=Math.max(p[2],o,l),p[3]=Math.max(p[3],c,d)):s.set(a,[Math.min(o,l),Math.min(c,d),Math.max(o,l),Math.max(c,d)])};for(let a of this.slices){if(!(a.role===void 0||a.role==="copper")||!a.lowered)continue;let{shapes:i,covers:o}=a.lowered,c=new Uint32Array(i.buffer,i.byteOffset,i.byteLength/4),l=new Float32Array(i.buffer,i.byteOffset,i.byteLength/4);for(let p=0;p+20<=c.length;p+=20){let y=r[c[p+1]]||0;if(!y)continue;let[b,u,g,h,m,w,v,x,T,S]=[l[p+4],l[p+5],l[p+6],l[p+7],l[p+8],l[p+9],l[p+10],l[p+11],l[p+12],l[p+13]],A=[b*v+u*x,b*T+u*x,b*v+u*S,b*T+u*S],N=[g*v+h*x,g*T+h*x,g*v+h*S,g*T+h*S];n(y,a,Math.min(...A)+m,Math.min(...N)+w,Math.max(...A)+m,Math.max(...N)+w)}let d=new Uint32Array(o.buffer,o.byteOffset,o.byteLength/4),f=new Float32Array(o.buffer,o.byteOffset,o.byteLength/4);for(let p=0;p+6<=d.length;p+=6)n(r[d[p]]||0,a,f[p+2],f[p+3],f[p+4],f[p+5])}return this.litIndex={slices:e,extents:s},this.litIndex}litFacingSlices(e,s=null){return new Set(this.copperBackToFront(s,{oneFace:!0,only:this.litSlices(e)}))}litSlices(e){e?.size&&this.hasInnerSlices&&!this.innerLoaded&&this.ensureInnerSlices();let{slices:s}=this.netIndex(),r=new Set;for(let n of e)for(let a of s.get(n)||[])r.add(a);return r}litExtent(e,s){e?.size&&this.hasInnerSlices&&!this.innerLoaded&&this.ensureInnerSlices();let{extents:r}=this.netIndex(),n=null;for(let o of e){let c=r.get(o);c&&(n=n?[Math.min(n[0],c[0]),Math.min(n[1],c[1]),Math.max(n[2],c[2]),Math.max(n[3],c[3])]:[...c])}if(!n)return null;let a=1/0,i=-1/0;for(let o of this.litSlices(e)){let[c,l]=o.offsetLayers||[o.layerId,o.layerId],d=.5*((s?.[c]||0)+(s?.[l]||0));a=Math.min(a,(o.zBottom??o.z)+d),i=Math.max(i,(o.zTop??o.z)+d)}return[n[0]/1e3,-n[3]/1e3,a,n[2]/1e3,-n[1]/1e3,i]}encodeNetOnTop(e,s,r,n={}){if(!this.stencil)return 0;this.context={...n,isolateNet:!0};let a=this.activeSet().color,i=this.copperLooks(),o=0;for(let c of this.copperBackToFront(r,{oneFace:!0,only:n.litNets?this.litSlices(n.litNets):null})){let l=this.onTopTwin(this.drawnSlice(c)),d=i.get(c.layerId),f=this.sliceRect(l,s);f!==null&&(f&&e.setScissorRect(f.x,f.y,f.width,f.height),this.writeSlice(l,s,d),e.setBindGroup(0,l.bindGroup),this.encodeStencilled(e,a,l,"blend",s,!this.context?.flat),f&&e.setScissorRect(this.viewport.x,this.viewport.y,this.viewport.width,this.viewport.height),o+=1)}return e.setStencilReference(1),this.context=n,o}faintPipelines(e=this.renderer?.activeSampleCount||this.samples){let s=this.faintBySamples.get(e);if(!s){let r=new Set(["shapeMask","fan","coverSubtract","shapeBlend","coverBlend","coverClear","clear"]),n=fi(qc(this.renderer,e),this.renderer.format,!1,a=>a);s={};for(let[a,i]of Object.entries(n))r.has(a)&&(s[a]=this.device.createRenderPipeline({...i,label:`${i.label}-faint`,depthStencil:{...i.depthStencil,depthWriteEnabled:!1}}));this.faintBySamples.set(e,s)}return s}onTopTwin(e){this.onTopTwins||=new Map;let s=this.onTopTwins.get(e);return s||(s={...e,uniform:this.device.createBuffer({label:`analytic-on-top-${e.key}`,size:256,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),field:null},s.bindGroup=this.bindGroup(s),this.onTopTwins.set(e,s)),s}encodeSlice(e,s,r,n,a,i,o=r.walls){let c=this.drawnSlice(r),l=s===this.pipelines.pick?void 0:this.sliceRect(c,a);l!==null&&(l&&e.setScissorRect(l.x,l.y,l.width,l.height),this.encodeSliceIn(e,s,c,n,a,i,o),l&&e.setScissorRect(this.viewport.x,this.viewport.y,this.viewport.width,this.viewport.height))}sliceRect(e,s){let r=this.viewport,n=this.viewMatrix;if(!r||!n||!e.bounds||this.context?.flat)return;let a=e.offsetLayers,i=a?a[0]:e.layerId,o=a?a[1]:e.layerId,c=.5*((s?.[i]||0)+(s?.[o]||0)),l=e.z+c,d=(e.zBottom??e.z)+c,f=(e.zTop??e.z)+c,p=(e.zLow??e.z)+c,y=Math.min(l,d,f,p),b=Math.max(l,d,f,p),u=e.bounds,g=u[0]*.001,h=u[2]*.001,m=-u[1]*.001,w=-u[3]*.001,v=n[0],x=n[1],T=n[3],S=n[4],A=n[5],N=n[7],R=n[8],_=n[9],C=n[11],I=n[12],B=n[13],P=n[15],F=r.x,V=r.y,W=.5*r.width,G=.5*r.height,Z=1/0,ne=1/0,Y=-1/0,ee=-1/0;for(let Q=0;Q<8;Q+=1){let O=Q&1?h:g,j=Q&2?w:m,H=Q&4?b:y,te=T*O+N*j+C*H+P;if(!(te>1e-9))return;let pe=1/te,be=F+((v*O+S*j+R*H+I)*pe+1)*W,ue=V+(1-(x*O+A*j+_*H+B)*pe)*G;be<Z&&(Z=be),be>Y&&(Y=be),ue<ne&&(ne=ue),ue>ee&&(ee=ue)}let ie=Math.max(F,Math.floor(Z-ai)),he=Math.max(V,Math.floor(ne-ai)),le=Math.min(F+r.width,Math.ceil(Y+ai)),oe=Math.min(V+r.height,Math.ceil(ee+ai));return le<=ie||oe<=he?null:{x:ie,y:he,width:le-ie,height:oe-he}}encodeSliceIn(e,s,r,n,a,i,o=r.walls){this.writeSlice(r,a,i),e.setBindGroup(0,r.bindGroup);let c=s!==this.pipelines.pick&&!this.context?.flat;this.stencil?this.encodeStencilled(e,s,r,n,a,c):this.encodeAddsOnly(e,s,r),n==="opaque"&&o&&this.encodeSlabWalls(e,s,r,a)}drawWallTiles(e,s,r,n,a,i,o,c){let l=this._frustumPlanes,d=o-i;if(!r||!l){if(c>0&&this.wallPixels(d)<c)return;e.draw(s,a,0,n);return}let f=this.viewMatrix,p=this.renderer.canvas,y=this.eye,b=-1,u=0;for(let g=0;g<r.length;g+=1){let h=r[g];li(l,h.x0,h.y0,i,h.x1,h.y1,o)||c>0&&Rp(f,p,y,h.x0,h.y0,i,h.x1,h.y1,o,d)<c||(b>=0&&b+u===h.first?u+=h.count:(u>0&&e.draw(s,u,0,b),b=h.first,u=h.count))}u>0&&e.draw(s,u,0,b)}wallPixels(e){let s=this.viewMatrix,r=this.renderer.canvas;if(!s||!this.extent||!r)return 1/0;if(this._wallPixelsMatrix===s&&this._wallPixelsCache?.has(e))return this._wallPixelsCache.get(e);let[n,a]=this.extent,i=Rp(s,r,this.eye,n[0],n[1],n[2],a[0],a[1],a[2],e);return this._wallPixelsCache&&(this._wallPixelsMatrix!==s&&(this._wallPixelsMatrix=s,this._wallPixelsCache.clear()),this._wallPixelsCache.set(e,i)),i}wallMinPixels(e="region"){let s=this.renderer?.canvas,r=s?.clientHeight>0?Math.max(1,s.height/s.clientHeight):1;return this.context?.interactive?e==="skirt"?Math.max(nn,2.5*r):Math.max(nn,1.5*r):e==="skirt"?r>1?Math.max(nn,.85*r):nn:nn*r}encodeSlabWalls(e,s,r,n=null){let a=r.offsetLayers,i=a?a[0]:r.layerId,o=a?a[1]:r.layerId,c=.5*((n?.[i]||0)+(n?.[o]||0)),l=(r.zBottom??r.z)+c,d=(r.zTop??r.z)+c,f=d-l,p=this.wallMinPixels("region"),y=this.wallMinPixels("skirt"),b=Math.min(p,y),u=this.wallPixels(f);if(r.wallsLoaded===!1){if(u<b*.65||!this.ensureSliceWalls(r))return;e.setBindGroup(0,r.bindGroup)}!r.regionTiles&&!r.skirtTiles&&u<b||(this.lastWallUseAt=performance.now(),this.stencil&&e.setStencilReference(0),r.regionEdges&&Number.isFinite(p)&&(e.setPipeline(s.regionWall),this.drawWallTiles(e,6,r.regionTiles,0,r.regionEdges,l,d,p)),r.skirtEdges&&Number.isFinite(y)&&(e.setPipeline(s.skirt),this.drawWallTiles(e,12,r.skirtTiles,r.regionEdges,r.skirtEdges,l,d,y)))}encodeAddsOnly(e,s,r){let n=r.shapeCount-r.subtractShapes;n&&(e.setPipeline(s.shapeAdd),e.draw(6,n,0,r.subtractShapes))}encodeStencilled(e,s,r,n="opaque",a=null,i=!1){let o=(c,l=ya[c].reference)=>{e.setPipeline(s[c]),e.setStencilReference(l)};this.encodeFill(e,r,o,n,a,i),n==="mask"&&(o("tintCovered"),e.draw(6),o("tintPlain"),e.draw(6)),o("clear"),e.draw(6)}drawShapeTiles(e,s,r,n,a,i){if(!s||!i){e.draw(6,n,0,r);return}let o=-1,c=0;for(let l=0;l<s.length;l+=1){let d=s[l];li(i,d.x0,d.y0,a,d.x1,d.y1,a)||(o>=0&&o+c===d.first?c+=d.count:(c>0&&e.draw(6,c,0,o),o=d.first,c=d.count))}c>0&&e.draw(6,c,0,o)}encodeFill(e,s,r,n,a=null,i=!1){let o=n==="footprint",c=i?this._frustumPlanes:null,l=s.z||0;if(c&&a){let f=s.offsetLayers,p=f?f[0]:s.layerId,y=f?f[1]:s.layerId;l+=.5*((a[p]||0)+(a[y]||0))}s.subtractShapes&&!o&&(r("shapeMask"),this.drawShapeTiles(e,s.subtractShapeTiles,0,s.subtractShapes,l,c)),o||this.encodeBatches(e,s,!0,r,n,a,i);let d=s.shapeCount-s.subtractShapes;d&&(n==="opaque"?r("shapeAdd",s.mark?33:32):r({mask:"shapeLay",blend:"shapeBlend",footprint:"footShape",onFoot:"shapeOnFoot",offFoot:"shapeOffFoot"}[n]),this.drawShapeTiles(e,s.addShapeTiles,s.subtractShapes,d,l,c)),this.encodeBatches(e,s,!1,r,n,a,i)}encodeConformal(e,s,{low:r,foot:n},a,i,o){let c=[s,r,n,...a,...a.map(f=>this.twins.get(f)?.low).filter(Boolean)],l=_k(c.map(f=>this.sliceRect(f,i)));if(l===null)return 0;l&&e.setScissorRect(l.x,l.y,l.width,l.height);let d=this.encodeConformalIn(e,s,{low:r,foot:n},a,i,o);return l&&e.setScissorRect(this.viewport.x,this.viewport.y,this.viewport.width,this.viewport.height),d}encodeConformalIn(e,s,{low:r,foot:n},a,i,o){let c=this.activeSet().color,l=_=>ya[_==="step"||_==="regionStep"?"coat":_],d=(_,C=l(_).reference)=>{e.setPipeline(c[_]),e.setStencilReference(C)},f=(_,C)=>{this.writeSlice(_,i,C),e.setBindGroup(0,_.bindGroup)},p=o(s),y=!this.context?.flat;f(n,p),this.encodeFill(e,n,d,"footprint",i,y),f(s,p),this.encodeFill(e,s,d,"mask",i,y),d("tintHigh"),e.draw(6),e.setBindGroup(0,n.bindGroup);let b=n.offsetLayers,u=b?b[0]:n.layerId,g=b?b[1]:n.layerId,h=.5*((i?.[u]||0)+(i?.[g]||0)),m=(n.zBottom??n.z??0)+h,w=(n.zTop??n.z??0)+h,v=this.wallMinPixels("region"),x=this.wallMinPixels("skirt"),T=Math.min(v,x),S=this.twins.get(s),A=w-m,N=this.wallPixels(A),R=!S||S.stepLoaded!==!1;S&&S.stepLoaded===!1&&N>=T*.65&&(R=this.ensureMaskStep(s,S),R&&e.setBindGroup(0,n.bindGroup)),R&&n.regionEdges&&Number.isFinite(v)&&(d("regionStep"),this.drawWallTiles(e,6,n.regionTiles,0,n.regionEdges,m,w,n.regionTiles?v:0)),R&&n.skirtEdges&&Number.isFinite(x)&&(n.skirtTiles||N>=x)&&(d("step"),this.drawWallTiles(e,12,n.skirtTiles,n.regionEdges,n.skirtEdges,m,w,x)),e.setBindGroup(0,s.bindGroup),d("tintHighCopper"),e.draw(6),d("clearLay"),e.draw(6),f(r,p),this.encodeFill(e,r,d,"mask",i,y),d("tintLow"),e.draw(6),d("clearLay"),e.draw(6);for(let _ of a){let C=o(_);f(_,C),this.encodeFill(e,_,d,"onFoot",i,y),d("clear"),e.draw(6);let I=this.twins.get(_)?.low;I&&(f(I,C),this.encodeFill(e,I,d,"offFoot",i,y),d("clear"),e.draw(6))}return e.setBindGroup(0,s.bindGroup),d("clearFoot"),e.draw(6),e.setStencilReference(1),1+a.length}drawFanTiles(e,s,r,n){let a=s.tiles;if(!a||!n)return e.draw(s.vertexCount,1,s.firstVertex,0),s.vertexCount;let i=-1,o=0,c=0;for(let l=0;l<a.length;l+=1){let d=a[l];li(n,d.x0,d.y0,r,d.x1,d.y1,r)||(i>=0&&i+o===d.firstVertex?o+=d.vertexCount:(o>0&&(e.draw(o,1,i,0),c+=o),i=d.firstVertex,o=d.vertexCount))}return o>0&&(e.draw(o,1,i,0),c+=o),c}encodeBatches(e,s,r,n,a="opaque",i=null,o=!1){let c=s.batches.findLast(f=>!f.subtract),l=o?this._frustumPlanes:null,d=s.z||0;if(l&&i){let f=s.offsetLayers,p=f?f[0]:s.layerId,y=f?f[1]:s.layerId;d+=.5*((i[p]||0)+(i[y]||0))}for(let f of s.batches){if(f.subtract!==r||!s.fans||(n("fan"),e.setVertexBuffer(0,s.fans),this.drawFanTiles(e,f,d,l)===0&&f.tiles&&l))continue;!r&&a==="opaque"&&(s.mark||s.role==="dielectric")&&(n("coverMark",s.mark?65:64),e.draw(6,f.coverCount,0,f.firstCover));let y={opaque:"coverAdd",blend:"coverBlend",mask:"coverLay",footprint:"footCover",onFoot:"coverOnFoot",offFoot:"coverOffFoot"}[a];n(r?"coverSubtract":y),e.draw(6,f.coverCount,0,f.firstCover),!r&&(f!==c||a==="footprint")&&(n("coverClear"),e.draw(6,f.coverCount,0,f.firstCover))}}gpuMemoryBytes(){let e=this.valuesBuffer===this.emptyValues?0:this.valuesBuffer.size;e+=this.netsBuffer?.size||0,this.boardClip&&(e+=this.boardClip.width*this.boardClip.height),this.barrels&&(e+=this.barrels.count*wa),this.walls&&(e+=this.walls.count*kf);for(let s of this.slices)e+=s.uniform.size+(s.plain?.uniform.size||0);for(let s of this.held)e+=this.geometry.bytes(s);return e+this.fieldCache.bytes()}stats(){return{slices:this.slices.map(e=>({key:e.key,role:e.role||"copper",face:e.face,layerId:e.layerId,z:e.z,shapes:e.shapeCount,subtractShapes:e.subtractShapes,regionBatches:e.batches.length,fanVertices:e.lowered.fanVertices.length/2,covers:e.lowered.covers.length/6,approximations:e.lowered.stats})),overlay:this.overlay.mode,barrels:this.barrels?{count:this.barrels.count,skipped:this.barrels.skipped}:null,walls:this.walls?.count||0,gpuMemoryBytes:this.gpuMemoryBytes(),degraded:!this.stencil}}makePlainSlabs(){for(let e of this.slices){if(e.role!=="dielectric"||!e.lowered)continue;er.has(e.lowered)||er.set(e.lowered,Vc(e.lowered));let s=er.get(e.lowered);s&&(e.plain=this.uploadSlice({...e,lowered:s,plain:null}))}}drawnSlice(e){return this.separated&&e.plain?e.plain:e}releaseSlices(){for(let e of this.onTopTwins?.values()||[])e.uniform.destroy();this.onTopTwins=null;for(let e of this.twins?.values()||[])e.low?.uniform?.destroy(),e.foot?.uniform?.destroy();this.twins=new Map;for(let e of this.slices)e.uniform.destroy(),e.plain?.uniform.destroy();for(let e of this.held)this.geometry.release(e);this.held.clear(),this.detailWalls?.clear(),this.detailSteps?.clear(),this.fieldCache?.clear(),this.slices=[],this.innerLoaded=!this.hasInnerSlices,this.innerPending=!1}destroy(){this.destroyed=!0,this.releaseSlices(),this.barrels?.buffer.destroy(),this.walls?.buffer.destroy(),this.arrows?.buffer.destroy(),this.drawnLayersBuffer?.destroy(),this.palette?.destroy(),this.netsBuffer?.destroy(),this.barrelView?.destroy(),this.layerOffsets?.destroy(),this.valuesBuffer&&this.valuesBuffer!==this.emptyValues&&this.valuesBuffer.destroy(),this.emptyValues?.destroy(),this.emptyEdges?.destroy(),this.emptyCuts?.destroy(),this.emptyField?.destroy(),this.boardClip?.texture.destroy(),this.emptyClip?.destroy()}};function Ik({data:t,width:e,height:s}){let r=e+2,n=s+2,a=new Uint8Array(r*n);for(let i=0;i<s;i+=1){let o=i*e,c=i*r;for(let l=0;l<e;l+=1)t[o+l]&&(a[c+l]=a[c+l+1]=a[c+l+2]=1)}for(let i=a.length-1;i>=r;i-=1)a[i]|=a[i-r]|(i>=2*r?a[i-2*r]:0);return{data:a,width:r,height:n}}function _k(t){let e=null;for(let s of t){if(s===void 0)return;if(!s)continue;if(!e){e={...s};continue}let r=Math.min(e.x,s.x),n=Math.min(e.y,s.y);e={x:r,y:n,width:Math.max(e.x+e.width,s.x+s.width)-r,height:Math.max(e.y+e.height,s.y+s.height)-n}}return e}function Rk(t){let e=Nk(Array.from(t,Number));if(!e)return[0,0,-1,0];let s=l=>[0,1,2,3].map(d=>e[d]*l[0]+e[4+d]*l[1]+e[8+d]*l[2]+e[12+d]*l[3]),r=s([0,0,1,0]),n=Math.hypot(r[0],r[1],r[2]);if(Math.abs(r[3])>1e-9*Math.max(n,1e-30))return[r[0]/r[3],r[1]/r[3],r[2]/r[3],1];let a=s([0,0,1,1]),i=s([0,0,0,1]),o=[0,1,2].map(l=>i[l]/i[3]-a[l]/a[3]),c=Math.hypot(...o)||1;return[...o.map(l=>l/c),0]}function Nk(t){let e=new Array(16);e[0]=t[5]*t[10]*t[15]-t[5]*t[11]*t[14]-t[9]*t[6]*t[15]+t[9]*t[7]*t[14]+t[13]*t[6]*t[11]-t[13]*t[7]*t[10],e[4]=-t[4]*t[10]*t[15]+t[4]*t[11]*t[14]+t[8]*t[6]*t[15]-t[8]*t[7]*t[14]-t[12]*t[6]*t[11]+t[12]*t[7]*t[10],e[8]=t[4]*t[9]*t[15]-t[4]*t[11]*t[13]-t[8]*t[5]*t[15]+t[8]*t[7]*t[13]+t[12]*t[5]*t[11]-t[12]*t[7]*t[9],e[12]=-t[4]*t[9]*t[14]+t[4]*t[10]*t[13]+t[8]*t[5]*t[14]-t[8]*t[6]*t[13]-t[12]*t[5]*t[10]+t[12]*t[6]*t[9],e[1]=-t[1]*t[10]*t[15]+t[1]*t[11]*t[14]+t[9]*t[2]*t[15]-t[9]*t[3]*t[14]-t[13]*t[2]*t[11]+t[13]*t[3]*t[10],e[5]=t[0]*t[10]*t[15]-t[0]*t[11]*t[14]-t[8]*t[2]*t[15]+t[8]*t[3]*t[14]+t[12]*t[2]*t[11]-t[12]*t[3]*t[10],e[9]=-t[0]*t[9]*t[15]+t[0]*t[11]*t[13]+t[8]*t[1]*t[15]-t[8]*t[3]*t[13]-t[12]*t[1]*t[11]+t[12]*t[3]*t[9],e[13]=t[0]*t[9]*t[14]-t[0]*t[10]*t[13]-t[8]*t[1]*t[14]+t[8]*t[2]*t[13]+t[12]*t[1]*t[10]-t[12]*t[2]*t[9],e[2]=t[1]*t[6]*t[15]-t[1]*t[7]*t[14]-t[5]*t[2]*t[15]+t[5]*t[3]*t[14]+t[13]*t[2]*t[7]-t[13]*t[3]*t[6],e[6]=-t[0]*t[6]*t[15]+t[0]*t[7]*t[14]+t[4]*t[2]*t[15]-t[4]*t[3]*t[14]-t[12]*t[2]*t[7]+t[12]*t[3]*t[6],e[10]=t[0]*t[5]*t[15]-t[0]*t[7]*t[13]-t[4]*t[1]*t[15]+t[4]*t[3]*t[13]+t[12]*t[1]*t[7]-t[12]*t[3]*t[5],e[14]=-t[0]*t[5]*t[14]+t[0]*t[6]*t[13]+t[4]*t[1]*t[14]-t[4]*t[2]*t[13]-t[12]*t[1]*t[6]+t[12]*t[2]*t[5],e[3]=-t[1]*t[6]*t[11]+t[1]*t[7]*t[10]+t[5]*t[2]*t[11]-t[5]*t[3]*t[10]-t[9]*t[2]*t[7]+t[9]*t[3]*t[6],e[7]=t[0]*t[6]*t[11]-t[0]*t[7]*t[10]-t[4]*t[2]*t[11]+t[4]*t[3]*t[10]+t[8]*t[2]*t[7]-t[8]*t[3]*t[6],e[11]=-t[0]*t[5]*t[11]+t[0]*t[7]*t[9]+t[4]*t[1]*t[11]-t[4]*t[3]*t[9]-t[8]*t[1]*t[7]+t[8]*t[3]*t[5],e[15]=t[0]*t[5]*t[10]-t[0]*t[6]*t[9]-t[4]*t[1]*t[10]+t[4]*t[2]*t[9]+t[8]*t[1]*t[6]-t[8]*t[2]*t[5];let s=t[0]*e[0]+t[1]*e[4]+t[2]*e[8]+t[3]*e[12];return s?e.map(r=>r/s):null}function jp(t,e=1536){if(!t||t.length<12)return null;let[s,r,n,a]=[1/0,1/0,-1/0,-1/0];for(let y=0;y+3<t.length;y+=4)s=Math.min(s,t[y],t[y+2]),n=Math.max(n,t[y],t[y+2]),r=Math.min(r,t[y+1],t[y+3]),a=Math.max(a,t[y+1],t[y+3]);let i=1;[s,r,n,a]=[s-i,r-i,n+i,a+i];let o=Math.max(Math.max(n-s,a-r)/e,.02),c=Math.max(1,Math.ceil((n-s)/o)),l=Math.max(1,Math.ceil((a-r)/o)),d=new Uint8Array(c*l),f=Array.from({length:l},()=>[]);for(let y=0;y+3<t.length;y+=4){let[b,u,g,h]=[t[y],t[y+1],t[y+2],t[y+3]];if(u===h)continue;let m=Math.max(0,Math.ceil((Math.min(u,h)-r)/o-.5)),w=Math.min(l-1,Math.floor((Math.max(u,h)-r)/o-.5));for(let v=m;v<=w;v+=1)f[v].push(y)}let p=[];for(let y=0;y<l;y+=1){let b=r+(y+.5)*o;p.length=0;for(let u of f[y]){let[g,h,m,w]=[t[u],t[u+1],t[u+2],t[u+3]];h<=b!=w<=b&&p.push(g+(b-h)/(w-h)*(m-g))}p.sort((u,g)=>u-g);for(let u=0;u+1<p.length;u+=2){let g=Math.max(0,Math.ceil((p[u]-s)/o-.5)),h=Math.min(c-1,Math.floor((p[u+1]-s)/o-.5));h>=g&&d.fill(1,y*c+g,y*c+h+1)}}return{data:d,width:c,height:l,originMm:[s,r],pitchMm:o}}function Ck(t,e,s=0){let r=new Map((e||[]).map(n=>[Number(n.id),n]));for(let n of t||[]){let a=r.get(Number(n.layerId));if(n.kind!=="copper"||!a||!n.quantMin||!n.quantSize)continue;let i=n.quantSize[2]===1;return n.quantMin[2]+(i?0:n.quantSize[2]/2)-Number(a.z_mm||0)/1e3}return Number(s||0)/1e3}async function Zc({renderer:t,layers:e,colorFor:s,bytes:r,wasm:n,toleranceNm:a,nets:i=[],features:o=[],boardZOffsetMm:c=0,pack:l=null,cache:d=null,pool:f=null,netIds:p=null,copyOf:y=null}){let b={},u=performance.now(),g=z=>{let ae=performance.now();b[z]=Math.round(ae-u),u=ae},h=l||await Js(r,{wasm:n}),m=h.lowerSlice?h:null,w=async()=>m??=await Js(r,{wasm:n});g("open");let v=Ck(t.entries,e,c),{planned:x,unmatched:T}=cp(h.header,e,v);x.forEach((z,ae)=>{z.planIndex=ae});let S=x.filter(Pc),A=x.filter(z=>!Pc(z)),N=new Map(e.map(z=>[Number(z.id),z])),R=performance.now(),_=[...new Set(S.map(z=>z.key))],C=a??Ns,I=y?.lowered||new Map,B=d?{cacheKey:d.cacheKey,wasmKey:$s(),toleranceNm:C}:null;if(B){let z=_.filter(ae=>!I.has(ae));for(let[ae,Ce]of await Cs(d.store,B,z))I.set(ae,Ce);b.cached=_.filter(ae=>I.has(ae)).length}let P=_.filter(z=>!I.has(z)),F=mp(h.header),V=new Set,W=B&&typeof d.store.adopt=="function"&&d.store.enabled!==!1?{identity:B,writes:[],adopt(z,ae){d.store.adopt(ei(B.cacheKey,B.wasmKey,B.toleranceNm,z),ae),V.add(z)}}:null,G=new Set(S.filter(z=>z.role===void 0||z.role==="copper").map(z=>z.key)),Z=P.length?f?await f.lower(P,C,F,W,G):await zc(r,P,C,n??Ys(),{weights:F,edgeKeys:G}):new Map;b.lowerIn=P.length?Z?"workers":"main":"none";let ne=new Map;for(let z of P){let ae=Z?.get(z);ne.set(z,ae||(await w()).lowerSlice(z,a)),I.set(z,ae?Jr(ae):ne.get(z))}let Y=S.map(z=>({...z,color:z.role==="copper"?s(N.get(z.layerId)):z.color||[1,1,1,1],lowered:I.get(z.key)})),ee=!0,ie=Sp(Y),he=ie.map(([z,ae])=>rn(z,ae)),le=new Map(y?.steps);if(B&&!ee)for(let[z,ae]of await Cs(d.store,B,he.filter(Ce=>!le.has(Ce))))le.set(z,ae);let oe=ee?[]:ie.filter((z,ae)=>!le.has(he[ae])),Q=oe.length&&f?await f.steps(oe.map(([z,ae])=>[ae.lowered,z.lowered]),W,oe.map(([z,ae])=>rn(z,ae))):[],O=new Map;oe.forEach(([z,ae],Ce)=>{Q[Ce]&&O.set(rn(z,ae),Q[Ce])}),ie.forEach(([z],ae)=>{let Ce=O.get(he[ae]);z.step=le.get(he[ae])||Ce&&Jr(Ce)||null}),b.steps=ee?"deferred":`${le.size} cached, ${O.size} in workers, ${ie.length-le.size-O.size} here`;let j=z=>!!Z?.get(z)||O.has(z),H=new Map([...ne,...O].filter(([z])=>!(W&&j(z)))),te=B&&H.size?Qr(d.store,B,H):Promise.resolve(),pe=performance.now()-R;g("lower"),await hs.prewarm(t);let be=y?.steps||new Map,ue=new hs(t);ue.deferBindGroups=!0,ue.deferWalls=ee,ue.hasInnerSlices=A.length>0,ue.innerLoaded=A.length===0,ue.outerLayerIds=new Set(S.filter(z=>z.role===void 0||z.role==="copper").map(z=>z.layerId)),ue.onRequestStep=async(z,ae)=>{let Ce=rn(z,ae),Ms=be.get(Ce);if(Ms)return Ms;if(B){let Ut=(await Cs(d.store,B,[Ce])).get(Ce);if(Ut)return be.set(Ce,Ut),Ut}let Be=sn(ae.lowered,z.lowered);return be.set(Ce,Be),B&&Qr(d.store,B,new Map([[Ce,Be]])),Be};let _t=null,xs=y?.loadInner||(()=>_t||(_t=(async()=>{let z=[...new Set(A.map(Be=>Be.key))],ae=z.filter(Be=>!I.has(Be));if(B&&ae.length)for(let[Be,Ut]of await Cs(d.store,B,ae))I.set(Be,Ut);let Ce=z.filter(Be=>!I.has(Be));if(Ce.length){let Be=new Set(A.filter(it=>it.role===void 0||it.role==="copper").map(it=>it.key)),Ut=f?.members?.length?await f.lower(Ce,C,F,W,Be):r?await zc(r,Ce,C,n??Ys(),{weights:F,edgeKeys:Be}):null,so=new Map;for(let it of Ce){let ro=Ut?.get(it);if(ro)so.set(it,ro),I.set(it,Jr(ro));else if(r){let Ql=await Js(r,{wasm:n});try{let Zl=Ql.lowerSlice(it,a);so.set(it,Zl),I.set(it,Zl)}finally{Ql.free()}}}let Jl=new Map([...so].filter(([it])=>!(W&&Ut?.get(it))));B&&Jl.size&&await Qr(d.store,B,Jl)}return{slices:A.filter(Be=>I.has(Be.key)).map(Be=>({...Be,color:Be.role==="copper"?s(N.get(Be.layerId)):Be.color||[1,1,1,1],lowered:I.get(Be.key)})),walls:Lc(x,I,e,v)}})().finally(()=>{_t=null}),_t));ue.onRequestInnerSlices=A.length?xs:null,ue.setSlices(Y),g("slices");let at=Y.find(z=>z.role==="dielectric"&&z.lowered?.contourEdges?.length)?.lowered.contourEdges,to=jp(at),Us=await h.barrels();ue.setBarrels(dp(h.header,Us,x,at)),ue.setBoardClipMask(to),g("barrels");let In=new Set;for(let z=0;z<Us.words.length;z+=Qa)In.add(Us.words[z]);ue.edgePlated=!!h.header.stack?.edge_plating,ue.setWalls(Lc(x,I,e,v)),g("walls");let _n=p?null:await h.netIndices?.(),$l=p||up(_n?{header:h.header,netIndices:()=>_n}:h,i);ue.setOperationNets($l),ue.deferBindGroups=!1,ue.rebind(),g("nets");let Yl=Promise.resolve();if(B&&!y){let z=_n?Qr(d.store,B,new Map([[Yr,hp(h.header,Us,_n)]])):Promise.resolve(),ae=W?[...ne.keys(),...O.keys()].filter(j):[],Ce=A.length===0||A.every(Ms=>I.has(Ms.key));Yl=Promise.all([te,z,...W?.writes||[]]).then(()=>{if(Ce&&ae.every(Ms=>V.has(Ms)))return gp(d.store,B)})}let Rn=new Map;for(let z of o||[])z?.sourceUid&&(Rn.has(z.sourceUid)||Rn.set(z.sourceUid,[]),Rn.get(z.sourceUid).push(z));return g("features"),m&&m!==h&&m.free(),ie.forEach(([z],ae)=>{z.step&&be.set(he[ae],z.step)}),{cacheWrites:Yl,pack:h,analytic:ue,unmatched:T,lowerMs:pe,timings:b,zOffset:v,operations:Qs(h.header),overlay:null,netIds:$l,featuresBySource:Rn,barrelOperations:In,lowered:I,loadInner:xs,steps:be}}async function pi(t,e){let s=(await t.pack.binding(e))?.source_uid,r=s?t.featuresBySource?.get(s)||[]:[],n=t.netIds?.[e]||0,a=r.find(i=>Number(i.netId)===n)||r[0];return a?Number(a.id):0}async function el(t,e,s){let r=id+e;if(s.features.has(r))return r;let n=await t.pack.binding(e);if(!n)return 0;let a=String(n.refdes||""),i=String(n.pad_number||"");if(a&&!i)return Number(s.componentFeatures.get(a)?.featureId||0);let o=Number(t.netIds?.[e]||0);return!i&&!o?0:(s.features.set(r,{id:r,kind:String(n.source_kind||"copper"),...a?{designator:a}:{},...i?{padNumber:i}:{},netId:o,sourceUid:String(n.source_uid||""),bounds:null}),r)}function zp(t,e){if(!e)return t.analytic.clearOverlay(),t.overlay=null,null;if(e.kind==="operation_values"){let s=Fc(e.values,t.operations),r=e.range||Zs(s);t.analytic.setOperationValues(s,r),t.overlay={...e,values:s,range:r}}else if(e.kind==="field_tiles"){let s=lp(e.tiles),r=e.range||Zs([...s.values()].flatMap(n=>[...Zs(n.values)]));t.analytic.setFieldRasters(s,r),t.overlay={...e,range:r,slices:[...s.keys()]}}else if(e.kind==="field_grid"){let s=Za(e.grid),r=e.range||Zs([...s.values()].flatMap(a=>[...Zs(a.values)])),n=e.values?Fc(e.values,t.operations):null;t.analytic.setFieldRasters(s,r,n),t.overlay={kind:e.kind,quantity:e.quantity,units:e.units,range:r,slices:[...s.keys()],barrels:n,net:e.grid?.net??null}}else throw new TypeError(`unknown analytic overlay kind ${e.kind}`);return{kind:e.kind,range:t.overlay.range}}function Qc(t,e,s=!1){let[r,n]=Array.isArray(t.pitchMm)?t.pitchMm:[t.pitchMm,t.pitchMm],a=(e[0]-t.originMm[0])/r-.5,i=(e[1]-t.originMm[1])/n-.5,o=(g,h)=>g<0||h<0||g>=t.width||h>=t.height?NaN:t.values[h*t.width+g],[c,l]=[Math.floor(a),Math.floor(i)],[d,f]=[a-c,i-l],p=o(c,l),y=o(c+1,l),b=o(c,l+1),u=o(c+1,l+1);return[p,y,b,u].every(Number.isFinite)?(p*(1-d)+y*d)*(1-f)+(b*(1-d)+u*d)*f:s?NaN:o(Math.floor(a+.5),Math.floor(i+.5))}function Bk(t,e,s){let[r,n]=Array.isArray(t.pitchMm)?t.pitchMm:[t.pitchMm,t.pitchMm],a=(e[0]-t.originMm[0])/r-.5,i=(e[1]-t.originMm[1])/n-.5,o=NaN,c=1/0;for(let l=Math.floor(i)-s+1;l<=Math.floor(i)+s;l+=1)for(let d=Math.floor(a)-s+1;d<=Math.floor(a)+s;d+=1){if(d<0||l<0||d>=t.width||l>=t.height)continue;let f=t.values[l*t.width+d],p=(d-a)**2+(l-i)**2;Number.isFinite(f)&&p<c&&([o,c]=[f,p])}return o}function Gp(t){let e=new Map;for(let s of t.analytic.slices){if(!s.field||!(s.role===void 0||s.role==="copper"))continue;let r=e.get(s.layerId);(!r||s.z>r.z)&&e.set(s.layerId,s)}return[...e.values()].map(s=>({slice:s,key:s.key,layerId:s.layerId,cells:s.field.values.reduce((r,n)=>r+(Number.isFinite(n)?1:0),0)}))}function Kp(t,e){if(!e)return 0;let s=(t||[]).find(r=>r?.name===e)||(t||[]).find(r=>(r?.aliases||[]).includes(e));return s&&Number(s.id)||0}var Up=48,Ok=70,Dp=2e-6,Pk=.95;function Fk(t,e,s,{spacingMm:r=null,floor:n=.001,density:a=Ok,width:i=.07,minLength:o=.3}={}){let c=t.filter(w=>w.role==="copper"&&e.has(w.key)&&s.has(w.key)&&w.face===(w.bottom?"bottom":"top"));if(!c.length)return{data:new ArrayBuffer(0),count:0,spacingMm:0,max:0,reference:0};let l=c.reduce((w,v)=>[Math.min(w[0],v.bounds[0]),Math.min(w[1],v.bounds[1]),Math.max(w[2],v.bounds[2]),Math.max(w[3],v.bounds[3])],[1/0,1/0,-1/0,-1/0]),d=r||Math.max(l[2]-l[0],l[3]-l[1])/a,f=[];for(let w of c){let[v,x]=[e.get(w.key),s.get(w.key)],[T,S,A,N]=w.bounds;for(let R=l[0]+Math.ceil((T-l[0])/d)*d+d/2;R<=A;R+=d)for(let _=l[1]+Math.ceil((S-l[1])/d)*d+d/2;_<=N;_+=d){let C=Qc(v,[R,_],!0),I=Qc(x,[R,_],!0),B=Math.hypot(C,I);B>0&&f.push({face:w,x:R,y:_,jx:C,jy:I,size:B})}}let p=f.map(w=>w.size).sort((w,v)=>w-v),y=p.length?p[p.length-1]:0,b=p.length?p[Math.min(p.length-1,Math.floor(Pk*p.length))]:0,u=f.filter(w=>w.size>=n*b),g=new ArrayBuffer(u.length*Up),h=new Float32Array(g),m=new Uint32Array(g);return u.forEach((w,v)=>{let x=v*(Up/4),[T,S]=w.face.offsetLayers||[w.face.layerId,w.face.layerId],A=w.face.bottom?-Dp:Dp,N=Math.min(1,w.size/b),R=.9*d*(o+(1-o)*Math.sqrt(N))/1e3;h.set([w.x/1e3,-w.y/1e3,w.face.z+A,i*d/1e3,w.jx/w.size,-w.jy/w.size,R,N],x),m.set([T,S,0,0],x+8)}),{data:g,count:u.length,spacingMm:d,max:y,reference:b}}function tl(t,e){if(!e)return t.analytic.setArrows(null),t.vectors=null,t.vectorInput=null,null;let s=t.analytic.style,r=Fk(t.analytic.slices,Za(e.x),Za(e.y),{density:s.arrowDensity,width:s.arrowWidth,minLength:s.arrowMinLength});return t.analytic.setArrows(r),t.vectorInput=e,t.vectors={quantity:e.quantity,units:e.units,max:r.max,reference:r.reference,spacingMm:r.spacingMm},{count:r.count,max:r.max,reference:r.reference,spacingMm:r.spacingMm}}function Vp(t,e){let s=t.analytic.style,r=t.analytic.setStyle(e);return["arrowDensity","arrowWidth","arrowMinLength"].some(a=>s[a]!==r[a])&&t.vectorInput&&tl(t,t.vectorInput),r}function Hp(t,e){for(let s of t?.chunks||[]){let r=Number(s.first_operation_index);if(e>=r&&e<r+Number(s.operation_count||0))return s.slice_key}return null}function bi(t,e,s,r=null,n=null,a=0){let i=null;for(let o of t.analytic.slices){if(!o.field||Math.abs(e.direction[2])<1e-12||r&&o.key!==r||n&&!n.has(Number(o.layerId)))continue;let[c,l]=o.offsetLayers||[o.layerId,o.layerId],d=o.z+.5*((s?.[c]||0)+(s?.[l]||0)),f=(d-e.origin[2])/e.direction[2];if(!r&&!(f>0)||i&&f>=i.t)continue;let p=[e.origin[0]+f*e.direction[0],e.origin[1]+f*e.direction[1],d],y=[p[0]*1e3,-p[1]*1e3],b=Qc(o.field,y);!Number.isFinite(b)&&a>0&&(b=Bk(o.field,y,a)),Number.isFinite(b)&&(i={t:f,value:b,sliceKey:o.key,boardMm:y,world:p})}return i&&{value:i.value,sliceKey:i.sliceKey,boardMm:i.boardMm,world:i.world}}async function sl(t,e,s=null){let r=t.overlay,n=r?.kind==="operation_values"?r.values[e]:r?.barrels?.[e],a=r?.kind!=="operation_values"&&Number.isFinite(n)&&(!t.barrelOperations||t.barrelOperations.has(e)),i=r?.kind==="operation_values"||a?n:s?.value;return a&&(s={...s,sliceKey:"via barrel"}),{operationIndex:e,featureId:await pi(t,e)||null,binding:await t.pack.binding(e),...Number.isFinite(i)?{value:i,quantity:r.quantity,units:r.units}:{},...s?{sliceKey:s.sliceKey,boardMm:s.boardMm,world:s.world}:{}}}var Lk=2048,jk=.22,qp=2,Wp=1024,Xp=160;function Uk(t,e,s){let r=Float32Array.from(t,o=>Number.isFinite(o)?o:NaN),n=new Int32Array(e*s),a=0,i=0;for(let o=0;o<r.length;o+=1)Number.isFinite(r[o])&&(n[i++]=o);for(;a<i;){let o=n[a++],c=o%e,l=(o-c)/e;for(let[d,f]of[[c-1,l],[c+1,l],[c,l-1],[c,l+1]]){if(d<0||f<0||d>=e||f>=s)continue;let p=f*e+d;Number.isFinite(r[p])||(r[p]=r[o],n[i++]=p)}}return r}function Dk(t,e,s){let[r,n,a,i]=t,o=(a-r)/1e3,c=(i-n)/1e3,l=(r+a)/2e3,d=-(n+i)/2e3,f=s-e||1;return new Float32Array([2/o,0,0,0,0,2/c,0,0,0,0,1/f,0,-2*l/o,-2*d/c,-e/f,1])}function zk(t,e=Lk){let s=t[2]-t[0],r=t[3]-t[1],n=e/Math.max(s,r,1e-9);return[Math.max(1,Math.round(s*n)),Math.max(1,Math.round(r*n))]}var Gk=`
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
`,gi=`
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
`,kt=64,Kk=`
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
${gi.slice(gi.indexOf("fn cell("),gi.indexOf("struct ReliefOut"))}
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
`,Vk=`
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
`,mi=class{constructor(e){this.analytic=e,this.renderer=e.renderer,this.device=e.device,this.uniform=this.device.createBuffer({label:"relief",size:Xp,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.scratch=new ArrayBuffer(Xp),this.sampler=this.device.createSampler({magFilter:"linear",minFilter:"linear"}),this.layer=null,this.vertexCount=0}get ready(){return this.vertexCount>0}pipeline(){if(this.reliefPipeline)return this.reliefPipeline;let e=this.device.createShaderModule({label:"relief",code:gi.replace("PALETTE",Vk).replace("PATCH_SIZE",String(kt))});return this.reliefPipeline=this.device.createRenderPipeline({label:"relief",layout:"auto",vertex:{module:e,entryPoint:"vs_relief_patch"},fragment:{module:e,entryPoint:"fs_relief",targets:[{format:this.renderer.format}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:this.renderer.depthFormat,depthWriteEnabled:!0,depthCompare:"greater"},multisample:{count:this.renderer.sampleCount||1}}),this.reliefPipeline}gridPipeline(){if(this.gridComputePipeline)return this.gridComputePipeline;let e=this.device.createShaderModule({label:"relief-grid",code:Kk});return this.gridComputePipeline=this.device.createComputePipeline({label:"relief-grid",layout:"auto",compute:{module:e,entryPoint:"cs_grid"}}),this.gridComputePipeline}patchIndices(){if(this.patchIndexBuffer)return this.patchIndexBuffer;let e=kt+1,s=new Uint16Array(kt*kt*6),r=0;for(let n=0;n<kt;n+=1)for(let a=0;a<kt;a+=1){let i=n*e+a;s.set([i,i+1,i+e,i+e,i+1,i+e+1],r),r+=6}return this.patchIndexBuffer=this.device.createBuffer({label:"relief-patch-indices",size:s.byteLength,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST}),this.device.queue.writeBuffer(this.patchIndexBuffer,0,s),this.patchIndexBuffer}computeGrid(){let[e,s]=this.grid;this.points=this.device.createBuffer({label:"relief-points",size:e*s*16,usage:GPUBufferUsage.STORAGE}),this.writeUniform(new Float32Array(16));let r=this.gridPipeline(),n=this.device.createBindGroup({layout:r.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:this.uniform}},{binding:1,resource:this.field.createView()},{binding:2,resource:{buffer:this.points}}]}),a=this.device.createCommandEncoder(),i=a.beginComputePass({label:"relief-grid"});i.setPipeline(r),i.setBindGroup(0,n),i.dispatchWorkgroups(Math.ceil(e/8),Math.ceil(s/8)),i.end(),this.device.queue.submit([a.finish()])}netPipeline(){if(this.netMaskPipeline)return this.netMaskPipeline;let e=this.device.createShaderModule({label:"relief-net-mask",code:Gk});return this.netMaskPipeline=this.device.createRenderPipeline({label:"relief-net-mask",layout:"auto",vertex:{module:e,entryPoint:"vs_full"},fragment:{module:e,entryPoint:"fs_net",targets:[{format:"r8unorm"}]},primitive:{topology:"triangle-list"}}),this.netMaskPipeline}build(e,{range:s,netId:r=0,heightShare:n=jk}={}){let a=this.maskKey,i=this.mask&&a?.slices===this.analytic.slices&&a.nets===this.analytic.netsBuffer&&a.layer===e?.layerId&&a.net===r,o=i?this.mask:null;i&&(this.mask=null),this.release();let c=e?.field;if(!c)return o?.destroy(),!1;let l=this.boundsOf(e),[d,f]=zk(l);if(o)this.mask=o;else{let m=this.renderMask(e.layerId,l,d,f);this.mask=this.filterMask(m,d,f,r),m.destroy(),this.maskKey={slices:this.analytic.slices,nets:this.analytic.netsBuffer,layer:e.layerId,net:r}}let p=Uk(c.values,c.width,c.height),y=Float32Array.from(p,m=>Number.isFinite(m)?m:3e38);this.field=this.device.createTexture({label:"relief-field",size:[c.width,c.height],format:"r32float",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST}),this.device.queue.writeTexture({texture:this.field},y,{bytesPerRow:c.width*4},[c.width,c.height]);let[b,u]=Array.isArray(c.pitchMm)?c.pitchMm:[c.pitchMm,c.pitchMm],g=Math.max(l[2]-l[0],l[3]-l[1])/1e3,h=[Math.min(Wp,Math.max(2,Math.ceil((l[2]-l[0])/b*qp)+1)),Math.min(Wp,Math.max(2,Math.ceil((l[3]-l[1])/u*qp)+1))];return this.layer=e.layerId,this.sliceKey=e.key,this.boundsMm=l,this.base=e.z,this.height=g*n,this.grid=h,this.vertexCount=(h[0]-1)*(h[1]-1)*6,this.params={field:c,pitch:[b,u],range:s||[0,1]},this.computeGrid(),this.patches=Math.ceil((h[0]-1)/kt)*Math.ceil((h[1]-1)/kt),this.bindGroup=this.device.createBindGroup({layout:this.pipeline().getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:this.uniform}},{binding:1,resource:this.field.createView()},{binding:2,resource:this.mask.createView()},{binding:3,resource:this.sampler},{binding:4,resource:{buffer:this.analytic.palette}},{binding:5,resource:{buffer:this.points}}]}),this.renderer.invalidate?.(),!0}boundsOf(e){let s=this.analytic.slices.filter(a=>a.layerId===e.layerId&&(a.role===void 0||a.role==="copper")),r=(s.length?s:[e]).map(a=>a.bounds),n=.05;return[Math.min(...r.map(a=>a[0]))-n,Math.min(...r.map(a=>a[1]))-n,Math.max(...r.map(a=>a[2]))+n,Math.max(...r.map(a=>a[3]))+n]}renderMask(e,s,r,n){let{analytic:a,renderer:i,device:o}=this,c=a.extent,l=(c?.[0][2]??-.01)-.001,d=(c?.[1][2]??.01)+.001,f=Dk(s,l,d),p=o.createTexture({label:"relief-pick",size:[r,n],format:"rg32uint",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),y=o.createTexture({label:"relief-pick-depth",size:[r,n],format:i.depthFormat,usage:GPUTextureUsage.RENDER_ATTACHMENT}),b={view:y.createView(),depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard"};i.stencil&&Object.assign(b,{stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"});let u=o.createCommandEncoder(),g=u.beginRenderPass({colorAttachments:[{view:p.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:b}),h=i.innerCopperMode;i.innerCopperMode="all";try{i.writeGlobals(f,0,0,0,0),i.stencil&&g.setStencilReference(1),a.encodeInto(g,null,new Set([e]),!0,{matrix:f,showBoard:!1})}finally{i.innerCopperMode=h}return g.end(),o.queue.submit([u.finish()]),y.destroy(),p}filterMask(e,s,r,n){let{device:a}=this,i=a.createTexture({label:"relief-mask",size:[s,r],format:"r8unorm",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),o=a.createBuffer({label:"relief-net",size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});a.queue.writeBuffer(o,0,new Uint32Array([n>>>0,0,0,0]));let c=this.netPipeline(),l=a.createBindGroup({layout:c.getBindGroupLayout(0),entries:[{binding:0,resource:e.createView()},{binding:1,resource:{buffer:this.analytic.netsBuffer}},{binding:2,resource:{buffer:o}}]}),d=a.createCommandEncoder(),f=d.beginRenderPass({colorAttachments:[{view:i.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}]});return f.setPipeline(c),f.setBindGroup(0,l),f.draw(3),f.end(),a.queue.submit([d.finish()]),o.destroy(),i}encode(e,s){return this.ready?(this.writeUniform(s),e.setPipeline(this.pipeline()),e.setBindGroup(0,this.bindGroup),e.setIndexBuffer(this.patchIndices(),"uint16"),e.drawIndexed(kt*kt*6,this.patches),1):0}writeUniform(e){let s=new Float32Array(this.scratch),r=new Uint32Array(this.scratch);s.set(e,0),s.set(this.boundsMm,16),s.set(this.params.field.originMm,20),s.set(this.params.pitch,22),r[24]=this.params.field.width,r[25]=this.params.field.height,r[26]=this.grid[0],r[27]=this.grid[1],s.set(this.params.range,28),s[30]=this.base,s[31]=this.height,s.set([.35,.45,.82,0],32),this.device.queue.writeBuffer(this.uniform,0,this.scratch)}worldBounds(){if(!this.ready)return null;let[e,s,r,n]=this.boundsMm;return[e/1e3,-n/1e3,this.base,r/1e3,-s/1e3,this.base+this.height]}release(){this.mask?.destroy(),this.field?.destroy(),this.points?.destroy(),this.points=null,this.mask=null,this.field=null,this.bindGroup=null,this.vertexCount=0,this.layer=null}destroy(){this.release(),this.uniform.destroy(),this.patchIndexBuffer?.destroy()}};var Hk="PRSMSH01",qk="prism.sim.mesh-pack",Wk=Object.freeze({size:"descending",min_angle:"ascending",cut_fraction:"ascending",slaved:"descending",pieces:"descending",indicator:"descending"});function Yp(t){let e=t instanceof Uint8Array?t:new Uint8Array(t);if(e.length<8)return!1;for(let s=0;s<8;s+=1)if(e[s]!==Hk.charCodeAt(s))return!1;return!0}async function Xk(t){let e=t instanceof Uint8Array?t:new Uint8Array(t);if(Yp(e))return e.buffer.slice(e.byteOffset,e.byteOffset+e.byteLength);let s=new Blob([e]).stream().pipeThrough(new DecompressionStream("deflate"));return new Response(s).arrayBuffer()}function $k(t){let e=new Uint8Array(t);if(!Yp(e))throw new Error(`not a mesh pack (${JSON.stringify(new TextDecoder().decode(e.subarray(0,8)))})`);let s=new DataView(t).getUint32(8,!0),r=JSON.parse(new TextDecoder().decode(e.subarray(12,12+s)));if(r.schema!==qk)throw new Error(`unexpected schema ${r.schema}`);if(r.version!=="a0")throw new Error(`unsupported mesh pack version ${r.version}`);let n=Math.ceil((12+s)/8)*8,a=(x,T,S,A)=>{let N=Number(T?.offset);if(!Number.isInteger(N)||N<0||N%8)throw new Error(`${A}: offset ${T?.offset} is not 8-aligned`);let R=n+N+S*x.BYTES_PER_ELEMENT;if(R>t.byteLength)throw new Error(`${A}: runs past the data (${R} > ${t.byteLength})`);return new x(t,n+N,S)},i=ln(r.nodes,"nodes"),o=r.triangles||!r.quads?ln(r.triangles,"triangles"):0,c=r.quads?ln(r.quads,"quads"):0,l=o+c,d=a(Int32Array,r.nodes,i*2,"nodes"),f=r.triangles?a(Uint32Array,r.triangles,o*3,"triangles"):new Uint32Array(0);yi(f,i,"triangles");let p=c?a(Uint32Array,r.quads,c*4,"quads"):new Uint32Array(0);yi(p,i,"quads");let y=(x,T)=>{if((x.dtype||"f32")!=="f32")throw new Error(`${T} ${x.name}: dtype ${x.dtype} is not f32`);return{name:String(x.name),unit:x.unit??"",values:a(Float32Array,x,l,`${T} ${x.name}`)}},b=(x,T)=>{let S=ln(x.piece_vertices,`${T} piece_vertices`),A=ln(x.piece_triangles,`${T} piece_triangles`),N={sliceKey:String(x.slice_key),netKey:x.net_key==null?"":String(x.net_key),vertices:a(Int32Array,x.piece_vertices,S*2,`${T} piece_vertices`),triangles:a(Uint32Array,x.piece_triangles,A*3,`${T} piece_triangles`),element:a(Uint32Array,x.piece_element,A,`${T} piece_element`),piece:x.piece_id?a(Uint32Array,x.piece_id,A,`${T} piece_id`):null,pieceCount:A,vertexCount:S};return yi(N.triangles,S,`${T} piece_triangles`),yi(N.element,l,`${T} piece_element`),Number.isFinite(Number(x.exact_area_nm2))&&(N.exactAreaNm2=Number(x.exact_area_nm2)),N.fields=(x.element_fields||[]).map(R=>y(R,`${T} element field`)),N.elementBase=0,N},u=(r.layers||[]).map((x,T)=>b(x,`layers[${T}] (${x.slice_key}, ${x.net_key})`)),g=r.domain?b({slice_key:"",net_key:"",...r.domain},"domain"):null,h=(r.element_fields||[]).map(x=>y(x,"element field")),m=new Uint32Array(l+1);for(let x=0;x<l;x+=1)m[x+1]=m[x]+(x<o?3:4);let w=new Uint32Array(f.length+p.length);w.set(f,0),w.set(p,f.length);let v=[...new Set(u.map(x=>x.sliceKey))];return{header:r,buffer:t,dataStart:n,nodes:d,triangles:f,quads:p,corners:w,cornerStart:m,nodeCount:i,triangleCount:o,quadCount:c,elementCount:l,group:r.group==null?null:String(r.group),edgeRanges:v.map(x=>({sliceKey:x,first:0,count:l})),layers:u,domain:g,fields:h,markers:(r.markers||[]).map(x=>({kind:String(x.kind??"marker"),id:x.id,x:Number(x.x)||0,y:Number(x.y)||0,radius:Number(x.radius)||0,sliceKeys:(x.slice_keys||[]).map(String),netKey:x.net_key==null?"":String(x.net_key)}))}}function ln(t,e){let s=Number(t?.count);if(!Number.isInteger(s)||s<0)throw new Error(`${e}: count ${t?.count} is not a whole number`);return s}function yi(t,e,s){for(let r=0;r<t.length;r+=1)if(t[r]>=e)throw new Error(`${s}: index ${t[r]} at ${r} is out of range (${e})`)}async function Jp(t){return $k(await Xk(t))}function $p(t){let e=1/0,s=-1/0;for(let r=0;r<t.length;r+=1){let n=t[r];n<e&&(e=n),n>s&&(s=n)}return e<=s?[e,s]:null}function Yk(t){if(Number.isFinite(t.exactAreaNm2))return t.exactAreaNm2*1e-12;let{vertices:e,triangles:s}=t,r=0;for(let n=0;n+2<s.length;n+=3){let a=2*s[n],i=2*s[n+1],o=2*s[n+2];r+=Math.abs((e[i]-e[a])*(e[o+1]-e[a+1])-(e[o]-e[a])*(e[i+1]-e[a+1]))}return r*5e-13}function Qp(t,e){let{header:s}=t;return{key:e,label:s.label??"",run:s.run??null,pass:s.pass??null,kind:s.kind??null,bundleSha256:s.bundle_sha256??null,producer:s.producer??null,nodes:t.nodeCount,elements:t.elementCount,pieceTriangles:t.layers.reduce((r,n)=>r+n.pieceCount,0),layers:t.layers.map(r=>({sliceKey:r.sliceKey,netKey:r.netKey,pieceTriangles:r.pieceCount,areaMm2:Yk(r),fields:(r.fields||[]).map(n=>n.name)})),group:t.group??null,quads:t.quadCount||0,domain:!!t.domain,fields:dn(t),markers:t.markers.length,summary:s.summary??null}}function tr(t,e){return t.fields.find(s=>s.name===e)||null}function Zp(t,e,{count:s=20,order:r=null}={}){let n=tr(t,e),a=(r||Wk[e]||"descending")==="ascending",i=n?[{values:n.values,base:0,layer:null}]:eS(t,e).map(({layer:c,field:l})=>({values:l.values,base:c.elementBase||0,layer:t.layers.indexOf(c)}));if(!i.length)throw new Error(`the mesh pack has no element field ${e}`);let o=[];for(let c of i)for(let l=0;l<c.values.length;l+=1)Number.isFinite(c.values[l])&&o.push({index:c.base+l,value:c.values[l],...c.layer==null?{}:{layer:c.layer}});return o.sort(a?(c,l)=>c.value-l.value||c.index-l.index:(c,l)=>l.value-c.value||c.index-l.index),o.slice(0,Math.max(0,s))}function eb(t,e){return t?Number.isFinite(e)?t.hide==="above"?e<=t.value:e>=t.value:!1:!0}function tb(t,e){return Array.from(t.corners.subarray(t.cornerStart[e],t.cornerStart[e+1]))}function Jk(t,e){return tb(t,e).map(s=>[t.nodes[s*2],t.nodes[s*2+1]])}function nl(t,e){if(!(e>=0&&e<t.elementCount))return null;let s=Jk(t,e),r={};for(let l of t.fields){let d=l.values[e];r[l.name]=Number.isFinite(d)?d:null}let n=[];for(let l of t.layers){let d=e-(l.elementBase||0);if(!l.fields?.length||d<0||d>=l.fields[0].values.length)continue;let f=Object.fromEntries(l.fields.map(p=>[p.name,Number.isFinite(p.values[d])?p.values[d]:null]));Object.values(f).some(p=>p!==null)&&n.push({sliceKey:l.sliceKey,netKey:l.netKey,fields:f})}let a=s.map(l=>l[0]),i=s.map(l=>l[1]),o=l=>l.reduce((d,f)=>d+f,0)/l.length/1e6,c=t.sources?.find(l=>e>=l.elementBase&&e<l.elementBase+l.elementCount);return{index:e,...c?{source:c.key,sourceIndex:e-c.elementBase}:{},nodes:tb(t,e),cornersMm:s.map(([l,d])=>[l/1e6,d/1e6]),centroidMm:[o(a),o(i)],boundsMm:[Math.min(...a)/1e6,Math.min(...i)/1e6,Math.max(...a)/1e6,Math.max(...i)/1e6],fields:r,...n.length?{layers:n}:{},units:Object.fromEntries(dn(t).map(l=>[l.name,l.unit]))}}function rl(t,e,s,r,n,a){return(s-t)*(a-e)-(r-e)*(n-t)}function sb(t,e,s,r,n,a,i,o){let c=rl(t,e,s,r,i,o),l=rl(s,r,n,a,i,o),d=rl(n,a,t,e,i,o),f=c<0||l<0||d<0,p=c>0||l>0||d>0;return!(f&&p)}function Qk(t,e,s,r){let n=1/0,a=1/0,i=-1/0,o=-1/0;for(let x=0;x<t.length;x+=2)t[x]<n&&(n=t[x]),t[x]>i&&(i=t[x]),t[x+1]<a&&(a=t[x+1]),t[x+1]>o&&(o=t[x+1]);if(!(n<=i)||!r)return{x0:0,y0:0,size:1,nx:0,ny:0,start:new Uint32Array(1),cells:new Uint32Array(0)};let c=Math.max(1,i-n),l=Math.max(1,o-a),d=Math.max(1,Math.sqrt(c*l*2/r)),f=Math.min(4096,Math.max(1,Math.ceil(c/d))),p=Math.min(4096,Math.max(1,Math.ceil(l/d))),y=c/f,b=l/p,u=new Int32Array(r*4),g=new Uint32Array(f*p+1),h=(x,T,S,A)=>Math.min(A-1,Math.max(0,Math.floor((x-T)/S)));for(let x=0;x<r;x+=1){let T=1/0,S=1/0,A=-1/0,N=-1/0;for(let B=s[x];B<s[x+1];B+=1){let P=t[e[B]*2],F=t[e[B]*2+1];P<T&&(T=P),P>A&&(A=P),F<S&&(S=F),F>N&&(N=F)}let R=h(T,n,y,f),_=h(A,n,y,f),C=h(S,a,b,p),I=h(N,a,b,p);u.set([R,_,C,I],x*4);for(let B=C;B<=I;B+=1)for(let P=R;P<=_;P+=1)g[B*f+P+1]+=1}for(let x=1;x<g.length;x+=1)g[x]+=g[x-1];let m=g.slice(),w=g.slice(0,f*p),v=new Uint32Array(m[f*p]);for(let x=0;x<r;x+=1){let[T,S,A,N]=u.subarray(x*4,x*4+4);for(let R=A;R<=N;R+=1)for(let _=T;_<=S;_+=1)v[w[R*f+_]++]=x}return{x0:n,y0:a,sx:y,sy:b,nx:f,ny:p,start:m,cells:v}}function rb(t,e,s,r=null){t.grid??=Qk(t.nodes,t.corners,t.cornerStart,t.elementCount);let{grid:n,nodes:a,corners:i,cornerStart:o}=t;if(!n.nx)return-1;let c=(e-n.x0)/n.sx,l=(s-n.y0)/n.sy;if(!(c>=0&&l>=0&&c<=n.nx&&l<=n.ny))return-1;let d=Math.min(n.ny-1,Math.floor(l))*n.nx+Math.min(n.nx-1,Math.floor(c));for(let f=n.start[d];f<n.start[d+1];f+=1){let p=n.cells[f],y=o[p],b=i[y]*2;for(let u=y+1;u+1<o[p+1];u+=1){let g=i[u]*2,h=i[u+1]*2;if(sb(a[b],a[b+1],a[g],a[g+1],a[h],a[h+1],e,s)&&(!r||r(p)))return p}}return-1}function Zk(t,e){if(t.byElement)return t.byElement;let s=new Uint32Array(e+1);for(let a=0;a<t.pieceCount;a+=1)s[t.element[a]+1]+=1;for(let a=1;a<s.length;a+=1)s[a]+=s[a-1];let r=s.slice(0,e),n=new Uint32Array(t.pieceCount);for(let a=0;a<t.pieceCount;a+=1)n[r[t.element[a]]++]=a;return t.byElement={start:s,items:n},t.byElement}function nb(t,e,s,r,n){let{start:a,items:i}=Zk(e,t.elementCount),o=e.vertices;for(let c=a[s];c<a[s+1];c+=1){let l=i[c],d=e.triangles[l*3]*2,f=e.triangles[l*3+1]*2,p=e.triangles[l*3+2]*2;if(sb(o[d],o[d+1],o[f],o[f+1],o[p],o[p+1],r,n))return{triangle:l,piece:e.piece?e.piece[l]:0}}return null}function ab(t){let e=[];for(let s of[...t.layers.map(r=>r.sliceKey),...t.markers.flatMap(r=>r.sliceKeys)])e.includes(s)||e.push(s);return e}function ib(t){return[...new Set(t.layers.map(e=>e.netKey))]}function ob(t){if(t.length===1)return t[0].pack;let e=t.reduce((h,{pack:m})=>h+m.nodeCount,0),s=t.reduce((h,{pack:m})=>h+m.elementCount,0),r=t.reduce((h,{pack:m})=>h+m.corners.length,0),n=new Int32Array(e*2),a=new Uint32Array(r),i=new Uint32Array(s+1),o=[];for(let{pack:h}of t)for(let m of h.fields)o.some(w=>w.name===m.name)||o.push({name:m.name,unit:m.unit});let c=o.map(({name:h,unit:m})=>({name:h,unit:m,values:new Float32Array(s).fill(NaN)})),l=[],d=[],f=[],p=[],y=0,b=0,u=0;for(let{key:h,pack:m}of t){n.set(m.nodes,y*2);for(let w=0;w<m.corners.length;w+=1)a[u+w]=m.corners[w]+y;for(let w=0;w<m.elementCount;w+=1)i[b+w+1]=u+m.cornerStart[w+1];for(let w of m.fields)c.find(v=>v.name===w.name).values.set(w.values,b);for(let w of m.layers){let v=new Uint32Array(w.element.length);for(let x=0;x<v.length;x+=1)v[x]=w.element[x]+b;l.push({...w,element:v,elementBase:b+w.elementBase,byElement:void 0,source:h})}d.push(...m.markers);for(let w of m.edgeRanges)f.push({...w,first:w.first+b});p.push({key:h,elementBase:b,elementCount:m.elementCount}),y+=m.nodeCount,b+=m.elementCount,u+=m.corners.length}let g=t[0].pack;return{header:{...g.header,label:g.header.group?`group ${g.header.group}`:g.header.label},nodes:n,corners:a,cornerStart:i,nodeCount:e,elementCount:s,group:g.group,edgeRanges:f,layers:l,domain:null,fields:c,markers:d,sources:p}}function eS(t,e){return t.layers.map(s=>({layer:s,field:s.fields?.find(r=>r.name===e)||null})).filter(s=>s.field)}function dn(t){let e=t.fields.map(s=>({name:s.name,unit:s.unit,scope:"element",range:$p(s.values)}));for(let s of t.layers)for(let r of s.fields||[]){let n=e.find(i=>i.name===r.name),a=$p(r.values);n?n.scope==="layer"&&a&&(n.range=n.range?[Math.min(n.range[0],a[0]),Math.max(n.range[1],a[1])]:a):e.push({name:r.name,unit:r.unit,scope:"layer",range:a})}return e}var tS=2e-6,sS=3e-6,cb=3e38,wi=4294967295,lb=192,il=ft,al=48,rS=Object.freeze({edges:"copper",pieces:"layers",markers:!0,edgeWidth:1.25,edgeFadePx:3,edgeColor:"#14181d",edgeOpacity:.85,copperEdgeColor:"#7a3e0c",highlight:"#ff3b30",colorBy:null,colormap:Rs.fieldColormap,range:null,threshold:null});function sr(t){let e=String(t).replace(/^#/,"");if(!/^[0-9a-fA-F]{6}$/.test(e))throw new TypeError(`colour ${t} is not #rrggbb`);return[0,2,4].map(s=>Number.parseInt(e.slice(s,s+2),16)/255)}function db(t={},e=rS,s=null){let r={...e,...t||{}};if(Dr(r.colormap),sr(r.edgeColor),sr(r.highlight),sr(r.copperEdgeColor),r.edges===!0&&(r.edges="copper"),r.edges===!1&&(r.edges="off"),!["off","copper","all"].includes(r.edges))throw new TypeError(`edges must be off, copper or all, not ${r.edges}`);if(!["layers","domain","none"].includes(r.pieces))throw new TypeError(`pieces must be layers, domain or none, not ${r.pieces}`);for(let n of["edgeWidth","edgeFadePx"]){if(!(Number(r[n])>=0&&Number(r[n])<=32))throw new RangeError(`${n} must be in [0, 32]`);r[n]=Number(r[n])}if(r.edgeOpacity=Math.min(1,Math.max(0,Number(r.edgeOpacity))),r.range!=null&&!(Array.isArray(r.range)&&r.range.length===2&&r.range.every(Number.isFinite)))throw new TypeError("range is [min, max] or null");if(r.threshold!=null){let{value:n,hide:a="below",field:i=null}=r.threshold;if(!Number.isFinite(Number(n)))throw new TypeError("threshold.value must be a number");if(a!=="below"&&a!=="above")throw new TypeError("threshold.hide is below or above");r.threshold={value:Number(n),hide:a,field:i??null}}if(s){for(let n of[r.colorBy,r.threshold&&(r.threshold.field??r.colorBy)])if(n&&!dn(s).some(a=>a.name===n))throw new Error(`the mesh pack has no element field ${n}`);if(r.threshold&&!(r.threshold.field??r.colorBy))throw new Error("a threshold needs a field (threshold.field or colorBy)")}return r}function nS(t){let e=go[t%go.length],s=[.86,.87,.88];return e.map((r,n)=>r*.3+s[n]*.7)}function aS(t,e){let s=new Map;for(let r of t){let n=(e||[]).filter(d=>d.key===r&&(d.role===void 0||d.role==="copper"));if(!n.length)continue;let a=n[0],i=!!a.bottom,o=i?-1:1,c=i?a.zBottom??Math.min(...n.map(d=>d.z)):a.zTop??Math.max(...n.map(d=>d.z)),l=0;if(a.outer)for(let d of e)(d.role==="mask"||d.role==="paste"||d.role==="silk")&&!!d.faceDown===i&&(l=Math.max(l,o*(d.z-c)));s.set(r,{layerId:Number(a.layerId),face:c,sign:o,coat:l})}return s}var iS=`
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

const PALETTE = ${il}u;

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
  let t = clamp((value - view.range.x) / max(view.range.y - view.range.x, 1e-30), 0.0, 1.0) * ${ft-1}.0;
  let i = u32(floor(t));
  let j = min(i + 1u, ${ft-1}u);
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
`,oS={color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}},vi=class{constructor(e){this.renderer=e,this.device=e.device,this.pack=null,this.style=db(),this.selected=-1,this.viewScratch=new ArrayBuffer(lb),this.view=this.device.createBuffer({label:"mesh-view",size:lb,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.empty=this.storage(new Float32Array([cb,0,0,0]),"mesh-empty"),this.buffers=[],this.values=null,this.paletteData=Ws(this.style.colormap,ft)}get shown(){return!!this.pack}storage(e,s){let r=this.device.createBuffer({label:s,size:Math.max(16,Math.ceil(e.byteLength/4)*4),usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});return e.byteLength&&this.device.queue.writeBuffer(r,0,e.buffer,e.byteOffset,e.byteLength),r}pipelines(){if(this.compiled)return this.compiled;let{device:e,renderer:s}=this,r=Array.from({length:8},(o,c)=>({binding:c,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:c===0?"uniform":"read-only-storage"}}));this.layout=e.createBindGroupLayout({label:"mesh",entries:r});let n=e.createPipelineLayout({bindGroupLayouts:[this.layout]}),a=e.createShaderModule({label:"mesh",code:iS}),i=(o,c,l,{blend:d=!1,depthWrite:f=!1}={})=>e.createRenderPipeline({label:`mesh-${o}`,layout:n,vertex:{module:a,entryPoint:c},fragment:{module:a,entryPoint:l,targets:[{format:s.format,...d?{blend:oS}:{}}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:s.depthFormat,depthWriteEnabled:f,depthCompare:"greater-equal"},multisample:{count:s.sampleCount||1}});return this.compiled={pieces:i("pieces","vs_piece","fs_piece",{blend:!0,depthWrite:!0}),elements:i("elements","vs_element","fs_element",{blend:!0}),markers:i("markers","vs_marker","fs_marker",{blend:!0})},this.compiled}setPack(e){if(e===this.pack)return;if(this.release(),this.pack=e||null,this.selected=-1,!e){this.renderer.invalidate?.();return}this.slices=ab(e);let s=ib(e),r=u=>(this.buffers.push(u),u);this.nodes=r(this.storage(e.nodes,"mesh-nodes"));let n=new Uint32Array(e.cornerStart.length+e.corners.length+e.nodes.length);n.set(e.cornerStart,0),n.set(e.corners,e.cornerStart.length),n.set(new Uint32Array(e.nodes.buffer,e.nodes.byteOffset,e.nodes.length),e.cornerStart.length+e.corners.length),this.elementBases={corners:e.cornerStart.length,nodes:e.cornerStart.length+e.corners.length},this.elementData=r(this.storage(n,"mesh-element-data"));let a=cS(e);this.outlineStart=a.start,this.outlineCorners=r(this.storage(a.corners,"mesh-outline-corners")),this.outlineOwners=r(this.storage(a.owners,"mesh-outline-owners")),this.edgeRanges=e.edgeRanges.map(u=>({slot:this.slices.indexOf(u.sliceKey),first:a.start[u.first]*3,count:(a.start[u.first+u.count]-a.start[u.first])*3}));let i=e.layers.map(u=>({...u,tint:nS(s.indexOf(u.netKey))}));if(e.domain)for(let u of this.slices)i.push({...e.domain,sliceKey:u,tint:[.78,.79,.8],domain:!0});let o=i.reduce((u,g)=>u+g.vertices.length,0),c=i.reduce((u,g)=>u+g.triangles.length,0),l=new Int32Array(o),d=new Uint32Array(c),f=new Uint32Array(c/3);this.layers=[];let p=0,y=0;for(let u of i){l.set(u.vertices,p);let g=p/2;for(let m=0;m<u.triangles.length;m+=1)d[y+m]=u.triangles[m]+g;let h=lS(u,e);for(let m=0;m<u.element.length;m+=1)f[y/3+m]=(u.element[m]|h[m]<<29)>>>0;this.layers.push({sliceKey:u.sliceKey,tint:u.tint,domain:!!u.domain,fields:u.domain?[]:u.fields||[],elementBase:u.elementBase||0,first:y,count:u.triangles.length}),p+=u.vertices.length,y+=u.triangles.length}this.pieceVertices=r(this.storage(l,"mesh-piece-vertices")),this.pieceTriangles=r(this.storage(d,"mesh-piece-triangles")),this.pieceOwners=r(this.storage(f,"mesh-piece-owners"));let b=[];for(let u of e.markers)for(let g of u.sliceKeys)b.push(u.x*1e-9,-u.y*1e-9,u.radius*1e-9,this.slices.indexOf(g));this.ringCount=b.length/4,this.rings=r(this.storage(Float32Array.from(b),"mesh-markers")),this.placeCount=this.slices.length+this.layers.length,this.placeData=new Float32Array(this.placeCount*(al/4)),this.placeWords=new Uint32Array(this.placeData.buffer),this.table=r(this.device.createBuffer({label:"mesh-table",size:il*16+Math.max(al,this.placeData.byteLength),usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})),this.writePalette(),this.placements=null,this.placementsFor=null,this.bindGroups=null,this.applyStyle()}setStyle(e){let s=db(e,this.style,this.pack),r=s.colormap!==this.style.colormap;return this.style=s,r&&this.writePalette(),this.applyStyle(),this.style}setSelection(e){this.selected=Number.isInteger(e)&&e>=0?e:-1,this.renderer.invalidate?.()}writePalette(){this.paletteData=Ws(this.style.colormap,ft),this.table&&this.device.queue.writeBuffer(this.table,0,this.paletteData),this.renderer.invalidate?.()}valuesBuffer(){let{pack:e}=this;if(!this.style.colorBy&&!this.style.threshold)return this.values?.buffer||this.empty;if(this.values)return this.values.buffer;let s=[...e.fields.map(o=>({field:o,layer:null})),...this.layers.flatMap(o=>o.fields.map(c=>({field:c,layer:o})))],r=s.reduce((o,{field:c})=>o+c.values.length,0),n=new Float32Array(r+4).fill(cb),a=new Map,i=0;for(let{field:o,layer:c}of s){for(let l=0;l<o.values.length;l+=1)Number.isFinite(o.values[l])&&(n[i+l]=o.values[l]);a.set(c?`${this.layers.indexOf(c)}:${o.name}`:o.name,i),i+=o.values.length}return this.values={buffer:this.storage(n,"mesh-values"),bases:a,vertexBase:r},this.values.buffer}fieldBase(e){return(e&&this.values?.bases.get(e))??this.values?.vertexBase??0}layerBase(e,s){return(s?this.values?.bases.get(`${e}:${s}`):void 0)??wi}scopeOf(e){return!e||!this.pack?null:tr(this.pack,e)?"element":"layer"}colorRange(){let{colorBy:e,range:s}=this.style;return!e||!this.pack?[0,1]:s||dn(this.pack).find(r=>r.name===e)?.range||[0,1]}thresholdField(){let{threshold:e,colorBy:s}=this.style;return e?e.field??s:null}applyStyle(){if(!this.pack)return;this.pipelines();let e=this.valuesBuffer();if(this.bindGroups?.values===e){this.renderer.invalidate?.();return}let s=(r,n,a)=>this.device.createBindGroup({layout:this.layout,entries:[this.view,this.table,e,r,n,a,this.rings,this.elementData].map((i,o)=>({binding:o,resource:{buffer:i}}))});this.bindGroups={elements:s(this.nodes,this.outlineCorners,this.outlineOwners),pieces:s(this.pieceVertices,this.pieceTriangles,this.pieceOwners),values:e},this.renderer.invalidate?.()}slicePlacements(){let e=this.renderer.analytic?.slices||null;return this.placementsFor!==e&&(this.placements=aS(this.slices,e),this.placementsFor=e),this.placements}unmatchedSlices(){if(!this.pack)return[];let e=this.slicePlacements();return this.slices.filter(s=>!e.has(s))}sliceZ(e,s,r=!0){let n=this.slicePlacements().get(e);if(!n)return null;let a=s?.[n.layerId]||0;return n.face+a+n.sign*(n.coat+(r?sS:tS))}sliceShown(e,s){let r=this.slicePlacements().get(e);return!!r&&(!s||s.has(r.layerId))}encode(e,s,r,n){if(!this.pack||!this.bindGroups)return{draws:0,triangles:0};let a=this.pipelines(),{style:i}=this,o=this.placeData,c=this.placeWords,l=al/4,d=new Set,f=(T,S,A,N,R,_)=>{let C=T*l;o.set([S??0,A??0,N?1:0,0],C),o.set(R,C+4),c.set(_,C+8)};this.slices.forEach((T,S)=>{let A=this.sliceShown(T,n);f(S,this.sliceZ(T,r,!1),this.sliceZ(T,r,!0),A,[0,0,0,0],[wi,wi,0,0]),A&&d.add(S)});let p=this.scopeOf(i.colorBy)==="layer"?i.colorBy:null,y=this.scopeOf(this.thresholdField())==="layer"?this.thresholdField():null,b=[],u=i.pieces==="none"?"layers":i.pieces,g=i.pieces!=="none",h=g||i.edges!=="off";this.layers.forEach((T,S)=>{let A=this.slices.length+S,N=h&&u===(T.domain?"domain":"layers")&&this.sliceShown(T.sliceKey,n);f(A,this.sliceZ(T.sliceKey,r,!1),0,N,[...T.tint,1],[this.layerBase(S,p),this.layerBase(S,y),T.elementBase,g?1:0]),N&&T.count&&b.push({slot:A,layer:T})}),this.device.queue.writeBuffer(this.table,il*16,o),this.writeView(s,{colorLayer:p,limitLayer:y});let m=0,w=0;if(b.length){e.setPipeline(a.pieces),e.setBindGroup(0,this.bindGroups.pieces);for(let{slot:T,layer:S}of b)e.draw(S.count,1,S.first,T),m+=1,w+=S.count/3}let v=i.edges==="all"?this.edgeRanges.filter(T=>d.has(T.slot)&&T.count):[],x=this.selected;if(i.edges!=="all"&&x>=0&&x<this.pack.elementCount){let T=this.outlineStart[x]*3,S=(this.outlineStart[x+1]-this.outlineStart[x])*3;v=this.pack.edgeRanges.filter(N=>x>=N.first&&x<N.first+N.count).map(N=>({slot:this.slices.indexOf(N.sliceKey),first:T,count:S})).filter(N=>d.has(N.slot))}if(v.length){e.setPipeline(a.elements),e.setBindGroup(0,this.bindGroups.elements);for(let T of v)e.draw(T.count,1,T.first,T.slot),m+=1,w+=T.count/3}return i.markers&&this.ringCount&&d.size&&(e.setPipeline(a.markers),e.setBindGroup(0,this.bindGroups.elements),e.draw(6,this.ringCount),m+=1,w+=this.ringCount*2),{draws:m,triangles:w}}writeView(e,{colorLayer:s=null,limitLayer:r=null}={}){let n=new Float32Array(this.viewScratch),a=new Uint32Array(this.viewScratch),{style:i}=this;n.fill(0),n.set(e,0),n.set([this.renderer.canvas?.width||1,this.renderer.canvas?.height||1],16),n[18]=i.edgeWidth,n[19]=i.edgeFadePx,n.set([...sr(i.edgeColor),i.edgeOpacity],20),n.set([...sr(i.highlight),1],24),n.set(this.colorRange(),28),n[30]=i.threshold?.value??0,a[31]=this.selected>=0?this.selected:wi,a[32]=i.colorBy?s?3:1:0,a[33]=i.threshold?i.threshold.hide==="above"?2:1:0,a[34]=this.fieldBase(s?null:i.colorBy),a[35]=this.fieldBase(r?null:this.thresholdField()),a[36]=this.values?.vertexBase??0,a[37]=r?1:0,a[38]={off:0,copper:1,all:2}[i.edges],a[39]=this.elementBases?.corners??0,n.set([...sr(i.copperEdgeColor),.95],40),a[44]=this.elementBases?.nodes??0,this.device.queue.writeBuffer(this.view,0,this.viewScratch)}gpuMemoryBytes(){if(!this.pack)return 0;let e=this.view.size+(this.values?.buffer.size||0);for(let s of this.buffers)e+=s.size;return e}release(){for(let e of this.buffers)e.destroy();this.values?.buffer.destroy(),this.values=null,this.buffers=[],this.table=null,this.bindGroups=null,this.pack=null}destroy(){this.release(),this.view.destroy(),this.empty.destroy()}};function cS(t){let{corners:e,cornerStart:s,elementCount:r}=t,n=new Uint32Array(r+1);for(let c=0;c<r;c+=1)n[c+1]=n[c]+(s[c+1]-s[c]-2);let a=n[r],i=new Uint32Array(a*3),o=new Uint32Array(a);for(let c=0;c<r;c+=1){let l=s[c],d=s[c+1]-l,f=n[c];if(d===3){i.set(e.subarray(l,l+3),f*3),o[f]=(c|7<<29)>>>0;continue}let[p,y,b,u]=e.subarray(l,l+4);i.set([p,y,b],f*3),o[f]=(c|5<<29)>>>0,f+=1,i.set([p,b,u],f*3),o[f]=(c|3<<29)>>>0}return{start:n,corners:i,owners:o}}function lS(t,e){let{vertices:s,triangles:r,element:n}=t,a=r.length/3,i=new Int32Array(s.length/2),o=new Map;for(let p=0;p<i.length;p+=1){let y=`${s[p*2]},${s[p*2+1]}`,b=o.get(y);b===void 0&&o.set(y,b=o.size),i[p]=b}let c=o.size+1,l=(p,y)=>i[p]<i[y]?i[p]*c+i[y]:i[y]*c+i[p],d=new Map;for(let p=0;p<a;p+=1)for(let y=0;y<3;y+=1){let b=l(r[p*3+(y+1)%3],r[p*3+(y+2)%3]);d.set(b,(d.get(b)||0)+1)}let f=new Uint8Array(a);for(let p=0;p<a;p+=1){let y=n[p];for(let b=0;b<3;b+=1){let u=r[p*3+(b+1)%3],g=r[p*3+(b+2)%3];d.get(l(u,g))===1&&(dS(e,y,s[u*2],s[u*2+1],s[g*2],s[g*2+1])||(f[p]|=1<<b))}}return f}function dS(t,e,s,r,n,a){let i=t.cornerStart[e],o=t.cornerStart[e+1]-i;for(let c=0;c<o;c+=1){let l=t.corners[i+c]*2,d=t.corners[i+(c+1)%o]*2,[f,p,y,b]=[t.nodes[l],t.nodes[l+1],t.nodes[d],t.nodes[d+1]],u=Math.hypot(y-f,b-p)||1,g=(h,m)=>Math.abs((y-f)*(m-p)-(b-p)*(h-f))/u;if(g(s,r)<=2&&g(n,a)<=2)return!0}return!1}function ub(t){let e=new Map,s=null,r={},n=-1,a=null,i=u=>{let g=e.get(u);return g?.group?[...e].filter(([,h])=>h.group===g.group).map(([h,m])=>({key:h,pack:m})):[{key:u,pack:g}]},o=()=>{let u=t.renderer();return u?(u.meshOverlay??=new vi(u),u.meshOverlay):null},c=()=>s?a:null,l=u=>{let g=e.get(u);if(!g)return null;let h=Qp(g,u),m=o(),w=g.group?i(u).map(T=>T.key):null,v=u===s||!!(s&&w?.includes(s)),x=v&&m?.pack?Object.fromEntries([...m.slicePlacements()].map(([T,S])=>[T,S.layerId])):null;return{...h,groupMembers:w,shown:v,sliceLayers:x,unmatchedSlices:u===s&&m?m.unmatchedSlices():null}},d=()=>{let u=o(),g=c();if(!u||!g)return[];let h=t.visibleLayers();return u.slices.filter(m=>u.sliceShown(m,h))},f=u=>{let g=o(),h=g?.style.threshold,m=g?.thresholdField();if(!h||!m||!tr(u,m))return null;let w=tr(u,m).values;return v=>eb(h,w[v])},p=(u,g,h=null)=>{let m=nl(u,g);return m?{pack:s,...m,...h?{sliceKey:h}:{}}:null},y=u=>{n=Number.isInteger(u)?u:-1,o()?.setSelection(n)},b=u=>{let g=o();if(s=u!=null&&e.has(String(u))?String(u):null,n=-1,a=s?ob(i(s)):null,!g)return s?l(s):null;if(g.setPack(c()),s)try{g.setStyle(r)}catch{r={},g.setStyle({colorBy:null,threshold:null,range:null})}return s?l(s):null};return{async loadMeshPack(u,{key:g=null}={}){let h=await Jp(u instanceof Uint8Array?u:new Uint8Array(u)),m=String(g??(h.header.label||`mesh ${e.size+1}`));e.set(m,h);let w=s&&h.group&&e.get(s)?.group===h.group;return(m===s||w)&&b(s),l(m)},meshPacks(){return[...e.keys()].map(l)},setMeshPack:b,setMeshStyle(u){r={...r,...u||{}};let g=o();return!g||!c()?{...r}:g.setStyle(u||{})},setMeshSelection:y,meshElement(u){let g=c();return g?p(g,Number(u)):null},meshElementAt(u,g){let h=c(),m=o(),w=h&&m?t.worldRay(u,g):null;if(!w||Math.abs(w.direction[2])<1e-12)return null;let v=t.layerOffsets(),x=d().map(S=>({key:S,t:(m.sliceZ(S,v)-w.origin[2])/w.direction[2]})).filter(S=>S.t>0).sort((S,A)=>S.t-A.t),T=f(h);for(let{key:S,t:A}of x){let N=(w.origin[0]+A*w.direction[0])*1e9,R=-(w.origin[1]+A*w.direction[1])*1e9,_=h.edgeRanges.filter(P=>P.sliceKey===S),I=rb(h,N,R,P=>_.some(F=>P>=F.first&&P<F.first+F.count)&&(!T||T(P)));if(I<0)continue;let B=h.layers.filter(P=>P.sliceKey===S).map(P=>({layer:P,hit:nb(h,P,I,N,R)})).filter(P=>P.hit).map(({layer:P,hit:F})=>({netKey:P.netKey,piece:F.piece,...P.fields?.length?{fields:Object.fromEntries(P.fields.map(V=>{let W=V.values[I-(P.elementBase||0)];return[V.name,Number.isFinite(W)?W:null]}))}:{}}));return{...p(h,I,S),pointMm:[N/1e6,R/1e6],copper:B}}return null},meshWorst({field:u,count:g=20,order:h=null}={}){let m=c();return m?Zp(m,u,{count:g,order:h}):[]},frameMeshElement(u,{context:g=8,spanMm:h=null}={}){let m=c(),w=o(),v=m?nl(m,Number(u)):null,x=m?m.edgeRanges.filter(F=>Number(u)>=F.first&&Number(u)<F.first+F.count).map(F=>F.sliceKey):[],T=d(),S=x.find(F=>T.includes(F))||x[0]||T[0],A=S?w.sliceZ(S,t.layerOffsets()):null;if(!v||A==null)return!1;let[N,R,_,C]=v.boundsMm,I=(h??Math.max(_-N,C-R)*g)/2,[B,P]=v.centroidMm;return t.frame([(B-I)/1e3,-(P+I)/1e3,A,(B+I)/1e3,-(P-I)/1e3,A]),y(v.index),!0},meshMarkers(){let u=c(),g=o();if(!u||!g)return[];let h=t.layerOffsets(),m=new Set(d());return u.markers.map(w=>{let v=w.sliceKeys.find(T=>m.has(T)),x=v?g.sliceZ(v,h):null;return{...w,client:x==null?null:t.project([w.x*1e-9,-w.y*1e-9,x])}})},meshStats(){let u=t.renderer()?.meshOverlay;return{packs:e.size,shown:s,selection:n,gpuMemoryBytes:u?.gpuMemoryBytes()||0,unmatchedSlices:u?.unmatchedSlices()||[],style:u?.pack?u.style:{...r}}},unloadMeshPack(u){let g=String(u);e.delete(g),g===s&&b(null)}}}var uS=Object.freeze([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),fS=30,un=Object.freeze({restricted:{color:[.55,.57,.6,1],label:"Restricted"},loading:{color:[.7,.76,.82,1],label:"Loading\u2026"},building:{color:[.62,.72,.84,1],label:"Building 3D view\u2026"},missing:{color:[.78,.76,.7,1],label:"No 3D view"},failed:{color:[.86,.6,.56,1],label:"3D view failed"},unknown:{color:[.78,.76,.7,1],label:""}}),fb=Object.freeze([.001,0,0,0,0,.001,0,0,0,0,.001,0,0,0,0,1]);function rr(t,e){let s=new Array(16);for(let r=0;r<4;r+=1)for(let n=0;n<4;n+=1)s[r*4+n]=t[n]*e[r*4]+t[4+n]*e[r*4+1]+t[8+n]*e[r*4+2]+t[12+n]*e[r*4+3];return s}function hS([t,e,s]){return[1,0,0,0,0,1,0,0,0,0,1,0,t,e,s,1]}function pS([t,e,s]){return[t,0,0,0,0,e,0,0,0,0,s,0,0,0,0,1]}function ol(t,e){return rr(fb,rr(t,e))}function hb(t,e){return rr(t,e||uS)}function xi(t,e){let s=e.minMm,r=e.maxMm.map((n,a)=>Math.max(n-s[a],.2));return rr(fb,rr(t,rr(hS(s),pS(r))))}function pb(t){let e=Number(t?.[2])||0,s=Number(t?.[5])||0;return[1e3,0,0,0,0,1e3,0,0,0,0,1e3,0,0,0,-1e3*(e+s)/2+0,1]}function bb(t,e,s){return t.restricted?"restricted":!t.assetId||!e?"missing":s==="loaded"?null:s==="failed"?"failed":e.status==="ready"?e.bundleUrl?"loading":"building":un[e.status]?e.status:"unknown"}function cl(t){return!!(t&&t.status==="ready"&&t.bundleUrl)}function gb(t,e){return!t||t.bundleUrl!==e.bundleUrl||t.loadState==="failed"?"create":t.loadState==="waiting"&&cl(e)?"load":"keep"}function mb(t){return(t?.occurrences||[]).filter(e=>e.kind==="board"||e.kind==="entry"||e.restricted||(e.kind==="body"||e.kind==="part")&&e.model!=null)}function bS(t,e){if(!t)return[0,0,0];let s=Number(t.depth)||0,r=t.axis||[0,0,0],n=s*Math.max(0,Math.min(1,Number(e)||0))*fS;return[0,1,2].map(a=>(Number(r[a])||0)*n)}function yb(t,e,s){let r=bS(e,s);if(!r[0]&&!r[1]&&!r[2])return t;let n=[...t];return n[12]+=r[0],n[13]+=r[1],n[14]+=r[2],n}var vb=[.96,.62,.04,1],gS=[.22,.74,.97,1],mS=.45,yS=new Set(["waypoint","branch-point","auto"]),wS=new Set(["bend","clearance"]),St=t=>Array.isArray(t)?t:[],ps=t=>Number.isFinite(t),Mi=t=>!!(t&&t.length>=3&&ps(t[0])&&ps(t[1])&&ps(t[2])),xb=t=>Array.isArray(t)&&t.length>=3?[Number(t[0])||0,Number(t[1])||0,Number(t[2])||0,t.length>3?Math.max(0,Math.min(1,Number(t[3]))):1]:[...vb];function vS(t){let e=s=>ps(s)?s:0;return St(t).filter(s=>s?.radiusMm>0&&ps(s.radiusMm)).map(s=>({id:String(s.id??""),xMm:e(s.xMm),yMm:e(s.yMm),radiusMm:s.radiusMm,color:xb(s.color),ringMm:e(s.ringMm),layMm:e(s.layMm),phase:e(s.phase),cover:!!s.cover,...typeof s.pattern=="string"?{pattern:s.pattern}:{},...Array.isArray(s.wires)?{wires:s.wires}:{},...Array.isArray(s.trimMm)?{trimMm:s.trimMm.map(e)}:{},...Array.isArray(s.reachMm)?{reachMm:s.reachMm.map(e)}:{},...Array.isArray(s.endsMm)?{endsMm:s.endsMm.map(r=>Mi(r)?r:null)}:{}}))}var xS=.18,wb=.12;function Mb(t,e){let{selected:s,lit:r}=e??{},n=`${t.harness}/${t.strand??t.id}`,a=t.selected||!!(s?.has(n)||s?.has(`${t.harness}/${t.id}`)),i=a?gS:t.color||vb,o=t.preview?mS:ps(i[3])?i[3]:1;if(a)return[i[0],i[1],i[2],o];let c=l=>St(t.wires).some(d=>l.has(`${t.harness}/${d}`));return t.cover&&s?.size&&c(s)?o=wb:r&&!(t.strand?r.has(n):!t.cover&&c(r))&&(o=t.cover?wb:xS),[i[0],i[1],i[2],o]}function kb(t){let e=[];for(let s of St(t)){let r=s?.harness;if(typeof r=="string")for(let n of St(s.segments)){let a=n?.samplesMm;if(!Array.isArray(a)||a.length<6||a.length%3!==0||!a.every(ps))continue;let i=Number(n.radiusMm);i>0&&e.push({harness:r,id:String(n.id??e.length),samplesMm:[...a],radiusMm:i,color:xb(n.color),selected:!!n.selected,preview:!!n.preview,strands:vS(n.strands),nodes:St(n.nodes),...Array.isArray(n.leadMm)?{leadMm:n.leadMm.map(o=>ps(o)&&o>0?o:0)}:{},...n.box?.halfMm>0&&Mi(n.box.acrossMm)?{box:{halfMm:Number(n.box.halfMm),acrossMm:n.box.acrossMm}}:{},wires:St(n.wires)})}}return e}function Sb(t){let e=[],s=[];for(let r of St(t)){let n=r?.harness;if(typeof n=="string"){for(let a of St(r.handles))Mi(a?.positionMm)&&e.push({harness:n,id:String(a.id??`${n}:handle:${e.length}`),kind:yS.has(a.kind)?a.kind:"waypoint",positionMm:a.positionMm.slice(0,3).map(Number),selected:!!a.selected});for(let a of St(r.flags))!Mi(a?.atMm)||!wS.has(a.kind)||s.push({harness:n,id:String(a.id??`${n}:flag:${s.length}`),kind:a.kind,atMm:a.atMm.slice(0,3).map(Number),label:String(a.label??"")})}}return{handles:e,flags:s}}function Eb(t,e){return JSON.stringify([!!t,St(e)])}var MS=(t,e)=>t.length===e.length&&t.every((s,r)=>Math.abs(s-e[r])<1e-4);function kS(t,e){let s=new Array(16);for(let r=0;r<4;r+=1)for(let n=0;n<4;n+=1)s[r*4+n]=[0,1,2,3].reduce((a,i)=>a+t[i*4+n]*e[r*4+i],0);return s}function Tb(t,e){let s=new Map,r=new Map((t?.occurrences??[]).map(n=>[n.path,n.harnessMatrix??n.worldMatrix]));for(let n of e?.occurrences??[]){let a=r.get(n.path);a&&n.worldMatrix&&!MS(a,n.worldMatrix)&&s.set(n.path,kS(n.worldMatrix,Uo(a)))}return s}function Ab(t,e,s){let[r,n,a]=[e[3*s],e[3*s+1],e[3*s+2]];return[0,1,2].map(i=>t[i]*r+t[4+i]*n+t[8+i]*a+t[12+i]-e[3*s+i])}var SS=t=>t*t*(3-2*t);function ES(t,e,s){let r=t.length/3,n=[0];for(let o=1;o<r;o+=1)n.push(n[o-1]+Math.hypot(...[0,1,2].map(c=>t[3*o+c]-t[3*o-3+c])));let a=n[r-1]||1,i=[...t];for(let o=0;o<r;o+=1){let c=SS(n[o]/a);for(let[l,d]of[[e,1-c],[s,c]])l&&d&&Ab(l,t,o).forEach((f,p)=>{i[3*o+p]+=d*f})}return i}function Ib(t,e){return!e?.size||!Array.isArray(t)?t:t.map(s=>{let r=!1,n=(s.segments??[]).map(a=>{let[i,o]=[0,1].map(l=>e.get(a.ends?.[l])??null);if(!i&&!o)return a;r=!0;let c=(l,d)=>l&&d?d.map((f,p)=>f+Ab(l,d,0)[p]):d;return{...a,samplesMm:ES(a.samplesMm,i,o),...a.box?{box:{...a.box,acrossMm:c(i,a.box.acrossMm)}}:{},strands:a.strands?.map(l=>l.endsMm?{...l,endsMm:[c(i,l.endsMm[0]),c(o,l.endsMm[1])]}:l)}});return r?{...s,segments:n}:s})}var ki=class{constructor(e=3){this.atOnce=e,this.waiting=[],this.running=0,this.held=new Set}run(e,s){return new Promise((r,n)=>{this.waiting.push({design:e,task:s,resolve:r,reject:n}),this.next()})}next(){for(;this.running<this.atOnce;){let e=this.waiting.findIndex(({design:r})=>!this.held.has(r));if(e<0)return;let[s]=this.waiting.splice(e,1);this.start(s)}}async start({design:e,task:s,resolve:r,reject:n}){this.running+=1,this.held.add(e);try{await s(),r()}catch(a){n(a)}this.running-=1,this.held.delete(e),this.next()}};var dl=1e5,TS=10,_b=24,AS=16,IS=12,_S=15,RS=10,ll=8,NS=2,CS=t=>t<=0?0:t>=1?1:t*t*(3-2*t),Rb=(t,e)=>Math.hypot(e[0]-t[0],e[1]-t[1],e[2]-t[2]),fn=t=>t.ringMm>0&&t.layMm>0;function BS(t){let e=[],s=[];for(let u=0;u+2<t.samplesMm.length;u+=3){let g=[t.samplesMm[u],t.samplesMm[u+1],t.samplesMm[u+2]],h=e.length?Rb(e[e.length-1],g):0;e.length&&h<1e-6||(s.push(e.length?s[s.length-1]+h:0),e.push(g))}if(e.length<2)return null;let r=s[s.length-1],n=[0,1].map(u=>Math.min(r/4,t.leadMm?.[u]??0)),a=[0,1].map(u=>{let g=u?e[e.length-1]:e[0],h=Math.max(0,...t.strands.map(m=>m.endsMm?.[u]?Rb(m.endsMm[u],g):0));return Math.min((r-n[0]-n[1])/3,h?Math.max(_S,1.2*h):RS)}),i=s.map(u=>[u,!0]);for(let u=1;u<=ll;u+=1)i.push([n[0]+a[0]*u/ll,!0],[r-n[1]-a[1]*u/ll,!0]);n.forEach((u,g)=>{u&&i.push([g?r-u:u,!0])});let o=[0,1].map(u=>n[u]||t.strands.some(g=>g.endsMm?.[u])?n[u]+a[u]:0),c=t.strands.filter(fn).map(u=>u.layMm);if(c.length)for(let u=Math.min(...c)/IS,g=u;g<r;g+=u)i.push([g,!1]);i.sort((u,g)=>u[0]-g[0]||Number(g[1])-Number(u[1]));let l=[],d=[];for(let[u,g]of i){let h=l.length-1;h>=0&&u-l[h]<.001?d[h]||=g:(l.push(u),d.push(g))}let f=0,p=l.map(u=>{for(;f+2<e.length&&s[f+1]<u;)f+=1;let g=(u-s[f])/(s[f+1]-s[f]);return e[f].map((h,m)=>h+(e[f+1][m]-h)*g)}),y=bc(p),b=ph(p);return{points:p,arc:l,coarse:d,length:r,leads:n,fans:a,bare:o,n:b,b:p.map((u,g)=>tt(y[g],b[g]))}}function Nb(t,e){let s=fn(t)?(t.phase||0)+2*Math.PI*e/t.layMm:0;return fn(t)?[t.xMm+t.ringMm*Math.cos(s),t.yMm+t.ringMm*Math.sin(s)]:[t.xMm,t.yMm]}var OS=(t,e,[s,r])=>[0,1,2].map(n=>t.points[e][n]+s*t.n[e][n]+r*t.b[e][n]);function PS(t,e,s){let{points:r,arc:n,coarse:a,length:i,leads:o,fans:c,bare:l,n:d,b:f}=t,p=r.length-1,y=s.map((S,A)=>{if(!S)return null;let N=A?p:0,R=S.map((_,C)=>_-r[N][C]);return[d[N],f[N]].map(_=>R[0]*_[0]+R[1]*_[1]+R[2]*_[2])}),b=[0,1].map(S=>Math.max(e.trimMm?.[S]||0,e.cover?l[S]:0)),[u,g]=[b[0],i-b[1]];e.reachMm?[u,g]=e.reachMm[1]?[Math.max(0,i-e.reachMm[1]),i]:[0,Math.min(i,e.reachMm[0])]:g-u<NS&&([u,g]=[i/4,3*i/4]);let h=fn(e),m=[],w=(S,A,N,R)=>{let[_,C]=Nb(e,S);y.forEach((B,P)=>{let F=B?1-CS(((P?i-S:S)-o[P])/c[P]):0;F&&([_,C]=[_+(B[0]-_)*F,C+(B[1]-C)*F])});let I=(B,P)=>B[A][P]+(B[N][P]-B[A][P])*R;for(let B=0;B<3;B+=1)m.push(I(r,B)+_*I(d,B)+C*I(f,B))},v=S=>{let A=0;for(;A+1<p&&n[A+1]<S;)A+=1;w(S,A,A+1,(S-n[A])/(n[A+1]-n[A]))};u>0&&v(u);let[x,T]=[u>0?u+.001:-1,g<i?g-.001:i+1];for(let S=0;S<=p;S+=1)(h||a[S])&&n[S]>x&&n[S]<T&&w(n[S],S,S,0);return g<i&&v(g),m}var FS=(t,e)=>{let s=t.coarse.filter(Boolean).length;return e.reduce((r,n)=>r+(fn(n)?t.arc.length:s),0)};function LS(t){let e=new Map;for(let{tube:r,line:n}of t)n&&[0,n.points.length-1].forEach((a,i)=>{let o=r.nodes?.[i];if(o!=null)for(let c of r.strands){if(c.cover||c.endsMm?.[i])continue;let l=`${o} ${c.id}`;e.set(l,[...e.get(l)??[],OS(n,a,Nb(c,n.arc[a]))])}});let s=new Map;for(let[r,n]of e)n.length>1&&s.set(r,[0,1,2].map(a=>n.reduce((i,o)=>i+o[a],0)/n.length));return s}function Cb(t,e=dl){let s=0,r=t.map(i=>{let o=i.strands?.length?BS(i):null,c=o?FS(o,i.strands):0;return!o||s+c>e?{tube:i,line:null}:(s+=c,{tube:i,line:o})}),n=LS(r),a=[];for(let{tube:i,line:o}of r){if(!o){a.push({...i,ring:i.box?AS:_b,cover:!!i.box,strand:null});continue}for(let c of i.strands){let l=c.cover?[null,null]:[0,1].map(f=>c.endsMm?.[f]??n.get(`${i.nodes?.[f]} ${c.id}`)??null),d=PS(o,c,l);d.length<6||a.push({harness:i.harness,id:i.id,strand:c.cover?null:c.id,wires:c.wires??i.wires,samplesMm:d,radiusMm:c.radiusMm,color:c.color,...c.pattern?{pattern:c.pattern}:{},ring:c.cover?_b:TS,cover:!!c.cover,selected:i.selected,preview:i.preview})}}return{tubes:a,used:s}}function Bb(t,e,s,r,{right:n,up:a}){if(!(r>0))return[...t];let i=e/r,o=-s/r;return t.map((c,l)=>c+n[l]*i+a[l]*o)}function Ob(t,e,s=3){return Math.hypot(e[0]-t[0],e[1]-t[1])>=s}function Pb({harness:t,target:e,fromMm:s,startPx:r,basis:n,pxPerMm:a}){return{harness:t,target:{kind:e.kind,id:e.id},fromMm:[...s],pointMm:[...s],startPx:[...r],basis:{right:[...n.right],up:[...n.up]},pxPerMm:a,moved:!1}}function Fb(t,e,s=3){if(!t||!t.moved&&!Ob(t.startPx,e,s))return null;let r=Bb(t.fromMm,e[0]-t.startPx[0],e[1]-t.startPx[1],t.pxPerMm,t.basis);return{drag:{...t,moved:!0,pointMm:r},phase:t.moved?"move":"start"}}function Lb(t){return{harness:t.harness,target:t.target,fromMm:[...t.fromMm],pointMm:[...t.pointMm]}}function jS(t,e,s){let r=e[0]-t[0],n=e[1]-t[1],a=r*r+n*n,i=a>0?Math.max(0,Math.min(1,((s[0]-t[0])*r+(s[1]-t[1])*n)/a)):0;return{t:i,distance:Math.hypot(t[0]+i*r-s[0],t[1]+i*n-s[1])}}function jb(t,e,s,r,n=5){let a=null;return t.forEach((i,o)=>{let c=i.samplesMm,l=Math.floor(c.length/3),d=l?s([c[0],c[1],c[2]]):null;for(let f=0;f+1<l;f+=1){let p=[c[f*3+3],c[f*3+4],c[f*3+5]],y=s(p);if(d&&y){let{t:b,distance:u}=jS(d,y,e),g=[0,1,2].map(m=>c[f*3+m]+b*(p[m]-c[f*3+m])),h=n+i.radiusMm*r(g);u<=h&&(!a||u<a.distancePx)&&(a={index:o,sample:f,t:b,pointMm:g,distancePx:u})}d=y}}),a}var S8=512*1024*1024;var ng=230,Sl=document,Lt,K,et,Ni,Ci,Bi,Ki,Vi,Tt,Ti,gn,yt,Ge,qe,US,pn,mn,xe,bl,Me,Hi,qi,nt,ar,Fs,Et,xn,Ft,fe=t=>Sl.querySelector(t),Os=t=>Sl.querySelectorAll(t);function ag(t=document){Sl=t,Lt=fe("#app"),K=fe("#viewport"),et=fe("#schematic-viewport"),Ni=fe("#schematic-dom-layer"),Ci=fe("#schematic-flow-overlay"),Bi=fe("#bom-view"),Ki=fe("#status")||{set textContent(e){}},Vi=fe("#viewer-kind")||{set textContent(e){}},Tt=fe("#selection")||{set textContent(e){}},Ti=fe("#diagnostics")||{set innerHTML(e){}},gn=fe("#scene-stats"),yt=fe("#layers"),Ge=fe("#search-controls"),qe=fe("#view-controls"),nt=fe("#stackup-workspace-view"),US=fe("#fallback"),pn=fe("#panel-labels"),mn=fe("#schematic-labels"),xe=fe("#axis-gizmo"),bl=fe("#nav-gizmo"),Me=fe("#selection-card"),Hi=fe("#primary-heading"),qi=fe("#primary-description"),ar=fe("#mode-switch"),Fs=fe("#system-labels"),Et=fe("#move-gizmo"),xn=fe("#harness-overlay"),Ft=fe("#system-help"),Lt.classList.add("workspace-pcb")}var DS=Object.freeze([{role:"soldermask",side:"front",name:"F.Mask"},{role:"soldermask",side:"back",name:"B.Mask"},{role:"silkscreen",side:"front",name:"F.SilkS"},{role:"silkscreen",side:"back",name:"B.SilkS"},{role:"paste",side:"front",name:"F.Paste"},{role:"paste",side:"back",name:"B.Paste"}]),zS={soldermask:"#1f6b45",silkscreen:"#f2f2f2",paste:"#a0a3a8"},ig="prism.3d.navigationSensitivity";function GS(){try{let t=globalThis.localStorage?.getItem(ig);return t==null?xr:Dn(t)}catch{return xr}}function KS(t){try{globalThis.localStorage?.setItem(ig,String(t))}catch{}}function og(){return{workspace:"pcb",clickSelect:!0,mode:"3d",activeNetId:0,selectedFeatureId:0,selectedOccurrence:0,selectionAnchor:null,showBoard:!0,showComponents:!0,showPlaceholders:!0,realisticColors:!0,hiddenBoardLayers:[],isolateNet:!1,savedShowBoard:!0,savedShowComponents:!0,preIsolationShowBoard:null,separation:0,navigationSensitivity:GS(),dragging:!1,dragMode:"orbit",lastX:0,lastY:0,pointerStartX:0,pointerStartY:0,frameCpuMs:0,frameCpuP95Ms:0,frameIntervalMs:0,frameIntervalP95Ms:0,frameSamples:[],fps:0,frames:0,fpsAt:performance.now(),activeTab:"layers",selectedPageId:"",selectedSchematicFeature:null,schematicDragging:!1,schematicLastX:0,schematicLastY:0,schematicStartX:0,schematicStartY:0}}function fr(t={}){return{key:t.key??"board",topology:t.topology||window.__TOPOLOGY__||{},semanticGeometry:t.semanticGeometry||window.__SEMANTIC_GEOMETRY__||{},viewerReadiness:t.readiness||{stage:"semantic-ready",progress:100},assetCache:t.assetCache||null,deferComponents:!!t.deferComponents,scene:VS(),renderer:null,compareLayers:new Set,desiredCompareLayers:new Set,visible3dLayers:new Set,preIsolation3dLayers:null,preIsolationCompareLayers:null,highlightedNetIds:new Set,hiddenComponents:new Set,hiddenComponentRequest:null,loadedBytes:0,triangles:0,residentTileBytes:0,residentTileGpuBytes:0,residentTileTriangles:0,tileLoads:0,tileEvictions:0,tileSchedulerMs:0,lastTileScheduleAt:0,visibleTileIds:new Set,gpuBytes:0,analytic:null,analyticSource:null,analyticGeneration:0,asset:null,bundleUrl:"",loadState:"",abort:null}}function VS(){return{manifest:null,manifestUrl:"",layers:[],copperLayers:[],nets:[],features:new Map,tiles:new Map,loaded:new Set,loading:new Map,failed:new Map,residentTiles:new Map,componentFeatures:new Map,componentModelCounts:new Map,componentTier:"idle",componentFailures:0,componentRetryAt:0,componentEntries:[],componentsWantedAt:0,componentEvictions:0,runtimeBounds:null,layerZOffsets:new Float32Array(256),layerZOffsetSignature:""}}function cg(){return{key:"",started:0,from:new Map,current:new Map}}function lg(){return{phase:"idle",previous:new Set,target:new Set,previousOffsets:new Map,started:0}}function dg(){return{manifest:null,manifestUrl:"",pages:[],byId:new Map,activeNetUid:"",visiblePages:[],fitted:!1,rendererMode:new URLSearchParams(location.search).get("schematicRenderer")||"svg-dom",domFallbackReason:""}}var k=og(),E=fr(),M=null,He=cg(),de=lg(),X=dg(),Oi=[],HS=5e3,ug=3e3,fg=1e3;var U,we,wt,L,_e,ws=new Map,Pt=performance.now(),We=0,ir=0,Mn=null,Pi=null,Fi=null,ul=!1,$e=!1,gl=null,hr=()=>!0,yn=!0;function hg(t){let e=new Map((t.components||[]).map(r=>[r.uid,r])),s={};for(let r of t.terminals||[]){let n=r.net_uid;if(!n)continue;let a=e.get(r.component_uid)||{},i={designator:r.designator||a.designator||"",pin:r.pin||"",value:a.value||"",pcb_pad_id:r.pcb_pad_id||"",pcb_pad_source_uid:r.pcb_pad_source_uid||""};s[n]||(s[n]={terminals:[]});let o=s[n].terminals;o.some(c=>c.designator===i.designator&&c.pin===i.pin)||o.push(i)}return s}function qS(t,e=E){if(!t||!e.scene?.features)return 0;let s=t.pcb_pad_source_uid||"";if(!s&&t.pcb_pad_id&&(s=(e.topology?.physical_objects||[]).find(n=>n.uid===t.pcb_pad_id)?.source_ids?.[0]||""),!s)return 0;for(let[r,n]of e.scene.features.entries())if(n.sourceUid===s&&n.kind==="pad")return r;return 0}function El(t,e=E){return!t||!e.topology||!e.topology.components?null:e.topology.components.find(s=>s.designator===t)}function Si(t,e){for(let s of Object.keys(t))delete t[s];Object.assign(t,e)}function pg(){if(ir&&(cancelAnimationFrame(ir),ir=0),window.removeEventListener("keydown",zm),M){for(let t of M.boards.values())t.abort?.abort(),wn(t);M.scene.dispose(),M=null,E.renderer=null}wn(),Fo(),E.renderer?.dispose?.(),E.renderer=null,U=null,we?.dispose?.(),we=null,wt=null,Mn=null,hr=()=>!0,yn=!0}function bg(){return We+=1,pg(),Si(k,og()),E=fr(),Si(He,cg()),Si(de,lg()),Si(X,dg()),Oi=[],dt=null,ms=!1,or=!1,wl=NaN,vl=NaN,xl="",ys=null,Fe.at=0,Fe.movedAt=0,Fe.interactive=!1,Fe.key="",L=null,_e=null,ws=new Map,Pt=performance.now(),We}function gg(t){t===We&&(We+=1,pg())}function Ps(t){t!==We||ir||(ir=requestAnimationFrame(e=>{ir=0,l2(e,t)}))}function Le(t){return t===We}async function mg(t={}){let e=bg(),s={};if(E.topology=t.topology||window.__TOPOLOGY__||{},E.topology&&!E.topology.net_details&&(E.topology.net_details=hg(E.topology)),E.semanticGeometry=t.semanticGeometry||window.__SEMANTIC_GEOMETRY__||{},E.viewerReadiness=t.readiness||E.semanticGeometry.readiness||{stage:"semantic-ready",progress:100},Mn=typeof t.onSelectionChange=="function"?t.onSelectionChange:null,Fi=typeof t.onContextMenu=="function"?t.onContextMenu:null,Pi=typeof t.onViewStateChange=="function"?t.onViewStateChange:null,hr=typeof t.isActive=="function"?t.isActive:()=>!0,yn=t.workspaceScope!=="3d",E.assetCache=t.assetCache||null,k.gpuBudgetBytes=Xa,ag(t.root||document),!Lt||!K)throw new Error("Semantic viewer shell is missing required DOM nodes");return await HE(e,s,t.onPerformanceEvent),{performance:s,...$g(e),cameraState(){return L?{focus:[...L.targetFocus],azimuth:L.targetAzimuth,polar:L.targetPolar,distance:L.targetDistance,orthoScale:L.targetOrthoScale}:null},setCameraState(r){if(!L||!r||!Array.isArray(r.focus)||r.focus.length!==3)return!1;let n=[...r.focus,r.azimuth,r.polar,r.distance,r.orthoScale].map(Number);return n.every(Number.isFinite)?([L.targetFocus,L.targetAzimuth,L.targetPolar,L.targetDistance,L.targetOrthoScale]=[n.slice(0,3),...n.slice(3)],L.snap(),E.renderer?.invalidate?.(),!0):!1},...ub({renderer:()=>Le(e)?E.renderer:null,visibleLayers:()=>k.mode==="3d"?E.visible3dLayers:null,layerOffsets:()=>bn(),worldRay:hl,frame:r=>L?.frame(r),project:r=>gs(r,lt)}),selectOccurrence:VE,setHighlightedNetIds(r){E.highlightedNetIds=r,E.renderer?.setEmphasizedNetIds(r)},resize(){E.renderer?.resize(),U?.resize(),k.workspace==="pcb"&&k.mode==="layer"&&Dl()},setWorkspace(r){let n=r==="stackup"?"stackup":"pcb";k.workspace!==n&&Fm(n)},setHiddenComponents:Om,getComponentReferences(){return[...E.scene.componentFeatures.keys()]},async loadAnalyticPack(r,n={}){if(!E.renderer)return null;let a=performance.now();wn();let i=Math.round(performance.now()-a),o=++E.analyticGeneration,c=await Zc({renderer:E.renderer,layers:E.scene.layers,colorFor:d=>{let f=ji(d,E);return f.length>=4?f.slice(0,4):[...f,1]},bytes:r,wasm:n.wasm,toleranceNm:n.toleranceNm,nets:E.scene.manifest?.nets,features:E.scene.manifest?.objectFeatures,boardZOffsetMm:E.scene.manifest?.boardZOffsetMm});if(o!==E.analyticGeneration||!E.renderer)return c.analytic.destroy(),c.pack.free(),null;let l=performance.now();return E.renderer.setAnalytic(c.analytic),c.timings.attach=Math.round(performance.now()-l),E.analytic=c,E.analytic.timings={release:i,...E.analytic.timings},Ub()},setAnalyticOverlay(r){if(!E.analytic)return null;let n=zp(E.analytic,r);return E.reliefOptions&&Db(!1),n},setAnalyticRelief(r){return E.reliefOptions=r||null,Db(!0)},setAnalyticVectors(r){return E.analytic?tl(E.analytic,r):null},setAnalyticStyle(r){return E.analytic?Vp(E.analytic,r):null},analyticColormaps(){return{colormaps:Ic,defaults:Rs}},setClickSelect(r){k.clickSelect=r!==!1},analyticProbe(r,n){if(!E.analytic?.overlay||E.analytic.overlay.kind==="operation_values")return null;let a=hl(r,n);if(!a)return null;let i=k.mode==="3d"?E.visible3dLayers:null,o=bi(E.analytic,a,bn(),null,i,1);if(!o)return null;let{quantity:c,units:l}=E.analytic.overlay;return{value:o.value,quantity:c,units:l,sliceKey:o.sliceKey,boardMm:o.boardMm,world:o.world,marker:Zb(o.world)}},async analyticAt(r,n){if(!E.analytic)return null;let a=await Um(r,n);if(a?.kind!=="analytic")return null;let i=hl(r,n);if(!i||E.analytic.overlay?.kind==="operation_values")return sl(E.analytic,a.operationIndex);let o=bn(),c=Hp(E.analytic.pack.header,a.operationIndex),l=c&&bi(E.analytic,i,o,c)||bi(E.analytic,i,o),d=await sl(E.analytic,a.operationIndex,l);return l?{...d,marker:Zb(l.world)}:d},analyticStats:Ub,unloadAnalyticPack(){E.analyticGeneration+=1,wn()},setLodOverride(r){E.renderer?.setLodOverride(r)},projectComponent(r){return Dm(E,r,n=>gs(n,lt))},projectPoint(r){return gs(r,lt)},setViewMode:Sm,renderInset:p2,insetReady:wm,releaseInset(r){Ui.release(r)},insetBoard:()=>({scene:E.scene,topology:E.topology}),onSceneChange(r){return Di.add(r),()=>Di.delete(r)},insetStats(){return{...Ai,views:Ui.size,targets:[Se.width,Se.height]}},insetSettings(r){return Object.assign(Yb,r||{}),{...Yb}},gpuIdle(){return E.renderer?.device.queue.onSubmittedWorkDone()??Promise.resolve()},dispose(){KE(),gg(e)}}}function Ub(){let t=E.analytic;return t?{operations:t.operations,lowerMs:t.lowerMs,timings:t.timings,zOffset:t.zOffset,unmatched:t.unmatched,...t.analytic.stats()}:null}function Db(t){let e=E.renderer;if(!e)return null;let s=E.reliefOptions,r=E.analytic?.overlay;if(!s||!r||r.kind==="operation_values"){let i=e.relief?.ready;return e.relief?.release(),i&&t&&L.frame(vs()),e.invalidate?.(),null}let n=Gp(E.analytic).sort((i,o)=>o.cells-i.cells),a=n.find(i=>i.key===s.sliceKey)||n[0];return a?(e.relief??=new mi(E.analytic.analytic),e.relief.build(a.slice,{range:r.range,netId:Kp(E.scene.manifest?.nets,r.net),heightShare:s.heightShare}),t&&L.frame(e.relief.worldBounds()),e.invalidate?.(),{sliceKey:a.key,slices:n.map(i=>({key:i.key,layerId:i.layerId,cells:i.cells}))}):(e.relief?.release(),e.invalidate?.(),{sliceKey:null,slices:[]})}async function yg(t,e=E){return M?.boards.get(e.key)===e?(await WS(t,e)).slice():wg(t,e)}function WS(t,e){let s=M.downloads.get(t);return s||(s=wg(t,e),M.downloads.set(t,s),s.then(()=>M?.downloads.delete(t),()=>M?.downloads.delete(t))),s}async function wg(t,e){let s=yl(e);if(s)return new Uint8Array(await s(t));let r=await fetch(t,{cache:"default"});if(!r.ok)throw new Error(`Failed to load ${t}: ${r.status}`);return new Uint8Array(await r.arrayBuffer())}async function XS(t,e,s){let r=M&&De().find(y=>y!==t&&y.bundleUrl===t.bundleUrl&&y.analytic);if(r){let{pack:y,stackup:b}=r.analytic;return t.analyticSource={bytes:null,pack:y.again(),stackup:b,pool:null,attaching:!1,copyOf:r.analytic},t.scene.manifest=oo(y.header,b),!0}let n=t.semanticGeometry.assets||{};if(!n.analytic_pack)throw new Error("The analytic bundle names no pack");Dc(Ys());let a=performance.now(),[i,o]=await Promise.all([yg(n.analytic_pack,t),n.stackup?sm(n.stackup,t).catch(()=>null):null]);if(s.analytic_pack_fetch_ms=performance.now()-a,s.analytic_pack_bytes=i.byteLength,t.loadedBytes+=i.byteLength,!Le(e))return!1;let c=t.semanticGeometry.cache_key||"",l=t.assetCache&&c?await bp(t.assetCache,{cacheKey:c,wasmKey:$s(),toleranceNm:Ns}):!1;s.analytic_lowering_cached=l;let d=Zr.start(i,Ys(),l?1:si(ti));a=performance.now();let f=l?(await Cs(t.assetCache,{cacheKey:c,wasmKey:$s(),toleranceNm:Ns},[Yr])).get(Yr):null,p=f&&wp(f,d)||d&&await yp(d)||await Js(i);return s.analytic_pack_from_cache=!!f,s.analytic_pack_open_ms=performance.now()-a,s.analytic_pack_hosted=!!p.hosted,Le(e)?(t.analyticSource={bytes:i,pack:Gc(p),stackup:o,pool:d,attaching:!1,copyOf:null},t.scene.manifest=oo(p.header,o),!0):(p.free(),d?.close(),!1)}async function vg(t,e,s){let r=e.analyticSource,n=++e.analyticGeneration;e.renderer.stackupLooks=od(r.stackup);let a=e.semanticGeometry.cache_key||"",i={renderer:e.renderer,layers:e.scene.layers,colorFor:d=>{let f=ji(d,e);return f.length>=4?f.slice(0,4):[...f,1]},bytes:r.bytes,pack:r.pack,nets:e.scene.nets,cache:e.assetCache&&a?{store:e.assetCache,cacheKey:a}:null,pool:r.pool,copyOf:r.copyOf},o=performance.now(),c;r.attaching=!0;try{c=await Zc(i)}catch(d){throw r.attaching=!1,xg(e,r),d}r.attaching=!1;let l=r.pool;if(l&&c.pack.hosted){let d=()=>l.release();c.cacheWrites.then(d,d)}else l?.close();return r.pool=null,e.analyticSource===r&&(e.analyticSource=null),n!==e.analyticGeneration||!Le(t)||!e.renderer?(c.analytic.destroy(),c.pack.free(),null):(e.renderer.setAnalytic(c.analytic),c.stackup=r.stackup,e.analytic=c,s.analytic_board_ms=performance.now()-o,s.analytic_board=c.timings,yr(e.scene.manifest.bbox))}function xg(t=E,e=t.analyticSource){e&&(t.analyticSource===e&&(t.analyticSource=null),!e.attaching&&(e.pool?.close(),e.pool=null,e.pack?.free()))}function wn(t=E){xg(t),t.renderer?.relief?.destroy(),t.renderer&&(t.renderer.relief=null),t.renderer?.setAnalytic(null),t.analytic?.pack.free(),t.analytic=null,t.netPartCache=null,t.xrayKey=null}var $S="prism.system_scene.a0",zb="model-proxy",YS=[.42,.45,.5,1],JS=Object.freeze([1e3,0,0,0,0,0,-1e3,0,0,1e3,0,0,0,0,0,1]);function De(){return M?[...M.boards.values()].filter(t=>t.renderer&&t.loadState==="loaded"):[]}async function Mg(t={}){let e=bg();if(Mn=typeof t.onSelectionChange=="function"?t.onSelectionChange:null,Fi=typeof t.onContextMenu=="function"?t.onContextMenu:null,Pi=typeof t.onViewStateChange=="function"?t.onViewStateChange:null,hr=typeof t.isActive=="function"?t.isActive:()=>!0,yn=!1,k.gpuBudgetBytes=Xa,ag(t.root||document),!Lt||!K)throw new Error("Semantic viewer shell is missing required DOM nodes");if(typeof t.loadBundle!="function")throw new Error("A system scene needs a bundle loader");let s=await Pa.create(K);return Le(e)?(hs.prewarm(s.host),M={scene:s,loadBundle:t.loadBundle,loads:new ki,componentDecodes:new Map,onEmphasis:typeof t.onEmphasis=="function"?t.onEmphasis:null,onMove:typeof t.onMove=="function"?t.onMove:null,onHarness:typeof t.onHarness=="function"?t.onHarness:null,onModelError:typeof t.onModelError=="function"?t.onModelError:null,baseDescriptor:null,descriptor:null,move:ME(),gizmo:null,routeMode:!1,showHarnesses:!0,harnesses:[],harnessTubes:[],drawnHarnesses:new Map,harnessSignature:"",harnessMoved:"",harnessEmphasis:null,harnessDrag:null,harnessClicked:!1,harnessOverlay:{signature:"",items:[]},standInKey:null,bodyKey:null,showLabels:!0,explode:0,boards:new Map,models:new Map,downloads:new Map,groups:new Map,placed:[],placements:new Map,hiddenLayers:new Map,separation:new Map,bounds:null,framed:!1,snapped:!1,boardSelected:!1,inputs:new Map,emphasisSets:[],emphasisBounds:new Map,emphasisReport:null},E=fr({key:""}),L=new vr([-.1,-.1,-.01,.1,.1,.01]),L.setNavigationSensitivity(k.navigationSensitivity),zl(),Pm(),Nm(),Gm(),UE(),Ki.textContent="System scene",Ps(e),{...$g(e),focusPlacement:iE,selectBoardContext:ml,setEmphasisSets:bE,setSystemScene:QS,frameNetEmphasis:gE,frameAll:mE,setMoveAllowed:kE,setMoveMode:Li,setMoveSpace:Fg,setRouteMode:PE,setHarnessEmphasis:OE,previewPose:SE,cancelMove:Ol,getMoveState:()=>M?Pg():null,setAssemblyExplode:fE,setMoveSnap:hE,pickSurfaceAt:G2,setLabelsVisible:BE,setHelpVisible:Ug,isHelpVisible:()=>!!(Ft&&!Ft.hidden),frameBoard:yE,frameParts:wE,resize(){M?.scene.resize()},setLodOverride(r){for(let n of De())n.renderer.setLodOverride(r)},viewAxis(r,n=!1){!M||!["x","y","z"].includes(r)||(L.setAxis(r,!!n),M.bounds&&L.frame(M.bounds))},projectPoint(r,n){return Hb(r,n)},projectComponent(r,n){let a=M?.placements.get(String(n));return a?.board?Dm(a.board,r,i=>Hb(i,n)):null},dispose(){gg(e)}}):(s.dispose(),null)}function QS(t){if(!M)return;if(t?.schema!==$S)throw new Error(`Unsupported system scene schema: ${t?.schema||"missing"}`);M.baseDescriptor=t,M.harnesses=Array.isArray(t.harnesses)?t.harnesses:[],M.showHarnesses=t.showHarnesses!==!1;let e=M.move.target?(t.occurrences||[]).find(r=>r.path===M.move.target):null;e?!M.move.drag&&Bg(M.move.preview,e.pose)&&(M.move.preview=null):(M.move.drag=null,M.move.preview=null,M.move.target=null),M.descriptor=Og();let s=new Set;for(let r of t.assets||[]){s.add(r.assetId);let n=M.boards.get(r.assetId),a=gb(n,r);if(a!=="create"){n.asset=r,a==="load"&&Kb(n,We);continue}n&&Gb(r.assetId);let i=fr({key:r.assetId,topology:{},semanticGeometry:{},deferComponents:!0});Object.assign(i,{asset:r,bundleUrl:r.bundleUrl,loadState:"waiting",abort:null}),M.boards.set(r.assetId,i),cl(r)&&Kb(i,We)}for(let r of[...M.boards.keys()])s.has(r)||Gb(r);cr(),Dg(),M.move.enabled&&(Sn({quiet:!0}),At("sync"))}function Gb(t){let e=M.boards.get(t);e?.abort?.abort(),M.boards.delete(t),M.scene.removeAsset(t),e&&(wn(e),e.renderer=null),E===e&&Tl()}async function Kb(t,e){t.loadState="loading",t.abort=new AbortController,await M.loads.run(t.bundleUrl,()=>ZS(t,e))}async function ZS(t,e){let s=()=>Le(e)&&M?.boards.get(t.key)===t&&!t.abort.signal.aborted;if(!(!s()||t.loadState!=="loading"))try{let r=await M.loadBundle(t.bundleUrl,t.abort.signal);if(!s())return;t.topology=r.topology||{},t.topology.net_details||(t.topology.net_details=hg(t.topology)),t.semanticGeometry=r.semanticGeometry||{},t.viewerReadiness=r.readiness||t.semanticGeometry.readiness||{stage:"semantic-ready",progress:100},t.assetCache=r.assetCache||null;let n={};if(!await tm(t,e,n)||!s())return;t.renderer=M.scene.asset(t.key),t.renderer.setBarrels($o(t.scene.manifest.barrels,t.scene.manifest.layers)),t.renderer.setHiddenBoardLayers(k.hiddenBoardLayers),t.renderer.setPlaceholdersVisible(k.showPlaceholders),An(t);let a=await vg(e,t,n);if(!s())return;t.scene.runtimeBounds=a||yr(t.scene.manifest.bbox),t.renderer.setBoardBounds(t.scene.runtimeBounds),t.bundleToBoard=pb(t.scene.runtimeBounds),t.loadState="loaded",t.performance=n,cr(),Ji(e,t).catch(i=>console.warn("Failed to load components",i));return}catch(r){if(!s())return;console.warn(`[prism-semantic-viewer] system board ${t.key} failed to load`,r),t.loadState="failed",t.error=r?.message||String(r),M.scene.removeAsset(t.key),t.renderer=null,E===t&&Tl(),cr();return}}function cr({relabel:t=!0}={}){let e=M?.descriptor;if(!e)return;let s=Wi(),r=new Map((e.assets||[]).map(d=>[d.assetId,d])),n=new Map,a=[],i=new Map((e.occurrences||[]).map(d=>[d.path,d])),o=new Map,c=(d,f=new Set)=>{let p=o.get(d.path);if(p)return p;let y,b=d.parent!=null?i.get(d.parent):null;return b&&b!==d&&!f.has(b.path)?y=hb(c(b,new Set(f).add(d.path)),d.localMatrix):y=yb(d.worldMatrix,d.explode,M.explode),o.set(d.path,y),y};for(let d of mb(e)){let f=c(d);if(d.kind==="entry"&&!d.restricted){if(!d.boundsMm)continue;let x=xi(f,d.boundsMm),T=d.group?null:"loading",S=T?`stand-in:${T}`:null;S&&(M.scene.standIn(S,un[T].color),n.has(S)||n.set(S,[]),n.get(S).push({matrix:x,key:d.path,hiddenLayers:[],explode:null})),a.push({occurrence:d,world:f,rendererId:S,board:null,matrix:x,worldBounds:Bt(x,[0,0,0,1,1,1]),standIn:T,child:!1,parent:null,group:!!d.group});continue}let p=d.kind!=="board"&&!d.restricted?eE(d,f):null;if(p){n.has(p.rendererId)||n.set(p.rendererId,[]),n.get(p.rendererId).push({matrix:p.matrix,key:d.path,hiddenLayers:[],explode:null}),a.push({occurrence:d,world:f,rendererId:p.rendererId,board:null,matrix:p.matrix,worldBounds:p.worldBounds,standIn:null,model:!0,child:d.parent!=null,parent:d.parent??null,primitives:p.primitives});continue}if(d.kind==="body"||d.kind==="part")continue;let y=d.assetId?r.get(d.assetId):null,b=d.assetId?M.boards.get(d.assetId):null,u=bb(d,y,b?.loadState),g,h,m,w=y?.bundleToBoard??b?.bundleToBoard;if(!u&&b?.renderer&&w)g=b.key,h=ol(f,w),m=Bt(h,b.scene.runtimeBounds);else{if(!d.boundsMm)continue;let x=u||"loading";g=`stand-in:${x}`,M.scene.standIn(g,un[x].color),h=xi(f,d.boundsMm),m=Bt(h,[0,0,0,1,1,1])}n.has(g)||n.set(g,[]);let v=u?[]:[...M.hiddenLayers.get(d.path)||[]];n.get(g).push({matrix:h,key:d.path,hiddenLayers:v,explode:u?null:Rl(b,M.separation.get(d.path)||0)}),a.push({occurrence:d,world:f,rendererId:g,board:u?null:b,matrix:h,worldBounds:m,standIn:u,child:d.parent!=null,parent:d.parent??null})}for(let d of M.scene.assets.keys())n.has(d)||n.set(d,[]);M.scene.setOccurrences(n),M.groups=n;let l=M.placements;if(M.placed=a,M.placements=new Map(a.map(d=>[d.occurrence.path,d])),M.standInKey&&!M.placements.has(M.standInKey)&&(M.standInKey=null),M.bodyKey&&!M.placements.has(M.bodyKey)&&(M.bodyKey=null),t||!l)DE();else for(let d of a)d.label=l.get(d.occurrence.path)?.label;M.bounds=zs(a.map(d=>d.worldBounds)),M.bounds&&(L.sceneRadius=zt(M.bounds),M.framed||(L.frame(M.bounds),M.snapped||L.snap(),M.snapped=!0,a.some(d=>d.standIn==="loading")||(M.framed=!0)));for(let d of De())$i(d);s!=null&&(M.placements.get(s)?.board===E?k.selectedOccurrence=E.renderer.occurrenceKeys.indexOf(s):Tl()),Cg(),It()}function eE(t,e){let s=t.model;if(!s?.glbKey)return null;let r=Dt(e,s.matrixMm||lt),n=Xu(s,location.href),a=M.models.get(n.key);if(a||tE(n),a?.state==="ready"){let i=ol(r,JS);return{rendererId:`model:${n.key}`,matrix:i,primitives:a.primitives,worldBounds:Bt(i,a.bounds)}}if(s.boundsMm){M.scene.standIn(zb,YS);let i=xi(r,s.boundsMm);return{rendererId:zb,matrix:i,primitives:null,worldBounds:Bt(i,[0,0,0,1,1,1])}}return null}async function tE({key:t,url:e}){M.models.set(t,{state:"loading"});let s=We;try{let r=await zu(e,{fetchCache:"force-cache"});if(!Le(s)||!M)return;if(!r.primitives.length)throw new Error("no primitives");let n=M.scene.asset(`model:${t}`);n.model=!0,n.setLodOverride(ua);let a=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let i of r.primitives){for(let o=0;o<3;o+=1)a[o]=Math.min(a[o],i.bounds[o]),a[o+3]=Math.max(a[o+3],i.bounds[o+3]);n.addPrimitive(i,{kind:"component",layerId:0,material:i.material,color:i.material.baseColor})}n.setBoardBounds(a),M.models.set(t,{state:"ready",bounds:a,primitives:r.primitives})}catch(r){if(!Le(s)||!M)return;console.warn("[prism-semantic-viewer] model failed",t,r),M.models.set(t,{state:"failed"}),M.onModelError?.(r)}M?.descriptor&&cr()}function Wi(){return!M||!E.renderer||!kg()?null:E.renderer.occurrenceKeys[k.selectedOccurrence]??null}function Vb(){return M?M.bodyKey??M.standInKey??Wi():null}function kg(){return!!(k.selectedFeatureId||k.activeNetId||M?.boardSelected)}function Sg(t){if(E===t){M.standInKey=null,M.bodyKey=null;return}let e=$e;$e=!0;try{Ye()}finally{$e=e}M.standInKey=null,M.bodyKey=null,E=t,Je()}function Tl(){Ye(),E=fr({key:""}),Je()}function sE(t,e){let s=performance.now(),r=Math.max(0,t-Pt),n=Math.min(.05,(t-Pt)/1e3);if(Pt=t,!L)return;if(!hr()){Ps(e);return}M.move.stale&&kn(),L.update(n),M.scene.resize(),_e={layerId:0,viewport:{x:0,y:0,width:K.width,height:K.height},matrix:L.matrix(K.width,K.height,!1),lod:im(K.height/Math.min(devicePixelRatio||1,2),!1)};let a=br(),i=Il(),o=De().filter(d=>d.renderer?.occurrenceCount).length>1?d2:void 0,c=ym(t,i?cE():""),l=new Map;for(let d of De()){let f=Xi(d);mm(i?f:null,d);let p=d.analytic?Rg(d):0,y=d.analytic?dE(d,p):_g(d);d.scene.copperRealism!==lr(d)&&An(d),d.renderer.setInnerCopperMode(rm(!k.showBoard||Ng(d)||i,f.size>0)),d.renderer.dimCopper=a;let b=d===E;l.set(d.renderer,{activeNetId:b?k.activeNetId:0,selectedFeatureId:b?k.selectedFeatureId:0,time:t/1e3,layerOffsets:y,visibleLayers:d.visible3dLayers,showBoard:k.showBoard&&!i,showComponents:k.showComponents,xray:i,quiet:i&&!f.size,haze:o,xrayParts:i?d.xrayParts:null,highlight:i&&f.size>0,pingAge:c,showPaste:p===0,componentOpacity:i?Ul:ge(1-p/.1,0,1),boardOpacity:i?gm:a?.34:1-p*.72,isolateNet:k.isolateNet,compareMode:!1,compareOffsets:new Map,layerAlphas:null,visibleTileIds:d.visibleTileIds})}M.inputs=l,M.scene.setSelectedOccurrence(E.renderer&&kg()?E.renderer.occurrenceBase+k.selectedOccurrence:-1),GE(t,l,a,i?c:null)&&(M.scene.render(_e,d=>l.get(d)||Tg(d,t),{interactive:Ne.interactive}),M.scene.host?.prewarmInteractive?.(),nr(),zE()),jE(),TE(),t2(t),Ml(r,performance.now()-s),kl(t),Ps(e)}function Eg(t){return{activeNetId:0,selectedFeatureId:0,time:t/1e3,visibleLayers:new Set,showBoard:!0,showComponents:!1,componentOpacity:1,boardOpacity:1,isolateNet:!1}}function rE(t){let e=Il();return{...Eg(t),showBoard:!1,showComponents:!0,...e?{xray:e,componentOpacity:Ul}:{}}}function Tg(t,e){return t.model?rE(e):Eg(e)}function nE(t,e){let s=performance.now();return M.scene.pick(_e,t,e,r=>M.inputs.get(r)||Tg(r,s))}function aE(t){let e=t.occurrenceKey!=null?M.placements.get(t.occurrenceKey):null;if(!e)return Ye();let s=e.parent!=null?e.occurrence.path:null,n=e.board&&t.featureId&&!M.move.enabled?e:Al(t.occurrenceKey);if(!n)return Ye();if(n.standIn)return Ag(n);if(!n.board){Ig(n),ml(s);return}let a=n.board;if(k.isolateNet&&!oE(a,n.occurrence.path,t.featureId))return Ye();Sg(a),k.selectedOccurrence=a.renderer.occurrenceKeys.indexOf(n.occurrence.path),t.featureId&&!M.move.enabled?js(t.featureId,!0):ml(s)}function Al(t){let e=t!=null?M?.placements.get(String(t))??null:null,s=new Set;for(;e?.parent&&!s.has(e.parent);)s.add(e.parent),e=M.placements.get(e.parent)??null;return e??null}function iE(t){let e=Al(t);return e?e.standIn?(Ag(e),"stand-in"):e.board?(Sg(e.board),k.selectedOccurrence=E.renderer.occurrenceKeys.indexOf(e.occurrence.path),"board"):(Ig(e),"board"):null}function Ag(t){let e=$e;$e=!0;try{Ye()}finally{$e=e}M.standInKey=t.occurrence.path,M.bodyKey=null,M.move.enabled&&Sn(),$e||Mn?.({kind:"board",sourceContext:"3D",occurrence:t.occurrence.path,standIn:t.standIn})}function Ig(t){if(!M)return;let e=$e;$e=!0;try{Ye()}finally{$e=e}E=fr({key:""}),Je(),M.standInKey=null,M.bodyKey=t.occurrence.path,M.move.enabled&&Sn()}function ml(t=null){let e=M?.bodyKey!=null?M.placements.get(M.bodyKey)??null:null,s=k.selectedOccurrence,r=$e;$e=!0;try{Ye()}finally{$e=r}k.selectedOccurrence=s,M&&(M.bodyKey=e&&!e.standIn?e.occurrence.path:null,M.boardSelected=!e),Yi({kind:"board",sourceContext:"3D"},t)}function oE(t,e,s){let r=Number(t.scene.features.get(Number(s))?.netId)||0;if(!r)return!1;let n=t.renderer.occurrenceKeys.indexOf(e);return n<0?!1:t.renderer.occurrenceEmphasis?.[n]?.has(r)?!0:t===E&&n===k.selectedOccurrence&&r===Number(k.activeNetId)}function Hb(t,e){let s=M?.placements.get(String(e));return s?gs(t,s.matrix):null}function Xi(t=E){if(!M)return vn();let e=new Set(t===E?vn():[]);for(let s of t.renderer?.occurrenceEmphasis||[])if(s)for(let r of s.keys())e.add(Number(r));return e}function Il(){return!!M&&De().some(t=>t.analytic&&t.renderer?.stencil&&Xi(t).size>0)}function cE(){return De().map(t=>`${t.key}:${[...Xi(t)].sort((e,s)=>e-s).join(",")}`).join("|")}function $i(t){let e=M.groups.get(t.key)||[],s=new Set;for(let r of t.scene.copperLayers){let n=Number(r.id);e.some(a=>!M.hiddenLayers.get(a.key)?.has(n))&&s.add(n)}if(k.isolateNet){let r=new Set;for(let n of Xi(t))for(let a of Gl(n,t))r.add(a);t.visible3dLayers=r.size?new Set([...s].filter(n=>r.has(n))):s}else t.visible3dLayers=s}function _l(t,e){let s=t??(M.groups.get(E.key)||[]).map(r=>r.key);for(let r of s){let n=new Set(M.hiddenLayers.get(String(r))||[]);e(n,M.placements.get(String(r))?.board),M.hiddenLayers.set(String(r),n)}for(let r of De()){let n=M.groups.get(r.key)||[];for(let a of n)a.hiddenLayers=[...M.hiddenLayers.get(a.key)||[]];r.renderer.setOccurrenceHiddenLayers(n.map(a=>a.hiddenLayers)),$i(r)}Je(),It()}function lE(){let t=Wi();if(t==null||!k.activeNetId)return;let e=Gl(k.activeNetId,E);e.size&&_l([t],s=>{s.clear();for(let r of E.scene.copperLayers)e.has(Number(r.id))||s.add(Number(r.id))})}function _g(t){if(t.scene.layerSteps)return t.scene.layerSteps;let e=new Float32Array(256),s=(t.scene.copperLayers.length-1)/2;return t.scene.copperLayers.forEach((r,n)=>{e[Number(r.id)]=s-n}),t.scene.layerSteps=e,e}function Rg(t){let e=(M.groups.get(t.key)||[])[0]?.key;return e==null?0:M.separation.get(e)||0}function dE(t,e){let s=Rl(t,e)[0],r=`${s}:${t.scene.copperLayers.length}`;if(t.scene.analyticOffsets??=new Float32Array(256),t.scene.analyticOffsetSignature===r)return t.scene.analyticOffsets;let n=_g(t);for(let a=0;a<n.length;a+=1)t.scene.analyticOffsets[a]=n[a]*s;return t.scene.analyticOffsetSignature=r,t.scene.analyticOffsets}function Rl(t,e){let s=t?.scene.runtimeBounds,r=s?Math.hypot((s[3]-s[0])*1e3,(s[4]-s[1])*1e3):0;return[e*e*ge(r*.12,8,25)/1e3,e<.0999?1:0,1-e*.72,1]}function Ng(t){return(M.groups.get(t.key)||[]).some(e=>(M.separation.get(e.key)||0)>.001)}function uE(t,e){let s=e!=null?[String(e)]:(M.groups.get(E.key)||[]).map(r=>r.key);for(let r of s)M.separation.set(r,t);for(let r of De()){let n=M.groups.get(r.key)||[];r.renderer.setOccurrenceExplode(n.map(a=>Rl(r,M.separation.get(a.key)||0)))}It()}function fE(t){if(!M)return;let e=ge(Number(t)||0,0,1);e!==M.explode&&(M.explode=e,cr({relabel:!1}))}function hE(t){M&&(M.move.snap=oa(t,M.move.snap))}function pE(){return M.placed.map(t=>{let e=M.hiddenLayers.get(t.occurrence.path)||new Set,s=t.board;return{key:t.occurrence.path,name:t.occurrence.label||t.occurrence.displayPath||t.occurrence.path,standIn:t.standIn||null,separation:M.separation.get(t.occurrence.path)||0,layers:s?s.scene.copperLayers.map(r=>({id:Number(r.id),name:String(r.name),color:Zi(Qi(r,s)),visible:!e.has(Number(r.id))})):[]}})}function bE(t){return M?(M.emphasisSets=t,Cg()):null}function Cg(){if(!M)return[];let t=new Map;for(let[a,i]of M.groups)t.set(a,i.map(()=>null));let e=new Map;for(let a of M.groups.values())a.forEach((i,o)=>e.set(i.key,o));M.emphasisBounds=new Map;let s=M.emphasisSets.map(a=>{let i={key:a.key,color:a.color,lit:0,unresolved:[]},o=[];M.emphasisBounds.set(a.key,o);for(let c of a.members){let l=M.placements.get(c.occurrence),d=l?.board;if(!d){let g=l?l.standIn==="loading"||l.standIn==="building"?"loading":l.standIn==="restricted"?"restricted":"not-drawn":"not-drawn";i.unresolved.push({occurrence:c.occurrence,net:c.net,reason:g});continue}let f=ks(d.scene.nets,c.net),p=Number(f?.id)||0;if(!p){i.unresolved.push({occurrence:c.occurrence,net:c.net,reason:"unknown-net"});continue}let y=t.get(d.key),b=e.get(c.occurrence);if(!y||b==null)continue;y[b]=y[b]||new Map,y[b].has(p)||y[b].set(p,a.mark),i.lit+=1;let u=Ds(f.boundsMm);u&&o.push({occurrence:c.occurrence,box:Bt(l.matrix,u)})}return i}),r=M.emphasisSets.length>0;for(let a of De())a.renderer.setOccurrenceEmphasis(r&&t.get(a.key)||null,{dimCopper:r});if(k.isolateNet)for(let a of De())$i(a);let n=JSON.stringify(s)!==JSON.stringify(M.emphasisReport);return M.emphasisReport=s,n&&M.onEmphasis?.(s),s}function gE(t=null,e=null){let s=[];for(let[n,a]of M?.emphasisBounds||[])if(!(t!=null&&n!==String(t)))for(let i of a)(e==null||i.occurrence===e)&&s.push(i.box);let r=zs(s);return r?(L.frame(r),!0):!1}function mE(){M?.bounds&&L.frame(M.bounds)}function yE(t){let e=M?.placements.get(String(t));return e&&L.frame(e.worldBounds),!!e}function wE(t){let e=[];for(let r of Array.isArray(t)?t:[]){let n=M?.placements.get(String(r?.occurrence));if(n&&!r?.reference){n.worldBounds&&e.push(n.worldBounds);continue}let a=n?.board?.scene.componentFeatures.get(String(r?.reference)),i=a?n.board.scene.features.get(Number(a.featureId))?.bounds:null;i&&e.push(Bt(n.matrix,i))}let s=zs(e);return s?(L.frame(s),!0):!1}var Nl=.001,vE=90,qb=["#e5484d","#30a46c","#3e63dd"],fl=["X","Y","Z"],xE="http://www.w3.org/2000/svg";function Bg(t,e){if(!t||!e)return!1;let s=ds(t),r=ds(e),n=[...s.translationMm,...s.rotation],a=[...r.translationMm,...r.rotation];return n.every((i,o)=>Math.abs(i-a[o])<1e-6)}function ME(){return{allowed:!1,enabled:!1,space:"world",target:null,preview:null,drag:null,snap:{...ls}}}function Og(){let t=M.baseDescriptor;return!t||!M.move.target||!M.move.preview?t:nf(t,M.move.target,M.move.preview)}function kn(){M.move.stale=!1,M.move.drag&&(Ne.dragged=!0),M.baseDescriptor&&(M.descriptor=Og(),cr({relabel:!1}),Dg())}function Cl(){let t=M.move.target;return t?M.baseDescriptor?.occurrences.find(e=>e.path===t)??null:null}function Pg(){let t=M.move,e=Cl();return{allowed:t.allowed,enabled:t.enabled,space:t.space,snap:{...t.snap},dragging:!!t.drag,target:e?{occurrence:e.path,instanceId:e.instanceId,displayPath:e.displayPath,label:e.label,kind:e.kind,restricted:!!e.restricted,pose:ds(t.preview??e.pose),source:t.preview?"manual":e.pose?.source??"default",unsaved:!!t.preview}:null}}function At(t){M.onMove?.({phase:t,...Pg()})}function kE(t){M.move.allowed=!!t,M.move.allowed||pr(),!M.move.allowed&&M.move.enabled&&Li(!1)}function Li(t,{space:e}={}){let s=!!t&&M.move.allowed;s!==M.move.enabled&&(s||Lg(),M.move.enabled=s,e&&(M.move.space=e==="local"?"local":"world"),s&&(M.boardSelected=!0,Sn({quiet:!0})),At("mode"))}function Fg(t){M.move.space=t==="local"?"local":"world",At("mode")}function Bl(){return M.bodyKey??M.standInKey??Wi()}function Sn({quiet:t=!1}={}){if(!M)return;let e=Bl(),s=Al(e)?.occurrence.path??e,r=M.move.enabled&&s!=null?rf(M.baseDescriptor,s):null,n=r?.movable===!0&&r.parent==null?r.path:null;n!==M.move.target&&(Lg(),M.move.target=n,t||At("target"))}function Lg(){let t=!!M.move.preview;M.move.drag=null,M.move.preview=null,M.move.target=null,t&&kn()}function SE(t){M?.move.target&&(M.move.preview=t?ds(t):null,kn(),At("preview"))}function Ol(){!M||!M.move.preview&&!M.move.drag||(M.move.drag=null,M.move.preview=null,kn(),At("cancel"))}function EE(){let t=`${M.move.target}/`,e=zs(M.placed.filter(s=>s.occurrence.path===M.move.target||s.occurrence.path.startsWith(t)).map(s=>s.worldBounds));return e?[0,1,2].map(s=>(e[s]+e[s+3])/2/Nl):null}function bs(t){if(!_e)return null;let e=da(_e.matrix,me(t,Nl),_e.viewport);if(!e)return null;let s=K.getBoundingClientRect();return[e.x*s.width/K.width,e.y*s.height/K.height]}function TE(){let t=Et;if(!t)return;let e=M?.move.enabled?Cl():null,s=e&&typeof e.move=="object"?e.move:null,r=s?M.move.preview??e.pose:null,n=M?.move.enabled&&e&&_e?s?.pivot==="origin"?[...r.translationMm]:EE():null,a=n?bs(n):null;if(!a){t.toggleAttribute("hidden",!0),M&&(M.gizmo=null);return}t.toggleAttribute("hidden",!1),t.firstChild||AE(t);let{right:i,back:o}=L.basis(),c=bs(Ae(n,i)),l=c?Math.hypot(c[0]-a[0],c[1]-a[1]):0;if(!(l>1e-6)){t.toggleAttribute("hidden",!0);return}let d=vE/l,f=e?M.move.preview??e.pose:null,p=f&&(s||M.move.space==="local")?ef(f):Lo,y=[];p.forEach((u,g)=>{let h=bs(Ae(n,me(u,d))),m=t.querySelector(`[data-part="t${g}"]`),w=h&&Math.hypot(h[0]-a[0],h[1]-a[1])>12&&(!s||(s.translate||[]).includes(g));if(m.style.display=w?"":"none",w){let A=m.querySelector("line");A.setAttribute("x1",a[0]),A.setAttribute("y1",a[1]),A.setAttribute("x2",h[0]),A.setAttribute("y2",h[1]),m.querySelector("circle").setAttribute("cx",h[0]),m.querySelector("circle").setAttribute("cy",h[1]),m.querySelector("text").setAttribute("x",h[0]+9),m.querySelector("text").setAttribute("y",h[1]-7)}let v=af(u),x=tt(u,v),T=[];for(let A=0;A<=64;A+=1){let N=A/64*Math.PI*2,R=bs(Ae(n,me(Ae(me(v,Math.cos(N)),me(x,Math.sin(N))),d*.7)));R&&T.push(`${R[0].toFixed(1)},${R[1].toFixed(1)}`)}let S=t.querySelector(`[data-part="r${g}"]`);S.setAttribute("points",T.join(" ")),S.style.display=s&&!(s.rotate||[]).includes(g)?"none":"",y.push({axis:u,pxPerMm:h?[(h[0]-a[0])/d,(h[1]-a[1])/d]:[0,0]})});let b=t.querySelector('[data-part="pivot"]');b.setAttribute("cx",a[0]),b.setAttribute("cy",a[1]),M.gizmo={center:a,pivot:n,handles:y,back:o,limits:s}}function AE(t){let e=(s,r)=>{let n=document.createElementNS(xE,s);for(let[a,i]of Object.entries(r))n.setAttribute(a,i);return n};qb.forEach((s,r)=>{let n=e("polyline",{"data-part":`r${r}`,class:"ring",stroke:s,fill:"none"}),a=e("title",{});a.textContent=`Rotate about ${fl[r]}`,n.append(a),t.append(n)}),qb.forEach((s,r)=>{let n=e("g",{"data-part":`t${r}`,class:"arrow",stroke:s,fill:s}),a=e("title",{});a.textContent=`Move along ${fl[r]}`;let i=e("text",{stroke:"none"});i.textContent=fl[r],n.append(a,e("line",{}),e("circle",{r:6}),i),t.append(n)}),t.append(e("circle",{"data-part":"pivot",r:4,class:"pivot"})),t.append(e("text",{"data-part":"readout",class:"readout"})),t.addEventListener("pointerdown",IE),t.addEventListener("pointermove",_E),t.addEventListener("pointerup",NE),t.addEventListener("pointercancel",()=>jg())}function IE(t){let e=t.target.closest?.("[data-part]")?.dataset.part;if(!M||!e||!M.gizmo||!/^[tr][012]$/.test(e))return;let s=Cl();if(!s)return;t.preventDefault(),t.stopPropagation();let r=M.gizmo.limits;if(r&&!((e[0]==="t"?r.translate:r.rotate)||[]).includes(Number(e[1])))return;let n=Et.getBoundingClientRect();M.move.drag={kind:e[0]==="t"?"translate":"rotate",snapDeg:r?.rotateSnapDeg??null,handle:M.gizmo.handles[Number(e[1])],start:[t.clientX-n.left,t.clientY-n.top],startPose:ds(M.move.preview??s.pose),hadPreview:!!M.move.preview,center:M.gizmo.center,pivot:M.gizmo.pivot,back:M.gizmo.back,changed:!1};try{Et.setPointerCapture(t.pointerId)}catch{}}function _E(t){let e=M?.move.drag;if(!e)return;let s=Et.getBoundingClientRect(),r=[t.clientX-s.left,t.clientY-s.top],n=t.shiftKey,a=jo(M.move.snap),i,o;if(e.kind==="translate"){let c=n?a.fineMm:a.mm,l=Do(Ju([r[0]-e.start[0],r[1]-e.start[1]],e.handle.pxPerMm),c);i=tf(e.startPose,e.handle.axis,l),o=`${l>=0?"+":""}${l.toFixed(n||c<1?1:0)} mm`}else{let c=Zu(e.handle.axis,e.back,Qu(e.center,e.start,r))*180/Math.PI,l=e.snapDeg??(n?a.fineDeg:a.deg),d=Do(c,l);i=sf(e.startPose,e.handle.axis,d*Math.PI/180,e.pivot),o=`${d>=0?"+":""}${d.toFixed(0)}\xB0`}e.changed=e.changed||!Bg(i,e.startPose),M.move.preview=ds(i),RE(o,r),M.move.stale=!0,At("preview")}function RE(t,e){let s=Et.querySelector('[data-part="readout"]');s.textContent=t,s.setAttribute("x",e[0]+14),s.setAttribute("y",e[1]-10)}function NE(t){let e=M?.move.drag;e&&(Et.hasPointerCapture?.(t.pointerId)&&Et.releasePointerCapture(t.pointerId),M.move.drag=null,Et.querySelector('[data-part="readout"]').textContent="",e.changed?At("commit"):e.hadPreview||Ol())}function jg(){let t=M?.move.drag;return t?(M.move.drag=null,M.move.preview=t.hadPreview?t.startPose:null,Et.querySelector('[data-part="readout"]').textContent="",kn(),At("cancel"),!0):!1}function CE(t,e){let s=M.move;if(e==="escape"){if(Ft&&!Ft.hidden)Ft.hidden=!0;else if(!pr()){if(!jg())if(s.preview)Ol();else if(s.enabled)Li(!1);else return!1}return!0}if(e==="m"&&s.allowed)Li(!s.enabled);else if(e==="l"&&s.enabled)Fg(s.space==="world"?"local":"world");else if(e==="enter"&&s.preview&&!s.drag)At("commit");else if(t.key==="?")Ug(!!Ft?.hidden);else if(e==="a")L.frame(M.bounds||vs());else return!1;return!0}function Ug(t){Ft&&(Ft.hidden=!t)}function BE(t){M&&(M.showLabels=!!t,Fs&&(Fs.hidden=!M.showLabels))}function Dg(){if(!M)return;let t=Tb(M.baseDescriptor,M.descriptor),e=JSON.stringify([...t]),r=M.signedHarnesses===M.harnesses&&M.signedShown===M.showHarnesses?M.harnessSignature:Eb(M.showHarnesses,M.harnesses);if(M.signedHarnesses=M.harnesses,M.signedShown=M.showHarnesses,r===M.harnessSignature&&e===M.harnessMoved)return;r!==M.harnessSignature&&(M.drawnHarnesses=new Map),M.harnessSignature=r,M.harnessMoved=e,M.showHarnesses||pr(),M.harnessTubes=[];let n=dl;for(let a of M.showHarnesses?Ib(M.harnesses,t):[]){let i=M.drawnHarnesses.get(a.harness);(i?.entry!==a||i.used>n)&&(i={entry:a,...Cb(kb([a]),n)},M.drawnHarnesses.set(a.harness,i)),n-=i.used;for(let o of i.tubes)M.harnessTubes.push(o)}M.scene.setTubes(M.harnessTubes,zg),M.harnessOverlay.signature="",Xg(),Ne.key=""}var zg=t=>Mb(t,M.harnessEmphasis);function OE({selected:t=[],lit:e=null}={}){M&&(M.harnessEmphasis={selected:new Set(t),lit:e&&new Set(e)},M.scene.setTubeColors(zg),Ne.key="")}function PE(t){M&&(M.routeMode=!!t,M.routeMode||(pr(),K?.style.cursor==="grab"&&(K.style.cursor="")))}function Gg(t){let{right:e}=L.basis(),s=bs(t),r=bs(Ae(t,e));return s&&r?Math.hypot(r[0]-s[0],r[1]-s[1]):0}function Pl(t){if(!M?.harnessTubes.length||!_e)return null;let e=K.getBoundingClientRect(),s=M.routeMode?10:5,r=jb(M.harnessTubes,[t.clientX-e.left,t.clientY-e.top],bs,Gg,s);return r?{tube:M.harnessTubes[r.index],pointMm:r.pointMm}:null}function Kg(t,e=!1){M&&(Ye(),M.onHarness?.({type:"select",harness:t.harness,kind:t.kind,id:String(t.id),...t.pointMm?{pointMm:[...t.pointMm]}:{},shiftKey:!!e}))}function Fl(t,e){M?.onHarness?.({type:"drag",phase:t,...Lb(e)})}function Vg(t,e){let s=Pb({harness:e.harness,target:e,fromMm:e.fromMm,startPx:[t.clientX,t.clientY],basis:L.basis(),pxPerMm:Gg(e.fromMm)});return s.pointerId=t.pointerId,s.capture=e.capture||"canvas",M.harnessDrag=s,s}function Hg(t){let e=M?.harnessDrag;if(!e)return!1;let s=Fb(e,[t.clientX,t.clientY]);return s&&(M.harnessDrag={...s.drag,pointerId:e.pointerId,capture:e.capture}),s&&M.routeMode&&M.move.allowed&&Fl(s.phase,M.harnessDrag),!0}function qg(t){let e=t?.capture==="overlay"?xn:K;try{t?.pointerId!=null&&e?.hasPointerCapture?.(t.pointerId)&&e.releasePointerCapture(t.pointerId)}catch{}}function Wg(t){let e=M?.harnessDrag;if(!e)return!1;if(qg(e),M.harnessDrag=null,M.routeMode&&M.move.allowed&&e.moved)return Fl("end",e),!0;let s=e.target.kind==="segment"?{...e.target,harness:e.harness,pointMm:e.fromMm}:{...e.target,harness:e.harness};return Kg(s,t.shiftKey),!0}function pr(){let t=M?.harnessDrag;return t?(qg(t),M.harnessDrag=null,t.moved&&M.routeMode&&M.move.allowed&&Fl("cancel",t),!0):!1}function FE(t){!M?.routeMode||!K||(K.style.cursor=Pl(t)?"grab":"")}var LE="http://www.w3.org/2000/svg";function mt(t,e={}){let s=document.createElementNS(LE,t);for(let[r,n]of Object.entries(e))s.setAttribute(r,n);return s}function Xg(){let t=xn;if(!M||!t)return;if(!M.showHarnesses){t.replaceChildren(),t.toggleAttribute("hidden",!0),M.harnessOverlay={signature:"",items:[]};return}let e=JSON.stringify(M.harnesses.map(i=>[i.harness,i.handles??null,i.flags??null]));if(e===M.harnessOverlay.signature)return;let{handles:s,flags:r}=Sb(M.harnesses),n=[],a=[];for(let i of r){let o=mt("g",{class:`harness-flag ${i.kind}`});o.append(mt("circle",{r:15,class:"flag-ring"}));let c=Math.max(26,i.label.length*5.6+10);o.append(mt("rect",{x:20,y:-9,width:c.toFixed(1),height:18,rx:9,class:"flag-pill"}));let l=mt("text",{x:25,y:4,class:"flag-label"});l.textContent=i.label,o.append(l),n.push(o),a.push({key:`flag:${i.harness}:${i.kind}:${i.id}`,atMm:i.atMm,node:o})}for(let i of s){let o=`handle:${i.harness}:${i.kind}:${i.id}`,c=mt("g",{class:`harness-handle ${i.kind}${i.selected?" selected":""}`,"data-harness-handle":o,role:"button"});i.selected&&c.append(mt("circle",{r:11,class:"handle-halo"})),i.kind==="branch-point"?c.append(mt("polygon",{points:"0,-6.5 6.5,0 0,6.5 -6.5,0",class:"handle-body"})):i.kind==="auto"?c.append(mt("circle",{r:6,class:"handle-body auto"})):c.append(mt("circle",{r:6,class:"handle-body"}),mt("circle",{r:2,class:"handle-dot"}));let l=mt("title");l.textContent=i.kind==="waypoint"?"Waypoint":i.kind==="branch-point"?"Branch point":"Automatic breakout",c.append(l),n.push(c),a.push({key:o,harness:i.harness,kind:i.kind,id:i.id,positionMm:i.positionMm,atMm:i.positionMm,node:c})}t.replaceChildren(...n),t.toggleAttribute("hidden",!a.length),M.harnessOverlay={signature:e,items:a}}function jE(){let t=xn;if(!t||!M)return;if(!M.showHarnesses){t.toggleAttribute("hidden",!0);return}Xg();let e=M.harnessOverlay.items;if(t.toggleAttribute("hidden",!e.length),!(!e.length||!_e))for(let s of e){let r=bs(s.atMm);s.node.style.display=r?"":"none",r&&s.node.setAttribute("transform",`translate(${r[0].toFixed(1)} ${r[1].toFixed(1)})`)}}function UE(){let t=xn;t&&(t.addEventListener("pointerdown",e=>{let s=e.target.closest?.("[data-harness-handle]");if(!M||!s)return;let r=M.harnessOverlay.items.find(n=>n.key===s.dataset.harnessHandle);if(!(!r||r.positionMm==null)){e.preventDefault(),e.stopPropagation(),Vg(e,{harness:r.harness,kind:r.kind,id:r.id,fromMm:r.positionMm,capture:"overlay"});try{t.setPointerCapture(e.pointerId)}catch{}}}),t.addEventListener("pointermove",e=>{Hg(e)&&e.preventDefault()}),t.addEventListener("pointerup",e=>{Wg(e)&&e.preventDefault()}),t.addEventListener("pointercancel",()=>pr()))}function DE(){Fs&&(M.labelsDrawn=null,Fs.replaceChildren(...M.placed.filter(t=>!t.child).map(t=>{let e=document.createElement("div");e.className=`scene-label${t.standIn?` stand-in ${t.standIn}`:""}`;let s=document.createElement("strong");s.textContent=t.occurrence.label||t.occurrence.displayPath||t.occurrence.path,e.append(s);let r=t.standIn?un[t.standIn]?.label:"";if(r){let n=document.createElement("span");n.textContent=r,e.append(n)}return t.label=e,e})))}function zE(){if(!Fs||!_e)return;if(Fs.hidden=!M.showLabels,!M.showLabels){M.labelsDrawn=null;return}let t=K.getBoundingClientRect(),e=Bl(),s=`${e}|${t.width}x${t.height}|${Array.prototype.join.call(_e.matrix,",")}`;if(M.labelsDrawn?.placed===M.placed&&M.labelsDrawn.key===s)return;M.labelsDrawn={placed:M.placed,key:s};let r=t.width/Math.max(1,K.width),n=t.height/Math.max(1,K.height);for(let a of M.placed){if(!a.label)continue;let[i,o,,c,l,d]=a.worldBounds,f=da(_e.matrix,[(i+c)/2,(o+l)/2,d],_e.viewport),p=f&&f.x>=0&&f.y>=0&&f.x<=K.width&&f.y<=K.height;a.label.hidden=!p,p&&(a.label.style.transform=`translate(${(f.x*r).toFixed(1)}px, ${(f.y*n).toFixed(1)}px) translate(-50%, -100%)`),a.label.classList.toggle("selected",e===a.occurrence.path)}}var Ne={scene:null,key:"",matrix:new Float32Array(16),at:0,movedAt:0,interactive:!1};function GE(t,e,s,r){let n=_e.matrix,a=!1;for(let u=0;u<16;u+=1)if(n[u]!==Ne.matrix[u]){a=!0;break}let i=!1;if(Ne.scene!==M.scene&&(Ne.scene=M.scene,i=!0,a=!0),Ne.dragged&&(a=!0),Ne.dragged=!1,a){let u=!i&&Ne.at>0;return Ne.matrix.set(n),Ne.key="",Ne.at=t,u&&(Ne.movedAt=t),Ne.interactive=u,!0}let o=[K.width,K.height,k.showBoard,k.showComponents,k.isolateNet,k.activeNetId,k.selectedFeatureId,k.selectedOccurrence,M.showLabels,M.explode,s,lr(),Bl(),M.scene.tubeVersion];for(let u of M.scene.renderers){let g=e.get(u);o.push(u.version,u.occurrenceCount,u.selectedOccurrence,u.dimCopper,u.standIn?u.boxColor.join(","):"",g?[...g.visibleLayers].join(","):"",g?.layerOffsets?Array.prototype.join.call(g.layerOffsets,","):"")}let c=o.join("|"),l=r==null?!!(s||k.activeNetId||k.selectedFeatureId):r<xa,d=c!==Ne.key,f=l&&t-Ne.at>=pm,p=Ne.interactive&&t-Ne.movedAt>=bm;if(!(p||d||f||t-Ne.at>hm))return!1;let b=Ne.interactive&&!p&&k.dragging;return Ne.interactive=b,Ne.key=c,Ne.at=t,!0}function $g(t){return{isCurrent(){return Le(t)},nets:()=>E.scene.nets,quietly(e){$e=!0;try{e()}finally{$e=!1}},takeEcho(e){let s=Hh(e,gl);return gl=null,s},selectNet:Vl,selectFeature:js,selectComponent:Hl,clearSelection:Ye,anyEmphasis:br,showNetProbe:jl,restoreVisibility:em,isolating:()=>k.isolateNet,isolateLitNets:dr,setNetIsolation:gr,setGpuBudget(e){k.gpuBudgetBytes=e;for(let s of M?M.boards.values():[E])s.tiersCheckedAt=0},setStatsOverlay:cm,stats:om,pickAt(e,s){return Um(e,s)},getViewState:Yg,setLayerVisible:Em,applyLayerPreset:Tm,setShowBoard:Am,setShowComponents:Im,setShowPlaceholders:I2,setRealisticColors:N2,setBoardLayerVisible:R2,setSeparation:_m,setNavigationSensitivity:Rm,showNetLayers:Kl}}function KE(){Se.depth?.destroy(),Object.assign(Se,{canvas:null,context:null,depth:null,depthView:null,width:0,height:0}),Ui.clear(),Di.clear(),ys=null}function It(){!Pi||ul||(ul=!0,queueMicrotask(()=>{ul=!1,Pi?.(Yg())}))}function Yg(){let t=k.mode==="3d"?E.visible3dLayers:E.desiredCompareLayers;return{mode:k.mode,layers:E.scene.copperLayers.map(e=>({id:Number(e.id),name:String(e.name),color:Zi(Qi(e)),visible:t.has(Number(e.id))})),boardLayers:_2(),showBoard:k.showBoard,showComponents:k.showComponents,showPlaceholders:k.showPlaceholders,realisticColors:k.realisticColors,separation:M?M.separation.get(Vb())||0:k.separation,navigationSensitivity:k.navigationSensitivity,isolateNet:k.isolateNet,hasNet:!!k.activeNetId||br(),...M?{boards:pE(),selectedBoard:Vb()}:{}}}function Yi(t,e=null){if(M?.move.enabled&&Sn(),$e)return;gl=t;let s=M?.bodyKey??(E.renderer&&!E.renderer.identityOnly?E.renderer.occurrenceKeys[k.selectedOccurrence]:null),r=t&&s!=null?{...t,occurrence:s}:t;Mn?.(r&&e?{...r,part:e}:r)}function VE(t){let e=E.renderer?.occurrenceKeys.indexOf(String(t))??-1;e>=0&&(k.selectedOccurrence=e)}function Ll(t){if(!t||!E.renderer||E.renderer.identityOnly)return t;let e=E.renderer.occurrenceMatrices[k.selectedOccurrence];return e?Bt(e,t):t}function Jg(t,e=null){return t?{kind:"net",sourceContext:"3D",netName:String(t.name||""),netUid:String(t.uid||"")||void 0,netCode:Number(t.id||0)||void 0,featureId:Number(e?.id||0)||void 0,uuid:String(e?.sourceUid||"")||void 0}:null}function Qg(t,e=E){if(!t)return null;let s=ur(t),r=String(t.padNumber||t.pin||t.pinNumber||""),n=e.scene.nets.find(a=>Number(a.id)===Number(t.netId||0));if(s&&r)return{kind:"terminal",sourceContext:"3D",reference:s,pin:r,netUid:n?.uid,netName:n?.name,netCode:n?Number(n.id):void 0,uuid:String(t.sourceUid||"")||void 0,featureId:Number(t.id||0)||void 0};if(s){let a=El(s,e);return{kind:"component",sourceContext:"3D",reference:s,componentUid:a?.uid,uuid:String(t.sourceUid||"")||void 0,featureId:Number(t.id||0)||void 0}}return Jg(n,t)}function Zg(){k.showBoard=!0,k.showComponents=!0,Ls(),typeof Je=="function"&&Je()}function br(){return vn().size>0||!!M?.emphasisSets.length}function vn(){let t=new Set(E.highlightedNetIds);return k.activeNetId&&t.add(Number(k.activeNetId)),t}function jl(){if(E.analytic||M&&De().some(t=>t.analytic)){(k.showBoard||k.showComponents)&&(k.savedShowBoard=k.showBoard,k.savedShowComponents=k.showComponents);return}kd(k),Ls(),typeof Je=="function"&&Je()}function em(){Sd(k),Ls(),typeof Je=="function"&&Je()}async function tm(t,e,s={}){let r=t.semanticGeometry.assets?.scene_manifest||t.semanticGeometry.semantic_gltf?.path,n=performance.now();if(t.semanticGeometry.analytic){if(!await XS(t,e,s))return!1}else if(r){if(t.scene.manifestUrl=new URL(r,location.href).toString(),t.scene.manifest=await sm(t.scene.manifestUrl,t),s.scene_manifest_fetch_parse_ms=performance.now()-n,!Le(e))return!1;if(t.scene.manifest.schema!=="prism.semantic_gltf_a0")throw new Error(`Unsupported scene schema: ${t.scene.manifest.schema}`)}else t.scene.manifest={schema:"prism.semantic_gltf_partial.a0",bbox:null,layers:[],nets:[],objectFeatures:[],components:[],tiles:[],barrels:[]},s.scene_manifest_fetch_parse_ms=0;n=performance.now(),t.scene.layers=t.scene.manifest.layers||[],t.scene.copperLayers=t.scene.layers.filter(i=>i.role==="copper"||String(i.name).endsWith(".Cu")),t.scene.nets=t.scene.manifest.nets||[];for(let i of t.scene.manifest.objectFeatures||[])t.scene.features.set(Number(i.id),{...i,bounds:Ds(i.boundsMm)});for(let i of t.scene.manifest.components||[])t.scene.componentFeatures.set(i.designator,i),t.scene.features.set(Number(i.featureId),{...i,kind:"component",sourceUid:i.uid,netId:0,bounds:Ds(i.boundsMm)});for(let i of t.scene.manifest.tiles||[])t.scene.tiles.set(i.id,i);s.scene_manifest_index_ms=performance.now()-n;let a=am(t);for(let i of a)t.compareLayers.add(i),t.desiredCompareLayers.add(i);for(let i of t.scene.copperLayers)t.visible3dLayers.add(Number(i.id));return!0}async function HE(t,e={},s=null){let r=performance.now(),n=E.semanticGeometry.assets?.components_glb,a=typeof navigator<"u"&&typeof navigator.deviceMemory=="number"&&navigator.deviceMemory<=4,i=n&&!E.deferComponents&&!a?yg(n,E).catch(()=>null):null,o=E.semanticGeometry.analytic?fs.create(K).then(f=>(hs.prewarm(f),f)):null;if(!await tm(E,t,e)){o&&o.then(f=>f?.dispose?.()).catch(()=>{});return}let c=performance.now();if(E.renderer=o?await o:await fs.create(K),e.webgpu_renderer_create_ms=performance.now()-c,!Le(t)){E.renderer?.dispose?.(),E.renderer=null;return}E.renderer.setBarrels($o(E.scene.manifest.barrels,E.scene.manifest.layers)),An(),c=performance.now();let l=await vg(t,E,e);if(e.board_fetch_parse_upload_ms=performance.now()-c,!Le(t)||(E.scene.runtimeBounds=l||yr(E.scene.manifest.bbox),L=new vr(E.scene.runtimeBounds),L.setNavigationSensitivity(k.navigationSensitivity),yn&&(await qE(t),!Le(t)||(await WE(t),!Le(t)))))return;c=performance.now(),zl(),Pm(),yn&&(U2(),j2()),Nm(),Gm(),e.controls_and_bindings_ms=performance.now()-c;let d={"board-ready":"Board ready \xB7 components and semantic layers are still generating","components-ready":"Board and components ready \xB7 semantic layers are still generating","semantic-ready":"WebGPU semantic glTF active"};if(Ki.textContent=d[E.viewerReadiness.stage]||"Loading 3D assets",Ps(t),E.semanticGeometry.assets?.components_glb&&!E.deferComponents){let f=performance.now();Ji(t,E,i).then(()=>{Le(t)&&($b(l),E.renderer?.invalidate?.(),s?.({schema:"prism.semantic_viewer_performance.a0",milestone:"components-loaded",readiness_stage:E.viewerReadiness.stage,elapsed_ms:performance.now()-f,bytes_loaded:E.loadedBytes}))}).catch(()=>{})}else $b(l);c=performance.now(),await new Promise(f=>requestAnimationFrame(f)),e.first_frame_wait_ms=performance.now()-c,e.boot_total_ms=performance.now()-r}async function qE(t=We){let e=E.semanticGeometry.assets?.schematic_native_manifest||E.semanticGeometry.schematic_vector?.path||E.semanticGeometry.schematic_scene?.path,s=E.semanticGeometry.assets?.schematic_manifest||E.semanticGeometry.schematic_world?.path,r=fe("[data-workspace=schematic]");if(!e&&!s){r.disabled=!0,r.title="No schematic world assets are available";return}let n=[e,s].filter(Boolean),a=null;for(let o of n)try{X.manifestUrl=new URL(o,location.href).toString();let c=await Da.create(et,X.manifestUrl);if(!Le(t))return;U=c,U.setFlowOverlayCanvas(Ci);break}catch(c){if(a=c,U=null,o===s)throw c}if(!U)throw a||new Error("Failed to load schematic viewer assets");X.manifest=U.manifest,X.pages=U.pages,X.byId=new Map(X.pages.map(o=>[o.id,o])),k.selectedPageId=X.pages[0]?.id||"",U.selectedPageId=k.selectedPageId,!["native","legacy","webgpu"].includes(String(X.rendererMode).toLowerCase())&&(we=Ka.create(Ni,X.manifestUrl,X.manifest,U.featuresByPage,{onSelect:E2,onBlank:Tn,onHighlightNet:Mm,onOpenPage:k2,onFallback:o=>{X.domFallbackReason=o,console.warn(o)}}),we.preloadPages(X.pages)),U.preloadOverview()}async function WE(t=We){let e=E.semanticGeometry.assets?.bom||E.semanticGeometry.bom?.path,s=fe("[data-workspace=bom]");if(!e){s&&(s.disabled=!0,s.title="No BoM artifact is available");return}try{let r=await zn.create(Bi,new URL(e,location.href).toString(),{onSelectReference:n=>Hl(n,!0)});if(!Le(t))return;wt=r}catch(r){if(!Le(t))return;console.warn(r),s&&(s.disabled=!0,s.title=r?.message||"BoM artifact could not be loaded")}}async function sm(t,e=E){if(e.assetCache)return e.assetCache.fetchJson(String(t));let s=await fetch(t,{cache:"default"});if(!s.ok)throw new Error(`Failed to load ${t}: ${s.status}`);return s.json()}var XE=24*1024*1024,Bs={bytes:0,waiting:null};async function $E(t){for(;;){if(Bs.bytes===0||Bs.bytes+t<=XE){Bs.bytes+=t,Bs.waiting??=new Promise(e=>requestAnimationFrame(()=>{Bs.bytes=0,Bs.waiting=null,e()}));return}await Bs.waiting}}function YE(t){return nh(t.position.length/3,t.indices.length)}function rm(t,e){return t?"all":e?"lit":"none"}function nm(){return k.mode!=="layer"?E.visible3dLayers:de.phase==="reveal"?QE(de.previous,de.target):E.compareLayers}function am(t=E){let e=t.scene.copperLayers.map(s=>Number(s.id)).filter(Number.isFinite);return e.length?e.length===1?new Set([e[0]]):new Set([e[0],e[e.length-1]]):new Set}function JE(){let t=E.desiredCompareLayers.size?E.desiredCompareLayers:E.compareLayers;return t.size?new Set([...t].map(Number)):am()}function QE(...t){let e=new Set;for(let s of t)for(let r of s||[])e.add(Number(r));return e}function vs(t=E){return t.scene.runtimeBounds||yr(t.scene.manifest?.bbox)}function im(t,e){let{back:s}=L.basis(),r=!!(e||L.orthographic);return{eye:Ae(L.focus,me(s,L.distance)),orthographic:r,pixelScale:r?t/Math.max(1e-9,L.orthoScale):t/2/Math.tan(L.fov/2)}}function om(){if(M)return ZE();let t=E.renderer?.cullCounts||{full:0,board:0,body:0,box:0,culled:0},e=!E.renderer||E.renderer.identityOnly;return{occurrences:E.renderer?.occurrenceMatrices.length||0,lod:e?{full:1,board:0,body:0,box:0,culled:0}:{...t},triangles:E.renderer?.frameStats.triangles||0,draws:E.renderer?.frameStats.draws||0,highlightDraws:E.renderer?.frameStats.highlightDraws||0,highlightPixels:E.renderer?.frameStats.highlightPixels||0,gpuMemoryBytes:E.renderer?.gpuMemoryBytes()||0,gpuBreakdown:E.renderer?.gpuMemoryBreakdown()||null,gpuBudgetBytes:k.gpuBudgetBytes,componentTier:E.scene.componentTier,componentEvictions:E.scene.componentEvictions,tileEvictions:E.tileEvictions,visibleTileMisses:E.visibleTileMisses||0,cache:E.assetCache?E.assetCache.summary():{enabled:!1},frameIntervalMs:k.frameIntervalMs,frameIntervalP95Ms:k.frameIntervalP95Ms,frameCpuMs:k.frameCpuMs,frameCpuP95Ms:k.frameCpuP95Ms,fps:k.fps}}function ZE(){let t=De(),e=t.map(s=>s.scene.componentTier);return{occurrences:M.scene.occurrenceCount||0,lod:M.scene.cullCounts(),triangles:M.scene.frameStats.triangles,draws:M.scene.frameStats.draws,gpuMemoryBytes:M.scene.gpuMemoryBytes(),gpuBreakdown:M.scene.gpuMemoryBreakdown(),gpuBudgetBytes:k.gpuBudgetBytes,componentTier:`${e.filter(s=>s==="loaded").length}/${t.length} loaded`,componentEvictions:t.reduce((s,r)=>s+r.scene.componentEvictions,0),tileEvictions:t.reduce((s,r)=>s+r.tileEvictions,0),visibleTileMisses:t.reduce((s,r)=>s+(r.visibleTileMisses||0),0),cache:t.find(s=>s.assetCache)?.assetCache.summary()||{enabled:!1},frameIntervalMs:k.frameIntervalMs,frameIntervalP95Ms:k.frameIntervalP95Ms,frameCpuMs:k.frameCpuMs,frameCpuP95Ms:k.frameCpuP95Ms,fps:k.fps}}function cm(t){k.showStats=!!t,gn&&(gn.hidden=!k.showStats),lm()}function lm(){if(!gn||!k.showStats)return;let t=om(),{full:e,board:s,body:r,box:n,culled:a}=t.lod,i=[["Occurrences",`${t.occurrences} (${e+s+r+n} visible)`],["Detail",`${e} full \xB7 ${s} board \xB7 ${r} body \xB7 ${n} box \xB7 ${a} culled`],["Triangles",t.triangles.toLocaleString()],["Draws",t.draws.toLocaleString()],["GPU memory",`${(t.gpuMemoryBytes/1048576).toFixed(1)} / ${(t.gpuBudgetBytes/1048576).toFixed(0)} MB`],["Components",`${t.componentTier}${t.componentEvictions?` \xB7 ${t.componentEvictions} evicted`:""}`],["Cache",t.cache.enabled?`${t.cache.hits} hits \xB7 ${t.cache.misses} misses \xB7 ${(t.cache.bytes/1048576).toFixed(0)} MB`:"off"],["Frame",`${t.frameIntervalMs.toFixed(1)} ms \xB7 p95 ${t.frameIntervalP95Ms.toFixed(1)}`],["CPU",`${t.frameCpuMs.toFixed(2)} ms \xB7 p95 ${t.frameCpuP95Ms.toFixed(2)}`],["FPS",t.fps.toFixed(0)]];gn.innerHTML=i.map(([o,c])=>`<dt>${o}</dt><dd>${c}</dd>`).join("")}function e2(t,e,s){let r=M.componentDecodes,n=r.get(t);return n||(n={decoded:s(),taken:new Set},r.set(t,n),n.decoded.catch(()=>{r.get(t)===n&&r.delete(t)})),n.taken.add(e),[...M.boards.values()].some(i=>i.bundleUrl===e.bundleUrl&&!n.taken.has(i)&&(i.loadState==="waiting"||i.loadState==="loading"))||r.delete(t),n.decoded}async function Ji(t=We,e=E,s=null){let r=e.semanticGeometry.assets?.components_glb;if(!r||e.scene.componentTier!=="idle")return;e.scene.componentTier="loading";let n;try{let d=new URL(r,location.href).toString(),f=async()=>{let p=(s?await s:null)||await(yl(e)?yl(e)(d):fetch(d,{cache:"no-store"}).then(y=>{if(!y.ok)throw new Error(`Failed to load ${d}: ${y.status}`);return y.arrayBuffer()}));return Le(t)?Wu(p,{componentFeatures:e.scene.componentFeatures,zOffset:Number(e.scene.manifest?.componentsZOffsetMm||0)/1e3}):null};if(n=await(M?e2(d,e,f):f()),!n){e.scene.componentTier="idle";return}}catch(d){if(Le(t)){let f=Md(e.scene.componentFailures,performance.now());e.scene.componentFailures=f.failures,e.scene.componentRetryAt=f.retryAt,e.scene.componentTier="failed"}throw d}if(!Le(t))return;if(!e.renderer){e.scene.componentTier="idle";return}let{draws:a,byteLength:i,featureBounds:o,componentNodeCounts:c}=n;if(await $E([...a.instanced.map(d=>d.primitive),...a.baked].reduce((d,f)=>d+YE(f),0)),!Le(t))return;if(!e.renderer){e.scene.componentTier="idle";return}e.scene.componentTier="loaded",e.scene.componentFailures=0,e.scene.componentRetryAt=0,e.loadedBytes+=i;for(let[d,f]of o||[]){let p=e.scene.componentFeatures.get(d);p&&a2(p.featureId,f,e)}for(let[d,f]of c||[])e.scene.componentModelCounts.set(d,f);e.hiddenComponentRequest&&Om(e.hiddenComponentRequest),e.xrayKey=null;let l=d=>({kind:"component",layerId:0,material:d.material,color:d.material.baseColor});e.scene.componentEntries=[...e.renderer.addInstancedPrimitives(a.instanced.map(d=>({primitive:d.primitive,placements:d.placements,metadata:l(d.primitive)}))),...a.baked.map(d=>e.renderer.addPrimitive(d,l(d)))]}function yl(t=E){return t.assetCache?e=>t.assetCache.fetchBytes(e):void 0}function dm(t,e,s=!1){return t.scene.componentTier!=="loaded"||!s&&e-t.scene.componentsWantedAt<=HS?!1:(t.renderer.removeEntries(t.scene.componentEntries),t.scene.componentEntries=[],t.scene.componentTier="idle",t.scene.componentEvictions+=1,!0)}function t2(t){if(!M)return;let e=De();if(!e.length)return;let s=M.scene.gpuMemoryBytes(),r=k.gpuBudgetBytes;for(let n of e){if(!n.renderer||t-(n.tiersCheckedAt||0)<250)continue;n.tiersCheckedAt=t;let a=n.renderer.cullCounts,i=a.board+a.body>0&&s<r*.9,o=n.renderer.identityOnly&&!n.deferComponents||!n.renderer.identityOnly&&(a.full>0||i);(a.full>0||i&&s<r)&&(n.scene.componentsWantedAt=t),n.scene.componentTier==="failed"&&bo(t,n.scene.componentFailures,n.scene.componentRetryAt)&&(n.scene.componentTier="idle"),o&&n.scene.componentTier==="idle"&&n.semanticGeometry.assets?.components_glb&&Ji(We,n).catch(c=>console.warn("Failed to load components",c)),n.gpuBytes=n.renderer.gpuMemoryBytes()}if(s=M.scene.gpuMemoryBytes(),!(s<=r)){for(let n of[...e].sort((a,i)=>(a.analytic?.analytic?.lastWallUseAt||0)-(i.analytic?.analytic?.lastWallUseAt||0))){if(s<=r)break;let a=n.analytic?.analytic;!a||t-(a.lastWallUseAt||0)<=fg||a.evictDetailBuffers?.()&&(n.gpuBytes=n.renderer.gpuMemoryBytes(),s=M.scene.gpuMemoryBytes())}if(!(s<=r)){for(let n of[...e].sort((a,i)=>(a.analytic?.analytic?.lastInnerUseAt||0)-(i.analytic?.analytic?.lastInnerUseAt||0))){if(s<=r)break;let a=n.analytic?.analytic;!a||!a.innerLoaded||t-(a.lastInnerUseAt||0)<=ug||Ng(n)||!k.showBoard||Il()||n.renderer.innerCopperMode!=="none"||a.evictInnerSlices?.()&&(n.gpuBytes=n.renderer.gpuMemoryBytes(),s=M.scene.gpuMemoryBytes())}if(!(s<=r))for(let n of[...e].sort((a,i)=>a.renderer.cullCounts.full-i.renderer.cullCounts.full||a.scene.componentsWantedAt-i.scene.componentsWantedAt)){if(s<=r)break;dm(n,t)&&(n.gpuBytes=n.renderer.gpuMemoryBytes(),s=M.scene.gpuMemoryBytes())}}}}function s2(t,e=E){if(!e.renderer||t-(e.tiersCheckedAt||0)<250)return;e.tiersCheckedAt=t;let s=e.renderer.cullCounts,r=s.board+s.body>0,n=e.renderer.identityOnly&&!e.deferComponents||!e.renderer.identityOnly&&(s.full>0||r);n&&(e.scene.componentsWantedAt=t),e.scene.componentTier==="failed"&&bo(t,e.scene.componentFailures,e.scene.componentRetryAt)&&(e.scene.componentTier="idle"),n&&e.scene.componentTier==="idle"&&e.semanticGeometry.assets?.components_glb&&Ji(We,e).catch(o=>console.warn("Failed to load components",o));let a=()=>e.renderer.gpuMemoryBytes();if(e.gpuBytes=a(),e.gpuBytes<=k.gpuBudgetBytes)return;let i=e.analytic?.analytic;i&&t-(i.lastWallUseAt||0)>fg&&i.evictDetailBuffers?.()&&(e.gpuBytes=a(),e.gpuBytes<=k.gpuBudgetBytes)||i&&i.innerLoaded&&t-(i.lastInnerUseAt||0)>ug&&k.showBoard&&k.separation<=.001&&e.renderer.innerCopperMode==="none"&&i.evictInnerSlices?.()&&(e.gpuBytes=a(),e.gpuBytes<=k.gpuBudgetBytes)||dm(e,t)&&(e.gpuBytes=a())}var Wb=4e-4,Xb=5e-5,r2={baseColor:[.62,.7,.8,1],metallic:0,roughness:.8,emissive:[0,0,0]};function $b(t,e=E){if(!e.renderer)return;let s=new Map;for(let i of e.topology.physical_objects||[])i.kind==="footprint_body"&&i.designator&&i.bbox_mm?.length===4&&s.set(i.designator,i);let r=(t?.[5]??8e-4)+Xb,n=(t?.[2]??-8e-4)-Xb,a=[];for(let i of e.scene.componentFeatures.values()){let o=Number(i.featureId),c=e.scene.features.get(o),l=s.get(i.designator);if(!c||c.bounds||!l)continue;let[d,f,p,y]=l.bbox_mm.map(Number),b=String(l.layer||"").startsWith("B."),u=[d/1e3,-y/1e3,b?n-Wb:r,p/1e3,-f/1e3,b?n:r+Wb];c.bounds=u,c.placeholder=!0,a.push(n2(u,o))}if(a.length)for(let i of Cn(a))e.renderer.addPrimitive(i,{kind:"component",layerId:0,material:i.material,color:i.material.baseColor,opacityScale:.3,translucent:!0,placeholder:!0})}function n2([t,e,s,r,n,a],i){let o=[[[0,0,1],[[t,e,a],[r,e,a],[r,n,a],[t,n,a]]],[[0,0,-1],[[t,n,s],[r,n,s],[r,e,s],[t,e,s]]],[[1,0,0],[[r,e,s],[r,n,s],[r,n,a],[r,e,a]]],[[-1,0,0],[[t,n,s],[t,e,s],[t,e,a],[t,n,a]]],[[0,1,0],[[r,n,s],[t,n,s],[t,n,a],[r,n,a]]],[[0,-1,0],[[t,e,s],[r,e,s],[r,e,a],[t,e,a]]]],c=new Float32Array(72),l=new Float32Array(72),d=new Uint32Array(36);return o.forEach(([f,p],y)=>{p.forEach((u,g)=>{c.set(u,(y*4+g)*3),l.set(f,(y*4+g)*3)});let b=y*4;d.set([b,b+1,b+2,b,b+2,b+3],y*6)}),{position:c,normal:l,netId:new Uint32Array(24),objectFeatureId:new Uint32Array(24).fill(i),indices:d,material:r2,bounds:[t,e,s,r,n,a]}}function a2(t,e,s=E){let r=s.scene.features.get(Number(t));if(!r||!e.length)return;let n=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let a=0;a<e.length;a+=3)n[0]=Math.min(n[0],e[a]),n[1]=Math.min(n[1],e[a+1]),n[2]=Math.min(n[2],e[a+2]),n[3]=Math.max(n[3],e[a]),n[4]=Math.max(n[4],e[a+1]),n[5]=Math.max(n[5],e[a+2]);r.bounds=r.bounds?[Math.min(r.bounds[0],n[0]),Math.min(r.bounds[1],n[1]),Math.min(r.bounds[2],n[2]),Math.max(r.bounds[3],n[3]),Math.max(r.bounds[4],n[4]),Math.max(r.bounds[5],n[5])]:n}function Qi(t,e=E){return td(t,e.scene.copperLayers)}var i2=[.55,.35,.16,.78];function um(t=E){return sd(t.topology?.board?.stackup?.copper_finish)}function o2(t,e=E){return rd(t,e.scene.copperLayers)}var c2=.25;function lr(t=E){if(!k.realisticColors||k.mode==="layer"||!k.showBoard)return 0;let e=M&&M.boards.get(t.key)===t?Rg(t):k.separation;return 1-ge(e/c2,0,1)}function ji(t,e=E){let s=o2(t,e)?um(e):mr.copper;return fm(Qi(t,e),s,lr(e))}function fm(t,e,s){return t.map((r,n)=>r+(e[n]-r)*s)}function l2(t,e=We){if(e===We&&M&&L){sE(t,e);return}if(e!==We||!E.renderer||!L)return;if(!hr()&&ys){Pt=t,Ps(e);return}let s=performance.now(),r=Math.max(0,t-Pt);if(k.workspace==="schematic"&&U){Pt=t;let p=U.visiblePages(),y=we?y2(p):[];U.setDomDetailPageIds(y.map(b=>b.id)),X.visiblePages=U.render(),we?.syncWorldPages(y,U,{activeNetUid:X.activeNetUid}),Km(),Ml(r,performance.now()-s),kl(t),Ps(e);return}let n=Math.min(.05,(t-Pt)/1e3);Pt=t,L.update(n),E.renderer.resize();let a=bn();E.scene.copperRealism!==lr()&&An();for(let p of E.renderer.entries)p.layerOffset=a[p.layerId]||0;w2(t),ws=vm(t);let i=v2(t);_e={layerId:0,viewport:{x:0,y:0,width:K.width,height:K.height},matrix:L.matrix(K.width,K.height,k.mode==="layer"),lod:im(K.height,k.mode==="layer")},E.renderer.selectedOccurrence=k.selectedFeatureId||k.activeNetId?k.selectedOccurrence:-1;let o=vn(),c=o.size>0&&!!E.analytic&&!!E.renderer.stencil&&k.mode==="3d",l=k.mode==="3d"?ym(t,[...o].sort((p,y)=>p-y).join(",")):1/0;mm(c?o:null),E.renderer.setInnerCopperMode(rm(!k.showBoard||k.separation>.001||c,o.size>0));let d=k.mode==="3d"?E.visible3dLayers:nm(),f={panels:[_e],activeNetId:k.activeNetId,selectedFeatureId:k.selectedFeatureId,time:t/1e3,layerOffsets:a,visibleLayers:d,showBoard:k.showBoard&&!c,showComponents:k.showComponents,showPaste:k.separation===0,componentOpacity:c?Ul:ge(1-k.separation/.1,0,1),xrayParts:c?E.xrayParts:null,boardOpacity:c?gm:o.size?.34:1-k.separation*.72,isolateNet:k.isolateNet,compareMode:k.mode==="layer",compareOffsets:ws,layerAlphas:i,visibleTileIds:k.mode==="3d"?E.visibleTileIds:null,xray:c,highlight:k.mode==="3d"&&(c||!!k.selectedFeatureId),selectionOutline:k.mode==="3d",selectedBox:k.selectedFeatureId&&E.scene.features.get(Number(k.selectedFeatureId))?.bounds||null,pingAge:l};if(ys=f,b2(t,f)){E.renderer.render(f),E.renderer.prewarmInteractive?.(),nr(),H2();for(let p of Di)p()}s2(t),Ml(r,performance.now()-s),kl(t),Ps(e)}var hm=1e3,pm=1e3/30,bm=24,gm=.12,Ul=.28,d2=.22;function mm(t,e=E){let s=t?`x${[...t].sort((o,c)=>o-c).join(",")}`:"";if(s===e.xrayKey||!e.renderer)return;e.xrayKey=s;let r=Bm(e),n=po(e.hiddenComponentRequest||[],r).hiddenFeatureIds;if(!t){e.xrayParts=null,e.renderer.setHiddenFeatureIds(n);return}let a=o=>{let c=xd(r,o,n);e.xrayParts=c.shownFeatureIds,e.renderer.setHiddenFeatureIds(c.hiddenFeatureIds)};a([]);let i=e.analytic;u2(e,t).then(o=>{!e.renderer||e.analytic!==i||e.xrayKey!==s||a(o)}).catch(()=>{})}async function u2(t,e){let s=t.analytic;if(!s?.pack||!s.netIds)return[];let r=t.netPartCache||=new Map,n=new Set;return await Promise.all([...e].map(async a=>{let i=r.get(a);i||(i=f2(s,a),r.set(a,i));for(let o of await i)n.add(o)})),n}async function f2(t,e){let s=t.netIds,r=[];for(let a=0;a<s.length;a+=1)s[a]===e&&r.push(Promise.resolve().then(()=>t.pack.binding(a)).catch(()=>null));let n=new Set;for(let a of await Promise.all(r))a?.refdes&&a.pad_number!==void 0&&a.pad_number!==""&&n.add(String(a.refdes));return n}var Ei={key:"",at:-1/0};function ym(t,e){let s=`${e}|${k.selectedFeatureId||0}`;return s!==Ei.key&&(Ei.key=s,Ei.at=s==="|0"?-1/0:t),(t-Ei.at)/1e3}var Fe={key:"",matrix:new Float32Array(16),tiles:null,at:0,movedAt:0,interactive:!1},ys=null,Se={canvas:null,context:null,depth:null,depthView:null,width:0,height:0},Ui=new Va(3e3),Di=new Set,Ai={frames:0,cpuMs:0,gpuMs:0,lastTriangles:0},Yb={cullTiles:!0};function h2(t,e){let s=E.renderer;Se.canvas||(Se.canvas=document.createElement("canvas"),Se.context=Se.canvas.getContext("webgpu")),!(Se.width>=t&&Se.height>=e&&Se.depth)&&(Se.width=Math.max(Se.width,t),Se.height=Math.max(Se.height,e),Se.canvas.width=Se.width,Se.canvas.height=Se.height,Se.context.configure({device:s.device,format:s.format,alphaMode:"opaque"}),Se.depth?.destroy(),Se.depth=s.device.createTexture({label:"inset-depth",size:[Se.width,Se.height],format:s.depthFormat,sampleCount:s.sampleCount,usage:GPUTextureUsage.RENDER_ATTACHMENT}),Se.depthView=Se.depth.createView())}function wm(){return!!(E.renderer&&ys&&k.workspace==="pcb")}function p2(t,e,s="inset"){if(!wm())return!1;let r=t.clientWidth,n=t.clientHeight;if(!r||!n)return!1;let a=performance.now(),i=Math.min(devicePixelRatio||1,2),o=Math.round(r*i),c=Math.round(n*i);h2(o,c);let l=zt(E.scene.runtimeBounds),d=Sc(e,r,n,l,e.focusZ??0);Ui.record(s,d,a);let f={layerId:0,viewport:{x:0,y:0,width:o,height:c},matrix:d,lod:ys.panels[0].lod},p=ys.visibleTileIds,y=E.renderer.renderInto({colorView:Se.context.getCurrentTexture().createView(),depthView:Se.depthView,width:Se.width,height:Se.height},f,{...ys,panels:[f],visibleTileIds:p,interactive:!1});return t.width!==o&&(t.width=o),t.height!==c&&(t.height=c),t.getContext("2d").drawImage(Se.canvas,0,0,o,c,0,0,o,c),Ai.frames+=1,Ai.cpuMs+=performance.now()-a,Ai.lastTriangles=y.triangles,!0}function b2(t,e){let s=e.panels[0].matrix,r=!1;for(let f=0;f<16;f+=1)if(s[f]!==Fe.matrix[f]){r=!0;break}if(r){let f=Fe.at>0&&k.mode==="3d"&&!e.compareMode;return e.interactive=f,Fe.matrix.set(s),Fe.key="",Fe.at=t,f&&(Fe.movedAt=t),Fe.interactive=f,!0}let n=[K.width,K.height,E.renderer.version,E.renderer.selectedOccurrence,k.workspace,k.mode,e.activeNetId,e.selectedFeatureId,e.showBoard,e.showComponents,e.showPaste,e.componentOpacity,e.boardOpacity,e.isolateNet,E.scene.layerZOffsetSignature,[...e.visibleLayers].join(","),[...e.compareOffsets].map(([f,p])=>`${f}:${p}`).join(";"),e.layerAlphas?[...e.layerAlphas].join(";"):""].join("|"),a=!!(e.activeNetId||E.renderer.emphasizedNetIds.size),o=(e.highlight?e.pingAge<xa||!e.xray&&a:!!(a||e.selectedFeatureId))&&t-Fe.at>=pm,c=Fe.interactive&&t-Fe.movedAt>=bm;if(!(c||o||n!==Fe.key||!g2(e.visibleTileIds,Fe.tiles)||t-Fe.at>hm))return!1;let d=Fe.interactive&&!c&&k.dragging&&k.mode==="3d"&&!e.compareMode;return e.interactive=d,Fe.interactive=d,Fe.key=n,Fe.tiles=e.visibleTileIds,Fe.at=t,!0}function g2(t,e){if(!t||!e)return t===e;if(t.size!==e.size)return!1;for(let s of t)if(!e.has(s))return!1;return!0}function m2(t){if(!U||!t)return{widthPx:0,heightPx:0,sourcePxPerMm:0,area:0};let e=U.pagePixelWidth(t),s=t.heightMm/Math.max(1e-6,U.scale),r=U.pageSourcePixelsPerMm(t);return{widthPx:e,heightPx:s,sourcePxPerMm:r,area:e*s}}function y2(t){if(!we||!U)return[];let e=t||[],s=Math.max(1,et.clientWidth*et.clientHeight);return e.map(a=>({page:a,...m2(a)})).filter(a=>a.widthPx>=760&&a.heightPx>=520&&a.area>=s*.36&&a.sourcePxPerMm>=1.25).sort((a,i)=>i.area-a.area).slice(0,1).map(a=>a.page)}function bn(t=E){let e=vs(t),s=Math.hypot((e[3]-e[0])*1e3,(e[4]-e[1])*1e3),r=k.separation*k.separation*ge(s*.12,8,25)/1e3,n=`${k.separation}:${r}:${t.scene.copperLayers.length}`;if(t.scene.layerZOffsetSignature===n)return t.scene.layerZOffsets;let a=t.scene.layerZOffsets;a.fill(0);let i=(t.scene.copperLayers.length-1)/2;return t.scene.copperLayers.forEach((o,c)=>{a[Number(o.id)]=(i-c)*r}),t.scene.layerZOffsetSignature=n,a}function vm(t){if(k.mode!=="layer")return He.key="3d",He.current.clear(),new Map;let e=E.scene.copperLayers.filter(g=>E.compareLayers.has(Number(g.id))),s=Math.max(1,e.length),r=K.width/Math.max(1,K.height),n=1;s===2?n=r>=1?2:1:s===3||s===4?n=2:s>4&&(n=Math.ceil(Math.sqrt(s*r)));let a=Math.ceil(s/n),i=vs(),o=i[3]-i[0],c=i[4]-i[1],l=o*1.18,d=c*1.22,f=e.map((g,h)=>{let m=h%n,w=Math.floor(h/n);return{layer:g,layerId:Number(g.id),column:m,row:w,offset:[(m-(n-1)/2)*l,((a-1)/2-w)*d,0]}}),p=`${n}x${a}:${f.map(g=>g.layerId).join(",")}`;if(p!==He.key){He.key=p,He.started=t,He.from=new Map(He.current);let g=n*o+(n-1)*(l-o),h=a*c+(a-1)*(d-c);L.targetFocus=[(i[0]+i[3])/2,(i[1]+i[4])/2,(i[2]+i[5])/2],L.targetOrthoScale=Math.max(h,g/r)*1.08}let y=ge((t-He.started)/420,0,1),b=1-Math.pow(1-y,3),u=new Map;for(let g of f){let h=He.from.get(g.layerId)||[0,0,0],m=g.offset.map((w,v)=>h[v]+(w-h[v])*b);u.set(g.layerId,m),He.current.set(g.layerId,m)}if(de.phase==="reveal")for(let g of de.previous)u.has(Number(g))||u.set(Number(g),de.previousOffsets.get(Number(g))||[0,0,0]);for(let g of[...He.current.keys()])f.some(h=>h.layerId===g)||He.current.delete(g);return u}function En(t){let e=new Set([...t].map(Number));if(!(Jb(e,E.desiredCompareLayers)&&de.phase!=="idle")){if(E.desiredCompareLayers=e,Jb(e,E.compareLayers)){de.phase="idle",de.previous.clear(),de.target.clear();return}de.phase="preload",de.previous=new Set(E.compareLayers),de.target=new Set(e),de.previousOffsets=new Map(He.current),de.started=performance.now()}}function Dl({snap:t=!0}={}){k.mode="layer";let e=JE();E.desiredCompareLayers=new Set(e),!E.compareLayers.size&&e.size&&(E.compareLayers=new Set(e)),de.phase="idle",de.previous.clear(),de.target.clear(),He.key="",L.setAxis("z",!1),E.renderer?.resize(),ws=vm(performance.now()),t&&L.snap()}function w2(t){if(!(k.mode!=="layer"||de.phase==="idle")){if(de.phase==="preload"){de.phase="reveal",de.started=t,de.previousOffsets=new Map(He.current),E.compareLayers=new Set(de.target),He.key="";return}de.phase==="reveal"&&t-de.started>=ng&&(E.compareLayers=new Set(de.target),de.phase="idle",de.previous.clear(),de.target.clear(),de.previousOffsets.clear())}}function v2(t){if(k.mode!=="layer"||de.phase!=="reveal")return null;let e=ge((t-de.started)/ng,0,1),s=e*e*(3-2*e),r=new Map;for(let n of de.previous)r.set(Number(n),de.target.has(Number(n))?1:1-s);for(let n of de.target)r.set(Number(n),de.previous.has(Number(n))?1:s);return r}function Jb(t,e){if(t.size!==e.size)return!1;for(let s of t)if(!e.has(s))return!1;return!0}function zl(){if(k.workspace==="schematic"){M2();return}if(k.workspace==="bom"){x2();return}if(k.workspace==="stackup")return;Vi.textContent=E.viewerReadiness.stage==="semantic-ready"?"Semantic GLTF A0":"Prism staged 3D",Hi.textContent="Layers",qi.textContent="Visibility and compare",fe('[data-panel="search"] .section-heading span').textContent="Nets, components and pins",fe('[data-panel="view"] .section-heading span').textContent="Camera and stackup";let t=`
    <div class="mode-toolbar">
      <button data-mode="layer">PCB</button>
      <button data-mode="3d">3D</button>
    </div>`;ar&&(ar.innerHTML=t),yt.innerHTML=`
    ${ar?"":t}
    <div class="layer-presets">
      <button data-preset="all">All</button><button data-preset="none">None</button>
      <button data-preset="outer">Outer</button><button data-preset="inner">Inner</button>
    </div>
    <div class="layer-list"></div>`,Ge.innerHTML=`
    <label class="control-field"><span>Search</span>
      <input id="entity-search" class="layer-select" type="search" placeholder="Net, component or pin">
      <div id="search-results" class="search-results"></div>
    </label>
    <div class="quick-actions">
      <button id="frame-selection">Frame</button>
      <button id="show-net-layers">Net layers</button>
      <button id="isolate-net" aria-keyshortcuts="I" title="Toggle isolated net view (I)">Isolate</button>
      <button id="clear-selection">Clear</button>
    </div>`,qe.innerHTML=`
    <div class="toggle-list">
      <label class="toggle-row"><input id="show-board" type="checkbox"><span>Board substrate</span></label>
      <label class="toggle-row"><input id="show-components" type="checkbox"><span>Components</span></label>
    </div>
    <label class="control-field range-field"><span>Stackup separation</span>
      <input id="separation" type="range" min="0" max="1" step="0.002">
    </label>
    <label class="control-field range-field"><span>Pan &amp; orbit sensitivity</span>
      <input id="navigation-sensitivity" type="range" min="0.2" max="2" step="0.05">
    </label>`,Je(),C2()}function x2(){Vi.textContent="BoM A0",Hi.textContent="Bill of Materials",qi.textContent="Grouped procurement view",fe('[data-panel="search"] .section-heading span').textContent="Search inside the BoM table",fe('[data-panel="view"] .section-heading span').textContent="BoM actions";let t=wt?.payload?.counts||{};yt.innerHTML=`
    <div class="selection-properties">
      <div class="selection-property"><small>Rows</small><strong>${t.rows||0}</strong></div>
      <div class="selection-property"><small>Components</small><strong>${t.components||0}</strong></div>
      <div class="selection-property"><small>DNP</small><strong>${t.dnpComponents||0}</strong></div>
    </div>
    <div class="selection-section">
      <span class="selection-section-title">Columns</span>
      <div class="selection-empty">Primary procurement and thermal columns are shown first. Additional symbol and footprint metadata is available in the row detail panel.</div>
    </div>`,Ge.innerHTML=`
    <div class="selection-empty">Use the BoM search box in the main view. Reference chips update the shared PCB and schematic selection without changing workspaces.</div>
    <div class="quick-actions">
      <button id="clear-selection">Clear</button>
    </div>`,qe.innerHTML=`
    <div class="selection-section">
      <span class="selection-section-title">Cross-probing</span>
      <div class="selection-table">
        <div class="selection-row"><span><strong>PCB/Schematic</strong></span><span>Select component</span><span>Highlights matching BoM row</span></div>
        <div class="selection-row"><span><strong>BoM reference</strong></span><span>Click chip</span><span>Holds component selection for PCB and schematic</span></div>
      </div>
    </div>`,Ge.querySelector("#clear-selection")?.addEventListener("click",Ye)}function M2(){Vi.textContent=we?"Schematic SVG DOM":X.manifest?.schema==="prism.schematic_vector_a0"?"Schematic Vector A0":"Schematic World A0",Hi.textContent="Pages",qi.textContent=`${X.pages.length} hierarchy instances`,fe('[data-panel="search"] .section-heading span').textContent="Pages, nets and components",fe('[data-panel="view"] .section-heading span').textContent="World navigation",yt.innerHTML=`
    <div class="layer-presets">
      <button data-page-action="world">Fit world</button>
      <button data-page-action="parent">Parent</button>
      <button data-page-action="previous">Previous</button>
      <button data-page-action="next">Next</button>
    </div>
    <div class="page-list">${X.pages.map(t=>`
      <button class="page-row ${t.id===k.selectedPageId?"active":""}" data-page="${t.id}">
        <span>${t.sheetNumber}</span>
        <strong>${q(t.name)}</strong>
        <small>L${t.depth}</small>
      </button>`).join("")}</div>`,Ge.innerHTML=`
    <label class="control-field"><span>Search</span>
      <input id="entity-search" class="layer-select" type="search" placeholder="Page, net or component">
      <div id="search-results" class="search-results"></div>
    </label>
    <div class="quick-actions">
      <button id="frame-selection">Frame</button>
      <button id="clear-selection">Clear</button>
    </div>`,qe.innerHTML=`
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
    </div>`,yt.querySelectorAll("[data-page]").forEach(t=>{t.addEventListener("click",()=>jt(t.dataset.page,!0))}),yt.querySelectorAll("[data-page-action]").forEach(t=>{t.addEventListener("click",()=>Ii(t.dataset.pageAction))}),Ge.querySelector("#entity-search").addEventListener("input",t=>{S2(t.target.value)}),Ge.querySelector("#frame-selection").addEventListener("click",km),Ge.querySelector("#clear-selection").addEventListener("click",Tn),qe.querySelector("#show-hierarchy").checked=U?.showHierarchy??!0,qe.querySelector("#show-hierarchy").addEventListener("change",t=>{U.showHierarchy=t.target.checked})}function jt(t,e){let s=X.byId.get(t);!s||!U||(k.selectedPageId=s.id,k.selectedSchematicFeature=null,U.selectedPageId=s.id,U.selectedFeatureId=0,Tt.textContent=JSON.stringify(s,null,2),e&&U.framePage(s),yt.querySelectorAll("[data-page]").forEach(r=>{r.classList.toggle("active",r.dataset.page===s.id)}))}function Ii(t){if(!U)return;if(t==="world"){U.frameWorld();return}let e=Math.max(0,X.pages.findIndex(r=>r.id===k.selectedPageId)),s=null;t==="previous"?s=X.pages[(e-1+X.pages.length)%X.pages.length]:t==="next"?s=X.pages[(e+1)%X.pages.length]:t==="parent"&&(s=X.byId.get(X.pages[e]?.parentId)),s&&jt(s.id,!0)}function k2(t){if(!t||!U)return;if(Tn(),t.kind==="page"&&t.pageId){jt(t.pageId,!0);return}if(t.kind!=="sheet")return;let e=X.pages.find(a=>a.sheetInstancePath===t.sheetInstancePath)||X.byId.get(k.selectedPageId),s=String(t.sheetFile||t.feature?.sheet_file||"").replace(/\\/g,"/"),r=String(t.sheetName||t.feature?.sheet_name||t.feature?.objectId||""),n=X.pages.find(a=>{if(e&&a.parentId&&a.parentId!==e.id)return!1;let i=String(a.sourcePath||"").replace(/\\/g,"/");return s&&i.endsWith(s)||r&&a.name===r})||X.pages.find(a=>{let i=String(a.sourcePath||"").replace(/\\/g,"/");return s&&i.endsWith(s)||r&&a.name===r});n&&jt(n.id,!0)}function S2(t){let e=Ge.querySelector("#search-results"),s=t.trim().toLowerCase();if(!s){e.innerHTML="";return}let r=X.pages.filter(a=>`${a.name} ${a.sheetPath}`.toLowerCase().includes(s)).slice(0,8),n=E.scene.nets.filter(a=>String(a.name).toLowerCase().includes(s)).slice(0,8);e.innerHTML=[...r.map(a=>`<button data-page="${a.id}"><b>${q(a.name)}</b><span>Page ${a.sheetNumber}</span></button>`),...n.map(a=>`<button data-schematic-net="${a.id}"><b>${q(a.name)}</b><span>${(X.manifest.netToPages?.[a.uid]||[]).length} pages</span></button>`)].join(""),e.querySelectorAll("[data-page]").forEach(a=>{a.addEventListener("click",()=>jt(a.dataset.page,!0))}),e.querySelectorAll("[data-schematic-net]").forEach(a=>{a.addEventListener("click",()=>xm(Number(a.dataset.schematicNet),!0))})}function xm(t,e){let s=E.scene.nets.find(n=>Number(n.id)===t);if(!s||!U)return;k.activeNetId=t,k.selectedFeatureId=0,k.selectedSchematicFeature=null,U.selectedFeatureId=0,U.selectedFeatureKey="",U.selectedSourceId="",X.activeNetUid=s.uid,U.activeNetUid=s.uid,we?.setHighlightedNet(s.uid),Tt.textContent=JSON.stringify(s,null,2),pt();let r=X.manifest.netToPages?.[s.uid]||[];e&&r.length&&jt(r[0],!0)}function Mm(t,e=null){let s=E.scene.nets.find(r=>r.uid===t);s&&(k.activeNetId=Number(s.id),X.activeNetUid=s.uid,U&&(U.activeNetUid=s.uid,U.selectedFeatureId=Number(e?.feature?.id||e?.featureId||0),U.selectedFeatureKey=e?.feature?.stableKey||e?.featureKey||"",U.selectedSourceId=e?.feature?.sourceId||e?.sourceId||""),we?.setHighlightedNet(s.uid),e&&(k.selectedSchematicFeature={...e,pageId:k.selectedPageId}),Tt.textContent=JSON.stringify(e?{...e,net:s}:s,null,2),pt())}function Tn(){k.activeNetId=0,k.selectedFeatureId=0,k.selectedSchematicFeature=null,X.activeNetUid="",U&&(U.activeNetUid="",U.selectedFeatureId=0,U.selectedFeatureKey="",U.selectedSourceId=""),we?.setSelection(null),we?.setHighlightedNet(""),Tt.textContent="No object selected",pt()}function km(){let t=X.byId.get(k.selectedPageId);t?U.framePage(t):U.frameWorld()}function E2(t){k.selectedPageId=t.sheetInstancePath&&X.pages.find(r=>r.sheetInstancePath===t.sheetInstancePath)?.id||k.selectedPageId,k.selectedFeatureId=0,k.selectedSchematicFeature={...t,pageId:k.selectedPageId},t.anchor&&(k.selectionAnchor=t.anchor),U&&(U.selectedPageId=k.selectedPageId,U.selectedFeatureId=Number(t.feature?.id||0));let e=t.netUid?E.scene.nets.find(r=>r.uid===t.netUid):null,s=t.reference?E.scene.componentFeatures.get(t.reference):null;s&&(k.selectedFeatureId=Number(s.featureId||0),wt?.setSelectionByReference(t.reference,{scroll:k.workspace==="bom"})),Tt.textContent=JSON.stringify({...t,net:e,component:s},null,2),pt()}function T2(t){let{page:e,feature:s}=t;if(!s){k.selectedSchematicFeature=null,U.selectedFeatureId=0,jt(e.id,!1),pt();return}let r=Number(s.id||0);if(k.selectedPageId=e.id,U.selectedPageId=e.id,U.selectedFeatureId=r,k.selectedSchematicFeature={...s,pageId:e.id},k.selectionAnchor=null,s.netUid){let n=E.scene.nets.find(a=>a.uid===s.netUid);if(n){xm(Number(n.id),!1),k.selectedSchematicFeature={...s,pageId:e.id},U.selectedFeatureId=r;return}}if(s.reference){let n=E.scene.componentFeatures.get(s.reference);if(n){js(Number(n.featureId),!1),k.selectedSchematicFeature={...s,pageId:e.id},U.selectedFeatureId=r;return}}k.activeNetId=0,k.selectedFeatureId=0,U.activeNetUid="",Tt.textContent=JSON.stringify({page:e.name,...s},null,2),pt()}function Ls(){let t=k.isolateNet,e=Ge?.querySelector?.("#isolate-net");e?.classList.toggle("active",t),e?.setAttribute("aria-pressed",String(t));let s=Me?.querySelector?.("[data-action=isolate]");s?.classList.toggle("active",t),s?.setAttribute("aria-pressed",String(t));let r=qe?.querySelector?.("#show-board");r&&(r.checked=k.showBoard);let n=qe?.querySelector?.("#show-components");n&&(n.checked=k.showComponents),It()}function A2(){let t=new Set;for(let e of vn())for(let s of Gl(e))t.add(s);return t}function Gl(t,e=E){let s=new Set,r=e.scene.nets.find(a=>Number(a.id)===Number(t)),n=new Set(e.scene.copperLayers.map(a=>Number(a.id)));for(let a of Object.keys(r?.layerBoundsMm||{})){let i=Number(a);n.has(i)&&s.add(i)}if(!s.size){let a=new Map(e.scene.copperLayers.map(i=>[i.name,Number(i.id)]));for(let i of r?.metrics?.layers||[]){let o=a.get(i);o!=null&&s.add(o)}}return s}function dr(){if(M){for(let e of De())$i(e);return}let t=A2();t.size&&(E.visible3dLayers=new Set(t),k.mode==="layer"?En(t):(E.compareLayers=new Set(t),E.desiredCompareLayers=new Set(t)))}function gr(t){let e=!!(t&&br()),s=k.isolateNet;if(e&&!k.isolateNet&&!M&&(E.preIsolation3dLayers=new Set(E.visible3dLayers),E.preIsolationCompareLayers=new Set(E.desiredCompareLayers.size?E.desiredCompareLayers:E.compareLayers)),k.isolateNet=e,M)dr();else if(k.isolateNet)dr();else if(E.preIsolation3dLayers||E.preIsolationCompareLayers){if(E.preIsolation3dLayers&&(E.visible3dLayers=new Set(E.preIsolation3dLayers)),E.preIsolationCompareLayers){let r=new Set(E.preIsolationCompareLayers);k.mode==="layer"?En(r):(E.compareLayers=r,E.desiredCompareLayers=new Set(r))}E.preIsolation3dLayers=null,E.preIsolationCompareLayers=null}Ed(k,s,e),Ls(),Je()}function Je(){(ar||yt).querySelectorAll("[data-mode]").forEach(r=>{let n=r.dataset.mode===k.mode;r.classList.toggle("active",n),r.setAttribute("aria-pressed",String(n))}),qe.querySelector("#show-board").checked=k.showBoard,qe.querySelector("#show-components").checked=k.showComponents,qe.querySelector("#separation").value=k.separation;let t=qe.querySelector("#navigation-sensitivity");t&&(t.value=k.navigationSensitivity);let e=yt.querySelector(".layer-list"),s=k.mode==="3d"?E.visible3dLayers:E.desiredCompareLayers;e.innerHTML=E.scene.copperLayers.map((r,n)=>`
    <label class="layer-row">
      <input type="checkbox" data-layer="${r.id}" ${s.has(Number(r.id))?"checked":""}>
      <span class="swatch" style="background:${Zi(Qi(r))}"></span>
      <span>${q(r.name)}</span><small>${n+1}</small>
    </label>`).join(""),e.querySelectorAll("[data-layer]").forEach(r=>r.addEventListener("change",()=>{Em(Number(r.dataset.layer),r.checked)})),Ls()}function Sm(t){t==="layer"?Dl():(k.mode="3d",L.frame(vs()),L.snap(),E.visibleTileIds=new Set),Je()}function Em(t,e,s=null){if(M){let r=Number(t);_l(s==null?null:[s],n=>e?n.delete(r):n.add(r));return}if(k.mode==="3d")e?E.visible3dLayers.add(t):E.visible3dLayers.delete(t),E.renderer?.invalidate?.();else{let r=new Set(E.desiredCompareLayers);e?r.add(t):r.delete(t),En(r)}Je()}function Tm(t,e=null){if(M){if(t==="inner")for(let r of De())r.analytic?.analytic?.ensureInnerSlices?.();_l(e==null?null:[e],(r,n)=>{let a=n?.scene.copperLayers||[];r.clear(),a.forEach((i,o)=>{t==="all"||t==="outer"&&(o===0||o===a.length-1)||t==="inner"&&o>0&&o<a.length-1||r.add(Number(i.id))})});return}let s=k.mode==="3d"?E.visible3dLayers:new Set;s.clear();for(let[r,n]of E.scene.copperLayers.entries())(t==="all"||t==="outer"&&(r===0||r===E.scene.copperLayers.length-1)||t==="inner"&&r>0&&r<E.scene.copperLayers.length-1)&&s.add(Number(n.id));k.mode==="3d"?(t==="inner"&&E.analytic?.analytic?.ensureInnerSlices?.(),E.renderer?.invalidate?.()):En(s),Je()}function Am(t){Td(k,t,()=>gr(!1)),Ls()}function Im(t){k.showComponents=!!t,k.savedShowComponents=k.showComponents,Ls()}function I2(t){k.showPlaceholders=!!t;for(let e of M?De():[E])e.renderer?.setPlaceholdersVisible(k.showPlaceholders);It()}function _2(){let t=new Set((E.scene?.layers||[]).map(r=>String(r.name))),e=new Set(k.hiddenBoardLayers),s=r=>{let n=(E.renderer?.entries||[]).find(i=>i.kind==="board"&&i.boardRole===r),a=n?.color||n?.material?.baseColor;return a?Zi(a):zS[r]};return DS.filter(r=>!t.size||t.has(r.name)).map(r=>({...r,color:s(r.role),visible:!e.has(`${r.role}:${r.side}`)}))}function R2(t,e,s){let r=`${t}:${e}`,n=new Set(k.hiddenBoardLayers);s?n.delete(r):n.add(r),k.hiddenBoardLayers=[...n];for(let a of M?De():[E])a.renderer?.setHiddenBoardLayers(k.hiddenBoardLayers);It()}function N2(t){k.realisticColors=!!t;for(let e of M?De():[E])An(e);It()}function An(t=E){if(!t.renderer)return;let e=new Map(t.scene.layers.map(s=>[Number(s.id),s]));for(let s of t.renderer.entries)s.kind==="copper"&&(s.color=ji(e.get(Number(s.layerId)),t));t.renderer.copperColors=new Map([...e].map(([s,r])=>[s,ji(r,t)])),t.renderer.invalidate?.(),t.renderer.setBarrelColor(fm(i2,[...um(t).slice(0,3),.78],lr(t))),t.scene.copperRealism=lr(t)}function _m(t,e=null){if(M){uE(ge(Number(t)||0,0,1),e);return}k.separation=ge(Number(t)||0,0,1),It()}function Rm(t){let e=Dn(t);k.navigationSensitivity=e,L?.setNavigationSensitivity(e),KS(e);let s=qe?.querySelector("#navigation-sensitivity");s&&(s.value=e),It()}function C2(){(ar||yt).querySelectorAll("[data-mode]").forEach(e=>e.addEventListener("click",()=>{Sm(e.dataset.mode)})),yt.querySelectorAll("[data-preset]").forEach(e=>e.addEventListener("click",()=>{Tm(e.dataset.preset)})),qe.querySelector("#show-board").addEventListener("change",e=>{Am(e.target.checked)}),qe.querySelector("#show-components").addEventListener("change",e=>{Im(e.target.checked)}),qe.querySelector("#separation").addEventListener("input",e=>{_m(e.target.value)}),qe.querySelector("#navigation-sensitivity")?.addEventListener("input",e=>{Rm(e.target.value)}),Ge.querySelector("#clear-selection").addEventListener("click",Ye),Ge.querySelector("#isolate-net").addEventListener("click",()=>{gr(!k.isolateNet)}),Ge.querySelector("#frame-selection").addEventListener("click",Xl),Ge.querySelector("#show-net-layers").addEventListener("click",Kl);let t=Ge.querySelector("#entity-search");t.addEventListener("input",()=>Cm(t.value))}function Nm(){Os(".rail-tab").forEach(t=>t.addEventListener("click",()=>{let e=t.dataset.tab,s=k.activeTab===e&&!Lt.classList.contains("panel-collapsed");k.activeTab=e,Lt.classList.toggle("panel-collapsed",s),Os(".rail-tab").forEach(r=>{r.classList.toggle("active",!s&&r.dataset.tab===e)}),Os(".tab-panel").forEach(r=>{r.classList.toggle("active",!s&&r.dataset.panel===e)})}))}function Kl(){if(M){lE();return}let t=E.scene.nets.find(r=>Number(r.id)===k.activeNetId);if(!t)return;let e=new Set(t.metrics?.layers||[]),s=k.mode==="3d"?E.visible3dLayers:new Set;s.clear();for(let r of E.scene.copperLayers)e.has(r.name)&&s.add(Number(r.id));k.mode==="3d"?(preset==="inner"&&E.analytic?.analytic?.ensureInnerSlices?.(),E.renderer?.invalidate?.()):En(s),Je()}function Cm(t){let e=Ge.querySelector("#search-results"),s=t.trim().toLowerCase();if(!s){e.innerHTML="";return}let r=E.scene.nets.filter(a=>String(a.name).toLowerCase().includes(s)).slice(0,8),n=[...E.scene.componentFeatures.values()].filter(a=>!E.hiddenComponents.has(String(a.designator||""))&&`${a.designator} ${a.value} ${a.footprint}`.toLowerCase().includes(s)).slice(0,6);e.innerHTML=[...r.map(a=>`<button data-net="${a.id}"><b>${q(a.name)}</b><span>${q(a.netClass||"")}</span></button>`),...n.map(a=>`<button data-feature="${a.featureId}"><b>${q(a.designator)}</b><span>${q(a.value)}</span></button>`)].join(""),e.querySelectorAll("[data-net]").forEach(a=>{a.addEventListener("click",()=>Vl(Number(a.dataset.net),!0))}),e.querySelectorAll("[data-feature]").forEach(a=>{a.addEventListener("click",()=>js(Number(a.dataset.feature),!0))})}function Vl(t,e){e&&(k.selectionAnchor=null),k.activeNetId=t,k.selectedFeatureId=0;let s=E.scene.nets.find(r=>Number(r.id)===t);k.workspace==="schematic"&&s&&U&&(X.activeNetUid=s.uid,U.activeNetUid=s.uid),jl(),Tt.textContent=JSON.stringify(s||{},null,2),pt(),k.isolateNet&&dr(),e&&s?.boundsMm&&L.frame(ql(Ll(Ds(s.boundsMm)))),Yi(Jg(s))}function js(t,e=!1){let s=E.scene.features.get(t);if(s?.kind==="component"&&Gn(ur(s),E.hiddenComponents))return;e&&(k.selectionAnchor=null),k.selectedFeatureId=t,k.activeNetId=Number(s?.netId||0);let r=ur(s);r&&wt?.setSelectionByReference(r,{scroll:k.workspace==="bom"});let n=Qg(s);n?.kind==="net"||n?.kind==="terminal"&&k.activeNetId?jl():Zg(),Tt.textContent=s?JSON.stringify(s,null,2):"No object selected",pt(),k.isolateNet&&k.activeNetId&&dr(),e&&s?.bounds&&Wl(s),Yi(n)}function Hl(t,e=!1){if(Gn(t,E.hiddenComponents))return;let s=E.scene.componentFeatures.get(t);if(wt?.setSelectionByReference(t,{scroll:k.workspace==="bom"}),!s?.featureId)return;Zg(),js(Number(s.featureId),!1);let r=B2(t);if(r){let{page:n,feature:a}=r;k.selectedPageId=n.id,k.selectedSchematicFeature={...a,pageId:n.id},U&&(U.selectedPageId=n.id,U.selectedFeatureId=Number(a.id||0)),we?.setSelection?.({kind:"component",featureKey:a.stableKey||"",sheetInstancePath:a.sheetInstancePath||n.sheetInstancePath||"",sourceId:a.sourceId||a.uuid||"",reference:t,feature:a,pageId:n.id}),e&&k.workspace==="schematic"&&(jt(n.id,!0),we?.frameSelection?.())}if(e&&k.workspace==="pcb"){let n=E.scene.features.get(Number(s.featureId));n?.bounds&&Wl(n,!0)}pt()}function ur(t){return t?.designator||t?.reference||t?.componentDesignator||""}function Bm(t=E){return vd(t.scene.manifest?.components||[],t.scene.componentModelCounts)}function Om(t){E.hiddenComponentRequest=t;let e=po(t,Bm());E.hiddenComponents=e.hiddenReferences,E.renderer?.setHiddenFeatureIds(e.hiddenFeatureIds),E.xrayKey=null,e.ambiguous.length&&console.warn(`[prism-semantic-viewer] keeping ambiguous components visible: ${e.ambiguous.join(", ")}`),e.unknown.length&&console.warn(`[prism-semantic-viewer] ignoring unknown components: ${e.unknown.join(", ")}`);let s=ur(E.scene.features.get(k.selectedFeatureId));Gn(s,E.hiddenComponents)&&Ye();let r=Ge.querySelector("input");return r?.value&&Cm(r.value),e}function ql(t,e=[...ws.keys()]){if(k.mode!=="layer"||!t)return t;let s=[];for(let r of e){let n=ws.get(Number(r));n&&s.push([t[0]+n[0],t[1]+n[1],0,t[3]+n[0],t[4]+n[1],0])}return s.length?zs(s):t}function Wl(t,e=!1){if(!t?.bounds)return;let s=Ll(t.bounds),r=e||t.kind==="component"||!!ur(t);if(k.mode==="layer"){let n=E.scene.copperLayers,a=(s[2]+s[5])*.5<0?n[n.length-1]:n[0];L.frame(ql(s,r&&a?[Number(a.id)]:void 0));return}if(r){let a=(s[2]+s[5])*.5<0,i=L.isBelow();a!==i&&L.setAxis("z",a)}L.frame(s)}function B2(t){if(!t||!U?.featuresByPage)return null;let e=X.byId.get(k.selectedPageId),s=[...e?[e]:[],...(X.pages||[]).filter(n=>n.id!==e?.id)],r=n=>{let a=String(n.kind||"").toLowerCase();return a==="component"||a==="symbol_body"||a==="symbol_instance"?0:a==="symbol_reference"?1:a.startsWith("pin")?2:3};for(let n of s){let a=(U.featuresByPage[n.id]||[]).filter(i=>String(i.reference||i.designator||i.componentDesignator||"")===t).sort((i,o)=>r(i)-r(o));if(a.length)return{page:n,feature:a[0]}}return null}function Ye(){k.activeNetId=0,k.selectedFeatureId=0,k.selectedSchematicFeature=null,k.selectionAnchor=null;let t=br(),e=k.isolateNet;t?e&&dr():(e&&gr(!1),em()),X.activeNetUid="",U&&(U.activeNetUid=""),we?.setSelection(null),we?.setHighlightedNet(""),Tt.textContent="No object selected",wt?.clearSelection?.(),pt(),Yi(null)}function _i(t){return`<div class="selection-properties">${t.map(([e,s])=>`
    <div class="selection-property">
      <small>${q(e)}</small>
      <strong title="${q(String(s))}">${q(String(s))}</strong>
    </div>`).join("")}</div>`}function zi(t,e,s){return`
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
      <div class="selection-card-title"><small>${q(t)}</small><strong>${q(e)}</strong></div>
      <button class="selection-card-close" type="button" aria-label="Clear selection">&times;</button>
    </div>`}function O2(t){let s=(E.topology.net_details?.[t.uid]||{}).terminals||[],r=t.metrics||{},n=Number(r.traceLengthMm||0).toFixed(2),a=r.objectCounts?.via||0,i=s.length,c=/^(VCC|VDD|GND|3V3|5V|12V|VIN|POWER)/i.test(t.name)?"#10b981":"#8b5cf6",l=t.netClass||"Default",d=s.length?s.map(f=>`
      <div class="selection-row pin-row-interactive" data-ref="${q(f.designator)}" data-pin="${q(f.pin)}">
        <span class="refdes-col"><strong>${q(f.designator)}</strong></span>
        <span class="pin-col">Pin ${q(f.pin)}</span>
        <span class="val-col" title="${q(f.value||"")}">${q(f.value||"-")}</span>
      </div>`).join(""):'<div class="selection-empty">No connected pin metadata is available.</div>';return`
    ${zi("Net",t.name,c)}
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
          <strong title="${q(l)}">${q(l)}</strong>
        </div>
      </div>
      
      <div class="selection-section">
        <span class="selection-section-title">Layers</span>
        <div class="net-layers-badges">
          ${(r.layers||[]).length?r.layers.map(f=>`<span class="layer-badge">${q(f)}</span>`).join(""):'<span class="layer-badge unknown">None</span>'}
        </div>
      </div>

      <div class="selection-section">
        <span class="selection-section-title">Connected Pins</span>
        <div class="selection-table compact-scroll" style="max-height: 120px;">
          ${d}
        </div>
      </div>
    </div>`}function P2(t,e=null){let s=El(t.designator),r=s?s.value:t.value||"Not specified",n=s?s.footprint:t.footprint||"Not specified",a=s?.parameters||{},i=a.Manufacturer||a.Mfr||"",o=a["Manufacturer Part Number"]||a.MPN||a["Part Number"]||"",c=a.kicad_dnp==="true"||a.DNP==="true"||a.kicad_in_bom==="false",l="";(i||o)&&(l=`
      <div class="selection-section">
        <span class="selection-section-title">Component details</span>
        <div class="selection-table">
          <div class="selection-row">
            <span><strong>Manufacturer</strong></span>
            <span title="${q(i)}">${q(i||"-")}</span>
          </div>
          <div class="selection-row">
            <span><strong>Part Number</strong></span>
            <span title="${q(o)}">${q(o||"-")}</span>
          </div>
        </div>
      </div>`);let d="";return e&&(d=`
      <div class="selection-section">
        <span class="selection-section-title">Selected Pin</span>
        <div class="selection-table">
          <div class="selection-row">
            <span><strong>Pin</strong></span>
            <span>Pin ${q(e.pinNumber||e.pin||"")}</span>
            <span title="${q(e.pinName||"")}">${q(e.pinName||"No name")}</span>
          </div>
          <div class="selection-row">
            <span><strong>Net</strong></span>
            <span class="net-ref-interactive" data-net-name="${q(e.netName||"")}">${q(e.netName||"Not connected")}</span>
          </div>
        </div>
      </div>`),`
    ${zi("Component",t.designator||"Unknown","#3b82f6")}
    <div class="selection-component-dashboard">
      ${c?'<div class="dnp-banner" style="background:#b45309;color:#fff;font-size:9px;font-weight:750;text-align:center;padding:3px;margin-bottom:8px;border-radius:2px;text-transform:uppercase;letter-spacing:0.05em;">DNP (Do Not Populate)</div>':""}
      ${_i([["Value",r],["Footprint",n.split(":").pop()||n]])}
      ${l}
      ${d}
    </div>`}function F2(t,e){let s=String(t.kind||"").toLowerCase(),r=s.startsWith("pin");if(s==="component"||s.includes("symbol"))return`
      ${zi("Component",t.reference||t.componentDesignator||"Unknown","#3b82f6")}
      ${_i([["Value",t.value||t.componentValue||"Not specified"],["Footprint",t.componentFootprint||t.footprint||"Not specified"],["Library",t.libraryRef||"Not specified"],["UID",t.componentUid||t.uuid||t.sourceId||"Not resolved"]])}
      <div class="selection-section">
        <span class="selection-section-title">Schematic placement</span>
        ${_i([["Page",e?.name||"Unknown"],["Sheet",t.sheetInstancePath||"/"]])}
      </div>`;let a=r?[["Symbol",t.reference||t.designator||"Unknown"],["Value",t.value||t.componentValue||"Not specified"],["Pin",`${t.pinNumber||"-"}${t.pinName?` ${t.pinName}`:""}`],["Net",t.netName||"Not connected"],["PCB Pad",t.pcbPadId||"Not resolved"],["Component UID",t.componentUid||"Not resolved"]]:[["Page",e?.name||"Unknown"],["Kind",t.kind.replaceAll("_"," ")],["Net",t.netName||"Not connected"]];return`
    ${zi(t.kind.replaceAll("_"," "),t.pinName||t.reference||t.designator||t.text||t.netName||"Schematic object","#3b82f6")}
    ${_i(a)}
    <div class="selection-section">
      <span class="selection-section-title">Source identity</span>
      <div class="selection-table">
        <div class="selection-row">
          <span><strong>${r?"Pin UUID":"UUID"}</strong></span>
          <span title="${q(t.uuid||t.sourceId||"")}">${q(t.uuid||t.sourceId||"-")}</span>
          <span title="${q(t.objectId||"")}">${q(t.objectId||"No object ID")}</span>
        </div>
        <div class="selection-row">
          <span><strong>Sheet</strong></span>
          <span>${q(e?.name||"Unknown")}</span>
          <span title="${q(t.sheetInstancePath||"")}">${q(t.sheetInstancePath||"/")}</span>
        </div>
      </div>
    </div>`}function pt(){if(It(),k.workspace==="bom"){Me.hidden=!0,Me.innerHTML="";return}let t=E.scene.features.get(k.selectedFeatureId),e=t?.kind==="component"?t:null,s=k.workspace==="schematic"?k.selectedSchematicFeature:null,r=s?X.byId.get(s.pageId):null,n=k.activeNetId?E.scene.nets.find(f=>Number(f.id)===k.activeNetId):null;if(!n&&s&&(s.netUid?n=E.scene.nets.find(f=>f.uid===s.netUid):s.netName&&(n=ks(E.scene.nets,s.netName))),!e&&s){let f=s.reference||s.componentDesignator||s.designator;f&&(e=E.scene.componentFeatures.get(f)||{designator:f})}if(!e&&!n&&!s){Me.hidden=!0,Me.innerHTML="";return}let a="";if(n)a=O2(n);else if(e){let f=s?.kind?.startsWith("pin")?s:null;a=P2(e,f)}else s&&(a=F2(s,r));Me.innerHTML=`
    ${a}
    <div class="selection-card-actions">
      ${n?`
        <button type="button" data-action="isolate" aria-keyshortcuts="I" title="Toggle isolated net view (I)" class="${k.isolateNet?"active":""}">Isolate</button>
        <button type="button" data-action="net-layers">Layers</button>
      `:""}
      <button type="button" data-action="frame">Frame selection</button>
    </div>`,Me.hidden=!1;let i=k.workspace==="schematic"?et:K,o=k.selectionAnchor,c=Me.offsetWidth||360,l=Me.offsetHeight||330;if(o){let f=Math.max(16,i.clientWidth-c-24),p=Math.max(16,i.clientHeight-l-24);Me.style.left=`${ge(o.x+18,16,f)}px`,Me.style.top=`${ge(o.y+18,16,p)}px`}else Me.style.left="20px",Me.style.top="20px";if(Me.querySelector(".selection-card-close").addEventListener("click",Ye),Me.querySelector("[data-action=frame]").addEventListener("click",Xl),n){let f=Me.querySelector("[data-action=isolate]");f&&f.addEventListener("click",()=>{gr(!k.isolateNet)});let p=Me.querySelector("[data-action=net-layers]");p&&p.addEventListener("click",Kl),Me.querySelectorAll(".pin-row-interactive").forEach(y=>{y.addEventListener("click",()=>{let b=y.dataset.ref,u=y.dataset.pin;if(!b)return;let m=((E.topology.net_details?.[n.uid]||{}).terminals||[]).find(v=>v.designator===b&&v.pin===u),w=qS(m);w?js(w,!0):Hl(b,!0)})})}let d=Me.querySelector(".net-ref-interactive");d&&d.addEventListener("click",()=>{let f=d.dataset.netName;if(!f)return;let p=ks(E.scene.nets,f);p&&Vl(Number(p.id),!0)})}function Xl(){if(k.workspace==="schematic"){km();return}let t=E.scene.features.get(k.selectedFeatureId);if(t?.bounds)Wl(t);else{let e=E.scene.nets.find(s=>Number(s.id)===k.activeNetId);e?.boundsMm&&L.frame(ql(Ll(Ds(e.boundsMm))))}}function Qb(t){let e=K.getBoundingClientRect(),s=Math.max(1,e.width||K.clientWidth||1),r=Math.max(1,e.height||K.clientHeight||1),n=(t.clientX-e.left)/s*2-1,a=1-(t.clientY-e.top)/r*2;return{ndcX:n,ndcY:a,width:s,height:r}}function Ri(){return M&&M.bounds||vs()}function Pm(){K.addEventListener("contextmenu",t=>t.preventDefault()),K.addEventListener("pointerdown",t=>{if(M){M.framed=!0;let s=t.button===0&&M.routeMode&&M.move.allowed&&!t.shiftKey?Pl(t):null;if(s){Vg(t,{harness:s.tube.harness,kind:"segment",id:s.tube.id,fromMm:s.pointMm}),K.setPointerCapture(t.pointerId);return}}if(k.dragging=!0,k.lastX=t.clientX,k.lastY=t.clientY,k.pointerStartX=t.clientX,k.pointerStartY=t.clientY,k.dragMode=k.mode==="layer"||t.shiftKey||t.button!==0?"pan":"orbit",k.dragMode==="orbit"&&L){let{ndcX:e,ndcY:s,width:r,height:n}=Qb(t);L.beginOrbitPivot(e,s,r,n,k.mode==="layer",Ri())}else L?.clearOrbitPivot?.();K.setPointerCapture(t.pointerId)}),K.addEventListener("pointermove",t=>{if(M?.harnessDrag&&Hg(t))return;if(!k.dragging){FE(t);return}let e=t.clientX-k.lastX,s=t.clientY-k.lastY;k.lastX=t.clientX,k.lastY=t.clientY,k.dragMode==="pan"?L.pan(e,s,K.clientHeight,k.mode==="layer"):L.orbit(e,s)}),K.addEventListener("pointerup",async t=>{if(M?.harnessDrag){Wg(t),K.hasPointerCapture?.(t.pointerId)&&K.releasePointerCapture(t.pointerId);return}k.dragging=!1,L?.clearOrbitPivot?.(),K.releasePointerCapture(t.pointerId),!(Math.hypot(t.clientX-k.pointerStartX,t.clientY-k.pointerStartY)>=3)&&k.clickSelect&&(t.button===0?await tg(t):t.button===2&&await D2(t))}),K.addEventListener("pointercancel",()=>{pr(),k.dragging=!1,L?.clearOrbitPivot?.()}),K.addEventListener("dblclick",async t=>{k.clickSelect&&(M?.harnessClicked||(await tg(t),k.selectedFeatureId||k.activeNetId?Xl():L?.frame(Ri())))}),K.addEventListener("wheel",t=>{if(!L)return;M&&(M.framed=!0),t.preventDefault();let e=k.mode==="layer",s=t.deltaMode===1?16:t.deltaMode===2?Math.max(1,K.clientHeight):1,r=t.deltaX*s,n=t.deltaY*s,{ndcX:a,ndcY:i,width:o,height:c}=Qb(t),l=Ri(),d=l?(l[2]+l[5])*.5:0;if(t.ctrlKey){L.dollyAt(n*3.5,a,i,o,c,e,d);return}if(t.shiftKey||Math.abs(r)>.5&&Math.abs(r)>Math.abs(n)*.35){let f=t.shiftKey&&Math.abs(r)<.5?-n:-r,p=t.shiftKey&&Math.abs(r)<.5?0:-n;L.pan(f,p,K.clientHeight,e)}else L.dollyAt(n,a,i,o,c,e,d)},{passive:!1}),window.addEventListener("keydown",zm),L2()}function L2(){let t=!1,e,s,r=0,n=0;Me.addEventListener("pointerdown",a=>{if(!a.target.closest(".selection-card-head")||a.target.closest(".selection-card-close"))return;t=!0,Me.classList.add("dragging");let o=Me.getBoundingClientRect();r=o.left,n=o.top,e=a.clientX,s=a.clientY,Me.setPointerCapture(a.pointerId),a.stopPropagation()}),Me.addEventListener("pointermove",a=>{if(!t)return;let i=a.clientX-e,o=a.clientY-s,c=k.workspace==="schematic"?et:K,l=Me.offsetWidth||360,d=Me.offsetHeight||330,f=Math.max(16,c.clientWidth-l-24),p=Math.max(16,c.clientHeight-d-24),y=ge(r+i,16,f),b=ge(n+o,16,p);Me.style.left=`${y}px`,Me.style.top=`${b}px`,k.selectionAnchor={x:y-18,y:b-18},a.stopPropagation()}),Me.addEventListener("pointerup",a=>{t&&(t=!1,Me.classList.remove("dragging"),Me.releasePointerCapture(a.pointerId),a.stopPropagation())})}function j2(){Os("[data-workspace]").forEach(t=>{t.addEventListener("click",()=>Fm(t.dataset.workspace))})}function Fm(t){if(t==="schematic"&&!U||t==="bom"&&!wt)return;k.workspace=t,Lt.classList.remove("workspace-pcb","workspace-schematic","workspace-bom","workspace-stackup"),Lt.classList.add(`workspace-${t}`),(t==="schematic"&&(k.activeTab==="view"||k.activeTab==="inspect"||k.activeTab==="stats")||t==="bom"||t==="stackup")&&Gi("layers");let e=fe('.rail-tab[data-tab="layers"]');e&&(t==="schematic"?(e.textContent="Pages",e.title="Schematic pages"):t==="bom"?(e.textContent="Summary",e.title="BoM summary"):(e.textContent="Layers",e.title="Layers and compare"));let s=t==="schematic",r=t==="bom",n=t==="stackup";if(K.hidden=s||r||n,et&&(et.hidden=!s),Ni&&(Ni.hidden=!s||!we),Ci&&(Ci.hidden=!s),Bi&&(Bi.hidden=!r),nt&&(nt.hidden=!n),xe.hidden=s||r||n,bl&&(bl.hidden=s||r||n),pn.hidden=s||r||n,mn&&(mn.hidden=!s),Os("[data-workspace]").forEach(a=>{a.classList.toggle("active",a.dataset.workspace===t)}),Ki.textContent=r?"Semantic BoM active":s?we?"SVG DOM + WebGPU schematic world active":"WebGPU schematic world active":n?"Layer Stackup active":"WebGPU semantic glTF active",s&&!X.fitted&&(U.resize(),U.frameWorld(),X.fitted=!0),!s&&!r&&!n&&(E.renderer?.resize(),k.mode==="layer"&&Dl()),n)try{W2()}catch(a){console.error("Failed to render stackup workspace",a),nt&&(nt.innerHTML=`
          <div class="selection-empty" style="padding:40px;text-align:center;">
            Stackup view failed to render. ${q(a?.message||String(a))}
          </div>
        `)}zl(),pt()}function U2(){et.addEventListener("pointerdown",t=>{we?.worldActive||we?.active||(k.schematicDragging=!0,k.schematicLastX=t.clientX,k.schematicLastY=t.clientY,k.schematicStartX=t.clientX,k.schematicStartY=t.clientY,et.setPointerCapture(t.pointerId))}),et.addEventListener("pointermove",t=>{if(we?.worldActive||we?.active||!k.schematicDragging||!U)return;let e=t.clientX-k.schematicLastX,s=t.clientY-k.schematicLastY;k.schematicLastX=t.clientX,k.schematicLastY=t.clientY,U.pan(e,s)}),et.addEventListener("pointerup",async t=>{if(!(we?.worldActive||we?.active)&&(k.schematicDragging=!1,et.releasePointerCapture(t.pointerId),Math.hypot(t.clientX-k.schematicStartX,t.clientY-k.schematicStartY)<3)){let e=await U.pickFeature(t.clientX,t.clientY);e?T2(e):Tn()}}),et.addEventListener("dblclick",t=>{if(we?.worldActive||we?.active)return;let e=U.hitPage(t.clientX,t.clientY);e&&jt(e.id,!0)}),et.addEventListener("wheel",t=>{we?.worldActive||we?.active||(t.preventDefault(),U.zoom(t.deltaY,t.clientX,t.clientY))},{passive:!1})}function Zb(t,e=11,s=32){let r=gs(t,lt),n=gs([t[0]+1e-4,t[1],t[2]],lt),a=gs([t[0],t[1]+1e-4,t[2]],lt);if(!r||!n||!a)return null;let i=Math.max(Math.hypot(n.x-r.x,n.y-r.y),Math.hypot(a.x-r.x,a.y-r.y))/1e-4;if(!(i>0))return null;let o=e/i,c=[];for(let l=0;l<s;l++){let d=2*Math.PI*l/s,f=gs([t[0]+o*Math.cos(d),t[1]+o*Math.sin(d),t[2]],lt);if(!f)return null;c.push(f)}return{centre:r,ring:c}}function hl(t,e){if(!_e||!K)return null;let s=K.getBoundingClientRect(),r=(t-s.left)/s.width*2-1,n=1-(e-s.top)/s.height*2;return ch(_e.matrix,r,n)}var eg=0;async function tg(t){if(!_e)return;let e=++eg,s=K.getBoundingClientRect();k.selectionAnchor={x:t.clientX-s.left,y:t.clientY-s.top};let r=await Lm(t);if(e===eg){if(M){let n=r.kind==="tube"?r.tube:r.occurrenceKey==null&&r.kind!=="analytic"?Pl(t)?.tube:null;M.harnessClicked=!!n,n?Kg({harness:n.harness,kind:n.strand?"wire":"segment",id:n.strand??n.id},t.shiftKey):aE(r);return}(r.kind==="feature"||r.kind==="board")&&(k.selectedOccurrence=r.occurrenceIndex),r.featureId?js(r.featureId,!0):Ye()}}async function D2(t){if(!_e||!Fi)return;let e=await Lm(t),s=M?M.placements.get(e.occurrenceKey)?.board:E;if(!s)return;let r=s.scene.features.get(e.featureId),n=ur(r),a=n?El(n,s):null;Fi({clientX:t.clientX,clientY:t.clientY,reference:n||void 0,value:String(a?.value||r?.value||"")||void 0})}function Lm(t){let e=K.getBoundingClientRect();return jm((t.clientX-e.left)*K.width/e.width,(t.clientY-e.top)*K.height/e.height)}async function jm(t,e){if(M){let r=await nE(t,e);if(r?.kind!=="analytic"||!r.renderer)return r;let n=De().find(i=>i.renderer===r.renderer);if(!n?.analytic)return r;let a=await pi(n.analytic,r.operationIndex)||await el(n.analytic,r.operationIndex,n.scene);return{...r,featureId:a||null}}let s=await z2(t,e);if(s?.kind==="analytic"&&E.analytic){let r=await pi(E.analytic,s.operationIndex)||await el(E.analytic,s.operationIndex,E.scene);return{...s,featureId:r||null}}return s}function z2(t,e){return E.renderer.pick(_e,t,e,{activeNetId:k.activeNetId,selectedFeatureId:k.selectedFeatureId,layerOffsets:bn(),visibleLayers:k.mode==="3d"?E.visible3dLayers:E.compareLayers,showBoard:k.showBoard,showComponents:k.showComponents,componentOpacity:ge(1-k.separation/.1,0,1),boardOpacity:1-k.separation*.72,isolateNet:k.isolateNet,compareMode:k.mode==="layer",compareOffsets:ws,visibleTileIds:k.mode==="3d"?E.visibleTileIds:null})}async function Um(t,e){if(!_e||!(M||E.renderer))return null;let s=K.getBoundingClientRect(),r=await jm((t-s.left)*K.width/s.width,(e-s.top)*K.height/s.height),n=M?M.placements.get(r.occurrenceKey)?.board:E,a=r.featureId&&n?Qg(n.scene.features.get(r.featureId),n):null;return{...r,renderer:void 0,selection:a}}function Dm(t,e,s){let r=t.scene.componentFeatures.get(String(e)),n=r?t.scene.features.get(Number(r.featureId))?.bounds:null;if(!n)return null;let a=n[2]+n[5]>=0;return s([(n[0]+n[3])/2,(n[1]+n[4])/2,a?n[5]:n[2]])}function gs(t,e){if(!_e)return null;let s=da(_e.matrix,zo(e,t),_e.viewport);if(!s)return null;let r=K.getBoundingClientRect();return{x:r.left+s.x*r.width/K.width,y:r.top+s.y*r.height/K.height}}function G2(t,e){if(!M||!K)return null;let s=K.getBoundingClientRect(),r=(t-s.left)/s.width*2-1,n=1-(e-s.top)/s.height*2,a=oh(L,r,n,s.width/Math.max(s.height,1)),i=M.placed.filter(c=>c.primitives&&c.occurrence.pickSurface).map(c=>({key:c.occurrence.path,matrix:c.matrix,primitives:c.primitives})),o=lh(i,a);return o?{occurrence:o.key,pointMm:o.point.map(c=>c/Nl),normal:o.normal,toCamera:a.direction.map(c=>-c)}:null}function zm(t){if(!hr())return;if(Od(t)){t.key==="Escape"&&t.target instanceof HTMLInputElement&&t.target.blur();return}if(Pd(t))return;let e=t.key.toLowerCase();if(k.workspace==="schematic"){if(e==="/")t.preventDefault(),Gi("search"),Ge.querySelector("#entity-search")?.focus();else if(e==="escape")X.activeNetUid?(X.activeNetUid="",k.activeNetId=0,U.activeNetUid="",we?.setHighlightedNet(""),pt()):Tn();else if(e==="~"||t.key==="~"){t.preventDefault();let s=k.selectedSchematicFeature?.netUid;s&&(X.activeNetUid===s?(X.activeNetUid="",k.activeNetId=0,U.activeNetUid="",we?.setHighlightedNet("")):Mm(s,k.selectedSchematicFeature))}else if(e==="home")U?.frameWorld();else if(e==="[")Ii("previous");else if(e==="]")Ii("next");else if(e==="n"){t.preventDefault();let s=U?.cycleNetIntrasheetLink(t.shiftKey?-1:1);s?.pageId&&(k.selectedPageId=s.pageId,U.selectedPageId=s.pageId,Km())}else if(t.altKey&&e==="arrowup")Ii("parent");else if(t.key.startsWith("Arrow")){t.preventDefault();let s=t.key==="ArrowRight"?32:t.key==="ArrowLeft"?-32:0,r=t.key==="ArrowDown"?32:t.key==="ArrowUp"?-32:0;U?.pan(s,r)}return}if(M&&CE(t,e)){t.preventDefault();return}if(e==="/")t.preventDefault(),Gi("search"),Ge.querySelector("#entity-search").focus();else if(e==="escape")Ye();else if(e==="i"&&k.workspace==="pcb"&&br())t.preventDefault(),gr(!k.isolateNet);else if(e==="home")L.frame(Ri());else if(e==="`")cm(!k.showStats);else if(e==="5"&&k.mode==="3d")V2();else if(["x","y","z"].includes(e))L.setAxis(e,t.shiftKey);else if(e==="f")L.flip();else if(e==="r")L.rotateZ(t.shiftKey?-1:1);else if(e===" "){t.preventDefault();let s=E.scene.features.get(k.selectedFeatureId);s?.bounds&&L.setFocus([(s.bounds[0]+s.bounds[3])/2,(s.bounds[1]+s.bounds[4])/2,(s.bounds[2]+s.bounds[5])/2])}else if(t.key.startsWith("Arrow")){t.preventDefault();let s=t.key==="ArrowRight"?32:t.key==="ArrowLeft"?-32:0,r=t.key==="ArrowDown"?32:t.key==="ArrowUp"?-32:0;L.pan(s,r,K.clientHeight,k.mode==="layer")}}function Gi(t){k.activeTab=t,Lt.classList.remove("panel-collapsed"),Os(".rail-tab").forEach(e=>{e.classList.toggle("active",e.dataset.tab===t)}),Os(".tab-panel").forEach(e=>{e.classList.toggle("active",e.dataset.panel===t)})}var wl=NaN,vl=NaN,xl="",dt=null,ms=!1,or=!1,hn=96,K2={"x:1":"Right (+X)","x:-1":"Left (-X)","y:1":"Back (+Y)","y:-1":"Front (-Y)","z:1":"Top (+Z)","z:-1":"Bottom (-Z)"};function V2(){!L||k.mode==="layer"||L.setOrthographic(!L.orthographic)}function nr(){if(!xe||!L)return;let t=Math.min(window.devicePixelRatio||1,2),e=Math.round(hn*t),s=dt?`${dt.axis}:${dt.sign}`:"",r=`${t}|${s}|${ms?1:0}|${or?1:0}`;if(L.azimuth===wl&&L.polar===vl&&xe.width===e&&xe.height===e&&r===xl)return;(xe.width!==e||xe.height!==e)&&(xe.width=e,xe.height=e),wl=L.azimuth,vl=L.polar,xl=r;let n=xe.getContext("2d");n.setTransform(t,0,0,t,0,0),n.clearRect(0,0,hn,hn);let a=hn/2,i=hn/2,o=31;n.beginPath(),n.arc(a,i,44,0,Math.PI*2),n.fillStyle=or?"rgba(15, 23, 42, 0.42)":ms?"rgba(15, 23, 42, 0.28)":"rgba(15, 23, 42, 0.14)",n.fill(),n.lineWidth=1,n.strokeStyle=or||ms?"rgba(226, 232, 240, 0.34)":"rgba(148, 163, 184, 0.22)",n.stroke();let c=L.basis(),l=[{axis:"x",label:"X",color:"#ef4444",vector:[1,0,0]},{axis:"y",label:"Y",color:"#22c55e",vector:[0,1,0]},{axis:"z",label:"Z",color:"#3b82f6",vector:[0,0,1]}],d=[];for(let b of l)for(let u of[-1,1]){let g=b.vector.map(v=>v*u),h=pl(g,c.right),m=-pl(g,c.up),w=pl(g,c.back);d.push({...b,sign:u,depth:w,point:[a+h*o,i+m*o]})}let f=d.sort((b,u)=>b.depth-u.depth),p=!1,y=()=>{p||(p=!0,n.beginPath(),n.arc(a,i,2.5,0,Math.PI*2),n.fillStyle="rgba(226, 232, 240, 0.72)",n.fill())};Oi=[];for(let b of f){b.depth>=0&&y();let u=b.sign===1,g=!!(dt&&dt.axis===b.axis&&dt.sign===b.sign),h=ge((b.depth+1)*.5,0,1),m=(u?10.5:8.2)+(g?1.4:0),w=b.point[0]-a,v=b.point[1]-i,x=Math.hypot(w,v);if(x>m*.5&&(u||g||b.depth>.1)){let S=Math.max(0,x-m+1),A=a+w/x*S,N=i+v/x*S;n.save(),n.beginPath(),n.moveTo(a,i),n.lineTo(A,N),n.lineCap="round",n.strokeStyle=b.color,n.lineWidth=u?g?2.8:2.3:1.4,n.globalAlpha=u?.55+h*.45:g?.75:.32*h,n.stroke(),n.restore()}n.save(),n.beginPath(),n.arc(b.point[0],b.point[1],m,0,Math.PI*2),u?(n.globalAlpha=.62+h*.38,n.fillStyle=b.color,n.fill(),n.lineWidth=g?2:1.25,n.strokeStyle=g?"#ffffff":"rgba(15, 23, 42, 0.42)",n.stroke()):(n.globalAlpha=g?.95:.48+h*.42,n.fillStyle=g?b.color:"rgba(15, 23, 42, 0.72)",n.fill(),n.lineWidth=g?2:1.75,n.strokeStyle=g?"#ffffff":b.color,n.stroke()),n.restore();let T=!u&&(g||b.depth>.35);(u||T)&&(n.save(),n.fillStyle="#ffffff",n.font=u?"700 11px Inter, system-ui, -apple-system, sans-serif":"700 9px Inter, system-ui, -apple-system, sans-serif",n.textAlign="center",n.textBaseline="middle",n.globalAlpha=u?.72+h*.28:g?1:.9,n.fillText(u?b.label:`-${b.label}`,b.point[0],b.point[1]+.5),n.restore()),Oi.push({...b,radius:m+4})}y()}function sg(t){let e=xe.getBoundingClientRect(),s=t.clientX-e.left,r=t.clientY-e.top,n=null;for(let a of Oi){let i=Math.hypot(s-a.point[0],r-a.point[1]);i>a.radius||(!n||a.depth>n.item.depth+.05||Math.abs(a.depth-n.item.depth)<=.05&&i<n.dist)&&(n={item:a,dist:i})}return n?.item||null}function Gm(){if(!xe||xe.dataset.bound==="true")return;xe.dataset.bound="true";let t=!1,e=!1,s=0,r=0,n=0,a=0;xe.addEventListener("pointerenter",()=>{ms=!0,nr()}),xe.addEventListener("pointerleave",()=>{t||(ms=!1,dt=null,xe.classList.remove("axis-hover"),xe.title="Click an axis to align \xB7 drag to orbit",nr())}),xe.addEventListener("pointerdown",o=>{o.button!==0||!L||(o.stopPropagation(),t=!0,e=!1,s=n=o.clientX,r=a=o.clientY,ms=!0,xe.setPointerCapture?.(o.pointerId))}),xe.addEventListener("pointermove",o=>{if(t&&L){let d=o.clientX-n,f=o.clientY-a;n=o.clientX,a=o.clientY,!e&&Math.hypot(o.clientX-s,o.clientY-r)>=3&&(e=!0,or=!0,dt=null,xe.classList.remove("axis-hover"),xe.classList.add("dragging"),L.clearOrbitPivot(),k.dragging=!0),e&&(M&&(M.framed=!0),k.mode==="layer"?L.pan(d,f,K.clientHeight,!0):L.orbit(d,f));return}let c=sg(o);(c?.axis!==dt?.axis||c?.sign!==dt?.sign)&&(dt=c?{axis:c.axis,sign:c.sign}:null,xe.classList.toggle("axis-hover",!!c),xe.title=c?`${K2[`${c.axis}:${c.sign}`]} \xB7 click to align, drag to orbit`:"Click an axis to align \xB7 drag to orbit",nr())});let i=(o,c=!1)=>{if(!t)return;t=!1;let l=e;e=!1,or=!1,k.dragging=!1,xe.classList.remove("dragging"),xe.hasPointerCapture?.(o.pointerId)&&xe.releasePointerCapture(o.pointerId);let d=xe.getBoundingClientRect(),f=!c&&o.clientX>=d.left&&o.clientX<=d.right&&o.clientY>=d.top&&o.clientY<=d.bottom;if(ms=f,f||(dt=null,xe.classList.remove("axis-hover")),!c&&!l&&L){let p=sg(o);if(p){M&&(M.framed=!0);let y=p.sign<0,b=L.isAlignedWith(p.axis,y);L.setAxis(p.axis,b?!y:y)}}nr()};xe.addEventListener("pointerup",o=>i(o,!1)),xe.addEventListener("pointercancel",o=>i(o,!0))}function H2(){if(k.mode!=="layer"||!_e){pn.firstChild&&(pn.textContent="");return}let t=vs(),e=nm();pn.innerHTML=E.scene.copperLayers.filter(s=>e.has(Number(s.id))).map(s=>{let r=ws.get(Number(s.id))||[0,0,0],n=q2([t[0]+r[0],t[4]+r[1],0],_e.matrix,K.clientWidth,K.clientHeight);return!n||n[0]<-100||n[0]>K.clientWidth+100||n[1]<-100||n[1]>K.clientHeight+100?"":`<span style="left:${n[0]}px;top:${n[1]}px">${q(s.name)}</span>`}).join("")}function Km(){if(k.workspace!=="schematic"||!U){mn.innerHTML="";return}mn.innerHTML=X.visiblePages.filter(t=>U.pagePixelWidth(t)>120).map(t=>{let[e,s]=U.worldToScreen(t.worldX+8*U.scale,t.worldY-6*U.scale),r=t.id===k.selectedPageId,a=X.activeNetUid&&t.netUids.includes(X.activeNetUid)?"#18ef52":r?"#3b82f6":"#4b8de8";return`<div class="schematic-page-label" style="left:${e}px;top:${s}px;border-left-color:${a}">
        <strong>${q(t.name)}</strong>
        <small>Page ${t.sheetNumber} &middot; ${t.featureCount.toLocaleString()} features</small>
      </div>`}).join("")}function q2(t,e,s,r){let n=t[0],a=t[1],i=t[2],o=e[0]*n+e[4]*a+e[8]*i+e[12],c=e[1]*n+e[5]*a+e[9]*i+e[13],l=e[3]*n+e[7]*a+e[11]*i+e[15];return Math.abs(l)<1e-8?null:[(o/l*.5+.5)*s,(.5-c/l*.5)*r]}function pl(t,e){return t[0]*e[0]+t[1]*e[1]+t[2]*e[2]}function Ml(t,e){k.frameSamples.push({intervalMs:t,cpuMs:e}),k.frameSamples.length>180&&k.frameSamples.shift()}function rg(t,e){if(!t.length)return 0;let s=[...t].sort((r,n)=>r-n);return s[Math.min(s.length-1,Math.floor((s.length-1)*e))]}function kl(t){if(!Ti||(k.frames+=1,t-k.fpsAt<=500))return;k.fps=k.frames*1e3/(t-k.fpsAt);let e=k.frameSamples;if(k.frameIntervalMs=e.length?e.reduce((a,i)=>a+i.intervalMs,0)/e.length:0,k.frameCpuMs=e.length?e.reduce((a,i)=>a+i.cpuMs,0)/e.length:0,k.frameIntervalP95Ms=rg(e.map(a=>a.intervalMs),.95),k.frameCpuP95Ms=rg(e.map(a=>a.cpuMs),.95),k.frames=0,k.fpsAt=t,lm(),k.workspace==="bom"){let a=wt?.payload?.counts||{},i=[["Renderer","BoM DOM table"],["Schema",wt?.payload?.schema||"-"],["Grouped rows",a.rows||0],["Components",a.components||0],["DNP components",a.dnpComponents||0],["Extra columns",wt?.payload?.extraColumns?.length||0],["Frame interval",`${k.frameIntervalMs.toFixed(2)} ms avg / ${k.frameIntervalP95Ms.toFixed(2)} p95`],["CPU frame",`${k.frameCpuMs.toFixed(2)} ms avg / ${k.frameCpuP95Ms.toFixed(2)} p95`],["FPS",k.fps.toFixed(1)]];Ti.innerHTML=i.map(([o,c])=>`<dt>${o}</dt><dd>${c}</dd>`).join("");return}let s=k.workspace==="schematic"&&U?U.stats():null,r=k.workspace==="schematic"&&we?we.stats():null,n=k.workspace==="schematic"&&U?we?.active?[["Renderer","SVG DOM schematic detail"],["Pages",X.pages.length],["Mounted pages",r.mountedPages],["Active page",r.activePage],["DOM nodes",r.domNodes.toLocaleString()],["Indexed features",r.indexedFeatures.toLocaleString()],["Indexed nets",r.indexedNets.toLocaleString()],["SVG cache",`${r.cachedSvgPages} pages / ${(r.cachedSvgBytes/1048576).toFixed(1)} MB`],["Selection",`${r.selectionMs.toFixed(1)} ms`],["Active net",E.scene.nets.find(a=>a.uid===X.activeNetUid)?.name||"-"],["Tracking links",`${s.netFlowSegments} total / ${s.netFlowIntrasheetSegments} local`],["Tracking verts",s.netFlowVertices.toLocaleString()],["Mount",`${r.mountMs.toFixed(1)} ms`],["Highlight",`${r.highlightMs.toFixed(1)} ms`],["Fallback",r.fallbackReason||"-"],["Frame interval",`${k.frameIntervalMs.toFixed(2)} ms avg / ${k.frameIntervalP95Ms.toFixed(2)} p95`],["CPU frame",`${k.frameCpuMs.toFixed(2)} ms avg / ${k.frameCpuP95Ms.toFixed(2)} p95`],["FPS",k.fps.toFixed(1)]]:[["Renderer",we?"SVG DOM + WebGPU world":"WebGPU schematic world"],["Pages",X.pages.length],["Visible pages",X.visiblePages.length],["DOM pages",r?r.mountedPages:0],["DOM nodes",r?r.domNodes.toLocaleString():"0"],["Indexed SVG features",r?r.indexedFeatures.toLocaleString():"0"],["SVG cache",r?`${r.cachedSvgPages} pages / ${(r.cachedSvgBytes/1048576).toFixed(1)} MB`:"0 pages"],["JS heap",r?.heapMb?`${r.heapMb.toFixed(1)} MB`:"-"],["Hierarchy links",X.manifest.edges?.length||0],["Selected page",X.byId.get(k.selectedPageId)?.name||"-"],["Active net",E.scene.nets.find(a=>a.uid===X.activeNetUid)?.name||"-"],["Tracking links",`${s.netFlowSegments} total / ${s.netFlowIntrasheetSegments} local`],["Downloaded",`${(U.downloadedBytes/1048576).toFixed(1)} MB`],["Resident vectors",`${(s.residentVectorBytes/1048576).toFixed(1)} MB`],["Vector pages",`${s.vectorChunks} loaded / ${s.vectorLoads} loading`],["Vector draw",`${s.vectorVertices.toLocaleString()} verts / ${s.vectorDrawChunks} chunks`],["Native detail",`${s.nativeDetailPages} pages @ ${s.nativePxPerMm} / ${s.nativeThresholdPxPerMm} px/mm`],["Vector failures",s.failedVectorChunks],["Truncated",s.truncatedVectors],["Frame interval",`${k.frameIntervalMs.toFixed(2)} ms avg / ${k.frameIntervalP95Ms.toFixed(2)} p95`],["CPU frame",`${k.frameCpuMs.toFixed(2)} ms avg / ${k.frameCpuP95Ms.toFixed(2)} p95`],["FPS",k.fps.toFixed(1)]]:[["Renderer","WebGPU semantic glTF"],["Mode",k.mode==="3d"?"3D":"Layer Compare"],["Visible layers",k.mode==="3d"?E.visible3dLayers.size:E.compareLayers.size],["Resident tiles",E.scene.loaded.size],["Loading tiles",E.scene.loading.size],["Failed tiles",E.scene.failed.size],["Triangles",Math.round(E.triangles).toLocaleString()],["Downloaded",`${(E.loadedBytes/1048576).toFixed(1)} MB`],["Resident GLB",`${(E.residentTileBytes/1048576).toFixed(1)} MB`],["Resident GPU",`${(E.residentTileGpuBytes/1048576).toFixed(1)} MB`],["Tile loads",E.tileLoads.toLocaleString()],["Tile evictions",E.tileEvictions.toLocaleString()],["Tile scheduler",`${E.tileSchedulerMs.toFixed(2)} ms`],["Active net",E.scene.nets.find(a=>Number(a.id)===k.activeNetId)?.name||"-"],["Frame interval",`${k.frameIntervalMs.toFixed(2)} ms avg / ${k.frameIntervalP95Ms.toFixed(2)} p95`],["CPU frame",`${k.frameCpuMs.toFixed(2)} ms avg / ${k.frameCpuP95Ms.toFixed(2)} p95`],["FPS",k.fps.toFixed(1)]];Ti.innerHTML=n.map(([a,i])=>`<dt>${a}</dt><dd>${i}</dd>`).join("")}function Zi(t){return`rgb(${t.slice(0,3).map(e=>Math.round(e*255)).join(" ")})`}function W2(){if(!nt)return;let t=E.scene.layers||[];if(!t.length){nt.innerHTML='<div class="selection-empty" style="padding:40px;text-align:center;">No stackup information available for this board.</div>';return}let e=t.filter(O=>["copper","dielectric","paste","silkscreen","soldermask"].includes(O.role)),s=E.topology.board?.stackup||{},r=O=>{if(O==null||O==="")return"None";let j=String(O);return q(j.includes(".")?j.split(".").pop():j)},n=(O,j=4)=>{let H=Number(O);return Number.isFinite(H)&&H>0?H.toFixed(j):"-"},a=(O,j=3)=>{let H=Number(O);return Number.isFinite(H)?H.toFixed(j):"-"},i=O=>{if(O==null||O==="")return"No";if(typeof O=="boolean")return O?"Yes":"No";let j=String(O).trim().toLowerCase(),H=j.includes(".")?j.split(".").pop():j;return["0","false","no","n","off","none"].includes(H)?"No":(["1","true","yes","y","on"].includes(H),"Yes")},o=O=>({copper:"Copper",dielectric:"Dielectric",paste:"Paste",silkscreen:"Silkscreen",soldermask:"Solder mask"})[O]||String(O||"Layer"),c=O=>O.role!=="dielectric"?"":O.type==="core"?"Core":O.type==="prepreg"||(O.material||"").toLowerCase().includes("prepreg")?"Prepreg":"Core",l=(O,j=4)=>{let H=Number(O.thickness_mm);return Number.isFinite(H)&&H>0?`${H.toFixed(j)} mm`:"Not specified"},d=O=>{let j=o(O.role),H=String(O.material||"").trim(),te=H&&H.toLowerCase()!==String(O.role||"").toLowerCase();if(O.role==="dielectric"){let pe=[te?H:"",n(O.epsilon_r,3)!=="-"?`\u03B5r ${n(O.epsilon_r,3)}`:"",n(O.loss_tangent,4)!=="-"?`tan \u03B4 ${n(O.loss_tangent,4)}`:""].filter(Boolean).join(" \xB7 ");return{primary:`${O.name} \xB7 ${c(O)}`,secondary:pe}}return{primary:[O.name,j,te?H:""].filter(Boolean).join(" \xB7 "),secondary:""}},f=0,p=0,y=0,b=0;e.forEach(O=>{b+=O.thickness_mm||0,O.role==="copper"?O.name.toLowerCase().includes("gnd")||O.name.toLowerCase().includes("pwr")||O.name.toLowerCase().includes("plane")?p++:f++:O.role==="dielectric"&&y++});let u=E.scene.copperLayers||[],g=0,h=0,m=0,w=[...(E.scene.manifest?.barrels||[]).filter(O=>O.kind==="via"),...[...E.scene.features.values()].filter(O=>O.kind==="via")],v=Rh(u,w);g=v.counts.thru,h=v.counts.blind,m=v.counts.buried;let x=v.spans,T=30,S=T,A=[],N=new Map(e.map((O,j)=>[O,j])),R=X2(e),_=(O,j)=>{let H=R.get(O.name);if(H!==void 0)return H;let te=Number(O.stack_index);return Number.isFinite(te)?te:j+1e5},C=[...e].sort((O,j)=>{let H=_(O,N.get(O)||0),te=_(j,N.get(j)||0);return H!==te?H-te:(j.z_mm||0)-(O.z_mm||0)});C.forEach(O=>{let j=12;O.role==="dielectric"?j=Math.max(160,Math.min(360,(O.thickness_mm||.1)*140)):O.role==="copper"?j=22:O.role==="soldermask"&&(j=14),A.push({...O,svgY:S,svgHeight:j}),S+=j});let I=800,B=130,P=240,F=B+P+16,V=F+84,W="";A.forEach(O=>{let j=O.color||"#7f7f7f";O.role==="copper"?j=O.color||"#f97316":O.role==="dielectric"?j="#a98d5c":O.role==="paste"?j="#cbd5e1":O.role==="soldermask"?j="#1b4332":O.role==="silkscreen"&&(j="#e2e8f0");let H=u.findIndex(In=>In.name===O.name),te=d(O),pe=O.svgY+O.svgHeight/2,be=!!te.secondary&&O.svgHeight>=38,ue=be?pe-5:pe+3,_t=q(O.id),xs=q(O.name),at=Number.isFinite(Number(O.thickness_mm))&&Number(O.thickness_mm)>0,to=q(at?l(O):"\u2014"),Us=q([te.primary,te.secondary,`Thickness ${l(O)}`].filter(Boolean).join("; "));W+=`
      <g class="stackup-svg-layer" data-layer-id="${_t}" data-layer-name="${xs}">
        <title>${Us}</title>
        <rect x="${B}" y="${O.svgY}" width="${P}" height="${O.svgHeight}" fill="${j}" opacity="0.85" rx="1"/>
        <text x="${B-8}" y="${O.svgY+O.svgHeight/2+3}" fill="var(--muted)" font-size="9px" text-anchor="end" font-weight="700">
          ${O.role==="copper"?H+1:""}
        </text>
        <path class="stackup-layer-dimension" d="M ${F+6} ${O.svgY+1} H ${F} V ${O.svgY+O.svgHeight-1} H ${F+6}" />
        <text class="stackup-layer-thickness" x="${F+10}" y="${pe+3}" fill="var(--muted)" font-size="8.5px" font-weight="650">
          ${to}
        </text>
        <text class="stackup-layer-name" x="${V}" y="${ue}" fill="var(--foreground)" font-size="9px" font-weight="650">
          ${q(te.primary)}
        </text>
        ${be?`<text class="stackup-layer-metadata" x="${V}" y="${pe+10}" fill="var(--muted)" font-size="8px">${q(te.secondary)}</text>`:""}
      </g>
    `});let G="",Z=A.filter(O=>O.role==="copper");x.forEach((O,j)=>{let H=A.find(at=>at.name===O.startName),te=A.find(at=>at.name===O.endName);if(!H||!te)return;let pe=H.svgY,be=te.svgY+te.svgHeight,ue=B+(j+1)*P/(x.length+1),_t=O.type==="thru"?"Thru":O.type==="blind"?"Blind":"Buried",xs=`var(--stackup-via-${O.type})`;G+=`
      <g class="stackup-svg-via" data-via-type="${O.type}">
        <title>${_t}: ${O.startName} \u2192 ${O.endName}</title>
        ${Z.map(at=>at.svgY>=H.svgY&&at.svgY<=te.svgY?`<rect x="${ue-5}" y="${at.svgY}" width="10" height="${at.svgHeight}" fill="${xs}" rx="0.5" />`:"").join("")}
        <rect x="${ue-2}" y="${pe}" width="4" height="${be-pe}" fill="${xs}" opacity="0.95" />
        <rect x="${ue-.75}" y="${pe-1}" width="1.5" height="${be-pe+2}" fill="var(--panel)" opacity="0.9" />
      </g>
    `});let ne=`
    <svg class="stackup-visual-svg" viewBox="0 0 ${I} ${S+10}" width="${I}" height="${S+10}">
      <g class="stackup-svg-column-headings" aria-hidden="true">
        <text x="${F+10}" y="15">Thickness</text>
        <text x="${V}" y="15">Layer / material properties</text>
      </g>
      <g class="stackup-total-dimension" aria-label="Total board thickness ${b.toFixed(4)} millimetres">
        <path d="M 76 ${T} H 68 V ${S} H 76" />
        <text x="68" y="15">Total ${b.toFixed(4)} mm</text>
      </g>
      ${W}
      ${G}
    </svg>
    <div class="stackup-via-legend" aria-label="Via span legend">
      <span><i data-via-type="thru"></i>Thru</span>
      <span><i data-via-type="blind"></i>Blind</span>
      <span><i data-via-type="buried"></i>Buried</span>
    </div>
  `,Y="";C.forEach(O=>{let j="silk";O.role==="copper"?j="copper":O.role==="dielectric"?j="dielectric":O.role==="paste"?j="paste":O.role==="soldermask"&&(j="mask");let H=c(O),te=q(O.id),pe=q(O.name),be=d(O);Y+=`
      <tr data-layer-id="${te}" data-layer-name="${pe}" tabindex="0" aria-label="${q(`${be.primary}; thickness ${l(O)}`)}">
        <td><strong>${pe}</strong></td>
        <td><span class="stackup-badge ${j}">${O.role}</span></td>
        <td>${H||"-"}</td>
        <td>${q(O.material||"-")}</td>
        <td>${O.role==="dielectric"?n(O.epsilon_r,3):"-"}</td>
        <td>${O.role==="dielectric"?n(O.loss_tangent,4):"-"}</td>
        <td>${O.thickness_mm?O.thickness_mm.toFixed(4)+" mm":"-"}</td>
      </tr>
    `});let ee="",ie=E.topology.board?.net_classes||[],he=O=>{let j=a(O);return j==="-"?j:`${j} mm`};ie.length?ie.forEach(O=>{ee+=`
        <tr>
          <td><strong>${O.name}</strong></td>
          <td>${he(O.track_width)}</td>
          <td>${he(O.clearance)}</td>
          <td>${he(O.diff_pair_width)}</td>
          <td>${he(O.diff_pair_gap)}</td>
          <td>${Number.isFinite(Number(O.via_diameter))?`${a(O.via_drill)}/${a(O.via_diameter)} mm`:"-"}</td>
        </tr>
      `}):ee=`
      <tr>
        <td colspan="6" class="selection-empty" style="text-align: center;">No design rules or impedance classes defined.</td>
      </tr>
    `,nt.innerHTML=`
    <div class="stackup-header">
      <div class="stackup-header-title">
        <h1>Layer Stackup</h1>
        <p>Board cross-section profile, layer properties & design rules</p>
      </div>
    </div>

    <div class="stackup-workspace-body">
      <div class="stackup-diagram-card">
        <span class="stackup-section-title">Cross-Section Profile</span>
        ${ne}
      </div>
      <aside class="stackup-side-panel">
      <div class="stackup-summary-grid">
        <div class="stackup-summary-card">
          <label>Total Thickness</label>
          <span>${b.toFixed(4)} mm</span>
        </div>
        <div class="stackup-summary-card">
          <label>Copper Layers</label>
          <span>${u.length} (${f} Sig / ${p} Plane)</span>
        </div>
        <div class="stackup-summary-card">
          <label>Dielectrics</label>
          <span>${y} Layers</span>
        </div>
        <div class="stackup-summary-card">
          <label>Thru Vias</label>
          <span>${g}</span>
        </div>
        <div class="stackup-summary-card">
          <label>Blind Vias</label>
          <span>${h}</span>
        </div>
        <div class="stackup-summary-card">
          <label>Buried Vias</label>
          <span>${m}</span>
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
                ${Y}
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
                ${ee}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      </aside>
    </div>
  `;let le=(O,j)=>{nt.querySelectorAll(".stackup-svg-layer").forEach(H=>{let te=H.dataset.layerId===O;H.classList.toggle("active",te&&j)}),nt.querySelectorAll(".stackup-table tbody tr[data-layer-id]").forEach(H=>{let te=H.dataset.layerId===O;H.classList.toggle("active",te&&j)})},oe=O=>{let j=nt.querySelector(".stackup-diagram-card"),H=nt.querySelector(`.stackup-svg-layer[data-layer-id="${CSS.escape(O)}"]`);if(!j||!H||j.scrollHeight<=j.clientHeight)return;let te=j.getBoundingClientRect(),pe=H.getBoundingClientRect(),be=j.scrollTop+pe.top-te.top-(j.clientHeight-pe.height)/2,ue=window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;j.scrollTo({top:Math.max(0,be),behavior:ue?"auto":"smooth"})},Q=(O,{revealDiagram:j=!1}={})=>{O.forEach(H=>{let te=()=>{let be=H.dataset.layerId;le(be,!0),j&&oe(be)},pe=()=>le(null,!1);H.addEventListener("mouseenter",te),H.addEventListener("mouseleave",pe),j&&(H.addEventListener("focus",te),H.addEventListener("blur",pe))})};Q(nt.querySelectorAll(".stackup-svg-layer")),Q(nt.querySelectorAll(".stackup-table tbody tr[data-layer-id]"),{revealDiagram:!0})}function X2(t){let e=t.filter(n=>n.role==="dielectric");if(!(e.length===1&&e[0]?.name==="Board"))return new Map;let r=new Map;return["F.SilkS","F.Paste","F.Mask","F.Cu","Board","B.Cu","B.Mask","B.Paste","B.SilkS"].forEach((n,a)=>r.set(n,a)),r}function Vm({observed:t,intersecting:e,active:s}){return t?!!e:!!s}function Hm({shown:t,mounted:e,isCurrent:s}){return!!t&&!!e&&typeof s=="function"&&!s()}function qm(){let t=null;return{begin(){return t?.abort(),t=new AbortController,t},owns(e){return e!==null&&e===t&&!e.signal.aborted},cancel(){t?.abort(),t=null}}}async function Wm(t,e,{owner:s,bundleUrl:r,loadBundle:n,now:a=()=>performance.now()}){let i=a(),o={},{signal:c}=e,l=()=>s.owns(e)&&t.isConnected;try{t.renderLoading();let d=a(),{bundle:f,topology:p,semanticGeometry:y,assetCache:b}=await n(r,o,c);if(o.bundle_group_total_ms=a()-d,!l())return;t.renderShell();let u=a(),g=await t.mountViewer({topology:p,semanticGeometry:y,readiness:f.readiness,assetCache:b,signal:c});if(!l()){g?.dispose?.();return}t.publishController(g),o.mount_and_first_frame_ms=a()-u,Object.assign(o,g?.performance||{}),o.reload_to_visible_ms=a()-i,t.emitReady({schema:"prism.semantic_viewer_performance.a0",milestone:"board-visible",readiness_stage:f.readiness?.stage||"semantic-ready",readiness_progress:f.readiness?.progress??100,timings:o})}catch(d){if(!l())return;t.renderError(d),t.emitError(d)}}function $2(){return`
    <style>
      ${cd}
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
  `}async function Y2(t,e=null,s="fetch",r=void 0){let n=performance.now(),a=await fetch(t,{cache:"default",signal:r});if(!a.ok)throw new Error(`Failed to load ${t}: ${a.status}`);let i=await a.json();return e&&(e[`${s}_fetch_parse_ms`]=performance.now()-n,e[`${s}_content_length`]=Number(a.headers.get("content-length")||0)),i}async function Xm(t,e,s){let r=new URL(t,document.baseURI).toString(),n=new URL(r).searchParams.get("viewer")||"",a=On.open(),i=await a.peekJson(r).catch(()=>null),o=!!i;i||(i=await Y2(r,e,"bundle",s),lo(i)&&a.store(r,new TextEncoder().encode(JSON.stringify(i)))),e&&(e.bundle_from_cache=o);let c=lo(i)&&a.enabled?a:null;if(i.schema!==ad)throw new Error(`Unsupported visualizer bundle schema: ${i.schema||"missing"}`);let l={analytic:!0,cache_key:i.cache_key||"",readiness:i.readiness,assets:i.assets||{}};return{bundle:i,topology:{},semanticGeometry:pd(l,r,i,n),assetCache:c}}var eo=class extends HTMLElement{static get observedAttributes(){return["bundle-url","workspace","mode","move-allowed","active"]}constructor(){super(),this.attachShadow({mode:"open"}),this.reloadOwner=qm(),this.reloadQueued=!1,this.reloadSource=null;let e=Ac();this.modes=Object.freeze({board:new qa(e),system:new Wa(e)}),this.mounted=null,this.intersecting=!1,this.visibilityObserver=null}get activeMode(){return this.mounted??(this.systemMode?this.modes.system:this.modes.board)}detachModes(){this.modes.board.detach(),this.modes.system.detach(),this.mounted=null}connectedCallback(){this.#e(),this.queueReload()}disconnectedCallback(){this.visibilityObserver?.disconnect(),this.visibilityObserver=null,this.intersecting=!1,this.reloadOwner.cancel(),this.detachModes(),this.reloadSource=null}#e(){this.visibilityObserver||typeof IntersectionObserver!="function"||(this.visibilityObserver=new IntersectionObserver(e=>{let s=e[e.length-1];s&&(this.intersecting=s.isIntersecting,s.isIntersecting&&this.queueReload())}),this.visibilityObserver.observe(this))}get shown(){return Vm({observed:!!this.visibilityObserver,intersecting:this.intersecting,active:this.getAttribute("active")==="true"})}attributeChangedCallback(e,s,r){if(!(!this.isConnected||s===r)){if(e==="workspace"){this.modes.board.setWorkspace(this.workspace);return}if(e==="move-allowed"){this.modes.system.setMoveAllowed(r==="true");return}if(e==="active"){r==="true"&&this.queueReload();return}this.queueReload()}}get workspace(){return this.getAttribute("workspace")==="stackup"?"stackup":"pcb"}get systemMode(){return this.getAttribute("mode")==="system"}queueReload(){let e=this.systemMode?"system":this.getAttribute("bundle-url");if(!e)return;let s=Hm({shown:this.shown,mounted:this.mounted,isCurrent:()=>this.mounted?.attachedPort?.isCurrent?.()??!0});e===this.reloadSource&&!s||(this.reloadSource=e,!this.reloadQueued&&(this.reloadQueued=!0,queueMicrotask(()=>{this.reloadQueued=!1,this.isConnected&&this.reload()})))}async reload(){let e=this.getAttribute("bundle-url"),s=this.reloadOwner.begin();if(this.detachModes(),this.systemMode){await this.reloadSystem(s);return}if(!e){this.shadowRoot.innerHTML="<style>:host{display:block;height:100%;font:14px system-ui;color:#94a3b8}</style><div>Semantic bundle URL is missing.</div>";return}await Wm(this,s,{owner:this.reloadOwner,bundleUrl:e,loadBundle:Xm})}async reloadSystem(e){let{signal:s}=e,r=()=>this.reloadOwner.owns(e)&&this.isConnected;try{this.renderShell();let n=await Mg({root:this.shadowRoot,loadBundle:(i,o)=>Xm(i,null,o),isActive:()=>this.getAttribute("active")==="true",onSelectionChange:i=>{s.aborted||this.emit("selectionchange",{selection:i})},onContextMenu:i=>{s.aborted||this.emit("contextmenu",i)},onViewStateChange:i=>{s.aborted||this.emitViewState(i)},onModelError:i=>{s.aborted||this.emitError(i)},onEmphasis:i=>{s.aborted||this.emit("emphasis",{results:i})},onMove:i=>{s.aborted||this.emit("move",i)},onHarness:i=>{if(s.aborted||!i)return;let{type:o,...c}=i;o==="select"?this.emit("harness-select",c):o==="drag"&&this.emit("harness-drag",c)}});if(!r()){n?.dispose?.();return}this.mounted=this.modes.system,this.mounted.attach(n,{moveAllowed:this.getAttribute("move-allowed")==="true"});let a=this.getViewState();a&&this.emitViewState(a),this.emitReady({schema:"prism.semantic_viewer_performance.a0",milestone:"system-mounted"})}catch(n){if(!r())return;this.renderError(n),this.emitError(n)}}emit(e,s){this.dispatchEvent(new CustomEvent(`prism-semantic-viewer:${e}`,{bubbles:!0,composed:!0,detail:s}))}renderLoading(){this.shadowRoot.innerHTML='<style>:host{display:block;height:100%;background:#020817;color:#e5e7eb;font:14px system-ui}</style><div style="display:grid;place-items:center;height:100%">Loading semantic visualizer...</div>'}renderShell(){this.shadowRoot.innerHTML=$2()}renderError(e){console.error(e),this.shadowRoot.innerHTML=`
      <style>
        :host{display:block;height:100%;background:#020817;color:#e5e7eb;font:14px system-ui}
        .error{height:100%;display:grid;place-items:center;padding:24px}
        pre{max-width:100%;white-space:pre-wrap;color:#fecaca;background:#111827;border:1px solid #374151;padding:16px}
      </style>
      <div class="error"><pre>${q(e?.stack||e?.message||String(e))}</pre></div>
    `}mountViewer({topology:e,semanticGeometry:s,readiness:r,assetCache:n=null,signal:a}){return mg({root:this.shadowRoot,topology:e,semanticGeometry:s,readiness:r,workspaceScope:"3d",assetCache:n,isActive:()=>this.getAttribute("active")==="true",onSelectionChange:i=>{a.aborted||this.dispatchEvent(new CustomEvent("prism-semantic-viewer:selectionchange",{bubbles:!0,composed:!0,detail:{selection:i}}))},onContextMenu:i=>{a.aborted||this.dispatchEvent(new CustomEvent("prism-semantic-viewer:contextmenu",{bubbles:!0,composed:!0,detail:i}))},onViewStateChange:i=>{a.aborted||this.emitViewState(i)},onPerformanceEvent:i=>{a.aborted||(console.info("[prism-3d-perf]",i),this.dispatchEvent(new CustomEvent("prism-semantic-viewer:performance",{bubbles:!0,composed:!0,detail:i})))}})}publishController(e){this.mounted=this.modes.board,this.mounted.attach(e,{workspace:this.workspace});let s=this.getViewState();s&&this.emitViewState(s)}emitViewState(e){this.dispatchEvent(new CustomEvent("prism-semantic-viewer:viewstatechange",{bubbles:!0,composed:!0,detail:e}))}emitReady(e){console.info("[prism-3d-perf]",e),this.dispatchEvent(new CustomEvent("prism-semantic-viewer:ready",{bubbles:!0,composed:!0,detail:e}))}emitError(e){this.dispatchEvent(new CustomEvent("prism-semantic-viewer:error",{bubbles:!0,detail:{error:e}}))}};Xh(eo.prototype);function $m(){customElements.get("prism-semantic-viewer")||customElements.define("prism-semantic-viewer",eo)}window.__PRISM_SEMANTIC_VIEWER_MANUAL_BOOT__=!0;$m();
