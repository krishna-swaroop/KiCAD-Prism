function ma(t,e=()=>""){let s=new Map;for(let r of t){let n=`${e(r)}:${JSON.stringify(r.material)}`;s.has(n)||s.set(n,[]),s.get(n).push(r)}return[...s.values()].map(r=>{let a=r.reduce((g,u)=>g+u.position.length/3,0),n=r.reduce((g,u)=>g+u.indices.length,0),i=new Float32Array(a*3),o=new Float32Array(a*3),c=new Uint32Array(a),l=new Uint32Array(a),d=new Uint32Array(n),f=0,p=0,y=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let g of r){let u=g.position.length/3;i.set(g.position,f*3),o.set(g.normal,f*3),c.set(g.netId,f),l.set(g.objectFeatureId,f);for(let b=0;b<g.indices.length;b+=1)d[p+b]=Number(g.indices[b])+f;g.bounds&&(y[0]=Math.min(y[0],g.bounds[0]),y[1]=Math.min(y[1],g.bounds[1]),y[2]=Math.min(y[2],g.bounds[2]),y[3]=Math.max(y[3],g.bounds[3]),y[4]=Math.max(y[4],g.bounds[4]),y[5]=Math.max(y[5],g.bounds[5])),f+=u,p+=g.indices.length}return{position:i,normal:o,netId:c,objectFeatureId:l,indices:d,material:r[0].material,groupKey:e(r[0]),bounds:Number.isFinite(y[0])?y:null}})}function Bs(t){return!t||t.length!==6?null:[t[0]/1e3,-t[4]/1e3,t[2]/1e3,t[3]/1e3,-t[1]/1e3,t[5]/1e3]}function cr(t){let e=t?.min||[0,0,0],s=t?.max||[.08,.0016,.05];return[e[0],-s[2],e[1],s[0],-e[2],s[1]]}function Os(t){let e=t.filter(s=>Array.isArray(s)&&s.length===6);return e.length?e.reduce((s,r)=>[Math.min(s[0],r[0]),Math.min(s[1],r[1]),Math.min(s[2],r[2]),Math.max(s[3],r[3]),Math.max(s[4],r[4]),Math.max(s[5],r[5])],[...e[0]]):null}function kl(t){let e=t.replace("#","");return[0,2,4].map(s=>parseInt(e.slice(s,s+2),16)/255)}var xm="#c83434",Mm="#4d7fc4",ga=["#7fc87f","#ce7d2c","#4fcbcb","#db628b","#a7a5c6","#28ccd9","#e8b2a7","#f2eda1","#8dcb81","#ed7c33","#5bc3eb","#f76f8e","#a7a5c6","#28ccd9","#e8b2a7","#f2eda1","#ed7c33","#5bc3eb","#f76f8e","#a7a5c6","#28ccd9","#e8b2a7","#f2eda1","#ed7c33","#5bc3eb","#f76f8e","#a7a5c6","#28ccd9","#e8b2a7","#f2eda1"];function Di(t,e=0){if(t==="F.Cu")return xm;if(t==="B.Cu")return Mm;let s=/^In(\d+)\.Cu$/.exec(String(t||""))?.[1],r=s?Number(s)-1:e;return ga[(r%ga.length+ga.length)%ga.length]}function Sl(t,e){if(typeof t?.color=="string"&&/^#[0-9a-fA-F]{6}$/.test(t.color))return[...kl(t.color),1];let s=String(t?.name||""),r=Math.max(0,e.findIndex(a=>a.name===s)-1);return[...kl(Di(s,r)),1]}var or=Object.freeze({gold:[.83,.69,.37,1],silver:[.74,.75,.77,1],copper:[.76,.47,.28,1]});function El(t){let e=String(t||"").toLowerCase();return/hasl|hal\b|tin|silver|lead/.test(e)?or.silver:/osp|bare|none/.test(e)?or.copper:or.gold}function Al(t,e){let s=String(t?.name||"");return!!s&&(s===e[0]?.name||s===e[e.length-1]?.name)}var Il="prism.viewer_3d.analytic.a0",zi={"F.SilkS":"#f2f2f2","B.SilkS":"#dddddd","F.Mask":"#316d4f","B.Mask":"#275840","F.Paste":"#c5cbd3","B.Paste":"#aeb7c2"},km="#2f6b4f",Sm={green:"#316d4f",red:"#a5272a",blue:"#1f4f8a",yellow:"#c9a227",white:"#e6e6e6",black:"#1a1a1a",purple:"#5b2d7a"},Em={conductor:"copper",dielectric:"dielectric",solder_mask:"soldermask",silkscreen:"silkscreen",paste:"paste"},Am={copper:"copper",dielectric:"FR4",soldermask:"soldermask",silkscreen:"ink",paste:"paste"};function Tm(t,e){let s=String(t?.maskColors?.[e]||"").trim();return/^#[0-9a-f]{6}$/i.test(s)?s:Sm[s.toLowerCase()]||(e==="back"?zi["B.Mask"]:zi["F.Mask"])}function Im(t,e=null){let s=[...t?.stack?.slices||[]].sort((c,l)=>c.order-l.order),r=c=>Number(c.thickness_nm||0)/1e6,n=s.reduce((c,l)=>c+r(l),0)/2,i=0,o=[];for(let c of s){let l=Em[c.role],d=r(c),f=n-d/2;if(n-=d,!l)continue;let p=String(c.kicad_layer||c.key),y=zi[p];l==="copper"&&(y=Di(p,p==="F.Cu"||p==="B.Cu"?0:i++)),l==="soldermask"&&(y=Tm(e,c.side==="back"?"back":"front")),l==="dielectric"&&(y=c.color||km),o.push({id:o.length+1,uid:`layer_${c.key}`,name:p,role:l,z_mm:+f.toFixed(6)||0,thickness_mm:+d.toFixed(6),material:c.material_name||Am[l],color:y||"#8a8a8a",visibility_group:l==="dielectric"?"board":l,stack_index:c.order,side:c.side||null,sliceKey:c.key})}return o}function _m(t){let e=t?.chunks||[],s=e.filter(a=>String(a.slice_key||"").startsWith("dielectric")),r=null;for(let a of s.length?s:e){let n=a.bounds;if(!n)continue;let i=[n.min_x_nm,n.min_y_nm,n.max_x_nm,n.max_y_nm].map(o=>Number(o)/1e6);r=r?[Math.min(r[0],i[0]),Math.min(r[1],i[1]),Math.max(r[2],i[2]),Math.max(r[3],i[3])]:i}return r}var Rm=1,_l=1073741824;function Nm(t,e){let s=t?.body_bounds,r=t?.affine;if(!s||!r)return null;let[a,n,i,o]=[1/0,1/0,-1/0,-1/0];for(let[p,y]of[[s.min_x_nm,s.min_y_nm],[s.max_x_nm,s.min_y_nm],[s.min_x_nm,s.max_y_nm],[s.max_x_nm,s.max_y_nm]]){let g=(r.m11*p+r.m12*y+Number(r.tx_nm))/1e6,u=(r.m21*p+r.m22*y+Number(r.ty_nm))/1e6;[a,n,i,o]=[Math.min(a,g),Math.min(n,u),Math.max(i,g),Math.max(o,u)]}let c=t.body_height_nm?Number(t.body_height_nm)/1e6:1,l=e/2,[d,f]=t.side==="back"?[-l-c,-l]:[l,l+c];return[a,n,d,i,o,f]}function Rl(t,e=null){let s=Im(t,e),r=[{id:0,uid:"",name:"",netClass:""}];for(let c of t?.nets||[])c?.name&&r.push({id:r.length,uid:String(c.key||c.name),name:String(c.name),netClass:String(c.net_class||""),aliases:[]});let a=Number(t?.stack?.board_thickness_nm||0)/1e6,n=(t?.components||[]).map((c,l)=>({id:l+1,featureId:Rm+l,uid:String(c.source_uid||""),designator:String(c.refdes||""),footprint:String(c.footprint||""),side:c.side||null,nodeIndex:null,meshNames:[],boundsMm:Nm(c,a)})),i=_m(t);return{schema:"prism.analytic_scene.a0",bbox:i?{min:[i[0]/1e3,-a/2e3,i[1]/1e3],max:[i[2]/1e3,a/2e3,i[3]/1e3]}:null,componentsZOffsetMm:-a/2,layers:s,copperLayerIds:s.filter(c=>c.role==="copper").map(c=>c.id),nets:r,objectFeatures:[],components:n,tiles:[],barrels:[]}}var Ui={green:[.06,.16,.11,.83],red:[.52,.05,.05,.83],blue:[.05,.12,.42,.83],black:[.05,.05,.05,.85],white:[.9,.9,.9,.83],purple:[.3,.1,.4,.83],yellow:[.7,.62,.1,.83]},Cm=[.62,.63,.65,1],Bm=[.9,.9,.88,1],Om=t=>{let e=t/255;return e<=.04045?e/12.92:((e+.055)/1.055)**2.4};function Tl(t){let e=String(t||"").trim().toLowerCase(),s=/^#([0-9a-f]{6})([0-9a-f]{2})?$/.exec(e);if(s){let r=[0,2,4].map(n=>parseInt(s[1].slice(n,n+2),16)),a=s[2]?parseInt(s[2],16)/255:Ui.green[3];return[...r.map(n=>+Om(n).toFixed(4)),+a.toFixed(4)]}return[...Ui[e]||Ui.green]}function Nl(t){let e=t?.maskColors?.front||"";return{soldermask:{front:Tl(e),back:Tl(t?.maskColors?.back||e)},paste:[...Cm],silkscreen:[...Bm]}}var Cl=`:host,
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
`;var Fm={"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"};function H(t){return String(t??"").replace(/[&<>"']/g,e=>Fm[e])}var Lm=/\/api\/projects\/([^/]+)\/webgpu-3d\/assets\/([^/]+)\/([^/]+)\/(.+)$/,jm="prism-bundle-cache-a0";var lr="manifest.json",Dm="prism.bundle_cache_manifest.a0",Um="prism-asset-cache",zm=600*1e3,Fl=720*60*60*1e3,Ll=2*1024*1024*1024;function Gi(t){let e;try{e=new URL(t,"http://cache.invalid/")}catch{return null}let s=Lm.exec(e.pathname);if(!s)return null;let[,r,a,n,i]=s.map(decodeURIComponent);if(i.split("/").some(c=>!c||c==="."||c===".."))return null;let o=e.searchParams.get("viewer")||"";return`${r}/${a}/${n}/${i}${o?`?viewer=${o}`:""}`}function ya(t){return`a_${encodeURIComponent(t)}`}function Bl(t){if(!t.startsWith("a_"))return null;try{return decodeURIComponent(t.slice(2))}catch{return null}}function Gm(t,e,{maxAgeMs:s=Fl,maxBytes:r=Ll}={}){let a=new Set,n=[];for(let[o,c]of Object.entries(t))e-Number(c.lastUsed||0)<=s?n.push([o,c]):a.add(o);n.sort((o,c)=>Number(c[1].lastUsed)-Number(o[1].lastUsed));let i=0;for(let[o,c]of n)i+=Number(c.bytes||0),i>r&&a.add(o);return[...a]}function Ol(t,e,s){let r=Number(t?.[e]||0);return r>0&&Number(s?.lastUsed||0)<=r}function Pl(t={},e={},s={}){let r={};for(let[a,n]of Object.entries(e))Ol(s,a,n)||(r[a]=n);for(let[a,n]of Object.entries(t))Ol(s,a,n)||Number(n?.lastUsed||0)>=Number(r[a]?.lastUsed||0)&&(r[a]=n);return r}function Km(t,e,s,r=zm){return t.filter(a=>!e.has(a.name)&&!(s-Number(a.lastModified||0)<=r)).map(a=>a.name)}var va=class t{static open(e={}){return t.shared||(t.shared=new t(e)),t.shared}constructor({maxAgeMs:e=Fl,maxBytes:s=Ll}={}){this.maxAgeMs=e,this.maxBytes=s,this.stats={hits:0,misses:0,bypassed:0,cachedBytes:0,networkBytes:0,writeErrors:0},this.removed={},this.ready=this.init(),this.flushTimer=null}async init(){try{let e=globalThis.navigator?.storage;if(!e?.getDirectory)return null;let r=await(await e.getDirectory()).getDirectoryHandle(jm,{create:!0});if(typeof(await r.getFileHandle(lr,{create:!0})).createWritable!="function")return null;this.directory=r,this.entries=await this.#r();let n=()=>void this.prune().catch(()=>{});return typeof globalThis.requestIdleCallback=="function"?globalThis.requestIdleCallback(n,{timeout:5e3}):setTimeout(n,4e3),globalThis.addEventListener?.("pagehide",()=>void this.flush()),r}catch{return null}}get enabled(){return!!this.directory}async fetchBytes(e,{store:s=!0,signal:r}={}){let a=Gi(e);if(await this.ready,a&&this.directory){let c=await this.read(a);if(c)return this.stats.hits+=1,this.stats.cachedBytes+=c.byteLength,c;this.stats.misses+=1}else this.stats.bypassed+=1;let n=await fetch(e,{cache:"default",signal:r});if(!n.ok)throw new Error(`Failed to load ${e}: ${n.status}`);let i=await n.arrayBuffer(),o=Number(n.headers.get("content-length")||0);return this.stats.networkBytes+=i.byteLength,s&&a&&this.directory&&(!o||o===i.byteLength)&&this.write(a,i),i}async fetchJson(e,s={}){let r=await this.fetchBytes(e,s);return JSON.parse(new TextDecoder().decode(r))}async peekJson(e){let s=Gi(e);if(await this.ready,!s||!this.directory)return null;let r=await this.read(s);return r?(this.stats.hits+=1,this.stats.cachedBytes+=r.byteLength,JSON.parse(new TextDecoder().decode(r))):null}async store(e,s){let r=Gi(e);await this.ready,r&&this.directory&&await this.write(r,s)}async read(e){let s=this.entries[e];if(!s)return null;try{let r=await(await this.directory.getFileHandle(ya(e))).getFile();return r.size!==s.bytes?null:(s.lastUsed=Date.now(),this.scheduleFlush(),await r.arrayBuffer())}catch{return delete this.entries[e],null}}async write(e,s){let r=s instanceof ArrayBuffer?s.slice(0):s.buffer.slice(s.byteOffset,s.byteOffset+s.byteLength);try{let n=await(await this.directory.getFileHandle(ya(e),{create:!0})).createWritable();await n.write(r),await n.close(),this.entries[e]={bytes:r.byteLength,lastUsed:Date.now()},this.scheduleFlush()}catch{this.stats.writeErrors+=1}}adopt(e,s){this.directory&&(this.entries[e]={bytes:s,lastUsed:Date.now()},this.scheduleFlush())}async prune(e=Date.now()){if(!this.directory)return[];let s=[];try{await this.#e(async()=>{this.entries=Pl(this.entries,await this.#r(),this.removed),s=Gm(this.entries,e,{maxAgeMs:this.maxAgeMs,maxBytes:this.maxBytes});for(let i of s)delete this.entries[i],this.removed[i]=e,await this.directory.removeEntry(ya(i)).catch(()=>{});let r=new Set(Object.keys(this.entries).map(ya)),a=[];for await(let i of this.directory.keys()){if(i===lr||r.has(i))continue;let o=await this.directory.getFileHandle(i).then(c=>c.getFile()).catch(()=>null);a.push({name:i,lastModified:o?.lastModified||0})}let n=Km(a,r,e);for(let i of n){let o=Bl(i);o&&(this.removed[o]=e),await this.directory.removeEntry(i).catch(()=>{})}(s.length||n.length)&&await this.#a(this.entries)})}catch{this.stats.writeErrors+=1}return s}async clear(){if(await this.ready,!this.directory)return;let e=Date.now(),s=Object.keys(this.entries||{});this.entries={};try{await this.#e(async()=>{for(let r of[...s,...Object.keys(await this.#r())])this.removed[r]=e;for await(let r of this.directory.keys()){if(r===lr)continue;let a=Bl(r);a&&(this.removed[a]=e),await this.directory.removeEntry(r).catch(()=>{})}await this.#a({})})}catch{this.stats.writeErrors+=1}}summary(){let e=Object.values(this.entries||{});return{enabled:this.enabled,files:e.length,bytes:e.reduce((s,r)=>s+Number(r.bytes||0),0),...this.stats}}scheduleFlush(){this.flushTimer||(this.flushTimer=setTimeout(()=>{this.flushTimer=null,this.flush()},1e3))}#e(e){let s=globalThis.navigator?.locks;return typeof s?.request!="function"?e():s.request(Um,e)}async#r(){try{let s=await(await(await this.directory.getFileHandle(lr,{create:!0})).getFile()).text();return s?JSON.parse(s).entries||{}:{}}catch{return{}}}async#a(e){let r=await(await this.directory.getFileHandle(lr,{create:!0})).createWritable();await r.write(JSON.stringify({schema:Dm,entries:e})),await r.close()}async flush(){if(this.directory)try{await this.#e(async()=>{this.entries=Pl(this.entries,await this.#r(),this.removed),await this.#a(this.entries)})}catch{this.stats.writeErrors+=1}}};function Vm(t,e){if(!e)return t;let s=new URL(t);return s.searchParams.set("viewer",e),s.toString()}function jl(t,e,s,r){let a=new URL(s.asset_base||"./",e),n=structuredClone(t||{}),i=o=>!o||typeof o!="string"?o:Vm(new URL(o,a).toString(),r);for(let o of["assets","semantic_gltf","schematic_world","schematic_vector","schematic_scene","bom"]){let c=n[o];if(!(!c||typeof c!="object"))for(let[l,d]of Object.entries(c))c[l]=i(d)}return n}function Ki(t){return(t?.readiness?.stage||"semantic-ready")==="semantic-ready"&&(t?.readiness?.progress??100)>=100}var fe=(t,e,s)=>Math.max(e,Math.min(s,t)),xa=(t,e,s)=>t+(e-t)*s;function Ae(t,e){return[t[0]+e[0],t[1]+e[1],t[2]+e[2]]}function Ma(t,e){return[t[0]-e[0],t[1]-e[1],t[2]-e[2]]}function he(t,e){return[t[0]*e,t[1]*e,t[2]*e]}function Hm(t){return Math.hypot(t[0],t[1],t[2])}function rt(t){let e=Hm(t)||1;return he(t,1/e)}function Ze(t,e){return[t[1]*e[2]-t[2]*e[1],t[2]*e[0]-t[0]*e[2],t[0]*e[1]-t[1]*e[0]]}function He(t,e){return t[0]*e[0]+t[1]*e[1]+t[2]*e[2]}function Dl(t,e){let s=e/2,r=Math.sin(s),a=rt(t);return[a[0]*r,a[1]*r,a[2]*r,Math.cos(s)]}function wa(t,e){return[t[3]*e[0]+t[0]*e[3]+t[1]*e[2]-t[2]*e[1],t[3]*e[1]-t[0]*e[2]+t[1]*e[3]+t[2]*e[0],t[3]*e[2]+t[0]*e[1]-t[1]*e[0]+t[2]*e[3],t[3]*e[3]-t[0]*e[0]-t[1]*e[1]-t[2]*e[2]]}function Vi(t,e){let s=[e[0],e[1],e[2],0],r=[-t[0],-t[1],-t[2],t[3]];return wa(wa(t,s),r).slice(0,3)}function Ft(t,e){let s=new Float32Array(16);for(let r=0;r<4;r+=1)for(let a=0;a<4;a+=1)s[r*4+a]=t[a]*e[r*4]+t[4+a]*e[r*4+1]+t[8+a]*e[r*4+2]+t[12+a]*e[r*4+3];return s}function ka(t,e,s){let r=rt(Ma(t,e)),a=rt(Ze(s,r)),n=Ze(r,a);return new Float32Array([a[0],n[0],r[0],0,a[1],n[1],r[1],0,a[2],n[2],r[2],0,-He(a,t),-He(n,t),-He(r,t),1])}function Ul(t,e,s,r){let a=1/Math.tan(t/2);return new Float32Array([a/e,0,0,0,0,a,0,0,0,0,s/(r-s),-1,0,0,s*r/(r-s),0])}function Sa(t,e,s,r){return new Float32Array([2/t,0,0,0,0,2/e,0,0,0,0,1/(r-s),0,0,0,1,1])}function Hi(t){return[(t[0]+t[3])/2,(t[1]+t[4])/2,(t[2]+t[5])/2]}function Lt(t){return Math.max(.001,Math.hypot(t[3]-t[0],t[4]-t[1],t[5]-t[2])/2)}var ur=.65,qm=.2,Wm=2;function Ea(t){let e=Number(t);return!Number.isFinite(e)||e<=0?ur:fe(e,qm,Wm)}var dr=class{constructor(e){let s=Hi(e),r=Lt(e);this.focus=[...s],this.targetFocus=[...s],this.azimuth=-.62,this.targetAzimuth=this.azimuth,this.polar=.72,this.targetPolar=this.polar,this.distance=r*2.8,this.targetDistance=this.distance,this.fov=Math.PI/4,this.orthoScale=2*this.distance*Math.tan(this.fov/2),this.targetOrthoScale=this.orthoScale,this.sceneRadius=r,this.orthographic=!1,this.navigationSensitivity=ur,this._orbitPivot=null}setNavigationSensitivity(e){return this.navigationSensitivity=Ea(e),this.navigationSensitivity}update(e){let s=1-Math.exp(-e*14);this.focus=this.focus.map((r,a)=>xa(r,this.targetFocus[a],s)),this.azimuth=Kl(this.azimuth,this.targetAzimuth,s),this.polar=Kl(this.polar,this.targetPolar,s),this.distance=xa(this.distance,this.targetDistance,s),this.orthoScale=xa(this.orthoScale,this.targetOrthoScale,s),this.settled()&&this.snap()}settled(){let e=Math.max(this.distance,1e-9),s=(r,a,n)=>Math.abs(r-a)<=n;return this.focus.every((r,a)=>s(r,this.targetFocus[a],1e-5*e))&&Math.abs(Math.atan2(Math.sin(this.targetAzimuth-this.azimuth),Math.cos(this.targetAzimuth-this.azimuth)))<=1e-5&&Math.abs(Math.atan2(Math.sin(this.targetPolar-this.polar),Math.cos(this.targetPolar-this.polar)))<=1e-5&&s(this.distance,this.targetDistance,1e-5*e)&&s(this.orthoScale,this.targetOrthoScale,1e-5*Math.max(this.orthoScale,1e-9))}snap(){this.focus=[...this.targetFocus],this.azimuth=this.targetAzimuth,this.polar=this.targetPolar,this.distance=this.targetDistance,this.orthoScale=this.targetOrthoScale}basis(){return zl(this.azimuth,this.polar)}targetBasis(){return zl(this.targetAzimuth,this.targetPolar)}matrix(e,s,r=!1,a=1){let n=Math.max(.01,e/Math.max(1,s)),i=!!(r||this.orthographic),{up:o,back:c}=this.basis(),l=i?Math.max(this.distance,this.sceneRadius*4):this.distance,d=Ae(this.focus,he(c,l)),f=ka(d,this.focus,o),p=Math.max(this.sceneRadius*5e-5,Math.min(this.distance*.05,Math.max(this.distance*.01,this.distance-this.sceneRadius*3.5))),y=i?Sa(this.orthoScale*a*n,this.orthoScale*a,-this.sceneRadius*40,this.sceneRadius*40):Ul(this.fov,n,p,this.distance+this.sceneRadius*4.5);return Ft(y,f)}setOrthographic(e){let s=!!e;if(this.orthographic===s)return;let r=Math.tan(this.fov/2);s?(this.targetOrthoScale=fe(2*this.targetDistance*r,this.sceneRadius*.004,this.sceneRadius*24),this.orthoScale=this.targetOrthoScale):(this.targetDistance=fe(this.targetOrthoScale/(2*r),this.sceneRadius*.004,this.sceneRadius*48),this.distance=this.targetDistance),this.orthographic=s,this._orbitPivot=null}screenRay(e,s,r,a,n=!1){let i=Math.max(.01,r/Math.max(1,a)),o=!!(n||this.orthographic),{right:c,up:l,back:d}=this.targetBasis();if(o){let g=this.targetOrthoScale*.5,u=Math.max(this.targetDistance,this.sceneRadius*4);return{origin:Ae(Ae(this.targetFocus,Ae(he(c,e*g*i),he(l,s*g))),he(d,u)),direction:he(d,-1)}}let f=Math.tan(this.fov/2),p=Ae(this.targetFocus,he(d,this.targetDistance)),y=rt(Ae(Ae(he(c,e*f*i),he(l,s*f)),he(d,-1)));return{origin:p,direction:y}}planePoint(e,s,r,a,n=!1,i=null,o=null){let c=!!(n||this.orthographic),l=i??this.targetFocus[2],{origin:d,direction:f}=this.screenRay(e,s,r,a,c);if(Math.abs(f[2])>.08){let b=(l-d[2])/f[2],h=Math.max(this.targetDistance*4,this.sceneRadius*8);if(b>0&&b<h){let m=Ae(d,he(f,b));if(!o||m[0]>=o[0]&&m[0]<=o[3]&&m[1]>=o[1]&&m[1]<=o[4])return m}}if(o)return null;let p=Math.max(.01,r/Math.max(1,a)),{right:y,up:g}=this.targetBasis(),u=c?this.targetOrthoScale*.5:this.targetDistance*Math.tan(this.fov/2);return Ae(this.targetFocus,Ae(he(y,e*u*p),he(g,s*u)))}beginOrbitPivot(e,s,r,a,n=!1,i=null){if(this._orbitPivot=null,!i)return null;let o=this.sceneRadius*.35,c=[i[0]-o,i[1]-o,i[2]-o,i[3]+o,i[4]+o,i[5]+o],l=(i[2]+i[5])*.5,d=this.planePoint(e,s,r,a,n,l,c);if(!d)return null;let{right:f,up:p,back:y}=this.targetBasis(),g=Ma(this.targetFocus,d);return this._orbitPivot={point:d,local:[He(g,f),He(g,p),He(g,y)]},d}clearOrbitPivot(){this._orbitPivot=null}targetMatrix(e,s,r=!1,a=0){let n=(l,d)=>d+(d-l)*a,i=[this.focus,this.azimuth,this.polar,this.distance,this.orthoScale];this.focus=this.focus.map((l,d)=>n(l,this.targetFocus[d]));let o=(l,d)=>d+Math.atan2(Math.sin(d-l),Math.cos(d-l))*a;this.azimuth=o(this.azimuth,this.targetAzimuth),this.polar=o(this.polar,this.targetPolar),this.distance=Math.max(this.sceneRadius*.001,n(this.distance,this.targetDistance)),this.orthoScale=Math.max(this.sceneRadius*.001,n(this.orthoScale,this.targetOrthoScale));let c=this.matrix(e,s,r);return[this.focus,this.azimuth,this.polar,this.distance,this.orthoScale]=i,c}moving(){let e=(s,r)=>Math.abs(s-r)<=Math.max(1e-9,Math.abs(r)*1e-4);return!(this.focus.every((s,r)=>e(s,this.targetFocus[r]))&&e(this.azimuth,this.targetAzimuth)&&e(this.polar,this.targetPolar)&&e(this.distance,this.targetDistance)&&e(this.orthoScale,this.targetOrthoScale))}orbit(e,s){let r=Math.sin(this.targetPolar)<0?-1:1,a=.006*this.navigationSensitivity;if(this.targetAzimuth-=r*e*a,this.targetPolar=Gl(this.targetPolar-s*a),this._orbitPivot){let{right:n,up:i,back:o}=this.targetBasis(),[c,l,d]=this._orbitPivot.local;this.targetFocus=Ae(this._orbitPivot.point,Ae(Ae(he(n,c),he(i,l)),he(o,d)))}}isBelow(){return Math.cos(this.targetPolar)<0}pan(e,s,r,a=!1){this._orbitPivot=null;let n=!!(a||this.orthographic),{right:i,up:o}=this.targetBasis(),c=(n?this.targetOrthoScale/Math.max(1,r):2*this.targetDistance*Math.tan(this.fov/2)/Math.max(1,r))*this.navigationSensitivity,l=Ae(he(i,-e*c),he(o,s*c));this.targetFocus=Ae(this.targetFocus,l)}dolly(e,s=!1){this._orbitPivot=null;let r=!!(s||this.orthographic),a=Math.exp(e*.0028),n=Math.tan(this.fov/2);r?(this.targetOrthoScale=fe(this.targetOrthoScale*a,this.sceneRadius*.004,this.sceneRadius*24),this.targetDistance=fe(this.targetOrthoScale/(2*n),this.sceneRadius*.004,this.sceneRadius*48)):(this.targetDistance=fe(this.targetDistance*a,this.sceneRadius*.004,this.sceneRadius*48),this.targetOrthoScale=fe(2*this.targetDistance*n,this.sceneRadius*.004,this.sceneRadius*24))}dollyAt(e,s,r,a,n,i=!1,o=null){let c=!!(i||this.orthographic),l=c?this.targetOrthoScale:this.targetDistance,d=this.planePoint(s,r,a,n,c,o);this.dolly(e,c);let f=c?this.targetOrthoScale:this.targetDistance;if(!d||!(l>1e-12)||f===l)return;let p=f/l;this.targetFocus=Ae(d,he(Ma(this.targetFocus,d),p))}frame(e){if(!e)return;this._orbitPivot=null;let s=Lt(e);this.targetFocus=Hi(e),this.targetDistance=Math.max(s*2.8,this.sceneRadius*.02),this.targetOrthoScale=Math.max(2*this.targetDistance*Math.tan(this.fov/2),this.sceneRadius*.02)}setFocus(e){this._orbitPivot=null,this.targetFocus=[...e]}isAlignedWith(e,s=!1,r=.04){let{back:a}=this.targetBasis(),n=s?-1:1;return He(a,e==="x"?[n,0,0]:e==="y"?[0,n,0]:[0,0,n])>=1-r}setAxis(e,s=!1){this._orbitPivot=null,e==="z"?(this.targetAzimuth=0,this.targetPolar=s?Math.PI:0):e==="x"?(this.targetAzimuth=s?-Math.PI/2:Math.PI/2,this.targetPolar=Math.PI/2):(this.targetAzimuth=s?0:Math.PI,this.targetPolar=Math.PI/2)}rotateZ(e=1){this._orbitPivot=null,this.targetAzimuth+=e*Math.PI/2}flip(){this._orbitPivot=null,this.targetPolar=Gl(Math.PI-this.targetPolar)}};function zl(t,e){let s=Math.sin(e),r=Math.cos(e),a=rt([s*Math.sin(t),-s*Math.cos(t),r]),n=rt([Math.cos(t),Math.sin(t),0]),i=rt(Ze(a,n));return{right:n,up:i,back:a}}function Gl(t){return Math.atan2(Math.sin(t),Math.cos(t))}function Kl(t,e,s){let r=Math.atan2(Math.sin(e-t),Math.cos(e-t));return t+r*s}var Aa=class t{static async create(e,s,r={}){let a=await fetch(s,{cache:"default"});if(!a.ok)throw new Error(`Failed to load BoM ${s}: ${a.status}`);let n=await a.json();if(n.schema!=="prism.bom_a0")throw new Error(`Unsupported BoM schema: ${n.schema||"missing"}`);let i=new t(e,n,r);return i.render(),i}constructor(e,s,r){this.container=e,this.payload=s,this.callbacks=r,this.query="",this.selectedRowId="",this.selectedReference="",this.rowsById=new Map((s.rows||[]).map(a=>[a.id,a])),this.componentIndex=new Map(Object.entries(s.componentIndex||{}))}setSelectionByReference(e,s={}){let r=this.componentIndex.get(e);r&&(this.selectedReference=e,this.selectedRowId=r.rowId,this.renderContent(),s.scroll&&this.container.querySelector(`[data-row-id="${Ym(r.rowId)}"]`)?.scrollIntoView({block:"center",behavior:"smooth"}))}clearSelection(){this.selectedReference="",this.selectedRowId="",this.renderContent()}render(){let e=this.filteredRows();this.container.innerHTML=`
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
            `).join("")}</td>`:!n&&$m(a)?'<td><span class="bom-missing">Missing</span></td>':`<td title="${H(n)}">${H(n)}</td>`}).join("")}
      </tr>
    `}detailHtml(e){let s=Xm(e,this.payload.displayColumns||[],this.payload.extraColumns||[]);return`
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
    `}bind(){let e=this.container.querySelector("#bom-search");e?.addEventListener("input",()=>{this.query=e.value,this.renderContent()}),this.bindContent(this.container)}bindContent(e){e.querySelectorAll("[data-row-id]").forEach(s=>{s.addEventListener("click",r=>{r.target.closest("[data-reference]")||(this.selectedRowId=s.dataset.rowId,this.selectedReference="",this.renderContent())})}),e.querySelectorAll("[data-reference]").forEach(s=>{s.addEventListener("click",r=>{r.stopPropagation();let a=s.dataset.reference;this.setSelectionByReference(a),this.callbacks.onSelectReference?.(a)})})}};function Xm(t,e,s){let r=[],a=new Set(["Reference","Qty"].map(qi));for(let i of e){if(i==="Reference"||i==="Qty")continue;let o=t.fields?.[i]||"";o&&(r.push([i,o]),a.add(qi(i)))}let n=t.canonicalFields||{};for(let i of s){let o=n[i]||"";if(!o)continue;let c=qi(i);a.has(c)||(a.add(c),r.push([i,o]))}return r}function qi(t){return String(t||"").toLowerCase().replace(/[\s_\-()[\]/]+/g,"")}function $m(t){return["Manufacturer Part Number","Vendor Part Number","Datasheet","Footprint","Value"].includes(t)}function Ym(t){return String(t).replace(/["\\]/g,"\\$&")}function Vl(t,e=new Map){let s=new Map;for(let a of t||[]){let n=String(a?.designator||"");if(!n)continue;let i=s.get(n)||{reference:n,featureIds:new Set,modelCount:0},o=Number(a?.featureId)||0;o>0&&i.featureIds.add(o),s.set(n,i)}for(let[a,n]of e||[]){let i=s.get(String(a));i&&(i.modelCount=Math.max(i.modelCount,Number(n)||0))}let r=new Map;for(let[a,n]of s)r.set(a,{reference:a,featureIds:[...n.featureIds].sort((i,o)=>i-o),ambiguous:n.featureIds.size>1||n.modelCount>1});return r}function Wi(t,e){let s=[...new Set((Array.isArray(t)?t:[]).map(c=>String(c||"")).filter(Boolean))],r=[],a=[],n=[],i=new Set,o=new Set;for(let c of s){let l=e.get(c);if(!l){n.push(c);continue}if(l.ambiguous){a.push(c);continue}r.push(c),o.add(c);for(let d of l.featureIds)i.add(d)}return{requested:s,applied:r,ambiguous:a,unknown:n,hiddenFeatureIds:i,hiddenReferences:o}}function Ta(t,e){return!!t&&e.has(String(t))}function Hl(t,e,s=new Set){let r=new Set([...e||[]].map(String)),a=new Set(s),n=new Set;for(let[i,o]of t){let c=r.has(i)?n:a;for(let l of o.featureIds)c.add(l)}for(let i of a)n.delete(i);return{hiddenFeatureIds:a,shownFeatureIds:n}}function Jm(t){return 2e3*4**(Math.max(1,Math.floor(Number(t)||0))-1)}function ql(t,e){let s=Math.max(0,Math.floor(Number(t)||0))+1;return{failures:s,retryAt:Number(e)+Jm(s)}}function Wl(t,e,s){return Math.max(0,Math.floor(Number(e)||0))<3&&Number(t)>=Number(s)}function Xl(t){(t.showBoard||t.showComponents)&&(t.savedShowBoard=t.showBoard,t.savedShowComponents=t.showComponents),t.showBoard=!1,t.showComponents=!1}function $l(t){t.showBoard=t.savedShowBoard!==!1,t.showComponents=t.savedShowComponents!==!1}function Yl(t,e,s){s&&!e?(t.preIsolationShowBoard=t.showBoard,t.showBoard=!1):!s&&e&&(typeof t.preIsolationShowBoard=="boolean"&&(t.showBoard=t.preIsolationShowBoard),t.preIsolationShowBoard=null)}function Jl(t,e,s){let r=!!e,a=r&&!!t.isolateNet;return a&&s(),t.showBoard=r,t.savedShowBoard=r,a&&(t.preIsolationShowBoard=null),a}function Ia(t){let e=new Set;if(t==null)return e;for(let s of t){let r=Number(s);!Number.isInteger(r)||r<=0||r>4294967295||e.add(r)}return e}var fr=64,Ql=1,Qm=0,hr=`
fn netEmphasized(id: u32) -> bool {
  return id != 0u && id < arrayLength(&netMask) && netMask[id] != 0u;
}
`,pr=Ia;function Zl(t,e=0){let s=0;for(let a of pr(t))s=Math.max(s,a);let r=fr;for(;r<s+1;)r*=2;return Math.max(r,Math.floor(e)||0)}function ed(t,e,s=null,r=null){let a=Math.max(fr,Math.floor(e)||0),n=new Uint32Array(a);n.fill(Qm);let i=0;for(let o of pr(t)){let c=r?.get(o)??i;o<a&&(n[o]=s?.length?$i(s[c%s.length]):Ql),i+=1}return n}function td(t,e){let s=pr(e);for(let n of[...t.keys()])s.has(n)||t.delete(n);let r=new Set(t.values()),a=0;for(let n of s)if(!t.has(n)){for(;r.has(a);)a+=1;t.set(n,a),r.add(a)}return t}var br=Object.freeze(["#3B82F6","#F59E0B","#EC4899","#10B981","#8B5CF6","#F97316","#06B6D4","#84CC16"]);function ms(t,e){return!Array.isArray(t)||!e?null:t.find(s=>s.name===e||Array.isArray(s.aliases)&&s.aliases.includes(e))||null}function sd(t,e){let s=new Set;if(!Array.isArray(t)||!Array.isArray(e))return s;for(let r of e){if(!r)continue;let a=r.netUid&&t.find(i=>i.uid===r.netUid)||r.netName&&ms(t,r.netName),n=Number(a?.id);Number.isInteger(n)&&n>0&&s.add(n)}return s}var Xi=Object.freeze([[.08,1,.2],[1,.72,.1],[.2,.75,1],[1,.3,.75],[.65,.45,1],[1,.45,.2],[.3,1,.85],[.95,.95,.3]]),rd=`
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
`;function $i(t){let e=null;return Array.isArray(t)&&t.length>=3&&t.slice(0,3).every(s=>Number.isFinite(Number(s)))?e=t.slice(0,3).map(s=>Math.round(Math.min(1,Math.max(0,Number(s)))*255)):typeof t=="string"&&/^#[0-9a-f]{6}$/i.test(t)&&(e=[1,3,5].map(s=>parseInt(t.slice(s,s+2),16))),e?(1<<24|e[0]<<16|e[1]<<8|e[2])>>>0:Ql}function ad(t){let e=1;for(let r of t)for(let a of r?.keys()||[])e=Math.max(e,a+1);let s=new Uint32Array(Math.max(fr,t.length*e));return t.forEach((r,a)=>{for(let[n,i]of r||[])Number.isInteger(n)&&n>0&&(s[a*e+n]=i>>>0)}),{stride:e,data:s}}function Zm(t){return(typeof t.composedPath=="function"?t.composedPath():[])[0]??t.target??null}function nd(t){let e=Zm(t);if(!e||typeof e!="object")return!1;let s=typeof e.tagName=="string"?e.tagName.toUpperCase():"";return s==="INPUT"||s==="TEXTAREA"||s==="SELECT"||e.isContentEditable===!0}function id(t){return!!(t.metaKey||t.ctrlKey)}var od=class{_listeners={};addEventListener(t,e){let s=this._listeners;return s[t]===void 0&&(s[t]=[]),s[t].indexOf(e)===-1&&s[t].push(e),this}removeEventListener(t,e){let s=this._listeners[t];if(s!==void 0){let r=s.indexOf(e);r!==-1&&s.splice(r,1)}return this}dispatchEvent(t){let e=this._listeners[t.type];if(e!==void 0){let s=e.slice(0);for(let r=0,a=s.length;r<a;r++)s[r].call(this,t)}return this}dispose(){for(let t in this._listeners)delete this._listeners[t]}},Dt=class{_disposed=!1;_name;_parent;_child;_attributes;constructor(t,e,s,r={}){if(this._name=t,this._parent=e,this._child=s,this._attributes=r,!e.isOnGraph(s))throw new Error("Cannot connect disconnected graphs.")}getName(){return this._name}getParent(){return this._parent}getChild(){return this._child}setChild(t){return this._child=t,this}getAttributes(){return this._attributes}dispose(){this._disposed||(this._parent._destroyRef(this),this._disposed=!0)}isDisposed(){return this._disposed}},Yi=class extends od{_emptySet=new Set;_edges=new Set;_parentEdges=new Map;_childEdges=new Map;listEdges(){return Array.from(this._edges)}listParentEdges(t){return Array.from(this._childEdges.get(t)||this._emptySet)}listParents(t){let e=new Set;for(let s of this.listParentEdges(t))e.add(s.getParent());return Array.from(e)}listChildEdges(t){return Array.from(this._parentEdges.get(t)||this._emptySet)}listChildren(t){let e=new Set;for(let s of this.listChildEdges(t))e.add(s.getChild());return Array.from(e)}disconnectParents(t,e){for(let s of this.listParentEdges(t))(!e||e(s.getParent()))&&s.dispose();return this}_createEdge(t,e,s,r){let a=new Dt(t,e,s,r);this._edges.add(a);let n=a.getParent();this._parentEdges.has(n)||this._parentEdges.set(n,new Set),this._parentEdges.get(n).add(a);let i=a.getChild();return this._childEdges.has(i)||this._childEdges.set(i,new Set),this._childEdges.get(i).add(a),a}_destroyEdge(t){return this._edges.delete(t),this._parentEdges.get(t.getParent()).delete(t),this._childEdges.get(t.getChild()).delete(t),this}},ze=class{list=[];constructor(t){if(t)for(let e of t)this.list.push(e)}add(t){this.list.push(t)}remove(t){let e=this.list.indexOf(t);e>=0&&this.list.splice(e,1)}removeChild(t){let e=[];for(let s of this.list)s.getChild()===t&&e.push(s);for(let s of e)this.remove(s);return e}listRefsByChild(t){let e=[];for(let s of this.list)s.getChild()===t&&e.push(s);return e}values(){return this.list}},Se=class{set=new Set;map=new Map;constructor(t){if(t)for(let e of t)this.add(e)}add(t){let e=t.getChild();this.removeChild(e),this.set.add(t),this.map.set(e,t)}remove(t){this.set.delete(t),this.map.delete(t.getChild())}removeChild(t){let e=this.map.get(t)||null;return e&&this.remove(e),e}getRefByChild(t){return this.map.get(t)||null}values(){return Array.from(this.set)}},Fe=class{map={};constructor(t){t&&Object.assign(this.map,t)}set(t,e){this.map[t]=e}delete(t){delete this.map[t]}get(t){return this.map[t]||null}keys(){return Object.keys(this.map)}values(){return Object.values(this.map)}},ye=Symbol("attributes"),jt=Symbol("immutableKeys"),cd=class ld extends od{_disposed=!1;graph;[ye];[jt];constructor(e){super(),this.graph=e,this[jt]=new Set,this[ye]=this._createAttributes()}getDefaults(){return{}}_createAttributes(){let e=this.getDefaults(),s={};for(let r in e){let a=e[r];if(a instanceof ld){let n=this.graph._createEdge(r,this,a);this[jt].add(r),s[r]=n}else s[r]=a}return s}isOnGraph(e){return this.graph===e.graph}isDisposed(){return this._disposed}dispose(){this._disposed||(this.graph.listChildEdges(this).forEach(e=>e.dispose()),this.graph.disconnectParents(this),this._disposed=!0,this.dispatchEvent({type:"dispose"}))}detach(){return this.graph.disconnectParents(this),this}swap(e,s){for(let r in this[ye]){let a=this[ye][r];if(a instanceof Dt){let n=a;n.getChild()===e&&this.setRef(r,s,n.getAttributes())}else if(a instanceof ze)for(let n of a.listRefsByChild(e)){let i=n.getAttributes();this.removeRef(r,e),this.addRef(r,s,i)}else if(a instanceof Se){let n=a.getRefByChild(e);if(n){let i=n.getAttributes();this.removeRef(r,e),this.addRef(r,s,i)}}else if(a instanceof Fe)for(let n of a.keys()){let i=a.get(n);i.getChild()===e&&this.setRefMap(r,n,s,i.getAttributes())}}return this}get(e){return this[ye][e]}set(e,s){return this[ye][e]=s,this.dispatchEvent({type:"change",attribute:e})}getRef(e){let s=this[ye][e];return s?s.getChild():null}setRef(e,s,r){if(this[jt].has(e))throw new Error(`Cannot overwrite immutable attribute, "${e}".`);let a=this[ye][e];if(a&&a.dispose(),!s)return this;let n=this.graph._createEdge(e,this,s,r);return this[ye][e]=n,this.dispatchEvent({type:"change",attribute:e})}listRefs(e){return this.assertRefList(e).values().map(s=>s.getChild())}addRef(e,s,r){let a=this.graph._createEdge(e,this,s,r);return this.assertRefList(e).add(a),this.dispatchEvent({type:"change",attribute:e})}removeRef(e,s){let r=this.assertRefList(e);if(r instanceof ze)for(let a of r.listRefsByChild(s))a.dispose();else{let a=r.getRefByChild(s);a&&a.dispose()}return this}assertRefList(e){let s=this[ye][e];if(s instanceof ze||s instanceof Se)return s;throw new Error(`Expected RefList or RefSet for attribute "${e}"`)}listRefMapKeys(e){return this.assertRefMap(e).keys()}listRefMapValues(e){return this.assertRefMap(e).values().map(s=>s.getChild())}getRefMap(e,s){let r=this.assertRefMap(e).get(s);return r?r.getChild():null}setRefMap(e,s,r,a){let n=this.assertRefMap(e),i=n.get(s);if(i&&i.dispose(),!r)return this;a=Object.assign(a||{},{key:s});let o=this.graph._createEdge(e,this,r,{...a,key:s});return n.set(s,o),this.dispatchEvent({type:"change",attribute:e,key:s})}assertRefMap(e){let s=this[ye][e];if(s instanceof Fe)return s;throw new Error(`Expected RefMap for attribute "${e}"`)}dispatchEvent(e){return super.dispatchEvent({...e,target:this}),this.graph.dispatchEvent({...e,target:this,type:`node:${e.type}`}),this}_destroyRef(e){let s=e.getName();if(this[ye][s]===e)this[ye][s]=null,this[jt].has(s)&&e.getChild().dispose();else if(this[ye][s]instanceof ze)this[ye][s].remove(e);else if(this[ye][s]instanceof Se)this[ye][s].remove(e);else if(this[ye][s]instanceof Fe){let r=this[ye][s];for(let a of r.keys())r.get(a)===e&&r.delete(a)}else return;this.graph._destroyEdge(e),this.dispatchEvent({type:"change",attribute:s})}};var gd="v4.4.2",zt="@glb.bin",U=(function(t){return t.ACCESSOR="Accessor",t.ANIMATION="Animation",t.ANIMATION_CHANNEL="AnimationChannel",t.ANIMATION_SAMPLER="AnimationSampler",t.BUFFER="Buffer",t.CAMERA="Camera",t.MATERIAL="Material",t.MESH="Mesh",t.PRIMITIVE="Primitive",t.PRIMITIVE_TARGET="PrimitiveTarget",t.NODE="Node",t.ROOT="Root",t.SCENE="Scene",t.SKIN="Skin",t.TEXTURE="Texture",t.TEXTURE_INFO="TextureInfo",t})({});var ey=(function(t){return t.ARRAY_BUFFER="ARRAY_BUFFER",t.ELEMENT_ARRAY_BUFFER="ELEMENT_ARRAY_BUFFER",t.INVERSE_BIND_MATRICES="INVERSE_BIND_MATRICES",t.OTHER="OTHER",t.SPARSE="SPARSE",t})({}),ut=(function(t){return t[t.R=4096]="R",t[t.G=256]="G",t[t.B=16]="B",t[t.A=1]="A",t})({});var ty=class extends Float32Array{constructor(){throw super(),new Error("Unsupported typed array instantiation.")}},Fa={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5131:typeof Float16Array<"u"?Float16Array:ty,5126:Float32Array,5130:Float64Array},re=class{static createBufferFromDataURI(t){if(typeof Buffer>"u"){let e=atob(t.split(",")[1]),s=new Uint8Array(e.length);for(let r=0;r<e.length;r++)s[r]=e.charCodeAt(r);return s}else{let e=t.split(",")[1],s=t.indexOf("base64")>=0;return Buffer.from(e,s?"base64":"utf8")}}static encodeText(t){return new TextEncoder().encode(t)}static decodeText(t){return new TextDecoder().decode(t)}static concat(t){let e=0;for(let a of t)e+=a.byteLength;let s=new Uint8Array(e),r=0;for(let a of t)s.set(a,r),r+=a.byteLength;return s}static pad(t,e=0){let s=this.padNumber(t.byteLength);if(s===t.byteLength)return t;let r=new Uint8Array(s);if(r.set(t),e!==0)for(let a=t.byteLength;a<s;a++)r[a]=e;return r}static padNumber(t){return Math.ceil(t/4)*4}static equals(t,e){if(t===e)return!0;if(t.byteLength!==e.byteLength)return!1;let s=t.byteLength;for(;s--;)if(t[s]!==e[s])return!1;return!0}static toView(t,e=0,s=1/0){return new Uint8Array(t.buffer,t.byteOffset+e,Math.min(t.byteLength,s))}static assertView(t){if(t&&!ArrayBuffer.isView(t))throw new Error(`Method requires Uint8Array parameter; received "${typeof t}".`);return t}};var sy=class{match(t){return t.length>=3&&t[0]===255&&t[1]===216&&t[2]===255}getSize(t){let e=new DataView(t.buffer,t.byteOffset+4),s,r;for(;e.byteLength;){if(s=e.getUint16(0,!1),ay(e,s),r=e.getUint8(s+1),r===192||r===193||r===194)return[e.getUint16(s+7,!1),e.getUint16(s+5,!1)];e=new DataView(t.buffer,e.byteOffset+s+2)}throw new TypeError("Invalid JPG, no size found")}getChannels(t){return 3}},ry=class md{static PNG_FRIED_CHUNK_NAME="CgBI";match(e){return e.length>=8&&e[0]===137&&e[1]===80&&e[2]===78&&e[3]===71&&e[4]===13&&e[5]===10&&e[6]===26&&e[7]===10}getSize(e){let s=new DataView(e.buffer,e.byteOffset);return re.decodeText(e.slice(12,16))===md.PNG_FRIED_CHUNK_NAME?[s.getUint32(32,!1),s.getUint32(36,!1)]:[s.getUint32(16,!1),s.getUint32(20,!1)]}getChannels(e){return 4}},mt=class{static impls={"image/jpeg":new sy,"image/png":new ry};static registerFormat(t,e){this.impls[t]=e}static getMimeType(t){for(let e in this.impls)if(this.impls[e].match(t))return e;return null}static getSize(t,e){return this.impls[e]?this.impls[e].getSize(t):null}static getChannels(t,e){return this.impls[e]?this.impls[e].getChannels(t):null}static getVRAMByteLength(t,e){if(!this.impls[e])return null;if(this.impls[e].getVRAMByteLength)return this.impls[e].getVRAMByteLength(t);let s=0,r=4,a=this.getSize(t,e);if(!a)return null;for(;a[0]>1||a[1]>1;)s+=a[0]*a[1]*r,a[0]=Math.max(Math.floor(a[0]/2),1),a[1]=Math.max(Math.floor(a[1]/2),1);return s+=1*r,s}static mimeTypeToExtension(t){return t==="image/jpeg"?"jpg":t.split("/").pop()}static extensionToMimeType(t){return t==="jpg"?"image/jpeg":t?`image/${t}`:""}};function ay(t,e){if(e>t.byteLength)throw new TypeError("Corrupt JPG, exceeded buffer limits");if(t.getUint8(e)!==255)throw new TypeError("Invalid JPG, marker table corrupted");return t}var Ps=class{static basename(t){let e=t.split(/[\\/]/).pop();return e.substring(0,e.lastIndexOf("."))}static extension(t){if(t.startsWith("data:image/")){let e=t.match(/data:(image\/\w+)/)[1];return mt.mimeTypeToExtension(e)}else{if(t.startsWith("data:model/gltf+json"))return"gltf";if(t.startsWith("data:model/gltf-binary"))return"glb";if(t.startsWith("data:application/"))return"bin"}return t.split(/[\\/]/).pop().split(/[.]/).pop()}},Zi=typeof Float32Array<"u"?Float32Array:Array;Math.PI/180;180/Math.PI;function ny(){var t=new Zi(3);return Zi!=Float32Array&&(t[0]=0,t[1]=0,t[2]=0),t}function Ji(t){var e=t[0],s=t[1],r=t[2];return Math.sqrt(e*e+s*s+r*r)}function iy(t,e,s){var r=e[0],a=e[1],n=e[2],i=s[3]*r+s[7]*a+s[11]*n+s[15];return i=i||1,t[0]=(s[0]*r+s[4]*a+s[8]*n+s[12])/i,t[1]=(s[1]*r+s[5]*a+s[9]*n+s[13])/i,t[2]=(s[2]*r+s[6]*a+s[10]*n+s[14])/i,t}(function(){var t=ny();return function(e,s,r,a,n,i){var o,c;for(s||(s=3),r||(r=0),a?c=Math.min(a*s+r,e.length):c=e.length,o=r;o<c;o+=s)t[0]=e[o],t[1]=e[o+1],t[2]=e[o+2],n(t,t,i),e[o]=t[0],e[o+1]=t[1],e[o+2]=t[2];return e}})();function yd(t){let e=vd(),s=t.propertyType==="Node"?[t]:t.listChildren();for(let r of s)r.traverse(a=>{let n=a.getMesh();if(!n)return;let i=oy(n,a.getWorldMatrix());i.min.every(isFinite)&&i.max.every(isFinite)&&(eo(i.min,e),eo(i.max,e))});return e}function oy(t,e){let s=vd();for(let r of t.listPrimitives()){let a=r.getAttribute("POSITION"),n=r.getIndices();if(!a)continue;let i=[0,0,0],o=[0,0,0];for(let c=0,l=n?n.getCount():a.getCount();c<l;c++){let d=n?n.getScalar(c):c;i=a.getElement(d,i),o=iy(o,i,e),eo(o,s)}}return s}function eo(t,e){for(let s=0;s<3;s++)e.min[s]=Math.min(t[s],e.min[s]),e.max[s]=Math.max(t[s],e.max[s])}function vd(){return{min:[1/0,1/0,1/0],max:[-1/0,-1/0,-1/0]}}var dd="https://null.example",Qi=class{static DEFAULT_INIT={};static PROTOCOL_REGEXP=/^[a-zA-Z]+:\/\//;static dirname(t){let e=t.lastIndexOf("/");return e===-1?"./":t.substring(0,e+1)}static basename(t){return Ps.basename(new URL(t,dd).pathname)}static extension(t){return Ps.extension(new URL(t,dd).pathname)}static resolve(t,e){if(!this.isRelativePath(e))return e;let s=t.split("/"),r=e.split("/");s.pop();for(let a=0;a<r.length;a++)r[a]!=="."&&(r[a]===".."?s.pop():s.push(r[a]));return s.join("/")}static isAbsoluteURL(t){return this.PROTOCOL_REGEXP.test(t)}static isRelativePath(t){return!/^(?:[a-zA-Z]+:)?\//.test(t)}};function ud(t){return Object.prototype.toString.call(t)==="[object Object]"}function ys(t){if(ud(t)===!1)return!1;let e=t.constructor;if(e===void 0)return!0;let s=e.prototype;return!(ud(s)===!1||Object.hasOwn(s,"isPrototypeOf")===!1)}var cy=(function(t){return t[t.SILENT=4]="SILENT",t[t.ERROR=3]="ERROR",t[t.WARN=2]="WARN",t[t.INFO=1]="INFO",t[t.DEBUG=0]="DEBUG",t})({}),La=class wd{verbosity;static Verbosity=cy;static DEFAULT_INSTANCE=new wd(1);constructor(e){this.verbosity=e}debug(e){this.verbosity<=0&&console.debug(e)}info(e){this.verbosity<=1&&console.info(e)}warn(e){this.verbosity<=2&&console.warn(e)}error(e){this.verbosity<=3&&console.error(e)}};function ly(t){var e=t[0],s=t[1],r=t[2],a=t[3],n=t[4],i=t[5],o=t[6],c=t[7],l=t[8],d=t[9],f=t[10],p=t[11],y=t[12],g=t[13],u=t[14],b=t[15],h=e*i-s*n,m=e*o-r*n,v=s*o-r*i,w=l*g-d*y,x=l*u-f*y,A=d*u-f*g,S=e*A-s*x+r*w,T=n*A-i*x+o*w,N=l*v-d*m+f*h,_=y*v-g*m+u*h;return c*S-a*T+b*N-p*_}function dy(t,e,s){var r=e[0],a=e[1],n=e[2],i=e[3],o=e[4],c=e[5],l=e[6],d=e[7],f=e[8],p=e[9],y=e[10],g=e[11],u=e[12],b=e[13],h=e[14],m=e[15],v=s[0],w=s[1],x=s[2],A=s[3];return t[0]=v*r+w*o+x*f+A*u,t[1]=v*a+w*c+x*p+A*b,t[2]=v*n+w*l+x*y+A*h,t[3]=v*i+w*d+x*g+A*m,v=s[4],w=s[5],x=s[6],A=s[7],t[4]=v*r+w*o+x*f+A*u,t[5]=v*a+w*c+x*p+A*b,t[6]=v*n+w*l+x*y+A*h,t[7]=v*i+w*d+x*g+A*m,v=s[8],w=s[9],x=s[10],A=s[11],t[8]=v*r+w*o+x*f+A*u,t[9]=v*a+w*c+x*p+A*b,t[10]=v*n+w*l+x*y+A*h,t[11]=v*i+w*d+x*g+A*m,v=s[12],w=s[13],x=s[14],A=s[15],t[12]=v*r+w*o+x*f+A*u,t[13]=v*a+w*c+x*p+A*b,t[14]=v*n+w*l+x*y+A*h,t[15]=v*i+w*d+x*g+A*m,t}function uy(t,e){var s=e[0],r=e[1],a=e[2],n=e[4],i=e[5],o=e[6],c=e[8],l=e[9],d=e[10];return t[0]=Math.sqrt(s*s+r*r+a*a),t[1]=Math.sqrt(n*n+i*i+o*o),t[2]=Math.sqrt(c*c+l*l+d*d),t}function fy(t,e){var s=new Zi(3);uy(s,e);var r=1/s[0],a=1/s[1],n=1/s[2],i=e[0]*r,o=e[1]*a,c=e[2]*n,l=e[4]*r,d=e[5]*a,f=e[6]*n,p=e[8]*r,y=e[9]*a,g=e[10]*n,u=i+d+g,b=0;return u>0?(b=Math.sqrt(u+1)*2,t[3]=.25*b,t[0]=(f-y)/b,t[1]=(p-c)/b,t[2]=(o-l)/b):i>d&&i>g?(b=Math.sqrt(1+i-d-g)*2,t[3]=(f-y)/b,t[0]=.25*b,t[1]=(o+l)/b,t[2]=(p+c)/b):d>g?(b=Math.sqrt(1+d-i-g)*2,t[3]=(p-c)/b,t[0]=(o+l)/b,t[1]=.25*b,t[2]=(f+y)/b):(b=Math.sqrt(1+g-i-d)*2,t[3]=(o-l)/b,t[0]=(p+c)/b,t[1]=(f+y)/b,t[2]=.25*b),t}var _e=class gr{static identity(e){return e}static eq(e,s,r=1e-5){if(e.length!==s.length)return!1;for(let a=0;a<e.length;a++)if(Math.abs(e[a]-s[a])>r)return!1;return!0}static clamp(e,s,r){return e<s?s:e>r?r:e}static decodeNormalizedInt(e,s){switch(s){case 5126:return e;case 5123:return e/65535;case 5121:return e/255;case 5122:return Math.max(e/32767,-1);case 5120:return Math.max(e/127,-1);default:throw new Error("Invalid component type.")}}static encodeNormalizedInt(e,s){switch(s){case 5126:return e;case 5123:return Math.round(gr.clamp(e,0,1)*65535);case 5121:return Math.round(gr.clamp(e,0,1)*255);case 5122:return Math.round(gr.clamp(e,-1,1)*32767);case 5120:return Math.round(gr.clamp(e,-1,1)*127);default:throw new Error("Invalid component type.")}}static decompose(e,s,r,a){let n=Ji([e[0],e[1],e[2]]),i=Ji([e[4],e[5],e[6]]),o=Ji([e[8],e[9],e[10]]);ly(e)<0&&(n=-n),s[0]=e[12],s[1]=e[13],s[2]=e[14];let c=e.slice(),l=1/n,d=1/i,f=1/o;c[0]*=l,c[1]*=l,c[2]*=l,c[4]*=d,c[5]*=d,c[6]*=d,c[8]*=f,c[9]*=f,c[10]*=f,fy(r,c),a[0]=n,a[1]=i,a[2]=o}static compose(e,s,r,a){let n=a,i=s[0],o=s[1],c=s[2],l=s[3],d=i+i,f=o+o,p=c+c,y=i*d,g=i*f,u=i*p,b=o*f,h=o*p,m=c*p,v=l*d,w=l*f,x=l*p,A=r[0],S=r[1],T=r[2];return n[0]=(1-(b+m))*A,n[1]=(g+x)*A,n[2]=(u-w)*A,n[3]=0,n[4]=(g-x)*S,n[5]=(1-(y+m))*S,n[6]=(h+v)*S,n[7]=0,n[8]=(u+w)*T,n[9]=(h-v)*T,n[10]=(1-(y+b))*T,n[11]=0,n[12]=e[0],n[13]=e[1],n[14]=e[2],n[15]=1,n}};function hy(t,e){if(!!t!=!!e)return!1;let s=t.getChild(),r=e.getChild();return s===r||s.equals(r)}function py(t,e){if(!!t!=!!e)return!1;let s=t.values(),r=e.values();if(s.length!==r.length)return!1;for(let a=0;a<s.length;a++){let n=s[a],i=r[a];if(n.getChild()!==i.getChild()&&!n.getChild().equals(i.getChild()))return!1}return!0}function by(t,e){if(!!t!=!!e)return!1;let s=t.keys(),r=e.keys();if(s.length!==r.length)return!1;for(let a of s){let n=t.get(a),i=e.get(a);if(!!n!=!!i)return!1;let o=n.getChild(),c=i.getChild();if(o!==c&&!o.equals(c))return!1}return!0}function xd(t,e){if(t===e)return!0;if(!!t!=!!e||!t||!e||t.length!==e.length)return!1;for(let s=0;s<t.length;s++)if(t[s]!==e[s])return!1;return!0}function Md(t,e){if(t===e)return!0;if(!!t!=!!e)return!1;if(!ys(t)||!ys(e))return t===e;let s=t,r=e,a=0,n=0,i;for(i in s)a++;for(i in r)n++;if(a!==n)return!1;for(i in s){let o=s[i],c=r[i];if(Oa(o)&&Oa(c)){if(!xd(o,c))return!1}else if(ys(o)&&ys(c)){if(!Md(o,c))return!1}else if(o!==c)return!1}return!0}function Oa(t){return Array.isArray(t)||ArrayBuffer.isView(t)}var gy="23456789abdegjkmnpqrvwxyzABDEGJKMNPQRVWXYZ",my=999,yy=6,fd=new Set,vy=function(){let t="";for(let e=0;e<yy;e++)t+=gy.charAt(Math.floor(Math.random()*42));return t},wy=function(){for(let t=0;t<my;t++){let e=vy();if(!fd.has(e))return fd.add(e),e}return""},Gt=t=>t,xy=new Set,ro=class extends cd{constructor(t,e=""){super(t),this[ye].name=e,this.init(),this.dispatchEvent({type:"create"})}getGraph(){return this.graph}getDefaults(){return Object.assign(super.getDefaults(),{name:"",extras:{}})}set(t,e){return Array.isArray(e)&&(e=e.slice()),super.set(t,e)}getName(){return this.get("name")}setName(t){return this.set("name",t)}getExtras(){return this.get("extras")}setExtras(t){return this.set("extras",t)}clone(){let t=this.constructor;return new t(this.graph).copy(this,Gt)}copy(t,e=Gt){for(let s in this[ye]){let r=this[ye][s];if(r instanceof Dt)this[jt].has(s)||r.dispose();else if(r instanceof ze||r instanceof Se)for(let a of r.values())a.dispose();else if(r instanceof Fe)for(let a of r.values())a.dispose()}for(let s in t[ye]){let r=this[ye][s],a=t[ye][s];if(a instanceof Dt)this[jt].has(s)?r.getChild().copy(e(a.getChild()),e):this.setRef(s,e(a.getChild()),a.getAttributes());else if(a instanceof Se||a instanceof ze)for(let n of a.values())this.addRef(s,e(n.getChild()),n.getAttributes());else if(a instanceof Fe)for(let n of a.keys()){let i=a.get(n);this.setRefMap(s,n,e(i.getChild()),i.getAttributes())}else ys(a)?this[ye][s]=JSON.parse(JSON.stringify(a)):Array.isArray(a)||a instanceof ArrayBuffer||ArrayBuffer.isView(a)?this[ye][s]=a.slice():this[ye][s]=a}return this}equals(t,e=xy){if(this===t)return!0;if(this.propertyType!==t.propertyType)return!1;for(let s in this[ye]){if(e.has(s))continue;let r=this[ye][s],a=t[ye][s];if(r instanceof Dt||a instanceof Dt){if(!hy(r,a))return!1}else if(r instanceof Se||a instanceof Se||r instanceof ze||a instanceof ze){if(!py(r,a))return!1}else if(r instanceof Fe||a instanceof Fe){if(!by(r,a))return!1}else if(ys(r)||ys(a)){if(!Md(r,a))return!1}else if(Oa(r)||Oa(a)){if(!xd(r,a))return!1}else if(r!==a)return!1}return!0}detach(){return this.graph.disconnectParents(this,t=>t.propertyType!=="Root"),this}listParents(){return this.graph.listParents(this)}},Ye=class extends ro{getDefaults(){return Object.assign(super.getDefaults(),{extensions:new Fe})}getExtension(t){return this.getRefMap("extensions",t)}setExtension(t,e){return e&&e._validateParent(this),this.setRefMap("extensions",t,e)}listExtensions(){return this.listRefMapValues("extensions")}},J=class Le extends Ye{static Type={SCALAR:"SCALAR",VEC2:"VEC2",VEC3:"VEC3",VEC4:"VEC4",MAT2:"MAT2",MAT3:"MAT3",MAT4:"MAT4"};static ComponentType={BYTE:5120,UNSIGNED_BYTE:5121,SHORT:5122,UNSIGNED_SHORT:5123,UNSIGNED_INT:5125,FLOAT:5126,FLOAT16:5131,FLOAT64:5130};init(){this.propertyType="Accessor"}getDefaults(){return Object.assign(super.getDefaults(),{array:null,type:Le.Type.SCALAR,componentType:Le.ComponentType.FLOAT,normalized:!1,sparse:!1,buffer:null})}static getElementSize(e){switch(e){case Le.Type.SCALAR:return 1;case Le.Type.VEC2:return 2;case Le.Type.VEC3:return 3;case Le.Type.VEC4:return 4;case Le.Type.MAT2:return 4;case Le.Type.MAT3:return 9;case Le.Type.MAT4:return 16;default:throw new Error("Unexpected type: "+e)}}static getComponentSize(e){switch(e){case Le.ComponentType.BYTE:case Le.ComponentType.UNSIGNED_BYTE:return 1;case Le.ComponentType.SHORT:case Le.ComponentType.UNSIGNED_SHORT:return 2;case Le.ComponentType.UNSIGNED_INT:case Le.ComponentType.FLOAT:return 4;case Le.ComponentType.FLOAT16:return 2;case Le.ComponentType.FLOAT64:return 8;default:throw new Error("Unexpected component type: "+e)}}getMinNormalized(e){let s=this.getNormalized(),r=this.getElementSize(),a=this.getComponentType();if(this.getMin(e),s)for(let n=0;n<r;n++)e[n]=_e.decodeNormalizedInt(e[n],a);return e}getMin(e){let s=this.getArray(),r=this.getCount(),a=this.getElementSize();for(let n=0;n<a;n++)e[n]=1/0;for(let n=0;n<r*a;n+=a)for(let i=0;i<a;i++){let o=s[n+i];Number.isFinite(o)&&(e[i]=Math.min(e[i],o))}return e}getMaxNormalized(e){let s=this.getNormalized(),r=this.getElementSize(),a=this.getComponentType();if(this.getMax(e),s)for(let n=0;n<r;n++)e[n]=_e.decodeNormalizedInt(e[n],a);return e}getMax(e){let s=this.get("array"),r=this.getCount(),a=this.getElementSize();for(let n=0;n<a;n++)e[n]=-1/0;for(let n=0;n<r*a;n+=a)for(let i=0;i<a;i++){let o=s[n+i];Number.isFinite(o)&&(e[i]=Math.max(e[i],o))}return e}getCount(){let e=this.get("array");return e?e.length/this.getElementSize():0}getType(){return this.get("type")}setType(e){return this.set("type",e)}getElementSize(){return Le.getElementSize(this.get("type"))}getComponentSize(){return this.get("array").BYTES_PER_ELEMENT}getComponentType(){return this.get("componentType")}getNormalized(){return this.get("normalized")}setNormalized(e){return this.set("normalized",e)}getScalar(e){let s=this.getElementSize(),r=this.getComponentType(),a=this.getArray();return this.getNormalized()?_e.decodeNormalizedInt(a[e*s],r):a[e*s]}setScalar(e,s){let r=this.getElementSize(),a=this.getComponentType(),n=this.getArray();return this.getNormalized()?n[e*r]=_e.encodeNormalizedInt(s,a):n[e*r]=s,this}getElement(e,s){let r=this.getNormalized(),a=this.getElementSize(),n=this.getComponentType(),i=this.getArray();for(let o=0;o<a;o++)r?s[o]=_e.decodeNormalizedInt(i[e*a+o],n):s[o]=i[e*a+o];return s}setElement(e,s){let r=this.getNormalized(),a=this.getElementSize(),n=this.getComponentType(),i=this.getArray();for(let o=0;o<a;o++)r?i[e*a+o]=_e.encodeNormalizedInt(s[o],n):i[e*a+o]=s[o];return this}getSparse(){return this.get("sparse")}setSparse(e){return this.set("sparse",e)}getBuffer(){return this.getRef("buffer")}setBuffer(e){return this.setRef("buffer",e)}getArray(){return this.get("array")}setArray(e){return this.set("componentType",e?My(e):Le.ComponentType.FLOAT),this.set("array",e),this}getByteLength(){let e=this.get("array");return e?e.byteLength:0}};function My(t){switch(t.constructor){case Float32Array:return J.ComponentType.FLOAT;case Uint32Array:return J.ComponentType.UNSIGNED_INT;case Uint16Array:return J.ComponentType.UNSIGNED_SHORT;case Uint8Array:return J.ComponentType.UNSIGNED_BYTE;case Int16Array:return J.ComponentType.SHORT;case Int8Array:return J.ComponentType.BYTE;case Float64Array:return J.ComponentType.FLOAT64}if(typeof Float16Array<"u"&&t.constructor===Float16Array)return J.ComponentType.FLOAT16;throw new Error("Unknown accessor componentType.")}var kd=class extends Ye{init(){this.propertyType="Animation"}getDefaults(){return Object.assign(super.getDefaults(),{channels:new Se,samplers:new Se})}addChannel(t){return this.addRef("channels",t)}removeChannel(t){return this.removeRef("channels",t)}listChannels(){return this.listRefs("channels")}addSampler(t){return this.addRef("samplers",t)}removeSampler(t){return this.removeRef("samplers",t)}listSamplers(){return this.listRefs("samplers")}},ao=class extends Ye{static TargetPath={TRANSLATION:"translation",ROTATION:"rotation",SCALE:"scale",WEIGHTS:"weights"};init(){this.propertyType="AnimationChannel"}getDefaults(){return Object.assign(super.getDefaults(),{targetPath:null,targetNode:null,sampler:null})}getTargetPath(){return this.get("targetPath")}setTargetPath(t){return this.set("targetPath",t)}getTargetNode(){return this.getRef("targetNode")}setTargetNode(t){return this.setRef("targetNode",t)}getSampler(){return this.getRef("sampler")}setSampler(t){return this.setRef("sampler",t)}},ja=class Sd extends Ye{static Interpolation={LINEAR:"LINEAR",STEP:"STEP",CUBICSPLINE:"CUBICSPLINE"};init(){this.propertyType="AnimationSampler"}getDefaultAttributes(){return Object.assign(super.getDefaults(),{interpolation:Sd.Interpolation.LINEAR,input:null,output:null})}getInterpolation(){return this.get("interpolation")}setInterpolation(e){return this.set("interpolation",e)}getInput(){return this.getRef("input")}setInput(e){return this.setRef("input",e,{usage:"OTHER"})}getOutput(){return this.getRef("output")}setOutput(e){return this.setRef("output",e,{usage:"OTHER"})}},Ed=class extends Ye{init(){this.propertyType="Buffer"}getDefaults(){return Object.assign(super.getDefaults(),{uri:""})}getURI(){return this.get("uri")}setURI(t){return this.set("uri",t)}},Da=class Ad extends Ye{static Type={PERSPECTIVE:"perspective",ORTHOGRAPHIC:"orthographic"};init(){this.propertyType="Camera"}getDefaults(){return Object.assign(super.getDefaults(),{type:Ad.Type.PERSPECTIVE,znear:.1,zfar:100,aspectRatio:null,yfov:Math.PI*2*50/360,xmag:1,ymag:1})}getType(){return this.get("type")}setType(e){return this.set("type",e)}getZNear(){return this.get("znear")}setZNear(e){return this.set("znear",e)}getZFar(){return this.get("zfar")}setZFar(e){return this.set("zfar",e)}getAspectRatio(){return this.get("aspectRatio")}setAspectRatio(e){return this.set("aspectRatio",e)}getYFov(){return this.get("yfov")}setYFov(e){return this.set("yfov",e)}getXMag(){return this.get("xmag")}setXMag(e){return this.set("xmag",e)}getYMag(){return this.get("ymag")}setYMag(e){return this.set("ymag",e)}},ie=class extends ro{static EXTENSION_NAME;_validateParent(t){if(!this.parentTypes.includes(t.propertyType))throw new Error(`Parent "${t.propertyType}" invalid for child "${this.propertyType}".`)}},Te=class to extends Ye{static WrapMode={CLAMP_TO_EDGE:33071,MIRRORED_REPEAT:33648,REPEAT:10497};static MagFilter={NEAREST:9728,LINEAR:9729};static MinFilter={NEAREST:9728,LINEAR:9729,NEAREST_MIPMAP_NEAREST:9984,LINEAR_MIPMAP_NEAREST:9985,NEAREST_MIPMAP_LINEAR:9986,LINEAR_MIPMAP_LINEAR:9987};init(){this.propertyType="TextureInfo"}getDefaults(){return Object.assign(super.getDefaults(),{texCoord:0,magFilter:null,minFilter:null,wrapS:to.WrapMode.REPEAT,wrapT:to.WrapMode.REPEAT})}getTexCoord(){return this.get("texCoord")}setTexCoord(e){return this.set("texCoord",e)}getMagFilter(){return this.get("magFilter")}setMagFilter(e){return this.set("magFilter",e)}getMinFilter(){return this.get("minFilter")}setMinFilter(e){return this.set("minFilter",e)}getWrapS(){return this.get("wrapS")}setWrapS(e){return this.set("wrapS",e)}getWrapT(){return this.get("wrapT")}setWrapT(e){return this.set("wrapT",e)}},{R:_a,G:Ra,B:Na,A:ky}=ut,Pa=class Td extends Ye{static AlphaMode={OPAQUE:"OPAQUE",MASK:"MASK",BLEND:"BLEND"};init(){this.propertyType="Material"}getDefaults(){return Object.assign(super.getDefaults(),{alphaMode:Td.AlphaMode.OPAQUE,alphaCutoff:.5,doubleSided:!1,baseColorFactor:[1,1,1,1],baseColorTexture:null,baseColorTextureInfo:new Te(this.graph,"baseColorTextureInfo"),emissiveFactor:[0,0,0],emissiveTexture:null,emissiveTextureInfo:new Te(this.graph,"emissiveTextureInfo"),normalScale:1,normalTexture:null,normalTextureInfo:new Te(this.graph,"normalTextureInfo"),occlusionStrength:1,occlusionTexture:null,occlusionTextureInfo:new Te(this.graph,"occlusionTextureInfo"),roughnessFactor:1,metallicFactor:1,metallicRoughnessTexture:null,metallicRoughnessTextureInfo:new Te(this.graph,"metallicRoughnessTextureInfo")})}getDoubleSided(){return this.get("doubleSided")}setDoubleSided(e){return this.set("doubleSided",e)}getAlpha(){return this.get("baseColorFactor")[3]}setAlpha(e){let s=this.get("baseColorFactor").slice();return s[3]=e,this.set("baseColorFactor",s)}getAlphaMode(){return this.get("alphaMode")}setAlphaMode(e){return this.set("alphaMode",e)}getAlphaCutoff(){return this.get("alphaCutoff")}setAlphaCutoff(e){return this.set("alphaCutoff",e)}getBaseColorFactor(){return this.get("baseColorFactor")}setBaseColorFactor(e){return this.set("baseColorFactor",e)}getBaseColorTexture(){return this.getRef("baseColorTexture")}getBaseColorTextureInfo(){return this.getRef("baseColorTexture")?this.getRef("baseColorTextureInfo"):null}setBaseColorTexture(e){return this.setRef("baseColorTexture",e,{channels:_a|Ra|Na|ky,isColor:!0})}getEmissiveFactor(){return this.get("emissiveFactor")}setEmissiveFactor(e){return this.set("emissiveFactor",e)}getEmissiveTexture(){return this.getRef("emissiveTexture")}getEmissiveTextureInfo(){return this.getRef("emissiveTexture")?this.getRef("emissiveTextureInfo"):null}setEmissiveTexture(e){return this.setRef("emissiveTexture",e,{channels:_a|Ra|Na,isColor:!0})}getNormalScale(){return this.get("normalScale")}setNormalScale(e){return this.set("normalScale",e)}getNormalTexture(){return this.getRef("normalTexture")}getNormalTextureInfo(){return this.getRef("normalTexture")?this.getRef("normalTextureInfo"):null}setNormalTexture(e){return this.setRef("normalTexture",e,{channels:_a|Ra|Na})}getOcclusionStrength(){return this.get("occlusionStrength")}setOcclusionStrength(e){return this.set("occlusionStrength",e)}getOcclusionTexture(){return this.getRef("occlusionTexture")}getOcclusionTextureInfo(){return this.getRef("occlusionTexture")?this.getRef("occlusionTextureInfo"):null}setOcclusionTexture(e){return this.setRef("occlusionTexture",e,{channels:_a})}getRoughnessFactor(){return this.get("roughnessFactor")}setRoughnessFactor(e){return this.set("roughnessFactor",e)}getMetallicFactor(){return this.get("metallicFactor")}setMetallicFactor(e){return this.set("metallicFactor",e)}getMetallicRoughnessTexture(){return this.getRef("metallicRoughnessTexture")}getMetallicRoughnessTextureInfo(){return this.getRef("metallicRoughnessTexture")?this.getRef("metallicRoughnessTextureInfo"):null}setMetallicRoughnessTexture(e){return this.setRef("metallicRoughnessTexture",e,{channels:Ra|Na})}},Id=class extends Ye{init(){this.propertyType="Mesh"}getDefaults(){return Object.assign(super.getDefaults(),{weights:[],primitives:new Se})}addPrimitive(t){return this.addRef("primitives",t)}removePrimitive(t){return this.removeRef("primitives",t)}listPrimitives(){return this.listRefs("primitives")}getWeights(){return this.get("weights")}setWeights(t){return this.set("weights",t)}},_d=class extends Ye{init(){this.propertyType="Node"}getDefaults(){return Object.assign(super.getDefaults(),{translation:[0,0,0],rotation:[0,0,0,1],scale:[1,1,1],weights:[],camera:null,mesh:null,skin:null,children:new Se})}copy(t,e=Gt){if(e===Gt)throw new Error("Node cannot be copied.");return super.copy(t,e)}getTranslation(){return this.get("translation")}getRotation(){return this.get("rotation")}getScale(){return this.get("scale")}setTranslation(t){return this.set("translation",t)}setRotation(t){return this.set("rotation",t)}setScale(t){return this.set("scale",t)}getMatrix(){return _e.compose(this.get("translation"),this.get("rotation"),this.get("scale"),[])}setMatrix(t){let e=this.get("translation").slice(),s=this.get("rotation").slice(),r=this.get("scale").slice();return _e.decompose(t,e,s,r),this.set("translation",e).set("rotation",s).set("scale",r)}getWorldTranslation(){let t=[0,0,0];return _e.decompose(this.getWorldMatrix(),t,[0,0,0,1],[1,1,1]),t}getWorldRotation(){let t=[0,0,0,1];return _e.decompose(this.getWorldMatrix(),[0,0,0],t,[1,1,1]),t}getWorldScale(){let t=[1,1,1];return _e.decompose(this.getWorldMatrix(),[0,0,0],[0,0,0,1],t),t}getWorldMatrix(){let t=[];for(let r=this;r!=null;r=r.getParentNode())t.push(r);let e,s=t.pop().getMatrix();for(;e=t.pop();)dy(s,s,e.getMatrix());return s}addChild(t){let e=t.getParentNode();e&&e.removeChild(t);for(let s of t.listParents())s.propertyType==="Scene"&&s.removeChild(t);return this.addRef("children",t)}removeChild(t){return this.removeRef("children",t)}listChildren(){return this.listRefs("children")}getParentNode(){for(let t of this.listParents())if(t.propertyType==="Node")return t;return null}getMesh(){return this.getRef("mesh")}setMesh(t){return this.setRef("mesh",t)}getCamera(){return this.getRef("camera")}setCamera(t){return this.setRef("camera",t)}getSkin(){return this.getRef("skin")}setSkin(t){return this.setRef("skin",t)}getWeights(){return this.get("weights")}setWeights(t){return this.set("weights",t)}traverse(t){t(this);for(let e of this.listChildren())e.traverse(t);return this}},mr=class Rd extends Ye{static Mode={POINTS:0,LINES:1,LINE_LOOP:2,LINE_STRIP:3,TRIANGLES:4,TRIANGLE_STRIP:5,TRIANGLE_FAN:6};init(){this.propertyType="Primitive"}getDefaults(){return Object.assign(super.getDefaults(),{mode:Rd.Mode.TRIANGLES,material:null,indices:null,attributes:new Fe,targets:new Se})}getIndices(){return this.getRef("indices")}setIndices(e){return this.setRef("indices",e,{usage:"ELEMENT_ARRAY_BUFFER"})}getAttribute(e){return this.getRefMap("attributes",e)}setAttribute(e,s){return this.setRefMap("attributes",e,s,{usage:"ARRAY_BUFFER"})}listAttributes(){return this.listRefMapValues("attributes")}listSemantics(){return this.listRefMapKeys("attributes")}getMaterial(){return this.getRef("material")}setMaterial(e){return this.setRef("material",e)}getMode(){return this.get("mode")}setMode(e){return this.set("mode",e)}listTargets(){return this.listRefs("targets")}addTarget(e){return this.addRef("targets",e)}removeTarget(e){return this.removeRef("targets",e)}},Sy=class extends ro{init(){this.propertyType="PrimitiveTarget"}getDefaults(){return Object.assign(super.getDefaults(),{attributes:new Fe})}getAttribute(t){return this.getRefMap("attributes",t)}setAttribute(t,e){return this.setRefMap("attributes",t,e,{usage:"ARRAY_BUFFER"})}listAttributes(){return this.listRefMapValues("attributes")}listSemantics(){return this.listRefMapKeys("attributes")}},Nd=class extends Ye{init(){this.propertyType="Scene"}getDefaults(){return Object.assign(super.getDefaults(),{children:new Se})}copy(t,e=Gt){if(e===Gt)throw new Error("Scene cannot be copied.");return super.copy(t,e)}addChild(t){let e=t.getParentNode();return e&&e.removeChild(t),this.addRef("children",t)}removeChild(t){return this.removeRef("children",t)}listChildren(){return this.listRefs("children")}traverse(t){for(let e of this.listChildren())e.traverse(t);return this}},Cd=class extends Ye{init(){this.propertyType="Skin"}getDefaults(){return Object.assign(super.getDefaults(),{skeleton:null,inverseBindMatrices:null,joints:new Se})}getSkeleton(){return this.getRef("skeleton")}setSkeleton(t){return this.setRef("skeleton",t)}getInverseBindMatrices(){return this.getRef("inverseBindMatrices")}setInverseBindMatrices(t){return this.setRef("inverseBindMatrices",t,{usage:"INVERSE_BIND_MATRICES"})}addJoint(t){return this.addRef("joints",t)}removeJoint(t){return this.removeRef("joints",t)}listJoints(){return this.listRefs("joints")}},Bd=class extends Ye{init(){this.propertyType="Texture"}getDefaults(){return Object.assign(super.getDefaults(),{image:null,mimeType:"",uri:""})}getMimeType(){return this.get("mimeType")||mt.extensionToMimeType(Ps.extension(this.get("uri")))}setMimeType(t){return this.set("mimeType",t)}getURI(){return this.get("uri")}setURI(t){this.set("uri",t);let e=mt.extensionToMimeType(Ps.extension(t));return e&&this.set("mimeType",e),this}getImage(){return this.get("image")}setImage(t){return this.set("image",re.assertView(t))}getSize(){let t=this.get("image");return t?mt.getSize(t,this.getMimeType()):null}},no=class extends Ye{_extensions=new Set;init(){this.propertyType="Root"}getDefaults(){return Object.assign(super.getDefaults(),{asset:{generator:`glTF-Transform ${gd}`,version:"2.0"},defaultScene:null,accessors:new Se,animations:new Se,buffers:new Se,cameras:new Se,materials:new Se,meshes:new Se,nodes:new Se,scenes:new Se,skins:new Se,textures:new Se})}constructor(t){super(t),t.addEventListener("node:create",e=>{this._addChildOfRoot(e.target)})}clone(){throw new Error("Root cannot be cloned.")}copy(t,e=Gt){if(e===Gt)throw new Error("Root cannot be copied.");this.set("asset",{...t.get("asset")}),this.setName(t.getName()),this.setExtras({...t.getExtras()}),this.setDefaultScene(t.getDefaultScene()?e(t.getDefaultScene()):null);for(let s of t.listRefMapKeys("extensions")){let r=t.getExtension(s);this.setExtension(s,e(r))}return this}_addChildOfRoot(t){return t instanceof Nd?this.addRef("scenes",t):t instanceof _d?this.addRef("nodes",t):t instanceof Da?this.addRef("cameras",t):t instanceof Cd?this.addRef("skins",t):t instanceof Id?this.addRef("meshes",t):t instanceof Pa?this.addRef("materials",t):t instanceof Bd?this.addRef("textures",t):t instanceof kd?this.addRef("animations",t):t instanceof J?this.addRef("accessors",t):t instanceof Ed&&this.addRef("buffers",t),this}getAsset(){return this.get("asset")}listExtensionsUsed(){return Array.from(this._extensions)}listExtensionsRequired(){return this.listExtensionsUsed().filter(t=>t.isRequired())}_enableExtension(t){return this._extensions.add(t),this}_disableExtension(t){return this._extensions.delete(t),this}listScenes(){return this.listRefs("scenes")}setDefaultScene(t){return this.setRef("defaultScene",t)}getDefaultScene(){return this.getRef("defaultScene")}listNodes(){return this.listRefs("nodes")}listCameras(){return this.listRefs("cameras")}listSkins(){return this.listRefs("skins")}listMeshes(){return this.listRefs("meshes")}listMaterials(){return this.listRefs("materials")}listTextures(){return this.listRefs("textures")}listAnimations(){return this.listRefs("animations")}listAccessors(){return this.listRefs("accessors")}listBuffers(){return this.listRefs("buffers")}},Ey=class so{_graph=new Yi;_root=new no(this._graph);_logger=La.DEFAULT_INSTANCE;static _GRAPH_DOCUMENTS=new WeakMap;static fromGraph(e){return so._GRAPH_DOCUMENTS.get(e)||null}constructor(){so._GRAPH_DOCUMENTS.set(this._graph,this)}getRoot(){return this._root}getGraph(){return this._graph}getLogger(){return this._logger}setLogger(e){return this._logger=e,this}clone(){throw new Error("Use 'cloneDocument(source)' from '@gltf-transform/functions'.")}merge(e){throw new Error("Use 'mergeDocuments(target, source)' from '@gltf-transform/functions'.")}async transform(...e){let s=e.map(r=>r.name);for(let r of e)await r(this,{stack:s});return this}hasExtension(e){return this.getRoot().listExtensionsUsed().some(s=>s.extensionName===e)}createExtension(e){let s=e.EXTENSION_NAME;return this.getRoot().listExtensionsUsed().find(r=>r.extensionName===s)||new e(this)}disposeExtension(e){let s=this.getRoot().listExtensionsUsed().find(r=>r.extensionName===e);s&&s.dispose()}createScene(e=""){return new Nd(this._graph,e)}createNode(e=""){return new _d(this._graph,e)}createCamera(e=""){return new Da(this._graph,e)}createSkin(e=""){return new Cd(this._graph,e)}createMesh(e=""){return new Id(this._graph,e)}createPrimitive(){return new mr(this._graph)}createPrimitiveTarget(e=""){return new Sy(this._graph,e)}createMaterial(e=""){return new Pa(this._graph,e)}createTexture(e=""){return new Bd(this._graph,e)}createAnimation(e=""){return new kd(this._graph,e)}createAnimationChannel(e=""){return new ao(this._graph,e)}createAnimationSampler(e=""){return new ja(this._graph,e)}createAccessor(e="",s=null){return s||(s=this.getRoot().listBuffers()[0]),new J(this._graph,e).setBuffer(s)}createBuffer(e=""){return new Ed(this._graph,e)}},Me=class{static EXTENSION_NAME;extensionName="";prereadTypes=[];prewriteTypes=[];readDependencies=[];writeDependencies=[];document;required=!1;properties=new Set;_listener;constructor(t){this.document=t,t.getRoot()._enableExtension(this),this._listener=s=>{let r=s,a=r.target;a instanceof ie&&a.extensionName===this.extensionName&&(r.type==="node:create"&&this._addExtensionProperty(a),r.type==="node:dispose"&&this._removeExtensionProperty(a))};let e=t.getGraph();e.addEventListener("node:create",this._listener),e.addEventListener("node:dispose",this._listener)}dispose(){this.document.getRoot()._disableExtension(this);let t=this.document.getGraph();t.removeEventListener("node:create",this._listener),t.removeEventListener("node:dispose",this._listener);for(let e of this.properties)e.dispose()}static register(){}isRequired(){return this.required}setRequired(t){return this.required=t,this}listProperties(){return Array.from(this.properties)}_addExtensionProperty(t){return this.properties.add(t),this}_removeExtensionProperty(t){return this.properties.delete(t),this}install(t,e){return this}preread(t,e){return this}prewrite(t,e){return this}},Ay=class{jsonDoc;buffers=[];bufferViews=[];bufferViewBuffers=[];accessors=[];textures=[];textureInfos=new Map;materials=[];meshes=[];cameras=[];nodes=[];skins=[];animations=[];scenes=[];constructor(t){this.jsonDoc=t}setTextureInfo(t,e){this.textureInfos.set(t,e),e.texCoord!==void 0&&t.setTexCoord(e.texCoord),e.extras!==void 0&&t.setExtras(e.extras);let s=this.jsonDoc.json.textures[e.index];if(s.sampler===void 0)return;let r=this.jsonDoc.json.samplers[s.sampler];r.magFilter!==void 0&&t.setMagFilter(r.magFilter),r.minFilter!==void 0&&t.setMinFilter(r.minFilter),r.wrapS!==void 0&&t.setWrapS(r.wrapS),r.wrapT!==void 0&&t.setWrapT(r.wrapT)}},hd={logger:La.DEFAULT_INSTANCE,extensions:[],dependencies:{}},Ty=new Set(["Buffer","Texture","Material","Mesh","Primitive","Node","Scene"]),Iy=class{static read(t,e=hd){let s={...hd,...e},{json:r}=t,a=new Ey().setLogger(s.logger);this.validate(t,s);let n=new Ay(t),i=r.asset,o=a.getRoot().getAsset();i.copyright&&(o.copyright=i.copyright),i.extras&&(o.extras=i.extras),r.extras!==void 0&&a.getRoot().setExtras({...r.extras});let c=r.extensionsUsed||[],l=r.extensionsRequired||[];s.extensions.sort((h,m)=>h.EXTENSION_NAME>m.EXTENSION_NAME?1:-1);for(let h of s.extensions)if(c.includes(h.EXTENSION_NAME)){let m=a.createExtension(h).setRequired(l.includes(h.EXTENSION_NAME)),v=m.prereadTypes.filter(w=>!Ty.has(w));v.length&&s.logger.warn(`Preread hooks for some types (${v.join()}), requested by extension ${m.extensionName}, are unsupported. Please file an issue or a PR.`);for(let w of m.readDependencies)m.install(w,s.dependencies[w])}let d=r.buffers||[];a.getRoot().listExtensionsUsed().filter(h=>h.prereadTypes.includes("Buffer")).forEach(h=>h.preread(n,"Buffer")),n.buffers=d.map(h=>{let m=a.createBuffer(h.name);return h.extras&&m.setExtras(h.extras),h.uri&&h.uri.indexOf("__")!==0&&m.setURI(h.uri),m}),n.bufferViewBuffers=(r.bufferViews||[]).map((h,m)=>{if(!n.bufferViews[m]){let v=t.json.buffers[h.buffer],w=v.uri?t.resources[v.uri]:t.resources[zt],x=h.byteOffset||0;n.bufferViews[m]=re.toView(w,x,h.byteLength)}return n.buffers[h.buffer]});let f=r.accessors||[];n.accessors=f.map(h=>{let m=n.bufferViewBuffers[h.bufferView],v=a.createAccessor(h.name,m).setType(h.type);return h.extras&&v.setExtras(h.extras),h.normalized!==void 0&&v.setNormalized(h.normalized),h.bufferView===void 0||v.setArray(Ba(h,n)),v});let p=r.images||[],y=r.textures||[];a.getRoot().listExtensionsUsed().filter(h=>h.prereadTypes.includes("Texture")).forEach(h=>h.preread(n,"Texture")),n.textures=p.map(h=>{let m=a.createTexture(h.name);if(h.extras&&m.setExtras(h.extras),h.bufferView!==void 0){let v=r.bufferViews[h.bufferView],w=t.json.buffers[v.buffer],x=w.uri?t.resources[w.uri]:t.resources[zt],A=v.byteOffset||0,S=v.byteLength,T=x.slice(A,A+S);m.setImage(T)}else h.uri!==void 0&&(m.setImage(t.resources[h.uri]),h.uri.indexOf("__")!==0&&m.setURI(h.uri));if(h.mimeType!==void 0)m.setMimeType(h.mimeType);else if(h.uri){let v=Ps.extension(h.uri);m.setMimeType(mt.extensionToMimeType(v))}return m}),a.getRoot().listExtensionsUsed().filter(h=>h.prereadTypes.includes("Material")).forEach(h=>h.preread(n,"Material")),n.materials=(r.materials||[]).map(h=>{let m=a.createMaterial(h.name);h.extras&&m.setExtras(h.extras),h.alphaMode!==void 0&&m.setAlphaMode(h.alphaMode),h.alphaCutoff!==void 0&&m.setAlphaCutoff(h.alphaCutoff),h.doubleSided!==void 0&&m.setDoubleSided(h.doubleSided);let v=h.pbrMetallicRoughness||{};if(v.baseColorFactor!==void 0&&m.setBaseColorFactor(v.baseColorFactor),h.emissiveFactor!==void 0&&m.setEmissiveFactor(h.emissiveFactor),v.metallicFactor!==void 0&&m.setMetallicFactor(v.metallicFactor),v.roughnessFactor!==void 0&&m.setRoughnessFactor(v.roughnessFactor),v.baseColorTexture!==void 0){let w=v.baseColorTexture,x=n.textures[y[w.index].source];m.setBaseColorTexture(x),n.setTextureInfo(m.getBaseColorTextureInfo(),w)}if(h.emissiveTexture!==void 0){let w=h.emissiveTexture,x=n.textures[y[w.index].source];m.setEmissiveTexture(x),n.setTextureInfo(m.getEmissiveTextureInfo(),w)}if(h.normalTexture!==void 0){let w=h.normalTexture,x=n.textures[y[w.index].source];m.setNormalTexture(x),n.setTextureInfo(m.getNormalTextureInfo(),w),h.normalTexture.scale!==void 0&&m.setNormalScale(h.normalTexture.scale)}if(h.occlusionTexture!==void 0){let w=h.occlusionTexture,x=n.textures[y[w.index].source];m.setOcclusionTexture(x),n.setTextureInfo(m.getOcclusionTextureInfo(),w),h.occlusionTexture.strength!==void 0&&m.setOcclusionStrength(h.occlusionTexture.strength)}if(v.metallicRoughnessTexture!==void 0){let w=v.metallicRoughnessTexture,x=n.textures[y[w.index].source];m.setMetallicRoughnessTexture(x),n.setTextureInfo(m.getMetallicRoughnessTextureInfo(),w)}return m}),a.getRoot().listExtensionsUsed().filter(h=>h.prereadTypes.includes("Mesh")).forEach(h=>h.preread(n,"Mesh"));let g=r.meshes||[];a.getRoot().listExtensionsUsed().filter(h=>h.prereadTypes.includes("Primitive")).forEach(h=>h.preread(n,"Primitive")),n.meshes=g.map(h=>{let m=a.createMesh(h.name);return h.extras&&m.setExtras(h.extras),h.weights!==void 0&&m.setWeights(h.weights),(h.primitives||[]).forEach(v=>{let w=a.createPrimitive();v.extras&&w.setExtras(v.extras),v.material!==void 0&&w.setMaterial(n.materials[v.material]),v.mode!==void 0&&w.setMode(v.mode);for(let[A,S]of Object.entries(v.attributes||{}))w.setAttribute(A,n.accessors[S]);v.indices!==void 0&&w.setIndices(n.accessors[v.indices]);let x=h.extras&&h.extras.targetNames||[];(v.targets||[]).forEach((A,S)=>{let T=x[S]||S.toString(),N=a.createPrimitiveTarget(T);for(let[_,I]of Object.entries(A))N.setAttribute(_,n.accessors[I]);w.addTarget(N)}),m.addPrimitive(w)}),m}),n.cameras=(r.cameras||[]).map(h=>{let m=a.createCamera(h.name).setType(h.type);if(h.extras&&m.setExtras(h.extras),h.type===Da.Type.PERSPECTIVE){let v=h.perspective;m.setYFov(v.yfov),m.setZNear(v.znear),v.zfar!==void 0&&m.setZFar(v.zfar),v.aspectRatio!==void 0&&m.setAspectRatio(v.aspectRatio)}else{let v=h.orthographic;m.setZNear(v.znear).setZFar(v.zfar).setXMag(v.xmag).setYMag(v.ymag)}return m});let u=r.nodes||[];a.getRoot().listExtensionsUsed().filter(h=>h.prereadTypes.includes("Node")).forEach(h=>h.preread(n,"Node")),n.nodes=u.map(h=>{let m=a.createNode(h.name);if(h.extras&&m.setExtras(h.extras),h.translation!==void 0&&m.setTranslation(h.translation),h.rotation!==void 0&&m.setRotation(h.rotation),h.scale!==void 0&&m.setScale(h.scale),h.matrix!==void 0){let v=[0,0,0],w=[0,0,0,1],x=[1,1,1];_e.decompose(h.matrix,v,w,x),m.setTranslation(v),m.setRotation(w),m.setScale(x)}return h.weights!==void 0&&m.setWeights(h.weights),m}),n.skins=(r.skins||[]).map(h=>{let m=a.createSkin(h.name);h.extras&&m.setExtras(h.extras),h.inverseBindMatrices!==void 0&&m.setInverseBindMatrices(n.accessors[h.inverseBindMatrices]),h.skeleton!==void 0&&m.setSkeleton(n.nodes[h.skeleton]);for(let v of h.joints)m.addJoint(n.nodes[v]);return m}),u.map((h,m)=>{let v=n.nodes[m];(h.children||[]).forEach(w=>v.addChild(n.nodes[w])),h.mesh!==void 0&&v.setMesh(n.meshes[h.mesh]),h.camera!==void 0&&v.setCamera(n.cameras[h.camera]),h.skin!==void 0&&v.setSkin(n.skins[h.skin])}),n.animations=(r.animations||[]).map(h=>{let m=a.createAnimation(h.name);h.extras&&m.setExtras(h.extras);let v=(h.samplers||[]).map(w=>{let x=a.createAnimationSampler().setInput(n.accessors[w.input]).setOutput(n.accessors[w.output]).setInterpolation(w.interpolation||ja.Interpolation.LINEAR);return w.extras&&x.setExtras(w.extras),m.addSampler(x),x});return(h.channels||[]).forEach(w=>{let x=a.createAnimationChannel().setSampler(v[w.sampler]).setTargetPath(w.target.path);w.target.node!==void 0&&x.setTargetNode(n.nodes[w.target.node]),w.extras&&x.setExtras(w.extras),m.addChannel(x)}),m});let b=r.scenes||[];return a.getRoot().listExtensionsUsed().filter(h=>h.prereadTypes.includes("Scene")).forEach(h=>h.preread(n,"Scene")),n.scenes=b.map(h=>{let m=a.createScene(h.name);return h.extras&&m.setExtras(h.extras),(h.nodes||[]).map(v=>n.nodes[v]).forEach(v=>m.addChild(v)),m}),r.scene!==void 0&&a.getRoot().setDefaultScene(n.scenes[r.scene]),a.getRoot().listExtensionsUsed().forEach(h=>h.read(n)),f.forEach((h,m)=>{let v=n.accessors[m],w=!!h.sparse,x=!h.bufferView&&!v.getArray();(w||x)&&v.setSparse(!0).setArray(Ry(h,n))}),a}static validate(t,e){let s=t.json;if(s.asset.version!=="2.0")throw new Error(`Unsupported glTF version, "${s.asset.version}".`);if(s.extensionsRequired){for(let r of s.extensionsRequired)if(!e.extensions.find(a=>a.EXTENSION_NAME===r))throw new Error(`Missing required extension, "${r}".`)}if(s.extensionsUsed)for(let r of s.extensionsUsed)e.extensions.find(a=>a.EXTENSION_NAME===r)||e.logger.warn(`Missing optional extension, "${r}".`)}};function _y(t,e){let s=e.jsonDoc,r=e.bufferViews[t.bufferView],a=s.json.bufferViews[t.bufferView],n=Fa[t.componentType],i=J.getElementSize(t.type),o=n.BYTES_PER_ELEMENT,c=t.byteOffset||0,l=new n(t.count*i),d=new DataView(r.buffer,r.byteOffset,r.byteLength),f=a.byteStride;for(let p=0;p<t.count;p++)for(let y=0;y<i;y++){let g=c+p*f+y*o,u;switch(t.componentType){case J.ComponentType.FLOAT:u=d.getFloat32(g,!0);break;case J.ComponentType.UNSIGNED_INT:u=d.getUint32(g,!0);break;case J.ComponentType.UNSIGNED_SHORT:u=d.getUint16(g,!0);break;case J.ComponentType.UNSIGNED_BYTE:u=d.getUint8(g);break;case J.ComponentType.SHORT:u=d.getInt16(g,!0);break;case J.ComponentType.BYTE:u=d.getInt8(g);break;case J.ComponentType.FLOAT16:u=d.getFloat16(g,!0);break;case J.ComponentType.FLOAT64:u=d.getFloat64(g,!0);break;default:throw new Error(`Unexpected componentType "${t.componentType}".`)}l[p*i+y]=u}return l}function Ba(t,e){let s=e.jsonDoc,r=e.bufferViews[t.bufferView],a=s.json.bufferViews[t.bufferView],n=Fa[t.componentType],i=J.getElementSize(t.type),o=n.BYTES_PER_ELEMENT,c=i*o;if(a.byteStride!==void 0&&a.byteStride!==c)return _y(t,e);let l=r.byteOffset+(t.byteOffset||0),d=t.count*i*o;return new n(r.buffer.slice(l,l+d))}function Ry(t,e){let s=Fa[t.componentType],r=J.getElementSize(t.type),a;t.bufferView!==void 0?a=Ba(t,e):a=new s(t.count*r);let n=t.sparse;if(!n)return a;let i=n.count,o={...t,...n.indices,count:i,type:"SCALAR"},c={...t,...n.values,count:i},l=Ba(o,e),d=Ba(c,e);for(let f=0;f<o.count;f++)for(let p=0;p<r;p++)a[l[f]*r+p]=d[f*r+p];return a}var Od=(function(t){return t[t.ARRAY_BUFFER=34962]="ARRAY_BUFFER",t[t.ELEMENT_ARRAY_BUFFER=34963]="ELEMENT_ARRAY_BUFFER",t})(Od||{}),Ut=class{_doc;jsonDoc;options;static BufferViewTarget=Od;static BufferViewUsage=ey;static USAGE_TO_TARGET={ARRAY_BUFFER:34962,ELEMENT_ARRAY_BUFFER:34963};accessorIndexMap=new Map;animationIndexMap=new Map;bufferIndexMap=new Map;cameraIndexMap=new Map;skinIndexMap=new Map;materialIndexMap=new Map;meshIndexMap=new Map;nodeIndexMap=new Map;imageIndexMap=new Map;textureDefIndexMap=new Map;textureInfoDefMap=new Map;samplerDefIndexMap=new Map;sceneIndexMap=new Map;imageBufferViews=[];otherBufferViews=new Map;otherBufferViewsIndexMap=new Map;extensionData={};bufferURIGenerator;imageURIGenerator;logger;_accessorUsageMap=new Map;accessorUsageGroupedByParent=new Set(["ARRAY_BUFFER"]);accessorParents=new Map;constructor(t,e,s){this._doc=t,this.jsonDoc=e,this.options=s;let r=t.getRoot(),a=r.listBuffers().length,n=r.listTextures().length;this.bufferURIGenerator=new pd(a>1,()=>s.basename||"buffer"),this.imageURIGenerator=new pd(n>1,i=>Ny(t,i)||s.basename||"texture"),this.logger=t.getLogger()}createTextureInfoDef(t,e){let s={magFilter:e.getMagFilter()||void 0,minFilter:e.getMinFilter()||void 0,wrapS:e.getWrapS(),wrapT:e.getWrapT()},r=JSON.stringify(s);this.samplerDefIndexMap.has(r)||(this.samplerDefIndexMap.set(r,this.jsonDoc.json.samplers.length),this.jsonDoc.json.samplers.push(s));let a={source:this.imageIndexMap.get(t),sampler:this.samplerDefIndexMap.get(r)},n=JSON.stringify(a);this.textureDefIndexMap.has(n)||(this.textureDefIndexMap.set(n,this.jsonDoc.json.textures.length),this.jsonDoc.json.textures.push(a));let i={index:this.textureDefIndexMap.get(n)};return e.getTexCoord()!==0&&(i.texCoord=e.getTexCoord()),Object.keys(e.getExtras()).length>0&&(i.extras=e.getExtras()),this.textureInfoDefMap.set(e,i),i}createPropertyDef(t){let e={};return t.getName()&&(e.name=t.getName()),Object.keys(t.getExtras()).length>0&&(e.extras=t.getExtras()),e}createAccessorDef(t){let e=this.createPropertyDef(t);return e.type=t.getType(),e.componentType=t.getComponentType(),e.count=t.getCount(),this._doc.getGraph().listParentEdges(t).some(s=>s.getName()==="attributes"&&s.getAttributes().key==="POSITION"||s.getName()==="input")&&(e.max=t.getMax([]).map(Math.fround),e.min=t.getMin([]).map(Math.fround)),t.getNormalized()&&(e.normalized=t.getNormalized()),e}createImageData(t,e,s){if(this.options.format==="GLB")this.imageBufferViews.push(e),t.bufferView=this.jsonDoc.json.bufferViews.length,this.jsonDoc.json.bufferViews.push({buffer:0,byteOffset:-1,byteLength:e.byteLength});else{let r=mt.mimeTypeToExtension(s.getMimeType());t.uri=this.imageURIGenerator.createURI(s,r),this.assignResourceURI(t.uri,e,!1)}}assignResourceURI(t,e,s){let r=this.jsonDoc.resources;if(!(t in r)){r[t]=e;return}if(e===r[t]){this.logger.warn(`Duplicate resource URI, "${t}".`);return}let a=`Resource URI "${t}" already assigned to different data.`;if(!s){this.logger.warn(a);return}throw new Error(a)}getAccessorUsage(t){let e=this._accessorUsageMap.get(t);if(e)return e;if(t.getSparse())return"SPARSE";for(let s of this._doc.getGraph().listParentEdges(t)){let{usage:r}=s.getAttributes();if(r)return r;s.getParent().propertyType!=="Root"&&this.logger.warn(`Missing attribute ".usage" on edge, "${s.getName()}".`)}return"OTHER"}addAccessorToUsageGroup(t,e){let s=this._accessorUsageMap.get(t);if(s&&s!==e)throw new Error(`Accessor with usage "${s}" cannot be reused as "${e}".`);return this._accessorUsageMap.set(t,e),this}},pd=class{multiple;basename;counter={};constructor(t,e){this.multiple=t,this.basename=e}createURI(t,e){if(t.getURI())return t.getURI();if(this.multiple){let s=this.basename(t);return this.counter[s]=this.counter[s]||1,`${s}_${this.counter[s]++}.${e}`}else return`${this.basename(t)}.${e}`}};function Ny(t,e){let s=t.getGraph().listParentEdges(e).find(r=>r.getParent()!==t.getRoot());return s?s.getName().replace(/texture$/i,""):""}var{BufferViewUsage:Ca}=Ut,{UNSIGNED_INT:Cy,UNSIGNED_SHORT:By,UNSIGNED_BYTE:Oy}=J.ComponentType,Py=new Set(["Accessor","Buffer","Material","Mesh"]),Fy=class{static write(t,e){let s=t.getGraph(),r=t.getRoot(),a={asset:{generator:`glTF-Transform ${gd}`,...r.getAsset()},extras:{...r.getExtras()}},n={json:a,resources:{}},i=new Ut(t,n,e),o=e.logger||La.DEFAULT_INSTANCE,c=new Set(e.extensions.map(u=>u.EXTENSION_NAME)),l=t.getRoot().listExtensionsUsed().filter(u=>c.has(u.extensionName)).sort((u,b)=>u.extensionName>b.extensionName?1:-1),d=t.getRoot().listExtensionsRequired().filter(u=>c.has(u.extensionName)).sort((u,b)=>u.extensionName>b.extensionName?1:-1);l.length<t.getRoot().listExtensionsUsed().length&&o.warn("Some extensions were not registered for I/O, and will not be written.");for(let u of l){let b=u.prewriteTypes.filter(h=>!Py.has(h));b.length&&o.warn(`Prewrite hooks for some types (${b.join()}), requested by extension ${u.extensionName}, are unsupported. Please file an issue or a PR.`);for(let h of u.writeDependencies)u.install(h,e.dependencies[h])}function f(u,b,h,m){let v=[],w=0;for(let A of u){let S=i.createAccessorDef(A);S.bufferView=a.bufferViews.length;let T=A.getArray(),N=re.pad(re.toView(T));S.byteOffset=w,w+=N.byteLength,v.push(N),i.accessorIndexMap.set(A,a.accessors.length),a.accessors.push(S)}let x={buffer:b,byteOffset:h,byteLength:re.concat(v).byteLength};return m&&(x.target=m),a.bufferViews.push(x),{buffers:v,byteLength:w}}function p(u,b,h){let m=u[0].getCount(),v=0;for(let T of u){let N=i.createAccessorDef(T);N.bufferView=a.bufferViews.length,N.byteOffset=v;let _=T.getElementSize(),I=T.getComponentSize();v+=re.padNumber(_*I),i.accessorIndexMap.set(T,a.accessors.length),a.accessors.push(N)}let w=m*v,x=new ArrayBuffer(w),A=new DataView(x);for(let T=0;T<m;T++){let N=0;for(let _ of u){let I=_.getElementSize(),C=_.getComponentSize(),R=_.getComponentType(),O=_.getArray();for(let P=0;P<I;P++){let F=T*v+N+P*C,G=O[T*I+P];switch(R){case J.ComponentType.FLOAT:A.setFloat32(F,G,!0);break;case J.ComponentType.BYTE:A.setInt8(F,G);break;case J.ComponentType.SHORT:A.setInt16(F,G,!0);break;case J.ComponentType.UNSIGNED_BYTE:A.setUint8(F,G);break;case J.ComponentType.UNSIGNED_SHORT:A.setUint16(F,G,!0);break;case J.ComponentType.UNSIGNED_INT:A.setUint32(F,G,!0);break;case J.ComponentType.FLOAT16:A.setFloat16(F,G,!0);break;case J.ComponentType.FLOAT64:A.setFloat64(F,G,!0);break;default:throw new Error("Unexpected component type: "+R)}}N+=re.padNumber(I*C)}}let S={buffer:b,byteOffset:h,byteLength:w,byteStride:v,target:Ut.BufferViewTarget.ARRAY_BUFFER};return a.bufferViews.push(S),{byteLength:w,buffers:[new Uint8Array(x)]}}function y(u,b,h){let m=[],v=0,w=new Map,x=-1/0,A=!1;for(let R of u){let O=i.createAccessorDef(R);a.accessors.push(O),i.accessorIndexMap.set(R,a.accessors.length-1);let P=[],F=[],G=[],Y=new Array(R.getElementSize()).fill(0);for(let X=0,te=R.getCount();X<te;X++)if(R.getElement(X,G),!_e.eq(G,Y,0)){x=Math.max(X,x),P.push(X);for(let ne=0;ne<G.length;ne++)F.push(G[ne])}let z=P.length,Q={accessorDef:O,count:z};if(w.set(R,Q),z===0)continue;z>R.getCount()/2&&(A=!0);let ae=Fa[R.getComponentType()];Q.indices=P,Q.values=new ae(F)}if(!Number.isFinite(x))return{buffers:m,byteLength:v};A&&o.warn("Some sparse accessors have >50% non-zero elements, which may increase file size.");let S=x<255?Uint8Array:x<65535?Uint16Array:Uint32Array,T=x<255?Oy:x<65535?By:Cy,N={buffer:b,byteOffset:h+v,byteLength:0};for(let R of u){let O=w.get(R);if(O.count===0)continue;O.indicesByteOffset=N.byteLength;let P=re.pad(re.toView(new S(O.indices)));m.push(P),v+=P.byteLength,N.byteLength+=P.byteLength}a.bufferViews.push(N);let _=a.bufferViews.length-1,I={buffer:b,byteOffset:h+v,byteLength:0};for(let R of u){let O=w.get(R);if(O.count===0)continue;O.valuesByteOffset=I.byteLength;let P=re.pad(re.toView(O.values));m.push(P),v+=P.byteLength,I.byteLength+=P.byteLength}a.bufferViews.push(I);let C=a.bufferViews.length-1;for(let R of u){let O=w.get(R);O.count!==0&&(O.accessorDef.sparse={count:O.count,indices:{bufferView:_,byteOffset:O.indicesByteOffset,componentType:T},values:{bufferView:C,byteOffset:O.valuesByteOffset}})}return{buffers:m,byteLength:v}}if(a.accessors=[],a.bufferViews=[],a.samplers=[],a.textures=[],a.images=r.listTextures().map((u,b)=>{let h=i.createPropertyDef(u);u.getMimeType()&&(h.mimeType=u.getMimeType());let m=u.getImage();return m&&i.createImageData(h,m,u),i.imageIndexMap.set(u,b),h}),l.filter(u=>u.prewriteTypes.includes("Accessor")).forEach(u=>u.prewrite(i,"Accessor")),r.listAccessors().forEach(u=>{let b=i.accessorUsageGroupedByParent,h=i.accessorParents;if(i.accessorIndexMap.has(u))return;let m=i.getAccessorUsage(u);if(i.addAccessorToUsageGroup(u,m),b.has(m)){let v=s.listParents(u).find(w=>w.propertyType!=="Root");h.set(u,v)}}),l.filter(u=>u.prewriteTypes.includes("Buffer")).forEach(u=>u.prewrite(i,"Buffer")),(r.listAccessors().length>0||i.otherBufferViews.size>0||r.listTextures().length>0&&e.format==="GLB")&&r.listBuffers().length===0)throw new Error("Buffer required for Document resources, but none was found.");a.buffers=[],r.listBuffers().forEach((u,b)=>{let h=i.createPropertyDef(u),m=i.accessorUsageGroupedByParent,v=u.listParents().filter(_=>_ instanceof J),w=new Set(v.map(_=>i.accessorParents.get(_))),x=new Map(Array.from(w).map((_,I)=>[_,I])),A={};for(let _ of v){if(i.accessorIndexMap.has(_))continue;let I=i.getAccessorUsage(_),C=I;if(m.has(I)){let R=i.accessorParents.get(_);C+=`:${x.get(R)}`}A[C]||={usage:I,accessors:[]},A[C].accessors.push(_)}let S=[],T=a.buffers.length,N=0;for(let{usage:_,accessors:I}of Object.values(A))if(_===Ca.ARRAY_BUFFER&&e.vertexLayout==="interleaved"){let C=p(I,T,N);N+=C.byteLength;for(let R of C.buffers)S.push(R)}else if(_===Ca.ARRAY_BUFFER)for(let C of I){let R=p([C],T,N);N+=R.byteLength;for(let O of R.buffers)S.push(O)}else if(_===Ca.SPARSE){let C=y(I,T,N);N+=C.byteLength;for(let R of C.buffers)S.push(R)}else if(_===Ca.ELEMENT_ARRAY_BUFFER){let C=Ut.BufferViewTarget.ELEMENT_ARRAY_BUFFER,R=f(I,T,N,C);N+=R.byteLength;for(let O of R.buffers)S.push(O)}else{let C=f(I,T,N);N+=C.byteLength;for(let R of C.buffers)S.push(R)}if(i.imageBufferViews.length&&b===0){for(let _=0;_<i.imageBufferViews.length;_++)if(a.bufferViews[a.images[_].bufferView].byteOffset=N,N+=i.imageBufferViews[_].byteLength,S.push(i.imageBufferViews[_]),N%8){let I=8-N%8;N+=I,S.push(new Uint8Array(I))}}if(i.otherBufferViews.has(u))for(let _ of i.otherBufferViews.get(u))a.bufferViews.push({buffer:T,byteOffset:N,byteLength:_.byteLength}),i.otherBufferViewsIndexMap.set(_,a.bufferViews.length-1),N+=_.byteLength,S.push(_);if(N){let _;e.format==="GLB"?_=zt:(_=i.bufferURIGenerator.createURI(u,"bin"),h.uri=_),h.byteLength=N,i.assignResourceURI(_,re.concat(S),!0)}a.buffers.push(h),i.bufferIndexMap.set(u,b)}),r.listAccessors().find(u=>!u.getBuffer())&&o.warn("Skipped writing one or more Accessors: no Buffer assigned."),l.filter(u=>u.prewriteTypes.includes("Material")).forEach(u=>u.prewrite(i,"Material")),a.materials=r.listMaterials().map((u,b)=>{let h=i.createPropertyDef(u);if(u.getAlphaMode()!==Pa.AlphaMode.OPAQUE&&(h.alphaMode=u.getAlphaMode()),u.getAlphaMode()===Pa.AlphaMode.MASK&&(h.alphaCutoff=u.getAlphaCutoff()),u.getDoubleSided()&&(h.doubleSided=!0),h.pbrMetallicRoughness={},_e.eq(u.getBaseColorFactor(),[1,1,1,1])||(h.pbrMetallicRoughness.baseColorFactor=u.getBaseColorFactor()),_e.eq(u.getEmissiveFactor(),[0,0,0])||(h.emissiveFactor=u.getEmissiveFactor()),u.getRoughnessFactor()!==1&&(h.pbrMetallicRoughness.roughnessFactor=u.getRoughnessFactor()),u.getMetallicFactor()!==1&&(h.pbrMetallicRoughness.metallicFactor=u.getMetallicFactor()),u.getBaseColorTexture()){let m=u.getBaseColorTexture(),v=u.getBaseColorTextureInfo();h.pbrMetallicRoughness.baseColorTexture=i.createTextureInfoDef(m,v)}if(u.getEmissiveTexture()){let m=u.getEmissiveTexture(),v=u.getEmissiveTextureInfo();h.emissiveTexture=i.createTextureInfoDef(m,v)}if(u.getNormalTexture()){let m=u.getNormalTexture(),v=u.getNormalTextureInfo(),w=i.createTextureInfoDef(m,v);u.getNormalScale()!==1&&(w.scale=u.getNormalScale()),h.normalTexture=w}if(u.getOcclusionTexture()){let m=u.getOcclusionTexture(),v=u.getOcclusionTextureInfo(),w=i.createTextureInfoDef(m,v);u.getOcclusionStrength()!==1&&(w.strength=u.getOcclusionStrength()),h.occlusionTexture=w}if(u.getMetallicRoughnessTexture()){let m=u.getMetallicRoughnessTexture(),v=u.getMetallicRoughnessTextureInfo();h.pbrMetallicRoughness.metallicRoughnessTexture=i.createTextureInfoDef(m,v)}return i.materialIndexMap.set(u,b),h}),l.filter(u=>u.prewriteTypes.includes("Mesh")).forEach(u=>u.prewrite(i,"Mesh")),a.meshes=r.listMeshes().map((u,b)=>{let h=i.createPropertyDef(u),m=null;return h.primitives=u.listPrimitives().map(v=>{let w={attributes:{}};w.mode=v.getMode();let x=v.getMaterial();x&&(w.material=i.materialIndexMap.get(x)),Object.keys(v.getExtras()).length&&(w.extras=v.getExtras());let A=v.getIndices();A&&(w.indices=i.accessorIndexMap.get(A));for(let S of v.listSemantics())w.attributes[S]=i.accessorIndexMap.get(v.getAttribute(S));for(let S of v.listTargets()){let T={};for(let N of S.listSemantics())T[N]=i.accessorIndexMap.get(S.getAttribute(N));w.targets=w.targets||[],w.targets.push(T)}return v.listTargets().length&&!m&&(m=v.listTargets().map(S=>S.getName())),w}),u.getWeights().length&&(h.weights=u.getWeights()),m&&(h.extras=h.extras||{},h.extras.targetNames=m),i.meshIndexMap.set(u,b),h}),a.cameras=r.listCameras().map((u,b)=>{let h=i.createPropertyDef(u);if(h.type=u.getType(),h.type===Da.Type.PERSPECTIVE){h.perspective={znear:u.getZNear(),zfar:u.getZFar(),yfov:u.getYFov()};let m=u.getAspectRatio();m!==null&&(h.perspective.aspectRatio=m)}else h.orthographic={znear:u.getZNear(),zfar:u.getZFar(),xmag:u.getXMag(),ymag:u.getYMag()};return i.cameraIndexMap.set(u,b),h}),a.nodes=r.listNodes().map((u,b)=>{let h=i.createPropertyDef(u);return _e.eq(u.getTranslation(),[0,0,0])||(h.translation=u.getTranslation()),_e.eq(u.getRotation(),[0,0,0,1])||(h.rotation=u.getRotation()),_e.eq(u.getScale(),[1,1,1])||(h.scale=u.getScale()),u.getWeights().length&&(h.weights=u.getWeights()),i.nodeIndexMap.set(u,b),h}),a.skins=r.listSkins().map((u,b)=>{let h=i.createPropertyDef(u),m=u.getInverseBindMatrices();m&&(h.inverseBindMatrices=i.accessorIndexMap.get(m));let v=u.getSkeleton();return v&&(h.skeleton=i.nodeIndexMap.get(v)),h.joints=u.listJoints().map(w=>i.nodeIndexMap.get(w)),i.skinIndexMap.set(u,b),h}),r.listNodes().forEach((u,b)=>{let h=a.nodes[b],m=u.getMesh();m&&(h.mesh=i.meshIndexMap.get(m));let v=u.getCamera();v&&(h.camera=i.cameraIndexMap.get(v));let w=u.getSkin();w&&(h.skin=i.skinIndexMap.get(w)),u.listChildren().length>0&&(h.children=u.listChildren().map(x=>i.nodeIndexMap.get(x)))}),a.animations=r.listAnimations().map((u,b)=>{let h=i.createPropertyDef(u),m=new Map;return h.samplers=u.listSamplers().map((v,w)=>{let x=i.createPropertyDef(v);return x.input=i.accessorIndexMap.get(v.getInput()),x.output=i.accessorIndexMap.get(v.getOutput()),x.interpolation=v.getInterpolation(),m.set(v,w),x}),h.channels=u.listChannels().map(v=>{let w=i.createPropertyDef(v);return w.sampler=m.get(v.getSampler()),w.target={node:i.nodeIndexMap.get(v.getTargetNode()),path:v.getTargetPath()},w}),i.animationIndexMap.set(u,b),h}),a.scenes=r.listScenes().map((u,b)=>{let h=i.createPropertyDef(u);return h.nodes=u.listChildren().map(m=>i.nodeIndexMap.get(m)),i.sceneIndexMap.set(u,b),h});let g=r.getDefaultScene();return g&&(a.scene=r.listScenes().indexOf(g)),a.extensionsUsed=l.map(u=>u.extensionName),a.extensionsRequired=d.map(u=>u.extensionName),l.forEach(u=>u.write(i)),Ly(a),n}};function Ly(t){let e=[];for(let s in t){let r=t[s];(Array.isArray(r)&&r.length===0||r===null||r===""||r&&typeof r=="object"&&Object.keys(r).length===0)&&e.push(s)}for(let s of e)delete t[s]}var jy=class{_logger=La.DEFAULT_INSTANCE;_extensions=new Set;_dependencies={};_vertexLayout="interleaved";_strictResources=!0;lastReadBytes=0;lastWriteBytes=0;setLogger(t){return this._logger=t,this}registerExtensions(t){for(let e of t)this._extensions.add(e),e.register();return this}registerDependencies(t){return Object.assign(this._dependencies,t),this}setVertexLayout(t){return this._vertexLayout=t,this}setStrictResources(t){return this._strictResources=t,this}async read(t){return await this.readJSON(await this.readAsJSON(t))}async readAsJSON(t){let e=await this.readURI(t,"view");this.lastReadBytes=e.byteLength;let s=bd(e)?this._binaryToJSON(e):{json:JSON.parse(re.decodeText(e)),resources:{}};return await this._readResourcesExternal(s,this.dirname(t)),this._readResourcesInternal(s),s}async readJSON(t){return t=this._copyJSON(t),this._readResourcesInternal(t),Iy.read(t,{extensions:Array.from(this._extensions),dependencies:this._dependencies,logger:this._logger})}async binaryToJSON(t){let e=this._binaryToJSON(re.assertView(t));this._readResourcesInternal(e);let s=e.json;if(s.buffers&&s.buffers.some(r=>Dy(e,r)))throw new Error("Cannot resolve external buffers with binaryToJSON().");if(s.images&&s.images.some(r=>Uy(e,r)))throw new Error("Cannot resolve external images with binaryToJSON().");return e}async readBinary(t){return this.readJSON(await this.binaryToJSON(re.assertView(t)))}async writeJSON(t,e={}){if(e.format==="GLB"&&t.getRoot().listBuffers().length>1)throw new Error("GLB must have 0\u20131 buffers.");return Fy.write(t,{format:e.format||"GLTF",basename:e.basename||"",logger:this._logger,vertexLayout:this._vertexLayout,dependencies:{...this._dependencies},extensions:Array.from(this._extensions)})}async writeBinary(t){let{json:e,resources:s}=await this.writeJSON(t,{format:"GLB"}),r=new Uint32Array([1179937895,2,12]),a=JSON.stringify(e),n=re.pad(re.encodeText(a),32),i=re.toView(new Uint32Array([n.byteLength,1313821514])),o=re.concat([i,n]);r[r.length-1]+=o.byteLength;let c=Object.values(s)[0];if(!c||!c.byteLength)return re.concat([re.toView(r),o]);let l=re.pad(c,0),d=re.toView(new Uint32Array([l.byteLength,5130562])),f=re.concat([d,l]);return r[r.length-1]+=f.byteLength,re.concat([re.toView(r),o,f])}async _readResourcesExternal(t,e){let s=t.json.images||[],r=t.json.buffers||[],a=[...s,...r].map(async n=>{let i=n.uri;if(!i||i.match(/data:/))return Promise.resolve();try{t.resources[i]=await this.readURI(this.resolve(e,i),"view"),this.lastReadBytes+=t.resources[i].byteLength}catch(o){if(!this._strictResources&&s.includes(n))this._logger.warn(`Failed to load image URI, "${i}". ${o}`),t.resources[i]=null;else throw o}});await Promise.all(a)}_readResourcesInternal(t){function e(s){if(s.uri){if(s.uri in t.resources){re.assertView(t.resources[s.uri]);return}if(s.uri.match(/data:/)){let r=`__${wy()}.${Ps.extension(s.uri)}`;t.resources[r]=re.createBufferFromDataURI(s.uri),s.uri=r}}}(t.json.images||[]).forEach(s=>{if(s.bufferView===void 0&&s.uri===void 0)throw new Error("Missing resource URI or buffer view.");e(s)}),(t.json.buffers||[]).forEach(e)}_copyJSON(t){let{images:e,buffers:s}=t.json;return t={json:{...t.json},resources:{...t.resources}},e&&(t.json.images=e.map(r=>({...r}))),s&&(t.json.buffers=s.map(r=>({...r}))),t}_binaryToJSON(t){if(!bd(t))throw new Error("Invalid glTF 2.0 binary.");let e=new Uint32Array(t.buffer,t.byteOffset+12,2);if(e[1]!==1313821514)throw new Error("Missing required GLB JSON chunk.");let s=20,r=e[0],a=re.decodeText(re.toView(t,s,r)),n=JSON.parse(a),i=s+r;if(t.byteLength<=i)return{json:n,resources:{}};let o=new Uint32Array(t.buffer,t.byteOffset+i,2);if(o[1]!==5130562)return{json:n,resources:{}};let c=o[0],l=re.toView(t,i+8,c);return{json:n,resources:{[zt]:l}}}};function Dy(t,e){return e.uri!==void 0&&!(e.uri in t.resources)}function Uy(t,e){return e.uri!==void 0&&!(e.uri in t.resources)&&e.bufferView===void 0}function bd(t){if(t.byteLength<3*Uint32Array.BYTES_PER_ELEMENT)return!1;let e=new Uint32Array(t.buffer,t.byteOffset,3);return e[0]===1179937895&&e[1]===2}var Pd=class extends jy{_fetchConfig;constructor(t=Qi.DEFAULT_INIT){super(),this._fetchConfig=t}async readURI(t,e){let s=await fetch(t,this._fetchConfig);switch(e){case"view":return new Uint8Array(await s.arrayBuffer());case"text":return s.text()}}resolve(t,e){return Qi.resolve(t,e)}dirname(t){return Qi.dirname(t)}};function zy(){return{vkFormat:0,typeSize:1,pixelWidth:0,pixelHeight:0,pixelDepth:0,layerCount:0,faceCount:1,levelCount:0,supercompressionScheme:0,levels:[],dataFormatDescriptor:[{vendorId:0,descriptorType:0,versionNumber:2,colorModel:0,colorPrimaries:1,transferFunction:2,flags:0,texelBlockDimension:[0,0,0,0],bytesPlane:[0,0,0,0,0,0,0,0],samples:[]}],keyValue:{},globalData:null}}var vs=class{constructor(e,s,r,a){this._dataView=void 0,this._littleEndian=void 0,this._offset=void 0,this._dataView=new DataView(e.buffer,e.byteOffset+s,r),this._littleEndian=a,this._offset=0}_nextUint8(){let e=this._dataView.getUint8(this._offset);return this._offset+=1,e}_nextUint16(){let e=this._dataView.getUint16(this._offset,this._littleEndian);return this._offset+=2,e}_nextUint32(){let e=this._dataView.getUint32(this._offset,this._littleEndian);return this._offset+=4,e}_nextUint64(){let e=this._dataView.getUint32(this._offset,this._littleEndian),s=this._dataView.getUint32(this._offset+4,this._littleEndian),r=e+2**32*s;return this._offset+=8,r}_nextInt32(){let e=this._dataView.getInt32(this._offset,this._littleEndian);return this._offset+=4,e}_nextUint8Array(e){let s=new Uint8Array(this._dataView.buffer,this._dataView.byteOffset+this._offset,e);return this._offset+=e,s}_skip(e){return this._offset+=e,this}_scan(e,s=0){let r=this._offset,a=0;for(;this._dataView.getUint8(this._offset)!==s&&a<e;)a++,this._offset++;return a<e&&this._offset++,new Uint8Array(this._dataView.buffer,this._dataView.byteOffset+r,a)}};var hA=new Uint8Array([0]),Je=[171,75,84,88,32,50,48,187,13,10,26,10];function Fd(t){return new TextDecoder().decode(t)}function Ua(t){let e=new Uint8Array(t.buffer,t.byteOffset,Je.length);if(e[0]!==Je[0]||e[1]!==Je[1]||e[2]!==Je[2]||e[3]!==Je[3]||e[4]!==Je[4]||e[5]!==Je[5]||e[6]!==Je[6]||e[7]!==Je[7]||e[8]!==Je[8]||e[9]!==Je[9]||e[10]!==Je[10]||e[11]!==Je[11])throw new Error("Missing KTX 2.0 identifier.");let s=zy(),r=17*Uint32Array.BYTES_PER_ELEMENT,a=new vs(t,Je.length,r,!0);s.vkFormat=a._nextUint32(),s.typeSize=a._nextUint32(),s.pixelWidth=a._nextUint32(),s.pixelHeight=a._nextUint32(),s.pixelDepth=a._nextUint32(),s.layerCount=a._nextUint32(),s.faceCount=a._nextUint32(),s.levelCount=a._nextUint32(),s.supercompressionScheme=a._nextUint32();let n=a._nextUint32(),i=a._nextUint32(),o=a._nextUint32(),c=a._nextUint32(),l=a._nextUint64(),d=a._nextUint64(),f=Math.max(s.levelCount,1)*3*8,p=new vs(t,Je.length+r,f,!0);for(let j=0,V=Math.max(s.levelCount,1);j<V;j++)s.levels.push({levelData:new Uint8Array(t.buffer,t.byteOffset+p._nextUint64(),p._nextUint64()),uncompressedByteLength:p._nextUint64()});let y=new vs(t,n,i,!0);y._skip(4);let g=y._nextUint16(),u=y._nextUint16(),b=y._nextUint16(),h=y._nextUint16(),m=y._nextUint8(),v=y._nextUint8(),w=y._nextUint8(),x=y._nextUint8(),A=[y._nextUint8(),y._nextUint8(),y._nextUint8(),y._nextUint8()],S=[y._nextUint8(),y._nextUint8(),y._nextUint8(),y._nextUint8(),y._nextUint8(),y._nextUint8(),y._nextUint8(),y._nextUint8()],N={vendorId:g,descriptorType:u,versionNumber:b,colorModel:m,colorPrimaries:v,transferFunction:w,flags:x,texelBlockDimension:A,bytesPlane:S,samples:[]},C=(h/4-6)/4;for(let j=0;j<C;j++){let V={bitOffset:y._nextUint16(),bitLength:y._nextUint8(),channelType:y._nextUint8(),samplePosition:[y._nextUint8(),y._nextUint8(),y._nextUint8(),y._nextUint8()],sampleLower:Number.NEGATIVE_INFINITY,sampleUpper:Number.POSITIVE_INFINITY};V.channelType&64?(V.sampleLower=y._nextInt32(),V.sampleUpper=y._nextInt32()):(V.sampleLower=y._nextUint32(),V.sampleUpper=y._nextUint32()),N.samples[j]=V}s.dataFormatDescriptor.length=0,s.dataFormatDescriptor.push(N);let R=new vs(t,o,c,!0);for(;R._offset<c;){let j=R._nextUint32(),V=R._scan(j),ee=Fd(V);if(s.keyValue[ee]=R._nextUint8Array(j-V.byteLength-1),ee.match(/^ktx/i)){let ge=Fd(s.keyValue[ee]);s.keyValue[ee]=ge.substring(0,ge.lastIndexOf("\0"))}let de=j%4?4-j%4:0;R._skip(de)}if(d<=0)return s;let O=new vs(t,l,d,!0),P=O._nextUint16(),F=O._nextUint16(),G=O._nextUint32(),Y=O._nextUint32(),z=O._nextUint32(),Q=O._nextUint32(),ae=[];for(let j=0,V=Math.max(s.levelCount,1);j<V;j++)ae.push({imageFlags:O._nextUint32(),rgbSliceByteOffset:O._nextUint32(),rgbSliceByteLength:O._nextUint32(),alphaSliceByteOffset:O._nextUint32(),alphaSliceByteLength:O._nextUint32()});let X=l+O._offset,te=X+G,ne=te+Y,me=ne+z,ue=new Uint8Array(t.buffer,t.byteOffset+X,G),ce=new Uint8Array(t.buffer,t.byteOffset+te,Y),Z=new Uint8Array(t.buffer,t.byteOffset+ne,z),B=new Uint8Array(t.buffer,t.byteOffset+me,Q);return s.globalData={endpointCount:P,selectorCount:F,imageDescs:ae,endpointsData:ue,selectorsData:ce,tablesData:Z,extendedData:B},s}var Kt="EXT_mesh_gpu_instancing",It="EXT_mesh_features",et="EXT_meshopt_compression",se="EXT_structural_metadata",za="EXT_texture_webp",Ga="EXT_texture_avif",Wy="KHR_accessor_float16",Xy="KHR_accessor_float64",Ce="KHR_draco_mesh_compression",Tt="KHR_lights_punctual",Vt="KHR_materials_anisotropy",Ht="KHR_materials_clearcoat",qt="KHR_materials_diffuse_transmission",Wt="KHR_materials_dispersion",Xt="KHR_materials_emissive_strength",$t="KHR_materials_ior",Yt="KHR_materials_iridescence",Jt="KHR_materials_pbrSpecularGlossiness",Qt="KHR_materials_sheen",Zt="KHR_materials_specular",es="KHR_materials_transmission",Fs="KHR_materials_unlit",ts="KHR_materials_volume",at="KHR_materials_variants",Ld="KHR_mesh_primitive_restart",jd="KHR_mesh_quantization",ss="KHR_node_visibility",Ka="KHR_texture_basisu",rs="KHR_texture_transform",ft="KHR_xmp_json_ld",$y=class extends ie{static EXTENSION_NAME=It;init(){this.extensionName=It,this.propertyType="FeatureID",this.parentTypes=["Features"]}getDefaults(){return Object.assign(super.getDefaults(),{nullFeatureId:null,label:"",attribute:null,texture:null,propertyTable:null})}getFeatureCount(){return this.get("featureCount")}setFeatureCount(t){return this.set("featureCount",t)}getNullFeatureID(){return this.get("nullFeatureId")}setNullFeatureID(t){return this.set("nullFeatureId",t)}getLabel(){return this.get("label")}setLabel(t){return this.set("label",t)}getAttribute(){return this.get("attribute")}setAttribute(t){return this.set("attribute",t)}getTexture(){return this.getRef("texture")}setTexture(t){return this.setRef("texture",t)}getPropertyTable(){return this.getRef("propertyTable")}setPropertyTable(t){return this.setRef("propertyTable",t)}},Yy=class extends ie{static EXTENSION_NAME=It;init(){this.extensionName=It,this.propertyType="FeatureIDTexture",this.parentTypes=["FeatureID"]}getDefaults(){let t=new Te(this.graph,"textureInfo");return t.setMinFilter(Te.MagFilter.NEAREST),t.setMagFilter(Te.MagFilter.NEAREST),Object.assign(super.getDefaults(),{channels:[0],texture:null,textureInfo:t})}getChannels(){return this.get("channels")}setChannels(t){return this.set("channels",t)}getTexture(){return this.getRef("texture")}setTexture(t){return this.setRef("texture",t)}getTextureInfo(){return this.getRef("texture")?this.getRef("textureInfo"):null}},Jy=class extends ie{static EXTENSION_NAME=It;init(){this.extensionName=It,this.propertyType="Features",this.parentTypes=[U.PRIMITIVE]}getDefaults(){return Object.assign(super.getDefaults(),{featureIds:new Se([])})}listFeatureIDs(){return this.listRefs("featureIds")}addFeatureID(t){return this.addRef("featureIds",t)}removeFeatureID(t){return this.removeRef("featureIds",t)}},yr=It,fo=class extends Me{extensionName=It;static EXTENSION_NAME=It;createFeatures(){return new Jy(this.document.getGraph())}createFeatureID(){return new $y(this.document.getGraph())}createFeatureIDTexture(){return new Yy(this.document.getGraph())}read(t){return(t.jsonDoc.json.meshes||[]).forEach((e,s)=>{(e.primitives||[]).forEach((r,a)=>{this._readPrimitive(t,s,r,a)})}),this}_readPrimitive(t,e,s,r){if(!s.extensions||!s.extensions[yr])return;let a=this.createFeatures(),n=s.extensions[yr];for(let i of n.featureIds){let o=Qy(this.document,this,t,i);a.addFeatureID(o)}t.meshes[e].listPrimitives()[r].setExtension(yr,a)}write(t){let e=t.jsonDoc.json.meshes;if(!e)return this;for(let s of this.document.getRoot().listMeshes()){let r=e[t.meshIndexMap.get(s)];s.listPrimitives().forEach((a,n)=>{let i=r.primitives[n];this._writePrimitive(t,a,i)})}return this}_writePrimitive(t,e,s){let r=e.getExtension(yr);if(!r)return;let a={featureIds:[]};r.listFeatureIDs().forEach(n=>{a.featureIds.push(e0(this.document,t,n))}),s.extensions=s.extensions||{},s.extensions[yr]=a}};function Qy(t,e,s,r){let a=e.createFeatureID().setFeatureCount(r.featureCount);r.nullFeatureId!==void 0&&a.setNullFeatureID(r.nullFeatureId),r.label!==void 0&&a.setLabel(r.label),r.attribute!==void 0&&a.setAttribute(r.attribute);let n=r.texture;if(n!==void 0){let i=Zy(e,s,n);a.setTexture(i)}if(r.propertyTable!==void 0){let i=t.getRoot().getExtension(se).listPropertyTables();a.setPropertyTable(i[r.propertyTable])}return a}function Zy(t,e,s){let r=t.createFeatureIDTexture(),{json:a}=e.jsonDoc;if(s.channels&&r.setChannels(s.channels),s.index!==void 0){let n=a.textures[s.index].source;r.setTexture(e.textures[n]),e.setTextureInfo(r.getTextureInfo(),s)}return r}function e0(t,e,s){let r=t.getRoot(),a={featureCount:s.getFeatureCount()};if(s.getNullFeatureID()!=null&&(a.nullFeatureId=s.getNullFeatureID()),s.getLabel()&&(a.label=s.getLabel()),s.getAttribute()!=null&&(a.attribute=s.getAttribute()),s.getTexture()){let n=s.getTexture(),i=n.getTexture(),o=n.getTextureInfo();a.texture=e.createTextureInfoDef(i,o);let c=n.getChannels();_e.eq(c,[0])||(a.texture.channels=c)}if(s.getPropertyTable()){let n=r.getExtension(se),i=s.getPropertyTable();a.propertyTable=n.listPropertyTables().indexOf(i)}return a}var co="INSTANCE_ATTRIBUTE",t0=class extends ie{static EXTENSION_NAME=Kt;init(){this.extensionName=Kt,this.propertyType="InstancedMesh",this.parentTypes=[U.NODE]}getDefaults(){return Object.assign(super.getDefaults(),{attributes:new Fe})}getAttribute(t){return this.getRefMap("attributes",t)}setAttribute(t,e){return this.setRefMap("attributes",t,e,{usage:co})}listAttributes(){return this.listRefMapValues("attributes")}listSemantics(){return this.listRefMapKeys("attributes")}},s0=class extends Me{static EXTENSION_NAME=Kt;extensionName=Kt;prewriteTypes=[U.ACCESSOR];createInstancedMesh(){return new t0(this.document.getGraph())}read(t){return(t.jsonDoc.json.nodes||[]).forEach((e,s)=>{if(!e.extensions||!e.extensions.EXT_mesh_gpu_instancing)return;let r=e.extensions[Kt],a=this.createInstancedMesh();for(let n in r.attributes)a.setAttribute(n,t.accessors[r.attributes[n]]);t.nodes[s].setExtension(Kt,a)}),this}prewrite(t){t.accessorUsageGroupedByParent.add(co);for(let e of this.properties)for(let s of e.listAttributes())t.addAccessorToUsageGroup(s,co);return this}write(t){let e=t.jsonDoc;return this.document.getRoot().listNodes().forEach(s=>{let r=s.getExtension(Kt);if(r){let a=t.nodeIndexMap.get(s),n=e.json.nodes[a],i={attributes:{}};r.listSemantics().forEach(o=>{let c=r.getAttribute(o);i.attributes[o]=t.accessorIndexMap.get(c)}),n.extensions=n.extensions||{},n.extensions[Kt]=i}}),this}},r0=(function(t){return t.QUANTIZE="quantize",t.FILTER="filter",t})({});function a0(t){return!t.extensions||!t.extensions.EXT_meshopt_compression?!1:!!t.extensions[et].fallback}var{BYTE:n0,SHORT:Dd,FLOAT:i0}=J.ComponentType,{encodeNormalizedInt:Ud,decodeNormalizedInt:lo}=_e;function o0(t,e,s,r){let{filter:a,bits:n}=r,i={array:t.getArray(),byteStride:t.getElementSize()*t.getComponentSize(),componentType:t.getComponentType(),normalized:t.getNormalized()};if(s!=="ATTRIBUTES")return i;if(a!=="NONE"){let o=t.getNormalized()?c0(t):new Float32Array(i.array);switch(a){case"EXPONENTIAL":i.byteStride=t.getElementSize()*4,i.componentType=i0,i.normalized=!1,i.array=e.encodeFilterExp(o,t.getCount(),i.byteStride,n);break;case"OCTAHEDRAL":i.byteStride=n>8?8:4,i.componentType=n>8?Dd:n0,i.normalized=!0,o=t.getElementSize()===3?d0(o):o,i.array=e.encodeFilterOct(o,t.getCount(),i.byteStride,n);break;case"QUATERNION":i.byteStride=8,i.componentType=Dd,i.normalized=!0,i.array=e.encodeFilterQuat(o,t.getCount(),i.byteStride,n);break;default:throw new Error("Invalid filter.")}i.min=t.getMin([]),i.max=t.getMax([]),t.getNormalized()&&(i.min=i.min.map(c=>lo(c,t.getComponentType())),i.max=i.max.map(c=>lo(c,t.getComponentType()))),i.normalized&&(i.min=i.min.map(c=>Ud(c,i.componentType)),i.max=i.max.map(c=>Ud(c,i.componentType)))}else i.byteStride%4&&(i.array=l0(i.array,t.getElementSize()),i.byteStride=i.array.byteLength/t.getCount());return i}function c0(t){let e=t.getComponentType(),s=t.getArray(),r=new Float32Array(s.length);for(let a=0;a<s.length;a++)r[a]=lo(s[a],e);return r}function l0(t,e){let s=re.padNumber(t.BYTES_PER_ELEMENT*e)/t.BYTES_PER_ELEMENT,r=t.length/e,a=new t.constructor(r*s);for(let n=0;n*e<t.length;n++)for(let i=0;i<e;i++)a[n*s+i]=t[n*e+i];return a}function d0(t){let e=new Float32Array(t.length*4/3);for(let s=0,r=t.length/3;s<r;s++)e[s*4]=t[s*3],e[s*4+1]=t[s*3+1],e[s*4+2]=t[s*3+2];return e}function u0(t,e){return e===Ut.BufferViewUsage.ELEMENT_ARRAY_BUFFER?t.listParents().some(s=>s instanceof mr&&s.getMode()===mr.Mode.TRIANGLES)?"TRIANGLES":"INDICES":"ATTRIBUTES"}function f0(t,e){let s=e.getGraph().listParentEdges(t).filter(r=>!(r.getParent()instanceof no));for(let r of s){let a=r.getName(),n=r.getAttributes().key||"",i=r.getParent().propertyType===U.PRIMITIVE_TARGET;if(a==="indices")return{filter:"NONE"};if(a==="attributes"){if(n==="POSITION")return{filter:"NONE"};if(n==="TEXCOORD_0")return{filter:"NONE"};if(n.startsWith("JOINTS_"))return{filter:"NONE"};if(n.startsWith("WEIGHTS_"))return{filter:"NONE"};if(n==="NORMAL"||n==="TANGENT")return i?{filter:"NONE"}:{filter:"OCTAHEDRAL",bits:8}}if(a==="output"){let o=ru(t);return o==="rotation"?{filter:"QUATERNION",bits:16}:o==="translation"?{filter:"EXPONENTIAL",bits:12}:o==="scale"?{filter:"EXPONENTIAL",bits:12}:{filter:"NONE"}}if(a==="input")return{filter:"NONE"};if(a==="inverseBindMatrices")return{filter:"NONE"}}return{filter:"NONE"}}function ru(t){for(let e of t.listParents())if(e instanceof ja){for(let s of e.listParents())if(s instanceof ao)return s.getTargetPath()}return null}var zd={method:"quantize"},ho=class extends Me{extensionName=et;prereadTypes=[U.BUFFER,U.PRIMITIVE];prewriteTypes=[U.BUFFER,U.ACCESSOR];readDependencies=["meshopt.decoder"];writeDependencies=["meshopt.encoder"];static EXTENSION_NAME=et;static EncoderMethod=r0;_decoder=null;_decoderFallbackBufferMap=new Map;_encoder=null;_encoderOptions=zd;_encoderFallbackBuffer=null;_encoderBufferViews={};_encoderBufferViewData={};_encoderBufferViewAccessors={};install(t,e){return t==="meshopt.decoder"&&(this._decoder=e),t==="meshopt.encoder"&&(this._encoder=e),this}setEncoderOptions(t){return this._encoderOptions={...zd,...t},this}preread(t,e){if(!this._decoder){if(!this.isRequired())return this;throw new Error(`[${et}] Please install extension dependency, "meshopt.decoder".`)}if(!this._decoder.supported){if(!this.isRequired())return this;throw new Error(`[${et}]: Missing WASM support.`)}return e===U.BUFFER?this._prereadBuffers(t):e===U.PRIMITIVE&&this._prereadPrimitives(t),this}_prereadBuffers(t){let e=t.jsonDoc;(e.json.bufferViews||[]).forEach((s,r)=>{if(!s.extensions||!s.extensions.EXT_meshopt_compression)return;let a=s.extensions[et],n=a.byteOffset||0,i=a.byteLength||0,o=a.count,c=a.byteStride,l=new Uint8Array(o*c),d=e.json.buffers[a.buffer],f=d.uri?e.resources[d.uri]:e.resources[zt],p=re.toView(f,n,i);this._decoder.decodeGltfBuffer(l,o,c,p,a.mode,a.filter),t.bufferViews[r]=l})}_prereadPrimitives(t){let e=t.jsonDoc;(e.json.bufferViews||[]).forEach(s=>{if(!s.extensions||!s.extensions.EXT_meshopt_compression)return;let r=s.extensions[et],a=t.buffers[r.buffer],n=t.buffers[s.buffer],i=e.json.buffers[s.buffer];a0(i)&&this._decoderFallbackBufferMap.set(n,a)})}read(t){if(!this.isRequired())return this;for(let[e,s]of this._decoderFallbackBufferMap){for(let r of e.listParents())r instanceof J&&r.swap(e,s);e.dispose()}return this}prewrite(t,e){return e===U.ACCESSOR?this._prewriteAccessors(t):e===U.BUFFER&&this._prewriteBuffers(t),this}_prewriteAccessors(t){let e=t.jsonDoc.json,s=this._encoder,r=this._encoderOptions,a=this.document.getGraph(),n=this.document.createBuffer(),i=this.document.getRoot().listBuffers().indexOf(n),o=1,c=new Map,l=d=>{for(let f of a.listParents(d)){if(f.propertyType===U.ROOT)continue;let p=c.get(d);return p===void 0&&c.set(d,p=o++),p}return-1};this._encoderFallbackBuffer=n,this._encoderBufferViews={},this._encoderBufferViewData={},this._encoderBufferViewAccessors={};for(let d of this.document.getRoot().listAccessors()){if(ru(d)==="weights"||d.getSparse())continue;let f=t.getAccessorUsage(d),p=t.accessorUsageGroupedByParent.has(f)?l(d):null,y=u0(d,f),g=r.method==="filter"?f0(d,this.document):{filter:"NONE"},u=o0(d,s,y,g),{array:b,byteStride:h}=u,m=d.getBuffer();if(!m)throw new Error(`${et}: Missing buffer for accessor.`);let v=this.document.getRoot().listBuffers().indexOf(m),w=[f,p,y,g.filter,h,v].join(":"),x=this._encoderBufferViews[w],A=this._encoderBufferViewData[w],S=this._encoderBufferViewAccessors[w];(!x||!A)&&(S=this._encoderBufferViewAccessors[w]=[],A=this._encoderBufferViewData[w]=[],x=this._encoderBufferViews[w]={buffer:i,target:Ut.USAGE_TO_TARGET[f],byteOffset:0,byteLength:0,byteStride:f===Ut.BufferViewUsage.ARRAY_BUFFER?h:void 0,extensions:{[et]:{buffer:v,byteOffset:0,byteLength:0,mode:y,filter:g.filter!=="NONE"?g.filter:void 0,byteStride:h,count:0}}});let T=t.createAccessorDef(d);T.componentType=u.componentType,T.normalized=u.normalized,T.byteOffset=x.byteLength,T.min&&u.min&&(T.min=u.min),T.max&&u.max&&(T.max=u.max),t.accessorIndexMap.set(d,e.accessors.length),e.accessors.push(T),S.push(T),A.push(new Uint8Array(b.buffer,b.byteOffset,b.byteLength)),x.byteLength+=b.byteLength,x.extensions.EXT_meshopt_compression.count+=d.getCount()}}_prewriteBuffers(t){let e=this._encoder;for(let s in this._encoderBufferViews){let r=this._encoderBufferViews[s],a=this._encoderBufferViewData[s],n=this.document.getRoot().listBuffers()[r.extensions[et].buffer],i=t.otherBufferViews.get(n)||[],{count:o,byteStride:c,mode:l}=r.extensions[et],d=re.concat(a),f=e.encodeGltfBuffer(d,o,c,l),p=re.pad(f);r.extensions[et].byteLength=f.byteLength,a.length=0,a.push(p),i.push(p),t.otherBufferViews.set(n,i)}}write(t){let e=0;for(let n in this._encoderBufferViews){let i=this._encoderBufferViews[n],o=this._encoderBufferViewData[n][0],c=t.otherBufferViewsIndexMap.get(o),l=this._encoderBufferViewAccessors[n];for(let y of l)y.bufferView=c;let d=t.jsonDoc.json.bufferViews[c],f=d.byteOffset||0;Object.assign(d,i),d.byteOffset=e;let p=d.extensions[et];p.byteOffset=f,e+=re.padNumber(i.byteLength)}let s=this._encoderFallbackBuffer,r=t.bufferIndexMap.get(s),a=t.jsonDoc.json.buffers[r];return a.byteLength=e,a.extensions={[et]:{fallback:!0}},s.dispose(),this}},h0=class extends ie{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="StructuralMetadata",this.parentTypes=[U.ROOT]}getDefaults(){return Object.assign(super.getDefaults(),{schema:null,schemaUri:"",propertyTables:new ze,propertyTextures:new ze,propertyAttributes:new ze})}getSchema(){return this.getRef("schema")}setSchema(t){return this.setRef("schema",t)}getSchemaUri(){return this.get("schemaUri")}setSchemaUri(t){return this.set("schemaUri",t)}listPropertyTables(){return this.listRefs("propertyTables")}addPropertyTable(t){return this.addRef("propertyTables",t)}removePropertyTable(t){return this.removeRef("propertyTables",t)}listPropertyTextures(){return this.listRefs("propertyTextures")}addPropertyTexture(t){return this.addRef("propertyTextures",t)}removePropertyTexture(t){return this.removeRef("propertyTextures",t)}listPropertyAttributes(){return this.listRefs("propertyAttributes")}addPropertyAttribute(t){return this.addRef("propertyAttributes",t)}removePropertyAttribute(t){return this.removeRef("propertyAttributes",t)}},p0=class extends ie{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="Schema",this.parentTypes=["StructuralMetadata"]}getDefaults(){return Object.assign(super.getDefaults(),{description:"",version:"",classes:new Fe,enums:new Fe})}getId(){return this.get("id")}setId(t){return this.set("id",t)}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}getVersion(){return this.get("version")}setVersion(t){return this.set("version",t)}setClass(t,e){return this.setRefMap("classes",t,e)}getClass(t){return this.getRefMap("classes",t)}listClassKeys(){return this.listRefMapKeys("classes")}listClassValues(){return this.listRefMapValues("classes")}setEnum(t,e){return this.setRefMap("enums",t,e)}getEnum(t){return this.getRefMap("enums",t)}listEnumKeys(){return this.listRefMapKeys("enums")}listEnumValues(){return this.listRefMapValues("enums")}},b0=class extends ie{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="Class",this.parentTypes=["Schema"]}getDefaults(){return Object.assign(super.getDefaults(),{description:"",properties:new Fe})}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}setProperty(t,e){return this.setRefMap("properties",t,e)}getProperty(t){return this.getRefMap("properties",t)}listPropertyKeys(){return this.listRefMapKeys("properties")}listPropertyValues(){return this.listRefMapValues("properties")}},g0=class extends ie{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="ClassProperty",this.parentTypes=["Class"]}getDefaults(){return Object.assign(super.getDefaults(),{description:"",componentType:null,enumType:null,array:null,count:null,normalized:null,offset:null,scale:null,max:null,min:null,required:null,noData:null,default:null})}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}getType(){return this.get("type")}setType(t){return this.set("type",t)}getComponentType(){return this.get("componentType")}setComponentType(t){return this.set("componentType",t)}getEnumType(){return this.get("enumType")}setEnumType(t){return this.set("enumType",t)}getArray(){return this.get("array")}setArray(t){return this.set("array",t)}getCount(){return this.get("count")}setCount(t){return this.set("count",t)}getNormalized(){return this.get("normalized")}setNormalized(t){return this.set("normalized",t)}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getMax(){return this.get("max")}setMax(t){return this.set("max",t)}getMin(){return this.get("min")}setMin(t){return this.set("min",t)}getRequired(){return this.get("required")}setRequired(t){return this.set("required",t)}getNoData(){return this.get("noData")}setNoData(t){return this.set("noData",t)}getDefault(){return this.get("default")}setDefault(t){return this.set("default",t)}},m0=class extends ie{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="Enum",this.parentTypes=["Schema"]}getDefaults(){return Object.assign(super.getDefaults(),{description:"",valueType:"UINT16",values:new ze})}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}getValueType(){return this.get("valueType")}setValueType(t){return this.set("valueType",t)}listValues(){return this.listRefs("values")}addEnumValue(t){return this.addRef("values",t)}removeEnumValue(t){return this.removeRef("values",t)}},y0=class extends ie{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="EnumValue",this.parentTypes=["Enum"]}getDefaults(){return Object.assign(super.getDefaults(),{description:null})}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}getValue(){return this.get("value")}setValue(t){return this.set("value",t)}},v0=class extends ie{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="PropertyTable",this.parentTypes=["StructuralMetadata"]}getDefaults(){return Object.assign(super.getDefaults(),{properties:new Fe})}getClass(){return this.get("class")}setClass(t){return this.set("class",t)}getCount(){return this.get("count")}setCount(t){return this.set("count",t)}setProperty(t,e){return this.setRefMap("properties",t,e)}getProperty(t){return this.getRefMap("properties",t)}listPropertyKeys(){return this.listRefMapKeys("properties")}listPropertyValues(){return this.listRefMapValues("properties")}},w0=class extends ie{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="PropertyTableProperty",this.parentTypes=["PropertyTable"]}getDefaults(){return Object.assign(super.getDefaults(),{arrayOffsets:null,stringOffsets:null,arrayOffsetType:null,stringOffsetType:null,offset:null,scale:null,max:null,min:null})}getValues(){return this.get("values")}setValues(t){return this.set("values",t)}getArrayOffsets(){return this.get("arrayOffsets")}setArrayOffsets(t){return this.set("arrayOffsets",t)}getStringOffsets(){return this.get("stringOffsets")}setStringOffsets(t){return this.set("stringOffsets",t)}getArrayOffsetType(){return this.get("arrayOffsetType")}setArrayOffsetType(t){return this.set("arrayOffsetType",t)}getStringOffsetType(){return this.get("stringOffsetType")}setStringOffsetType(t){return this.set("stringOffsetType",t)}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getMax(){return this.get("max")}setMax(t){return this.set("max",t)}getMin(){return this.get("min")}setMin(t){return this.set("min",t)}},x0=class extends ie{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="PropertyTexture",this.parentTypes=["StructuralMetadata"]}getDefaults(){return Object.assign(super.getDefaults(),{properties:new Fe})}getClass(){return this.get("class")}setClass(t){return this.set("class",t)}setProperty(t,e){return this.setRefMap("properties",t,e)}getProperty(t){return this.getRefMap("properties",t)}listPropertyKeys(){return this.listRefMapKeys("properties")}listPropertyValues(){return this.listRefMapValues("properties")}},M0=class extends ie{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="PropertyTextureProperty",this.parentTypes=["PropertyTexture"]}getDefaults(){let t=new Te(this.graph,"textureInfo");return t.setMinFilter(Te.MagFilter.NEAREST),t.setMagFilter(Te.MagFilter.NEAREST),Object.assign(super.getDefaults(),{channels:[0],texture:null,textureInfo:t,offset:null,scale:null,max:null,min:null})}getChannels(){return this.get("channels")}setChannels(t){return this.set("channels",t)}getTexture(){return this.getRef("texture")}setTexture(t){return this.setRef("texture",t)}getTextureInfo(){return this.getRef("texture")?this.getRef("textureInfo"):null}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getMax(){return this.get("max")}setMax(t){return this.set("max",t)}getMin(){return this.get("min")}setMin(t){return this.set("min",t)}},k0=class extends ie{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="PropertyAttribute",this.parentTypes=["StructuralMetadata"]}getDefaults(){return Object.assign(super.getDefaults(),{properties:new Fe})}getClass(){return this.get("class")}setClass(t){return this.set("class",t)}setProperty(t,e){return this.setRefMap("properties",t,e)}getProperty(t){return this.getRefMap("properties",t)}listPropertyKeys(){return this.listRefMapKeys("properties")}listPropertyValues(){return this.listRefMapValues("properties")}},S0=class extends ie{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="PropertyAttributeProperty",this.parentTypes=["PropertyAttribute"]}getDefaults(){return Object.assign(super.getDefaults(),{offset:null,scale:null,max:null,min:null})}getAttribute(){return this.get("attribute")}setAttribute(t){return this.set("attribute",t)}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getMax(){return this.get("max")}setMax(t){return this.set("max",t)}getMin(){return this.get("min")}setMin(t){return this.set("min",t)}},E0=class extends ie{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="NodeStructuralMetadata",this.parentTypes=[U.NODE]}getDefaults(){return Object.assign(super.getDefaults(),{class:"",properties:{}})}getClass(){return this.get("class")}setClass(t){return this.set("class",t)}getProperties(){return this.get("properties")}setProperties(t){return this.set("properties",t)}},A0=class extends ie{static EXTENSION_NAME=se;init(){this.extensionName=se,this.propertyType="MeshPrimitiveStructuralMetadata",this.parentTypes=[U.PRIMITIVE]}getDefaults(){return Object.assign(super.getDefaults(),{propertyTextures:new ze,propertyAttributes:new ze})}listPropertyTextures(){return this.listRefs("propertyTextures")}addPropertyTexture(t){return this.addRef("propertyTextures",t)}removePropertyTexture(t){return this.removeRef("propertyTextures",t)}listPropertyAttributes(){return this.listRefs("propertyAttributes")}addPropertyAttribute(t){return this.addRef("propertyAttributes",t)}removePropertyAttribute(t){return this.removeRef("propertyAttributes",t)}},T0=class extends Me{extensionName=se;static EXTENSION_NAME=se;prewriteTypes=[U.BUFFER];prereadTypes=[U.SCENE];createStructuralMetadata(){return new h0(this.document.getGraph())}createSchema(){return new p0(this.document.getGraph())}createClass(){return new b0(this.document.getGraph())}createClassProperty(){return new g0(this.document.getGraph())}createEnum(){return new m0(this.document.getGraph())}createEnumValue(){return new y0(this.document.getGraph())}createPropertyTable(){return new v0(this.document.getGraph())}createPropertyTableProperty(){return new w0(this.document.getGraph())}createPropertyTexture(){return new x0(this.document.getGraph())}createPropertyTextureProperty(){return new M0(this.document.getGraph())}createPropertyAttribute(){return new k0(this.document.getGraph())}createPropertyAttributeProperty(){return new S0(this.document.getGraph())}createNodeStructuralMetadata(){return new E0(this.document.getGraph())}createMeshPrimitiveStructuralMetadata(){return new A0(this.document.getGraph())}read(t){return this}preread(t){let e=this.document.getRoot(),{json:s}=t.jsonDoc,r=s.extensions[se],a=I0(this,t,r);return e.setExtension(se,a),(s.meshes||[]).forEach((n,i)=>{let o=t.meshes[i].listPrimitives();(n.primitives||[]).forEach((c,l)=>{let d=o[l];this._readPrimitive(a,d,c)})}),(s.nodes||[]).forEach((n,i)=>{this._readNode(t.nodes[i],n)}),this}_readPrimitive(t,e,s){if(!s.extensions||!s.extensions.EXT_structural_metadata)return;let r=this.createMeshPrimitiveStructuralMetadata(),a=s.extensions[se],n=t.listPropertyTextures(),i=a.propertyTextures||[];for(let l of i){let d=n[l];r.addPropertyTexture(d)}let o=t.listPropertyAttributes(),c=a.propertyAttributes||[];for(let l of c){let d=o[l];r.addPropertyAttribute(d)}e.setExtension(se,r)}_readNode(t,e){if(!e.extensions||!e.extensions.EXT_structural_metadata)return;let s=e.extensions[se],r=this.createNodeStructuralMetadata().setClass(s.class).setProperties(s.properties);t.setExtension(se,r)}write(t){let e=this.document.getRoot(),s=e.getExtension(se);if(!s)return this;let r=t.jsonDoc.json,a=U0(t,s);r.extensions=r.extensions||{},r.extensions[se]=a;let n=e.listMeshes(),i=r.meshes;if(i)for(let l of n){let d=i[t.meshIndexMap.get(l)];l.listPrimitives().forEach((f,p)=>{let y=d.primitives[p];this._writePrimitive(s,f,y)})}let o=e.listNodes(),c=r.nodes;if(c)for(let l of o){let d=t.nodeIndexMap.get(l);this._writeNode(l,c[d])}return this}_writePrimitive(t,e,s){let r=e.getExtension(se);if(!r)return;let a=t.listPropertyTextures(),n=t.listPropertyAttributes(),i,o,c=r.listPropertyTextures();if(c.length>0){i=[];for(let f of c){let p=a.indexOf(f);if(p>=0)i.push(p);else throw new Error(`${se}: Invalid property texture in mesh primitive`)}}let l=r.listPropertyAttributes();if(l.length>0){o=[];for(let f of l){let p=n.indexOf(f);if(p>=0)o.push(p);else throw new Error(`${se}: Invalid property attribute in mesh primitive`)}}let d={propertyTextures:i,propertyAttributes:o};s.extensions=s.extensions||{},s.extensions[se]=d}_writeNode(t,e){let s=t.getExtension("EXT_structural_metadata");s&&(e.extensions=e.extensions||{},e.extensions[se]={class:s.getClass(),properties:s.getProperties()})}prewrite(t,e){return e===U.BUFFER&&this._prewriteBuffers(t),this}_prewriteBuffers(t){let e=this.document,s=e.getRoot().getExtension(se);t.jsonDoc.json.bufferViews||=[];for(let r of s.listPropertyTables())for(let a of r.listPropertyValues()){let n=Q0(e,t);n.push(a.getValues());let i=a.getArrayOffsets();i&&n.push(i);let o=a.getStringOffsets();o&&n.push(o)}}};function I0(t,e,s){let r=t.createStructuralMetadata();if(s.schema!==void 0){let o=_0(t,s.schema);r.setSchema(o)}else if(s.schemaUri){let o=s.schemaUri;r.setSchemaUri(o)}let a=s.propertyTextures||[];for(let o of a){let c=O0(t,e,o);r.addPropertyTexture(c)}let n=s.propertyTables||[];for(let o of n){let c=F0(t,e,o);r.addPropertyTable(c)}let i=s.propertyAttributes||[];for(let o of i){let c=j0(t,o);r.addPropertyAttribute(c)}return r}function _0(t,e){let s=t.createSchema().setId(e.id);e.name!==void 0&&s.setName(e.name),e.description!==void 0&&s.setDescription(e.description),e.version!==void 0&&s.setVersion(e.version);let r=e.classes||{};for(let n of Object.keys(r)){let i=r[n];s.setClass(n,R0(t,i))}let a=e.enums||{};for(let n of Object.keys(a))s.setEnum(n,C0(t,a[n]));return s}function R0(t,e){let s=t.createClass();e.name!==void 0&&s.setName(e.name),e.description!==void 0&&s.setDescription(e.description);let r=e.properties||{};for(let a of Object.keys(r)){let n=N0(t,r[a]);s.setProperty(a,n)}return s}function N0(t,e){let s=t.createClassProperty().setType(e.type);return e.name!==void 0&&s.setName(e.name),e.description!==void 0&&s.setDescription(e.description),e.componentType!==void 0&&s.setComponentType(e.componentType),e.enumType!==void 0&&s.setEnumType(e.enumType),e.array!==void 0&&s.setArray(e.array),e.count!==void 0&&s.setCount(e.count),e.normalized!==void 0&&s.setNormalized(e.normalized),e.offset!==void 0&&s.setOffset(e.offset),e.scale!==void 0&&s.setScale(e.scale),e.max!==void 0&&s.setMax(e.max),e.min!==void 0&&s.setMin(e.min),e.required!==void 0&&s.setRequired(e.required),e.noData!==void 0&&s.setNoData(e.noData),e.default!==void 0&&s.setDefault(e.default),s}function C0(t,e){let s=t.createEnum();e.name!==void 0&&s.setName(e.name),e.description!==void 0&&s.setDescription(e.description),e.valueType!==void 0&&s.setValueType(e.valueType);let r=e.values||{};for(let a of r)s.addEnumValue(B0(t,a));return s}function B0(t,e){let s=t.createEnumValue();return e.name!==void 0&&s.setName(e.name),e.description!==void 0&&s.setDescription(e.description),e.value!==void 0&&s.setValue(e.value),s}function O0(t,e,s){let r=t.createPropertyTexture();r.setClass(s.class),s.name!==void 0&&r.setName(s.name);let a=s.properties||{};for(let n of Object.keys(a)){let i=P0(t,e,a[n]);r.setProperty(n,i)}return r}function P0(t,e,s){let r=t.createPropertyTextureProperty(),a=e.jsonDoc.json.textures||[];s.channels&&r.setChannels(s.channels);let n=a[s.index].source;if(n!==void 0){let i=e.textures[n];r.setTexture(i);let o=r.getTextureInfo();o&&e.setTextureInfo(o,s)}return s.offset!==void 0&&r.setOffset(s.offset),s.scale!==void 0&&r.setScale(s.scale),s.max!==void 0&&r.setMax(s.max),s.min!==void 0&&r.setMin(s.min),r}function F0(t,e,s){let r=t.createPropertyTable().setClass(s.class).setCount(s.count);s.name!==void 0&&r.setName(s.name);let a=s.properties||{};for(let n of Object.keys(a)){let i=L0(t,e,a[n]);r.setProperty(n,i)}return r}function L0(t,e,s){let r=t.createPropertyTableProperty(),a=io(e,s.values);if(r.setValues(a),s.arrayOffsets!==void 0){let n=io(e,s.arrayOffsets);r.setArrayOffsets(n)}if(s.stringOffsets!==void 0){let n=io(e,s.stringOffsets);r.setStringOffsets(n)}return s.arrayOffsetType!==void 0&&r.setArrayOffsetType(s.arrayOffsetType),s.stringOffsetType!==void 0&&r.setStringOffsetType(s.stringOffsetType),s.offset!==void 0&&r.setOffset(s.offset),s.scale!==void 0&&r.setScale(s.scale),s.max!==void 0&&r.setMax(s.max),s.min!==void 0&&r.setMin(s.min),r}function j0(t,e){let s=t.createPropertyAttribute();s.setClass(e.class),e.name!==void 0&&s.setName(e.name);let r=e.properties||{};for(let a of Object.keys(r)){let n=D0(t,r[a]);s.setProperty(a,n)}return s}function D0(t,e){let s=t.createPropertyAttributeProperty();return s.setAttribute(e.attribute),e.offset!==void 0&&s.setOffset(e.offset),e.scale!==void 0&&s.setScale(e.scale),e.max!==void 0&&s.setMax(e.max),e.min!==void 0&&s.setMin(e.min),s}function U0(t,e){let s={},r=e.getSchema();r&&(s.schema=z0(r));let a=e.getSchemaUri();a&&(s.schemaUri=a);let n=e.listPropertyTables();if(n.length>0){let c=[];for(let l of n){let d=q0(t,l);c.push(d)}s.propertyTables=c}let i=e.listPropertyTextures();if(i.length>0){let c=[];for(let l of i){let d=Y0(t,l);c.push(d)}s.propertyTextures=c}let o=e.listPropertyAttributes();if(o.length>0){let c=[];for(let l of o){let d=X0(l);c.push(d)}s.propertyAttributes=c}return s}function z0(t){let e={id:t.getId()},s=t.listClassKeys();if(s.length>0){e.classes={};for(let a of s){let n=G0(t.getClass(a));e.classes[a]=n}}let r=t.listEnumKeys();if(r.length>0){e.enums={};for(let a of r){let n=V0(t.getEnum(a));e.enums[a]=n}}return t.getName()&&(e.name=t.getName()),t.getDescription()&&(e.description=t.getDescription()),t.getVersion()&&(e.version=t.getVersion()),e}function G0(t){let e={},s=t.listPropertyKeys();if(s.length>0){e.properties={};for(let r of s){let a=t.getProperty(r);e.properties[r]=K0(a)}}return t.getName()&&(e.name=t.getName()),t.getDescription()&&(e.description=t.getDescription()),e}function K0(t){let e={type:t.getType()};return t.getArray()&&(e.array=t.getArray()),t.getNormalized()&&(e.normalized=t.getNormalized()),t.getRequired()&&(e.required=t.getRequired()),t.getName()&&(e.name=t.getName()),t.getDescription()&&(e.description=t.getDescription()),t.getComponentType()!=null&&(e.componentType=t.getComponentType()),t.getEnumType()!=null&&(e.enumType=t.getEnumType()),t.getCount()!=null&&(e.count=t.getCount()),t.getOffset()!=null&&(e.offset=t.getOffset()),t.getScale()!=null&&(e.scale=t.getScale()),t.getMax()!=null&&(e.max=t.getMax()),t.getMin()!=null&&(e.min=t.getMin()),t.getNoData()!=null&&(e.noData=t.getNoData()),t.getDefault()!=null&&(e.default=t.getDefault()),e}function V0(t){let e={values:t.listValues().map(H0)};return t.getName()&&(e.name=t.getName()),t.getDescription()&&(e.description=t.getDescription()),t.getValueType()!=="UINT16"&&(e.valueType=t.getValueType()),e}function H0(t){let e={name:t.getName(),value:t.getValue()};return t.getDescription()&&(e.description=t.getDescription()),e}function q0(t,e){let s={class:e.getClass(),count:e.getCount()};e.getName()&&(s.name=e.getName());let r=e.listPropertyKeys();if(r.length>0){s.properties={};for(let a of r){let n=W0(t,e.getProperty(a));s.properties[a]=n}}return s}function W0(t,e){let s=e.getValues(),r={values:t.otherBufferViewsIndexMap.get(s)};if(e.getArrayOffsets()){let a=e.getArrayOffsets();r.arrayOffsets=t.otherBufferViewsIndexMap.get(a)}if(e.getStringOffsets()){let a=e.getStringOffsets();r.stringOffsets=t.otherBufferViewsIndexMap.get(a)}return e.getArrayOffsetType()!=null&&(r.arrayOffsetType=e.getArrayOffsetType()),e.getStringOffsetType()!=null&&(r.stringOffsetType=e.getStringOffsetType()),e.getOffset()!=null&&(r.offset=e.getOffset()),e.getScale()!=null&&(r.scale=e.getScale()),e.getMax()!=null&&(r.max=e.getMax()),e.getMin()!=null&&(r.min=e.getMin()),r}function X0(t){let e={class:t.getClass()};t.getName()&&(e.name=t.getName());let s=t.listPropertyKeys();if(s.length>0){e.properties={};for(let r of s){let a=$0(t.getProperty(r));e.properties[r]=a}}return e}function $0(t){let e={attribute:t.getAttribute()};return t.getOffset()!=null&&(e.offset=t.getOffset()),t.getScale()!=null&&(e.scale=t.getScale()),t.getMax()!=null&&(e.max=t.getMax()),t.getMin()!=null&&(e.min=t.getMin()),e}function Y0(t,e){let s={class:e.getClass()};e.getName()&&(s.name=e.getName());let r=e.listPropertyKeys();if(r.length>0){s.properties={};for(let a of r){let n=J0(t,e.getProperty(a));s.properties[a]=n}}return s}function J0(t,e){let s=e.getTexture(),r=e.getTextureInfo(),a=e.getChannels(),n=t.createTextureInfoDef(s,r);return _e.eq(a,[0])||(n.channels=a),e.getOffset()!=null&&(n.offset=e.getOffset()),e.getScale()!=null&&(n.scale=e.getScale()),e.getMax()!=null&&(n.max=e.getMax()),e.getMin()!=null&&(n.min=e.getMin()),n}function io(t,e){let s=t.jsonDoc,r=s.json.buffers||[],a=(s.json.bufferViews||[])[e],n=r[a.buffer],i=n.uri?s.resources[n.uri]:s.resources[zt],o=a.byteOffset||0,c=a.byteLength;return i.slice(o,o+c)}function Q0(t,e){let s=t.getRoot().listBuffers()[0],r=e.otherBufferViews.get(s);return r||(r=[],e.otherBufferViews.set(s,r)),r}var Z0=class{match(t){return t.length>=12&&re.decodeText(t.slice(4,12))==="ftypavif"}getSize(t){if(!this.match(t))return null;let e=new DataView(t.buffer,t.byteOffset,t.byteLength),s=Gd(e,0);if(!s)return null;let r=s.end;for(;s=Gd(e,r);)if(s.type==="meta")r=s.start+4;else if(s.type==="iprp"||s.type==="ipco")r=s.start;else{if(s.type==="ispe")return[e.getUint32(s.start+4),e.getUint32(s.start+8)];if(s.type==="mdat")break;r=s.end}return null}getChannels(t){return 4}},ev=class extends Me{extensionName=Ga;prereadTypes=[U.TEXTURE];static EXTENSION_NAME=Ga;static register(){mt.registerFormat("image/avif",new Z0)}preread(t){return(t.jsonDoc.json.textures||[]).forEach(e=>{e.extensions&&e.extensions.EXT_texture_avif&&(e.source=e.extensions[Ga].source)}),this}read(t){return this}write(t){let e=t.jsonDoc;return this.document.getRoot().listTextures().forEach(s=>{if(s.getMimeType()==="image/avif"){let r=t.imageIndexMap.get(s);(e.json.textures||[]).forEach(a=>{a.source===r&&(a.extensions=a.extensions||{},a.extensions[Ga]={source:a.source},delete a.source)})}}),this}};function Gd(t,e){if(t.byteLength<4+e)return null;let s=t.getUint32(e);return t.byteLength<s+e||s<8?null:{type:re.decodeText(new Uint8Array(t.buffer,t.byteOffset+e+4,4)),start:e+8,end:e+s}}var tv=class{match(t){return t.length>=12&&t[8]===87&&t[9]===69&&t[10]===66&&t[11]===80}getSize(t){let e=re.decodeText(t.slice(0,4)),s=re.decodeText(t.slice(8,12));if(e!=="RIFF"||s!=="WEBP")return null;let r=new DataView(t.buffer,t.byteOffset),a=12;for(;a<r.byteLength;){let n=re.decodeText(new Uint8Array([r.getUint8(a),r.getUint8(a+1),r.getUint8(a+2),r.getUint8(a+3)])),i=r.getUint32(a+4,!0);if(n==="VP8 ")return[r.getInt16(a+14,!0)&16383,r.getInt16(a+16,!0)&16383];if(n==="VP8L"){let o=r.getUint8(a+9),c=r.getUint8(a+10),l=r.getUint8(a+11),d=r.getUint8(a+12);return[1+((c&63)<<8|o),1+((d&15)<<10|l<<2|(c&192)>>6)]}a+=8+i+i%2}return null}getChannels(t){return 4}},sv=class extends Me{extensionName=za;prereadTypes=[U.TEXTURE];static EXTENSION_NAME=za;static register(){mt.registerFormat("image/webp",new tv)}preread(t){return(t.jsonDoc.json.textures||[]).forEach(e=>{e.extensions&&e.extensions.EXT_texture_webp&&(e.source=e.extensions[za].source)}),this}read(t){return this}write(t){let e=t.jsonDoc;return this.document.getRoot().listTextures().forEach(s=>{if(s.getMimeType()==="image/webp"){let r=t.imageIndexMap.get(s);(e.json.textures||[]).forEach(a=>{a.source===r&&(a.extensions=a.extensions||{},a.extensions[za]={source:a.source},delete a.source)})}}),this}},Kd=Wy,rv=class extends Me{extensionName=Kd;static EXTENSION_NAME=Kd;read(t){return this}write(t){return this}},Vd=Xy,av=class extends Me{extensionName=Vd;static EXTENSION_NAME=Vd;read(t){return this}write(t){return this}},je,au,nu;function nv(t,e){let s=new je.DecoderBuffer;try{if(s.Init(e,e.length),t.GetEncodedGeometryType(s)!==je.TRIANGULAR_MESH)throw new Error(`[${Ce}] Unknown geometry type.`);let r=new je.Mesh;if(!t.DecodeBufferToMesh(s,r).ok()||r.ptr===0)throw new Error(`[${Ce}] Decoding failure.`);return r}finally{je.destroy(s)}}function iv(t,e){let s=e.num_faces()*3,r,a;if(e.num_points()<=65534){let n=s*Uint16Array.BYTES_PER_ELEMENT;r=je._malloc(n),t.GetTrianglesUInt16Array(e,n,r),a=new Uint16Array(je.HEAPU16.buffer,r,s).slice()}else{let n=s*Uint32Array.BYTES_PER_ELEMENT;r=je._malloc(n),t.GetTrianglesUInt32Array(e,n,r),a=new Uint32Array(je.HEAPU32.buffer,r,s).slice()}return je._free(r),a}function ov(t,e,s,r){let a=nu[r.componentType],n=au[r.componentType],i=s.num_components(),o=e.num_points()*i,c=o*n.BYTES_PER_ELEMENT,l=je._malloc(c);t.GetAttributeDataArrayForAllPoints(e,s,a,c,l);let d=new n(je.HEAPF32.buffer,l,o).slice();return je._free(l),d}function cv(t){je=t,au={[J.ComponentType.FLOAT]:Float32Array,[J.ComponentType.UNSIGNED_INT]:Uint32Array,[J.ComponentType.UNSIGNED_SHORT]:Uint16Array,[J.ComponentType.UNSIGNED_BYTE]:Uint8Array,[J.ComponentType.SHORT]:Int16Array,[J.ComponentType.BYTE]:Int8Array},nu={[J.ComponentType.FLOAT]:je.DT_FLOAT32,[J.ComponentType.UNSIGNED_INT]:je.DT_UINT32,[J.ComponentType.UNSIGNED_SHORT]:je.DT_UINT16,[J.ComponentType.UNSIGNED_BYTE]:je.DT_UINT8,[J.ComponentType.SHORT]:je.DT_INT16,[J.ComponentType.BYTE]:je.DT_INT8}}var ot,lv=(function(t){return t[t.EDGEBREAKER=1]="EDGEBREAKER",t[t.SEQUENTIAL=0]="SEQUENTIAL",t})({}),iu={POSITION:14,NORMAL:10,COLOR:8,TEX_COORD:12,GENERIC:12},Hd={decodeSpeed:5,encodeSpeed:5,method:1,quantizationBits:iu,quantizationVolume:"mesh"};function dv(t){ot=t}function uv(t,e=Hd){let s={...Hd,...e};s.quantizationBits={...iu,...e.quantizationBits};let r=new ot.MeshBuilder,a=new ot.Mesh,n=new ot.ExpertEncoder(a),i={},o=new ot.DracoInt8Array,c=t.listTargets().length>0,l=!1;for(let u of t.listSemantics()){let b=t.getAttribute(u);if(b.getSparse()){l=!0;continue}let h=fv(u),m=hv(r,b.getComponentType(),a,ot[h],b.getCount(),b.getElementSize(),b.getArray());if(m===-1)throw new Error(`Error compressing "${u}" attribute.`);if(i[u]=m,s.quantizationVolume==="mesh"||u!=="POSITION")n.SetAttributeQuantization(m,s.quantizationBits[h]);else if(typeof s.quantizationVolume=="object"){let{quantizationVolume:v}=s,w=Math.max(v.max[0]-v.min[0],v.max[1]-v.min[1],v.max[2]-v.min[2]);n.SetAttributeExplicitQuantization(m,s.quantizationBits[h],b.getElementSize(),v.min,w)}else throw new Error("Invalid quantization volume state.")}let d=t.getIndices();if(!d)throw new uo("Primitive must have indices.");r.AddFacesToMesh(a,d.getCount()/3,d.getArray()),n.SetSpeedOptions(s.encodeSpeed,s.decodeSpeed),n.SetTrackEncodedProperties(!0),s.method===0||c||l?n.SetEncodingMethod(ot.MESH_SEQUENTIAL_ENCODING):n.SetEncodingMethod(ot.MESH_EDGEBREAKER_ENCODING);let f=n.EncodeToDracoBuffer(!(c||l),o);if(f<=0)throw new uo("Error applying Draco compression.");let p=new Uint8Array(f);for(let u=0;u<f;++u)p[u]=o.GetValue(u);let y=n.GetNumberOfEncodedPoints(),g=n.GetNumberOfEncodedFaces()*3;return ot.destroy(o),ot.destroy(a),ot.destroy(r),ot.destroy(n),{numVertices:y,numIndices:g,data:p,attributeIDs:i}}function fv(t){return t==="POSITION"?"POSITION":t==="NORMAL"?"NORMAL":t.startsWith("COLOR_")?"COLOR":t.startsWith("TEXCOORD_")?"TEX_COORD":"GENERIC"}function hv(t,e,s,r,a,n,i){switch(e){case J.ComponentType.UNSIGNED_BYTE:return t.AddUInt8Attribute(s,r,a,n,i);case J.ComponentType.BYTE:return t.AddInt8Attribute(s,r,a,n,i);case J.ComponentType.UNSIGNED_SHORT:return t.AddUInt16Attribute(s,r,a,n,i);case J.ComponentType.SHORT:return t.AddInt16Attribute(s,r,a,n,i);case J.ComponentType.UNSIGNED_INT:return t.AddUInt32Attribute(s,r,a,n,i);case J.ComponentType.FLOAT:return t.AddFloatAttribute(s,r,a,n,i);default:throw new Error(`Unexpected component type, "${e}".`)}}var uo=class extends Error{},pv=class extends Me{extensionName=Ce;prereadTypes=[U.PRIMITIVE];prewriteTypes=[U.ACCESSOR];readDependencies=["draco3d.decoder"];writeDependencies=["draco3d.encoder"];static EXTENSION_NAME=Ce;static EncoderMethod=lv;_decoderModule=null;_encoderModule=null;_encoderOptions={};install(t,e){return t==="draco3d.decoder"&&(this._decoderModule=e,cv(this._decoderModule)),t==="draco3d.encoder"&&(this._encoderModule=e,dv(this._encoderModule)),this}setEncoderOptions(t){return this._encoderOptions=t,this}preread(t){if(!this._decoderModule)throw new Error(`[${Ce}] Please install extension dependency, "draco3d.decoder".`);let e=this.document.getLogger(),s=t.jsonDoc,r=new Map;try{let a=s.json.meshes||[];for(let n of a)for(let i of n.primitives){if(!i.extensions||!i.extensions.KHR_draco_mesh_compression)continue;let o=i.extensions[Ce],[c,l]=r.get(o.bufferView)||[];if(!l||!c){let d=s.json.bufferViews[o.bufferView],f=s.json.buffers[d.buffer],p=f.uri?s.resources[f.uri]:s.resources[zt],y=d.byteOffset||0,g=d.byteLength,u=re.toView(p,y,g);c=new this._decoderModule.Decoder,l=nv(c,u),r.set(o.bufferView,[c,l]),e.debug(`[${Ce}] Decompressed ${u.byteLength} bytes.`)}for(let d in o.attributes){let f=t.jsonDoc.json.accessors[i.attributes[d]],p=c.GetAttributeByUniqueId(l,o.attributes[d]),y=ov(c,l,p,f);t.accessors[i.attributes[d]].setArray(y)}i.indices!==void 0&&t.accessors[i.indices].setArray(iv(c,l))}}finally{for(let[a,n]of Array.from(r.values()))this._decoderModule.destroy(a),this._decoderModule.destroy(n)}return this}read(t){return this}prewrite(t,e){if(!this._encoderModule)throw new Error(`[${Ce}] Please install extension dependency, "draco3d.encoder".`);let s=this.document.getLogger();s.debug(`[${Ce}] Compression options: ${JSON.stringify(this._encoderOptions)}`);let r=bv(this.document),a=new Map,n="mesh";this._encoderOptions.quantizationVolume==="scene"&&(this.document.getRoot().listScenes().length!==1?s.warn(`[${Ce}]: quantizationVolume=scene requires exactly 1 scene.`):n=yd(this.document.getRoot().listScenes().pop()));for(let i of Array.from(r.keys())){let o=r.get(i);if(!o)throw new Error("Unexpected primitive.");if(a.has(o)){a.set(o,a.get(o));continue}let c=i.getIndices(),l=t.jsonDoc.json.accessors,d;try{d=uv(i,{...this._encoderOptions,quantizationVolume:n})}catch(y){if(y instanceof uo){s.warn(`[${Ce}]: ${y.message} Skipping primitive compression.`);continue}throw y}a.set(o,d);let f=t.createAccessorDef(c);f.count=d.numIndices,t.accessorIndexMap.set(c,l.length),l.push(f),d.numVertices>65534&&J.getComponentSize(f.componentType)<=2?f.componentType=J.ComponentType.UNSIGNED_INT:d.numVertices>254&&J.getComponentSize(f.componentType)<=1&&(f.componentType=J.ComponentType.UNSIGNED_SHORT);for(let y of i.listSemantics()){let g=i.getAttribute(y);if(d.attributeIDs[y]===void 0)continue;let u=t.createAccessorDef(g);u.count=d.numVertices,t.accessorIndexMap.set(g,l.length),l.push(u)}let p=i.getAttribute("POSITION").getBuffer()||this.document.getRoot().listBuffers()[0];t.otherBufferViews.has(p)||t.otherBufferViews.set(p,[]),t.otherBufferViews.get(p).push(d.data)}return s.debug(`[${Ce}] Compressed ${r.size} primitives.`),t.extensionData[Ce]={primitiveHashMap:r,primitiveEncodingMap:a},this}write(t){let e=t.extensionData[Ce];for(let s of this.document.getRoot().listMeshes()){let r=t.jsonDoc.json.meshes[t.meshIndexMap.get(s)];for(let a=0;a<s.listPrimitives().length;a++){let n=s.listPrimitives()[a],i=r.primitives[a],o=e.primitiveHashMap.get(n);if(!o)continue;let c=e.primitiveEncodingMap.get(o);c&&(i.extensions=i.extensions||{},i.extensions[Ce]={bufferView:t.otherBufferViewsIndexMap.get(c.data),attributes:c.attributeIDs})}}if(!e.primitiveHashMap.size){let s=t.jsonDoc.json;s.extensionsUsed=(s.extensionsUsed||[]).filter(r=>r!==Ce),s.extensionsRequired=(s.extensionsRequired||[]).filter(r=>r!==Ce)}return this}};function bv(t){let e=t.getLogger(),s=new Set,r=new Set,a=0,n=0;for(let f of t.getRoot().listMeshes())for(let p of f.listPrimitives())p.getIndices()?p.getMode()!==mr.Mode.TRIANGLES?(r.add(p),n++):s.add(p):(r.add(p),a++);a>0&&e.warn(`[${Ce}] Skipping Draco compression of ${a} non-indexed primitives.`),n>0&&e.warn(`[${Ce}] Skipping Draco compression of ${n} non-TRIANGLES primitives.`);let i=t.getRoot().listAccessors(),o=new Map;for(let f=0;f<i.length;f++)o.set(i[f],f);let c=new Map,l=new Set,d=new Map;for(let f of Array.from(s)){let p=qd(f,o);if(l.has(p)){d.set(f,p);continue}if(c.has(f.getIndices())){let y=f.getIndices(),g=y.clone();o.set(g,t.getRoot().listAccessors().length-1),f.swap(y,g)}for(let y of f.listAttributes())if(c.has(y)){let g=y.clone();o.set(g,t.getRoot().listAccessors().length-1),f.swap(y,g)}p=qd(f,o),l.add(p),d.set(f,p),c.set(f.getIndices(),p);for(let y of f.listAttributes())c.set(y,p)}for(let f of Array.from(c.keys())){let p=new Set(f.listParents().map(y=>y.propertyType));if(p.size!==2||!p.has(U.PRIMITIVE)||!p.has(U.ROOT))throw new Error(`[${Ce}] Compressed accessors must only be used as indices or vertex attributes.`)}for(let f of Array.from(s)){let p=d.get(f),y=f.getIndices();if(c.get(y)!==p||f.listAttributes().some(g=>c.get(g)!==p))throw new Error(`[${Ce}] Draco primitives must share all, or no, accessors.`)}for(let f of Array.from(r)){let p=f.getIndices();if(c.has(p)||f.listAttributes().some(y=>c.has(y)))throw new Error(`[${Ce}] Accessor cannot be shared by compressed and uncompressed primitives.`)}return d}function qd(t,e){let s=[],r=t.getIndices();s.push(e.get(r));for(let a of t.listAttributes())s.push(e.get(a));return s.sort().join("|")}var Wd=class ou extends ie{static EXTENSION_NAME=Tt;static Type={POINT:"point",SPOT:"spot",DIRECTIONAL:"directional"};init(){this.extensionName=Tt,this.propertyType="Light",this.parentTypes=[U.NODE]}getDefaults(){return Object.assign(super.getDefaults(),{color:[1,1,1],intensity:1,type:ou.Type.POINT,range:null,innerConeAngle:0,outerConeAngle:Math.PI/4})}getColor(){return this.get("color")}setColor(e){return this.set("color",e)}getIntensity(){return this.get("intensity")}setIntensity(e){return this.set("intensity",e)}getType(){return this.get("type")}setType(e){return this.set("type",e)}getRange(){return this.get("range")}setRange(e){return this.set("range",e)}getInnerConeAngle(){return this.get("innerConeAngle")}setInnerConeAngle(e){return this.set("innerConeAngle",e)}getOuterConeAngle(){return this.get("outerConeAngle")}setOuterConeAngle(e){return this.set("outerConeAngle",e)}},gv=class extends Me{extensionName=Tt;static EXTENSION_NAME=Tt;createLight(t=""){return new Wd(this.document.getGraph(),t)}read(t){let e=t.jsonDoc;if(!e.json.extensions||!e.json.extensions.KHR_lights_punctual)return this;let s=(e.json.extensions.KHR_lights_punctual.lights||[]).map(r=>{let a=this.createLight().setName(r.name||"").setType(r.type);return r.extras&&a.setExtras(r.extras),r.color!==void 0&&a.setColor(r.color),r.intensity!==void 0&&a.setIntensity(r.intensity),r.range!==void 0&&a.setRange(r.range),r.spot?.innerConeAngle!==void 0&&a.setInnerConeAngle(r.spot.innerConeAngle),r.spot?.outerConeAngle!==void 0&&a.setOuterConeAngle(r.spot.outerConeAngle),a});return e.json.nodes.forEach((r,a)=>{if(!r.extensions||!r.extensions.KHR_lights_punctual)return;let n=r.extensions[Tt];t.nodes[a].setExtension(Tt,s[n.light])}),this}write(t){let e=t.jsonDoc;if(this.properties.size===0)return this;let s=[],r=new Map;for(let a of this.properties){let n=a,i=t.createPropertyDef(a);i.type=n.getType(),_e.eq(n.getColor(),[1,1,1])||(i.color=n.getColor()),n.getIntensity()!==1&&(i.intensity=n.getIntensity()),n.getRange()!=null&&(i.range=n.getRange()),n.getName()&&(i.name=n.getName()),n.getType()===Wd.Type.SPOT&&(i.spot={innerConeAngle:n.getInnerConeAngle(),outerConeAngle:n.getOuterConeAngle()}),s.push(i),r.set(n,s.length-1)}return this.document.getRoot().listNodes().forEach(a=>{let n=a.getExtension(Tt);if(n){let i=t.nodeIndexMap.get(a),o=e.json.nodes[i];o.extensions=o.extensions||{},o.extensions[Tt]={light:r.get(n)}}}),e.json.extensions=e.json.extensions||{},e.json.extensions[Tt]={lights:s},this}},{R:mv,G:yv,B:vv}=ut,wv=class extends ie{static EXTENSION_NAME=Vt;init(){this.extensionName=Vt,this.propertyType="Anisotropy",this.parentTypes=[U.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{anisotropyStrength:0,anisotropyRotation:0,anisotropyTexture:null,anisotropyTextureInfo:new Te(this.graph,"anisotropyTextureInfo")})}getAnisotropyStrength(){return this.get("anisotropyStrength")}setAnisotropyStrength(t){return this.set("anisotropyStrength",t)}getAnisotropyRotation(){return this.get("anisotropyRotation")}setAnisotropyRotation(t){return this.set("anisotropyRotation",t)}getAnisotropyTexture(){return this.getRef("anisotropyTexture")}getAnisotropyTextureInfo(){return this.getRef("anisotropyTexture")?this.getRef("anisotropyTextureInfo"):null}setAnisotropyTexture(t){return this.setRef("anisotropyTexture",t,{channels:mv|yv|vv})}},xv=class extends Me{static EXTENSION_NAME=Vt;extensionName=Vt;prereadTypes=[U.MESH];prewriteTypes=[U.MESH];createAnisotropy(){return new wv(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_anisotropy){let i=this.createAnisotropy();t.materials[n].setExtension(Vt,i);let o=a.extensions[Vt];if(o.extras&&i.setExtras(o.extras),o.anisotropyStrength!==void 0&&i.setAnisotropyStrength(o.anisotropyStrength),o.anisotropyRotation!==void 0&&i.setAnisotropyRotation(o.anisotropyRotation),o.anisotropyTexture!==void 0){let c=o.anisotropyTexture,l=t.textures[r[c.index].source];i.setAnisotropyTexture(l),t.setTextureInfo(i.getAnisotropyTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(Vt);if(r){let a=t.materialIndexMap.get(s),n=e.json.materials[a],i=t.createPropertyDef(r);if(n.extensions=n.extensions||{},n.extensions[Vt]=i,r.getAnisotropyStrength()>0&&(i.anisotropyStrength=r.getAnisotropyStrength()),r.getAnisotropyRotation()!==0&&(i.anisotropyRotation=r.getAnisotropyRotation()),r.getAnisotropyTexture()){let o=r.getAnisotropyTexture(),c=r.getAnisotropyTextureInfo();i.anisotropyTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:Xd,G:$d,B:Mv}=ut,kv=class extends ie{static EXTENSION_NAME=Ht;init(){this.extensionName=Ht,this.propertyType="Clearcoat",this.parentTypes=[U.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{clearcoatFactor:0,clearcoatTexture:null,clearcoatTextureInfo:new Te(this.graph,"clearcoatTextureInfo"),clearcoatRoughnessFactor:0,clearcoatRoughnessTexture:null,clearcoatRoughnessTextureInfo:new Te(this.graph,"clearcoatRoughnessTextureInfo"),clearcoatNormalScale:1,clearcoatNormalTexture:null,clearcoatNormalTextureInfo:new Te(this.graph,"clearcoatNormalTextureInfo")})}getClearcoatFactor(){return this.get("clearcoatFactor")}setClearcoatFactor(t){return this.set("clearcoatFactor",t)}getClearcoatTexture(){return this.getRef("clearcoatTexture")}getClearcoatTextureInfo(){return this.getRef("clearcoatTexture")?this.getRef("clearcoatTextureInfo"):null}setClearcoatTexture(t){return this.setRef("clearcoatTexture",t,{channels:Xd})}getClearcoatRoughnessFactor(){return this.get("clearcoatRoughnessFactor")}setClearcoatRoughnessFactor(t){return this.set("clearcoatRoughnessFactor",t)}getClearcoatRoughnessTexture(){return this.getRef("clearcoatRoughnessTexture")}getClearcoatRoughnessTextureInfo(){return this.getRef("clearcoatRoughnessTexture")?this.getRef("clearcoatRoughnessTextureInfo"):null}setClearcoatRoughnessTexture(t){return this.setRef("clearcoatRoughnessTexture",t,{channels:$d})}getClearcoatNormalScale(){return this.get("clearcoatNormalScale")}setClearcoatNormalScale(t){return this.set("clearcoatNormalScale",t)}getClearcoatNormalTexture(){return this.getRef("clearcoatNormalTexture")}getClearcoatNormalTextureInfo(){return this.getRef("clearcoatNormalTexture")?this.getRef("clearcoatNormalTextureInfo"):null}setClearcoatNormalTexture(t){return this.setRef("clearcoatNormalTexture",t,{channels:Xd|$d|Mv})}},Sv=class extends Me{static EXTENSION_NAME=Ht;extensionName=Ht;prereadTypes=[U.MESH];prewriteTypes=[U.MESH];createClearcoat(){return new kv(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_clearcoat){let i=this.createClearcoat();t.materials[n].setExtension(Ht,i);let o=a.extensions[Ht];if(o.extras&&i.setExtras(o.extras),o.clearcoatFactor!==void 0&&i.setClearcoatFactor(o.clearcoatFactor),o.clearcoatRoughnessFactor!==void 0&&i.setClearcoatRoughnessFactor(o.clearcoatRoughnessFactor),o.clearcoatTexture!==void 0){let c=o.clearcoatTexture,l=t.textures[r[c.index].source];i.setClearcoatTexture(l),t.setTextureInfo(i.getClearcoatTextureInfo(),c)}if(o.clearcoatRoughnessTexture!==void 0){let c=o.clearcoatRoughnessTexture,l=t.textures[r[c.index].source];i.setClearcoatRoughnessTexture(l),t.setTextureInfo(i.getClearcoatRoughnessTextureInfo(),c)}if(o.clearcoatNormalTexture!==void 0){let c=o.clearcoatNormalTexture,l=t.textures[r[c.index].source];i.setClearcoatNormalTexture(l),t.setTextureInfo(i.getClearcoatNormalTextureInfo(),c),c.scale!==void 0&&i.setClearcoatNormalScale(c.scale)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(Ht);if(r){let a=t.materialIndexMap.get(s),n=e.json.materials[a],i=t.createPropertyDef(r);if(n.extensions=n.extensions||{},n.extensions[Ht]=i,i.clearcoatFactor=r.getClearcoatFactor(),i.clearcoatRoughnessFactor=r.getClearcoatRoughnessFactor(),r.getClearcoatTexture()){let o=r.getClearcoatTexture(),c=r.getClearcoatTextureInfo();i.clearcoatTexture=t.createTextureInfoDef(o,c)}if(r.getClearcoatRoughnessTexture()){let o=r.getClearcoatRoughnessTexture(),c=r.getClearcoatRoughnessTextureInfo();i.clearcoatRoughnessTexture=t.createTextureInfoDef(o,c)}if(r.getClearcoatNormalTexture()){let o=r.getClearcoatNormalTexture(),c=r.getClearcoatNormalTextureInfo();i.clearcoatNormalTexture=t.createTextureInfoDef(o,c),r.getClearcoatNormalScale()!==1&&(i.clearcoatNormalTexture.scale=r.getClearcoatNormalScale())}}}),this}},{R:Ev,G:Av,B:Tv,A:Iv}=ut,_v=class extends ie{static EXTENSION_NAME=qt;init(){this.extensionName=qt,this.propertyType="DiffuseTransmission",this.parentTypes=[U.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{diffuseTransmissionFactor:0,diffuseTransmissionTexture:null,diffuseTransmissionTextureInfo:new Te(this.graph,"diffuseTransmissionTextureInfo"),diffuseTransmissionColorFactor:[1,1,1],diffuseTransmissionColorTexture:null,diffuseTransmissionColorTextureInfo:new Te(this.graph,"diffuseTransmissionColorTextureInfo")})}getDiffuseTransmissionFactor(){return this.get("diffuseTransmissionFactor")}setDiffuseTransmissionFactor(t){return this.set("diffuseTransmissionFactor",t)}getDiffuseTransmissionTexture(){return this.getRef("diffuseTransmissionTexture")}getDiffuseTransmissionTextureInfo(){return this.getRef("diffuseTransmissionTexture")?this.getRef("diffuseTransmissionTextureInfo"):null}setDiffuseTransmissionTexture(t){return this.setRef("diffuseTransmissionTexture",t,{channels:Iv})}getDiffuseTransmissionColorFactor(){return this.get("diffuseTransmissionColorFactor")}setDiffuseTransmissionColorFactor(t){return this.set("diffuseTransmissionColorFactor",t)}getDiffuseTransmissionColorTexture(){return this.getRef("diffuseTransmissionColorTexture")}getDiffuseTransmissionColorTextureInfo(){return this.getRef("diffuseTransmissionColorTexture")?this.getRef("diffuseTransmissionColorTextureInfo"):null}setDiffuseTransmissionColorTexture(t){return this.setRef("diffuseTransmissionColorTexture",t,{channels:Ev|Av|Tv})}},Rv=class extends Me{extensionName=qt;static EXTENSION_NAME=qt;createDiffuseTransmission(){return new _v(this.document.getGraph())}read(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_diffuse_transmission){let i=this.createDiffuseTransmission();t.materials[n].setExtension(qt,i);let o=a.extensions[qt];if(o.extras&&i.setExtras(o.extras),o.diffuseTransmissionFactor!==void 0&&i.setDiffuseTransmissionFactor(o.diffuseTransmissionFactor),o.diffuseTransmissionColorFactor!==void 0&&i.setDiffuseTransmissionColorFactor(o.diffuseTransmissionColorFactor),o.diffuseTransmissionTexture!==void 0){let c=o.diffuseTransmissionTexture,l=t.textures[r[c.index].source];i.setDiffuseTransmissionTexture(l),t.setTextureInfo(i.getDiffuseTransmissionTextureInfo(),c)}if(o.diffuseTransmissionColorTexture!==void 0){let c=o.diffuseTransmissionColorTexture,l=t.textures[r[c.index].source];i.setDiffuseTransmissionColorTexture(l),t.setTextureInfo(i.getDiffuseTransmissionColorTextureInfo(),c)}}}),this}write(t){let e=t.jsonDoc;for(let s of this.document.getRoot().listMaterials()){let r=s.getExtension(qt);if(!r)continue;let a=t.materialIndexMap.get(s),n=e.json.materials[a],i=t.createPropertyDef(r);if(n.extensions=n.extensions||{},n.extensions[qt]=i,i.diffuseTransmissionFactor=r.getDiffuseTransmissionFactor(),i.diffuseTransmissionColorFactor=r.getDiffuseTransmissionColorFactor(),r.getDiffuseTransmissionTexture()){let o=r.getDiffuseTransmissionTexture(),c=r.getDiffuseTransmissionTextureInfo();i.diffuseTransmissionTexture=t.createTextureInfoDef(o,c)}if(r.getDiffuseTransmissionColorTexture()){let o=r.getDiffuseTransmissionColorTexture(),c=r.getDiffuseTransmissionColorTextureInfo();i.diffuseTransmissionColorTexture=t.createTextureInfoDef(o,c)}}return this}},Nv=class extends ie{static EXTENSION_NAME=Wt;init(){this.extensionName=Wt,this.propertyType="Dispersion",this.parentTypes=[U.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{dispersion:0})}getDispersion(){return this.get("dispersion")}setDispersion(t){return this.set("dispersion",t)}},Cv=class extends Me{static EXTENSION_NAME=Wt;extensionName=Wt;prereadTypes=[U.MESH];prewriteTypes=[U.MESH];createDispersion(){return new Nv(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){return(t.jsonDoc.json.materials||[]).forEach((e,s)=>{if(e.extensions&&e.extensions.KHR_materials_dispersion){let r=this.createDispersion();t.materials[s].setExtension(Wt,r);let a=e.extensions[Wt];a.extras&&r.setExtras(a.extras),a.dispersion!==void 0&&r.setDispersion(a.dispersion)}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(Wt);if(r){let a=t.materialIndexMap.get(s),n=e.json.materials[a],i=t.createPropertyDef(r);n.extensions=n.extensions||{},n.extensions[Wt]=i,i.dispersion=r.getDispersion()}}),this}},Bv=class extends ie{static EXTENSION_NAME=Xt;init(){this.extensionName=Xt,this.propertyType="EmissiveStrength",this.parentTypes=[U.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{emissiveStrength:1})}getEmissiveStrength(){return this.get("emissiveStrength")}setEmissiveStrength(t){return this.set("emissiveStrength",t)}},Ov=class extends Me{static EXTENSION_NAME=Xt;extensionName=Xt;prereadTypes=[U.MESH];prewriteTypes=[U.MESH];createEmissiveStrength(){return new Bv(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){return(t.jsonDoc.json.materials||[]).forEach((e,s)=>{if(e.extensions&&e.extensions.KHR_materials_emissive_strength){let r=this.createEmissiveStrength();t.materials[s].setExtension(Xt,r);let a=e.extensions[Xt];a.extras&&r.setExtras(a.extras),a.emissiveStrength!==void 0&&r.setEmissiveStrength(a.emissiveStrength)}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(Xt);if(r){let a=t.materialIndexMap.get(s),n=e.json.materials[a],i=t.createPropertyDef(r);n.extensions=n.extensions||{},n.extensions[Xt]=i,i.emissiveStrength=r.getEmissiveStrength()}}),this}},Pv=class extends ie{static EXTENSION_NAME=$t;init(){this.extensionName=$t,this.propertyType="IOR",this.parentTypes=[U.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{ior:1.5})}getIOR(){return this.get("ior")}setIOR(t){return this.set("ior",t)}},Fv=class extends Me{static EXTENSION_NAME=$t;extensionName=$t;prereadTypes=[U.MESH];prewriteTypes=[U.MESH];createIOR(){return new Pv(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){return(t.jsonDoc.json.materials||[]).forEach((e,s)=>{if(e.extensions&&e.extensions.KHR_materials_ior){let r=this.createIOR();t.materials[s].setExtension($t,r);let a=e.extensions[$t];a.extras&&r.setExtras(a.extras),a.ior!==void 0&&r.setIOR(a.ior)}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension($t);if(r){let a=t.materialIndexMap.get(s),n=e.json.materials[a],i=t.createPropertyDef(r);n.extensions=n.extensions||{},n.extensions[$t]=i,i.ior=r.getIOR()}}),this}},{R:Lv,G:jv}=ut,Dv=class extends ie{static EXTENSION_NAME=Yt;init(){this.extensionName=Yt,this.propertyType="Iridescence",this.parentTypes=[U.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{iridescenceFactor:0,iridescenceTexture:null,iridescenceTextureInfo:new Te(this.graph,"iridescenceTextureInfo"),iridescenceIOR:1.3,iridescenceThicknessMinimum:100,iridescenceThicknessMaximum:400,iridescenceThicknessTexture:null,iridescenceThicknessTextureInfo:new Te(this.graph,"iridescenceThicknessTextureInfo")})}getIridescenceFactor(){return this.get("iridescenceFactor")}setIridescenceFactor(t){return this.set("iridescenceFactor",t)}getIridescenceTexture(){return this.getRef("iridescenceTexture")}getIridescenceTextureInfo(){return this.getRef("iridescenceTexture")?this.getRef("iridescenceTextureInfo"):null}setIridescenceTexture(t){return this.setRef("iridescenceTexture",t,{channels:Lv})}getIridescenceIOR(){return this.get("iridescenceIOR")}setIridescenceIOR(t){return this.set("iridescenceIOR",t)}getIridescenceThicknessMinimum(){return this.get("iridescenceThicknessMinimum")}setIridescenceThicknessMinimum(t){return this.set("iridescenceThicknessMinimum",t)}getIridescenceThicknessMaximum(){return this.get("iridescenceThicknessMaximum")}setIridescenceThicknessMaximum(t){return this.set("iridescenceThicknessMaximum",t)}getIridescenceThicknessTexture(){return this.getRef("iridescenceThicknessTexture")}getIridescenceThicknessTextureInfo(){return this.getRef("iridescenceThicknessTexture")?this.getRef("iridescenceThicknessTextureInfo"):null}setIridescenceThicknessTexture(t){return this.setRef("iridescenceThicknessTexture",t,{channels:jv})}},Uv=class extends Me{static EXTENSION_NAME=Yt;extensionName=Yt;prereadTypes=[U.MESH];prewriteTypes=[U.MESH];createIridescence(){return new Dv(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_iridescence){let i=this.createIridescence();t.materials[n].setExtension(Yt,i);let o=a.extensions[Yt];if(o.extras&&i.setExtras(o.extras),o.iridescenceFactor!==void 0&&i.setIridescenceFactor(o.iridescenceFactor),o.iridescenceIor!==void 0&&i.setIridescenceIOR(o.iridescenceIor),o.iridescenceThicknessMinimum!==void 0&&i.setIridescenceThicknessMinimum(o.iridescenceThicknessMinimum),o.iridescenceThicknessMaximum!==void 0&&i.setIridescenceThicknessMaximum(o.iridescenceThicknessMaximum),o.iridescenceTexture!==void 0){let c=o.iridescenceTexture,l=t.textures[r[c.index].source];i.setIridescenceTexture(l),t.setTextureInfo(i.getIridescenceTextureInfo(),c)}if(o.iridescenceThicknessTexture!==void 0){let c=o.iridescenceThicknessTexture,l=t.textures[r[c.index].source];i.setIridescenceThicknessTexture(l),t.setTextureInfo(i.getIridescenceThicknessTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(Yt);if(r){let a=t.materialIndexMap.get(s),n=e.json.materials[a],i=t.createPropertyDef(r);if(n.extensions=n.extensions||{},n.extensions[Yt]=i,r.getIridescenceFactor()>0&&(i.iridescenceFactor=r.getIridescenceFactor()),r.getIridescenceIOR()!==1.3&&(i.iridescenceIor=r.getIridescenceIOR()),r.getIridescenceThicknessMinimum()!==100&&(i.iridescenceThicknessMinimum=r.getIridescenceThicknessMinimum()),r.getIridescenceThicknessMaximum()!==400&&(i.iridescenceThicknessMaximum=r.getIridescenceThicknessMaximum()),r.getIridescenceTexture()){let o=r.getIridescenceTexture(),c=r.getIridescenceTextureInfo();i.iridescenceTexture=t.createTextureInfoDef(o,c)}if(r.getIridescenceThicknessTexture()){let o=r.getIridescenceThicknessTexture(),c=r.getIridescenceThicknessTextureInfo();i.iridescenceThicknessTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:Yd,G:Jd,B:Qd,A:Zd}=ut,zv=class extends ie{static EXTENSION_NAME=Jt;init(){this.extensionName=Jt,this.propertyType="PBRSpecularGlossiness",this.parentTypes=[U.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{diffuseFactor:[1,1,1,1],diffuseTexture:null,diffuseTextureInfo:new Te(this.graph,"diffuseTextureInfo"),specularFactor:[1,1,1],glossinessFactor:1,specularGlossinessTexture:null,specularGlossinessTextureInfo:new Te(this.graph,"specularGlossinessTextureInfo")})}getDiffuseFactor(){return this.get("diffuseFactor")}setDiffuseFactor(t){return this.set("diffuseFactor",t)}getDiffuseTexture(){return this.getRef("diffuseTexture")}getDiffuseTextureInfo(){return this.getRef("diffuseTexture")?this.getRef("diffuseTextureInfo"):null}setDiffuseTexture(t){return this.setRef("diffuseTexture",t,{channels:Yd|Jd|Qd|Zd,isColor:!0})}getSpecularFactor(){return this.get("specularFactor")}setSpecularFactor(t){return this.set("specularFactor",t)}getGlossinessFactor(){return this.get("glossinessFactor")}setGlossinessFactor(t){return this.set("glossinessFactor",t)}getSpecularGlossinessTexture(){return this.getRef("specularGlossinessTexture")}getSpecularGlossinessTextureInfo(){return this.getRef("specularGlossinessTexture")?this.getRef("specularGlossinessTextureInfo"):null}setSpecularGlossinessTexture(t){return this.setRef("specularGlossinessTexture",t,{channels:Yd|Jd|Qd|Zd})}},Gv=class extends Me{static EXTENSION_NAME=Jt;extensionName=Jt;prereadTypes=[U.MESH];prewriteTypes=[U.MESH];createPBRSpecularGlossiness(){return new zv(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_pbrSpecularGlossiness){let i=this.createPBRSpecularGlossiness();t.materials[n].setExtension(Jt,i);let o=a.extensions[Jt];if(o.extras&&i.setExtras(o.extras),o.diffuseFactor!==void 0&&i.setDiffuseFactor(o.diffuseFactor),o.specularFactor!==void 0&&i.setSpecularFactor(o.specularFactor),o.glossinessFactor!==void 0&&i.setGlossinessFactor(o.glossinessFactor),o.diffuseTexture!==void 0){let c=o.diffuseTexture,l=t.textures[r[c.index].source];i.setDiffuseTexture(l),t.setTextureInfo(i.getDiffuseTextureInfo(),c)}if(o.specularGlossinessTexture!==void 0){let c=o.specularGlossinessTexture,l=t.textures[r[c.index].source];i.setSpecularGlossinessTexture(l),t.setTextureInfo(i.getSpecularGlossinessTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(Jt);if(r){let a=t.materialIndexMap.get(s),n=e.json.materials[a],i=t.createPropertyDef(r);if(n.extensions=n.extensions||{},n.extensions[Jt]=i,i.diffuseFactor=r.getDiffuseFactor(),i.specularFactor=r.getSpecularFactor(),i.glossinessFactor=r.getGlossinessFactor(),r.getDiffuseTexture()){let o=r.getDiffuseTexture(),c=r.getDiffuseTextureInfo();i.diffuseTexture=t.createTextureInfoDef(o,c)}if(r.getSpecularGlossinessTexture()){let o=r.getSpecularGlossinessTexture(),c=r.getSpecularGlossinessTextureInfo();i.specularGlossinessTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:Kv,G:Vv,B:Hv,A:qv}=ut,Wv=class extends ie{static EXTENSION_NAME=Qt;init(){this.extensionName=Qt,this.propertyType="Sheen",this.parentTypes=[U.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{sheenColorFactor:[0,0,0],sheenColorTexture:null,sheenColorTextureInfo:new Te(this.graph,"sheenColorTextureInfo"),sheenRoughnessFactor:0,sheenRoughnessTexture:null,sheenRoughnessTextureInfo:new Te(this.graph,"sheenRoughnessTextureInfo")})}getSheenColorFactor(){return this.get("sheenColorFactor")}setSheenColorFactor(t){return this.set("sheenColorFactor",t)}getSheenColorTexture(){return this.getRef("sheenColorTexture")}getSheenColorTextureInfo(){return this.getRef("sheenColorTexture")?this.getRef("sheenColorTextureInfo"):null}setSheenColorTexture(t){return this.setRef("sheenColorTexture",t,{channels:Kv|Vv|Hv,isColor:!0})}getSheenRoughnessFactor(){return this.get("sheenRoughnessFactor")}setSheenRoughnessFactor(t){return this.set("sheenRoughnessFactor",t)}getSheenRoughnessTexture(){return this.getRef("sheenRoughnessTexture")}getSheenRoughnessTextureInfo(){return this.getRef("sheenRoughnessTexture")?this.getRef("sheenRoughnessTextureInfo"):null}setSheenRoughnessTexture(t){return this.setRef("sheenRoughnessTexture",t,{channels:qv})}},Xv=class extends Me{static EXTENSION_NAME=Qt;extensionName=Qt;prereadTypes=[U.MESH];prewriteTypes=[U.MESH];createSheen(){return new Wv(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_sheen){let i=this.createSheen();t.materials[n].setExtension(Qt,i);let o=a.extensions[Qt];if(o.extras&&i.setExtras(o.extras),o.sheenColorFactor!==void 0&&i.setSheenColorFactor(o.sheenColorFactor),o.sheenRoughnessFactor!==void 0&&i.setSheenRoughnessFactor(o.sheenRoughnessFactor),o.sheenColorTexture!==void 0){let c=o.sheenColorTexture,l=t.textures[r[c.index].source];i.setSheenColorTexture(l),t.setTextureInfo(i.getSheenColorTextureInfo(),c)}if(o.sheenRoughnessTexture!==void 0){let c=o.sheenRoughnessTexture,l=t.textures[r[c.index].source];i.setSheenRoughnessTexture(l),t.setTextureInfo(i.getSheenRoughnessTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(Qt);if(r){let a=t.materialIndexMap.get(s),n=e.json.materials[a],i=t.createPropertyDef(r);if(n.extensions=n.extensions||{},n.extensions[Qt]=i,i.sheenColorFactor=r.getSheenColorFactor(),i.sheenRoughnessFactor=r.getSheenRoughnessFactor(),r.getSheenColorTexture()){let o=r.getSheenColorTexture(),c=r.getSheenColorTextureInfo();i.sheenColorTexture=t.createTextureInfoDef(o,c)}if(r.getSheenRoughnessTexture()){let o=r.getSheenRoughnessTexture(),c=r.getSheenRoughnessTextureInfo();i.sheenRoughnessTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:$v,G:Yv,B:Jv,A:Qv}=ut,Zv=class extends ie{static EXTENSION_NAME=Zt;init(){this.extensionName=Zt,this.propertyType="Specular",this.parentTypes=[U.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{specularFactor:1,specularTexture:null,specularTextureInfo:new Te(this.graph,"specularTextureInfo"),specularColorFactor:[1,1,1],specularColorTexture:null,specularColorTextureInfo:new Te(this.graph,"specularColorTextureInfo")})}getSpecularFactor(){return this.get("specularFactor")}setSpecularFactor(t){return this.set("specularFactor",t)}getSpecularColorFactor(){return this.get("specularColorFactor")}setSpecularColorFactor(t){return this.set("specularColorFactor",t)}getSpecularTexture(){return this.getRef("specularTexture")}getSpecularTextureInfo(){return this.getRef("specularTexture")?this.getRef("specularTextureInfo"):null}setSpecularTexture(t){return this.setRef("specularTexture",t,{channels:Qv})}getSpecularColorTexture(){return this.getRef("specularColorTexture")}getSpecularColorTextureInfo(){return this.getRef("specularColorTexture")?this.getRef("specularColorTextureInfo"):null}setSpecularColorTexture(t){return this.setRef("specularColorTexture",t,{channels:$v|Yv|Jv,isColor:!0})}},ew=class extends Me{static EXTENSION_NAME=Zt;extensionName=Zt;prereadTypes=[U.MESH];prewriteTypes=[U.MESH];createSpecular(){return new Zv(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_specular){let i=this.createSpecular();t.materials[n].setExtension(Zt,i);let o=a.extensions[Zt];if(o.extras&&i.setExtras(o.extras),o.specularFactor!==void 0&&i.setSpecularFactor(o.specularFactor),o.specularColorFactor!==void 0&&i.setSpecularColorFactor(o.specularColorFactor),o.specularTexture!==void 0){let c=o.specularTexture,l=t.textures[r[c.index].source];i.setSpecularTexture(l),t.setTextureInfo(i.getSpecularTextureInfo(),c)}if(o.specularColorTexture!==void 0){let c=o.specularColorTexture,l=t.textures[r[c.index].source];i.setSpecularColorTexture(l),t.setTextureInfo(i.getSpecularColorTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(Zt);if(r){let a=t.materialIndexMap.get(s),n=e.json.materials[a],i=t.createPropertyDef(r);if(n.extensions=n.extensions||{},n.extensions[Zt]=i,r.getSpecularFactor()!==1&&(i.specularFactor=r.getSpecularFactor()),_e.eq(r.getSpecularColorFactor(),[1,1,1])||(i.specularColorFactor=r.getSpecularColorFactor()),r.getSpecularTexture()){let o=r.getSpecularTexture(),c=r.getSpecularTextureInfo();i.specularTexture=t.createTextureInfoDef(o,c)}if(r.getSpecularColorTexture()){let o=r.getSpecularColorTexture(),c=r.getSpecularColorTextureInfo();i.specularColorTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:tw}=ut,sw=class extends ie{static EXTENSION_NAME=es;init(){this.extensionName=es,this.propertyType="Transmission",this.parentTypes=[U.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{transmissionFactor:0,transmissionTexture:null,transmissionTextureInfo:new Te(this.graph,"transmissionTextureInfo")})}getTransmissionFactor(){return this.get("transmissionFactor")}setTransmissionFactor(t){return this.set("transmissionFactor",t)}getTransmissionTexture(){return this.getRef("transmissionTexture")}getTransmissionTextureInfo(){return this.getRef("transmissionTexture")?this.getRef("transmissionTextureInfo"):null}setTransmissionTexture(t){return this.setRef("transmissionTexture",t,{channels:tw})}},rw=class extends Me{static EXTENSION_NAME=es;extensionName=es;prereadTypes=[U.MESH];prewriteTypes=[U.MESH];createTransmission(){return new sw(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_transmission){let i=this.createTransmission();t.materials[n].setExtension(es,i);let o=a.extensions[es];if(o.extras&&i.setExtras(o.extras),o.transmissionFactor!==void 0&&i.setTransmissionFactor(o.transmissionFactor),o.transmissionTexture!==void 0){let c=o.transmissionTexture,l=t.textures[r[c.index].source];i.setTransmissionTexture(l),t.setTextureInfo(i.getTransmissionTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(es);if(r){let a=t.materialIndexMap.get(s),n=e.json.materials[a],i=t.createPropertyDef(r);if(n.extensions=n.extensions||{},n.extensions[es]=i,i.transmissionFactor=r.getTransmissionFactor(),r.getTransmissionTexture()){let o=r.getTransmissionTexture(),c=r.getTransmissionTextureInfo();i.transmissionTexture=t.createTextureInfoDef(o,c)}}}),this}},aw=class extends ie{static EXTENSION_NAME=Fs;init(){this.extensionName=Fs,this.propertyType="Unlit",this.parentTypes=[U.MATERIAL]}},nw=class extends Me{static EXTENSION_NAME=Fs;extensionName=Fs;prereadTypes=[U.MESH];prewriteTypes=[U.MESH];createUnlit(){return new aw(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){return(t.jsonDoc.json.materials||[]).forEach((e,s)=>{e.extensions&&e.extensions.KHR_materials_unlit&&t.materials[s].setExtension(Fs,this.createUnlit())}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{if(s.getExtension("KHR_materials_unlit")){let r=t.materialIndexMap.get(s),a=e.json.materials[r];a.extensions=a.extensions||{},a.extensions[Fs]={}}}),this}},iw=class extends ie{static EXTENSION_NAME=at;init(){this.extensionName=at,this.propertyType="Mapping",this.parentTypes=["MappingList"]}getDefaults(){return Object.assign(super.getDefaults(),{material:null,variants:new Se})}getMaterial(){return this.getRef("material")}setMaterial(t){return this.setRef("material",t)}addVariant(t){return this.addRef("variants",t)}removeVariant(t){return this.removeRef("variants",t)}listVariants(){return this.listRefs("variants")}},ow=class extends ie{static EXTENSION_NAME=at;init(){this.extensionName=at,this.propertyType="MappingList",this.parentTypes=[U.PRIMITIVE]}getDefaults(){return Object.assign(super.getDefaults(),{mappings:new Se})}addMapping(t){return this.addRef("mappings",t)}removeMapping(t){return this.removeRef("mappings",t)}listMappings(){return this.listRefs("mappings")}},eu=class extends ie{static EXTENSION_NAME=at;init(){this.extensionName=at,this.propertyType="Variant",this.parentTypes=["MappingList"]}},cw=class extends Me{extensionName=at;static EXTENSION_NAME=at;createMappingList(){return new ow(this.document.getGraph())}createVariant(t=""){return new eu(this.document.getGraph(),t)}createMapping(){return new iw(this.document.getGraph())}listVariants(){return Array.from(this.properties).filter(t=>t instanceof eu)}read(t){let e=t.jsonDoc;if(!e.json.extensions||!e.json.extensions.KHR_materials_variants)return this;let s=(e.json.extensions.KHR_materials_variants.variants||[]).map(r=>this.createVariant().setName(r.name||""));return(e.json.meshes||[]).forEach((r,a)=>{let n=t.meshes[a];(r.primitives||[]).forEach((i,o)=>{if(!i.extensions||!i.extensions.KHR_materials_variants)return;let c=this.createMappingList(),l=i.extensions[at];for(let d of l.mappings){let f=this.createMapping();d.material!==void 0&&f.setMaterial(t.materials[d.material]);for(let p of d.variants||[])f.addVariant(s[p]);c.addMapping(f)}n.listPrimitives()[o].setExtension(at,c)})}),this}write(t){let e=t.jsonDoc,s=this.listVariants();if(!s.length)return this;let r=[],a=new Map;for(let n of s)a.set(n,r.length),r.push(t.createPropertyDef(n));for(let n of this.document.getRoot().listMeshes()){let i=t.meshIndexMap.get(n);n.listPrimitives().forEach((o,c)=>{let l=o.getExtension(at);if(!l)return;let d=t.jsonDoc.json.meshes[i].primitives[c],f=l.listMappings().map(p=>{let y=t.createPropertyDef(p),g=p.getMaterial();return g&&(y.material=t.materialIndexMap.get(g)),y.variants=p.listVariants().map(u=>a.get(u)),y});d.extensions=d.extensions||{},d.extensions[at]={mappings:f}})}return e.json.extensions=e.json.extensions||{},e.json.extensions[at]={variants:r},this}},{G:lw}=ut,dw=class extends ie{static EXTENSION_NAME=ts;init(){this.extensionName=ts,this.propertyType="Volume",this.parentTypes=[U.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{thicknessFactor:0,thicknessTexture:null,thicknessTextureInfo:new Te(this.graph,"thicknessTexture"),attenuationDistance:1/0,attenuationColor:[1,1,1]})}getThicknessFactor(){return this.get("thicknessFactor")}setThicknessFactor(t){return this.set("thicknessFactor",t)}getThicknessTexture(){return this.getRef("thicknessTexture")}getThicknessTextureInfo(){return this.getRef("thicknessTexture")?this.getRef("thicknessTextureInfo"):null}setThicknessTexture(t){return this.setRef("thicknessTexture",t,{channels:lw})}getAttenuationDistance(){return this.get("attenuationDistance")}setAttenuationDistance(t){return this.set("attenuationDistance",t)}getAttenuationColor(){return this.get("attenuationColor")}setAttenuationColor(t){return this.set("attenuationColor",t)}},uw=class extends Me{static EXTENSION_NAME=ts;extensionName=ts;prereadTypes=[U.MESH];prewriteTypes=[U.MESH];createVolume(){return new dw(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,s=e.json.materials||[],r=e.json.textures||[];return s.forEach((a,n)=>{if(a.extensions&&a.extensions.KHR_materials_volume){let i=this.createVolume();t.materials[n].setExtension(ts,i);let o=a.extensions[ts];if(o.extras&&i.setExtras(o.extras),o.thicknessFactor!==void 0&&i.setThicknessFactor(o.thicknessFactor),o.attenuationDistance!==void 0&&i.setAttenuationDistance(o.attenuationDistance),o.attenuationColor!==void 0&&i.setAttenuationColor(o.attenuationColor),o.thicknessTexture!==void 0){let c=o.thicknessTexture,l=t.textures[r[c.index].source];i.setThicknessTexture(l),t.setTextureInfo(i.getThicknessTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(s=>{let r=s.getExtension(ts);if(r){let a=t.materialIndexMap.get(s),n=e.json.materials[a],i=t.createPropertyDef(r);if(n.extensions=n.extensions||{},n.extensions[ts]=i,r.getThicknessFactor()>0&&(i.thicknessFactor=r.getThicknessFactor()),Number.isFinite(r.getAttenuationDistance())&&(i.attenuationDistance=r.getAttenuationDistance()),_e.eq(r.getAttenuationColor(),[1,1,1])||(i.attenuationColor=r.getAttenuationColor()),r.getThicknessTexture()){let o=r.getThicknessTexture(),c=r.getThicknessTextureInfo();i.thicknessTexture=t.createTextureInfoDef(o,c)}}}),this}},fw=class extends Me{extensionName=Ld;static EXTENSION_NAME=Ld;read(t){return this}write(t){return this}},po=class extends Me{extensionName=jd;static EXTENSION_NAME=jd;read(t){return this}write(t){return this}},hw=class extends ie{static EXTENSION_NAME=ss;init(){this.extensionName=ss,this.propertyType="Visibility",this.parentTypes=[U.NODE]}getDefaults(){return Object.assign(super.getDefaults(),{visible:!0})}getVisible(){return this.get("visible")}setVisible(t){return this.set("visible",t)}},pw=class extends Me{static EXTENSION_NAME=ss;extensionName=ss;createVisibility(){return new hw(this.document.getGraph())}read(t){return(t.jsonDoc.json.nodes||[]).forEach((e,s)=>{if(e.extensions&&e.extensions.KHR_node_visibility){let r=this.createVisibility();t.nodes[s].setExtension(ss,r);let a=e.extensions[ss];a.visible!==void 0&&r.setVisible(a.visible)}}),this}write(t){let e=t.jsonDoc;for(let s of this.document.getRoot().listNodes()){let r=s.getExtension(ss);if(!r)continue;let a=t.nodeIndexMap.get(s),n=e.json.nodes[a];n.extensions=n.extensions||{},n.extensions[ss]={visible:r.getVisible()}}return this}};function bw(t){return t.vkFormat>0&&t.vkFormat<=123}function tu(t){let e=t.vkFormat===1000066e3&&t.dataFormatDescriptor[0].colorModel===167;return t.vkFormat===0||e}var gw=class{match(t){return t[0]===171&&t[1]===75&&t[2]===84&&t[3]===88&&t[4]===32&&t[5]===50&&t[6]===48&&t[7]===187&&t[8]===13&&t[9]===10&&t[10]===26&&t[11]===10}getSize(t){let e=Ua(t);return[e.pixelWidth,e.pixelHeight]}getChannels(t){let e=Ua(t),s=e.dataFormatDescriptor[0];if(bw(e))return s.samples.length;if(tu(e))switch(s.colorModel){case 163:return s.samples.length===2&&(s.samples[1].channelType&15)===15?4:3;case 166:return(s.samples[0].channelType&15)===3?4:3;default:throw new Error(`Unexpected KTX2 colorModel, "${s.colorModel}".`)}throw new Error(`Unexpected KTX2 vkFormat, "${e.vkFormat}".`)}getVRAMByteLength(t){let e=Ua(t),s=0;if(tu(e)){let r=this.getChannels(t)>3;for(let a=0;a<e.levels.length;a++){let n=e.levels[a];if(n.uncompressedByteLength)s+=n.uncompressedByteLength;else{let i=Math.max(1,Math.floor(e.pixelWidth/Math.pow(2,a))),o=Math.max(1,Math.floor(e.pixelHeight/Math.pow(2,a))),c=r?16:8;s+=i/4*(o/4)*c}}}else for(let r of e.levels)e.supercompressionScheme===0?s+=r.levelData.byteLength:s+=r.uncompressedByteLength;return s}},mw=class extends Me{static EXTENSION_NAME=Ka;extensionName=Ka;prereadTypes=[U.TEXTURE];static register(){mt.registerFormat("image/ktx2",new gw)}preread(t){return t.jsonDoc.json.textures&&t.jsonDoc.json.textures.forEach(e=>{e.extensions&&e.extensions.KHR_texture_basisu&&(e.source=e.extensions[Ka].source)}),this}read(t){return this}write(t){let e=t.jsonDoc;return this.document.getRoot().listTextures().forEach(s=>{if(s.getMimeType()==="image/ktx2"){let r=t.imageIndexMap.get(s);e.json.textures.forEach(a=>{a.source===r&&(a.extensions=a.extensions||{},a.extensions[Ka]={source:a.source},delete a.source)})}}),this}},yw=class extends ie{static EXTENSION_NAME=rs;init(){this.extensionName=rs,this.propertyType="Transform",this.parentTypes=[U.TEXTURE_INFO]}getDefaults(){return Object.assign(super.getDefaults(),{offset:[0,0],rotation:0,scale:[1,1],texCoord:null})}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getRotation(){return this.get("rotation")}setRotation(t){return this.set("rotation",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getTexCoord(){return this.get("texCoord")}setTexCoord(t){return this.set("texCoord",t)}},vw=class extends Me{extensionName=rs;static EXTENSION_NAME=rs;createTransform(){return new yw(this.document.getGraph())}read(t){for(let[e,s]of Array.from(t.textureInfos.entries())){if(!s.extensions||!s.extensions.KHR_texture_transform)continue;let r=this.createTransform(),a=s.extensions[rs];a.offset!==void 0&&r.setOffset(a.offset),a.rotation!==void 0&&r.setRotation(a.rotation),a.scale!==void 0&&r.setScale(a.scale),a.texCoord!==void 0&&r.setTexCoord(a.texCoord),e.setExtension(rs,r)}return this}write(t){let e=Array.from(t.textureInfoDefMap.entries());for(let[s,r]of e){let a=s.getExtension(rs);if(!a)continue;r.extensions=r.extensions||{};let n={},i=_e.eq;i(a.getOffset(),[0,0])||(n.offset=a.getOffset()),a.getRotation()!==0&&(n.rotation=a.getRotation()),i(a.getScale(),[1,1])||(n.scale=a.getScale()),a.getTexCoord()!=null&&(n.texCoord=a.getTexCoord()),r.extensions[rs]=n}return this}},ww=[U.ROOT,U.SCENE,U.NODE,U.MESH,U.MATERIAL,U.TEXTURE,U.ANIMATION],xw=class extends ie{static EXTENSION_NAME=ft;init(){this.extensionName=ft,this.propertyType="Packet",this.parentTypes=ww}getDefaults(){return Object.assign(super.getDefaults(),{context:{},properties:{}})}getContext(){return this.get("context")}setContext(t){return this.set("context",{...t})}listProperties(){return Object.keys(this.get("properties"))}getProperty(t){let e=this.get("properties");return t in e?e[t]:null}setProperty(t,e){this._assertContext(t);let s={...this.get("properties")};return e?s[t]=e:delete s[t],this.set("properties",s)}toJSONLD(){return{"@context":oo(this.get("context")),...oo(this.get("properties"))}}fromJSONLD(t){t=oo(t);let e=t["@context"];return e&&this.set("context",e),delete t["@context"],this.set("properties",t)}_assertContext(t){if(!(t.split(":")[0]in this.get("context")))throw new Error(`${ft}: Missing context for term, "${t}".`)}};function oo(t){return JSON.parse(JSON.stringify(t))}var Mw=class extends Me{extensionName=ft;static EXTENSION_NAME=ft;createPacket(){return new xw(this.document.getGraph())}listPackets(){return Array.from(this.properties)}read(t){let e=t.jsonDoc.json.extensions?.[ft];if(!e||!e.packets)return this;let s=t.jsonDoc.json,r=this.document.getRoot(),a=e.packets.map(o=>this.createPacket().fromJSONLD(o)),n=[[s.asset],s.scenes,s.nodes,s.meshes,s.materials,s.images,s.animations],i=[[r],r.listScenes(),r.listNodes(),r.listMeshes(),r.listMaterials(),r.listTextures(),r.listAnimations()];for(let o=0;o<n.length;o++){let c=n[o]||[];for(let l=0;l<c.length;l++){let d=c[l];if(d.extensions&&d.extensions.KHR_xmp_json_ld){let f=d.extensions[ft];i[o][l].setExtension(ft,a[f.packet])}}}return this}write(t){let{json:e}=t.jsonDoc,s=[];for(let r of this.properties){s.push(r.toJSONLD());for(let a of r.listParents()){let n;switch(a.propertyType){case U.ROOT:n=e.asset;break;case U.SCENE:n=e.scenes[t.sceneIndexMap.get(a)];break;case U.NODE:n=e.nodes[t.nodeIndexMap.get(a)];break;case U.MESH:n=e.meshes[t.meshIndexMap.get(a)];break;case U.MATERIAL:n=e.materials[t.materialIndexMap.get(a)];break;case U.TEXTURE:n=e.images[t.imageIndexMap.get(a)];break;case U.ANIMATION:n=e.animations[t.animationIndexMap.get(a)];break;default:n=null,this.document.getLogger().warn(`[${ft}]: Unsupported parent property, "${a.propertyType}"`);break}n&&(n.extensions=n.extensions||{},n.extensions[ft]={packet:s.length-1})}}return s.length>0&&(e.extensions=e.extensions||{},e.extensions[ft]={packets:s}),this}},kw=[rv,av,pv,gv,xv,Sv,Rv,Cv,Ov,Fv,Uv,Gv,ew,Xv,rw,nw,cw,uw,fw,po,pw,mw,vw,Mw],mA=[s0,fo,ho,T0,ev,sv,...kw];var FT=(function(){var t="b9H79Tebbbe9ok9Geueu9Geub9Gbb9Gruuuuuuueu9Gvuuuuueu9Gduueu9Gluuuueu9Gvuuuuub9Gouuuuuub9Gluuuub9Giuuueui8AYdilveoveovrrwrrDDoDrbqqbelve9Weiiviebeoweuec;G:Qdkr:nlAo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8F9TW79O9V9Wt9FW9U9J9V9KW9wWVtW949c919M9MWV9mW4W2be8A9TW79O9V9Wt9FW9U9J9V9KW9wWVtW949c919M9MWVbd8F9TW79O9V9Wt9FW9U9J9V9KW9wWVtW949c919M9MWV9c9V919U9KbiE9TW79O9V9Wt9FW9U9J9V9KW9wWVtW949wWV79P9V9UblY9TW79O9V9Wt9FW9U9J9V9KW69U9KW949c919M9MWVbv8E9TW79O9V9Wt9FW9U9J9V9KW69U9KW949c919M9MWV9c9V919U9Kbo8A9TW79O9V9Wt9FW9U9J9V9KW69U9KW949wWV79P9V9UbrE9TW79O9V9Wt9FW9U9J9V9KW69U9KW949tWG91W9U9JWbwa9TW79O9V9Wt9FW9U9J9V9KW69U9KW949tWG91W9U9JW9c9V919U9KbDL9TW79O9V9Wt9FW9U9J9V9KWS9P2tWV9p9JtbqK9TW79O9V9Wt9FW9U9J9V9KWS9P2tWV9r919HtbkL9TW79O9V9Wt9FW9U9J9V9KWS9P2tWVT949WbxE9TW79O9V9Wt9F9V9Wt9P9T9P96W9wWVtW94J9H9J9OWbsa9TW79O9V9Wt9F9V9Wt9P9T9P96W9wWVtW94J9H9J9OW9ttV9P9Wbza9TW79O9V9Wt9F9V9Wt9P9T9P96W9wWVtW94SWt9J9O9sW9T9H9WbHK9TW79O9V9Wt9F79W9Ht9P9H29t9VVt9sW9T9H9WbOl79IV9RbCDwebcekdKLqN9OYdbk:Bhdhud9:8Jjjjjbc;qw9Rgr8KjjjjbcbhwdnaeTmbabcbyd;C:kjjbaoaocb9iEgDc:GeV86bbarc;adfcbcjdz:wjjjb8AdnaiTmbarc;adfadalz:vjjjb8Akarc;abfalfcbcbcjdal9RalcFe0Ez:wjjjb8Aarc;abfarc;adfalz:vjjjb8AarcUf9cb83ibarc8Wf9cb83ibarcyf9cb83ibarcaf9cb83ibarcKf9cb83ibarczf9cb83ibar9cb83iwar9cb83ibcj;abal9Uc;WFbGcjdalca0Ehqdnaicd6mbavcd9imbaDTmbadcefhkaqci2gxal2hmarc;alfclfhParc;qlfceVhsarc;qofclVhzarc;qofcKfhHarc;qofczfhOcbhAincdhCcbhodnavci6mbaH9cb83ibaO9cb83ibar9cb83i;yoar9cb83i;qoadaAfgoybbhXcbhQincbhwcbhLdninaoalfhKaoybbgYaX7aLVhLawcP0meaKhoaYhXawcefgwaQfai6mbkkcbhXarc;qofhwincwh8AcwhEdnaLaX93gocFeGg3cs0mbclhEa3ci0mba3cb9hcethEkdnaocw4cFeGg3cs0mbclh8Aa3ci0mba3cb9hceth8Aka8AaEfh3awydbh5cwh8AcwhEdnaocz4cFeGg8Ecs0mbclhEa8Eci0mba8Ecb9hcethEka3a5fh3dnaocFFFFb0mbclh8AaocFFF8F0mbaocFFFr0ceth8Akawa3aEfa8AfBdbawclfhwaXcefgXcw9hmbkaKhoaYhXaQczfgQai6mbkcbhocehwazhLinawaoaLydbarc;qofaocdtfydb6EhoaLclfhLawcefgwcw9hmbkcihCkcbh3arc;qlfcbcjdz:wjjjb8Aarc;alfcwfcbBdbar9cb83i;alaoclth8Fadhaaqhhakh5inarc;qlfadcba3cufgoaoa30Eal2falz:vjjjb8Aaiahaiah6Ehgdnaqaia39Ra3aqfai6EgYcsfc9WGgoaY9nmbarc;qofaYfcbaoaY9Rz:wjjjb8Akada3al2fh8Jcbh8Kina8Ka8FVcl4hQarc;alfa8Kcdtfh8LaAh8Mcbh8Nina8NaAfhwdndndndndndna8KPldebidkasa8Mc98GgLfhoa5aLfh8Aarc;qlfawc98GgLfRbbhXcwhwinaoRbbawtaXVhXaocefhoawcwfgwca9hmbkaYTmla8Ncith8Ea8JaLfhEcbhKinaERbbhLcwhoa8AhwinawRbbaotaLVhLawcefhwaocwfgoca9hmbkarc;qofaKfaLaX7aQ93a8E486bba8Aalfh8AaEalfhEaLhXaKcefgKaY9hmbxlkkaYTmia8Mc9:Ghoa8NcitcwGhEarc;qlfawceVfRbbcwtarc;qlfawc9:GfRbbVhLarc;qofhwaghXinawa5aofRbbcwtaaaofRbbVg8AaL9RgLcetaLcztcz91cs47cFFiGaE486bbaoalfhoawcefhwa8AhLa3aXcufgX9hmbxikkaYTmda8Jawfhoarc;qlfawfRbbhLarc;qofhwaghXinawaoRbbg8AaL9RgLcetaLcKtcK91cr4786bbawcefhwaoalfhoa8AhLa3aXcufgX9hmbxdkkaYTmeka8LydbhEcbhKarc;qofhoincdhLcbhwinaLaoawfRbbcb9hfhLawcefgwcz9hmbkclhXcbhwinaXaoawfRbbcd0fhXawcefgwcz9hmbkcwh8Acbhwina8AaoawfRbbcP0fh8Aawcefgwcz9hmbkaLaXaLaX6Egwa8Aawa8A6Egwczawcz6EaEfhEaoczfhoaKczfgKaY6mbka8LaEBdbka8Mcefh8Ma8Ncefg8Ncl9hmbka8Kcefg8KaC9hmbkaaamfhaahaxfhha5amfh5a3axfg3ai6mbkcbhocehwaPhLinawaoaLydbarc;alfaocdtfydb6EhoaLclfhLawcefgXhwaCaX9hmbkaraAcd4fa8FcdVaoaocdSE86bbaAclfgAal6mbkkabaefh8Kabcefhoalcd4gecbaDEhkadcefhOarc;abfceVhHcbhmdndninaiam9nmearc;qofcbcjdz:wjjjb8Aa8Kao9Rak6mdadamal2gwfhxcbh8JaOawfhzaocbakz:wjjjbghakfh5aqaiam9Ramaqfai6Egscsfgocl4cifcd4hCaoc9WGg8LThPindndndndndndndndndndnaDTmbara8Jcd4fRbbgLciGPlbedlbkasTmdaxa8Jfhoarc;abfa8JfRbbhLarc;qofhwashXinawaoRbbg8AaL9RgLcetaLcKtcK91cr4786bbawcefhwaoalfhoa8AhLaXcufgXmbxikkasTmia8JcitcwGhEarc;abfa8JceVfRbbcwtarc;abfa8Jc9:GgofRbbVhLaxaofhoarc;qofhwashXinawao8Vbbg8AaL9RgLcetaLcztcz91cs47cFFiGaE486bbawcefhwaoalfhoa8AhLaXcufgXmbxdkkaHa8Jc98GgEfhoazaEfh8Aarc;abfaEfRbbhXcwhwinaoRbbawtaXVhXaocefhoawcwfgwca9hmbkasTmbaLcl4hYa8JcitcKGh3axaEfhEcbhKinaERbbhLcwhoa8AhwinawRbbaotaLVhLawcefhwaocwfgoca9hmbkarc;qofaKfaLaX7aY93a3486bba8Aalfh8AaEalfhEaLhXaKcefgKas9hmbkkaDmbcbhoxlka8LTmbcbhodninarc;qofaofgwcwf8Pibaw8Pib:e9qTmeaoczfgoa8L9pmdxbkkdnavmbcehoxikcbhEaChKaChYinarc;qofaEfgocwf8Pibhyao8Pibh8PcdhLcbhwinaLaoawfRbbcb9hfhLawcefgwcz9hmbkclhXcbhwinaXaoawfRbbcd0fhXawcefgwcz9hmbkcwh8Acbhwina8AaoawfRbbcP0fh8Aawcefgwcz9hmbkaLaXaLaX6Egoa8Aaoa8A6Egoczaocz6EaYfhYaocucbaya8P:e9cb9sEgwaoaw6EaKfhKaEczfgEa8L9pmdxbkkaha8Jcd4fgoaoRbbcda8JcetcoGtV86bbxikdnaKas6mbaYas6mbaha8Jcd4fgoaoRbbcia8JcetcoGtV86bba8Ka59Ras6mra5arc;qofasz:vjjjbasfh5xikaKaY9phokaha8Jcd4fgwawRbbaoa8JcetcoGtV86bbka8Ka59RaC6mla5cbaCz:wjjjbgAaCfhYdndna8LmbaPhoxekdna8KaY9RcK9pmbaPhoxekaocdtc:q1jjbfcj1jjbaDEg5ydxggcetc;:FFFeGh8Fcuh3cuagtcu7cFeGhacbh8Marc;qofhLinarc;qofa8MfhQczhEdndndnagPDbeeeeeeedekcucbaQcwf8PibaQ8Pib:e9cb9sEhExekcbhoa8FhEinaEaaaLaofRbb9nfhEaocefgocz9hmbkkcih8Ecbh8Ainczhwdndndna5a8AcdtfydbgKPDbeeeeeeedekcucbaQcwf8PibaQ8Pib:e9cb9sEhwxekaKcetc;:FFFeGhwcuaKtcu7cFeGhXcbhoinawaXaLaofRbb9nfhwaocefgocz9hmbkkdndnawaE6mbaKa39hmeawaE9hmea5a8EcdtfydbcwSmeka8Ah8EawhEka8Acefg8Aci9hmbkaAa8Mco4fgoaoRbba8Ea8Mci4coGtV86bbdndndna5a8Ecdtfydbg3PDdbbbbbbbebkdncwa39Tg8ETmbcua3tcu7hwdndna3ceSmbcbh8NaLhQinaQhoa8Eh8AcbhXinaoRbbgEawcFeGgKaEaK6EaXa3tVhXaocefhoa8Acufg8AmbkaYaX86bbaQa8EfhQaYcefhYa8Na8Efg8Ncz6mbxdkkcbh8NaLhQinaQhoa8Eh8AcbhXinaoRbbgEawcFeGgKaEaK6EaXcetVhXaocefhoa8Acufg8AmbkaYaX:T9cFe:d9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:9ca188bbaQa8EfhQaYcefhYa8Na8Efg8Ncz6mbkkcbhoinaYaLaofRbbgX86bbaYaXawcFeG9pfhYaocefgocz9hmbxikkdna3ceSmbinaYcb86bbaYcefhYxbkkinaYcb86bbaYcefhYxbkkaYaQ8Pbb83bbaYcwfaQcwf8Pbb83bbaYczfhYka8Mczfg8Ma8L9pgomeaLczfhLa8KaY9RcK9pmbkkaoTmlaYh5aYTmlka8Jcefg8Jal9hmbkarc;abfaxascufal2falz:vjjjb8Aasamfhma5hoa5mbkcbhwxdkdna8Kao9RakalfgwcKcaaDEgLawaL0EgX9pmbcbhwxdkdnawaL9pmbaocbaXaw9Rgwz:wjjjbawfhokaoarc;adfalz:vjjjbalfhodnaDTmbaoaraez:vjjjbaefhokaoab9Rhwxekcbhwkarc;qwf8Kjjjjbawk5babaeadaialcdcbyd;C:kjjbz:bjjjbk9reduaecd4gdaefgicaaica0Eabcj;abae9Uc;WFbGcjdaeca0Egifcufai9Uae2aiadfaicl4cifcd4f2fcefkmbcbabBd;C:kjjbk:Ese5u8Jjjjjbc;ae9Rgl8Kjjjjbcbhvdnaici9UgocHfae0mbabcbyd;m:kjjbgrc;GeV86bbalc;abfcFecjez:wjjjb8AalcUfgw9cu83ibalc8WfgD9cu83ibalcyfgq9cu83ibalcafgk9cu83ibalcKfgx9cu83ibalczfgm9cu83ibal9cu83iwal9cu83ibabaefc9WfhPabcefgsaofhednaiTmbcmcsarcb9kgzEhHcbhOcbhAcbhCcbhXcbhQindnaeaP9nmbcbhvxikaQcufhvadaCcdtfgLydbhKaLcwfydbhYaLclfydbh8AcbhEdndndninalc;abfavcsGcitfgoydlh3dndndnaoydbgoaK9hmba3a8ASmekdnaoa8A9hmba3aY9hmbaEcefhExekaoaY9hmea3aK9hmeaEcdfhEkaEc870mdaXcufhvaLaEciGcx2goc;i1jjbfydbcdtfydbh3aLaoc;e1jjbfydbcdtfydbh8AaLaoc;a1jjbfydbcdtfydbhKcbhodnindnalavcsGcdtfydba39hmbaohYxdkcuhYavcufhvaocefgocz9hmbkkaOa3aOSgvaYce9iaYaH9oVgoGfhOdndndncbcsavEaYaoEgvcs9hmbarce9imba3a3aAa3cefaASgvEgAcefSmecmcsavEhvkasavaEcdtc;WeGV86bbavcs9hmea3aA9Rgvcetavc8F917hvinaeavcFb0crtavcFbGV86bbaecefheavcje6hoavcr4hvaoTmbka3hAxvkcPhvasaEcdtcPV86bba3hAkavTmiavaH9omicdhocehEaQhYxlkavcufhvaEclfgEc;ab9hmbkkdnaLceaYaOSceta8AaOSEcx2gvc;a1jjbfydbcdtfydbgKTaLavc;e1jjbfydbcdtfydbg8AceSGaLavc;i1jjbfydbcdtfydbg3cdSGaOcb9hGazGg5ce9hmbaw9cu83ibaD9cu83ibaq9cu83ibak9cu83ibax9cu83ibam9cu83ibal9cu83iwal9cu83ibcbhOkcbhEaXcufgvhodnindnalaocsGcdtfydba8A9hmbaEhYxdkcuhYaocufhoaEcefgEcz9hmbkkcbhodnindnalavcsGcdtfydba39hmbaohExdkcuhEavcufhvaocefgocz9hmbkkaOaKaOSg8EfhLdndnaYcm0mbaYcefhYxekcbcsa8AaLSgvEhYaLavfhLkdndnaEcm0mbaEcefhExekcbcsa3aLSgvEhEaLavfhLkc9:cua8EEh8FcbhvaEaYcltVgacFeGhodndndninavc:W1jjbfRbbaoSmeavcefgvcz9hmbxdkka5aKaO9havcm0VVmbasavc;WeV86bbxekasa8F86bbaeaa86bbaecefhekdna8EmbaKaA9Rgvcetavc8F917hvinaeavcFb0gocrtavcFbGV86bbavcr4hvaecefheaombkaKhAkdnaYcs9hmba8AaA9Rgvcetavc8F917hvinaeavcFb0gocrtavcFbGV86bbavcr4hvaecefheaombka8AhAkdnaEcs9hmba3aA9Rgvcetavc8F917hvinaeavcFb0gocrtavcFbGV86bbavcr4hvaecefheaombka3hAkalaXcdtfaKBdbaXcefcsGhvdndnaYPzbeeeeeeeeeeeeeebekalavcdtfa8ABdbaXcdfcsGhvkdndnaEPzbeeeeeeeeeeeeeebekalavcdtfa3BdbavcefcsGhvkcihoalc;abfaQcitfgEaKBdlaEa8ABdbaQcefcsGhYcdhEavhXaLhOxekcdhoalaXcdtfa3BdbcehEaXcefcsGhXaQhYkalc;abfaYcitfgva8ABdlava3Bdbalc;abfaQaEfcsGcitfgva3BdlavaKBdbascefhsaQaofcsGhQaCcifgCai6mbkkdnaeaP9nmbcbhvxekcbhvinaeavfavc:W1jjbfRbb86bbavcefgvcz9hmbkaeab9Ravfhvkalc;aef8KjjjjbavkZeeucbhddninadcefgdc8F0meceadtae6mbkkadcrfcFeGcr9Uci2cdfabci9U2cHfkmbcbabBd;m:kjjbk:Adewu8Jjjjjbcz9Rhlcbhvdnaicvfae0mbcbhvabcbRb;m:kjjbc;qeV86bbal9cb83iwabcefhoabaefc98fhrdnaiTmbcbhwcbhDindnaoar6mbcbskadaDcdtfydbgqalcwfawaqav9Rgvavc8F91gv7av9Rc507gwcdtfgkydb9Rgvc8E91c9:Gavcdt7awVhvinaoavcFb0gecrtavcFbGV86bbavcr4hvaocefhoaembkakaqBdbaqhvaDcefgDai9hmbkkdnaoar9nmbcbskaocbBbbaoab9RclfhvkavkBeeucbhddninadcefgdc8F0meceadtae6mbkkadcwfcFeGcr9Uab2cvfk:bvli99dui99ludnaeTmbcuadcetcuftcu7:Zhvdndncuaicuftcu7:ZgoJbbbZMgr:lJbbb9p9DTmbar:Ohwxekcjjjj94hwkcbhicbhDinalclfIdbgrJbbbbJbbjZalIdbgq:lar:lMalcwfIdbgk:lMgr:varJbbbb9BEgrNhxaqarNhrdndnakJbbbb9GTmbaxhqxekJbbjZar:l:tgqaq:maxJbbbb9GEhqJbbjZax:l:tgxax:marJbbbb9GEhrkdndnalcxfIdbgxJbbj:;axJbbj:;9GEgkJbbjZakJbbjZ9FEavNJbbbZJbbb:;axJbbbb9GEMgx:lJbbb9p9DTmbax:Ohmxekcjjjj94hmkdndnaqJbbj:;aqJbbj:;9GEgxJbbjZaxJbbjZ9FEaoNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:OhPxekcjjjj94hPkdndnarJbbj:;arJbbj:;9GEgqJbbjZaqJbbjZ9FEaoNJbbbZJbbb:;arJbbbb9GEMgr:lJbbb9p9DTmbar:Ohsxekcjjjj94hskdndnadcl9hmbabaifgzas86bbazcifam86bbazcdfaw86bbazcefaP86bbxekabaDfgzas87ebazcofam87ebazclfaw87ebazcdfaP87ebkalczfhlaiclfhiaDcwfhDaecufgembkkk;hlld99eud99eudnaeTmbdndncuaicuftcu7:ZgvJbbbZMgo:lJbbb9p9DTmbao:Ohixekcjjjj94hikaic;8FiGhrinabcofcicdalclfIdb:lalIdb:l9EgialcwfIdb:lalaicdtfIdb:l9EEgialcxfIdb:lalaicdtfIdb:l9EEgiarV87ebdndnJbbj:;JbbjZalaicdtfIdbJbbbb9DEgoalaicd7cdtfIdbJ;Zl:1ZNNgwJbbj:;awJbbj:;9GEgDJbbjZaDJbbjZ9FEavNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohqxekcjjjj94hqkabcdfaq87ebdndnalaicefciGcdtfIdbJ;Zl:1ZNaoNgwJbbj:;awJbbj:;9GEgDJbbjZaDJbbjZ9FEavNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohqxekcjjjj94hqkabaq87ebdndnaoalaicufciGcdtfIdbJ;Zl:1ZNNgoJbbj:;aoJbbj:;9GEgwJbbjZawJbbjZ9FEavNJbbbZJbbb:;aoJbbbb9GEMgo:lJbbb9p9DTmbao:Ohixekcjjjj94hikabclfai87ebabcwfhbalczfhlaecufgembkkk;3viDue99eu8Jjjjjbcjd9Rgo8Kjjjjbadcd4hrdndndndnavcd9hmbadcl6meaohwarhDinawc:CuBdbawclfhwaDcufgDmbkaeTmiadcl6mdarcdthqalhkcbhxinaohwakhDarhminawawydbgPcbaDIdbgs:8cL4cFeGc:cufasJbbbb9BEgzaPaz9kEBdbaDclfhDawclfhwamcufgmmbkakaqfhkaxcefgxaeSmixbkkaeTmdxekaeTmekarcdthkavce9hhqadcl6hdcbhxindndndnaqmbadmdc:CuhDalhwarhminaDcbawIdbgs:8cL4cFeGc:cufasJbbbb9BEgPaDaP9kEhDawclfhwamcufgmmbxdkkc:CuhDdndnavPleddbdkadmdaohwalhmarhPinawcbamIdbgs:8cL4cFeGgzc;:bazc;:b0Ec:cufasJbbbb9BEBdbamclfhmawclfhwaPcufgPmbxdkkadmecbhwarhminaoawfcbalawfIdbgs:8cL4cFeGgPc8AaPc8A0Ec:cufasJbbbb9BEBdbawclfhwamcufgmmbkkadmbcbhwarhPinaDhmdnavceSmbaoawfydbhmkdndnalawfIdbgscjjj;8iamai9RcefgmcLt9R::NJbbbZJbbb:;asJbbbb9GEMgs:lJbbb9p9DTmbas:Ohzxekcjjjj94hzkabawfazcFFFrGamcKtVBdbawclfhwaPcufgPmbkkabakfhbalakfhlaxcefgxae9hmbkkaocjdf8Kjjjjbk;YqdXui998Jjjjjbc:qd9Rgv8Kjjjjbavc:Sefcbc;Kbz:wjjjb8AcbhodnadTmbcbhoaiTmbdndnabaeSmbaehrxekavcuadcdtgwadcFFFFi0Ecbyd;u:kjjbHjjjjbbgrBd:SeavceBd:mdaraeawz:vjjjb8Akavc:GefcwfcbBdbav9cb83i:Geavc:Gefaradaiavc:Sefz:ojjjbavyd:GehDadci9Ugqcbyd;u:kjjbHjjjjbbheavc:Sefavyd:mdgkcdtfaeBdbavakcefgwBd:mdaecbaqz:wjjjbhxavc:SefawcdtfcuaicdtaicFFFFi0Ecbyd;u:kjjbHjjjjbbgmBdbavakcdfgPBd:mdalc;ebfhsaDheamhwinawalIdbasaeydbgzcwazcw6EcdtfIdbMUdbaeclfheawclfhwaicufgimbkavc:SefaPcdtfcuaqcdtadcFFFF970Ecbyd;u:kjjbHjjjjbbgPBdbdnadci6mbarheaPhwaqhiinawamaeydbcdtfIdbamaeclfydbcdtfIdbMamaecwfydbcdtfIdbMUdbaecxfheawclfhwaicufgimbkkakcifhoalc;ebfhHavc;qbfhOavheavyd:KehAavyd:OehCcbhzcbhwcbhXcehQinaehLcihkarawci2gKcdtfgeydbhsaeclfydbhdabaXcx2fgicwfaecwfydbgYBdbaiclfadBdbaiasBdbaxawfce86bbaOaYBdwaOadBdlaOasBdbaPawcdtfcbBdbdnazTmbcihkaLhiinaOakcdtfaiydbgeBdbakaeaY9haeas9haead9hGGfhkaiclfhiazcufgzmbkkaXcefhXcbhzinaCaAarazaKfcdtfydbcdtgifydbcdtfgYheaDaifgdydbgshidnasTmbdninaeydbawSmeaeclfheaicufgiTmdxbkkaeaYascdtfc98fydbBdbadadydbcufBdbkazcefgzci9hmbkdndnakTmbcuhwJbbbbh8Acbhdavyd:KehYavyd:OehKindndnaDaOadcdtfydbcdtgzfydbgembadcefhdxekadcs0hiamazfgsIdbhEasalcbadcefgdaiEcdtfIdbaHaecwaecw6EcdtfIdbMg3Udba3aE:th3aecdthiaKaYazfydbcdtfheinaPaeydbgzcdtfgsa3asIdbMgEUdbaEa8Aa8AaE9DgsEh8AazawasEhwaeclfheaic98fgimbkkadak9hmbkawcu9hmekaQaq9pmdindnaxaQfRbbmbaQhwxdkaqaQcefgQ9hmbxikkakczakcz6EhzaOheaLhOawcu9hmbkkaocdtavc:Seffc98fhedninaoTmeaeydbcbyd;q:kjjbH:bjjjbbaec98fheaocufhoxbkkavc:qdf8Kjjjjbk;IlevucuaicdtgvaicFFFFi0Egocbyd;u:kjjbHjjjjbbhralalyd9GgwcdtfarBdbalawcefBd9GabarBdbaocbyd;u:kjjbHjjjjbbhralalyd9GgocdtfarBdbalaocefBd9GabarBdlcuadcdtadcFFFFi0Ecbyd;u:kjjbHjjjjbbhralalyd9GgocdtfarBdbalaocefBd9GabarBdwabydbcbavz:wjjjb8Aadci9UhDdnadTmbabydbhoaehladhrinaoalydbcdtfgvavydbcefBdbalclfhlarcufgrmbkkdnaiTmbabydbhlabydlhrcbhvaihoinaravBdbarclfhralydbavfhvalclfhlaocufgombkkdnadci6mbabydlhrabydwhvcbhlinaecwfydbhoaeclfydbhdaraeydbcdtfgwawydbgwcefBdbavawcdtfalBdbaradcdtfgdadydbgdcefBdbavadcdtfalBdbaraocdtfgoaoydbgocefBdbavaocdtfalBdbaecxfheaDalcefgl9hmbkkdnaiTmbabydlheabydbhlinaeaeydbalydb9RBdbalclfhlaeclfheaicufgimbkkkQbabaeadaic;K1jjbz:njjjbkQbabaeadaic;m:jjjbz:njjjbk9DeeuabcFeaicdtz:wjjjbhlcbhbdnadTmbindnalaeydbcdtfgiydbcu9hmbaiabBdbabcefhbkaeclfheadcufgdmbkkabk:Vvioud9:du8Jjjjjbc;Wa9Rgl8Kjjjjbcbhvalcxfcbc;Kbz:wjjjb8AalcuadcitgoadcFFFFe0Ecbyd;u:kjjbHjjjjbbgrBdxalceBd2araeadaicez:tjjjbalcuaoadcjjjjoGEcbyd;u:kjjbHjjjjbbgwBdzadcdthednadTmbabhiinaiavBdbaiclfhiadavcefgv9hmbkkawaefhDalabBdwalawBdl9cbhqindnadTmbaq9cq9:hkarhvaDhiadheinaiav8Pibak1:NcFrG87ebavcwfhvaicdfhiaecufgembkkalclfaq:NceGcdtfydbhxalclfaq9ce98gq:NceGcdtfydbhmalc;Wbfcbcjaz:wjjjb8AaDhvadhidnadTmbinalc;Wbfav8VebcdtfgeaeydbcefBdbavcdfhvaicufgimbkkcbhvcbhiinalc;WbfavfgeydbhoaeaiBdbaoaifhiavclfgvcja9hmbkadhvdndnadTmbinalc;WbfaDamydbgicetf8VebcdtfgeaeydbgecefBdbaxaecdtfaiBdbamclfhmavcufgvmbkaq9cv9smdcbhvinabawydbcdtfavBdbawclfhwadavcefgv9hmbxdkkaq9cv9smekkclhvdninavc98Smealcxfavfydbcbyd;q:kjjbH:bjjjbbavc98fhvxbkkalc;Waf8Kjjjjbk:Jwliuo99iud9:cbhv8Jjjjjbca9Rgoczfcwfcbyd:8:kjjbBdbaocb8Pd:0:kjjb83izaocwfcbyd;i:kjjbBdbaocb8Pd;a:kjjb83ibaicd4hrdndnadmbJFFuFhwJFFuuhDJFFuuhqJFFuFhkJFFuuhxJFFuFhmxekarcdthPaehsincbhiinaoczfaifgzasaifIdbgwazIdbgDaDaw9EEUdbaoaifgzawazIdbgDaDaw9DEUdbaiclfgicx9hmbkasaPfhsavcefgvad9hmbkaoIdKhDaoIdwhwaoIdChqaoIdlhkaoIdzhxaoIdbhmkdnadTmbJbbbbJbFu9hJbbbbamax:tgmamJbbbb9DEgmakaq:tgkakam9DEgkawaD:tgwawak9DEgw:vawJbbbb9BEhwdnalmbarcdthoindndnaeclfIdbaq:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikai:S9cC:ghHdndnaeIdbax:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikaHai:S:ehHdndnaecwfIdbaD:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikabaHai:T9cy:g:e83ibaeaofheabcwfhbadcufgdmbxdkkarcdthoindndnaeIdbax:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikai:SgH9ca:gaH9cz:g9cjjj;4s:d:eaH9cFe:d:e9cF:bj;4:pj;ar:d9c:bd9:9c:p;G:d;4j:E;ar:d9cH9:9c;d;H:W:y:m:g;d;Hb:d9cv9:9c;j:KM;j:KM;j:Kd:dhOdndnaeclfIdbaq:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikai:SgH9ca:gaH9cz:g9cjjj;4s:d:eaH9cFe:d:e9cF:bj;4:pj;ar:d9c:bd9:9c:p;G:d;4j:E;ar:d9cH9:9c;d;H:W:y:m:g;d;Hb:d9cq9:9cM;j:KM;j:KM;jl:daO:ehOdndnaecwfIdbaD:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikabaOai:SgH9ca:gaH9cz:g9cjjj;4s:d:eaH9cFe:d:e9cF:bj;4:pj;ar:d9c:bd9:9c:p;G:d;4j:E;ar:d9cH9:9c;d;H:W:y:m:g;d;Hb:d9cC9:9c:KM;j:KM;j:KMD:d:e83ibaeaofheabcwfhbadcufgdmbkkk9teiucbcbyd;y:kjjbgeabcifc98GfgbBd;y:kjjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;teeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk:3eedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdxaialBdwaialBdlaialBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabk9teiucbcbyd;y:kjjbgeabcrfc94GfgbBd;y:kjjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik9:eiuZbhedndncbyd;y:kjjbgdaecztgi9nmbcuheadai9RcFFifcz4nbcuSmekadhekcbabae9Rcifc98Gcbyd;y:kjjbfgdBd;y:kjjbdnadZbcztge9nmbadae9RcFFifcz4nb8Akkk;Qddbcjwk;mdbbbbdbbblbbbwbbbbbbbebbbdbbblbbbwbbbbbbbbbbbbbbbb4:h9w9N94:P:gW:j9O:ye9Pbbbbbbebbbdbbbebbbdbbbbbbbdbbbbbbbebbbbbbb:l29hZ;69:9kZ;N;76Z;rg97Z;z;o9xZ8J;B85Z;:;u9yZ;b;k9HZ:2;Z9DZ9e:l9mZ59A8KZ:r;T3Z:A:zYZ79OHZ;j4::8::Y:D9V8:bbbb9s:49:Z8R:hBZ9M9M;M8:L;z;o8:;8:PG89q;x:J878R:hQ8::M:B;e87bbbbbbjZbbjZbbjZ:E;V;N8::Y:DsZ9i;H;68:xd;R8:;h0838:;W:NoZbbbb:WV9O8:uf888:9i;H;68:9c9G;L89;n;m9m89;D8Ko8:bbbbf:8tZ9m836ZS:2AZL;zPZZ818EZ9e:lxZ;U98F8:819E;68:FFuuFFuuFFuuFFuFFFuFFFuFbc;mqkzebbbebbbdbbb9G:vbb",e=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var s,r=WebAssembly.instantiate(a(t),{}).then(function(y){s=y.instance,s.exports.__wasm_call_ctors(),s.exports.meshopt_encodeVertexVersion(0),s.exports.meshopt_encodeIndexVersion(1)});function a(y){for(var g=new Uint8Array(y.length),u=0;u<y.length;++u){var b=y.charCodeAt(u);g[u]=b>96?b-97:b>64?b-39:b+4}for(var h=0,u=0;u<y.length;++u)g[h++]=g[u]<60?e[g[u]]:(g[u]-60)*64+g[++u];return g.buffer.slice(0,h)}function n(y){if(!y)throw new Error("Assertion failed")}function i(y){return new Uint8Array(y.buffer,y.byteOffset,y.byteLength)}function o(y,g,u,b){var h=s.exports.sbrk,m=h(g.length*4),v=h(u*4),w=new Uint8Array(s.exports.memory.buffer),x=i(g);w.set(x,m),b&&b(m,m,g.length,u);var A=y(v,m,g.length,u);w=new Uint8Array(s.exports.memory.buffer);var S=new Uint32Array(u);new Uint8Array(S.buffer).set(w.subarray(v,v+u*4)),x.set(w.subarray(m,m+g.length*4)),h(m-h(0));for(var T=0;T<g.length;++T)g[T]=S[g[T]];return[S,A]}function c(y,g,u,b){var h=s.exports.sbrk,m=h(u*4),v=h(u*b),w=new Uint8Array(s.exports.memory.buffer);w.set(i(g),v),y(m,v,u,b),w=new Uint8Array(s.exports.memory.buffer);var x=new Uint32Array(u);return new Uint8Array(x.buffer).set(w.subarray(m,m+u*4)),h(m-h(0)),x}function l(y,g,u,b,h){var m=s.exports.sbrk,v=m(g),w=m(b*h),x=new Uint8Array(s.exports.memory.buffer);x.set(i(u),w);var A=y(v,g,w,b,h),S=new Uint8Array(A);return S.set(x.subarray(v,v+A)),m(v-m(0)),S}function d(y){for(var g=0,u=0;u<y.length;++u){var b=y[u];g=g<b?b:g}return g}function f(y,g){if(n(g==2||g==4),g==4)return new Uint32Array(y.buffer,y.byteOffset,y.byteLength/4);var u=new Uint16Array(y.buffer,y.byteOffset,y.byteLength/2);return new Uint32Array(u)}function p(y,g,u,b,h,m,v){var w=s.exports.sbrk,x=w(u*b),A=w(u*m),S=new Uint8Array(s.exports.memory.buffer);S.set(i(g),A),y(x,u,b,h,A,v);var T=new Uint8Array(u*b);return T.set(S.subarray(x,x+u*b)),w(x-w(0)),T}return{ready:r,supported:!0,reorderMesh:function(y,g,u){var b=g?u?s.exports.meshopt_optimizeVertexCacheStrip:s.exports.meshopt_optimizeVertexCache:void 0;return o(s.exports.meshopt_optimizeVertexFetchRemap,y,d(y)+1,b)},reorderPoints:function(y,g){return n(y instanceof Float32Array),n(y.length%g==0),n(g>=3),c(s.exports.meshopt_spatialSortRemap,y,y.length/g,g*4)},encodeVertexBuffer:function(y,g,u){n(u>0&&u<=256),n(u%4==0);var b=s.exports.meshopt_encodeVertexBufferBound(g,u);return l(s.exports.meshopt_encodeVertexBuffer,b,y,g,u)},encodeIndexBuffer:function(y,g,u){n(u==2||u==4),n(g%3==0);var b=f(y,u),h=s.exports.meshopt_encodeIndexBufferBound(g,d(b)+1);return l(s.exports.meshopt_encodeIndexBuffer,h,b,g,4)},encodeIndexSequence:function(y,g,u){n(u==2||u==4);var b=f(y,u),h=s.exports.meshopt_encodeIndexSequenceBound(g,d(b)+1);return l(s.exports.meshopt_encodeIndexSequence,h,b,g,4)},encodeGltfBuffer:function(y,g,u,b){var h={ATTRIBUTES:this.encodeVertexBuffer,TRIANGLES:this.encodeIndexBuffer,INDICES:this.encodeIndexSequence};return n(h[b]),h[b](y,g,u)},encodeFilterOct:function(y,g,u,b){return n(u==4||u==8),n(b>=1&&b<=16),p(s.exports.meshopt_encodeFilterOct,y,g,u,b,16)},encodeFilterQuat:function(y,g,u,b){return n(u==8),n(b>=4&&b<=16),p(s.exports.meshopt_encodeFilterQuat,y,g,u,b,16)},encodeFilterExp:function(y,g,u,b,h){n(u>0&&u%4==0),n(b>=1&&b<=24);var m={Separate:0,SharedVector:1,SharedComponent:2,Clamped:3};return p(s.exports.meshopt_encodeFilterExp,y,g,u,b,u,h?m[h]:1)}}})();var Va=(function(){var t="b9H79Tebbbe8Fv9Gbb9Gvuuuuueu9Giuuub9Geueu9Giuuueuikqbeeedddillviebeoweuec:W:Odkr;leDo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9KW9J9V9KW9wWVtW949c919M9MWVbeY9TW79O9V9Wt9F9KW9J9V9KW69U9KW949c919M9MWVbdE9TW79O9V9Wt9F9KW9J9V9KW69U9KW949tWG91W9U9JWbiL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9p9JtblK9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9r919HtbvL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVT949Wbol79IV9Rbrq:S86qdbk;jYi5ud9:du8Jjjjjbcj;kb9Rgv8Kjjjjbc9:hodnalTmbcuhoaiRbbgrc;WeGc:Ge9hmbarcsGgwce0mbc9:hoalcufadcd4cbawEgDadfgrcKcaawEgqaraq0Egk6mbaicefhxcj;abad9Uc;WFbGcjdadca0EhmaialfgPar9Rgoadfhsavaoadz1jjjbgzceVhHcbhOdndninaeaO9nmeaPax9RaD6mdamaeaO9RaOamfgoae6EgAcsfglc9WGhCabaOad2fhXaAcethQaxaDfhiaOaeaoaeao6E9RhLalcl4cifcd4hKazcj;cbfaAfhYcbh8AazcjdfhEaHh3incbhodnawTmbaxa8Acd4fRbbhokaocFeGh5cbh8Eazcj;cbfhqinaih8Fdndndndna5a8Ecet4ciGgoc9:fPdebdkaPa8F9RaA6mrazcj;cbfa8EaA2fa8FaAz1jjjb8Aa8FaAfhixdkazcj;cbfa8EaA2fcbaAz:jjjjb8Aa8FhixekaPa8F9RaK6mva8FaKfhidnaCTmbaPai9RcK6mbaocdtc:q1jjbfcj1jjbawEhaczhrcbhlinargoc9Wfghaqfhrdndndndndndnaaa8Fahco4fRbbalcoG4ciGcdtfydbPDbedvivvvlvkar9cb83bbarcwf9cb83bbxlkarcbaiRbdai8Xbb9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:gg9cjjjjjz:dg8J9qE86bbaqaofgrcGfag9c8F1:NghcKtc8F91aicdfa8J9c8N1:Nfg8KRbbG86bbarcVfcba8KahcjeGcr4fghRbbag9cjjjjjl:dg8J9qE86bbarc7fcbaha8J9c8L1:NfghRbbag9cjjjjjd:dg8J9qE86bbarctfcbaha8J9c8K1:NfghRbbag9cjjjjje:dg8J9qE86bbarc91fcbaha8J9c8J1:NfghRbbag9cjjjj;ab:dg8J9qE86bbarc4fcbaha8J9cg1:NfghRbbag9cjjjja:dg8J9qE86bbarc93fcbaha8J9ch1:NfghRbbag9cjjjjz:dgg9qE86bbarc94fcbahag9ca1:NfghRbbai8Xbe9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:gg9cjjjjjz:dg8J9qE86bbarc95fag9c8F1:NgicKtc8F91aha8J9c8N1:NfghRbbG86bbarc96fcbahaicjeGcr4fgiRbbag9cjjjjjl:dg8J9qE86bbarc97fcbaia8J9c8L1:NfgiRbbag9cjjjjjd:dg8J9qE86bbarc98fcbaia8J9c8K1:NfgiRbbag9cjjjjje:dg8J9qE86bbarc99fcbaia8J9c8J1:NfgiRbbag9cjjjj;ab:dg8J9qE86bbarc9:fcbaia8J9cg1:NfgiRbbag9cjjjja:dg8J9qE86bbarcufcbaia8J9ch1:NfgiRbbag9cjjjjz:dgg9qE86bbaiag9ca1:NfhixikaraiRblaiRbbghco4g8Ka8KciSg8KE86bbaqaofgrcGfaiclfa8Kfg8KRbbahcl4ciGg8La8LciSg8LE86bbarcVfa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc7fa8Ka8Lfg8KRbbahciGghahciSghE86bbarctfa8Kahfg8KRbbaiRbeghco4g8La8LciSg8LE86bbarc91fa8Ka8Lfg8KRbbahcl4ciGg8La8LciSg8LE86bbarc4fa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc93fa8Ka8Lfg8KRbbahciGghahciSghE86bbarc94fa8Kahfg8KRbbaiRbdghco4g8La8LciSg8LE86bbarc95fa8Ka8Lfg8KRbbahcl4ciGg8La8LciSg8LE86bbarc96fa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc97fa8Ka8Lfg8KRbbahciGghahciSghE86bbarc98fa8KahfghRbbaiRbigico4g8Ka8KciSg8KE86bbarc99faha8KfghRbbaicl4ciGg8Ka8KciSg8KE86bbarc9:faha8KfghRbbaicd4ciGg8Ka8KciSg8KE86bbarcufaha8KfgrRbbaiciGgiaiciSgiE86bbaraifhixdkaraiRbwaiRbbghcl4g8Ka8KcsSg8KE86bbaqaofgrcGfaicwfa8Kfg8KRbbahcsGghahcsSghE86bbarcVfa8KahfghRbbaiRbeg8Kcl4g8La8LcsSg8LE86bbarc7faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarctfaha8KfghRbbaiRbdg8Kcl4g8La8LcsSg8LE86bbarc91faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc4faha8KfghRbbaiRbig8Kcl4g8La8LcsSg8LE86bbarc93faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc94faha8KfghRbbaiRblg8Kcl4g8La8LcsSg8LE86bbarc95faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc96faha8KfghRbbaiRbvg8Kcl4g8La8LcsSg8LE86bbarc97faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc98faha8KfghRbbaiRbog8Kcl4g8La8LcsSg8LE86bbarc99faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc9:faha8KfghRbbaiRbrgicl4g8Ka8KcsSg8KE86bbarcufaha8KfgrRbbaicsGgiaicsSgiE86bbaraifhixekarai8Pbb83bbarcwfaicwf8Pbb83bbaiczfhikdnaoaC9pmbalcdfhlaoczfhraPai9RcL0mekkaoaC6moaimexokaCmva8FTmvkaqaAfhqa8Ecefg8Ecl9hmbkdndndndnawTmbasa8Acd4fRbbgociGPlbedrbkaATmdaza8Afh8Fazcj;cbfhhcbh8EaEhaina8FRbbhraahocbhlinaoahalfRbbgqce4cbaqceG9R7arfgr86bbaoadfhoaAalcefgl9hmbkaacefhaa8Fcefh8FahaAfhha8Ecefg8Ecl9hmbxikkaATmeaza8Afhaazcj;cbfhhcbhoceh8EaYh8FinaEaofhlaa8Vbbhrcbhoinala8FaofRbbcwtahaofRbbgqVc;:FiGce4cbaqceG9R7arfgr87bbaladfhlaLaocefgofmbka8FaQfh8FcdhoaacdfhaahaQfhha8EceGhlcbh8EalmbxdkkaATmbcbaocl49Rh8Eaza8AfRbbhqcwhoa3hlinalRbbaotaqVhqalcefhlaocwfgoca9hmbkcbhhaEh8FaYhainazcj;cbfahfRbbhrcwhoaahlinalRbbaotarVhralaAfhlaocwfgoca9hmbkara8E93aq7hqcbhoa8Fhlinalaqao486bbalcefhlaocwfgoca9hmbka8Fadfh8FaacefhaahcefghaA9hmbkkaEclfhEa3clfh3a8Aclfg8Aad6mbkaXazcjdfaAad2z1jjjb8AazazcjdfaAcufad2fadz1jjjb8AaAaOfhOaihxaimbkc9:hoxdkcbc99aPax9RakSEhoxekc9:hokavcj;kbf8Kjjjjbaok:XseHu8Jjjjjbc;ae9Rgv8Kjjjjbc9:hodnaeci9UgrcHfal0mbcuhoaiRbbgwc;WeGc;Ge9hmbawcsGgDce0mbavc;abfcFecjez:jjjjb8AavcUf9cu83ibavc8Wf9cu83ibavcyf9cu83ibavcaf9cu83ibavcKf9cu83ibavczf9cu83ibav9cu83iwav9cu83ibaialfc9WfhqaicefgwarfhldnaeTmbcmcsaDceSEhkcbhxcbhmcbhrcbhicbhoindnalaq9nmbc9:hoxikdndnawRbbgDc;Ve0mbavc;abfaoaDcu7gPcl4fcsGcitfgsydlhzasydbhHdndnaDcsGgsak9pmbavaiaPfcsGcdtfydbaxasEhDaxasTgOfhxxekdndnascsSmbcehOasc987asamffcefhDxekalcefhDal8SbbgscFeGhPdndnascu9mmbaDhlxekalcvfhlaPcFbGhPcrhsdninaD8SbbgOcFbGastaPVhPaOcu9kmeaDcefhDascrfgsc8J9hmbxdkkaDcefhlkcehOaPce4cbaPceG9R7amfhDkaDhmkavc;abfaocitfgsaDBdbasazBdlavaicdtfaDBdbavc;abfaocefcsGcitfgsaHBdbasaDBdlaocdfhoaOaifhidnadcd9hmbabarcetfgsaH87ebasclfaD87ebascdfaz87ebxdkabarcdtfgsaHBdbascwfaDBdbasclfazBdbxekdnaDcpe0mbaxcefgOavaiaqaDcsGfRbbgscl49RcsGcdtfydbascz6gPEhDavaias9RcsGcdtfydbaOaPfgzascsGgOEhsaOThOdndnadcd9hmbabarcetfgHax87ebaHclfas87ebaHcdfaD87ebxekabarcdtfgHaxBdbaHcwfasBdbaHclfaDBdbkavaicdtfaxBdbavc;abfaocitfgHaDBdbaHaxBdlavaicefgicsGcdtfaDBdbavc;abfaocefcsGcitfgHasBdbaHaDBdlavaiaPfgicsGcdtfasBdbavc;abfaocdfcsGcitfgDaxBdbaDasBdlaocifhoaiaOfhiazaOfhxxekaxcbalRbbgHEgAaDc;:eSgDfhzaHcsGhCaHcl4hXdndnaHcs0mbazcefhOxekazhOavaiaX9RcsGcdtfydbhzkdndnaCmbaOcefhxxekaOhxavaiaH9RcsGcdtfydbhOkdndnaDTmbalcefhDxekalcdfhDal8SbegPcFeGhsdnaPcu9kmbalcofhAascFbGhscrhldninaD8SbbgPcFbGaltasVhsaPcu9kmeaDcefhDalcrfglc8J9hmbkaAhDxekaDcefhDkasce4cbasceG9R7amfgmhAkdndnaXcsSmbaDhsxekaDcefhsaD8SbbglcFeGhPdnalcu9kmbaDcvfhzaPcFbGhPcrhldninas8SbbgDcFbGaltaPVhPaDcu9kmeascefhsalcrfglc8J9hmbkazhsxekascefhskaPce4cbaPceG9R7amfgmhzkdndnaCcsSmbashlxekascefhlas8SbbgDcFeGhPdnaDcu9kmbascvfhOaPcFbGhPcrhDdninal8SbbgscFbGaDtaPVhPascu9kmealcefhlaDcrfgDc8J9hmbkaOhlxekalcefhlkaPce4cbaPceG9R7amfgmhOkdndnadcd9hmbabarcetfgDaA87ebaDclfaO87ebaDcdfaz87ebxekabarcdtfgDaABdbaDcwfaOBdbaDclfazBdbkavc;abfaocitfgDazBdbaDaABdlavaicdtfaABdbavc;abfaocefcsGcitfgDaOBdbaDazBdlavaicefgicsGcdtfazBdbavc;abfaocdfcsGcitfgDaABdbaDaOBdlavaiaHcz6aXcsSVfgicsGcdtfaOBdbaiaCTaCcsSVfhiaocifhokawcefhwaocsGhoaicsGhiarcifgrae6mbkkcbc99alaqSEhokavc;aef8Kjjjjbaok:clevu8Jjjjjbcz9Rhvdnaecvfal9nmbc9:skdnaiRbbc;:eGc;qeSmbcuskav9cb83iwaicefhoaialfc98fhrdnaeTmbdnadcdSmbcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcdtfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgiBdbalaiBdbawcefgwae9hmbxdkkcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcetfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgi87ebalaiBdbawcefgwae9hmbkkcbc99aoarSEk:Lvoeue99dud99eud99dndnadcl9hmbaeTmeindndnabcdfgd8Sbb:Yab8Sbbgi:Ygl:l:tabcefgv8Sbbgo:Ygr:l:tgwJbb;:9cawawNJbbbbawawJbbbb9GgDEgq:mgkaqaicb9iEalMgwawNakaqaocb9iEarMgqaqNMM:r:vglNJbbbZJbbb:;aDEMgr:lJbbb9p9DTmbar:Ohixekcjjjj94hikadai86bbdndnaqalNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkavad86bbdndnawalNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohdxekcjjjj94hdkabad86bbabclfhbaecufgembxdkkaeTmbindndnabclfgd8Ueb:Yab8Uebgi:Ygl:l:tabcdfgv8Uebgo:Ygr:l:tgwJb;:FSawawNJbbbbawawJbbbb9GgDEgq:mgkaqaicb9iEalMgwawNakaqaocb9iEarMgqaqNMM:r:vglNJbbbZJbbb:;aDEMgr:lJbbb9p9DTmbar:Ohixekcjjjj94hikadai87ebdndnaqalNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkavad87ebdndnawalNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohdxekcjjjj94hdkabad87ebabcwfhbaecufgembkkk;oiliui99iue99dnaeTmbcbhiabhlindndnJ;Zl81Zalcof8UebgvciV:Y:vgoal8Ueb:YNgrJb;:FSNJbbbZJbbb:;arJbbbb9GEMgw:lJbbb9p9DTmbaw:OhDxekcjjjj94hDkalclf8Uebhqalcdf8UebhkabaiavcefciGfcetfaD87ebdndnaoak:YNgwJb;:FSNJbbbZJbbb:;awJbbbb9GEMgx:lJbbb9p9DTmbax:OhDxekcjjjj94hDkabaiavciGfgkcd7cetfaD87ebdndnaoaq:YNgoJb;:FSNJbbbZJbbb:;aoJbbbb9GEMgx:lJbbb9p9DTmbax:OhDxekcjjjj94hDkabaiavcufciGfcetfaD87ebdndnJbbjZararN:tawawN:taoaoN:tgrJbbbbarJbbbb9GE:rJb;:FSNJbbbZMgr:lJbbb9p9DTmbar:Ohvxekcjjjj94hvkabakcetfav87ebalcwfhlaiclfhiaecufgembkkk9mbdnadcd4ae2gdTmbinababydbgecwtcw91:Yaece91cjjj98Gcjjj;8if::NUdbabclfhbadcufgdmbkkk9teiucbcbyd:K1jjbgeabcifc98GfgbBd:K1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;teeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk:3eedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdxaialBdwaialBdlaialBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabkk81dbcjwk8Kbbbbdbbblbbbwbbbbbbbebbbdbbblbbbwbbbbc:Kwkl8WNbb",e="b9H79TebbbeKl9Gbb9Gvuuuuueu9Giuuub9Geueuikqbbebeedddilve9Weeeviebeoweuec:q:6dkr;leDo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9KW9J9V9KW9wWVtW949c919M9MWVbdY9TW79O9V9Wt9F9KW9J9V9KW69U9KW949c919M9MWVblE9TW79O9V9Wt9F9KW9J9V9KW69U9KW949tWG91W9U9JWbvL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9p9JtboK9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9r919HtbrL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVT949Wbwl79IV9RbDq;G9Mqlbzik9:evu8Jjjjjbcz9Rhbcbheincbhdcbhiinabcwfadfaicjuaead4ceGglE86bbaialfhiadcefgdcw9hmbkaec:q:yjjbfai86bbaecitc:q1jjbfab8Piw83ibaecefgecjd9hmbkk:183lYud97dur978Jjjjjbcj;kb9Rgv8Kjjjjbc9:hodnalTmbcuhoaiRbbgrc;WeGc:Ge9hmbarcsGgwce0mbc9:hoalcufadcd4cbawEgDadfgrcKcaawEgqaraq0Egk6mbaicefhxavaialfgmar9Rgoad;8qbbcj;abad9Uc;WFbGcjdadca0EhPdndndnadTmbaoadfhscbhzinaeaz9nmdamax9RaD6miabazad2fhHaxaDfhOaPaeaz9RazaPfae6EgAcsfgocl4cifcd4hCavcj;cbfaoc9WGgXcetfhQavcj;cbfaXci2fhLavcj;cbfaXfhKcbhYaoc;ab6h8AincbhodnawTmbaxaYcd4fRbbhokaocFeGhEcbh3avcj;cbfh5indndndndnaEa3cet4ciGgoc9:fPdebdkamaO9RaX6mwavcj;cbfa3aX2faOaX;8qbbaOaAfhOxdkavcj;cbfa3aX2fcbaX;8kbxekamaO9RaC6moaoclVcbawEhraOaCfhocbhidna8Ambamao9Rc;Gb6mbcbhlina5alfhidndndndndndnaOalco4fRbbgqciGarfPDbedibledibkaipxbbbbbbbbbbbbbbbbpklbxlkaiaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaoclffahc:q:yjjbfRbbfhoxikaiaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaocwffahc:q:yjjbfRbbfhoxdkaiaopbbbpklbaoczfhoxekaiaopbbdaoRbbgacitc:q1jjbfpbibaac:q:yjjbfRbbgapsaoRbeghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpklbaaaocdffahc:q:yjjbfRbbfhokdndndndndndnaqcd4ciGarfPDbedibledibkaiczfpxbbbbbbbbbbbbbbbbpklbxlkaiczfaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaoclffahc:q:yjjbfRbbfhoxikaiczfaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaocwffahc:q:yjjbfRbbfhoxdkaiczfaopbbbpklbaoczfhoxekaiczfaopbbdaoRbbgacitc:q1jjbfpbibaac:q:yjjbfRbbgapsaoRbeghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpklbaaaocdffahc:q:yjjbfRbbfhokdndndndndndnaqcl4ciGarfPDbedibledibkaicafpxbbbbbbbbbbbbbbbbpklbxlkaicafaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaoclffahc:q:yjjbfRbbfhoxikaicafaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaocwffahc:q:yjjbfRbbfhoxdkaicafaopbbbpklbaoczfhoxekaicafaopbbdaoRbbgacitc:q1jjbfpbibaac:q:yjjbfRbbgapsaoRbeghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpklbaaaocdffahc:q:yjjbfRbbfhokdndndndndndnaqco4arfPDbedibledibkaic8Wfpxbbbbbbbbbbbbbbbbpklbxlkaic8Wfaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngicitc:q1jjbfpbibaic:q:yjjbfRbbgipsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Ngqcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaiaoclffaqc:q:yjjbfRbbfhoxikaic8Wfaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngicitc:q1jjbfpbibaic:q:yjjbfRbbgipsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Ngqcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaiaocwffaqc:q:yjjbfRbbfhoxdkaic8Wfaopbbbpklbaoczfhoxekaic8WfaopbbdaoRbbgicitc:q1jjbfpbibaic:q:yjjbfRbbgipsaoRbegqcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpklbaiaocdffaqc:q:yjjbfRbbfhokalc;abfhialcjefaX0meaihlamao9Rc;Fb0mbkkdnaiaX9pmbaici4hlinamao9RcK6mwa5aifhqdndndndndndnaOaico4fRbbalcoG4ciGarfPDbedibledibkaqpxbbbbbbbbbbbbbbbbpkbbxlkaqaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spkbbaaaoclffahc:q:yjjbfRbbfhoxikaqaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spkbbaaaocwffahc:q:yjjbfRbbfhoxdkaqaopbbbpkbbaoczfhoxekaqaopbbdaoRbbgacitc:q1jjbfpbibaac:q:yjjbfRbbgapsaoRbeghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpkbbaaaocdffahc:q:yjjbfRbbfhokalcdfhlaiczfgiaX6mbkkaohOaoTmoka5aXfh5a3cefg3cl9hmbkdndndndnawTmbasaYcd4fRbbglciGPlbedwbkaXTmdavcjdfaYfhlavaYfpbdbhgcbhoinalavcj;cbfaofpblbg8JaKaofpblbg8KpmbzeHdOiAlCvXoQrLg8LaQaofpblbg8MaLaofpblbg8NpmbzeHdOiAlCvXoQrLgypmbezHdiOAlvCXorQLg8Ecep9Ta8Epxeeeeeeeeeeeeeeeeg8Fp9op9Hp9rg8Eagp9Uggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp9Uggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp9Uggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp9Uggp9Abbbaladfglaga8LaypmwDKYqk8AExm35Ps8E8Fg8Ecep9Ta8Ea8Fp9op9Hp9rg8Ep9Uggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp9Uggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp9Uggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp9Uggp9Abbbaladfglaga8Ja8KpmwKDYq8AkEx3m5P8Es8Fg8Ja8Ma8NpmwKDYq8AkEx3m5P8Es8Fg8KpmbezHdiOAlvCXorQLg8Ecep9Ta8Ea8Fp9op9Hp9rg8Ep9Uggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp9Uggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp9Uggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp9Uggp9Abbbaladfglaga8Ja8KpmwDKYqk8AExm35Ps8E8Fg8Ecep9Ta8Ea8Fp9op9Hp9rg8Ep9Ug8Fp9Abbbaladfgla8Fa8Ea8Epmlvorlvorlvorlvorp9Ug8Fp9Abbbaladfgla8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9Ug8Fp9Abbbaladfgla8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9Uggp9AbbbaladfhlaoczfgoaX6mbxikkaXTmeavcjdfaYfhlavaYfpbdbhgcbhoinalavcj;cbfaofpblbg8JaKaofpblbg8KpmbzeHdOiAlCvXoQrLg8LaQaofpblbg8MaLaofpblbg8NpmbzeHdOiAlCvXoQrLgypmbezHdiOAlvCXorQLg8Ecep:nea8Epxebebebebebebebebg8Fp9op:bep9rg8Eagp:oeggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp:oeggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp:oeggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp:oeggp9Abbbaladfglaga8LaypmwDKYqk8AExm35Ps8E8Fg8Ecep:nea8Ea8Fp9op:bep9rg8Ep:oeggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp:oeggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp:oeggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp:oeggp9Abbbaladfglaga8Ja8KpmwKDYq8AkEx3m5P8Es8Fg8Ja8Ma8NpmwKDYq8AkEx3m5P8Es8Fg8KpmbezHdiOAlvCXorQLg8Ecep:nea8Ea8Fp9op:bep9rg8Ep:oeggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp:oeggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp:oeggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp:oeggp9Abbbaladfglaga8Ja8KpmwDKYqk8AExm35Ps8E8Fg8Ecep:nea8Ea8Fp9op:bep9rg8Ep:oeg8Fp9Abbbaladfgla8Fa8Ea8Epmlvorlvorlvorlvorp:oeg8Fp9Abbbaladfgla8Fa8Ea8EpmwDqkwDqkwDqkwDqkp:oeg8Fp9Abbbaladfgla8Fa8Ea8EpmxmPsxmPsxmPsxmPsp:oeggp9AbbbaladfhlaoczfgoaX6mbxdkkaXTmbcbhocbalcl4gl9Rc8FGhiavcjdfaYfhravaYfpbdbh8Finaravcj;cbfaofpblbggaKaofpblbg8JpmbzeHdOiAlCvXoQrLg8KaQaofpblbg8LaLaofpblbg8MpmbzeHdOiAlCvXoQrLg8NpmbezHdiOAlvCXorQLg8Eaip:Rea8Ealp:Sep9qg8Ea8Fp9rg8Fp9Abbbaradfgra8Fa8Ea8Epmlvorlvorlvorlvorp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9rg8Fp9Abbbaradfgra8Fa8Ka8NpmwDKYqk8AExm35Ps8E8Fg8Eaip:Rea8Ealp:Sep9qg8Ep9rg8Fp9Abbbaradfgra8Fa8Ea8Epmlvorlvorlvorlvorp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9rg8Fp9Abbbaradfgra8Faga8JpmwKDYq8AkEx3m5P8Es8Fgga8La8MpmwKDYq8AkEx3m5P8Es8Fg8JpmbezHdiOAlvCXorQLg8Eaip:Rea8Ealp:Sep9qg8Ep9rg8Fp9Abbbaradfgra8Fa8Ea8Epmlvorlvorlvorlvorp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9rg8Fp9Abbbaradfgra8Faga8JpmwDKYqk8AExm35Ps8E8Fg8Eaip:Rea8Ealp:Sep9qg8Ep9rg8Fp9Abbbaradfgra8Fa8Ea8Epmlvorlvorlvorlvorp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9rg8Fp9AbbbaradfhraoczfgoaX6mbkkaYclfgYad6mbkaHavcjdfaAad2;8qbbavavcjdfaAcufad2fad;8qbbaAazfhzc9:hoaOhxaOmbxlkkaeTmbaDalfhrcbhocuhlinaralaD9RglfaD6mdaPaeao9RaoaPfae6Eaofgoae6mbkaial9Rhxkcbc99amax9RakSEhoxekc9:hokavcj;kbf8Kjjjjbaokwbz:bjjjbk:TseHu8Jjjjjbc;ae9Rgv8Kjjjjbc9:hodnaeci9UgrcHfal0mbcuhoaiRbbgwc;WeGc;Ge9hmbawcsGgDce0mbavc;abfcFecje;8kbavcUf9cu83ibavc8Wf9cu83ibavcyf9cu83ibavcaf9cu83ibavcKf9cu83ibavczf9cu83ibav9cu83iwav9cu83ibaialfc9WfhqaicefgwarfhldnaeTmbcmcsaDceSEhkcbhxcbhmcbhrcbhicbhoindnalaq9nmbc9:hoxikdndnawRbbgDc;Ve0mbavc;abfaoaDcu7gPcl4fcsGcitfgsydlhzasydbhHdndnaDcsGgsak9pmbavaiaPfcsGcdtfydbaxasEhDaxasTgOfhxxekdndnascsSmbcehOasc987asamffcefhDxekalcefhDal8SbbgscFeGhPdndnascu9mmbaDhlxekalcvfhlaPcFbGhPcrhsdninaD8SbbgOcFbGastaPVhPaOcu9kmeaDcefhDascrfgsc8J9hmbxdkkaDcefhlkcehOaPce4cbaPceG9R7amfhDkaDhmkavc;abfaocitfgsaDBdbasazBdlavaicdtfaDBdbavc;abfaocefcsGcitfgsaHBdbasaDBdlaocdfhoaOaifhidnadcd9hmbabarcetfgsaH87ebasclfaD87ebascdfaz87ebxdkabarcdtfgsaHBdbascwfaDBdbasclfazBdbxekdnaDcpe0mbaxcefgOavaiaqaDcsGfRbbgscl49RcsGcdtfydbascz6gPEhDavaias9RcsGcdtfydbaOaPfgzascsGgOEhsaOThOdndnadcd9hmbabarcetfgHax87ebaHclfas87ebaHcdfaD87ebxekabarcdtfgHaxBdbaHcwfasBdbaHclfaDBdbkavaicdtfaxBdbavc;abfaocitfgHaDBdbaHaxBdlavaicefgicsGcdtfaDBdbavc;abfaocefcsGcitfgHasBdbaHaDBdlavaiaPfgicsGcdtfasBdbavc;abfaocdfcsGcitfgDaxBdbaDasBdlaocifhoaiaOfhiazaOfhxxekaxcbalRbbgHEgAaDc;:eSgDfhzaHcsGhCaHcl4hXdndnaHcs0mbazcefhOxekazhOavaiaX9RcsGcdtfydbhzkdndnaCmbaOcefhxxekaOhxavaiaH9RcsGcdtfydbhOkdndnaDTmbalcefhDxekalcdfhDal8SbegPcFeGhsdnaPcu9kmbalcofhAascFbGhscrhldninaD8SbbgPcFbGaltasVhsaPcu9kmeaDcefhDalcrfglc8J9hmbkaAhDxekaDcefhDkasce4cbasceG9R7amfgmhAkdndnaXcsSmbaDhsxekaDcefhsaD8SbbglcFeGhPdnalcu9kmbaDcvfhzaPcFbGhPcrhldninas8SbbgDcFbGaltaPVhPaDcu9kmeascefhsalcrfglc8J9hmbkazhsxekascefhskaPce4cbaPceG9R7amfgmhzkdndnaCcsSmbashlxekascefhlas8SbbgDcFeGhPdnaDcu9kmbascvfhOaPcFbGhPcrhDdninal8SbbgscFbGaDtaPVhPascu9kmealcefhlaDcrfgDc8J9hmbkaOhlxekalcefhlkaPce4cbaPceG9R7amfgmhOkdndnadcd9hmbabarcetfgDaA87ebaDclfaO87ebaDcdfaz87ebxekabarcdtfgDaABdbaDcwfaOBdbaDclfazBdbkavc;abfaocitfgDazBdbaDaABdlavaicdtfaABdbavc;abfaocefcsGcitfgDaOBdbaDazBdlavaicefgicsGcdtfazBdbavc;abfaocdfcsGcitfgDaABdbaDaOBdlavaiaHcz6aXcsSVfgicsGcdtfaOBdbaiaCTaCcsSVfhiaocifhokawcefhwaocsGhoaicsGhiarcifgrae6mbkkcbc99alaqSEhokavc;aef8Kjjjjbaok:clevu8Jjjjjbcz9Rhvdnaecvfal9nmbc9:skdnaiRbbc;:eGc;qeSmbcuskav9cb83iwaicefhoaialfc98fhrdnaeTmbdnadcdSmbcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcdtfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgiBdbalaiBdbawcefgwae9hmbxdkkcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcetfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgi87ebalaiBdbawcefgwae9hmbkkcbc99aoarSEk:SPliuo97eue978Jjjjjbca9Rhiaec98Ghldndnadcl9hmbdnalTmbcbhvabhdinadadpbbbgocKp:RecKp:Sep;6egraocwp:RecKp:Sep;6earp;Geaoczp:RecKp:Sep;6egwp;Gep;Kep;LegDpxbbbbbbbbbbbbbbbbp:2egqarpxbbbjbbbjbbbjbbbjgkp9op9rp;Kegrpxbb;:9cbb;:9cbb;:9cbb;:9cararp;MeaDaDp;Meawaqawakp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFbbbFbbbFbbbFbbbp9oaopxbbbFbbbFbbbFbbbFp9op9qarawp;Meaqp;Kecwp:RepxbFbbbFbbbFbbbFbbp9op9qaDawp;Meaqp;Keczp:RepxbbFbbbFbbbFbbbFbp9op9qpkbbadczfhdavclfgval6mbkkalaeSmeaipxbbbbbbbbbbbbbbbbgqpklbaiabalcdtfgdaeciGglcdtgv;8qbbdnalTmbaiaipblbgocKp:RecKp:Sep;6egraocwp:RecKp:Sep;6earp;Geaoczp:RecKp:Sep;6egwp;Gep;Kep;LegDaqp:2egqarpxbbbjbbbjbbbjbbbjgkp9op9rp;Kegrpxbb;:9cbb;:9cbb;:9cbb;:9cararp;MeaDaDp;Meawaqawakp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFbbbFbbbFbbbFbbbp9oaopxbbbFbbbFbbbFbbbFp9op9qarawp;Meaqp;Kecwp:RepxbFbbbFbbbFbbbFbbp9op9qaDawp;Meaqp;Keczp:RepxbbFbbbFbbbFbbbFbp9op9qpklbkadaiav;8qbbskdnalTmbcbhvabhdinadczfgxaxpbbbgopxbbbbbbFFbbbbbbFFgkp9oadpbbbgDaopmbediwDqkzHOAKY8AEgwczp:Reczp:Sep;6egraDaopmlvorxmPsCXQL358E8FpxFubbFubbFubbFubbp9op;7eawczp:Sep;6egwp;Gearp;Gep;Kep;Legopxbbbbbbbbbbbbbbbbp:2egqarpxbbbjbbbjbbbjbbbjgmp9op9rp;Kegrpxb;:FSb;:FSb;:FSb;:FSararp;Meaoaop;Meawaqawamp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFFbbFFbbFFbbFFbbp9oaoawp;Meaqp;Keczp:Rep9qgoarawp;Meaqp;KepxFFbbFFbbFFbbFFbbp9ogrpmwDKYqk8AExm35Ps8E8Fp9qpkbbadaDakp9oaoarpmbezHdiOAlvCXorQLp9qpkbbadcafhdavclfgval6mbkkalaeSmbaiczfpxbbbbbbbbbbbbbbbbgopklbaiaopklbaiabalcitfgdaeciGglcitgv;8qbbdnalTmbaiaipblzgopxbbbbbbFFbbbbbbFFgkp9oaipblbgDaopmbediwDqkzHOAKY8AEgwczp:Reczp:Sep;6egraDaopmlvorxmPsCXQL358E8FpxFubbFubbFubbFubbp9op;7eawczp:Sep;6egwp;Gearp;Gep;Kep;Legopxbbbbbbbbbbbbbbbbp:2egqarpxbbbjbbbjbbbjbbbjgmp9op9rp;Kegrpxb;:FSb;:FSb;:FSb;:FSararp;Meaoaop;Meawaqawamp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFFbbFFbbFFbbFFbbp9oaoawp;Meaqp;Keczp:Rep9qgoarawp;Meaqp;KepxFFbbFFbbFFbbFFbbp9ogrpmwDKYqk8AExm35Ps8E8Fp9qpklzaiaDakp9oaoarpmbezHdiOAlvCXorQLp9qpklbkadaiav;8qbbkk:oDllue97euv978Jjjjjbc8W9Rhidnaec98GglTmbcbhvabhoinaiaopbbbgraoczfgwpbbbgDpmlvorxmPsCXQL358E8Fgqczp:Segkclp:RepklbaopxbbjZbbjZbbjZbbjZpx;Zl81Z;Zl81Z;Zl81Z;Zl81Zakpxibbbibbbibbbibbbp9qp;6ep;NegkaraDpmbediwDqkzHOAKY8AEgrczp:Reczp:Sep;6ep;MegDaDp;Meakarczp:Sep;6ep;Megxaxp;Meakaqczp:Reczp:Sep;6ep;Megqaqp;Mep;Kep;Kep;Lepxbbbbbbbbbbbbbbbbp:4ep;Jepxb;:FSb;:FSb;:FSb;:FSgkp;Mepxbbn0bbn0bbn0bbn0grp;KepxFFbbFFbbFFbbFFbbgmp9oaxakp;Mearp;Keczp:Rep9qgxaDakp;Mearp;Keamp9oaqakp;Mearp;Keczp:Rep9qgkpmbezHdiOAlvCXorQLgrp5baipblbpEb:T:j83ibaocwfarp5eaipblbpEe:T:j83ibawaxakpmwDKYqk8AExm35Ps8E8Fgkp5baipblbpEd:T:j83ibaocKfakp5eaipblbpEi:T:j83ibaocafhoavclfgval6mbkkdnalaeSmbaiczfpxbbbbbbbbbbbbbbbbgkpklbaiakpklbaiabalcitfgoaeciGgvcitgw;8qbbdnavTmbaiaipblbgraipblzgDpmlvorxmPsCXQL358E8Fgqczp:Segkclp:RepklaaipxbbjZbbjZbbjZbbjZpx;Zl81Z;Zl81Z;Zl81Z;Zl81Zakpxibbbibbbibbbibbbp9qp;6ep;NegkaraDpmbediwDqkzHOAKY8AEgrczp:Reczp:Sep;6ep;MegDaDp;Meakarczp:Sep;6ep;Megxaxp;Meakaqczp:Reczp:Sep;6ep;Megqaqp;Mep;Kep;Kep;Lepxbbbbbbbbbbbbbbbbp:4ep;Jepxb;:FSb;:FSb;:FSb;:FSgkp;Mepxbbn0bbn0bbn0bbn0grp;KepxFFbbFFbbFFbbFFbbgmp9oaxakp;Mearp;Keczp:Rep9qgxaDakp;Mearp;Keamp9oaqakp;Mearp;Keczp:Rep9qgkpmbezHdiOAlvCXorQLgrp5baipblapEb:T:j83ibaiarp5eaipblapEe:T:j83iwaiaxakpmwDKYqk8AExm35Ps8E8Fgkp5baipblapEd:T:j83izaiakp5eaipblapEi:T:j83iKkaoaiaw;8qbbkk;uddiue978Jjjjjbc;ab9Rhidnadcd4ae2glc98GgvTmbcbheabhdinadadpbbbgocwp:Recwp:Sep;6eaocep:SepxbbjFbbjFbbjFbbjFp9opxbbjZbbjZbbjZbbjZp:Uep;Mepkbbadczfhdaeclfgeav6mbkkdnavalSmbaic8WfpxbbbbbbbbbbbbbbbbgopklbaicafaopklbaiczfaopklbaiaopklbaiabavcdtfgdalciGgecdtgv;8qbbdnaeTmbaiaipblbgocwp:Recwp:Sep;6eaocep:SepxbbjFbbjFbbjFbbjFp9opxbbjZbbjZbbjZbbjZp:Uep;Mepklbkadaiav;8qbbkk9teiucbcbydj1jjbgeabcifc98GfgbBdj1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaikkkebcjwklz:Dbb",s=new Uint8Array([0,97,115,109,1,0,0,0,1,4,1,96,0,0,3,3,2,0,0,5,3,1,0,1,12,1,0,10,22,2,12,0,65,0,65,0,65,0,252,10,0,0,11,7,0,65,0,253,15,26,11]),r=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var a=WebAssembly.validate(s)?o(e):o(t),n,i=WebAssembly.instantiate(a,{}).then(function(h){n=h.instance,n.exports.__wasm_call_ctors()});function o(h){for(var m=new Uint8Array(h.length),v=0;v<h.length;++v){var w=h.charCodeAt(v);m[v]=w>96?w-97:w>64?w-39:w+4}for(var x=0,v=0;v<h.length;++v)m[x++]=m[v]<60?r[m[v]]:(m[v]-60)*64+m[++v];return m.buffer.slice(0,x)}function c(h,m,v,w,x,A,S){var T=h.exports.sbrk,N=w+3&-4,_=T(N*x),I=T(A.length),C=new Uint8Array(h.exports.memory.buffer);C.set(A,I);var R=m(_,w,x,I,A.length);if(R==0&&S&&S(_,N,x),v.set(C.subarray(_,_+w*x)),T(_-T(0)),R!=0)throw new Error("Malformed buffer data: "+R)}var l={NONE:"",OCTAHEDRAL:"meshopt_decodeFilterOct",QUATERNION:"meshopt_decodeFilterQuat",EXPONENTIAL:"meshopt_decodeFilterExp"},d={ATTRIBUTES:"meshopt_decodeVertexBuffer",TRIANGLES:"meshopt_decodeIndexBuffer",INDICES:"meshopt_decodeIndexSequence"},f=[],p=0;function y(h){var m={object:new Worker(h),pending:0,requests:{}};return m.object.onmessage=function(v){var w=v.data;m.pending-=w.count,m.requests[w.id][w.action](w.value),delete m.requests[w.id]},m}function g(h){for(var m="self.ready = WebAssembly.instantiate(new Uint8Array(["+new Uint8Array(a)+"]), {}).then(function(result) { result.instance.exports.__wasm_call_ctors(); return result.instance; });self.onmessage = "+b.name+";"+c.toString()+b.toString(),v=new Blob([m],{type:"text/javascript"}),w=URL.createObjectURL(v),x=f.length;x<h;++x)f[x]=y(w);for(var x=h;x<f.length;++x)f[x].object.postMessage({});f.length=h,URL.revokeObjectURL(w)}function u(h,m,v,w,x){for(var A=f[0],S=1;S<f.length;++S)f[S].pending<A.pending&&(A=f[S]);return new Promise(function(T,N){var _=new Uint8Array(v),I=++p;A.pending+=h,A.requests[I]={resolve:T,reject:N},A.object.postMessage({id:I,count:h,size:m,source:_,mode:w,filter:x},[_.buffer])})}function b(h){var m=h.data;if(!m.id)return self.close();self.ready.then(function(v){try{var w=new Uint8Array(m.count*m.size);c(v,v.exports[m.mode],w,m.count,m.size,m.source,v.exports[m.filter]),self.postMessage({id:m.id,count:m.count,action:"resolve",value:w},[w.buffer])}catch(x){self.postMessage({id:m.id,count:m.count,action:"reject",value:x})}})}return{ready:i,supported:!0,useWorkers:function(h){g(h)},decodeVertexBuffer:function(h,m,v,w,x){c(n,n.exports.meshopt_decodeVertexBuffer,h,m,v,w,n.exports[l[x]])},decodeIndexBuffer:function(h,m,v,w){c(n,n.exports.meshopt_decodeIndexBuffer,h,m,v,w)},decodeIndexSequence:function(h,m,v,w){c(n,n.exports.meshopt_decodeIndexSequence,h,m,v,w)},decodeGltfBuffer:function(h,m,v,w,x,A){c(n,n.exports[d[x]],h,m,v,w,n.exports[l[A]])},decodeGltfBufferAsync:function(h,m,v,w,x){return f.length>0?u(h,m,v,d[w],l[x]):i.then(function(){var A=new Uint8Array(h*m);return c(n,n.exports[d[w]],A,h,m,v,n.exports[l[x]]),A})}}})();var DT=(function(){var t="b9H79Tebbbetm9Geueu9Geub9Gbb9Gsuuuuuuuuuuuu99uueu9Gvuuuuub9Gruuuuuuub9Gvuuuuue999Gvuuuuueu9Gquuuuuuu99uueu9Gwuuuuuu99ueu9Giuuue999Gluuuueu9GiuuueuiOHdilvorlwiDqkbxxbelve9Weiiviebeoweuec:G:Pdkr:Tewo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bbz9TW79O9V9Wt9F79P9T9W29P9M95br8E9TW79O9V9Wt9F79P9T9W29P9M959x9Pt9OcttV9P9I91tW7bwQ9TW79O9V9Wt9F79P9T9W29P9M959q9V9P9Ut7bDX9TW79O9V9Wt9F79P9T9W29P9M959t9J9H2Wbqa9TW79O9V9Wt9F9V9Wt9P9T9P96W9wWVtW94SWt9J9O9sW9T9H9Wbkl79IV9RbxDwebcekdzsq;B:xeHdbkM9Hi8Au8A99Au8Jjjjjbc;W;qb9Rgs8Kjjjjbcbhzascxfcbc;Kbz:ojjjb8AdnabaeSmbabaeadcdtz:njjjb8AkdndnamcdGmbascxfhHcbhOxekasalcrfci4gecbyd:m:jjjbHjjjjbbgABdxasceBd2aAcbaez:ojjjbhCcbhlcbhednadTmbcbhlabheadhAinaCaeydbgXci4fgQaQRbbgQceaXcrGgXtV86bbaQcu7aX4ceGalfhlaeclfheaAcufgAmbkcualcdtalcFFFFi0EhekascCfhHasaecbyd:m:jjjbHjjjjbbgOBdzascdBd2alcd4alfhXcehAinaAgecethAaeaX6mbkcdhzcbhLascuaecdtgAaecFFFFi0Ecbyd:m:jjjbHjjjjbbgXBdCasciBd2aXcFeaAz:ojjjbhKdnadTmbaecufhYcbh8AindndnaKabaLcdtfgEydbgQc:v;t;h;Ev2aYGgXcdtfgCydbgAcuSmbceheinaOaAcdtfydbaQSmdaXaefhAaecefheaKaAaYGgXcdtfgCydbgAcu9hmbkkaOa8AcdtfaQBdbaCa8ABdba8AhAa8Acefh8AkaEaABdbaLcefgLad9hmbkkaKcbyd1:jjjbH:bjjjbbascdBd2kcbh3aHcualcefgecdtaecFFFFi0Ecbyd:m:jjjbHjjjjbbg5Bdbasa5BdlasazceVgeBd2ascxfaecdtfcuadcitadcFFFFe0Ecbyd:m:jjjbHjjjjbbg8EBdbasa8EBdwasazcdfgeBd2asclfabadalcbz:cjjjbascxfaecdtfcualcdtgealcFFFFi0Eg8Fcbyd:m:jjjbHjjjjbbgABdbasazcifgXBd2ascxfaXcdtfa8Fcbyd:m:jjjbHjjjjbbgaBdbasazclVBd2aAaaaialavaOascxfz:djjjbalcbyd:m:jjjbHjjjjbbhCascxfasyd2ghcdtfaCBdbasahcefgXBd2ascxfaXcdtfa8Fcbyd:m:jjjbHjjjjbbgXBdbasahcdfgQBd2ascxfaQcdtfa8Fcbyd:m:jjjbHjjjjbbgQBdbasahcifggBd2aXcFeaez:ojjjbh8JaQcFeaez:ojjjbh8KdnalTmba8Ecwfh8Lindna5a3gQcefg3cdtfydbgKa5aQcdtgefydbgXSmbaKaX9Rhza8EaXcitfhHa8Kaefh8Ma8JaefhEcbhYindndnaHaYcitfydbg8AaQ9hmbaEaQBdba8MaQBdbxekdna5a8Acdtg8NfgeclfydbgXaeydbgeSmba8EaecitgKfydbaQSmeaXae9Rhyaecu7aXfhLa8LaKfhXcbheinaLaeSmeaecefheaXydbhKaXcwfhXaKaQ9hmbkaeay6meka8Ka8NfgeaQa8AaeydbcuSEBdbaEa8AaQaEydbcuSEBdbkaYcefgYaz9hmbkka3al9hmbkaAhXaahQa8KhKa8JhYcbheindndnaeaXydbg8A9hmbdnaeaQydbg8A9hmbaYydbh8AdnaKydbgLcu9hmba8Acu9hmbaCaefcb86bbxikaCaefhEdnaeaLSmbaea8ASmbaEce86bbxikaEcl86bbxdkdnaeaaa8AcdtgLfydb9hmbdnaKydbgEcuSmbaeaESmbaYydbgzcuSmbaeazSmba8KaLfydbgHcuSmbaHa8ASmba8JaLfydbgLcuSmbaLa8ASmbdnaAaEcdtfydbg8AaAaLcdtfydb9hmba8AaAazcdtfydbgLSmbaLaAaHcdtfydb9hmbaCaefcd86bbxlkaCaefcl86bbxikaCaefcl86bbxdkaCaefcl86bbxekaCaefaCa8AfRbb86bbkaXclfhXaQclfhQaKclfhKaYclfhYalaecefge9hmbkdnaqTmbdndnaOTmbaOheaAhXalhQindnaqaeydbfRbbTmbaCaXydbfcl86bbkaeclfheaXclfhXaQcufgQmbxdkkaAhealhXindnaqRbbTmbaCaeydbfcl86bbkaqcefhqaeclfheaXcufgXmbkkaAhealhQaChXindnaCaeydbfRbbcl9hmbaXcl86bbkaeclfheaXcefhXaQcufgQmbkkamceGTmbaChealhXindnaeRbbce9hmbaecl86bbkaecefheaXcufgXmbkkascxfagcdtfcualcx2alc;v:Q;v:Qe0Ecbyd:m:jjjbHjjjjbbg3BdbasahclfgHBd2a3aialavaOz:ejjjbh8PdndnaDmbcbhgcbh8Lxekcbh8LawhecbhXindnaeIdbJbbbb9ETmbasc;Wbfa8LcdtfaXBdba8Lcefh8LkaeclfheaDaXcefgX9hmbkascxfaHcdtfcua8Lal2gecdtaecFFFFi0Ecbyd:m:jjjbHjjjjbbggBdbasahcvfgHBd2alTmba8LTmbarcd4hEdnaOTmba8Lcdthzcbh8AaghLinaoaOa8AcdtfydbaE2cdtfhYasc;WbfheaLhXa8LhQinaXaYaeydbcdtgKfIdbawaKfIdbNUdbaeclfheaXclfhXaQcufgQmbkaLazfhLa8Acefg8Aal9hmbxdkka8Lcdthzcbh8AaghLinaoa8AaE2cdtfhYasc;WbfheaLhXa8LhQinaXaYaeydbcdtgKfIdbawaKfIdbNUdbaeclfheaXclfhXaQcufgQmbkaLazfhLa8Acefg8Aal9hmbkkascxfaHcdtfcualc8S2gealc;D;O;f8U0EgQcbyd:m:jjjbHjjjjbbgXBdbasaHcefgKBd2aXcbaez:ojjjbhqdndndna8LTmbascxfaKcdtfaQcbyd:m:jjjbHjjjjbbgvBdbasaHcdfgXBd2avcbaez:ojjjb8AascxfaXcdtfcua8Lal2gecltgXaecFFFFb0Ecbyd:m:jjjbHjjjjbbgiBdbasaHcifBd2aicbaXz:ojjjb8AadmexdkcbhvcbhiadTmekcbhYabhXindna3aXclfydbg8Acx2fgeIdba3aXydbgLcx2fgQIdbgI:tg8Ra3aXcwfydbgEcx2fgKIdlaQIdlg8S:tgRNaKIdbaI:tg8UaeIdla8S:tg8VN:tg8Wa8WNa8VaKIdwaQIdwg8X:tg8YNaRaeIdwa8X:tg8VN:tgRaRNa8Va8UNa8Ya8RN:tg8Ra8RNMM:rg8UJbbbb9ETmba8Wa8U:vh8Wa8Ra8U:vh8RaRa8U:vhRkaqaAaLcdtfydbc8S2fgeaRa8U:rg8UaRNNg8VaeIdbMUdbaea8Ra8Ua8RNg8ZNg8YaeIdlMUdlaea8Wa8Ua8WNg80Ng81aeIdwMUdwaea8ZaRNg8ZaeIdxMUdxaea80aRNgBaeIdzMUdzaea80a8RNg80aeIdCMUdCaeaRa8Ua8Wa8XNaRaINa8Sa8RNMM:mg8SNgINgRaeIdKMUdKaea8RaINg8RaeId3MUd3aea8WaINg8WaeIdaMUdaaeaIa8SNgIaeId8KMUd8Kaea8UaeIdyMUdyaqaAa8Acdtfydbc8S2fgea8VaeIdbMUdbaea8YaeIdlMUdlaea81aeIdwMUdwaea8ZaeIdxMUdxaeaBaeIdzMUdzaea80aeIdCMUdCaeaRaeIdKMUdKaea8RaeId3MUd3aea8WaeIdaMUdaaeaIaeId8KMUd8Kaea8UaeIdyMUdyaqaAaEcdtfydbc8S2fgea8VaeIdbMUdbaea8YaeIdlMUdlaea81aeIdwMUdwaea8ZaeIdxMUdxaeaBaeIdzMUdzaea80aeIdCMUdCaeaRaeIdKMUdKaea8RaeId3MUd3aea8WaeIdaMUdaaeaIaeId8KMUd8Kaea8UaeIdyMUdyaXcxfhXaYcifgYad6mbkcbhzabhLinabazcdtfh8AcbhXinaCa8AaXc;a1jjbfydbcdtfydbgQfRbbhedndnaCaLaXfydbgKfRbbgYc99fcFeGcpe0mbaec99fcFeGc;:e6mekdnaYcufcFeGce0mba8JaKcdtfydbaQ9hmekdnaecufcFeGce0mba8KaQcdtfydbaK9hmekdnaYcv2aefc:G1jjbfRbbTmbaAaQcdtfydbaAaKcdtfydb0mekJbbacJbbacJbbjZaecFeGceSEaYceSEh80dna3a8AaXc;e1jjbfydbcdtfydbcx2fgeIdwa3aKcx2fgYIdwg8S:tg8Wa3aQcx2fgEIdwa8S:tgRaRNaEIdbaYIdbg8X:tg8Ra8RNaEIdlaYIdlg8V:tg8Ua8UNMMgINa8WaRNaeIdba8X:tg81a8RNa8UaeIdla8V:tg8ZNMMg8YaRN:tg8Wa8WNa81aINa8Ya8RN:tgRaRNa8ZaINa8Ya8UN:tg8Ra8RNMM:rg8UJbbbb9ETmba8Wa8U:vh8Wa8Ra8U:vh8RaRa8U:vhRkaqaAaKcdtfydbc8S2fgeaRa80aI:rNg8UaRNNg8YaeIdbMUdbaea8Ra8Ua8RNg80Ng81aeIdlMUdlaea8Wa8Ua8WNgINg8ZaeIdwMUdwaea80aRNg80aeIdxMUdxaeaIaRNgBaeIdzMUdzaeaIa8RNg83aeIdCMUdCaeaRa8Ua8Wa8SNaRa8XNa8Va8RNMM:mg8SNgINgRaeIdKMUdKaea8RaINg8RaeId3MUd3aea8WaINg8WaeIdaMUdaaeaIa8SNgIaeId8KMUd8Kaea8UaeIdyMUdyaqaAaQcdtfydbc8S2fgea8YaeIdbMUdbaea81aeIdlMUdlaea8ZaeIdwMUdwaea80aeIdxMUdxaeaBaeIdzMUdzaea83aeIdCMUdCaeaRaeIdKMUdKaea8RaeId3MUd3aea8WaeIdaMUdaaeaIaeId8KMUd8Kaea8UaeIdyMUdykaXclfgXcx9hmbkaLcxfhLazcifgzad6mbka8LTmbcbhLinJbbbbh8Xa3abaLcdtfgeclfydbgEcx2fgXIdwa3aeydbgzcx2fgQIdwg8Z:tg8Ra8RNaXIdbaQIdbgB:tg8Wa8WNaXIdlaQIdlg83:tg8Ua8UNMMg80a3aecwfydbgHcx2fgeIdwa8Z:tgINa8Ra8RaINa8WaeIdbaB:tg8SNa8UaeIdla83:tg8VNMMgRN:tJbbbbJbbjZa80aIaINa8Sa8SNa8Va8VNMMg81NaRaRN:tg8Y:va8YJbbbb9BEg8YNhUa81a8RNaIaRN:ta8YNh85a80a8VNa8UaRN:ta8YNh86a81a8UNa8VaRN:ta8YNh87a80a8SNa8WaRN:ta8YNh88a81a8WNa8SaRN:ta8YNh89a8Wa8VNa8Sa8UN:tgRaRNa8UaINa8Va8RN:tgRaRNa8Ra8SNaIa8WN:tgRaRNMM:rJbbbZNhRagaza8L2gwcdtfhXagaHa8L2g8NcdtfhQagaEa8L2g5cdtfhKa8Z:mh8:a83:mhZaB:mhncbhYa8Lh8AJbbbbh8VJbbbbh8YJbbbbh80Jbbbbh81Jbbbbh8ZJbbbbhBJbbbbh83JbbbbhcJbbbbh9cinasc;WbfaYfgecwfaRa85aKIdbaXIdbgI:tg8UNaUaQIdbaI:tg8SNMg8RNUdbaeclfaRa87a8UNa86a8SNMg8WNUdbaeaRa89a8UNa88a8SNMg8UNUdbaecxfaRa8:a8RNaZa8WNaIana8UNMMMgINUdbaRa8Ra8WNNa81Mh81aRa8Ra8UNNa8ZMh8ZaRa8Wa8UNNaBMhBaRaIaINNa8XMh8XaRa8RaINNa8VMh8VaRa8WaINNa8YMh8YaRa8UaINNa80Mh80aRa8Ra8RNNa83Mh83aRa8Wa8WNNacMhcaRa8Ua8UNNa9cMh9caXclfhXaKclfhKaQclfhQaYczfhYa8Acufg8Ambkavazc8S2fgea9caeIdbMUdbaeacaeIdlMUdlaea83aeIdwMUdwaeaBaeIdxMUdxaea8ZaeIdzMUdzaea81aeIdCMUdCaea80aeIdKMUdKaea8YaeId3MUd3aea8VaeIdaMUdaaea8XaeId8KMUd8KaeaRaeIdyMUdyavaEc8S2fgea9caeIdbMUdbaeacaeIdlMUdlaea83aeIdwMUdwaeaBaeIdxMUdxaea8ZaeIdzMUdzaea81aeIdCMUdCaea80aeIdKMUdKaea8YaeId3MUd3aea8VaeIdaMUdaaea8XaeId8KMUd8KaeaRaeIdyMUdyavaHc8S2fgea9caeIdbMUdbaeacaeIdlMUdlaea83aeIdwMUdwaeaBaeIdxMUdxaea8ZaeIdzMUdzaea81aeIdCMUdCaea80aeIdKMUdKaea8YaeId3MUd3aea8VaeIdaMUdaaea8XaeId8KMUd8KaeaRaeIdyMUdyaiawcltfh8AcbhXa8LhKina8AaXfgeasc;WbfaXfgQIdbaeIdbMUdbaeclfgYaQclfIdbaYIdbMUdbaecwfgYaQcwfIdbaYIdbMUdbaecxfgeaQcxfIdbaeIdbMUdbaXczfhXaKcufgKmbkaia5cltfh8AcbhXa8LhKina8AaXfgeasc;WbfaXfgQIdbaeIdbMUdbaeclfgYaQclfIdbaYIdbMUdbaecwfgYaQcwfIdbaYIdbMUdbaecxfgeaQcxfIdbaeIdbMUdbaXczfhXaKcufgKmbkaia8Ncltfh8AcbhXa8LhKina8AaXfgeasc;WbfaXfgQIdbaeIdbMUdbaeclfgYaQclfIdbaYIdbMUdbaecwfgYaQcwfIdbaYIdbMUdbaecxfgeaQcxfIdbaeIdbMUdbaXczfhXaKcufgKmbkaLcifgLad6mbkkcbhQdndnamcwGgJmbJbbbbh8Vcbh9ecbhocbhhxekcbh9ea8Fcbyd:m:jjjbHjjjjbbhhascxfasyd2gecdtfahBdbasaecefgXBd2ascxfaXcdtfcuahalabadaAz:fjjjbgKcltaKcjjjjiGEcbyd:m:jjjbHjjjjbbgoBdbasaecdfBd2aoaKaha3alz:gjjjbJFFuuh8VaKTmbaoheaKhXinaeIdbgRa8Va8VaR9EEh8VaeclfheaXcufgXmbkaKh9ekasydlhTdnalTmbaTclfheaTydbhKaChXalhYcbhQincbaeydbg8AaK9RaXRbbcpeGEaQfhQaXcefhXaeclfhea8AhKaYcufgYmbkaQce4hQkcuadaQ9RcifgScx2aSc;v:Q;v:Qe0Ecbyd:m:jjjbHjjjjbbhDascxfasyd2g9hcdtfaDBdbasa9hcefgeBd2ascxfaecdtfcuaScdtaScFFFFi0Ecbyd:m:jjjbHjjjjbbgrBdbasa9hcdfgeBd2ascxfaecdtfa8Fcbyd:m:jjjbHjjjjbbgyBdbasa9hcifgeBd2ascxfaecdtfalcbyd:m:jjjbHjjjjbbg9iBdbasa9hclfg6Bd2axaxNa8PJbbjZamclGEgUaUN:vh9cJbbbbhcdnadak9nmbdnaSci6mba8Lclth9kaDcwfh0Jbbbbh83JbbbbhcinasclfabadalaAz:cjjjbabhzcbh8Ecbh8Finaba8FcdtfhHcbheindnaAazaefydbgQcdtgEfydbgYaAaHaec;q1jjbfydbcdtfydbgXcdtgwfydbg8ASmbaCaXfRbbgLcv2aCaQfRbbgKfc;G1jjbfRbbg5aKcv2aLfg8Nc;G1jjbfRbbg8MVcFeGTmbdna8AaY9nmba8Nc:G1jjbfRbbcFeGmekaKcufhYdnaKaL9hmbaYcFeGce0mba8JaEfydbaX9hmekdndnaKclSmbaLcl9hmekdnaYcFeGce0mba8JaEfydbaX9hmdkaLcufcFeGce0mba8KawfydbaQ9hmekaDa8Ecx2fgKaXaQa8McFeGgYEBdlaKaQaXaYEBdbaKaYa5Gcb9hBdwa8Ecefh8Ekaeclfgecx9hmbkdna8Fcifg8Fad9pmbazcxfhza8EcifaS9nmekka8ETmdcbhLinaqaAaDaLcx2fgKydbgYcdtgzfydbc8S2fgeIdwa3aKydlg8Acx2fgXIdwg8WNaeIdzaXIdbg8UNaeIdaMgRaRMMa8WNaeIdlaXIdlgINaeIdCa8WNaeId3MgRaRMMaINaeIdba8UNaeIdxaINaeIdKMgRaRMMa8UNaeId8KMMM:lhRJbbbbJbbjZaeIdyg8R:va8RJbbbb9BEh8RdndnaKydwgEmbJFFuuh8YxekJbbbbJbbjZaqaAa8Acdtfydbc8S2fgeIdyg8S:va8SJbbbb9BEaeIdwa3aYcx2fgXIdwg8SNaeIdzaXIdbg8XNaeIdaMg8Ya8YMMa8SNaeIdlaXIdlg8YNaeIdCa8SNaeId3Mg8Sa8SMMa8YNaeIdba8XNaeIdxa8YNaeIdKMg8Sa8SMMa8XNaeId8KMMM:lNh8Yka8RaRNh80dna8LTmbavaYc8S2fgQIdwa8WNaQIdza8UNaQIdaMgRaRMMa8WNaQIdlaINaQIdCa8WNaQId3MgRaRMMaINaQIdba8UNaQIdxaINaQIdKMgRaRMMa8UNaQId8KMMMhRaga8Aa8L2gHcdtfhXaiaYa8L2gwcltfheaQIdyh8Sa8LhQinaXIdbg8Ra8Ra8SNaecxfIdba8WaecwfIdbNa8UaeIdbNaIaeclfIdbNMMMg8Ra8RM:tNaRMhRaXclfhXaeczfheaQcufgQmbkdndnaEmbJbbbbh8Rxekava8Ac8S2fgQIdwa3aYcx2fgeIdwg8UNaQIdzaeIdbgINaQIdaMg8Ra8RMMa8UNaQIdlaeIdlg8SNaQIdCa8UNaQId3Mg8Ra8RMMa8SNaQIdbaINaQIdxa8SNaQIdKMg8Ra8RMMaINaQId8KMMMh8RagawcdtfhXaiaHcltfheaQIdyh8Xa8LhQinaXIdbg8Wa8Wa8XNaecxfIdba8UaecwfIdbNaIaeIdbNa8SaeclfIdbNMMMg8Wa8WM:tNa8RMh8RaXclfhXaeczfheaQcufgQmbka8R:lh8Rka80aR:lMh80a8Ya8RMh8YaCaYfRbbcd9hmbdna8Ka8Ja8Jazfydba8ASEaaazfydbgHcdtfydbgzcu9hmbaaa8AcdtfydbhzkavaHc8S2fgQIdwa3azcx2fgeIdwg8WNaQIdzaeIdbg8UNaQIdaMgRaRMMa8WNaQIdlaeIdlgINaQIdCa8WNaQId3MgRaRMMaINaQIdba8UNaQIdxaINaQIdKMgRaRMMa8UNaQId8KMMMhRagaza8L2gwcdtfhXaiaHa8L2g8NcltfheaQIdyh8Sa8LhQinaXIdbg8Ra8Ra8SNaecxfIdba8WaecwfIdbNa8UaeIdbNaIaeclfIdbNMMMg8Ra8RM:tNaRMhRaXclfhXaeczfheaQcufgQmbkdndnaEmbJbbbbh8Rxekavazc8S2fgQIdwa3aHcx2fgeIdwg8UNaQIdzaeIdbgINaQIdaMg8Ra8RMMa8UNaQIdlaeIdlg8SNaQIdCa8UNaQId3Mg8Ra8RMMa8SNaQIdbaINaQIdxa8SNaQIdKMg8Ra8RMMaINaQId8KMMMh8Raga8NcdtfhXaiawcltfheaQIdyh8Xa8LhQinaXIdbg8Wa8Wa8XNaecxfIdba8UaecwfIdbNaIaeIdbNa8SaeclfIdbNMMMg8Wa8WM:tNa8RMh8RaXclfhXaeczfheaQcufgQmbka8R:lh8Rka80aR:lMh80a8Ya8RMh8YkaKa80a8Ya80a8Y9FgeEUdwaKa8AaYaeaETVgeEBdlaKaYa8AaeEBdbaLcefgLa8E9hmbkasc;Wbfcbcj;qbz:ojjjb8Aa0hea8EhXinasc;WbfaeydbcA4cF8FGgQcFAaQcFA6EcdtfgQaQydbcefBdbaecxfheaXcufgXmbkcbhecbhXinasc;WbfaefgQydbhKaQaXBdbaKaXfhXaeclfgecj;qb9hmbkcbhea0hXinasc;WbfaXydbcA4cF8FGgQcFAaQcFA6EcdtfgQaQydbgQcefBdbaraQcdtfaeBdbaXcxfhXa8Eaecefge9hmbkadak9RgQci9Uh9mdnalTmbcbheayhXinaXaeBdbaXclfhXalaecefge9hmbkkcbh9na9icbalz:ojjjbh8FaQcO9Uh9oa9mce4h9pasydwh9qcbh8Mcbh5dninaDara5cdtfydbcx2fg8NIdwgRa9c9Emea8Ma9m9pmeJFFuuh8Rdna9pa8E9pmbaDara9pcdtfydbcx2fIdwJbb;aZNh8RkdnaRa8R9ETmbaRac9ETmba8Ma9o0mdkdna8FaAa8NydlgHcdtg9rfydbgKfg9sRbba8FaAa8Nydbgzcdtg9tfydbgefg9uRbbVmbaCazfRbbh9vdnaTaecdtfgXclfydbgQaXydbgXSmbaQaX9RhYa3aKcx2fhLa3aecx2fhEa9qaXcitfhecbhXcehwdnindnayaeydbcdtfydbgQaKSmbayaeclfydbcdtfydbg8AaKSmbaQa8ASmba3a8Acx2fg8AIdba3aQcx2fgQIdbg8W:tgRaEIdlaQIdlg8U:tg8XNaEIdba8W:tg8Ya8AIdla8U:tg8RN:tgIaRaLIdla8U:tg80NaLIdba8W:tg81a8RN:tg8UNa8RaEIdwaQIdwg8S:tg8ZNa8Xa8AIdwa8S:tg8WN:tg8Xa8RaLIdwa8S:tgBNa80a8WN:tg8RNa8Wa8YNa8ZaRN:tg8Sa8Wa81NaBaRN:tgRNMMaIaINa8Xa8XNa8Sa8SNMMa8Ua8UNa8Ra8RNaRaRNMMN:rJbbj8:N9FmdkaecwfheaXcefgXaY6hwaYaX9hmbkkawceGTmba9pcefh9pxekdndndndna9vc9:fPdebdkazheinayaecdtgefaHBdbaaaefydbgeaz9hmbxikkdna8Ka8Ja8Ja9tfydbaHSEaaa9tfydbgzcdtfydbgecu9hmbaaa9rfydbhekaya9tfaHBdbaehHkayazcdtfaHBdbka9uce86bba9sce86bba8NIdwgRacacaR9DEhca9ncefh9ncecda9vceSEa8Mfh8Mka5cefg5a8E9hmbkka9nTmddnalTmbcbh8AcbhEindnayaEcdtgefydbgQaESmbaAaQcdtfydbhzdnaEaAaefydb9hgHmbaqazc8S2fgeaqaEc8S2fgXIdbaeIdbMUdbaeaXIdlaeIdlMUdlaeaXIdwaeIdwMUdwaeaXIdxaeIdxMUdxaeaXIdzaeIdzMUdzaeaXIdCaeIdCMUdCaeaXIdKaeIdKMUdKaeaXId3aeId3MUd3aeaXIdaaeIdaMUdaaeaXId8KaeId8KMUd8KaeaXIdyaeIdyMUdyka8LTmbavaQc8S2fgeavaEc8S2gwfgXIdbaeIdbMUdbaeaXIdlaeIdlMUdlaeaXIdwaeIdwMUdwaeaXIdxaeIdxMUdxaeaXIdzaeIdzMUdzaeaXIdCaeIdCMUdCaeaXIdKaeIdKMUdKaeaXId3aeId3MUd3aeaXIdaaeIdaMUdaaeaXId8KaeId8KMUd8KaeaXIdyaeIdyMUdya9kaQ2hLaihXa8LhKinaXaLfgeaXa8AfgQIdbaeIdbMUdbaeclfgYaQclfIdbaYIdbMUdbaecwfgYaQcwfIdbaYIdbMUdbaecxfgeaQcxfIdbaeIdbMUdbaXczfhXaKcufgKmbkaHmbJbbbbJbbjZaqawfgeIdygR:vaRJbbbb9BEaeIdwa3azcx2fgXIdwgRNaeIdzaXIdbg8RNaeIdaMg8Wa8WMMaRNaeIdlaXIdlg8WNaeIdCaRNaeId3MgRaRMMa8WNaeIdba8RNaeIdxa8WNaeIdKMgRaRMMa8RNaeId8KMMM:lNgRa83a83aR9DEh83ka8Aa9kfh8AaEcefgEal9hmbkcbhXa8JheindnaeydbgQcuSmbdnaXayaQcdtgKfydbgQ9hmbcuhQa8JaKfydbgKcuSmbayaKcdtfydbhQkaeaQBdbkaeclfhealaXcefgX9hmbkcbhXa8KheindnaeydbgQcuSmbdnaXayaQcdtgKfydbgQ9hmbcuhQa8KaKfydbgKcuSmbayaKcdtfydbhQkaeaQBdbkaeclfhealaXcefgX9hmbkka83aca8LEh83cbhKabhecbhYindnayaeydbcdtfydbgXayaeclfydbcdtfydbgQSmbaXayaecwfydbcdtfydbg8ASmbaQa8ASmbabaKcdtfgLaXBdbaLcwfa8ABdbaLclfaQBdbaKcifhKkaecxfheaYcifgYad6mbkdndnaJTmbaKak9nmba8Va839FTmbcbhdabhecbhXindnaoahaeydbgQcdtfydbcdtfIdba839ETmbabadcdtfgYaQBdbaYclfaeclfydbBdbaYcwfaecwfydbBdbadcifhdkaecxfheaXcifgXaK6mbkJFFuuh8Va9eTmeaohea9ehXJFFuuhRinaeIdbg8RaRaRa8R9EEg8WaRa8Ra839EgQEhRa8Wa8VaQEh8VaeclfheaXcufgXmbxdkkaKhdkadak0mbxdkkasclfabadalaAz:cjjjbkdndnadak0mbadhXxekdnaJmbadhXxekdna8Va9c9FmbadhXxekina8VJbb;aZNgRa9caRa9c9DEh8WJbbbbhRdna9eTmbaohea9ehAinaeIdbg8RaRa8Ra8W9FEaRa8RaR9EEhRaeclfheaAcufgAmbkkcbhXabhecbhAindnaoahaeydbgQcdtfydbcdtfIdba8W9ETmbabaXcdtfgKaQBdbaKclfaeclfydbBdbaKcwfaecwfydbBdbaXcifhXkaecxfheaAcifgAad6mbkJFFuuh8Vdna9eTmbaohea9ehAJFFuuh8RinaeIdbg8Ua8Ra8Ra8U9EEgIa8Ra8Ua8W9EgQEh8RaIa8VaQEh8VaeclfheaAcufgAmbkkdnaXad9hmbadhXxdkaRacacaR9DEhcaXak9nmeaXhda8Va9c9FmbkkdnamcjjjjlGTmbaOmbaXTmbcbh8AabheinaCaeydbgKfRbbc3thLaecwfgEydbhAdndna8JaKcdtgHfydbaeclfgzydbgQSmbcbhYa8KaQcdtfydbaK9hmekcjjjj94hYkaeaLaYVaKVBdbaCaQfRbbc3thLdndna8JaQcdtfydbaASmbcbhYa8KaAcdtfydbaQ9hmekcjjjj94hYkazaLaYVaQVBdbaCaAfRbbc3thYdndna8JaAcdtfydbaKSmbcbhQa8KaHfydbaA9hmekcjjjj94hQkaEaYaQVaAVBdbaecxfhea8Acifg8AaX6mbkkdnaOTmbaXTmbaXheinabaOabydbcdtfydbBdbabclfhbaecufgembkkdnaPTmbaPaUac:rNUdbka9hcdtascxffcxfhednina6Tmeaeydbcbyd1:jjjbH:bjjjbbaec98fhea6cufh6xbkkasc;W;qbf8KjjjjbaXk;Yieouabydlhvabydbclfcbaicdtz:ojjjbhoadci9UhrdnadTmbdnalTmbaehwadhDinaoalawydbcdtfydbcdtfgqaqydbcefBdbawclfhwaDcufgDmbxdkkaehwadhDinaoawydbcdtfgqaqydbcefBdbawclfhwaDcufgDmbkkdnaiTmbcbhDaohwinawydbhqawaDBdbawclfhwaqaDfhDaicufgimbkkdnadci6mbinaecwfydbhwaeclfydbhDaeydbhidnalTmbalawcdtfydbhwalaDcdtfydbhDalaicdtfydbhikavaoaicdtfgqydbcitfaDBdbavaqydbcitfawBdlaqaqydbcefBdbavaoaDcdtfgqydbcitfawBdbavaqydbcitfaiBdlaqaqydbcefBdbavaoawcdtfgwydbcitfaiBdbavawydbcitfaDBdlawawydbcefBdbaecxfhearcufgrmbkkabydbcbBdbk:todDue99aicd4aifhrcehwinawgDcethwaDar6mbkcuaDcdtgraDcFFFFi0Ecbyd:m:jjjbHjjjjbbhwaoaoyd9GgqcefBd9GaoaqcdtfawBdbawcFearz:ojjjbhkdnaiTmbalcd4hlaDcufhxcbhminamhDdnavTmbavamcdtfydbhDkcbadaDal2cdtfgDydlgwawcjjjj94SEgwcH4aw7c:F:b:DD2cbaDydbgwawcjjjj94SEgwcH4aw7c;D;O:B8J27cbaDydwgDaDcjjjj94SEgDcH4aD7c:3F;N8N27axGhwamcdthPdndndnavTmbakawcdtfgrydbgDcuSmeadavaPfydbal2cdtfgsIdbhzcehqinaqhrdnadavaDcdtfydbal2cdtfgqIdbaz9CmbaqIdlasIdl9CmbaqIdwasIdw9BmlkarcefhqakawarfaxGgwcdtfgrydbgDcu9hmbxdkkakawcdtfgrydbgDcuSmbadamal2cdtfgsIdbhzcehqinaqhrdnadaDal2cdtfgqIdbaz9CmbaqIdlasIdl9CmbaqIdwasIdw9BmikarcefhqakawarfaxGgwcdtfgrydbgDcu9hmbkkaramBdbamhDkabaPfaDBdbamcefgmai9hmbkkakcbyd1:jjjbH:bjjjbbaoaoyd9GcufBd9GdnaeTmbaiTmbcbhDaehwinawaDBdbawclfhwaiaDcefgD9hmbkcbhDaehwindnaDabydbgrSmbawaearcdtfgrydbBdbaraDBdbkawclfhwabclfhbaiaDcefgD9hmbkkk;Qodvuv998Jjjjjbca9Rgvczfcwfcbyd11jjbBdbavcb8Pdj1jjb83izavcwfcbydN1jjbBdbavcb8Pd:m1jjb83ibdnadTmbaicd4hodnabmbdnalTmbcbhrinaealarcdtfydbao2cdtfhwcbhiinavczfaifgDawaifIdbgqaDIdbgkakaq9EEUdbavaifgDaqaDIdbgkakaq9DEUdbaiclfgicx9hmbkarcefgrad9hmbxikkaocdthrcbhwincbhiinavczfaifgDaeaifIdbgqaDIdbgkakaq9EEUdbavaifgDaqaDIdbgkakaq9DEUdbaiclfgicx9hmbkaearfheawcefgwad9hmbxdkkdnalTmbcbhrinabarcx2fgiaealarcdtfydbao2cdtfgwIdbUdbaiawIdlUdlaiawIdwUdwcbhiinavczfaifgDawaifIdbgqaDIdbgkakaq9EEUdbavaifgDaqaDIdbgkakaq9DEUdbaiclfgicx9hmbkarcefgrad9hmbxdkkaocdthlcbhraehwinabarcx2fgiaearao2cdtfgDIdbUdbaiaDIdlUdlaiaDIdwUdwcbhiinavczfaifgDawaifIdbgqaDIdbgkakaq9EEUdbavaifgDaqaDIdbgkakaq9DEUdbaiclfgicx9hmbkawalfhwarcefgrad9hmbkkJbbbbavIdbavIdzgk:tgqaqJbbbb9DEgqavIdlavIdCgx:tgmamaq9DEgqavIdwavIdKgm:tgPaPaq9DEhPdnabTmbadTmbJbbbbJbbjZaP:vaPJbbbb9BEhqinabaqabIdbak:tNUdbabclfgvaqavIdbax:tNUdbabcwfgvaqavIdbam:tNUdbabcxfhbadcufgdmbkkaPk:ZlewudnaeTmbcbhvabhoinaoavBdbaoclfhoaeavcefgv9hmbkkdnaiTmbcbhrinadarcdtfhwcbhDinalawaDcdtgvc;a1jjbfydbcdtfydbcdtfydbhodnabalawavfydbcdtfydbgqcdtfgkydbgvaqSmbinakabavgqcdtfgxydbgvBdbaxhkaqav9hmbkkdnabaocdtfgkydbgvaoSmbinakabavgocdtfgxydbgvBdbaxhkaoav9hmbkkdnaqaoSmbabaqaoaqao0Ecdtfaqaoaqao6EBdbkaDcefgDci9hmbkarcifgrai6mbkkdnaembcbskcbhxindnalaxcdtgvfydbax9hmbaxhodnabavfgDydbgvaxSmbaDhqinaqabavgocdtfgkydbgvBdbakhqaoav9hmbkkaDaoBdbkaxcefgxae9hmbkcbhvabhocbhkindndnavalydbgq9hmbdnavaoydbgq9hmbaoakBdbakcefhkxdkaoabaqcdtfydbBdbxekaoabaqcdtfydbBdbkaoclfhoalclfhlaeavcefgv9hmbkakk;Jiilud99duabcbaecltz:ojjjbhvdnalTmbadhoaihralhwinarcwfIdbhDarclfIdbhqavaoydbcltfgkarIdbakIdbMUdbakclfgxaqaxIdbMUdbakcwfgxaDaxIdbMUdbakcxfgkakIdbJbbjZMUdbaoclfhoarcxfhrawcufgwmbkkdnaeTmbavhraehkinarcxfgoIdbhDaocbBdbararIdbJbbbbJbbjZaD:vaDJbbbb9BEgDNUdbarclfgoaDaoIdbNUdbarcwfgoaDaoIdbNUdbarczfhrakcufgkmbkkdnalTmbinavadydbcltfgrcxfgkaicwfIdbarcwfIdb:tgDaDNaiIdbarIdb:tgDaDNaiclfIdbarclfIdb:tgDaDNMMgDakIdbgqaqaD9DEUdbadclfhdaicxfhialcufglmbkkdnaeTmbavcxfhrinabarIdbUdbarczfhrabclfhbaecufgembkkk8MbabaeadaialavcbcbcbcbcbaoarawaDz:bjjjbk8MbabaeadaialavaoarawaDaqakaxamaPz:bjjjbk:DCoDud99rue99iul998Jjjjjbc;Wb9Rgw8KjjjjbdndnarmbcbhDxekawcxfcbc;Kbz:ojjjb8Aawcuadcx2adc;v:Q;v:Qe0Ecbyd:m:jjjbHjjjjbbgqBdxawceBd2aqaeadaicbz:ejjjb8AawcuadcdtadcFFFFi0Egkcbyd:m:jjjbHjjjjbbgxBdzawcdBd2adcd4adfhmceheinaegicetheaiam6mbkcbhPawcuaicdtgsaicFFFFi0Ecbyd:m:jjjbHjjjjbbgzBdCawciBd2dndnar:ZgH:rJbbbZMgO:lJbbb9p9DTmbaO:Ohexekcjjjj94hekaicufhAc:bwhmcbhCadhXcbhQinaChLaeamgKcufaeaK9iEaPgDcefaeaD9kEhYdndnadTmbaYcuf:YhOaqhiaxheadhmindndnaiIdbaONJbbbZMg8A:lJbbb9p9DTmba8A:OhCxekcjjjj94hCkaCcCthCdndnaiclfIdbaONJbbbZMg8A:lJbbb9p9DTmba8A:OhExekcjjjj94hEkaEcqtaCVhCdndnaicwfIdbaONJbbbZMg8A:lJbbb9p9DTmba8A:OhExekcjjjj94hEkaeaCaEVBdbaicxfhiaeclfheamcufgmmbkazcFeasz:ojjjbh3cbh5cbhPindna3axaPcdtfydbgCcm4aC7c:v;t;h;Ev2gics4ai7aAGgmcdtfgEydbgecuSmbaeaCSmbcehiina3amaifaAGgmcdtfgEydbgecuSmeaicefhiaeaC9hmbkkaEaCBdba5aecuSfh5aPcefgPad9hmbxdkkazcFeasz:ojjjb8Acbh5kaDaYa5ar0giEhPaLa5aiEhCdna5arSmbaYaKaiEgmaP9Rcd9imbdndnaQcl0mbdnaX:ZgOaL:Zg8A:taY:Yg8EaD:Y:tg8Fa8EaK:Y:tgaa5:ZghaH:tNNNaOaH:taaNa8Aah:tNa8AaH:ta8FNahaO:tNM:va8EMJbbbZMgO:lJbbb9p9DTmbaO:Ohexdkcjjjj94hexekaPamfcd9Theka5aXaiEhXaQcefgQcs9hmekkdndnaCmbcihicbhDxekcbhiawakcbyd:m:jjjbHjjjjbbg5BdKawclBd2aPcuf:Yh8AdndnadTmbaqhiaxheadhmindndnaiIdba8ANJbbbZMgO:lJbbb9p9DTmbaO:OhCxekcjjjj94hCkaCcCthCdndnaiclfIdba8ANJbbbZMgO:lJbbb9p9DTmbaO:OhExekcjjjj94hEkaEcqtaCVhCdndnaicwfIdba8ANJbbbZMgO:lJbbb9p9DTmbaO:OhExekcjjjj94hEkaeaCaEVBdbaicxfhiaeclfheamcufgmmbkazcFeasz:ojjjbh3cbhDcbhYindndndna3axaYcdtgKfydbgCcm4aC7c:v;t;h;Ev2gics4ai7aAGgmcdtfgEydbgecuSmbcehiinaxaecdtgefydbaCSmdamaifheaicefhia3aeaAGgmcdtfgEydbgecu9hmbkkaEaYBdbaDhiaDcefhDxeka5aefydbhika5aKfaiBdbaYcefgYad9hmbkcuaDc32giaDc;j:KM;jb0EhexekazcFeasz:ojjjb8AcbhDcbhekawaecbyd:m:jjjbHjjjjbbgeBd3awcvBd2aecbaiz:ojjjbhEavcd4hKdnadTmbdnalTmbaKcdth3a5hCaqhealhmadhAinaEaCydbc32fgiaeIdbaiIdbMUdbaiaeclfIdbaiIdlMUdlaiaecwfIdbaiIdwMUdwaiamIdbaiIdxMUdxaiamclfIdbaiIdzMUdzaiamcwfIdbaiIdCMUdCaiaiIdKJbbjZMUdKaCclfhCaecxfheama3fhmaAcufgAmbxdkka5hmaqheadhCinaEamydbc32fgiaeIdbaiIdbMUdbaiaeclfIdbaiIdlMUdlaiaecwfIdbaiIdwMUdwaiaiIdxJbbbbMUdxaiaiIdzJbbbbMUdzaiaiIdCJbbbbMUdCaiaiIdKJbbjZMUdKamclfhmaecxfheaCcufgCmbkkdnaDTmbaEhiaDheinaiaiIdbJbbbbJbbjZaicKfIdbgO:vaOJbbbb9BEgONUdbaiclfgmaOamIdbNUdbaicwfgmaOamIdbNUdbaicxfgmaOamIdbNUdbaiczfgmaOamIdbNUdbaicCfgmaOamIdbNUdbaic3fhiaecufgembkkcbhCawcuaDcdtgYaDcFFFFi0Egicbyd:m:jjjbHjjjjbbgeBdaawcoBd2awaicbyd:m:jjjbHjjjjbbg3Bd8KaecFeaYz:ojjjbhxdnadTmbJbbjZJbbjZa8A:vaPceSEaoNgOaONh8AaKcdthPalheina8Aaec;81jjbalEgmIdwaEa5ydbgAc32fgiIdC:tgOaONamIdbaiIdx:tgOaONamIdlaiIdz:tgOaONMMNaqcwfIdbaiIdw:tgOaONaqIdbaiIdb:tgOaONaqclfIdbaiIdl:tgOaONMMMhOdndnaxaAcdtgifgmydbcuSmba3aifIdbaO9ETmekamaCBdba3aifaOUdbka5clfh5aqcxfhqaeaPfheadaCcefgC9hmbkkabaxaYz:njjjb8AcrhikaicdthiinaiTmeaic98fgiawcxffydbcbyd1:jjjbH:bjjjbbxbkkawc;Wbf8KjjjjbaDk:Ydidui99ducbhi8Jjjjjbca9Rglczfcwfcbyd11jjbBdbalcb8Pdj1jjb83izalcwfcbydN1jjbBdbalcb8Pd:m1jjb83ibdndnaembJbbjFhvJbbjFhoJbbjFhrxekadcd4cdthwincbhdinalczfadfgDabadfIdbgvaDIdbgoaoav9EEUdbaladfgDavaDIdbgoaoav9DEUdbadclfgdcx9hmbkabawfhbaicefgiae9hmbkalIdwalIdK:thralIdlalIdC:thoalIdbalIdz:thvkJbbbbavavJbbbb9DEgvaoaoav9DEgvararav9DEk9DeeuabcFeaicdtz:ojjjbhlcbhbdnadTmbindnalaeydbcdtfgiydbcu9hmbaiabBdbabcefhbkaeclfheadcufgdmbkkabk9teiucbcbyd:q:jjjbgeabcifc98GfgbBd:q:jjjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;teeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk:3eedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdxaialBdwaialBdlaialBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabk9teiucbcbyd:q:jjjbgeabcrfc94GfgbBd:q:jjjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik9:eiuZbhedndncbyd:q:jjjbgdaecztgi9nmbcuheadai9RcFFifcz4nbcuSmekadhekcbabae9Rcifc98Gcbyd:q:jjjbfgdBd:q:jjjbdnadZbcztge9nmbadae9RcFFifcz4nb8Akkk:Iedbcjwk1eFFuuFFuuFFuuFFuFFFuFFFuFbbbbbbbbeeebeebebbeeebebbbbbebebbbbbbbbbebbbdbbbbbbbebbbebbbdbbbbbbbbbbbeeeeebebbebbebebbbeebbbbbbbbbbbbbbbbbbbbbc1Dkxebbbdbbb:GNbb",e=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var s,r=WebAssembly.instantiate(a(t),{}).then(function(g){s=g.instance,s.exports.__wasm_call_ctors()});function a(g){for(var u=new Uint8Array(g.length),b=0;b<g.length;++b){var h=g.charCodeAt(b);u[b]=h>96?h-97:h>64?h-39:h+4}for(var m=0,b=0;b<g.length;++b)u[m++]=u[b]<60?e[u[b]]:(u[b]-60)*64+u[++b];return u.buffer.slice(0,m)}function n(g){if(!g)throw new Error("Assertion failed")}function i(g){return new Uint8Array(g.buffer,g.byteOffset,g.byteLength)}function o(g,u,b){var h=s.exports.sbrk,m=h(u.length*4),v=h(b*4),w=new Uint8Array(s.exports.memory.buffer),x=i(u);w.set(x,m);var A=g(v,m,u.length,b);w=new Uint8Array(s.exports.memory.buffer);var S=new Uint32Array(b);new Uint8Array(S.buffer).set(w.subarray(v,v+b*4)),x.set(w.subarray(m,m+u.length*4)),h(m-h(0));for(var T=0;T<u.length;++T)u[T]=S[u[T]];return[S,A]}function c(g){for(var u=0,b=0;b<g.length;++b){var h=g[b];u=u<h?h:u}return u}function l(g,u,b,h,m,v,w,x,A){var S=s.exports.sbrk,T=S(4),N=S(b*4),_=S(m*v),I=S(b*4),C=new Uint8Array(s.exports.memory.buffer);C.set(i(h),_),C.set(i(u),I);var R=g(N,I,b,_,m,v,w,x,A,T);C=new Uint8Array(s.exports.memory.buffer);var O=new Uint32Array(R);i(O).set(C.subarray(N,N+R*4));var P=new Float32Array(1);return i(P).set(C.subarray(T,T+4)),S(T-S(0)),[O,P[0]]}function d(g,u,b,h,m,v,w,x,A,S,T,N,_){var I=s.exports.sbrk,C=I(4),R=I(b*4),O=I(m*v),P=I(m*x),F=I(A.length*4),G=I(b*4),Y=S?I(m):0,z=new Uint8Array(s.exports.memory.buffer);z.set(i(h),O),z.set(i(w),P),z.set(i(A),F),z.set(i(u),G),S&&z.set(i(S),Y);var Q=g(R,G,b,O,m,v,P,x,F,A.length,Y,T,N,_,C);z=new Uint8Array(s.exports.memory.buffer);var ae=new Uint32Array(Q);i(ae).set(z.subarray(R,R+Q*4));var X=new Float32Array(1);return i(X).set(z.subarray(C,C+4)),I(C-I(0)),[ae,X[0]]}function f(g,u,b,h){var m=s.exports.sbrk,v=m(b*h),w=new Uint8Array(s.exports.memory.buffer);w.set(i(u),v);var x=g(v,b,h);return m(v-m(0)),x}function p(g,u,b,h,m,v,w,x){var A=s.exports.sbrk,S=A(x*4),T=A(b*h),N=A(b*v),_=new Uint8Array(s.exports.memory.buffer);_.set(i(u),T),m&&_.set(i(m),N);var I=g(S,T,b,h,N,v,w,x);_=new Uint8Array(s.exports.memory.buffer);var C=new Uint32Array(I);return i(C).set(_.subarray(S,S+I*4)),A(S-A(0)),C}var y={LockBorder:1,Sparse:2,ErrorAbsolute:4,Prune:8,_InternalDebug:1<<30};return{ready:r,supported:!0,compactMesh:function(g){n(g instanceof Uint32Array||g instanceof Int32Array||g instanceof Uint16Array||g instanceof Int16Array),n(g.length%3==0);var u=g.BYTES_PER_ELEMENT==4?g:new Uint32Array(g);return o(s.exports.meshopt_optimizeVertexFetchRemap,u,c(g)+1)},simplify:function(g,u,b,h,m,v){n(g instanceof Uint32Array||g instanceof Int32Array||g instanceof Uint16Array||g instanceof Int16Array),n(g.length%3==0),n(u instanceof Float32Array),n(u.length%b==0),n(b>=3),n(h>=0&&h<=g.length),n(h%3==0),n(m>=0);for(var w=0,x=0;x<(v?v.length:0);++x)n(v[x]in y),w|=y[v[x]];var A=g.BYTES_PER_ELEMENT==4?g:new Uint32Array(g),S=l(s.exports.meshopt_simplify,A,g.length,u,u.length/b,b*4,h,m,w);return S[0]=g instanceof Uint32Array?S[0]:new g.constructor(S[0]),S},simplifyWithAttributes:function(g,u,b,h,m,v,w,x,A,S){n(g instanceof Uint32Array||g instanceof Int32Array||g instanceof Uint16Array||g instanceof Int16Array),n(g.length%3==0),n(u instanceof Float32Array),n(u.length%b==0),n(b>=3),n(h instanceof Float32Array),n(h.length%m==0),n(m>=0),n(w==null||w instanceof Uint8Array),n(w==null||w.length==u.length/b),n(x>=0&&x<=g.length),n(x%3==0),n(A>=0),n(Array.isArray(v)),n(m>=v.length),n(v.length<=32);for(var T=0;T<v.length;++T)n(v[T]>=0);for(var N=0,T=0;T<(S?S.length:0);++T)n(S[T]in y),N|=y[S[T]];var _=g.BYTES_PER_ELEMENT==4?g:new Uint32Array(g),I=d(s.exports.meshopt_simplifyWithAttributes,_,g.length,u,u.length/b,b*4,h,m*4,new Float32Array(v),w?new Uint8Array(w):null,x,A,N);return I[0]=g instanceof Uint32Array?I[0]:new g.constructor(I[0]),I},getScale:function(g,u){return n(g instanceof Float32Array),n(g.length%u==0),n(u>=3),f(s.exports.meshopt_simplifyScale,g,g.length/u,u*4)},simplifyPoints:function(g,u,b,h,m,v){return n(g instanceof Float32Array),n(g.length%u==0),n(u>=3),n(b>=0&&b<=g.length/u),h?(n(h instanceof Float32Array),n(h.length%m==0),n(m>=3),n(g.length/u==h.length/m),p(s.exports.meshopt_simplifyPoints,g,g.length/u,u*4,h,m*4,v,b)):p(s.exports.meshopt_simplifyPoints,g,g.length/u,u*4,void 0,0,0,b)}}})();var zT=(function(){var t="b9H79TebbbeVx9Geueu9Geub9Gbb9Giuuueu9Gmuuuuuuuuuuu9999eu9Gvuuuuueu9Gwuuuuuuuub9Gxuuuuuuuuuuuueu9Gkuuuuuuuuuu99eu9Gouuuuuub9Gruuuuuuub9GluuuubiOHdilvorwDqqkbiibeilve9Weiiviebeoweuec;G:Odkr:Yewo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9I919P29K9nW79O2Wt79c9V919U9KbeX9TW79O9V9Wt9F9I919P29K9nW79O2Wt7bo39TW79O9V9Wt9F9J9V9T9W91tWJ2917tWV9c9V919U9K7br39TW79O9V9Wt9F9J9V9T9W91tW9nW79O2Wt9c9V919U9K7bDL9TW79O9V9Wt9F9V9Wt9P9T9P96W9nW79O2Wtbql79IV9RbkDwebcekdsPq;Q9BHdbkIbabaec9:fgefcufae9Ugeabci9Uadfcufad9Ugbaeab0Ek:w8KDPue99eux99dui99euo99iu8Jjjjjbc:WD9Rgm8KjjjjbdndnalmbcbhPxekamc:Cwfcbc;Kbz:njjjb8Adndnalcb9imbaoal9nmbamcuaocdtaocFFFFi0Egscbyd;y1jjbHjjjjbbgzBd:CwamceBd;8wamascbyd;y1jjbHjjjjbbgHBd:GwamcdBd;8wamcualcdtalcFFFFi0Ecbyd;y1jjbHjjjjbbgOBd:KwamciBd;8waihsalhAinazasydbcdtfcbBdbasclfhsaAcufgAmbkaihsalhAinazasydbcdtfgCaCydbcefBdbasclfhsaAcufgAmbkaihsalhCcbhXindnazasydbcdtgQfgAydbcb9imbaHaQfaXBdbaAaAydbgQcjjjj94VBdbaQaXfhXkasclfhsaCcufgCmbkalci9UhLdnalci6mbcbhsaihAinaAcwfydbhCaAclfydbhXaHaAydbcdtfgQaQydbgQcefBdbaOaQcdtfasBdbaHaXcdtfgXaXydbgXcefBdbaOaXcdtfasBdbaHaCcdtfgCaCydbgCcefBdbaOaCcdtfasBdbaAcxfhAaLascefgs9hmbkkaihsalhAindnazasydbcdtgCfgXydbgQcu9kmbaXaQcFFFFrGgQBdbaHaCfgCaCydbaQ9RBdbkasclfhsaAcufgAmbxdkkamcuaocdtgsaocFFFFi0EgAcbyd;y1jjbHjjjjbbgzBd:CwamceBd;8wamaAcbyd;y1jjbHjjjjbbgHBd:GwamcdBd;8wamcualcdtalcFFFFi0Ecbyd;y1jjbHjjjjbbgOBd:KwamciBd;8wazcbasz:njjjbhXalci9UhLaihsalhAinaXasydbcdtfgCaCydbcefBdbasclfhsaAcufgAmbkdnaoTmbcbhsaHhAaXhCaohQinaAasBdbaAclfhAaCydbasfhsaCclfhCaQcufgQmbkkdnalci6mbcbhsaihAinaAcwfydbhCaAclfydbhQaHaAydbcdtfgKaKydbgKcefBdbaOaKcdtfasBdbaHaQcdtfgQaQydbgQcefBdbaOaQcdtfasBdbaHaCcdtfgCaCydbgCcefBdbaOaCcdtfasBdbaAcxfhAaLascefgs9hmbkkaoTmbcbhsaohAinaHasfgCaCydbaXasfydb9RBdbasclfhsaAcufgAmbkkamaLcbyd;y1jjbHjjjjbbgsBd:OwamclBd;8wascbaLz:njjjbhYamcuaLcK2alcjjjjd0Ecbyd;y1jjbHjjjjbbg8ABd:SwamcvBd;8wJbbbbhEdnalci6g3mbarcd4hKaihAa8AhsaLhrJbbbbh5inavaAclfydbaK2cdtfgCIdlh8EavaAydbaK2cdtfgXIdlhEavaAcwfydbaK2cdtfgQIdlh8FaCIdwhaaXIdwhhaQIdwhgasaCIdbg8JaXIdbg8KMaQIdbg8LMJbbnn:vUdbasclfaXIdlaCIdlMaQIdlMJbbnn:vUdbaQIdwh8MaCIdwh8NaXIdwhyascxfa8EaE:tg8Eagah:tggNa8FaE:tg8Faaah:tgaN:tgEJbbbbJbbjZa8Ja8K:tg8Ja8FNa8La8K:tg8Ka8EN:tghahNaEaENaaa8KNaga8JN:tgEaENMM:rg8K:va8KJbbbb9BEg8ENUdbasczfaEa8ENUdbascCfaha8ENUdbascwfa8Maya8NMMJbbnn:vUdba5a8KMh5aAcxfhAascKfhsarcufgrmbka5aL:Z:vJbbbZNhEkamcuaLcdtalcFFFF970Ecbyd;y1jjbHjjjjbbgCBd:WwamcoBd;8waEaq:ZNhEdna3mbcbhsaChAinaAasBdbaAclfhAaLascefgs9hmbkkaE:rhhcuh8PamcuaLcltalcFFFFd0Ecbyd;y1jjbHjjjjbbgIBd:0wamcrBd;8wcbaIa8AaCaLz:djjjb8AJFFuuhyJFFuuh8RJFFuuh8Sdnalci6gXmbJFFuuh8Sa8AhsaLhAJFFuuh8RJFFuuhyinascwfIdbgEayayaE9EEhyasclfIdbgEa8Ra8RaE9EEh8RasIdbgEa8Sa8SaE9EEh8SascKfhsaAcufgAmbkkahJbbbZNhgamaocetgscuaocu9kEcbyd;y1jjbHjjjjbbgABd:4waAcFeasz:njjjbhCdnaXmbcbhAJFFuuhEa8Ahscuh8PinascwfIdbay:tghahNasIdba8S:tghahNasclfIdba8R:tghahNMM:rghaEa8PcuSahaE9DVgXEhEaAa8PaXEh8PascKfhsaLaAcefgA9hmbkkamczfcbcjwz:njjjb8Aamcwf9cb83ibam9cb83ibagaxNhRJbbjZak:th8Ncbh8UJbbbbh8VJbbbbh8WJbbbbh8XJbbbbh8YJbbbbh8ZJbbbbh80cbh81cbhPinJbbbbhEdna8UTmbJbbjZa8U:Z:vhEkJbbbbhhdna80a80Na8Ya8YNa8Za8ZNMMg8KJbbbb9BmbJbbjZa8K:r:vhhka8XaENh5a8WaENh8Fa8VaENhaa8PhQdndndndndna8UaPVTmbamydwgBTmea80ahNh8Ja8ZahNh8La8YahNh8Maeamydbcdtfh83cbh3JFFuuhEcvhXcuhQindnaza83a3cdtfydbcdtgsfydbgvTmbaOaHasfydbcdtfhAindndnaCaiaAydbgKcx2fgsclfydbgrcetf8Vebcs4aCasydbgLcetf8Vebcs4faCascwfydbglcetf8Vebcs4fgombcbhsxekcehsazaLcdtfydbgLceSmbcehsazarcdtfydbgrceSmbcehsazalcdtfydbglceSmbdnarcdSaLcdSfalcdSfcd6mbaocefhsxekaocdfhskdnasaX9kmba8AaKcK2fgLIdwa5:thhaLIdla8F:th8KaLIdbaa:th8EdndnakJbbbb9DTmba8E:lg8Ea8K:lg8Ka8Ea8K9EEg8Kah:lgha8Kah9EEag:vJbbjZMhhxekahahNa8Ea8ENa8Ka8KNMM:rag:va8NNJbbjZMJ9VO:d86JbbjZaLIdCa8JNaLIdxa8MNa8LaLIdzNMMakN:tghahJ9VO:d869DENhhkaKaQasaX6ahaE9DVgLEhQasaXaLEhXahaEaLEhEkaAclfhAavcufgvmbkka3cefg3aB9hmbkkaQcu9hmekama5Ud:ODama8FUd:KDamaaUd:GDamcuBd:qDamcFFF;7rBdjDaIcba8AaYamc:GDfakJbbbb9Damc:qDfamcjDfz:ejjjbamyd:qDhQdndnaxJbbbb9ETmba8UaD6mbaQcuSmeceh3amIdjDaR9EmixdkaQcu9hmekdna8UTmbdnamydlgza8Uci2fgsciGTmbadasfcba8Uazcu7fciGcefz:njjjb8AkabaPcltfgzam8Pib83dbazcwfamcwf8Pib83dbaPcefhPkc3hzinazc98Smvamc:Cwfazfydbcbyd;u1jjbH:bjjjbbazc98fhzxbkkcbh3a8Uaq9pmbamydwaCaiaQcx2fgsydbcetf8Vebcs4aCascwfydbcetf8Vebcs4faCasclfydbcetf8Vebcs4ffaw9nmekcbhscbhAdna81TmbcbhAamczfhXinamczfaAcdtfaXydbgLBdbaXclfhXaAaYaLfRbbTfhAa81cufg81mbkkamydwhlamydbhXam9cu83i:GDam9cu83i:ODam9cu83i:qDam9cu83i:yDaAc;8eaAclfc:bd6Eh81inamcjDfasfcFFF;7rBdbasclfgscz9hmbka81cdthBdnalTmbaeaXcdtfhocbhrindnazaoarcdtfydbcdtgsfydbgvTmbaOaHasfydbcdtfhAcuhLcuhsinazaiaAydbgKcx2fgXclfydbcdtfydbazaXydbcdtfydbfazaXcwfydbcdtfydbfgXasaXas6gXEhsaKaLaXEhLaAclfhAavcufgvmbkaLcuSmba8AaLcK2fgAIdway:tgEaENaAIdba8S:tgEaENaAIdla8R:tgEaENMM:rhEcbhAindndnasamc:qDfaAfgvydbgX6mbasaX9hmeaEamcjDfaAfIdb9FTmekavasBdbamc:GDfaAfaLBdbamcjDfaAfaEUdbxdkaAclfgAcz9hmbkkarcefgral9hmbkkamczfaBfhLcbhscbhAindnamc:GDfasfydbgXcuSmbaLaAcdtfaXBdbaAcefhAkasclfgscz9hmbkaAa81fg81TmbJFFuuhhcuhKamczfhsa81hvcuhLina8AasydbgXcK2fgAIdway:tgEaENaAIdba8S:tgEaENaAIdla8R:tgEaENMM:rhEdndnazaiaXcx2fgAclfydbcdtfydbazaAydbcdtfydbfazaAcwfydbcdtfydbfgAaL6mbaAaL9hmeaEah9DTmekaEhhaAhLaXhKkasclfhsavcufgvmbkaKcuSmbaKhQkdnamaiaQcx2fgrydbarclfydbarcwfydbaCabaeadaPawaqa3z:fjjjbTmbaPcefhPJbbbbh8VJbbbbh8WJbbbbh8XJbbbbh8YJbbbbh8ZJbbbbh80kcbhXinaOaHaraXcdtfydbcdtgAfydbcdtfgKhsazaAfgvydbgLhAdnaLTmbdninasydbaQSmeasclfhsaAcufgATmdxbkkasaKaLcdtfc98fydbBdbavavydbcufBdbkaXcefgXci9hmbka8AaQcK2fgsIdbhEasIdlhhasIdwh8KasIdxh8EasIdzh5asIdCh8FaYaQfce86bba80a8FMh80a8Za5Mh8Za8Ya8EMh8Ya8Xa8KMh8Xa8WahMh8Wa8VaEMh8Vamydxh8Uxbkkamc:WDf8KjjjjbaPk;Vvivuv99lu8Jjjjjbca9Rgv8Kjjjjbdndnalcw0mbaiydbhoaeabcitfgralcdtcufBdlaraoBdbdnalcd6mbaiclfhoalcufhwarcxfhrinaoydbhDarcuBdbarc98faDBdbarcwfhraoclfhoawcufgwmbkkalabfhrxekcbhDavczfcwfcbBdbav9cb83izavcwfcbBdbav9cb83ibJbbjZhqJbbjZhkinadaiaDcdtfydbcK2fhwcbhrinavczfarfgoawarfIdbgxaoIdbgm:tgPakNamMgmUdbavarfgoaPaxam:tNaoIdbMUdbarclfgrcx9hmbkJbbjZaqJbbjZMgq:vhkaDcefgDal9hmbkcbhoadcbcecdavIdlgxavIdwgm9GEgravIdbgPam9GEaraPax9GEgscdtgrfhzavczfarfIdbhxaihralhwinaiaocdtfgDydbhHaDarydbgOBdbaraHBdbarclfhraoazaOcK2fIdbax9Dfhoawcufgwmbkaeabcitfhrdndnaocv6mbaoalc98f6mekaraiydbBdbaralcdtcufBdlaiclfhoalcufhwarcxfhrinaoydbhDarcuBdbarc98faDBdbarcwfhraoclfhoawcufgwmbkalabfhrxekaraxUdbararydlc98GasVBdlabcefaeadaiaoz:djjjbhwararydlciGawabcu7fcdtVBdlawaeadaiaocdtfalao9Rz:djjjbhrkavcaf8Kjjjjbark:;idiud99dndnabaecitfgwydlgDciGgqciSmbinabcbaDcd4gDalaqcdtfIdbawIdb:tgkJbbbb9FEgwaecefgefadaialavaoarz:ejjjbak:larIdb9FTmdabawaD7aefgecitfgwydlgDciGgqci9hmbkkabaecitfgeclfhbdnavmbcuhwindnaiaeydbgDfRbbmbadaDcK2fgqIdwalIdw:tgkakNaqIdbalIdb:tgkakNaqIdlalIdl:tgkakNMM:rgkarIdb9DTmbarakUdbaoaDBdbkaecwfheawcefgwabydbcd46mbxdkkcuhwindnaiaeydbgDfRbbmbadaDcK2fgqIdbalIdb:t:lgkaqIdlalIdl:t:lgxakax9EEgkaqIdwalIdw:t:lgxakax9EEgkarIdb9DTmbarakUdbaoaDBdbkaecwfheawcefgwabydbcd46mbkkk;llevudnabydwgxaladcetfgm8Vebcs4alaecetfgP8Vebgscs4falaicetfgz8Vebcs4ffaD0abydxaq9pVakVgDce9hmbavawcltfgxab8Pdb83dbaxcwfabcwfgx8Pdb83dbdnaxydbgqTmbaoabydbcdtfhxaqhsinalaxydbcetfcFFi87ebaxclfhxascufgsmbkkdnabydxglci2gsabydlgxfgkciGTmbarakfcbalaxcu7fciGcefz:njjjb8Aabydxci2hsabydlhxabydwhqkab9cb83dwababydbaqfBdbabascifc98GaxfBdlaP8Vebhscbhxkdnascztcz91cu9kmbabaxcefBdwaPax87ebaoabydbcdtfaxcdtfaeBdbkdnam8Uebcu9kmbababydwgxcefBdwamax87ebaoabydbcdtfaxcdtfadBdbkdnaz8Uebcu9kmbababydwgxcefBdwazax87ebaoabydbcdtfaxcdtfaiBdbkarabydlfabydxci2faPRbb86bbarabydlfabydxci2fcefamRbb86bbarabydlfabydxci2fcdfazRbb86bbababydxcefBdxaDk8LbabaeadaialavaoarawaDaDaqJbbbbz:cjjjbk;Nkovud99euv99eul998Jjjjjbc:W;ae9Rgo8KjjjjbdndnadTmbavcd4hrcbhwcbhDindnaiaeclfydbar2cdtfgvIdbaiaeydbar2cdtfgqIdbgk:tgxaiaecwfydbar2cdtfgmIdlaqIdlgP:tgsNamIdbak:tgzavIdlaP:tgPN:tgkakNaPamIdwaqIdwgH:tgONasavIdwaH:tgHN:tgPaPNaHazNaOaxN:tgxaxNMM:rgsJbbbb9Bmbaoc:W:qefawcx2fgAakas:vUdwaAaxas:vUdlaAaPas:vUdbaoc8Wfawc8K2fgAaq8Pdb83dbaAav8Pdb83dxaAam8Pdb83dKaAcwfaqcwfydbBdbaAcCfavcwfydbBdbaAcafamcwfydbBdbawcefhwkaecxfheaDcifgDad6mbkab9cb83dbabcyf9cb83dbabcaf9cb83dbabcKf9cb83dbabczf9cb83dbabcwf9cb83dbawTmeaocbBd8Sao9cb83iKao9cb83izaoczfaoc8Wfawci2cxaoc8Sfcbcrz1jjjbaoIdKhCaoIdChXaoIdzhQao9cb83iwao9cb83ibaoaoc:W:qefawcxaoc8Sfcbciz1jjjbJbbjZhkaoIdwgPJbbbbJbbjZaPaPNaoIdbgPaPNaoIdlgsasNMM:rgx:vaxJbbbb9BEgzNhxasazNhsaPazNhzaoc:W:qefheawhvinaecwfIdbaxNaeIdbazNasaeclfIdbNMMgPakaPak9DEhkaecxfheavcufgvmbkabaCUdwabaXUdlabaQUdbabaoId3UdxdndnakJ;n;m;m899FmbJbbbbhPaoc:W:qefheaoc8WfhvinaCavcwfIdb:taecwfIdbgHNaQavIdb:taeIdbgONaXavclfIdb:taeclfIdbgLNMMaxaHNazaONasaLNMM:vgHaPaHaP9EEhPavc8KfhvaecxfheawcufgwmbkabaxUd8KabasUdaabazUd3abaCaxaPN:tUdKabaXasaPN:tUdCabaQazaPN:tUdzabJbbjZakakN:t:rgkUdydndnaxJbbj:;axJbbj:;9GEgPJbbjZaPJbbjZ9FEJbb;:9cNJbbbZJbbb:;axJbbbb9GEMgP:lJbbb9p9DTmbaP:Ohexekcjjjj94hekabae86b8UdndnasJbbj:;asJbbj:;9GEgPJbbjZaPJbbjZ9FEJbb;:9cNJbbbZJbbb:;asJbbbb9GEMgP:lJbbb9p9DTmbaP:Ohvxekcjjjj94hvkabav86bRdndnazJbbj:;azJbbj:;9GEgPJbbjZaPJbbjZ9FEJbb;:9cNJbbbZJbbb:;azJbbbb9GEMgP:lJbbb9p9DTmbaP:Ohqxekcjjjj94hqkabaq86b8SdndnaecKtcK91:YJbb;:9c:vax:t:lavcKtcK91:YJbb;:9c:vas:t:laqcKtcK91:YJbb;:9c:vaz:t:lakMMMJbb;:9cNJbbjZMgk:lJbbb9p9DTmbak:Ohexekcjjjj94hekaecFbaecFb9iEhexekabcjjj;8iBdycFbhekabae86b8Vxekab9cb83dbabcyf9cb83dbabcaf9cb83dbabcKf9cb83dbabczf9cb83dbabcwf9cb83dbkaoc:W;aef8Kjjjjbk;Iwwvul99iud99eue99eul998Jjjjjbcje9Rgr8Kjjjjbavcd4hwaicd4hDdndnaoTmbarc;abfcbaocdtgvz:njjjb8Aarc;Gbfcbavz:njjjb8AarhvarcafhiaohqinavcFFF97BdbaicFFF;7rBdbaiclfhiavclfhvaqcufgqmbkdnadTmbcbhkinaeakaD2cdtfgvIdwhxavIdlhmavIdbhPalakaw2cdtfIdbhsarc;abfhzarhiarc;GbfhHarcafhqcj1jjbhvaohOinasavcwfIdbaxNavIdbaPNavclfIdbamNMMgAMhCakhXdnaAas:tgAaqIdbgQ9DgLmbaHydbhXkaHaXBdbakhXdnaCaiIdbgK9EmbazydbhXaKhCkazaXBdbaiaCUdbaqaAaQaLEUdbavcxfhvaqclfhqaHclfhHaiclfhiazclfhzaOcufgOmbkakcefgkad9hmbkkadThkJbbbbhCcbhXarc;abfhvarc;Gbfhicbhqinalavydbgzaw2cdtfIdbalaiydbgHaw2cdtfIdbaeazaD2cdtfgzIdwaeaHaD2cdtfgHIdw:tgsasNazIdbaHIdb:tgsasNazIdlaHIdl:tgsasNMM:rMMgsaCasaC9EgzEhCaqaXazEhXaiclfhiavclfhvaoaqcefgq9hmbkaCJbbbZNhKxekadThkcbhXJbbbbhKkJbbbbhCdnaearc;abfaXcdtgifydbgqaD2cdtfgvIdwaearc;GbfaifydbgzaD2cdtfgiIdwgm:tgsasNavIdbaiIdbgY:tgAaANavIdlaiIdlgP:tgQaQNMM:rgxJbbbb9ETmbaxalaqaw2cdtfIdbMalazaw2cdtfIdb:taxaxM:vhCkasaCNamMhmaQaCNaPMhPaAaCNaYMhYdnakmbaDcdthvawcdthiindnalIdbg8AaecwfIdbam:tgCaCNaeIdbaY:tgsasNaeclfIdbaP:tgAaANMM:rgQMgEaK9ETmbJbbbbhxdnaQJbbbb9ETmbaEaK:taQaQM:vhxkaxaCNamMhmaxaANaPMhPaxasNaYMhYa8AaKaQMMJbbbZNhKkaeavfhealaifhladcufgdmbkkabaKUdxabamUdwabaPUdlabaYUdbarcjef8Kjjjjbkjeeiu8Jjjjjbcj8W9Rgr8Kjjjjbaici2hwdnaiTmbawceawce0EhDarhiinaiaeadRbbcdtfydbBdbadcefhdaiclfhiaDcufgDmbkkabarawaladaoz:hjjjbarcj8Wf8Kjjjjbk:3lequ8JjjjjbcjP9Rgl8Kjjjjbcbhvalcjxfcbaiz:njjjb8AdndnadTmbcjehoaehrincuhwarhDcuhqavhkdninawakaoalcjxfaDcefRbbfRbb9RcFeGci6aoalcjxfaDRbbfRbb9RcFeGci6faoalcjxfaDcdfRbbfRbb9RcFeGci6fgxaq9mgmEhwdnammbaxce0mdkaxaqaxaq9kEhqaDcifhDadakcefgk9hmbkkaeawci2fgDcdfRbbhqaDcefRbbhxaDRbbhkaeavci2fgDcifaDawav9Rci2z:qjjjb8Aakalcjxffaocefgo86bbaxalcjxffao86bbaDcdfaq86bbaDcefax86bbaDak86bbaqalcjxffao86bbarcifhravcefgvad9hmbkalcFeaicetz:njjjbhoadci2gDceaDce0EhqcbhxindnaoaeRbbgkcetfgw8UebgDcu9kmbawax87ebaocjlfaxcdtfabakcdtfydbBdbaxhDaxcefhxkaeaD86bbaecefheaqcufgqmbkaxcdthDxekcbhDkabalcjlfaDz:mjjjb8AalcjPf8Kjjjjbk9teiucbcbyd;C1jjbgeabcifc98GfgbBd;C1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;teeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk:3eedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdxaialBdwaialBdlaialBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabk9teiucbcbyd;C1jjbgeabcrfc94GfgbBd;C1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik9:eiuZbhedndncbyd;C1jjbgdaecztgi9nmbcuheadai9RcFFifcz4nbcuSmekadhekcbabae9Rcifc98Gcbyd;C1jjbfgdBd;C1jjbdnadZbcztge9nmbadae9RcFFifcz4nb8Akk:;Deludndndnadch9pmbabaeSmdaeabadfgi9Rcbadcet9R0mekabaead;8qbbxekaeab7ciGhldndndnabae9pmbdnalTmbadhvabhixikdnabciGmbadhvabhixdkadTmiabaeRbb86bbadcufhvdnabcefgiciGmbaecefhexdkavTmiabaeRbe86beadc9:fhvdnabcdfgiciGmbaecdfhexdkavTmiabaeRbd86bdadc99fhvdnabcifgiciGmbaecifhexdkavTmiabaeRbi86biabclfhiaeclfheadc98fhvxekdnalmbdnaiciGTmbadTmlabadcufgifglaeaifRbb86bbdnalciGmbaihdxekaiTmlabadc9:fgifglaeaifRbb86bbdnalciGmbaihdxekaiTmlabadc99fgifglaeaifRbb86bbdnalciGmbaihdxekaiTmlabadc98fgdfaeadfRbb86bbkadcl6mbdnadc98fgocd4cefciGgiTmbaec98fhlabc98fhvinavadfaladfydbBdbadc98fhdaicufgimbkkaocx6mbaec9Wfhvabc9WfhoinaoadfgicxfavadfglcxfydbBdbaicwfalcwfydbBdbaiclfalclfydbBdbaialydbBdbadc9Wfgdci0mbkkadTmdadhidnadciGglTmbaecufhvabcufhoadhiinaoaifavaifRbb86bbaicufhialcufglmbkkadcl6mdaec98fhlabc98fhvinavaifgecifalaifgdcifRbb86bbaecdfadcdfRbb86bbaecefadcefRbb86bbaeadRbb86bbaic98fgimbxikkavcl6mbdnavc98fglcd4cefcrGgdTmbavadcdt9RhvinaiaeydbBdbaeclfheaiclfhiadcufgdmbkkalc36mbinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaiaeydzBdzaiaeydCBdCaiaeydKBdKaiaeyd3Bd3aecafheaicafhiavc9Gfgvci0mbkkavTmbdndnavcrGgdmbavhlxekavc94GhlinaiaeRbb86bbaicefhiaecefheadcufgdmbkkavcw6mbinaiaeRbb86bbaiaeRbe86beaiaeRbd86bdaiaeRbi86biaiaeRbl86blaiaeRbv86bvaiaeRbo86boaiaeRbr86braicwfhiaecwfhealc94fglmbkkabkk9Tdbcjwk9ubbjZbbbbbbbbbbbbbbjZbbbbbbbbbbbbbbjZ86;nAZ86;nAZ86;nAZ86;nA:;86;nAZ86;nAZ86;nAZ86;nA:;86;nAZ86;nAZ86;nAZ86;nA:;bc;uwkxebbbdbbb9GNbb",e=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var s,r=WebAssembly.instantiate(a(t),{}).then(function(g){s=g.instance,s.exports.__wasm_call_ctors()});function a(g){for(var u=new Uint8Array(g.length),b=0;b<g.length;++b){var h=g.charCodeAt(b);u[b]=h>96?h-97:h>64?h-39:h+4}for(var m=0,b=0;b<g.length;++b)u[m++]=u[b]<60?e[u[b]]:(u[b]-60)*64+u[++b];return u.buffer.slice(0,m)}function n(g){if(!g)throw new Error("Assertion failed")}function i(g){return new Uint8Array(g.buffer,g.byteOffset,g.byteLength)}var o=48,c=16;function l(g,u){var b=g.meshlets[u*4+0],h=g.meshlets[u*4+1],m=g.meshlets[u*4+2],v=g.meshlets[u*4+3];return{vertices:g.vertices.subarray(b,b+m),triangles:g.triangles.subarray(h,h+v*3)}}function d(g,u,b,h,m,v,w){var x=s.exports.sbrk,A=s.exports.meshopt_buildMeshletsBound(g.length,m,v),S=x(A*c),T=x(A*m*4),N=x(A*v*3),_=x(g.byteLength),I=x(u.byteLength),C=new Uint8Array(s.exports.memory.buffer);C.set(i(g),_),C.set(i(u),I);var R=s.exports.meshopt_buildMeshlets(S,T,N,_,g.length,I,b,h,m,v,w);C=new Uint8Array(s.exports.memory.buffer);for(var O=C.subarray(S,S+R*c),P=new Uint32Array(O.buffer,O.byteOffset,O.byteLength/4).slice(),F=0;F<R;++F){var G=P[F*4+0],Y=P[F*4+1],b=P[F*4+2],z=P[F*4+3];s.exports.meshopt_optimizeMeshlet(T+G*4,N+Y,z,b)}var Q=P[(R-1)*4+0],ae=P[(R-1)*4+1],X=P[(R-1)*4+2],te=P[(R-1)*4+3],ne=Q+X,me=ae+(te*3+3&-4),ue={meshlets:P,vertices:new Uint32Array(C.buffer,T,ne).slice(),triangles:new Uint8Array(C.buffer,N,me*3).slice(),meshletCount:R};return x(S-x(0)),ue}function f(g){var u=new Float32Array(s.exports.memory.buffer,g,o/4);return{centerX:u[0],centerY:u[1],centerZ:u[2],radius:u[3],coneApexX:u[4],coneApexY:u[5],coneApexZ:u[6],coneAxisX:u[7],coneAxisY:u[8],coneAxisZ:u[9],coneCutoff:u[10]}}function p(g,u,b,h){var m=s.exports.sbrk,v=[],w=m(u.byteLength),x=m(g.vertices.byteLength),A=m(g.triangles.byteLength),S=m(o),T=new Uint8Array(s.exports.memory.buffer);T.set(i(u),w),T.set(i(g.vertices),x),T.set(i(g.triangles),A);for(var N=0;N<g.meshletCount;++N){var _=g.meshlets[N*4+0],I=g.meshlets[N*4+0+1],C=g.meshlets[N*4+0+3];s.exports.meshopt_computeMeshletBounds(S,x+_*4,A+I,C,w,b,h),v.push(f(S))}return m(w-m(0)),v}function y(g,u,b,h){var m=s.exports.sbrk,v=m(o),w=m(g.byteLength),x=m(u.byteLength),A=new Uint8Array(s.exports.memory.buffer);A.set(i(g),w),A.set(i(u),x),s.exports.meshopt_computeClusterBounds(v,w,g.length,x,b,h);var S=f(v);return m(v-m(0)),S}return{ready:r,supported:!0,buildMeshlets:function(g,u,b,h,m,v){n(g.length%3==0),n(u instanceof Float32Array),n(u.length%b==0),n(b>=3),n(h<=256||h>0),n(m<=512),n(m%4==0),v=v||0;var w=g.BYTES_PER_ELEMENT==4?g:new Uint32Array(g);return d(w,u,u.length/b,b*4,h,m,v)},computeClusterBounds:function(g,u,b){n(g.length%3==0),n(g.length/3<=512),n(u instanceof Float32Array),n(u.length%b==0),n(b>=3);var h=g.BYTES_PER_ELEMENT==4?g:new Uint32Array(g);return y(h,u,u.length/b,b*4)},computeMeshletBounds:function(g,u,b){return n(g.meshletCount!=0),n(u instanceof Float32Array),n(u.length%b==0),n(b>=3),p(g,u,u.length/b,b*4)},extractMeshlet:function(g,u){return n(u>=0&&u<g.meshletCount),l(g,u)}}})();var du=new Pd().registerExtensions([fo,ho,po]).registerDependencies({"meshopt.decoder":Va});async function uu(t,e={}){await Va.ready;let s;if(e.fetchBytes)s=new Uint8Array(await e.fetchBytes(t));else{let c=await fetch(t,{cache:e.fetchCache||"no-store"});if(!c.ok)throw new Error(`Failed to load ${t}: ${c.status}`);s=new Uint8Array(await c.arrayBuffer())}let r=await du.readBinary(s),a=[],n=e.componentFeatures||new Map,i=new Map;function o(c,l=""){let d=n.has(c.getName());d&&i.set(c.getName(),(i.get(c.getName())||0)+1);let f=d?c.getName():l,p=c.getMesh();if(p){let y=c.getWorldMatrix();for(let g of p.listPrimitives()){let u=g.getAttribute("POSITION"),b=g.getAttribute("NORMAL"),h=g.getAttribute("_FEATURE_ID_0"),m=g.getAttribute("_FEATURE_ID_1"),v=g.getIndices()?.getArray();if(!u||!v)continue;let w=u.getCount(),x=new Float32Array(w*3),A=new Float32Array(w*3),S=new Uint32Array(w),T=new Uint32Array(w),N=[1/0,1/0,1/0,-1/0,-1/0,-1/0],_=[],I=n.get(f)?.featureId||e.defaultFeatureId||0;for(let R=0;R<w;R+=1)u.getElement(R,_),Sw(x,R*3,_,y),N[0]=Math.min(N[0],x[R*3]),N[1]=Math.min(N[1],x[R*3+1]),N[2]=Math.min(N[2],x[R*3+2]),N[3]=Math.max(N[3],x[R*3]),N[4]=Math.max(N[4],x[R*3+1]),N[5]=Math.max(N[5],x[R*3+2]),b?(b.getElement(R,_),Ew(A,R*3,_,y)):A.set([0,0,1],R*3),S[R]=Number(h?.getScalar(R)||0),T[R]=Number(m?m.getScalar(R)||0:I);let C=g.getMaterial();a.push({position:x,normal:A,netId:S,objectFeatureId:T,indices:v,designator:f,nodeName:c.getName(),meshName:p.getName(),bounds:N,material:C?{name:C.getName(),baseColor:C.getBaseColorFactor(),metallic:C.getMetallicFactor(),roughness:C.getRoughnessFactor(),emissive:C.getEmissiveFactor()}:{baseColor:e.baseColor||[.55,.58,.64,1],metallic:.05,roughness:.72,emissive:[0,0,0]}})}}for(let y of c.listChildren())o(y,f)}for(let c of r.getRoot().listScenes())for(let l of c.listChildren())o(l);return{byteLength:s.byteLength,primitives:a,componentNodeCounts:i}}function Sw(t,e,s,r){let a=r[0]*s[0]+r[4]*s[1]+r[8]*s[2]+r[12],n=r[1]*s[0]+r[5]*s[1]+r[9]*s[2]+r[13],i=r[2]*s[0]+r[6]*s[1]+r[10]*s[2]+r[14];t[e]=a,t[e+1]=-i,t[e+2]=n}function Ew(t,e,s,r){let a=r[0]*s[0]+r[4]*s[1]+r[8]*s[2],n=r[1]*s[0]+r[5]*s[1]+r[9]*s[2],i=r[2]*s[0]+r[6]*s[1]+r[10]*s[2],o=Math.hypot(a,n,i)||1;t[e]=a/o,t[e+1]=-i/o,t[e+2]=n/o}function Aw(t){let e=1/0,s=1/0,r=1/0,a=-1/0,n=-1/0,i=-1/0;for(let o=0;o<t.length;o+=3){let c=t[o],l=t[o+1],d=t[o+2];c<e&&(e=c),l<s&&(s=l),d<r&&(r=d),c>a&&(a=c),l>n&&(n=l),d>i&&(i=d)}return[e,s,r,a,n,i]}function Tw(t,e){let[s,r,a,n,i,o]=t,c=1/0,l=1/0,d=1/0,f=-1/0,p=-1/0,y=-1/0,g=e[0],u=e[1],b=e[2],h=e[3],m=e[4],v=e[5],w=e[6],x=e[7],A=e[8],S=e[9],T=e[10],N=e[11];for(let _=0;_<8;_+=1){let I=_&1?n:s,C=_&2?i:r,R=_&4?o:a,O=g*I+u*C+b*R+h,P=m*I+v*C+w*R+x,F=A*I+S*C+T*R+N;O<c&&(c=O),O>f&&(f=O),P<l&&(l=P),P>p&&(p=P),F<d&&(d=F),F>y&&(y=F)}return[c,l,d,f,p,y]}function cu(t,e,s,r){if(!t){for(let i=0;i<e;i+=1){let o=i*3;s[o]=0,s[o+1]=r,s[o+2]=0}return}let a=t.getArray();if(a instanceof Float32Array&&a.length===e*3&&!t.getNormalized()){s.set(a);return}let n=[0,0,0,0];for(let i=0;i<e;i+=1){t.getElement(i,n);let o=i*3;s[o]=n[0],s[o+1]=n[1],s[o+2]=n[2]}}function lu(t,e,s){if(!t)return;let r=t.getArray();if(r&&r.length===e&&!t.getNormalized()){for(let a=0;a<e;a+=1)s[a]=r[a]||0;return}for(let a=0;a<e;a+=1)s[a]=Number(t.getScalar(a)||0)}async function fu(t,e={}){await Va.ready;let s=t instanceof Uint8Array?t:new Uint8Array(t),r=await du.readBinary(s),a=e.componentFeatures||new Map,n=new Map,i=new Map,o=new Map,c=new WeakMap,l=0;function d(p){if(o.has(p))return o.get(p);let y=p.getAttribute("POSITION"),g=p.getIndices()?.getArray();if(!y||!g)return o.set(p,null),null;let u=p.getAttribute("NORMAL"),b=p.getAttribute("_FEATURE_ID_0"),h=p.getAttribute("_FEATURE_ID_1"),m=y.getCount(),v=new Float32Array(m*3),w=new Float32Array(m*3),x=new Uint32Array(m),A=new Uint32Array(m);cu(y,m,v,0),cu(u,m,w,1),lu(b,m,x),lu(h,m,A);let S=Rw(p.getMaterial(),e),T=[vr(v),vr(w),vr(x),vr(A),vr(g),m,g.length,JSON.stringify(S)].join(":"),N=i.get(T),_=N;if(!N||!Nw(N.primitive,v,w,x,A,g)){let I=g instanceof Uint32Array?new Uint32Array(g):Uint32Array.from(g);_={primitive:{position:v,normal:w,netId:x,objectFeatureId:A,indices:I,material:S,bounds:null},placements:[]},c.set(_,Aw(v)),i.set(N?`${T}:${i.size}`:T,_)}return o.set(p,_),_}function f(p,y=""){let g=a.has(p.getName());g&&n.set(p.getName(),(n.get(p.getName())||0)+1);let u=g?p.getName():y,b=p.getMesh();if(b){let h=Iw(p.getWorldMatrix());h[11]+=Number(e.zOffset||0);let m=Number(a.get(u)?.featureId||e.defaultFeatureId||0),v=l++;for(let w of b.listPrimitives()){let x=d(w);if(!x)continue;let A=c.get(x),S=A?Tw(A,h):_w(x.primitive.position,h);x.placements.push({rows:h,featureId:m,designator:u,bounds:S,node:v});let T=x.primitive.bounds;x.primitive.bounds=T?[Math.min(T[0],S[0]),Math.min(T[1],S[1]),Math.min(T[2],S[2]),Math.max(T[3],S[3]),Math.max(T[4],S[4]),Math.max(T[5],S[5])]:[...S]}}for(let h of p.listChildren())f(h,u)}for(let p of r.getRoot().listScenes())for(let y of p.listChildren())f(y);return{byteLength:s.byteLength,models:[...i.values()],componentNodeCounts:n}}function Iw(t){return[t[0],t[4],t[8],t[12],-t[2],-t[6],-t[10],-t[14],t[1],t[5],t[9],t[13]]}function _w(t,e){let s=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let r=0;r<t.length;r+=3){let a=t[r],n=t[r+1],i=t[r+2];for(let o=0;o<3;o+=1){let c=o*4,l=e[c]*a+e[c+1]*n+e[c+2]*i+e[c+3];l<s[o]&&(s[o]=l),l>s[o+3]&&(s[o+3]=l)}}return s}function Rw(t,e){return t?{name:t.getName(),baseColor:t.getBaseColorFactor(),metallic:t.getMetallicFactor(),roughness:t.getRoughnessFactor(),emissive:t.getEmissiveFactor()}:{baseColor:e.baseColor||[.55,.58,.64,1],metallic:.05,roughness:.72,emissive:[0,0,0]}}function vr(t){let e=t.BYTES_PER_ELEMENT===4?new Uint32Array(t.buffer,t.byteOffset,t.length):t,s=2166136261;for(let r=0;r<e.length;r+=1)s^=e[r],s=Math.imul(s,16777619)>>>0;return s.toString(36)}function Nw(t,e,s,r,a,n){let i=(o,c)=>o.length===c.length&&o.every((l,d)=>l===c[d]);return i(t.position,e)&&i(t.normal,s)&&i(t.netId,r)&&i(t.objectFeatureId,a)&&i(t.indices,n)}var Cw=4;function hu(t,e=Cw){let s=new Map,r=[];for(let n of t){if(n.placements.length<e){for(let o of n.placements)r.push(Bw(n.primitive,o));continue}let i=`${n.placements.map(o=>o.node).join(",")}|${JSON.stringify(n.primitive.material)}`;s.has(i)||s.set(i,[]),s.get(i).push(n)}return{instanced:[...s.values()].map(n=>({primitive:Ow(n.map(i=>i.primitive)),placements:n[0].placements})),baked:ma(r)}}function Bw(t,e){let{rows:s,featureId:r,bounds:a}=e,n=t.position,i=t.normal,o=t.objectFeatureId,c=n.length/3,l=new Float32Array(c*3),d=new Float32Array(c*3),f=new Uint32Array(c),p=s[0],y=s[1],g=s[2],u=s[3],b=s[4],h=s[5],m=s[6],v=s[7],w=s[8],x=s[9],A=s[10],S=s[11],T=r||0;for(let N=0;N<c;N+=1){let _=N*3,I=n[_],C=n[_+1],R=n[_+2],O=i[_],P=i[_+1],F=i[_+2];l[_]=p*I+y*C+g*R+u,l[_+1]=b*I+h*C+m*R+v,l[_+2]=w*I+x*C+A*R+S;let G=p*O+y*P+g*F,Y=b*O+h*P+m*F,z=w*O+x*P+A*F,Q=1/(Math.hypot(G,Y,z)||1);d[_]=G*Q,d[_+1]=Y*Q,d[_+2]=z*Q,f[N]=o[N]||T}return{position:l,normal:d,netId:t.netId,objectFeatureId:f,indices:t.indices,material:t.material,bounds:[...a]}}function Ow(t){if(t.length===1)return t[0];let e=t.reduce((f,p)=>f+p.position.length/3,0),s=t.reduce((f,p)=>f+p.indices.length,0),r=new Float32Array(e*3),a=new Float32Array(e*3),n=new Uint32Array(e),i=new Uint32Array(e),o=new Uint32Array(s),c=[1/0,1/0,1/0,-1/0,-1/0,-1/0],l=0,d=0;for(let f of t){r.set(f.position,l*3),a.set(f.normal,l*3),n.set(f.netId,l),i.set(f.objectFeatureId,l);for(let p=0;p<f.indices.length;p+=1)o[d+p]=f.indices[p]+l;for(let p=0;p<3;p+=1)c[p]=Math.min(c[p],f.bounds[p]),c[p+3]=Math.max(c[p+3],f.bounds[p+3]);l+=f.position.length/3,d+=f.indices.length}return{position:r,normal:a,netId:n,objectFeatureId:i,indices:o,material:t[0].material,bounds:c}}var Pw="prism-semantic-viewer-gltf.js";function Fw(){if(typeof Worker>"u")return null;try{let t=new URL(import.meta.url),e=t.searchParams.get("v");return new URL(`${Pw}${e?`?v=${e}`:""}`,t)}catch{return null}}var Lw=6e4,as=null,Ha=!1,jw=1,_t=new Map;function bu(t){for(let e of _t.values())clearTimeout(e.timer),e.reject(t);_t.clear()}function bo(){if(as){try{as.terminate()}catch{}as=null}_t.size&&bu(new Error("GLTF decode worker terminated"))}function Dw(){if(Ha)return null;if(as)return as;let t=Fw();if(!t)return null;try{let e=new Worker(t,{type:"module",name:"prism-gltf-decode"});e.onmessage=({data:r})=>{let a=_t.get(r.id);a&&(_t.delete(r.id),clearTimeout(a.timer),r.error?a.reject(new Error(r.error)):a.resolve(r))};let s=r=>{Ha=!0;try{e.terminate()}catch{}as===e&&(as=null),bu(r)};return e.onerror=()=>s(new Error("GLTF decode worker failed")),e.onmessageerror=()=>s(new Error("GLTF decode worker message error")),as=e,e}catch{return Ha=!0,null}}async function pu(t,e){let s=await fu(t,e),r=hu(s.models),a=[];for(let n of s.models)for(let i of n.placements)i.designator&&i.bounds&&a.push([i.designator,i.bounds]);return{byteLength:s.byteLength,draws:r,featureBounds:a,componentNodeCounts:[...s.componentNodeCounts.entries()]}}async function gu(t,e={}){let s=t instanceof Uint8Array?t:new Uint8Array(t),r=Dw();if(!r)return pu(s,e);let a=s.slice().buffer,n=[];for(let[o,c]of e.componentFeatures||[])n.push([o,{featureId:c.featureId}]);let i=jw++;try{return await new Promise((o,c)=>{let l=setTimeout(()=>{_t.has(i)&&(_t.delete(i),bo(),c(new Error("GLTF decode worker timed out")))},e.timeoutMs??Lw);_t.set(i,{resolve:o,reject:c,timer:l});try{r.postMessage({id:i,bytes:a,componentFeatureEntries:n,zOffset:e.zOffset||0,defaultFeatureId:e.defaultFeatureId||0},[a])}catch(d){_t.delete(i),clearTimeout(l),c(d)}})}catch(o){if(Ha)return pu(s,e);throw o}}function mu(t,e){if(!t?.glbKey)return null;if(!t.url)return{key:t.glbKey,url:new URL(`/api/catalog/models/${encodeURIComponent(t.glbKey)}.glb`,e).href};let s=new URL(e),r=new URL(t.url,s);if(r.origin!==s.origin||!["http:","https:","blob:"].includes(r.protocol))throw new Error("Model previews must use a same-origin URL");return{key:`url:${r.href}`,url:r.href}}var ns=Object.freeze({mm:.5,deg:15}),go=Object.freeze([[1,0,0],[0,1,0],[0,0,1]]);function mo(t=ns){let e=Number(t?.mm)>0?Number(t.mm):ns.mm,s=Number(t?.deg)>0?Number(t.deg):ns.deg;return{mm:e,deg:s,fineMm:e/10,fineDeg:1}}function qa(t,e=ns){let s=mo(e);return{mm:Number(t?.mm)>0?Number(t.mm):s.mm,deg:Number(t?.deg)>0?Number(t.deg):s.deg}}function yu(t){return Math.round(t*1e9)/1e9+0}function is(t){let e=Math.hypot(...t.rotation)||1,s=t.rotation.map(a=>a/e),r=[s[3],s[0],s[1],s[2]].find(a=>Math.abs(a)>1e-12)??1;return{translationMm:t.translationMm.map(yu),rotation:s.map(a=>yu(r<0?-a:a))}}function Uw(t){let[e,s,r,a]=t.rotation,[n,i,o]=t.translationMm;return[1-2*(s*s+r*r),2*(e*s+r*a),2*(e*r-s*a),0,2*(e*s-r*a),1-2*(e*e+r*r),2*(s*r+e*a),0,2*(e*r+s*a),2*(s*r-e*a),1-2*(e*e+s*s),0,n,i,o,1]}function vu(t,e){let s=new Array(16);for(let r=0;r<4;r+=1)for(let a=0;a<4;a+=1)s[r*4+a]=t[a]*e[r*4]+t[4+a]*e[r*4+1]+t[8+a]*e[r*4+2]+t[12+a]*e[r*4+3];return s}function yo(t){let e=[t[0],t[4],t[8],0,t[1],t[5],t[9],0,t[2],t[6],t[10],0,0,0,0,1];for(let s=0;s<3;s+=1)e[12+s]=-(e[s]*t[12]+e[4+s]*t[13]+e[8+s]*t[14]);return e}function vo(t,e){return e>0?Math.round(t/e)*e:t}function wu(t,e){let s=e[0]**2+e[1]**2;return s<1e-9?0:(t[0]*e[0]+t[1]*e[1])/s}function xu(t,e,s){let r=Math.atan2(e[1]-t[1],e[0]-t[0]),n=Math.atan2(s[1]-t[1],s[0]-t[0])-r;for(;n>Math.PI;)n-=2*Math.PI;for(;n<-Math.PI;)n+=2*Math.PI;return n}function Mu(t,e,s){return He(t,e)>=0?-s:s}function ku(t){return go.map(e=>Vi(t.rotation,e))}function Su(t,e,s){return{translationMm:t.translationMm.map((r,a)=>r+e[a]*s),rotation:[...t.rotation]}}function Eu(t,e,s,r){let a=Dl(e,s),n=t.translationMm.map((o,c)=>o-r[c]);return{translationMm:Vi(a,n).map((o,c)=>o+r[c]),rotation:wa(a,t.rotation)}}function Au(t,e){if(e==null)return null;let s=t?.occurrences||[];if(!s.some(a=>a.depth!=null))return s.find(a=>a.path===String(e))??null;let r=`/${String(e).split("/")[1]||""}`;return s.find(a=>a.path===r&&a.depth===1)??null}function Tu(t,e,s){let r=t.occurrences.find(o=>o.path===e);if(!r||r.depth!=null&&r.depth!==1)return t;let a=Uw(s),n=vu(a,yo(r.worldMatrix)),i=`${e}/`;return{...t,occurrences:t.occurrences.map(o=>o.path===e?{...o,pose:{...is(s),source:"manual"},worldMatrix:a}:o.path.startsWith(i)?{...o,worldMatrix:vu(n,o.worldMatrix)}:o)}}function Iu(t){let e=Math.abs(t[0])<.9?[1,0,0]:[0,1,0];return rt(Ze(t,e))}var zw=Object.freeze([0,1,1,0]),wr=`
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
`,nt=Object.freeze([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);function Gw(t){let e=t?.matrix??t;if(!e||typeof e.length!="number"||e.length!==16)throw new TypeError("An occurrence matrix must have 16 numbers (column-major)");let s=Array.from(e,Number);if(!s.every(Number.isFinite))throw new TypeError("An occurrence matrix must be finite");if(s[3]!==0||s[7]!==0||s[11]!==0||s[15]!==1)throw new TypeError("An occurrence matrix must be affine (last row 0 0 0 1)");return s}function Kw(t){let[e,s,r,,a,n,i,,o,c,l]=t,d=n*l-c*i,f=c*r-s*l,p=s*i-n*r,y=o*i-a*l,g=e*l-o*r,u=a*r-e*i,b=a*c-o*n,h=o*s-e*c,m=e*n-a*s,v=e*d+a*f+o*p;if(v===0)throw new TypeError("An occurrence matrix must be invertible");let w=v<0?-1:1;return[w*d,w*y,w*b,0,w*f,w*g,w*h,0,w*p,w*u,w*m,0,0,0,0,1]}function Vw(t){let e=new Uint32Array(4);for(let s of t||[]){let r=Number(s);!Number.isInteger(r)||r<0||r>=128||(e[r>>>5]|=1<<(r&31)>>>0)}return e}function Wa(t,e=[],s=[]){let r=new Float32Array(Math.max(1,t.length)*40),a=new Uint32Array(r.buffer);return t.forEach((n,i)=>{let o=i*40;r.set(n,o),r.set(Kw(n),o+16),e[i]&&a.set(Vw(e[i]),o+32),r.set(s[i]||zw,o+36)}),r}function wo(t,e){let[s,r,a]=e;return[t[0]*s+t[4]*r+t[8]*a+t[12],t[1]*s+t[5]*r+t[9]*a+t[13],t[2]*s+t[6]*r+t[10]*a+t[14]]}function Rt(t,e){if(!e)return null;let s=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let r=0;r<8;r+=1){let a=wo(t,[e[r&1?3:0],e[r&2?4:1],e[r&4?5:2]]);for(let n=0;n<3;n+=1)s[n]=Math.min(s[n],a[n]),s[n+3]=Math.max(s[n+3],a[n])}return s}function Xa(t){return t.every((e,s)=>e===nt[s])}var Hw=0,qw=4294901759;function _u(t,e){let s=t>>>0,r=e>>>0;return s===Hw?{kind:"none",occurrenceIndex:-1,featureId:0}:{kind:r?"feature":"board",occurrenceIndex:s-1,featureId:r}}function Ru(t){let e=Array.from(t);if(e.length>qw)throw new RangeError("Too many occurrences for the pick target");let s=e.map(Gw),r=o=>o&&!Array.isArray(o)&&!ArrayBuffer.isView(o),a=e.map((o,c)=>r(o)&&o.key!=null?String(o.key):String(c));if(new Set(a).size!==a.length)throw new TypeError("Occurrence keys must be unique");let n=e.map(o=>r(o)&&o.hiddenLayers?[...o.hiddenLayers].map(Number):[]),i=e.map(o=>r(o)&&o.explode?[...o.explode].map(Number):null);return{matrices:s,keys:a,hiddenLayers:n,explode:i}}function Nu(t,e,s,r,a){let n=(o,c)=>o===c||o?.length===c?.length&&o?.every((l,d)=>l===c[d]);return s.length>0&&n(t.occurrenceKeys,s)&&r.every((o,c)=>n(t.occurrenceHiddenLayers?.[c],o))&&a.every((o,c)=>n(t.occurrenceExplode?.[c],o))?e.every((o,c)=>n(t.occurrenceMatrices[c],o))?"none":!t.identityOnly&&!(e.length===1&&Xa(e[0]))?"moved":"all":"all"}function $a(t,e,s){let[r,a,n]=e,i=t[0]*r+t[4]*a+t[8]*n+t[12],o=t[1]*r+t[5]*a+t[9]*n+t[13],c=t[2]*r+t[6]*a+t[10]*n+t[14],l=t[3]*r+t[7]*a+t[11]*n+t[15];return!(l>0)||c<0||c>l?null:{x:s.x+(i/l*.5+.5)*s.width,y:s.y+(.5-o/l*.5)*s.height}}var Ya=0;var Cu=3,xo=4,iI=Object.freeze(["full","board","body","box"]),os=Object.freeze({fullPx:140,boardPx:70,boxPx:18,keep:.8});function Ja(t={}){let e=(i,o)=>Number.isFinite(Number(t[i]))?Math.max(0,Number(t[i])):o,s=e("boxPx",os.boxPx),r=Math.max(s,e("boardPx",os.boardPx)),a=Math.max(r,e("fullPx",os.fullPx)),n=Math.min(1,Math.max(.05,e("keep",os.keep)));return{fullPx:a,boardPx:r,boxPx:s,keep:n}}function Qa(t){let e=c=>[t[c],t[4+c],t[8+c],t[12+c]],[s,r,a,n]=[e(0),e(1),e(2),e(3)],i=(c,l)=>c.map((d,f)=>d+l[f]),o=(c,l)=>c.map((d,f)=>d-l[f]);return[i(n,s),o(n,s),i(n,r),o(n,r),a,o(n,a)]}var xr=class{constructor(e,s,r,a=16777216){this.device=e,this.usage=s|Bu.COPY_SRC|Bu.COPY_DST,this.label=r,this.chunkBytes=a,this.chunks=[],this.usedBytes=0,this.generation=0,this.repacks=0}alloc(e){let r={buffer:null,offset:0,size:Math.max(4,Math.ceil(e/4)*4),chunk:null};return this.place(r,null),r}place(e,s){let{size:r}=e,a=null;if(r<=this.chunkBytes/2)for(let o of this.chunks)o===s||o.dedicated||o.free.forEach((c,l)=>{c.size>=r&&(!a||c.size<a.range.size)&&(a={chunk:o,index:l,range:c})});let n,i;if(a)({chunk:n}=a),i=a.range.offset,a.range.size===r?n.free.splice(a.index,1):n.free[a.index]={offset:i+r,size:a.range.size-r};else{let o=r>this.chunkBytes/2,c=o?r:this.chunkBytes;n={buffer:this.device.createBuffer({label:`${this.label}-${this.chunks.length}`,size:c,usage:this.usage}),size:c,free:c>r?[{offset:r,size:c-r}]:[],used:0,live:new Set,dedicated:o},this.chunks.push(n),i=0}n.used+=r,n.live.add(e),this.usedBytes+=r,Object.assign(e,{buffer:n.buffer,offset:i,chunk:n})}write(e,s){this.device.queue.writeBuffer(e.buffer,e.offset,s)}free(e){let{chunk:s}=e;if(!(!s||!s.live.has(e))){if(this.release(s,e),e.chunk=null,!s.live.size){this.drop(s);return}!s.dedicated&&s.used<s.size*.5&&this.chunks.length>1&&this.repack(s)}}release(e,s){e.used-=s.size,e.live.delete(s),this.usedBytes-=s.size;let r=e.free,a=r.findIndex(n=>n.offset>s.offset);a<0&&(a=r.length),r.splice(a,0,{offset:s.offset,size:s.size}),a+1<r.length&&r[a].offset+r[a].size===r[a+1].offset&&(r[a].size+=r[a+1].size,r.splice(a+1,1)),a>0&&r[a-1].offset+r[a-1].size===r[a].offset&&(r[a-1].size+=r[a].size,r.splice(a,1))}drop(e){e.buffer.destroy?.(),this.chunks.splice(this.chunks.indexOf(e),1)}repack(e){let s=this.device.createCommandEncoder({label:`${this.label}-repack`});for(let r of[...e.live]){let a={buffer:r.buffer,offset:r.offset};this.release(e,r),this.place(r,e),s.copyBufferToBuffer(a.buffer,a.offset,r.buffer,r.offset,r.size)}this.device.queue.submit([s.finish()]),this.drop(e),this.generation+=1,this.repacks+=1}reservedBytes(){return this.chunks.reduce((e,s)=>e+s.size,0)}destroy(){for(let e of this.chunks)e.buffer.destroy?.();this.chunks=[],this.usedBytes=0}},Bu=globalThis.GPUBufferUsage||{COPY_SRC:4,COPY_DST:8};var Mo=Object.freeze(["decl","vs-out","vs-end","fs-begin","fs-return"]),Ww={decl:"decl","vs-out":"vsOut","vs-end":"vsEnd","fs-begin":"fsBegin"},Xw=/^[ \t]*\/\/ @feature:[a-z-]+\n/gm;function Ee(t){if(!Mo.includes(t))throw new Error(`Unknown shader hook ${t}`);return`// @feature:${t}
`}function Ge(t){return t.replace(Xw,"")}function ko(t){return Mr(t).map(e=>e.name).join("+")}function Mr(t=[]){let e=new Set;for(let s of t){if(!s?.name||!/^[a-z][a-z0-9-]*$/.test(s.name))throw new Error(`Bad shader feature name ${s?.name}`);if(e.has(s.name))throw new Error(`Shader feature ${s.name} given twice`);e.add(s.name)}return[...t].sort((s,r)=>s.name<r.name?-1:s.name>r.name?1:0)}function $w(t,e="shader"){for(let s of Mo){let r=So(t,s).length;if(r!==1)throw new Error(`${e}: hook ${s} appears ${r} times, expected once`)}Pu(t,e)}function Ou(t,e=[],s={}){let r=Mr(e);if(!r.length)return Ge(t);let a=`${s.family||"shader"}${s.instanced?" (instanced)":""}`;$w(t,a);let n=t;for(let i of Mo){if(i==="fs-return"){let{start:f,end:p,indent:y,expression:g}=Pu(n,a),u=r.reduce((b,h)=>h.fsReturn?h.fsReturn(b,s):b,g);n=`${n.slice(0,f)}${y}return ${u};
${n.slice(p)}`;continue}let o=Ww[i],c=r.map(f=>f[o]?.(s)).filter(Boolean),[l]=So(n,i),d=c.map(f=>f.endsWith(`
`)?f:`${f}
`).join("");n=`${n.slice(0,l.index)}${d}${n.slice(l.index+l[0].length)}`}return Ge(n)}function So(t,e){return[...t.matchAll(new RegExp(`^[ \\t]*// @feature:${e}\\n`,"gm"))]}function Pu(t,e){let[s]=So(t,"fs-return"),r=s.index+s[0].length,a=t.slice(r).match(/^([ \t]*)return (.+);\n/);if(!a)throw new Error(`${e}: hook fs-return is not followed by a return line`);return{start:s.index,end:r+a[0].length,indent:a[1],expression:a[2]}}var Za=64,Yw=1,Jw=0,Eo=`
fn featureHidden(id: u32) -> bool {
  return id < arrayLength(&hiddenMask) && hiddenMask[id] == 0u;
}
`,en=Ia;function Fu(t,e=0){let s=0;for(let n of en(t))s=Math.max(s,n);let r=Za,a=s+1;for(;r<a;)r*=2;return Math.max(r,Math.floor(e)||0)}function Lu(t,e){let s=Math.max(Za,Math.floor(e)||0),r=new Uint32Array(s);r.fill(Yw);for(let a of en(t))a<s&&(r[a]=Jw);return r}function Qw(t){let e=Number(t.drillWidthMm)||0,s=Number(t.drillHeightMm)||e,r=Math.min(e,s),a=Math.min(Number(t.outerWidthMm)||0,Number(t.outerHeightMm)||0),n=Number.isFinite(t.platingThicknessMm)?t.platingThicknessMm:Math.max(0,(a-r)/2),i=(Number(t.rotationDeg)||0)*Math.PI/180+(s>e?Math.PI/2:0);return{x:t.centerMm[0]/1e3,y:-t.centerMm[1]/1e3,drillRadius:r/2e3,outerRadius:(r/2+n)/1e3,halfLength:Math.abs(e-s)/2e3,angle:Math.abs(e-s)>0?-i:0,startZ:t.startZMm/1e3,endZ:t.endZMm/1e3,netId:t.netId||0,objectId:t.objectFeatureId||0,startLayerId:t.startLayerId||0,endLayerId:t.endLayerId||0}}function Io(t,e){let s=new Map((e||[]).map(r=>[Number(r.id),Number(r.thickness_mm)||0]));return(t||[]).map(r=>{let a=i=>Math.max(0,(s.get(Number(i))||0)/2-.001),n=r.startZMm>=r.endZMm?1:-1;return{...r,startZMm:r.startZMm+n*a(r.startLayerId),endZMm:r.endZMm-n*a(r.endLayerId)}})}var kr=0,Ao=16,To=24,Sr=32,ju=48,Du=Object.freeze({arrayStride:ju,stepMode:"instance",attributes:Object.freeze([Object.freeze({shaderLocation:3,offset:kr,format:"float32x4"}),Object.freeze({shaderLocation:4,offset:Ao,format:"float32x2"}),Object.freeze({shaderLocation:6,offset:To,format:"float32x2"}),Object.freeze({shaderLocation:5,offset:Sr,format:"uint32x4"})])}),_o=48,tn=`struct Input {
  @location(0) unit: vec3f,
  @location(1) normal: vec3f,
  @location(2) radiusMix: f32,
  @location(3) dimensions: vec4f,
  @location(4) span: vec2f,
  @location(5) ids: vec4u,
  @location(6) shape: vec2f,
};`,Uu=`struct Barrel {
  dimensions: vec4f,
  span: vec2f,
  shape: vec2f,
  ids: vec4u,
};
@group(0) @binding(6) var<storage, read> barrels: array<Barrel>;`;function zu(t,e,s){let r=new ArrayBuffer(Math.max(s,t.length)*e),a=new DataView(r);return t.forEach((n,i)=>{let o=i*e,c=Qw(n);a.setFloat32(o+kr,c.x,!0),a.setFloat32(o+kr+4,c.y,!0),a.setFloat32(o+kr+8,c.drillRadius,!0),a.setFloat32(o+kr+12,c.outerRadius,!0),a.setFloat32(o+Ao,c.startZ,!0),a.setFloat32(o+Ao+4,c.endZ,!0),a.setFloat32(o+To,c.halfLength,!0),a.setFloat32(o+To+4,c.angle,!0),a.setUint32(o+Sr,c.netId,!0),a.setUint32(o+Sr+4,c.objectId,!0),a.setUint32(o+Sr+8,c.startLayerId,!0),a.setUint32(o+Sr+12,c.endLayerId,!0)}),r}function Gu(t){return zu(t,ju,0)}function Ku(t){return zu(t,_o,1)}var Ro=t=>`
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
`,Zw=Object.freeze([.231,.51,.965]),sn=`const LIT_NET = vec3f(${Zw.join(", ")});
fn litColor(net: u32) -> vec3f {
  if (net != 0u && net < arrayLength(&netMask)) {
    let packed = netMask[net];
    if ((packed >> 24u) != 0u) {
      return vec3f(f32((packed >> 16u) & 255u), f32((packed >> 8u) & 255u), f32(packed & 255u)) / 255.0;
    }
  }
  return LIT_NET;
}`,Vu=`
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
${sn}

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

${Ro(10)}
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
`,ex={compare:"always",passOp:"keep"},rn=Object.freeze({shapeMask:{face:{compare:"always",passOp:"replace",depthFailOp:"keep"},read:255,write:128,reference:128,color:!1,depth:!1,depthTest:!0},fan:{face:{compare:"always",passOp:"invert",depthFailOp:"keep"},read:255,write:64,reference:0,color:!1,depth:!1,depthTest:!0},coverSubtract:{face:{compare:"not-equal",passOp:"replace",failOp:"keep"},read:64,write:192,reference:128,color:!1,depth:!1},shapeAdd:{face:{compare:"greater",passOp:"replace"},read:160,write:33,reference:32,color:!0,depth:!0},coverMark:{face:{compare:"equal",passOp:"replace",failOp:"keep"},read:192,write:1,reference:65,color:!1,depth:!1,depthTest:!0},coverAdd:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:224,write:96,reference:64,color:!0,depth:!0},coverClear:{face:{compare:"always",passOp:"zero"},read:255,write:64,reference:0,color:!1,depth:!1},shapeLay:{face:{compare:"greater",passOp:"replace"},read:160,write:32,reference:32,color:!1,depth:!1,depthTest:!0},coverLay:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:224,write:96,reference:64,color:!1,depth:!1,depthTest:!0},shapeBlend:{face:{compare:"greater",passOp:"replace"},read:160,write:32,reference:32,color:!0,depth:!0},coverBlend:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:224,write:96,reference:64,color:!0,depth:!0},tintCovered:{face:{compare:"equal",passOp:"keep"},read:33,write:0,reference:33,color:!0,depth:!0},tintPlain:{face:{compare:"equal",passOp:"keep"},read:33,write:0,reference:32,color:!0,depth:!0},footShape:{face:{compare:"always",passOp:"replace"},read:0,write:2,reference:2,color:!1,depth:!1},footCover:{face:{compare:"equal",passOp:"replace",failOp:"keep"},read:64,write:2,reference:66,color:!1,depth:!1},tintHigh:{face:{compare:"equal",passOp:"replace"},read:34,write:4,reference:38,color:!0,depth:!0},tintHighCopper:{face:{compare:"equal",passOp:"invert"},read:39,write:4,reference:33,color:!0,depth:!0},tintLow:{face:{compare:"equal",passOp:"replace"},read:34,write:4,reference:36,color:!0,depth:!0},clearLay:{face:{compare:"always",passOp:"zero"},read:0,write:224,reference:0,color:!1,depth:!1},shapeOnFoot:{face:{compare:"equal",passOp:"invert"},read:166,write:32,reference:6,color:!0,depth:!0},shapeOffFoot:{face:{compare:"equal",passOp:"invert"},read:166,write:32,reference:4,color:!0,depth:!0},coverOnFoot:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:230,write:96,reference:70,color:!0,depth:!0},coverOffFoot:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:230,write:96,reference:68,color:!0,depth:!0},clearFoot:{face:{compare:"always",passOp:"zero"},read:0,write:6,reference:0,color:!1,depth:!1},coat:{face:{compare:"equal",passOp:"replace",failOp:"keep",depthFailOp:"keep"},read:2,write:4,reference:4,color:!0,depth:!0},solid:{face:ex,read:0,write:0,reference:0,color:!0,depth:!0},clear:{face:{compare:"always",passOp:"zero"},read:255,write:224,reference:0,color:!1,depth:!1}});var an=64,No=128,Hu=48,tx=.51,Co=6,qu=`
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
${sn}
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
${Ro(7)}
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
  return vec4f(view.color.rgb * shade, ${tx});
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
`,Wu=`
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
`;var Xu=`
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
${Ro(3)}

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
`;var $u=32,on=.6,sx=`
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
const PING: f32 = ${on.toFixed(3)};
${sn}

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
`,nn=class{constructor(e){this.renderer=e,this.device=e.device,this.width=0,this.height=0,this.targets=null,this.uniform=this.device.createBuffer({label:"highlight",size:$u,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});let s=this.device.createShaderModule({label:"highlight",code:sx});this.layout=this.device.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"uint"}},{binding:2,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}}]}),this.noNets=this.device.createBuffer({label:"highlight-no-nets",size:16,usage:GPUBufferUsage.STORAGE}),this.pipeline=this.device.createRenderPipeline({label:"highlight",layout:this.device.createPipelineLayout({bindGroupLayouts:[this.layout]}),vertex:{module:s,entryPoint:"vs"},fragment:{module:s,entryPoint:"fs",targets:[{format:e.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"zero",dstFactor:"one",operation:"add"}}}]},primitive:{topology:"triangle-list"}})}ensure(e,s){if(this.targets&&this.width===e&&this.height===s)return this.targets;this.destroyTargets();let r=this.device.createTexture({label:"highlight-ids",size:[e,s],format:"rg32uint",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),a=this.device.createTexture({label:"highlight-depth",size:[e,s],format:this.renderer.depthFormat,usage:GPUTextureUsage.RENDER_ATTACHMENT});return this.width=e,this.height=s,this.targets={ids:r,depth:a,bindGroups:new Map,idsView:r.createView(),depthView:a.createView()},this.targets}bindGroup(e,s){let r=this.targets,a=e||this.noNets,n=r.bindGroups.get(a);if(n?.netMask!==s){let i=this.device.createBindGroup({layout:this.layout,entries:[{binding:0,resource:{buffer:this.uniform}},{binding:1,resource:r.idsView},{binding:2,resource:{buffer:a}},{binding:3,resource:{buffer:s}}]});n={netMask:s,group:i},r.bindGroups.set(a,n)}return n.group}write({width:e,height:s,ping:r,scale:a,feature:n}){let i=new ArrayBuffer($u),o=new Float32Array(i),c=new Uint32Array(i);o.set([e,s,1/e,1/s,r,a],0),c[6]=n>>>0,this.device.queue.writeBuffer(this.uniform,0,i)}gpuMemoryBytes(){return this.targets?this.width*this.height*(8+(this.renderer.stencil?8:4)):0}destroyTargets(){this.targets&&(this.targets.ids.destroy(),this.targets.depth.destroy(),this.targets=null)}dispose(){this.destroyTargets(),this.uniform.destroy(),this.noNets.destroy()}};var Fo=Object.freeze([.35,-.5,.8,0]);function ax(t){let[e,s,r]=Fo,a=[0,1,2].map(i=>t[i*4]*e+t[i*4+1]*s+t[i*4+2]*r),n=Math.hypot(...a)||1;return[...a.map(i=>i/n),0]}var Lo=20,yt=256,Bo=112,ws="rg32uint",Ls=yt/4,nx=256,Oo={compare:"always",passOp:"zero"},ix={compare:"always",passOp:"replace"},ox={compare:"not-equal",passOp:"keep"},cx={compare:"equal",passOp:"keep"},Zu="fn dequant(p: vec3f) -> vec3f { return draw.quantMin.xyz + p * draw.quantSize.xyz; }",ef=32,tf=`  let plating = input.dimensions.w - input.dimensions.z;
  let rim = select(1.0, ${(1/Math.cos(Math.PI/ef)).toFixed(6)}, input.radiusMix > 1.5);
  let radius = mix(max(input.dimensions.z - plating, input.dimensions.z * 0.5), input.dimensions.z, min(input.radiusMix, 1.0)) * rim;
  let turn = vec2f(cos(input.shape.y), sin(input.shape.y));
  let local = vec2f(input.unit.x * radius + select(-input.shape.x, input.shape.x, input.unit.x >= 0.0), input.unit.y * radius);
  let planar = vec2f(local.x * turn.x - local.y * turn.y, local.x * turn.y + local.y * turn.x);
  let turnedNormal = vec3f(input.normal.x * turn.x - input.normal.y * turn.y, input.normal.x * turn.y + input.normal.y * turn.x, input.normal.z);
`,un=`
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
${Zu}
@group(0) @binding(3) var<storage, read> hiddenMask: array<u32>;
@group(0) @binding(4) var<storage, read> netMask: array<u32>;
${Eo}
${hr}
// Set on the pipeline that draws the solder mask over copper.
override COVERED: bool = false;

${Ee("decl")}struct VertexInput {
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
${Ee("vs-out")}  @location(3) world: vec3f,
};
@vertex fn vs(input: VertexInput) -> VertexOutput {
  var output: VertexOutput;
  output.world = dequant(input.position) + draw.offset.xyz;
  output.position = globals.viewProjection * vec4f(output.world, 1.0);
  output.normal = normalize(input.normal);
  output.netId = input.netId;
  output.objectId = input.objectId;
${Ee("vs-end")}  return output;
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
${Ee("fs-begin")}  let kind = u32(draw.flags.x);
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
${Ee("fs-return")}  return vec4f(aces(lit), alpha);
}
`,lx=Ge(un),fn=`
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
${Zu}
@group(0) @binding(3) var<storage, read> hiddenMask: array<u32>;
@group(0) @binding(4) var<storage, read> netMask: array<u32>;
${Eo}
${hr}
${Ee("decl")}struct Input {
  @location(0) position: vec3f,
  @location(1) normal: vec3f,
  @location(2) netId: u32,
  @location(3) objectId: u32,
};
struct Output {
  @builtin(position) position: vec4f,
  @location(2) @interpolate(flat) netId: u32,
${Ee("vs-out")}  @location(0) @interpolate(flat) objectId: u32,
};
@vertex fn vs(input: Input) -> Output {
  var output: Output;
  output.position = globals.viewProjection * vec4f(dequant(input.position) + draw.offset.xyz, 1.0);
  output.objectId = input.objectId;
  output.netId = input.netId;
${Ee("vs-end")}  return output;
}
@fragment fn fs(input: Output) -> @location(0) vec2u {
${Ee("fs-begin")}  if (u32(draw.flags.x) == 2u && featureHidden(input.objectId)) { discard; }
  // Isolated (flags.z), unlit copper is not drawn, so it is not there to pick (SB2-31e).
  let lit = netEmphasized(input.netId) || (globals.activeNet != 0u && input.netId == globals.activeNet);
  if (u32(draw.flags.x) == 1u && draw.flags.z > 0.5 && !lit) { discard; }
${Ee("fs-return")}  return vec2u(1u, input.objectId);
}
`,dx=Ge(fn),Do=`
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
${hr}
${Ee("decl")}${tn}
struct Output {
  @builtin(position) position: vec4f,
  @location(0) normal: vec3f,
  @location(1) @interpolate(flat) netId: u32,
  @location(2) @interpolate(flat) objectId: u32,
${Ee("vs-out")}  @location(3) @interpolate(flat) visible: u32,
};
@vertex fn vs(input: Input) -> Output {
${tf}  let z0 = input.span.x + layerOffsets[input.ids.z];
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
${Ee("vs-end")}  return output;
}
@fragment fn fs(input: Output) -> @location(0) vec4f {
${Ee("fs-begin")}  if (input.visible == 0u) { discard; }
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
${Ee("fs-return")}  return vec4f(lit, 1.0);
}
`,ux=Ge(Do),Uo=`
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
${hr}
${Ee("decl")}${tn}
struct Output {
  @builtin(position) position: vec4f,
  @location(3) @interpolate(flat) netId: u32,
  @location(0) @interpolate(flat) objectId: u32,
${Ee("vs-out")}  @location(1) @interpolate(flat) visible: u32,
};
@vertex fn vs(input: Input) -> Output {
${tf}  let world = vec3f(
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
${Ee("vs-end")}  return output;
}
@fragment fn fs(input: Output) -> @location(0) vec2u {
${Ee("fs-begin")}  if (input.visible == 0u) { discard; }
  let lit = netEmphasized(input.netId) || (globals.activeNet != 0u && input.netId == globals.activeNet);
  if (draw.flags.z > 0.5 && !lit) { discard; }
${Ee("fs-return")}  return vec2u(1u, input.objectId);
}
`,fx=Ge(Uo);function xs(t,e){return e.reduce((s,[r,a])=>{if(s.split(r).length!==2)throw new Error(`Shader variant anchor not found once: ${r.slice(0,60)}`);return s.replace(r,()=>a)},t)}var zo=[`  padding0: u32,
  padding1: u32,`,`  selectedOccurrence: u32,
  occurrenceBase: u32,`],hn=[["  padding2: u32,","  emphasisStride: u32,"],["fn netEmphasized(id: u32) -> bool {",`${rd}fn netEmphasized(id: u32) -> bool {`]],sf="  let lit = netEmphasized(input.netId) || (globals.activeNet != 0u && input.netId == globals.activeNet);",rf=`  let lit = emphasisOf(input.occurrence, input.netId) != 0u
    || (input.occurrence == globals.selectedOccurrence && globals.activeNet != 0u && input.netId == globals.activeNet);`,Go=xs(un,[zo,[`  @location(3) world: vec3f,
};`,`  @location(3) world: vec3f,
  @location(4) @interpolate(flat) occurrence: u32,
  // Mask and silkscreen opacity of this occurrence's own stackup separation (SB2-31f).
  @location(5) @interpolate(flat) fade: f32,
};`],[`@vertex fn vs(input: VertexInput) -> VertexOutput {
  var output: VertexOutput;
  output.world = dequant(input.position) + draw.offset.xyz;
  output.position = globals.viewProjection * vec4f(output.world, 1.0);
  output.normal = normalize(input.normal);`,`${wr}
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
  let selectedComponent = here && component && globals.selectedFeature != 0u && input.objectId == globals.selectedFeature;`],...hn,["      base = vec3f(0.08, 1.0, 0.2) * pulse;","      base = emphasisColor(mark, vec3f(0.08, 1.0, 0.2)) * pulse;"],["  var alpha = draw.flags.y;","  var alpha = draw.flags.y * input.fade;"]]),af=Ge(Go),Ko=xs(fn,[zo,[`  @location(0) @interpolate(flat) objectId: u32,
};`,`  @location(0) @interpolate(flat) objectId: u32,
  @location(1) @interpolate(flat) occurrence: u32,
};`],[`@vertex fn vs(input: Input) -> Output {
  var output: Output;
  output.position = globals.viewProjection * vec4f(dequant(input.position) + draw.offset.xyz, 1.0);`,`${wr}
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
  }`],[`${Ee("fs-return")}  return vec2u(1u, input.objectId);`,`  let kind = u32(draw.flags.x);
${Ee("fs-return")}  return vec2u(input.occurrence, select(input.objectId, 0u, kind == 0u));`],...hn,[sf,rf]]),nf=Ge(Ko),hx=`struct Placement { r0: vec4f, r1: vec4f, r2: vec4f, ids: vec4u };
@group(0) @binding(8) var<storage, read> placements: array<Placement>;
fn place(p: Placement, v: vec3f) -> vec3f {
  return vec3f(dot(p.r0.xyz, v) + p.r0.w, dot(p.r1.xyz, v) + p.r1.w, dot(p.r2.xyz, v) + p.r2.w);
}
fn turn(p: Placement, n: vec3f) -> vec3f {
  return vec3f(dot(p.r0.xyz, n), dot(p.r1.xyz, n), dot(p.r2.xyz, n));
}`,Yu="@group(0) @binding(1) var<uniform> draw: Draw;",pn=[Yu,`${Yu}
${hx}`],bn=["  output.objectId = input.objectId;","  output.objectId = select(placement.ids.x, input.objectId, input.objectId != 0u);"],of=["  let index = listedOccurrence(u32(draw.material.w + 0.5), instance);",`  let placement = placements[draw.placement.x + instance % draw.placement.y];
  let index = listedOccurrence(u32(draw.material.w + 0.5), instance / draw.placement.y);`],cf=xs(un,[pn,[`@vertex fn vs(input: VertexInput) -> VertexOutput {
  var output: VertexOutput;
  output.world = dequant(input.position) + draw.offset.xyz;`,`@vertex fn vs(input: VertexInput, @builtin(instance_index) instance: u32) -> VertexOutput {
  let placement = placements[draw.placement.x + instance];
  var output: VertexOutput;
  output.world = place(placement, dequant(input.position)) + draw.offset.xyz;`],["  output.normal = normalize(input.normal);","  output.normal = normalize(turn(placement, input.normal));"],bn]),lf=xs(Go,[pn,of,["occurrence.model * vec4f(dequant(input.position) + draw.offset.xyz + lift, 1.0)","occurrence.model * vec4f(place(placement, dequant(input.position)) + draw.offset.xyz + lift, 1.0)"],["(occurrence.normal * vec4f(input.normal, 0.0))","(occurrence.normal * vec4f(turn(placement, input.normal), 0.0))"],bn]),df=xs(fn,[pn,[`@vertex fn vs(input: Input) -> Output {
  var output: Output;
  output.position = globals.viewProjection * vec4f(dequant(input.position) + draw.offset.xyz, 1.0);`,`@vertex fn vs(input: Input, @builtin(instance_index) instance: u32) -> Output {
  let placement = placements[draw.placement.x + instance];
  var output: Output;
  output.position = globals.viewProjection * vec4f(place(placement, dequant(input.position)) + draw.offset.xyz, 1.0);`],bn]),uf=xs(Ko,[pn,of,["occurrence.model * vec4f(dequant(input.position) + draw.offset.xyz + lift, 1.0)","occurrence.model * vec4f(place(placement, dequant(input.position)) + draw.offset.xyz + lift, 1.0)"],bn]),ff=Ge(cf),hf=Ge(lf),pf=Ge(df),bf=Ge(uf),Po=64,px=6,bx=`${Uu}
${wr}
struct Input {
  @location(0) unit: vec3f,
  @location(1) normal: vec3f,
  @location(2) radiusMix: f32,
};`;function gf(t,e,s=[]){return xs(t,[zo,[`@group(0) @binding(2) var<storage, read> layerOffsets: array<f32>;
`,""],[tn,bx],["@vertex fn vs(input: Input) -> Output {",`struct Record {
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
  output.occurrence = index + 1u + globals.occurrenceBase;`],...s])}var mf=gf(Do,`  output.position = globals.viewProjection * vec4f(world, 1.0);
  output.normal = turnedNormal;`,[[`  let z0 = input.span.x + layerOffsets[input.ids.z];
  let z1 = input.span.y + layerOffsets[input.ids.w];`,`  let z0 = input.span.x + layerOffsets[input.ids.z] * spread;
  let z1 = input.span.y + layerOffsets[input.ids.w] * spread;`],[`  output.normal = turnedNormal;
  output.netId`,`  output.normal = (occurrence.normal * vec4f(turnedNormal, 0.0)).xyz;
  output.netId`],[`  @location(3) @interpolate(flat) visible: u32,
};`,`  @location(3) @interpolate(flat) visible: u32,
  @location(4) @interpolate(flat) occurrence: u32,
};`],["  let selected = netEmphasized(input.netId) || (globals.activeNet != 0u && input.netId == globals.activeNet);",`  let mark = emphasisOf(input.occurrence, input.netId);
  let selected = mark != 0u
    || (input.occurrence == globals.selectedOccurrence && globals.activeNet != 0u && input.netId == globals.activeNet);`],...hn,["      base = vec3f(0.1, 1.0, 0.22) * (","      base = emphasisColor(mark, vec3f(0.1, 1.0, 0.22)) * ("]]),yf=gf(Uo,`  output.position = globals.viewProjection * vec4f(world, 1.0);
  output.objectId`,[["mix(input.span.x + layerOffsets[input.ids.z], input.span.y + layerOffsets[input.ids.w], input.unit.z)","mix(input.span.x + layerOffsets[input.ids.z] * spread, input.span.y + layerOffsets[input.ids.w] * spread, input.unit.z)"],[`  @location(1) @interpolate(flat) visible: u32,
};`,`  @location(1) @interpolate(flat) visible: u32,
  @location(2) @interpolate(flat) occurrence: u32,
};`],["  return vec2u(1u, input.objectId);","  return vec2u(input.occurrence, input.objectId);"],...hn,[sf,rf]]),vf=Ge(mf),wf=Ge(yf),xf=`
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
${wr}
${Ee("decl")}struct Input {
  @location(0) corner: vec3f,
  @location(1) normal: vec3f,
};
struct Output {
  @builtin(position) position: vec4f,
  @location(0) normal: vec3f,
${Ee("vs-out")}  @location(1) @interpolate(flat) occurrence: u32,
};
@vertex fn vs(input: Input, @builtin(instance_index) instance: u32) -> Output {
  let index = listedOccurrence(LIST_BOX, instance);
  let occurrence = occurrences[index];
  let local = draw.offset.xyz + input.corner * draw.material.xyz;
  var output: Output;
  output.position = globals.viewProjection * vec4f((occurrence.model * vec4f(local, 1.0)).xyz, 1.0);
  output.normal = (occurrence.normal * vec4f(input.normal, 0.0)).xyz;
  output.occurrence = index + 1u + globals.occurrenceBase;
${Ee("vs-end")}  return output;
}
`,Mf=`${xf}
@fragment fn fs(input: Output) -> @location(0) vec4f {
${Ee("fs-begin")}  let light = normalize(globals.lightDirection.xyz);
${Ee("fs-return")}  return vec4f(draw.color.rgb * (0.45 + max(dot(normalize(input.normal), light), 0.0) * 0.55), 1.0);
}
`,kf=Ge(Mf),Sf=`${xf}
@fragment fn fs(input: Output) -> @location(0) vec2u {
${Ee("fs-begin")}${Ee("fs-return")}  return vec2u(input.occurrence, 0u);
}
`,Ef=Ge(Sf),Vo=`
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
`,Ju=[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:"float32x3"},{shaderLocation:1,offset:12,format:"float32x3"}]}],EI=Object.freeze({main:af,pick:nf,barrel:vf,barrelPick:wf,box:kf,boxPick:Ef,cull:Vo,component:ff,componentInstanced:hf,componentPick:pf,componentPickInstanced:bf}),Af=Object.freeze({main:{output:"color",single:un,instanced:Go,world:["output.world","output.world"]},pick:{output:"pick",single:fn,instanced:Ko,world:["(dequant(input.position) + draw.offset.xyz)","world"]},barrel:{output:"color",single:Do,instanced:mf,world:["world","(occurrence.model * vec4f(world, 1.0)).xyz"]},barrelPick:{output:"pick",single:Uo,instanced:yf,world:["world","(occurrence.model * vec4f(world, 1.0)).xyz"]},component:{output:"color",single:cf,instanced:lf,world:["output.world","output.world"]},componentPick:{output:"pick",single:df,instanced:uf,world:["(place(placement, dequant(input.position)) + draw.offset.xyz)","world"]},box:{output:"color",single:null,instanced:Mf,world:[null,"(occurrence.model * vec4f(local, 1.0)).xyz"]},boxPick:{output:"pick",single:null,instanced:Sf,world:[null,"(occurrence.model * vec4f(local, 1.0)).xyz"]}}),AI=Object.freeze(Object.keys(Af));function cn(t,e,s=[]){let r=Af[t],a=r?.[e?"instanced":"single"];if(!a)throw new Error(`No ${e?"instanced":"one-board"} ${t} shader`);return Ou(a,s,{family:t,instanced:e,output:r.output,world:r.world[e?1:0]})}var TI=Object.freeze({main:lx,pick:dx,barrel:ux,barrelPick:fx,mainInstanced:af,pickInstanced:nf,barrelInstanced:vf,barrelPickInstanced:wf,component:ff,componentInstanced:hf,componentPick:pf,componentPickInstanced:bf,box:kf,boxPick:Ef,cull:Vo}),gx=new Float32Array(256),cs=class t{static async create(e,{sampleCount:s=4}={}){if(!navigator.gpu)throw new Error("WebGPU is unavailable in this browser");let r=await navigator.gpu.requestAdapter({powerPreference:"high-performance"});if(!r)throw new Error("No WebGPU adapter is available");let a=r.features.has("depth32float-stencil8"),n=await r.requestDevice(a?{requiredFeatures:["depth32float-stencil8"]}:void 0);return new t(e,n,{stencil:a,sampleCount:s})}constructor(e,s,{shareFrom:r=null,stencil:a=!1,sampleCount:n=1}={}){if(this.canvas=e,this.device=s,this.shareFrom=r,this.stencil=r?r.stencil:!!a,this.sampleCount=r?r.sampleCount:n===4?4:1,this.activeSampleCount=this.sampleCount,this.disposed=!1,this._interactivePrewarmed=!1,this.depthFormat=this.stencil?"depth32float-stencil8":"depth32float",this.version=0,this.barrelColor=[.55,.35,.16,.78],this.alwaysInstanced=!!r,this.occurrenceBase=0,r?(this.context=r.context,this.format=r.format):(s.addEventListener("uncapturederror",i=>{console.error(`Uncaptured WebGPU error: ${i.error?.message||i.error}`)}),s.lost.then(i=>{i.reason!=="destroyed"&&console.error(`WebGPU device lost: ${i.reason}`,i.message)}),this.context=e.getContext("webgpu"),this.format=navigator.gpu.getPreferredCanvasFormat(),this.context.configure({device:s,format:this.format,alphaMode:"opaque"})),this.entries=[],this.barrels=null,this.drawSlotCapacity=nx,this.drawSlotBuffer=this.createDrawSlotBuffer(this.drawSlotCapacity),this.drawStaging=new Float32Array(this.drawSlotCapacity*Ls),this.drawStagingU32=new Uint32Array(this.drawStaging.buffer),this.freeDrawSlots=[],this.nextDrawSlot=0,this.lastLayerOffsets=new Float32Array(256),this.layerOffsetsUploaded=!1,this.layerOffsetsVersion=0,this.drawStateCache=null,this.globalBuffer=s.createBuffer({size:Bo,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.analyticGlobalBuffer=r?s.createBuffer({label:"analytic-globals",size:Bo,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}):null,this.layerOffsetBuffer=s.createBuffer({size:1024,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.occurrenceMatrices=[[...nt]],this.occurrenceKeys=["0"],this.occurrenceHiddenLayers=[[]],this.occurrenceExplode=[null],this.identityOnly=!0,this.occurrenceCapacity=1,this.occurrenceBuffer=this.createOccurrenceBuffer(this.occurrenceCapacity),this.device.queue.writeBuffer(this.occurrenceBuffer,0,Wa(this.occurrenceMatrices)),this.barrelRecordBuffer=s.createBuffer({label:"barrel-records",size:_o,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.placementBuffer=s.createBuffer({label:"component-placements",size:Po,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.componentPipelineSets=new Map,this.instancedPipelines=null,this.shaderFeatures=[],this.shaderFeatureKey="",this.featurePipelineSets=new Map,this.pipelineSetKinds=new WeakMap,this.listBuffer=this.createListBuffer(this.occurrenceCapacity),this.slotCapacity=0,this.slotArgs=new Uint32Array(0),this.slotClasses=new Uint32Array(0),this.freeSlots=[],this.nextSlot=2,this.argsBuffer=null,this.classesBuffer=null,this.growSlots(256),this.setSlot(0,0,4),this.setSlot(1,0,4),this.cull=null,this.box=null,this.boardBounds=null,this.selectedOccurrence=-1,this.lodOverride=null,this.lodThresholds={...os},this.innerCopperAtFull=!0,this.innerCopperMode="all",this.cullCounts={full:0,board:0,body:0,box:0,culled:0},this.frameStats={triangles:0,draws:0},this.boxColor=[.24,.36,.28,1],r)for(let i of["bindGroupLayout","pipelineLayout","vertexBuffers","pipeline","pickPipeline","barrelPipeline","barrelPickPipeline","singlePipelines"])this[i]=r[i];else this.createSinglePipelines();this.depth=null,this.depthView=null,this.colorTarget=null,this.colorTargetView=null,this.pickDepth=null,this.pickDepthView=null,this.pickTexture=null,this.pickTextureView=null,this.insetColor=null,this.pickSerial=Promise.resolve(),this.bundleCache=new Map,this.globalScratch=new ArrayBuffer(Bo),this.globalScratchF32=new Float32Array(this.globalScratch),this.globalScratchView=new DataView(this.globalScratch),this.barrelDrawScratch=new Float32Array(yt/4),this.nextEntryId=1,this.hiddenFeatureIds=new Set,this.showPlaceholders=!0,this.hiddenBoardLayers=new Set,this.featureMaskCapacity=Za,this.featureMaskBuffer=this.createFeatureMaskBuffer(this.featureMaskCapacity),this.uploadFeatureMask(),this.emphasizedNetIds=new Set,this.occurrenceEmphasis=null,this.emphasisStride=0,this.dimCopper=!1,this.netMaskCapacity=fr,this.netMaskBuffer=this.createNetMaskBuffer(this.netMaskCapacity),this.uploadNetMask(),r&&this.setOccurrences([])}createSinglePipelines(){let e=this.device;this.bindGroupLayout=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:4,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:5,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:6,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:7,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:8,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}]});let s=e.createPipelineLayout({bindGroupLayouts:[this.bindGroupLayout]});this.pipelineLayout=s;let r=this.vertexBuffers=[{arrayStride:Lo,attributes:[{shaderLocation:0,offset:0,format:"unorm16x4"},{shaderLocation:1,offset:8,format:"snorm8x4"},{shaderLocation:2,offset:12,format:"uint32"},{shaderLocation:3,offset:16,format:"uint32"}]}];this.singlePipelines=this.makePipelineSet(!1,[]),this.pipeline=this.singlePipelines.main,this.pickPipeline=this.singlePipelines.pick,this.barrelPipeline=this.singlePipelines.barrel,this.barrelPickPipeline=this.singlePipelines.barrelPick}makeMainPipelines(e,s){let r=this.pipelineLayout,a=this.vertexBuffers,n=(c,l)=>this.makePipeline(r,e,this.format,a,`${c}${s}`,l),i=n("main",{stencil:Oo,blend:!1}),o=n("main-blend");return{main:i,mark:this.stencil?n("main-mark",{stencil:ix,blend:!1}):i,blend:o,translucent:n("main-translucent",{depthWrite:!1,cullMode:"back"}),mask:this.stencil?n("mask",{stencil:ox}):o,maskCovered:this.stencil?n("mask-covered",{stencil:cx,constants:{COVERED:1}}):null}}createOccurrenceBuffer(e){return this.device.createBuffer({label:"occurrences",size:e*160,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}createListBuffer(e){return this.device.createBuffer({label:"visible-occurrences",size:e*4*Uint32Array.BYTES_PER_ELEMENT,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}growSlots(e){let s=new Uint32Array(e*5);s.set(this.slotArgs);let r=new Uint32Array(e).fill(4);r.set(this.slotClasses),this.slotArgs=s,this.slotClasses=r,this.slotCapacity=e,this.argsBuffer?.destroy?.(),this.classesBuffer?.destroy?.(),this.argsBuffer=this.device.createBuffer({label:"indirect-args",size:s.byteLength,usage:GPUBufferUsage.INDIRECT|GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.classesBuffer=this.device.createBuffer({label:"draw-classes",size:r.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.device.queue.writeBuffer(this.argsBuffer,0,s),this.device.queue.writeBuffer(this.classesBuffer,0,r),this.cull&&(this.cull.bindGroup=this.makeCullBindGroup()),this.bundleCache?.clear()}setSlot(e,s,r){this.slotArgs.fill(0,e*5,e*5+5),this.slotArgs[e*5]=s,this.slotClasses[e]=r,this.device.queue.writeBuffer(this.argsBuffer,e*20,this.slotArgs,e*5,5),this.device.queue.writeBuffer(this.classesBuffer,e*4,this.slotClasses,e,1)}allocSlot(e,s){let r=this.freeSlots.length?this.freeSlots.pop():this.nextSlot++;return r>=this.slotCapacity&&this.growSlots(this.slotCapacity*2),this.setSlot(r,e,s),r}get occurrenceCount(){return this.occurrenceMatrices.length}setOccurrences(e){let{matrices:s,keys:r,hiddenLayers:a,explode:n}=Ru(e??[nt]),i=Nu(this,s,r,a,n);if(i!=="none"){if(this.occurrenceMatrices=s,this.occurrenceKeys=r,this.occurrenceHiddenLayers=a,this.occurrenceExplode=n,this.identityOnly=!this.alwaysInstanced&&s.length===1&&Xa(s[0]),this.identityOnly||this.ensureInstancedPipelines(),s.length>this.occurrenceCapacity&&(this.occurrenceBuffer?.destroy?.(),this.listBuffer?.destroy?.(),this.occurrenceCapacity=Math.max(s.length,this.occurrenceCapacity*2),this.occurrenceBuffer=this.createOccurrenceBuffer(this.occurrenceCapacity),this.listBuffer=this.createListBuffer(this.occurrenceCapacity),this.cull&&(this.cull.lods.destroy(),this.cull.lods=this.createLodBuffer(this.occurrenceCapacity)),this.rebindAll()),s.length&&this.device.queue.writeBuffer(this.occurrenceBuffer,0,Wa(s,a,n)),i==="moved"){this.invalidate();return}this.cull&&this.device.queue.writeBuffer(this.cull.lods,0,new Uint32Array(this.occurrenceCapacity).fill(xo)),this.selectedOccurrence>=s.length&&(this.selectedOccurrence=-1),this.bundleCache.clear(),this.invalidate()}}setOccurrenceHiddenLayers(e){this.occurrenceHiddenLayers=this.occurrenceMatrices.map((s,r)=>[...e?.[r]||[]].map(Number)),this.writeOccurrenceRecords()}setOccurrenceExplode(e){this.occurrenceExplode=this.occurrenceMatrices.map((s,r)=>e?.[r]?[...e[r]].map(Number):null),this.writeOccurrenceRecords()}writeOccurrenceRecords(){this.occurrenceMatrices.length&&this.device.queue.writeBuffer(this.occurrenceBuffer,0,Wa(this.occurrenceMatrices,this.occurrenceHiddenLayers,this.occurrenceExplode)),this.invalidate()}setInnerCopperMode(e){this.setInnerCopperAtFull(!1),this.innerCopperMode!==e&&(this.innerCopperMode=e,this.invalidate())}setInnerCopperAtFull(e){if(this.innerCopperAtFull!==e){this.innerCopperAtFull=e;for(let s of this.entries)s.innerCopper&&(s.drawClass=Qu(s,e),this.setSlot(s.slot,s.indexCount,s.drawClass));this.invalidate()}}setBoardBounds(e){this.boardBounds=e?[...e]:null,this.invalidate()}setLodThresholds(e){this.lodThresholds=Ja({...this.lodThresholds,...e}),this.invalidate()}setAnalytic(e){this.analytic&&this.analytic!==e&&this.analytic.destroy(),this.analytic=e||null,this.bundleCache.clear(),this.invalidate()}analyticView(e){if(!this.alwaysInstanced||this.occurrenceMatrices.length!==1)return e;let s=this.occurrenceMatrices[0];return Xa(s)?e:Ft(e,s)}setLodOverride(e){this.lodOverride=e==null?null:Number(e),this.invalidate()}createLodBuffer(e){return this.device.createBuffer({label:"occurrence-lods",size:e*Uint32Array.BYTES_PER_ELEMENT,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}createCull(){let e=this.device,s=this.shareFrom?.cull,r=i=>({visibility:GPUShaderStage.COMPUTE,buffer:{type:i}}),a=s?.layout||e.createBindGroupLayout({label:"cull",entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:"uniform"}},{binding:1,...r("read-only-storage")},{binding:2,...r("storage")},{binding:3,...r("storage")},{binding:4,...r("storage")},{binding:5,...r("storage")},{binding:6,...r("read-only-storage")}]}),n=s&&{layout:a,classify:s.classify,writeArgs:s.writeArgs};if(!n){let i=this.createShaderModule(Vo,"cull"),o=e.createPipelineLayout({bindGroupLayouts:[a]});n={layout:a,classify:e.createComputePipeline({layout:o,compute:{module:i,entryPoint:"classify"}}),writeArgs:e.createComputePipeline({layout:o,compute:{module:i,entryPoint:"writeArgs"}})}}this.cull={...n,uniform:e.createBuffer({label:"cull-params",size:192,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),lods:this.createLodBuffer(this.occurrenceCapacity),counters:e.createBuffer({label:"cull-counters",size:16,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST}),readback:e.createBuffer({label:"cull-readback",size:16,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),scratch:new ArrayBuffer(192),reading:!1,readAt:0,bindGroup:null},e.queue.writeBuffer(this.cull.lods,0,new Uint32Array(this.occurrenceCapacity).fill(xo)),this.cull.bindGroup=this.makeCullBindGroup()}makeCullBindGroup(){return this.device.createBindGroup({layout:this.cull.layout,entries:[{binding:0,resource:{buffer:this.cull.uniform}},{binding:1,resource:{buffer:this.occurrenceBuffer}},{binding:2,resource:{buffer:this.cull.lods}},{binding:3,resource:{buffer:this.listBuffer}},{binding:4,resource:{buffer:this.cull.counters}},{binding:5,resource:{buffer:this.argsBuffer}},{binding:6,resource:{buffer:this.classesBuffer}}]})}createBox(){let e=[[[1,0,0],[[1,0,0],[1,1,0],[1,1,1],[1,0,1]]],[[-1,0,0],[[0,0,0],[0,0,1],[0,1,1],[0,1,0]]],[[0,1,0],[[0,1,0],[0,1,1],[1,1,1],[1,1,0]]],[[0,-1,0],[[0,0,0],[1,0,0],[1,0,1],[0,0,1]]],[[0,0,1],[[0,0,1],[1,0,1],[1,1,1],[0,1,1]]],[[0,0,-1],[[0,0,0],[0,1,0],[1,1,0],[1,0,0]]]],s=[],r=[];e.forEach(([l,d],f)=>{for(let y of d)s.push(...y,...l);let p=f*4;r.push(p,p+1,p+2,p,p+2,p+3)});let a=new Float32Array(s),n=new Uint16Array(r),i=this.device.createBuffer({label:"box-vertices",size:a.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),o=this.device.createBuffer({label:"box-indices",size:n.byteLength,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST});this.device.queue.writeBuffer(i,0,a),this.device.queue.writeBuffer(o,0,n);let c=this.device.createBuffer({size:yt,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});this.box={vertexBuffer:i,indexBuffer:o,indexCount:n.length,drawBuffer:c,bindGroup:this.makeBindGroup(c),scratch:new Float32Array(yt/4)},this.setSlot(1,n.length,3)}writeBoxDraw(){let e=this.box.scratch,[s,r,a,n,i,o]=this.boardBounds;e.fill(0),e.set(this.boxColor,0),e.set([n-s,i-r,o-a,0],4),e.set([s,r,a,0],8),this.device.queue.writeBuffer(this.box.drawBuffer,0,e)}encodeCull(e,s){let r=this.cull,a=new Float32Array(r.scratch),n=new Uint32Array(r.scratch);a.fill(0),Qa(s.matrix).forEach((u,b)=>a.set(u,b*4));let i=s.lod;i&&a.set([...i.eye,i.orthographic?0:1],24);let o=this.boardBounds||[-1e6,-1e6,-1e6,1e6,1e6,1e6];a.set([o[0],o[1],o[2],0,o[3],o[4],o[5],0],28);let{fullPx:c,boardPx:l,boxPx:d,keep:f}=this.lodThresholds;a.set([i?.pixelScale||0,c,d,f],36);let p=this.lodOverride!=null?this.lodOverride+1:!i||!this.boardBounds?Ya+1:0;n.set([this.occurrenceMatrices.length,this.selectedOccurrence+1,p,this.nextSlot],40),n[44]=this.barrels?.instanceCount||0,a[45]=l,this.device.queue.writeBuffer(r.uniform,0,r.scratch),e.clearBuffer(r.counters);let y=e.beginComputePass({label:"cull"});y.setBindGroup(0,r.bindGroup),y.setPipeline(r.classify),y.dispatchWorkgroups(Math.ceil(this.occurrenceMatrices.length/64)),y.setPipeline(r.writeArgs),y.dispatchWorkgroups(Math.ceil(this.nextSlot/64)),y.end();let g=performance.now();return!r.reading&&g-r.readAt>250?(e.copyBufferToBuffer(r.counters,0,r.readback,0,16),r.readAt=g,!0):!1}readCullCounts(){let e=this.cull;e.reading=!0;let s=this.occurrenceMatrices.length;e.readback.mapAsync(GPUMapMode.READ).then(()=>{let[r,a,n,i]=new Uint32Array(e.readback.getMappedRange().slice(0));e.readback.unmap(),this.cullCounts={full:r,board:a-r,body:n-a,box:i,culled:Math.max(0,s-n-i)}}).catch(()=>{}).finally(()=>{e.reading=!1})}countFor(e){if(this.identityOnly)return e===2?this.barrels?.instanceCount||0:e===3?0:1;let{full:s,board:r,body:a,box:n}=this.cullCounts;return e===5?s+r+a:e===0?s+r:e===1?s:e===2?(s+r)*(this.barrels?.instanceCount||0):n}gpuMemoryBytes(){let e=0;for(let s of this.entries)e+=(s.vertexAllocation?.size||0)+(s.indexAllocation?.size||0);this.shareFrom||(e+=this.arenaSlackBytes());for(let s of[this.barrels?.vertexBuffer,this.barrels?.indexBuffer,this.barrels?.instanceBuffer,this.barrelRecordBuffer,this.occurrenceBuffer,this.listBuffer,this.argsBuffer,this.classesBuffer,this.featureMaskBuffer,this.netMaskBuffer,this.cull?.lods])e+=s?.size||0;return e+=this.analytic?.gpuMemoryBytes()||0,e+=this.meshOverlay?.gpuMemoryBytes()||0,e+=this.canvas.width*this.canvas.height*12,e+=this.highlightPass?.gpuMemoryBytes()||0,e}gpuMemoryBreakdown(){let e={},s=0,r=0;for(let l of this.entries){let d=l.vertexAllocation?.size||0,f=l.indexAllocation?.size||0;s+=d,r+=f;let p=l.kind==="copper"?`copper:${l.layerId??"?"}`:l.boardRole?`${l.kind}:${l.boardRole}`:l.kind||"other";e[p]=(e[p]||0)+d+f}let a=[this.barrels?.vertexBuffer,this.barrels?.indexBuffer,this.barrels?.instanceBuffer,this.barrelRecordBuffer].reduce((l,d)=>l+(d?.size||0),0),n=[this.occurrenceBuffer,this.listBuffer,this.argsBuffer,this.classesBuffer,this.featureMaskBuffer,this.netMaskBuffer,this.cull?.lods].reduce((l,d)=>l+(d?.size||0),0),i=this.shareFrom?null:this.arenaStats(),o=this.analytic?.gpuMemoryBytes()||0,c=this.meshOverlay?.gpuMemoryBytes()||0;return{vertex:s,index:r,geometry:e,barrels:a,occurrences:n,analytic:o,mesh:c,targets:this.canvas.width*this.canvas.height*12,entries:this.entries.length,arena:i}}ensureInstancedPipelines(){if(!this.instancedPipelines){if(this.shareFrom){this.shareFrom.ensureInstancedPipelines(),this.instancedPipelines=this.shareFrom.instancedPipelines,this.createBox(),this.createCull();return}this.instancedPipelines=this.makePipelineSet(!0,[]),this.createBox(),this.createCull()}}makePipelineSet(e,s,r=this.sampleCount){let a=this.activeSampleCount;this.activeSampleCount=r;try{let n=this.pipelineLayout,i=ko(s),o=p=>cn(p,e,s),c=i?`+${i}`:"",l=r!==this.sampleCount?`-s${r}`:"",d=`${e?"-instanced":""}${c}${l}`,f={...this.makeMainPipelines(o("main"),d),pick:this.makePipeline(n,o("pick"),ws,this.vertexBuffers,`pick${d}`),barrel:this.makeBarrelPipeline(n,o("barrel"),this.format,`barrel${d}`,!e),barrelPick:this.makeBarrelPipeline(n,o("barrelPick"),ws,`barrel-pick${d}`,!e)};return e&&(f.box=this.makePipeline(n,o("box"),this.format,Ju,`box${c}${l}`),f.boxPick=this.makePipeline(n,o("boxPick"),ws,Ju,`box-pick${c}${l}`)),this.pipelineSetKinds.set(f,{instanced:e,features:Mr(s),key:i,sampleCount:r}),f}finally{this.activeSampleCount=a}}setShaderFeatures(e=[]){let s=Mr(e),r=ko(s);r!==this.shaderFeatureKey&&(this.shaderFeatures=s,this.shaderFeatureKey=r,this.bundleCache.clear(),this.invalidate())}pipelinesFor(e,s=this.activeSampleCount||this.sampleCount){let r=this.shareFrom||this;if(e&&this.ensureInstancedPipelines(),s===r.sampleCount){if(!this.shaderFeatureKey)return e?r.instancedPipelines:r.singlePipelines;let i=`${e?"instanced":"single"}|${this.shaderFeatureKey}`,o=r.featurePipelineSets.get(i);return o||(o=r.makePipelineSet(e,this.shaderFeatures,s),r.featurePipelineSets.set(i,o)),o}let a=`${e?"instanced":"single"}|${this.shaderFeatureKey}|s${s}`,n=r.featurePipelineSets.get(a);return n||(n=r.makePipelineSet(e,this.shaderFeatures,s),r.featurePipelineSets.set(a,n)),n}drawSet(e=this.activeSampleCount||this.sampleCount){return this.identityOnly?{pipelines:this.pipelinesFor(!1,e),indirect:!1,barrelInstances:this.barrels?.instanceCount||0}:{pipelines:this.pipelinesFor(!0,e),indirect:!0,barrelInstances:0}}drawEntry(e,s,r){e.setBindGroup(0,s.bindGroup);let a=s.vertexAllocation,n=s.indexAllocation;e.setVertexBuffer(0,a.buffer,a.offset,a.size),e.setIndexBuffer(n.buffer,s.indexFormat,n.offset,n.size),r?e.drawIndexedIndirect(this.argsBuffer,s.slot*20):e.drawIndexed(s.indexCount,s.placementCount||1)}drawBarrels(e,s,r,a){e.setPipeline(s),e.setBindGroup(0,this.barrels.bindGroup),e.setVertexBuffer(0,this.barrels.vertexBuffer),e.setVertexBuffer(1,this.barrels.instanceBuffer),e.setIndexBuffer(this.barrels.indexBuffer,"uint16"),r?e.drawIndexedIndirect(this.argsBuffer,0):e.drawIndexed(this.barrels.indexCount,a)}drawBox(e,s){!this.box||!this.boardBounds||(this.writeBoxDraw(),e.setPipeline(s),e.setBindGroup(0,this.box.bindGroup),e.setVertexBuffer(0,this.box.vertexBuffer),e.setIndexBuffer(this.box.indexBuffer,"uint16"),e.drawIndexedIndirect(this.argsBuffer,20))}createNetMaskBuffer(e){return this.device.createBuffer({label:"net-emphasis-mask",size:e*Uint32Array.BYTES_PER_ELEMENT,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}uploadNetMask(){let e;if(this.occurrenceEmphasis&&!this.identityOnly){let r=ad(this.occurrenceEmphasis);this.emphasisStride=r.stride,e=r.data}else this.emphasisStride=0,e=ed(this.emphasizedNetIds,this.netMaskCapacity,br,this.netColorSlots);if(e.length>this.netMaskCapacity){this.netMaskBuffer?.destroy?.();let r=this.netMaskCapacity;for(;r<e.length;)r*=2;this.netMaskCapacity=r,this.netMaskBuffer=this.createNetMaskBuffer(r),this.rebindAll()}let s=new Uint32Array(this.netMaskCapacity);s.set(e),this.device.queue.writeBuffer(this.netMaskBuffer,0,s)}setOccurrenceEmphasis(e,{dimCopper:s=!1}={}){let r=Array.isArray(e)&&e.some(a=>a&&a.size);this.occurrenceEmphasis=r?e.map(a=>a&&a.size?new Map(a):null):null,this.dimCopper=!!s,this.uploadNetMask(),this.invalidate()}get netHighlightActive(){return!!(this.emphasizedNetIds.size||this.occurrenceEmphasis||this.dimCopper)}setEmphasizedNetIds(e){this.emphasizedNetIds=pr(e),this.netColorSlots=td(this.netColorSlots||new Map,this.emphasizedNetIds),this.occurrenceEmphasis=null;let s=Zl(this.emphasizedNetIds,this.netMaskCapacity);s!==this.netMaskCapacity&&(this.netMaskBuffer?.destroy?.(),this.netMaskCapacity=s,this.netMaskBuffer=this.createNetMaskBuffer(s),this.rebindAll()),this.uploadNetMask(),this.invalidate()}rebindAll(){for(let e of this.entries)e.bindGroup=this.makeBindGroup(this.drawSlotBuffer,e.drawSlot*yt);this.barrels&&(this.barrels.bindGroup=this.makeBindGroup(this.barrels.drawBuffer)),this.box&&(this.box.bindGroup=this.makeBindGroup(this.box.drawBuffer)),this.cull&&(this.cull.bindGroup=this.makeCullBindGroup()),this.bundleCache.clear()}createFeatureMaskBuffer(e){return this.device.createBuffer({label:"feature-visibility-mask",size:e*Uint32Array.BYTES_PER_ELEMENT,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}createDrawSlotBuffer(e){return this.device.createBuffer({label:"draw-uniforms",size:e*yt,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})}allocateDrawSlot(){if(this.freeDrawSlots.length)return this.freeDrawSlots.pop();if(this.nextDrawSlot>=this.drawSlotCapacity){let e=this.drawSlotCapacity*2,s=new Float32Array(e*Ls);s.set(this.drawStaging),this.drawSlotBuffer.destroy?.(),this.drawSlotCapacity=e,this.drawSlotBuffer=this.createDrawSlotBuffer(e),this.drawStaging=s,this.drawStagingU32=new Uint32Array(s.buffer),this.rebindAll()}return this.nextDrawSlot++}flushDraws(e){if(!e.length)return;let s=1/0,r=-1;for(let a of e)s=Math.min(s,a.drawSlot),r=Math.max(r,a.drawSlot);this.device.queue.writeBuffer(this.drawSlotBuffer,s*yt,this.drawStaging,s*Ls,(r-s+1)*Ls)}invalidate(){this.version+=1,this.drawStateCache=null}setBarrelColor(e){this.barrelColor=[...e],this.invalidate()}makeBindGroup(e,s=0){return this.device.createBindGroup({layout:this.bindGroupLayout,entries:[{binding:0,resource:{buffer:this.globalBuffer}},{binding:1,resource:{buffer:e,offset:s,size:yt}},{binding:2,resource:{buffer:this.layerOffsetBuffer}},{binding:3,resource:{buffer:this.featureMaskBuffer}},{binding:4,resource:{buffer:this.netMaskBuffer}},{binding:5,resource:{buffer:this.occurrenceBuffer}},{binding:6,resource:{buffer:this.barrelRecordBuffer}},{binding:7,resource:{buffer:this.listBuffer}},{binding:8,resource:{buffer:this.placementBuffer}}]})}uploadFeatureMask(){let e=Lu(this.hiddenFeatureIds,this.featureMaskCapacity);this.device.queue.writeBuffer(this.featureMaskBuffer,0,e)}setHiddenFeatureIds(e){this.hiddenFeatureIds=en(e);let s=Fu(this.hiddenFeatureIds,this.featureMaskCapacity);s!==this.featureMaskCapacity&&(this.featureMaskBuffer?.destroy?.(),this.featureMaskCapacity=s,this.featureMaskBuffer=this.createFeatureMaskBuffer(s),this.rebindAll()),this.uploadFeatureMask(),this.bundleCache.clear(),this.invalidate()}depthStencilState(e=null,s=!0){let r={format:this.depthFormat,depthWriteEnabled:s,depthCompare:"greater"};return this.stencil&&e&&(r.stencilFront=e,r.stencilBack=e),r}makePipeline(e,s,r,a,n,i={}){let o=this.createShaderModule(s,n);return this.device.createRenderPipeline({layout:e,vertex:{module:o,entryPoint:"vs",buffers:a},fragment:{module:o,entryPoint:"fs",...i.constants?{constants:i.constants}:{},targets:[{format:r,blend:r===ws||i.blend===!1?void 0:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"triangle-list",cullMode:i.cullMode??"none"},depthStencil:this.depthStencilState(i.stencil,i.depthWrite??!0),multisample:{count:this.samplesFor(r)}})}makeBarrelPipeline(e,s,r,a,n=!0){let i=this.createShaderModule(s,a);return this.device.createRenderPipeline({layout:e,vertex:{module:i,entryPoint:"vs",buffers:[{arrayStride:28,attributes:[{shaderLocation:0,offset:0,format:"float32x3"},{shaderLocation:1,offset:12,format:"float32x3"},{shaderLocation:2,offset:24,format:"float32"}]},...n?[Du]:[]]},fragment:{module:i,entryPoint:"fs",targets:[{format:r,blend:void 0}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:this.depthStencilState(),multisample:{count:this.samplesFor(r)}})}samplesFor(e){return e===ws?1:this.activeSampleCount||this.sampleCount}createShaderModule(e,s){let r=this.device.createShaderModule({label:`pcb-${s}`,code:e});return typeof r.getCompilationInfo=="function"&&r.getCompilationInfo().then(a=>{let n=[...a.messages||[]];if(n.length){console.groupCollapsed(`WebGPU shader compilation info: pcb-${s}`);for(let i of n)console[i.type==="error"?"error":"warn"](`${i.type} ${i.lineNum}:${i.linePos} ${i.message}`);console.groupEnd()}}),r}resize(){let e=Math.min(devicePixelRatio||1,2),s=Math.max(1,Math.floor(this.canvas.clientWidth*e)),r=Math.max(1,Math.floor(this.canvas.clientHeight*e));if(this.canvas.width===s&&this.canvas.height===r)return;this.canvas.width=s,this.canvas.height=r,this.depth?.destroy(),this.colorTarget?.destroy(),this.pickDepth?.destroy(),this.pickTexture?.destroy();let a=this.sampleCount;this.depth=this.device.createTexture({label:"depth",size:[s,r],format:this.depthFormat,sampleCount:a,usage:GPUTextureUsage.RENDER_ATTACHMENT}),this.depthView=this.depth.createView(),this.colorTarget=a>1?this.device.createTexture({label:"color-msaa",size:[s,r],format:this.format,sampleCount:a,usage:GPUTextureUsage.RENDER_ATTACHMENT}):null,this.colorTargetView=this.colorTarget?this.colorTarget.createView():null,this.pickDepth=a>1?this.device.createTexture({label:"pick-depth",size:[s,r],format:this.depthFormat,usage:GPUTextureUsage.RENDER_ATTACHMENT}):this.depth,this.pickDepthView=a>1?this.pickDepth.createView():this.depthView,this.pickTexture=this.device.createTexture({size:[s,r],format:ws,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC}),this.pickTextureView=this.pickTexture.createView()}addPrimitive(e,s){let r=e.position.length/3,a=new ArrayBuffer(r*Lo),n=new Uint32Array(a),i=new Uint16Array(a),o=new Int8Array(a),c=yx(e.position);for(let m=0;m<r;m+=1){let v=m*5,w=m*3;vx(i,v*2,e.position,w,c),wx(o,(v+2)*4,e.normal,w),n[v+3]=e.netId[m]||0,n[v+4]=e.objectFeatureId[m]||0}let l=this.arenas(),d=l.vertex.alloc(a.byteLength);l.vertex.write(d,a);let{indices:f,format:p}=xx(e.indices,r),y=l.index.alloc(f.byteLength);l.index.write(y,f);let g=this.allocateDrawSlot(),u=this.makeBindGroup(this.drawSlotBuffer,g*yt),b=Qu(s,this.innerCopperAtFull),h={...s,drawClass:b,slot:this.allocSlot(e.indices.length,s.placements?px|s.placements<<3:b),placementCount:s.placements||0,placementBase:0,bounds:e.bounds||s.bounds||null,id:this.nextEntryId++,vertexAllocation:d,indexAllocation:y,quantMin:c.min,quantSize:c.size,indexFormat:p,indexCount:e.indices.length,drawSlot:g,bindGroup:u};return this.entries.push(h),this.bundleCache.clear(),this.invalidate(),h}arenas(){let e=this.shareFrom||this;return e.geometryArenas??={vertex:new xr(e.device,GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST,"geometry-vertices"),index:new xr(e.device,GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST,"geometry-indices")},e.geometryArenas}arenaSlackBytes(){let e=this.geometryArenas;return e?e.vertex.reservedBytes()-e.vertex.usedBytes+e.index.reservedBytes()-e.index.usedBytes:0}arenaStats(){let e=this.geometryArenas;if(!e)return{chunks:0,reserved:0,used:0};let s=r=>r.chunks.reduce((a,n)=>a+n.free.filter(i=>i.offset+i.size<n.size).reduce((i,o)=>i+o.size,0),0);return{chunks:e.vertex.chunks.length+e.index.chunks.length,reserved:e.vertex.reservedBytes()+e.index.reservedBytes(),used:e.vertex.usedBytes+e.index.usedBytes,holes:s(e.vertex)+s(e.index)}}ghostPipeline(e,s){let r=this.componentPipelines(e),a=s?"ghost":"bakedGhost";if(!r[a]){let n=this.shareFrom||this,{instanced:i,features:o,key:c,sampleCount:l=n.sampleCount}=n.pipelineSetKinds.get(e),d=n.activeSampleCount;n.activeSampleCount=l;try{r[a]=n.makePipeline(n.pipelineLayout,cn(s?"component":"main",i,o),n.format,n.vertexBuffers,`${s?"component":"baked"}-ghost${i?"-instanced":""}${c?`+${c}`:""}${l!==n.sampleCount?`-s${l}`:""}`,{stencil:Oo,depthWrite:!1})}finally{n.activeSampleCount=d}}return r[a]}componentPipelines(e){let s=this.shareFrom||this,r=s.componentPipelineSets.get(e);if(!r){let{instanced:a,features:n,key:i,sampleCount:o=s.sampleCount}=s.pipelineSetKinds.get(e),c=s.pipelineLayout,l=s.vertexBuffers,d=cn("component",a,n),f=cn("componentPick",a,n),p=`${a?"-instanced":""}${i?`+${i}`:""}${o!==s.sampleCount?`-s${o}`:""}`,y=s.activeSampleCount;s.activeSampleCount=o;try{r={main:s.makePipeline(c,d,s.format,l,`component${p}`,{stencil:Oo,blend:!1}),blend:s.makePipeline(c,d,s.format,l,`component-blend${p}`),pick:s.makePipeline(c,f,ws,l,`component-pick${p}`)}}finally{s.activeSampleCount=y}s.componentPipelineSets.set(e,r)}return r}addInstancedPrimitives(e){let s=e.map(({primitive:r,placements:a,metadata:n})=>{let i=this.addPrimitive(r,{...n,placements:a.length});return i.placementRecords=a,i});return this.writePlacements(),s}writePlacements(){let e=this.entries.filter(o=>o.placementRecords),s=e.reduce((o,c)=>o+c.placementRecords.length,0),r=new ArrayBuffer(Math.max(1,s)*Po),a=new Float32Array(r),n=new Uint32Array(r),i=0;for(let o of e){o.placementBase=i;for(let c of o.placementRecords){let l=i*(Po/4);a.set(c.rows,l),n[l+12]=c.featureId||0,i+=1}}this.placementBuffer.size<r.byteLength&&(this.placementBuffer.destroy?.(),this.placementBuffer=this.device.createBuffer({label:"component-placements",size:r.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.rebindAll()),this.device.queue.writeBuffer(this.placementBuffer,0,r),this.invalidate()}removeEntries(e){if(!e?.length)return;let s=new Set(e.map(r=>r.id));for(let r of e){let a=this.arenas();r.vertexAllocation&&a.vertex.free(r.vertexAllocation),r.indexAllocation&&a.index.free(r.indexAllocation),this.freeDrawSlots.push(r.drawSlot),r.slot!=null&&(this.setSlot(r.slot,0,4),this.freeSlots.push(r.slot))}this.entries=this.entries.filter(r=>!s.has(r.id)),e.some(r=>r.placementRecords)&&this.writePlacements(),this.bundleCache.clear(),this.invalidate()}prewarmInteractive(){let e=this.shareFrom||this;if(e._interactivePrewarmed||e.sampleCount<=1||e.disposed)return;e._interactivePrewarmed=!0;let s=()=>{if(!e.disposed)try{e.pipelinesFor(!1,1)}catch{}};typeof requestIdleCallback=="function"?requestIdleCallback(s,{timeout:250}):setTimeout(s,16)}dispose(){this.disposed=!0,this.highlightPass?.dispose(),this.highlightPass=null,this.meshOverlay?.destroy(),this.meshOverlay=null,this.removeEntries(this.entries),this.shareFrom||(this.geometryArenas?.vertex.destroy(),this.geometryArenas?.index.destroy(),this.geometryArenas=null),this.barrels&&(this.barrels.vertexBuffer?.destroy?.(),this.barrels.indexBuffer?.destroy?.(),this.barrels.instanceBuffer?.destroy?.(),this.barrels.drawBuffer?.destroy?.(),this.barrels=null),this.depth?.destroy(),this.colorTarget?.destroy(),this.pickDepth!==this.depth&&this.pickDepth?.destroy(),this.insetColor?.texture.destroy(),this.pickTexture?.destroy(),this.featureMaskBuffer?.destroy?.(),this.occurrenceBuffer?.destroy?.(),this.barrelRecordBuffer?.destroy?.(),this.listBuffer?.destroy?.(),this.argsBuffer?.destroy?.(),this.classesBuffer?.destroy?.();for(let e of[this.box?.vertexBuffer,this.box?.indexBuffer,this.box?.drawBuffer,this.cull?.uniform,this.cull?.lods,this.cull?.counters,this.cull?.readback])e?.destroy?.();this.box=null,this.cull=null,this.drawSlotBuffer?.destroy?.(),this.depth=null,this.depthView=null,this.colorTarget=null,this.colorTargetView=null,this.pickDepth=null,this.pickDepthView=null,this.insetColor=null,this.pickTexture=null,this.pickTextureView=null,this.featureMaskBuffer=null,this.drawStateCache=null,this.bundleCache.clear()}setBarrels(e){if(!e?.length)return;let s=ef,r=[],a=[],n=(u,b,h)=>{let m=r.length/7;for(let v=0;v<s;v+=1){let w=Math.PI*2*(v+.5)/s,x=Math.cos(w),A=Math.sin(w),[S,T,N]=h(x,A);r.push(x,A,b,S,T,N,u)}return m},i=(u,b)=>{for(let h=0;h<s;h+=1){let m=(h+1)%s;a.push(u+h,u+m,b+m,u+h,b+m,b+h)}};for(let u of[0,1]){let b=u?(h,m)=>[-h,-m,0]:(h,m)=>[h,m,0];i(n(u,0,b),n(u,1,b))}for(let[u,b]of[[0,1],[1,-1]]){let h=()=>[0,0,b];i(n(0,u,h),n(2,u,h))}let o=new Float32Array(r),c=new Uint16Array(a),l=Gu(e),d=this.device.createBuffer({size:o.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),f=this.device.createBuffer({size:c.byteLength,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST}),p=this.device.createBuffer({size:l.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});this.device.queue.writeBuffer(d,0,o),this.device.queue.writeBuffer(f,0,c),this.device.queue.writeBuffer(p,0,l);let y=Ku(e);this.barrelRecordBuffer?.destroy?.(),this.barrelRecordBuffer=this.device.createBuffer({label:"barrel-records",size:y.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.device.queue.writeBuffer(this.barrelRecordBuffer,0,y);let g=this.device.createBuffer({size:yt,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});this.barrels={records:e,vertexBuffer:d,indexBuffer:f,instanceBuffer:p,indexCount:c.length,instanceCount:e.length,drawBuffer:g,bindGroup:null},this.setSlot(0,c.length,2),this.rebindAll(),this.invalidate()}uploadLayerOffsetsIfChanged(e){if(!e)return;let s=!this.layerOffsetsUploaded,r=Math.min(256,e.length);if(!s){for(let a=0;a<r;a+=1)if(e[a]!==this.lastLayerOffsets[a]){s=!0;break}}if(s){this.lastLayerOffsets.fill(0);for(let a=0;a<r;a+=1)this.lastLayerOffsets[a]=e[a];this.layerOffsetsUploaded=!0,this.layerOffsetsVersion+=1,this.device.queue.writeBuffer(this.layerOffsetBuffer,0,e)}}render(e){let{panels:s,layerOffsets:r}=e;this.resize(),this.uploadLayerOffsetsIfChanged(r);let a=this.context.getCurrentTexture().createView(),n=0,i=0,o=!!(e.highlight&&s.length===1&&!e.compareMode&&this.identityOnly),c=o&&!e.xray?e:{...e,selectionOutline:!1},l=!!(e.interactive&&this.sampleCount>1&&!e.compareMode&&s.length===1&&!this.meshOverlay?.shown&&!this.relief?.ready&&!this.analytic?.arrows&&(this.pickDepthView||this.pickDepth)),d=this.activeSampleCount;this.activeSampleCount=l?1:this.sampleCount;try{s.forEach((f,p)=>{let y=this.device.createCommandEncoder(),g=!this.identityOnly&&this.encodeCull(y,f),u=y.beginRenderPass({colorAttachments:[this.colorAttachment(a,p===0,p===s.length-1)],depthStencilAttachment:this.depthAttachment()}),b=dn(f.viewport,this.canvas.width,this.canvas.height);u.setViewport(b.x,b.y,b.width,b.height,0,1),u.setScissorRect(b.x,b.y,b.width,b.height),this.analytic&&(this.analytic.viewport=b);let h=this.encodeDraws(u,f,c);n+=h.triangles,i+=h.draws,u.end(),this.device.queue.submit([y.finish()]),g&&this.readCullCounts()})}finally{this.activeSampleCount=d}this.frameStats={triangles:Math.round(n),draws:i},o?this.renderHighlight(e):this.highlightPass?.targets&&this.highlightPass.destroyTargets()}renderHighlight(e,s=this){let[r]=e.panels,{width:a,height:n}=this.canvas;s.highlightPass||=new nn(s);let i=s.highlightPass,o=i.ensure(a,n),c=dn(r.viewport,a,n),l=this.canvas.clientWidth?a/this.canvas.clientWidth:1,d=Math.ceil(Sx*l),f=this.highlightBox(e),p=f===void 0?c:f&&Tx(f,this.analyticView(r.matrix),c,d);if(!p){this.frameStats.highlightDraws=0,this.frameStats.highlightPixels=0;return}let y=this.device.createCommandEncoder({label:"highlight"}),g={view:o.depthView,depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard"};this.stencil&&Object.assign(g,{stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"});let u=y.beginRenderPass({colorAttachments:[{view:o.idsView,clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:g});u.setViewport(c.x,c.y,c.width,c.height,0,1),u.setScissorRect(p.x,p.y,p.width,p.height),this.analytic&&(this.analytic.viewport=c);let b=this.encodeHighlightIds(u,r,e);u.end(),this.frameStats.highlightDraws=b+1,this.frameStats.highlightPixels=p.width*p.height;let h=e.xray?0:e.selectedFeatureId||0;i.write({width:a,height:n,ping:e.pingAge??99,scale:l,feature:h});let m=y.beginRenderPass({colorAttachments:[{view:s.context.getCurrentTexture().createView(),loadOp:"load",storeOp:"store"}]});m.setScissorRect(p.x,p.y,p.width,p.height),m.setPipeline(i.pipeline),m.setBindGroup(0,i.bindGroup(this.analytic?.netsBuffer,this.netMaskBuffer)),m.draw(3),m.end(),this.device.queue.submit([y.finish()])}litNets(e){let s=new Set(this.occurrenceEmphasis?this.occurrenceEmphasis[0]?.keys():this.emphasizedNetIds);return e&&s.add(Number(e)),s}selectedEntries(e,s=null){return e?this.entries.filter(r=>r.kind==="component"&&(r.placementRecords?r.placementRecords.some(a=>a.featureId===e):!s||!r.bounds||Ex(r.bounds,s))):[]}highlightBox(e){if(e.xray)return this.analytic?this.analytic.litExtent(this.litNets(e.activeNetId),e.layerOffsets):void 0;if(e.selectedBox)return e.selectedBox;let s=null;for(let r of this.selectedEntries(e.selectedFeatureId,null)){if(!r.placementRecords||!r.bounds)return;for(let a of r.placementRecords){if(a.featureId!==e.selectedFeatureId)continue;let n=Ax(a.rows,r.bounds);s=s?[0,1,2].map(i=>Math.min(s[i],n[i])).concat([3,4,5].map(i=>Math.max(s[i],n[i]))):n}}return s}encodeHighlightIds(e,s,r){if(this.writeGlobals(s.matrix,r.activeNetId,s.layerId,r.time,r.selectedFeatureId),r.xray){if(!this.analytic)return 0;let o=s.layerId?new Set([s.layerId]):r.visibleLayers;return this.analytic.encodeInto(e,r.layerOffsets,o,!0,{matrix:this.analyticView(s.matrix),panelLayer:s.layerId,isolateNet:!0,showBoard:!1,onlySlices:this.analytic.litFacingSlices(this.litNets(r.activeNetId),o)})}let{pipelines:a,indirect:n}=this.drawSet(),i=this.selectedEntries(r.selectedFeatureId,r.selectedBox).filter(o=>this.visible(o,s.layerId,r.visibleLayers,r.showBoard,r.showComponents,r.componentOpacity,!1,r.visibleTileIds));for(let o of i)this.writeDraw(o,r.activeNetId,r.componentOpacity,r.boardOpacity,r.isolateNet,!1,null);this.flushDraws(i),this.drawStateCache=null;for(let o of i)e.setPipeline(o.placementCount?this.componentPipelines(a).pick:a.pick),this.drawEntry(e,o,n);return i.length}analyticFlatLayers(e){if(!this.analytic||!e.compareMode)return[];let s=[];for(let r of e.visibleLayers||[]){let a=this.analytic.layerZ(Number(r));a!==null&&s.push({layerId:Number(r),offset:e.compareOffsets?.get(r)||e.compareOffsets?.get(Number(r))||[0,0,0],z:a})}return s}encodeFlatLayers(e,s,r,a,n){let i=new Map(r.map(l=>[l.layerId,l])),o={matrix:s,flat:i,isolateNet:a,showBoard:!1},c=this.innerCopperMode;this.innerCopperMode="all";try{return this.analytic.encodeInto(e,gx,new Set(i.keys()),n,o)}finally{this.innerCopperMode=c}}renderInto(e,s,r){if(!this.identityOnly)throw new Error("renderInto: one-board renderer only");let a=this.device.createCommandEncoder({label:"inset"}),n={view:e.depthView,depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard"};this.stencil&&Object.assign(n,{stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"});let i=a.beginRenderPass({colorAttachments:[this.colorAttachment(e.colorView,!0,!0,this.insetColorView(e.width,e.height))],depthStencilAttachment:n}),o=dn(s.viewport,e.width,e.height);i.setViewport(o.x,o.y,o.width,o.height,0,1),i.setScissorRect(o.x,o.y,o.width,o.height),this.analytic&&(this.analytic.viewport=o);let c=this.encodeDraws(i,s,r);return i.end(),this.device.queue.submit([a.finish()]),c}encodeDraws(e,s,{activeNetId:r,selectedFeatureId:a,time:n,visibleLayers:i,showBoard:o,showComponents:c,showPaste:l=!0,componentOpacity:d,boardOpacity:f,isolateNet:p,compareMode:y=!1,compareOffsets:g=new Map,layerAlphas:u=null,visibleTileIds:b=null,layerOffsets:h=null,xray:m=!1,xrayParts:v=null,selectionOutline:w=!1,interactive:x=!1,quiet:A=!1,haze:S,faintFaces:T,deferNets:N=!1}){let _=0,I=0,C=null;if(this.stencil&&e.setStencilReference(1),this.writeGlobals(s.matrix,r,s.layerId,n,w?0:a),this.relief?.ready&&!y)return{triangles:this.relief.vertexCount/3,draws:this.relief.encode(e,s.matrix)};let{pipelines:R,indirect:O,barrelInstances:P}=this.drawSet(),F=!l||!!(r||this.netHighlightActive),G=!!(m&&!y),Y=y||!!g?.size||!!u?.size,z=this.drawStateCache,Q=(ce,Z)=>{if(!Z)return ce===null;if(!ce||ce.length!==Z.size)return!1;for(let B=0;B<ce.length;B+=1)if(!Z.has(ce[B]))return!1;return!0},ae=!Y&&z!==null&&z.version===this.version&&z.panelLayer===s.layerId&&z.showBoard===o&&z.showComponents===c&&z.hidePaste===F&&z.ghosting===G&&z.componentOpacity===d&&z.boardOpacity===f&&z.isolateNet===p&&Q(z.visibleLayers,i)&&z.visibleTileIds===b&&z.xrayParts===v&&z.layerOffsetsVersion===this.layerOffsetsVersion&&z.indirect===O&&z.shaderFeatureKey===this.shaderFeatureKey&&z.sampleCount===(this.activeSampleCount||this.sampleCount),X,te,ne,me,ue=null;if(ae)({visibleEntries:X,ghostEntries:te,opaqueEntries:ne,blendedEntries:me,opaqueBundle:ue}=z);else{X=this.entries.filter(Z=>this.visible(Z,s.layerId,i,o,c,d,y,b)&&!(F&&Z.boardRole==="paste")&&!(Z.side&&this.hiddenBoardLayers?.has(`${Z.boardRole}:${Z.side}`))),te=G?X.filter(Z=>Z.kind==="component"&&(!v||!Z.placementRecords||Z.placementRecords.some(B=>v.has(B.featureId)))):[];let ce=Z=>Z.kind==="component"&&d<.999||Z.kind==="board"&&Z.boardRole!=="paste"&&f<.999||u!=null&&(u.get(Z.layerId)??1)<.999;ne=X.filter(Z=>!ln(Z)&&!ce(Z)&&!(G&&Z.kind==="component")).sort((Z,B)=>+!!Z.stencilMark-+!!B.stencilMark),me=X.filter(Z=>(ln(Z)||ce(Z))&&!(G&&Z.kind==="component")).sort((Z,B)=>ln(Z)-ln(B));for(let Z of X)this.writeDraw(Z,r,d,f,p,y,g.get(Z.layerId),u?.get(Z.layerId)??1);this.flushDraws(X),ne.length>4&&typeof this.device.createRenderBundleEncoder=="function"&&(ue=this.renderBundle(ne,s.layerId)),Y?this.drawStateCache=null:this.drawStateCache={version:this.version,panelLayer:s.layerId,showBoard:o,showComponents:c,hidePaste:F,ghosting:G,componentOpacity:d,boardOpacity:f,isolateNet:p,visibleLayers:i?[...i]:null,visibleTileIds:b,xrayParts:v,layerOffsetsVersion:this.layerOffsetsVersion,indirect:O,shaderFeatureKey:this.shaderFeatureKey,sampleCount:this.activeSampleCount||this.sampleCount,visibleEntries:X,ghostEntries:te,opaqueEntries:ne,blendedEntries:me,opaqueBundle:ue}}ue?e.executeBundles([ue]):this.drawEntries(e,ne,R,O);for(let ce of X)_+=ce.indexCount/3*this.countFor(ce.drawClass)*(ce.placementCount||1);if(I+=X.length,this.analytic&&!y&&(C={matrix:this.analyticView(s.matrix),showBoard:o,boardOpacity:f,hidePaste:F,isolateNet:p,panelLayer:s.layerId,assemblyOpacity:l?1:d,hiddenBoardLayers:this.hiddenBoardLayers,xray:m,litNets:m?this.litNets(r):null,quiet:A,haze:S,faintFaces:T,interactive:!!x},I+=this.analytic.encodeInto(e,h,s.layerId?new Set([s.layerId]):i,!1,C),I+=this.analytic.encodeBarrels(e,h,C.matrix),I+=this.analytic.encodeArrows(e)),this.analytic&&y){let ce=this.analyticFlatLayers({compareMode:y,visibleLayers:i,compareOffsets:g});ce.length&&(I+=this.encodeFlatLayers(e,s.matrix,ce,p,!1))}if(!y&&this.barrels&&!this.analytic?.hasBarrels()&&(s.layerId===0||i.has(s.layerId))&&(this.writeBarrelDraw(p),this.drawBarrels(e,R.barrel,O,P),_+=this.barrels.indexCount/3*this.countFor(2),I+=1),O&&!y&&(this.drawBox(e,R.box),_+=12*this.countFor(3),I+=1),C&&(I+=this.analytic.encodeGhostBarrels(e),I+=this.analytic.encodeBlended(e,h,s.layerId?new Set([s.layerId]):i,C)),this.drawBlended(e,me,R,O),te.length)for(let ce of te)e.setPipeline(this.ghostPipeline(R,!!ce.placementCount)),this.drawEntry(e,ce,O);if(C&&(this.netContext=C),m&&C&&!N&&(I+=this.analytic.encodeNetOnTop(e,h,s.layerId?new Set([s.layerId]):i,C)),this.meshOverlay?.shown&&!y){let ce=this.meshOverlay.encode(e,this.analyticView(s.matrix),h,s.layerId?new Set([s.layerId]):i);_+=ce.triangles,I+=ce.draws}return{triangles:_,draws:I}}encodeNets(e,s,{xray:r,visibleLayers:a,layerOffsets:n}){return!r||!this.analytic||!this.netContext?.litNets?.size?0:this.analytic.encodeNetOnTop(e,n,s.layerId?new Set([s.layerId]):a,this.netContext)}picksBody(e){return!!(this.analytic&&e.showBoard&&!e.compareMode&&(e.boardOpacity??1)>=.999)}encodeBodyPick(e,s,r){this.writeGlobals(s.matrix,r.activeNetId,s.layerId,performance.now()/1e3,r.selectedFeatureId),this.analytic.encodeBodyPick(e,r.layerOffsets,{matrix:this.analyticView(s.matrix),panelLayer:s.layerId,isolateNet:r.isolateNet,showBoard:!0,boardOpacity:r.boardOpacity})}colorAttachment(e,s=!0,r=!0,a=this.colorTargetView||this.colorTarget?.createView()){let n={view:e,clearValue:{r:.91,g:.93,b:.94,a:1},loadOp:s?"clear":"load",storeOp:"store"};return(this.activeSampleCount||this.sampleCount)===1?n:{...n,view:a,resolveTarget:e,storeOp:r?"discard":"store"}}insetColorView(e,s){if(this.sampleCount!==1){if(this.insetColor?.width!==e||this.insetColor?.height!==s){this.insetColor?.texture.destroy();let r=this.device.createTexture({label:"inset-msaa",size:[e,s],format:this.format,sampleCount:this.sampleCount,usage:GPUTextureUsage.RENDER_ATTACHMENT});this.insetColor={texture:r,view:r.createView(),width:e,height:s}}return this.insetColor.view}}depthAttachment(e=!1){let a={view:e||(this.activeSampleCount||this.sampleCount)===1?this.pickDepthView||this.pickDepth?.createView()||this.depthView||this.depth.createView():this.depthView||this.depth.createView(),depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard"};return this.stencil&&Object.assign(a,{stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"}),a}drawEntries(e,s,r,a){let n=null;for(let i of s){let o=i.placementCount?this.componentPipelines(r).main:i.stencilMark?r.mark:r.main;o!==n&&(e.setPipeline(o),n=o),this.drawEntry(e,i,a)}}drawBlended(e,s,r,a){for(let n of s)if(n.boardRole==="soldermask"&&n.kind==="board")e.setPipeline(r.mask),this.drawEntry(e,n,a),r.maskCovered&&(e.setPipeline(r.maskCovered),this.drawEntry(e,n,a));else{let i=n.translucent?r.translucent??r.blend:r.blend;e.setPipeline(n.placementCount?this.componentPipelines(r).blend:i),this.drawEntry(e,n,a)}}setPlaceholdersVisible(e){this.showPlaceholders=!!e,this.invalidate()}setHiddenBoardLayers(e){this.hiddenBoardLayers=new Set(e||[]),this.invalidate()}visible(e,s,r,a,n,i,o=!1,c=null){return e.placeholder&&!this.showPlaceholders?!1:o?e.kind==="copper"&&r.has(e.layerId):e.kind==="copper"&&this.analytic?.coversLayer(e.layerId)||e.kind==="board"&&this.analytic?.coversRole(e.boardRole)||e.kind==="board"&&e.boardRole==="pad"||e.kind==="copper"&&c&&!c.has(e.tileId)||e.innerCopper&&this.innerCopperMode==="none"?!1:e.boardRole==="paste"?s===0&&r.has(e.layerId):e.kind==="board"?s===0&&a:e.kind==="component"?s===0&&n&&i>.001:s?e.layerId===s:r.has(e.layerId)}writeGlobals(e,s,r,a,n=0){let i=this.globalScratch,o=this.globalScratchF32;o.fill(0),o.set(e,0);let c=this.globalScratchView;if(c.setUint32(64,s||0,!0),c.setUint32(68,r||0,!0),c.setFloat32(72,a,!0),c.setFloat32(76,s||this.netHighlightActive?1:0,!0),c.setUint32(80,n||0,!0),c.setUint32(84,this.selectedOccurrence>=0?this.selectedOccurrence+1+this.occurrenceBase:0,!0),c.setUint32(88,this.occurrenceBase,!0),c.setUint32(92,this.emphasisStride,!0),o.set(Fo,24),this.device.queue.writeBuffer(this.globalBuffer,0,i),this.analyticGlobalBuffer&&this.analytic){let l=this.occurrenceMatrices.length===1?this.occurrenceMatrices[0]:null;o.set(this.analyticView(e),0),o.set(l?ax(l):Fo,24),this.device.queue.writeBuffer(this.analyticGlobalBuffer,0,i)}}writeDraw(e,s,r,a=1,n=!1,i=!1,o=null,c=1){let l=e.drawSlot*Ls,d=this.drawStaging;d.fill(0,l,l+Ls);let f=e.color||e.material.baseColor;d[l]=f[0],d[l+1]=f[1],d[l+2]=f[2],d[l+3]=f.length>3?f[3]:1,d[l+4]=e.material.metallic||0,d[l+5]=e.material.roughness??.72,d[l+6]=e.opacityScale!=null?r:0,d[l+7]=mx[e.drawClass]??1;let p=kx(e);d[l+8]=o?.[0]||0,d[l+9]=o?.[1]||0,d[l+10]=(i?-(e.baseZ||0):e.layerOffset||0)+p,d[l+11]=e.kind==="copper"||e.boardRole==="paste"?Number(e.layerId||0)+1:0;let y=Number.isFinite(f?.[3])?f[3]:1,g=e.kind==="component"?r*(e.opacityScale??1):e.kind==="board"&&e.boardRole!=="paste"?a*Mx(e,y):c,u=e.kind==="copper"?1:e.kind==="component"?2:0,b=n?1:e.innerCopper&&this.innerCopperMode==="lit"?2:0;if(d[l+12]=u,d[l+13]=g,d[l+14]=b,d[l+15]=i?1:0,e.placementCount){let v=this.drawStagingU32;v[l+16]=e.placementBase,v[l+17]=e.placementCount}let h=e.quantMin,m=e.quantSize;d[l+20]=h[0],d[l+21]=h[1],d[l+22]=h[2],d[l+24]=m[0],d[l+25]=m[1],d[l+26]=m[2]}writeBarrelDraw(e=!1){let s=this.barrelDrawScratch;s.fill(0),s.set(this.barrelColor,0),s.set([.75,.32,0,0],4),s.set([1,1,e?1:0,0],12),this.device.queue.writeBuffer(this.barrels.drawBuffer,0,s)}renderBundle(e,s){let r=this.activeSampleCount||this.sampleCount,{pipelines:a,indirect:n}=this.drawSet(r),{vertex:i,index:o}=this.arenas(),c=`${s}:${n?"indirect":"single"}:${this.shaderFeatureKey}:s${r}:${i.generation}.${o.generation}:${e.map(p=>p.id).join(",")}`,l=this.bundleCache.get(c);if(l)return l;let d=this.device.createRenderBundleEncoder({colorFormats:[this.format],depthStencilFormat:this.depthFormat,sampleCount:r});this.drawEntries(d,e,a,n);let f=d.finish();return this.bundleCache.set(c,f),this.bundleCache.size>32&&this.bundleCache.delete(this.bundleCache.keys().next().value),f}pick(e,s,r,a){let n=this.pickSerial.then(()=>this.performPick(e,s,r,a));return this.pickSerial=n.catch(()=>0),n}async performPick(e,s,r,a){this.resize();let n=Math.max(0,Math.min(this.canvas.width-1,Math.floor(s))),i=Math.max(0,Math.min(this.canvas.height-1,Math.floor(r)));this.uploadLayerOffsetsIfChanged(a.layerOffsets);let o=this.device.createCommandEncoder(),c=o.beginRenderPass({colorAttachments:[{view:this.pickTextureView||this.pickTexture.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:this.depthAttachment(!0)}),l=dn(e.viewport,this.canvas.width,this.canvas.height);return c.setViewport(l.x,l.y,l.width,l.height,0,1),c.setScissorRect(n,i,1,1),this.analytic&&(this.analytic.viewport=l),this.encodePick(c,e,a),c.end(),this.readPick(o,n,i)}encodePick(e,s,r){if(this.relief?.ready&&!r.compareMode)return;this.writeGlobals(s.matrix,r.activeNetId,s.layerId,performance.now()/1e3,r.selectedFeatureId);let{pipelines:a,indirect:n,barrelInstances:i}=this.drawSet();e.setPipeline(a.pick);let o=[];for(let c of this.entries)this.visible(c,s.layerId,r.visibleLayers,r.showBoard,r.showComponents,r.componentOpacity,r.compareMode,r.visibleTileIds)&&(c.kind==="board"&&(this.identityOnly||c.boardRole!=="substrate")||(this.writeDraw(c,r.activeNetId,r.componentOpacity,r.boardOpacity,r.isolateNet,r.compareMode,r.compareOffsets?.get(c.layerId)),o.push(c)));this.flushDraws(o),this.drawStateCache=null;for(let c of o)e.setPipeline(c.placementCount?this.componentPipelines(a).pick:a.pick),this.drawEntry(e,c,n);if(!r.compareMode&&this.barrels&&!this.analytic?.hasBarrels()&&(this.writeBarrelDraw(r.isolateNet),this.drawBarrels(e,a.barrelPick,n,i)),n&&!r.compareMode&&this.drawBox(e,a.boxPick),this.analytic&&!r.compareMode){let c=s.layerId?new Set([s.layerId]):r.visibleLayers;this.analytic.encodeInto(e,r.layerOffsets,c,!0,{matrix:this.analyticView(s.matrix),panelLayer:s.layerId,isolateNet:r.isolateNet,showBoard:r.showBoard,quiet:r.quiet}),this.analytic.encodeBarrels(e,r.layerOffsets,this.analyticView(s.matrix),!0)}if(this.analytic&&r.compareMode){let c=this.analyticFlatLayers(r);c.length&&this.encodeFlatLayers(e,s.matrix,c,r.isolateNet,!0)}}async readPickPixel(e,s,r){let a=this.device.createBuffer({label:"pick-readback",size:256,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});e.copyTextureToBuffer({texture:this.pickTexture,origin:{x:s,y:r}},{buffer:a,bytesPerRow:256},{width:1,height:1}),this.device.queue.submit([e.finish()]);try{await a.mapAsync(GPUMapMode.READ);let n=new DataView(a.getMappedRange());return[n.getUint32(0,!0),n.getUint32(4,!0)]}finally{a.mapState==="mapped"&&a.unmap(),a.destroy()}}async readPick(e,s,r,a=this){let[n,i]=await this.readPickPixel(e,s,r);return this.decodePickTexel(n,i,a)}decodePickTexel(e,s,r=this){if(r.analytic&&e&2147483648&&s)return{kind:"analytic",occurrenceIndex:-1,featureId:0,operationIndex:s-1,occurrenceKey:null};let a=_u(e,s);return{...a,occurrenceKey:a.occurrenceIndex>=0?r.occurrenceKeys[a.occurrenceIndex]??null:null}}},mx=Object.freeze({0:1,1:0,5:2});function yx(t){let e=[1/0,1/0,1/0],s=[-1/0,-1/0,-1/0];for(let r=0;r<t.length;r+=3)for(let a=0;a<3;a+=1){let n=t[r+a];n<e[a]&&(e[a]=n),n>s[a]&&(s[a]=n)}return Number.isFinite(e[0])?{min:e,size:e.map((r,a)=>s[a]>r?s[a]-r:1)}:{min:[0,0,0],size:[1,1,1]}}function vx(t,e,s,r,a){for(let n=0;n<3;n+=1){let i=(s[r+n]-a.min[n])/a.size[n];t[e+n]=Math.max(0,Math.min(65535,Math.round(i*65535)))}t[e+3]=0}function wx(t,e,s,r){for(let a=0;a<3;a+=1){let n=Number(s[r+a])||0;t[e+a]=Math.max(-127,Math.min(127,Math.round(n*127)))}t[e+3]=0}function xx(t,e){if(e<=65536){let s=new Uint16Array(t.length+(t.length&1));return s.set(t),{indices:s,format:"uint16"}}return{indices:t instanceof Uint32Array?t:new Uint32Array(t),format:"uint32"}}function Tf(t,e){return t*Lo+(t<=65536?(e+(e&1))*2:e*4)}function Qu(t,e){return t.kind==="component"||t.innerCopper&&e?1:t.kind==="board"&&(t.boardRole==="substrate"||t.boardRole==="soldermask")?5:0}function ln(t){return t.translucent?3:t.kind!=="board"?0:t.boardRole==="soldermask"?1:t.boardRole==="silkscreen"?2:0}function Mx(t,e){return t.kind!=="board"||t.boardRole==="substrate"?1:t.boardRole==="soldermask"?Math.min(e,.72):t.boardRole==="silkscreen"?Math.min(e,.92):e}function kx(t){if(t.kind!=="board"||t.boardRole!=="soldermask"&&t.boardRole!=="silkscreen")return 0;let e=t.bounds,r=(e?(e[2]+e[5])*.5:0)<0?-1:1,a=t.boardRole==="silkscreen"?35e-6:18e-6;return r*a}function dn(t,e,s){let r=Math.max(0,Math.min(e-1,Math.floor(t.x))),a=Math.max(0,Math.min(s-1,Math.floor(t.y)));return{x:r,y:a,width:Math.max(1,Math.min(e-r,Math.floor(t.width))),height:Math.max(1,Math.min(s-a,Math.floor(t.height)))}}var Sx=28;function Ex(t,e){return t[0]<=e[3]&&e[0]<=t[3]&&t[1]<=e[4]&&e[1]<=t[4]&&t[2]<=e[5]&&e[2]<=t[5]}function Ax(t,e){let s=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let r of[e[0],e[3]])for(let a of[e[1],e[4]])for(let n of[e[2],e[5]])for(let i=0;i<3;i+=1){let o=t[i*4]*r+t[i*4+1]*a+t[i*4+2]*n+t[i*4+3];s[i]=Math.min(s[i],o),s[i+3]=Math.max(s[i+3],o)}return s}function Tx(t,e,s,r=0){let[a,n,i,o]=[1/0,1/0,-1/0,-1/0];for(let p of[t[0],t[3]])for(let y of[t[1],t[4]])for(let g of[t[2],t[5]]){let u=e[3]*p+e[7]*y+e[11]*g+e[15];if(!(u>1e-9))return s;let b=s.x+((e[0]*p+e[4]*y+e[8]*g+e[12])/u+1)*.5*s.width,h=s.y+(1-(e[1]*p+e[5]*y+e[9]*g+e[13])/u)*.5*s.height;a=Math.min(a,b),i=Math.max(i,b),n=Math.min(n,h),o=Math.max(o,h)}let c=Math.max(s.x,Math.floor(a-r)),l=Math.max(s.y,Math.floor(n-r)),d=Math.min(s.x+s.width,Math.ceil(i+r)),f=Math.min(s.y+s.height,Math.ceil(o+r));return d<=c||f<=l?null:{x:c,y:l,width:d-c,height:f-l}}function Rf(t,e,s,r){let{right:a,up:n,back:i}=t.basis(),o=Math.tan(t.fov/2),c=Ae(t.focus,he(i,t.distance)),l=rt(Ae(Ae(he(i,-1),he(a,e*o*r)),he(n,s*o)));return{origin:c,direction:l}}function Nf(t,e,s){let r=gn(Array.from(t,Number));if(!r)return null;let a=l=>{let d=[0,1,2,3].map(f=>r[f]*e+r[4+f]*s+r[8+f]*l+r[12+f]);return d.slice(0,3).map(f=>f/d[3])},n=a(1),o=a(0).map((l,d)=>l-n[d]),c=Math.hypot(...o);return c>0?{origin:n,direction:o.map(l=>l/c)}:null}function gn(t){let e=new Array(16);e[0]=t[5]*t[10]*t[15]-t[5]*t[11]*t[14]-t[9]*t[6]*t[15]+t[9]*t[7]*t[14]+t[13]*t[6]*t[11]-t[13]*t[7]*t[10],e[4]=-t[4]*t[10]*t[15]+t[4]*t[11]*t[14]+t[8]*t[6]*t[15]-t[8]*t[7]*t[14]-t[12]*t[6]*t[11]+t[12]*t[7]*t[10],e[8]=t[4]*t[9]*t[15]-t[4]*t[11]*t[13]-t[8]*t[5]*t[15]+t[8]*t[7]*t[13]+t[12]*t[5]*t[11]-t[12]*t[7]*t[9],e[12]=-t[4]*t[9]*t[14]+t[4]*t[10]*t[13]+t[8]*t[5]*t[14]-t[8]*t[6]*t[13]-t[12]*t[5]*t[10]+t[12]*t[6]*t[9],e[1]=-t[1]*t[10]*t[15]+t[1]*t[11]*t[14]+t[9]*t[2]*t[15]-t[9]*t[3]*t[14]-t[13]*t[2]*t[11]+t[13]*t[3]*t[10],e[5]=t[0]*t[10]*t[15]-t[0]*t[11]*t[14]-t[8]*t[2]*t[15]+t[8]*t[3]*t[14]+t[12]*t[2]*t[11]-t[12]*t[3]*t[10],e[9]=-t[0]*t[9]*t[15]+t[0]*t[11]*t[13]+t[8]*t[1]*t[15]-t[8]*t[3]*t[13]-t[12]*t[1]*t[11]+t[12]*t[3]*t[9],e[13]=t[0]*t[9]*t[14]-t[0]*t[10]*t[13]-t[8]*t[1]*t[14]+t[8]*t[2]*t[13]+t[12]*t[1]*t[10]-t[12]*t[2]*t[9],e[2]=t[1]*t[6]*t[15]-t[1]*t[7]*t[14]-t[5]*t[2]*t[15]+t[5]*t[3]*t[14]+t[13]*t[2]*t[7]-t[13]*t[3]*t[6],e[6]=-t[0]*t[6]*t[15]+t[0]*t[7]*t[14]+t[4]*t[2]*t[15]-t[4]*t[3]*t[14]-t[12]*t[2]*t[7]+t[12]*t[3]*t[6],e[10]=t[0]*t[5]*t[15]-t[0]*t[7]*t[13]-t[4]*t[1]*t[15]+t[4]*t[3]*t[13]+t[12]*t[1]*t[7]-t[12]*t[3]*t[5],e[14]=-t[0]*t[5]*t[14]+t[0]*t[6]*t[13]+t[4]*t[1]*t[14]-t[4]*t[2]*t[13]-t[12]*t[1]*t[6]+t[12]*t[2]*t[5],e[3]=-t[1]*t[6]*t[11]+t[1]*t[7]*t[10]+t[5]*t[2]*t[11]-t[5]*t[3]*t[10]-t[9]*t[2]*t[7]+t[9]*t[3]*t[6],e[7]=t[0]*t[6]*t[11]-t[0]*t[7]*t[10]-t[4]*t[2]*t[11]+t[4]*t[3]*t[10]+t[8]*t[2]*t[7]-t[8]*t[3]*t[6],e[11]=-t[0]*t[5]*t[11]+t[0]*t[7]*t[9]+t[4]*t[1]*t[11]-t[4]*t[3]*t[9]-t[8]*t[1]*t[7]+t[8]*t[3]*t[5],e[15]=t[0]*t[5]*t[10]-t[0]*t[6]*t[9]-t[4]*t[1]*t[10]+t[4]*t[2]*t[9]+t[8]*t[1]*t[6]-t[8]*t[2]*t[5];let s=t[0]*e[0]+t[1]*e[4]+t[2]*e[8]+t[3]*e[12];return Math.abs(s)<1e-30?null:e.map(r=>r/s)}function If(t,e){return[0,1,2].map(s=>t[s]*e[0]+t[4+s]*e[1]+t[8+s]*e[2]+t[12+s])}function _f(t,e){return[0,1,2].map(s=>t[s]*e[0]+t[4+s]*e[1]+t[8+s]*e[2])}function Ix(t,e,s){let r=-1/0,a=1/0;for(let n=0;n<3;n+=1){if(Math.abs(e[n])<1e-15){if(t[n]<s[n]||t[n]>s[n+3])return!1;continue}let i=(s[n]-t[n])/e[n],o=(s[n+3]-t[n])/e[n];r=Math.max(r,Math.min(i,o)),a=Math.min(a,Math.max(i,o))}return a>=Math.max(r,0)}function _x(t,e,s){let r=null;for(let a of t){if(a.bounds&&!Ix(e,s,a.bounds))continue;let n=a.position,i=a.indices,o=i?i.length:n.length/3;for(let c=0;c+2<o;c+=3){let l=(i?i[c]:c)*3,d=(i?i[c+1]:c+1)*3,f=(i?i[c+2]:c+2)*3,p=[n[d]-n[l],n[d+1]-n[l+1],n[d+2]-n[l+2]],y=[n[f]-n[l],n[f+1]-n[l+1],n[f+2]-n[l+2]],g=Ze(s,y),u=He(p,g);if(Math.abs(u)<1e-18)continue;let b=[e[0]-n[l],e[1]-n[l+1],e[2]-n[l+2]],h=He(b,g)/u;if(h<0||h>1)continue;let m=Ze(b,p),v=He(s,m)/u;if(v<0||h+v>1)continue;let w=He(y,m)/u;w>1e-12&&(!r||w<r.t)&&(r={t:w,normal:Ze(p,y)})}}return r}function Cf(t,e){let s=null;for(let r of t){let a=gn(r.matrix);if(!a)continue;let n=If(a,e.origin),i=_f(a,e.direction),o=_x(r.primitives,n,i);if(!o)continue;let c=If(r.matrix,Ae(n,he(i,o.t))),l=Math.hypot(...c.map((p,y)=>p-e.origin[y]));if(s&&l>=s.distance)continue;let d=[a[0],a[4],a[8],0,a[1],a[5],a[9],0,a[2],a[6],a[10],0,0,0,0,1],f=rt(_f(d,o.normal));He(f,e.direction)>0&&(f=he(f,-1)),s={key:r.key,point:c,normal:f,distance:l}}return s?{key:s.key,point:s.point,normal:s.normal}:null}function Bf(t,e=12){return t*e+2}function Ho(t,e=12){return(t-1)*e*6+2*e*3}function Of(t,e=null){let s=[],r=0,a=0,n=0;for(let u=0;u<t.length;u+=1){let b=Math.floor(t[u].samplesMm.length/3);b<2||(s.push(u),r+=b,a+=Bf(b,t[u].ring),n+=Ho(b,t[u].ring))}let i=new Float32Array(Math.max(r,1)*4),o=new ArrayBuffer(Math.max(s.length,1)*32),c=new Uint32Array(o),l=new Float32Array(o),d=s.map(u=>`${Math.floor(t[u].samplesMm.length/3)}/${t[u].ring??12}`).join(),f=d===e?null:new Uint32Array(Math.max(n,3)),p=0,y=0,g=0;return s.forEach((u,b)=>{let h=t[u],m=Math.floor(h.samplesMm.length/3);for(let S=0;S<m;S+=1)i[(p+S)*4]=h.samplesMm[S*3]*.001,i[(p+S)*4+1]=h.samplesMm[S*3+1]*.001,i[(p+S)*4+2]=h.samplesMm[S*3+2]*.001;c[b*8]=p,c[b*8+1]=m,c[b*8+2]=y,c[b*8+3]=b,l[b*8+4]=h.radiusMm*.001;let v=h.ring??12;c[b*8+5]=v,h.box&&(l[b*8+6]=h.box.halfMm*.001,l[b*8+7]=Rx(h)),p+=m;let w=y;if(y+=Bf(m,v),!f)return;for(let S=0;S+1<m;S+=1){let T=w+S*v;for(let N=0;N<v;N+=1){let _=N+1===v?0:N+1;f[g]=T+N,f[g+1]=T+v+N,f[g+2]=T+v+_,f[g+3]=T+N,f[g+4]=T+v+_,f[g+5]=T+_,g+=6}}let x=w+m*v,A=x-v;for(let S=0;S<v;S+=1){let T=S+1===v?0:S+1;f[g]=x,f[g+1]=w+T,f[g+2]=w+S,f[g+3]=x+1,f[g+4]=A+S,f[g+5]=A+T,g+=6}}),{samples:i,segments:c,indices:f,shape:d,kept:s,sampleCount:r,vertexCount:a,indexCount:n}}var Ms=(t,e)=>[t[0]-e[0],t[1]-e[1],t[2]-e[2]],ks=(t,e)=>t[0]*e[0]+t[1]*e[1]+t[2]*e[2],Pf=(t,e)=>[t[1]*e[2]-t[2]*e[1],t[2]*e[0]-t[0]*e[2],t[0]*e[1]-t[1]*e[0]],mn=(t,e)=>[t[0]*e,t[1]*e,t[2]*e],yn=t=>{let e=Math.hypot(t[0],t[1],t[2]);return e>1e-12?mn(t,1/e):[0,0,1]};function qo(t){let e=t.length;return t.map((s,r)=>yn(Ms(t[Math.min(r+1,e-1)],t[Math.max(r-1,0)])))}function Ff(t){let e=Math.abs(t[0]),s=Math.abs(t[1]),r=Math.abs(t[2]),a=e<=s&&e<=r?[1,0,0]:s<=r?[0,1,0]:[0,0,1];return yn(Pf(t,a))}function Lf(t){let e=qo(t),s=[Ff(e[0])];for(let r=0;r+1<t.length;r+=1){let a=Ms(t[r+1],t[r]),n=ks(a,a),i=s[r];if(n<1e-24){s.push(i);continue}let o=Ms(i,mn(a,2/n*ks(a,i))),c=Ms(e[r],mn(a,2/n*ks(a,e[r]))),l=Ms(e[r+1],c),d=ks(l,l);s.push(yn(d<1e-24?o:Ms(o,mn(l,2/d*ks(l,o)))))}return s}function Rx({samplesMm:t,box:e}){let s=yn([t[3]-t[0],t[4]-t[1],t[5]-t[2]]),r=Ff(s),a=Ms(e.acrossMm,t);return Math.atan2(ks(a,Pf(s,r)),ks(a,r))}var Xo=4294967295,Nx=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],Cx=`
struct Segment { start: u32, count: u32, vertexStart: u32, color: u32, radius: f32, ring: u32, half: f32, turn: f32 }; // half: a box's other half size, 0 for a tube
struct Vertex { position: vec4f, normal: vec4f, surface: vec4f }; // surface: along, cos, sin, radius (scene units)
`,Bx=`${Cx}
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
`,Ox=`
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
`,Px=`
struct Globals { viewProjection: mat4x4f, inverseViewProjection: mat4x4f, light: vec4f, time: vec4f };
@group(0) @binding(0) var<uniform> globals: Globals;
struct Out { @builtin(position) position: vec4f, @location(0) @interpolate(flat) tube: u32 };
@vertex fn vs(@location(0) position: vec4f) -> Out {
  return Out(globals.viewProjection * vec4f(position.xyz, 1.0), bitcast<u32>(position.w));
}
@fragment fn fs(input: Out) -> @location(0) vec2u { return vec2u(${Xo}u, input.tube + 1u); }
`,jf=160,Wo=48,Fx=Object.freeze({braid:1,tape:2,"heat-shrink":3,conduit:4,sleeve:5}),vn=class{constructor(e){this.host=e,this.device=e.device,this.counts={segments:0,samples:0,vertices:0,indices:0},this.dirty=!1,this.kept=[];let s=this.device,r=s.createShaderModule({label:"harness-tubes-compute",code:Bx});this.computeLayout=s.createBindGroupLayout({label:"harness-tubes-compute",entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:"read-only-storage"}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:"read-only-storage"}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:"storage"}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:"storage"}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:"uniform"}}]});let a=s.createPipelineLayout({bindGroupLayouts:[this.computeLayout]});this.framesPipeline=s.createComputePipeline({layout:a,compute:{module:r,entryPoint:"framesMain"}}),this.ringsPipeline=s.createComputePipeline({layout:a,compute:{module:r,entryPoint:"ringsMain"}});let n=s.createShaderModule({label:"harness-tubes-draw",code:Ox});this.drawLayout=s.createBindGroupLayout({label:"harness-tubes-draw",entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}}]}),this.drawModule=n,this.drawPipelineLayout=s.createPipelineLayout({bindGroupLayouts:[this.drawLayout]}),this.drawPipelines=new Map,this.drawPipeline=this.pipelineFor(e.sampleCount,!0),this.tubeSpans=[],this.opaqueRuns=[],this.translucentRuns=[],this.globals=s.createBuffer({label:"harness-tubes-globals",size:jf,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.countBuffer=s.createBuffer({label:"harness-tubes-counts",size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.buffers={},this.capacity={samples:0,segments:0,vertices:0,indices:0},this.globalScratch=new Float32Array(jf/4)}pipelineFor(e,s){let r=`${e}:${s?1:0}`,a=this.drawPipelines.get(r);return a||(a=this.device.createRenderPipeline({label:`harness-tubes-${e}x-${s?"opaque":"blend"}`,layout:this.drawPipelineLayout,vertex:{module:this.drawModule,entryPoint:"vs",buffers:[{arrayStride:Wo,attributes:[{shaderLocation:0,offset:0,format:"float32x4"},{shaderLocation:1,offset:16,format:"float32x4"},{shaderLocation:2,offset:32,format:"float32x4"}]}]},fragment:{module:this.drawModule,entryPoint:"fs",targets:[{format:this.host.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"}}}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:this.host.depthStencilState(null,s),multisample:{count:e}}),this.drawPipelines.set(r,a)),a}prewarmInteractive(){this.host.sampleCount<=1||this.drawPipelines.has("1:1")||(this.pipelineFor(1,!0),this.pipelineFor(1,!1))}ensure(e,s,r){let a=this.buffers[e];return a&&a.size>=s?!1:(a?.destroy(),this.buffers[e]=this.device.createBuffer({label:`harness-tubes-${e}`,size:Math.max(256,Math.ceil(s*1.5/4)*4),usage:r}),!0)}setTubes(e,s){let r=Of(e,this.shape);if(this.shape=r.shape,this.kept=r.kept.map(c=>e[c]),this.counts={segments:r.kept.length,samples:r.sampleCount,vertices:r.vertexCount,indices:r.indexCount},this.tubeSpans=[],this.opaqueRuns=[],this.translucentRuns=[],!this.counts.segments){this.dirty=!1;return}let a=0;for(let c of this.kept){let l=Math.floor(c.samplesMm.length/3),d=Ho(l,c.ring);this.tubeSpans.push({firstIndex:a,indexCount:d}),a+=d}let n=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,i=!1;i=this.ensure("samples",r.samples.byteLength,n)||i,i=this.ensure("segments",r.segments.byteLength,n)||i,i=this.ensure("frames",r.samples.byteLength,GPUBufferUsage.STORAGE)||i,i=this.ensure("vertices",this.counts.vertices*Wo,GPUBufferUsage.STORAGE|GPUBufferUsage.VERTEX)||i,r.indices&&this.ensure("indices",r.indices.byteLength,GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST);let o=this.device.queue;o.writeBuffer(this.buffers.samples,0,r.samples),o.writeBuffer(this.buffers.segments,0,r.segments),r.indices&&o.writeBuffer(this.buffers.indices,0,r.indices),o.writeBuffer(this.countBuffer,0,new Uint32Array([this.counts.segments,this.counts.samples,this.counts.vertices,0])),(i||!this.computeGroup)&&(this.computeGroup=this.device.createBindGroup({layout:this.computeLayout,entries:["samples","segments","frames","vertices"].map((c,l)=>({binding:l,resource:{buffer:this.buffers[c]}})).concat([{binding:4,resource:{buffer:this.countBuffer}}])})),this.setColors(s),this.dirty=!0}setColors(e){if(!this.counts.segments)return;let s=new Float32Array(this.counts.segments*8),r=[],a=[],n=(i,o)=>{let c=i[i.length-1];c&&c.firstIndex+c.indexCount===o.firstIndex?c.indexCount+=o.indexCount:i.push({firstIndex:o.firstIndex,indexCount:o.indexCount})};this.kept.forEach((i,o)=>{let c=e(i);s.set(c,o*8),s[o*8+4]=Fx[i.pattern]??0,s[o*8+5]=i.box?1:0;let l=this.tubeSpans[o];l&&n((c[3]??1)<.999?a:r,l)}),this.opaqueRuns=r,this.translucentRuns=a,(this.ensure("colors",s.byteLength,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST)||!this.drawGroup||this.drawGroupColors!==this.buffers.colors)&&(this.drawGroup=this.device.createBindGroup({layout:this.drawLayout,entries:[{binding:0,resource:{buffer:this.globals}},{binding:1,resource:{buffer:this.buffers.colors}}]}),this.drawGroupColors=this.buffers.colors),this.device.queue.writeBuffer(this.buffers.colors,0,s)}encodeCompute(e){if(!this.dirty||!this.counts.segments)return;let s=e.beginComputePass({label:"harness-tubes"});s.setBindGroup(0,this.computeGroup),s.setPipeline(this.framesPipeline),s.dispatchWorkgroups(Math.ceil(this.counts.segments/64)),s.setPipeline(this.ringsPipeline),s.dispatchWorkgroups(Math.ceil(this.counts.vertices/64)),s.end(),this.dirty=!1}writeGlobals(e,s){let r=this.globalScratch;r.fill(0),r.set(e,0),r.set(gn(Array.from(e,Number))??Nx,16),r.set([.35,-.45,.82,0],32),r[36]=s,this.device.queue.writeBuffer(this.globals,0,r)}drawPick(e,s,r){if(!(!this.counts.segments||this.dirty)){if(this.writeGlobals(s,0),!this.pickPipeline){let a=this.device.createShaderModule({label:"harness-tubes-pick",code:Px});this.pickPipeline=this.device.createRenderPipeline({label:"harness-tubes-pick",layout:this.drawPipelineLayout,vertex:{module:a,entryPoint:"vs",buffers:[{arrayStride:Wo,attributes:[{shaderLocation:0,offset:0,format:"float32x4"}]}]},fragment:{module:a,entryPoint:"fs",targets:[{format:r}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:this.host.depthStencilState()})}e.setPipeline(this.pickPipeline),e.setBindGroup(0,this.drawGroup),e.setVertexBuffer(0,this.buffers.vertices),e.setIndexBuffer(this.buffers.indices,"uint32");for(let a of this.opaqueRuns)e.drawIndexed(a.indexCount,1,a.firstIndex)}}draw(e,s,r=0){if(!this.counts.segments)return 0;this.writeGlobals(s,r);let a=this.host.activeSampleCount||this.host.sampleCount;if(e.setBindGroup(0,this.drawGroup),e.setVertexBuffer(0,this.buffers.vertices),e.setIndexBuffer(this.buffers.indices,"uint32"),this.opaqueRuns.length){e.setPipeline(this.pipelineFor(a,!0));for(let n of this.opaqueRuns)e.drawIndexed(n.indexCount,1,n.firstIndex)}if(this.translucentRuns.length){e.setPipeline(this.pipelineFor(a,!1));for(let n of this.translucentRuns)e.drawIndexed(n.indexCount,1,n.firstIndex)}return this.counts.indices/3}gpuMemoryBytes(){return Object.values(this.buffers).reduce((e,s)=>e+s.size,0)}dispose(){for(let e of Object.values(this.buffers))e.destroy();this.globals.destroy(),this.countBuffer.destroy(),this.buffers={}}};var Lx=[0,0,0,1,1,1],wn=class t{static async create(e){return new t(await cs.create(e))}constructor(e){this.host=e,this.canvas=e.canvas,this.device=e.device,e.alwaysInstanced=!0,e.setOccurrences([]),this.assets=new Map,this.order=[],this.frameStats={triangles:0,draws:0},this.lodThresholds={...os},this.tubes=null,this.tubeVersion=0}setTubes(e,s){!e.length&&!this.tubes||(this.tubes??=new vn(this.host),this.tubes.setTubes(e,s),this.tubeVersion+=1)}setTubeColors(e){this.tubes?.setColors(e),this.tubeVersion+=1}asset(e){let s=this.assets.get(e);return s||(s=new cs(this.canvas,this.device,{shareFrom:this.host}),s.setLodThresholds(this.lodThresholds),this.assets.set(e,s)),s}standIn(e,s){let r=this.asset(e);return r.standIn||(r.standIn=!0,r.setBoardBounds(Lx),r.setLodOverride(Cu)),r.boxColor=[...s],r}removeAsset(e){let s=this.assets.get(e);s&&(s.dispose(),this.assets.delete(e))}get renderers(){return this.order.map(e=>this.assets.get(e)).filter(Boolean)}setOccurrences(e){this.order=[...e.keys()].filter(r=>this.assets.has(r));for(let[r,a]of this.assets)e.has(r)||a.setOccurrences([]);for(let r of this.order)this.assets.get(r).setOccurrences(e.get(r));let s=0;for(let r of this.renderers)r.occurrenceBase=s,s+=r.occurrenceCount;this.occurrenceCount=s}locate(e){for(let s of this.renderers){let r=e-s.occurrenceBase;if(r>=0&&r<s.occurrenceCount)return{renderer:s,local:r}}return null}keyOf(e){let s=this.locate(e);return s?s.renderer.occurrenceKeys[s.local]??null:null}setSelectedOccurrence(e){let s=e>=0?this.locate(e):null;for(let r of this.renderers)r.selectedOccurrence=!r.standIn&&s?.renderer===r?s.local:-1}resize(){this.host.resize()}render(e,s,{interactive:r=!1}={}){let a=this.host;a.resize();let n=this.renderers.filter(m=>m.occurrenceCount>0),i=new Map(n.map(m=>[m,{...s(m),interactive:!!r}])),o=$o(e.viewport,this.canvas),c=n.filter(m=>i.get(m).xray&&!i.get(m).quiet).length;for(let[m,v]of i)r&&c&&(v.faintFaces=Dx(c)),Df(m,v),m.analytic&&(m.analytic.viewport=o);let l=!!(r&&a.sampleCount>1&&(a.pickDepthView||a.pickDepth)&&n.every(m=>!m.meshOverlay?.shown&&!m.relief?.ready&&!m.analytic?.arrows)),d=a.activeSampleCount,f=n.map(m=>m.activeSampleCount),p=l?1:a.sampleCount;a.activeSampleCount=p;for(let m of n)m.activeSampleCount=p;let y=this.device.createCommandEncoder(),g=n.filter(m=>m.encodeCull(y,e));this.tubes?.encodeCompute(y);let u=0,b=0;try{let m=y.beginRenderPass({colorAttachments:[a.colorAttachment(a.context.getCurrentTexture().createView())],depthStencilAttachment:a.depthAttachment()});Uf(m,e.viewport,this.canvas);let v=n.some(w=>i.get(w).xray);for(let w of v?zx(n,e.matrix):n){let x=w.encodeDraws(m,e,v?{...i.get(w),deferNets:!0}:i.get(w));u+=x.triangles,b+=x.draws}if(v)for(let w of n)b+=w.encodeNets(m,e,i.get(w));this.tubes?.counts.segments&&(u+=this.tubes.draw(m,e.matrix,performance.now()/1e3),b+=1),m.end()}finally{a.activeSampleCount=d;for(let m=0;m<n.length;m+=1)n[m].activeSampleCount=f[m]}this.device.queue.submit([y.finish()]);for(let m of g)m.readCullCounts();this.frameStats={triangles:Math.round(u),draws:b};let h=r?[]:n.filter(m=>i.get(m).highlight);for(let m of h)m.renderHighlight({...i.get(m),panels:[e]},a);c||a.highlightPass?.destroyTargets()}pick(e,s,r,a){let n=this.host.pickSerial.then(()=>this.performPick(e,s,r,a));return this.host.pickSerial=n.catch(()=>0),n}async performPick(e,s,r,a){let n=this.host;n.resize();let i=Math.max(0,Math.min(this.canvas.width-1,Math.floor(s))),o=Math.max(0,Math.min(this.canvas.height-1,Math.floor(r))),c=[];for(let h of this.renderers){if(h.occurrenceCount===0)continue;let m=a(h);Df(h,m),h.analytic&&(h.analytic.viewport=$o(e.viewport,this.canvas)),h.picksBody(m)&&c.push({kind:"body",renderer:h,draw:v=>h.encodeBodyPick(v,e,m)}),c.push({kind:"asset",renderer:h,draw:v=>h.encodePick(v,e,m)})}this.tubes?.counts.segments&&c.push({kind:"tube",renderer:null,draw:h=>this.tubes.drawPick(h,e.matrix,n.pickTexture.format)});let l=await this.pickTexels(e,i,o,c),d=Ux(l);if(d<0)return{occurrenceIndex:-1,occurrenceKey:null,featureId:0,kind:"empty",renderer:null,standIn:!1};let{kind:f,renderer:p}=c[d],[y,g]=l[d];if(f==="tube"){let h=y===Xo?this.tubes.kept[g-1]??null:null;return{occurrenceIndex:-1,occurrenceKey:null,featureId:0,kind:h?"tube":"empty",tube:h,renderer:null,standIn:!1}}if(f==="body")return{occurrenceIndex:p.occurrenceBase,occurrenceKey:p.occurrenceKeys[0]??null,featureId:0,kind:"board",renderer:p,standIn:!1};let u=n.decodePickTexel(y,g,p),b=u.occurrenceIndex-p.occurrenceBase;return{...u,occurrenceKey:b>=0?p.occurrenceKeys[b]??null:p.occurrenceKeys[0]??null,renderer:p,standIn:!!p.standIn}}async pickTexels(e,s,r,a){if(!a.length)return[];let n=this.host,i=this.device.createCommandEncoder({label:"scene-pick"}),o=this.device.createBuffer({label:"pick-readback",size:256*a.length,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ}),c=n.pickTexture.createView();a.forEach((l,d)=>{let f=i.beginRenderPass({colorAttachments:[{view:c,clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{...n.depthAttachment(!0),depthLoadOp:d?"load":"clear",depthStoreOp:"store"}});Uf(f,e.viewport,this.canvas),f.setScissorRect(s,r,1,1),l.draw(f),f.end(),i.copyTextureToBuffer({texture:n.pickTexture,origin:{x:s,y:r}},{buffer:o,offset:256*d,bytesPerRow:256},{width:1,height:1})}),this.device.queue.submit([i.finish()]);try{await o.mapAsync(GPUMapMode.READ);let l=new DataView(o.getMappedRange());return a.map((d,f)=>[l.getUint32(256*f,!0),l.getUint32(256*f+4,!0)])}finally{o.mapState==="mapped"&&o.unmap(),o.destroy()}}gpuMemoryBytes(){let e=0;for(let s of this.renderers)e+=s.gpuMemoryBytes();return e+=this.tubes?.gpuMemoryBytes()||0,e+=this.host.arenaSlackBytes(),e-Math.max(0,this.renderers.length-1)*this.canvas.width*this.canvas.height*12}gpuMemoryBreakdown(){let e={};for(let[s,r]of this.assets){let a=r.gpuMemoryBreakdown();delete a.targets,e[s]=a}return{assets:e,targets:this.canvas.width*this.canvas.height*12,arena:this.host.arenaStats()}}setLodThresholds(e){this.lodThresholds=Ja({...this.lodThresholds,...e});for(let s of this.assets.values())s.setLodThresholds(this.lodThresholds);return{...this.lodThresholds}}cullCounts(){let e={full:0,board:0,body:0,box:0,culled:0};for(let s of this.renderers)if(s.occurrenceCount)for(let r of Object.keys(e))e[r]+=s.cullCounts[r]||0;return e}dispose(){this.tubes?.dispose(),this.tubes=null;for(let e of[...this.assets.keys()])this.removeAsset(e);this.host.dispose(),this.host.context?.unconfigure?.(),this.device.destroy?.()}},jx=12;function Dx(t){return Math.max(1,Math.floor(jx/t))}function Ux(t){return t.findLastIndex(([e])=>e!==0)}function zx(t,e){let s=r=>{let a=r.occurrenceMatrices?.[0];return a?e[3]*a[12]+e[7]*a[13]+e[11]*a[14]+e[15]:0};return t.map(r=>[s(r),r]).sort((r,a)=>a[0]-r[0]).map(([,r])=>r)}function Df(t,e){e?.layerOffsets&&t.device.queue.writeBuffer(t.layerOffsetBuffer,0,e.layerOffsets)}function $o(t,e){let s=Math.max(0,Math.min(e.width-1,Math.floor(t.x))),r=Math.max(0,Math.min(e.height-1,Math.floor(t.y))),a=Math.max(1,Math.min(e.width-s,Math.floor(t.width))),n=Math.max(1,Math.min(e.height-r,Math.floor(t.height)));return{x:s,y:r,width:a,height:n}}function Uf(t,e,s){let r=$o(e,s);t.setViewport(r.x,r.y,r.width,r.height,0,1),t.setScissorRect(r.x,r.y,r.width,r.height)}var Gx=`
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
}`,Kx=`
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
}`,Vx=`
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
}`,Hx=`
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
}`,qx=`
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
}`,Wx=`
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
}`,Xx=`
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
}`,$x=6.2,Yx=4.6,Jx=3.8,Mn=4*1024*1024,Qx=Math.floor(Mn/6),zf=Qx*6,xn=512*1024,Gf=512*1024,Kf=96,Zx=96,e1=18,Vf=96*1024*1024,t1=2,En=class t{static async create(e,s){if(!navigator.gpu)throw new Error("WebGPU is unavailable in this browser");let r=await navigator.gpu.requestAdapter({powerPreference:"high-performance"});if(!r)throw new Error("No WebGPU adapter is available");let a=await r.requestDevice(),n=await fetch(s,{cache:"default"});if(!n.ok)throw new Error(`Failed to load schematic manifest: ${n.status}`);let i=await n.json();if(!["prism.schematic_world_a0","prism.schematic_vector_a0"].includes(i.schema))throw new Error(`Unsupported schematic scene schema: ${i.schema}`);let o=i.featureTable||i.features,c=await fetch(new URL(o,s),{cache:"default"});if(!c.ok)throw new Error(`Failed to load schematic features: ${c.status}`);let l=r1(await c.json());return new t(e,a,s,i,l)}constructor(e,s,r,a,n){this.canvas=e,this.device=s,this.manifestUrl=r,this.manifest=a,this.isNativeScene=a.schema==="prism.schematic_vector_a0",this.pages=a.pages||[],this.featuresByPage=n,this.featuresById=new Map;for(let y of Object.values(n))for(let g of y)this.featuresById.set(Number(g.id),g);this.context=e.getContext("webgpu"),this.format=navigator.gpu.getPreferredCanvasFormat(),this.context.configure({device:s,format:this.format,alphaMode:"opaque"}),this.flowCanvas=null,this.flowContext=null,this.globalBuffer=s.createBuffer({size:48,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.bindGroupLayout=s.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.FRAGMENT,sampler:{type:"filtering"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"float"}}]});let i=s.createShaderModule({code:Gx});this.pagePipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.bindGroupLayout]}),vertex:{module:i,entryPoint:"vs"},fragment:{module:i,entryPoint:"fs",targets:[{format:this.format}]},primitive:{topology:"triangle-list"}}),this.edgeLayout=s.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}}]});let o=s.createShaderModule({code:Kx});this.edgePipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:o,entryPoint:"vs",buffers:[{arrayStride:8,attributes:[{shaderLocation:0,offset:0,format:"float32x2"}]}]},fragment:{module:o,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"line-list"}}),this.edgeBindGroup=s.createBindGroup({layout:this.edgeLayout,entries:[{binding:0,resource:{buffer:this.globalBuffer}}]});let c=s.createShaderModule({code:Vx});this.highlightPipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:c,entryPoint:"vs",buffers:[{arrayStride:8,attributes:[{shaderLocation:0,offset:0,format:"float32x2"}]}]},fragment:{module:c,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"line-list"}}),this.highlightBufferSize=4*1024*1024,this.highlightBuffer=s.createBuffer({size:this.highlightBufferSize,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});let l=s.createShaderModule({code:Hx});this.netFlowPipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:l,entryPoint:"vs",buffers:[{arrayStride:16,attributes:[{shaderLocation:0,offset:0,format:"float32x2"},{shaderLocation:1,offset:8,format:"float32x2"}]}]},fragment:{module:l,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"triangle-list"}}),this.netFlowBuffer=s.createBuffer({size:Gf*4,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.globalUniformScratch=new Float32Array(12),this.pageUniformScratch=new Float32Array(8),this.imageUniformScratch=new Float32Array(8),this.vectorScratch=new Float32Array(Mn),this.highlightScratch=new Float32Array(this.highlightBufferSize/4),this.netFlowScratch=new Float32Array(Gf),this.netTrackingCache=null,this.selectedIntrasheetLinkIndex=-1,this.truncatedHighlightCount=0,this.truncatedVectorCount=0,this.frameSerial=0,this.querySerial=0;let d=s.createShaderModule({code:qx});this.vectorPipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:d,entryPoint:"vs",buffers:[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:"float32x2"},{shaderLocation:1,offset:8,format:"float32x4"}]}]},fragment:{module:d,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"triangle-list"}}),this.vectorBuffer=s.createBuffer({size:Mn*4,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.vectorBuffers=[this.vectorBuffer];let f=s.createShaderModule({code:Wx});this.imagePipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.bindGroupLayout]}),vertex:{module:f,entryPoint:"vs"},fragment:{module:f,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"triangle-list"}});let p=s.createShaderModule({code:Xx});this.pickPipeline=s.createRenderPipeline({layout:s.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:p,entryPoint:"vs",buffers:[{arrayStride:12,attributes:[{shaderLocation:0,offset:0,format:"float32x2"},{shaderLocation:1,offset:8,format:"uint32"}]}]},fragment:{module:p,entryPoint:"fs",targets:[{format:"r32uint"}]},primitive:{topology:"triangle-list"}}),this.pickVertexBuffer=s.createBuffer({size:xn*12,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.pickReadBuffer=s.createBuffer({size:256,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),this.pickTexture=null,this.pickTextureSize=[0,0],this.pickPending=!1,this.vectorChunks=new Map,this.failedVectorChunks=new Map,this.nativeDetailState=new Map,this.domDetailPageIds=new Set,this.nativeDetailThresholds=new Map,this.residentVectorBytes=0,this.sampler=s.createSampler({magFilter:"linear",minFilter:"linear",mipmapFilter:"linear"}),this.placeholder=this.createSolidTexture([245,247,249,255]),this.pageResources=new Map,this.imageResources=new Map,this.loading=new Map,this.selectedPageId="",this.selectedFeatureId=0,this.activeNetUid="",this.showHierarchy=!0,this.downloadedBytes=0,this.world=a.worldBoundsMm,this.center=[(this.world.minX+this.world.maxX)/2,(this.world.minY+this.world.maxY)/2],this.scale=Math.max((this.world.maxX-this.world.minX)/900,(this.world.maxY-this.world.minY)/650,.1)*1.16,this.edgeBuffer=this.createEdgeBuffer();for(let y of this.pages)this.createPageResource(y)}createSolidTexture(e){let s=this.device.createTexture({size:[1,1],format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});return this.device.queue.writeTexture({texture:s},new Uint8Array(e),{bytesPerRow:4},[1,1]),s}createPageResource(e){let s=this.device.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),r={page:e,uniform:s,texture:this.placeholder,textureWidth:0,svgBlob:null,bindGroup:null};this.pageResources.set(e.id,r),this.updateBindGroup(r)}createImageResource(e){let s=this.device.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),r={path:e,uniform:s,texture:this.placeholder,loaded:!1,bindGroup:null};return this.imageResources.set(e,r),this.updateBindGroup(r),r}updateBindGroup(e){e.bindGroup=this.device.createBindGroup({layout:this.bindGroupLayout,entries:[{binding:0,resource:{buffer:this.globalBuffer}},{binding:1,resource:{buffer:e.uniform}},{binding:2,resource:this.sampler},{binding:3,resource:e.texture.createView()}]})}async loadImageTexture(e){let s=this.imageResources.get(e)||this.createImageResource(e);if(s.loaded)return s;let r=`image:${e}`;if(this.loading.has(r))return this.loading.get(r);let a=(async()=>{try{let n=await fetch(new URL(e,this.manifestUrl),{cache:"default"});if(!n.ok)throw new Error(`Failed to load schematic image ${e}: ${n.status}`);let i=await n.blob(),o=await createImageBitmap(i),c=this.device.createTexture({size:[o.width,o.height],format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});this.device.queue.copyExternalImageToTexture({source:o},{texture:c},[o.width,o.height]),o.close(),s.texture!==this.placeholder&&s.texture.destroy(),s.texture=c,s.loaded=!0,this.updateBindGroup(s)}finally{this.loading.delete(r)}return s})();return this.loading.set(r,a),a}createEdgeBuffer(){let e=new Map(this.pages.map(n=>[n.id,n])),s=[];for(let n of this.manifest.edges||[]){let i=e.get(n.source),o=e.get(n.target);!i||!o||s.push(i.worldX+i.widthMm/2,i.worldY+i.heightMm,o.worldX+o.widthMm/2,o.worldY)}let r=new Float32Array(s);if(!r.length)return null;let a=this.device.createBuffer({size:r.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});return this.device.queue.writeBuffer(a,0,r),{buffer:a,count:r.length/2}}resize(){let e=Math.min(devicePixelRatio||1,2),s=Math.max(1,Math.floor(this.canvas.clientWidth*e)),r=Math.max(1,Math.floor(this.canvas.clientHeight*e));(this.canvas.width!==s||this.canvas.height!==r)&&(this.canvas.width=s,this.canvas.height=r),this.flowCanvas&&(this.flowCanvas.width!==s||this.flowCanvas.height!==r)&&(this.flowCanvas.width=s,this.flowCanvas.height=r)}setFlowOverlayCanvas(e){e&&(this.flowCanvas=e,this.flowContext=e.getContext("webgpu"),this.flowContext.configure({device:this.device,format:this.format,alphaMode:"premultiplied"}))}writeGlobals(){let e=this.globalUniformScratch;e[0]=this.center[0],e[1]=this.center[1],e[2]=this.scale,e[3]=performance.now()*.001,e[4]=this.canvas.width,e[5]=this.canvas.height,this.device.queue.writeBuffer(this.globalBuffer,0,e)}pagePixelWidth(e){return e.widthMm/this.scale}pageSourcePixelsPerMm(e){let s=this.pagePixelWidth(e)/Math.max(1,e.sourceWidthMm||e.widthMm),r=e.heightMm/this.scale/Math.max(1,e.sourceHeightMm||e.heightMm);return Math.min(s,r)}pageNativeDetailThresholds(e){let s=this.nativeDetailThresholds.get(e.id);if(s)return s;let r=Math.max(1,e.sourceWidthMm||e.widthMm),a=Math.max(1,e.sourceHeightMm||e.heightMm),n=r*a,i=Math.max(0,e.featureCount||e.featureIds?.length||0)/Math.max(1,n),o=fe(1-i*72,.84,1.08),c=fe(Math.sqrt(Math.max(r,a)/Math.max(1,Math.min(r,a)))/1.18,.92,1.14),l=fe($x*o*c,5,7.4),d={enter:l,exit:fe(Math.min(l-1.2,Yx*o),3.8,l-.7),prefetch:fe(Math.min(l-2,Jx*o),3,l-1)};return this.nativeDetailThresholds.set(e.id,d),d}pageWantsNativeDetail(e){if(!this.pageHasNativeDetail(e))return!1;let s=this.pageSourcePixelsPerMm(e),r=this.nativeDetailState.get(e.id)===!0,a=this.pageNativeDetailThresholds(e),n=r?a.exit:a.enter,i=s>=n;return i!==r&&this.nativeDetailState.set(e.id,i),i}pageNativeDetailReady(e){if(this.domDetailPageIds.has(e.id)||!this.pageWantsNativeDetail(e))return!1;let s=this.vectorChunks.get(e.id);return!s?.loaded||!s.segments?.length&&!s.fills?.length?!1:this.visibleNativeImagesReady(e,s)}visibleNativeImagesReady(e,s){if(!s?.images?.length)return!0;let r=this.sourceViewportBounds(e,4),a=!0;for(let n of s.images){if(!Nt(n.bounds,r))continue;(this.imageResources.get(n.path)||this.createImageResource(n.path)).loaded||(a=!1,this.loadImageTexture(n.path).catch(()=>{}))}return a}visiblePages(){let e=this.canvas.width*this.scale/2,s=this.canvas.height*this.scale/2,r=this.center[0]-e,a=this.center[0]+e,n=this.center[1]-s,i=this.center[1]+s;return this.pages.filter(o=>o.worldX+o.widthMm>=r&&o.worldX<=a&&o.worldY+o.heightMm>=n&&o.worldY<=i)}worldViewportBounds(e=0){let s=this.canvas.width*this.scale/2,r=this.canvas.height*this.scale/2;return[this.center[0]-s-e,this.center[1]-r-e,this.center[0]+s+e,this.center[1]+r+e]}sourceViewportBounds(e,s=2.5){let r=this.worldViewportBounds(this.scale*8),a=(r[0]-e.worldX)/e.widthMm*e.sourceWidthMm-s,n=(r[1]-e.worldY)/e.heightMm*e.sourceHeightMm-s,i=(r[2]-e.worldX)/e.widthMm*e.sourceWidthMm+s,o=(r[3]-e.worldY)/e.heightMm*e.sourceHeightMm+s;return[Math.max(-s,Math.min(a,i)),Math.max(-s,Math.min(n,o)),Math.min(e.sourceWidthMm+s,Math.max(a,i)),Math.min(e.sourceHeightMm+s,Math.max(n,o))]}render(){this.frameSerial+=1,this.resize(),this.writeGlobals();let e=this.visiblePages(),s=this.device.createCommandEncoder(),r=s.beginRenderPass({colorAttachments:[{view:this.context.getCurrentTexture().createView(),clearValue:{r:.045,g:.055,b:.073,a:1},loadOp:"clear",storeOp:"store"}]});this.showHierarchy&&this.edgeBuffer&&(r.setPipeline(this.edgePipeline),r.setBindGroup(0,this.edgeBindGroup),r.setVertexBuffer(0,this.edgeBuffer.buffer),r.draw(this.edgeBuffer.count)),r.setPipeline(this.pagePipeline);for(let i of e){let o=this.pageResources.get(i.id),c=this.activeNetUid&&i.netUids.includes(this.activeNetUid),l=this.domDetailPageIds.has(i.id),d=!l&&this.pageNativeDetailReady(i),f=this.pageUniformScratch;f[0]=i.worldX,f[1]=i.worldY,f[2]=i.widthMm,f[3]=i.heightMm,f[4]=i.id===this.selectedPageId?1:0,f[5]=c?1:0,f[6]=this.activeNetUid?1:0,f[7]=d||l?1:0,this.device.queue.writeBuffer(o.uniform,0,f),r.setBindGroup(0,o.bindGroup),r.draw(6);let p=fe(Math.ceil(this.pagePixelWidth(i)*1.3/512)*512,512,6144);o.textureWidth<p*.82&&this.loadPageTexture(i,p).catch(()=>{})}this.scheduleVisibleVectorLoads(e),this.drawVisibleImages(r,e),this.drawVisibleVectors(r,e);let a=this.writeNetTrackingOverlay();a&&!this.flowContext&&(r.setPipeline(this.netFlowPipeline),r.setBindGroup(0,this.edgeBindGroup),r.setVertexBuffer(0,this.netFlowBuffer),r.draw(a));let n=this.writeNetHighlights(e);return n&&(r.setPipeline(this.highlightPipeline),r.setBindGroup(0,this.edgeBindGroup),r.setVertexBuffer(0,this.highlightBuffer),r.draw(n)),r.end(),this.device.queue.submit([s.finish()]),this.renderFlowOverlay(a),this.evictVectorChunks(e),e}renderFlowOverlay(e){if(!this.flowContext)return;let s=this.device.createCommandEncoder(),r=s.beginRenderPass({colorAttachments:[{view:this.flowContext.getCurrentTexture().createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}]});e&&(r.setPipeline(this.netFlowPipeline),r.setBindGroup(0,this.edgeBindGroup),r.setVertexBuffer(0,this.netFlowBuffer),r.draw(e)),r.end(),this.device.queue.submit([s.finish()])}drawVisibleImages(e,s){if(!this.isNativeScene)return;let r=!1;for(let a of s){if(this.domDetailPageIds.has(a.id)||!this.pageNativeDetailReady(a))continue;let n=this.vectorChunks.get(a.id);if(!n?.images?.length)continue;let i=this.sourceViewportBounds(a,4);for(let o of n.images){if(!Nt(o.bounds,i))continue;let c=this.imageResources.get(o.path)||this.createImageResource(o.path);c.loaded||this.loadImageTexture(o.path).catch(()=>{});let l=o.worldOrigin||this.sourceToWorld(a,[o.xMm,o.yMm]),d=o.worldSize||this.sourceSizeToWorld(a,o.widthMm,o.heightMm),f=this.imageUniformScratch;f[0]=l[0],f[1]=l[1],f[2]=d[0],f[3]=d[1],f[4]=0,f[5]=0,f[6]=0,f[7]=0,this.device.queue.writeBuffer(c.uniform,0,f),r||(e.setPipeline(this.imagePipeline),r=!0),e.setBindGroup(0,c.bindGroup),e.draw(6)}}}drawVisibleVectors(e,s){if(!this.isNativeScene)return 0;let r=this.vectorScratch,a=0,n=0,i=0,o=0,c=!1,l=()=>{if(!a)return;let f=this.vectorBuffers[o];f||(f=this.device.createBuffer({size:Mn*4,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.vectorBuffers.push(f)),this.device.queue.writeBuffer(f,0,r,0,a),c||(e.setPipeline(this.vectorPipeline),e.setBindGroup(0,this.edgeBindGroup),c=!0);let p=Math.floor(a/6);e.setVertexBuffer(0,f),e.draw(p),i+=p,o+=1,a=0},d=f=>f>zf||f>r.length?(n+=1,!1):((a+f>zf||a+f>r.length)&&l(),!0);for(let f of s){if(this.domDetailPageIds.has(f.id)||!this.pageHasNativeDetail(f))continue;let p=this.vectorChunks.get(f.id);if(!p?.segments?.length&&!p?.fills?.length||!this.pageNativeDetailReady(f))continue;p.lastUsedFrame=this.frameSerial;let y=this.sourceViewportBounds(f),g=qf(p.spatial,y);for(let u of g.fills){if(!Nt(u.bounds,y)||!d(18))continue;let b=this.featuresById.get(u.featureId),h=this.activeNetUid&&b?.netUid===this.activeNetUid,v=this.selectedFeatureId===u.featureId?[.24,.58,1,1]:h?[.06,1,.24,1]:this.activeNetUid&&Tr(b)?Yf(b,u.kind,u.color):Zo(b,u.kind,u.color),w=u.worldPoints||u.points.map(x=>this.sourceToWorld(f,x));a=w1(r,a,w[0],w[1],w[2],v)}for(let u of g.segments){if(!Nt(u.bounds,y))continue;let b=this.featuresById.get(u.featureId),h=this.activeNetUid&&b?.netUid===this.activeNetUid,m=this.selectedFeatureId===u.featureId,v=m?[.24,.58,1,1]:h?[.06,1,.24,1]:this.activeNetUid&&Tr(b)?Yf(b,u.kind,u.color):Zo(b,u.kind,u.color),w=this.segmentWorldWidth(f,u,b,h||m);for(let x of this.visibleSegmentParts(f,u,b)){if(!d(36))continue;let A=x.worldA||this.sourceToWorld(f,x.a),S=x.worldB||this.sourceToWorld(f,x.b);a=v1(r,a,A,S,w,v)}}}return l(),this.truncatedVectorCount=n,this.vectorTruncated=n>0,this.lastVectorVertices=i,this.lastVectorChunks=o,i}pageHasNativeDetail(e){return this.isNativeScene?e?.nativeDetail?.enabled!==!1:!1}scheduleVisibleVectorLoads(e){if(!this.isNativeScene)return;let s=[...this.vectorChunks.values()].filter(n=>n?.promise&&!n.loaded).length,r=Math.max(0,t1-s);if(!r)return;let a=e.filter(n=>!this.domDetailPageIds.has(n.id)).filter(n=>this.pageHasNativeDetail(n)&&this.pageSourcePixelsPerMm(n)>=this.pageNativeDetailThresholds(n).prefetch).filter(n=>!this.vectorChunks.get(n.id)?.loaded&&!this.vectorChunks.get(n.id)?.promise).sort((n,i)=>{let o=Math.hypot(n.worldX+n.widthMm/2-this.center[0],n.worldY+n.heightMm/2-this.center[1]),c=Math.hypot(i.worldX+i.widthMm/2-this.center[0],i.worldY+i.heightMm/2-this.center[1]);return o-c});for(let n of a)if(this.loadPageVectors(n).catch(()=>{}),r-=1,!r)break}featurePrimitiveBounds(e,s){let r=this.vectorChunks.get(e.id);if(!r?.segments?.length&&!r?.fills?.length)return null;let a=[],n=[];for(let i of r.segments||[])i.featureId===s&&(a.push(i.a[0],i.b[0]),n.push(i.a[1],i.b[1]));for(let i of r.fills||[])if(i.featureId===s)for(let o of i.points||[])a.push(o[0]),n.push(o[1]);return a.length?[Math.min(...a),Math.min(...n),Math.max(...a),Math.max(...n)]:null}symbolClipBounds(e){if(this._symbolClipBounds||(this._symbolClipBounds=new Map),this._symbolClipBounds.has(e.id))return this._symbolClipBounds.get(e.id);let s=(this.featuresByPage[e.id]||[]).filter(r=>r?.kind==="symbol_body"&&r.boundsMm&&!String(r.sourceId||"").includes(":overplot")).map(r=>{let a=this.featurePrimitiveBounds(e,r.id)||r.boundsMm;return[a[0]-.02,a[1]-.02,a[2]+.02,a[3]+.02]}).filter(r=>{let a=r[2]-r[0],n=r[3]-r[1];return Math.max(a,n)<=12&&a*n<=80});return this._symbolClipBounds.set(e.id,s),s}visibleSegmentParts(e,s,r){if(s._visibleParts)return s._visibleParts;let a=String(r?.kind||""),n=String(r?.semanticRole||"");if(a!=="wire"&&n!=="wire")return s._visibleParts=[s],s._visibleParts;let i=[s];for(let o of this.symbolClipBounds(e)){let c=[];for(let l of i)c.push(...k1(l,o));if(i=c,!i.length)break}for(let o of i)o.worldA=Ds(e,o.a),o.worldB=Ds(e,o.b);return s._visibleParts=i,s._visibleParts}netTrackingSegments(){if(!this.activeNetUid)return{netUid:"",anchorsByPage:new Map,segments:[],intrasheetSegments:[]};let e=Number(this.selectedFeatureId||0),s=String(this.selectedFeatureKey||""),r=String(this.selectedSourceId||"");if(this.netTrackingCache?.netUid===this.activeNetUid&&this.netTrackingCache?.selectedFeatureId===e&&this.netTrackingCache?.selectedFeatureKey===s&&this.netTrackingCache?.selectedSourceId===r)return this.netTrackingCache;this.selectedIntrasheetLinkIndex=-1;let a=new Map(this.pages.map(g=>[g.id,g])),n=this.manifest.netToPages?.[this.activeNetUid]||[],i=n.length?n.map(g=>a.get(g)).filter(Boolean):this.pages.filter(g=>g.netUids?.includes(this.activeNetUid)),o=new Map;for(let g of i.slice(0,Zx)){let u=this.netTrackingAnchorsForPage(g);u.length&&o.set(g.id,u)}let c=[],l=[];for(let[g,u]of o){let b=Xf(b1(u),"intrasheet",g);c.push(...b),l.push(...b)}let d=[...o.entries()].map(([g,u])=>g1(a.get(g),u,{featureId:e,stableKey:s,sourceId:r})).filter(Boolean);c.push(...Xf(d,"intersheet",""));let f=l.map((g,u)=>({...g,intrasheetIndex:u})),p=0,y=c.map((g,u)=>{if(g.type!=="intrasheet")return{...g,id:u};let b=p;return p+=1,{...g,id:u,intrasheetIndex:b}});return this.netTrackingCache={netUid:this.activeNetUid,selectedFeatureId:e,selectedFeatureKey:s,selectedSourceId:r,anchorsByPage:o,segments:y,intrasheetSegments:f},this.selectedIntrasheetLinkIndex>=this.netTrackingCache.intrasheetSegments.length&&(this.selectedIntrasheetLinkIndex=-1),this.netTrackingCache}netTrackingAnchorsForPage(e){let s=this.featuresByPage[e.id]||[],r=[];for(let a of s){if(a.netUid!==this.activeNetUid||!a.boundsMm||!h1(a))continue;let n=a.boundsMm,i=[(n[0]+n[2])/2,(n[1]+n[3])/2],o=this.sourceToWorld(e,i);r.push({pageId:e.id,featureId:Number(a.id||0),stableKey:String(a.stableKey||""),sourceId:String(a.sourceId||a.sourceUid||a.objectId||""),kind:a.kind||a.semanticRole||"",source:i,world:o,bounds:n,priority:p1(a)})}return r.sort((a,n)=>n.priority-a.priority||a.source[1]-n.source[1]||a.source[0]-n.source[0]),r}writeNetTrackingOverlay(){let e=this.netTrackingSegments();if(this.lastNetFlowSegments=e.segments.length,this.lastNetFlowIntrasheetSegments=e.intrasheetSegments.length,!e.segments.length)return this.lastNetFlowVertices=0,0;let s=this.worldViewportBounds(this.scale*96),r=this.netFlowScratch,a=0,n=0;for(let i of e.segments){if(!Nt($f(i),s))continue;let o=i.type==="intrasheet"&&i.intrasheetIndex===this.selectedIntrasheetLinkIndex,c=o?9.5:i.type==="intersheet"?8:4.8,l=o?2:i.type==="intersheet"?1:0,d=x1(r,a,i.a,i.b,c*this.scale,l,n,this.scale);if(d!==a&&(a=d,n+=Math.hypot(i.b[0]-i.a[0],i.b[1]-i.a[1])/Math.max(this.scale,1e-6),a+24>r.length))break}return a?(this.device.queue.writeBuffer(this.netFlowBuffer,0,r,0,a),this.lastNetFlowVertices=a/4,a/4):(this.lastNetFlowVertices=0,0)}cycleNetIntrasheetLink(e=1){let s=this.netTrackingSegments();if(!s.intrasheetSegments.length)return null;let r=s.intrasheetSegments.length;this.selectedIntrasheetLinkIndex=(this.selectedIntrasheetLinkIndex+e+r)%r;let a=s.intrasheetSegments[this.selectedIntrasheetLinkIndex];if(!a)return null;let n=$f(a,14*this.scale);return this.center=[(n[0]+n[2])/2,(n[1]+n[3])/2],this.scale=Math.max((n[2]-n[0])/Math.max(1,this.canvas.width*.36),(n[3]-n[1])/Math.max(1,this.canvas.height*.3),this.scale*.35,.025),{pageId:a.pageId,segment:a}}writeNetHighlights(e){if(!this.activeNetUid)return 0;let s=this.highlightScratch,r=0,a=0;for(let n of e){let i=this.sourceViewportBounds(n,5);for(let o of this.featuresByPage[n.id]||[]){if(o.netUid!==this.activeNetUid||!o.boundsMm||!Nt(o.boundsMm,i))continue;let c=this.featureWorldBounds(n,o.boundsMm);if(r+16>s.length){a+=1;continue}s[r++]=c[0],s[r++]=c[1],s[r++]=c[2],s[r++]=c[1],s[r++]=c[2],s[r++]=c[1],s[r++]=c[2],s[r++]=c[3],s[r++]=c[2],s[r++]=c[3],s[r++]=c[0],s[r++]=c[3],s[r++]=c[0],s[r++]=c[3],s[r++]=c[0],s[r++]=c[1]}}return this.truncatedHighlightCount=a,r?(this.device.queue.writeBuffer(this.highlightBuffer,0,s,0,r),r/2):0}featureWorldBounds(e,s){return[e.worldX+s[0]/e.sourceWidthMm*e.widthMm,e.worldY+s[1]/e.sourceHeightMm*e.heightMm,e.worldX+s[2]/e.sourceWidthMm*e.widthMm,e.worldY+s[3]/e.sourceHeightMm*e.heightMm]}sourceToWorld(e,s){return[e.worldX+s[0]/e.sourceWidthMm*e.widthMm,e.worldY+s[1]/e.sourceHeightMm*e.heightMm]}sourceSizeToWorld(e,s,r){return[s/e.sourceWidthMm*e.widthMm,r/e.sourceHeightMm*e.heightMm]}async loadPageVectors(e){if(!this.pageHasNativeDetail(e)||!e.chunks?.lod2)return null;let s=this.vectorChunks.get(e.id);if(s?.loaded)return s;if(s?.promise)return s.promise;let r=(async()=>{try{let a=await fetch(new URL(e.chunks.lod2,this.manifestUrl));if(!a.ok)throw new Error(`Failed to load schematic vector chunk ${e.id}: ${a.status}`);let n=await a.json(),i=a1(n.primitives||[]);n1(e,i);let c=JSON.stringify(n).length,l={loaded:!0,segments:i.segments,fills:i.fills,images:i.images,spatial:f1(i),unsupported:n.unsupported||[],bytes:c,lastUsedFrame:this.frameSerial};return this.vectorChunks.set(e.id,l),this.failedVectorChunks.delete(e.id),this.residentVectorBytes+=c,l}catch(a){let n=this.failedVectorChunks.get(e.id)||{count:0,message:""};throw this.failedVectorChunks.set(e.id,{count:n.count+1,message:a?.message||String(a)}),this.vectorChunks.delete(e.id),a}})();return this.vectorChunks.set(e.id,{loaded:!1,promise:r,segments:[]}),r}evictVectorChunks(e){if(this.residentVectorBytes<=Vf)return;let s=new Set(e.map(a=>a.id)),r=[...this.vectorChunks.entries()].filter(([,a])=>a?.loaded).filter(([a])=>!s.has(a)&&a!==this.selectedPageId).sort((a,n)=>(a[1].lastUsedFrame||0)-(n[1].lastUsedFrame||0));for(let[a,n]of r)if(this.vectorChunks.delete(a),this.residentVectorBytes=Math.max(0,this.residentVectorBytes-(n.bytes||0)),this.residentVectorBytes<=Vf*.82)break}stats(){let e=this.visiblePages(),s=e.map(a=>this.pageSourcePixelsPerMm(a)),r=e.map(a=>this.pageNativeDetailThresholds(a).enter);return{residentVectorBytes:this.residentVectorBytes,vectorChunks:[...this.vectorChunks.values()].filter(a=>a?.loaded).length,vectorLoads:[...this.vectorChunks.values()].filter(a=>a?.promise&&!a.loaded).length,failedVectorChunks:this.failedVectorChunks.size,vectorVertices:this.lastVectorVertices||0,vectorDrawChunks:this.lastVectorChunks||0,truncatedVectors:this.truncatedVectorCount||0,nativeDetailPages:[...this.nativeDetailState.values()].filter(Boolean).length,nativePxPerMm:Number((Math.max(0,...s)||0).toFixed(2)),nativeThresholdPxPerMm:Number((r.length?Math.min(...r):0).toFixed(2)),domDetailPages:this.domDetailPageIds.size,netFlowSegments:this.lastNetFlowSegments||0,netFlowIntrasheetSegments:this.lastNetFlowIntrasheetSegments||0,netFlowVertices:this.lastNetFlowVertices||0}}setDomDetailPageIds(e){this.domDetailPageIds=new Set(e||[])}async loadPageTexture(e,s){let r=`${e.id}:${s}`;if(this.loading.has(r))return this.loading.get(r);let a=this.pageResources.get(e.id);if(!a||a.textureWidth>=s)return;let n=(async()=>{if(!a.svgBlob){let c=await fetch(new URL(s1(e),this.manifestUrl));if(!c.ok)throw new Error(`Failed to load schematic page ${e.name}: ${c.status}`);a.svgBlob=await c.blob(),this.downloadedBytes+=a.svgBlob.size}let i=a.svgBlob,o=URL.createObjectURL(i);try{let c=new Image;if(c.decoding="async",c.src=o,await c.decode(),a.textureWidth>=s)return;let l=Math.max(64,Math.round(s*e.heightMm/e.widthMm)),d=new OffscreenCanvas(s,l),f=d.getContext("2d",{alpha:!1});f.fillStyle="#ffffff",f.fillRect(0,0,s,l),f.drawImage(c,0,0,s,l);let p=await createImageBitmap(d),y=this.device.createTexture({size:[s,l],format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});this.device.queue.copyExternalImageToTexture({source:p},{texture:y},[s,l]),p.close(),a.texture!==this.placeholder&&a.texture.destroy(),a.texture=y,a.textureWidth=s,this.updateBindGroup(a)}finally{URL.revokeObjectURL(o),this.loading.delete(r)}})();return this.loading.set(r,n),n}preloadOverview(){let e=[...this.pages],s=async()=>{for(;e.length;){let r=e.shift();await this.loadPageTexture(r,512).catch(()=>{})}};return Promise.all(Array.from({length:Math.min(4,e.length)},s))}screenToWorld(e,s){let r=this.canvas.getBoundingClientRect(),a=(e-r.left)*this.canvas.width/r.width,n=(s-r.top)*this.canvas.height/r.height;return[this.center[0]+(a-this.canvas.width/2)*this.scale,this.center[1]+(n-this.canvas.height/2)*this.scale]}worldToScreen(e,s){let r=this.canvas.clientWidth/this.canvas.width,a=this.canvas.clientHeight/this.canvas.height;return[((e-this.center[0])/this.scale+this.canvas.width/2)*r,((s-this.center[1])/this.scale+this.canvas.height/2)*a]}hitPage(e,s){let[r,a]=this.screenToWorld(e,s);return[...this.pages].reverse().find(n=>r>=n.worldX&&r<=n.worldX+n.widthMm&&a>=n.worldY&&a<=n.worldY+n.heightMm)||null}async pickFeature(e,s){if(!this.isNativeScene)return this.hitFeature(e,s);let r=this.hitPage(e,s);if(!r)return null;if(!this.pageHasNativeDetail(r))return this.hitFeature(e,s);await this.loadPageVectors(r);let a=await this.gpuPickFeature(r,e,s);return a&&!Ar(a)?{page:r,feature:a,source:this.clientToSource(r,e,s),native:!0,gpu:!0}:this.hitFeature(e,s)}hitFeature(e,s){let r=this.hitPage(e,s);if(!r)return null;let[a,n]=this.clientToSource(r,e,s),i=Math.max(.45,5*this.scale*this.canvas.width/Math.max(1,this.canvas.clientWidth)*r.sourceWidthMm/r.widthMm),o=this.hitResidentVectorFeature(r,a,n,i);if(o)return{page:r,feature:o,source:[a,n],native:!0};let c=this.hitSymbolInterior(r,a,n);if(c)return{page:r,feature:c,source:[a,n],native:!0,interior:!0};let l=(this.featuresByPage[r.id]||[]).filter(d=>{if(Ar(d))return!1;let f=d.boundsMm;return f&&a>=f[0]-i&&a<=f[2]+i&&n>=f[1]-i&&n<=f[3]+i}).map(d=>({feature:d,priority:Er(d),area:Math.max(1e-4,(d.boundsMm[2]-d.boundsMm[0])*(d.boundsMm[3]-d.boundsMm[1]))})).sort((d,f)=>f.priority-d.priority||d.area-f.area);return{page:r,feature:l[0]?.feature||null,source:[a,n]}}hitSymbolInterior(e,s,r){let a=null;for(let n of this.featuresByPage[e.id]||[]){let i=String(n?.kind||"");if(i!=="symbol_body"&&i!=="symbol_instance"||String(n?.sourceId||"").includes(":overplot"))continue;let o=n.boundsMm;if(!o||s<o[0]||s>o[2]||r<o[1]||r>o[3])continue;let c=Math.max(1e-4,(o[2]-o[0])*(o[3]-o[1])),l=(i==="symbol_body"?0:1e6)+c;(!a||l<a.score)&&(a={feature:n,score:l})}return a?.feature||null}clientToSource(e,s,r){let[a,n]=this.screenToWorld(s,r);return[(a-e.worldX)/e.widthMm*e.sourceWidthMm,(n-e.worldY)/e.heightMm*e.sourceHeightMm]}ensurePickTexture(){this.pickTexture&&this.pickTextureSize[0]===this.canvas.width&&this.pickTextureSize[1]===this.canvas.height||(this.pickTexture&&this.pickTexture.destroy(),this.pickTexture=this.device.createTexture({size:[this.canvas.width,this.canvas.height],format:"r32uint",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC}),this.pickTextureSize=[this.canvas.width,this.canvas.height])}writePickVectors(e){let s=new ArrayBuffer(xn*12),r=new DataView(s),a=0,n=[];for(let i of e){let o=this.vectorChunks.get(i.id);if(!o?.segments?.length&&!o?.fills?.length&&!o?.images?.length)continue;let c=this._pickSourcePointByPage?.get(i.id),l=c?[c[0]-2.5,c[1]-2.5,c[0]+2.5,c[1]+2.5]:[0,0,i.sourceWidthMm,i.sourceHeightMm],d=qf(o.spatial,l);for(let f of d.images){if(!Nt(f.bounds,l))continue;let p=this.featuresById.get(f.featureId);!p||Ar(p)||n.push({page:i,image:f,feature:p,priority:Er(p)-5})}for(let f of d.fills){if(!Nt(f.bounds,l))continue;let p=this.featuresById.get(f.featureId);!p||Ar(p)||n.push({page:i,fill:f,feature:p,priority:Er(p)-2})}for(let f of d.segments){if(!Nt(f.bounds,l))continue;let p=this.featuresById.get(f.featureId);!p||Ar(p)||n.push({page:i,segment:f,feature:p,priority:Er(p)})}}n.sort((i,o)=>i.priority-o.priority);for(let{page:i,segment:o,fill:c,image:l,feature:d}of n){if(a+6>xn)break;if(l){let f=this.sourceToWorld(i,[l.xMm,l.yMm]),p=this.sourceToWorld(i,[l.xMm+l.widthMm,l.yMm]),y=this.sourceToWorld(i,[l.xMm,l.yMm+l.heightMm]),g=this.sourceToWorld(i,[l.xMm+l.widthMm,l.yMm+l.heightMm]);a=Qo(r,a,f,p,y,l.featureId),a=Qo(r,a,y,p,g,l.featureId)}else if(c){let f=c.worldPoints||c.points.map(p=>this.sourceToWorld(i,p));a=Qo(r,a,f[0],f[1],f[2],c.featureId)}else{let f=Math.max(this.segmentWorldWidth(i,o,d,!1),this.scale*7);for(let p of this.visibleSegmentParts(i,o,d)){if(a+6>xn)break;let y=p.worldA||this.sourceToWorld(i,p.a),g=p.worldB||this.sourceToWorld(i,p.b);a=S1(r,a,y,g,f,o.featureId)}}}return a?(this.device.queue.writeBuffer(this.pickVertexBuffer,0,s,0,a*12),a):0}async gpuPickFeature(e,s,r){if(this.pickPending)return null;let a=this.clientToSource(e,s,r);this._pickSourcePointByPage=new Map([[e.id,a]]);let n=this.writePickVectors([e]);if(this._pickSourcePointByPage=null,!n)return null;this.resize(),this.writeGlobals(),this.ensurePickTexture();let i=this.canvas.getBoundingClientRect(),o=Math.max(0,Math.min(this.canvas.width-1,Math.floor((s-i.left)*this.canvas.width/i.width))),c=Math.max(0,Math.min(this.canvas.height-1,Math.floor((r-i.top)*this.canvas.height/i.height))),l=this.device.createCommandEncoder(),d=l.beginRenderPass({colorAttachments:[{view:this.pickTexture.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}]});d.setPipeline(this.pickPipeline),d.setBindGroup(0,this.edgeBindGroup),d.setVertexBuffer(0,this.pickVertexBuffer),d.draw(n),d.end(),l.copyTextureToBuffer({texture:this.pickTexture,origin:{x:o,y:c}},{buffer:this.pickReadBuffer,bytesPerRow:256,rowsPerImage:1},{width:1,height:1,depthOrArrayLayers:1}),this.pickPending=!0,this.device.queue.submit([l.finish()]);try{await this.pickReadBuffer.mapAsync(GPUMapMode.READ);let f=new DataView(this.pickReadBuffer.getMappedRange()).getUint32(0,!0);return this.pickReadBuffer.unmap(),f&&this.featuresById.get(f)||null}finally{this.pickReadBuffer.mapState==="mapped"&&this.pickReadBuffer.unmap(),this.pickPending=!1}}hitResidentVectorFeature(e,s,r,a){if(!this.isNativeScene)return null;let n=this.vectorChunks.get(e.id);if(!n?.loaded)return null;let i=null;for(let o of n.segments){let c=this.featuresById.get(o.featureId),l=Math.max(a,(o.widthMm||0)*.5+a*.45);if(c)for(let d of this.visibleSegmentParts(e,o,c)){let f=M1([s,r],d.a,d.b);if(f>l)continue;let p=f-Er(c)*.025+(Tr(c)?0:8);(!i||p<i.score)&&(i={feature:c,score:p})}}return i?.feature||null}segmentWorldWidth(e,s,r,a){let n=(s.widthMm||.15)/Math.max(1,e.sourceWidthMm)*e.widthMm;return Math.max(n,this.scale*y1(r,s.kind,a))}pan(e,s){let r=this.canvas.width/Math.max(1,this.canvas.clientWidth);this.center[0]-=e*this.scale*r,this.center[1]-=s*this.scale*r}zoom(e,s,r){let a=this.screenToWorld(s,r);this.scale=fe(this.scale*Math.exp(e*.0015),.015,16);let n=this.screenToWorld(s,r);this.center[0]+=a[0]-n[0],this.center[1]+=a[1]-n[1]}framePage(e){e&&(this.resize(),this.center=[e.worldX+e.widthMm/2,e.worldY+e.heightMm/2],this.scale=Math.max(e.widthMm/Math.max(1,this.canvas.width*.88),e.heightMm/Math.max(1,this.canvas.height*.84)))}frameWorld(){this.resize(),this.center=[(this.world.minX+this.world.maxX)/2,(this.world.minY+this.world.maxY)/2],this.scale=Math.max((this.world.maxX-this.world.minX)/Math.max(1,this.canvas.width*.9),(this.world.maxY-this.world.minY)/Math.max(1,this.canvas.height*.88),.05)}};function s1(t){return t.thumbnail?.path||t.svg}function r1(t){if(t.schema==="prism.schematic_vector_a0.features"){let e=new Map((t.features||[]).map(r=>[Number(r.id),r])),s={};for(let[r,a]of Object.entries(t.pages||{}))s[r]=a.map(n=>e.get(Number(n))).filter(Boolean);return s}return t.pages||{}}function a1(t){let e=[],s=[],r=[];for(let a of t){let n=Number(a.featureId||0);if(!n)continue;if(a.kind==="plotimage"&&a.image?.path){let m=a.xMm||0,v=a.yMm||0,w=a.widthMm||0,x=a.heightMm||0;r.push({featureId:n,kind:a.kind,xMm:m,yMm:v,widthMm:w,heightMm:x,bounds:[m,v,m+w,v+x],path:a.image.path});continue}let i=String(a.semanticRole||""),o=a.radiusMm||a.diameterMm/2||0,c=String(a.fill||"").toUpperCase()==="FILLED_SHAPE",l=a.widthMm||a.pen_widthMm||(i==="junction"?.08:.15),d=String(a.lineStyle||a.line_style||"DEFAULT").toUpperCase(),f=a.color||a.strokeColor||a.style?.color||"",p=a.fillColor||a.color||a.style?.color||"",y=(m,v)=>d1(e,{featureId:n,kind:a.kind,widthMm:l,lineStyle:d,color:f},m,v),g=a.x1Mm,u=a.y1Mm,b=a.x2Mm,h=a.y2Mm;if(a.trianglesMm?.length){for(let m of a.trianglesMm)Array.isArray(m)&&m.length===3&&s.push({featureId:n,kind:a.kind,color:p,points:m,bounds:Jf(m)});if(a.pointsMm?.length>=2){for(let m=1;m<a.pointsMm.length;m+=1)y(a.pointsMm[m-1],a.pointsMm[m]);Wf(a)&&y(a.pointsMm[a.pointsMm.length-1],a.pointsMm[0])}}else if(a.pointsMm?.length>=2){c&&a.pointsMm.length>=3&&l1(s,n,a.kind,a.pointsMm,p);for(let m=1;m<a.pointsMm.length;m+=1)y(a.pointsMm[m-1],a.pointsMm[m]);Wf(a)&&y(a.pointsMm[a.pointsMm.length-1],a.pointsMm[0])}else if(a.polylinesMm?.length){for(let m of a.polylinesMm)if(!(!Array.isArray(m)||m.length<2))for(let v=1;v<m.length;v+=1)y(m[v-1],m[v])}else if(Number.isFinite(g)&&Number.isFinite(u)&&Number.isFinite(b)&&Number.isFinite(h))a.kind==="rect"?(c&&o1(s,n,a.kind,[g,u,b,h],p),y([g,u],[b,u]),y([b,u],[b,h]),y([b,h],[g,h]),y([g,h],[g,u])):y([g,u],[b,h]);else if(Number.isFinite(a.cxMm)&&Number.isFinite(a.cyMm)){let m=a.radiusMm||a.diameterMm/2||.4;c&&c1(s,n,a.kind,[a.cxMm,a.cyMm],m,p),u1(e,{featureId:n,kind:a.kind,widthMm:l,lineStyle:d,color:f},[a.cxMm,a.cyMm],m)}else if(a.contoursMm?.length){for(let m of a.contoursMm)if(!(!Array.isArray(m)||m.length<2)){for(let v=1;v<m.length;v+=1)y(m[v-1],m[v]);y(m[m.length-1],m[0])}}else if(Number.isFinite(a.start_xMm)&&Number.isFinite(a.start_yMm)&&Number.isFinite(a.end_xMm)&&Number.isFinite(a.end_yMm))Number.isFinite(a.mid_xMm)&&Number.isFinite(a.mid_yMm)?(y([a.start_xMm,a.start_yMm],[a.mid_xMm,a.mid_yMm]),y([a.mid_xMm,a.mid_yMm],[a.end_xMm,a.end_yMm])):y([a.start_xMm,a.start_yMm],[a.end_xMm,a.end_yMm]);else if(Number.isFinite(a.start_xMm)&&Number.isFinite(a.start_yMm)&&Number.isFinite(a.mid_xMm)&&Number.isFinite(a.mid_yMm)&&Number.isFinite(a.end_xMm)&&Number.isFinite(a.end_yMm))y([a.start_xMm,a.start_yMm],[a.mid_xMm,a.mid_yMm]),y([a.mid_xMm,a.mid_yMm],[a.end_xMm,a.end_yMm]);else if(a.boundsMm&&a.kind!=="text"){let[m,v,w,x]=a.boundsMm;y([m,v],[w,v]),y([w,v],[w,x]),y([w,x],[m,x]),y([m,x],[m,v])}}return{segments:e,fills:s,images:r}}function n1(t,e){for(let s of e.segments||[])s.worldA=Ds(t,s.a),s.worldB=Ds(t,s.b);for(let s of e.fills||[])s.worldPoints=s.points.map(r=>Ds(t,r));for(let s of e.images||[])s.worldOrigin=Ds(t,[s.xMm,s.yMm]),s.worldSize=i1(t,s.widthMm,s.heightMm)}function Ds(t,e){return[t.worldX+e[0]/t.sourceWidthMm*t.widthMm,t.worldY+e[1]/t.sourceHeightMm*t.heightMm]}function i1(t,e,s){return[e/t.sourceWidthMm*t.widthMm,s/t.sourceHeightMm*t.heightMm]}function o1(t,e,s,r,a){let[n,i,o,c]=r;t.push({featureId:e,kind:s,color:a,points:[[n,i],[o,i],[n,c]],bounds:[n,i,o,c]},{featureId:e,kind:s,color:a,points:[[n,c],[o,i],[o,c]],bounds:[n,i,o,c]})}function c1(t,e,s,r,a,n){for(let o=0;o<36;o+=1){let c=o/36*Math.PI*2,l=(o+1)/36*Math.PI*2;t.push({featureId:e,kind:s,color:n,points:[r,[r[0]+Math.cos(c)*a,r[1]+Math.sin(c)*a],[r[0]+Math.cos(l)*a,r[1]+Math.sin(l)*a]],bounds:[r[0]-a,r[1]-a,r[0]+a,r[1]+a]})}}function l1(t,e,s,r,a){let n=r[0],i=Jf(r);for(let o=2;o<r.length;o+=1)t.push({featureId:e,kind:s,color:a,points:[n,r[o-1],r[o]],bounds:i})}function d1(t,e,s,r){let a=Hf(s,r,e.widthMm||.15),n=e.lineStyle||"DEFAULT";if(!["DASH","DASHED","DOT","DOTTED","DASHDOT","DASH_DOT"].includes(n)){t.push({...e,a:s,b:r,bounds:a});return}let i=r[0]-s[0],o=r[1]-s[1],c=Math.hypot(i,o);if(c<1e-6)return;let l=i/c,d=o/c,f=Math.max(e.widthMm*4,.45),p=n.includes("DOT")?[f*.8,f*.75,f*3,f*.75]:[f*3,f*1.5],y=0,g=0;for(;y<c;){let u=Math.min(p[g%p.length],c-y);if(g%2===0){let b=[s[0]+l*y,s[1]+d*y],h=[s[0]+l*(y+u),s[1]+d*(y+u)];t.push({...e,a:b,b:h,bounds:Hf(b,h,e.widthMm||.15)})}y+=u,g+=1}}function u1(t,e,s,r){for(let n=0;n<32;n+=1){let i=n/32*Math.PI*2,o=(n+1)/32*Math.PI*2;t.push({...e,a:[s[0]+Math.cos(i)*r,s[1]+Math.sin(i)*r],b:[s[0]+Math.cos(o)*r,s[1]+Math.sin(o)*r],bounds:[s[0]-r,s[1]-r,s[0]+r,s[1]+r]})}}function Jf(t,e=0){let s=1/0,r=1/0,a=-1/0,n=-1/0;for(let i of t||[])s=Math.min(s,i[0]),r=Math.min(r,i[1]),a=Math.max(a,i[0]),n=Math.max(n,i[1]);return Number.isFinite(s)?[s-e,r-e,a+e,n+e]:[0,0,0,0]}function Hf(t,e,s=0){let r=Math.max(.05,s*.5);return[Math.min(t[0],e[0])-r,Math.min(t[1],e[1])-r,Math.max(t[0],e[0])+r,Math.max(t[1],e[1])+r]}function Nt(t,e){return!t||!e?!0:t[0]<=e[2]&&t[2]>=e[0]&&t[1]<=e[3]&&t[3]>=e[1]}function f1(t){let e={cellSize:e1,cells:new Map,segments:t.segments||[],fills:t.fills||[],images:t.images||[],queryId:0};for(let s of e.segments)Yo(e,"segments",s);for(let s of e.fills)Yo(e,"fills",s);for(let s of e.images)Yo(e,"images",s);return e}function Yo(t,e,s){let r=s.bounds;if(!r)return;let a=Math.floor(r[0]/t.cellSize),n=Math.floor(r[2]/t.cellSize),i=Math.floor(r[1]/t.cellSize),o=Math.floor(r[3]/t.cellSize);for(let c=i;c<=o;c+=1)for(let l=a;l<=n;l+=1){let d=`${l}:${c}`,f=t.cells.get(d);f||(f={segments:[],fills:[],images:[]},t.cells.set(d,f)),f[e].push(s)}}function qf(t,e){if(!t)return{segments:[],fills:[],images:[]};t.queryId=(t.queryId||0)+1;let s=t.queryId,r={segments:[],fills:[],images:[]},a=Math.floor(e[0]/t.cellSize),n=Math.floor(e[2]/t.cellSize),i=Math.floor(e[1]/t.cellSize),o=Math.floor(e[3]/t.cellSize);for(let c=i;c<=o;c+=1)for(let l=a;l<=n;l+=1){let d=t.cells.get(`${l}:${c}`);d&&(Jo(d.segments,r.segments,s,"segments"),Jo(d.fills,r.fills,s,"fills"),Jo(d.images,r.images,s,"images"))}return r}function Jo(t,e,s,r){let a=`_${r}QueryId`;for(let n of t)n[a]!==s&&(n[a]=s,e.push(n))}function Wf(t){let e=String(t.kind||"");if(String(t.fill||"").toUpperCase()==="FILLED_SHAPE"||t.closed===!0||["polygon","fill"].includes(e))return!0;let r=t.pointsMm||[];if(r.length>=3){let a=r[0],n=r[r.length-1];return Math.hypot(a[0]-n[0],a[1]-n[1])<1e-6}return!1}function Tr(t){return!!t?.netUid}function h1(t){let e=String(t?.kind||""),s=String(t?.semanticRole||"");return e==="pin"||e==="pin_body"||e==="label"||e==="global_label"||e==="hierarchical_label"||e==="netclass_flag"||e==="power_symbol"||e==="power_port"||s==="label"||s==="global_label"||s==="hierarchical_label"}function p1(t){let e=String(t?.kind||""),s=String(t?.semanticRole||"");return e==="global_label"||s==="global_label"?130:e==="hierarchical_label"||s==="hierarchical_label"?125:e==="label"||s==="label"?118:e==="pin"||e==="pin_body"?106:e==="power_symbol"||e==="power_port"||e==="netclass_flag"?98:50}function b1(t){if(t.length<=Kf)return t;let e=t.slice(0,Kf);return e.sort((s,r)=>s.source[1]-r.source[1]||s.source[0]-r.source[0]),e}function g1(t,e,s={}){if(!t||!e?.length)return null;let r=s.featureId||s.stableKey||s.sourceId?e.find(l=>s.featureId&&Number(l.featureId||0)===Number(s.featureId)||s.stableKey&&l.stableKey===s.stableKey||s.sourceId&&l.sourceId===s.sourceId):null;if(r)return{...r,kind:"selected-net-occurrence",priority:200};let a=e.filter(l=>l.priority>=118).slice(0,16),n=a.length?a:e.slice(0,16),i=0,o=0;for(let l of n)i+=l.world[0],o+=l.world[1];let c=[i/n.length,o/n.length];return{pageId:t.id,featureId:n[0]?.featureId||0,kind:"page-net-occurrence",source:[0,0],world:c,bounds:[c[0],c[1],c[0],c[1]],priority:1}}function Xf(t,e,s){if(!t||t.length<2)return[];let r=t.map(i=>({...i})).sort((i,o)=>i.world[1]-o.world[1]||i.world[0]-o.world[0]),a=[],n=r.shift();for(;r.length;){let i=0,o=1/0;for(let l=0;l<r.length;l+=1){let d=r[l],f=Math.hypot(d.world[0]-n.world[0],d.world[1]-n.world[1]);f<o&&(o=f,i=l)}let c=r.splice(i,1)[0];a.push({type:e,pageId:s||n.pageId||c.pageId||"",a:n.world,b:c.world,sourceFeatureIds:[n.featureId,c.featureId].filter(Boolean)}),n=c}return a}function $f(t,e=0){return[Math.min(t.a[0],t.b[0])-e,Math.min(t.a[1],t.b[1])-e,Math.max(t.a[0],t.b[0])+e,Math.max(t.a[1],t.b[1])+e]}function Er(t){let e=String(t?.kind||""),r=String(t?.semanticRole||"")||e;return r==="pin_number"||r==="pin_name"?120:r==="pin_body"||e==="pin"?110:r==="symbol_reference"||r==="symbol_value"?92:e==="junction"||e==="no_connect"?88:e==="wire"||e==="bus"||e==="bus_entry"?78:r==="symbol_body"||e==="symbol_body"?45:e==="symbol_instance"||e==="symbol_overplot"?30:e==="text"||String(r).includes("text")?24:10}function Ar(t){let e=String(t?.kind||""),s=String(t?.semanticRole||"");if(e==="page"||e==="sheet_header")return!0;if(e==="graphic_rect"&&s==="graphic_rect"&&!t?.netUid&&!t?.componentUid){let r=t.boundsMm||[];return r[2]-r[0]>150&&r[3]-r[1]>120}return!1}function m1(t){if(!t||typeof t!="string")return null;let s=t.trim().match(/^#([0-9a-f]{6})([0-9a-f]{2})?$/i);if(!s)return null;let r=s[1],a=s[2]??"ff";return[parseInt(r.slice(0,2),16)/255,parseInt(r.slice(2,4),16)/255,parseInt(r.slice(4,6),16)/255,parseInt(a,16)/255]}function Zo(t,e,s=""){let r=m1(s||t?.color||"");return t?.kind==="dnp_marker"?r||[.86,.04,.05,.85]:t?.dnp&&["symbol_reference","symbol_value","symbol_text"].includes(String(t?.kind||""))?[.5,.52,.54,.56]:r||(t?.dnp?[.5,.52,.54,.56]:Tr(t)?[.12,.56,.2,.96]:t?.kind==="pin_name"?[0,.28,.31,.96]:t?.kind==="pin_number"?[.45,.17,.16,.96]:t?.kind==="pin_body"?[.28,.18,.18,.88]:t?.kind==="symbol_body"||t?.kind==="symbol_instance"?[.42,.18,.18,.72]:t?.kind==="symbol_reference"||t?.kind==="symbol_value"?[.05,.13,.16,.94]:t?.kind==="text"||String(e||"").startsWith("text")?[.05,.13,.16,.94]:[.16,.17,.19,.7])}function Yf(t,e,s=""){let r=Zo(t,e,s);return[r[0]*.72,r[1]*.72,r[2]*.72,Math.min(r[3],.38)]}function y1(t,e,s){return s?5.5:t?.kind==="dnp_marker"?3:["pin_name","pin_number"].includes(String(t?.kind||""))?1.5:t?.kind==="pin_body"?1.7:String(e||"").startsWith("text")?1.35:e==="bus"||t?.kind==="bus"?4.2:Tr(t)?2.6:t?.kind==="symbol_body"||t?.kind==="symbol_instance"||t?.kind==="sheet"?1.5:1.25}function kn(t,e,s,r){return t[e++]=s[0],t[e++]=s[1],t[e++]=r[0],t[e++]=r[1],t[e++]=r[2],t[e++]=r[3],e}function v1(t,e,s,r,a,n){let i=Qf(s,r,a);if(!i)return e;for(let o of i)e=kn(t,e,o,n);return e}function w1(t,e,s,r,a,n){return e=kn(t,e,s,n),e=kn(t,e,r,n),e=kn(t,e,a,n),e}function js(t,e,s,r,a){return t[e++]=s[0],t[e++]=s[1],t[e++]=r,t[e++]=a,e}function x1(t,e,s,r,a,n,i,o){let c=r[0]-s[0],l=r[1]-s[1],d=Math.hypot(c,l);if(d<1e-6||e+24>t.length)return e;let f=a*.5,p=c/d,g=-(l/d)*f,u=p*f,b=[s[0]+g,s[1]+u],h=[s[0]-g,s[1]-u],m=[r[0]+g,r[1]+u],v=[r[0]-g,r[1]-u],w=i+d/Math.max(o,1e-6);return e=js(t,e,b,i,n),e=js(t,e,h,i,n),e=js(t,e,m,w,n),e=js(t,e,m,w,n),e=js(t,e,h,i,n),e=js(t,e,v,w,n),e}function Qf(t,e,s){let r=e[0]-t[0],a=e[1]-t[1],n=Math.hypot(r,a);if(n<1e-6)return null;let i=s*.5,o=r/n*i,c=a/n*i,l=-a/n*i,d=r/n*i,f=[t[0]-o,t[1]-c],p=[e[0]+o,e[1]+c],y=[f[0]+l,f[1]+d],g=[f[0]-l,f[1]-d],u=[p[0]+l,p[1]+d],b=[p[0]-l,p[1]-d];return[y,g,u,u,g,b]}function M1(t,e,s){let r=s[0]-e[0],a=s[1]-e[1],n=r*r+a*a||1,i=fe(((t[0]-e[0])*r+(t[1]-e[1])*a)/n,0,1),o=e[0]+r*i,c=e[1]+a*i;return Math.hypot(t[0]-o,t[1]-c)}function k1(t,e){let[s,r,a,n]=e,[i,o]=t.a,[c,l]=t.b,d=1e-6,f=(p,y)=>({...t,a:p,b:y});if(Math.abs(o-l)<=d){let p=o;if(p<r-d||p>n+d)return[t];let y=Math.min(i,c),g=Math.max(i,c),u=Math.max(y,s),b=Math.min(g,a);if(b<=u+d)return[t];let h=[],m=i<=c;if(y<u-d){let v=m?[y,p]:[u,p],w=m?[u,p]:[y,p];h.push(f(v,w))}if(b<g-d){let v=m?[b,p]:[g,p],w=m?[g,p]:[b,p];h.push(f(v,w))}return h}if(Math.abs(i-c)<=d){let p=i;if(p<s-d||p>a+d)return[t];let y=Math.min(o,l),g=Math.max(o,l),u=Math.max(y,r),b=Math.min(g,n);if(b<=u+d)return[t];let h=[],m=o<=l;if(y<u-d){let v=m?[p,y]:[p,u],w=m?[p,u]:[p,y];h.push(f(v,w))}if(b<g-d){let v=m?[p,b]:[p,g],w=m?[p,g]:[p,b];h.push(f(v,w))}return h}return[t]}function Sn(t,e,s,r){let a=e*12;t.setFloat32(a,s[0],!0),t.setFloat32(a+4,s[1],!0),t.setUint32(a+8,r,!0)}function S1(t,e,s,r,a,n){let i=Qf(s,r,a);if(!i)return e;for(let o of i)Sn(t,e,o,n),e+=1;return e}function Qo(t,e,s,r,a,n){return Sn(t,e,s,n),Sn(t,e+1,r,n),Sn(t,e+2,a,n),e+3}function E1(t,e){let s=Array.isArray(t?.layerIds)?t.layerIds:[];if(s.length<2&&t?.startLayerId!=null&&t?.endLayerId!=null&&(s=[t.startLayerId,t.endLayerId]),s.length<2&&t?.layerMask!=null)try{let r=BigInt(String(t.layerMask));s=e.filter((a,n)=>(r&1n<<BigInt(n))!==0n).map(a=>a.id)}catch{s=[]}return s}function A1(t){let e=t?.objectFeatureId??t?.id;if(e!=null&&Number.isFinite(Number(e))&&Number(e)!==0)return`feature:${Number(e)}`;let s=String(t?.sourceUid||"");return s?`source:${s}`:""}function Zf(t,e){let s=new Map(t.map((o,c)=>[Number(o.id),c])),r=new Map(t.map(o=>[Number(o.id),o])),a=new Map,n=new Set,i={thru:0,blind:0,buried:0};for(let o of e){let c=A1(o);if(c){if(n.has(c))continue;n.add(c)}let l=[...new Set(E1(o,t).map(Number))].filter(v=>s.has(v)).sort((v,w)=>s.get(v)-s.get(w));if(l.length<2)continue;let d=l[0],f=l[l.length-1],p=s.get(d),y=s.get(f),g=p===0,u=y===t.length-1,b=g&&u?"thru":g||u?"blind":"buried";i[b]+=1;let h=`${d}:${f}:${b}`,m=a.get(h);if(m){m.count+=1;continue}a.set(h,{startId:d,endId:f,startName:r.get(d)?.name||String(d),endName:r.get(f)?.name||String(f),startIndex:p,endIndex:y,type:b,count:1})}return{counts:i,spans:[...a.values()]}}var Ir="http://www.w3.org/2000/svg";var T1=new Set(["script","foreignobject","iframe","object","embed"]),I1=new Set(["href","xlink:href"]),_1=1,R1=18,N1=8,In=class t{static create(e,s,r,a,n={}){return new t(e,s,r,a,n)}constructor(e,s,r,a,n){this.host=e,this.manifestUrl=s,this.manifest=r,this.featuresByPage=a||{},this.callbacks=n,this.activePage=null,this.activeSvgUrl="",this.container=null,this.svg=null,this.overlay=null,this.mountedPages=new Map,this.loadingPages=new Map,this.svgCache=new Map,this.serial=0,this.maxMountedWorldPages=_1,this.maxCachedSvgPages=R1,this.worldHandlersInstalled=!1,this.worldDrag=null,this.view={scale:1,tx:0,ty:0},this.drag=null,this.selected=null,this.highlightedNetUid="",this.index=rh(),this.lastStats={mountedPages:0,domNodes:0,indexedFeatures:0,indexedNets:0,mountMs:0,coldMounts:0,warmMounts:0,highlightMs:0,selectionMs:0,cachedSvgPages:0,cachedSvgBytes:0,heapMb:null,fallbackReason:""}}get active(){return!!(this.container&&this.activePage)}get worldActive(){return this.mountedPages.size>0}stats(){return{...this.lastStats,activePage:this.activePage?.name||[...this.mountedPages.values()][0]?.page?.name||"-",mountedPages:this.active?1:this.mountedPages.size}}dispose(){this.unmountPage(),this.unmountWorldPages()}unmountPage(){this.container?.remove(),this.container=null,this.svg=null,this.overlay=null,this.activePage=null,this.activeSvgUrl="",this.index=rh(),this.host.hidden=!0}unmountWorldPages(){for(let e of this.mountedPages.values())e.container.remove();this.mountedPages.clear(),this.loadingPages.clear(),this.active||(this.host.hidden=!0)}async preloadPages(e){let s=performance.now(),r=await Promise.allSettled((e||[]).slice(0,N1).map(a=>this.loadSvgTemplate(a)));this.lastStats.preloadedPages=r.filter(a=>a.status==="fulfilled"&&a.value).length,this.lastStats.preloadMs=performance.now()-s,this.updateCacheStats()}syncWorldPages(e,s,r={}){if(!s)return;this.installWorldHandlers(s);let a=(e||[]).slice(0,r.maxMountedPages||this.maxMountedWorldPages),n=new Set(a.map(i=>i.id));for(let[i,o]of this.mountedPages)n.has(i)||(o.container.remove(),this.mountedPages.delete(i));for(let i of a){let o=this.mountedPages.get(i.id);if(o)o.lastUsed=++this.serial,this.positionWorldEntry(o,s);else if(!this.loadingPages.has(i.id)){let c=this.mountWorldPage(i).then(l=>{l&&n.has(i.id)?this.positionWorldEntry(l,s):l?.container.remove()}).finally(()=>this.loadingPages.delete(i.id));this.loadingPages.set(i.id,c)}}this.pruneMountedWorldPages(n),this.host.hidden=a.length===0&&!this.active,this.setSelection(this.selected),this.setHighlightedNet(r.activeNetUid??this.highlightedNetUid),this.lastStats.mountedPages=this.mountedPages.size,this.updateCacheStats()}async mountWorldPage(e){let s=performance.now(),r=this.hasCachedSvg(e),a=await this.loadImportedSvg(e);if(!a)return null;let n=document.createElement("div");n.className="svg-dom-page svg-dom-world-page",n.dataset.pageId=e.id,n.append(a),this.host.append(n);let i=th(a),o=sh(a),c=eh(a,e,this.featuresByPage[e.id]||[]),l={page:e,container:n,svg:a,overlay:i,selectionOverlay:o,index:c,mountMs:performance.now()-s,lastUsed:++this.serial,warm:r};return this.mountedPages.set(e.id,l),this.lastStats={...this.lastStats,mountedPages:this.mountedPages.size,domNodes:[...this.mountedPages.values()].reduce((d,f)=>d+f.svg.querySelectorAll("*").length,0),indexedFeatures:[...this.mountedPages.values()].reduce((d,f)=>d+f.index.featureToElements.size,0),indexedNets:new Set([...this.mountedPages.values()].flatMap(d=>[...d.index.netToElements.keys()])).size,mountMs:l.mountMs,coldMounts:this.lastStats.coldMounts+(l.warm?0:1),warmMounts:this.lastStats.warmMounts+(l.warm?1:0),fallbackReason:""},this.updateCacheStats(),l}async loadImportedSvg(e){let s=await this.loadSvgTemplate(e);return s?s.cloneNode(!0):null}async loadSvgTemplate(e){let s=this.svgUrlForPage(e),r=this.svgCache.get(s);if(r?.template)return r.lastUsed=++this.serial,r.template;if(r?.promise)return r.promise;let a=performance.now(),n=(async()=>{let i=await fetch(s,{cache:"default"});if(!i.ok)return this.lastStats.fallbackReason=`Failed to load SVG page ${e.id}: ${i.status}`,this.callbacks.onFallback?.(this.lastStats.fallbackReason),null;let o=await i.text(),l=new DOMParser().parseFromString(o,"image/svg+xml"),d=l.documentElement;if(!d||d.localName.toLowerCase()!=="svg"||l.querySelector("parsererror"))return this.lastStats.fallbackReason=`Invalid SVG for page ${e.id}`,this.callbacks.onFallback?.(this.lastStats.fallbackReason),null;C1(l,s,e.id);let f=document.importNode(d,!0);f.classList.add("svg-dom-page-svg"),j1(f);let p=this.svgCache.get(s)||{};return Object.assign(p,{template:f,promise:null,pageId:e.id,byteLength:o.length*2,loadMs:performance.now()-a,lastUsed:++this.serial}),this.svgCache.set(s,p),this.pruneSvgCache(),this.updateCacheStats(),f})();return this.svgCache.set(s,{promise:n,pageId:e.id,byteLength:0,loadMs:0,lastUsed:++this.serial}),n}svgUrlForPage(e){return new URL(e.svg||e.thumbnail?.path,this.manifestUrl).toString()}positionWorldEntry(e,s){let{page:r,container:a}=e,[n,i]=s.worldToScreen(r.worldX,r.worldY),[o,c]=s.worldToScreen(r.worldX+r.widthMm,r.worldY+r.heightMm),l=Math.max(1,o-n),d=Math.max(1,c-i);a.style.transform=`translate3d(${n}px, ${i}px, 0)`,a.style.width=`${l}px`,a.style.height=`${d}px`}installWorldHandlers(e){if(this.worldHandlersInstalled)return;this.worldHandlersInstalled=!0;let s=this.host;s.oncontextmenu=r=>r.preventDefault(),s.onpointerdown=r=>{let a=r.button===0&&!r.shiftKey&&!!r.target.closest?.("text"),i=r.target.closest?.("[data-feature-key]")?null:this.featureAtEvent(r);this.worldDrag={pointerId:r.pointerId,startX:r.clientX,startY:r.clientY,lastX:r.clientX,lastY:r.clientY,button:r.button,moved:!1,pan:!a&&(r.button===0||r.button===1||r.shiftKey),allowTextSelection:a},a||s.setPointerCapture(r.pointerId)},s.onpointermove=r=>{if(!this.worldDrag||this.worldDrag.pointerId!==r.pointerId)return;let a=r.clientX-this.worldDrag.lastX,n=r.clientY-this.worldDrag.lastY;this.worldDrag.lastX=r.clientX,this.worldDrag.lastY=r.clientY,Math.hypot(r.clientX-this.worldDrag.startX,r.clientY-this.worldDrag.startY)>3&&(this.worldDrag.moved=!0),this.worldDrag.pan&&e.pan(a,n)},s.onpointerup=r=>{if(!this.worldDrag||this.worldDrag.pointerId!==r.pointerId)return;let a=this.worldDrag;if(this.worldDrag=null,a.allowTextSelection||s.releasePointerCapture(r.pointerId),a.button!==0||a.moved)return;let n=r.target.closest?.("[data-feature-key]");if(n)this.selectElement(n,r);else{let i=this.featureAtEvent(r);i?this.selectFeature(i.entry,i.feature,r):this.callbacks.onBlank?.()}},s.ondblclick=r=>{let a=r.target.closest?.("[data-feature-key]"),n=a?null:this.featureAtEvent(r),i=n?.entry||this.entryForPoint(r.clientX,r.clientY),o=a?this.selectionFromElement(a):n?this.selectionFromFeature(n.entry,n.feature):this.selected;ah(o)?this.callbacks.onOpenPage?.(o):o?.netUid?this.callbacks.onHighlightNet?.(o.netUid,o):!n&&i?.page&&this.callbacks.onOpenPage?.({kind:"page",pageId:i.page.id,page:i.page})},s.onwheel=r=>{r.preventDefault(),Math.abs(r.deltaX)>Math.abs(r.deltaY)*.65?e.pan(-r.deltaX,-r.deltaY):e.zoom(r.deltaY,r.clientX,r.clientY)}}async focusPage(e,s={}){if(!e)return!1;if(this.activePage?.id===e.id&&this.active)return s.frame!==!1&&this.fitPage(),!0;let r=performance.now(),a=await this.loadImportedSvg(e);if(!a)return!1;let n=document.createElement("div");return n.className="svg-dom-page",n.append(a),this.host.replaceChildren(n),this.host.hidden=!1,this.container=n,this.svg=a,this.activePage=e,this.activeSvgUrl=new URL(e.svg||e.thumbnail?.path,this.manifestUrl).toString(),this.overlay=th(a),this.selectionOverlay=sh(a),this.index=eh(a,e,this.featuresByPage[e.id]||[]),this.installPageHandlers(),this.fitPage(),this.setSelection(this.selected),this.setHighlightedNet(this.highlightedNetUid),this.lastStats={...this.lastStats,mountedPages:1,domNodes:a.querySelectorAll("*").length,indexedFeatures:this.index.featureToElements.size,indexedNets:this.index.netToElements.size,mountMs:performance.now()-r,fallbackReason:""},this.updateCacheStats(),!0}installPageHandlers(){let e=this.host;e.oncontextmenu=s=>s.preventDefault(),e.onpointerdown=s=>{if(!this.active)return;let r=s.button===0&&!s.shiftKey&&!!s.target.closest?.("text"),a=s.target.closest?.("[data-feature-key]"),n=a?null:this.featureAtEvent(s);this.drag={pointerId:s.pointerId,startX:s.clientX,startY:s.clientY,lastX:s.clientX,lastY:s.clientY,button:s.button,moved:!1,pan:!r&&(s.button===0||s.button===1||s.shiftKey),featureElement:a,allowTextSelection:r},r||e.setPointerCapture(s.pointerId)},e.onpointermove=s=>{if(!this.drag||this.drag.pointerId!==s.pointerId)return;let r=s.clientX-this.drag.lastX,a=s.clientY-this.drag.lastY;this.drag.lastX=s.clientX,this.drag.lastY=s.clientY,Math.hypot(s.clientX-this.drag.startX,s.clientY-this.drag.startY)>3&&(this.drag.moved=!0),this.drag.pan&&(this.view.tx+=r,this.view.ty+=a,this.applyTransform())},e.onpointerup=s=>{if(!this.drag||this.drag.pointerId!==s.pointerId)return;let r=this.drag;if(this.drag=null,r.allowTextSelection||e.releasePointerCapture(s.pointerId),r.button!==0||r.moved)return;let a=s.target.closest?.("[data-feature-key]");if(a)this.selectElement(a,s);else{let n=this.featureAtEvent(s);n?this.selectFeature(n.entry,n.feature,s):this.callbacks.onBlank?.()}},e.ondblclick=s=>{let r=s.target.closest?.("[data-feature-key]"),a=r?null:this.featureAtEvent(s),n=r?this.selectionFromElement(r):a?this.selectionFromFeature(a.entry,a.feature):this.selected;ah(n)?this.callbacks.onOpenPage?.(n):n?.netUid?this.callbacks.onHighlightNet?.(n.netUid,n):!a&&this.activePage&&this.callbacks.onOpenPage?.({kind:"page",pageId:this.activePage.id,page:this.activePage})},e.onwheel=s=>{if(s.preventDefault(),!this.active)return;if(Math.abs(s.deltaX)>Math.abs(s.deltaY)*.65){this.view.tx-=s.deltaX,this.view.ty-=s.deltaY,this.applyTransform();return}let r=this.host.getBoundingClientRect(),a=s.clientX-r.left,n=s.clientY-r.top,i=this.screenToSvg(a,n),o=Math.exp(-s.deltaY*.0016);this.view.scale=An(this.view.scale*o,.02,80),this.view.tx=a-i[0]*this.view.scale,this.view.ty=n-i[1]*this.view.scale,this.applyTransform()}}selectElement(e,s){let r=performance.now(),a=this.selectionFromElement(e);if(this.setSelection(a),s){let n=this.host.getBoundingClientRect();a.anchor={x:s.clientX-n.left,y:s.clientY-n.top}}this.callbacks.onSelect?.(a),this.lastStats.selectionMs=performance.now()-r}selectFeature(e,s,r){let a=performance.now(),n=this.selectionFromFeature(e,s);if(this.setSelection(n),r){let i=this.host.getBoundingClientRect();n.anchor={x:r.clientX-i.left,y:r.clientY-i.top}}this.callbacks.onSelect?.(n),this.lastStats.selectionMs=performance.now()-a}selectionFromElement(e){let s=e.dataset.featureKey||"",r=this.entryForElement(e),a=r.index.featureByKey.get(s)||{};return this.selectionFromFeature(r,a,e)}selectionFromFeature(e,s,r=null){let a=s?.stableKey||r?.dataset?.featureKey||"",n=e?.page||this.activePage,i=s?.kind||r?.dataset?.role||r?.dataset?.primitive||"feature",o=s?.netUid||r?.dataset?.netUid||"",c=s?.netName||r?.dataset?.netName||"";return i==="sheet"?{kind:"sheet",featureKey:a,sheetInstancePath:s?.sheetInstancePath||n?.sheetInstancePath||"",sourceId:s?.sourceId||r?.dataset?.sourceId||r?.dataset?.objectId||r?.dataset?.uuid||"",sheetName:s?.sheet_name||s?.sheetName||r?.dataset?.sheetName||s?.objectId||"",sheetFile:s?.sheet_file||s?.sheetFile||r?.dataset?.sheetFile||"",feature:s}:i==="pin"||i==="pin_body"||i==="pin_name"||i==="pin_number"||r?.dataset?.pin?{kind:"pin",featureKey:a,sheetInstancePath:s?.sheetInstancePath||n?.sheetInstancePath||"",sourceId:s?.sourceId||r?.dataset?.sourceId||r?.dataset?.objectId||r?.dataset?.uuid||"",symbolUuid:s?.symbolUuid||r?.dataset?.symbolUuid||"",reference:s?.reference||r?.dataset?.designator||r?.dataset?.component||r?.dataset?.ref||"",pinNumber:s?.pinNumber||r?.dataset?.pin||"",pinName:s?.pinName||"",netUid:o,netName:c,feature:s}:i==="symbol_body"||i==="symbol_instance"||i==="component"||r?.dataset?.ref?{kind:"component",featureKey:a,sheetInstancePath:s?.sheetInstancePath||n?.sheetInstancePath||"",sourceId:s?.sourceId||r?.dataset?.sourceId||r?.dataset?.objectId||r?.dataset?.uuid||"",symbolUuid:s?.symbolUuid||r?.dataset?.symbolUuid||"",reference:s?.reference||r?.dataset?.designator||r?.dataset?.component||r?.dataset?.ref||"",netUid:o,netName:c,feature:s}:{kind:o?"feature":i,featureKey:a,sheetInstancePath:s?.sheetInstancePath||n?.sheetInstancePath||"",sourceId:s?.sourceId||r?.dataset?.sourceId||r?.dataset?.objectId||r?.dataset?.uuid||"",role:i,netUid:o,netName:c,feature:s}}setSelection(e){this.selected=e||null;for(let r of this.host.querySelectorAll(".prism-svg-selected"))r.classList.remove("prism-svg-selected");for(let r of this.host.querySelectorAll("[data-prism-overlay='selection']"))r.replaceChildren();let s=e?.featureKey||"";if(s){for(let r of this.entries()){for(let a of r.index.featureToElements.get(s)||[])a.classList.add("prism-svg-selected");this.drawSelectionOverlay(r,e)}for(let r of this.index.featureToElements.get(s)||[])r.classList.add("prism-svg-selected");this.drawSelectionOverlay({page:this.activePage,index:this.index,selectionOverlay:this.selectionOverlay},e)}}setHighlightedNet(e){this.highlightedNetUid=e||"";let s=performance.now();for(let r of this.entries())this.updateEntryHighlight(r);if(!this.svg||!this.overlay){this.lastStats.highlightMs=performance.now()-s;return}this.updateEntryHighlight({svg:this.svg,overlay:this.overlay,index:this.index,page:this.activePage}),this.lastStats.highlightMs=performance.now()-s}updateEntryHighlight(e){if(!e?.svg||!e?.overlay||(e.overlay.replaceChildren(),!this.highlightedNetUid))return;let s=Tn(e.svg,e.page),r=document.createElementNS(Ir,"rect");r.setAttribute("x",String(s[0])),r.setAttribute("y",String(s[1])),r.setAttribute("width",String(s[2])),r.setAttribute("height",String(s[3])),r.setAttribute("class","prism-svg-net-dimmer"),e.overlay.append(r);let n=(e.index.netToElements.get(this.highlightedNetUid)||[]).slice(0,2200);for(let i of n){let o=D1(i);e.overlay.append(o)}}entries(){return[...this.mountedPages.values()]}entryForElement(e){let r=e.closest?.(".svg-dom-page")?.dataset.pageId||"";return this.mountedPages.get(r)||{page:this.activePage,index:this.index,svg:this.svg,overlay:this.overlay,selectionOverlay:this.selectionOverlay}}featureAtEvent(e){let s=this.entryForPoint(e.clientX,e.clientY);if(!s)return null;let r=this.clientToSvg(s,e.clientX,e.clientY);if(!r)return null;let a=Math.max(.18,5*z1(s)),i=s.index.features.filter(o=>(o?.domBoundsMm||o?.boundsMm)&&oh(o)).filter(o=>r[0]>=(o.domBoundsMm||o.boundsMm)[0]-a&&r[0]<=(o.domBoundsMm||o.boundsMm)[2]+a&&r[1]>=(o.domBoundsMm||o.boundsMm)[1]-a&&r[1]<=(o.domBoundsMm||o.boundsMm)[3]+a).map(o=>({feature:o,priority:K1(o),area:Math.max(1e-4,((o.domBoundsMm||o.boundsMm)[2]-(o.domBoundsMm||o.boundsMm)[0])*((o.domBoundsMm||o.boundsMm)[3]-(o.domBoundsMm||o.boundsMm)[1]))})).sort((o,c)=>c.priority-o.priority||o.area-c.area)[0]?.feature;return i?{entry:s,feature:i,point:r}:null}entryForPoint(e,s){for(let r of[...this.entries()].reverse()){let a=r.container.getBoundingClientRect();if(e>=a.left&&e<=a.right&&s>=a.top&&s<=a.bottom)return r}if(this.container){let r=this.container.getBoundingClientRect();if(e>=r.left&&e<=r.right&&s>=r.top&&s<=r.bottom)return{page:this.activePage,container:this.container,svg:this.svg,index:this.index,selectionOverlay:this.selectionOverlay}}return null}clientToSvg(e,s,r){if(!e?.container||!e?.svg||!e?.page)return null;let a=e.container.getBoundingClientRect();if(!a.width||!a.height)return null;let n=Tn(e.svg,e.page);return[n[0]+(s-a.left)/a.width*n[2],n[1]+(r-a.top)/a.height*n[3]]}drawSelectionOverlay(e,s){if(!e?.selectionOverlay||!s?.featureKey)return;let r=e.index.featureByKey.get(s.featureKey),a=r?.domBoundsMm||r?.boundsMm;if(!a)return;let[n,i,o,c]=a,l=document.createElementNS(Ir,"rect");l.setAttribute("x",String(n)),l.setAttribute("y",String(i)),l.setAttribute("width",String(Math.max(.001,o-n))),l.setAttribute("height",String(Math.max(.001,c-i))),l.setAttribute("rx","0.65"),l.setAttribute("ry","0.65"),l.setAttribute("class","prism-svg-selection-box"),e.selectionOverlay.append(l)}fitPage(){if(!this.svg||!this.activePage)return;let e=Tn(this.svg,this.activePage),s=e[2]||this.activePage.sourceWidthMm||this.activePage.widthMm||1,r=e[3]||this.activePage.sourceHeightMm||this.activePage.heightMm||1,a=this.host.getBoundingClientRect(),n=Math.min(a.width/s,a.height/r)*.92;this.view.scale=An(n,.02,80),this.view.tx=(a.width-s*this.view.scale)/2-e[0]*this.view.scale,this.view.ty=(a.height-r*this.view.scale)/2-e[1]*this.view.scale,this.applyTransform()}frameSelection(e=this.selected){if(!e?.featureKey||!this.active){this.fitPage();return}let s=this.index.featureToElements.get(e.featureKey)||[],r=ih(s);if(!r)return;let a=this.host.getBoundingClientRect(),n=Math.max(1,r[2]-r[0]),i=Math.max(1,r[3]-r[1]),o=Math.min(a.width/n,a.height/i)*.36;this.view.scale=An(o,.04,80),this.view.tx=a.width/2-(r[0]+r[2])/2*this.view.scale,this.view.ty=a.height/2-(r[1]+r[3])/2*this.view.scale,this.applyTransform()}pan(e,s){this.active&&(this.view.tx+=e,this.view.ty+=s,this.applyTransform())}zoom(e,s,r){if(!this.active)return;let a=this.host.getBoundingClientRect(),n=(s??a.left+a.width/2)-a.left,i=(r??a.top+a.height/2)-a.top,o=this.screenToSvg(n,i),c=Math.exp(-e*.0016);this.view.scale=An(this.view.scale*c,.02,80),this.view.tx=n-o[0]*this.view.scale,this.view.ty=i-o[1]*this.view.scale,this.applyTransform()}screenToSvg(e,s){return[(e-this.view.tx)/Math.max(1e-6,this.view.scale),(s-this.view.ty)/Math.max(1e-6,this.view.scale)]}applyTransform(){this.container&&(this.container.style.transform=`translate3d(${this.view.tx}px, ${this.view.ty}px, 0) scale(${this.view.scale})`)}hasCachedSvg(e){return!!this.svgCache.get(this.svgUrlForPage(e))?.template}pruneMountedWorldPages(e=new Set){if(this.mountedPages.size<=this.maxMountedWorldPages)return;let s=[...this.mountedPages.entries()].filter(([r])=>!e.has(r)).sort((r,a)=>(r[1].lastUsed||0)-(a[1].lastUsed||0));for(let[r,a]of s){if(this.mountedPages.size<=this.maxMountedWorldPages)break;a.container.remove(),this.mountedPages.delete(r)}}pruneSvgCache(){let e=[...this.svgCache.entries()].filter(([,a])=>a?.template);if(e.length<=this.maxCachedSvgPages)return;let s=new Set([...this.mountedPages.values()].map(a=>this.svgUrlForPage(a.page)));this.activePage&&s.add(this.svgUrlForPage(this.activePage));let r=e.filter(([a])=>!s.has(a)).sort((a,n)=>(a[1].lastUsed||0)-(n[1].lastUsed||0));for(let[a]of r){if([...this.svgCache.values()].filter(n=>n?.template).length<=this.maxCachedSvgPages)break;this.svgCache.delete(a)}}updateCacheStats(){let e=[...this.svgCache.values()].filter(r=>r?.template);this.lastStats.cachedSvgPages=e.length,this.lastStats.cachedSvgBytes=e.reduce((r,a)=>r+(a.byteLength||0),0);let s=performance?.memory;this.lastStats.heapMb=s?.usedJSHeapSize?s.usedJSHeapSize/1048576:null}};function C1(t,e,s){for(let n of[...t.querySelectorAll("*")]){if(T1.has(n.localName.toLowerCase())){n.remove();continue}for(let i of[...n.attributes]){let o=i.name,c=o.toLowerCase(),l=i.value||"";if(c.startsWith("on")){n.removeAttribute(o);continue}if((c==="href"||c==="xlink:href"||c==="src")&&ch(l)){if((c==="href"||c==="xlink:href")&&n.localName.toLowerCase()==="image"&&H1(l))continue;n.removeAttribute(o);continue}c==="style"&&n.setAttribute(o,W1(l))}}let r=`prism-${ec(s)}-`,a=new Map;for(let n of t.querySelectorAll("[id]")){let i=n.getAttribute("id"),o=`${r}${ec(i)}`;a.set(i,o),n.setAttribute("id",o)}for(let n of t.querySelectorAll("*"))for(let i of[...n.attributes]){let o=i.name.toLowerCase(),c=i.value||"";I1.has(o)&&(c.startsWith("#")&&a.has(c.slice(1))?c=`#${a.get(c.slice(1))}`:q1(c)&&(c=new URL(c,e).toString())),c=X1(c,a),n.setAttribute(i.name,c)}}function eh(t,e,s){let r=new Map,a=new Map,n=new Map,i=[];for(let d of s){let f=P1(d,e);i.push(f),a.set(f.stableKey,f),n.set(Number(f.id||0),f);for(let p of F1(f))r.has(p)||r.set(p,[]),r.get(p).push(f)}let o=new Map,c=new Map,l=new Map;for(let d of i)l.set(d.stableKey,d);for(let d of t.querySelectorAll("[data-uuid], [data-element-key], [data-primitive], [data-ref], [data-pin], [data-object-id], [data-designator], [data-component]")){let f=B1(d,r,e);if(f&&!oh(f)||!f&&!V1(d))continue;let p=L1(d,e),y=f?.stableKey||p,g=f?.netUid||"",u=f?.netName||"";d.classList.add("prism-feature"),d.dataset.featureKey=y,d.dataset.sourceId=f?.sourceId||d.dataset.uuid||d.dataset.elementKey||"",d.dataset.role=f?.kind||d.dataset.primitive||d.dataset.ref||"feature",f?.id&&(d.dataset.featureId=String(f.id)),g&&(d.dataset.netUid=g),u&&(d.dataset.netName=u),d.id||(d.id=`prism-feature-${ec(y)}`),nh(o,y,d),l.set(y,f||{id:0,stableKey:y,kind:d.dataset.role,sourceId:d.dataset.sourceId,sheetInstancePath:e.sheetInstancePath||""}),g&&nh(c,g,d)}for(let[d,f]of o){let p=l.get(d),y=ih(f);p&&y&&(p.domBoundsMm=U1(p.boundsMm,y))}return{featureToElements:o,netToElements:c,featureByKey:l,byId:n,bySource:r,features:i}}function B1(t,e,s){let a=[t.dataset.uuid,t.dataset.elementKey,t.dataset.sourceId,t.dataset.objectId,t.dataset.componentUid,t.dataset.componentUuid,t.dataset.ref&&`${t.dataset.ref}:${t.dataset.pin||""}`].filter(Boolean).flatMap(i=>e.get(i)||[]);if(!a.length)return null;let n=String(t.dataset.primitive||t.dataset.ref||t.dataset.pin||"").toLowerCase();return a.map(i=>({feature:i,score:O1(i,n,s)})).sort((i,o)=>o.score-i.score)[0].feature}function O1(t,e,s){let r=0,a=String(t.kind||"").toLowerCase();return t.sheetInstancePath===s.sheetInstancePath&&(r+=20),t.netUid&&(r+=4),e&&a.includes(e)&&(r+=8),e==="symbol"&&a==="symbol_body"&&(r+=12),(e==="label"||e==="port")&&(a.includes("label")||a.includes("port"))&&(r+=12),e==="sheet"&&a==="sheet"&&(r+=12),a!=="record"&&(r+=2),a.includes("pin")&&(r+=2),r}function P1(t,e){let s=t.sourceId||t.sourceUid||t.uuid||t.objectId||t.stableKey||"";return{...t,id:Number(t.id||0),sourceId:s,stableKey:t.stableKey||`${e.sheetInstancePath||e.id}|${s}|0|${t.kind||"feature"}|0`,sheetInstancePath:t.sheetInstancePath||e.sheetInstancePath||""}}function F1(t){let e=new Set([t.sourceId,t.sourceUid,t.uuid,t.objectId,t.stableKey].filter(Boolean).map(String));return t.reference&&t.pinNumber&&e.add(`${t.reference}:${t.pinNumber}`),t.componentDesignator&&e.add(t.componentDesignator),t.reference&&e.add(t.reference),[...e]}function L1(t,e){let s=t.dataset.uuid||t.dataset.elementKey||t.dataset.objectId||t.dataset.ref||t.id||"svg",r=t.dataset.primitive||t.dataset.role||t.localName||"feature";return`${e.sheetInstancePath||e.id}|${s}|0|${r}|0`}function j1(t){let e=document.createElementNS(Ir,"style");e.textContent=`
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
  `,t.prepend(e)}function th(t){let e=document.createElementNS(Ir,"g");return e.setAttribute("class","prism-svg-net-overlay"),e.setAttribute("data-prism-overlay","net-highlight"),t.append(e),e}function sh(t){let e=document.createElementNS(Ir,"g");return e.setAttribute("class","prism-svg-selection-overlay"),e.setAttribute("data-prism-overlay","selection"),e.style.pointerEvents="none",t.append(e),e}function D1(t){let e=t.cloneNode(!0);e.removeAttribute("id"),e.removeAttribute("data-feature-key"),e.removeAttribute("data-net-uid"),e.removeAttribute("data-net-name"),e.classList.add("prism-svg-net-overlay-clone");for(let s of[e,...Array.from(e.querySelectorAll?.("*")||[])])s instanceof SVGElement&&(s.removeAttribute("filter"),s.style.pointerEvents="none",s.style.stroke="#18ef52",s.style.fill="none",s.style.opacity="0.98",s.style.vectorEffect="non-scaling-stroke");return e}function ih(t){let e=null;for(let s of t)if(s.getBBox)try{let r=s.getBBox(),a=[r.x,r.y,r.x+r.width,r.y+r.height];e=e?[Math.min(e[0],a[0]),Math.min(e[1],a[1]),Math.max(e[2],a[2]),Math.max(e[3],a[3])]:a}catch{}return e}function U1(t,e){return t?e?[Math.min(t[0],e[0]),Math.min(t[1],e[1]),Math.max(t[2],e[2]),Math.max(t[3],e[3])]:t:e}function Tn(t,e){let s=t.getAttribute("viewBox");if(s){let r=s.trim().split(/[\s,]+/).map(Number);if(r.length===4&&r.every(Number.isFinite))return r}return[0,0,e.sourceWidthMm||e.widthMm||1,e.sourceHeightMm||e.heightMm||1]}function rh(){return{featureToElements:new Map,netToElements:new Map,featureByKey:new Map,byId:new Map,bySource:new Map,features:[]}}function z1(t){let e=t?.container?.getBoundingClientRect?.();if(!t?.svg||!t?.page||!e?.width||!e?.height)return .1;let s=Tn(t.svg,t.page);return Math.max(s[2]/e.width,s[3]/e.height)}function G1(t){let e=String(t?.kind||"").toLowerCase(),s=String(t?.semanticRole||"").toLowerCase(),r=`${t?.sourceId||""} ${t?.objectId||""} ${t?.text||""}`.toLowerCase();return e.includes("page")||s.includes("page")||e.includes("background")||s.includes("background")||r.includes("background")||r.includes("sheet_header")||r.includes("sheet header")||r.includes("drawing-sheet")}function K1(t){let e=String(t?.kind||t?.semanticRole||"").toLowerCase();return e.includes("pin")?90:e.includes("label")||e.includes("port")?78:e.includes("wire")||e.includes("bus")||e.includes("junction")?70:e.includes("symbol")||e.includes("component")?54:e.includes("image")?30:20}function oh(t){if(!t||G1(t))return!1;let e=String(t.kind||t.semanticRole||"").toLowerCase();return["pin","label","port","wire","bus","junction","no_connect","symbol","component","sheet","image","text"].some(s=>e.includes(s))}function V1(t){let e=`${t?.dataset?.primitive||""} ${t?.dataset?.ref||""} ${t?.dataset?.role||""} ${t?.dataset?.objectId||""} ${t?.dataset?.text||""}`.toLowerCase();return!e||e.includes("background")||e.includes("sheet_header")||e.includes("sheet header")||e.includes("drawing-sheet")?!1:["pin","label","port","wire","bus","junction","no_connect","symbol","component","sheet","image","text"].some(s=>e.includes(s))}function ah(t){return String(t?.kind||t?.feature?.kind||"").toLowerCase()==="sheet"}function nh(t,e,s){t.has(e)||t.set(e,[]),t.get(e).push(s)}function ch(t){let e=String(t||"").trim().toLowerCase();return!e||e.startsWith("#")?!1:e.startsWith("javascript:")||e.startsWith("data:")||e.startsWith("http://")||e.startsWith("https://")}function H1(t){return/^data:image\/(?:png|jpe?g|gif|webp);base64,[a-z0-9+/=\s]+$/i.test(String(t||"").trim())}function q1(t){let e=String(t||"").trim();return e&&!e.startsWith("#")&&!/^[a-z][a-z0-9+.-]*:/i.test(e)}function W1(t){return String(t||"").replace(/url\(([^)]+)\)/gi,(e,s)=>{let r=s.trim().replace(/^['"]|['"]$/g,"");return ch(r)?"none":e})}function X1(t,e){let s=String(t||"");return s=s.replace(/url\(#([^)]+)\)/g,(r,a)=>e.has(a)?`url(#${e.get(a)})`:r),s=s.replace(/^#(.+)$/,(r,a)=>e.has(a)?`#${e.get(a)}`:r),s}function ec(t){return String(t||"").trim().replace(/[^a-zA-Z0-9_-]+/g,"-").replace(/^-+|-+$/g,"").slice(0,96)||"item"}function An(t,e,s){return Math.max(e,Math.min(s,t))}function dh(t,e,s=0){return[t/1e3,-e/1e3,s]}function $1({rotation:t=0,mirror:e=!1,tilt:s=0}){let r=e?[-1,0,0]:[1,0,0],a=[0,1,0],n=e?[0,0,-1]:[0,0,1],i=Math.cos(t),o=Math.sin(t),c=r.map((g,u)=>i*g+o*a[u]),l=a.map((g,u)=>-o*r[u]+i*g),d=Math.cos(s),f=Math.sin(s),p=n.map((g,u)=>d*g-f*l[u]),y=l.map((g,u)=>f*n[u]+d*g);return{right:c,up:y,back:p}}function sc(t,e,s,r,a=0){let{up:n,back:i}=$1(t),o=dh(t.center[0],t.center[1],a),c=r*3,l=o.map((p,y)=>p+i[y]*c),d=1/(t.zoom*1e3),f=Sa(e*d,s*d,-r*40,r*40);return Ft(f,ka(l,o,n))}function Y1(t,e,s,r){let[a,n,i]=r,o=t[0]*a+t[4]*n+t[8]*i+t[12],c=t[1]*a+t[5]*n+t[9]*i+t[13],l=t[3]*a+t[7]*n+t[11]*i+t[15];return l>0?[(o/l+1)/2*e,(1-c/l)/2*s]:null}function _r(t){let e=t[0]*1e3,s=t[3]*1e3,r=-t[4]*1e3,a=-t[1]*1e3;return{box:{x:e,y:r,w:s-e,h:a-r},bottom:t[2]+t[5]<0}}function rc(t,e){return t?e?t[2]:t[5]:0}function uh(t,e,s,r,a){let n=Lt(t),i=sc(e,s,r,n,e.focusZ??0);return Y1(i,s,r,dh(a[0],a[1],e.focusZ??0))}var J1=([t,e,s,r])=>({x:Math.min(t,s),y:Math.min(e,r),w:Math.abs(s-t),h:Math.abs(r-e)}),tc=t=>[t.x+t.w/2,t.y+t.h/2],lh=new WeakMap;function Q1(t,e){let s=lh.get(t);if(s)return s;let r=new Map,a=new Map;for(let c of t.features.values()){if(c.sourceUid&&r.set(String(c.sourceUid),c),c.kind!=="pad")continue;let l=/^(.*):pad:\d+:(.+)$/.exec(String(c.sourceUid||""));if(!l)continue;let d=`${l[1]}\0${l[2]}`;a.has(d)||a.set(d,[]),a.get(d).push(c)}let n=new Map;for(let c of e?.physical_objects||[])c.kind==="footprint_body"&&c.designator&&c.bbox_mm?.length===4&&n.set(c.designator,c);let i=new Map((e?.physical_objects||[]).map(c=>[c.uid,c])),o={bySource:r,padsByFootprintPin:a,bodies:n,objects:i};return lh.set(t,o),o}function fh({scene:t,topology:e},s,r){let a=String(s),n=t.componentFeatures.get(a);if(!n)return null;let i=Q1(t,e),o=t.features.get(Number(n.featureId)),c=i.bodies.get(a),l=o?.bounds?_r(o.bounds).box:c?J1(c.bbox_mm.map(Number)):null,d=o?.bounds?_r(o.bounds).bottom:String(c?.layer||"").startsWith("B."),f=null;if(r!=null&&r!==""){let y=(e?.terminals||[]).find(u=>u.designator===a&&String(u.pin)===String(r)),g=y?.pcb_pad_id?i.objects.get(y.pcb_pad_id):null;if(f=g?.source_ids?.[0]&&i.bySource.get(String(g.source_ids[0]))||null,!f){let u=i.padsByFootprintPin.get(`${n.footprint}\0${r}`)||[],b=l?tc(l):null,h=1/0;for(let m of u){let v=tc(_r(m.bounds).box),w=b?Math.hypot(v[0]-b[0],v[1]-b[1]):0;w<h&&([h,f]=[w,m])}}}let p=f?.bounds?_r(f.bounds).box:null;return!l&&p&&(l=p,d=_r(f.bounds).bottom),l?{reference:a,pin:f?String(r):null,focus:l,anchor:tc(p||l),anchorBox:p,bottom:d,surfaceZ:rc(t.runtimeBounds,d)}:null}var _n=class{#e=new Map;constructor(e=3e3){this.ttlMs=e}get size(){return this.#e.size}record(e,s,r){this.#e.set(e,{matrix:s,at:r})}release(e){this.#e.delete(e)}clear(){this.#e.clear()}active(e){let s=[];for(let[r,a]of this.#e)e-a.at>this.ttlMs?this.#e.delete(r):s.push(a.matrix);return s}};var Bn=1.5*1024*1024*1024;function ac(t){let e=Number(t);return Number.isFinite(e)&&e>0?e:Bn}function hh(t,e){if(e.netName||e.netUid){let s=e.netUid&&t.find(r=>r.uid===e.netUid)||e.netName&&ms(t,e.netName);return s?{kind:"net",id:Number(s.id)}:{kind:"unresolved"}}return e.netId?{kind:"net",id:Number(e.netId)}:e.featureId?{kind:"feature",id:Number(e.featureId)}:e.reference?{kind:"component",reference:String(e.reference)}:{kind:"board"}}function ph(t,e){if(!t||!e||t.occurrence!=null)return!1;let s=r=>String(r??"");return t.reference||e.reference?s(t.reference)===s(e.reference)&&s(t.pin)===s(e.pin):t.featureId&&e.featureId?Number(t.featureId)===Number(e.featureId):t.netName&&e.netName?s(t.netName)===s(e.netName):t.netCode&&e.netCode?Number(t.netCode)===Number(e.netCode):!1}function bh(t,e){if(e.kind==="net")t.selectNet(e.id,!0);else if(e.kind==="feature")t.selectFeature(e.id,!0);else if(e.kind==="component")t.selectComponent(e.reference,!0);else return!1;return!0}function gh(t,e){return e&&!t?"enter":!e&&t?"leave":null}function Z1(t){return(Array.isArray(t)?t:[]).map((e,s)=>{let r=$i(e?.color??br[s%br.length]);return{key:String(e?.key??s),mark:r,color:`#${(r&16777215).toString(16).padStart(6,"0")}`,members:(Array.isArray(e?.members)?e.members:[]).filter(a=>a&&typeof a.occurrence=="string"&&typeof a.net=="string")}})}function nc(){return{selection:null,gpuBudget:null,navigationSensitivity:null}}var eM=Object.freeze(["setSelection","resize","getViewState","setLayerVisible","applyLayerPreset","setShowBoard","setShowComponents","setShowPlaceholders","setRealisticColors","setBoardLayerVisible","setSeparation","setNavigationSensitivity","showNetLayers","setNetIsolation","setStatsOverlay","getStats","setLodOverride","setGpuBudget","pickAt","projectComponent","projectPoint"]),Rn=class{#e=null;constructor(e=nc()){this.shared=e}get attachedPort(){return this.#e}get port(){let e=this.#e;return e?.isCurrent?.()===!1?null:e}attach(e){if(!e)throw new TypeError("A mode controller attaches to a mounted scene port");this.detach(),this.#e=e,this.replay(e)}detach(){let e=this.#e;this.#e=null,this.release(),e?.dispose?.()}replay(){}release(){}setSelection(e){this.shared.selection=e||null;let s=this.port;s?.takeEcho?.(this.shared.selection)||s&&s.quietly(()=>this.applySelection(s,this.shared.selection))}setGpuBudget(e){this.shared.gpuBudget=e,this.port?.setGpuBudget(ac(e))}resize(){this.port?.resize()}getViewState(){return this.port?.getViewState()??null}setLayerVisible(e,s,r=null){this.port?.setLayerVisible(e,s,r)}applyLayerPreset(e,s=null){this.port?.applyLayerPreset(e,s)}setShowBoard(e){this.port?.setShowBoard(e)}setShowComponents(e){this.port?.setShowComponents(e)}setShowPlaceholders(e){this.port?.setShowPlaceholders(e)}setRealisticColors(e){this.port?.setRealisticColors(e)}setBoardLayerVisible(e,s,r){this.port?.setBoardLayerVisible(e,s,r)}setSeparation(e,s=null){this.port?.setSeparation(e,s)}setNavigationSensitivity(e){this.shared.navigationSensitivity=e,this.port?.setNavigationSensitivity(e)}showNetLayers(){this.port?.showNetLayers()}setNetIsolation(e){this.port?.setNetIsolation(e)}setStatsOverlay(e){this.port?.setStatsOverlay(e)}getStats(){return this.port?.stats()??null}setLodOverride(e){this.port?.setLodOverride(e)}pickAt(e,s){return Promise.resolve(this.port?.pickAt(e,s)??null)}projectComponent(e,s){return this.port?.projectComponent(e,s)??null}projectPoint(e,s){return this.port?.projectPoint(e,s)??null}},tM=Object.freeze(["setHighlightedNets","setHiddenComponents","getComponentReferences","setViewMode","renderInset","insetReady","insetSurfaceZ","releaseInset","insetTarget","projectInset","onSceneChange","insetStats","insetSettings","gpuIdle","loadAnalyticPack","setAnalyticOverlay","setAnalyticVectors","setAnalyticStyle","analyticColormaps","setAnalyticRelief","setClickSelect","analyticProbe","analyticAt","analyticStats","unloadAnalyticPack","loadMeshPack","meshPacks","setMeshPack","setMeshStyle","setMeshSelection","meshElement","meshElementAt","meshWorst","frameMeshElement","meshMarkers","meshStats","unloadMeshPack","cameraState","setCameraState"]),Nn=class extends Rn{#e=[];#r=null;#a="pcb";#o=new Set;#c=null;#t=null;#l=!0;#n=null;#i=new Map;#s={shown:null,style:null,selection:null};attach(e,{workspace:s="pcb"}={}){this.#a=s,super.attach(e)}replay(e){this.#c=e.onSceneChange?.(()=>this.#u())??null,this.#u(),e.setWorkspace(this.#a),this.#r&&e.setHiddenComponents(this.#r),this.shared.gpuBudget!=null&&e.setGpuBudget(ac(this.shared.gpuBudget)),this.shared.navigationSensitivity!=null&&e.setNavigationSensitivity(this.shared.navigationSensitivity),this.shared.selection&&e.quietly(()=>this.applySelection(e,this.shared.selection)),this.#e.length&&this.#d(e,this.#e),this.#t&&this.#f(e,this.#t),this.#i.size&&this.#h(e),this.#l||e.setClickSelect(!1)}async#f(e,s){await e.loadAnalyticPack(s.bytes,s.options),s.overlay&&e.setAnalyticOverlay(s.overlay),this.#n&&e.setAnalyticRelief(this.#n),s.style&&e.setAnalyticStyle(s.style),s.vectors&&e.setAnalyticVectors(s.vectors)}async#h(e){for(let[s,r]of this.#i)await e.loadMeshPack(r,{key:s});this.port===e&&(this.#s.style&&e.setMeshStyle(this.#s.style),this.#s.shown!=null&&e.setMeshPack(this.#s.shown),this.#s.selection!=null&&e.setMeshSelection(this.#s.selection))}release(){this.#c?.(),this.#c=null}applySelection(e,s){s?.occurrence!=null&&e.selectOccurrence(s.occurrence),s?bh(e,hh(e.nets(),s)):e.clearSelection()}setWorkspace(e){this.#a=e,this.port?.setWorkspace(e)}setHighlightedNets(e){this.#e=Array.isArray(e)?[...e]:[];let s=this.port;s&&this.#d(s,this.#e)}#d(e,s){let r=sd(e.nets(),s),a=e.anyEmphasis();e.setHighlightedNetIds(r);let n=e.anyEmphasis(),i=gh(a,n);i==="enter"?e.showNetProbe():i==="leave"&&e.restoreVisibility(),e.isolating()&&n&&e.isolateLitNets()}setHiddenComponents(e){this.#r=Array.isArray(e)?[...e]:[],this.port?.setHiddenComponents(this.#r)}getComponentReferences(){return this.port?.getComponentReferences()??[]}setViewMode(e){this.port?.setViewMode(e)}renderInset(e,s,r){return!!this.port?.renderInset(e,s,r)}insetReady(){return!!this.port?.insetReady()}insetSurfaceZ(e){let s=this.port;return s?rc(s.insetBoard().scene.runtimeBounds,!!e):0}releaseInset(e){this.port?.releaseInset(String(e))}insetTarget(e,s){let r=this.port;return r?fh(r.insetBoard(),e,s):null}projectInset(e,s,r,a){let n=this.port;return n?uh(n.insetBoard().scene.runtimeBounds,e,s,r,a):null}onSceneChange(e){return this.#o.add(e),()=>this.#o.delete(e)}#u(){for(let e of this.#o)e()}insetStats(){return this.port?.insetStats()??null}insetSettings(e){return this.port?.insetSettings(e)??null}gpuIdle(){return this.port?.gpuIdle()??Promise.resolve()}async loadAnalyticPack(e,s={}){let r=e instanceof Uint8Array?e:new Uint8Array(e);return this.#t={bytes:r,options:s,overlay:null,vectors:null,style:this.#t?.style??null},this.port?this.port.loadAnalyticPack(r,s):null}setAnalyticOverlay(e){return this.#t&&(this.#t.overlay=e),this.port?.setAnalyticOverlay(e)??null}setAnalyticVectors(e){return this.#t&&(this.#t.vectors=e),this.port?.setAnalyticVectors(e)??null}setAnalyticStyle(e){return this.#t&&(this.#t.style={...this.#t.style||{},...e}),this.port?.setAnalyticStyle(e)??null}analyticColormaps(){return this.port?.analyticColormaps()??null}setAnalyticRelief(e){return this.#n=e||null,this.port?.setAnalyticRelief(this.#n)??null}setClickSelect(e){this.#l=e!==!1,this.port?.setClickSelect(this.#l)}analyticProbe(e,s){return this.port?.analyticProbe(e,s)??null}analyticAt(e,s){return this.port?.analyticAt(e,s)??Promise.resolve(null)}analyticStats(){return this.port?.analyticStats()??null}unloadAnalyticPack(){this.#t=null,this.port?.unloadAnalyticPack()}cameraState(){return this.port?.cameraState()??null}setCameraState(e){return!!this.port?.setCameraState(e)}async loadMeshPack(e,s={}){let r=e instanceof Uint8Array?e.slice():new Uint8Array(e),a=this.port;if(!a){let i=String(s.key??`mesh ${this.#i.size+1}`);return this.#i.set(i,r),null}let n=await a.loadMeshPack(r,s);return n&&this.#i.set(n.key,r),n}meshPacks(){return this.port?.meshPacks()??[]}setMeshPack(e){return this.#s.shown=e??null,this.#s.selection=null,this.port?.setMeshPack(this.#s.shown)??null}setMeshStyle(e){return this.#s.style={...this.#s.style||{},...e||{}},this.port?.setMeshStyle(e)??null}setMeshSelection(e){this.#s.selection=Number.isInteger(e)?e:null,this.port?.setMeshSelection(this.#s.selection)}meshElement(e){return this.port?.meshElement(e)??null}meshElementAt(e,s){return this.port?.meshElementAt(e,s)??null}meshWorst(e){return this.port?.meshWorst(e)??[]}frameMeshElement(e,s){let r=!!this.port?.frameMeshElement(e,s);return r&&(this.#s.selection=Number(e)),r}meshMarkers(){return this.port?.meshMarkers()??[]}meshStats(){return this.port?.meshStats()??null}unloadMeshPack(e){this.#i.delete(String(e)),this.#s.shown===String(e)&&(this.#s.shown=null),this.port?.unloadMeshPack(e)}},sM=Object.freeze(["setSystemScene","setNetEmphasis","frameNetEmphasis","frameAll","frameBoard","frameParts","setMoveMode","setMoveSpace","previewPose","cancelMove","getMoveState","setAssemblyExplode","setMoveSnap","pickSurfaceAt","setRouteMode","setHarnessEmphasis","setLabelsVisible","setHelpVisible","isHelpVisible","viewAxis"]),Cn=class extends Rn{#e=null;#r=null;#a=null;#o=!1;#c=!1;#t=null;#l=0;#n={...ns};attach(e,{moveAllowed:s=!1}={}){this.#o=!!s,super.attach(e)}replay(e){this.shared.gpuBudget!=null&&e.setGpuBudget(ac(this.shared.gpuBudget)),this.shared.navigationSensitivity!=null&&e.setNavigationSensitivity(this.shared.navigationSensitivity),this.#e&&e.setSystemScene(this.#e),this.#r&&this.#i(e,this.#r),e.setMoveAllowed(this.#o),e.setRouteMode(this.#c),this.#t&&e.setHarnessEmphasis(this.#t),e.setAssemblyExplode(this.#l),e.setMoveSnap({...this.#n}),this.#a!=null&&e.setLabelsVisible(this.#a)}applySelection(e,s){if(!s){e.clearSelection();return}if(e.focusPlacement(s.occurrence)!=="board")return;let r=hh(e.nets(),s);r.kind==="board"?e.selectBoardContext():bh(e,r)}setSystemScene(e){this.#e=e||null,e&&this.port?.setSystemScene(e)}setNetEmphasis(e){this.#r=Array.isArray(e)?e:[];let s=this.port;return s?this.#i(s,this.#r):[]}#i(e,s){let r=e.anyEmphasis(),a=e.setEmphasisSets(Z1(s));if(!a)return[];let n=e.anyEmphasis(),i=gh(r,n);return i==="enter"?e.showNetProbe():i==="leave"&&(e.isolating()&&e.setNetIsolation(!1),e.restoreVisibility()),e.isolating()&&n&&e.isolateLitNets(),a}frameNetEmphasis(e=null,s=null){return this.port?.frameNetEmphasis(e,s)??!1}frameAll(){this.port?.frameAll()}frameBoard(e){return this.port?.frameBoard(e)??!1}frameParts(e){return this.port?.frameParts(e)??!1}setMoveAllowed(e){this.#o=!!e,this.port?.setMoveAllowed(this.#o)}setMoveMode(e,s){this.port?.setMoveMode(e,s)}setMoveSpace(e){this.port?.setMoveSpace(e)}setRouteMode(e){this.#c=!!e,this.port?.setRouteMode(this.#c)}setHarnessEmphasis(e){this.#t=e??{},this.port?.setHarnessEmphasis(this.#t)}previewPose(e){this.port?.previewPose(e)}cancelMove(){this.port?.cancelMove()}getMoveState(){return this.port?.getMoveState()??null}setAssemblyExplode(e){this.#l=Math.max(0,Math.min(1,Number(e)||0)),this.port?.setAssemblyExplode(this.#l)}setMoveSnap(e){this.#n=qa(e,this.#n),this.port?.setMoveSnap({...this.#n})}pickSurfaceAt(e,s){return this.port?.pickSurfaceAt(e,s)??null}setLabelsVisible(e){this.#a=!!e,this.port?.setLabelsVisible(this.#a)}setHelpVisible(e){this.port?.setHelpVisible(e)}isHelpVisible(){return!!this.port?.isHelpVisible()}viewAxis(e,s=!1){this.port?.viewAxis(e,s)}};function mh(t){let e=(s,r)=>{for(let a of s)Object.defineProperty(t,a,{configurable:!0,writable:!0,value(...n){return r(this)[a](...n)}})};e(eM,s=>s.activeMode),e(tM,s=>s.modes.board),e(sM,s=>s.modes.system)}var ic=Object.freeze({viridis:["#440154","#482878","#3e4989","#31688e","#26828e","#1f9e89","#35b779","#6ece58","#b5de2b","#fde725"],inferno:["#000004","#1b0c41","#4a0c6b","#781c6d","#a52c60","#cf4446","#ed6925","#fb9b06","#f7d13d","#fcffa4"],magma:["#000004","#180f3d","#440f76","#721f81","#9e2f7f","#cd4071","#f1605d","#fd9668","#feca8d","#fcfdbf"],plasma:["#0d0887","#46039f","#7201a8","#9c179e","#bd3786","#d8576b","#ed7953","#fb9f3a","#fdca26","#f0f921"],cividis:["#00224e","#123570","#3b496c","#575d6d","#707173","#8a8678","#a59c74","#c3b369","#e1cc55","#fee838"],turbo:["#30123b","#4662d7","#36aaf9","#1ae4b6","#72fe5e","#c8ef34","#faba39","#f66b19","#ca2a04","#7a0403"],coolwarm:["#3b4cc0","#6788ee","#9abbff","#c9d7f0","#edd1c2","#f7a889","#e26952","#b40426"],ember:["#e0e3ed","#ff9e1f","#db141a"],ice:["#f4f7fb","#9ecae1","#2171b5","#08306b"],white:["#fafaf5","#fafaf5"],greys:["#f7f7f7","#bdbdbd","#737373","#252525"]}),ct=256,Ss=Object.freeze({fieldColormap:"viridis",arrowColormap:"ember",arrowDensity:70,arrowWidth:.07,arrowMinLength:.3,arrowOutline:[.05,.05,.07,.85]});function yh(t){let e=String(t).replace(/^#/,"");if(!/^[0-9a-fA-F]{6}$/.test(e))throw new TypeError(`colour ${t} is not #rrggbb`);return[0,2,4].map(s=>Number.parseInt(e.slice(s,s+2),16)/255)}function Rr(t){if(Array.isArray(t)){if(t.length<2)throw new TypeError("a colormap needs two or more stops");return t.forEach(yh),[...t]}let e=ic[t];if(!e)throw new TypeError(`unknown colormap ${t}`);return[...e]}function Us(t,e=ct){let s=Rr(t).map(yh),r=new Float32Array(e*4);for(let a=0;a<e;a++){let n=a/(e-1)*(s.length-1),i=Math.min(s.length-2,Math.floor(n)),o=n-i;for(let c=0;c<3;c++)r[a*4+c]=s[i][c]*(1-o)+s[i+1][c]*o;r[a*4+3]=1}return r}function oc(t={},e=Ss){let s={...e,...t||{}};Rr(s.fieldColormap),Rr(s.arrowColormap);let r=(a,n)=>{if(!(Number(s[a])>0&&Number(s[a])<=n))throw new RangeError(`${a} must be in (0, ${n}]`);s[a]=Number(s[a])};if(r("arrowDensity",400),r("arrowWidth",.5),r("arrowMinLength",1),!Array.isArray(s.arrowOutline)||s.arrowOutline.length!==4)throw new TypeError("arrowOutline is [r, g, b, a]");return s}var zs=class{__destroy_into_raw(){let e=this.__wbg_ptr;return this.__wbg_ptr=0,vh.unregister(this),e}free(){let e=this.__destroy_into_raw();$.__wbg_analyticpack_free(e,0)}barrelRecords(){let e=$.analyticpack_barrelRecords(this.__wbg_ptr);return Fr.__wrap(e)}bindingJson(e){let s,r;try{let i=$.analyticpack_bindingJson(this.__wbg_ptr,e);var a=i[0],n=i[1];if(i[3])throw a=0,n=0,On(i[2]);return s=a,r=n,jr(a,n)}finally{$.__wbindgen_free(s,r,1)}}headerJson(){let e,s;try{let n=$.analyticpack_headerJson(this.__wbg_ptr);var r=n[0],a=n[1];if(n[3])throw r=0,a=0,On(n[2]);return e=r,s=a,jr(r,a)}finally{$.__wbindgen_free(e,s,1)}}lowerSlice(e,s){let r=oM(e,$.__wbindgen_malloc,$.__wbindgen_realloc),a=Dr,n=$.analyticpack_lowerSlice(this.__wbg_ptr,r,a,s);if(n[2])throw On(n[1]);return Lr.__wrap(n[0])}constructor(e){let s=iM(e,$.__wbindgen_malloc),r=Dr,a=$.analyticpack_new(s,r);if(a[2])throw On(a[1]);return this.__wbg_ptr=a[0],vh.register(this,this.__wbg_ptr,this),this}operationNetIndices(e){let s=$.analyticpack_operationNetIndices(this.__wbg_ptr,e);var r=vt(s[0],s[1]).slice();return $.__wbindgen_free(s[0],s[1]*4,4),r}};Symbol.dispose&&(zs.prototype[Symbol.dispose]=zs.prototype.free);var Fr=class t{static __wrap(e){let s=Object.create(t.prototype);return s.__wbg_ptr=e,wh.register(s,s.__wbg_ptr,s),s}__destroy_into_raw(){let e=this.__wbg_ptr;return this.__wbg_ptr=0,wh.unregister(this),e}free(){let e=this.__destroy_into_raw();$.__wbg_barrelrecords_free(e,0)}floats(){let e=$.barrelrecords_floats(this.__wbg_ptr);var s=Pn(e[0],e[1]).slice();return $.__wbindgen_free(e[0],e[1]*4,4),s}skipped(){return $.barrelrecords_skipped(this.__wbg_ptr)>>>0}words(){let e=$.barrelrecords_words(this.__wbg_ptr);var s=vt(e[0],e[1]).slice();return $.__wbindgen_free(e[0],e[1]*4,4),s}};Symbol.dispose&&(Fr.prototype[Symbol.dispose]=Fr.prototype.free);var Lr=class t{static __wrap(e){let s=Object.create(t.prototype);return s.__wbg_ptr=e,xh.register(s,s.__wbg_ptr,s),s}__destroy_into_raw(){let e=this.__wbg_ptr;return this.__wbg_ptr=0,xh.unregister(this),e}free(){let e=this.__destroy_into_raw();$.__wbg_loweredslicerecords_free(e,0)}batches(){let e=$.loweredslicerecords_batches(this.__wbg_ptr);var s=vt(e[0],e[1]).slice();return $.__wbindgen_free(e[0],e[1]*4,4),s}contourEdgeOperations(){let e=$.loweredslicerecords_contourEdgeOperations(this.__wbg_ptr);var s=vt(e[0],e[1]).slice();return $.__wbindgen_free(e[0],e[1]*4,4),s}contourEdges(){let e=$.loweredslicerecords_contourEdges(this.__wbg_ptr);var s=Pn(e[0],e[1]).slice();return $.__wbindgen_free(e[0],e[1]*4,4),s}covers(){let e=$.loweredslicerecords_covers(this.__wbg_ptr);var s=vt(e[0],e[1]).slice();return $.__wbindgen_free(e[0],e[1]*4,4),s}cutIndices(){let e=$.loweredslicerecords_cutIndices(this.__wbg_ptr);var s=vt(e[0],e[1]).slice();return $.__wbindgen_free(e[0],e[1]*4,4),s}edgeCuts(){let e=$.loweredslicerecords_edgeCuts(this.__wbg_ptr);var s=vt(e[0],e[1]).slice();return $.__wbindgen_free(e[0],e[1]*4,4),s}fanVertices(){let e=$.loweredslicerecords_fanVertices(this.__wbg_ptr);var s=Pn(e[0],e[1]).slice();return $.__wbindgen_free(e[0],e[1]*4,4),s}outlineEdges(){let e=$.loweredslicerecords_outlineEdges(this.__wbg_ptr);var s=Pn(e[0],e[1]).slice();return $.__wbindgen_free(e[0],e[1]*4,4),s}outlineShapes(){let e=$.loweredslicerecords_outlineShapes(this.__wbg_ptr);var s=vt(e[0],e[1]).slice();return $.__wbindgen_free(e[0],e[1]*4,4),s}shapeCuts(){let e=$.loweredslicerecords_shapeCuts(this.__wbg_ptr);var s=vt(e[0],e[1]).slice();return $.__wbindgen_free(e[0],e[1]*4,4),s}shapes(){let e=$.loweredslicerecords_shapes(this.__wbg_ptr);var s=vt(e[0],e[1]).slice();return $.__wbindgen_free(e[0],e[1]*4,4),s}statsJson(){let e,s;try{let r=$.loweredslicerecords_statsJson(this.__wbg_ptr);return e=r[0],s=r[1],jr(r[0],r[1])}finally{$.__wbindgen_free(e,s,1)}}subtractShapes(){return $.loweredslicerecords_subtractShapes(this.__wbg_ptr)>>>0}};Symbol.dispose&&(Lr.prototype[Symbol.dispose]=Lr.prototype.free);function rM(){return{__proto__:null,"./prism_kicad_analytic_bg.js":{__proto__:null,__wbg___wbindgen_throw_bb96b2010945f0bc:function(e,s){throw new Error(jr(e,s))},__wbindgen_cast_0000000000000001:function(e,s){return jr(e,s)},__wbindgen_init_externref_table:function(){let e=$.__wbindgen_externrefs,s=e.grow(4);e.set(0,void 0),e.set(s+0,void 0),e.set(s+1,null),e.set(s+2,!0),e.set(s+3,!1)}}}}var vh=typeof FinalizationRegistry>"u"?{register:()=>{},unregister:()=>{}}:new FinalizationRegistry(t=>$.__wbg_analyticpack_free(t,1)),wh=typeof FinalizationRegistry>"u"?{register:()=>{},unregister:()=>{}}:new FinalizationRegistry(t=>$.__wbg_barrelrecords_free(t,1)),xh=typeof FinalizationRegistry>"u"?{register:()=>{},unregister:()=>{}}:new FinalizationRegistry(t=>$.__wbg_loweredslicerecords_free(t,1));function Pn(t,e){return t=t>>>0,aM().subarray(t/4,t/4+e)}function vt(t,e){return t=t>>>0,nM().subarray(t/4,t/4+e)}var Nr=null;function aM(){return(Nr===null||Nr.byteLength===0)&&(Nr=new Float32Array($.memory.buffer)),Nr}function jr(t,e){return lM(t>>>0,e)}var Cr=null;function nM(){return(Cr===null||Cr.byteLength===0)&&(Cr=new Uint32Array($.memory.buffer)),Cr}var Br=null;function Or(){return(Br===null||Br.byteLength===0)&&(Br=new Uint8Array($.memory.buffer)),Br}function iM(t,e){let s=e(t.length*1,1)>>>0;return Or().set(t,s/1),Dr=t.length,s}function oM(t,e,s){if(s===void 0){let o=Pr.encode(t),c=e(o.length,1)>>>0;return Or().subarray(c,c+o.length).set(o),Dr=o.length,c}let r=t.length,a=e(r,1)>>>0,n=Or(),i=0;for(;i<r;i++){let o=t.charCodeAt(i);if(o>127)break;n[a+i]=o}if(i!==r){i!==0&&(t=t.slice(i)),a=s(a,r,r=i+t.length*3,1)>>>0;let o=Or().subarray(a+i,a+r),c=Pr.encodeInto(t,o);i+=c.written,a=s(a,r,i,1)>>>0}return Dr=i,a}function On(t){let e=$.__wbindgen_externrefs.get(t);return $.__externref_table_dealloc(t),e}var Fn=new TextDecoder("utf-8",{ignoreBOM:!0,fatal:!0});Fn.decode();var cM=2146435072,cc=0;function lM(t,e){return cc+=e,cc>=cM&&(Fn=new TextDecoder("utf-8",{ignoreBOM:!0,fatal:!0}),Fn.decode(),cc=e),Fn.decode(Or().subarray(t,t+e))}var Pr=new TextEncoder;"encodeInto"in Pr||(Pr.encodeInto=function(t,e){let s=Pr.encode(t);return e.set(s),{read:t.length,written:s.length}});var Dr=0,dM,uM,$;function fM(t,e){return uM=t,$=t.exports,dM=e,Nr=null,Cr=null,Br=null,$.__wbindgen_start(),$}async function hM(t,e){if(typeof Response=="function"&&t instanceof Response){if(!t.ok)throw new Error(`failed to fetch Wasm: ${t.status} ${t.statusText} fetching '${t.url}'`);if(typeof WebAssembly.instantiateStreaming=="function")try{return await WebAssembly.instantiateStreaming(t,e)}catch(a){if(s(t.type)&&t.headers.get("Content-Type")!=="application/wasm")console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n",a);else throw a}let r=await t.arrayBuffer();return await WebAssembly.instantiate(r,e)}else{let r=await WebAssembly.instantiate(t,e);return r instanceof WebAssembly.Instance?{instance:r,module:t}:r}function s(r){switch(r){case"basic":case"cors":case"default":return!0}return!1}}async function Mh(t){if($!==void 0)return $;t!==void 0&&(Object.getPrototypeOf(t)===Object.prototype?{module_or_path:t}=t:console.warn("using deprecated parameters for the initialization function; pass a single object instead")),t===void 0&&(t=new URL("prism_kicad_analytic_bg.wasm",import.meta.url));let e=rM();(typeof t=="string"||typeof Request=="function"&&t instanceof Request||typeof URL=="function"&&t instanceof URL)&&(t=fetch(t));let{instance:s,module:r}=await hM(await t,e);return fM(s,r)}var kh={schema:"prism.vendored_wasm.a0",purpose:"Reads materialization packs (kicad_monkey.materialization.a1 and a0) in the browser and lowers their slices for the analytic renderer.",source:{repository:"this repository",crate:"prism-kicad-wasm",native_src_rs_tree:"d8f684e585bc47d497a1be2034e52cb86ae3c61f",license:"MIT"},build:{target:"wasm32-unknown-unknown",profile:"release",features:["materialization"],wasm_bindgen:"0.2.127",rustc:"rustc 1.98.0 (88d9e12ae 2026-08-18)",command:"node scripts/build-analytic-wasm.mjs"},files:{"prism_kicad_analytic.js":"c93b31ad6ad5e7bc4ef2b0e658e1f514c81a9124dfc6a42db5ea1c5fa96d5fd9","prism_kicad_analytic_bg.wasm":"ff0e82c8f0083a32dd47bd265aff6d4a3f0ce0972f8080d9144cc9fd1e410934"}};var Sh="prism-kicad-analytic.wasm",bM=Object.freeze(["kicad_monkey.materialization.a1","kicad_monkey.materialization.a0"]),Es=1e3,lc=null;function Gs(){return String(kh.files?.["prism_kicad_analytic_bg.wasm"]||"").slice(0,16)}function Ih(){let t=Gs();try{return new URL(`${Sh}?v=${t}`,import.meta.url)}catch{return`/${Sh}?v=${t}`}}function gM(t=Ih()){return lc??=Mh({module_or_path:t}).catch(e=>{throw lc=null,e}),lc}function mM(t,e,s=Es){let r=t.lowerSlice(e,s);try{return{shapes:new Uint32Array(r.shapes()),subtractShapes:r.subtractShapes(),fanVertices:new Float32Array(r.fanVertices()),covers:new Uint32Array(r.covers()),batches:new Uint32Array(r.batches()),contourEdges:new Float32Array(r.contourEdges()),contourEdgeOperations:new Uint32Array(r.contourEdgeOperations()),shapeCuts:new Uint32Array(r.shapeCuts()),edgeCuts:new Uint32Array(r.edgeCuts()),cutIndices:new Uint32Array(r.cutIndices()),outlineEdges:new Float32Array(r.outlineEdges()),outlineShapes:new Uint32Array(r.outlineShapes()),stats:JSON.parse(r.statsJson())}}finally{r.free()}}function Ur(){return String(Ih())}async function zr(t,{wasm:e}={}){await gM(e);let s=new zs(t instanceof Uint8Array?t:new Uint8Array(t)),r=JSON.parse(s.headerJson());if(!bM.includes(r.schema))throw new Error(`unsupported materialization schema ${r.schema}`);return{header:r,lowerSlice(a,n=Es){return mM(s,a,n)},barrels(){let a=s.barrelRecords();try{return{floats:new Float32Array(a.floats()),words:new Uint32Array(a.words()),skipped:a.skipped()}}finally{a.free()}},binding(a){return JSON.parse(s.bindingJson(a))},netIndices(){return new Uint32Array(s.operationNetIndices(Ks(r)))},free(){s.free()}}}function Ks(t){return(t.chunks||[]).reduce((e,s)=>e+Number(s.operation_count||0),0)}function yM(t,e){let s=null;for(let r of t.chunks||[]){if(r.slice_key!==e)continue;let a=r.bounds,n=[a.min_x_nm,a.min_y_nm,a.max_x_nm,a.max_y_nm].map(i=>i/1e6);s=s?[Math.min(s[0],n[0]),Math.min(s[1],n[1]),Math.max(s[2],n[2]),Math.max(s[3],n[3])]:n}return s}var vM={conductor:"copper",solder_mask:"mask",silkscreen:"silk",paste:"paste",dielectric:"dielectric"},_h=1e-6,Rh=2e-6,Eh=1e-7,Ah={"fr4 natural":[109,116,75],"ptfe natural":[252,252,250],polyimide:[205,130,0],"phenolic natural":[92,17,6],aluminum:[213,213,213]};function wM(t){let e=String(t||"").trim(),s=/^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(e);return[...(s?[0,2,4].map(a=>parseInt(s[1].slice(a,a+2),16)):Ah[e.toLowerCase()]||Ah["fr4 natural"]).map(a=>a/255),1]}function Nh(t,e,s=0){let r=new Map((e||[]).map(u=>[String(u.name),u])),a=[...t.stack?.slices||[]].sort((u,b)=>u.order-b.order),n=a.filter(u=>u.role==="conductor"),i=u=>Number(r.get(String(u?.kicad_layer||""))?.id||0),o=i(n[0]),c=i(n[n.length-1]),l=[],d=[];for(let u of a){let b=vM[u.role],h=r.get(String(u.kicad_layer||"")),m=yM(t,u.key);if(!b||!h||!m){b&&d.push(u.key);continue}let v=Number(h.z_mm||0)/1e3+s,w=(Number(h.thickness_mm)||Number(u.thickness_nm||0)/1e6)/2e3,x=u.side==="back"||b!=="dielectric"&&b!=="copper"&&v<s,A={key:u.key,role:b,layerId:Number(h.id),side:u.side||null,bounds:m};if(b==="dielectric"){A.color=wM(h.color);let S=[...n].reverse().find(I=>I.order<u.order),T=n.find(I=>I.order>u.order),N=[i(S)||i(T),i(T)||i(S)],_={zTop:v+w,zBottom:v-w};l.push({...A,..._,face:"top",z:v+w-Eh,faceDown:!1,outer:!1,offsetLayers:N}),l.push({...A,..._,face:"bottom",z:v-w+Eh,faceDown:!0,outer:!1,offsetLayers:N})}else if(b==="copper"){let S=n.indexOf(u),T=S===n.length-1&&n.length>1,N=S===0||T,_={...A,bottom:T,outer:N,zTop:v+w,zBottom:v-w,offsetLayers:[Number(h.id),Number(h.id)]};l.push({..._,face:"top",z:v+w,faceDown:!1,mark:N&&!T,walls:!T}),l.push({..._,face:"bottom",z:v-w,faceDown:!0,mark:T,walls:T})}else{let S=b==="silk"?Rh:b==="paste"?_h:0,T=x?c:o;l.push({...A,z:x?v-w-S:v+w+S,faceDown:x,outer:!1,thickness:w*2,offsetLayers:[T,T]})}}xM(l);let f=l.filter(u=>u.role==="dielectric"),p=f.filter(u=>!u.faceDown).sort((u,b)=>b.z-u.z)[0],y=f.filter(u=>u.faceDown).sort((u,b)=>u.z-b.z)[0];for(let u of f)u.skin=u===p||u===y;let g={dielectric:0,copper:1,mask:2,paste:3,silk:4};return l.sort((u,b)=>g[u.role]-g[b.role]),{planned:l,unmatched:d}}function xM(t){for(let e of t){if(e.role!=="mask"&&e.role!=="silk"&&e.role!=="paste")continue;let s=t.find(c=>c.role==="copper"&&c.mark&&c.faceDown===e.faceDown);if(!s)continue;let r=e.faceDown?-1:1,a=e.faceDown?s.zTop:s.zBottom,n=e.faceDown?s.zBottom:s.zTop,o=t.find(c=>c.role==="mask"&&c.faceDown===e.faceDown)?.thickness||0;e.role==="mask"?(e.coat=o,e.zLow=a+r*o):e.role==="silk"?e.zLow=a+r*(o+Rh):e.z=n+r*_h}}function hc(t,e){let s=new Float32Array(Math.max(1,e)).fill(Number.NaN);if(ArrayBuffer.isView(t)||Array.isArray(t))for(let r=0;r<Math.min(e,t.length);r+=1)s[r]=Number(t[r]);else for(let[r,a]of Object.entries(t||{})){let n=Number(r);Number.isInteger(n)&&n>=0&&n<e&&(s[n]=Number(a))}return s}function Vs(t){let e=1/0,s=-1/0;for(let r of t)Number.isFinite(r)&&(e=Math.min(e,r),s=Math.max(s,r));return Number.isFinite(e)?[e,s]:[0,1]}function jn(t){let e=new Map,s=1e3;for(let r of t.slices||[]){if(!(r.nx>0&&r.ny>0)||r.values.length!==r.nx*r.ny)throw new Error(`grid field slice ${r.slice_key} has ${r.values.length} values for ${r.nx} x ${r.ny} cells`);e.set(r.slice_key,{originMm:[(t.origin_x_m+r.ix0*t.dx_m)*s,(t.origin_y_m+r.iy0*t.dy_m)*s],pitchMm:[t.dx_m*s,t.dy_m*s],width:r.nx,height:r.ny,values:r.values})}return e}function Ch(t){let e=new Map;for(let r of t||[])e.has(r.slice_key)||e.set(r.slice_key,[]),e.get(r.slice_key).push(r);let s=new Map;for(let[r,a]of e){let n=Number(a[0].pitch_nm);if(!(n>0)||a.some(p=>Number(p.pitch_nm)!==n))throw new Error(`field tiles of ${r} must share one positive pitch`);let i=Math.min(...a.map(p=>p.origin_nm[0])),o=Math.min(...a.map(p=>p.origin_nm[1])),c=(p,y)=>{let g=(p-y)/n;if(!Number.isInteger(g))throw new Error(`field tile of ${r} is off its pitch grid`);return g},l=Math.max(...a.map(p=>c(p.origin_nm[0],i)+p.width)),d=Math.max(...a.map(p=>c(p.origin_nm[1],o)+p.height)),f=new Float32Array(l*d).fill(Number.NaN);for(let p of a){let y=c(p.origin_nm[0],i),g=c(p.origin_nm[1],o);for(let u=0;u<p.height;u+=1)f.set(p.values.subarray?p.values.subarray(u*p.width,(u+1)*p.width):p.values.slice(u*p.width,(u+1)*p.width),(g+u)*l+y)}s.set(r,{originMm:[i/1e6,o/1e6],pitchMm:n/1e6,width:l,height:d,values:f})}return s}var dc=8,Ln=8,Th=4294967295,MM=Object.freeze({unplated:2,tentedFront:4,tentedBack:8,coveredFront:16,coveredBack:32,pluggedFront:64,pluggedBack:128,filled:256,capped:512,castellated:1024}),uc=16;function kM(t,e,s){let r=null;for(let a=0;t&&a+3<t.length;a+=4){let n=[t[a],t[a+1]],i=[t[a+2],t[a+3]],o=[i[0]-n[0],i[1]-n[1]],c=o[0]*o[0]+o[1]*o[1];if(c<=0)continue;let l=Math.max(0,Math.min(1,((e[0]-n[0])*o[0]+(e[1]-n[1])*o[1])/c)),d=Math.hypot(e[0]-n[0]-l*o[0],e[1]-n[1]-l*o[1]);if(d>s||r&&d>=r.distance)continue;let f=Math.sqrt(c),p=[o[1]/f,o[0]/f];r={distance:d,normal:p,offset:(p[0]*n[0]-p[1]*n[1])/1e3}}return r&&{normal:r.normal,offset:r.offset}}function Bh(t,e,s,r=null){let a=(t.stack?.slices||[]).filter(y=>y.role==="conductor").sort((y,g)=>y.order-g.order),n=new Map((s||[]).filter(y=>y.role===void 0||y.role==="copper").map(y=>[y.key,y])),i=y=>{let g=n.get(y.key);if(!g)return null;if(g.zTop!==void 0)return{top:g.zTop,bottom:g.zBottom,layerId:g.layerId};let u=Number(y.thickness_nm||0)/1e9;return g.bottom?{top:g.z+u,bottom:g.z,layerId:g.layerId}:{top:g.z,bottom:g.z-u,layerId:g.layerId}},o=Math.floor(e.floats.length/dc),c=new ArrayBuffer(o*uc*4),l=new Float32Array(c),d=new Uint32Array(c),f=0,p=e.skipped||0;for(let y=0;y<o;y+=1){let g=e.floats.subarray(y*dc,(y+1)*dc),u=e.words.subarray(y*Ln,(y+1)*Ln),[b,h]=[Math.min(u[1],u[2]),Math.max(u[1],u[2])],m=a.filter(S=>S.order>=b&&S.order<=h&&(u[3]===Th||S.order>u[3])&&(u[4]===Th||S.order<u[4])),v=m.length?i(m[0]):null,w=m.length?i(m[m.length-1]):null;if(!v||!w){p+=1;continue}let x=f*uc;l.set([g[0]/1e3,-g[1]/1e3,g[2]/1e3,-g[3],g[4]/1e3,g[5]/1e3,v.top,w.bottom],x),d.set([u[0],v.layerId,w.layerId,u[5]],x+8);let A=u[5]&MM.castellated?kM(r,[g[0],g[1]],g[4]+g[2]):null;l.set(A?[A.normal[0],A.normal[1],A.offset,0]:[0,0,1,0],x+12),f+=1}return{data:c.slice(0,f*uc*4),count:f,skipped:p}}var fc=12,SM=0,EM=1;function Oh(t,e,s,r=0){let a=(s||[]).filter(y=>y.role==="soldermask").map(y=>Number(y.z_mm)/1e3+r+Math.sign(Number(y.z_mm))*Number(y.thickness_mm||0)/2e3),n=a.length?Math.max(...a):null,i=a.length?Math.min(...a):null,o=t.filter(y=>y.role==="dielectric"&&y.face==="top"&&e.get(y.key)?.contourEdges?.length),c=[],l=(y,g,u,b,h,m)=>{let v=e.get(y.key).contourEdges;for(let w=0;w+3<v.length;w+=4)c.push([v[w],v[w+1],v[w+2],v[w+3],g,u,b,h,m])};for(let y of o)l(y,y.zTop,y.zBottom,y.offsetLayers[0],y.offsetLayers[1],SM);for(let y of t.filter(g=>g.role==="copper"&&g.face==="top")){let g=w=>Math.min(Math.abs(w.zBottom-y.zTop),Math.abs(w.zTop-y.zBottom)),u=[...o].sort((w,x)=>g(w)-g(x))[0];if(!u)continue;let b=y.outer&&!y.bottom,h=y.outer&&y.bottom,m=b&&n!=null?Math.max(n,y.zTop):y.zTop,v=h&&i!=null?Math.min(i,y.zBottom):y.zBottom;l(u,m,v,y.layerId,y.layerId,EM)}let d=new ArrayBuffer(c.length*fc*4),f=new Float32Array(d),p=new Uint32Array(d);return c.forEach(([y,g,u,b,h,m,v,w,x],A)=>{f.set([y/1e3,-g/1e3,u/1e3,-b/1e3,h,m,0,0],A*fc),p.set([v,w,x,0],A*fc+8)}),{data:d,count:c.length}}function Ph(t,e){let s=new Map;for(let o of e||[])for(let c of o?.aliases||[])s.has(String(c))||s.set(String(c),Number(o.id));for(let o of e||[])o?.name&&s.set(String(o.name),Number(o.id));let r=t.header.nets||[];if(typeof t.netIndices=="function"){let o=new Uint32Array(r.length+1);r.forEach((d,f)=>{o[f+1]=s.get(d.name??d.key)||s.get(d.key)||0});let c=t.netIndices(),l=new Uint32Array(c.length);for(let d=0;d<c.length;d+=1)l[d]=o[c[d]];return l}let a=new Map(r.map(o=>[o.key,o.name])),n=Ks(t.header),i=new Uint32Array(n);for(let o=0;o<n;o+=1){let c=t.binding(o)?.net_key;c&&(i[o]=s.get(a.get(c)??c)||0)}return i}var Fh={Uint32Array,Float32Array},Gr=".board";function Lh(t,e,s){return{header:t,barrelFloats:e.floats,barrelWords:e.words,barrelSkipped:e.skipped,netIndices:s}}function Dn(t,e,s,r){return`analytic-lowered-a1/${t}/${e}/${s}/${r}`}function AM(t){let e=[],s=[];for(let[d,f]of Object.entries(t)){if(!ArrayBuffer.isView(f))continue;let p=f.constructor.name;if(!Fh[p])throw new TypeError(`cannot cache a ${p} (${d})`);e.push({name:d,kind:p,length:f.length}),s.push(new Uint8Array(f.buffer,f.byteOffset,f.byteLength))}let r=Object.fromEntries(Object.entries(t).filter(([,d])=>!ArrayBuffer.isView(d))),a=new TextEncoder().encode(JSON.stringify({fields:e,rest:r})),n=Math.ceil(a.length/4)*4,i=8+n+s.reduce((d,f)=>d+Math.ceil(f.length/4)*4,0),o=new Uint8Array(i),c=new DataView(o.buffer);c.setUint32(0,1280527440,!0),c.setUint32(4,a.length,!0),o.set(a,8);let l=8+n;for(let d of s)o.set(d,l),l+=Math.ceil(d.length/4)*4;return o}function Un(t){let e=t instanceof Uint8Array?t:new Uint8Array(t);if(e.length<8)return null;let s=new DataView(e.buffer,e.byteOffset,e.byteLength);if(s.getUint32(0,!0)!==1280527440)return null;let r=s.getUint32(4,!0),a;try{a=JSON.parse(new TextDecoder().decode(e.subarray(8,8+r)))}catch{return null}let n={...a.rest},i=8+Math.ceil(r/4)*4;for(let{name:o,kind:c,length:l}of a.fields){let d=Fh[c];if(!d)return null;let f=l*d.BYTES_PER_ELEMENT;if(i+f>e.length||(e.byteOffset+i)%d.BYTES_PER_ELEMENT)return null;n[o]=new d(e.buffer,e.byteOffset+i,l),i+=Math.ceil(f/4)*4}return n}async function Kr(t,{cacheKey:e,wasmKey:s,toleranceNm:r},a){let n=new Map;return!t?.read||!e||await Promise.all(a.map(async i=>{try{let o=await t.read(Dn(e,s,r,i)),c=o?Un(o):null;c&&n.set(i,c)}catch{}})),n}function pc(t,{cacheKey:e,wasmKey:s,toleranceNm:r},a){return!t?.write||!e?Promise.resolve():Promise.all([...a].map(([n,i])=>t.write(Dn(e,s,r,n),i instanceof Uint8Array?i:AM(i)).catch(()=>{}))).then(()=>{})}function jh(t,e,s){return`analytic-lowered-a1/${t}/${e}/${s}/.complete`}async function Dh(t,{cacheKey:e,wasmKey:s,toleranceNm:r}){if(!t?.read||!e)return!1;try{return!!await t.read(jh(e,s,r))}catch{return!1}}async function Uh(t,{cacheKey:e,wasmKey:s,toleranceNm:r},a=Promise.resolve()){!t?.write||!e||(await a,await t.write(jh(e,s,r),new Uint8Array([1])).catch(()=>{}))}var TM="prism-semantic-viewer-lower.js",zn=3;function IM(){if(typeof Worker>"u")return null;try{let t=new URL(import.meta.url),e=t.searchParams.get("v");return new URL(`${TM}${e?`?v=${e}`:""}`,t)}catch{return null}}function Gn(t,e=globalThis.navigator?.hardwareConcurrency||4){return Math.max(1,Math.min(zn,Math.max(1,e-1),t))}function _M(t,e,s){let r=Array.from({length:Math.max(1,s)},()=>({keys:[],load:0})),a=new Map(t.map((i,o)=>[i,o])),n=[...t].sort((i,o)=>(e.get(o)||1)-(e.get(i)||1)||a.get(i)-a.get(o));for(let i of n){let o=r.reduce((c,l)=>l.load<c.load?l:c,r[0]);o.keys.push(i),o.load+=e.get(i)||1}return r.filter(i=>i.keys.length).map(i=>i.keys.sort((o,c)=>a.get(o)-a.get(c)))}function zh(t){let e=new Map;for(let s of t?.chunks||[])e.set(s.slice_key,(e.get(s.slice_key)||0)+Number(s.operation_count||0));return e}var bc=new Map;function mc(t){if(!bc.has(t)){let e=typeof WebAssembly?.compileStreaming=="function"&&typeof fetch=="function"?WebAssembly.compileStreaming(fetch(t)).catch(()=>null):Promise.resolve(null);bc.set(t,e)}return bc.get(t)}var Vr=class t{static start(e,s,r=Gn(zn)){let a=IM();if(!a||typeof s!="string")return null;let n=[],i=mc(s);for(let o=0;o<r;o+=1){let c;try{c=new Worker(a,{type:"module",name:`analytic-lower-${o}`})}catch{break}let l={worker:c,pending:new Map,alive:!0};c.onmessage=({data:f})=>{let p=l.pending.get(f.id);l.pending.delete(f.id),p?.(f)},c.onerror=f=>{f.preventDefault?.(),gc(l,"worker failed")},l.opened=new Promise(f=>l.pending.set(0,p=>f(p.error?null:p.header)));let d=(e instanceof Uint8Array?e:new Uint8Array(e)).slice();i.then(f=>c.postMessage({type:"open",bytes:d.buffer,wasmUrl:s,wasmModule:f},[d.buffer])),n.push(l)}return n.length?new t(n):null}constructor(e){this.members=e,this.nextId=1}async header(){for(let e of this.members){let s=await e.opened;if(s&&e.alive)return s}return null}async host(){for(let e of this.members)if(await e.opened&&e.alive)return e;return null}async ask(e,s={},r=[],a=null){let n=a||await this.host();if(!n)throw new Error("no lowering worker has the pack open");return new Promise((i,o)=>{let c=this.nextId++;n.pending.set(c,l=>l.error?o(new Error(l.error)):i(l)),n.worker.postMessage({type:e,id:c,...s},r)})}async steps(e,s=null,r=[]){let a=[];for(let o of this.members)await o.opened&&o.alive&&a.push(o);let n=(o,c)=>Object.fromEntries(c.map(l=>[l,ArrayBuffer.isView(o[l])?o[l].slice():o[l]])),i=["shapes","subtractShapes","contourEdges","contourEdgeOperations","outlineEdges","outlineShapes"];return Promise.all(e.map(([o,c],l)=>{if(!a.length)return null;let d={key:r[l],store:s?.identity??null,copper:n(o,i),mask:n(c,["shapes","subtractShapes"])},f=a[l%a.length];return s&&s.writes.push(this.stored(f,this.nextId,s)),this.ask("step",d,[],f).then(p=>p.step,()=>null)}))}stored(e,s,r){return new Promise(a=>e.pending.set(-s,n=>{for(let[i,o]of n.stored||[])r.adopt(i,o);a()}))}async release(){let e=await this.host();for(let s of this.members)s!==e&&gc(s,"worker released");this.members=e?[e]:[]}async lower(e,s,r=new Map,a=null){if(!e.length)return new Map;let n=await Promise.all(this.members.map(d=>d.opened)),i=this.members.filter((d,f)=>n[f]&&d.alive);if(!i.length)return null;let o=_M(e,r,i.length),c=await Promise.all(o.map((d,f)=>new Promise(p=>{let y=i[f],g=this.nextId++;a&&a.writes.push(this.stored(y,g,a)),y.pending.set(g,u=>p(u.error?null:new Map(Object.entries(u.lowered)))),y.worker.postMessage({type:"lower",id:g,keys:d,toleranceNm:s,store:a?.identity??null})})));if(c.every(d=>d===null))return null;let l=new Map;for(let d of c)for(let[f,p]of d||[])l.set(f,p);return l}close(){for(let e of this.members)gc(e,"worker closed");this.members=[]}};function gc(t,e){t.alive=!1,t.worker.terminate();let s=[...t.pending.values()];t.pending.clear();for(let r of s)r({error:e})}async function Gh(t){let e=await t.header();if(!e)return null;let s=Ks(e);return{header:e,hosted:!0,async barrels(){return(await t.ask("barrels")).barrels},async netIndices(){return(await t.ask("netIndices",{count:s})).indices},async binding(r){return(await t.ask("binding",{index:r})).binding},free(){t.close()}}}function Kh(t,e){return{header:t.header,hosted:!0,async barrels(){return{floats:t.barrelFloats,words:t.barrelWords,skipped:t.barrelSkipped}},async netIndices(){return t.netIndices},async binding(s){if(!e)throw new Error("no worker holds the pack");return(await e.ask("binding",{index:s})).binding},free(){e?.close()}}}async function Vh(t,e,s,r,{weights:a=new Map,workers:n}={}){if(!e.length)return new Map;let i=Vr.start(t,r,n??Gn(e.length));if(!i)return null;try{return await i.lower(e,s,a)}finally{i.close()}}function Hh(t,e){let s=new Float32Array(t.buffer,t.byteOffset+e*20*4,20),[r,a,n,i,o,c]=[s[4],s[5],s[6],s[7],s[8],s[9]],l=[1/0,1/0,-1/0,-1/0];for(let[d,f]of[[s[10],s[11]],[s[12],s[11]],[s[10],s[13]],[s[12],s[13]]]){let p=r*d+a*f+o,y=n*d+i*f+c;l[0]=Math.min(l[0],p),l[1]=Math.min(l[1],y),l[2]=Math.max(l[2],p),l[3]=Math.max(l[3],y)}return l}function Wh(t){let e=t.contourEdges||new Float32Array(0),s=t.contourEdgeOperations||new Uint32Array(0),r=t.shapeCuts||new Uint32Array(0),a=t.edgeCuts||new Uint32Array(0),n=t.cutIndices||new Uint32Array(0),i=r.length,o=new Uint32Array(Math.max(1,i+n.length));for(let b=0;b<i;b+=2)o[b]=r[b]+i,o[b+1]=r[b+1];o.set(n,i);let c=t.outlineEdges||new Float32Array(0),l=t.outlineShapes||new Uint32Array(0),d=Math.min(e.length/4,s.length),f=new Uint32Array(Math.max(1,d+l.length)*7),p=new Uint32Array(e.buffer,e.byteOffset,e.length),y=0;for(let b=0;b<d;b+=1){if(s[b]&2147483648)continue;let h=y*7;f[h]=p[b*4],f[h+1]=p[b*4+1],f[h+2]=p[b*4+2],f[h+3]=p[b*4+3],f[h+4]=s[b],f[h+5]=(a[b*2]??0)+i,f[h+6]=a[b*2+1]??0,y+=1}let g=y,u=new Uint32Array(c.buffer,c.byteOffset,c.length);for(let b=0;b<l.length;b+=1){let h=y*7;f[h]=u[b*4],f[h+1]=u[b*4+1],f[h+2]=u[b*4+2],f[h+3]=u[b*4+3],f[h+4]=(1073741824|l[b])>>>0,y+=1}return{edgeWords:f,cutWords:o,regionEdges:g,skirtEdges:y-g}}function yc(t){return t.edgeWords?t:Object.assign(t,Wh(t))}function Xh(t,e,s=.05){let r=e.shapes.subarray(0,e.subtractShapes*20),a=t.shapes.length/20,n=new Uint32Array(t.shapes.length+r.length);n.set(t.shapes),n.set(r,t.shapes.length);let i=r.length/20,o=new Float64Array(i*4),[c,l,d,f]=[1/0,1/0,-1/0,-1/0];for(let R=0;R<i;R+=1){let O=Hh(r,R);o.set(O,R*4),c=Math.min(c,O[0]),l=Math.min(l,O[1]),d=Math.max(d,O[2]),f=Math.max(f,O[3])}let[p,y]=[Math.floor(c),Math.floor(l)],g=i?Math.floor(d)-p+1:0,u=i?Math.floor(f)-y+1:0,b=(R,O,P)=>Math.min(P-1,Math.max(0,Math.floor(R)-O)),h=new Uint32Array(g*u+1),m=(R,O)=>{let[P,F]=[b(o[R*4],p,g),b(o[R*4+2],p,g)],[G,Y]=[b(o[R*4+1],y,u),b(o[R*4+3],y,u)];for(let z=P;z<=F;z+=1)for(let Q=G;Q<=Y;Q+=1)O(z*u+Q)};for(let R=0;R<i;R+=1)m(R,O=>{h[O+1]+=1});for(let R=0;R<g*u;R+=1)h[R+1]+=h[R];let v=new Uint32Array(h[g*u]),w=h.slice(0,g*u);for(let R=0;R<i;R+=1)m(R,O=>{v[w[O]++]=R});let x=[],A=[],S=new Uint32Array(i),T=0,N=(R,O,P,F)=>{let G=x.length;if(T+=1,i&&Math.floor(P)>=p&&Math.floor(R)<=p+g-1&&Math.floor(F)>=y&&Math.floor(O)<=y+u-1){let[Y,z]=[b(R,p,g),b(P,p,g)],[Q,ae]=[b(O,y,u),b(F,y,u)];for(let X=Y;X<=z;X+=1)for(let te=Q;te<=ae;te+=1){let ne=X*u+te;for(let me=h[ne];me<h[ne+1];me+=1){let ue=v[me];S[ue]!==T&&(S[ue]=T,o[ue*4]<=P&&R<=o[ue*4+2]&&o[ue*4+1]<=F&&O<=o[ue*4+3]&&x.push(a+ue))}}}A.push(G,x.length-G)};for(let R=t.subtractShapes;R<a;R+=1){let O=Hh(t.shapes,R);N(O[0]-s,O[1]-s,O[2]+s,O[3]+s)}let _=a-t.subtractShapes,I=t.contourEdges||new Float32Array(0);for(let R=0;R+3<I.length;R+=4)N(Math.min(I[R],I[R+2])-s,Math.min(I[R+1],I[R+3])-s,Math.max(I[R],I[R+2])+s,Math.max(I[R+1],I[R+3])+s);let C=Wh({...t,shapeCuts:new Uint32Array(A.slice(0,_*2)),edgeCuts:new Uint32Array(A.slice(_*2)),cutIndices:new Uint32Array(x)});return{shapes:n,...C}}function $h(t){let e=[];for(let s of t){if(s.role!=="mask"||s.zLow===void 0)continue;let r=t.find(a=>a.role==="copper"&&a.mark&&a.faceDown===s.faceDown);r&&e.push([s,r])}return e}function Kn(t,e){return`step:${t.key}:${e.key}`}function Yh(t){let e=t.contourEdges||new Float32Array(0),s=t.contourEdgeOperations||new Uint32Array(0),r=[];for(let f=0;f<s.length&&f*4+3<e.length;f+=1)s[f]&2147483648||r.push(f);if(!r.length)return null;let[a,n]=[e[r[0]*4],e[r[0]*4+1]],i=new Float32Array(r.length*6),o=[1/0,1/0,-1/0,-1/0],c=new Float32Array(r.length*4),l=new Uint32Array(r.length);r.forEach((f,p)=>{let[y,g,u,b]=e.subarray(f*4,f*4+4);i.set([a,n,y,g,u,b],p*6),c.set([y,g,u,b],p*4),l[p]=s[f],o[0]=Math.min(o[0],y,u),o[1]=Math.min(o[1],g,b),o[2]=Math.max(o[2],y,u),o[3]=Math.max(o[3],g,b)});let d=new Uint32Array(6);return d[0]=s[r[0]],d.set(new Uint32Array(Float32Array.from(o).buffer),2),yc({shapes:new Uint32Array(0),subtractShapes:0,fanVertices:i,covers:d,batches:new Uint32Array([0,0,r.length*3,0,1]),contourEdges:c,contourEdgeOperations:l})}var Qn={color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}};function vc(t){let e=Float32Array.from(t);for(let s=0;s<e.length;s+=1)Number.isFinite(e[s])||(e[s]=3e38);return e}var Hn=2,RM=[.5,.55,.64],NM=.5,CM=.08,BM=5e-4,OM={mask:"soldermask",silk:"silkscreen",paste:"paste"};function PM(t,e){let s=OM[e.role];return!!(t?.size&&s)&&t.has(LM(s,e.faceDown?"back":"front"))}function FM(t,e){let s=e?.soldermask?.front;return!t.soldermask&&s?.length>=3&&(t.soldermask={color:s,metallic:0,roughness:.6}),!t.paste&&e?.paste?.length>=3&&(t.paste={color:e.paste,metallic:0,roughness:.45}),!t.silkscreen&&e?.silkscreen?.length>=3&&(t.silkscreen={color:e.silkscreen,metallic:0,roughness:.8}),t}function LM(t,e){return`${t}:${e}`}var jM=128*1048576,Mc=class{constructor(e){this.budget=e,this.entries=new Map,this.generation=0}texture(e,s){let r=e.values,a=this.entries.get(r);return a?this.entries.delete(r):a={texture:s(),bytes:e.width*e.height*4},a.used=this.generation,this.entries.set(r,a),a.texture}bytes(){let e=0;for(let s of this.entries.values())e+=s.bytes;return e}trim(){let e=this.bytes();for(let[s,r]of this.entries){if(e<=this.budget)break;r.used!==this.generation&&(r.texture.destroy(),e-=r.bytes,this.entries.delete(s))}this.generation+=1}clear(){for(let e of this.entries.values())e.texture.destroy();this.entries.clear()}},Wr=.3,DM=2.5,UM=3.5,Be=8,pe=Be*Be,Xr=512,zM=256,cp=1536,$r=512,qn=15e-5,Wn=1e-5,Xn=1e-4;function $n(t,e,s,r,a,n,i){for(let o=0;o<6;o+=1){let c=t[o],l=c[0],d=c[1],f=c[2],p=c[3],y=l>=0?a:e,g=d>=0?n:s,u=f>=0?i:r;if(l*y+d*g+f*u+p<0)return!0}return!1}function sp(t,e,s,r,a,n,i,o,c,l){if(!t||!e)return 1/0;let d=t[0],f=t[1],p=t[3],y=t[4],g=t[5],u=t[7],b=t[8],h=t[9],m=t[11],v=t[12],w=t[13],x=t[15],A=e.width*.5,S=e.height*.5,T=0,N=c-n>l*2?2:1;for(let _=0;_<N;_+=1){let I=_===0?n:c,C=I+l,R=b*I+v,O=h*I+w,P=m*I+x,F=b*C+v,G=h*C+w,Y=m*C+x;for(let z=0;z<4;z+=1){let Q=z&1?i:r,ae=z&2?o:a,X=p*Q+u*ae,te=X+P,ne=X+Y;if(!(te>1e-9)||!(ne>1e-9))return 1/0;let me=d*Q+y*ae,ue=f*Q+g*ae,ce=((me+F)/ne-(me+R)/te)*A,Z=((ue+G)/ne-(ue+O)/te)*S,B=Math.hypot(ce,Z);B>T&&(T=B)}}if(s?.[3]){let _=1/s[3],I=Math.min(i,Math.max(r,s[0]*_)),C=Math.min(o,Math.max(a,s[1]*_)),R=Math.min(c,Math.max(n,s[2]*_)),O=R+l,P=p*I+u*C,F=P+m*R+x,G=P+m*O+x;if(!(F>1e-9)||!(G>1e-9))return 1/0;let Y=d*I+y*C,z=f*I+g*C,Q=((Y+b*O+v)/G-(Y+b*R+v)/F)*A,ae=((z+h*O+w)/G-(z+h*R+w)/F)*S,X=Math.hypot(Q,ae);X>T&&(T=X)}return T}function rp(t,e,s,r){if(r<Xr)return null;let a=new Float32Array(t.buffer,t.byteOffset,t.byteLength/4),n=1/0,i=1/0,o=-1/0,c=-1/0;for(let S=0;S<r;S+=1){let T=(s+S)*7,N=a[T],_=a[T+1],I=a[T+2],C=a[T+3];N<n&&(n=N),I<n&&(n=I),N>o&&(o=N),I>o&&(o=I),_<i&&(i=_),C<i&&(i=C),_>c&&(c=_),C>c&&(c=C)}let l=o-n,d=c-i;if(!(l>1e-6)||!(d>1e-6))return null;let f=Be/l,p=Be/d,y=new Uint32Array(pe),g=new Uint8Array(r);for(let S=0;S<r;S+=1){let T=(s+S)*7,N=.5*(a[T]+a[T+2]),_=.5*(a[T+1]+a[T+3]),I=Math.min(Be-1,Math.max(0,(N-n)*f|0)),R=Math.min(Be-1,Math.max(0,(_-i)*p|0))*Be+I;g[S]=R,y[R]+=1}let u=new Uint32Array(pe),b=s;for(let S=0;S<pe;S+=1)u[S]=b,b+=y[S];let h=new Uint32Array(u),m=new Float32Array(pe).fill(1/0),v=new Float32Array(pe).fill(1/0),w=new Float32Array(pe).fill(-1/0),x=new Float32Array(pe).fill(-1/0);for(let S=0;S<r;S+=1){let T=g[S],N=(s+S)*7,_=h[T]*7;h[T]+=1;for(let P=0;P<7;P+=1)e[_+P]=t[N+P];let I=a[N],C=a[N+1],R=a[N+2],O=a[N+3];I<m[T]&&(m[T]=I),R<m[T]&&(m[T]=R),I>w[T]&&(w[T]=I),R>w[T]&&(w[T]=R),C<v[T]&&(v[T]=C),O<v[T]&&(v[T]=O),C>x[T]&&(x[T]=C),O>x[T]&&(x[T]=O)}let A=[];for(let S=0;S<pe;S+=1)y[S]&&A.push({first:u[S],count:y[S],x0:m[S]*.001-qn,y0:-x[S]*.001-qn,x1:w[S]*.001+qn,y1:-v[S]*.001+qn});return A}function GM(t,e){if(e<zM)return{data:t,tiles:null};let s=an/4,r=new Uint32Array(t.buffer||t,t.byteOffset||0,e*s),a=new Float32Array(t.buffer||t,t.byteOffset||0,e*s),n=1/0,i=1/0,o=-1/0,c=-1/0;for(let I=0;I<e;I+=1){let C=I*s,R=a[C],O=a[C+1];R<n&&(n=R),R>o&&(o=R),O<i&&(i=O),O>c&&(c=O)}let l=o-n,d=c-i;if(!(l>1e-6)||!(d>1e-6))return{data:t,tiles:null};let f=Be/l,p=Be/d,y=new Uint32Array(pe),g=new Uint8Array(e);for(let I=0;I<e;I+=1){let C=I*s,R=Math.min(Be-1,Math.max(0,(a[C]-n)*f|0)),P=Math.min(Be-1,Math.max(0,(a[C+1]-i)*p|0))*Be+R;g[I]=P,y[P]+=1}let u=new Uint32Array(pe),b=0;for(let I=0;I<pe;I+=1)u[I]=b,b+=y[I];let h=new Uint32Array(u),m=new ArrayBuffer(e*an),v=new Uint32Array(m),w=new Float32Array(pe).fill(1/0),x=new Float32Array(pe).fill(1/0),A=new Float32Array(pe).fill(1/0),S=new Float32Array(pe).fill(-1/0),T=new Float32Array(pe).fill(-1/0),N=new Float32Array(pe).fill(-1/0);for(let I=0;I<e;I+=1){let C=g[I],R=I*s,O=h[C]*s;h[C]+=1;for(let te=0;te<s;te+=1)v[O+te]=r[R+te];let P=a[R],F=a[R+1],G=a[R+2],Y=(a[R+4]+G)*1.02+1e-5,z=a[R+6],Q=a[R+7],ae=z<Q?z:Q,X=z>Q?z:Q;P-Y<w[C]&&(w[C]=P-Y),P+Y>S[C]&&(S[C]=P+Y),F-Y<x[C]&&(x[C]=F-Y),F+Y>T[C]&&(T[C]=F+Y),ae<A[C]&&(A[C]=ae),X>N[C]&&(N[C]=X)}let _=[];for(let I=0;I<pe;I+=1)y[I]&&_.push({first:u[I],count:y[I],x0:w[I],y0:x[I],z0:A[I],x1:S[I],y1:T[I],z1:N[I]});return{data:m,tiles:_}}function KM(t,e,s,r){if(r<cp||r%3!==0)return null;let a=r/3,n=1/0,i=1/0,o=-1/0,c=-1/0,l=s*2,d=l+r*2;for(let _=l;_<d;_+=2){let I=t[_],C=t[_+1];I<n&&(n=I),I>o&&(o=I),C<i&&(i=C),C>c&&(c=C)}let f=o-n,p=c-i;if(!(f>1e-6)||!(p>1e-6))return null;let y=Be/f,g=Be/p,u=new Uint32Array(pe),b=new Uint8Array(a),h=1/3;for(let _=0;_<a;_+=1){let I=l+_*6,C=(t[I]+t[I+2]+t[I+4])*h,R=(t[I+1]+t[I+3]+t[I+5])*h,O=Math.min(Be-1,Math.max(0,(C-n)*y|0)),F=Math.min(Be-1,Math.max(0,(R-i)*g|0))*Be+O;b[_]=F,u[F]+=1}let m=new Uint32Array(pe),v=s;for(let _=0;_<pe;_+=1)m[_]=v,v+=u[_]*3;let w=new Uint32Array(m),x=new Float32Array(pe).fill(1/0),A=new Float32Array(pe).fill(1/0),S=new Float32Array(pe).fill(-1/0),T=new Float32Array(pe).fill(-1/0);for(let _=0;_<a;_+=1){let I=b[_],C=l+_*6,R=w[I]*2;w[I]+=3;let O=t[C],P=t[C+1],F=t[C+2],G=t[C+3],Y=t[C+4],z=t[C+5];e[R]=O,e[R+1]=P,e[R+2]=F,e[R+3]=G,e[R+4]=Y,e[R+5]=z;let Q=O<F?O:F;Y<Q&&(Q=Y);let ae=O>F?O:F;Y>ae&&(ae=Y);let X=P<G?P:G;z<X&&(X=z);let te=P>G?P:G;z>te&&(te=z),Q<x[I]&&(x[I]=Q),ae>S[I]&&(S[I]=ae),X<A[I]&&(A[I]=X),te>T[I]&&(T[I]=te)}let N=[];for(let _=0;_<pe;_+=1)u[_]&&N.push({firstVertex:m[_],vertexCount:u[_]*3,x0:x[_]*.001-Wn,y0:-T[_]*.001-Wn,x1:S[_]*.001+Wn,y1:-A[_]*.001+Wn});return N}function ap(t,e,s,r,a=null){if(r<$r)return null;let n=new Float32Array(t.buffer,t.byteOffset,t.byteLength/4),i=new Float32Array(r),o=new Float32Array(r),c=new Float32Array(r),l=new Float32Array(r),d=1/0,f=1/0,p=-1/0,y=-1/0;for(let C=0;C<r;C+=1){let R=(s+C)*20,O=n[R+4],P=n[R+5],F=n[R+6],G=n[R+7],Y=n[R+8],z=n[R+9],Q=n[R+10],ae=n[R+11],X=n[R+12],te=n[R+13],ne=O*Q+P*ae+Y,me=F*Q+G*ae+z,ue=O*X+P*ae+Y,ce=F*X+G*ae+z,Z=O*Q+P*te+Y,B=F*Q+G*te+z,j=O*X+P*te+Y,V=F*X+G*te+z,ee=ne<ue?ne:ue;Z<ee&&(ee=Z),j<ee&&(ee=j);let de=ne>ue?ne:ue;Z>de&&(de=Z),j>de&&(de=j);let ge=me<ce?me:ce;B<ge&&(ge=B),V<ge&&(ge=V);let Ne=me>ce?me:ce;B>Ne&&(Ne=B),V>Ne&&(Ne=V),i[C]=ee,o[C]=ge,c[C]=de,l[C]=Ne,ee<d&&(d=ee),de>p&&(p=de),ge<f&&(f=ge),Ne>y&&(y=Ne)}let g=p-d,u=y-f;if(!(g>1e-6)||!(u>1e-6))return null;let b=Be/g,h=Be/u,m=new Uint32Array(pe),v=new Uint8Array(r);for(let C=0;C<r;C+=1){let R=.5*(i[C]+c[C]),O=.5*(o[C]+l[C]),P=Math.min(Be-1,Math.max(0,(R-d)*b|0)),G=Math.min(Be-1,Math.max(0,(O-f)*h|0))*Be+P;v[C]=G,m[G]+=1}let w=new Uint32Array(pe),x=s;for(let C=0;C<pe;C+=1)w[C]=x,x+=m[C];let A=new Uint32Array(w),S=new Float32Array(pe).fill(1/0),T=new Float32Array(pe).fill(1/0),N=new Float32Array(pe).fill(-1/0),_=new Float32Array(pe).fill(-1/0);for(let C=0;C<r;C+=1){let R=v[C],O=A[R];A[R]+=1,a&&(a[C]=O-s);let P=(s+C)*20,F=O*20;for(let G=0;G<20;G+=1)e[F+G]=t[P+G];i[C]<S[R]&&(S[R]=i[C]),c[C]>N[R]&&(N[R]=c[C]),o[C]<T[R]&&(T[R]=o[C]),l[C]>_[R]&&(_[R]=l[C])}let I=[];for(let C=0;C<pe;C+=1)m[C]&&I.push({first:w[C],count:m[C],x0:S[C]*.001-Xn,y0:-_[C]*.001-Xn,x1:N[C]*.001+Xn,y1:-T[C]*.001+Xn});return I}var np=new WeakMap,ip=new WeakMap;function kc(t){let e=np.get(t);return e||(e={layout:t.createBindGroupLayout({label:"analytic",entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:4,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:5,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"unfilterable-float"}},{binding:6,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:7,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:8,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:9,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:10,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:11,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"uint"}}]}),module:t.createShaderModule({label:"analytic",code:Vu}),barrelLayout:null,barrelPipelineLayout:null,barrelModule:null,wallModule:null},np.set(t,e)),e}function lp(t){let e=kc(t);if(!e.barrelLayout){let s=GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT;e.barrelLayout=t.createBindGroupLayout({label:"analytic-barrels",entries:[{binding:0,visibility:s,buffer:{type:"uniform"}},{binding:1,visibility:s,buffer:{type:"uniform"}},{binding:2,visibility:s,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:4,visibility:s,buffer:{type:"read-only-storage"}},{binding:5,visibility:s,buffer:{type:"read-only-storage"}},{binding:6,visibility:s,buffer:{type:"read-only-storage"}},{binding:7,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}}]}),e.barrelPipelineLayout=t.createPipelineLayout({bindGroupLayouts:[e.barrelLayout]}),e.barrelModule=t.createShaderModule({label:"analytic-barrels",code:qu}),e.wallModule=t.createShaderModule({label:"analytic-walls",code:Wu})}return e}function Yn(t,e,s=t.sampleCount||1){let{barrelPipelineLayout:r,barrelModule:a,wallModule:n}=lp(t.device),i=t.depthFormat,o=(l,d)=>e({label:`analytic-barrel${d?"-pick":""}`,layout:r,vertex:{module:a,entryPoint:"vs_barrel",constants:{PICK_PASS:d?1:0}},fragment:{module:a,entryPoint:d?"fs_barrel_pick":"fs_barrel",targets:[{format:l}]},primitive:{topology:"triangle-list",cullMode:"back"},depthStencil:{format:i,depthWriteEnabled:!0,depthCompare:"greater"},multisample:{count:d?1:s}}),c=l=>e({label:`analytic-wall${l?"-blend":""}`,layout:r,vertex:{module:n,entryPoint:"vs_wall"},fragment:{module:n,entryPoint:"fs_wall",targets:[{format:t.format,...l?{blend:Qn}:{}}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:i,depthWriteEnabled:!0,depthCompare:"greater"},multisample:{count:s}});return{barrelColor:o(t.format,!1),barrelLod:e({label:"analytic-barrel-lod",layout:r,vertex:{module:a,entryPoint:"vs_barrel_lod"},fragment:{module:a,entryPoint:"fs_barrel_lod",targets:[{format:t.format}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:i,depthWriteEnabled:!0,depthCompare:"greater"},multisample:{count:s}}),barrelPick:o("rg32uint",!0),ghost:e({label:"analytic-ghost-barrel",layout:r,vertex:{module:a,entryPoint:"vs_ghost"},fragment:{module:a,entryPoint:"fs_ghost",targets:[{format:t.format,blend:Qn}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:i,depthWriteEnabled:!1,depthCompare:"greater"},multisample:{count:s}}),wallOpaque:c(!1),wallBlend:c(!0)}}function wc(t,e=t.sampleCount||1){let s=kc(t.device);return{device:t.device,depthFormat:t.depthFormat,stencil:t.stencil,samples:e,layout:s.layout,module:s.module}}function Sc(t,e=t.sampleCount||1){return`${t.format}|${e}|${t.depthFormat}|${t.stencil?1:0}`}function Ec(t){let e=ip.get(t);return e||(e=new Map,ip.set(t,e)),e}function xc(t,e=t.sampleCount||1){return Ec(t.device).get(Sc(t,e))?.ready||null}function op(t,e,s=t.sampleCount||1){let r=Ec(t.device),a=Sc(t,s);return r.get(a)?.ready||r.set(a,{ready:e,promise:Promise.resolve(e)}),e}function Jn(t,e,s,r){let a=t.device.createPipelineLayout({bindGroupLayouts:[t.layout]}),n=(o,c,l,d,f=[],p=!1,y="none")=>{let g=rn[d],u={format:t.depthFormat,depthWriteEnabled:g.depth,depthCompare:g.depth||g.depthTest?"greater":"always"};return t.stencil&&Object.assign(u,{stencilFront:g.face,stencilBack:g.face,stencilReadMask:g.read,stencilWriteMask:g.write}),r({label:`analytic-${o}${s?"-pick":""}`,layout:a,vertex:{module:t.module,entryPoint:c,buffers:f},fragment:{module:t.module,entryPoint:s?`${l}_pick`:l,...s?{}:{constants:{SAMPLES:t.samples}},targets:[{format:e,writeMask:g.color?GPUColorWrite.ALL:0,...p&&!s?{blend:Qn}:{}}]},primitive:{topology:"triangle-list",cullMode:y},depthStencil:u,multisample:{count:s?1:t.samples}})},i=[{arrayStride:8,attributes:[{shaderLocation:0,offset:0,format:"float32x2"}]}];return{shapeMask:n("shape-mask","vs_shape","fs_shape_mask","shapeMask"),shapeAdd:n("shape","vs_shape","fs_shape","shapeAdd"),fan:n("fan","vs_fan","fs_plain_mask","fan",i),coverSubtract:n("cover-subtract","vs_cover","fs_plain_mask","coverSubtract"),coverMark:n("cover-mark","vs_cover","fs_plain_mask","coverMark"),coverAdd:n("cover","vs_cover","fs_cover","coverAdd"),coverClear:n("cover-clear","vs_cover","fs_plain_mask","coverClear"),clear:n("clear","vs_clear","fs_plain_mask","clear"),regionWall:n("region-wall","vs_region_wall","fs_region_wall","solid"),skirt:n("skirt","vs_skirt","fs_skirt","solid"),...s?{}:{shapeLay:n("shape-lay","vs_shape","fs_shape_mask","shapeLay"),coverLay:n("cover-lay","vs_cover","fs_cover_mask","coverLay"),shapeBlend:n("shape-blend","vs_shape","fs_shape","shapeBlend",[],!0),coverBlend:n("cover-blend","vs_cover","fs_cover","coverBlend",[],!0),tintCovered:n("tint-covered","vs_clear","fs_tint_covered","tintCovered",[],!0),tintPlain:n("tint-plain","vs_clear","fs_tint_plain","tintPlain",[],!0),footShape:n("foot-shape","vs_shape","fs_shape_mask","footShape"),footCover:n("foot-cover","vs_cover","fs_cover_mask","footCover"),tintHigh:n("tint-high","vs_clear","fs_tint_covered","tintHigh",[],!0),tintHighCopper:n("tint-high-copper","vs_clear","fs_tint_covered","tintHighCopper",[],!0),tintLow:n("tint-low","vs_clear","fs_tint_plain","tintLow",[],!0),regionStep:n("region-step","vs_region_step","fs_region_step","coat"),step:n("step","vs_step","fs_step","coat"),clearLay:n("clear-lay","vs_clear","fs_plain_mask","clearLay"),clearFoot:n("clear-foot","vs_clear","fs_plain_mask","clearFoot"),shapeOnFoot:n("shape-on-foot","vs_shape","fs_shape","shapeOnFoot",[],!0),shapeOffFoot:n("shape-off-foot","vs_shape","fs_shape","shapeOffFoot",[],!0),coverOnFoot:n("cover-on-foot","vs_cover","fs_cover","coverOnFoot",[],!0),coverOffFoot:n("cover-off-foot","vs_cover","fs_cover","coverOffFoot",[],!0)}}}var ls=class t{constructor(e){this.renderer=e,this.device=e.device,this.stencil=e.stencil,this.samples=e.sampleCount||1,this.slices=[],this.skin=null,this.eye=null,this.viewMatrix=null,this.extent=null,this.overlay={mode:0,range:[0,1]};let s=kc(this.device);this.layout=s.layout,this.module=s.module,this.boardClip=null,this.emptyClip=this.device.createTexture({label:"analytic-clip-none",size:[1,1],format:"r8uint",usage:GPUTextureUsage.TEXTURE_BINDING}),this.palette=this.device.createBuffer({label:"analytic-palette",size:8208,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.style=oc(Ss),this.writePalette();let r=xc(e);this.pipelines=r||op(e,{color:this.makePipelines(e.format,!1),pick:this.makePipelines("rg32uint",!0),aux:Yn(e,a=>this.device.createRenderPipeline(a))}),this.emptyValues=this.buffer(new Float32Array([3e38]),GPUBufferUsage.STORAGE,"analytic-values-empty"),this.valuesBuffer=this.emptyValues,this.emptyField=this.fieldTexture(1,1,new Float32Array([3e38])),this.uniformScratch=new ArrayBuffer(256),this.uniformF32=new Float32Array(this.uniformScratch),this.uniformU32=new Uint32Array(this.uniformScratch),this.layerOffsetsScratch=new Float32Array(256),this.lastLayerOffsets=new Float32Array(256),this.layerOffsetsUploaded=!1,this._lastViewMatrix=null,this._lastViewLayerOffsets=null,this._lastViewContext=null,this._frameCopperLooks=null,this._frameBoardLooks=null,this._wallPixelsMatrix=null,this._wallPixelsCache=new Map,this._frustumPlanes=null,this._liftMin=0,this._liftMax=0,this._lodRadiusPx=0,this.faintBySamples=new Map,this.netsBuffer=this.buffer(new Uint32Array(1),GPUBufferUsage.STORAGE,"analytic-nets"),this.fieldCache=new Mc(jM),this.makeBarrelPipelines(),this.drawnLayers=new Uint32Array(256),this.drawnLayersBuffer=null,this.arrowLayout=null,this.arrowPipeline=null,this.arrows=null}globals(){return this.renderer.analyticGlobalBuffer||this.renderer.globalBuffer}ensureArrowPipeline(){if(this.arrowPipeline)return;this.arrowLayout=this.device.createBindGroupLayout({label:"analytic-arrows",entries:[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}]}),this.drawnLayersBuffer=this.buffer(this.drawnLayers,GPUBufferUsage.STORAGE,"analytic-drawn-layers");let e=this.device.createShaderModule({label:"analytic-arrows",code:Xu});this.arrowPipeline=this.device.createRenderPipeline({label:"analytic-arrow",layout:this.device.createPipelineLayout({bindGroupLayouts:[this.arrowLayout]}),vertex:{module:e,entryPoint:"vs_arrow"},fragment:{module:e,entryPoint:"fs_arrow",targets:[{format:this.renderer.format,blend:Qn}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:this.renderer.depthFormat,depthWriteEnabled:!1,depthCompare:"greater-equal"},multisample:{count:this.samples}})}writePalette(){let e=new Float32Array(8208/4);e.set(Us(this.style.fieldColormap,ct),0),e.set(Us(this.style.arrowColormap,ct),ct*4),e.set(this.style.arrowOutline,2*ct*4),this.device.queue.writeBuffer(this.palette,0,e),this.renderer.invalidate?.()}setStyle(e){return this.style=oc(e,this.style),this.writePalette(),this.style}setArrows(e){this.arrows?.buffer.destroy(),this.arrows=e?.count?{buffer:this.buffer(new Uint8Array(e.data),GPUBufferUsage.STORAGE,"analytic-arrows"),count:e.count}:null,this.arrows&&(this.ensureArrowPipeline(),this.arrows.bindGroup=this.device.createBindGroup({layout:this.arrowLayout,entries:[{binding:0,resource:{buffer:this.globals()}},{binding:1,resource:{buffer:this.arrows.buffer}},{binding:2,resource:{buffer:this.layerOffsets}},{binding:3,resource:{buffer:this.palette}},{binding:4,resource:{buffer:this.drawnLayersBuffer}}]})),this.renderer.invalidate?.()}encodeArrows(e){return this.arrows?(this.device.queue.writeBuffer(this.drawnLayersBuffer,0,this.drawnLayers),e.setPipeline(this.arrowPipeline),e.setBindGroup(0,this.arrows.bindGroup),e.draw(9,2*this.arrows.count),1):0}makeBarrelPipelines(){this.barrelLayout=lp(this.device).barrelLayout;let e=this.pipelines.aux||Yn(this.renderer,s=>this.device.createRenderPipeline(s),this.samples);this.pipelines.aux=e,this.barrelPipelines={color:e.barrelColor,lod:e.barrelLod,pick:e.barrelPick},this.ghostPipeline=e.ghost,this.barrelView=this.device.createBuffer({label:"analytic-barrel-view",size:No,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.layerOffsets=this.device.createBuffer({label:"analytic-layer-offsets",size:256*4,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.viewScratch=new ArrayBuffer(No),this.viewF32=new Float32Array(this.viewScratch),this.viewU32=new Uint32Array(this.viewScratch),this.barrels=null,this.wallPipelines={opaque:e.wallOpaque,blend:e.wallBlend},this.walls=null}activeSet(e=this.renderer?.activeSampleCount||this.samples){if(!this.renderer||e===this.samples)return this.pipelines;let s=xc(this.renderer,e);return s||op(this.renderer,{color:this.makePipelines(this.renderer.format,!1,e),pick:this.pipelines.pick,aux:Yn(this.renderer,r=>this.device.createRenderPipeline(r),e)},e)}setWalls({data:e,count:s}){this.walls?.buffer.destroy(),this.walls=s?{buffer:this.buffer(new Uint8Array(e),GPUBufferUsage.STORAGE,"analytic-walls"),count:s,bindGroup:null}:null,this.walls&&(this.walls.bindGroup=this.wallBindGroup()),this.renderer.invalidate?.()}wallBindGroup(){return this.device.createBindGroup({layout:this.barrelLayout,entries:[{binding:0,resource:{buffer:this.globals()}},{binding:1,resource:{buffer:this.barrelView}},{binding:2,resource:{buffer:this.walls.buffer}},{binding:3,resource:{buffer:this.valuesBuffer}},{binding:4,resource:{buffer:this.layerOffsets}},{binding:5,resource:{buffer:this.netsBuffer}},{binding:6,resource:{buffer:this.renderer.netMaskBuffer}},{binding:7,resource:{buffer:this.palette}}]})}encodeWalls(e,s){if(!this.walls)return 0;let r=this.activeSet().aux;return e.setPipeline(s?r.wallBlend:r.wallOpaque),e.setBindGroup(0,this.walls.bindGroup),e.draw(6,this.walls.count),1}writeView(e,s,r={}){if(e&&e===this._lastViewMatrix&&s===this._lastViewLayerOffsets&&r===this._lastViewContext)return;this._lastViewMatrix=e,this._lastViewLayerOffsets=s,this._lastViewContext=r;let a=this.layerOffsetsScratch||(this.layerOffsetsScratch=new Float32Array(256));if(a.fill(0),s){let A=Math.min(256,s.length||0);for(let S=0;S<A;S+=1)a[S]=s[S]||0}let n=!this.layerOffsetsUploaded;if(!n){for(let A=0;A<256;A+=1)if(a[A]!==this.lastLayerOffsets[A]){n=!0;break}}n&&(this.lastLayerOffsets.set(a),this.layerOffsetsUploaded=!0,this.device.queue.writeBuffer(this.layerOffsets,0,a));let i=this.viewF32||(this.viewF32=new Float32Array(this.viewScratch)),o=this.viewU32||(this.viewU32=new Uint32Array(this.viewScratch));i.fill(0),this.eye=qM(e),this.viewMatrix=e,this._frustumPlanes=Qa(e),this._wallPixelsMatrix=null,this._wallPixelsCache?.clear();let c=0,l=0;if(s){let A=Math.min(256,s.length||0);for(let S=0;S<A;S+=1){let T=s[S]||0;T<c&&(c=T),T>l&&(l=T)}}this._liftMin=c,this._liftMax=l,i.set(this.eye,0);let d=this.renderer.barrelColor||[.55,.35,.16,1];i.set(d,4);let f=this._frameBoardLooks||this.boardLooks(),p=this.laminateColor()||f.substrate?.color||[.3,.32,.25,1],y=(r.boardOpacity??1)*(.15+.85*(r.assemblyOpacity??1));i[8]=p[0],i[9]=p[1],i[10]=p[2],i[11]=y;let g=this.overlay.mode===1||this.overlay.mode===2&&this.valuesBuffer!==this.emptyValues;o[12]=g?1:0,o[13]=r.isolateNet||r.xray?1:0,o[14]=this.boardShown(r)?1:0,o[15]=this.boardShown(r)&&(r.boardOpacity??1)>=.999&&this.renderer.innerCopperMode!=="all"?1:0,i[16]=this.overlay.range[0],i[17]=this.overlay.range[1];let u=!1;if(s){let A=s.length||0;for(let S=0;S<A;S+=1)if(Math.abs(s[S])>1e-12){u=!0;break}}this.separated=u,o[18]=this.separated?1:0;let b=this.edgePlated?d:p;i[20]=b[0],i[21]=b[1],i[22]=b[2],i[23]=y;let h=f.soldermask?.color||[.06,.16,.11];i[24]=h[0],i[25]=h[1],i[26]=h[2],i[27]=1;let m=this.renderer.canvas,v=m?.height?m.height*.5:0,w=m?.clientHeight>0?Math.max(1,m.height/m.clientHeight):1,x=v>0&&!r.flat?(r.interactive?UM:DM)*w:0;this._lodRadiusPx=x,i[28]=v,i[29]=x,i[30]=0,i[31]=0,this.device.queue.writeBuffer(this.barrelView,0,this.viewScratch)}setBarrels({data:e,count:s,skipped:r=0}){if(this.barrels?.buffer.destroy(),!s){this.barrels=null,this.renderer.invalidate?.();return}let a=GM(e,s);this.barrels={buffer:this.buffer(new Uint8Array(a.data),GPUBufferUsage.STORAGE,"analytic-barrels"),count:s,skipped:r,tiles:a.tiles,bindGroup:null},this.barrels.bindGroup=this.barrelBindGroup(),this.renderer.invalidate?.()}hasBarrels(){return!!this.barrels}barrelBindGroup(){return this.device.createBindGroup({layout:this.barrelLayout,entries:[{binding:0,resource:{buffer:this.globals()}},{binding:1,resource:{buffer:this.barrelView}},{binding:2,resource:{buffer:this.barrels.buffer}},{binding:3,resource:{buffer:this.valuesBuffer}},{binding:4,resource:{buffer:this.layerOffsets}},{binding:5,resource:{buffer:this.netsBuffer}},{binding:6,resource:{buffer:this.renderer.netMaskBuffer}},{binding:7,resource:{buffer:this.palette}}]})}drawBarrelTiles(e,s,r=!1){let a=this.barrels.tiles,n=r?null:this._frustumPlanes;if(!a||!n){e.draw(s,this.barrels.count);return}let i=this._liftMin||0,o=this._liftMax||0,c=-1,l=0;for(let d=0;d<a.length;d+=1){let f=a[d];$n(n,f.x0,f.y0,f.z0+i,f.x1,f.y1,f.z1+o)||(c>=0&&c+l===f.first?l+=f.count:(l>0&&e.draw(s,l,0,c),c=f.first,l=f.count))}l>0&&e.draw(s,l,0,c)}encodeBarrels(e,s,r,a=!1){if(!this.barrels)return 0;r&&this.writeView(r,s,this.context);let n=this.activeSet().aux;return e.setBindGroup(0,this.barrels.bindGroup),!a&&this._lodRadiusPx>0&&n.barrelLod&&(e.setPipeline(n.barrelLod),this.drawBarrelTiles(e,Co,!1)),e.setPipeline(a?n.barrelPick:n.barrelColor),this.drawBarrelTiles(e,36,a),1}encodeGhostBarrels(e){return!this.barrels||!this.separated?0:(e.setPipeline(this.activeSet().aux.ghost),e.setBindGroup(0,this.barrels.bindGroup),this.drawBarrelTiles(e,Co,!1),1)}buffer(e,s,r){let a=Math.max(16,Math.ceil(e.byteLength/4)*4),n=this.device.createBuffer({label:r,size:a,usage:s|GPUBufferUsage.COPY_DST});return e.byteLength&&this.device.queue.writeBuffer(n,0,e),n}fieldTexture(e,s,r){let a=this.device.createTexture({label:"analytic-field",size:[e,s],format:"r32float",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});return this.device.queue.writeTexture({texture:a},r,{bytesPerRow:e*4},[e,s]),a}makePipelines(e,s,r=this.samples){return Jn(wc(this.renderer,r),e,s,a=>this.device.createRenderPipeline(a))}static hasCachedPipelines(e,s=e.sampleCount||1){return!!xc(e,s)}static prewarm(e,s=e.sampleCount||1){let r=Sc(e,s),a=Ec(e.device),n=a.get(r);if(n)return n.promise;let i=wc(e,s),o=d=>e.device.createRenderPipelineAsync(d),c=async d=>Object.fromEntries(await Promise.all(Object.entries(d).map(async([f,p])=>[f,await p]))),l={ready:null,promise:null};return l.promise=Promise.all([c(Jn(i,e.format,!1,o)),s===(e.sampleCount||1)?c(Jn(i,"rg32uint",!0,o)):Promise.resolve(null),c(Yn(e,o,s))]).then(([d,f,p])=>(l.ready={color:d,pick:f,aux:p},l.ready)).catch(()=>(a.delete(r),null)),a.set(r,l),s>1&&t.prewarm(e,1),l.promise}setSlices(e){this.releaseSlices();let s=new Map;this.slices=e.map(c=>this.uploadSlice(c,s));let r=new Map;for(let c of this.slices)if((c.role===void 0||c.role==="copper")&&c.zTop!==void 0&&c.zBottom!==void 0){let l=r.get(c.layerId)||0;l|=c.faceDown?2:1,r.set(c.layerId,l)}for(let c of this.slices)(c.role===void 0||c.role==="copper")&&r.get(c.layerId)===3&&(c.pairedSlab=!0);this.makePlainSlabs(s),this.makeTwins();let a=e.map(c=>c.z),n=e.flatMap(c=>[c.bounds[0],c.bounds[2]]),i=e.flatMap(c=>[c.bounds[1],c.bounds[3]]);this.extent=e.length?[[Math.min(...n)/1e3,-Math.max(...i)/1e3,Math.min(...a)],[Math.max(...n)/1e3,-Math.min(...i)/1e3,Math.max(...a)]]:null;let o=e.filter(c=>c.skin);this.skin=o.length===2?{top:Math.max(...o.map(c=>c.z)),bottom:Math.min(...o.map(c=>c.z))}:null,this.renderer.invalidate?.()}makeTwins(){this.twinBuffers?.forEach(s=>s.destroy()),this.twinBuffers=[];let e=(s,r)=>{let a={...s,...r,uniform:this.device.createBuffer({label:`analytic-twin-${s.key}`,size:256,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),field:null};return a.bindGroup=this.bindGroup(a),a};this.twins=new Map;for(let s of this.slices){if(s.zLow===void 0||s.role!=="mask"&&s.role!=="silk")continue;let r={low:e(s,{z:s.zLow})},a=s.role==="mask"&&this.slices.find(n=>n.role==="copper"&&n.mark&&n.faceDown===s.faceDown);if(a){let n=this.uploadOpenings(a,s,s.step),i=s.faceDown?a.zTop:a.zBottom;r.foot=e(a,{role:"footprint",z:s.z,dilate:BM,mark:!1,walls:!1,zTop:Math.max(s.z,i),zBottom:Math.min(s.z,i),...n})}this.twins.set(s,r)}}uploadOpenings(e,s,r=null){let a=r||Xh(e.lowered,s.lowered),n=this.uploadEdges(a,`${e.key}-step`),i=this.buffer(a.shapes,GPUBufferUsage.STORAGE,`analytic-step-shapes-${e.key}`);return this.twinBuffers.push(i,n.edges,n.cuts),{...n,shapes:i,subtractShapeTiles:null,addShapeTiles:null}}uploadSlice(e,s=new Map){let{lowered:r}=e,a=GPUBufferUsage.STORAGE;if(!s.has(r)){let i=[],o=r.fanVertices,c=!1;for(let h=0;h<r.batches.length;h+=5){let[m,v,w,x,A]=r.batches.subarray(h,h+5),S=null;o.length&&w>=cp&&w%3===0&&(c||(o=new Float32Array(r.fanVertices),c=!0),S=KM(r.fanVertices,o,v,w)),i.push({subtract:m===1,firstVertex:v,vertexCount:w,firstCover:x,coverCount:A,tiles:S})}let l=r.shapes.length/20,d=r.subtractShapes||0,f=l-d,p=r.shapes,y=null,g=null,u=null,b=null;(d>=$r||f>=$r)&&(p=new Uint32Array(r.shapes),d>=$r&&(u=new Uint32Array(d),y=ap(r.shapes,p,0,d,u),y||(u=null)),f>=$r&&(b=new Uint32Array(f),g=ap(r.shapes,p,d,f,b),g||(b=null))),s.set(r,{shapes:this.buffer(p,a,`analytic-shapes-${e.key}`),subtractShapeTiles:y,addShapeTiles:g,covers:this.buffer(r.covers,a,`analytic-covers-${e.key}`),fans:o.length?this.buffer(o,GPUBufferUsage.VERTEX,`analytic-fans-${e.key}`):null,batches:i,...this.uploadEdges(r,e.key,{subMap:u,addMap:b,addCount:f})})}let n={...e,...s.get(r),uniform:this.device.createBuffer({label:`analytic-slice-${e.key}`,size:256,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),shapeCount:r.shapes.length/20,subtractShapes:r.subtractShapes,field:null};return n.bindGroup=this.bindGroup(n),n}uploadEdges(e,s,{subMap:r=null,addMap:a=null,addCount:n=0}={}){let{edgeWords:i,cutWords:o,regionEdges:c,skirtEdges:l}=yc(e),d=i,f=null,p=null;if((c>=Xr||l>=Xr||!!(a&&l>0))&&(d=new Uint32Array(i),c>=Xr&&(f=rp(i,d,0,c)),l>=Xr&&(p=rp(i,d,c,l)),a&&l>0))for(let u=c;u<c+l;u+=1){let b=d[u*7+4];if(b&1073741824){let h=b&-1073741825;h<a.length&&(d[u*7+4]=(1073741824|a[h])>>>0)}}let g=o;if((r||a)&&o.length>0){let u=e.shapeCuts?e.shapeCuts.length:n>0&&o.length>=n*2&&o[0]>=n*2?n*2:0;if(a&&u===n*2||r&&o.length>u){if(g=new Uint32Array(o),a&&u===n*2)for(let b=0;b<n;b+=1){let h=a[b];g[h*2]=o[b*2],g[h*2+1]=o[b*2+1]}if(r)for(let b=u;b<g.length;b+=1){let h=o[b];h<r.length&&(g[b]=r[h])}}}return{edges:this.buffer(d,GPUBufferUsage.STORAGE,`analytic-edges-${s}`),regionEdges:c,skirtEdges:l,regionTiles:f,skirtTiles:p,cuts:this.buffer(g,GPUBufferUsage.STORAGE,`analytic-cuts-${s}`)}}bindGroup(e){return this.device.createBindGroup({layout:this.layout,entries:[{binding:0,resource:{buffer:this.globals()}},{binding:1,resource:{buffer:e.uniform}},{binding:2,resource:{buffer:e.shapes}},{binding:3,resource:{buffer:e.covers}},{binding:4,resource:{buffer:this.valuesBuffer}},{binding:5,resource:(e.field?.texture||this.emptyField).createView()},{binding:6,resource:{buffer:this.netsBuffer}},{binding:7,resource:{buffer:this.renderer.netMaskBuffer}},{binding:8,resource:{buffer:e.edges}},{binding:9,resource:{buffer:e.cuts}},{binding:10,resource:{buffer:this.palette}},{binding:11,resource:(this.boardClip?.texture||this.emptyClip).createView()}]})}setBoardClipMask(e){if(!e)return this.setBoardClip(null),null;let{data:s,width:r,height:a}=VM(e),n=[e.originMm[0]-e.pitchMm,e.originMm[1]-e.pitchMm],i=Math.ceil(r/256)*256,o=i===r?s:new Uint8Array(i*a);if(o!==s)for(let l=0;l<a;l+=1)o.set(s.subarray(l*r,(l+1)*r),l*i);let c=this.device.createTexture({label:"analytic-clip",size:[r,a],format:"r8uint",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});return this.device.queue.writeTexture({texture:c},o,{bytesPerRow:i},[r,a]),this.setBoardClip({texture:c,originMm:n,pitchMm:e.pitchMm,width:r,height:a}),this.boardClip}setBoardClip(e){this.boardClip&&this.boardClip!==e&&this.boardClip.texture.destroy(),this.boardClip=e;for(let s of this.slices)s.bindGroup=this.bindGroup(s),s.plain&&(s.plain.bindGroup=this.bindGroup(s.plain));this.renderer.invalidate?.()}coversLayer(e){return this.slices.some(s=>s.role!==void 0?s.role==="copper"&&s.layerId===Number(e):s.layerId===Number(e))}coversRole(e){let s={substrate:"dielectric",soldermask:"mask",silkscreen:"silk",paste:"paste"}[e];return!!s&&this.slices.some(r=>r.role===s)}setOperationValues(e,s){this.clearOverlay(),this.valuesBuffer=this.buffer(vc(e),GPUBufferUsage.STORAGE,"analytic-values"),this.overlay={mode:1,range:s},this.rebind()}setFieldRasters(e,s,r=null){this.clearOverlay(!1),r&&(this.valuesBuffer=this.buffer(vc(r),GPUBufferUsage.STORAGE,"analytic-values"));for(let a of this.slices){let n=e.get(a.key);if(!n)continue;let i=this.fieldCache.texture(n,()=>this.fieldTexture(n.width,n.height,vc(n.values)));a.field={...n,texture:i}}this.fieldCache.trim(),this.overlay={mode:2,range:s},this.rebind()}clearOverlay(e=!0){this.valuesBuffer!==this.emptyValues&&this.valuesBuffer.destroy(),this.valuesBuffer=this.emptyValues;for(let s of this.slices)s.field=null;this.overlay={mode:0,range:[0,1]},e&&this.rebind()}setOperationNets(e){this.operationNets=e,this.litIndex=null,this.netsBuffer.destroy(),this.netsBuffer=this.buffer(e.length?e:new Uint32Array(1),GPUBufferUsage.STORAGE,"analytic-nets"),this.rebind()}rebind(){for(let e of this.onTopTwins?.values()||[])e.uniform.destroy();this.onTopTwins=null,this.boundNetMask=this.renderer.netMaskBuffer;for(let e of this.slices)e.bindGroup=this.bindGroup(e),e.plain&&(e.plain.bindGroup=this.bindGroup(e.plain));for(let e of this.twins?.values()||[])for(let s of Object.values(e))s.bindGroup=this.bindGroup(s);this.barrels&&(this.barrels.bindGroup=this.barrelBindGroup()),this.walls&&(this.walls.bindGroup=this.wallBindGroup()),this.renderer.invalidate?.()}writeSlice(e,s,r=null){let a=this.uniformF32||(this.uniformF32=new Float32Array(this.uniformScratch)),n=this.uniformU32||(this.uniformU32=new Uint32Array(this.uniformScratch));a.fill(0);let i=r?.color||e.color;a[0]=i[0],a[1]=i[1],a[2]=i[2],a[3]=i.length>3?i[3]:1;let o=e.offsetLayers,c=o?o[0]:e.layerId,l=o?o[1]:e.layerId;a[4]=e.z+.5*((s?.[c]||0)+(s?.[l]||0));let d=this.context?.flat?.get(e.layerId);d&&(a[4]=e.z-d.z,a[44]=d.offset[0]||0,a[45]=d.offset[1]||0);let f=e.role===void 0||e.role==="copper";n[5]=f?this.overlay.mode:0;let y=(this.context||{}).isolateNet||!e.outer&&this.renderer.innerCopperMode==="lit";n[7]=f?2|(y?1:0):0;let g=f?e.field:null;if(n[6]=g?1:0,g){a[8]=g.originMm[0],a[9]=g.originMm[1];let h=g.pitchMm,m=Array.isArray(h);a[10]=m?h[0]:h,a[11]=m?h[1]:h,n[12]=g.width,n[13]=g.height}a[16]=this.overlay.range[0],a[17]=this.overlay.range[1];let u=e.bounds;if(a[20]=u[0],a[21]=u[1],a[22]=u[2],a[23]=u[3],a[24]=r?.metallic??0,a[25]=r?.roughness??.72,a[26]=e.faceDown??e.bottom?-1:1,a[27]=f?1:0,e.zTop!==void 0){let h=a[4]-e.z;a[28]=e.zBottom+h,a[29]=e.zTop+h}n[30]=e.subtractShapes||0,a[31]=e.dilate||0,this.eye&&(a[32]=this.eye[0],a[33]=this.eye[1],a[34]=this.eye[2],a[35]=this.eye[3]);let b=e.role!=="dielectric"?this.boardClip:null;b&&(a[36]=b.originMm[0],a[37]=b.originMm[1],a[38]=b.pitchMm,a[39]=b.pitchMm,n[40]=b.width,n[41]=b.height,n[42]=1),this.device.queue.writeBuffer(e.uniform,0,this.uniformScratch)}copperLooks(){let e=new Map;for(let s of this.renderer.entries||[]){let r=Number(s.layerId);if(s.kind!=="copper"||e.has(r))continue;let a=s.color||s.material?.baseColor;e.set(r,{color:a&&a.length<4?[...a,1]:a,metallic:s.material?.metallic||0,roughness:s.material?.roughness??.72})}for(let[s,r]of this.renderer.copperColors||[])e.has(s)||e.set(s,{color:r.length<4?[...r,1]:r,metallic:0,roughness:.72});return e}boardLooks(){let e={};for(let s of this.renderer.entries||[]){if(s.kind!=="board"||e[s.boardRole])continue;let r=s.color||s.material?.baseColor;e[s.boardRole]={color:r&&r.length<4?[...r,1]:r,metallic:s.material?.metallic||0,roughness:s.material?.roughness??.72}}return FM(e,this.renderer.stackupLooks)}laminateColor(){return this.slices.find(e=>e.role==="dielectric"&&e.color)?.color||null}lookFor(e,s,r,a){if(e.role===void 0||e.role==="copper"){let c=s.get(e.layerId);if(!a.xray||!c)return c;let l=Math.max(1,this.xrayFaces||1);return{...c,metallic:0,color:[...RM,a.quiet?CM:1-(1-(a.haze??NM))**(1/l)]}}let n=a.boardOpacity??1,i=(c,l)=>{let d=r[c];if(!d)return null;let f=d.color||[1,1,1,1];return{...d,color:[f[0],f[1],f[2],l(Number.isFinite(f[3])?f[3]:1)]}};if(e.role==="dielectric"){let c=n*(.15+.85*(a.assemblyOpacity??1));return e.color?{...r.substrate||{metallic:0,roughness:.72},color:[...e.color.slice(0,3),c]}:i("substrate",()=>c)}let o=a.assemblyOpacity??1;return e.role==="mask"?i("soldermask",c=>Math.min(c,.72)*n*o):e.role==="silk"?i("silkscreen",c=>Math.min(c,.92)*n*o):i("paste",c=>c)}slabBackFace(e,s){if(!e.pairedSlab||!this.eye)return!1;let[,,r,a]=this.eye;if(a){let n=r/a,i=e.offsetLayers,o=i?i[0]:e.layerId,c=i?i[1]:e.layerId,l=.5*((s?.[o]||0)+(s?.[c]||0));return e.faceDown?n>e.zTop+l:n<e.zBottom+l}return e.faceDown?r<-1e-6:r>1e-6}encodeInto(e,s,r,a=!1,n={}){this.context=n,this.renderer.netMaskBuffer!==this.boundNetMask&&this.rebind();let i=this.copperLooks(),o=this.boardLooks();this._frameCopperLooks=i,this._frameBoardLooks=o,n.matrix&&this.writeView(n.matrix,s,n);let c=this.activeSet(),l=a?this.pipelines.pick:c.color,f=this.boardShown(n)&&(n.boardOpacity??1)>=.999,p=0;a||this.drawnLayers.fill(0);let y=this.slices;if(!a&&!n.flat&&this.eye){let[,,b,h]=this.eye;(h?b<0:b>0)&&(y=[...this.slices].reverse())}let g=!a&&!n.flat?new Set:null,u=a&&n.quiet?new Set(this.copperBackToFront(r,{oneFace:!0}).slice(-1)):null;for(let b of y){let h=b.role===void 0||b.role==="copper";if((h?r&&!r.has(b.layerId):a||b.role!=="dielectric"||!f)||h&&n.xray&&!a||n.onlySlices&&!n.onlySlices.has(b)||u&&!u.has(b)||h&&!b.outer&&b.role!==void 0&&this.renderer.innerCopperMode==="none"||b.role==="dielectric"&&!b.skin&&this.renderer.innerCopperMode!=="all"||this.behindBoard(b,n)||!a&&!n.flat&&!n.onlySlices&&h&&this.slabBackFace(b,s))continue;let m=!a&&!n.flat&&(b.walls||h&&b.pairedSlab)&&(!g||!g.has(b.layerId));this.encodeSlice(e,l,b,"opaque",s,this.lookFor(b,i,o,n),m),m&&g&&g.add(b.layerId),!a&&h&&(b.face===(b.bottom?"bottom":"top")||b.pairedSlab)&&(this.drawnLayers[b.layerId]=1),p+=1}return f&&!a&&(p+=this.encodeWalls(e,!1)),this.stencil&&e.setStencilReference(1),p}encodeBodyPick(e,s,r){this.context=r,this.renderer.netMaskBuffer!==this.boundNetMask&&this.rebind(),this.writeView(r.matrix,s,r);let[a,n]=[this.copperLooks(),this.boardLooks()];for(let i of this.slices)i.role!=="dielectric"||!i.skin||this.behindBoard(i,r)||this.encodeSlice(e,this.pipelines.pick,i,"opaque",s,this.lookFor(i,a,n,r),!1);this.stencil&&e.setStencilReference(1)}layerZ(e){let s=this.slices.filter(r=>(r.role===void 0||r.role==="copper")&&r.layerId===e).map(r=>r.z);return s.length?(Math.min(...s)+Math.max(...s))/2:null}boardShown(e){return(e.showBoard??!0)&&!e.panelLayer}behindBoard(e,s){if(!this.skin||!this.eye||this.renderer.innerCopperMode==="all"||!this.boardShown(s)||(s.boardOpacity??1)<.999)return!1;let[,,r,a]=this.eye,n=a?r>this.skin.top:r<0,i=a?r<this.skin.bottom:r>0;return e.faceDown?n:i}encodeBlended(e,s,r,a={}){if(!this.stencil)return 0;this.context=a;let n=a===this._lastViewContext&&this._frameCopperLooks?this._frameCopperLooks:this.copperLooks(),i=a===this._lastViewContext&&this._frameBoardLooks?this._frameBoardLooks:this.boardLooks(),o=this.boardShown(a),c=o&&(a.boardOpacity??1)<.999,l=0,d=a.xray?this.faintPipelines():this.activeSet().color,f=(u,b)=>{this.behindBoard(u,a)||(this.encodeSlice(e,d,u,b,s,this.lookFor(u,n,i,a)),l+=1)};for(let u of this.slices)c&&u.role==="dielectric"&&(!a.xray||u.skin)&&f(u,"blend");if(c&&(l+=this.encodeWalls(e,!0)),a.xray){let u=this.copperBackToFront(r,{oneFace:!0}).slice(a.quiet?-1:-(a.faintFaces??1/0));this.xrayFaces=u.length;for(let b of u)f(b,"blend");return e.setStencilReference(1),l}let p=o&&(a.assemblyOpacity??1)>.01,y=u=>!PM(a.hiddenBoardLayers,u),g=new Set;for(let u of this.slices){if(u.role!=="mask"||!p||!y(u)||this.behindBoard(u,a))continue;let b=this.twins.get(u);if(!b?.foot||a.interactive){f(u,"mask");continue}let h=this.slices.filter(m=>m.role==="silk"&&m.faceDown===u.faceDown&&y(m)&&!this.behindBoard(m,a));for(let m of h)g.add(m);l+=this.encodeConformal(e,u,b,h,s,m=>this.lookFor(m,n,i,a))}for(let u of this.slices)u.role==="paste"&&y(u)&&!a.hidePaste&&!a.panelLayer&&(!r||r.has(u.offsetLayers?.[0]))&&f(u,"blend");for(let u of this.slices)u.role==="silk"&&p&&y(u)&&!g.has(u)&&f(u,"blend");return e.setStencilReference(1),l}copperBackToFront(e,{oneFace:s=!1,only:r=null}={}){let a=this.slices.filter(d=>(d.role===void 0||d.role==="copper")&&(!e||e.has(d.layerId))&&!(!d.outer&&d.role!==void 0&&this.renderer.innerCopperMode==="none")),[,,n,i]=this.eye||[0,0,1,1],o=a.length?a.reduce((d,f)=>d+f.z,0)/a.length:0,c=i?n>o:n<0,l=c?"top":"bottom";return a.filter(d=>(!s||!d.face||d.face===l||!a.some(f=>f!==d&&f.layerId===d.layerId&&f.face===l))&&(!r||r.has(d))).sort((d,f)=>c?d.z-f.z:f.z-d.z)}netIndex(){if(this.litIndex)return this.litIndex;let e=new Map,s=new Map,r=this.operationNets||[],a=(n,i,o,c,l,d)=>{if(!n)return;let f=e.get(n);f||e.set(n,f=new Set),f.add(i);let p=s.get(n);p?(p[0]=Math.min(p[0],o,l),p[1]=Math.min(p[1],c,d),p[2]=Math.max(p[2],o,l),p[3]=Math.max(p[3],c,d)):s.set(n,[Math.min(o,l),Math.min(c,d),Math.max(o,l),Math.max(c,d)])};for(let n of this.slices){if(!(n.role===void 0||n.role==="copper")||!n.lowered)continue;let{shapes:i,covers:o}=n.lowered,c=new Uint32Array(i.buffer,i.byteOffset,i.byteLength/4),l=new Float32Array(i.buffer,i.byteOffset,i.byteLength/4);for(let p=0;p+20<=c.length;p+=20){let y=r[c[p+1]]||0;if(!y)continue;let[g,u,b,h,m,v,w,x,A,S]=[l[p+4],l[p+5],l[p+6],l[p+7],l[p+8],l[p+9],l[p+10],l[p+11],l[p+12],l[p+13]],T=[g*w+u*x,g*A+u*x,g*w+u*S,g*A+u*S],N=[b*w+h*x,b*A+h*x,b*w+h*S,b*A+h*S];a(y,n,Math.min(...T)+m,Math.min(...N)+v,Math.max(...T)+m,Math.max(...N)+v)}let d=new Uint32Array(o.buffer,o.byteOffset,o.byteLength/4),f=new Float32Array(o.buffer,o.byteOffset,o.byteLength/4);for(let p=0;p+6<=d.length;p+=6)a(r[d[p]]||0,n,f[p+2],f[p+3],f[p+4],f[p+5])}return this.litIndex={slices:e,extents:s},this.litIndex}litFacingSlices(e,s=null){return new Set(this.copperBackToFront(s,{oneFace:!0,only:this.litSlices(e)}))}litSlices(e){let{slices:s}=this.netIndex(),r=new Set;for(let a of e)for(let n of s.get(a)||[])r.add(n);return r}litExtent(e,s){let{extents:r}=this.netIndex(),a=null;for(let o of e){let c=r.get(o);c&&(a=a?[Math.min(a[0],c[0]),Math.min(a[1],c[1]),Math.max(a[2],c[2]),Math.max(a[3],c[3])]:[...c])}if(!a)return null;let n=1/0,i=-1/0;for(let o of this.litSlices(e)){let[c,l]=o.offsetLayers||[o.layerId,o.layerId],d=.5*((s?.[c]||0)+(s?.[l]||0));n=Math.min(n,(o.zBottom??o.z)+d),i=Math.max(i,(o.zTop??o.z)+d)}return[a[0]/1e3,-a[3]/1e3,n,a[2]/1e3,-a[1]/1e3,i]}encodeNetOnTop(e,s,r,a={}){if(!this.stencil)return 0;this.context={...a,isolateNet:!0};let n=this.activeSet().color,i=this.copperLooks(),o=0;for(let c of this.copperBackToFront(r,{oneFace:!0,only:a.litNets?this.litSlices(a.litNets):null})){let l=this.onTopTwin(this.drawnSlice(c)),d=i.get(c.layerId),f=this.sliceRect(l,s);f!==null&&(f&&e.setScissorRect(f.x,f.y,f.width,f.height),this.writeSlice(l,s,d),e.setBindGroup(0,l.bindGroup),this.encodeStencilled(e,n,l,"blend",s,!this.context?.flat),f&&e.setScissorRect(this.viewport.x,this.viewport.y,this.viewport.width,this.viewport.height),o+=1)}return e.setStencilReference(1),this.context=a,o}faintPipelines(e=this.renderer?.activeSampleCount||this.samples){let s=this.faintBySamples.get(e);if(!s){let r=new Set(["shapeMask","fan","coverSubtract","shapeBlend","coverBlend","coverClear","clear"]),a=Jn(wc(this.renderer,e),this.renderer.format,!1,n=>n);s={};for(let[n,i]of Object.entries(a))r.has(n)&&(s[n]=this.device.createRenderPipeline({...i,label:`${i.label}-faint`,depthStencil:{...i.depthStencil,depthWriteEnabled:!1}}));this.faintBySamples.set(e,s)}return s}onTopTwin(e){this.onTopTwins||=new Map;let s=this.onTopTwins.get(e);return s||(s={...e,uniform:this.device.createBuffer({label:`analytic-on-top-${e.key}`,size:256,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),field:null},s.bindGroup=this.bindGroup(s),this.onTopTwins.set(e,s)),s}encodeSlice(e,s,r,a,n,i,o=r.walls){let c=this.drawnSlice(r),l=s===this.pipelines.pick?void 0:this.sliceRect(c,n);l!==null&&(l&&e.setScissorRect(l.x,l.y,l.width,l.height),this.encodeSliceIn(e,s,c,a,n,i,o),l&&e.setScissorRect(this.viewport.x,this.viewport.y,this.viewport.width,this.viewport.height))}sliceRect(e,s){let r=this.viewport,a=this.viewMatrix;if(!r||!a||!e.bounds||this.context?.flat)return;let n=e.offsetLayers,i=n?n[0]:e.layerId,o=n?n[1]:e.layerId,c=.5*((s?.[i]||0)+(s?.[o]||0)),l=e.z+c,d=(e.zBottom??e.z)+c,f=(e.zTop??e.z)+c,p=(e.zLow??e.z)+c,y=Math.min(l,d,f,p),g=Math.max(l,d,f,p),u=e.bounds,b=u[0]*.001,h=u[2]*.001,m=-u[1]*.001,v=-u[3]*.001,w=a[0],x=a[1],A=a[3],S=a[4],T=a[5],N=a[7],_=a[8],I=a[9],C=a[11],R=a[12],O=a[13],P=a[15],F=r.x,G=r.y,Y=.5*r.width,z=.5*r.height,Q=1/0,ae=1/0,X=-1/0,te=-1/0;for(let Z=0;Z<8;Z+=1){let B=Z&1?h:b,j=Z&2?v:m,V=Z&4?g:y,ee=A*B+N*j+C*V+P;if(!(ee>1e-9))return;let de=1/ee,ge=F+((w*B+S*j+_*V+R)*de+1)*Y,Ne=G+(1-(x*B+T*j+I*V+O)*de)*z;ge<Q&&(Q=ge),ge>X&&(X=ge),Ne<ae&&(ae=Ne),Ne>te&&(te=Ne)}let ne=Math.max(F,Math.floor(Q-Hn)),me=Math.max(G,Math.floor(ae-Hn)),ue=Math.min(F+r.width,Math.ceil(X+Hn)),ce=Math.min(G+r.height,Math.ceil(te+Hn));return ue<=ne||ce<=me?null:{x:ne,y:me,width:ue-ne,height:ce-me}}encodeSliceIn(e,s,r,a,n,i,o=r.walls){this.writeSlice(r,n,i),e.setBindGroup(0,r.bindGroup);let c=s!==this.pipelines.pick&&!this.context?.flat;this.stencil?this.encodeStencilled(e,s,r,a,n,c):this.encodeAddsOnly(e,s,r),a==="opaque"&&o&&this.encodeSlabWalls(e,s,r,n)}drawWallTiles(e,s,r,a,n,i,o,c){let l=this._frustumPlanes,d=o-i;if(!r||!l){if(c>0&&this.wallPixels(d)<c)return;e.draw(s,n,0,a);return}let f=this.viewMatrix,p=this.renderer.canvas,y=this.eye,g=-1,u=0;for(let b=0;b<r.length;b+=1){let h=r[b];$n(l,h.x0,h.y0,i,h.x1,h.y1,o)||c>0&&sp(f,p,y,h.x0,h.y0,i,h.x1,h.y1,o,d)<c||(g>=0&&g+u===h.first?u+=h.count:(u>0&&e.draw(s,u,0,g),g=h.first,u=h.count))}u>0&&e.draw(s,u,0,g)}wallPixels(e){let s=this.viewMatrix,r=this.renderer.canvas;if(!s||!this.extent||!r)return 1/0;if(this._wallPixelsMatrix===s&&this._wallPixelsCache?.has(e))return this._wallPixelsCache.get(e);let[a,n]=this.extent,i=sp(s,r,this.eye,a[0],a[1],a[2],n[0],n[1],n[2],e);return this._wallPixelsCache&&(this._wallPixelsMatrix!==s&&(this._wallPixelsMatrix=s,this._wallPixelsCache.clear()),this._wallPixelsCache.set(e,i)),i}wallMinPixels(e="region"){let s=this.renderer?.canvas,r=s?.clientHeight>0?Math.max(1,s.height/s.clientHeight):1;return this.context?.interactive?e==="skirt"?Math.max(Wr,2.5*r):Math.max(Wr,1.5*r):e==="skirt"?r>1?Math.max(Wr,.85*r):Wr:Wr*r}encodeSlabWalls(e,s,r,a=null){let n=r.offsetLayers,i=n?n[0]:r.layerId,o=n?n[1]:r.layerId,c=.5*((a?.[i]||0)+(a?.[o]||0)),l=(r.zBottom??r.z)+c,d=(r.zTop??r.z)+c,f=d-l,p=this.wallMinPixels("region"),y=this.wallMinPixels("skirt");!r.regionTiles&&!r.skirtTiles&&this.wallPixels(f)<Math.min(p,y)||(this.stencil&&e.setStencilReference(0),r.regionEdges&&Number.isFinite(p)&&(e.setPipeline(s.regionWall),this.drawWallTiles(e,6,r.regionTiles,0,r.regionEdges,l,d,p)),r.skirtEdges&&Number.isFinite(y)&&(e.setPipeline(s.skirt),this.drawWallTiles(e,12,r.skirtTiles,r.regionEdges,r.skirtEdges,l,d,y)))}encodeAddsOnly(e,s,r){let a=r.shapeCount-r.subtractShapes;a&&(e.setPipeline(s.shapeAdd),e.draw(6,a,0,r.subtractShapes))}encodeStencilled(e,s,r,a="opaque",n=null,i=!1){let o=(c,l=rn[c].reference)=>{e.setPipeline(s[c]),e.setStencilReference(l)};this.encodeFill(e,r,o,a,n,i),a==="mask"&&(o("tintCovered"),e.draw(6),o("tintPlain"),e.draw(6)),o("clear"),e.draw(6)}drawShapeTiles(e,s,r,a,n,i){if(!s||!i){e.draw(6,a,0,r);return}let o=-1,c=0;for(let l=0;l<s.length;l+=1){let d=s[l];$n(i,d.x0,d.y0,n,d.x1,d.y1,n)||(o>=0&&o+c===d.first?c+=d.count:(c>0&&e.draw(6,c,0,o),o=d.first,c=d.count))}c>0&&e.draw(6,c,0,o)}encodeFill(e,s,r,a,n=null,i=!1){let o=a==="footprint",c=i?this._frustumPlanes:null,l=s.z||0;if(c&&n){let f=s.offsetLayers,p=f?f[0]:s.layerId,y=f?f[1]:s.layerId;l+=.5*((n[p]||0)+(n[y]||0))}s.subtractShapes&&!o&&(r("shapeMask"),this.drawShapeTiles(e,s.subtractShapeTiles,0,s.subtractShapes,l,c)),o||this.encodeBatches(e,s,!0,r,a,n,i);let d=s.shapeCount-s.subtractShapes;d&&(a==="opaque"?r("shapeAdd",s.mark?33:32):r({mask:"shapeLay",blend:"shapeBlend",footprint:"footShape",onFoot:"shapeOnFoot",offFoot:"shapeOffFoot"}[a]),this.drawShapeTiles(e,s.addShapeTiles,s.subtractShapes,d,l,c)),this.encodeBatches(e,s,!1,r,a,n,i)}encodeConformal(e,s,{low:r,foot:a},n,i,o){let c=[s,r,a,...n,...n.map(f=>this.twins.get(f)?.low).filter(Boolean)],l=HM(c.map(f=>this.sliceRect(f,i)));if(l===null)return 0;l&&e.setScissorRect(l.x,l.y,l.width,l.height);let d=this.encodeConformalIn(e,s,{low:r,foot:a},n,i,o);return l&&e.setScissorRect(this.viewport.x,this.viewport.y,this.viewport.width,this.viewport.height),d}encodeConformalIn(e,s,{low:r,foot:a},n,i,o){let c=this.activeSet().color,l=A=>rn[A==="step"||A==="regionStep"?"coat":A],d=(A,S=l(A).reference)=>{e.setPipeline(c[A]),e.setStencilReference(S)},f=(A,S)=>{this.writeSlice(A,i,S),e.setBindGroup(0,A.bindGroup)},p=o(s),y=!this.context?.flat;f(a,p),this.encodeFill(e,a,d,"footprint",i,y),f(s,p),this.encodeFill(e,s,d,"mask",i,y),d("tintHigh"),e.draw(6),e.setBindGroup(0,a.bindGroup);let g=a.offsetLayers,u=g?g[0]:a.layerId,b=g?g[1]:a.layerId,h=.5*((i?.[u]||0)+(i?.[b]||0)),m=(a.zBottom??a.z??0)+h,v=(a.zTop??a.z??0)+h,w=this.wallMinPixels("region"),x=this.wallMinPixels("skirt");a.regionEdges&&Number.isFinite(w)&&(d("regionStep"),this.drawWallTiles(e,6,a.regionTiles,0,a.regionEdges,m,v,a.regionTiles?w:0)),a.skirtEdges&&Number.isFinite(x)&&(a.skirtTiles||this.wallPixels(v-m)>=x)&&(d("step"),this.drawWallTiles(e,12,a.skirtTiles,a.regionEdges,a.skirtEdges,m,v,x)),e.setBindGroup(0,s.bindGroup),d("tintHighCopper"),e.draw(6),d("clearLay"),e.draw(6),f(r,p),this.encodeFill(e,r,d,"mask",i,y),d("tintLow"),e.draw(6),d("clearLay"),e.draw(6);for(let A of n){let S=o(A);f(A,S),this.encodeFill(e,A,d,"onFoot",i,y),d("clear"),e.draw(6);let T=this.twins.get(A)?.low;T&&(f(T,S),this.encodeFill(e,T,d,"offFoot",i,y),d("clear"),e.draw(6))}return e.setBindGroup(0,s.bindGroup),d("clearFoot"),e.draw(6),e.setStencilReference(1),1+n.length}drawFanTiles(e,s,r,a){let n=s.tiles;if(!n||!a)return e.draw(s.vertexCount,1,s.firstVertex,0),s.vertexCount;let i=-1,o=0,c=0;for(let l=0;l<n.length;l+=1){let d=n[l];$n(a,d.x0,d.y0,r,d.x1,d.y1,r)||(i>=0&&i+o===d.firstVertex?o+=d.vertexCount:(o>0&&(e.draw(o,1,i,0),c+=o),i=d.firstVertex,o=d.vertexCount))}return o>0&&(e.draw(o,1,i,0),c+=o),c}encodeBatches(e,s,r,a,n="opaque",i=null,o=!1){let c=s.batches.findLast(f=>!f.subtract),l=o?this._frustumPlanes:null,d=s.z||0;if(l&&i){let f=s.offsetLayers,p=f?f[0]:s.layerId,y=f?f[1]:s.layerId;d+=.5*((i[p]||0)+(i[y]||0))}for(let f of s.batches){if(f.subtract!==r||!s.fans||(a("fan"),e.setVertexBuffer(0,s.fans),this.drawFanTiles(e,f,d,l)===0&&f.tiles&&l))continue;!r&&n==="opaque"&&(s.mark||s.role==="dielectric")&&(a("coverMark",s.mark?65:64),e.draw(6,f.coverCount,0,f.firstCover));let y={opaque:"coverAdd",blend:"coverBlend",mask:"coverLay",footprint:"footCover",onFoot:"coverOnFoot",offFoot:"coverOffFoot"}[n];a(r?"coverSubtract":y),e.draw(6,f.coverCount,0,f.firstCover),!r&&(f!==c||n==="footprint")&&(a("coverClear"),e.draw(6,f.coverCount,0,f.firstCover))}}gpuMemoryBytes(){let e=this.valuesBuffer===this.emptyValues?0:this.valuesBuffer.size;this.barrels&&(e+=this.barrels.count*an),this.walls&&(e+=this.walls.count*Hu);let s=new Set;for(let r of this.slices.flatMap(a=>a.plain?[a,a.plain]:[a]))for(let a of[r.shapes,r.covers,r.fans,r.uniform,r.edges,r.cuts])a&&s.add(a);for(let r of s)e+=r.size;return e+this.fieldCache.bytes()}stats(){return{slices:this.slices.map(e=>({key:e.key,role:e.role||"copper",face:e.face,layerId:e.layerId,z:e.z,shapes:e.shapeCount,subtractShapes:e.subtractShapes,regionBatches:e.batches.length,fanVertices:e.lowered.fanVertices.length/2,covers:e.lowered.covers.length/6,approximations:e.lowered.stats})),overlay:this.overlay.mode,barrels:this.barrels?{count:this.barrels.count,skipped:this.barrels.skipped}:null,walls:this.walls?.count||0,gpuMemoryBytes:this.gpuMemoryBytes(),degraded:!this.stencil}}makePlainSlabs(e){let s=new Map;for(let r of this.slices){if(r.role!=="dielectric"||!r.lowered)continue;s.has(r.lowered)||s.set(r.lowered,Yh(r.lowered));let a=s.get(r.lowered);a&&(r.plain=this.uploadSlice({...r,lowered:a,plain:null},e))}}drawnSlice(e){return this.separated&&e.plain?e.plain:e}releaseSlices(){for(let s of this.onTopTwins?.values()||[])s.uniform.destroy();this.onTopTwins=null;for(let s of this.twins?.values()||[])for(let r of Object.values(s))r.uniform.destroy();this.twinBuffers?.forEach(s=>s.destroy()),this.twinBuffers=[],this.twins=new Map;let e=new Set;for(let s of this.slices.flatMap(r=>r.plain?[r,r.plain]:[r]))for(let r of[s.shapes,s.covers,s.fans,s.uniform,s.edges,s.cuts])r&&e.add(r);for(let s of e)s.destroy();this.fieldCache?.clear(),this.slices=[]}destroy(){this.releaseSlices(),this.barrels?.buffer.destroy(),this.walls?.buffer.destroy(),this.arrows?.buffer.destroy(),this.drawnLayersBuffer?.destroy(),this.palette?.destroy(),this.netsBuffer?.destroy(),this.barrelView?.destroy(),this.layerOffsets?.destroy(),this.valuesBuffer&&this.valuesBuffer!==this.emptyValues&&this.valuesBuffer.destroy(),this.emptyValues?.destroy(),this.emptyField?.destroy(),this.boardClip?.texture.destroy(),this.emptyClip?.destroy()}};function VM({data:t,width:e,height:s}){let r=e+2,a=s+2,n=new Uint8Array(r*a);for(let i=0;i<s;i+=1){let o=i*e,c=i*r;for(let l=0;l<e;l+=1)t[o+l]&&(n[c+l]=n[c+l+1]=n[c+l+2]=1)}for(let i=n.length-1;i>=r;i-=1)n[i]|=n[i-r]|(i>=2*r?n[i-2*r]:0);return{data:n,width:r,height:a}}function HM(t){let e=null;for(let s of t){if(s===void 0)return;if(!s)continue;if(!e){e={...s};continue}let r=Math.min(e.x,s.x),a=Math.min(e.y,s.y);e={x:r,y:a,width:Math.max(e.x+e.width,s.x+s.width)-r,height:Math.max(e.y+e.height,s.y+s.height)-a}}return e}function qM(t){let e=WM(Array.from(t,Number));if(!e)return[0,0,-1,0];let s=l=>[0,1,2,3].map(d=>e[d]*l[0]+e[4+d]*l[1]+e[8+d]*l[2]+e[12+d]*l[3]),r=s([0,0,1,0]),a=Math.hypot(r[0],r[1],r[2]);if(Math.abs(r[3])>1e-9*Math.max(a,1e-30))return[r[0]/r[3],r[1]/r[3],r[2]/r[3],1];let n=s([0,0,1,1]),i=s([0,0,0,1]),o=[0,1,2].map(l=>i[l]/i[3]-n[l]/n[3]),c=Math.hypot(...o)||1;return[...o.map(l=>l/c),0]}function WM(t){let e=new Array(16);e[0]=t[5]*t[10]*t[15]-t[5]*t[11]*t[14]-t[9]*t[6]*t[15]+t[9]*t[7]*t[14]+t[13]*t[6]*t[11]-t[13]*t[7]*t[10],e[4]=-t[4]*t[10]*t[15]+t[4]*t[11]*t[14]+t[8]*t[6]*t[15]-t[8]*t[7]*t[14]-t[12]*t[6]*t[11]+t[12]*t[7]*t[10],e[8]=t[4]*t[9]*t[15]-t[4]*t[11]*t[13]-t[8]*t[5]*t[15]+t[8]*t[7]*t[13]+t[12]*t[5]*t[11]-t[12]*t[7]*t[9],e[12]=-t[4]*t[9]*t[14]+t[4]*t[10]*t[13]+t[8]*t[5]*t[14]-t[8]*t[6]*t[13]-t[12]*t[5]*t[10]+t[12]*t[6]*t[9],e[1]=-t[1]*t[10]*t[15]+t[1]*t[11]*t[14]+t[9]*t[2]*t[15]-t[9]*t[3]*t[14]-t[13]*t[2]*t[11]+t[13]*t[3]*t[10],e[5]=t[0]*t[10]*t[15]-t[0]*t[11]*t[14]-t[8]*t[2]*t[15]+t[8]*t[3]*t[14]+t[12]*t[2]*t[11]-t[12]*t[3]*t[10],e[9]=-t[0]*t[9]*t[15]+t[0]*t[11]*t[13]+t[8]*t[1]*t[15]-t[8]*t[3]*t[13]-t[12]*t[1]*t[11]+t[12]*t[3]*t[9],e[13]=t[0]*t[9]*t[14]-t[0]*t[10]*t[13]-t[8]*t[1]*t[14]+t[8]*t[2]*t[13]+t[12]*t[1]*t[10]-t[12]*t[2]*t[9],e[2]=t[1]*t[6]*t[15]-t[1]*t[7]*t[14]-t[5]*t[2]*t[15]+t[5]*t[3]*t[14]+t[13]*t[2]*t[7]-t[13]*t[3]*t[6],e[6]=-t[0]*t[6]*t[15]+t[0]*t[7]*t[14]+t[4]*t[2]*t[15]-t[4]*t[3]*t[14]-t[12]*t[2]*t[7]+t[12]*t[3]*t[6],e[10]=t[0]*t[5]*t[15]-t[0]*t[7]*t[13]-t[4]*t[1]*t[15]+t[4]*t[3]*t[13]+t[12]*t[1]*t[7]-t[12]*t[3]*t[5],e[14]=-t[0]*t[5]*t[14]+t[0]*t[6]*t[13]+t[4]*t[1]*t[14]-t[4]*t[2]*t[13]-t[12]*t[1]*t[6]+t[12]*t[2]*t[5],e[3]=-t[1]*t[6]*t[11]+t[1]*t[7]*t[10]+t[5]*t[2]*t[11]-t[5]*t[3]*t[10]-t[9]*t[2]*t[7]+t[9]*t[3]*t[6],e[7]=t[0]*t[6]*t[11]-t[0]*t[7]*t[10]-t[4]*t[2]*t[11]+t[4]*t[3]*t[10]+t[8]*t[2]*t[7]-t[8]*t[3]*t[6],e[11]=-t[0]*t[5]*t[11]+t[0]*t[7]*t[9]+t[4]*t[1]*t[11]-t[4]*t[3]*t[9]-t[8]*t[1]*t[7]+t[8]*t[3]*t[5],e[15]=t[0]*t[5]*t[10]-t[0]*t[6]*t[9]-t[4]*t[1]*t[10]+t[4]*t[2]*t[9]+t[8]*t[1]*t[6]-t[8]*t[2]*t[5];let s=t[0]*e[0]+t[1]*e[4]+t[2]*e[8]+t[3]*e[12];return s?e.map(r=>r/s):null}function dp(t,e=1536){if(!t||t.length<12)return null;let[s,r,a,n]=[1/0,1/0,-1/0,-1/0];for(let y=0;y+3<t.length;y+=4)s=Math.min(s,t[y],t[y+2]),a=Math.max(a,t[y],t[y+2]),r=Math.min(r,t[y+1],t[y+3]),n=Math.max(n,t[y+1],t[y+3]);let i=1;[s,r,a,n]=[s-i,r-i,a+i,n+i];let o=Math.max(Math.max(a-s,n-r)/e,.02),c=Math.max(1,Math.ceil((a-s)/o)),l=Math.max(1,Math.ceil((n-r)/o)),d=new Uint8Array(c*l),f=Array.from({length:l},()=>[]);for(let y=0;y+3<t.length;y+=4){let[g,u,b,h]=[t[y],t[y+1],t[y+2],t[y+3]];if(u===h)continue;let m=Math.max(0,Math.ceil((Math.min(u,h)-r)/o-.5)),v=Math.min(l-1,Math.floor((Math.max(u,h)-r)/o-.5));for(let w=m;w<=v;w+=1)f[w].push(y)}let p=[];for(let y=0;y<l;y+=1){let g=r+(y+.5)*o;p.length=0;for(let u of f[y]){let[b,h,m,v]=[t[u],t[u+1],t[u+2],t[u+3]];h<=g!=v<=g&&p.push(b+(g-h)/(v-h)*(m-b))}p.sort((u,b)=>u-b);for(let u=0;u+1<p.length;u+=2){let b=Math.max(0,Math.ceil((p[u]-s)/o-.5)),h=Math.min(c-1,Math.floor((p[u+1]-s)/o-.5));h>=b&&d.fill(1,y*c+b,y*c+h+1)}}return{data:d,width:c,height:l,originMm:[s,r],pitchMm:o}}function XM(t,e,s=0){let r=new Map((e||[]).map(a=>[Number(a.id),a]));for(let a of t||[]){let n=r.get(Number(a.layerId));if(a.kind!=="copper"||!n||!a.quantMin||!a.quantSize)continue;let i=a.quantSize[2]===1;return a.quantMin[2]+(i?0:a.quantSize[2]/2)-Number(n.z_mm||0)/1e3}return Number(s||0)/1e3}async function Tc({renderer:t,layers:e,colorFor:s,bytes:r,wasm:a,toleranceNm:n,nets:i=[],features:o=[],boardZOffsetMm:c=0,pack:l=null,cache:d=null,pool:f=null,netIds:p=null}){let y={},g=performance.now(),u=q=>{let xe=performance.now();y[q]=Math.round(xe-g),g=xe},b=l||await zr(r,{wasm:a}),h=b.lowerSlice?b:null,m=async()=>h??=await zr(r,{wasm:a});u("open");let v=XM(t.entries,e,c),{planned:w,unmatched:x}=Nh(b.header,e,v),A=new Map(e.map(q=>[Number(q.id),q])),S=performance.now(),T=[...new Set(w.map(q=>q.key))],N=n??Es,_=new Map,I=d?{cacheKey:d.cacheKey,wasmKey:Gs(),toleranceNm:N}:null;if(I){let q=T.filter(xe=>!_.has(xe));for(let[xe,dt]of await Kr(d.store,I,q))_.set(xe,dt);y.cached=T.filter(xe=>_.has(xe)).length}let C=T.filter(q=>!_.has(q)),R=zh(b.header),O=new Set,P=I&&typeof d.store.adopt=="function"&&d.store.enabled!==!1?{identity:I,writes:[],adopt(q,xe){d.store.adopt(Dn(I.cacheKey,I.wasmKey,I.toleranceNm,q),xe),O.add(q)}}:null,F=C.length?f?await f.lower(C,N,R,P):await Vh(r,C,N,a??Ur(),{weights:R}):new Map;y.lowerIn=C.length?F?"workers":"main":"none";let G=new Map;for(let q of C){let xe=F?.get(q);G.set(q,xe||(await m()).lowerSlice(q,n)),_.set(q,xe?Un(xe):G.get(q))}let Y=w.map(q=>({...q,color:q.role==="copper"?s(A.get(q.layerId)):q.color||[1,1,1,1],lowered:_.get(q.key)})),z=$h(Y),Q=z.map(([q,xe])=>Kn(q,xe)),ae=I?await Kr(d.store,I,Q):new Map,X=z.filter((q,xe)=>!ae.has(Q[xe])),te=X.length&&f?await f.steps(X.map(([q,xe])=>[xe.lowered,q.lowered]),P,X.map(([q,xe])=>Kn(q,xe))):[],ne=new Map;X.forEach(([q,xe],dt)=>{te[dt]&&ne.set(Kn(q,xe),te[dt])}),z.forEach(([q],xe)=>{let dt=ne.get(Q[xe]);q.step=ae.get(Q[xe])||dt&&Un(dt)||null}),y.steps=`${ae.size} cached, ${ne.size} in workers, ${z.length-ae.size-ne.size} here`;let me=q=>!!F?.get(q)||ne.has(q),ue=new Map([...G,...ne].filter(([q])=>!(P&&me(q)))),ce=I&&ue.size?pc(d.store,I,ue):Promise.resolve(),Z=performance.now()-S;u("lower"),await ls.prewarm(t);let B=new ls(t);B.setSlices(Y),u("slices");let j=Y.find(q=>q.role==="dielectric"&&q.lowered?.contourEdges?.length)?.lowered.contourEdges,V=dp(j),ee=await b.barrels();B.setBarrels(Bh(b.header,ee,Y,j)),B.setBoardClipMask(V),u("barrels");let de=new Set;for(let q=0;q<ee.words.length;q+=Ln)de.add(ee.words[q]);B.edgePlated=!!b.header.stack?.edge_plating,B.setWalls(Oh(Y,_,e,v)),u("walls");let ge=p?null:await b.netIndices?.(),Ne=p||Ph(ge?{header:b.header,netIndices:()=>ge}:b,i);B.setOperationNets(Ne),u("nets");let Cs=Promise.resolve();if(I){let q=ge?pc(d.store,I,new Map([[Gr,Lh(b.header,ee,ge)]])):Promise.resolve(),xe=P?[...G.keys(),...ne.keys()].filter(me):[];Cs=Promise.all([ce,q,...P?.writes||[]]).then(()=>{if(xe.every(dt=>O.has(dt)))return Uh(d.store,I)})}let At=new Map;for(let q of o||[])q?.sourceUid&&(At.has(q.sourceUid)||At.set(q.sourceUid,[]),At.get(q.sourceUid).push(q));return u("features"),h&&h!==b&&h.free(),{cacheWrites:Cs,pack:b,analytic:B,unmatched:x,lowerMs:Z,timings:y,zOffset:v,operations:Ks(b.header),overlay:null,netIds:Ne,featuresBySource:At,barrelOperations:de,lowered:_}}async function Zn(t,e){let s=(await t.pack.binding(e))?.source_uid,r=s?t.featuresBySource?.get(s)||[]:[],a=t.netIds?.[e]||0,n=r.find(i=>Number(i.netId)===a)||r[0];return n?Number(n.id):0}async function Ic(t,e,s){let r=_l+e;if(s.features.has(r))return r;let a=await t.pack.binding(e);if(!a)return 0;let n=String(a.refdes||""),i=String(a.pad_number||"");if(n&&!i)return Number(s.componentFeatures.get(n)?.featureId||0);let o=Number(t.netIds?.[e]||0);return!i&&!o?0:(s.features.set(r,{id:r,kind:String(a.source_kind||"copper"),...n?{designator:n}:{},...i?{padNumber:i}:{},netId:o,sourceUid:String(a.source_uid||""),bounds:null}),r)}function hp(t,e){if(!e)return t.analytic.clearOverlay(),t.overlay=null,null;if(e.kind==="operation_values"){let s=hc(e.values,t.operations),r=e.range||Vs(s);t.analytic.setOperationValues(s,r),t.overlay={...e,values:s,range:r}}else if(e.kind==="field_tiles"){let s=Ch(e.tiles),r=e.range||Vs([...s.values()].flatMap(a=>[...Vs(a.values)]));t.analytic.setFieldRasters(s,r),t.overlay={...e,range:r,slices:[...s.keys()]}}else if(e.kind==="field_grid"){let s=jn(e.grid),r=e.range||Vs([...s.values()].flatMap(n=>[...Vs(n.values)])),a=e.values?hc(e.values,t.operations):null;t.analytic.setFieldRasters(s,r,a),t.overlay={kind:e.kind,quantity:e.quantity,units:e.units,range:r,slices:[...s.keys()],barrels:a,net:e.grid?.net??null}}else throw new TypeError(`unknown analytic overlay kind ${e.kind}`);return{kind:e.kind,range:t.overlay.range}}function Ac(t,e,s=!1){let[r,a]=Array.isArray(t.pitchMm)?t.pitchMm:[t.pitchMm,t.pitchMm],n=(e[0]-t.originMm[0])/r-.5,i=(e[1]-t.originMm[1])/a-.5,o=(b,h)=>b<0||h<0||b>=t.width||h>=t.height?NaN:t.values[h*t.width+b],[c,l]=[Math.floor(n),Math.floor(i)],[d,f]=[n-c,i-l],p=o(c,l),y=o(c+1,l),g=o(c,l+1),u=o(c+1,l+1);return[p,y,g,u].every(Number.isFinite)?(p*(1-d)+y*d)*(1-f)+(g*(1-d)+u*d)*f:s?NaN:o(Math.floor(n+.5),Math.floor(i+.5))}function $M(t,e,s){let[r,a]=Array.isArray(t.pitchMm)?t.pitchMm:[t.pitchMm,t.pitchMm],n=(e[0]-t.originMm[0])/r-.5,i=(e[1]-t.originMm[1])/a-.5,o=NaN,c=1/0;for(let l=Math.floor(i)-s+1;l<=Math.floor(i)+s;l+=1)for(let d=Math.floor(n)-s+1;d<=Math.floor(n)+s;d+=1){if(d<0||l<0||d>=t.width||l>=t.height)continue;let f=t.values[l*t.width+d],p=(d-n)**2+(l-i)**2;Number.isFinite(f)&&p<c&&([o,c]=[f,p])}return o}function pp(t){let e=new Map;for(let s of t.analytic.slices){if(!s.field||!(s.role===void 0||s.role==="copper"))continue;let r=e.get(s.layerId);(!r||s.z>r.z)&&e.set(s.layerId,s)}return[...e.values()].map(s=>({slice:s,key:s.key,layerId:s.layerId,cells:s.field.values.reduce((r,a)=>r+(Number.isFinite(a)?1:0),0)}))}function bp(t,e){if(!e)return 0;let s=(t||[]).find(r=>r?.name===e)||(t||[]).find(r=>(r?.aliases||[]).includes(e));return s&&Number(s.id)||0}var up=48,YM=70,fp=2e-6,JM=.95;function QM(t,e,s,{spacingMm:r=null,floor:a=.001,density:n=YM,width:i=.07,minLength:o=.3}={}){let c=t.filter(v=>v.role==="copper"&&e.has(v.key)&&s.has(v.key)&&v.face===(v.bottom?"bottom":"top"));if(!c.length)return{data:new ArrayBuffer(0),count:0,spacingMm:0,max:0,reference:0};let l=c.reduce((v,w)=>[Math.min(v[0],w.bounds[0]),Math.min(v[1],w.bounds[1]),Math.max(v[2],w.bounds[2]),Math.max(v[3],w.bounds[3])],[1/0,1/0,-1/0,-1/0]),d=r||Math.max(l[2]-l[0],l[3]-l[1])/n,f=[];for(let v of c){let[w,x]=[e.get(v.key),s.get(v.key)],[A,S,T,N]=v.bounds;for(let _=l[0]+Math.ceil((A-l[0])/d)*d+d/2;_<=T;_+=d)for(let I=l[1]+Math.ceil((S-l[1])/d)*d+d/2;I<=N;I+=d){let C=Ac(w,[_,I],!0),R=Ac(x,[_,I],!0),O=Math.hypot(C,R);O>0&&f.push({face:v,x:_,y:I,jx:C,jy:R,size:O})}}let p=f.map(v=>v.size).sort((v,w)=>v-w),y=p.length?p[p.length-1]:0,g=p.length?p[Math.min(p.length-1,Math.floor(JM*p.length))]:0,u=f.filter(v=>v.size>=a*g),b=new ArrayBuffer(u.length*up),h=new Float32Array(b),m=new Uint32Array(b);return u.forEach((v,w)=>{let x=w*(up/4),[A,S]=v.face.offsetLayers||[v.face.layerId,v.face.layerId],T=v.face.bottom?-fp:fp,N=Math.min(1,v.size/g),_=.9*d*(o+(1-o)*Math.sqrt(N))/1e3;h.set([v.x/1e3,-v.y/1e3,v.face.z+T,i*d/1e3,v.jx/v.size,-v.jy/v.size,_,N],x),m.set([A,S,0,0],x+8)}),{data:b,count:u.length,spacingMm:d,max:y,reference:g}}function _c(t,e){if(!e)return t.analytic.setArrows(null),t.vectors=null,t.vectorInput=null,null;let s=t.analytic.style,r=QM(t.analytic.slices,jn(e.x),jn(e.y),{density:s.arrowDensity,width:s.arrowWidth,minLength:s.arrowMinLength});return t.analytic.setArrows(r),t.vectorInput=e,t.vectors={quantity:e.quantity,units:e.units,max:r.max,reference:r.reference,spacingMm:r.spacingMm},{count:r.count,max:r.max,reference:r.reference,spacingMm:r.spacingMm}}function gp(t,e){let s=t.analytic.style,r=t.analytic.setStyle(e);return["arrowDensity","arrowWidth","arrowMinLength"].some(n=>s[n]!==r[n])&&t.vectorInput&&_c(t,t.vectorInput),r}function mp(t,e){for(let s of t?.chunks||[]){let r=Number(s.first_operation_index);if(e>=r&&e<r+Number(s.operation_count||0))return s.slice_key}return null}function ei(t,e,s,r=null,a=null,n=0){let i=null;for(let o of t.analytic.slices){if(!o.field||Math.abs(e.direction[2])<1e-12||r&&o.key!==r||a&&!a.has(Number(o.layerId)))continue;let[c,l]=o.offsetLayers||[o.layerId,o.layerId],d=o.z+.5*((s?.[c]||0)+(s?.[l]||0)),f=(d-e.origin[2])/e.direction[2];if(!r&&!(f>0)||i&&f>=i.t)continue;let p=[e.origin[0]+f*e.direction[0],e.origin[1]+f*e.direction[1],d],y=[p[0]*1e3,-p[1]*1e3],g=Ac(o.field,y);!Number.isFinite(g)&&n>0&&(g=$M(o.field,y,n)),Number.isFinite(g)&&(i={t:f,value:g,sliceKey:o.key,boardMm:y,world:p})}return i&&{value:i.value,sliceKey:i.sliceKey,boardMm:i.boardMm,world:i.world}}async function Rc(t,e,s=null){let r=t.overlay,a=r?.kind==="operation_values"?r.values[e]:r?.barrels?.[e],n=r?.kind!=="operation_values"&&Number.isFinite(a)&&(!t.barrelOperations||t.barrelOperations.has(e)),i=r?.kind==="operation_values"||n?a:s?.value;return n&&(s={...s,sliceKey:"via barrel"}),{operationIndex:e,featureId:await Zn(t,e)||null,binding:await t.pack.binding(e),...Number.isFinite(i)?{value:i,quantity:r.quantity,units:r.units}:{},...s?{sliceKey:s.sliceKey,boardMm:s.boardMm,world:s.world}:{}}}var ZM=2048,ek=.22,yp=2,vp=1024,wp=160;function tk(t,e,s){let r=Float32Array.from(t,o=>Number.isFinite(o)?o:NaN),a=new Int32Array(e*s),n=0,i=0;for(let o=0;o<r.length;o+=1)Number.isFinite(r[o])&&(a[i++]=o);for(;n<i;){let o=a[n++],c=o%e,l=(o-c)/e;for(let[d,f]of[[c-1,l],[c+1,l],[c,l-1],[c,l+1]]){if(d<0||f<0||d>=e||f>=s)continue;let p=f*e+d;Number.isFinite(r[p])||(r[p]=r[o],a[i++]=p)}}return r}function sk(t,e,s){let[r,a,n,i]=t,o=(n-r)/1e3,c=(i-a)/1e3,l=(r+n)/2e3,d=-(a+i)/2e3,f=s-e||1;return new Float32Array([2/o,0,0,0,0,2/c,0,0,0,0,1/f,0,-2*l/o,-2*d/c,-e/f,1])}function rk(t,e=ZM){let s=t[2]-t[0],r=t[3]-t[1],a=e/Math.max(s,r,1e-9);return[Math.max(1,Math.round(s*a)),Math.max(1,Math.round(r*a))]}var ak=`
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
`,ti=`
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
${ti.slice(ti.indexOf("fn cell("),ti.indexOf("struct ReliefOut"))}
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
`,si=class{constructor(e){this.analytic=e,this.renderer=e.renderer,this.device=e.device,this.uniform=this.device.createBuffer({label:"relief",size:wp,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.scratch=new ArrayBuffer(wp),this.sampler=this.device.createSampler({magFilter:"linear",minFilter:"linear"}),this.layer=null,this.vertexCount=0}get ready(){return this.vertexCount>0}pipeline(){if(this.reliefPipeline)return this.reliefPipeline;let e=this.device.createShaderModule({label:"relief",code:ti.replace("PALETTE",ik).replace("PATCH_SIZE",String(wt))});return this.reliefPipeline=this.device.createRenderPipeline({label:"relief",layout:"auto",vertex:{module:e,entryPoint:"vs_relief_patch"},fragment:{module:e,entryPoint:"fs_relief",targets:[{format:this.renderer.format}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:this.renderer.depthFormat,depthWriteEnabled:!0,depthCompare:"greater"},multisample:{count:this.renderer.sampleCount||1}}),this.reliefPipeline}gridPipeline(){if(this.gridComputePipeline)return this.gridComputePipeline;let e=this.device.createShaderModule({label:"relief-grid",code:nk});return this.gridComputePipeline=this.device.createComputePipeline({label:"relief-grid",layout:"auto",compute:{module:e,entryPoint:"cs_grid"}}),this.gridComputePipeline}patchIndices(){if(this.patchIndexBuffer)return this.patchIndexBuffer;let e=wt+1,s=new Uint16Array(wt*wt*6),r=0;for(let a=0;a<wt;a+=1)for(let n=0;n<wt;n+=1){let i=a*e+n;s.set([i,i+1,i+e,i+e,i+1,i+e+1],r),r+=6}return this.patchIndexBuffer=this.device.createBuffer({label:"relief-patch-indices",size:s.byteLength,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST}),this.device.queue.writeBuffer(this.patchIndexBuffer,0,s),this.patchIndexBuffer}computeGrid(){let[e,s]=this.grid;this.points=this.device.createBuffer({label:"relief-points",size:e*s*16,usage:GPUBufferUsage.STORAGE}),this.writeUniform(new Float32Array(16));let r=this.gridPipeline(),a=this.device.createBindGroup({layout:r.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:this.uniform}},{binding:1,resource:this.field.createView()},{binding:2,resource:{buffer:this.points}}]}),n=this.device.createCommandEncoder(),i=n.beginComputePass({label:"relief-grid"});i.setPipeline(r),i.setBindGroup(0,a),i.dispatchWorkgroups(Math.ceil(e/8),Math.ceil(s/8)),i.end(),this.device.queue.submit([n.finish()])}netPipeline(){if(this.netMaskPipeline)return this.netMaskPipeline;let e=this.device.createShaderModule({label:"relief-net-mask",code:ak});return this.netMaskPipeline=this.device.createRenderPipeline({label:"relief-net-mask",layout:"auto",vertex:{module:e,entryPoint:"vs_full"},fragment:{module:e,entryPoint:"fs_net",targets:[{format:"r8unorm"}]},primitive:{topology:"triangle-list"}}),this.netMaskPipeline}build(e,{range:s,netId:r=0,heightShare:a=ek}={}){let n=this.maskKey,i=this.mask&&n?.slices===this.analytic.slices&&n.nets===this.analytic.netsBuffer&&n.layer===e?.layerId&&n.net===r,o=i?this.mask:null;i&&(this.mask=null),this.release();let c=e?.field;if(!c)return o?.destroy(),!1;let l=this.boundsOf(e),[d,f]=rk(l);if(o)this.mask=o;else{let m=this.renderMask(e.layerId,l,d,f);this.mask=this.filterMask(m,d,f,r),m.destroy(),this.maskKey={slices:this.analytic.slices,nets:this.analytic.netsBuffer,layer:e.layerId,net:r}}let p=tk(c.values,c.width,c.height),y=Float32Array.from(p,m=>Number.isFinite(m)?m:3e38);this.field=this.device.createTexture({label:"relief-field",size:[c.width,c.height],format:"r32float",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST}),this.device.queue.writeTexture({texture:this.field},y,{bytesPerRow:c.width*4},[c.width,c.height]);let[g,u]=Array.isArray(c.pitchMm)?c.pitchMm:[c.pitchMm,c.pitchMm],b=Math.max(l[2]-l[0],l[3]-l[1])/1e3,h=[Math.min(vp,Math.max(2,Math.ceil((l[2]-l[0])/g*yp)+1)),Math.min(vp,Math.max(2,Math.ceil((l[3]-l[1])/u*yp)+1))];return this.layer=e.layerId,this.sliceKey=e.key,this.boundsMm=l,this.base=e.z,this.height=b*a,this.grid=h,this.vertexCount=(h[0]-1)*(h[1]-1)*6,this.params={field:c,pitch:[g,u],range:s||[0,1]},this.computeGrid(),this.patches=Math.ceil((h[0]-1)/wt)*Math.ceil((h[1]-1)/wt),this.bindGroup=this.device.createBindGroup({layout:this.pipeline().getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:this.uniform}},{binding:1,resource:this.field.createView()},{binding:2,resource:this.mask.createView()},{binding:3,resource:this.sampler},{binding:4,resource:{buffer:this.analytic.palette}},{binding:5,resource:{buffer:this.points}}]}),this.renderer.invalidate?.(),!0}boundsOf(e){let s=this.analytic.slices.filter(n=>n.layerId===e.layerId&&(n.role===void 0||n.role==="copper")),r=(s.length?s:[e]).map(n=>n.bounds),a=.05;return[Math.min(...r.map(n=>n[0]))-a,Math.min(...r.map(n=>n[1]))-a,Math.max(...r.map(n=>n[2]))+a,Math.max(...r.map(n=>n[3]))+a]}renderMask(e,s,r,a){let{analytic:n,renderer:i,device:o}=this,c=n.extent,l=(c?.[0][2]??-.01)-.001,d=(c?.[1][2]??.01)+.001,f=sk(s,l,d),p=o.createTexture({label:"relief-pick",size:[r,a],format:"rg32uint",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),y=o.createTexture({label:"relief-pick-depth",size:[r,a],format:i.depthFormat,usage:GPUTextureUsage.RENDER_ATTACHMENT}),g={view:y.createView(),depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard"};i.stencil&&Object.assign(g,{stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"});let u=o.createCommandEncoder(),b=u.beginRenderPass({colorAttachments:[{view:p.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:g}),h=i.innerCopperMode;i.innerCopperMode="all";try{i.writeGlobals(f,0,0,0,0),i.stencil&&b.setStencilReference(1),n.encodeInto(b,null,new Set([e]),!0,{matrix:f,showBoard:!1})}finally{i.innerCopperMode=h}return b.end(),o.queue.submit([u.finish()]),y.destroy(),p}filterMask(e,s,r,a){let{device:n}=this,i=n.createTexture({label:"relief-mask",size:[s,r],format:"r8unorm",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),o=n.createBuffer({label:"relief-net",size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});n.queue.writeBuffer(o,0,new Uint32Array([a>>>0,0,0,0]));let c=this.netPipeline(),l=n.createBindGroup({layout:c.getBindGroupLayout(0),entries:[{binding:0,resource:e.createView()},{binding:1,resource:{buffer:this.analytic.netsBuffer}},{binding:2,resource:{buffer:o}}]}),d=n.createCommandEncoder(),f=d.beginRenderPass({colorAttachments:[{view:i.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}]});return f.setPipeline(c),f.setBindGroup(0,l),f.draw(3),f.end(),n.queue.submit([d.finish()]),o.destroy(),i}encode(e,s){return this.ready?(this.writeUniform(s),e.setPipeline(this.pipeline()),e.setBindGroup(0,this.bindGroup),e.setIndexBuffer(this.patchIndices(),"uint16"),e.drawIndexed(wt*wt*6,this.patches),1):0}writeUniform(e){let s=new Float32Array(this.scratch),r=new Uint32Array(this.scratch);s.set(e,0),s.set(this.boundsMm,16),s.set(this.params.field.originMm,20),s.set(this.params.pitch,22),r[24]=this.params.field.width,r[25]=this.params.field.height,r[26]=this.grid[0],r[27]=this.grid[1],s.set(this.params.range,28),s[30]=this.base,s[31]=this.height,s.set([.35,.45,.82,0],32),this.device.queue.writeBuffer(this.uniform,0,this.scratch)}worldBounds(){if(!this.ready)return null;let[e,s,r,a]=this.boundsMm;return[e/1e3,-a/1e3,this.base,r/1e3,-s/1e3,this.base+this.height]}release(){this.mask?.destroy(),this.field?.destroy(),this.points?.destroy(),this.points=null,this.mask=null,this.field=null,this.bindGroup=null,this.vertexCount=0,this.layer=null}destroy(){this.release(),this.uniform.destroy(),this.patchIndexBuffer?.destroy()}};var ok="PRSMSH01",ck="prism.sim.mesh-pack",lk=Object.freeze({size:"descending",min_angle:"ascending",cut_fraction:"ascending",slaved:"descending",pieces:"descending",indicator:"descending"});function Mp(t){let e=t instanceof Uint8Array?t:new Uint8Array(t);if(e.length<8)return!1;for(let s=0;s<8;s+=1)if(e[s]!==ok.charCodeAt(s))return!1;return!0}async function dk(t){let e=t instanceof Uint8Array?t:new Uint8Array(t);if(Mp(e))return e.buffer.slice(e.byteOffset,e.byteOffset+e.byteLength);let s=new Blob([e]).stream().pipeThrough(new DecompressionStream("deflate"));return new Response(s).arrayBuffer()}function uk(t){let e=new Uint8Array(t);if(!Mp(e))throw new Error(`not a mesh pack (${JSON.stringify(new TextDecoder().decode(e.subarray(0,8)))})`);let s=new DataView(t).getUint32(8,!0),r=JSON.parse(new TextDecoder().decode(e.subarray(12,12+s)));if(r.schema!==ck)throw new Error(`unexpected schema ${r.schema}`);if(r.version!=="a0")throw new Error(`unsupported mesh pack version ${r.version}`);let a=Math.ceil((12+s)/8)*8,n=(x,A,S,T)=>{let N=Number(A?.offset);if(!Number.isInteger(N)||N<0||N%8)throw new Error(`${T}: offset ${A?.offset} is not 8-aligned`);let _=a+N+S*x.BYTES_PER_ELEMENT;if(_>t.byteLength)throw new Error(`${T}: runs past the data (${_} > ${t.byteLength})`);return new x(t,a+N,S)},i=Jr(r.nodes,"nodes"),o=r.triangles||!r.quads?Jr(r.triangles,"triangles"):0,c=r.quads?Jr(r.quads,"quads"):0,l=o+c,d=n(Int32Array,r.nodes,i*2,"nodes"),f=r.triangles?n(Uint32Array,r.triangles,o*3,"triangles"):new Uint32Array(0);ri(f,i,"triangles");let p=c?n(Uint32Array,r.quads,c*4,"quads"):new Uint32Array(0);ri(p,i,"quads");let y=(x,A)=>{if((x.dtype||"f32")!=="f32")throw new Error(`${A} ${x.name}: dtype ${x.dtype} is not f32`);return{name:String(x.name),unit:x.unit??"",values:n(Float32Array,x,l,`${A} ${x.name}`)}},g=(x,A)=>{let S=Jr(x.piece_vertices,`${A} piece_vertices`),T=Jr(x.piece_triangles,`${A} piece_triangles`),N={sliceKey:String(x.slice_key),netKey:x.net_key==null?"":String(x.net_key),vertices:n(Int32Array,x.piece_vertices,S*2,`${A} piece_vertices`),triangles:n(Uint32Array,x.piece_triangles,T*3,`${A} piece_triangles`),element:n(Uint32Array,x.piece_element,T,`${A} piece_element`),piece:x.piece_id?n(Uint32Array,x.piece_id,T,`${A} piece_id`):null,pieceCount:T,vertexCount:S};return ri(N.triangles,S,`${A} piece_triangles`),ri(N.element,l,`${A} piece_element`),Number.isFinite(Number(x.exact_area_nm2))&&(N.exactAreaNm2=Number(x.exact_area_nm2)),N.fields=(x.element_fields||[]).map(_=>y(_,`${A} element field`)),N.elementBase=0,N},u=(r.layers||[]).map((x,A)=>g(x,`layers[${A}] (${x.slice_key}, ${x.net_key})`)),b=r.domain?g({slice_key:"",net_key:"",...r.domain},"domain"):null,h=(r.element_fields||[]).map(x=>y(x,"element field")),m=new Uint32Array(l+1);for(let x=0;x<l;x+=1)m[x+1]=m[x]+(x<o?3:4);let v=new Uint32Array(f.length+p.length);v.set(f,0),v.set(p,f.length);let w=[...new Set(u.map(x=>x.sliceKey))];return{header:r,buffer:t,dataStart:a,nodes:d,triangles:f,quads:p,corners:v,cornerStart:m,nodeCount:i,triangleCount:o,quadCount:c,elementCount:l,group:r.group==null?null:String(r.group),edgeRanges:w.map(x=>({sliceKey:x,first:0,count:l})),layers:u,domain:b,fields:h,markers:(r.markers||[]).map(x=>({kind:String(x.kind??"marker"),id:x.id,x:Number(x.x)||0,y:Number(x.y)||0,radius:Number(x.radius)||0,sliceKeys:(x.slice_keys||[]).map(String),netKey:x.net_key==null?"":String(x.net_key)}))}}function Jr(t,e){let s=Number(t?.count);if(!Number.isInteger(s)||s<0)throw new Error(`${e}: count ${t?.count} is not a whole number`);return s}function ri(t,e,s){for(let r=0;r<t.length;r+=1)if(t[r]>=e)throw new Error(`${s}: index ${t[r]} at ${r} is out of range (${e})`)}async function kp(t){return uk(await dk(t))}function xp(t){let e=1/0,s=-1/0;for(let r=0;r<t.length;r+=1){let a=t[r];a<e&&(e=a),a>s&&(s=a)}return e<=s?[e,s]:null}function fk(t){if(Number.isFinite(t.exactAreaNm2))return t.exactAreaNm2*1e-12;let{vertices:e,triangles:s}=t,r=0;for(let a=0;a+2<s.length;a+=3){let n=2*s[a],i=2*s[a+1],o=2*s[a+2];r+=Math.abs((e[i]-e[n])*(e[o+1]-e[n+1])-(e[o]-e[n])*(e[i+1]-e[n+1]))}return r*5e-13}function Sp(t,e){let{header:s}=t;return{key:e,label:s.label??"",run:s.run??null,pass:s.pass??null,kind:s.kind??null,bundleSha256:s.bundle_sha256??null,producer:s.producer??null,nodes:t.nodeCount,elements:t.elementCount,pieceTriangles:t.layers.reduce((r,a)=>r+a.pieceCount,0),layers:t.layers.map(r=>({sliceKey:r.sliceKey,netKey:r.netKey,pieceTriangles:r.pieceCount,areaMm2:fk(r),fields:(r.fields||[]).map(a=>a.name)})),group:t.group??null,quads:t.quadCount||0,domain:!!t.domain,fields:Qr(t),markers:t.markers.length,summary:s.summary??null}}function Hs(t,e){return t.fields.find(s=>s.name===e)||null}function Ep(t,e,{count:s=20,order:r=null}={}){let a=Hs(t,e),n=(r||lk[e]||"descending")==="ascending",i=a?[{values:a.values,base:0,layer:null}]:gk(t,e).map(({layer:c,field:l})=>({values:l.values,base:c.elementBase||0,layer:t.layers.indexOf(c)}));if(!i.length)throw new Error(`the mesh pack has no element field ${e}`);let o=[];for(let c of i)for(let l=0;l<c.values.length;l+=1)Number.isFinite(c.values[l])&&o.push({index:c.base+l,value:c.values[l],...c.layer==null?{}:{layer:c.layer}});return o.sort(n?(c,l)=>c.value-l.value||c.index-l.index:(c,l)=>l.value-c.value||c.index-l.index),o.slice(0,Math.max(0,s))}function Ap(t,e){return t?Number.isFinite(e)?t.hide==="above"?e<=t.value:e>=t.value:!1:!0}function Tp(t,e){return Array.from(t.corners.subarray(t.cornerStart[e],t.cornerStart[e+1]))}function hk(t,e){return Tp(t,e).map(s=>[t.nodes[s*2],t.nodes[s*2+1]])}function Cc(t,e){if(!(e>=0&&e<t.elementCount))return null;let s=hk(t,e),r={};for(let l of t.fields){let d=l.values[e];r[l.name]=Number.isFinite(d)?d:null}let a=[];for(let l of t.layers){let d=e-(l.elementBase||0);if(!l.fields?.length||d<0||d>=l.fields[0].values.length)continue;let f=Object.fromEntries(l.fields.map(p=>[p.name,Number.isFinite(p.values[d])?p.values[d]:null]));Object.values(f).some(p=>p!==null)&&a.push({sliceKey:l.sliceKey,netKey:l.netKey,fields:f})}let n=s.map(l=>l[0]),i=s.map(l=>l[1]),o=l=>l.reduce((d,f)=>d+f,0)/l.length/1e6,c=t.sources?.find(l=>e>=l.elementBase&&e<l.elementBase+l.elementCount);return{index:e,...c?{source:c.key,sourceIndex:e-c.elementBase}:{},nodes:Tp(t,e),cornersMm:s.map(([l,d])=>[l/1e6,d/1e6]),centroidMm:[o(n),o(i)],boundsMm:[Math.min(...n)/1e6,Math.min(...i)/1e6,Math.max(...n)/1e6,Math.max(...i)/1e6],fields:r,...a.length?{layers:a}:{},units:Object.fromEntries(Qr(t).map(l=>[l.name,l.unit]))}}function Nc(t,e,s,r,a,n){return(s-t)*(n-e)-(r-e)*(a-t)}function Ip(t,e,s,r,a,n,i,o){let c=Nc(t,e,s,r,i,o),l=Nc(s,r,a,n,i,o),d=Nc(a,n,t,e,i,o),f=c<0||l<0||d<0,p=c>0||l>0||d>0;return!(f&&p)}function pk(t,e,s,r){let a=1/0,n=1/0,i=-1/0,o=-1/0;for(let x=0;x<t.length;x+=2)t[x]<a&&(a=t[x]),t[x]>i&&(i=t[x]),t[x+1]<n&&(n=t[x+1]),t[x+1]>o&&(o=t[x+1]);if(!(a<=i)||!r)return{x0:0,y0:0,size:1,nx:0,ny:0,start:new Uint32Array(1),cells:new Uint32Array(0)};let c=Math.max(1,i-a),l=Math.max(1,o-n),d=Math.max(1,Math.sqrt(c*l*2/r)),f=Math.min(4096,Math.max(1,Math.ceil(c/d))),p=Math.min(4096,Math.max(1,Math.ceil(l/d))),y=c/f,g=l/p,u=new Int32Array(r*4),b=new Uint32Array(f*p+1),h=(x,A,S,T)=>Math.min(T-1,Math.max(0,Math.floor((x-A)/S)));for(let x=0;x<r;x+=1){let A=1/0,S=1/0,T=-1/0,N=-1/0;for(let O=s[x];O<s[x+1];O+=1){let P=t[e[O]*2],F=t[e[O]*2+1];P<A&&(A=P),P>T&&(T=P),F<S&&(S=F),F>N&&(N=F)}let _=h(A,a,y,f),I=h(T,a,y,f),C=h(S,n,g,p),R=h(N,n,g,p);u.set([_,I,C,R],x*4);for(let O=C;O<=R;O+=1)for(let P=_;P<=I;P+=1)b[O*f+P+1]+=1}for(let x=1;x<b.length;x+=1)b[x]+=b[x-1];let m=b.slice(),v=b.slice(0,f*p),w=new Uint32Array(m[f*p]);for(let x=0;x<r;x+=1){let[A,S,T,N]=u.subarray(x*4,x*4+4);for(let _=T;_<=N;_+=1)for(let I=A;I<=S;I+=1)w[v[_*f+I]++]=x}return{x0:a,y0:n,sx:y,sy:g,nx:f,ny:p,start:m,cells:w}}function _p(t,e,s,r=null){t.grid??=pk(t.nodes,t.corners,t.cornerStart,t.elementCount);let{grid:a,nodes:n,corners:i,cornerStart:o}=t;if(!a.nx)return-1;let c=(e-a.x0)/a.sx,l=(s-a.y0)/a.sy;if(!(c>=0&&l>=0&&c<=a.nx&&l<=a.ny))return-1;let d=Math.min(a.ny-1,Math.floor(l))*a.nx+Math.min(a.nx-1,Math.floor(c));for(let f=a.start[d];f<a.start[d+1];f+=1){let p=a.cells[f],y=o[p],g=i[y]*2;for(let u=y+1;u+1<o[p+1];u+=1){let b=i[u]*2,h=i[u+1]*2;if(Ip(n[g],n[g+1],n[b],n[b+1],n[h],n[h+1],e,s)&&(!r||r(p)))return p}}return-1}function bk(t,e){if(t.byElement)return t.byElement;let s=new Uint32Array(e+1);for(let n=0;n<t.pieceCount;n+=1)s[t.element[n]+1]+=1;for(let n=1;n<s.length;n+=1)s[n]+=s[n-1];let r=s.slice(0,e),a=new Uint32Array(t.pieceCount);for(let n=0;n<t.pieceCount;n+=1)a[r[t.element[n]]++]=n;return t.byElement={start:s,items:a},t.byElement}function Rp(t,e,s,r,a){let{start:n,items:i}=bk(e,t.elementCount),o=e.vertices;for(let c=n[s];c<n[s+1];c+=1){let l=i[c],d=e.triangles[l*3]*2,f=e.triangles[l*3+1]*2,p=e.triangles[l*3+2]*2;if(Ip(o[d],o[d+1],o[f],o[f+1],o[p],o[p+1],r,a))return{triangle:l,piece:e.piece?e.piece[l]:0}}return null}function Np(t){let e=[];for(let s of[...t.layers.map(r=>r.sliceKey),...t.markers.flatMap(r=>r.sliceKeys)])e.includes(s)||e.push(s);return e}function Cp(t){return[...new Set(t.layers.map(e=>e.netKey))]}function Bp(t){if(t.length===1)return t[0].pack;let e=t.reduce((h,{pack:m})=>h+m.nodeCount,0),s=t.reduce((h,{pack:m})=>h+m.elementCount,0),r=t.reduce((h,{pack:m})=>h+m.corners.length,0),a=new Int32Array(e*2),n=new Uint32Array(r),i=new Uint32Array(s+1),o=[];for(let{pack:h}of t)for(let m of h.fields)o.some(v=>v.name===m.name)||o.push({name:m.name,unit:m.unit});let c=o.map(({name:h,unit:m})=>({name:h,unit:m,values:new Float32Array(s).fill(NaN)})),l=[],d=[],f=[],p=[],y=0,g=0,u=0;for(let{key:h,pack:m}of t){a.set(m.nodes,y*2);for(let v=0;v<m.corners.length;v+=1)n[u+v]=m.corners[v]+y;for(let v=0;v<m.elementCount;v+=1)i[g+v+1]=u+m.cornerStart[v+1];for(let v of m.fields)c.find(w=>w.name===v.name).values.set(v.values,g);for(let v of m.layers){let w=new Uint32Array(v.element.length);for(let x=0;x<w.length;x+=1)w[x]=v.element[x]+g;l.push({...v,element:w,elementBase:g+v.elementBase,byElement:void 0,source:h})}d.push(...m.markers);for(let v of m.edgeRanges)f.push({...v,first:v.first+g});p.push({key:h,elementBase:g,elementCount:m.elementCount}),y+=m.nodeCount,g+=m.elementCount,u+=m.corners.length}let b=t[0].pack;return{header:{...b.header,label:b.header.group?`group ${b.header.group}`:b.header.label},nodes:a,corners:n,cornerStart:i,nodeCount:e,elementCount:s,group:b.group,edgeRanges:f,layers:l,domain:null,fields:c,markers:d,sources:p}}function gk(t,e){return t.layers.map(s=>({layer:s,field:s.fields?.find(r=>r.name===e)||null})).filter(s=>s.field)}function Qr(t){let e=t.fields.map(s=>({name:s.name,unit:s.unit,scope:"element",range:xp(s.values)}));for(let s of t.layers)for(let r of s.fields||[]){let a=e.find(i=>i.name===r.name),n=xp(r.values);a?a.scope==="layer"&&n&&(a.range=a.range?[Math.min(a.range[0],n[0]),Math.max(a.range[1],n[1])]:n):e.push({name:r.name,unit:r.unit,scope:"layer",range:n})}return e}var mk=2e-6,yk=3e-6,Op=3e38,ai=4294967295,Pp=192,Oc=ct,Bc=48,vk=Object.freeze({edges:"copper",pieces:"layers",markers:!0,edgeWidth:1.25,edgeFadePx:3,edgeColor:"#14181d",edgeOpacity:.85,copperEdgeColor:"#7a3e0c",highlight:"#ff3b30",colorBy:null,colormap:Ss.fieldColormap,range:null,threshold:null});function qs(t){let e=String(t).replace(/^#/,"");if(!/^[0-9a-fA-F]{6}$/.test(e))throw new TypeError(`colour ${t} is not #rrggbb`);return[0,2,4].map(s=>Number.parseInt(e.slice(s,s+2),16)/255)}function Fp(t={},e=vk,s=null){let r={...e,...t||{}};if(Rr(r.colormap),qs(r.edgeColor),qs(r.highlight),qs(r.copperEdgeColor),r.edges===!0&&(r.edges="copper"),r.edges===!1&&(r.edges="off"),!["off","copper","all"].includes(r.edges))throw new TypeError(`edges must be off, copper or all, not ${r.edges}`);if(!["layers","domain","none"].includes(r.pieces))throw new TypeError(`pieces must be layers, domain or none, not ${r.pieces}`);for(let a of["edgeWidth","edgeFadePx"]){if(!(Number(r[a])>=0&&Number(r[a])<=32))throw new RangeError(`${a} must be in [0, 32]`);r[a]=Number(r[a])}if(r.edgeOpacity=Math.min(1,Math.max(0,Number(r.edgeOpacity))),r.range!=null&&!(Array.isArray(r.range)&&r.range.length===2&&r.range.every(Number.isFinite)))throw new TypeError("range is [min, max] or null");if(r.threshold!=null){let{value:a,hide:n="below",field:i=null}=r.threshold;if(!Number.isFinite(Number(a)))throw new TypeError("threshold.value must be a number");if(n!=="below"&&n!=="above")throw new TypeError("threshold.hide is below or above");r.threshold={value:Number(a),hide:n,field:i??null}}if(s){for(let a of[r.colorBy,r.threshold&&(r.threshold.field??r.colorBy)])if(a&&!Qr(s).some(n=>n.name===a))throw new Error(`the mesh pack has no element field ${a}`);if(r.threshold&&!(r.threshold.field??r.colorBy))throw new Error("a threshold needs a field (threshold.field or colorBy)")}return r}function wk(t){let e=Xi[t%Xi.length],s=[.86,.87,.88];return e.map((r,a)=>r*.3+s[a]*.7)}function xk(t,e){let s=new Map;for(let r of t){let a=(e||[]).filter(d=>d.key===r&&(d.role===void 0||d.role==="copper"));if(!a.length)continue;let n=a[0],i=!!n.bottom,o=i?-1:1,c=i?n.zBottom??Math.min(...a.map(d=>d.z)):n.zTop??Math.max(...a.map(d=>d.z)),l=0;if(n.outer)for(let d of e)(d.role==="mask"||d.role==="paste"||d.role==="silk")&&!!d.faceDown===i&&(l=Math.max(l,o*(d.z-c)));s.set(r,{layerId:Number(n.layerId),face:c,sign:o,coat:l})}return s}var Mk=`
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

const PALETTE = ${Oc}u;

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
`,kk={color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}},ni=class{constructor(e){this.renderer=e,this.device=e.device,this.pack=null,this.style=Fp(),this.selected=-1,this.viewScratch=new ArrayBuffer(Pp),this.view=this.device.createBuffer({label:"mesh-view",size:Pp,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.empty=this.storage(new Float32Array([Op,0,0,0]),"mesh-empty"),this.buffers=[],this.values=null,this.paletteData=Us(this.style.colormap,ct)}get shown(){return!!this.pack}storage(e,s){let r=this.device.createBuffer({label:s,size:Math.max(16,Math.ceil(e.byteLength/4)*4),usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});return e.byteLength&&this.device.queue.writeBuffer(r,0,e.buffer,e.byteOffset,e.byteLength),r}pipelines(){if(this.compiled)return this.compiled;let{device:e,renderer:s}=this,r=Array.from({length:8},(o,c)=>({binding:c,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:c===0?"uniform":"read-only-storage"}}));this.layout=e.createBindGroupLayout({label:"mesh",entries:r});let a=e.createPipelineLayout({bindGroupLayouts:[this.layout]}),n=e.createShaderModule({label:"mesh",code:Mk}),i=(o,c,l,{blend:d=!1,depthWrite:f=!1}={})=>e.createRenderPipeline({label:`mesh-${o}`,layout:a,vertex:{module:n,entryPoint:c},fragment:{module:n,entryPoint:l,targets:[{format:s.format,...d?{blend:kk}:{}}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:s.depthFormat,depthWriteEnabled:f,depthCompare:"greater-equal"},multisample:{count:s.sampleCount||1}});return this.compiled={pieces:i("pieces","vs_piece","fs_piece",{blend:!0,depthWrite:!0}),elements:i("elements","vs_element","fs_element",{blend:!0}),markers:i("markers","vs_marker","fs_marker",{blend:!0})},this.compiled}setPack(e){if(e===this.pack)return;if(this.release(),this.pack=e||null,this.selected=-1,!e){this.renderer.invalidate?.();return}this.slices=Np(e);let s=Cp(e),r=u=>(this.buffers.push(u),u);this.nodes=r(this.storage(e.nodes,"mesh-nodes"));let a=new Uint32Array(e.cornerStart.length+e.corners.length+e.nodes.length);a.set(e.cornerStart,0),a.set(e.corners,e.cornerStart.length),a.set(new Uint32Array(e.nodes.buffer,e.nodes.byteOffset,e.nodes.length),e.cornerStart.length+e.corners.length),this.elementBases={corners:e.cornerStart.length,nodes:e.cornerStart.length+e.corners.length},this.elementData=r(this.storage(a,"mesh-element-data"));let n=Sk(e);this.outlineStart=n.start,this.outlineCorners=r(this.storage(n.corners,"mesh-outline-corners")),this.outlineOwners=r(this.storage(n.owners,"mesh-outline-owners")),this.edgeRanges=e.edgeRanges.map(u=>({slot:this.slices.indexOf(u.sliceKey),first:n.start[u.first]*3,count:(n.start[u.first+u.count]-n.start[u.first])*3}));let i=e.layers.map(u=>({...u,tint:wk(s.indexOf(u.netKey))}));if(e.domain)for(let u of this.slices)i.push({...e.domain,sliceKey:u,tint:[.78,.79,.8],domain:!0});let o=i.reduce((u,b)=>u+b.vertices.length,0),c=i.reduce((u,b)=>u+b.triangles.length,0),l=new Int32Array(o),d=new Uint32Array(c),f=new Uint32Array(c/3);this.layers=[];let p=0,y=0;for(let u of i){l.set(u.vertices,p);let b=p/2;for(let m=0;m<u.triangles.length;m+=1)d[y+m]=u.triangles[m]+b;let h=Ek(u,e);for(let m=0;m<u.element.length;m+=1)f[y/3+m]=(u.element[m]|h[m]<<29)>>>0;this.layers.push({sliceKey:u.sliceKey,tint:u.tint,domain:!!u.domain,fields:u.domain?[]:u.fields||[],elementBase:u.elementBase||0,first:y,count:u.triangles.length}),p+=u.vertices.length,y+=u.triangles.length}this.pieceVertices=r(this.storage(l,"mesh-piece-vertices")),this.pieceTriangles=r(this.storage(d,"mesh-piece-triangles")),this.pieceOwners=r(this.storage(f,"mesh-piece-owners"));let g=[];for(let u of e.markers)for(let b of u.sliceKeys)g.push(u.x*1e-9,-u.y*1e-9,u.radius*1e-9,this.slices.indexOf(b));this.ringCount=g.length/4,this.rings=r(this.storage(Float32Array.from(g),"mesh-markers")),this.placeCount=this.slices.length+this.layers.length,this.placeData=new Float32Array(this.placeCount*(Bc/4)),this.placeWords=new Uint32Array(this.placeData.buffer),this.table=r(this.device.createBuffer({label:"mesh-table",size:Oc*16+Math.max(Bc,this.placeData.byteLength),usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})),this.writePalette(),this.placements=null,this.placementsFor=null,this.bindGroups=null,this.applyStyle()}setStyle(e){let s=Fp(e,this.style,this.pack),r=s.colormap!==this.style.colormap;return this.style=s,r&&this.writePalette(),this.applyStyle(),this.style}setSelection(e){this.selected=Number.isInteger(e)&&e>=0?e:-1,this.renderer.invalidate?.()}writePalette(){this.paletteData=Us(this.style.colormap,ct),this.table&&this.device.queue.writeBuffer(this.table,0,this.paletteData),this.renderer.invalidate?.()}valuesBuffer(){let{pack:e}=this;if(!this.style.colorBy&&!this.style.threshold)return this.values?.buffer||this.empty;if(this.values)return this.values.buffer;let s=[...e.fields.map(o=>({field:o,layer:null})),...this.layers.flatMap(o=>o.fields.map(c=>({field:c,layer:o})))],r=s.reduce((o,{field:c})=>o+c.values.length,0),a=new Float32Array(r+4).fill(Op),n=new Map,i=0;for(let{field:o,layer:c}of s){for(let l=0;l<o.values.length;l+=1)Number.isFinite(o.values[l])&&(a[i+l]=o.values[l]);n.set(c?`${this.layers.indexOf(c)}:${o.name}`:o.name,i),i+=o.values.length}return this.values={buffer:this.storage(a,"mesh-values"),bases:n,vertexBase:r},this.values.buffer}fieldBase(e){return(e&&this.values?.bases.get(e))??this.values?.vertexBase??0}layerBase(e,s){return(s?this.values?.bases.get(`${e}:${s}`):void 0)??ai}scopeOf(e){return!e||!this.pack?null:Hs(this.pack,e)?"element":"layer"}colorRange(){let{colorBy:e,range:s}=this.style;return!e||!this.pack?[0,1]:s||Qr(this.pack).find(r=>r.name===e)?.range||[0,1]}thresholdField(){let{threshold:e,colorBy:s}=this.style;return e?e.field??s:null}applyStyle(){if(!this.pack)return;this.pipelines();let e=this.valuesBuffer();if(this.bindGroups?.values===e){this.renderer.invalidate?.();return}let s=(r,a,n)=>this.device.createBindGroup({layout:this.layout,entries:[this.view,this.table,e,r,a,n,this.rings,this.elementData].map((i,o)=>({binding:o,resource:{buffer:i}}))});this.bindGroups={elements:s(this.nodes,this.outlineCorners,this.outlineOwners),pieces:s(this.pieceVertices,this.pieceTriangles,this.pieceOwners),values:e},this.renderer.invalidate?.()}slicePlacements(){let e=this.renderer.analytic?.slices||null;return this.placementsFor!==e&&(this.placements=xk(this.slices,e),this.placementsFor=e),this.placements}unmatchedSlices(){if(!this.pack)return[];let e=this.slicePlacements();return this.slices.filter(s=>!e.has(s))}sliceZ(e,s,r=!0){let a=this.slicePlacements().get(e);if(!a)return null;let n=s?.[a.layerId]||0;return a.face+n+a.sign*(a.coat+(r?yk:mk))}sliceShown(e,s){let r=this.slicePlacements().get(e);return!!r&&(!s||s.has(r.layerId))}encode(e,s,r,a){if(!this.pack||!this.bindGroups)return{draws:0,triangles:0};let n=this.pipelines(),{style:i}=this,o=this.placeData,c=this.placeWords,l=Bc/4,d=new Set,f=(A,S,T,N,_,I)=>{let C=A*l;o.set([S??0,T??0,N?1:0,0],C),o.set(_,C+4),c.set(I,C+8)};this.slices.forEach((A,S)=>{let T=this.sliceShown(A,a);f(S,this.sliceZ(A,r,!1),this.sliceZ(A,r,!0),T,[0,0,0,0],[ai,ai,0,0]),T&&d.add(S)});let p=this.scopeOf(i.colorBy)==="layer"?i.colorBy:null,y=this.scopeOf(this.thresholdField())==="layer"?this.thresholdField():null,g=[],u=i.pieces==="none"?"layers":i.pieces,b=i.pieces!=="none",h=b||i.edges!=="off";this.layers.forEach((A,S)=>{let T=this.slices.length+S,N=h&&u===(A.domain?"domain":"layers")&&this.sliceShown(A.sliceKey,a);f(T,this.sliceZ(A.sliceKey,r,!1),0,N,[...A.tint,1],[this.layerBase(S,p),this.layerBase(S,y),A.elementBase,b?1:0]),N&&A.count&&g.push({slot:T,layer:A})}),this.device.queue.writeBuffer(this.table,Oc*16,o),this.writeView(s,{colorLayer:p,limitLayer:y});let m=0,v=0;if(g.length){e.setPipeline(n.pieces),e.setBindGroup(0,this.bindGroups.pieces);for(let{slot:A,layer:S}of g)e.draw(S.count,1,S.first,A),m+=1,v+=S.count/3}let w=i.edges==="all"?this.edgeRanges.filter(A=>d.has(A.slot)&&A.count):[],x=this.selected;if(i.edges!=="all"&&x>=0&&x<this.pack.elementCount){let A=this.outlineStart[x]*3,S=(this.outlineStart[x+1]-this.outlineStart[x])*3;w=this.pack.edgeRanges.filter(N=>x>=N.first&&x<N.first+N.count).map(N=>({slot:this.slices.indexOf(N.sliceKey),first:A,count:S})).filter(N=>d.has(N.slot))}if(w.length){e.setPipeline(n.elements),e.setBindGroup(0,this.bindGroups.elements);for(let A of w)e.draw(A.count,1,A.first,A.slot),m+=1,v+=A.count/3}return i.markers&&this.ringCount&&d.size&&(e.setPipeline(n.markers),e.setBindGroup(0,this.bindGroups.elements),e.draw(6,this.ringCount),m+=1,v+=this.ringCount*2),{draws:m,triangles:v}}writeView(e,{colorLayer:s=null,limitLayer:r=null}={}){let a=new Float32Array(this.viewScratch),n=new Uint32Array(this.viewScratch),{style:i}=this;a.fill(0),a.set(e,0),a.set([this.renderer.canvas?.width||1,this.renderer.canvas?.height||1],16),a[18]=i.edgeWidth,a[19]=i.edgeFadePx,a.set([...qs(i.edgeColor),i.edgeOpacity],20),a.set([...qs(i.highlight),1],24),a.set(this.colorRange(),28),a[30]=i.threshold?.value??0,n[31]=this.selected>=0?this.selected:ai,n[32]=i.colorBy?s?3:1:0,n[33]=i.threshold?i.threshold.hide==="above"?2:1:0,n[34]=this.fieldBase(s?null:i.colorBy),n[35]=this.fieldBase(r?null:this.thresholdField()),n[36]=this.values?.vertexBase??0,n[37]=r?1:0,n[38]={off:0,copper:1,all:2}[i.edges],n[39]=this.elementBases?.corners??0,a.set([...qs(i.copperEdgeColor),.95],40),n[44]=this.elementBases?.nodes??0,this.device.queue.writeBuffer(this.view,0,this.viewScratch)}gpuMemoryBytes(){if(!this.pack)return 0;let e=this.view.size+(this.values?.buffer.size||0);for(let s of this.buffers)e+=s.size;return e}release(){for(let e of this.buffers)e.destroy();this.values?.buffer.destroy(),this.values=null,this.buffers=[],this.table=null,this.bindGroups=null,this.pack=null}destroy(){this.release(),this.view.destroy(),this.empty.destroy()}};function Sk(t){let{corners:e,cornerStart:s,elementCount:r}=t,a=new Uint32Array(r+1);for(let c=0;c<r;c+=1)a[c+1]=a[c]+(s[c+1]-s[c]-2);let n=a[r],i=new Uint32Array(n*3),o=new Uint32Array(n);for(let c=0;c<r;c+=1){let l=s[c],d=s[c+1]-l,f=a[c];if(d===3){i.set(e.subarray(l,l+3),f*3),o[f]=(c|7<<29)>>>0;continue}let[p,y,g,u]=e.subarray(l,l+4);i.set([p,y,g],f*3),o[f]=(c|5<<29)>>>0,f+=1,i.set([p,g,u],f*3),o[f]=(c|3<<29)>>>0}return{start:a,corners:i,owners:o}}function Ek(t,e){let{vertices:s,triangles:r,element:a}=t,n=r.length/3,i=new Int32Array(s.length/2),o=new Map;for(let p=0;p<i.length;p+=1){let y=`${s[p*2]},${s[p*2+1]}`,g=o.get(y);g===void 0&&o.set(y,g=o.size),i[p]=g}let c=o.size+1,l=(p,y)=>i[p]<i[y]?i[p]*c+i[y]:i[y]*c+i[p],d=new Map;for(let p=0;p<n;p+=1)for(let y=0;y<3;y+=1){let g=l(r[p*3+(y+1)%3],r[p*3+(y+2)%3]);d.set(g,(d.get(g)||0)+1)}let f=new Uint8Array(n);for(let p=0;p<n;p+=1){let y=a[p];for(let g=0;g<3;g+=1){let u=r[p*3+(g+1)%3],b=r[p*3+(g+2)%3];d.get(l(u,b))===1&&(Ak(e,y,s[u*2],s[u*2+1],s[b*2],s[b*2+1])||(f[p]|=1<<g))}}return f}function Ak(t,e,s,r,a,n){let i=t.cornerStart[e],o=t.cornerStart[e+1]-i;for(let c=0;c<o;c+=1){let l=t.corners[i+c]*2,d=t.corners[i+(c+1)%o]*2,[f,p,y,g]=[t.nodes[l],t.nodes[l+1],t.nodes[d],t.nodes[d+1]],u=Math.hypot(y-f,g-p)||1,b=(h,m)=>Math.abs((y-f)*(m-p)-(g-p)*(h-f))/u;if(b(s,r)<=2&&b(a,n)<=2)return!0}return!1}function Lp(t){let e=new Map,s=null,r={},a=-1,n=null,i=u=>{let b=e.get(u);return b?.group?[...e].filter(([,h])=>h.group===b.group).map(([h,m])=>({key:h,pack:m})):[{key:u,pack:b}]},o=()=>{let u=t.renderer();return u?(u.meshOverlay??=new ni(u),u.meshOverlay):null},c=()=>s?n:null,l=u=>{let b=e.get(u);if(!b)return null;let h=Sp(b,u),m=o(),v=b.group?i(u).map(A=>A.key):null,w=u===s||!!(s&&v?.includes(s)),x=w&&m?.pack?Object.fromEntries([...m.slicePlacements()].map(([A,S])=>[A,S.layerId])):null;return{...h,groupMembers:v,shown:w,sliceLayers:x,unmatchedSlices:u===s&&m?m.unmatchedSlices():null}},d=()=>{let u=o(),b=c();if(!u||!b)return[];let h=t.visibleLayers();return u.slices.filter(m=>u.sliceShown(m,h))},f=u=>{let b=o(),h=b?.style.threshold,m=b?.thresholdField();if(!h||!m||!Hs(u,m))return null;let v=Hs(u,m).values;return w=>Ap(h,v[w])},p=(u,b,h=null)=>{let m=Cc(u,b);return m?{pack:s,...m,...h?{sliceKey:h}:{}}:null},y=u=>{a=Number.isInteger(u)?u:-1,o()?.setSelection(a)},g=u=>{let b=o();if(s=u!=null&&e.has(String(u))?String(u):null,a=-1,n=s?Bp(i(s)):null,!b)return s?l(s):null;if(b.setPack(c()),s)try{b.setStyle(r)}catch{r={},b.setStyle({colorBy:null,threshold:null,range:null})}return s?l(s):null};return{async loadMeshPack(u,{key:b=null}={}){let h=await kp(u instanceof Uint8Array?u:new Uint8Array(u)),m=String(b??(h.header.label||`mesh ${e.size+1}`));e.set(m,h);let v=s&&h.group&&e.get(s)?.group===h.group;return(m===s||v)&&g(s),l(m)},meshPacks(){return[...e.keys()].map(l)},setMeshPack:g,setMeshStyle(u){r={...r,...u||{}};let b=o();return!b||!c()?{...r}:b.setStyle(u||{})},setMeshSelection:y,meshElement(u){let b=c();return b?p(b,Number(u)):null},meshElementAt(u,b){let h=c(),m=o(),v=h&&m?t.worldRay(u,b):null;if(!v||Math.abs(v.direction[2])<1e-12)return null;let w=t.layerOffsets(),x=d().map(S=>({key:S,t:(m.sliceZ(S,w)-v.origin[2])/v.direction[2]})).filter(S=>S.t>0).sort((S,T)=>S.t-T.t),A=f(h);for(let{key:S,t:T}of x){let N=(v.origin[0]+T*v.direction[0])*1e9,_=-(v.origin[1]+T*v.direction[1])*1e9,I=h.edgeRanges.filter(P=>P.sliceKey===S),R=_p(h,N,_,P=>I.some(F=>P>=F.first&&P<F.first+F.count)&&(!A||A(P)));if(R<0)continue;let O=h.layers.filter(P=>P.sliceKey===S).map(P=>({layer:P,hit:Rp(h,P,R,N,_)})).filter(P=>P.hit).map(({layer:P,hit:F})=>({netKey:P.netKey,piece:F.piece,...P.fields?.length?{fields:Object.fromEntries(P.fields.map(G=>{let Y=G.values[R-(P.elementBase||0)];return[G.name,Number.isFinite(Y)?Y:null]}))}:{}}));return{...p(h,R,S),pointMm:[N/1e6,_/1e6],copper:O}}return null},meshWorst({field:u,count:b=20,order:h=null}={}){let m=c();return m?Ep(m,u,{count:b,order:h}):[]},frameMeshElement(u,{context:b=8,spanMm:h=null}={}){let m=c(),v=o(),w=m?Cc(m,Number(u)):null,x=m?m.edgeRanges.filter(F=>Number(u)>=F.first&&Number(u)<F.first+F.count).map(F=>F.sliceKey):[],A=d(),S=x.find(F=>A.includes(F))||x[0]||A[0],T=S?v.sliceZ(S,t.layerOffsets()):null;if(!w||T==null)return!1;let[N,_,I,C]=w.boundsMm,R=(h??Math.max(I-N,C-_)*b)/2,[O,P]=w.centroidMm;return t.frame([(O-R)/1e3,-(P+R)/1e3,T,(O+R)/1e3,-(P-R)/1e3,T]),y(w.index),!0},meshMarkers(){let u=c(),b=o();if(!u||!b)return[];let h=t.layerOffsets(),m=new Set(d());return u.markers.map(v=>{let w=v.sliceKeys.find(A=>m.has(A)),x=w?b.sliceZ(w,h):null;return{...v,client:x==null?null:t.project([v.x*1e-9,-v.y*1e-9,x])}})},meshStats(){let u=t.renderer()?.meshOverlay;return{packs:e.size,shown:s,selection:a,gpuMemoryBytes:u?.gpuMemoryBytes()||0,unmatchedSlices:u?.unmatchedSlices()||[],style:u?.pack?u.style:{...r}}},unloadMeshPack(u){let b=String(u);e.delete(b),b===s&&g(null)}}}var Tk=Object.freeze([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),Ik=30,Zr=Object.freeze({restricted:{color:[.55,.57,.6,1],label:"Restricted"},loading:{color:[.7,.76,.82,1],label:"Loading\u2026"},building:{color:[.62,.72,.84,1],label:"Building 3D view\u2026"},missing:{color:[.78,.76,.7,1],label:"No 3D view"},failed:{color:[.86,.6,.56,1],label:"3D view failed"},unknown:{color:[.78,.76,.7,1],label:""}}),jp=Object.freeze([.001,0,0,0,0,.001,0,0,0,0,.001,0,0,0,0,1]);function Ws(t,e){let s=new Array(16);for(let r=0;r<4;r+=1)for(let a=0;a<4;a+=1)s[r*4+a]=t[a]*e[r*4]+t[4+a]*e[r*4+1]+t[8+a]*e[r*4+2]+t[12+a]*e[r*4+3];return s}function _k([t,e,s]){return[1,0,0,0,0,1,0,0,0,0,1,0,t,e,s,1]}function Rk([t,e,s]){return[t,0,0,0,0,e,0,0,0,0,s,0,0,0,0,1]}function Pc(t,e){return Ws(jp,Ws(t,e))}function Dp(t,e){return Ws(t,e||Tk)}function ii(t,e){let s=e.minMm,r=e.maxMm.map((a,n)=>Math.max(a-s[n],.2));return Ws(jp,Ws(t,Ws(_k(s),Rk(r))))}function Up(t){let e=Number(t?.[2])||0,s=Number(t?.[5])||0;return[1e3,0,0,0,0,1e3,0,0,0,0,1e3,0,0,0,-1e3*(e+s)/2+0,1]}function zp(t,e,s){return t.restricted?"restricted":!t.assetId||!e?"missing":s==="loaded"?null:s==="failed"?"failed":e.status==="ready"?e.bundleUrl?"loading":"building":Zr[e.status]?e.status:"unknown"}function Fc(t){return!!(t&&t.status==="ready"&&t.bundleUrl)}function Gp(t,e){return!t||t.bundleUrl!==e.bundleUrl||t.loadState==="failed"?"create":t.loadState==="waiting"&&Fc(e)?"load":"keep"}function Kp(t){return(t?.occurrences||[]).filter(e=>e.kind==="board"||e.kind==="entry"||e.restricted||(e.kind==="body"||e.kind==="part")&&e.model!=null)}function Nk(t,e){if(!t)return[0,0,0];let s=Number(t.depth)||0,r=t.axis||[0,0,0],a=s*Math.max(0,Math.min(1,Number(e)||0))*Ik;return[0,1,2].map(n=>(Number(r[n])||0)*a)}function Vp(t,e,s){let r=Nk(e,s);if(!r[0]&&!r[1]&&!r[2])return t;let a=[...t];return a[12]+=r[0],a[13]+=r[1],a[14]+=r[2],a}var qp=[.96,.62,.04,1],Ck=[.22,.74,.97,1],Bk=.45,Ok=new Set(["waypoint","branch-point","auto"]),Pk=new Set(["bend","clearance"]),xt=t=>Array.isArray(t)?t:[],ds=t=>Number.isFinite(t),oi=t=>!!(t&&t.length>=3&&ds(t[0])&&ds(t[1])&&ds(t[2])),Wp=t=>Array.isArray(t)&&t.length>=3?[Number(t[0])||0,Number(t[1])||0,Number(t[2])||0,t.length>3?Math.max(0,Math.min(1,Number(t[3]))):1]:[...qp];function Fk(t){let e=s=>ds(s)?s:0;return xt(t).filter(s=>s?.radiusMm>0&&ds(s.radiusMm)).map(s=>({id:String(s.id??""),xMm:e(s.xMm),yMm:e(s.yMm),radiusMm:s.radiusMm,color:Wp(s.color),ringMm:e(s.ringMm),layMm:e(s.layMm),phase:e(s.phase),cover:!!s.cover,...typeof s.pattern=="string"?{pattern:s.pattern}:{},...Array.isArray(s.wires)?{wires:s.wires}:{},...Array.isArray(s.trimMm)?{trimMm:s.trimMm.map(e)}:{},...Array.isArray(s.reachMm)?{reachMm:s.reachMm.map(e)}:{},...Array.isArray(s.endsMm)?{endsMm:s.endsMm.map(r=>oi(r)?r:null)}:{}}))}var Lk=.18,Hp=.12;function Xp(t,e){let{selected:s,lit:r}=e??{},a=`${t.harness}/${t.strand??t.id}`,n=t.selected||!!(s?.has(a)||s?.has(`${t.harness}/${t.id}`)),i=n?Ck:t.color||qp,o=t.preview?Bk:ds(i[3])?i[3]:1;if(n)return[i[0],i[1],i[2],o];let c=l=>xt(t.wires).some(d=>l.has(`${t.harness}/${d}`));return t.cover&&s?.size&&c(s)?o=Hp:r&&!(t.strand?r.has(a):!t.cover&&c(r))&&(o=t.cover?Hp:Lk),[i[0],i[1],i[2],o]}function $p(t){let e=[];for(let s of xt(t)){let r=s?.harness;if(typeof r=="string")for(let a of xt(s.segments)){let n=a?.samplesMm;if(!Array.isArray(n)||n.length<6||n.length%3!==0||!n.every(ds))continue;let i=Number(a.radiusMm);i>0&&e.push({harness:r,id:String(a.id??e.length),samplesMm:[...n],radiusMm:i,color:Wp(a.color),selected:!!a.selected,preview:!!a.preview,strands:Fk(a.strands),nodes:xt(a.nodes),...Array.isArray(a.leadMm)?{leadMm:a.leadMm.map(o=>ds(o)&&o>0?o:0)}:{},...a.box?.halfMm>0&&oi(a.box.acrossMm)?{box:{halfMm:Number(a.box.halfMm),acrossMm:a.box.acrossMm}}:{},wires:xt(a.wires)})}}return e}function Yp(t){let e=[],s=[];for(let r of xt(t)){let a=r?.harness;if(typeof a=="string"){for(let n of xt(r.handles))oi(n?.positionMm)&&e.push({harness:a,id:String(n.id??`${a}:handle:${e.length}`),kind:Ok.has(n.kind)?n.kind:"waypoint",positionMm:n.positionMm.slice(0,3).map(Number),selected:!!n.selected});for(let n of xt(r.flags))!oi(n?.atMm)||!Pk.has(n.kind)||s.push({harness:a,id:String(n.id??`${a}:flag:${s.length}`),kind:n.kind,atMm:n.atMm.slice(0,3).map(Number),label:String(n.label??"")})}}return{handles:e,flags:s}}function Jp(t,e){return JSON.stringify([!!t,xt(e)])}var jk=(t,e)=>t.length===e.length&&t.every((s,r)=>Math.abs(s-e[r])<1e-4);function Dk(t,e){let s=new Array(16);for(let r=0;r<4;r+=1)for(let a=0;a<4;a+=1)s[r*4+a]=[0,1,2,3].reduce((n,i)=>n+t[i*4+a]*e[r*4+i],0);return s}function Qp(t,e){let s=new Map,r=new Map((t?.occurrences??[]).map(a=>[a.path,a.harnessMatrix??a.worldMatrix]));for(let a of e?.occurrences??[]){let n=r.get(a.path);n&&a.worldMatrix&&!jk(n,a.worldMatrix)&&s.set(a.path,Dk(a.worldMatrix,yo(n)))}return s}function Zp(t,e,s){let[r,a,n]=[e[3*s],e[3*s+1],e[3*s+2]];return[0,1,2].map(i=>t[i]*r+t[4+i]*a+t[8+i]*n+t[12+i]-e[3*s+i])}var Uk=t=>t*t*(3-2*t);function zk(t,e,s){let r=t.length/3,a=[0];for(let o=1;o<r;o+=1)a.push(a[o-1]+Math.hypot(...[0,1,2].map(c=>t[3*o+c]-t[3*o-3+c])));let n=a[r-1]||1,i=[...t];for(let o=0;o<r;o+=1){let c=Uk(a[o]/n);for(let[l,d]of[[e,1-c],[s,c]])l&&d&&Zp(l,t,o).forEach((f,p)=>{i[3*o+p]+=d*f})}return i}function eb(t,e){return!e?.size||!Array.isArray(t)?t:t.map(s=>{let r=!1,a=(s.segments??[]).map(n=>{let[i,o]=[0,1].map(l=>e.get(n.ends?.[l])??null);if(!i&&!o)return n;r=!0;let c=(l,d)=>l&&d?d.map((f,p)=>f+Zp(l,d,0)[p]):d;return{...n,samplesMm:zk(n.samplesMm,i,o),...n.box?{box:{...n.box,acrossMm:c(i,n.box.acrossMm)}}:{},strands:n.strands?.map(l=>l.endsMm?{...l,endsMm:[c(i,l.endsMm[0]),c(o,l.endsMm[1])]}:l)}});return r?{...s,segments:a}:s})}var ci=class{constructor(e=3){this.atOnce=e,this.waiting=[],this.running=0,this.held=new Set}run(e,s){return new Promise((r,a)=>{this.waiting.push({design:e,task:s,resolve:r,reject:a}),this.next()})}next(){for(;this.running<this.atOnce;){let e=this.waiting.findIndex(({design:r})=>!this.held.has(r));if(e<0)return;let[s]=this.waiting.splice(e,1);this.start(s)}}async start({design:e,task:s,resolve:r,reject:a}){this.running+=1,this.held.add(e);let n;try{n=(await s())?.stored,r()}catch(i){a(i)}this.running-=1,this.next(),await Promise.resolve(n).catch(()=>{}),this.held.delete(e),this.next()}};var jc=1e5,Gk=10,tb=24,Kk=16,Vk=12,Hk=15,qk=10,Lc=8,Wk=2,Xk=t=>t<=0?0:t>=1?1:t*t*(3-2*t),sb=(t,e)=>Math.hypot(e[0]-t[0],e[1]-t[1],e[2]-t[2]),ea=t=>t.ringMm>0&&t.layMm>0;function $k(t){let e=[],s=[];for(let u=0;u+2<t.samplesMm.length;u+=3){let b=[t.samplesMm[u],t.samplesMm[u+1],t.samplesMm[u+2]],h=e.length?sb(e[e.length-1],b):0;e.length&&h<1e-6||(s.push(e.length?s[s.length-1]+h:0),e.push(b))}if(e.length<2)return null;let r=s[s.length-1],a=[0,1].map(u=>Math.min(r/4,t.leadMm?.[u]??0)),n=[0,1].map(u=>{let b=u?e[e.length-1]:e[0],h=Math.max(0,...t.strands.map(m=>m.endsMm?.[u]?sb(m.endsMm[u],b):0));return Math.min((r-a[0]-a[1])/3,h?Math.max(Hk,1.2*h):qk)}),i=s.map(u=>[u,!0]);for(let u=1;u<=Lc;u+=1)i.push([a[0]+n[0]*u/Lc,!0],[r-a[1]-n[1]*u/Lc,!0]);a.forEach((u,b)=>{u&&i.push([b?r-u:u,!0])});let o=[0,1].map(u=>a[u]||t.strands.some(b=>b.endsMm?.[u])?a[u]+n[u]:0),c=t.strands.filter(ea).map(u=>u.layMm);if(c.length)for(let u=Math.min(...c)/Vk,b=u;b<r;b+=u)i.push([b,!1]);i.sort((u,b)=>u[0]-b[0]||Number(b[1])-Number(u[1]));let l=[],d=[];for(let[u,b]of i){let h=l.length-1;h>=0&&u-l[h]<.001?d[h]||=b:(l.push(u),d.push(b))}let f=0,p=l.map(u=>{for(;f+2<e.length&&s[f+1]<u;)f+=1;let b=(u-s[f])/(s[f+1]-s[f]);return e[f].map((h,m)=>h+(e[f+1][m]-h)*b)}),y=qo(p),g=Lf(p);return{points:p,arc:l,coarse:d,length:r,leads:a,fans:n,bare:o,n:g,b:p.map((u,b)=>Ze(y[b],g[b]))}}function rb(t,e){let s=ea(t)?(t.phase||0)+2*Math.PI*e/t.layMm:0;return ea(t)?[t.xMm+t.ringMm*Math.cos(s),t.yMm+t.ringMm*Math.sin(s)]:[t.xMm,t.yMm]}var Yk=(t,e,[s,r])=>[0,1,2].map(a=>t.points[e][a]+s*t.n[e][a]+r*t.b[e][a]);function Jk(t,e,s){let{points:r,arc:a,coarse:n,length:i,leads:o,fans:c,bare:l,n:d,b:f}=t,p=r.length-1,y=s.map((S,T)=>{if(!S)return null;let N=T?p:0,_=S.map((I,C)=>I-r[N][C]);return[d[N],f[N]].map(I=>_[0]*I[0]+_[1]*I[1]+_[2]*I[2])}),g=[0,1].map(S=>Math.max(e.trimMm?.[S]||0,e.cover?l[S]:0)),[u,b]=[g[0],i-g[1]];e.reachMm?[u,b]=e.reachMm[1]?[Math.max(0,i-e.reachMm[1]),i]:[0,Math.min(i,e.reachMm[0])]:b-u<Wk&&([u,b]=[i/4,3*i/4]);let h=ea(e),m=[],v=(S,T,N,_)=>{let[I,C]=rb(e,S);y.forEach((O,P)=>{let F=O?1-Xk(((P?i-S:S)-o[P])/c[P]):0;F&&([I,C]=[I+(O[0]-I)*F,C+(O[1]-C)*F])});let R=(O,P)=>O[T][P]+(O[N][P]-O[T][P])*_;for(let O=0;O<3;O+=1)m.push(R(r,O)+I*R(d,O)+C*R(f,O))},w=S=>{let T=0;for(;T+1<p&&a[T+1]<S;)T+=1;v(S,T,T+1,(S-a[T])/(a[T+1]-a[T]))};u>0&&w(u);let[x,A]=[u>0?u+.001:-1,b<i?b-.001:i+1];for(let S=0;S<=p;S+=1)(h||n[S])&&a[S]>x&&a[S]<A&&v(a[S],S,S,0);return b<i&&w(b),m}var Qk=(t,e)=>{let s=t.coarse.filter(Boolean).length;return e.reduce((r,a)=>r+(ea(a)?t.arc.length:s),0)};function Zk(t){let e=new Map;for(let{tube:r,line:a}of t)a&&[0,a.points.length-1].forEach((n,i)=>{let o=r.nodes?.[i];if(o!=null)for(let c of r.strands){if(c.cover||c.endsMm?.[i])continue;let l=`${o} ${c.id}`;e.set(l,[...e.get(l)??[],Yk(a,n,rb(c,a.arc[n]))])}});let s=new Map;for(let[r,a]of e)a.length>1&&s.set(r,[0,1,2].map(n=>a.reduce((i,o)=>i+o[n],0)/a.length));return s}function ab(t,e=jc){let s=0,r=t.map(i=>{let o=i.strands?.length?$k(i):null,c=o?Qk(o,i.strands):0;return!o||s+c>e?{tube:i,line:null}:(s+=c,{tube:i,line:o})}),a=Zk(r),n=[];for(let{tube:i,line:o}of r){if(!o){n.push({...i,ring:i.box?Kk:tb,cover:!!i.box,strand:null});continue}for(let c of i.strands){let l=c.cover?[null,null]:[0,1].map(f=>c.endsMm?.[f]??a.get(`${i.nodes?.[f]} ${c.id}`)??null),d=Jk(o,c,l);d.length<6||n.push({harness:i.harness,id:i.id,strand:c.cover?null:c.id,wires:c.wires??i.wires,samplesMm:d,radiusMm:c.radiusMm,color:c.color,...c.pattern?{pattern:c.pattern}:{},ring:c.cover?tb:Gk,cover:!!c.cover,selected:i.selected,preview:i.preview})}}return{tubes:n,used:s}}function nb(t,e,s,r,{right:a,up:n}){if(!(r>0))return[...t];let i=e/r,o=-s/r;return t.map((c,l)=>c+a[l]*i+n[l]*o)}function ib(t,e,s=3){return Math.hypot(e[0]-t[0],e[1]-t[1])>=s}function ob({harness:t,target:e,fromMm:s,startPx:r,basis:a,pxPerMm:n}){return{harness:t,target:{kind:e.kind,id:e.id},fromMm:[...s],pointMm:[...s],startPx:[...r],basis:{right:[...a.right],up:[...a.up]},pxPerMm:n,moved:!1}}function cb(t,e,s=3){if(!t||!t.moved&&!ib(t.startPx,e,s))return null;let r=nb(t.fromMm,e[0]-t.startPx[0],e[1]-t.startPx[1],t.pxPerMm,t.basis);return{drag:{...t,moved:!0,pointMm:r},phase:t.moved?"move":"start"}}function lb(t){return{harness:t.harness,target:t.target,fromMm:[...t.fromMm],pointMm:[...t.pointMm]}}function eS(t,e,s){let r=e[0]-t[0],a=e[1]-t[1],n=r*r+a*a,i=n>0?Math.max(0,Math.min(1,((s[0]-t[0])*r+(s[1]-t[1])*a)/n)):0;return{t:i,distance:Math.hypot(t[0]+i*r-s[0],t[1]+i*a-s[1])}}function db(t,e,s,r,a=5){let n=null;return t.forEach((i,o)=>{let c=i.samplesMm,l=Math.floor(c.length/3),d=l?s([c[0],c[1],c[2]]):null;for(let f=0;f+1<l;f+=1){let p=[c[f*3+3],c[f*3+4],c[f*3+5]],y=s(p);if(d&&y){let{t:g,distance:u}=eS(d,y,e),b=[0,1,2].map(m=>c[f*3+m]+g*(p[m]-c[f*3+m])),h=a+i.radiusMm*r(b);u<=h&&(!n||u<n.distancePx)&&(n={index:o,sample:f,t:g,pointMm:b,distancePx:u})}d=y}}),n}var OR=512*1024*1024;var Rb=230,Qc=document,Ot,K,Qe,gi,mi,yi,Ii,_i,kt,ui,aa,bt,De,Ve,tS,sa,na,ve,Kc,we,Ri,Ni,st,$s,_s,Mt,la,Bt,le=t=>Qc.querySelector(t),Ts=t=>Qc.querySelectorAll(t);function Nb(t=document){Qc=t,Ot=le("#app"),K=le("#viewport"),Qe=le("#schematic-viewport"),gi=le("#schematic-dom-layer"),mi=le("#schematic-flow-overlay"),yi=le("#bom-view"),Ii=le("#status")||{set textContent(e){}},_i=le("#viewer-kind")||{set textContent(e){}},kt=le("#selection")||{set textContent(e){}},ui=le("#diagnostics")||{set innerHTML(e){}},aa=le("#scene-stats"),bt=le("#layers"),De=le("#search-controls"),Ve=le("#view-controls"),st=le("#stackup-workspace-view"),tS=le("#fallback"),sa=le("#panel-labels"),na=le("#schematic-labels"),ve=le("#axis-gizmo"),Kc=le("#nav-gizmo"),we=le("#selection-card"),Ri=le("#primary-heading"),Ni=le("#primary-description"),$s=le("#mode-switch"),_s=le("#system-labels"),Mt=le("#move-gizmo"),la=le("#harness-overlay"),Bt=le("#system-help"),Ot.classList.add("workspace-pcb")}var sS=Object.freeze([{role:"soldermask",side:"front",name:"F.Mask"},{role:"soldermask",side:"back",name:"B.Mask"},{role:"silkscreen",side:"front",name:"F.SilkS"},{role:"silkscreen",side:"back",name:"B.SilkS"},{role:"paste",side:"front",name:"F.Paste"},{role:"paste",side:"back",name:"B.Paste"}]),rS={soldermask:"#1f6b45",silkscreen:"#f2f2f2",paste:"#a0a3a8"},Cb="prism.3d.navigationSensitivity";function aS(){try{let t=globalThis.localStorage?.getItem(Cb);return t==null?ur:Ea(t)}catch{return ur}}function nS(t){try{globalThis.localStorage?.setItem(Cb,String(t))}catch{}}function Bb(){return{workspace:"pcb",clickSelect:!0,mode:"3d",activeNetId:0,selectedFeatureId:0,selectedOccurrence:0,selectionAnchor:null,showBoard:!0,showComponents:!0,showPlaceholders:!0,realisticColors:!0,hiddenBoardLayers:[],isolateNet:!1,savedShowBoard:!0,savedShowComponents:!0,preIsolationShowBoard:null,separation:0,navigationSensitivity:aS(),dragging:!1,dragMode:"orbit",lastX:0,lastY:0,pointerStartX:0,pointerStartY:0,frameCpuMs:0,frameCpuP95Ms:0,frameIntervalMs:0,frameIntervalP95Ms:0,frameSamples:[],fps:0,frames:0,fpsAt:performance.now(),activeTab:"layers",selectedPageId:"",selectedSchematicFeature:null,schematicDragging:!1,schematicLastX:0,schematicLastY:0,schematicStartX:0,schematicStartY:0}}function sr(t={}){return{key:t.key??"board",topology:t.topology||window.__TOPOLOGY__||{},semanticGeometry:t.semanticGeometry||window.__SEMANTIC_GEOMETRY__||{},viewerReadiness:t.readiness||{stage:"semantic-ready",progress:100},assetCache:t.assetCache||null,deferComponents:!!t.deferComponents,scene:iS(),renderer:null,compareLayers:new Set,desiredCompareLayers:new Set,visible3dLayers:new Set,preIsolation3dLayers:null,preIsolationCompareLayers:null,highlightedNetIds:new Set,hiddenComponents:new Set,hiddenComponentRequest:null,loadedBytes:0,triangles:0,residentTileBytes:0,residentTileGpuBytes:0,residentTileTriangles:0,tileLoads:0,tileEvictions:0,tileSchedulerMs:0,lastTileScheduleAt:0,visibleTileIds:new Set,gpuBytes:0,analytic:null,analyticSource:null,analyticGeneration:0,asset:null,bundleUrl:"",loadState:"",abort:null}}function iS(){return{manifest:null,manifestUrl:"",layers:[],copperLayers:[],nets:[],features:new Map,tiles:new Map,loaded:new Set,loading:new Map,failed:new Map,residentTiles:new Map,componentFeatures:new Map,componentModelCounts:new Map,componentTier:"idle",componentFailures:0,componentRetryAt:0,componentEntries:[],componentsWantedAt:0,componentEvictions:0,runtimeBounds:null,layerZOffsets:new Float32Array(256),layerZOffsetSignature:""}}function Ob(){return{key:"",started:0,from:new Map,current:new Map}}function Pb(){return{phase:"idle",previous:new Set,target:new Set,previousOffsets:new Map,started:0}}function Fb(){return{manifest:null,manifestUrl:"",pages:[],byId:new Map,activeNetUid:"",visiblePages:[],fitted:!1,rendererMode:new URLSearchParams(location.search).get("schematicRenderer")||"svg-dom",domFallbackReason:""}}var k=Bb(),E=sr(),M=null,Ke=Ob(),oe=Pb(),W=Fb(),vi=[],oS=5e3;var D,be,gt,L,Ie,bs=new Map,Ct=performance.now(),We=0,Ys=0,da=null,wi=null,xi=null,Dc=!1,qe=!1,Vc=null,rr=()=>!0,ia=!0;function Lb(t){let e=new Map((t.components||[]).map(r=>[r.uid,r])),s={};for(let r of t.terminals||[]){let a=r.net_uid;if(!a)continue;let n=e.get(r.component_uid)||{},i={designator:r.designator||n.designator||"",pin:r.pin||"",value:n.value||"",pcb_pad_id:r.pcb_pad_id||"",pcb_pad_source_uid:r.pcb_pad_source_uid||""};s[a]||(s[a]={terminals:[]});let o=s[a].terminals;o.some(c=>c.designator===i.designator&&c.pin===i.pin)||o.push(i)}return s}function cS(t,e=E){if(!t||!e.scene?.features)return 0;let s=t.pcb_pad_source_uid||"";if(!s&&t.pcb_pad_id&&(s=(e.topology?.physical_objects||[]).find(a=>a.uid===t.pcb_pad_id)?.source_ids?.[0]||""),!s)return 0;for(let[r,a]of e.scene.features.entries())if(a.sourceUid===s&&a.kind==="pad")return r;return 0}function Zc(t,e=E){return!t||!e.topology||!e.topology.components?null:e.topology.components.find(s=>s.designator===t)}function li(t,e){for(let s of Object.keys(t))delete t[s];Object.assign(t,e)}function jb(){if(Ys&&(cancelAnimationFrame(Ys),Ys=0),window.removeEventListener("keydown",um),M){for(let t of M.boards.values())t.abort?.abort(),oa(t);M.scene.dispose(),M=null,E.renderer=null}oa(),bo(),E.renderer?.dispose?.(),E.renderer=null,D=null,be?.dispose?.(),be=null,gt=null,da=null,rr=()=>!0,ia=!0}function Db(){return We+=1,jb(),li(k,Bb()),E=sr(),li(Ke,Ob()),li(oe,Pb()),li(W,Fb()),vi=[],it=null,hs=!1,Js=!1,Wc=NaN,Xc=NaN,$c="",ps=null,Oe.at=0,Oe.movedAt=0,Oe.interactive=!1,Oe.key="",L=null,Ie=null,bs=new Map,Ct=performance.now(),We}function Ub(t){t===We&&(We+=1,jb())}function Is(t){t!==We||Ys||(Ys=requestAnimationFrame(e=>{Ys=0,SE(e,t)}))}function Pe(t){return t===We}async function zb(t={}){let e=Db(),s={};if(E.topology=t.topology||window.__TOPOLOGY__||{},E.topology&&!E.topology.net_details&&(E.topology.net_details=Lb(E.topology)),E.semanticGeometry=t.semanticGeometry||window.__SEMANTIC_GEOMETRY__||{},E.viewerReadiness=t.readiness||E.semanticGeometry.readiness||{stage:"semantic-ready",progress:100},da=typeof t.onSelectionChange=="function"?t.onSelectionChange:null,xi=typeof t.onContextMenu=="function"?t.onContextMenu:null,wi=typeof t.onViewStateChange=="function"?t.onViewStateChange:null,rr=typeof t.isActive=="function"?t.isActive:()=>!0,ia=t.workspaceScope!=="3d",E.assetCache=t.assetCache||null,k.gpuBudgetBytes=Bn,Nb(t.root||document),!Ot||!K)throw new Error("Semantic viewer shell is missing required DOM nodes");return await cE(e,s,t.onPerformanceEvent),{performance:s,...vg(e),cameraState(){return L?{focus:[...L.targetFocus],azimuth:L.targetAzimuth,polar:L.targetPolar,distance:L.targetDistance,orthoScale:L.targetOrthoScale}:null},setCameraState(r){if(!L||!r||!Array.isArray(r.focus)||r.focus.length!==3)return!1;let a=[...r.focus,r.azimuth,r.polar,r.distance,r.orthoScale].map(Number);return a.every(Number.isFinite)?([L.targetFocus,L.targetAzimuth,L.targetPolar,L.targetDistance,L.targetOrthoScale]=[a.slice(0,3),...a.slice(3)],L.snap(),E.renderer?.invalidate?.(),!0):!1},...Lp({renderer:()=>Pe(e)?E.renderer:null,visibleLayers:()=>k.mode==="3d"?E.visible3dLayers:null,layerOffsets:()=>ra(),worldRay:zc,frame:r=>L?.frame(r),project:r=>fs(r,nt)}),selectOccurrence:oE,setHighlightedNetIds(r){E.highlightedNetIds=r,E.renderer?.setEmphasizedNetIds(r)},resize(){E.renderer?.resize(),D?.resize(),k.workspace==="pcb"&&k.mode==="layer"&&pl()},setWorkspace(r){let a=r==="stackup"?"stackup":"pcb";k.workspace!==a&&im(a)},setHiddenComponents:am,getComponentReferences(){return[...E.scene.componentFeatures.keys()]},async loadAnalyticPack(r,a={}){if(!E.renderer)return null;let n=performance.now();oa();let i=Math.round(performance.now()-n),o=++E.analyticGeneration,c=await Tc({renderer:E.renderer,layers:E.scene.layers,colorFor:d=>{let f=ki(d,E);return f.length>=4?f.slice(0,4):[...f,1]},bytes:r,wasm:a.wasm,toleranceNm:a.toleranceNm,nets:E.scene.manifest?.nets,features:E.scene.manifest?.objectFeatures,boardZOffsetMm:E.scene.manifest?.boardZOffsetMm});if(o!==E.analyticGeneration||!E.renderer)return c.analytic.destroy(),c.pack.free(),null;let l=performance.now();return E.renderer.setAnalytic(c.analytic),c.timings.attach=Math.round(performance.now()-l),E.analytic=c,E.analytic.timings={release:i,...E.analytic.timings},ub()},setAnalyticOverlay(r){if(!E.analytic)return null;let a=hp(E.analytic,r);return E.reliefOptions&&fb(!1),a},setAnalyticRelief(r){return E.reliefOptions=r||null,fb(!0)},setAnalyticVectors(r){return E.analytic?_c(E.analytic,r):null},setAnalyticStyle(r){return E.analytic?gp(E.analytic,r):null},analyticColormaps(){return{colormaps:ic,defaults:Ss}},setClickSelect(r){k.clickSelect=r!==!1},analyticProbe(r,a){if(!E.analytic?.overlay||E.analytic.overlay.kind==="operation_values")return null;let n=zc(r,a);if(!n)return null;let i=k.mode==="3d"?E.visible3dLayers:null,o=ei(E.analytic,n,ra(),null,i,1);if(!o)return null;let{quantity:c,units:l}=E.analytic.overlay;return{value:o.value,quantity:c,units:l,sliceKey:o.sliceKey,boardMm:o.boardMm,world:o.world,marker:Eb(o.world)}},async analyticAt(r,a){if(!E.analytic)return null;let n=await lm(r,a);if(n?.kind!=="analytic")return null;let i=zc(r,a);if(!i||E.analytic.overlay?.kind==="operation_values")return Rc(E.analytic,n.operationIndex);let o=ra(),c=mp(E.analytic.pack.header,n.operationIndex),l=c&&ei(E.analytic,i,o,c)||ei(E.analytic,i,o),d=await Rc(E.analytic,n.operationIndex,l);return l?{...d,marker:Eb(l.world)}:d},analyticStats:ub,unloadAnalyticPack(){E.analyticGeneration+=1,oa()},setLodOverride(r){E.renderer?.setLodOverride(r)},projectComponent(r){return dm(E,r,a=>fs(a,nt))},projectPoint(r){return fs(r,nt)},setViewMode:Xg,renderInset:_E,insetReady:Kg,releaseInset(r){Si.release(r)},insetBoard:()=>({scene:E.scene,topology:E.topology}),onSceneChange(r){return Ei.add(r),()=>Ei.delete(r)},insetStats(){return{...fi,views:Si.size,targets:[ke.width,ke.height]}},insetSettings(r){return Object.assign(Mb,r||{}),{...Mb}},gpuIdle(){return E.renderer?.device.queue.onSubmittedWorkDone()??Promise.resolve()},dispose(){iE(),Ub(e)}}}function ub(){let t=E.analytic;return t?{operations:t.operations,lowerMs:t.lowerMs,timings:t.timings,zOffset:t.zOffset,unmatched:t.unmatched,...t.analytic.stats()}:null}function fb(t){let e=E.renderer;if(!e)return null;let s=E.reliefOptions,r=E.analytic?.overlay;if(!s||!r||r.kind==="operation_values"){let i=e.relief?.ready;return e.relief?.release(),i&&t&&L.frame(gs()),e.invalidate?.(),null}let a=pp(E.analytic).sort((i,o)=>o.cells-i.cells),n=a.find(i=>i.key===s.sliceKey)||a[0];return n?(e.relief??=new si(E.analytic.analytic),e.relief.build(n.slice,{range:r.range,netId:bp(E.scene.manifest?.nets,r.net),heightShare:s.heightShare}),t&&L.frame(e.relief.worldBounds()),e.invalidate?.(),{sliceKey:n.key,slices:a.map(i=>({key:i.key,layerId:i.layerId,cells:i.cells}))}):(e.relief?.release(),e.invalidate?.(),{sliceKey:null,slices:[]})}async function Gb(t,e=E){return M?.boards.get(e.key)===e?(await lS(t,e)).slice():Kb(t,e)}function lS(t,e){let s=M.downloads.get(t);return s||(s=Kb(t,e),M.downloads.set(t,s),s.then(()=>M?.downloads.delete(t),()=>M?.downloads.delete(t))),s}async function Kb(t,e){let s=qc(e);if(s)return new Uint8Array(await s(t));let r=await fetch(t,{cache:"default"});if(!r.ok)throw new Error(`Failed to load ${t}: ${r.status}`);return new Uint8Array(await r.arrayBuffer())}async function dS(t,e,s){let r=t.semanticGeometry.assets||{};if(!r.analytic_pack)throw new Error("The analytic bundle names no pack");mc(Ur());let a=performance.now(),[n,i]=await Promise.all([Gb(r.analytic_pack,t),r.stackup?Ag(r.stackup,t).catch(()=>null):null]);if(s.analytic_pack_fetch_ms=performance.now()-a,s.analytic_pack_bytes=n.byteLength,t.loadedBytes+=n.byteLength,!Pe(e))return!1;let o=t.semanticGeometry.cache_key||"",c=t.assetCache&&o?await Dh(t.assetCache,{cacheKey:o,wasmKey:Gs(),toleranceNm:Es}):!1;s.analytic_lowering_cached=c;let l=Vr.start(n,Ur(),c?1:Gn(zn));a=performance.now();let d=c?(await Kr(t.assetCache,{cacheKey:o,wasmKey:Gs(),toleranceNm:Es},[Gr])).get(Gr):null,f=d&&Kh(d,l)||l&&await Gh(l)||await zr(n);if(s.analytic_pack_from_cache=!!d,s.analytic_pack_open_ms=performance.now()-a,s.analytic_pack_hosted=!!f.hosted,!Pe(e))return f.free(),l?.close(),!1;let p=f.free.bind(f),y=!1;return f.free=()=>{y||(y=!0,p())},t.analyticSource={bytes:n,pack:f,stackup:i,pool:l,attaching:!1},t.scene.manifest=Rl(f.header,i),!0}async function Vb(t,e,s){let r=e.analyticSource,a=++e.analyticGeneration;e.renderer.stackupLooks=Nl(r.stackup);let n=e.semanticGeometry.cache_key||"",i={renderer:e.renderer,layers:e.scene.layers,colorFor:d=>{let f=ki(d,e);return f.length>=4?f.slice(0,4):[...f,1]},bytes:r.bytes,pack:r.pack,nets:e.scene.nets,cache:e.assetCache&&n?{store:e.assetCache,cacheKey:n}:null,pool:r.pool},o=performance.now(),c;r.attaching=!0;try{c=await Tc(i)}catch(d){throw r.attaching=!1,Hb(e,r),d}r.attaching=!1;let l=r.pool;if(l&&c.pack.hosted){let d=()=>l.release();c.cacheWrites.then(d,d)}else l?.close();return r.pool=null,e.analyticSource===r&&(e.analyticSource=null),a!==e.analyticGeneration||!Pe(t)||!e.renderer?(c.analytic.destroy(),c.pack.free(),null):(e.renderer.setAnalytic(c.analytic),e.analytic=c,s.analytic_board_ms=performance.now()-o,s.analytic_board=c.timings,cr(e.scene.manifest.bbox))}function Hb(t=E,e=t.analyticSource){e&&(t.analyticSource===e&&(t.analyticSource=null),!e.attaching&&(e.pool?.close(),e.pool=null,e.pack?.free()))}function oa(t=E){Hb(t),t.renderer?.relief?.destroy(),t.renderer&&(t.renderer.relief=null),t.renderer?.setAnalytic(null),t.analytic?.pack.free(),t.analytic=null,t.netPartCache=null,t.xrayKey=null}var uS="prism.system_scene.a0",hb="model-proxy",fS=[.42,.45,.5,1],hS=Object.freeze([1e3,0,0,0,0,0,-1e3,0,0,1e3,0,0,0,0,0,1]);function Ue(){return M?[...M.boards.values()].filter(t=>t.renderer&&t.loadState==="loaded"):[]}async function qb(t={}){let e=Db();if(da=typeof t.onSelectionChange=="function"?t.onSelectionChange:null,xi=typeof t.onContextMenu=="function"?t.onContextMenu:null,wi=typeof t.onViewStateChange=="function"?t.onViewStateChange:null,rr=typeof t.isActive=="function"?t.isActive:()=>!0,ia=!1,k.gpuBudgetBytes=Bn,Nb(t.root||document),!Ot||!K)throw new Error("Semantic viewer shell is missing required DOM nodes");if(typeof t.loadBundle!="function")throw new Error("A system scene needs a bundle loader");let s=await wn.create(K);return Pe(e)?(ls.prewarm(s.host),M={scene:s,loadBundle:t.loadBundle,loads:new ci,componentDecodes:new Map,onEmphasis:typeof t.onEmphasis=="function"?t.onEmphasis:null,onMove:typeof t.onMove=="function"?t.onMove:null,onHarness:typeof t.onHarness=="function"?t.onHarness:null,onModelError:typeof t.onModelError=="function"?t.onModelError:null,baseDescriptor:null,descriptor:null,move:DS(),gizmo:null,routeMode:!1,showHarnesses:!0,harnesses:[],harnessTubes:[],drawnHarnesses:new Map,harnessSignature:"",harnessMoved:"",harnessEmphasis:null,harnessDrag:null,harnessClicked:!1,harnessOverlay:{signature:"",items:[]},standInKey:null,bodyKey:null,showLabels:!0,explode:0,boards:new Map,models:new Map,downloads:new Map,groups:new Map,placed:[],placements:new Map,hiddenLayers:new Map,separation:new Map,bounds:null,framed:!1,snapped:!1,boardSelected:!1,inputs:new Map,emphasisSets:[],emphasisBounds:new Map,emphasisReport:null},E=sr({key:""}),L=new dr([-.1,-.1,-.01,.1,.1,.01]),L.setNavigationSensitivity(k.navigationSensitivity),bl(),nm(),tm(),fm(),sE(),Ii.textContent="System scene",Is(e),{...vg(e),focusPlacement:MS,selectBoardContext:Hc,setEmphasisSets:CS,setSystemScene:pS,frameNetEmphasis:BS,frameAll:OS,setMoveAllowed:US,setMoveMode:Mi,setMoveSpace:ig,setRouteMode:QS,setHarnessEmphasis:JS,previewPose:zS,cancelMove:ol,getMoveState:()=>M?ng():null,setAssemblyExplode:_S,setMoveSnap:RS,pickSurfaceAt:r2,setLabelsVisible:YS,setHelpVisible:lg,isHelpVisible:()=>!!(Bt&&!Bt.hidden),frameBoard:PS,frameParts:FS,resize(){M?.scene.resize()},setLodOverride(r){for(let a of Ue())a.renderer.setLodOverride(r)},viewAxis(r,a=!1){!M||!["x","y","z"].includes(r)||(L.setAxis(r,!!a),M.bounds&&L.frame(M.bounds))},projectPoint(r,a){return mb(r,a)},projectComponent(r,a){let n=M?.placements.get(String(a));return n?.board?dm(n.board,r,i=>mb(i,a)):null},dispose(){Ub(e)}}):(s.dispose(),null)}function pS(t){if(!M)return;if(t?.schema!==uS)throw new Error(`Unsupported system scene schema: ${t?.schema||"missing"}`);M.baseDescriptor=t,M.harnesses=Array.isArray(t.harnesses)?t.harnesses:[],M.showHarnesses=t.showHarnesses!==!1;let e=M.move.target?(t.occurrences||[]).find(r=>r.path===M.move.target):null;e?!M.move.drag&&rg(M.move.preview,e.pose)&&(M.move.preview=null):(M.move.drag=null,M.move.preview=null,M.move.target=null),M.descriptor=ag();let s=new Set;for(let r of t.assets||[]){s.add(r.assetId);let a=M.boards.get(r.assetId),n=Gp(a,r);if(n!=="create"){a.asset=r,n==="load"&&bb(a,We);continue}a&&pb(r.assetId);let i=sr({key:r.assetId,topology:{},semanticGeometry:{},deferComponents:!0});Object.assign(i,{asset:r,bundleUrl:r.bundleUrl,loadState:"waiting",abort:null}),M.boards.set(r.assetId,i),Fc(r)&&bb(i,We)}for(let r of[...M.boards.keys()])s.has(r)||pb(r);Qs(),dg(),M.move.enabled&&(fa({quiet:!0}),St("sync"))}function pb(t){let e=M.boards.get(t);e?.abort?.abort(),M.boards.delete(t),M.scene.removeAsset(t),e&&(oa(e),e.renderer=null),E===e&&el()}async function bb(t,e){t.loadState="loading",t.abort=new AbortController,await M.loads.run(t.bundleUrl,()=>bS(t,e))}async function bS(t,e){let s=()=>Pe(e)&&M?.boards.get(t.key)===t&&!t.abort.signal.aborted;if(!(!s()||t.loadState!=="loading"))try{let r=await M.loadBundle(t.bundleUrl,t.abort.signal);if(!s())return;t.topology=r.topology||{},t.topology.net_details||(t.topology.net_details=Lb(t.topology)),t.semanticGeometry=r.semanticGeometry||{},t.viewerReadiness=r.readiness||t.semanticGeometry.readiness||{stage:"semantic-ready",progress:100},t.assetCache=r.assetCache||null;let a={};if(!await Eg(t,e,a)||!s())return;t.renderer=M.scene.asset(t.key),t.renderer.setBarrels(Io(t.scene.manifest.barrels,t.scene.manifest.layers)),t.renderer.setHiddenBoardLayers(k.hiddenBoardLayers),t.renderer.setPlaceholdersVisible(k.showPlaceholders),ba(t);let n=await Vb(e,t,a);return s()?(t.scene.runtimeBounds=n||cr(t.scene.manifest.bbox),t.renderer.setBoardBounds(t.scene.runtimeBounds),t.bundleToBoard=Up(t.scene.runtimeBounds),t.loadState="loaded",t.performance=a,Qs(),fl(e,t).catch(i=>console.warn("Failed to load components",i)),{stored:t.analytic?.cacheWrites}):void 0}catch(r){if(!s())return;console.warn(`[prism-semantic-viewer] system board ${t.key} failed to load`,r),t.loadState="failed",t.error=r?.message||String(r),M.scene.removeAsset(t.key),t.renderer=null,E===t&&el(),Qs();return}}function Qs({relabel:t=!0}={}){let e=M?.descriptor;if(!e)return;let s=Ci(),r=new Map((e.assets||[]).map(d=>[d.assetId,d])),a=new Map,n=[],i=new Map((e.occurrences||[]).map(d=>[d.path,d])),o=new Map,c=(d,f=new Set)=>{let p=o.get(d.path);if(p)return p;let y,g=d.parent!=null?i.get(d.parent):null;return g&&g!==d&&!f.has(g.path)?y=Dp(c(g,new Set(f).add(d.path)),d.localMatrix):y=Vp(d.worldMatrix,d.explode,M.explode),o.set(d.path,y),y};for(let d of Kp(e)){let f=c(d);if(d.kind==="entry"&&!d.restricted){if(!d.boundsMm)continue;let x=ii(f,d.boundsMm),A=d.group?null:"loading",S=A?`stand-in:${A}`:null;S&&(M.scene.standIn(S,Zr[A].color),a.has(S)||a.set(S,[]),a.get(S).push({matrix:x,key:d.path,hiddenLayers:[],explode:null})),n.push({occurrence:d,world:f,rendererId:S,board:null,matrix:x,worldBounds:Rt(x,[0,0,0,1,1,1]),standIn:A,child:!1,parent:null,group:!!d.group});continue}let p=d.kind!=="board"&&!d.restricted?gS(d,f):null;if(p){a.has(p.rendererId)||a.set(p.rendererId,[]),a.get(p.rendererId).push({matrix:p.matrix,key:d.path,hiddenLayers:[],explode:null}),n.push({occurrence:d,world:f,rendererId:p.rendererId,board:null,matrix:p.matrix,worldBounds:p.worldBounds,standIn:null,model:!0,child:d.parent!=null,parent:d.parent??null,primitives:p.primitives});continue}if(d.kind==="body"||d.kind==="part")continue;let y=d.assetId?r.get(d.assetId):null,g=d.assetId?M.boards.get(d.assetId):null,u=zp(d,y,g?.loadState),b,h,m,v=y?.bundleToBoard??g?.bundleToBoard;if(!u&&g?.renderer&&v)b=g.key,h=Pc(f,v),m=Rt(h,g.scene.runtimeBounds);else{if(!d.boundsMm)continue;let x=u||"loading";b=`stand-in:${x}`,M.scene.standIn(b,Zr[x].color),h=ii(f,d.boundsMm),m=Rt(h,[0,0,0,1,1,1])}a.has(b)||a.set(b,[]);let w=u?[]:[...M.hiddenLayers.get(d.path)||[]];a.get(b).push({matrix:h,key:d.path,hiddenLayers:w,explode:u?null:rl(g,M.separation.get(d.path)||0)}),n.push({occurrence:d,world:f,rendererId:b,board:u?null:g,matrix:h,worldBounds:m,standIn:u,child:d.parent!=null,parent:d.parent??null})}for(let d of M.scene.assets.keys())a.has(d)||a.set(d,[]);M.scene.setOccurrences(a),M.groups=a;let l=M.placements;if(M.placed=n,M.placements=new Map(n.map(d=>[d.occurrence.path,d])),M.standInKey&&!M.placements.has(M.standInKey)&&(M.standInKey=null),M.bodyKey&&!M.placements.has(M.bodyKey)&&(M.bodyKey=null),t||!l)rE();else for(let d of n)d.label=l.get(d.occurrence.path)?.label;M.bounds=Os(n.map(d=>d.worldBounds)),M.bounds&&(L.sceneRadius=Lt(M.bounds),M.framed||(L.frame(M.bounds),M.snapped||L.snap(),M.snapped=!0,n.some(d=>d.standIn==="loading")||(M.framed=!0)));for(let d of Ue())Oi(d);s!=null&&(M.placements.get(s)?.board===E?k.selectedOccurrence=E.renderer.occurrenceKeys.indexOf(s):el()),sg(),Et()}function gS(t,e){let s=t.model;if(!s?.glbKey)return null;let r=Ft(e,s.matrixMm||nt),a=mu(s,location.href),n=M.models.get(a.key);if(n||mS(a),n?.state==="ready"){let i=Pc(r,hS);return{rendererId:`model:${a.key}`,matrix:i,primitives:n.primitives,worldBounds:Rt(i,n.bounds)}}if(s.boundsMm){M.scene.standIn(hb,fS);let i=ii(r,s.boundsMm);return{rendererId:hb,matrix:i,primitives:null,worldBounds:Rt(i,[0,0,0,1,1,1])}}return null}async function mS({key:t,url:e}){M.models.set(t,{state:"loading"});let s=We;try{let r=await uu(e,{fetchCache:"force-cache"});if(!Pe(s)||!M)return;if(!r.primitives.length)throw new Error("no primitives");let a=M.scene.asset(`model:${t}`);a.model=!0,a.setLodOverride(Ya);let n=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let i of r.primitives){for(let o=0;o<3;o+=1)n[o]=Math.min(n[o],i.bounds[o]),n[o+3]=Math.max(n[o+3],i.bounds[o+3]);a.addPrimitive(i,{kind:"component",layerId:0,material:i.material,color:i.material.baseColor})}a.setBoardBounds(n),M.models.set(t,{state:"ready",bounds:n,primitives:r.primitives})}catch(r){if(!Pe(s)||!M)return;console.warn("[prism-semantic-viewer] model failed",t,r),M.models.set(t,{state:"failed"}),M.onModelError?.(r)}M?.descriptor&&Qs()}function Ci(){return!M||!E.renderer||!Wb()?null:E.renderer.occurrenceKeys[k.selectedOccurrence]??null}function gb(){return M?M.bodyKey??M.standInKey??Ci():null}function Wb(){return!!(k.selectedFeatureId||k.activeNetId||M?.boardSelected)}function Xb(t){if(E===t){M.standInKey=null,M.bodyKey=null;return}let e=qe;qe=!0;try{Xe()}finally{qe=e}M.standInKey=null,M.bodyKey=null,E=t,$e()}function el(){Xe(),E=sr({key:""}),$e()}function yS(t,e){let s=performance.now(),r=Math.max(0,t-Ct),a=Math.min(.05,(t-Ct)/1e3);if(Ct=t,!L)return;if(!rr()){Is(e);return}M.move.stale&&ua(),L.update(a),M.scene.resize(),Ie={layerId:0,viewport:{x:0,y:0,width:K.width,height:K.height},matrix:L.matrix(K.width,K.height,!1),lod:Rg(K.height/Math.min(devicePixelRatio||1,2),!1)};let n=nr(),i=Zb(),o=Ue().filter(d=>d.renderer?.occurrenceCount).length>1?EE:void 0,c=Gg(t,i?SS():""),l=new Map;for(let d of Ue()){let f=Bi(d);zg(i?f:null,d);let p=d.analytic?tg(d):0,y=d.analytic?AS(d,p):eg(d);d.scene.copperRealism!==Zs(d)&&ba(d),d.renderer.setInnerCopperMode(Tg(!k.showBoard||TS(d)||i,f.size>0)),d.renderer.dimCopper=n;let g=d===E;l.set(d.renderer,{activeNetId:g?k.activeNetId:0,selectedFeatureId:g?k.selectedFeatureId:0,time:t/1e3,layerOffsets:y,visibleLayers:d.visible3dLayers,showBoard:k.showBoard&&!i,showComponents:k.showComponents,xray:i,quiet:i&&!f.size,haze:o,xrayParts:i?d.xrayParts:null,highlight:i&&f.size>0,pingAge:c,showPaste:p===0,componentOpacity:i?hl:fe(1-p/.1,0,1),boardOpacity:i?Ug:n?.34:1-p*.72,isolateNet:k.isolateNet,compareMode:!1,compareOffsets:new Map,layerAlphas:null,visibleTileIds:d.visibleTileIds})}M.inputs=l,M.scene.setSelectedOccurrence(E.renderer&&Wb()?E.renderer.occurrenceBase+k.selectedOccurrence:-1),nE(t,l,n,i?c:null)&&(M.scene.render(Ie,d=>l.get(d)||Yb(d,t),{interactive:Re.interactive}),M.scene.host?.prewarmInteractive?.(),Xs(),aE()),tE(),KS();for(let d of Ue())Og(t,d);Yc(r,performance.now()-s),Jc(t),Is(e)}function $b(t){return{activeNetId:0,selectedFeatureId:0,time:t/1e3,visibleLayers:new Set,showBoard:!0,showComponents:!1,componentOpacity:1,boardOpacity:1,isolateNet:!1}}function vS(t){let e=Zb();return{...$b(t),showBoard:!1,showComponents:!0,...e?{xray:e,componentOpacity:hl}:{}}}function Yb(t,e){return t.model?vS(e):$b(e)}function wS(t,e){let s=performance.now();return M.scene.pick(Ie,t,e,r=>M.inputs.get(r)||Yb(r,s))}function xS(t){let e=t.occurrenceKey!=null?M.placements.get(t.occurrenceKey):null;if(!e)return Xe();let s=e.parent!=null?e.occurrence.path:null,a=e.board&&t.featureId&&!M.move.enabled?e:tl(t.occurrenceKey);if(!a)return Xe();if(a.standIn)return Jb(a);if(!a.board){Qb(a),Hc(s);return}let n=a.board;if(k.isolateNet&&!kS(n,a.occurrence.path,t.featureId))return Xe();Xb(n),k.selectedOccurrence=n.renderer.occurrenceKeys.indexOf(a.occurrence.path),t.featureId&&!M.move.enabled?Ns(t.featureId,!0):Hc(s)}function tl(t){let e=t!=null?M?.placements.get(String(t))??null:null,s=new Set;for(;e?.parent&&!s.has(e.parent);)s.add(e.parent),e=M.placements.get(e.parent)??null;return e??null}function MS(t){let e=tl(t);return e?e.standIn?(Jb(e),"stand-in"):e.board?(Xb(e.board),k.selectedOccurrence=E.renderer.occurrenceKeys.indexOf(e.occurrence.path),"board"):(Qb(e),"board"):null}function Jb(t){let e=qe;qe=!0;try{Xe()}finally{qe=e}M.standInKey=t.occurrence.path,M.bodyKey=null,M.move.enabled&&fa(),qe||da?.({kind:"board",sourceContext:"3D",occurrence:t.occurrence.path,standIn:t.standIn})}function Qb(t){if(!M)return;let e=qe;qe=!0;try{Xe()}finally{qe=e}E=sr({key:""}),$e(),M.standInKey=null,M.bodyKey=t.occurrence.path,M.move.enabled&&fa()}function Hc(t=null){let e=M?.bodyKey!=null?M.placements.get(M.bodyKey)??null:null,s=k.selectedOccurrence,r=qe;qe=!0;try{Xe()}finally{qe=r}k.selectedOccurrence=s,M&&(M.bodyKey=e&&!e.standIn?e.occurrence.path:null,M.boardSelected=!e),Pi({kind:"board",sourceContext:"3D"},t)}function kS(t,e,s){let r=Number(t.scene.features.get(Number(s))?.netId)||0;if(!r)return!1;let a=t.renderer.occurrenceKeys.indexOf(e);return a<0?!1:t.renderer.occurrenceEmphasis?.[a]?.has(r)?!0:t===E&&a===k.selectedOccurrence&&r===Number(k.activeNetId)}function mb(t,e){let s=M?.placements.get(String(e));return s?fs(t,s.matrix):null}function Bi(t=E){if(!M)return ca();let e=new Set(t===E?ca():[]);for(let s of t.renderer?.occurrenceEmphasis||[])if(s)for(let r of s.keys())e.add(Number(r));return e}function Zb(){return!!M&&Ue().some(t=>t.analytic&&t.renderer?.stencil&&Bi(t).size>0)}function SS(){return Ue().map(t=>`${t.key}:${[...Bi(t)].sort((e,s)=>e-s).join(",")}`).join("|")}function Oi(t){let e=M.groups.get(t.key)||[],s=new Set;for(let r of t.scene.copperLayers){let a=Number(r.id);e.some(n=>!M.hiddenLayers.get(n.key)?.has(a))&&s.add(a)}if(k.isolateNet){let r=new Set;for(let a of Bi(t))for(let n of gl(a,t))r.add(n);t.visible3dLayers=r.size?new Set([...s].filter(a=>r.has(a))):s}else t.visible3dLayers=s}function sl(t,e){let s=t??(M.groups.get(E.key)||[]).map(r=>r.key);for(let r of s){let a=new Set(M.hiddenLayers.get(String(r))||[]);e(a,M.placements.get(String(r))?.board),M.hiddenLayers.set(String(r),a)}for(let r of Ue()){let a=M.groups.get(r.key)||[];for(let n of a)n.hiddenLayers=[...M.hiddenLayers.get(n.key)||[]];r.renderer.setOccurrenceHiddenLayers(a.map(n=>n.hiddenLayers)),Oi(r)}$e(),Et()}function ES(){let t=Ci();if(t==null||!k.activeNetId)return;let e=gl(k.activeNetId,E);e.size&&sl([t],s=>{s.clear();for(let r of E.scene.copperLayers)e.has(Number(r.id))||s.add(Number(r.id))})}function eg(t){if(t.scene.layerSteps)return t.scene.layerSteps;let e=new Float32Array(256),s=(t.scene.copperLayers.length-1)/2;return t.scene.copperLayers.forEach((r,a)=>{e[Number(r.id)]=s-a}),t.scene.layerSteps=e,e}function tg(t){let e=(M.groups.get(t.key)||[])[0]?.key;return e==null?0:M.separation.get(e)||0}function AS(t,e){let s=rl(t,e)[0],r=`${s}:${t.scene.copperLayers.length}`;if(t.scene.analyticOffsets??=new Float32Array(256),t.scene.analyticOffsetSignature===r)return t.scene.analyticOffsets;let a=eg(t);for(let n=0;n<a.length;n+=1)t.scene.analyticOffsets[n]=a[n]*s;return t.scene.analyticOffsetSignature=r,t.scene.analyticOffsets}function rl(t,e){let s=t?.scene.runtimeBounds,r=s?Math.hypot((s[3]-s[0])*1e3,(s[4]-s[1])*1e3):0;return[e*e*fe(r*.12,8,25)/1e3,e<.0999?1:0,1-e*.72,1]}function TS(t){return(M.groups.get(t.key)||[]).some(e=>(M.separation.get(e.key)||0)>.001)}function IS(t,e){let s=e!=null?[String(e)]:(M.groups.get(E.key)||[]).map(r=>r.key);for(let r of s)M.separation.set(r,t);for(let r of Ue()){let a=M.groups.get(r.key)||[];r.renderer.setOccurrenceExplode(a.map(n=>rl(r,M.separation.get(n.key)||0)))}Et()}function _S(t){if(!M)return;let e=fe(Number(t)||0,0,1);e!==M.explode&&(M.explode=e,Qs({relabel:!1}))}function RS(t){M&&(M.move.snap=qa(t,M.move.snap))}function NS(){return M.placed.map(t=>{let e=M.hiddenLayers.get(t.occurrence.path)||new Set,s=t.board;return{key:t.occurrence.path,name:t.occurrence.label||t.occurrence.displayPath||t.occurrence.path,standIn:t.standIn||null,separation:M.separation.get(t.occurrence.path)||0,layers:s?s.scene.copperLayers.map(r=>({id:Number(r.id),name:String(r.name),color:Li(Fi(r,s)),visible:!e.has(Number(r.id))})):[]}})}function CS(t){return M?(M.emphasisSets=t,sg()):null}function sg(){if(!M)return[];let t=new Map;for(let[n,i]of M.groups)t.set(n,i.map(()=>null));let e=new Map;for(let n of M.groups.values())n.forEach((i,o)=>e.set(i.key,o));M.emphasisBounds=new Map;let s=M.emphasisSets.map(n=>{let i={key:n.key,color:n.color,lit:0,unresolved:[]},o=[];M.emphasisBounds.set(n.key,o);for(let c of n.members){let l=M.placements.get(c.occurrence),d=l?.board;if(!d){let b=l?l.standIn==="loading"||l.standIn==="building"?"loading":l.standIn==="restricted"?"restricted":"not-drawn":"not-drawn";i.unresolved.push({occurrence:c.occurrence,net:c.net,reason:b});continue}let f=ms(d.scene.nets,c.net),p=Number(f?.id)||0;if(!p){i.unresolved.push({occurrence:c.occurrence,net:c.net,reason:"unknown-net"});continue}let y=t.get(d.key),g=e.get(c.occurrence);if(!y||g==null)continue;y[g]=y[g]||new Map,y[g].has(p)||y[g].set(p,n.mark),i.lit+=1;let u=Bs(f.boundsMm);u&&o.push({occurrence:c.occurrence,box:Rt(l.matrix,u)})}return i}),r=M.emphasisSets.length>0;for(let n of Ue())n.renderer.setOccurrenceEmphasis(r&&t.get(n.key)||null,{dimCopper:r});if(k.isolateNet)for(let n of Ue())Oi(n);let a=JSON.stringify(s)!==JSON.stringify(M.emphasisReport);return M.emphasisReport=s,a&&M.onEmphasis?.(s),s}function BS(t=null,e=null){let s=[];for(let[a,n]of M?.emphasisBounds||[])if(!(t!=null&&a!==String(t)))for(let i of n)(e==null||i.occurrence===e)&&s.push(i.box);let r=Os(s);return r?(L.frame(r),!0):!1}function OS(){M?.bounds&&L.frame(M.bounds)}function PS(t){let e=M?.placements.get(String(t));return e&&L.frame(e.worldBounds),!!e}function FS(t){let e=[];for(let r of Array.isArray(t)?t:[]){let a=M?.placements.get(String(r?.occurrence));if(a&&!r?.reference){a.worldBounds&&e.push(a.worldBounds);continue}let n=a?.board?.scene.componentFeatures.get(String(r?.reference)),i=n?a.board.scene.features.get(Number(n.featureId))?.bounds:null;i&&e.push(Rt(a.matrix,i))}let s=Os(e);return s?(L.frame(s),!0):!1}var al=.001,LS=90,yb=["#e5484d","#30a46c","#3e63dd"],Uc=["X","Y","Z"],jS="http://www.w3.org/2000/svg";function rg(t,e){if(!t||!e)return!1;let s=is(t),r=is(e),a=[...s.translationMm,...s.rotation],n=[...r.translationMm,...r.rotation];return a.every((i,o)=>Math.abs(i-n[o])<1e-6)}function DS(){return{allowed:!1,enabled:!1,space:"world",target:null,preview:null,drag:null,snap:{...ns}}}function ag(){let t=M.baseDescriptor;return!t||!M.move.target||!M.move.preview?t:Tu(t,M.move.target,M.move.preview)}function ua(){M.move.stale=!1,M.move.drag&&(Re.dragged=!0),M.baseDescriptor&&(M.descriptor=ag(),Qs({relabel:!1}),dg())}function nl(){let t=M.move.target;return t?M.baseDescriptor?.occurrences.find(e=>e.path===t)??null:null}function ng(){let t=M.move,e=nl();return{allowed:t.allowed,enabled:t.enabled,space:t.space,snap:{...t.snap},dragging:!!t.drag,target:e?{occurrence:e.path,instanceId:e.instanceId,displayPath:e.displayPath,label:e.label,kind:e.kind,restricted:!!e.restricted,pose:is(t.preview??e.pose),source:t.preview?"manual":e.pose?.source??"default",unsaved:!!t.preview}:null}}function St(t){M.onMove?.({phase:t,...ng()})}function US(t){M.move.allowed=!!t,M.move.allowed||ar(),!M.move.allowed&&M.move.enabled&&Mi(!1)}function Mi(t,{space:e}={}){let s=!!t&&M.move.allowed;s!==M.move.enabled&&(s||og(),M.move.enabled=s,e&&(M.move.space=e==="local"?"local":"world"),s&&(M.boardSelected=!0,fa({quiet:!0})),St("mode"))}function ig(t){M.move.space=t==="local"?"local":"world",St("mode")}function il(){return M.bodyKey??M.standInKey??Ci()}function fa({quiet:t=!1}={}){if(!M)return;let e=il(),s=tl(e)?.occurrence.path??e,r=M.move.enabled&&s!=null?Au(M.baseDescriptor,s):null,a=r?.movable===!0&&r.parent==null?r.path:null;a!==M.move.target&&(og(),M.move.target=a,t||St("target"))}function og(){let t=!!M.move.preview;M.move.drag=null,M.move.preview=null,M.move.target=null,t&&ua()}function zS(t){M?.move.target&&(M.move.preview=t?is(t):null,ua(),St("preview"))}function ol(){!M||!M.move.preview&&!M.move.drag||(M.move.drag=null,M.move.preview=null,ua(),St("cancel"))}function GS(){let t=`${M.move.target}/`,e=Os(M.placed.filter(s=>s.occurrence.path===M.move.target||s.occurrence.path.startsWith(t)).map(s=>s.worldBounds));return e?[0,1,2].map(s=>(e[s]+e[s+3])/2/al):null}function us(t){if(!Ie)return null;let e=$a(Ie.matrix,he(t,al),Ie.viewport);if(!e)return null;let s=K.getBoundingClientRect();return[e.x*s.width/K.width,e.y*s.height/K.height]}function KS(){let t=Mt;if(!t)return;let e=M?.move.enabled?nl():null,s=e&&typeof e.move=="object"?e.move:null,r=s?M.move.preview??e.pose:null,a=M?.move.enabled&&e&&Ie?s?.pivot==="origin"?[...r.translationMm]:GS():null,n=a?us(a):null;if(!n){t.toggleAttribute("hidden",!0),M&&(M.gizmo=null);return}t.toggleAttribute("hidden",!1),t.firstChild||VS(t);let{right:i,back:o}=L.basis(),c=us(Ae(a,i)),l=c?Math.hypot(c[0]-n[0],c[1]-n[1]):0;if(!(l>1e-6)){t.toggleAttribute("hidden",!0);return}let d=LS/l,f=e?M.move.preview??e.pose:null,p=f&&(s||M.move.space==="local")?ku(f):go,y=[];p.forEach((u,b)=>{let h=us(Ae(a,he(u,d))),m=t.querySelector(`[data-part="t${b}"]`),v=h&&Math.hypot(h[0]-n[0],h[1]-n[1])>12&&(!s||(s.translate||[]).includes(b));if(m.style.display=v?"":"none",v){let T=m.querySelector("line");T.setAttribute("x1",n[0]),T.setAttribute("y1",n[1]),T.setAttribute("x2",h[0]),T.setAttribute("y2",h[1]),m.querySelector("circle").setAttribute("cx",h[0]),m.querySelector("circle").setAttribute("cy",h[1]),m.querySelector("text").setAttribute("x",h[0]+9),m.querySelector("text").setAttribute("y",h[1]-7)}let w=Iu(u),x=Ze(u,w),A=[];for(let T=0;T<=64;T+=1){let N=T/64*Math.PI*2,_=us(Ae(a,he(Ae(he(w,Math.cos(N)),he(x,Math.sin(N))),d*.7)));_&&A.push(`${_[0].toFixed(1)},${_[1].toFixed(1)}`)}let S=t.querySelector(`[data-part="r${b}"]`);S.setAttribute("points",A.join(" ")),S.style.display=s&&!(s.rotate||[]).includes(b)?"none":"",y.push({axis:u,pxPerMm:h?[(h[0]-n[0])/d,(h[1]-n[1])/d]:[0,0]})});let g=t.querySelector('[data-part="pivot"]');g.setAttribute("cx",n[0]),g.setAttribute("cy",n[1]),M.gizmo={center:n,pivot:a,handles:y,back:o,limits:s}}function VS(t){let e=(s,r)=>{let a=document.createElementNS(jS,s);for(let[n,i]of Object.entries(r))a.setAttribute(n,i);return a};yb.forEach((s,r)=>{let a=e("polyline",{"data-part":`r${r}`,class:"ring",stroke:s,fill:"none"}),n=e("title",{});n.textContent=`Rotate about ${Uc[r]}`,a.append(n),t.append(a)}),yb.forEach((s,r)=>{let a=e("g",{"data-part":`t${r}`,class:"arrow",stroke:s,fill:s}),n=e("title",{});n.textContent=`Move along ${Uc[r]}`;let i=e("text",{stroke:"none"});i.textContent=Uc[r],a.append(n,e("line",{}),e("circle",{r:6}),i),t.append(a)}),t.append(e("circle",{"data-part":"pivot",r:4,class:"pivot"})),t.append(e("text",{"data-part":"readout",class:"readout"})),t.addEventListener("pointerdown",HS),t.addEventListener("pointermove",qS),t.addEventListener("pointerup",XS),t.addEventListener("pointercancel",()=>cg())}function HS(t){let e=t.target.closest?.("[data-part]")?.dataset.part;if(!M||!e||!M.gizmo||!/^[tr][012]$/.test(e))return;let s=nl();if(!s)return;t.preventDefault(),t.stopPropagation();let r=M.gizmo.limits;if(r&&!((e[0]==="t"?r.translate:r.rotate)||[]).includes(Number(e[1])))return;let a=Mt.getBoundingClientRect();M.move.drag={kind:e[0]==="t"?"translate":"rotate",snapDeg:r?.rotateSnapDeg??null,handle:M.gizmo.handles[Number(e[1])],start:[t.clientX-a.left,t.clientY-a.top],startPose:is(M.move.preview??s.pose),hadPreview:!!M.move.preview,center:M.gizmo.center,pivot:M.gizmo.pivot,back:M.gizmo.back,changed:!1};try{Mt.setPointerCapture(t.pointerId)}catch{}}function qS(t){let e=M?.move.drag;if(!e)return;let s=Mt.getBoundingClientRect(),r=[t.clientX-s.left,t.clientY-s.top],a=t.shiftKey,n=mo(M.move.snap),i,o;if(e.kind==="translate"){let c=a?n.fineMm:n.mm,l=vo(wu([r[0]-e.start[0],r[1]-e.start[1]],e.handle.pxPerMm),c);i=Su(e.startPose,e.handle.axis,l),o=`${l>=0?"+":""}${l.toFixed(a||c<1?1:0)} mm`}else{let c=Mu(e.handle.axis,e.back,xu(e.center,e.start,r))*180/Math.PI,l=e.snapDeg??(a?n.fineDeg:n.deg),d=vo(c,l);i=Eu(e.startPose,e.handle.axis,d*Math.PI/180,e.pivot),o=`${d>=0?"+":""}${d.toFixed(0)}\xB0`}e.changed=e.changed||!rg(i,e.startPose),M.move.preview=is(i),WS(o,r),M.move.stale=!0,St("preview")}function WS(t,e){let s=Mt.querySelector('[data-part="readout"]');s.textContent=t,s.setAttribute("x",e[0]+14),s.setAttribute("y",e[1]-10)}function XS(t){let e=M?.move.drag;e&&(Mt.hasPointerCapture?.(t.pointerId)&&Mt.releasePointerCapture(t.pointerId),M.move.drag=null,Mt.querySelector('[data-part="readout"]').textContent="",e.changed?St("commit"):e.hadPreview||ol())}function cg(){let t=M?.move.drag;return t?(M.move.drag=null,M.move.preview=t.hadPreview?t.startPose:null,Mt.querySelector('[data-part="readout"]').textContent="",ua(),St("cancel"),!0):!1}function $S(t,e){let s=M.move;if(e==="escape"){if(Bt&&!Bt.hidden)Bt.hidden=!0;else if(!ar()){if(!cg())if(s.preview)ol();else if(s.enabled)Mi(!1);else return!1}return!0}if(e==="m"&&s.allowed)Mi(!s.enabled);else if(e==="l"&&s.enabled)ig(s.space==="world"?"local":"world");else if(e==="enter"&&s.preview&&!s.drag)St("commit");else if(t.key==="?")lg(!!Bt?.hidden);else if(e==="a")L.frame(M.bounds||gs());else return!1;return!0}function lg(t){Bt&&(Bt.hidden=!t)}function YS(t){M&&(M.showLabels=!!t,_s&&(_s.hidden=!M.showLabels))}function dg(){if(!M)return;let t=Qp(M.baseDescriptor,M.descriptor),e=JSON.stringify([...t]),r=M.signedHarnesses===M.harnesses&&M.signedShown===M.showHarnesses?M.harnessSignature:Jp(M.showHarnesses,M.harnesses);if(M.signedHarnesses=M.harnesses,M.signedShown=M.showHarnesses,r===M.harnessSignature&&e===M.harnessMoved)return;r!==M.harnessSignature&&(M.drawnHarnesses=new Map),M.harnessSignature=r,M.harnessMoved=e,M.showHarnesses||ar(),M.harnessTubes=[];let a=jc;for(let n of M.showHarnesses?eb(M.harnesses,t):[]){let i=M.drawnHarnesses.get(n.harness);(i?.entry!==n||i.used>a)&&(i={entry:n,...ab($p([n]),a)},M.drawnHarnesses.set(n.harness,i)),a-=i.used;for(let o of i.tubes)M.harnessTubes.push(o)}M.scene.setTubes(M.harnessTubes,ug),M.harnessOverlay.signature="",yg(),Re.key=""}var ug=t=>Xp(t,M.harnessEmphasis);function JS({selected:t=[],lit:e=null}={}){M&&(M.harnessEmphasis={selected:new Set(t),lit:e&&new Set(e)},M.scene.setTubeColors(ug),Re.key="")}function QS(t){M&&(M.routeMode=!!t,M.routeMode||(ar(),K?.style.cursor==="grab"&&(K.style.cursor="")))}function fg(t){let{right:e}=L.basis(),s=us(t),r=us(Ae(t,e));return s&&r?Math.hypot(r[0]-s[0],r[1]-s[1]):0}function cl(t){if(!M?.harnessTubes.length||!Ie)return null;let e=K.getBoundingClientRect(),s=M.routeMode?10:5,r=db(M.harnessTubes,[t.clientX-e.left,t.clientY-e.top],us,fg,s);return r?{tube:M.harnessTubes[r.index],pointMm:r.pointMm}:null}function hg(t,e=!1){M&&(Xe(),M.onHarness?.({type:"select",harness:t.harness,kind:t.kind,id:String(t.id),...t.pointMm?{pointMm:[...t.pointMm]}:{},shiftKey:!!e}))}function ll(t,e){M?.onHarness?.({type:"drag",phase:t,...lb(e)})}function pg(t,e){let s=ob({harness:e.harness,target:e,fromMm:e.fromMm,startPx:[t.clientX,t.clientY],basis:L.basis(),pxPerMm:fg(e.fromMm)});return s.pointerId=t.pointerId,s.capture=e.capture||"canvas",M.harnessDrag=s,s}function bg(t){let e=M?.harnessDrag;if(!e)return!1;let s=cb(e,[t.clientX,t.clientY]);return s&&(M.harnessDrag={...s.drag,pointerId:e.pointerId,capture:e.capture}),s&&M.routeMode&&M.move.allowed&&ll(s.phase,M.harnessDrag),!0}function gg(t){let e=t?.capture==="overlay"?la:K;try{t?.pointerId!=null&&e?.hasPointerCapture?.(t.pointerId)&&e.releasePointerCapture(t.pointerId)}catch{}}function mg(t){let e=M?.harnessDrag;if(!e)return!1;if(gg(e),M.harnessDrag=null,M.routeMode&&M.move.allowed&&e.moved)return ll("end",e),!0;let s=e.target.kind==="segment"?{...e.target,harness:e.harness,pointMm:e.fromMm}:{...e.target,harness:e.harness};return hg(s,t.shiftKey),!0}function ar(){let t=M?.harnessDrag;return t?(gg(t),M.harnessDrag=null,t.moved&&M.routeMode&&M.move.allowed&&ll("cancel",t),!0):!1}function ZS(t){!M?.routeMode||!K||(K.style.cursor=cl(t)?"grab":"")}var eE="http://www.w3.org/2000/svg";function pt(t,e={}){let s=document.createElementNS(eE,t);for(let[r,a]of Object.entries(e))s.setAttribute(r,a);return s}function yg(){let t=la;if(!M||!t)return;if(!M.showHarnesses){t.replaceChildren(),t.toggleAttribute("hidden",!0),M.harnessOverlay={signature:"",items:[]};return}let e=JSON.stringify(M.harnesses.map(i=>[i.harness,i.handles??null,i.flags??null]));if(e===M.harnessOverlay.signature)return;let{handles:s,flags:r}=Yp(M.harnesses),a=[],n=[];for(let i of r){let o=pt("g",{class:`harness-flag ${i.kind}`});o.append(pt("circle",{r:15,class:"flag-ring"}));let c=Math.max(26,i.label.length*5.6+10);o.append(pt("rect",{x:20,y:-9,width:c.toFixed(1),height:18,rx:9,class:"flag-pill"}));let l=pt("text",{x:25,y:4,class:"flag-label"});l.textContent=i.label,o.append(l),a.push(o),n.push({key:`flag:${i.harness}:${i.kind}:${i.id}`,atMm:i.atMm,node:o})}for(let i of s){let o=`handle:${i.harness}:${i.kind}:${i.id}`,c=pt("g",{class:`harness-handle ${i.kind}${i.selected?" selected":""}`,"data-harness-handle":o,role:"button"});i.selected&&c.append(pt("circle",{r:11,class:"handle-halo"})),i.kind==="branch-point"?c.append(pt("polygon",{points:"0,-6.5 6.5,0 0,6.5 -6.5,0",class:"handle-body"})):i.kind==="auto"?c.append(pt("circle",{r:6,class:"handle-body auto"})):c.append(pt("circle",{r:6,class:"handle-body"}),pt("circle",{r:2,class:"handle-dot"}));let l=pt("title");l.textContent=i.kind==="waypoint"?"Waypoint":i.kind==="branch-point"?"Branch point":"Automatic breakout",c.append(l),a.push(c),n.push({key:o,harness:i.harness,kind:i.kind,id:i.id,positionMm:i.positionMm,atMm:i.positionMm,node:c})}t.replaceChildren(...a),t.toggleAttribute("hidden",!n.length),M.harnessOverlay={signature:e,items:n}}function tE(){let t=la;if(!t||!M)return;if(!M.showHarnesses){t.toggleAttribute("hidden",!0);return}yg();let e=M.harnessOverlay.items;if(t.toggleAttribute("hidden",!e.length),!(!e.length||!Ie))for(let s of e){let r=us(s.atMm);s.node.style.display=r?"":"none",r&&s.node.setAttribute("transform",`translate(${r[0].toFixed(1)} ${r[1].toFixed(1)})`)}}function sE(){let t=la;t&&(t.addEventListener("pointerdown",e=>{let s=e.target.closest?.("[data-harness-handle]");if(!M||!s)return;let r=M.harnessOverlay.items.find(a=>a.key===s.dataset.harnessHandle);if(!(!r||r.positionMm==null)){e.preventDefault(),e.stopPropagation(),pg(e,{harness:r.harness,kind:r.kind,id:r.id,fromMm:r.positionMm,capture:"overlay"});try{t.setPointerCapture(e.pointerId)}catch{}}}),t.addEventListener("pointermove",e=>{bg(e)&&e.preventDefault()}),t.addEventListener("pointerup",e=>{mg(e)&&e.preventDefault()}),t.addEventListener("pointercancel",()=>ar()))}function rE(){_s&&(M.labelsDrawn=null,_s.replaceChildren(...M.placed.filter(t=>!t.child).map(t=>{let e=document.createElement("div");e.className=`scene-label${t.standIn?` stand-in ${t.standIn}`:""}`;let s=document.createElement("strong");s.textContent=t.occurrence.label||t.occurrence.displayPath||t.occurrence.path,e.append(s);let r=t.standIn?Zr[t.standIn]?.label:"";if(r){let a=document.createElement("span");a.textContent=r,e.append(a)}return t.label=e,e})))}function aE(){if(!_s||!Ie)return;if(_s.hidden=!M.showLabels,!M.showLabels){M.labelsDrawn=null;return}let t=K.getBoundingClientRect(),e=il(),s=`${e}|${t.width}x${t.height}|${Array.prototype.join.call(Ie.matrix,",")}`;if(M.labelsDrawn?.placed===M.placed&&M.labelsDrawn.key===s)return;M.labelsDrawn={placed:M.placed,key:s};let r=t.width/Math.max(1,K.width),a=t.height/Math.max(1,K.height);for(let n of M.placed){if(!n.label)continue;let[i,o,,c,l,d]=n.worldBounds,f=$a(Ie.matrix,[(i+c)/2,(o+l)/2,d],Ie.viewport),p=f&&f.x>=0&&f.y>=0&&f.x<=K.width&&f.y<=K.height;n.label.hidden=!p,p&&(n.label.style.transform=`translate(${(f.x*r).toFixed(1)}px, ${(f.y*a).toFixed(1)}px) translate(-50%, -100%)`),n.label.classList.toggle("selected",e===n.occurrence.path)}}var Re={scene:null,key:"",matrix:new Float32Array(16),at:0,movedAt:0,interactive:!1};function nE(t,e,s,r){let a=Ie.matrix,n=!1;for(let u=0;u<16;u+=1)if(a[u]!==Re.matrix[u]){n=!0;break}let i=!1;if(Re.scene!==M.scene&&(Re.scene=M.scene,i=!0,n=!0),Re.dragged&&(n=!0),Re.dragged=!1,n){let u=!i&&Re.at>0;return Re.matrix.set(a),Re.key="",Re.at=t,u&&(Re.movedAt=t),Re.interactive=u,!0}let o=[K.width,K.height,k.showBoard,k.showComponents,k.isolateNet,k.activeNetId,k.selectedFeatureId,k.selectedOccurrence,M.showLabels,M.explode,s,Zs(),il(),M.scene.tubeVersion];for(let u of M.scene.renderers){let b=e.get(u);o.push(u.version,u.occurrenceCount,u.selectedOccurrence,u.dimCopper,u.standIn?u.boxColor.join(","):"",b?[...b.visibleLayers].join(","):"",b?.layerOffsets?Array.prototype.join.call(b.layerOffsets,","):"")}let c=o.join("|"),l=r==null?!!(s||k.activeNetId||k.selectedFeatureId):r<on,d=c!==Re.key,f=l&&t-Re.at>=jg,p=Re.interactive&&t-Re.movedAt>=Dg;if(!(p||d||f||t-Re.at>Lg))return!1;let g=Re.interactive&&!p&&k.dragging;return Re.interactive=g,Re.key=c,Re.at=t,!0}function vg(t){return{isCurrent(){return Pe(t)},nets:()=>E.scene.nets,quietly(e){qe=!0;try{e()}finally{qe=!1}},takeEcho(e){let s=ph(e,Vc);return Vc=null,s},selectNet:yl,selectFeature:Ns,selectComponent:vl,clearSelection:Xe,anyEmphasis:nr,showNetProbe:ul,restoreVisibility:Sg,isolating:()=>k.isolateNet,isolateLitNets:er,setNetIsolation:ir,setGpuBudget(e){k.gpuBudgetBytes=e;for(let s of M?M.boards.values():[E])s.tiersCheckedAt=0},setStatsOverlay:Cg,stats:Ng,pickAt(e,s){return lm(e,s)},getViewState:wg,setLayerVisible:$g,applyLayerPreset:Yg,setShowBoard:Jg,setShowComponents:Qg,setShowPlaceholders:KE,setRealisticColors:qE,setBoardLayerVisible:HE,setSeparation:Zg,setNavigationSensitivity:em,showNetLayers:ml}}function iE(){ke.depth?.destroy(),Object.assign(ke,{canvas:null,context:null,depth:null,depthView:null,width:0,height:0}),Si.clear(),Ei.clear(),ps=null}function Et(){!wi||Dc||(Dc=!0,queueMicrotask(()=>{Dc=!1,wi?.(wg())}))}function wg(){let t=k.mode==="3d"?E.visible3dLayers:E.desiredCompareLayers;return{mode:k.mode,layers:E.scene.copperLayers.map(e=>({id:Number(e.id),name:String(e.name),color:Li(Fi(e)),visible:t.has(Number(e.id))})),boardLayers:VE(),showBoard:k.showBoard,showComponents:k.showComponents,showPlaceholders:k.showPlaceholders,realisticColors:k.realisticColors,separation:M?M.separation.get(gb())||0:k.separation,navigationSensitivity:k.navigationSensitivity,isolateNet:k.isolateNet,hasNet:!!k.activeNetId||nr(),...M?{boards:NS(),selectedBoard:gb()}:{}}}function Pi(t,e=null){if(M?.move.enabled&&fa(),qe)return;Vc=t;let s=M?.bodyKey??(E.renderer&&!E.renderer.identityOnly?E.renderer.occurrenceKeys[k.selectedOccurrence]:null),r=t&&s!=null?{...t,occurrence:s}:t;da?.(r&&e?{...r,part:e}:r)}function oE(t){let e=E.renderer?.occurrenceKeys.indexOf(String(t))??-1;e>=0&&(k.selectedOccurrence=e)}function dl(t){if(!t||!E.renderer||E.renderer.identityOnly)return t;let e=E.renderer.occurrenceMatrices[k.selectedOccurrence];return e?Rt(e,t):t}function xg(t,e=null){return t?{kind:"net",sourceContext:"3D",netName:String(t.name||""),netUid:String(t.uid||"")||void 0,netCode:Number(t.id||0)||void 0,featureId:Number(e?.id||0)||void 0,uuid:String(e?.sourceUid||"")||void 0}:null}function Mg(t,e=E){if(!t)return null;let s=tr(t),r=String(t.padNumber||t.pin||t.pinNumber||""),a=e.scene.nets.find(n=>Number(n.id)===Number(t.netId||0));if(s&&r)return{kind:"terminal",sourceContext:"3D",reference:s,pin:r,netUid:a?.uid,netName:a?.name,netCode:a?Number(a.id):void 0,uuid:String(t.sourceUid||"")||void 0,featureId:Number(t.id||0)||void 0};if(s){let n=Zc(s,e);return{kind:"component",sourceContext:"3D",reference:s,componentUid:n?.uid,uuid:String(t.sourceUid||"")||void 0,featureId:Number(t.id||0)||void 0}}return xg(a,t)}function kg(){k.showBoard=!0,k.showComponents=!0,Rs(),typeof $e=="function"&&$e()}function nr(){return ca().size>0||!!M?.emphasisSets.length}function ca(){let t=new Set(E.highlightedNetIds);return k.activeNetId&&t.add(Number(k.activeNetId)),t}function ul(){if(E.analytic||M&&Ue().some(t=>t.analytic)){(k.showBoard||k.showComponents)&&(k.savedShowBoard=k.showBoard,k.savedShowComponents=k.showComponents);return}Xl(k),Rs(),typeof $e=="function"&&$e()}function Sg(){$l(k),Rs(),typeof $e=="function"&&$e()}async function Eg(t,e,s={}){let r=t.semanticGeometry.assets?.scene_manifest||t.semanticGeometry.semantic_gltf?.path,a=performance.now();if(t.semanticGeometry.analytic){if(!await dS(t,e,s))return!1}else if(r){if(t.scene.manifestUrl=new URL(r,location.href).toString(),t.scene.manifest=await Ag(t.scene.manifestUrl,t),s.scene_manifest_fetch_parse_ms=performance.now()-a,!Pe(e))return!1;if(t.scene.manifest.schema!=="prism.semantic_gltf_a0")throw new Error(`Unsupported scene schema: ${t.scene.manifest.schema}`)}else t.scene.manifest={schema:"prism.semantic_gltf_partial.a0",bbox:null,layers:[],nets:[],objectFeatures:[],components:[],tiles:[],barrels:[]},s.scene_manifest_fetch_parse_ms=0;a=performance.now(),t.scene.layers=t.scene.manifest.layers||[],t.scene.copperLayers=t.scene.layers.filter(i=>i.role==="copper"||String(i.name).endsWith(".Cu")),t.scene.nets=t.scene.manifest.nets||[];for(let i of t.scene.manifest.objectFeatures||[])t.scene.features.set(Number(i.id),{...i,bounds:Bs(i.boundsMm)});for(let i of t.scene.manifest.components||[])t.scene.componentFeatures.set(i.designator,i),t.scene.features.set(Number(i.featureId),{...i,kind:"component",sourceUid:i.uid,netId:0,bounds:Bs(i.boundsMm)});for(let i of t.scene.manifest.tiles||[])t.scene.tiles.set(i.id,i);s.scene_manifest_index_ms=performance.now()-a;let n=_g(t);for(let i of n)t.compareLayers.add(i),t.desiredCompareLayers.add(i);for(let i of t.scene.copperLayers)t.visible3dLayers.add(Number(i.id));return!0}async function cE(t,e={},s=null){let r=performance.now(),a=E.semanticGeometry.assets?.components_glb,n=typeof navigator<"u"&&typeof navigator.deviceMemory=="number"&&navigator.deviceMemory<=4,i=a&&!E.deferComponents&&!n?Gb(a,E).catch(()=>null):null,o=E.semanticGeometry.analytic?cs.create(K).then(f=>(ls.prewarm(f),f)):null;if(!await Eg(E,t,e)){o&&o.then(f=>f?.dispose?.()).catch(()=>{});return}let c=performance.now();if(E.renderer=o?await o:await cs.create(K),e.webgpu_renderer_create_ms=performance.now()-c,!Pe(t)){E.renderer?.dispose?.(),E.renderer=null;return}E.renderer.setBarrels(Io(E.scene.manifest.barrels,E.scene.manifest.layers)),ba(),c=performance.now();let l=await Vb(t,E,e);if(e.board_fetch_parse_upload_ms=performance.now()-c,!Pe(t)||(E.scene.runtimeBounds=l||cr(E.scene.manifest.bbox),L=new dr(E.scene.runtimeBounds),L.setNavigationSensitivity(k.navigationSensitivity),ia&&(await lE(t),!Pe(t)||(await dE(t),!Pe(t)))))return;c=performance.now(),bl(),nm(),ia&&(e2(),ZE()),tm(),fm(),e.controls_and_bindings_ms=performance.now()-c;let d={"board-ready":"Board ready \xB7 components and semantic layers are still generating","components-ready":"Board and components ready \xB7 semantic layers are still generating","semantic-ready":"WebGPU semantic glTF active"};if(Ii.textContent=d[E.viewerReadiness.stage]||"Loading 3D assets",Is(t),E.semanticGeometry.assets?.components_glb&&!E.deferComponents){let f=performance.now();fl(t,E,i).then(()=>{Pe(t)&&(xb(l),E.renderer?.invalidate?.(),s?.({schema:"prism.semantic_viewer_performance.a0",milestone:"components-loaded",readiness_stage:E.viewerReadiness.stage,elapsed_ms:performance.now()-f,bytes_loaded:E.loadedBytes}))}).catch(()=>{})}else xb(l);c=performance.now(),await new Promise(f=>requestAnimationFrame(f)),e.first_frame_wait_ms=performance.now()-c,e.boot_total_ms=performance.now()-r}async function lE(t=We){let e=E.semanticGeometry.assets?.schematic_native_manifest||E.semanticGeometry.schematic_vector?.path||E.semanticGeometry.schematic_scene?.path,s=E.semanticGeometry.assets?.schematic_manifest||E.semanticGeometry.schematic_world?.path,r=le("[data-workspace=schematic]");if(!e&&!s){r.disabled=!0,r.title="No schematic world assets are available";return}let a=[e,s].filter(Boolean),n=null;for(let o of a)try{W.manifestUrl=new URL(o,location.href).toString();let c=await En.create(Qe,W.manifestUrl);if(!Pe(t))return;D=c,D.setFlowOverlayCanvas(mi);break}catch(c){if(n=c,D=null,o===s)throw c}if(!D)throw n||new Error("Failed to load schematic viewer assets");W.manifest=D.manifest,W.pages=D.pages,W.byId=new Map(W.pages.map(o=>[o.id,o])),k.selectedPageId=W.pages[0]?.id||"",D.selectedPageId=k.selectedPageId,!["native","legacy","webgpu"].includes(String(W.rendererMode).toLowerCase())&&(be=In.create(gi,W.manifestUrl,W.manifest,D.featuresByPage,{onSelect:UE,onBlank:pa,onHighlightNet:qg,onOpenPage:jE,onFallback:o=>{W.domFallbackReason=o,console.warn(o)}}),be.preloadPages(W.pages)),D.preloadOverview()}async function dE(t=We){let e=E.semanticGeometry.assets?.bom||E.semanticGeometry.bom?.path,s=le("[data-workspace=bom]");if(!e){s&&(s.disabled=!0,s.title="No BoM artifact is available");return}try{let r=await Aa.create(yi,new URL(e,location.href).toString(),{onSelectReference:a=>vl(a,!0)});if(!Pe(t))return;gt=r}catch(r){if(!Pe(t))return;console.warn(r),s&&(s.disabled=!0,s.title=r?.message||"BoM artifact could not be loaded")}}async function Ag(t,e=E){if(e.assetCache)return e.assetCache.fetchJson(String(t));let s=await fetch(t,{cache:"default"});if(!s.ok)throw new Error(`Failed to load ${t}: ${s.status}`);return s.json()}var uE=24*1024*1024,As={bytes:0,waiting:null};async function fE(t){for(;;){if(As.bytes===0||As.bytes+t<=uE){As.bytes+=t,As.waiting??=new Promise(e=>requestAnimationFrame(()=>{As.bytes=0,As.waiting=null,e()}));return}await As.waiting}}function hE(t){return Tf(t.position.length/3,t.indices.length)}function Tg(t,e){return t?"all":e?"lit":"none"}function Ig(){return k.mode!=="layer"?E.visible3dLayers:oe.phase==="reveal"?bE(oe.previous,oe.target):E.compareLayers}function _g(t=E){let e=t.scene.copperLayers.map(s=>Number(s.id)).filter(Number.isFinite);return e.length?e.length===1?new Set([e[0]]):new Set([e[0],e[e.length-1]]):new Set}function pE(){let t=E.desiredCompareLayers.size?E.desiredCompareLayers:E.compareLayers;return t.size?new Set([...t].map(Number)):_g()}function bE(...t){let e=new Set;for(let s of t)for(let r of s||[])e.add(Number(r));return e}function gs(t=E){return t.scene.runtimeBounds||cr(t.scene.manifest?.bbox)}function Rg(t,e){let{back:s}=L.basis(),r=!!(e||L.orthographic);return{eye:Ae(L.focus,he(s,L.distance)),orthographic:r,pixelScale:r?t/Math.max(1e-9,L.orthoScale):t/2/Math.tan(L.fov/2)}}function Ng(){if(M)return gE();let t=E.renderer?.cullCounts||{full:0,board:0,body:0,box:0,culled:0},e=!E.renderer||E.renderer.identityOnly;return{occurrences:E.renderer?.occurrenceMatrices.length||0,lod:e?{full:1,board:0,body:0,box:0,culled:0}:{...t},triangles:E.renderer?.frameStats.triangles||0,draws:E.renderer?.frameStats.draws||0,highlightDraws:E.renderer?.frameStats.highlightDraws||0,highlightPixels:E.renderer?.frameStats.highlightPixels||0,gpuMemoryBytes:E.renderer?.gpuMemoryBytes()||0,gpuBreakdown:E.renderer?.gpuMemoryBreakdown()||null,gpuBudgetBytes:k.gpuBudgetBytes,componentTier:E.scene.componentTier,componentEvictions:E.scene.componentEvictions,tileEvictions:E.tileEvictions,visibleTileMisses:E.visibleTileMisses||0,cache:E.assetCache?E.assetCache.summary():{enabled:!1},frameIntervalMs:k.frameIntervalMs,frameIntervalP95Ms:k.frameIntervalP95Ms,frameCpuMs:k.frameCpuMs,frameCpuP95Ms:k.frameCpuP95Ms,fps:k.fps}}function gE(){let t=Ue(),e=t.map(s=>s.scene.componentTier);return{occurrences:M.scene.occurrenceCount||0,lod:M.scene.cullCounts(),triangles:M.scene.frameStats.triangles,draws:M.scene.frameStats.draws,gpuMemoryBytes:M.scene.gpuMemoryBytes(),gpuBreakdown:M.scene.gpuMemoryBreakdown(),gpuBudgetBytes:k.gpuBudgetBytes,componentTier:`${e.filter(s=>s==="loaded").length}/${t.length} loaded`,componentEvictions:t.reduce((s,r)=>s+r.scene.componentEvictions,0),tileEvictions:t.reduce((s,r)=>s+r.tileEvictions,0),visibleTileMisses:t.reduce((s,r)=>s+(r.visibleTileMisses||0),0),cache:t.find(s=>s.assetCache)?.assetCache.summary()||{enabled:!1},frameIntervalMs:k.frameIntervalMs,frameIntervalP95Ms:k.frameIntervalP95Ms,frameCpuMs:k.frameCpuMs,frameCpuP95Ms:k.frameCpuP95Ms,fps:k.fps}}function Cg(t){k.showStats=!!t,aa&&(aa.hidden=!k.showStats),Bg()}function Bg(){if(!aa||!k.showStats)return;let t=Ng(),{full:e,board:s,body:r,box:a,culled:n}=t.lod,i=[["Occurrences",`${t.occurrences} (${e+s+r+a} visible)`],["Detail",`${e} full \xB7 ${s} board \xB7 ${r} body \xB7 ${a} box \xB7 ${n} culled`],["Triangles",t.triangles.toLocaleString()],["Draws",t.draws.toLocaleString()],["GPU memory",`${(t.gpuMemoryBytes/1048576).toFixed(1)} / ${(t.gpuBudgetBytes/1048576).toFixed(0)} MB`],["Components",`${t.componentTier}${t.componentEvictions?` \xB7 ${t.componentEvictions} evicted`:""}`],["Cache",t.cache.enabled?`${t.cache.hits} hits \xB7 ${t.cache.misses} misses \xB7 ${(t.cache.bytes/1048576).toFixed(0)} MB`:"off"],["Frame",`${t.frameIntervalMs.toFixed(1)} ms \xB7 p95 ${t.frameIntervalP95Ms.toFixed(1)}`],["CPU",`${t.frameCpuMs.toFixed(2)} ms \xB7 p95 ${t.frameCpuP95Ms.toFixed(2)}`],["FPS",t.fps.toFixed(0)]];aa.innerHTML=i.map(([o,c])=>`<dt>${o}</dt><dd>${c}</dd>`).join("")}function mE(t,e,s){let r=M.componentDecodes,a=r.get(t);return a||(a={decoded:s(),taken:new Set},r.set(t,a),a.decoded.catch(()=>{r.get(t)===a&&r.delete(t)})),a.taken.add(e),[...M.boards.values()].some(i=>i.bundleUrl===e.bundleUrl&&!a.taken.has(i)&&(i.loadState==="waiting"||i.loadState==="loading"))||r.delete(t),a.decoded}async function fl(t=We,e=E,s=null){let r=e.semanticGeometry.assets?.components_glb;if(!r||e.scene.componentTier!=="idle")return;e.scene.componentTier="loading";let a;try{let d=new URL(r,location.href).toString(),f=async()=>{let p=(s?await s:null)||await(qc(e)?qc(e)(d):fetch(d,{cache:"no-store"}).then(y=>{if(!y.ok)throw new Error(`Failed to load ${d}: ${y.status}`);return y.arrayBuffer()}));return Pe(t)?gu(p,{componentFeatures:e.scene.componentFeatures,zOffset:Number(e.scene.manifest?.componentsZOffsetMm||0)/1e3}):null};if(a=await(M?mE(d,e,f):f()),!a){e.scene.componentTier="idle";return}}catch(d){if(Pe(t)){let f=ql(e.scene.componentFailures,performance.now());e.scene.componentFailures=f.failures,e.scene.componentRetryAt=f.retryAt,e.scene.componentTier="failed"}throw d}if(!Pe(t))return;if(!e.renderer){e.scene.componentTier="idle";return}let{draws:n,byteLength:i,featureBounds:o,componentNodeCounts:c}=a;if(await fE([...n.instanced.map(d=>d.primitive),...n.baked].reduce((d,f)=>d+hE(f),0)),!Pe(t))return;if(!e.renderer){e.scene.componentTier="idle";return}e.scene.componentTier="loaded",e.scene.componentFailures=0,e.scene.componentRetryAt=0,e.loadedBytes+=i;for(let[d,f]of o||[]){let p=e.scene.componentFeatures.get(d);p&&wE(p.featureId,f,e)}for(let[d,f]of c||[])e.scene.componentModelCounts.set(d,f);e.hiddenComponentRequest&&am(e.hiddenComponentRequest),e.xrayKey=null;let l=d=>({kind:"component",layerId:0,material:d.material,color:d.material.baseColor});e.scene.componentEntries=[...e.renderer.addInstancedPrimitives(n.instanced.map(d=>({primitive:d.primitive,placements:d.placements,metadata:l(d.primitive)}))),...n.baked.map(d=>e.renderer.addPrimitive(d,l(d)))]}function qc(t=E){return t.assetCache?e=>t.assetCache.fetchBytes(e):void 0}function Og(t,e=E){if(!e.renderer||t-(e.tiersCheckedAt||0)<250)return;e.tiersCheckedAt=t;let s=e.renderer.cullCounts,r=s.board+s.body>0,a=e.renderer.identityOnly&&!e.deferComponents||!e.renderer.identityOnly&&(s.full>0||r);a&&(e.scene.componentsWantedAt=t),e.scene.componentTier==="failed"&&Wl(t,e.scene.componentFailures,e.scene.componentRetryAt)&&(e.scene.componentTier="idle"),a&&e.scene.componentTier==="idle"&&e.semanticGeometry.assets?.components_glb&&fl(We,e).catch(i=>console.warn("Failed to load components",i));let n=()=>e.renderer.gpuMemoryBytes();e.gpuBytes=n(),!(e.gpuBytes<=k.gpuBudgetBytes)&&e.scene.componentTier==="loaded"&&t-e.scene.componentsWantedAt>oS&&(e.renderer.removeEntries(e.scene.componentEntries),e.scene.componentEntries=[],e.scene.componentTier="idle",e.scene.componentEvictions+=1,e.gpuBytes=n())}var vb=4e-4,wb=5e-5,yE={baseColor:[.62,.7,.8,1],metallic:0,roughness:.8,emissive:[0,0,0]};function xb(t,e=E){if(!e.renderer)return;let s=new Map;for(let i of e.topology.physical_objects||[])i.kind==="footprint_body"&&i.designator&&i.bbox_mm?.length===4&&s.set(i.designator,i);let r=(t?.[5]??8e-4)+wb,a=(t?.[2]??-8e-4)-wb,n=[];for(let i of e.scene.componentFeatures.values()){let o=Number(i.featureId),c=e.scene.features.get(o),l=s.get(i.designator);if(!c||c.bounds||!l)continue;let[d,f,p,y]=l.bbox_mm.map(Number),g=String(l.layer||"").startsWith("B."),u=[d/1e3,-y/1e3,g?a-vb:r,p/1e3,-f/1e3,g?a:r+vb];c.bounds=u,c.placeholder=!0,n.push(vE(u,o))}if(n.length)for(let i of ma(n))e.renderer.addPrimitive(i,{kind:"component",layerId:0,material:i.material,color:i.material.baseColor,opacityScale:.3,translucent:!0,placeholder:!0})}function vE([t,e,s,r,a,n],i){let o=[[[0,0,1],[[t,e,n],[r,e,n],[r,a,n],[t,a,n]]],[[0,0,-1],[[t,a,s],[r,a,s],[r,e,s],[t,e,s]]],[[1,0,0],[[r,e,s],[r,a,s],[r,a,n],[r,e,n]]],[[-1,0,0],[[t,a,s],[t,e,s],[t,e,n],[t,a,n]]],[[0,1,0],[[r,a,s],[t,a,s],[t,a,n],[r,a,n]]],[[0,-1,0],[[t,e,s],[r,e,s],[r,e,n],[t,e,n]]]],c=new Float32Array(72),l=new Float32Array(72),d=new Uint32Array(36);return o.forEach(([f,p],y)=>{p.forEach((u,b)=>{c.set(u,(y*4+b)*3),l.set(f,(y*4+b)*3)});let g=y*4;d.set([g,g+1,g+2,g,g+2,g+3],y*6)}),{position:c,normal:l,netId:new Uint32Array(24),objectFeatureId:new Uint32Array(24).fill(i),indices:d,material:yE,bounds:[t,e,s,r,a,n]}}function wE(t,e,s=E){let r=s.scene.features.get(Number(t));if(!r||!e.length)return;let a=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let n=0;n<e.length;n+=3)a[0]=Math.min(a[0],e[n]),a[1]=Math.min(a[1],e[n+1]),a[2]=Math.min(a[2],e[n+2]),a[3]=Math.max(a[3],e[n]),a[4]=Math.max(a[4],e[n+1]),a[5]=Math.max(a[5],e[n+2]);r.bounds=r.bounds?[Math.min(r.bounds[0],a[0]),Math.min(r.bounds[1],a[1]),Math.min(r.bounds[2],a[2]),Math.max(r.bounds[3],a[3]),Math.max(r.bounds[4],a[4]),Math.max(r.bounds[5],a[5])]:a}function Fi(t,e=E){return Sl(t,e.scene.copperLayers)}var xE=[.55,.35,.16,.78];function Pg(t=E){return El(t.topology?.board?.stackup?.copper_finish)}function ME(t,e=E){return Al(t,e.scene.copperLayers)}var kE=.25;function Zs(t=E){if(!k.realisticColors||k.mode==="layer"||!k.showBoard)return 0;let e=M&&M.boards.get(t.key)===t?tg(t):k.separation;return 1-fe(e/kE,0,1)}function ki(t,e=E){let s=ME(t,e)?Pg(e):or.copper;return Fg(Fi(t,e),s,Zs(e))}function Fg(t,e,s){return t.map((r,a)=>r+(e[a]-r)*s)}function SE(t,e=We){if(e===We&&M&&L){yS(t,e);return}if(e!==We||!E.renderer||!L)return;if(!rr()&&ps){Ct=t,Is(e);return}let s=performance.now(),r=Math.max(0,t-Ct);if(k.workspace==="schematic"&&D){Ct=t;let p=D.visiblePages(),y=be?BE(p):[];D.setDomDetailPageIds(y.map(g=>g.id)),W.visiblePages=D.render(),be?.syncWorldPages(y,D,{activeNetUid:W.activeNetUid}),hm(),Yc(r,performance.now()-s),Jc(t),Is(e);return}let a=Math.min(.05,(t-Ct)/1e3);Ct=t,L.update(a),E.renderer.resize();let n=ra();E.scene.copperRealism!==Zs()&&ba();for(let p of E.renderer.entries)p.layerOffset=n[p.layerId]||0;OE(t),bs=Vg(t);let i=PE(t);Ie={layerId:0,viewport:{x:0,y:0,width:K.width,height:K.height},matrix:L.matrix(K.width,K.height,k.mode==="layer"),lod:Rg(K.height,k.mode==="layer")},E.renderer.selectedOccurrence=k.selectedFeatureId||k.activeNetId?k.selectedOccurrence:-1;let o=ca(),c=o.size>0&&!!E.analytic&&!!E.renderer.stencil&&k.mode==="3d",l=k.mode==="3d"?Gg(t,[...o].sort((p,y)=>p-y).join(",")):1/0;zg(c?o:null),E.renderer.setInnerCopperMode(Tg(!k.showBoard||k.separation>.001||c,o.size>0));let d=k.mode==="3d"?E.visible3dLayers:Ig(),f={panels:[Ie],activeNetId:k.activeNetId,selectedFeatureId:k.selectedFeatureId,time:t/1e3,layerOffsets:n,visibleLayers:d,showBoard:k.showBoard&&!c,showComponents:k.showComponents,showPaste:k.separation===0,componentOpacity:c?hl:fe(1-k.separation/.1,0,1),xrayParts:c?E.xrayParts:null,boardOpacity:c?Ug:o.size?.34:1-k.separation*.72,isolateNet:k.isolateNet,compareMode:k.mode==="layer",compareOffsets:bs,layerAlphas:i,visibleTileIds:k.mode==="3d"?E.visibleTileIds:null,xray:c,highlight:k.mode==="3d"&&(c||!!k.selectedFeatureId),selectionOutline:k.mode==="3d",selectedBox:k.selectedFeatureId&&E.scene.features.get(Number(k.selectedFeatureId))?.bounds||null,pingAge:l};if(ps=f,RE(t,f)){E.renderer.render(f),E.renderer.prewarmInteractive?.(),Xs(),i2();for(let p of Ei)p()}Og(t),Yc(r,performance.now()-s),Jc(t),Is(e)}var Lg=1e3,jg=1e3/30,Dg=24,Ug=.12,hl=.28,EE=.22;function zg(t,e=E){let s=t?`x${[...t].sort((o,c)=>o-c).join(",")}`:"";if(s===e.xrayKey||!e.renderer)return;e.xrayKey=s;let r=rm(e),a=Wi(e.hiddenComponentRequest||[],r).hiddenFeatureIds;if(!t){e.xrayParts=null,e.renderer.setHiddenFeatureIds(a);return}let n=o=>{let c=Hl(r,o,a);e.xrayParts=c.shownFeatureIds,e.renderer.setHiddenFeatureIds(c.hiddenFeatureIds)};n([]);let i=e.analytic;AE(e,t).then(o=>{!e.renderer||e.analytic!==i||e.xrayKey!==s||n(o)}).catch(()=>{})}async function AE(t,e){let s=t.analytic;if(!s?.pack||!s.netIds)return[];let r=t.netPartCache||=new Map,a=new Set;return await Promise.all([...e].map(async n=>{let i=r.get(n);i||(i=TE(s,n),r.set(n,i));for(let o of await i)a.add(o)})),a}async function TE(t,e){let s=t.netIds,r=[];for(let n=0;n<s.length;n+=1)s[n]===e&&r.push(Promise.resolve().then(()=>t.pack.binding(n)).catch(()=>null));let a=new Set;for(let n of await Promise.all(r))n?.refdes&&n.pad_number!==void 0&&n.pad_number!==""&&a.add(String(n.refdes));return a}var di={key:"",at:-1/0};function Gg(t,e){let s=`${e}|${k.selectedFeatureId||0}`;return s!==di.key&&(di.key=s,di.at=s==="|0"?-1/0:t),(t-di.at)/1e3}var Oe={key:"",matrix:new Float32Array(16),tiles:null,at:0,movedAt:0,interactive:!1},ps=null,ke={canvas:null,context:null,depth:null,depthView:null,width:0,height:0},Si=new _n(3e3),Ei=new Set,fi={frames:0,cpuMs:0,gpuMs:0,lastTriangles:0},Mb={cullTiles:!0};function IE(t,e){let s=E.renderer;ke.canvas||(ke.canvas=document.createElement("canvas"),ke.context=ke.canvas.getContext("webgpu")),!(ke.width>=t&&ke.height>=e&&ke.depth)&&(ke.width=Math.max(ke.width,t),ke.height=Math.max(ke.height,e),ke.canvas.width=ke.width,ke.canvas.height=ke.height,ke.context.configure({device:s.device,format:s.format,alphaMode:"opaque"}),ke.depth?.destroy(),ke.depth=s.device.createTexture({label:"inset-depth",size:[ke.width,ke.height],format:s.depthFormat,sampleCount:s.sampleCount,usage:GPUTextureUsage.RENDER_ATTACHMENT}),ke.depthView=ke.depth.createView())}function Kg(){return!!(E.renderer&&ps&&k.workspace==="pcb")}function _E(t,e,s="inset"){if(!Kg())return!1;let r=t.clientWidth,a=t.clientHeight;if(!r||!a)return!1;let n=performance.now(),i=Math.min(devicePixelRatio||1,2),o=Math.round(r*i),c=Math.round(a*i);IE(o,c);let l=Lt(E.scene.runtimeBounds),d=sc(e,r,a,l,e.focusZ??0);Si.record(s,d,n);let f={layerId:0,viewport:{x:0,y:0,width:o,height:c},matrix:d,lod:ps.panels[0].lod},p=ps.visibleTileIds,y=E.renderer.renderInto({colorView:ke.context.getCurrentTexture().createView(),depthView:ke.depthView,width:ke.width,height:ke.height},f,{...ps,panels:[f],visibleTileIds:p,interactive:!1});return t.width!==o&&(t.width=o),t.height!==c&&(t.height=c),t.getContext("2d").drawImage(ke.canvas,0,0,o,c,0,0,o,c),fi.frames+=1,fi.cpuMs+=performance.now()-n,fi.lastTriangles=y.triangles,!0}function RE(t,e){let s=e.panels[0].matrix,r=!1;for(let f=0;f<16;f+=1)if(s[f]!==Oe.matrix[f]){r=!0;break}if(r){let f=Oe.at>0&&k.mode==="3d"&&!e.compareMode;return e.interactive=f,Oe.matrix.set(s),Oe.key="",Oe.at=t,f&&(Oe.movedAt=t),Oe.interactive=f,!0}let a=[K.width,K.height,E.renderer.version,E.renderer.selectedOccurrence,k.workspace,k.mode,e.activeNetId,e.selectedFeatureId,e.showBoard,e.showComponents,e.showPaste,e.componentOpacity,e.boardOpacity,e.isolateNet,E.scene.layerZOffsetSignature,[...e.visibleLayers].join(","),[...e.compareOffsets].map(([f,p])=>`${f}:${p}`).join(";"),e.layerAlphas?[...e.layerAlphas].join(";"):""].join("|"),n=!!(e.activeNetId||E.renderer.emphasizedNetIds.size),o=(e.highlight?e.pingAge<on||!e.xray&&n:!!(n||e.selectedFeatureId))&&t-Oe.at>=jg,c=Oe.interactive&&t-Oe.movedAt>=Dg;if(!(c||o||a!==Oe.key||!NE(e.visibleTileIds,Oe.tiles)||t-Oe.at>Lg))return!1;let d=Oe.interactive&&!c&&k.dragging&&k.mode==="3d"&&!e.compareMode;return e.interactive=d,Oe.interactive=d,Oe.key=a,Oe.tiles=e.visibleTileIds,Oe.at=t,!0}function NE(t,e){if(!t||!e)return t===e;if(t.size!==e.size)return!1;for(let s of t)if(!e.has(s))return!1;return!0}function CE(t){if(!D||!t)return{widthPx:0,heightPx:0,sourcePxPerMm:0,area:0};let e=D.pagePixelWidth(t),s=t.heightMm/Math.max(1e-6,D.scale),r=D.pageSourcePixelsPerMm(t);return{widthPx:e,heightPx:s,sourcePxPerMm:r,area:e*s}}function BE(t){if(!be||!D)return[];let e=t||[],s=Math.max(1,Qe.clientWidth*Qe.clientHeight);return e.map(n=>({page:n,...CE(n)})).filter(n=>n.widthPx>=760&&n.heightPx>=520&&n.area>=s*.36&&n.sourcePxPerMm>=1.25).sort((n,i)=>i.area-n.area).slice(0,1).map(n=>n.page)}function ra(t=E){let e=gs(t),s=Math.hypot((e[3]-e[0])*1e3,(e[4]-e[1])*1e3),r=k.separation*k.separation*fe(s*.12,8,25)/1e3,a=`${k.separation}:${r}:${t.scene.copperLayers.length}`;if(t.scene.layerZOffsetSignature===a)return t.scene.layerZOffsets;let n=t.scene.layerZOffsets;n.fill(0);let i=(t.scene.copperLayers.length-1)/2;return t.scene.copperLayers.forEach((o,c)=>{n[Number(o.id)]=(i-c)*r}),t.scene.layerZOffsetSignature=a,n}function Vg(t){if(k.mode!=="layer")return Ke.key="3d",Ke.current.clear(),new Map;let e=E.scene.copperLayers.filter(b=>E.compareLayers.has(Number(b.id))),s=Math.max(1,e.length),r=K.width/Math.max(1,K.height),a=1;s===2?a=r>=1?2:1:s===3||s===4?a=2:s>4&&(a=Math.ceil(Math.sqrt(s*r)));let n=Math.ceil(s/a),i=gs(),o=i[3]-i[0],c=i[4]-i[1],l=o*1.18,d=c*1.22,f=e.map((b,h)=>{let m=h%a,v=Math.floor(h/a);return{layer:b,layerId:Number(b.id),column:m,row:v,offset:[(m-(a-1)/2)*l,((n-1)/2-v)*d,0]}}),p=`${a}x${n}:${f.map(b=>b.layerId).join(",")}`;if(p!==Ke.key){Ke.key=p,Ke.started=t,Ke.from=new Map(Ke.current);let b=a*o+(a-1)*(l-o),h=n*c+(n-1)*(d-c);L.targetFocus=[(i[0]+i[3])/2,(i[1]+i[4])/2,(i[2]+i[5])/2],L.targetOrthoScale=Math.max(h,b/r)*1.08}let y=fe((t-Ke.started)/420,0,1),g=1-Math.pow(1-y,3),u=new Map;for(let b of f){let h=Ke.from.get(b.layerId)||[0,0,0],m=b.offset.map((v,w)=>h[w]+(v-h[w])*g);u.set(b.layerId,m),Ke.current.set(b.layerId,m)}if(oe.phase==="reveal")for(let b of oe.previous)u.has(Number(b))||u.set(Number(b),oe.previousOffsets.get(Number(b))||[0,0,0]);for(let b of[...Ke.current.keys()])f.some(h=>h.layerId===b)||Ke.current.delete(b);return u}function ha(t){let e=new Set([...t].map(Number));if(!(kb(e,E.desiredCompareLayers)&&oe.phase!=="idle")){if(E.desiredCompareLayers=e,kb(e,E.compareLayers)){oe.phase="idle",oe.previous.clear(),oe.target.clear();return}oe.phase="preload",oe.previous=new Set(E.compareLayers),oe.target=new Set(e),oe.previousOffsets=new Map(Ke.current),oe.started=performance.now()}}function pl({snap:t=!0}={}){k.mode="layer";let e=pE();E.desiredCompareLayers=new Set(e),!E.compareLayers.size&&e.size&&(E.compareLayers=new Set(e)),oe.phase="idle",oe.previous.clear(),oe.target.clear(),Ke.key="",L.setAxis("z",!1),E.renderer?.resize(),bs=Vg(performance.now()),t&&L.snap()}function OE(t){if(!(k.mode!=="layer"||oe.phase==="idle")){if(oe.phase==="preload"){oe.phase="reveal",oe.started=t,oe.previousOffsets=new Map(Ke.current),E.compareLayers=new Set(oe.target),Ke.key="";return}oe.phase==="reveal"&&t-oe.started>=Rb&&(E.compareLayers=new Set(oe.target),oe.phase="idle",oe.previous.clear(),oe.target.clear(),oe.previousOffsets.clear())}}function PE(t){if(k.mode!=="layer"||oe.phase!=="reveal")return null;let e=fe((t-oe.started)/Rb,0,1),s=e*e*(3-2*e),r=new Map;for(let a of oe.previous)r.set(Number(a),oe.target.has(Number(a))?1:1-s);for(let a of oe.target)r.set(Number(a),oe.previous.has(Number(a))?1:s);return r}function kb(t,e){if(t.size!==e.size)return!1;for(let s of t)if(!e.has(s))return!1;return!0}function bl(){if(k.workspace==="schematic"){LE();return}if(k.workspace==="bom"){FE();return}if(k.workspace==="stackup")return;_i.textContent=E.viewerReadiness.stage==="semantic-ready"?"Semantic GLTF A0":"Prism staged 3D",Ri.textContent="Layers",Ni.textContent="Visibility and compare",le('[data-panel="search"] .section-heading span').textContent="Nets, components and pins",le('[data-panel="view"] .section-heading span').textContent="Camera and stackup";let t=`
    <div class="mode-toolbar">
      <button data-mode="layer">PCB</button>
      <button data-mode="3d">3D</button>
    </div>`;$s&&($s.innerHTML=t),bt.innerHTML=`
    ${$s?"":t}
    <div class="layer-presets">
      <button data-preset="all">All</button><button data-preset="none">None</button>
      <button data-preset="outer">Outer</button><button data-preset="inner">Inner</button>
    </div>
    <div class="layer-list"></div>`,De.innerHTML=`
    <label class="control-field"><span>Search</span>
      <input id="entity-search" class="layer-select" type="search" placeholder="Net, component or pin">
      <div id="search-results" class="search-results"></div>
    </label>
    <div class="quick-actions">
      <button id="frame-selection">Frame</button>
      <button id="show-net-layers">Net layers</button>
      <button id="isolate-net" aria-keyshortcuts="I" title="Toggle isolated net view (I)">Isolate</button>
      <button id="clear-selection">Clear</button>
    </div>`,Ve.innerHTML=`
    <div class="toggle-list">
      <label class="toggle-row"><input id="show-board" type="checkbox"><span>Board substrate</span></label>
      <label class="toggle-row"><input id="show-components" type="checkbox"><span>Components</span></label>
    </div>
    <label class="control-field range-field"><span>Stackup separation</span>
      <input id="separation" type="range" min="0" max="1" step="0.002">
    </label>
    <label class="control-field range-field"><span>Pan &amp; orbit sensitivity</span>
      <input id="navigation-sensitivity" type="range" min="0.2" max="2" step="0.05">
    </label>`,$e(),WE()}function FE(){_i.textContent="BoM A0",Ri.textContent="Bill of Materials",Ni.textContent="Grouped procurement view",le('[data-panel="search"] .section-heading span').textContent="Search inside the BoM table",le('[data-panel="view"] .section-heading span').textContent="BoM actions";let t=gt?.payload?.counts||{};bt.innerHTML=`
    <div class="selection-properties">
      <div class="selection-property"><small>Rows</small><strong>${t.rows||0}</strong></div>
      <div class="selection-property"><small>Components</small><strong>${t.components||0}</strong></div>
      <div class="selection-property"><small>DNP</small><strong>${t.dnpComponents||0}</strong></div>
    </div>
    <div class="selection-section">
      <span class="selection-section-title">Columns</span>
      <div class="selection-empty">Primary procurement and thermal columns are shown first. Additional symbol and footprint metadata is available in the row detail panel.</div>
    </div>`,De.innerHTML=`
    <div class="selection-empty">Use the BoM search box in the main view. Reference chips update the shared PCB and schematic selection without changing workspaces.</div>
    <div class="quick-actions">
      <button id="clear-selection">Clear</button>
    </div>`,Ve.innerHTML=`
    <div class="selection-section">
      <span class="selection-section-title">Cross-probing</span>
      <div class="selection-table">
        <div class="selection-row"><span><strong>PCB/Schematic</strong></span><span>Select component</span><span>Highlights matching BoM row</span></div>
        <div class="selection-row"><span><strong>BoM reference</strong></span><span>Click chip</span><span>Holds component selection for PCB and schematic</span></div>
      </div>
    </div>`,De.querySelector("#clear-selection")?.addEventListener("click",Xe)}function LE(){_i.textContent=be?"Schematic SVG DOM":W.manifest?.schema==="prism.schematic_vector_a0"?"Schematic Vector A0":"Schematic World A0",Ri.textContent="Pages",Ni.textContent=`${W.pages.length} hierarchy instances`,le('[data-panel="search"] .section-heading span').textContent="Pages, nets and components",le('[data-panel="view"] .section-heading span').textContent="World navigation",bt.innerHTML=`
    <div class="layer-presets">
      <button data-page-action="world">Fit world</button>
      <button data-page-action="parent">Parent</button>
      <button data-page-action="previous">Previous</button>
      <button data-page-action="next">Next</button>
    </div>
    <div class="page-list">${W.pages.map(t=>`
      <button class="page-row ${t.id===k.selectedPageId?"active":""}" data-page="${t.id}">
        <span>${t.sheetNumber}</span>
        <strong>${H(t.name)}</strong>
        <small>L${t.depth}</small>
      </button>`).join("")}</div>`,De.innerHTML=`
    <label class="control-field"><span>Search</span>
      <input id="entity-search" class="layer-select" type="search" placeholder="Page, net or component">
      <div id="search-results" class="search-results"></div>
    </label>
    <div class="quick-actions">
      <button id="frame-selection">Frame</button>
      <button id="clear-selection">Clear</button>
    </div>`,Ve.innerHTML=`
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
    </div>`,bt.querySelectorAll("[data-page]").forEach(t=>{t.addEventListener("click",()=>Pt(t.dataset.page,!0))}),bt.querySelectorAll("[data-page-action]").forEach(t=>{t.addEventListener("click",()=>hi(t.dataset.pageAction))}),De.querySelector("#entity-search").addEventListener("input",t=>{DE(t.target.value)}),De.querySelector("#frame-selection").addEventListener("click",Wg),De.querySelector("#clear-selection").addEventListener("click",pa),Ve.querySelector("#show-hierarchy").checked=D?.showHierarchy??!0,Ve.querySelector("#show-hierarchy").addEventListener("change",t=>{D.showHierarchy=t.target.checked})}function Pt(t,e){let s=W.byId.get(t);!s||!D||(k.selectedPageId=s.id,k.selectedSchematicFeature=null,D.selectedPageId=s.id,D.selectedFeatureId=0,kt.textContent=JSON.stringify(s,null,2),e&&D.framePage(s),bt.querySelectorAll("[data-page]").forEach(r=>{r.classList.toggle("active",r.dataset.page===s.id)}))}function hi(t){if(!D)return;if(t==="world"){D.frameWorld();return}let e=Math.max(0,W.pages.findIndex(r=>r.id===k.selectedPageId)),s=null;t==="previous"?s=W.pages[(e-1+W.pages.length)%W.pages.length]:t==="next"?s=W.pages[(e+1)%W.pages.length]:t==="parent"&&(s=W.byId.get(W.pages[e]?.parentId)),s&&Pt(s.id,!0)}function jE(t){if(!t||!D)return;if(pa(),t.kind==="page"&&t.pageId){Pt(t.pageId,!0);return}if(t.kind!=="sheet")return;let e=W.pages.find(n=>n.sheetInstancePath===t.sheetInstancePath)||W.byId.get(k.selectedPageId),s=String(t.sheetFile||t.feature?.sheet_file||"").replace(/\\/g,"/"),r=String(t.sheetName||t.feature?.sheet_name||t.feature?.objectId||""),a=W.pages.find(n=>{if(e&&n.parentId&&n.parentId!==e.id)return!1;let i=String(n.sourcePath||"").replace(/\\/g,"/");return s&&i.endsWith(s)||r&&n.name===r})||W.pages.find(n=>{let i=String(n.sourcePath||"").replace(/\\/g,"/");return s&&i.endsWith(s)||r&&n.name===r});a&&Pt(a.id,!0)}function DE(t){let e=De.querySelector("#search-results"),s=t.trim().toLowerCase();if(!s){e.innerHTML="";return}let r=W.pages.filter(n=>`${n.name} ${n.sheetPath}`.toLowerCase().includes(s)).slice(0,8),a=E.scene.nets.filter(n=>String(n.name).toLowerCase().includes(s)).slice(0,8);e.innerHTML=[...r.map(n=>`<button data-page="${n.id}"><b>${H(n.name)}</b><span>Page ${n.sheetNumber}</span></button>`),...a.map(n=>`<button data-schematic-net="${n.id}"><b>${H(n.name)}</b><span>${(W.manifest.netToPages?.[n.uid]||[]).length} pages</span></button>`)].join(""),e.querySelectorAll("[data-page]").forEach(n=>{n.addEventListener("click",()=>Pt(n.dataset.page,!0))}),e.querySelectorAll("[data-schematic-net]").forEach(n=>{n.addEventListener("click",()=>Hg(Number(n.dataset.schematicNet),!0))})}function Hg(t,e){let s=E.scene.nets.find(a=>Number(a.id)===t);if(!s||!D)return;k.activeNetId=t,k.selectedFeatureId=0,k.selectedSchematicFeature=null,D.selectedFeatureId=0,D.selectedFeatureKey="",D.selectedSourceId="",W.activeNetUid=s.uid,D.activeNetUid=s.uid,be?.setHighlightedNet(s.uid),kt.textContent=JSON.stringify(s,null,2),lt();let r=W.manifest.netToPages?.[s.uid]||[];e&&r.length&&Pt(r[0],!0)}function qg(t,e=null){let s=E.scene.nets.find(r=>r.uid===t);s&&(k.activeNetId=Number(s.id),W.activeNetUid=s.uid,D&&(D.activeNetUid=s.uid,D.selectedFeatureId=Number(e?.feature?.id||e?.featureId||0),D.selectedFeatureKey=e?.feature?.stableKey||e?.featureKey||"",D.selectedSourceId=e?.feature?.sourceId||e?.sourceId||""),be?.setHighlightedNet(s.uid),e&&(k.selectedSchematicFeature={...e,pageId:k.selectedPageId}),kt.textContent=JSON.stringify(e?{...e,net:s}:s,null,2),lt())}function pa(){k.activeNetId=0,k.selectedFeatureId=0,k.selectedSchematicFeature=null,W.activeNetUid="",D&&(D.activeNetUid="",D.selectedFeatureId=0,D.selectedFeatureKey="",D.selectedSourceId=""),be?.setSelection(null),be?.setHighlightedNet(""),kt.textContent="No object selected",lt()}function Wg(){let t=W.byId.get(k.selectedPageId);t?D.framePage(t):D.frameWorld()}function UE(t){k.selectedPageId=t.sheetInstancePath&&W.pages.find(r=>r.sheetInstancePath===t.sheetInstancePath)?.id||k.selectedPageId,k.selectedFeatureId=0,k.selectedSchematicFeature={...t,pageId:k.selectedPageId},t.anchor&&(k.selectionAnchor=t.anchor),D&&(D.selectedPageId=k.selectedPageId,D.selectedFeatureId=Number(t.feature?.id||0));let e=t.netUid?E.scene.nets.find(r=>r.uid===t.netUid):null,s=t.reference?E.scene.componentFeatures.get(t.reference):null;s&&(k.selectedFeatureId=Number(s.featureId||0),gt?.setSelectionByReference(t.reference,{scroll:k.workspace==="bom"})),kt.textContent=JSON.stringify({...t,net:e,component:s},null,2),lt()}function zE(t){let{page:e,feature:s}=t;if(!s){k.selectedSchematicFeature=null,D.selectedFeatureId=0,Pt(e.id,!1),lt();return}let r=Number(s.id||0);if(k.selectedPageId=e.id,D.selectedPageId=e.id,D.selectedFeatureId=r,k.selectedSchematicFeature={...s,pageId:e.id},k.selectionAnchor=null,s.netUid){let a=E.scene.nets.find(n=>n.uid===s.netUid);if(a){Hg(Number(a.id),!1),k.selectedSchematicFeature={...s,pageId:e.id},D.selectedFeatureId=r;return}}if(s.reference){let a=E.scene.componentFeatures.get(s.reference);if(a){Ns(Number(a.featureId),!1),k.selectedSchematicFeature={...s,pageId:e.id},D.selectedFeatureId=r;return}}k.activeNetId=0,k.selectedFeatureId=0,D.activeNetUid="",kt.textContent=JSON.stringify({page:e.name,...s},null,2),lt()}function Rs(){let t=k.isolateNet,e=De?.querySelector?.("#isolate-net");e?.classList.toggle("active",t),e?.setAttribute("aria-pressed",String(t));let s=we?.querySelector?.("[data-action=isolate]");s?.classList.toggle("active",t),s?.setAttribute("aria-pressed",String(t));let r=Ve?.querySelector?.("#show-board");r&&(r.checked=k.showBoard);let a=Ve?.querySelector?.("#show-components");a&&(a.checked=k.showComponents),Et()}function GE(){let t=new Set;for(let e of ca())for(let s of gl(e))t.add(s);return t}function gl(t,e=E){let s=new Set,r=e.scene.nets.find(n=>Number(n.id)===Number(t)),a=new Set(e.scene.copperLayers.map(n=>Number(n.id)));for(let n of Object.keys(r?.layerBoundsMm||{})){let i=Number(n);a.has(i)&&s.add(i)}if(!s.size){let n=new Map(e.scene.copperLayers.map(i=>[i.name,Number(i.id)]));for(let i of r?.metrics?.layers||[]){let o=n.get(i);o!=null&&s.add(o)}}return s}function er(){if(M){for(let e of Ue())Oi(e);return}let t=GE();t.size&&(E.visible3dLayers=new Set(t),k.mode==="layer"?ha(t):(E.compareLayers=new Set(t),E.desiredCompareLayers=new Set(t)))}function ir(t){let e=!!(t&&nr()),s=k.isolateNet;if(e&&!k.isolateNet&&!M&&(E.preIsolation3dLayers=new Set(E.visible3dLayers),E.preIsolationCompareLayers=new Set(E.desiredCompareLayers.size?E.desiredCompareLayers:E.compareLayers)),k.isolateNet=e,M)er();else if(k.isolateNet)er();else if(E.preIsolation3dLayers||E.preIsolationCompareLayers){if(E.preIsolation3dLayers&&(E.visible3dLayers=new Set(E.preIsolation3dLayers)),E.preIsolationCompareLayers){let r=new Set(E.preIsolationCompareLayers);k.mode==="layer"?ha(r):(E.compareLayers=r,E.desiredCompareLayers=new Set(r))}E.preIsolation3dLayers=null,E.preIsolationCompareLayers=null}Yl(k,s,e),Rs(),$e()}function $e(){($s||bt).querySelectorAll("[data-mode]").forEach(r=>{let a=r.dataset.mode===k.mode;r.classList.toggle("active",a),r.setAttribute("aria-pressed",String(a))}),Ve.querySelector("#show-board").checked=k.showBoard,Ve.querySelector("#show-components").checked=k.showComponents,Ve.querySelector("#separation").value=k.separation;let t=Ve.querySelector("#navigation-sensitivity");t&&(t.value=k.navigationSensitivity);let e=bt.querySelector(".layer-list"),s=k.mode==="3d"?E.visible3dLayers:E.desiredCompareLayers;e.innerHTML=E.scene.copperLayers.map((r,a)=>`
    <label class="layer-row">
      <input type="checkbox" data-layer="${r.id}" ${s.has(Number(r.id))?"checked":""}>
      <span class="swatch" style="background:${Li(Fi(r))}"></span>
      <span>${H(r.name)}</span><small>${a+1}</small>
    </label>`).join(""),e.querySelectorAll("[data-layer]").forEach(r=>r.addEventListener("change",()=>{$g(Number(r.dataset.layer),r.checked)})),Rs()}function Xg(t){t==="layer"?pl():(k.mode="3d",L.frame(gs()),L.snap(),E.visibleTileIds=new Set),$e()}function $g(t,e,s=null){if(M){let r=Number(t);sl(s==null?null:[s],a=>e?a.delete(r):a.add(r));return}if(k.mode==="3d")e?E.visible3dLayers.add(t):E.visible3dLayers.delete(t),E.renderer?.invalidate?.();else{let r=new Set(E.desiredCompareLayers);e?r.add(t):r.delete(t),ha(r)}$e()}function Yg(t,e=null){if(M){sl(e==null?null:[e],(r,a)=>{let n=a?.scene.copperLayers||[];r.clear(),n.forEach((i,o)=>{t==="all"||t==="outer"&&(o===0||o===n.length-1)||t==="inner"&&o>0&&o<n.length-1||r.add(Number(i.id))})});return}let s=k.mode==="3d"?E.visible3dLayers:new Set;s.clear();for(let[r,a]of E.scene.copperLayers.entries())(t==="all"||t==="outer"&&(r===0||r===E.scene.copperLayers.length-1)||t==="inner"&&r>0&&r<E.scene.copperLayers.length-1)&&s.add(Number(a.id));k.mode==="3d"?E.renderer?.invalidate?.():ha(s),$e()}function Jg(t){Jl(k,t,()=>ir(!1)),Rs()}function Qg(t){k.showComponents=!!t,k.savedShowComponents=k.showComponents,Rs()}function KE(t){k.showPlaceholders=!!t;for(let e of M?Ue():[E])e.renderer?.setPlaceholdersVisible(k.showPlaceholders);Et()}function VE(){let t=new Set((E.scene?.layers||[]).map(r=>String(r.name))),e=new Set(k.hiddenBoardLayers),s=r=>{let a=(E.renderer?.entries||[]).find(i=>i.kind==="board"&&i.boardRole===r),n=a?.color||a?.material?.baseColor;return n?Li(n):rS[r]};return sS.filter(r=>!t.size||t.has(r.name)).map(r=>({...r,color:s(r.role),visible:!e.has(`${r.role}:${r.side}`)}))}function HE(t,e,s){let r=`${t}:${e}`,a=new Set(k.hiddenBoardLayers);s?a.delete(r):a.add(r),k.hiddenBoardLayers=[...a];for(let n of M?Ue():[E])n.renderer?.setHiddenBoardLayers(k.hiddenBoardLayers);Et()}function qE(t){k.realisticColors=!!t;for(let e of M?Ue():[E])ba(e);Et()}function ba(t=E){if(!t.renderer)return;let e=new Map(t.scene.layers.map(s=>[Number(s.id),s]));for(let s of t.renderer.entries)s.kind==="copper"&&(s.color=ki(e.get(Number(s.layerId)),t));t.renderer.copperColors=new Map([...e].map(([s,r])=>[s,ki(r,t)])),t.renderer.invalidate?.(),t.renderer.setBarrelColor(Fg(xE,[...Pg(t).slice(0,3),.78],Zs(t))),t.scene.copperRealism=Zs(t)}function Zg(t,e=null){if(M){IS(fe(Number(t)||0,0,1),e);return}k.separation=fe(Number(t)||0,0,1),Et()}function em(t){let e=Ea(t);k.navigationSensitivity=e,L?.setNavigationSensitivity(e),nS(e);let s=Ve?.querySelector("#navigation-sensitivity");s&&(s.value=e),Et()}function WE(){($s||bt).querySelectorAll("[data-mode]").forEach(e=>e.addEventListener("click",()=>{Xg(e.dataset.mode)})),bt.querySelectorAll("[data-preset]").forEach(e=>e.addEventListener("click",()=>{Yg(e.dataset.preset)})),Ve.querySelector("#show-board").addEventListener("change",e=>{Jg(e.target.checked)}),Ve.querySelector("#show-components").addEventListener("change",e=>{Qg(e.target.checked)}),Ve.querySelector("#separation").addEventListener("input",e=>{Zg(e.target.value)}),Ve.querySelector("#navigation-sensitivity")?.addEventListener("input",e=>{em(e.target.value)}),De.querySelector("#clear-selection").addEventListener("click",Xe),De.querySelector("#isolate-net").addEventListener("click",()=>{ir(!k.isolateNet)}),De.querySelector("#frame-selection").addEventListener("click",Ml),De.querySelector("#show-net-layers").addEventListener("click",ml);let t=De.querySelector("#entity-search");t.addEventListener("input",()=>sm(t.value))}function tm(){Ts(".rail-tab").forEach(t=>t.addEventListener("click",()=>{let e=t.dataset.tab,s=k.activeTab===e&&!Ot.classList.contains("panel-collapsed");k.activeTab=e,Ot.classList.toggle("panel-collapsed",s),Ts(".rail-tab").forEach(r=>{r.classList.toggle("active",!s&&r.dataset.tab===e)}),Ts(".tab-panel").forEach(r=>{r.classList.toggle("active",!s&&r.dataset.panel===e)})}))}function ml(){if(M){ES();return}let t=E.scene.nets.find(r=>Number(r.id)===k.activeNetId);if(!t)return;let e=new Set(t.metrics?.layers||[]),s=k.mode==="3d"?E.visible3dLayers:new Set;s.clear();for(let r of E.scene.copperLayers)e.has(r.name)&&s.add(Number(r.id));k.mode==="3d"?E.renderer?.invalidate?.():ha(s),$e()}function sm(t){let e=De.querySelector("#search-results"),s=t.trim().toLowerCase();if(!s){e.innerHTML="";return}let r=E.scene.nets.filter(n=>String(n.name).toLowerCase().includes(s)).slice(0,8),a=[...E.scene.componentFeatures.values()].filter(n=>!E.hiddenComponents.has(String(n.designator||""))&&`${n.designator} ${n.value} ${n.footprint}`.toLowerCase().includes(s)).slice(0,6);e.innerHTML=[...r.map(n=>`<button data-net="${n.id}"><b>${H(n.name)}</b><span>${H(n.netClass||"")}</span></button>`),...a.map(n=>`<button data-feature="${n.featureId}"><b>${H(n.designator)}</b><span>${H(n.value)}</span></button>`)].join(""),e.querySelectorAll("[data-net]").forEach(n=>{n.addEventListener("click",()=>yl(Number(n.dataset.net),!0))}),e.querySelectorAll("[data-feature]").forEach(n=>{n.addEventListener("click",()=>Ns(Number(n.dataset.feature),!0))})}function yl(t,e){e&&(k.selectionAnchor=null),k.activeNetId=t,k.selectedFeatureId=0;let s=E.scene.nets.find(r=>Number(r.id)===t);k.workspace==="schematic"&&s&&D&&(W.activeNetUid=s.uid,D.activeNetUid=s.uid),ul(),kt.textContent=JSON.stringify(s||{},null,2),lt(),k.isolateNet&&er(),e&&s?.boundsMm&&L.frame(wl(dl(Bs(s.boundsMm)))),Pi(xg(s))}function Ns(t,e=!1){let s=E.scene.features.get(t);if(s?.kind==="component"&&Ta(tr(s),E.hiddenComponents))return;e&&(k.selectionAnchor=null),k.selectedFeatureId=t,k.activeNetId=Number(s?.netId||0);let r=tr(s);r&&gt?.setSelectionByReference(r,{scroll:k.workspace==="bom"});let a=Mg(s);a?.kind==="net"||a?.kind==="terminal"&&k.activeNetId?ul():kg(),kt.textContent=s?JSON.stringify(s,null,2):"No object selected",lt(),k.isolateNet&&k.activeNetId&&er(),e&&s?.bounds&&xl(s),Pi(a)}function vl(t,e=!1){if(Ta(t,E.hiddenComponents))return;let s=E.scene.componentFeatures.get(t);if(gt?.setSelectionByReference(t,{scroll:k.workspace==="bom"}),!s?.featureId)return;kg(),Ns(Number(s.featureId),!1);let r=XE(t);if(r){let{page:a,feature:n}=r;k.selectedPageId=a.id,k.selectedSchematicFeature={...n,pageId:a.id},D&&(D.selectedPageId=a.id,D.selectedFeatureId=Number(n.id||0)),be?.setSelection?.({kind:"component",featureKey:n.stableKey||"",sheetInstancePath:n.sheetInstancePath||a.sheetInstancePath||"",sourceId:n.sourceId||n.uuid||"",reference:t,feature:n,pageId:a.id}),e&&k.workspace==="schematic"&&(Pt(a.id,!0),be?.frameSelection?.())}if(e&&k.workspace==="pcb"){let a=E.scene.features.get(Number(s.featureId));a?.bounds&&xl(a,!0)}lt()}function tr(t){return t?.designator||t?.reference||t?.componentDesignator||""}function rm(t=E){return Vl(t.scene.manifest?.components||[],t.scene.componentModelCounts)}function am(t){E.hiddenComponentRequest=t;let e=Wi(t,rm());E.hiddenComponents=e.hiddenReferences,E.renderer?.setHiddenFeatureIds(e.hiddenFeatureIds),E.xrayKey=null,e.ambiguous.length&&console.warn(`[prism-semantic-viewer] keeping ambiguous components visible: ${e.ambiguous.join(", ")}`),e.unknown.length&&console.warn(`[prism-semantic-viewer] ignoring unknown components: ${e.unknown.join(", ")}`);let s=tr(E.scene.features.get(k.selectedFeatureId));Ta(s,E.hiddenComponents)&&Xe();let r=De.querySelector("input");return r?.value&&sm(r.value),e}function wl(t,e=[...bs.keys()]){if(k.mode!=="layer"||!t)return t;let s=[];for(let r of e){let a=bs.get(Number(r));a&&s.push([t[0]+a[0],t[1]+a[1],0,t[3]+a[0],t[4]+a[1],0])}return s.length?Os(s):t}function xl(t,e=!1){if(!t?.bounds)return;let s=dl(t.bounds),r=e||t.kind==="component"||!!tr(t);if(k.mode==="layer"){let a=E.scene.copperLayers,n=(s[2]+s[5])*.5<0?a[a.length-1]:a[0];L.frame(wl(s,r&&n?[Number(n.id)]:void 0));return}if(r){let n=(s[2]+s[5])*.5<0,i=L.isBelow();n!==i&&L.setAxis("z",n)}L.frame(s)}function XE(t){if(!t||!D?.featuresByPage)return null;let e=W.byId.get(k.selectedPageId),s=[...e?[e]:[],...(W.pages||[]).filter(a=>a.id!==e?.id)],r=a=>{let n=String(a.kind||"").toLowerCase();return n==="component"||n==="symbol_body"||n==="symbol_instance"?0:n==="symbol_reference"?1:n.startsWith("pin")?2:3};for(let a of s){let n=(D.featuresByPage[a.id]||[]).filter(i=>String(i.reference||i.designator||i.componentDesignator||"")===t).sort((i,o)=>r(i)-r(o));if(n.length)return{page:a,feature:n[0]}}return null}function Xe(){k.activeNetId=0,k.selectedFeatureId=0,k.selectedSchematicFeature=null,k.selectionAnchor=null;let t=nr(),e=k.isolateNet;t?e&&er():(e&&ir(!1),Sg()),W.activeNetUid="",D&&(D.activeNetUid=""),be?.setSelection(null),be?.setHighlightedNet(""),kt.textContent="No object selected",gt?.clearSelection?.(),lt(),Pi(null)}function pi(t){return`<div class="selection-properties">${t.map(([e,s])=>`
    <div class="selection-property">
      <small>${H(e)}</small>
      <strong title="${H(String(s))}">${H(String(s))}</strong>
    </div>`).join("")}</div>`}function Ai(t,e,s){return`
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
    </div>`}function $E(t){let s=(E.topology.net_details?.[t.uid]||{}).terminals||[],r=t.metrics||{},a=Number(r.traceLengthMm||0).toFixed(2),n=r.objectCounts?.via||0,i=s.length,c=/^(VCC|VDD|GND|3V3|5V|12V|VIN|POWER)/i.test(t.name)?"#10b981":"#8b5cf6",l=t.netClass||"Default",d=s.length?s.map(f=>`
      <div class="selection-row pin-row-interactive" data-ref="${H(f.designator)}" data-pin="${H(f.pin)}">
        <span class="refdes-col"><strong>${H(f.designator)}</strong></span>
        <span class="pin-col">Pin ${H(f.pin)}</span>
        <span class="val-col" title="${H(f.value||"")}">${H(f.value||"-")}</span>
      </div>`).join(""):'<div class="selection-empty">No connected pin metadata is available.</div>';return`
    ${Ai("Net",t.name,c)}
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
    </div>`}function YE(t,e=null){let s=Zc(t.designator),r=s?s.value:t.value||"Not specified",a=s?s.footprint:t.footprint||"Not specified",n=s?.parameters||{},i=n.Manufacturer||n.Mfr||"",o=n["Manufacturer Part Number"]||n.MPN||n["Part Number"]||"",c=n.kicad_dnp==="true"||n.DNP==="true"||n.kicad_in_bom==="false",l="";(i||o)&&(l=`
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
    ${Ai("Component",t.designator||"Unknown","#3b82f6")}
    <div class="selection-component-dashboard">
      ${c?'<div class="dnp-banner" style="background:#b45309;color:#fff;font-size:9px;font-weight:750;text-align:center;padding:3px;margin-bottom:8px;border-radius:2px;text-transform:uppercase;letter-spacing:0.05em;">DNP (Do Not Populate)</div>':""}
      ${pi([["Value",r],["Footprint",a.split(":").pop()||a]])}
      ${l}
      ${d}
    </div>`}function JE(t,e){let s=String(t.kind||"").toLowerCase(),r=s.startsWith("pin");if(s==="component"||s.includes("symbol"))return`
      ${Ai("Component",t.reference||t.componentDesignator||"Unknown","#3b82f6")}
      ${pi([["Value",t.value||t.componentValue||"Not specified"],["Footprint",t.componentFootprint||t.footprint||"Not specified"],["Library",t.libraryRef||"Not specified"],["UID",t.componentUid||t.uuid||t.sourceId||"Not resolved"]])}
      <div class="selection-section">
        <span class="selection-section-title">Schematic placement</span>
        ${pi([["Page",e?.name||"Unknown"],["Sheet",t.sheetInstancePath||"/"]])}
      </div>`;let n=r?[["Symbol",t.reference||t.designator||"Unknown"],["Value",t.value||t.componentValue||"Not specified"],["Pin",`${t.pinNumber||"-"}${t.pinName?` ${t.pinName}`:""}`],["Net",t.netName||"Not connected"],["PCB Pad",t.pcbPadId||"Not resolved"],["Component UID",t.componentUid||"Not resolved"]]:[["Page",e?.name||"Unknown"],["Kind",t.kind.replaceAll("_"," ")],["Net",t.netName||"Not connected"]];return`
    ${Ai(t.kind.replaceAll("_"," "),t.pinName||t.reference||t.designator||t.text||t.netName||"Schematic object","#3b82f6")}
    ${pi(n)}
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
    </div>`}function lt(){if(Et(),k.workspace==="bom"){we.hidden=!0,we.innerHTML="";return}let t=E.scene.features.get(k.selectedFeatureId),e=t?.kind==="component"?t:null,s=k.workspace==="schematic"?k.selectedSchematicFeature:null,r=s?W.byId.get(s.pageId):null,a=k.activeNetId?E.scene.nets.find(f=>Number(f.id)===k.activeNetId):null;if(!a&&s&&(s.netUid?a=E.scene.nets.find(f=>f.uid===s.netUid):s.netName&&(a=ms(E.scene.nets,s.netName))),!e&&s){let f=s.reference||s.componentDesignator||s.designator;f&&(e=E.scene.componentFeatures.get(f)||{designator:f})}if(!e&&!a&&!s){we.hidden=!0,we.innerHTML="";return}let n="";if(a)n=$E(a);else if(e){let f=s?.kind?.startsWith("pin")?s:null;n=YE(e,f)}else s&&(n=JE(s,r));we.innerHTML=`
    ${n}
    <div class="selection-card-actions">
      ${a?`
        <button type="button" data-action="isolate" aria-keyshortcuts="I" title="Toggle isolated net view (I)" class="${k.isolateNet?"active":""}">Isolate</button>
        <button type="button" data-action="net-layers">Layers</button>
      `:""}
      <button type="button" data-action="frame">Frame selection</button>
    </div>`,we.hidden=!1;let i=k.workspace==="schematic"?Qe:K,o=k.selectionAnchor,c=we.offsetWidth||360,l=we.offsetHeight||330;if(o){let f=Math.max(16,i.clientWidth-c-24),p=Math.max(16,i.clientHeight-l-24);we.style.left=`${fe(o.x+18,16,f)}px`,we.style.top=`${fe(o.y+18,16,p)}px`}else we.style.left="20px",we.style.top="20px";if(we.querySelector(".selection-card-close").addEventListener("click",Xe),we.querySelector("[data-action=frame]").addEventListener("click",Ml),a){let f=we.querySelector("[data-action=isolate]");f&&f.addEventListener("click",()=>{ir(!k.isolateNet)});let p=we.querySelector("[data-action=net-layers]");p&&p.addEventListener("click",ml),we.querySelectorAll(".pin-row-interactive").forEach(y=>{y.addEventListener("click",()=>{let g=y.dataset.ref,u=y.dataset.pin;if(!g)return;let m=((E.topology.net_details?.[a.uid]||{}).terminals||[]).find(w=>w.designator===g&&w.pin===u),v=cS(m);v?Ns(v,!0):vl(g,!0)})})}let d=we.querySelector(".net-ref-interactive");d&&d.addEventListener("click",()=>{let f=d.dataset.netName;if(!f)return;let p=ms(E.scene.nets,f);p&&yl(Number(p.id),!0)})}function Ml(){if(k.workspace==="schematic"){Wg();return}let t=E.scene.features.get(k.selectedFeatureId);if(t?.bounds)xl(t);else{let e=E.scene.nets.find(s=>Number(s.id)===k.activeNetId);e?.boundsMm&&L.frame(wl(dl(Bs(e.boundsMm))))}}function Sb(t){let e=K.getBoundingClientRect(),s=Math.max(1,e.width||K.clientWidth||1),r=Math.max(1,e.height||K.clientHeight||1),a=(t.clientX-e.left)/s*2-1,n=1-(t.clientY-e.top)/r*2;return{ndcX:a,ndcY:n,width:s,height:r}}function bi(){return M&&M.bounds||gs()}function nm(){K.addEventListener("contextmenu",t=>t.preventDefault()),K.addEventListener("pointerdown",t=>{if(M){M.framed=!0;let s=t.button===0&&M.routeMode&&M.move.allowed&&!t.shiftKey?cl(t):null;if(s){pg(t,{harness:s.tube.harness,kind:"segment",id:s.tube.id,fromMm:s.pointMm}),K.setPointerCapture(t.pointerId);return}}if(k.dragging=!0,k.lastX=t.clientX,k.lastY=t.clientY,k.pointerStartX=t.clientX,k.pointerStartY=t.clientY,k.dragMode=k.mode==="layer"||t.shiftKey||t.button!==0?"pan":"orbit",k.dragMode==="orbit"&&L){let{ndcX:e,ndcY:s,width:r,height:a}=Sb(t);L.beginOrbitPivot(e,s,r,a,k.mode==="layer",bi())}else L?.clearOrbitPivot?.();K.setPointerCapture(t.pointerId)}),K.addEventListener("pointermove",t=>{if(M?.harnessDrag&&bg(t))return;if(!k.dragging){ZS(t);return}let e=t.clientX-k.lastX,s=t.clientY-k.lastY;k.lastX=t.clientX,k.lastY=t.clientY,k.dragMode==="pan"?L.pan(e,s,K.clientHeight,k.mode==="layer"):L.orbit(e,s)}),K.addEventListener("pointerup",async t=>{if(M?.harnessDrag){mg(t),K.hasPointerCapture?.(t.pointerId)&&K.releasePointerCapture(t.pointerId);return}k.dragging=!1,L?.clearOrbitPivot?.(),K.releasePointerCapture(t.pointerId),!(Math.hypot(t.clientX-k.pointerStartX,t.clientY-k.pointerStartY)>=3)&&k.clickSelect&&(t.button===0?await Tb(t):t.button===2&&await t2(t))}),K.addEventListener("pointercancel",()=>{ar(),k.dragging=!1,L?.clearOrbitPivot?.()}),K.addEventListener("dblclick",async t=>{k.clickSelect&&(M?.harnessClicked||(await Tb(t),k.selectedFeatureId||k.activeNetId?Ml():L?.frame(bi())))}),K.addEventListener("wheel",t=>{if(!L)return;M&&(M.framed=!0),t.preventDefault();let e=k.mode==="layer",s=t.deltaMode===1?16:t.deltaMode===2?Math.max(1,K.clientHeight):1,r=t.deltaX*s,a=t.deltaY*s,{ndcX:n,ndcY:i,width:o,height:c}=Sb(t),l=bi(),d=l?(l[2]+l[5])*.5:0;if(t.ctrlKey){L.dollyAt(a*3.5,n,i,o,c,e,d);return}if(t.shiftKey||Math.abs(r)>.5&&Math.abs(r)>Math.abs(a)*.35){let f=t.shiftKey&&Math.abs(r)<.5?-a:-r,p=t.shiftKey&&Math.abs(r)<.5?0:-a;L.pan(f,p,K.clientHeight,e)}else L.dollyAt(a,n,i,o,c,e,d)},{passive:!1}),window.addEventListener("keydown",um),QE()}function QE(){let t=!1,e,s,r=0,a=0;we.addEventListener("pointerdown",n=>{if(!n.target.closest(".selection-card-head")||n.target.closest(".selection-card-close"))return;t=!0,we.classList.add("dragging");let o=we.getBoundingClientRect();r=o.left,a=o.top,e=n.clientX,s=n.clientY,we.setPointerCapture(n.pointerId),n.stopPropagation()}),we.addEventListener("pointermove",n=>{if(!t)return;let i=n.clientX-e,o=n.clientY-s,c=k.workspace==="schematic"?Qe:K,l=we.offsetWidth||360,d=we.offsetHeight||330,f=Math.max(16,c.clientWidth-l-24),p=Math.max(16,c.clientHeight-d-24),y=fe(r+i,16,f),g=fe(a+o,16,p);we.style.left=`${y}px`,we.style.top=`${g}px`,k.selectionAnchor={x:y-18,y:g-18},n.stopPropagation()}),we.addEventListener("pointerup",n=>{t&&(t=!1,we.classList.remove("dragging"),we.releasePointerCapture(n.pointerId),n.stopPropagation())})}function ZE(){Ts("[data-workspace]").forEach(t=>{t.addEventListener("click",()=>im(t.dataset.workspace))})}function im(t){if(t==="schematic"&&!D||t==="bom"&&!gt)return;k.workspace=t,Ot.classList.remove("workspace-pcb","workspace-schematic","workspace-bom","workspace-stackup"),Ot.classList.add(`workspace-${t}`),(t==="schematic"&&(k.activeTab==="view"||k.activeTab==="inspect"||k.activeTab==="stats")||t==="bom"||t==="stackup")&&Ti("layers");let e=le('.rail-tab[data-tab="layers"]');e&&(t==="schematic"?(e.textContent="Pages",e.title="Schematic pages"):t==="bom"?(e.textContent="Summary",e.title="BoM summary"):(e.textContent="Layers",e.title="Layers and compare"));let s=t==="schematic",r=t==="bom",a=t==="stackup";if(K.hidden=s||r||a,Qe&&(Qe.hidden=!s),gi&&(gi.hidden=!s||!be),mi&&(mi.hidden=!s),yi&&(yi.hidden=!r),st&&(st.hidden=!a),ve.hidden=s||r||a,Kc&&(Kc.hidden=s||r||a),sa.hidden=s||r||a,na&&(na.hidden=!s),Ts("[data-workspace]").forEach(n=>{n.classList.toggle("active",n.dataset.workspace===t)}),Ii.textContent=r?"Semantic BoM active":s?be?"SVG DOM + WebGPU schematic world active":"WebGPU schematic world active":a?"Layer Stackup active":"WebGPU semantic glTF active",s&&!W.fitted&&(D.resize(),D.frameWorld(),W.fitted=!0),!s&&!r&&!a&&(E.renderer?.resize(),k.mode==="layer"&&pl()),a)try{c2()}catch(n){console.error("Failed to render stackup workspace",n),st&&(st.innerHTML=`
          <div class="selection-empty" style="padding:40px;text-align:center;">
            Stackup view failed to render. ${H(n?.message||String(n))}
          </div>
        `)}bl(),lt()}function e2(){Qe.addEventListener("pointerdown",t=>{be?.worldActive||be?.active||(k.schematicDragging=!0,k.schematicLastX=t.clientX,k.schematicLastY=t.clientY,k.schematicStartX=t.clientX,k.schematicStartY=t.clientY,Qe.setPointerCapture(t.pointerId))}),Qe.addEventListener("pointermove",t=>{if(be?.worldActive||be?.active||!k.schematicDragging||!D)return;let e=t.clientX-k.schematicLastX,s=t.clientY-k.schematicLastY;k.schematicLastX=t.clientX,k.schematicLastY=t.clientY,D.pan(e,s)}),Qe.addEventListener("pointerup",async t=>{if(!(be?.worldActive||be?.active)&&(k.schematicDragging=!1,Qe.releasePointerCapture(t.pointerId),Math.hypot(t.clientX-k.schematicStartX,t.clientY-k.schematicStartY)<3)){let e=await D.pickFeature(t.clientX,t.clientY);e?zE(e):pa()}}),Qe.addEventListener("dblclick",t=>{if(be?.worldActive||be?.active)return;let e=D.hitPage(t.clientX,t.clientY);e&&Pt(e.id,!0)}),Qe.addEventListener("wheel",t=>{be?.worldActive||be?.active||(t.preventDefault(),D.zoom(t.deltaY,t.clientX,t.clientY))},{passive:!1})}function Eb(t,e=11,s=32){let r=fs(t,nt),a=fs([t[0]+1e-4,t[1],t[2]],nt),n=fs([t[0],t[1]+1e-4,t[2]],nt);if(!r||!a||!n)return null;let i=Math.max(Math.hypot(a.x-r.x,a.y-r.y),Math.hypot(n.x-r.x,n.y-r.y))/1e-4;if(!(i>0))return null;let o=e/i,c=[];for(let l=0;l<s;l++){let d=2*Math.PI*l/s,f=fs([t[0]+o*Math.cos(d),t[1]+o*Math.sin(d),t[2]],nt);if(!f)return null;c.push(f)}return{centre:r,ring:c}}function zc(t,e){if(!Ie||!K)return null;let s=K.getBoundingClientRect(),r=(t-s.left)/s.width*2-1,a=1-(e-s.top)/s.height*2;return Nf(Ie.matrix,r,a)}var Ab=0;async function Tb(t){if(!Ie)return;let e=++Ab,s=K.getBoundingClientRect();k.selectionAnchor={x:t.clientX-s.left,y:t.clientY-s.top};let r=await om(t);if(e===Ab){if(M){let a=r.kind==="tube"?r.tube:r.occurrenceKey==null&&r.kind!=="analytic"?cl(t)?.tube:null;M.harnessClicked=!!a,a?hg({harness:a.harness,kind:a.strand?"wire":"segment",id:a.strand??a.id},t.shiftKey):xS(r);return}(r.kind==="feature"||r.kind==="board")&&(k.selectedOccurrence=r.occurrenceIndex),r.featureId?Ns(r.featureId,!0):Xe()}}async function t2(t){if(!Ie||!xi)return;let e=await om(t),s=M?M.placements.get(e.occurrenceKey)?.board:E;if(!s)return;let r=s.scene.features.get(e.featureId),a=tr(r),n=a?Zc(a,s):null;xi({clientX:t.clientX,clientY:t.clientY,reference:a||void 0,value:String(n?.value||r?.value||"")||void 0})}function om(t){let e=K.getBoundingClientRect();return cm((t.clientX-e.left)*K.width/e.width,(t.clientY-e.top)*K.height/e.height)}async function cm(t,e){if(M){let r=await wS(t,e);if(r?.kind!=="analytic"||!r.renderer)return r;let a=Ue().find(i=>i.renderer===r.renderer);if(!a?.analytic)return r;let n=await Zn(a.analytic,r.operationIndex)||await Ic(a.analytic,r.operationIndex,a.scene);return{...r,featureId:n||null}}let s=await s2(t,e);if(s?.kind==="analytic"&&E.analytic){let r=await Zn(E.analytic,s.operationIndex)||await Ic(E.analytic,s.operationIndex,E.scene);return{...s,featureId:r||null}}return s}function s2(t,e){return E.renderer.pick(Ie,t,e,{activeNetId:k.activeNetId,selectedFeatureId:k.selectedFeatureId,layerOffsets:ra(),visibleLayers:k.mode==="3d"?E.visible3dLayers:E.compareLayers,showBoard:k.showBoard,showComponents:k.showComponents,componentOpacity:fe(1-k.separation/.1,0,1),boardOpacity:1-k.separation*.72,isolateNet:k.isolateNet,compareMode:k.mode==="layer",compareOffsets:bs,visibleTileIds:k.mode==="3d"?E.visibleTileIds:null})}async function lm(t,e){if(!Ie||!(M||E.renderer))return null;let s=K.getBoundingClientRect(),r=await cm((t-s.left)*K.width/s.width,(e-s.top)*K.height/s.height),a=M?M.placements.get(r.occurrenceKey)?.board:E,n=r.featureId&&a?Mg(a.scene.features.get(r.featureId),a):null;return{...r,renderer:void 0,selection:n}}function dm(t,e,s){let r=t.scene.componentFeatures.get(String(e)),a=r?t.scene.features.get(Number(r.featureId))?.bounds:null;if(!a)return null;let n=a[2]+a[5]>=0;return s([(a[0]+a[3])/2,(a[1]+a[4])/2,n?a[5]:a[2]])}function fs(t,e){if(!Ie)return null;let s=$a(Ie.matrix,wo(e,t),Ie.viewport);if(!s)return null;let r=K.getBoundingClientRect();return{x:r.left+s.x*r.width/K.width,y:r.top+s.y*r.height/K.height}}function r2(t,e){if(!M||!K)return null;let s=K.getBoundingClientRect(),r=(t-s.left)/s.width*2-1,a=1-(e-s.top)/s.height*2,n=Rf(L,r,a,s.width/Math.max(s.height,1)),i=M.placed.filter(c=>c.primitives&&c.occurrence.pickSurface).map(c=>({key:c.occurrence.path,matrix:c.matrix,primitives:c.primitives})),o=Cf(i,n);return o?{occurrence:o.key,pointMm:o.point.map(c=>c/al),normal:o.normal,toCamera:n.direction.map(c=>-c)}:null}function um(t){if(!rr())return;if(nd(t)){t.key==="Escape"&&t.target instanceof HTMLInputElement&&t.target.blur();return}if(id(t))return;let e=t.key.toLowerCase();if(k.workspace==="schematic"){if(e==="/")t.preventDefault(),Ti("search"),De.querySelector("#entity-search")?.focus();else if(e==="escape")W.activeNetUid?(W.activeNetUid="",k.activeNetId=0,D.activeNetUid="",be?.setHighlightedNet(""),lt()):pa();else if(e==="~"||t.key==="~"){t.preventDefault();let s=k.selectedSchematicFeature?.netUid;s&&(W.activeNetUid===s?(W.activeNetUid="",k.activeNetId=0,D.activeNetUid="",be?.setHighlightedNet("")):qg(s,k.selectedSchematicFeature))}else if(e==="home")D?.frameWorld();else if(e==="[")hi("previous");else if(e==="]")hi("next");else if(e==="n"){t.preventDefault();let s=D?.cycleNetIntrasheetLink(t.shiftKey?-1:1);s?.pageId&&(k.selectedPageId=s.pageId,D.selectedPageId=s.pageId,hm())}else if(t.altKey&&e==="arrowup")hi("parent");else if(t.key.startsWith("Arrow")){t.preventDefault();let s=t.key==="ArrowRight"?32:t.key==="ArrowLeft"?-32:0,r=t.key==="ArrowDown"?32:t.key==="ArrowUp"?-32:0;D?.pan(s,r)}return}if(M&&$S(t,e)){t.preventDefault();return}if(e==="/")t.preventDefault(),Ti("search"),De.querySelector("#entity-search").focus();else if(e==="escape")Xe();else if(e==="i"&&k.workspace==="pcb"&&nr())t.preventDefault(),ir(!k.isolateNet);else if(e==="home")L.frame(bi());else if(e==="`")Cg(!k.showStats);else if(e==="5"&&k.mode==="3d")n2();else if(["x","y","z"].includes(e))L.setAxis(e,t.shiftKey);else if(e==="f")L.flip();else if(e==="r")L.rotateZ(t.shiftKey?-1:1);else if(e===" "){t.preventDefault();let s=E.scene.features.get(k.selectedFeatureId);s?.bounds&&L.setFocus([(s.bounds[0]+s.bounds[3])/2,(s.bounds[1]+s.bounds[4])/2,(s.bounds[2]+s.bounds[5])/2])}else if(t.key.startsWith("Arrow")){t.preventDefault();let s=t.key==="ArrowRight"?32:t.key==="ArrowLeft"?-32:0,r=t.key==="ArrowDown"?32:t.key==="ArrowUp"?-32:0;L.pan(s,r,K.clientHeight,k.mode==="layer")}}function Ti(t){k.activeTab=t,Ot.classList.remove("panel-collapsed"),Ts(".rail-tab").forEach(e=>{e.classList.toggle("active",e.dataset.tab===t)}),Ts(".tab-panel").forEach(e=>{e.classList.toggle("active",e.dataset.panel===t)})}var Wc=NaN,Xc=NaN,$c="",it=null,hs=!1,Js=!1,ta=96,a2={"x:1":"Right (+X)","x:-1":"Left (-X)","y:1":"Back (+Y)","y:-1":"Front (-Y)","z:1":"Top (+Z)","z:-1":"Bottom (-Z)"};function n2(){!L||k.mode==="layer"||L.setOrthographic(!L.orthographic)}function Xs(){if(!ve||!L)return;let t=Math.min(window.devicePixelRatio||1,2),e=Math.round(ta*t),s=it?`${it.axis}:${it.sign}`:"",r=`${t}|${s}|${hs?1:0}|${Js?1:0}`;if(L.azimuth===Wc&&L.polar===Xc&&ve.width===e&&ve.height===e&&r===$c)return;(ve.width!==e||ve.height!==e)&&(ve.width=e,ve.height=e),Wc=L.azimuth,Xc=L.polar,$c=r;let a=ve.getContext("2d");a.setTransform(t,0,0,t,0,0),a.clearRect(0,0,ta,ta);let n=ta/2,i=ta/2,o=31;a.beginPath(),a.arc(n,i,44,0,Math.PI*2),a.fillStyle=Js?"rgba(15, 23, 42, 0.42)":hs?"rgba(15, 23, 42, 0.28)":"rgba(15, 23, 42, 0.14)",a.fill(),a.lineWidth=1,a.strokeStyle=Js||hs?"rgba(226, 232, 240, 0.34)":"rgba(148, 163, 184, 0.22)",a.stroke();let c=L.basis(),l=[{axis:"x",label:"X",color:"#ef4444",vector:[1,0,0]},{axis:"y",label:"Y",color:"#22c55e",vector:[0,1,0]},{axis:"z",label:"Z",color:"#3b82f6",vector:[0,0,1]}],d=[];for(let g of l)for(let u of[-1,1]){let b=g.vector.map(w=>w*u),h=Gc(b,c.right),m=-Gc(b,c.up),v=Gc(b,c.back);d.push({...g,sign:u,depth:v,point:[n+h*o,i+m*o]})}let f=d.sort((g,u)=>g.depth-u.depth),p=!1,y=()=>{p||(p=!0,a.beginPath(),a.arc(n,i,2.5,0,Math.PI*2),a.fillStyle="rgba(226, 232, 240, 0.72)",a.fill())};vi=[];for(let g of f){g.depth>=0&&y();let u=g.sign===1,b=!!(it&&it.axis===g.axis&&it.sign===g.sign),h=fe((g.depth+1)*.5,0,1),m=(u?10.5:8.2)+(b?1.4:0),v=g.point[0]-n,w=g.point[1]-i,x=Math.hypot(v,w);if(x>m*.5&&(u||b||g.depth>.1)){let S=Math.max(0,x-m+1),T=n+v/x*S,N=i+w/x*S;a.save(),a.beginPath(),a.moveTo(n,i),a.lineTo(T,N),a.lineCap="round",a.strokeStyle=g.color,a.lineWidth=u?b?2.8:2.3:1.4,a.globalAlpha=u?.55+h*.45:b?.75:.32*h,a.stroke(),a.restore()}a.save(),a.beginPath(),a.arc(g.point[0],g.point[1],m,0,Math.PI*2),u?(a.globalAlpha=.62+h*.38,a.fillStyle=g.color,a.fill(),a.lineWidth=b?2:1.25,a.strokeStyle=b?"#ffffff":"rgba(15, 23, 42, 0.42)",a.stroke()):(a.globalAlpha=b?.95:.48+h*.42,a.fillStyle=b?g.color:"rgba(15, 23, 42, 0.72)",a.fill(),a.lineWidth=b?2:1.75,a.strokeStyle=b?"#ffffff":g.color,a.stroke()),a.restore();let A=!u&&(b||g.depth>.35);(u||A)&&(a.save(),a.fillStyle="#ffffff",a.font=u?"700 11px Inter, system-ui, -apple-system, sans-serif":"700 9px Inter, system-ui, -apple-system, sans-serif",a.textAlign="center",a.textBaseline="middle",a.globalAlpha=u?.72+h*.28:b?1:.9,a.fillText(u?g.label:`-${g.label}`,g.point[0],g.point[1]+.5),a.restore()),vi.push({...g,radius:m+4})}y()}function Ib(t){let e=ve.getBoundingClientRect(),s=t.clientX-e.left,r=t.clientY-e.top,a=null;for(let n of vi){let i=Math.hypot(s-n.point[0],r-n.point[1]);i>n.radius||(!a||n.depth>a.item.depth+.05||Math.abs(n.depth-a.item.depth)<=.05&&i<a.dist)&&(a={item:n,dist:i})}return a?.item||null}function fm(){if(!ve||ve.dataset.bound==="true")return;ve.dataset.bound="true";let t=!1,e=!1,s=0,r=0,a=0,n=0;ve.addEventListener("pointerenter",()=>{hs=!0,Xs()}),ve.addEventListener("pointerleave",()=>{t||(hs=!1,it=null,ve.classList.remove("axis-hover"),ve.title="Click an axis to align \xB7 drag to orbit",Xs())}),ve.addEventListener("pointerdown",o=>{o.button!==0||!L||(o.stopPropagation(),t=!0,e=!1,s=a=o.clientX,r=n=o.clientY,hs=!0,ve.setPointerCapture?.(o.pointerId))}),ve.addEventListener("pointermove",o=>{if(t&&L){let d=o.clientX-a,f=o.clientY-n;a=o.clientX,n=o.clientY,!e&&Math.hypot(o.clientX-s,o.clientY-r)>=3&&(e=!0,Js=!0,it=null,ve.classList.remove("axis-hover"),ve.classList.add("dragging"),L.clearOrbitPivot(),k.dragging=!0),e&&(M&&(M.framed=!0),k.mode==="layer"?L.pan(d,f,K.clientHeight,!0):L.orbit(d,f));return}let c=Ib(o);(c?.axis!==it?.axis||c?.sign!==it?.sign)&&(it=c?{axis:c.axis,sign:c.sign}:null,ve.classList.toggle("axis-hover",!!c),ve.title=c?`${a2[`${c.axis}:${c.sign}`]} \xB7 click to align, drag to orbit`:"Click an axis to align \xB7 drag to orbit",Xs())});let i=(o,c=!1)=>{if(!t)return;t=!1;let l=e;e=!1,Js=!1,k.dragging=!1,ve.classList.remove("dragging"),ve.hasPointerCapture?.(o.pointerId)&&ve.releasePointerCapture(o.pointerId);let d=ve.getBoundingClientRect(),f=!c&&o.clientX>=d.left&&o.clientX<=d.right&&o.clientY>=d.top&&o.clientY<=d.bottom;if(hs=f,f||(it=null,ve.classList.remove("axis-hover")),!c&&!l&&L){let p=Ib(o);if(p){M&&(M.framed=!0);let y=p.sign<0,g=L.isAlignedWith(p.axis,y);L.setAxis(p.axis,g?!y:y)}}Xs()};ve.addEventListener("pointerup",o=>i(o,!1)),ve.addEventListener("pointercancel",o=>i(o,!0))}function i2(){if(k.mode!=="layer"||!Ie){sa.firstChild&&(sa.textContent="");return}let t=gs(),e=Ig();sa.innerHTML=E.scene.copperLayers.filter(s=>e.has(Number(s.id))).map(s=>{let r=bs.get(Number(s.id))||[0,0,0],a=o2([t[0]+r[0],t[4]+r[1],0],Ie.matrix,K.clientWidth,K.clientHeight);return!a||a[0]<-100||a[0]>K.clientWidth+100||a[1]<-100||a[1]>K.clientHeight+100?"":`<span style="left:${a[0]}px;top:${a[1]}px">${H(s.name)}</span>`}).join("")}function hm(){if(k.workspace!=="schematic"||!D){na.innerHTML="";return}na.innerHTML=W.visiblePages.filter(t=>D.pagePixelWidth(t)>120).map(t=>{let[e,s]=D.worldToScreen(t.worldX+8*D.scale,t.worldY-6*D.scale),r=t.id===k.selectedPageId,n=W.activeNetUid&&t.netUids.includes(W.activeNetUid)?"#18ef52":r?"#3b82f6":"#4b8de8";return`<div class="schematic-page-label" style="left:${e}px;top:${s}px;border-left-color:${n}">
        <strong>${H(t.name)}</strong>
        <small>Page ${t.sheetNumber} &middot; ${t.featureCount.toLocaleString()} features</small>
      </div>`}).join("")}function o2(t,e,s,r){let a=t[0],n=t[1],i=t[2],o=e[0]*a+e[4]*n+e[8]*i+e[12],c=e[1]*a+e[5]*n+e[9]*i+e[13],l=e[3]*a+e[7]*n+e[11]*i+e[15];return Math.abs(l)<1e-8?null:[(o/l*.5+.5)*s,(.5-c/l*.5)*r]}function Gc(t,e){return t[0]*e[0]+t[1]*e[1]+t[2]*e[2]}function Yc(t,e){k.frameSamples.push({intervalMs:t,cpuMs:e}),k.frameSamples.length>180&&k.frameSamples.shift()}function _b(t,e){if(!t.length)return 0;let s=[...t].sort((r,a)=>r-a);return s[Math.min(s.length-1,Math.floor((s.length-1)*e))]}function Jc(t){if(!ui||(k.frames+=1,t-k.fpsAt<=500))return;k.fps=k.frames*1e3/(t-k.fpsAt);let e=k.frameSamples;if(k.frameIntervalMs=e.length?e.reduce((n,i)=>n+i.intervalMs,0)/e.length:0,k.frameCpuMs=e.length?e.reduce((n,i)=>n+i.cpuMs,0)/e.length:0,k.frameIntervalP95Ms=_b(e.map(n=>n.intervalMs),.95),k.frameCpuP95Ms=_b(e.map(n=>n.cpuMs),.95),k.frames=0,k.fpsAt=t,Bg(),k.workspace==="bom"){let n=gt?.payload?.counts||{},i=[["Renderer","BoM DOM table"],["Schema",gt?.payload?.schema||"-"],["Grouped rows",n.rows||0],["Components",n.components||0],["DNP components",n.dnpComponents||0],["Extra columns",gt?.payload?.extraColumns?.length||0],["Frame interval",`${k.frameIntervalMs.toFixed(2)} ms avg / ${k.frameIntervalP95Ms.toFixed(2)} p95`],["CPU frame",`${k.frameCpuMs.toFixed(2)} ms avg / ${k.frameCpuP95Ms.toFixed(2)} p95`],["FPS",k.fps.toFixed(1)]];ui.innerHTML=i.map(([o,c])=>`<dt>${o}</dt><dd>${c}</dd>`).join("");return}let s=k.workspace==="schematic"&&D?D.stats():null,r=k.workspace==="schematic"&&be?be.stats():null,a=k.workspace==="schematic"&&D?be?.active?[["Renderer","SVG DOM schematic detail"],["Pages",W.pages.length],["Mounted pages",r.mountedPages],["Active page",r.activePage],["DOM nodes",r.domNodes.toLocaleString()],["Indexed features",r.indexedFeatures.toLocaleString()],["Indexed nets",r.indexedNets.toLocaleString()],["SVG cache",`${r.cachedSvgPages} pages / ${(r.cachedSvgBytes/1048576).toFixed(1)} MB`],["Selection",`${r.selectionMs.toFixed(1)} ms`],["Active net",E.scene.nets.find(n=>n.uid===W.activeNetUid)?.name||"-"],["Tracking links",`${s.netFlowSegments} total / ${s.netFlowIntrasheetSegments} local`],["Tracking verts",s.netFlowVertices.toLocaleString()],["Mount",`${r.mountMs.toFixed(1)} ms`],["Highlight",`${r.highlightMs.toFixed(1)} ms`],["Fallback",r.fallbackReason||"-"],["Frame interval",`${k.frameIntervalMs.toFixed(2)} ms avg / ${k.frameIntervalP95Ms.toFixed(2)} p95`],["CPU frame",`${k.frameCpuMs.toFixed(2)} ms avg / ${k.frameCpuP95Ms.toFixed(2)} p95`],["FPS",k.fps.toFixed(1)]]:[["Renderer",be?"SVG DOM + WebGPU world":"WebGPU schematic world"],["Pages",W.pages.length],["Visible pages",W.visiblePages.length],["DOM pages",r?r.mountedPages:0],["DOM nodes",r?r.domNodes.toLocaleString():"0"],["Indexed SVG features",r?r.indexedFeatures.toLocaleString():"0"],["SVG cache",r?`${r.cachedSvgPages} pages / ${(r.cachedSvgBytes/1048576).toFixed(1)} MB`:"0 pages"],["JS heap",r?.heapMb?`${r.heapMb.toFixed(1)} MB`:"-"],["Hierarchy links",W.manifest.edges?.length||0],["Selected page",W.byId.get(k.selectedPageId)?.name||"-"],["Active net",E.scene.nets.find(n=>n.uid===W.activeNetUid)?.name||"-"],["Tracking links",`${s.netFlowSegments} total / ${s.netFlowIntrasheetSegments} local`],["Downloaded",`${(D.downloadedBytes/1048576).toFixed(1)} MB`],["Resident vectors",`${(s.residentVectorBytes/1048576).toFixed(1)} MB`],["Vector pages",`${s.vectorChunks} loaded / ${s.vectorLoads} loading`],["Vector draw",`${s.vectorVertices.toLocaleString()} verts / ${s.vectorDrawChunks} chunks`],["Native detail",`${s.nativeDetailPages} pages @ ${s.nativePxPerMm} / ${s.nativeThresholdPxPerMm} px/mm`],["Vector failures",s.failedVectorChunks],["Truncated",s.truncatedVectors],["Frame interval",`${k.frameIntervalMs.toFixed(2)} ms avg / ${k.frameIntervalP95Ms.toFixed(2)} p95`],["CPU frame",`${k.frameCpuMs.toFixed(2)} ms avg / ${k.frameCpuP95Ms.toFixed(2)} p95`],["FPS",k.fps.toFixed(1)]]:[["Renderer","WebGPU semantic glTF"],["Mode",k.mode==="3d"?"3D":"Layer Compare"],["Visible layers",k.mode==="3d"?E.visible3dLayers.size:E.compareLayers.size],["Resident tiles",E.scene.loaded.size],["Loading tiles",E.scene.loading.size],["Failed tiles",E.scene.failed.size],["Triangles",Math.round(E.triangles).toLocaleString()],["Downloaded",`${(E.loadedBytes/1048576).toFixed(1)} MB`],["Resident GLB",`${(E.residentTileBytes/1048576).toFixed(1)} MB`],["Resident GPU",`${(E.residentTileGpuBytes/1048576).toFixed(1)} MB`],["Tile loads",E.tileLoads.toLocaleString()],["Tile evictions",E.tileEvictions.toLocaleString()],["Tile scheduler",`${E.tileSchedulerMs.toFixed(2)} ms`],["Active net",E.scene.nets.find(n=>Number(n.id)===k.activeNetId)?.name||"-"],["Frame interval",`${k.frameIntervalMs.toFixed(2)} ms avg / ${k.frameIntervalP95Ms.toFixed(2)} p95`],["CPU frame",`${k.frameCpuMs.toFixed(2)} ms avg / ${k.frameCpuP95Ms.toFixed(2)} p95`],["FPS",k.fps.toFixed(1)]];ui.innerHTML=a.map(([n,i])=>`<dt>${n}</dt><dd>${i}</dd>`).join("")}function Li(t){return`rgb(${t.slice(0,3).map(e=>Math.round(e*255)).join(" ")})`}function c2(){if(!st)return;let t=E.scene.layers||[];if(!t.length){st.innerHTML='<div class="selection-empty" style="padding:40px;text-align:center;">No stackup information available for this board.</div>';return}let e=t.filter(B=>["copper","dielectric","paste","silkscreen","soldermask"].includes(B.role)),s=E.topology.board?.stackup||{},r=B=>{if(B==null||B==="")return"None";let j=String(B);return H(j.includes(".")?j.split(".").pop():j)},a=(B,j=4)=>{let V=Number(B);return Number.isFinite(V)&&V>0?V.toFixed(j):"-"},n=(B,j=3)=>{let V=Number(B);return Number.isFinite(V)?V.toFixed(j):"-"},i=B=>{if(B==null||B==="")return"No";if(typeof B=="boolean")return B?"Yes":"No";let j=String(B).trim().toLowerCase(),V=j.includes(".")?j.split(".").pop():j;return["0","false","no","n","off","none"].includes(V)?"No":(["1","true","yes","y","on"].includes(V),"Yes")},o=B=>({copper:"Copper",dielectric:"Dielectric",paste:"Paste",silkscreen:"Silkscreen",soldermask:"Solder mask"})[B]||String(B||"Layer"),c=B=>B.role!=="dielectric"?"":B.type==="core"?"Core":B.type==="prepreg"||(B.material||"").toLowerCase().includes("prepreg")?"Prepreg":"Core",l=(B,j=4)=>{let V=Number(B.thickness_mm);return Number.isFinite(V)&&V>0?`${V.toFixed(j)} mm`:"Not specified"},d=B=>{let j=o(B.role),V=String(B.material||"").trim(),ee=V&&V.toLowerCase()!==String(B.role||"").toLowerCase();if(B.role==="dielectric"){let de=[ee?V:"",a(B.epsilon_r,3)!=="-"?`\u03B5r ${a(B.epsilon_r,3)}`:"",a(B.loss_tangent,4)!=="-"?`tan \u03B4 ${a(B.loss_tangent,4)}`:""].filter(Boolean).join(" \xB7 ");return{primary:`${B.name} \xB7 ${c(B)}`,secondary:de}}return{primary:[B.name,j,ee?V:""].filter(Boolean).join(" \xB7 "),secondary:""}},f=0,p=0,y=0,g=0;e.forEach(B=>{g+=B.thickness_mm||0,B.role==="copper"?B.name.toLowerCase().includes("gnd")||B.name.toLowerCase().includes("pwr")||B.name.toLowerCase().includes("plane")?p++:f++:B.role==="dielectric"&&y++});let u=E.scene.copperLayers||[],b=0,h=0,m=0,v=[...(E.scene.manifest?.barrels||[]).filter(B=>B.kind==="via"),...[...E.scene.features.values()].filter(B=>B.kind==="via")],w=Zf(u,v);b=w.counts.thru,h=w.counts.blind,m=w.counts.buried;let x=w.spans,A=30,S=A,T=[],N=new Map(e.map((B,j)=>[B,j])),_=l2(e),I=(B,j)=>{let V=_.get(B.name);if(V!==void 0)return V;let ee=Number(B.stack_index);return Number.isFinite(ee)?ee:j+1e5},C=[...e].sort((B,j)=>{let V=I(B,N.get(B)||0),ee=I(j,N.get(j)||0);return V!==ee?V-ee:(j.z_mm||0)-(B.z_mm||0)});C.forEach(B=>{let j=12;B.role==="dielectric"?j=Math.max(160,Math.min(360,(B.thickness_mm||.1)*140)):B.role==="copper"?j=22:B.role==="soldermask"&&(j=14),T.push({...B,svgY:S,svgHeight:j}),S+=j});let R=800,O=130,P=240,F=O+P+16,G=F+84,Y="";T.forEach(B=>{let j=B.color||"#7f7f7f";B.role==="copper"?j=B.color||"#f97316":B.role==="dielectric"?j="#a98d5c":B.role==="paste"?j="#cbd5e1":B.role==="soldermask"?j="#1b4332":B.role==="silkscreen"&&(j="#e2e8f0");let V=u.findIndex(wm=>wm.name===B.name),ee=d(B),de=B.svgY+B.svgHeight/2,ge=!!ee.secondary&&B.svgHeight>=38,Ne=ge?de-5:de+3,Cs=H(B.id),At=H(B.name),q=Number.isFinite(Number(B.thickness_mm))&&Number(B.thickness_mm)>0,xe=H(q?l(B):"\u2014"),dt=H([ee.primary,ee.secondary,`Thickness ${l(B)}`].filter(Boolean).join("; "));Y+=`
      <g class="stackup-svg-layer" data-layer-id="${Cs}" data-layer-name="${At}">
        <title>${dt}</title>
        <rect x="${O}" y="${B.svgY}" width="${P}" height="${B.svgHeight}" fill="${j}" opacity="0.85" rx="1"/>
        <text x="${O-8}" y="${B.svgY+B.svgHeight/2+3}" fill="var(--muted)" font-size="9px" text-anchor="end" font-weight="700">
          ${B.role==="copper"?V+1:""}
        </text>
        <path class="stackup-layer-dimension" d="M ${F+6} ${B.svgY+1} H ${F} V ${B.svgY+B.svgHeight-1} H ${F+6}" />
        <text class="stackup-layer-thickness" x="${F+10}" y="${de+3}" fill="var(--muted)" font-size="8.5px" font-weight="650">
          ${xe}
        </text>
        <text class="stackup-layer-name" x="${G}" y="${Ne}" fill="var(--foreground)" font-size="9px" font-weight="650">
          ${H(ee.primary)}
        </text>
        ${ge?`<text class="stackup-layer-metadata" x="${G}" y="${de+10}" fill="var(--muted)" font-size="8px">${H(ee.secondary)}</text>`:""}
      </g>
    `});let z="",Q=T.filter(B=>B.role==="copper");x.forEach((B,j)=>{let V=T.find(q=>q.name===B.startName),ee=T.find(q=>q.name===B.endName);if(!V||!ee)return;let de=V.svgY,ge=ee.svgY+ee.svgHeight,Ne=O+(j+1)*P/(x.length+1),Cs=B.type==="thru"?"Thru":B.type==="blind"?"Blind":"Buried",At=`var(--stackup-via-${B.type})`;z+=`
      <g class="stackup-svg-via" data-via-type="${B.type}">
        <title>${Cs}: ${B.startName} \u2192 ${B.endName}</title>
        ${Q.map(q=>q.svgY>=V.svgY&&q.svgY<=ee.svgY?`<rect x="${Ne-5}" y="${q.svgY}" width="10" height="${q.svgHeight}" fill="${At}" rx="0.5" />`:"").join("")}
        <rect x="${Ne-2}" y="${de}" width="4" height="${ge-de}" fill="${At}" opacity="0.95" />
        <rect x="${Ne-.75}" y="${de-1}" width="1.5" height="${ge-de+2}" fill="var(--panel)" opacity="0.9" />
      </g>
    `});let ae=`
    <svg class="stackup-visual-svg" viewBox="0 0 ${R} ${S+10}" width="${R}" height="${S+10}">
      <g class="stackup-svg-column-headings" aria-hidden="true">
        <text x="${F+10}" y="15">Thickness</text>
        <text x="${G}" y="15">Layer / material properties</text>
      </g>
      <g class="stackup-total-dimension" aria-label="Total board thickness ${g.toFixed(4)} millimetres">
        <path d="M 76 ${A} H 68 V ${S} H 76" />
        <text x="68" y="15">Total ${g.toFixed(4)} mm</text>
      </g>
      ${Y}
      ${z}
    </svg>
    <div class="stackup-via-legend" aria-label="Via span legend">
      <span><i data-via-type="thru"></i>Thru</span>
      <span><i data-via-type="blind"></i>Blind</span>
      <span><i data-via-type="buried"></i>Buried</span>
    </div>
  `,X="";C.forEach(B=>{let j="silk";B.role==="copper"?j="copper":B.role==="dielectric"?j="dielectric":B.role==="paste"?j="paste":B.role==="soldermask"&&(j="mask");let V=c(B),ee=H(B.id),de=H(B.name),ge=d(B);X+=`
      <tr data-layer-id="${ee}" data-layer-name="${de}" tabindex="0" aria-label="${H(`${ge.primary}; thickness ${l(B)}`)}">
        <td><strong>${de}</strong></td>
        <td><span class="stackup-badge ${j}">${B.role}</span></td>
        <td>${V||"-"}</td>
        <td>${H(B.material||"-")}</td>
        <td>${B.role==="dielectric"?a(B.epsilon_r,3):"-"}</td>
        <td>${B.role==="dielectric"?a(B.loss_tangent,4):"-"}</td>
        <td>${B.thickness_mm?B.thickness_mm.toFixed(4)+" mm":"-"}</td>
      </tr>
    `});let te="",ne=E.topology.board?.net_classes||[],me=B=>{let j=n(B);return j==="-"?j:`${j} mm`};ne.length?ne.forEach(B=>{te+=`
        <tr>
          <td><strong>${B.name}</strong></td>
          <td>${me(B.track_width)}</td>
          <td>${me(B.clearance)}</td>
          <td>${me(B.diff_pair_width)}</td>
          <td>${me(B.diff_pair_gap)}</td>
          <td>${Number.isFinite(Number(B.via_diameter))?`${n(B.via_drill)}/${n(B.via_diameter)} mm`:"-"}</td>
        </tr>
      `}):te=`
      <tr>
        <td colspan="6" class="selection-empty" style="text-align: center;">No design rules or impedance classes defined.</td>
      </tr>
    `,st.innerHTML=`
    <div class="stackup-header">
      <div class="stackup-header-title">
        <h1>Layer Stackup</h1>
        <p>Board cross-section profile, layer properties & design rules</p>
      </div>
    </div>

    <div class="stackup-workspace-body">
      <div class="stackup-diagram-card">
        <span class="stackup-section-title">Cross-Section Profile</span>
        ${ae}
      </div>
      <aside class="stackup-side-panel">
      <div class="stackup-summary-grid">
        <div class="stackup-summary-card">
          <label>Total Thickness</label>
          <span>${g.toFixed(4)} mm</span>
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
          <span>${b}</span>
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
                ${te}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      </aside>
    </div>
  `;let ue=(B,j)=>{st.querySelectorAll(".stackup-svg-layer").forEach(V=>{let ee=V.dataset.layerId===B;V.classList.toggle("active",ee&&j)}),st.querySelectorAll(".stackup-table tbody tr[data-layer-id]").forEach(V=>{let ee=V.dataset.layerId===B;V.classList.toggle("active",ee&&j)})},ce=B=>{let j=st.querySelector(".stackup-diagram-card"),V=st.querySelector(`.stackup-svg-layer[data-layer-id="${CSS.escape(B)}"]`);if(!j||!V||j.scrollHeight<=j.clientHeight)return;let ee=j.getBoundingClientRect(),de=V.getBoundingClientRect(),ge=j.scrollTop+de.top-ee.top-(j.clientHeight-de.height)/2,Ne=window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;j.scrollTo({top:Math.max(0,ge),behavior:Ne?"auto":"smooth"})},Z=(B,{revealDiagram:j=!1}={})=>{B.forEach(V=>{let ee=()=>{let ge=V.dataset.layerId;ue(ge,!0),j&&ce(ge)},de=()=>ue(null,!1);V.addEventListener("mouseenter",ee),V.addEventListener("mouseleave",de),j&&(V.addEventListener("focus",ee),V.addEventListener("blur",de))})};Z(st.querySelectorAll(".stackup-svg-layer")),Z(st.querySelectorAll(".stackup-table tbody tr[data-layer-id]"),{revealDiagram:!0})}function l2(t){let e=t.filter(a=>a.role==="dielectric");if(!(e.length===1&&e[0]?.name==="Board"))return new Map;let r=new Map;return["F.SilkS","F.Paste","F.Mask","F.Cu","Board","B.Cu","B.Mask","B.Paste","B.SilkS"].forEach((a,n)=>r.set(a,n)),r}function pm({observed:t,intersecting:e,active:s}){return t?!!e:!!s}function bm({shown:t,mounted:e,isCurrent:s}){return!!t&&!!e&&typeof s=="function"&&!s()}function gm(){let t=null;return{begin(){return t?.abort(),t=new AbortController,t},owns(e){return e!==null&&e===t&&!e.signal.aborted},cancel(){t?.abort(),t=null}}}async function mm(t,e,{owner:s,bundleUrl:r,loadBundle:a,now:n=()=>performance.now()}){let i=n(),o={},{signal:c}=e,l=()=>s.owns(e)&&t.isConnected;try{t.renderLoading();let d=n(),{bundle:f,topology:p,semanticGeometry:y,assetCache:g}=await a(r,o,c);if(o.bundle_group_total_ms=n()-d,!l())return;t.renderShell();let u=n(),b=await t.mountViewer({topology:p,semanticGeometry:y,readiness:f.readiness,assetCache:g,signal:c});if(!l()){b?.dispose?.();return}t.publishController(b),o.mount_and_first_frame_ms=n()-u,Object.assign(o,b?.performance||{}),o.reload_to_visible_ms=n()-i,t.emitReady({schema:"prism.semantic_viewer_performance.a0",milestone:"board-visible",readiness_stage:f.readiness?.stage||"semantic-ready",readiness_progress:f.readiness?.progress??100,timings:o})}catch(d){if(!l())return;t.renderError(d),t.emitError(d)}}function d2(){return`
    <style>
      ${Cl}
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
  `}async function u2(t,e=null,s="fetch",r=void 0){let a=performance.now(),n=await fetch(t,{cache:"default",signal:r});if(!n.ok)throw new Error(`Failed to load ${t}: ${n.status}`);let i=await n.json();return e&&(e[`${s}_fetch_parse_ms`]=performance.now()-a,e[`${s}_content_length`]=Number(n.headers.get("content-length")||0)),i}async function ym(t,e,s){let r=new URL(t,document.baseURI).toString(),a=new URL(r).searchParams.get("viewer")||"",n=va.open(),i=await n.peekJson(r).catch(()=>null),o=!!i;i||(i=await u2(r,e,"bundle",s),Ki(i)&&n.store(r,new TextEncoder().encode(JSON.stringify(i)))),e&&(e.bundle_from_cache=o);let c=Ki(i)&&n.enabled?n:null;if(i.schema!==Il)throw new Error(`Unsupported visualizer bundle schema: ${i.schema||"missing"}`);let l={analytic:!0,cache_key:i.cache_key||"",readiness:i.readiness,assets:i.assets||{}};return{bundle:i,topology:{},semanticGeometry:jl(l,r,i,a),assetCache:c}}var ji=class extends HTMLElement{static get observedAttributes(){return["bundle-url","workspace","mode","move-allowed","active"]}constructor(){super(),this.attachShadow({mode:"open"}),this.reloadOwner=gm(),this.reloadQueued=!1,this.reloadSource=null;let e=nc();this.modes=Object.freeze({board:new Nn(e),system:new Cn(e)}),this.mounted=null,this.intersecting=!1,this.visibilityObserver=null}get activeMode(){return this.mounted??(this.systemMode?this.modes.system:this.modes.board)}detachModes(){this.modes.board.detach(),this.modes.system.detach(),this.mounted=null}connectedCallback(){this.#e(),this.queueReload()}disconnectedCallback(){this.visibilityObserver?.disconnect(),this.visibilityObserver=null,this.intersecting=!1,this.reloadOwner.cancel(),this.detachModes(),this.reloadSource=null}#e(){this.visibilityObserver||typeof IntersectionObserver!="function"||(this.visibilityObserver=new IntersectionObserver(e=>{let s=e[e.length-1];s&&(this.intersecting=s.isIntersecting,s.isIntersecting&&this.queueReload())}),this.visibilityObserver.observe(this))}get shown(){return pm({observed:!!this.visibilityObserver,intersecting:this.intersecting,active:this.getAttribute("active")==="true"})}attributeChangedCallback(e,s,r){if(!(!this.isConnected||s===r)){if(e==="workspace"){this.modes.board.setWorkspace(this.workspace);return}if(e==="move-allowed"){this.modes.system.setMoveAllowed(r==="true");return}if(e==="active"){r==="true"&&this.queueReload();return}this.queueReload()}}get workspace(){return this.getAttribute("workspace")==="stackup"?"stackup":"pcb"}get systemMode(){return this.getAttribute("mode")==="system"}queueReload(){let e=this.systemMode?"system":this.getAttribute("bundle-url");if(!e)return;let s=bm({shown:this.shown,mounted:this.mounted,isCurrent:()=>this.mounted?.attachedPort?.isCurrent?.()??!0});e===this.reloadSource&&!s||(this.reloadSource=e,!this.reloadQueued&&(this.reloadQueued=!0,queueMicrotask(()=>{this.reloadQueued=!1,this.isConnected&&this.reload()})))}async reload(){let e=this.getAttribute("bundle-url"),s=this.reloadOwner.begin();if(this.detachModes(),this.systemMode){await this.reloadSystem(s);return}if(!e){this.shadowRoot.innerHTML="<style>:host{display:block;height:100%;font:14px system-ui;color:#94a3b8}</style><div>Semantic bundle URL is missing.</div>";return}await mm(this,s,{owner:this.reloadOwner,bundleUrl:e,loadBundle:ym})}async reloadSystem(e){let{signal:s}=e,r=()=>this.reloadOwner.owns(e)&&this.isConnected;try{this.renderShell();let a=await qb({root:this.shadowRoot,loadBundle:(i,o)=>ym(i,null,o),isActive:()=>this.getAttribute("active")==="true",onSelectionChange:i=>{s.aborted||this.emit("selectionchange",{selection:i})},onContextMenu:i=>{s.aborted||this.emit("contextmenu",i)},onViewStateChange:i=>{s.aborted||this.emitViewState(i)},onModelError:i=>{s.aborted||this.emitError(i)},onEmphasis:i=>{s.aborted||this.emit("emphasis",{results:i})},onMove:i=>{s.aborted||this.emit("move",i)},onHarness:i=>{if(s.aborted||!i)return;let{type:o,...c}=i;o==="select"?this.emit("harness-select",c):o==="drag"&&this.emit("harness-drag",c)}});if(!r()){a?.dispose?.();return}this.mounted=this.modes.system,this.mounted.attach(a,{moveAllowed:this.getAttribute("move-allowed")==="true"});let n=this.getViewState();n&&this.emitViewState(n),this.emitReady({schema:"prism.semantic_viewer_performance.a0",milestone:"system-mounted"})}catch(a){if(!r())return;this.renderError(a),this.emitError(a)}}emit(e,s){this.dispatchEvent(new CustomEvent(`prism-semantic-viewer:${e}`,{bubbles:!0,composed:!0,detail:s}))}renderLoading(){this.shadowRoot.innerHTML='<style>:host{display:block;height:100%;background:#020817;color:#e5e7eb;font:14px system-ui}</style><div style="display:grid;place-items:center;height:100%">Loading semantic visualizer...</div>'}renderShell(){this.shadowRoot.innerHTML=d2()}renderError(e){console.error(e),this.shadowRoot.innerHTML=`
      <style>
        :host{display:block;height:100%;background:#020817;color:#e5e7eb;font:14px system-ui}
        .error{height:100%;display:grid;place-items:center;padding:24px}
        pre{max-width:100%;white-space:pre-wrap;color:#fecaca;background:#111827;border:1px solid #374151;padding:16px}
      </style>
      <div class="error"><pre>${H(e?.stack||e?.message||String(e))}</pre></div>
    `}mountViewer({topology:e,semanticGeometry:s,readiness:r,assetCache:a=null,signal:n}){return zb({root:this.shadowRoot,topology:e,semanticGeometry:s,readiness:r,workspaceScope:"3d",assetCache:a,isActive:()=>this.getAttribute("active")==="true",onSelectionChange:i=>{n.aborted||this.dispatchEvent(new CustomEvent("prism-semantic-viewer:selectionchange",{bubbles:!0,composed:!0,detail:{selection:i}}))},onContextMenu:i=>{n.aborted||this.dispatchEvent(new CustomEvent("prism-semantic-viewer:contextmenu",{bubbles:!0,composed:!0,detail:i}))},onViewStateChange:i=>{n.aborted||this.emitViewState(i)},onPerformanceEvent:i=>{n.aborted||(console.info("[prism-3d-perf]",i),this.dispatchEvent(new CustomEvent("prism-semantic-viewer:performance",{bubbles:!0,composed:!0,detail:i})))}})}publishController(e){this.mounted=this.modes.board,this.mounted.attach(e,{workspace:this.workspace});let s=this.getViewState();s&&this.emitViewState(s)}emitViewState(e){this.dispatchEvent(new CustomEvent("prism-semantic-viewer:viewstatechange",{bubbles:!0,composed:!0,detail:e}))}emitReady(e){console.info("[prism-3d-perf]",e),this.dispatchEvent(new CustomEvent("prism-semantic-viewer:ready",{bubbles:!0,composed:!0,detail:e}))}emitError(e){this.dispatchEvent(new CustomEvent("prism-semantic-viewer:error",{bubbles:!0,detail:{error:e}}))}};mh(ji.prototype);function vm(){customElements.get("prism-semantic-viewer")||customElements.define("prism-semantic-viewer",ji)}window.__PRISM_SEMANTIC_VIEWER_MANUAL_BOOT__=!0;vm();
