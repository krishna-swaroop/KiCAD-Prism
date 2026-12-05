function oa(t,e=()=>""){let s=new Map;for(let r of t){let n=`${e(r)}:${JSON.stringify(r.material)}`;s.has(n)||s.set(n,[]),s.get(n).push(r)}return[...s.values()].map(r=>{let a=r.reduce((p,u)=>p+u.position.length/3,0),n=r.reduce((p,u)=>p+u.indices.length,0),i=new Float32Array(a*3),o=new Float32Array(a*3),c=new Uint32Array(a),l=new Uint32Array(a),d=new Uint32Array(n),f=0,b=0,m=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let p of r){let u=p.position.length/3;i.set(p.position,f*3),o.set(p.normal,f*3),c.set(p.netId,f),l.set(p.objectFeatureId,f);for(let g=0;g<p.indices.length;g+=1)d[b+g]=Number(p.indices[g])+f;p.bounds&&(m[0]=Math.min(m[0],p.bounds[0]),m[1]=Math.min(m[1],p.bounds[1]),m[2]=Math.min(m[2],p.bounds[2]),m[3]=Math.max(m[3],p.bounds[3]),m[4]=Math.max(m[4],p.bounds[4]),m[5]=Math.max(m[5],p.bounds[5])),f+=u,b+=p.indices.length}return{position:i,normal:o,netId:c,objectFeatureId:l,indices:d,material:r[0].material,groupKey:e(r[0]),bounds:Number.isFinite(m[0])?m:null}})}function Ts(t){return!t||t.length!==6?null:[t[0]/1e3,-t[4]/1e3,t[2]/1e3,t[3]/1e3,-t[1]/1e3,t[5]/1e3]}function tr(t){let e=t?.min||[0,0,0],s=t?.max||[.08,.0016,.05];return[e[0],-s[2],e[1],s[0],-e[2],s[1]]}function As(t){let e=t.filter(s=>Array.isArray(s)&&s.length===6);return e.length?e.reduce((s,r)=>[Math.min(s[0],r[0]),Math.min(s[1],r[1]),Math.min(s[2],r[2]),Math.max(s[3],r[3]),Math.max(s[4],r[4]),Math.max(s[5],r[5])],[...e[0]]):null}function Xc(t){let e=t.replace("#","");return[0,2,4].map(s=>parseInt(e.slice(s,s+2),16)/255)}var _g="#c83434",Ig="#4d7fc4",ia=["#7fc87f","#ce7d2c","#4fcbcb","#db628b","#a7a5c6","#28ccd9","#e8b2a7","#f2eda1","#8dcb81","#ed7c33","#5bc3eb","#f76f8e","#a7a5c6","#28ccd9","#e8b2a7","#f2eda1","#ed7c33","#5bc3eb","#f76f8e","#a7a5c6","#28ccd9","#e8b2a7","#f2eda1","#ed7c33","#5bc3eb","#f76f8e","#a7a5c6","#28ccd9","#e8b2a7","#f2eda1"];function yi(t,e=0){if(t==="F.Cu")return _g;if(t==="B.Cu")return Ig;let s=/^In(\d+)\.Cu$/.exec(String(t||""))?.[1],r=s?Number(s)-1:e;return ia[(r%ia.length+ia.length)%ia.length]}function $c(t,e){if(typeof t?.color=="string"&&/^#[0-9a-fA-F]{6}$/.test(t.color))return[...Xc(t.color),1];let s=String(t?.name||""),r=Math.max(0,e.findIndex(a=>a.name===s)-1);return[...Xc(yi(s,r)),1]}var er=Object.freeze({gold:[.83,.69,.37,1],silver:[.74,.75,.77,1],copper:[.76,.47,.28,1]});function Yc(t){let e=String(t||"").toLowerCase();return/hasl|hal\b|tin|silver|lead/.test(e)?er.silver:/osp|bare|none/.test(e)?er.copper:er.gold}function Jc(t,e){let s=String(t?.name||"");return!!s&&(s===e[0]?.name||s===e[e.length-1]?.name)}var Zc="prism.viewer_3d.analytic.a0",vi={"F.SilkS":"#f2f2f2","B.SilkS":"#dddddd","F.Mask":"#316d4f","B.Mask":"#275840","F.Paste":"#c5cbd3","B.Paste":"#aeb7c2"},Rg="#2f6b4f",Ng={green:"#316d4f",red:"#a5272a",blue:"#1f4f8a",yellow:"#c9a227",white:"#e6e6e6",black:"#1a1a1a",purple:"#5b2d7a"},Cg={conductor:"copper",dielectric:"dielectric",solder_mask:"soldermask",silkscreen:"silkscreen",paste:"paste"},Bg={copper:"copper",dielectric:"FR4",soldermask:"soldermask",silkscreen:"ink",paste:"paste"};function Og(t,e){let s=String(t?.maskColors?.[e]||"").trim();return/^#[0-9a-f]{6}$/i.test(s)?s:Ng[s.toLowerCase()]||(e==="back"?vi["B.Mask"]:vi["F.Mask"])}function Pg(t,e=null){let s=[...t?.stack?.slices||[]].sort((c,l)=>c.order-l.order),r=c=>Number(c.thickness_nm||0)/1e6,n=s.reduce((c,l)=>c+r(l),0)/2,i=0,o=[];for(let c of s){let l=Cg[c.role],d=r(c),f=n-d/2;if(n-=d,!l)continue;let b=String(c.kicad_layer||c.key),m=vi[b];l==="copper"&&(m=yi(b,b==="F.Cu"||b==="B.Cu"?0:i++)),l==="soldermask"&&(m=Og(e,c.side==="back"?"back":"front")),l==="dielectric"&&(m=c.color||Rg),o.push({id:o.length+1,uid:`layer_${c.key}`,name:b,role:l,z_mm:+f.toFixed(6)||0,thickness_mm:+d.toFixed(6),material:c.material_name||Bg[l],color:m||"#8a8a8a",visibility_group:l==="dielectric"?"board":l,stack_index:c.order,side:c.side||null,sliceKey:c.key})}return o}function Fg(t){let e=t?.chunks||[],s=e.filter(a=>String(a.slice_key||"").startsWith("dielectric")),r=null;for(let a of s.length?s:e){let n=a.bounds;if(!n)continue;let i=[n.min_x_nm,n.min_y_nm,n.max_x_nm,n.max_y_nm].map(o=>Number(o)/1e6);r=r?[Math.min(r[0],i[0]),Math.min(r[1],i[1]),Math.max(r[2],i[2]),Math.max(r[3],i[3])]:i}return r}var Lg=1,el=1073741824;function jg(t,e){let s=t?.body_bounds,r=t?.affine;if(!s||!r)return null;let[a,n,i,o]=[1/0,1/0,-1/0,-1/0];for(let[b,m]of[[s.min_x_nm,s.min_y_nm],[s.max_x_nm,s.min_y_nm],[s.min_x_nm,s.max_y_nm],[s.max_x_nm,s.max_y_nm]]){let p=(r.m11*b+r.m12*m+Number(r.tx_nm))/1e6,u=(r.m21*b+r.m22*m+Number(r.ty_nm))/1e6;[a,n,i,o]=[Math.min(a,p),Math.min(n,u),Math.max(i,p),Math.max(o,u)]}let c=t.body_height_nm?Number(t.body_height_nm)/1e6:1,l=e/2,[d,f]=t.side==="back"?[-l-c,-l]:[l,l+c];return[a,n,d,i,o,f]}function tl(t,e=null){let s=Pg(t,e),r=[{id:0,uid:"",name:"",netClass:""}];for(let c of t?.nets||[])c?.name&&r.push({id:r.length,uid:String(c.key||c.name),name:String(c.name),netClass:String(c.net_class||""),aliases:[]});let a=Number(t?.stack?.board_thickness_nm||0)/1e6,n=(t?.components||[]).map((c,l)=>({id:l+1,featureId:Lg+l,uid:String(c.source_uid||""),designator:String(c.refdes||""),footprint:String(c.footprint||""),side:c.side||null,nodeIndex:null,meshNames:[],boundsMm:jg(c,a)})),i=Fg(t);return{schema:"prism.analytic_scene.a0",bbox:i?{min:[i[0]/1e3,-a/2e3,i[1]/1e3],max:[i[2]/1e3,a/2e3,i[3]/1e3]}:null,componentsZOffsetMm:-a/2,layers:s,copperLayerIds:s.filter(c=>c.role==="copper").map(c=>c.id),nets:r,objectFeatures:[],components:n,tiles:[],barrels:[]}}var wi={green:[.06,.16,.11,.83],red:[.52,.05,.05,.83],blue:[.05,.12,.42,.83],black:[.05,.05,.05,.85],white:[.9,.9,.9,.83],purple:[.3,.1,.4,.83],yellow:[.7,.62,.1,.83]},Dg=[.62,.63,.65,1],Ug=[.9,.9,.88,1],zg=t=>{let e=t/255;return e<=.04045?e/12.92:((e+.055)/1.055)**2.4};function Qc(t){let e=String(t||"").trim().toLowerCase(),s=/^#([0-9a-f]{6})([0-9a-f]{2})?$/.exec(e);if(s){let r=[0,2,4].map(n=>parseInt(s[1].slice(n,n+2),16)),a=s[2]?parseInt(s[2],16)/255:wi.green[3];return[...r.map(n=>+zg(n).toFixed(4)),+a.toFixed(4)]}return[...wi[e]||wi.green]}function sl(t){let e=t?.maskColors?.front||"";return{soldermask:{front:Qc(e),back:Qc(t?.maskColors?.back||e)},paste:[...Dg],silkscreen:[...Ug]}}var rl=`:host,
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

#axis-gizmo {
  position: absolute;
  left: calc(var(--prism-viewport-inset-left, 0px) + 14px);
  bottom: 14px;
  width: 104px;
  height: 104px;
  cursor: pointer;
  border: 0;
  background: transparent;
  filter: drop-shadow(0 4px 8px rgba(15, 23, 42, 0.18));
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
`;var Kg={"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"};function H(t){return String(t??"").replace(/[&<>"']/g,e=>Kg[e])}var Vg=/\/api\/projects\/([^/]+)\/webgpu-3d\/assets\/([^/]+)\/([^/]+)\/(.+)$/,Hg="prism-bundle-cache-a0";var sr="manifest.json",qg="prism.bundle_cache_manifest.a0",Wg="prism-asset-cache",Xg=600*1e3,ol=720*60*60*1e3,cl=2*1024*1024*1024;function xi(t){let e;try{e=new URL(t,"http://cache.invalid/")}catch{return null}let s=Vg.exec(e.pathname);if(!s)return null;let[,r,a,n,i]=s.map(decodeURIComponent);if(i.split("/").some(c=>!c||c==="."||c===".."))return null;let o=e.searchParams.get("viewer")||"";return`${r}/${a}/${n}/${i}${o?`?viewer=${o}`:""}`}function ca(t){return`a_${encodeURIComponent(t)}`}function al(t){if(!t.startsWith("a_"))return null;try{return decodeURIComponent(t.slice(2))}catch{return null}}function $g(t,e,{maxAgeMs:s=ol,maxBytes:r=cl}={}){let a=new Set,n=[];for(let[o,c]of Object.entries(t))e-Number(c.lastUsed||0)<=s?n.push([o,c]):a.add(o);n.sort((o,c)=>Number(c[1].lastUsed)-Number(o[1].lastUsed));let i=0;for(let[o,c]of n)i+=Number(c.bytes||0),i>r&&a.add(o);return[...a]}function nl(t,e,s){let r=Number(t?.[e]||0);return r>0&&Number(s?.lastUsed||0)<=r}function il(t={},e={},s={}){let r={};for(let[a,n]of Object.entries(e))nl(s,a,n)||(r[a]=n);for(let[a,n]of Object.entries(t))nl(s,a,n)||Number(n?.lastUsed||0)>=Number(r[a]?.lastUsed||0)&&(r[a]=n);return r}function Yg(t,e,s,r=Xg){return t.filter(a=>!e.has(a.name)&&!(s-Number(a.lastModified||0)<=r)).map(a=>a.name)}var la=class t{static open(e={}){return t.shared||(t.shared=new t(e)),t.shared}constructor({maxAgeMs:e=ol,maxBytes:s=cl}={}){this.maxAgeMs=e,this.maxBytes=s,this.stats={hits:0,misses:0,bypassed:0,cachedBytes:0,networkBytes:0,writeErrors:0},this.removed={},this.ready=this.init(),this.flushTimer=null}async init(){try{let e=globalThis.navigator?.storage;if(!e?.getDirectory)return null;let r=await(await e.getDirectory()).getDirectoryHandle(Hg,{create:!0});if(typeof(await r.getFileHandle(sr,{create:!0})).createWritable!="function")return null;this.directory=r,this.entries=await this.#r();let n=()=>void this.prune().catch(()=>{});return typeof globalThis.requestIdleCallback=="function"?globalThis.requestIdleCallback(n,{timeout:5e3}):setTimeout(n,4e3),globalThis.addEventListener?.("pagehide",()=>void this.flush()),r}catch{return null}}get enabled(){return!!this.directory}async fetchBytes(e,{store:s=!0,signal:r}={}){let a=xi(e);if(await this.ready,a&&this.directory){let c=await this.read(a);if(c)return this.stats.hits+=1,this.stats.cachedBytes+=c.byteLength,c;this.stats.misses+=1}else this.stats.bypassed+=1;let n=await fetch(e,{cache:"no-store",signal:r});if(!n.ok)throw new Error(`Failed to load ${e}: ${n.status}`);let i=await n.arrayBuffer(),o=Number(n.headers.get("content-length")||0);return this.stats.networkBytes+=i.byteLength,s&&a&&this.directory&&(!o||o===i.byteLength)&&this.write(a,i),i}async fetchJson(e,s={}){let r=await this.fetchBytes(e,s);return JSON.parse(new TextDecoder().decode(r))}async peekJson(e){let s=xi(e);if(await this.ready,!s||!this.directory)return null;let r=await this.read(s);return r?(this.stats.hits+=1,this.stats.cachedBytes+=r.byteLength,JSON.parse(new TextDecoder().decode(r))):null}async store(e,s){let r=xi(e);await this.ready,r&&this.directory&&await this.write(r,s)}async read(e){let s=this.entries[e];if(!s)return null;try{let r=await(await this.directory.getFileHandle(ca(e))).getFile();return r.size!==s.bytes?null:(s.lastUsed=Date.now(),this.scheduleFlush(),await r.arrayBuffer())}catch{return delete this.entries[e],null}}async write(e,s){try{let a=await(await this.directory.getFileHandle(ca(e),{create:!0})).createWritable();await a.write(s),await a.close(),this.entries[e]={bytes:s.byteLength,lastUsed:Date.now()},this.scheduleFlush()}catch{this.stats.writeErrors+=1}}adopt(e,s){this.directory&&(this.entries[e]={bytes:s,lastUsed:Date.now()},this.scheduleFlush())}async prune(e=Date.now()){if(!this.directory)return[];let s=[];try{await this.#e(async()=>{this.entries=il(this.entries,await this.#r(),this.removed),s=$g(this.entries,e,{maxAgeMs:this.maxAgeMs,maxBytes:this.maxBytes});for(let i of s)delete this.entries[i],this.removed[i]=e,await this.directory.removeEntry(ca(i)).catch(()=>{});let r=new Set(Object.keys(this.entries).map(ca)),a=[];for await(let i of this.directory.keys()){if(i===sr||r.has(i))continue;let o=await this.directory.getFileHandle(i).then(c=>c.getFile()).catch(()=>null);a.push({name:i,lastModified:o?.lastModified||0})}let n=Yg(a,r,e);for(let i of n){let o=al(i);o&&(this.removed[o]=e),await this.directory.removeEntry(i).catch(()=>{})}(s.length||n.length)&&await this.#a(this.entries)})}catch{this.stats.writeErrors+=1}return s}async clear(){if(await this.ready,!this.directory)return;let e=Date.now(),s=Object.keys(this.entries||{});this.entries={};try{await this.#e(async()=>{for(let r of[...s,...Object.keys(await this.#r())])this.removed[r]=e;for await(let r of this.directory.keys()){if(r===sr)continue;let a=al(r);a&&(this.removed[a]=e),await this.directory.removeEntry(r).catch(()=>{})}await this.#a({})})}catch{this.stats.writeErrors+=1}}summary(){let e=Object.values(this.entries||{});return{enabled:this.enabled,files:e.length,bytes:e.reduce((s,r)=>s+Number(r.bytes||0),0),...this.stats}}scheduleFlush(){this.flushTimer||(this.flushTimer=setTimeout(()=>{this.flushTimer=null,this.flush()},1e3))}#e(e){let s=globalThis.navigator?.locks;return typeof s?.request!="function"?e():s.request(Wg,e)}async#r(){try{let s=await(await(await this.directory.getFileHandle(sr,{create:!0})).getFile()).text();return s?JSON.parse(s).entries||{}:{}}catch{return{}}}async#a(e){let r=await(await this.directory.getFileHandle(sr,{create:!0})).createWritable();await r.write(JSON.stringify({schema:qg,entries:e})),await r.close()}async flush(){if(this.directory)try{await this.#e(async()=>{this.entries=il(this.entries,await this.#r(),this.removed),await this.#a(this.entries)})}catch{this.stats.writeErrors+=1}}};function Jg(t,e){if(!e)return t;let s=new URL(t);return s.searchParams.set("viewer",e),s.toString()}function ll(t,e,s,r){let a=new URL(s.asset_base||"./",e),n=structuredClone(t||{}),i=o=>!o||typeof o!="string"?o:Jg(new URL(o,a).toString(),r);for(let o of["assets","semantic_gltf","schematic_world","schematic_vector","schematic_scene","bom"]){let c=n[o];if(!(!c||typeof c!="object"))for(let[l,d]of Object.entries(c))c[l]=i(d)}return n}function ki(t){return(t?.readiness?.stage||"semantic-ready")==="semantic-ready"&&(t?.readiness?.progress??100)>=100}var ve=(t,e,s)=>Math.max(e,Math.min(s,t)),ua=(t,e,s)=>t+(e-t)*s;function ze(t,e){return[t[0]+e[0],t[1]+e[1],t[2]+e[2]]}function Qg(t,e){return[t[0]-e[0],t[1]-e[1],t[2]-e[2]]}function Be(t,e){return[t[0]*e,t[1]*e,t[2]*e]}function Zg(t){return Math.hypot(t[0],t[1],t[2])}function rt(t){let e=Zg(t)||1;return Be(t,1/e)}function at(t,e){return[t[1]*e[2]-t[2]*e[1],t[2]*e[0]-t[0]*e[2],t[0]*e[1]-t[1]*e[0]]}function lt(t,e){return t[0]*e[0]+t[1]*e[1]+t[2]*e[2]}function dl(t,e){let s=e/2,r=Math.sin(s),a=rt(t);return[a[0]*r,a[1]*r,a[2]*r,Math.cos(s)]}function da(t,e){return[t[3]*e[0]+t[0]*e[3]+t[1]*e[2]-t[2]*e[1],t[3]*e[1]-t[0]*e[2]+t[1]*e[3]+t[2]*e[0],t[3]*e[2]+t[0]*e[1]-t[1]*e[0]+t[2]*e[3],t[3]*e[3]-t[0]*e[0]-t[1]*e[1]-t[2]*e[2]]}function Mi(t,e){let s=[e[0],e[1],e[2],0],r=[-t[0],-t[1],-t[2],t[3]];return da(da(t,s),r).slice(0,3)}function Ot(t,e){let s=new Float32Array(16);for(let r=0;r<4;r+=1)for(let a=0;a<4;a+=1)s[r*4+a]=t[a]*e[r*4]+t[4+a]*e[r*4+1]+t[8+a]*e[r*4+2]+t[12+a]*e[r*4+3];return s}function fa(t,e,s){let r=rt(Qg(t,e)),a=rt(at(s,r)),n=at(r,a);return new Float32Array([a[0],n[0],r[0],0,a[1],n[1],r[1],0,a[2],n[2],r[2],0,-lt(a,t),-lt(n,t),-lt(r,t),1])}function ul(t,e,s,r){let a=1/Math.tan(t/2);return new Float32Array([a/e,0,0,0,0,a,0,0,0,0,s/(r-s),-1,0,0,s*r/(r-s),0])}function ha(t,e,s,r){return new Float32Array([2/t,0,0,0,0,2/e,0,0,0,0,1/(r-s),0,0,0,1,1])}function Si(t){return[(t[0]+t[3])/2,(t[1]+t[4])/2,(t[2]+t[5])/2]}function Pt(t){return Math.max(.001,Math.hypot(t[3]-t[0],t[4]-t[1],t[5]-t[2])/2)}var rr=class{constructor(e){let s=Si(e),r=Pt(e);this.focus=[...s],this.targetFocus=[...s],this.azimuth=-.62,this.targetAzimuth=this.azimuth,this.polar=.72,this.targetPolar=this.polar,this.distance=r*2.8,this.targetDistance=this.distance,this.orthoScale=r*2.15,this.targetOrthoScale=this.orthoScale,this.sceneRadius=r,this.fov=Math.PI/4}update(e){let s=1-Math.exp(-e*14);this.focus=this.focus.map((r,a)=>ua(r,this.targetFocus[a],s)),this.azimuth=hl(this.azimuth,this.targetAzimuth,s),this.polar=hl(this.polar,this.targetPolar,s),this.distance=ua(this.distance,this.targetDistance,s),this.orthoScale=ua(this.orthoScale,this.targetOrthoScale,s),this.settled()&&this.snap()}settled(){let e=Math.max(this.distance,1e-9),s=(r,a,n)=>Math.abs(r-a)<=n;return this.focus.every((r,a)=>s(r,this.targetFocus[a],1e-5*e))&&Math.abs(Math.atan2(Math.sin(this.targetAzimuth-this.azimuth),Math.cos(this.targetAzimuth-this.azimuth)))<=1e-5&&Math.abs(Math.atan2(Math.sin(this.targetPolar-this.polar),Math.cos(this.targetPolar-this.polar)))<=1e-5&&s(this.distance,this.targetDistance,1e-5*e)&&s(this.orthoScale,this.targetOrthoScale,1e-5*Math.max(this.orthoScale,1e-9))}snap(){this.focus=[...this.targetFocus],this.azimuth=this.targetAzimuth,this.polar=this.targetPolar,this.distance=this.targetDistance,this.orthoScale=this.targetOrthoScale}basis(){let e=Math.sin(this.polar),s=Math.cos(this.polar),r=rt([e*Math.sin(this.azimuth),-e*Math.cos(this.azimuth),s]),a=rt([Math.cos(this.azimuth),Math.sin(this.azimuth),0]),n=rt(at(r,a));return{right:a,up:n,back:r}}matrix(e,s,r=!1,a=1){let n=Math.max(.01,e/Math.max(1,s)),{up:i,back:o}=this.basis(),c=ze(this.focus,Be(o,this.distance)),l=fa(c,this.focus,i),d=r?ha(this.orthoScale*a*n,this.orthoScale*a,-this.sceneRadius*40,this.sceneRadius*40):ul(this.fov,n,Math.max(this.sceneRadius*5e-4,this.distance-this.sceneRadius*3.5),this.distance+this.sceneRadius*4.5);return Ot(d,l)}targetMatrix(e,s,r=!1,a=0){let n=(l,d)=>d+(d-l)*a,i=[this.focus,this.azimuth,this.polar,this.distance,this.orthoScale];this.focus=this.focus.map((l,d)=>n(l,this.targetFocus[d]));let o=(l,d)=>d+Math.atan2(Math.sin(d-l),Math.cos(d-l))*a;this.azimuth=o(this.azimuth,this.targetAzimuth),this.polar=o(this.polar,this.targetPolar),this.distance=Math.max(this.sceneRadius*.001,n(this.distance,this.targetDistance)),this.orthoScale=Math.max(this.sceneRadius*.001,n(this.orthoScale,this.targetOrthoScale));let c=this.matrix(e,s,r);return[this.focus,this.azimuth,this.polar,this.distance,this.orthoScale]=i,c}moving(){let e=(s,r)=>Math.abs(s-r)<=Math.max(1e-9,Math.abs(r)*1e-4);return!(this.focus.every((s,r)=>e(s,this.targetFocus[r]))&&e(this.azimuth,this.targetAzimuth)&&e(this.polar,this.targetPolar)&&e(this.distance,this.targetDistance)&&e(this.orthoScale,this.targetOrthoScale))}orbit(e,s){let r=Math.sin(this.targetPolar)<0?-1:1;this.targetAzimuth-=r*e*.006,this.targetPolar=fl(this.targetPolar-s*.006)}isBelow(){return Math.cos(this.targetPolar)<0}pan(e,s,r,a=!1){let{right:n,up:i}=this.basis(),o=a?this.targetOrthoScale/Math.max(1,r):2*this.targetDistance*Math.tan(this.fov/2)/Math.max(1,r),c=ze(Be(n,-e*o),Be(i,s*o));this.targetFocus=ze(this.targetFocus,c)}dolly(e,s=!1){let r=Math.exp(e*.0032);s?this.targetOrthoScale=ve(this.targetOrthoScale*r,this.sceneRadius*.008,this.sceneRadius*24):this.targetDistance=ve(this.targetDistance*r,this.sceneRadius*.01,this.sceneRadius*48)}frame(e){if(!e)return;let s=Pt(e);this.targetFocus=Si(e),this.targetDistance=Math.max(s*2.8,this.sceneRadius*.02),this.targetOrthoScale=Math.max(s*2.15,this.sceneRadius*.02)}setFocus(e){this.targetFocus=[...e]}setAxis(e,s=!1){e==="z"?(this.targetAzimuth=0,this.targetPolar=s?Math.PI-.015:.015):e==="x"?(this.targetAzimuth=s?-Math.PI/2:Math.PI/2,this.targetPolar=Math.PI/2):(this.targetAzimuth=s?0:Math.PI,this.targetPolar=Math.PI/2)}rotateZ(e=1){this.targetAzimuth+=e*Math.PI/2}flip(){this.targetPolar=fl(Math.PI-this.targetPolar)}};function fl(t){return Math.atan2(Math.sin(t),Math.cos(t))}function hl(t,e,s){let r=Math.atan2(Math.sin(e-t),Math.cos(e-t));return t+r*s}var pa=class t{static async create(e,s,r={}){let a=await fetch(s,{cache:"default"});if(!a.ok)throw new Error(`Failed to load BoM ${s}: ${a.status}`);let n=await a.json();if(n.schema!=="prism.bom_a0")throw new Error(`Unsupported BoM schema: ${n.schema||"missing"}`);let i=new t(e,n,r);return i.render(),i}constructor(e,s,r){this.container=e,this.payload=s,this.callbacks=r,this.query="",this.selectedRowId="",this.selectedReference="",this.rowsById=new Map((s.rows||[]).map(a=>[a.id,a])),this.componentIndex=new Map(Object.entries(s.componentIndex||{}))}setSelectionByReference(e,s={}){let r=this.componentIndex.get(e);r&&(this.selectedReference=e,this.selectedRowId=r.rowId,this.renderContent(),s.scroll&&this.container.querySelector(`[data-row-id="${sm(r.rowId)}"]`)?.scrollIntoView({block:"center",behavior:"smooth"}))}clearSelection(){this.selectedReference="",this.selectedRowId="",this.renderContent()}render(){let e=this.filteredRows();this.container.innerHTML=`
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
            `).join("")}</td>`:!n&&tm(a)?'<td><span class="bom-missing">Missing</span></td>':`<td title="${H(n)}">${H(n)}</td>`}).join("")}
      </tr>
    `}detailHtml(e){let s=em(e,this.payload.displayColumns||[],this.payload.extraColumns||[]);return`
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
    `}bind(){let e=this.container.querySelector("#bom-search");e?.addEventListener("input",()=>{this.query=e.value,this.renderContent()}),this.bindContent(this.container)}bindContent(e){e.querySelectorAll("[data-row-id]").forEach(s=>{s.addEventListener("click",r=>{r.target.closest("[data-reference]")||(this.selectedRowId=s.dataset.rowId,this.selectedReference="",this.renderContent())})}),e.querySelectorAll("[data-reference]").forEach(s=>{s.addEventListener("click",r=>{r.stopPropagation();let a=s.dataset.reference;this.setSelectionByReference(a),this.callbacks.onSelectReference?.(a)})})}};function em(t,e,s){let r=[],a=new Set(["Reference","Qty"].map(Ei));for(let i of e){if(i==="Reference"||i==="Qty")continue;let o=t.fields?.[i]||"";o&&(r.push([i,o]),a.add(Ei(i)))}let n=t.canonicalFields||{};for(let i of s){let o=n[i]||"";if(!o)continue;let c=Ei(i);a.has(c)||(a.add(c),r.push([i,o]))}return r}function Ei(t){return String(t||"").toLowerCase().replace(/[\s_\-()[\]/]+/g,"")}function tm(t){return["Manufacturer Part Number","Vendor Part Number","Datasheet","Footprint","Value"].includes(t)}function sm(t){return String(t).replace(/["\\]/g,"\\$&")}function pl(t,e=new Map){let s=new Map;for(let a of t||[]){let n=String(a?.designator||"");if(!n)continue;let i=s.get(n)||{reference:n,featureIds:new Set,modelCount:0},o=Number(a?.featureId)||0;o>0&&i.featureIds.add(o),s.set(n,i)}for(let[a,n]of e||[]){let i=s.get(String(a));i&&(i.modelCount=Math.max(i.modelCount,Number(n)||0))}let r=new Map;for(let[a,n]of s)r.set(a,{reference:a,featureIds:[...n.featureIds].sort((i,o)=>i-o),ambiguous:n.featureIds.size>1||n.modelCount>1});return r}function Ti(t,e){let s=[...new Set((Array.isArray(t)?t:[]).map(c=>String(c||"")).filter(Boolean))],r=[],a=[],n=[],i=new Set,o=new Set;for(let c of s){let l=e.get(c);if(!l){n.push(c);continue}if(l.ambiguous){a.push(c);continue}r.push(c),o.add(c);for(let d of l.featureIds)i.add(d)}return{requested:s,applied:r,ambiguous:a,unknown:n,hiddenFeatureIds:i,hiddenReferences:o}}function ba(t,e){return!!t&&e.has(String(t))}function bl(t,e,s=new Set){let r=new Set([...e||[]].map(String)),a=new Set(s),n=new Set;for(let[i,o]of t){let c=r.has(i)?n:a;for(let l of o.featureIds)c.add(l)}for(let i of a)n.delete(i);return{hiddenFeatureIds:a,shownFeatureIds:n}}function rm(t){return 2e3*4**(Math.max(1,Math.floor(Number(t)||0))-1)}function gl(t,e){let s=Math.max(0,Math.floor(Number(t)||0))+1;return{failures:s,retryAt:Number(e)+rm(s)}}function ml(t,e,s){return Math.max(0,Math.floor(Number(e)||0))<3&&Number(t)>=Number(s)}function yl(t){(t.showBoard||t.showComponents)&&(t.savedShowBoard=t.showBoard,t.savedShowComponents=t.showComponents),t.showBoard=!1,t.showComponents=!1}function wl(t){t.showBoard=t.savedShowBoard!==!1,t.showComponents=t.savedShowComponents!==!1}function vl(t,e,s){s&&!e?(t.preIsolationShowBoard=t.showBoard,t.showBoard=!1):!s&&e&&(typeof t.preIsolationShowBoard=="boolean"&&(t.showBoard=t.preIsolationShowBoard),t.preIsolationShowBoard=null)}function xl(t,e,s){let r=!!e,a=r&&!!t.isolateNet;return a&&s(),t.showBoard=r,t.savedShowBoard=r,a&&(t.preIsolationShowBoard=null),a}function ga(t){let e=new Set;if(t==null)return e;for(let s of t){let r=Number(s);!Number.isInteger(r)||r<=0||r>4294967295||e.add(r)}return e}var ar=64,kl=1,am=0,nr=`
fn netEmphasized(id: u32) -> bool {
  return id != 0u && id < arrayLength(&netMask) && netMask[id] != 0u;
}
`,ir=ga;function Ml(t,e=0){let s=0;for(let a of ir(t))s=Math.max(s,a);let r=ar;for(;r<s+1;)r*=2;return Math.max(r,Math.floor(e)||0)}function Sl(t,e,s=null,r=null){let a=Math.max(ar,Math.floor(e)||0),n=new Uint32Array(a);n.fill(am);let i=0;for(let o of ir(t)){let c=r?.get(o)??i;o<a&&(n[o]=s?.length?Ai(s[c%s.length]):kl),i+=1}return n}function El(t,e){let s=ir(e);for(let n of[...t.keys()])s.has(n)||t.delete(n);let r=new Set(t.values()),a=0;for(let n of s)if(!t.has(n)){for(;r.has(a);)a+=1;t.set(n,a),r.add(a)}return t}var Tl=Object.freeze(["#3B82F6","#F59E0B","#EC4899","#10B981","#8B5CF6","#F97316","#06B6D4","#84CC16"]);function hs(t,e){return!Array.isArray(t)||!e?null:t.find(s=>s.name===e||Array.isArray(s.aliases)&&s.aliases.includes(e))||null}function Al(t,e){let s=new Set;if(!Array.isArray(t)||!Array.isArray(e))return s;for(let r of e){if(!r)continue;let a=r.netUid&&t.find(i=>i.uid===r.netUid)||r.netName&&hs(t,r.netName),n=Number(a?.id);Number.isInteger(n)&&n>0&&s.add(n)}return s}var _s=Object.freeze([[.08,1,.2],[1,.72,.1],[.2,.75,1],[1,.3,.75],[.65,.45,1],[1,.45,.2],[.3,1,.85],[.95,.95,.3]]),_l=`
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
`;function Ai(t){let e=null;return Array.isArray(t)&&t.length>=3&&t.slice(0,3).every(s=>Number.isFinite(Number(s)))?e=t.slice(0,3).map(s=>Math.round(Math.min(1,Math.max(0,Number(s)))*255)):typeof t=="string"&&/^#[0-9a-f]{6}$/i.test(t)&&(e=[1,3,5].map(s=>parseInt(t.slice(s,s+2),16))),e?(1<<24|e[0]<<16|e[1]<<8|e[2])>>>0:kl}function Il(t){let e=1;for(let r of t)for(let a of r?.keys()||[])e=Math.max(e,a+1);let s=new Uint32Array(Math.max(ar,t.length*e));return t.forEach((r,a)=>{for(let[n,i]of r||[])Number.isInteger(n)&&n>0&&(s[a*e+n]=i>>>0)}),{stride:e,data:s}}function nm(t){return(typeof t.composedPath=="function"?t.composedPath():[])[0]??t.target??null}function Rl(t){let e=nm(t);if(!e||typeof e!="object")return!1;let s=typeof e.tagName=="string"?e.tagName.toUpperCase():"";return s==="INPUT"||s==="TEXTAREA"||s==="SELECT"||e.isContentEditable===!0}function Nl(t){return!!(t.metaKey||t.ctrlKey)}var Cl=class{_listeners={};addEventListener(t,e){let s=this._listeners;return s[t]===void 0&&(s[t]=[]),s[t].indexOf(e)===-1&&s[t].push(e),this}removeEventListener(t,e){let s=this._listeners[t];if(s!==void 0){let r=s.indexOf(e);r!==-1&&s.splice(r,1)}return this}dispatchEvent(t){let e=this._listeners[t.type];if(e!==void 0){let s=e.slice(0);for(let r=0,a=s.length;r<a;r++)s[r].call(this,t)}return this}dispose(){for(let t in this._listeners)delete this._listeners[t]}},Lt=class{_disposed=!1;_name;_parent;_child;_attributes;constructor(t,e,s,r={}){if(this._name=t,this._parent=e,this._child=s,this._attributes=r,!e.isOnGraph(s))throw new Error("Cannot connect disconnected graphs.")}getName(){return this._name}getParent(){return this._parent}getChild(){return this._child}setChild(t){return this._child=t,this}getAttributes(){return this._attributes}dispose(){this._disposed||(this._parent._destroyRef(this),this._disposed=!0)}isDisposed(){return this._disposed}},_i=class extends Cl{_emptySet=new Set;_edges=new Set;_parentEdges=new Map;_childEdges=new Map;listEdges(){return Array.from(this._edges)}listParentEdges(t){return Array.from(this._childEdges.get(t)||this._emptySet)}listParents(t){let e=new Set;for(let s of this.listParentEdges(t))e.add(s.getParent());return Array.from(e)}listChildEdges(t){return Array.from(this._parentEdges.get(t)||this._emptySet)}listChildren(t){let e=new Set;for(let s of this.listChildEdges(t))e.add(s.getChild());return Array.from(e)}disconnectParents(t,e){for(let s of this.listParentEdges(t))(!e||e(s.getParent()))&&s.dispose();return this}_createEdge(t,e,s,r){let a=new Lt(t,e,s,r);this._edges.add(a);let n=a.getParent();this._parentEdges.has(n)||this._parentEdges.set(n,new Set),this._parentEdges.get(n).add(a);let i=a.getChild();return this._childEdges.has(i)||this._childEdges.set(i,new Set),this._childEdges.get(i).add(a),a}_destroyEdge(t){return this._edges.delete(t),this._parentEdges.get(t.getParent()).delete(t),this._childEdges.get(t.getChild()).delete(t),this}},je=class{list=[];constructor(t){if(t)for(let e of t)this.list.push(e)}add(t){this.list.push(t)}remove(t){let e=this.list.indexOf(t);e>=0&&this.list.splice(e,1)}removeChild(t){let e=[];for(let s of this.list)s.getChild()===t&&e.push(s);for(let s of e)this.remove(s);return e}listRefsByChild(t){let e=[];for(let s of this.list)s.getChild()===t&&e.push(s);return e}values(){return this.list}},me=class{set=new Set;map=new Map;constructor(t){if(t)for(let e of t)this.add(e)}add(t){let e=t.getChild();this.removeChild(e),this.set.add(t),this.map.set(e,t)}remove(t){this.set.delete(t),this.map.delete(t.getChild())}removeChild(t){let e=this.map.get(t)||null;return e&&this.remove(e),e}getRefByChild(t){return this.map.get(t)||null}values(){return Array.from(this.set)}},Ie=class{map={};constructor(t){t&&Object.assign(this.map,t)}set(t,e){this.map[t]=e}delete(t){delete this.map[t]}get(t){return this.map[t]||null}keys(){return Object.keys(this.map)}values(){return Object.values(this.map)}},fe=Symbol("attributes"),Ft=Symbol("immutableKeys"),Bl=class Ol extends Cl{_disposed=!1;graph;[fe];[Ft];constructor(e){super(),this.graph=e,this[Ft]=new Set,this[fe]=this._createAttributes()}getDefaults(){return{}}_createAttributes(){let e=this.getDefaults(),s={};for(let r in e){let a=e[r];if(a instanceof Ol){let n=this.graph._createEdge(r,this,a);this[Ft].add(r),s[r]=n}else s[r]=a}return s}isOnGraph(e){return this.graph===e.graph}isDisposed(){return this._disposed}dispose(){this._disposed||(this.graph.listChildEdges(this).forEach(e=>e.dispose()),this.graph.disconnectParents(this),this._disposed=!0,this.dispatchEvent({type:"dispose"}))}detach(){return this.graph.disconnectParents(this),this}swap(e,s){for(let r in this[fe]){let a=this[fe][r];if(a instanceof Lt){let n=a;n.getChild()===e&&this.setRef(r,s,n.getAttributes())}else if(a instanceof je)for(let n of a.listRefsByChild(e)){let i=n.getAttributes();this.removeRef(r,e),this.addRef(r,s,i)}else if(a instanceof me){let n=a.getRefByChild(e);if(n){let i=n.getAttributes();this.removeRef(r,e),this.addRef(r,s,i)}}else if(a instanceof Ie)for(let n of a.keys()){let i=a.get(n);i.getChild()===e&&this.setRefMap(r,n,s,i.getAttributes())}}return this}get(e){return this[fe][e]}set(e,s){return this[fe][e]=s,this.dispatchEvent({type:"change",attribute:e})}getRef(e){let s=this[fe][e];return s?s.getChild():null}setRef(e,s,r){if(this[Ft].has(e))throw new Error(`Cannot overwrite immutable attribute, "${e}".`);let a=this[fe][e];if(a&&a.dispose(),!s)return this;let n=this.graph._createEdge(e,this,s,r);return this[fe][e]=n,this.dispatchEvent({type:"change",attribute:e})}listRefs(e){return this.assertRefList(e).values().map(s=>s.getChild())}addRef(e,s,r){let a=this.graph._createEdge(e,this,s,r);return this.assertRefList(e).add(a),this.dispatchEvent({type:"change",attribute:e})}removeRef(e,s){let r=this.assertRefList(e);if(r instanceof je)for(let a of r.listRefsByChild(s))a.dispose();else{let a=r.getRefByChild(s);a&&a.dispose()}return this}assertRefList(e){let s=this[fe][e];if(s instanceof je||s instanceof me)return s;throw new Error(`Expected RefList or RefSet for attribute "${e}"`)}listRefMapKeys(e){return this.assertRefMap(e).keys()}listRefMapValues(e){return this.assertRefMap(e).values().map(s=>s.getChild())}getRefMap(e,s){let r=this.assertRefMap(e).get(s);return r?r.getChild():null}setRefMap(e,s,r,a){let n=this.assertRefMap(e),i=n.get(s);if(i&&i.dispose(),!r)return this;a=Object.assign(a||{},{key:s});let o=this.graph._createEdge(e,this,r,{...a,key:s});return n.set(s,o),this.dispatchEvent({type:"change",attribute:e,key:s})}assertRefMap(e){let s=this[fe][e];if(s instanceof Ie)return s;throw new Error(`Expected RefMap for attribute "${e}"`)}dispatchEvent(e){return super.dispatchEvent({...e,target:this}),this.graph.dispatchEvent({...e,target:this,type:`node:${e.type}`}),this}_destroyRef(e){let s=e.getName();if(this[fe][s]===e)this[fe][s]=null,this[Ft].has(s)&&e.getChild().dispose();else if(this[fe][s]instanceof je)this[fe][s].remove(e);else if(this[fe][s]instanceof me)this[fe][s].remove(e);else if(this[fe][s]instanceof Ie){let r=this[fe][s];for(let a of r.keys())r.get(a)===e&&r.delete(a)}else return;this.graph._destroyEdge(e),this.dispatchEvent({type:"change",attribute:s})}};var zl="v4.4.2",Dt="@glb.bin",U=(function(t){return t.ACCESSOR="Accessor",t.ANIMATION="Animation",t.ANIMATION_CHANNEL="AnimationChannel",t.ANIMATION_SAMPLER="AnimationSampler",t.BUFFER="Buffer",t.CAMERA="Camera",t.MATERIAL="Material",t.MESH="Mesh",t.PRIMITIVE="Primitive",t.PRIMITIVE_TARGET="PrimitiveTarget",t.NODE="Node",t.ROOT="Root",t.SCENE="Scene",t.SKIN="Skin",t.TEXTURE="Texture",t.TEXTURE_INFO="TextureInfo",t})({});var im=(function(t){return t.ARRAY_BUFFER="ARRAY_BUFFER",t.ELEMENT_ARRAY_BUFFER="ELEMENT_ARRAY_BUFFER",t.INVERSE_BIND_MATRICES="INVERSE_BIND_MATRICES",t.OTHER="OTHER",t.SPARSE="SPARSE",t})({}),dt=(function(t){return t[t.R=4096]="R",t[t.G=256]="G",t[t.B=16]="B",t[t.A=1]="A",t})({});var om=class extends Float32Array{constructor(){throw super(),new Error("Unsupported typed array instantiation.")}},Sa={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5131:typeof Float16Array<"u"?Float16Array:om,5126:Float32Array,5130:Float64Array},re=class{static createBufferFromDataURI(t){if(typeof Buffer>"u"){let e=atob(t.split(",")[1]),s=new Uint8Array(e.length);for(let r=0;r<e.length;r++)s[r]=e.charCodeAt(r);return s}else{let e=t.split(",")[1],s=t.indexOf("base64")>=0;return Buffer.from(e,s?"base64":"utf8")}}static encodeText(t){return new TextEncoder().encode(t)}static decodeText(t){return new TextDecoder().decode(t)}static concat(t){let e=0;for(let a of t)e+=a.byteLength;let s=new Uint8Array(e),r=0;for(let a of t)s.set(a,r),r+=a.byteLength;return s}static pad(t,e=0){let s=this.padNumber(t.byteLength);if(s===t.byteLength)return t;let r=new Uint8Array(s);if(r.set(t),e!==0)for(let a=t.byteLength;a<s;a++)r[a]=e;return r}static padNumber(t){return Math.ceil(t/4)*4}static equals(t,e){if(t===e)return!0;if(t.byteLength!==e.byteLength)return!1;let s=t.byteLength;for(;s--;)if(t[s]!==e[s])return!1;return!0}static toView(t,e=0,s=1/0){return new Uint8Array(t.buffer,t.byteOffset+e,Math.min(t.byteLength,s))}static assertView(t){if(t&&!ArrayBuffer.isView(t))throw new Error(`Method requires Uint8Array parameter; received "${typeof t}".`);return t}};var cm=class{match(t){return t.length>=3&&t[0]===255&&t[1]===216&&t[2]===255}getSize(t){let e=new DataView(t.buffer,t.byteOffset+4),s,r;for(;e.byteLength;){if(s=e.getUint16(0,!1),dm(e,s),r=e.getUint8(s+1),r===192||r===193||r===194)return[e.getUint16(s+7,!1),e.getUint16(s+5,!1)];e=new DataView(t.buffer,e.byteOffset+s+2)}throw new TypeError("Invalid JPG, no size found")}getChannels(t){return 3}},lm=class Gl{static PNG_FRIED_CHUNK_NAME="CgBI";match(e){return e.length>=8&&e[0]===137&&e[1]===80&&e[2]===78&&e[3]===71&&e[4]===13&&e[5]===10&&e[6]===26&&e[7]===10}getSize(e){let s=new DataView(e.buffer,e.byteOffset);return re.decodeText(e.slice(12,16))===Gl.PNG_FRIED_CHUNK_NAME?[s.getUint32(32,!1),s.getUint32(36,!1)]:[s.getUint32(16,!1),s.getUint32(20,!1)]}getChannels(e){return 4}},gt=class{static impls={"image/jpeg":new cm,"image/png":new lm};static registerFormat(t,e){this.impls[t]=e}static getMimeType(t){for(let e in this.impls)if(this.impls[e].match(t))return e;return null}static getSize(t,e){return this.impls[e]?this.impls[e].getSize(t):null}static getChannels(t,e){return this.impls[e]?this.impls[e].getChannels(t):null}static getVRAMByteLength(t,e){if(!this.impls[e])return null;if(this.impls[e].getVRAMByteLength)return this.impls[e].getVRAMByteLength(t);let s=0,r=4,a=this.getSize(t,e);if(!a)return null;for(;a[0]>1||a[1]>1;)s+=a[0]*a[1]*r,a[0]=Math.max(Math.floor(a[0]/2),1),a[1]=Math.max(Math.floor(a[1]/2),1);return s+=1*r,s}static mimeTypeToExtension(t){return t==="image/jpeg"?"jpg":t.split("/").pop()}static extensionToMimeType(t){return t==="jpg"?"image/jpeg":t?`image/${t}`:""}};function dm(t,e){if(e>t.byteLength)throw new TypeError("Corrupt JPG, exceeded buffer limits");if(t.getUint8(e)!==255)throw new TypeError("Invalid JPG, marker table corrupted");return t}var Is=class{static basename(t){let e=t.split(/[\\/]/).pop();return e.substring(0,e.lastIndexOf("."))}static extension(t){if(t.startsWith("data:image/")){let e=t.match(/data:(image\/\w+)/)[1];return gt.mimeTypeToExtension(e)}else{if(t.startsWith("data:model/gltf+json"))return"gltf";if(t.startsWith("data:model/gltf-binary"))return"glb";if(t.startsWith("data:application/"))return"bin"}return t.split(/[\\/]/).pop().split(/[.]/).pop()}},Ni=typeof Float32Array<"u"?Float32Array:Array;Math.PI/180;180/Math.PI;function um(){var t=new Ni(3);return Ni!=Float32Array&&(t[0]=0,t[1]=0,t[2]=0),t}function Ii(t){var e=t[0],s=t[1],r=t[2];return Math.sqrt(e*e+s*s+r*r)}function fm(t,e,s){var r=e[0],a=e[1],n=e[2],i=s[3]*r+s[7]*a+s[11]*n+s[15];return i=i||1,t[0]=(s[0]*r+s[4]*a+s[8]*n+s[12])/i,t[1]=(s[1]*r+s[5]*a+s[9]*n+s[13])/i,t[2]=(s[2]*r+s[6]*a+s[10]*n+s[14])/i,t}(function(){var t=um();return function(e,s,r,a,n,i){var o,c;for(s||(s=3),r||(r=0),a?c=Math.min(a*s+r,e.length):c=e.length,o=r;o<c;o+=s)t[0]=e[o],t[1]=e[o+1],t[2]=e[o+2],n(t,t,i),e[o]=t[0],e[o+1]=t[1],e[o+2]=t[2];return e}})();function Kl(t){let e=Vl(),s=t.propertyType==="Node"?[t]:t.listChildren();for(let r of s)r.traverse(a=>{let n=a.getMesh();if(!n)return;let i=hm(n,a.getWorldMatrix());i.min.every(isFinite)&&i.max.every(isFinite)&&(Ci(i.min,e),Ci(i.max,e))});return e}function hm(t,e){let s=Vl();for(let r of t.listPrimitives()){let a=r.getAttribute("POSITION"),n=r.getIndices();if(!a)continue;let i=[0,0,0],o=[0,0,0];for(let c=0,l=n?n.getCount():a.getCount();c<l;c++){let d=n?n.getScalar(c):c;i=a.getElement(d,i),o=fm(o,i,e),Ci(o,s)}}return s}function Ci(t,e){for(let s=0;s<3;s++)e.min[s]=Math.min(t[s],e.min[s]),e.max[s]=Math.max(t[s],e.max[s])}function Vl(){return{min:[1/0,1/0,1/0],max:[-1/0,-1/0,-1/0]}}var Pl="https://null.example",Ri=class{static DEFAULT_INIT={};static PROTOCOL_REGEXP=/^[a-zA-Z]+:\/\//;static dirname(t){let e=t.lastIndexOf("/");return e===-1?"./":t.substring(0,e+1)}static basename(t){return Is.basename(new URL(t,Pl).pathname)}static extension(t){return Is.extension(new URL(t,Pl).pathname)}static resolve(t,e){if(!this.isRelativePath(e))return e;let s=t.split("/"),r=e.split("/");s.pop();for(let a=0;a<r.length;a++)r[a]!=="."&&(r[a]===".."?s.pop():s.push(r[a]));return s.join("/")}static isAbsoluteURL(t){return this.PROTOCOL_REGEXP.test(t)}static isRelativePath(t){return!/^(?:[a-zA-Z]+:)?\//.test(t)}};function Fl(t){return Object.prototype.toString.call(t)==="[object Object]"}function ps(t){if(Fl(t)===!1)return!1;let e=t.constructor;if(e===void 0)return!0;let s=e.prototype;return!(Fl(s)===!1||Object.hasOwn(s,"isPrototypeOf")===!1)}var pm=(function(t){return t[t.SILENT=4]="SILENT",t[t.ERROR=3]="ERROR",t[t.WARN=2]="WARN",t[t.INFO=1]="INFO",t[t.DEBUG=0]="DEBUG",t})({}),Ea=class Hl{verbosity;static Verbosity=pm;static DEFAULT_INSTANCE=new Hl(1);constructor(e){this.verbosity=e}debug(e){this.verbosity<=0&&console.debug(e)}info(e){this.verbosity<=1&&console.info(e)}warn(e){this.verbosity<=2&&console.warn(e)}error(e){this.verbosity<=3&&console.error(e)}};function bm(t){var e=t[0],s=t[1],r=t[2],a=t[3],n=t[4],i=t[5],o=t[6],c=t[7],l=t[8],d=t[9],f=t[10],b=t[11],m=t[12],p=t[13],u=t[14],g=t[15],h=e*i-s*n,y=e*o-r*n,w=s*o-r*i,v=l*p-d*m,x=l*u-f*m,T=d*u-f*p,E=e*T-s*x+r*v,A=n*T-i*x+o*v,N=l*w-d*y+f*h,I=m*w-p*y+u*h;return c*E-a*A+g*N-b*I}function gm(t,e,s){var r=e[0],a=e[1],n=e[2],i=e[3],o=e[4],c=e[5],l=e[6],d=e[7],f=e[8],b=e[9],m=e[10],p=e[11],u=e[12],g=e[13],h=e[14],y=e[15],w=s[0],v=s[1],x=s[2],T=s[3];return t[0]=w*r+v*o+x*f+T*u,t[1]=w*a+v*c+x*b+T*g,t[2]=w*n+v*l+x*m+T*h,t[3]=w*i+v*d+x*p+T*y,w=s[4],v=s[5],x=s[6],T=s[7],t[4]=w*r+v*o+x*f+T*u,t[5]=w*a+v*c+x*b+T*g,t[6]=w*n+v*l+x*m+T*h,t[7]=w*i+v*d+x*p+T*y,w=s[8],v=s[9],x=s[10],T=s[11],t[8]=w*r+v*o+x*f+T*u,t[9]=w*a+v*c+x*b+T*g,t[10]=w*n+v*l+x*m+T*h,t[11]=w*i+v*d+x*p+T*y,w=s[12],v=s[13],x=s[14],T=s[15],t[12]=w*r+v*o+x*f+T*u,t[13]=w*a+v*c+x*b+T*g,t[14]=w*n+v*l+x*m+T*h,t[15]=w*i+v*d+x*p+T*y,t}function mm(t,e){var s=e[0],r=e[1],a=e[2],n=e[4],i=e[5],o=e[6],c=e[8],l=e[9],d=e[10];return t[0]=Math.sqrt(s*s+r*r+a*a),t[1]=Math.sqrt(n*n+i*i+o*o),t[2]=Math.sqrt(c*c+l*l+d*d),t}function ym(t,e){var s=new Ni(3);mm(s,e);var r=1/s[0],a=1/s[1],n=1/s[2],i=e[0]*r,o=e[1]*a,c=e[2]*n,l=e[4]*r,d=e[5]*a,f=e[6]*n,b=e[8]*r,m=e[9]*a,p=e[10]*n,u=i+d+p,g=0;return u>0?(g=Math.sqrt(u+1)*2,t[3]=.25*g,t[0]=(f-m)/g,t[1]=(b-c)/g,t[2]=(o-l)/g):i>d&&i>p?(g=Math.sqrt(1+i-d-p)*2,t[3]=(f-m)/g,t[0]=.25*g,t[1]=(o+l)/g,t[2]=(b+c)/g):d>p?(g=Math.sqrt(1+d-i-p)*2,t[3]=(b-c)/g,t[0]=(o+l)/g,t[1]=.25*g,t[2]=(f+m)/g):(g=Math.sqrt(1+p-i-d)*2,t[3]=(o-l)/g,t[0]=(b+c)/g,t[1]=(f+m)/g,t[2]=.25*g),t}var Se=class or{static identity(e){return e}static eq(e,s,r=1e-5){if(e.length!==s.length)return!1;for(let a=0;a<e.length;a++)if(Math.abs(e[a]-s[a])>r)return!1;return!0}static clamp(e,s,r){return e<s?s:e>r?r:e}static decodeNormalizedInt(e,s){switch(s){case 5126:return e;case 5123:return e/65535;case 5121:return e/255;case 5122:return Math.max(e/32767,-1);case 5120:return Math.max(e/127,-1);default:throw new Error("Invalid component type.")}}static encodeNormalizedInt(e,s){switch(s){case 5126:return e;case 5123:return Math.round(or.clamp(e,0,1)*65535);case 5121:return Math.round(or.clamp(e,0,1)*255);case 5122:return Math.round(or.clamp(e,-1,1)*32767);case 5120:return Math.round(or.clamp(e,-1,1)*127);default:throw new Error("Invalid component type.")}}static decompose(e,s,r,a){let n=Ii([e[0],e[1],e[2]]),i=Ii([e[4],e[5],e[6]]),o=Ii([e[8],e[9],e[10]]);bm(e)<0&&(n=-n),s[0]=e[12],s[1]=e[13],s[2]=e[14];let c=e.slice(),l=1/n,d=1/i,f=1/o;c[0]*=l,c[1]*=l,c[2]*=l,c[4]*=d,c[5]*=d,c[6]*=d,c[8]*=f,c[9]*=f,c[10]*=f,ym(r,c),a[0]=n,a[1]=i,a[2]=o}static compose(e,s,r,a){let n=a,i=s[0],o=s[1],c=s[2],l=s[3],d=i+i,f=o+o,b=c+c,m=i*d,p=i*f,u=i*b,g=o*f,h=o*b,y=c*b,w=l*d,v=l*f,x=l*b,T=r[0],E=r[1],A=r[2];return n[0]=(1-(g+y))*T,n[1]=(p+x)*T,n[2]=(u-v)*T,n[3]=0,n[4]=(p-x)*E,n[5]=(1-(m+y))*E,n[6]=(h+w)*E,n[7]=0,n[8]=(u+v)*A,n[9]=(h-w)*A,n[10]=(1-(m+g))*A,n[11]=0,n[12]=e[0],n[13]=e[1],n[14]=e[2],n[15]=1,n}};function wm(t,e){if(!!t!=!!e)return!1;let s=t.getChild(),r=e.getChild();return s===r||s.equals(r)}function vm(t,e){if(!!t!=!!e)return!1;let s=t.values(),r=e.values();if(s.length!==r.length)return!1;for(let a=0;a<s.length;a++){let n=s[a],i=r[a];if(n.getChild()!==i.getChild()&&!n.getChild().equals(i.getChild()))return!1}return!0}function xm(t,e){if(!!t!=!!e)return!1;let s=t.keys(),r=e.keys();if(s.length!==r.length)return!1;for(let a of s){let n=t.get(a),i=e.get(a);if(!!n!=!!i)return!1;let o=n.getChild(),c=i.getChild();if(o!==c&&!o.equals(c))return!1}return!0}function ql(t,e){if(t===e)return!0;if(!!t!=!!e||!t||!e||t.length!==e.length)return!1;for(let s=0;s<t.length;s++)if(t[s]!==e[s])return!1;return!0}function Wl(t,e){if(t===e)return!0;if(!!t!=!!e)return!1;if(!ps(t)||!ps(e))return t===e;let s=t,r=e,a=0,n=0,i;for(i in s)a++;for(i in r)n++;if(a!==n)return!1;for(i in s){let o=s[i],c=r[i];if(ka(o)&&ka(c)){if(!ql(o,c))return!1}else if(ps(o)&&ps(c)){if(!Wl(o,c))return!1}else if(o!==c)return!1}return!0}function ka(t){return Array.isArray(t)||ArrayBuffer.isView(t)}var km="23456789abdegjkmnpqrvwxyzABDEGJKMNPQRVWXYZ",Mm=999,Sm=6,Ll=new Set,Em=function(){let t="";for(let e=0;e<Sm;e++)t+=km.charAt(Math.floor(Math.random()*42));return t},Tm=function(){for(let t=0;t<Mm;t++){let e=Em();if(!Ll.has(e))return Ll.add(e),e}return""},Ut=t=>t,Am=new Set,Pi=class extends Bl{constructor(t,e=""){super(t),this[fe].name=e,this.init(),this.dispatchEvent({type:"create"})}getGraph(){return this.graph}getDefaults(){return Object.assign(super.getDefaults(),{name:"",extras:{}})}set(t,e){return Array.isArray(e)&&(e=e.slice()),super.set(t,e)}getName(){return this.get("name")}setName(t){return this.set("name",t)}getExtras(){return this.get("extras")}setExtras(t){return this.set("extras",t)}clone(){let t=this.constructor;return new t(this.graph).copy(this,Ut)}copy(t,e=Ut){for(let s in this[fe]){let r=this[fe][s];if(r instanceof Lt)this[Ft].has(s)||r.dispose();else if(r instanceof je||r instanceof me)for(let a of r.values())a.dispose();else if(r instanceof Ie)for(let a of r.values())a.dispose()}for(let s in t[fe]){let r=this[fe][s],a=t[fe][s];if(a instanceof Lt)this[Ft].has(s)?r.getChild().copy(e(a.getChild()),e):this.setRef(s,e(a.getChild()),a.getAttributes());else if(a instanceof me||a instanceof je)for(let n of a.values())this.addRef(s,e(n.getChild()),n.getAttributes());else if(a instanceof Ie)for(let n of a.keys()){let i=a.get(n);this.setRefMap(s,n,e(i.getChild()),i.getAttributes())}else ps(a)?this[fe][s]=JSON.parse(JSON.stringify(a)):Array.isArray(a)||a instanceof ArrayBuffer||ArrayBuffer.isView(a)?this[fe][s]=a.slice():this[fe][s]=a}return this}equals(t,e=Am){if(this===t)return!0;if(this.propertyType!==t.propertyType)return!1;for(let s in this[fe]){if(e.has(s))continue;let r=this[fe][s],a=t[fe][s];if(r instanceof Lt||a instanceof Lt){if(!wm(r,a))return!1}else if(r instanceof me||a instanceof me||r instanceof je||a instanceof je){if(!vm(r,a))return!1}else if(r instanceof Ie||a instanceof Ie){if(!xm(r,a))return!1}else if(ps(r)||ps(a)){if(!Wl(r,a))return!1}else if(ka(r)||ka(a)){if(!ql(r,a))return!1}else if(r!==a)return!1}return!0}detach(){return this.graph.disconnectParents(this,t=>t.propertyType!=="Root"),this}listParents(){return this.graph.listParents(this)}},We=class extends Pi{getDefaults(){return Object.assign(super.getDefaults(),{extensions:new Ie})}getExtension(t){return this.getRefMap("extensions",t)}setExtension(t,e){return e&&e._validateParent(this),this.setRefMap("extensions",t,e)}listExtensions(){return this.listRefMapValues("extensions")}},Z=class Re extends We{static Type={SCALAR:"SCALAR",VEC2:"VEC2",VEC3:"VEC3",VEC4:"VEC4",MAT2:"MAT2",MAT3:"MAT3",MAT4:"MAT4"};static ComponentType={BYTE:5120,UNSIGNED_BYTE:5121,SHORT:5122,UNSIGNED_SHORT:5123,UNSIGNED_INT:5125,FLOAT:5126,FLOAT16:5131,FLOAT64:5130};init(){this.propertyType="Accessor"}getDefaults(){return Object.assign(super.getDefaults(),{array:null,type:Re.Type.SCALAR,componentType:Re.ComponentType.FLOAT,normalized:!1,sparse:!1,buffer:null})}static getElementSize(e){switch(e){case Re.Type.SCALAR:return 1;case Re.Type.VEC2:return 2;case Re.Type.VEC3:return 3;case Re.Type.VEC4:return 4;case Re.Type.MAT2:return 4;case Re.Type.MAT3:return 9;case Re.Type.MAT4:return 16;default:throw new Error("Unexpected type: "+e)}}static getComponentSize(e){switch(e){case Re.ComponentType.BYTE:case Re.ComponentType.UNSIGNED_BYTE:return 1;case Re.ComponentType.SHORT:case Re.ComponentType.UNSIGNED_SHORT:return 2;case Re.ComponentType.UNSIGNED_INT:case Re.ComponentType.FLOAT:return 4;case Re.ComponentType.FLOAT16:return 2;case Re.ComponentType.FLOAT64:return 8;default:throw new Error("Unexpected component type: "+e)}}getMinNormalized(e){let s=this.getNormalized(),r=this.getElementSize(),a=this.getComponentType();if(this.getMin(e),s)for(let n=0;n<r;n++)e[n]=Se.decodeNormalizedInt(e[n],a);return e}getMin(e){let s=this.getArray(),r=this.getCount(),a=this.getElementSize();for(let n=0;n<a;n++)e[n]=1/0;for(let n=0;n<r*a;n+=a)for(let i=0;i<a;i++){let o=s[n+i];Number.isFinite(o)&&(e[i]=Math.min(e[i],o))}return e}getMaxNormalized(e){let s=this.getNormalized(),r=this.getElementSize(),a=this.getComponentType();if(this.getMax(e),s)for(let n=0;n<r;n++)e[n]=Se.decodeNormalizedInt(e[n],a);return e}getMax(e){let s=this.get("array"),r=this.getCount(),a=this.getElementSize();for(let n=0;n<a;n++)e[n]=-1/0;for(let n=0;n<r*a;n+=a)for(let i=0;i<a;i++){let o=s[n+i];Number.isFinite(o)&&(e[i]=Math.max(e[i],o))}return e}getCount(){let e=this.get("array");return e?e.length/this.getElementSize():0}getType(){return this.get("type")}setType(e){return this.set("type",e)}getElementSize(){return Re.getElementSize(this.get("type"))}getComponentSize(){return this.get("array").BYTES_PER_ELEMENT}getComponentType(){return this.get("componentType")}getNormalized(){return this.get("normalized")}setNormalized(e){return this.set("normalized",e)}getScalar(e){let s=this.getElementSize(),r=this.getComponentType(),a=this.getArray();return this.getNormalized()?Se.decodeNormalizedInt(a[e*s],r):a[e*s]}setScalar(e,s){let r=this.getElementSize(),a=this.getComponentType(),n=this.getArray();return this.getNormalized()?n[e*r]=Se.encodeNormalizedInt(s,a):n[e*r]=s,this}getElement(e,s){let r=this.getNormalized(),a=this.getElementSize(),n=this.getComponentType(),i=this.getArray();for(let o=0;o<a;o++)r?s[o]=Se.decodeNormalizedInt(i[e*a+o],n):s[o]=i[e*a+o];return s}setElement(e,s){let r=this.getNormalized(),a=this.getElementSize(),n=this.getComponentType(),i=this.getArray();for(let o=0;o<a;o++)r?i[e*a+o]=Se.encodeNormalizedInt(s[o],n):i[e*a+o]=s[o];return this}getSparse(){return this.get("sparse")}setSparse(e){return this.set("sparse",e)}getBuffer(){return this.getRef("buffer")}setBuffer(e){return this.setRef("buffer",e)}getArray(){return this.get("array")}setArray(e){return this.set("componentType",e?_m(e):Re.ComponentType.FLOAT),this.set("array",e),this}getByteLength(){let e=this.get("array");return e?e.byteLength:0}};function _m(t){switch(t.constructor){case Float32Array:return Z.ComponentType.FLOAT;case Uint32Array:return Z.ComponentType.UNSIGNED_INT;case Uint16Array:return Z.ComponentType.UNSIGNED_SHORT;case Uint8Array:return Z.ComponentType.UNSIGNED_BYTE;case Int16Array:return Z.ComponentType.SHORT;case Int8Array:return Z.ComponentType.BYTE;case Float64Array:return Z.ComponentType.FLOAT64}if(typeof Float16Array<"u"&&t.constructor===Float16Array)return Z.ComponentType.FLOAT16;throw new Error("Unknown accessor componentType.")}var Xl=class extends We{init(){this.propertyType="Animation"}getDefaults(){return Object.assign(super.getDefaults(),{channels:new me,samplers:new me})}addChannel(t){return this.addRef("channels",t)}removeChannel(t){return this.removeRef("channels",t)}listChannels(){return this.listRefs("channels")}addSampler(t){return this.addRef("samplers",t)}removeSampler(t){return this.removeRef("samplers",t)}listSamplers(){return this.listRefs("samplers")}},Fi=class extends We{static TargetPath={TRANSLATION:"translation",ROTATION:"rotation",SCALE:"scale",WEIGHTS:"weights"};init(){this.propertyType="AnimationChannel"}getDefaults(){return Object.assign(super.getDefaults(),{targetPath:null,targetNode:null,sampler:null})}getTargetPath(){return this.get("targetPath")}setTargetPath(t){return this.set("targetPath",t)}getTargetNode(){return this.getRef("targetNode")}setTargetNode(t){return this.setRef("targetNode",t)}getSampler(){return this.getRef("sampler")}setSampler(t){return this.setRef("sampler",t)}},Ta=class $l extends We{static Interpolation={LINEAR:"LINEAR",STEP:"STEP",CUBICSPLINE:"CUBICSPLINE"};init(){this.propertyType="AnimationSampler"}getDefaultAttributes(){return Object.assign(super.getDefaults(),{interpolation:$l.Interpolation.LINEAR,input:null,output:null})}getInterpolation(){return this.get("interpolation")}setInterpolation(e){return this.set("interpolation",e)}getInput(){return this.getRef("input")}setInput(e){return this.setRef("input",e,{usage:"OTHER"})}getOutput(){return this.getRef("output")}setOutput(e){return this.setRef("output",e,{usage:"OTHER"})}},Yl=class extends We{init(){this.propertyType="Buffer"}getDefaults(){return Object.assign(super.getDefaults(),{uri:""})}getURI(){return this.get("uri")}setURI(t){return this.set("uri",t)}},Aa=class Jl extends We{static Type={PERSPECTIVE:"perspective",ORTHOGRAPHIC:"orthographic"};init(){this.propertyType="Camera"}getDefaults(){return Object.assign(super.getDefaults(),{type:Jl.Type.PERSPECTIVE,znear:.1,zfar:100,aspectRatio:null,yfov:Math.PI*2*50/360,xmag:1,ymag:1})}getType(){return this.get("type")}setType(e){return this.set("type",e)}getZNear(){return this.get("znear")}setZNear(e){return this.set("znear",e)}getZFar(){return this.get("zfar")}setZFar(e){return this.set("zfar",e)}getAspectRatio(){return this.get("aspectRatio")}setAspectRatio(e){return this.set("aspectRatio",e)}getYFov(){return this.get("yfov")}setYFov(e){return this.set("yfov",e)}getXMag(){return this.get("xmag")}setXMag(e){return this.set("xmag",e)}getYMag(){return this.get("ymag")}setYMag(e){return this.set("ymag",e)}},ne=class extends Pi{static EXTENSION_NAME;_validateParent(t){if(!this.parentTypes.includes(t.propertyType))throw new Error(`Parent "${t.propertyType}" invalid for child "${this.propertyType}".`)}},xe=class Bi extends We{static WrapMode={CLAMP_TO_EDGE:33071,MIRRORED_REPEAT:33648,REPEAT:10497};static MagFilter={NEAREST:9728,LINEAR:9729};static MinFilter={NEAREST:9728,LINEAR:9729,NEAREST_MIPMAP_NEAREST:9984,LINEAR_MIPMAP_NEAREST:9985,NEAREST_MIPMAP_LINEAR:9986,LINEAR_MIPMAP_LINEAR:9987};init(){this.propertyType="TextureInfo"}getDefaults(){return Object.assign(super.getDefaults(),{texCoord:0,magFilter:null,minFilter:null,wrapS:Bi.WrapMode.REPEAT,wrapT:Bi.WrapMode.REPEAT})}getTexCoord(){return this.get("texCoord")}setTexCoord(e){return this.set("texCoord",e)}getMagFilter(){return this.get("magFilter")}setMagFilter(e){return this.set("magFilter",e)}getMinFilter(){return this.get("minFilter")}setMinFilter(e){return this.set("minFilter",e)}getWrapS(){return this.get("wrapS")}setWrapS(e){return this.set("wrapS",e)}getWrapT(){return this.get("wrapT")}setWrapT(e){return this.set("wrapT",e)}},{R:ma,G:ya,B:wa,A:Im}=dt,Ma=class Ql extends We{static AlphaMode={OPAQUE:"OPAQUE",MASK:"MASK",BLEND:"BLEND"};init(){this.propertyType="Material"}getDefaults(){return Object.assign(super.getDefaults(),{alphaMode:Ql.AlphaMode.OPAQUE,alphaCutoff:.5,doubleSided:!1,baseColorFactor:[1,1,1,1],baseColorTexture:null,baseColorTextureInfo:new xe(this.graph,"baseColorTextureInfo"),emissiveFactor:[0,0,0],emissiveTexture:null,emissiveTextureInfo:new xe(this.graph,"emissiveTextureInfo"),normalScale:1,normalTexture:null,normalTextureInfo:new xe(this.graph,"normalTextureInfo"),occlusionStrength:1,occlusionTexture:null,occlusionTextureInfo:new xe(this.graph,"occlusionTextureInfo"),roughnessFactor:1,metallicFactor:1,metallicRoughnessTexture:null,metallicRoughnessTextureInfo:new xe(this.graph,"metallicRoughnessTextureInfo")})}getDoubleSided(){return this.get("doubleSided")}setDoubleSided(e){return this.set("doubleSided",e)}getAlpha(){return this.get("baseColorFactor")[3]}setAlpha(e){let s=this.get("baseColorFactor").slice();return s[3]=e,this.set("baseColorFactor",s)}getAlphaMode(){return this.get("alphaMode")}setAlphaMode(e){return this.set("alphaMode",e)}getAlphaCutoff(){return this.get("alphaCutoff")}setAlphaCutoff(e){return this.set("alphaCutoff",e)}getBaseColorFactor(){return this.get("baseColorFactor")}setBaseColorFactor(e){return this.set("baseColorFactor",e)}getBaseColorTexture(){return this.getRef("baseColorTexture")}getBaseColorTextureInfo(){return this.getRef("baseColorTexture")?this.getRef("baseColorTextureInfo"):null}setBaseColorTexture(e){return this.setRef("baseColorTexture",e,{channels:ma|ya|wa|Im,isColor:!0})}getEmissiveFactor(){return this.get("emissiveFactor")}setEmissiveFactor(e){return this.set("emissiveFactor",e)}getEmissiveTexture(){return this.getRef("emissiveTexture")}getEmissiveTextureInfo(){return this.getRef("emissiveTexture")?this.getRef("emissiveTextureInfo"):null}setEmissiveTexture(e){return this.setRef("emissiveTexture",e,{channels:ma|ya|wa,isColor:!0})}getNormalScale(){return this.get("normalScale")}setNormalScale(e){return this.set("normalScale",e)}getNormalTexture(){return this.getRef("normalTexture")}getNormalTextureInfo(){return this.getRef("normalTexture")?this.getRef("normalTextureInfo"):null}setNormalTexture(e){return this.setRef("normalTexture",e,{channels:ma|ya|wa})}getOcclusionStrength(){return this.get("occlusionStrength")}setOcclusionStrength(e){return this.set("occlusionStrength",e)}getOcclusionTexture(){return this.getRef("occlusionTexture")}getOcclusionTextureInfo(){return this.getRef("occlusionTexture")?this.getRef("occlusionTextureInfo"):null}setOcclusionTexture(e){return this.setRef("occlusionTexture",e,{channels:ma})}getRoughnessFactor(){return this.get("roughnessFactor")}setRoughnessFactor(e){return this.set("roughnessFactor",e)}getMetallicFactor(){return this.get("metallicFactor")}setMetallicFactor(e){return this.set("metallicFactor",e)}getMetallicRoughnessTexture(){return this.getRef("metallicRoughnessTexture")}getMetallicRoughnessTextureInfo(){return this.getRef("metallicRoughnessTexture")?this.getRef("metallicRoughnessTextureInfo"):null}setMetallicRoughnessTexture(e){return this.setRef("metallicRoughnessTexture",e,{channels:ya|wa})}},Zl=class extends We{init(){this.propertyType="Mesh"}getDefaults(){return Object.assign(super.getDefaults(),{weights:[],primitives:new me})}addPrimitive(t){return this.addRef("primitives",t)}removePrimitive(t){return this.removeRef("primitives",t)}listPrimitives(){return this.listRefs("primitives")}getWeights(){return this.get("weights")}setWeights(t){return this.set("weights",t)}},ed=class extends We{init(){this.propertyType="Node"}getDefaults(){return Object.assign(super.getDefaults(),{translation:[0,0,0],rotation:[0,0,0,1],scale:[1,1,1],weights:[],camera:null,mesh:null,skin:null,children:new me})}copy(t,e=Ut){if(e===Ut)throw new Error("Node cannot be copied.");return super.copy(t,e)}getTranslation(){return this.get("translation")}getRotation(){return this.get("rotation")}getScale(){return this.get("scale")}setTranslation(t){return this.set("translation",t)}setRotation(t){return this.set("rotation",t)}setScale(t){return this.set("scale",t)}getMatrix(){return Se.compose(this.get("translation"),this.get("rotation"),this.get("scale"),[])}setMatrix(t){let e=this.get("translation").slice(),s=this.get("rotation").slice(),r=this.get("scale").slice();return Se.decompose(t,e,s,r),this.set("translation",e).set("rotation",s).set("scale",r)}getWorldTranslation(){let t=[0,0,0];return Se.decompose(this.getWorldMatrix(),t,[0,0,0,1],[1,1,1]),t}getWorldRotation(){let t=[0,0,0,1];return Se.decompose(this.getWorldMatrix(),[0,0,0],t,[1,1,1]),t}getWorldScale(){let t=[1,1,1];return Se.decompose(this.getWorldMatrix(),[0,0,0],[0,0,0,1],t),t}getWorldMatrix(){let t=[];for(let r=this;r!=null;r=r.getParentNode())t.push(r);let e,s=t.pop().getMatrix();for(;e=t.pop();)gm(s,s,e.getMatrix());return s}addChild(t){let e=t.getParentNode();e&&e.removeChild(t);for(let s of t.listParents())s.propertyType==="Scene"&&s.removeChild(t);return this.addRef("children",t)}removeChild(t){return this.removeRef("children",t)}listChildren(){return this.listRefs("children")}getParentNode(){for(let t of this.listParents())if(t.propertyType==="Node")return t;return null}getMesh(){return this.getRef("mesh")}setMesh(t){return this.setRef("mesh",t)}getCamera(){return this.getRef("camera")}setCamera(t){return this.setRef("camera",t)}getSkin(){return this.getRef("skin")}setSkin(t){return this.setRef("skin",t)}getWeights(){return this.get("weights")}setWeights(t){return this.set("weights",t)}traverse(t){t(this);for(let e of this.listChildren())e.traverse(t);return this}},cr=class td extends We{static Mode={POINTS:0,LINES:1,LINE_LOOP:2,LINE_STRIP:3,TRIANGLES:4,TRIANGLE_STRIP:5,TRIANGLE_FAN:6};init(){this.propertyType="Primitive"}getDefaults(){return Object.assign(super.getDefaults(),{mode:td.Mode.TRIANGLES,material:null,indices:null,attributes:new Ie,targets:new me})}getIndices(){return this.getRef("indices")}setIndices(e){return this.setRef("indices",e,{usage:"ELEMENT_ARRAY_BUFFER"})}getAttribute(e){return this.getRefMap("attributes",e)}setAttribute(e,s){return this.setRefMap("attributes",e,s,{usage:"ARRAY_BUFFER"})}listAttributes(){return this.listRefMapValues("attributes")}listSemantics(){return this.listRefMapKeys("attributes")}getMaterial(){return this.getRef("material")}setMaterial(e){return this.setRef("material",e)}getMode(){return this.get("mode")}setMode(e){return this.set("mode",e)}listTargets(){return this.listRefs("targets")}addTarget(e){return this.addRef("targets",e)}removeTarget(e){return this.removeRef("targets",e)}},Rm=class extends Pi{init(){this.propertyType="PrimitiveTarget"}getDefaults(){return Object.assign(super.getDefaults(),{attributes:new Ie})}getAttribute(t){return this.getRefMap("attributes",t)}setAttribute(t,e){return this.setRefMap("attributes",t,e,{usage:"ARRAY_BUFFER"})}listAttributes(){return this.listRefMapValues("attributes")}listSemantics(){return this.listRefMapKeys("attributes")}},sd=class extends We{init(){this.propertyType="Scene"}getDefaults(){return Object.assign(super.getDefaults(),{children:new me})}copy(t,e=Ut){if(e===Ut)throw new Error("Scene cannot be copied.");return super.copy(t,e)}addChild(t){let e=t.getParentNode();return e&&e.removeChild(t),this.addRef("children",t)}removeChild(t){return this.removeRef("children",t)}listChildren(){return this.listRefs("children")}traverse(t){for(let e of this.listChildren())e.traverse(t);return this}},rd=class extends We{init(){this.propertyType="Skin"}getDefaults(){return Object.assign(super.getDefaults(),{skeleton:null,inverseBindMatrices:null,joints:new me})}getSkeleton(){return this.getRef("skeleton")}setSkeleton(t){return this.setRef("skeleton",t)}getInverseBindMatrices(){return this.getRef("inverseBindMatrices")}setInverseBindMatrices(t){return this.setRef("inverseBindMatrices",t,{usage:"INVERSE_BIND_MATRICES"})}addJoint(t){return this.addRef("joints",t)}removeJoint(t){return this.removeRef("joints",t)}listJoints(){return this.listRefs("joints")}},ad=class extends We{init(){this.propertyType="Texture"}getDefaults(){return Object.assign(super.getDefaults(),{image:null,mimeType:"",uri:""})}getMimeType(){return this.get("mimeType")||gt.extensionToMimeType(Is.extension(this.get("uri")))}setMimeType(t){return this.set("mimeType",t)}getURI(){return this.get("uri")}setURI(t){this.set("uri",t);let e=gt.extensionToMimeType(Is.extension(t));return e&&this.set("mimeType",e),this}getImage(){return this.get("image")}setImage(t){return this.set("image",re.assertView(t))}getSize(){let t=this.get("image");return t?gt.getSize(t,this.getMimeType()):null}},Li=class extends We{_extensions=new Set;init(){this.propertyType="Root"}getDefaults(){return Object.assign(super.getDefaults(),{asset:{generator:`glTF-Transform ${zl}`,version:"2.0"},defaultScene:null,accessors:new me,animations:new me,buffers:new me,cameras:new me,materials:new me,meshes:new me,nodes:new me,scenes:new me,skins:new me,textures:new me})}constructor(t){super(t),t.addEventListener("node:create",e=>{this._addChildOfRoot(e.target)})}clone(){throw new Error("Root cannot be cloned.")}copy(t,e=Ut){if(e===Ut)throw new Error("Root cannot be copied.");this.set("asset",{...t.get("asset")}),this.setName(t.getName()),this.setExtras({...t.getExtras()}),this.setDefaultScene(t.getDefaultScene()?e(t.getDefaultScene()):null);for(let s of t.listRefMapKeys("extensions")){let r=t.getExtension(s);this.setExtension(s,e(r))}return this}_addChildOfRoot(t){return t instanceof sd?this.addRef("scenes",t):t instanceof ed?this.addRef("nodes",t):t instanceof Aa?this.addRef("cameras",t):t instanceof rd?this.addRef("skins",t):t instanceof Zl?this.addRef("meshes",t):t instanceof Ma?this.addRef("materials",t):t instanceof ad?this.addRef("textures",t):t instanceof Xl?this.addRef("animations",t):t instanceof Z?this.addRef("accessors",t):t instanceof Yl&&this.addRef("buffers",t),this}getAsset(){return this.get("asset")}listExtensionsUsed(){return Array.from(this._extensions)}listExtensionsRequired(){return this.listExtensionsUsed().filter(t=>t.isRequired())}_enableExtension(t){return this._extensions.add(t),this}_disableExtension(t){return this._extensions.delete(t),this}listScenes(){return this.listRefs("scenes")}setDefaultScene(t){return this.setRef("defaultScene",t)}getDefaultScene(){return this.getRef("defaultScene")}listNodes(){return this.listRefs("nodes")}listCameras(){return this.listRefs("cameras")}listSkins(){return this.listRefs("skins")}listMeshes(){return this.listRefs("meshes")}listMaterials(){return this.listRefs("materials")}listTextures(){return this.listRefs("textures")}listAnimations(){return this.listRefs("animations")}listAccessors(){return this.listRefs("accessors")}listBuffers(){return this.listRefs("buffers")}},Nm=class Oi{_graph=new _i;_root=new Li(this._graph);_logger=Ea.DEFAULT_INSTANCE;static _GRAPH_DOCUMENTS=new WeakMap;static fromGraph(e){return Oi._GRAPH_DOCUMENTS.get(e)||null}constructor(){Oi._GRAPH_DOCUMENTS.set(this._graph,this)}getRoot(){return this._root}getGraph(){return this._graph}getLogger(){return this._logger}setLogger(e){return this._logger=e,this}clone(){throw new Error("Use 'cloneDocument(source)' from '@gltf-transform/functions'.")}merge(e){throw new Error("Use 'mergeDocuments(target, source)' from '@gltf-transform/functions'.")}async transform(...e){let s=e.map(r=>r.name);for(let r of e)await r(this,{stack:s});return this}hasExtension(e){return this.getRoot().listExtensionsUsed().some(s=>s.extensionName===e)}createExtension(e){let s=e.EXTENSION_NAME;return this.getRoot().listExtensionsUsed().find(r=>r.extensionName===s)||new e(this)}disposeExtension(e){let s=this.getRoot().listExtensionsUsed().find(r=>r.extensionName===e);s&&s.dispose()}createScene(e=""){return new sd(this._graph,e)}createNode(e=""){return new ed(this._graph,e)}createCamera(e=""){return new Aa(this._graph,e)}createSkin(e=""){return new rd(this._graph,e)}createMesh(e=""){return new Zl(this._graph,e)}createPrimitive(){return new cr(this._graph)}createPrimitiveTarget(e=""){return new Rm(this._graph,e)}createMaterial(e=""){return new Ma(this._graph,e)}createTexture(e=""){return new ad(this._graph,e)}createAnimation(e=""){return new Xl(this._graph,e)}createAnimationChannel(e=""){return new Fi(this._graph,e)}createAnimationSampler(e=""){return new Ta(this._graph,e)}createAccessor(e="",s=null){return s||(s=this.getRoot().listBuffers()[0]),new Z(this._graph,e).setBuffer(s)}createBuffer(e=""){return new Yl(this._graph,e)}},be=class{static EXTENSION_NAME;extensionName="";prereadTypes=[];prewriteTypes=[];readDependencies=[];writeDependencies=[];document;required=!1;properties=new Set;_listener;constructor(t){this.document=t,t.getRoot()._enableExtension(this),this._listener=s=>{let r=s,a=r.target;a instanceof ne&&a.extensionName===this.extensionName&&(r.type==="node:create"&&this._addExtensionProperty(a),r.type==="node:dispose"&&this._removeExtensionProperty(a))};let e=t.getGraph();e.addEventListener("node:create",this._listener),e.addEventListener("node:dispose",this._listener)}dispose(){this.document.getRoot()._disableExtension(this);let t=this.document.getGraph();t.removeEventListener("node:create",this._listener),t.removeEventListener("node:dispose",this._listener);for(let e of this.properties)e.dispose()}static register(){}isRequired(){return this.required}setRequired(t){return this.required=t,this}listProperties(){return Array.from(this.properties)}_addExtensionProperty(t){return this.properties.add(t),this}_removeExtensionProperty(t){return this.properties.delete(t),this}install(t,e){return this}preread(t,e){return this}prewrite(t,e){return this}},Cm=class{jsonDoc;buffers=[];bufferViews=[];bufferViewBuffers=[];accessors=[];textures=[];textureInfos=new Map;materials=[];meshes=[];cameras=[];nodes=[];skins=[];animations=[];scenes=[];constructor(t){this.jsonDoc=t}setTextureInfo(t,e){this.textureInfos.set(t,e),e.texCoord!==void 0&&t.setTexCoord(e.texCoord),e.extras!==void 0&&t.setExtras(e.extras);let s=this.jsonDoc.json.textures[e.index];if(s.sampler===void 0)return;let r=this.jsonDoc.json.samplers[s.sampler];r.magFilter!==void 0&&t.setMagFilter(r.magFilter),r.minFilter!==void 0&&t.setMinFilter(r.minFilter),r.wrapS!==void 0&&t.setWrapS(r.wrapS),r.wrapT!==void 0&&t.setWrapT(r.wrapT)}},jl={logger:Ea.DEFAULT_INSTANCE,extensions:[],dependencies:{}},Bm=new Set(["Buffer","Texture","Material","Mesh","Primitive","Node","Scene"]),Om=class{static read(t,e=jl){let s={...jl,...e},{json:r}=t,a=new Nm().setLogger(s.logger);this.validate(t,s);let n=new Cm(t),i=r.asset,o=a.getRoot().getAsset();i.copyright&&(o.copyright=i.copyright),i.extras&&(o.extras=i.extras),r.extras!==void 0&&a.getRoot().setExtras({...r.extras});let c=r.extensionsUsed||[],l=r.extensionsRequired||[];s.extensions.sort((h,y)=>h.EXTENSION_NAME>y.EXTENSION_NAME?1:-1);for(let h of s.extensions)if(c.includes(h.EXTENSION_NAME)){let y=a.createExtension(h).setRequired(l.includes(h.EXTENSION_NAME)),w=y.prereadTypes.filter(v=>!Bm.has(v));w.length&&s.logger.warn(`Preread hooks for some types (${w.join()}), requested by extension ${y.extensionName}, are unsupported. Please file an issue or a PR.`);for(let v of y.readDependencies)y.install(v,s.dependencies[v])}let d=r.buffers||[];a.getRoot().listExtensionsUsed().filter(h=>h.prereadTypes.includes("Buffer")).forEach(h=>h.preread(n,"Buffer")),n.buffers=d.map(h=>{let y=a.createBuffer(h.name);return h.extras&&y.setExtras(h.extras),h.uri&&h.uri.indexOf("__")!==0&&y.setURI(h.uri),y}),n.bufferViewBuffers=(r.bufferViews||[]).map((h,y)=>{if(!n.bufferViews[y]){let w=t.json.buffers[h.buffer],v=w.uri?t.resources[w.uri]:t.resources[Dt],x=h.byteOffset||0;n.bufferViews[y]=re.toView(v,x,h.byteLength)}return n.buffers[h.buffer]});let f=r.accessors||[];n.accessors=f.map(h=>{let y=n.bufferViewBuffers[h.bufferView],w=a.createAccessor(h.name,y).setType(h.type);return h.extras&&w.setExtras(h.extras),h.normalized!==void 0&&w.setNormalized(h.normalized),h.bufferView===void 0||w.setArray(xa(h,n)),w});let b=r.images||[],m=r.textures||[];a.getRoot().listExtensionsUsed().filter(h=>h.prereadTypes.includes("Texture")).forEach(h=>h.preread(n,"Texture")),n.textures=b.map(h=>{let y=a.createTexture(h.name);if(h.extras&&y.setExtras(h.extras),h.bufferView!==void 0){let w=r.bufferViews[h.bufferView],v=t.json.buffers[w.buffer],x=v.uri?t.resources[v.uri]:t.resources[Dt],T=w.byteOffset||0,E=w.byteLength,A=x.slice(T,T+E);y.setImage(A)}else h.uri!==void 0&&(y.setImage(t.resources[h.uri]),h.uri.indexOf("__")!==0&&y.setURI(h.uri));if(h.mimeType!==void 0)y.setMimeType(h.mimeType);else if(h.uri){let w=Is.extension(h.uri);y.setMimeType(gt.extensionToMimeType(w))}return y}),a.getRoot().listExtensionsUsed().filter(h=>h.prereadTypes.includes("Material")).forEach(h=>h.preread(n,"Material")),n.materials=(r.materials||[]).map(h=>{let y=a.createMaterial(h.name);h.extras&&y.setExtras(h.extras),h.alphaMode!==void 0&&y.setAlphaMode(h.alphaMode),h.alphaCutoff!==void 0&&y.setAlphaCutoff(h.alphaCutoff),h.doubleSided!==void 0&&y.setDoubleSided(h.doubleSided);let w=h.pbrMetallicRoughness||{};if(w.baseColorFactor!==void 0&&y.setBaseColorFactor(w.baseColorFactor),h.emissiveFactor!==void 0&&y.setEmissiveFactor(h.emissiveFactor),w.metallicFactor!==void 0&&y.setMetallicFactor(w.metallicFactor),w.roughnessFactor!==void 0&&y.setRoughnessFactor(w.roughnessFactor),w.baseColorTexture!==void 0){let v=w.baseColorTexture,x=n.textures[m[v.index].source];y.setBaseColorTexture(x),n.setTextureInfo(y.getBaseColorTextureInfo(),v)}if(h.emissiveTexture!==void 0){let v=h.emissiveTexture,x=n.textures[m[v.index].source];y.setEmissiveTexture(x),n.setTextureInfo(y.getEmissiveTextureInfo(),v)}if(h.normalTexture!==void 0){let v=h.normalTexture,x=n.textures[m[v.index].source];y.setNormalTexture(x),n.setTextureInfo(y.getNormalTextureInfo(),v),h.normalTexture.scale!==void 0&&y.setNormalScale(h.normalTexture.scale)}if(h.occlusionTexture!==void 0){let v=h.occlusionTexture,x=n.textures[m[v.index].source];y.setOcclusionTexture(x),n.setTextureInfo(y.getOcclusionTextureInfo(),v),h.occlusionTexture.strength!==void 0&&y.setOcclusionStrength(h.occlusionTexture.strength)}if(w.metallicRoughnessTexture!==void 0){let v=w.metallicRoughnessTexture,x=n.textures[m[v.index].source];y.setMetallicRoughnessTexture(x),n.setTextureInfo(y.getMetallicRoughnessTextureInfo(),v)}return y}),a.getRoot().listExtensionsUsed().filter(h=>h.prereadTypes.includes("Mesh")).forEach(h=>h.preread(n,"Mesh"));let p=r.meshes||[];a.getRoot().listExtensionsUsed().filter(h=>h.prereadTypes.includes("Primitive")).forEach(h=>h.preread(n,"Primitive")),n.meshes=p.map(h=>{let y=a.createMesh(h.name);return h.extras&&y.setExtras(h.extras),h.weights!==void 0&&y.setWeights(h.weights),(h.primitives||[]).forEach(w=>{let v=a.createPrimitive();w.extras&&v.setExtras(w.extras),w.material!==void 0&&v.setMaterial(n.materials[w.material]),w.mode!==void 0&&v.setMode(w.mode);for(let[T,E]of Object.entries(w.attributes||{}))v.setAttribute(T,n.accessors[E]);w.indices!==void 0&&v.setIndices(n.accessors[w.indices]);let x=h.extras&&h.extras.targetNames||[];(w.targets||[]).forEach((T,E)=>{let A=x[E]||E.toString(),N=a.createPrimitiveTarget(A);for(let[I,R]of Object.entries(T))N.setAttribute(I,n.accessors[R]);v.addTarget(N)}),y.addPrimitive(v)}),y}),n.cameras=(r.cameras||[]).map(h=>{let y=a.createCamera(h.name).setType(h.type);if(h.extras&&y.setExtras(h.extras),h.type===Aa.Type.PERSPECTIVE){let w=h.perspective;y.setYFov(w.yfov),y.setZNear(w.znear),w.zfar!==void 0&&y.setZFar(w.zfar),w.aspectRatio!==void 0&&y.setAspectRatio(w.aspectRatio)}else{let w=h.orthographic;y.setZNear(w.znear).setZFar(w.zfar).setXMag(w.xmag).setYMag(w.ymag)}return y});let u=r.nodes||[];a.getRoot().listExtensionsUsed().filter(h=>h.prereadTypes.includes("Node")).forEach(h=>h.preread(n,"Node")),n.nodes=u.map(h=>{let y=a.createNode(h.name);if(h.extras&&y.setExtras(h.extras),h.translation!==void 0&&y.setTranslation(h.translation),h.rotation!==void 0&&y.setRotation(h.rotation),h.scale!==void 0&&y.setScale(h.scale),h.matrix!==void 0){let w=[0,0,0],v=[0,0,0,1],x=[1,1,1];Se.decompose(h.matrix,w,v,x),y.setTranslation(w),y.setRotation(v),y.setScale(x)}return h.weights!==void 0&&y.setWeights(h.weights),y}),n.skins=(r.skins||[]).map(h=>{let y=a.createSkin(h.name);h.extras&&y.setExtras(h.extras),h.inverseBindMatrices!==void 0&&y.setInverseBindMatrices(n.accessors[h.inverseBindMatrices]),h.skeleton!==void 0&&y.setSkeleton(n.nodes[h.skeleton]);for(let w of h.joints)y.addJoint(n.nodes[w]);return y}),u.map((h,y)=>{let w=n.nodes[y];(h.children||[]).forEach(v=>w.addChild(n.nodes[v])),h.mesh!==void 0&&w.setMesh(n.meshes[h.mesh]),h.camera!==void 0&&w.setCamera(n.cameras[h.camera]),h.skin!==void 0&&w.setSkin(n.skins[h.skin])}),n.animations=(r.animations||[]).map(h=>{let y=a.createAnimation(h.name);h.extras&&y.setExtras(h.extras);let w=(h.samplers||[]).map(v=>{let x=a.createAnimationSampler().setInput(n.accessors[v.input]).setOutput(n.accessors[v.output]).setInterpolation(v.interpolation||Ta.Interpolation.LINEAR);return v.extras&&x.setExtras(v.extras),y.addSampler(x),x});return(h.channels||[]).forEach(v=>{let x=a.createAnimationChannel().setSampler(w[v.sampler]).setTargetPath(v.target.path);v.target.node!==void 0&&x.setTargetNode(n.nodes[v.target.node]),v.extras&&x.setExtras(v.extras),y.addChannel(x)}),y});let g=r.scenes||[];return a.getRoot().listExtensionsUsed().filter(h=>h.prereadTypes.includes("Scene")).forEach(h=>h.preread(n,"Scene")),n.scenes=g.map(h=>{let y=a.createScene(h.name);return h.extras&&y.setExtras(h.extras),(h.nodes||[]).map(w=>n.nodes[w]).forEach(w=>y.addChild(w)),y}),r.scene!==void 0&&a.getRoot().setDefaultScene(n.scenes[r.scene]),a.getRoot().listExtensionsUsed().forEach(h=>h.read(n)),f.forEach((h,y)=>{let w=n.accessors[y],v=!!h.sparse,x=!h.bufferView&&!w.getArray();(v||x)&&w.setSparse(!0).setArray(Fm(h,n))}),a}static validate(t,e){let s=t.json;if(s.asset.version!=="2.0")throw new Error(`Unsupported glTF version, "${s.asset.version}".`);if(s.extensionsRequired){for(let r of s.extensionsRequired)if(!e.extensions.find(a=>a.EXTENSION_NAME===r))throw new Error(`Missing required extension, "${r}".`)}if(s.extensionsUsed)for(let r of s.extensionsUsed)e.extensions.find(a=>a.EXTENSION_NAME===r)||e.logger.warn(`Missing optional extension, "${r}".`)}};function Pm(t,e){let s=e.jsonDoc,r=e.bufferViews[t.bufferView],a=s.json.bufferViews[t.bufferView],n=Sa[t.componentType],i=Z.getElementSize(t.type),o=n.BYTES_PER_ELEMENT,c=t.byteOffset||0,l=new n(t.count*i),d=new DataView(r.buffer,r.byteOffset,r.byteLength),f=a.byteStride;for(let b=0;b<t.count;b++)for(let m=0;m<i;m++){let p=c+b*f+m*o,u;switch(t.componentType){case Z.ComponentType.FLOAT:u=d.getFloat32(p,!0);break;case Z.ComponentType.UNSIGNED_INT:u=d.getUint32(p,!0);break;case Z.ComponentType.UNSIGNED_SHORT:u=d.getUint16(p,!0);break;case Z.ComponentType.UNSIGNED_BYTE:u=d.getUint8(p);break;case Z.ComponentType.SHORT:u=d.getInt16(p,!0);break;case Z.ComponentType.BYTE:u=d.getInt8(p);break;case Z.ComponentType.FLOAT16:u=d.getFloat16(p,!0);break;case Z.ComponentType.FLOAT64:u=d.getFloat64(p,!0);break;default:throw new Error(`Unexpected componentType "${t.componentType}".`)}l[b*i+m]=u}return l}function xa(t,e){let s=e.jsonDoc,r=e.bufferViews[t.bufferView],a=s.json.bufferViews[t.bufferView],n=Sa[t.componentType],i=Z.getElementSize(t.type),o=n.BYTES_PER_ELEMENT,c=i*o;if(a.byteStride!==void 0&&a.byteStride!==c)return Pm(t,e);let l=r.byteOffset+(t.byteOffset||0),d=t.count*i*o;return new n(r.buffer.slice(l,l+d))}function Fm(t,e){let s=Sa[t.componentType],r=Z.getElementSize(t.type),a;t.bufferView!==void 0?a=xa(t,e):a=new s(t.count*r);let n=t.sparse;if(!n)return a;let i=n.count,o={...t,...n.indices,count:i,type:"SCALAR"},c={...t,...n.values,count:i},l=xa(o,e),d=xa(c,e);for(let f=0;f<o.count;f++)for(let b=0;b<r;b++)a[l[f]*r+b]=d[f*r+b];return a}var nd=(function(t){return t[t.ARRAY_BUFFER=34962]="ARRAY_BUFFER",t[t.ELEMENT_ARRAY_BUFFER=34963]="ELEMENT_ARRAY_BUFFER",t})(nd||{}),jt=class{_doc;jsonDoc;options;static BufferViewTarget=nd;static BufferViewUsage=im;static USAGE_TO_TARGET={ARRAY_BUFFER:34962,ELEMENT_ARRAY_BUFFER:34963};accessorIndexMap=new Map;animationIndexMap=new Map;bufferIndexMap=new Map;cameraIndexMap=new Map;skinIndexMap=new Map;materialIndexMap=new Map;meshIndexMap=new Map;nodeIndexMap=new Map;imageIndexMap=new Map;textureDefIndexMap=new Map;textureInfoDefMap=new Map;samplerDefIndexMap=new Map;sceneIndexMap=new Map;imageBufferViews=[];otherBufferViews=new Map;otherBufferViewsIndexMap=new Map;extensionData={};bufferURIGenerator;imageURIGenerator;logger;_accessorUsageMap=new Map;accessorUsageGroupedByParent=new Set(["ARRAY_BUFFER"]);accessorParents=new Map;constructor(t,e,s){this._doc=t,this.jsonDoc=e,this.options=s;let r=t.getRoot(),a=r.listBuffers().length,n=r.listTextures().length;this.bufferURIGenerator=new Dl(a>1,()=>s.basename||"buffer"),this.imageURIGenerator=new Dl(n>1,i=>Lm(t,i)||s.basename||"texture"),this.logger=t.getLogger()}createTextureInfoDef(t,e){let s={magFilter:e.getMagFilter()||void 0,minFilter:e.getMinFilter()||void 0,wrapS:e.getWrapS(),wrapT:e.getWrapT()},r=JSON.stringify(s);this.samplerDefIndexMap.has(r)||(this.samplerDefIndexMap.set(r,this.jsonDoc.json.samplers.length),this.jsonDoc.json.samplers.push(s));let a={source:this.imageIndexMap.get(t),sampler:this.samplerDefIndexMap.get(r)},n=JSON.stringify(a);this.textureDefIndexMap.has(n)||(this.textureDefIndexMap.set(n,this.jsonDoc.json.textures.length),this.jsonDoc.json.textures.push(a));let i={index:this.textureDefIndexMap.get(n)};return e.getTexCoord()!==0&&(i.texCoord=e.getTexCoord()),Object.keys(e.getExtras()).length>0&&(i.extras=e.getExtras()),this.textureInfoDefMap.set(e,i),i}createPropertyDef(t){let e={};return t.getName()&&(e.name=t.getName()),Object.keys(t.getExtras()).length>0&&(e.extras=t.getExtras()),e}createAccessorDef(t){let e=this.createPropertyDef(t);return e.type=t.getType(),e.componentType=t.getComponentType(),e.count=t.getCount(),this._doc.getGraph().listParentEdges(t).some(s=>s.getName()==="attributes"&&s.getAttributes().key==="POSITION"||s.getName()==="input")&&(e.max=t.getMax([]).map(Math.fround),e.min=t.getMin([]).map(Math.fround)),t.getNormalized()&&(e.normalized=t.getNormalized()),e}createImageData(t,e,s){if(this.options.format==="GLB")this.imageBufferViews.push(e),t.bufferView=this.jsonDoc.json.bufferViews.length,this.jsonDoc.json.bufferViews.push({buffer:0,byteOffset:-1,byteLength:e.byteLength});else{let r=gt.mimeTypeToExtension(s.getMimeType());t.uri=this.imageURIGenerator.createURI(s,r),this.assignResourceURI(t.uri,e,!1)}}assignResourceURI(t,e,s){let r=this.jsonDoc.resources;if(!(t in r)){r[t]=e;return}if(e===r[t]){this.logger.warn(`Duplicate resource URI, "${t}".`);return}let a=`Resource URI "${t}" already assigned to different data.`;if(!s){this.logger.warn(a);return}throw new Error(a)}getAccessorUsage(t){let e=this._accessorUsageMap.get(t);if(e)return e;if(t.getSparse())return"SPARSE";for(let s of this._doc.getGraph().listParentEdges(t)){let{usage:r}=s.getAttributes();if(r)return r;s.getParent().propertyType!=="Root"&&this.logger.warn(`Missing attribute ".usage" on edge, "${s.getName()}".`)}return"OTHER"}addAccessorToUsageGroup(t,e){let s=this._accessorUsageMap.get(t);if(s&&s!==e)throw new Error(`Accessor with usage "${s}" cannot be reused as "${e}".`);return this._accessorUsageMap.set(t,e),this}},Dl=class{multiple;basename;counter={};constructor(t,e){this.multiple=t,this.basename=e}createURI(t,e){if(t.getURI())return t.getURI();if(this.multiple){let s=this.basename(t);return this.counter[s]=this.counter[s]||1,`${s}_${this.counter[s]++}.${e}`}else return`${this.basename(t)}.${e}`}};function Lm(t,e){let s=t.getGraph().listParentEdges(e).find(r=>r.getParent()!==t.getRoot());return s?s.getName().replace(/texture$/i,""):""}var{BufferViewUsage:va}=jt,{UNSIGNED_INT:jm,UNSIGNED_SHORT:Dm,UNSIGNED_BYTE:Um}=Z.ComponentType,zm=new Set(["Accessor","Buffer","Material","Mesh"]),Gm=class{static write(t,e){let s=t.getGraph(),r=t.getRoot(),a={asset:{generator:`glTF-Transform ${zl}`,...r.getAsset()},extras:{...r.getExtras()}},n={json:a,resources:{}},i=new jt(t,n,e),o=e.logger||Ea.DEFAULT_INSTANCE,c=new Set(e.extensions.map(u=>u.EXTENSION_NAME)),l=t.getRoot().listExtensionsUsed().filter(u=>c.has(u.extensionName)).sort((u,g)=>u.extensionName>g.extensionName?1:-1),d=t.getRoot().listExtensionsRequired().filter(u=>c.has(u.extensionName)).sort((u,g)=>u.extensionName>g.extensionName?1:-1);l.length<t.getRoot().listExtensionsUsed().length&&o.warn("Some extensions were not registered for I/O, and will not be written.");for(let u of l){let g=u.prewriteTypes.filter(h=>!zm.has(h));g.length&&o.warn(`Prewrite hooks for some types (${g.join()}), requested by extension ${u.extensionName}, are unsupported. Please file an issue or a PR.`);for(let h of u.writeDependencies)u.install(h,e.dependencies[h])}function f(u,g,h,y){let w=[],v=0;for(let T of u){let E=i.createAccessorDef(T);E.bufferView=a.bufferViews.length;let A=T.getArray(),N=re.pad(re.toView(A));E.byteOffset=v,v+=N.byteLength,w.push(N),i.accessorIndexMap.set(T,a.accessors.length),a.accessors.push(E)}let x={buffer:g,byteOffset:h,byteLength:re.concat(w).byteLength};return y&&(x.target=y),a.bufferViews.push(x),{buffers:w,byteLength:v}}function b(u,g,h){let y=u[0].getCount(),w=0;for(let A of u){let N=i.createAccessorDef(A);N.bufferView=a.bufferViews.length,N.byteOffset=w;let I=A.getElementSize(),R=A.getComponentSize();w+=re.padNumber(I*R),i.accessorIndexMap.set(A,a.accessors.length),a.accessors.push(N)}let v=y*w,x=new ArrayBuffer(v),T=new DataView(x);for(let A=0;A<y;A++){let N=0;for(let I of u){let R=I.getElementSize(),C=I.getComponentSize(),_=I.getComponentType(),P=I.getArray();for(let O=0;O<R;O++){let F=A*w+N+O*C,D=P[A*R+O];switch(_){case Z.ComponentType.FLOAT:T.setFloat32(F,D,!0);break;case Z.ComponentType.BYTE:T.setInt8(F,D);break;case Z.ComponentType.SHORT:T.setInt16(F,D,!0);break;case Z.ComponentType.UNSIGNED_BYTE:T.setUint8(F,D);break;case Z.ComponentType.UNSIGNED_SHORT:T.setUint16(F,D,!0);break;case Z.ComponentType.UNSIGNED_INT:T.setUint32(F,D,!0);break;case Z.ComponentType.FLOAT16:T.setFloat16(F,D,!0);break;case Z.ComponentType.FLOAT64:T.setFloat64(F,D,!0);break;default:throw new Error("Unexpected component type: "+_)}}N+=re.padNumber(R*C)}}let E={buffer:g,byteOffset:h,byteLength:v,byteStride:w,target:jt.BufferViewTarget.ARRAY_BUFFER};return a.bufferViews.push(E),{byteLength:v,buffers:[new Uint8Array(x)]}}function m(u,g,h){let y=[],w=0,v=new Map,x=-1/0,T=!1;for(let _ of u){let P=i.createAccessorDef(_);a.accessors.push(P),i.accessorIndexMap.set(_,a.accessors.length-1);let O=[],F=[],D=[],$=new Array(_.getElementSize()).fill(0);for(let X=0,V=_.getCount();X<V;X++)if(_.getElement(X,D),!Se.eq(D,$,0)){x=Math.max(X,x),O.push(X);for(let ae=0;ae<D.length;ae++)F.push(D[ae])}let q=O.length,Q={accessorDef:P,count:q};if(v.set(_,Q),q===0)continue;q>_.getCount()/2&&(T=!0);let te=Sa[_.getComponentType()];Q.indices=O,Q.values=new te(F)}if(!Number.isFinite(x))return{buffers:y,byteLength:w};T&&o.warn("Some sparse accessors have >50% non-zero elements, which may increase file size.");let E=x<255?Uint8Array:x<65535?Uint16Array:Uint32Array,A=x<255?Um:x<65535?Dm:jm,N={buffer:g,byteOffset:h+w,byteLength:0};for(let _ of u){let P=v.get(_);if(P.count===0)continue;P.indicesByteOffset=N.byteLength;let O=re.pad(re.toView(new E(P.indices)));y.push(O),w+=O.byteLength,N.byteLength+=O.byteLength}a.bufferViews.push(N);let I=a.bufferViews.length-1,R={buffer:g,byteOffset:h+w,byteLength:0};for(let _ of u){let P=v.get(_);if(P.count===0)continue;P.valuesByteOffset=R.byteLength;let O=re.pad(re.toView(P.values));y.push(O),w+=O.byteLength,R.byteLength+=O.byteLength}a.bufferViews.push(R);let C=a.bufferViews.length-1;for(let _ of u){let P=v.get(_);P.count!==0&&(P.accessorDef.sparse={count:P.count,indices:{bufferView:I,byteOffset:P.indicesByteOffset,componentType:A},values:{bufferView:C,byteOffset:P.valuesByteOffset}})}return{buffers:y,byteLength:w}}if(a.accessors=[],a.bufferViews=[],a.samplers=[],a.textures=[],a.images=r.listTextures().map((u,g)=>{let h=i.createPropertyDef(u);u.getMimeType()&&(h.mimeType=u.getMimeType());let y=u.getImage();return y&&i.createImageData(h,y,u),i.imageIndexMap.set(u,g),h}),l.filter(u=>u.prewriteTypes.includes("Accessor")).forEach(u=>u.prewrite(i,"Accessor")),r.listAccessors().forEach(u=>{let g=i.accessorUsageGroupedByParent,h=i.accessorParents;if(i.accessorIndexMap.has(u))return;let y=i.getAccessorUsage(u);if(i.addAccessorToUsageGroup(u,y),g.has(y)){let w=s.listParents(u).find(v=>v.propertyType!=="Root");h.set(u,w)}}),l.filter(u=>u.prewriteTypes.includes("Buffer")).forEach(u=>u.prewrite(i,"Buffer")),(r.listAccessors().length>0||i.otherBufferViews.size>0||r.listTextures().length>0&&e.format==="GLB")&&r.listBuffers().length===0)throw new Error("Buffer required for Document resources, but none was found.");a.buffers=[],r.listBuffers().forEach((u,g)=>{let h=i.createPropertyDef(u),y=i.accessorUsageGroupedByParent,w=u.listParents().filter(I=>I instanceof Z),v=new Set(w.map(I=>i.accessorParents.get(I))),x=new Map(Array.from(v).map((I,R)=>[I,R])),T={};for(let I of w){if(i.accessorIndexMap.has(I))continue;let R=i.getAccessorUsage(I),C=R;if(y.has(R)){let _=i.accessorParents.get(I);C+=`:${x.get(_)}`}T[C]||={usage:R,accessors:[]},T[C].accessors.push(I)}let E=[],A=a.buffers.length,N=0;for(let{usage:I,accessors:R}of Object.values(T))if(I===va.ARRAY_BUFFER&&e.vertexLayout==="interleaved"){let C=b(R,A,N);N+=C.byteLength;for(let _ of C.buffers)E.push(_)}else if(I===va.ARRAY_BUFFER)for(let C of R){let _=b([C],A,N);N+=_.byteLength;for(let P of _.buffers)E.push(P)}else if(I===va.SPARSE){let C=m(R,A,N);N+=C.byteLength;for(let _ of C.buffers)E.push(_)}else if(I===va.ELEMENT_ARRAY_BUFFER){let C=jt.BufferViewTarget.ELEMENT_ARRAY_BUFFER,_=f(R,A,N,C);N+=_.byteLength;for(let P of _.buffers)E.push(P)}else{let C=f(R,A,N);N+=C.byteLength;for(let _ of C.buffers)E.push(_)}if(i.imageBufferViews.length&&g===0){for(let I=0;I<i.imageBufferViews.length;I++)if(a.bufferViews[a.images[I].bufferView].byteOffset=N,N+=i.imageBufferViews[I].byteLength,E.push(i.imageBufferViews[I]),N%8){let R=8-N%8;N+=R,E.push(new Uint8Array(R))}}if(i.otherBufferViews.has(u))for(let I of i.otherBufferViews.get(u))a.bufferViews.push({buffer:A,byteOffset:N,byteLength:I.byteLength}),i.otherBufferViewsIndexMap.set(I,a.bufferViews.length-1),N+=I.byteLength,E.push(I);if(N){let I;e.format==="GLB"?I=Dt:(I=i.bufferURIGenerator.createURI(u,"bin"),h.uri=I),h.byteLength=N,i.assignResourceURI(I,re.concat(E),!0)}a.buffers.push(h),i.bufferIndexMap.set(u,g)}),r.listAccessors().find(u=>!u.getBuffer())&&o.warn("Skipped writing one or more Accessors: no Buffer assigned."),l.filter(u=>u.prewriteTypes.includes("Material")).forEach(u=>u.prewrite(i,"Material")),a.materials=r.listMaterials().map((u,g)=>{let h=i.createPropertyDef(u);if(u.getAlphaMode()!==Ma.AlphaMode.OPAQUE&&(h.alphaMode=u.getAlphaMode()),u.getAlphaMode()===Ma.AlphaMode.MASK&&(h.alphaCutoff=u.getAlphaCutoff()),u.getDoubleSided()&&(h.doubleSided=!0),h.pbrMetallicRoughness={},Se.eq(u.getBaseColorFactor(),[1,1,1,1])||(h.pbrMetallicRoughness.baseColorFactor=u.getBaseColorFactor()),Se.eq(u.getEmissiveFactor(),[0,0,0])||(h.emissiveFactor=u.getEmissiveFactor()),u.getRoughnessFactor()!==1&&(h.pbrMetallicRoughness.roughnessFactor=u.getRoughnessFactor()),u.getMetallicFactor()!==1&&(h.pbrMetallicRoughness.metallicFactor=u.getMetallicFactor()),u.getBaseColorTexture()){let y=u.getBaseColorTexture(),w=u.getBaseColorTextureInfo();h.pbrMetallicRoughness.baseColorTexture=i.createTextureInfoDef(y,w)}if(u.getEmissiveTexture()){let y=u.getEmissiveTexture(),w=u.getEmissiveTextureInfo();h.emissiveTexture=i.createTextureInfoDef(y,w)}if(u.getNormalTexture()){let y=u.getNormalTexture(),w=u.getNormalTextureInfo(),v=i.createTextureInfoDef(y,w);u.getNormalScale()!==1&&(v.scale=u.getNormalScale()),h.normalTexture=v}if(u.getOcclusionTexture()){let y=u.getOcclusionTexture(),w=u.getOcclusionTextureInfo(),v=i.createTextureInfoDef(y,w);u.getOcclusionStrength()!==1&&(v.strength=u.getOcclusionStrength()),h.occlusionTexture=v}if(u.getMetallicRoughnessTexture()){let y=u.getMetallicRoughnessTexture(),w=u.getMetallicRoughnessTextureInfo();h.pbrMetallicRoughness.metallicRoughnessTexture=i.createTextureInfoDef(y,w)}return i.materialIndexMap.set(u,g),h}),l.filter(u=>u.prewriteTypes.includes("Mesh")).forEach(u=>u.prewrite(i,"Mesh")),a.meshes=r.listMeshes().map((u,g)=>{let h=i.createPropertyDef(u),y=null;return h.primitives=u.listPrimitives().map(w=>{let v={attributes:{}};v.mode=w.getMode();let x=w.getMaterial();x&&(v.material=i.materialIndexMap.get(x)),Object.keys(w.getExtras()).length&&(v.extras=w.getExtras());let T=w.getIndices();T&&(v.indices=i.accessorIndexMap.get(T));for(let E of w.listSemantics())v.attributes[E]=i.accessorIndexMap.get(w.getAttribute(E));for(let E of w.listTargets()){let A={};for(let N of E.listSemantics())A[N]=i.accessorIndexMap.get(E.getAttribute(N));v.targets=v.targets||[],v.targets.push(A)}return w.listTargets().length&&!y&&(y=w.listTargets().map(E=>E.getName())),v}),u.getWeights().length&&(h.weights=u.getWeights()),y&&(h.extras=h.extras||{},h.extras.targetNames=y),i.meshIndexMap.set(u,g),h}),a.cameras=r.listCameras().map((u,g)=>{let h=i.createPropertyDef(u);if(h.type=u.getType(),h.type===Aa.Type.PERSPECTIVE){h.perspective={znear:u.getZNear(),zfar:u.getZFar(),yfov:u.getYFov()};let y=u.getAspectRatio();y!==null&&(h.perspective.aspectRatio=y)}else h.orthographic={znear:u.getZNear(),zfar:u.getZFar(),xmag:u.getXMag(),ymag:u.getYMag()};return i.cameraIndexMap.set(u,g),h}),a.nodes=r.listNodes().map((u,g)=>{let h=i.createPropertyDef(u);return Se.eq(u.getTranslation(),[0,0,0])||(h.translation=u.getTranslation()),Se.eq(u.getRotation(),[0,0,0,1])||(h.rotation=u.getRotation()),Se.eq(u.getScale(),[1,1,1])||(h.scale=u.getScale()),u.getWeights().length&&(h.weights=u.getWeights()),i.nodeIndexMap.set(u,g),h}),a.skins=r.listSkins().map((u,g)=>{let h=i.createPropertyDef(u),y=u.getInverseBindMatrices();y&&(h.inverseBindMatrices=i.accessorIndexMap.get(y));let w=u.getSkeleton();return w&&(h.skeleton=i.nodeIndexMap.get(w)),h.joints=u.listJoints().map(v=>i.nodeIndexMap.get(v)),i.skinIndexMap.set(u,g),h}),r.listNodes().forEach((u,g)=>{let h=a.nodes[g],y=u.getMesh();y&&(h.mesh=i.meshIndexMap.get(y));let w=u.getCamera();w&&(h.camera=i.cameraIndexMap.get(w));let v=u.getSkin();v&&(h.skin=i.skinIndexMap.get(v)),u.listChildren().length>0&&(h.children=u.listChildren().map(x=>i.nodeIndexMap.get(x)))}),a.animations=r.listAnimations().map((u,g)=>{let h=i.createPropertyDef(u),y=new Map;return h.samplers=u.listSamplers().map((w,v)=>{let x=i.createPropertyDef(w);return x.input=i.accessorIndexMap.get(w.getInput()),x.output=i.accessorIndexMap.get(w.getOutput()),x.interpolation=w.getInterpolation(),y.set(w,v),x}),h.channels=u.listChannels().map(w=>{let v=i.createPropertyDef(w);return v.sampler=y.get(w.getSampler()),v.target={node:i.nodeIndexMap.get(w.getTargetNode()),path:w.getTargetPath()},v}),i.animationIndexMap.set(u,g),h}),a.scenes=r.listScenes().map((u,g)=>{let h=i.createPropertyDef(u);return h.nodes=u.listChildren().map(y=>i.nodeIndexMap.get(y)),i.sceneIndexMap.set(u,g),h});let p=r.getDefaultScene();return p&&(a.scene=r.listScenes().indexOf(p)),a.extensionsUsed=l.map(u=>u.extensionName),a.extensionsRequired=d.map(u=>u.extensionName),l.forEach(u=>u.write(i)),Km(a),n}};function Km(t){let e=[];for(let s in t){let r=t[s];(Array.isArray(r)&&r.length===0||r===null||r===""||r&&typeof r=="object"&&Object.keys(r).length===0)&&e.push(s)}for(let s of e)delete t[s]}var Vm=class{_logger=Ea.DEFAULT_INSTANCE;_extensions=new Set;_dependencies={};_vertexLayout="interleaved";_strictResources=!0;lastReadBytes=0;lastWriteBytes=0;setLogger(t){return this._logger=t,this}registerExtensions(t){for(let e of t)this._extensions.add(e),e.register();return this}registerDependencies(t){return Object.assign(this._dependencies,t),this}setVertexLayout(t){return this._vertexLayout=t,this}setStrictResources(t){return this._strictResources=t,this}async read(t){return await this.readJSON(await this.readAsJSON(t))}async readAsJSON(t){let e=await this.readURI(t,"view");this.lastReadBytes=e.byteLength;let s=Ul(e)?this._binaryToJSON(e):{json:JSON.parse(re.decodeText(e)),resources:{}};return await this._readResourcesExternal(s,this.dirname(t)),this._readResourcesInternal(s),s}async readJSON(t){return t=this._copyJSON(t),this._readResourcesInternal(t),Om.read(t,{extensions:Array.from(this._extensions),dependencies:this._dependencies,logger:this._logger})}async binaryToJSON(t){let e=this._binaryToJSON(re.assertView(t));this._readResourcesInternal(e);let s=e.json;if(s.buffers&&s.buffers.some(r=>Hm(e,r)))throw new Error("Cannot resolve external buffers with binaryToJSON().");if(s.images&&s.images.some(r=>qm(e,r)))throw new Error("Cannot resolve external images with binaryToJSON().");return e}async readBinary(t){return this.readJSON(await this.binaryToJSON(re.assertView(t)))}async writeJSON(t,e={}){if(e.format==="GLB"&&t.getRoot().listBuffers().length>1)throw new Error("GLB must have 0\u20131 buffers.");return Gm.write(t,{format:e.format||"GLTF",basename:e.basename||"",logger:this._logger,vertexLayout:this._vertexLayout,dependencies:{...this._dependencies},extensions:Array.from(this._extensions)})}async writeBinary(t){let{json:e,resources:s}=await this.writeJSON(t,{format:"GLB"}),r=new Uint32Array([1179937895,2,12]),a=JSON.stringify(e),n=re.pad(re.encodeText(a),32),i=re.toView(new Uint32Array([n.byteLength,1313821514])),o=re.concat([i,n]);r[r.length-1]+=o.byteLength;let c=Object.values(s)[0];if(!c||!c.byteLength)return re.concat([re.toView(r),o]);let l=re.pad(c,0),d=re.toView(new Uint32Array([l.byteLength,5130562])),f=re.concat([d,l]);return r[r.length-1]+=f.byteLength,re.concat([re.toView(r),o,f])}async _readResourcesExternal(t,e){let s=t.json.images||[],r=t.json.buffers||[],a=[...s,...r].map(async n=>{let i=n.uri;if(!i||i.match(/data:/))return Promise.resolve();try{t.resources[i]=await this.readURI(this.resolve(e,i),"view"),this.lastReadBytes+=t.resources[i].byteLength}catch(o){if(!this._strictResources&&s.includes(n))this._logger.warn(`Failed to load image URI, "${i}". ${o}`),t.resources[i]=null;else throw o}});await Promise.all(a)}_readResourcesInternal(t){function e(s){if(s.uri){if(s.uri in t.resources){re.assertView(t.resources[s.uri]);return}if(s.uri.match(/data:/)){let r=`__${Tm()}.${Is.extension(s.uri)}`;t.resources[r]=re.createBufferFromDataURI(s.uri),s.uri=r}}}(t.json.images||[]).forEach(s=>{if(s.bufferView===void 0&&s.uri===void 0)throw new Error("Missing resource URI or buffer view.");e(s)}),(t.json.buffers||[]).forEach(e)}_copyJSON(t){let{images:e,buffers:s}=t.json;return t={json:{...t.json},resources:{...t.resources}},e&&(t.json.images=e.map(r=>({...r}))),s&&(t.json.buffers=s.map(r=>({...r}))),t}_binaryToJSON(t){if(!Ul(t))throw new Error("Invalid glTF 2.0 binary.");let e=new Uint32Array(t.buffer,t.byteOffset+12,2);if(e[1]!==1313821514)throw new Error("Missing required GLB JSON chunk.");let s=20,r=e[0],a=re.decodeText(re.toView(t,s,r)),n=JSON.parse(a),i=s+r;if(t.byteLength<=i)return{json:n,resources:{}};let o=new Uint32Array(t.buffer,t.byteOffset+i,2);if(o[1]!==5130562)return{json:n,resources:{}};let c=o[0],l=re.toView(t,i+8,c);return{json:n,resources:{[Dt]:l}}}};function Hm(t,e){return e.uri!==void 0&&!(e.uri in t.resources)}function qm(t,e){return e.uri!==void 0&&!(e.uri in t.resources)&&e.bufferView===void 0}function Ul(t){if(t.byteLength<3*Uint32Array.BYTES_PER_ELEMENT)return!1;let e=new Uint32Array(t.buffer,t.byteOffset,3);return e[0]===1179937895&&e[1]===2}var id=class extends Vm{_fetchConfig;constructor(t=Ri.DEFAULT_INIT){super(),this._fetchConfig=t}async readURI(t,e){let s=await fetch(t,this._fetchConfig);switch(e){case"view":return new Uint8Array(await s.arrayBuffer());case"text":return s.text()}}resolve(t,e){return Ri.resolve(t,e)}dirname(t){return Ri.dirname(t)}};function Wm(){return{vkFormat:0,typeSize:1,pixelWidth:0,pixelHeight:0,pixelDepth:0,layerCount:0,faceCount:1,levelCount:0,supercompressionScheme:0,levels:[],dataFormatDescriptor:[{vendorId:0,descriptorType:0,versionNumber:2,colorModel:0,colorPrimaries:1,transferFunction:2,flags:0,texelBlockDimension:[0,0,0,0],bytesPlane:[0,0,0,0,0,0,0,0],samples:[]}],keyValue:{},globalData:null}}var bs=class{constructor(e,s,r,a){this._dataView=void 0,this._littleEndian=void 0,this._offset=void 0,this._dataView=new DataView(e.buffer,e.byteOffset+s,r),this._littleEndian=a,this._offset=0}_nextUint8(){let e=this._dataView.getUint8(this._offset);return this._offset+=1,e}_nextUint16(){let e=this._dataView.getUint16(this._offset,this._littleEndian);return this._offset+=2,e}_nextUint32(){let e=this._dataView.getUint32(this._offset,this._littleEndian);return this._offset+=4,e}_nextUint64(){let e=this._dataView.getUint32(this._offset,this._littleEndian),s=this._dataView.getUint32(this._offset+4,this._littleEndian),r=e+2**32*s;return this._offset+=8,r}_nextInt32(){let e=this._dataView.getInt32(this._offset,this._littleEndian);return this._offset+=4,e}_nextUint8Array(e){let s=new Uint8Array(this._dataView.buffer,this._dataView.byteOffset+this._offset,e);return this._offset+=e,s}_skip(e){return this._offset+=e,this}_scan(e,s=0){let r=this._offset,a=0;for(;this._dataView.getUint8(this._offset)!==s&&a<e;)a++,this._offset++;return a<e&&this._offset++,new Uint8Array(this._dataView.buffer,this._dataView.byteOffset+r,a)}};var qE=new Uint8Array([0]),Xe=[171,75,84,88,32,50,48,187,13,10,26,10];function od(t){return new TextDecoder().decode(t)}function _a(t){let e=new Uint8Array(t.buffer,t.byteOffset,Xe.length);if(e[0]!==Xe[0]||e[1]!==Xe[1]||e[2]!==Xe[2]||e[3]!==Xe[3]||e[4]!==Xe[4]||e[5]!==Xe[5]||e[6]!==Xe[6]||e[7]!==Xe[7]||e[8]!==Xe[8]||e[9]!==Xe[9]||e[10]!==Xe[10]||e[11]!==Xe[11])throw new Error("Missing KTX 2.0 identifier.");let s=Wm(),r=17*Uint32Array.BYTES_PER_ELEMENT,a=new bs(t,Xe.length,r,!0);s.vkFormat=a._nextUint32(),s.typeSize=a._nextUint32(),s.pixelWidth=a._nextUint32(),s.pixelHeight=a._nextUint32(),s.pixelDepth=a._nextUint32(),s.layerCount=a._nextUint32(),s.faceCount=a._nextUint32(),s.levelCount=a._nextUint32(),s.supercompressionScheme=a._nextUint32();let n=a._nextUint32(),i=a._nextUint32(),o=a._nextUint32(),c=a._nextUint32(),l=a._nextUint64(),d=a._nextUint64(),f=Math.max(s.levelCount,1)*3*8,b=new bs(t,Xe.length+r,f,!0);for(let L=0,G=Math.max(s.levelCount,1);L<G;L++)s.levels.push({levelData:new Uint8Array(t.buffer,t.byteOffset+b._nextUint64(),b._nextUint64()),uncompressedByteLength:b._nextUint64()});let m=new bs(t,n,i,!0);m._skip(4);let p=m._nextUint16(),u=m._nextUint16(),g=m._nextUint16(),h=m._nextUint16(),y=m._nextUint8(),w=m._nextUint8(),v=m._nextUint8(),x=m._nextUint8(),T=[m._nextUint8(),m._nextUint8(),m._nextUint8(),m._nextUint8()],E=[m._nextUint8(),m._nextUint8(),m._nextUint8(),m._nextUint8(),m._nextUint8(),m._nextUint8(),m._nextUint8(),m._nextUint8()],N={vendorId:p,descriptorType:u,versionNumber:g,colorModel:y,colorPrimaries:w,transferFunction:v,flags:x,texelBlockDimension:T,bytesPlane:E,samples:[]},C=(h/4-6)/4;for(let L=0;L<C;L++){let G={bitOffset:m._nextUint16(),bitLength:m._nextUint8(),channelType:m._nextUint8(),samplePosition:[m._nextUint8(),m._nextUint8(),m._nextUint8(),m._nextUint8()],sampleLower:Number.NEGATIVE_INFINITY,sampleUpper:Number.POSITIVE_INFINITY};G.channelType&64?(G.sampleLower=m._nextInt32(),G.sampleUpper=m._nextInt32()):(G.sampleLower=m._nextUint32(),G.sampleUpper=m._nextUint32()),N.samples[L]=G}s.dataFormatDescriptor.length=0,s.dataFormatDescriptor.push(N);let _=new bs(t,o,c,!0);for(;_._offset<c;){let L=_._nextUint32(),G=_._scan(L),ee=od(G);if(s.keyValue[ee]=_._nextUint8Array(L-G.byteLength-1),ee.match(/^ktx/i)){let ue=od(s.keyValue[ee]);s.keyValue[ee]=ue.substring(0,ue.lastIndexOf("\0"))}let oe=L%4?4-L%4:0;_._skip(oe)}if(d<=0)return s;let P=new bs(t,l,d,!0),O=P._nextUint16(),F=P._nextUint16(),D=P._nextUint32(),$=P._nextUint32(),q=P._nextUint32(),Q=P._nextUint32(),te=[];for(let L=0,G=Math.max(s.levelCount,1);L<G;L++)te.push({imageFlags:P._nextUint32(),rgbSliceByteOffset:P._nextUint32(),rgbSliceByteLength:P._nextUint32(),alphaSliceByteOffset:P._nextUint32(),alphaSliceByteLength:P._nextUint32()});let X=l+P._offset,V=X+D,ae=V+$,Me=ae+q,we=new Uint8Array(t.buffer,t.byteOffset+X,D),qe=new Uint8Array(t.buffer,t.byteOffset+V,$),Ce=new Uint8Array(t.buffer,t.byteOffset+ae,q),B=new Uint8Array(t.buffer,t.byteOffset+Me,Q);return s.globalData={endpointCount:O,selectorCount:F,imageDescs:te,endpointsData:we,selectorsData:qe,tablesData:Ce,extendedData:B},s}var zt="EXT_mesh_gpu_instancing",Et="EXT_mesh_features",Ye="EXT_meshopt_compression",se="EXT_structural_metadata",Ia="EXT_texture_webp",Ra="EXT_texture_avif",Zm="KHR_accessor_float16",ey="KHR_accessor_float64",Te="KHR_draco_mesh_compression",St="KHR_lights_punctual",Gt="KHR_materials_anisotropy",Kt="KHR_materials_clearcoat",Vt="KHR_materials_diffuse_transmission",Ht="KHR_materials_dispersion",qt="KHR_materials_emissive_strength",Wt="KHR_materials_ior",Xt="KHR_materials_iridescence",$t="KHR_materials_pbrSpecularGlossiness",Yt="KHR_materials_sheen",Jt="KHR_materials_specular",Qt="KHR_materials_transmission",Rs="KHR_materials_unlit",Zt="KHR_materials_volume",tt="KHR_materials_variants",cd="KHR_mesh_primitive_restart",ld="KHR_mesh_quantization",es="KHR_node_visibility",Na="KHR_texture_basisu",ts="KHR_texture_transform",ut="KHR_xmp_json_ld",ty=class extends ne{static EXTENSION_NAME=Et;init(){this.extensionName=Et,this.propertyType="FeatureID",this.parentTypes=["Features"]}getDefaults(){return Object.assign(super.getDefaults(),{nullFeatureId:null,label:"",attribute:null,texture:null,propertyTable:null})}getFeatureCount(){return this.get("featureCount")}setFeatureCount(t){return this.set("featureCount",t)}getNullFeatureID(){return this.get("nullFeatureId")}setNullFeatureID(t){return this.set("nullFeatureId",t)}getLabel(){return this.get("label")}setLabel(t){return this.set("label",t)}getAttribute(){return this.get("attribute")}setAttribute(t){return this.set("attribute",t)}getTexture(){return this.getRef("texture")}setTexture(t){return this.setRef("texture",t)}getPropertyTable(){return this.getRef("propertyTable")}setPropertyTable(t){return this.setRef("propertyTable",t)}},sy=class extends ne{static EXTENSION_NAME=Et;init(){this.extensionName=Et,this.propertyType="FeatureIDTexture",this.parentTypes=["FeatureID"]}getDefaults(){let t=new xe(this.graph,"textureInfo");return t.setMinFilter(xe.MagFilter.NEAREST),t.setMagFilter(xe.MagFilter.NEAREST),Object.assign(super.getDefaults(),{channels:[0],texture:null,textureInfo:t})}getChannels(){return this.get("channels")}setChannels(t){return this.set("channels",t)}getTexture(){return this.getRef("texture")}setTexture(t){return this.setRef("texture",t)}getTextureInfo(){return this.getRef("texture")?this.getRef("textureInfo"):null}},ry=class extends ne{static EXTENSION_NAME=Et;init(){this.extensionName=Et,this.propertyType="Features",this.parentTypes=[U.PRIMITIVE]}getDefaults(){return Object.assign(super.getDefaults(),{featureIds:new me([])})}listFeatureIDs(){return this.listRefs("featureIds")}addFeatureID(t){return this.addRef("featureIds",t)}removeFeatureID(t){return this.removeRef("featureIds",t)}},lr=Et,Ki=class extends be{extensionName=Et;static EXTENSION_NAME=Et;createFeatures(){return new ry(this.document.getGraph())}createFeatureID(){return new ty(this.document.getGraph())}createFeatureIDTexture(){return new sy(this.document.getGraph())}read(t){return(t.jsonDoc.json.meshes||[]).forEach((e,s)=>{(e.primitives||[]).forEach((r,a)=>{this._readPrimitive(t,s,r,a)})}),this}_readPrimitive(t,e,s,r){if(!s.extensions||!s.extensions[lr])return;let a=this.createFeatures(),n=s.extensions[lr];for(let i of n.featureIds){let o=ay(this.document,this,t,i);a.addFeatureID(o)}t.meshes[e].listPrimitives()[r].setExtension(lr,a)}write(t){let e=t.jsonDoc.json.meshes;if(!e)return this;for(let s of this.document.getRoot().listMeshes()){let r=e[t.meshIndexMap.get(s)];s.listPrimitives().forEach((a,n)=>{let i=r.primitives[n];this._writePrimitive(t,a,i)})}return this}_writePrimitive(t,e,s){let r=e.getExtension(lr);if(!r)return;let a={featureIds:[]};r.listFeatureIDs().forEach(n=>{a.featureIds.push(iy(this.document,t,n))}),s.extensions=s.extensions||{},s.extensions[lr]=a}};function ay(t,e,s,r){let a=e.createFeatureID().setFeatureCount(r.featureCount);r.nullFeatureId!==void 0&&a.setNullFeatureID(r.nullFeatureId),r.label!==void 0&&a.setLabel(r.label),r.attribute!==void 0&&a.setAttribute(r.attribute);let n=r.texture;if(n!==void 0){let i=ny(e,s,n);a.setTexture(i)}if(r.propertyTable!==void 0){let i=t.getRoot().getExtension(se).listPropertyTables();a.setPropertyTable(i[r.propertyTable])}return a}function ny(t,e,s){let r=t.createFeatureIDTexture(),{json:a}=e.jsonDoc;if(s.channels&&r.setChannels(s.channels),s.index!==void 0){let n=a.textures[s.index].source;r.setTexture(e.textures[n]),e.setTextureInfo(r.getTextureInfo(),s)}return r}function iy(t,e,s){let r=t.getRoot(),a={featureCount:s.getFeatureCount()};if(s.getNullFeatureID()!=null&&(a.nullFeatureId=s.getNullFeatureID()),s.getLabel()&&(a.label=s.getLabel()),s.getAttribute()!=null&&(a.attribute=s.getAttribute()),s.getTexture()){let n=s.getTexture(),i=n.getTexture(),o=n.getTextureInfo();a.texture=e.createTextureInfoDef(i,o);let c=n.getChannels();Se.eq(c,[0])||(a.texture.channels=c)}if(s.getPropertyTable()){let n=r.getExtension(se),i=s.getPropertyTable();a.propertyTable=n.listPropertyTables().indexOf(i)}return a}var Ui="INSTANCE_ATTRIBUTE",oy=class extends ne{static EXTENSION_NAME=zt;init(){this.extensionName=zt,this.propertyType="InstancedMesh",this.parentTypes=[U.NODE]}getDefaults(){return Object.assign(super.getDefaults(),{attributes:new Ie})}getAttribute(t){return this.getRefMap("attributes",t)}setAttribute(t,e){return this.setRefMap("attributes",t,e,{usage:Ui})}listAttributes(){return this.listRefMapValues("attributes")}listSemantics(){return this.listRefMapKeys("attributes")}},cy=class extends be{static EXTENSION_NAME=zt;extensionName=zt;prewriteTypes=[U.ACCESSOR];createInstancedMesh(){return new oy(this.document.getGraph())}read(t){return(t.jsonDoc.json.nodes||[]).forEach((e,s)=>{if(!e.extensions||!e.extensions.EXT_mesh_gpu_instancing)return;let r=e.extensions[zt],a=this.createInstancedMesh();for(let n in r.attributes)a.setAttribute(n,t.accessors[r.attributes[n]]);t.nodes[s].setExtension(zt,a)}),this}prewrite(t){t.accessorUsageGroupedByParent.add(Ui);for(let e of this.properties)for(let s of e.listAttributes())t.addAccessorToUsageGroup(s,Ui);return this}write(t){let e=t.jsonDoc;return this.document.getRoot().listNodes().forEach(s=>{let r=s.getExtension(zt);if(r){let a=t.nodeIndexMap.get(s),n=e.json.nodes[a],i={attributes:{}};r.listSemantics().forEach(o=>{let c=r.getAttribute(o);i.attributes[o]=t.accessorIndexMap.get(c)}),n.extensions=n.extensions||{},n.extensions[zt]=i}}),this}},ly=(function(t){return t.QUANTIZE="quantize",t.FILTER="filter",t})({});function dy(t){return!t.extensions||!t.extensions.EXT_meshopt_compression?!1:!!t.extensions[Ye].fallback}var{BYTE:uy,SHORT:dd,FLOAT:fy}=Z.ComponentType,{encodeNormalizedInt:ud,decodeNormalizedInt:zi}=Se;function hy(t,e,s,r){let{filter:a,bits:n}=r,i={array:t.getArray(),byteStride:t.getElementSize()*t.getComponentSize(),componentType:t.getComponentType(),normalized:t.getNormalized()};if(s!=="ATTRIBUTES")return i;if(a!=="NONE"){let o=t.getNormalized()?py(t):new Float32Array(i.array);switch(a){case"EXPONENTIAL":i.byteStride=t.getElementSize()*4,i.componentType=fy,i.normalized=!1,i.array=e.encodeFilterExp(o,t.getCount(),i.byteStride,n);break;case"OCTAHEDRAL":i.byteStride=n>8?8:4,i.componentType=n>8?dd:uy,i.normalized=!0,o=t.getElementSize()===3?gy(o):o,i.array=e.encodeFilterOct(o,t.getCount(),i.byteStride,n);break;case"QUATERNION":i.byteStride=8,i.componentType=dd,i.normalized=!0,i.array=e.encodeFilterQuat(o,t.getCount(),i.byteStride,n);break;default:throw new Error("Invalid filter.")}i.min=t.getMin([]),i.max=t.getMax([]),t.getNormalized()&&(i.min=i.min.map(c=>zi(c,t.getComponentType())),i.max=i.max.map(c=>zi(c,t.getComponentType()))),i.normalized&&(i.min=i.min.map(c=>ud(c,i.componentType)),i.max=i.max.map(c=>ud(c,i.componentType)))}else i.byteStride%4&&(i.array=by(i.array,t.getElementSize()),i.byteStride=i.array.byteLength/t.getCount());return i}function py(t){let e=t.getComponentType(),s=t.getArray(),r=new Float32Array(s.length);for(let a=0;a<s.length;a++)r[a]=zi(s[a],e);return r}function by(t,e){let s=re.padNumber(t.BYTES_PER_ELEMENT*e)/t.BYTES_PER_ELEMENT,r=t.length/e,a=new t.constructor(r*s);for(let n=0;n*e<t.length;n++)for(let i=0;i<e;i++)a[n*s+i]=t[n*e+i];return a}function gy(t){let e=new Float32Array(t.length*4/3);for(let s=0,r=t.length/3;s<r;s++)e[s*4]=t[s*3],e[s*4+1]=t[s*3+1],e[s*4+2]=t[s*3+2];return e}function my(t,e){return e===jt.BufferViewUsage.ELEMENT_ARRAY_BUFFER?t.listParents().some(s=>s instanceof cr&&s.getMode()===cr.Mode.TRIANGLES)?"TRIANGLES":"INDICES":"ATTRIBUTES"}function yy(t,e){let s=e.getGraph().listParentEdges(t).filter(r=>!(r.getParent()instanceof Li));for(let r of s){let a=r.getName(),n=r.getAttributes().key||"",i=r.getParent().propertyType===U.PRIMITIVE_TARGET;if(a==="indices")return{filter:"NONE"};if(a==="attributes"){if(n==="POSITION")return{filter:"NONE"};if(n==="TEXCOORD_0")return{filter:"NONE"};if(n.startsWith("JOINTS_"))return{filter:"NONE"};if(n.startsWith("WEIGHTS_"))return{filter:"NONE"};if(n==="NORMAL"||n==="TANGENT")return i?{filter:"NONE"}:{filter:"OCTAHEDRAL",bits:8}}if(a==="output"){let o=_d(t);return o==="rotation"?{filter:"QUATERNION",bits:16}:o==="translation"?{filter:"EXPONENTIAL",bits:12}:o==="scale"?{filter:"EXPONENTIAL",bits:12}:{filter:"NONE"}}if(a==="input")return{filter:"NONE"};if(a==="inverseBindMatrices")return{filter:"NONE"}}return{filter:"NONE"}}function _d(t){for(let e of t.listParents())if(e instanceof Ta){for(let s of e.listParents())if(s instanceof Fi)return s.getTargetPath()}return null}var fd={method:"quantize"},Vi=class extends be{extensionName=Ye;prereadTypes=[U.BUFFER,U.PRIMITIVE];prewriteTypes=[U.BUFFER,U.ACCESSOR];readDependencies=["meshopt.decoder"];writeDependencies=["meshopt.encoder"];static EXTENSION_NAME=Ye;static EncoderMethod=ly;_decoder=null;_decoderFallbackBufferMap=new Map;_encoder=null;_encoderOptions=fd;_encoderFallbackBuffer=null;_encoderBufferViews={};_encoderBufferViewData={};_encoderBufferViewAccessors={};install(t,e){return t==="meshopt.decoder"&&(this._decoder=e),t==="meshopt.encoder"&&(this._encoder=e),this}setEncoderOptions(t){return this._encoderOptions={...fd,...t},this}preread(t,e){if(!this._decoder){if(!this.isRequired())return this;throw new Error(`[${Ye}] Please install extension dependency, "meshopt.decoder".`)}if(!this._decoder.supported){if(!this.isRequired())return this;throw new Error(`[${Ye}]: Missing WASM support.`)}return e===U.BUFFER?this._prereadBuffers(t):e===U.PRIMITIVE&&this._prereadPrimitives(t),this}_prereadBuffers(t){let e=t.jsonDoc;(e.json.bufferViews||[]).forEach((s,r)=>{if(!s.extensions||!s.extensions.EXT_meshopt_compression)return;let a=s.extensions[Ye],n=a.byteOffset||0,i=a.byteLength||0,o=a.count,c=a.byteStride,l=new Uint8Array(o*c),d=e.json.buffers[a.buffer],f=d.uri?e.resources[d.uri]:e.resources[Dt],b=re.toView(f,n,i);this._decoder.decodeGltfBuffer(l,o,c,b,a.mode,a.filter),t.bufferViews[r]=l})}_prereadPrimitives(t){let e=t.jsonDoc;(e.json.bufferViews||[]).forEach(s=>{if(!s.extensions||!s.extensions.EXT_meshopt_compression)return;let r=s.extensions[Ye],a=t.buffers[r.buffer],n=t.buffers[s.buffer],i=e.json.buffers[s.buffer];dy(i)&&this._decoderFallbackBufferMap.set(n,a)})}read(t){if(!this.isRequired())return this;for(let[e,s]of this._decoderFallbackBufferMap){for(let r of e.listParents())r instanceof Z&&r.swap(e,s);e.dispose()}return this}prewrite(t,e){return e===U.ACCESSOR?this._prewriteAccessors(t):e===U.BUFFER&&this._prewriteBuffers(t),this}_prewriteAccessors(t){let e=t.jsonDoc.json,s=this._encoder,r=this._encoderOptions,a=this.document.getGraph(),n=this.document.createBuffer(),i=this.document.getRoot().listBuffers().indexOf(n),o=1,c=new Map,l=d=>{for(let f of a.listParents(d)){if(f.propertyType===U.ROOT)continue;let b=c.get(d);return b===void 0&&c.set(d,b=o++),b}return-1};this._encoderFallbackBuffer=n,this._encoderBufferViews={},this._encoderBufferViewData={},this._encoderBufferViewAccessors={};for(let d of this.document.getRoot().listAccessors()){if(_d(d)==="weights"||d.getSparse())continue;let f=t.getAccessorUsage(d),b=t.accessorUsageGroupedByParent.has(f)?l(d):null,m=my(d,f),p=r.method==="filter"?yy(d,this.document):{filter:"NONE"},u=hy(d,s,m,p),{array:g,byteStride:h}=u,y=d.getBuffer();if(!y)throw new Error(`${Ye}: Missing buffer for accessor.`);let w=this.document.getRoot().listBuffers().indexOf(y),v=[f,b,m,p.filter,h,w].join(":"),x=this._encoderBufferViews[v],T=this._encoderBufferViewData[v],E=this._encoderBufferViewAccessors[v];(!x||!T)&&(E=this._encoderBufferViewAccessors[v]=[],T=this._encoderBufferViewData[v]=[],x=this._encoderBufferViews[v]={buffer:i,target:jt.USAGE_TO_TARGET[f],byteOffset:0,byteLength:0,byteStride:f===jt.BufferViewUsage.ARRAY_BUFFER?h:void 0,extensions:{[Ye]:{buffer:w,byteOffset:0,byteLength:0,mode:m,filter:p.filter!=="NONE"?p.filter:void 0,byteStride:h,count:0}}});let A=t.createAccessorDef(d);A.componentType=u.componentType,A.normalized=u.normalized,A.byteOffset=x.byteLength,A.min&&u.min&&(A.min=u.min),A.max&&u.max&&(A.max=u.max),t.accessorIndexMap.set(d,e.accessors.length),e.accessors.push(A),E.push(A),T.push(new Uint8Array(g.buffer,g.byteOffset,g.byteLength)),x.byteLength+=g.byteLength,x.extensions.EXT_meshopt_compression.count+=d.getCount()}}_prewriteBuffers(t){let e=this._encoder;for(let s in this._encoderBufferViews){let r=this._encoderBufferViews[s],a=this._encoderBufferViewData[s],n=this.document.getRoot().listBuffers()[r.extensions[Ye].buffer],i=t.otherBufferViews.get(n)||[],{count:o,byteStride:c,mode:l}=r.extensions[Ye],d=re.concat(a),f=e.encodeGltfBuffer(d,o,c,l),b=re.pad(f);r.extensions[Ye].byteLength=f.byteLength,a.length=0,a.push(b),i.push(b),t.otherBufferViews.set(n,i)}}write(t){let e=0;for(let n in this._encoderBufferViews){let i=this._encoderBufferViews[n],o=this._encoderBufferViewData[n][0],c=t.otherBufferViewsIndexMap.get(o),l=this._encoderBufferViewAccessors[n];for(let m of l)m.bufferView=c;let d=t.jsonDoc.json.bufferViews[c],f=d.byteOffset||0;Object.assign(d,i),d.byteOffset=e;let b=d.extensions[Ye];b.byteOffset=f,e+=re.padNumber(i.byteLength)}let s=this._encoderFallbackBuffer,r=t.bufferIndexMap.get(s),a=t.jsonDoc.json.buffers[r];return a.byteLength=e,a.extensions={[Ye]:{fallback:!0}},s.dispose(),this}},wy=class extends ne{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="StructuralMetadata",this.parentTypes=[U.ROOT]}getDefaults(){return Object.assign(super.getDefaults(),{schema:null,schemaUri:"",propertyTables:new je,propertyTextures:new je,propertyAttributes:new je})}getSchema(){return this.getRef("schema")}setSchema(t){return this.setRef("schema",t)}getSchemaUri(){return this.get("schemaUri")}setSchemaUri(t){return this.set("schemaUri",t)}listPropertyTables(){return this.listRefs("propertyTables")}addPropertyTable(t){return this.addRef("propertyTables",t)}removePropertyTable(t){return this.removeRef("propertyTables",t)}listPropertyTextures(){return this.listRefs("propertyTextures")}addPropertyTexture(t){return this.addRef("propertyTextures",t)}removePropertyTexture(t){return this.removeRef("propertyTextures",t)}listPropertyAttributes(){return this.listRefs("propertyAttributes")}addPropertyAttribute(t){return this.addRef("propertyAttributes",t)}removePropertyAttribute(t){return this.removeRef("propertyAttributes",t)}},vy=class extends ne{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="Schema",this.parentTypes=["StructuralMetadata"]}getDefaults(){return Object.assign(super.getDefaults(),{description:"",version:"",classes:new Ie,enums:new Ie})}getId(){return this.get("id")}setId(t){return this.set("id",t)}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}getVersion(){return this.get("version")}setVersion(t){return this.set("version",t)}setClass(t,e){return this.setRefMap("classes",t,e)}getClass(t){return this.getRefMap("classes",t)}listClassKeys(){return this.listRefMapKeys("classes")}listClassValues(){return this.listRefMapValues("classes")}setEnum(t,e){return this.setRefMap("enums",t,e)}getEnum(t){return this.getRefMap("enums",t)}listEnumKeys(){return this.listRefMapKeys("enums")}listEnumValues(){return this.listRefMapValues("enums")}},xy=class extends ne{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="Class",this.parentTypes=["Schema"]}getDefaults(){return Object.assign(super.getDefaults(),{description:"",properties:new Ie})}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}setProperty(t,e){return this.setRefMap("properties",t,e)}getProperty(t){return this.getRefMap("properties",t)}listPropertyKeys(){return this.listRefMapKeys("properties")}listPropertyValues(){return this.listRefMapValues("properties")}},ky=class extends ne{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="ClassProperty",this.parentTypes=["Class"]}getDefaults(){return Object.assign(super.getDefaults(),{description:"",componentType:null,enumType:null,array:null,count:null,normalized:null,offset:null,scale:null,max:null,min:null,required:null,noData:null,default:null})}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}getType(){return this.get("type")}setType(t){return this.set("type",t)}getComponentType(){return this.get("componentType")}setComponentType(t){return this.set("componentType",t)}getEnumType(){return this.get("enumType")}setEnumType(t){return this.set("enumType",t)}getArray(){return this.get("array")}setArray(t){return this.set("array",t)}getCount(){return this.get("count")}setCount(t){return this.set("count",t)}getNormalized(){return this.get("normalized")}setNormalized(t){return this.set("normalized",t)}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getMax(){return this.get("max")}setMax(t){return this.set("max",t)}getMin(){return this.get("min")}setMin(t){return this.set("min",t)}getRequired(){return this.get("required")}setRequired(t){return this.set("required",t)}getNoData(){return this.get("noData")}setNoData(t){return this.set("noData",t)}getDefault(){return this.get("default")}setDefault(t){return this.set("default",t)}},My=class extends ne{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="Enum",this.parentTypes=["Schema"]}getDefaults(){return Object.assign(super.getDefaults(),{description:"",valueType:"UINT16",values:new je})}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}getValueType(){return this.get("valueType")}setValueType(t){return this.set("valueType",t)}listValues(){return this.listRefs("values")}addEnumValue(t){return this.addRef("values",t)}removeEnumValue(t){return this.removeRef("values",t)}},Sy=class extends ne{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="EnumValue",this.parentTypes=["Enum"]}getDefaults(){return Object.assign(super.getDefaults(),{description:null})}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}getValue(){return this.get("value")}setValue(t){return this.set("value",t)}},Ey=class extends ne{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="PropertyTable",this.parentTypes=["StructuralMetadata"]}getDefaults(){return Object.assign(super.getDefaults(),{properties:new Ie})}getClass(){return this.get("class")}setClass(t){return this.set("class",t)}getCount(){return this.get("count")}setCount(t){return this.set("count",t)}setProperty(t,e){return this.setRefMap("properties",t,e)}getProperty(t){return this.getRefMap("properties",t)}listPropertyKeys(){return this.listRefMapKeys("properties")}listPropertyValues(){return this.listRefMapValues("properties")}},Ty=class extends ne{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="PropertyTableProperty",this.parentTypes=["PropertyTable"]}getDefaults(){return Object.assign(super.getDefaults(),{arrayOffsets:null,stringOffsets:null,arrayOffsetType:null,stringOffsetType:null,offset:null,scale:null,max:null,min:null})}getValues(){return this.get("values")}setValues(t){return this.set("values",t)}getArrayOffsets(){return this.get("arrayOffsets")}setArrayOffsets(t){return this.set("arrayOffsets",t)}getStringOffsets(){return this.get("stringOffsets")}setStringOffsets(t){return this.set("stringOffsets",t)}getArrayOffsetType(){return this.get("arrayOffsetType")}setArrayOffsetType(t){return this.set("arrayOffsetType",t)}getStringOffsetType(){return this.get("stringOffsetType")}setStringOffsetType(t){return this.set("stringOffsetType",t)}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getMax(){return this.get("max")}setMax(t){return this.set("max",t)}getMin(){return this.get("min")}setMin(t){return this.set("min",t)}},Ay=class extends ne{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="PropertyTexture",this.parentTypes=["StructuralMetadata"]}getDefaults(){return Object.assign(super.getDefaults(),{properties:new Ie})}getClass(){return this.get("class")}setClass(t){return this.set("class",t)}setProperty(t,e){return this.setRefMap("properties",t,e)}getProperty(t){return this.getRefMap("properties",t)}listPropertyKeys(){return this.listRefMapKeys("properties")}listPropertyValues(){return this.listRefMapValues("properties")}},_y=class extends ne{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="PropertyTextureProperty",this.parentTypes=["PropertyTexture"]}getDefaults(){let t=new xe(this.graph,"textureInfo");return t.setMinFilter(xe.MagFilter.NEAREST),t.setMagFilter(xe.MagFilter.NEAREST),Object.assign(super.getDefaults(),{channels:[0],texture:null,textureInfo:t,offset:null,scale:null,max:null,min:null})}getChannels(){return this.get("channels")}setChannels(t){return this.set("channels",t)}getTexture(){return this.getRef("texture")}setTexture(t){return this.setRef("texture",t)}getTextureInfo(){return this.getRef("texture")?this.getRef("textureInfo"):null}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getMax(){return this.get("max")}setMax(t){return this.set("max",t)}getMin(){return this.get("min")}setMin(t){return this.set("min",t)}},Iy=class extends ne{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="PropertyAttribute",this.parentTypes=["StructuralMetadata"]}getDefaults(){return Object.assign(super.getDefaults(),{properties:new Ie})}getClass(){return this.get("class")}setClass(t){return this.set("class",t)}setProperty(t,e){return this.setRefMap("properties",t,e)}getProperty(t){return this.getRefMap("properties",t)}listPropertyKeys(){return this.listRefMapKeys("properties")}listPropertyValues(){return this.listRefMapValues("properties")}},Ry=class extends ne{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="PropertyAttributeProperty",this.parentTypes=["PropertyAttribute"]}getDefaults(){return Object.assign(super.getDefaults(),{offset:null,scale:null,max:null,min:null})}getAttribute(){return this.get("attribute")}setAttribute(t){return this.set("attribute",t)}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getMax(){return this.get("max")}setMax(t){return this.set("max",t)}getMin(){return this.get("min")}setMin(t){return this.set("min",t)}},Ny=class extends ne{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="NodeStructuralMetadata",this.parentTypes=[U.NODE]}getDefaults(){return Object.assign(super.getDefaults(),{class:"",properties:{}})}getClass(){return this.get("class")}setClass(t){return this.set("class",t)}getProperties(){return this.get("properties")}setProperties(t){return this.set("properties",t)}},Cy=class extends ne{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="MeshPrimitiveStructuralMetadata",this.parentTypes=[U.PRIMITIVE]}getDefaults(){return Object.assign(super.getDefaults(),{propertyTextures:new je,propertyAttributes:new je})}listPropertyTextures(){return this.listRefs("propertyTextures")}addPropertyTexture(t){return this.addRef("propertyTextures",t)}removePropertyTexture(t){return this.removeRef("propertyTextures",t)}listPropertyAttributes(){return this.listRefs("propertyAttributes")}addPropertyAttribute(t){return this.addRef("propertyAttributes",t)}removePropertyAttribute(t){return this.removeRef("propertyAttributes",t)}},By=class extends be{extensionName=se;static EXTENSION_NAME=se;prewriteTypes=[U.BUFFER];prereadTypes=[U.SCENE];createStructuralMetadata(){return new wy(this.document.getGraph())}createSchema(){return new vy(this.document.getGraph())}createClass(){return new xy(this.document.getGraph())}createClassProperty(){return new ky(this.document.getGraph())}createEnum(){return new My(this.document.getGraph())}createEnumValue(){return new Sy(this.document.getGraph())}createPropertyTable(){return new Ey(this.document.getGraph())}createPropertyTableProperty(){return new Ty(this.document.getGraph())}createPropertyTexture(){return new Ay(this.document.getGraph())}createPropertyTextureProperty(){return new _y(this.document.getGraph())}createPropertyAttribute(){return new Iy(this.document.getGraph())}createPropertyAttributeProperty(){return new Ry(this.document.getGraph())}createNodeStructuralMetadata(){return new Ny(this.document.getGraph())}createMeshPrimitiveStructuralMetadata(){return new Cy(this.document.getGraph())}read(t){return this}preread(t){let e=this.document.getRoot(),{json:s}=t.jsonDoc,r=s.extensions[se],a=Oy(this,t,r);return e.setExtension(se,a),(s.meshes||[]).forEach((n,i)=>{let o=t.meshes[i].listPrimitives();(n.primitives||[]).forEach((c,l)=>{let d=o[l];this._readPrimitive(a,d,c)})}),(s.nodes||[]).forEach((n,i)=>{this._readNode(t.nodes[i],n)}),this}_readPrimitive(t,e,s){if(!s.extensions||!s.extensions.EXT_structural_metadata)return;let r=this.createMeshPrimitiveStructuralMetadata(),a=s.extensions[se],n=t.listPropertyTextures(),i=a.propertyTextures||[];for(let l of i){let d=n[l];r.addPropertyTexture(d)}let o=t.listPropertyAttributes(),c=a.propertyAttributes||[];for(let l of c){let d=o[l];r.addPropertyAttribute(d)}e.setExtension(se,r)}_readNode(t,e){if(!e.extensions||!e.extensions.EXT_structural_metadata)return;let s=e.extensions[se],r=this.createNodeStructuralMetadata().setClass(s.class).setProperties(s.properties);t.setExtension(se,r)}write(t){let e=this.document.getRoot(),s=e.getExtension(se);if(!s)return this;let r=t.jsonDoc.json,a=qy(t,s);r.extensions=r.extensions||{},r.extensions[se]=a;let n=e.listMeshes(),i=r.meshes;if(i)for(let l of n){let d=i[t.meshIndexMap.get(l)];l.listPrimitives().forEach((f,b)=>{let m=d.primitives[b];this._writePrimitive(s,f,m)})}let o=e.listNodes(),c=r.nodes;if(c)for(let l of o){let d=t.nodeIndexMap.get(l);this._writeNode(l,c[d])}return this}_writePrimitive(t,e,s){let r=e.getExtension(se);if(!r)return;let a=t.listPropertyTextures(),n=t.listPropertyAttributes(),i,o,c=r.listPropertyTextures();if(c.length>0){i=[];for(let f of c){let b=a.indexOf(f);if(b>=0)i.push(b);else throw new Error(`${se}: Invalid property texture in mesh primitive`)}}let l=r.listPropertyAttributes();if(l.length>0){o=[];for(let f of l){let b=n.indexOf(f);if(b>=0)o.push(b);else throw new Error(`${se}: Invalid property attribute in mesh primitive`)}}let d={propertyTextures:i,propertyAttributes:o};s.extensions=s.extensions||{},s.extensions[se]=d}_writeNode(t,e){let s=t.getExtension("EXT_structural_metadata");s&&(e.extensions=e.extensions||{},e.extensions[se]={class:s.getClass(),properties:s.getProperties()})}prewrite(t,e){return e===U.BUFFER&&this._prewriteBuffers(t),this}_prewriteBuffers(t){let e=this.document,s=e.getRoot().getExtension(se);t.jsonDoc.json.bufferViews||=[];for(let r of s.listPropertyTables())for(let a of r.listPropertyValues()){let n=a0(e,t);n.push(a.getValues());let i=a.getArrayOffsets();i&&n.push(i);let o=a.getStringOffsets();o&&n.push(o)}}};function Oy(t,e,s){let r=t.createStructuralMetadata();if(s.schema!==void 0){let o=Py(t,s.schema);r.setSchema(o)}else if(s.schemaUri){let o=s.schemaUri;r.setSchemaUri(o)}let a=s.propertyTextures||[];for(let o of a){let c=Uy(t,e,o);r.addPropertyTexture(c)}let n=s.propertyTables||[];for(let o of n){let c=Gy(t,e,o);r.addPropertyTable(c)}let i=s.propertyAttributes||[];for(let o of i){let c=Vy(t,o);r.addPropertyAttribute(c)}return r}function Py(t,e){let s=t.createSchema().setId(e.id);e.name!==void 0&&s.setName(e.name),e.description!==void 0&&s.setDescription(e.description),e.version!==void 0&&s.setVersion(e.version);let r=e.classes||{};for(let n of Object.keys(r)){let i=r[n];s.setClass(n,Fy(t,i))}let a=e.enums||{};for(let n of Object.keys(a))s.setEnum(n,jy(t,a[n]));return s}function Fy(t,e){let s=t.createClass();e.name!==void 0&&s.setName(e.name),e.description!==void 0&&s.setDescription(e.description);let r=e.properties||{};for(let a of Object.keys(r)){let n=Ly(t,r[a]);s.setProperty(a,n)}return s}function Ly(t,e){let s=t.createClassProperty().setType(e.type);return e.name!==void 0&&s.setName(e.name),e.description!==void 0&&s.setDescription(e.description),e.componentType!==void 0&&s.setComponentType(e.componentType),e.enumType!==void 0&&s.setEnumType(e.enumType),e.array!==void 0&&s.setArray(e.array),e.count!==void 0&&s.setCount(e.count),e.normalized!==void 0&&s.setNormalized(e.normalized),e.offset!==void 0&&s.setOffset(e.offset),e.scale!==void 0&&s.setScale(e.scale),e.max!==void 0&&s.setMax(e.max),e.min!==void 0&&s.setMin(e.min),e.required!==void 0&&s.setRequired(e.required),e.noData!==void 0&&s.setNoData(e.noData),e.default!==void 0&&s.setDefault(e.default),s}function jy(t,e){let s=t.createEnum();e.name!==void 0&&s.setName(e.name),e.description!==void 0&&s.setDescription(e.description),e.valueType!==void 0&&s.setValueType(e.valueType);let r=e.values||{};for(let a of r)s.addEnumValue(Dy(t,a));return s}function Dy(t,e){let s=t.createEnumValue();return e.name!==void 0&&s.setName(e.name),e.description!==void 0&&s.setDescription(e.description),e.value!==void 0&&s.setValue(e.value),s}function Uy(t,e,s){let r=t.createPropertyTexture();r.setClass(s.class),s.name!==void 0&&r.setName(s.name);let a=s.properties||{};for(let n of Object.keys(a)){let i=zy(t,e,a[n]);r.setProperty(n,i)}return r}function zy(t,e,s){let r=t.createPropertyTextureProperty(),a=e.jsonDoc.json.textures||[];s.channels&&r.setChannels(s.channels);let n=a[s.index].source;if(n!==void 0){let i=e.textures[n];r.setTexture(i);let o=r.getTextureInfo();o&&e.setTextureInfo(o,s)}return s.offset!==void 0&&r.setOffset(s.offset),s.scale!==void 0&&r.setScale(s.scale),s.max!==void 0&&r.setMax(s.max),s.min!==void 0&&r.setMin(s.min),r}function Gy(t,e,s){let r=t.createPropertyTable().setClass(s.class).setCount(s.count);s.name!==void 0&&r.setName(s.name);let a=s.properties||{};for(let n of Object.keys(a)){let i=Ky(t,e,a[n]);r.setProperty(n,i)}return r}function Ky(t,e,s){let r=t.createPropertyTableProperty(),a=ji(e,s.values);if(r.setValues(a),s.arrayOffsets!==void 0){let n=ji(e,s.arrayOffsets);r.setArrayOffsets(n)}if(s.stringOffsets!==void 0){let n=ji(e,s.stringOffsets);r.setStringOffsets(n)}return s.arrayOffsetType!==void 0&&r.setArrayOffsetType(s.arrayOffsetType),s.stringOffsetType!==void 0&&r.setStringOffsetType(s.stringOffsetType),s.offset!==void 0&&r.setOffset(s.offset),s.scale!==void 0&&r.setScale(s.scale),s.max!==void 0&&r.setMax(s.max),s.min!==void 0&&r.setMin(s.min),r}function Vy(t,e){let s=t.createPropertyAttribute();s.setClass(e.class),e.name!==void 0&&s.setName(e.name);let r=e.properties||{};for(let a of Object.keys(r)){let n=Hy(t,r[a]);s.setProperty(a,n)}return s}function Hy(t,e){let s=t.createPropertyAttributeProperty();return s.setAttribute(e.attribute),e.offset!==void 0&&s.setOffset(e.offset),e.scale!==void 0&&s.setScale(e.scale),e.max!==void 0&&s.setMax(e.max),e.min!==void 0&&s.setMin(e.min),s}function qy(t,e){let s={},r=e.getSchema();r&&(s.schema=Wy(r));let a=e.getSchemaUri();a&&(s.schemaUri=a);let n=e.listPropertyTables();if(n.length>0){let c=[];for(let l of n){let d=Qy(t,l);c.push(d)}s.propertyTables=c}let i=e.listPropertyTextures();if(i.length>0){let c=[];for(let l of i){let d=s0(t,l);c.push(d)}s.propertyTextures=c}let o=e.listPropertyAttributes();if(o.length>0){let c=[];for(let l of o){let d=e0(l);c.push(d)}s.propertyAttributes=c}return s}function Wy(t){let e={id:t.getId()},s=t.listClassKeys();if(s.length>0){e.classes={};for(let a of s){let n=Xy(t.getClass(a));e.classes[a]=n}}let r=t.listEnumKeys();if(r.length>0){e.enums={};for(let a of r){let n=Yy(t.getEnum(a));e.enums[a]=n}}return t.getName()&&(e.name=t.getName()),t.getDescription()&&(e.description=t.getDescription()),t.getVersion()&&(e.version=t.getVersion()),e}function Xy(t){let e={},s=t.listPropertyKeys();if(s.length>0){e.properties={};for(let r of s){let a=t.getProperty(r);e.properties[r]=$y(a)}}return t.getName()&&(e.name=t.getName()),t.getDescription()&&(e.description=t.getDescription()),e}function $y(t){let e={type:t.getType()};return t.getArray()&&(e.array=t.getArray()),t.getNormalized()&&(e.normalized=t.getNormalized()),t.getRequired()&&(e.required=t.getRequired()),t.getName()&&(e.name=t.getName()),t.getDescription()&&(e.description=t.getDescription()),t.getComponentType()!=null&&(e.componentType=t.getComponentType()),t.getEnumType()!=null&&(e.enumType=t.getEnumType()),t.getCount()!=null&&(e.count=t.getCount()),t.getOffset()!=null&&(e.offset=t.getOffset()),t.getScale()!=null&&(e.scale=t.getScale()),t.getMax()!=null&&(e.max=t.getMax()),t.getMin()!=null&&(e.min=t.getMin()),t.getNoData()!=null&&(e.noData=t.getNoData()),t.getDefault()!=null&&(e.default=t.getDefault()),e}function Yy(t){let e={values:t.listValues().map(Jy)};return t.getName()&&(e.name=t.getName()),t.getDescription()&&(e.description=t.getDescription()),t.getValueType()!=="UINT16"&&(e.valueType=t.getValueType()),e}function Jy(t){let e={name:t.getName(),value:t.getValue()};return t.getDescription()&&(e.description=t.getDescription()),e}function Qy(t,e){let s={class:e.getClass(),count:e.getCount()};e.getName()&&(s.name=e.getName());let r=e.listPropertyKeys();if(r.length>0){s.properties={};for(let a of r){let n=Zy(t,e.getProperty(a));s.properties[a]=n}}return s}function Zy(t,e){let s=e.getValues(),r={values:t.otherBufferViewsIndexMap.get(s)};if(e.getArrayOffsets()){let a=e.getArrayOffsets();r.arrayOffsets=t.otherBufferViewsIndexMap.get(a)}if(e.getStringOffsets()){let a=e.getStringOffsets();r.stringOffsets=t.otherBufferViewsIndexMap.get(a)}return e.getArrayOffsetType()!=null&&(r.arrayOffsetType=e.getArrayOffsetType()),e.getStringOffsetType()!=null&&(r.stringOffsetType=e.getStringOffsetType()),e.getOffset()!=null&&(r.offset=e.getOffset()),e.getScale()!=null&&(r.scale=e.getScale()),e.getMax()!=null&&(r.max=e.getMax()),e.getMin()!=null&&(r.min=e.getMin()),r}function e0(t){let e={class:t.getClass()};t.getName()&&(e.name=t.getName());let s=t.listPropertyKeys();if(s.length>0){e.properties={};for(let r of s){let a=t0(t.getProperty(r));e.properties[r]=a}}return e}function t0(t){let e={attribute:t.getAttribute()};return t.getOffset()!=null&&(e.offset=t.getOffset()),t.getScale()!=null&&(e.scale=t.getScale()),t.getMax()!=null&&(e.max=t.getMax()),t.getMin()!=null&&(e.min=t.getMin()),e}function s0(t,e){let s={class:e.getClass()};e.getName()&&(s.name=e.getName());let r=e.listPropertyKeys();if(r.length>0){s.properties={};for(let a of r){let n=r0(t,e.getProperty(a));s.properties[a]=n}}return s}function r0(t,e){let s=e.getTexture(),r=e.getTextureInfo(),a=e.getChannels(),n=t.createTextureInfoDef(s,r);return Se.eq(a,[0])||(n.channels=a),e.getOffset()!=null&&(n.offset=e.getOffset()),e.getScale()!=null&&(n.scale=e.getScale()),e.getMax()!=null&&(n.max=e.getMax()),e.getMin()!=null&&(n.min=e.getMin()),n}function ji(t,e){let s=t.jsonDoc,r=s.json.buffers||[],a=(s.json.bufferViews||[])[e],n=r[a.buffer],i=n.uri?s.resources[n.uri]:s.resources[Dt],o=a.byteOffset||0,c=a.byteLength;return i.slice(o,o+c)}function a0(t,e){let s=t.getRoot().listBuffers()[0],r=e.otherBufferViews.get(s);return r||(r=[],e.otherBufferViews.set(s,r)),r}var n0=class{match(t){return t.length>=12&&re.decodeText(t.slice(4,12))==="ftypavif"}getSize(t){if(!this.match(t))return null;let e=new DataView(t.buffer,t.byteOffset,t.byteLength),s=hd(e,0);if(!s)return null;let r=s.end;for(;s=hd(e,r);)if(s.type==="meta")r=s.start+4;else if(s.type==="iprp"||s.type==="ipco")r=s.start;else{if(s.type==="ispe")return[e.getUint32(s.start+4),e.getUint32(s.start+8)];if(s.type==="mdat")break;r=s.end}return null}getChannels(t){return 4}},i0=class extends be{extensionName=Ra;prereadTypes=[U.TEXTURE];static EXTENSION_NAME=Ra;static register(){gt.registerFormat("image/avif",new n0)}preread(t){return(t.jsonDoc.json.textures||[]).forEach(e=>{e.extensions&&e.extensions.EXT_texture_avif&&(e.source=e.extensions[Ra].source)}),this}read(t){return this}write(t){let e=t.jsonDoc;return this.document.getRoot().listTextures().forEach(s=>{if(s.getMimeType()==="image/avif"){let r=t.imageIndexMap.get(s);(e.json.textures||[]).forEach(a=>{a.source===r&&(a.extensions=a.extensions||{},a.extensions[Ra]={source:a.source},delete a.source)})}}),this}};function hd(t,e){if(t.byteLength<4+e)return null;let s=t.getUint32(e);return t.byteLength<s+e||s<8?null:{type:re.decodeText(new Uint8Array(t.buffer,t.byteOffset+e+4,4)),start:e+8,end:e+s}}var o0=class{match(t){return t.length>=12&&t[8]===87&&t[9]===69&&t[10]===66&&t[11]===80}getSize(t){let e=re.decodeText(t.slice(0,4)),s=re.decodeText(t.slice(8,12));if(e!=="RIFF"||s!=="WEBP")return null;let r=new DataView(t.buffer,t.byteOffset),a=12;for(;a<r.byteLength;){let n=re.decodeText(new Uint8Array([r.getUint8(a),r.getUint8(a+1),r.getUint8(a+2),r.getUint8(a+3)])),i=r.getUint32(a+4,!0);if(n==="VP8 ")return[r.getInt16(a+14,!0)&16383,r.getInt16(a+16,!0)&16383];if(n==="VP8L"){let o=r.getUint8(a+9),c=r.getUint8(a+10),l=r.getUint8(a+11),d=r.getUint8(a+12);return[1+((c&63)<<8|o),1+((d&15)<<10|l<<2|(c&192)>>6)]}a+=8+i+i%2}return null}getChannels(t){return 4}},c0=class extends be{extensionName=Ia;prereadTypes=[U.TEXTURE];static EXTENSION_NAME=Ia;static register(){gt.registerFormat("image/webp",new o0)}preread(t){return(t.jsonDoc.json.textures||[]).forEach(e=>{e.extensions&&e.extensions.EXT_texture_webp&&(e.source=e.extensions[Ia].source)}),this}read(t){return this}write(t){let e=t.jsonDoc;return this.document.getRoot().listTextures().forEach(s=>{if(s.getMimeType()==="image/webp"){let r=t.imageIndexMap.get(s);(e.json.textures||[]).forEach(a=>{a.source===r&&(a.extensions=a.extensions||{},a.extensions[Ia]={source:a.source},delete a.source)})}}),this}},pd=Zm,l0=class extends be{extensionName=pd;static EXTENSION_NAME=pd;read(t){return this}write(t){return this}},bd=ey,d0=class extends be{extensionName=bd;static EXTENSION_NAME=bd;read(t){return this}write(t){return this}},Oe,Id,Rd;function u0(t,e){let s=new Oe.DecoderBuffer;try{if(s.Init(e,e.length),t.GetEncodedGeometryType(s)!==Oe.TRIANGULAR_MESH)throw new Error(`[${Te}] Unknown geometry type.`);let r=new Oe.Mesh;if(!t.DecodeBufferToMesh(s,r).ok()||r.ptr===0)throw new Error(`[${Te}] Decoding failure.`);return r}finally{Oe.destroy(s)}}function f0(t,e){let s=e.num_faces()*3,r,a;if(e.num_points()<=65534){let n=s*Uint16Array.BYTES_PER_ELEMENT;r=Oe._malloc(n),t.GetTrianglesUInt16Array(e,n,r),a=new Uint16Array(Oe.HEAPU16.buffer,r,s).slice()}else{let n=s*Uint32Array.BYTES_PER_ELEMENT;r=Oe._malloc(n),t.GetTrianglesUInt32Array(e,n,r),a=new Uint32Array(Oe.HEAPU32.buffer,r,s).slice()}return Oe._free(r),a}function h0(t,e,s,r){let a=Rd[r.componentType],n=Id[r.componentType],i=s.num_components(),o=e.num_points()*i,c=o*n.BYTES_PER_ELEMENT,l=Oe._malloc(c);t.GetAttributeDataArrayForAllPoints(e,s,a,c,l);let d=new n(Oe.HEAPF32.buffer,l,o).slice();return Oe._free(l),d}function p0(t){Oe=t,Id={[Z.ComponentType.FLOAT]:Float32Array,[Z.ComponentType.UNSIGNED_INT]:Uint32Array,[Z.ComponentType.UNSIGNED_SHORT]:Uint16Array,[Z.ComponentType.UNSIGNED_BYTE]:Uint8Array,[Z.ComponentType.SHORT]:Int16Array,[Z.ComponentType.BYTE]:Int8Array},Rd={[Z.ComponentType.FLOAT]:Oe.DT_FLOAT32,[Z.ComponentType.UNSIGNED_INT]:Oe.DT_UINT32,[Z.ComponentType.UNSIGNED_SHORT]:Oe.DT_UINT16,[Z.ComponentType.UNSIGNED_BYTE]:Oe.DT_UINT8,[Z.ComponentType.SHORT]:Oe.DT_INT16,[Z.ComponentType.BYTE]:Oe.DT_INT8}}var nt,b0=(function(t){return t[t.EDGEBREAKER=1]="EDGEBREAKER",t[t.SEQUENTIAL=0]="SEQUENTIAL",t})({}),Nd={POSITION:14,NORMAL:10,COLOR:8,TEX_COORD:12,GENERIC:12},gd={decodeSpeed:5,encodeSpeed:5,method:1,quantizationBits:Nd,quantizationVolume:"mesh"};function g0(t){nt=t}function m0(t,e=gd){let s={...gd,...e};s.quantizationBits={...Nd,...e.quantizationBits};let r=new nt.MeshBuilder,a=new nt.Mesh,n=new nt.ExpertEncoder(a),i={},o=new nt.DracoInt8Array,c=t.listTargets().length>0,l=!1;for(let u of t.listSemantics()){let g=t.getAttribute(u);if(g.getSparse()){l=!0;continue}let h=y0(u),y=w0(r,g.getComponentType(),a,nt[h],g.getCount(),g.getElementSize(),g.getArray());if(y===-1)throw new Error(`Error compressing "${u}" attribute.`);if(i[u]=y,s.quantizationVolume==="mesh"||u!=="POSITION")n.SetAttributeQuantization(y,s.quantizationBits[h]);else if(typeof s.quantizationVolume=="object"){let{quantizationVolume:w}=s,v=Math.max(w.max[0]-w.min[0],w.max[1]-w.min[1],w.max[2]-w.min[2]);n.SetAttributeExplicitQuantization(y,s.quantizationBits[h],g.getElementSize(),w.min,v)}else throw new Error("Invalid quantization volume state.")}let d=t.getIndices();if(!d)throw new Gi("Primitive must have indices.");r.AddFacesToMesh(a,d.getCount()/3,d.getArray()),n.SetSpeedOptions(s.encodeSpeed,s.decodeSpeed),n.SetTrackEncodedProperties(!0),s.method===0||c||l?n.SetEncodingMethod(nt.MESH_SEQUENTIAL_ENCODING):n.SetEncodingMethod(nt.MESH_EDGEBREAKER_ENCODING);let f=n.EncodeToDracoBuffer(!(c||l),o);if(f<=0)throw new Gi("Error applying Draco compression.");let b=new Uint8Array(f);for(let u=0;u<f;++u)b[u]=o.GetValue(u);let m=n.GetNumberOfEncodedPoints(),p=n.GetNumberOfEncodedFaces()*3;return nt.destroy(o),nt.destroy(a),nt.destroy(r),nt.destroy(n),{numVertices:m,numIndices:p,data:b,attributeIDs:i}}function y0(t){return t==="POSITION"?"POSITION":t==="NORMAL"?"NORMAL":t.startsWith("COLOR_")?"COLOR":t.startsWith("TEXCOORD_")?"TEX_COORD":"GENERIC"}function w0(t,e,s,r,a,n,i){switch(e){case Z.ComponentType.UNSIGNED_BYTE:return t.AddUInt8Attribute(s,r,a,n,i);case Z.ComponentType.BYTE:return t.AddInt8Attribute(s,r,a,n,i);case Z.ComponentType.UNSIGNED_SHORT:return t.AddUInt16Attribute(s,r,a,n,i);case Z.ComponentType.SHORT:return t.AddInt16Attribute(s,r,a,n,i);case Z.ComponentType.UNSIGNED_INT:return t.AddUInt32Attribute(s,r,a,n,i);case Z.ComponentType.FLOAT:return t.AddFloatAttribute(s,r,a,n,i);default:throw new Error(`Unexpected component type, "${e}".`)}}var Gi=class extends Error{},v0=class extends be{extensionName=Te;prereadTypes=[U.PRIMITIVE];prewriteTypes=[U.ACCESSOR];readDependencies=["draco3d.decoder"];writeDependencies=["draco3d.encoder"];static EXTENSION_NAME=Te;static EncoderMethod=b0;_decoderModule=null;_encoderModule=null;_encoderOptions={};install(t,e){return t==="draco3d.decoder"&&(this._decoderModule=e,p0(this._decoderModule)),t==="draco3d.encoder"&&(this._encoderModule=e,g0(this._encoderModule)),this}setEncoderOptions(t){return this._encoderOptions=t,this}preread(t){if(!this._decoderModule)throw new Error(`[${Te}] Please install extension dependency, "draco3d.decoder".`);let e=this.document.getLogger(),s=t.jsonDoc,r=new Map;try{let a=s.json.meshes||[];for(let n of a)for(let i of n.primitives){if(!i.extensions||!i.extensions.KHR_draco_mesh_compression)continue;let o=i.extensions[Te],[c,l]=r.get(o.bufferView)||[];if(!l||!c){let d=s.json.bufferViews[o.bufferView],f=s.json.buffers[d.buffer],b=f.uri?s.resources[f.uri]:s.resources[Dt],m=d.byteOffset||0,p=d.byteLength,u=re.toView(b,m,p);c=new this._decoderModule.Decoder,l=u0(c,u),r.set(o.bufferView,[c,l]),e.debug(`[${Te}] Decompressed ${u.byteLength} bytes.`)}for(let d in o.attributes){let f=t.jsonDoc.json.accessors[i.attributes[d]],b=c.GetAttributeByUniqueId(l,o.attributes[d]),m=h0(c,l,b,f);t.accessors[i.attributes[d]].setArray(m)}i.indices!==void 0&&t.accessors[i.indices].setArray(f0(c,l))}}finally{for(let[a,n]of Array.from(r.values()))this._decoderModule.destroy(a),this._decoderModule.destroy(n)}return this}read(t){return this}prewrite(t,e){if(!this._encoderModule)throw new Error(`[${Te}] Please install extension dependency, "draco3d.encoder".`);let s=this.document.getLogger();s.debug(`[${Te}] Compression options: ${JSON.stringify(this._encoderOptions)}`);let r=x0(this.document),a=new Map,n="mesh";this._encoderOptions.quantizationVolume==="scene"&&(this.document.getRoot().listScenes().length!==1?s.warn(`[${Te}]: quantizationVolume=scene requires exactly 1 scene.`):n=Kl(this.document.getRoot().listScenes().pop()));for(let i of Array.from(r.keys())){let o=r.get(i);if(!o)throw new Error("Unexpected primitive.");if(a.has(o)){a.set(o,a.get(o));continue}let c=i.getIndices(),l=t.jsonDoc.json.accessors,d;try{d=m0(i,{...this._encoderOptions,quantizationVolume:n})}catch(m){if(m instanceof Gi){s.warn(`[${Te}]: ${m.message} Skipping primitive compression.`);continue}throw m}a.set(o,d);let f=t.createAccessorDef(c);f.count=d.numIndices,t.accessorIndexMap.set(c,l.length),l.push(f),d.numVertices>65534&&Z.getComponentSize(f.componentType)<=2?f.componentType=Z.ComponentType.UNSIGNED_INT:d.numVertices>254&&Z.getComponentSize(f.componentType)<=1&&(f.componentType=Z.ComponentType.UNSIGNED_SHORT);for(let m of i.listSemantics()){let p=i.getAttribute(m);if(d.attributeIDs[m]===void 0)continue;let u=t.createAccessorDef(p);u.count=d.numVertices,t.accessorIndexMap.set(p,l.length),l.push(u)}let b=i.getAttribute("POSITION").getBuffer()||this.document.getRoot().listBuffers()[0];t.otherBufferViews.has(b)||t.otherBufferViews.set(b,[]),t.otherBufferViews.get(b).push(d.data)}return s.debug(`[${Te}] Compressed ${r.size} primitives.`),t.extensionData[Te]={primitiveHashMap:r,primitiveEncodingMap:a},this}write(t){let e=t.extensionData[Te];for(let s of this.document.getRoot().listMeshes()){let r=t.jsonDoc.json.meshes[t.meshIndexMap.get(s)];for(let a=0;a<s.listPrimitives().length;a++){let n=s.listPrimitives()[a],i=r.primitives[a],o=e.primitiveHashMap.get(n);if(!o)continue;let c=e.primitiveEncodingMap.get(o);c&&(i.extensions=i.extensions||{},i.extensions[Te]={bufferView:t.otherBufferViewsIndexMap.get(c.data),attributes:c.attributeIDs})}}if(!e.primitiveHashMap.size){let s=t.jsonDoc.json;s.extensionsUsed=(s.extensionsUsed||[]).filter(r=>r!==Te),s.extensionsRequired=(s.extensionsRequired||[]).filter(r=>r!==Te)}return this}};function x0(t){let e=t.getLogger(),s=new Set,r=new Set,a=0,n=0;for(let f of t.getRoot().listMeshes())for(let b of f.listPrimitives())b.getIndices()?b.getMode()!==cr.Mode.TRIANGLES?(r.add(b),n++):s.add(b):(r.add(b),a++);a>0&&e.warn(`[${Te}] Skipping Draco compression of ${a} non-indexed primitives.`),n>0&&e.warn(`[${Te}] Skipping Draco compression of ${n} non-TRIANGLES primitives.`);let i=t.getRoot().listAccessors(),o=new Map;for(let f=0;f<i.length;f++)o.set(i[f],f);let c=new Map,l=new Set,d=new Map;for(let f of Array.from(s)){let b=md(f,o);if(l.has(b)){d.set(f,b);continue}if(c.has(f.getIndices())){let m=f.getIndices(),p=m.clone();o.set(p,t.getRoot().listAccessors().length-1),f.swap(m,p)}for(let m of f.listAttributes())if(c.has(m)){let p=m.clone();o.set(p,t.getRoot().listAccessors().length-1),f.swap(m,p)}b=md(f,o),l.add(b),d.set(f,b),c.set(f.getIndices(),b);for(let m of f.listAttributes())c.set(m,b)}for(let f of Array.from(c.keys())){let b=new Set(f.listParents().map(m=>m.propertyType));if(b.size!==2||!b.has(U.PRIMITIVE)||!b.has(U.ROOT))throw new Error(`[${Te}] Compressed accessors must only be used as indices or vertex attributes.`)}for(let f of Array.from(s)){let b=d.get(f),m=f.getIndices();if(c.get(m)!==b||f.listAttributes().some(p=>c.get(p)!==b))throw new Error(`[${Te}] Draco primitives must share all, or no, accessors.`)}for(let f of Array.from(r)){let b=f.getIndices();if(c.has(b)||f.listAttributes().some(m=>c.has(m)))throw new Error(`[${Te}] Accessor cannot be shared by compressed and uncompressed primitives.`)}return d}function md(t,e){let s=[],r=t.getIndices();s.push(e.get(r));for(let a of t.listAttributes())s.push(e.get(a));return s.sort().join("|")}var yd=class Cd extends ne{static EXTENSION_NAME=St;static Type={POINT:"point",SPOT:"spot",DIRECTIONAL:"directional"};init(){this.extensionName=St,this.propertyType="Light",this.parentTypes=[U.NODE]}getDefaults(){return Object.assign(super.getDefaults(),{color:[1,1,1],intensity:1,type:Cd.Type.POINT,range:null,innerConeAngle:0,outerConeAngle:Math.PI/4})}getColor(){return this.get("color")}setColor(e){return this.set("color",e)}getIntensity(){return this.get("intensity")}setIntensity(e){return this.set("intensity",e)}getType(){return this.get("type")}setType(e){return this.set("type",e)}getRange(){return this.get("range")}setRange(e){return this.set("range",e)}getInnerConeAngle(){return this.get("innerConeAngle")}setInnerConeAngle(e){return this.set("innerConeAngle",e)}getOuterConeAngle(){return this.get("outerConeAngle")}setOuterConeAngle(e){return this.set("outerConeAngle",e)}},k0=class extends be{extensionName=St;static EXTENSION_NAME=St;createLight(t=""){return new yd(this.document.getGraph(),t)}read(t){let e=t.jsonDoc;if(!e.json.extensions||!e.json.extensions.KHR_lights_punctual)return this;let s=(e.json.extensions.KHR_lights_punctual.lights||[]).map(r=>{let a=this.createLight().setName(r.name||"").setType(r.type);return r.extras&&a.setExtras(r.extras),r.color!==void 0&&a.setColor(r.color),r.intensity!==void 0&&a.setIntensity(r.intensity),r.range!==void 0&&a.setRange(r.range),r.spot?.innerConeAngle!==void 0&&a.setInnerConeAngle(r.spot.innerConeAngle),r.spot?.outerConeAngle!==void 0&&a.setOuterConeAngle(r.spot.outerConeAngle),a});return e.json.nodes.forEach((r,a)=>{if(!r.extensions||!r.extensions.KHR_lights_punctual)return;let n=r.extensions[St];t.nodes[a].setExtension(St,s[n.light])}),this}write(t){let e=t.jsonDoc;if(this.properties.size===0)return this;let s=[],r=new Map;for(let a of this.properties){let n=a,i=t.createPropertyDef(a);i.type=n.getType(),Se.eq(n.getColor(),[1,1,1])||(i.color=n.getColor()),n.getIntensity()!==1&&(i.intensity=n.getIntensity()),n.getRange()!=null&&(i.range=n.getRange()),n.getName()&&(i.name=n.getName()),n.getType()===yd.Type.SPOT&&(i.spot={innerConeAngle:n.getInnerConeAngle(),outerConeAngle:n.getOuterConeAngle()}),s.push(i),r.set(n,s.length-1)}return this.document.getRoot().listNodes().forEach(a=>{let n=a.getExtension(St);if(n){let i=t.nodeIndexMap.get(a),o=e.json.nodes[i];o.extensions=o.extensions||{},o.extensions[St]={light:r.get(n)}}}),e.json.extensions=e.json.extensions||{},e.json.extensions[St]={lights:s},this}},{R:M0,G:S0,B:E0}=dt,T0=class extends ne{static EXTENSION_NAME=Gt;init(){this.extensionName=Gt,this.propertyType="Anisotropy",this.parentTypes=[U.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{anisotropyStrength:0,anisotropyRotation:0,anisotropyTexture:null,anisotropyTextureInfo:new xe(this.graph,"anisotropyTextureInfo")})}getAnisotropyStrength(){return this.get("anisotropyStrength")}setAnisotropyStrength(t){return this.set("anisotropyStrength",t)}getAnisotropyRotation(){return this.get("anisotropyRotation")}setAnisotropyRotation(t){return this.set("anisotropyRotation",t)}getAnisotropyTexture(){return this.getRef("anisotropyTexture")}getAnisotropyTextureInfo(){return this.getRef("anisotropyTexture")?this.getRef("anisotropyTextureInfo"):null}setAnisotropyTexture(t){return this.setRef("anisotropyTexture",t,{channels:M0|S0|E0})}},A0=class extends be{static EXTENSION_NAME=Gt;extensionName=Gt;prereadTypes=[U.MESH];prewriteTypes=[U.MESH];createAnisotropy(){return new T0(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_anisotropy){let i=this.createAnisotropy();t.materials[n].setExtension(Gt,i);let o=a.extensions[Gt];if(o.extras&&i.setExtras(o.extras),o.anisotropyStrength!==void 0&&i.setAnisotropyStrength(o.anisotropyStrength),o.anisotropyRotation!==void 0&&i.setAnisotropyRotation(o.anisotropyRotation),o.anisotropyTexture!==void 0){let c=o.anisotropyTexture,l=t.textures[r[c.index].source];i.setAnisotropyTexture(l),t.setTextureInfo(i.getAnisotropyTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(Gt);if(r){let a=t.materialIndexMap.get(s),n=e.json.materials[a],i=t.createPropertyDef(r);if(n.extensions=n.extensions||{},n.extensions[Gt]=i,r.getAnisotropyStrength()>0&&(i.anisotropyStrength=r.getAnisotropyStrength()),r.getAnisotropyRotation()!==0&&(i.anisotropyRotation=r.getAnisotropyRotation()),r.getAnisotropyTexture()){let o=r.getAnisotropyTexture(),c=r.getAnisotropyTextureInfo();i.anisotropyTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:wd,G:vd,B:_0}=dt,I0=class extends ne{static EXTENSION_NAME=Kt;init(){this.extensionName=Kt,this.propertyType="Clearcoat",this.parentTypes=[U.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{clearcoatFactor:0,clearcoatTexture:null,clearcoatTextureInfo:new xe(this.graph,"clearcoatTextureInfo"),clearcoatRoughnessFactor:0,clearcoatRoughnessTexture:null,clearcoatRoughnessTextureInfo:new xe(this.graph,"clearcoatRoughnessTextureInfo"),clearcoatNormalScale:1,clearcoatNormalTexture:null,clearcoatNormalTextureInfo:new xe(this.graph,"clearcoatNormalTextureInfo")})}getClearcoatFactor(){return this.get("clearcoatFactor")}setClearcoatFactor(t){return this.set("clearcoatFactor",t)}getClearcoatTexture(){return this.getRef("clearcoatTexture")}getClearcoatTextureInfo(){return this.getRef("clearcoatTexture")?this.getRef("clearcoatTextureInfo"):null}setClearcoatTexture(t){return this.setRef("clearcoatTexture",t,{channels:wd})}getClearcoatRoughnessFactor(){return this.get("clearcoatRoughnessFactor")}setClearcoatRoughnessFactor(t){return this.set("clearcoatRoughnessFactor",t)}getClearcoatRoughnessTexture(){return this.getRef("clearcoatRoughnessTexture")}getClearcoatRoughnessTextureInfo(){return this.getRef("clearcoatRoughnessTexture")?this.getRef("clearcoatRoughnessTextureInfo"):null}setClearcoatRoughnessTexture(t){return this.setRef("clearcoatRoughnessTexture",t,{channels:vd})}getClearcoatNormalScale(){return this.get("clearcoatNormalScale")}setClearcoatNormalScale(t){return this.set("clearcoatNormalScale",t)}getClearcoatNormalTexture(){return this.getRef("clearcoatNormalTexture")}getClearcoatNormalTextureInfo(){return this.getRef("clearcoatNormalTexture")?this.getRef("clearcoatNormalTextureInfo"):null}setClearcoatNormalTexture(t){return this.setRef("clearcoatNormalTexture",t,{channels:wd|vd|_0})}},R0=class extends be{static EXTENSION_NAME=Kt;extensionName=Kt;prereadTypes=[U.MESH];prewriteTypes=[U.MESH];createClearcoat(){return new I0(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_clearcoat){let i=this.createClearcoat();t.materials[n].setExtension(Kt,i);let o=a.extensions[Kt];if(o.extras&&i.setExtras(o.extras),o.clearcoatFactor!==void 0&&i.setClearcoatFactor(o.clearcoatFactor),o.clearcoatRoughnessFactor!==void 0&&i.setClearcoatRoughnessFactor(o.clearcoatRoughnessFactor),o.clearcoatTexture!==void 0){let c=o.clearcoatTexture,l=t.textures[r[c.index].source];i.setClearcoatTexture(l),t.setTextureInfo(i.getClearcoatTextureInfo(),c)}if(o.clearcoatRoughnessTexture!==void 0){let c=o.clearcoatRoughnessTexture,l=t.textures[r[c.index].source];i.setClearcoatRoughnessTexture(l),t.setTextureInfo(i.getClearcoatRoughnessTextureInfo(),c)}if(o.clearcoatNormalTexture!==void 0){let c=o.clearcoatNormalTexture,l=t.textures[r[c.index].source];i.setClearcoatNormalTexture(l),t.setTextureInfo(i.getClearcoatNormalTextureInfo(),c),c.scale!==void 0&&i.setClearcoatNormalScale(c.scale)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(Kt);if(r){let a=t.materialIndexMap.get(s),n=e.json.materials[a],i=t.createPropertyDef(r);if(n.extensions=n.extensions||{},n.extensions[Kt]=i,i.clearcoatFactor=r.getClearcoatFactor(),i.clearcoatRoughnessFactor=r.getClearcoatRoughnessFactor(),r.getClearcoatTexture()){let o=r.getClearcoatTexture(),c=r.getClearcoatTextureInfo();i.clearcoatTexture=t.createTextureInfoDef(o,c)}if(r.getClearcoatRoughnessTexture()){let o=r.getClearcoatRoughnessTexture(),c=r.getClearcoatRoughnessTextureInfo();i.clearcoatRoughnessTexture=t.createTextureInfoDef(o,c)}if(r.getClearcoatNormalTexture()){let o=r.getClearcoatNormalTexture(),c=r.getClearcoatNormalTextureInfo();i.clearcoatNormalTexture=t.createTextureInfoDef(o,c),r.getClearcoatNormalScale()!==1&&(i.clearcoatNormalTexture.scale=r.getClearcoatNormalScale())}}}),this}},{R:N0,G:C0,B:B0,A:O0}=dt,P0=class extends ne{static EXTENSION_NAME=Vt;init(){this.extensionName=Vt,this.propertyType="DiffuseTransmission",this.parentTypes=[U.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{diffuseTransmissionFactor:0,diffuseTransmissionTexture:null,diffuseTransmissionTextureInfo:new xe(this.graph,"diffuseTransmissionTextureInfo"),diffuseTransmissionColorFactor:[1,1,1],diffuseTransmissionColorTexture:null,diffuseTransmissionColorTextureInfo:new xe(this.graph,"diffuseTransmissionColorTextureInfo")})}getDiffuseTransmissionFactor(){return this.get("diffuseTransmissionFactor")}setDiffuseTransmissionFactor(t){return this.set("diffuseTransmissionFactor",t)}getDiffuseTransmissionTexture(){return this.getRef("diffuseTransmissionTexture")}getDiffuseTransmissionTextureInfo(){return this.getRef("diffuseTransmissionTexture")?this.getRef("diffuseTransmissionTextureInfo"):null}setDiffuseTransmissionTexture(t){return this.setRef("diffuseTransmissionTexture",t,{channels:O0})}getDiffuseTransmissionColorFactor(){return this.get("diffuseTransmissionColorFactor")}setDiffuseTransmissionColorFactor(t){return this.set("diffuseTransmissionColorFactor",t)}getDiffuseTransmissionColorTexture(){return this.getRef("diffuseTransmissionColorTexture")}getDiffuseTransmissionColorTextureInfo(){return this.getRef("diffuseTransmissionColorTexture")?this.getRef("diffuseTransmissionColorTextureInfo"):null}setDiffuseTransmissionColorTexture(t){return this.setRef("diffuseTransmissionColorTexture",t,{channels:N0|C0|B0})}},F0=class extends be{extensionName=Vt;static EXTENSION_NAME=Vt;createDiffuseTransmission(){return new P0(this.document.getGraph())}read(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_diffuse_transmission){let i=this.createDiffuseTransmission();t.materials[n].setExtension(Vt,i);let o=a.extensions[Vt];if(o.extras&&i.setExtras(o.extras),o.diffuseTransmissionFactor!==void 0&&i.setDiffuseTransmissionFactor(o.diffuseTransmissionFactor),o.diffuseTransmissionColorFactor!==void 0&&i.setDiffuseTransmissionColorFactor(o.diffuseTransmissionColorFactor),o.diffuseTransmissionTexture!==void 0){let c=o.diffuseTransmissionTexture,l=t.textures[r[c.index].source];i.setDiffuseTransmissionTexture(l),t.setTextureInfo(i.getDiffuseTransmissionTextureInfo(),c)}if(o.diffuseTransmissionColorTexture!==void 0){let c=o.diffuseTransmissionColorTexture,l=t.textures[r[c.index].source];i.setDiffuseTransmissionColorTexture(l),t.setTextureInfo(i.getDiffuseTransmissionColorTextureInfo(),c)}}}),this}write(t){let e=t.jsonDoc;for(let s of this.document.getRoot().listMaterials()){let r=s.getExtension(Vt);if(!r)continue;let a=t.materialIndexMap.get(s),n=e.json.materials[a],i=t.createPropertyDef(r);if(n.extensions=n.extensions||{},n.extensions[Vt]=i,i.diffuseTransmissionFactor=r.getDiffuseTransmissionFactor(),i.diffuseTransmissionColorFactor=r.getDiffuseTransmissionColorFactor(),r.getDiffuseTransmissionTexture()){let o=r.getDiffuseTransmissionTexture(),c=r.getDiffuseTransmissionTextureInfo();i.diffuseTransmissionTexture=t.createTextureInfoDef(o,c)}if(r.getDiffuseTransmissionColorTexture()){let o=r.getDiffuseTransmissionColorTexture(),c=r.getDiffuseTransmissionColorTextureInfo();i.diffuseTransmissionColorTexture=t.createTextureInfoDef(o,c)}}return this}},L0=class extends ne{static EXTENSION_NAME=Ht;init(){this.extensionName=Ht,this.propertyType="Dispersion",this.parentTypes=[U.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{dispersion:0})}getDispersion(){return this.get("dispersion")}setDispersion(t){return this.set("dispersion",t)}},j0=class extends be{static EXTENSION_NAME=Ht;extensionName=Ht;prereadTypes=[U.MESH];prewriteTypes=[U.MESH];createDispersion(){return new L0(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){return(t.jsonDoc.json.materials||[]).forEach((e,s)=>{if(e.extensions&&e.extensions.KHR_materials_dispersion){let r=this.createDispersion();t.materials[s].setExtension(Ht,r);let a=e.extensions[Ht];a.extras&&r.setExtras(a.extras),a.dispersion!==void 0&&r.setDispersion(a.dispersion)}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(Ht);if(r){let a=t.materialIndexMap.get(s),n=e.json.materials[a],i=t.createPropertyDef(r);n.extensions=n.extensions||{},n.extensions[Ht]=i,i.dispersion=r.getDispersion()}}),this}},D0=class extends ne{static EXTENSION_NAME=qt;init(){this.extensionName=qt,this.propertyType="EmissiveStrength",this.parentTypes=[U.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{emissiveStrength:1})}getEmissiveStrength(){return this.get("emissiveStrength")}setEmissiveStrength(t){return this.set("emissiveStrength",t)}},U0=class extends be{static EXTENSION_NAME=qt;extensionName=qt;prereadTypes=[U.MESH];prewriteTypes=[U.MESH];createEmissiveStrength(){return new D0(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){return(t.jsonDoc.json.materials||[]).forEach((e,s)=>{if(e.extensions&&e.extensions.KHR_materials_emissive_strength){let r=this.createEmissiveStrength();t.materials[s].setExtension(qt,r);let a=e.extensions[qt];a.extras&&r.setExtras(a.extras),a.emissiveStrength!==void 0&&r.setEmissiveStrength(a.emissiveStrength)}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(qt);if(r){let a=t.materialIndexMap.get(s),n=e.json.materials[a],i=t.createPropertyDef(r);n.extensions=n.extensions||{},n.extensions[qt]=i,i.emissiveStrength=r.getEmissiveStrength()}}),this}},z0=class extends ne{static EXTENSION_NAME=Wt;init(){this.extensionName=Wt,this.propertyType="IOR",this.parentTypes=[U.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{ior:1.5})}getIOR(){return this.get("ior")}setIOR(t){return this.set("ior",t)}},G0=class extends be{static EXTENSION_NAME=Wt;extensionName=Wt;prereadTypes=[U.MESH];prewriteTypes=[U.MESH];createIOR(){return new z0(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){return(t.jsonDoc.json.materials||[]).forEach((e,s)=>{if(e.extensions&&e.extensions.KHR_materials_ior){let r=this.createIOR();t.materials[s].setExtension(Wt,r);let a=e.extensions[Wt];a.extras&&r.setExtras(a.extras),a.ior!==void 0&&r.setIOR(a.ior)}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(Wt);if(r){let a=t.materialIndexMap.get(s),n=e.json.materials[a],i=t.createPropertyDef(r);n.extensions=n.extensions||{},n.extensions[Wt]=i,i.ior=r.getIOR()}}),this}},{R:K0,G:V0}=dt,H0=class extends ne{static EXTENSION_NAME=Xt;init(){this.extensionName=Xt,this.propertyType="Iridescence",this.parentTypes=[U.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{iridescenceFactor:0,iridescenceTexture:null,iridescenceTextureInfo:new xe(this.graph,"iridescenceTextureInfo"),iridescenceIOR:1.3,iridescenceThicknessMinimum:100,iridescenceThicknessMaximum:400,iridescenceThicknessTexture:null,iridescenceThicknessTextureInfo:new xe(this.graph,"iridescenceThicknessTextureInfo")})}getIridescenceFactor(){return this.get("iridescenceFactor")}setIridescenceFactor(t){return this.set("iridescenceFactor",t)}getIridescenceTexture(){return this.getRef("iridescenceTexture")}getIridescenceTextureInfo(){return this.getRef("iridescenceTexture")?this.getRef("iridescenceTextureInfo"):null}setIridescenceTexture(t){return this.setRef("iridescenceTexture",t,{channels:K0})}getIridescenceIOR(){return this.get("iridescenceIOR")}setIridescenceIOR(t){return this.set("iridescenceIOR",t)}getIridescenceThicknessMinimum(){return this.get("iridescenceThicknessMinimum")}setIridescenceThicknessMinimum(t){return this.set("iridescenceThicknessMinimum",t)}getIridescenceThicknessMaximum(){return this.get("iridescenceThicknessMaximum")}setIridescenceThicknessMaximum(t){return this.set("iridescenceThicknessMaximum",t)}getIridescenceThicknessTexture(){return this.getRef("iridescenceThicknessTexture")}getIridescenceThicknessTextureInfo(){return this.getRef("iridescenceThicknessTexture")?this.getRef("iridescenceThicknessTextureInfo"):null}setIridescenceThicknessTexture(t){return this.setRef("iridescenceThicknessTexture",t,{channels:V0})}},q0=class extends be{static EXTENSION_NAME=Xt;extensionName=Xt;prereadTypes=[U.MESH];prewriteTypes=[U.MESH];createIridescence(){return new H0(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_iridescence){let i=this.createIridescence();t.materials[n].setExtension(Xt,i);let o=a.extensions[Xt];if(o.extras&&i.setExtras(o.extras),o.iridescenceFactor!==void 0&&i.setIridescenceFactor(o.iridescenceFactor),o.iridescenceIor!==void 0&&i.setIridescenceIOR(o.iridescenceIor),o.iridescenceThicknessMinimum!==void 0&&i.setIridescenceThicknessMinimum(o.iridescenceThicknessMinimum),o.iridescenceThicknessMaximum!==void 0&&i.setIridescenceThicknessMaximum(o.iridescenceThicknessMaximum),o.iridescenceTexture!==void 0){let c=o.iridescenceTexture,l=t.textures[r[c.index].source];i.setIridescenceTexture(l),t.setTextureInfo(i.getIridescenceTextureInfo(),c)}if(o.iridescenceThicknessTexture!==void 0){let c=o.iridescenceThicknessTexture,l=t.textures[r[c.index].source];i.setIridescenceThicknessTexture(l),t.setTextureInfo(i.getIridescenceThicknessTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(Xt);if(r){let a=t.materialIndexMap.get(s),n=e.json.materials[a],i=t.createPropertyDef(r);if(n.extensions=n.extensions||{},n.extensions[Xt]=i,r.getIridescenceFactor()>0&&(i.iridescenceFactor=r.getIridescenceFactor()),r.getIridescenceIOR()!==1.3&&(i.iridescenceIor=r.getIridescenceIOR()),r.getIridescenceThicknessMinimum()!==100&&(i.iridescenceThicknessMinimum=r.getIridescenceThicknessMinimum()),r.getIridescenceThicknessMaximum()!==400&&(i.iridescenceThicknessMaximum=r.getIridescenceThicknessMaximum()),r.getIridescenceTexture()){let o=r.getIridescenceTexture(),c=r.getIridescenceTextureInfo();i.iridescenceTexture=t.createTextureInfoDef(o,c)}if(r.getIridescenceThicknessTexture()){let o=r.getIridescenceThicknessTexture(),c=r.getIridescenceThicknessTextureInfo();i.iridescenceThicknessTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:xd,G:kd,B:Md,A:Sd}=dt,W0=class extends ne{static EXTENSION_NAME=$t;init(){this.extensionName=$t,this.propertyType="PBRSpecularGlossiness",this.parentTypes=[U.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{diffuseFactor:[1,1,1,1],diffuseTexture:null,diffuseTextureInfo:new xe(this.graph,"diffuseTextureInfo"),specularFactor:[1,1,1],glossinessFactor:1,specularGlossinessTexture:null,specularGlossinessTextureInfo:new xe(this.graph,"specularGlossinessTextureInfo")})}getDiffuseFactor(){return this.get("diffuseFactor")}setDiffuseFactor(t){return this.set("diffuseFactor",t)}getDiffuseTexture(){return this.getRef("diffuseTexture")}getDiffuseTextureInfo(){return this.getRef("diffuseTexture")?this.getRef("diffuseTextureInfo"):null}setDiffuseTexture(t){return this.setRef("diffuseTexture",t,{channels:xd|kd|Md|Sd,isColor:!0})}getSpecularFactor(){return this.get("specularFactor")}setSpecularFactor(t){return this.set("specularFactor",t)}getGlossinessFactor(){return this.get("glossinessFactor")}setGlossinessFactor(t){return this.set("glossinessFactor",t)}getSpecularGlossinessTexture(){return this.getRef("specularGlossinessTexture")}getSpecularGlossinessTextureInfo(){return this.getRef("specularGlossinessTexture")?this.getRef("specularGlossinessTextureInfo"):null}setSpecularGlossinessTexture(t){return this.setRef("specularGlossinessTexture",t,{channels:xd|kd|Md|Sd})}},X0=class extends be{static EXTENSION_NAME=$t;extensionName=$t;prereadTypes=[U.MESH];prewriteTypes=[U.MESH];createPBRSpecularGlossiness(){return new W0(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_pbrSpecularGlossiness){let i=this.createPBRSpecularGlossiness();t.materials[n].setExtension($t,i);let o=a.extensions[$t];if(o.extras&&i.setExtras(o.extras),o.diffuseFactor!==void 0&&i.setDiffuseFactor(o.diffuseFactor),o.specularFactor!==void 0&&i.setSpecularFactor(o.specularFactor),o.glossinessFactor!==void 0&&i.setGlossinessFactor(o.glossinessFactor),o.diffuseTexture!==void 0){let c=o.diffuseTexture,l=t.textures[r[c.index].source];i.setDiffuseTexture(l),t.setTextureInfo(i.getDiffuseTextureInfo(),c)}if(o.specularGlossinessTexture!==void 0){let c=o.specularGlossinessTexture,l=t.textures[r[c.index].source];i.setSpecularGlossinessTexture(l),t.setTextureInfo(i.getSpecularGlossinessTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension($t);if(r){let a=t.materialIndexMap.get(s),n=e.json.materials[a],i=t.createPropertyDef(r);if(n.extensions=n.extensions||{},n.extensions[$t]=i,i.diffuseFactor=r.getDiffuseFactor(),i.specularFactor=r.getSpecularFactor(),i.glossinessFactor=r.getGlossinessFactor(),r.getDiffuseTexture()){let o=r.getDiffuseTexture(),c=r.getDiffuseTextureInfo();i.diffuseTexture=t.createTextureInfoDef(o,c)}if(r.getSpecularGlossinessTexture()){let o=r.getSpecularGlossinessTexture(),c=r.getSpecularGlossinessTextureInfo();i.specularGlossinessTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:$0,G:Y0,B:J0,A:Q0}=dt,Z0=class extends ne{static EXTENSION_NAME=Yt;init(){this.extensionName=Yt,this.propertyType="Sheen",this.parentTypes=[U.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{sheenColorFactor:[0,0,0],sheenColorTexture:null,sheenColorTextureInfo:new xe(this.graph,"sheenColorTextureInfo"),sheenRoughnessFactor:0,sheenRoughnessTexture:null,sheenRoughnessTextureInfo:new xe(this.graph,"sheenRoughnessTextureInfo")})}getSheenColorFactor(){return this.get("sheenColorFactor")}setSheenColorFactor(t){return this.set("sheenColorFactor",t)}getSheenColorTexture(){return this.getRef("sheenColorTexture")}getSheenColorTextureInfo(){return this.getRef("sheenColorTexture")?this.getRef("sheenColorTextureInfo"):null}setSheenColorTexture(t){return this.setRef("sheenColorTexture",t,{channels:$0|Y0|J0,isColor:!0})}getSheenRoughnessFactor(){return this.get("sheenRoughnessFactor")}setSheenRoughnessFactor(t){return this.set("sheenRoughnessFactor",t)}getSheenRoughnessTexture(){return this.getRef("sheenRoughnessTexture")}getSheenRoughnessTextureInfo(){return this.getRef("sheenRoughnessTexture")?this.getRef("sheenRoughnessTextureInfo"):null}setSheenRoughnessTexture(t){return this.setRef("sheenRoughnessTexture",t,{channels:Q0})}},ew=class extends be{static EXTENSION_NAME=Yt;extensionName=Yt;prereadTypes=[U.MESH];prewriteTypes=[U.MESH];createSheen(){return new Z0(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_sheen){let i=this.createSheen();t.materials[n].setExtension(Yt,i);let o=a.extensions[Yt];if(o.extras&&i.setExtras(o.extras),o.sheenColorFactor!==void 0&&i.setSheenColorFactor(o.sheenColorFactor),o.sheenRoughnessFactor!==void 0&&i.setSheenRoughnessFactor(o.sheenRoughnessFactor),o.sheenColorTexture!==void 0){let c=o.sheenColorTexture,l=t.textures[r[c.index].source];i.setSheenColorTexture(l),t.setTextureInfo(i.getSheenColorTextureInfo(),c)}if(o.sheenRoughnessTexture!==void 0){let c=o.sheenRoughnessTexture,l=t.textures[r[c.index].source];i.setSheenRoughnessTexture(l),t.setTextureInfo(i.getSheenRoughnessTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(Yt);if(r){let a=t.materialIndexMap.get(s),n=e.json.materials[a],i=t.createPropertyDef(r);if(n.extensions=n.extensions||{},n.extensions[Yt]=i,i.sheenColorFactor=r.getSheenColorFactor(),i.sheenRoughnessFactor=r.getSheenRoughnessFactor(),r.getSheenColorTexture()){let o=r.getSheenColorTexture(),c=r.getSheenColorTextureInfo();i.sheenColorTexture=t.createTextureInfoDef(o,c)}if(r.getSheenRoughnessTexture()){let o=r.getSheenRoughnessTexture(),c=r.getSheenRoughnessTextureInfo();i.sheenRoughnessTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:tw,G:sw,B:rw,A:aw}=dt,nw=class extends ne{static EXTENSION_NAME=Jt;init(){this.extensionName=Jt,this.propertyType="Specular",this.parentTypes=[U.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{specularFactor:1,specularTexture:null,specularTextureInfo:new xe(this.graph,"specularTextureInfo"),specularColorFactor:[1,1,1],specularColorTexture:null,specularColorTextureInfo:new xe(this.graph,"specularColorTextureInfo")})}getSpecularFactor(){return this.get("specularFactor")}setSpecularFactor(t){return this.set("specularFactor",t)}getSpecularColorFactor(){return this.get("specularColorFactor")}setSpecularColorFactor(t){return this.set("specularColorFactor",t)}getSpecularTexture(){return this.getRef("specularTexture")}getSpecularTextureInfo(){return this.getRef("specularTexture")?this.getRef("specularTextureInfo"):null}setSpecularTexture(t){return this.setRef("specularTexture",t,{channels:aw})}getSpecularColorTexture(){return this.getRef("specularColorTexture")}getSpecularColorTextureInfo(){return this.getRef("specularColorTexture")?this.getRef("specularColorTextureInfo"):null}setSpecularColorTexture(t){return this.setRef("specularColorTexture",t,{channels:tw|sw|rw,isColor:!0})}},iw=class extends be{static EXTENSION_NAME=Jt;extensionName=Jt;prereadTypes=[U.MESH];prewriteTypes=[U.MESH];createSpecular(){return new nw(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_specular){let i=this.createSpecular();t.materials[n].setExtension(Jt,i);let o=a.extensions[Jt];if(o.extras&&i.setExtras(o.extras),o.specularFactor!==void 0&&i.setSpecularFactor(o.specularFactor),o.specularColorFactor!==void 0&&i.setSpecularColorFactor(o.specularColorFactor),o.specularTexture!==void 0){let c=o.specularTexture,l=t.textures[r[c.index].source];i.setSpecularTexture(l),t.setTextureInfo(i.getSpecularTextureInfo(),c)}if(o.specularColorTexture!==void 0){let c=o.specularColorTexture,l=t.textures[r[c.index].source];i.setSpecularColorTexture(l),t.setTextureInfo(i.getSpecularColorTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(Jt);if(r){let a=t.materialIndexMap.get(s),n=e.json.materials[a],i=t.createPropertyDef(r);if(n.extensions=n.extensions||{},n.extensions[Jt]=i,r.getSpecularFactor()!==1&&(i.specularFactor=r.getSpecularFactor()),Se.eq(r.getSpecularColorFactor(),[1,1,1])||(i.specularColorFactor=r.getSpecularColorFactor()),r.getSpecularTexture()){let o=r.getSpecularTexture(),c=r.getSpecularTextureInfo();i.specularTexture=t.createTextureInfoDef(o,c)}if(r.getSpecularColorTexture()){let o=r.getSpecularColorTexture(),c=r.getSpecularColorTextureInfo();i.specularColorTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:ow}=dt,cw=class extends ne{static EXTENSION_NAME=Qt;init(){this.extensionName=Qt,this.propertyType="Transmission",this.parentTypes=[U.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{transmissionFactor:0,transmissionTexture:null,transmissionTextureInfo:new xe(this.graph,"transmissionTextureInfo")})}getTransmissionFactor(){return this.get("transmissionFactor")}setTransmissionFactor(t){return this.set("transmissionFactor",t)}getTransmissionTexture(){return this.getRef("transmissionTexture")}getTransmissionTextureInfo(){return this.getRef("transmissionTexture")?this.getRef("transmissionTextureInfo"):null}setTransmissionTexture(t){return this.setRef("transmissionTexture",t,{channels:ow})}},lw=class extends be{static EXTENSION_NAME=Qt;extensionName=Qt;prereadTypes=[U.MESH];prewriteTypes=[U.MESH];createTransmission(){return new cw(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_transmission){let i=this.createTransmission();t.materials[n].setExtension(Qt,i);let o=a.extensions[Qt];if(o.extras&&i.setExtras(o.extras),o.transmissionFactor!==void 0&&i.setTransmissionFactor(o.transmissionFactor),o.transmissionTexture!==void 0){let c=o.transmissionTexture,l=t.textures[r[c.index].source];i.setTransmissionTexture(l),t.setTextureInfo(i.getTransmissionTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(Qt);if(r){let a=t.materialIndexMap.get(s),n=e.json.materials[a],i=t.createPropertyDef(r);if(n.extensions=n.extensions||{},n.extensions[Qt]=i,i.transmissionFactor=r.getTransmissionFactor(),r.getTransmissionTexture()){let o=r.getTransmissionTexture(),c=r.getTransmissionTextureInfo();i.transmissionTexture=t.createTextureInfoDef(o,c)}}}),this}},dw=class extends ne{static EXTENSION_NAME=Rs;init(){this.extensionName=Rs,this.propertyType="Unlit",this.parentTypes=[U.MATERIAL]}},uw=class extends be{static EXTENSION_NAME=Rs;extensionName=Rs;prereadTypes=[U.MESH];prewriteTypes=[U.MESH];createUnlit(){return new dw(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){return(t.jsonDoc.json.materials||[]).forEach((e,s)=>{e.extensions&&e.extensions.KHR_materials_unlit&&t.materials[s].setExtension(Rs,this.createUnlit())}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{if(s.getExtension("KHR_materials_unlit")){let r=t.materialIndexMap.get(s),a=e.json.materials[r];a.extensions=a.extensions||{},a.extensions[Rs]={}}}),this}},fw=class extends ne{static EXTENSION_NAME=tt;init(){this.extensionName=tt,this.propertyType="Mapping",this.parentTypes=["MappingList"]}getDefaults(){return Object.assign(super.getDefaults(),{material:null,variants:new me})}getMaterial(){return this.getRef("material")}setMaterial(t){return this.setRef("material",t)}addVariant(t){return this.addRef("variants",t)}removeVariant(t){return this.removeRef("variants",t)}listVariants(){return this.listRefs("variants")}},hw=class extends ne{static EXTENSION_NAME=tt;init(){this.extensionName=tt,this.propertyType="MappingList",this.parentTypes=[U.PRIMITIVE]}getDefaults(){return Object.assign(super.getDefaults(),{mappings:new me})}addMapping(t){return this.addRef("mappings",t)}removeMapping(t){return this.removeRef("mappings",t)}listMappings(){return this.listRefs("mappings")}},Ed=class extends ne{static EXTENSION_NAME=tt;init(){this.extensionName=tt,this.propertyType="Variant",this.parentTypes=["MappingList"]}},pw=class extends be{extensionName=tt;static EXTENSION_NAME=tt;createMappingList(){return new hw(this.document.getGraph())}createVariant(t=""){return new Ed(this.document.getGraph(),t)}createMapping(){return new fw(this.document.getGraph())}listVariants(){return Array.from(this.properties).filter(t=>t instanceof Ed)}read(t){let e=t.jsonDoc;if(!e.json.extensions||!e.json.extensions.KHR_materials_variants)return this;let s=(e.json.extensions.KHR_materials_variants.variants||[]).map(r=>this.createVariant().setName(r.name||""));return(e.json.meshes||[]).forEach((r,a)=>{let n=t.meshes[a];(r.primitives||[]).forEach((i,o)=>{if(!i.extensions||!i.extensions.KHR_materials_variants)return;let c=this.createMappingList(),l=i.extensions[tt];for(let d of l.mappings){let f=this.createMapping();d.material!==void 0&&f.setMaterial(t.materials[d.material]);for(let b of d.variants||[])f.addVariant(s[b]);c.addMapping(f)}n.listPrimitives()[o].setExtension(tt,c)})}),this}write(t){let e=t.jsonDoc,s=this.listVariants();if(!s.length)return this;let r=[],a=new Map;for(let n of s)a.set(n,r.length),r.push(t.createPropertyDef(n));for(let n of this.document.getRoot().listMeshes()){let i=t.meshIndexMap.get(n);n.listPrimitives().forEach((o,c)=>{let l=o.getExtension(tt);if(!l)return;let d=t.jsonDoc.json.meshes[i].primitives[c],f=l.listMappings().map(b=>{let m=t.createPropertyDef(b),p=b.getMaterial();return p&&(m.material=t.materialIndexMap.get(p)),m.variants=b.listVariants().map(u=>a.get(u)),m});d.extensions=d.extensions||{},d.extensions[tt]={mappings:f}})}return e.json.extensions=e.json.extensions||{},e.json.extensions[tt]={variants:r},this}},{G:bw}=dt,gw=class extends ne{static EXTENSION_NAME=Zt;init(){this.extensionName=Zt,this.propertyType="Volume",this.parentTypes=[U.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{thicknessFactor:0,thicknessTexture:null,thicknessTextureInfo:new xe(this.graph,"thicknessTexture"),attenuationDistance:1/0,attenuationColor:[1,1,1]})}getThicknessFactor(){return this.get("thicknessFactor")}setThicknessFactor(t){return this.set("thicknessFactor",t)}getThicknessTexture(){return this.getRef("thicknessTexture")}getThicknessTextureInfo(){return this.getRef("thicknessTexture")?this.getRef("thicknessTextureInfo"):null}setThicknessTexture(t){return this.setRef("thicknessTexture",t,{channels:bw})}getAttenuationDistance(){return this.get("attenuationDistance")}setAttenuationDistance(t){return this.set("attenuationDistance",t)}getAttenuationColor(){return this.get("attenuationColor")}setAttenuationColor(t){return this.set("attenuationColor",t)}},mw=class extends be{static EXTENSION_NAME=Zt;extensionName=Zt;prereadTypes=[U.MESH];prewriteTypes=[U.MESH];createVolume(){return new gw(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_volume){let i=this.createVolume();t.materials[n].setExtension(Zt,i);let o=a.extensions[Zt];if(o.extras&&i.setExtras(o.extras),o.thicknessFactor!==void 0&&i.setThicknessFactor(o.thicknessFactor),o.attenuationDistance!==void 0&&i.setAttenuationDistance(o.attenuationDistance),o.attenuationColor!==void 0&&i.setAttenuationColor(o.attenuationColor),o.thicknessTexture!==void 0){let c=o.thicknessTexture,l=t.textures[r[c.index].source];i.setThicknessTexture(l),t.setTextureInfo(i.getThicknessTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(Zt);if(r){let a=t.materialIndexMap.get(s),n=e.json.materials[a],i=t.createPropertyDef(r);if(n.extensions=n.extensions||{},n.extensions[Zt]=i,r.getThicknessFactor()>0&&(i.thicknessFactor=r.getThicknessFactor()),Number.isFinite(r.getAttenuationDistance())&&(i.attenuationDistance=r.getAttenuationDistance()),Se.eq(r.getAttenuationColor(),[1,1,1])||(i.attenuationColor=r.getAttenuationColor()),r.getThicknessTexture()){let o=r.getThicknessTexture(),c=r.getThicknessTextureInfo();i.thicknessTexture=t.createTextureInfoDef(o,c)}}}),this}},yw=class extends be{extensionName=cd;static EXTENSION_NAME=cd;read(t){return this}write(t){return this}},Hi=class extends be{extensionName=ld;static EXTENSION_NAME=ld;read(t){return this}write(t){return this}},ww=class extends ne{static EXTENSION_NAME=es;init(){this.extensionName=es,this.propertyType="Visibility",this.parentTypes=[U.NODE]}getDefaults(){return Object.assign(super.getDefaults(),{visible:!0})}getVisible(){return this.get("visible")}setVisible(t){return this.set("visible",t)}},vw=class extends be{static EXTENSION_NAME=es;extensionName=es;createVisibility(){return new ww(this.document.getGraph())}read(t){return(t.jsonDoc.json.nodes||[]).forEach((e,s)=>{if(e.extensions&&e.extensions.KHR_node_visibility){let r=this.createVisibility();t.nodes[s].setExtension(es,r);let a=e.extensions[es];a.visible!==void 0&&r.setVisible(a.visible)}}),this}write(t){let e=t.jsonDoc;for(let s of this.document.getRoot().listNodes()){let r=s.getExtension(es);if(!r)continue;let a=t.nodeIndexMap.get(s),n=e.json.nodes[a];n.extensions=n.extensions||{},n.extensions[es]={visible:r.getVisible()}}return this}};function xw(t){return t.vkFormat>0&&t.vkFormat<=123}function Td(t){let e=t.vkFormat===1000066e3&&t.dataFormatDescriptor[0].colorModel===167;return t.vkFormat===0||e}var kw=class{match(t){return t[0]===171&&t[1]===75&&t[2]===84&&t[3]===88&&t[4]===32&&t[5]===50&&t[6]===48&&t[7]===187&&t[8]===13&&t[9]===10&&t[10]===26&&t[11]===10}getSize(t){let e=_a(t);return[e.pixelWidth,e.pixelHeight]}getChannels(t){let e=_a(t),s=e.dataFormatDescriptor[0];if(xw(e))return s.samples.length;if(Td(e))switch(s.colorModel){case 163:return s.samples.length===2&&(s.samples[1].channelType&15)===15?4:3;case 166:return(s.samples[0].channelType&15)===3?4:3;default:throw new Error(`Unexpected KTX2 colorModel, "${s.colorModel}".`)}throw new Error(`Unexpected KTX2 vkFormat, "${e.vkFormat}".`)}getVRAMByteLength(t){let e=_a(t),s=0;if(Td(e)){let r=this.getChannels(t)>3;for(let a=0;a<e.levels.length;a++){let n=e.levels[a];if(n.uncompressedByteLength)s+=n.uncompressedByteLength;else{let i=Math.max(1,Math.floor(e.pixelWidth/Math.pow(2,a))),o=Math.max(1,Math.floor(e.pixelHeight/Math.pow(2,a))),c=r?16:8;s+=i/4*(o/4)*c}}}else for(let r of e.levels)e.supercompressionScheme===0?s+=r.levelData.byteLength:s+=r.uncompressedByteLength;return s}},Mw=class extends be{static EXTENSION_NAME=Na;extensionName=Na;prereadTypes=[U.TEXTURE];static register(){gt.registerFormat("image/ktx2",new kw)}preread(t){return t.jsonDoc.json.textures&&t.jsonDoc.json.textures.forEach(e=>{e.extensions&&e.extensions.KHR_texture_basisu&&(e.source=e.extensions[Na].source)}),this}read(t){return this}write(t){let e=t.jsonDoc;return this.document.getRoot().listTextures().forEach(s=>{if(s.getMimeType()==="image/ktx2"){let r=t.imageIndexMap.get(s);e.json.textures.forEach(a=>{a.source===r&&(a.extensions=a.extensions||{},a.extensions[Na]={source:a.source},delete a.source)})}}),this}},Sw=class extends ne{static EXTENSION_NAME=ts;init(){this.extensionName=ts,this.propertyType="Transform",this.parentTypes=[U.TEXTURE_INFO]}getDefaults(){return Object.assign(super.getDefaults(),{offset:[0,0],rotation:0,scale:[1,1],texCoord:null})}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getRotation(){return this.get("rotation")}setRotation(t){return this.set("rotation",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getTexCoord(){return this.get("texCoord")}setTexCoord(t){return this.set("texCoord",t)}},Ew=class extends be{extensionName=ts;static EXTENSION_NAME=ts;createTransform(){return new Sw(this.document.getGraph())}read(t){for(let[e,s]of Array.from(t.textureInfos.entries())){if(!s.extensions||!s.extensions.KHR_texture_transform)continue;let r=this.createTransform(),a=s.extensions[ts];a.offset!==void 0&&r.setOffset(a.offset),a.rotation!==void 0&&r.setRotation(a.rotation),a.scale!==void 0&&r.setScale(a.scale),a.texCoord!==void 0&&r.setTexCoord(a.texCoord),e.setExtension(ts,r)}return this}write(t){let e=Array.from(t.textureInfoDefMap.entries());for(let[s,r]of e){let a=s.getExtension(ts);if(!a)continue;r.extensions=r.extensions||{};let n={},i=Se.eq;i(a.getOffset(),[0,0])||(n.offset=a.getOffset()),a.getRotation()!==0&&(n.rotation=a.getRotation()),i(a.getScale(),[1,1])||(n.scale=a.getScale()),a.getTexCoord()!=null&&(n.texCoord=a.getTexCoord()),r.extensions[ts]=n}return this}},Tw=[U.ROOT,U.SCENE,U.NODE,U.MESH,U.MATERIAL,U.TEXTURE,U.ANIMATION],Aw=class extends ne{static EXTENSION_NAME=ut;init(){this.extensionName=ut,this.propertyType="Packet",this.parentTypes=Tw}getDefaults(){return Object.assign(super.getDefaults(),{context:{},properties:{}})}getContext(){return this.get("context")}setContext(t){return this.set("context",{...t})}listProperties(){return Object.keys(this.get("properties"))}getProperty(t){let e=this.get("properties");return t in e?e[t]:null}setProperty(t,e){this._assertContext(t);let s={...this.get("properties")};return e?s[t]=e:delete s[t],this.set("properties",s)}toJSONLD(){return{"@context":Di(this.get("context")),...Di(this.get("properties"))}}fromJSONLD(t){t=Di(t);let e=t["@context"];return e&&this.set("context",e),delete t["@context"],this.set("properties",t)}_assertContext(t){if(!(t.split(":")[0]in this.get("context")))throw new Error(`${ut}: Missing context for term, "${t}".`)}};function Di(t){return JSON.parse(JSON.stringify(t))}var _w=class extends be{extensionName=ut;static EXTENSION_NAME=ut;createPacket(){return new Aw(this.document.getGraph())}listPackets(){return Array.from(this.properties)}read(t){let e=t.jsonDoc.json.extensions?.[ut];if(!e||!e.packets)return this;let s=t.jsonDoc.json,r=this.document.getRoot(),a=e.packets.map(o=>this.createPacket().fromJSONLD(o)),n=[[s.asset],s.scenes,s.nodes,s.meshes,s.materials,s.images,s.animations],i=[[r],r.listScenes(),r.listNodes(),r.listMeshes(),r.listMaterials(),r.listTextures(),r.listAnimations()];for(let o=0;o<n.length;o++){let c=n[o]||[];for(let l=0;l<c.length;l++){let d=c[l];if(d.extensions&&d.extensions.KHR_xmp_json_ld){let f=d.extensions[ut];i[o][l].setExtension(ut,a[f.packet])}}}return this}write(t){let{json:e}=t.jsonDoc,s=[];for(let r of this.properties){s.push(r.toJSONLD());for(let a of r.listParents()){let n;switch(a.propertyType){case U.ROOT:n=e.asset;break;case U.SCENE:n=e.scenes[t.sceneIndexMap.get(a)];break;case U.NODE:n=e.nodes[t.nodeIndexMap.get(a)];break;case U.MESH:n=e.meshes[t.meshIndexMap.get(a)];break;case U.MATERIAL:n=e.materials[t.materialIndexMap.get(a)];break;case U.TEXTURE:n=e.images[t.imageIndexMap.get(a)];break;case U.ANIMATION:n=e.animations[t.animationIndexMap.get(a)];break;default:n=null,this.document.getLogger().warn(`[${ut}]: Unsupported parent property, "${a.propertyType}"`);break}n&&(n.extensions=n.extensions||{},n.extensions[ut]={packet:s.length-1})}}return s.length>0&&(e.extensions=e.extensions||{},e.extensions[ut]={packets:s}),this}},Iw=[l0,d0,v0,k0,A0,R0,F0,j0,U0,G0,q0,X0,iw,ew,lw,uw,pw,mw,yw,Hi,vw,Mw,Ew,_w],YE=[cy,Ki,Vi,By,i0,c0,...Iw];var bT=(function(){var t="b9H79Tebbbe9ok9Geueu9Geub9Gbb9Gruuuuuuueu9Gvuuuuueu9Gduueu9Gluuuueu9Gvuuuuub9Gouuuuuub9Gluuuub9Giuuueui8AYdilveoveovrrwrrDDoDrbqqbelve9Weiiviebeoweuec;G:Qdkr:nlAo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8F9TW79O9V9Wt9FW9U9J9V9KW9wWVtW949c919M9MWV9mW4W2be8A9TW79O9V9Wt9FW9U9J9V9KW9wWVtW949c919M9MWVbd8F9TW79O9V9Wt9FW9U9J9V9KW9wWVtW949c919M9MWV9c9V919U9KbiE9TW79O9V9Wt9FW9U9J9V9KW9wWVtW949wWV79P9V9UblY9TW79O9V9Wt9FW9U9J9V9KW69U9KW949c919M9MWVbv8E9TW79O9V9Wt9FW9U9J9V9KW69U9KW949c919M9MWV9c9V919U9Kbo8A9TW79O9V9Wt9FW9U9J9V9KW69U9KW949wWV79P9V9UbrE9TW79O9V9Wt9FW9U9J9V9KW69U9KW949tWG91W9U9JWbwa9TW79O9V9Wt9FW9U9J9V9KW69U9KW949tWG91W9U9JW9c9V919U9KbDL9TW79O9V9Wt9FW9U9J9V9KWS9P2tWV9p9JtbqK9TW79O9V9Wt9FW9U9J9V9KWS9P2tWV9r919HtbkL9TW79O9V9Wt9FW9U9J9V9KWS9P2tWVT949WbxE9TW79O9V9Wt9F9V9Wt9P9T9P96W9wWVtW94J9H9J9OWbsa9TW79O9V9Wt9F9V9Wt9P9T9P96W9wWVtW94J9H9J9OW9ttV9P9Wbza9TW79O9V9Wt9F9V9Wt9P9T9P96W9wWVtW94SWt9J9O9sW9T9H9WbHK9TW79O9V9Wt9F79W9Ht9P9H29t9VVt9sW9T9H9WbOl79IV9RbCDwebcekdKLqN9OYdbk:Bhdhud9:8Jjjjjbc;qw9Rgr8KjjjjbcbhwdnaeTmbabcbyd;C:kjjbaoaocb9iEgDc:GeV86bbarc;adfcbcjdz:wjjjb8AdnaiTmbarc;adfadalz:vjjjb8Akarc;abfalfcbcbcjdal9RalcFe0Ez:wjjjb8Aarc;abfarc;adfalz:vjjjb8AarcUf9cb83ibarc8Wf9cb83ibarcyf9cb83ibarcaf9cb83ibarcKf9cb83ibarczf9cb83ibar9cb83iwar9cb83ibcj;abal9Uc;WFbGcjdalca0Ehqdnaicd6mbavcd9imbaDTmbadcefhkaqci2gxal2hmarc;alfclfhParc;qlfceVhsarc;qofclVhzarc;qofcKfhHarc;qofczfhOcbhAincdhCcbhodnavci6mbaH9cb83ibaO9cb83ibar9cb83i;yoar9cb83i;qoadaAfgoybbhXcbhQincbhwcbhLdninaoalfhKaoybbgYaX7aLVhLawcP0meaKhoaYhXawcefgwaQfai6mbkkcbhXarc;qofhwincwh8AcwhEdnaLaX93gocFeGg3cs0mbclhEa3ci0mba3cb9hcethEkdnaocw4cFeGg3cs0mbclh8Aa3ci0mba3cb9hceth8Aka8AaEfh3awydbh5cwh8AcwhEdnaocz4cFeGg8Ecs0mbclhEa8Eci0mba8Ecb9hcethEka3a5fh3dnaocFFFFb0mbclh8AaocFFF8F0mbaocFFFr0ceth8Akawa3aEfa8AfBdbawclfhwaXcefgXcw9hmbkaKhoaYhXaQczfgQai6mbkcbhocehwazhLinawaoaLydbarc;qofaocdtfydb6EhoaLclfhLawcefgwcw9hmbkcihCkcbh3arc;qlfcbcjdz:wjjjb8Aarc;alfcwfcbBdbar9cb83i;alaoclth8Fadhaaqhhakh5inarc;qlfadcba3cufgoaoa30Eal2falz:vjjjb8Aaiahaiah6Ehgdnaqaia39Ra3aqfai6EgYcsfc9WGgoaY9nmbarc;qofaYfcbaoaY9Rz:wjjjb8Akada3al2fh8Jcbh8Kina8Ka8FVcl4hQarc;alfa8Kcdtfh8LaAh8Mcbh8Nina8NaAfhwdndndndndndna8KPldebidkasa8Mc98GgLfhoa5aLfh8Aarc;qlfawc98GgLfRbbhXcwhwinaoRbbawtaXVhXaocefhoawcwfgwca9hmbkaYTmla8Ncith8Ea8JaLfhEcbhKinaERbbhLcwhoa8AhwinawRbbaotaLVhLawcefhwaocwfgoca9hmbkarc;qofaKfaLaX7aQ93a8E486bba8Aalfh8AaEalfhEaLhXaKcefgKaY9hmbxlkkaYTmia8Mc9:Ghoa8NcitcwGhEarc;qlfawceVfRbbcwtarc;qlfawc9:GfRbbVhLarc;qofhwaghXinawa5aofRbbcwtaaaofRbbVg8AaL9RgLcetaLcztcz91cs47cFFiGaE486bbaoalfhoawcefhwa8AhLa3aXcufgX9hmbxikkaYTmda8Jawfhoarc;qlfawfRbbhLarc;qofhwaghXinawaoRbbg8AaL9RgLcetaLcKtcK91cr4786bbawcefhwaoalfhoa8AhLa3aXcufgX9hmbxdkkaYTmeka8LydbhEcbhKarc;qofhoincdhLcbhwinaLaoawfRbbcb9hfhLawcefgwcz9hmbkclhXcbhwinaXaoawfRbbcd0fhXawcefgwcz9hmbkcwh8Acbhwina8AaoawfRbbcP0fh8Aawcefgwcz9hmbkaLaXaLaX6Egwa8Aawa8A6Egwczawcz6EaEfhEaoczfhoaKczfgKaY6mbka8LaEBdbka8Mcefh8Ma8Ncefg8Ncl9hmbka8Kcefg8KaC9hmbkaaamfhaahaxfhha5amfh5a3axfg3ai6mbkcbhocehwaPhLinawaoaLydbarc;alfaocdtfydb6EhoaLclfhLawcefgXhwaCaX9hmbkaraAcd4fa8FcdVaoaocdSE86bbaAclfgAal6mbkkabaefh8Kabcefhoalcd4gecbaDEhkadcefhOarc;abfceVhHcbhmdndninaiam9nmearc;qofcbcjdz:wjjjb8Aa8Kao9Rak6mdadamal2gwfhxcbh8JaOawfhzaocbakz:wjjjbghakfh5aqaiam9Ramaqfai6Egscsfgocl4cifcd4hCaoc9WGg8LThPindndndndndndndndndndnaDTmbara8Jcd4fRbbgLciGPlbedlbkasTmdaxa8Jfhoarc;abfa8JfRbbhLarc;qofhwashXinawaoRbbg8AaL9RgLcetaLcKtcK91cr4786bbawcefhwaoalfhoa8AhLaXcufgXmbxikkasTmia8JcitcwGhEarc;abfa8JceVfRbbcwtarc;abfa8Jc9:GgofRbbVhLaxaofhoarc;qofhwashXinawao8Vbbg8AaL9RgLcetaLcztcz91cs47cFFiGaE486bbawcefhwaoalfhoa8AhLaXcufgXmbxdkkaHa8Jc98GgEfhoazaEfh8Aarc;abfaEfRbbhXcwhwinaoRbbawtaXVhXaocefhoawcwfgwca9hmbkasTmbaLcl4hYa8JcitcKGh3axaEfhEcbhKinaERbbhLcwhoa8AhwinawRbbaotaLVhLawcefhwaocwfgoca9hmbkarc;qofaKfaLaX7aY93a3486bba8Aalfh8AaEalfhEaLhXaKcefgKas9hmbkkaDmbcbhoxlka8LTmbcbhodninarc;qofaofgwcwf8Pibaw8Pib:e9qTmeaoczfgoa8L9pmdxbkkdnavmbcehoxikcbhEaChKaChYinarc;qofaEfgocwf8Pibhyao8Pibh8PcdhLcbhwinaLaoawfRbbcb9hfhLawcefgwcz9hmbkclhXcbhwinaXaoawfRbbcd0fhXawcefgwcz9hmbkcwh8Acbhwina8AaoawfRbbcP0fh8Aawcefgwcz9hmbkaLaXaLaX6Egoa8Aaoa8A6Egoczaocz6EaYfhYaocucbaya8P:e9cb9sEgwaoaw6EaKfhKaEczfgEa8L9pmdxbkkaha8Jcd4fgoaoRbbcda8JcetcoGtV86bbxikdnaKas6mbaYas6mbaha8Jcd4fgoaoRbbcia8JcetcoGtV86bba8Ka59Ras6mra5arc;qofasz:vjjjbasfh5xikaKaY9phokaha8Jcd4fgwawRbbaoa8JcetcoGtV86bbka8Ka59RaC6mla5cbaCz:wjjjbgAaCfhYdndna8LmbaPhoxekdna8KaY9RcK9pmbaPhoxekaocdtc:q1jjbfcj1jjbaDEg5ydxggcetc;:FFFeGh8Fcuh3cuagtcu7cFeGhacbh8Marc;qofhLinarc;qofa8MfhQczhEdndndnagPDbeeeeeeedekcucbaQcwf8PibaQ8Pib:e9cb9sEhExekcbhoa8FhEinaEaaaLaofRbb9nfhEaocefgocz9hmbkkcih8Ecbh8Ainczhwdndndna5a8AcdtfydbgKPDbeeeeeeedekcucbaQcwf8PibaQ8Pib:e9cb9sEhwxekaKcetc;:FFFeGhwcuaKtcu7cFeGhXcbhoinawaXaLaofRbb9nfhwaocefgocz9hmbkkdndnawaE6mbaKa39hmeawaE9hmea5a8EcdtfydbcwSmeka8Ah8EawhEka8Acefg8Aci9hmbkaAa8Mco4fgoaoRbba8Ea8Mci4coGtV86bbdndndna5a8Ecdtfydbg3PDdbbbbbbbebkdncwa39Tg8ETmbcua3tcu7hwdndna3ceSmbcbh8NaLhQinaQhoa8Eh8AcbhXinaoRbbgEawcFeGgKaEaK6EaXa3tVhXaocefhoa8Acufg8AmbkaYaX86bbaQa8EfhQaYcefhYa8Na8Efg8Ncz6mbxdkkcbh8NaLhQinaQhoa8Eh8AcbhXinaoRbbgEawcFeGgKaEaK6EaXcetVhXaocefhoa8Acufg8AmbkaYaX:T9cFe:d9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:9ca188bbaQa8EfhQaYcefhYa8Na8Efg8Ncz6mbkkcbhoinaYaLaofRbbgX86bbaYaXawcFeG9pfhYaocefgocz9hmbxikkdna3ceSmbinaYcb86bbaYcefhYxbkkinaYcb86bbaYcefhYxbkkaYaQ8Pbb83bbaYcwfaQcwf8Pbb83bbaYczfhYka8Mczfg8Ma8L9pgomeaLczfhLa8KaY9RcK9pmbkkaoTmlaYh5aYTmlka8Jcefg8Jal9hmbkarc;abfaxascufal2falz:vjjjb8Aasamfhma5hoa5mbkcbhwxdkdna8Kao9RakalfgwcKcaaDEgLawaL0EgX9pmbcbhwxdkdnawaL9pmbaocbaXaw9Rgwz:wjjjbawfhokaoarc;adfalz:vjjjbalfhodnaDTmbaoaraez:vjjjbaefhokaoab9Rhwxekcbhwkarc;qwf8Kjjjjbawk5babaeadaialcdcbyd;C:kjjbz:bjjjbk9reduaecd4gdaefgicaaica0Eabcj;abae9Uc;WFbGcjdaeca0Egifcufai9Uae2aiadfaicl4cifcd4f2fcefkmbcbabBd;C:kjjbk:Ese5u8Jjjjjbc;ae9Rgl8Kjjjjbcbhvdnaici9UgocHfae0mbabcbyd;m:kjjbgrc;GeV86bbalc;abfcFecjez:wjjjb8AalcUfgw9cu83ibalc8WfgD9cu83ibalcyfgq9cu83ibalcafgk9cu83ibalcKfgx9cu83ibalczfgm9cu83ibal9cu83iwal9cu83ibabaefc9WfhPabcefgsaofhednaiTmbcmcsarcb9kgzEhHcbhOcbhAcbhCcbhXcbhQindnaeaP9nmbcbhvxikaQcufhvadaCcdtfgLydbhKaLcwfydbhYaLclfydbh8AcbhEdndndninalc;abfavcsGcitfgoydlh3dndndnaoydbgoaK9hmba3a8ASmekdnaoa8A9hmba3aY9hmbaEcefhExekaoaY9hmea3aK9hmeaEcdfhEkaEc870mdaXcufhvaLaEciGcx2goc;i1jjbfydbcdtfydbh3aLaoc;e1jjbfydbcdtfydbh8AaLaoc;a1jjbfydbcdtfydbhKcbhodnindnalavcsGcdtfydba39hmbaohYxdkcuhYavcufhvaocefgocz9hmbkkaOa3aOSgvaYce9iaYaH9oVgoGfhOdndndncbcsavEaYaoEgvcs9hmbarce9imba3a3aAa3cefaASgvEgAcefSmecmcsavEhvkasavaEcdtc;WeGV86bbavcs9hmea3aA9Rgvcetavc8F917hvinaeavcFb0crtavcFbGV86bbaecefheavcje6hoavcr4hvaoTmbka3hAxvkcPhvasaEcdtcPV86bba3hAkavTmiavaH9omicdhocehEaQhYxlkavcufhvaEclfgEc;ab9hmbkkdnaLceaYaOSceta8AaOSEcx2gvc;a1jjbfydbcdtfydbgKTaLavc;e1jjbfydbcdtfydbg8AceSGaLavc;i1jjbfydbcdtfydbg3cdSGaOcb9hGazGg5ce9hmbaw9cu83ibaD9cu83ibaq9cu83ibak9cu83ibax9cu83ibam9cu83ibal9cu83iwal9cu83ibcbhOkcbhEaXcufgvhodnindnalaocsGcdtfydba8A9hmbaEhYxdkcuhYaocufhoaEcefgEcz9hmbkkcbhodnindnalavcsGcdtfydba39hmbaohExdkcuhEavcufhvaocefgocz9hmbkkaOaKaOSg8EfhLdndnaYcm0mbaYcefhYxekcbcsa8AaLSgvEhYaLavfhLkdndnaEcm0mbaEcefhExekcbcsa3aLSgvEhEaLavfhLkc9:cua8EEh8FcbhvaEaYcltVgacFeGhodndndninavc:W1jjbfRbbaoSmeavcefgvcz9hmbxdkka5aKaO9havcm0VVmbasavc;WeV86bbxekasa8F86bbaeaa86bbaecefhekdna8EmbaKaA9Rgvcetavc8F917hvinaeavcFb0gocrtavcFbGV86bbavcr4hvaecefheaombkaKhAkdnaYcs9hmba8AaA9Rgvcetavc8F917hvinaeavcFb0gocrtavcFbGV86bbavcr4hvaecefheaombka8AhAkdnaEcs9hmba3aA9Rgvcetavc8F917hvinaeavcFb0gocrtavcFbGV86bbavcr4hvaecefheaombka3hAkalaXcdtfaKBdbaXcefcsGhvdndnaYPzbeeeeeeeeeeeeeebekalavcdtfa8ABdbaXcdfcsGhvkdndnaEPzbeeeeeeeeeeeeeebekalavcdtfa3BdbavcefcsGhvkcihoalc;abfaQcitfgEaKBdlaEa8ABdbaQcefcsGhYcdhEavhXaLhOxekcdhoalaXcdtfa3BdbcehEaXcefcsGhXaQhYkalc;abfaYcitfgva8ABdlava3Bdbalc;abfaQaEfcsGcitfgva3BdlavaKBdbascefhsaQaofcsGhQaCcifgCai6mbkkdnaeaP9nmbcbhvxekcbhvinaeavfavc:W1jjbfRbb86bbavcefgvcz9hmbkaeab9Ravfhvkalc;aef8KjjjjbavkZeeucbhddninadcefgdc8F0meceadtae6mbkkadcrfcFeGcr9Uci2cdfabci9U2cHfkmbcbabBd;m:kjjbk:Adewu8Jjjjjbcz9Rhlcbhvdnaicvfae0mbcbhvabcbRb;m:kjjbc;qeV86bbal9cb83iwabcefhoabaefc98fhrdnaiTmbcbhwcbhDindnaoar6mbcbskadaDcdtfydbgqalcwfawaqav9Rgvavc8F91gv7av9Rc507gwcdtfgkydb9Rgvc8E91c9:Gavcdt7awVhvinaoavcFb0gecrtavcFbGV86bbavcr4hvaocefhoaembkakaqBdbaqhvaDcefgDai9hmbkkdnaoar9nmbcbskaocbBbbaoab9RclfhvkavkBeeucbhddninadcefgdc8F0meceadtae6mbkkadcwfcFeGcr9Uab2cvfk:bvli99dui99ludnaeTmbcuadcetcuftcu7:Zhvdndncuaicuftcu7:ZgoJbbbZMgr:lJbbb9p9DTmbar:Ohwxekcjjjj94hwkcbhicbhDinalclfIdbgrJbbbbJbbjZalIdbgq:lar:lMalcwfIdbgk:lMgr:varJbbbb9BEgrNhxaqarNhrdndnakJbbbb9GTmbaxhqxekJbbjZar:l:tgqaq:maxJbbbb9GEhqJbbjZax:l:tgxax:marJbbbb9GEhrkdndnalcxfIdbgxJbbj:;axJbbj:;9GEgkJbbjZakJbbjZ9FEavNJbbbZJbbb:;axJbbbb9GEMgx:lJbbb9p9DTmbax:Ohmxekcjjjj94hmkdndnaqJbbj:;aqJbbj:;9GEgxJbbjZaxJbbjZ9FEaoNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:OhPxekcjjjj94hPkdndnarJbbj:;arJbbj:;9GEgqJbbjZaqJbbjZ9FEaoNJbbbZJbbb:;arJbbbb9GEMgr:lJbbb9p9DTmbar:Ohsxekcjjjj94hskdndnadcl9hmbabaifgzas86bbazcifam86bbazcdfaw86bbazcefaP86bbxekabaDfgzas87ebazcofam87ebazclfaw87ebazcdfaP87ebkalczfhlaiclfhiaDcwfhDaecufgembkkk;hlld99eud99eudnaeTmbdndncuaicuftcu7:ZgvJbbbZMgo:lJbbb9p9DTmbao:Ohixekcjjjj94hikaic;8FiGhrinabcofcicdalclfIdb:lalIdb:l9EgialcwfIdb:lalaicdtfIdb:l9EEgialcxfIdb:lalaicdtfIdb:l9EEgiarV87ebdndnJbbj:;JbbjZalaicdtfIdbJbbbb9DEgoalaicd7cdtfIdbJ;Zl:1ZNNgwJbbj:;awJbbj:;9GEgDJbbjZaDJbbjZ9FEavNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohqxekcjjjj94hqkabcdfaq87ebdndnalaicefciGcdtfIdbJ;Zl:1ZNaoNgwJbbj:;awJbbj:;9GEgDJbbjZaDJbbjZ9FEavNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohqxekcjjjj94hqkabaq87ebdndnaoalaicufciGcdtfIdbJ;Zl:1ZNNgoJbbj:;aoJbbj:;9GEgwJbbjZawJbbjZ9FEavNJbbbZJbbb:;aoJbbbb9GEMgo:lJbbb9p9DTmbao:Ohixekcjjjj94hikabclfai87ebabcwfhbalczfhlaecufgembkkk;3viDue99eu8Jjjjjbcjd9Rgo8Kjjjjbadcd4hrdndndndnavcd9hmbadcl6meaohwarhDinawc:CuBdbawclfhwaDcufgDmbkaeTmiadcl6mdarcdthqalhkcbhxinaohwakhDarhminawawydbgPcbaDIdbgs:8cL4cFeGc:cufasJbbbb9BEgzaPaz9kEBdbaDclfhDawclfhwamcufgmmbkakaqfhkaxcefgxaeSmixbkkaeTmdxekaeTmekarcdthkavce9hhqadcl6hdcbhxindndndnaqmbadmdc:CuhDalhwarhminaDcbawIdbgs:8cL4cFeGc:cufasJbbbb9BEgPaDaP9kEhDawclfhwamcufgmmbxdkkc:CuhDdndnavPleddbdkadmdaohwalhmarhPinawcbamIdbgs:8cL4cFeGgzc;:bazc;:b0Ec:cufasJbbbb9BEBdbamclfhmawclfhwaPcufgPmbxdkkadmecbhwarhminaoawfcbalawfIdbgs:8cL4cFeGgPc8AaPc8A0Ec:cufasJbbbb9BEBdbawclfhwamcufgmmbkkadmbcbhwarhPinaDhmdnavceSmbaoawfydbhmkdndnalawfIdbgscjjj;8iamai9RcefgmcLt9R::NJbbbZJbbb:;asJbbbb9GEMgs:lJbbb9p9DTmbas:Ohzxekcjjjj94hzkabawfazcFFFrGamcKtVBdbawclfhwaPcufgPmbkkabakfhbalakfhlaxcefgxae9hmbkkaocjdf8Kjjjjbk;YqdXui998Jjjjjbc:qd9Rgv8Kjjjjbavc:Sefcbc;Kbz:wjjjb8AcbhodnadTmbcbhoaiTmbdndnabaeSmbaehrxekavcuadcdtgwadcFFFFi0Ecbyd;u:kjjbHjjjjbbgrBd:SeavceBd:mdaraeawz:vjjjb8Akavc:GefcwfcbBdbav9cb83i:Geavc:Gefaradaiavc:Sefz:ojjjbavyd:GehDadci9Ugqcbyd;u:kjjbHjjjjbbheavc:Sefavyd:mdgkcdtfaeBdbavakcefgwBd:mdaecbaqz:wjjjbhxavc:SefawcdtfcuaicdtaicFFFFi0Ecbyd;u:kjjbHjjjjbbgmBdbavakcdfgPBd:mdalc;ebfhsaDheamhwinawalIdbasaeydbgzcwazcw6EcdtfIdbMUdbaeclfheawclfhwaicufgimbkavc:SefaPcdtfcuaqcdtadcFFFF970Ecbyd;u:kjjbHjjjjbbgPBdbdnadci6mbarheaPhwaqhiinawamaeydbcdtfIdbamaeclfydbcdtfIdbMamaecwfydbcdtfIdbMUdbaecxfheawclfhwaicufgimbkkakcifhoalc;ebfhHavc;qbfhOavheavyd:KehAavyd:OehCcbhzcbhwcbhXcehQinaehLcihkarawci2gKcdtfgeydbhsaeclfydbhdabaXcx2fgicwfaecwfydbgYBdbaiclfadBdbaiasBdbaxawfce86bbaOaYBdwaOadBdlaOasBdbaPawcdtfcbBdbdnazTmbcihkaLhiinaOakcdtfaiydbgeBdbakaeaY9haeas9haead9hGGfhkaiclfhiazcufgzmbkkaXcefhXcbhzinaCaAarazaKfcdtfydbcdtgifydbcdtfgYheaDaifgdydbgshidnasTmbdninaeydbawSmeaeclfheaicufgiTmdxbkkaeaYascdtfc98fydbBdbadadydbcufBdbkazcefgzci9hmbkdndnakTmbcuhwJbbbbh8Acbhdavyd:KehYavyd:OehKindndnaDaOadcdtfydbcdtgzfydbgembadcefhdxekadcs0hiamazfgsIdbhEasalcbadcefgdaiEcdtfIdbaHaecwaecw6EcdtfIdbMg3Udba3aE:th3aecdthiaKaYazfydbcdtfheinaPaeydbgzcdtfgsa3asIdbMgEUdbaEa8Aa8AaE9DgsEh8AazawasEhwaeclfheaic98fgimbkkadak9hmbkawcu9hmekaQaq9pmdindnaxaQfRbbmbaQhwxdkaqaQcefgQ9hmbxikkakczakcz6EhzaOheaLhOawcu9hmbkkaocdtavc:Seffc98fhedninaoTmeaeydbcbyd;q:kjjbH:bjjjbbaec98fheaocufhoxbkkavc:qdf8Kjjjjbk;IlevucuaicdtgvaicFFFFi0Egocbyd;u:kjjbHjjjjbbhralalyd9GgwcdtfarBdbalawcefBd9GabarBdbaocbyd;u:kjjbHjjjjbbhralalyd9GgocdtfarBdbalaocefBd9GabarBdlcuadcdtadcFFFFi0Ecbyd;u:kjjbHjjjjbbhralalyd9GgocdtfarBdbalaocefBd9GabarBdwabydbcbavz:wjjjb8Aadci9UhDdnadTmbabydbhoaehladhrinaoalydbcdtfgvavydbcefBdbalclfhlarcufgrmbkkdnaiTmbabydbhlabydlhrcbhvaihoinaravBdbarclfhralydbavfhvalclfhlaocufgombkkdnadci6mbabydlhrabydwhvcbhlinaecwfydbhoaeclfydbhdaraeydbcdtfgwawydbgwcefBdbavawcdtfalBdbaradcdtfgdadydbgdcefBdbavadcdtfalBdbaraocdtfgoaoydbgocefBdbavaocdtfalBdbaecxfheaDalcefgl9hmbkkdnaiTmbabydlheabydbhlinaeaeydbalydb9RBdbalclfhlaeclfheaicufgimbkkkQbabaeadaic;K1jjbz:njjjbkQbabaeadaic;m:jjjbz:njjjbk9DeeuabcFeaicdtz:wjjjbhlcbhbdnadTmbindnalaeydbcdtfgiydbcu9hmbaiabBdbabcefhbkaeclfheadcufgdmbkkabk:Vvioud9:du8Jjjjjbc;Wa9Rgl8Kjjjjbcbhvalcxfcbc;Kbz:wjjjb8AalcuadcitgoadcFFFFe0Ecbyd;u:kjjbHjjjjbbgrBdxalceBd2araeadaicez:tjjjbalcuaoadcjjjjoGEcbyd;u:kjjbHjjjjbbgwBdzadcdthednadTmbabhiinaiavBdbaiclfhiadavcefgv9hmbkkawaefhDalabBdwalawBdl9cbhqindnadTmbaq9cq9:hkarhvaDhiadheinaiav8Pibak1:NcFrG87ebavcwfhvaicdfhiaecufgembkkalclfaq:NceGcdtfydbhxalclfaq9ce98gq:NceGcdtfydbhmalc;Wbfcbcjaz:wjjjb8AaDhvadhidnadTmbinalc;Wbfav8VebcdtfgeaeydbcefBdbavcdfhvaicufgimbkkcbhvcbhiinalc;WbfavfgeydbhoaeaiBdbaoaifhiavclfgvcja9hmbkadhvdndnadTmbinalc;WbfaDamydbgicetf8VebcdtfgeaeydbgecefBdbaxaecdtfaiBdbamclfhmavcufgvmbkaq9cv9smdcbhvinabawydbcdtfavBdbawclfhwadavcefgv9hmbxdkkaq9cv9smekkclhvdninavc98Smealcxfavfydbcbyd;q:kjjbH:bjjjbbavc98fhvxbkkalc;Waf8Kjjjjbk:Jwliuo99iud9:cbhv8Jjjjjbca9Rgoczfcwfcbyd:8:kjjbBdbaocb8Pd:0:kjjb83izaocwfcbyd;i:kjjbBdbaocb8Pd;a:kjjb83ibaicd4hrdndnadmbJFFuFhwJFFuuhDJFFuuhqJFFuFhkJFFuuhxJFFuFhmxekarcdthPaehsincbhiinaoczfaifgzasaifIdbgwazIdbgDaDaw9EEUdbaoaifgzawazIdbgDaDaw9DEUdbaiclfgicx9hmbkasaPfhsavcefgvad9hmbkaoIdKhDaoIdwhwaoIdChqaoIdlhkaoIdzhxaoIdbhmkdnadTmbJbbbbJbFu9hJbbbbamax:tgmamJbbbb9DEgmakaq:tgkakam9DEgkawaD:tgwawak9DEgw:vawJbbbb9BEhwdnalmbarcdthoindndnaeclfIdbaq:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikai:S9cC:ghHdndnaeIdbax:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikaHai:S:ehHdndnaecwfIdbaD:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikabaHai:T9cy:g:e83ibaeaofheabcwfhbadcufgdmbxdkkarcdthoindndnaeIdbax:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikai:SgH9ca:gaH9cz:g9cjjj;4s:d:eaH9cFe:d:e9cF:bj;4:pj;ar:d9c:bd9:9c:p;G:d;4j:E;ar:d9cH9:9c;d;H:W:y:m:g;d;Hb:d9cv9:9c;j:KM;j:KM;j:Kd:dhOdndnaeclfIdbaq:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikai:SgH9ca:gaH9cz:g9cjjj;4s:d:eaH9cFe:d:e9cF:bj;4:pj;ar:d9c:bd9:9c:p;G:d;4j:E;ar:d9cH9:9c;d;H:W:y:m:g;d;Hb:d9cq9:9cM;j:KM;j:KM;jl:daO:ehOdndnaecwfIdbaD:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikabaOai:SgH9ca:gaH9cz:g9cjjj;4s:d:eaH9cFe:d:e9cF:bj;4:pj;ar:d9c:bd9:9c:p;G:d;4j:E;ar:d9cH9:9c;d;H:W:y:m:g;d;Hb:d9cC9:9c:KM;j:KM;j:KMD:d:e83ibaeaofheabcwfhbadcufgdmbkkk9teiucbcbyd;y:kjjbgeabcifc98GfgbBd;y:kjjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;teeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk:3eedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdxaialBdwaialBdlaialBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabk9teiucbcbyd;y:kjjbgeabcrfc94GfgbBd;y:kjjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik9:eiuZbhedndncbyd;y:kjjbgdaecztgi9nmbcuheadai9RcFFifcz4nbcuSmekadhekcbabae9Rcifc98Gcbyd;y:kjjbfgdBd;y:kjjbdnadZbcztge9nmbadae9RcFFifcz4nb8Akkk;Qddbcjwk;mdbbbbdbbblbbbwbbbbbbbebbbdbbblbbbwbbbbbbbbbbbbbbbb4:h9w9N94:P:gW:j9O:ye9Pbbbbbbebbbdbbbebbbdbbbbbbbdbbbbbbbebbbbbbb:l29hZ;69:9kZ;N;76Z;rg97Z;z;o9xZ8J;B85Z;:;u9yZ;b;k9HZ:2;Z9DZ9e:l9mZ59A8KZ:r;T3Z:A:zYZ79OHZ;j4::8::Y:D9V8:bbbb9s:49:Z8R:hBZ9M9M;M8:L;z;o8:;8:PG89q;x:J878R:hQ8::M:B;e87bbbbbbjZbbjZbbjZ:E;V;N8::Y:DsZ9i;H;68:xd;R8:;h0838:;W:NoZbbbb:WV9O8:uf888:9i;H;68:9c9G;L89;n;m9m89;D8Ko8:bbbbf:8tZ9m836ZS:2AZL;zPZZ818EZ9e:lxZ;U98F8:819E;68:FFuuFFuuFFuuFFuFFFuFFFuFbc;mqkzebbbebbbdbbb9G:vbb",e=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var s,r=WebAssembly.instantiate(a(t),{}).then(function(m){s=m.instance,s.exports.__wasm_call_ctors(),s.exports.meshopt_encodeVertexVersion(0),s.exports.meshopt_encodeIndexVersion(1)});function a(m){for(var p=new Uint8Array(m.length),u=0;u<m.length;++u){var g=m.charCodeAt(u);p[u]=g>96?g-97:g>64?g-39:g+4}for(var h=0,u=0;u<m.length;++u)p[h++]=p[u]<60?e[p[u]]:(p[u]-60)*64+p[++u];return p.buffer.slice(0,h)}function n(m){if(!m)throw new Error("Assertion failed")}function i(m){return new Uint8Array(m.buffer,m.byteOffset,m.byteLength)}function o(m,p,u,g){var h=s.exports.sbrk,y=h(p.length*4),w=h(u*4),v=new Uint8Array(s.exports.memory.buffer),x=i(p);v.set(x,y),g&&g(y,y,p.length,u);var T=m(w,y,p.length,u);v=new Uint8Array(s.exports.memory.buffer);var E=new Uint32Array(u);new Uint8Array(E.buffer).set(v.subarray(w,w+u*4)),x.set(v.subarray(y,y+p.length*4)),h(y-h(0));for(var A=0;A<p.length;++A)p[A]=E[p[A]];return[E,T]}function c(m,p,u,g){var h=s.exports.sbrk,y=h(u*4),w=h(u*g),v=new Uint8Array(s.exports.memory.buffer);v.set(i(p),w),m(y,w,u,g),v=new Uint8Array(s.exports.memory.buffer);var x=new Uint32Array(u);return new Uint8Array(x.buffer).set(v.subarray(y,y+u*4)),h(y-h(0)),x}function l(m,p,u,g,h){var y=s.exports.sbrk,w=y(p),v=y(g*h),x=new Uint8Array(s.exports.memory.buffer);x.set(i(u),v);var T=m(w,p,v,g,h),E=new Uint8Array(T);return E.set(x.subarray(w,w+T)),y(w-y(0)),E}function d(m){for(var p=0,u=0;u<m.length;++u){var g=m[u];p=p<g?g:p}return p}function f(m,p){if(n(p==2||p==4),p==4)return new Uint32Array(m.buffer,m.byteOffset,m.byteLength/4);var u=new Uint16Array(m.buffer,m.byteOffset,m.byteLength/2);return new Uint32Array(u)}function b(m,p,u,g,h,y,w){var v=s.exports.sbrk,x=v(u*g),T=v(u*y),E=new Uint8Array(s.exports.memory.buffer);E.set(i(p),T),m(x,u,g,h,T,w);var A=new Uint8Array(u*g);return A.set(E.subarray(x,x+u*g)),v(x-v(0)),A}return{ready:r,supported:!0,reorderMesh:function(m,p,u){var g=p?u?s.exports.meshopt_optimizeVertexCacheStrip:s.exports.meshopt_optimizeVertexCache:void 0;return o(s.exports.meshopt_optimizeVertexFetchRemap,m,d(m)+1,g)},reorderPoints:function(m,p){return n(m instanceof Float32Array),n(m.length%p==0),n(p>=3),c(s.exports.meshopt_spatialSortRemap,m,m.length/p,p*4)},encodeVertexBuffer:function(m,p,u){n(u>0&&u<=256),n(u%4==0);var g=s.exports.meshopt_encodeVertexBufferBound(p,u);return l(s.exports.meshopt_encodeVertexBuffer,g,m,p,u)},encodeIndexBuffer:function(m,p,u){n(u==2||u==4),n(p%3==0);var g=f(m,u),h=s.exports.meshopt_encodeIndexBufferBound(p,d(g)+1);return l(s.exports.meshopt_encodeIndexBuffer,h,g,p,4)},encodeIndexSequence:function(m,p,u){n(u==2||u==4);var g=f(m,u),h=s.exports.meshopt_encodeIndexSequenceBound(p,d(g)+1);return l(s.exports.meshopt_encodeIndexSequence,h,g,p,4)},encodeGltfBuffer:function(m,p,u,g){var h={ATTRIBUTES:this.encodeVertexBuffer,TRIANGLES:this.encodeIndexBuffer,INDICES:this.encodeIndexSequence};return n(h[g]),h[g](m,p,u)},encodeFilterOct:function(m,p,u,g){return n(u==4||u==8),n(g>=1&&g<=16),b(s.exports.meshopt_encodeFilterOct,m,p,u,g,16)},encodeFilterQuat:function(m,p,u,g){return n(u==8),n(g>=4&&g<=16),b(s.exports.meshopt_encodeFilterQuat,m,p,u,g,16)},encodeFilterExp:function(m,p,u,g,h){n(u>0&&u%4==0),n(g>=1&&g<=24);var y={Separate:0,SharedVector:1,SharedComponent:2,Clamped:3};return b(s.exports.meshopt_encodeFilterExp,m,p,u,g,u,h?y[h]:1)}}})();var Ca=(function(){var t="b9H79Tebbbe8Fv9Gbb9Gvuuuuueu9Giuuub9Geueu9Giuuueuikqbeeedddillviebeoweuec:W:Odkr;leDo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9KW9J9V9KW9wWVtW949c919M9MWVbeY9TW79O9V9Wt9F9KW9J9V9KW69U9KW949c919M9MWVbdE9TW79O9V9Wt9F9KW9J9V9KW69U9KW949tWG91W9U9JWbiL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9p9JtblK9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9r919HtbvL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVT949Wbol79IV9Rbrq:S86qdbk;jYi5ud9:du8Jjjjjbcj;kb9Rgv8Kjjjjbc9:hodnalTmbcuhoaiRbbgrc;WeGc:Ge9hmbarcsGgwce0mbc9:hoalcufadcd4cbawEgDadfgrcKcaawEgqaraq0Egk6mbaicefhxcj;abad9Uc;WFbGcjdadca0EhmaialfgPar9Rgoadfhsavaoadz1jjjbgzceVhHcbhOdndninaeaO9nmeaPax9RaD6mdamaeaO9RaOamfgoae6EgAcsfglc9WGhCabaOad2fhXaAcethQaxaDfhiaOaeaoaeao6E9RhLalcl4cifcd4hKazcj;cbfaAfhYcbh8AazcjdfhEaHh3incbhodnawTmbaxa8Acd4fRbbhokaocFeGh5cbh8Eazcj;cbfhqinaih8Fdndndndna5a8Ecet4ciGgoc9:fPdebdkaPa8F9RaA6mrazcj;cbfa8EaA2fa8FaAz1jjjb8Aa8FaAfhixdkazcj;cbfa8EaA2fcbaAz:jjjjb8Aa8FhixekaPa8F9RaK6mva8FaKfhidnaCTmbaPai9RcK6mbaocdtc:q1jjbfcj1jjbawEhaczhrcbhlinargoc9Wfghaqfhrdndndndndndnaaa8Fahco4fRbbalcoG4ciGcdtfydbPDbedvivvvlvkar9cb83bbarcwf9cb83bbxlkarcbaiRbdai8Xbb9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:gg9cjjjjjz:dg8J9qE86bbaqaofgrcGfag9c8F1:NghcKtc8F91aicdfa8J9c8N1:Nfg8KRbbG86bbarcVfcba8KahcjeGcr4fghRbbag9cjjjjjl:dg8J9qE86bbarc7fcbaha8J9c8L1:NfghRbbag9cjjjjjd:dg8J9qE86bbarctfcbaha8J9c8K1:NfghRbbag9cjjjjje:dg8J9qE86bbarc91fcbaha8J9c8J1:NfghRbbag9cjjjj;ab:dg8J9qE86bbarc4fcbaha8J9cg1:NfghRbbag9cjjjja:dg8J9qE86bbarc93fcbaha8J9ch1:NfghRbbag9cjjjjz:dgg9qE86bbarc94fcbahag9ca1:NfghRbbai8Xbe9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:gg9cjjjjjz:dg8J9qE86bbarc95fag9c8F1:NgicKtc8F91aha8J9c8N1:NfghRbbG86bbarc96fcbahaicjeGcr4fgiRbbag9cjjjjjl:dg8J9qE86bbarc97fcbaia8J9c8L1:NfgiRbbag9cjjjjjd:dg8J9qE86bbarc98fcbaia8J9c8K1:NfgiRbbag9cjjjjje:dg8J9qE86bbarc99fcbaia8J9c8J1:NfgiRbbag9cjjjj;ab:dg8J9qE86bbarc9:fcbaia8J9cg1:NfgiRbbag9cjjjja:dg8J9qE86bbarcufcbaia8J9ch1:NfgiRbbag9cjjjjz:dgg9qE86bbaiag9ca1:NfhixikaraiRblaiRbbghco4g8Ka8KciSg8KE86bbaqaofgrcGfaiclfa8Kfg8KRbbahcl4ciGg8La8LciSg8LE86bbarcVfa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc7fa8Ka8Lfg8KRbbahciGghahciSghE86bbarctfa8Kahfg8KRbbaiRbeghco4g8La8LciSg8LE86bbarc91fa8Ka8Lfg8KRbbahcl4ciGg8La8LciSg8LE86bbarc4fa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc93fa8Ka8Lfg8KRbbahciGghahciSghE86bbarc94fa8Kahfg8KRbbaiRbdghco4g8La8LciSg8LE86bbarc95fa8Ka8Lfg8KRbbahcl4ciGg8La8LciSg8LE86bbarc96fa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc97fa8Ka8Lfg8KRbbahciGghahciSghE86bbarc98fa8KahfghRbbaiRbigico4g8Ka8KciSg8KE86bbarc99faha8KfghRbbaicl4ciGg8Ka8KciSg8KE86bbarc9:faha8KfghRbbaicd4ciGg8Ka8KciSg8KE86bbarcufaha8KfgrRbbaiciGgiaiciSgiE86bbaraifhixdkaraiRbwaiRbbghcl4g8Ka8KcsSg8KE86bbaqaofgrcGfaicwfa8Kfg8KRbbahcsGghahcsSghE86bbarcVfa8KahfghRbbaiRbeg8Kcl4g8La8LcsSg8LE86bbarc7faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarctfaha8KfghRbbaiRbdg8Kcl4g8La8LcsSg8LE86bbarc91faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc4faha8KfghRbbaiRbig8Kcl4g8La8LcsSg8LE86bbarc93faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc94faha8KfghRbbaiRblg8Kcl4g8La8LcsSg8LE86bbarc95faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc96faha8KfghRbbaiRbvg8Kcl4g8La8LcsSg8LE86bbarc97faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc98faha8KfghRbbaiRbog8Kcl4g8La8LcsSg8LE86bbarc99faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc9:faha8KfghRbbaiRbrgicl4g8Ka8KcsSg8KE86bbarcufaha8KfgrRbbaicsGgiaicsSgiE86bbaraifhixekarai8Pbb83bbarcwfaicwf8Pbb83bbaiczfhikdnaoaC9pmbalcdfhlaoczfhraPai9RcL0mekkaoaC6moaimexokaCmva8FTmvkaqaAfhqa8Ecefg8Ecl9hmbkdndndndnawTmbasa8Acd4fRbbgociGPlbedrbkaATmdaza8Afh8Fazcj;cbfhhcbh8EaEhaina8FRbbhraahocbhlinaoahalfRbbgqce4cbaqceG9R7arfgr86bbaoadfhoaAalcefgl9hmbkaacefhaa8Fcefh8FahaAfhha8Ecefg8Ecl9hmbxikkaATmeaza8Afhaazcj;cbfhhcbhoceh8EaYh8FinaEaofhlaa8Vbbhrcbhoinala8FaofRbbcwtahaofRbbgqVc;:FiGce4cbaqceG9R7arfgr87bbaladfhlaLaocefgofmbka8FaQfh8FcdhoaacdfhaahaQfhha8EceGhlcbh8EalmbxdkkaATmbcbaocl49Rh8Eaza8AfRbbhqcwhoa3hlinalRbbaotaqVhqalcefhlaocwfgoca9hmbkcbhhaEh8FaYhainazcj;cbfahfRbbhrcwhoaahlinalRbbaotarVhralaAfhlaocwfgoca9hmbkara8E93aq7hqcbhoa8Fhlinalaqao486bbalcefhlaocwfgoca9hmbka8Fadfh8FaacefhaahcefghaA9hmbkkaEclfhEa3clfh3a8Aclfg8Aad6mbkaXazcjdfaAad2z1jjjb8AazazcjdfaAcufad2fadz1jjjb8AaAaOfhOaihxaimbkc9:hoxdkcbc99aPax9RakSEhoxekc9:hokavcj;kbf8Kjjjjbaok:XseHu8Jjjjjbc;ae9Rgv8Kjjjjbc9:hodnaeci9UgrcHfal0mbcuhoaiRbbgwc;WeGc;Ge9hmbawcsGgDce0mbavc;abfcFecjez:jjjjb8AavcUf9cu83ibavc8Wf9cu83ibavcyf9cu83ibavcaf9cu83ibavcKf9cu83ibavczf9cu83ibav9cu83iwav9cu83ibaialfc9WfhqaicefgwarfhldnaeTmbcmcsaDceSEhkcbhxcbhmcbhrcbhicbhoindnalaq9nmbc9:hoxikdndnawRbbgDc;Ve0mbavc;abfaoaDcu7gPcl4fcsGcitfgsydlhzasydbhHdndnaDcsGgsak9pmbavaiaPfcsGcdtfydbaxasEhDaxasTgOfhxxekdndnascsSmbcehOasc987asamffcefhDxekalcefhDal8SbbgscFeGhPdndnascu9mmbaDhlxekalcvfhlaPcFbGhPcrhsdninaD8SbbgOcFbGastaPVhPaOcu9kmeaDcefhDascrfgsc8J9hmbxdkkaDcefhlkcehOaPce4cbaPceG9R7amfhDkaDhmkavc;abfaocitfgsaDBdbasazBdlavaicdtfaDBdbavc;abfaocefcsGcitfgsaHBdbasaDBdlaocdfhoaOaifhidnadcd9hmbabarcetfgsaH87ebasclfaD87ebascdfaz87ebxdkabarcdtfgsaHBdbascwfaDBdbasclfazBdbxekdnaDcpe0mbaxcefgOavaiaqaDcsGfRbbgscl49RcsGcdtfydbascz6gPEhDavaias9RcsGcdtfydbaOaPfgzascsGgOEhsaOThOdndnadcd9hmbabarcetfgHax87ebaHclfas87ebaHcdfaD87ebxekabarcdtfgHaxBdbaHcwfasBdbaHclfaDBdbkavaicdtfaxBdbavc;abfaocitfgHaDBdbaHaxBdlavaicefgicsGcdtfaDBdbavc;abfaocefcsGcitfgHasBdbaHaDBdlavaiaPfgicsGcdtfasBdbavc;abfaocdfcsGcitfgDaxBdbaDasBdlaocifhoaiaOfhiazaOfhxxekaxcbalRbbgHEgAaDc;:eSgDfhzaHcsGhCaHcl4hXdndnaHcs0mbazcefhOxekazhOavaiaX9RcsGcdtfydbhzkdndnaCmbaOcefhxxekaOhxavaiaH9RcsGcdtfydbhOkdndnaDTmbalcefhDxekalcdfhDal8SbegPcFeGhsdnaPcu9kmbalcofhAascFbGhscrhldninaD8SbbgPcFbGaltasVhsaPcu9kmeaDcefhDalcrfglc8J9hmbkaAhDxekaDcefhDkasce4cbasceG9R7amfgmhAkdndnaXcsSmbaDhsxekaDcefhsaD8SbbglcFeGhPdnalcu9kmbaDcvfhzaPcFbGhPcrhldninas8SbbgDcFbGaltaPVhPaDcu9kmeascefhsalcrfglc8J9hmbkazhsxekascefhskaPce4cbaPceG9R7amfgmhzkdndnaCcsSmbashlxekascefhlas8SbbgDcFeGhPdnaDcu9kmbascvfhOaPcFbGhPcrhDdninal8SbbgscFbGaDtaPVhPascu9kmealcefhlaDcrfgDc8J9hmbkaOhlxekalcefhlkaPce4cbaPceG9R7amfgmhOkdndnadcd9hmbabarcetfgDaA87ebaDclfaO87ebaDcdfaz87ebxekabarcdtfgDaABdbaDcwfaOBdbaDclfazBdbkavc;abfaocitfgDazBdbaDaABdlavaicdtfaABdbavc;abfaocefcsGcitfgDaOBdbaDazBdlavaicefgicsGcdtfazBdbavc;abfaocdfcsGcitfgDaABdbaDaOBdlavaiaHcz6aXcsSVfgicsGcdtfaOBdbaiaCTaCcsSVfhiaocifhokawcefhwaocsGhoaicsGhiarcifgrae6mbkkcbc99alaqSEhokavc;aef8Kjjjjbaok:clevu8Jjjjjbcz9Rhvdnaecvfal9nmbc9:skdnaiRbbc;:eGc;qeSmbcuskav9cb83iwaicefhoaialfc98fhrdnaeTmbdnadcdSmbcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcdtfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgiBdbalaiBdbawcefgwae9hmbxdkkcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcetfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgi87ebalaiBdbawcefgwae9hmbkkcbc99aoarSEk:Lvoeue99dud99eud99dndnadcl9hmbaeTmeindndnabcdfgd8Sbb:Yab8Sbbgi:Ygl:l:tabcefgv8Sbbgo:Ygr:l:tgwJbb;:9cawawNJbbbbawawJbbbb9GgDEgq:mgkaqaicb9iEalMgwawNakaqaocb9iEarMgqaqNMM:r:vglNJbbbZJbbb:;aDEMgr:lJbbb9p9DTmbar:Ohixekcjjjj94hikadai86bbdndnaqalNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkavad86bbdndnawalNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohdxekcjjjj94hdkabad86bbabclfhbaecufgembxdkkaeTmbindndnabclfgd8Ueb:Yab8Uebgi:Ygl:l:tabcdfgv8Uebgo:Ygr:l:tgwJb;:FSawawNJbbbbawawJbbbb9GgDEgq:mgkaqaicb9iEalMgwawNakaqaocb9iEarMgqaqNMM:r:vglNJbbbZJbbb:;aDEMgr:lJbbb9p9DTmbar:Ohixekcjjjj94hikadai87ebdndnaqalNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkavad87ebdndnawalNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohdxekcjjjj94hdkabad87ebabcwfhbaecufgembkkk;oiliui99iue99dnaeTmbcbhiabhlindndnJ;Zl81Zalcof8UebgvciV:Y:vgoal8Ueb:YNgrJb;:FSNJbbbZJbbb:;arJbbbb9GEMgw:lJbbb9p9DTmbaw:OhDxekcjjjj94hDkalclf8Uebhqalcdf8UebhkabaiavcefciGfcetfaD87ebdndnaoak:YNgwJb;:FSNJbbbZJbbb:;awJbbbb9GEMgx:lJbbb9p9DTmbax:OhDxekcjjjj94hDkabaiavciGfgkcd7cetfaD87ebdndnaoaq:YNgoJb;:FSNJbbbZJbbb:;aoJbbbb9GEMgx:lJbbb9p9DTmbax:OhDxekcjjjj94hDkabaiavcufciGfcetfaD87ebdndnJbbjZararN:tawawN:taoaoN:tgrJbbbbarJbbbb9GE:rJb;:FSNJbbbZMgr:lJbbb9p9DTmbar:Ohvxekcjjjj94hvkabakcetfav87ebalcwfhlaiclfhiaecufgembkkk9mbdnadcd4ae2gdTmbinababydbgecwtcw91:Yaece91cjjj98Gcjjj;8if::NUdbabclfhbadcufgdmbkkk9teiucbcbyd:K1jjbgeabcifc98GfgbBd:K1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;teeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk:3eedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdxaialBdwaialBdlaialBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabkk81dbcjwk8Kbbbbdbbblbbbwbbbbbbbebbbdbbblbbbwbbbbc:Kwkl8WNbb",e="b9H79TebbbeKl9Gbb9Gvuuuuueu9Giuuub9Geueuikqbbebeedddilve9Weeeviebeoweuec:q:6dkr;leDo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9KW9J9V9KW9wWVtW949c919M9MWVbdY9TW79O9V9Wt9F9KW9J9V9KW69U9KW949c919M9MWVblE9TW79O9V9Wt9F9KW9J9V9KW69U9KW949tWG91W9U9JWbvL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9p9JtboK9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9r919HtbrL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVT949Wbwl79IV9RbDq;G9Mqlbzik9:evu8Jjjjjbcz9Rhbcbheincbhdcbhiinabcwfadfaicjuaead4ceGglE86bbaialfhiadcefgdcw9hmbkaec:q:yjjbfai86bbaecitc:q1jjbfab8Piw83ibaecefgecjd9hmbkk:183lYud97dur978Jjjjjbcj;kb9Rgv8Kjjjjbc9:hodnalTmbcuhoaiRbbgrc;WeGc:Ge9hmbarcsGgwce0mbc9:hoalcufadcd4cbawEgDadfgrcKcaawEgqaraq0Egk6mbaicefhxavaialfgmar9Rgoad;8qbbcj;abad9Uc;WFbGcjdadca0EhPdndndnadTmbaoadfhscbhzinaeaz9nmdamax9RaD6miabazad2fhHaxaDfhOaPaeaz9RazaPfae6EgAcsfgocl4cifcd4hCavcj;cbfaoc9WGgXcetfhQavcj;cbfaXci2fhLavcj;cbfaXfhKcbhYaoc;ab6h8AincbhodnawTmbaxaYcd4fRbbhokaocFeGhEcbh3avcj;cbfh5indndndndnaEa3cet4ciGgoc9:fPdebdkamaO9RaX6mwavcj;cbfa3aX2faOaX;8qbbaOaAfhOxdkavcj;cbfa3aX2fcbaX;8kbxekamaO9RaC6moaoclVcbawEhraOaCfhocbhidna8Ambamao9Rc;Gb6mbcbhlina5alfhidndndndndndnaOalco4fRbbgqciGarfPDbedibledibkaipxbbbbbbbbbbbbbbbbpklbxlkaiaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaoclffahc:q:yjjbfRbbfhoxikaiaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaocwffahc:q:yjjbfRbbfhoxdkaiaopbbbpklbaoczfhoxekaiaopbbdaoRbbgacitc:q1jjbfpbibaac:q:yjjbfRbbgapsaoRbeghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpklbaaaocdffahc:q:yjjbfRbbfhokdndndndndndnaqcd4ciGarfPDbedibledibkaiczfpxbbbbbbbbbbbbbbbbpklbxlkaiczfaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaoclffahc:q:yjjbfRbbfhoxikaiczfaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaocwffahc:q:yjjbfRbbfhoxdkaiczfaopbbbpklbaoczfhoxekaiczfaopbbdaoRbbgacitc:q1jjbfpbibaac:q:yjjbfRbbgapsaoRbeghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpklbaaaocdffahc:q:yjjbfRbbfhokdndndndndndnaqcl4ciGarfPDbedibledibkaicafpxbbbbbbbbbbbbbbbbpklbxlkaicafaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaoclffahc:q:yjjbfRbbfhoxikaicafaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaocwffahc:q:yjjbfRbbfhoxdkaicafaopbbbpklbaoczfhoxekaicafaopbbdaoRbbgacitc:q1jjbfpbibaac:q:yjjbfRbbgapsaoRbeghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpklbaaaocdffahc:q:yjjbfRbbfhokdndndndndndnaqco4arfPDbedibledibkaic8Wfpxbbbbbbbbbbbbbbbbpklbxlkaic8Wfaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngicitc:q1jjbfpbibaic:q:yjjbfRbbgipsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Ngqcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaiaoclffaqc:q:yjjbfRbbfhoxikaic8Wfaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngicitc:q1jjbfpbibaic:q:yjjbfRbbgipsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Ngqcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaiaocwffaqc:q:yjjbfRbbfhoxdkaic8Wfaopbbbpklbaoczfhoxekaic8WfaopbbdaoRbbgicitc:q1jjbfpbibaic:q:yjjbfRbbgipsaoRbegqcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpklbaiaocdffaqc:q:yjjbfRbbfhokalc;abfhialcjefaX0meaihlamao9Rc;Fb0mbkkdnaiaX9pmbaici4hlinamao9RcK6mwa5aifhqdndndndndndnaOaico4fRbbalcoG4ciGarfPDbedibledibkaqpxbbbbbbbbbbbbbbbbpkbbxlkaqaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spkbbaaaoclffahc:q:yjjbfRbbfhoxikaqaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spkbbaaaocwffahc:q:yjjbfRbbfhoxdkaqaopbbbpkbbaoczfhoxekaqaopbbdaoRbbgacitc:q1jjbfpbibaac:q:yjjbfRbbgapsaoRbeghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpkbbaaaocdffahc:q:yjjbfRbbfhokalcdfhlaiczfgiaX6mbkkaohOaoTmoka5aXfh5a3cefg3cl9hmbkdndndndnawTmbasaYcd4fRbbglciGPlbedwbkaXTmdavcjdfaYfhlavaYfpbdbhgcbhoinalavcj;cbfaofpblbg8JaKaofpblbg8KpmbzeHdOiAlCvXoQrLg8LaQaofpblbg8MaLaofpblbg8NpmbzeHdOiAlCvXoQrLgypmbezHdiOAlvCXorQLg8Ecep9Ta8Epxeeeeeeeeeeeeeeeeg8Fp9op9Hp9rg8Eagp9Uggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp9Uggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp9Uggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp9Uggp9Abbbaladfglaga8LaypmwDKYqk8AExm35Ps8E8Fg8Ecep9Ta8Ea8Fp9op9Hp9rg8Ep9Uggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp9Uggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp9Uggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp9Uggp9Abbbaladfglaga8Ja8KpmwKDYq8AkEx3m5P8Es8Fg8Ja8Ma8NpmwKDYq8AkEx3m5P8Es8Fg8KpmbezHdiOAlvCXorQLg8Ecep9Ta8Ea8Fp9op9Hp9rg8Ep9Uggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp9Uggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp9Uggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp9Uggp9Abbbaladfglaga8Ja8KpmwDKYqk8AExm35Ps8E8Fg8Ecep9Ta8Ea8Fp9op9Hp9rg8Ep9Ug8Fp9Abbbaladfgla8Fa8Ea8Epmlvorlvorlvorlvorp9Ug8Fp9Abbbaladfgla8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9Ug8Fp9Abbbaladfgla8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9Uggp9AbbbaladfhlaoczfgoaX6mbxikkaXTmeavcjdfaYfhlavaYfpbdbhgcbhoinalavcj;cbfaofpblbg8JaKaofpblbg8KpmbzeHdOiAlCvXoQrLg8LaQaofpblbg8MaLaofpblbg8NpmbzeHdOiAlCvXoQrLgypmbezHdiOAlvCXorQLg8Ecep:nea8Epxebebebebebebebebg8Fp9op:bep9rg8Eagp:oeggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp:oeggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp:oeggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp:oeggp9Abbbaladfglaga8LaypmwDKYqk8AExm35Ps8E8Fg8Ecep:nea8Ea8Fp9op:bep9rg8Ep:oeggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp:oeggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp:oeggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp:oeggp9Abbbaladfglaga8Ja8KpmwKDYq8AkEx3m5P8Es8Fg8Ja8Ma8NpmwKDYq8AkEx3m5P8Es8Fg8KpmbezHdiOAlvCXorQLg8Ecep:nea8Ea8Fp9op:bep9rg8Ep:oeggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp:oeggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp:oeggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp:oeggp9Abbbaladfglaga8Ja8KpmwDKYqk8AExm35Ps8E8Fg8Ecep:nea8Ea8Fp9op:bep9rg8Ep:oeg8Fp9Abbbaladfgla8Fa8Ea8Epmlvorlvorlvorlvorp:oeg8Fp9Abbbaladfgla8Fa8Ea8EpmwDqkwDqkwDqkwDqkp:oeg8Fp9Abbbaladfgla8Fa8Ea8EpmxmPsxmPsxmPsxmPsp:oeggp9AbbbaladfhlaoczfgoaX6mbxdkkaXTmbcbhocbalcl4gl9Rc8FGhiavcjdfaYfhravaYfpbdbh8Finaravcj;cbfaofpblbggaKaofpblbg8JpmbzeHdOiAlCvXoQrLg8KaQaofpblbg8LaLaofpblbg8MpmbzeHdOiAlCvXoQrLg8NpmbezHdiOAlvCXorQLg8Eaip:Rea8Ealp:Sep9qg8Ea8Fp9rg8Fp9Abbbaradfgra8Fa8Ea8Epmlvorlvorlvorlvorp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9rg8Fp9Abbbaradfgra8Fa8Ka8NpmwDKYqk8AExm35Ps8E8Fg8Eaip:Rea8Ealp:Sep9qg8Ep9rg8Fp9Abbbaradfgra8Fa8Ea8Epmlvorlvorlvorlvorp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9rg8Fp9Abbbaradfgra8Faga8JpmwKDYq8AkEx3m5P8Es8Fgga8La8MpmwKDYq8AkEx3m5P8Es8Fg8JpmbezHdiOAlvCXorQLg8Eaip:Rea8Ealp:Sep9qg8Ep9rg8Fp9Abbbaradfgra8Fa8Ea8Epmlvorlvorlvorlvorp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9rg8Fp9Abbbaradfgra8Faga8JpmwDKYqk8AExm35Ps8E8Fg8Eaip:Rea8Ealp:Sep9qg8Ep9rg8Fp9Abbbaradfgra8Fa8Ea8Epmlvorlvorlvorlvorp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9rg8Fp9AbbbaradfhraoczfgoaX6mbkkaYclfgYad6mbkaHavcjdfaAad2;8qbbavavcjdfaAcufad2fad;8qbbaAazfhzc9:hoaOhxaOmbxlkkaeTmbaDalfhrcbhocuhlinaralaD9RglfaD6mdaPaeao9RaoaPfae6Eaofgoae6mbkaial9Rhxkcbc99amax9RakSEhoxekc9:hokavcj;kbf8Kjjjjbaokwbz:bjjjbk:TseHu8Jjjjjbc;ae9Rgv8Kjjjjbc9:hodnaeci9UgrcHfal0mbcuhoaiRbbgwc;WeGc;Ge9hmbawcsGgDce0mbavc;abfcFecje;8kbavcUf9cu83ibavc8Wf9cu83ibavcyf9cu83ibavcaf9cu83ibavcKf9cu83ibavczf9cu83ibav9cu83iwav9cu83ibaialfc9WfhqaicefgwarfhldnaeTmbcmcsaDceSEhkcbhxcbhmcbhrcbhicbhoindnalaq9nmbc9:hoxikdndnawRbbgDc;Ve0mbavc;abfaoaDcu7gPcl4fcsGcitfgsydlhzasydbhHdndnaDcsGgsak9pmbavaiaPfcsGcdtfydbaxasEhDaxasTgOfhxxekdndnascsSmbcehOasc987asamffcefhDxekalcefhDal8SbbgscFeGhPdndnascu9mmbaDhlxekalcvfhlaPcFbGhPcrhsdninaD8SbbgOcFbGastaPVhPaOcu9kmeaDcefhDascrfgsc8J9hmbxdkkaDcefhlkcehOaPce4cbaPceG9R7amfhDkaDhmkavc;abfaocitfgsaDBdbasazBdlavaicdtfaDBdbavc;abfaocefcsGcitfgsaHBdbasaDBdlaocdfhoaOaifhidnadcd9hmbabarcetfgsaH87ebasclfaD87ebascdfaz87ebxdkabarcdtfgsaHBdbascwfaDBdbasclfazBdbxekdnaDcpe0mbaxcefgOavaiaqaDcsGfRbbgscl49RcsGcdtfydbascz6gPEhDavaias9RcsGcdtfydbaOaPfgzascsGgOEhsaOThOdndnadcd9hmbabarcetfgHax87ebaHclfas87ebaHcdfaD87ebxekabarcdtfgHaxBdbaHcwfasBdbaHclfaDBdbkavaicdtfaxBdbavc;abfaocitfgHaDBdbaHaxBdlavaicefgicsGcdtfaDBdbavc;abfaocefcsGcitfgHasBdbaHaDBdlavaiaPfgicsGcdtfasBdbavc;abfaocdfcsGcitfgDaxBdbaDasBdlaocifhoaiaOfhiazaOfhxxekaxcbalRbbgHEgAaDc;:eSgDfhzaHcsGhCaHcl4hXdndnaHcs0mbazcefhOxekazhOavaiaX9RcsGcdtfydbhzkdndnaCmbaOcefhxxekaOhxavaiaH9RcsGcdtfydbhOkdndnaDTmbalcefhDxekalcdfhDal8SbegPcFeGhsdnaPcu9kmbalcofhAascFbGhscrhldninaD8SbbgPcFbGaltasVhsaPcu9kmeaDcefhDalcrfglc8J9hmbkaAhDxekaDcefhDkasce4cbasceG9R7amfgmhAkdndnaXcsSmbaDhsxekaDcefhsaD8SbbglcFeGhPdnalcu9kmbaDcvfhzaPcFbGhPcrhldninas8SbbgDcFbGaltaPVhPaDcu9kmeascefhsalcrfglc8J9hmbkazhsxekascefhskaPce4cbaPceG9R7amfgmhzkdndnaCcsSmbashlxekascefhlas8SbbgDcFeGhPdnaDcu9kmbascvfhOaPcFbGhPcrhDdninal8SbbgscFbGaDtaPVhPascu9kmealcefhlaDcrfgDc8J9hmbkaOhlxekalcefhlkaPce4cbaPceG9R7amfgmhOkdndnadcd9hmbabarcetfgDaA87ebaDclfaO87ebaDcdfaz87ebxekabarcdtfgDaABdbaDcwfaOBdbaDclfazBdbkavc;abfaocitfgDazBdbaDaABdlavaicdtfaABdbavc;abfaocefcsGcitfgDaOBdbaDazBdlavaicefgicsGcdtfazBdbavc;abfaocdfcsGcitfgDaABdbaDaOBdlavaiaHcz6aXcsSVfgicsGcdtfaOBdbaiaCTaCcsSVfhiaocifhokawcefhwaocsGhoaicsGhiarcifgrae6mbkkcbc99alaqSEhokavc;aef8Kjjjjbaok:clevu8Jjjjjbcz9Rhvdnaecvfal9nmbc9:skdnaiRbbc;:eGc;qeSmbcuskav9cb83iwaicefhoaialfc98fhrdnaeTmbdnadcdSmbcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcdtfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgiBdbalaiBdbawcefgwae9hmbxdkkcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcetfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgi87ebalaiBdbawcefgwae9hmbkkcbc99aoarSEk:SPliuo97eue978Jjjjjbca9Rhiaec98Ghldndnadcl9hmbdnalTmbcbhvabhdinadadpbbbgocKp:RecKp:Sep;6egraocwp:RecKp:Sep;6earp;Geaoczp:RecKp:Sep;6egwp;Gep;Kep;LegDpxbbbbbbbbbbbbbbbbp:2egqarpxbbbjbbbjbbbjbbbjgkp9op9rp;Kegrpxbb;:9cbb;:9cbb;:9cbb;:9cararp;MeaDaDp;Meawaqawakp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFbbbFbbbFbbbFbbbp9oaopxbbbFbbbFbbbFbbbFp9op9qarawp;Meaqp;Kecwp:RepxbFbbbFbbbFbbbFbbp9op9qaDawp;Meaqp;Keczp:RepxbbFbbbFbbbFbbbFbp9op9qpkbbadczfhdavclfgval6mbkkalaeSmeaipxbbbbbbbbbbbbbbbbgqpklbaiabalcdtfgdaeciGglcdtgv;8qbbdnalTmbaiaipblbgocKp:RecKp:Sep;6egraocwp:RecKp:Sep;6earp;Geaoczp:RecKp:Sep;6egwp;Gep;Kep;LegDaqp:2egqarpxbbbjbbbjbbbjbbbjgkp9op9rp;Kegrpxbb;:9cbb;:9cbb;:9cbb;:9cararp;MeaDaDp;Meawaqawakp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFbbbFbbbFbbbFbbbp9oaopxbbbFbbbFbbbFbbbFp9op9qarawp;Meaqp;Kecwp:RepxbFbbbFbbbFbbbFbbp9op9qaDawp;Meaqp;Keczp:RepxbbFbbbFbbbFbbbFbp9op9qpklbkadaiav;8qbbskdnalTmbcbhvabhdinadczfgxaxpbbbgopxbbbbbbFFbbbbbbFFgkp9oadpbbbgDaopmbediwDqkzHOAKY8AEgwczp:Reczp:Sep;6egraDaopmlvorxmPsCXQL358E8FpxFubbFubbFubbFubbp9op;7eawczp:Sep;6egwp;Gearp;Gep;Kep;Legopxbbbbbbbbbbbbbbbbp:2egqarpxbbbjbbbjbbbjbbbjgmp9op9rp;Kegrpxb;:FSb;:FSb;:FSb;:FSararp;Meaoaop;Meawaqawamp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFFbbFFbbFFbbFFbbp9oaoawp;Meaqp;Keczp:Rep9qgoarawp;Meaqp;KepxFFbbFFbbFFbbFFbbp9ogrpmwDKYqk8AExm35Ps8E8Fp9qpkbbadaDakp9oaoarpmbezHdiOAlvCXorQLp9qpkbbadcafhdavclfgval6mbkkalaeSmbaiczfpxbbbbbbbbbbbbbbbbgopklbaiaopklbaiabalcitfgdaeciGglcitgv;8qbbdnalTmbaiaipblzgopxbbbbbbFFbbbbbbFFgkp9oaipblbgDaopmbediwDqkzHOAKY8AEgwczp:Reczp:Sep;6egraDaopmlvorxmPsCXQL358E8FpxFubbFubbFubbFubbp9op;7eawczp:Sep;6egwp;Gearp;Gep;Kep;Legopxbbbbbbbbbbbbbbbbp:2egqarpxbbbjbbbjbbbjbbbjgmp9op9rp;Kegrpxb;:FSb;:FSb;:FSb;:FSararp;Meaoaop;Meawaqawamp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFFbbFFbbFFbbFFbbp9oaoawp;Meaqp;Keczp:Rep9qgoarawp;Meaqp;KepxFFbbFFbbFFbbFFbbp9ogrpmwDKYqk8AExm35Ps8E8Fp9qpklzaiaDakp9oaoarpmbezHdiOAlvCXorQLp9qpklbkadaiav;8qbbkk:oDllue97euv978Jjjjjbc8W9Rhidnaec98GglTmbcbhvabhoinaiaopbbbgraoczfgwpbbbgDpmlvorxmPsCXQL358E8Fgqczp:Segkclp:RepklbaopxbbjZbbjZbbjZbbjZpx;Zl81Z;Zl81Z;Zl81Z;Zl81Zakpxibbbibbbibbbibbbp9qp;6ep;NegkaraDpmbediwDqkzHOAKY8AEgrczp:Reczp:Sep;6ep;MegDaDp;Meakarczp:Sep;6ep;Megxaxp;Meakaqczp:Reczp:Sep;6ep;Megqaqp;Mep;Kep;Kep;Lepxbbbbbbbbbbbbbbbbp:4ep;Jepxb;:FSb;:FSb;:FSb;:FSgkp;Mepxbbn0bbn0bbn0bbn0grp;KepxFFbbFFbbFFbbFFbbgmp9oaxakp;Mearp;Keczp:Rep9qgxaDakp;Mearp;Keamp9oaqakp;Mearp;Keczp:Rep9qgkpmbezHdiOAlvCXorQLgrp5baipblbpEb:T:j83ibaocwfarp5eaipblbpEe:T:j83ibawaxakpmwDKYqk8AExm35Ps8E8Fgkp5baipblbpEd:T:j83ibaocKfakp5eaipblbpEi:T:j83ibaocafhoavclfgval6mbkkdnalaeSmbaiczfpxbbbbbbbbbbbbbbbbgkpklbaiakpklbaiabalcitfgoaeciGgvcitgw;8qbbdnavTmbaiaipblbgraipblzgDpmlvorxmPsCXQL358E8Fgqczp:Segkclp:RepklaaipxbbjZbbjZbbjZbbjZpx;Zl81Z;Zl81Z;Zl81Z;Zl81Zakpxibbbibbbibbbibbbp9qp;6ep;NegkaraDpmbediwDqkzHOAKY8AEgrczp:Reczp:Sep;6ep;MegDaDp;Meakarczp:Sep;6ep;Megxaxp;Meakaqczp:Reczp:Sep;6ep;Megqaqp;Mep;Kep;Kep;Lepxbbbbbbbbbbbbbbbbp:4ep;Jepxb;:FSb;:FSb;:FSb;:FSgkp;Mepxbbn0bbn0bbn0bbn0grp;KepxFFbbFFbbFFbbFFbbgmp9oaxakp;Mearp;Keczp:Rep9qgxaDakp;Mearp;Keamp9oaqakp;Mearp;Keczp:Rep9qgkpmbezHdiOAlvCXorQLgrp5baipblapEb:T:j83ibaiarp5eaipblapEe:T:j83iwaiaxakpmwDKYqk8AExm35Ps8E8Fgkp5baipblapEd:T:j83izaiakp5eaipblapEi:T:j83iKkaoaiaw;8qbbkk;uddiue978Jjjjjbc;ab9Rhidnadcd4ae2glc98GgvTmbcbheabhdinadadpbbbgocwp:Recwp:Sep;6eaocep:SepxbbjFbbjFbbjFbbjFp9opxbbjZbbjZbbjZbbjZp:Uep;Mepkbbadczfhdaeclfgeav6mbkkdnavalSmbaic8WfpxbbbbbbbbbbbbbbbbgopklbaicafaopklbaiczfaopklbaiaopklbaiabavcdtfgdalciGgecdtgv;8qbbdnaeTmbaiaipblbgocwp:Recwp:Sep;6eaocep:SepxbbjFbbjFbbjFbbjFp9opxbbjZbbjZbbjZbbjZp:Uep;Mepklbkadaiav;8qbbkk9teiucbcbydj1jjbgeabcifc98GfgbBdj1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaikkkebcjwklz:Dbb",s=new Uint8Array([0,97,115,109,1,0,0,0,1,4,1,96,0,0,3,3,2,0,0,5,3,1,0,1,12,1,0,10,22,2,12,0,65,0,65,0,65,0,252,10,0,0,11,7,0,65,0,253,15,26,11]),r=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var a=WebAssembly.validate(s)?o(e):o(t),n,i=WebAssembly.instantiate(a,{}).then(function(h){n=h.instance,n.exports.__wasm_call_ctors()});function o(h){for(var y=new Uint8Array(h.length),w=0;w<h.length;++w){var v=h.charCodeAt(w);y[w]=v>96?v-97:v>64?v-39:v+4}for(var x=0,w=0;w<h.length;++w)y[x++]=y[w]<60?r[y[w]]:(y[w]-60)*64+y[++w];return y.buffer.slice(0,x)}function c(h,y,w,v,x,T,E){var A=h.exports.sbrk,N=v+3&-4,I=A(N*x),R=A(T.length),C=new Uint8Array(h.exports.memory.buffer);C.set(T,R);var _=y(I,v,x,R,T.length);if(_==0&&E&&E(I,N,x),w.set(C.subarray(I,I+v*x)),A(I-A(0)),_!=0)throw new Error("Malformed buffer data: "+_)}var l={NONE:"",OCTAHEDRAL:"meshopt_decodeFilterOct",QUATERNION:"meshopt_decodeFilterQuat",EXPONENTIAL:"meshopt_decodeFilterExp"},d={ATTRIBUTES:"meshopt_decodeVertexBuffer",TRIANGLES:"meshopt_decodeIndexBuffer",INDICES:"meshopt_decodeIndexSequence"},f=[],b=0;function m(h){var y={object:new Worker(h),pending:0,requests:{}};return y.object.onmessage=function(w){var v=w.data;y.pending-=v.count,y.requests[v.id][v.action](v.value),delete y.requests[v.id]},y}function p(h){for(var y="self.ready = WebAssembly.instantiate(new Uint8Array(["+new Uint8Array(a)+"]), {}).then(function(result) { result.instance.exports.__wasm_call_ctors(); return result.instance; });self.onmessage = "+g.name+";"+c.toString()+g.toString(),w=new Blob([y],{type:"text/javascript"}),v=URL.createObjectURL(w),x=f.length;x<h;++x)f[x]=m(v);for(var x=h;x<f.length;++x)f[x].object.postMessage({});f.length=h,URL.revokeObjectURL(v)}function u(h,y,w,v,x){for(var T=f[0],E=1;E<f.length;++E)f[E].pending<T.pending&&(T=f[E]);return new Promise(function(A,N){var I=new Uint8Array(w),R=++b;T.pending+=h,T.requests[R]={resolve:A,reject:N},T.object.postMessage({id:R,count:h,size:y,source:I,mode:v,filter:x},[I.buffer])})}function g(h){var y=h.data;if(!y.id)return self.close();self.ready.then(function(w){try{var v=new Uint8Array(y.count*y.size);c(w,w.exports[y.mode],v,y.count,y.size,y.source,w.exports[y.filter]),self.postMessage({id:y.id,count:y.count,action:"resolve",value:v},[v.buffer])}catch(x){self.postMessage({id:y.id,count:y.count,action:"reject",value:x})}})}return{ready:i,supported:!0,useWorkers:function(h){p(h)},decodeVertexBuffer:function(h,y,w,v,x){c(n,n.exports.meshopt_decodeVertexBuffer,h,y,w,v,n.exports[l[x]])},decodeIndexBuffer:function(h,y,w,v){c(n,n.exports.meshopt_decodeIndexBuffer,h,y,w,v)},decodeIndexSequence:function(h,y,w,v){c(n,n.exports.meshopt_decodeIndexSequence,h,y,w,v)},decodeGltfBuffer:function(h,y,w,v,x,T){c(n,n.exports[d[x]],h,y,w,v,n.exports[l[T]])},decodeGltfBufferAsync:function(h,y,w,v,x){return f.length>0?u(h,y,w,d[v],l[x]):i.then(function(){var T=new Uint8Array(h*y);return c(n,n.exports[d[v]],T,h,y,w,n.exports[l[x]]),T})}}})();var yT=(function(){var t="b9H79Tebbbetm9Geueu9Geub9Gbb9Gsuuuuuuuuuuuu99uueu9Gvuuuuub9Gruuuuuuub9Gvuuuuue999Gvuuuuueu9Gquuuuuuu99uueu9Gwuuuuuu99ueu9Giuuue999Gluuuueu9GiuuueuiOHdilvorlwiDqkbxxbelve9Weiiviebeoweuec:G:Pdkr:Tewo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bbz9TW79O9V9Wt9F79P9T9W29P9M95br8E9TW79O9V9Wt9F79P9T9W29P9M959x9Pt9OcttV9P9I91tW7bwQ9TW79O9V9Wt9F79P9T9W29P9M959q9V9P9Ut7bDX9TW79O9V9Wt9F79P9T9W29P9M959t9J9H2Wbqa9TW79O9V9Wt9F9V9Wt9P9T9P96W9wWVtW94SWt9J9O9sW9T9H9Wbkl79IV9RbxDwebcekdzsq;B:xeHdbkM9Hi8Au8A99Au8Jjjjjbc;W;qb9Rgs8Kjjjjbcbhzascxfcbc;Kbz:ojjjb8AdnabaeSmbabaeadcdtz:njjjb8AkdndnamcdGmbascxfhHcbhOxekasalcrfci4gecbyd:m:jjjbHjjjjbbgABdxasceBd2aAcbaez:ojjjbhCcbhlcbhednadTmbcbhlabheadhAinaCaeydbgXci4fgQaQRbbgQceaXcrGgXtV86bbaQcu7aX4ceGalfhlaeclfheaAcufgAmbkcualcdtalcFFFFi0EhekascCfhHasaecbyd:m:jjjbHjjjjbbgOBdzascdBd2alcd4alfhXcehAinaAgecethAaeaX6mbkcdhzcbhLascuaecdtgAaecFFFFi0Ecbyd:m:jjjbHjjjjbbgXBdCasciBd2aXcFeaAz:ojjjbhKdnadTmbaecufhYcbh8AindndnaKabaLcdtfgEydbgQc:v;t;h;Ev2aYGgXcdtfgCydbgAcuSmbceheinaOaAcdtfydbaQSmdaXaefhAaecefheaKaAaYGgXcdtfgCydbgAcu9hmbkkaOa8AcdtfaQBdbaCa8ABdba8AhAa8Acefh8AkaEaABdbaLcefgLad9hmbkkaKcbyd1:jjjbH:bjjjbbascdBd2kcbh3aHcualcefgecdtaecFFFFi0Ecbyd:m:jjjbHjjjjbbg5Bdbasa5BdlasazceVgeBd2ascxfaecdtfcuadcitadcFFFFe0Ecbyd:m:jjjbHjjjjbbg8EBdbasa8EBdwasazcdfgeBd2asclfabadalcbz:cjjjbascxfaecdtfcualcdtgealcFFFFi0Eg8Fcbyd:m:jjjbHjjjjbbgABdbasazcifgXBd2ascxfaXcdtfa8Fcbyd:m:jjjbHjjjjbbgaBdbasazclVBd2aAaaaialavaOascxfz:djjjbalcbyd:m:jjjbHjjjjbbhCascxfasyd2ghcdtfaCBdbasahcefgXBd2ascxfaXcdtfa8Fcbyd:m:jjjbHjjjjbbgXBdbasahcdfgQBd2ascxfaQcdtfa8Fcbyd:m:jjjbHjjjjbbgQBdbasahcifggBd2aXcFeaez:ojjjbh8JaQcFeaez:ojjjbh8KdnalTmba8Ecwfh8Lindna5a3gQcefg3cdtfydbgKa5aQcdtgefydbgXSmbaKaX9Rhza8EaXcitfhHa8Kaefh8Ma8JaefhEcbhYindndnaHaYcitfydbg8AaQ9hmbaEaQBdba8MaQBdbxekdna5a8Acdtg8NfgeclfydbgXaeydbgeSmba8EaecitgKfydbaQSmeaXae9Rhyaecu7aXfhLa8LaKfhXcbheinaLaeSmeaecefheaXydbhKaXcwfhXaKaQ9hmbkaeay6meka8Ka8NfgeaQa8AaeydbcuSEBdbaEa8AaQaEydbcuSEBdbkaYcefgYaz9hmbkka3al9hmbkaAhXaahQa8KhKa8JhYcbheindndnaeaXydbg8A9hmbdnaeaQydbg8A9hmbaYydbh8AdnaKydbgLcu9hmba8Acu9hmbaCaefcb86bbxikaCaefhEdnaeaLSmbaea8ASmbaEce86bbxikaEcl86bbxdkdnaeaaa8AcdtgLfydb9hmbdnaKydbgEcuSmbaeaESmbaYydbgzcuSmbaeazSmba8KaLfydbgHcuSmbaHa8ASmba8JaLfydbgLcuSmbaLa8ASmbdnaAaEcdtfydbg8AaAaLcdtfydb9hmba8AaAazcdtfydbgLSmbaLaAaHcdtfydb9hmbaCaefcd86bbxlkaCaefcl86bbxikaCaefcl86bbxdkaCaefcl86bbxekaCaefaCa8AfRbb86bbkaXclfhXaQclfhQaKclfhKaYclfhYalaecefge9hmbkdnaqTmbdndnaOTmbaOheaAhXalhQindnaqaeydbfRbbTmbaCaXydbfcl86bbkaeclfheaXclfhXaQcufgQmbxdkkaAhealhXindnaqRbbTmbaCaeydbfcl86bbkaqcefhqaeclfheaXcufgXmbkkaAhealhQaChXindnaCaeydbfRbbcl9hmbaXcl86bbkaeclfheaXcefhXaQcufgQmbkkamceGTmbaChealhXindnaeRbbce9hmbaecl86bbkaecefheaXcufgXmbkkascxfagcdtfcualcx2alc;v:Q;v:Qe0Ecbyd:m:jjjbHjjjjbbg3BdbasahclfgHBd2a3aialavaOz:ejjjbh8PdndnaDmbcbhgcbh8Lxekcbh8LawhecbhXindnaeIdbJbbbb9ETmbasc;Wbfa8LcdtfaXBdba8Lcefh8LkaeclfheaDaXcefgX9hmbkascxfaHcdtfcua8Lal2gecdtaecFFFFi0Ecbyd:m:jjjbHjjjjbbggBdbasahcvfgHBd2alTmba8LTmbarcd4hEdnaOTmba8Lcdthzcbh8AaghLinaoaOa8AcdtfydbaE2cdtfhYasc;WbfheaLhXa8LhQinaXaYaeydbcdtgKfIdbawaKfIdbNUdbaeclfheaXclfhXaQcufgQmbkaLazfhLa8Acefg8Aal9hmbxdkka8Lcdthzcbh8AaghLinaoa8AaE2cdtfhYasc;WbfheaLhXa8LhQinaXaYaeydbcdtgKfIdbawaKfIdbNUdbaeclfheaXclfhXaQcufgQmbkaLazfhLa8Acefg8Aal9hmbkkascxfaHcdtfcualc8S2gealc;D;O;f8U0EgQcbyd:m:jjjbHjjjjbbgXBdbasaHcefgKBd2aXcbaez:ojjjbhqdndndna8LTmbascxfaKcdtfaQcbyd:m:jjjbHjjjjbbgvBdbasaHcdfgXBd2avcbaez:ojjjb8AascxfaXcdtfcua8Lal2gecltgXaecFFFFb0Ecbyd:m:jjjbHjjjjbbgiBdbasaHcifBd2aicbaXz:ojjjb8AadmexdkcbhvcbhiadTmekcbhYabhXindna3aXclfydbg8Acx2fgeIdba3aXydbgLcx2fgQIdbgI:tg8Ra3aXcwfydbgEcx2fgKIdlaQIdlg8S:tgRNaKIdbaI:tg8UaeIdla8S:tg8VN:tg8Wa8WNa8VaKIdwaQIdwg8X:tg8YNaRaeIdwa8X:tg8VN:tgRaRNa8Va8UNa8Ya8RN:tg8Ra8RNMM:rg8UJbbbb9ETmba8Wa8U:vh8Wa8Ra8U:vh8RaRa8U:vhRkaqaAaLcdtfydbc8S2fgeaRa8U:rg8UaRNNg8VaeIdbMUdbaea8Ra8Ua8RNg8ZNg8YaeIdlMUdlaea8Wa8Ua8WNg80Ng81aeIdwMUdwaea8ZaRNg8ZaeIdxMUdxaea80aRNgBaeIdzMUdzaea80a8RNg80aeIdCMUdCaeaRa8Ua8Wa8XNaRaINa8Sa8RNMM:mg8SNgINgRaeIdKMUdKaea8RaINg8RaeId3MUd3aea8WaINg8WaeIdaMUdaaeaIa8SNgIaeId8KMUd8Kaea8UaeIdyMUdyaqaAa8Acdtfydbc8S2fgea8VaeIdbMUdbaea8YaeIdlMUdlaea81aeIdwMUdwaea8ZaeIdxMUdxaeaBaeIdzMUdzaea80aeIdCMUdCaeaRaeIdKMUdKaea8RaeId3MUd3aea8WaeIdaMUdaaeaIaeId8KMUd8Kaea8UaeIdyMUdyaqaAaEcdtfydbc8S2fgea8VaeIdbMUdbaea8YaeIdlMUdlaea81aeIdwMUdwaea8ZaeIdxMUdxaeaBaeIdzMUdzaea80aeIdCMUdCaeaRaeIdKMUdKaea8RaeId3MUd3aea8WaeIdaMUdaaeaIaeId8KMUd8Kaea8UaeIdyMUdyaXcxfhXaYcifgYad6mbkcbhzabhLinabazcdtfh8AcbhXinaCa8AaXc;a1jjbfydbcdtfydbgQfRbbhedndnaCaLaXfydbgKfRbbgYc99fcFeGcpe0mbaec99fcFeGc;:e6mekdnaYcufcFeGce0mba8JaKcdtfydbaQ9hmekdnaecufcFeGce0mba8KaQcdtfydbaK9hmekdnaYcv2aefc:G1jjbfRbbTmbaAaQcdtfydbaAaKcdtfydb0mekJbbacJbbacJbbjZaecFeGceSEaYceSEh80dna3a8AaXc;e1jjbfydbcdtfydbcx2fgeIdwa3aKcx2fgYIdwg8S:tg8Wa3aQcx2fgEIdwa8S:tgRaRNaEIdbaYIdbg8X:tg8Ra8RNaEIdlaYIdlg8V:tg8Ua8UNMMgINa8WaRNaeIdba8X:tg81a8RNa8UaeIdla8V:tg8ZNMMg8YaRN:tg8Wa8WNa81aINa8Ya8RN:tgRaRNa8ZaINa8Ya8UN:tg8Ra8RNMM:rg8UJbbbb9ETmba8Wa8U:vh8Wa8Ra8U:vh8RaRa8U:vhRkaqaAaKcdtfydbc8S2fgeaRa80aI:rNg8UaRNNg8YaeIdbMUdbaea8Ra8Ua8RNg80Ng81aeIdlMUdlaea8Wa8Ua8WNgINg8ZaeIdwMUdwaea80aRNg80aeIdxMUdxaeaIaRNgBaeIdzMUdzaeaIa8RNg83aeIdCMUdCaeaRa8Ua8Wa8SNaRa8XNa8Va8RNMM:mg8SNgINgRaeIdKMUdKaea8RaINg8RaeId3MUd3aea8WaINg8WaeIdaMUdaaeaIa8SNgIaeId8KMUd8Kaea8UaeIdyMUdyaqaAaQcdtfydbc8S2fgea8YaeIdbMUdbaea81aeIdlMUdlaea8ZaeIdwMUdwaea80aeIdxMUdxaeaBaeIdzMUdzaea83aeIdCMUdCaeaRaeIdKMUdKaea8RaeId3MUd3aea8WaeIdaMUdaaeaIaeId8KMUd8Kaea8UaeIdyMUdykaXclfgXcx9hmbkaLcxfhLazcifgzad6mbka8LTmbcbhLinJbbbbh8Xa3abaLcdtfgeclfydbgEcx2fgXIdwa3aeydbgzcx2fgQIdwg8Z:tg8Ra8RNaXIdbaQIdbgB:tg8Wa8WNaXIdlaQIdlg83:tg8Ua8UNMMg80a3aecwfydbgHcx2fgeIdwa8Z:tgINa8Ra8RaINa8WaeIdbaB:tg8SNa8UaeIdla83:tg8VNMMgRN:tJbbbbJbbjZa80aIaINa8Sa8SNa8Va8VNMMg81NaRaRN:tg8Y:va8YJbbbb9BEg8YNhUa81a8RNaIaRN:ta8YNh85a80a8VNa8UaRN:ta8YNh86a81a8UNa8VaRN:ta8YNh87a80a8SNa8WaRN:ta8YNh88a81a8WNa8SaRN:ta8YNh89a8Wa8VNa8Sa8UN:tgRaRNa8UaINa8Va8RN:tgRaRNa8Ra8SNaIa8WN:tgRaRNMM:rJbbbZNhRagaza8L2gwcdtfhXagaHa8L2g8NcdtfhQagaEa8L2g5cdtfhKa8Z:mh8:a83:mhZaB:mhncbhYa8Lh8AJbbbbh8VJbbbbh8YJbbbbh80Jbbbbh81Jbbbbh8ZJbbbbhBJbbbbh83JbbbbhcJbbbbh9cinasc;WbfaYfgecwfaRa85aKIdbaXIdbgI:tg8UNaUaQIdbaI:tg8SNMg8RNUdbaeclfaRa87a8UNa86a8SNMg8WNUdbaeaRa89a8UNa88a8SNMg8UNUdbaecxfaRa8:a8RNaZa8WNaIana8UNMMMgINUdbaRa8Ra8WNNa81Mh81aRa8Ra8UNNa8ZMh8ZaRa8Wa8UNNaBMhBaRaIaINNa8XMh8XaRa8RaINNa8VMh8VaRa8WaINNa8YMh8YaRa8UaINNa80Mh80aRa8Ra8RNNa83Mh83aRa8Wa8WNNacMhcaRa8Ua8UNNa9cMh9caXclfhXaKclfhKaQclfhQaYczfhYa8Acufg8Ambkavazc8S2fgea9caeIdbMUdbaeacaeIdlMUdlaea83aeIdwMUdwaeaBaeIdxMUdxaea8ZaeIdzMUdzaea81aeIdCMUdCaea80aeIdKMUdKaea8YaeId3MUd3aea8VaeIdaMUdaaea8XaeId8KMUd8KaeaRaeIdyMUdyavaEc8S2fgea9caeIdbMUdbaeacaeIdlMUdlaea83aeIdwMUdwaeaBaeIdxMUdxaea8ZaeIdzMUdzaea81aeIdCMUdCaea80aeIdKMUdKaea8YaeId3MUd3aea8VaeIdaMUdaaea8XaeId8KMUd8KaeaRaeIdyMUdyavaHc8S2fgea9caeIdbMUdbaeacaeIdlMUdlaea83aeIdwMUdwaeaBaeIdxMUdxaea8ZaeIdzMUdzaea81aeIdCMUdCaea80aeIdKMUdKaea8YaeId3MUd3aea8VaeIdaMUdaaea8XaeId8KMUd8KaeaRaeIdyMUdyaiawcltfh8AcbhXa8LhKina8AaXfgeasc;WbfaXfgQIdbaeIdbMUdbaeclfgYaQclfIdbaYIdbMUdbaecwfgYaQcwfIdbaYIdbMUdbaecxfgeaQcxfIdbaeIdbMUdbaXczfhXaKcufgKmbkaia5cltfh8AcbhXa8LhKina8AaXfgeasc;WbfaXfgQIdbaeIdbMUdbaeclfgYaQclfIdbaYIdbMUdbaecwfgYaQcwfIdbaYIdbMUdbaecxfgeaQcxfIdbaeIdbMUdbaXczfhXaKcufgKmbkaia8Ncltfh8AcbhXa8LhKina8AaXfgeasc;WbfaXfgQIdbaeIdbMUdbaeclfgYaQclfIdbaYIdbMUdbaecwfgYaQcwfIdbaYIdbMUdbaecxfgeaQcxfIdbaeIdbMUdbaXczfhXaKcufgKmbkaLcifgLad6mbkkcbhQdndnamcwGgJmbJbbbbh8Vcbh9ecbhocbhhxekcbh9ea8Fcbyd:m:jjjbHjjjjbbhhascxfasyd2gecdtfahBdbasaecefgXBd2ascxfaXcdtfcuahalabadaAz:fjjjbgKcltaKcjjjjiGEcbyd:m:jjjbHjjjjbbgoBdbasaecdfBd2aoaKaha3alz:gjjjbJFFuuh8VaKTmbaoheaKhXinaeIdbgRa8Va8VaR9EEh8VaeclfheaXcufgXmbkaKh9ekasydlhTdnalTmbaTclfheaTydbhKaChXalhYcbhQincbaeydbg8AaK9RaXRbbcpeGEaQfhQaXcefhXaeclfhea8AhKaYcufgYmbkaQce4hQkcuadaQ9RcifgScx2aSc;v:Q;v:Qe0Ecbyd:m:jjjbHjjjjbbhDascxfasyd2g9hcdtfaDBdbasa9hcefgeBd2ascxfaecdtfcuaScdtaScFFFFi0Ecbyd:m:jjjbHjjjjbbgrBdbasa9hcdfgeBd2ascxfaecdtfa8Fcbyd:m:jjjbHjjjjbbgyBdbasa9hcifgeBd2ascxfaecdtfalcbyd:m:jjjbHjjjjbbg9iBdbasa9hclfg6Bd2axaxNa8PJbbjZamclGEgUaUN:vh9cJbbbbhcdnadak9nmbdnaSci6mba8Lclth9kaDcwfh0Jbbbbh83JbbbbhcinasclfabadalaAz:cjjjbabhzcbh8Ecbh8Finaba8FcdtfhHcbheindnaAazaefydbgQcdtgEfydbgYaAaHaec;q1jjbfydbcdtfydbgXcdtgwfydbg8ASmbaCaXfRbbgLcv2aCaQfRbbgKfc;G1jjbfRbbg5aKcv2aLfg8Nc;G1jjbfRbbg8MVcFeGTmbdna8AaY9nmba8Nc:G1jjbfRbbcFeGmekaKcufhYdnaKaL9hmbaYcFeGce0mba8JaEfydbaX9hmekdndnaKclSmbaLcl9hmekdnaYcFeGce0mba8JaEfydbaX9hmdkaLcufcFeGce0mba8KawfydbaQ9hmekaDa8Ecx2fgKaXaQa8McFeGgYEBdlaKaQaXaYEBdbaKaYa5Gcb9hBdwa8Ecefh8Ekaeclfgecx9hmbkdna8Fcifg8Fad9pmbazcxfhza8EcifaS9nmekka8ETmdcbhLinaqaAaDaLcx2fgKydbgYcdtgzfydbc8S2fgeIdwa3aKydlg8Acx2fgXIdwg8WNaeIdzaXIdbg8UNaeIdaMgRaRMMa8WNaeIdlaXIdlgINaeIdCa8WNaeId3MgRaRMMaINaeIdba8UNaeIdxaINaeIdKMgRaRMMa8UNaeId8KMMM:lhRJbbbbJbbjZaeIdyg8R:va8RJbbbb9BEh8RdndnaKydwgEmbJFFuuh8YxekJbbbbJbbjZaqaAa8Acdtfydbc8S2fgeIdyg8S:va8SJbbbb9BEaeIdwa3aYcx2fgXIdwg8SNaeIdzaXIdbg8XNaeIdaMg8Ya8YMMa8SNaeIdlaXIdlg8YNaeIdCa8SNaeId3Mg8Sa8SMMa8YNaeIdba8XNaeIdxa8YNaeIdKMg8Sa8SMMa8XNaeId8KMMM:lNh8Yka8RaRNh80dna8LTmbavaYc8S2fgQIdwa8WNaQIdza8UNaQIdaMgRaRMMa8WNaQIdlaINaQIdCa8WNaQId3MgRaRMMaINaQIdba8UNaQIdxaINaQIdKMgRaRMMa8UNaQId8KMMMhRaga8Aa8L2gHcdtfhXaiaYa8L2gwcltfheaQIdyh8Sa8LhQinaXIdbg8Ra8Ra8SNaecxfIdba8WaecwfIdbNa8UaeIdbNaIaeclfIdbNMMMg8Ra8RM:tNaRMhRaXclfhXaeczfheaQcufgQmbkdndnaEmbJbbbbh8Rxekava8Ac8S2fgQIdwa3aYcx2fgeIdwg8UNaQIdzaeIdbgINaQIdaMg8Ra8RMMa8UNaQIdlaeIdlg8SNaQIdCa8UNaQId3Mg8Ra8RMMa8SNaQIdbaINaQIdxa8SNaQIdKMg8Ra8RMMaINaQId8KMMMh8RagawcdtfhXaiaHcltfheaQIdyh8Xa8LhQinaXIdbg8Wa8Wa8XNaecxfIdba8UaecwfIdbNaIaeIdbNa8SaeclfIdbNMMMg8Wa8WM:tNa8RMh8RaXclfhXaeczfheaQcufgQmbka8R:lh8Rka80aR:lMh80a8Ya8RMh8YaCaYfRbbcd9hmbdna8Ka8Ja8Jazfydba8ASEaaazfydbgHcdtfydbgzcu9hmbaaa8AcdtfydbhzkavaHc8S2fgQIdwa3azcx2fgeIdwg8WNaQIdzaeIdbg8UNaQIdaMgRaRMMa8WNaQIdlaeIdlgINaQIdCa8WNaQId3MgRaRMMaINaQIdba8UNaQIdxaINaQIdKMgRaRMMa8UNaQId8KMMMhRagaza8L2gwcdtfhXaiaHa8L2g8NcltfheaQIdyh8Sa8LhQinaXIdbg8Ra8Ra8SNaecxfIdba8WaecwfIdbNa8UaeIdbNaIaeclfIdbNMMMg8Ra8RM:tNaRMhRaXclfhXaeczfheaQcufgQmbkdndnaEmbJbbbbh8Rxekavazc8S2fgQIdwa3aHcx2fgeIdwg8UNaQIdzaeIdbgINaQIdaMg8Ra8RMMa8UNaQIdlaeIdlg8SNaQIdCa8UNaQId3Mg8Ra8RMMa8SNaQIdbaINaQIdxa8SNaQIdKMg8Ra8RMMaINaQId8KMMMh8Raga8NcdtfhXaiawcltfheaQIdyh8Xa8LhQinaXIdbg8Wa8Wa8XNaecxfIdba8UaecwfIdbNaIaeIdbNa8SaeclfIdbNMMMg8Wa8WM:tNa8RMh8RaXclfhXaeczfheaQcufgQmbka8R:lh8Rka80aR:lMh80a8Ya8RMh8YkaKa80a8Ya80a8Y9FgeEUdwaKa8AaYaeaETVgeEBdlaKaYa8AaeEBdbaLcefgLa8E9hmbkasc;Wbfcbcj;qbz:ojjjb8Aa0hea8EhXinasc;WbfaeydbcA4cF8FGgQcFAaQcFA6EcdtfgQaQydbcefBdbaecxfheaXcufgXmbkcbhecbhXinasc;WbfaefgQydbhKaQaXBdbaKaXfhXaeclfgecj;qb9hmbkcbhea0hXinasc;WbfaXydbcA4cF8FGgQcFAaQcFA6EcdtfgQaQydbgQcefBdbaraQcdtfaeBdbaXcxfhXa8Eaecefge9hmbkadak9RgQci9Uh9mdnalTmbcbheayhXinaXaeBdbaXclfhXalaecefge9hmbkkcbh9na9icbalz:ojjjbh8FaQcO9Uh9oa9mce4h9pasydwh9qcbh8Mcbh5dninaDara5cdtfydbcx2fg8NIdwgRa9c9Emea8Ma9m9pmeJFFuuh8Rdna9pa8E9pmbaDara9pcdtfydbcx2fIdwJbb;aZNh8RkdnaRa8R9ETmbaRac9ETmba8Ma9o0mdkdna8FaAa8NydlgHcdtg9rfydbgKfg9sRbba8FaAa8Nydbgzcdtg9tfydbgefg9uRbbVmbaCazfRbbh9vdnaTaecdtfgXclfydbgQaXydbgXSmbaQaX9RhYa3aKcx2fhLa3aecx2fhEa9qaXcitfhecbhXcehwdnindnayaeydbcdtfydbgQaKSmbayaeclfydbcdtfydbg8AaKSmbaQa8ASmba3a8Acx2fg8AIdba3aQcx2fgQIdbg8W:tgRaEIdlaQIdlg8U:tg8XNaEIdba8W:tg8Ya8AIdla8U:tg8RN:tgIaRaLIdla8U:tg80NaLIdba8W:tg81a8RN:tg8UNa8RaEIdwaQIdwg8S:tg8ZNa8Xa8AIdwa8S:tg8WN:tg8Xa8RaLIdwa8S:tgBNa80a8WN:tg8RNa8Wa8YNa8ZaRN:tg8Sa8Wa81NaBaRN:tgRNMMaIaINa8Xa8XNa8Sa8SNMMa8Ua8UNa8Ra8RNaRaRNMMN:rJbbj8:N9FmdkaecwfheaXcefgXaY6hwaYaX9hmbkkawceGTmba9pcefh9pxekdndndndna9vc9:fPdebdkazheinayaecdtgefaHBdbaaaefydbgeaz9hmbxikkdna8Ka8Ja8Ja9tfydbaHSEaaa9tfydbgzcdtfydbgecu9hmbaaa9rfydbhekaya9tfaHBdbaehHkayazcdtfaHBdbka9uce86bba9sce86bba8NIdwgRacacaR9DEhca9ncefh9ncecda9vceSEa8Mfh8Mka5cefg5a8E9hmbkka9nTmddnalTmbcbh8AcbhEindnayaEcdtgefydbgQaESmbaAaQcdtfydbhzdnaEaAaefydb9hgHmbaqazc8S2fgeaqaEc8S2fgXIdbaeIdbMUdbaeaXIdlaeIdlMUdlaeaXIdwaeIdwMUdwaeaXIdxaeIdxMUdxaeaXIdzaeIdzMUdzaeaXIdCaeIdCMUdCaeaXIdKaeIdKMUdKaeaXId3aeId3MUd3aeaXIdaaeIdaMUdaaeaXId8KaeId8KMUd8KaeaXIdyaeIdyMUdyka8LTmbavaQc8S2fgeavaEc8S2gwfgXIdbaeIdbMUdbaeaXIdlaeIdlMUdlaeaXIdwaeIdwMUdwaeaXIdxaeIdxMUdxaeaXIdzaeIdzMUdzaeaXIdCaeIdCMUdCaeaXIdKaeIdKMUdKaeaXId3aeId3MUd3aeaXIdaaeIdaMUdaaeaXId8KaeId8KMUd8KaeaXIdyaeIdyMUdya9kaQ2hLaihXa8LhKinaXaLfgeaXa8AfgQIdbaeIdbMUdbaeclfgYaQclfIdbaYIdbMUdbaecwfgYaQcwfIdbaYIdbMUdbaecxfgeaQcxfIdbaeIdbMUdbaXczfhXaKcufgKmbkaHmbJbbbbJbbjZaqawfgeIdygR:vaRJbbbb9BEaeIdwa3azcx2fgXIdwgRNaeIdzaXIdbg8RNaeIdaMg8Wa8WMMaRNaeIdlaXIdlg8WNaeIdCaRNaeId3MgRaRMMa8WNaeIdba8RNaeIdxa8WNaeIdKMgRaRMMa8RNaeId8KMMM:lNgRa83a83aR9DEh83ka8Aa9kfh8AaEcefgEal9hmbkcbhXa8JheindnaeydbgQcuSmbdnaXayaQcdtgKfydbgQ9hmbcuhQa8JaKfydbgKcuSmbayaKcdtfydbhQkaeaQBdbkaeclfhealaXcefgX9hmbkcbhXa8KheindnaeydbgQcuSmbdnaXayaQcdtgKfydbgQ9hmbcuhQa8KaKfydbgKcuSmbayaKcdtfydbhQkaeaQBdbkaeclfhealaXcefgX9hmbkka83aca8LEh83cbhKabhecbhYindnayaeydbcdtfydbgXayaeclfydbcdtfydbgQSmbaXayaecwfydbcdtfydbg8ASmbaQa8ASmbabaKcdtfgLaXBdbaLcwfa8ABdbaLclfaQBdbaKcifhKkaecxfheaYcifgYad6mbkdndnaJTmbaKak9nmba8Va839FTmbcbhdabhecbhXindnaoahaeydbgQcdtfydbcdtfIdba839ETmbabadcdtfgYaQBdbaYclfaeclfydbBdbaYcwfaecwfydbBdbadcifhdkaecxfheaXcifgXaK6mbkJFFuuh8Va9eTmeaohea9ehXJFFuuhRinaeIdbg8RaRaRa8R9EEg8WaRa8Ra839EgQEhRa8Wa8VaQEh8VaeclfheaXcufgXmbxdkkaKhdkadak0mbxdkkasclfabadalaAz:cjjjbkdndnadak0mbadhXxekdnaJmbadhXxekdna8Va9c9FmbadhXxekina8VJbb;aZNgRa9caRa9c9DEh8WJbbbbhRdna9eTmbaohea9ehAinaeIdbg8RaRa8Ra8W9FEaRa8RaR9EEhRaeclfheaAcufgAmbkkcbhXabhecbhAindnaoahaeydbgQcdtfydbcdtfIdba8W9ETmbabaXcdtfgKaQBdbaKclfaeclfydbBdbaKcwfaecwfydbBdbaXcifhXkaecxfheaAcifgAad6mbkJFFuuh8Vdna9eTmbaohea9ehAJFFuuh8RinaeIdbg8Ua8Ra8Ra8U9EEgIa8Ra8Ua8W9EgQEh8RaIa8VaQEh8VaeclfheaAcufgAmbkkdnaXad9hmbadhXxdkaRacacaR9DEhcaXak9nmeaXhda8Va9c9FmbkkdnamcjjjjlGTmbaOmbaXTmbcbh8AabheinaCaeydbgKfRbbc3thLaecwfgEydbhAdndna8JaKcdtgHfydbaeclfgzydbgQSmbcbhYa8KaQcdtfydbaK9hmekcjjjj94hYkaeaLaYVaKVBdbaCaQfRbbc3thLdndna8JaQcdtfydbaASmbcbhYa8KaAcdtfydbaQ9hmekcjjjj94hYkazaLaYVaQVBdbaCaAfRbbc3thYdndna8JaAcdtfydbaKSmbcbhQa8KaHfydbaA9hmekcjjjj94hQkaEaYaQVaAVBdbaecxfhea8Acifg8AaX6mbkkdnaOTmbaXTmbaXheinabaOabydbcdtfydbBdbabclfhbaecufgembkkdnaPTmbaPaUac:rNUdbka9hcdtascxffcxfhednina6Tmeaeydbcbyd1:jjjbH:bjjjbbaec98fhea6cufh6xbkkasc;W;qbf8KjjjjbaXk;Yieouabydlhvabydbclfcbaicdtz:ojjjbhoadci9UhrdnadTmbdnalTmbaehwadhDinaoalawydbcdtfydbcdtfgqaqydbcefBdbawclfhwaDcufgDmbxdkkaehwadhDinaoawydbcdtfgqaqydbcefBdbawclfhwaDcufgDmbkkdnaiTmbcbhDaohwinawydbhqawaDBdbawclfhwaqaDfhDaicufgimbkkdnadci6mbinaecwfydbhwaeclfydbhDaeydbhidnalTmbalawcdtfydbhwalaDcdtfydbhDalaicdtfydbhikavaoaicdtfgqydbcitfaDBdbavaqydbcitfawBdlaqaqydbcefBdbavaoaDcdtfgqydbcitfawBdbavaqydbcitfaiBdlaqaqydbcefBdbavaoawcdtfgwydbcitfaiBdbavawydbcitfaDBdlawawydbcefBdbaecxfhearcufgrmbkkabydbcbBdbk:todDue99aicd4aifhrcehwinawgDcethwaDar6mbkcuaDcdtgraDcFFFFi0Ecbyd:m:jjjbHjjjjbbhwaoaoyd9GgqcefBd9GaoaqcdtfawBdbawcFearz:ojjjbhkdnaiTmbalcd4hlaDcufhxcbhminamhDdnavTmbavamcdtfydbhDkcbadaDal2cdtfgDydlgwawcjjjj94SEgwcH4aw7c:F:b:DD2cbaDydbgwawcjjjj94SEgwcH4aw7c;D;O:B8J27cbaDydwgDaDcjjjj94SEgDcH4aD7c:3F;N8N27axGhwamcdthPdndndnavTmbakawcdtfgrydbgDcuSmeadavaPfydbal2cdtfgsIdbhzcehqinaqhrdnadavaDcdtfydbal2cdtfgqIdbaz9CmbaqIdlasIdl9CmbaqIdwasIdw9BmlkarcefhqakawarfaxGgwcdtfgrydbgDcu9hmbxdkkakawcdtfgrydbgDcuSmbadamal2cdtfgsIdbhzcehqinaqhrdnadaDal2cdtfgqIdbaz9CmbaqIdlasIdl9CmbaqIdwasIdw9BmikarcefhqakawarfaxGgwcdtfgrydbgDcu9hmbkkaramBdbamhDkabaPfaDBdbamcefgmai9hmbkkakcbyd1:jjjbH:bjjjbbaoaoyd9GcufBd9GdnaeTmbaiTmbcbhDaehwinawaDBdbawclfhwaiaDcefgD9hmbkcbhDaehwindnaDabydbgrSmbawaearcdtfgrydbBdbaraDBdbkawclfhwabclfhbaiaDcefgD9hmbkkk;Qodvuv998Jjjjjbca9Rgvczfcwfcbyd11jjbBdbavcb8Pdj1jjb83izavcwfcbydN1jjbBdbavcb8Pd:m1jjb83ibdnadTmbaicd4hodnabmbdnalTmbcbhrinaealarcdtfydbao2cdtfhwcbhiinavczfaifgDawaifIdbgqaDIdbgkakaq9EEUdbavaifgDaqaDIdbgkakaq9DEUdbaiclfgicx9hmbkarcefgrad9hmbxikkaocdthrcbhwincbhiinavczfaifgDaeaifIdbgqaDIdbgkakaq9EEUdbavaifgDaqaDIdbgkakaq9DEUdbaiclfgicx9hmbkaearfheawcefgwad9hmbxdkkdnalTmbcbhrinabarcx2fgiaealarcdtfydbao2cdtfgwIdbUdbaiawIdlUdlaiawIdwUdwcbhiinavczfaifgDawaifIdbgqaDIdbgkakaq9EEUdbavaifgDaqaDIdbgkakaq9DEUdbaiclfgicx9hmbkarcefgrad9hmbxdkkaocdthlcbhraehwinabarcx2fgiaearao2cdtfgDIdbUdbaiaDIdlUdlaiaDIdwUdwcbhiinavczfaifgDawaifIdbgqaDIdbgkakaq9EEUdbavaifgDaqaDIdbgkakaq9DEUdbaiclfgicx9hmbkawalfhwarcefgrad9hmbkkJbbbbavIdbavIdzgk:tgqaqJbbbb9DEgqavIdlavIdCgx:tgmamaq9DEgqavIdwavIdKgm:tgPaPaq9DEhPdnabTmbadTmbJbbbbJbbjZaP:vaPJbbbb9BEhqinabaqabIdbak:tNUdbabclfgvaqavIdbax:tNUdbabcwfgvaqavIdbam:tNUdbabcxfhbadcufgdmbkkaPk:ZlewudnaeTmbcbhvabhoinaoavBdbaoclfhoaeavcefgv9hmbkkdnaiTmbcbhrinadarcdtfhwcbhDinalawaDcdtgvc;a1jjbfydbcdtfydbcdtfydbhodnabalawavfydbcdtfydbgqcdtfgkydbgvaqSmbinakabavgqcdtfgxydbgvBdbaxhkaqav9hmbkkdnabaocdtfgkydbgvaoSmbinakabavgocdtfgxydbgvBdbaxhkaoav9hmbkkdnaqaoSmbabaqaoaqao0Ecdtfaqaoaqao6EBdbkaDcefgDci9hmbkarcifgrai6mbkkdnaembcbskcbhxindnalaxcdtgvfydbax9hmbaxhodnabavfgDydbgvaxSmbaDhqinaqabavgocdtfgkydbgvBdbakhqaoav9hmbkkaDaoBdbkaxcefgxae9hmbkcbhvabhocbhkindndnavalydbgq9hmbdnavaoydbgq9hmbaoakBdbakcefhkxdkaoabaqcdtfydbBdbxekaoabaqcdtfydbBdbkaoclfhoalclfhlaeavcefgv9hmbkakk;Jiilud99duabcbaecltz:ojjjbhvdnalTmbadhoaihralhwinarcwfIdbhDarclfIdbhqavaoydbcltfgkarIdbakIdbMUdbakclfgxaqaxIdbMUdbakcwfgxaDaxIdbMUdbakcxfgkakIdbJbbjZMUdbaoclfhoarcxfhrawcufgwmbkkdnaeTmbavhraehkinarcxfgoIdbhDaocbBdbararIdbJbbbbJbbjZaD:vaDJbbbb9BEgDNUdbarclfgoaDaoIdbNUdbarcwfgoaDaoIdbNUdbarczfhrakcufgkmbkkdnalTmbinavadydbcltfgrcxfgkaicwfIdbarcwfIdb:tgDaDNaiIdbarIdb:tgDaDNaiclfIdbarclfIdb:tgDaDNMMgDakIdbgqaqaD9DEUdbadclfhdaicxfhialcufglmbkkdnaeTmbavcxfhrinabarIdbUdbarczfhrabclfhbaecufgembkkk8MbabaeadaialavcbcbcbcbcbaoarawaDz:bjjjbk8MbabaeadaialavaoarawaDaqakaxamaPz:bjjjbk:DCoDud99rue99iul998Jjjjjbc;Wb9Rgw8KjjjjbdndnarmbcbhDxekawcxfcbc;Kbz:ojjjb8Aawcuadcx2adc;v:Q;v:Qe0Ecbyd:m:jjjbHjjjjbbgqBdxawceBd2aqaeadaicbz:ejjjb8AawcuadcdtadcFFFFi0Egkcbyd:m:jjjbHjjjjbbgxBdzawcdBd2adcd4adfhmceheinaegicetheaiam6mbkcbhPawcuaicdtgsaicFFFFi0Ecbyd:m:jjjbHjjjjbbgzBdCawciBd2dndnar:ZgH:rJbbbZMgO:lJbbb9p9DTmbaO:Ohexekcjjjj94hekaicufhAc:bwhmcbhCadhXcbhQinaChLaeamgKcufaeaK9iEaPgDcefaeaD9kEhYdndnadTmbaYcuf:YhOaqhiaxheadhmindndnaiIdbaONJbbbZMg8A:lJbbb9p9DTmba8A:OhCxekcjjjj94hCkaCcCthCdndnaiclfIdbaONJbbbZMg8A:lJbbb9p9DTmba8A:OhExekcjjjj94hEkaEcqtaCVhCdndnaicwfIdbaONJbbbZMg8A:lJbbb9p9DTmba8A:OhExekcjjjj94hEkaeaCaEVBdbaicxfhiaeclfheamcufgmmbkazcFeasz:ojjjbh3cbh5cbhPindna3axaPcdtfydbgCcm4aC7c:v;t;h;Ev2gics4ai7aAGgmcdtfgEydbgecuSmbaeaCSmbcehiina3amaifaAGgmcdtfgEydbgecuSmeaicefhiaeaC9hmbkkaEaCBdba5aecuSfh5aPcefgPad9hmbxdkkazcFeasz:ojjjb8Acbh5kaDaYa5ar0giEhPaLa5aiEhCdna5arSmbaYaKaiEgmaP9Rcd9imbdndnaQcl0mbdnaX:ZgOaL:Zg8A:taY:Yg8EaD:Y:tg8Fa8EaK:Y:tgaa5:ZghaH:tNNNaOaH:taaNa8Aah:tNa8AaH:ta8FNahaO:tNM:va8EMJbbbZMgO:lJbbb9p9DTmbaO:Ohexdkcjjjj94hexekaPamfcd9Theka5aXaiEhXaQcefgQcs9hmekkdndnaCmbcihicbhDxekcbhiawakcbyd:m:jjjbHjjjjbbg5BdKawclBd2aPcuf:Yh8AdndnadTmbaqhiaxheadhmindndnaiIdba8ANJbbbZMgO:lJbbb9p9DTmbaO:OhCxekcjjjj94hCkaCcCthCdndnaiclfIdba8ANJbbbZMgO:lJbbb9p9DTmbaO:OhExekcjjjj94hEkaEcqtaCVhCdndnaicwfIdba8ANJbbbZMgO:lJbbb9p9DTmbaO:OhExekcjjjj94hEkaeaCaEVBdbaicxfhiaeclfheamcufgmmbkazcFeasz:ojjjbh3cbhDcbhYindndndna3axaYcdtgKfydbgCcm4aC7c:v;t;h;Ev2gics4ai7aAGgmcdtfgEydbgecuSmbcehiinaxaecdtgefydbaCSmdamaifheaicefhia3aeaAGgmcdtfgEydbgecu9hmbkkaEaYBdbaDhiaDcefhDxeka5aefydbhika5aKfaiBdbaYcefgYad9hmbkcuaDc32giaDc;j:KM;jb0EhexekazcFeasz:ojjjb8AcbhDcbhekawaecbyd:m:jjjbHjjjjbbgeBd3awcvBd2aecbaiz:ojjjbhEavcd4hKdnadTmbdnalTmbaKcdth3a5hCaqhealhmadhAinaEaCydbc32fgiaeIdbaiIdbMUdbaiaeclfIdbaiIdlMUdlaiaecwfIdbaiIdwMUdwaiamIdbaiIdxMUdxaiamclfIdbaiIdzMUdzaiamcwfIdbaiIdCMUdCaiaiIdKJbbjZMUdKaCclfhCaecxfheama3fhmaAcufgAmbxdkka5hmaqheadhCinaEamydbc32fgiaeIdbaiIdbMUdbaiaeclfIdbaiIdlMUdlaiaecwfIdbaiIdwMUdwaiaiIdxJbbbbMUdxaiaiIdzJbbbbMUdzaiaiIdCJbbbbMUdCaiaiIdKJbbjZMUdKamclfhmaecxfheaCcufgCmbkkdnaDTmbaEhiaDheinaiaiIdbJbbbbJbbjZaicKfIdbgO:vaOJbbbb9BEgONUdbaiclfgmaOamIdbNUdbaicwfgmaOamIdbNUdbaicxfgmaOamIdbNUdbaiczfgmaOamIdbNUdbaicCfgmaOamIdbNUdbaic3fhiaecufgembkkcbhCawcuaDcdtgYaDcFFFFi0Egicbyd:m:jjjbHjjjjbbgeBdaawcoBd2awaicbyd:m:jjjbHjjjjbbg3Bd8KaecFeaYz:ojjjbhxdnadTmbJbbjZJbbjZa8A:vaPceSEaoNgOaONh8AaKcdthPalheina8Aaec;81jjbalEgmIdwaEa5ydbgAc32fgiIdC:tgOaONamIdbaiIdx:tgOaONamIdlaiIdz:tgOaONMMNaqcwfIdbaiIdw:tgOaONaqIdbaiIdb:tgOaONaqclfIdbaiIdl:tgOaONMMMhOdndnaxaAcdtgifgmydbcuSmba3aifIdbaO9ETmekamaCBdba3aifaOUdbka5clfh5aqcxfhqaeaPfheadaCcefgC9hmbkkabaxaYz:njjjb8AcrhikaicdthiinaiTmeaic98fgiawcxffydbcbyd1:jjjbH:bjjjbbxbkkawc;Wbf8KjjjjbaDk:Ydidui99ducbhi8Jjjjjbca9Rglczfcwfcbyd11jjbBdbalcb8Pdj1jjb83izalcwfcbydN1jjbBdbalcb8Pd:m1jjb83ibdndnaembJbbjFhvJbbjFhoJbbjFhrxekadcd4cdthwincbhdinalczfadfgDabadfIdbgvaDIdbgoaoav9EEUdbaladfgDavaDIdbgoaoav9DEUdbadclfgdcx9hmbkabawfhbaicefgiae9hmbkalIdwalIdK:thralIdlalIdC:thoalIdbalIdz:thvkJbbbbavavJbbbb9DEgvaoaoav9DEgvararav9DEk9DeeuabcFeaicdtz:ojjjbhlcbhbdnadTmbindnalaeydbcdtfgiydbcu9hmbaiabBdbabcefhbkaeclfheadcufgdmbkkabk9teiucbcbyd:q:jjjbgeabcifc98GfgbBd:q:jjjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;teeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk:3eedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdxaialBdwaialBdlaialBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabk9teiucbcbyd:q:jjjbgeabcrfc94GfgbBd:q:jjjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik9:eiuZbhedndncbyd:q:jjjbgdaecztgi9nmbcuheadai9RcFFifcz4nbcuSmekadhekcbabae9Rcifc98Gcbyd:q:jjjbfgdBd:q:jjjbdnadZbcztge9nmbadae9RcFFifcz4nb8Akkk:Iedbcjwk1eFFuuFFuuFFuuFFuFFFuFFFuFbbbbbbbbeeebeebebbeeebebbbbbebebbbbbbbbbebbbdbbbbbbbebbbebbbdbbbbbbbbbbbeeeeebebbebbebebbbeebbbbbbbbbbbbbbbbbbbbbc1Dkxebbbdbbb:GNbb",e=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var s,r=WebAssembly.instantiate(a(t),{}).then(function(p){s=p.instance,s.exports.__wasm_call_ctors()});function a(p){for(var u=new Uint8Array(p.length),g=0;g<p.length;++g){var h=p.charCodeAt(g);u[g]=h>96?h-97:h>64?h-39:h+4}for(var y=0,g=0;g<p.length;++g)u[y++]=u[g]<60?e[u[g]]:(u[g]-60)*64+u[++g];return u.buffer.slice(0,y)}function n(p){if(!p)throw new Error("Assertion failed")}function i(p){return new Uint8Array(p.buffer,p.byteOffset,p.byteLength)}function o(p,u,g){var h=s.exports.sbrk,y=h(u.length*4),w=h(g*4),v=new Uint8Array(s.exports.memory.buffer),x=i(u);v.set(x,y);var T=p(w,y,u.length,g);v=new Uint8Array(s.exports.memory.buffer);var E=new Uint32Array(g);new Uint8Array(E.buffer).set(v.subarray(w,w+g*4)),x.set(v.subarray(y,y+u.length*4)),h(y-h(0));for(var A=0;A<u.length;++A)u[A]=E[u[A]];return[E,T]}function c(p){for(var u=0,g=0;g<p.length;++g){var h=p[g];u=u<h?h:u}return u}function l(p,u,g,h,y,w,v,x,T){var E=s.exports.sbrk,A=E(4),N=E(g*4),I=E(y*w),R=E(g*4),C=new Uint8Array(s.exports.memory.buffer);C.set(i(h),I),C.set(i(u),R);var _=p(N,R,g,I,y,w,v,x,T,A);C=new Uint8Array(s.exports.memory.buffer);var P=new Uint32Array(_);i(P).set(C.subarray(N,N+_*4));var O=new Float32Array(1);return i(O).set(C.subarray(A,A+4)),E(A-E(0)),[P,O[0]]}function d(p,u,g,h,y,w,v,x,T,E,A,N,I){var R=s.exports.sbrk,C=R(4),_=R(g*4),P=R(y*w),O=R(y*x),F=R(T.length*4),D=R(g*4),$=E?R(y):0,q=new Uint8Array(s.exports.memory.buffer);q.set(i(h),P),q.set(i(v),O),q.set(i(T),F),q.set(i(u),D),E&&q.set(i(E),$);var Q=p(_,D,g,P,y,w,O,x,F,T.length,$,A,N,I,C);q=new Uint8Array(s.exports.memory.buffer);var te=new Uint32Array(Q);i(te).set(q.subarray(_,_+Q*4));var X=new Float32Array(1);return i(X).set(q.subarray(C,C+4)),R(C-R(0)),[te,X[0]]}function f(p,u,g,h){var y=s.exports.sbrk,w=y(g*h),v=new Uint8Array(s.exports.memory.buffer);v.set(i(u),w);var x=p(w,g,h);return y(w-y(0)),x}function b(p,u,g,h,y,w,v,x){var T=s.exports.sbrk,E=T(x*4),A=T(g*h),N=T(g*w),I=new Uint8Array(s.exports.memory.buffer);I.set(i(u),A),y&&I.set(i(y),N);var R=p(E,A,g,h,N,w,v,x);I=new Uint8Array(s.exports.memory.buffer);var C=new Uint32Array(R);return i(C).set(I.subarray(E,E+R*4)),T(E-T(0)),C}var m={LockBorder:1,Sparse:2,ErrorAbsolute:4,Prune:8,_InternalDebug:1<<30};return{ready:r,supported:!0,compactMesh:function(p){n(p instanceof Uint32Array||p instanceof Int32Array||p instanceof Uint16Array||p instanceof Int16Array),n(p.length%3==0);var u=p.BYTES_PER_ELEMENT==4?p:new Uint32Array(p);return o(s.exports.meshopt_optimizeVertexFetchRemap,u,c(p)+1)},simplify:function(p,u,g,h,y,w){n(p instanceof Uint32Array||p instanceof Int32Array||p instanceof Uint16Array||p instanceof Int16Array),n(p.length%3==0),n(u instanceof Float32Array),n(u.length%g==0),n(g>=3),n(h>=0&&h<=p.length),n(h%3==0),n(y>=0);for(var v=0,x=0;x<(w?w.length:0);++x)n(w[x]in m),v|=m[w[x]];var T=p.BYTES_PER_ELEMENT==4?p:new Uint32Array(p),E=l(s.exports.meshopt_simplify,T,p.length,u,u.length/g,g*4,h,y,v);return E[0]=p instanceof Uint32Array?E[0]:new p.constructor(E[0]),E},simplifyWithAttributes:function(p,u,g,h,y,w,v,x,T,E){n(p instanceof Uint32Array||p instanceof Int32Array||p instanceof Uint16Array||p instanceof Int16Array),n(p.length%3==0),n(u instanceof Float32Array),n(u.length%g==0),n(g>=3),n(h instanceof Float32Array),n(h.length%y==0),n(y>=0),n(v==null||v instanceof Uint8Array),n(v==null||v.length==u.length/g),n(x>=0&&x<=p.length),n(x%3==0),n(T>=0),n(Array.isArray(w)),n(y>=w.length),n(w.length<=32);for(var A=0;A<w.length;++A)n(w[A]>=0);for(var N=0,A=0;A<(E?E.length:0);++A)n(E[A]in m),N|=m[E[A]];var I=p.BYTES_PER_ELEMENT==4?p:new Uint32Array(p),R=d(s.exports.meshopt_simplifyWithAttributes,I,p.length,u,u.length/g,g*4,h,y*4,new Float32Array(w),v?new Uint8Array(v):null,x,T,N);return R[0]=p instanceof Uint32Array?R[0]:new p.constructor(R[0]),R},getScale:function(p,u){return n(p instanceof Float32Array),n(p.length%u==0),n(u>=3),f(s.exports.meshopt_simplifyScale,p,p.length/u,u*4)},simplifyPoints:function(p,u,g,h,y,w){return n(p instanceof Float32Array),n(p.length%u==0),n(u>=3),n(g>=0&&g<=p.length/u),h?(n(h instanceof Float32Array),n(h.length%y==0),n(y>=3),n(p.length/u==h.length/y),b(s.exports.meshopt_simplifyPoints,p,p.length/u,u*4,h,y*4,w,g)):b(s.exports.meshopt_simplifyPoints,p,p.length/u,u*4,void 0,0,0,g)}}})();var vT=(function(){var t="b9H79TebbbeVx9Geueu9Geub9Gbb9Giuuueu9Gmuuuuuuuuuuu9999eu9Gvuuuuueu9Gwuuuuuuuub9Gxuuuuuuuuuuuueu9Gkuuuuuuuuuu99eu9Gouuuuuub9Gruuuuuuub9GluuuubiOHdilvorwDqqkbiibeilve9Weiiviebeoweuec;G:Odkr:Yewo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9I919P29K9nW79O2Wt79c9V919U9KbeX9TW79O9V9Wt9F9I919P29K9nW79O2Wt7bo39TW79O9V9Wt9F9J9V9T9W91tWJ2917tWV9c9V919U9K7br39TW79O9V9Wt9F9J9V9T9W91tW9nW79O2Wt9c9V919U9K7bDL9TW79O9V9Wt9F9V9Wt9P9T9P96W9nW79O2Wtbql79IV9RbkDwebcekdsPq;Q9BHdbkIbabaec9:fgefcufae9Ugeabci9Uadfcufad9Ugbaeab0Ek:w8KDPue99eux99dui99euo99iu8Jjjjjbc:WD9Rgm8KjjjjbdndnalmbcbhPxekamc:Cwfcbc;Kbz:njjjb8Adndnalcb9imbaoal9nmbamcuaocdtaocFFFFi0Egscbyd;y1jjbHjjjjbbgzBd:CwamceBd;8wamascbyd;y1jjbHjjjjbbgHBd:GwamcdBd;8wamcualcdtalcFFFFi0Ecbyd;y1jjbHjjjjbbgOBd:KwamciBd;8waihsalhAinazasydbcdtfcbBdbasclfhsaAcufgAmbkaihsalhAinazasydbcdtfgCaCydbcefBdbasclfhsaAcufgAmbkaihsalhCcbhXindnazasydbcdtgQfgAydbcb9imbaHaQfaXBdbaAaAydbgQcjjjj94VBdbaQaXfhXkasclfhsaCcufgCmbkalci9UhLdnalci6mbcbhsaihAinaAcwfydbhCaAclfydbhXaHaAydbcdtfgQaQydbgQcefBdbaOaQcdtfasBdbaHaXcdtfgXaXydbgXcefBdbaOaXcdtfasBdbaHaCcdtfgCaCydbgCcefBdbaOaCcdtfasBdbaAcxfhAaLascefgs9hmbkkaihsalhAindnazasydbcdtgCfgXydbgQcu9kmbaXaQcFFFFrGgQBdbaHaCfgCaCydbaQ9RBdbkasclfhsaAcufgAmbxdkkamcuaocdtgsaocFFFFi0EgAcbyd;y1jjbHjjjjbbgzBd:CwamceBd;8wamaAcbyd;y1jjbHjjjjbbgHBd:GwamcdBd;8wamcualcdtalcFFFFi0Ecbyd;y1jjbHjjjjbbgOBd:KwamciBd;8wazcbasz:njjjbhXalci9UhLaihsalhAinaXasydbcdtfgCaCydbcefBdbasclfhsaAcufgAmbkdnaoTmbcbhsaHhAaXhCaohQinaAasBdbaAclfhAaCydbasfhsaCclfhCaQcufgQmbkkdnalci6mbcbhsaihAinaAcwfydbhCaAclfydbhQaHaAydbcdtfgKaKydbgKcefBdbaOaKcdtfasBdbaHaQcdtfgQaQydbgQcefBdbaOaQcdtfasBdbaHaCcdtfgCaCydbgCcefBdbaOaCcdtfasBdbaAcxfhAaLascefgs9hmbkkaoTmbcbhsaohAinaHasfgCaCydbaXasfydb9RBdbasclfhsaAcufgAmbkkamaLcbyd;y1jjbHjjjjbbgsBd:OwamclBd;8wascbaLz:njjjbhYamcuaLcK2alcjjjjd0Ecbyd;y1jjbHjjjjbbg8ABd:SwamcvBd;8wJbbbbhEdnalci6g3mbarcd4hKaihAa8AhsaLhrJbbbbh5inavaAclfydbaK2cdtfgCIdlh8EavaAydbaK2cdtfgXIdlhEavaAcwfydbaK2cdtfgQIdlh8FaCIdwhaaXIdwhhaQIdwhgasaCIdbg8JaXIdbg8KMaQIdbg8LMJbbnn:vUdbasclfaXIdlaCIdlMaQIdlMJbbnn:vUdbaQIdwh8MaCIdwh8NaXIdwhyascxfa8EaE:tg8Eagah:tggNa8FaE:tg8Faaah:tgaN:tgEJbbbbJbbjZa8Ja8K:tg8Ja8FNa8La8K:tg8Ka8EN:tghahNaEaENaaa8KNaga8JN:tgEaENMM:rg8K:va8KJbbbb9BEg8ENUdbasczfaEa8ENUdbascCfaha8ENUdbascwfa8Maya8NMMJbbnn:vUdba5a8KMh5aAcxfhAascKfhsarcufgrmbka5aL:Z:vJbbbZNhEkamcuaLcdtalcFFFF970Ecbyd;y1jjbHjjjjbbgCBd:WwamcoBd;8waEaq:ZNhEdna3mbcbhsaChAinaAasBdbaAclfhAaLascefgs9hmbkkaE:rhhcuh8PamcuaLcltalcFFFFd0Ecbyd;y1jjbHjjjjbbgIBd:0wamcrBd;8wcbaIa8AaCaLz:djjjb8AJFFuuhyJFFuuh8RJFFuuh8Sdnalci6gXmbJFFuuh8Sa8AhsaLhAJFFuuh8RJFFuuhyinascwfIdbgEayayaE9EEhyasclfIdbgEa8Ra8RaE9EEh8RasIdbgEa8Sa8SaE9EEh8SascKfhsaAcufgAmbkkahJbbbZNhgamaocetgscuaocu9kEcbyd;y1jjbHjjjjbbgABd:4waAcFeasz:njjjbhCdnaXmbcbhAJFFuuhEa8Ahscuh8PinascwfIdbay:tghahNasIdba8S:tghahNasclfIdba8R:tghahNMM:rghaEa8PcuSahaE9DVgXEhEaAa8PaXEh8PascKfhsaLaAcefgA9hmbkkamczfcbcjwz:njjjb8Aamcwf9cb83ibam9cb83ibagaxNhRJbbjZak:th8Ncbh8UJbbbbh8VJbbbbh8WJbbbbh8XJbbbbh8YJbbbbh8ZJbbbbh80cbh81cbhPinJbbbbhEdna8UTmbJbbjZa8U:Z:vhEkJbbbbhhdna80a80Na8Ya8YNa8Za8ZNMMg8KJbbbb9BmbJbbjZa8K:r:vhhka8XaENh5a8WaENh8Fa8VaENhaa8PhQdndndndndna8UaPVTmbamydwgBTmea80ahNh8Ja8ZahNh8La8YahNh8Maeamydbcdtfh83cbh3JFFuuhEcvhXcuhQindnaza83a3cdtfydbcdtgsfydbgvTmbaOaHasfydbcdtfhAindndnaCaiaAydbgKcx2fgsclfydbgrcetf8Vebcs4aCasydbgLcetf8Vebcs4faCascwfydbglcetf8Vebcs4fgombcbhsxekcehsazaLcdtfydbgLceSmbcehsazarcdtfydbgrceSmbcehsazalcdtfydbglceSmbdnarcdSaLcdSfalcdSfcd6mbaocefhsxekaocdfhskdnasaX9kmba8AaKcK2fgLIdwa5:thhaLIdla8F:th8KaLIdbaa:th8EdndnakJbbbb9DTmba8E:lg8Ea8K:lg8Ka8Ea8K9EEg8Kah:lgha8Kah9EEag:vJbbjZMhhxekahahNa8Ea8ENa8Ka8KNMM:rag:va8NNJbbjZMJ9VO:d86JbbjZaLIdCa8JNaLIdxa8MNa8LaLIdzNMMakN:tghahJ9VO:d869DENhhkaKaQasaX6ahaE9DVgLEhQasaXaLEhXahaEaLEhEkaAclfhAavcufgvmbkka3cefg3aB9hmbkkaQcu9hmekama5Ud:ODama8FUd:KDamaaUd:GDamcuBd:qDamcFFF;7rBdjDaIcba8AaYamc:GDfakJbbbb9Damc:qDfamcjDfz:ejjjbamyd:qDhQdndnaxJbbbb9ETmba8UaD6mbaQcuSmeceh3amIdjDaR9EmixdkaQcu9hmekdna8UTmbdnamydlgza8Uci2fgsciGTmbadasfcba8Uazcu7fciGcefz:njjjb8AkabaPcltfgzam8Pib83dbazcwfamcwf8Pib83dbaPcefhPkc3hzinazc98Smvamc:Cwfazfydbcbyd;u1jjbH:bjjjbbazc98fhzxbkkcbh3a8Uaq9pmbamydwaCaiaQcx2fgsydbcetf8Vebcs4aCascwfydbcetf8Vebcs4faCasclfydbcetf8Vebcs4ffaw9nmekcbhscbhAdna81TmbcbhAamczfhXinamczfaAcdtfaXydbgLBdbaXclfhXaAaYaLfRbbTfhAa81cufg81mbkkamydwhlamydbhXam9cu83i:GDam9cu83i:ODam9cu83i:qDam9cu83i:yDaAc;8eaAclfc:bd6Eh81inamcjDfasfcFFF;7rBdbasclfgscz9hmbka81cdthBdnalTmbaeaXcdtfhocbhrindnazaoarcdtfydbcdtgsfydbgvTmbaOaHasfydbcdtfhAcuhLcuhsinazaiaAydbgKcx2fgXclfydbcdtfydbazaXydbcdtfydbfazaXcwfydbcdtfydbfgXasaXas6gXEhsaKaLaXEhLaAclfhAavcufgvmbkaLcuSmba8AaLcK2fgAIdway:tgEaENaAIdba8S:tgEaENaAIdla8R:tgEaENMM:rhEcbhAindndnasamc:qDfaAfgvydbgX6mbasaX9hmeaEamcjDfaAfIdb9FTmekavasBdbamc:GDfaAfaLBdbamcjDfaAfaEUdbxdkaAclfgAcz9hmbkkarcefgral9hmbkkamczfaBfhLcbhscbhAindnamc:GDfasfydbgXcuSmbaLaAcdtfaXBdbaAcefhAkasclfgscz9hmbkaAa81fg81TmbJFFuuhhcuhKamczfhsa81hvcuhLina8AasydbgXcK2fgAIdway:tgEaENaAIdba8S:tgEaENaAIdla8R:tgEaENMM:rhEdndnazaiaXcx2fgAclfydbcdtfydbazaAydbcdtfydbfazaAcwfydbcdtfydbfgAaL6mbaAaL9hmeaEah9DTmekaEhhaAhLaXhKkasclfhsavcufgvmbkaKcuSmbaKhQkdnamaiaQcx2fgrydbarclfydbarcwfydbaCabaeadaPawaqa3z:fjjjbTmbaPcefhPJbbbbh8VJbbbbh8WJbbbbh8XJbbbbh8YJbbbbh8ZJbbbbh80kcbhXinaOaHaraXcdtfydbcdtgAfydbcdtfgKhsazaAfgvydbgLhAdnaLTmbdninasydbaQSmeasclfhsaAcufgATmdxbkkasaKaLcdtfc98fydbBdbavavydbcufBdbkaXcefgXci9hmbka8AaQcK2fgsIdbhEasIdlhhasIdwh8KasIdxh8EasIdzh5asIdCh8FaYaQfce86bba80a8FMh80a8Za5Mh8Za8Ya8EMh8Ya8Xa8KMh8Xa8WahMh8Wa8VaEMh8Vamydxh8Uxbkkamc:WDf8KjjjjbaPk;Vvivuv99lu8Jjjjjbca9Rgv8Kjjjjbdndnalcw0mbaiydbhoaeabcitfgralcdtcufBdlaraoBdbdnalcd6mbaiclfhoalcufhwarcxfhrinaoydbhDarcuBdbarc98faDBdbarcwfhraoclfhoawcufgwmbkkalabfhrxekcbhDavczfcwfcbBdbav9cb83izavcwfcbBdbav9cb83ibJbbjZhqJbbjZhkinadaiaDcdtfydbcK2fhwcbhrinavczfarfgoawarfIdbgxaoIdbgm:tgPakNamMgmUdbavarfgoaPaxam:tNaoIdbMUdbarclfgrcx9hmbkJbbjZaqJbbjZMgq:vhkaDcefgDal9hmbkcbhoadcbcecdavIdlgxavIdwgm9GEgravIdbgPam9GEaraPax9GEgscdtgrfhzavczfarfIdbhxaihralhwinaiaocdtfgDydbhHaDarydbgOBdbaraHBdbarclfhraoazaOcK2fIdbax9Dfhoawcufgwmbkaeabcitfhrdndnaocv6mbaoalc98f6mekaraiydbBdbaralcdtcufBdlaiclfhoalcufhwarcxfhrinaoydbhDarcuBdbarc98faDBdbarcwfhraoclfhoawcufgwmbkalabfhrxekaraxUdbararydlc98GasVBdlabcefaeadaiaoz:djjjbhwararydlciGawabcu7fcdtVBdlawaeadaiaocdtfalao9Rz:djjjbhrkavcaf8Kjjjjbark:;idiud99dndnabaecitfgwydlgDciGgqciSmbinabcbaDcd4gDalaqcdtfIdbawIdb:tgkJbbbb9FEgwaecefgefadaialavaoarz:ejjjbak:larIdb9FTmdabawaD7aefgecitfgwydlgDciGgqci9hmbkkabaecitfgeclfhbdnavmbcuhwindnaiaeydbgDfRbbmbadaDcK2fgqIdwalIdw:tgkakNaqIdbalIdb:tgkakNaqIdlalIdl:tgkakNMM:rgkarIdb9DTmbarakUdbaoaDBdbkaecwfheawcefgwabydbcd46mbxdkkcuhwindnaiaeydbgDfRbbmbadaDcK2fgqIdbalIdb:t:lgkaqIdlalIdl:t:lgxakax9EEgkaqIdwalIdw:t:lgxakax9EEgkarIdb9DTmbarakUdbaoaDBdbkaecwfheawcefgwabydbcd46mbkkk;llevudnabydwgxaladcetfgm8Vebcs4alaecetfgP8Vebgscs4falaicetfgz8Vebcs4ffaD0abydxaq9pVakVgDce9hmbavawcltfgxab8Pdb83dbaxcwfabcwfgx8Pdb83dbdnaxydbgqTmbaoabydbcdtfhxaqhsinalaxydbcetfcFFi87ebaxclfhxascufgsmbkkdnabydxglci2gsabydlgxfgkciGTmbarakfcbalaxcu7fciGcefz:njjjb8Aabydxci2hsabydlhxabydwhqkab9cb83dwababydbaqfBdbabascifc98GaxfBdlaP8Vebhscbhxkdnascztcz91cu9kmbabaxcefBdwaPax87ebaoabydbcdtfaxcdtfaeBdbkdnam8Uebcu9kmbababydwgxcefBdwamax87ebaoabydbcdtfaxcdtfadBdbkdnaz8Uebcu9kmbababydwgxcefBdwazax87ebaoabydbcdtfaxcdtfaiBdbkarabydlfabydxci2faPRbb86bbarabydlfabydxci2fcefamRbb86bbarabydlfabydxci2fcdfazRbb86bbababydxcefBdxaDk8LbabaeadaialavaoarawaDaDaqJbbbbz:cjjjbk;Nkovud99euv99eul998Jjjjjbc:W;ae9Rgo8KjjjjbdndnadTmbavcd4hrcbhwcbhDindnaiaeclfydbar2cdtfgvIdbaiaeydbar2cdtfgqIdbgk:tgxaiaecwfydbar2cdtfgmIdlaqIdlgP:tgsNamIdbak:tgzavIdlaP:tgPN:tgkakNaPamIdwaqIdwgH:tgONasavIdwaH:tgHN:tgPaPNaHazNaOaxN:tgxaxNMM:rgsJbbbb9Bmbaoc:W:qefawcx2fgAakas:vUdwaAaxas:vUdlaAaPas:vUdbaoc8Wfawc8K2fgAaq8Pdb83dbaAav8Pdb83dxaAam8Pdb83dKaAcwfaqcwfydbBdbaAcCfavcwfydbBdbaAcafamcwfydbBdbawcefhwkaecxfheaDcifgDad6mbkab9cb83dbabcyf9cb83dbabcaf9cb83dbabcKf9cb83dbabczf9cb83dbabcwf9cb83dbawTmeaocbBd8Sao9cb83iKao9cb83izaoczfaoc8Wfawci2cxaoc8Sfcbcrz1jjjbaoIdKhCaoIdChXaoIdzhQao9cb83iwao9cb83ibaoaoc:W:qefawcxaoc8Sfcbciz1jjjbJbbjZhkaoIdwgPJbbbbJbbjZaPaPNaoIdbgPaPNaoIdlgsasNMM:rgx:vaxJbbbb9BEgzNhxasazNhsaPazNhzaoc:W:qefheawhvinaecwfIdbaxNaeIdbazNasaeclfIdbNMMgPakaPak9DEhkaecxfheavcufgvmbkabaCUdwabaXUdlabaQUdbabaoId3UdxdndnakJ;n;m;m899FmbJbbbbhPaoc:W:qefheaoc8WfhvinaCavcwfIdb:taecwfIdbgHNaQavIdb:taeIdbgONaXavclfIdb:taeclfIdbgLNMMaxaHNazaONasaLNMM:vgHaPaHaP9EEhPavc8KfhvaecxfheawcufgwmbkabaxUd8KabasUdaabazUd3abaCaxaPN:tUdKabaXasaPN:tUdCabaQazaPN:tUdzabJbbjZakakN:t:rgkUdydndnaxJbbj:;axJbbj:;9GEgPJbbjZaPJbbjZ9FEJbb;:9cNJbbbZJbbb:;axJbbbb9GEMgP:lJbbb9p9DTmbaP:Ohexekcjjjj94hekabae86b8UdndnasJbbj:;asJbbj:;9GEgPJbbjZaPJbbjZ9FEJbb;:9cNJbbbZJbbb:;asJbbbb9GEMgP:lJbbb9p9DTmbaP:Ohvxekcjjjj94hvkabav86bRdndnazJbbj:;azJbbj:;9GEgPJbbjZaPJbbjZ9FEJbb;:9cNJbbbZJbbb:;azJbbbb9GEMgP:lJbbb9p9DTmbaP:Ohqxekcjjjj94hqkabaq86b8SdndnaecKtcK91:YJbb;:9c:vax:t:lavcKtcK91:YJbb;:9c:vas:t:laqcKtcK91:YJbb;:9c:vaz:t:lakMMMJbb;:9cNJbbjZMgk:lJbbb9p9DTmbak:Ohexekcjjjj94hekaecFbaecFb9iEhexekabcjjj;8iBdycFbhekabae86b8Vxekab9cb83dbabcyf9cb83dbabcaf9cb83dbabcKf9cb83dbabczf9cb83dbabcwf9cb83dbkaoc:W;aef8Kjjjjbk;Iwwvul99iud99eue99eul998Jjjjjbcje9Rgr8Kjjjjbavcd4hwaicd4hDdndnaoTmbarc;abfcbaocdtgvz:njjjb8Aarc;Gbfcbavz:njjjb8AarhvarcafhiaohqinavcFFF97BdbaicFFF;7rBdbaiclfhiavclfhvaqcufgqmbkdnadTmbcbhkinaeakaD2cdtfgvIdwhxavIdlhmavIdbhPalakaw2cdtfIdbhsarc;abfhzarhiarc;GbfhHarcafhqcj1jjbhvaohOinasavcwfIdbaxNavIdbaPNavclfIdbamNMMgAMhCakhXdnaAas:tgAaqIdbgQ9DgLmbaHydbhXkaHaXBdbakhXdnaCaiIdbgK9EmbazydbhXaKhCkazaXBdbaiaCUdbaqaAaQaLEUdbavcxfhvaqclfhqaHclfhHaiclfhiazclfhzaOcufgOmbkakcefgkad9hmbkkadThkJbbbbhCcbhXarc;abfhvarc;Gbfhicbhqinalavydbgzaw2cdtfIdbalaiydbgHaw2cdtfIdbaeazaD2cdtfgzIdwaeaHaD2cdtfgHIdw:tgsasNazIdbaHIdb:tgsasNazIdlaHIdl:tgsasNMM:rMMgsaCasaC9EgzEhCaqaXazEhXaiclfhiavclfhvaoaqcefgq9hmbkaCJbbbZNhKxekadThkcbhXJbbbbhKkJbbbbhCdnaearc;abfaXcdtgifydbgqaD2cdtfgvIdwaearc;GbfaifydbgzaD2cdtfgiIdwgm:tgsasNavIdbaiIdbgY:tgAaANavIdlaiIdlgP:tgQaQNMM:rgxJbbbb9ETmbaxalaqaw2cdtfIdbMalazaw2cdtfIdb:taxaxM:vhCkasaCNamMhmaQaCNaPMhPaAaCNaYMhYdnakmbaDcdthvawcdthiindnalIdbg8AaecwfIdbam:tgCaCNaeIdbaY:tgsasNaeclfIdbaP:tgAaANMM:rgQMgEaK9ETmbJbbbbhxdnaQJbbbb9ETmbaEaK:taQaQM:vhxkaxaCNamMhmaxaANaPMhPaxasNaYMhYa8AaKaQMMJbbbZNhKkaeavfhealaifhladcufgdmbkkabaKUdxabamUdwabaPUdlabaYUdbarcjef8Kjjjjbkjeeiu8Jjjjjbcj8W9Rgr8Kjjjjbaici2hwdnaiTmbawceawce0EhDarhiinaiaeadRbbcdtfydbBdbadcefhdaiclfhiaDcufgDmbkkabarawaladaoz:hjjjbarcj8Wf8Kjjjjbk:3lequ8JjjjjbcjP9Rgl8Kjjjjbcbhvalcjxfcbaiz:njjjb8AdndnadTmbcjehoaehrincuhwarhDcuhqavhkdninawakaoalcjxfaDcefRbbfRbb9RcFeGci6aoalcjxfaDRbbfRbb9RcFeGci6faoalcjxfaDcdfRbbfRbb9RcFeGci6fgxaq9mgmEhwdnammbaxce0mdkaxaqaxaq9kEhqaDcifhDadakcefgk9hmbkkaeawci2fgDcdfRbbhqaDcefRbbhxaDRbbhkaeavci2fgDcifaDawav9Rci2z:qjjjb8Aakalcjxffaocefgo86bbaxalcjxffao86bbaDcdfaq86bbaDcefax86bbaDak86bbaqalcjxffao86bbarcifhravcefgvad9hmbkalcFeaicetz:njjjbhoadci2gDceaDce0EhqcbhxindnaoaeRbbgkcetfgw8UebgDcu9kmbawax87ebaocjlfaxcdtfabakcdtfydbBdbaxhDaxcefhxkaeaD86bbaecefheaqcufgqmbkaxcdthDxekcbhDkabalcjlfaDz:mjjjb8AalcjPf8Kjjjjbk9teiucbcbyd;C1jjbgeabcifc98GfgbBd;C1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;teeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk:3eedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdxaialBdwaialBdlaialBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabk9teiucbcbyd;C1jjbgeabcrfc94GfgbBd;C1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik9:eiuZbhedndncbyd;C1jjbgdaecztgi9nmbcuheadai9RcFFifcz4nbcuSmekadhekcbabae9Rcifc98Gcbyd;C1jjbfgdBd;C1jjbdnadZbcztge9nmbadae9RcFFifcz4nb8Akk:;Deludndndnadch9pmbabaeSmdaeabadfgi9Rcbadcet9R0mekabaead;8qbbxekaeab7ciGhldndndnabae9pmbdnalTmbadhvabhixikdnabciGmbadhvabhixdkadTmiabaeRbb86bbadcufhvdnabcefgiciGmbaecefhexdkavTmiabaeRbe86beadc9:fhvdnabcdfgiciGmbaecdfhexdkavTmiabaeRbd86bdadc99fhvdnabcifgiciGmbaecifhexdkavTmiabaeRbi86biabclfhiaeclfheadc98fhvxekdnalmbdnaiciGTmbadTmlabadcufgifglaeaifRbb86bbdnalciGmbaihdxekaiTmlabadc9:fgifglaeaifRbb86bbdnalciGmbaihdxekaiTmlabadc99fgifglaeaifRbb86bbdnalciGmbaihdxekaiTmlabadc98fgdfaeadfRbb86bbkadcl6mbdnadc98fgocd4cefciGgiTmbaec98fhlabc98fhvinavadfaladfydbBdbadc98fhdaicufgimbkkaocx6mbaec9Wfhvabc9WfhoinaoadfgicxfavadfglcxfydbBdbaicwfalcwfydbBdbaiclfalclfydbBdbaialydbBdbadc9Wfgdci0mbkkadTmdadhidnadciGglTmbaecufhvabcufhoadhiinaoaifavaifRbb86bbaicufhialcufglmbkkadcl6mdaec98fhlabc98fhvinavaifgecifalaifgdcifRbb86bbaecdfadcdfRbb86bbaecefadcefRbb86bbaeadRbb86bbaic98fgimbxikkavcl6mbdnavc98fglcd4cefcrGgdTmbavadcdt9RhvinaiaeydbBdbaeclfheaiclfhiadcufgdmbkkalc36mbinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaiaeydzBdzaiaeydCBdCaiaeydKBdKaiaeyd3Bd3aecafheaicafhiavc9Gfgvci0mbkkavTmbdndnavcrGgdmbavhlxekavc94GhlinaiaeRbb86bbaicefhiaecefheadcufgdmbkkavcw6mbinaiaeRbb86bbaiaeRbe86beaiaeRbd86bdaiaeRbi86biaiaeRbl86blaiaeRbv86bvaiaeRbo86boaiaeRbr86braicwfhiaecwfhealc94fglmbkkabkk9Tdbcjwk9ubbjZbbbbbbbbbbbbbbjZbbbbbbbbbbbbbbjZ86;nAZ86;nAZ86;nAZ86;nA:;86;nAZ86;nAZ86;nAZ86;nA:;86;nAZ86;nAZ86;nAZ86;nA:;bc;uwkxebbbdbbb9GNbb",e=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var s,r=WebAssembly.instantiate(a(t),{}).then(function(p){s=p.instance,s.exports.__wasm_call_ctors()});function a(p){for(var u=new Uint8Array(p.length),g=0;g<p.length;++g){var h=p.charCodeAt(g);u[g]=h>96?h-97:h>64?h-39:h+4}for(var y=0,g=0;g<p.length;++g)u[y++]=u[g]<60?e[u[g]]:(u[g]-60)*64+u[++g];return u.buffer.slice(0,y)}function n(p){if(!p)throw new Error("Assertion failed")}function i(p){return new Uint8Array(p.buffer,p.byteOffset,p.byteLength)}var o=48,c=16;function l(p,u){var g=p.meshlets[u*4+0],h=p.meshlets[u*4+1],y=p.meshlets[u*4+2],w=p.meshlets[u*4+3];return{vertices:p.vertices.subarray(g,g+y),triangles:p.triangles.subarray(h,h+w*3)}}function d(p,u,g,h,y,w,v){var x=s.exports.sbrk,T=s.exports.meshopt_buildMeshletsBound(p.length,y,w),E=x(T*c),A=x(T*y*4),N=x(T*w*3),I=x(p.byteLength),R=x(u.byteLength),C=new Uint8Array(s.exports.memory.buffer);C.set(i(p),I),C.set(i(u),R);var _=s.exports.meshopt_buildMeshlets(E,A,N,I,p.length,R,g,h,y,w,v);C=new Uint8Array(s.exports.memory.buffer);for(var P=C.subarray(E,E+_*c),O=new Uint32Array(P.buffer,P.byteOffset,P.byteLength/4).slice(),F=0;F<_;++F){var D=O[F*4+0],$=O[F*4+1],g=O[F*4+2],q=O[F*4+3];s.exports.meshopt_optimizeMeshlet(A+D*4,N+$,q,g)}var Q=O[(_-1)*4+0],te=O[(_-1)*4+1],X=O[(_-1)*4+2],V=O[(_-1)*4+3],ae=Q+X,Me=te+(V*3+3&-4),we={meshlets:O,vertices:new Uint32Array(C.buffer,A,ae).slice(),triangles:new Uint8Array(C.buffer,N,Me*3).slice(),meshletCount:_};return x(E-x(0)),we}function f(p){var u=new Float32Array(s.exports.memory.buffer,p,o/4);return{centerX:u[0],centerY:u[1],centerZ:u[2],radius:u[3],coneApexX:u[4],coneApexY:u[5],coneApexZ:u[6],coneAxisX:u[7],coneAxisY:u[8],coneAxisZ:u[9],coneCutoff:u[10]}}function b(p,u,g,h){var y=s.exports.sbrk,w=[],v=y(u.byteLength),x=y(p.vertices.byteLength),T=y(p.triangles.byteLength),E=y(o),A=new Uint8Array(s.exports.memory.buffer);A.set(i(u),v),A.set(i(p.vertices),x),A.set(i(p.triangles),T);for(var N=0;N<p.meshletCount;++N){var I=p.meshlets[N*4+0],R=p.meshlets[N*4+0+1],C=p.meshlets[N*4+0+3];s.exports.meshopt_computeMeshletBounds(E,x+I*4,T+R,C,v,g,h),w.push(f(E))}return y(v-y(0)),w}function m(p,u,g,h){var y=s.exports.sbrk,w=y(o),v=y(p.byteLength),x=y(u.byteLength),T=new Uint8Array(s.exports.memory.buffer);T.set(i(p),v),T.set(i(u),x),s.exports.meshopt_computeClusterBounds(w,v,p.length,x,g,h);var E=f(w);return y(w-y(0)),E}return{ready:r,supported:!0,buildMeshlets:function(p,u,g,h,y,w){n(p.length%3==0),n(u instanceof Float32Array),n(u.length%g==0),n(g>=3),n(h<=256||h>0),n(y<=512),n(y%4==0),w=w||0;var v=p.BYTES_PER_ELEMENT==4?p:new Uint32Array(p);return d(v,u,u.length/g,g*4,h,y,w)},computeClusterBounds:function(p,u,g){n(p.length%3==0),n(p.length/3<=512),n(u instanceof Float32Array),n(u.length%g==0),n(g>=3);var h=p.BYTES_PER_ELEMENT==4?p:new Uint32Array(p);return m(h,u,u.length/g,g*4)},computeMeshletBounds:function(p,u,g){return n(p.meshletCount!=0),n(u instanceof Float32Array),n(u.length%g==0),n(g>=3),b(p,u,u.length/g,g*4)},extractMeshlet:function(p,u){return n(u>=0&&u<p.meshletCount),l(p,u)}}})();var Pd=new id().registerExtensions([Ki,Vi,Hi]).registerDependencies({"meshopt.decoder":Ca});async function Fd(t,e={}){await Ca.ready;let s;if(e.fetchBytes)s=new Uint8Array(await e.fetchBytes(t));else{let c=await fetch(t,{cache:e.fetchCache||"no-store"});if(!c.ok)throw new Error(`Failed to load ${t}: ${c.status}`);s=new Uint8Array(await c.arrayBuffer())}let r=await Pd.readBinary(s),a=[],n=e.componentFeatures||new Map,i=new Map;function o(c,l=""){let d=n.has(c.getName());d&&i.set(c.getName(),(i.get(c.getName())||0)+1);let f=d?c.getName():l,b=c.getMesh();if(b){let m=c.getWorldMatrix();for(let p of b.listPrimitives()){let u=p.getAttribute("POSITION"),g=p.getAttribute("NORMAL"),h=p.getAttribute("_FEATURE_ID_0"),y=p.getAttribute("_FEATURE_ID_1"),w=p.getIndices()?.getArray();if(!u||!w)continue;let v=u.getCount(),x=new Float32Array(v*3),T=new Float32Array(v*3),E=new Uint32Array(v),A=new Uint32Array(v),N=[1/0,1/0,1/0,-1/0,-1/0,-1/0],I=[],R=n.get(f)?.featureId||e.defaultFeatureId||0;for(let _=0;_<v;_+=1)u.getElement(_,I),Rw(x,_*3,I,m),N[0]=Math.min(N[0],x[_*3]),N[1]=Math.min(N[1],x[_*3+1]),N[2]=Math.min(N[2],x[_*3+2]),N[3]=Math.max(N[3],x[_*3]),N[4]=Math.max(N[4],x[_*3+1]),N[5]=Math.max(N[5],x[_*3+2]),g?(g.getElement(_,I),Nw(T,_*3,I,m)):T.set([0,0,1],_*3),E[_]=Number(h?.getScalar(_)||0),A[_]=Number(y?y.getScalar(_)||0:R);let C=p.getMaterial();a.push({position:x,normal:T,netId:E,objectFeatureId:A,indices:w,designator:f,nodeName:c.getName(),meshName:b.getName(),bounds:N,material:C?{name:C.getName(),baseColor:C.getBaseColorFactor(),metallic:C.getMetallicFactor(),roughness:C.getRoughnessFactor(),emissive:C.getEmissiveFactor()}:{baseColor:e.baseColor||[.55,.58,.64,1],metallic:.05,roughness:.72,emissive:[0,0,0]}})}}for(let m of c.listChildren())o(m,f)}for(let c of r.getRoot().listScenes())for(let l of c.listChildren())o(l);return{byteLength:s.byteLength,primitives:a,componentNodeCounts:i}}function Rw(t,e,s,r){let a=r[0]*s[0]+r[4]*s[1]+r[8]*s[2]+r[12],n=r[1]*s[0]+r[5]*s[1]+r[9]*s[2]+r[13],i=r[2]*s[0]+r[6]*s[1]+r[10]*s[2]+r[14];t[e]=a,t[e+1]=-i,t[e+2]=n}function Nw(t,e,s,r){let a=r[0]*s[0]+r[4]*s[1]+r[8]*s[2],n=r[1]*s[0]+r[5]*s[1]+r[9]*s[2],i=r[2]*s[0]+r[6]*s[1]+r[10]*s[2],o=Math.hypot(a,n,i)||1;t[e]=a/o,t[e+1]=-i/o,t[e+2]=n/o}function Cw(t){let e=1/0,s=1/0,r=1/0,a=-1/0,n=-1/0,i=-1/0;for(let o=0;o<t.length;o+=3){let c=t[o],l=t[o+1],d=t[o+2];c<e&&(e=c),l<s&&(s=l),d<r&&(r=d),c>a&&(a=c),l>n&&(n=l),d>i&&(i=d)}return[e,s,r,a,n,i]}function Bw(t,e){let[s,r,a,n,i,o]=t,c=1/0,l=1/0,d=1/0,f=-1/0,b=-1/0,m=-1/0,p=e[0],u=e[1],g=e[2],h=e[3],y=e[4],w=e[5],v=e[6],x=e[7],T=e[8],E=e[9],A=e[10],N=e[11];for(let I=0;I<8;I+=1){let R=I&1?n:s,C=I&2?i:r,_=I&4?o:a,P=p*R+u*C+g*_+h,O=y*R+w*C+v*_+x,F=T*R+E*C+A*_+N;P<c&&(c=P),P>f&&(f=P),O<l&&(l=O),O>b&&(b=O),F<d&&(d=F),F>m&&(m=F)}return[c,l,d,f,b,m]}function Bd(t,e,s,r){if(!t){for(let i=0;i<e;i+=1){let o=i*3;s[o]=0,s[o+1]=r,s[o+2]=0}return}let a=t.getArray();if(a instanceof Float32Array&&a.length===e*3&&!t.getNormalized()){s.set(a);return}let n=[0,0,0,0];for(let i=0;i<e;i+=1){t.getElement(i,n);let o=i*3;s[o]=n[0],s[o+1]=n[1],s[o+2]=n[2]}}function Od(t,e,s){if(!t)return;let r=t.getArray();if(r&&r.length===e&&!t.getNormalized()){for(let a=0;a<e;a+=1)s[a]=r[a]||0;return}for(let a=0;a<e;a+=1)s[a]=Number(t.getScalar(a)||0)}async function Ld(t,e={}){await Ca.ready;let s=t instanceof Uint8Array?t:new Uint8Array(t),r=await Pd.readBinary(s),a=e.componentFeatures||new Map,n=new Map,i=new Map,o=new Map,c=new WeakMap,l=0;function d(b){if(o.has(b))return o.get(b);let m=b.getAttribute("POSITION"),p=b.getIndices()?.getArray();if(!m||!p)return o.set(b,null),null;let u=b.getAttribute("NORMAL"),g=b.getAttribute("_FEATURE_ID_0"),h=b.getAttribute("_FEATURE_ID_1"),y=m.getCount(),w=new Float32Array(y*3),v=new Float32Array(y*3),x=new Uint32Array(y),T=new Uint32Array(y);Bd(m,y,w,0),Bd(u,y,v,1),Od(g,y,x),Od(h,y,T);let E=Fw(b.getMaterial(),e),A=[dr(w),dr(v),dr(x),dr(T),dr(p),y,p.length,JSON.stringify(E)].join(":"),N=i.get(A),I=N;if(!N||!Lw(N.primitive,w,v,x,T,p)){let R=p instanceof Uint32Array?new Uint32Array(p):Uint32Array.from(p);I={primitive:{position:w,normal:v,netId:x,objectFeatureId:T,indices:R,material:E,bounds:null},placements:[]},c.set(I,Cw(w)),i.set(N?`${A}:${i.size}`:A,I)}return o.set(b,I),I}function f(b,m=""){let p=a.has(b.getName());p&&n.set(b.getName(),(n.get(b.getName())||0)+1);let u=p?b.getName():m,g=b.getMesh();if(g){let h=Ow(b.getWorldMatrix());h[11]+=Number(e.zOffset||0);let y=Number(a.get(u)?.featureId||e.defaultFeatureId||0),w=l++;for(let v of g.listPrimitives()){let x=d(v);if(!x)continue;let T=c.get(x),E=T?Bw(T,h):Pw(x.primitive.position,h);x.placements.push({rows:h,featureId:y,designator:u,bounds:E,node:w});let A=x.primitive.bounds;x.primitive.bounds=A?[Math.min(A[0],E[0]),Math.min(A[1],E[1]),Math.min(A[2],E[2]),Math.max(A[3],E[3]),Math.max(A[4],E[4]),Math.max(A[5],E[5])]:[...E]}}for(let h of b.listChildren())f(h,u)}for(let b of r.getRoot().listScenes())for(let m of b.listChildren())f(m);return{byteLength:s.byteLength,models:[...i.values()],componentNodeCounts:n}}function Ow(t){return[t[0],t[4],t[8],t[12],-t[2],-t[6],-t[10],-t[14],t[1],t[5],t[9],t[13]]}function Pw(t,e){let s=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let r=0;r<t.length;r+=3){let a=t[r],n=t[r+1],i=t[r+2];for(let o=0;o<3;o+=1){let c=o*4,l=e[c]*a+e[c+1]*n+e[c+2]*i+e[c+3];l<s[o]&&(s[o]=l),l>s[o+3]&&(s[o+3]=l)}}return s}function Fw(t,e){return t?{name:t.getName(),baseColor:t.getBaseColorFactor(),metallic:t.getMetallicFactor(),roughness:t.getRoughnessFactor(),emissive:t.getEmissiveFactor()}:{baseColor:e.baseColor||[.55,.58,.64,1],metallic:.05,roughness:.72,emissive:[0,0,0]}}function dr(t){let e=t.BYTES_PER_ELEMENT===4?new Uint32Array(t.buffer,t.byteOffset,t.length):t,s=2166136261;for(let r=0;r<e.length;r+=1)s^=e[r],s=Math.imul(s,16777619)>>>0;return s.toString(36)}function Lw(t,e,s,r,a,n){let i=(o,c)=>o.length===c.length&&o.every((l,d)=>l===c[d]);return i(t.position,e)&&i(t.normal,s)&&i(t.netId,r)&&i(t.objectFeatureId,a)&&i(t.indices,n)}var jw=4;function jd(t,e=jw){let s=new Map,r=[];for(let n of t){if(n.placements.length<e){for(let o of n.placements)r.push(Dw(n.primitive,o));continue}let i=`${n.placements.map(o=>o.node).join(",")}|${JSON.stringify(n.primitive.material)}`;s.has(i)||s.set(i,[]),s.get(i).push(n)}return{instanced:[...s.values()].map(n=>({primitive:Uw(n.map(i=>i.primitive)),placements:n[0].placements})),baked:oa(r)}}function Dw(t,e){let{rows:s,featureId:r,bounds:a}=e,n=t.position,i=t.normal,o=t.objectFeatureId,c=n.length/3,l=new Float32Array(c*3),d=new Float32Array(c*3),f=new Uint32Array(c),b=s[0],m=s[1],p=s[2],u=s[3],g=s[4],h=s[5],y=s[6],w=s[7],v=s[8],x=s[9],T=s[10],E=s[11],A=r||0;for(let N=0;N<c;N+=1){let I=N*3,R=n[I],C=n[I+1],_=n[I+2],P=i[I],O=i[I+1],F=i[I+2];l[I]=b*R+m*C+p*_+u,l[I+1]=g*R+h*C+y*_+w,l[I+2]=v*R+x*C+T*_+E;let D=b*P+m*O+p*F,$=g*P+h*O+y*F,q=v*P+x*O+T*F,Q=1/(Math.hypot(D,$,q)||1);d[I]=D*Q,d[I+1]=$*Q,d[I+2]=q*Q,f[N]=o[N]||A}return{position:l,normal:d,netId:t.netId,objectFeatureId:f,indices:t.indices,material:t.material,bounds:[...a]}}function Uw(t){if(t.length===1)return t[0];let e=t.reduce((f,b)=>f+b.position.length/3,0),s=t.reduce((f,b)=>f+b.indices.length,0),r=new Float32Array(e*3),a=new Float32Array(e*3),n=new Uint32Array(e),i=new Uint32Array(e),o=new Uint32Array(s),c=[1/0,1/0,1/0,-1/0,-1/0,-1/0],l=0,d=0;for(let f of t){r.set(f.position,l*3),a.set(f.normal,l*3),n.set(f.netId,l),i.set(f.objectFeatureId,l);for(let b=0;b<f.indices.length;b+=1)o[d+b]=f.indices[b]+l;for(let b=0;b<3;b+=1)c[b]=Math.min(c[b],f.bounds[b]),c[b+3]=Math.max(c[b+3],f.bounds[b+3]);l+=f.position.length/3,d+=f.indices.length}return{position:r,normal:a,netId:n,objectFeatureId:i,indices:o,material:t[0].material,bounds:c}}var zw="prism-semantic-viewer-gltf.js";function Gw(){if(typeof Worker>"u")return null;try{let t=new URL(import.meta.url),e=t.searchParams.get("v");return new URL(`${zw}${e?`?v=${e}`:""}`,t)}catch{return null}}var Kw=6e4,ss=null,qi=!1,Vw=1,Tt=new Map;function Dd(t){for(let e of Tt.values())clearTimeout(e.timer),e.reject(t);Tt.clear()}function Wi(){if(ss){try{ss.terminate()}catch{}ss=null}Tt.size&&Dd(new Error("GLTF decode worker terminated"))}function Hw(){if(qi)return null;if(ss)return ss;let t=Gw();if(!t)return null;try{let e=new Worker(t,{type:"module",name:"prism-gltf-decode"});return e.onmessage=({data:s})=>{let r=Tt.get(s.id);r&&(Tt.delete(s.id),clearTimeout(r.timer),s.error?r.reject(new Error(s.error)):r.resolve(s))},e.onerror=()=>{qi=!0;try{e.terminate()}catch{}ss===e&&(ss=null),Dd(new Error("GLTF decode worker failed"))},ss=e,e}catch{return qi=!0,null}}async function qw(t,e){let s=await Ld(t,e),r=jd(s.models),a=[];for(let n of s.models)for(let i of n.placements)i.designator&&i.bounds&&a.push([i.designator,i.bounds]);return{byteLength:s.byteLength,draws:r,featureBounds:a,componentNodeCounts:[...s.componentNodeCounts.entries()]}}async function Ud(t,e={}){let s=t instanceof Uint8Array?t:new Uint8Array(t),r=Hw();if(!r)return qw(s,e);let a=s.byteOffset===0&&s.byteLength===s.buffer.byteLength?s.buffer:s.slice().buffer,n=[];for(let[o,c]of e.componentFeatures||[])n.push([o,{featureId:c.featureId}]);let i=Vw++;return await new Promise((o,c)=>{let l=setTimeout(()=>{Tt.has(i)&&(Tt.delete(i),Wi(),c(new Error("GLTF decode worker timed out")))},e.timeoutMs??Kw);Tt.set(i,{resolve:o,reject:c,timer:l});try{r.postMessage({id:i,bytes:a,componentFeatureEntries:n,zOffset:e.zOffset||0,defaultFeatureId:e.defaultFeatureId||0},[a])}catch(d){Tt.delete(i),clearTimeout(l),c(d)}})}var rs=Object.freeze({mm:.5,deg:15}),Xi=Object.freeze([[1,0,0],[0,1,0],[0,0,1]]);function $i(t=rs){let e=Number(t?.mm)>0?Number(t.mm):rs.mm,s=Number(t?.deg)>0?Number(t.deg):rs.deg;return{mm:e,deg:s,fineMm:e/10,fineDeg:1}}function Ba(t,e=rs){let s=$i(e);return{mm:Number(t?.mm)>0?Number(t.mm):s.mm,deg:Number(t?.deg)>0?Number(t.deg):s.deg}}function zd(t){return Math.round(t*1e9)/1e9+0}function as(t){let e=Math.hypot(...t.rotation)||1,s=t.rotation.map(a=>a/e),r=[s[3],s[0],s[1],s[2]].find(a=>Math.abs(a)>1e-12)??1;return{translationMm:t.translationMm.map(zd),rotation:s.map(a=>zd(r<0?-a:a))}}function Ww(t){let[e,s,r,a]=t.rotation,[n,i,o]=t.translationMm;return[1-2*(s*s+r*r),2*(e*s+r*a),2*(e*r-s*a),0,2*(e*s-r*a),1-2*(e*e+r*r),2*(s*r+e*a),0,2*(e*r+s*a),2*(s*r-e*a),1-2*(e*e+s*s),0,n,i,o,1]}function Gd(t,e){let s=new Array(16);for(let r=0;r<4;r+=1)for(let a=0;a<4;a+=1)s[r*4+a]=t[a]*e[r*4]+t[4+a]*e[r*4+1]+t[8+a]*e[r*4+2]+t[12+a]*e[r*4+3];return s}function Xw(t){let e=[t[0],t[4],t[8],0,t[1],t[5],t[9],0,t[2],t[6],t[10],0,0,0,0,1];for(let s=0;s<3;s+=1)e[12+s]=-(e[s]*t[12]+e[4+s]*t[13]+e[8+s]*t[14]);return e}function Yi(t,e){return e>0?Math.round(t/e)*e:t}function Kd(t,e){let s=e[0]**2+e[1]**2;return s<1e-9?0:(t[0]*e[0]+t[1]*e[1])/s}function Vd(t,e,s){let r=Math.atan2(e[1]-t[1],e[0]-t[0]),n=Math.atan2(s[1]-t[1],s[0]-t[0])-r;for(;n>Math.PI;)n-=2*Math.PI;for(;n<-Math.PI;)n+=2*Math.PI;return n}function Hd(t,e,s){return lt(t,e)>=0?-s:s}function qd(t){return Xi.map(e=>Mi(t.rotation,e))}function Wd(t,e,s){return{translationMm:t.translationMm.map((r,a)=>r+e[a]*s),rotation:[...t.rotation]}}function Xd(t,e,s,r){let a=dl(e,s),n=t.translationMm.map((o,c)=>o-r[c]);return{translationMm:Mi(a,n).map((o,c)=>o+r[c]),rotation:da(a,t.rotation)}}function $d(t,e){if(e==null)return null;let s=t?.occurrences||[];if(!s.some(a=>a.depth!=null))return s.find(a=>a.path===String(e))??null;let r=`/${String(e).split("/")[1]||""}`;return s.find(a=>a.path===r&&a.depth===1)??null}function Yd(t,e,s){let r=t.occurrences.find(o=>o.path===e);if(!r||r.depth!=null&&r.depth!==1)return t;let a=Ww(s),n=Gd(a,Xw(r.worldMatrix)),i=`${e}/`;return{...t,occurrences:t.occurrences.map(o=>o.path===e?{...o,pose:{...as(s),source:"manual"},worldMatrix:a}:o.path.startsWith(i)?{...o,worldMatrix:Gd(n,o.worldMatrix)}:o)}}function Jd(t){let e=Math.abs(t[0])<.9?[1,0,0]:[0,1,0];return rt(at(t,e))}var $w=Object.freeze([0,1,1,0]),ur=`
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
`,st=Object.freeze([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);function Yw(t){let e=t?.matrix??t;if(!e||typeof e.length!="number"||e.length!==16)throw new TypeError("An occurrence matrix must have 16 numbers (column-major)");let s=Array.from(e,Number);if(!s.every(Number.isFinite))throw new TypeError("An occurrence matrix must be finite");if(s[3]!==0||s[7]!==0||s[11]!==0||s[15]!==1)throw new TypeError("An occurrence matrix must be affine (last row 0 0 0 1)");return s}function Jw(t){let[e,s,r,,a,n,i,,o,c,l]=t,d=n*l-c*i,f=c*r-s*l,b=s*i-n*r,m=o*i-a*l,p=e*l-o*r,u=a*r-e*i,g=a*c-o*n,h=o*s-e*c,y=e*n-a*s,w=e*d+a*f+o*b;if(w===0)throw new TypeError("An occurrence matrix must be invertible");let v=w<0?-1:1;return[v*d,v*m,v*g,0,v*f,v*p,v*h,0,v*b,v*u,v*y,0,0,0,0,1]}function Qw(t){let e=new Uint32Array(4);for(let s of t||[]){let r=Number(s);!Number.isInteger(r)||r<0||r>=128||(e[r>>>5]|=1<<(r&31)>>>0)}return e}function Oa(t,e=[],s=[]){let r=new Float32Array(Math.max(1,t.length)*40),a=new Uint32Array(r.buffer);return t.forEach((n,i)=>{let o=i*40;r.set(n,o),r.set(Jw(n),o+16),e[i]&&a.set(Qw(e[i]),o+32),r.set(s[i]||$w,o+36)}),r}function Ji(t,e){let[s,r,a]=e;return[t[0]*s+t[4]*r+t[8]*a+t[12],t[1]*s+t[5]*r+t[9]*a+t[13],t[2]*s+t[6]*r+t[10]*a+t[14]]}function At(t,e){if(!e)return null;let s=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let r=0;r<8;r+=1){let a=Ji(t,[e[r&1?3:0],e[r&2?4:1],e[r&4?5:2]]);for(let n=0;n<3;n+=1)s[n]=Math.min(s[n],a[n]),s[n+3]=Math.max(s[n+3],a[n])}return s}function Qi(t){return t.every((e,s)=>e===st[s])}var Zw=0,ev=4294901759;function Qd(t,e){let s=t>>>0,r=e>>>0;return s===Zw?{kind:"none",occurrenceIndex:-1,featureId:0}:{kind:r?"feature":"board",occurrenceIndex:s-1,featureId:r}}function Zd(t){let e=Array.from(t);if(e.length>ev)throw new RangeError("Too many occurrences for the pick target");let s=e.map(Yw),r=o=>o&&!Array.isArray(o)&&!ArrayBuffer.isView(o),a=e.map((o,c)=>r(o)&&o.key!=null?String(o.key):String(c));if(new Set(a).size!==a.length)throw new TypeError("Occurrence keys must be unique");let n=e.map(o=>r(o)&&o.hiddenLayers?[...o.hiddenLayers].map(Number):[]),i=e.map(o=>r(o)&&o.explode?[...o.explode].map(Number):null);return{matrices:s,keys:a,hiddenLayers:n,explode:i}}function Pa(t,e,s){let[r,a,n]=e,i=t[0]*r+t[4]*a+t[8]*n+t[12],o=t[1]*r+t[5]*a+t[9]*n+t[13],c=t[2]*r+t[6]*a+t[10]*n+t[14],l=t[3]*r+t[7]*a+t[11]*n+t[15];return!(l>0)||c<0||c>l?null:{x:s.x+(i/l*.5+.5)*s.width,y:s.y+(.5-o/l*.5)*s.height}}var Fa=0;var eu=3,Zi=4,jT=Object.freeze(["full","board","body","box"]),ns=Object.freeze({fullPx:140,boardPx:70,boxPx:18,keep:.8});function La(t={}){let e=(i,o)=>Number.isFinite(Number(t[i]))?Math.max(0,Number(t[i])):o,s=e("boxPx",ns.boxPx),r=Math.max(s,e("boardPx",ns.boardPx)),a=Math.max(r,e("fullPx",ns.fullPx)),n=Math.min(1,Math.max(.05,e("keep",ns.keep)));return{fullPx:a,boardPx:r,boxPx:s,keep:n}}function ja(t){let e=c=>[t[c],t[4+c],t[8+c],t[12+c]],[s,r,a,n]=[e(0),e(1),e(2),e(3)],i=(c,l)=>c.map((d,f)=>d+l[f]),o=(c,l)=>c.map((d,f)=>d-l[f]);return[i(n,s),o(n,s),i(n,r),o(n,r),a,o(n,a)]}var fr=class{constructor(e,s,r,a=16777216){this.device=e,this.usage=s|tu.COPY_SRC|tu.COPY_DST,this.label=r,this.chunkBytes=a,this.chunks=[],this.usedBytes=0,this.generation=0,this.repacks=0}alloc(e){let r={buffer:null,offset:0,size:Math.max(4,Math.ceil(e/4)*4),chunk:null};return this.place(r,null),r}place(e,s){let{size:r}=e,a=null;if(r<=this.chunkBytes/2)for(let o of this.chunks)o===s||o.dedicated||o.free.forEach((c,l)=>{c.size>=r&&(!a||c.size<a.range.size)&&(a={chunk:o,index:l,range:c})});let n,i;if(a)({chunk:n}=a),i=a.range.offset,a.range.size===r?n.free.splice(a.index,1):n.free[a.index]={offset:i+r,size:a.range.size-r};else{let o=r>this.chunkBytes/2,c=o?r:this.chunkBytes;n={buffer:this.device.createBuffer({label:`${this.label}-${this.chunks.length}`,size:c,usage:this.usage}),size:c,free:c>r?[{offset:r,size:c-r}]:[],used:0,live:new Set,dedicated:o},this.chunks.push(n),i=0}n.used+=r,n.live.add(e),this.usedBytes+=r,Object.assign(e,{buffer:n.buffer,offset:i,chunk:n})}write(e,s){this.device.queue.writeBuffer(e.buffer,e.offset,s)}free(e){let{chunk:s}=e;if(!(!s||!s.live.has(e))){if(this.release(s,e),e.chunk=null,!s.live.size){this.drop(s);return}!s.dedicated&&s.used<s.size*.5&&this.chunks.length>1&&this.repack(s)}}release(e,s){e.used-=s.size,e.live.delete(s),this.usedBytes-=s.size;let r=e.free,a=r.findIndex(n=>n.offset>s.offset);a<0&&(a=r.length),r.splice(a,0,{offset:s.offset,size:s.size}),a+1<r.length&&r[a].offset+r[a].size===r[a+1].offset&&(r[a].size+=r[a+1].size,r.splice(a+1,1)),a>0&&r[a-1].offset+r[a-1].size===r[a].offset&&(r[a-1].size+=r[a].size,r.splice(a,1))}drop(e){e.buffer.destroy?.(),this.chunks.splice(this.chunks.indexOf(e),1)}repack(e){let s=this.device.createCommandEncoder({label:`${this.label}-repack`});for(let r of[...e.live]){let a={buffer:r.buffer,offset:r.offset};this.release(e,r),this.place(r,e),s.copyBufferToBuffer(a.buffer,a.offset,r.buffer,r.offset,r.size)}this.device.queue.submit([s.finish()]),this.drop(e),this.generation+=1,this.repacks+=1}reservedBytes(){return this.chunks.reduce((e,s)=>e+s.size,0)}destroy(){for(let e of this.chunks)e.buffer.destroy?.();this.chunks=[],this.usedBytes=0}},tu=globalThis.GPUBufferUsage||{COPY_SRC:4,COPY_DST:8};var eo=Object.freeze(["decl","vs-out","vs-end","fs-begin","fs-return"]),tv={decl:"decl","vs-out":"vsOut","vs-end":"vsEnd","fs-begin":"fsBegin"},sv=/^[ \t]*\/\/ @feature:[a-z-]+\n/gm;function ye(t){if(!eo.includes(t))throw new Error(`Unknown shader hook ${t}`);return`// @feature:${t}
`}function De(t){return t.replace(sv,"")}function to(t){return hr(t).map(e=>e.name).join("+")}function hr(t=[]){let e=new Set;for(let s of t){if(!s?.name||!/^[a-z][a-z0-9-]*$/.test(s.name))throw new Error(`Bad shader feature name ${s?.name}`);if(e.has(s.name))throw new Error(`Shader feature ${s.name} given twice`);e.add(s.name)}return[...t].sort((s,r)=>s.name<r.name?-1:s.name>r.name?1:0)}function rv(t,e="shader"){for(let s of eo){let r=so(t,s).length;if(r!==1)throw new Error(`${e}: hook ${s} appears ${r} times, expected once`)}ru(t,e)}function su(t,e=[],s={}){let r=hr(e);if(!r.length)return De(t);let a=`${s.family||"shader"}${s.instanced?" (instanced)":""}`;rv(t,a);let n=t;for(let i of eo){if(i==="fs-return"){let{start:f,end:b,indent:m,expression:p}=ru(n,a),u=r.reduce((g,h)=>h.fsReturn?h.fsReturn(g,s):g,p);n=`${n.slice(0,f)}${m}return ${u};
${n.slice(b)}`;continue}let o=tv[i],c=r.map(f=>f[o]?.(s)).filter(Boolean),[l]=so(n,i),d=c.map(f=>f.endsWith(`
`)?f:`${f}
`).join("");n=`${n.slice(0,l.index)}${d}${n.slice(l.index+l[0].length)}`}return De(n)}function so(t,e){return[...t.matchAll(new RegExp(`^[ \\t]*// @feature:${e}\\n`,"gm"))]}function ru(t,e){let[s]=so(t,"fs-return"),r=s.index+s[0].length,a=t.slice(r).match(/^([ \t]*)return (.+);\n/);if(!a)throw new Error(`${e}: hook fs-return is not followed by a return line`);return{start:s.index,end:r+a[0].length,indent:a[1],expression:a[2]}}var Da=64,av=1,nv=0,ro=`
fn featureHidden(id: u32) -> bool {
  return id < arrayLength(&hiddenMask) && hiddenMask[id] == 0u;
}
`,Ua=ga;function au(t,e=0){let s=0;for(let n of Ua(t))s=Math.max(s,n);let r=Da,a=s+1;for(;r<a;)r*=2;return Math.max(r,Math.floor(e)||0)}function nu(t,e){let s=Math.max(Da,Math.floor(e)||0),r=new Uint32Array(s);r.fill(av);for(let a of Ua(t))a<s&&(r[a]=nv);return r}function iv(t){let e=Number(t.drillWidthMm)||0,s=Number(t.drillHeightMm)||e,r=Math.min(e,s),a=Math.min(Number(t.outerWidthMm)||0,Number(t.outerHeightMm)||0),n=Number.isFinite(t.platingThicknessMm)?t.platingThicknessMm:Math.max(0,(a-r)/2),i=(Number(t.rotationDeg)||0)*Math.PI/180+(s>e?Math.PI/2:0);return{x:t.centerMm[0]/1e3,y:-t.centerMm[1]/1e3,drillRadius:r/2e3,outerRadius:(r/2+n)/1e3,halfLength:Math.abs(e-s)/2e3,angle:Math.abs(e-s)>0?-i:0,startZ:t.startZMm/1e3,endZ:t.endZMm/1e3,netId:t.netId||0,objectId:t.objectFeatureId||0,startLayerId:t.startLayerId||0,endLayerId:t.endLayerId||0}}function io(t,e){let s=new Map((e||[]).map(r=>[Number(r.id),Number(r.thickness_mm)||0]));return(t||[]).map(r=>{let a=i=>Math.max(0,(s.get(Number(i))||0)/2-.001),n=r.startZMm>=r.endZMm?1:-1;return{...r,startZMm:r.startZMm+n*a(r.startLayerId),endZMm:r.endZMm-n*a(r.endLayerId)}})}var pr=0,ao=16,no=24,br=32,iu=48,ou=Object.freeze({arrayStride:iu,stepMode:"instance",attributes:Object.freeze([Object.freeze({shaderLocation:3,offset:pr,format:"float32x4"}),Object.freeze({shaderLocation:4,offset:ao,format:"float32x2"}),Object.freeze({shaderLocation:6,offset:no,format:"float32x2"}),Object.freeze({shaderLocation:5,offset:br,format:"uint32x4"})])}),oo=48,za=`struct Input {
  @location(0) unit: vec3f,
  @location(1) normal: vec3f,
  @location(2) radiusMix: f32,
  @location(3) dimensions: vec4f,
  @location(4) span: vec2f,
  @location(5) ids: vec4u,
  @location(6) shape: vec2f,
};`,cu=`struct Barrel {
  dimensions: vec4f,
  span: vec2f,
  shape: vec2f,
  ids: vec4u,
};
@group(0) @binding(6) var<storage, read> barrels: array<Barrel>;`;function lu(t,e,s){let r=new ArrayBuffer(Math.max(s,t.length)*e),a=new DataView(r);return t.forEach((n,i)=>{let o=i*e,c=iv(n);a.setFloat32(o+pr,c.x,!0),a.setFloat32(o+pr+4,c.y,!0),a.setFloat32(o+pr+8,c.drillRadius,!0),a.setFloat32(o+pr+12,c.outerRadius,!0),a.setFloat32(o+ao,c.startZ,!0),a.setFloat32(o+ao+4,c.endZ,!0),a.setFloat32(o+no,c.halfLength,!0),a.setFloat32(o+no+4,c.angle,!0),a.setUint32(o+br,c.netId,!0),a.setUint32(o+br+4,c.objectId,!0),a.setUint32(o+br+8,c.startLayerId,!0),a.setUint32(o+br+12,c.endLayerId,!0)}),r}function du(t){return lu(t,iu,0)}function uu(t){return lu(t,oo,1)}var co=t=>`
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
`,ov=Object.freeze([.231,.51,.965]),Ga=`const LIT_NET = vec3f(${ov.join(", ")});
fn litColor(net: u32) -> vec3f {
  if (net != 0u && net < arrayLength(&netMask)) {
    let packed = netMask[net];
    if ((packed >> 24u) != 0u) {
      return vec3f(f32((packed >> 16u) & 255u), f32((packed >> 8u) & 255u), f32(packed & 255u)) / 255.0;
    }
  }
  return LIT_NET;
}`,fu=`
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
${Ga}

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

${co(10)}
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
  for (var i = 0u; i < 16u; i += 1u) {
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
`,cv={compare:"always",passOp:"keep"},Ka=Object.freeze({shapeMask:{face:{compare:"always",passOp:"replace",depthFailOp:"keep"},read:255,write:128,reference:128,color:!1,depth:!1,depthTest:!0},fan:{face:{compare:"always",passOp:"invert",depthFailOp:"keep"},read:255,write:64,reference:0,color:!1,depth:!1,depthTest:!0},coverSubtract:{face:{compare:"not-equal",passOp:"replace",failOp:"keep",depthFailOp:"keep"},read:64,write:192,reference:128,color:!1,depth:!1,depthTest:!0},shapeAdd:{face:{compare:"greater",passOp:"replace"},read:160,write:33,reference:32,color:!0,depth:!0},coverMark:{face:{compare:"equal",passOp:"replace",failOp:"keep"},read:192,write:1,reference:65,color:!1,depth:!1,depthTest:!0},coverAdd:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:224,write:96,reference:64,color:!0,depth:!0},coverClear:{face:{compare:"always",passOp:"zero"},read:255,write:64,reference:0,color:!1,depth:!1},shapeLay:{face:{compare:"greater",passOp:"replace"},read:160,write:32,reference:32,color:!1,depth:!1,depthTest:!0},coverLay:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:224,write:96,reference:64,color:!1,depth:!1,depthTest:!0},shapeBlend:{face:{compare:"greater",passOp:"replace"},read:160,write:32,reference:32,color:!0,depth:!0},coverBlend:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:224,write:96,reference:64,color:!0,depth:!0},tintCovered:{face:{compare:"equal",passOp:"keep"},read:33,write:0,reference:33,color:!0,depth:!0},tintPlain:{face:{compare:"equal",passOp:"keep"},read:33,write:0,reference:32,color:!0,depth:!0},footShape:{face:{compare:"always",passOp:"replace"},read:0,write:2,reference:2,color:!1,depth:!1},footCover:{face:{compare:"equal",passOp:"replace",failOp:"keep"},read:64,write:2,reference:66,color:!1,depth:!1},tintHigh:{face:{compare:"equal",passOp:"replace"},read:34,write:4,reference:38,color:!0,depth:!0},tintLow:{face:{compare:"equal",passOp:"replace"},read:34,write:4,reference:36,color:!0,depth:!0},clearLay:{face:{compare:"always",passOp:"zero"},read:0,write:224,reference:0,color:!1,depth:!1},shapeOnFoot:{face:{compare:"equal",passOp:"invert"},read:166,write:32,reference:6,color:!0,depth:!0},shapeOffFoot:{face:{compare:"equal",passOp:"invert"},read:166,write:32,reference:4,color:!0,depth:!0},coverOnFoot:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:230,write:96,reference:70,color:!0,depth:!0},coverOffFoot:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:230,write:96,reference:68,color:!0,depth:!0},clearFoot:{face:{compare:"always",passOp:"zero"},read:0,write:6,reference:0,color:!1,depth:!1},coat:{face:{compare:"equal",passOp:"keep",failOp:"keep",depthFailOp:"keep"},read:2,write:0,reference:0,color:!0,depth:!0},solid:{face:cv,read:0,write:0,reference:0,color:!0,depth:!0},clear:{face:{compare:"always",passOp:"zero"},read:255,write:224,reference:0,color:!1,depth:!1}});var Va=64,lo=128,hu=48,lv=.51,uo=6,pu=`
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
${Ga}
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
${co(7)}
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
  let centre = vec3f(b.shape.xy, 0.5 * (z.x + z.y));
  let viewDir = select(normalize(view.eye.xyz), normalize(centre - view.eye.xyz / view.eye.w), abs(view.eye.w) > 1e-12);
  // Keep top-down views exact down to tiny radii so open via bores stay crisp.
  let limit = select(view.lodParams.y, view.lodParams.y * 0.45, abs(viewDir.z) > 0.85);
  return barrelRadiusPx(b, z) < limit;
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
  return vec4f(view.color.rgb * shade, ${lv});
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
`,bu=`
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
`;var gu=`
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
${co(3)}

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
`;var mu=32,fo=.6,dv=`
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
const PING: f32 = ${fo.toFixed(3)};
${Ga}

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
`,Ha=class{constructor(e){this.renderer=e,this.device=e.device,this.width=0,this.height=0,this.targets=null,this.uniform=this.device.createBuffer({label:"highlight",size:mu,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});let s=this.device.createShaderModule({label:"highlight",code:dv});this.layout=this.device.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"uint"}},{binding:2,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}}]}),this.noNets=this.device.createBuffer({label:"highlight-no-nets",size:16,usage:GPUBufferUsage.STORAGE}),this.pipeline=this.device.createRenderPipeline({label:"highlight",layout:this.device.createPipelineLayout({bindGroupLayouts:[this.layout]}),vertex:{module:s,entryPoint:"vs"},fragment:{module:s,entryPoint:"fs",targets:[{format:e.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"zero",dstFactor:"one",operation:"add"}}}]},primitive:{topology:"triangle-list"}})}ensure(e,s){if(this.targets&&this.width===e&&this.height===s)return this.targets;this.destroyTargets();let r=this.device.createTexture({label:"highlight-ids",size:[e,s],format:"rg32uint",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),a=this.device.createTexture({label:"highlight-depth",size:[e,s],format:this.renderer.depthFormat,usage:GPUTextureUsage.RENDER_ATTACHMENT});return this.width=e,this.height=s,this.targets={ids:r,depth:a,bindGroup:null,bound:null,idsView:r.createView(),depthView:a.createView()},this.targets}bindGroup(e,s){let r=this.targets,a=e||this.noNets;return(!r.bindGroup||r.bound?.nets!==a||r.bound?.netMask!==s)&&(r.bindGroup=this.device.createBindGroup({layout:this.layout,entries:[{binding:0,resource:{buffer:this.uniform}},{binding:1,resource:r.idsView},{binding:2,resource:{buffer:a}},{binding:3,resource:{buffer:s}}]}),r.bound={nets:a,netMask:s}),r.bindGroup}write({width:e,height:s,ping:r,scale:a,feature:n}){let i=new ArrayBuffer(mu),o=new Float32Array(i),c=new Uint32Array(i);o.set([e,s,1/e,1/s,r,a],0),c[6]=n>>>0,this.device.queue.writeBuffer(this.uniform,0,i)}gpuMemoryBytes(){return this.targets?this.width*this.height*(8+(this.renderer.stencil?8:4)):0}destroyTargets(){this.targets&&(this.targets.ids.destroy(),this.targets.depth.destroy(),this.targets=null)}dispose(){this.destroyTargets(),this.uniform.destroy(),this.noNets.destroy()}};var go=Object.freeze([.35,-.5,.8,0]);function fv(t){let[e,s,r]=go,a=[0,1,2].map(i=>t[i*4]*e+t[i*4+1]*s+t[i*4+2]*r),n=Math.hypot(...a)||1;return[...a.map(i=>i/n),0]}var mo=20,mt=256,ho=112,gs="rg32uint",Ns=mt/4,hv=256,po={compare:"always",passOp:"zero"},pv={compare:"always",passOp:"replace"},bv={compare:"not-equal",passOp:"keep"},gv={compare:"equal",passOp:"keep"},xu="fn dequant(p: vec3f) -> vec3f { return draw.quantMin.xyz + p * draw.quantSize.xyz; }",ku=32,Mu=`  let plating = input.dimensions.w - input.dimensions.z;
  let rim = select(1.0, ${(1/Math.cos(Math.PI/ku)).toFixed(6)}, input.radiusMix > 1.5);
  let radius = mix(max(input.dimensions.z - plating, input.dimensions.z * 0.5), input.dimensions.z, min(input.radiusMix, 1.0)) * rim;
  let turn = vec2f(cos(input.shape.y), sin(input.shape.y));
  let local = vec2f(input.unit.x * radius + select(-input.shape.x, input.shape.x, input.unit.x >= 0.0), input.unit.y * radius);
  let planar = vec2f(local.x * turn.x - local.y * turn.y, local.x * turn.y + local.y * turn.x);
  let turnedNormal = vec3f(input.normal.x * turn.x - input.normal.y * turn.y, input.normal.x * turn.y + input.normal.y * turn.x, input.normal.z);
`,$a=`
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
${xu}
@group(0) @binding(3) var<storage, read> hiddenMask: array<u32>;
@group(0) @binding(4) var<storage, read> netMask: array<u32>;
${ro}
${nr}
// Set on the pipeline that draws the solder mask over copper.
override COVERED: bool = false;

${ye("decl")}struct VertexInput {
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
${ye("vs-out")}  @location(3) world: vec3f,
};
@vertex fn vs(input: VertexInput) -> VertexOutput {
  var output: VertexOutput;
  output.world = dequant(input.position) + draw.offset.xyz;
  output.position = globals.viewProjection * vec4f(output.world, 1.0);
  output.normal = normalize(input.normal);
  output.netId = input.netId;
  output.objectId = input.objectId;
${ye("vs-end")}  return output;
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
${ye("fs-begin")}  let kind = u32(draw.flags.x);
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
${ye("fs-return")}  return vec4f(aces(lit), alpha);
}
`,mv=De($a),Ya=`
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
${xu}
@group(0) @binding(3) var<storage, read> hiddenMask: array<u32>;
@group(0) @binding(4) var<storage, read> netMask: array<u32>;
${ro}
${nr}
${ye("decl")}struct Input {
  @location(0) position: vec3f,
  @location(1) normal: vec3f,
  @location(2) netId: u32,
  @location(3) objectId: u32,
};
struct Output {
  @builtin(position) position: vec4f,
  @location(2) @interpolate(flat) netId: u32,
${ye("vs-out")}  @location(0) @interpolate(flat) objectId: u32,
};
@vertex fn vs(input: Input) -> Output {
  var output: Output;
  output.position = globals.viewProjection * vec4f(dequant(input.position) + draw.offset.xyz, 1.0);
  output.objectId = input.objectId;
  output.netId = input.netId;
${ye("vs-end")}  return output;
}
@fragment fn fs(input: Output) -> @location(0) vec2u {
${ye("fs-begin")}  if (u32(draw.flags.x) == 2u && featureHidden(input.objectId)) { discard; }
  // Isolated (flags.z), unlit copper is not drawn, so it is not there to pick (SB2-31e).
  let lit = netEmphasized(input.netId) || (globals.activeNet != 0u && input.netId == globals.activeNet);
  if (u32(draw.flags.x) == 1u && draw.flags.z > 0.5 && !lit) { discard; }
${ye("fs-return")}  return vec2u(1u, input.objectId);
}
`,yv=De(Ya),wo=`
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
${nr}
${ye("decl")}${za}
struct Output {
  @builtin(position) position: vec4f,
  @location(0) normal: vec3f,
  @location(1) @interpolate(flat) netId: u32,
  @location(2) @interpolate(flat) objectId: u32,
${ye("vs-out")}  @location(3) @interpolate(flat) visible: u32,
};
@vertex fn vs(input: Input) -> Output {
${Mu}  let z0 = input.span.x + layerOffsets[input.ids.z];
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
${ye("vs-end")}  return output;
}
@fragment fn fs(input: Output) -> @location(0) vec4f {
${ye("fs-begin")}  if (input.visible == 0u) { discard; }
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
${ye("fs-return")}  return vec4f(lit, 1.0);
}
`,wv=De(wo),vo=`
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
${nr}
${ye("decl")}${za}
struct Output {
  @builtin(position) position: vec4f,
  @location(3) @interpolate(flat) netId: u32,
  @location(0) @interpolate(flat) objectId: u32,
${ye("vs-out")}  @location(1) @interpolate(flat) visible: u32,
};
@vertex fn vs(input: Input) -> Output {
${Mu}  let world = vec3f(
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
${ye("vs-end")}  return output;
}
@fragment fn fs(input: Output) -> @location(0) vec2u {
${ye("fs-begin")}  if (input.visible == 0u) { discard; }
  let lit = netEmphasized(input.netId) || (globals.activeNet != 0u && input.netId == globals.activeNet);
  if (draw.flags.z > 0.5 && !lit) { discard; }
${ye("fs-return")}  return vec2u(1u, input.objectId);
}
`,vv=De(vo);function ms(t,e){return e.reduce((s,[r,a])=>{if(s.split(r).length!==2)throw new Error(`Shader variant anchor not found once: ${r.slice(0,60)}`);return s.replace(r,()=>a)},t)}var xo=[`  padding0: u32,
  padding1: u32,`,`  selectedOccurrence: u32,
  occurrenceBase: u32,`],Ja=[["  padding2: u32,","  emphasisStride: u32,"],["fn netEmphasized(id: u32) -> bool {",`${_l}fn netEmphasized(id: u32) -> bool {`]],Su="  let lit = netEmphasized(input.netId) || (globals.activeNet != 0u && input.netId == globals.activeNet);",Eu=`  let lit = emphasisOf(input.occurrence, input.netId) != 0u
    || (input.occurrence == globals.selectedOccurrence && globals.activeNet != 0u && input.netId == globals.activeNet);`,ko=ms($a,[xo,[`  @location(3) world: vec3f,
};`,`  @location(3) world: vec3f,
  @location(4) @interpolate(flat) occurrence: u32,
  // Mask and silkscreen opacity of this occurrence's own stackup separation (SB2-31f).
  @location(5) @interpolate(flat) fade: f32,
};`],[`@vertex fn vs(input: VertexInput) -> VertexOutput {
  var output: VertexOutput;
  output.world = dequant(input.position) + draw.offset.xyz;
  output.position = globals.viewProjection * vec4f(output.world, 1.0);
  output.normal = normalize(input.normal);`,`${ur}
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
  let selectedComponent = here && component && globals.selectedFeature != 0u && input.objectId == globals.selectedFeature;`],...Ja,["      base = vec3f(0.08, 1.0, 0.2) * pulse;","      base = emphasisColor(mark, vec3f(0.08, 1.0, 0.2)) * pulse;"],["  var alpha = draw.flags.y;","  var alpha = draw.flags.y * input.fade;"]]),Tu=De(ko),Mo=ms(Ya,[xo,[`  @location(0) @interpolate(flat) objectId: u32,
};`,`  @location(0) @interpolate(flat) objectId: u32,
  @location(1) @interpolate(flat) occurrence: u32,
};`],[`@vertex fn vs(input: Input) -> Output {
  var output: Output;
  output.position = globals.viewProjection * vec4f(dequant(input.position) + draw.offset.xyz, 1.0);`,`${ur}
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
  }`],[`${ye("fs-return")}  return vec2u(1u, input.objectId);`,`  let kind = u32(draw.flags.x);
${ye("fs-return")}  return vec2u(input.occurrence, select(input.objectId, 0u, kind == 0u));`],...Ja,[Su,Eu]]),Au=De(Mo),xv=`struct Placement { r0: vec4f, r1: vec4f, r2: vec4f, ids: vec4u };
@group(0) @binding(8) var<storage, read> placements: array<Placement>;
fn place(p: Placement, v: vec3f) -> vec3f {
  return vec3f(dot(p.r0.xyz, v) + p.r0.w, dot(p.r1.xyz, v) + p.r1.w, dot(p.r2.xyz, v) + p.r2.w);
}
fn turn(p: Placement, n: vec3f) -> vec3f {
  return vec3f(dot(p.r0.xyz, n), dot(p.r1.xyz, n), dot(p.r2.xyz, n));
}`,yu="@group(0) @binding(1) var<uniform> draw: Draw;",Qa=[yu,`${yu}
${xv}`],Za=["  output.objectId = input.objectId;","  output.objectId = select(placement.ids.x, input.objectId, input.objectId != 0u);"],_u=["  let index = listedOccurrence(u32(draw.material.w + 0.5), instance);",`  let placement = placements[draw.placement.x + instance % draw.placement.y];
  let index = listedOccurrence(u32(draw.material.w + 0.5), instance / draw.placement.y);`],Iu=ms($a,[Qa,[`@vertex fn vs(input: VertexInput) -> VertexOutput {
  var output: VertexOutput;
  output.world = dequant(input.position) + draw.offset.xyz;`,`@vertex fn vs(input: VertexInput, @builtin(instance_index) instance: u32) -> VertexOutput {
  let placement = placements[draw.placement.x + instance];
  var output: VertexOutput;
  output.world = place(placement, dequant(input.position)) + draw.offset.xyz;`],["  output.normal = normalize(input.normal);","  output.normal = normalize(turn(placement, input.normal));"],Za]),Ru=ms(ko,[Qa,_u,["occurrence.model * vec4f(dequant(input.position) + draw.offset.xyz + lift, 1.0)","occurrence.model * vec4f(place(placement, dequant(input.position)) + draw.offset.xyz + lift, 1.0)"],["(occurrence.normal * vec4f(input.normal, 0.0))","(occurrence.normal * vec4f(turn(placement, input.normal), 0.0))"],Za]),Nu=ms(Ya,[Qa,[`@vertex fn vs(input: Input) -> Output {
  var output: Output;
  output.position = globals.viewProjection * vec4f(dequant(input.position) + draw.offset.xyz, 1.0);`,`@vertex fn vs(input: Input, @builtin(instance_index) instance: u32) -> Output {
  let placement = placements[draw.placement.x + instance];
  var output: Output;
  output.position = globals.viewProjection * vec4f(place(placement, dequant(input.position)) + draw.offset.xyz, 1.0);`],Za]),Cu=ms(Mo,[Qa,_u,["occurrence.model * vec4f(dequant(input.position) + draw.offset.xyz + lift, 1.0)","occurrence.model * vec4f(place(placement, dequant(input.position)) + draw.offset.xyz + lift, 1.0)"],Za]),Bu=De(Iu),Ou=De(Ru),Pu=De(Nu),Fu=De(Cu),bo=64,kv=6,Mv=`${cu}
${ur}
struct Input {
  @location(0) unit: vec3f,
  @location(1) normal: vec3f,
  @location(2) radiusMix: f32,
};`;function Lu(t,e,s=[]){return ms(t,[xo,[`@group(0) @binding(2) var<storage, read> layerOffsets: array<f32>;
`,""],[za,Mv],["@vertex fn vs(input: Input) -> Output {",`struct Record {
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
  output.occurrence = index + 1u + globals.occurrenceBase;`],...s])}var ju=Lu(wo,`  output.position = globals.viewProjection * vec4f(world, 1.0);
  output.normal = turnedNormal;`,[[`  let z0 = input.span.x + layerOffsets[input.ids.z];
  let z1 = input.span.y + layerOffsets[input.ids.w];`,`  let z0 = input.span.x + layerOffsets[input.ids.z] * spread;
  let z1 = input.span.y + layerOffsets[input.ids.w] * spread;`],[`  output.normal = turnedNormal;
  output.netId`,`  output.normal = (occurrence.normal * vec4f(turnedNormal, 0.0)).xyz;
  output.netId`],[`  @location(3) @interpolate(flat) visible: u32,
};`,`  @location(3) @interpolate(flat) visible: u32,
  @location(4) @interpolate(flat) occurrence: u32,
};`],["  let selected = netEmphasized(input.netId) || (globals.activeNet != 0u && input.netId == globals.activeNet);",`  let mark = emphasisOf(input.occurrence, input.netId);
  let selected = mark != 0u
    || (input.occurrence == globals.selectedOccurrence && globals.activeNet != 0u && input.netId == globals.activeNet);`],...Ja,["      base = vec3f(0.1, 1.0, 0.22) * (","      base = emphasisColor(mark, vec3f(0.1, 1.0, 0.22)) * ("]]),Du=Lu(vo,`  output.position = globals.viewProjection * vec4f(world, 1.0);
  output.objectId`,[["mix(input.span.x + layerOffsets[input.ids.z], input.span.y + layerOffsets[input.ids.w], input.unit.z)","mix(input.span.x + layerOffsets[input.ids.z] * spread, input.span.y + layerOffsets[input.ids.w] * spread, input.unit.z)"],[`  @location(1) @interpolate(flat) visible: u32,
};`,`  @location(1) @interpolate(flat) visible: u32,
  @location(2) @interpolate(flat) occurrence: u32,
};`],["  return vec2u(1u, input.objectId);","  return vec2u(input.occurrence, input.objectId);"],...Ja,[Su,Eu]]),Uu=De(ju),zu=De(Du),Gu=`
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
${ur}
${ye("decl")}struct Input {
  @location(0) corner: vec3f,
  @location(1) normal: vec3f,
};
struct Output {
  @builtin(position) position: vec4f,
  @location(0) normal: vec3f,
${ye("vs-out")}  @location(1) @interpolate(flat) occurrence: u32,
};
@vertex fn vs(input: Input, @builtin(instance_index) instance: u32) -> Output {
  let index = listedOccurrence(LIST_BOX, instance);
  let occurrence = occurrences[index];
  let local = draw.offset.xyz + input.corner * draw.material.xyz;
  var output: Output;
  output.position = globals.viewProjection * vec4f((occurrence.model * vec4f(local, 1.0)).xyz, 1.0);
  output.normal = (occurrence.normal * vec4f(input.normal, 0.0)).xyz;
  output.occurrence = index + 1u + globals.occurrenceBase;
${ye("vs-end")}  return output;
}
`,Ku=`${Gu}
@fragment fn fs(input: Output) -> @location(0) vec4f {
${ye("fs-begin")}  let light = normalize(globals.lightDirection.xyz);
${ye("fs-return")}  return vec4f(draw.color.rgb * (0.45 + max(dot(normalize(input.normal), light), 0.0) * 0.55), 1.0);
}
`,Vu=De(Ku),Hu=`${Gu}
@fragment fn fs(input: Output) -> @location(0) vec2u {
${ye("fs-begin")}${ye("fs-return")}  return vec2u(input.occurrence, 0u);
}
`,qu=De(Hu),So=`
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
`,wu=[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:"float32x3"},{shaderLocation:1,offset:12,format:"float32x3"}]}],rA=Object.freeze({main:Tu,pick:Au,barrel:Uu,barrelPick:zu,box:Vu,boxPick:qu,cull:So,component:Bu,componentInstanced:Ou,componentPick:Pu,componentPickInstanced:Fu}),Wu=Object.freeze({main:{output:"color",single:$a,instanced:ko,world:["output.world","output.world"]},pick:{output:"pick",single:Ya,instanced:Mo,world:["(dequant(input.position) + draw.offset.xyz)","world"]},barrel:{output:"color",single:wo,instanced:ju,world:["world","(occurrence.model * vec4f(world, 1.0)).xyz"]},barrelPick:{output:"pick",single:vo,instanced:Du,world:["world","(occurrence.model * vec4f(world, 1.0)).xyz"]},component:{output:"color",single:Iu,instanced:Ru,world:["output.world","output.world"]},componentPick:{output:"pick",single:Nu,instanced:Cu,world:["(place(placement, dequant(input.position)) + draw.offset.xyz)","world"]},box:{output:"color",single:null,instanced:Ku,world:[null,"(occurrence.model * vec4f(local, 1.0)).xyz"]},boxPick:{output:"pick",single:null,instanced:Hu,world:[null,"(occurrence.model * vec4f(local, 1.0)).xyz"]}}),aA=Object.freeze(Object.keys(Wu));function qa(t,e,s=[]){let r=Wu[t],a=r?.[e?"instanced":"single"];if(!a)throw new Error(`No ${e?"instanced":"one-board"} ${t} shader`);return su(a,s,{family:t,instanced:e,output:r.output,world:r.world[e?1:0]})}var nA=Object.freeze({main:mv,pick:yv,barrel:wv,barrelPick:vv,mainInstanced:Tu,pickInstanced:Au,barrelInstanced:Uu,barrelPickInstanced:zu,component:Bu,componentInstanced:Ou,componentPick:Pu,componentPickInstanced:Fu,box:Vu,boxPick:qu,cull:So}),Sv=new Float32Array(256),is=class t{static async create(e,{sampleCount:s=4}={}){if(!navigator.gpu)throw new Error("WebGPU is unavailable in this browser");let r=await navigator.gpu.requestAdapter({powerPreference:"high-performance"});if(!r)throw new Error("No WebGPU adapter is available");let a=r.features.has("depth32float-stencil8"),n=await r.requestDevice(a?{requiredFeatures:["depth32float-stencil8"]}:void 0);return new t(e,n,{stencil:a,sampleCount:s})}constructor(e,s,{shareFrom:r=null,stencil:a=!1,sampleCount:n=1}={}){if(this.canvas=e,this.device=s,this.shareFrom=r,this.stencil=r?r.stencil:!!a,this.sampleCount=r?r.sampleCount:n===4?4:1,this.activeSampleCount=this.sampleCount,this.disposed=!1,this._interactivePrewarmed=!1,this.depthFormat=this.stencil?"depth32float-stencil8":"depth32float",this.version=0,this.barrelColor=[.55,.35,.16,.78],this.alwaysInstanced=!!r,this.occurrenceBase=0,r?(this.context=r.context,this.format=r.format):(s.addEventListener("uncapturederror",i=>{console.error(`Uncaptured WebGPU error: ${i.error?.message||i.error}`)}),s.lost.then(i=>{i.reason!=="destroyed"&&console.error(`WebGPU device lost: ${i.reason}`,i.message)}),this.context=e.getContext("webgpu"),this.format=navigator.gpu.getPreferredCanvasFormat(),this.context.configure({device:s,format:this.format,alphaMode:"opaque"})),this.entries=[],this.barrels=null,this.drawSlotCapacity=hv,this.drawSlotBuffer=this.createDrawSlotBuffer(this.drawSlotCapacity),this.drawStaging=new Float32Array(this.drawSlotCapacity*Ns),this.drawStagingU32=new Uint32Array(this.drawStaging.buffer),this.freeDrawSlots=[],this.nextDrawSlot=0,this.lastLayerOffsets=new Float32Array(256),this.layerOffsetsUploaded=!1,this.layerOffsetsVersion=0,this.drawStateCache=null,this.globalBuffer=s.createBuffer({size:ho,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.analyticGlobalBuffer=r?s.createBuffer({label:"analytic-globals",size:ho,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}):null,this.layerOffsetBuffer=s.createBuffer({size:1024,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.occurrenceMatrices=[[...st]],this.occurrenceKeys=["0"],this.occurrenceHiddenLayers=[[]],this.occurrenceExplode=[null],this.identityOnly=!0,this.occurrenceCapacity=1,this.occurrenceBuffer=this.createOccurrenceBuffer(this.occurrenceCapacity),this.device.queue.writeBuffer(this.occurrenceBuffer,0,Oa(this.occurrenceMatrices)),this.barrelRecordBuffer=s.createBuffer({label:"barrel-records",size:oo,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.placementBuffer=s.createBuffer({label:"component-placements",size:bo,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.componentPipelineSets=new Map,this.instancedPipelines=null,this.shaderFeatures=[],this.shaderFeatureKey="",this.featurePipelineSets=new Map,this.pipelineSetKinds=new WeakMap,this.listBuffer=this.createListBuffer(this.occurrenceCapacity),this.slotCapacity=0,this.slotArgs=new Uint32Array(0),this.slotClasses=new Uint32Array(0),this.freeSlots=[],this.nextSlot=2,this.argsBuffer=null,this.classesBuffer=null,this.growSlots(256),this.setSlot(0,0,4),this.setSlot(1,0,4),this.cull=null,this.box=null,this.boardBounds=null,this.selectedOccurrence=-1,this.lodOverride=null,this.lodThresholds={...ns},this.innerCopperAtFull=!0,this.innerCopperMode="all",this.cullCounts={full:0,board:0,body:0,box:0,culled:0},this.frameStats={triangles:0,draws:0},this.boxColor=[.24,.36,.28,1],r)for(let i of["bindGroupLayout","pipelineLayout","vertexBuffers","pipeline","pickPipeline","barrelPipeline","barrelPickPipeline","singlePipelines"])this[i]=r[i];else this.createSinglePipelines();this.depth=null,this.depthView=null,this.colorTarget=null,this.colorTargetView=null,this.pickDepth=null,this.pickDepthView=null,this.pickTexture=null,this.pickTextureView=null,this.insetColor=null,this.pickSerial=Promise.resolve(),this.bundleCache=new Map,this.globalScratch=new ArrayBuffer(ho),this.globalScratchF32=new Float32Array(this.globalScratch),this.globalScratchView=new DataView(this.globalScratch),this.barrelDrawScratch=new Float32Array(mt/4),this.nextEntryId=1,this.hiddenFeatureIds=new Set,this.showPlaceholders=!0,this.hiddenBoardLayers=new Set,this.featureMaskCapacity=Da,this.featureMaskBuffer=this.createFeatureMaskBuffer(this.featureMaskCapacity),this.uploadFeatureMask(),this.emphasizedNetIds=new Set,this.occurrenceEmphasis=null,this.emphasisStride=0,this.dimCopper=!1,this.netMaskCapacity=ar,this.netMaskBuffer=this.createNetMaskBuffer(this.netMaskCapacity),this.uploadNetMask(),r&&this.setOccurrences([])}createSinglePipelines(){let e=this.device;this.bindGroupLayout=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:4,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:5,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:6,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:7,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:8,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}]});let s=e.createPipelineLayout({bindGroupLayouts:[this.bindGroupLayout]});this.pipelineLayout=s;let r=this.vertexBuffers=[{arrayStride:mo,attributes:[{shaderLocation:0,offset:0,format:"unorm16x4"},{shaderLocation:1,offset:8,format:"snorm8x4"},{shaderLocation:2,offset:12,format:"uint32"},{shaderLocation:3,offset:16,format:"uint32"}]}];this.singlePipelines=this.makePipelineSet(!1,[]),this.pipeline=this.singlePipelines.main,this.pickPipeline=this.singlePipelines.pick,this.barrelPipeline=this.singlePipelines.barrel,this.barrelPickPipeline=this.singlePipelines.barrelPick}makeMainPipelines(e,s){let r=this.pipelineLayout,a=this.vertexBuffers,n=(c,l)=>this.makePipeline(r,e,this.format,a,`${c}${s}`,l),i=n("main",{stencil:po,blend:!1}),o=n("main-blend");return{main:i,mark:this.stencil?n("main-mark",{stencil:pv,blend:!1}):i,blend:o,translucent:n("main-translucent",{depthWrite:!1,cullMode:"back"}),mask:this.stencil?n("mask",{stencil:bv}):o,maskCovered:this.stencil?n("mask-covered",{stencil:gv,constants:{COVERED:1}}):null}}createOccurrenceBuffer(e){return this.device.createBuffer({label:"occurrences",size:e*160,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}createListBuffer(e){return this.device.createBuffer({label:"visible-occurrences",size:e*4*Uint32Array.BYTES_PER_ELEMENT,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}growSlots(e){let s=new Uint32Array(e*5);s.set(this.slotArgs);let r=new Uint32Array(e).fill(4);r.set(this.slotClasses),this.slotArgs=s,this.slotClasses=r,this.slotCapacity=e,this.argsBuffer?.destroy?.(),this.classesBuffer?.destroy?.(),this.argsBuffer=this.device.createBuffer({label:"indirect-args",size:s.byteLength,usage:GPUBufferUsage.INDIRECT|GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.classesBuffer=this.device.createBuffer({label:"draw-classes",size:r.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.device.queue.writeBuffer(this.argsBuffer,0,s),this.device.queue.writeBuffer(this.classesBuffer,0,r),this.cull&&(this.cull.bindGroup=this.makeCullBindGroup()),this.bundleCache?.clear()}setSlot(e,s,r){this.slotArgs.fill(0,e*5,e*5+5),this.slotArgs[e*5]=s,this.slotClasses[e]=r,this.device.queue.writeBuffer(this.argsBuffer,e*20,this.slotArgs,e*5,5),this.device.queue.writeBuffer(this.classesBuffer,e*4,this.slotClasses,e,1)}allocSlot(e,s){let r=this.freeSlots.length?this.freeSlots.pop():this.nextSlot++;return r>=this.slotCapacity&&this.growSlots(this.slotCapacity*2),this.setSlot(r,e,s),r}get occurrenceCount(){return this.occurrenceMatrices.length}setOccurrences(e){let{matrices:s,keys:r,hiddenLayers:a,explode:n}=Zd(e??[st]);this.occurrenceMatrices=s,this.occurrenceKeys=r,this.occurrenceHiddenLayers=a,this.occurrenceExplode=n,this.identityOnly=!this.alwaysInstanced&&s.length===1&&Qi(s[0]),this.identityOnly||this.ensureInstancedPipelines(),s.length>this.occurrenceCapacity&&(this.occurrenceBuffer?.destroy?.(),this.listBuffer?.destroy?.(),this.occurrenceCapacity=Math.max(s.length,this.occurrenceCapacity*2),this.occurrenceBuffer=this.createOccurrenceBuffer(this.occurrenceCapacity),this.listBuffer=this.createListBuffer(this.occurrenceCapacity),this.cull&&(this.cull.lods.destroy(),this.cull.lods=this.createLodBuffer(this.occurrenceCapacity)),this.rebindAll()),s.length&&this.device.queue.writeBuffer(this.occurrenceBuffer,0,Oa(s,a,n)),this.cull&&this.device.queue.writeBuffer(this.cull.lods,0,new Uint32Array(this.occurrenceCapacity).fill(Zi)),this.selectedOccurrence>=s.length&&(this.selectedOccurrence=-1),this.bundleCache.clear(),this.invalidate()}setOccurrenceHiddenLayers(e){this.occurrenceHiddenLayers=this.occurrenceMatrices.map((s,r)=>[...e?.[r]||[]].map(Number)),this.writeOccurrenceRecords()}setOccurrenceExplode(e){this.occurrenceExplode=this.occurrenceMatrices.map((s,r)=>e?.[r]?[...e[r]].map(Number):null),this.writeOccurrenceRecords()}writeOccurrenceRecords(){this.occurrenceMatrices.length&&this.device.queue.writeBuffer(this.occurrenceBuffer,0,Oa(this.occurrenceMatrices,this.occurrenceHiddenLayers,this.occurrenceExplode)),this.invalidate()}setInnerCopperMode(e){this.setInnerCopperAtFull(!1),this.innerCopperMode!==e&&(this.innerCopperMode=e,this.invalidate())}setInnerCopperAtFull(e){if(this.innerCopperAtFull!==e){this.innerCopperAtFull=e;for(let s of this.entries)s.innerCopper&&(s.drawClass=vu(s,e),this.setSlot(s.slot,s.indexCount,s.drawClass));this.invalidate()}}setBoardBounds(e){this.boardBounds=e?[...e]:null,this.invalidate()}setLodThresholds(e){this.lodThresholds=La({...this.lodThresholds,...e}),this.invalidate()}setAnalytic(e){this.analytic&&this.analytic!==e&&this.analytic.destroy(),this.analytic=e||null,this.bundleCache.clear(),this.invalidate()}analyticView(e){if(!this.alwaysInstanced||this.occurrenceMatrices.length!==1)return e;let s=this.occurrenceMatrices[0];return Qi(s)?e:Ot(e,s)}setLodOverride(e){this.lodOverride=e==null?null:Number(e),this.invalidate()}createLodBuffer(e){return this.device.createBuffer({label:"occurrence-lods",size:e*Uint32Array.BYTES_PER_ELEMENT,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}createCull(){let e=this.device,s=this.shareFrom?.cull,r=i=>({visibility:GPUShaderStage.COMPUTE,buffer:{type:i}}),a=s?.layout||e.createBindGroupLayout({label:"cull",entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:"uniform"}},{binding:1,...r("read-only-storage")},{binding:2,...r("storage")},{binding:3,...r("storage")},{binding:4,...r("storage")},{binding:5,...r("storage")},{binding:6,...r("read-only-storage")}]}),n=s&&{layout:a,classify:s.classify,writeArgs:s.writeArgs};if(!n){let i=this.createShaderModule(So,"cull"),o=e.createPipelineLayout({bindGroupLayouts:[a]});n={layout:a,classify:e.createComputePipeline({layout:o,compute:{module:i,entryPoint:"classify"}}),writeArgs:e.createComputePipeline({layout:o,compute:{module:i,entryPoint:"writeArgs"}})}}this.cull={...n,uniform:e.createBuffer({label:"cull-params",size:192,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),lods:this.createLodBuffer(this.occurrenceCapacity),counters:e.createBuffer({label:"cull-counters",size:16,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST}),readback:e.createBuffer({label:"cull-readback",size:16,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),scratch:new ArrayBuffer(192),reading:!1,readAt:0,bindGroup:null},e.queue.writeBuffer(this.cull.lods,0,new Uint32Array(this.occurrenceCapacity).fill(Zi)),this.cull.bindGroup=this.makeCullBindGroup()}makeCullBindGroup(){return this.device.createBindGroup({layout:this.cull.layout,entries:[{binding:0,resource:{buffer:this.cull.uniform}},{binding:1,resource:{buffer:this.occurrenceBuffer}},{binding:2,resource:{buffer:this.cull.lods}},{binding:3,resource:{buffer:this.listBuffer}},{binding:4,resource:{buffer:this.cull.counters}},{binding:5,resource:{buffer:this.argsBuffer}},{binding:6,resource:{buffer:this.classesBuffer}}]})}createBox(){let e=[[[1,0,0],[[1,0,0],[1,1,0],[1,1,1],[1,0,1]]],[[-1,0,0],[[0,0,0],[0,0,1],[0,1,1],[0,1,0]]],[[0,1,0],[[0,1,0],[0,1,1],[1,1,1],[1,1,0]]],[[0,-1,0],[[0,0,0],[1,0,0],[1,0,1],[0,0,1]]],[[0,0,1],[[0,0,1],[1,0,1],[1,1,1],[0,1,1]]],[[0,0,-1],[[0,0,0],[0,1,0],[1,1,0],[1,0,0]]]],s=[],r=[];e.forEach(([l,d],f)=>{for(let m of d)s.push(...m,...l);let b=f*4;r.push(b,b+1,b+2,b,b+2,b+3)});let a=new Float32Array(s),n=new Uint16Array(r),i=this.device.createBuffer({label:"box-vertices",size:a.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),o=this.device.createBuffer({label:"box-indices",size:n.byteLength,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST});this.device.queue.writeBuffer(i,0,a),this.device.queue.writeBuffer(o,0,n);let c=this.device.createBuffer({size:mt,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});this.box={vertexBuffer:i,indexBuffer:o,indexCount:n.length,drawBuffer:c,bindGroup:this.makeBindGroup(c),scratch:new Float32Array(mt/4)},this.setSlot(1,n.length,3)}writeBoxDraw(){let e=this.box.scratch,[s,r,a,n,i,o]=this.boardBounds;e.fill(0),e.set(this.boxColor,0),e.set([n-s,i-r,o-a,0],4),e.set([s,r,a,0],8),this.device.queue.writeBuffer(this.box.drawBuffer,0,e)}encodeCull(e,s){let r=this.cull,a=new Float32Array(r.scratch),n=new Uint32Array(r.scratch);a.fill(0),ja(s.matrix).forEach((u,g)=>a.set(u,g*4));let i=s.lod;i&&a.set([...i.eye,i.orthographic?0:1],24);let o=this.boardBounds||[-1e6,-1e6,-1e6,1e6,1e6,1e6];a.set([o[0],o[1],o[2],0,o[3],o[4],o[5],0],28);let{fullPx:c,boardPx:l,boxPx:d,keep:f}=this.lodThresholds;a.set([i?.pixelScale||0,c,d,f],36);let b=this.lodOverride!=null?this.lodOverride+1:!i||!this.boardBounds?Fa+1:0;n.set([this.occurrenceMatrices.length,this.selectedOccurrence+1,b,this.nextSlot],40),n[44]=this.barrels?.instanceCount||0,a[45]=l,this.device.queue.writeBuffer(r.uniform,0,r.scratch),e.clearBuffer(r.counters);let m=e.beginComputePass({label:"cull"});m.setBindGroup(0,r.bindGroup),m.setPipeline(r.classify),m.dispatchWorkgroups(Math.ceil(this.occurrenceMatrices.length/64)),m.setPipeline(r.writeArgs),m.dispatchWorkgroups(Math.ceil(this.nextSlot/64)),m.end();let p=performance.now();return!r.reading&&p-r.readAt>250?(e.copyBufferToBuffer(r.counters,0,r.readback,0,16),r.readAt=p,!0):!1}readCullCounts(){let e=this.cull;e.reading=!0;let s=this.occurrenceMatrices.length;e.readback.mapAsync(GPUMapMode.READ).then(()=>{let[r,a,n,i]=new Uint32Array(e.readback.getMappedRange().slice(0));e.readback.unmap(),this.cullCounts={full:r,board:a-r,body:n-a,box:i,culled:Math.max(0,s-n-i)}}).catch(()=>{}).finally(()=>{e.reading=!1})}countFor(e){if(this.identityOnly)return e===2?this.barrels?.instanceCount||0:e===3?0:1;let{full:s,board:r,body:a,box:n}=this.cullCounts;return e===5?s+r+a:e===0?s+r:e===1?s:e===2?(s+r)*(this.barrels?.instanceCount||0):n}gpuMemoryBytes(){let e=0;for(let s of this.entries)e+=(s.vertexAllocation?.size||0)+(s.indexAllocation?.size||0);this.shareFrom||(e+=this.arenaSlackBytes());for(let s of[this.barrels?.vertexBuffer,this.barrels?.indexBuffer,this.barrels?.instanceBuffer,this.barrelRecordBuffer,this.occurrenceBuffer,this.listBuffer,this.argsBuffer,this.classesBuffer,this.featureMaskBuffer,this.netMaskBuffer,this.cull?.lods])e+=s?.size||0;return e+=this.analytic?.gpuMemoryBytes()||0,e+=this.meshOverlay?.gpuMemoryBytes()||0,e+=this.canvas.width*this.canvas.height*12,e+=this.highlightPass?.gpuMemoryBytes()||0,e}gpuMemoryBreakdown(){let e={},s=0,r=0;for(let l of this.entries){let d=l.vertexAllocation?.size||0,f=l.indexAllocation?.size||0;s+=d,r+=f;let b=l.kind==="copper"?`copper:${l.layerId??"?"}`:l.boardRole?`${l.kind}:${l.boardRole}`:l.kind||"other";e[b]=(e[b]||0)+d+f}let a=[this.barrels?.vertexBuffer,this.barrels?.indexBuffer,this.barrels?.instanceBuffer,this.barrelRecordBuffer].reduce((l,d)=>l+(d?.size||0),0),n=[this.occurrenceBuffer,this.listBuffer,this.argsBuffer,this.classesBuffer,this.featureMaskBuffer,this.netMaskBuffer,this.cull?.lods].reduce((l,d)=>l+(d?.size||0),0),i=this.shareFrom?null:this.arenaStats(),o=this.analytic?.gpuMemoryBytes()||0,c=this.meshOverlay?.gpuMemoryBytes()||0;return{vertex:s,index:r,geometry:e,barrels:a,occurrences:n,analytic:o,mesh:c,targets:this.canvas.width*this.canvas.height*12,entries:this.entries.length,arena:i}}ensureInstancedPipelines(){if(!this.instancedPipelines){if(this.shareFrom){this.shareFrom.ensureInstancedPipelines(),this.instancedPipelines=this.shareFrom.instancedPipelines,this.createBox(),this.createCull();return}this.instancedPipelines=this.makePipelineSet(!0,[]),this.createBox(),this.createCull()}}makePipelineSet(e,s,r=this.sampleCount){let a=this.activeSampleCount;this.activeSampleCount=r;try{let n=this.pipelineLayout,i=to(s),o=b=>qa(b,e,s),c=i?`+${i}`:"",l=r!==this.sampleCount?`-s${r}`:"",d=`${e?"-instanced":""}${c}${l}`,f={...this.makeMainPipelines(o("main"),d),pick:this.makePipeline(n,o("pick"),gs,this.vertexBuffers,`pick${d}`),barrel:this.makeBarrelPipeline(n,o("barrel"),this.format,`barrel${d}`,!e),barrelPick:this.makeBarrelPipeline(n,o("barrelPick"),gs,`barrel-pick${d}`,!e)};return e&&(f.box=this.makePipeline(n,o("box"),this.format,wu,`box${c}${l}`),f.boxPick=this.makePipeline(n,o("boxPick"),gs,wu,`box-pick${c}${l}`)),this.pipelineSetKinds.set(f,{instanced:e,features:hr(s),key:i,sampleCount:r}),f}finally{this.activeSampleCount=a}}setShaderFeatures(e=[]){let s=hr(e),r=to(s);r!==this.shaderFeatureKey&&(this.shaderFeatures=s,this.shaderFeatureKey=r,this.bundleCache.clear(),this.invalidate())}pipelinesFor(e,s=this.activeSampleCount||this.sampleCount){let r=this.shareFrom||this;if(e&&this.ensureInstancedPipelines(),s===r.sampleCount){if(!this.shaderFeatureKey)return e?r.instancedPipelines:r.singlePipelines;let i=`${e?"instanced":"single"}|${this.shaderFeatureKey}`,o=r.featurePipelineSets.get(i);return o||(o=r.makePipelineSet(e,this.shaderFeatures,s),r.featurePipelineSets.set(i,o)),o}let a=`${e?"instanced":"single"}|${this.shaderFeatureKey}|s${s}`,n=r.featurePipelineSets.get(a);return n||(n=r.makePipelineSet(e,this.shaderFeatures,s),r.featurePipelineSets.set(a,n)),n}drawSet(e=this.activeSampleCount||this.sampleCount){return this.identityOnly?{pipelines:this.pipelinesFor(!1,e),indirect:!1,barrelInstances:this.barrels?.instanceCount||0}:{pipelines:this.pipelinesFor(!0,e),indirect:!0,barrelInstances:0}}drawEntry(e,s,r){e.setBindGroup(0,s.bindGroup);let a=s.vertexAllocation,n=s.indexAllocation;e.setVertexBuffer(0,a.buffer,a.offset,a.size),e.setIndexBuffer(n.buffer,s.indexFormat,n.offset,n.size),r?e.drawIndexedIndirect(this.argsBuffer,s.slot*20):e.drawIndexed(s.indexCount,s.placementCount||1)}drawBarrels(e,s,r,a){e.setPipeline(s),e.setBindGroup(0,this.barrels.bindGroup),e.setVertexBuffer(0,this.barrels.vertexBuffer),e.setVertexBuffer(1,this.barrels.instanceBuffer),e.setIndexBuffer(this.barrels.indexBuffer,"uint16"),r?e.drawIndexedIndirect(this.argsBuffer,0):e.drawIndexed(this.barrels.indexCount,a)}drawBox(e,s){!this.box||!this.boardBounds||(this.writeBoxDraw(),e.setPipeline(s),e.setBindGroup(0,this.box.bindGroup),e.setVertexBuffer(0,this.box.vertexBuffer),e.setIndexBuffer(this.box.indexBuffer,"uint16"),e.drawIndexedIndirect(this.argsBuffer,20))}createNetMaskBuffer(e){return this.device.createBuffer({label:"net-emphasis-mask",size:e*Uint32Array.BYTES_PER_ELEMENT,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}uploadNetMask(){let e;if(this.occurrenceEmphasis&&!this.identityOnly){let r=Il(this.occurrenceEmphasis);this.emphasisStride=r.stride,e=r.data}else this.emphasisStride=0,e=Sl(this.emphasizedNetIds,this.netMaskCapacity,Tl,this.netColorSlots);if(e.length>this.netMaskCapacity){this.netMaskBuffer?.destroy?.();let r=this.netMaskCapacity;for(;r<e.length;)r*=2;this.netMaskCapacity=r,this.netMaskBuffer=this.createNetMaskBuffer(r),this.rebindAll()}let s=new Uint32Array(this.netMaskCapacity);s.set(e),this.device.queue.writeBuffer(this.netMaskBuffer,0,s)}setOccurrenceEmphasis(e,{dimCopper:s=!1}={}){let r=Array.isArray(e)&&e.some(a=>a&&a.size);this.occurrenceEmphasis=r?e.map(a=>a&&a.size?new Map(a):null):null,this.dimCopper=!!s,this.uploadNetMask(),this.invalidate()}get netHighlightActive(){return!!(this.emphasizedNetIds.size||this.occurrenceEmphasis||this.dimCopper)}setEmphasizedNetIds(e){this.emphasizedNetIds=ir(e),this.netColorSlots=El(this.netColorSlots||new Map,this.emphasizedNetIds),this.occurrenceEmphasis=null;let s=Ml(this.emphasizedNetIds,this.netMaskCapacity);s!==this.netMaskCapacity&&(this.netMaskBuffer?.destroy?.(),this.netMaskCapacity=s,this.netMaskBuffer=this.createNetMaskBuffer(s),this.rebindAll()),this.uploadNetMask(),this.invalidate()}rebindAll(){for(let e of this.entries)e.bindGroup=this.makeBindGroup(this.drawSlotBuffer,e.drawSlot*mt);this.barrels&&(this.barrels.bindGroup=this.makeBindGroup(this.barrels.drawBuffer)),this.box&&(this.box.bindGroup=this.makeBindGroup(this.box.drawBuffer)),this.cull&&(this.cull.bindGroup=this.makeCullBindGroup()),this.bundleCache.clear()}createFeatureMaskBuffer(e){return this.device.createBuffer({label:"feature-visibility-mask",size:e*Uint32Array.BYTES_PER_ELEMENT,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}createDrawSlotBuffer(e){return this.device.createBuffer({label:"draw-uniforms",size:e*mt,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})}allocateDrawSlot(){if(this.freeDrawSlots.length)return this.freeDrawSlots.pop();if(this.nextDrawSlot>=this.drawSlotCapacity){let e=this.drawSlotCapacity*2,s=new Float32Array(e*Ns);s.set(this.drawStaging),this.drawSlotBuffer.destroy?.(),this.drawSlotCapacity=e,this.drawSlotBuffer=this.createDrawSlotBuffer(e),this.drawStaging=s,this.drawStagingU32=new Uint32Array(s.buffer),this.rebindAll()}return this.nextDrawSlot++}flushDraws(e){if(!e.length)return;let s=1/0,r=-1;for(let a of e)s=Math.min(s,a.drawSlot),r=Math.max(r,a.drawSlot);this.device.queue.writeBuffer(this.drawSlotBuffer,s*mt,this.drawStaging,s*Ns,(r-s+1)*Ns)}invalidate(){this.version+=1,this.drawStateCache=null}setBarrelColor(e){this.barrelColor=[...e],this.invalidate()}makeBindGroup(e,s=0){return this.device.createBindGroup({layout:this.bindGroupLayout,entries:[{binding:0,resource:{buffer:this.globalBuffer}},{binding:1,resource:{buffer:e,offset:s,size:mt}},{binding:2,resource:{buffer:this.layerOffsetBuffer}},{binding:3,resource:{buffer:this.featureMaskBuffer}},{binding:4,resource:{buffer:this.netMaskBuffer}},{binding:5,resource:{buffer:this.occurrenceBuffer}},{binding:6,resource:{buffer:this.barrelRecordBuffer}},{binding:7,resource:{buffer:this.listBuffer}},{binding:8,resource:{buffer:this.placementBuffer}}]})}uploadFeatureMask(){let e=nu(this.hiddenFeatureIds,this.featureMaskCapacity);this.device.queue.writeBuffer(this.featureMaskBuffer,0,e)}setHiddenFeatureIds(e){this.hiddenFeatureIds=Ua(e);let s=au(this.hiddenFeatureIds,this.featureMaskCapacity);s!==this.featureMaskCapacity&&(this.featureMaskBuffer?.destroy?.(),this.featureMaskCapacity=s,this.featureMaskBuffer=this.createFeatureMaskBuffer(s),this.rebindAll()),this.uploadFeatureMask(),this.bundleCache.clear(),this.invalidate()}depthStencilState(e=null,s=!0){let r={format:this.depthFormat,depthWriteEnabled:s,depthCompare:"greater"};return this.stencil&&e&&(r.stencilFront=e,r.stencilBack=e),r}makePipeline(e,s,r,a,n,i={}){let o=this.createShaderModule(s,n);return this.device.createRenderPipeline({layout:e,vertex:{module:o,entryPoint:"vs",buffers:a},fragment:{module:o,entryPoint:"fs",...i.constants?{constants:i.constants}:{},targets:[{format:r,blend:r===gs||i.blend===!1?void 0:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"triangle-list",cullMode:i.cullMode??"none"},depthStencil:this.depthStencilState(i.stencil,i.depthWrite??!0),multisample:{count:this.samplesFor(r)}})}makeBarrelPipeline(e,s,r,a,n=!0){let i=this.createShaderModule(s,a);return this.device.createRenderPipeline({layout:e,vertex:{module:i,entryPoint:"vs",buffers:[{arrayStride:28,attributes:[{shaderLocation:0,offset:0,format:"float32x3"},{shaderLocation:1,offset:12,format:"float32x3"},{shaderLocation:2,offset:24,format:"float32"}]},...n?[ou]:[]]},fragment:{module:i,entryPoint:"fs",targets:[{format:r,blend:void 0}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:this.depthStencilState(),multisample:{count:this.samplesFor(r)}})}samplesFor(e){return e===gs?1:this.activeSampleCount||this.sampleCount}createShaderModule(e,s){let r=this.device.createShaderModule({label:`pcb-${s}`,code:e});return typeof r.getCompilationInfo=="function"&&r.getCompilationInfo().then(a=>{let n=[...a.messages||[]];if(n.length){console.groupCollapsed(`WebGPU shader compilation info: pcb-${s}`);for(let i of n)console[i.type==="error"?"error":"warn"](`${i.type} ${i.lineNum}:${i.linePos} ${i.message}`);console.groupEnd()}}),r}resize(){let e=Math.min(devicePixelRatio||1,2),s=Math.max(1,Math.floor(this.canvas.clientWidth*e)),r=Math.max(1,Math.floor(this.canvas.clientHeight*e));if(this.canvas.width===s&&this.canvas.height===r)return;this.canvas.width=s,this.canvas.height=r,this.depth?.destroy(),this.colorTarget?.destroy(),this.pickDepth?.destroy(),this.pickTexture?.destroy();let a=this.sampleCount;this.depth=this.device.createTexture({label:"depth",size:[s,r],format:this.depthFormat,sampleCount:a,usage:GPUTextureUsage.RENDER_ATTACHMENT}),this.depthView=this.depth.createView(),this.colorTarget=a>1?this.device.createTexture({label:"color-msaa",size:[s,r],format:this.format,sampleCount:a,usage:GPUTextureUsage.RENDER_ATTACHMENT}):null,this.colorTargetView=this.colorTarget?this.colorTarget.createView():null,this.pickDepth=a>1?this.device.createTexture({label:"pick-depth",size:[s,r],format:this.depthFormat,usage:GPUTextureUsage.RENDER_ATTACHMENT}):this.depth,this.pickDepthView=a>1?this.pickDepth.createView():this.depthView,this.pickTexture=this.device.createTexture({size:[s,r],format:gs,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC}),this.pickTextureView=this.pickTexture.createView()}addPrimitive(e,s){let r=e.position.length/3,a=new ArrayBuffer(r*mo),n=new Uint32Array(a),i=new Uint16Array(a),o=new Int8Array(a),c=Tv(e.position);for(let y=0;y<r;y+=1){let w=y*5,v=y*3;Av(i,w*2,e.position,v,c),_v(o,(w+2)*4,e.normal,v),n[w+3]=e.netId[y]||0,n[w+4]=e.objectFeatureId[y]||0}let l=this.arenas(),d=l.vertex.alloc(a.byteLength);l.vertex.write(d,a);let{indices:f,format:b}=Iv(e.indices,r),m=l.index.alloc(f.byteLength);l.index.write(m,f);let p=this.allocateDrawSlot(),u=this.makeBindGroup(this.drawSlotBuffer,p*mt),g=vu(s,this.innerCopperAtFull),h={...s,drawClass:g,slot:this.allocSlot(e.indices.length,s.placements?kv|s.placements<<3:g),placementCount:s.placements||0,placementBase:0,bounds:e.bounds||s.bounds||null,id:this.nextEntryId++,vertexAllocation:d,indexAllocation:m,quantMin:c.min,quantSize:c.size,indexFormat:b,indexCount:e.indices.length,drawSlot:p,bindGroup:u};return this.entries.push(h),this.bundleCache.clear(),this.invalidate(),h}arenas(){let e=this.shareFrom||this;return e.geometryArenas??={vertex:new fr(e.device,GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST,"geometry-vertices"),index:new fr(e.device,GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST,"geometry-indices")},e.geometryArenas}arenaSlackBytes(){let e=this.geometryArenas;return e?e.vertex.reservedBytes()-e.vertex.usedBytes+e.index.reservedBytes()-e.index.usedBytes:0}arenaStats(){let e=this.geometryArenas;if(!e)return{chunks:0,reserved:0,used:0};let s=r=>r.chunks.reduce((a,n)=>a+n.free.filter(i=>i.offset+i.size<n.size).reduce((i,o)=>i+o.size,0),0);return{chunks:e.vertex.chunks.length+e.index.chunks.length,reserved:e.vertex.reservedBytes()+e.index.reservedBytes(),used:e.vertex.usedBytes+e.index.usedBytes,holes:s(e.vertex)+s(e.index)}}ghostPipeline(e,s){let r=this.componentPipelines(e),a=s?"ghost":"bakedGhost";if(!r[a]){let n=this.shareFrom||this,{instanced:i,features:o,key:c,sampleCount:l=n.sampleCount}=n.pipelineSetKinds.get(e),d=n.activeSampleCount;n.activeSampleCount=l;try{r[a]=n.makePipeline(n.pipelineLayout,qa(s?"component":"main",i,o),n.format,n.vertexBuffers,`${s?"component":"baked"}-ghost${i?"-instanced":""}${c?`+${c}`:""}${l!==n.sampleCount?`-s${l}`:""}`,{stencil:po,depthWrite:!1})}finally{n.activeSampleCount=d}}return r[a]}componentPipelines(e){let s=this.shareFrom||this,r=s.componentPipelineSets.get(e);if(!r){let{instanced:a,features:n,key:i,sampleCount:o=s.sampleCount}=s.pipelineSetKinds.get(e),c=s.pipelineLayout,l=s.vertexBuffers,d=qa("component",a,n),f=qa("componentPick",a,n),b=`${a?"-instanced":""}${i?`+${i}`:""}${o!==s.sampleCount?`-s${o}`:""}`,m=s.activeSampleCount;s.activeSampleCount=o;try{r={main:s.makePipeline(c,d,s.format,l,`component${b}`,{stencil:po,blend:!1}),blend:s.makePipeline(c,d,s.format,l,`component-blend${b}`),pick:s.makePipeline(c,f,gs,l,`component-pick${b}`)}}finally{s.activeSampleCount=m}s.componentPipelineSets.set(e,r)}return r}addInstancedPrimitives(e){let s=e.map(({primitive:r,placements:a,metadata:n})=>{let i=this.addPrimitive(r,{...n,placements:a.length});return i.placementRecords=a,i});return this.writePlacements(),s}writePlacements(){let e=this.entries.filter(o=>o.placementRecords),s=e.reduce((o,c)=>o+c.placementRecords.length,0),r=new ArrayBuffer(Math.max(1,s)*bo),a=new Float32Array(r),n=new Uint32Array(r),i=0;for(let o of e){o.placementBase=i;for(let c of o.placementRecords){let l=i*(bo/4);a.set(c.rows,l),n[l+12]=c.featureId||0,i+=1}}this.placementBuffer.size<r.byteLength&&(this.placementBuffer.destroy?.(),this.placementBuffer=this.device.createBuffer({label:"component-placements",size:r.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.rebindAll()),this.device.queue.writeBuffer(this.placementBuffer,0,r),this.invalidate()}removeEntries(e){if(!e?.length)return;let s=new Set(e.map(r=>r.id));for(let r of e){let a=this.arenas();r.vertexAllocation&&a.vertex.free(r.vertexAllocation),r.indexAllocation&&a.index.free(r.indexAllocation),this.freeDrawSlots.push(r.drawSlot),r.slot!=null&&(this.setSlot(r.slot,0,4),this.freeSlots.push(r.slot))}this.entries=this.entries.filter(r=>!s.has(r.id)),e.some(r=>r.placementRecords)&&this.writePlacements(),this.bundleCache.clear(),this.invalidate()}prewarmInteractive(){let e=this.shareFrom||this;if(e._interactivePrewarmed||e.sampleCount<=1||e.disposed)return;e._interactivePrewarmed=!0;let s=()=>{if(!e.disposed)try{e.pipelinesFor(!1,1)}catch{}};typeof requestIdleCallback=="function"?requestIdleCallback(s,{timeout:250}):setTimeout(s,16)}dispose(){this.disposed=!0,this.highlightPass?.dispose(),this.highlightPass=null,this.meshOverlay?.destroy(),this.meshOverlay=null,this.removeEntries(this.entries),this.shareFrom||(this.geometryArenas?.vertex.destroy(),this.geometryArenas?.index.destroy(),this.geometryArenas=null),this.barrels&&(this.barrels.vertexBuffer?.destroy?.(),this.barrels.indexBuffer?.destroy?.(),this.barrels.instanceBuffer?.destroy?.(),this.barrels.drawBuffer?.destroy?.(),this.barrels=null),this.depth?.destroy(),this.colorTarget?.destroy(),this.pickDepth!==this.depth&&this.pickDepth?.destroy(),this.insetColor?.texture.destroy(),this.pickTexture?.destroy(),this.featureMaskBuffer?.destroy?.(),this.occurrenceBuffer?.destroy?.(),this.barrelRecordBuffer?.destroy?.(),this.listBuffer?.destroy?.(),this.argsBuffer?.destroy?.(),this.classesBuffer?.destroy?.();for(let e of[this.box?.vertexBuffer,this.box?.indexBuffer,this.box?.drawBuffer,this.cull?.uniform,this.cull?.lods,this.cull?.counters,this.cull?.readback])e?.destroy?.();this.box=null,this.cull=null,this.drawSlotBuffer?.destroy?.(),this.depth=null,this.depthView=null,this.colorTarget=null,this.colorTargetView=null,this.pickDepth=null,this.pickDepthView=null,this.insetColor=null,this.pickTexture=null,this.pickTextureView=null,this.featureMaskBuffer=null,this.drawStateCache=null,this.bundleCache.clear()}setBarrels(e){if(!e?.length)return;let s=ku,r=[],a=[],n=(u,g,h)=>{let y=r.length/7;for(let w=0;w<s;w+=1){let v=Math.PI*2*(w+.5)/s,x=Math.cos(v),T=Math.sin(v),[E,A,N]=h(x,T);r.push(x,T,g,E,A,N,u)}return y},i=(u,g)=>{for(let h=0;h<s;h+=1){let y=(h+1)%s;a.push(u+h,u+y,g+y,u+h,g+y,g+h)}};for(let u of[0,1]){let g=u?(h,y)=>[-h,-y,0]:(h,y)=>[h,y,0];i(n(u,0,g),n(u,1,g))}for(let[u,g]of[[0,1],[1,-1]]){let h=()=>[0,0,g];i(n(0,u,h),n(2,u,h))}let o=new Float32Array(r),c=new Uint16Array(a),l=du(e),d=this.device.createBuffer({size:o.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),f=this.device.createBuffer({size:c.byteLength,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST}),b=this.device.createBuffer({size:l.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});this.device.queue.writeBuffer(d,0,o),this.device.queue.writeBuffer(f,0,c),this.device.queue.writeBuffer(b,0,l);let m=uu(e);this.barrelRecordBuffer?.destroy?.(),this.barrelRecordBuffer=this.device.createBuffer({label:"barrel-records",size:m.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.device.queue.writeBuffer(this.barrelRecordBuffer,0,m);let p=this.device.createBuffer({size:mt,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});this.barrels={records:e,vertexBuffer:d,indexBuffer:f,instanceBuffer:b,indexCount:c.length,instanceCount:e.length,drawBuffer:p,bindGroup:null},this.setSlot(0,c.length,2),this.rebindAll(),this.invalidate()}uploadLayerOffsetsIfChanged(e){if(!e)return;let s=!this.layerOffsetsUploaded,r=Math.min(256,e.length);if(!s){for(let a=0;a<r;a+=1)if(e[a]!==this.lastLayerOffsets[a]){s=!0;break}}if(s){this.lastLayerOffsets.fill(0);for(let a=0;a<r;a+=1)this.lastLayerOffsets[a]=e[a];this.layerOffsetsUploaded=!0,this.layerOffsetsVersion+=1,this.device.queue.writeBuffer(this.layerOffsetBuffer,0,e)}}render(e){let{panels:s,layerOffsets:r}=e;this.resize(),this.uploadLayerOffsetsIfChanged(r);let a=this.context.getCurrentTexture().createView(),n=0,i=0,o=!!(e.highlight&&s.length===1&&!e.compareMode&&this.identityOnly),c=o&&!e.xray?e:{...e,selectionOutline:!1},l=!!(e.interactive&&this.sampleCount>1&&!e.compareMode&&s.length===1&&!this.meshOverlay?.shown&&!this.relief?.ready&&!this.analytic?.arrows&&(this.pickDepthView||this.pickDepth)),d=this.activeSampleCount;this.activeSampleCount=l?1:this.sampleCount;try{s.forEach((f,b)=>{let m=this.device.createCommandEncoder(),p=!this.identityOnly&&this.encodeCull(m,f),u=m.beginRenderPass({colorAttachments:[this.colorAttachment(a,b===0,b===s.length-1)],depthStencilAttachment:this.depthAttachment()}),g=Xa(f.viewport,this.canvas.width,this.canvas.height);u.setViewport(g.x,g.y,g.width,g.height,0,1),u.setScissorRect(g.x,g.y,g.width,g.height),this.analytic&&(this.analytic.viewport=g);let h=this.encodeDraws(u,f,c);n+=h.triangles,i+=h.draws,u.end(),this.device.queue.submit([m.finish()]),p&&this.readCullCounts()})}finally{this.activeSampleCount=d}this.frameStats={triangles:Math.round(n),draws:i},o?this.renderHighlight(e):this.highlightPass?.targets&&this.highlightPass.destroyTargets()}renderHighlight(e){let[s]=e.panels,{width:r,height:a}=this.canvas;this.highlightPass||=new Ha(this);let n=this.highlightPass.ensure(r,a),i=Xa(s.viewport,r,a),o=this.canvas.clientWidth?r/this.canvas.clientWidth:1,c=Math.ceil(Cv*o),l=this.highlightBox(e),d=l===void 0?i:l&&Pv(l,s.matrix,i,c);if(!d){this.frameStats.highlightDraws=0,this.frameStats.highlightPixels=0;return}let f=this.device.createCommandEncoder({label:"highlight"}),b={view:n.depthView,depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard"};this.stencil&&Object.assign(b,{stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"});let m=f.beginRenderPass({colorAttachments:[{view:n.idsView,clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:b});m.setViewport(i.x,i.y,i.width,i.height,0,1),m.setScissorRect(d.x,d.y,d.width,d.height),this.analytic&&(this.analytic.viewport=i);let p=this.encodeHighlightIds(m,s,e);m.end(),this.frameStats.highlightDraws=p+1,this.frameStats.highlightPixels=d.width*d.height;let u=e.xray?0:e.selectedFeatureId||0;this.highlightPass.write({width:r,height:a,ping:e.pingAge??99,scale:o,feature:u});let g=f.beginRenderPass({colorAttachments:[{view:this.context.getCurrentTexture().createView(),loadOp:"load",storeOp:"store"}]});g.setScissorRect(d.x,d.y,d.width,d.height),g.setPipeline(this.highlightPass.pipeline),g.setBindGroup(0,this.highlightPass.bindGroup(this.analytic?.netsBuffer,this.netMaskBuffer)),g.draw(3),g.end(),this.device.queue.submit([f.finish()])}litNets(e){let s=new Set(this.emphasizedNetIds);return e&&s.add(Number(e)),s}selectedEntries(e,s=null){return e?this.entries.filter(r=>r.kind==="component"&&(r.placementRecords?r.placementRecords.some(a=>a.featureId===e):!s||!r.bounds||Bv(r.bounds,s))):[]}highlightBox(e){if(e.xray)return this.analytic?this.analytic.litExtent(this.litNets(e.activeNetId),e.layerOffsets):void 0;if(e.selectedBox)return e.selectedBox;let s=null;for(let r of this.selectedEntries(e.selectedFeatureId,null)){if(!r.placementRecords||!r.bounds)return;for(let a of r.placementRecords){if(a.featureId!==e.selectedFeatureId)continue;let n=Ov(a.rows,r.bounds);s=s?[0,1,2].map(i=>Math.min(s[i],n[i])).concat([3,4,5].map(i=>Math.max(s[i],n[i]))):n}}return s}encodeHighlightIds(e,s,r){if(this.writeGlobals(s.matrix,r.activeNetId,s.layerId,r.time,r.selectedFeatureId),r.xray){if(!this.analytic)return 0;let o=s.layerId?new Set([s.layerId]):r.visibleLayers;return this.analytic.encodeInto(e,r.layerOffsets,o,!0,{matrix:this.analyticView(s.matrix),panelLayer:s.layerId,isolateNet:!0,showBoard:!1,onlySlices:this.analytic.litFacingSlices(this.litNets(r.activeNetId),o)})}let{pipelines:a,indirect:n}=this.drawSet(),i=this.selectedEntries(r.selectedFeatureId,r.selectedBox).filter(o=>this.visible(o,s.layerId,r.visibleLayers,r.showBoard,r.showComponents,r.componentOpacity,!1,r.visibleTileIds));for(let o of i)this.writeDraw(o,r.activeNetId,r.componentOpacity,r.boardOpacity,r.isolateNet,!1,null);this.flushDraws(i),this.drawStateCache=null;for(let o of i)e.setPipeline(o.placementCount?this.componentPipelines(a).pick:a.pick),this.drawEntry(e,o,n);return i.length}analyticFlatLayers(e){if(!this.analytic||!e.compareMode)return[];let s=[];for(let r of e.visibleLayers||[]){let a=this.analytic.layerZ(Number(r));a!==null&&s.push({layerId:Number(r),offset:e.compareOffsets?.get(r)||e.compareOffsets?.get(Number(r))||[0,0,0],z:a})}return s}encodeFlatLayers(e,s,r,a,n){let i=new Map(r.map(l=>[l.layerId,l])),o={matrix:s,flat:i,isolateNet:a,showBoard:!1},c=this.innerCopperMode;this.innerCopperMode="all";try{return this.analytic.encodeInto(e,Sv,new Set(i.keys()),n,o)}finally{this.innerCopperMode=c}}renderInto(e,s,r){if(!this.identityOnly)throw new Error("renderInto: one-board renderer only");let a=this.device.createCommandEncoder({label:"inset"}),n={view:e.depthView,depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard"};this.stencil&&Object.assign(n,{stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"});let i=a.beginRenderPass({colorAttachments:[this.colorAttachment(e.colorView,!0,!0,this.insetColorView(e.width,e.height))],depthStencilAttachment:n}),o=Xa(s.viewport,e.width,e.height);i.setViewport(o.x,o.y,o.width,o.height,0,1),i.setScissorRect(o.x,o.y,o.width,o.height),this.analytic&&(this.analytic.viewport=o);let c=this.encodeDraws(i,s,r);return i.end(),this.device.queue.submit([a.finish()]),c}encodeDraws(e,s,{activeNetId:r,selectedFeatureId:a,time:n,visibleLayers:i,showBoard:o,showComponents:c,showPaste:l=!0,componentOpacity:d,boardOpacity:f,isolateNet:b,compareMode:m=!1,compareOffsets:p=new Map,layerAlphas:u=null,visibleTileIds:g=null,layerOffsets:h=null,xray:y=!1,xrayParts:w=null,selectionOutline:v=!1,interactive:x=!1}){let T=0,E=0,A=null;if(this.stencil&&e.setStencilReference(1),this.writeGlobals(s.matrix,r,s.layerId,n,v?0:a),this.relief?.ready&&!m)return{triangles:this.relief.vertexCount/3,draws:this.relief.encode(e,s.matrix)};let{pipelines:N,indirect:I,barrelInstances:R}=this.drawSet(),C=!l||!!(r||this.netHighlightActive),_=!!(y&&this.analytic&&!m),P=m||!!p?.size||!!u?.size,O=this.drawStateCache,F=!P&&O!==null&&O.version===this.version&&O.panelLayer===s.layerId&&O.showBoard===o&&O.showComponents===c&&O.hidePaste===C&&O.ghosting===_&&O.componentOpacity===d&&O.boardOpacity===f&&O.isolateNet===b&&O.visibleLayers===i&&O.visibleLayersSize===(i?.size??-1)&&O.visibleTileIds===g&&O.xrayParts===w&&O.layerOffsetsVersion===this.layerOffsetsVersion&&O.indirect===I&&O.shaderFeatureKey===this.shaderFeatureKey&&O.sampleCount===(this.activeSampleCount||this.sampleCount),D,$,q,Q,te=null;if(F)({visibleEntries:D,ghostEntries:$,opaqueEntries:q,blendedEntries:Q,opaqueBundle:te}=O);else{D=this.entries.filter(V=>this.visible(V,s.layerId,i,o,c,d,m,g)&&!(C&&V.boardRole==="paste")&&!(V.side&&this.hiddenBoardLayers?.has(`${V.boardRole}:${V.side}`))),$=_?D.filter(V=>V.kind==="component"&&(!w||!V.placementRecords||V.placementRecords.some(ae=>w.has(ae.featureId)))):[];let X=V=>V.kind==="component"&&d<.999||V.kind==="board"&&V.boardRole!=="paste"&&f<.999||u!=null&&(u.get(V.layerId)??1)<.999;q=D.filter(V=>!Wa(V)&&!X(V)&&!(_&&V.kind==="component")).sort((V,ae)=>+!!V.stencilMark-+!!ae.stencilMark),Q=D.filter(V=>(Wa(V)||X(V))&&!(_&&V.kind==="component")).sort((V,ae)=>Wa(V)-Wa(ae));for(let V of D)this.writeDraw(V,r,d,f,b,m,p.get(V.layerId),u?.get(V.layerId)??1);this.flushDraws(D),q.length>4&&typeof this.device.createRenderBundleEncoder=="function"&&(te=this.renderBundle(q,s.layerId)),P?this.drawStateCache=null:this.drawStateCache={version:this.version,panelLayer:s.layerId,showBoard:o,showComponents:c,hidePaste:C,ghosting:_,componentOpacity:d,boardOpacity:f,isolateNet:b,visibleLayers:i,visibleLayersSize:i?.size??-1,visibleTileIds:g,xrayParts:w,layerOffsetsVersion:this.layerOffsetsVersion,indirect:I,shaderFeatureKey:this.shaderFeatureKey,sampleCount:this.activeSampleCount||this.sampleCount,visibleEntries:D,ghostEntries:$,opaqueEntries:q,blendedEntries:Q,opaqueBundle:te}}te?e.executeBundles([te]):this.drawEntries(e,q,N,I);for(let X of D)T+=X.indexCount/3*this.countFor(X.drawClass)*(X.placementCount||1);if(E+=D.length,this.analytic&&!m&&(A={matrix:this.analyticView(s.matrix),showBoard:o,boardOpacity:f,hidePaste:C,isolateNet:b,panelLayer:s.layerId,assemblyOpacity:l?1:d,hiddenBoardLayers:this.hiddenBoardLayers,xray:y,litNets:y?this.litNets(r):null,interactive:!!x},E+=this.analytic.encodeInto(e,h,s.layerId?new Set([s.layerId]):i,!1,A),E+=this.analytic.encodeBarrels(e,h,A.matrix),E+=this.analytic.encodeArrows(e)),this.analytic&&m){let X=this.analyticFlatLayers({compareMode:m,visibleLayers:i,compareOffsets:p});X.length&&(E+=this.encodeFlatLayers(e,s.matrix,X,b,!1))}if(!m&&this.barrels&&!this.analytic?.hasBarrels()&&(s.layerId===0||i.has(s.layerId))&&(this.writeBarrelDraw(b),this.drawBarrels(e,N.barrel,I,R),T+=this.barrels.indexCount/3*this.countFor(2),E+=1),I&&!m&&(this.drawBox(e,N.box),T+=12*this.countFor(3),E+=1),A&&(E+=this.analytic.encodeGhostBarrels(e),E+=this.analytic.encodeBlended(e,h,s.layerId?new Set([s.layerId]):i,A)),this.drawBlended(e,Q,N,I),$.length)for(let X of $)e.setPipeline(this.ghostPipeline(N,!!X.placementCount)),this.drawEntry(e,X,I);if(y&&A&&(E+=this.analytic.encodeNetOnTop(e,h,s.layerId?new Set([s.layerId]):i,A)),this.meshOverlay?.shown&&!m){let X=this.meshOverlay.encode(e,this.analyticView(s.matrix),h,s.layerId?new Set([s.layerId]):i);T+=X.triangles,E+=X.draws}return{triangles:T,draws:E}}colorAttachment(e,s=!0,r=!0,a=this.colorTargetView||this.colorTarget?.createView()){let n={view:e,clearValue:{r:.91,g:.93,b:.94,a:1},loadOp:s?"clear":"load",storeOp:"store"};return(this.activeSampleCount||this.sampleCount)===1?n:{...n,view:a,resolveTarget:e,storeOp:r?"discard":"store"}}insetColorView(e,s){if(this.sampleCount!==1){if(this.insetColor?.width!==e||this.insetColor?.height!==s){this.insetColor?.texture.destroy();let r=this.device.createTexture({label:"inset-msaa",size:[e,s],format:this.format,sampleCount:this.sampleCount,usage:GPUTextureUsage.RENDER_ATTACHMENT});this.insetColor={texture:r,view:r.createView(),width:e,height:s}}return this.insetColor.view}}depthAttachment(e=!1){let a={view:e||(this.activeSampleCount||this.sampleCount)===1?this.pickDepthView||this.pickDepth?.createView()||this.depthView||this.depth.createView():this.depthView||this.depth.createView(),depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard"};return this.stencil&&Object.assign(a,{stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"}),a}drawEntries(e,s,r,a){let n=null;for(let i of s){let o=i.placementCount?this.componentPipelines(r).main:i.stencilMark?r.mark:r.main;o!==n&&(e.setPipeline(o),n=o),this.drawEntry(e,i,a)}}drawBlended(e,s,r,a){for(let n of s)if(n.boardRole==="soldermask"&&n.kind==="board")e.setPipeline(r.mask),this.drawEntry(e,n,a),r.maskCovered&&(e.setPipeline(r.maskCovered),this.drawEntry(e,n,a));else{let i=n.translucent?r.translucent??r.blend:r.blend;e.setPipeline(n.placementCount?this.componentPipelines(r).blend:i),this.drawEntry(e,n,a)}}setPlaceholdersVisible(e){this.showPlaceholders=!!e,this.invalidate()}setHiddenBoardLayers(e){this.hiddenBoardLayers=new Set(e||[]),this.invalidate()}visible(e,s,r,a,n,i,o=!1,c=null){return e.placeholder&&!this.showPlaceholders?!1:o?e.kind==="copper"&&r.has(e.layerId):e.kind==="copper"&&this.analytic?.coversLayer(e.layerId)||e.kind==="board"&&this.analytic?.coversRole(e.boardRole)||e.kind==="board"&&e.boardRole==="pad"||e.kind==="copper"&&c&&!c.has(e.tileId)||e.innerCopper&&this.innerCopperMode==="none"?!1:e.boardRole==="paste"?s===0&&r.has(e.layerId):e.kind==="board"?s===0&&a:e.kind==="component"?s===0&&n&&i>.001:s?e.layerId===s:r.has(e.layerId)}writeGlobals(e,s,r,a,n=0){let i=this.globalScratch,o=this.globalScratchF32;o.fill(0),o.set(e,0);let c=this.globalScratchView;if(c.setUint32(64,s||0,!0),c.setUint32(68,r||0,!0),c.setFloat32(72,a,!0),c.setFloat32(76,s||this.netHighlightActive?1:0,!0),c.setUint32(80,n||0,!0),c.setUint32(84,this.selectedOccurrence>=0?this.selectedOccurrence+1+this.occurrenceBase:0,!0),c.setUint32(88,this.occurrenceBase,!0),c.setUint32(92,this.emphasisStride,!0),o.set(go,24),this.device.queue.writeBuffer(this.globalBuffer,0,i),this.analyticGlobalBuffer&&this.analytic){let l=this.occurrenceMatrices.length===1?this.occurrenceMatrices[0]:null;o.set(this.analyticView(e),0),o.set(l?fv(l):go,24),this.device.queue.writeBuffer(this.analyticGlobalBuffer,0,i)}}writeDraw(e,s,r,a=1,n=!1,i=!1,o=null,c=1){let l=e.drawSlot*Ns,d=this.drawStaging;d.fill(0,l,l+Ns);let f=e.color||e.material.baseColor;d[l]=f[0],d[l+1]=f[1],d[l+2]=f[2],d[l+3]=f.length>3?f[3]:1,d[l+4]=e.material.metallic||0,d[l+5]=e.material.roughness??.72,d[l+6]=e.opacityScale!=null?r:0,d[l+7]=Ev[e.drawClass]??1;let b=Nv(e);d[l+8]=o?.[0]||0,d[l+9]=o?.[1]||0,d[l+10]=(i?-(e.baseZ||0):e.layerOffset||0)+b,d[l+11]=e.kind==="copper"||e.boardRole==="paste"?Number(e.layerId||0)+1:0;let m=Number.isFinite(f?.[3])?f[3]:1,p=e.kind==="component"?r*(e.opacityScale??1):e.kind==="board"&&e.boardRole!=="paste"?a*Rv(e,m):c,u=e.kind==="copper"?1:e.kind==="component"?2:0,g=n?1:e.innerCopper&&this.innerCopperMode==="lit"?2:0;if(d[l+12]=u,d[l+13]=p,d[l+14]=g,d[l+15]=i?1:0,e.placementCount){let w=this.drawStagingU32;w[l+16]=e.placementBase,w[l+17]=e.placementCount}let h=e.quantMin,y=e.quantSize;d[l+20]=h[0],d[l+21]=h[1],d[l+22]=h[2],d[l+24]=y[0],d[l+25]=y[1],d[l+26]=y[2]}writeBarrelDraw(e=!1){let s=this.barrelDrawScratch;s.fill(0),s.set(this.barrelColor,0),s.set([.75,.32,0,0],4),s.set([1,1,e?1:0,0],12),this.device.queue.writeBuffer(this.barrels.drawBuffer,0,s)}renderBundle(e,s){let r=this.activeSampleCount||this.sampleCount,{pipelines:a,indirect:n}=this.drawSet(r),{vertex:i,index:o}=this.arenas(),c=`${s}:${n?"indirect":"single"}:${this.shaderFeatureKey}:s${r}:${i.generation}.${o.generation}:${e.map(b=>b.id).join(",")}`,l=this.bundleCache.get(c);if(l)return l;let d=this.device.createRenderBundleEncoder({colorFormats:[this.format],depthStencilFormat:this.depthFormat,sampleCount:r});this.drawEntries(d,e,a,n);let f=d.finish();return this.bundleCache.set(c,f),this.bundleCache.size>32&&this.bundleCache.delete(this.bundleCache.keys().next().value),f}pick(e,s,r,a){let n=this.pickSerial.then(()=>this.performPick(e,s,r,a));return this.pickSerial=n.catch(()=>0),n}async performPick(e,s,r,a){this.resize();let n=Math.max(0,Math.min(this.canvas.width-1,Math.floor(s))),i=Math.max(0,Math.min(this.canvas.height-1,Math.floor(r)));this.uploadLayerOffsetsIfChanged(a.layerOffsets);let o=this.device.createCommandEncoder(),c=o.beginRenderPass({colorAttachments:[{view:this.pickTextureView||this.pickTexture.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:this.depthAttachment(!0)}),l=Xa(e.viewport,this.canvas.width,this.canvas.height);return c.setViewport(l.x,l.y,l.width,l.height,0,1),c.setScissorRect(n,i,1,1),this.analytic&&(this.analytic.viewport=l),this.encodePick(c,e,a),c.end(),this.readPick(o,n,i)}encodePick(e,s,r){if(this.relief?.ready&&!r.compareMode)return;this.writeGlobals(s.matrix,r.activeNetId,s.layerId,performance.now()/1e3,r.selectedFeatureId);let{pipelines:a,indirect:n,barrelInstances:i}=this.drawSet();e.setPipeline(a.pick);let o=[];for(let c of this.entries)this.visible(c,s.layerId,r.visibleLayers,r.showBoard,r.showComponents,r.componentOpacity,r.compareMode,r.visibleTileIds)&&(c.kind==="board"&&(this.identityOnly||c.boardRole!=="substrate")||(this.writeDraw(c,r.activeNetId,r.componentOpacity,r.boardOpacity,r.isolateNet,r.compareMode,r.compareOffsets?.get(c.layerId)),o.push(c)));this.flushDraws(o),this.drawStateCache=null;for(let c of o)e.setPipeline(c.placementCount?this.componentPipelines(a).pick:a.pick),this.drawEntry(e,c,n);if(!r.compareMode&&this.barrels&&!this.analytic?.hasBarrels()&&(this.writeBarrelDraw(r.isolateNet),this.drawBarrels(e,a.barrelPick,n,i)),n&&!r.compareMode&&this.drawBox(e,a.boxPick),this.analytic&&!r.compareMode){let c=s.layerId?new Set([s.layerId]):r.visibleLayers;this.analytic.encodeInto(e,r.layerOffsets,c,!0,{matrix:this.analyticView(s.matrix),panelLayer:s.layerId,isolateNet:r.isolateNet,showBoard:r.showBoard}),this.analytic.encodeBarrels(e,r.layerOffsets,this.analyticView(s.matrix),!0)}if(this.analytic&&r.compareMode){let c=this.analyticFlatLayers(r);c.length&&this.encodeFlatLayers(e,s.matrix,c,r.isolateNet,!0)}}async readPick(e,s,r,a=this){let n=this.device.createBuffer({label:"pick-readback",size:256,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});e.copyTextureToBuffer({texture:this.pickTexture,origin:{x:s,y:r}},{buffer:n,bytesPerRow:256},{width:1,height:1}),this.device.queue.submit([e.finish()]);try{await n.mapAsync(GPUMapMode.READ);let i=new DataView(n.getMappedRange()),o=i.getUint32(0,!0),c=i.getUint32(4,!0);if(n.unmap(),a.analytic&&o&2147483648&&c)return{kind:"analytic",occurrenceIndex:-1,featureId:0,operationIndex:c-1,occurrenceKey:null};let l=Qd(o,c);return{...l,occurrenceKey:l.occurrenceIndex>=0?a.occurrenceKeys[l.occurrenceIndex]??null:null}}finally{n.mapState==="mapped"&&n.unmap(),n.destroy()}}},Ev=Object.freeze({0:1,1:0,5:2});function Tv(t){let e=[1/0,1/0,1/0],s=[-1/0,-1/0,-1/0];for(let r=0;r<t.length;r+=3)for(let a=0;a<3;a+=1){let n=t[r+a];n<e[a]&&(e[a]=n),n>s[a]&&(s[a]=n)}return Number.isFinite(e[0])?{min:e,size:e.map((r,a)=>s[a]>r?s[a]-r:1)}:{min:[0,0,0],size:[1,1,1]}}function Av(t,e,s,r,a){for(let n=0;n<3;n+=1){let i=(s[r+n]-a.min[n])/a.size[n];t[e+n]=Math.max(0,Math.min(65535,Math.round(i*65535)))}t[e+3]=0}function _v(t,e,s,r){for(let a=0;a<3;a+=1){let n=Number(s[r+a])||0;t[e+a]=Math.max(-127,Math.min(127,Math.round(n*127)))}t[e+3]=0}function Iv(t,e){if(e<=65536){let s=new Uint16Array(t.length+(t.length&1));return s.set(t),{indices:s,format:"uint16"}}return{indices:t instanceof Uint32Array?t:new Uint32Array(t),format:"uint32"}}function Xu(t,e){return t*mo+(t<=65536?(e+(e&1))*2:e*4)}function vu(t,e){return t.kind==="component"||t.innerCopper&&e?1:t.kind==="board"&&(t.boardRole==="substrate"||t.boardRole==="soldermask")?5:0}function Wa(t){return t.translucent?3:t.kind!=="board"?0:t.boardRole==="soldermask"?1:t.boardRole==="silkscreen"?2:0}function Rv(t,e){return t.kind!=="board"||t.boardRole==="substrate"?1:t.boardRole==="soldermask"?Math.min(e,.72):t.boardRole==="silkscreen"?Math.min(e,.92):e}function Nv(t){if(t.kind!=="board"||t.boardRole!=="soldermask"&&t.boardRole!=="silkscreen")return 0;let e=t.bounds,r=(e?(e[2]+e[5])*.5:0)<0?-1:1,a=t.boardRole==="silkscreen"?35e-6:18e-6;return r*a}function Xa(t,e,s){let r=Math.max(0,Math.min(e-1,Math.floor(t.x))),a=Math.max(0,Math.min(s-1,Math.floor(t.y)));return{x:r,y:a,width:Math.max(1,Math.min(e-r,Math.floor(t.width))),height:Math.max(1,Math.min(s-a,Math.floor(t.height)))}}var Cv=28;function Bv(t,e){return t[0]<=e[3]&&e[0]<=t[3]&&t[1]<=e[4]&&e[1]<=t[4]&&t[2]<=e[5]&&e[2]<=t[5]}function Ov(t,e){let s=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let r of[e[0],e[3]])for(let a of[e[1],e[4]])for(let n of[e[2],e[5]])for(let i=0;i<3;i+=1){let o=t[i*4]*r+t[i*4+1]*a+t[i*4+2]*n+t[i*4+3];s[i]=Math.min(s[i],o),s[i+3]=Math.max(s[i+3],o)}return s}function Pv(t,e,s,r=0){let[a,n,i,o]=[1/0,1/0,-1/0,-1/0];for(let b of[t[0],t[3]])for(let m of[t[1],t[4]])for(let p of[t[2],t[5]]){let u=e[3]*b+e[7]*m+e[11]*p+e[15];if(!(u>1e-9))return s;let g=s.x+((e[0]*b+e[4]*m+e[8]*p+e[12])/u+1)*.5*s.width,h=s.y+(1-(e[1]*b+e[5]*m+e[9]*p+e[13])/u)*.5*s.height;a=Math.min(a,g),i=Math.max(i,g),n=Math.min(n,h),o=Math.max(o,h)}let c=Math.max(s.x,Math.floor(a-r)),l=Math.max(s.y,Math.floor(n-r)),d=Math.min(s.x+s.width,Math.ceil(i+r)),f=Math.min(s.y+s.height,Math.ceil(o+r));return d<=c||f<=l?null:{x:c,y:l,width:d-c,height:f-l}}function $u(t){return t*12+2}function Yu(t){let e=[],s=0,r=0,a=0;for(let m=0;m<t.length;m+=1){let p=Math.floor(t[m].samplesMm.length/3);p<2||(e.push(m),s+=p,r+=$u(p),a+=(p-1)*12*6+72)}let n=new Float32Array(Math.max(s,1)*4),i=new ArrayBuffer(Math.max(e.length,1)*32),o=new Uint32Array(i),c=new Float32Array(i),l=new Uint32Array(Math.max(a,3)),d=0,f=0,b=0;return e.forEach((m,p)=>{let u=t[m],g=Math.floor(u.samplesMm.length/3);for(let w=0;w<g;w+=1)n[(d+w)*4]=u.samplesMm[w*3]*.001,n[(d+w)*4+1]=u.samplesMm[w*3+1]*.001,n[(d+w)*4+2]=u.samplesMm[w*3+2]*.001;o[p*8]=d,o[p*8+1]=g,o[p*8+2]=f,o[p*8+3]=p,c[p*8+4]=u.radiusMm*.001;let h=(w,v)=>f+w*12+v%12;for(let w=0;w+1<g;w+=1)for(let v=0;v<12;v+=1)l.set([h(w,v),h(w+1,v),h(w+1,v+1),h(w,v),h(w+1,v+1),h(w,v+1)],b),b+=6;let y=f+g*12;for(let w=0;w<12;w+=1)l.set([y,h(0,w+1),h(0,w)],b),l.set([y+1,h(g-1,w),h(g-1,w+1)],b+3),b+=6;d+=g,f+=$u(g)}),{samples:n,segments:o,indices:l,kept:e,sampleCount:s,vertexCount:r,indexCount:a}}var Lv=`
struct Segment { start: u32, count: u32, vertexStart: u32, color: u32, radius: f32, p0: u32, p1: u32, p2: u32 };
struct Vertex { position: vec4f, normal: vec4f };
`,jv=`${Lv}
const RING: u32 = ${12}u;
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
  frames[s.start] = vec4f(r, 0.0);
  for (var i = 0u; i + 1u < s.count; i++) {
    let v1 = point(s, i + 1u) - point(s, i);
    let c1 = dot(v1, v1);
    if (c1 >= 1e-24) {
      let rL = r - (2.0 / c1) * dot(v1, r) * v1;
      let tL = tangent(s, i) - (2.0 / c1) * dot(v1, tangent(s, i)) * v1;
      let v2 = tangent(s, i + 1u) - tL;
      let c2 = dot(v2, v2);
      r = safeNormalize(select(rL - (2.0 / c2) * dot(v2, rL) * v2, rL, c2 < 1e-24));
    }
    frames[s.start + i + 1u] = vec4f(r, 0.0);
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
  if (local < ringVertices) {
    let i = local / RING;
    let angle = TAU * f32(local % RING) / f32(RING);
    let t = tangent(s, i);
    let r = frames[s.start + i].xyz;
    normal = cos(angle) * r + sin(angle) * cross(t, r);
    position = point(s, i) + s.radius * normal;
  } else if (local == ringVertices) {
    normal = -tangent(s, 0u);
    position = point(s, 0u);
  } else {
    normal = tangent(s, s.count - 1u);
    position = point(s, s.count - 1u);
  }
  vertices[id.x] = Vertex(vec4f(position, bitcast<f32>(s.color)), vec4f(normal, 0.0));
}
`,Dv=`
struct Globals { viewProjection: mat4x4f, light: vec4f, time: vec4f };
@group(0) @binding(0) var<uniform> globals: Globals;
@group(0) @binding(1) var<storage, read> colors: array<vec4f>; // rgb, alpha

struct Out {
  @builtin(position) position: vec4f,
  @location(0) normal: vec3f,
  @location(1) @interpolate(flat) color: u32,
};
@vertex fn vs(@location(0) position: vec4f, @location(1) normal: vec4f) -> Out {
  var out: Out;
  out.position = globals.viewProjection * vec4f(position.xyz, 1.0);
  out.normal = normal.xyz;
  out.color = bitcast<u32>(position.w);
  return out;
}
@fragment fn fs(input: Out) -> @location(0) vec4f {
  let entry = colors[input.color];
  let n = normalize(input.normal);
  let diffuse = max(dot(n, normalize(globals.light.xyz)), 0.0);
  let hemi = mix(0.35, 0.7, n.z * 0.5 + 0.5);
  let lit = entry.rgb * (hemi + 0.6 * diffuse);
  return vec4f(lit, entry.a);
}
`,Ju=96,en=class{constructor(e){this.host=e,this.device=e.device,this.counts={segments:0,samples:0,vertices:0,indices:0},this.dirty=!1,this.kept=[];let s=this.device,r=s.createShaderModule({label:"harness-tubes-compute",code:jv});this.computeLayout=s.createBindGroupLayout({label:"harness-tubes-compute",entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:"read-only-storage"}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:"read-only-storage"}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:"storage"}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:"storage"}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:"uniform"}}]});let a=s.createPipelineLayout({bindGroupLayouts:[this.computeLayout]});this.framesPipeline=s.createComputePipeline({layout:a,compute:{module:r,entryPoint:"framesMain"}}),this.ringsPipeline=s.createComputePipeline({layout:a,compute:{module:r,entryPoint:"ringsMain"}});let n=s.createShaderModule({label:"harness-tubes-draw",code:Dv});this.drawLayout=s.createBindGroupLayout({label:"harness-tubes-draw",entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}}]}),this.drawPipeline=s.createRenderPipeline({label:"harness-tubes",layout:s.createPipelineLayout({bindGroupLayouts:[this.drawLayout]}),vertex:{module:n,entryPoint:"vs",buffers:[{arrayStride:32,attributes:[{shaderLocation:0,offset:0,format:"float32x4"},{shaderLocation:1,offset:16,format:"float32x4"}]}]},fragment:{module:n,entryPoint:"fs",targets:[{format:e.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"}}}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:e.depthStencilState(),multisample:{count:e.sampleCount}}),this.globals=s.createBuffer({label:"harness-tubes-globals",size:Ju,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.countBuffer=s.createBuffer({label:"harness-tubes-counts",size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.buffers={},this.capacity={samples:0,segments:0,vertices:0,indices:0},this.globalScratch=new Float32Array(Ju/4)}ensure(e,s,r){let a=this.buffers[e];return a&&a.size>=s?!1:(a?.destroy(),this.buffers[e]=this.device.createBuffer({label:`harness-tubes-${e}`,size:Math.max(256,Math.ceil(s*1.5/4)*4),usage:r}),!0)}setTubes(e,s){let r=Yu(e);if(this.kept=r.kept.map(o=>e[o]),this.counts={segments:r.kept.length,samples:r.sampleCount,vertices:r.vertexCount,indices:r.indexCount},!this.counts.segments){this.dirty=!1;return}let a=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,n=!1;n=this.ensure("samples",r.samples.byteLength,a)||n,n=this.ensure("segments",r.segments.byteLength,a)||n,n=this.ensure("frames",r.samples.byteLength,GPUBufferUsage.STORAGE)||n,n=this.ensure("vertices",this.counts.vertices*32,GPUBufferUsage.STORAGE|GPUBufferUsage.VERTEX)||n,this.ensure("indices",r.indices.byteLength,GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST);let i=this.device.queue;i.writeBuffer(this.buffers.samples,0,r.samples),i.writeBuffer(this.buffers.segments,0,r.segments),i.writeBuffer(this.buffers.indices,0,r.indices),i.writeBuffer(this.countBuffer,0,new Uint32Array([this.counts.segments,this.counts.samples,this.counts.vertices,0])),(n||!this.computeGroup)&&(this.computeGroup=this.device.createBindGroup({layout:this.computeLayout,entries:["samples","segments","frames","vertices"].map((o,c)=>({binding:c,resource:{buffer:this.buffers[o]}})).concat([{binding:4,resource:{buffer:this.countBuffer}}])})),this.setColors(s),this.dirty=!0}setColors(e){if(!this.counts.segments)return;let s=new Float32Array(this.counts.segments*4);this.kept.forEach((r,a)=>s.set(e(r),a*4)),(this.ensure("colors",s.byteLength,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST)||!this.drawGroup||this.drawGroupColors!==this.buffers.colors)&&(this.drawGroup=this.device.createBindGroup({layout:this.drawLayout,entries:[{binding:0,resource:{buffer:this.globals}},{binding:1,resource:{buffer:this.buffers.colors}}]}),this.drawGroupColors=this.buffers.colors),this.device.queue.writeBuffer(this.buffers.colors,0,s)}encodeCompute(e){if(!this.dirty||!this.counts.segments)return;let s=e.beginComputePass({label:"harness-tubes"});s.setBindGroup(0,this.computeGroup),s.setPipeline(this.framesPipeline),s.dispatchWorkgroups(Math.ceil(this.counts.segments/64)),s.setPipeline(this.ringsPipeline),s.dispatchWorkgroups(Math.ceil(this.counts.vertices/64)),s.end(),this.dirty=!1}draw(e,s,r=0){if(!this.counts.segments)return 0;let a=this.globalScratch;return a.fill(0),a.set(s,0),a.set([.35,-.45,.82,0],16),a[20]=r,this.device.queue.writeBuffer(this.globals,0,a),e.setPipeline(this.drawPipeline),e.setBindGroup(0,this.drawGroup),e.setVertexBuffer(0,this.buffers.vertices),e.setIndexBuffer(this.buffers.indices,"uint32"),e.drawIndexed(this.counts.indices),this.counts.indices/3}gpuMemoryBytes(){return Object.values(this.buffers).reduce((e,s)=>e+s.size,0)}dispose(){for(let e of Object.values(this.buffers))e.destroy();this.globals.destroy(),this.countBuffer.destroy(),this.buffers={}}};var Uv=[0,0,0,1,1,1],tn=class t{static async create(e){return new t(await is.create(e))}constructor(e){this.host=e,this.canvas=e.canvas,this.device=e.device,e.alwaysInstanced=!0,e.setOccurrences([]),this.assets=new Map,this.order=[],this.frameStats={triangles:0,draws:0},this.lodThresholds={...ns},this.tubes=null,this.tubeVersion=0}setTubes(e,s){!e.length&&!this.tubes||(this.tubes??=new en(this.host),this.tubes.setTubes(e,s),this.tubeVersion+=1)}setTubeColors(e){this.tubes?.setColors(e),this.tubeVersion+=1}asset(e){let s=this.assets.get(e);return s||(s=new is(this.canvas,this.device,{shareFrom:this.host}),s.setLodThresholds(this.lodThresholds),this.assets.set(e,s)),s}standIn(e,s){let r=this.asset(e);return r.standIn||(r.standIn=!0,r.setBoardBounds(Uv),r.setLodOverride(eu)),r.boxColor=[...s],r}removeAsset(e){let s=this.assets.get(e);s&&(s.dispose(),this.assets.delete(e))}get renderers(){return this.order.map(e=>this.assets.get(e)).filter(Boolean)}setOccurrences(e){this.order=[...e.keys()].filter(r=>this.assets.has(r));for(let[r,a]of this.assets)e.has(r)||a.setOccurrences([]);for(let r of this.order)this.assets.get(r).setOccurrences(e.get(r));let s=0;for(let r of this.renderers)r.occurrenceBase=s,s+=r.occurrenceCount;this.occurrenceCount=s}locate(e){for(let s of this.renderers){let r=e-s.occurrenceBase;if(r>=0&&r<s.occurrenceCount)return{renderer:s,local:r}}return null}keyOf(e){let s=this.locate(e);return s?s.renderer.occurrenceKeys[s.local]??null:null}setSelectedOccurrence(e){let s=e>=0?this.locate(e):null;for(let r of this.renderers)r.selectedOccurrence=!r.standIn&&s?.renderer===r?s.local:-1}resize(){this.host.resize()}render(e,s,{interactive:r=!1}={}){let a=this.host;a.resize();let n=this.renderers.filter(g=>g.occurrenceCount>0),i=new Map(n.map(g=>[g,{...s(g),interactive:!!r}])),o=Eo(e.viewport,this.canvas);for(let[g,h]of i)Qu(g,h),g.analytic&&(g.analytic.viewport=o);let c=!!(r&&a.sampleCount>1&&!this.tubes?.counts.segments&&(a.pickDepthView||a.pickDepth)&&n.every(g=>!g.meshOverlay?.shown&&!g.relief?.ready&&!g.analytic?.arrows)),l=a.activeSampleCount,d=n.map(g=>g.activeSampleCount),f=c?1:a.sampleCount;a.activeSampleCount=f;for(let g of n)g.activeSampleCount=f;let b=this.device.createCommandEncoder(),m=n.filter(g=>g.encodeCull(b,e));this.tubes?.encodeCompute(b);let p=0,u=0;try{let g=b.beginRenderPass({colorAttachments:[a.colorAttachment(a.context.getCurrentTexture().createView())],depthStencilAttachment:a.depthAttachment()});Zu(g,e.viewport,this.canvas);for(let h of n){let y=h.encodeDraws(g,e,i.get(h));p+=y.triangles,u+=y.draws}this.tubes?.counts.segments&&(p+=this.tubes.draw(g,e.matrix,performance.now()/1e3),u+=1),g.end()}finally{a.activeSampleCount=l;for(let g=0;g<n.length;g+=1)n[g].activeSampleCount=d[g]}this.device.queue.submit([b.finish()]);for(let g of m)g.readCullCounts();this.frameStats={triangles:Math.round(p),draws:u}}pick(e,s,r,a){let n=this.host.pickSerial.then(()=>this.performPick(e,s,r,a));return this.host.pickSerial=n.catch(()=>0),n}async performPick(e,s,r,a){let n=this.host;n.resize();let i=Math.max(0,Math.min(this.canvas.width-1,Math.floor(s))),o=Math.max(0,Math.min(this.canvas.height-1,Math.floor(r)));for(let c of this.renderers){if(c.occurrenceCount===0)continue;let l=a(c);Qu(c,l),c.analytic&&(c.analytic.viewport=Eo(e.viewport,this.canvas));let d=this.device.createCommandEncoder(),f=d.beginRenderPass({colorAttachments:[{view:n.pickTexture.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:n.depthAttachment(!0)});Zu(f,e.viewport,this.canvas),c.encodePick(f,e,l),f.end();let b=await n.readPick(d,i,o,c);if(b.kind==="analytic"||b.occurrenceIndex>=0){let m=b.occurrenceIndex-c.occurrenceBase;return{...b,occurrenceKey:m>=0?c.occurrenceKeys[m]??null:c.occurrenceKeys[0]??null,renderer:c,standIn:!!c.standIn}}}return{occurrenceIndex:-1,occurrenceKey:null,featureId:0,kind:"empty",renderer:null,standIn:!1}}gpuMemoryBytes(){let e=0;for(let s of this.renderers)e+=s.gpuMemoryBytes();return e+=this.tubes?.gpuMemoryBytes()||0,e+=this.host.arenaSlackBytes(),e-Math.max(0,this.renderers.length-1)*this.canvas.width*this.canvas.height*12}gpuMemoryBreakdown(){let e={};for(let[s,r]of this.assets){let a=r.gpuMemoryBreakdown();delete a.targets,e[s]=a}return{assets:e,targets:this.canvas.width*this.canvas.height*12,arena:this.host.arenaStats()}}setLodThresholds(e){this.lodThresholds=La({...this.lodThresholds,...e});for(let s of this.assets.values())s.setLodThresholds(this.lodThresholds);return{...this.lodThresholds}}cullCounts(){let e={full:0,board:0,body:0,box:0,culled:0};for(let s of this.renderers)if(s.occurrenceCount)for(let r of Object.keys(e))e[r]+=s.cullCounts[r]||0;return e}dispose(){this.tubes?.dispose(),this.tubes=null;for(let e of[...this.assets.keys()])this.removeAsset(e);this.host.dispose(),this.host.context?.unconfigure?.(),this.device.destroy?.()}};function Qu(t,e){e?.layerOffsets&&t.device.queue.writeBuffer(t.layerOffsetBuffer,0,e.layerOffsets)}function Eo(t,e){let s=Math.max(0,Math.min(e.width-1,Math.floor(t.x))),r=Math.max(0,Math.min(e.height-1,Math.floor(t.y))),a=Math.max(1,Math.min(e.width-s,Math.floor(t.width))),n=Math.max(1,Math.min(e.height-r,Math.floor(t.height)));return{x:s,y:r,width:a,height:n}}function Zu(t,e,s){let r=Eo(e,s);t.setViewport(r.x,r.y,r.width,r.height,0,1),t.setScissorRect(r.x,r.y,r.width,r.height)}var zv=`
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
}`,Gv=`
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
}`,Kv=`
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
}`,Vv=`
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
}`,Hv=`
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
}`,qv=`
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
}`,Wv=`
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
}`,Xv=6.2,$v=4.6,Yv=3.8,rn=4*1024*1024,Jv=Math.floor(rn/6),ef=Jv*6,sn=512*1024,tf=512*1024,sf=96,Qv=96,Zv=18,rf=96*1024*1024,ex=2,on=class t{static async create(e,s){if(!navigator.gpu)throw new Error("WebGPU is unavailable in this browser");let r=await navigator.gpu.requestAdapter({powerPreference:"high-performance"});if(!r)throw new Error("No WebGPU adapter is available");let a=await r.requestDevice(),n=await fetch(s,{cache:"default"});if(!n.ok)throw new Error(`Failed to load schematic manifest: ${n.status}`);let i=await n.json();if(!["prism.schematic_world_a0","prism.schematic_vector_a0"].includes(i.schema))throw new Error(`Unsupported schematic scene schema: ${i.schema}`);let o=i.featureTable||i.features,c=await fetch(new URL(o,s),{cache:"default"});if(!c.ok)throw new Error(`Failed to load schematic features: ${c.status}`);let l=sx(await c.json());return new t(e,a,s,i,l)}constructor(e,s,r,a,n){this.canvas=e,this.device=s,this.manifestUrl=r,this.manifest=a,this.isNativeScene=a.schema==="prism.schematic_vector_a0",this.pages=a.pages||[],this.featuresByPage=n,this.featuresById=new Map;for(let m of Object.values(n))for(let p of m)this.featuresById.set(Number(p.id),p);this.context=e.getContext("webgpu"),this.format=navigator.gpu.getPreferredCanvasFormat(),this.context.configure({device:s,format:this.format,alphaMode:"opaque"}),this.flowCanvas=null,this.flowContext=null,this.globalBuffer=s.createBuffer({size:48,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.bindGroupLayout=s.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.FRAGMENT,sampler:{type:"filtering"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"float"}}]});let i=s.createShaderModule({code:zv});this.pagePipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.bindGroupLayout]}),vertex:{module:i,entryPoint:"vs"},fragment:{module:i,entryPoint:"fs",targets:[{format:this.format}]},primitive:{topology:"triangle-list"}}),this.edgeLayout=s.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}}]});let o=s.createShaderModule({code:Gv});this.edgePipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:o,entryPoint:"vs",buffers:[{arrayStride:8,attributes:[{shaderLocation:0,offset:0,format:"float32x2"}]}]},fragment:{module:o,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"line-list"}}),this.edgeBindGroup=s.createBindGroup({layout:this.edgeLayout,entries:[{binding:0,resource:{buffer:this.globalBuffer}}]});let c=s.createShaderModule({code:Kv});this.highlightPipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:c,entryPoint:"vs",buffers:[{arrayStride:8,attributes:[{shaderLocation:0,offset:0,format:"float32x2"}]}]},fragment:{module:c,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"line-list"}}),this.highlightBufferSize=4*1024*1024,this.highlightBuffer=s.createBuffer({size:this.highlightBufferSize,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});let l=s.createShaderModule({code:Vv});this.netFlowPipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:l,entryPoint:"vs",buffers:[{arrayStride:16,attributes:[{shaderLocation:0,offset:0,format:"float32x2"},{shaderLocation:1,offset:8,format:"float32x2"}]}]},fragment:{module:l,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"triangle-list"}}),this.netFlowBuffer=s.createBuffer({size:tf*4,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.globalUniformScratch=new Float32Array(12),this.pageUniformScratch=new Float32Array(8),this.imageUniformScratch=new Float32Array(8),this.vectorScratch=new Float32Array(rn),this.highlightScratch=new Float32Array(this.highlightBufferSize/4),this.netFlowScratch=new Float32Array(tf),this.netTrackingCache=null,this.selectedIntrasheetLinkIndex=-1,this.truncatedHighlightCount=0,this.truncatedVectorCount=0,this.frameSerial=0,this.querySerial=0;let d=s.createShaderModule({code:Hv});this.vectorPipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:d,entryPoint:"vs",buffers:[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:"float32x2"},{shaderLocation:1,offset:8,format:"float32x4"}]}]},fragment:{module:d,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"triangle-list"}}),this.vectorBuffer=s.createBuffer({size:rn*4,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.vectorBuffers=[this.vectorBuffer];let f=s.createShaderModule({code:qv});this.imagePipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.bindGroupLayout]}),vertex:{module:f,entryPoint:"vs"},fragment:{module:f,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"triangle-list"}});let b=s.createShaderModule({code:Wv});this.pickPipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:b,entryPoint:"vs",buffers:[{arrayStride:12,attributes:[{shaderLocation:0,offset:0,format:"float32x2"},{shaderLocation:1,offset:8,format:"uint32"}]}]},fragment:{module:b,entryPoint:"fs",targets:[{format:"r32uint"}]},primitive:{topology:"triangle-list"}}),this.pickVertexBuffer=s.createBuffer({size:sn*12,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.pickReadBuffer=s.createBuffer({size:256,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),this.pickTexture=null,this.pickTextureSize=[0,0],this.pickPending=!1,this.vectorChunks=new Map,this.failedVectorChunks=new Map,this.nativeDetailState=new Map,this.domDetailPageIds=new Set,this.nativeDetailThresholds=new Map,this.residentVectorBytes=0,this.sampler=s.createSampler({magFilter:"linear",minFilter:"linear",mipmapFilter:"linear"}),this.placeholder=this.createSolidTexture([245,247,249,255]),this.pageResources=new Map,this.imageResources=new Map,this.loading=new Map,this.selectedPageId="",this.selectedFeatureId=0,this.activeNetUid="",this.showHierarchy=!0,this.downloadedBytes=0,this.world=a.worldBoundsMm,this.center=[(this.world.minX+this.world.maxX)/2,(this.world.minY+this.world.maxY)/2],this.scale=Math.max((this.world.maxX-this.world.minX)/900,(this.world.maxY-this.world.minY)/650,.1)*1.16,this.edgeBuffer=this.createEdgeBuffer();for(let m of this.pages)this.createPageResource(m)}createSolidTexture(e){let s=this.device.createTexture({size:[1,1],format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});return this.device.queue.writeTexture({texture:s},new Uint8Array(e),{bytesPerRow:4},[1,1]),s}createPageResource(e){let s=this.device.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),r={page:e,uniform:s,texture:this.placeholder,textureWidth:0,svgBlob:null,bindGroup:null};this.pageResources.set(e.id,r),this.updateBindGroup(r)}createImageResource(e){let s=this.device.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),r={path:e,uniform:s,texture:this.placeholder,loaded:!1,bindGroup:null};return this.imageResources.set(e,r),this.updateBindGroup(r),r}updateBindGroup(e){e.bindGroup=this.device.createBindGroup({layout:this.bindGroupLayout,entries:[{binding:0,resource:{buffer:this.globalBuffer}},{binding:1,resource:{buffer:e.uniform}},{binding:2,resource:this.sampler},{binding:3,resource:e.texture.createView()}]})}async loadImageTexture(e){let s=this.imageResources.get(e)||this.createImageResource(e);if(s.loaded)return s;let r=`image:${e}`;if(this.loading.has(r))return this.loading.get(r);let a=(async()=>{try{let n=await fetch(new URL(e,this.manifestUrl),{cache:"default"});if(!n.ok)throw new Error(`Failed to load schematic image ${e}: ${n.status}`);let i=await n.blob(),o=await createImageBitmap(i),c=this.device.createTexture({size:[o.width,o.height],format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});this.device.queue.copyExternalImageToTexture({source:o},{texture:c},[o.width,o.height]),o.close(),s.texture!==this.placeholder&&s.texture.destroy(),s.texture=c,s.loaded=!0,this.updateBindGroup(s)}finally{this.loading.delete(r)}return s})();return this.loading.set(r,a),a}createEdgeBuffer(){let e=new Map(this.pages.map(n=>[n.id,n])),s=[];for(let n of this.manifest.edges||[]){let i=e.get(n.source),o=e.get(n.target);!i||!o||s.push(i.worldX+i.widthMm/2,i.worldY+i.heightMm,o.worldX+o.widthMm/2,o.worldY)}let r=new Float32Array(s);if(!r.length)return null;let a=this.device.createBuffer({size:r.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});return this.device.queue.writeBuffer(a,0,r),{buffer:a,count:r.length/2}}resize(){let e=Math.min(devicePixelRatio||1,2),s=Math.max(1,Math.floor(this.canvas.clientWidth*e)),r=Math.max(1,Math.floor(this.canvas.clientHeight*e));(this.canvas.width!==s||this.canvas.height!==r)&&(this.canvas.width=s,this.canvas.height=r),this.flowCanvas&&(this.flowCanvas.width!==s||this.flowCanvas.height!==r)&&(this.flowCanvas.width=s,this.flowCanvas.height=r)}setFlowOverlayCanvas(e){e&&(this.flowCanvas=e,this.flowContext=e.getContext("webgpu"),this.flowContext.configure({device:this.device,format:this.format,alphaMode:"premultiplied"}))}writeGlobals(){let e=this.globalUniformScratch;e[0]=this.center[0],e[1]=this.center[1],e[2]=this.scale,e[3]=performance.now()*.001,e[4]=this.canvas.width,e[5]=this.canvas.height,this.device.queue.writeBuffer(this.globalBuffer,0,e)}pagePixelWidth(e){return e.widthMm/this.scale}pageSourcePixelsPerMm(e){let s=this.pagePixelWidth(e)/Math.max(1,e.sourceWidthMm||e.widthMm),r=e.heightMm/this.scale/Math.max(1,e.sourceHeightMm||e.heightMm);return Math.min(s,r)}pageNativeDetailThresholds(e){let s=this.nativeDetailThresholds.get(e.id);if(s)return s;let r=Math.max(1,e.sourceWidthMm||e.widthMm),a=Math.max(1,e.sourceHeightMm||e.heightMm),n=r*a,i=Math.max(0,e.featureCount||e.featureIds?.length||0)/Math.max(1,n),o=ve(1-i*72,.84,1.08),c=ve(Math.sqrt(Math.max(r,a)/Math.max(1,Math.min(r,a)))/1.18,.92,1.14),l=ve(Xv*o*c,5,7.4),d={enter:l,exit:ve(Math.min(l-1.2,$v*o),3.8,l-.7),prefetch:ve(Math.min(l-2,Yv*o),3,l-1)};return this.nativeDetailThresholds.set(e.id,d),d}pageWantsNativeDetail(e){if(!this.pageHasNativeDetail(e))return!1;let s=this.pageSourcePixelsPerMm(e),r=this.nativeDetailState.get(e.id)===!0,a=this.pageNativeDetailThresholds(e),n=r?a.exit:a.enter,i=s>=n;return i!==r&&this.nativeDetailState.set(e.id,i),i}pageNativeDetailReady(e){if(this.domDetailPageIds.has(e.id)||!this.pageWantsNativeDetail(e))return!1;let s=this.vectorChunks.get(e.id);return!s?.loaded||!s.segments?.length&&!s.fills?.length?!1:this.visibleNativeImagesReady(e,s)}visibleNativeImagesReady(e,s){if(!s?.images?.length)return!0;let r=this.sourceViewportBounds(e,4),a=!0;for(let n of s.images){if(!_t(n.bounds,r))continue;(this.imageResources.get(n.path)||this.createImageResource(n.path)).loaded||(a=!1,this.loadImageTexture(n.path).catch(()=>{}))}return a}visiblePages(){let e=this.canvas.width*this.scale/2,s=this.canvas.height*this.scale/2,r=this.center[0]-e,a=this.center[0]+e,n=this.center[1]-s,i=this.center[1]+s;return this.pages.filter(o=>o.worldX+o.widthMm>=r&&o.worldX<=a&&o.worldY+o.heightMm>=n&&o.worldY<=i)}worldViewportBounds(e=0){let s=this.canvas.width*this.scale/2,r=this.canvas.height*this.scale/2;return[this.center[0]-s-e,this.center[1]-r-e,this.center[0]+s+e,this.center[1]+r+e]}sourceViewportBounds(e,s=2.5){let r=this.worldViewportBounds(this.scale*8),a=(r[0]-e.worldX)/e.widthMm*e.sourceWidthMm-s,n=(r[1]-e.worldY)/e.heightMm*e.sourceHeightMm-s,i=(r[2]-e.worldX)/e.widthMm*e.sourceWidthMm+s,o=(r[3]-e.worldY)/e.heightMm*e.sourceHeightMm+s;return[Math.max(-s,Math.min(a,i)),Math.max(-s,Math.min(n,o)),Math.min(e.sourceWidthMm+s,Math.max(a,i)),Math.min(e.sourceHeightMm+s,Math.max(n,o))]}render(){this.frameSerial+=1,this.resize(),this.writeGlobals();let e=this.visiblePages(),s=this.device.createCommandEncoder(),r=s.beginRenderPass({colorAttachments:[{view:this.context.getCurrentTexture().createView(),clearValue:{r:.045,g:.055,b:.073,a:1},loadOp:"clear",storeOp:"store"}]});this.showHierarchy&&this.edgeBuffer&&(r.setPipeline(this.edgePipeline),r.setBindGroup(0,this.edgeBindGroup),r.setVertexBuffer(0,this.edgeBuffer.buffer),r.draw(this.edgeBuffer.count)),r.setPipeline(this.pagePipeline);for(let i of e){let o=this.pageResources.get(i.id),c=this.activeNetUid&&i.netUids.includes(this.activeNetUid),l=this.domDetailPageIds.has(i.id),d=!l&&this.pageNativeDetailReady(i),f=this.pageUniformScratch;f[0]=i.worldX,f[1]=i.worldY,f[2]=i.widthMm,f[3]=i.heightMm,f[4]=i.id===this.selectedPageId?1:0,f[5]=c?1:0,f[6]=this.activeNetUid?1:0,f[7]=d||l?1:0,this.device.queue.writeBuffer(o.uniform,0,f),r.setBindGroup(0,o.bindGroup),r.draw(6);let b=ve(Math.ceil(this.pagePixelWidth(i)*1.3/512)*512,512,6144);o.textureWidth<b*.82&&this.loadPageTexture(i,b).catch(()=>{})}this.scheduleVisibleVectorLoads(e),this.drawVisibleImages(r,e),this.drawVisibleVectors(r,e);let a=this.writeNetTrackingOverlay();a&&!this.flowContext&&(r.setPipeline(this.netFlowPipeline),r.setBindGroup(0,this.edgeBindGroup),r.setVertexBuffer(0,this.netFlowBuffer),r.draw(a));let n=this.writeNetHighlights(e);return n&&(r.setPipeline(this.highlightPipeline),r.setBindGroup(0,this.edgeBindGroup),r.setVertexBuffer(0,this.highlightBuffer),r.draw(n)),r.end(),this.device.queue.submit([s.finish()]),this.renderFlowOverlay(a),this.evictVectorChunks(e),e}renderFlowOverlay(e){if(!this.flowContext)return;let s=this.device.createCommandEncoder(),r=s.beginRenderPass({colorAttachments:[{view:this.flowContext.getCurrentTexture().createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}]});e&&(r.setPipeline(this.netFlowPipeline),r.setBindGroup(0,this.edgeBindGroup),r.setVertexBuffer(0,this.netFlowBuffer),r.draw(e)),r.end(),this.device.queue.submit([s.finish()])}drawVisibleImages(e,s){if(!this.isNativeScene)return;let r=!1;for(let a of s){if(this.domDetailPageIds.has(a.id)||!this.pageNativeDetailReady(a))continue;let n=this.vectorChunks.get(a.id);if(!n?.images?.length)continue;let i=this.sourceViewportBounds(a,4);for(let o of n.images){if(!_t(o.bounds,i))continue;let c=this.imageResources.get(o.path)||this.createImageResource(o.path);c.loaded||this.loadImageTexture(o.path).catch(()=>{});let l=o.worldOrigin||this.sourceToWorld(a,[o.xMm,o.yMm]),d=o.worldSize||this.sourceSizeToWorld(a,o.widthMm,o.heightMm),f=this.imageUniformScratch;f[0]=l[0],f[1]=l[1],f[2]=d[0],f[3]=d[1],f[4]=0,f[5]=0,f[6]=0,f[7]=0,this.device.queue.writeBuffer(c.uniform,0,f),r||(e.setPipeline(this.imagePipeline),r=!0),e.setBindGroup(0,c.bindGroup),e.draw(6)}}}drawVisibleVectors(e,s){if(!this.isNativeScene)return 0;let r=this.vectorScratch,a=0,n=0,i=0,o=0,c=!1,l=()=>{if(!a)return;let f=this.vectorBuffers[o];f||(f=this.device.createBuffer({size:rn*4,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.vectorBuffers.push(f)),this.device.queue.writeBuffer(f,0,r,0,a),c||(e.setPipeline(this.vectorPipeline),e.setBindGroup(0,this.edgeBindGroup),c=!0);let b=Math.floor(a/6);e.setVertexBuffer(0,f),e.draw(b),i+=b,o+=1,a=0},d=f=>f>ef||f>r.length?(n+=1,!1):((a+f>ef||a+f>r.length)&&l(),!0);for(let f of s){if(this.domDetailPageIds.has(f.id)||!this.pageHasNativeDetail(f))continue;let b=this.vectorChunks.get(f.id);if(!b?.segments?.length&&!b?.fills?.length||!this.pageNativeDetailReady(f))continue;b.lastUsedFrame=this.frameSerial;let m=this.sourceViewportBounds(f),p=nf(b.spatial,m);for(let u of p.fills){if(!_t(u.bounds,m)||!d(18))continue;let g=this.featuresById.get(u.featureId),h=this.activeNetUid&&g?.netUid===this.activeNetUid,w=this.selectedFeatureId===u.featureId?[.24,.58,1,1]:h?[.06,1,.24,1]:this.activeNetUid&&yr(g)?df(g,u.kind,u.color):Io(g,u.kind,u.color),v=u.worldPoints||u.points.map(x=>this.sourceToWorld(f,x));a=wx(r,a,v[0],v[1],v[2],w)}for(let u of p.segments){if(!_t(u.bounds,m))continue;let g=this.featuresById.get(u.featureId),h=this.activeNetUid&&g?.netUid===this.activeNetUid,y=this.selectedFeatureId===u.featureId,w=y?[.24,.58,1,1]:h?[.06,1,.24,1]:this.activeNetUid&&yr(g)?df(g,u.kind,u.color):Io(g,u.kind,u.color),v=this.segmentWorldWidth(f,u,g,h||y);for(let x of this.visibleSegmentParts(f,u,g)){if(!d(36))continue;let T=x.worldA||this.sourceToWorld(f,x.a),E=x.worldB||this.sourceToWorld(f,x.b);a=yx(r,a,T,E,v,w)}}}return l(),this.truncatedVectorCount=n,this.vectorTruncated=n>0,this.lastVectorVertices=i,this.lastVectorChunks=o,i}pageHasNativeDetail(e){return this.isNativeScene?e?.nativeDetail?.enabled!==!1:!1}scheduleVisibleVectorLoads(e){if(!this.isNativeScene)return;let s=[...this.vectorChunks.values()].filter(n=>n?.promise&&!n.loaded).length,r=Math.max(0,ex-s);if(!r)return;let a=e.filter(n=>!this.domDetailPageIds.has(n.id)).filter(n=>this.pageHasNativeDetail(n)&&this.pageSourcePixelsPerMm(n)>=this.pageNativeDetailThresholds(n).prefetch).filter(n=>!this.vectorChunks.get(n.id)?.loaded&&!this.vectorChunks.get(n.id)?.promise).sort((n,i)=>{let o=Math.hypot(n.worldX+n.widthMm/2-this.center[0],n.worldY+n.heightMm/2-this.center[1]),c=Math.hypot(i.worldX+i.widthMm/2-this.center[0],i.worldY+i.heightMm/2-this.center[1]);return o-c});for(let n of a)if(this.loadPageVectors(n).catch(()=>{}),r-=1,!r)break}featurePrimitiveBounds(e,s){let r=this.vectorChunks.get(e.id);if(!r?.segments?.length&&!r?.fills?.length)return null;let a=[],n=[];for(let i of r.segments||[])i.featureId===s&&(a.push(i.a[0],i.b[0]),n.push(i.a[1],i.b[1]));for(let i of r.fills||[])if(i.featureId===s)for(let o of i.points||[])a.push(o[0]),n.push(o[1]);return a.length?[Math.min(...a),Math.min(...n),Math.max(...a),Math.max(...n)]:null}symbolClipBounds(e){if(this._symbolClipBounds||(this._symbolClipBounds=new Map),this._symbolClipBounds.has(e.id))return this._symbolClipBounds.get(e.id);let s=(this.featuresByPage[e.id]||[]).filter(r=>r?.kind==="symbol_body"&&r.boundsMm&&!String(r.sourceId||"").includes(":overplot")).map(r=>{let a=this.featurePrimitiveBounds(e,r.id)||r.boundsMm;return[a[0]-.02,a[1]-.02,a[2]+.02,a[3]+.02]}).filter(r=>{let a=r[2]-r[0],n=r[3]-r[1];return Math.max(a,n)<=12&&a*n<=80});return this._symbolClipBounds.set(e.id,s),s}visibleSegmentParts(e,s,r){if(s._visibleParts)return s._visibleParts;let a=String(r?.kind||""),n=String(r?.semanticRole||"");if(a!=="wire"&&n!=="wire")return s._visibleParts=[s],s._visibleParts;let i=[s];for(let o of this.symbolClipBounds(e)){let c=[];for(let l of i)c.push(...kx(l,o));if(i=c,!i.length)break}for(let o of i)o.worldA=Bs(e,o.a),o.worldB=Bs(e,o.b);return s._visibleParts=i,s._visibleParts}netTrackingSegments(){if(!this.activeNetUid)return{netUid:"",anchorsByPage:new Map,segments:[],intrasheetSegments:[]};let e=Number(this.selectedFeatureId||0),s=String(this.selectedFeatureKey||""),r=String(this.selectedSourceId||"");if(this.netTrackingCache?.netUid===this.activeNetUid&&this.netTrackingCache?.selectedFeatureId===e&&this.netTrackingCache?.selectedFeatureKey===s&&this.netTrackingCache?.selectedSourceId===r)return this.netTrackingCache;this.selectedIntrasheetLinkIndex=-1;let a=new Map(this.pages.map(p=>[p.id,p])),n=this.manifest.netToPages?.[this.activeNetUid]||[],i=n.length?n.map(p=>a.get(p)).filter(Boolean):this.pages.filter(p=>p.netUids?.includes(this.activeNetUid)),o=new Map;for(let p of i.slice(0,Qv)){let u=this.netTrackingAnchorsForPage(p);u.length&&o.set(p.id,u)}let c=[],l=[];for(let[p,u]of o){let g=cf(px(u),"intrasheet",p);c.push(...g),l.push(...g)}let d=[...o.entries()].map(([p,u])=>bx(a.get(p),u,{featureId:e,stableKey:s,sourceId:r})).filter(Boolean);c.push(...cf(d,"intersheet",""));let f=l.map((p,u)=>({...p,intrasheetIndex:u})),b=0,m=c.map((p,u)=>{if(p.type!=="intrasheet")return{...p,id:u};let g=b;return b+=1,{...p,id:u,intrasheetIndex:g}});return this.netTrackingCache={netUid:this.activeNetUid,selectedFeatureId:e,selectedFeatureKey:s,selectedSourceId:r,anchorsByPage:o,segments:m,intrasheetSegments:f},this.selectedIntrasheetLinkIndex>=this.netTrackingCache.intrasheetSegments.length&&(this.selectedIntrasheetLinkIndex=-1),this.netTrackingCache}netTrackingAnchorsForPage(e){let s=this.featuresByPage[e.id]||[],r=[];for(let a of s){if(a.netUid!==this.activeNetUid||!a.boundsMm||!fx(a))continue;let n=a.boundsMm,i=[(n[0]+n[2])/2,(n[1]+n[3])/2],o=this.sourceToWorld(e,i);r.push({pageId:e.id,featureId:Number(a.id||0),stableKey:String(a.stableKey||""),sourceId:String(a.sourceId||a.sourceUid||a.objectId||""),kind:a.kind||a.semanticRole||"",source:i,world:o,bounds:n,priority:hx(a)})}return r.sort((a,n)=>n.priority-a.priority||a.source[1]-n.source[1]||a.source[0]-n.source[0]),r}writeNetTrackingOverlay(){let e=this.netTrackingSegments();if(this.lastNetFlowSegments=e.segments.length,this.lastNetFlowIntrasheetSegments=e.intrasheetSegments.length,!e.segments.length)return this.lastNetFlowVertices=0,0;let s=this.worldViewportBounds(this.scale*96),r=this.netFlowScratch,a=0,n=0;for(let i of e.segments){if(!_t(lf(i),s))continue;let o=i.type==="intrasheet"&&i.intrasheetIndex===this.selectedIntrasheetLinkIndex,c=o?9.5:i.type==="intersheet"?8:4.8,l=o?2:i.type==="intersheet"?1:0,d=vx(r,a,i.a,i.b,c*this.scale,l,n,this.scale);if(d!==a&&(a=d,n+=Math.hypot(i.b[0]-i.a[0],i.b[1]-i.a[1])/Math.max(this.scale,1e-6),a+24>r.length))break}return a?(this.device.queue.writeBuffer(this.netFlowBuffer,0,r,0,a),this.lastNetFlowVertices=a/4,a/4):(this.lastNetFlowVertices=0,0)}cycleNetIntrasheetLink(e=1){let s=this.netTrackingSegments();if(!s.intrasheetSegments.length)return null;let r=s.intrasheetSegments.length;this.selectedIntrasheetLinkIndex=(this.selectedIntrasheetLinkIndex+e+r)%r;let a=s.intrasheetSegments[this.selectedIntrasheetLinkIndex];if(!a)return null;let n=lf(a,14*this.scale);return this.center=[(n[0]+n[2])/2,(n[1]+n[3])/2],this.scale=Math.max((n[2]-n[0])/Math.max(1,this.canvas.width*.36),(n[3]-n[1])/Math.max(1,this.canvas.height*.3),this.scale*.35,.025),{pageId:a.pageId,segment:a}}writeNetHighlights(e){if(!this.activeNetUid)return 0;let s=this.highlightScratch,r=0,a=0;for(let n of e){let i=this.sourceViewportBounds(n,5);for(let o of this.featuresByPage[n.id]||[]){if(o.netUid!==this.activeNetUid||!o.boundsMm||!_t(o.boundsMm,i))continue;let c=this.featureWorldBounds(n,o.boundsMm);if(r+16>s.length){a+=1;continue}s[r++]=c[0],s[r++]=c[1],s[r++]=c[2],s[r++]=c[1],s[r++]=c[2],s[r++]=c[1],s[r++]=c[2],s[r++]=c[3],s[r++]=c[2],s[r++]=c[3],s[r++]=c[0],s[r++]=c[3],s[r++]=c[0],s[r++]=c[3],s[r++]=c[0],s[r++]=c[1]}}return this.truncatedHighlightCount=a,r?(this.device.queue.writeBuffer(this.highlightBuffer,0,s,0,r),r/2):0}featureWorldBounds(e,s){return[e.worldX+s[0]/e.sourceWidthMm*e.widthMm,e.worldY+s[1]/e.sourceHeightMm*e.heightMm,e.worldX+s[2]/e.sourceWidthMm*e.widthMm,e.worldY+s[3]/e.sourceHeightMm*e.heightMm]}sourceToWorld(e,s){return[e.worldX+s[0]/e.sourceWidthMm*e.widthMm,e.worldY+s[1]/e.sourceHeightMm*e.heightMm]}sourceSizeToWorld(e,s,r){return[s/e.sourceWidthMm*e.widthMm,r/e.sourceHeightMm*e.heightMm]}async loadPageVectors(e){if(!this.pageHasNativeDetail(e)||!e.chunks?.lod2)return null;let s=this.vectorChunks.get(e.id);if(s?.loaded)return s;if(s?.promise)return s.promise;let r=(async()=>{try{let a=await fetch(new URL(e.chunks.lod2,this.manifestUrl));if(!a.ok)throw new Error(`Failed to load schematic vector chunk ${e.id}: ${a.status}`);let n=await a.json(),i=rx(n.primitives||[]);ax(e,i);let c=JSON.stringify(n).length,l={loaded:!0,segments:i.segments,fills:i.fills,images:i.images,spatial:ux(i),unsupported:n.unsupported||[],bytes:c,lastUsedFrame:this.frameSerial};return this.vectorChunks.set(e.id,l),this.failedVectorChunks.delete(e.id),this.residentVectorBytes+=c,l}catch(a){let n=this.failedVectorChunks.get(e.id)||{count:0,message:""};throw this.failedVectorChunks.set(e.id,{count:n.count+1,message:a?.message||String(a)}),this.vectorChunks.delete(e.id),a}})();return this.vectorChunks.set(e.id,{loaded:!1,promise:r,segments:[]}),r}evictVectorChunks(e){if(this.residentVectorBytes<=rf)return;let s=new Set(e.map(a=>a.id)),r=[...this.vectorChunks.entries()].filter(([,a])=>a?.loaded).filter(([a])=>!s.has(a)&&a!==this.selectedPageId).sort((a,n)=>(a[1].lastUsedFrame||0)-(n[1].lastUsedFrame||0));for(let[a,n]of r)if(this.vectorChunks.delete(a),this.residentVectorBytes=Math.max(0,this.residentVectorBytes-(n.bytes||0)),this.residentVectorBytes<=rf*.82)break}stats(){let e=this.visiblePages(),s=e.map(a=>this.pageSourcePixelsPerMm(a)),r=e.map(a=>this.pageNativeDetailThresholds(a).enter);return{residentVectorBytes:this.residentVectorBytes,vectorChunks:[...this.vectorChunks.values()].filter(a=>a?.loaded).length,vectorLoads:[...this.vectorChunks.values()].filter(a=>a?.promise&&!a.loaded).length,failedVectorChunks:this.failedVectorChunks.size,vectorVertices:this.lastVectorVertices||0,vectorDrawChunks:this.lastVectorChunks||0,truncatedVectors:this.truncatedVectorCount||0,nativeDetailPages:[...this.nativeDetailState.values()].filter(Boolean).length,nativePxPerMm:Number((Math.max(0,...s)||0).toFixed(2)),nativeThresholdPxPerMm:Number((r.length?Math.min(...r):0).toFixed(2)),domDetailPages:this.domDetailPageIds.size,netFlowSegments:this.lastNetFlowSegments||0,netFlowIntrasheetSegments:this.lastNetFlowIntrasheetSegments||0,netFlowVertices:this.lastNetFlowVertices||0}}setDomDetailPageIds(e){this.domDetailPageIds=new Set(e||[])}async loadPageTexture(e,s){let r=`${e.id}:${s}`;if(this.loading.has(r))return this.loading.get(r);let a=this.pageResources.get(e.id);if(!a||a.textureWidth>=s)return;let n=(async()=>{if(!a.svgBlob){let c=await fetch(new URL(tx(e),this.manifestUrl));if(!c.ok)throw new Error(`Failed to load schematic page ${e.name}: ${c.status}`);a.svgBlob=await c.blob(),this.downloadedBytes+=a.svgBlob.size}let i=a.svgBlob,o=URL.createObjectURL(i);try{let c=new Image;if(c.decoding="async",c.src=o,await c.decode(),a.textureWidth>=s)return;let l=Math.max(64,Math.round(s*e.heightMm/e.widthMm)),d=new OffscreenCanvas(s,l),f=d.getContext("2d",{alpha:!1});f.fillStyle="#ffffff",f.fillRect(0,0,s,l),f.drawImage(c,0,0,s,l);let b=await createImageBitmap(d),m=this.device.createTexture({size:[s,l],format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});this.device.queue.copyExternalImageToTexture({source:b},{texture:m},[s,l]),b.close(),a.texture!==this.placeholder&&a.texture.destroy(),a.texture=m,a.textureWidth=s,this.updateBindGroup(a)}finally{URL.revokeObjectURL(o),this.loading.delete(r)}})();return this.loading.set(r,n),n}preloadOverview(){let e=[...this.pages],s=async()=>{for(;e.length;){let r=e.shift();await this.loadPageTexture(r,512).catch(()=>{})}};return Promise.all(Array.from({length:Math.min(4,e.length)},s))}screenToWorld(e,s){let r=this.canvas.getBoundingClientRect(),a=(e-r.left)*this.canvas.width/r.width,n=(s-r.top)*this.canvas.height/r.height;return[this.center[0]+(a-this.canvas.width/2)*this.scale,this.center[1]+(n-this.canvas.height/2)*this.scale]}worldToScreen(e,s){let r=this.canvas.clientWidth/this.canvas.width,a=this.canvas.clientHeight/this.canvas.height;return[((e-this.center[0])/this.scale+this.canvas.width/2)*r,((s-this.center[1])/this.scale+this.canvas.height/2)*a]}hitPage(e,s){let[r,a]=this.screenToWorld(e,s);return[...this.pages].reverse().find(n=>r>=n.worldX&&r<=n.worldX+n.widthMm&&a>=n.worldY&&a<=n.worldY+n.heightMm)||null}async pickFeature(e,s){if(!this.isNativeScene)return this.hitFeature(e,s);let r=this.hitPage(e,s);if(!r)return null;if(!this.pageHasNativeDetail(r))return this.hitFeature(e,s);await this.loadPageVectors(r);let a=await this.gpuPickFeature(r,e,s);return a&&!mr(a)?{page:r,feature:a,source:this.clientToSource(r,e,s),native:!0,gpu:!0}:this.hitFeature(e,s)}hitFeature(e,s){let r=this.hitPage(e,s);if(!r)return null;let[a,n]=this.clientToSource(r,e,s),i=Math.max(.45,5*this.scale*this.canvas.width/Math.max(1,this.canvas.clientWidth)*r.sourceWidthMm/r.widthMm),o=this.hitResidentVectorFeature(r,a,n,i);if(o)return{page:r,feature:o,source:[a,n],native:!0};let c=this.hitSymbolInterior(r,a,n);if(c)return{page:r,feature:c,source:[a,n],native:!0,interior:!0};let l=(this.featuresByPage[r.id]||[]).filter(d=>{if(mr(d))return!1;let f=d.boundsMm;return f&&a>=f[0]-i&&a<=f[2]+i&&n>=f[1]-i&&n<=f[3]+i}).map(d=>({feature:d,priority:gr(d),area:Math.max(1e-4,(d.boundsMm[2]-d.boundsMm[0])*(d.boundsMm[3]-d.boundsMm[1]))})).sort((d,f)=>f.priority-d.priority||d.area-f.area);return{page:r,feature:l[0]?.feature||null,source:[a,n]}}hitSymbolInterior(e,s,r){let a=null;for(let n of this.featuresByPage[e.id]||[]){let i=String(n?.kind||"");if(i!=="symbol_body"&&i!=="symbol_instance"||String(n?.sourceId||"").includes(":overplot"))continue;let o=n.boundsMm;if(!o||s<o[0]||s>o[2]||r<o[1]||r>o[3])continue;let c=Math.max(1e-4,(o[2]-o[0])*(o[3]-o[1])),l=(i==="symbol_body"?0:1e6)+c;(!a||l<a.score)&&(a={feature:n,score:l})}return a?.feature||null}clientToSource(e,s,r){let[a,n]=this.screenToWorld(s,r);return[(a-e.worldX)/e.widthMm*e.sourceWidthMm,(n-e.worldY)/e.heightMm*e.sourceHeightMm]}ensurePickTexture(){this.pickTexture&&this.pickTextureSize[0]===this.canvas.width&&this.pickTextureSize[1]===this.canvas.height||(this.pickTexture&&this.pickTexture.destroy(),this.pickTexture=this.device.createTexture({size:[this.canvas.width,this.canvas.height],format:"r32uint",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC}),this.pickTextureSize=[this.canvas.width,this.canvas.height])}writePickVectors(e){let s=new ArrayBuffer(sn*12),r=new DataView(s),a=0,n=[];for(let i of e){let o=this.vectorChunks.get(i.id);if(!o?.segments?.length&&!o?.fills?.length&&!o?.images?.length)continue;let c=this._pickSourcePointByPage?.get(i.id),l=c?[c[0]-2.5,c[1]-2.5,c[0]+2.5,c[1]+2.5]:[0,0,i.sourceWidthMm,i.sourceHeightMm],d=nf(o.spatial,l);for(let f of d.images){if(!_t(f.bounds,l))continue;let b=this.featuresById.get(f.featureId);!b||mr(b)||n.push({page:i,image:f,feature:b,priority:gr(b)-5})}for(let f of d.fills){if(!_t(f.bounds,l))continue;let b=this.featuresById.get(f.featureId);!b||mr(b)||n.push({page:i,fill:f,feature:b,priority:gr(b)-2})}for(let f of d.segments){if(!_t(f.bounds,l))continue;let b=this.featuresById.get(f.featureId);!b||mr(b)||n.push({page:i,segment:f,feature:b,priority:gr(b)})}}n.sort((i,o)=>i.priority-o.priority);for(let{page:i,segment:o,fill:c,image:l,feature:d}of n){if(a+6>sn)break;if(l){let f=this.sourceToWorld(i,[l.xMm,l.yMm]),b=this.sourceToWorld(i,[l.xMm+l.widthMm,l.yMm]),m=this.sourceToWorld(i,[l.xMm,l.yMm+l.heightMm]),p=this.sourceToWorld(i,[l.xMm+l.widthMm,l.yMm+l.heightMm]);a=_o(r,a,f,b,m,l.featureId),a=_o(r,a,m,b,p,l.featureId)}else if(c){let f=c.worldPoints||c.points.map(b=>this.sourceToWorld(i,b));a=_o(r,a,f[0],f[1],f[2],c.featureId)}else{let f=Math.max(this.segmentWorldWidth(i,o,d,!1),this.scale*7);for(let b of this.visibleSegmentParts(i,o,d)){if(a+6>sn)break;let m=b.worldA||this.sourceToWorld(i,b.a),p=b.worldB||this.sourceToWorld(i,b.b);a=Mx(r,a,m,p,f,o.featureId)}}}return a?(this.device.queue.writeBuffer(this.pickVertexBuffer,0,s,0,a*12),a):0}async gpuPickFeature(e,s,r){if(this.pickPending)return null;let a=this.clientToSource(e,s,r);this._pickSourcePointByPage=new Map([[e.id,a]]);let n=this.writePickVectors([e]);if(this._pickSourcePointByPage=null,!n)return null;this.resize(),this.writeGlobals(),this.ensurePickTexture();let i=this.canvas.getBoundingClientRect(),o=Math.max(0,Math.min(this.canvas.width-1,Math.floor((s-i.left)*this.canvas.width/i.width))),c=Math.max(0,Math.min(this.canvas.height-1,Math.floor((r-i.top)*this.canvas.height/i.height))),l=this.device.createCommandEncoder(),d=l.beginRenderPass({colorAttachments:[{view:this.pickTexture.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}]});d.setPipeline(this.pickPipeline),d.setBindGroup(0,this.edgeBindGroup),d.setVertexBuffer(0,this.pickVertexBuffer),d.draw(n),d.end(),l.copyTextureToBuffer({texture:this.pickTexture,origin:{x:o,y:c}},{buffer:this.pickReadBuffer,bytesPerRow:256,rowsPerImage:1},{width:1,height:1,depthOrArrayLayers:1}),this.pickPending=!0,this.device.queue.submit([l.finish()]);try{await this.pickReadBuffer.mapAsync(GPUMapMode.READ);let f=new DataView(this.pickReadBuffer.getMappedRange()).getUint32(0,!0);return this.pickReadBuffer.unmap(),f&&this.featuresById.get(f)||null}finally{this.pickReadBuffer.mapState==="mapped"&&this.pickReadBuffer.unmap(),this.pickPending=!1}}hitResidentVectorFeature(e,s,r,a){if(!this.isNativeScene)return null;let n=this.vectorChunks.get(e.id);if(!n?.loaded)return null;let i=null;for(let o of n.segments){let c=this.featuresById.get(o.featureId),l=Math.max(a,(o.widthMm||0)*.5+a*.45);if(c)for(let d of this.visibleSegmentParts(e,o,c)){let f=xx([s,r],d.a,d.b);if(f>l)continue;let b=f-gr(c)*.025+(yr(c)?0:8);(!i||b<i.score)&&(i={feature:c,score:b})}}return i?.feature||null}segmentWorldWidth(e,s,r,a){let n=(s.widthMm||.15)/Math.max(1,e.sourceWidthMm)*e.widthMm;return Math.max(n,this.scale*mx(r,s.kind,a))}pan(e,s){let r=this.canvas.width/Math.max(1,this.canvas.clientWidth);this.center[0]-=e*this.scale*r,this.center[1]-=s*this.scale*r}zoom(e,s,r){let a=this.screenToWorld(s,r);this.scale=ve(this.scale*Math.exp(e*.0015),.015,16);let n=this.screenToWorld(s,r);this.center[0]+=a[0]-n[0],this.center[1]+=a[1]-n[1]}framePage(e){e&&(this.resize(),this.center=[e.worldX+e.widthMm/2,e.worldY+e.heightMm/2],this.scale=Math.max(e.widthMm/Math.max(1,this.canvas.width*.88),e.heightMm/Math.max(1,this.canvas.height*.84)))}frameWorld(){this.resize(),this.center=[(this.world.minX+this.world.maxX)/2,(this.world.minY+this.world.maxY)/2],this.scale=Math.max((this.world.maxX-this.world.minX)/Math.max(1,this.canvas.width*.9),(this.world.maxY-this.world.minY)/Math.max(1,this.canvas.height*.88),.05)}};function tx(t){return t.thumbnail?.path||t.svg}function sx(t){if(t.schema==="prism.schematic_vector_a0.features"){let e=new Map((t.features||[]).map(r=>[Number(r.id),r])),s={};for(let[r,a]of Object.entries(t.pages||{}))s[r]=a.map(n=>e.get(Number(n))).filter(Boolean);return s}return t.pages||{}}function rx(t){let e=[],s=[],r=[];for(let a of t){let n=Number(a.featureId||0);if(!n)continue;if(a.kind==="plotimage"&&a.image?.path){let y=a.xMm||0,w=a.yMm||0,v=a.widthMm||0,x=a.heightMm||0;r.push({featureId:n,kind:a.kind,xMm:y,yMm:w,widthMm:v,heightMm:x,bounds:[y,w,y+v,w+x],path:a.image.path});continue}let i=String(a.semanticRole||""),o=a.radiusMm||a.diameterMm/2||0,c=String(a.fill||"").toUpperCase()==="FILLED_SHAPE",l=a.widthMm||a.pen_widthMm||(i==="junction"?.08:.15),d=String(a.lineStyle||a.line_style||"DEFAULT").toUpperCase(),f=a.color||a.strokeColor||a.style?.color||"",b=a.fillColor||a.color||a.style?.color||"",m=(y,w)=>lx(e,{featureId:n,kind:a.kind,widthMm:l,lineStyle:d,color:f},y,w),p=a.x1Mm,u=a.y1Mm,g=a.x2Mm,h=a.y2Mm;if(a.trianglesMm?.length){for(let y of a.trianglesMm)Array.isArray(y)&&y.length===3&&s.push({featureId:n,kind:a.kind,color:b,points:y,bounds:uf(y)});if(a.pointsMm?.length>=2){for(let y=1;y<a.pointsMm.length;y+=1)m(a.pointsMm[y-1],a.pointsMm[y]);of(a)&&m(a.pointsMm[a.pointsMm.length-1],a.pointsMm[0])}}else if(a.pointsMm?.length>=2){c&&a.pointsMm.length>=3&&cx(s,n,a.kind,a.pointsMm,b);for(let y=1;y<a.pointsMm.length;y+=1)m(a.pointsMm[y-1],a.pointsMm[y]);of(a)&&m(a.pointsMm[a.pointsMm.length-1],a.pointsMm[0])}else if(a.polylinesMm?.length){for(let y of a.polylinesMm)if(!(!Array.isArray(y)||y.length<2))for(let w=1;w<y.length;w+=1)m(y[w-1],y[w])}else if(Number.isFinite(p)&&Number.isFinite(u)&&Number.isFinite(g)&&Number.isFinite(h))a.kind==="rect"?(c&&ix(s,n,a.kind,[p,u,g,h],b),m([p,u],[g,u]),m([g,u],[g,h]),m([g,h],[p,h]),m([p,h],[p,u])):m([p,u],[g,h]);else if(Number.isFinite(a.cxMm)&&Number.isFinite(a.cyMm)){let y=a.radiusMm||a.diameterMm/2||.4;c&&ox(s,n,a.kind,[a.cxMm,a.cyMm],y,b),dx(e,{featureId:n,kind:a.kind,widthMm:l,lineStyle:d,color:f},[a.cxMm,a.cyMm],y)}else if(a.contoursMm?.length){for(let y of a.contoursMm)if(!(!Array.isArray(y)||y.length<2)){for(let w=1;w<y.length;w+=1)m(y[w-1],y[w]);m(y[y.length-1],y[0])}}else if(Number.isFinite(a.start_xMm)&&Number.isFinite(a.start_yMm)&&Number.isFinite(a.end_xMm)&&Number.isFinite(a.end_yMm))Number.isFinite(a.mid_xMm)&&Number.isFinite(a.mid_yMm)?(m([a.start_xMm,a.start_yMm],[a.mid_xMm,a.mid_yMm]),m([a.mid_xMm,a.mid_yMm],[a.end_xMm,a.end_yMm])):m([a.start_xMm,a.start_yMm],[a.end_xMm,a.end_yMm]);else if(Number.isFinite(a.start_xMm)&&Number.isFinite(a.start_yMm)&&Number.isFinite(a.mid_xMm)&&Number.isFinite(a.mid_yMm)&&Number.isFinite(a.end_xMm)&&Number.isFinite(a.end_yMm))m([a.start_xMm,a.start_yMm],[a.mid_xMm,a.mid_yMm]),m([a.mid_xMm,a.mid_yMm],[a.end_xMm,a.end_yMm]);else if(a.boundsMm&&a.kind!=="text"){let[y,w,v,x]=a.boundsMm;m([y,w],[v,w]),m([v,w],[v,x]),m([v,x],[y,x]),m([y,x],[y,w])}}return{segments:e,fills:s,images:r}}function ax(t,e){for(let s of e.segments||[])s.worldA=Bs(t,s.a),s.worldB=Bs(t,s.b);for(let s of e.fills||[])s.worldPoints=s.points.map(r=>Bs(t,r));for(let s of e.images||[])s.worldOrigin=Bs(t,[s.xMm,s.yMm]),s.worldSize=nx(t,s.widthMm,s.heightMm)}function Bs(t,e){return[t.worldX+e[0]/t.sourceWidthMm*t.widthMm,t.worldY+e[1]/t.sourceHeightMm*t.heightMm]}function nx(t,e,s){return[e/t.sourceWidthMm*t.widthMm,s/t.sourceHeightMm*t.heightMm]}function ix(t,e,s,r,a){let[n,i,o,c]=r;t.push({featureId:e,kind:s,color:a,points:[[n,i],[o,i],[n,c]],bounds:[n,i,o,c]},{featureId:e,kind:s,color:a,points:[[n,c],[o,i],[o,c]],bounds:[n,i,o,c]})}function ox(t,e,s,r,a,n){for(let o=0;o<36;o+=1){let c=o/36*Math.PI*2,l=(o+1)/36*Math.PI*2;t.push({featureId:e,kind:s,color:n,points:[r,[r[0]+Math.cos(c)*a,r[1]+Math.sin(c)*a],[r[0]+Math.cos(l)*a,r[1]+Math.sin(l)*a]],bounds:[r[0]-a,r[1]-a,r[0]+a,r[1]+a]})}}function cx(t,e,s,r,a){let n=r[0],i=uf(r);for(let o=2;o<r.length;o+=1)t.push({featureId:e,kind:s,color:a,points:[n,r[o-1],r[o]],bounds:i})}function lx(t,e,s,r){let a=af(s,r,e.widthMm||.15),n=e.lineStyle||"DEFAULT";if(!["DASH","DASHED","DOT","DOTTED","DASHDOT","DASH_DOT"].includes(n)){t.push({...e,a:s,b:r,bounds:a});return}let i=r[0]-s[0],o=r[1]-s[1],c=Math.hypot(i,o);if(c<1e-6)return;let l=i/c,d=o/c,f=Math.max(e.widthMm*4,.45),b=n.includes("DOT")?[f*.8,f*.75,f*3,f*.75]:[f*3,f*1.5],m=0,p=0;for(;m<c;){let u=Math.min(b[p%b.length],c-m);if(p%2===0){let g=[s[0]+l*m,s[1]+d*m],h=[s[0]+l*(m+u),s[1]+d*(m+u)];t.push({...e,a:g,b:h,bounds:af(g,h,e.widthMm||.15)})}m+=u,p+=1}}function dx(t,e,s,r){for(let n=0;n<32;n+=1){let i=n/32*Math.PI*2,o=(n+1)/32*Math.PI*2;t.push({...e,a:[s[0]+Math.cos(i)*r,s[1]+Math.sin(i)*r],b:[s[0]+Math.cos(o)*r,s[1]+Math.sin(o)*r],bounds:[s[0]-r,s[1]-r,s[0]+r,s[1]+r]})}}function uf(t,e=0){let s=1/0,r=1/0,a=-1/0,n=-1/0;for(let i of t||[])s=Math.min(s,i[0]),r=Math.min(r,i[1]),a=Math.max(a,i[0]),n=Math.max(n,i[1]);return Number.isFinite(s)?[s-e,r-e,a+e,n+e]:[0,0,0,0]}function af(t,e,s=0){let r=Math.max(.05,s*.5);return[Math.min(t[0],e[0])-r,Math.min(t[1],e[1])-r,Math.max(t[0],e[0])+r,Math.max(t[1],e[1])+r]}function _t(t,e){return!t||!e?!0:t[0]<=e[2]&&t[2]>=e[0]&&t[1]<=e[3]&&t[3]>=e[1]}function ux(t){let e={cellSize:Zv,cells:new Map,segments:t.segments||[],fills:t.fills||[],images:t.images||[],queryId:0};for(let s of e.segments)To(e,"segments",s);for(let s of e.fills)To(e,"fills",s);for(let s of e.images)To(e,"images",s);return e}function To(t,e,s){let r=s.bounds;if(!r)return;let a=Math.floor(r[0]/t.cellSize),n=Math.floor(r[2]/t.cellSize),i=Math.floor(r[1]/t.cellSize),o=Math.floor(r[3]/t.cellSize);for(let c=i;c<=o;c+=1)for(let l=a;l<=n;l+=1){let d=`${l}:${c}`,f=t.cells.get(d);f||(f={segments:[],fills:[],images:[]},t.cells.set(d,f)),f[e].push(s)}}function nf(t,e){if(!t)return{segments:[],fills:[],images:[]};t.queryId=(t.queryId||0)+1;let s=t.queryId,r={segments:[],fills:[],images:[]},a=Math.floor(e[0]/t.cellSize),n=Math.floor(e[2]/t.cellSize),i=Math.floor(e[1]/t.cellSize),o=Math.floor(e[3]/t.cellSize);for(let c=i;c<=o;c+=1)for(let l=a;l<=n;l+=1){let d=t.cells.get(`${l}:${c}`);d&&(Ao(d.segments,r.segments,s,"segments"),Ao(d.fills,r.fills,s,"fills"),Ao(d.images,r.images,s,"images"))}return r}function Ao(t,e,s,r){let a=`_${r}QueryId`;for(let n of t)n[a]!==s&&(n[a]=s,e.push(n))}function of(t){let e=String(t.kind||"");if(String(t.fill||"").toUpperCase()==="FILLED_SHAPE"||t.closed===!0||["polygon","fill"].includes(e))return!0;let r=t.pointsMm||[];if(r.length>=3){let a=r[0],n=r[r.length-1];return Math.hypot(a[0]-n[0],a[1]-n[1])<1e-6}return!1}function yr(t){return!!t?.netUid}function fx(t){let e=String(t?.kind||""),s=String(t?.semanticRole||"");return e==="pin"||e==="pin_body"||e==="label"||e==="global_label"||e==="hierarchical_label"||e==="netclass_flag"||e==="power_symbol"||e==="power_port"||s==="label"||s==="global_label"||s==="hierarchical_label"}function hx(t){let e=String(t?.kind||""),s=String(t?.semanticRole||"");return e==="global_label"||s==="global_label"?130:e==="hierarchical_label"||s==="hierarchical_label"?125:e==="label"||s==="label"?118:e==="pin"||e==="pin_body"?106:e==="power_symbol"||e==="power_port"||e==="netclass_flag"?98:50}function px(t){if(t.length<=sf)return t;let e=t.slice(0,sf);return e.sort((s,r)=>s.source[1]-r.source[1]||s.source[0]-r.source[0]),e}function bx(t,e,s={}){if(!t||!e?.length)return null;let r=s.featureId||s.stableKey||s.sourceId?e.find(l=>s.featureId&&Number(l.featureId||0)===Number(s.featureId)||s.stableKey&&l.stableKey===s.stableKey||s.sourceId&&l.sourceId===s.sourceId):null;if(r)return{...r,kind:"selected-net-occurrence",priority:200};let a=e.filter(l=>l.priority>=118).slice(0,16),n=a.length?a:e.slice(0,16),i=0,o=0;for(let l of n)i+=l.world[0],o+=l.world[1];let c=[i/n.length,o/n.length];return{pageId:t.id,featureId:n[0]?.featureId||0,kind:"page-net-occurrence",source:[0,0],world:c,bounds:[c[0],c[1],c[0],c[1]],priority:1}}function cf(t,e,s){if(!t||t.length<2)return[];let r=t.map(i=>({...i})).sort((i,o)=>i.world[1]-o.world[1]||i.world[0]-o.world[0]),a=[],n=r.shift();for(;r.length;){let i=0,o=1/0;for(let l=0;l<r.length;l+=1){let d=r[l],f=Math.hypot(d.world[0]-n.world[0],d.world[1]-n.world[1]);f<o&&(o=f,i=l)}let c=r.splice(i,1)[0];a.push({type:e,pageId:s||n.pageId||c.pageId||"",a:n.world,b:c.world,sourceFeatureIds:[n.featureId,c.featureId].filter(Boolean)}),n=c}return a}function lf(t,e=0){return[Math.min(t.a[0],t.b[0])-e,Math.min(t.a[1],t.b[1])-e,Math.max(t.a[0],t.b[0])+e,Math.max(t.a[1],t.b[1])+e]}function gr(t){let e=String(t?.kind||""),r=String(t?.semanticRole||"")||e;return r==="pin_number"||r==="pin_name"?120:r==="pin_body"||e==="pin"?110:r==="symbol_reference"||r==="symbol_value"?92:e==="junction"||e==="no_connect"?88:e==="wire"||e==="bus"||e==="bus_entry"?78:r==="symbol_body"||e==="symbol_body"?45:e==="symbol_instance"||e==="symbol_overplot"?30:e==="text"||String(r).includes("text")?24:10}function mr(t){let e=String(t?.kind||""),s=String(t?.semanticRole||"");if(e==="page"||e==="sheet_header")return!0;if(e==="graphic_rect"&&s==="graphic_rect"&&!t?.netUid&&!t?.componentUid){let r=t.boundsMm||[];return r[2]-r[0]>150&&r[3]-r[1]>120}return!1}function gx(t){if(!t||typeof t!="string")return null;let s=t.trim().match(/^#([0-9a-f]{6})([0-9a-f]{2})?$/i);if(!s)return null;let r=s[1],a=s[2]??"ff";return[parseInt(r.slice(0,2),16)/255,parseInt(r.slice(2,4),16)/255,parseInt(r.slice(4,6),16)/255,parseInt(a,16)/255]}function Io(t,e,s=""){let r=gx(s||t?.color||"");return t?.kind==="dnp_marker"?r||[.86,.04,.05,.85]:t?.dnp&&["symbol_reference","symbol_value","symbol_text"].includes(String(t?.kind||""))?[.5,.52,.54,.56]:r||(t?.dnp?[.5,.52,.54,.56]:yr(t)?[.12,.56,.2,.96]:t?.kind==="pin_name"?[0,.28,.31,.96]:t?.kind==="pin_number"?[.45,.17,.16,.96]:t?.kind==="pin_body"?[.28,.18,.18,.88]:t?.kind==="symbol_body"||t?.kind==="symbol_instance"?[.42,.18,.18,.72]:t?.kind==="symbol_reference"||t?.kind==="symbol_value"?[.05,.13,.16,.94]:t?.kind==="text"||String(e||"").startsWith("text")?[.05,.13,.16,.94]:[.16,.17,.19,.7])}function df(t,e,s=""){let r=Io(t,e,s);return[r[0]*.72,r[1]*.72,r[2]*.72,Math.min(r[3],.38)]}function mx(t,e,s){return s?5.5:t?.kind==="dnp_marker"?3:["pin_name","pin_number"].includes(String(t?.kind||""))?1.5:t?.kind==="pin_body"?1.7:String(e||"").startsWith("text")?1.35:e==="bus"||t?.kind==="bus"?4.2:yr(t)?2.6:t?.kind==="symbol_body"||t?.kind==="symbol_instance"||t?.kind==="sheet"?1.5:1.25}function an(t,e,s,r){return t[e++]=s[0],t[e++]=s[1],t[e++]=r[0],t[e++]=r[1],t[e++]=r[2],t[e++]=r[3],e}function yx(t,e,s,r,a,n){let i=ff(s,r,a);if(!i)return e;for(let o of i)e=an(t,e,o,n);return e}function wx(t,e,s,r,a,n){return e=an(t,e,s,n),e=an(t,e,r,n),e=an(t,e,a,n),e}function Cs(t,e,s,r,a){return t[e++]=s[0],t[e++]=s[1],t[e++]=r,t[e++]=a,e}function vx(t,e,s,r,a,n,i,o){let c=r[0]-s[0],l=r[1]-s[1],d=Math.hypot(c,l);if(d<1e-6||e+24>t.length)return e;let f=a*.5,b=c/d,p=-(l/d)*f,u=b*f,g=[s[0]+p,s[1]+u],h=[s[0]-p,s[1]-u],y=[r[0]+p,r[1]+u],w=[r[0]-p,r[1]-u],v=i+d/Math.max(o,1e-6);return e=Cs(t,e,g,i,n),e=Cs(t,e,h,i,n),e=Cs(t,e,y,v,n),e=Cs(t,e,y,v,n),e=Cs(t,e,h,i,n),e=Cs(t,e,w,v,n),e}function ff(t,e,s){let r=e[0]-t[0],a=e[1]-t[1],n=Math.hypot(r,a);if(n<1e-6)return null;let i=s*.5,o=r/n*i,c=a/n*i,l=-a/n*i,d=r/n*i,f=[t[0]-o,t[1]-c],b=[e[0]+o,e[1]+c],m=[f[0]+l,f[1]+d],p=[f[0]-l,f[1]-d],u=[b[0]+l,b[1]+d],g=[b[0]-l,b[1]-d];return[m,p,u,u,p,g]}function xx(t,e,s){let r=s[0]-e[0],a=s[1]-e[1],n=r*r+a*a||1,i=ve(((t[0]-e[0])*r+(t[1]-e[1])*a)/n,0,1),o=e[0]+r*i,c=e[1]+a*i;return Math.hypot(t[0]-o,t[1]-c)}function kx(t,e){let[s,r,a,n]=e,[i,o]=t.a,[c,l]=t.b,d=1e-6,f=(b,m)=>({...t,a:b,b:m});if(Math.abs(o-l)<=d){let b=o;if(b<r-d||b>n+d)return[t];let m=Math.min(i,c),p=Math.max(i,c),u=Math.max(m,s),g=Math.min(p,a);if(g<=u+d)return[t];let h=[],y=i<=c;if(m<u-d){let w=y?[m,b]:[u,b],v=y?[u,b]:[m,b];h.push(f(w,v))}if(g<p-d){let w=y?[g,b]:[p,b],v=y?[p,b]:[g,b];h.push(f(w,v))}return h}if(Math.abs(i-c)<=d){let b=i;if(b<s-d||b>a+d)return[t];let m=Math.min(o,l),p=Math.max(o,l),u=Math.max(m,r),g=Math.min(p,n);if(g<=u+d)return[t];let h=[],y=o<=l;if(m<u-d){let w=y?[b,m]:[b,u],v=y?[b,u]:[b,m];h.push(f(w,v))}if(g<p-d){let w=y?[b,g]:[b,p],v=y?[b,p]:[b,g];h.push(f(w,v))}return h}return[t]}function nn(t,e,s,r){let a=e*12;t.setFloat32(a,s[0],!0),t.setFloat32(a+4,s[1],!0),t.setUint32(a+8,r,!0)}function Mx(t,e,s,r,a,n){let i=ff(s,r,a);if(!i)return e;for(let o of i)nn(t,e,o,n),e+=1;return e}function _o(t,e,s,r,a,n){return nn(t,e,s,n),nn(t,e+1,r,n),nn(t,e+2,a,n),e+3}function Sx(t,e){let s=Array.isArray(t?.layerIds)?t.layerIds:[];if(s.length<2&&t?.startLayerId!=null&&t?.endLayerId!=null&&(s=[t.startLayerId,t.endLayerId]),s.length<2&&t?.layerMask!=null)try{let r=BigInt(String(t.layerMask));s=e.filter((a,n)=>(r&1n<<BigInt(n))!==0n).map(a=>a.id)}catch{s=[]}return s}function Ex(t){let e=t?.objectFeatureId??t?.id;if(e!=null&&Number.isFinite(Number(e))&&Number(e)!==0)return`feature:${Number(e)}`;let s=String(t?.sourceUid||"");return s?`source:${s}`:""}function hf(t,e){let s=new Map(t.map((o,c)=>[Number(o.id),c])),r=new Map(t.map(o=>[Number(o.id),o])),a=new Map,n=new Set,i={thru:0,blind:0,buried:0};for(let o of e){let c=Ex(o);if(c){if(n.has(c))continue;n.add(c)}let l=[...new Set(Sx(o,t).map(Number))].filter(w=>s.has(w)).sort((w,v)=>s.get(w)-s.get(v));if(l.length<2)continue;let d=l[0],f=l[l.length-1],b=s.get(d),m=s.get(f),p=b===0,u=m===t.length-1,g=p&&u?"thru":p||u?"blind":"buried";i[g]+=1;let h=`${d}:${f}:${g}`,y=a.get(h);if(y){y.count+=1;continue}a.set(h,{startId:d,endId:f,startName:r.get(d)?.name||String(d),endName:r.get(f)?.name||String(f),startIndex:b,endIndex:m,type:g,count:1})}return{counts:i,spans:[...a.values()]}}var wr="http://www.w3.org/2000/svg";var Tx=new Set(["script","foreignobject","iframe","object","embed"]),Ax=new Set(["href","xlink:href"]),_x=1,Ix=18,Rx=8,dn=class t{static create(e,s,r,a,n={}){return new t(e,s,r,a,n)}constructor(e,s,r,a,n){this.host=e,this.manifestUrl=s,this.manifest=r,this.featuresByPage=a||{},this.callbacks=n,this.activePage=null,this.activeSvgUrl="",this.container=null,this.svg=null,this.overlay=null,this.mountedPages=new Map,this.loadingPages=new Map,this.svgCache=new Map,this.serial=0,this.maxMountedWorldPages=_x,this.maxCachedSvgPages=Ix,this.worldHandlersInstalled=!1,this.worldDrag=null,this.view={scale:1,tx:0,ty:0},this.drag=null,this.selected=null,this.highlightedNetUid="",this.index=mf(),this.lastStats={mountedPages:0,domNodes:0,indexedFeatures:0,indexedNets:0,mountMs:0,coldMounts:0,warmMounts:0,highlightMs:0,selectionMs:0,cachedSvgPages:0,cachedSvgBytes:0,heapMb:null,fallbackReason:""}}get active(){return!!(this.container&&this.activePage)}get worldActive(){return this.mountedPages.size>0}stats(){return{...this.lastStats,activePage:this.activePage?.name||[...this.mountedPages.values()][0]?.page?.name||"-",mountedPages:this.active?1:this.mountedPages.size}}dispose(){this.unmountPage(),this.unmountWorldPages()}unmountPage(){this.container?.remove(),this.container=null,this.svg=null,this.overlay=null,this.activePage=null,this.activeSvgUrl="",this.index=mf(),this.host.hidden=!0}unmountWorldPages(){for(let e of this.mountedPages.values())e.container.remove();this.mountedPages.clear(),this.loadingPages.clear(),this.active||(this.host.hidden=!0)}async preloadPages(e){let s=performance.now(),r=await Promise.allSettled((e||[]).slice(0,Rx).map(a=>this.loadSvgTemplate(a)));this.lastStats.preloadedPages=r.filter(a=>a.status==="fulfilled"&&a.value).length,this.lastStats.preloadMs=performance.now()-s,this.updateCacheStats()}syncWorldPages(e,s,r={}){if(!s)return;this.installWorldHandlers(s);let a=(e||[]).slice(0,r.maxMountedPages||this.maxMountedWorldPages),n=new Set(a.map(i=>i.id));for(let[i,o]of this.mountedPages)n.has(i)||(o.container.remove(),this.mountedPages.delete(i));for(let i of a){let o=this.mountedPages.get(i.id);if(o)o.lastUsed=++this.serial,this.positionWorldEntry(o,s);else if(!this.loadingPages.has(i.id)){let c=this.mountWorldPage(i).then(l=>{l&&n.has(i.id)?this.positionWorldEntry(l,s):l?.container.remove()}).finally(()=>this.loadingPages.delete(i.id));this.loadingPages.set(i.id,c)}}this.pruneMountedWorldPages(n),this.host.hidden=a.length===0&&!this.active,this.setSelection(this.selected),this.setHighlightedNet(r.activeNetUid??this.highlightedNetUid),this.lastStats.mountedPages=this.mountedPages.size,this.updateCacheStats()}async mountWorldPage(e){let s=performance.now(),r=this.hasCachedSvg(e),a=await this.loadImportedSvg(e);if(!a)return null;let n=document.createElement("div");n.className="svg-dom-page svg-dom-world-page",n.dataset.pageId=e.id,n.append(a),this.host.append(n);let i=bf(a),o=gf(a),c=pf(a,e,this.featuresByPage[e.id]||[]),l={page:e,container:n,svg:a,overlay:i,selectionOverlay:o,index:c,mountMs:performance.now()-s,lastUsed:++this.serial,warm:r};return this.mountedPages.set(e.id,l),this.lastStats={...this.lastStats,mountedPages:this.mountedPages.size,domNodes:[...this.mountedPages.values()].reduce((d,f)=>d+f.svg.querySelectorAll("*").length,0),indexedFeatures:[...this.mountedPages.values()].reduce((d,f)=>d+f.index.featureToElements.size,0),indexedNets:new Set([...this.mountedPages.values()].flatMap(d=>[...d.index.netToElements.keys()])).size,mountMs:l.mountMs,coldMounts:this.lastStats.coldMounts+(l.warm?0:1),warmMounts:this.lastStats.warmMounts+(l.warm?1:0),fallbackReason:""},this.updateCacheStats(),l}async loadImportedSvg(e){let s=await this.loadSvgTemplate(e);return s?s.cloneNode(!0):null}async loadSvgTemplate(e){let s=this.svgUrlForPage(e),r=this.svgCache.get(s);if(r?.template)return r.lastUsed=++this.serial,r.template;if(r?.promise)return r.promise;let a=performance.now(),n=(async()=>{let i=await fetch(s,{cache:"default"});if(!i.ok)return this.lastStats.fallbackReason=`Failed to load SVG page ${e.id}: ${i.status}`,this.callbacks.onFallback?.(this.lastStats.fallbackReason),null;let o=await i.text(),l=new DOMParser().parseFromString(o,"image/svg+xml"),d=l.documentElement;if(!d||d.localName.toLowerCase()!=="svg"||l.querySelector("parsererror"))return this.lastStats.fallbackReason=`Invalid SVG for page ${e.id}`,this.callbacks.onFallback?.(this.lastStats.fallbackReason),null;Nx(l,s,e.id);let f=document.importNode(d,!0);f.classList.add("svg-dom-page-svg"),Lx(f);let b=this.svgCache.get(s)||{};return Object.assign(b,{template:f,promise:null,pageId:e.id,byteLength:o.length*2,loadMs:performance.now()-a,lastUsed:++this.serial}),this.svgCache.set(s,b),this.pruneSvgCache(),this.updateCacheStats(),f})();return this.svgCache.set(s,{promise:n,pageId:e.id,byteLength:0,loadMs:0,lastUsed:++this.serial}),n}svgUrlForPage(e){return new URL(e.svg||e.thumbnail?.path,this.manifestUrl).toString()}positionWorldEntry(e,s){let{page:r,container:a}=e,[n,i]=s.worldToScreen(r.worldX,r.worldY),[o,c]=s.worldToScreen(r.worldX+r.widthMm,r.worldY+r.heightMm),l=Math.max(1,o-n),d=Math.max(1,c-i);a.style.transform=`translate3d(${n}px, ${i}px, 0)`,a.style.width=`${l}px`,a.style.height=`${d}px`}installWorldHandlers(e){if(this.worldHandlersInstalled)return;this.worldHandlersInstalled=!0;let s=this.host;s.oncontextmenu=r=>r.preventDefault(),s.onpointerdown=r=>{let a=r.button===0&&!r.shiftKey&&!!r.target.closest?.("text"),i=r.target.closest?.("[data-feature-key]")?null:this.featureAtEvent(r);this.worldDrag={pointerId:r.pointerId,startX:r.clientX,startY:r.clientY,lastX:r.clientX,lastY:r.clientY,button:r.button,moved:!1,pan:!a&&(r.button===0||r.button===1||r.shiftKey),allowTextSelection:a},a||s.setPointerCapture(r.pointerId)},s.onpointermove=r=>{if(!this.worldDrag||this.worldDrag.pointerId!==r.pointerId)return;let a=r.clientX-this.worldDrag.lastX,n=r.clientY-this.worldDrag.lastY;this.worldDrag.lastX=r.clientX,this.worldDrag.lastY=r.clientY,Math.hypot(r.clientX-this.worldDrag.startX,r.clientY-this.worldDrag.startY)>3&&(this.worldDrag.moved=!0),this.worldDrag.pan&&e.pan(a,n)},s.onpointerup=r=>{if(!this.worldDrag||this.worldDrag.pointerId!==r.pointerId)return;let a=this.worldDrag;if(this.worldDrag=null,a.allowTextSelection||s.releasePointerCapture(r.pointerId),a.button!==0||a.moved)return;let n=r.target.closest?.("[data-feature-key]");if(n)this.selectElement(n,r);else{let i=this.featureAtEvent(r);i?this.selectFeature(i.entry,i.feature,r):this.callbacks.onBlank?.()}},s.ondblclick=r=>{let a=r.target.closest?.("[data-feature-key]"),n=a?null:this.featureAtEvent(r),i=n?.entry||this.entryForPoint(r.clientX,r.clientY),o=a?this.selectionFromElement(a):n?this.selectionFromFeature(n.entry,n.feature):this.selected;yf(o)?this.callbacks.onOpenPage?.(o):o?.netUid?this.callbacks.onHighlightNet?.(o.netUid,o):!n&&i?.page&&this.callbacks.onOpenPage?.({kind:"page",pageId:i.page.id,page:i.page})},s.onwheel=r=>{r.preventDefault(),Math.abs(r.deltaX)>Math.abs(r.deltaY)*.65?e.pan(-r.deltaX,-r.deltaY):e.zoom(r.deltaY,r.clientX,r.clientY)}}async focusPage(e,s={}){if(!e)return!1;if(this.activePage?.id===e.id&&this.active)return s.frame!==!1&&this.fitPage(),!0;let r=performance.now(),a=await this.loadImportedSvg(e);if(!a)return!1;let n=document.createElement("div");return n.className="svg-dom-page",n.append(a),this.host.replaceChildren(n),this.host.hidden=!1,this.container=n,this.svg=a,this.activePage=e,this.activeSvgUrl=new URL(e.svg||e.thumbnail?.path,this.manifestUrl).toString(),this.overlay=bf(a),this.selectionOverlay=gf(a),this.index=pf(a,e,this.featuresByPage[e.id]||[]),this.installPageHandlers(),this.fitPage(),this.setSelection(this.selected),this.setHighlightedNet(this.highlightedNetUid),this.lastStats={...this.lastStats,mountedPages:1,domNodes:a.querySelectorAll("*").length,indexedFeatures:this.index.featureToElements.size,indexedNets:this.index.netToElements.size,mountMs:performance.now()-r,fallbackReason:""},this.updateCacheStats(),!0}installPageHandlers(){let e=this.host;e.oncontextmenu=s=>s.preventDefault(),e.onpointerdown=s=>{if(!this.active)return;let r=s.button===0&&!s.shiftKey&&!!s.target.closest?.("text"),a=s.target.closest?.("[data-feature-key]"),n=a?null:this.featureAtEvent(s);this.drag={pointerId:s.pointerId,startX:s.clientX,startY:s.clientY,lastX:s.clientX,lastY:s.clientY,button:s.button,moved:!1,pan:!r&&(s.button===0||s.button===1||s.shiftKey),featureElement:a,allowTextSelection:r},r||e.setPointerCapture(s.pointerId)},e.onpointermove=s=>{if(!this.drag||this.drag.pointerId!==s.pointerId)return;let r=s.clientX-this.drag.lastX,a=s.clientY-this.drag.lastY;this.drag.lastX=s.clientX,this.drag.lastY=s.clientY,Math.hypot(s.clientX-this.drag.startX,s.clientY-this.drag.startY)>3&&(this.drag.moved=!0),this.drag.pan&&(this.view.tx+=r,this.view.ty+=a,this.applyTransform())},e.onpointerup=s=>{if(!this.drag||this.drag.pointerId!==s.pointerId)return;let r=this.drag;if(this.drag=null,r.allowTextSelection||e.releasePointerCapture(s.pointerId),r.button!==0||r.moved)return;let a=s.target.closest?.("[data-feature-key]");if(a)this.selectElement(a,s);else{let n=this.featureAtEvent(s);n?this.selectFeature(n.entry,n.feature,s):this.callbacks.onBlank?.()}},e.ondblclick=s=>{let r=s.target.closest?.("[data-feature-key]"),a=r?null:this.featureAtEvent(s),n=r?this.selectionFromElement(r):a?this.selectionFromFeature(a.entry,a.feature):this.selected;yf(n)?this.callbacks.onOpenPage?.(n):n?.netUid?this.callbacks.onHighlightNet?.(n.netUid,n):!a&&this.activePage&&this.callbacks.onOpenPage?.({kind:"page",pageId:this.activePage.id,page:this.activePage})},e.onwheel=s=>{if(s.preventDefault(),!this.active)return;if(Math.abs(s.deltaX)>Math.abs(s.deltaY)*.65){this.view.tx-=s.deltaX,this.view.ty-=s.deltaY,this.applyTransform();return}let r=this.host.getBoundingClientRect(),a=s.clientX-r.left,n=s.clientY-r.top,i=this.screenToSvg(a,n),o=Math.exp(-s.deltaY*.0016);this.view.scale=cn(this.view.scale*o,.02,80),this.view.tx=a-i[0]*this.view.scale,this.view.ty=n-i[1]*this.view.scale,this.applyTransform()}}selectElement(e,s){let r=performance.now(),a=this.selectionFromElement(e);if(this.setSelection(a),s){let n=this.host.getBoundingClientRect();a.anchor={x:s.clientX-n.left,y:s.clientY-n.top}}this.callbacks.onSelect?.(a),this.lastStats.selectionMs=performance.now()-r}selectFeature(e,s,r){let a=performance.now(),n=this.selectionFromFeature(e,s);if(this.setSelection(n),r){let i=this.host.getBoundingClientRect();n.anchor={x:r.clientX-i.left,y:r.clientY-i.top}}this.callbacks.onSelect?.(n),this.lastStats.selectionMs=performance.now()-a}selectionFromElement(e){let s=e.dataset.featureKey||"",r=this.entryForElement(e),a=r.index.featureByKey.get(s)||{};return this.selectionFromFeature(r,a,e)}selectionFromFeature(e,s,r=null){let a=s?.stableKey||r?.dataset?.featureKey||"",n=e?.page||this.activePage,i=s?.kind||r?.dataset?.role||r?.dataset?.primitive||"feature",o=s?.netUid||r?.dataset?.netUid||"",c=s?.netName||r?.dataset?.netName||"";return i==="sheet"?{kind:"sheet",featureKey:a,sheetInstancePath:s?.sheetInstancePath||n?.sheetInstancePath||"",sourceId:s?.sourceId||r?.dataset?.sourceId||r?.dataset?.objectId||r?.dataset?.uuid||"",sheetName:s?.sheet_name||s?.sheetName||r?.dataset?.sheetName||s?.objectId||"",sheetFile:s?.sheet_file||s?.sheetFile||r?.dataset?.sheetFile||"",feature:s}:i==="pin"||i==="pin_body"||i==="pin_name"||i==="pin_number"||r?.dataset?.pin?{kind:"pin",featureKey:a,sheetInstancePath:s?.sheetInstancePath||n?.sheetInstancePath||"",sourceId:s?.sourceId||r?.dataset?.sourceId||r?.dataset?.objectId||r?.dataset?.uuid||"",symbolUuid:s?.symbolUuid||r?.dataset?.symbolUuid||"",reference:s?.reference||r?.dataset?.designator||r?.dataset?.component||r?.dataset?.ref||"",pinNumber:s?.pinNumber||r?.dataset?.pin||"",pinName:s?.pinName||"",netUid:o,netName:c,feature:s}:i==="symbol_body"||i==="symbol_instance"||i==="component"||r?.dataset?.ref?{kind:"component",featureKey:a,sheetInstancePath:s?.sheetInstancePath||n?.sheetInstancePath||"",sourceId:s?.sourceId||r?.dataset?.sourceId||r?.dataset?.objectId||r?.dataset?.uuid||"",symbolUuid:s?.symbolUuid||r?.dataset?.symbolUuid||"",reference:s?.reference||r?.dataset?.designator||r?.dataset?.component||r?.dataset?.ref||"",netUid:o,netName:c,feature:s}:{kind:o?"feature":i,featureKey:a,sheetInstancePath:s?.sheetInstancePath||n?.sheetInstancePath||"",sourceId:s?.sourceId||r?.dataset?.sourceId||r?.dataset?.objectId||r?.dataset?.uuid||"",role:i,netUid:o,netName:c,feature:s}}setSelection(e){this.selected=e||null;for(let r of this.host.querySelectorAll(".prism-svg-selected"))r.classList.remove("prism-svg-selected");for(let r of this.host.querySelectorAll("[data-prism-overlay='selection']"))r.replaceChildren();let s=e?.featureKey||"";if(s){for(let r of this.entries()){for(let a of r.index.featureToElements.get(s)||[])a.classList.add("prism-svg-selected");this.drawSelectionOverlay(r,e)}for(let r of this.index.featureToElements.get(s)||[])r.classList.add("prism-svg-selected");this.drawSelectionOverlay({page:this.activePage,index:this.index,selectionOverlay:this.selectionOverlay},e)}}setHighlightedNet(e){this.highlightedNetUid=e||"";let s=performance.now();for(let r of this.entries())this.updateEntryHighlight(r);if(!this.svg||!this.overlay){this.lastStats.highlightMs=performance.now()-s;return}this.updateEntryHighlight({svg:this.svg,overlay:this.overlay,index:this.index,page:this.activePage}),this.lastStats.highlightMs=performance.now()-s}updateEntryHighlight(e){if(!e?.svg||!e?.overlay||(e.overlay.replaceChildren(),!this.highlightedNetUid))return;let s=ln(e.svg,e.page),r=document.createElementNS(wr,"rect");r.setAttribute("x",String(s[0])),r.setAttribute("y",String(s[1])),r.setAttribute("width",String(s[2])),r.setAttribute("height",String(s[3])),r.setAttribute("class","prism-svg-net-dimmer"),e.overlay.append(r);let n=(e.index.netToElements.get(this.highlightedNetUid)||[]).slice(0,2200);for(let i of n){let o=jx(i);e.overlay.append(o)}}entries(){return[...this.mountedPages.values()]}entryForElement(e){let r=e.closest?.(".svg-dom-page")?.dataset.pageId||"";return this.mountedPages.get(r)||{page:this.activePage,index:this.index,svg:this.svg,overlay:this.overlay,selectionOverlay:this.selectionOverlay}}featureAtEvent(e){let s=this.entryForPoint(e.clientX,e.clientY);if(!s)return null;let r=this.clientToSvg(s,e.clientX,e.clientY);if(!r)return null;let a=Math.max(.18,5*Ux(s)),i=s.index.features.filter(o=>(o?.domBoundsMm||o?.boundsMm)&&xf(o)).filter(o=>r[0]>=(o.domBoundsMm||o.boundsMm)[0]-a&&r[0]<=(o.domBoundsMm||o.boundsMm)[2]+a&&r[1]>=(o.domBoundsMm||o.boundsMm)[1]-a&&r[1]<=(o.domBoundsMm||o.boundsMm)[3]+a).map(o=>({feature:o,priority:Gx(o),area:Math.max(1e-4,((o.domBoundsMm||o.boundsMm)[2]-(o.domBoundsMm||o.boundsMm)[0])*((o.domBoundsMm||o.boundsMm)[3]-(o.domBoundsMm||o.boundsMm)[1]))})).sort((o,c)=>c.priority-o.priority||o.area-c.area)[0]?.feature;return i?{entry:s,feature:i,point:r}:null}entryForPoint(e,s){for(let r of[...this.entries()].reverse()){let a=r.container.getBoundingClientRect();if(e>=a.left&&e<=a.right&&s>=a.top&&s<=a.bottom)return r}if(this.container){let r=this.container.getBoundingClientRect();if(e>=r.left&&e<=r.right&&s>=r.top&&s<=r.bottom)return{page:this.activePage,container:this.container,svg:this.svg,index:this.index,selectionOverlay:this.selectionOverlay}}return null}clientToSvg(e,s,r){if(!e?.container||!e?.svg||!e?.page)return null;let a=e.container.getBoundingClientRect();if(!a.width||!a.height)return null;let n=ln(e.svg,e.page);return[n[0]+(s-a.left)/a.width*n[2],n[1]+(r-a.top)/a.height*n[3]]}drawSelectionOverlay(e,s){if(!e?.selectionOverlay||!s?.featureKey)return;let r=e.index.featureByKey.get(s.featureKey),a=r?.domBoundsMm||r?.boundsMm;if(!a)return;let[n,i,o,c]=a,l=document.createElementNS(wr,"rect");l.setAttribute("x",String(n)),l.setAttribute("y",String(i)),l.setAttribute("width",String(Math.max(.001,o-n))),l.setAttribute("height",String(Math.max(.001,c-i))),l.setAttribute("rx","0.65"),l.setAttribute("ry","0.65"),l.setAttribute("class","prism-svg-selection-box"),e.selectionOverlay.append(l)}fitPage(){if(!this.svg||!this.activePage)return;let e=ln(this.svg,this.activePage),s=e[2]||this.activePage.sourceWidthMm||this.activePage.widthMm||1,r=e[3]||this.activePage.sourceHeightMm||this.activePage.heightMm||1,a=this.host.getBoundingClientRect(),n=Math.min(a.width/s,a.height/r)*.92;this.view.scale=cn(n,.02,80),this.view.tx=(a.width-s*this.view.scale)/2-e[0]*this.view.scale,this.view.ty=(a.height-r*this.view.scale)/2-e[1]*this.view.scale,this.applyTransform()}frameSelection(e=this.selected){if(!e?.featureKey||!this.active){this.fitPage();return}let s=this.index.featureToElements.get(e.featureKey)||[],r=vf(s);if(!r)return;let a=this.host.getBoundingClientRect(),n=Math.max(1,r[2]-r[0]),i=Math.max(1,r[3]-r[1]),o=Math.min(a.width/n,a.height/i)*.36;this.view.scale=cn(o,.04,80),this.view.tx=a.width/2-(r[0]+r[2])/2*this.view.scale,this.view.ty=a.height/2-(r[1]+r[3])/2*this.view.scale,this.applyTransform()}pan(e,s){this.active&&(this.view.tx+=e,this.view.ty+=s,this.applyTransform())}zoom(e,s,r){if(!this.active)return;let a=this.host.getBoundingClientRect(),n=(s??a.left+a.width/2)-a.left,i=(r??a.top+a.height/2)-a.top,o=this.screenToSvg(n,i),c=Math.exp(-e*.0016);this.view.scale=cn(this.view.scale*c,.02,80),this.view.tx=n-o[0]*this.view.scale,this.view.ty=i-o[1]*this.view.scale,this.applyTransform()}screenToSvg(e,s){return[(e-this.view.tx)/Math.max(1e-6,this.view.scale),(s-this.view.ty)/Math.max(1e-6,this.view.scale)]}applyTransform(){this.container&&(this.container.style.transform=`translate3d(${this.view.tx}px, ${this.view.ty}px, 0) scale(${this.view.scale})`)}hasCachedSvg(e){return!!this.svgCache.get(this.svgUrlForPage(e))?.template}pruneMountedWorldPages(e=new Set){if(this.mountedPages.size<=this.maxMountedWorldPages)return;let s=[...this.mountedPages.entries()].filter(([r])=>!e.has(r)).sort((r,a)=>(r[1].lastUsed||0)-(a[1].lastUsed||0));for(let[r,a]of s){if(this.mountedPages.size<=this.maxMountedWorldPages)break;a.container.remove(),this.mountedPages.delete(r)}}pruneSvgCache(){let e=[...this.svgCache.entries()].filter(([,a])=>a?.template);if(e.length<=this.maxCachedSvgPages)return;let s=new Set([...this.mountedPages.values()].map(a=>this.svgUrlForPage(a.page)));this.activePage&&s.add(this.svgUrlForPage(this.activePage));let r=e.filter(([a])=>!s.has(a)).sort((a,n)=>(a[1].lastUsed||0)-(n[1].lastUsed||0));for(let[a]of r){if([...this.svgCache.values()].filter(n=>n?.template).length<=this.maxCachedSvgPages)break;this.svgCache.delete(a)}}updateCacheStats(){let e=[...this.svgCache.values()].filter(r=>r?.template);this.lastStats.cachedSvgPages=e.length,this.lastStats.cachedSvgBytes=e.reduce((r,a)=>r+(a.byteLength||0),0);let s=performance?.memory;this.lastStats.heapMb=s?.usedJSHeapSize?s.usedJSHeapSize/1048576:null}};function Nx(t,e,s){for(let n of[...t.querySelectorAll("*")]){if(Tx.has(n.localName.toLowerCase())){n.remove();continue}for(let i of[...n.attributes]){let o=i.name,c=o.toLowerCase(),l=i.value||"";if(c.startsWith("on")){n.removeAttribute(o);continue}if((c==="href"||c==="xlink:href"||c==="src")&&kf(l)){if((c==="href"||c==="xlink:href")&&n.localName.toLowerCase()==="image"&&Vx(l))continue;n.removeAttribute(o);continue}c==="style"&&n.setAttribute(o,qx(l))}}let r=`prism-${Ro(s)}-`,a=new Map;for(let n of t.querySelectorAll("[id]")){let i=n.getAttribute("id"),o=`${r}${Ro(i)}`;a.set(i,o),n.setAttribute("id",o)}for(let n of t.querySelectorAll("*"))for(let i of[...n.attributes]){let o=i.name.toLowerCase(),c=i.value||"";Ax.has(o)&&(c.startsWith("#")&&a.has(c.slice(1))?c=`#${a.get(c.slice(1))}`:Hx(c)&&(c=new URL(c,e).toString())),c=Wx(c,a),n.setAttribute(i.name,c)}}function pf(t,e,s){let r=new Map,a=new Map,n=new Map,i=[];for(let d of s){let f=Ox(d,e);i.push(f),a.set(f.stableKey,f),n.set(Number(f.id||0),f);for(let b of Px(f))r.has(b)||r.set(b,[]),r.get(b).push(f)}let o=new Map,c=new Map,l=new Map;for(let d of i)l.set(d.stableKey,d);for(let d of t.querySelectorAll("[data-uuid], [data-element-key], [data-primitive], [data-ref], [data-pin], [data-object-id], [data-designator], [data-component]")){let f=Cx(d,r,e);if(f&&!xf(f)||!f&&!Kx(d))continue;let b=Fx(d,e),m=f?.stableKey||b,p=f?.netUid||"",u=f?.netName||"";d.classList.add("prism-feature"),d.dataset.featureKey=m,d.dataset.sourceId=f?.sourceId||d.dataset.uuid||d.dataset.elementKey||"",d.dataset.role=f?.kind||d.dataset.primitive||d.dataset.ref||"feature",f?.id&&(d.dataset.featureId=String(f.id)),p&&(d.dataset.netUid=p),u&&(d.dataset.netName=u),d.id||(d.id=`prism-feature-${Ro(m)}`),wf(o,m,d),l.set(m,f||{id:0,stableKey:m,kind:d.dataset.role,sourceId:d.dataset.sourceId,sheetInstancePath:e.sheetInstancePath||""}),p&&wf(c,p,d)}for(let[d,f]of o){let b=l.get(d),m=vf(f);b&&m&&(b.domBoundsMm=Dx(b.boundsMm,m))}return{featureToElements:o,netToElements:c,featureByKey:l,byId:n,bySource:r,features:i}}function Cx(t,e,s){let a=[t.dataset.uuid,t.dataset.elementKey,t.dataset.sourceId,t.dataset.objectId,t.dataset.componentUid,t.dataset.componentUuid,t.dataset.ref&&`${t.dataset.ref}:${t.dataset.pin||""}`].filter(Boolean).flatMap(i=>e.get(i)||[]);if(!a.length)return null;let n=String(t.dataset.primitive||t.dataset.ref||t.dataset.pin||"").toLowerCase();return a.map(i=>({feature:i,score:Bx(i,n,s)})).sort((i,o)=>o.score-i.score)[0].feature}function Bx(t,e,s){let r=0,a=String(t.kind||"").toLowerCase();return t.sheetInstancePath===s.sheetInstancePath&&(r+=20),t.netUid&&(r+=4),e&&a.includes(e)&&(r+=8),e==="symbol"&&a==="symbol_body"&&(r+=12),(e==="label"||e==="port")&&(a.includes("label")||a.includes("port"))&&(r+=12),e==="sheet"&&a==="sheet"&&(r+=12),a!=="record"&&(r+=2),a.includes("pin")&&(r+=2),r}function Ox(t,e){let s=t.sourceId||t.sourceUid||t.uuid||t.objectId||t.stableKey||"";return{...t,id:Number(t.id||0),sourceId:s,stableKey:t.stableKey||`${e.sheetInstancePath||e.id}|${s}|0|${t.kind||"feature"}|0`,sheetInstancePath:t.sheetInstancePath||e.sheetInstancePath||""}}function Px(t){let e=new Set([t.sourceId,t.sourceUid,t.uuid,t.objectId,t.stableKey].filter(Boolean).map(String));return t.reference&&t.pinNumber&&e.add(`${t.reference}:${t.pinNumber}`),t.componentDesignator&&e.add(t.componentDesignator),t.reference&&e.add(t.reference),[...e]}function Fx(t,e){let s=t.dataset.uuid||t.dataset.elementKey||t.dataset.objectId||t.dataset.ref||t.id||"svg",r=t.dataset.primitive||t.dataset.role||t.localName||"feature";return`${e.sheetInstancePath||e.id}|${s}|0|${r}|0`}function Lx(t){let e=document.createElementNS(wr,"style");e.textContent=`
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
  `,t.prepend(e)}function bf(t){let e=document.createElementNS(wr,"g");return e.setAttribute("class","prism-svg-net-overlay"),e.setAttribute("data-prism-overlay","net-highlight"),t.append(e),e}function gf(t){let e=document.createElementNS(wr,"g");return e.setAttribute("class","prism-svg-selection-overlay"),e.setAttribute("data-prism-overlay","selection"),e.style.pointerEvents="none",t.append(e),e}function jx(t){let e=t.cloneNode(!0);e.removeAttribute("id"),e.removeAttribute("data-feature-key"),e.removeAttribute("data-net-uid"),e.removeAttribute("data-net-name"),e.classList.add("prism-svg-net-overlay-clone");for(let s of[e,...Array.from(e.querySelectorAll?.("*")||[])])s instanceof SVGElement&&(s.removeAttribute("filter"),s.style.pointerEvents="none",s.style.stroke="#18ef52",s.style.fill="none",s.style.opacity="0.98",s.style.vectorEffect="non-scaling-stroke");return e}function vf(t){let e=null;for(let s of t)if(s.getBBox)try{let r=s.getBBox(),a=[r.x,r.y,r.x+r.width,r.y+r.height];e=e?[Math.min(e[0],a[0]),Math.min(e[1],a[1]),Math.max(e[2],a[2]),Math.max(e[3],a[3])]:a}catch{}return e}function Dx(t,e){return t?e?[Math.min(t[0],e[0]),Math.min(t[1],e[1]),Math.max(t[2],e[2]),Math.max(t[3],e[3])]:t:e}function ln(t,e){let s=t.getAttribute("viewBox");if(s){let r=s.trim().split(/[\s,]+/).map(Number);if(r.length===4&&r.every(Number.isFinite))return r}return[0,0,e.sourceWidthMm||e.widthMm||1,e.sourceHeightMm||e.heightMm||1]}function mf(){return{featureToElements:new Map,netToElements:new Map,featureByKey:new Map,byId:new Map,bySource:new Map,features:[]}}function Ux(t){let e=t?.container?.getBoundingClientRect?.();if(!t?.svg||!t?.page||!e?.width||!e?.height)return .1;let s=ln(t.svg,t.page);return Math.max(s[2]/e.width,s[3]/e.height)}function zx(t){let e=String(t?.kind||"").toLowerCase(),s=String(t?.semanticRole||"").toLowerCase(),r=`${t?.sourceId||""} ${t?.objectId||""} ${t?.text||""}`.toLowerCase();return e.includes("page")||s.includes("page")||e.includes("background")||s.includes("background")||r.includes("background")||r.includes("sheet_header")||r.includes("sheet header")||r.includes("drawing-sheet")}function Gx(t){let e=String(t?.kind||t?.semanticRole||"").toLowerCase();return e.includes("pin")?90:e.includes("label")||e.includes("port")?78:e.includes("wire")||e.includes("bus")||e.includes("junction")?70:e.includes("symbol")||e.includes("component")?54:e.includes("image")?30:20}function xf(t){if(!t||zx(t))return!1;let e=String(t.kind||t.semanticRole||"").toLowerCase();return["pin","label","port","wire","bus","junction","no_connect","symbol","component","sheet","image","text"].some(s=>e.includes(s))}function Kx(t){let e=`${t?.dataset?.primitive||""} ${t?.dataset?.ref||""} ${t?.dataset?.role||""} ${t?.dataset?.objectId||""} ${t?.dataset?.text||""}`.toLowerCase();return!e||e.includes("background")||e.includes("sheet_header")||e.includes("sheet header")||e.includes("drawing-sheet")?!1:["pin","label","port","wire","bus","junction","no_connect","symbol","component","sheet","image","text"].some(s=>e.includes(s))}function yf(t){return String(t?.kind||t?.feature?.kind||"").toLowerCase()==="sheet"}function wf(t,e,s){t.has(e)||t.set(e,[]),t.get(e).push(s)}function kf(t){let e=String(t||"").trim().toLowerCase();return!e||e.startsWith("#")?!1:e.startsWith("javascript:")||e.startsWith("data:")||e.startsWith("http://")||e.startsWith("https://")}function Vx(t){return/^data:image\/(?:png|jpe?g|gif|webp);base64,[a-z0-9+/=\s]+$/i.test(String(t||"").trim())}function Hx(t){let e=String(t||"").trim();return e&&!e.startsWith("#")&&!/^[a-z][a-z0-9+.-]*:/i.test(e)}function qx(t){return String(t||"").replace(/url\(([^)]+)\)/gi,(e,s)=>{let r=s.trim().replace(/^['"]|['"]$/g,"");return kf(r)?"none":e})}function Wx(t,e){let s=String(t||"");return s=s.replace(/url\(#([^)]+)\)/g,(r,a)=>e.has(a)?`url(#${e.get(a)})`:r),s=s.replace(/^#(.+)$/,(r,a)=>e.has(a)?`#${e.get(a)}`:r),s}function Ro(t){return String(t||"").trim().replace(/[^a-zA-Z0-9_-]+/g,"-").replace(/^-+|-+$/g,"").slice(0,96)||"item"}function cn(t,e,s){return Math.max(e,Math.min(s,t))}function Ef(t,e,s,r){let{right:a,up:n,back:i}=t.basis(),o=Math.tan(t.fov/2),c=ze(t.focus,Be(i,t.distance)),l=rt(ze(ze(Be(i,-1),Be(a,e*o*r)),Be(n,s*o)));return{origin:c,direction:l}}function Tf(t,e,s){let r=Af(Array.from(t,Number));if(!r)return null;let a=l=>{let d=[0,1,2,3].map(f=>r[f]*e+r[4+f]*s+r[8+f]*l+r[12+f]);return d.slice(0,3).map(f=>f/d[3])},n=a(1),o=a(0).map((l,d)=>l-n[d]),c=Math.hypot(...o);return c>0?{origin:n,direction:o.map(l=>l/c)}:null}function Af(t){let e=new Array(16);e[0]=t[5]*t[10]*t[15]-t[5]*t[11]*t[14]-t[9]*t[6]*t[15]+t[9]*t[7]*t[14]+t[13]*t[6]*t[11]-t[13]*t[7]*t[10],e[4]=-t[4]*t[10]*t[15]+t[4]*t[11]*t[14]+t[8]*t[6]*t[15]-t[8]*t[7]*t[14]-t[12]*t[6]*t[11]+t[12]*t[7]*t[10],e[8]=t[4]*t[9]*t[15]-t[4]*t[11]*t[13]-t[8]*t[5]*t[15]+t[8]*t[7]*t[13]+t[12]*t[5]*t[11]-t[12]*t[7]*t[9],e[12]=-t[4]*t[9]*t[14]+t[4]*t[10]*t[13]+t[8]*t[5]*t[14]-t[8]*t[6]*t[13]-t[12]*t[5]*t[10]+t[12]*t[6]*t[9],e[1]=-t[1]*t[10]*t[15]+t[1]*t[11]*t[14]+t[9]*t[2]*t[15]-t[9]*t[3]*t[14]-t[13]*t[2]*t[11]+t[13]*t[3]*t[10],e[5]=t[0]*t[10]*t[15]-t[0]*t[11]*t[14]-t[8]*t[2]*t[15]+t[8]*t[3]*t[14]+t[12]*t[2]*t[11]-t[12]*t[3]*t[10],e[9]=-t[0]*t[9]*t[15]+t[0]*t[11]*t[13]+t[8]*t[1]*t[15]-t[8]*t[3]*t[13]-t[12]*t[1]*t[11]+t[12]*t[3]*t[9],e[13]=t[0]*t[9]*t[14]-t[0]*t[10]*t[13]-t[8]*t[1]*t[14]+t[8]*t[2]*t[13]+t[12]*t[1]*t[10]-t[12]*t[2]*t[9],e[2]=t[1]*t[6]*t[15]-t[1]*t[7]*t[14]-t[5]*t[2]*t[15]+t[5]*t[3]*t[14]+t[13]*t[2]*t[7]-t[13]*t[3]*t[6],e[6]=-t[0]*t[6]*t[15]+t[0]*t[7]*t[14]+t[4]*t[2]*t[15]-t[4]*t[3]*t[14]-t[12]*t[2]*t[7]+t[12]*t[3]*t[6],e[10]=t[0]*t[5]*t[15]-t[0]*t[7]*t[13]-t[4]*t[1]*t[15]+t[4]*t[3]*t[13]+t[12]*t[1]*t[7]-t[12]*t[3]*t[5],e[14]=-t[0]*t[5]*t[14]+t[0]*t[6]*t[13]+t[4]*t[1]*t[14]-t[4]*t[2]*t[13]-t[12]*t[1]*t[6]+t[12]*t[2]*t[5],e[3]=-t[1]*t[6]*t[11]+t[1]*t[7]*t[10]+t[5]*t[2]*t[11]-t[5]*t[3]*t[10]-t[9]*t[2]*t[7]+t[9]*t[3]*t[6],e[7]=t[0]*t[6]*t[11]-t[0]*t[7]*t[10]-t[4]*t[2]*t[11]+t[4]*t[3]*t[10]+t[8]*t[2]*t[7]-t[8]*t[3]*t[6],e[11]=-t[0]*t[5]*t[11]+t[0]*t[7]*t[9]+t[4]*t[1]*t[11]-t[4]*t[3]*t[9]-t[8]*t[1]*t[7]+t[8]*t[3]*t[5],e[15]=t[0]*t[5]*t[10]-t[0]*t[6]*t[9]-t[4]*t[1]*t[10]+t[4]*t[2]*t[9]+t[8]*t[1]*t[6]-t[8]*t[2]*t[5];let s=t[0]*e[0]+t[1]*e[4]+t[2]*e[8]+t[3]*e[12];return Math.abs(s)<1e-30?null:e.map(r=>r/s)}function Mf(t,e){return[0,1,2].map(s=>t[s]*e[0]+t[4+s]*e[1]+t[8+s]*e[2]+t[12+s])}function Sf(t,e){return[0,1,2].map(s=>t[s]*e[0]+t[4+s]*e[1]+t[8+s]*e[2])}function Xx(t,e,s){let r=-1/0,a=1/0;for(let n=0;n<3;n+=1){if(Math.abs(e[n])<1e-15){if(t[n]<s[n]||t[n]>s[n+3])return!1;continue}let i=(s[n]-t[n])/e[n],o=(s[n+3]-t[n])/e[n];r=Math.max(r,Math.min(i,o)),a=Math.min(a,Math.max(i,o))}return a>=Math.max(r,0)}function $x(t,e,s){let r=null;for(let a of t){if(a.bounds&&!Xx(e,s,a.bounds))continue;let n=a.position,i=a.indices,o=i?i.length:n.length/3;for(let c=0;c+2<o;c+=3){let l=(i?i[c]:c)*3,d=(i?i[c+1]:c+1)*3,f=(i?i[c+2]:c+2)*3,b=[n[d]-n[l],n[d+1]-n[l+1],n[d+2]-n[l+2]],m=[n[f]-n[l],n[f+1]-n[l+1],n[f+2]-n[l+2]],p=at(s,m),u=lt(b,p);if(Math.abs(u)<1e-18)continue;let g=[e[0]-n[l],e[1]-n[l+1],e[2]-n[l+2]],h=lt(g,p)/u;if(h<0||h>1)continue;let y=at(g,b),w=lt(s,y)/u;if(w<0||h+w>1)continue;let v=lt(m,y)/u;v>1e-12&&(!r||v<r.t)&&(r={t:v,normal:at(b,m)})}}return r}function _f(t,e){let s=null;for(let r of t){let a=Af(r.matrix);if(!a)continue;let n=Mf(a,e.origin),i=Sf(a,e.direction),o=$x(r.primitives,n,i);if(!o)continue;let c=Mf(r.matrix,ze(n,Be(i,o.t))),l=Math.hypot(...c.map((b,m)=>b-e.origin[m]));if(s&&l>=s.distance)continue;let d=[a[0],a[4],a[8],0,a[1],a[5],a[9],0,a[2],a[6],a[10],0,0,0,0,1],f=rt(Sf(d,o.normal));lt(f,e.direction)>0&&(f=Be(f,-1)),s={key:r.key,point:c,normal:f,distance:l}}return s?{key:s.key,point:s.point,normal:s.normal}:null}function Rf(t,e,s=0){return[t/1e3,-e/1e3,s]}function Yx({rotation:t=0,mirror:e=!1,tilt:s=0}){let r=e?[-1,0,0]:[1,0,0],a=[0,1,0],n=e?[0,0,-1]:[0,0,1],i=Math.cos(t),o=Math.sin(t),c=r.map((p,u)=>i*p+o*a[u]),l=a.map((p,u)=>-o*r[u]+i*p),d=Math.cos(s),f=Math.sin(s),b=n.map((p,u)=>d*p-f*l[u]),m=l.map((p,u)=>f*n[u]+d*p);return{right:c,up:m,back:b}}function Co(t,e,s,r,a=0){let{up:n,back:i}=Yx(t),o=Rf(t.center[0],t.center[1],a),c=r*3,l=o.map((b,m)=>b+i[m]*c),d=1/(t.zoom*1e3),f=ha(e*d,s*d,-r*40,r*40);return Ot(f,fa(l,o,n))}function Jx(t,e,s,r){let[a,n,i]=r,o=t[0]*a+t[4]*n+t[8]*i+t[12],c=t[1]*a+t[5]*n+t[9]*i+t[13],l=t[3]*a+t[7]*n+t[11]*i+t[15];return l>0?[(o/l+1)/2*e,(1-c/l)/2*s]:null}function vr(t){let e=t[0]*1e3,s=t[3]*1e3,r=-t[4]*1e3,a=-t[1]*1e3;return{box:{x:e,y:r,w:s-e,h:a-r},bottom:t[2]+t[5]<0}}function Bo(t,e){return t?e?t[2]:t[5]:0}function Nf(t,e,s,r,a){let n=Pt(t),i=Co(e,s,r,n,e.focusZ??0);return Jx(i,s,r,Rf(a[0],a[1],e.focusZ??0))}var Qx=([t,e,s,r])=>({x:Math.min(t,s),y:Math.min(e,r),w:Math.abs(s-t),h:Math.abs(r-e)}),No=t=>[t.x+t.w/2,t.y+t.h/2],If=new WeakMap;function Zx(t,e){let s=If.get(t);if(s)return s;let r=new Map,a=new Map;for(let c of t.features.values()){if(c.sourceUid&&r.set(String(c.sourceUid),c),c.kind!=="pad")continue;let l=/^(.*):pad:\d+:(.+)$/.exec(String(c.sourceUid||""));if(!l)continue;let d=`${l[1]}\0${l[2]}`;a.has(d)||a.set(d,[]),a.get(d).push(c)}let n=new Map;for(let c of e?.physical_objects||[])c.kind==="footprint_body"&&c.designator&&c.bbox_mm?.length===4&&n.set(c.designator,c);let i=new Map((e?.physical_objects||[]).map(c=>[c.uid,c])),o={bySource:r,padsByFootprintPin:a,bodies:n,objects:i};return If.set(t,o),o}function Cf({scene:t,topology:e},s,r){let a=String(s),n=t.componentFeatures.get(a);if(!n)return null;let i=Zx(t,e),o=t.features.get(Number(n.featureId)),c=i.bodies.get(a),l=o?.bounds?vr(o.bounds).box:c?Qx(c.bbox_mm.map(Number)):null,d=o?.bounds?vr(o.bounds).bottom:String(c?.layer||"").startsWith("B."),f=null;if(r!=null&&r!==""){let m=(e?.terminals||[]).find(u=>u.designator===a&&String(u.pin)===String(r)),p=m?.pcb_pad_id?i.objects.get(m.pcb_pad_id):null;if(f=p?.source_ids?.[0]&&i.bySource.get(String(p.source_ids[0]))||null,!f){let u=i.padsByFootprintPin.get(`${n.footprint}\0${r}`)||[],g=l?No(l):null,h=1/0;for(let y of u){let w=No(vr(y.bounds).box),v=g?Math.hypot(w[0]-g[0],w[1]-g[1]):0;v<h&&([h,f]=[v,y])}}}let b=f?.bounds?vr(f.bounds).box:null;return!l&&b&&(l=b,d=vr(f.bounds).bottom),l?{reference:a,pin:f?String(r):null,focus:l,anchor:No(b||l),anchorBox:b,bottom:d,surfaceZ:Bo(t.runtimeBounds,d)}:null}var un=class{#e=new Map;constructor(e=3e3){this.ttlMs=e}get size(){return this.#e.size}record(e,s,r){this.#e.set(e,{matrix:s,at:r})}release(e){this.#e.delete(e)}clear(){this.#e.clear()}active(e){let s=[];for(let[r,a]of this.#e)e-a.at>this.ttlMs?this.#e.delete(r):s.push(a.matrix);return s}};var bn=1.5*1024*1024*1024;function Oo(t){let e=Number(t);return Number.isFinite(e)&&e>0?e:bn}function Bf(t,e){if(e.netName||e.netUid){let s=e.netUid&&t.find(r=>r.uid===e.netUid)||e.netName&&hs(t,e.netName);return s?{kind:"net",id:Number(s.id)}:{kind:"unresolved"}}return e.netId?{kind:"net",id:Number(e.netId)}:e.featureId?{kind:"feature",id:Number(e.featureId)}:e.reference?{kind:"component",reference:String(e.reference)}:{kind:"board"}}function Of(t,e){if(!t||!e||t.occurrence!=null)return!1;let s=r=>String(r??"");return t.reference||e.reference?s(t.reference)===s(e.reference)&&s(t.pin)===s(e.pin):t.featureId&&e.featureId?Number(t.featureId)===Number(e.featureId):t.netName&&e.netName?s(t.netName)===s(e.netName):t.netCode&&e.netCode?Number(t.netCode)===Number(e.netCode):!1}function Pf(t,e){if(e.kind==="net")t.selectNet(e.id,!0);else if(e.kind==="feature")t.selectFeature(e.id,!0);else if(e.kind==="component")t.selectComponent(e.reference,!0);else return!1;return!0}function Ff(t,e){return e&&!t?"enter":!e&&t?"leave":null}function e1(t){return(Array.isArray(t)?t:[]).map((e,s)=>{let r=Ai(e?.color??_s[s%_s.length]);return{key:String(e?.key??s),mark:r,color:`#${(r&16777215).toString(16).padStart(6,"0")}`,members:(Array.isArray(e?.members)?e.members:[]).filter(a=>a&&typeof a.occurrence=="string"&&typeof a.net=="string")}})}function Po(){return{selection:null,gpuBudget:null}}var t1=Object.freeze(["setSelection","resize","getViewState","setLayerVisible","applyLayerPreset","setShowBoard","setShowComponents","setShowPlaceholders","setRealisticColors","setBoardLayerVisible","setSeparation","showNetLayers","setNetIsolation","setStatsOverlay","getStats","setLodOverride","setGpuBudget","pickAt","projectComponent","projectPoint"]),fn=class{#e=null;constructor(e=Po()){this.shared=e}get attachedPort(){return this.#e}get port(){let e=this.#e;return e?.isCurrent?.()===!1?null:e}attach(e){if(!e)throw new TypeError("A mode controller attaches to a mounted scene port");this.detach(),this.#e=e,this.replay(e)}detach(){let e=this.#e;this.#e=null,this.release(),e?.dispose?.()}replay(){}release(){}setSelection(e){this.shared.selection=e||null;let s=this.port;s?.takeEcho?.(this.shared.selection)||s&&s.quietly(()=>this.applySelection(s,this.shared.selection))}setGpuBudget(e){this.shared.gpuBudget=e,this.port?.setGpuBudget(Oo(e))}resize(){this.port?.resize()}getViewState(){return this.port?.getViewState()??null}setLayerVisible(e,s,r=null){this.port?.setLayerVisible(e,s,r)}applyLayerPreset(e,s=null){this.port?.applyLayerPreset(e,s)}setShowBoard(e){this.port?.setShowBoard(e)}setShowComponents(e){this.port?.setShowComponents(e)}setShowPlaceholders(e){this.port?.setShowPlaceholders(e)}setRealisticColors(e){this.port?.setRealisticColors(e)}setBoardLayerVisible(e,s,r){this.port?.setBoardLayerVisible(e,s,r)}setSeparation(e,s=null){this.port?.setSeparation(e,s)}showNetLayers(){this.port?.showNetLayers()}setNetIsolation(e){this.port?.setNetIsolation(e)}setStatsOverlay(e){this.port?.setStatsOverlay(e)}getStats(){return this.port?.stats()??null}setLodOverride(e){this.port?.setLodOverride(e)}pickAt(e,s){return Promise.resolve(this.port?.pickAt(e,s)??null)}projectComponent(e,s){return this.port?.projectComponent(e,s)??null}projectPoint(e,s){return this.port?.projectPoint(e,s)??null}},s1=Object.freeze(["setHighlightedNets","setHiddenComponents","getComponentReferences","setViewMode","renderInset","insetReady","insetSurfaceZ","releaseInset","insetTarget","projectInset","onSceneChange","insetStats","insetSettings","gpuIdle","loadAnalyticPack","setAnalyticOverlay","setAnalyticVectors","setAnalyticStyle","analyticColormaps","setAnalyticRelief","setClickSelect","analyticProbe","analyticAt","analyticStats","unloadAnalyticPack","loadMeshPack","meshPacks","setMeshPack","setMeshStyle","setMeshSelection","meshElement","meshElementAt","meshWorst","frameMeshElement","meshMarkers","meshStats","unloadMeshPack","cameraState","setCameraState"]),hn=class extends fn{#e=[];#r=null;#a="pcb";#n=new Set;#o=null;#t=null;#i=!0;#c=null;#l=new Map;#s={shown:null,style:null,selection:null};attach(e,{workspace:s="pcb"}={}){this.#a=s,super.attach(e)}replay(e){this.#o=e.onSceneChange?.(()=>this.#u())??null,this.#u(),e.setWorkspace(this.#a),this.#r&&e.setHiddenComponents(this.#r),this.shared.gpuBudget!=null&&e.setGpuBudget(Oo(this.shared.gpuBudget)),this.shared.selection&&e.quietly(()=>this.applySelection(e,this.shared.selection)),this.#e.length&&this.#d(e,this.#e),this.#t&&this.#f(e,this.#t),this.#l.size&&this.#h(e),this.#i||e.setClickSelect(!1)}async#f(e,s){await e.loadAnalyticPack(s.bytes,s.options),s.overlay&&e.setAnalyticOverlay(s.overlay),this.#c&&e.setAnalyticRelief(this.#c),s.style&&e.setAnalyticStyle(s.style),s.vectors&&e.setAnalyticVectors(s.vectors)}async#h(e){for(let[s,r]of this.#l)await e.loadMeshPack(r,{key:s});this.port===e&&(this.#s.style&&e.setMeshStyle(this.#s.style),this.#s.shown!=null&&e.setMeshPack(this.#s.shown),this.#s.selection!=null&&e.setMeshSelection(this.#s.selection))}release(){this.#o?.(),this.#o=null}applySelection(e,s){s?.occurrence!=null&&e.selectOccurrence(s.occurrence),s?Pf(e,Bf(e.nets(),s)):e.clearSelection()}setWorkspace(e){this.#a=e,this.port?.setWorkspace(e)}setHighlightedNets(e){this.#e=Array.isArray(e)?[...e]:[];let s=this.port;s&&this.#d(s,this.#e)}#d(e,s){let r=Al(e.nets(),s),a=e.anyEmphasis();e.setHighlightedNetIds(r);let n=e.anyEmphasis(),i=Ff(a,n);i==="enter"?e.showNetProbe():i==="leave"&&e.restoreVisibility(),e.isolating()&&n&&e.isolateLitNets()}setHiddenComponents(e){this.#r=Array.isArray(e)?[...e]:[],this.port?.setHiddenComponents(this.#r)}getComponentReferences(){return this.port?.getComponentReferences()??[]}setViewMode(e){this.port?.setViewMode(e)}renderInset(e,s,r){return!!this.port?.renderInset(e,s,r)}insetReady(){return!!this.port?.insetReady()}insetSurfaceZ(e){let s=this.port;return s?Bo(s.insetBoard().scene.runtimeBounds,!!e):0}releaseInset(e){this.port?.releaseInset(String(e))}insetTarget(e,s){let r=this.port;return r?Cf(r.insetBoard(),e,s):null}projectInset(e,s,r,a){let n=this.port;return n?Nf(n.insetBoard().scene.runtimeBounds,e,s,r,a):null}onSceneChange(e){return this.#n.add(e),()=>this.#n.delete(e)}#u(){for(let e of this.#n)e()}insetStats(){return this.port?.insetStats()??null}insetSettings(e){return this.port?.insetSettings(e)??null}gpuIdle(){return this.port?.gpuIdle()??Promise.resolve()}async loadAnalyticPack(e,s={}){let r=e instanceof Uint8Array?e:new Uint8Array(e);return this.#t={bytes:r,options:s,overlay:null,vectors:null,style:this.#t?.style??null},this.port?this.port.loadAnalyticPack(r,s):null}setAnalyticOverlay(e){return this.#t&&(this.#t.overlay=e),this.port?.setAnalyticOverlay(e)??null}setAnalyticVectors(e){return this.#t&&(this.#t.vectors=e),this.port?.setAnalyticVectors(e)??null}setAnalyticStyle(e){return this.#t&&(this.#t.style={...this.#t.style||{},...e}),this.port?.setAnalyticStyle(e)??null}analyticColormaps(){return this.port?.analyticColormaps()??null}setAnalyticRelief(e){return this.#c=e||null,this.port?.setAnalyticRelief(this.#c)??null}setClickSelect(e){this.#i=e!==!1,this.port?.setClickSelect(this.#i)}analyticProbe(e,s){return this.port?.analyticProbe(e,s)??null}analyticAt(e,s){return this.port?.analyticAt(e,s)??Promise.resolve(null)}analyticStats(){return this.port?.analyticStats()??null}unloadAnalyticPack(){this.#t=null,this.port?.unloadAnalyticPack()}cameraState(){return this.port?.cameraState()??null}setCameraState(e){return!!this.port?.setCameraState(e)}async loadMeshPack(e,s={}){let r=e instanceof Uint8Array?e.slice():new Uint8Array(e),a=this.port;if(!a){let i=String(s.key??`mesh ${this.#l.size+1}`);return this.#l.set(i,r),null}let n=await a.loadMeshPack(r,s);return n&&this.#l.set(n.key,r),n}meshPacks(){return this.port?.meshPacks()??[]}setMeshPack(e){return this.#s.shown=e??null,this.#s.selection=null,this.port?.setMeshPack(this.#s.shown)??null}setMeshStyle(e){return this.#s.style={...this.#s.style||{},...e||{}},this.port?.setMeshStyle(e)??null}setMeshSelection(e){this.#s.selection=Number.isInteger(e)?e:null,this.port?.setMeshSelection(this.#s.selection)}meshElement(e){return this.port?.meshElement(e)??null}meshElementAt(e,s){return this.port?.meshElementAt(e,s)??null}meshWorst(e){return this.port?.meshWorst(e)??[]}frameMeshElement(e,s){let r=!!this.port?.frameMeshElement(e,s);return r&&(this.#s.selection=Number(e)),r}meshMarkers(){return this.port?.meshMarkers()??[]}meshStats(){return this.port?.meshStats()??null}unloadMeshPack(e){this.#l.delete(String(e)),this.#s.shown===String(e)&&(this.#s.shown=null),this.port?.unloadMeshPack(e)}},r1=Object.freeze(["setSystemScene","setNetEmphasis","frameNetEmphasis","frameAll","frameBoard","frameParts","setMoveMode","setMoveSpace","previewPose","cancelMove","getMoveState","setAssemblyExplode","setMoveSnap","pickSurfaceAt","setRouteMode","setLabelsVisible","setHelpVisible","isHelpVisible","viewAxis"]),pn=class extends fn{#e=null;#r=null;#a=null;#n=!1;#o=!1;#t=0;#i={...rs};attach(e,{moveAllowed:s=!1}={}){this.#n=!!s,super.attach(e)}replay(e){this.shared.gpuBudget!=null&&e.setGpuBudget(Oo(this.shared.gpuBudget)),this.#e&&e.setSystemScene(this.#e),this.#r&&this.#c(e,this.#r),e.setMoveAllowed(this.#n),e.setRouteMode(this.#o),e.setAssemblyExplode(this.#t),e.setMoveSnap({...this.#i}),this.#a!=null&&e.setLabelsVisible(this.#a)}applySelection(e,s){if(!s){e.clearSelection();return}if(e.focusPlacement(s.occurrence)!=="board")return;let r=Bf(e.nets(),s);r.kind==="board"?e.selectBoardContext():Pf(e,r)}setSystemScene(e){this.#e=e||null,e&&this.port?.setSystemScene(e)}setNetEmphasis(e){this.#r=Array.isArray(e)?e:[];let s=this.port;return s?this.#c(s,this.#r):[]}#c(e,s){let r=e.anyEmphasis(),a=e.setEmphasisSets(e1(s));if(!a)return[];let n=e.anyEmphasis(),i=Ff(r,n);return i==="enter"?e.showNetProbe():i==="leave"&&(e.isolating()&&e.setNetIsolation(!1),e.restoreVisibility()),e.isolating()&&n&&e.isolateLitNets(),a}frameNetEmphasis(e=null,s=null){return this.port?.frameNetEmphasis(e,s)??!1}frameAll(){this.port?.frameAll()}frameBoard(e){return this.port?.frameBoard(e)??!1}frameParts(e){return this.port?.frameParts(e)??!1}setMoveAllowed(e){this.#n=!!e,this.port?.setMoveAllowed(this.#n)}setMoveMode(e,s){this.port?.setMoveMode(e,s)}setMoveSpace(e){this.port?.setMoveSpace(e)}setRouteMode(e){this.#o=!!e,this.port?.setRouteMode(this.#o)}previewPose(e){this.port?.previewPose(e)}cancelMove(){this.port?.cancelMove()}getMoveState(){return this.port?.getMoveState()??null}setAssemblyExplode(e){this.#t=Math.max(0,Math.min(1,Number(e)||0)),this.port?.setAssemblyExplode(this.#t)}setMoveSnap(e){this.#i=Ba(e,this.#i),this.port?.setMoveSnap({...this.#i})}pickSurfaceAt(e,s){return this.port?.pickSurfaceAt(e,s)??null}setLabelsVisible(e){this.#a=!!e,this.port?.setLabelsVisible(this.#a)}setHelpVisible(e){this.port?.setHelpVisible(e)}isHelpVisible(){return!!this.port?.isHelpVisible()}viewAxis(e,s=!1){this.port?.viewAxis(e,s)}};function Lf(t){let e=(s,r)=>{for(let a of s)Object.defineProperty(t,a,{configurable:!0,writable:!0,value(...n){return r(this)[a](...n)}})};e(t1,s=>s.activeMode),e(s1,s=>s.modes.board),e(r1,s=>s.modes.system)}var Fo=Object.freeze({viridis:["#440154","#482878","#3e4989","#31688e","#26828e","#1f9e89","#35b779","#6ece58","#b5de2b","#fde725"],inferno:["#000004","#1b0c41","#4a0c6b","#781c6d","#a52c60","#cf4446","#ed6925","#fb9b06","#f7d13d","#fcffa4"],magma:["#000004","#180f3d","#440f76","#721f81","#9e2f7f","#cd4071","#f1605d","#fd9668","#feca8d","#fcfdbf"],plasma:["#0d0887","#46039f","#7201a8","#9c179e","#bd3786","#d8576b","#ed7953","#fb9f3a","#fdca26","#f0f921"],cividis:["#00224e","#123570","#3b496c","#575d6d","#707173","#8a8678","#a59c74","#c3b369","#e1cc55","#fee838"],turbo:["#30123b","#4662d7","#36aaf9","#1ae4b6","#72fe5e","#c8ef34","#faba39","#f66b19","#ca2a04","#7a0403"],coolwarm:["#3b4cc0","#6788ee","#9abbff","#c9d7f0","#edd1c2","#f7a889","#e26952","#b40426"],ember:["#e0e3ed","#ff9e1f","#db141a"],ice:["#f4f7fb","#9ecae1","#2171b5","#08306b"],white:["#fafaf5","#fafaf5"],greys:["#f7f7f7","#bdbdbd","#737373","#252525"]}),it=256,ys=Object.freeze({fieldColormap:"viridis",arrowColormap:"ember",arrowDensity:70,arrowWidth:.07,arrowMinLength:.3,arrowOutline:[.05,.05,.07,.85]});function jf(t){let e=String(t).replace(/^#/,"");if(!/^[0-9a-fA-F]{6}$/.test(e))throw new TypeError(`colour ${t} is not #rrggbb`);return[0,2,4].map(s=>Number.parseInt(e.slice(s,s+2),16)/255)}function xr(t){if(Array.isArray(t)){if(t.length<2)throw new TypeError("a colormap needs two or more stops");return t.forEach(jf),[...t]}let e=Fo[t];if(!e)throw new TypeError(`unknown colormap ${t}`);return[...e]}function Os(t,e=it){let s=xr(t).map(jf),r=new Float32Array(e*4);for(let a=0;a<e;a++){let n=a/(e-1)*(s.length-1),i=Math.min(s.length-2,Math.floor(n)),o=n-i;for(let c=0;c<3;c++)r[a*4+c]=s[i][c]*(1-o)+s[i+1][c]*o;r[a*4+3]=1}return r}function Lo(t={},e=ys){let s={...e,...t||{}};xr(s.fieldColormap),xr(s.arrowColormap);let r=(a,n)=>{if(!(Number(s[a])>0&&Number(s[a])<=n))throw new RangeError(`${a} must be in (0, ${n}]`);s[a]=Number(s[a])};if(r("arrowDensity",400),r("arrowWidth",.5),r("arrowMinLength",1),!Array.isArray(s.arrowOutline)||s.arrowOutline.length!==4)throw new TypeError("arrowOutline is [r, g, b, a]");return s}var Ps=class{__destroy_into_raw(){let e=this.__wbg_ptr;return this.__wbg_ptr=0,Df.unregister(this),e}free(){let e=this.__destroy_into_raw();J.__wbg_analyticpack_free(e,0)}barrelRecords(){let e=J.analyticpack_barrelRecords(this.__wbg_ptr);return Ar.__wrap(e)}bindingJson(e){let s,r;try{let i=J.analyticpack_bindingJson(this.__wbg_ptr,e);var a=i[0],n=i[1];if(i[3])throw a=0,n=0,gn(i[2]);return s=a,r=n,Ir(a,n)}finally{J.__wbindgen_free(s,r,1)}}headerJson(){let e,s;try{let n=J.analyticpack_headerJson(this.__wbg_ptr);var r=n[0],a=n[1];if(n[3])throw r=0,a=0,gn(n[2]);return e=r,s=a,Ir(r,a)}finally{J.__wbindgen_free(e,s,1)}}lowerSlice(e,s){let r=c1(e,J.__wbindgen_malloc,J.__wbindgen_realloc),a=Rr,n=J.analyticpack_lowerSlice(this.__wbg_ptr,r,a,s);if(n[2])throw gn(n[1]);return _r.__wrap(n[0])}constructor(e){let s=o1(e,J.__wbindgen_malloc),r=Rr,a=J.analyticpack_new(s,r);if(a[2])throw gn(a[1]);return this.__wbg_ptr=a[0],Df.register(this,this.__wbg_ptr,this),this}operationNetIndices(e){let s=J.analyticpack_operationNetIndices(this.__wbg_ptr,e);var r=yt(s[0],s[1]).slice();return J.__wbindgen_free(s[0],s[1]*4,4),r}};Symbol.dispose&&(Ps.prototype[Symbol.dispose]=Ps.prototype.free);var Ar=class t{static __wrap(e){let s=Object.create(t.prototype);return s.__wbg_ptr=e,Uf.register(s,s.__wbg_ptr,s),s}__destroy_into_raw(){let e=this.__wbg_ptr;return this.__wbg_ptr=0,Uf.unregister(this),e}free(){let e=this.__destroy_into_raw();J.__wbg_barrelrecords_free(e,0)}floats(){let e=J.barrelrecords_floats(this.__wbg_ptr);var s=mn(e[0],e[1]).slice();return J.__wbindgen_free(e[0],e[1]*4,4),s}skipped(){return J.barrelrecords_skipped(this.__wbg_ptr)>>>0}words(){let e=J.barrelrecords_words(this.__wbg_ptr);var s=yt(e[0],e[1]).slice();return J.__wbindgen_free(e[0],e[1]*4,4),s}};Symbol.dispose&&(Ar.prototype[Symbol.dispose]=Ar.prototype.free);var _r=class t{static __wrap(e){let s=Object.create(t.prototype);return s.__wbg_ptr=e,zf.register(s,s.__wbg_ptr,s),s}__destroy_into_raw(){let e=this.__wbg_ptr;return this.__wbg_ptr=0,zf.unregister(this),e}free(){let e=this.__destroy_into_raw();J.__wbg_loweredslicerecords_free(e,0)}batches(){let e=J.loweredslicerecords_batches(this.__wbg_ptr);var s=yt(e[0],e[1]).slice();return J.__wbindgen_free(e[0],e[1]*4,4),s}contourEdgeOperations(){let e=J.loweredslicerecords_contourEdgeOperations(this.__wbg_ptr);var s=yt(e[0],e[1]).slice();return J.__wbindgen_free(e[0],e[1]*4,4),s}contourEdges(){let e=J.loweredslicerecords_contourEdges(this.__wbg_ptr);var s=mn(e[0],e[1]).slice();return J.__wbindgen_free(e[0],e[1]*4,4),s}covers(){let e=J.loweredslicerecords_covers(this.__wbg_ptr);var s=yt(e[0],e[1]).slice();return J.__wbindgen_free(e[0],e[1]*4,4),s}cutIndices(){let e=J.loweredslicerecords_cutIndices(this.__wbg_ptr);var s=yt(e[0],e[1]).slice();return J.__wbindgen_free(e[0],e[1]*4,4),s}edgeCuts(){let e=J.loweredslicerecords_edgeCuts(this.__wbg_ptr);var s=yt(e[0],e[1]).slice();return J.__wbindgen_free(e[0],e[1]*4,4),s}fanVertices(){let e=J.loweredslicerecords_fanVertices(this.__wbg_ptr);var s=mn(e[0],e[1]).slice();return J.__wbindgen_free(e[0],e[1]*4,4),s}outlineEdges(){let e=J.loweredslicerecords_outlineEdges(this.__wbg_ptr);var s=mn(e[0],e[1]).slice();return J.__wbindgen_free(e[0],e[1]*4,4),s}outlineShapes(){let e=J.loweredslicerecords_outlineShapes(this.__wbg_ptr);var s=yt(e[0],e[1]).slice();return J.__wbindgen_free(e[0],e[1]*4,4),s}shapeCuts(){let e=J.loweredslicerecords_shapeCuts(this.__wbg_ptr);var s=yt(e[0],e[1]).slice();return J.__wbindgen_free(e[0],e[1]*4,4),s}shapes(){let e=J.loweredslicerecords_shapes(this.__wbg_ptr);var s=yt(e[0],e[1]).slice();return J.__wbindgen_free(e[0],e[1]*4,4),s}statsJson(){let e,s;try{let r=J.loweredslicerecords_statsJson(this.__wbg_ptr);return e=r[0],s=r[1],Ir(r[0],r[1])}finally{J.__wbindgen_free(e,s,1)}}subtractShapes(){return J.loweredslicerecords_subtractShapes(this.__wbg_ptr)>>>0}};Symbol.dispose&&(_r.prototype[Symbol.dispose]=_r.prototype.free);function a1(){return{__proto__:null,"./prism_kicad_analytic_bg.js":{__proto__:null,__wbg___wbindgen_throw_bb96b2010945f0bc:function(e,s){throw new Error(Ir(e,s))},__wbindgen_cast_0000000000000001:function(e,s){return Ir(e,s)},__wbindgen_init_externref_table:function(){let e=J.__wbindgen_externrefs,s=e.grow(4);e.set(0,void 0),e.set(s+0,void 0),e.set(s+1,null),e.set(s+2,!0),e.set(s+3,!1)}}}}var Df=typeof FinalizationRegistry>"u"?{register:()=>{},unregister:()=>{}}:new FinalizationRegistry(t=>J.__wbg_analyticpack_free(t,1)),Uf=typeof FinalizationRegistry>"u"?{register:()=>{},unregister:()=>{}}:new FinalizationRegistry(t=>J.__wbg_barrelrecords_free(t,1)),zf=typeof FinalizationRegistry>"u"?{register:()=>{},unregister:()=>{}}:new FinalizationRegistry(t=>J.__wbg_loweredslicerecords_free(t,1));function mn(t,e){return t=t>>>0,n1().subarray(t/4,t/4+e)}function yt(t,e){return t=t>>>0,i1().subarray(t/4,t/4+e)}var kr=null;function n1(){return(kr===null||kr.byteLength===0)&&(kr=new Float32Array(J.memory.buffer)),kr}function Ir(t,e){return d1(t>>>0,e)}var Mr=null;function i1(){return(Mr===null||Mr.byteLength===0)&&(Mr=new Uint32Array(J.memory.buffer)),Mr}var Sr=null;function Er(){return(Sr===null||Sr.byteLength===0)&&(Sr=new Uint8Array(J.memory.buffer)),Sr}function o1(t,e){let s=e(t.length*1,1)>>>0;return Er().set(t,s/1),Rr=t.length,s}function c1(t,e,s){if(s===void 0){let o=Tr.encode(t),c=e(o.length,1)>>>0;return Er().subarray(c,c+o.length).set(o),Rr=o.length,c}let r=t.length,a=e(r,1)>>>0,n=Er(),i=0;for(;i<r;i++){let o=t.charCodeAt(i);if(o>127)break;n[a+i]=o}if(i!==r){i!==0&&(t=t.slice(i)),a=s(a,r,r=i+t.length*3,1)>>>0;let o=Er().subarray(a+i,a+r),c=Tr.encodeInto(t,o);i+=c.written,a=s(a,r,i,1)>>>0}return Rr=i,a}function gn(t){let e=J.__wbindgen_externrefs.get(t);return J.__externref_table_dealloc(t),e}var yn=new TextDecoder("utf-8",{ignoreBOM:!0,fatal:!0});yn.decode();var l1=2146435072,jo=0;function d1(t,e){return jo+=e,jo>=l1&&(yn=new TextDecoder("utf-8",{ignoreBOM:!0,fatal:!0}),yn.decode(),jo=e),yn.decode(Er().subarray(t,t+e))}var Tr=new TextEncoder;"encodeInto"in Tr||(Tr.encodeInto=function(t,e){let s=Tr.encode(t);return e.set(s),{read:t.length,written:s.length}});var Rr=0,u1,f1,J;function h1(t,e){return f1=t,J=t.exports,u1=e,kr=null,Mr=null,Sr=null,J.__wbindgen_start(),J}async function p1(t,e){if(typeof Response=="function"&&t instanceof Response){if(!t.ok)throw new Error(`failed to fetch Wasm: ${t.status} ${t.statusText} fetching '${t.url}'`);if(typeof WebAssembly.instantiateStreaming=="function")try{return await WebAssembly.instantiateStreaming(t,e)}catch(a){if(s(t.type)&&t.headers.get("Content-Type")!=="application/wasm")console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n",a);else throw a}let r=await t.arrayBuffer();return await WebAssembly.instantiate(r,e)}else{let r=await WebAssembly.instantiate(t,e);return r instanceof WebAssembly.Instance?{instance:r,module:t}:r}function s(r){switch(r){case"basic":case"cors":case"default":return!0}return!1}}async function Gf(t){if(J!==void 0)return J;t!==void 0&&(Object.getPrototypeOf(t)===Object.prototype?{module_or_path:t}=t:console.warn("using deprecated parameters for the initialization function; pass a single object instead")),t===void 0&&(t=new URL("prism_kicad_analytic_bg.wasm",import.meta.url));let e=a1();(typeof t=="string"||typeof Request=="function"&&t instanceof Request||typeof URL=="function"&&t instanceof URL)&&(t=fetch(t));let{instance:s,module:r}=await p1(await t,e);return h1(s,r)}var Kf={schema:"prism.vendored_wasm.a0",purpose:"Reads materialization packs (kicad_monkey.materialization.a1 and a0) in the browser and lowers their slices for the analytic renderer.",source:{repository:"this repository",crate:"prism-kicad-wasm",native_src_rs_tree:"d8f684e585bc47d497a1be2034e52cb86ae3c61f",license:"MIT"},build:{target:"wasm32-unknown-unknown",profile:"release",features:["materialization"],wasm_bindgen:"0.2.127",rustc:"rustc 1.98.0 (88d9e12ae 2026-08-18)",command:"node scripts/build-analytic-wasm.mjs"},files:{"prism_kicad_analytic.js":"c93b31ad6ad5e7bc4ef2b0e658e1f514c81a9124dfc6a42db5ea1c5fa96d5fd9","prism_kicad_analytic_bg.wasm":"ff0e82c8f0083a32dd47bd265aff6d4a3f0ce0972f8080d9144cc9fd1e410934"}};var Vf="prism-kicad-analytic.wasm",g1=Object.freeze(["kicad_monkey.materialization.a1","kicad_monkey.materialization.a0"]),ws=1e3,Do=null;function Fs(){return String(Kf.files?.["prism_kicad_analytic_bg.wasm"]||"").slice(0,16)}function Xf(){let t=Fs();try{return new URL(`${Vf}?v=${t}`,import.meta.url)}catch{return`/${Vf}?v=${t}`}}function m1(t=Xf()){return Do??=Gf({module_or_path:t}).catch(e=>{throw Do=null,e}),Do}function y1(t,e,s=ws){let r=t.lowerSlice(e,s);try{return{shapes:new Uint32Array(r.shapes()),subtractShapes:r.subtractShapes(),fanVertices:new Float32Array(r.fanVertices()),covers:new Uint32Array(r.covers()),batches:new Uint32Array(r.batches()),contourEdges:new Float32Array(r.contourEdges()),contourEdgeOperations:new Uint32Array(r.contourEdgeOperations()),shapeCuts:new Uint32Array(r.shapeCuts()),edgeCuts:new Uint32Array(r.edgeCuts()),cutIndices:new Uint32Array(r.cutIndices()),outlineEdges:new Float32Array(r.outlineEdges()),outlineShapes:new Uint32Array(r.outlineShapes()),stats:JSON.parse(r.statsJson())}}finally{r.free()}}function Nr(){return String(Xf())}async function Cr(t,{wasm:e}={}){await m1(e);let s=new Ps(t instanceof Uint8Array?t:new Uint8Array(t)),r=JSON.parse(s.headerJson());if(!g1.includes(r.schema))throw new Error(`unsupported materialization schema ${r.schema}`);return{header:r,lowerSlice(a,n=ws){return y1(s,a,n)},barrels(){let a=s.barrelRecords();try{return{floats:new Float32Array(a.floats()),words:new Uint32Array(a.words()),skipped:a.skipped()}}finally{a.free()}},binding(a){return JSON.parse(s.bindingJson(a))},netIndices(){return new Uint32Array(s.operationNetIndices(Ls(r)))},free(){s.free()}}}function Ls(t){return(t.chunks||[]).reduce((e,s)=>e+Number(s.operation_count||0),0)}function w1(t,e){let s=null;for(let r of t.chunks||[]){if(r.slice_key!==e)continue;let a=r.bounds,n=[a.min_x_nm,a.min_y_nm,a.max_x_nm,a.max_y_nm].map(i=>i/1e6);s=s?[Math.min(s[0],n[0]),Math.min(s[1],n[1]),Math.max(s[2],n[2]),Math.max(s[3],n[3])]:n}return s}var v1={conductor:"copper",solder_mask:"mask",silkscreen:"silk",paste:"paste",dielectric:"dielectric"},$f=1e-6,Yf=2e-6,Hf=1e-7,qf={"fr4 natural":[109,116,75],"ptfe natural":[252,252,250],polyimide:[205,130,0],"phenolic natural":[92,17,6],aluminum:[213,213,213]};function x1(t){let e=String(t||"").trim(),s=/^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(e);return[...(s?[0,2,4].map(a=>parseInt(s[1].slice(a,a+2),16)):qf[e.toLowerCase()]||qf["fr4 natural"]).map(a=>a/255),1]}function Jf(t,e,s=0){let r=new Map((e||[]).map(u=>[String(u.name),u])),a=[...t.stack?.slices||[]].sort((u,g)=>u.order-g.order),n=a.filter(u=>u.role==="conductor"),i=u=>Number(r.get(String(u?.kicad_layer||""))?.id||0),o=i(n[0]),c=i(n[n.length-1]),l=[],d=[];for(let u of a){let g=v1[u.role],h=r.get(String(u.kicad_layer||"")),y=w1(t,u.key);if(!g||!h||!y){g&&d.push(u.key);continue}let w=Number(h.z_mm||0)/1e3+s,v=(Number(h.thickness_mm)||Number(u.thickness_nm||0)/1e6)/2e3,x=u.side==="back"||g!=="dielectric"&&g!=="copper"&&w<s,T={key:u.key,role:g,layerId:Number(h.id),side:u.side||null,bounds:y};if(g==="dielectric"){T.color=x1(h.color);let E=[...n].reverse().find(R=>R.order<u.order),A=n.find(R=>R.order>u.order),N=[i(E)||i(A),i(A)||i(E)],I={zTop:w+v,zBottom:w-v};l.push({...T,...I,face:"top",z:w+v-Hf,faceDown:!1,outer:!1,offsetLayers:N}),l.push({...T,...I,face:"bottom",z:w-v+Hf,faceDown:!0,outer:!1,offsetLayers:N})}else if(g==="copper"){let E=n.indexOf(u),A=E===n.length-1&&n.length>1,N=E===0||A,I={...T,bottom:A,outer:N,zTop:w+v,zBottom:w-v,offsetLayers:[Number(h.id),Number(h.id)]};l.push({...I,face:"top",z:w+v,faceDown:!1,mark:N&&!A,walls:!A}),l.push({...I,face:"bottom",z:w-v,faceDown:!0,mark:A,walls:A})}else{let E=g==="silk"?Yf:g==="paste"?$f:0,A=x?c:o;l.push({...T,z:x?w-v-E:w+v+E,faceDown:x,outer:!1,thickness:v*2,offsetLayers:[A,A]})}}k1(l);let f=l.filter(u=>u.role==="dielectric"),b=f.filter(u=>!u.faceDown).sort((u,g)=>g.z-u.z)[0],m=f.filter(u=>u.faceDown).sort((u,g)=>u.z-g.z)[0];for(let u of f)u.skin=u===b||u===m;let p={dielectric:0,copper:1,mask:2,paste:3,silk:4};return l.sort((u,g)=>p[u.role]-p[g.role]),{planned:l,unmatched:d}}function k1(t){for(let e of t){if(e.role!=="mask"&&e.role!=="silk"&&e.role!=="paste")continue;let s=t.find(c=>c.role==="copper"&&c.mark&&c.faceDown===e.faceDown);if(!s)continue;let r=e.faceDown?-1:1,a=e.faceDown?s.zTop:s.zBottom,n=e.faceDown?s.zBottom:s.zTop,o=t.find(c=>c.role==="mask"&&c.faceDown===e.faceDown)?.thickness||0;e.role==="mask"?(e.coat=o,e.zLow=a+r*o):e.role==="silk"?e.zLow=a+r*(o+Yf):e.z=n+r*$f}}function Ko(t,e){let s=new Float32Array(Math.max(1,e)).fill(Number.NaN);if(ArrayBuffer.isView(t)||Array.isArray(t))for(let r=0;r<Math.min(e,t.length);r+=1)s[r]=Number(t[r]);else for(let[r,a]of Object.entries(t||{})){let n=Number(r);Number.isInteger(n)&&n>=0&&n<e&&(s[n]=Number(a))}return s}function js(t){let e=1/0,s=-1/0;for(let r of t)Number.isFinite(r)&&(e=Math.min(e,r),s=Math.max(s,r));return Number.isFinite(e)?[e,s]:[0,1]}function vn(t){let e=new Map,s=1e3;for(let r of t.slices||[]){if(!(r.nx>0&&r.ny>0)||r.values.length!==r.nx*r.ny)throw new Error(`grid field slice ${r.slice_key} has ${r.values.length} values for ${r.nx} x ${r.ny} cells`);e.set(r.slice_key,{originMm:[(t.origin_x_m+r.ix0*t.dx_m)*s,(t.origin_y_m+r.iy0*t.dy_m)*s],pitchMm:[t.dx_m*s,t.dy_m*s],width:r.nx,height:r.ny,values:r.values})}return e}function Qf(t){let e=new Map;for(let r of t||[])e.has(r.slice_key)||e.set(r.slice_key,[]),e.get(r.slice_key).push(r);let s=new Map;for(let[r,a]of e){let n=Number(a[0].pitch_nm);if(!(n>0)||a.some(b=>Number(b.pitch_nm)!==n))throw new Error(`field tiles of ${r} must share one positive pitch`);let i=Math.min(...a.map(b=>b.origin_nm[0])),o=Math.min(...a.map(b=>b.origin_nm[1])),c=(b,m)=>{let p=(b-m)/n;if(!Number.isInteger(p))throw new Error(`field tile of ${r} is off its pitch grid`);return p},l=Math.max(...a.map(b=>c(b.origin_nm[0],i)+b.width)),d=Math.max(...a.map(b=>c(b.origin_nm[1],o)+b.height)),f=new Float32Array(l*d).fill(Number.NaN);for(let b of a){let m=c(b.origin_nm[0],i),p=c(b.origin_nm[1],o);for(let u=0;u<b.height;u+=1)f.set(b.values.subarray?b.values.subarray(u*b.width,(u+1)*b.width):b.values.slice(u*b.width,(u+1)*b.width),(p+u)*l+m)}s.set(r,{originMm:[i/1e6,o/1e6],pitchMm:n/1e6,width:l,height:d,values:f})}return s}var Uo=8,wn=8,Wf=4294967295,M1=Object.freeze({unplated:2,tentedFront:4,tentedBack:8,coveredFront:16,coveredBack:32,pluggedFront:64,pluggedBack:128,filled:256,capped:512,castellated:1024}),zo=16;function S1(t,e,s){let r=null;for(let a=0;t&&a+3<t.length;a+=4){let n=[t[a],t[a+1]],i=[t[a+2],t[a+3]],o=[i[0]-n[0],i[1]-n[1]],c=o[0]*o[0]+o[1]*o[1];if(c<=0)continue;let l=Math.max(0,Math.min(1,((e[0]-n[0])*o[0]+(e[1]-n[1])*o[1])/c)),d=Math.hypot(e[0]-n[0]-l*o[0],e[1]-n[1]-l*o[1]);if(d>s||r&&d>=r.distance)continue;let f=Math.sqrt(c),b=[o[1]/f,o[0]/f];r={distance:d,normal:b,offset:(b[0]*n[0]-b[1]*n[1])/1e3}}return r&&{normal:r.normal,offset:r.offset}}function Zf(t,e,s,r=null){let a=(t.stack?.slices||[]).filter(m=>m.role==="conductor").sort((m,p)=>m.order-p.order),n=new Map((s||[]).filter(m=>m.role===void 0||m.role==="copper").map(m=>[m.key,m])),i=m=>{let p=n.get(m.key);if(!p)return null;if(p.zTop!==void 0)return{top:p.zTop,bottom:p.zBottom,layerId:p.layerId};let u=Number(m.thickness_nm||0)/1e9;return p.bottom?{top:p.z+u,bottom:p.z,layerId:p.layerId}:{top:p.z,bottom:p.z-u,layerId:p.layerId}},o=Math.floor(e.floats.length/Uo),c=new ArrayBuffer(o*zo*4),l=new Float32Array(c),d=new Uint32Array(c),f=0,b=e.skipped||0;for(let m=0;m<o;m+=1){let p=e.floats.subarray(m*Uo,(m+1)*Uo),u=e.words.subarray(m*wn,(m+1)*wn),[g,h]=[Math.min(u[1],u[2]),Math.max(u[1],u[2])],y=a.filter(E=>E.order>=g&&E.order<=h&&(u[3]===Wf||E.order>u[3])&&(u[4]===Wf||E.order<u[4])),w=y.length?i(y[0]):null,v=y.length?i(y[y.length-1]):null;if(!w||!v){b+=1;continue}let x=f*zo;l.set([p[0]/1e3,-p[1]/1e3,p[2]/1e3,-p[3],p[4]/1e3,p[5]/1e3,w.top,v.bottom],x),d.set([u[0],w.layerId,v.layerId,u[5]],x+8);let T=u[5]&M1.castellated?S1(r,[p[0],p[1]],p[4]+p[2]):null;l.set(T?[T.normal[0],T.normal[1],T.offset,0]:[0,0,1,0],x+12),f+=1}return{data:c.slice(0,f*zo*4),count:f,skipped:b}}var Go=12,E1=0,T1=1;function eh(t,e,s,r=0){let a=(s||[]).filter(m=>m.role==="soldermask").map(m=>Number(m.z_mm)/1e3+r+Math.sign(Number(m.z_mm))*Number(m.thickness_mm||0)/2e3),n=a.length?Math.max(...a):null,i=a.length?Math.min(...a):null,o=t.filter(m=>m.role==="dielectric"&&m.face==="top"&&e.get(m.key)?.contourEdges?.length),c=[],l=(m,p,u,g,h,y)=>{let w=e.get(m.key).contourEdges;for(let v=0;v+3<w.length;v+=4)c.push([w[v],w[v+1],w[v+2],w[v+3],p,u,g,h,y])};for(let m of o)l(m,m.zTop,m.zBottom,m.offsetLayers[0],m.offsetLayers[1],E1);for(let m of t.filter(p=>p.role==="copper"&&p.face==="top")){let p=v=>Math.min(Math.abs(v.zBottom-m.zTop),Math.abs(v.zTop-m.zBottom)),u=[...o].sort((v,x)=>p(v)-p(x))[0];if(!u)continue;let g=m.outer&&!m.bottom,h=m.outer&&m.bottom,y=g&&n!=null?Math.max(n,m.zTop):m.zTop,w=h&&i!=null?Math.min(i,m.zBottom):m.zBottom;l(u,y,w,m.layerId,m.layerId,T1)}let d=new ArrayBuffer(c.length*Go*4),f=new Float32Array(d),b=new Uint32Array(d);return c.forEach(([m,p,u,g,h,y,w,v,x],T)=>{f.set([m/1e3,-p/1e3,u/1e3,-g/1e3,h,y,0,0],T*Go),b.set([w,v,x,0],T*Go+8)}),{data:d,count:c.length}}function th(t,e){let s=new Map;for(let o of e||[])for(let c of o?.aliases||[])s.has(String(c))||s.set(String(c),Number(o.id));for(let o of e||[])o?.name&&s.set(String(o.name),Number(o.id));let r=t.header.nets||[];if(typeof t.netIndices=="function"){let o=new Uint32Array(r.length+1);r.forEach((d,f)=>{o[f+1]=s.get(d.name??d.key)||s.get(d.key)||0});let c=t.netIndices(),l=new Uint32Array(c.length);for(let d=0;d<c.length;d+=1)l[d]=o[c[d]];return l}let a=new Map(r.map(o=>[o.key,o.name])),n=Ls(t.header),i=new Uint32Array(n);for(let o=0;o<n;o+=1){let c=t.binding(o)?.net_key;c&&(i[o]=s.get(a.get(c)??c)||0)}return i}var sh={Uint32Array,Float32Array},Br=".board";function rh(t,e,s){return{header:t,barrelFloats:e.floats,barrelWords:e.words,barrelSkipped:e.skipped,netIndices:s}}function xn(t,e,s,r){return`analytic-lowered-a1/${t}/${e}/${s}/${r}`}function A1(t){let e=[],s=[];for(let[d,f]of Object.entries(t)){if(!ArrayBuffer.isView(f))continue;let b=f.constructor.name;if(!sh[b])throw new TypeError(`cannot cache a ${b} (${d})`);e.push({name:d,kind:b,length:f.length}),s.push(new Uint8Array(f.buffer,f.byteOffset,f.byteLength))}let r=Object.fromEntries(Object.entries(t).filter(([,d])=>!ArrayBuffer.isView(d))),a=new TextEncoder().encode(JSON.stringify({fields:e,rest:r})),n=Math.ceil(a.length/4)*4,i=8+n+s.reduce((d,f)=>d+Math.ceil(f.length/4)*4,0),o=new Uint8Array(i),c=new DataView(o.buffer);c.setUint32(0,1280527440,!0),c.setUint32(4,a.length,!0),o.set(a,8);let l=8+n;for(let d of s)o.set(d,l),l+=Math.ceil(d.length/4)*4;return o}function kn(t){let e=t instanceof Uint8Array?t:new Uint8Array(t);if(e.length<8)return null;let s=new DataView(e.buffer,e.byteOffset,e.byteLength);if(s.getUint32(0,!0)!==1280527440)return null;let r=s.getUint32(4,!0),a;try{a=JSON.parse(new TextDecoder().decode(e.subarray(8,8+r)))}catch{return null}let n={...a.rest},i=8+Math.ceil(r/4)*4;for(let{name:o,kind:c,length:l}of a.fields){let d=sh[c];if(!d)return null;let f=l*d.BYTES_PER_ELEMENT;if(i+f>e.length||(e.byteOffset+i)%d.BYTES_PER_ELEMENT)return null;n[o]=new d(e.buffer,e.byteOffset+i,l),i+=Math.ceil(f/4)*4}return n}async function Or(t,{cacheKey:e,wasmKey:s,toleranceNm:r},a){let n=new Map;return!t?.read||!e||await Promise.all(a.map(async i=>{try{let o=await t.read(xn(e,s,r,i)),c=o?kn(o):null;c&&n.set(i,c)}catch{}})),n}function Vo(t,{cacheKey:e,wasmKey:s,toleranceNm:r},a){return!t?.write||!e?Promise.resolve():Promise.all([...a].map(([n,i])=>t.write(xn(e,s,r,n),i instanceof Uint8Array?i:A1(i)).catch(()=>{}))).then(()=>{})}function ah(t,e,s){return`analytic-lowered-a1/${t}/${e}/${s}/.complete`}async function nh(t,{cacheKey:e,wasmKey:s,toleranceNm:r}){if(!t?.read||!e)return!1;try{return!!await t.read(ah(e,s,r))}catch{return!1}}async function ih(t,{cacheKey:e,wasmKey:s,toleranceNm:r},a=Promise.resolve()){!t?.write||!e||(await a,await t.write(ah(e,s,r),new Uint8Array([1])).catch(()=>{}))}var _1="prism-semantic-viewer-lower.js",Mn=3;function I1(){if(typeof Worker>"u")return null;try{let t=new URL(import.meta.url),e=t.searchParams.get("v");return new URL(`${_1}${e?`?v=${e}`:""}`,t)}catch{return null}}function Sn(t,e=globalThis.navigator?.hardwareConcurrency||4){return Math.max(1,Math.min(Mn,Math.max(1,e-1),t))}function R1(t,e,s){let r=Array.from({length:Math.max(1,s)},()=>({keys:[],load:0})),a=new Map(t.map((i,o)=>[i,o])),n=[...t].sort((i,o)=>(e.get(o)||1)-(e.get(i)||1)||a.get(i)-a.get(o));for(let i of n){let o=r.reduce((c,l)=>l.load<c.load?l:c,r[0]);o.keys.push(i),o.load+=e.get(i)||1}return r.filter(i=>i.keys.length).map(i=>i.keys.sort((o,c)=>a.get(o)-a.get(c)))}function oh(t){let e=new Map;for(let s of t?.chunks||[])e.set(s.slice_key,(e.get(s.slice_key)||0)+Number(s.operation_count||0));return e}var Ho=new Map;function Wo(t){if(!Ho.has(t)){let e=typeof WebAssembly?.compileStreaming=="function"&&typeof fetch=="function"?WebAssembly.compileStreaming(fetch(t)).catch(()=>null):Promise.resolve(null);Ho.set(t,e)}return Ho.get(t)}var Pr=class t{static start(e,s,r=Sn(Mn)){let a=I1();if(!a||typeof s!="string")return null;let n=[],i=Wo(s);for(let o=0;o<r;o+=1){let c;try{c=new Worker(a,{type:"module",name:`analytic-lower-${o}`})}catch{break}let l={worker:c,pending:new Map,alive:!0};c.onmessage=({data:f})=>{let b=l.pending.get(f.id);l.pending.delete(f.id),b?.(f)},c.onerror=f=>{f.preventDefault?.(),qo(l,"worker failed")},l.opened=new Promise(f=>l.pending.set(0,b=>f(b.error?null:b.header)));let d=(e instanceof Uint8Array?e:new Uint8Array(e)).slice();i.then(f=>c.postMessage({type:"open",bytes:d.buffer,wasmUrl:s,wasmModule:f},[d.buffer])),n.push(l)}return n.length?new t(n):null}constructor(e){this.members=e,this.nextId=1}async header(){for(let e of this.members){let s=await e.opened;if(s&&e.alive)return s}return null}async host(){for(let e of this.members)if(await e.opened&&e.alive)return e;return null}async ask(e,s={},r=[],a=null){let n=a||await this.host();if(!n)throw new Error("no lowering worker has the pack open");return new Promise((i,o)=>{let c=this.nextId++;n.pending.set(c,l=>l.error?o(new Error(l.error)):i(l)),n.worker.postMessage({type:e,id:c,...s},r)})}async steps(e,s=null,r=[]){let a=[];for(let o of this.members)await o.opened&&o.alive&&a.push(o);let n=(o,c)=>Object.fromEntries(c.map(l=>[l,ArrayBuffer.isView(o[l])?o[l].slice():o[l]])),i=["shapes","subtractShapes","contourEdges","contourEdgeOperations","outlineEdges","outlineShapes"];return Promise.all(e.map(([o,c],l)=>{if(!a.length)return null;let d={key:r[l],store:s?.identity??null,copper:n(o,i),mask:n(c,["shapes","subtractShapes"])},f=a[l%a.length];return s&&s.writes.push(this.stored(f,this.nextId,s)),this.ask("step",d,[],f).then(b=>b.step,()=>null)}))}stored(e,s,r){return new Promise(a=>e.pending.set(-s,n=>{for(let[i,o]of n.stored||[])r.adopt(i,o);a()}))}async release(){let e=await this.host();for(let s of this.members)s!==e&&qo(s,"worker released");this.members=e?[e]:[]}async lower(e,s,r=new Map,a=null){if(!e.length)return new Map;let n=await Promise.all(this.members.map(d=>d.opened)),i=this.members.filter((d,f)=>n[f]&&d.alive);if(!i.length)return null;let o=R1(e,r,i.length),c=await Promise.all(o.map((d,f)=>new Promise(b=>{let m=i[f],p=this.nextId++;a&&a.writes.push(this.stored(m,p,a)),m.pending.set(p,u=>b(u.error?null:new Map(Object.entries(u.lowered)))),m.worker.postMessage({type:"lower",id:p,keys:d,toleranceNm:s,store:a?.identity??null})})));if(c.every(d=>d===null))return null;let l=new Map;for(let d of c)for(let[f,b]of d||[])l.set(f,b);return l}close(){for(let e of this.members)qo(e,"worker closed");this.members=[]}};function qo(t,e){t.alive=!1,t.worker.terminate();let s=[...t.pending.values()];t.pending.clear();for(let r of s)r({error:e})}async function ch(t){let e=await t.header();if(!e)return null;let s=Ls(e);return{header:e,hosted:!0,async barrels(){return(await t.ask("barrels")).barrels},async netIndices(){return(await t.ask("netIndices",{count:s})).indices},async binding(r){return(await t.ask("binding",{index:r})).binding},free(){t.close()}}}function lh(t,e){return{header:t.header,hosted:!0,async barrels(){return{floats:t.barrelFloats,words:t.barrelWords,skipped:t.barrelSkipped}},async netIndices(){return t.netIndices},async binding(s){if(!e)throw new Error("no worker holds the pack");return(await e.ask("binding",{index:s})).binding},free(){e?.close()}}}async function dh(t,e,s,r,{weights:a=new Map,workers:n}={}){if(!e.length)return new Map;let i=Pr.start(t,r,n??Sn(e.length));if(!i)return null;try{return await i.lower(e,s,a)}finally{i.close()}}function uh(t,e){let s=new Float32Array(t.buffer,t.byteOffset+e*20*4,20),[r,a,n,i,o,c]=[s[4],s[5],s[6],s[7],s[8],s[9]],l=[1/0,1/0,-1/0,-1/0];for(let[d,f]of[[s[10],s[11]],[s[12],s[11]],[s[10],s[13]],[s[12],s[13]]]){let b=r*d+a*f+o,m=n*d+i*f+c;l[0]=Math.min(l[0],b),l[1]=Math.min(l[1],m),l[2]=Math.max(l[2],b),l[3]=Math.max(l[3],m)}return l}function hh(t){let e=t.contourEdges||new Float32Array(0),s=t.contourEdgeOperations||new Uint32Array(0),r=t.shapeCuts||new Uint32Array(0),a=t.edgeCuts||new Uint32Array(0),n=t.cutIndices||new Uint32Array(0),i=r.length,o=new Uint32Array(Math.max(1,i+n.length));for(let g=0;g<i;g+=2)o[g]=r[g]+i,o[g+1]=r[g+1];o.set(n,i);let c=t.outlineEdges||new Float32Array(0),l=t.outlineShapes||new Uint32Array(0),d=Math.min(e.length/4,s.length),f=new Uint32Array(Math.max(1,d+l.length)*7),b=new Uint32Array(e.buffer,e.byteOffset,e.length),m=0;for(let g=0;g<d;g+=1){if(s[g]&2147483648)continue;let h=m*7;f[h]=b[g*4],f[h+1]=b[g*4+1],f[h+2]=b[g*4+2],f[h+3]=b[g*4+3],f[h+4]=s[g],f[h+5]=(a[g*2]??0)+i,f[h+6]=a[g*2+1]??0,m+=1}let p=m,u=new Uint32Array(c.buffer,c.byteOffset,c.length);for(let g=0;g<l.length;g+=1){let h=m*7;f[h]=u[g*4],f[h+1]=u[g*4+1],f[h+2]=u[g*4+2],f[h+3]=u[g*4+3],f[h+4]=(1073741824|l[g])>>>0,m+=1}return{edgeWords:f,cutWords:o,regionEdges:p,skirtEdges:m-p}}function Xo(t){return t.edgeWords?t:Object.assign(t,hh(t))}function ph(t,e,s=.05){let r=e.shapes.subarray(0,e.subtractShapes*20),a=t.shapes.length/20,n=new Uint32Array(t.shapes.length+r.length);n.set(t.shapes),n.set(r,t.shapes.length);let i=r.length/20,o=new Float64Array(i*4),[c,l,d,f]=[1/0,1/0,-1/0,-1/0];for(let _=0;_<i;_+=1){let P=uh(r,_);o.set(P,_*4),c=Math.min(c,P[0]),l=Math.min(l,P[1]),d=Math.max(d,P[2]),f=Math.max(f,P[3])}let[b,m]=[Math.floor(c),Math.floor(l)],p=i?Math.floor(d)-b+1:0,u=i?Math.floor(f)-m+1:0,g=(_,P,O)=>Math.min(O-1,Math.max(0,Math.floor(_)-P)),h=new Uint32Array(p*u+1),y=(_,P)=>{let[O,F]=[g(o[_*4],b,p),g(o[_*4+2],b,p)],[D,$]=[g(o[_*4+1],m,u),g(o[_*4+3],m,u)];for(let q=O;q<=F;q+=1)for(let Q=D;Q<=$;Q+=1)P(q*u+Q)};for(let _=0;_<i;_+=1)y(_,P=>{h[P+1]+=1});for(let _=0;_<p*u;_+=1)h[_+1]+=h[_];let w=new Uint32Array(h[p*u]),v=h.slice(0,p*u);for(let _=0;_<i;_+=1)y(_,P=>{w[v[P]++]=_});let x=[],T=[],E=new Uint32Array(i),A=0,N=(_,P,O,F)=>{let D=x.length;if(A+=1,i&&Math.floor(O)>=b&&Math.floor(_)<=b+p-1&&Math.floor(F)>=m&&Math.floor(P)<=m+u-1){let[$,q]=[g(_,b,p),g(O,b,p)],[Q,te]=[g(P,m,u),g(F,m,u)];for(let X=$;X<=q;X+=1)for(let V=Q;V<=te;V+=1){let ae=X*u+V;for(let Me=h[ae];Me<h[ae+1];Me+=1){let we=w[Me];E[we]!==A&&(E[we]=A,o[we*4]<=O&&_<=o[we*4+2]&&o[we*4+1]<=F&&P<=o[we*4+3]&&x.push(a+we))}}}T.push(D,x.length-D)};for(let _=t.subtractShapes;_<a;_+=1){let P=uh(t.shapes,_);N(P[0]-s,P[1]-s,P[2]+s,P[3]+s)}let I=a-t.subtractShapes,R=t.contourEdges||new Float32Array(0);for(let _=0;_+3<R.length;_+=4)N(Math.min(R[_],R[_+2])-s,Math.min(R[_+1],R[_+3])-s,Math.max(R[_],R[_+2])+s,Math.max(R[_+1],R[_+3])+s);let C=hh({...t,shapeCuts:new Uint32Array(T.slice(0,I*2)),edgeCuts:new Uint32Array(T.slice(I*2)),cutIndices:new Uint32Array(x)});return{shapes:n,...C}}function bh(t){let e=[];for(let s of t){if(s.role!=="mask"||s.zLow===void 0)continue;let r=t.find(a=>a.role==="copper"&&a.mark&&a.faceDown===s.faceDown);r&&e.push([s,r])}return e}function En(t,e){return`step:${t.key}:${e.key}`}function gh(t){let e=t.contourEdges||new Float32Array(0),s=t.contourEdgeOperations||new Uint32Array(0),r=[];for(let f=0;f<s.length&&f*4+3<e.length;f+=1)s[f]&2147483648||r.push(f);if(!r.length)return null;let[a,n]=[e[r[0]*4],e[r[0]*4+1]],i=new Float32Array(r.length*6),o=[1/0,1/0,-1/0,-1/0],c=new Float32Array(r.length*4),l=new Uint32Array(r.length);r.forEach((f,b)=>{let[m,p,u,g]=e.subarray(f*4,f*4+4);i.set([a,n,m,p,u,g],b*6),c.set([m,p,u,g],b*4),l[b]=s[f],o[0]=Math.min(o[0],m,u),o[1]=Math.min(o[1],p,g),o[2]=Math.max(o[2],m,u),o[3]=Math.max(o[3],p,g)});let d=new Uint32Array(6);return d[0]=s[r[0]],d.set(new Uint32Array(Float32Array.from(o).buffer),2),Xo({shapes:new Uint32Array(0),subtractShapes:0,fanVertices:i,covers:d,batches:new Uint32Array([0,0,r.length*3,0,1]),contourEdges:c,contourEdgeOperations:l})}var On={color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}};function $o(t){let e=Float32Array.from(t);for(let s=0;s<e.length;s+=1)Number.isFinite(e[s])||(e[s]=3e38);return e}var An=2,N1=[.5,.55,.64],C1=.5,B1=5e-4,O1={mask:"soldermask",silk:"silkscreen",paste:"paste"};function P1(t,e){let s=O1[e.role];return!!(t?.size&&s)&&t.has(L1(s,e.faceDown?"back":"front"))}function F1(t,e){let s=e?.soldermask?.front;return!t.soldermask&&s?.length>=3&&(t.soldermask={color:s,metallic:0,roughness:.6}),!t.paste&&e?.paste?.length>=3&&(t.paste={color:e.paste,metallic:0,roughness:.45}),!t.silkscreen&&e?.silkscreen?.length>=3&&(t.silkscreen={color:e.silkscreen,metallic:0,roughness:.8}),t}function L1(t,e){return`${t}:${e}`}var j1=128*1048576,Qo=class{constructor(e){this.budget=e,this.entries=new Map,this.generation=0}texture(e,s){let r=e.values,a=this.entries.get(r);return a?this.entries.delete(r):a={texture:s(),bytes:e.width*e.height*4},a.used=this.generation,this.entries.set(r,a),a.texture}bytes(){let e=0;for(let s of this.entries.values())e+=s.bytes;return e}trim(){let e=this.bytes();for(let[s,r]of this.entries){if(e<=this.budget)break;r.used!==this.generation&&(r.texture.destroy(),e-=r.bytes,this.entries.delete(s))}this.generation+=1}clear(){for(let e of this.entries.values())e.texture.destroy();this.entries.clear()}},jr=.3,D1=2.5,U1=3.5,Ae=8,le=Ae*Ae,Dr=512,z1=256,_h=1536,Ur=512,_n=15e-5,In=1e-5,Rn=1e-4;function Nn(t,e,s,r,a,n,i){for(let o=0;o<6;o+=1){let c=t[o],l=c[0],d=c[1],f=c[2],b=c[3],m=l>=0?a:e,p=d>=0?n:s,u=f>=0?i:r;if(l*m+d*p+f*u+b<0)return!0}return!1}function kh(t,e,s,r,a,n,i,o,c,l){if(!t||!e)return 1/0;let d=t[0],f=t[1],b=t[3],m=t[4],p=t[5],u=t[7],g=t[8],h=t[9],y=t[11],w=t[12],v=t[13],x=t[15],T=e.width*.5,E=e.height*.5,A=0,N=c-n>l*2?2:1;for(let I=0;I<N;I+=1){let R=I===0?n:c,C=R+l,_=g*R+w,P=h*R+v,O=y*R+x,F=g*C+w,D=h*C+v,$=y*C+x;for(let q=0;q<4;q+=1){let Q=q&1?i:r,te=q&2?o:a,X=b*Q+u*te,V=X+O,ae=X+$;if(!(V>1e-9)||!(ae>1e-9))return 1/0;let Me=d*Q+m*te,we=f*Q+p*te,qe=((Me+F)/ae-(Me+_)/V)*T,Ce=((we+D)/ae-(we+P)/V)*E,B=Math.hypot(qe,Ce);B>A&&(A=B)}}if(s?.[3]){let I=1/s[3],R=Math.min(i,Math.max(r,s[0]*I)),C=Math.min(o,Math.max(a,s[1]*I)),_=Math.min(c,Math.max(n,s[2]*I)),P=_+l,O=b*R+u*C,F=O+y*_+x,D=O+y*P+x;if(!(F>1e-9)||!(D>1e-9))return 1/0;let $=d*R+m*C,q=f*R+p*C,Q=(($+g*P+w)/D-($+g*_+w)/F)*T,te=((q+h*P+v)/D-(q+h*_+v)/F)*E,X=Math.hypot(Q,te);X>A&&(A=X)}return A}function Mh(t,e,s,r){if(r<Dr)return null;let a=new Float32Array(t.buffer,t.byteOffset,t.byteLength/4),n=1/0,i=1/0,o=-1/0,c=-1/0;for(let E=0;E<r;E+=1){let A=(s+E)*7,N=a[A],I=a[A+1],R=a[A+2],C=a[A+3];N<n&&(n=N),R<n&&(n=R),N>o&&(o=N),R>o&&(o=R),I<i&&(i=I),C<i&&(i=C),I>c&&(c=I),C>c&&(c=C)}let l=o-n,d=c-i;if(!(l>1e-6)||!(d>1e-6))return null;let f=Ae/l,b=Ae/d,m=new Uint32Array(le),p=new Uint8Array(r);for(let E=0;E<r;E+=1){let A=(s+E)*7,N=.5*(a[A]+a[A+2]),I=.5*(a[A+1]+a[A+3]),R=Math.min(Ae-1,Math.max(0,(N-n)*f|0)),_=Math.min(Ae-1,Math.max(0,(I-i)*b|0))*Ae+R;p[E]=_,m[_]+=1}let u=new Uint32Array(le),g=s;for(let E=0;E<le;E+=1)u[E]=g,g+=m[E];let h=new Uint32Array(u),y=new Float32Array(le).fill(1/0),w=new Float32Array(le).fill(1/0),v=new Float32Array(le).fill(-1/0),x=new Float32Array(le).fill(-1/0);for(let E=0;E<r;E+=1){let A=p[E],N=(s+E)*7,I=h[A]*7;h[A]+=1;for(let O=0;O<7;O+=1)e[I+O]=t[N+O];let R=a[N],C=a[N+1],_=a[N+2],P=a[N+3];R<y[A]&&(y[A]=R),_<y[A]&&(y[A]=_),R>v[A]&&(v[A]=R),_>v[A]&&(v[A]=_),C<w[A]&&(w[A]=C),P<w[A]&&(w[A]=P),C>x[A]&&(x[A]=C),P>x[A]&&(x[A]=P)}let T=[];for(let E=0;E<le;E+=1)m[E]&&T.push({first:u[E],count:m[E],x0:y[E]*.001-_n,y0:-x[E]*.001-_n,x1:v[E]*.001+_n,y1:-w[E]*.001+_n});return T}function G1(t,e){if(e<z1)return{data:t,tiles:null};let s=Va/4,r=new Uint32Array(t.buffer||t,t.byteOffset||0,e*s),a=new Float32Array(t.buffer||t,t.byteOffset||0,e*s),n=1/0,i=1/0,o=-1/0,c=-1/0;for(let R=0;R<e;R+=1){let C=R*s,_=a[C],P=a[C+1];_<n&&(n=_),_>o&&(o=_),P<i&&(i=P),P>c&&(c=P)}let l=o-n,d=c-i;if(!(l>1e-6)||!(d>1e-6))return{data:t,tiles:null};let f=Ae/l,b=Ae/d,m=new Uint32Array(le),p=new Uint8Array(e);for(let R=0;R<e;R+=1){let C=R*s,_=Math.min(Ae-1,Math.max(0,(a[C]-n)*f|0)),O=Math.min(Ae-1,Math.max(0,(a[C+1]-i)*b|0))*Ae+_;p[R]=O,m[O]+=1}let u=new Uint32Array(le),g=0;for(let R=0;R<le;R+=1)u[R]=g,g+=m[R];let h=new Uint32Array(u),y=new ArrayBuffer(e*Va),w=new Uint32Array(y),v=new Float32Array(le).fill(1/0),x=new Float32Array(le).fill(1/0),T=new Float32Array(le).fill(1/0),E=new Float32Array(le).fill(-1/0),A=new Float32Array(le).fill(-1/0),N=new Float32Array(le).fill(-1/0);for(let R=0;R<e;R+=1){let C=p[R],_=R*s,P=h[C]*s;h[C]+=1;for(let V=0;V<s;V+=1)w[P+V]=r[_+V];let O=a[_],F=a[_+1],D=a[_+2],$=(a[_+4]+D)*1.02+1e-5,q=a[_+6],Q=a[_+7],te=q<Q?q:Q,X=q>Q?q:Q;O-$<v[C]&&(v[C]=O-$),O+$>E[C]&&(E[C]=O+$),F-$<x[C]&&(x[C]=F-$),F+$>A[C]&&(A[C]=F+$),te<T[C]&&(T[C]=te),X>N[C]&&(N[C]=X)}let I=[];for(let R=0;R<le;R+=1)m[R]&&I.push({first:u[R],count:m[R],x0:v[R],y0:x[R],z0:T[R],x1:E[R],y1:A[R],z1:N[R]});return{data:y,tiles:I}}function K1(t,e,s,r){if(r<_h||r%3!==0)return null;let a=r/3,n=1/0,i=1/0,o=-1/0,c=-1/0,l=s*2,d=l+r*2;for(let I=l;I<d;I+=2){let R=t[I],C=t[I+1];R<n&&(n=R),R>o&&(o=R),C<i&&(i=C),C>c&&(c=C)}let f=o-n,b=c-i;if(!(f>1e-6)||!(b>1e-6))return null;let m=Ae/f,p=Ae/b,u=new Uint32Array(le),g=new Uint8Array(a),h=1/3;for(let I=0;I<a;I+=1){let R=l+I*6,C=(t[R]+t[R+2]+t[R+4])*h,_=(t[R+1]+t[R+3]+t[R+5])*h,P=Math.min(Ae-1,Math.max(0,(C-n)*m|0)),F=Math.min(Ae-1,Math.max(0,(_-i)*p|0))*Ae+P;g[I]=F,u[F]+=1}let y=new Uint32Array(le),w=s;for(let I=0;I<le;I+=1)y[I]=w,w+=u[I]*3;let v=new Uint32Array(y),x=new Float32Array(le).fill(1/0),T=new Float32Array(le).fill(1/0),E=new Float32Array(le).fill(-1/0),A=new Float32Array(le).fill(-1/0);for(let I=0;I<a;I+=1){let R=g[I],C=l+I*6,_=v[R]*2;v[R]+=3;let P=t[C],O=t[C+1],F=t[C+2],D=t[C+3],$=t[C+4],q=t[C+5];e[_]=P,e[_+1]=O,e[_+2]=F,e[_+3]=D,e[_+4]=$,e[_+5]=q;let Q=P<F?P:F;$<Q&&(Q=$);let te=P>F?P:F;$>te&&(te=$);let X=O<D?O:D;q<X&&(X=q);let V=O>D?O:D;q>V&&(V=q),Q<x[R]&&(x[R]=Q),te>E[R]&&(E[R]=te),X<T[R]&&(T[R]=X),V>A[R]&&(A[R]=V)}let N=[];for(let I=0;I<le;I+=1)u[I]&&N.push({firstVertex:y[I],vertexCount:u[I]*3,x0:x[I]*.001-In,y0:-A[I]*.001-In,x1:E[I]*.001+In,y1:-T[I]*.001+In});return N}function Sh(t,e,s,r,a=null){if(r<Ur)return null;let n=new Float32Array(t.buffer,t.byteOffset,t.byteLength/4),i=new Float32Array(r),o=new Float32Array(r),c=new Float32Array(r),l=new Float32Array(r),d=1/0,f=1/0,b=-1/0,m=-1/0;for(let C=0;C<r;C+=1){let _=(s+C)*20,P=n[_+4],O=n[_+5],F=n[_+6],D=n[_+7],$=n[_+8],q=n[_+9],Q=n[_+10],te=n[_+11],X=n[_+12],V=n[_+13],ae=P*Q+O*te+$,Me=F*Q+D*te+q,we=P*X+O*te+$,qe=F*X+D*te+q,Ce=P*Q+O*V+$,B=F*Q+D*V+q,L=P*X+O*V+$,G=F*X+D*V+q,ee=ae<we?ae:we;Ce<ee&&(ee=Ce),L<ee&&(ee=L);let oe=ae>we?ae:we;Ce>oe&&(oe=Ce),L>oe&&(oe=L);let ue=Me<qe?Me:qe;B<ue&&(ue=B),G<ue&&(ue=G);let Ee=Me>qe?Me:qe;B>Ee&&(Ee=B),G>Ee&&(Ee=G),i[C]=ee,o[C]=ue,c[C]=oe,l[C]=Ee,ee<d&&(d=ee),oe>b&&(b=oe),ue<f&&(f=ue),Ee>m&&(m=Ee)}let p=b-d,u=m-f;if(!(p>1e-6)||!(u>1e-6))return null;let g=Ae/p,h=Ae/u,y=new Uint32Array(le),w=new Uint8Array(r);for(let C=0;C<r;C+=1){let _=.5*(i[C]+c[C]),P=.5*(o[C]+l[C]),O=Math.min(Ae-1,Math.max(0,(_-d)*g|0)),D=Math.min(Ae-1,Math.max(0,(P-f)*h|0))*Ae+O;w[C]=D,y[D]+=1}let v=new Uint32Array(le),x=s;for(let C=0;C<le;C+=1)v[C]=x,x+=y[C];let T=new Uint32Array(v),E=new Float32Array(le).fill(1/0),A=new Float32Array(le).fill(1/0),N=new Float32Array(le).fill(-1/0),I=new Float32Array(le).fill(-1/0);for(let C=0;C<r;C+=1){let _=w[C],P=T[_];T[_]+=1,a&&(a[C]=P-s);let O=(s+C)*20,F=P*20;for(let D=0;D<20;D+=1)e[F+D]=t[O+D];i[C]<E[_]&&(E[_]=i[C]),c[C]>N[_]&&(N[_]=c[C]),o[C]<A[_]&&(A[_]=o[C]),l[C]>I[_]&&(I[_]=l[C])}let R=[];for(let C=0;C<le;C+=1)y[C]&&R.push({first:v[C],count:y[C],x0:E[C]*.001-Rn,y0:-I[C]*.001-Rn,x1:N[C]*.001+Rn,y1:-A[C]*.001+Rn});return R}var Eh=new WeakMap,Th=new WeakMap;function Zo(t){let e=Eh.get(t);return e||(e={layout:t.createBindGroupLayout({label:"analytic",entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:4,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:5,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"unfilterable-float"}},{binding:6,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:7,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:8,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:9,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:10,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:11,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"uint"}}]}),module:t.createShaderModule({label:"analytic",code:fu}),barrelLayout:null,barrelPipelineLayout:null,barrelModule:null,wallModule:null},Eh.set(t,e)),e}function Ih(t){let e=Zo(t);if(!e.barrelLayout){let s=GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT;e.barrelLayout=t.createBindGroupLayout({label:"analytic-barrels",entries:[{binding:0,visibility:s,buffer:{type:"uniform"}},{binding:1,visibility:s,buffer:{type:"uniform"}},{binding:2,visibility:s,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:4,visibility:s,buffer:{type:"read-only-storage"}},{binding:5,visibility:s,buffer:{type:"read-only-storage"}},{binding:6,visibility:s,buffer:{type:"read-only-storage"}},{binding:7,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}}]}),e.barrelPipelineLayout=t.createPipelineLayout({bindGroupLayouts:[e.barrelLayout]}),e.barrelModule=t.createShaderModule({label:"analytic-barrels",code:pu}),e.wallModule=t.createShaderModule({label:"analytic-walls",code:bu})}return e}function Cn(t,e,s=t.sampleCount||1){let{barrelPipelineLayout:r,barrelModule:a,wallModule:n}=Ih(t.device),i=t.depthFormat,o=(l,d)=>e({label:`analytic-barrel${d?"-pick":""}`,layout:r,vertex:{module:a,entryPoint:"vs_barrel",constants:{PICK_PASS:d?1:0}},fragment:{module:a,entryPoint:d?"fs_barrel_pick":"fs_barrel",targets:[{format:l}]},primitive:{topology:"triangle-list",cullMode:"back"},depthStencil:{format:i,depthWriteEnabled:!0,depthCompare:"greater"},multisample:{count:d?1:s}}),c=l=>e({label:`analytic-wall${l?"-blend":""}`,layout:r,vertex:{module:n,entryPoint:"vs_wall"},fragment:{module:n,entryPoint:"fs_wall",targets:[{format:t.format,...l?{blend:On}:{}}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:i,depthWriteEnabled:!0,depthCompare:"greater"},multisample:{count:s}});return{barrelColor:o(t.format,!1),barrelLod:e({label:"analytic-barrel-lod",layout:r,vertex:{module:a,entryPoint:"vs_barrel_lod"},fragment:{module:a,entryPoint:"fs_barrel_lod",targets:[{format:t.format}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:i,depthWriteEnabled:!0,depthCompare:"greater"},multisample:{count:s}}),barrelPick:o("rg32uint",!0),ghost:e({label:"analytic-ghost-barrel",layout:r,vertex:{module:a,entryPoint:"vs_ghost"},fragment:{module:a,entryPoint:"fs_ghost",targets:[{format:t.format,blend:On}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:i,depthWriteEnabled:!1,depthCompare:"greater"},multisample:{count:s}}),wallOpaque:c(!1),wallBlend:c(!0)}}function Yo(t,e=t.sampleCount||1){let s=Zo(t.device);return{device:t.device,depthFormat:t.depthFormat,stencil:t.stencil,samples:e,layout:s.layout,module:s.module}}function ec(t,e=t.sampleCount||1){return`${t.format}|${e}|${t.depthFormat}|${t.stencil?1:0}`}function tc(t){let e=Th.get(t);return e||(e=new Map,Th.set(t,e)),e}function Jo(t,e=t.sampleCount||1){return tc(t.device).get(ec(t,e))?.ready||null}function Ah(t,e,s=t.sampleCount||1){let r=tc(t.device),a=ec(t,s);return r.get(a)?.ready||r.set(a,{ready:e,promise:Promise.resolve(e)}),e}function Bn(t,e,s,r){let a=t.device.createPipelineLayout({bindGroupLayouts:[t.layout]}),n=(o,c,l,d,f=[],b=!1,m="none")=>{let p=Ka[d],u={format:t.depthFormat,depthWriteEnabled:p.depth,depthCompare:p.depth||p.depthTest?"greater":"always"};return t.stencil&&Object.assign(u,{stencilFront:p.face,stencilBack:p.face,stencilReadMask:p.read,stencilWriteMask:p.write}),r({label:`analytic-${o}${s?"-pick":""}`,layout:a,vertex:{module:t.module,entryPoint:c,buffers:f},fragment:{module:t.module,entryPoint:s?`${l}_pick`:l,...s?{}:{constants:{SAMPLES:t.samples}},targets:[{format:e,writeMask:p.color?GPUColorWrite.ALL:0,...b&&!s?{blend:On}:{}}]},primitive:{topology:"triangle-list",cullMode:m},depthStencil:u,multisample:{count:s?1:t.samples}})},i=[{arrayStride:8,attributes:[{shaderLocation:0,offset:0,format:"float32x2"}]}];return{shapeMask:n("shape-mask","vs_shape","fs_shape_mask","shapeMask"),shapeAdd:n("shape","vs_shape","fs_shape","shapeAdd"),fan:n("fan","vs_fan","fs_plain_mask","fan",i),coverSubtract:n("cover-subtract","vs_cover","fs_plain_mask","coverSubtract"),coverMark:n("cover-mark","vs_cover","fs_plain_mask","coverMark"),coverAdd:n("cover","vs_cover","fs_cover","coverAdd"),coverClear:n("cover-clear","vs_cover","fs_plain_mask","coverClear"),clear:n("clear","vs_clear","fs_plain_mask","clear"),regionWall:n("region-wall","vs_region_wall","fs_region_wall","solid"),skirt:n("skirt","vs_skirt","fs_skirt","solid"),...s?{}:{shapeLay:n("shape-lay","vs_shape","fs_shape_mask","shapeLay"),coverLay:n("cover-lay","vs_cover","fs_cover_mask","coverLay"),shapeBlend:n("shape-blend","vs_shape","fs_shape","shapeBlend",[],!0),coverBlend:n("cover-blend","vs_cover","fs_cover","coverBlend",[],!0),tintCovered:n("tint-covered","vs_clear","fs_tint_covered","tintCovered",[],!0),tintPlain:n("tint-plain","vs_clear","fs_tint_plain","tintPlain",[],!0),footShape:n("foot-shape","vs_shape","fs_shape_mask","footShape"),footCover:n("foot-cover","vs_cover","fs_cover_mask","footCover"),tintHigh:n("tint-high","vs_clear","fs_tint_covered","tintHigh",[],!0),tintLow:n("tint-low","vs_clear","fs_tint_plain","tintLow",[],!0),regionStep:n("region-step","vs_region_step","fs_region_step","coat"),step:n("step","vs_step","fs_step","coat"),clearLay:n("clear-lay","vs_clear","fs_plain_mask","clearLay"),clearFoot:n("clear-foot","vs_clear","fs_plain_mask","clearFoot"),shapeOnFoot:n("shape-on-foot","vs_shape","fs_shape","shapeOnFoot",[],!0),shapeOffFoot:n("shape-off-foot","vs_shape","fs_shape","shapeOffFoot",[],!0),coverOnFoot:n("cover-on-foot","vs_cover","fs_cover","coverOnFoot",[],!0),coverOffFoot:n("cover-off-foot","vs_cover","fs_cover","coverOffFoot",[],!0)}}}var os=class t{constructor(e){this.renderer=e,this.device=e.device,this.stencil=e.stencil,this.samples=e.sampleCount||1,this.slices=[],this.skin=null,this.eye=null,this.viewMatrix=null,this.extent=null,this.overlay={mode:0,range:[0,1]};let s=Zo(this.device);this.layout=s.layout,this.module=s.module,this.boardClip=null,this.emptyClip=this.device.createTexture({label:"analytic-clip-none",size:[1,1],format:"r8uint",usage:GPUTextureUsage.TEXTURE_BINDING}),this.palette=this.device.createBuffer({label:"analytic-palette",size:8208,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.style=Lo(ys),this.writePalette();let r=Jo(e);this.pipelines=r||Ah(e,{color:this.makePipelines(e.format,!1),pick:this.makePipelines("rg32uint",!0),aux:Cn(e,a=>this.device.createRenderPipeline(a))}),this.emptyValues=this.buffer(new Float32Array([3e38]),GPUBufferUsage.STORAGE,"analytic-values-empty"),this.valuesBuffer=this.emptyValues,this.emptyField=this.fieldTexture(1,1,new Float32Array([3e38])),this.uniformScratch=new ArrayBuffer(256),this.uniformF32=new Float32Array(this.uniformScratch),this.uniformU32=new Uint32Array(this.uniformScratch),this.layerOffsetsScratch=new Float32Array(256),this.lastLayerOffsets=new Float32Array(256),this.layerOffsetsUploaded=!1,this._lastViewMatrix=null,this._lastViewLayerOffsets=null,this._lastViewContext=null,this._frameCopperLooks=null,this._frameBoardLooks=null,this._wallPixelsMatrix=null,this._wallPixelsCache=new Map,this._frustumPlanes=null,this._liftMin=0,this._liftMax=0,this._lodRadiusPx=0,this.faintBySamples=new Map,this.netsBuffer=this.buffer(new Uint32Array(1),GPUBufferUsage.STORAGE,"analytic-nets"),this.fieldCache=new Qo(j1),this.makeBarrelPipelines(),this.drawnLayers=new Uint32Array(256),this.drawnLayersBuffer=null,this.arrowLayout=null,this.arrowPipeline=null,this.arrows=null}globals(){return this.renderer.analyticGlobalBuffer||this.renderer.globalBuffer}ensureArrowPipeline(){if(this.arrowPipeline)return;this.arrowLayout=this.device.createBindGroupLayout({label:"analytic-arrows",entries:[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}]}),this.drawnLayersBuffer=this.buffer(this.drawnLayers,GPUBufferUsage.STORAGE,"analytic-drawn-layers");let e=this.device.createShaderModule({label:"analytic-arrows",code:gu});this.arrowPipeline=this.device.createRenderPipeline({label:"analytic-arrow",layout:this.device.createPipelineLayout({bindGroupLayouts:[this.arrowLayout]}),vertex:{module:e,entryPoint:"vs_arrow"},fragment:{module:e,entryPoint:"fs_arrow",targets:[{format:this.renderer.format,blend:On}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:this.renderer.depthFormat,depthWriteEnabled:!1,depthCompare:"greater-equal"},multisample:{count:this.samples}})}writePalette(){let e=new Float32Array(8208/4);e.set(Os(this.style.fieldColormap,it),0),e.set(Os(this.style.arrowColormap,it),it*4),e.set(this.style.arrowOutline,2*it*4),this.device.queue.writeBuffer(this.palette,0,e),this.renderer.invalidate?.()}setStyle(e){return this.style=Lo(e,this.style),this.writePalette(),this.style}setArrows(e){this.arrows?.buffer.destroy(),this.arrows=e?.count?{buffer:this.buffer(new Uint8Array(e.data),GPUBufferUsage.STORAGE,"analytic-arrows"),count:e.count}:null,this.arrows&&(this.ensureArrowPipeline(),this.arrows.bindGroup=this.device.createBindGroup({layout:this.arrowLayout,entries:[{binding:0,resource:{buffer:this.globals()}},{binding:1,resource:{buffer:this.arrows.buffer}},{binding:2,resource:{buffer:this.layerOffsets}},{binding:3,resource:{buffer:this.palette}},{binding:4,resource:{buffer:this.drawnLayersBuffer}}]})),this.renderer.invalidate?.()}encodeArrows(e){return this.arrows?(this.device.queue.writeBuffer(this.drawnLayersBuffer,0,this.drawnLayers),e.setPipeline(this.arrowPipeline),e.setBindGroup(0,this.arrows.bindGroup),e.draw(9,2*this.arrows.count),1):0}makeBarrelPipelines(){this.barrelLayout=Ih(this.device).barrelLayout;let e=this.pipelines.aux||Cn(this.renderer,s=>this.device.createRenderPipeline(s),this.samples);this.pipelines.aux=e,this.barrelPipelines={color:e.barrelColor,lod:e.barrelLod,pick:e.barrelPick},this.ghostPipeline=e.ghost,this.barrelView=this.device.createBuffer({label:"analytic-barrel-view",size:lo,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.layerOffsets=this.device.createBuffer({label:"analytic-layer-offsets",size:256*4,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.viewScratch=new ArrayBuffer(lo),this.viewF32=new Float32Array(this.viewScratch),this.viewU32=new Uint32Array(this.viewScratch),this.barrels=null,this.wallPipelines={opaque:e.wallOpaque,blend:e.wallBlend},this.walls=null}activeSet(e=this.renderer?.activeSampleCount||this.samples){if(!this.renderer||e===this.samples)return this.pipelines;let s=Jo(this.renderer,e);return s||Ah(this.renderer,{color:this.makePipelines(this.renderer.format,!1,e),pick:this.pipelines.pick,aux:Cn(this.renderer,r=>this.device.createRenderPipeline(r),e)},e)}setWalls({data:e,count:s}){this.walls?.buffer.destroy(),this.walls=s?{buffer:this.buffer(new Uint8Array(e),GPUBufferUsage.STORAGE,"analytic-walls"),count:s,bindGroup:null}:null,this.walls&&(this.walls.bindGroup=this.wallBindGroup()),this.renderer.invalidate?.()}wallBindGroup(){return this.device.createBindGroup({layout:this.barrelLayout,entries:[{binding:0,resource:{buffer:this.globals()}},{binding:1,resource:{buffer:this.barrelView}},{binding:2,resource:{buffer:this.walls.buffer}},{binding:3,resource:{buffer:this.valuesBuffer}},{binding:4,resource:{buffer:this.layerOffsets}},{binding:5,resource:{buffer:this.netsBuffer}},{binding:6,resource:{buffer:this.renderer.netMaskBuffer}},{binding:7,resource:{buffer:this.palette}}]})}encodeWalls(e,s){if(!this.walls)return 0;let r=this.activeSet().aux;return e.setPipeline(s?r.wallBlend:r.wallOpaque),e.setBindGroup(0,this.walls.bindGroup),e.draw(6,this.walls.count),1}writeView(e,s,r={}){if(e&&e===this._lastViewMatrix&&s===this._lastViewLayerOffsets&&r===this._lastViewContext)return;this._lastViewMatrix=e,this._lastViewLayerOffsets=s,this._lastViewContext=r;let a=this.layerOffsetsScratch||(this.layerOffsetsScratch=new Float32Array(256));if(a.fill(0),s){let T=Math.min(256,s.length||0);for(let E=0;E<T;E+=1)a[E]=s[E]||0}let n=!this.layerOffsetsUploaded;if(!n){for(let T=0;T<256;T+=1)if(a[T]!==this.lastLayerOffsets[T]){n=!0;break}}n&&(this.lastLayerOffsets.set(a),this.layerOffsetsUploaded=!0,this.device.queue.writeBuffer(this.layerOffsets,0,a));let i=this.viewF32||(this.viewF32=new Float32Array(this.viewScratch)),o=this.viewU32||(this.viewU32=new Uint32Array(this.viewScratch));i.fill(0),this.eye=q1(e),this.viewMatrix=e,this._frustumPlanes=ja(e),this._wallPixelsMatrix=null,this._wallPixelsCache?.clear();let c=0,l=0;if(s){let T=Math.min(256,s.length||0);for(let E=0;E<T;E+=1){let A=s[E]||0;A<c&&(c=A),A>l&&(l=A)}}this._liftMin=c,this._liftMax=l,i.set(this.eye,0);let d=this.renderer.barrelColor||[.55,.35,.16,1];i.set(d,4);let f=this._frameBoardLooks||this.boardLooks(),b=this.laminateColor()||f.substrate?.color||[.3,.32,.25,1],m=(r.boardOpacity??1)*(.15+.85*(r.assemblyOpacity??1));i[8]=b[0],i[9]=b[1],i[10]=b[2],i[11]=m;let p=this.overlay.mode===1||this.overlay.mode===2&&this.valuesBuffer!==this.emptyValues;o[12]=p?1:0,o[13]=r.isolateNet||r.xray?1:0,o[14]=this.boardShown(r)?1:0,o[15]=this.boardShown(r)&&(r.boardOpacity??1)>=.999&&this.renderer.innerCopperMode!=="all"?1:0,i[16]=this.overlay.range[0],i[17]=this.overlay.range[1];let u=!1;if(s){let T=s.length||0;for(let E=0;E<T;E+=1)if(Math.abs(s[E])>1e-12){u=!0;break}}this.separated=u,o[18]=this.separated?1:0;let g=this.edgePlated?d:b;i[20]=g[0],i[21]=g[1],i[22]=g[2],i[23]=m;let h=f.soldermask?.color||[.06,.16,.11];i[24]=h[0],i[25]=h[1],i[26]=h[2],i[27]=1;let y=this.renderer.canvas,w=y?.height?y.height*.5:0,v=y?.clientHeight>0?Math.max(1,y.height/y.clientHeight):1,x=w>0&&!r.flat?(r.interactive?U1:D1)*v:0;this._lodRadiusPx=x,i[28]=w,i[29]=x,i[30]=0,i[31]=0,this.device.queue.writeBuffer(this.barrelView,0,this.viewScratch)}setBarrels({data:e,count:s,skipped:r=0}){if(this.barrels?.buffer.destroy(),!s){this.barrels=null,this.renderer.invalidate?.();return}let a=G1(e,s);this.barrels={buffer:this.buffer(new Uint8Array(a.data),GPUBufferUsage.STORAGE,"analytic-barrels"),count:s,skipped:r,tiles:a.tiles,bindGroup:null},this.barrels.bindGroup=this.barrelBindGroup(),this.renderer.invalidate?.()}hasBarrels(){return!!this.barrels}barrelBindGroup(){return this.device.createBindGroup({layout:this.barrelLayout,entries:[{binding:0,resource:{buffer:this.globals()}},{binding:1,resource:{buffer:this.barrelView}},{binding:2,resource:{buffer:this.barrels.buffer}},{binding:3,resource:{buffer:this.valuesBuffer}},{binding:4,resource:{buffer:this.layerOffsets}},{binding:5,resource:{buffer:this.netsBuffer}},{binding:6,resource:{buffer:this.renderer.netMaskBuffer}},{binding:7,resource:{buffer:this.palette}}]})}drawBarrelTiles(e,s,r=!1){let a=this.barrels.tiles,n=r?null:this._frustumPlanes;if(!a||!n){e.draw(s,this.barrels.count);return}let i=this._liftMin||0,o=this._liftMax||0,c=-1,l=0;for(let d=0;d<a.length;d+=1){let f=a[d];Nn(n,f.x0,f.y0,f.z0+i,f.x1,f.y1,f.z1+o)||(c>=0&&c+l===f.first?l+=f.count:(l>0&&e.draw(s,l,0,c),c=f.first,l=f.count))}l>0&&e.draw(s,l,0,c)}encodeBarrels(e,s,r,a=!1){if(!this.barrels)return 0;r&&this.writeView(r,s,this.context);let n=this.activeSet().aux;return e.setBindGroup(0,this.barrels.bindGroup),!a&&this._lodRadiusPx>0&&n.barrelLod&&(e.setPipeline(n.barrelLod),this.drawBarrelTiles(e,uo,!1)),e.setPipeline(a?n.barrelPick:n.barrelColor),this.drawBarrelTiles(e,36,a),1}encodeGhostBarrels(e){return!this.barrels||!this.separated?0:(e.setPipeline(this.activeSet().aux.ghost),e.setBindGroup(0,this.barrels.bindGroup),this.drawBarrelTiles(e,uo,!1),1)}buffer(e,s,r){let a=Math.max(16,Math.ceil(e.byteLength/4)*4),n=this.device.createBuffer({label:r,size:a,usage:s|GPUBufferUsage.COPY_DST});return e.byteLength&&this.device.queue.writeBuffer(n,0,e),n}fieldTexture(e,s,r){let a=this.device.createTexture({label:"analytic-field",size:[e,s],format:"r32float",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});return this.device.queue.writeTexture({texture:a},r,{bytesPerRow:e*4},[e,s]),a}makePipelines(e,s,r=this.samples){return Bn(Yo(this.renderer,r),e,s,a=>this.device.createRenderPipeline(a))}static hasCachedPipelines(e,s=e.sampleCount||1){return!!Jo(e,s)}static prewarm(e,s=e.sampleCount||1){let r=ec(e,s),a=tc(e.device),n=a.get(r);if(n)return n.promise;let i=Yo(e,s),o=d=>e.device.createRenderPipelineAsync(d),c=async d=>Object.fromEntries(await Promise.all(Object.entries(d).map(async([f,b])=>[f,await b]))),l={ready:null,promise:null};return l.promise=Promise.all([c(Bn(i,e.format,!1,o)),s===(e.sampleCount||1)?c(Bn(i,"rg32uint",!0,o)):Promise.resolve(null),c(Cn(e,o,s))]).then(([d,f,b])=>(l.ready={color:d,pick:f,aux:b},l.ready)).catch(()=>(a.delete(r),null)),a.set(r,l),s>1&&t.prewarm(e,1),l.promise}setSlices(e){this.releaseSlices();let s=new Map;this.slices=e.map(c=>this.uploadSlice(c,s));let r=new Map;for(let c of this.slices)if((c.role===void 0||c.role==="copper")&&c.zTop!==void 0&&c.zBottom!==void 0){let l=r.get(c.layerId)||0;l|=c.faceDown?2:1,r.set(c.layerId,l)}for(let c of this.slices)(c.role===void 0||c.role==="copper")&&r.get(c.layerId)===3&&(c.pairedSlab=!0);this.makePlainSlabs(s),this.makeTwins();let a=e.map(c=>c.z),n=e.flatMap(c=>[c.bounds[0],c.bounds[2]]),i=e.flatMap(c=>[c.bounds[1],c.bounds[3]]);this.extent=e.length?[[Math.min(...n)/1e3,-Math.max(...i)/1e3,Math.min(...a)],[Math.max(...n)/1e3,-Math.min(...i)/1e3,Math.max(...a)]]:null;let o=e.filter(c=>c.skin);this.skin=o.length===2?{top:Math.max(...o.map(c=>c.z)),bottom:Math.min(...o.map(c=>c.z))}:null,this.renderer.invalidate?.()}makeTwins(){this.twinBuffers?.forEach(s=>s.destroy()),this.twinBuffers=[];let e=(s,r)=>{let a={...s,...r,uniform:this.device.createBuffer({label:`analytic-twin-${s.key}`,size:256,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),field:null};return a.bindGroup=this.bindGroup(a),a};this.twins=new Map;for(let s of this.slices){if(s.zLow===void 0||s.role!=="mask"&&s.role!=="silk")continue;let r={low:e(s,{z:s.zLow})},a=s.role==="mask"&&this.slices.find(n=>n.role==="copper"&&n.mark&&n.faceDown===s.faceDown);if(a){let n=this.uploadOpenings(a,s,s.step),i=s.faceDown?a.zTop:a.zBottom;r.foot=e(a,{role:"footprint",z:s.z,dilate:B1,mark:!1,walls:!1,zTop:Math.max(s.z,i),zBottom:Math.min(s.z,i),...n})}this.twins.set(s,r)}}uploadOpenings(e,s,r=null){let a=r||ph(e.lowered,s.lowered),n=this.uploadEdges(a,`${e.key}-step`),i=this.buffer(a.shapes,GPUBufferUsage.STORAGE,`analytic-step-shapes-${e.key}`);return this.twinBuffers.push(i,n.edges,n.cuts),{...n,shapes:i,subtractShapeTiles:null,addShapeTiles:null}}uploadSlice(e,s=new Map){let{lowered:r}=e,a=GPUBufferUsage.STORAGE;if(!s.has(r)){let i=[],o=r.fanVertices,c=!1;for(let h=0;h<r.batches.length;h+=5){let[y,w,v,x,T]=r.batches.subarray(h,h+5),E=null;o.length&&v>=_h&&v%3===0&&(c||(o=new Float32Array(r.fanVertices),c=!0),E=K1(r.fanVertices,o,w,v)),i.push({subtract:y===1,firstVertex:w,vertexCount:v,firstCover:x,coverCount:T,tiles:E})}let l=r.shapes.length/20,d=r.subtractShapes||0,f=l-d,b=r.shapes,m=null,p=null,u=null,g=null;(d>=Ur||f>=Ur)&&(b=new Uint32Array(r.shapes),d>=Ur&&(u=new Uint32Array(d),m=Sh(r.shapes,b,0,d,u),m||(u=null)),f>=Ur&&(g=new Uint32Array(f),p=Sh(r.shapes,b,d,f,g),p||(g=null))),s.set(r,{shapes:this.buffer(b,a,`analytic-shapes-${e.key}`),subtractShapeTiles:m,addShapeTiles:p,covers:this.buffer(r.covers,a,`analytic-covers-${e.key}`),fans:o.length?this.buffer(o,GPUBufferUsage.VERTEX,`analytic-fans-${e.key}`):null,batches:i,...this.uploadEdges(r,e.key,{subMap:u,addMap:g,addCount:f})})}let n={...e,...s.get(r),uniform:this.device.createBuffer({label:`analytic-slice-${e.key}`,size:256,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),shapeCount:r.shapes.length/20,subtractShapes:r.subtractShapes,field:null};return n.bindGroup=this.bindGroup(n),n}uploadEdges(e,s,{subMap:r=null,addMap:a=null,addCount:n=0}={}){let{edgeWords:i,cutWords:o,regionEdges:c,skirtEdges:l}=Xo(e),d=i,f=null,b=null;if((c>=Dr||l>=Dr||!!(a&&l>0))&&(d=new Uint32Array(i),c>=Dr&&(f=Mh(i,d,0,c)),l>=Dr&&(b=Mh(i,d,c,l)),a&&l>0))for(let u=c;u<c+l;u+=1){let g=d[u*7+4];if(g&1073741824){let h=g&-1073741825;h<a.length&&(d[u*7+4]=(1073741824|a[h])>>>0)}}let p=o;if((r||a)&&o.length>0){let u=e.shapeCuts?e.shapeCuts.length:n>0&&o.length>=n*2&&o[0]>=n*2?n*2:0;if(a&&u===n*2||r&&o.length>u){if(p=new Uint32Array(o),a&&u===n*2)for(let g=0;g<n;g+=1){let h=a[g];p[h*2]=o[g*2],p[h*2+1]=o[g*2+1]}if(r)for(let g=u;g<p.length;g+=1){let h=o[g];h<r.length&&(p[g]=r[h])}}}return{edges:this.buffer(d,GPUBufferUsage.STORAGE,`analytic-edges-${s}`),regionEdges:c,skirtEdges:l,regionTiles:f,skirtTiles:b,cuts:this.buffer(p,GPUBufferUsage.STORAGE,`analytic-cuts-${s}`)}}bindGroup(e){return this.device.createBindGroup({layout:this.layout,entries:[{binding:0,resource:{buffer:this.globals()}},{binding:1,resource:{buffer:e.uniform}},{binding:2,resource:{buffer:e.shapes}},{binding:3,resource:{buffer:e.covers}},{binding:4,resource:{buffer:this.valuesBuffer}},{binding:5,resource:(e.field?.texture||this.emptyField).createView()},{binding:6,resource:{buffer:this.netsBuffer}},{binding:7,resource:{buffer:this.renderer.netMaskBuffer}},{binding:8,resource:{buffer:e.edges}},{binding:9,resource:{buffer:e.cuts}},{binding:10,resource:{buffer:this.palette}},{binding:11,resource:(this.boardClip?.texture||this.emptyClip).createView()}]})}setBoardClipMask(e){if(!e)return this.setBoardClip(null),null;let{data:s,width:r,height:a}=V1(e),n=[e.originMm[0]-e.pitchMm,e.originMm[1]-e.pitchMm],i=Math.ceil(r/256)*256,o=i===r?s:new Uint8Array(i*a);if(o!==s)for(let l=0;l<a;l+=1)o.set(s.subarray(l*r,(l+1)*r),l*i);let c=this.device.createTexture({label:"analytic-clip",size:[r,a],format:"r8uint",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});return this.device.queue.writeTexture({texture:c},o,{bytesPerRow:i},[r,a]),this.setBoardClip({texture:c,originMm:n,pitchMm:e.pitchMm,width:r,height:a}),this.boardClip}setBoardClip(e){this.boardClip&&this.boardClip!==e&&this.boardClip.texture.destroy(),this.boardClip=e;for(let s of this.slices)s.bindGroup=this.bindGroup(s),s.plain&&(s.plain.bindGroup=this.bindGroup(s.plain));this.renderer.invalidate?.()}coversLayer(e){return this.slices.some(s=>s.role!==void 0?s.role==="copper"&&s.layerId===Number(e):s.layerId===Number(e))}coversRole(e){let s={substrate:"dielectric",soldermask:"mask",silkscreen:"silk",paste:"paste"}[e];return!!s&&this.slices.some(r=>r.role===s)}setOperationValues(e,s){this.clearOverlay(),this.valuesBuffer=this.buffer($o(e),GPUBufferUsage.STORAGE,"analytic-values"),this.overlay={mode:1,range:s},this.rebind()}setFieldRasters(e,s,r=null){this.clearOverlay(!1),r&&(this.valuesBuffer=this.buffer($o(r),GPUBufferUsage.STORAGE,"analytic-values"));for(let a of this.slices){let n=e.get(a.key);if(!n)continue;let i=this.fieldCache.texture(n,()=>this.fieldTexture(n.width,n.height,$o(n.values)));a.field={...n,texture:i}}this.fieldCache.trim(),this.overlay={mode:2,range:s},this.rebind()}clearOverlay(e=!0){this.valuesBuffer!==this.emptyValues&&this.valuesBuffer.destroy(),this.valuesBuffer=this.emptyValues;for(let s of this.slices)s.field=null;this.overlay={mode:0,range:[0,1]},e&&this.rebind()}setOperationNets(e){this.operationNets=e,this.litIndex=null,this.netsBuffer.destroy(),this.netsBuffer=this.buffer(e.length?e:new Uint32Array(1),GPUBufferUsage.STORAGE,"analytic-nets"),this.rebind()}rebind(){for(let e of this.onTopTwins?.values()||[])e.uniform.destroy();this.onTopTwins=null,this.boundNetMask=this.renderer.netMaskBuffer;for(let e of this.slices)e.bindGroup=this.bindGroup(e),e.plain&&(e.plain.bindGroup=this.bindGroup(e.plain));for(let e of this.twins?.values()||[])for(let s of Object.values(e))s.bindGroup=this.bindGroup(s);this.barrels&&(this.barrels.bindGroup=this.barrelBindGroup()),this.walls&&(this.walls.bindGroup=this.wallBindGroup()),this.renderer.invalidate?.()}writeSlice(e,s,r=null){let a=this.uniformF32||(this.uniformF32=new Float32Array(this.uniformScratch)),n=this.uniformU32||(this.uniformU32=new Uint32Array(this.uniformScratch));a.fill(0);let i=r?.color||e.color;a[0]=i[0],a[1]=i[1],a[2]=i[2],a[3]=i.length>3?i[3]:1;let o=e.offsetLayers,c=o?o[0]:e.layerId,l=o?o[1]:e.layerId;a[4]=e.z+.5*((s?.[c]||0)+(s?.[l]||0));let d=this.context?.flat?.get(e.layerId);d&&(a[4]=e.z-d.z,a[44]=d.offset[0]||0,a[45]=d.offset[1]||0);let f=e.role===void 0||e.role==="copper";n[5]=f?this.overlay.mode:0;let m=(this.context||{}).isolateNet||!e.outer&&this.renderer.innerCopperMode==="lit";n[7]=f?2|(m?1:0):0;let p=f?e.field:null;if(n[6]=p?1:0,p){a[8]=p.originMm[0],a[9]=p.originMm[1];let h=p.pitchMm,y=Array.isArray(h);a[10]=y?h[0]:h,a[11]=y?h[1]:h,n[12]=p.width,n[13]=p.height}a[16]=this.overlay.range[0],a[17]=this.overlay.range[1];let u=e.bounds;if(a[20]=u[0],a[21]=u[1],a[22]=u[2],a[23]=u[3],a[24]=r?.metallic??0,a[25]=r?.roughness??.72,a[26]=e.faceDown??e.bottom?-1:1,a[27]=f?1:0,e.zTop!==void 0){let h=a[4]-e.z;a[28]=e.zBottom+h,a[29]=e.zTop+h}n[30]=e.subtractShapes||0,a[31]=e.dilate||0,this.eye&&(a[32]=this.eye[0],a[33]=this.eye[1],a[34]=this.eye[2],a[35]=this.eye[3]);let g=e.role!=="dielectric"?this.boardClip:null;g&&(a[36]=g.originMm[0],a[37]=g.originMm[1],a[38]=g.pitchMm,a[39]=g.pitchMm,n[40]=g.width,n[41]=g.height,n[42]=1),this.device.queue.writeBuffer(e.uniform,0,this.uniformScratch)}copperLooks(){let e=new Map;for(let s of this.renderer.entries||[]){let r=Number(s.layerId);if(s.kind!=="copper"||e.has(r))continue;let a=s.color||s.material?.baseColor;e.set(r,{color:a&&a.length<4?[...a,1]:a,metallic:s.material?.metallic||0,roughness:s.material?.roughness??.72})}for(let[s,r]of this.renderer.copperColors||[])e.has(s)||e.set(s,{color:r.length<4?[...r,1]:r,metallic:0,roughness:.72});return e}boardLooks(){let e={};for(let s of this.renderer.entries||[]){if(s.kind!=="board"||e[s.boardRole])continue;let r=s.color||s.material?.baseColor;e[s.boardRole]={color:r&&r.length<4?[...r,1]:r,metallic:s.material?.metallic||0,roughness:s.material?.roughness??.72}}return F1(e,this.renderer.stackupLooks)}laminateColor(){return this.slices.find(e=>e.role==="dielectric"&&e.color)?.color||null}lookFor(e,s,r,a){if(e.role===void 0||e.role==="copper"){let c=s.get(e.layerId);if(!a.xray||!c)return c;let l=Math.max(1,this.xrayFaces||1);return{...c,metallic:0,color:[...N1,1-(1-C1)**(1/l)]}}let n=a.boardOpacity??1,i=(c,l)=>{let d=r[c];if(!d)return null;let f=d.color||[1,1,1,1];return{...d,color:[f[0],f[1],f[2],l(Number.isFinite(f[3])?f[3]:1)]}};if(e.role==="dielectric"){let c=n*(.15+.85*(a.assemblyOpacity??1));return e.color?{...r.substrate||{metallic:0,roughness:.72},color:[...e.color.slice(0,3),c]}:i("substrate",()=>c)}let o=a.assemblyOpacity??1;return e.role==="mask"?i("soldermask",c=>Math.min(c,.72)*n*o):e.role==="silk"?i("silkscreen",c=>Math.min(c,.92)*n*o):i("paste",c=>c)}slabBackFace(e,s){if(!e.pairedSlab||!this.eye)return!1;let[,,r,a]=this.eye;if(a){let n=r/a,i=e.offsetLayers,o=i?i[0]:e.layerId,c=i?i[1]:e.layerId,l=.5*((s?.[o]||0)+(s?.[c]||0));return e.faceDown?n>e.zTop+l:n<e.zBottom+l}return e.faceDown?r<-1e-6:r>1e-6}encodeInto(e,s,r,a=!1,n={}){this.context=n,this.renderer.netMaskBuffer!==this.boundNetMask&&this.rebind();let i=this.copperLooks(),o=this.boardLooks();this._frameCopperLooks=i,this._frameBoardLooks=o,n.matrix&&this.writeView(n.matrix,s,n);let c=this.activeSet(),l=a?this.pipelines.pick:c.color,f=this.boardShown(n)&&(n.boardOpacity??1)>=.999,b=0;a||this.drawnLayers.fill(0);let m=this.slices;if(!a&&!n.flat&&this.eye){let[,,u,g]=this.eye;(g?u<0:u>0)&&(m=[...this.slices].reverse())}let p=!a&&!n.flat?new Set:null;for(let u of m){let g=u.role===void 0||u.role==="copper";if((g?r&&!r.has(u.layerId):a||u.role!=="dielectric"||!f)||g&&n.xray&&!a||n.onlySlices&&!n.onlySlices.has(u)||g&&!u.outer&&u.role!==void 0&&this.renderer.innerCopperMode==="none"||u.role==="dielectric"&&!u.skin&&this.renderer.innerCopperMode!=="all"||this.behindBoard(u,n)||!a&&!n.flat&&!n.onlySlices&&g&&this.slabBackFace(u,s))continue;let h=!a&&!n.flat&&(u.walls||g&&u.pairedSlab)&&(!p||!p.has(u.layerId));this.encodeSlice(e,l,u,"opaque",s,this.lookFor(u,i,o,n),h),h&&p&&p.add(u.layerId),!a&&g&&(u.face===(u.bottom?"bottom":"top")||u.pairedSlab)&&(this.drawnLayers[u.layerId]=1),b+=1}return f&&!a&&(b+=this.encodeWalls(e,!1)),this.stencil&&e.setStencilReference(1),b}layerZ(e){let s=this.slices.filter(r=>(r.role===void 0||r.role==="copper")&&r.layerId===e).map(r=>r.z);return s.length?(Math.min(...s)+Math.max(...s))/2:null}boardShown(e){return(e.showBoard??!0)&&!e.panelLayer}behindBoard(e,s){if(!this.skin||!this.eye||this.renderer.innerCopperMode==="all"||!this.boardShown(s)||(s.boardOpacity??1)<.999)return!1;let[,,r,a]=this.eye,n=a?r>this.skin.top:r<0,i=a?r<this.skin.bottom:r>0;return e.faceDown?n:i}encodeBlended(e,s,r,a={}){if(!this.stencil)return 0;this.context=a;let n=a===this._lastViewContext&&this._frameCopperLooks?this._frameCopperLooks:this.copperLooks(),i=a===this._lastViewContext&&this._frameBoardLooks?this._frameBoardLooks:this.boardLooks(),o=this.boardShown(a),c=o&&(a.boardOpacity??1)<.999,l=0,d=a.xray?this.faintPipelines():this.activeSet().color,f=(u,g)=>{this.behindBoard(u,a)||(this.encodeSlice(e,d,u,g,s,this.lookFor(u,n,i,a)),l+=1)};for(let u of this.slices)c&&u.role==="dielectric"&&(!a.xray||u.skin)&&f(u,"blend");if(c&&(l+=this.encodeWalls(e,!0)),a.xray){let u=this.copperBackToFront(r,{oneFace:!0});this.xrayFaces=u.length;for(let g of u)f(g,"blend");return e.setStencilReference(1),l}let b=o&&(a.assemblyOpacity??1)>.01,m=u=>!P1(a.hiddenBoardLayers,u),p=new Set;for(let u of this.slices){if(u.role!=="mask"||!b||!m(u)||this.behindBoard(u,a))continue;let g=this.twins.get(u);if(!g?.foot||a.interactive){f(u,"mask");continue}let h=this.slices.filter(y=>y.role==="silk"&&y.faceDown===u.faceDown&&m(y)&&!this.behindBoard(y,a));for(let y of h)p.add(y);l+=this.encodeConformal(e,u,g,h,s,y=>this.lookFor(y,n,i,a))}for(let u of this.slices)u.role==="paste"&&m(u)&&!a.hidePaste&&!a.panelLayer&&(!r||r.has(u.offsetLayers?.[0]))&&f(u,"blend");for(let u of this.slices)u.role==="silk"&&b&&m(u)&&!p.has(u)&&f(u,"blend");return e.setStencilReference(1),l}copperBackToFront(e,{oneFace:s=!1,only:r=null}={}){let a=this.slices.filter(d=>(d.role===void 0||d.role==="copper")&&(!e||e.has(d.layerId))&&!(!d.outer&&d.role!==void 0&&this.renderer.innerCopperMode==="none")),[,,n,i]=this.eye||[0,0,1,1],o=a.length?a.reduce((d,f)=>d+f.z,0)/a.length:0,c=i?n>o:n<0,l=c?"top":"bottom";return a.filter(d=>(!s||!d.face||d.face===l||!a.some(f=>f!==d&&f.layerId===d.layerId&&f.face===l))&&(!r||r.has(d))).sort((d,f)=>c?d.z-f.z:f.z-d.z)}netIndex(){if(this.litIndex)return this.litIndex;let e=new Map,s=new Map,r=this.operationNets||[],a=(n,i,o,c,l,d)=>{if(!n)return;let f=e.get(n);f||e.set(n,f=new Set),f.add(i);let b=s.get(n);b?(b[0]=Math.min(b[0],o,l),b[1]=Math.min(b[1],c,d),b[2]=Math.max(b[2],o,l),b[3]=Math.max(b[3],c,d)):s.set(n,[Math.min(o,l),Math.min(c,d),Math.max(o,l),Math.max(c,d)])};for(let n of this.slices){if(!(n.role===void 0||n.role==="copper")||!n.lowered)continue;let{shapes:i,covers:o}=n.lowered,c=new Uint32Array(i.buffer,i.byteOffset,i.byteLength/4),l=new Float32Array(i.buffer,i.byteOffset,i.byteLength/4);for(let b=0;b+20<=c.length;b+=20){let m=r[c[b+1]]||0;if(!m)continue;let[p,u,g,h,y,w,v,x,T,E]=[l[b+4],l[b+5],l[b+6],l[b+7],l[b+8],l[b+9],l[b+10],l[b+11],l[b+12],l[b+13]],A=[p*v+u*x,p*T+u*x,p*v+u*E,p*T+u*E],N=[g*v+h*x,g*T+h*x,g*v+h*E,g*T+h*E];a(m,n,Math.min(...A)+y,Math.min(...N)+w,Math.max(...A)+y,Math.max(...N)+w)}let d=new Uint32Array(o.buffer,o.byteOffset,o.byteLength/4),f=new Float32Array(o.buffer,o.byteOffset,o.byteLength/4);for(let b=0;b+6<=d.length;b+=6)a(r[d[b]]||0,n,f[b+2],f[b+3],f[b+4],f[b+5])}return this.litIndex={slices:e,extents:s},this.litIndex}litFacingSlices(e,s=null){return new Set(this.copperBackToFront(s,{oneFace:!0,only:this.litSlices(e)}))}litSlices(e){let{slices:s}=this.netIndex(),r=new Set;for(let a of e)for(let n of s.get(a)||[])r.add(n);return r}litExtent(e,s){let{extents:r}=this.netIndex(),a=null;for(let o of e){let c=r.get(o);c&&(a=a?[Math.min(a[0],c[0]),Math.min(a[1],c[1]),Math.max(a[2],c[2]),Math.max(a[3],c[3])]:[...c])}if(!a)return null;let n=1/0,i=-1/0;for(let o of this.litSlices(e)){let[c,l]=o.offsetLayers||[o.layerId,o.layerId],d=.5*((s?.[c]||0)+(s?.[l]||0));n=Math.min(n,(o.zBottom??o.z)+d),i=Math.max(i,(o.zTop??o.z)+d)}return[a[0]/1e3,-a[3]/1e3,n,a[2]/1e3,-a[1]/1e3,i]}encodeNetOnTop(e,s,r,a={}){if(!this.stencil)return 0;this.context={...a,isolateNet:!0};let n=this.activeSet().color,i=this.copperLooks(),o=0;for(let c of this.copperBackToFront(r,{oneFace:!0,only:a.litNets?this.litSlices(a.litNets):null})){let l=this.onTopTwin(this.drawnSlice(c)),d=i.get(c.layerId),f=this.sliceRect(l,s);f!==null&&(f&&e.setScissorRect(f.x,f.y,f.width,f.height),this.writeSlice(l,s,d),e.setBindGroup(0,l.bindGroup),this.encodeStencilled(e,n,l,"blend",s,!this.context?.flat),f&&e.setScissorRect(this.viewport.x,this.viewport.y,this.viewport.width,this.viewport.height),o+=1)}return e.setStencilReference(1),this.context=a,o}faintPipelines(e=this.renderer?.activeSampleCount||this.samples){let s=this.faintBySamples.get(e);if(!s){let r=new Set(["shapeMask","fan","coverSubtract","shapeBlend","coverBlend","coverClear","clear"]),a=Bn(Yo(this.renderer,e),this.renderer.format,!1,n=>n);s={};for(let[n,i]of Object.entries(a))r.has(n)&&(s[n]=this.device.createRenderPipeline({...i,label:`${i.label}-faint`,depthStencil:{...i.depthStencil,depthWriteEnabled:!1}}));this.faintBySamples.set(e,s)}return s}onTopTwin(e){this.onTopTwins||=new Map;let s=this.onTopTwins.get(e);return s||(s={...e,uniform:this.device.createBuffer({label:`analytic-on-top-${e.key}`,size:256,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),field:null},s.bindGroup=this.bindGroup(s),this.onTopTwins.set(e,s)),s}encodeSlice(e,s,r,a,n,i,o=r.walls){let c=this.drawnSlice(r),l=s===this.pipelines.pick?void 0:this.sliceRect(c,n);l!==null&&(l&&e.setScissorRect(l.x,l.y,l.width,l.height),this.encodeSliceIn(e,s,c,a,n,i,o),l&&e.setScissorRect(this.viewport.x,this.viewport.y,this.viewport.width,this.viewport.height))}sliceRect(e,s){let r=this.viewport,a=this.viewMatrix;if(!r||!a||!e.bounds||this.context?.flat)return;let n=e.offsetLayers,i=n?n[0]:e.layerId,o=n?n[1]:e.layerId,c=.5*((s?.[i]||0)+(s?.[o]||0)),l=e.z+c,d=(e.zBottom??e.z)+c,f=(e.zTop??e.z)+c,b=(e.zLow??e.z)+c,m=Math.min(l,d,f,b),p=Math.max(l,d,f,b),u=e.bounds,g=u[0]*.001,h=u[2]*.001,y=-u[1]*.001,w=-u[3]*.001,v=a[0],x=a[1],T=a[3],E=a[4],A=a[5],N=a[7],I=a[8],R=a[9],C=a[11],_=a[12],P=a[13],O=a[15],F=r.x,D=r.y,$=.5*r.width,q=.5*r.height,Q=1/0,te=1/0,X=-1/0,V=-1/0;for(let Ce=0;Ce<8;Ce+=1){let B=Ce&1?h:g,L=Ce&2?w:y,G=Ce&4?p:m,ee=T*B+N*L+C*G+O;if(!(ee>1e-9))return;let oe=1/ee,ue=F+((v*B+E*L+I*G+_)*oe+1)*$,Ee=D+(1-(x*B+A*L+R*G+P)*oe)*q;ue<Q&&(Q=ue),ue>X&&(X=ue),Ee<te&&(te=Ee),Ee>V&&(V=Ee)}let ae=Math.max(F,Math.floor(Q-An)),Me=Math.max(D,Math.floor(te-An)),we=Math.min(F+r.width,Math.ceil(X+An)),qe=Math.min(D+r.height,Math.ceil(V+An));return we<=ae||qe<=Me?null:{x:ae,y:Me,width:we-ae,height:qe-Me}}encodeSliceIn(e,s,r,a,n,i,o=r.walls){this.writeSlice(r,n,i),e.setBindGroup(0,r.bindGroup);let c=s!==this.pipelines.pick&&!this.context?.flat;this.stencil?this.encodeStencilled(e,s,r,a,n,c):this.encodeAddsOnly(e,s,r),a==="opaque"&&o&&this.encodeSlabWalls(e,s,r,n)}drawWallTiles(e,s,r,a,n,i,o,c){let l=this._frustumPlanes,d=o-i;if(!r||!l){if(c>0&&this.wallPixels(d)<c)return;e.draw(s,n,0,a);return}let f=this.viewMatrix,b=this.renderer.canvas,m=this.eye,p=-1,u=0;for(let g=0;g<r.length;g+=1){let h=r[g];Nn(l,h.x0,h.y0,i,h.x1,h.y1,o)||c>0&&kh(f,b,m,h.x0,h.y0,i,h.x1,h.y1,o,d)<c||(p>=0&&p+u===h.first?u+=h.count:(u>0&&e.draw(s,u,0,p),p=h.first,u=h.count))}u>0&&e.draw(s,u,0,p)}wallPixels(e){let s=this.viewMatrix,r=this.renderer.canvas;if(!s||!this.extent||!r)return 1/0;if(this._wallPixelsMatrix===s&&this._wallPixelsCache?.has(e))return this._wallPixelsCache.get(e);let[a,n]=this.extent,i=kh(s,r,this.eye,a[0],a[1],a[2],n[0],n[1],n[2],e);return this._wallPixelsCache&&(this._wallPixelsMatrix!==s&&(this._wallPixelsMatrix=s,this._wallPixelsCache.clear()),this._wallPixelsCache.set(e,i)),i}wallMinPixels(e="region"){let s=this.renderer?.canvas,r=s?.clientHeight>0?Math.max(1,s.height/s.clientHeight):1;return this.context?.interactive?e==="skirt"?Math.max(jr,2.5*r):Math.max(jr,1.5*r):e==="skirt"?r>1?Math.max(jr,.85*r):jr:jr*r}encodeSlabWalls(e,s,r,a=null){let n=r.offsetLayers,i=n?n[0]:r.layerId,o=n?n[1]:r.layerId,c=.5*((a?.[i]||0)+(a?.[o]||0)),l=(r.zBottom??r.z)+c,d=(r.zTop??r.z)+c,f=d-l,b=this.wallMinPixels("region"),m=this.wallMinPixels("skirt");!r.regionTiles&&!r.skirtTiles&&this.wallPixels(f)<Math.min(b,m)||(this.stencil&&e.setStencilReference(0),r.regionEdges&&Number.isFinite(b)&&(e.setPipeline(s.regionWall),this.drawWallTiles(e,6,r.regionTiles,0,r.regionEdges,l,d,b)),r.skirtEdges&&Number.isFinite(m)&&(e.setPipeline(s.skirt),this.drawWallTiles(e,12,r.skirtTiles,r.regionEdges,r.skirtEdges,l,d,m)))}encodeAddsOnly(e,s,r){let a=r.shapeCount-r.subtractShapes;a&&(e.setPipeline(s.shapeAdd),e.draw(6,a,0,r.subtractShapes))}encodeStencilled(e,s,r,a="opaque",n=null,i=!1){let o=(c,l=Ka[c].reference)=>{e.setPipeline(s[c]),e.setStencilReference(l)};this.encodeFill(e,r,o,a,n,i),a==="mask"&&(o("tintCovered"),e.draw(6),o("tintPlain"),e.draw(6)),o("clear"),e.draw(6)}drawShapeTiles(e,s,r,a,n,i){if(!s||!i){e.draw(6,a,0,r);return}let o=-1,c=0;for(let l=0;l<s.length;l+=1){let d=s[l];Nn(i,d.x0,d.y0,n,d.x1,d.y1,n)||(o>=0&&o+c===d.first?c+=d.count:(c>0&&e.draw(6,c,0,o),o=d.first,c=d.count))}c>0&&e.draw(6,c,0,o)}encodeFill(e,s,r,a,n=null,i=!1){let o=a==="footprint",c=i?this._frustumPlanes:null,l=s.z||0;if(c&&n){let f=s.offsetLayers,b=f?f[0]:s.layerId,m=f?f[1]:s.layerId;l+=.5*((n[b]||0)+(n[m]||0))}s.subtractShapes&&!o&&(r("shapeMask"),this.drawShapeTiles(e,s.subtractShapeTiles,0,s.subtractShapes,l,c)),o||this.encodeBatches(e,s,!0,r,a,n,i);let d=s.shapeCount-s.subtractShapes;d&&(a==="opaque"?r("shapeAdd",s.mark?33:32):r({mask:"shapeLay",blend:"shapeBlend",footprint:"footShape",onFoot:"shapeOnFoot",offFoot:"shapeOffFoot"}[a]),this.drawShapeTiles(e,s.addShapeTiles,s.subtractShapes,d,l,c)),this.encodeBatches(e,s,!1,r,a,n,i)}encodeConformal(e,s,{low:r,foot:a},n,i,o){let c=[s,r,a,...n,...n.map(f=>this.twins.get(f)?.low).filter(Boolean)],l=H1(c.map(f=>this.sliceRect(f,i)));if(l===null)return 0;l&&e.setScissorRect(l.x,l.y,l.width,l.height);let d=this.encodeConformalIn(e,s,{low:r,foot:a},n,i,o);return l&&e.setScissorRect(this.viewport.x,this.viewport.y,this.viewport.width,this.viewport.height),d}encodeConformalIn(e,s,{low:r,foot:a},n,i,o){let c=this.activeSet().color,l=T=>Ka[T==="step"||T==="regionStep"?"coat":T],d=(T,E=l(T).reference)=>{e.setPipeline(c[T]),e.setStencilReference(E)},f=(T,E)=>{this.writeSlice(T,i,E),e.setBindGroup(0,T.bindGroup)},b=o(s),m=!this.context?.flat;f(a,b),this.encodeFill(e,a,d,"footprint",i,m),f(s,b),this.encodeFill(e,s,d,"mask",i,m),d("tintHigh"),e.draw(6),e.setBindGroup(0,a.bindGroup);let p=a.offsetLayers,u=p?p[0]:a.layerId,g=p?p[1]:a.layerId,h=.5*((i?.[u]||0)+(i?.[g]||0)),y=(a.zBottom??a.z??0)+h,w=(a.zTop??a.z??0)+h,v=this.wallMinPixels("region"),x=this.wallMinPixels("skirt");a.regionEdges&&Number.isFinite(v)&&(d("regionStep"),this.drawWallTiles(e,6,a.regionTiles,0,a.regionEdges,y,w,a.regionTiles?v:0)),a.skirtEdges&&Number.isFinite(x)&&(a.skirtTiles||this.wallPixels(w-y)>=x)&&(d("step"),this.drawWallTiles(e,12,a.skirtTiles,a.regionEdges,a.skirtEdges,y,w,x)),e.setBindGroup(0,s.bindGroup),d("clearLay"),e.draw(6),f(r,b),this.encodeFill(e,r,d,"mask",i,m),d("tintLow"),e.draw(6),d("clearLay"),e.draw(6);for(let T of n){let E=o(T);f(T,E),this.encodeFill(e,T,d,"onFoot",i,m),d("clear"),e.draw(6);let A=this.twins.get(T)?.low;A&&(f(A,E),this.encodeFill(e,A,d,"offFoot",i,m),d("clear"),e.draw(6))}return e.setBindGroup(0,s.bindGroup),d("clearFoot"),e.draw(6),e.setStencilReference(1),1+n.length}drawFanTiles(e,s,r,a){let n=s.tiles;if(!n||!a)return e.draw(s.vertexCount,1,s.firstVertex,0),s.vertexCount;let i=-1,o=0,c=0;for(let l=0;l<n.length;l+=1){let d=n[l];Nn(a,d.x0,d.y0,r,d.x1,d.y1,r)||(i>=0&&i+o===d.firstVertex?o+=d.vertexCount:(o>0&&(e.draw(o,1,i,0),c+=o),i=d.firstVertex,o=d.vertexCount))}return o>0&&(e.draw(o,1,i,0),c+=o),c}encodeBatches(e,s,r,a,n="opaque",i=null,o=!1){let c=s.batches.findLast(f=>!f.subtract),l=o?this._frustumPlanes:null,d=s.z||0;if(l&&i){let f=s.offsetLayers,b=f?f[0]:s.layerId,m=f?f[1]:s.layerId;d+=.5*((i[b]||0)+(i[m]||0))}for(let f of s.batches){if(f.subtract!==r||!s.fans||(a("fan"),e.setVertexBuffer(0,s.fans),this.drawFanTiles(e,f,d,l)===0&&f.tiles&&l))continue;!r&&n==="opaque"&&(s.mark||s.role==="dielectric")&&(a("coverMark",s.mark?65:64),e.draw(6,f.coverCount,0,f.firstCover));let m={opaque:"coverAdd",blend:"coverBlend",mask:"coverLay",footprint:"footCover",onFoot:"coverOnFoot",offFoot:"coverOffFoot"}[n];a(r?"coverSubtract":m),e.draw(6,f.coverCount,0,f.firstCover),!r&&(f!==c||n==="footprint")&&(a("coverClear"),e.draw(6,f.coverCount,0,f.firstCover))}}gpuMemoryBytes(){let e=this.valuesBuffer===this.emptyValues?0:this.valuesBuffer.size;this.barrels&&(e+=this.barrels.count*Va),this.walls&&(e+=this.walls.count*hu);let s=new Set;for(let r of this.slices.flatMap(a=>a.plain?[a,a.plain]:[a]))for(let a of[r.shapes,r.covers,r.fans,r.uniform,r.edges,r.cuts])a&&s.add(a);for(let r of s)e+=r.size;return e+this.fieldCache.bytes()}stats(){return{slices:this.slices.map(e=>({key:e.key,role:e.role||"copper",face:e.face,layerId:e.layerId,z:e.z,shapes:e.shapeCount,subtractShapes:e.subtractShapes,regionBatches:e.batches.length,fanVertices:e.lowered.fanVertices.length/2,covers:e.lowered.covers.length/6,approximations:e.lowered.stats})),overlay:this.overlay.mode,barrels:this.barrels?{count:this.barrels.count,skipped:this.barrels.skipped}:null,walls:this.walls?.count||0,gpuMemoryBytes:this.gpuMemoryBytes(),degraded:!this.stencil}}makePlainSlabs(e){let s=new Map;for(let r of this.slices){if(r.role!=="dielectric"||!r.lowered)continue;s.has(r.lowered)||s.set(r.lowered,gh(r.lowered));let a=s.get(r.lowered);a&&(r.plain=this.uploadSlice({...r,lowered:a,plain:null},e))}}drawnSlice(e){return this.separated&&e.plain?e.plain:e}releaseSlices(){for(let s of this.onTopTwins?.values()||[])s.uniform.destroy();this.onTopTwins=null;for(let s of this.twins?.values()||[])for(let r of Object.values(s))r.uniform.destroy();this.twinBuffers?.forEach(s=>s.destroy()),this.twinBuffers=[],this.twins=new Map;let e=new Set;for(let s of this.slices.flatMap(r=>r.plain?[r,r.plain]:[r]))for(let r of[s.shapes,s.covers,s.fans,s.uniform,s.edges,s.cuts])r&&e.add(r);for(let s of e)s.destroy();this.fieldCache?.clear(),this.slices=[]}destroy(){this.releaseSlices(),this.barrels?.buffer.destroy(),this.walls?.buffer.destroy(),this.arrows?.buffer.destroy(),this.drawnLayersBuffer?.destroy(),this.palette?.destroy(),this.netsBuffer?.destroy(),this.barrelView?.destroy(),this.layerOffsets?.destroy(),this.valuesBuffer&&this.valuesBuffer!==this.emptyValues&&this.valuesBuffer.destroy(),this.emptyValues?.destroy(),this.emptyField?.destroy(),this.boardClip?.texture.destroy(),this.emptyClip?.destroy()}};function V1({data:t,width:e,height:s}){let r=e+2,a=s+2,n=new Uint8Array(r*a);for(let i=0;i<s;i+=1)for(let o=0;o<e;o+=1)if(t[i*e+o])for(let c=0;c<3;c+=1)n.fill(1,(i+c)*r+o,(i+c)*r+o+3);return{data:n,width:r,height:a}}function H1(t){let e=null;for(let s of t){if(s===void 0)return;if(!s)continue;if(!e){e={...s};continue}let r=Math.min(e.x,s.x),a=Math.min(e.y,s.y);e={x:r,y:a,width:Math.max(e.x+e.width,s.x+s.width)-r,height:Math.max(e.y+e.height,s.y+s.height)-a}}return e}function q1(t){let e=W1(Array.from(t,Number));if(!e)return[0,0,-1,0];let s=l=>[0,1,2,3].map(d=>e[d]*l[0]+e[4+d]*l[1]+e[8+d]*l[2]+e[12+d]*l[3]),r=s([0,0,1,0]),a=Math.hypot(r[0],r[1],r[2]);if(Math.abs(r[3])>1e-9*Math.max(a,1e-30))return[r[0]/r[3],r[1]/r[3],r[2]/r[3],1];let n=s([0,0,1,1]),i=s([0,0,0,1]),o=[0,1,2].map(l=>i[l]/i[3]-n[l]/n[3]),c=Math.hypot(...o)||1;return[...o.map(l=>l/c),0]}function W1(t){let e=new Array(16);e[0]=t[5]*t[10]*t[15]-t[5]*t[11]*t[14]-t[9]*t[6]*t[15]+t[9]*t[7]*t[14]+t[13]*t[6]*t[11]-t[13]*t[7]*t[10],e[4]=-t[4]*t[10]*t[15]+t[4]*t[11]*t[14]+t[8]*t[6]*t[15]-t[8]*t[7]*t[14]-t[12]*t[6]*t[11]+t[12]*t[7]*t[10],e[8]=t[4]*t[9]*t[15]-t[4]*t[11]*t[13]-t[8]*t[5]*t[15]+t[8]*t[7]*t[13]+t[12]*t[5]*t[11]-t[12]*t[7]*t[9],e[12]=-t[4]*t[9]*t[14]+t[4]*t[10]*t[13]+t[8]*t[5]*t[14]-t[8]*t[6]*t[13]-t[12]*t[5]*t[10]+t[12]*t[6]*t[9],e[1]=-t[1]*t[10]*t[15]+t[1]*t[11]*t[14]+t[9]*t[2]*t[15]-t[9]*t[3]*t[14]-t[13]*t[2]*t[11]+t[13]*t[3]*t[10],e[5]=t[0]*t[10]*t[15]-t[0]*t[11]*t[14]-t[8]*t[2]*t[15]+t[8]*t[3]*t[14]+t[12]*t[2]*t[11]-t[12]*t[3]*t[10],e[9]=-t[0]*t[9]*t[15]+t[0]*t[11]*t[13]+t[8]*t[1]*t[15]-t[8]*t[3]*t[13]-t[12]*t[1]*t[11]+t[12]*t[3]*t[9],e[13]=t[0]*t[9]*t[14]-t[0]*t[10]*t[13]-t[8]*t[1]*t[14]+t[8]*t[2]*t[13]+t[12]*t[1]*t[10]-t[12]*t[2]*t[9],e[2]=t[1]*t[6]*t[15]-t[1]*t[7]*t[14]-t[5]*t[2]*t[15]+t[5]*t[3]*t[14]+t[13]*t[2]*t[7]-t[13]*t[3]*t[6],e[6]=-t[0]*t[6]*t[15]+t[0]*t[7]*t[14]+t[4]*t[2]*t[15]-t[4]*t[3]*t[14]-t[12]*t[2]*t[7]+t[12]*t[3]*t[6],e[10]=t[0]*t[5]*t[15]-t[0]*t[7]*t[13]-t[4]*t[1]*t[15]+t[4]*t[3]*t[13]+t[12]*t[1]*t[7]-t[12]*t[3]*t[5],e[14]=-t[0]*t[5]*t[14]+t[0]*t[6]*t[13]+t[4]*t[1]*t[14]-t[4]*t[2]*t[13]-t[12]*t[1]*t[6]+t[12]*t[2]*t[5],e[3]=-t[1]*t[6]*t[11]+t[1]*t[7]*t[10]+t[5]*t[2]*t[11]-t[5]*t[3]*t[10]-t[9]*t[2]*t[7]+t[9]*t[3]*t[6],e[7]=t[0]*t[6]*t[11]-t[0]*t[7]*t[10]-t[4]*t[2]*t[11]+t[4]*t[3]*t[10]+t[8]*t[2]*t[7]-t[8]*t[3]*t[6],e[11]=-t[0]*t[5]*t[11]+t[0]*t[7]*t[9]+t[4]*t[1]*t[11]-t[4]*t[3]*t[9]-t[8]*t[1]*t[7]+t[8]*t[3]*t[5],e[15]=t[0]*t[5]*t[10]-t[0]*t[6]*t[9]-t[4]*t[1]*t[10]+t[4]*t[2]*t[9]+t[8]*t[1]*t[6]-t[8]*t[2]*t[5];let s=t[0]*e[0]+t[1]*e[4]+t[2]*e[8]+t[3]*e[12];return s?e.map(r=>r/s):null}function Rh(t,e=1536){if(!t||t.length<12)return null;let[s,r,a,n]=[1/0,1/0,-1/0,-1/0];for(let m=0;m+3<t.length;m+=4)s=Math.min(s,t[m],t[m+2]),a=Math.max(a,t[m],t[m+2]),r=Math.min(r,t[m+1],t[m+3]),n=Math.max(n,t[m+1],t[m+3]);let i=1;[s,r,a,n]=[s-i,r-i,a+i,n+i];let o=Math.max(Math.max(a-s,n-r)/e,.02),c=Math.max(1,Math.ceil((a-s)/o)),l=Math.max(1,Math.ceil((n-r)/o)),d=new Uint8Array(c*l),f=Array.from({length:l},()=>[]);for(let m=0;m+3<t.length;m+=4){let[p,u,g,h]=[t[m],t[m+1],t[m+2],t[m+3]];if(u===h)continue;let y=Math.max(0,Math.ceil((Math.min(u,h)-r)/o-.5)),w=Math.min(l-1,Math.floor((Math.max(u,h)-r)/o-.5));for(let v=y;v<=w;v+=1)f[v].push(m)}let b=[];for(let m=0;m<l;m+=1){let p=r+(m+.5)*o;b.length=0;for(let u of f[m]){let[g,h,y,w]=[t[u],t[u+1],t[u+2],t[u+3]];h<=p!=w<=p&&b.push(g+(p-h)/(w-h)*(y-g))}b.sort((u,g)=>u-g);for(let u=0;u+1<b.length;u+=2){let g=Math.max(0,Math.ceil((b[u]-s)/o-.5)),h=Math.min(c-1,Math.floor((b[u+1]-s)/o-.5));h>=g&&d.fill(1,m*c+g,m*c+h+1)}}return{data:d,width:c,height:l,originMm:[s,r],pitchMm:o}}function X1(t,e,s=0){let r=new Map((e||[]).map(a=>[Number(a.id),a]));for(let a of t||[]){let n=r.get(Number(a.layerId));if(a.kind!=="copper"||!n||!a.quantMin||!a.quantSize)continue;let i=a.quantSize[2]===1;return a.quantMin[2]+(i?0:a.quantSize[2]/2)-Number(n.z_mm||0)/1e3}return Number(s||0)/1e3}async function rc({renderer:t,layers:e,colorFor:s,bytes:r,wasm:a,toleranceNm:n,nets:i=[],features:o=[],boardZOffsetMm:c=0,pack:l=null,cache:d=null,pool:f=null,netIds:b=null}){let m={},p=performance.now(),u=W=>{let pe=performance.now();m[W]=Math.round(pe-p),p=pe},g=l||await Cr(r,{wasm:a}),h=g.lowerSlice?g:null,y=async()=>h??=await Cr(r,{wasm:a});u("open");let w=X1(t.entries,e,c),{planned:v,unmatched:x}=Jf(g.header,e,w),T=new Map(e.map(W=>[Number(W.id),W])),E=performance.now(),A=[...new Set(v.map(W=>W.key))],N=n??ws,I=new Map,R=d?{cacheKey:d.cacheKey,wasmKey:Fs(),toleranceNm:N}:null;if(R){let W=A.filter(pe=>!I.has(pe));for(let[pe,ct]of await Or(d.store,R,W))I.set(pe,ct);m.cached=A.filter(pe=>I.has(pe)).length}let C=A.filter(W=>!I.has(W)),_=oh(g.header),P=new Set,O=R&&typeof d.store.adopt=="function"&&d.store.enabled!==!1?{identity:R,writes:[],adopt(W,pe){d.store.adopt(xn(R.cacheKey,R.wasmKey,R.toleranceNm,W),pe),P.add(W)}}:null,F=C.length?f?await f.lower(C,N,_,O):await dh(r,C,N,a??Nr(),{weights:_}):new Map;m.lowerIn=C.length?F?"workers":"main":"none";let D=new Map;for(let W of C){let pe=F?.get(W);D.set(W,pe||(await y()).lowerSlice(W,n)),I.set(W,pe?kn(pe):D.get(W))}let $=v.map(W=>({...W,color:W.role==="copper"?s(T.get(W.layerId)):W.color||[1,1,1,1],lowered:I.get(W.key)})),q=bh($),Q=q.map(([W,pe])=>En(W,pe)),te=R?await Or(d.store,R,Q):new Map,X=q.filter((W,pe)=>!te.has(Q[pe])),V=X.length&&f?await f.steps(X.map(([W,pe])=>[pe.lowered,W.lowered]),O,X.map(([W,pe])=>En(W,pe))):[],ae=new Map;X.forEach(([W,pe],ct)=>{V[ct]&&ae.set(En(W,pe),V[ct])}),q.forEach(([W],pe)=>{let ct=ae.get(Q[pe]);W.step=te.get(Q[pe])||ct&&kn(ct)||null}),m.steps=`${te.size} cached, ${ae.size} in workers, ${q.length-te.size-ae.size} here`;let Me=W=>!!F?.get(W)||ae.has(W),we=new Map([...D,...ae].filter(([W])=>!(O&&Me(W)))),qe=R&&we.size?Vo(d.store,R,we):Promise.resolve(),Ce=performance.now()-E;u("lower"),await os.prewarm(t);let B=new os(t);B.setSlices($),u("slices");let L=$.find(W=>W.role==="dielectric"&&W.lowered?.contourEdges?.length)?.lowered.contourEdges,G=Rh(L),ee=await g.barrels();B.setBarrels(Zf(g.header,ee,$,L)),B.setBoardClipMask(G),u("barrels");let oe=new Set;for(let W=0;W<ee.words.length;W+=wn)oe.add(ee.words[W]);B.edgePlated=!!g.header.stack?.edge_plating,B.setWalls(eh($,I,e,w)),u("walls");let ue=b?null:await g.netIndices?.(),Ee=b||th(ue?{header:g.header,netIndices:()=>ue}:g,i);B.setOperationNets(Ee),u("nets");let Es=Promise.resolve();if(R){let W=ue?Vo(d.store,R,new Map([[Br,rh(g.header,ee,ue)]])):Promise.resolve(),pe=O?[...D.keys(),...ae.keys()].filter(Me):[];Es=Promise.all([qe,W,...O?.writes||[]]).then(()=>{if(pe.every(ct=>P.has(ct)))return ih(d.store,R)})}let Mt=new Map;for(let W of o||[])W?.sourceUid&&(Mt.has(W.sourceUid)||Mt.set(W.sourceUid,[]),Mt.get(W.sourceUid).push(W));return u("features"),h&&h!==g&&h.free(),{cacheWrites:Es,pack:g,analytic:B,unmatched:x,lowerMs:Ce,timings:m,zOffset:w,operations:Ls(g.header),overlay:null,netIds:Ee,featuresBySource:Mt,barrelOperations:oe,lowered:I}}async function Pn(t,e){let s=(await t.pack.binding(e))?.source_uid,r=s?t.featuresBySource?.get(s)||[]:[],a=t.netIds?.[e]||0,n=r.find(i=>Number(i.netId)===a)||r[0];return n?Number(n.id):0}async function ac(t,e,s){let r=el+e;if(s.features.has(r))return r;let a=await t.pack.binding(e);if(!a)return 0;let n=String(a.refdes||""),i=String(a.pad_number||"");if(n&&!i)return Number(s.componentFeatures.get(n)?.featureId||0);let o=Number(t.netIds?.[e]||0);return!i&&!o?0:(s.features.set(r,{id:r,kind:String(a.source_kind||"copper"),...n?{designator:n}:{},...i?{padNumber:i}:{},netId:o,sourceUid:String(a.source_uid||""),bounds:null}),r)}function Bh(t,e){if(!e)return t.analytic.clearOverlay(),t.overlay=null,null;if(e.kind==="operation_values"){let s=Ko(e.values,t.operations),r=e.range||js(s);t.analytic.setOperationValues(s,r),t.overlay={...e,values:s,range:r}}else if(e.kind==="field_tiles"){let s=Qf(e.tiles),r=e.range||js([...s.values()].flatMap(a=>[...js(a.values)]));t.analytic.setFieldRasters(s,r),t.overlay={...e,range:r,slices:[...s.keys()]}}else if(e.kind==="field_grid"){let s=vn(e.grid),r=e.range||js([...s.values()].flatMap(n=>[...js(n.values)])),a=e.values?Ko(e.values,t.operations):null;t.analytic.setFieldRasters(s,r,a),t.overlay={kind:e.kind,quantity:e.quantity,units:e.units,range:r,slices:[...s.keys()],barrels:a,net:e.grid?.net??null}}else throw new TypeError(`unknown analytic overlay kind ${e.kind}`);return{kind:e.kind,range:t.overlay.range}}function sc(t,e,s=!1){let[r,a]=Array.isArray(t.pitchMm)?t.pitchMm:[t.pitchMm,t.pitchMm],n=(e[0]-t.originMm[0])/r-.5,i=(e[1]-t.originMm[1])/a-.5,o=(g,h)=>g<0||h<0||g>=t.width||h>=t.height?NaN:t.values[h*t.width+g],[c,l]=[Math.floor(n),Math.floor(i)],[d,f]=[n-c,i-l],b=o(c,l),m=o(c+1,l),p=o(c,l+1),u=o(c+1,l+1);return[b,m,p,u].every(Number.isFinite)?(b*(1-d)+m*d)*(1-f)+(p*(1-d)+u*d)*f:s?NaN:o(Math.floor(n+.5),Math.floor(i+.5))}function $1(t,e,s){let[r,a]=Array.isArray(t.pitchMm)?t.pitchMm:[t.pitchMm,t.pitchMm],n=(e[0]-t.originMm[0])/r-.5,i=(e[1]-t.originMm[1])/a-.5,o=NaN,c=1/0;for(let l=Math.floor(i)-s+1;l<=Math.floor(i)+s;l+=1)for(let d=Math.floor(n)-s+1;d<=Math.floor(n)+s;d+=1){if(d<0||l<0||d>=t.width||l>=t.height)continue;let f=t.values[l*t.width+d],b=(d-n)**2+(l-i)**2;Number.isFinite(f)&&b<c&&([o,c]=[f,b])}return o}function Oh(t){let e=new Map;for(let s of t.analytic.slices){if(!s.field||!(s.role===void 0||s.role==="copper"))continue;let r=e.get(s.layerId);(!r||s.z>r.z)&&e.set(s.layerId,s)}return[...e.values()].map(s=>({slice:s,key:s.key,layerId:s.layerId,cells:s.field.values.reduce((r,a)=>r+(Number.isFinite(a)?1:0),0)}))}function Ph(t,e){if(!e)return 0;let s=(t||[]).find(r=>r?.name===e)||(t||[]).find(r=>(r?.aliases||[]).includes(e));return s&&Number(s.id)||0}var Nh=48,Y1=70,Ch=2e-6,J1=.95;function Q1(t,e,s,{spacingMm:r=null,floor:a=.001,density:n=Y1,width:i=.07,minLength:o=.3}={}){let c=t.filter(w=>w.role==="copper"&&e.has(w.key)&&s.has(w.key)&&w.face===(w.bottom?"bottom":"top"));if(!c.length)return{data:new ArrayBuffer(0),count:0,spacingMm:0,max:0,reference:0};let l=c.reduce((w,v)=>[Math.min(w[0],v.bounds[0]),Math.min(w[1],v.bounds[1]),Math.max(w[2],v.bounds[2]),Math.max(w[3],v.bounds[3])],[1/0,1/0,-1/0,-1/0]),d=r||Math.max(l[2]-l[0],l[3]-l[1])/n,f=[];for(let w of c){let[v,x]=[e.get(w.key),s.get(w.key)],[T,E,A,N]=w.bounds;for(let I=l[0]+Math.ceil((T-l[0])/d)*d+d/2;I<=A;I+=d)for(let R=l[1]+Math.ceil((E-l[1])/d)*d+d/2;R<=N;R+=d){let C=sc(v,[I,R],!0),_=sc(x,[I,R],!0),P=Math.hypot(C,_);P>0&&f.push({face:w,x:I,y:R,jx:C,jy:_,size:P})}}let b=f.map(w=>w.size).sort((w,v)=>w-v),m=b.length?b[b.length-1]:0,p=b.length?b[Math.min(b.length-1,Math.floor(J1*b.length))]:0,u=f.filter(w=>w.size>=a*p),g=new ArrayBuffer(u.length*Nh),h=new Float32Array(g),y=new Uint32Array(g);return u.forEach((w,v)=>{let x=v*(Nh/4),[T,E]=w.face.offsetLayers||[w.face.layerId,w.face.layerId],A=w.face.bottom?-Ch:Ch,N=Math.min(1,w.size/p),I=.9*d*(o+(1-o)*Math.sqrt(N))/1e3;h.set([w.x/1e3,-w.y/1e3,w.face.z+A,i*d/1e3,w.jx/w.size,-w.jy/w.size,I,N],x),y.set([T,E,0,0],x+8)}),{data:g,count:u.length,spacingMm:d,max:m,reference:p}}function nc(t,e){if(!e)return t.analytic.setArrows(null),t.vectors=null,t.vectorInput=null,null;let s=t.analytic.style,r=Q1(t.analytic.slices,vn(e.x),vn(e.y),{density:s.arrowDensity,width:s.arrowWidth,minLength:s.arrowMinLength});return t.analytic.setArrows(r),t.vectorInput=e,t.vectors={quantity:e.quantity,units:e.units,max:r.max,reference:r.reference,spacingMm:r.spacingMm},{count:r.count,max:r.max,reference:r.reference,spacingMm:r.spacingMm}}function Fh(t,e){let s=t.analytic.style,r=t.analytic.setStyle(e);return["arrowDensity","arrowWidth","arrowMinLength"].some(n=>s[n]!==r[n])&&t.vectorInput&&nc(t,t.vectorInput),r}function Lh(t,e){for(let s of t?.chunks||[]){let r=Number(s.first_operation_index);if(e>=r&&e<r+Number(s.operation_count||0))return s.slice_key}return null}function Fn(t,e,s,r=null,a=null,n=0){let i=null;for(let o of t.analytic.slices){if(!o.field||Math.abs(e.direction[2])<1e-12||r&&o.key!==r||a&&!a.has(Number(o.layerId)))continue;let[c,l]=o.offsetLayers||[o.layerId,o.layerId],d=o.z+.5*((s?.[c]||0)+(s?.[l]||0)),f=(d-e.origin[2])/e.direction[2];if(!r&&!(f>0)||i&&f>=i.t)continue;let b=[e.origin[0]+f*e.direction[0],e.origin[1]+f*e.direction[1],d],m=[b[0]*1e3,-b[1]*1e3],p=sc(o.field,m);!Number.isFinite(p)&&n>0&&(p=$1(o.field,m,n)),Number.isFinite(p)&&(i={t:f,value:p,sliceKey:o.key,boardMm:m,world:b})}return i&&{value:i.value,sliceKey:i.sliceKey,boardMm:i.boardMm,world:i.world}}async function ic(t,e,s=null){let r=t.overlay,a=r?.kind==="operation_values"?r.values[e]:r?.barrels?.[e],n=r?.kind!=="operation_values"&&Number.isFinite(a)&&(!t.barrelOperations||t.barrelOperations.has(e)),i=r?.kind==="operation_values"||n?a:s?.value;return n&&(s={...s,sliceKey:"via barrel"}),{operationIndex:e,featureId:await Pn(t,e)||null,binding:await t.pack.binding(e),...Number.isFinite(i)?{value:i,quantity:r.quantity,units:r.units}:{},...s?{sliceKey:s.sliceKey,boardMm:s.boardMm,world:s.world}:{}}}var Z1=2048,ek=.22,jh=2,Dh=1024,Uh=160;function tk(t,e,s){let r=Float32Array.from(t,o=>Number.isFinite(o)?o:NaN),a=new Int32Array(e*s),n=0,i=0;for(let o=0;o<r.length;o+=1)Number.isFinite(r[o])&&(a[i++]=o);for(;n<i;){let o=a[n++],c=o%e,l=(o-c)/e;for(let[d,f]of[[c-1,l],[c+1,l],[c,l-1],[c,l+1]]){if(d<0||f<0||d>=e||f>=s)continue;let b=f*e+d;Number.isFinite(r[b])||(r[b]=r[o],a[i++]=b)}}return r}function sk(t,e,s){let[r,a,n,i]=t,o=(n-r)/1e3,c=(i-a)/1e3,l=(r+n)/2e3,d=-(a+i)/2e3,f=s-e||1;return new Float32Array([2/o,0,0,0,0,2/c,0,0,0,0,1/f,0,-2*l/o,-2*d/c,-e/f,1])}function rk(t,e=Z1){let s=t[2]-t[0],r=t[3]-t[1],a=e/Math.max(s,r,1e-9);return[Math.max(1,Math.round(s*a)),Math.max(1,Math.round(r*a))]}var ak=`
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
`,Ln=`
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
`,wt=64,nk=`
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
${Ln.slice(Ln.indexOf("fn cell("),Ln.indexOf("struct ReliefOut"))}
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
`,ik=`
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
`,jn=class{constructor(e){this.analytic=e,this.renderer=e.renderer,this.device=e.device,this.uniform=this.device.createBuffer({label:"relief",size:Uh,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.scratch=new ArrayBuffer(Uh),this.sampler=this.device.createSampler({magFilter:"linear",minFilter:"linear"}),this.layer=null,this.vertexCount=0}get ready(){return this.vertexCount>0}pipeline(){if(this.reliefPipeline)return this.reliefPipeline;let e=this.device.createShaderModule({label:"relief",code:Ln.replace("PALETTE",ik).replace("PATCH_SIZE",String(wt))});return this.reliefPipeline=this.device.createRenderPipeline({label:"relief",layout:"auto",vertex:{module:e,entryPoint:"vs_relief_patch"},fragment:{module:e,entryPoint:"fs_relief",targets:[{format:this.renderer.format}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:this.renderer.depthFormat,depthWriteEnabled:!0,depthCompare:"greater"},multisample:{count:this.renderer.sampleCount||1}}),this.reliefPipeline}gridPipeline(){if(this.gridComputePipeline)return this.gridComputePipeline;let e=this.device.createShaderModule({label:"relief-grid",code:nk});return this.gridComputePipeline=this.device.createComputePipeline({label:"relief-grid",layout:"auto",compute:{module:e,entryPoint:"cs_grid"}}),this.gridComputePipeline}patchIndices(){if(this.patchIndexBuffer)return this.patchIndexBuffer;let e=wt+1,s=new Uint16Array(wt*wt*6),r=0;for(let a=0;a<wt;a+=1)for(let n=0;n<wt;n+=1){let i=a*e+n;s.set([i,i+1,i+e,i+e,i+1,i+e+1],r),r+=6}return this.patchIndexBuffer=this.device.createBuffer({label:"relief-patch-indices",size:s.byteLength,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST}),this.device.queue.writeBuffer(this.patchIndexBuffer,0,s),this.patchIndexBuffer}computeGrid(){let[e,s]=this.grid;this.points=this.device.createBuffer({label:"relief-points",size:e*s*16,usage:GPUBufferUsage.STORAGE}),this.writeUniform(new Float32Array(16));let r=this.gridPipeline(),a=this.device.createBindGroup({layout:r.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:this.uniform}},{binding:1,resource:this.field.createView()},{binding:2,resource:{buffer:this.points}}]}),n=this.device.createCommandEncoder(),i=n.beginComputePass({label:"relief-grid"});i.setPipeline(r),i.setBindGroup(0,a),i.dispatchWorkgroups(Math.ceil(e/8),Math.ceil(s/8)),i.end(),this.device.queue.submit([n.finish()])}netPipeline(){if(this.netMaskPipeline)return this.netMaskPipeline;let e=this.device.createShaderModule({label:"relief-net-mask",code:ak});return this.netMaskPipeline=this.device.createRenderPipeline({label:"relief-net-mask",layout:"auto",vertex:{module:e,entryPoint:"vs_full"},fragment:{module:e,entryPoint:"fs_net",targets:[{format:"r8unorm"}]},primitive:{topology:"triangle-list"}}),this.netMaskPipeline}build(e,{range:s,netId:r=0,heightShare:a=ek}={}){let n=this.maskKey,i=this.mask&&n?.slices===this.analytic.slices&&n.nets===this.analytic.netsBuffer&&n.layer===e?.layerId&&n.net===r,o=i?this.mask:null;i&&(this.mask=null),this.release();let c=e?.field;if(!c)return o?.destroy(),!1;let l=this.boundsOf(e),[d,f]=rk(l);if(o)this.mask=o;else{let y=this.renderMask(e.layerId,l,d,f);this.mask=this.filterMask(y,d,f,r),y.destroy(),this.maskKey={slices:this.analytic.slices,nets:this.analytic.netsBuffer,layer:e.layerId,net:r}}let b=tk(c.values,c.width,c.height),m=Float32Array.from(b,y=>Number.isFinite(y)?y:3e38);this.field=this.device.createTexture({label:"relief-field",size:[c.width,c.height],format:"r32float",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST}),this.device.queue.writeTexture({texture:this.field},m,{bytesPerRow:c.width*4},[c.width,c.height]);let[p,u]=Array.isArray(c.pitchMm)?c.pitchMm:[c.pitchMm,c.pitchMm],g=Math.max(l[2]-l[0],l[3]-l[1])/1e3,h=[Math.min(Dh,Math.max(2,Math.ceil((l[2]-l[0])/p*jh)+1)),Math.min(Dh,Math.max(2,Math.ceil((l[3]-l[1])/u*jh)+1))];return this.layer=e.layerId,this.sliceKey=e.key,this.boundsMm=l,this.base=e.z,this.height=g*a,this.grid=h,this.vertexCount=(h[0]-1)*(h[1]-1)*6,this.params={field:c,pitch:[p,u],range:s||[0,1]},this.computeGrid(),this.patches=Math.ceil((h[0]-1)/wt)*Math.ceil((h[1]-1)/wt),this.bindGroup=this.device.createBindGroup({layout:this.pipeline().getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:this.uniform}},{binding:1,resource:this.field.createView()},{binding:2,resource:this.mask.createView()},{binding:3,resource:this.sampler},{binding:4,resource:{buffer:this.analytic.palette}},{binding:5,resource:{buffer:this.points}}]}),this.renderer.invalidate?.(),!0}boundsOf(e){let s=this.analytic.slices.filter(n=>n.layerId===e.layerId&&(n.role===void 0||n.role==="copper")),r=(s.length?s:[e]).map(n=>n.bounds),a=.05;return[Math.min(...r.map(n=>n[0]))-a,Math.min(...r.map(n=>n[1]))-a,Math.max(...r.map(n=>n[2]))+a,Math.max(...r.map(n=>n[3]))+a]}renderMask(e,s,r,a){let{analytic:n,renderer:i,device:o}=this,c=n.extent,l=(c?.[0][2]??-.01)-.001,d=(c?.[1][2]??.01)+.001,f=sk(s,l,d),b=o.createTexture({label:"relief-pick",size:[r,a],format:"rg32uint",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),m=o.createTexture({label:"relief-pick-depth",size:[r,a],format:i.depthFormat,usage:GPUTextureUsage.RENDER_ATTACHMENT}),p={view:m.createView(),depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard"};i.stencil&&Object.assign(p,{stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"});let u=o.createCommandEncoder(),g=u.beginRenderPass({colorAttachments:[{view:b.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:p}),h=i.innerCopperMode;i.innerCopperMode="all";try{i.writeGlobals(f,0,0,0,0),i.stencil&&g.setStencilReference(1),n.encodeInto(g,null,new Set([e]),!0,{matrix:f,showBoard:!1})}finally{i.innerCopperMode=h}return g.end(),o.queue.submit([u.finish()]),m.destroy(),b}filterMask(e,s,r,a){let{device:n}=this,i=n.createTexture({label:"relief-mask",size:[s,r],format:"r8unorm",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),o=n.createBuffer({label:"relief-net",size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});n.queue.writeBuffer(o,0,new Uint32Array([a>>>0,0,0,0]));let c=this.netPipeline(),l=n.createBindGroup({layout:c.getBindGroupLayout(0),entries:[{binding:0,resource:e.createView()},{binding:1,resource:{buffer:this.analytic.netsBuffer}},{binding:2,resource:{buffer:o}}]}),d=n.createCommandEncoder(),f=d.beginRenderPass({colorAttachments:[{view:i.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}]});return f.setPipeline(c),f.setBindGroup(0,l),f.draw(3),f.end(),n.queue.submit([d.finish()]),o.destroy(),i}encode(e,s){return this.ready?(this.writeUniform(s),e.setPipeline(this.pipeline()),e.setBindGroup(0,this.bindGroup),e.setIndexBuffer(this.patchIndices(),"uint16"),e.drawIndexed(wt*wt*6,this.patches),1):0}writeUniform(e){let s=new Float32Array(this.scratch),r=new Uint32Array(this.scratch);s.set(e,0),s.set(this.boundsMm,16),s.set(this.params.field.originMm,20),s.set(this.params.pitch,22),r[24]=this.params.field.width,r[25]=this.params.field.height,r[26]=this.grid[0],r[27]=this.grid[1],s.set(this.params.range,28),s[30]=this.base,s[31]=this.height,s.set([.35,.45,.82,0],32),this.device.queue.writeBuffer(this.uniform,0,this.scratch)}worldBounds(){if(!this.ready)return null;let[e,s,r,a]=this.boundsMm;return[e/1e3,-a/1e3,this.base,r/1e3,-s/1e3,this.base+this.height]}release(){this.mask?.destroy(),this.field?.destroy(),this.points?.destroy(),this.points=null,this.mask=null,this.field=null,this.bindGroup=null,this.vertexCount=0,this.layer=null}destroy(){this.release(),this.uniform.destroy(),this.patchIndexBuffer?.destroy()}};var ok="PRSMSH01",ck="prism.sim.mesh-pack",lk=Object.freeze({size:"descending",min_angle:"ascending",cut_fraction:"ascending",slaved:"descending",pieces:"descending",indicator:"descending"});function Gh(t){let e=t instanceof Uint8Array?t:new Uint8Array(t);if(e.length<8)return!1;for(let s=0;s<8;s+=1)if(e[s]!==ok.charCodeAt(s))return!1;return!0}async function dk(t){let e=t instanceof Uint8Array?t:new Uint8Array(t);if(Gh(e))return e.buffer.slice(e.byteOffset,e.byteOffset+e.byteLength);let s=new Blob([e]).stream().pipeThrough(new DecompressionStream("deflate"));return new Response(s).arrayBuffer()}function uk(t){let e=new Uint8Array(t);if(!Gh(e))throw new Error(`not a mesh pack (${JSON.stringify(new TextDecoder().decode(e.subarray(0,8)))})`);let s=new DataView(t).getUint32(8,!0),r=JSON.parse(new TextDecoder().decode(e.subarray(12,12+s)));if(r.schema!==ck)throw new Error(`unexpected schema ${r.schema}`);if(r.version!=="a0")throw new Error(`unsupported mesh pack version ${r.version}`);let a=Math.ceil((12+s)/8)*8,n=(x,T,E,A)=>{let N=Number(T?.offset);if(!Number.isInteger(N)||N<0||N%8)throw new Error(`${A}: offset ${T?.offset} is not 8-aligned`);let I=a+N+E*x.BYTES_PER_ELEMENT;if(I>t.byteLength)throw new Error(`${A}: runs past the data (${I} > ${t.byteLength})`);return new x(t,a+N,E)},i=Gr(r.nodes,"nodes"),o=r.triangles||!r.quads?Gr(r.triangles,"triangles"):0,c=r.quads?Gr(r.quads,"quads"):0,l=o+c,d=n(Int32Array,r.nodes,i*2,"nodes"),f=r.triangles?n(Uint32Array,r.triangles,o*3,"triangles"):new Uint32Array(0);Dn(f,i,"triangles");let b=c?n(Uint32Array,r.quads,c*4,"quads"):new Uint32Array(0);Dn(b,i,"quads");let m=(x,T)=>{if((x.dtype||"f32")!=="f32")throw new Error(`${T} ${x.name}: dtype ${x.dtype} is not f32`);return{name:String(x.name),unit:x.unit??"",values:n(Float32Array,x,l,`${T} ${x.name}`)}},p=(x,T)=>{let E=Gr(x.piece_vertices,`${T} piece_vertices`),A=Gr(x.piece_triangles,`${T} piece_triangles`),N={sliceKey:String(x.slice_key),netKey:x.net_key==null?"":String(x.net_key),vertices:n(Int32Array,x.piece_vertices,E*2,`${T} piece_vertices`),triangles:n(Uint32Array,x.piece_triangles,A*3,`${T} piece_triangles`),element:n(Uint32Array,x.piece_element,A,`${T} piece_element`),piece:x.piece_id?n(Uint32Array,x.piece_id,A,`${T} piece_id`):null,pieceCount:A,vertexCount:E};return Dn(N.triangles,E,`${T} piece_triangles`),Dn(N.element,l,`${T} piece_element`),Number.isFinite(Number(x.exact_area_nm2))&&(N.exactAreaNm2=Number(x.exact_area_nm2)),N.fields=(x.element_fields||[]).map(I=>m(I,`${T} element field`)),N.elementBase=0,N},u=(r.layers||[]).map((x,T)=>p(x,`layers[${T}] (${x.slice_key}, ${x.net_key})`)),g=r.domain?p({slice_key:"",net_key:"",...r.domain},"domain"):null,h=(r.element_fields||[]).map(x=>m(x,"element field")),y=new Uint32Array(l+1);for(let x=0;x<l;x+=1)y[x+1]=y[x]+(x<o?3:4);let w=new Uint32Array(f.length+b.length);w.set(f,0),w.set(b,f.length);let v=[...new Set(u.map(x=>x.sliceKey))];return{header:r,buffer:t,dataStart:a,nodes:d,triangles:f,quads:b,corners:w,cornerStart:y,nodeCount:i,triangleCount:o,quadCount:c,elementCount:l,group:r.group==null?null:String(r.group),edgeRanges:v.map(x=>({sliceKey:x,first:0,count:l})),layers:u,domain:g,fields:h,markers:(r.markers||[]).map(x=>({kind:String(x.kind??"marker"),id:x.id,x:Number(x.x)||0,y:Number(x.y)||0,radius:Number(x.radius)||0,sliceKeys:(x.slice_keys||[]).map(String),netKey:x.net_key==null?"":String(x.net_key)}))}}function Gr(t,e){let s=Number(t?.count);if(!Number.isInteger(s)||s<0)throw new Error(`${e}: count ${t?.count} is not a whole number`);return s}function Dn(t,e,s){for(let r=0;r<t.length;r+=1)if(t[r]>=e)throw new Error(`${s}: index ${t[r]} at ${r} is out of range (${e})`)}async function Kh(t){return uk(await dk(t))}function zh(t){let e=1/0,s=-1/0;for(let r=0;r<t.length;r+=1){let a=t[r];a<e&&(e=a),a>s&&(s=a)}return e<=s?[e,s]:null}function fk(t){if(Number.isFinite(t.exactAreaNm2))return t.exactAreaNm2*1e-12;let{vertices:e,triangles:s}=t,r=0;for(let a=0;a+2<s.length;a+=3){let n=2*s[a],i=2*s[a+1],o=2*s[a+2];r+=Math.abs((e[i]-e[n])*(e[o+1]-e[n+1])-(e[o]-e[n])*(e[i+1]-e[n+1]))}return r*5e-13}function Vh(t,e){let{header:s}=t;return{key:e,label:s.label??"",run:s.run??null,pass:s.pass??null,kind:s.kind??null,bundleSha256:s.bundle_sha256??null,producer:s.producer??null,nodes:t.nodeCount,elements:t.elementCount,pieceTriangles:t.layers.reduce((r,a)=>r+a.pieceCount,0),layers:t.layers.map(r=>({sliceKey:r.sliceKey,netKey:r.netKey,pieceTriangles:r.pieceCount,areaMm2:fk(r),fields:(r.fields||[]).map(a=>a.name)})),group:t.group??null,quads:t.quadCount||0,domain:!!t.domain,fields:Kr(t),markers:t.markers.length,summary:s.summary??null}}function Ds(t,e){return t.fields.find(s=>s.name===e)||null}function Hh(t,e,{count:s=20,order:r=null}={}){let a=Ds(t,e),n=(r||lk[e]||"descending")==="ascending",i=a?[{values:a.values,base:0,layer:null}]:gk(t,e).map(({layer:c,field:l})=>({values:l.values,base:c.elementBase||0,layer:t.layers.indexOf(c)}));if(!i.length)throw new Error(`the mesh pack has no element field ${e}`);let o=[];for(let c of i)for(let l=0;l<c.values.length;l+=1)Number.isFinite(c.values[l])&&o.push({index:c.base+l,value:c.values[l],...c.layer==null?{}:{layer:c.layer}});return o.sort(n?(c,l)=>c.value-l.value||c.index-l.index:(c,l)=>l.value-c.value||c.index-l.index),o.slice(0,Math.max(0,s))}function qh(t,e){return t?Number.isFinite(e)?t.hide==="above"?e<=t.value:e>=t.value:!1:!0}function Wh(t,e){return Array.from(t.corners.subarray(t.cornerStart[e],t.cornerStart[e+1]))}function hk(t,e){return Wh(t,e).map(s=>[t.nodes[s*2],t.nodes[s*2+1]])}function cc(t,e){if(!(e>=0&&e<t.elementCount))return null;let s=hk(t,e),r={};for(let l of t.fields){let d=l.values[e];r[l.name]=Number.isFinite(d)?d:null}let a=[];for(let l of t.layers){let d=e-(l.elementBase||0);if(!l.fields?.length||d<0||d>=l.fields[0].values.length)continue;let f=Object.fromEntries(l.fields.map(b=>[b.name,Number.isFinite(b.values[d])?b.values[d]:null]));Object.values(f).some(b=>b!==null)&&a.push({sliceKey:l.sliceKey,netKey:l.netKey,fields:f})}let n=s.map(l=>l[0]),i=s.map(l=>l[1]),o=l=>l.reduce((d,f)=>d+f,0)/l.length/1e6,c=t.sources?.find(l=>e>=l.elementBase&&e<l.elementBase+l.elementCount);return{index:e,...c?{source:c.key,sourceIndex:e-c.elementBase}:{},nodes:Wh(t,e),cornersMm:s.map(([l,d])=>[l/1e6,d/1e6]),centroidMm:[o(n),o(i)],boundsMm:[Math.min(...n)/1e6,Math.min(...i)/1e6,Math.max(...n)/1e6,Math.max(...i)/1e6],fields:r,...a.length?{layers:a}:{},units:Object.fromEntries(Kr(t).map(l=>[l.name,l.unit]))}}function oc(t,e,s,r,a,n){return(s-t)*(n-e)-(r-e)*(a-t)}function Xh(t,e,s,r,a,n,i,o){let c=oc(t,e,s,r,i,o),l=oc(s,r,a,n,i,o),d=oc(a,n,t,e,i,o),f=c<0||l<0||d<0,b=c>0||l>0||d>0;return!(f&&b)}function pk(t,e,s,r){let a=1/0,n=1/0,i=-1/0,o=-1/0;for(let x=0;x<t.length;x+=2)t[x]<a&&(a=t[x]),t[x]>i&&(i=t[x]),t[x+1]<n&&(n=t[x+1]),t[x+1]>o&&(o=t[x+1]);if(!(a<=i)||!r)return{x0:0,y0:0,size:1,nx:0,ny:0,start:new Uint32Array(1),cells:new Uint32Array(0)};let c=Math.max(1,i-a),l=Math.max(1,o-n),d=Math.max(1,Math.sqrt(c*l*2/r)),f=Math.min(4096,Math.max(1,Math.ceil(c/d))),b=Math.min(4096,Math.max(1,Math.ceil(l/d))),m=c/f,p=l/b,u=new Int32Array(r*4),g=new Uint32Array(f*b+1),h=(x,T,E,A)=>Math.min(A-1,Math.max(0,Math.floor((x-T)/E)));for(let x=0;x<r;x+=1){let T=1/0,E=1/0,A=-1/0,N=-1/0;for(let P=s[x];P<s[x+1];P+=1){let O=t[e[P]*2],F=t[e[P]*2+1];O<T&&(T=O),O>A&&(A=O),F<E&&(E=F),F>N&&(N=F)}let I=h(T,a,m,f),R=h(A,a,m,f),C=h(E,n,p,b),_=h(N,n,p,b);u.set([I,R,C,_],x*4);for(let P=C;P<=_;P+=1)for(let O=I;O<=R;O+=1)g[P*f+O+1]+=1}for(let x=1;x<g.length;x+=1)g[x]+=g[x-1];let y=g.slice(),w=g.slice(0,f*b),v=new Uint32Array(y[f*b]);for(let x=0;x<r;x+=1){let[T,E,A,N]=u.subarray(x*4,x*4+4);for(let I=A;I<=N;I+=1)for(let R=T;R<=E;R+=1)v[w[I*f+R]++]=x}return{x0:a,y0:n,sx:m,sy:p,nx:f,ny:b,start:y,cells:v}}function $h(t,e,s,r=null){t.grid??=pk(t.nodes,t.corners,t.cornerStart,t.elementCount);let{grid:a,nodes:n,corners:i,cornerStart:o}=t;if(!a.nx)return-1;let c=(e-a.x0)/a.sx,l=(s-a.y0)/a.sy;if(!(c>=0&&l>=0&&c<=a.nx&&l<=a.ny))return-1;let d=Math.min(a.ny-1,Math.floor(l))*a.nx+Math.min(a.nx-1,Math.floor(c));for(let f=a.start[d];f<a.start[d+1];f+=1){let b=a.cells[f],m=o[b],p=i[m]*2;for(let u=m+1;u+1<o[b+1];u+=1){let g=i[u]*2,h=i[u+1]*2;if(Xh(n[p],n[p+1],n[g],n[g+1],n[h],n[h+1],e,s)&&(!r||r(b)))return b}}return-1}function bk(t,e){if(t.byElement)return t.byElement;let s=new Uint32Array(e+1);for(let n=0;n<t.pieceCount;n+=1)s[t.element[n]+1]+=1;for(let n=1;n<s.length;n+=1)s[n]+=s[n-1];let r=s.slice(0,e),a=new Uint32Array(t.pieceCount);for(let n=0;n<t.pieceCount;n+=1)a[r[t.element[n]]++]=n;return t.byElement={start:s,items:a},t.byElement}function Yh(t,e,s,r,a){let{start:n,items:i}=bk(e,t.elementCount),o=e.vertices;for(let c=n[s];c<n[s+1];c+=1){let l=i[c],d=e.triangles[l*3]*2,f=e.triangles[l*3+1]*2,b=e.triangles[l*3+2]*2;if(Xh(o[d],o[d+1],o[f],o[f+1],o[b],o[b+1],r,a))return{triangle:l,piece:e.piece?e.piece[l]:0}}return null}function Jh(t){let e=[];for(let s of[...t.layers.map(r=>r.sliceKey),...t.markers.flatMap(r=>r.sliceKeys)])e.includes(s)||e.push(s);return e}function Qh(t){return[...new Set(t.layers.map(e=>e.netKey))]}function Zh(t){if(t.length===1)return t[0].pack;let e=t.reduce((h,{pack:y})=>h+y.nodeCount,0),s=t.reduce((h,{pack:y})=>h+y.elementCount,0),r=t.reduce((h,{pack:y})=>h+y.corners.length,0),a=new Int32Array(e*2),n=new Uint32Array(r),i=new Uint32Array(s+1),o=[];for(let{pack:h}of t)for(let y of h.fields)o.some(w=>w.name===y.name)||o.push({name:y.name,unit:y.unit});let c=o.map(({name:h,unit:y})=>({name:h,unit:y,values:new Float32Array(s).fill(NaN)})),l=[],d=[],f=[],b=[],m=0,p=0,u=0;for(let{key:h,pack:y}of t){a.set(y.nodes,m*2);for(let w=0;w<y.corners.length;w+=1)n[u+w]=y.corners[w]+m;for(let w=0;w<y.elementCount;w+=1)i[p+w+1]=u+y.cornerStart[w+1];for(let w of y.fields)c.find(v=>v.name===w.name).values.set(w.values,p);for(let w of y.layers){let v=new Uint32Array(w.element.length);for(let x=0;x<v.length;x+=1)v[x]=w.element[x]+p;l.push({...w,element:v,elementBase:p+w.elementBase,byElement:void 0,source:h})}d.push(...y.markers);for(let w of y.edgeRanges)f.push({...w,first:w.first+p});b.push({key:h,elementBase:p,elementCount:y.elementCount}),m+=y.nodeCount,p+=y.elementCount,u+=y.corners.length}let g=t[0].pack;return{header:{...g.header,label:g.header.group?`group ${g.header.group}`:g.header.label},nodes:a,corners:n,cornerStart:i,nodeCount:e,elementCount:s,group:g.group,edgeRanges:f,layers:l,domain:null,fields:c,markers:d,sources:b}}function gk(t,e){return t.layers.map(s=>({layer:s,field:s.fields?.find(r=>r.name===e)||null})).filter(s=>s.field)}function Kr(t){let e=t.fields.map(s=>({name:s.name,unit:s.unit,scope:"element",range:zh(s.values)}));for(let s of t.layers)for(let r of s.fields||[]){let a=e.find(i=>i.name===r.name),n=zh(r.values);a?a.scope==="layer"&&n&&(a.range=a.range?[Math.min(a.range[0],n[0]),Math.max(a.range[1],n[1])]:n):e.push({name:r.name,unit:r.unit,scope:"layer",range:n})}return e}var mk=2e-6,yk=3e-6,ep=3e38,Un=4294967295,tp=192,dc=it,lc=48,wk=Object.freeze({edges:"copper",pieces:"layers",markers:!0,edgeWidth:1.25,edgeFadePx:3,edgeColor:"#14181d",edgeOpacity:.85,copperEdgeColor:"#7a3e0c",highlight:"#ff3b30",colorBy:null,colormap:ys.fieldColormap,range:null,threshold:null});function Us(t){let e=String(t).replace(/^#/,"");if(!/^[0-9a-fA-F]{6}$/.test(e))throw new TypeError(`colour ${t} is not #rrggbb`);return[0,2,4].map(s=>Number.parseInt(e.slice(s,s+2),16)/255)}function sp(t={},e=wk,s=null){let r={...e,...t||{}};if(xr(r.colormap),Us(r.edgeColor),Us(r.highlight),Us(r.copperEdgeColor),r.edges===!0&&(r.edges="copper"),r.edges===!1&&(r.edges="off"),!["off","copper","all"].includes(r.edges))throw new TypeError(`edges must be off, copper or all, not ${r.edges}`);if(!["layers","domain","none"].includes(r.pieces))throw new TypeError(`pieces must be layers, domain or none, not ${r.pieces}`);for(let a of["edgeWidth","edgeFadePx"]){if(!(Number(r[a])>=0&&Number(r[a])<=32))throw new RangeError(`${a} must be in [0, 32]`);r[a]=Number(r[a])}if(r.edgeOpacity=Math.min(1,Math.max(0,Number(r.edgeOpacity))),r.range!=null&&!(Array.isArray(r.range)&&r.range.length===2&&r.range.every(Number.isFinite)))throw new TypeError("range is [min, max] or null");if(r.threshold!=null){let{value:a,hide:n="below",field:i=null}=r.threshold;if(!Number.isFinite(Number(a)))throw new TypeError("threshold.value must be a number");if(n!=="below"&&n!=="above")throw new TypeError("threshold.hide is below or above");r.threshold={value:Number(a),hide:n,field:i??null}}if(s){for(let a of[r.colorBy,r.threshold&&(r.threshold.field??r.colorBy)])if(a&&!Kr(s).some(n=>n.name===a))throw new Error(`the mesh pack has no element field ${a}`);if(r.threshold&&!(r.threshold.field??r.colorBy))throw new Error("a threshold needs a field (threshold.field or colorBy)")}return r}function vk(t){let e=_s[t%_s.length],s=[.86,.87,.88];return e.map((r,a)=>r*.3+s[a]*.7)}function xk(t,e){let s=new Map;for(let r of t){let a=(e||[]).filter(d=>d.key===r&&(d.role===void 0||d.role==="copper"));if(!a.length)continue;let n=a[0],i=!!n.bottom,o=i?-1:1,c=i?n.zBottom??Math.min(...a.map(d=>d.z)):n.zTop??Math.max(...a.map(d=>d.z)),l=0;if(n.outer)for(let d of e)(d.role==="mask"||d.role==="paste"||d.role==="silk")&&!!d.faceDown===i&&(l=Math.max(l,o*(d.z-c)));s.set(r,{layerId:Number(n.layerId),face:c,sign:o,coat:l})}return s}var kk=`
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

const PALETTE = ${dc}u;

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
  let t = clamp((value - view.range.x) / max(view.range.y - view.range.x, 1e-30), 0.0, 1.0) * ${it-1}.0;
  let i = u32(floor(t));
  let j = min(i + 1u, ${it-1}u);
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
`,Mk={color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}},zn=class{constructor(e){this.renderer=e,this.device=e.device,this.pack=null,this.style=sp(),this.selected=-1,this.viewScratch=new ArrayBuffer(tp),this.view=this.device.createBuffer({label:"mesh-view",size:tp,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.empty=this.storage(new Float32Array([ep,0,0,0]),"mesh-empty"),this.buffers=[],this.values=null,this.paletteData=Os(this.style.colormap,it)}get shown(){return!!this.pack}storage(e,s){let r=this.device.createBuffer({label:s,size:Math.max(16,Math.ceil(e.byteLength/4)*4),usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});return e.byteLength&&this.device.queue.writeBuffer(r,0,e.buffer,e.byteOffset,e.byteLength),r}pipelines(){if(this.compiled)return this.compiled;let{device:e,renderer:s}=this,r=Array.from({length:8},(o,c)=>({binding:c,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:c===0?"uniform":"read-only-storage"}}));this.layout=e.createBindGroupLayout({label:"mesh",entries:r});let a=e.createPipelineLayout({bindGroupLayouts:[this.layout]}),n=e.createShaderModule({label:"mesh",code:kk}),i=(o,c,l,{blend:d=!1,depthWrite:f=!1}={})=>e.createRenderPipeline({label:`mesh-${o}`,layout:a,vertex:{module:n,entryPoint:c},fragment:{module:n,entryPoint:l,targets:[{format:s.format,...d?{blend:Mk}:{}}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:s.depthFormat,depthWriteEnabled:f,depthCompare:"greater-equal"},multisample:{count:s.sampleCount||1}});return this.compiled={pieces:i("pieces","vs_piece","fs_piece",{blend:!0,depthWrite:!0}),elements:i("elements","vs_element","fs_element",{blend:!0}),markers:i("markers","vs_marker","fs_marker",{blend:!0})},this.compiled}setPack(e){if(e===this.pack)return;if(this.release(),this.pack=e||null,this.selected=-1,!e){this.renderer.invalidate?.();return}this.slices=Jh(e);let s=Qh(e),r=u=>(this.buffers.push(u),u);this.nodes=r(this.storage(e.nodes,"mesh-nodes"));let a=new Uint32Array(e.cornerStart.length+e.corners.length+e.nodes.length);a.set(e.cornerStart,0),a.set(e.corners,e.cornerStart.length),a.set(new Uint32Array(e.nodes.buffer,e.nodes.byteOffset,e.nodes.length),e.cornerStart.length+e.corners.length),this.elementBases={corners:e.cornerStart.length,nodes:e.cornerStart.length+e.corners.length},this.elementData=r(this.storage(a,"mesh-element-data"));let n=Sk(e);this.outlineStart=n.start,this.outlineCorners=r(this.storage(n.corners,"mesh-outline-corners")),this.outlineOwners=r(this.storage(n.owners,"mesh-outline-owners")),this.edgeRanges=e.edgeRanges.map(u=>({slot:this.slices.indexOf(u.sliceKey),first:n.start[u.first]*3,count:(n.start[u.first+u.count]-n.start[u.first])*3}));let i=e.layers.map(u=>({...u,tint:vk(s.indexOf(u.netKey))}));if(e.domain)for(let u of this.slices)i.push({...e.domain,sliceKey:u,tint:[.78,.79,.8],domain:!0});let o=i.reduce((u,g)=>u+g.vertices.length,0),c=i.reduce((u,g)=>u+g.triangles.length,0),l=new Int32Array(o),d=new Uint32Array(c),f=new Uint32Array(c/3);this.layers=[];let b=0,m=0;for(let u of i){l.set(u.vertices,b);let g=b/2;for(let y=0;y<u.triangles.length;y+=1)d[m+y]=u.triangles[y]+g;let h=Ek(u,e);for(let y=0;y<u.element.length;y+=1)f[m/3+y]=(u.element[y]|h[y]<<29)>>>0;this.layers.push({sliceKey:u.sliceKey,tint:u.tint,domain:!!u.domain,fields:u.domain?[]:u.fields||[],elementBase:u.elementBase||0,first:m,count:u.triangles.length}),b+=u.vertices.length,m+=u.triangles.length}this.pieceVertices=r(this.storage(l,"mesh-piece-vertices")),this.pieceTriangles=r(this.storage(d,"mesh-piece-triangles")),this.pieceOwners=r(this.storage(f,"mesh-piece-owners"));let p=[];for(let u of e.markers)for(let g of u.sliceKeys)p.push(u.x*1e-9,-u.y*1e-9,u.radius*1e-9,this.slices.indexOf(g));this.ringCount=p.length/4,this.rings=r(this.storage(Float32Array.from(p),"mesh-markers")),this.placeCount=this.slices.length+this.layers.length,this.placeData=new Float32Array(this.placeCount*(lc/4)),this.placeWords=new Uint32Array(this.placeData.buffer),this.table=r(this.device.createBuffer({label:"mesh-table",size:dc*16+Math.max(lc,this.placeData.byteLength),usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})),this.writePalette(),this.placements=null,this.placementsFor=null,this.bindGroups=null,this.applyStyle()}setStyle(e){let s=sp(e,this.style,this.pack),r=s.colormap!==this.style.colormap;return this.style=s,r&&this.writePalette(),this.applyStyle(),this.style}setSelection(e){this.selected=Number.isInteger(e)&&e>=0?e:-1,this.renderer.invalidate?.()}writePalette(){this.paletteData=Os(this.style.colormap,it),this.table&&this.device.queue.writeBuffer(this.table,0,this.paletteData),this.renderer.invalidate?.()}valuesBuffer(){let{pack:e}=this;if(!this.style.colorBy&&!this.style.threshold)return this.values?.buffer||this.empty;if(this.values)return this.values.buffer;let s=[...e.fields.map(o=>({field:o,layer:null})),...this.layers.flatMap(o=>o.fields.map(c=>({field:c,layer:o})))],r=s.reduce((o,{field:c})=>o+c.values.length,0),a=new Float32Array(r+4).fill(ep),n=new Map,i=0;for(let{field:o,layer:c}of s){for(let l=0;l<o.values.length;l+=1)Number.isFinite(o.values[l])&&(a[i+l]=o.values[l]);n.set(c?`${this.layers.indexOf(c)}:${o.name}`:o.name,i),i+=o.values.length}return this.values={buffer:this.storage(a,"mesh-values"),bases:n,vertexBase:r},this.values.buffer}fieldBase(e){return(e&&this.values?.bases.get(e))??this.values?.vertexBase??0}layerBase(e,s){return(s?this.values?.bases.get(`${e}:${s}`):void 0)??Un}scopeOf(e){return!e||!this.pack?null:Ds(this.pack,e)?"element":"layer"}colorRange(){let{colorBy:e,range:s}=this.style;return!e||!this.pack?[0,1]:s||Kr(this.pack).find(r=>r.name===e)?.range||[0,1]}thresholdField(){let{threshold:e,colorBy:s}=this.style;return e?e.field??s:null}applyStyle(){if(!this.pack)return;this.pipelines();let e=this.valuesBuffer();if(this.bindGroups?.values===e){this.renderer.invalidate?.();return}let s=(r,a,n)=>this.device.createBindGroup({layout:this.layout,entries:[this.view,this.table,e,r,a,n,this.rings,this.elementData].map((i,o)=>({binding:o,resource:{buffer:i}}))});this.bindGroups={elements:s(this.nodes,this.outlineCorners,this.outlineOwners),pieces:s(this.pieceVertices,this.pieceTriangles,this.pieceOwners),values:e},this.renderer.invalidate?.()}slicePlacements(){let e=this.renderer.analytic?.slices||null;return this.placementsFor!==e&&(this.placements=xk(this.slices,e),this.placementsFor=e),this.placements}unmatchedSlices(){if(!this.pack)return[];let e=this.slicePlacements();return this.slices.filter(s=>!e.has(s))}sliceZ(e,s,r=!0){let a=this.slicePlacements().get(e);if(!a)return null;let n=s?.[a.layerId]||0;return a.face+n+a.sign*(a.coat+(r?yk:mk))}sliceShown(e,s){let r=this.slicePlacements().get(e);return!!r&&(!s||s.has(r.layerId))}encode(e,s,r,a){if(!this.pack||!this.bindGroups)return{draws:0,triangles:0};let n=this.pipelines(),{style:i}=this,o=this.placeData,c=this.placeWords,l=lc/4,d=new Set,f=(T,E,A,N,I,R)=>{let C=T*l;o.set([E??0,A??0,N?1:0,0],C),o.set(I,C+4),c.set(R,C+8)};this.slices.forEach((T,E)=>{let A=this.sliceShown(T,a);f(E,this.sliceZ(T,r,!1),this.sliceZ(T,r,!0),A,[0,0,0,0],[Un,Un,0,0]),A&&d.add(E)});let b=this.scopeOf(i.colorBy)==="layer"?i.colorBy:null,m=this.scopeOf(this.thresholdField())==="layer"?this.thresholdField():null,p=[],u=i.pieces==="none"?"layers":i.pieces,g=i.pieces!=="none",h=g||i.edges!=="off";this.layers.forEach((T,E)=>{let A=this.slices.length+E,N=h&&u===(T.domain?"domain":"layers")&&this.sliceShown(T.sliceKey,a);f(A,this.sliceZ(T.sliceKey,r,!1),0,N,[...T.tint,1],[this.layerBase(E,b),this.layerBase(E,m),T.elementBase,g?1:0]),N&&T.count&&p.push({slot:A,layer:T})}),this.device.queue.writeBuffer(this.table,dc*16,o),this.writeView(s,{colorLayer:b,limitLayer:m});let y=0,w=0;if(p.length){e.setPipeline(n.pieces),e.setBindGroup(0,this.bindGroups.pieces);for(let{slot:T,layer:E}of p)e.draw(E.count,1,E.first,T),y+=1,w+=E.count/3}let v=i.edges==="all"?this.edgeRanges.filter(T=>d.has(T.slot)&&T.count):[],x=this.selected;if(i.edges!=="all"&&x>=0&&x<this.pack.elementCount){let T=this.outlineStart[x]*3,E=(this.outlineStart[x+1]-this.outlineStart[x])*3;v=this.pack.edgeRanges.filter(N=>x>=N.first&&x<N.first+N.count).map(N=>({slot:this.slices.indexOf(N.sliceKey),first:T,count:E})).filter(N=>d.has(N.slot))}if(v.length){e.setPipeline(n.elements),e.setBindGroup(0,this.bindGroups.elements);for(let T of v)e.draw(T.count,1,T.first,T.slot),y+=1,w+=T.count/3}return i.markers&&this.ringCount&&d.size&&(e.setPipeline(n.markers),e.setBindGroup(0,this.bindGroups.elements),e.draw(6,this.ringCount),y+=1,w+=this.ringCount*2),{draws:y,triangles:w}}writeView(e,{colorLayer:s=null,limitLayer:r=null}={}){let a=new Float32Array(this.viewScratch),n=new Uint32Array(this.viewScratch),{style:i}=this;a.fill(0),a.set(e,0),a.set([this.renderer.canvas?.width||1,this.renderer.canvas?.height||1],16),a[18]=i.edgeWidth,a[19]=i.edgeFadePx,a.set([...Us(i.edgeColor),i.edgeOpacity],20),a.set([...Us(i.highlight),1],24),a.set(this.colorRange(),28),a[30]=i.threshold?.value??0,n[31]=this.selected>=0?this.selected:Un,n[32]=i.colorBy?s?3:1:0,n[33]=i.threshold?i.threshold.hide==="above"?2:1:0,n[34]=this.fieldBase(s?null:i.colorBy),n[35]=this.fieldBase(r?null:this.thresholdField()),n[36]=this.values?.vertexBase??0,n[37]=r?1:0,n[38]={off:0,copper:1,all:2}[i.edges],n[39]=this.elementBases?.corners??0,a.set([...Us(i.copperEdgeColor),.95],40),n[44]=this.elementBases?.nodes??0,this.device.queue.writeBuffer(this.view,0,this.viewScratch)}gpuMemoryBytes(){if(!this.pack)return 0;let e=this.view.size+(this.values?.buffer.size||0);for(let s of this.buffers)e+=s.size;return e}release(){for(let e of this.buffers)e.destroy();this.values?.buffer.destroy(),this.values=null,this.buffers=[],this.table=null,this.bindGroups=null,this.pack=null}destroy(){this.release(),this.view.destroy(),this.empty.destroy()}};function Sk(t){let{corners:e,cornerStart:s,elementCount:r}=t,a=new Uint32Array(r+1);for(let c=0;c<r;c+=1)a[c+1]=a[c]+(s[c+1]-s[c]-2);let n=a[r],i=new Uint32Array(n*3),o=new Uint32Array(n);for(let c=0;c<r;c+=1){let l=s[c],d=s[c+1]-l,f=a[c];if(d===3){i.set(e.subarray(l,l+3),f*3),o[f]=(c|7<<29)>>>0;continue}let[b,m,p,u]=e.subarray(l,l+4);i.set([b,m,p],f*3),o[f]=(c|5<<29)>>>0,f+=1,i.set([b,p,u],f*3),o[f]=(c|3<<29)>>>0}return{start:a,corners:i,owners:o}}function Ek(t,e){let{vertices:s,triangles:r,element:a}=t,n=r.length/3,i=new Int32Array(s.length/2),o=new Map;for(let b=0;b<i.length;b+=1){let m=`${s[b*2]},${s[b*2+1]}`,p=o.get(m);p===void 0&&o.set(m,p=o.size),i[b]=p}let c=o.size+1,l=(b,m)=>i[b]<i[m]?i[b]*c+i[m]:i[m]*c+i[b],d=new Map;for(let b=0;b<n;b+=1)for(let m=0;m<3;m+=1){let p=l(r[b*3+(m+1)%3],r[b*3+(m+2)%3]);d.set(p,(d.get(p)||0)+1)}let f=new Uint8Array(n);for(let b=0;b<n;b+=1){let m=a[b];for(let p=0;p<3;p+=1){let u=r[b*3+(p+1)%3],g=r[b*3+(p+2)%3];d.get(l(u,g))===1&&(Tk(e,m,s[u*2],s[u*2+1],s[g*2],s[g*2+1])||(f[b]|=1<<p))}}return f}function Tk(t,e,s,r,a,n){let i=t.cornerStart[e],o=t.cornerStart[e+1]-i;for(let c=0;c<o;c+=1){let l=t.corners[i+c]*2,d=t.corners[i+(c+1)%o]*2,[f,b,m,p]=[t.nodes[l],t.nodes[l+1],t.nodes[d],t.nodes[d+1]],u=Math.hypot(m-f,p-b)||1,g=(h,y)=>Math.abs((m-f)*(y-b)-(p-b)*(h-f))/u;if(g(s,r)<=2&&g(a,n)<=2)return!0}return!1}function rp(t){let e=new Map,s=null,r={},a=-1,n=null,i=u=>{let g=e.get(u);return g?.group?[...e].filter(([,h])=>h.group===g.group).map(([h,y])=>({key:h,pack:y})):[{key:u,pack:g}]},o=()=>{let u=t.renderer();return u?(u.meshOverlay??=new zn(u),u.meshOverlay):null},c=()=>s?n:null,l=u=>{let g=e.get(u);if(!g)return null;let h=Vh(g,u),y=o(),w=g.group?i(u).map(T=>T.key):null,v=u===s||!!(s&&w?.includes(s)),x=v&&y?.pack?Object.fromEntries([...y.slicePlacements()].map(([T,E])=>[T,E.layerId])):null;return{...h,groupMembers:w,shown:v,sliceLayers:x,unmatchedSlices:u===s&&y?y.unmatchedSlices():null}},d=()=>{let u=o(),g=c();if(!u||!g)return[];let h=t.visibleLayers();return u.slices.filter(y=>u.sliceShown(y,h))},f=u=>{let g=o(),h=g?.style.threshold,y=g?.thresholdField();if(!h||!y||!Ds(u,y))return null;let w=Ds(u,y).values;return v=>qh(h,w[v])},b=(u,g,h=null)=>{let y=cc(u,g);return y?{pack:s,...y,...h?{sliceKey:h}:{}}:null},m=u=>{a=Number.isInteger(u)?u:-1,o()?.setSelection(a)},p=u=>{let g=o();if(s=u!=null&&e.has(String(u))?String(u):null,a=-1,n=s?Zh(i(s)):null,!g)return s?l(s):null;if(g.setPack(c()),s)try{g.setStyle(r)}catch{r={},g.setStyle({colorBy:null,threshold:null,range:null})}return s?l(s):null};return{async loadMeshPack(u,{key:g=null}={}){let h=await Kh(u instanceof Uint8Array?u:new Uint8Array(u)),y=String(g??(h.header.label||`mesh ${e.size+1}`));e.set(y,h);let w=s&&h.group&&e.get(s)?.group===h.group;return(y===s||w)&&p(s),l(y)},meshPacks(){return[...e.keys()].map(l)},setMeshPack:p,setMeshStyle(u){r={...r,...u||{}};let g=o();return!g||!c()?{...r}:g.setStyle(u||{})},setMeshSelection:m,meshElement(u){let g=c();return g?b(g,Number(u)):null},meshElementAt(u,g){let h=c(),y=o(),w=h&&y?t.worldRay(u,g):null;if(!w||Math.abs(w.direction[2])<1e-12)return null;let v=t.layerOffsets(),x=d().map(E=>({key:E,t:(y.sliceZ(E,v)-w.origin[2])/w.direction[2]})).filter(E=>E.t>0).sort((E,A)=>E.t-A.t),T=f(h);for(let{key:E,t:A}of x){let N=(w.origin[0]+A*w.direction[0])*1e9,I=-(w.origin[1]+A*w.direction[1])*1e9,R=h.edgeRanges.filter(O=>O.sliceKey===E),_=$h(h,N,I,O=>R.some(F=>O>=F.first&&O<F.first+F.count)&&(!T||T(O)));if(_<0)continue;let P=h.layers.filter(O=>O.sliceKey===E).map(O=>({layer:O,hit:Yh(h,O,_,N,I)})).filter(O=>O.hit).map(({layer:O,hit:F})=>({netKey:O.netKey,piece:F.piece,...O.fields?.length?{fields:Object.fromEntries(O.fields.map(D=>{let $=D.values[_-(O.elementBase||0)];return[D.name,Number.isFinite($)?$:null]}))}:{}}));return{...b(h,_,E),pointMm:[N/1e6,I/1e6],copper:P}}return null},meshWorst({field:u,count:g=20,order:h=null}={}){let y=c();return y?Hh(y,u,{count:g,order:h}):[]},frameMeshElement(u,{context:g=8,spanMm:h=null}={}){let y=c(),w=o(),v=y?cc(y,Number(u)):null,x=y?y.edgeRanges.filter(F=>Number(u)>=F.first&&Number(u)<F.first+F.count).map(F=>F.sliceKey):[],T=d(),E=x.find(F=>T.includes(F))||x[0]||T[0],A=E?w.sliceZ(E,t.layerOffsets()):null;if(!v||A==null)return!1;let[N,I,R,C]=v.boundsMm,_=(h??Math.max(R-N,C-I)*g)/2,[P,O]=v.centroidMm;return t.frame([(P-_)/1e3,-(O+_)/1e3,A,(P+_)/1e3,-(O-_)/1e3,A]),m(v.index),!0},meshMarkers(){let u=c(),g=o();if(!u||!g)return[];let h=t.layerOffsets(),y=new Set(d());return u.markers.map(w=>{let v=w.sliceKeys.find(T=>y.has(T)),x=v?g.sliceZ(v,h):null;return{...w,client:x==null?null:t.project([w.x*1e-9,-w.y*1e-9,x])}})},meshStats(){let u=t.renderer()?.meshOverlay;return{packs:e.size,shown:s,selection:a,gpuMemoryBytes:u?.gpuMemoryBytes()||0,unmatchedSlices:u?.unmatchedSlices()||[],style:u?.pack?u.style:{...r}}},unloadMeshPack(u){let g=String(u);e.delete(g),g===s&&p(null)}}}var Ak=Object.freeze([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),_k=30,Vr=Object.freeze({restricted:{color:[.55,.57,.6,1],label:"Restricted"},loading:{color:[.7,.76,.82,1],label:"Loading\u2026"},building:{color:[.62,.72,.84,1],label:"Building 3D view\u2026"},missing:{color:[.78,.76,.7,1],label:"No 3D view"},failed:{color:[.86,.6,.56,1],label:"3D view failed"},unknown:{color:[.78,.76,.7,1],label:""}}),ap=Object.freeze([.001,0,0,0,0,.001,0,0,0,0,.001,0,0,0,0,1]);function zs(t,e){let s=new Array(16);for(let r=0;r<4;r+=1)for(let a=0;a<4;a+=1)s[r*4+a]=t[a]*e[r*4]+t[4+a]*e[r*4+1]+t[8+a]*e[r*4+2]+t[12+a]*e[r*4+3];return s}function Ik([t,e,s]){return[1,0,0,0,0,1,0,0,0,0,1,0,t,e,s,1]}function Rk([t,e,s]){return[t,0,0,0,0,e,0,0,0,0,s,0,0,0,0,1]}function uc(t,e){return zs(ap,zs(t,e))}function np(t,e){return zs(t,e||Ak)}function Gn(t,e){let s=e.minMm,r=e.maxMm.map((a,n)=>Math.max(a-s[n],.2));return zs(ap,zs(t,zs(Ik(s),Rk(r))))}function ip(t){let e=Number(t?.[2])||0,s=Number(t?.[5])||0;return[1e3,0,0,0,0,1e3,0,0,0,0,1e3,0,0,0,-1e3*(e+s)/2+0,1]}function op(t,e,s){return t.restricted?"restricted":!t.assetId||!e?"missing":s==="loaded"?null:s==="failed"?"failed":e.status==="ready"?e.bundleUrl?"loading":"building":Vr[e.status]?e.status:"unknown"}function fc(t){return!!(t&&t.status==="ready"&&t.bundleUrl)}function cp(t,e){return!t||t.bundleUrl!==e.bundleUrl||t.loadState==="failed"?"create":t.loadState==="waiting"&&fc(e)?"load":"keep"}function lp(t){return(t?.occurrences||[]).filter(e=>e.kind==="board"||e.kind==="entry"||e.restricted||(e.kind==="body"||e.kind==="part")&&e.model!=null)}function Nk(t,e){if(!t)return[0,0,0];let s=Number(t.depth)||0,r=t.axis||[0,0,0],a=s*Math.max(0,Math.min(1,Number(e)||0))*_k;return[0,1,2].map(n=>(Number(r[n])||0)*a)}function dp(t,e,s){let r=Nk(e,s);if(!r[0]&&!r[1]&&!r[2])return t;let a=[...t];return a[12]+=r[0],a[13]+=r[1],a[14]+=r[2],a}var hc=[.96,.62,.04,1],fp=[.22,.74,.97,1],hp=.45,Ck=new Set(["waypoint","branch-point","auto"]),Bk=new Set(["bend","clearance"]),Gs=t=>Array.isArray(t)?t:[],Kn=t=>Number.isFinite(t),up=t=>!!(t&&t.length>=3&&Kn(t[0])&&Kn(t[1])&&Kn(t[2])),Ok=t=>Array.isArray(t)&&t.length>=3?[Number(t[0])||0,Number(t[1])||0,Number(t[2])||0,t.length>3?Math.max(0,Math.min(1,Number(t[3]))):1]:[...hc];function pp(t){let e=[];for(let s of Gs(t)){let r=s?.harness;if(typeof r=="string")for(let a of Gs(s.segments)){let n=a?.samplesMm;if(!Array.isArray(n)||n.length<6||n.length%3!==0||!n.every(Kn))continue;let i=Number(a.radiusMm);i>0&&e.push({harness:r,id:String(a.id??e.length),samplesMm:[...n],radiusMm:i,color:Ok(a.color),selected:!!a.selected,preview:!!a.preview})}}return e}function bp(t){let e=[],s=[];for(let r of Gs(t)){let a=r?.harness;if(typeof a=="string"){for(let n of Gs(r.handles))up(n?.positionMm)&&e.push({harness:a,id:String(n.id??`${a}:handle:${e.length}`),kind:Ck.has(n.kind)?n.kind:"waypoint",positionMm:n.positionMm.slice(0,3).map(Number),selected:!!n.selected});for(let n of Gs(r.flags))!up(n?.atMm)||!Bk.has(n.kind)||s.push({harness:a,id:String(n.id??`${a}:flag:${s.length}`),kind:n.kind,atMm:n.atMm.slice(0,3).map(Number),label:String(n.label??"")})}}return{handles:e,flags:s}}function gp(t,e){return JSON.stringify([!!t,Gs(e)])}function mp(t,e,s,r,{right:a,up:n}){if(!(r>0))return[...t];let i=e/r,o=-s/r;return t.map((c,l)=>c+a[l]*i+n[l]*o)}function yp(t,e,s=3){return Math.hypot(e[0]-t[0],e[1]-t[1])>=s}function wp({harness:t,target:e,fromMm:s,startPx:r,basis:a,pxPerMm:n}){return{harness:t,target:{kind:e.kind,id:e.id},fromMm:[...s],pointMm:[...s],startPx:[...r],basis:{right:[...a.right],up:[...a.up]},pxPerMm:n,moved:!1}}function vp(t,e,s=3){if(!t||!t.moved&&!yp(t.startPx,e,s))return null;let r=mp(t.fromMm,e[0]-t.startPx[0],e[1]-t.startPx[1],t.pxPerMm,t.basis);return{drag:{...t,moved:!0,pointMm:r},phase:t.moved?"move":"start"}}function xp(t){return{harness:t.harness,target:t.target,fromMm:[...t.fromMm],pointMm:[...t.pointMm]}}function Pk(t,e,s){let r=e[0]-t[0],a=e[1]-t[1],n=r*r+a*a,i=n>0?Math.max(0,Math.min(1,((s[0]-t[0])*r+(s[1]-t[1])*a)/n)):0;return{t:i,distance:Math.hypot(t[0]+i*r-s[0],t[1]+i*a-s[1])}}function kp(t,e,s,r,a=5){let n=null;return t.forEach((i,o)=>{let c=i.samplesMm,l=Math.floor(c.length/3),d=l?s([c[0],c[1],c[2]]):null;for(let f=0;f+1<l;f+=1){let b=[c[f*3+3],c[f*3+4],c[f*3+5]],m=s(b);if(d&&m){let{t:p,distance:u}=Pk(d,m,e),g=[0,1,2].map(y=>c[f*3+y]+p*(b[y]-c[f*3+y])),h=a+i.radiusMm*r(g);u<=h&&(!n||u<n.distancePx)&&(n={index:o,sample:f,t:p,pointMm:g,distancePx:u})}d=m}}),n}var tI=512*1024*1024;var Gp=230,Tc=document,Nt,K,$e,Yn,Jn,Qn,ci,li,xt,qn,Wr,pt,Fe,Ze,Fk,Hr,Xr,Pe,he,di,ui,Qe,Ks,ks,vt,Qr,Rt,ce=t=>Tc.querySelector(t),xs=t=>Tc.querySelectorAll(t);function Kp(t=document){Tc=t,Nt=ce("#app"),K=ce("#viewport"),$e=ce("#schematic-viewport"),Yn=ce("#schematic-dom-layer"),Jn=ce("#schematic-flow-overlay"),Qn=ce("#bom-view"),ci=ce("#status")||{set textContent(e){}},li=ce("#viewer-kind")||{set textContent(e){}},xt=ce("#selection")||{set textContent(e){}},qn=ce("#diagnostics")||{set innerHTML(e){}},Wr=ce("#scene-stats"),pt=ce("#layers"),Fe=ce("#search-controls"),Ze=ce("#view-controls"),Qe=ce("#stackup-workspace-view"),Fk=ce("#fallback"),Hr=ce("#panel-labels"),Xr=ce("#schematic-labels"),Pe=ce("#axis-gizmo"),he=ce("#selection-card"),di=ce("#primary-heading"),ui=ce("#primary-description"),Ks=ce("#mode-switch"),ks=ce("#system-labels"),vt=ce("#move-gizmo"),Qr=ce("#harness-overlay"),Rt=ce("#system-help"),Nt.classList.add("workspace-pcb")}var Lk=Object.freeze([{role:"soldermask",side:"front",name:"F.Mask"},{role:"soldermask",side:"back",name:"B.Mask"},{role:"silkscreen",side:"front",name:"F.SilkS"},{role:"silkscreen",side:"back",name:"B.SilkS"},{role:"paste",side:"front",name:"F.Paste"},{role:"paste",side:"back",name:"B.Paste"}]),jk={soldermask:"#1f6b45",silkscreen:"#f2f2f2",paste:"#a0a3a8"};function Vp(){return{workspace:"pcb",clickSelect:!0,mode:"3d",activeNetId:0,selectedFeatureId:0,selectedOccurrence:0,selectionAnchor:null,showBoard:!0,showComponents:!0,showPlaceholders:!0,realisticColors:!0,hiddenBoardLayers:[],isolateNet:!1,savedShowBoard:!0,savedShowComponents:!0,preIsolationShowBoard:null,separation:0,dragging:!1,dragMode:"orbit",lastX:0,lastY:0,pointerStartX:0,pointerStartY:0,frameCpuMs:0,frameCpuP95Ms:0,frameIntervalMs:0,frameIntervalP95Ms:0,frameSamples:[],fps:0,frames:0,fpsAt:performance.now(),activeTab:"layers",selectedPageId:"",selectedSchematicFeature:null,schematicDragging:!1,schematicLastX:0,schematicLastY:0,schematicStartX:0,schematicStartY:0}}function Ys(t={}){return{key:t.key??"board",topology:t.topology||window.__TOPOLOGY__||{},semanticGeometry:t.semanticGeometry||window.__SEMANTIC_GEOMETRY__||{},viewerReadiness:t.readiness||{stage:"semantic-ready",progress:100},assetCache:t.assetCache||null,deferComponents:!!t.deferComponents,scene:Dk(),renderer:null,compareLayers:new Set,desiredCompareLayers:new Set,visible3dLayers:new Set,preIsolation3dLayers:null,preIsolationCompareLayers:null,highlightedNetIds:new Set,hiddenComponents:new Set,hiddenComponentRequest:null,loadedBytes:0,triangles:0,residentTileBytes:0,residentTileGpuBytes:0,residentTileTriangles:0,tileLoads:0,tileEvictions:0,tileSchedulerMs:0,lastTileScheduleAt:0,visibleTileIds:new Set,gpuBytes:0,analytic:null,analyticSource:null,analyticGeneration:0,asset:null,bundleUrl:"",loadState:"",abort:null}}function Dk(){return{manifest:null,manifestUrl:"",layers:[],copperLayers:[],nets:[],features:new Map,tiles:new Map,loaded:new Set,loading:new Map,failed:new Map,residentTiles:new Map,componentFeatures:new Map,componentModelCounts:new Map,componentTier:"idle",componentFailures:0,componentRetryAt:0,componentEntries:[],componentsWantedAt:0,componentEvictions:0,runtimeBounds:null,layerZOffsets:new Float32Array(256),layerZOffsetSignature:""}}function Hp(){return{key:"",started:0,from:new Map,current:new Map}}function qp(){return{phase:"idle",previous:new Set,target:new Set,previousOffsets:new Map,started:0}}function Wp(){return{manifest:null,manifestUrl:"",pages:[],byId:new Map,activeNetUid:"",visiblePages:[],fitted:!1,rendererMode:new URLSearchParams(location.search).get("schematicRenderer")||"svg-dom",domFallbackReason:""}}var M=Vp(),S=Ys(),k=null,Ue=Hp(),ie=qp(),Y=Wp(),Zn=[],Uk=5e3;var j,de,bt,z,ke,us=new Map,It=performance.now(),Ke=0,Vs=0,Zr=null,ei=null,ti=null,pc=!1,Ge=!1,yc=null,ea=()=>!0,$r=!0;function Xp(t){let e=new Map((t.components||[]).map(r=>[r.uid,r])),s={};for(let r of t.terminals||[]){let a=r.net_uid;if(!a)continue;let n=e.get(r.component_uid)||{},i={designator:r.designator||n.designator||"",pin:r.pin||"",value:n.value||"",pcb_pad_id:r.pcb_pad_id||"",pcb_pad_source_uid:r.pcb_pad_source_uid||""};s[a]||(s[a]={terminals:[]});let o=s[a].terminals;o.some(c=>c.designator===i.designator&&c.pin===i.pin)||o.push(i)}return s}function zk(t,e=S){if(!t||!e.scene?.features)return 0;let s=t.pcb_pad_source_uid||"";if(!s&&t.pcb_pad_id&&(s=(e.topology?.physical_objects||[]).find(a=>a.uid===t.pcb_pad_id)?.source_ids?.[0]||""),!s)return 0;for(let[r,a]of e.scene.features.entries())if(a.sourceUid===s&&a.kind==="pad")return r;return 0}function Ac(t,e=S){return!t||!e.topology||!e.topology.components?null:e.topology.components.find(s=>s.designator===t)}function Vn(t,e){for(let s of Object.keys(t))delete t[s];Object.assign(t,e)}function $p(){if(Vs&&(cancelAnimationFrame(Vs),Vs=0),window.removeEventListener("keydown",mg),k){for(let t of k.boards.values())t.abort?.abort(),Yr(t);k.scene.dispose(),k=null,S.renderer=null}Yr(),Wi(),S.renderer?.dispose?.(),S.renderer=null,j=null,de?.dispose?.(),de=null,bt=null,Zr=null,ea=()=>!0,$r=!0}function Yp(){return Ke+=1,$p(),Vn(M,Vp()),S=Ys(),Vn(Ue,Hp()),Vn(ie,qp()),Vn(Y,Wp()),Zn=[],kc=NaN,Mc=NaN,ds=null,z=null,ke=null,us=new Map,It=performance.now(),Ke}function Jp(t){t===Ke&&(Ke+=1,$p())}function Hs(t){t!==Ke||Vs||(Vs=requestAnimationFrame(e=>{Vs=0,tS(e,t)}))}function _e(t){return t===Ke}async function Qp(t={}){let e=Yp(),s={};if(S.topology=t.topology||window.__TOPOLOGY__||{},S.topology&&!S.topology.net_details&&(S.topology.net_details=Xp(S.topology)),S.semanticGeometry=t.semanticGeometry||window.__SEMANTIC_GEOMETRY__||{},S.viewerReadiness=t.readiness||S.semanticGeometry.readiness||{stage:"semantic-ready",progress:100},Zr=typeof t.onSelectionChange=="function"?t.onSelectionChange:null,ti=typeof t.onContextMenu=="function"?t.onContextMenu:null,ei=typeof t.onViewStateChange=="function"?t.onViewStateChange:null,ea=typeof t.isActive=="function"?t.isActive:()=>!0,$r=t.workspaceScope!=="3d",S.assetCache=t.assetCache||null,M.gpuBudgetBytes=bn,Kp(t.root||document),!Nt||!K)throw new Error("Semantic viewer shell is missing required DOM nodes");return await UM(e,s,t.onPerformanceEvent),{performance:s,...Ib(e),cameraState(){return z?{focus:[...z.targetFocus],azimuth:z.targetAzimuth,polar:z.targetPolar,distance:z.targetDistance,orthoScale:z.targetOrthoScale}:null},setCameraState(r){if(!z||!r||!Array.isArray(r.focus)||r.focus.length!==3)return!1;let a=[...r.focus,r.azimuth,r.polar,r.distance,r.orthoScale].map(Number);return a.every(Number.isFinite)?([z.targetFocus,z.targetAzimuth,z.targetPolar,z.targetDistance,z.targetOrthoScale]=[a.slice(0,3),...a.slice(3)],z.snap(),S.renderer?.invalidate?.(),!0):!1},...rp({renderer:()=>_e(e)?S.renderer:null,visibleLayers:()=>M.mode==="3d"?S.visible3dLayers:null,layerOffsets:()=>qr(),worldRay:gc,frame:r=>z?.frame(r),project:r=>ls(r,st)}),selectOccurrence:DM,setHighlightedNetIds(r){S.highlightedNetIds=r,S.renderer?.setEmphasizedNetIds(r)},resize(){S.renderer?.resize(),j?.resize(),M.workspace==="pcb"&&M.mode==="layer"&&Dc()},setWorkspace(r){let a=r==="stackup"?"stackup":"pcb";M.workspace!==a&&fg(a)},setHiddenComponents:dg,getComponentReferences(){return[...S.scene.componentFeatures.keys()]},async loadAnalyticPack(r,a={}){if(!S.renderer)return null;let n=performance.now();Yr();let i=Math.round(performance.now()-n),o=++S.analyticGeneration,c=await rc({renderer:S.renderer,layers:S.scene.layers,colorFor:d=>{let f=ri(d,S);return f.length>=4?f.slice(0,4):[...f,1]},bytes:r,wasm:a.wasm,toleranceNm:a.toleranceNm,nets:S.scene.manifest?.nets,features:S.scene.manifest?.objectFeatures,boardZOffsetMm:S.scene.manifest?.boardZOffsetMm});if(o!==S.analyticGeneration||!S.renderer)return c.analytic.destroy(),c.pack.free(),null;let l=performance.now();return S.renderer.setAnalytic(c.analytic),c.timings.attach=Math.round(performance.now()-l),S.analytic=c,S.analytic.timings={release:i,...S.analytic.timings},Mp()},setAnalyticOverlay(r){if(!S.analytic)return null;let a=Bh(S.analytic,r);return S.reliefOptions&&Sp(!1),a},setAnalyticRelief(r){return S.reliefOptions=r||null,Sp(!0)},setAnalyticVectors(r){return S.analytic?nc(S.analytic,r):null},setAnalyticStyle(r){return S.analytic?Fh(S.analytic,r):null},analyticColormaps(){return{colormaps:Fo,defaults:ys}},setClickSelect(r){M.clickSelect=r!==!1},analyticProbe(r,a){if(!S.analytic?.overlay||S.analytic.overlay.kind==="operation_values")return null;let n=gc(r,a);if(!n)return null;let i=M.mode==="3d"?S.visible3dLayers:null,o=Fn(S.analytic,n,qr(),null,i,1);if(!o)return null;let{quantity:c,units:l}=S.analytic.overlay;return{value:o.value,quantity:c,units:l,sliceKey:o.sliceKey,boardMm:o.boardMm,world:o.world,marker:Fp(o.world)}},async analyticAt(r,a){if(!S.analytic)return null;let n=await bg(r,a);if(n?.kind!=="analytic")return null;let i=gc(r,a);if(!i||S.analytic.overlay?.kind==="operation_values")return ic(S.analytic,n.operationIndex);let o=qr(),c=Lh(S.analytic.pack.header,n.operationIndex),l=c&&Fn(S.analytic,i,o,c)||Fn(S.analytic,i,o),d=await ic(S.analytic,n.operationIndex,l);return l?{...d,marker:Fp(l.world)}:d},analyticStats:Mp,unloadAnalyticPack(){S.analyticGeneration+=1,Yr()},setLodOverride(r){S.renderer?.setLodOverride(r)},projectComponent(r){return gg(S,r,a=>ls(a,st))},projectPoint(r){return ls(r,st)},setViewMode:tg,renderInset:lS,insetReady:Yb,releaseInset(r){ai.release(r)},insetBoard:()=>({scene:S.scene,topology:S.topology}),onSceneChange(r){return ni.add(r),()=>ni.delete(r)},insetStats(){return{...Wn,views:ai.size,targets:[ge.width,ge.height]}},insetSettings(r){return Object.assign(Op,r||{}),{...Op}},gpuIdle(){return S.renderer?.device.queue.onSubmittedWorkDone()??Promise.resolve()},dispose(){jM(),Jp(e)}}}function Mp(){let t=S.analytic;return t?{operations:t.operations,lowerMs:t.lowerMs,timings:t.timings,zOffset:t.zOffset,unmatched:t.unmatched,...t.analytic.stats()}:null}function Sp(t){let e=S.renderer;if(!e)return null;let s=S.reliefOptions,r=S.analytic?.overlay;if(!s||!r||r.kind==="operation_values"){let i=e.relief?.ready;return e.relief?.release(),i&&t&&z.frame(fs()),e.invalidate?.(),null}let a=Oh(S.analytic).sort((i,o)=>o.cells-i.cells),n=a.find(i=>i.key===s.sliceKey)||a[0];return n?(e.relief??=new jn(S.analytic.analytic),e.relief.build(n.slice,{range:r.range,netId:Ph(S.scene.manifest?.nets,r.net),heightShare:s.heightShare}),t&&z.frame(e.relief.worldBounds()),e.invalidate?.(),{sliceKey:n.key,slices:a.map(i=>({key:i.key,layerId:i.layerId,cells:i.cells}))}):(e.relief?.release(),e.invalidate?.(),{sliceKey:null,slices:[]})}async function Zp(t,e=S){return k?.boards.get(e.key)===e?(await Gk(t,e)).slice():eb(t,e)}function Gk(t,e){let s=k.downloads.get(t);return s||(s=eb(t,e),k.downloads.set(t,s),s.then(()=>k?.downloads.delete(t),()=>k?.downloads.delete(t))),s}async function eb(t,e){let s=xc(e);if(s)return new Uint8Array(await s(t));let r=await fetch(t,{cache:"default"});if(!r.ok)throw new Error(`Failed to load ${t}: ${r.status}`);return new Uint8Array(await r.arrayBuffer())}async function Kk(t,e,s){let r=t.semanticGeometry.assets||{};if(!r.analytic_pack)throw new Error("The analytic bundle names no pack");Wo(Nr());let a=performance.now(),[n,i]=await Promise.all([Zp(r.analytic_pack,t),r.stackup?Fb(r.stackup,t).catch(()=>null):null]);if(s.analytic_pack_fetch_ms=performance.now()-a,s.analytic_pack_bytes=n.byteLength,t.loadedBytes+=n.byteLength,!_e(e))return!1;let o=t.semanticGeometry.cache_key||"",c=t.assetCache&&o?await nh(t.assetCache,{cacheKey:o,wasmKey:Fs(),toleranceNm:ws}):!1;s.analytic_lowering_cached=c;let l=Pr.start(n,Nr(),c?1:Sn(Mn));a=performance.now();let d=c?(await Or(t.assetCache,{cacheKey:o,wasmKey:Fs(),toleranceNm:ws},[Br])).get(Br):null,f=d&&lh(d,l)||l&&await ch(l)||await Cr(n);if(s.analytic_pack_from_cache=!!d,s.analytic_pack_open_ms=performance.now()-a,s.analytic_pack_hosted=!!f.hosted,!_e(e))return f.free(),l?.close(),!1;let b=f.free.bind(f),m=!1;return f.free=()=>{m||(m=!0,b())},t.analyticSource={bytes:n,pack:f,stackup:i,pool:l,attaching:!1},t.scene.manifest=tl(f.header,i),!0}async function tb(t,e,s){let r=e.analyticSource,a=++e.analyticGeneration;e.renderer.stackupLooks=sl(r.stackup);let n=e.semanticGeometry.cache_key||"",i={renderer:e.renderer,layers:e.scene.layers,colorFor:d=>{let f=ri(d,e);return f.length>=4?f.slice(0,4):[...f,1]},bytes:r.bytes,pack:r.pack,nets:e.scene.nets,cache:e.assetCache&&n?{store:e.assetCache,cacheKey:n}:null,pool:r.pool},o=performance.now(),c;r.attaching=!0;try{c=await rc(i)}catch(d){throw r.attaching=!1,sb(e,r),d}r.attaching=!1;let l=r.pool;if(l&&c.pack.hosted){let d=()=>l.release();c.cacheWrites.then(d,d)}else l?.close();return r.pool=null,e.analyticSource===r&&(e.analyticSource=null),a!==e.analyticGeneration||!_e(t)||!e.renderer?(c.analytic.destroy(),c.pack.free(),null):(e.renderer.setAnalytic(c.analytic),e.analytic=c,s.analytic_board_ms=performance.now()-o,s.analytic_board=c.timings,tr(e.scene.manifest.bbox))}function sb(t=S,e=t.analyticSource){e&&(t.analyticSource===e&&(t.analyticSource=null),!e.attaching&&(e.pool?.close(),e.pool=null,e.pack?.free()))}function Yr(t=S){sb(t),t.renderer?.relief?.destroy(),t.renderer&&(t.renderer.relief=null),t.renderer?.setAnalytic(null),t.analytic?.pack.free(),t.analytic=null,t.netPartCache=null,t.xrayKey=null}var Vk="prism.system_scene.a0",Ep="model-proxy",Hk=[.42,.45,.5,1],qk=Object.freeze([1e3,0,0,0,0,0,-1e3,0,0,1e3,0,0,0,0,0,1]);function et(){return k?[...k.boards.values()].filter(t=>t.renderer&&t.loadState==="loaded"):[]}async function rb(t={}){let e=Yp();if(Zr=typeof t.onSelectionChange=="function"?t.onSelectionChange:null,ti=typeof t.onContextMenu=="function"?t.onContextMenu:null,ei=typeof t.onViewStateChange=="function"?t.onViewStateChange:null,ea=typeof t.isActive=="function"?t.isActive:()=>!0,$r=!1,M.gpuBudgetBytes=bn,Kp(t.root||document),!Nt||!K)throw new Error("Semantic viewer shell is missing required DOM nodes");if(typeof t.loadBundle!="function")throw new Error("A system scene needs a bundle loader");let s=await tn.create(K);return _e(e)?(os.prewarm(s.host),k={scene:s,loadBundle:t.loadBundle,onEmphasis:typeof t.onEmphasis=="function"?t.onEmphasis:null,onMove:typeof t.onMove=="function"?t.onMove:null,onHarness:typeof t.onHarness=="function"?t.onHarness:null,baseDescriptor:null,descriptor:null,move:gM(),gizmo:null,routeMode:!1,showHarnesses:!0,harnesses:[],harnessTubes:[],harnessSignature:"",harnessDrag:null,harnessClick:null,harnessOverlay:{signature:"",items:[]},standInKey:null,bodyKey:null,showLabels:!0,explode:0,boards:new Map,models:new Map,downloads:new Map,groups:new Map,placed:[],placements:new Map,hiddenLayers:new Map,separation:new Map,bounds:null,framed:!1,snapped:!1,boardSelected:!1,inputs:new Map,emphasisSets:[],emphasisBounds:new Map,emphasisReport:null},S=Ys({key:""}),z=new rr([-.1,-.1,-.01,.1,.1,.01]),Uc(),ug(),og(),wg(),OM(),ci.textContent="System scene",Hs(e),{...Ib(e),focusPlacement:eM,selectBoardContext:wc,setEmphasisSets:lM,setSystemScene:Wk,frameNetEmphasis:dM,frameAll:uM,setMoveAllowed:mM,setMoveMode:si,setMoveSpace:yb,setRouteMode:RM,previewPose:yM,cancelMove:Oc,getMoveState:()=>k?mb():null,setAssemblyExplode:iM,setMoveSnap:oM,pickSurfaceAt:LS,setLabelsVisible:AM,setHelpVisible:xb,isHelpVisible:()=>!!(Rt&&!Rt.hidden),frameBoard:fM,frameParts:hM,resize(){k?.scene.resize()},setLodOverride(r){for(let a of et())a.renderer.setLodOverride(r)},viewAxis(r,a=!1){!k||!["x","y","z"].includes(r)||(z.setAxis(r,!!a),k.bounds&&z.frame(k.bounds))},projectPoint(r,a){return Ip(r,a)},projectComponent(r,a){let n=k?.placements.get(String(a));return n?.board?gg(n.board,r,i=>Ip(i,a)):null},dispose(){Jp(e)}}):(s.dispose(),null)}function Wk(t){if(!k)return;if(t?.schema!==Vk)throw new Error(`Unsupported system scene schema: ${t?.schema||"missing"}`);k.baseDescriptor=t,k.harnesses=Array.isArray(t.harnesses)?t.harnesses:[],k.showHarnesses=t.showHarnesses!==!1;let e=k.move.target?(t.occurrences||[]).find(r=>r.path===k.move.target):null;e?!k.move.drag&&bb(k.move.preview,e.pose)&&(k.move.preview=null):(k.move.drag=null,k.move.preview=null,k.move.target=null),k.descriptor=gb();let s=new Set;for(let r of t.assets||[]){s.add(r.assetId);let a=k.boards.get(r.assetId),n=cp(a,r);if(n!=="create"){a.asset=r,n==="load"&&Ap(a,Ke);continue}a&&Tp(r.assetId);let i=Ys({key:r.assetId,topology:{},semanticGeometry:{},deferComponents:!0});Object.assign(i,{asset:r,bundleUrl:r.bundleUrl,loadState:"waiting",abort:null}),k.boards.set(r.assetId,i),fc(r)&&Ap(i,Ke)}for(let r of[...k.boards.keys()])s.has(r)||Tp(r);qs(),_M(),k.move.enabled&&(sa({quiet:!0}),kt("sync"))}function Tp(t){let e=k.boards.get(t);e?.abort?.abort(),k.boards.delete(t),k.scene.removeAsset(t),e&&(Yr(e),e.renderer=null),S===e&&_c()}async function Ap(t,e){t.loadState="loading",t.abort=new AbortController;let s=()=>_e(e)&&k?.boards.get(t.key)===t&&!t.abort.signal.aborted;try{let r=await k.loadBundle(t.bundleUrl,t.abort.signal);if(!s())return;t.topology=r.topology||{},t.topology.net_details||(t.topology.net_details=Xp(t.topology)),t.semanticGeometry=r.semanticGeometry||{},t.viewerReadiness=r.readiness||t.semanticGeometry.readiness||{stage:"semantic-ready",progress:100},t.assetCache=r.assetCache||null;let a={};if(!await Pb(t,e,a)||!s())return;t.renderer=k.scene.asset(t.key),t.renderer.setBarrels(io(t.scene.manifest.barrels,t.scene.manifest.layers)),t.renderer.setHiddenBoardLayers(M.hiddenBoardLayers),t.renderer.setPlaceholdersVisible(M.showPlaceholders),na(t);let n=await tb(e,t,a);if(!s())return;t.scene.runtimeBounds=n||tr(t.scene.manifest.bbox),t.renderer.setBoardBounds(t.scene.runtimeBounds),t.bundleToBoard=ip(t.scene.runtimeBounds),t.loadState="loaded",t.performance=a,qs(),jc(e,t).catch(i=>console.warn("Failed to load components",i))}catch(r){if(!s())return;console.warn(`[prism-semantic-viewer] system board ${t.key} failed to load`,r),t.loadState="failed",t.error=r?.message||String(r),k.scene.removeAsset(t.key),t.renderer=null,S===t&&_c(),qs()}}function qs({relabel:t=!0}={}){let e=k?.descriptor;if(!e)return;let s=fi(),r=new Map((e.assets||[]).map(d=>[d.assetId,d])),a=new Map,n=[],i=new Map((e.occurrences||[]).map(d=>[d.path,d])),o=new Map,c=(d,f=new Set)=>{let b=o.get(d.path);if(b)return b;let m,p=d.parent!=null?i.get(d.parent):null;return p&&p!==d&&!f.has(p.path)?m=np(c(p,new Set(f).add(d.path)),d.localMatrix):m=dp(d.worldMatrix,d.explode,k.explode),o.set(d.path,m),m};for(let d of lp(e)){let f=c(d);if(d.kind==="entry"&&!d.restricted){if(!d.boundsMm)continue;let x=Gn(f,d.boundsMm),T=d.group?null:"loading",E=T?`stand-in:${T}`:null;E&&(k.scene.standIn(E,Vr[T].color),a.has(E)||a.set(E,[]),a.get(E).push({matrix:x,key:d.path,hiddenLayers:[],explode:null})),n.push({occurrence:d,world:f,rendererId:E,board:null,matrix:x,worldBounds:At(x,[0,0,0,1,1,1]),standIn:T,child:!1,parent:null,group:!!d.group});continue}let b=d.kind!=="board"&&!d.restricted?Xk(d,f):null;if(b){a.has(b.rendererId)||a.set(b.rendererId,[]),a.get(b.rendererId).push({matrix:b.matrix,key:d.path,hiddenLayers:[],explode:null}),n.push({occurrence:d,world:f,rendererId:b.rendererId,board:null,matrix:b.matrix,worldBounds:b.worldBounds,standIn:null,model:!0,child:d.parent!=null,parent:d.parent??null,primitives:b.primitives});continue}if(d.kind==="body"||d.kind==="part")continue;let m=d.assetId?r.get(d.assetId):null,p=d.assetId?k.boards.get(d.assetId):null,u=op(d,m,p?.loadState),g,h,y,w=m?.bundleToBoard??p?.bundleToBoard;if(!u&&p?.renderer&&w)g=p.key,h=uc(f,w),y=At(h,p.scene.runtimeBounds);else{if(!d.boundsMm)continue;let x=u||"loading";g=`stand-in:${x}`,k.scene.standIn(g,Vr[x].color),h=Gn(f,d.boundsMm),y=At(h,[0,0,0,1,1,1])}a.has(g)||a.set(g,[]);let v=u?[]:[...k.hiddenLayers.get(d.path)||[]];a.get(g).push({matrix:h,key:d.path,hiddenLayers:v,explode:u?null:Rc(p,k.separation.get(d.path)||0)}),n.push({occurrence:d,world:f,rendererId:g,board:u?null:p,matrix:h,worldBounds:y,standIn:u,child:d.parent!=null,parent:d.parent??null})}for(let d of k.scene.assets.keys())a.has(d)||a.set(d,[]);k.scene.setOccurrences(a),k.groups=a;let l=k.placements;if(k.placed=n,k.placements=new Map(n.map(d=>[d.occurrence.path,d])),k.standInKey&&!k.placements.has(k.standInKey)&&(k.standInKey=null),k.bodyKey&&!k.placements.has(k.bodyKey)&&(k.bodyKey=null),t||!l)PM();else for(let d of n)d.label=l.get(d.occurrence.path)?.label;k.bounds=As(n.map(d=>d.worldBounds)),k.bounds&&(z.sceneRadius=Pt(k.bounds),k.framed||(z.frame(k.bounds),k.snapped||z.snap(),k.snapped=!0,n.some(d=>d.standIn==="loading")||(k.framed=!0)));for(let d of et())hi(d);s!=null&&(k.placements.get(s)?.board===S?M.selectedOccurrence=S.renderer.occurrenceKeys.indexOf(s):_c()),pb(),Bt()}function Xk(t,e){let s=t.model;if(!s?.glbKey)return null;let r=Ot(e,s.matrixMm||st),a=k.models.get(s.glbKey);if(a||$k(s.glbKey),a?.state==="ready"){let n=uc(r,qk);return{rendererId:`model:${s.glbKey}`,matrix:n,primitives:a.primitives,worldBounds:At(n,a.bounds)}}if(s.boundsMm){k.scene.standIn(Ep,Hk);let n=Gn(r,s.boundsMm);return{rendererId:Ep,matrix:n,primitives:null,worldBounds:At(n,[0,0,0,1,1,1])}}return null}async function $k(t){k.models.set(t,{state:"loading"});let e=Ke;try{let s=await Fd(new URL(`/api/catalog/models/${encodeURIComponent(t)}.glb`,location.href).toString(),{fetchCache:"force-cache"});if(!_e(e)||!k)return;if(!s.primitives.length)throw new Error("no primitives");let r=k.scene.asset(`model:${t}`);r.model=!0,r.setLodOverride(Fa);let a=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let n of s.primitives){for(let i=0;i<3;i+=1)a[i]=Math.min(a[i],n.bounds[i]),a[i+3]=Math.max(a[i+3],n.bounds[i+3]);r.addPrimitive(n,{kind:"component",layerId:0,material:n.material,color:n.material.baseColor})}r.setBoardBounds(a),k.models.set(t,{state:"ready",bounds:a,primitives:s.primitives})}catch(s){console.warn("[prism-semantic-viewer] catalog model failed",t,s),k&&k.models.set(t,{state:"failed"})}k?.descriptor&&qs()}function fi(){return!k||!S.renderer||!ab()?null:S.renderer.occurrenceKeys[M.selectedOccurrence]??null}function _p(){return k?k.bodyKey??k.standInKey??fi():null}function ab(){return!!(M.selectedFeatureId||M.activeNetId||k?.boardSelected)}function nb(t){if(S===t){k.standInKey=null,k.bodyKey=null;return}let e=Ge;Ge=!0;try{Ve()}finally{Ge=e}k.standInKey=null,k.bodyKey=null,S=t,He()}function _c(){Ve(),S=Ys({key:""}),He()}function Yk(t,e){let s=performance.now(),r=Math.max(0,t-It),a=Math.min(.05,(t-It)/1e3);if(It=t,!z)return;z.update(a),k.scene.resize(),ke={layerId:0,viewport:{x:0,y:0,width:K.width,height:K.height},matrix:z.matrix(K.width,K.height,!1),lod:Ub(K.height/Math.min(devicePixelRatio||1,2),!1)};let n=Qs(),i=new Map;for(let o of et()){let c=o.analytic?hb(o):0,l=o.analytic?rM(o,c):fb(o);o.scene.copperRealism!==Ws(o)&&na(o),o.renderer.setInnerCopperMode(Lb(!M.showBoard||aM(o),ub(o).size>0)),o.renderer.dimCopper=n;let d=o===S;i.set(o.renderer,{activeNetId:d?M.activeNetId:0,selectedFeatureId:d?M.selectedFeatureId:0,time:t/1e3,layerOffsets:l,visibleLayers:o.visible3dLayers,showBoard:M.showBoard,showComponents:M.showComponents,showPaste:c===0,componentOpacity:ve(1-c/.1,0,1),boardOpacity:n?.34:1-c*.72,isolateNet:M.isolateNet,compareMode:!1,compareOffsets:new Map,layerAlphas:null,visibleTileIds:o.visibleTileIds})}k.inputs=i,k.scene.setSelectedOccurrence(S.renderer&&ab()?S.renderer.occurrenceBase+M.selectedOccurrence:-1),LM(t,i,n)&&(k.scene.render(ke,o=>i.get(o)||ob(o,t),{interactive:Ne.interactive}),k.scene.host?.prewarmInteractive?.(),yg(),FM()),BM(),vM();for(let o of et())Vb(t,o);Sc(r,performance.now()-s),Ec(t),Hs(e)}function ib(t){return{activeNetId:0,selectedFeatureId:0,time:t/1e3,visibleLayers:new Set,showBoard:!0,showComponents:!1,componentOpacity:1,boardOpacity:1,isolateNet:!1}}function Jk(t){return{...ib(t),showBoard:!1,showComponents:!0}}function ob(t,e){return t.model?Jk(e):ib(e)}function Qk(t,e){let s=performance.now();return k.scene.pick(ke,t,e,r=>k.inputs.get(r)||ob(r,s))}function Zk(t){let e=t.occurrenceKey!=null?k.placements.get(t.occurrenceKey):null;if(!e)return Ve();let s=e.parent!=null?e.occurrence.path:null,r=cb(t.occurrenceKey);if(!r)return Ve();if(r.standIn)return lb(r);if(!r.board){db(r),wc(s);return}let a=r.board;if(M.isolateNet&&!tM(a,r.occurrence.path,t.featureId))return Ve();nb(a),M.selectedOccurrence=a.renderer.occurrenceKeys.indexOf(r.occurrence.path),t.featureId&&!k.move.enabled?Ss(t.featureId,!0):wc(s)}function cb(t){let e=t!=null?k?.placements.get(String(t))??null:null,s=new Set;for(;e?.parent&&!s.has(e.parent);)s.add(e.parent),e=k.placements.get(e.parent)??null;return e??null}function eM(t){let e=cb(t);return e?e.standIn?(lb(e),"stand-in"):e.board?(nb(e.board),M.selectedOccurrence=S.renderer.occurrenceKeys.indexOf(e.occurrence.path),"board"):(db(e),"board"):null}function lb(t){let e=Ge;Ge=!0;try{Ve()}finally{Ge=e}k.standInKey=t.occurrence.path,k.bodyKey=null,k.move.enabled&&sa(),Ge||Zr?.({kind:"board",sourceContext:"3D",occurrence:t.occurrence.path,standIn:t.standIn})}function db(t){if(!k)return;let e=Ge;Ge=!0;try{Ve()}finally{Ge=e}S=Ys({key:""}),He(),k.standInKey=null,k.bodyKey=t.occurrence.path,k.move.enabled&&sa()}function wc(t=null){let e=k?.bodyKey!=null?k.placements.get(k.bodyKey)??null:null,s=M.selectedOccurrence,r=Ge;Ge=!0;try{Ve()}finally{Ge=r}M.selectedOccurrence=s,k&&(k.bodyKey=e&&!e.standIn?e.occurrence.path:null,k.boardSelected=!e),pi({kind:"board",sourceContext:"3D"},t)}function tM(t,e,s){let r=Number(t.scene.features.get(Number(s))?.netId)||0;if(!r)return!1;let a=t.renderer.occurrenceKeys.indexOf(e);return a<0?!1:t.renderer.occurrenceEmphasis?.[a]?.has(r)?!0:t===S&&a===M.selectedOccurrence&&r===Number(M.activeNetId)}function Ip(t,e){let s=k?.placements.get(String(e));return s?ls(t,s.matrix):null}function ub(t=S){if(!k)return Jr();let e=new Set(t===S?Jr():[]);for(let s of t.renderer?.occurrenceEmphasis||[])if(s)for(let r of s.keys())e.add(Number(r));return e}function hi(t){let e=k.groups.get(t.key)||[],s=new Set;for(let r of t.scene.copperLayers){let a=Number(r.id);e.some(n=>!k.hiddenLayers.get(n.key)?.has(a))&&s.add(a)}if(M.isolateNet){let r=new Set;for(let a of ub(t))for(let n of zc(a,t))r.add(n);t.visible3dLayers=r.size?new Set([...s].filter(a=>r.has(a))):s}else t.visible3dLayers=s}function Ic(t,e){let s=t??(k.groups.get(S.key)||[]).map(r=>r.key);for(let r of s){let a=new Set(k.hiddenLayers.get(String(r))||[]);e(a,k.placements.get(String(r))?.board),k.hiddenLayers.set(String(r),a)}for(let r of et()){let a=k.groups.get(r.key)||[];for(let n of a)n.hiddenLayers=[...k.hiddenLayers.get(n.key)||[]];r.renderer.setOccurrenceHiddenLayers(a.map(n=>n.hiddenLayers)),hi(r)}He(),Bt()}function sM(){let t=fi();if(t==null||!M.activeNetId)return;let e=zc(M.activeNetId,S);e.size&&Ic([t],s=>{s.clear();for(let r of S.scene.copperLayers)e.has(Number(r.id))||s.add(Number(r.id))})}function fb(t){if(t.scene.layerSteps)return t.scene.layerSteps;let e=new Float32Array(256),s=(t.scene.copperLayers.length-1)/2;return t.scene.copperLayers.forEach((r,a)=>{e[Number(r.id)]=s-a}),t.scene.layerSteps=e,e}function hb(t){let e=(k.groups.get(t.key)||[])[0]?.key;return e==null?0:k.separation.get(e)||0}function rM(t,e){let s=Rc(t,e)[0],r=`${s}:${t.scene.copperLayers.length}`;if(t.scene.analyticOffsets??=new Float32Array(256),t.scene.analyticOffsetSignature===r)return t.scene.analyticOffsets;let a=fb(t);for(let n=0;n<a.length;n+=1)t.scene.analyticOffsets[n]=a[n]*s;return t.scene.analyticOffsetSignature=r,t.scene.analyticOffsets}function Rc(t,e){let s=t?.scene.runtimeBounds,r=s?Math.hypot((s[3]-s[0])*1e3,(s[4]-s[1])*1e3):0;return[e*e*ve(r*.12,8,25)/1e3,e<.0999?1:0,1-e*.72,1]}function aM(t){return(k.groups.get(t.key)||[]).some(e=>(k.separation.get(e.key)||0)>.001)}function nM(t,e){let s=e!=null?[String(e)]:(k.groups.get(S.key)||[]).map(r=>r.key);for(let r of s)k.separation.set(r,t);for(let r of et()){let a=k.groups.get(r.key)||[];r.renderer.setOccurrenceExplode(a.map(n=>Rc(r,k.separation.get(n.key)||0)))}Bt()}function iM(t){if(!k)return;let e=ve(Number(t)||0,0,1);e!==k.explode&&(k.explode=e,qs({relabel:!1}))}function oM(t){k&&(k.move.snap=Ba(t,k.move.snap))}function cM(){return k.placed.map(t=>{let e=k.hiddenLayers.get(t.occurrence.path)||new Set,s=t.board;return{key:t.occurrence.path,name:t.occurrence.label||t.occurrence.displayPath||t.occurrence.path,standIn:t.standIn||null,separation:k.separation.get(t.occurrence.path)||0,layers:s?s.scene.copperLayers.map(r=>({id:Number(r.id),name:String(r.name),color:gi(bi(r,s)),visible:!e.has(Number(r.id))})):[]}})}function lM(t){return k?(k.emphasisSets=t,pb()):null}function pb(){if(!k)return[];let t=new Map;for(let[n,i]of k.groups)t.set(n,i.map(()=>null));let e=new Map;for(let n of k.groups.values())n.forEach((i,o)=>e.set(i.key,o));k.emphasisBounds=new Map;let s=k.emphasisSets.map(n=>{let i={key:n.key,color:n.color,lit:0,unresolved:[]},o=[];k.emphasisBounds.set(n.key,o);for(let c of n.members){let l=k.placements.get(c.occurrence),d=l?.board;if(!d){let g=l?l.standIn==="loading"||l.standIn==="building"?"loading":l.standIn==="restricted"?"restricted":"not-drawn":"not-drawn";i.unresolved.push({occurrence:c.occurrence,net:c.net,reason:g});continue}let f=hs(d.scene.nets,c.net),b=Number(f?.id)||0;if(!b){i.unresolved.push({occurrence:c.occurrence,net:c.net,reason:"unknown-net"});continue}let m=t.get(d.key),p=e.get(c.occurrence);if(!m||p==null)continue;m[p]=m[p]||new Map,m[p].has(b)||m[p].set(b,n.mark),i.lit+=1;let u=Ts(f.boundsMm);u&&o.push({occurrence:c.occurrence,box:At(l.matrix,u)})}return i}),r=k.emphasisSets.length>0;for(let n of et())n.renderer.setOccurrenceEmphasis(r&&t.get(n.key)||null,{dimCopper:r});if(M.isolateNet)for(let n of et())hi(n);let a=JSON.stringify(s)!==JSON.stringify(k.emphasisReport);return k.emphasisReport=s,a&&k.onEmphasis?.(s),s}function dM(t=null,e=null){let s=[];for(let[a,n]of k?.emphasisBounds||[])if(!(t!=null&&a!==String(t)))for(let i of n)(e==null||i.occurrence===e)&&s.push(i.box);let r=As(s);return r?(z.frame(r),!0):!1}function uM(){k?.bounds&&z.frame(k.bounds)}function fM(t){let e=k?.placements.get(String(t));return e&&z.frame(e.worldBounds),!!e}function hM(t){let e=[];for(let r of Array.isArray(t)?t:[]){let a=k?.placements.get(String(r?.occurrence));if(a&&!r?.reference){a.worldBounds&&e.push(a.worldBounds);continue}let n=a?.board?.scene.componentFeatures.get(String(r?.reference)),i=n?a.board.scene.features.get(Number(n.featureId))?.bounds:null;i&&e.push(At(a.matrix,i))}let s=As(e);return s?(z.frame(s),!0):!1}var Nc=.001,pM=90,Rp=["#e5484d","#30a46c","#3e63dd"],bc=["X","Y","Z"],bM="http://www.w3.org/2000/svg";function bb(t,e){if(!t||!e)return!1;let s=as(t),r=as(e),a=[...s.translationMm,...s.rotation],n=[...r.translationMm,...r.rotation];return a.every((i,o)=>Math.abs(i-n[o])<1e-6)}function gM(){return{allowed:!1,enabled:!1,space:"world",target:null,preview:null,drag:null,snap:{...rs}}}function gb(){let t=k.baseDescriptor;return!t||!k.move.target||!k.move.preview?t:Yd(t,k.move.target,k.move.preview)}function ta(){k.baseDescriptor&&(k.descriptor=gb(),qs({relabel:!1}))}function Cc(){let t=k.move.target;return t?k.baseDescriptor?.occurrences.find(e=>e.path===t)??null:null}function mb(){let t=k.move,e=Cc();return{allowed:t.allowed,enabled:t.enabled,space:t.space,snap:{...t.snap},dragging:!!t.drag,target:e?{occurrence:e.path,instanceId:e.instanceId,displayPath:e.displayPath,label:e.label,kind:e.kind,restricted:!!e.restricted,pose:as(t.preview??e.pose),source:t.preview?"manual":e.pose?.source??"default",unsaved:!!t.preview}:null}}function kt(t){k.onMove?.({phase:t,...mb()})}function mM(t){k.move.allowed=!!t,k.move.allowed||Js(),!k.move.allowed&&k.move.enabled&&si(!1)}function si(t,{space:e}={}){let s=!!t&&k.move.allowed;s!==k.move.enabled&&(s||wb(),k.move.enabled=s,e&&(k.move.space=e==="local"?"local":"world"),s&&(k.boardSelected=!0,sa({quiet:!0})),kt("mode"))}function yb(t){k.move.space=t==="local"?"local":"world",kt("mode")}function Bc(){return k.bodyKey??k.standInKey??fi()}function sa({quiet:t=!1}={}){if(!k)return;let e=Bc(),s=k.move.enabled&&e!=null?$d(k.baseDescriptor,e):null,r=s?.movable===!0&&s.parent==null?s.path:null;r!==k.move.target&&(wb(),k.move.target=r,t||kt("target"))}function wb(){let t=!!k.move.preview;k.move.drag=null,k.move.preview=null,k.move.target=null,t&&ta()}function yM(t){k?.move.target&&(k.move.preview=t?as(t):null,ta(),kt("preview"))}function Oc(){!k||!k.move.preview&&!k.move.drag||(k.move.drag=null,k.move.preview=null,ta(),kt("cancel"))}function wM(){let t=`${k.move.target}/`,e=As(k.placed.filter(s=>s.occurrence.path===k.move.target||s.occurrence.path.startsWith(t)).map(s=>s.worldBounds));return e?[0,1,2].map(s=>(e[s]+e[s+3])/2/Nc):null}function cs(t){if(!ke)return null;let e=Pa(ke.matrix,Be(t,Nc),ke.viewport);if(!e)return null;let s=K.getBoundingClientRect();return[e.x*s.width/K.width,e.y*s.height/K.height]}function vM(){let t=vt;if(!t)return;let e=k?.move.enabled?Cc():null,s=e&&typeof e.move=="object"?e.move:null,r=s?k.move.preview??e.pose:null,a=k?.move.enabled&&e&&ke?s?.pivot==="origin"?[...r.translationMm]:wM():null,n=a?cs(a):null;if(!n){t.toggleAttribute("hidden",!0),k&&(k.gizmo=null);return}t.toggleAttribute("hidden",!1),t.firstChild||xM(t);let{right:i,back:o}=z.basis(),c=cs(ze(a,i)),l=c?Math.hypot(c[0]-n[0],c[1]-n[1]):0;if(!(l>1e-6)){t.toggleAttribute("hidden",!0);return}let d=pM/l,f=e?k.move.preview??e.pose:null,b=f&&(s||k.move.space==="local")?qd(f):Xi,m=[];b.forEach((u,g)=>{let h=cs(ze(a,Be(u,d))),y=t.querySelector(`[data-part="t${g}"]`),w=h&&Math.hypot(h[0]-n[0],h[1]-n[1])>12&&(!s||(s.translate||[]).includes(g));if(y.style.display=w?"":"none",w){let A=y.querySelector("line");A.setAttribute("x1",n[0]),A.setAttribute("y1",n[1]),A.setAttribute("x2",h[0]),A.setAttribute("y2",h[1]),y.querySelector("circle").setAttribute("cx",h[0]),y.querySelector("circle").setAttribute("cy",h[1]),y.querySelector("text").setAttribute("x",h[0]+9),y.querySelector("text").setAttribute("y",h[1]-7)}let v=Jd(u),x=at(u,v),T=[];for(let A=0;A<=64;A+=1){let N=A/64*Math.PI*2,I=cs(ze(a,Be(ze(Be(v,Math.cos(N)),Be(x,Math.sin(N))),d*.7)));I&&T.push(`${I[0].toFixed(1)},${I[1].toFixed(1)}`)}let E=t.querySelector(`[data-part="r${g}"]`);E.setAttribute("points",T.join(" ")),E.style.display=s&&!(s.rotate||[]).includes(g)?"none":"",m.push({axis:u,pxPerMm:h?[(h[0]-n[0])/d,(h[1]-n[1])/d]:[0,0]})});let p=t.querySelector('[data-part="pivot"]');p.setAttribute("cx",n[0]),p.setAttribute("cy",n[1]),k.gizmo={center:n,pivot:a,handles:m,back:o,limits:s}}function xM(t){let e=(s,r)=>{let a=document.createElementNS(bM,s);for(let[n,i]of Object.entries(r))a.setAttribute(n,i);return a};Rp.forEach((s,r)=>{let a=e("polyline",{"data-part":`r${r}`,class:"ring",stroke:s,fill:"none"}),n=e("title",{});n.textContent=`Rotate about ${bc[r]}`,a.append(n),t.append(a)}),Rp.forEach((s,r)=>{let a=e("g",{"data-part":`t${r}`,class:"arrow",stroke:s,fill:s}),n=e("title",{});n.textContent=`Move along ${bc[r]}`;let i=e("text",{stroke:"none"});i.textContent=bc[r],a.append(n,e("line",{}),e("circle",{r:6}),i),t.append(a)}),t.append(e("circle",{"data-part":"pivot",r:4,class:"pivot"})),t.append(e("text",{"data-part":"readout",class:"readout"})),t.addEventListener("pointerdown",kM),t.addEventListener("pointermove",MM),t.addEventListener("pointerup",EM),t.addEventListener("pointercancel",()=>vb())}function kM(t){let e=t.target.closest?.("[data-part]")?.dataset.part;if(!k||!e||!k.gizmo||!/^[tr][012]$/.test(e))return;let s=Cc();if(!s)return;t.preventDefault(),t.stopPropagation();let r=k.gizmo.limits;if(r&&!((e[0]==="t"?r.translate:r.rotate)||[]).includes(Number(e[1])))return;let a=vt.getBoundingClientRect();k.move.drag={kind:e[0]==="t"?"translate":"rotate",snapDeg:r?.rotateSnapDeg??null,handle:k.gizmo.handles[Number(e[1])],start:[t.clientX-a.left,t.clientY-a.top],startPose:as(k.move.preview??s.pose),hadPreview:!!k.move.preview,center:k.gizmo.center,pivot:k.gizmo.pivot,back:k.gizmo.back,changed:!1};try{vt.setPointerCapture(t.pointerId)}catch{}}function MM(t){let e=k?.move.drag;if(!e)return;let s=vt.getBoundingClientRect(),r=[t.clientX-s.left,t.clientY-s.top],a=t.shiftKey,n=$i(k.move.snap),i,o;if(e.kind==="translate"){let c=a?n.fineMm:n.mm,l=Yi(Kd([r[0]-e.start[0],r[1]-e.start[1]],e.handle.pxPerMm),c);i=Wd(e.startPose,e.handle.axis,l),o=`${l>=0?"+":""}${l.toFixed(a||c<1?1:0)} mm`}else{let c=Hd(e.handle.axis,e.back,Vd(e.center,e.start,r))*180/Math.PI,l=e.snapDeg??(a?n.fineDeg:n.deg),d=Yi(c,l);i=Xd(e.startPose,e.handle.axis,d*Math.PI/180,e.pivot),o=`${d>=0?"+":""}${d.toFixed(0)}\xB0`}e.changed=e.changed||!bb(i,e.startPose),k.move.preview=as(i),SM(o,r),ta(),kt("preview")}function SM(t,e){let s=vt.querySelector('[data-part="readout"]');s.textContent=t,s.setAttribute("x",e[0]+14),s.setAttribute("y",e[1]-10)}function EM(t){let e=k?.move.drag;e&&(vt.hasPointerCapture?.(t.pointerId)&&vt.releasePointerCapture(t.pointerId),k.move.drag=null,vt.querySelector('[data-part="readout"]').textContent="",e.changed?kt("commit"):e.hadPreview||Oc())}function vb(){let t=k?.move.drag;return t?(k.move.drag=null,k.move.preview=t.hadPreview?t.startPose:null,vt.querySelector('[data-part="readout"]').textContent="",ta(),kt("cancel"),!0):!1}function TM(t,e){let s=k.move;if(e==="escape"){if(Rt&&!Rt.hidden)Rt.hidden=!0;else if(!Js()){if(!vb())if(s.preview)Oc();else if(s.enabled)si(!1);else return!1}return!0}if(e==="m"&&s.allowed)si(!s.enabled);else if(e==="l"&&s.enabled)yb(s.space==="world"?"local":"world");else if(e==="enter"&&s.preview&&!s.drag)kt("commit");else if(t.key==="?")xb(!!Rt?.hidden);else if(e==="a")z.frame(k.bounds||fs());else return!1;return!0}function xb(t){Rt&&(Rt.hidden=!t)}function AM(t){k&&(k.showLabels=!!t,ks&&(ks.hidden=!k.showLabels))}function _M(){if(!k)return;let t=gp(k.showHarnesses,k.harnesses);t!==k.harnessSignature&&(k.harnessSignature=t,k.showHarnesses||Js(),k.harnessTubes=pp(k.showHarnesses?k.harnesses:[]),k.scene.setTubes(k.harnessTubes,IM),k.harnessOverlay.signature="",_b(),Ne.key="")}function IM(t){let e=t.selected?fp:t.color||hc,s=t.preview?hp:Number.isFinite(e[3])?e[3]:1;return[e[0],e[1],e[2],s]}function RM(t){k&&(k.routeMode=!!t,k.routeMode||(Js(),K?.style.cursor==="grab"&&(K.style.cursor="")))}function kb(t){let{right:e}=z.basis(),s=cs(t),r=cs(ze(t,e));return s&&r?Math.hypot(r[0]-s[0],r[1]-s[1]):0}function vc(t){if(!k?.harnessTubes.length||!ke)return null;let e=K.getBoundingClientRect(),s=k.routeMode?10:5,r=kp(k.harnessTubes,[t.clientX-e.left,t.clientY-e.top],cs,kb,s);return r?{tube:k.harnessTubes[r.index],pointMm:r.pointMm}:null}function Mb(t,e=!1){k&&(Ve(),k.onHarness?.({type:"select",harness:t.harness,kind:t.kind,id:String(t.id),...t.pointMm?{pointMm:[...t.pointMm]}:{},shiftKey:!!e}))}function Pc(t,e){k?.onHarness?.({type:"drag",phase:t,...xp(e)})}function Sb(t,e){let s=wp({harness:e.harness,target:e,fromMm:e.fromMm,startPx:[t.clientX,t.clientY],basis:z.basis(),pxPerMm:kb(e.fromMm)});return s.pointerId=t.pointerId,s.capture=e.capture||"canvas",k.harnessDrag=s,s}function Eb(t){let e=k?.harnessDrag;if(!e)return!1;let s=vp(e,[t.clientX,t.clientY]);return s&&(k.harnessDrag={...s.drag,pointerId:e.pointerId,capture:e.capture}),s&&k.routeMode&&k.move.allowed&&Pc(s.phase,k.harnessDrag),!0}function Tb(t){let e=t?.capture==="overlay"?Qr:K;try{t?.pointerId!=null&&e?.hasPointerCapture?.(t.pointerId)&&e.releasePointerCapture(t.pointerId)}catch{}}function Ab(t){let e=k?.harnessDrag;if(!e)return!1;if(Tb(e),k.harnessDrag=null,k.routeMode&&k.move.allowed&&e.moved)return Pc("end",e),!0;let s=e.target.kind==="segment"?{...e.target,harness:e.harness,pointMm:e.fromMm}:{...e.target,harness:e.harness};return Mb(s,t.shiftKey),!0}function Js(){let t=k?.harnessDrag;return t?(Tb(t),k.harnessDrag=null,t.moved&&k.routeMode&&k.move.allowed&&Pc("cancel",t),!0):!1}function NM(t){!k?.routeMode||!K||(K.style.cursor=vc(t)?"grab":"")}var CM="http://www.w3.org/2000/svg";function ht(t,e={}){let s=document.createElementNS(CM,t);for(let[r,a]of Object.entries(e))s.setAttribute(r,a);return s}function _b(){let t=Qr;if(!k||!t)return;if(!k.showHarnesses){t.replaceChildren(),t.toggleAttribute("hidden",!0),k.harnessOverlay={signature:"",items:[]};return}let e=JSON.stringify(k.harnesses.map(i=>[i.harness,i.handles??null,i.flags??null]));if(e===k.harnessOverlay.signature)return;let{handles:s,flags:r}=bp(k.harnesses),a=[],n=[];for(let i of r){let o=ht("g",{class:`harness-flag ${i.kind}`});o.append(ht("circle",{r:15,class:"flag-ring"}));let c=Math.max(26,i.label.length*5.6+10);o.append(ht("rect",{x:20,y:-9,width:c.toFixed(1),height:18,rx:9,class:"flag-pill"}));let l=ht("text",{x:25,y:4,class:"flag-label"});l.textContent=i.label,o.append(l),a.push(o),n.push({key:`flag:${i.harness}:${i.kind}:${i.id}`,atMm:i.atMm,node:o})}for(let i of s){let o=`handle:${i.harness}:${i.kind}:${i.id}`,c=ht("g",{class:`harness-handle ${i.kind}${i.selected?" selected":""}`,"data-harness-handle":o,role:"button"});i.selected&&c.append(ht("circle",{r:11,class:"handle-halo"})),i.kind==="branch-point"?c.append(ht("polygon",{points:"0,-6.5 6.5,0 0,6.5 -6.5,0",class:"handle-body"})):i.kind==="auto"?c.append(ht("circle",{r:6,class:"handle-body auto"})):c.append(ht("circle",{r:6,class:"handle-body"}),ht("circle",{r:2,class:"handle-dot"}));let l=ht("title");l.textContent=i.kind==="waypoint"?"Waypoint":i.kind==="branch-point"?"Branch point":"Automatic breakout",c.append(l),a.push(c),n.push({key:o,harness:i.harness,kind:i.kind,id:i.id,positionMm:i.positionMm,atMm:i.positionMm,node:c})}t.replaceChildren(...a),t.toggleAttribute("hidden",!n.length),k.harnessOverlay={signature:e,items:n}}function BM(){let t=Qr;if(!t||!k)return;if(!k.showHarnesses){t.toggleAttribute("hidden",!0);return}_b();let e=k.harnessOverlay.items;if(t.toggleAttribute("hidden",!e.length),!(!e.length||!ke))for(let s of e){let r=cs(s.atMm);s.node.style.display=r?"":"none",r&&s.node.setAttribute("transform",`translate(${r[0].toFixed(1)} ${r[1].toFixed(1)})`)}}function OM(){let t=Qr;t&&(t.addEventListener("pointerdown",e=>{let s=e.target.closest?.("[data-harness-handle]");if(!k||!s)return;let r=k.harnessOverlay.items.find(a=>a.key===s.dataset.harnessHandle);if(!(!r||r.positionMm==null)){e.preventDefault(),e.stopPropagation(),Sb(e,{harness:r.harness,kind:r.kind,id:r.id,fromMm:r.positionMm,capture:"overlay"});try{t.setPointerCapture(e.pointerId)}catch{}}}),t.addEventListener("pointermove",e=>{Eb(e)&&e.preventDefault()}),t.addEventListener("pointerup",e=>{Ab(e)&&e.preventDefault()}),t.addEventListener("pointercancel",()=>Js()))}function PM(){ks&&(k.labelsDrawn=null,ks.replaceChildren(...k.placed.filter(t=>!t.child).map(t=>{let e=document.createElement("div");e.className=`scene-label${t.standIn?` stand-in ${t.standIn}`:""}`;let s=document.createElement("strong");s.textContent=t.occurrence.label||t.occurrence.displayPath||t.occurrence.path,e.append(s);let r=t.standIn?Vr[t.standIn]?.label:"";if(r){let a=document.createElement("span");a.textContent=r,e.append(a)}return t.label=e,e})))}function FM(){if(!ks||!ke)return;if(ks.hidden=!k.showLabels,!k.showLabels){k.labelsDrawn=null;return}let t=K.getBoundingClientRect(),e=Bc(),s=`${e}|${t.width}x${t.height}|${Array.prototype.join.call(ke.matrix,",")}`;if(k.labelsDrawn?.placed===k.placed&&k.labelsDrawn.key===s)return;k.labelsDrawn={placed:k.placed,key:s};let r=t.width/Math.max(1,K.width),a=t.height/Math.max(1,K.height);for(let n of k.placed){if(!n.label)continue;let[i,o,,c,l,d]=n.worldBounds,f=Pa(ke.matrix,[(i+c)/2,(o+l)/2,d],ke.viewport),b=f&&f.x>=0&&f.y>=0&&f.x<=K.width&&f.y<=K.height;n.label.hidden=!b,b&&(n.label.style.transform=`translate(${(f.x*r).toFixed(1)}px, ${(f.y*a).toFixed(1)}px) translate(-50%, -100%)`),n.label.classList.toggle("selected",e===n.occurrence.path)}}var Ne={scene:null,key:"",matrix:new Float32Array(16),at:0,movedAt:0,interactive:!1};function LM(t,e,s){let r=ke.matrix,a=!1;for(let p=0;p<16;p+=1)if(r[p]!==Ne.matrix[p]){a=!0;break}let n=!1;if(Ne.scene!==k.scene&&(Ne.scene=k.scene,n=!0,a=!0),a){let p=!n&&Ne.at>0;return Ne.matrix.set(r),Ne.key="",Ne.at=t,p&&(Ne.movedAt=t),Ne.interactive=p,!0}let i=[K.width,K.height,M.showBoard,M.showComponents,M.isolateNet,M.activeNetId,M.selectedFeatureId,M.selectedOccurrence,k.showLabels,k.explode,s,Ws(),Bc(),k.scene.tubeVersion];for(let p of k.scene.renderers){let u=e.get(p);i.push(p.version,p.occurrenceCount,p.selectedOccurrence,p.dimCopper,p.standIn?p.boxColor.join(","):"",u?[...u.visibleLayers].join(","):"",u?.layerOffsets?Array.prototype.join.call(u.layerOffsets,","):"")}let o=i.join("|"),c=!!(s||M.activeNetId||M.selectedFeatureId),l=o!==Ne.key,d=c&&t-Ne.at>=Xb,f=Ne.interactive&&t-Ne.movedAt>=$b;if(!(f||l||d||t-Ne.at>Wb))return!1;let m=Ne.interactive&&!f&&M.dragging;return Ne.interactive=m,Ne.key=o,Ne.at=t,!0}function Ib(t){return{isCurrent(){return _e(t)},nets:()=>S.scene.nets,quietly(e){Ge=!0;try{e()}finally{Ge=!1}},takeEcho(e){let s=Of(e,yc);return yc=null,s},selectNet:Kc,selectFeature:Ss,selectComponent:Vc,clearSelection:Ve,anyEmphasis:Qs,showNetProbe:Lc,restoreVisibility:Ob,isolating:()=>M.isolateNet,isolateLitNets:Xs,setNetIsolation:Zs,setGpuBudget(e){M.gpuBudgetBytes=e;for(let s of k?k.boards.values():[S])s.tiersCheckedAt=0},setStatsOverlay:Gb,stats:zb,pickAt(e,s){return bg(e,s)},getViewState:Rb,setLayerVisible:sg,applyLayerPreset:rg,setShowBoard:ag,setShowComponents:ng,setShowPlaceholders:MS,setRealisticColors:TS,setBoardLayerVisible:ES,setSeparation:ig,showNetLayers:Gc}}function jM(){ge.depth?.destroy(),Object.assign(ge,{canvas:null,context:null,depth:null,depthView:null,width:0,height:0}),ai.clear(),ni.clear(),ds=null}function Bt(){!ei||pc||(pc=!0,queueMicrotask(()=>{pc=!1,ei?.(Rb())}))}function Rb(){let t=M.mode==="3d"?S.visible3dLayers:S.desiredCompareLayers;return{mode:M.mode,layers:S.scene.copperLayers.map(e=>({id:Number(e.id),name:String(e.name),color:gi(bi(e)),visible:t.has(Number(e.id))})),boardLayers:SS(),showBoard:M.showBoard,showComponents:M.showComponents,showPlaceholders:M.showPlaceholders,realisticColors:M.realisticColors,separation:k?k.separation.get(_p())||0:M.separation,isolateNet:M.isolateNet,hasNet:!!M.activeNetId||Qs(),...k?{boards:cM(),selectedBoard:_p()}:{}}}function pi(t,e=null){if(k?.move.enabled&&sa(),Ge)return;yc=t;let s=k?.bodyKey??(S.renderer&&!S.renderer.identityOnly?S.renderer.occurrenceKeys[M.selectedOccurrence]:null),r=t&&s!=null?{...t,occurrence:s}:t;Zr?.(r&&e?{...r,part:e}:r)}function DM(t){let e=S.renderer?.occurrenceKeys.indexOf(String(t))??-1;e>=0&&(M.selectedOccurrence=e)}function Fc(t){if(!t||!S.renderer||S.renderer.identityOnly)return t;let e=S.renderer.occurrenceMatrices[M.selectedOccurrence];return e?At(e,t):t}function Nb(t,e=null){return t?{kind:"net",sourceContext:"3D",netName:String(t.name||""),netUid:String(t.uid||"")||void 0,netCode:Number(t.id||0)||void 0,featureId:Number(e?.id||0)||void 0,uuid:String(e?.sourceUid||"")||void 0}:null}function Cb(t,e=S){if(!t)return null;let s=$s(t),r=String(t.padNumber||t.pin||t.pinNumber||""),a=e.scene.nets.find(n=>Number(n.id)===Number(t.netId||0));if(s&&r)return{kind:"terminal",sourceContext:"3D",reference:s,pin:r,netUid:a?.uid,netName:a?.name,netCode:a?Number(a.id):void 0,uuid:String(t.sourceUid||"")||void 0,featureId:Number(t.id||0)||void 0};if(s){let n=Ac(s,e);return{kind:"component",sourceContext:"3D",reference:s,componentUid:n?.uid,uuid:String(t.sourceUid||"")||void 0,featureId:Number(t.id||0)||void 0}}return Nb(a,t)}function Bb(){M.showBoard=!0,M.showComponents=!0,Ms(),typeof He=="function"&&He()}function Qs(){return Jr().size>0||!!k?.emphasisSets.length}function Jr(){let t=new Set(S.highlightedNetIds);return M.activeNetId&&t.add(Number(M.activeNetId)),t}function Lc(){if(!k&&S.analytic){(M.showBoard||M.showComponents)&&(M.savedShowBoard=M.showBoard,M.savedShowComponents=M.showComponents);return}yl(M),Ms(),typeof He=="function"&&He()}function Ob(){wl(M),Ms(),typeof He=="function"&&He()}async function Pb(t,e,s={}){let r=t.semanticGeometry.assets?.scene_manifest||t.semanticGeometry.semantic_gltf?.path,a=performance.now();if(t.semanticGeometry.analytic){if(!await Kk(t,e,s))return!1}else if(r){if(t.scene.manifestUrl=new URL(r,location.href).toString(),t.scene.manifest=await Fb(t.scene.manifestUrl,t),s.scene_manifest_fetch_parse_ms=performance.now()-a,!_e(e))return!1;if(t.scene.manifest.schema!=="prism.semantic_gltf_a0")throw new Error(`Unsupported scene schema: ${t.scene.manifest.schema}`)}else t.scene.manifest={schema:"prism.semantic_gltf_partial.a0",bbox:null,layers:[],nets:[],objectFeatures:[],components:[],tiles:[],barrels:[]},s.scene_manifest_fetch_parse_ms=0;a=performance.now(),t.scene.layers=t.scene.manifest.layers||[],t.scene.copperLayers=t.scene.layers.filter(i=>i.role==="copper"||String(i.name).endsWith(".Cu")),t.scene.nets=t.scene.manifest.nets||[];for(let i of t.scene.manifest.objectFeatures||[])t.scene.features.set(Number(i.id),{...i,bounds:Ts(i.boundsMm)});for(let i of t.scene.manifest.components||[])t.scene.componentFeatures.set(i.designator,i),t.scene.features.set(Number(i.featureId),{...i,kind:"component",sourceUid:i.uid,netId:0,bounds:Ts(i.boundsMm)});for(let i of t.scene.manifest.tiles||[])t.scene.tiles.set(i.id,i);s.scene_manifest_index_ms=performance.now()-a;let n=Db(t);for(let i of n)t.compareLayers.add(i),t.desiredCompareLayers.add(i);for(let i of t.scene.copperLayers)t.visible3dLayers.add(Number(i.id));return!0}async function UM(t,e={},s=null){let r=performance.now(),a=S.semanticGeometry.assets?.components_glb,n=typeof navigator<"u"&&typeof navigator.deviceMemory=="number"&&navigator.deviceMemory<=4,i=a&&!S.deferComponents&&!n?Zp(a,S).catch(()=>null):null,o=S.semanticGeometry.analytic?is.create(K).then(f=>(os.prewarm(f),f)):null;if(!await Pb(S,t,e)){o&&o.then(f=>f?.dispose?.()).catch(()=>{});return}let c=performance.now();if(S.renderer=o?await o:await is.create(K),e.webgpu_renderer_create_ms=performance.now()-c,!_e(t)){S.renderer?.dispose?.(),S.renderer=null;return}S.renderer.setBarrels(io(S.scene.manifest.barrels,S.scene.manifest.layers)),na(),c=performance.now();let l=await tb(t,S,e);if(e.board_fetch_parse_upload_ms=performance.now()-c,!_e(t)||(S.scene.runtimeBounds=l||tr(S.scene.manifest.bbox),z=new rr(S.scene.runtimeBounds),$r&&(await zM(t),!_e(t)||(await GM(t),!_e(t)))))return;c=performance.now(),Uc(),ug(),$r&&(OS(),BS()),og(),wg(),e.controls_and_bindings_ms=performance.now()-c;let d={"board-ready":"Board ready \xB7 components and semantic layers are still generating","components-ready":"Board and components ready \xB7 semantic layers are still generating","semantic-ready":"WebGPU semantic glTF active"};if(ci.textContent=d[S.viewerReadiness.stage]||"Loading 3D assets",Hs(t),S.semanticGeometry.assets?.components_glb&&!S.deferComponents){let f=performance.now();jc(t,S,i).then(()=>{_e(t)&&(Bp(l),S.renderer?.invalidate?.(),s?.({schema:"prism.semantic_viewer_performance.a0",milestone:"components-loaded",readiness_stage:S.viewerReadiness.stage,elapsed_ms:performance.now()-f,bytes_loaded:S.loadedBytes}))}).catch(()=>{})}else Bp(l);c=performance.now(),await new Promise(f=>requestAnimationFrame(f)),e.first_frame_wait_ms=performance.now()-c,e.boot_total_ms=performance.now()-r}async function zM(t=Ke){let e=S.semanticGeometry.assets?.schematic_native_manifest||S.semanticGeometry.schematic_vector?.path||S.semanticGeometry.schematic_scene?.path,s=S.semanticGeometry.assets?.schematic_manifest||S.semanticGeometry.schematic_world?.path,r=ce("[data-workspace=schematic]");if(!e&&!s){r.disabled=!0,r.title="No schematic world assets are available";return}let a=[e,s].filter(Boolean),n=null;for(let o of a)try{Y.manifestUrl=new URL(o,location.href).toString();let c=await on.create($e,Y.manifestUrl);if(!_e(t))return;j=c,j.setFlowOverlayCanvas(Jn);break}catch(c){if(n=c,j=null,o===s)throw c}if(!j)throw n||new Error("Failed to load schematic viewer assets");Y.manifest=j.manifest,Y.pages=j.pages,Y.byId=new Map(Y.pages.map(o=>[o.id,o])),M.selectedPageId=Y.pages[0]?.id||"",j.selectedPageId=M.selectedPageId,!["native","legacy","webgpu"].includes(String(Y.rendererMode).toLowerCase())&&(de=dn.create(Yn,Y.manifestUrl,Y.manifest,j.featuresByPage,{onSelect:vS,onBlank:aa,onHighlightNet:Zb,onOpenPage:yS,onFallback:o=>{Y.domFallbackReason=o,console.warn(o)}}),de.preloadPages(Y.pages)),j.preloadOverview()}async function GM(t=Ke){let e=S.semanticGeometry.assets?.bom||S.semanticGeometry.bom?.path,s=ce("[data-workspace=bom]");if(!e){s&&(s.disabled=!0,s.title="No BoM artifact is available");return}try{let r=await pa.create(Qn,new URL(e,location.href).toString(),{onSelectReference:a=>Vc(a,!0)});if(!_e(t))return;bt=r}catch(r){if(!_e(t))return;console.warn(r),s&&(s.disabled=!0,s.title=r?.message||"BoM artifact could not be loaded")}}async function Fb(t,e=S){if(e.assetCache)return e.assetCache.fetchJson(String(t));let s=await fetch(t,{cache:"default"});if(!s.ok)throw new Error(`Failed to load ${t}: ${s.status}`);return s.json()}var KM=24*1024*1024,vs={bytes:0,waiting:null};async function VM(t){for(;;){if(vs.bytes===0||vs.bytes+t<=KM){vs.bytes+=t,vs.waiting??=new Promise(e=>requestAnimationFrame(()=>{vs.bytes=0,vs.waiting=null,e()}));return}await vs.waiting}}function HM(t){return Xu(t.position.length/3,t.indices.length)}function Lb(t,e){return t?"all":e?"lit":"none"}function jb(){return M.mode!=="layer"?S.visible3dLayers:ie.phase==="reveal"?WM(ie.previous,ie.target):S.compareLayers}function Db(t=S){let e=t.scene.copperLayers.map(s=>Number(s.id)).filter(Number.isFinite);return e.length?e.length===1?new Set([e[0]]):new Set([e[0],e[e.length-1]]):new Set}function qM(){let t=S.desiredCompareLayers.size?S.desiredCompareLayers:S.compareLayers;return t.size?new Set([...t].map(Number)):Db()}function WM(...t){let e=new Set;for(let s of t)for(let r of s||[])e.add(Number(r));return e}function fs(t=S){return t.scene.runtimeBounds||tr(t.scene.manifest?.bbox)}function Ub(t,e){let{back:s}=z.basis();return{eye:ze(z.focus,Be(s,z.distance)),orthographic:e,pixelScale:e?t/Math.max(1e-9,z.orthoScale):t/2/Math.tan(z.fov/2)}}function zb(){if(k)return XM();let t=S.renderer?.cullCounts||{full:0,board:0,body:0,box:0,culled:0},e=!S.renderer||S.renderer.identityOnly;return{occurrences:S.renderer?.occurrenceMatrices.length||0,lod:e?{full:1,board:0,body:0,box:0,culled:0}:{...t},triangles:S.renderer?.frameStats.triangles||0,draws:S.renderer?.frameStats.draws||0,highlightDraws:S.renderer?.frameStats.highlightDraws||0,highlightPixels:S.renderer?.frameStats.highlightPixels||0,gpuMemoryBytes:S.renderer?.gpuMemoryBytes()||0,gpuBreakdown:S.renderer?.gpuMemoryBreakdown()||null,gpuBudgetBytes:M.gpuBudgetBytes,componentTier:S.scene.componentTier,componentEvictions:S.scene.componentEvictions,tileEvictions:S.tileEvictions,visibleTileMisses:S.visibleTileMisses||0,cache:S.assetCache?S.assetCache.summary():{enabled:!1},frameIntervalMs:M.frameIntervalMs,frameIntervalP95Ms:M.frameIntervalP95Ms,frameCpuMs:M.frameCpuMs,frameCpuP95Ms:M.frameCpuP95Ms,fps:M.fps}}function XM(){let t=et(),e=t.map(s=>s.scene.componentTier);return{occurrences:k.scene.occurrenceCount||0,lod:k.scene.cullCounts(),triangles:k.scene.frameStats.triangles,draws:k.scene.frameStats.draws,gpuMemoryBytes:k.scene.gpuMemoryBytes(),gpuBreakdown:k.scene.gpuMemoryBreakdown(),gpuBudgetBytes:M.gpuBudgetBytes,componentTier:`${e.filter(s=>s==="loaded").length}/${t.length} loaded`,componentEvictions:t.reduce((s,r)=>s+r.scene.componentEvictions,0),tileEvictions:t.reduce((s,r)=>s+r.tileEvictions,0),visibleTileMisses:t.reduce((s,r)=>s+(r.visibleTileMisses||0),0),cache:t.find(s=>s.assetCache)?.assetCache.summary()||{enabled:!1},frameIntervalMs:M.frameIntervalMs,frameIntervalP95Ms:M.frameIntervalP95Ms,frameCpuMs:M.frameCpuMs,frameCpuP95Ms:M.frameCpuP95Ms,fps:M.fps}}function Gb(t){M.showStats=!!t,Wr&&(Wr.hidden=!M.showStats),Kb()}function Kb(){if(!Wr||!M.showStats)return;let t=zb(),{full:e,board:s,body:r,box:a,culled:n}=t.lod,i=[["Occurrences",`${t.occurrences} (${e+s+r+a} visible)`],["Detail",`${e} full \xB7 ${s} board \xB7 ${r} body \xB7 ${a} box \xB7 ${n} culled`],["Triangles",t.triangles.toLocaleString()],["Draws",t.draws.toLocaleString()],["GPU memory",`${(t.gpuMemoryBytes/1048576).toFixed(1)} / ${(t.gpuBudgetBytes/1048576).toFixed(0)} MB`],["Components",`${t.componentTier}${t.componentEvictions?` \xB7 ${t.componentEvictions} evicted`:""}`],["Cache",t.cache.enabled?`${t.cache.hits} hits \xB7 ${t.cache.misses} misses \xB7 ${(t.cache.bytes/1048576).toFixed(0)} MB`:"off"],["Frame",`${t.frameIntervalMs.toFixed(1)} ms \xB7 p95 ${t.frameIntervalP95Ms.toFixed(1)}`],["CPU",`${t.frameCpuMs.toFixed(2)} ms \xB7 p95 ${t.frameCpuP95Ms.toFixed(2)}`],["FPS",t.fps.toFixed(0)]];Wr.innerHTML=i.map(([o,c])=>`<dt>${o}</dt><dd>${c}</dd>`).join("")}async function jc(t=Ke,e=S,s=null){let r=e.semanticGeometry.assets?.components_glb;if(!r||e.scene.componentTier!=="idle")return;e.scene.componentTier="loading";let a;try{let d=new URL(r,location.href).toString(),f=(s?await s:null)||await(xc(e)?xc(e)(d):fetch(d,{cache:"no-store"}).then(b=>{if(!b.ok)throw new Error(`Failed to load ${d}: ${b.status}`);return b.arrayBuffer()}));if(!_e(t)){e.scene.componentTier="idle";return}a=await Ud(f,{componentFeatures:e.scene.componentFeatures,zOffset:Number(e.scene.manifest?.componentsZOffsetMm||0)/1e3})}catch(d){if(_e(t)){let f=gl(e.scene.componentFailures,performance.now());e.scene.componentFailures=f.failures,e.scene.componentRetryAt=f.retryAt,e.scene.componentTier="failed"}throw d}if(!_e(t))return;if(!e.renderer){e.scene.componentTier="idle";return}let{draws:n,byteLength:i,featureBounds:o,componentNodeCounts:c}=a;if(await VM([...n.instanced.map(d=>d.primitive),...n.baked].reduce((d,f)=>d+HM(f),0)),!_e(t))return;if(!e.renderer){e.scene.componentTier="idle";return}e.scene.componentTier="loaded",e.scene.componentFailures=0,e.scene.componentRetryAt=0,e.loadedBytes+=i;for(let[d,f]of o||[]){let b=e.scene.componentFeatures.get(d);b&&JM(b.featureId,f,e)}for(let[d,f]of c||[])e.scene.componentModelCounts.set(d,f);e.hiddenComponentRequest&&dg(e.hiddenComponentRequest);let l=d=>({kind:"component",layerId:0,material:d.material,color:d.material.baseColor});e.scene.componentEntries=[...e.renderer.addInstancedPrimitives(n.instanced.map(d=>({primitive:d.primitive,placements:d.placements,metadata:l(d.primitive)}))),...n.baked.map(d=>e.renderer.addPrimitive(d,l(d)))]}function xc(t=S){return t.assetCache?e=>t.assetCache.fetchBytes(e):void 0}function Vb(t,e=S){if(!e.renderer||t-(e.tiersCheckedAt||0)<250)return;e.tiersCheckedAt=t;let s=e.renderer.cullCounts,r=s.board+s.body>0,a=e.renderer.identityOnly&&!e.deferComponents||!e.renderer.identityOnly&&(s.full>0||r);a&&(e.scene.componentsWantedAt=t),e.scene.componentTier==="failed"&&ml(t,e.scene.componentFailures,e.scene.componentRetryAt)&&(e.scene.componentTier="idle"),a&&e.scene.componentTier==="idle"&&e.semanticGeometry.assets?.components_glb&&jc(Ke,e).catch(i=>console.warn("Failed to load components",i));let n=()=>e.renderer.gpuMemoryBytes();e.gpuBytes=n(),!(e.gpuBytes<=M.gpuBudgetBytes)&&e.scene.componentTier==="loaded"&&t-e.scene.componentsWantedAt>Uk&&(e.renderer.removeEntries(e.scene.componentEntries),e.scene.componentEntries=[],e.scene.componentTier="idle",e.scene.componentEvictions+=1,e.gpuBytes=n())}var Np=4e-4,Cp=5e-5,$M={baseColor:[.62,.7,.8,1],metallic:0,roughness:.8,emissive:[0,0,0]};function Bp(t,e=S){if(!e.renderer)return;let s=new Map;for(let i of e.topology.physical_objects||[])i.kind==="footprint_body"&&i.designator&&i.bbox_mm?.length===4&&s.set(i.designator,i);let r=(t?.[5]??8e-4)+Cp,a=(t?.[2]??-8e-4)-Cp,n=[];for(let i of e.scene.componentFeatures.values()){let o=Number(i.featureId),c=e.scene.features.get(o),l=s.get(i.designator);if(!c||c.bounds||!l)continue;let[d,f,b,m]=l.bbox_mm.map(Number),p=String(l.layer||"").startsWith("B."),u=[d/1e3,-m/1e3,p?a-Np:r,b/1e3,-f/1e3,p?a:r+Np];c.bounds=u,c.placeholder=!0,n.push(YM(u,o))}if(n.length)for(let i of oa(n))e.renderer.addPrimitive(i,{kind:"component",layerId:0,material:i.material,color:i.material.baseColor,opacityScale:.3,translucent:!0,placeholder:!0})}function YM([t,e,s,r,a,n],i){let o=[[[0,0,1],[[t,e,n],[r,e,n],[r,a,n],[t,a,n]]],[[0,0,-1],[[t,a,s],[r,a,s],[r,e,s],[t,e,s]]],[[1,0,0],[[r,e,s],[r,a,s],[r,a,n],[r,e,n]]],[[-1,0,0],[[t,a,s],[t,e,s],[t,e,n],[t,a,n]]],[[0,1,0],[[r,a,s],[t,a,s],[t,a,n],[r,a,n]]],[[0,-1,0],[[t,e,s],[r,e,s],[r,e,n],[t,e,n]]]],c=new Float32Array(72),l=new Float32Array(72),d=new Uint32Array(36);return o.forEach(([f,b],m)=>{b.forEach((u,g)=>{c.set(u,(m*4+g)*3),l.set(f,(m*4+g)*3)});let p=m*4;d.set([p,p+1,p+2,p,p+2,p+3],m*6)}),{position:c,normal:l,netId:new Uint32Array(24),objectFeatureId:new Uint32Array(24).fill(i),indices:d,material:$M,bounds:[t,e,s,r,a,n]}}function JM(t,e,s=S){let r=s.scene.features.get(Number(t));if(!r||!e.length)return;let a=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let n=0;n<e.length;n+=3)a[0]=Math.min(a[0],e[n]),a[1]=Math.min(a[1],e[n+1]),a[2]=Math.min(a[2],e[n+2]),a[3]=Math.max(a[3],e[n]),a[4]=Math.max(a[4],e[n+1]),a[5]=Math.max(a[5],e[n+2]);r.bounds=r.bounds?[Math.min(r.bounds[0],a[0]),Math.min(r.bounds[1],a[1]),Math.min(r.bounds[2],a[2]),Math.max(r.bounds[3],a[3]),Math.max(r.bounds[4],a[4]),Math.max(r.bounds[5],a[5])]:a}function bi(t,e=S){return $c(t,e.scene.copperLayers)}var QM=[.55,.35,.16,.78];function Hb(t=S){return Yc(t.topology?.board?.stackup?.copper_finish)}function ZM(t,e=S){return Jc(t,e.scene.copperLayers)}var eS=.25;function Ws(t=S){if(!M.realisticColors||M.mode==="layer"||!M.showBoard)return 0;let e=k&&k.boards.get(t.key)===t?hb(t):M.separation;return 1-ve(e/eS,0,1)}function ri(t,e=S){let s=ZM(t,e)?Hb(e):er.copper;return qb(bi(t,e),s,Ws(e))}function qb(t,e,s){return t.map((r,a)=>r+(e[a]-r)*s)}function tS(t,e=Ke){if(e===Ke&&k&&z){Yk(t,e);return}if(e!==Ke||!S.renderer||!z)return;if(!ea()&&ds){It=t,Hs(e);return}let s=performance.now(),r=Math.max(0,t-It);if(M.workspace==="schematic"&&j){It=t;let b=j.visiblePages(),m=de?hS(b):[];j.setDomDetailPageIds(m.map(p=>p.id)),Y.visiblePages=j.render(),de?.syncWorldPages(m,j,{activeNetUid:Y.activeNetUid}),vg(),Sc(r,performance.now()-s),Ec(t),Hs(e);return}let a=Math.min(.05,(t-It)/1e3);It=t,z.update(a),S.renderer.resize();let n=qr();S.scene.copperRealism!==Ws()&&na();for(let b of S.renderer.entries)b.layerOffset=n[b.layerId]||0;pS(t),us=Jb(t);let i=bS(t);ke={layerId:0,viewport:{x:0,y:0,width:K.width,height:K.height},matrix:z.matrix(K.width,K.height,M.mode==="layer"),lod:Ub(K.height,M.mode==="layer")},S.renderer.selectedOccurrence=M.selectedFeatureId||M.activeNetId?M.selectedOccurrence:-1;let o=Jr(),c=o.size>0&&!!S.analytic&&!!S.renderer.stencil&&M.mode==="3d",l=M.mode==="3d"?oS(t,o):1/0;aS(c?o:null),S.renderer.setInnerCopperMode(Lb(!M.showBoard||M.separation>.001||c,o.size>0));let d=M.mode==="3d"?S.visible3dLayers:jb(),f={panels:[ke],activeNetId:M.activeNetId,selectedFeatureId:M.selectedFeatureId,time:t/1e3,layerOffsets:n,visibleLayers:d,showBoard:M.showBoard&&!c,showComponents:M.showComponents,showPaste:M.separation===0,componentOpacity:c?rS:ve(1-M.separation/.1,0,1),xrayParts:c?S.xrayParts:null,boardOpacity:c?sS:o.size?.34:1-M.separation*.72,isolateNet:M.isolateNet,compareMode:M.mode==="layer",compareOffsets:us,layerAlphas:i,visibleTileIds:M.mode==="3d"?S.visibleTileIds:null,xray:c,highlight:M.mode==="3d"&&(c||!!M.selectedFeatureId),selectionOutline:M.mode==="3d",selectedBox:M.selectedFeatureId&&S.scene.features.get(Number(M.selectedFeatureId))?.bounds||null,pingAge:l};if(ds=f,dS(t,f)){S.renderer.render(f),S.renderer.prewarmInteractive?.(),yg(),jS();for(let b of ni)b()}Vb(t),Sc(r,performance.now()-s),Ec(t),Hs(e)}var Wb=1e3,Xb=1e3/30,$b=24,sS=.12,rS=.28;function aS(t){let e=t?[...t].sort((o,c)=>o-c).join(","):"";if(e===S.xrayKey||!S.renderer)return;S.xrayKey=e;let s=lg(),r=Ti(S.hiddenComponentRequest||[],s).hiddenFeatureIds;if(!t){S.xrayParts=null,S.renderer.setHiddenFeatureIds(r);return}let a=o=>{let c=bl(s,o,r);S.xrayParts=c.shownFeatureIds,S.renderer.setHiddenFeatureIds(c.hiddenFeatureIds)};a([]);let n=S,i=S.analytic;nS(n,t).then(o=>{S!==n||n.analytic!==i||S.xrayKey!==e||a(o)}).catch(()=>{})}async function nS(t,e){let s=t.analytic;if(!s?.pack||!s.netIds)return[];let r=t.netPartCache||=new Map,a=new Set;return await Promise.all([...e].map(async n=>{let i=r.get(n);i||(i=iS(s,n),r.set(n,i));for(let o of await i)a.add(o)})),a}async function iS(t,e){let s=t.netIds,r=[];for(let n=0;n<s.length;n+=1)s[n]===e&&r.push(Promise.resolve().then(()=>t.pack.binding(n)).catch(()=>null));let a=new Set;for(let n of await Promise.all(r))n?.refdes&&n.pad_number!==void 0&&n.pad_number!==""&&a.add(String(n.refdes));return a}var Hn={key:"",at:-1/0};function oS(t,e){let s=`${[...e].sort((r,a)=>r-a).join(",")}|${M.selectedFeatureId||0}`;return s!==Hn.key&&(Hn.key=s,Hn.at=s==="|0"?-1/0:t),(t-Hn.at)/1e3}var Le={key:"",matrix:new Float32Array(16),tiles:null,at:0,movedAt:0,interactive:!1},ds=null,ge={canvas:null,context:null,depth:null,depthView:null,width:0,height:0},ai=new un(3e3),ni=new Set,Wn={frames:0,cpuMs:0,gpuMs:0,lastTriangles:0},Op={cullTiles:!0};function cS(t,e){let s=S.renderer;ge.canvas||(ge.canvas=document.createElement("canvas"),ge.context=ge.canvas.getContext("webgpu")),!(ge.width>=t&&ge.height>=e&&ge.depth)&&(ge.width=Math.max(ge.width,t),ge.height=Math.max(ge.height,e),ge.canvas.width=ge.width,ge.canvas.height=ge.height,ge.context.configure({device:s.device,format:s.format,alphaMode:"opaque"}),ge.depth?.destroy(),ge.depth=s.device.createTexture({label:"inset-depth",size:[ge.width,ge.height],format:s.depthFormat,sampleCount:s.sampleCount,usage:GPUTextureUsage.RENDER_ATTACHMENT}),ge.depthView=ge.depth.createView())}function Yb(){return!!(S.renderer&&ds&&M.workspace==="pcb")}function lS(t,e,s="inset"){if(!Yb())return!1;let r=t.clientWidth,a=t.clientHeight;if(!r||!a)return!1;let n=performance.now(),i=Math.min(devicePixelRatio||1,2),o=Math.round(r*i),c=Math.round(a*i);cS(o,c);let l=Pt(S.scene.runtimeBounds),d=Co(e,r,a,l,e.focusZ??0);ai.record(s,d,n);let f={layerId:0,viewport:{x:0,y:0,width:o,height:c},matrix:d,lod:ds.panels[0].lod},b=ds.visibleTileIds,m=S.renderer.renderInto({colorView:ge.context.getCurrentTexture().createView(),depthView:ge.depthView,width:ge.width,height:ge.height},f,{...ds,panels:[f],visibleTileIds:b,interactive:!1});return t.width!==o&&(t.width=o),t.height!==c&&(t.height=c),t.getContext("2d").drawImage(ge.canvas,0,0,o,c,0,0,o,c),Wn.frames+=1,Wn.cpuMs+=performance.now()-n,Wn.lastTriangles=m.triangles,!0}function dS(t,e){let s=e.panels[0].matrix,r=!1;for(let f=0;f<16;f+=1)if(s[f]!==Le.matrix[f]){r=!0;break}if(r){let f=Le.at>0&&M.mode==="3d"&&!e.compareMode;return e.interactive=f,Le.matrix.set(s),Le.key="",Le.at=t,f&&(Le.movedAt=t),Le.interactive=f,!0}let a=[K.width,K.height,S.renderer.version,S.renderer.selectedOccurrence,M.workspace,M.mode,e.activeNetId,e.selectedFeatureId,e.showBoard,e.showComponents,e.showPaste,e.componentOpacity,e.boardOpacity,e.isolateNet,S.scene.layerZOffsetSignature,[...e.visibleLayers].join(","),[...e.compareOffsets].map(([f,b])=>`${f}:${b}`).join(";"),e.layerAlphas?[...e.layerAlphas].join(";"):""].join("|"),n=!!(e.activeNetId||S.renderer.emphasizedNetIds.size),o=(e.highlight?e.pingAge<fo||!e.xray&&n:!!(n||e.selectedFeatureId))&&t-Le.at>=Xb,c=Le.interactive&&t-Le.movedAt>=$b;if(!(c||o||a!==Le.key||!uS(e.visibleTileIds,Le.tiles)||t-Le.at>Wb))return!1;let d=Le.interactive&&!c&&M.dragging&&M.mode==="3d"&&!e.compareMode;return e.interactive=d,Le.interactive=d,Le.key=a,Le.tiles=e.visibleTileIds,Le.at=t,!0}function uS(t,e){if(!t||!e)return t===e;if(t.size!==e.size)return!1;for(let s of t)if(!e.has(s))return!1;return!0}function fS(t){if(!j||!t)return{widthPx:0,heightPx:0,sourcePxPerMm:0,area:0};let e=j.pagePixelWidth(t),s=t.heightMm/Math.max(1e-6,j.scale),r=j.pageSourcePixelsPerMm(t);return{widthPx:e,heightPx:s,sourcePxPerMm:r,area:e*s}}function hS(t){if(!de||!j)return[];let e=t||[],s=Math.max(1,$e.clientWidth*$e.clientHeight);return e.map(n=>({page:n,...fS(n)})).filter(n=>n.widthPx>=760&&n.heightPx>=520&&n.area>=s*.36&&n.sourcePxPerMm>=1.25).sort((n,i)=>i.area-n.area).slice(0,1).map(n=>n.page)}function qr(t=S){let e=fs(t),s=Math.hypot((e[3]-e[0])*1e3,(e[4]-e[1])*1e3),r=M.separation*M.separation*ve(s*.12,8,25)/1e3,a=`${M.separation}:${r}:${t.scene.copperLayers.length}`;if(t.scene.layerZOffsetSignature===a)return t.scene.layerZOffsets;let n=t.scene.layerZOffsets;n.fill(0);let i=(t.scene.copperLayers.length-1)/2;return t.scene.copperLayers.forEach((o,c)=>{n[Number(o.id)]=(i-c)*r}),t.scene.layerZOffsetSignature=a,n}function Jb(t){if(M.mode!=="layer")return Ue.key="3d",Ue.current.clear(),new Map;let e=S.scene.copperLayers.filter(g=>S.compareLayers.has(Number(g.id))),s=Math.max(1,e.length),r=K.width/Math.max(1,K.height),a=1;s===2?a=r>=1?2:1:s===3||s===4?a=2:s>4&&(a=Math.ceil(Math.sqrt(s*r)));let n=Math.ceil(s/a),i=fs(),o=i[3]-i[0],c=i[4]-i[1],l=o*1.18,d=c*1.22,f=e.map((g,h)=>{let y=h%a,w=Math.floor(h/a);return{layer:g,layerId:Number(g.id),column:y,row:w,offset:[(y-(a-1)/2)*l,((n-1)/2-w)*d,0]}}),b=`${a}x${n}:${f.map(g=>g.layerId).join(",")}`;if(b!==Ue.key){Ue.key=b,Ue.started=t,Ue.from=new Map(Ue.current);let g=a*o+(a-1)*(l-o),h=n*c+(n-1)*(d-c);z.targetFocus=[(i[0]+i[3])/2,(i[1]+i[4])/2,(i[2]+i[5])/2],z.targetOrthoScale=Math.max(h,g/r)*1.08}let m=ve((t-Ue.started)/420,0,1),p=1-Math.pow(1-m,3),u=new Map;for(let g of f){let h=Ue.from.get(g.layerId)||[0,0,0],y=g.offset.map((w,v)=>h[v]+(w-h[v])*p);u.set(g.layerId,y),Ue.current.set(g.layerId,y)}if(ie.phase==="reveal")for(let g of ie.previous)u.has(Number(g))||u.set(Number(g),ie.previousOffsets.get(Number(g))||[0,0,0]);for(let g of[...Ue.current.keys()])f.some(h=>h.layerId===g)||Ue.current.delete(g);return u}function ra(t){let e=new Set([...t].map(Number));if(!(Pp(e,S.desiredCompareLayers)&&ie.phase!=="idle")){if(S.desiredCompareLayers=e,Pp(e,S.compareLayers)){ie.phase="idle",ie.previous.clear(),ie.target.clear();return}ie.phase="preload",ie.previous=new Set(S.compareLayers),ie.target=new Set(e),ie.previousOffsets=new Map(Ue.current),ie.started=performance.now()}}function Dc({snap:t=!0}={}){M.mode="layer";let e=qM();S.desiredCompareLayers=new Set(e),!S.compareLayers.size&&e.size&&(S.compareLayers=new Set(e)),ie.phase="idle",ie.previous.clear(),ie.target.clear(),Ue.key="",z.setAxis("z",!1),S.renderer?.resize(),us=Jb(performance.now()),t&&z.snap()}function pS(t){if(!(M.mode!=="layer"||ie.phase==="idle")){if(ie.phase==="preload"){ie.phase="reveal",ie.started=t,ie.previousOffsets=new Map(Ue.current),S.compareLayers=new Set(ie.target),Ue.key="";return}ie.phase==="reveal"&&t-ie.started>=Gp&&(S.compareLayers=new Set(ie.target),ie.phase="idle",ie.previous.clear(),ie.target.clear(),ie.previousOffsets.clear())}}function bS(t){if(M.mode!=="layer"||ie.phase!=="reveal")return null;let e=ve((t-ie.started)/Gp,0,1),s=e*e*(3-2*e),r=new Map;for(let a of ie.previous)r.set(Number(a),ie.target.has(Number(a))?1:1-s);for(let a of ie.target)r.set(Number(a),ie.previous.has(Number(a))?1:s);return r}function Pp(t,e){if(t.size!==e.size)return!1;for(let s of t)if(!e.has(s))return!1;return!0}function Uc(){if(M.workspace==="schematic"){mS();return}if(M.workspace==="bom"){gS();return}if(M.workspace==="stackup")return;li.textContent=S.viewerReadiness.stage==="semantic-ready"?"Semantic GLTF A0":"Prism staged 3D",di.textContent="Layers",ui.textContent="Visibility and compare",ce('[data-panel="search"] .section-heading span').textContent="Nets, components and pins",ce('[data-panel="view"] .section-heading span').textContent="Camera and stackup";let t=`
    <div class="mode-toolbar">
      <button data-mode="layer">PCB</button>
      <button data-mode="3d">3D</button>
    </div>`;Ks&&(Ks.innerHTML=t),pt.innerHTML=`
    ${Ks?"":t}
    <div class="layer-presets">
      <button data-preset="all">All</button><button data-preset="none">None</button>
      <button data-preset="outer">Outer</button><button data-preset="inner">Inner</button>
    </div>
    <div class="layer-list"></div>`,Fe.innerHTML=`
    <label class="control-field"><span>Search</span>
      <input id="entity-search" class="layer-select" type="search" placeholder="Net, component or pin">
      <div id="search-results" class="search-results"></div>
    </label>
    <div class="quick-actions">
      <button id="frame-selection">Frame</button>
      <button id="show-net-layers">Net layers</button>
      <button id="isolate-net" aria-keyshortcuts="I" title="Toggle isolated net view (I)">Isolate</button>
      <button id="clear-selection">Clear</button>
    </div>`,Ze.innerHTML=`
    <div class="toggle-list">
      <label class="toggle-row"><input id="show-board" type="checkbox"><span>Board substrate</span></label>
      <label class="toggle-row"><input id="show-components" type="checkbox"><span>Components</span></label>
    </div>
    <label class="control-field range-field"><span>Stackup separation</span>
      <input id="separation" type="range" min="0" max="1" step="0.002">
    </label>`,He(),AS()}function gS(){li.textContent="BoM A0",di.textContent="Bill of Materials",ui.textContent="Grouped procurement view",ce('[data-panel="search"] .section-heading span').textContent="Search inside the BoM table",ce('[data-panel="view"] .section-heading span').textContent="BoM actions";let t=bt?.payload?.counts||{};pt.innerHTML=`
    <div class="selection-properties">
      <div class="selection-property"><small>Rows</small><strong>${t.rows||0}</strong></div>
      <div class="selection-property"><small>Components</small><strong>${t.components||0}</strong></div>
      <div class="selection-property"><small>DNP</small><strong>${t.dnpComponents||0}</strong></div>
    </div>
    <div class="selection-section">
      <span class="selection-section-title">Columns</span>
      <div class="selection-empty">Primary procurement and thermal columns are shown first. Additional symbol and footprint metadata is available in the row detail panel.</div>
    </div>`,Fe.innerHTML=`
    <div class="selection-empty">Use the BoM search box in the main view. Reference chips update the shared PCB and schematic selection without changing workspaces.</div>
    <div class="quick-actions">
      <button id="clear-selection">Clear</button>
    </div>`,Ze.innerHTML=`
    <div class="selection-section">
      <span class="selection-section-title">Cross-probing</span>
      <div class="selection-table">
        <div class="selection-row"><span><strong>PCB/Schematic</strong></span><span>Select component</span><span>Highlights matching BoM row</span></div>
        <div class="selection-row"><span><strong>BoM reference</strong></span><span>Click chip</span><span>Holds component selection for PCB and schematic</span></div>
      </div>
    </div>`,Fe.querySelector("#clear-selection")?.addEventListener("click",Ve)}function mS(){li.textContent=de?"Schematic SVG DOM":Y.manifest?.schema==="prism.schematic_vector_a0"?"Schematic Vector A0":"Schematic World A0",di.textContent="Pages",ui.textContent=`${Y.pages.length} hierarchy instances`,ce('[data-panel="search"] .section-heading span').textContent="Pages, nets and components",ce('[data-panel="view"] .section-heading span').textContent="World navigation",pt.innerHTML=`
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
      </button>`).join("")}</div>`,Fe.innerHTML=`
    <label class="control-field"><span>Search</span>
      <input id="entity-search" class="layer-select" type="search" placeholder="Page, net or component">
      <div id="search-results" class="search-results"></div>
    </label>
    <div class="quick-actions">
      <button id="frame-selection">Frame</button>
      <button id="clear-selection">Clear</button>
    </div>`,Ze.innerHTML=`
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
    </div>`,pt.querySelectorAll("[data-page]").forEach(t=>{t.addEventListener("click",()=>Ct(t.dataset.page,!0))}),pt.querySelectorAll("[data-page-action]").forEach(t=>{t.addEventListener("click",()=>Xn(t.dataset.pageAction))}),Fe.querySelector("#entity-search").addEventListener("input",t=>{wS(t.target.value)}),Fe.querySelector("#frame-selection").addEventListener("click",eg),Fe.querySelector("#clear-selection").addEventListener("click",aa),Ze.querySelector("#show-hierarchy").checked=j?.showHierarchy??!0,Ze.querySelector("#show-hierarchy").addEventListener("change",t=>{j.showHierarchy=t.target.checked})}function Ct(t,e){let s=Y.byId.get(t);!s||!j||(M.selectedPageId=s.id,M.selectedSchematicFeature=null,j.selectedPageId=s.id,j.selectedFeatureId=0,xt.textContent=JSON.stringify(s,null,2),e&&j.framePage(s),pt.querySelectorAll("[data-page]").forEach(r=>{r.classList.toggle("active",r.dataset.page===s.id)}))}function Xn(t){if(!j)return;if(t==="world"){j.frameWorld();return}let e=Math.max(0,Y.pages.findIndex(r=>r.id===M.selectedPageId)),s=null;t==="previous"?s=Y.pages[(e-1+Y.pages.length)%Y.pages.length]:t==="next"?s=Y.pages[(e+1)%Y.pages.length]:t==="parent"&&(s=Y.byId.get(Y.pages[e]?.parentId)),s&&Ct(s.id,!0)}function yS(t){if(!t||!j)return;if(aa(),t.kind==="page"&&t.pageId){Ct(t.pageId,!0);return}if(t.kind!=="sheet")return;let e=Y.pages.find(n=>n.sheetInstancePath===t.sheetInstancePath)||Y.byId.get(M.selectedPageId),s=String(t.sheetFile||t.feature?.sheet_file||"").replace(/\\/g,"/"),r=String(t.sheetName||t.feature?.sheet_name||t.feature?.objectId||""),a=Y.pages.find(n=>{if(e&&n.parentId&&n.parentId!==e.id)return!1;let i=String(n.sourcePath||"").replace(/\\/g,"/");return s&&i.endsWith(s)||r&&n.name===r})||Y.pages.find(n=>{let i=String(n.sourcePath||"").replace(/\\/g,"/");return s&&i.endsWith(s)||r&&n.name===r});a&&Ct(a.id,!0)}function wS(t){let e=Fe.querySelector("#search-results"),s=t.trim().toLowerCase();if(!s){e.innerHTML="";return}let r=Y.pages.filter(n=>`${n.name} ${n.sheetPath}`.toLowerCase().includes(s)).slice(0,8),a=S.scene.nets.filter(n=>String(n.name).toLowerCase().includes(s)).slice(0,8);e.innerHTML=[...r.map(n=>`<button data-page="${n.id}"><b>${H(n.name)}</b><span>Page ${n.sheetNumber}</span></button>`),...a.map(n=>`<button data-schematic-net="${n.id}"><b>${H(n.name)}</b><span>${(Y.manifest.netToPages?.[n.uid]||[]).length} pages</span></button>`)].join(""),e.querySelectorAll("[data-page]").forEach(n=>{n.addEventListener("click",()=>Ct(n.dataset.page,!0))}),e.querySelectorAll("[data-schematic-net]").forEach(n=>{n.addEventListener("click",()=>Qb(Number(n.dataset.schematicNet),!0))})}function Qb(t,e){let s=S.scene.nets.find(a=>Number(a.id)===t);if(!s||!j)return;M.activeNetId=t,M.selectedFeatureId=0,M.selectedSchematicFeature=null,j.selectedFeatureId=0,j.selectedFeatureKey="",j.selectedSourceId="",Y.activeNetUid=s.uid,j.activeNetUid=s.uid,de?.setHighlightedNet(s.uid),xt.textContent=JSON.stringify(s,null,2),ot();let r=Y.manifest.netToPages?.[s.uid]||[];e&&r.length&&Ct(r[0],!0)}function Zb(t,e=null){let s=S.scene.nets.find(r=>r.uid===t);s&&(M.activeNetId=Number(s.id),Y.activeNetUid=s.uid,j&&(j.activeNetUid=s.uid,j.selectedFeatureId=Number(e?.feature?.id||e?.featureId||0),j.selectedFeatureKey=e?.feature?.stableKey||e?.featureKey||"",j.selectedSourceId=e?.feature?.sourceId||e?.sourceId||""),de?.setHighlightedNet(s.uid),e&&(M.selectedSchematicFeature={...e,pageId:M.selectedPageId}),xt.textContent=JSON.stringify(e?{...e,net:s}:s,null,2),ot())}function aa(){M.activeNetId=0,M.selectedFeatureId=0,M.selectedSchematicFeature=null,Y.activeNetUid="",j&&(j.activeNetUid="",j.selectedFeatureId=0,j.selectedFeatureKey="",j.selectedSourceId=""),de?.setSelection(null),de?.setHighlightedNet(""),xt.textContent="No object selected",ot()}function eg(){let t=Y.byId.get(M.selectedPageId);t?j.framePage(t):j.frameWorld()}function vS(t){M.selectedPageId=t.sheetInstancePath&&Y.pages.find(r=>r.sheetInstancePath===t.sheetInstancePath)?.id||M.selectedPageId,M.selectedFeatureId=0,M.selectedSchematicFeature={...t,pageId:M.selectedPageId},t.anchor&&(M.selectionAnchor=t.anchor),j&&(j.selectedPageId=M.selectedPageId,j.selectedFeatureId=Number(t.feature?.id||0));let e=t.netUid?S.scene.nets.find(r=>r.uid===t.netUid):null,s=t.reference?S.scene.componentFeatures.get(t.reference):null;s&&(M.selectedFeatureId=Number(s.featureId||0),bt?.setSelectionByReference(t.reference,{scroll:M.workspace==="bom"})),xt.textContent=JSON.stringify({...t,net:e,component:s},null,2),ot()}function xS(t){let{page:e,feature:s}=t;if(!s){M.selectedSchematicFeature=null,j.selectedFeatureId=0,Ct(e.id,!1),ot();return}let r=Number(s.id||0);if(M.selectedPageId=e.id,j.selectedPageId=e.id,j.selectedFeatureId=r,M.selectedSchematicFeature={...s,pageId:e.id},M.selectionAnchor=null,s.netUid){let a=S.scene.nets.find(n=>n.uid===s.netUid);if(a){Qb(Number(a.id),!1),M.selectedSchematicFeature={...s,pageId:e.id},j.selectedFeatureId=r;return}}if(s.reference){let a=S.scene.componentFeatures.get(s.reference);if(a){Ss(Number(a.featureId),!1),M.selectedSchematicFeature={...s,pageId:e.id},j.selectedFeatureId=r;return}}M.activeNetId=0,M.selectedFeatureId=0,j.activeNetUid="",xt.textContent=JSON.stringify({page:e.name,...s},null,2),ot()}function Ms(){let t=M.isolateNet,e=Fe?.querySelector?.("#isolate-net");e?.classList.toggle("active",t),e?.setAttribute("aria-pressed",String(t));let s=he?.querySelector?.("[data-action=isolate]");s?.classList.toggle("active",t),s?.setAttribute("aria-pressed",String(t));let r=Ze?.querySelector?.("#show-board");r&&(r.checked=M.showBoard);let a=Ze?.querySelector?.("#show-components");a&&(a.checked=M.showComponents),Bt()}function kS(){let t=new Set;for(let e of Jr())for(let s of zc(e))t.add(s);return t}function zc(t,e=S){let s=new Set,r=e.scene.nets.find(n=>Number(n.id)===Number(t)),a=new Set(e.scene.copperLayers.map(n=>Number(n.id)));for(let n of Object.keys(r?.layerBoundsMm||{})){let i=Number(n);a.has(i)&&s.add(i)}if(!s.size){let n=new Map(e.scene.copperLayers.map(i=>[i.name,Number(i.id)]));for(let i of r?.metrics?.layers||[]){let o=n.get(i);o!=null&&s.add(o)}}return s}function Xs(){if(k){for(let e of et())hi(e);return}let t=kS();t.size&&(S.visible3dLayers=new Set(t),M.mode==="layer"?ra(t):(S.compareLayers=new Set(t),S.desiredCompareLayers=new Set(t)))}function Zs(t){let e=!!(t&&Qs()),s=M.isolateNet;if(e&&!M.isolateNet&&!k&&(S.preIsolation3dLayers=new Set(S.visible3dLayers),S.preIsolationCompareLayers=new Set(S.desiredCompareLayers.size?S.desiredCompareLayers:S.compareLayers)),M.isolateNet=e,k)Xs();else if(M.isolateNet)Xs();else if(S.preIsolation3dLayers||S.preIsolationCompareLayers){if(S.preIsolation3dLayers&&(S.visible3dLayers=new Set(S.preIsolation3dLayers)),S.preIsolationCompareLayers){let r=new Set(S.preIsolationCompareLayers);M.mode==="layer"?ra(r):(S.compareLayers=r,S.desiredCompareLayers=new Set(r))}S.preIsolation3dLayers=null,S.preIsolationCompareLayers=null}vl(M,s,e),Ms(),He()}function He(){(Ks||pt).querySelectorAll("[data-mode]").forEach(s=>{let r=s.dataset.mode===M.mode;s.classList.toggle("active",r),s.setAttribute("aria-pressed",String(r))}),Ze.querySelector("#show-board").checked=M.showBoard,Ze.querySelector("#show-components").checked=M.showComponents,Ze.querySelector("#separation").value=M.separation;let t=pt.querySelector(".layer-list"),e=M.mode==="3d"?S.visible3dLayers:S.desiredCompareLayers;t.innerHTML=S.scene.copperLayers.map((s,r)=>`
    <label class="layer-row">
      <input type="checkbox" data-layer="${s.id}" ${e.has(Number(s.id))?"checked":""}>
      <span class="swatch" style="background:${gi(bi(s))}"></span>
      <span>${H(s.name)}</span><small>${r+1}</small>
    </label>`).join(""),t.querySelectorAll("[data-layer]").forEach(s=>s.addEventListener("change",()=>{sg(Number(s.dataset.layer),s.checked)})),Ms()}function tg(t){t==="layer"?Dc():(M.mode="3d",z.frame(fs()),z.snap(),S.visibleTileIds=new Set),He()}function sg(t,e,s=null){if(k){let r=Number(t);Ic(s==null?null:[s],a=>e?a.delete(r):a.add(r));return}if(M.mode==="3d")e?S.visible3dLayers.add(t):S.visible3dLayers.delete(t);else{let r=new Set(S.desiredCompareLayers);e?r.add(t):r.delete(t),ra(r)}He()}function rg(t,e=null){if(k){Ic(e==null?null:[e],(r,a)=>{let n=a?.scene.copperLayers||[];r.clear(),n.forEach((i,o)=>{t==="all"||t==="outer"&&(o===0||o===n.length-1)||t==="inner"&&o>0&&o<n.length-1||r.add(Number(i.id))})});return}let s=M.mode==="3d"?S.visible3dLayers:new Set;s.clear();for(let[r,a]of S.scene.copperLayers.entries())(t==="all"||t==="outer"&&(r===0||r===S.scene.copperLayers.length-1)||t==="inner"&&r>0&&r<S.scene.copperLayers.length-1)&&s.add(Number(a.id));M.mode!=="3d"&&ra(s),He()}function ag(t){xl(M,t,()=>Zs(!1)),Ms()}function ng(t){M.showComponents=!!t,M.savedShowComponents=M.showComponents,Ms()}function MS(t){M.showPlaceholders=!!t;for(let e of k?et():[S])e.renderer?.setPlaceholdersVisible(M.showPlaceholders);Bt()}function SS(){let t=new Set((S.scene?.layers||[]).map(r=>String(r.name))),e=new Set(M.hiddenBoardLayers),s=r=>{let a=(S.renderer?.entries||[]).find(i=>i.kind==="board"&&i.boardRole===r),n=a?.color||a?.material?.baseColor;return n?gi(n):jk[r]};return Lk.filter(r=>!t.size||t.has(r.name)).map(r=>({...r,color:s(r.role),visible:!e.has(`${r.role}:${r.side}`)}))}function ES(t,e,s){let r=`${t}:${e}`,a=new Set(M.hiddenBoardLayers);s?a.delete(r):a.add(r),M.hiddenBoardLayers=[...a];for(let n of k?et():[S])n.renderer?.setHiddenBoardLayers(M.hiddenBoardLayers);Bt()}function TS(t){M.realisticColors=!!t;for(let e of k?et():[S])na(e);Bt()}function na(t=S){if(!t.renderer)return;let e=new Map(t.scene.layers.map(s=>[Number(s.id),s]));for(let s of t.renderer.entries)s.kind==="copper"&&(s.color=ri(e.get(Number(s.layerId)),t));t.renderer.copperColors=new Map([...e].map(([s,r])=>[s,ri(r,t)])),t.renderer.invalidate?.(),t.renderer.setBarrelColor(qb(QM,[...Hb(t).slice(0,3),.78],Ws(t))),t.scene.copperRealism=Ws(t)}function ig(t,e=null){if(k){nM(ve(Number(t)||0,0,1),e);return}M.separation=ve(Number(t)||0,0,1),Bt()}function AS(){(Ks||pt).querySelectorAll("[data-mode]").forEach(e=>e.addEventListener("click",()=>{tg(e.dataset.mode)})),pt.querySelectorAll("[data-preset]").forEach(e=>e.addEventListener("click",()=>{rg(e.dataset.preset)})),Ze.querySelector("#show-board").addEventListener("change",e=>{ag(e.target.checked)}),Ze.querySelector("#show-components").addEventListener("change",e=>{ng(e.target.checked)}),Ze.querySelector("#separation").addEventListener("input",e=>{ig(e.target.value)}),Fe.querySelector("#clear-selection").addEventListener("click",Ve),Fe.querySelector("#isolate-net").addEventListener("click",()=>{Zs(!M.isolateNet)}),Fe.querySelector("#frame-selection").addEventListener("click",Wc),Fe.querySelector("#show-net-layers").addEventListener("click",Gc);let t=Fe.querySelector("#entity-search");t.addEventListener("input",()=>cg(t.value))}function og(){xs(".rail-tab").forEach(t=>t.addEventListener("click",()=>{let e=t.dataset.tab,s=M.activeTab===e&&!Nt.classList.contains("panel-collapsed");M.activeTab=e,Nt.classList.toggle("panel-collapsed",s),xs(".rail-tab").forEach(r=>{r.classList.toggle("active",!s&&r.dataset.tab===e)}),xs(".tab-panel").forEach(r=>{r.classList.toggle("active",!s&&r.dataset.panel===e)})}))}function Gc(){if(k){sM();return}let t=S.scene.nets.find(r=>Number(r.id)===M.activeNetId);if(!t)return;let e=new Set(t.metrics?.layers||[]),s=M.mode==="3d"?S.visible3dLayers:new Set;s.clear();for(let r of S.scene.copperLayers)e.has(r.name)&&s.add(Number(r.id));M.mode!=="3d"&&ra(s),He()}function cg(t){let e=Fe.querySelector("#search-results"),s=t.trim().toLowerCase();if(!s){e.innerHTML="";return}let r=S.scene.nets.filter(n=>String(n.name).toLowerCase().includes(s)).slice(0,8),a=[...S.scene.componentFeatures.values()].filter(n=>!S.hiddenComponents.has(String(n.designator||""))&&`${n.designator} ${n.value} ${n.footprint}`.toLowerCase().includes(s)).slice(0,6);e.innerHTML=[...r.map(n=>`<button data-net="${n.id}"><b>${H(n.name)}</b><span>${H(n.netClass||"")}</span></button>`),...a.map(n=>`<button data-feature="${n.featureId}"><b>${H(n.designator)}</b><span>${H(n.value)}</span></button>`)].join(""),e.querySelectorAll("[data-net]").forEach(n=>{n.addEventListener("click",()=>Kc(Number(n.dataset.net),!0))}),e.querySelectorAll("[data-feature]").forEach(n=>{n.addEventListener("click",()=>Ss(Number(n.dataset.feature),!0))})}function Kc(t,e){e&&(M.selectionAnchor=null),M.activeNetId=t,M.selectedFeatureId=0;let s=S.scene.nets.find(r=>Number(r.id)===t);M.workspace==="schematic"&&s&&j&&(Y.activeNetUid=s.uid,j.activeNetUid=s.uid),Lc(),xt.textContent=JSON.stringify(s||{},null,2),ot(),M.isolateNet&&Xs(),e&&s?.boundsMm&&z.frame(Hc(Fc(Ts(s.boundsMm)))),pi(Nb(s))}function Ss(t,e=!1){let s=S.scene.features.get(t);if(s?.kind==="component"&&ba($s(s),S.hiddenComponents))return;e&&(M.selectionAnchor=null),M.selectedFeatureId=t,M.activeNetId=Number(s?.netId||0);let r=$s(s);r&&bt?.setSelectionByReference(r,{scroll:M.workspace==="bom"});let a=Cb(s);a?.kind==="net"||a?.kind==="terminal"&&M.activeNetId?Lc():Bb(),xt.textContent=s?JSON.stringify(s,null,2):"No object selected",ot(),M.isolateNet&&M.activeNetId&&Xs(),e&&s?.bounds&&qc(s),pi(a)}function Vc(t,e=!1){if(ba(t,S.hiddenComponents))return;let s=S.scene.componentFeatures.get(t);if(bt?.setSelectionByReference(t,{scroll:M.workspace==="bom"}),!s?.featureId)return;Bb(),Ss(Number(s.featureId),!1);let r=_S(t);if(r){let{page:a,feature:n}=r;M.selectedPageId=a.id,M.selectedSchematicFeature={...n,pageId:a.id},j&&(j.selectedPageId=a.id,j.selectedFeatureId=Number(n.id||0)),de?.setSelection?.({kind:"component",featureKey:n.stableKey||"",sheetInstancePath:n.sheetInstancePath||a.sheetInstancePath||"",sourceId:n.sourceId||n.uuid||"",reference:t,feature:n,pageId:a.id}),e&&M.workspace==="schematic"&&(Ct(a.id,!0),de?.frameSelection?.())}if(e&&M.workspace==="pcb"){let a=S.scene.features.get(Number(s.featureId));a?.bounds&&qc(a,!0)}ot()}function $s(t){return t?.designator||t?.reference||t?.componentDesignator||""}function lg(t=S){return pl(t.scene.manifest?.components||[],t.scene.componentModelCounts)}function dg(t){S.hiddenComponentRequest=t;let e=Ti(t,lg());S.hiddenComponents=e.hiddenReferences,S.renderer?.setHiddenFeatureIds(e.hiddenFeatureIds),S.xrayKey=null,e.ambiguous.length&&console.warn(`[prism-semantic-viewer] keeping ambiguous components visible: ${e.ambiguous.join(", ")}`),e.unknown.length&&console.warn(`[prism-semantic-viewer] ignoring unknown components: ${e.unknown.join(", ")}`);let s=$s(S.scene.features.get(M.selectedFeatureId));ba(s,S.hiddenComponents)&&Ve();let r=Fe.querySelector("input");return r?.value&&cg(r.value),e}function Hc(t,e=[...us.keys()]){if(M.mode!=="layer"||!t)return t;let s=[];for(let r of e){let a=us.get(Number(r));a&&s.push([t[0]+a[0],t[1]+a[1],0,t[3]+a[0],t[4]+a[1],0])}return s.length?As(s):t}function qc(t,e=!1){if(!t?.bounds)return;let s=Fc(t.bounds),r=e||t.kind==="component"||!!$s(t);if(M.mode==="layer"){let a=S.scene.copperLayers,n=(s[2]+s[5])*.5<0?a[a.length-1]:a[0];z.frame(Hc(s,r&&n?[Number(n.id)]:void 0));return}if(r){let n=(s[2]+s[5])*.5<0,i=z.isBelow();n!==i&&z.setAxis("z",n)}z.frame(s)}function _S(t){if(!t||!j?.featuresByPage)return null;let e=Y.byId.get(M.selectedPageId),s=[...e?[e]:[],...(Y.pages||[]).filter(a=>a.id!==e?.id)],r=a=>{let n=String(a.kind||"").toLowerCase();return n==="component"||n==="symbol_body"||n==="symbol_instance"?0:n==="symbol_reference"?1:n.startsWith("pin")?2:3};for(let a of s){let n=(j.featuresByPage[a.id]||[]).filter(i=>String(i.reference||i.designator||i.componentDesignator||"")===t).sort((i,o)=>r(i)-r(o));if(n.length)return{page:a,feature:n[0]}}return null}function Ve(){M.activeNetId=0,M.selectedFeatureId=0,M.selectedSchematicFeature=null,M.selectionAnchor=null;let t=Qs(),e=M.isolateNet;t?e&&Xs():(e&&Zs(!1),Ob()),Y.activeNetUid="",j&&(j.activeNetUid=""),de?.setSelection(null),de?.setHighlightedNet(""),xt.textContent="No object selected",bt?.clearSelection?.(),ot(),pi(null)}function $n(t){return`<div class="selection-properties">${t.map(([e,s])=>`
    <div class="selection-property">
      <small>${H(e)}</small>
      <strong title="${H(String(s))}">${H(String(s))}</strong>
    </div>`).join("")}</div>`}function ii(t,e,s){return`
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
    </div>`}function IS(t){let s=(S.topology.net_details?.[t.uid]||{}).terminals||[],r=t.metrics||{},a=Number(r.traceLengthMm||0).toFixed(2),n=r.objectCounts?.via||0,i=s.length,c=/^(VCC|VDD|GND|3V3|5V|12V|VIN|POWER)/i.test(t.name)?"#10b981":"#8b5cf6",l=t.netClass||"Default",d=s.length?s.map(f=>`
      <div class="selection-row pin-row-interactive" data-ref="${H(f.designator)}" data-pin="${H(f.pin)}">
        <span class="refdes-col"><strong>${H(f.designator)}</strong></span>
        <span class="pin-col">Pin ${H(f.pin)}</span>
        <span class="val-col" title="${H(f.value||"")}">${H(f.value||"-")}</span>
      </div>`).join(""):'<div class="selection-empty">No connected pin metadata is available.</div>';return`
    ${ii("Net",t.name,c)}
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
    </div>`}function RS(t,e=null){let s=Ac(t.designator),r=s?s.value:t.value||"Not specified",a=s?s.footprint:t.footprint||"Not specified",n=s?.parameters||{},i=n.Manufacturer||n.Mfr||"",o=n["Manufacturer Part Number"]||n.MPN||n["Part Number"]||"",c=n.kicad_dnp==="true"||n.DNP==="true"||n.kicad_in_bom==="false",l="";(i||o)&&(l=`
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
    ${ii("Component",t.designator||"Unknown","#3b82f6")}
    <div class="selection-component-dashboard">
      ${c?'<div class="dnp-banner" style="background:#b45309;color:#fff;font-size:9px;font-weight:750;text-align:center;padding:3px;margin-bottom:8px;border-radius:2px;text-transform:uppercase;letter-spacing:0.05em;">DNP (Do Not Populate)</div>':""}
      ${$n([["Value",r],["Footprint",a.split(":").pop()||a]])}
      ${l}
      ${d}
    </div>`}function NS(t,e){let s=String(t.kind||"").toLowerCase(),r=s.startsWith("pin");if(s==="component"||s.includes("symbol"))return`
      ${ii("Component",t.reference||t.componentDesignator||"Unknown","#3b82f6")}
      ${$n([["Value",t.value||t.componentValue||"Not specified"],["Footprint",t.componentFootprint||t.footprint||"Not specified"],["Library",t.libraryRef||"Not specified"],["UID",t.componentUid||t.uuid||t.sourceId||"Not resolved"]])}
      <div class="selection-section">
        <span class="selection-section-title">Schematic placement</span>
        ${$n([["Page",e?.name||"Unknown"],["Sheet",t.sheetInstancePath||"/"]])}
      </div>`;let n=r?[["Symbol",t.reference||t.designator||"Unknown"],["Value",t.value||t.componentValue||"Not specified"],["Pin",`${t.pinNumber||"-"}${t.pinName?` ${t.pinName}`:""}`],["Net",t.netName||"Not connected"],["PCB Pad",t.pcbPadId||"Not resolved"],["Component UID",t.componentUid||"Not resolved"]]:[["Page",e?.name||"Unknown"],["Kind",t.kind.replaceAll("_"," ")],["Net",t.netName||"Not connected"]];return`
    ${ii(t.kind.replaceAll("_"," "),t.pinName||t.reference||t.designator||t.text||t.netName||"Schematic object","#3b82f6")}
    ${$n(n)}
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
    </div>`}function ot(){if(Bt(),M.workspace==="bom"){he.hidden=!0,he.innerHTML="";return}let t=S.scene.features.get(M.selectedFeatureId),e=t?.kind==="component"?t:null,s=M.workspace==="schematic"?M.selectedSchematicFeature:null,r=s?Y.byId.get(s.pageId):null,a=M.activeNetId?S.scene.nets.find(f=>Number(f.id)===M.activeNetId):null;if(!a&&s&&(s.netUid?a=S.scene.nets.find(f=>f.uid===s.netUid):s.netName&&(a=hs(S.scene.nets,s.netName))),!e&&s){let f=s.reference||s.componentDesignator||s.designator;f&&(e=S.scene.componentFeatures.get(f)||{designator:f})}if(!e&&!a&&!s){he.hidden=!0,he.innerHTML="";return}let n="";if(a)n=IS(a);else if(e){let f=s?.kind?.startsWith("pin")?s:null;n=RS(e,f)}else s&&(n=NS(s,r));he.innerHTML=`
    ${n}
    <div class="selection-card-actions">
      ${a?`
        <button type="button" data-action="isolate" aria-keyshortcuts="I" title="Toggle isolated net view (I)" class="${M.isolateNet?"active":""}">Isolate</button>
        <button type="button" data-action="net-layers">Layers</button>
      `:""}
      <button type="button" data-action="frame">Frame selection</button>
    </div>`,he.hidden=!1;let i=M.workspace==="schematic"?$e:K,o=M.selectionAnchor,c=he.offsetWidth||360,l=he.offsetHeight||330;if(o){let f=Math.max(16,i.clientWidth-c-24),b=Math.max(16,i.clientHeight-l-24);he.style.left=`${ve(o.x+18,16,f)}px`,he.style.top=`${ve(o.y+18,16,b)}px`}else he.style.left="20px",he.style.top="20px";if(he.querySelector(".selection-card-close").addEventListener("click",Ve),he.querySelector("[data-action=frame]").addEventListener("click",Wc),a){let f=he.querySelector("[data-action=isolate]");f&&f.addEventListener("click",()=>{Zs(!M.isolateNet)});let b=he.querySelector("[data-action=net-layers]");b&&b.addEventListener("click",Gc),he.querySelectorAll(".pin-row-interactive").forEach(m=>{m.addEventListener("click",()=>{let p=m.dataset.ref,u=m.dataset.pin;if(!p)return;let y=((S.topology.net_details?.[a.uid]||{}).terminals||[]).find(v=>v.designator===p&&v.pin===u),w=zk(y);w?Ss(w,!0):Vc(p,!0)})})}let d=he.querySelector(".net-ref-interactive");d&&d.addEventListener("click",()=>{let f=d.dataset.netName;if(!f)return;let b=hs(S.scene.nets,f);b&&Kc(Number(b.id),!0)})}function Wc(){if(M.workspace==="schematic"){eg();return}let t=S.scene.features.get(M.selectedFeatureId);if(t?.bounds)qc(t);else{let e=S.scene.nets.find(s=>Number(s.id)===M.activeNetId);e?.boundsMm&&z.frame(Hc(Fc(Ts(e.boundsMm))))}}function ug(){K.addEventListener("contextmenu",t=>t.preventDefault()),K.addEventListener("pointerdown",t=>{if(k){k.framed=!0;let e=t.button===0?vc(t):null;if(e&&k.routeMode&&k.move.allowed&&!t.shiftKey){Sb(t,{harness:e.tube.harness,kind:"segment",id:e.tube.id,fromMm:e.pointMm}),K.setPointerCapture(t.pointerId);return}k.harnessClick=e}M.dragging=!0,M.lastX=t.clientX,M.lastY=t.clientY,M.pointerStartX=t.clientX,M.pointerStartY=t.clientY,M.dragMode=M.mode==="layer"||t.shiftKey||t.button!==0?"pan":"orbit",K.setPointerCapture(t.pointerId)}),K.addEventListener("pointermove",t=>{if(k?.harnessDrag&&Eb(t))return;if(!M.dragging){NM(t);return}let e=t.clientX-M.lastX,s=t.clientY-M.lastY;M.lastX=t.clientX,M.lastY=t.clientY,M.dragMode==="pan"?z.pan(e,s,K.clientHeight,M.mode==="layer"):z.orbit(e,s)}),K.addEventListener("pointerup",async t=>{if(k?.harnessDrag){Ab(t),K.hasPointerCapture?.(t.pointerId)&&K.releasePointerCapture(t.pointerId);return}if(M.dragging=!1,K.releasePointerCapture(t.pointerId),Math.hypot(t.clientX-M.pointerStartX,t.clientY-M.pointerStartY)>=3){k&&(k.harnessClick=null);return}let e=k?.harnessClick||null;if(k&&(k.harnessClick=null),e){Mb({harness:e.tube.harness,kind:"segment",id:e.tube.id,pointMm:e.pointMm},t.shiftKey);return}M.clickSelect&&(t.button===0?await jp(t):t.button===2&&await PS(t))}),K.addEventListener("pointercancel",()=>{Js(),M.dragging=!1,k&&(k.harnessClick=null)}),K.addEventListener("dblclick",async t=>{M.clickSelect&&(k&&vc(t)||(await jp(t),Wc()))}),K.addEventListener("wheel",t=>{k&&(k.framed=!0),t.preventDefault(),Math.abs(t.deltaX)>Math.abs(t.deltaY)*.4?z.pan(-t.deltaX,0,K.clientHeight,M.mode==="layer"):z.dolly(t.deltaY,M.mode==="layer")},{passive:!1}),window.addEventListener("keydown",mg),CS()}function CS(){let t=!1,e,s,r=0,a=0;he.addEventListener("pointerdown",n=>{if(!n.target.closest(".selection-card-head")||n.target.closest(".selection-card-close"))return;t=!0,he.classList.add("dragging");let o=he.getBoundingClientRect();r=o.left,a=o.top,e=n.clientX,s=n.clientY,he.setPointerCapture(n.pointerId),n.stopPropagation()}),he.addEventListener("pointermove",n=>{if(!t)return;let i=n.clientX-e,o=n.clientY-s,c=M.workspace==="schematic"?$e:K,l=he.offsetWidth||360,d=he.offsetHeight||330,f=Math.max(16,c.clientWidth-l-24),b=Math.max(16,c.clientHeight-d-24),m=ve(r+i,16,f),p=ve(a+o,16,b);he.style.left=`${m}px`,he.style.top=`${p}px`,M.selectionAnchor={x:m-18,y:p-18},n.stopPropagation()}),he.addEventListener("pointerup",n=>{t&&(t=!1,he.classList.remove("dragging"),he.releasePointerCapture(n.pointerId),n.stopPropagation())})}function BS(){xs("[data-workspace]").forEach(t=>{t.addEventListener("click",()=>fg(t.dataset.workspace))})}function fg(t){if(t==="schematic"&&!j||t==="bom"&&!bt)return;M.workspace=t,Nt.classList.remove("workspace-pcb","workspace-schematic","workspace-bom","workspace-stackup"),Nt.classList.add(`workspace-${t}`),(t==="schematic"&&(M.activeTab==="view"||M.activeTab==="inspect"||M.activeTab==="stats")||t==="bom"||t==="stackup")&&oi("layers");let e=ce('.rail-tab[data-tab="layers"]');e&&(t==="schematic"?(e.textContent="Pages",e.title="Schematic pages"):t==="bom"?(e.textContent="Summary",e.title="BoM summary"):(e.textContent="Layers",e.title="Layers and compare"));let s=t==="schematic",r=t==="bom",a=t==="stackup";if(K.hidden=s||r||a,$e&&($e.hidden=!s),Yn&&(Yn.hidden=!s||!de),Jn&&(Jn.hidden=!s),Qn&&(Qn.hidden=!r),Qe&&(Qe.hidden=!a),Pe.hidden=s||r||a,Hr.hidden=s||r||a,Xr&&(Xr.hidden=!s),xs("[data-workspace]").forEach(n=>{n.classList.toggle("active",n.dataset.workspace===t)}),ci.textContent=r?"Semantic BoM active":s?de?"SVG DOM + WebGPU schematic world active":"WebGPU schematic world active":a?"Layer Stackup active":"WebGPU semantic glTF active",s&&!Y.fitted&&(j.resize(),j.frameWorld(),Y.fitted=!0),!s&&!r&&!a&&(S.renderer?.resize(),M.mode==="layer"&&Dc()),a)try{zS()}catch(n){console.error("Failed to render stackup workspace",n),Qe&&(Qe.innerHTML=`
          <div class="selection-empty" style="padding:40px;text-align:center;">
            Stackup view failed to render. ${H(n?.message||String(n))}
          </div>
        `)}Uc(),ot()}function OS(){$e.addEventListener("pointerdown",t=>{de?.worldActive||de?.active||(M.schematicDragging=!0,M.schematicLastX=t.clientX,M.schematicLastY=t.clientY,M.schematicStartX=t.clientX,M.schematicStartY=t.clientY,$e.setPointerCapture(t.pointerId))}),$e.addEventListener("pointermove",t=>{if(de?.worldActive||de?.active||!M.schematicDragging||!j)return;let e=t.clientX-M.schematicLastX,s=t.clientY-M.schematicLastY;M.schematicLastX=t.clientX,M.schematicLastY=t.clientY,j.pan(e,s)}),$e.addEventListener("pointerup",async t=>{if(!(de?.worldActive||de?.active)&&(M.schematicDragging=!1,$e.releasePointerCapture(t.pointerId),Math.hypot(t.clientX-M.schematicStartX,t.clientY-M.schematicStartY)<3)){let e=await j.pickFeature(t.clientX,t.clientY);e?xS(e):aa()}}),$e.addEventListener("dblclick",t=>{if(de?.worldActive||de?.active)return;let e=j.hitPage(t.clientX,t.clientY);e&&Ct(e.id,!0)}),$e.addEventListener("wheel",t=>{de?.worldActive||de?.active||(t.preventDefault(),j.zoom(t.deltaY,t.clientX,t.clientY))},{passive:!1})}function Fp(t,e=11,s=32){let r=ls(t,st),a=ls([t[0]+1e-4,t[1],t[2]],st),n=ls([t[0],t[1]+1e-4,t[2]],st);if(!r||!a||!n)return null;let i=Math.max(Math.hypot(a.x-r.x,a.y-r.y),Math.hypot(n.x-r.x,n.y-r.y))/1e-4;if(!(i>0))return null;let o=e/i,c=[];for(let l=0;l<s;l++){let d=2*Math.PI*l/s,f=ls([t[0]+o*Math.cos(d),t[1]+o*Math.sin(d),t[2]],st);if(!f)return null;c.push(f)}return{centre:r,ring:c}}function gc(t,e){if(!ke||!K)return null;let s=K.getBoundingClientRect(),r=(t-s.left)/s.width*2-1,a=1-(e-s.top)/s.height*2;return Tf(ke.matrix,r,a)}var Lp=0;async function jp(t){if(!ke)return;let e=++Lp,s=K.getBoundingClientRect();M.selectionAnchor={x:t.clientX-s.left,y:t.clientY-s.top};let r=await hg(t);if(e===Lp){if(k){Zk(r);return}(r.kind==="feature"||r.kind==="board")&&(M.selectedOccurrence=r.occurrenceIndex),r.featureId?Ss(r.featureId,!0):Ve()}}async function PS(t){if(!ke||!ti)return;let e=await hg(t),s=k?k.placements.get(e.occurrenceKey)?.board:S;if(!s)return;let r=s.scene.features.get(e.featureId),a=$s(r),n=a?Ac(a,s):null;ti({clientX:t.clientX,clientY:t.clientY,reference:a||void 0,value:String(n?.value||r?.value||"")||void 0})}function hg(t){let e=K.getBoundingClientRect();return pg((t.clientX-e.left)*K.width/e.width,(t.clientY-e.top)*K.height/e.height)}async function pg(t,e){if(k){let r=await Qk(t,e);if(r?.kind!=="analytic"||!r.renderer)return r;let a=et().find(i=>i.renderer===r.renderer);if(!a?.analytic)return r;let n=await Pn(a.analytic,r.operationIndex)||await ac(a.analytic,r.operationIndex,a.scene);return{...r,featureId:n||null}}let s=await FS(t,e);if(s?.kind==="analytic"&&S.analytic){let r=await Pn(S.analytic,s.operationIndex)||await ac(S.analytic,s.operationIndex,S.scene);return{...s,featureId:r||null}}return s}function FS(t,e){return S.renderer.pick(ke,t,e,{activeNetId:M.activeNetId,selectedFeatureId:M.selectedFeatureId,layerOffsets:qr(),visibleLayers:M.mode==="3d"?S.visible3dLayers:S.compareLayers,showBoard:M.showBoard,showComponents:M.showComponents,componentOpacity:ve(1-M.separation/.1,0,1),boardOpacity:1-M.separation*.72,isolateNet:M.isolateNet,compareMode:M.mode==="layer",compareOffsets:us,visibleTileIds:M.mode==="3d"?S.visibleTileIds:null})}async function bg(t,e){if(!ke||!(k||S.renderer))return null;let s=K.getBoundingClientRect(),r=await pg((t-s.left)*K.width/s.width,(e-s.top)*K.height/s.height),a=k?k.placements.get(r.occurrenceKey)?.board:S,n=r.featureId&&a?Cb(a.scene.features.get(r.featureId),a):null;return{...r,renderer:void 0,selection:n}}function gg(t,e,s){let r=t.scene.componentFeatures.get(String(e)),a=r?t.scene.features.get(Number(r.featureId))?.bounds:null;if(!a)return null;let n=a[2]+a[5]>=0;return s([(a[0]+a[3])/2,(a[1]+a[4])/2,n?a[5]:a[2]])}function ls(t,e){if(!ke)return null;let s=Pa(ke.matrix,Ji(e,t),ke.viewport);if(!s)return null;let r=K.getBoundingClientRect();return{x:r.left+s.x*r.width/K.width,y:r.top+s.y*r.height/K.height}}function LS(t,e){if(!k||!K)return null;let s=K.getBoundingClientRect(),r=(t-s.left)/s.width*2-1,a=1-(e-s.top)/s.height*2,n=Ef(z,r,a,s.width/Math.max(s.height,1)),i=k.placed.filter(c=>c.primitives&&c.occurrence.pickSurface).map(c=>({key:c.occurrence.path,matrix:c.matrix,primitives:c.primitives})),o=_f(i,n);return o?{occurrence:o.key,pointMm:o.point.map(c=>c/Nc),normal:o.normal,toCamera:n.direction.map(c=>-c)}:null}function mg(t){if(!ea())return;if(Rl(t)){t.key==="Escape"&&t.target instanceof HTMLInputElement&&t.target.blur();return}if(Nl(t))return;let e=t.key.toLowerCase();if(M.workspace==="schematic"){if(e==="/")t.preventDefault(),oi("search"),Fe.querySelector("#entity-search")?.focus();else if(e==="escape")Y.activeNetUid?(Y.activeNetUid="",M.activeNetId=0,j.activeNetUid="",de?.setHighlightedNet(""),ot()):aa();else if(e==="~"||t.key==="~"){t.preventDefault();let s=M.selectedSchematicFeature?.netUid;s&&(Y.activeNetUid===s?(Y.activeNetUid="",M.activeNetId=0,j.activeNetUid="",de?.setHighlightedNet("")):Zb(s,M.selectedSchematicFeature))}else if(e==="home")j?.frameWorld();else if(e==="[")Xn("previous");else if(e==="]")Xn("next");else if(e==="n"){t.preventDefault();let s=j?.cycleNetIntrasheetLink(t.shiftKey?-1:1);s?.pageId&&(M.selectedPageId=s.pageId,j.selectedPageId=s.pageId,vg())}else if(t.altKey&&e==="arrowup")Xn("parent");else if(t.key.startsWith("Arrow")){t.preventDefault();let s=t.key==="ArrowRight"?32:t.key==="ArrowLeft"?-32:0,r=t.key==="ArrowDown"?32:t.key==="ArrowUp"?-32:0;j?.pan(s,r)}return}if(k&&TM(t,e)){t.preventDefault();return}if(e==="/")t.preventDefault(),oi("search"),Fe.querySelector("#entity-search").focus();else if(e==="escape")Ve();else if(e==="i"&&M.workspace==="pcb"&&Qs())t.preventDefault(),Zs(!M.isolateNet);else if(e==="home")z.frame(k&&k.bounds||fs());else if(e==="`")Gb(!M.showStats);else if(["x","y","z"].includes(e))z.setAxis(e,t.shiftKey);else if(e==="f")z.flip();else if(e==="r")z.rotateZ(t.shiftKey?-1:1);else if(e===" "){t.preventDefault();let s=S.scene.features.get(M.selectedFeatureId);s?.bounds&&z.setFocus([(s.bounds[0]+s.bounds[3])/2,(s.bounds[1]+s.bounds[4])/2,(s.bounds[2]+s.bounds[5])/2])}else if(t.key.startsWith("Arrow")){t.preventDefault();let s=t.key==="ArrowRight"?32:t.key==="ArrowLeft"?-32:0,r=t.key==="ArrowDown"?32:t.key==="ArrowUp"?-32:0;z.pan(s,r,K.clientHeight,M.mode==="layer")}}function oi(t){M.activeTab=t,Nt.classList.remove("panel-collapsed"),xs(".rail-tab").forEach(e=>{e.classList.toggle("active",e.dataset.tab===t)}),xs(".tab-panel").forEach(e=>{e.classList.toggle("active",e.dataset.panel===t)})}var kc=NaN,Mc=NaN,Dp=0,Up=0;function yg(){if(z.azimuth===kc&&z.polar===Mc&&Pe.width===Dp&&Pe.height===Up)return;kc=z.azimuth,Mc=z.polar,Dp=Pe.width,Up=Pe.height;let t=Pe.getContext("2d");t.clearRect(0,0,Pe.width,Pe.height);let e=[Pe.width/2,Pe.height/2],s=z.basis(),r=[{axis:"x",label:"X",color:"#e23838",vector:[1,0,0]},{axis:"y",label:"Y",color:"#2dbd50",vector:[0,1,0]},{axis:"z",label:"Z",color:"#3157d5",vector:[0,0,1]}],a=[];for(let n of r)for(let i of[-1,1]){let o=n.vector.map(l=>l*i),c=[mc(o,s.right),-mc(o,s.up),mc(o,s.back)];a.push({...n,sign:i,depth:c[2],point:[e[0]+c[0]*34,e[1]+c[1]*34]})}for(let n of r){let i=a.find(o=>o.axis===n.axis&&o.sign===1);t.strokeStyle=n.color,t.lineWidth=2.4,t.beginPath(),t.moveTo(...e),t.lineTo(...i.point),t.stroke()}Zn=[];for(let n of a.sort((i,o)=>o.depth-i.depth)){let i=n.sign===1,o=i?13:9;t.beginPath(),t.arc(n.point[0],n.point[1],o,0,Math.PI*2),t.fillStyle=i?n.color:`${n.color}66`,t.fill(),t.lineWidth=2,t.strokeStyle=US(n.color,i?.45:.58),t.stroke(),i&&(t.fillStyle="#07101c",t.font="700 13px system-ui",t.textAlign="center",t.textBaseline="middle",t.fillText(n.label,n.point[0],n.point[1]+.5)),Zn.push({...n,radius:o+5})}}function wg(){!Pe||Pe.dataset.bound==="true"||(Pe.dataset.bound="true",Pe.addEventListener("click",t=>{let e=Pe.width/Pe.clientWidth,s=Pe.height/Pe.clientHeight,r=[t.offsetX*e,t.offsetY*s],a=Zn.map(n=>({item:n,distance:Math.hypot(r[0]-n.point[0],r[1]-n.point[1])})).filter(({item:n,distance:i})=>i<=n.radius).sort((n,i)=>n.distance-i.distance)[0]?.item;a&&z.setAxis(a.axis,a.sign<0)}))}function jS(){if(M.mode!=="layer"||!ke){Hr.firstChild&&(Hr.textContent="");return}let t=fs(),e=jb();Hr.innerHTML=S.scene.copperLayers.filter(s=>e.has(Number(s.id))).map(s=>{let r=us.get(Number(s.id))||[0,0,0],a=DS([t[0]+r[0],t[4]+r[1],0],ke.matrix,K.clientWidth,K.clientHeight);return!a||a[0]<-100||a[0]>K.clientWidth+100||a[1]<-100||a[1]>K.clientHeight+100?"":`<span style="left:${a[0]}px;top:${a[1]}px">${H(s.name)}</span>`}).join("")}function vg(){if(M.workspace!=="schematic"||!j){Xr.innerHTML="";return}Xr.innerHTML=Y.visiblePages.filter(t=>j.pagePixelWidth(t)>120).map(t=>{let[e,s]=j.worldToScreen(t.worldX+8*j.scale,t.worldY-6*j.scale),r=t.id===M.selectedPageId,n=Y.activeNetUid&&t.netUids.includes(Y.activeNetUid)?"#18ef52":r?"#3b82f6":"#4b8de8";return`<div class="schematic-page-label" style="left:${e}px;top:${s}px;border-left-color:${n}">
        <strong>${H(t.name)}</strong>
        <small>Page ${t.sheetNumber} &middot; ${t.featureCount.toLocaleString()} features</small>
      </div>`}).join("")}function DS(t,e,s,r){let a=t[0],n=t[1],i=t[2],o=e[0]*a+e[4]*n+e[8]*i+e[12],c=e[1]*a+e[5]*n+e[9]*i+e[13],l=e[3]*a+e[7]*n+e[11]*i+e[15];return Math.abs(l)<1e-8?null:[(o/l*.5+.5)*s,(.5-c/l*.5)*r]}function mc(t,e){return t[0]*e[0]+t[1]*e[1]+t[2]*e[2]}function US(t,e){let s=t.replace("#","");return`#${[0,2,4].map(r=>Math.round(parseInt(s.slice(r,r+2),16)*e).toString(16).padStart(2,"0")).join("")}`}function Sc(t,e){M.frameSamples.push({intervalMs:t,cpuMs:e}),M.frameSamples.length>180&&M.frameSamples.shift()}function zp(t,e){if(!t.length)return 0;let s=[...t].sort((r,a)=>r-a);return s[Math.min(s.length-1,Math.floor((s.length-1)*e))]}function Ec(t){if(!qn||(M.frames+=1,t-M.fpsAt<=500))return;M.fps=M.frames*1e3/(t-M.fpsAt);let e=M.frameSamples;if(M.frameIntervalMs=e.length?e.reduce((n,i)=>n+i.intervalMs,0)/e.length:0,M.frameCpuMs=e.length?e.reduce((n,i)=>n+i.cpuMs,0)/e.length:0,M.frameIntervalP95Ms=zp(e.map(n=>n.intervalMs),.95),M.frameCpuP95Ms=zp(e.map(n=>n.cpuMs),.95),M.frames=0,M.fpsAt=t,Kb(),M.workspace==="bom"){let n=bt?.payload?.counts||{},i=[["Renderer","BoM DOM table"],["Schema",bt?.payload?.schema||"-"],["Grouped rows",n.rows||0],["Components",n.components||0],["DNP components",n.dnpComponents||0],["Extra columns",bt?.payload?.extraColumns?.length||0],["Frame interval",`${M.frameIntervalMs.toFixed(2)} ms avg / ${M.frameIntervalP95Ms.toFixed(2)} p95`],["CPU frame",`${M.frameCpuMs.toFixed(2)} ms avg / ${M.frameCpuP95Ms.toFixed(2)} p95`],["FPS",M.fps.toFixed(1)]];qn.innerHTML=i.map(([o,c])=>`<dt>${o}</dt><dd>${c}</dd>`).join("");return}let s=M.workspace==="schematic"&&j?j.stats():null,r=M.workspace==="schematic"&&de?de.stats():null,a=M.workspace==="schematic"&&j?de?.active?[["Renderer","SVG DOM schematic detail"],["Pages",Y.pages.length],["Mounted pages",r.mountedPages],["Active page",r.activePage],["DOM nodes",r.domNodes.toLocaleString()],["Indexed features",r.indexedFeatures.toLocaleString()],["Indexed nets",r.indexedNets.toLocaleString()],["SVG cache",`${r.cachedSvgPages} pages / ${(r.cachedSvgBytes/1048576).toFixed(1)} MB`],["Selection",`${r.selectionMs.toFixed(1)} ms`],["Active net",S.scene.nets.find(n=>n.uid===Y.activeNetUid)?.name||"-"],["Tracking links",`${s.netFlowSegments} total / ${s.netFlowIntrasheetSegments} local`],["Tracking verts",s.netFlowVertices.toLocaleString()],["Mount",`${r.mountMs.toFixed(1)} ms`],["Highlight",`${r.highlightMs.toFixed(1)} ms`],["Fallback",r.fallbackReason||"-"],["Frame interval",`${M.frameIntervalMs.toFixed(2)} ms avg / ${M.frameIntervalP95Ms.toFixed(2)} p95`],["CPU frame",`${M.frameCpuMs.toFixed(2)} ms avg / ${M.frameCpuP95Ms.toFixed(2)} p95`],["FPS",M.fps.toFixed(1)]]:[["Renderer",de?"SVG DOM + WebGPU world":"WebGPU schematic world"],["Pages",Y.pages.length],["Visible pages",Y.visiblePages.length],["DOM pages",r?r.mountedPages:0],["DOM nodes",r?r.domNodes.toLocaleString():"0"],["Indexed SVG features",r?r.indexedFeatures.toLocaleString():"0"],["SVG cache",r?`${r.cachedSvgPages} pages / ${(r.cachedSvgBytes/1048576).toFixed(1)} MB`:"0 pages"],["JS heap",r?.heapMb?`${r.heapMb.toFixed(1)} MB`:"-"],["Hierarchy links",Y.manifest.edges?.length||0],["Selected page",Y.byId.get(M.selectedPageId)?.name||"-"],["Active net",S.scene.nets.find(n=>n.uid===Y.activeNetUid)?.name||"-"],["Tracking links",`${s.netFlowSegments} total / ${s.netFlowIntrasheetSegments} local`],["Downloaded",`${(j.downloadedBytes/1048576).toFixed(1)} MB`],["Resident vectors",`${(s.residentVectorBytes/1048576).toFixed(1)} MB`],["Vector pages",`${s.vectorChunks} loaded / ${s.vectorLoads} loading`],["Vector draw",`${s.vectorVertices.toLocaleString()} verts / ${s.vectorDrawChunks} chunks`],["Native detail",`${s.nativeDetailPages} pages @ ${s.nativePxPerMm} / ${s.nativeThresholdPxPerMm} px/mm`],["Vector failures",s.failedVectorChunks],["Truncated",s.truncatedVectors],["Frame interval",`${M.frameIntervalMs.toFixed(2)} ms avg / ${M.frameIntervalP95Ms.toFixed(2)} p95`],["CPU frame",`${M.frameCpuMs.toFixed(2)} ms avg / ${M.frameCpuP95Ms.toFixed(2)} p95`],["FPS",M.fps.toFixed(1)]]:[["Renderer","WebGPU semantic glTF"],["Mode",M.mode==="3d"?"3D":"Layer Compare"],["Visible layers",M.mode==="3d"?S.visible3dLayers.size:S.compareLayers.size],["Resident tiles",S.scene.loaded.size],["Loading tiles",S.scene.loading.size],["Failed tiles",S.scene.failed.size],["Triangles",Math.round(S.triangles).toLocaleString()],["Downloaded",`${(S.loadedBytes/1048576).toFixed(1)} MB`],["Resident GLB",`${(S.residentTileBytes/1048576).toFixed(1)} MB`],["Resident GPU",`${(S.residentTileGpuBytes/1048576).toFixed(1)} MB`],["Tile loads",S.tileLoads.toLocaleString()],["Tile evictions",S.tileEvictions.toLocaleString()],["Tile scheduler",`${S.tileSchedulerMs.toFixed(2)} ms`],["Active net",S.scene.nets.find(n=>Number(n.id)===M.activeNetId)?.name||"-"],["Frame interval",`${M.frameIntervalMs.toFixed(2)} ms avg / ${M.frameIntervalP95Ms.toFixed(2)} p95`],["CPU frame",`${M.frameCpuMs.toFixed(2)} ms avg / ${M.frameCpuP95Ms.toFixed(2)} p95`],["FPS",M.fps.toFixed(1)]];qn.innerHTML=a.map(([n,i])=>`<dt>${n}</dt><dd>${i}</dd>`).join("")}function gi(t){return`rgb(${t.slice(0,3).map(e=>Math.round(e*255)).join(" ")})`}function zS(){if(!Qe)return;let t=S.scene.layers||[];if(!t.length){Qe.innerHTML='<div class="selection-empty" style="padding:40px;text-align:center;">No stackup information available for this board.</div>';return}let e=t.filter(B=>["copper","dielectric","paste","silkscreen","soldermask"].includes(B.role)),s=S.topology.board?.stackup||{},r=B=>{if(B==null||B==="")return"None";let L=String(B);return H(L.includes(".")?L.split(".").pop():L)},a=(B,L=4)=>{let G=Number(B);return Number.isFinite(G)&&G>0?G.toFixed(L):"-"},n=(B,L=3)=>{let G=Number(B);return Number.isFinite(G)?G.toFixed(L):"-"},i=B=>{if(B==null||B==="")return"No";if(typeof B=="boolean")return B?"Yes":"No";let L=String(B).trim().toLowerCase(),G=L.includes(".")?L.split(".").pop():L;return["0","false","no","n","off","none"].includes(G)?"No":(["1","true","yes","y","on"].includes(G),"Yes")},o=B=>({copper:"Copper",dielectric:"Dielectric",paste:"Paste",silkscreen:"Silkscreen",soldermask:"Solder mask"})[B]||String(B||"Layer"),c=B=>B.role!=="dielectric"?"":B.type==="core"?"Core":B.type==="prepreg"||(B.material||"").toLowerCase().includes("prepreg")?"Prepreg":"Core",l=(B,L=4)=>{let G=Number(B.thickness_mm);return Number.isFinite(G)&&G>0?`${G.toFixed(L)} mm`:"Not specified"},d=B=>{let L=o(B.role),G=String(B.material||"").trim(),ee=G&&G.toLowerCase()!==String(B.role||"").toLowerCase();if(B.role==="dielectric"){let oe=[ee?G:"",a(B.epsilon_r,3)!=="-"?`\u03B5r ${a(B.epsilon_r,3)}`:"",a(B.loss_tangent,4)!=="-"?`tan \u03B4 ${a(B.loss_tangent,4)}`:""].filter(Boolean).join(" \xB7 ");return{primary:`${B.name} \xB7 ${c(B)}`,secondary:oe}}return{primary:[B.name,L,ee?G:""].filter(Boolean).join(" \xB7 "),secondary:""}},f=0,b=0,m=0,p=0;e.forEach(B=>{p+=B.thickness_mm||0,B.role==="copper"?B.name.toLowerCase().includes("gnd")||B.name.toLowerCase().includes("pwr")||B.name.toLowerCase().includes("plane")?b++:f++:B.role==="dielectric"&&m++});let u=S.scene.copperLayers||[],g=0,h=0,y=0,w=[...(S.scene.manifest?.barrels||[]).filter(B=>B.kind==="via"),...[...S.scene.features.values()].filter(B=>B.kind==="via")],v=hf(u,w);g=v.counts.thru,h=v.counts.blind,y=v.counts.buried;let x=v.spans,T=30,E=T,A=[],N=new Map(e.map((B,L)=>[B,L])),I=GS(e),R=(B,L)=>{let G=I.get(B.name);if(G!==void 0)return G;let ee=Number(B.stack_index);return Number.isFinite(ee)?ee:L+1e5},C=[...e].sort((B,L)=>{let G=R(B,N.get(B)||0),ee=R(L,N.get(L)||0);return G!==ee?G-ee:(L.z_mm||0)-(B.z_mm||0)});C.forEach(B=>{let L=12;B.role==="dielectric"?L=Math.max(160,Math.min(360,(B.thickness_mm||.1)*140)):B.role==="copper"?L=22:B.role==="soldermask"&&(L=14),A.push({...B,svgY:E,svgHeight:L}),E+=L});let _=800,P=130,O=240,F=P+O+16,D=F+84,$="";A.forEach(B=>{let L=B.color||"#7f7f7f";B.role==="copper"?L=B.color||"#f97316":B.role==="dielectric"?L="#a98d5c":B.role==="paste"?L="#cbd5e1":B.role==="soldermask"?L="#1b4332":B.role==="silkscreen"&&(L="#e2e8f0");let G=u.findIndex(Ag=>Ag.name===B.name),ee=d(B),oe=B.svgY+B.svgHeight/2,ue=!!ee.secondary&&B.svgHeight>=38,Ee=ue?oe-5:oe+3,Es=H(B.id),Mt=H(B.name),W=Number.isFinite(Number(B.thickness_mm))&&Number(B.thickness_mm)>0,pe=H(W?l(B):"\u2014"),ct=H([ee.primary,ee.secondary,`Thickness ${l(B)}`].filter(Boolean).join("; "));$+=`
      <g class="stackup-svg-layer" data-layer-id="${Es}" data-layer-name="${Mt}">
        <title>${ct}</title>
        <rect x="${P}" y="${B.svgY}" width="${O}" height="${B.svgHeight}" fill="${L}" opacity="0.85" rx="1"/>
        <text x="${P-8}" y="${B.svgY+B.svgHeight/2+3}" fill="var(--muted)" font-size="9px" text-anchor="end" font-weight="700">
          ${B.role==="copper"?G+1:""}
        </text>
        <path class="stackup-layer-dimension" d="M ${F+6} ${B.svgY+1} H ${F} V ${B.svgY+B.svgHeight-1} H ${F+6}" />
        <text class="stackup-layer-thickness" x="${F+10}" y="${oe+3}" fill="var(--muted)" font-size="8.5px" font-weight="650">
          ${pe}
        </text>
        <text class="stackup-layer-name" x="${D}" y="${Ee}" fill="var(--foreground)" font-size="9px" font-weight="650">
          ${H(ee.primary)}
        </text>
        ${ue?`<text class="stackup-layer-metadata" x="${D}" y="${oe+10}" fill="var(--muted)" font-size="8px">${H(ee.secondary)}</text>`:""}
      </g>
    `});let q="",Q=A.filter(B=>B.role==="copper");x.forEach((B,L)=>{let G=A.find(W=>W.name===B.startName),ee=A.find(W=>W.name===B.endName);if(!G||!ee)return;let oe=G.svgY,ue=ee.svgY+ee.svgHeight,Ee=P+(L+1)*O/(x.length+1),Es=B.type==="thru"?"Thru":B.type==="blind"?"Blind":"Buried",Mt=`var(--stackup-via-${B.type})`;q+=`
      <g class="stackup-svg-via" data-via-type="${B.type}">
        <title>${Es}: ${B.startName} \u2192 ${B.endName}</title>
        ${Q.map(W=>W.svgY>=G.svgY&&W.svgY<=ee.svgY?`<rect x="${Ee-5}" y="${W.svgY}" width="10" height="${W.svgHeight}" fill="${Mt}" rx="0.5" />`:"").join("")}
        <rect x="${Ee-2}" y="${oe}" width="4" height="${ue-oe}" fill="${Mt}" opacity="0.95" />
        <rect x="${Ee-.75}" y="${oe-1}" width="1.5" height="${ue-oe+2}" fill="var(--panel)" opacity="0.9" />
      </g>
    `});let te=`
    <svg class="stackup-visual-svg" viewBox="0 0 ${_} ${E+10}" width="${_}" height="${E+10}">
      <g class="stackup-svg-column-headings" aria-hidden="true">
        <text x="${F+10}" y="15">Thickness</text>
        <text x="${D}" y="15">Layer / material properties</text>
      </g>
      <g class="stackup-total-dimension" aria-label="Total board thickness ${p.toFixed(4)} millimetres">
        <path d="M 76 ${T} H 68 V ${E} H 76" />
        <text x="68" y="15">Total ${p.toFixed(4)} mm</text>
      </g>
      ${$}
      ${q}
    </svg>
    <div class="stackup-via-legend" aria-label="Via span legend">
      <span><i data-via-type="thru"></i>Thru</span>
      <span><i data-via-type="blind"></i>Blind</span>
      <span><i data-via-type="buried"></i>Buried</span>
    </div>
  `,X="";C.forEach(B=>{let L="silk";B.role==="copper"?L="copper":B.role==="dielectric"?L="dielectric":B.role==="paste"?L="paste":B.role==="soldermask"&&(L="mask");let G=c(B),ee=H(B.id),oe=H(B.name),ue=d(B);X+=`
      <tr data-layer-id="${ee}" data-layer-name="${oe}" tabindex="0" aria-label="${H(`${ue.primary}; thickness ${l(B)}`)}">
        <td><strong>${oe}</strong></td>
        <td><span class="stackup-badge ${L}">${B.role}</span></td>
        <td>${G||"-"}</td>
        <td>${H(B.material||"-")}</td>
        <td>${B.role==="dielectric"?a(B.epsilon_r,3):"-"}</td>
        <td>${B.role==="dielectric"?a(B.loss_tangent,4):"-"}</td>
        <td>${B.thickness_mm?B.thickness_mm.toFixed(4)+" mm":"-"}</td>
      </tr>
    `});let V="",ae=S.topology.board?.net_classes||[],Me=B=>{let L=n(B);return L==="-"?L:`${L} mm`};ae.length?ae.forEach(B=>{V+=`
        <tr>
          <td><strong>${B.name}</strong></td>
          <td>${Me(B.track_width)}</td>
          <td>${Me(B.clearance)}</td>
          <td>${Me(B.diff_pair_width)}</td>
          <td>${Me(B.diff_pair_gap)}</td>
          <td>${Number.isFinite(Number(B.via_diameter))?`${n(B.via_drill)}/${n(B.via_diameter)} mm`:"-"}</td>
        </tr>
      `}):V=`
      <tr>
        <td colspan="6" class="selection-empty" style="text-align: center;">No design rules or impedance classes defined.</td>
      </tr>
    `,Qe.innerHTML=`
    <div class="stackup-header">
      <div class="stackup-header-title">
        <h1>Layer Stackup</h1>
        <p>Board cross-section profile, layer properties & design rules</p>
      </div>
    </div>

    <div class="stackup-workspace-body">
      <div class="stackup-diagram-card">
        <span class="stackup-section-title">Cross-Section Profile</span>
        ${te}
      </div>
      <aside class="stackup-side-panel">
      <div class="stackup-summary-grid">
        <div class="stackup-summary-card">
          <label>Total Thickness</label>
          <span>${p.toFixed(4)} mm</span>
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
          <span>${h}</span>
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
                ${X}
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
                ${V}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      </aside>
    </div>
  `;let we=(B,L)=>{Qe.querySelectorAll(".stackup-svg-layer").forEach(G=>{let ee=G.dataset.layerId===B;G.classList.toggle("active",ee&&L)}),Qe.querySelectorAll(".stackup-table tbody tr[data-layer-id]").forEach(G=>{let ee=G.dataset.layerId===B;G.classList.toggle("active",ee&&L)})},qe=B=>{let L=Qe.querySelector(".stackup-diagram-card"),G=Qe.querySelector(`.stackup-svg-layer[data-layer-id="${CSS.escape(B)}"]`);if(!L||!G||L.scrollHeight<=L.clientHeight)return;let ee=L.getBoundingClientRect(),oe=G.getBoundingClientRect(),ue=L.scrollTop+oe.top-ee.top-(L.clientHeight-oe.height)/2,Ee=window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;L.scrollTo({top:Math.max(0,ue),behavior:Ee?"auto":"smooth"})},Ce=(B,{revealDiagram:L=!1}={})=>{B.forEach(G=>{let ee=()=>{let ue=G.dataset.layerId;we(ue,!0),L&&qe(ue)},oe=()=>we(null,!1);G.addEventListener("mouseenter",ee),G.addEventListener("mouseleave",oe),L&&(G.addEventListener("focus",ee),G.addEventListener("blur",oe))})};Ce(Qe.querySelectorAll(".stackup-svg-layer")),Ce(Qe.querySelectorAll(".stackup-table tbody tr[data-layer-id]"),{revealDiagram:!0})}function GS(t){let e=t.filter(a=>a.role==="dielectric");if(!(e.length===1&&e[0]?.name==="Board"))return new Map;let r=new Map;return["F.SilkS","F.Paste","F.Mask","F.Cu","Board","B.Cu","B.Mask","B.Paste","B.SilkS"].forEach((a,n)=>r.set(a,n)),r}function xg({observed:t,intersecting:e,active:s}){return t?!!e:!!s}function kg({shown:t,mounted:e,isCurrent:s}){return!!t&&!!e&&typeof s=="function"&&!s()}function Mg(){let t=null;return{begin(){return t?.abort(),t=new AbortController,t},owns(e){return e!==null&&e===t&&!e.signal.aborted},cancel(){t?.abort(),t=null}}}async function Sg(t,e,{owner:s,bundleUrl:r,loadBundle:a,now:n=()=>performance.now()}){let i=n(),o={},{signal:c}=e,l=()=>s.owns(e)&&t.isConnected;try{t.renderLoading();let d=n(),{bundle:f,topology:b,semanticGeometry:m,assetCache:p}=await a(r,o,c);if(o.bundle_group_total_ms=n()-d,!l())return;t.renderShell();let u=n(),g=await t.mountViewer({topology:b,semanticGeometry:m,readiness:f.readiness,assetCache:p,signal:c});if(!l()){g?.dispose?.();return}t.publishController(g),o.mount_and_first_frame_ms=n()-u,Object.assign(o,g?.performance||{}),o.reload_to_visible_ms=n()-i,t.emitReady({schema:"prism.semantic_viewer_performance.a0",milestone:"board-visible",readiness_stage:f.readiness?.stage||"semantic-ready",readiness_progress:f.readiness?.progress??100,timings:o})}catch(d){if(!l())return;t.renderError(d),t.emitError(d)}}function KS(){return`
    <style>
      ${rl}
      #app { grid-template-columns: minmax(0, 1fr) 376px; }
      #app.panel-collapsed { grid-template-columns: minmax(0, 1fr) 46px; }
      #app.workspace-stackup { grid-template-columns: minmax(0, 1fr); }
      #selection-card { display: none !important; }
      #scene-stats {
        position: absolute; top: 12px; right: 12px; z-index: 4; margin: 0; padding: 8px 10px;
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
        <canvas id="axis-gizmo" width="112" height="112" title="Click an axis to align the camera"></canvas>
        <dl id="scene-stats" hidden></dl>
        <div id="system-labels" hidden></div>
        <svg id="move-gizmo" hidden aria-hidden="true"></svg>
        <svg id="harness-overlay" hidden aria-hidden="true"></svg>
        <dl id="system-help" hidden aria-label="Keyboard shortcuts">
          <h2>Keyboard</h2>
          <dt><kbd>Home</kbd> <kbd>A</kbd></dt><dd>Frame every board</dd>
          <dt><kbd>Double-click</kbd></dt><dd>Select and frame</dd>
          <dt><kbd>X</kbd> <kbd>Y</kbd> <kbd>Z</kbd></dt><dd>Look along an axis (Shift: from the other side)</dd>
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
  `}async function VS(t,e=null,s="fetch",r=void 0){let a=performance.now(),n=await fetch(t,{cache:"default",signal:r});if(!n.ok)throw new Error(`Failed to load ${t}: ${n.status}`);let i=await n.json();return e&&(e[`${s}_fetch_parse_ms`]=performance.now()-a,e[`${s}_content_length`]=Number(n.headers.get("content-length")||0)),i}async function Eg(t,e,s){let r=new URL(t,document.baseURI).toString(),a=new URL(r).searchParams.get("viewer")||"",n=la.open(),i=await n.peekJson(r).catch(()=>null),o=!!i;i||(i=await VS(r,e,"bundle",s),ki(i)&&n.store(r,new TextEncoder().encode(JSON.stringify(i)))),e&&(e.bundle_from_cache=o);let c=ki(i)&&n.enabled?n:null;if(i.schema!==Zc)throw new Error(`Unsupported visualizer bundle schema: ${i.schema||"missing"}`);let l={analytic:!0,cache_key:i.cache_key||"",readiness:i.readiness,assets:i.assets||{}};return{bundle:i,topology:{},semanticGeometry:ll(l,r,i,a),assetCache:c}}var mi=class extends HTMLElement{static get observedAttributes(){return["bundle-url","workspace","mode","move-allowed","active"]}constructor(){super(),this.attachShadow({mode:"open"}),this.reloadOwner=Mg(),this.reloadQueued=!1,this.reloadSource=null;let e=Po();this.modes=Object.freeze({board:new hn(e),system:new pn(e)}),this.mounted=null,this.intersecting=!1,this.visibilityObserver=null}get activeMode(){return this.mounted??(this.systemMode?this.modes.system:this.modes.board)}detachModes(){this.modes.board.detach(),this.modes.system.detach(),this.mounted=null}connectedCallback(){this.#e(),this.queueReload()}disconnectedCallback(){this.visibilityObserver?.disconnect(),this.visibilityObserver=null,this.intersecting=!1,this.reloadOwner.cancel(),this.detachModes(),this.reloadSource=null}#e(){this.visibilityObserver||typeof IntersectionObserver!="function"||(this.visibilityObserver=new IntersectionObserver(e=>{let s=e[e.length-1];s&&(this.intersecting=s.isIntersecting,s.isIntersecting&&this.queueReload())}),this.visibilityObserver.observe(this))}get shown(){return xg({observed:!!this.visibilityObserver,intersecting:this.intersecting,active:this.getAttribute("active")==="true"})}attributeChangedCallback(e,s,r){if(!(!this.isConnected||s===r)){if(e==="workspace"){this.modes.board.setWorkspace(this.workspace);return}if(e==="move-allowed"){this.modes.system.setMoveAllowed(r==="true");return}if(e==="active"){r==="true"&&this.queueReload();return}this.queueReload()}}get workspace(){return this.getAttribute("workspace")==="stackup"?"stackup":"pcb"}get systemMode(){return this.getAttribute("mode")==="system"}queueReload(){let e=this.systemMode?"system":this.getAttribute("bundle-url");if(!e)return;let s=kg({shown:this.shown,mounted:this.mounted,isCurrent:()=>this.mounted?.attachedPort?.isCurrent?.()??!0});e===this.reloadSource&&!s||(this.reloadSource=e,!this.reloadQueued&&(this.reloadQueued=!0,queueMicrotask(()=>{this.reloadQueued=!1,this.isConnected&&this.reload()})))}async reload(){let e=this.getAttribute("bundle-url"),s=this.reloadOwner.begin();if(this.detachModes(),this.systemMode){await this.reloadSystem(s);return}if(!e){this.shadowRoot.innerHTML="<style>:host{display:block;height:100%;font:14px system-ui;color:#94a3b8}</style><div>Semantic bundle URL is missing.</div>";return}await Sg(this,s,{owner:this.reloadOwner,bundleUrl:e,loadBundle:Eg})}async reloadSystem(e){let{signal:s}=e,r=()=>this.reloadOwner.owns(e)&&this.isConnected;try{this.renderShell();let a=await rb({root:this.shadowRoot,loadBundle:(i,o)=>Eg(i,null,o),isActive:()=>this.getAttribute("active")==="true",onSelectionChange:i=>{s.aborted||this.emit("selectionchange",{selection:i})},onContextMenu:i=>{s.aborted||this.emit("contextmenu",i)},onViewStateChange:i=>{s.aborted||this.emitViewState(i)},onEmphasis:i=>{s.aborted||this.emit("emphasis",{results:i})},onMove:i=>{s.aborted||this.emit("move",i)},onHarness:i=>{if(s.aborted||!i)return;let{type:o,...c}=i;o==="select"?this.emit("harness-select",c):o==="drag"&&this.emit("harness-drag",c)}});if(!r()){a?.dispose?.();return}this.mounted=this.modes.system,this.mounted.attach(a,{moveAllowed:this.getAttribute("move-allowed")==="true"});let n=this.getViewState();n&&this.emitViewState(n),this.emitReady({schema:"prism.semantic_viewer_performance.a0",milestone:"system-mounted"})}catch(a){if(!r())return;this.renderError(a),this.emitError(a)}}emit(e,s){this.dispatchEvent(new CustomEvent(`prism-semantic-viewer:${e}`,{bubbles:!0,composed:!0,detail:s}))}renderLoading(){this.shadowRoot.innerHTML='<style>:host{display:block;height:100%;background:#020817;color:#e5e7eb;font:14px system-ui}</style><div style="display:grid;place-items:center;height:100%">Loading semantic visualizer...</div>'}renderShell(){this.shadowRoot.innerHTML=KS()}renderError(e){console.error(e),this.shadowRoot.innerHTML=`
      <style>
        :host{display:block;height:100%;background:#020817;color:#e5e7eb;font:14px system-ui}
        .error{height:100%;display:grid;place-items:center;padding:24px}
        pre{max-width:100%;white-space:pre-wrap;color:#fecaca;background:#111827;border:1px solid #374151;padding:16px}
      </style>
      <div class="error"><pre>${H(e?.stack||e?.message||String(e))}</pre></div>
    `}mountViewer({topology:e,semanticGeometry:s,readiness:r,assetCache:a=null,signal:n}){return Qp({root:this.shadowRoot,topology:e,semanticGeometry:s,readiness:r,workspaceScope:"3d",assetCache:a,isActive:()=>this.getAttribute("active")==="true",onSelectionChange:i=>{n.aborted||this.dispatchEvent(new CustomEvent("prism-semantic-viewer:selectionchange",{bubbles:!0,composed:!0,detail:{selection:i}}))},onContextMenu:i=>{n.aborted||this.dispatchEvent(new CustomEvent("prism-semantic-viewer:contextmenu",{bubbles:!0,composed:!0,detail:i}))},onViewStateChange:i=>{n.aborted||this.emitViewState(i)},onPerformanceEvent:i=>{n.aborted||(console.info("[prism-3d-perf]",i),this.dispatchEvent(new CustomEvent("prism-semantic-viewer:performance",{bubbles:!0,composed:!0,detail:i})))}})}publishController(e){this.mounted=this.modes.board,this.mounted.attach(e,{workspace:this.workspace});let s=this.getViewState();s&&this.emitViewState(s)}emitViewState(e){this.dispatchEvent(new CustomEvent("prism-semantic-viewer:viewstatechange",{bubbles:!0,composed:!0,detail:e}))}emitReady(e){console.info("[prism-3d-perf]",e),this.dispatchEvent(new CustomEvent("prism-semantic-viewer:ready",{bubbles:!0,composed:!0,detail:e}))}emitError(e){this.dispatchEvent(new CustomEvent("prism-semantic-viewer:error",{bubbles:!0,detail:{error:e}}))}};Lf(mi.prototype);function Tg(){customElements.get("prism-semantic-viewer")||customElements.define("prism-semantic-viewer",mi)}window.__PRISM_SEMANTIC_VIEWER_MANUAL_BOOT__=!0;Tg();
