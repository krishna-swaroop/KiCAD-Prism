function ms(t,e=()=>""){let r=new Map;for(let s of t){let a=`${e(s)}:${JSON.stringify(s.material)}`;r.has(a)||r.set(a,[]),r.get(a).push(s)}return[...r.values()].map(s=>{let n=s.reduce((p,f)=>p+f.position.length/3,0),a=s.reduce((p,f)=>p+f.indices.length,0),i=new Float32Array(n*3),o=new Float32Array(n*3),c=new Uint32Array(n),l=new Uint32Array(n),d=new Uint32Array(a),u=0,b=0,g=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let p of s){let f=p.position.length/3;i.set(p.position,u*3),o.set(p.normal,u*3),c.set(p.netId,u),l.set(p.objectFeatureId,u);for(let m=0;m<p.indices.length;m+=1)d[b+m]=Number(p.indices[m])+u;p.bounds&&(g[0]=Math.min(g[0],p.bounds[0]),g[1]=Math.min(g[1],p.bounds[1]),g[2]=Math.min(g[2],p.bounds[2]),g[3]=Math.max(g[3],p.bounds[3]),g[4]=Math.max(g[4],p.bounds[4]),g[5]=Math.max(g[5],p.bounds[5])),u+=f,b+=p.indices.length}return{position:i,normal:o,netId:c,objectFeatureId:l,indices:d,material:s[0].material,groupKey:e(s[0]),bounds:Number.isFinite(g[0])?g:null}})}function Dr(t){return!t||t.length!==6?null:[t[0]/1e3,-t[4]/1e3,t[2]/1e3,t[3]/1e3,-t[1]/1e3,t[5]/1e3]}function ys(t){let e=t?.min||[0,0,0],r=t?.max||[.08,.0016,.05];return[e[0],-r[2],e[1],r[0],-e[2],r[1]]}function kr(t){let e=t.filter(r=>Array.isArray(r)&&r.length===6);return e.length?e.reduce((r,s)=>[Math.min(r[0],s[0]),Math.min(r[1],s[1]),Math.min(r[2],s[2]),Math.max(r[3],s[3]),Math.max(r[4],s[4]),Math.max(r[5],s[5])],[...e[0]]):null}function Xl(t){let e=t.replace("#","");return[0,2,4].map(r=>parseInt(e.slice(r,r+2),16)/255)}var u0="#c83434",f0="#4d7fc4",Rn=["#7fc87f","#ce7d2c","#4fcbcb","#db628b","#a7a5c6","#28ccd9","#e8b2a7","#f2eda1","#8dcb81","#ed7c33","#5bc3eb","#f76f8e","#a7a5c6","#28ccd9","#e8b2a7","#f2eda1","#ed7c33","#5bc3eb","#f76f8e","#a7a5c6","#28ccd9","#e8b2a7","#f2eda1","#ed7c33","#5bc3eb","#f76f8e","#a7a5c6","#28ccd9","#e8b2a7","#f2eda1"];function to(t,e=0){if(t==="F.Cu")return u0;if(t==="B.Cu")return f0;let r=/^In(\d+)\.Cu$/.exec(String(t||""))?.[1],s=r?Number(r)-1:e;return Rn[(s%Rn.length+Rn.length)%Rn.length]}function $l(t,e){if(typeof t?.color=="string"&&/^#[0-9a-fA-F]{6}$/.test(t.color))return[...Xl(t.color),1];let r=String(t?.name||""),s=Math.max(0,e.findIndex(n=>n.name===r)-1);return[...Xl(to(r,s)),1]}var gs=Object.freeze({gold:[.83,.69,.37,1],silver:[.74,.75,.77,1],copper:[.76,.47,.28,1]});function Yl(t){let e=String(t||"").toLowerCase();return/hasl|hal\b|tin|silver|lead/.test(e)?gs.silver:/osp|bare|none/.test(e)?gs.copper:gs.gold}function Jl(t,e){let r=String(t?.name||"");return!!r&&(r===e[0]?.name||r===e[e.length-1]?.name)}var Zl="prism.viewer_3d.analytic.a0",so={"F.SilkS":"#f2f2f2","B.SilkS":"#dddddd","F.Mask":"#316d4f","B.Mask":"#275840","F.Paste":"#c5cbd3","B.Paste":"#aeb7c2"},h0="#2f6b4f",p0={green:"#316d4f",red:"#a5272a",blue:"#1f4f8a",yellow:"#c9a227",white:"#e6e6e6",black:"#1a1a1a",purple:"#5b2d7a"},b0={conductor:"copper",dielectric:"dielectric",solder_mask:"soldermask",silkscreen:"silkscreen",paste:"paste"},g0={copper:"copper",dielectric:"FR4",soldermask:"soldermask",silkscreen:"ink",paste:"paste"};function m0(t,e){let r=String(t?.maskColors?.[e]||"").trim();return/^#[0-9a-f]{6}$/i.test(r)?r:p0[r.toLowerCase()]||(e==="back"?so["B.Mask"]:so["F.Mask"])}function y0(t,e=null){let r=[...t?.stack?.slices||[]].sort((c,l)=>c.order-l.order),s=c=>Number(c.thickness_nm||0)/1e6,a=r.reduce((c,l)=>c+s(l),0)/2,i=0,o=[];for(let c of r){let l=b0[c.role],d=s(c),u=a-d/2;if(a-=d,!l)continue;let b=String(c.kicad_layer||c.key),g=so[b];l==="copper"&&(g=to(b,b==="F.Cu"||b==="B.Cu"?0:i++)),l==="soldermask"&&(g=m0(e,c.side==="back"?"back":"front")),l==="dielectric"&&(g=c.color||h0),o.push({id:o.length+1,uid:`layer_${c.key}`,name:b,role:l,z_mm:+u.toFixed(6)||0,thickness_mm:+d.toFixed(6),material:c.material_name||g0[l],color:g||"#8a8a8a",visibility_group:l==="dielectric"?"board":l,stack_index:c.order,side:c.side||null,sliceKey:c.key})}return o}function v0(t){let e=t?.chunks||[],r=e.filter(n=>String(n.slice_key||"").startsWith("dielectric")),s=null;for(let n of r.length?r:e){let a=n.bounds;if(!a)continue;let i=[a.min_x_nm,a.min_y_nm,a.max_x_nm,a.max_y_nm].map(o=>Number(o)/1e6);s=s?[Math.min(s[0],i[0]),Math.min(s[1],i[1]),Math.max(s[2],i[2]),Math.max(s[3],i[3])]:i}return s}var x0=1,ed=1073741824;function w0(t,e){let r=t?.body_bounds,s=t?.affine;if(!r||!s)return null;let[n,a,i,o]=[1/0,1/0,-1/0,-1/0];for(let[b,g]of[[r.min_x_nm,r.min_y_nm],[r.max_x_nm,r.min_y_nm],[r.min_x_nm,r.max_y_nm],[r.max_x_nm,r.max_y_nm]]){let p=(s.m11*b+s.m12*g+Number(s.tx_nm))/1e6,f=(s.m21*b+s.m22*g+Number(s.ty_nm))/1e6;[n,a,i,o]=[Math.min(n,p),Math.min(a,f),Math.max(i,p),Math.max(o,f)]}let c=t.body_height_nm?Number(t.body_height_nm)/1e6:1,l=e/2,[d,u]=t.side==="back"?[-l-c,-l]:[l,l+c];return[n,a,d,i,o,u]}function td(t,e=null){let r=y0(t,e),s=[{id:0,uid:"",name:"",netClass:""}];for(let c of t?.nets||[])c?.name&&s.push({id:s.length,uid:String(c.key||c.name),name:String(c.name),netClass:String(c.net_class||""),aliases:[]});let n=Number(t?.stack?.board_thickness_nm||0)/1e6,a=(t?.components||[]).map((c,l)=>({id:l+1,featureId:x0+l,uid:String(c.source_uid||""),designator:String(c.refdes||""),footprint:String(c.footprint||""),side:c.side||null,nodeIndex:null,meshNames:[],boundsMm:w0(c,n)})),i=v0(t);return{schema:"prism.analytic_scene.a0",bbox:i?{min:[i[0]/1e3,-n/2e3,i[1]/1e3],max:[i[2]/1e3,n/2e3,i[3]/1e3]}:null,componentsZOffsetMm:-n/2,layers:r,copperLayerIds:r.filter(c=>c.role==="copper").map(c=>c.id),nets:s,objectFeatures:[],components:a,tiles:[],barrels:[]}}var ro={green:[.06,.16,.11,.83],red:[.52,.05,.05,.83],blue:[.05,.12,.42,.83],black:[.05,.05,.05,.85],white:[.9,.9,.9,.83],purple:[.3,.1,.4,.83],yellow:[.7,.62,.1,.83]},M0=[.62,.63,.65,1],k0=[.9,.9,.88,1],S0=t=>{let e=t/255;return e<=.04045?e/12.92:((e+.055)/1.055)**2.4};function Ql(t){let e=String(t||"").trim().toLowerCase(),r=/^#([0-9a-f]{6})([0-9a-f]{2})?$/.exec(e);if(r){let s=[0,2,4].map(a=>parseInt(r[1].slice(a,a+2),16)),n=r[2]?parseInt(r[2],16)/255:ro.green[3];return[...s.map(a=>+S0(a).toFixed(4)),+n.toFixed(4)]}return[...ro[e]||ro.green]}function rd(t){let e=t?.maskColors?.front||"";return{soldermask:{front:Ql(e),back:Ql(t?.maskColors?.back||e)},paste:[...M0],silkscreen:[...k0]}}var sd=`:host,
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
`;var T0={"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"};function V(t){return String(t??"").replace(/[&<>"']/g,e=>T0[e])}var A0=/\/api\/projects\/([^/]+)\/webgpu-3d\/assets\/([^/]+)\/([^/]+)\/(.+)$/,I0="prism-bundle-cache-a0";var vs="manifest.json",_0="prism.bundle_cache_manifest.a0",R0="prism-asset-cache",B0=600*1e3,od=720*60*60*1e3,cd=2*1024*1024*1024;function no(t){let e;try{e=new URL(t,"http://cache.invalid/")}catch{return null}let r=A0.exec(e.pathname);if(!r)return null;let[,s,n,a,i]=r.map(decodeURIComponent);if(i.split("/").some(c=>!c||c==="."||c===".."))return null;let o=e.searchParams.get("viewer")||"";return`${s}/${n}/${a}/${i}${o?`?viewer=${o}`:""}`}function Bn(t){return`a_${encodeURIComponent(t)}`}function nd(t){if(!t.startsWith("a_"))return null;try{return decodeURIComponent(t.slice(2))}catch{return null}}function N0(t,e,{maxAgeMs:r=od,maxBytes:s=cd}={}){let n=new Set,a=[];for(let[o,c]of Object.entries(t))e-Number(c.lastUsed||0)<=r?a.push([o,c]):n.add(o);a.sort((o,c)=>Number(c[1].lastUsed)-Number(o[1].lastUsed));let i=0;for(let[o,c]of a)i+=Number(c.bytes||0),i>s&&n.add(o);return[...n]}function ad(t,e,r){let s=Number(t?.[e]||0);return s>0&&Number(r?.lastUsed||0)<=s}function id(t={},e={},r={}){let s={};for(let[n,a]of Object.entries(e))ad(r,n,a)||(s[n]=a);for(let[n,a]of Object.entries(t))ad(r,n,a)||Number(a?.lastUsed||0)>=Number(s[n]?.lastUsed||0)&&(s[n]=a);return s}function C0(t,e,r,s=B0){return t.filter(n=>!e.has(n.name)&&!(r-Number(n.lastModified||0)<=s)).map(n=>n.name)}var Nn=class t{static open(e={}){return t.shared||(t.shared=new t(e)),t.shared}constructor({maxAgeMs:e=od,maxBytes:r=cd}={}){this.maxAgeMs=e,this.maxBytes=r,this.stats={hits:0,misses:0,bypassed:0,cachedBytes:0,networkBytes:0,writeErrors:0},this.removed={},this.ready=this.init(),this.flushTimer=null}async init(){try{let e=globalThis.navigator?.storage;if(!e?.getDirectory)return null;let s=await(await e.getDirectory()).getDirectoryHandle(I0,{create:!0});if(typeof(await s.getFileHandle(vs,{create:!0})).createWritable!="function")return null;this.directory=s,this.entries=await this.#s();let a=()=>void this.prune().catch(()=>{});return typeof globalThis.requestIdleCallback=="function"?globalThis.requestIdleCallback(a,{timeout:5e3}):setTimeout(a,4e3),globalThis.addEventListener?.("pagehide",()=>void this.flush()),s}catch{return null}}get enabled(){return!!this.directory}async fetchBytes(e,{store:r=!0,signal:s}={}){let n=no(e);if(await this.ready,n&&this.directory){let c=await this.read(n);if(c)return this.stats.hits+=1,this.stats.cachedBytes+=c.byteLength,c;this.stats.misses+=1}else this.stats.bypassed+=1;let a=await fetch(e,{cache:"no-store",signal:s});if(!a.ok)throw new Error(`Failed to load ${e}: ${a.status}`);let i=await a.arrayBuffer(),o=Number(a.headers.get("content-length")||0);return this.stats.networkBytes+=i.byteLength,r&&n&&this.directory&&(!o||o===i.byteLength)&&this.write(n,i),i}async fetchJson(e,r={}){let s=await this.fetchBytes(e,r);return JSON.parse(new TextDecoder().decode(s))}async peekJson(e){let r=no(e);if(await this.ready,!r||!this.directory)return null;let s=await this.read(r);return s?(this.stats.hits+=1,this.stats.cachedBytes+=s.byteLength,JSON.parse(new TextDecoder().decode(s))):null}async store(e,r){let s=no(e);await this.ready,s&&this.directory&&await this.write(s,r)}async read(e){let r=this.entries[e];if(!r)return null;try{let s=await(await this.directory.getFileHandle(Bn(e))).getFile();return s.size!==r.bytes?null:(r.lastUsed=Date.now(),this.scheduleFlush(),await s.arrayBuffer())}catch{return delete this.entries[e],null}}async write(e,r){let s=r instanceof ArrayBuffer?r.slice(0):r.buffer.slice(r.byteOffset,r.byteOffset+r.byteLength);try{let a=await(await this.directory.getFileHandle(Bn(e),{create:!0})).createWritable();await a.write(s),await a.close(),this.entries[e]={bytes:s.byteLength,lastUsed:Date.now()},this.scheduleFlush()}catch{this.stats.writeErrors+=1}}adopt(e,r){this.directory&&(this.entries[e]={bytes:r,lastUsed:Date.now()},this.scheduleFlush())}async prune(e=Date.now()){if(!this.directory)return[];let r=[];try{await this.#e(async()=>{this.entries=id(this.entries,await this.#s(),this.removed),r=N0(this.entries,e,{maxAgeMs:this.maxAgeMs,maxBytes:this.maxBytes});for(let i of r)delete this.entries[i],this.removed[i]=e,await this.directory.removeEntry(Bn(i)).catch(()=>{});let s=new Set(Object.keys(this.entries).map(Bn)),n=[];for await(let i of this.directory.keys()){if(i===vs||s.has(i))continue;let o=await this.directory.getFileHandle(i).then(c=>c.getFile()).catch(()=>null);n.push({name:i,lastModified:o?.lastModified||0})}let a=C0(n,s,e);for(let i of a){let o=nd(i);o&&(this.removed[o]=e),await this.directory.removeEntry(i).catch(()=>{})}(r.length||a.length)&&await this.#n(this.entries)})}catch{this.stats.writeErrors+=1}return r}async clear(){if(await this.ready,!this.directory)return;let e=Date.now(),r=Object.keys(this.entries||{});this.entries={};try{await this.#e(async()=>{for(let s of[...r,...Object.keys(await this.#s())])this.removed[s]=e;for await(let s of this.directory.keys()){if(s===vs)continue;let n=nd(s);n&&(this.removed[n]=e),await this.directory.removeEntry(s).catch(()=>{})}await this.#n({})})}catch{this.stats.writeErrors+=1}}summary(){let e=Object.values(this.entries||{});return{enabled:this.enabled,files:e.length,bytes:e.reduce((r,s)=>r+Number(s.bytes||0),0),...this.stats}}scheduleFlush(){this.flushTimer||(this.flushTimer=setTimeout(()=>{this.flushTimer=null,this.flush()},1e3))}#e(e){let r=globalThis.navigator?.locks;return typeof r?.request!="function"?e():r.request(R0,e)}async#s(){try{let r=await(await(await this.directory.getFileHandle(vs,{create:!0})).getFile()).text();return r?JSON.parse(r).entries||{}:{}}catch{return{}}}async#n(e){let s=await(await this.directory.getFileHandle(vs,{create:!0})).createWritable();await s.write(JSON.stringify({schema:_0,entries:e})),await s.close()}async flush(){if(this.directory)try{await this.#e(async()=>{this.entries=id(this.entries,await this.#s(),this.removed),await this.#n(this.entries)})}catch{this.stats.writeErrors+=1}}};function O0(t,e){if(!e)return t;let r=new URL(t);return r.searchParams.set("viewer",e),r.toString()}function ld(t,e,r,s){let n=new URL(r.asset_base||"./",e),a=structuredClone(t||{}),i=o=>!o||typeof o!="string"?o:O0(new URL(o,n).toString(),s);for(let o of["assets","semantic_gltf","schematic_world","schematic_vector","schematic_scene","bom"]){let c=a[o];if(!(!c||typeof c!="object"))for(let[l,d]of Object.entries(c))c[l]=i(d)}return a}function ao(t){return(t?.readiness?.stage||"semantic-ready")==="semantic-ready"&&(t?.readiness?.progress??100)>=100}var pe=(t,e,r)=>Math.max(e,Math.min(r,t)),On=(t,e,r)=>t+(e-t)*r;function ae(t,e){return[t[0]+e[0],t[1]+e[1],t[2]+e[2]]}function Re(t,e){return[t[0]-e[0],t[1]-e[1],t[2]-e[2]]}function Z(t,e){return[t[0]*e,t[1]*e,t[2]*e]}function Sr(t){return Math.hypot(t[0],t[1],t[2])}function st(t){let e=Sr(t)||1;return Z(t,1/e)}function $e(t,e){return[t[1]*e[2]-t[2]*e[1],t[2]*e[0]-t[0]*e[2],t[0]*e[1]-t[1]*e[0]]}function Te(t,e){return t[0]*e[0]+t[1]*e[1]+t[2]*e[2]}function dd(t,e){let r=e/2,s=Math.sin(r),n=st(t);return[n[0]*s,n[1]*s,n[2]*s,Math.cos(r)]}function Cn(t,e){return[t[3]*e[0]+t[0]*e[3]+t[1]*e[2]-t[2]*e[1],t[3]*e[1]-t[0]*e[2]+t[1]*e[3]+t[2]*e[0],t[3]*e[2]+t[0]*e[1]-t[1]*e[0]+t[2]*e[3],t[3]*e[3]-t[0]*e[0]-t[1]*e[1]-t[2]*e[2]]}function io(t,e){let r=[e[0],e[1],e[2],0],s=[-t[0],-t[1],-t[2],t[3]];return Cn(Cn(t,r),s).slice(0,3)}function yt(t,e){let r=new Float32Array(16);for(let s=0;s<4;s+=1)for(let n=0;n<4;n+=1)r[s*4+n]=t[n]*e[s*4]+t[4+n]*e[s*4+1]+t[8+n]*e[s*4+2]+t[12+n]*e[s*4+3];return r}function ot(t,e){let r=new Array(16);for(let s=0;s<4;s+=1)for(let n=0;n<4;n+=1)r[s*4+n]=t[n]*e[s*4]+t[4+n]*e[s*4+1]+t[8+n]*e[s*4+2]+t[12+n]*e[s*4+3];return r}function Ur(t,e,r){let s=st(Re(t,e)),n=st($e(r,s)),a=$e(s,n);return new Float32Array([n[0],a[0],s[0],0,n[1],a[1],s[1],0,n[2],a[2],s[2],0,-Te(n,t),-Te(a,t),-Te(s,t),1])}function ud(t,e,r,s){let n=1/Math.tan(t/2);return new Float32Array([n/e,0,0,0,0,n,0,0,0,0,r/(s-r),-1,0,0,r*s/(s-r),0])}function zr(t,e,r,s){return new Float32Array([2/t,0,0,0,0,2/e,0,0,0,0,1/(s-r),0,0,0,1,1])}function oo(t){return[(t[0]+t[3])/2,(t[1]+t[4])/2,(t[2]+t[5])/2]}function Vt(t){return Math.max(.001,Math.hypot(t[3]-t[0],t[4]-t[1],t[5]-t[2])/2)}var ws=.65,P0=.2,F0=2;function Pn(t){let e=Number(t);return!Number.isFinite(e)||e<=0?ws:pe(e,P0,F0)}var xs=class{constructor(e){let r=oo(e),s=Vt(e);this.focus=[...r],this.targetFocus=[...r],this.azimuth=-.62,this.targetAzimuth=this.azimuth,this.polar=.72,this.targetPolar=this.polar,this.distance=s*2.8,this.targetDistance=this.distance,this.fov=Math.PI/4,this.orthoScale=2*this.distance*Math.tan(this.fov/2),this.targetOrthoScale=this.orthoScale,this.sceneRadius=s,this.orthographic=!1,this.navigationSensitivity=ws,this._orbitPivot=null}setNavigationSensitivity(e){return this.navigationSensitivity=Pn(e),this.navigationSensitivity}update(e){let r=1-Math.exp(-e*14);this.focus=this.focus.map((s,n)=>On(s,this.targetFocus[n],r)),this.azimuth=pd(this.azimuth,this.targetAzimuth,r),this.polar=pd(this.polar,this.targetPolar,r),this.distance=On(this.distance,this.targetDistance,r),this.orthoScale=On(this.orthoScale,this.targetOrthoScale,r),this.settled()&&this.snap()}settled(){let e=Math.max(this.distance,1e-9),r=(s,n,a)=>Math.abs(s-n)<=a;return this.focus.every((s,n)=>r(s,this.targetFocus[n],1e-5*e))&&Math.abs(Math.atan2(Math.sin(this.targetAzimuth-this.azimuth),Math.cos(this.targetAzimuth-this.azimuth)))<=1e-5&&Math.abs(Math.atan2(Math.sin(this.targetPolar-this.polar),Math.cos(this.targetPolar-this.polar)))<=1e-5&&r(this.distance,this.targetDistance,1e-5*e)&&r(this.orthoScale,this.targetOrthoScale,1e-5*Math.max(this.orthoScale,1e-9))}inActiveMotion(){let e=Math.max(this.distance,1e-9),r=(s,n,a)=>Math.abs(s-n)>a;return this.focus.some((s,n)=>r(s,this.targetFocus[n],.0025*e))||Math.abs(Math.atan2(Math.sin(this.targetAzimuth-this.azimuth),Math.cos(this.targetAzimuth-this.azimuth)))>.0025||Math.abs(Math.atan2(Math.sin(this.targetPolar-this.polar),Math.cos(this.targetPolar-this.polar)))>.0025||r(this.distance,this.targetDistance,.0025*e)||r(this.orthoScale,this.targetOrthoScale,.0025*Math.max(this.orthoScale,1e-9))}snap(){this.focus=[...this.targetFocus],this.azimuth=this.targetAzimuth,this.polar=this.targetPolar,this.distance=this.targetDistance,this.orthoScale=this.targetOrthoScale}basis(){return fd(this.azimuth,this.polar)}targetBasis(){return fd(this.targetAzimuth,this.targetPolar)}matrix(e,r,s=!1,n=1){let a=Math.max(.01,e/Math.max(1,r)),i=!!(s||this.orthographic),{up:o,back:c}=this.basis(),l=i?Math.max(this.distance,this.sceneRadius*4):this.distance,d=ae(this.focus,Z(c,l)),u=Ur(d,this.focus,o),b=Math.max(this.sceneRadius*5e-5,Math.min(this.distance*.005,Math.max(this.distance*.001,this.distance-this.sceneRadius*3.5))),g=i?zr(this.orthoScale*n*a,this.orthoScale*n,-this.sceneRadius*40,this.sceneRadius*40):ud(this.fov,a,b,this.distance+this.sceneRadius*4.5);return yt(g,u)}setOrthographic(e){let r=!!e;if(this.orthographic===r)return;let s=Math.tan(this.fov/2);r?(this.targetOrthoScale=pe(2*this.targetDistance*s,this.sceneRadius*.004,this.sceneRadius*24),this.orthoScale=this.targetOrthoScale):(this.targetDistance=pe(this.targetOrthoScale/(2*s),this.sceneRadius*.004,this.sceneRadius*48),this.distance=this.targetDistance),this.orthographic=r,this._orbitPivot=null}screenRay(e,r,s,n,a=!1){let i=Math.max(.01,s/Math.max(1,n)),o=!!(a||this.orthographic),{right:c,up:l,back:d}=this.targetBasis();if(o){let p=this.targetOrthoScale*.5,f=Math.max(this.targetDistance,this.sceneRadius*4);return{origin:ae(ae(this.targetFocus,ae(Z(c,e*p*i),Z(l,r*p))),Z(d,f)),direction:Z(d,-1)}}let u=Math.tan(this.fov/2),b=ae(this.targetFocus,Z(d,this.targetDistance)),g=st(ae(ae(Z(c,e*u*i),Z(l,r*u)),Z(d,-1)));return{origin:b,direction:g}}planePoint(e,r,s,n,a=!1,i=null,o=null){let c=!!(a||this.orthographic),l=i??this.targetFocus[2],{origin:d,direction:u}=this.screenRay(e,r,s,n,c);if(Math.abs(u[2])>.08){let m=(l-d[2])/u[2],h=Math.max(this.targetDistance*4,this.sceneRadius*8);if(m>0&&m<h){let y=ae(d,Z(u,m));if(!o||y[0]>=o[0]&&y[0]<=o[3]&&y[1]>=o[1]&&y[1]<=o[4])return y}}if(o)return null;let b=Math.max(.01,s/Math.max(1,n)),{right:g,up:p}=this.targetBasis(),f=c?this.targetOrthoScale*.5:this.targetDistance*Math.tan(this.fov/2);return ae(this.targetFocus,ae(Z(g,e*f*b),Z(p,r*f)))}beginOrbitPivot(e,r,s,n,a=!1,i=null){if(this._orbitPivot=null,!i)return null;let o=this.sceneRadius*.35,c=[i[0]-o,i[1]-o,i[2]-o,i[3]+o,i[4]+o,i[5]+o],l=(i[2]+i[5])*.5,d=this.planePoint(e,r,s,n,a,l,c);if(!d)return null;let{right:u,up:b,back:g}=this.targetBasis(),p=Re(this.targetFocus,d);return this._orbitPivot={point:d,local:[Te(p,u),Te(p,b),Te(p,g)]},d}surfacePoint(e,r,s,n,a=!1,i=[]){let{origin:o,direction:c}=this.screenRay(e,r,s,n,a),l=1/0;for(let d of i){let u=L0(o,c,d);u!==null&&u<l&&(l=u)}return l<1/0?ae(o,Z(c,l)):null}depthOf(e){if(!e)return null;let{back:r}=this.targetBasis(),s=-Te(Re(e,ae(this.targetFocus,Z(r,this.targetDistance))),r);return s>0?s:null}beginOrbitPivotAt(e){let{right:r,up:s,back:n}=this.targetBasis(),a=Re(this.targetFocus,e);return this._orbitPivot={point:[...e],local:[Te(a,r),Te(a,s),Te(a,n)]},this._orbitPivot.point}clearOrbitPivot(){this._orbitPivot=null}targetMatrix(e,r,s=!1,n=0){let a=(l,d)=>d+(d-l)*n,i=[this.focus,this.azimuth,this.polar,this.distance,this.orthoScale];this.focus=this.focus.map((l,d)=>a(l,this.targetFocus[d]));let o=(l,d)=>d+Math.atan2(Math.sin(d-l),Math.cos(d-l))*n;this.azimuth=o(this.azimuth,this.targetAzimuth),this.polar=o(this.polar,this.targetPolar),this.distance=Math.max(this.sceneRadius*.001,a(this.distance,this.targetDistance)),this.orthoScale=Math.max(this.sceneRadius*.001,a(this.orthoScale,this.targetOrthoScale));let c=this.matrix(e,r,s);return[this.focus,this.azimuth,this.polar,this.distance,this.orthoScale]=i,c}moving(){let e=(r,s)=>Math.abs(r-s)<=Math.max(1e-9,Math.abs(s)*1e-4);return!(this.focus.every((r,s)=>e(r,this.targetFocus[s]))&&e(this.azimuth,this.targetAzimuth)&&e(this.polar,this.targetPolar)&&e(this.distance,this.targetDistance)&&e(this.orthoScale,this.targetOrthoScale))}orbit(e,r){let s=Math.sin(this.targetPolar)<0?-1:1,n=.006*this.navigationSensitivity;if(this.targetAzimuth-=s*e*n,this.targetPolar=hd(this.targetPolar-r*n),this._orbitPivot){let{right:a,up:i,back:o}=this.targetBasis(),[c,l,d]=this._orbitPivot.local;this.targetFocus=ae(this._orbitPivot.point,ae(ae(Z(a,c),Z(i,l)),Z(o,d)))}}isBelow(){return Math.cos(this.targetPolar)<0}pan(e,r,s,n=!1,a=null,i=!1){this._orbitPivot=null;let o=!!(n||this.orthographic),{right:c,up:l}=this.targetBasis(),u=!o&&a>0?2*a*Math.tan(this.fov/2)/Math.max(1,s)*(i?this.navigationSensitivity:1):(o?this.targetOrthoScale/Math.max(1,s):2*this.targetDistance*Math.tan(this.fov/2)/Math.max(1,s))*this.navigationSensitivity,b=ae(Z(c,-e*u),Z(l,r*u));this.targetFocus=ae(this.targetFocus,b)}dolly(e,r=!1){this._orbitPivot=null;let s=!!(r||this.orthographic),n=Math.exp(e*.0028),a=Math.tan(this.fov/2);s?(this.targetOrthoScale=pe(this.targetOrthoScale*n,this.sceneRadius*.004,this.sceneRadius*24),this.targetDistance=pe(this.targetOrthoScale/(2*a),this.sceneRadius*.004,this.sceneRadius*48)):(this.targetDistance=pe(this.targetDistance*n,this.sceneRadius*.004,this.sceneRadius*48),this.targetOrthoScale=pe(2*this.targetDistance*a,this.sceneRadius*.004,this.sceneRadius*24))}dollyAt(e,r,s,n,a,i=!1,o=null,c=null){let l=!!(i||this.orthographic),d=l?this.targetOrthoScale:this.targetDistance,u=c??this.planePoint(r,s,n,a,l,o);this.dolly(e,l);let b=l?this.targetOrthoScale:this.targetDistance;if(!u||!(d>1e-12)||b===d)return;let g=b/d;this.targetFocus=ae(u,Z(Re(this.targetFocus,u),g))}frame(e){if(!e)return;this._orbitPivot=null;let r=Vt(e);this.targetFocus=oo(e),this.targetDistance=Math.max(r*2.8,this.sceneRadius*.02),this.targetOrthoScale=Math.max(2*this.targetDistance*Math.tan(this.fov/2),this.sceneRadius*.02)}setFocus(e){this._orbitPivot=null,this.targetFocus=[...e]}isAlignedWith(e,r=!1,s=.04){let{back:n}=this.targetBasis(),a=r?-1:1;return Te(n,e==="x"?[a,0,0]:e==="y"?[0,a,0]:[0,0,a])>=1-s}setAxis(e,r=!1){this._orbitPivot=null,e==="z"?(this.targetAzimuth=0,this.targetPolar=r?Math.PI:0):e==="x"?(this.targetAzimuth=r?-Math.PI/2:Math.PI/2,this.targetPolar=Math.PI/2):(this.targetAzimuth=r?0:Math.PI,this.targetPolar=Math.PI/2)}rotateZ(e=1){this._orbitPivot=null,this.targetAzimuth+=e*Math.PI/2}flip(){this._orbitPivot=null,this.targetPolar=hd(Math.PI-this.targetPolar)}};function fd(t,e){let r=Math.sin(e),s=Math.cos(e),n=st([r*Math.sin(t),-r*Math.cos(t),s]),a=st([Math.cos(t),Math.sin(t),0]),i=st($e(n,a));return{right:a,up:i,back:n}}function hd(t){return Math.atan2(Math.sin(t),Math.cos(t))}function pd(t,e,r){let s=Math.atan2(Math.sin(e-t),Math.cos(e-t));return t+s*r}function L0(t,e,r){let s=-1/0,n=1/0;for(let a=0;a<3;a+=1){let[i,o]=[r[a],r[a+3]];if(Math.abs(e[a])<1e-12){if(t[a]<i||t[a]>o)return null;continue}let c=(i-t[a])/e[a],l=(o-t[a])/e[a];s=Math.max(s,Math.min(c,l)),n=Math.min(n,Math.max(c,l))}return s<=n&&s>0?s:null}var Fn=class t{static async create(e,r,s={}){let n=await fetch(r,{cache:"default"});if(!n.ok)throw new Error(`Failed to load BoM ${r}: ${n.status}`);let a=await n.json();if(a.schema!=="prism.bom_a0")throw new Error(`Unsupported BoM schema: ${a.schema||"missing"}`);let i=new t(e,a,s);return i.render(),i}constructor(e,r,s){this.container=e,this.payload=r,this.callbacks=s,this.query="",this.selectedRowId="",this.selectedReference="",this.rowsById=new Map((r.rows||[]).map(n=>[n.id,n])),this.componentIndex=new Map(Object.entries(r.componentIndex||{}))}setSelectionByReference(e,r={}){let s=this.componentIndex.get(e);s&&(this.selectedReference=e,this.selectedRowId=s.rowId,this.renderContent(),r.scroll&&this.container.querySelector(`[data-row-id="${U0(s.rowId)}"]`)?.scrollIntoView({block:"center",behavior:"smooth"}))}clearSelection(){this.selectedReference="",this.selectedRowId="",this.renderContent()}render(){let e=this.filteredRows();this.container.innerHTML=`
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
    `,this.bind()}renderContent(){let e=this.container.querySelector("[data-bom-content]");if(!e){this.render();return}let r=this.filteredRows();e.innerHTML=this.contentHtml(r,this.payload.displayColumns||[]);let s=this.container.querySelector("[data-bom-count]");s&&(s.textContent=`${r.length} of ${(this.payload.rows||[]).length} grouped rows \xB7 ${(this.payload.components||[]).length} components`),this.bindContent(e)}contentHtml(e,r){let s=this.rowsById.get(this.selectedRowId);return`
      <div class="bom-table-wrap">
        <table class="bom-table">
          <thead>
            <tr>${r.map(n=>`<th>${V(n)}</th>`).join("")}</tr>
          </thead>
          <tbody>
            ${e.map(n=>this.rowHtml(n,r)).join("")}
          </tbody>
        </table>
      </div>
      ${s?`<aside class="bom-detail">${this.detailHtml(s)}</aside>`:""}
    `}filteredRows(){let e=this.query.trim().toLowerCase(),r=this.payload.rows||[];return e?r.filter(s=>JSON.stringify(s).toLowerCase().includes(e)):r}rowHtml(e,r){return`
      <tr class="${e.id===this.selectedRowId?"selected":""}" data-row-id="${V(e.id)}">
        ${r.map(n=>{let a=e.fields?.[n]||"";return n==="Reference"?`<td class="bom-reference-cell">${(e.references||[]).map(i=>`
              <button class="bom-ref-chip ${i===this.selectedReference?"active":""}" data-reference="${V(i)}">${V(i)}</button>
            `).join("")}</td>`:!a&&D0(n)?'<td><span class="bom-missing">Missing</span></td>':`<td title="${V(a)}">${V(a)}</td>`}).join("")}
      </tr>
    `}detailHtml(e){let r=j0(e,this.payload.displayColumns||[],this.payload.extraColumns||[]);return`
      <div class="bom-detail-head">
        <p class="eyebrow">Line item</p>
        <h3>${V((e.references||[]).join(", "))}</h3>
        <span>${e.qty} component${e.qty===1?"":"s"}${e.dnp?" \xB7 DNP":""}</span>
      </div>
      <div class="bom-ref-list">
        ${(e.references||[]).map(s=>`
          <button class="bom-ref-chip detail ${s===this.selectedReference?"active":""}" data-reference="${V(s)}">${V(s)}</button>
        `).join("")}
      </div>
      <dl class="bom-field-list">
        ${r.map(([s,n])=>`
          <div>
            <dt>${V(s)}</dt>
            <dd>${V(n)}</dd>
          </div>
        `).join("")}
      </dl>
    `}bind(){let e=this.container.querySelector("#bom-search");e?.addEventListener("input",()=>{this.query=e.value,this.renderContent()}),this.bindContent(this.container)}bindContent(e){e.querySelectorAll("[data-row-id]").forEach(r=>{r.addEventListener("click",s=>{s.target.closest("[data-reference]")||(this.selectedRowId=r.dataset.rowId,this.selectedReference="",this.renderContent())})}),e.querySelectorAll("[data-reference]").forEach(r=>{r.addEventListener("click",s=>{s.stopPropagation();let n=r.dataset.reference;this.setSelectionByReference(n),this.callbacks.onSelectReference?.(n)})})}};function j0(t,e,r){let s=[],n=new Set(["Reference","Qty"].map(co));for(let i of e){if(i==="Reference"||i==="Qty")continue;let o=t.fields?.[i]||"";o&&(s.push([i,o]),n.add(co(i)))}let a=t.canonicalFields||{};for(let i of r){let o=a[i]||"";if(!o)continue;let c=co(i);n.has(c)||(n.add(c),s.push([i,o]))}return s}function co(t){return String(t||"").toLowerCase().replace(/[\s_\-()[\]/]+/g,"")}function D0(t){return["Manufacturer Part Number","Vendor Part Number","Datasheet","Footprint","Value"].includes(t)}function U0(t){return String(t).replace(/["\\]/g,"\\$&")}function bd(t,e=new Map){let r=new Map;for(let n of t||[]){let a=String(n?.designator||"");if(!a)continue;let i=r.get(a)||{reference:a,featureIds:new Set,modelCount:0},o=Number(n?.featureId)||0;o>0&&i.featureIds.add(o),r.set(a,i)}for(let[n,a]of e||[]){let i=r.get(String(n));i&&(i.modelCount=Math.max(i.modelCount,Number(a)||0))}let s=new Map;for(let[n,a]of r)s.set(n,{reference:n,featureIds:[...a.featureIds].sort((i,o)=>i-o),ambiguous:a.featureIds.size>1||a.modelCount>1});return s}function lo(t,e){let r=[...new Set((Array.isArray(t)?t:[]).map(c=>String(c||"")).filter(Boolean))],s=[],n=[],a=[],i=new Set,o=new Set;for(let c of r){let l=e.get(c);if(!l){a.push(c);continue}if(l.ambiguous){n.push(c);continue}s.push(c),o.add(c);for(let d of l.featureIds)i.add(d)}return{requested:r,applied:s,ambiguous:n,unknown:a,hiddenFeatureIds:i,hiddenReferences:o}}function Ln(t,e){return!!t&&e.has(String(t))}function gd(t,e,r=new Set){let s=new Set([...e||[]].map(String)),n=new Set(r),a=new Set;for(let[i,o]of t){let c=s.has(i)?a:n;for(let l of o.featureIds)c.add(l)}for(let i of n)a.delete(i);return{hiddenFeatureIds:n,shownFeatureIds:a}}function z0(t){return 2e3*4**(Math.max(1,Math.floor(Number(t)||0))-1)}function md(t,e){let r=Math.max(0,Math.floor(Number(t)||0))+1;return{failures:r,retryAt:Number(e)+z0(r)}}function yd(t,e,r){return Math.max(0,Math.floor(Number(e)||0))<3&&Number(t)>=Number(r)}function vd(t){(t.showBoard||t.showComponents)&&(t.savedShowBoard=t.showBoard,t.savedShowComponents=t.showComponents),t.showBoard=!1,t.showComponents=!1}function xd(t){t.showBoard=t.savedShowBoard!==!1,t.showComponents=t.savedShowComponents!==!1}function wd(t,e,r){r&&!e?(t.preIsolationShowBoard=t.showBoard,t.showBoard=!1):!r&&e&&(typeof t.preIsolationShowBoard=="boolean"&&(t.showBoard=t.preIsolationShowBoard),t.preIsolationShowBoard=null)}function Md(t,e,r){let s=!!e,n=s&&!!t.isolateNet;return n&&r(),t.showBoard=s,t.savedShowBoard=s,n&&(t.preIsolationShowBoard=null),n}function jn(t){let e=new Set;if(t==null)return e;for(let r of t){let s=Number(r);!Number.isInteger(s)||s<=0||s>4294967295||e.add(s)}return e}var Ms=64,kd=1,G0=0,ks=`
fn netEmphasized(id: u32) -> bool {
  return id != 0u && id < arrayLength(&netMask) && netMask[id] != 0u;
}
`,Ss=jn;function Sd(t,e=0){let r=0;for(let n of Ss(t))r=Math.max(r,n);let s=Ms;for(;s<r+1;)s*=2;return Math.max(s,Math.floor(e)||0)}function Ed(t,e,r=null,s=null){let n=Math.max(Ms,Math.floor(e)||0),a=new Uint32Array(n);a.fill(G0);let i=0;for(let o of Ss(t)){let c=s?.get(o)??i;o<n&&(a[o]=r?.length?fo(r[c%r.length]):kd),i+=1}return a}function Td(t,e){let r=Ss(e);for(let a of[...t.keys()])r.has(a)||t.delete(a);let s=new Set(t.values()),n=0;for(let a of r)if(!t.has(a)){for(;s.has(n);)n+=1;t.set(a,n),s.add(n)}return t}var Es=Object.freeze(["#3B82F6","#F59E0B","#EC4899","#10B981","#8B5CF6","#F97316","#06B6D4","#84CC16"]);function Er(t,e){return!Array.isArray(t)||!e?null:t.find(r=>r.name===e||Array.isArray(r.aliases)&&r.aliases.includes(e))||null}function Ad(t,e){let r=new Set;if(!Array.isArray(t)||!Array.isArray(e))return r;for(let s of e){if(!s)continue;let n=s.netUid&&t.find(i=>i.uid===s.netUid)||s.netName&&Er(t,s.netName),a=Number(n?.id);Number.isInteger(a)&&a>0&&r.add(a)}return r}var uo=Object.freeze([[.08,1,.2],[1,.72,.1],[.2,.75,1],[1,.3,.75],[.65,.45,1],[1,.45,.2],[.3,1,.85],[.95,.95,.3]]),Id=`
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
`;function fo(t){let e=null;return Array.isArray(t)&&t.length>=3&&t.slice(0,3).every(r=>Number.isFinite(Number(r)))?e=t.slice(0,3).map(r=>Math.round(Math.min(1,Math.max(0,Number(r)))*255)):typeof t=="string"&&/^#[0-9a-f]{6}$/i.test(t)&&(e=[1,3,5].map(r=>parseInt(t.slice(r,r+2),16))),e?(1<<24|e[0]<<16|e[1]<<8|e[2])>>>0:kd}function _d(t){let e=1;for(let s of t)for(let n of s?.keys()||[])e=Math.max(e,n+1);let r=new Uint32Array(Math.max(Ms,t.length*e));return t.forEach((s,n)=>{for(let[a,i]of s||[])Number.isInteger(a)&&a>0&&(r[n*e+a]=i>>>0)}),{stride:e,data:r}}function K0(t){return(typeof t.composedPath=="function"?t.composedPath():[])[0]??t.target??null}function Rd(t){let e=K0(t);if(!e||typeof e!="object")return!1;let r=typeof e.tagName=="string"?e.tagName.toUpperCase():"";return r==="INPUT"||r==="TEXTAREA"||r==="SELECT"||e.isContentEditable===!0}function Bd(t){return!!(t.metaKey||t.ctrlKey)}var Nd=class{_listeners={};addEventListener(t,e){let r=this._listeners;return r[t]===void 0&&(r[t]=[]),r[t].indexOf(e)===-1&&r[t].push(e),this}removeEventListener(t,e){let r=this._listeners[t];if(r!==void 0){let s=r.indexOf(e);s!==-1&&r.splice(s,1)}return this}dispatchEvent(t){let e=this._listeners[t.type];if(e!==void 0){let r=e.slice(0);for(let s=0,n=r.length;s<n;s++)r[s].call(this,t)}return this}dispose(){for(let t in this._listeners)delete this._listeners[t]}},qt=class{_disposed=!1;_name;_parent;_child;_attributes;constructor(t,e,r,s={}){if(this._name=t,this._parent=e,this._child=r,this._attributes=s,!e.isOnGraph(r))throw new Error("Cannot connect disconnected graphs.")}getName(){return this._name}getParent(){return this._parent}getChild(){return this._child}setChild(t){return this._child=t,this}getAttributes(){return this._attributes}dispose(){this._disposed||(this._parent._destroyRef(this),this._disposed=!0)}isDisposed(){return this._disposed}},ho=class extends Nd{_emptySet=new Set;_edges=new Set;_parentEdges=new Map;_childEdges=new Map;listEdges(){return Array.from(this._edges)}listParentEdges(t){return Array.from(this._childEdges.get(t)||this._emptySet)}listParents(t){let e=new Set;for(let r of this.listParentEdges(t))e.add(r.getParent());return Array.from(e)}listChildEdges(t){return Array.from(this._parentEdges.get(t)||this._emptySet)}listChildren(t){let e=new Set;for(let r of this.listChildEdges(t))e.add(r.getChild());return Array.from(e)}disconnectParents(t,e){for(let r of this.listParentEdges(t))(!e||e(r.getParent()))&&r.dispose();return this}_createEdge(t,e,r,s){let n=new qt(t,e,r,s);this._edges.add(n);let a=n.getParent();this._parentEdges.has(a)||this._parentEdges.set(a,new Set),this._parentEdges.get(a).add(n);let i=n.getChild();return this._childEdges.has(i)||this._childEdges.set(i,new Set),this._childEdges.get(i).add(n),n}_destroyEdge(t){return this._edges.delete(t),this._parentEdges.get(t.getParent()).delete(t),this._childEdges.get(t.getChild()).delete(t),this}},Ve=class{list=[];constructor(t){if(t)for(let e of t)this.list.push(e)}add(t){this.list.push(t)}remove(t){let e=this.list.indexOf(t);e>=0&&this.list.splice(e,1)}removeChild(t){let e=[];for(let r of this.list)r.getChild()===t&&e.push(r);for(let r of e)this.remove(r);return e}listRefsByChild(t){let e=[];for(let r of this.list)r.getChild()===t&&e.push(r);return e}values(){return this.list}},Se=class{set=new Set;map=new Map;constructor(t){if(t)for(let e of t)this.add(e)}add(t){let e=t.getChild();this.removeChild(e),this.set.add(t),this.map.set(e,t)}remove(t){this.set.delete(t),this.map.delete(t.getChild())}removeChild(t){let e=this.map.get(t)||null;return e&&this.remove(e),e}getRefByChild(t){return this.map.get(t)||null}values(){return Array.from(this.set)}},Ue=class{map={};constructor(t){t&&Object.assign(this.map,t)}set(t,e){this.map[t]=e}delete(t){delete this.map[t]}get(t){return this.map[t]||null}keys(){return Object.keys(this.map)}values(){return Object.values(this.map)}},ye=Symbol("attributes"),Ht=Symbol("immutableKeys"),Cd=class Od extends Nd{_disposed=!1;graph;[ye];[Ht];constructor(e){super(),this.graph=e,this[Ht]=new Set,this[ye]=this._createAttributes()}getDefaults(){return{}}_createAttributes(){let e=this.getDefaults(),r={};for(let s in e){let n=e[s];if(n instanceof Od){let a=this.graph._createEdge(s,this,n);this[Ht].add(s),r[s]=a}else r[s]=n}return r}isOnGraph(e){return this.graph===e.graph}isDisposed(){return this._disposed}dispose(){this._disposed||(this.graph.listChildEdges(this).forEach(e=>e.dispose()),this.graph.disconnectParents(this),this._disposed=!0,this.dispatchEvent({type:"dispose"}))}detach(){return this.graph.disconnectParents(this),this}swap(e,r){for(let s in this[ye]){let n=this[ye][s];if(n instanceof qt){let a=n;a.getChild()===e&&this.setRef(s,r,a.getAttributes())}else if(n instanceof Ve)for(let a of n.listRefsByChild(e)){let i=a.getAttributes();this.removeRef(s,e),this.addRef(s,r,i)}else if(n instanceof Se){let a=n.getRefByChild(e);if(a){let i=a.getAttributes();this.removeRef(s,e),this.addRef(s,r,i)}}else if(n instanceof Ue)for(let a of n.keys()){let i=n.get(a);i.getChild()===e&&this.setRefMap(s,a,r,i.getAttributes())}}return this}get(e){return this[ye][e]}set(e,r){return this[ye][e]=r,this.dispatchEvent({type:"change",attribute:e})}getRef(e){let r=this[ye][e];return r?r.getChild():null}setRef(e,r,s){if(this[Ht].has(e))throw new Error(`Cannot overwrite immutable attribute, "${e}".`);let n=this[ye][e];if(n&&n.dispose(),!r)return this;let a=this.graph._createEdge(e,this,r,s);return this[ye][e]=a,this.dispatchEvent({type:"change",attribute:e})}listRefs(e){return this.assertRefList(e).values().map(r=>r.getChild())}addRef(e,r,s){let n=this.graph._createEdge(e,this,r,s);return this.assertRefList(e).add(n),this.dispatchEvent({type:"change",attribute:e})}removeRef(e,r){let s=this.assertRefList(e);if(s instanceof Ve)for(let n of s.listRefsByChild(r))n.dispose();else{let n=s.getRefByChild(r);n&&n.dispose()}return this}assertRefList(e){let r=this[ye][e];if(r instanceof Ve||r instanceof Se)return r;throw new Error(`Expected RefList or RefSet for attribute "${e}"`)}listRefMapKeys(e){return this.assertRefMap(e).keys()}listRefMapValues(e){return this.assertRefMap(e).values().map(r=>r.getChild())}getRefMap(e,r){let s=this.assertRefMap(e).get(r);return s?s.getChild():null}setRefMap(e,r,s,n){let a=this.assertRefMap(e),i=a.get(r);if(i&&i.dispose(),!s)return this;n=Object.assign(n||{},{key:r});let o=this.graph._createEdge(e,this,s,{...n,key:r});return a.set(r,o),this.dispatchEvent({type:"change",attribute:e,key:r})}assertRefMap(e){let r=this[ye][e];if(r instanceof Ue)return r;throw new Error(`Expected RefMap for attribute "${e}"`)}dispatchEvent(e){return super.dispatchEvent({...e,target:this}),this.graph.dispatchEvent({...e,target:this,type:`node:${e.type}`}),this}_destroyRef(e){let r=e.getName();if(this[ye][r]===e)this[ye][r]=null,this[Ht].has(r)&&e.getChild().dispose();else if(this[ye][r]instanceof Ve)this[ye][r].remove(e);else if(this[ye][r]instanceof Se)this[ye][r].remove(e);else if(this[ye][r]instanceof Ue){let s=this[ye][r];for(let n of s.keys())s.get(n)===e&&s.delete(n)}else return;this.graph._destroyEdge(e),this.dispatchEvent({type:"change",attribute:r})}};var zd="v4.4.2",Xt="@glb.bin",z=(function(t){return t.ACCESSOR="Accessor",t.ANIMATION="Animation",t.ANIMATION_CHANNEL="AnimationChannel",t.ANIMATION_SAMPLER="AnimationSampler",t.BUFFER="Buffer",t.CAMERA="Camera",t.MATERIAL="Material",t.MESH="Mesh",t.PRIMITIVE="Primitive",t.PRIMITIVE_TARGET="PrimitiveTarget",t.NODE="Node",t.ROOT="Root",t.SCENE="Scene",t.SKIN="Skin",t.TEXTURE="Texture",t.TEXTURE_INFO="TextureInfo",t})({});var V0=(function(t){return t.ARRAY_BUFFER="ARRAY_BUFFER",t.ELEMENT_ARRAY_BUFFER="ELEMENT_ARRAY_BUFFER",t.INVERSE_BIND_MATRICES="INVERSE_BIND_MATRICES",t.OTHER="OTHER",t.SPARSE="SPARSE",t})({}),vt=(function(t){return t[t.R=4096]="R",t[t.G=256]="G",t[t.B=16]="B",t[t.A=1]="A",t})({});var H0=class extends Float32Array{constructor(){throw super(),new Error("Unsupported typed array instantiation.")}},qn={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5131:typeof Float16Array<"u"?Float16Array:H0,5126:Float32Array,5130:Float64Array},se=class{static createBufferFromDataURI(t){if(typeof Buffer>"u"){let e=atob(t.split(",")[1]),r=new Uint8Array(e.length);for(let s=0;s<e.length;s++)r[s]=e.charCodeAt(s);return r}else{let e=t.split(",")[1],r=t.indexOf("base64")>=0;return Buffer.from(e,r?"base64":"utf8")}}static encodeText(t){return new TextEncoder().encode(t)}static decodeText(t){return new TextDecoder().decode(t)}static concat(t){let e=0;for(let n of t)e+=n.byteLength;let r=new Uint8Array(e),s=0;for(let n of t)r.set(n,s),s+=n.byteLength;return r}static pad(t,e=0){let r=this.padNumber(t.byteLength);if(r===t.byteLength)return t;let s=new Uint8Array(r);if(s.set(t),e!==0)for(let n=t.byteLength;n<r;n++)s[n]=e;return s}static padNumber(t){return Math.ceil(t/4)*4}static equals(t,e){if(t===e)return!0;if(t.byteLength!==e.byteLength)return!1;let r=t.byteLength;for(;r--;)if(t[r]!==e[r])return!1;return!0}static toView(t,e=0,r=1/0){return new Uint8Array(t.buffer,t.byteOffset+e,Math.min(t.byteLength,r))}static assertView(t){if(t&&!ArrayBuffer.isView(t))throw new Error(`Method requires Uint8Array parameter; received "${typeof t}".`);return t}};var q0=class{match(t){return t.length>=3&&t[0]===255&&t[1]===216&&t[2]===255}getSize(t){let e=new DataView(t.buffer,t.byteOffset+4),r,s;for(;e.byteLength;){if(r=e.getUint16(0,!1),X0(e,r),s=e.getUint8(r+1),s===192||s===193||s===194)return[e.getUint16(r+7,!1),e.getUint16(r+5,!1)];e=new DataView(t.buffer,e.byteOffset+r+2)}throw new TypeError("Invalid JPG, no size found")}getChannels(t){return 3}},W0=class Gd{static PNG_FRIED_CHUNK_NAME="CgBI";match(e){return e.length>=8&&e[0]===137&&e[1]===80&&e[2]===78&&e[3]===71&&e[4]===13&&e[5]===10&&e[6]===26&&e[7]===10}getSize(e){let r=new DataView(e.buffer,e.byteOffset);return se.decodeText(e.slice(12,16))===Gd.PNG_FRIED_CHUNK_NAME?[r.getUint32(32,!1),r.getUint32(36,!1)]:[r.getUint32(16,!1),r.getUint32(20,!1)]}getChannels(e){return 4}},Tt=class{static impls={"image/jpeg":new q0,"image/png":new W0};static registerFormat(t,e){this.impls[t]=e}static getMimeType(t){for(let e in this.impls)if(this.impls[e].match(t))return e;return null}static getSize(t,e){return this.impls[e]?this.impls[e].getSize(t):null}static getChannels(t,e){return this.impls[e]?this.impls[e].getChannels(t):null}static getVRAMByteLength(t,e){if(!this.impls[e])return null;if(this.impls[e].getVRAMByteLength)return this.impls[e].getVRAMByteLength(t);let r=0,s=4,n=this.getSize(t,e);if(!n)return null;for(;n[0]>1||n[1]>1;)r+=n[0]*n[1]*s,n[0]=Math.max(Math.floor(n[0]/2),1),n[1]=Math.max(Math.floor(n[1]/2),1);return r+=1*s,r}static mimeTypeToExtension(t){return t==="image/jpeg"?"jpg":t.split("/").pop()}static extensionToMimeType(t){return t==="jpg"?"image/jpeg":t?`image/${t}`:""}};function X0(t,e){if(e>t.byteLength)throw new TypeError("Corrupt JPG, exceeded buffer limits");if(t.getUint8(e)!==255)throw new TypeError("Invalid JPG, marker table corrupted");return t}var Gr=class{static basename(t){let e=t.split(/[\\/]/).pop();return e.substring(0,e.lastIndexOf("."))}static extension(t){if(t.startsWith("data:image/")){let e=t.match(/data:(image\/\w+)/)[1];return Tt.mimeTypeToExtension(e)}else{if(t.startsWith("data:model/gltf+json"))return"gltf";if(t.startsWith("data:model/gltf-binary"))return"glb";if(t.startsWith("data:application/"))return"bin"}return t.split(/[\\/]/).pop().split(/[.]/).pop()}},go=typeof Float32Array<"u"?Float32Array:Array;Math.PI/180;180/Math.PI;function $0(){var t=new go(3);return go!=Float32Array&&(t[0]=0,t[1]=0,t[2]=0),t}function po(t){var e=t[0],r=t[1],s=t[2];return Math.sqrt(e*e+r*r+s*s)}function Y0(t,e,r){var s=e[0],n=e[1],a=e[2],i=r[3]*s+r[7]*n+r[11]*a+r[15];return i=i||1,t[0]=(r[0]*s+r[4]*n+r[8]*a+r[12])/i,t[1]=(r[1]*s+r[5]*n+r[9]*a+r[13])/i,t[2]=(r[2]*s+r[6]*n+r[10]*a+r[14])/i,t}(function(){var t=$0();return function(e,r,s,n,a,i){var o,c;for(r||(r=3),s||(s=0),n?c=Math.min(n*r+s,e.length):c=e.length,o=s;o<c;o+=r)t[0]=e[o],t[1]=e[o+1],t[2]=e[o+2],a(t,t,i),e[o]=t[0],e[o+1]=t[1],e[o+2]=t[2];return e}})();function Kd(t){let e=Vd(),r=t.propertyType==="Node"?[t]:t.listChildren();for(let s of r)s.traverse(n=>{let a=n.getMesh();if(!a)return;let i=J0(a,n.getWorldMatrix());i.min.every(isFinite)&&i.max.every(isFinite)&&(mo(i.min,e),mo(i.max,e))});return e}function J0(t,e){let r=Vd();for(let s of t.listPrimitives()){let n=s.getAttribute("POSITION"),a=s.getIndices();if(!n)continue;let i=[0,0,0],o=[0,0,0];for(let c=0,l=a?a.getCount():n.getCount();c<l;c++){let d=a?a.getScalar(c):c;i=n.getElement(d,i),o=Y0(o,i,e),mo(o,r)}}return r}function mo(t,e){for(let r=0;r<3;r++)e.min[r]=Math.min(t[r],e.min[r]),e.max[r]=Math.max(t[r],e.max[r])}function Vd(){return{min:[1/0,1/0,1/0],max:[-1/0,-1/0,-1/0]}}var Pd="https://null.example",bo=class{static DEFAULT_INIT={};static PROTOCOL_REGEXP=/^[a-zA-Z]+:\/\//;static dirname(t){let e=t.lastIndexOf("/");return e===-1?"./":t.substring(0,e+1)}static basename(t){return Gr.basename(new URL(t,Pd).pathname)}static extension(t){return Gr.extension(new URL(t,Pd).pathname)}static resolve(t,e){if(!this.isRelativePath(e))return e;let r=t.split("/"),s=e.split("/");r.pop();for(let n=0;n<s.length;n++)s[n]!=="."&&(s[n]===".."?r.pop():r.push(s[n]));return r.join("/")}static isAbsoluteURL(t){return this.PROTOCOL_REGEXP.test(t)}static isRelativePath(t){return!/^(?:[a-zA-Z]+:)?\//.test(t)}};function Fd(t){return Object.prototype.toString.call(t)==="[object Object]"}function Tr(t){if(Fd(t)===!1)return!1;let e=t.constructor;if(e===void 0)return!0;let r=e.prototype;return!(Fd(r)===!1||Object.hasOwn(r,"isPrototypeOf")===!1)}var Q0=(function(t){return t[t.SILENT=4]="SILENT",t[t.ERROR=3]="ERROR",t[t.WARN=2]="WARN",t[t.INFO=1]="INFO",t[t.DEBUG=0]="DEBUG",t})({}),Wn=class Hd{verbosity;static Verbosity=Q0;static DEFAULT_INSTANCE=new Hd(1);constructor(e){this.verbosity=e}debug(e){this.verbosity<=0&&console.debug(e)}info(e){this.verbosity<=1&&console.info(e)}warn(e){this.verbosity<=2&&console.warn(e)}error(e){this.verbosity<=3&&console.error(e)}};function Z0(t){var e=t[0],r=t[1],s=t[2],n=t[3],a=t[4],i=t[5],o=t[6],c=t[7],l=t[8],d=t[9],u=t[10],b=t[11],g=t[12],p=t[13],f=t[14],m=t[15],h=e*i-r*a,y=e*o-s*a,v=r*o-s*i,x=l*p-d*g,M=l*f-u*g,E=d*f-u*p,T=e*E-r*M+s*x,A=a*E-i*M+o*x,_=l*v-d*y+u*h,I=g*v-p*y+f*h;return c*T-n*A+m*_-b*I}function ey(t,e,r){var s=e[0],n=e[1],a=e[2],i=e[3],o=e[4],c=e[5],l=e[6],d=e[7],u=e[8],b=e[9],g=e[10],p=e[11],f=e[12],m=e[13],h=e[14],y=e[15],v=r[0],x=r[1],M=r[2],E=r[3];return t[0]=v*s+x*o+M*u+E*f,t[1]=v*n+x*c+M*b+E*m,t[2]=v*a+x*l+M*g+E*h,t[3]=v*i+x*d+M*p+E*y,v=r[4],x=r[5],M=r[6],E=r[7],t[4]=v*s+x*o+M*u+E*f,t[5]=v*n+x*c+M*b+E*m,t[6]=v*a+x*l+M*g+E*h,t[7]=v*i+x*d+M*p+E*y,v=r[8],x=r[9],M=r[10],E=r[11],t[8]=v*s+x*o+M*u+E*f,t[9]=v*n+x*c+M*b+E*m,t[10]=v*a+x*l+M*g+E*h,t[11]=v*i+x*d+M*p+E*y,v=r[12],x=r[13],M=r[14],E=r[15],t[12]=v*s+x*o+M*u+E*f,t[13]=v*n+x*c+M*b+E*m,t[14]=v*a+x*l+M*g+E*h,t[15]=v*i+x*d+M*p+E*y,t}function ty(t,e){var r=e[0],s=e[1],n=e[2],a=e[4],i=e[5],o=e[6],c=e[8],l=e[9],d=e[10];return t[0]=Math.sqrt(r*r+s*s+n*n),t[1]=Math.sqrt(a*a+i*i+o*o),t[2]=Math.sqrt(c*c+l*l+d*d),t}function ry(t,e){var r=new go(3);ty(r,e);var s=1/r[0],n=1/r[1],a=1/r[2],i=e[0]*s,o=e[1]*n,c=e[2]*a,l=e[4]*s,d=e[5]*n,u=e[6]*a,b=e[8]*s,g=e[9]*n,p=e[10]*a,f=i+d+p,m=0;return f>0?(m=Math.sqrt(f+1)*2,t[3]=.25*m,t[0]=(u-g)/m,t[1]=(b-c)/m,t[2]=(o-l)/m):i>d&&i>p?(m=Math.sqrt(1+i-d-p)*2,t[3]=(u-g)/m,t[0]=.25*m,t[1]=(o+l)/m,t[2]=(b+c)/m):d>p?(m=Math.sqrt(1+d-i-p)*2,t[3]=(b-c)/m,t[0]=(o+l)/m,t[1]=.25*m,t[2]=(u+g)/m):(m=Math.sqrt(1+p-i-d)*2,t[3]=(o-l)/m,t[0]=(b+c)/m,t[1]=(u+g)/m,t[2]=.25*m),t}var _e=class Ts{static identity(e){return e}static eq(e,r,s=1e-5){if(e.length!==r.length)return!1;for(let n=0;n<e.length;n++)if(Math.abs(e[n]-r[n])>s)return!1;return!0}static clamp(e,r,s){return e<r?r:e>s?s:e}static decodeNormalizedInt(e,r){switch(r){case 5126:return e;case 5123:return e/65535;case 5121:return e/255;case 5122:return Math.max(e/32767,-1);case 5120:return Math.max(e/127,-1);default:throw new Error("Invalid component type.")}}static encodeNormalizedInt(e,r){switch(r){case 5126:return e;case 5123:return Math.round(Ts.clamp(e,0,1)*65535);case 5121:return Math.round(Ts.clamp(e,0,1)*255);case 5122:return Math.round(Ts.clamp(e,-1,1)*32767);case 5120:return Math.round(Ts.clamp(e,-1,1)*127);default:throw new Error("Invalid component type.")}}static decompose(e,r,s,n){let a=po([e[0],e[1],e[2]]),i=po([e[4],e[5],e[6]]),o=po([e[8],e[9],e[10]]);Z0(e)<0&&(a=-a),r[0]=e[12],r[1]=e[13],r[2]=e[14];let c=e.slice(),l=1/a,d=1/i,u=1/o;c[0]*=l,c[1]*=l,c[2]*=l,c[4]*=d,c[5]*=d,c[6]*=d,c[8]*=u,c[9]*=u,c[10]*=u,ry(s,c),n[0]=a,n[1]=i,n[2]=o}static compose(e,r,s,n){let a=n,i=r[0],o=r[1],c=r[2],l=r[3],d=i+i,u=o+o,b=c+c,g=i*d,p=i*u,f=i*b,m=o*u,h=o*b,y=c*b,v=l*d,x=l*u,M=l*b,E=s[0],T=s[1],A=s[2];return a[0]=(1-(m+y))*E,a[1]=(p+M)*E,a[2]=(f-x)*E,a[3]=0,a[4]=(p-M)*T,a[5]=(1-(g+y))*T,a[6]=(h+v)*T,a[7]=0,a[8]=(f+x)*A,a[9]=(h-v)*A,a[10]=(1-(g+m))*A,a[11]=0,a[12]=e[0],a[13]=e[1],a[14]=e[2],a[15]=1,a}};function sy(t,e){if(!!t!=!!e)return!1;let r=t.getChild(),s=e.getChild();return r===s||r.equals(s)}function ny(t,e){if(!!t!=!!e)return!1;let r=t.values(),s=e.values();if(r.length!==s.length)return!1;for(let n=0;n<r.length;n++){let a=r[n],i=s[n];if(a.getChild()!==i.getChild()&&!a.getChild().equals(i.getChild()))return!1}return!0}function ay(t,e){if(!!t!=!!e)return!1;let r=t.keys(),s=e.keys();if(r.length!==s.length)return!1;for(let n of r){let a=t.get(n),i=e.get(n);if(!!a!=!!i)return!1;let o=a.getChild(),c=i.getChild();if(o!==c&&!o.equals(c))return!1}return!0}function qd(t,e){if(t===e)return!0;if(!!t!=!!e||!t||!e||t.length!==e.length)return!1;for(let r=0;r<t.length;r++)if(t[r]!==e[r])return!1;return!0}function Wd(t,e){if(t===e)return!0;if(!!t!=!!e)return!1;if(!Tr(t)||!Tr(e))return t===e;let r=t,s=e,n=0,a=0,i;for(i in r)n++;for(i in s)a++;if(n!==a)return!1;for(i in r){let o=r[i],c=s[i];if(Vn(o)&&Vn(c)){if(!qd(o,c))return!1}else if(Tr(o)&&Tr(c)){if(!Wd(o,c))return!1}else if(o!==c)return!1}return!0}function Vn(t){return Array.isArray(t)||ArrayBuffer.isView(t)}var iy="23456789abdegjkmnpqrvwxyzABDEGJKMNPQRVWXYZ",oy=999,cy=6,Ld=new Set,ly=function(){let t="";for(let e=0;e<cy;e++)t+=iy.charAt(Math.floor(Math.random()*42));return t},dy=function(){for(let t=0;t<oy;t++){let e=ly();if(!Ld.has(e))return Ld.add(e),e}return""},$t=t=>t,uy=new Set,xo=class extends Cd{constructor(t,e=""){super(t),this[ye].name=e,this.init(),this.dispatchEvent({type:"create"})}getGraph(){return this.graph}getDefaults(){return Object.assign(super.getDefaults(),{name:"",extras:{}})}set(t,e){return Array.isArray(e)&&(e=e.slice()),super.set(t,e)}getName(){return this.get("name")}setName(t){return this.set("name",t)}getExtras(){return this.get("extras")}setExtras(t){return this.set("extras",t)}clone(){let t=this.constructor;return new t(this.graph).copy(this,$t)}copy(t,e=$t){for(let r in this[ye]){let s=this[ye][r];if(s instanceof qt)this[Ht].has(r)||s.dispose();else if(s instanceof Ve||s instanceof Se)for(let n of s.values())n.dispose();else if(s instanceof Ue)for(let n of s.values())n.dispose()}for(let r in t[ye]){let s=this[ye][r],n=t[ye][r];if(n instanceof qt)this[Ht].has(r)?s.getChild().copy(e(n.getChild()),e):this.setRef(r,e(n.getChild()),n.getAttributes());else if(n instanceof Se||n instanceof Ve)for(let a of n.values())this.addRef(r,e(a.getChild()),a.getAttributes());else if(n instanceof Ue)for(let a of n.keys()){let i=n.get(a);this.setRefMap(r,a,e(i.getChild()),i.getAttributes())}else Tr(n)?this[ye][r]=JSON.parse(JSON.stringify(n)):Array.isArray(n)||n instanceof ArrayBuffer||ArrayBuffer.isView(n)?this[ye][r]=n.slice():this[ye][r]=n}return this}equals(t,e=uy){if(this===t)return!0;if(this.propertyType!==t.propertyType)return!1;for(let r in this[ye]){if(e.has(r))continue;let s=this[ye][r],n=t[ye][r];if(s instanceof qt||n instanceof qt){if(!sy(s,n))return!1}else if(s instanceof Se||n instanceof Se||s instanceof Ve||n instanceof Ve){if(!ny(s,n))return!1}else if(s instanceof Ue||n instanceof Ue){if(!ay(s,n))return!1}else if(Tr(s)||Tr(n)){if(!Wd(s,n))return!1}else if(Vn(s)||Vn(n)){if(!qd(s,n))return!1}else if(s!==n)return!1}return!0}detach(){return this.graph.disconnectParents(this,t=>t.propertyType!=="Root"),this}listParents(){return this.graph.listParents(this)}},Ze=class extends xo{getDefaults(){return Object.assign(super.getDefaults(),{extensions:new Ue})}getExtension(t){return this.getRefMap("extensions",t)}setExtension(t,e){return e&&e._validateParent(this),this.setRefMap("extensions",t,e)}listExtensions(){return this.listRefMapValues("extensions")}},Q=class ze extends Ze{static Type={SCALAR:"SCALAR",VEC2:"VEC2",VEC3:"VEC3",VEC4:"VEC4",MAT2:"MAT2",MAT3:"MAT3",MAT4:"MAT4"};static ComponentType={BYTE:5120,UNSIGNED_BYTE:5121,SHORT:5122,UNSIGNED_SHORT:5123,UNSIGNED_INT:5125,FLOAT:5126,FLOAT16:5131,FLOAT64:5130};init(){this.propertyType="Accessor"}getDefaults(){return Object.assign(super.getDefaults(),{array:null,type:ze.Type.SCALAR,componentType:ze.ComponentType.FLOAT,normalized:!1,sparse:!1,buffer:null})}static getElementSize(e){switch(e){case ze.Type.SCALAR:return 1;case ze.Type.VEC2:return 2;case ze.Type.VEC3:return 3;case ze.Type.VEC4:return 4;case ze.Type.MAT2:return 4;case ze.Type.MAT3:return 9;case ze.Type.MAT4:return 16;default:throw new Error("Unexpected type: "+e)}}static getComponentSize(e){switch(e){case ze.ComponentType.BYTE:case ze.ComponentType.UNSIGNED_BYTE:return 1;case ze.ComponentType.SHORT:case ze.ComponentType.UNSIGNED_SHORT:return 2;case ze.ComponentType.UNSIGNED_INT:case ze.ComponentType.FLOAT:return 4;case ze.ComponentType.FLOAT16:return 2;case ze.ComponentType.FLOAT64:return 8;default:throw new Error("Unexpected component type: "+e)}}getMinNormalized(e){let r=this.getNormalized(),s=this.getElementSize(),n=this.getComponentType();if(this.getMin(e),r)for(let a=0;a<s;a++)e[a]=_e.decodeNormalizedInt(e[a],n);return e}getMin(e){let r=this.getArray(),s=this.getCount(),n=this.getElementSize();for(let a=0;a<n;a++)e[a]=1/0;for(let a=0;a<s*n;a+=n)for(let i=0;i<n;i++){let o=r[a+i];Number.isFinite(o)&&(e[i]=Math.min(e[i],o))}return e}getMaxNormalized(e){let r=this.getNormalized(),s=this.getElementSize(),n=this.getComponentType();if(this.getMax(e),r)for(let a=0;a<s;a++)e[a]=_e.decodeNormalizedInt(e[a],n);return e}getMax(e){let r=this.get("array"),s=this.getCount(),n=this.getElementSize();for(let a=0;a<n;a++)e[a]=-1/0;for(let a=0;a<s*n;a+=n)for(let i=0;i<n;i++){let o=r[a+i];Number.isFinite(o)&&(e[i]=Math.max(e[i],o))}return e}getCount(){let e=this.get("array");return e?e.length/this.getElementSize():0}getType(){return this.get("type")}setType(e){return this.set("type",e)}getElementSize(){return ze.getElementSize(this.get("type"))}getComponentSize(){return this.get("array").BYTES_PER_ELEMENT}getComponentType(){return this.get("componentType")}getNormalized(){return this.get("normalized")}setNormalized(e){return this.set("normalized",e)}getScalar(e){let r=this.getElementSize(),s=this.getComponentType(),n=this.getArray();return this.getNormalized()?_e.decodeNormalizedInt(n[e*r],s):n[e*r]}setScalar(e,r){let s=this.getElementSize(),n=this.getComponentType(),a=this.getArray();return this.getNormalized()?a[e*s]=_e.encodeNormalizedInt(r,n):a[e*s]=r,this}getElement(e,r){let s=this.getNormalized(),n=this.getElementSize(),a=this.getComponentType(),i=this.getArray();for(let o=0;o<n;o++)s?r[o]=_e.decodeNormalizedInt(i[e*n+o],a):r[o]=i[e*n+o];return r}setElement(e,r){let s=this.getNormalized(),n=this.getElementSize(),a=this.getComponentType(),i=this.getArray();for(let o=0;o<n;o++)s?i[e*n+o]=_e.encodeNormalizedInt(r[o],a):i[e*n+o]=r[o];return this}getSparse(){return this.get("sparse")}setSparse(e){return this.set("sparse",e)}getBuffer(){return this.getRef("buffer")}setBuffer(e){return this.setRef("buffer",e)}getArray(){return this.get("array")}setArray(e){return this.set("componentType",e?fy(e):ze.ComponentType.FLOAT),this.set("array",e),this}getByteLength(){let e=this.get("array");return e?e.byteLength:0}};function fy(t){switch(t.constructor){case Float32Array:return Q.ComponentType.FLOAT;case Uint32Array:return Q.ComponentType.UNSIGNED_INT;case Uint16Array:return Q.ComponentType.UNSIGNED_SHORT;case Uint8Array:return Q.ComponentType.UNSIGNED_BYTE;case Int16Array:return Q.ComponentType.SHORT;case Int8Array:return Q.ComponentType.BYTE;case Float64Array:return Q.ComponentType.FLOAT64}if(typeof Float16Array<"u"&&t.constructor===Float16Array)return Q.ComponentType.FLOAT16;throw new Error("Unknown accessor componentType.")}var Xd=class extends Ze{init(){this.propertyType="Animation"}getDefaults(){return Object.assign(super.getDefaults(),{channels:new Se,samplers:new Se})}addChannel(t){return this.addRef("channels",t)}removeChannel(t){return this.removeRef("channels",t)}listChannels(){return this.listRefs("channels")}addSampler(t){return this.addRef("samplers",t)}removeSampler(t){return this.removeRef("samplers",t)}listSamplers(){return this.listRefs("samplers")}},wo=class extends Ze{static TargetPath={TRANSLATION:"translation",ROTATION:"rotation",SCALE:"scale",WEIGHTS:"weights"};init(){this.propertyType="AnimationChannel"}getDefaults(){return Object.assign(super.getDefaults(),{targetPath:null,targetNode:null,sampler:null})}getTargetPath(){return this.get("targetPath")}setTargetPath(t){return this.set("targetPath",t)}getTargetNode(){return this.getRef("targetNode")}setTargetNode(t){return this.setRef("targetNode",t)}getSampler(){return this.getRef("sampler")}setSampler(t){return this.setRef("sampler",t)}},Xn=class $d extends Ze{static Interpolation={LINEAR:"LINEAR",STEP:"STEP",CUBICSPLINE:"CUBICSPLINE"};init(){this.propertyType="AnimationSampler"}getDefaultAttributes(){return Object.assign(super.getDefaults(),{interpolation:$d.Interpolation.LINEAR,input:null,output:null})}getInterpolation(){return this.get("interpolation")}setInterpolation(e){return this.set("interpolation",e)}getInput(){return this.getRef("input")}setInput(e){return this.setRef("input",e,{usage:"OTHER"})}getOutput(){return this.getRef("output")}setOutput(e){return this.setRef("output",e,{usage:"OTHER"})}},Yd=class extends Ze{init(){this.propertyType="Buffer"}getDefaults(){return Object.assign(super.getDefaults(),{uri:""})}getURI(){return this.get("uri")}setURI(t){return this.set("uri",t)}},$n=class Jd extends Ze{static Type={PERSPECTIVE:"perspective",ORTHOGRAPHIC:"orthographic"};init(){this.propertyType="Camera"}getDefaults(){return Object.assign(super.getDefaults(),{type:Jd.Type.PERSPECTIVE,znear:.1,zfar:100,aspectRatio:null,yfov:Math.PI*2*50/360,xmag:1,ymag:1})}getType(){return this.get("type")}setType(e){return this.set("type",e)}getZNear(){return this.get("znear")}setZNear(e){return this.set("znear",e)}getZFar(){return this.get("zfar")}setZFar(e){return this.set("zfar",e)}getAspectRatio(){return this.get("aspectRatio")}setAspectRatio(e){return this.set("aspectRatio",e)}getYFov(){return this.get("yfov")}setYFov(e){return this.set("yfov",e)}getXMag(){return this.get("xmag")}setXMag(e){return this.set("xmag",e)}getYMag(){return this.get("ymag")}setYMag(e){return this.set("ymag",e)}},ie=class extends xo{static EXTENSION_NAME;_validateParent(t){if(!this.parentTypes.includes(t.propertyType))throw new Error(`Parent "${t.propertyType}" invalid for child "${this.propertyType}".`)}},Ae=class yo extends Ze{static WrapMode={CLAMP_TO_EDGE:33071,MIRRORED_REPEAT:33648,REPEAT:10497};static MagFilter={NEAREST:9728,LINEAR:9729};static MinFilter={NEAREST:9728,LINEAR:9729,NEAREST_MIPMAP_NEAREST:9984,LINEAR_MIPMAP_NEAREST:9985,NEAREST_MIPMAP_LINEAR:9986,LINEAR_MIPMAP_LINEAR:9987};init(){this.propertyType="TextureInfo"}getDefaults(){return Object.assign(super.getDefaults(),{texCoord:0,magFilter:null,minFilter:null,wrapS:yo.WrapMode.REPEAT,wrapT:yo.WrapMode.REPEAT})}getTexCoord(){return this.get("texCoord")}setTexCoord(e){return this.set("texCoord",e)}getMagFilter(){return this.get("magFilter")}setMagFilter(e){return this.set("magFilter",e)}getMinFilter(){return this.get("minFilter")}setMinFilter(e){return this.set("minFilter",e)}getWrapS(){return this.get("wrapS")}setWrapS(e){return this.set("wrapS",e)}getWrapT(){return this.get("wrapT")}setWrapT(e){return this.set("wrapT",e)}},{R:Dn,G:Un,B:zn,A:hy}=vt,Hn=class Qd extends Ze{static AlphaMode={OPAQUE:"OPAQUE",MASK:"MASK",BLEND:"BLEND"};init(){this.propertyType="Material"}getDefaults(){return Object.assign(super.getDefaults(),{alphaMode:Qd.AlphaMode.OPAQUE,alphaCutoff:.5,doubleSided:!1,baseColorFactor:[1,1,1,1],baseColorTexture:null,baseColorTextureInfo:new Ae(this.graph,"baseColorTextureInfo"),emissiveFactor:[0,0,0],emissiveTexture:null,emissiveTextureInfo:new Ae(this.graph,"emissiveTextureInfo"),normalScale:1,normalTexture:null,normalTextureInfo:new Ae(this.graph,"normalTextureInfo"),occlusionStrength:1,occlusionTexture:null,occlusionTextureInfo:new Ae(this.graph,"occlusionTextureInfo"),roughnessFactor:1,metallicFactor:1,metallicRoughnessTexture:null,metallicRoughnessTextureInfo:new Ae(this.graph,"metallicRoughnessTextureInfo")})}getDoubleSided(){return this.get("doubleSided")}setDoubleSided(e){return this.set("doubleSided",e)}getAlpha(){return this.get("baseColorFactor")[3]}setAlpha(e){let r=this.get("baseColorFactor").slice();return r[3]=e,this.set("baseColorFactor",r)}getAlphaMode(){return this.get("alphaMode")}setAlphaMode(e){return this.set("alphaMode",e)}getAlphaCutoff(){return this.get("alphaCutoff")}setAlphaCutoff(e){return this.set("alphaCutoff",e)}getBaseColorFactor(){return this.get("baseColorFactor")}setBaseColorFactor(e){return this.set("baseColorFactor",e)}getBaseColorTexture(){return this.getRef("baseColorTexture")}getBaseColorTextureInfo(){return this.getRef("baseColorTexture")?this.getRef("baseColorTextureInfo"):null}setBaseColorTexture(e){return this.setRef("baseColorTexture",e,{channels:Dn|Un|zn|hy,isColor:!0})}getEmissiveFactor(){return this.get("emissiveFactor")}setEmissiveFactor(e){return this.set("emissiveFactor",e)}getEmissiveTexture(){return this.getRef("emissiveTexture")}getEmissiveTextureInfo(){return this.getRef("emissiveTexture")?this.getRef("emissiveTextureInfo"):null}setEmissiveTexture(e){return this.setRef("emissiveTexture",e,{channels:Dn|Un|zn,isColor:!0})}getNormalScale(){return this.get("normalScale")}setNormalScale(e){return this.set("normalScale",e)}getNormalTexture(){return this.getRef("normalTexture")}getNormalTextureInfo(){return this.getRef("normalTexture")?this.getRef("normalTextureInfo"):null}setNormalTexture(e){return this.setRef("normalTexture",e,{channels:Dn|Un|zn})}getOcclusionStrength(){return this.get("occlusionStrength")}setOcclusionStrength(e){return this.set("occlusionStrength",e)}getOcclusionTexture(){return this.getRef("occlusionTexture")}getOcclusionTextureInfo(){return this.getRef("occlusionTexture")?this.getRef("occlusionTextureInfo"):null}setOcclusionTexture(e){return this.setRef("occlusionTexture",e,{channels:Dn})}getRoughnessFactor(){return this.get("roughnessFactor")}setRoughnessFactor(e){return this.set("roughnessFactor",e)}getMetallicFactor(){return this.get("metallicFactor")}setMetallicFactor(e){return this.set("metallicFactor",e)}getMetallicRoughnessTexture(){return this.getRef("metallicRoughnessTexture")}getMetallicRoughnessTextureInfo(){return this.getRef("metallicRoughnessTexture")?this.getRef("metallicRoughnessTextureInfo"):null}setMetallicRoughnessTexture(e){return this.setRef("metallicRoughnessTexture",e,{channels:Un|zn})}},Zd=class extends Ze{init(){this.propertyType="Mesh"}getDefaults(){return Object.assign(super.getDefaults(),{weights:[],primitives:new Se})}addPrimitive(t){return this.addRef("primitives",t)}removePrimitive(t){return this.removeRef("primitives",t)}listPrimitives(){return this.listRefs("primitives")}getWeights(){return this.get("weights")}setWeights(t){return this.set("weights",t)}},eu=class extends Ze{init(){this.propertyType="Node"}getDefaults(){return Object.assign(super.getDefaults(),{translation:[0,0,0],rotation:[0,0,0,1],scale:[1,1,1],weights:[],camera:null,mesh:null,skin:null,children:new Se})}copy(t,e=$t){if(e===$t)throw new Error("Node cannot be copied.");return super.copy(t,e)}getTranslation(){return this.get("translation")}getRotation(){return this.get("rotation")}getScale(){return this.get("scale")}setTranslation(t){return this.set("translation",t)}setRotation(t){return this.set("rotation",t)}setScale(t){return this.set("scale",t)}getMatrix(){return _e.compose(this.get("translation"),this.get("rotation"),this.get("scale"),[])}setMatrix(t){let e=this.get("translation").slice(),r=this.get("rotation").slice(),s=this.get("scale").slice();return _e.decompose(t,e,r,s),this.set("translation",e).set("rotation",r).set("scale",s)}getWorldTranslation(){let t=[0,0,0];return _e.decompose(this.getWorldMatrix(),t,[0,0,0,1],[1,1,1]),t}getWorldRotation(){let t=[0,0,0,1];return _e.decompose(this.getWorldMatrix(),[0,0,0],t,[1,1,1]),t}getWorldScale(){let t=[1,1,1];return _e.decompose(this.getWorldMatrix(),[0,0,0],[0,0,0,1],t),t}getWorldMatrix(){let t=[];for(let s=this;s!=null;s=s.getParentNode())t.push(s);let e,r=t.pop().getMatrix();for(;e=t.pop();)ey(r,r,e.getMatrix());return r}addChild(t){let e=t.getParentNode();e&&e.removeChild(t);for(let r of t.listParents())r.propertyType==="Scene"&&r.removeChild(t);return this.addRef("children",t)}removeChild(t){return this.removeRef("children",t)}listChildren(){return this.listRefs("children")}getParentNode(){for(let t of this.listParents())if(t.propertyType==="Node")return t;return null}getMesh(){return this.getRef("mesh")}setMesh(t){return this.setRef("mesh",t)}getCamera(){return this.getRef("camera")}setCamera(t){return this.setRef("camera",t)}getSkin(){return this.getRef("skin")}setSkin(t){return this.setRef("skin",t)}getWeights(){return this.get("weights")}setWeights(t){return this.set("weights",t)}traverse(t){t(this);for(let e of this.listChildren())e.traverse(t);return this}},As=class tu extends Ze{static Mode={POINTS:0,LINES:1,LINE_LOOP:2,LINE_STRIP:3,TRIANGLES:4,TRIANGLE_STRIP:5,TRIANGLE_FAN:6};init(){this.propertyType="Primitive"}getDefaults(){return Object.assign(super.getDefaults(),{mode:tu.Mode.TRIANGLES,material:null,indices:null,attributes:new Ue,targets:new Se})}getIndices(){return this.getRef("indices")}setIndices(e){return this.setRef("indices",e,{usage:"ELEMENT_ARRAY_BUFFER"})}getAttribute(e){return this.getRefMap("attributes",e)}setAttribute(e,r){return this.setRefMap("attributes",e,r,{usage:"ARRAY_BUFFER"})}listAttributes(){return this.listRefMapValues("attributes")}listSemantics(){return this.listRefMapKeys("attributes")}getMaterial(){return this.getRef("material")}setMaterial(e){return this.setRef("material",e)}getMode(){return this.get("mode")}setMode(e){return this.set("mode",e)}listTargets(){return this.listRefs("targets")}addTarget(e){return this.addRef("targets",e)}removeTarget(e){return this.removeRef("targets",e)}},py=class extends xo{init(){this.propertyType="PrimitiveTarget"}getDefaults(){return Object.assign(super.getDefaults(),{attributes:new Ue})}getAttribute(t){return this.getRefMap("attributes",t)}setAttribute(t,e){return this.setRefMap("attributes",t,e,{usage:"ARRAY_BUFFER"})}listAttributes(){return this.listRefMapValues("attributes")}listSemantics(){return this.listRefMapKeys("attributes")}},ru=class extends Ze{init(){this.propertyType="Scene"}getDefaults(){return Object.assign(super.getDefaults(),{children:new Se})}copy(t,e=$t){if(e===$t)throw new Error("Scene cannot be copied.");return super.copy(t,e)}addChild(t){let e=t.getParentNode();return e&&e.removeChild(t),this.addRef("children",t)}removeChild(t){return this.removeRef("children",t)}listChildren(){return this.listRefs("children")}traverse(t){for(let e of this.listChildren())e.traverse(t);return this}},su=class extends Ze{init(){this.propertyType="Skin"}getDefaults(){return Object.assign(super.getDefaults(),{skeleton:null,inverseBindMatrices:null,joints:new Se})}getSkeleton(){return this.getRef("skeleton")}setSkeleton(t){return this.setRef("skeleton",t)}getInverseBindMatrices(){return this.getRef("inverseBindMatrices")}setInverseBindMatrices(t){return this.setRef("inverseBindMatrices",t,{usage:"INVERSE_BIND_MATRICES"})}addJoint(t){return this.addRef("joints",t)}removeJoint(t){return this.removeRef("joints",t)}listJoints(){return this.listRefs("joints")}},nu=class extends Ze{init(){this.propertyType="Texture"}getDefaults(){return Object.assign(super.getDefaults(),{image:null,mimeType:"",uri:""})}getMimeType(){return this.get("mimeType")||Tt.extensionToMimeType(Gr.extension(this.get("uri")))}setMimeType(t){return this.set("mimeType",t)}getURI(){return this.get("uri")}setURI(t){this.set("uri",t);let e=Tt.extensionToMimeType(Gr.extension(t));return e&&this.set("mimeType",e),this}getImage(){return this.get("image")}setImage(t){return this.set("image",se.assertView(t))}getSize(){let t=this.get("image");return t?Tt.getSize(t,this.getMimeType()):null}},Mo=class extends Ze{_extensions=new Set;init(){this.propertyType="Root"}getDefaults(){return Object.assign(super.getDefaults(),{asset:{generator:`glTF-Transform ${zd}`,version:"2.0"},defaultScene:null,accessors:new Se,animations:new Se,buffers:new Se,cameras:new Se,materials:new Se,meshes:new Se,nodes:new Se,scenes:new Se,skins:new Se,textures:new Se})}constructor(t){super(t),t.addEventListener("node:create",e=>{this._addChildOfRoot(e.target)})}clone(){throw new Error("Root cannot be cloned.")}copy(t,e=$t){if(e===$t)throw new Error("Root cannot be copied.");this.set("asset",{...t.get("asset")}),this.setName(t.getName()),this.setExtras({...t.getExtras()}),this.setDefaultScene(t.getDefaultScene()?e(t.getDefaultScene()):null);for(let r of t.listRefMapKeys("extensions")){let s=t.getExtension(r);this.setExtension(r,e(s))}return this}_addChildOfRoot(t){return t instanceof ru?this.addRef("scenes",t):t instanceof eu?this.addRef("nodes",t):t instanceof $n?this.addRef("cameras",t):t instanceof su?this.addRef("skins",t):t instanceof Zd?this.addRef("meshes",t):t instanceof Hn?this.addRef("materials",t):t instanceof nu?this.addRef("textures",t):t instanceof Xd?this.addRef("animations",t):t instanceof Q?this.addRef("accessors",t):t instanceof Yd&&this.addRef("buffers",t),this}getAsset(){return this.get("asset")}listExtensionsUsed(){return Array.from(this._extensions)}listExtensionsRequired(){return this.listExtensionsUsed().filter(t=>t.isRequired())}_enableExtension(t){return this._extensions.add(t),this}_disableExtension(t){return this._extensions.delete(t),this}listScenes(){return this.listRefs("scenes")}setDefaultScene(t){return this.setRef("defaultScene",t)}getDefaultScene(){return this.getRef("defaultScene")}listNodes(){return this.listRefs("nodes")}listCameras(){return this.listRefs("cameras")}listSkins(){return this.listRefs("skins")}listMeshes(){return this.listRefs("meshes")}listMaterials(){return this.listRefs("materials")}listTextures(){return this.listRefs("textures")}listAnimations(){return this.listRefs("animations")}listAccessors(){return this.listRefs("accessors")}listBuffers(){return this.listRefs("buffers")}},by=class vo{_graph=new ho;_root=new Mo(this._graph);_logger=Wn.DEFAULT_INSTANCE;static _GRAPH_DOCUMENTS=new WeakMap;static fromGraph(e){return vo._GRAPH_DOCUMENTS.get(e)||null}constructor(){vo._GRAPH_DOCUMENTS.set(this._graph,this)}getRoot(){return this._root}getGraph(){return this._graph}getLogger(){return this._logger}setLogger(e){return this._logger=e,this}clone(){throw new Error("Use 'cloneDocument(source)' from '@gltf-transform/functions'.")}merge(e){throw new Error("Use 'mergeDocuments(target, source)' from '@gltf-transform/functions'.")}async transform(...e){let r=e.map(s=>s.name);for(let s of e)await s(this,{stack:r});return this}hasExtension(e){return this.getRoot().listExtensionsUsed().some(r=>r.extensionName===e)}createExtension(e){let r=e.EXTENSION_NAME;return this.getRoot().listExtensionsUsed().find(s=>s.extensionName===r)||new e(this)}disposeExtension(e){let r=this.getRoot().listExtensionsUsed().find(s=>s.extensionName===e);r&&r.dispose()}createScene(e=""){return new ru(this._graph,e)}createNode(e=""){return new eu(this._graph,e)}createCamera(e=""){return new $n(this._graph,e)}createSkin(e=""){return new su(this._graph,e)}createMesh(e=""){return new Zd(this._graph,e)}createPrimitive(){return new As(this._graph)}createPrimitiveTarget(e=""){return new py(this._graph,e)}createMaterial(e=""){return new Hn(this._graph,e)}createTexture(e=""){return new nu(this._graph,e)}createAnimation(e=""){return new Xd(this._graph,e)}createAnimationChannel(e=""){return new wo(this._graph,e)}createAnimationSampler(e=""){return new Xn(this._graph,e)}createAccessor(e="",r=null){return r||(r=this.getRoot().listBuffers()[0]),new Q(this._graph,e).setBuffer(r)}createBuffer(e=""){return new Yd(this._graph,e)}},Me=class{static EXTENSION_NAME;extensionName="";prereadTypes=[];prewriteTypes=[];readDependencies=[];writeDependencies=[];document;required=!1;properties=new Set;_listener;constructor(t){this.document=t,t.getRoot()._enableExtension(this),this._listener=r=>{let s=r,n=s.target;n instanceof ie&&n.extensionName===this.extensionName&&(s.type==="node:create"&&this._addExtensionProperty(n),s.type==="node:dispose"&&this._removeExtensionProperty(n))};let e=t.getGraph();e.addEventListener("node:create",this._listener),e.addEventListener("node:dispose",this._listener)}dispose(){this.document.getRoot()._disableExtension(this);let t=this.document.getGraph();t.removeEventListener("node:create",this._listener),t.removeEventListener("node:dispose",this._listener);for(let e of this.properties)e.dispose()}static register(){}isRequired(){return this.required}setRequired(t){return this.required=t,this}listProperties(){return Array.from(this.properties)}_addExtensionProperty(t){return this.properties.add(t),this}_removeExtensionProperty(t){return this.properties.delete(t),this}install(t,e){return this}preread(t,e){return this}prewrite(t,e){return this}},gy=class{jsonDoc;buffers=[];bufferViews=[];bufferViewBuffers=[];accessors=[];textures=[];textureInfos=new Map;materials=[];meshes=[];cameras=[];nodes=[];skins=[];animations=[];scenes=[];constructor(t){this.jsonDoc=t}setTextureInfo(t,e){this.textureInfos.set(t,e),e.texCoord!==void 0&&t.setTexCoord(e.texCoord),e.extras!==void 0&&t.setExtras(e.extras);let r=this.jsonDoc.json.textures[e.index];if(r.sampler===void 0)return;let s=this.jsonDoc.json.samplers[r.sampler];s.magFilter!==void 0&&t.setMagFilter(s.magFilter),s.minFilter!==void 0&&t.setMinFilter(s.minFilter),s.wrapS!==void 0&&t.setWrapS(s.wrapS),s.wrapT!==void 0&&t.setWrapT(s.wrapT)}},jd={logger:Wn.DEFAULT_INSTANCE,extensions:[],dependencies:{}},my=new Set(["Buffer","Texture","Material","Mesh","Primitive","Node","Scene"]),yy=class{static read(t,e=jd){let r={...jd,...e},{json:s}=t,n=new by().setLogger(r.logger);this.validate(t,r);let a=new gy(t),i=s.asset,o=n.getRoot().getAsset();i.copyright&&(o.copyright=i.copyright),i.extras&&(o.extras=i.extras),s.extras!==void 0&&n.getRoot().setExtras({...s.extras});let c=s.extensionsUsed||[],l=s.extensionsRequired||[];r.extensions.sort((h,y)=>h.EXTENSION_NAME>y.EXTENSION_NAME?1:-1);for(let h of r.extensions)if(c.includes(h.EXTENSION_NAME)){let y=n.createExtension(h).setRequired(l.includes(h.EXTENSION_NAME)),v=y.prereadTypes.filter(x=>!my.has(x));v.length&&r.logger.warn(`Preread hooks for some types (${v.join()}), requested by extension ${y.extensionName}, are unsupported. Please file an issue or a PR.`);for(let x of y.readDependencies)y.install(x,r.dependencies[x])}let d=s.buffers||[];n.getRoot().listExtensionsUsed().filter(h=>h.prereadTypes.includes("Buffer")).forEach(h=>h.preread(a,"Buffer")),a.buffers=d.map(h=>{let y=n.createBuffer(h.name);return h.extras&&y.setExtras(h.extras),h.uri&&h.uri.indexOf("__")!==0&&y.setURI(h.uri),y}),a.bufferViewBuffers=(s.bufferViews||[]).map((h,y)=>{if(!a.bufferViews[y]){let v=t.json.buffers[h.buffer],x=v.uri?t.resources[v.uri]:t.resources[Xt],M=h.byteOffset||0;a.bufferViews[y]=se.toView(x,M,h.byteLength)}return a.buffers[h.buffer]});let u=s.accessors||[];a.accessors=u.map(h=>{let y=a.bufferViewBuffers[h.bufferView],v=n.createAccessor(h.name,y).setType(h.type);return h.extras&&v.setExtras(h.extras),h.normalized!==void 0&&v.setNormalized(h.normalized),h.bufferView===void 0||v.setArray(Kn(h,a)),v});let b=s.images||[],g=s.textures||[];n.getRoot().listExtensionsUsed().filter(h=>h.prereadTypes.includes("Texture")).forEach(h=>h.preread(a,"Texture")),a.textures=b.map(h=>{let y=n.createTexture(h.name);if(h.extras&&y.setExtras(h.extras),h.bufferView!==void 0){let v=s.bufferViews[h.bufferView],x=t.json.buffers[v.buffer],M=x.uri?t.resources[x.uri]:t.resources[Xt],E=v.byteOffset||0,T=v.byteLength,A=M.slice(E,E+T);y.setImage(A)}else h.uri!==void 0&&(y.setImage(t.resources[h.uri]),h.uri.indexOf("__")!==0&&y.setURI(h.uri));if(h.mimeType!==void 0)y.setMimeType(h.mimeType);else if(h.uri){let v=Gr.extension(h.uri);y.setMimeType(Tt.extensionToMimeType(v))}return y}),n.getRoot().listExtensionsUsed().filter(h=>h.prereadTypes.includes("Material")).forEach(h=>h.preread(a,"Material")),a.materials=(s.materials||[]).map(h=>{let y=n.createMaterial(h.name);h.extras&&y.setExtras(h.extras),h.alphaMode!==void 0&&y.setAlphaMode(h.alphaMode),h.alphaCutoff!==void 0&&y.setAlphaCutoff(h.alphaCutoff),h.doubleSided!==void 0&&y.setDoubleSided(h.doubleSided);let v=h.pbrMetallicRoughness||{};if(v.baseColorFactor!==void 0&&y.setBaseColorFactor(v.baseColorFactor),h.emissiveFactor!==void 0&&y.setEmissiveFactor(h.emissiveFactor),v.metallicFactor!==void 0&&y.setMetallicFactor(v.metallicFactor),v.roughnessFactor!==void 0&&y.setRoughnessFactor(v.roughnessFactor),v.baseColorTexture!==void 0){let x=v.baseColorTexture,M=a.textures[g[x.index].source];y.setBaseColorTexture(M),a.setTextureInfo(y.getBaseColorTextureInfo(),x)}if(h.emissiveTexture!==void 0){let x=h.emissiveTexture,M=a.textures[g[x.index].source];y.setEmissiveTexture(M),a.setTextureInfo(y.getEmissiveTextureInfo(),x)}if(h.normalTexture!==void 0){let x=h.normalTexture,M=a.textures[g[x.index].source];y.setNormalTexture(M),a.setTextureInfo(y.getNormalTextureInfo(),x),h.normalTexture.scale!==void 0&&y.setNormalScale(h.normalTexture.scale)}if(h.occlusionTexture!==void 0){let x=h.occlusionTexture,M=a.textures[g[x.index].source];y.setOcclusionTexture(M),a.setTextureInfo(y.getOcclusionTextureInfo(),x),h.occlusionTexture.strength!==void 0&&y.setOcclusionStrength(h.occlusionTexture.strength)}if(v.metallicRoughnessTexture!==void 0){let x=v.metallicRoughnessTexture,M=a.textures[g[x.index].source];y.setMetallicRoughnessTexture(M),a.setTextureInfo(y.getMetallicRoughnessTextureInfo(),x)}return y}),n.getRoot().listExtensionsUsed().filter(h=>h.prereadTypes.includes("Mesh")).forEach(h=>h.preread(a,"Mesh"));let p=s.meshes||[];n.getRoot().listExtensionsUsed().filter(h=>h.prereadTypes.includes("Primitive")).forEach(h=>h.preread(a,"Primitive")),a.meshes=p.map(h=>{let y=n.createMesh(h.name);return h.extras&&y.setExtras(h.extras),h.weights!==void 0&&y.setWeights(h.weights),(h.primitives||[]).forEach(v=>{let x=n.createPrimitive();v.extras&&x.setExtras(v.extras),v.material!==void 0&&x.setMaterial(a.materials[v.material]),v.mode!==void 0&&x.setMode(v.mode);for(let[E,T]of Object.entries(v.attributes||{}))x.setAttribute(E,a.accessors[T]);v.indices!==void 0&&x.setIndices(a.accessors[v.indices]);let M=h.extras&&h.extras.targetNames||[];(v.targets||[]).forEach((E,T)=>{let A=M[T]||T.toString(),_=n.createPrimitiveTarget(A);for(let[I,R]of Object.entries(E))_.setAttribute(I,a.accessors[R]);x.addTarget(_)}),y.addPrimitive(x)}),y}),a.cameras=(s.cameras||[]).map(h=>{let y=n.createCamera(h.name).setType(h.type);if(h.extras&&y.setExtras(h.extras),h.type===$n.Type.PERSPECTIVE){let v=h.perspective;y.setYFov(v.yfov),y.setZNear(v.znear),v.zfar!==void 0&&y.setZFar(v.zfar),v.aspectRatio!==void 0&&y.setAspectRatio(v.aspectRatio)}else{let v=h.orthographic;y.setZNear(v.znear).setZFar(v.zfar).setXMag(v.xmag).setYMag(v.ymag)}return y});let f=s.nodes||[];n.getRoot().listExtensionsUsed().filter(h=>h.prereadTypes.includes("Node")).forEach(h=>h.preread(a,"Node")),a.nodes=f.map(h=>{let y=n.createNode(h.name);if(h.extras&&y.setExtras(h.extras),h.translation!==void 0&&y.setTranslation(h.translation),h.rotation!==void 0&&y.setRotation(h.rotation),h.scale!==void 0&&y.setScale(h.scale),h.matrix!==void 0){let v=[0,0,0],x=[0,0,0,1],M=[1,1,1];_e.decompose(h.matrix,v,x,M),y.setTranslation(v),y.setRotation(x),y.setScale(M)}return h.weights!==void 0&&y.setWeights(h.weights),y}),a.skins=(s.skins||[]).map(h=>{let y=n.createSkin(h.name);h.extras&&y.setExtras(h.extras),h.inverseBindMatrices!==void 0&&y.setInverseBindMatrices(a.accessors[h.inverseBindMatrices]),h.skeleton!==void 0&&y.setSkeleton(a.nodes[h.skeleton]);for(let v of h.joints)y.addJoint(a.nodes[v]);return y}),f.map((h,y)=>{let v=a.nodes[y];(h.children||[]).forEach(x=>v.addChild(a.nodes[x])),h.mesh!==void 0&&v.setMesh(a.meshes[h.mesh]),h.camera!==void 0&&v.setCamera(a.cameras[h.camera]),h.skin!==void 0&&v.setSkin(a.skins[h.skin])}),a.animations=(s.animations||[]).map(h=>{let y=n.createAnimation(h.name);h.extras&&y.setExtras(h.extras);let v=(h.samplers||[]).map(x=>{let M=n.createAnimationSampler().setInput(a.accessors[x.input]).setOutput(a.accessors[x.output]).setInterpolation(x.interpolation||Xn.Interpolation.LINEAR);return x.extras&&M.setExtras(x.extras),y.addSampler(M),M});return(h.channels||[]).forEach(x=>{let M=n.createAnimationChannel().setSampler(v[x.sampler]).setTargetPath(x.target.path);x.target.node!==void 0&&M.setTargetNode(a.nodes[x.target.node]),x.extras&&M.setExtras(x.extras),y.addChannel(M)}),y});let m=s.scenes||[];return n.getRoot().listExtensionsUsed().filter(h=>h.prereadTypes.includes("Scene")).forEach(h=>h.preread(a,"Scene")),a.scenes=m.map(h=>{let y=n.createScene(h.name);return h.extras&&y.setExtras(h.extras),(h.nodes||[]).map(v=>a.nodes[v]).forEach(v=>y.addChild(v)),y}),s.scene!==void 0&&n.getRoot().setDefaultScene(a.scenes[s.scene]),n.getRoot().listExtensionsUsed().forEach(h=>h.read(a)),u.forEach((h,y)=>{let v=a.accessors[y],x=!!h.sparse,M=!h.bufferView&&!v.getArray();(x||M)&&v.setSparse(!0).setArray(xy(h,a))}),n}static validate(t,e){let r=t.json;if(r.asset.version!=="2.0")throw new Error(`Unsupported glTF version, "${r.asset.version}".`);if(r.extensionsRequired){for(let s of r.extensionsRequired)if(!e.extensions.find(n=>n.EXTENSION_NAME===s))throw new Error(`Missing required extension, "${s}".`)}if(r.extensionsUsed)for(let s of r.extensionsUsed)e.extensions.find(n=>n.EXTENSION_NAME===s)||e.logger.warn(`Missing optional extension, "${s}".`)}};function vy(t,e){let r=e.jsonDoc,s=e.bufferViews[t.bufferView],n=r.json.bufferViews[t.bufferView],a=qn[t.componentType],i=Q.getElementSize(t.type),o=a.BYTES_PER_ELEMENT,c=t.byteOffset||0,l=new a(t.count*i),d=new DataView(s.buffer,s.byteOffset,s.byteLength),u=n.byteStride;for(let b=0;b<t.count;b++)for(let g=0;g<i;g++){let p=c+b*u+g*o,f;switch(t.componentType){case Q.ComponentType.FLOAT:f=d.getFloat32(p,!0);break;case Q.ComponentType.UNSIGNED_INT:f=d.getUint32(p,!0);break;case Q.ComponentType.UNSIGNED_SHORT:f=d.getUint16(p,!0);break;case Q.ComponentType.UNSIGNED_BYTE:f=d.getUint8(p);break;case Q.ComponentType.SHORT:f=d.getInt16(p,!0);break;case Q.ComponentType.BYTE:f=d.getInt8(p);break;case Q.ComponentType.FLOAT16:f=d.getFloat16(p,!0);break;case Q.ComponentType.FLOAT64:f=d.getFloat64(p,!0);break;default:throw new Error(`Unexpected componentType "${t.componentType}".`)}l[b*i+g]=f}return l}function Kn(t,e){let r=e.jsonDoc,s=e.bufferViews[t.bufferView],n=r.json.bufferViews[t.bufferView],a=qn[t.componentType],i=Q.getElementSize(t.type),o=a.BYTES_PER_ELEMENT,c=i*o;if(n.byteStride!==void 0&&n.byteStride!==c)return vy(t,e);let l=s.byteOffset+(t.byteOffset||0),d=t.count*i*o;return new a(s.buffer.slice(l,l+d))}function xy(t,e){let r=qn[t.componentType],s=Q.getElementSize(t.type),n;t.bufferView!==void 0?n=Kn(t,e):n=new r(t.count*s);let a=t.sparse;if(!a)return n;let i=a.count,o={...t,...a.indices,count:i,type:"SCALAR"},c={...t,...a.values,count:i},l=Kn(o,e),d=Kn(c,e);for(let u=0;u<o.count;u++)for(let b=0;b<s;b++)n[l[u]*s+b]=d[u*s+b];return n}var au=(function(t){return t[t.ARRAY_BUFFER=34962]="ARRAY_BUFFER",t[t.ELEMENT_ARRAY_BUFFER=34963]="ELEMENT_ARRAY_BUFFER",t})(au||{}),Wt=class{_doc;jsonDoc;options;static BufferViewTarget=au;static BufferViewUsage=V0;static USAGE_TO_TARGET={ARRAY_BUFFER:34962,ELEMENT_ARRAY_BUFFER:34963};accessorIndexMap=new Map;animationIndexMap=new Map;bufferIndexMap=new Map;cameraIndexMap=new Map;skinIndexMap=new Map;materialIndexMap=new Map;meshIndexMap=new Map;nodeIndexMap=new Map;imageIndexMap=new Map;textureDefIndexMap=new Map;textureInfoDefMap=new Map;samplerDefIndexMap=new Map;sceneIndexMap=new Map;imageBufferViews=[];otherBufferViews=new Map;otherBufferViewsIndexMap=new Map;extensionData={};bufferURIGenerator;imageURIGenerator;logger;_accessorUsageMap=new Map;accessorUsageGroupedByParent=new Set(["ARRAY_BUFFER"]);accessorParents=new Map;constructor(t,e,r){this._doc=t,this.jsonDoc=e,this.options=r;let s=t.getRoot(),n=s.listBuffers().length,a=s.listTextures().length;this.bufferURIGenerator=new Dd(n>1,()=>r.basename||"buffer"),this.imageURIGenerator=new Dd(a>1,i=>wy(t,i)||r.basename||"texture"),this.logger=t.getLogger()}createTextureInfoDef(t,e){let r={magFilter:e.getMagFilter()||void 0,minFilter:e.getMinFilter()||void 0,wrapS:e.getWrapS(),wrapT:e.getWrapT()},s=JSON.stringify(r);this.samplerDefIndexMap.has(s)||(this.samplerDefIndexMap.set(s,this.jsonDoc.json.samplers.length),this.jsonDoc.json.samplers.push(r));let n={source:this.imageIndexMap.get(t),sampler:this.samplerDefIndexMap.get(s)},a=JSON.stringify(n);this.textureDefIndexMap.has(a)||(this.textureDefIndexMap.set(a,this.jsonDoc.json.textures.length),this.jsonDoc.json.textures.push(n));let i={index:this.textureDefIndexMap.get(a)};return e.getTexCoord()!==0&&(i.texCoord=e.getTexCoord()),Object.keys(e.getExtras()).length>0&&(i.extras=e.getExtras()),this.textureInfoDefMap.set(e,i),i}createPropertyDef(t){let e={};return t.getName()&&(e.name=t.getName()),Object.keys(t.getExtras()).length>0&&(e.extras=t.getExtras()),e}createAccessorDef(t){let e=this.createPropertyDef(t);return e.type=t.getType(),e.componentType=t.getComponentType(),e.count=t.getCount(),this._doc.getGraph().listParentEdges(t).some(r=>r.getName()==="attributes"&&r.getAttributes().key==="POSITION"||r.getName()==="input")&&(e.max=t.getMax([]).map(Math.fround),e.min=t.getMin([]).map(Math.fround)),t.getNormalized()&&(e.normalized=t.getNormalized()),e}createImageData(t,e,r){if(this.options.format==="GLB")this.imageBufferViews.push(e),t.bufferView=this.jsonDoc.json.bufferViews.length,this.jsonDoc.json.bufferViews.push({buffer:0,byteOffset:-1,byteLength:e.byteLength});else{let s=Tt.mimeTypeToExtension(r.getMimeType());t.uri=this.imageURIGenerator.createURI(r,s),this.assignResourceURI(t.uri,e,!1)}}assignResourceURI(t,e,r){let s=this.jsonDoc.resources;if(!(t in s)){s[t]=e;return}if(e===s[t]){this.logger.warn(`Duplicate resource URI, "${t}".`);return}let n=`Resource URI "${t}" already assigned to different data.`;if(!r){this.logger.warn(n);return}throw new Error(n)}getAccessorUsage(t){let e=this._accessorUsageMap.get(t);if(e)return e;if(t.getSparse())return"SPARSE";for(let r of this._doc.getGraph().listParentEdges(t)){let{usage:s}=r.getAttributes();if(s)return s;r.getParent().propertyType!=="Root"&&this.logger.warn(`Missing attribute ".usage" on edge, "${r.getName()}".`)}return"OTHER"}addAccessorToUsageGroup(t,e){let r=this._accessorUsageMap.get(t);if(r&&r!==e)throw new Error(`Accessor with usage "${r}" cannot be reused as "${e}".`);return this._accessorUsageMap.set(t,e),this}},Dd=class{multiple;basename;counter={};constructor(t,e){this.multiple=t,this.basename=e}createURI(t,e){if(t.getURI())return t.getURI();if(this.multiple){let r=this.basename(t);return this.counter[r]=this.counter[r]||1,`${r}_${this.counter[r]++}.${e}`}else return`${this.basename(t)}.${e}`}};function wy(t,e){let r=t.getGraph().listParentEdges(e).find(s=>s.getParent()!==t.getRoot());return r?r.getName().replace(/texture$/i,""):""}var{BufferViewUsage:Gn}=Wt,{UNSIGNED_INT:My,UNSIGNED_SHORT:ky,UNSIGNED_BYTE:Sy}=Q.ComponentType,Ey=new Set(["Accessor","Buffer","Material","Mesh"]),Ty=class{static write(t,e){let r=t.getGraph(),s=t.getRoot(),n={asset:{generator:`glTF-Transform ${zd}`,...s.getAsset()},extras:{...s.getExtras()}},a={json:n,resources:{}},i=new Wt(t,a,e),o=e.logger||Wn.DEFAULT_INSTANCE,c=new Set(e.extensions.map(f=>f.EXTENSION_NAME)),l=t.getRoot().listExtensionsUsed().filter(f=>c.has(f.extensionName)).sort((f,m)=>f.extensionName>m.extensionName?1:-1),d=t.getRoot().listExtensionsRequired().filter(f=>c.has(f.extensionName)).sort((f,m)=>f.extensionName>m.extensionName?1:-1);l.length<t.getRoot().listExtensionsUsed().length&&o.warn("Some extensions were not registered for I/O, and will not be written.");for(let f of l){let m=f.prewriteTypes.filter(h=>!Ey.has(h));m.length&&o.warn(`Prewrite hooks for some types (${m.join()}), requested by extension ${f.extensionName}, are unsupported. Please file an issue or a PR.`);for(let h of f.writeDependencies)f.install(h,e.dependencies[h])}function u(f,m,h,y){let v=[],x=0;for(let E of f){let T=i.createAccessorDef(E);T.bufferView=n.bufferViews.length;let A=E.getArray(),_=se.pad(se.toView(A));T.byteOffset=x,x+=_.byteLength,v.push(_),i.accessorIndexMap.set(E,n.accessors.length),n.accessors.push(T)}let M={buffer:m,byteOffset:h,byteLength:se.concat(v).byteLength};return y&&(M.target=y),n.bufferViews.push(M),{buffers:v,byteLength:x}}function b(f,m,h){let y=f[0].getCount(),v=0;for(let A of f){let _=i.createAccessorDef(A);_.bufferView=n.bufferViews.length,_.byteOffset=v;let I=A.getElementSize(),R=A.getComponentSize();v+=se.padNumber(I*R),i.accessorIndexMap.set(A,n.accessors.length),n.accessors.push(_)}let x=y*v,M=new ArrayBuffer(x),E=new DataView(M);for(let A=0;A<y;A++){let _=0;for(let I of f){let R=I.getElementSize(),N=I.getComponentSize(),B=I.getComponentType(),O=I.getArray();for(let P=0;P<R;P++){let F=A*v+_+P*N,K=O[A*R+P];switch(B){case Q.ComponentType.FLOAT:E.setFloat32(F,K,!0);break;case Q.ComponentType.BYTE:E.setInt8(F,K);break;case Q.ComponentType.SHORT:E.setInt16(F,K,!0);break;case Q.ComponentType.UNSIGNED_BYTE:E.setUint8(F,K);break;case Q.ComponentType.UNSIGNED_SHORT:E.setUint16(F,K,!0);break;case Q.ComponentType.UNSIGNED_INT:E.setUint32(F,K,!0);break;case Q.ComponentType.FLOAT16:E.setFloat16(F,K,!0);break;case Q.ComponentType.FLOAT64:E.setFloat64(F,K,!0);break;default:throw new Error("Unexpected component type: "+B)}}_+=se.padNumber(R*N)}}let T={buffer:m,byteOffset:h,byteLength:x,byteStride:v,target:Wt.BufferViewTarget.ARRAY_BUFFER};return n.bufferViews.push(T),{byteLength:x,buffers:[new Uint8Array(M)]}}function g(f,m,h){let y=[],v=0,x=new Map,M=-1/0,E=!1;for(let B of f){let O=i.createAccessorDef(B);n.accessors.push(O),i.accessorIndexMap.set(B,n.accessors.length-1);let P=[],F=[],K=[],$=new Array(B.getElementSize()).fill(0);for(let ee=0,ne=B.getCount();ee<ne;ee++)if(B.getElement(ee,K),!_e.eq(K,$,0)){M=Math.max(ee,M),P.push(ee);for(let de=0;de<K.length;de++)F.push(K[de])}let W=P.length,J={accessorDef:O,count:W};if(x.set(B,J),W===0)continue;W>B.getCount()/2&&(E=!0);let re=qn[B.getComponentType()];J.indices=P,J.values=new re(F)}if(!Number.isFinite(M))return{buffers:y,byteLength:v};E&&o.warn("Some sparse accessors have >50% non-zero elements, which may increase file size.");let T=M<255?Uint8Array:M<65535?Uint16Array:Uint32Array,A=M<255?Sy:M<65535?ky:My,_={buffer:m,byteOffset:h+v,byteLength:0};for(let B of f){let O=x.get(B);if(O.count===0)continue;O.indicesByteOffset=_.byteLength;let P=se.pad(se.toView(new T(O.indices)));y.push(P),v+=P.byteLength,_.byteLength+=P.byteLength}n.bufferViews.push(_);let I=n.bufferViews.length-1,R={buffer:m,byteOffset:h+v,byteLength:0};for(let B of f){let O=x.get(B);if(O.count===0)continue;O.valuesByteOffset=R.byteLength;let P=se.pad(se.toView(O.values));y.push(P),v+=P.byteLength,R.byteLength+=P.byteLength}n.bufferViews.push(R);let N=n.bufferViews.length-1;for(let B of f){let O=x.get(B);O.count!==0&&(O.accessorDef.sparse={count:O.count,indices:{bufferView:I,byteOffset:O.indicesByteOffset,componentType:A},values:{bufferView:N,byteOffset:O.valuesByteOffset}})}return{buffers:y,byteLength:v}}if(n.accessors=[],n.bufferViews=[],n.samplers=[],n.textures=[],n.images=s.listTextures().map((f,m)=>{let h=i.createPropertyDef(f);f.getMimeType()&&(h.mimeType=f.getMimeType());let y=f.getImage();return y&&i.createImageData(h,y,f),i.imageIndexMap.set(f,m),h}),l.filter(f=>f.prewriteTypes.includes("Accessor")).forEach(f=>f.prewrite(i,"Accessor")),s.listAccessors().forEach(f=>{let m=i.accessorUsageGroupedByParent,h=i.accessorParents;if(i.accessorIndexMap.has(f))return;let y=i.getAccessorUsage(f);if(i.addAccessorToUsageGroup(f,y),m.has(y)){let v=r.listParents(f).find(x=>x.propertyType!=="Root");h.set(f,v)}}),l.filter(f=>f.prewriteTypes.includes("Buffer")).forEach(f=>f.prewrite(i,"Buffer")),(s.listAccessors().length>0||i.otherBufferViews.size>0||s.listTextures().length>0&&e.format==="GLB")&&s.listBuffers().length===0)throw new Error("Buffer required for Document resources, but none was found.");n.buffers=[],s.listBuffers().forEach((f,m)=>{let h=i.createPropertyDef(f),y=i.accessorUsageGroupedByParent,v=f.listParents().filter(I=>I instanceof Q),x=new Set(v.map(I=>i.accessorParents.get(I))),M=new Map(Array.from(x).map((I,R)=>[I,R])),E={};for(let I of v){if(i.accessorIndexMap.has(I))continue;let R=i.getAccessorUsage(I),N=R;if(y.has(R)){let B=i.accessorParents.get(I);N+=`:${M.get(B)}`}E[N]||={usage:R,accessors:[]},E[N].accessors.push(I)}let T=[],A=n.buffers.length,_=0;for(let{usage:I,accessors:R}of Object.values(E))if(I===Gn.ARRAY_BUFFER&&e.vertexLayout==="interleaved"){let N=b(R,A,_);_+=N.byteLength;for(let B of N.buffers)T.push(B)}else if(I===Gn.ARRAY_BUFFER)for(let N of R){let B=b([N],A,_);_+=B.byteLength;for(let O of B.buffers)T.push(O)}else if(I===Gn.SPARSE){let N=g(R,A,_);_+=N.byteLength;for(let B of N.buffers)T.push(B)}else if(I===Gn.ELEMENT_ARRAY_BUFFER){let N=Wt.BufferViewTarget.ELEMENT_ARRAY_BUFFER,B=u(R,A,_,N);_+=B.byteLength;for(let O of B.buffers)T.push(O)}else{let N=u(R,A,_);_+=N.byteLength;for(let B of N.buffers)T.push(B)}if(i.imageBufferViews.length&&m===0){for(let I=0;I<i.imageBufferViews.length;I++)if(n.bufferViews[n.images[I].bufferView].byteOffset=_,_+=i.imageBufferViews[I].byteLength,T.push(i.imageBufferViews[I]),_%8){let R=8-_%8;_+=R,T.push(new Uint8Array(R))}}if(i.otherBufferViews.has(f))for(let I of i.otherBufferViews.get(f))n.bufferViews.push({buffer:A,byteOffset:_,byteLength:I.byteLength}),i.otherBufferViewsIndexMap.set(I,n.bufferViews.length-1),_+=I.byteLength,T.push(I);if(_){let I;e.format==="GLB"?I=Xt:(I=i.bufferURIGenerator.createURI(f,"bin"),h.uri=I),h.byteLength=_,i.assignResourceURI(I,se.concat(T),!0)}n.buffers.push(h),i.bufferIndexMap.set(f,m)}),s.listAccessors().find(f=>!f.getBuffer())&&o.warn("Skipped writing one or more Accessors: no Buffer assigned."),l.filter(f=>f.prewriteTypes.includes("Material")).forEach(f=>f.prewrite(i,"Material")),n.materials=s.listMaterials().map((f,m)=>{let h=i.createPropertyDef(f);if(f.getAlphaMode()!==Hn.AlphaMode.OPAQUE&&(h.alphaMode=f.getAlphaMode()),f.getAlphaMode()===Hn.AlphaMode.MASK&&(h.alphaCutoff=f.getAlphaCutoff()),f.getDoubleSided()&&(h.doubleSided=!0),h.pbrMetallicRoughness={},_e.eq(f.getBaseColorFactor(),[1,1,1,1])||(h.pbrMetallicRoughness.baseColorFactor=f.getBaseColorFactor()),_e.eq(f.getEmissiveFactor(),[0,0,0])||(h.emissiveFactor=f.getEmissiveFactor()),f.getRoughnessFactor()!==1&&(h.pbrMetallicRoughness.roughnessFactor=f.getRoughnessFactor()),f.getMetallicFactor()!==1&&(h.pbrMetallicRoughness.metallicFactor=f.getMetallicFactor()),f.getBaseColorTexture()){let y=f.getBaseColorTexture(),v=f.getBaseColorTextureInfo();h.pbrMetallicRoughness.baseColorTexture=i.createTextureInfoDef(y,v)}if(f.getEmissiveTexture()){let y=f.getEmissiveTexture(),v=f.getEmissiveTextureInfo();h.emissiveTexture=i.createTextureInfoDef(y,v)}if(f.getNormalTexture()){let y=f.getNormalTexture(),v=f.getNormalTextureInfo(),x=i.createTextureInfoDef(y,v);f.getNormalScale()!==1&&(x.scale=f.getNormalScale()),h.normalTexture=x}if(f.getOcclusionTexture()){let y=f.getOcclusionTexture(),v=f.getOcclusionTextureInfo(),x=i.createTextureInfoDef(y,v);f.getOcclusionStrength()!==1&&(x.strength=f.getOcclusionStrength()),h.occlusionTexture=x}if(f.getMetallicRoughnessTexture()){let y=f.getMetallicRoughnessTexture(),v=f.getMetallicRoughnessTextureInfo();h.pbrMetallicRoughness.metallicRoughnessTexture=i.createTextureInfoDef(y,v)}return i.materialIndexMap.set(f,m),h}),l.filter(f=>f.prewriteTypes.includes("Mesh")).forEach(f=>f.prewrite(i,"Mesh")),n.meshes=s.listMeshes().map((f,m)=>{let h=i.createPropertyDef(f),y=null;return h.primitives=f.listPrimitives().map(v=>{let x={attributes:{}};x.mode=v.getMode();let M=v.getMaterial();M&&(x.material=i.materialIndexMap.get(M)),Object.keys(v.getExtras()).length&&(x.extras=v.getExtras());let E=v.getIndices();E&&(x.indices=i.accessorIndexMap.get(E));for(let T of v.listSemantics())x.attributes[T]=i.accessorIndexMap.get(v.getAttribute(T));for(let T of v.listTargets()){let A={};for(let _ of T.listSemantics())A[_]=i.accessorIndexMap.get(T.getAttribute(_));x.targets=x.targets||[],x.targets.push(A)}return v.listTargets().length&&!y&&(y=v.listTargets().map(T=>T.getName())),x}),f.getWeights().length&&(h.weights=f.getWeights()),y&&(h.extras=h.extras||{},h.extras.targetNames=y),i.meshIndexMap.set(f,m),h}),n.cameras=s.listCameras().map((f,m)=>{let h=i.createPropertyDef(f);if(h.type=f.getType(),h.type===$n.Type.PERSPECTIVE){h.perspective={znear:f.getZNear(),zfar:f.getZFar(),yfov:f.getYFov()};let y=f.getAspectRatio();y!==null&&(h.perspective.aspectRatio=y)}else h.orthographic={znear:f.getZNear(),zfar:f.getZFar(),xmag:f.getXMag(),ymag:f.getYMag()};return i.cameraIndexMap.set(f,m),h}),n.nodes=s.listNodes().map((f,m)=>{let h=i.createPropertyDef(f);return _e.eq(f.getTranslation(),[0,0,0])||(h.translation=f.getTranslation()),_e.eq(f.getRotation(),[0,0,0,1])||(h.rotation=f.getRotation()),_e.eq(f.getScale(),[1,1,1])||(h.scale=f.getScale()),f.getWeights().length&&(h.weights=f.getWeights()),i.nodeIndexMap.set(f,m),h}),n.skins=s.listSkins().map((f,m)=>{let h=i.createPropertyDef(f),y=f.getInverseBindMatrices();y&&(h.inverseBindMatrices=i.accessorIndexMap.get(y));let v=f.getSkeleton();return v&&(h.skeleton=i.nodeIndexMap.get(v)),h.joints=f.listJoints().map(x=>i.nodeIndexMap.get(x)),i.skinIndexMap.set(f,m),h}),s.listNodes().forEach((f,m)=>{let h=n.nodes[m],y=f.getMesh();y&&(h.mesh=i.meshIndexMap.get(y));let v=f.getCamera();v&&(h.camera=i.cameraIndexMap.get(v));let x=f.getSkin();x&&(h.skin=i.skinIndexMap.get(x)),f.listChildren().length>0&&(h.children=f.listChildren().map(M=>i.nodeIndexMap.get(M)))}),n.animations=s.listAnimations().map((f,m)=>{let h=i.createPropertyDef(f),y=new Map;return h.samplers=f.listSamplers().map((v,x)=>{let M=i.createPropertyDef(v);return M.input=i.accessorIndexMap.get(v.getInput()),M.output=i.accessorIndexMap.get(v.getOutput()),M.interpolation=v.getInterpolation(),y.set(v,x),M}),h.channels=f.listChannels().map(v=>{let x=i.createPropertyDef(v);return x.sampler=y.get(v.getSampler()),x.target={node:i.nodeIndexMap.get(v.getTargetNode()),path:v.getTargetPath()},x}),i.animationIndexMap.set(f,m),h}),n.scenes=s.listScenes().map((f,m)=>{let h=i.createPropertyDef(f);return h.nodes=f.listChildren().map(y=>i.nodeIndexMap.get(y)),i.sceneIndexMap.set(f,m),h});let p=s.getDefaultScene();return p&&(n.scene=s.listScenes().indexOf(p)),n.extensionsUsed=l.map(f=>f.extensionName),n.extensionsRequired=d.map(f=>f.extensionName),l.forEach(f=>f.write(i)),Ay(n),a}};function Ay(t){let e=[];for(let r in t){let s=t[r];(Array.isArray(s)&&s.length===0||s===null||s===""||s&&typeof s=="object"&&Object.keys(s).length===0)&&e.push(r)}for(let r of e)delete t[r]}var Iy=class{_logger=Wn.DEFAULT_INSTANCE;_extensions=new Set;_dependencies={};_vertexLayout="interleaved";_strictResources=!0;lastReadBytes=0;lastWriteBytes=0;setLogger(t){return this._logger=t,this}registerExtensions(t){for(let e of t)this._extensions.add(e),e.register();return this}registerDependencies(t){return Object.assign(this._dependencies,t),this}setVertexLayout(t){return this._vertexLayout=t,this}setStrictResources(t){return this._strictResources=t,this}async read(t){return await this.readJSON(await this.readAsJSON(t))}async readAsJSON(t){let e=await this.readURI(t,"view");this.lastReadBytes=e.byteLength;let r=Ud(e)?this._binaryToJSON(e):{json:JSON.parse(se.decodeText(e)),resources:{}};return await this._readResourcesExternal(r,this.dirname(t)),this._readResourcesInternal(r),r}async readJSON(t){return t=this._copyJSON(t),this._readResourcesInternal(t),yy.read(t,{extensions:Array.from(this._extensions),dependencies:this._dependencies,logger:this._logger})}async binaryToJSON(t){let e=this._binaryToJSON(se.assertView(t));this._readResourcesInternal(e);let r=e.json;if(r.buffers&&r.buffers.some(s=>_y(e,s)))throw new Error("Cannot resolve external buffers with binaryToJSON().");if(r.images&&r.images.some(s=>Ry(e,s)))throw new Error("Cannot resolve external images with binaryToJSON().");return e}async readBinary(t){return this.readJSON(await this.binaryToJSON(se.assertView(t)))}async writeJSON(t,e={}){if(e.format==="GLB"&&t.getRoot().listBuffers().length>1)throw new Error("GLB must have 0\u20131 buffers.");return Ty.write(t,{format:e.format||"GLTF",basename:e.basename||"",logger:this._logger,vertexLayout:this._vertexLayout,dependencies:{...this._dependencies},extensions:Array.from(this._extensions)})}async writeBinary(t){let{json:e,resources:r}=await this.writeJSON(t,{format:"GLB"}),s=new Uint32Array([1179937895,2,12]),n=JSON.stringify(e),a=se.pad(se.encodeText(n),32),i=se.toView(new Uint32Array([a.byteLength,1313821514])),o=se.concat([i,a]);s[s.length-1]+=o.byteLength;let c=Object.values(r)[0];if(!c||!c.byteLength)return se.concat([se.toView(s),o]);let l=se.pad(c,0),d=se.toView(new Uint32Array([l.byteLength,5130562])),u=se.concat([d,l]);return s[s.length-1]+=u.byteLength,se.concat([se.toView(s),o,u])}async _readResourcesExternal(t,e){let r=t.json.images||[],s=t.json.buffers||[],n=[...r,...s].map(async a=>{let i=a.uri;if(!i||i.match(/data:/))return Promise.resolve();try{t.resources[i]=await this.readURI(this.resolve(e,i),"view"),this.lastReadBytes+=t.resources[i].byteLength}catch(o){if(!this._strictResources&&r.includes(a))this._logger.warn(`Failed to load image URI, "${i}". ${o}`),t.resources[i]=null;else throw o}});await Promise.all(n)}_readResourcesInternal(t){function e(r){if(r.uri){if(r.uri in t.resources){se.assertView(t.resources[r.uri]);return}if(r.uri.match(/data:/)){let s=`__${dy()}.${Gr.extension(r.uri)}`;t.resources[s]=se.createBufferFromDataURI(r.uri),r.uri=s}}}(t.json.images||[]).forEach(r=>{if(r.bufferView===void 0&&r.uri===void 0)throw new Error("Missing resource URI or buffer view.");e(r)}),(t.json.buffers||[]).forEach(e)}_copyJSON(t){let{images:e,buffers:r}=t.json;return t={json:{...t.json},resources:{...t.resources}},e&&(t.json.images=e.map(s=>({...s}))),r&&(t.json.buffers=r.map(s=>({...s}))),t}_binaryToJSON(t){if(!Ud(t))throw new Error("Invalid glTF 2.0 binary.");let e=new Uint32Array(t.buffer,t.byteOffset+12,2);if(e[1]!==1313821514)throw new Error("Missing required GLB JSON chunk.");let r=20,s=e[0],n=se.decodeText(se.toView(t,r,s)),a=JSON.parse(n),i=r+s;if(t.byteLength<=i)return{json:a,resources:{}};let o=new Uint32Array(t.buffer,t.byteOffset+i,2);if(o[1]!==5130562)return{json:a,resources:{}};let c=o[0],l=se.toView(t,i+8,c);return{json:a,resources:{[Xt]:l}}}};function _y(t,e){return e.uri!==void 0&&!(e.uri in t.resources)}function Ry(t,e){return e.uri!==void 0&&!(e.uri in t.resources)&&e.bufferView===void 0}function Ud(t){if(t.byteLength<3*Uint32Array.BYTES_PER_ELEMENT)return!1;let e=new Uint32Array(t.buffer,t.byteOffset,3);return e[0]===1179937895&&e[1]===2}var iu=class extends Iy{_fetchConfig;constructor(t=bo.DEFAULT_INIT){super(),this._fetchConfig=t}async readURI(t,e){let r=await fetch(t,this._fetchConfig);switch(e){case"view":return new Uint8Array(await r.arrayBuffer());case"text":return r.text()}}resolve(t,e){return bo.resolve(t,e)}dirname(t){return bo.dirname(t)}};function By(){return{vkFormat:0,typeSize:1,pixelWidth:0,pixelHeight:0,pixelDepth:0,layerCount:0,faceCount:1,levelCount:0,supercompressionScheme:0,levels:[],dataFormatDescriptor:[{vendorId:0,descriptorType:0,versionNumber:2,colorModel:0,colorPrimaries:1,transferFunction:2,flags:0,texelBlockDimension:[0,0,0,0],bytesPlane:[0,0,0,0,0,0,0,0],samples:[]}],keyValue:{},globalData:null}}var Ar=class{constructor(e,r,s,n){this._dataView=void 0,this._littleEndian=void 0,this._offset=void 0,this._dataView=new DataView(e.buffer,e.byteOffset+r,s),this._littleEndian=n,this._offset=0}_nextUint8(){let e=this._dataView.getUint8(this._offset);return this._offset+=1,e}_nextUint16(){let e=this._dataView.getUint16(this._offset,this._littleEndian);return this._offset+=2,e}_nextUint32(){let e=this._dataView.getUint32(this._offset,this._littleEndian);return this._offset+=4,e}_nextUint64(){let e=this._dataView.getUint32(this._offset,this._littleEndian),r=this._dataView.getUint32(this._offset+4,this._littleEndian),s=e+2**32*r;return this._offset+=8,s}_nextInt32(){let e=this._dataView.getInt32(this._offset,this._littleEndian);return this._offset+=4,e}_nextUint8Array(e){let r=new Uint8Array(this._dataView.buffer,this._dataView.byteOffset+this._offset,e);return this._offset+=e,r}_skip(e){return this._offset+=e,this}_scan(e,r=0){let s=this._offset,n=0;for(;this._dataView.getUint8(this._offset)!==r&&n<e;)n++,this._offset++;return n<e&&this._offset++,new Uint8Array(this._dataView.buffer,this._dataView.byteOffset+s,n)}};var pA=new Uint8Array([0]),et=[171,75,84,88,32,50,48,187,13,10,26,10];function ou(t){return new TextDecoder().decode(t)}function Yn(t){let e=new Uint8Array(t.buffer,t.byteOffset,et.length);if(e[0]!==et[0]||e[1]!==et[1]||e[2]!==et[2]||e[3]!==et[3]||e[4]!==et[4]||e[5]!==et[5]||e[6]!==et[6]||e[7]!==et[7]||e[8]!==et[8]||e[9]!==et[9]||e[10]!==et[10]||e[11]!==et[11])throw new Error("Missing KTX 2.0 identifier.");let r=By(),s=17*Uint32Array.BYTES_PER_ELEMENT,n=new Ar(t,et.length,s,!0);r.vkFormat=n._nextUint32(),r.typeSize=n._nextUint32(),r.pixelWidth=n._nextUint32(),r.pixelHeight=n._nextUint32(),r.pixelDepth=n._nextUint32(),r.layerCount=n._nextUint32(),r.faceCount=n._nextUint32(),r.levelCount=n._nextUint32(),r.supercompressionScheme=n._nextUint32();let a=n._nextUint32(),i=n._nextUint32(),o=n._nextUint32(),c=n._nextUint32(),l=n._nextUint64(),d=n._nextUint64(),u=Math.max(r.levelCount,1)*3*8,b=new Ar(t,et.length+s,u,!0);for(let L=0,j=Math.max(r.levelCount,1);L<j;L++)r.levels.push({levelData:new Uint8Array(t.buffer,t.byteOffset+b._nextUint64(),b._nextUint64()),uncompressedByteLength:b._nextUint64()});let g=new Ar(t,a,i,!0);g._skip(4);let p=g._nextUint16(),f=g._nextUint16(),m=g._nextUint16(),h=g._nextUint16(),y=g._nextUint8(),v=g._nextUint8(),x=g._nextUint8(),M=g._nextUint8(),E=[g._nextUint8(),g._nextUint8(),g._nextUint8(),g._nextUint8()],T=[g._nextUint8(),g._nextUint8(),g._nextUint8(),g._nextUint8(),g._nextUint8(),g._nextUint8(),g._nextUint8(),g._nextUint8()],_={vendorId:p,descriptorType:f,versionNumber:m,colorModel:y,colorPrimaries:v,transferFunction:x,flags:M,texelBlockDimension:E,bytesPlane:T,samples:[]},N=(h/4-6)/4;for(let L=0;L<N;L++){let j={bitOffset:g._nextUint16(),bitLength:g._nextUint8(),channelType:g._nextUint8(),samplePosition:[g._nextUint8(),g._nextUint8(),g._nextUint8(),g._nextUint8()],sampleLower:Number.NEGATIVE_INFINITY,sampleUpper:Number.POSITIVE_INFINITY};j.channelType&64?(j.sampleLower=g._nextInt32(),j.sampleUpper=g._nextInt32()):(j.sampleLower=g._nextUint32(),j.sampleUpper=g._nextUint32()),_.samples[L]=j}r.dataFormatDescriptor.length=0,r.dataFormatDescriptor.push(_);let B=new Ar(t,o,c,!0);for(;B._offset<c;){let L=B._nextUint32(),j=B._scan(L),q=ou(j);if(r.keyValue[q]=B._nextUint8Array(L-j.byteLength-1),q.match(/^ktx/i)){let me=ou(r.keyValue[q]);r.keyValue[q]=me.substring(0,me.lastIndexOf("\0"))}let fe=L%4?4-L%4:0;B._skip(fe)}if(d<=0)return r;let O=new Ar(t,l,d,!0),P=O._nextUint16(),F=O._nextUint16(),K=O._nextUint32(),$=O._nextUint32(),W=O._nextUint32(),J=O._nextUint32(),re=[];for(let L=0,j=Math.max(r.levelCount,1);L<j;L++)re.push({imageFlags:O._nextUint32(),rgbSliceByteOffset:O._nextUint32(),rgbSliceByteLength:O._nextUint32(),alphaSliceByteOffset:O._nextUint32(),alphaSliceByteLength:O._nextUint32()});let ee=l+O._offset,ne=ee+K,de=ne+$,oe=de+W,he=new Uint8Array(t.buffer,t.byteOffset+ee,K),Pe=new Uint8Array(t.buffer,t.byteOffset+ne,$),Be=new Uint8Array(t.buffer,t.byteOffset+de,W),C=new Uint8Array(t.buffer,t.byteOffset+oe,J);return r.globalData={endpointCount:P,selectorCount:F,imageDescs:re,endpointsData:he,selectorsData:Pe,tablesData:Be,extendedData:C},r}var Yt="EXT_mesh_gpu_instancing",Lt="EXT_mesh_features",nt="EXT_meshopt_compression",te="EXT_structural_metadata",Jn="EXT_texture_webp",Qn="EXT_texture_avif",Ly="KHR_accessor_float16",jy="KHR_accessor_float64",Fe="KHR_draco_mesh_compression",Ft="KHR_lights_punctual",Jt="KHR_materials_anisotropy",Qt="KHR_materials_clearcoat",Zt="KHR_materials_diffuse_transmission",er="KHR_materials_dispersion",tr="KHR_materials_emissive_strength",rr="KHR_materials_ior",sr="KHR_materials_iridescence",nr="KHR_materials_pbrSpecularGlossiness",ar="KHR_materials_sheen",ir="KHR_materials_specular",or="KHR_materials_transmission",Kr="KHR_materials_unlit",cr="KHR_materials_volume",ct="KHR_materials_variants",cu="KHR_mesh_primitive_restart",lu="KHR_mesh_quantization",lr="KHR_node_visibility",Zn="KHR_texture_basisu",dr="KHR_texture_transform",xt="KHR_xmp_json_ld",Dy=class extends ie{static EXTENSION_NAME=Lt;init(){this.extensionName=Lt,this.propertyType="FeatureID",this.parentTypes=["Features"]}getDefaults(){return Object.assign(super.getDefaults(),{nullFeatureId:null,label:"",attribute:null,texture:null,propertyTable:null})}getFeatureCount(){return this.get("featureCount")}setFeatureCount(t){return this.set("featureCount",t)}getNullFeatureID(){return this.get("nullFeatureId")}setNullFeatureID(t){return this.set("nullFeatureId",t)}getLabel(){return this.get("label")}setLabel(t){return this.set("label",t)}getAttribute(){return this.get("attribute")}setAttribute(t){return this.set("attribute",t)}getTexture(){return this.getRef("texture")}setTexture(t){return this.setRef("texture",t)}getPropertyTable(){return this.getRef("propertyTable")}setPropertyTable(t){return this.setRef("propertyTable",t)}},Uy=class extends ie{static EXTENSION_NAME=Lt;init(){this.extensionName=Lt,this.propertyType="FeatureIDTexture",this.parentTypes=["FeatureID"]}getDefaults(){let t=new Ae(this.graph,"textureInfo");return t.setMinFilter(Ae.MagFilter.NEAREST),t.setMagFilter(Ae.MagFilter.NEAREST),Object.assign(super.getDefaults(),{channels:[0],texture:null,textureInfo:t})}getChannels(){return this.get("channels")}setChannels(t){return this.set("channels",t)}getTexture(){return this.getRef("texture")}setTexture(t){return this.setRef("texture",t)}getTextureInfo(){return this.getRef("texture")?this.getRef("textureInfo"):null}},zy=class extends ie{static EXTENSION_NAME=Lt;init(){this.extensionName=Lt,this.propertyType="Features",this.parentTypes=[z.PRIMITIVE]}getDefaults(){return Object.assign(super.getDefaults(),{featureIds:new Se([])})}listFeatureIDs(){return this.listRefs("featureIds")}addFeatureID(t){return this.addRef("featureIds",t)}removeFeatureID(t){return this.removeRef("featureIds",t)}},Is=Lt,Io=class extends Me{extensionName=Lt;static EXTENSION_NAME=Lt;createFeatures(){return new zy(this.document.getGraph())}createFeatureID(){return new Dy(this.document.getGraph())}createFeatureIDTexture(){return new Uy(this.document.getGraph())}read(t){return(t.jsonDoc.json.meshes||[]).forEach((e,r)=>{(e.primitives||[]).forEach((s,n)=>{this._readPrimitive(t,r,s,n)})}),this}_readPrimitive(t,e,r,s){if(!r.extensions||!r.extensions[Is])return;let n=this.createFeatures(),a=r.extensions[Is];for(let i of a.featureIds){let o=Gy(this.document,this,t,i);n.addFeatureID(o)}t.meshes[e].listPrimitives()[s].setExtension(Is,n)}write(t){let e=t.jsonDoc.json.meshes;if(!e)return this;for(let r of this.document.getRoot().listMeshes()){let s=e[t.meshIndexMap.get(r)];r.listPrimitives().forEach((n,a)=>{let i=s.primitives[a];this._writePrimitive(t,n,i)})}return this}_writePrimitive(t,e,r){let s=e.getExtension(Is);if(!s)return;let n={featureIds:[]};s.listFeatureIDs().forEach(a=>{n.featureIds.push(Vy(this.document,t,a))}),r.extensions=r.extensions||{},r.extensions[Is]=n}};function Gy(t,e,r,s){let n=e.createFeatureID().setFeatureCount(s.featureCount);s.nullFeatureId!==void 0&&n.setNullFeatureID(s.nullFeatureId),s.label!==void 0&&n.setLabel(s.label),s.attribute!==void 0&&n.setAttribute(s.attribute);let a=s.texture;if(a!==void 0){let i=Ky(e,r,a);n.setTexture(i)}if(s.propertyTable!==void 0){let i=t.getRoot().getExtension(te).listPropertyTables();n.setPropertyTable(i[s.propertyTable])}return n}function Ky(t,e,r){let s=t.createFeatureIDTexture(),{json:n}=e.jsonDoc;if(r.channels&&s.setChannels(r.channels),r.index!==void 0){let a=n.textures[r.index].source;s.setTexture(e.textures[a]),e.setTextureInfo(s.getTextureInfo(),r)}return s}function Vy(t,e,r){let s=t.getRoot(),n={featureCount:r.getFeatureCount()};if(r.getNullFeatureID()!=null&&(n.nullFeatureId=r.getNullFeatureID()),r.getLabel()&&(n.label=r.getLabel()),r.getAttribute()!=null&&(n.attribute=r.getAttribute()),r.getTexture()){let a=r.getTexture(),i=a.getTexture(),o=a.getTextureInfo();n.texture=e.createTextureInfoDef(i,o);let c=a.getChannels();_e.eq(c,[0])||(n.texture.channels=c)}if(r.getPropertyTable()){let a=s.getExtension(te),i=r.getPropertyTable();n.propertyTable=a.listPropertyTables().indexOf(i)}return n}var Eo="INSTANCE_ATTRIBUTE",Hy=class extends ie{static EXTENSION_NAME=Yt;init(){this.extensionName=Yt,this.propertyType="InstancedMesh",this.parentTypes=[z.NODE]}getDefaults(){return Object.assign(super.getDefaults(),{attributes:new Ue})}getAttribute(t){return this.getRefMap("attributes",t)}setAttribute(t,e){return this.setRefMap("attributes",t,e,{usage:Eo})}listAttributes(){return this.listRefMapValues("attributes")}listSemantics(){return this.listRefMapKeys("attributes")}},qy=class extends Me{static EXTENSION_NAME=Yt;extensionName=Yt;prewriteTypes=[z.ACCESSOR];createInstancedMesh(){return new Hy(this.document.getGraph())}read(t){return(t.jsonDoc.json.nodes||[]).forEach((e,r)=>{if(!e.extensions||!e.extensions.EXT_mesh_gpu_instancing)return;let s=e.extensions[Yt],n=this.createInstancedMesh();for(let a in s.attributes)n.setAttribute(a,t.accessors[s.attributes[a]]);t.nodes[r].setExtension(Yt,n)}),this}prewrite(t){t.accessorUsageGroupedByParent.add(Eo);for(let e of this.properties)for(let r of e.listAttributes())t.addAccessorToUsageGroup(r,Eo);return this}write(t){let e=t.jsonDoc;return this.document.getRoot().listNodes().forEach(r=>{let s=r.getExtension(Yt);if(s){let n=t.nodeIndexMap.get(r),a=e.json.nodes[n],i={attributes:{}};s.listSemantics().forEach(o=>{let c=s.getAttribute(o);i.attributes[o]=t.accessorIndexMap.get(c)}),a.extensions=a.extensions||{},a.extensions[Yt]=i}}),this}},Wy=(function(t){return t.QUANTIZE="quantize",t.FILTER="filter",t})({});function Xy(t){return!t.extensions||!t.extensions.EXT_meshopt_compression?!1:!!t.extensions[nt].fallback}var{BYTE:$y,SHORT:du,FLOAT:Yy}=Q.ComponentType,{encodeNormalizedInt:uu,decodeNormalizedInt:To}=_e;function Jy(t,e,r,s){let{filter:n,bits:a}=s,i={array:t.getArray(),byteStride:t.getElementSize()*t.getComponentSize(),componentType:t.getComponentType(),normalized:t.getNormalized()};if(r!=="ATTRIBUTES")return i;if(n!=="NONE"){let o=t.getNormalized()?Qy(t):new Float32Array(i.array);switch(n){case"EXPONENTIAL":i.byteStride=t.getElementSize()*4,i.componentType=Yy,i.normalized=!1,i.array=e.encodeFilterExp(o,t.getCount(),i.byteStride,a);break;case"OCTAHEDRAL":i.byteStride=a>8?8:4,i.componentType=a>8?du:$y,i.normalized=!0,o=t.getElementSize()===3?ev(o):o,i.array=e.encodeFilterOct(o,t.getCount(),i.byteStride,a);break;case"QUATERNION":i.byteStride=8,i.componentType=du,i.normalized=!0,i.array=e.encodeFilterQuat(o,t.getCount(),i.byteStride,a);break;default:throw new Error("Invalid filter.")}i.min=t.getMin([]),i.max=t.getMax([]),t.getNormalized()&&(i.min=i.min.map(c=>To(c,t.getComponentType())),i.max=i.max.map(c=>To(c,t.getComponentType()))),i.normalized&&(i.min=i.min.map(c=>uu(c,i.componentType)),i.max=i.max.map(c=>uu(c,i.componentType)))}else i.byteStride%4&&(i.array=Zy(i.array,t.getElementSize()),i.byteStride=i.array.byteLength/t.getCount());return i}function Qy(t){let e=t.getComponentType(),r=t.getArray(),s=new Float32Array(r.length);for(let n=0;n<r.length;n++)s[n]=To(r[n],e);return s}function Zy(t,e){let r=se.padNumber(t.BYTES_PER_ELEMENT*e)/t.BYTES_PER_ELEMENT,s=t.length/e,n=new t.constructor(s*r);for(let a=0;a*e<t.length;a++)for(let i=0;i<e;i++)n[a*r+i]=t[a*e+i];return n}function ev(t){let e=new Float32Array(t.length*4/3);for(let r=0,s=t.length/3;r<s;r++)e[r*4]=t[r*3],e[r*4+1]=t[r*3+1],e[r*4+2]=t[r*3+2];return e}function tv(t,e){return e===Wt.BufferViewUsage.ELEMENT_ARRAY_BUFFER?t.listParents().some(r=>r instanceof As&&r.getMode()===As.Mode.TRIANGLES)?"TRIANGLES":"INDICES":"ATTRIBUTES"}function rv(t,e){let r=e.getGraph().listParentEdges(t).filter(s=>!(s.getParent()instanceof Mo));for(let s of r){let n=s.getName(),a=s.getAttributes().key||"",i=s.getParent().propertyType===z.PRIMITIVE_TARGET;if(n==="indices")return{filter:"NONE"};if(n==="attributes"){if(a==="POSITION")return{filter:"NONE"};if(a==="TEXCOORD_0")return{filter:"NONE"};if(a.startsWith("JOINTS_"))return{filter:"NONE"};if(a.startsWith("WEIGHTS_"))return{filter:"NONE"};if(a==="NORMAL"||a==="TANGENT")return i?{filter:"NONE"}:{filter:"OCTAHEDRAL",bits:8}}if(n==="output"){let o=Iu(t);return o==="rotation"?{filter:"QUATERNION",bits:16}:o==="translation"?{filter:"EXPONENTIAL",bits:12}:o==="scale"?{filter:"EXPONENTIAL",bits:12}:{filter:"NONE"}}if(n==="input")return{filter:"NONE"};if(n==="inverseBindMatrices")return{filter:"NONE"}}return{filter:"NONE"}}function Iu(t){for(let e of t.listParents())if(e instanceof Xn){for(let r of e.listParents())if(r instanceof wo)return r.getTargetPath()}return null}var fu={method:"quantize"},_o=class extends Me{extensionName=nt;prereadTypes=[z.BUFFER,z.PRIMITIVE];prewriteTypes=[z.BUFFER,z.ACCESSOR];readDependencies=["meshopt.decoder"];writeDependencies=["meshopt.encoder"];static EXTENSION_NAME=nt;static EncoderMethod=Wy;_decoder=null;_decoderFallbackBufferMap=new Map;_encoder=null;_encoderOptions=fu;_encoderFallbackBuffer=null;_encoderBufferViews={};_encoderBufferViewData={};_encoderBufferViewAccessors={};install(t,e){return t==="meshopt.decoder"&&(this._decoder=e),t==="meshopt.encoder"&&(this._encoder=e),this}setEncoderOptions(t){return this._encoderOptions={...fu,...t},this}preread(t,e){if(!this._decoder){if(!this.isRequired())return this;throw new Error(`[${nt}] Please install extension dependency, "meshopt.decoder".`)}if(!this._decoder.supported){if(!this.isRequired())return this;throw new Error(`[${nt}]: Missing WASM support.`)}return e===z.BUFFER?this._prereadBuffers(t):e===z.PRIMITIVE&&this._prereadPrimitives(t),this}_prereadBuffers(t){let e=t.jsonDoc;(e.json.bufferViews||[]).forEach((r,s)=>{if(!r.extensions||!r.extensions.EXT_meshopt_compression)return;let n=r.extensions[nt],a=n.byteOffset||0,i=n.byteLength||0,o=n.count,c=n.byteStride,l=new Uint8Array(o*c),d=e.json.buffers[n.buffer],u=d.uri?e.resources[d.uri]:e.resources[Xt],b=se.toView(u,a,i);this._decoder.decodeGltfBuffer(l,o,c,b,n.mode,n.filter),t.bufferViews[s]=l})}_prereadPrimitives(t){let e=t.jsonDoc;(e.json.bufferViews||[]).forEach(r=>{if(!r.extensions||!r.extensions.EXT_meshopt_compression)return;let s=r.extensions[nt],n=t.buffers[s.buffer],a=t.buffers[r.buffer],i=e.json.buffers[r.buffer];Xy(i)&&this._decoderFallbackBufferMap.set(a,n)})}read(t){if(!this.isRequired())return this;for(let[e,r]of this._decoderFallbackBufferMap){for(let s of e.listParents())s instanceof Q&&s.swap(e,r);e.dispose()}return this}prewrite(t,e){return e===z.ACCESSOR?this._prewriteAccessors(t):e===z.BUFFER&&this._prewriteBuffers(t),this}_prewriteAccessors(t){let e=t.jsonDoc.json,r=this._encoder,s=this._encoderOptions,n=this.document.getGraph(),a=this.document.createBuffer(),i=this.document.getRoot().listBuffers().indexOf(a),o=1,c=new Map,l=d=>{for(let u of n.listParents(d)){if(u.propertyType===z.ROOT)continue;let b=c.get(d);return b===void 0&&c.set(d,b=o++),b}return-1};this._encoderFallbackBuffer=a,this._encoderBufferViews={},this._encoderBufferViewData={},this._encoderBufferViewAccessors={};for(let d of this.document.getRoot().listAccessors()){if(Iu(d)==="weights"||d.getSparse())continue;let u=t.getAccessorUsage(d),b=t.accessorUsageGroupedByParent.has(u)?l(d):null,g=tv(d,u),p=s.method==="filter"?rv(d,this.document):{filter:"NONE"},f=Jy(d,r,g,p),{array:m,byteStride:h}=f,y=d.getBuffer();if(!y)throw new Error(`${nt}: Missing buffer for accessor.`);let v=this.document.getRoot().listBuffers().indexOf(y),x=[u,b,g,p.filter,h,v].join(":"),M=this._encoderBufferViews[x],E=this._encoderBufferViewData[x],T=this._encoderBufferViewAccessors[x];(!M||!E)&&(T=this._encoderBufferViewAccessors[x]=[],E=this._encoderBufferViewData[x]=[],M=this._encoderBufferViews[x]={buffer:i,target:Wt.USAGE_TO_TARGET[u],byteOffset:0,byteLength:0,byteStride:u===Wt.BufferViewUsage.ARRAY_BUFFER?h:void 0,extensions:{[nt]:{buffer:v,byteOffset:0,byteLength:0,mode:g,filter:p.filter!=="NONE"?p.filter:void 0,byteStride:h,count:0}}});let A=t.createAccessorDef(d);A.componentType=f.componentType,A.normalized=f.normalized,A.byteOffset=M.byteLength,A.min&&f.min&&(A.min=f.min),A.max&&f.max&&(A.max=f.max),t.accessorIndexMap.set(d,e.accessors.length),e.accessors.push(A),T.push(A),E.push(new Uint8Array(m.buffer,m.byteOffset,m.byteLength)),M.byteLength+=m.byteLength,M.extensions.EXT_meshopt_compression.count+=d.getCount()}}_prewriteBuffers(t){let e=this._encoder;for(let r in this._encoderBufferViews){let s=this._encoderBufferViews[r],n=this._encoderBufferViewData[r],a=this.document.getRoot().listBuffers()[s.extensions[nt].buffer],i=t.otherBufferViews.get(a)||[],{count:o,byteStride:c,mode:l}=s.extensions[nt],d=se.concat(n),u=e.encodeGltfBuffer(d,o,c,l),b=se.pad(u);s.extensions[nt].byteLength=u.byteLength,n.length=0,n.push(b),i.push(b),t.otherBufferViews.set(a,i)}}write(t){let e=0;for(let a in this._encoderBufferViews){let i=this._encoderBufferViews[a],o=this._encoderBufferViewData[a][0],c=t.otherBufferViewsIndexMap.get(o),l=this._encoderBufferViewAccessors[a];for(let g of l)g.bufferView=c;let d=t.jsonDoc.json.bufferViews[c],u=d.byteOffset||0;Object.assign(d,i),d.byteOffset=e;let b=d.extensions[nt];b.byteOffset=u,e+=se.padNumber(i.byteLength)}let r=this._encoderFallbackBuffer,s=t.bufferIndexMap.get(r),n=t.jsonDoc.json.buffers[s];return n.byteLength=e,n.extensions={[nt]:{fallback:!0}},r.dispose(),this}},sv=class extends ie{static EXTENSION_NAME=te;init(){this.extensionName=te,this.propertyType="StructuralMetadata",this.parentTypes=[z.ROOT]}getDefaults(){return Object.assign(super.getDefaults(),{schema:null,schemaUri:"",propertyTables:new Ve,propertyTextures:new Ve,propertyAttributes:new Ve})}getSchema(){return this.getRef("schema")}setSchema(t){return this.setRef("schema",t)}getSchemaUri(){return this.get("schemaUri")}setSchemaUri(t){return this.set("schemaUri",t)}listPropertyTables(){return this.listRefs("propertyTables")}addPropertyTable(t){return this.addRef("propertyTables",t)}removePropertyTable(t){return this.removeRef("propertyTables",t)}listPropertyTextures(){return this.listRefs("propertyTextures")}addPropertyTexture(t){return this.addRef("propertyTextures",t)}removePropertyTexture(t){return this.removeRef("propertyTextures",t)}listPropertyAttributes(){return this.listRefs("propertyAttributes")}addPropertyAttribute(t){return this.addRef("propertyAttributes",t)}removePropertyAttribute(t){return this.removeRef("propertyAttributes",t)}},nv=class extends ie{static EXTENSION_NAME=te;init(){this.extensionName=te,this.propertyType="Schema",this.parentTypes=["StructuralMetadata"]}getDefaults(){return Object.assign(super.getDefaults(),{description:"",version:"",classes:new Ue,enums:new Ue})}getId(){return this.get("id")}setId(t){return this.set("id",t)}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}getVersion(){return this.get("version")}setVersion(t){return this.set("version",t)}setClass(t,e){return this.setRefMap("classes",t,e)}getClass(t){return this.getRefMap("classes",t)}listClassKeys(){return this.listRefMapKeys("classes")}listClassValues(){return this.listRefMapValues("classes")}setEnum(t,e){return this.setRefMap("enums",t,e)}getEnum(t){return this.getRefMap("enums",t)}listEnumKeys(){return this.listRefMapKeys("enums")}listEnumValues(){return this.listRefMapValues("enums")}},av=class extends ie{static EXTENSION_NAME=te;init(){this.extensionName=te,this.propertyType="Class",this.parentTypes=["Schema"]}getDefaults(){return Object.assign(super.getDefaults(),{description:"",properties:new Ue})}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}setProperty(t,e){return this.setRefMap("properties",t,e)}getProperty(t){return this.getRefMap("properties",t)}listPropertyKeys(){return this.listRefMapKeys("properties")}listPropertyValues(){return this.listRefMapValues("properties")}},iv=class extends ie{static EXTENSION_NAME=te;init(){this.extensionName=te,this.propertyType="ClassProperty",this.parentTypes=["Class"]}getDefaults(){return Object.assign(super.getDefaults(),{description:"",componentType:null,enumType:null,array:null,count:null,normalized:null,offset:null,scale:null,max:null,min:null,required:null,noData:null,default:null})}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}getType(){return this.get("type")}setType(t){return this.set("type",t)}getComponentType(){return this.get("componentType")}setComponentType(t){return this.set("componentType",t)}getEnumType(){return this.get("enumType")}setEnumType(t){return this.set("enumType",t)}getArray(){return this.get("array")}setArray(t){return this.set("array",t)}getCount(){return this.get("count")}setCount(t){return this.set("count",t)}getNormalized(){return this.get("normalized")}setNormalized(t){return this.set("normalized",t)}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getMax(){return this.get("max")}setMax(t){return this.set("max",t)}getMin(){return this.get("min")}setMin(t){return this.set("min",t)}getRequired(){return this.get("required")}setRequired(t){return this.set("required",t)}getNoData(){return this.get("noData")}setNoData(t){return this.set("noData",t)}getDefault(){return this.get("default")}setDefault(t){return this.set("default",t)}},ov=class extends ie{static EXTENSION_NAME=te;init(){this.extensionName=te,this.propertyType="Enum",this.parentTypes=["Schema"]}getDefaults(){return Object.assign(super.getDefaults(),{description:"",valueType:"UINT16",values:new Ve})}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}getValueType(){return this.get("valueType")}setValueType(t){return this.set("valueType",t)}listValues(){return this.listRefs("values")}addEnumValue(t){return this.addRef("values",t)}removeEnumValue(t){return this.removeRef("values",t)}},cv=class extends ie{static EXTENSION_NAME=te;init(){this.extensionName=te,this.propertyType="EnumValue",this.parentTypes=["Enum"]}getDefaults(){return Object.assign(super.getDefaults(),{description:null})}getDescription(){return this.get("description")}setDescription(t){return this.set("description",t)}getValue(){return this.get("value")}setValue(t){return this.set("value",t)}},lv=class extends ie{static EXTENSION_NAME=te;init(){this.extensionName=te,this.propertyType="PropertyTable",this.parentTypes=["StructuralMetadata"]}getDefaults(){return Object.assign(super.getDefaults(),{properties:new Ue})}getClass(){return this.get("class")}setClass(t){return this.set("class",t)}getCount(){return this.get("count")}setCount(t){return this.set("count",t)}setProperty(t,e){return this.setRefMap("properties",t,e)}getProperty(t){return this.getRefMap("properties",t)}listPropertyKeys(){return this.listRefMapKeys("properties")}listPropertyValues(){return this.listRefMapValues("properties")}},dv=class extends ie{static EXTENSION_NAME=te;init(){this.extensionName=te,this.propertyType="PropertyTableProperty",this.parentTypes=["PropertyTable"]}getDefaults(){return Object.assign(super.getDefaults(),{arrayOffsets:null,stringOffsets:null,arrayOffsetType:null,stringOffsetType:null,offset:null,scale:null,max:null,min:null})}getValues(){return this.get("values")}setValues(t){return this.set("values",t)}getArrayOffsets(){return this.get("arrayOffsets")}setArrayOffsets(t){return this.set("arrayOffsets",t)}getStringOffsets(){return this.get("stringOffsets")}setStringOffsets(t){return this.set("stringOffsets",t)}getArrayOffsetType(){return this.get("arrayOffsetType")}setArrayOffsetType(t){return this.set("arrayOffsetType",t)}getStringOffsetType(){return this.get("stringOffsetType")}setStringOffsetType(t){return this.set("stringOffsetType",t)}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getMax(){return this.get("max")}setMax(t){return this.set("max",t)}getMin(){return this.get("min")}setMin(t){return this.set("min",t)}},uv=class extends ie{static EXTENSION_NAME=te;init(){this.extensionName=te,this.propertyType="PropertyTexture",this.parentTypes=["StructuralMetadata"]}getDefaults(){return Object.assign(super.getDefaults(),{properties:new Ue})}getClass(){return this.get("class")}setClass(t){return this.set("class",t)}setProperty(t,e){return this.setRefMap("properties",t,e)}getProperty(t){return this.getRefMap("properties",t)}listPropertyKeys(){return this.listRefMapKeys("properties")}listPropertyValues(){return this.listRefMapValues("properties")}},fv=class extends ie{static EXTENSION_NAME=te;init(){this.extensionName=te,this.propertyType="PropertyTextureProperty",this.parentTypes=["PropertyTexture"]}getDefaults(){let t=new Ae(this.graph,"textureInfo");return t.setMinFilter(Ae.MagFilter.NEAREST),t.setMagFilter(Ae.MagFilter.NEAREST),Object.assign(super.getDefaults(),{channels:[0],texture:null,textureInfo:t,offset:null,scale:null,max:null,min:null})}getChannels(){return this.get("channels")}setChannels(t){return this.set("channels",t)}getTexture(){return this.getRef("texture")}setTexture(t){return this.setRef("texture",t)}getTextureInfo(){return this.getRef("texture")?this.getRef("textureInfo"):null}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getMax(){return this.get("max")}setMax(t){return this.set("max",t)}getMin(){return this.get("min")}setMin(t){return this.set("min",t)}},hv=class extends ie{static EXTENSION_NAME=te;init(){this.extensionName=te,this.propertyType="PropertyAttribute",this.parentTypes=["StructuralMetadata"]}getDefaults(){return Object.assign(super.getDefaults(),{properties:new Ue})}getClass(){return this.get("class")}setClass(t){return this.set("class",t)}setProperty(t,e){return this.setRefMap("properties",t,e)}getProperty(t){return this.getRefMap("properties",t)}listPropertyKeys(){return this.listRefMapKeys("properties")}listPropertyValues(){return this.listRefMapValues("properties")}},pv=class extends ie{static EXTENSION_NAME=te;init(){this.extensionName=te,this.propertyType="PropertyAttributeProperty",this.parentTypes=["PropertyAttribute"]}getDefaults(){return Object.assign(super.getDefaults(),{offset:null,scale:null,max:null,min:null})}getAttribute(){return this.get("attribute")}setAttribute(t){return this.set("attribute",t)}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getMax(){return this.get("max")}setMax(t){return this.set("max",t)}getMin(){return this.get("min")}setMin(t){return this.set("min",t)}},bv=class extends ie{static EXTENSION_NAME=te;init(){this.extensionName=te,this.propertyType="NodeStructuralMetadata",this.parentTypes=[z.NODE]}getDefaults(){return Object.assign(super.getDefaults(),{class:"",properties:{}})}getClass(){return this.get("class")}setClass(t){return this.set("class",t)}getProperties(){return this.get("properties")}setProperties(t){return this.set("properties",t)}},gv=class extends ie{static EXTENSION_NAME=te;init(){this.extensionName=te,this.propertyType="MeshPrimitiveStructuralMetadata",this.parentTypes=[z.PRIMITIVE]}getDefaults(){return Object.assign(super.getDefaults(),{propertyTextures:new Ve,propertyAttributes:new Ve})}listPropertyTextures(){return this.listRefs("propertyTextures")}addPropertyTexture(t){return this.addRef("propertyTextures",t)}removePropertyTexture(t){return this.removeRef("propertyTextures",t)}listPropertyAttributes(){return this.listRefs("propertyAttributes")}addPropertyAttribute(t){return this.addRef("propertyAttributes",t)}removePropertyAttribute(t){return this.removeRef("propertyAttributes",t)}},mv=class extends Me{extensionName=te;static EXTENSION_NAME=te;prewriteTypes=[z.BUFFER];prereadTypes=[z.SCENE];createStructuralMetadata(){return new sv(this.document.getGraph())}createSchema(){return new nv(this.document.getGraph())}createClass(){return new av(this.document.getGraph())}createClassProperty(){return new iv(this.document.getGraph())}createEnum(){return new ov(this.document.getGraph())}createEnumValue(){return new cv(this.document.getGraph())}createPropertyTable(){return new lv(this.document.getGraph())}createPropertyTableProperty(){return new dv(this.document.getGraph())}createPropertyTexture(){return new uv(this.document.getGraph())}createPropertyTextureProperty(){return new fv(this.document.getGraph())}createPropertyAttribute(){return new hv(this.document.getGraph())}createPropertyAttributeProperty(){return new pv(this.document.getGraph())}createNodeStructuralMetadata(){return new bv(this.document.getGraph())}createMeshPrimitiveStructuralMetadata(){return new gv(this.document.getGraph())}read(t){return this}preread(t){let e=this.document.getRoot(),{json:r}=t.jsonDoc,s=r.extensions[te],n=yv(this,t,s);return e.setExtension(te,n),(r.meshes||[]).forEach((a,i)=>{let o=t.meshes[i].listPrimitives();(a.primitives||[]).forEach((c,l)=>{let d=o[l];this._readPrimitive(n,d,c)})}),(r.nodes||[]).forEach((a,i)=>{this._readNode(t.nodes[i],a)}),this}_readPrimitive(t,e,r){if(!r.extensions||!r.extensions.EXT_structural_metadata)return;let s=this.createMeshPrimitiveStructuralMetadata(),n=r.extensions[te],a=t.listPropertyTextures(),i=n.propertyTextures||[];for(let l of i){let d=a[l];s.addPropertyTexture(d)}let o=t.listPropertyAttributes(),c=n.propertyAttributes||[];for(let l of c){let d=o[l];s.addPropertyAttribute(d)}e.setExtension(te,s)}_readNode(t,e){if(!e.extensions||!e.extensions.EXT_structural_metadata)return;let r=e.extensions[te],s=this.createNodeStructuralMetadata().setClass(r.class).setProperties(r.properties);t.setExtension(te,s)}write(t){let e=this.document.getRoot(),r=e.getExtension(te);if(!r)return this;let s=t.jsonDoc.json,n=Rv(t,r);s.extensions=s.extensions||{},s.extensions[te]=n;let a=e.listMeshes(),i=s.meshes;if(i)for(let l of a){let d=i[t.meshIndexMap.get(l)];l.listPrimitives().forEach((u,b)=>{let g=d.primitives[b];this._writePrimitive(r,u,g)})}let o=e.listNodes(),c=s.nodes;if(c)for(let l of o){let d=t.nodeIndexMap.get(l);this._writeNode(l,c[d])}return this}_writePrimitive(t,e,r){let s=e.getExtension(te);if(!s)return;let n=t.listPropertyTextures(),a=t.listPropertyAttributes(),i,o,c=s.listPropertyTextures();if(c.length>0){i=[];for(let u of c){let b=n.indexOf(u);if(b>=0)i.push(b);else throw new Error(`${te}: Invalid property texture in mesh primitive`)}}let l=s.listPropertyAttributes();if(l.length>0){o=[];for(let u of l){let b=a.indexOf(u);if(b>=0)o.push(b);else throw new Error(`${te}: Invalid property attribute in mesh primitive`)}}let d={propertyTextures:i,propertyAttributes:o};r.extensions=r.extensions||{},r.extensions[te]=d}_writeNode(t,e){let r=t.getExtension("EXT_structural_metadata");r&&(e.extensions=e.extensions||{},e.extensions[te]={class:r.getClass(),properties:r.getProperties()})}prewrite(t,e){return e===z.BUFFER&&this._prewriteBuffers(t),this}_prewriteBuffers(t){let e=this.document,r=e.getRoot().getExtension(te);t.jsonDoc.json.bufferViews||=[];for(let s of r.listPropertyTables())for(let n of s.listPropertyValues()){let a=Gv(e,t);a.push(n.getValues());let i=n.getArrayOffsets();i&&a.push(i);let o=n.getStringOffsets();o&&a.push(o)}}};function yv(t,e,r){let s=t.createStructuralMetadata();if(r.schema!==void 0){let o=vv(t,r.schema);s.setSchema(o)}else if(r.schemaUri){let o=r.schemaUri;s.setSchemaUri(o)}let n=r.propertyTextures||[];for(let o of n){let c=Sv(t,e,o);s.addPropertyTexture(c)}let a=r.propertyTables||[];for(let o of a){let c=Tv(t,e,o);s.addPropertyTable(c)}let i=r.propertyAttributes||[];for(let o of i){let c=Iv(t,o);s.addPropertyAttribute(c)}return s}function vv(t,e){let r=t.createSchema().setId(e.id);e.name!==void 0&&r.setName(e.name),e.description!==void 0&&r.setDescription(e.description),e.version!==void 0&&r.setVersion(e.version);let s=e.classes||{};for(let a of Object.keys(s)){let i=s[a];r.setClass(a,xv(t,i))}let n=e.enums||{};for(let a of Object.keys(n))r.setEnum(a,Mv(t,n[a]));return r}function xv(t,e){let r=t.createClass();e.name!==void 0&&r.setName(e.name),e.description!==void 0&&r.setDescription(e.description);let s=e.properties||{};for(let n of Object.keys(s)){let a=wv(t,s[n]);r.setProperty(n,a)}return r}function wv(t,e){let r=t.createClassProperty().setType(e.type);return e.name!==void 0&&r.setName(e.name),e.description!==void 0&&r.setDescription(e.description),e.componentType!==void 0&&r.setComponentType(e.componentType),e.enumType!==void 0&&r.setEnumType(e.enumType),e.array!==void 0&&r.setArray(e.array),e.count!==void 0&&r.setCount(e.count),e.normalized!==void 0&&r.setNormalized(e.normalized),e.offset!==void 0&&r.setOffset(e.offset),e.scale!==void 0&&r.setScale(e.scale),e.max!==void 0&&r.setMax(e.max),e.min!==void 0&&r.setMin(e.min),e.required!==void 0&&r.setRequired(e.required),e.noData!==void 0&&r.setNoData(e.noData),e.default!==void 0&&r.setDefault(e.default),r}function Mv(t,e){let r=t.createEnum();e.name!==void 0&&r.setName(e.name),e.description!==void 0&&r.setDescription(e.description),e.valueType!==void 0&&r.setValueType(e.valueType);let s=e.values||{};for(let n of s)r.addEnumValue(kv(t,n));return r}function kv(t,e){let r=t.createEnumValue();return e.name!==void 0&&r.setName(e.name),e.description!==void 0&&r.setDescription(e.description),e.value!==void 0&&r.setValue(e.value),r}function Sv(t,e,r){let s=t.createPropertyTexture();s.setClass(r.class),r.name!==void 0&&s.setName(r.name);let n=r.properties||{};for(let a of Object.keys(n)){let i=Ev(t,e,n[a]);s.setProperty(a,i)}return s}function Ev(t,e,r){let s=t.createPropertyTextureProperty(),n=e.jsonDoc.json.textures||[];r.channels&&s.setChannels(r.channels);let a=n[r.index].source;if(a!==void 0){let i=e.textures[a];s.setTexture(i);let o=s.getTextureInfo();o&&e.setTextureInfo(o,r)}return r.offset!==void 0&&s.setOffset(r.offset),r.scale!==void 0&&s.setScale(r.scale),r.max!==void 0&&s.setMax(r.max),r.min!==void 0&&s.setMin(r.min),s}function Tv(t,e,r){let s=t.createPropertyTable().setClass(r.class).setCount(r.count);r.name!==void 0&&s.setName(r.name);let n=r.properties||{};for(let a of Object.keys(n)){let i=Av(t,e,n[a]);s.setProperty(a,i)}return s}function Av(t,e,r){let s=t.createPropertyTableProperty(),n=ko(e,r.values);if(s.setValues(n),r.arrayOffsets!==void 0){let a=ko(e,r.arrayOffsets);s.setArrayOffsets(a)}if(r.stringOffsets!==void 0){let a=ko(e,r.stringOffsets);s.setStringOffsets(a)}return r.arrayOffsetType!==void 0&&s.setArrayOffsetType(r.arrayOffsetType),r.stringOffsetType!==void 0&&s.setStringOffsetType(r.stringOffsetType),r.offset!==void 0&&s.setOffset(r.offset),r.scale!==void 0&&s.setScale(r.scale),r.max!==void 0&&s.setMax(r.max),r.min!==void 0&&s.setMin(r.min),s}function Iv(t,e){let r=t.createPropertyAttribute();r.setClass(e.class),e.name!==void 0&&r.setName(e.name);let s=e.properties||{};for(let n of Object.keys(s)){let a=_v(t,s[n]);r.setProperty(n,a)}return r}function _v(t,e){let r=t.createPropertyAttributeProperty();return r.setAttribute(e.attribute),e.offset!==void 0&&r.setOffset(e.offset),e.scale!==void 0&&r.setScale(e.scale),e.max!==void 0&&r.setMax(e.max),e.min!==void 0&&r.setMin(e.min),r}function Rv(t,e){let r={},s=e.getSchema();s&&(r.schema=Bv(s));let n=e.getSchemaUri();n&&(r.schemaUri=n);let a=e.listPropertyTables();if(a.length>0){let c=[];for(let l of a){let d=Fv(t,l);c.push(d)}r.propertyTables=c}let i=e.listPropertyTextures();if(i.length>0){let c=[];for(let l of i){let d=Uv(t,l);c.push(d)}r.propertyTextures=c}let o=e.listPropertyAttributes();if(o.length>0){let c=[];for(let l of o){let d=jv(l);c.push(d)}r.propertyAttributes=c}return r}function Bv(t){let e={id:t.getId()},r=t.listClassKeys();if(r.length>0){e.classes={};for(let n of r){let a=Nv(t.getClass(n));e.classes[n]=a}}let s=t.listEnumKeys();if(s.length>0){e.enums={};for(let n of s){let a=Ov(t.getEnum(n));e.enums[n]=a}}return t.getName()&&(e.name=t.getName()),t.getDescription()&&(e.description=t.getDescription()),t.getVersion()&&(e.version=t.getVersion()),e}function Nv(t){let e={},r=t.listPropertyKeys();if(r.length>0){e.properties={};for(let s of r){let n=t.getProperty(s);e.properties[s]=Cv(n)}}return t.getName()&&(e.name=t.getName()),t.getDescription()&&(e.description=t.getDescription()),e}function Cv(t){let e={type:t.getType()};return t.getArray()&&(e.array=t.getArray()),t.getNormalized()&&(e.normalized=t.getNormalized()),t.getRequired()&&(e.required=t.getRequired()),t.getName()&&(e.name=t.getName()),t.getDescription()&&(e.description=t.getDescription()),t.getComponentType()!=null&&(e.componentType=t.getComponentType()),t.getEnumType()!=null&&(e.enumType=t.getEnumType()),t.getCount()!=null&&(e.count=t.getCount()),t.getOffset()!=null&&(e.offset=t.getOffset()),t.getScale()!=null&&(e.scale=t.getScale()),t.getMax()!=null&&(e.max=t.getMax()),t.getMin()!=null&&(e.min=t.getMin()),t.getNoData()!=null&&(e.noData=t.getNoData()),t.getDefault()!=null&&(e.default=t.getDefault()),e}function Ov(t){let e={values:t.listValues().map(Pv)};return t.getName()&&(e.name=t.getName()),t.getDescription()&&(e.description=t.getDescription()),t.getValueType()!=="UINT16"&&(e.valueType=t.getValueType()),e}function Pv(t){let e={name:t.getName(),value:t.getValue()};return t.getDescription()&&(e.description=t.getDescription()),e}function Fv(t,e){let r={class:e.getClass(),count:e.getCount()};e.getName()&&(r.name=e.getName());let s=e.listPropertyKeys();if(s.length>0){r.properties={};for(let n of s){let a=Lv(t,e.getProperty(n));r.properties[n]=a}}return r}function Lv(t,e){let r=e.getValues(),s={values:t.otherBufferViewsIndexMap.get(r)};if(e.getArrayOffsets()){let n=e.getArrayOffsets();s.arrayOffsets=t.otherBufferViewsIndexMap.get(n)}if(e.getStringOffsets()){let n=e.getStringOffsets();s.stringOffsets=t.otherBufferViewsIndexMap.get(n)}return e.getArrayOffsetType()!=null&&(s.arrayOffsetType=e.getArrayOffsetType()),e.getStringOffsetType()!=null&&(s.stringOffsetType=e.getStringOffsetType()),e.getOffset()!=null&&(s.offset=e.getOffset()),e.getScale()!=null&&(s.scale=e.getScale()),e.getMax()!=null&&(s.max=e.getMax()),e.getMin()!=null&&(s.min=e.getMin()),s}function jv(t){let e={class:t.getClass()};t.getName()&&(e.name=t.getName());let r=t.listPropertyKeys();if(r.length>0){e.properties={};for(let s of r){let n=Dv(t.getProperty(s));e.properties[s]=n}}return e}function Dv(t){let e={attribute:t.getAttribute()};return t.getOffset()!=null&&(e.offset=t.getOffset()),t.getScale()!=null&&(e.scale=t.getScale()),t.getMax()!=null&&(e.max=t.getMax()),t.getMin()!=null&&(e.min=t.getMin()),e}function Uv(t,e){let r={class:e.getClass()};e.getName()&&(r.name=e.getName());let s=e.listPropertyKeys();if(s.length>0){r.properties={};for(let n of s){let a=zv(t,e.getProperty(n));r.properties[n]=a}}return r}function zv(t,e){let r=e.getTexture(),s=e.getTextureInfo(),n=e.getChannels(),a=t.createTextureInfoDef(r,s);return _e.eq(n,[0])||(a.channels=n),e.getOffset()!=null&&(a.offset=e.getOffset()),e.getScale()!=null&&(a.scale=e.getScale()),e.getMax()!=null&&(a.max=e.getMax()),e.getMin()!=null&&(a.min=e.getMin()),a}function ko(t,e){let r=t.jsonDoc,s=r.json.buffers||[],n=(r.json.bufferViews||[])[e],a=s[n.buffer],i=a.uri?r.resources[a.uri]:r.resources[Xt],o=n.byteOffset||0,c=n.byteLength;return i.slice(o,o+c)}function Gv(t,e){let r=t.getRoot().listBuffers()[0],s=e.otherBufferViews.get(r);return s||(s=[],e.otherBufferViews.set(r,s)),s}var Kv=class{match(t){return t.length>=12&&se.decodeText(t.slice(4,12))==="ftypavif"}getSize(t){if(!this.match(t))return null;let e=new DataView(t.buffer,t.byteOffset,t.byteLength),r=hu(e,0);if(!r)return null;let s=r.end;for(;r=hu(e,s);)if(r.type==="meta")s=r.start+4;else if(r.type==="iprp"||r.type==="ipco")s=r.start;else{if(r.type==="ispe")return[e.getUint32(r.start+4),e.getUint32(r.start+8)];if(r.type==="mdat")break;s=r.end}return null}getChannels(t){return 4}},Vv=class extends Me{extensionName=Qn;prereadTypes=[z.TEXTURE];static EXTENSION_NAME=Qn;static register(){Tt.registerFormat("image/avif",new Kv)}preread(t){return(t.jsonDoc.json.textures||[]).forEach(e=>{e.extensions&&e.extensions.EXT_texture_avif&&(e.source=e.extensions[Qn].source)}),this}read(t){return this}write(t){let e=t.jsonDoc;return this.document.getRoot().listTextures().forEach(r=>{if(r.getMimeType()==="image/avif"){let s=t.imageIndexMap.get(r);(e.json.textures||[]).forEach(n=>{n.source===s&&(n.extensions=n.extensions||{},n.extensions[Qn]={source:n.source},delete n.source)})}}),this}};function hu(t,e){if(t.byteLength<4+e)return null;let r=t.getUint32(e);return t.byteLength<r+e||r<8?null:{type:se.decodeText(new Uint8Array(t.buffer,t.byteOffset+e+4,4)),start:e+8,end:e+r}}var Hv=class{match(t){return t.length>=12&&t[8]===87&&t[9]===69&&t[10]===66&&t[11]===80}getSize(t){let e=se.decodeText(t.slice(0,4)),r=se.decodeText(t.slice(8,12));if(e!=="RIFF"||r!=="WEBP")return null;let s=new DataView(t.buffer,t.byteOffset),n=12;for(;n<s.byteLength;){let a=se.decodeText(new Uint8Array([s.getUint8(n),s.getUint8(n+1),s.getUint8(n+2),s.getUint8(n+3)])),i=s.getUint32(n+4,!0);if(a==="VP8 ")return[s.getInt16(n+14,!0)&16383,s.getInt16(n+16,!0)&16383];if(a==="VP8L"){let o=s.getUint8(n+9),c=s.getUint8(n+10),l=s.getUint8(n+11),d=s.getUint8(n+12);return[1+((c&63)<<8|o),1+((d&15)<<10|l<<2|(c&192)>>6)]}n+=8+i+i%2}return null}getChannels(t){return 4}},qv=class extends Me{extensionName=Jn;prereadTypes=[z.TEXTURE];static EXTENSION_NAME=Jn;static register(){Tt.registerFormat("image/webp",new Hv)}preread(t){return(t.jsonDoc.json.textures||[]).forEach(e=>{e.extensions&&e.extensions.EXT_texture_webp&&(e.source=e.extensions[Jn].source)}),this}read(t){return this}write(t){let e=t.jsonDoc;return this.document.getRoot().listTextures().forEach(r=>{if(r.getMimeType()==="image/webp"){let s=t.imageIndexMap.get(r);(e.json.textures||[]).forEach(n=>{n.source===s&&(n.extensions=n.extensions||{},n.extensions[Jn]={source:n.source},delete n.source)})}}),this}},pu=Ly,Wv=class extends Me{extensionName=pu;static EXTENSION_NAME=pu;read(t){return this}write(t){return this}},bu=jy,Xv=class extends Me{extensionName=bu;static EXTENSION_NAME=bu;read(t){return this}write(t){return this}},Ge,_u,Ru;function $v(t,e){let r=new Ge.DecoderBuffer;try{if(r.Init(e,e.length),t.GetEncodedGeometryType(r)!==Ge.TRIANGULAR_MESH)throw new Error(`[${Fe}] Unknown geometry type.`);let s=new Ge.Mesh;if(!t.DecodeBufferToMesh(r,s).ok()||s.ptr===0)throw new Error(`[${Fe}] Decoding failure.`);return s}finally{Ge.destroy(r)}}function Yv(t,e){let r=e.num_faces()*3,s,n;if(e.num_points()<=65534){let a=r*Uint16Array.BYTES_PER_ELEMENT;s=Ge._malloc(a),t.GetTrianglesUInt16Array(e,a,s),n=new Uint16Array(Ge.HEAPU16.buffer,s,r).slice()}else{let a=r*Uint32Array.BYTES_PER_ELEMENT;s=Ge._malloc(a),t.GetTrianglesUInt32Array(e,a,s),n=new Uint32Array(Ge.HEAPU32.buffer,s,r).slice()}return Ge._free(s),n}function Jv(t,e,r,s){let n=Ru[s.componentType],a=_u[s.componentType],i=r.num_components(),o=e.num_points()*i,c=o*a.BYTES_PER_ELEMENT,l=Ge._malloc(c);t.GetAttributeDataArrayForAllPoints(e,r,n,c,l);let d=new a(Ge.HEAPF32.buffer,l,o).slice();return Ge._free(l),d}function Qv(t){Ge=t,_u={[Q.ComponentType.FLOAT]:Float32Array,[Q.ComponentType.UNSIGNED_INT]:Uint32Array,[Q.ComponentType.UNSIGNED_SHORT]:Uint16Array,[Q.ComponentType.UNSIGNED_BYTE]:Uint8Array,[Q.ComponentType.SHORT]:Int16Array,[Q.ComponentType.BYTE]:Int8Array},Ru={[Q.ComponentType.FLOAT]:Ge.DT_FLOAT32,[Q.ComponentType.UNSIGNED_INT]:Ge.DT_UINT32,[Q.ComponentType.UNSIGNED_SHORT]:Ge.DT_UINT16,[Q.ComponentType.UNSIGNED_BYTE]:Ge.DT_UINT8,[Q.ComponentType.SHORT]:Ge.DT_INT16,[Q.ComponentType.BYTE]:Ge.DT_INT8}}var ft,Zv=(function(t){return t[t.EDGEBREAKER=1]="EDGEBREAKER",t[t.SEQUENTIAL=0]="SEQUENTIAL",t})({}),Bu={POSITION:14,NORMAL:10,COLOR:8,TEX_COORD:12,GENERIC:12},gu={decodeSpeed:5,encodeSpeed:5,method:1,quantizationBits:Bu,quantizationVolume:"mesh"};function ex(t){ft=t}function tx(t,e=gu){let r={...gu,...e};r.quantizationBits={...Bu,...e.quantizationBits};let s=new ft.MeshBuilder,n=new ft.Mesh,a=new ft.ExpertEncoder(n),i={},o=new ft.DracoInt8Array,c=t.listTargets().length>0,l=!1;for(let f of t.listSemantics()){let m=t.getAttribute(f);if(m.getSparse()){l=!0;continue}let h=rx(f),y=sx(s,m.getComponentType(),n,ft[h],m.getCount(),m.getElementSize(),m.getArray());if(y===-1)throw new Error(`Error compressing "${f}" attribute.`);if(i[f]=y,r.quantizationVolume==="mesh"||f!=="POSITION")a.SetAttributeQuantization(y,r.quantizationBits[h]);else if(typeof r.quantizationVolume=="object"){let{quantizationVolume:v}=r,x=Math.max(v.max[0]-v.min[0],v.max[1]-v.min[1],v.max[2]-v.min[2]);a.SetAttributeExplicitQuantization(y,r.quantizationBits[h],m.getElementSize(),v.min,x)}else throw new Error("Invalid quantization volume state.")}let d=t.getIndices();if(!d)throw new Ao("Primitive must have indices.");s.AddFacesToMesh(n,d.getCount()/3,d.getArray()),a.SetSpeedOptions(r.encodeSpeed,r.decodeSpeed),a.SetTrackEncodedProperties(!0),r.method===0||c||l?a.SetEncodingMethod(ft.MESH_SEQUENTIAL_ENCODING):a.SetEncodingMethod(ft.MESH_EDGEBREAKER_ENCODING);let u=a.EncodeToDracoBuffer(!(c||l),o);if(u<=0)throw new Ao("Error applying Draco compression.");let b=new Uint8Array(u);for(let f=0;f<u;++f)b[f]=o.GetValue(f);let g=a.GetNumberOfEncodedPoints(),p=a.GetNumberOfEncodedFaces()*3;return ft.destroy(o),ft.destroy(n),ft.destroy(s),ft.destroy(a),{numVertices:g,numIndices:p,data:b,attributeIDs:i}}function rx(t){return t==="POSITION"?"POSITION":t==="NORMAL"?"NORMAL":t.startsWith("COLOR_")?"COLOR":t.startsWith("TEXCOORD_")?"TEX_COORD":"GENERIC"}function sx(t,e,r,s,n,a,i){switch(e){case Q.ComponentType.UNSIGNED_BYTE:return t.AddUInt8Attribute(r,s,n,a,i);case Q.ComponentType.BYTE:return t.AddInt8Attribute(r,s,n,a,i);case Q.ComponentType.UNSIGNED_SHORT:return t.AddUInt16Attribute(r,s,n,a,i);case Q.ComponentType.SHORT:return t.AddInt16Attribute(r,s,n,a,i);case Q.ComponentType.UNSIGNED_INT:return t.AddUInt32Attribute(r,s,n,a,i);case Q.ComponentType.FLOAT:return t.AddFloatAttribute(r,s,n,a,i);default:throw new Error(`Unexpected component type, "${e}".`)}}var Ao=class extends Error{},nx=class extends Me{extensionName=Fe;prereadTypes=[z.PRIMITIVE];prewriteTypes=[z.ACCESSOR];readDependencies=["draco3d.decoder"];writeDependencies=["draco3d.encoder"];static EXTENSION_NAME=Fe;static EncoderMethod=Zv;_decoderModule=null;_encoderModule=null;_encoderOptions={};install(t,e){return t==="draco3d.decoder"&&(this._decoderModule=e,Qv(this._decoderModule)),t==="draco3d.encoder"&&(this._encoderModule=e,ex(this._encoderModule)),this}setEncoderOptions(t){return this._encoderOptions=t,this}preread(t){if(!this._decoderModule)throw new Error(`[${Fe}] Please install extension dependency, "draco3d.decoder".`);let e=this.document.getLogger(),r=t.jsonDoc,s=new Map;try{let n=r.json.meshes||[];for(let a of n)for(let i of a.primitives){if(!i.extensions||!i.extensions.KHR_draco_mesh_compression)continue;let o=i.extensions[Fe],[c,l]=s.get(o.bufferView)||[];if(!l||!c){let d=r.json.bufferViews[o.bufferView],u=r.json.buffers[d.buffer],b=u.uri?r.resources[u.uri]:r.resources[Xt],g=d.byteOffset||0,p=d.byteLength,f=se.toView(b,g,p);c=new this._decoderModule.Decoder,l=$v(c,f),s.set(o.bufferView,[c,l]),e.debug(`[${Fe}] Decompressed ${f.byteLength} bytes.`)}for(let d in o.attributes){let u=t.jsonDoc.json.accessors[i.attributes[d]],b=c.GetAttributeByUniqueId(l,o.attributes[d]),g=Jv(c,l,b,u);t.accessors[i.attributes[d]].setArray(g)}i.indices!==void 0&&t.accessors[i.indices].setArray(Yv(c,l))}}finally{for(let[n,a]of Array.from(s.values()))this._decoderModule.destroy(n),this._decoderModule.destroy(a)}return this}read(t){return this}prewrite(t,e){if(!this._encoderModule)throw new Error(`[${Fe}] Please install extension dependency, "draco3d.encoder".`);let r=this.document.getLogger();r.debug(`[${Fe}] Compression options: ${JSON.stringify(this._encoderOptions)}`);let s=ax(this.document),n=new Map,a="mesh";this._encoderOptions.quantizationVolume==="scene"&&(this.document.getRoot().listScenes().length!==1?r.warn(`[${Fe}]: quantizationVolume=scene requires exactly 1 scene.`):a=Kd(this.document.getRoot().listScenes().pop()));for(let i of Array.from(s.keys())){let o=s.get(i);if(!o)throw new Error("Unexpected primitive.");if(n.has(o)){n.set(o,n.get(o));continue}let c=i.getIndices(),l=t.jsonDoc.json.accessors,d;try{d=tx(i,{...this._encoderOptions,quantizationVolume:a})}catch(g){if(g instanceof Ao){r.warn(`[${Fe}]: ${g.message} Skipping primitive compression.`);continue}throw g}n.set(o,d);let u=t.createAccessorDef(c);u.count=d.numIndices,t.accessorIndexMap.set(c,l.length),l.push(u),d.numVertices>65534&&Q.getComponentSize(u.componentType)<=2?u.componentType=Q.ComponentType.UNSIGNED_INT:d.numVertices>254&&Q.getComponentSize(u.componentType)<=1&&(u.componentType=Q.ComponentType.UNSIGNED_SHORT);for(let g of i.listSemantics()){let p=i.getAttribute(g);if(d.attributeIDs[g]===void 0)continue;let f=t.createAccessorDef(p);f.count=d.numVertices,t.accessorIndexMap.set(p,l.length),l.push(f)}let b=i.getAttribute("POSITION").getBuffer()||this.document.getRoot().listBuffers()[0];t.otherBufferViews.has(b)||t.otherBufferViews.set(b,[]),t.otherBufferViews.get(b).push(d.data)}return r.debug(`[${Fe}] Compressed ${s.size} primitives.`),t.extensionData[Fe]={primitiveHashMap:s,primitiveEncodingMap:n},this}write(t){let e=t.extensionData[Fe];for(let r of this.document.getRoot().listMeshes()){let s=t.jsonDoc.json.meshes[t.meshIndexMap.get(r)];for(let n=0;n<r.listPrimitives().length;n++){let a=r.listPrimitives()[n],i=s.primitives[n],o=e.primitiveHashMap.get(a);if(!o)continue;let c=e.primitiveEncodingMap.get(o);c&&(i.extensions=i.extensions||{},i.extensions[Fe]={bufferView:t.otherBufferViewsIndexMap.get(c.data),attributes:c.attributeIDs})}}if(!e.primitiveHashMap.size){let r=t.jsonDoc.json;r.extensionsUsed=(r.extensionsUsed||[]).filter(s=>s!==Fe),r.extensionsRequired=(r.extensionsRequired||[]).filter(s=>s!==Fe)}return this}};function ax(t){let e=t.getLogger(),r=new Set,s=new Set,n=0,a=0;for(let u of t.getRoot().listMeshes())for(let b of u.listPrimitives())b.getIndices()?b.getMode()!==As.Mode.TRIANGLES?(s.add(b),a++):r.add(b):(s.add(b),n++);n>0&&e.warn(`[${Fe}] Skipping Draco compression of ${n} non-indexed primitives.`),a>0&&e.warn(`[${Fe}] Skipping Draco compression of ${a} non-TRIANGLES primitives.`);let i=t.getRoot().listAccessors(),o=new Map;for(let u=0;u<i.length;u++)o.set(i[u],u);let c=new Map,l=new Set,d=new Map;for(let u of Array.from(r)){let b=mu(u,o);if(l.has(b)){d.set(u,b);continue}if(c.has(u.getIndices())){let g=u.getIndices(),p=g.clone();o.set(p,t.getRoot().listAccessors().length-1),u.swap(g,p)}for(let g of u.listAttributes())if(c.has(g)){let p=g.clone();o.set(p,t.getRoot().listAccessors().length-1),u.swap(g,p)}b=mu(u,o),l.add(b),d.set(u,b),c.set(u.getIndices(),b);for(let g of u.listAttributes())c.set(g,b)}for(let u of Array.from(c.keys())){let b=new Set(u.listParents().map(g=>g.propertyType));if(b.size!==2||!b.has(z.PRIMITIVE)||!b.has(z.ROOT))throw new Error(`[${Fe}] Compressed accessors must only be used as indices or vertex attributes.`)}for(let u of Array.from(r)){let b=d.get(u),g=u.getIndices();if(c.get(g)!==b||u.listAttributes().some(p=>c.get(p)!==b))throw new Error(`[${Fe}] Draco primitives must share all, or no, accessors.`)}for(let u of Array.from(s)){let b=u.getIndices();if(c.has(b)||u.listAttributes().some(g=>c.has(g)))throw new Error(`[${Fe}] Accessor cannot be shared by compressed and uncompressed primitives.`)}return d}function mu(t,e){let r=[],s=t.getIndices();r.push(e.get(s));for(let n of t.listAttributes())r.push(e.get(n));return r.sort().join("|")}var yu=class Nu extends ie{static EXTENSION_NAME=Ft;static Type={POINT:"point",SPOT:"spot",DIRECTIONAL:"directional"};init(){this.extensionName=Ft,this.propertyType="Light",this.parentTypes=[z.NODE]}getDefaults(){return Object.assign(super.getDefaults(),{color:[1,1,1],intensity:1,type:Nu.Type.POINT,range:null,innerConeAngle:0,outerConeAngle:Math.PI/4})}getColor(){return this.get("color")}setColor(e){return this.set("color",e)}getIntensity(){return this.get("intensity")}setIntensity(e){return this.set("intensity",e)}getType(){return this.get("type")}setType(e){return this.set("type",e)}getRange(){return this.get("range")}setRange(e){return this.set("range",e)}getInnerConeAngle(){return this.get("innerConeAngle")}setInnerConeAngle(e){return this.set("innerConeAngle",e)}getOuterConeAngle(){return this.get("outerConeAngle")}setOuterConeAngle(e){return this.set("outerConeAngle",e)}},ix=class extends Me{extensionName=Ft;static EXTENSION_NAME=Ft;createLight(t=""){return new yu(this.document.getGraph(),t)}read(t){let e=t.jsonDoc;if(!e.json.extensions||!e.json.extensions.KHR_lights_punctual)return this;let r=(e.json.extensions.KHR_lights_punctual.lights||[]).map(s=>{let n=this.createLight().setName(s.name||"").setType(s.type);return s.extras&&n.setExtras(s.extras),s.color!==void 0&&n.setColor(s.color),s.intensity!==void 0&&n.setIntensity(s.intensity),s.range!==void 0&&n.setRange(s.range),s.spot?.innerConeAngle!==void 0&&n.setInnerConeAngle(s.spot.innerConeAngle),s.spot?.outerConeAngle!==void 0&&n.setOuterConeAngle(s.spot.outerConeAngle),n});return e.json.nodes.forEach((s,n)=>{if(!s.extensions||!s.extensions.KHR_lights_punctual)return;let a=s.extensions[Ft];t.nodes[n].setExtension(Ft,r[a.light])}),this}write(t){let e=t.jsonDoc;if(this.properties.size===0)return this;let r=[],s=new Map;for(let n of this.properties){let a=n,i=t.createPropertyDef(n);i.type=a.getType(),_e.eq(a.getColor(),[1,1,1])||(i.color=a.getColor()),a.getIntensity()!==1&&(i.intensity=a.getIntensity()),a.getRange()!=null&&(i.range=a.getRange()),a.getName()&&(i.name=a.getName()),a.getType()===yu.Type.SPOT&&(i.spot={innerConeAngle:a.getInnerConeAngle(),outerConeAngle:a.getOuterConeAngle()}),r.push(i),s.set(a,r.length-1)}return this.document.getRoot().listNodes().forEach(n=>{let a=n.getExtension(Ft);if(a){let i=t.nodeIndexMap.get(n),o=e.json.nodes[i];o.extensions=o.extensions||{},o.extensions[Ft]={light:s.get(a)}}}),e.json.extensions=e.json.extensions||{},e.json.extensions[Ft]={lights:r},this}},{R:ox,G:cx,B:lx}=vt,dx=class extends ie{static EXTENSION_NAME=Jt;init(){this.extensionName=Jt,this.propertyType="Anisotropy",this.parentTypes=[z.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{anisotropyStrength:0,anisotropyRotation:0,anisotropyTexture:null,anisotropyTextureInfo:new Ae(this.graph,"anisotropyTextureInfo")})}getAnisotropyStrength(){return this.get("anisotropyStrength")}setAnisotropyStrength(t){return this.set("anisotropyStrength",t)}getAnisotropyRotation(){return this.get("anisotropyRotation")}setAnisotropyRotation(t){return this.set("anisotropyRotation",t)}getAnisotropyTexture(){return this.getRef("anisotropyTexture")}getAnisotropyTextureInfo(){return this.getRef("anisotropyTexture")?this.getRef("anisotropyTextureInfo"):null}setAnisotropyTexture(t){return this.setRef("anisotropyTexture",t,{channels:ox|cx|lx})}},ux=class extends Me{static EXTENSION_NAME=Jt;extensionName=Jt;prereadTypes=[z.MESH];prewriteTypes=[z.MESH];createAnisotropy(){return new dx(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,r=e.json.materials||[],s=e.json.textures||[];return r.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_anisotropy){let i=this.createAnisotropy();t.materials[a].setExtension(Jt,i);let o=n.extensions[Jt];if(o.extras&&i.setExtras(o.extras),o.anisotropyStrength!==void 0&&i.setAnisotropyStrength(o.anisotropyStrength),o.anisotropyRotation!==void 0&&i.setAnisotropyRotation(o.anisotropyRotation),o.anisotropyTexture!==void 0){let c=o.anisotropyTexture,l=t.textures[s[c.index].source];i.setAnisotropyTexture(l),t.setTextureInfo(i.getAnisotropyTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(Jt);if(s){let n=t.materialIndexMap.get(r),a=e.json.materials[n],i=t.createPropertyDef(s);if(a.extensions=a.extensions||{},a.extensions[Jt]=i,s.getAnisotropyStrength()>0&&(i.anisotropyStrength=s.getAnisotropyStrength()),s.getAnisotropyRotation()!==0&&(i.anisotropyRotation=s.getAnisotropyRotation()),s.getAnisotropyTexture()){let o=s.getAnisotropyTexture(),c=s.getAnisotropyTextureInfo();i.anisotropyTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:vu,G:xu,B:fx}=vt,hx=class extends ie{static EXTENSION_NAME=Qt;init(){this.extensionName=Qt,this.propertyType="Clearcoat",this.parentTypes=[z.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{clearcoatFactor:0,clearcoatTexture:null,clearcoatTextureInfo:new Ae(this.graph,"clearcoatTextureInfo"),clearcoatRoughnessFactor:0,clearcoatRoughnessTexture:null,clearcoatRoughnessTextureInfo:new Ae(this.graph,"clearcoatRoughnessTextureInfo"),clearcoatNormalScale:1,clearcoatNormalTexture:null,clearcoatNormalTextureInfo:new Ae(this.graph,"clearcoatNormalTextureInfo")})}getClearcoatFactor(){return this.get("clearcoatFactor")}setClearcoatFactor(t){return this.set("clearcoatFactor",t)}getClearcoatTexture(){return this.getRef("clearcoatTexture")}getClearcoatTextureInfo(){return this.getRef("clearcoatTexture")?this.getRef("clearcoatTextureInfo"):null}setClearcoatTexture(t){return this.setRef("clearcoatTexture",t,{channels:vu})}getClearcoatRoughnessFactor(){return this.get("clearcoatRoughnessFactor")}setClearcoatRoughnessFactor(t){return this.set("clearcoatRoughnessFactor",t)}getClearcoatRoughnessTexture(){return this.getRef("clearcoatRoughnessTexture")}getClearcoatRoughnessTextureInfo(){return this.getRef("clearcoatRoughnessTexture")?this.getRef("clearcoatRoughnessTextureInfo"):null}setClearcoatRoughnessTexture(t){return this.setRef("clearcoatRoughnessTexture",t,{channels:xu})}getClearcoatNormalScale(){return this.get("clearcoatNormalScale")}setClearcoatNormalScale(t){return this.set("clearcoatNormalScale",t)}getClearcoatNormalTexture(){return this.getRef("clearcoatNormalTexture")}getClearcoatNormalTextureInfo(){return this.getRef("clearcoatNormalTexture")?this.getRef("clearcoatNormalTextureInfo"):null}setClearcoatNormalTexture(t){return this.setRef("clearcoatNormalTexture",t,{channels:vu|xu|fx})}},px=class extends Me{static EXTENSION_NAME=Qt;extensionName=Qt;prereadTypes=[z.MESH];prewriteTypes=[z.MESH];createClearcoat(){return new hx(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,r=e.json.materials||[],s=e.json.textures||[];return r.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_clearcoat){let i=this.createClearcoat();t.materials[a].setExtension(Qt,i);let o=n.extensions[Qt];if(o.extras&&i.setExtras(o.extras),o.clearcoatFactor!==void 0&&i.setClearcoatFactor(o.clearcoatFactor),o.clearcoatRoughnessFactor!==void 0&&i.setClearcoatRoughnessFactor(o.clearcoatRoughnessFactor),o.clearcoatTexture!==void 0){let c=o.clearcoatTexture,l=t.textures[s[c.index].source];i.setClearcoatTexture(l),t.setTextureInfo(i.getClearcoatTextureInfo(),c)}if(o.clearcoatRoughnessTexture!==void 0){let c=o.clearcoatRoughnessTexture,l=t.textures[s[c.index].source];i.setClearcoatRoughnessTexture(l),t.setTextureInfo(i.getClearcoatRoughnessTextureInfo(),c)}if(o.clearcoatNormalTexture!==void 0){let c=o.clearcoatNormalTexture,l=t.textures[s[c.index].source];i.setClearcoatNormalTexture(l),t.setTextureInfo(i.getClearcoatNormalTextureInfo(),c),c.scale!==void 0&&i.setClearcoatNormalScale(c.scale)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(Qt);if(s){let n=t.materialIndexMap.get(r),a=e.json.materials[n],i=t.createPropertyDef(s);if(a.extensions=a.extensions||{},a.extensions[Qt]=i,i.clearcoatFactor=s.getClearcoatFactor(),i.clearcoatRoughnessFactor=s.getClearcoatRoughnessFactor(),s.getClearcoatTexture()){let o=s.getClearcoatTexture(),c=s.getClearcoatTextureInfo();i.clearcoatTexture=t.createTextureInfoDef(o,c)}if(s.getClearcoatRoughnessTexture()){let o=s.getClearcoatRoughnessTexture(),c=s.getClearcoatRoughnessTextureInfo();i.clearcoatRoughnessTexture=t.createTextureInfoDef(o,c)}if(s.getClearcoatNormalTexture()){let o=s.getClearcoatNormalTexture(),c=s.getClearcoatNormalTextureInfo();i.clearcoatNormalTexture=t.createTextureInfoDef(o,c),s.getClearcoatNormalScale()!==1&&(i.clearcoatNormalTexture.scale=s.getClearcoatNormalScale())}}}),this}},{R:bx,G:gx,B:mx,A:yx}=vt,vx=class extends ie{static EXTENSION_NAME=Zt;init(){this.extensionName=Zt,this.propertyType="DiffuseTransmission",this.parentTypes=[z.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{diffuseTransmissionFactor:0,diffuseTransmissionTexture:null,diffuseTransmissionTextureInfo:new Ae(this.graph,"diffuseTransmissionTextureInfo"),diffuseTransmissionColorFactor:[1,1,1],diffuseTransmissionColorTexture:null,diffuseTransmissionColorTextureInfo:new Ae(this.graph,"diffuseTransmissionColorTextureInfo")})}getDiffuseTransmissionFactor(){return this.get("diffuseTransmissionFactor")}setDiffuseTransmissionFactor(t){return this.set("diffuseTransmissionFactor",t)}getDiffuseTransmissionTexture(){return this.getRef("diffuseTransmissionTexture")}getDiffuseTransmissionTextureInfo(){return this.getRef("diffuseTransmissionTexture")?this.getRef("diffuseTransmissionTextureInfo"):null}setDiffuseTransmissionTexture(t){return this.setRef("diffuseTransmissionTexture",t,{channels:yx})}getDiffuseTransmissionColorFactor(){return this.get("diffuseTransmissionColorFactor")}setDiffuseTransmissionColorFactor(t){return this.set("diffuseTransmissionColorFactor",t)}getDiffuseTransmissionColorTexture(){return this.getRef("diffuseTransmissionColorTexture")}getDiffuseTransmissionColorTextureInfo(){return this.getRef("diffuseTransmissionColorTexture")?this.getRef("diffuseTransmissionColorTextureInfo"):null}setDiffuseTransmissionColorTexture(t){return this.setRef("diffuseTransmissionColorTexture",t,{channels:bx|gx|mx})}},xx=class extends Me{extensionName=Zt;static EXTENSION_NAME=Zt;createDiffuseTransmission(){return new vx(this.document.getGraph())}read(t){let e=t.jsonDoc,r=e.json.materials||[],s=e.json.textures||[];return r.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_diffuse_transmission){let i=this.createDiffuseTransmission();t.materials[a].setExtension(Zt,i);let o=n.extensions[Zt];if(o.extras&&i.setExtras(o.extras),o.diffuseTransmissionFactor!==void 0&&i.setDiffuseTransmissionFactor(o.diffuseTransmissionFactor),o.diffuseTransmissionColorFactor!==void 0&&i.setDiffuseTransmissionColorFactor(o.diffuseTransmissionColorFactor),o.diffuseTransmissionTexture!==void 0){let c=o.diffuseTransmissionTexture,l=t.textures[s[c.index].source];i.setDiffuseTransmissionTexture(l),t.setTextureInfo(i.getDiffuseTransmissionTextureInfo(),c)}if(o.diffuseTransmissionColorTexture!==void 0){let c=o.diffuseTransmissionColorTexture,l=t.textures[s[c.index].source];i.setDiffuseTransmissionColorTexture(l),t.setTextureInfo(i.getDiffuseTransmissionColorTextureInfo(),c)}}}),this}write(t){let e=t.jsonDoc;for(let r of this.document.getRoot().listMaterials()){let s=r.getExtension(Zt);if(!s)continue;let n=t.materialIndexMap.get(r),a=e.json.materials[n],i=t.createPropertyDef(s);if(a.extensions=a.extensions||{},a.extensions[Zt]=i,i.diffuseTransmissionFactor=s.getDiffuseTransmissionFactor(),i.diffuseTransmissionColorFactor=s.getDiffuseTransmissionColorFactor(),s.getDiffuseTransmissionTexture()){let o=s.getDiffuseTransmissionTexture(),c=s.getDiffuseTransmissionTextureInfo();i.diffuseTransmissionTexture=t.createTextureInfoDef(o,c)}if(s.getDiffuseTransmissionColorTexture()){let o=s.getDiffuseTransmissionColorTexture(),c=s.getDiffuseTransmissionColorTextureInfo();i.diffuseTransmissionColorTexture=t.createTextureInfoDef(o,c)}}return this}},wx=class extends ie{static EXTENSION_NAME=er;init(){this.extensionName=er,this.propertyType="Dispersion",this.parentTypes=[z.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{dispersion:0})}getDispersion(){return this.get("dispersion")}setDispersion(t){return this.set("dispersion",t)}},Mx=class extends Me{static EXTENSION_NAME=er;extensionName=er;prereadTypes=[z.MESH];prewriteTypes=[z.MESH];createDispersion(){return new wx(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){return(t.jsonDoc.json.materials||[]).forEach((e,r)=>{if(e.extensions&&e.extensions.KHR_materials_dispersion){let s=this.createDispersion();t.materials[r].setExtension(er,s);let n=e.extensions[er];n.extras&&s.setExtras(n.extras),n.dispersion!==void 0&&s.setDispersion(n.dispersion)}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(er);if(s){let n=t.materialIndexMap.get(r),a=e.json.materials[n],i=t.createPropertyDef(s);a.extensions=a.extensions||{},a.extensions[er]=i,i.dispersion=s.getDispersion()}}),this}},kx=class extends ie{static EXTENSION_NAME=tr;init(){this.extensionName=tr,this.propertyType="EmissiveStrength",this.parentTypes=[z.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{emissiveStrength:1})}getEmissiveStrength(){return this.get("emissiveStrength")}setEmissiveStrength(t){return this.set("emissiveStrength",t)}},Sx=class extends Me{static EXTENSION_NAME=tr;extensionName=tr;prereadTypes=[z.MESH];prewriteTypes=[z.MESH];createEmissiveStrength(){return new kx(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){return(t.jsonDoc.json.materials||[]).forEach((e,r)=>{if(e.extensions&&e.extensions.KHR_materials_emissive_strength){let s=this.createEmissiveStrength();t.materials[r].setExtension(tr,s);let n=e.extensions[tr];n.extras&&s.setExtras(n.extras),n.emissiveStrength!==void 0&&s.setEmissiveStrength(n.emissiveStrength)}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(tr);if(s){let n=t.materialIndexMap.get(r),a=e.json.materials[n],i=t.createPropertyDef(s);a.extensions=a.extensions||{},a.extensions[tr]=i,i.emissiveStrength=s.getEmissiveStrength()}}),this}},Ex=class extends ie{static EXTENSION_NAME=rr;init(){this.extensionName=rr,this.propertyType="IOR",this.parentTypes=[z.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{ior:1.5})}getIOR(){return this.get("ior")}setIOR(t){return this.set("ior",t)}},Tx=class extends Me{static EXTENSION_NAME=rr;extensionName=rr;prereadTypes=[z.MESH];prewriteTypes=[z.MESH];createIOR(){return new Ex(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){return(t.jsonDoc.json.materials||[]).forEach((e,r)=>{if(e.extensions&&e.extensions.KHR_materials_ior){let s=this.createIOR();t.materials[r].setExtension(rr,s);let n=e.extensions[rr];n.extras&&s.setExtras(n.extras),n.ior!==void 0&&s.setIOR(n.ior)}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(rr);if(s){let n=t.materialIndexMap.get(r),a=e.json.materials[n],i=t.createPropertyDef(s);a.extensions=a.extensions||{},a.extensions[rr]=i,i.ior=s.getIOR()}}),this}},{R:Ax,G:Ix}=vt,_x=class extends ie{static EXTENSION_NAME=sr;init(){this.extensionName=sr,this.propertyType="Iridescence",this.parentTypes=[z.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{iridescenceFactor:0,iridescenceTexture:null,iridescenceTextureInfo:new Ae(this.graph,"iridescenceTextureInfo"),iridescenceIOR:1.3,iridescenceThicknessMinimum:100,iridescenceThicknessMaximum:400,iridescenceThicknessTexture:null,iridescenceThicknessTextureInfo:new Ae(this.graph,"iridescenceThicknessTextureInfo")})}getIridescenceFactor(){return this.get("iridescenceFactor")}setIridescenceFactor(t){return this.set("iridescenceFactor",t)}getIridescenceTexture(){return this.getRef("iridescenceTexture")}getIridescenceTextureInfo(){return this.getRef("iridescenceTexture")?this.getRef("iridescenceTextureInfo"):null}setIridescenceTexture(t){return this.setRef("iridescenceTexture",t,{channels:Ax})}getIridescenceIOR(){return this.get("iridescenceIOR")}setIridescenceIOR(t){return this.set("iridescenceIOR",t)}getIridescenceThicknessMinimum(){return this.get("iridescenceThicknessMinimum")}setIridescenceThicknessMinimum(t){return this.set("iridescenceThicknessMinimum",t)}getIridescenceThicknessMaximum(){return this.get("iridescenceThicknessMaximum")}setIridescenceThicknessMaximum(t){return this.set("iridescenceThicknessMaximum",t)}getIridescenceThicknessTexture(){return this.getRef("iridescenceThicknessTexture")}getIridescenceThicknessTextureInfo(){return this.getRef("iridescenceThicknessTexture")?this.getRef("iridescenceThicknessTextureInfo"):null}setIridescenceThicknessTexture(t){return this.setRef("iridescenceThicknessTexture",t,{channels:Ix})}},Rx=class extends Me{static EXTENSION_NAME=sr;extensionName=sr;prereadTypes=[z.MESH];prewriteTypes=[z.MESH];createIridescence(){return new _x(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,r=e.json.materials||[],s=e.json.textures||[];return r.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_iridescence){let i=this.createIridescence();t.materials[a].setExtension(sr,i);let o=n.extensions[sr];if(o.extras&&i.setExtras(o.extras),o.iridescenceFactor!==void 0&&i.setIridescenceFactor(o.iridescenceFactor),o.iridescenceIor!==void 0&&i.setIridescenceIOR(o.iridescenceIor),o.iridescenceThicknessMinimum!==void 0&&i.setIridescenceThicknessMinimum(o.iridescenceThicknessMinimum),o.iridescenceThicknessMaximum!==void 0&&i.setIridescenceThicknessMaximum(o.iridescenceThicknessMaximum),o.iridescenceTexture!==void 0){let c=o.iridescenceTexture,l=t.textures[s[c.index].source];i.setIridescenceTexture(l),t.setTextureInfo(i.getIridescenceTextureInfo(),c)}if(o.iridescenceThicknessTexture!==void 0){let c=o.iridescenceThicknessTexture,l=t.textures[s[c.index].source];i.setIridescenceThicknessTexture(l),t.setTextureInfo(i.getIridescenceThicknessTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(sr);if(s){let n=t.materialIndexMap.get(r),a=e.json.materials[n],i=t.createPropertyDef(s);if(a.extensions=a.extensions||{},a.extensions[sr]=i,s.getIridescenceFactor()>0&&(i.iridescenceFactor=s.getIridescenceFactor()),s.getIridescenceIOR()!==1.3&&(i.iridescenceIor=s.getIridescenceIOR()),s.getIridescenceThicknessMinimum()!==100&&(i.iridescenceThicknessMinimum=s.getIridescenceThicknessMinimum()),s.getIridescenceThicknessMaximum()!==400&&(i.iridescenceThicknessMaximum=s.getIridescenceThicknessMaximum()),s.getIridescenceTexture()){let o=s.getIridescenceTexture(),c=s.getIridescenceTextureInfo();i.iridescenceTexture=t.createTextureInfoDef(o,c)}if(s.getIridescenceThicknessTexture()){let o=s.getIridescenceThicknessTexture(),c=s.getIridescenceThicknessTextureInfo();i.iridescenceThicknessTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:wu,G:Mu,B:ku,A:Su}=vt,Bx=class extends ie{static EXTENSION_NAME=nr;init(){this.extensionName=nr,this.propertyType="PBRSpecularGlossiness",this.parentTypes=[z.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{diffuseFactor:[1,1,1,1],diffuseTexture:null,diffuseTextureInfo:new Ae(this.graph,"diffuseTextureInfo"),specularFactor:[1,1,1],glossinessFactor:1,specularGlossinessTexture:null,specularGlossinessTextureInfo:new Ae(this.graph,"specularGlossinessTextureInfo")})}getDiffuseFactor(){return this.get("diffuseFactor")}setDiffuseFactor(t){return this.set("diffuseFactor",t)}getDiffuseTexture(){return this.getRef("diffuseTexture")}getDiffuseTextureInfo(){return this.getRef("diffuseTexture")?this.getRef("diffuseTextureInfo"):null}setDiffuseTexture(t){return this.setRef("diffuseTexture",t,{channels:wu|Mu|ku|Su,isColor:!0})}getSpecularFactor(){return this.get("specularFactor")}setSpecularFactor(t){return this.set("specularFactor",t)}getGlossinessFactor(){return this.get("glossinessFactor")}setGlossinessFactor(t){return this.set("glossinessFactor",t)}getSpecularGlossinessTexture(){return this.getRef("specularGlossinessTexture")}getSpecularGlossinessTextureInfo(){return this.getRef("specularGlossinessTexture")?this.getRef("specularGlossinessTextureInfo"):null}setSpecularGlossinessTexture(t){return this.setRef("specularGlossinessTexture",t,{channels:wu|Mu|ku|Su})}},Nx=class extends Me{static EXTENSION_NAME=nr;extensionName=nr;prereadTypes=[z.MESH];prewriteTypes=[z.MESH];createPBRSpecularGlossiness(){return new Bx(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,r=e.json.materials||[],s=e.json.textures||[];return r.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_pbrSpecularGlossiness){let i=this.createPBRSpecularGlossiness();t.materials[a].setExtension(nr,i);let o=n.extensions[nr];if(o.extras&&i.setExtras(o.extras),o.diffuseFactor!==void 0&&i.setDiffuseFactor(o.diffuseFactor),o.specularFactor!==void 0&&i.setSpecularFactor(o.specularFactor),o.glossinessFactor!==void 0&&i.setGlossinessFactor(o.glossinessFactor),o.diffuseTexture!==void 0){let c=o.diffuseTexture,l=t.textures[s[c.index].source];i.setDiffuseTexture(l),t.setTextureInfo(i.getDiffuseTextureInfo(),c)}if(o.specularGlossinessTexture!==void 0){let c=o.specularGlossinessTexture,l=t.textures[s[c.index].source];i.setSpecularGlossinessTexture(l),t.setTextureInfo(i.getSpecularGlossinessTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(nr);if(s){let n=t.materialIndexMap.get(r),a=e.json.materials[n],i=t.createPropertyDef(s);if(a.extensions=a.extensions||{},a.extensions[nr]=i,i.diffuseFactor=s.getDiffuseFactor(),i.specularFactor=s.getSpecularFactor(),i.glossinessFactor=s.getGlossinessFactor(),s.getDiffuseTexture()){let o=s.getDiffuseTexture(),c=s.getDiffuseTextureInfo();i.diffuseTexture=t.createTextureInfoDef(o,c)}if(s.getSpecularGlossinessTexture()){let o=s.getSpecularGlossinessTexture(),c=s.getSpecularGlossinessTextureInfo();i.specularGlossinessTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:Cx,G:Ox,B:Px,A:Fx}=vt,Lx=class extends ie{static EXTENSION_NAME=ar;init(){this.extensionName=ar,this.propertyType="Sheen",this.parentTypes=[z.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{sheenColorFactor:[0,0,0],sheenColorTexture:null,sheenColorTextureInfo:new Ae(this.graph,"sheenColorTextureInfo"),sheenRoughnessFactor:0,sheenRoughnessTexture:null,sheenRoughnessTextureInfo:new Ae(this.graph,"sheenRoughnessTextureInfo")})}getSheenColorFactor(){return this.get("sheenColorFactor")}setSheenColorFactor(t){return this.set("sheenColorFactor",t)}getSheenColorTexture(){return this.getRef("sheenColorTexture")}getSheenColorTextureInfo(){return this.getRef("sheenColorTexture")?this.getRef("sheenColorTextureInfo"):null}setSheenColorTexture(t){return this.setRef("sheenColorTexture",t,{channels:Cx|Ox|Px,isColor:!0})}getSheenRoughnessFactor(){return this.get("sheenRoughnessFactor")}setSheenRoughnessFactor(t){return this.set("sheenRoughnessFactor",t)}getSheenRoughnessTexture(){return this.getRef("sheenRoughnessTexture")}getSheenRoughnessTextureInfo(){return this.getRef("sheenRoughnessTexture")?this.getRef("sheenRoughnessTextureInfo"):null}setSheenRoughnessTexture(t){return this.setRef("sheenRoughnessTexture",t,{channels:Fx})}},jx=class extends Me{static EXTENSION_NAME=ar;extensionName=ar;prereadTypes=[z.MESH];prewriteTypes=[z.MESH];createSheen(){return new Lx(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,r=e.json.materials||[],s=e.json.textures||[];return r.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_sheen){let i=this.createSheen();t.materials[a].setExtension(ar,i);let o=n.extensions[ar];if(o.extras&&i.setExtras(o.extras),o.sheenColorFactor!==void 0&&i.setSheenColorFactor(o.sheenColorFactor),o.sheenRoughnessFactor!==void 0&&i.setSheenRoughnessFactor(o.sheenRoughnessFactor),o.sheenColorTexture!==void 0){let c=o.sheenColorTexture,l=t.textures[s[c.index].source];i.setSheenColorTexture(l),t.setTextureInfo(i.getSheenColorTextureInfo(),c)}if(o.sheenRoughnessTexture!==void 0){let c=o.sheenRoughnessTexture,l=t.textures[s[c.index].source];i.setSheenRoughnessTexture(l),t.setTextureInfo(i.getSheenRoughnessTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(ar);if(s){let n=t.materialIndexMap.get(r),a=e.json.materials[n],i=t.createPropertyDef(s);if(a.extensions=a.extensions||{},a.extensions[ar]=i,i.sheenColorFactor=s.getSheenColorFactor(),i.sheenRoughnessFactor=s.getSheenRoughnessFactor(),s.getSheenColorTexture()){let o=s.getSheenColorTexture(),c=s.getSheenColorTextureInfo();i.sheenColorTexture=t.createTextureInfoDef(o,c)}if(s.getSheenRoughnessTexture()){let o=s.getSheenRoughnessTexture(),c=s.getSheenRoughnessTextureInfo();i.sheenRoughnessTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:Dx,G:Ux,B:zx,A:Gx}=vt,Kx=class extends ie{static EXTENSION_NAME=ir;init(){this.extensionName=ir,this.propertyType="Specular",this.parentTypes=[z.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{specularFactor:1,specularTexture:null,specularTextureInfo:new Ae(this.graph,"specularTextureInfo"),specularColorFactor:[1,1,1],specularColorTexture:null,specularColorTextureInfo:new Ae(this.graph,"specularColorTextureInfo")})}getSpecularFactor(){return this.get("specularFactor")}setSpecularFactor(t){return this.set("specularFactor",t)}getSpecularColorFactor(){return this.get("specularColorFactor")}setSpecularColorFactor(t){return this.set("specularColorFactor",t)}getSpecularTexture(){return this.getRef("specularTexture")}getSpecularTextureInfo(){return this.getRef("specularTexture")?this.getRef("specularTextureInfo"):null}setSpecularTexture(t){return this.setRef("specularTexture",t,{channels:Gx})}getSpecularColorTexture(){return this.getRef("specularColorTexture")}getSpecularColorTextureInfo(){return this.getRef("specularColorTexture")?this.getRef("specularColorTextureInfo"):null}setSpecularColorTexture(t){return this.setRef("specularColorTexture",t,{channels:Dx|Ux|zx,isColor:!0})}},Vx=class extends Me{static EXTENSION_NAME=ir;extensionName=ir;prereadTypes=[z.MESH];prewriteTypes=[z.MESH];createSpecular(){return new Kx(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,r=e.json.materials||[],s=e.json.textures||[];return r.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_specular){let i=this.createSpecular();t.materials[a].setExtension(ir,i);let o=n.extensions[ir];if(o.extras&&i.setExtras(o.extras),o.specularFactor!==void 0&&i.setSpecularFactor(o.specularFactor),o.specularColorFactor!==void 0&&i.setSpecularColorFactor(o.specularColorFactor),o.specularTexture!==void 0){let c=o.specularTexture,l=t.textures[s[c.index].source];i.setSpecularTexture(l),t.setTextureInfo(i.getSpecularTextureInfo(),c)}if(o.specularColorTexture!==void 0){let c=o.specularColorTexture,l=t.textures[s[c.index].source];i.setSpecularColorTexture(l),t.setTextureInfo(i.getSpecularColorTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(ir);if(s){let n=t.materialIndexMap.get(r),a=e.json.materials[n],i=t.createPropertyDef(s);if(a.extensions=a.extensions||{},a.extensions[ir]=i,s.getSpecularFactor()!==1&&(i.specularFactor=s.getSpecularFactor()),_e.eq(s.getSpecularColorFactor(),[1,1,1])||(i.specularColorFactor=s.getSpecularColorFactor()),s.getSpecularTexture()){let o=s.getSpecularTexture(),c=s.getSpecularTextureInfo();i.specularTexture=t.createTextureInfoDef(o,c)}if(s.getSpecularColorTexture()){let o=s.getSpecularColorTexture(),c=s.getSpecularColorTextureInfo();i.specularColorTexture=t.createTextureInfoDef(o,c)}}}),this}},{R:Hx}=vt,qx=class extends ie{static EXTENSION_NAME=or;init(){this.extensionName=or,this.propertyType="Transmission",this.parentTypes=[z.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{transmissionFactor:0,transmissionTexture:null,transmissionTextureInfo:new Ae(this.graph,"transmissionTextureInfo")})}getTransmissionFactor(){return this.get("transmissionFactor")}setTransmissionFactor(t){return this.set("transmissionFactor",t)}getTransmissionTexture(){return this.getRef("transmissionTexture")}getTransmissionTextureInfo(){return this.getRef("transmissionTexture")?this.getRef("transmissionTextureInfo"):null}setTransmissionTexture(t){return this.setRef("transmissionTexture",t,{channels:Hx})}},Wx=class extends Me{static EXTENSION_NAME=or;extensionName=or;prereadTypes=[z.MESH];prewriteTypes=[z.MESH];createTransmission(){return new qx(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,r=e.json.materials||[],s=e.json.textures||[];return r.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_transmission){let i=this.createTransmission();t.materials[a].setExtension(or,i);let o=n.extensions[or];if(o.extras&&i.setExtras(o.extras),o.transmissionFactor!==void 0&&i.setTransmissionFactor(o.transmissionFactor),o.transmissionTexture!==void 0){let c=o.transmissionTexture,l=t.textures[s[c.index].source];i.setTransmissionTexture(l),t.setTextureInfo(i.getTransmissionTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(or);if(s){let n=t.materialIndexMap.get(r),a=e.json.materials[n],i=t.createPropertyDef(s);if(a.extensions=a.extensions||{},a.extensions[or]=i,i.transmissionFactor=s.getTransmissionFactor(),s.getTransmissionTexture()){let o=s.getTransmissionTexture(),c=s.getTransmissionTextureInfo();i.transmissionTexture=t.createTextureInfoDef(o,c)}}}),this}},Xx=class extends ie{static EXTENSION_NAME=Kr;init(){this.extensionName=Kr,this.propertyType="Unlit",this.parentTypes=[z.MATERIAL]}},$x=class extends Me{static EXTENSION_NAME=Kr;extensionName=Kr;prereadTypes=[z.MESH];prewriteTypes=[z.MESH];createUnlit(){return new Xx(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){return(t.jsonDoc.json.materials||[]).forEach((e,r)=>{e.extensions&&e.extensions.KHR_materials_unlit&&t.materials[r].setExtension(Kr,this.createUnlit())}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{if(r.getExtension("KHR_materials_unlit")){let s=t.materialIndexMap.get(r),n=e.json.materials[s];n.extensions=n.extensions||{},n.extensions[Kr]={}}}),this}},Yx=class extends ie{static EXTENSION_NAME=ct;init(){this.extensionName=ct,this.propertyType="Mapping",this.parentTypes=["MappingList"]}getDefaults(){return Object.assign(super.getDefaults(),{material:null,variants:new Se})}getMaterial(){return this.getRef("material")}setMaterial(t){return this.setRef("material",t)}addVariant(t){return this.addRef("variants",t)}removeVariant(t){return this.removeRef("variants",t)}listVariants(){return this.listRefs("variants")}},Jx=class extends ie{static EXTENSION_NAME=ct;init(){this.extensionName=ct,this.propertyType="MappingList",this.parentTypes=[z.PRIMITIVE]}getDefaults(){return Object.assign(super.getDefaults(),{mappings:new Se})}addMapping(t){return this.addRef("mappings",t)}removeMapping(t){return this.removeRef("mappings",t)}listMappings(){return this.listRefs("mappings")}},Eu=class extends ie{static EXTENSION_NAME=ct;init(){this.extensionName=ct,this.propertyType="Variant",this.parentTypes=["MappingList"]}},Qx=class extends Me{extensionName=ct;static EXTENSION_NAME=ct;createMappingList(){return new Jx(this.document.getGraph())}createVariant(t=""){return new Eu(this.document.getGraph(),t)}createMapping(){return new Yx(this.document.getGraph())}listVariants(){return Array.from(this.properties).filter(t=>t instanceof Eu)}read(t){let e=t.jsonDoc;if(!e.json.extensions||!e.json.extensions.KHR_materials_variants)return this;let r=(e.json.extensions.KHR_materials_variants.variants||[]).map(s=>this.createVariant().setName(s.name||""));return(e.json.meshes||[]).forEach((s,n)=>{let a=t.meshes[n];(s.primitives||[]).forEach((i,o)=>{if(!i.extensions||!i.extensions.KHR_materials_variants)return;let c=this.createMappingList(),l=i.extensions[ct];for(let d of l.mappings){let u=this.createMapping();d.material!==void 0&&u.setMaterial(t.materials[d.material]);for(let b of d.variants||[])u.addVariant(r[b]);c.addMapping(u)}a.listPrimitives()[o].setExtension(ct,c)})}),this}write(t){let e=t.jsonDoc,r=this.listVariants();if(!r.length)return this;let s=[],n=new Map;for(let a of r)n.set(a,s.length),s.push(t.createPropertyDef(a));for(let a of this.document.getRoot().listMeshes()){let i=t.meshIndexMap.get(a);a.listPrimitives().forEach((o,c)=>{let l=o.getExtension(ct);if(!l)return;let d=t.jsonDoc.json.meshes[i].primitives[c],u=l.listMappings().map(b=>{let g=t.createPropertyDef(b),p=b.getMaterial();return p&&(g.material=t.materialIndexMap.get(p)),g.variants=b.listVariants().map(f=>n.get(f)),g});d.extensions=d.extensions||{},d.extensions[ct]={mappings:u}})}return e.json.extensions=e.json.extensions||{},e.json.extensions[ct]={variants:s},this}},{G:Zx}=vt,ew=class extends ie{static EXTENSION_NAME=cr;init(){this.extensionName=cr,this.propertyType="Volume",this.parentTypes=[z.MATERIAL]}getDefaults(){return Object.assign(super.getDefaults(),{thicknessFactor:0,thicknessTexture:null,thicknessTextureInfo:new Ae(this.graph,"thicknessTexture"),attenuationDistance:1/0,attenuationColor:[1,1,1]})}getThicknessFactor(){return this.get("thicknessFactor")}setThicknessFactor(t){return this.set("thicknessFactor",t)}getThicknessTexture(){return this.getRef("thicknessTexture")}getThicknessTextureInfo(){return this.getRef("thicknessTexture")?this.getRef("thicknessTextureInfo"):null}setThicknessTexture(t){return this.setRef("thicknessTexture",t,{channels:Zx})}getAttenuationDistance(){return this.get("attenuationDistance")}setAttenuationDistance(t){return this.set("attenuationDistance",t)}getAttenuationColor(){return this.get("attenuationColor")}setAttenuationColor(t){return this.set("attenuationColor",t)}},tw=class extends Me{static EXTENSION_NAME=cr;extensionName=cr;prereadTypes=[z.MESH];prewriteTypes=[z.MESH];createVolume(){return new ew(this.document.getGraph())}read(t){return this}write(t){return this}preread(t){let e=t.jsonDoc,r=e.json.materials||[],s=e.json.textures||[];return r.forEach((n,a)=>{if(n.extensions&&n.extensions.KHR_materials_volume){let i=this.createVolume();t.materials[a].setExtension(cr,i);let o=n.extensions[cr];if(o.extras&&i.setExtras(o.extras),o.thicknessFactor!==void 0&&i.setThicknessFactor(o.thicknessFactor),o.attenuationDistance!==void 0&&i.setAttenuationDistance(o.attenuationDistance),o.attenuationColor!==void 0&&i.setAttenuationColor(o.attenuationColor),o.thicknessTexture!==void 0){let c=o.thicknessTexture,l=t.textures[s[c.index].source];i.setThicknessTexture(l),t.setTextureInfo(i.getThicknessTextureInfo(),c)}}}),this}prewrite(t){let e=t.jsonDoc;return this.document.getRoot().listMaterials().forEach(r=>{let s=r.getExtension(cr);if(s){let n=t.materialIndexMap.get(r),a=e.json.materials[n],i=t.createPropertyDef(s);if(a.extensions=a.extensions||{},a.extensions[cr]=i,s.getThicknessFactor()>0&&(i.thicknessFactor=s.getThicknessFactor()),Number.isFinite(s.getAttenuationDistance())&&(i.attenuationDistance=s.getAttenuationDistance()),_e.eq(s.getAttenuationColor(),[1,1,1])||(i.attenuationColor=s.getAttenuationColor()),s.getThicknessTexture()){let o=s.getThicknessTexture(),c=s.getThicknessTextureInfo();i.thicknessTexture=t.createTextureInfoDef(o,c)}}}),this}},rw=class extends Me{extensionName=cu;static EXTENSION_NAME=cu;read(t){return this}write(t){return this}},Ro=class extends Me{extensionName=lu;static EXTENSION_NAME=lu;read(t){return this}write(t){return this}},sw=class extends ie{static EXTENSION_NAME=lr;init(){this.extensionName=lr,this.propertyType="Visibility",this.parentTypes=[z.NODE]}getDefaults(){return Object.assign(super.getDefaults(),{visible:!0})}getVisible(){return this.get("visible")}setVisible(t){return this.set("visible",t)}},nw=class extends Me{static EXTENSION_NAME=lr;extensionName=lr;createVisibility(){return new sw(this.document.getGraph())}read(t){return(t.jsonDoc.json.nodes||[]).forEach((e,r)=>{if(e.extensions&&e.extensions.KHR_node_visibility){let s=this.createVisibility();t.nodes[r].setExtension(lr,s);let n=e.extensions[lr];n.visible!==void 0&&s.setVisible(n.visible)}}),this}write(t){let e=t.jsonDoc;for(let r of this.document.getRoot().listNodes()){let s=r.getExtension(lr);if(!s)continue;let n=t.nodeIndexMap.get(r),a=e.json.nodes[n];a.extensions=a.extensions||{},a.extensions[lr]={visible:s.getVisible()}}return this}};function aw(t){return t.vkFormat>0&&t.vkFormat<=123}function Tu(t){let e=t.vkFormat===1000066e3&&t.dataFormatDescriptor[0].colorModel===167;return t.vkFormat===0||e}var iw=class{match(t){return t[0]===171&&t[1]===75&&t[2]===84&&t[3]===88&&t[4]===32&&t[5]===50&&t[6]===48&&t[7]===187&&t[8]===13&&t[9]===10&&t[10]===26&&t[11]===10}getSize(t){let e=Yn(t);return[e.pixelWidth,e.pixelHeight]}getChannels(t){let e=Yn(t),r=e.dataFormatDescriptor[0];if(aw(e))return r.samples.length;if(Tu(e))switch(r.colorModel){case 163:return r.samples.length===2&&(r.samples[1].channelType&15)===15?4:3;case 166:return(r.samples[0].channelType&15)===3?4:3;default:throw new Error(`Unexpected KTX2 colorModel, "${r.colorModel}".`)}throw new Error(`Unexpected KTX2 vkFormat, "${e.vkFormat}".`)}getVRAMByteLength(t){let e=Yn(t),r=0;if(Tu(e)){let s=this.getChannels(t)>3;for(let n=0;n<e.levels.length;n++){let a=e.levels[n];if(a.uncompressedByteLength)r+=a.uncompressedByteLength;else{let i=Math.max(1,Math.floor(e.pixelWidth/Math.pow(2,n))),o=Math.max(1,Math.floor(e.pixelHeight/Math.pow(2,n))),c=s?16:8;r+=i/4*(o/4)*c}}}else for(let s of e.levels)e.supercompressionScheme===0?r+=s.levelData.byteLength:r+=s.uncompressedByteLength;return r}},ow=class extends Me{static EXTENSION_NAME=Zn;extensionName=Zn;prereadTypes=[z.TEXTURE];static register(){Tt.registerFormat("image/ktx2",new iw)}preread(t){return t.jsonDoc.json.textures&&t.jsonDoc.json.textures.forEach(e=>{e.extensions&&e.extensions.KHR_texture_basisu&&(e.source=e.extensions[Zn].source)}),this}read(t){return this}write(t){let e=t.jsonDoc;return this.document.getRoot().listTextures().forEach(r=>{if(r.getMimeType()==="image/ktx2"){let s=t.imageIndexMap.get(r);e.json.textures.forEach(n=>{n.source===s&&(n.extensions=n.extensions||{},n.extensions[Zn]={source:n.source},delete n.source)})}}),this}},cw=class extends ie{static EXTENSION_NAME=dr;init(){this.extensionName=dr,this.propertyType="Transform",this.parentTypes=[z.TEXTURE_INFO]}getDefaults(){return Object.assign(super.getDefaults(),{offset:[0,0],rotation:0,scale:[1,1],texCoord:null})}getOffset(){return this.get("offset")}setOffset(t){return this.set("offset",t)}getRotation(){return this.get("rotation")}setRotation(t){return this.set("rotation",t)}getScale(){return this.get("scale")}setScale(t){return this.set("scale",t)}getTexCoord(){return this.get("texCoord")}setTexCoord(t){return this.set("texCoord",t)}},lw=class extends Me{extensionName=dr;static EXTENSION_NAME=dr;createTransform(){return new cw(this.document.getGraph())}read(t){for(let[e,r]of Array.from(t.textureInfos.entries())){if(!r.extensions||!r.extensions.KHR_texture_transform)continue;let s=this.createTransform(),n=r.extensions[dr];n.offset!==void 0&&s.setOffset(n.offset),n.rotation!==void 0&&s.setRotation(n.rotation),n.scale!==void 0&&s.setScale(n.scale),n.texCoord!==void 0&&s.setTexCoord(n.texCoord),e.setExtension(dr,s)}return this}write(t){let e=Array.from(t.textureInfoDefMap.entries());for(let[r,s]of e){let n=r.getExtension(dr);if(!n)continue;s.extensions=s.extensions||{};let a={},i=_e.eq;i(n.getOffset(),[0,0])||(a.offset=n.getOffset()),n.getRotation()!==0&&(a.rotation=n.getRotation()),i(n.getScale(),[1,1])||(a.scale=n.getScale()),n.getTexCoord()!=null&&(a.texCoord=n.getTexCoord()),s.extensions[dr]=a}return this}},dw=[z.ROOT,z.SCENE,z.NODE,z.MESH,z.MATERIAL,z.TEXTURE,z.ANIMATION],uw=class extends ie{static EXTENSION_NAME=xt;init(){this.extensionName=xt,this.propertyType="Packet",this.parentTypes=dw}getDefaults(){return Object.assign(super.getDefaults(),{context:{},properties:{}})}getContext(){return this.get("context")}setContext(t){return this.set("context",{...t})}listProperties(){return Object.keys(this.get("properties"))}getProperty(t){let e=this.get("properties");return t in e?e[t]:null}setProperty(t,e){this._assertContext(t);let r={...this.get("properties")};return e?r[t]=e:delete r[t],this.set("properties",r)}toJSONLD(){return{"@context":So(this.get("context")),...So(this.get("properties"))}}fromJSONLD(t){t=So(t);let e=t["@context"];return e&&this.set("context",e),delete t["@context"],this.set("properties",t)}_assertContext(t){if(!(t.split(":")[0]in this.get("context")))throw new Error(`${xt}: Missing context for term, "${t}".`)}};function So(t){return JSON.parse(JSON.stringify(t))}var fw=class extends Me{extensionName=xt;static EXTENSION_NAME=xt;createPacket(){return new uw(this.document.getGraph())}listPackets(){return Array.from(this.properties)}read(t){let e=t.jsonDoc.json.extensions?.[xt];if(!e||!e.packets)return this;let r=t.jsonDoc.json,s=this.document.getRoot(),n=e.packets.map(o=>this.createPacket().fromJSONLD(o)),a=[[r.asset],r.scenes,r.nodes,r.meshes,r.materials,r.images,r.animations],i=[[s],s.listScenes(),s.listNodes(),s.listMeshes(),s.listMaterials(),s.listTextures(),s.listAnimations()];for(let o=0;o<a.length;o++){let c=a[o]||[];for(let l=0;l<c.length;l++){let d=c[l];if(d.extensions&&d.extensions.KHR_xmp_json_ld){let u=d.extensions[xt];i[o][l].setExtension(xt,n[u.packet])}}}return this}write(t){let{json:e}=t.jsonDoc,r=[];for(let s of this.properties){r.push(s.toJSONLD());for(let n of s.listParents()){let a;switch(n.propertyType){case z.ROOT:a=e.asset;break;case z.SCENE:a=e.scenes[t.sceneIndexMap.get(n)];break;case z.NODE:a=e.nodes[t.nodeIndexMap.get(n)];break;case z.MESH:a=e.meshes[t.meshIndexMap.get(n)];break;case z.MATERIAL:a=e.materials[t.materialIndexMap.get(n)];break;case z.TEXTURE:a=e.images[t.imageIndexMap.get(n)];break;case z.ANIMATION:a=e.animations[t.animationIndexMap.get(n)];break;default:a=null,this.document.getLogger().warn(`[${xt}]: Unsupported parent property, "${n.propertyType}"`);break}a&&(a.extensions=a.extensions||{},a.extensions[xt]={packet:r.length-1})}}return r.length>0&&(e.extensions=e.extensions||{},e.extensions[xt]={packets:r}),this}},hw=[Wv,Xv,nx,ix,ux,px,xx,Mx,Sx,Tx,Rx,Nx,Vx,jx,Wx,$x,Qx,tw,rw,Ro,nw,ow,lw,fw],yA=[qy,Io,_o,mv,Vv,qv,...hw];var LI=(function(){var t="b9H79Tebbbe9ok9Geueu9Geub9Gbb9Gruuuuuuueu9Gvuuuuueu9Gduueu9Gluuuueu9Gvuuuuub9Gouuuuuub9Gluuuub9Giuuueui8AYdilveoveovrrwrrDDoDrbqqbelve9Weiiviebeoweuec;G:Qdkr:nlAo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8F9TW79O9V9Wt9FW9U9J9V9KW9wWVtW949c919M9MWV9mW4W2be8A9TW79O9V9Wt9FW9U9J9V9KW9wWVtW949c919M9MWVbd8F9TW79O9V9Wt9FW9U9J9V9KW9wWVtW949c919M9MWV9c9V919U9KbiE9TW79O9V9Wt9FW9U9J9V9KW9wWVtW949wWV79P9V9UblY9TW79O9V9Wt9FW9U9J9V9KW69U9KW949c919M9MWVbv8E9TW79O9V9Wt9FW9U9J9V9KW69U9KW949c919M9MWV9c9V919U9Kbo8A9TW79O9V9Wt9FW9U9J9V9KW69U9KW949wWV79P9V9UbrE9TW79O9V9Wt9FW9U9J9V9KW69U9KW949tWG91W9U9JWbwa9TW79O9V9Wt9FW9U9J9V9KW69U9KW949tWG91W9U9JW9c9V919U9KbDL9TW79O9V9Wt9FW9U9J9V9KWS9P2tWV9p9JtbqK9TW79O9V9Wt9FW9U9J9V9KWS9P2tWV9r919HtbkL9TW79O9V9Wt9FW9U9J9V9KWS9P2tWVT949WbxE9TW79O9V9Wt9F9V9Wt9P9T9P96W9wWVtW94J9H9J9OWbsa9TW79O9V9Wt9F9V9Wt9P9T9P96W9wWVtW94J9H9J9OW9ttV9P9Wbza9TW79O9V9Wt9F9V9Wt9P9T9P96W9wWVtW94SWt9J9O9sW9T9H9WbHK9TW79O9V9Wt9F79W9Ht9P9H29t9VVt9sW9T9H9WbOl79IV9RbCDwebcekdKLqN9OYdbk:Bhdhud9:8Jjjjjbc;qw9Rgr8KjjjjbcbhwdnaeTmbabcbyd;C:kjjbaoaocb9iEgDc:GeV86bbarc;adfcbcjdz:wjjjb8AdnaiTmbarc;adfadalz:vjjjb8Akarc;abfalfcbcbcjdal9RalcFe0Ez:wjjjb8Aarc;abfarc;adfalz:vjjjb8AarcUf9cb83ibarc8Wf9cb83ibarcyf9cb83ibarcaf9cb83ibarcKf9cb83ibarczf9cb83ibar9cb83iwar9cb83ibcj;abal9Uc;WFbGcjdalca0Ehqdnaicd6mbavcd9imbaDTmbadcefhkaqci2gxal2hmarc;alfclfhParc;qlfceVhsarc;qofclVhzarc;qofcKfhHarc;qofczfhOcbhAincdhCcbhodnavci6mbaH9cb83ibaO9cb83ibar9cb83i;yoar9cb83i;qoadaAfgoybbhXcbhQincbhwcbhLdninaoalfhKaoybbgYaX7aLVhLawcP0meaKhoaYhXawcefgwaQfai6mbkkcbhXarc;qofhwincwh8AcwhEdnaLaX93gocFeGg3cs0mbclhEa3ci0mba3cb9hcethEkdnaocw4cFeGg3cs0mbclh8Aa3ci0mba3cb9hceth8Aka8AaEfh3awydbh5cwh8AcwhEdnaocz4cFeGg8Ecs0mbclhEa8Eci0mba8Ecb9hcethEka3a5fh3dnaocFFFFb0mbclh8AaocFFF8F0mbaocFFFr0ceth8Akawa3aEfa8AfBdbawclfhwaXcefgXcw9hmbkaKhoaYhXaQczfgQai6mbkcbhocehwazhLinawaoaLydbarc;qofaocdtfydb6EhoaLclfhLawcefgwcw9hmbkcihCkcbh3arc;qlfcbcjdz:wjjjb8Aarc;alfcwfcbBdbar9cb83i;alaoclth8Fadhaaqhhakh5inarc;qlfadcba3cufgoaoa30Eal2falz:vjjjb8Aaiahaiah6Ehgdnaqaia39Ra3aqfai6EgYcsfc9WGgoaY9nmbarc;qofaYfcbaoaY9Rz:wjjjb8Akada3al2fh8Jcbh8Kina8Ka8FVcl4hQarc;alfa8Kcdtfh8LaAh8Mcbh8Nina8NaAfhwdndndndndndna8KPldebidkasa8Mc98GgLfhoa5aLfh8Aarc;qlfawc98GgLfRbbhXcwhwinaoRbbawtaXVhXaocefhoawcwfgwca9hmbkaYTmla8Ncith8Ea8JaLfhEcbhKinaERbbhLcwhoa8AhwinawRbbaotaLVhLawcefhwaocwfgoca9hmbkarc;qofaKfaLaX7aQ93a8E486bba8Aalfh8AaEalfhEaLhXaKcefgKaY9hmbxlkkaYTmia8Mc9:Ghoa8NcitcwGhEarc;qlfawceVfRbbcwtarc;qlfawc9:GfRbbVhLarc;qofhwaghXinawa5aofRbbcwtaaaofRbbVg8AaL9RgLcetaLcztcz91cs47cFFiGaE486bbaoalfhoawcefhwa8AhLa3aXcufgX9hmbxikkaYTmda8Jawfhoarc;qlfawfRbbhLarc;qofhwaghXinawaoRbbg8AaL9RgLcetaLcKtcK91cr4786bbawcefhwaoalfhoa8AhLa3aXcufgX9hmbxdkkaYTmeka8LydbhEcbhKarc;qofhoincdhLcbhwinaLaoawfRbbcb9hfhLawcefgwcz9hmbkclhXcbhwinaXaoawfRbbcd0fhXawcefgwcz9hmbkcwh8Acbhwina8AaoawfRbbcP0fh8Aawcefgwcz9hmbkaLaXaLaX6Egwa8Aawa8A6Egwczawcz6EaEfhEaoczfhoaKczfgKaY6mbka8LaEBdbka8Mcefh8Ma8Ncefg8Ncl9hmbka8Kcefg8KaC9hmbkaaamfhaahaxfhha5amfh5a3axfg3ai6mbkcbhocehwaPhLinawaoaLydbarc;alfaocdtfydb6EhoaLclfhLawcefgXhwaCaX9hmbkaraAcd4fa8FcdVaoaocdSE86bbaAclfgAal6mbkkabaefh8Kabcefhoalcd4gecbaDEhkadcefhOarc;abfceVhHcbhmdndninaiam9nmearc;qofcbcjdz:wjjjb8Aa8Kao9Rak6mdadamal2gwfhxcbh8JaOawfhzaocbakz:wjjjbghakfh5aqaiam9Ramaqfai6Egscsfgocl4cifcd4hCaoc9WGg8LThPindndndndndndndndndndnaDTmbara8Jcd4fRbbgLciGPlbedlbkasTmdaxa8Jfhoarc;abfa8JfRbbhLarc;qofhwashXinawaoRbbg8AaL9RgLcetaLcKtcK91cr4786bbawcefhwaoalfhoa8AhLaXcufgXmbxikkasTmia8JcitcwGhEarc;abfa8JceVfRbbcwtarc;abfa8Jc9:GgofRbbVhLaxaofhoarc;qofhwashXinawao8Vbbg8AaL9RgLcetaLcztcz91cs47cFFiGaE486bbawcefhwaoalfhoa8AhLaXcufgXmbxdkkaHa8Jc98GgEfhoazaEfh8Aarc;abfaEfRbbhXcwhwinaoRbbawtaXVhXaocefhoawcwfgwca9hmbkasTmbaLcl4hYa8JcitcKGh3axaEfhEcbhKinaERbbhLcwhoa8AhwinawRbbaotaLVhLawcefhwaocwfgoca9hmbkarc;qofaKfaLaX7aY93a3486bba8Aalfh8AaEalfhEaLhXaKcefgKas9hmbkkaDmbcbhoxlka8LTmbcbhodninarc;qofaofgwcwf8Pibaw8Pib:e9qTmeaoczfgoa8L9pmdxbkkdnavmbcehoxikcbhEaChKaChYinarc;qofaEfgocwf8Pibhyao8Pibh8PcdhLcbhwinaLaoawfRbbcb9hfhLawcefgwcz9hmbkclhXcbhwinaXaoawfRbbcd0fhXawcefgwcz9hmbkcwh8Acbhwina8AaoawfRbbcP0fh8Aawcefgwcz9hmbkaLaXaLaX6Egoa8Aaoa8A6Egoczaocz6EaYfhYaocucbaya8P:e9cb9sEgwaoaw6EaKfhKaEczfgEa8L9pmdxbkkaha8Jcd4fgoaoRbbcda8JcetcoGtV86bbxikdnaKas6mbaYas6mbaha8Jcd4fgoaoRbbcia8JcetcoGtV86bba8Ka59Ras6mra5arc;qofasz:vjjjbasfh5xikaKaY9phokaha8Jcd4fgwawRbbaoa8JcetcoGtV86bbka8Ka59RaC6mla5cbaCz:wjjjbgAaCfhYdndna8LmbaPhoxekdna8KaY9RcK9pmbaPhoxekaocdtc:q1jjbfcj1jjbaDEg5ydxggcetc;:FFFeGh8Fcuh3cuagtcu7cFeGhacbh8Marc;qofhLinarc;qofa8MfhQczhEdndndnagPDbeeeeeeedekcucbaQcwf8PibaQ8Pib:e9cb9sEhExekcbhoa8FhEinaEaaaLaofRbb9nfhEaocefgocz9hmbkkcih8Ecbh8Ainczhwdndndna5a8AcdtfydbgKPDbeeeeeeedekcucbaQcwf8PibaQ8Pib:e9cb9sEhwxekaKcetc;:FFFeGhwcuaKtcu7cFeGhXcbhoinawaXaLaofRbb9nfhwaocefgocz9hmbkkdndnawaE6mbaKa39hmeawaE9hmea5a8EcdtfydbcwSmeka8Ah8EawhEka8Acefg8Aci9hmbkaAa8Mco4fgoaoRbba8Ea8Mci4coGtV86bbdndndna5a8Ecdtfydbg3PDdbbbbbbbebkdncwa39Tg8ETmbcua3tcu7hwdndna3ceSmbcbh8NaLhQinaQhoa8Eh8AcbhXinaoRbbgEawcFeGgKaEaK6EaXa3tVhXaocefhoa8Acufg8AmbkaYaX86bbaQa8EfhQaYcefhYa8Na8Efg8Ncz6mbxdkkcbh8NaLhQinaQhoa8Eh8AcbhXinaoRbbgEawcFeGgKaEaK6EaXcetVhXaocefhoa8Acufg8AmbkaYaX:T9cFe:d9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:9ca188bbaQa8EfhQaYcefhYa8Na8Efg8Ncz6mbkkcbhoinaYaLaofRbbgX86bbaYaXawcFeG9pfhYaocefgocz9hmbxikkdna3ceSmbinaYcb86bbaYcefhYxbkkinaYcb86bbaYcefhYxbkkaYaQ8Pbb83bbaYcwfaQcwf8Pbb83bbaYczfhYka8Mczfg8Ma8L9pgomeaLczfhLa8KaY9RcK9pmbkkaoTmlaYh5aYTmlka8Jcefg8Jal9hmbkarc;abfaxascufal2falz:vjjjb8Aasamfhma5hoa5mbkcbhwxdkdna8Kao9RakalfgwcKcaaDEgLawaL0EgX9pmbcbhwxdkdnawaL9pmbaocbaXaw9Rgwz:wjjjbawfhokaoarc;adfalz:vjjjbalfhodnaDTmbaoaraez:vjjjbaefhokaoab9Rhwxekcbhwkarc;qwf8Kjjjjbawk5babaeadaialcdcbyd;C:kjjbz:bjjjbk9reduaecd4gdaefgicaaica0Eabcj;abae9Uc;WFbGcjdaeca0Egifcufai9Uae2aiadfaicl4cifcd4f2fcefkmbcbabBd;C:kjjbk:Ese5u8Jjjjjbc;ae9Rgl8Kjjjjbcbhvdnaici9UgocHfae0mbabcbyd;m:kjjbgrc;GeV86bbalc;abfcFecjez:wjjjb8AalcUfgw9cu83ibalc8WfgD9cu83ibalcyfgq9cu83ibalcafgk9cu83ibalcKfgx9cu83ibalczfgm9cu83ibal9cu83iwal9cu83ibabaefc9WfhPabcefgsaofhednaiTmbcmcsarcb9kgzEhHcbhOcbhAcbhCcbhXcbhQindnaeaP9nmbcbhvxikaQcufhvadaCcdtfgLydbhKaLcwfydbhYaLclfydbh8AcbhEdndndninalc;abfavcsGcitfgoydlh3dndndnaoydbgoaK9hmba3a8ASmekdnaoa8A9hmba3aY9hmbaEcefhExekaoaY9hmea3aK9hmeaEcdfhEkaEc870mdaXcufhvaLaEciGcx2goc;i1jjbfydbcdtfydbh3aLaoc;e1jjbfydbcdtfydbh8AaLaoc;a1jjbfydbcdtfydbhKcbhodnindnalavcsGcdtfydba39hmbaohYxdkcuhYavcufhvaocefgocz9hmbkkaOa3aOSgvaYce9iaYaH9oVgoGfhOdndndncbcsavEaYaoEgvcs9hmbarce9imba3a3aAa3cefaASgvEgAcefSmecmcsavEhvkasavaEcdtc;WeGV86bbavcs9hmea3aA9Rgvcetavc8F917hvinaeavcFb0crtavcFbGV86bbaecefheavcje6hoavcr4hvaoTmbka3hAxvkcPhvasaEcdtcPV86bba3hAkavTmiavaH9omicdhocehEaQhYxlkavcufhvaEclfgEc;ab9hmbkkdnaLceaYaOSceta8AaOSEcx2gvc;a1jjbfydbcdtfydbgKTaLavc;e1jjbfydbcdtfydbg8AceSGaLavc;i1jjbfydbcdtfydbg3cdSGaOcb9hGazGg5ce9hmbaw9cu83ibaD9cu83ibaq9cu83ibak9cu83ibax9cu83ibam9cu83ibal9cu83iwal9cu83ibcbhOkcbhEaXcufgvhodnindnalaocsGcdtfydba8A9hmbaEhYxdkcuhYaocufhoaEcefgEcz9hmbkkcbhodnindnalavcsGcdtfydba39hmbaohExdkcuhEavcufhvaocefgocz9hmbkkaOaKaOSg8EfhLdndnaYcm0mbaYcefhYxekcbcsa8AaLSgvEhYaLavfhLkdndnaEcm0mbaEcefhExekcbcsa3aLSgvEhEaLavfhLkc9:cua8EEh8FcbhvaEaYcltVgacFeGhodndndninavc:W1jjbfRbbaoSmeavcefgvcz9hmbxdkka5aKaO9havcm0VVmbasavc;WeV86bbxekasa8F86bbaeaa86bbaecefhekdna8EmbaKaA9Rgvcetavc8F917hvinaeavcFb0gocrtavcFbGV86bbavcr4hvaecefheaombkaKhAkdnaYcs9hmba8AaA9Rgvcetavc8F917hvinaeavcFb0gocrtavcFbGV86bbavcr4hvaecefheaombka8AhAkdnaEcs9hmba3aA9Rgvcetavc8F917hvinaeavcFb0gocrtavcFbGV86bbavcr4hvaecefheaombka3hAkalaXcdtfaKBdbaXcefcsGhvdndnaYPzbeeeeeeeeeeeeeebekalavcdtfa8ABdbaXcdfcsGhvkdndnaEPzbeeeeeeeeeeeeeebekalavcdtfa3BdbavcefcsGhvkcihoalc;abfaQcitfgEaKBdlaEa8ABdbaQcefcsGhYcdhEavhXaLhOxekcdhoalaXcdtfa3BdbcehEaXcefcsGhXaQhYkalc;abfaYcitfgva8ABdlava3Bdbalc;abfaQaEfcsGcitfgva3BdlavaKBdbascefhsaQaofcsGhQaCcifgCai6mbkkdnaeaP9nmbcbhvxekcbhvinaeavfavc:W1jjbfRbb86bbavcefgvcz9hmbkaeab9Ravfhvkalc;aef8KjjjjbavkZeeucbhddninadcefgdc8F0meceadtae6mbkkadcrfcFeGcr9Uci2cdfabci9U2cHfkmbcbabBd;m:kjjbk:Adewu8Jjjjjbcz9Rhlcbhvdnaicvfae0mbcbhvabcbRb;m:kjjbc;qeV86bbal9cb83iwabcefhoabaefc98fhrdnaiTmbcbhwcbhDindnaoar6mbcbskadaDcdtfydbgqalcwfawaqav9Rgvavc8F91gv7av9Rc507gwcdtfgkydb9Rgvc8E91c9:Gavcdt7awVhvinaoavcFb0gecrtavcFbGV86bbavcr4hvaocefhoaembkakaqBdbaqhvaDcefgDai9hmbkkdnaoar9nmbcbskaocbBbbaoab9RclfhvkavkBeeucbhddninadcefgdc8F0meceadtae6mbkkadcwfcFeGcr9Uab2cvfk:bvli99dui99ludnaeTmbcuadcetcuftcu7:Zhvdndncuaicuftcu7:ZgoJbbbZMgr:lJbbb9p9DTmbar:Ohwxekcjjjj94hwkcbhicbhDinalclfIdbgrJbbbbJbbjZalIdbgq:lar:lMalcwfIdbgk:lMgr:varJbbbb9BEgrNhxaqarNhrdndnakJbbbb9GTmbaxhqxekJbbjZar:l:tgqaq:maxJbbbb9GEhqJbbjZax:l:tgxax:marJbbbb9GEhrkdndnalcxfIdbgxJbbj:;axJbbj:;9GEgkJbbjZakJbbjZ9FEavNJbbbZJbbb:;axJbbbb9GEMgx:lJbbb9p9DTmbax:Ohmxekcjjjj94hmkdndnaqJbbj:;aqJbbj:;9GEgxJbbjZaxJbbjZ9FEaoNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:OhPxekcjjjj94hPkdndnarJbbj:;arJbbj:;9GEgqJbbjZaqJbbjZ9FEaoNJbbbZJbbb:;arJbbbb9GEMgr:lJbbb9p9DTmbar:Ohsxekcjjjj94hskdndnadcl9hmbabaifgzas86bbazcifam86bbazcdfaw86bbazcefaP86bbxekabaDfgzas87ebazcofam87ebazclfaw87ebazcdfaP87ebkalczfhlaiclfhiaDcwfhDaecufgembkkk;hlld99eud99eudnaeTmbdndncuaicuftcu7:ZgvJbbbZMgo:lJbbb9p9DTmbao:Ohixekcjjjj94hikaic;8FiGhrinabcofcicdalclfIdb:lalIdb:l9EgialcwfIdb:lalaicdtfIdb:l9EEgialcxfIdb:lalaicdtfIdb:l9EEgiarV87ebdndnJbbj:;JbbjZalaicdtfIdbJbbbb9DEgoalaicd7cdtfIdbJ;Zl:1ZNNgwJbbj:;awJbbj:;9GEgDJbbjZaDJbbjZ9FEavNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohqxekcjjjj94hqkabcdfaq87ebdndnalaicefciGcdtfIdbJ;Zl:1ZNaoNgwJbbj:;awJbbj:;9GEgDJbbjZaDJbbjZ9FEavNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohqxekcjjjj94hqkabaq87ebdndnaoalaicufciGcdtfIdbJ;Zl:1ZNNgoJbbj:;aoJbbj:;9GEgwJbbjZawJbbjZ9FEavNJbbbZJbbb:;aoJbbbb9GEMgo:lJbbb9p9DTmbao:Ohixekcjjjj94hikabclfai87ebabcwfhbalczfhlaecufgembkkk;3viDue99eu8Jjjjjbcjd9Rgo8Kjjjjbadcd4hrdndndndnavcd9hmbadcl6meaohwarhDinawc:CuBdbawclfhwaDcufgDmbkaeTmiadcl6mdarcdthqalhkcbhxinaohwakhDarhminawawydbgPcbaDIdbgs:8cL4cFeGc:cufasJbbbb9BEgzaPaz9kEBdbaDclfhDawclfhwamcufgmmbkakaqfhkaxcefgxaeSmixbkkaeTmdxekaeTmekarcdthkavce9hhqadcl6hdcbhxindndndnaqmbadmdc:CuhDalhwarhminaDcbawIdbgs:8cL4cFeGc:cufasJbbbb9BEgPaDaP9kEhDawclfhwamcufgmmbxdkkc:CuhDdndnavPleddbdkadmdaohwalhmarhPinawcbamIdbgs:8cL4cFeGgzc;:bazc;:b0Ec:cufasJbbbb9BEBdbamclfhmawclfhwaPcufgPmbxdkkadmecbhwarhminaoawfcbalawfIdbgs:8cL4cFeGgPc8AaPc8A0Ec:cufasJbbbb9BEBdbawclfhwamcufgmmbkkadmbcbhwarhPinaDhmdnavceSmbaoawfydbhmkdndnalawfIdbgscjjj;8iamai9RcefgmcLt9R::NJbbbZJbbb:;asJbbbb9GEMgs:lJbbb9p9DTmbas:Ohzxekcjjjj94hzkabawfazcFFFrGamcKtVBdbawclfhwaPcufgPmbkkabakfhbalakfhlaxcefgxae9hmbkkaocjdf8Kjjjjbk;YqdXui998Jjjjjbc:qd9Rgv8Kjjjjbavc:Sefcbc;Kbz:wjjjb8AcbhodnadTmbcbhoaiTmbdndnabaeSmbaehrxekavcuadcdtgwadcFFFFi0Ecbyd;u:kjjbHjjjjbbgrBd:SeavceBd:mdaraeawz:vjjjb8Akavc:GefcwfcbBdbav9cb83i:Geavc:Gefaradaiavc:Sefz:ojjjbavyd:GehDadci9Ugqcbyd;u:kjjbHjjjjbbheavc:Sefavyd:mdgkcdtfaeBdbavakcefgwBd:mdaecbaqz:wjjjbhxavc:SefawcdtfcuaicdtaicFFFFi0Ecbyd;u:kjjbHjjjjbbgmBdbavakcdfgPBd:mdalc;ebfhsaDheamhwinawalIdbasaeydbgzcwazcw6EcdtfIdbMUdbaeclfheawclfhwaicufgimbkavc:SefaPcdtfcuaqcdtadcFFFF970Ecbyd;u:kjjbHjjjjbbgPBdbdnadci6mbarheaPhwaqhiinawamaeydbcdtfIdbamaeclfydbcdtfIdbMamaecwfydbcdtfIdbMUdbaecxfheawclfhwaicufgimbkkakcifhoalc;ebfhHavc;qbfhOavheavyd:KehAavyd:OehCcbhzcbhwcbhXcehQinaehLcihkarawci2gKcdtfgeydbhsaeclfydbhdabaXcx2fgicwfaecwfydbgYBdbaiclfadBdbaiasBdbaxawfce86bbaOaYBdwaOadBdlaOasBdbaPawcdtfcbBdbdnazTmbcihkaLhiinaOakcdtfaiydbgeBdbakaeaY9haeas9haead9hGGfhkaiclfhiazcufgzmbkkaXcefhXcbhzinaCaAarazaKfcdtfydbcdtgifydbcdtfgYheaDaifgdydbgshidnasTmbdninaeydbawSmeaeclfheaicufgiTmdxbkkaeaYascdtfc98fydbBdbadadydbcufBdbkazcefgzci9hmbkdndnakTmbcuhwJbbbbh8Acbhdavyd:KehYavyd:OehKindndnaDaOadcdtfydbcdtgzfydbgembadcefhdxekadcs0hiamazfgsIdbhEasalcbadcefgdaiEcdtfIdbaHaecwaecw6EcdtfIdbMg3Udba3aE:th3aecdthiaKaYazfydbcdtfheinaPaeydbgzcdtfgsa3asIdbMgEUdbaEa8Aa8AaE9DgsEh8AazawasEhwaeclfheaic98fgimbkkadak9hmbkawcu9hmekaQaq9pmdindnaxaQfRbbmbaQhwxdkaqaQcefgQ9hmbxikkakczakcz6EhzaOheaLhOawcu9hmbkkaocdtavc:Seffc98fhedninaoTmeaeydbcbyd;q:kjjbH:bjjjbbaec98fheaocufhoxbkkavc:qdf8Kjjjjbk;IlevucuaicdtgvaicFFFFi0Egocbyd;u:kjjbHjjjjbbhralalyd9GgwcdtfarBdbalawcefBd9GabarBdbaocbyd;u:kjjbHjjjjbbhralalyd9GgocdtfarBdbalaocefBd9GabarBdlcuadcdtadcFFFFi0Ecbyd;u:kjjbHjjjjbbhralalyd9GgocdtfarBdbalaocefBd9GabarBdwabydbcbavz:wjjjb8Aadci9UhDdnadTmbabydbhoaehladhrinaoalydbcdtfgvavydbcefBdbalclfhlarcufgrmbkkdnaiTmbabydbhlabydlhrcbhvaihoinaravBdbarclfhralydbavfhvalclfhlaocufgombkkdnadci6mbabydlhrabydwhvcbhlinaecwfydbhoaeclfydbhdaraeydbcdtfgwawydbgwcefBdbavawcdtfalBdbaradcdtfgdadydbgdcefBdbavadcdtfalBdbaraocdtfgoaoydbgocefBdbavaocdtfalBdbaecxfheaDalcefgl9hmbkkdnaiTmbabydlheabydbhlinaeaeydbalydb9RBdbalclfhlaeclfheaicufgimbkkkQbabaeadaic;K1jjbz:njjjbkQbabaeadaic;m:jjjbz:njjjbk9DeeuabcFeaicdtz:wjjjbhlcbhbdnadTmbindnalaeydbcdtfgiydbcu9hmbaiabBdbabcefhbkaeclfheadcufgdmbkkabk:Vvioud9:du8Jjjjjbc;Wa9Rgl8Kjjjjbcbhvalcxfcbc;Kbz:wjjjb8AalcuadcitgoadcFFFFe0Ecbyd;u:kjjbHjjjjbbgrBdxalceBd2araeadaicez:tjjjbalcuaoadcjjjjoGEcbyd;u:kjjbHjjjjbbgwBdzadcdthednadTmbabhiinaiavBdbaiclfhiadavcefgv9hmbkkawaefhDalabBdwalawBdl9cbhqindnadTmbaq9cq9:hkarhvaDhiadheinaiav8Pibak1:NcFrG87ebavcwfhvaicdfhiaecufgembkkalclfaq:NceGcdtfydbhxalclfaq9ce98gq:NceGcdtfydbhmalc;Wbfcbcjaz:wjjjb8AaDhvadhidnadTmbinalc;Wbfav8VebcdtfgeaeydbcefBdbavcdfhvaicufgimbkkcbhvcbhiinalc;WbfavfgeydbhoaeaiBdbaoaifhiavclfgvcja9hmbkadhvdndnadTmbinalc;WbfaDamydbgicetf8VebcdtfgeaeydbgecefBdbaxaecdtfaiBdbamclfhmavcufgvmbkaq9cv9smdcbhvinabawydbcdtfavBdbawclfhwadavcefgv9hmbxdkkaq9cv9smekkclhvdninavc98Smealcxfavfydbcbyd;q:kjjbH:bjjjbbavc98fhvxbkkalc;Waf8Kjjjjbk:Jwliuo99iud9:cbhv8Jjjjjbca9Rgoczfcwfcbyd:8:kjjbBdbaocb8Pd:0:kjjb83izaocwfcbyd;i:kjjbBdbaocb8Pd;a:kjjb83ibaicd4hrdndnadmbJFFuFhwJFFuuhDJFFuuhqJFFuFhkJFFuuhxJFFuFhmxekarcdthPaehsincbhiinaoczfaifgzasaifIdbgwazIdbgDaDaw9EEUdbaoaifgzawazIdbgDaDaw9DEUdbaiclfgicx9hmbkasaPfhsavcefgvad9hmbkaoIdKhDaoIdwhwaoIdChqaoIdlhkaoIdzhxaoIdbhmkdnadTmbJbbbbJbFu9hJbbbbamax:tgmamJbbbb9DEgmakaq:tgkakam9DEgkawaD:tgwawak9DEgw:vawJbbbb9BEhwdnalmbarcdthoindndnaeclfIdbaq:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikai:S9cC:ghHdndnaeIdbax:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikaHai:S:ehHdndnaecwfIdbaD:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikabaHai:T9cy:g:e83ibaeaofheabcwfhbadcufgdmbxdkkarcdthoindndnaeIdbax:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikai:SgH9ca:gaH9cz:g9cjjj;4s:d:eaH9cFe:d:e9cF:bj;4:pj;ar:d9c:bd9:9c:p;G:d;4j:E;ar:d9cH9:9c;d;H:W:y:m:g;d;Hb:d9cv9:9c;j:KM;j:KM;j:Kd:dhOdndnaeclfIdbaq:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikai:SgH9ca:gaH9cz:g9cjjj;4s:d:eaH9cFe:d:e9cF:bj;4:pj;ar:d9c:bd9:9c:p;G:d;4j:E;ar:d9cH9:9c;d;H:W:y:m:g;d;Hb:d9cq9:9cM;j:KM;j:KM;jl:daO:ehOdndnaecwfIdbaD:tawNJbbbZMgk:lJbbb9p9DTmbak:Ohixekcjjjj94hikabaOai:SgH9ca:gaH9cz:g9cjjj;4s:d:eaH9cFe:d:e9cF:bj;4:pj;ar:d9c:bd9:9c:p;G:d;4j:E;ar:d9cH9:9c;d;H:W:y:m:g;d;Hb:d9cC9:9c:KM;j:KM;j:KMD:d:e83ibaeaofheabcwfhbadcufgdmbkkk9teiucbcbyd;y:kjjbgeabcifc98GfgbBd;y:kjjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;teeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk:3eedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdxaialBdwaialBdlaialBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabk9teiucbcbyd;y:kjjbgeabcrfc94GfgbBd;y:kjjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik9:eiuZbhedndncbyd;y:kjjbgdaecztgi9nmbcuheadai9RcFFifcz4nbcuSmekadhekcbabae9Rcifc98Gcbyd;y:kjjbfgdBd;y:kjjbdnadZbcztge9nmbadae9RcFFifcz4nb8Akkk;Qddbcjwk;mdbbbbdbbblbbbwbbbbbbbebbbdbbblbbbwbbbbbbbbbbbbbbbb4:h9w9N94:P:gW:j9O:ye9Pbbbbbbebbbdbbbebbbdbbbbbbbdbbbbbbbebbbbbbb:l29hZ;69:9kZ;N;76Z;rg97Z;z;o9xZ8J;B85Z;:;u9yZ;b;k9HZ:2;Z9DZ9e:l9mZ59A8KZ:r;T3Z:A:zYZ79OHZ;j4::8::Y:D9V8:bbbb9s:49:Z8R:hBZ9M9M;M8:L;z;o8:;8:PG89q;x:J878R:hQ8::M:B;e87bbbbbbjZbbjZbbjZ:E;V;N8::Y:DsZ9i;H;68:xd;R8:;h0838:;W:NoZbbbb:WV9O8:uf888:9i;H;68:9c9G;L89;n;m9m89;D8Ko8:bbbbf:8tZ9m836ZS:2AZL;zPZZ818EZ9e:lxZ;U98F8:819E;68:FFuuFFuuFFuuFFuFFFuFFFuFbc;mqkzebbbebbbdbbb9G:vbb",e=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var r,s=WebAssembly.instantiate(n(t),{}).then(function(g){r=g.instance,r.exports.__wasm_call_ctors(),r.exports.meshopt_encodeVertexVersion(0),r.exports.meshopt_encodeIndexVersion(1)});function n(g){for(var p=new Uint8Array(g.length),f=0;f<g.length;++f){var m=g.charCodeAt(f);p[f]=m>96?m-97:m>64?m-39:m+4}for(var h=0,f=0;f<g.length;++f)p[h++]=p[f]<60?e[p[f]]:(p[f]-60)*64+p[++f];return p.buffer.slice(0,h)}function a(g){if(!g)throw new Error("Assertion failed")}function i(g){return new Uint8Array(g.buffer,g.byteOffset,g.byteLength)}function o(g,p,f,m){var h=r.exports.sbrk,y=h(p.length*4),v=h(f*4),x=new Uint8Array(r.exports.memory.buffer),M=i(p);x.set(M,y),m&&m(y,y,p.length,f);var E=g(v,y,p.length,f);x=new Uint8Array(r.exports.memory.buffer);var T=new Uint32Array(f);new Uint8Array(T.buffer).set(x.subarray(v,v+f*4)),M.set(x.subarray(y,y+p.length*4)),h(y-h(0));for(var A=0;A<p.length;++A)p[A]=T[p[A]];return[T,E]}function c(g,p,f,m){var h=r.exports.sbrk,y=h(f*4),v=h(f*m),x=new Uint8Array(r.exports.memory.buffer);x.set(i(p),v),g(y,v,f,m),x=new Uint8Array(r.exports.memory.buffer);var M=new Uint32Array(f);return new Uint8Array(M.buffer).set(x.subarray(y,y+f*4)),h(y-h(0)),M}function l(g,p,f,m,h){var y=r.exports.sbrk,v=y(p),x=y(m*h),M=new Uint8Array(r.exports.memory.buffer);M.set(i(f),x);var E=g(v,p,x,m,h),T=new Uint8Array(E);return T.set(M.subarray(v,v+E)),y(v-y(0)),T}function d(g){for(var p=0,f=0;f<g.length;++f){var m=g[f];p=p<m?m:p}return p}function u(g,p){if(a(p==2||p==4),p==4)return new Uint32Array(g.buffer,g.byteOffset,g.byteLength/4);var f=new Uint16Array(g.buffer,g.byteOffset,g.byteLength/2);return new Uint32Array(f)}function b(g,p,f,m,h,y,v){var x=r.exports.sbrk,M=x(f*m),E=x(f*y),T=new Uint8Array(r.exports.memory.buffer);T.set(i(p),E),g(M,f,m,h,E,v);var A=new Uint8Array(f*m);return A.set(T.subarray(M,M+f*m)),x(M-x(0)),A}return{ready:s,supported:!0,reorderMesh:function(g,p,f){var m=p?f?r.exports.meshopt_optimizeVertexCacheStrip:r.exports.meshopt_optimizeVertexCache:void 0;return o(r.exports.meshopt_optimizeVertexFetchRemap,g,d(g)+1,m)},reorderPoints:function(g,p){return a(g instanceof Float32Array),a(g.length%p==0),a(p>=3),c(r.exports.meshopt_spatialSortRemap,g,g.length/p,p*4)},encodeVertexBuffer:function(g,p,f){a(f>0&&f<=256),a(f%4==0);var m=r.exports.meshopt_encodeVertexBufferBound(p,f);return l(r.exports.meshopt_encodeVertexBuffer,m,g,p,f)},encodeIndexBuffer:function(g,p,f){a(f==2||f==4),a(p%3==0);var m=u(g,f),h=r.exports.meshopt_encodeIndexBufferBound(p,d(m)+1);return l(r.exports.meshopt_encodeIndexBuffer,h,m,p,4)},encodeIndexSequence:function(g,p,f){a(f==2||f==4);var m=u(g,f),h=r.exports.meshopt_encodeIndexSequenceBound(p,d(m)+1);return l(r.exports.meshopt_encodeIndexSequence,h,m,p,4)},encodeGltfBuffer:function(g,p,f,m){var h={ATTRIBUTES:this.encodeVertexBuffer,TRIANGLES:this.encodeIndexBuffer,INDICES:this.encodeIndexSequence};return a(h[m]),h[m](g,p,f)},encodeFilterOct:function(g,p,f,m){return a(f==4||f==8),a(m>=1&&m<=16),b(r.exports.meshopt_encodeFilterOct,g,p,f,m,16)},encodeFilterQuat:function(g,p,f,m){return a(f==8),a(m>=4&&m<=16),b(r.exports.meshopt_encodeFilterQuat,g,p,f,m,16)},encodeFilterExp:function(g,p,f,m,h){a(f>0&&f%4==0),a(m>=1&&m<=24);var y={Separate:0,SharedVector:1,SharedComponent:2,Clamped:3};return b(r.exports.meshopt_encodeFilterExp,g,p,f,m,f,h?y[h]:1)}}})();var ea=(function(){var t="b9H79Tebbbe8Fv9Gbb9Gvuuuuueu9Giuuub9Geueu9Giuuueuikqbeeedddillviebeoweuec:W:Odkr;leDo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9KW9J9V9KW9wWVtW949c919M9MWVbeY9TW79O9V9Wt9F9KW9J9V9KW69U9KW949c919M9MWVbdE9TW79O9V9Wt9F9KW9J9V9KW69U9KW949tWG91W9U9JWbiL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9p9JtblK9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9r919HtbvL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVT949Wbol79IV9Rbrq:S86qdbk;jYi5ud9:du8Jjjjjbcj;kb9Rgv8Kjjjjbc9:hodnalTmbcuhoaiRbbgrc;WeGc:Ge9hmbarcsGgwce0mbc9:hoalcufadcd4cbawEgDadfgrcKcaawEgqaraq0Egk6mbaicefhxcj;abad9Uc;WFbGcjdadca0EhmaialfgPar9Rgoadfhsavaoadz1jjjbgzceVhHcbhOdndninaeaO9nmeaPax9RaD6mdamaeaO9RaOamfgoae6EgAcsfglc9WGhCabaOad2fhXaAcethQaxaDfhiaOaeaoaeao6E9RhLalcl4cifcd4hKazcj;cbfaAfhYcbh8AazcjdfhEaHh3incbhodnawTmbaxa8Acd4fRbbhokaocFeGh5cbh8Eazcj;cbfhqinaih8Fdndndndna5a8Ecet4ciGgoc9:fPdebdkaPa8F9RaA6mrazcj;cbfa8EaA2fa8FaAz1jjjb8Aa8FaAfhixdkazcj;cbfa8EaA2fcbaAz:jjjjb8Aa8FhixekaPa8F9RaK6mva8FaKfhidnaCTmbaPai9RcK6mbaocdtc:q1jjbfcj1jjbawEhaczhrcbhlinargoc9Wfghaqfhrdndndndndndnaaa8Fahco4fRbbalcoG4ciGcdtfydbPDbedvivvvlvkar9cb83bbarcwf9cb83bbxlkarcbaiRbdai8Xbb9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:gg9cjjjjjz:dg8J9qE86bbaqaofgrcGfag9c8F1:NghcKtc8F91aicdfa8J9c8N1:Nfg8KRbbG86bbarcVfcba8KahcjeGcr4fghRbbag9cjjjjjl:dg8J9qE86bbarc7fcbaha8J9c8L1:NfghRbbag9cjjjjjd:dg8J9qE86bbarctfcbaha8J9c8K1:NfghRbbag9cjjjjje:dg8J9qE86bbarc91fcbaha8J9c8J1:NfghRbbag9cjjjj;ab:dg8J9qE86bbarc4fcbaha8J9cg1:NfghRbbag9cjjjja:dg8J9qE86bbarc93fcbaha8J9ch1:NfghRbbag9cjjjjz:dgg9qE86bbarc94fcbahag9ca1:NfghRbbai8Xbe9c:c:qj:bw9:9c:q;c1:I1e:d9c:b:c:e1z9:gg9cjjjjjz:dg8J9qE86bbarc95fag9c8F1:NgicKtc8F91aha8J9c8N1:NfghRbbG86bbarc96fcbahaicjeGcr4fgiRbbag9cjjjjjl:dg8J9qE86bbarc97fcbaia8J9c8L1:NfgiRbbag9cjjjjjd:dg8J9qE86bbarc98fcbaia8J9c8K1:NfgiRbbag9cjjjjje:dg8J9qE86bbarc99fcbaia8J9c8J1:NfgiRbbag9cjjjj;ab:dg8J9qE86bbarc9:fcbaia8J9cg1:NfgiRbbag9cjjjja:dg8J9qE86bbarcufcbaia8J9ch1:NfgiRbbag9cjjjjz:dgg9qE86bbaiag9ca1:NfhixikaraiRblaiRbbghco4g8Ka8KciSg8KE86bbaqaofgrcGfaiclfa8Kfg8KRbbahcl4ciGg8La8LciSg8LE86bbarcVfa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc7fa8Ka8Lfg8KRbbahciGghahciSghE86bbarctfa8Kahfg8KRbbaiRbeghco4g8La8LciSg8LE86bbarc91fa8Ka8Lfg8KRbbahcl4ciGg8La8LciSg8LE86bbarc4fa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc93fa8Ka8Lfg8KRbbahciGghahciSghE86bbarc94fa8Kahfg8KRbbaiRbdghco4g8La8LciSg8LE86bbarc95fa8Ka8Lfg8KRbbahcl4ciGg8La8LciSg8LE86bbarc96fa8Ka8Lfg8KRbbahcd4ciGg8La8LciSg8LE86bbarc97fa8Ka8Lfg8KRbbahciGghahciSghE86bbarc98fa8KahfghRbbaiRbigico4g8Ka8KciSg8KE86bbarc99faha8KfghRbbaicl4ciGg8Ka8KciSg8KE86bbarc9:faha8KfghRbbaicd4ciGg8Ka8KciSg8KE86bbarcufaha8KfgrRbbaiciGgiaiciSgiE86bbaraifhixdkaraiRbwaiRbbghcl4g8Ka8KcsSg8KE86bbaqaofgrcGfaicwfa8Kfg8KRbbahcsGghahcsSghE86bbarcVfa8KahfghRbbaiRbeg8Kcl4g8La8LcsSg8LE86bbarc7faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarctfaha8KfghRbbaiRbdg8Kcl4g8La8LcsSg8LE86bbarc91faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc4faha8KfghRbbaiRbig8Kcl4g8La8LcsSg8LE86bbarc93faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc94faha8KfghRbbaiRblg8Kcl4g8La8LcsSg8LE86bbarc95faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc96faha8KfghRbbaiRbvg8Kcl4g8La8LcsSg8LE86bbarc97faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc98faha8KfghRbbaiRbog8Kcl4g8La8LcsSg8LE86bbarc99faha8LfghRbba8KcsGg8Ka8KcsSg8KE86bbarc9:faha8KfghRbbaiRbrgicl4g8Ka8KcsSg8KE86bbarcufaha8KfgrRbbaicsGgiaicsSgiE86bbaraifhixekarai8Pbb83bbarcwfaicwf8Pbb83bbaiczfhikdnaoaC9pmbalcdfhlaoczfhraPai9RcL0mekkaoaC6moaimexokaCmva8FTmvkaqaAfhqa8Ecefg8Ecl9hmbkdndndndnawTmbasa8Acd4fRbbgociGPlbedrbkaATmdaza8Afh8Fazcj;cbfhhcbh8EaEhaina8FRbbhraahocbhlinaoahalfRbbgqce4cbaqceG9R7arfgr86bbaoadfhoaAalcefgl9hmbkaacefhaa8Fcefh8FahaAfhha8Ecefg8Ecl9hmbxikkaATmeaza8Afhaazcj;cbfhhcbhoceh8EaYh8FinaEaofhlaa8Vbbhrcbhoinala8FaofRbbcwtahaofRbbgqVc;:FiGce4cbaqceG9R7arfgr87bbaladfhlaLaocefgofmbka8FaQfh8FcdhoaacdfhaahaQfhha8EceGhlcbh8EalmbxdkkaATmbcbaocl49Rh8Eaza8AfRbbhqcwhoa3hlinalRbbaotaqVhqalcefhlaocwfgoca9hmbkcbhhaEh8FaYhainazcj;cbfahfRbbhrcwhoaahlinalRbbaotarVhralaAfhlaocwfgoca9hmbkara8E93aq7hqcbhoa8Fhlinalaqao486bbalcefhlaocwfgoca9hmbka8Fadfh8FaacefhaahcefghaA9hmbkkaEclfhEa3clfh3a8Aclfg8Aad6mbkaXazcjdfaAad2z1jjjb8AazazcjdfaAcufad2fadz1jjjb8AaAaOfhOaihxaimbkc9:hoxdkcbc99aPax9RakSEhoxekc9:hokavcj;kbf8Kjjjjbaok:XseHu8Jjjjjbc;ae9Rgv8Kjjjjbc9:hodnaeci9UgrcHfal0mbcuhoaiRbbgwc;WeGc;Ge9hmbawcsGgDce0mbavc;abfcFecjez:jjjjb8AavcUf9cu83ibavc8Wf9cu83ibavcyf9cu83ibavcaf9cu83ibavcKf9cu83ibavczf9cu83ibav9cu83iwav9cu83ibaialfc9WfhqaicefgwarfhldnaeTmbcmcsaDceSEhkcbhxcbhmcbhrcbhicbhoindnalaq9nmbc9:hoxikdndnawRbbgDc;Ve0mbavc;abfaoaDcu7gPcl4fcsGcitfgsydlhzasydbhHdndnaDcsGgsak9pmbavaiaPfcsGcdtfydbaxasEhDaxasTgOfhxxekdndnascsSmbcehOasc987asamffcefhDxekalcefhDal8SbbgscFeGhPdndnascu9mmbaDhlxekalcvfhlaPcFbGhPcrhsdninaD8SbbgOcFbGastaPVhPaOcu9kmeaDcefhDascrfgsc8J9hmbxdkkaDcefhlkcehOaPce4cbaPceG9R7amfhDkaDhmkavc;abfaocitfgsaDBdbasazBdlavaicdtfaDBdbavc;abfaocefcsGcitfgsaHBdbasaDBdlaocdfhoaOaifhidnadcd9hmbabarcetfgsaH87ebasclfaD87ebascdfaz87ebxdkabarcdtfgsaHBdbascwfaDBdbasclfazBdbxekdnaDcpe0mbaxcefgOavaiaqaDcsGfRbbgscl49RcsGcdtfydbascz6gPEhDavaias9RcsGcdtfydbaOaPfgzascsGgOEhsaOThOdndnadcd9hmbabarcetfgHax87ebaHclfas87ebaHcdfaD87ebxekabarcdtfgHaxBdbaHcwfasBdbaHclfaDBdbkavaicdtfaxBdbavc;abfaocitfgHaDBdbaHaxBdlavaicefgicsGcdtfaDBdbavc;abfaocefcsGcitfgHasBdbaHaDBdlavaiaPfgicsGcdtfasBdbavc;abfaocdfcsGcitfgDaxBdbaDasBdlaocifhoaiaOfhiazaOfhxxekaxcbalRbbgHEgAaDc;:eSgDfhzaHcsGhCaHcl4hXdndnaHcs0mbazcefhOxekazhOavaiaX9RcsGcdtfydbhzkdndnaCmbaOcefhxxekaOhxavaiaH9RcsGcdtfydbhOkdndnaDTmbalcefhDxekalcdfhDal8SbegPcFeGhsdnaPcu9kmbalcofhAascFbGhscrhldninaD8SbbgPcFbGaltasVhsaPcu9kmeaDcefhDalcrfglc8J9hmbkaAhDxekaDcefhDkasce4cbasceG9R7amfgmhAkdndnaXcsSmbaDhsxekaDcefhsaD8SbbglcFeGhPdnalcu9kmbaDcvfhzaPcFbGhPcrhldninas8SbbgDcFbGaltaPVhPaDcu9kmeascefhsalcrfglc8J9hmbkazhsxekascefhskaPce4cbaPceG9R7amfgmhzkdndnaCcsSmbashlxekascefhlas8SbbgDcFeGhPdnaDcu9kmbascvfhOaPcFbGhPcrhDdninal8SbbgscFbGaDtaPVhPascu9kmealcefhlaDcrfgDc8J9hmbkaOhlxekalcefhlkaPce4cbaPceG9R7amfgmhOkdndnadcd9hmbabarcetfgDaA87ebaDclfaO87ebaDcdfaz87ebxekabarcdtfgDaABdbaDcwfaOBdbaDclfazBdbkavc;abfaocitfgDazBdbaDaABdlavaicdtfaABdbavc;abfaocefcsGcitfgDaOBdbaDazBdlavaicefgicsGcdtfazBdbavc;abfaocdfcsGcitfgDaABdbaDaOBdlavaiaHcz6aXcsSVfgicsGcdtfaOBdbaiaCTaCcsSVfhiaocifhokawcefhwaocsGhoaicsGhiarcifgrae6mbkkcbc99alaqSEhokavc;aef8Kjjjjbaok:clevu8Jjjjjbcz9Rhvdnaecvfal9nmbc9:skdnaiRbbc;:eGc;qeSmbcuskav9cb83iwaicefhoaialfc98fhrdnaeTmbdnadcdSmbcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcdtfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgiBdbalaiBdbawcefgwae9hmbxdkkcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcetfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgi87ebalaiBdbawcefgwae9hmbkkcbc99aoarSEk:Lvoeue99dud99eud99dndnadcl9hmbaeTmeindndnabcdfgd8Sbb:Yab8Sbbgi:Ygl:l:tabcefgv8Sbbgo:Ygr:l:tgwJbb;:9cawawNJbbbbawawJbbbb9GgDEgq:mgkaqaicb9iEalMgwawNakaqaocb9iEarMgqaqNMM:r:vglNJbbbZJbbb:;aDEMgr:lJbbb9p9DTmbar:Ohixekcjjjj94hikadai86bbdndnaqalNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkavad86bbdndnawalNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohdxekcjjjj94hdkabad86bbabclfhbaecufgembxdkkaeTmbindndnabclfgd8Ueb:Yab8Uebgi:Ygl:l:tabcdfgv8Uebgo:Ygr:l:tgwJb;:FSawawNJbbbbawawJbbbb9GgDEgq:mgkaqaicb9iEalMgwawNakaqaocb9iEarMgqaqNMM:r:vglNJbbbZJbbb:;aDEMgr:lJbbb9p9DTmbar:Ohixekcjjjj94hikadai87ebdndnaqalNJbbbZJbbb:;aqJbbbb9GEMgq:lJbbb9p9DTmbaq:Ohdxekcjjjj94hdkavad87ebdndnawalNJbbbZJbbb:;awJbbbb9GEMgw:lJbbb9p9DTmbaw:Ohdxekcjjjj94hdkabad87ebabcwfhbaecufgembkkk;oiliui99iue99dnaeTmbcbhiabhlindndnJ;Zl81Zalcof8UebgvciV:Y:vgoal8Ueb:YNgrJb;:FSNJbbbZJbbb:;arJbbbb9GEMgw:lJbbb9p9DTmbaw:OhDxekcjjjj94hDkalclf8Uebhqalcdf8UebhkabaiavcefciGfcetfaD87ebdndnaoak:YNgwJb;:FSNJbbbZJbbb:;awJbbbb9GEMgx:lJbbb9p9DTmbax:OhDxekcjjjj94hDkabaiavciGfgkcd7cetfaD87ebdndnaoaq:YNgoJb;:FSNJbbbZJbbb:;aoJbbbb9GEMgx:lJbbb9p9DTmbax:OhDxekcjjjj94hDkabaiavcufciGfcetfaD87ebdndnJbbjZararN:tawawN:taoaoN:tgrJbbbbarJbbbb9GE:rJb;:FSNJbbbZMgr:lJbbb9p9DTmbar:Ohvxekcjjjj94hvkabakcetfav87ebalcwfhlaiclfhiaecufgembkkk9mbdnadcd4ae2gdTmbinababydbgecwtcw91:Yaece91cjjj98Gcjjj;8if::NUdbabclfhbadcufgdmbkkk9teiucbcbyd:K1jjbgeabcifc98GfgbBd:K1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;teeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk:3eedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdxaialBdwaialBdlaialBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabkk81dbcjwk8Kbbbbdbbblbbbwbbbbbbbebbbdbbblbbbwbbbbc:Kwkl8WNbb",e="b9H79TebbbeKl9Gbb9Gvuuuuueu9Giuuub9Geueuikqbbebeedddilve9Weeeviebeoweuec:q:6dkr;leDo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9KW9J9V9KW9wWVtW949c919M9MWVbdY9TW79O9V9Wt9F9KW9J9V9KW69U9KW949c919M9MWVblE9TW79O9V9Wt9F9KW9J9V9KW69U9KW949tWG91W9U9JWbvL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9p9JtboK9TW79O9V9Wt9F9KW9J9V9KWS9P2tWV9r919HtbrL9TW79O9V9Wt9F9KW9J9V9KWS9P2tWVT949Wbwl79IV9RbDq;G9Mqlbzik9:evu8Jjjjjbcz9Rhbcbheincbhdcbhiinabcwfadfaicjuaead4ceGglE86bbaialfhiadcefgdcw9hmbkaec:q:yjjbfai86bbaecitc:q1jjbfab8Piw83ibaecefgecjd9hmbkk:183lYud97dur978Jjjjjbcj;kb9Rgv8Kjjjjbc9:hodnalTmbcuhoaiRbbgrc;WeGc:Ge9hmbarcsGgwce0mbc9:hoalcufadcd4cbawEgDadfgrcKcaawEgqaraq0Egk6mbaicefhxavaialfgmar9Rgoad;8qbbcj;abad9Uc;WFbGcjdadca0EhPdndndnadTmbaoadfhscbhzinaeaz9nmdamax9RaD6miabazad2fhHaxaDfhOaPaeaz9RazaPfae6EgAcsfgocl4cifcd4hCavcj;cbfaoc9WGgXcetfhQavcj;cbfaXci2fhLavcj;cbfaXfhKcbhYaoc;ab6h8AincbhodnawTmbaxaYcd4fRbbhokaocFeGhEcbh3avcj;cbfh5indndndndnaEa3cet4ciGgoc9:fPdebdkamaO9RaX6mwavcj;cbfa3aX2faOaX;8qbbaOaAfhOxdkavcj;cbfa3aX2fcbaX;8kbxekamaO9RaC6moaoclVcbawEhraOaCfhocbhidna8Ambamao9Rc;Gb6mbcbhlina5alfhidndndndndndnaOalco4fRbbgqciGarfPDbedibledibkaipxbbbbbbbbbbbbbbbbpklbxlkaiaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaoclffahc:q:yjjbfRbbfhoxikaiaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaocwffahc:q:yjjbfRbbfhoxdkaiaopbbbpklbaoczfhoxekaiaopbbdaoRbbgacitc:q1jjbfpbibaac:q:yjjbfRbbgapsaoRbeghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpklbaaaocdffahc:q:yjjbfRbbfhokdndndndndndnaqcd4ciGarfPDbedibledibkaiczfpxbbbbbbbbbbbbbbbbpklbxlkaiczfaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaoclffahc:q:yjjbfRbbfhoxikaiczfaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaocwffahc:q:yjjbfRbbfhoxdkaiczfaopbbbpklbaoczfhoxekaiczfaopbbdaoRbbgacitc:q1jjbfpbibaac:q:yjjbfRbbgapsaoRbeghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpklbaaaocdffahc:q:yjjbfRbbfhokdndndndndndnaqcl4ciGarfPDbedibledibkaicafpxbbbbbbbbbbbbbbbbpklbxlkaicafaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaoclffahc:q:yjjbfRbbfhoxikaicafaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaaaocwffahc:q:yjjbfRbbfhoxdkaicafaopbbbpklbaoczfhoxekaicafaopbbdaoRbbgacitc:q1jjbfpbibaac:q:yjjbfRbbgapsaoRbeghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpklbaaaocdffahc:q:yjjbfRbbfhokdndndndndndnaqco4arfPDbedibledibkaic8Wfpxbbbbbbbbbbbbbbbbpklbxlkaic8Wfaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngicitc:q1jjbfpbibaic:q:yjjbfRbbgipsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Ngqcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaiaoclffaqc:q:yjjbfRbbfhoxikaic8Wfaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngicitc:q1jjbfpbibaic:q:yjjbfRbbgipsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Ngqcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spklbaiaocwffaqc:q:yjjbfRbbfhoxdkaic8Wfaopbbbpklbaoczfhoxekaic8WfaopbbdaoRbbgicitc:q1jjbfpbibaic:q:yjjbfRbbgipsaoRbegqcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpklbaiaocdffaqc:q:yjjbfRbbfhokalc;abfhialcjefaX0meaihlamao9Rc;Fb0mbkkdnaiaX9pmbaici4hlinamao9RcK6mwa5aifhqdndndndndndnaOaico4fRbbalcoG4ciGarfPDbedibledibkaqpxbbbbbbbbbbbbbbbbpkbbxlkaqaopbblaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLg8Ecdp:mea8EpmbzeHdOiAlCvXoQrLpxiiiiiiiiiiiiiiiip9og8Fpxiiiiiiiiiiiiiiiip8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spkbbaaaoclffahc:q:yjjbfRbbfhoxikaqaopbbwaopbbbg8Eclp:mea8EpmbzeHdOiAlCvXoQrLpxssssssssssssssssp9og8Fpxssssssssssssssssp8Jg8Ep5b9cjF;8;4;W;G;ab9:9cU1:Ngacitc:q1jjbfpbibaac:q:yjjbfRbbgapsa8Ep5e9cjF;8;4;W;G;ab9:9cU1:Nghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPa8Fa8Ep9spkbbaaaocwffahc:q:yjjbfRbbfhoxdkaqaopbbbpkbbaoczfhoxekaqaopbbdaoRbbgacitc:q1jjbfpbibaac:q:yjjbfRbbgapsaoRbeghcitc:q1jjbfpbibp9UpmbedilvorzHOACXQLpPpkbbaaaocdffahc:q:yjjbfRbbfhokalcdfhlaiczfgiaX6mbkkaohOaoTmoka5aXfh5a3cefg3cl9hmbkdndndndnawTmbasaYcd4fRbbglciGPlbedwbkaXTmdavcjdfaYfhlavaYfpbdbhgcbhoinalavcj;cbfaofpblbg8JaKaofpblbg8KpmbzeHdOiAlCvXoQrLg8LaQaofpblbg8MaLaofpblbg8NpmbzeHdOiAlCvXoQrLgypmbezHdiOAlvCXorQLg8Ecep9Ta8Epxeeeeeeeeeeeeeeeeg8Fp9op9Hp9rg8Eagp9Uggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp9Uggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp9Uggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp9Uggp9Abbbaladfglaga8LaypmwDKYqk8AExm35Ps8E8Fg8Ecep9Ta8Ea8Fp9op9Hp9rg8Ep9Uggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp9Uggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp9Uggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp9Uggp9Abbbaladfglaga8Ja8KpmwKDYq8AkEx3m5P8Es8Fg8Ja8Ma8NpmwKDYq8AkEx3m5P8Es8Fg8KpmbezHdiOAlvCXorQLg8Ecep9Ta8Ea8Fp9op9Hp9rg8Ep9Uggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp9Uggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp9Uggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp9Uggp9Abbbaladfglaga8Ja8KpmwDKYqk8AExm35Ps8E8Fg8Ecep9Ta8Ea8Fp9op9Hp9rg8Ep9Ug8Fp9Abbbaladfgla8Fa8Ea8Epmlvorlvorlvorlvorp9Ug8Fp9Abbbaladfgla8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9Ug8Fp9Abbbaladfgla8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9Uggp9AbbbaladfhlaoczfgoaX6mbxikkaXTmeavcjdfaYfhlavaYfpbdbhgcbhoinalavcj;cbfaofpblbg8JaKaofpblbg8KpmbzeHdOiAlCvXoQrLg8LaQaofpblbg8MaLaofpblbg8NpmbzeHdOiAlCvXoQrLgypmbezHdiOAlvCXorQLg8Ecep:nea8Epxebebebebebebebebg8Fp9op:bep9rg8Eagp:oeggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp:oeggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp:oeggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp:oeggp9Abbbaladfglaga8LaypmwDKYqk8AExm35Ps8E8Fg8Ecep:nea8Ea8Fp9op:bep9rg8Ep:oeggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp:oeggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp:oeggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp:oeggp9Abbbaladfglaga8Ja8KpmwKDYq8AkEx3m5P8Es8Fg8Ja8Ma8NpmwKDYq8AkEx3m5P8Es8Fg8KpmbezHdiOAlvCXorQLg8Ecep:nea8Ea8Fp9op:bep9rg8Ep:oeggp9Abbbaladfglaga8Ea8Epmlvorlvorlvorlvorp:oeggp9Abbbaladfglaga8Ea8EpmwDqkwDqkwDqkwDqkp:oeggp9Abbbaladfglaga8Ea8EpmxmPsxmPsxmPsxmPsp:oeggp9Abbbaladfglaga8Ja8KpmwDKYqk8AExm35Ps8E8Fg8Ecep:nea8Ea8Fp9op:bep9rg8Ep:oeg8Fp9Abbbaladfgla8Fa8Ea8Epmlvorlvorlvorlvorp:oeg8Fp9Abbbaladfgla8Fa8Ea8EpmwDqkwDqkwDqkwDqkp:oeg8Fp9Abbbaladfgla8Fa8Ea8EpmxmPsxmPsxmPsxmPsp:oeggp9AbbbaladfhlaoczfgoaX6mbxdkkaXTmbcbhocbalcl4gl9Rc8FGhiavcjdfaYfhravaYfpbdbh8Finaravcj;cbfaofpblbggaKaofpblbg8JpmbzeHdOiAlCvXoQrLg8KaQaofpblbg8LaLaofpblbg8MpmbzeHdOiAlCvXoQrLg8NpmbezHdiOAlvCXorQLg8Eaip:Rea8Ealp:Sep9qg8Ea8Fp9rg8Fp9Abbbaradfgra8Fa8Ea8Epmlvorlvorlvorlvorp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9rg8Fp9Abbbaradfgra8Fa8Ka8NpmwDKYqk8AExm35Ps8E8Fg8Eaip:Rea8Ealp:Sep9qg8Ep9rg8Fp9Abbbaradfgra8Fa8Ea8Epmlvorlvorlvorlvorp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9rg8Fp9Abbbaradfgra8Faga8JpmwKDYq8AkEx3m5P8Es8Fgga8La8MpmwKDYq8AkEx3m5P8Es8Fg8JpmbezHdiOAlvCXorQLg8Eaip:Rea8Ealp:Sep9qg8Ep9rg8Fp9Abbbaradfgra8Fa8Ea8Epmlvorlvorlvorlvorp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9rg8Fp9Abbbaradfgra8Faga8JpmwDKYqk8AExm35Ps8E8Fg8Eaip:Rea8Ealp:Sep9qg8Ep9rg8Fp9Abbbaradfgra8Fa8Ea8Epmlvorlvorlvorlvorp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmwDqkwDqkwDqkwDqkp9rg8Fp9Abbbaradfgra8Fa8Ea8EpmxmPsxmPsxmPsxmPsp9rg8Fp9AbbbaradfhraoczfgoaX6mbkkaYclfgYad6mbkaHavcjdfaAad2;8qbbavavcjdfaAcufad2fad;8qbbaAazfhzc9:hoaOhxaOmbxlkkaeTmbaDalfhrcbhocuhlinaralaD9RglfaD6mdaPaeao9RaoaPfae6Eaofgoae6mbkaial9Rhxkcbc99amax9RakSEhoxekc9:hokavcj;kbf8Kjjjjbaokwbz:bjjjbk:TseHu8Jjjjjbc;ae9Rgv8Kjjjjbc9:hodnaeci9UgrcHfal0mbcuhoaiRbbgwc;WeGc;Ge9hmbawcsGgDce0mbavc;abfcFecje;8kbavcUf9cu83ibavc8Wf9cu83ibavcyf9cu83ibavcaf9cu83ibavcKf9cu83ibavczf9cu83ibav9cu83iwav9cu83ibaialfc9WfhqaicefgwarfhldnaeTmbcmcsaDceSEhkcbhxcbhmcbhrcbhicbhoindnalaq9nmbc9:hoxikdndnawRbbgDc;Ve0mbavc;abfaoaDcu7gPcl4fcsGcitfgsydlhzasydbhHdndnaDcsGgsak9pmbavaiaPfcsGcdtfydbaxasEhDaxasTgOfhxxekdndnascsSmbcehOasc987asamffcefhDxekalcefhDal8SbbgscFeGhPdndnascu9mmbaDhlxekalcvfhlaPcFbGhPcrhsdninaD8SbbgOcFbGastaPVhPaOcu9kmeaDcefhDascrfgsc8J9hmbxdkkaDcefhlkcehOaPce4cbaPceG9R7amfhDkaDhmkavc;abfaocitfgsaDBdbasazBdlavaicdtfaDBdbavc;abfaocefcsGcitfgsaHBdbasaDBdlaocdfhoaOaifhidnadcd9hmbabarcetfgsaH87ebasclfaD87ebascdfaz87ebxdkabarcdtfgsaHBdbascwfaDBdbasclfazBdbxekdnaDcpe0mbaxcefgOavaiaqaDcsGfRbbgscl49RcsGcdtfydbascz6gPEhDavaias9RcsGcdtfydbaOaPfgzascsGgOEhsaOThOdndnadcd9hmbabarcetfgHax87ebaHclfas87ebaHcdfaD87ebxekabarcdtfgHaxBdbaHcwfasBdbaHclfaDBdbkavaicdtfaxBdbavc;abfaocitfgHaDBdbaHaxBdlavaicefgicsGcdtfaDBdbavc;abfaocefcsGcitfgHasBdbaHaDBdlavaiaPfgicsGcdtfasBdbavc;abfaocdfcsGcitfgDaxBdbaDasBdlaocifhoaiaOfhiazaOfhxxekaxcbalRbbgHEgAaDc;:eSgDfhzaHcsGhCaHcl4hXdndnaHcs0mbazcefhOxekazhOavaiaX9RcsGcdtfydbhzkdndnaCmbaOcefhxxekaOhxavaiaH9RcsGcdtfydbhOkdndnaDTmbalcefhDxekalcdfhDal8SbegPcFeGhsdnaPcu9kmbalcofhAascFbGhscrhldninaD8SbbgPcFbGaltasVhsaPcu9kmeaDcefhDalcrfglc8J9hmbkaAhDxekaDcefhDkasce4cbasceG9R7amfgmhAkdndnaXcsSmbaDhsxekaDcefhsaD8SbbglcFeGhPdnalcu9kmbaDcvfhzaPcFbGhPcrhldninas8SbbgDcFbGaltaPVhPaDcu9kmeascefhsalcrfglc8J9hmbkazhsxekascefhskaPce4cbaPceG9R7amfgmhzkdndnaCcsSmbashlxekascefhlas8SbbgDcFeGhPdnaDcu9kmbascvfhOaPcFbGhPcrhDdninal8SbbgscFbGaDtaPVhPascu9kmealcefhlaDcrfgDc8J9hmbkaOhlxekalcefhlkaPce4cbaPceG9R7amfgmhOkdndnadcd9hmbabarcetfgDaA87ebaDclfaO87ebaDcdfaz87ebxekabarcdtfgDaABdbaDcwfaOBdbaDclfazBdbkavc;abfaocitfgDazBdbaDaABdlavaicdtfaABdbavc;abfaocefcsGcitfgDaOBdbaDazBdlavaicefgicsGcdtfazBdbavc;abfaocdfcsGcitfgDaABdbaDaOBdlavaiaHcz6aXcsSVfgicsGcdtfaOBdbaiaCTaCcsSVfhiaocifhokawcefhwaocsGhoaicsGhiarcifgrae6mbkkcbc99alaqSEhokavc;aef8Kjjjjbaok:clevu8Jjjjjbcz9Rhvdnaecvfal9nmbc9:skdnaiRbbc;:eGc;qeSmbcuskav9cb83iwaicefhoaialfc98fhrdnaeTmbdnadcdSmbcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcdtfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgiBdbalaiBdbawcefgwae9hmbxdkkcbhwindnaoar6mbc9:skaocefhlao8SbbgicFeGhddndnaicu9mmbalhoxekaocvfhoadcFbGhdcrhidninal8SbbgDcFbGaitadVhdaDcu9kmealcefhlaicrfgic8J9hmbxdkkalcefhokabawcetfadc8Etc8F91adcd47avcwfadceGcdtVglydbfgi87ebalaiBdbawcefgwae9hmbkkcbc99aoarSEk:SPliuo97eue978Jjjjjbca9Rhiaec98Ghldndnadcl9hmbdnalTmbcbhvabhdinadadpbbbgocKp:RecKp:Sep;6egraocwp:RecKp:Sep;6earp;Geaoczp:RecKp:Sep;6egwp;Gep;Kep;LegDpxbbbbbbbbbbbbbbbbp:2egqarpxbbbjbbbjbbbjbbbjgkp9op9rp;Kegrpxbb;:9cbb;:9cbb;:9cbb;:9cararp;MeaDaDp;Meawaqawakp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFbbbFbbbFbbbFbbbp9oaopxbbbFbbbFbbbFbbbFp9op9qarawp;Meaqp;Kecwp:RepxbFbbbFbbbFbbbFbbp9op9qaDawp;Meaqp;Keczp:RepxbbFbbbFbbbFbbbFbp9op9qpkbbadczfhdavclfgval6mbkkalaeSmeaipxbbbbbbbbbbbbbbbbgqpklbaiabalcdtfgdaeciGglcdtgv;8qbbdnalTmbaiaipblbgocKp:RecKp:Sep;6egraocwp:RecKp:Sep;6earp;Geaoczp:RecKp:Sep;6egwp;Gep;Kep;LegDaqp:2egqarpxbbbjbbbjbbbjbbbjgkp9op9rp;Kegrpxbb;:9cbb;:9cbb;:9cbb;:9cararp;MeaDaDp;Meawaqawakp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFbbbFbbbFbbbFbbbp9oaopxbbbFbbbFbbbFbbbFp9op9qarawp;Meaqp;Kecwp:RepxbFbbbFbbbFbbbFbbp9op9qaDawp;Meaqp;Keczp:RepxbbFbbbFbbbFbbbFbp9op9qpklbkadaiav;8qbbskdnalTmbcbhvabhdinadczfgxaxpbbbgopxbbbbbbFFbbbbbbFFgkp9oadpbbbgDaopmbediwDqkzHOAKY8AEgwczp:Reczp:Sep;6egraDaopmlvorxmPsCXQL358E8FpxFubbFubbFubbFubbp9op;7eawczp:Sep;6egwp;Gearp;Gep;Kep;Legopxbbbbbbbbbbbbbbbbp:2egqarpxbbbjbbbjbbbjbbbjgmp9op9rp;Kegrpxb;:FSb;:FSb;:FSb;:FSararp;Meaoaop;Meawaqawamp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFFbbFFbbFFbbFFbbp9oaoawp;Meaqp;Keczp:Rep9qgoarawp;Meaqp;KepxFFbbFFbbFFbbFFbbp9ogrpmwDKYqk8AExm35Ps8E8Fp9qpkbbadaDakp9oaoarpmbezHdiOAlvCXorQLp9qpkbbadcafhdavclfgval6mbkkalaeSmbaiczfpxbbbbbbbbbbbbbbbbgopklbaiaopklbaiabalcitfgdaeciGglcitgv;8qbbdnalTmbaiaipblzgopxbbbbbbFFbbbbbbFFgkp9oaipblbgDaopmbediwDqkzHOAKY8AEgwczp:Reczp:Sep;6egraDaopmlvorxmPsCXQL358E8FpxFubbFubbFubbFubbp9op;7eawczp:Sep;6egwp;Gearp;Gep;Kep;Legopxbbbbbbbbbbbbbbbbp:2egqarpxbbbjbbbjbbbjbbbjgmp9op9rp;Kegrpxb;:FSb;:FSb;:FSb;:FSararp;Meaoaop;Meawaqawamp9op9rp;Kegrarp;Mep;Kep;Kep;Jep;Negwp;Mepxbbn0bbn0bbn0bbn0gqp;KepxFFbbFFbbFFbbFFbbp9oaoawp;Meaqp;Keczp:Rep9qgoarawp;Meaqp;KepxFFbbFFbbFFbbFFbbp9ogrpmwDKYqk8AExm35Ps8E8Fp9qpklzaiaDakp9oaoarpmbezHdiOAlvCXorQLp9qpklbkadaiav;8qbbkk:oDllue97euv978Jjjjjbc8W9Rhidnaec98GglTmbcbhvabhoinaiaopbbbgraoczfgwpbbbgDpmlvorxmPsCXQL358E8Fgqczp:Segkclp:RepklbaopxbbjZbbjZbbjZbbjZpx;Zl81Z;Zl81Z;Zl81Z;Zl81Zakpxibbbibbbibbbibbbp9qp;6ep;NegkaraDpmbediwDqkzHOAKY8AEgrczp:Reczp:Sep;6ep;MegDaDp;Meakarczp:Sep;6ep;Megxaxp;Meakaqczp:Reczp:Sep;6ep;Megqaqp;Mep;Kep;Kep;Lepxbbbbbbbbbbbbbbbbp:4ep;Jepxb;:FSb;:FSb;:FSb;:FSgkp;Mepxbbn0bbn0bbn0bbn0grp;KepxFFbbFFbbFFbbFFbbgmp9oaxakp;Mearp;Keczp:Rep9qgxaDakp;Mearp;Keamp9oaqakp;Mearp;Keczp:Rep9qgkpmbezHdiOAlvCXorQLgrp5baipblbpEb:T:j83ibaocwfarp5eaipblbpEe:T:j83ibawaxakpmwDKYqk8AExm35Ps8E8Fgkp5baipblbpEd:T:j83ibaocKfakp5eaipblbpEi:T:j83ibaocafhoavclfgval6mbkkdnalaeSmbaiczfpxbbbbbbbbbbbbbbbbgkpklbaiakpklbaiabalcitfgoaeciGgvcitgw;8qbbdnavTmbaiaipblbgraipblzgDpmlvorxmPsCXQL358E8Fgqczp:Segkclp:RepklaaipxbbjZbbjZbbjZbbjZpx;Zl81Z;Zl81Z;Zl81Z;Zl81Zakpxibbbibbbibbbibbbp9qp;6ep;NegkaraDpmbediwDqkzHOAKY8AEgrczp:Reczp:Sep;6ep;MegDaDp;Meakarczp:Sep;6ep;Megxaxp;Meakaqczp:Reczp:Sep;6ep;Megqaqp;Mep;Kep;Kep;Lepxbbbbbbbbbbbbbbbbp:4ep;Jepxb;:FSb;:FSb;:FSb;:FSgkp;Mepxbbn0bbn0bbn0bbn0grp;KepxFFbbFFbbFFbbFFbbgmp9oaxakp;Mearp;Keczp:Rep9qgxaDakp;Mearp;Keamp9oaqakp;Mearp;Keczp:Rep9qgkpmbezHdiOAlvCXorQLgrp5baipblapEb:T:j83ibaiarp5eaipblapEe:T:j83iwaiaxakpmwDKYqk8AExm35Ps8E8Fgkp5baipblapEd:T:j83izaiakp5eaipblapEi:T:j83iKkaoaiaw;8qbbkk;uddiue978Jjjjjbc;ab9Rhidnadcd4ae2glc98GgvTmbcbheabhdinadadpbbbgocwp:Recwp:Sep;6eaocep:SepxbbjFbbjFbbjFbbjFp9opxbbjZbbjZbbjZbbjZp:Uep;Mepkbbadczfhdaeclfgeav6mbkkdnavalSmbaic8WfpxbbbbbbbbbbbbbbbbgopklbaicafaopklbaiczfaopklbaiaopklbaiabavcdtfgdalciGgecdtgv;8qbbdnaeTmbaiaipblbgocwp:Recwp:Sep;6eaocep:SepxbbjFbbjFbbjFbbjFp9opxbbjZbbjZbbjZbbjZp:Uep;Mepklbkadaiav;8qbbkk9teiucbcbydj1jjbgeabcifc98GfgbBdj1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaikkkebcjwklz:Dbb",r=new Uint8Array([0,97,115,109,1,0,0,0,1,4,1,96,0,0,3,3,2,0,0,5,3,1,0,1,12,1,0,10,22,2,12,0,65,0,65,0,65,0,252,10,0,0,11,7,0,65,0,253,15,26,11]),s=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var n=WebAssembly.validate(r)?o(e):o(t),a,i=WebAssembly.instantiate(n,{}).then(function(h){a=h.instance,a.exports.__wasm_call_ctors()});function o(h){for(var y=new Uint8Array(h.length),v=0;v<h.length;++v){var x=h.charCodeAt(v);y[v]=x>96?x-97:x>64?x-39:x+4}for(var M=0,v=0;v<h.length;++v)y[M++]=y[v]<60?s[y[v]]:(y[v]-60)*64+y[++v];return y.buffer.slice(0,M)}function c(h,y,v,x,M,E,T){var A=h.exports.sbrk,_=x+3&-4,I=A(_*M),R=A(E.length),N=new Uint8Array(h.exports.memory.buffer);N.set(E,R);var B=y(I,x,M,R,E.length);if(B==0&&T&&T(I,_,M),v.set(N.subarray(I,I+x*M)),A(I-A(0)),B!=0)throw new Error("Malformed buffer data: "+B)}var l={NONE:"",OCTAHEDRAL:"meshopt_decodeFilterOct",QUATERNION:"meshopt_decodeFilterQuat",EXPONENTIAL:"meshopt_decodeFilterExp"},d={ATTRIBUTES:"meshopt_decodeVertexBuffer",TRIANGLES:"meshopt_decodeIndexBuffer",INDICES:"meshopt_decodeIndexSequence"},u=[],b=0;function g(h){var y={object:new Worker(h),pending:0,requests:{}};return y.object.onmessage=function(v){var x=v.data;y.pending-=x.count,y.requests[x.id][x.action](x.value),delete y.requests[x.id]},y}function p(h){for(var y="self.ready = WebAssembly.instantiate(new Uint8Array(["+new Uint8Array(n)+"]), {}).then(function(result) { result.instance.exports.__wasm_call_ctors(); return result.instance; });self.onmessage = "+m.name+";"+c.toString()+m.toString(),v=new Blob([y],{type:"text/javascript"}),x=URL.createObjectURL(v),M=u.length;M<h;++M)u[M]=g(x);for(var M=h;M<u.length;++M)u[M].object.postMessage({});u.length=h,URL.revokeObjectURL(x)}function f(h,y,v,x,M){for(var E=u[0],T=1;T<u.length;++T)u[T].pending<E.pending&&(E=u[T]);return new Promise(function(A,_){var I=new Uint8Array(v),R=++b;E.pending+=h,E.requests[R]={resolve:A,reject:_},E.object.postMessage({id:R,count:h,size:y,source:I,mode:x,filter:M},[I.buffer])})}function m(h){var y=h.data;if(!y.id)return self.close();self.ready.then(function(v){try{var x=new Uint8Array(y.count*y.size);c(v,v.exports[y.mode],x,y.count,y.size,y.source,v.exports[y.filter]),self.postMessage({id:y.id,count:y.count,action:"resolve",value:x},[x.buffer])}catch(M){self.postMessage({id:y.id,count:y.count,action:"reject",value:M})}})}return{ready:i,supported:!0,useWorkers:function(h){p(h)},decodeVertexBuffer:function(h,y,v,x,M){c(a,a.exports.meshopt_decodeVertexBuffer,h,y,v,x,a.exports[l[M]])},decodeIndexBuffer:function(h,y,v,x){c(a,a.exports.meshopt_decodeIndexBuffer,h,y,v,x)},decodeIndexSequence:function(h,y,v,x){c(a,a.exports.meshopt_decodeIndexSequence,h,y,v,x)},decodeGltfBuffer:function(h,y,v,x,M,E){c(a,a.exports[d[M]],h,y,v,x,a.exports[l[E]])},decodeGltfBufferAsync:function(h,y,v,x,M){return u.length>0?f(h,y,v,d[x],l[M]):i.then(function(){var E=new Uint8Array(h*y);return c(a,a.exports[d[x]],E,h,y,v,a.exports[l[M]]),E})}}})();var UI=(function(){var t="b9H79Tebbbetm9Geueu9Geub9Gbb9Gsuuuuuuuuuuuu99uueu9Gvuuuuub9Gruuuuuuub9Gvuuuuue999Gvuuuuueu9Gquuuuuuu99uueu9Gwuuuuuu99ueu9Giuuue999Gluuuueu9GiuuueuiOHdilvorlwiDqkbxxbelve9Weiiviebeoweuec:G:Pdkr:Tewo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bbz9TW79O9V9Wt9F79P9T9W29P9M95br8E9TW79O9V9Wt9F79P9T9W29P9M959x9Pt9OcttV9P9I91tW7bwQ9TW79O9V9Wt9F79P9T9W29P9M959q9V9P9Ut7bDX9TW79O9V9Wt9F79P9T9W29P9M959t9J9H2Wbqa9TW79O9V9Wt9F9V9Wt9P9T9P96W9wWVtW94SWt9J9O9sW9T9H9Wbkl79IV9RbxDwebcekdzsq;B:xeHdbkM9Hi8Au8A99Au8Jjjjjbc;W;qb9Rgs8Kjjjjbcbhzascxfcbc;Kbz:ojjjb8AdnabaeSmbabaeadcdtz:njjjb8AkdndnamcdGmbascxfhHcbhOxekasalcrfci4gecbyd:m:jjjbHjjjjbbgABdxasceBd2aAcbaez:ojjjbhCcbhlcbhednadTmbcbhlabheadhAinaCaeydbgXci4fgQaQRbbgQceaXcrGgXtV86bbaQcu7aX4ceGalfhlaeclfheaAcufgAmbkcualcdtalcFFFFi0EhekascCfhHasaecbyd:m:jjjbHjjjjbbgOBdzascdBd2alcd4alfhXcehAinaAgecethAaeaX6mbkcdhzcbhLascuaecdtgAaecFFFFi0Ecbyd:m:jjjbHjjjjbbgXBdCasciBd2aXcFeaAz:ojjjbhKdnadTmbaecufhYcbh8AindndnaKabaLcdtfgEydbgQc:v;t;h;Ev2aYGgXcdtfgCydbgAcuSmbceheinaOaAcdtfydbaQSmdaXaefhAaecefheaKaAaYGgXcdtfgCydbgAcu9hmbkkaOa8AcdtfaQBdbaCa8ABdba8AhAa8Acefh8AkaEaABdbaLcefgLad9hmbkkaKcbyd1:jjjbH:bjjjbbascdBd2kcbh3aHcualcefgecdtaecFFFFi0Ecbyd:m:jjjbHjjjjbbg5Bdbasa5BdlasazceVgeBd2ascxfaecdtfcuadcitadcFFFFe0Ecbyd:m:jjjbHjjjjbbg8EBdbasa8EBdwasazcdfgeBd2asclfabadalcbz:cjjjbascxfaecdtfcualcdtgealcFFFFi0Eg8Fcbyd:m:jjjbHjjjjbbgABdbasazcifgXBd2ascxfaXcdtfa8Fcbyd:m:jjjbHjjjjbbgaBdbasazclVBd2aAaaaialavaOascxfz:djjjbalcbyd:m:jjjbHjjjjbbhCascxfasyd2ghcdtfaCBdbasahcefgXBd2ascxfaXcdtfa8Fcbyd:m:jjjbHjjjjbbgXBdbasahcdfgQBd2ascxfaQcdtfa8Fcbyd:m:jjjbHjjjjbbgQBdbasahcifggBd2aXcFeaez:ojjjbh8JaQcFeaez:ojjjbh8KdnalTmba8Ecwfh8Lindna5a3gQcefg3cdtfydbgKa5aQcdtgefydbgXSmbaKaX9Rhza8EaXcitfhHa8Kaefh8Ma8JaefhEcbhYindndnaHaYcitfydbg8AaQ9hmbaEaQBdba8MaQBdbxekdna5a8Acdtg8NfgeclfydbgXaeydbgeSmba8EaecitgKfydbaQSmeaXae9Rhyaecu7aXfhLa8LaKfhXcbheinaLaeSmeaecefheaXydbhKaXcwfhXaKaQ9hmbkaeay6meka8Ka8NfgeaQa8AaeydbcuSEBdbaEa8AaQaEydbcuSEBdbkaYcefgYaz9hmbkka3al9hmbkaAhXaahQa8KhKa8JhYcbheindndnaeaXydbg8A9hmbdnaeaQydbg8A9hmbaYydbh8AdnaKydbgLcu9hmba8Acu9hmbaCaefcb86bbxikaCaefhEdnaeaLSmbaea8ASmbaEce86bbxikaEcl86bbxdkdnaeaaa8AcdtgLfydb9hmbdnaKydbgEcuSmbaeaESmbaYydbgzcuSmbaeazSmba8KaLfydbgHcuSmbaHa8ASmba8JaLfydbgLcuSmbaLa8ASmbdnaAaEcdtfydbg8AaAaLcdtfydb9hmba8AaAazcdtfydbgLSmbaLaAaHcdtfydb9hmbaCaefcd86bbxlkaCaefcl86bbxikaCaefcl86bbxdkaCaefcl86bbxekaCaefaCa8AfRbb86bbkaXclfhXaQclfhQaKclfhKaYclfhYalaecefge9hmbkdnaqTmbdndnaOTmbaOheaAhXalhQindnaqaeydbfRbbTmbaCaXydbfcl86bbkaeclfheaXclfhXaQcufgQmbxdkkaAhealhXindnaqRbbTmbaCaeydbfcl86bbkaqcefhqaeclfheaXcufgXmbkkaAhealhQaChXindnaCaeydbfRbbcl9hmbaXcl86bbkaeclfheaXcefhXaQcufgQmbkkamceGTmbaChealhXindnaeRbbce9hmbaecl86bbkaecefheaXcufgXmbkkascxfagcdtfcualcx2alc;v:Q;v:Qe0Ecbyd:m:jjjbHjjjjbbg3BdbasahclfgHBd2a3aialavaOz:ejjjbh8PdndnaDmbcbhgcbh8Lxekcbh8LawhecbhXindnaeIdbJbbbb9ETmbasc;Wbfa8LcdtfaXBdba8Lcefh8LkaeclfheaDaXcefgX9hmbkascxfaHcdtfcua8Lal2gecdtaecFFFFi0Ecbyd:m:jjjbHjjjjbbggBdbasahcvfgHBd2alTmba8LTmbarcd4hEdnaOTmba8Lcdthzcbh8AaghLinaoaOa8AcdtfydbaE2cdtfhYasc;WbfheaLhXa8LhQinaXaYaeydbcdtgKfIdbawaKfIdbNUdbaeclfheaXclfhXaQcufgQmbkaLazfhLa8Acefg8Aal9hmbxdkka8Lcdthzcbh8AaghLinaoa8AaE2cdtfhYasc;WbfheaLhXa8LhQinaXaYaeydbcdtgKfIdbawaKfIdbNUdbaeclfheaXclfhXaQcufgQmbkaLazfhLa8Acefg8Aal9hmbkkascxfaHcdtfcualc8S2gealc;D;O;f8U0EgQcbyd:m:jjjbHjjjjbbgXBdbasaHcefgKBd2aXcbaez:ojjjbhqdndndna8LTmbascxfaKcdtfaQcbyd:m:jjjbHjjjjbbgvBdbasaHcdfgXBd2avcbaez:ojjjb8AascxfaXcdtfcua8Lal2gecltgXaecFFFFb0Ecbyd:m:jjjbHjjjjbbgiBdbasaHcifBd2aicbaXz:ojjjb8AadmexdkcbhvcbhiadTmekcbhYabhXindna3aXclfydbg8Acx2fgeIdba3aXydbgLcx2fgQIdbgI:tg8Ra3aXcwfydbgEcx2fgKIdlaQIdlg8S:tgRNaKIdbaI:tg8UaeIdla8S:tg8VN:tg8Wa8WNa8VaKIdwaQIdwg8X:tg8YNaRaeIdwa8X:tg8VN:tgRaRNa8Va8UNa8Ya8RN:tg8Ra8RNMM:rg8UJbbbb9ETmba8Wa8U:vh8Wa8Ra8U:vh8RaRa8U:vhRkaqaAaLcdtfydbc8S2fgeaRa8U:rg8UaRNNg8VaeIdbMUdbaea8Ra8Ua8RNg8ZNg8YaeIdlMUdlaea8Wa8Ua8WNg80Ng81aeIdwMUdwaea8ZaRNg8ZaeIdxMUdxaea80aRNgBaeIdzMUdzaea80a8RNg80aeIdCMUdCaeaRa8Ua8Wa8XNaRaINa8Sa8RNMM:mg8SNgINgRaeIdKMUdKaea8RaINg8RaeId3MUd3aea8WaINg8WaeIdaMUdaaeaIa8SNgIaeId8KMUd8Kaea8UaeIdyMUdyaqaAa8Acdtfydbc8S2fgea8VaeIdbMUdbaea8YaeIdlMUdlaea81aeIdwMUdwaea8ZaeIdxMUdxaeaBaeIdzMUdzaea80aeIdCMUdCaeaRaeIdKMUdKaea8RaeId3MUd3aea8WaeIdaMUdaaeaIaeId8KMUd8Kaea8UaeIdyMUdyaqaAaEcdtfydbc8S2fgea8VaeIdbMUdbaea8YaeIdlMUdlaea81aeIdwMUdwaea8ZaeIdxMUdxaeaBaeIdzMUdzaea80aeIdCMUdCaeaRaeIdKMUdKaea8RaeId3MUd3aea8WaeIdaMUdaaeaIaeId8KMUd8Kaea8UaeIdyMUdyaXcxfhXaYcifgYad6mbkcbhzabhLinabazcdtfh8AcbhXinaCa8AaXc;a1jjbfydbcdtfydbgQfRbbhedndnaCaLaXfydbgKfRbbgYc99fcFeGcpe0mbaec99fcFeGc;:e6mekdnaYcufcFeGce0mba8JaKcdtfydbaQ9hmekdnaecufcFeGce0mba8KaQcdtfydbaK9hmekdnaYcv2aefc:G1jjbfRbbTmbaAaQcdtfydbaAaKcdtfydb0mekJbbacJbbacJbbjZaecFeGceSEaYceSEh80dna3a8AaXc;e1jjbfydbcdtfydbcx2fgeIdwa3aKcx2fgYIdwg8S:tg8Wa3aQcx2fgEIdwa8S:tgRaRNaEIdbaYIdbg8X:tg8Ra8RNaEIdlaYIdlg8V:tg8Ua8UNMMgINa8WaRNaeIdba8X:tg81a8RNa8UaeIdla8V:tg8ZNMMg8YaRN:tg8Wa8WNa81aINa8Ya8RN:tgRaRNa8ZaINa8Ya8UN:tg8Ra8RNMM:rg8UJbbbb9ETmba8Wa8U:vh8Wa8Ra8U:vh8RaRa8U:vhRkaqaAaKcdtfydbc8S2fgeaRa80aI:rNg8UaRNNg8YaeIdbMUdbaea8Ra8Ua8RNg80Ng81aeIdlMUdlaea8Wa8Ua8WNgINg8ZaeIdwMUdwaea80aRNg80aeIdxMUdxaeaIaRNgBaeIdzMUdzaeaIa8RNg83aeIdCMUdCaeaRa8Ua8Wa8SNaRa8XNa8Va8RNMM:mg8SNgINgRaeIdKMUdKaea8RaINg8RaeId3MUd3aea8WaINg8WaeIdaMUdaaeaIa8SNgIaeId8KMUd8Kaea8UaeIdyMUdyaqaAaQcdtfydbc8S2fgea8YaeIdbMUdbaea81aeIdlMUdlaea8ZaeIdwMUdwaea80aeIdxMUdxaeaBaeIdzMUdzaea83aeIdCMUdCaeaRaeIdKMUdKaea8RaeId3MUd3aea8WaeIdaMUdaaeaIaeId8KMUd8Kaea8UaeIdyMUdykaXclfgXcx9hmbkaLcxfhLazcifgzad6mbka8LTmbcbhLinJbbbbh8Xa3abaLcdtfgeclfydbgEcx2fgXIdwa3aeydbgzcx2fgQIdwg8Z:tg8Ra8RNaXIdbaQIdbgB:tg8Wa8WNaXIdlaQIdlg83:tg8Ua8UNMMg80a3aecwfydbgHcx2fgeIdwa8Z:tgINa8Ra8RaINa8WaeIdbaB:tg8SNa8UaeIdla83:tg8VNMMgRN:tJbbbbJbbjZa80aIaINa8Sa8SNa8Va8VNMMg81NaRaRN:tg8Y:va8YJbbbb9BEg8YNhUa81a8RNaIaRN:ta8YNh85a80a8VNa8UaRN:ta8YNh86a81a8UNa8VaRN:ta8YNh87a80a8SNa8WaRN:ta8YNh88a81a8WNa8SaRN:ta8YNh89a8Wa8VNa8Sa8UN:tgRaRNa8UaINa8Va8RN:tgRaRNa8Ra8SNaIa8WN:tgRaRNMM:rJbbbZNhRagaza8L2gwcdtfhXagaHa8L2g8NcdtfhQagaEa8L2g5cdtfhKa8Z:mh8:a83:mhZaB:mhncbhYa8Lh8AJbbbbh8VJbbbbh8YJbbbbh80Jbbbbh81Jbbbbh8ZJbbbbhBJbbbbh83JbbbbhcJbbbbh9cinasc;WbfaYfgecwfaRa85aKIdbaXIdbgI:tg8UNaUaQIdbaI:tg8SNMg8RNUdbaeclfaRa87a8UNa86a8SNMg8WNUdbaeaRa89a8UNa88a8SNMg8UNUdbaecxfaRa8:a8RNaZa8WNaIana8UNMMMgINUdbaRa8Ra8WNNa81Mh81aRa8Ra8UNNa8ZMh8ZaRa8Wa8UNNaBMhBaRaIaINNa8XMh8XaRa8RaINNa8VMh8VaRa8WaINNa8YMh8YaRa8UaINNa80Mh80aRa8Ra8RNNa83Mh83aRa8Wa8WNNacMhcaRa8Ua8UNNa9cMh9caXclfhXaKclfhKaQclfhQaYczfhYa8Acufg8Ambkavazc8S2fgea9caeIdbMUdbaeacaeIdlMUdlaea83aeIdwMUdwaeaBaeIdxMUdxaea8ZaeIdzMUdzaea81aeIdCMUdCaea80aeIdKMUdKaea8YaeId3MUd3aea8VaeIdaMUdaaea8XaeId8KMUd8KaeaRaeIdyMUdyavaEc8S2fgea9caeIdbMUdbaeacaeIdlMUdlaea83aeIdwMUdwaeaBaeIdxMUdxaea8ZaeIdzMUdzaea81aeIdCMUdCaea80aeIdKMUdKaea8YaeId3MUd3aea8VaeIdaMUdaaea8XaeId8KMUd8KaeaRaeIdyMUdyavaHc8S2fgea9caeIdbMUdbaeacaeIdlMUdlaea83aeIdwMUdwaeaBaeIdxMUdxaea8ZaeIdzMUdzaea81aeIdCMUdCaea80aeIdKMUdKaea8YaeId3MUd3aea8VaeIdaMUdaaea8XaeId8KMUd8KaeaRaeIdyMUdyaiawcltfh8AcbhXa8LhKina8AaXfgeasc;WbfaXfgQIdbaeIdbMUdbaeclfgYaQclfIdbaYIdbMUdbaecwfgYaQcwfIdbaYIdbMUdbaecxfgeaQcxfIdbaeIdbMUdbaXczfhXaKcufgKmbkaia5cltfh8AcbhXa8LhKina8AaXfgeasc;WbfaXfgQIdbaeIdbMUdbaeclfgYaQclfIdbaYIdbMUdbaecwfgYaQcwfIdbaYIdbMUdbaecxfgeaQcxfIdbaeIdbMUdbaXczfhXaKcufgKmbkaia8Ncltfh8AcbhXa8LhKina8AaXfgeasc;WbfaXfgQIdbaeIdbMUdbaeclfgYaQclfIdbaYIdbMUdbaecwfgYaQcwfIdbaYIdbMUdbaecxfgeaQcxfIdbaeIdbMUdbaXczfhXaKcufgKmbkaLcifgLad6mbkkcbhQdndnamcwGgJmbJbbbbh8Vcbh9ecbhocbhhxekcbh9ea8Fcbyd:m:jjjbHjjjjbbhhascxfasyd2gecdtfahBdbasaecefgXBd2ascxfaXcdtfcuahalabadaAz:fjjjbgKcltaKcjjjjiGEcbyd:m:jjjbHjjjjbbgoBdbasaecdfBd2aoaKaha3alz:gjjjbJFFuuh8VaKTmbaoheaKhXinaeIdbgRa8Va8VaR9EEh8VaeclfheaXcufgXmbkaKh9ekasydlhTdnalTmbaTclfheaTydbhKaChXalhYcbhQincbaeydbg8AaK9RaXRbbcpeGEaQfhQaXcefhXaeclfhea8AhKaYcufgYmbkaQce4hQkcuadaQ9RcifgScx2aSc;v:Q;v:Qe0Ecbyd:m:jjjbHjjjjbbhDascxfasyd2g9hcdtfaDBdbasa9hcefgeBd2ascxfaecdtfcuaScdtaScFFFFi0Ecbyd:m:jjjbHjjjjbbgrBdbasa9hcdfgeBd2ascxfaecdtfa8Fcbyd:m:jjjbHjjjjbbgyBdbasa9hcifgeBd2ascxfaecdtfalcbyd:m:jjjbHjjjjbbg9iBdbasa9hclfg6Bd2axaxNa8PJbbjZamclGEgUaUN:vh9cJbbbbhcdnadak9nmbdnaSci6mba8Lclth9kaDcwfh0Jbbbbh83JbbbbhcinasclfabadalaAz:cjjjbabhzcbh8Ecbh8Finaba8FcdtfhHcbheindnaAazaefydbgQcdtgEfydbgYaAaHaec;q1jjbfydbcdtfydbgXcdtgwfydbg8ASmbaCaXfRbbgLcv2aCaQfRbbgKfc;G1jjbfRbbg5aKcv2aLfg8Nc;G1jjbfRbbg8MVcFeGTmbdna8AaY9nmba8Nc:G1jjbfRbbcFeGmekaKcufhYdnaKaL9hmbaYcFeGce0mba8JaEfydbaX9hmekdndnaKclSmbaLcl9hmekdnaYcFeGce0mba8JaEfydbaX9hmdkaLcufcFeGce0mba8KawfydbaQ9hmekaDa8Ecx2fgKaXaQa8McFeGgYEBdlaKaQaXaYEBdbaKaYa5Gcb9hBdwa8Ecefh8Ekaeclfgecx9hmbkdna8Fcifg8Fad9pmbazcxfhza8EcifaS9nmekka8ETmdcbhLinaqaAaDaLcx2fgKydbgYcdtgzfydbc8S2fgeIdwa3aKydlg8Acx2fgXIdwg8WNaeIdzaXIdbg8UNaeIdaMgRaRMMa8WNaeIdlaXIdlgINaeIdCa8WNaeId3MgRaRMMaINaeIdba8UNaeIdxaINaeIdKMgRaRMMa8UNaeId8KMMM:lhRJbbbbJbbjZaeIdyg8R:va8RJbbbb9BEh8RdndnaKydwgEmbJFFuuh8YxekJbbbbJbbjZaqaAa8Acdtfydbc8S2fgeIdyg8S:va8SJbbbb9BEaeIdwa3aYcx2fgXIdwg8SNaeIdzaXIdbg8XNaeIdaMg8Ya8YMMa8SNaeIdlaXIdlg8YNaeIdCa8SNaeId3Mg8Sa8SMMa8YNaeIdba8XNaeIdxa8YNaeIdKMg8Sa8SMMa8XNaeId8KMMM:lNh8Yka8RaRNh80dna8LTmbavaYc8S2fgQIdwa8WNaQIdza8UNaQIdaMgRaRMMa8WNaQIdlaINaQIdCa8WNaQId3MgRaRMMaINaQIdba8UNaQIdxaINaQIdKMgRaRMMa8UNaQId8KMMMhRaga8Aa8L2gHcdtfhXaiaYa8L2gwcltfheaQIdyh8Sa8LhQinaXIdbg8Ra8Ra8SNaecxfIdba8WaecwfIdbNa8UaeIdbNaIaeclfIdbNMMMg8Ra8RM:tNaRMhRaXclfhXaeczfheaQcufgQmbkdndnaEmbJbbbbh8Rxekava8Ac8S2fgQIdwa3aYcx2fgeIdwg8UNaQIdzaeIdbgINaQIdaMg8Ra8RMMa8UNaQIdlaeIdlg8SNaQIdCa8UNaQId3Mg8Ra8RMMa8SNaQIdbaINaQIdxa8SNaQIdKMg8Ra8RMMaINaQId8KMMMh8RagawcdtfhXaiaHcltfheaQIdyh8Xa8LhQinaXIdbg8Wa8Wa8XNaecxfIdba8UaecwfIdbNaIaeIdbNa8SaeclfIdbNMMMg8Wa8WM:tNa8RMh8RaXclfhXaeczfheaQcufgQmbka8R:lh8Rka80aR:lMh80a8Ya8RMh8YaCaYfRbbcd9hmbdna8Ka8Ja8Jazfydba8ASEaaazfydbgHcdtfydbgzcu9hmbaaa8AcdtfydbhzkavaHc8S2fgQIdwa3azcx2fgeIdwg8WNaQIdzaeIdbg8UNaQIdaMgRaRMMa8WNaQIdlaeIdlgINaQIdCa8WNaQId3MgRaRMMaINaQIdba8UNaQIdxaINaQIdKMgRaRMMa8UNaQId8KMMMhRagaza8L2gwcdtfhXaiaHa8L2g8NcltfheaQIdyh8Sa8LhQinaXIdbg8Ra8Ra8SNaecxfIdba8WaecwfIdbNa8UaeIdbNaIaeclfIdbNMMMg8Ra8RM:tNaRMhRaXclfhXaeczfheaQcufgQmbkdndnaEmbJbbbbh8Rxekavazc8S2fgQIdwa3aHcx2fgeIdwg8UNaQIdzaeIdbgINaQIdaMg8Ra8RMMa8UNaQIdlaeIdlg8SNaQIdCa8UNaQId3Mg8Ra8RMMa8SNaQIdbaINaQIdxa8SNaQIdKMg8Ra8RMMaINaQId8KMMMh8Raga8NcdtfhXaiawcltfheaQIdyh8Xa8LhQinaXIdbg8Wa8Wa8XNaecxfIdba8UaecwfIdbNaIaeIdbNa8SaeclfIdbNMMMg8Wa8WM:tNa8RMh8RaXclfhXaeczfheaQcufgQmbka8R:lh8Rka80aR:lMh80a8Ya8RMh8YkaKa80a8Ya80a8Y9FgeEUdwaKa8AaYaeaETVgeEBdlaKaYa8AaeEBdbaLcefgLa8E9hmbkasc;Wbfcbcj;qbz:ojjjb8Aa0hea8EhXinasc;WbfaeydbcA4cF8FGgQcFAaQcFA6EcdtfgQaQydbcefBdbaecxfheaXcufgXmbkcbhecbhXinasc;WbfaefgQydbhKaQaXBdbaKaXfhXaeclfgecj;qb9hmbkcbhea0hXinasc;WbfaXydbcA4cF8FGgQcFAaQcFA6EcdtfgQaQydbgQcefBdbaraQcdtfaeBdbaXcxfhXa8Eaecefge9hmbkadak9RgQci9Uh9mdnalTmbcbheayhXinaXaeBdbaXclfhXalaecefge9hmbkkcbh9na9icbalz:ojjjbh8FaQcO9Uh9oa9mce4h9pasydwh9qcbh8Mcbh5dninaDara5cdtfydbcx2fg8NIdwgRa9c9Emea8Ma9m9pmeJFFuuh8Rdna9pa8E9pmbaDara9pcdtfydbcx2fIdwJbb;aZNh8RkdnaRa8R9ETmbaRac9ETmba8Ma9o0mdkdna8FaAa8NydlgHcdtg9rfydbgKfg9sRbba8FaAa8Nydbgzcdtg9tfydbgefg9uRbbVmbaCazfRbbh9vdnaTaecdtfgXclfydbgQaXydbgXSmbaQaX9RhYa3aKcx2fhLa3aecx2fhEa9qaXcitfhecbhXcehwdnindnayaeydbcdtfydbgQaKSmbayaeclfydbcdtfydbg8AaKSmbaQa8ASmba3a8Acx2fg8AIdba3aQcx2fgQIdbg8W:tgRaEIdlaQIdlg8U:tg8XNaEIdba8W:tg8Ya8AIdla8U:tg8RN:tgIaRaLIdla8U:tg80NaLIdba8W:tg81a8RN:tg8UNa8RaEIdwaQIdwg8S:tg8ZNa8Xa8AIdwa8S:tg8WN:tg8Xa8RaLIdwa8S:tgBNa80a8WN:tg8RNa8Wa8YNa8ZaRN:tg8Sa8Wa81NaBaRN:tgRNMMaIaINa8Xa8XNa8Sa8SNMMa8Ua8UNa8Ra8RNaRaRNMMN:rJbbj8:N9FmdkaecwfheaXcefgXaY6hwaYaX9hmbkkawceGTmba9pcefh9pxekdndndndna9vc9:fPdebdkazheinayaecdtgefaHBdbaaaefydbgeaz9hmbxikkdna8Ka8Ja8Ja9tfydbaHSEaaa9tfydbgzcdtfydbgecu9hmbaaa9rfydbhekaya9tfaHBdbaehHkayazcdtfaHBdbka9uce86bba9sce86bba8NIdwgRacacaR9DEhca9ncefh9ncecda9vceSEa8Mfh8Mka5cefg5a8E9hmbkka9nTmddnalTmbcbh8AcbhEindnayaEcdtgefydbgQaESmbaAaQcdtfydbhzdnaEaAaefydb9hgHmbaqazc8S2fgeaqaEc8S2fgXIdbaeIdbMUdbaeaXIdlaeIdlMUdlaeaXIdwaeIdwMUdwaeaXIdxaeIdxMUdxaeaXIdzaeIdzMUdzaeaXIdCaeIdCMUdCaeaXIdKaeIdKMUdKaeaXId3aeId3MUd3aeaXIdaaeIdaMUdaaeaXId8KaeId8KMUd8KaeaXIdyaeIdyMUdyka8LTmbavaQc8S2fgeavaEc8S2gwfgXIdbaeIdbMUdbaeaXIdlaeIdlMUdlaeaXIdwaeIdwMUdwaeaXIdxaeIdxMUdxaeaXIdzaeIdzMUdzaeaXIdCaeIdCMUdCaeaXIdKaeIdKMUdKaeaXId3aeId3MUd3aeaXIdaaeIdaMUdaaeaXId8KaeId8KMUd8KaeaXIdyaeIdyMUdya9kaQ2hLaihXa8LhKinaXaLfgeaXa8AfgQIdbaeIdbMUdbaeclfgYaQclfIdbaYIdbMUdbaecwfgYaQcwfIdbaYIdbMUdbaecxfgeaQcxfIdbaeIdbMUdbaXczfhXaKcufgKmbkaHmbJbbbbJbbjZaqawfgeIdygR:vaRJbbbb9BEaeIdwa3azcx2fgXIdwgRNaeIdzaXIdbg8RNaeIdaMg8Wa8WMMaRNaeIdlaXIdlg8WNaeIdCaRNaeId3MgRaRMMa8WNaeIdba8RNaeIdxa8WNaeIdKMgRaRMMa8RNaeId8KMMM:lNgRa83a83aR9DEh83ka8Aa9kfh8AaEcefgEal9hmbkcbhXa8JheindnaeydbgQcuSmbdnaXayaQcdtgKfydbgQ9hmbcuhQa8JaKfydbgKcuSmbayaKcdtfydbhQkaeaQBdbkaeclfhealaXcefgX9hmbkcbhXa8KheindnaeydbgQcuSmbdnaXayaQcdtgKfydbgQ9hmbcuhQa8KaKfydbgKcuSmbayaKcdtfydbhQkaeaQBdbkaeclfhealaXcefgX9hmbkka83aca8LEh83cbhKabhecbhYindnayaeydbcdtfydbgXayaeclfydbcdtfydbgQSmbaXayaecwfydbcdtfydbg8ASmbaQa8ASmbabaKcdtfgLaXBdbaLcwfa8ABdbaLclfaQBdbaKcifhKkaecxfheaYcifgYad6mbkdndnaJTmbaKak9nmba8Va839FTmbcbhdabhecbhXindnaoahaeydbgQcdtfydbcdtfIdba839ETmbabadcdtfgYaQBdbaYclfaeclfydbBdbaYcwfaecwfydbBdbadcifhdkaecxfheaXcifgXaK6mbkJFFuuh8Va9eTmeaohea9ehXJFFuuhRinaeIdbg8RaRaRa8R9EEg8WaRa8Ra839EgQEhRa8Wa8VaQEh8VaeclfheaXcufgXmbxdkkaKhdkadak0mbxdkkasclfabadalaAz:cjjjbkdndnadak0mbadhXxekdnaJmbadhXxekdna8Va9c9FmbadhXxekina8VJbb;aZNgRa9caRa9c9DEh8WJbbbbhRdna9eTmbaohea9ehAinaeIdbg8RaRa8Ra8W9FEaRa8RaR9EEhRaeclfheaAcufgAmbkkcbhXabhecbhAindnaoahaeydbgQcdtfydbcdtfIdba8W9ETmbabaXcdtfgKaQBdbaKclfaeclfydbBdbaKcwfaecwfydbBdbaXcifhXkaecxfheaAcifgAad6mbkJFFuuh8Vdna9eTmbaohea9ehAJFFuuh8RinaeIdbg8Ua8Ra8Ra8U9EEgIa8Ra8Ua8W9EgQEh8RaIa8VaQEh8VaeclfheaAcufgAmbkkdnaXad9hmbadhXxdkaRacacaR9DEhcaXak9nmeaXhda8Va9c9FmbkkdnamcjjjjlGTmbaOmbaXTmbcbh8AabheinaCaeydbgKfRbbc3thLaecwfgEydbhAdndna8JaKcdtgHfydbaeclfgzydbgQSmbcbhYa8KaQcdtfydbaK9hmekcjjjj94hYkaeaLaYVaKVBdbaCaQfRbbc3thLdndna8JaQcdtfydbaASmbcbhYa8KaAcdtfydbaQ9hmekcjjjj94hYkazaLaYVaQVBdbaCaAfRbbc3thYdndna8JaAcdtfydbaKSmbcbhQa8KaHfydbaA9hmekcjjjj94hQkaEaYaQVaAVBdbaecxfhea8Acifg8AaX6mbkkdnaOTmbaXTmbaXheinabaOabydbcdtfydbBdbabclfhbaecufgembkkdnaPTmbaPaUac:rNUdbka9hcdtascxffcxfhednina6Tmeaeydbcbyd1:jjjbH:bjjjbbaec98fhea6cufh6xbkkasc;W;qbf8KjjjjbaXk;Yieouabydlhvabydbclfcbaicdtz:ojjjbhoadci9UhrdnadTmbdnalTmbaehwadhDinaoalawydbcdtfydbcdtfgqaqydbcefBdbawclfhwaDcufgDmbxdkkaehwadhDinaoawydbcdtfgqaqydbcefBdbawclfhwaDcufgDmbkkdnaiTmbcbhDaohwinawydbhqawaDBdbawclfhwaqaDfhDaicufgimbkkdnadci6mbinaecwfydbhwaeclfydbhDaeydbhidnalTmbalawcdtfydbhwalaDcdtfydbhDalaicdtfydbhikavaoaicdtfgqydbcitfaDBdbavaqydbcitfawBdlaqaqydbcefBdbavaoaDcdtfgqydbcitfawBdbavaqydbcitfaiBdlaqaqydbcefBdbavaoawcdtfgwydbcitfaiBdbavawydbcitfaDBdlawawydbcefBdbaecxfhearcufgrmbkkabydbcbBdbk:todDue99aicd4aifhrcehwinawgDcethwaDar6mbkcuaDcdtgraDcFFFFi0Ecbyd:m:jjjbHjjjjbbhwaoaoyd9GgqcefBd9GaoaqcdtfawBdbawcFearz:ojjjbhkdnaiTmbalcd4hlaDcufhxcbhminamhDdnavTmbavamcdtfydbhDkcbadaDal2cdtfgDydlgwawcjjjj94SEgwcH4aw7c:F:b:DD2cbaDydbgwawcjjjj94SEgwcH4aw7c;D;O:B8J27cbaDydwgDaDcjjjj94SEgDcH4aD7c:3F;N8N27axGhwamcdthPdndndnavTmbakawcdtfgrydbgDcuSmeadavaPfydbal2cdtfgsIdbhzcehqinaqhrdnadavaDcdtfydbal2cdtfgqIdbaz9CmbaqIdlasIdl9CmbaqIdwasIdw9BmlkarcefhqakawarfaxGgwcdtfgrydbgDcu9hmbxdkkakawcdtfgrydbgDcuSmbadamal2cdtfgsIdbhzcehqinaqhrdnadaDal2cdtfgqIdbaz9CmbaqIdlasIdl9CmbaqIdwasIdw9BmikarcefhqakawarfaxGgwcdtfgrydbgDcu9hmbkkaramBdbamhDkabaPfaDBdbamcefgmai9hmbkkakcbyd1:jjjbH:bjjjbbaoaoyd9GcufBd9GdnaeTmbaiTmbcbhDaehwinawaDBdbawclfhwaiaDcefgD9hmbkcbhDaehwindnaDabydbgrSmbawaearcdtfgrydbBdbaraDBdbkawclfhwabclfhbaiaDcefgD9hmbkkk;Qodvuv998Jjjjjbca9Rgvczfcwfcbyd11jjbBdbavcb8Pdj1jjb83izavcwfcbydN1jjbBdbavcb8Pd:m1jjb83ibdnadTmbaicd4hodnabmbdnalTmbcbhrinaealarcdtfydbao2cdtfhwcbhiinavczfaifgDawaifIdbgqaDIdbgkakaq9EEUdbavaifgDaqaDIdbgkakaq9DEUdbaiclfgicx9hmbkarcefgrad9hmbxikkaocdthrcbhwincbhiinavczfaifgDaeaifIdbgqaDIdbgkakaq9EEUdbavaifgDaqaDIdbgkakaq9DEUdbaiclfgicx9hmbkaearfheawcefgwad9hmbxdkkdnalTmbcbhrinabarcx2fgiaealarcdtfydbao2cdtfgwIdbUdbaiawIdlUdlaiawIdwUdwcbhiinavczfaifgDawaifIdbgqaDIdbgkakaq9EEUdbavaifgDaqaDIdbgkakaq9DEUdbaiclfgicx9hmbkarcefgrad9hmbxdkkaocdthlcbhraehwinabarcx2fgiaearao2cdtfgDIdbUdbaiaDIdlUdlaiaDIdwUdwcbhiinavczfaifgDawaifIdbgqaDIdbgkakaq9EEUdbavaifgDaqaDIdbgkakaq9DEUdbaiclfgicx9hmbkawalfhwarcefgrad9hmbkkJbbbbavIdbavIdzgk:tgqaqJbbbb9DEgqavIdlavIdCgx:tgmamaq9DEgqavIdwavIdKgm:tgPaPaq9DEhPdnabTmbadTmbJbbbbJbbjZaP:vaPJbbbb9BEhqinabaqabIdbak:tNUdbabclfgvaqavIdbax:tNUdbabcwfgvaqavIdbam:tNUdbabcxfhbadcufgdmbkkaPk:ZlewudnaeTmbcbhvabhoinaoavBdbaoclfhoaeavcefgv9hmbkkdnaiTmbcbhrinadarcdtfhwcbhDinalawaDcdtgvc;a1jjbfydbcdtfydbcdtfydbhodnabalawavfydbcdtfydbgqcdtfgkydbgvaqSmbinakabavgqcdtfgxydbgvBdbaxhkaqav9hmbkkdnabaocdtfgkydbgvaoSmbinakabavgocdtfgxydbgvBdbaxhkaoav9hmbkkdnaqaoSmbabaqaoaqao0Ecdtfaqaoaqao6EBdbkaDcefgDci9hmbkarcifgrai6mbkkdnaembcbskcbhxindnalaxcdtgvfydbax9hmbaxhodnabavfgDydbgvaxSmbaDhqinaqabavgocdtfgkydbgvBdbakhqaoav9hmbkkaDaoBdbkaxcefgxae9hmbkcbhvabhocbhkindndnavalydbgq9hmbdnavaoydbgq9hmbaoakBdbakcefhkxdkaoabaqcdtfydbBdbxekaoabaqcdtfydbBdbkaoclfhoalclfhlaeavcefgv9hmbkakk;Jiilud99duabcbaecltz:ojjjbhvdnalTmbadhoaihralhwinarcwfIdbhDarclfIdbhqavaoydbcltfgkarIdbakIdbMUdbakclfgxaqaxIdbMUdbakcwfgxaDaxIdbMUdbakcxfgkakIdbJbbjZMUdbaoclfhoarcxfhrawcufgwmbkkdnaeTmbavhraehkinarcxfgoIdbhDaocbBdbararIdbJbbbbJbbjZaD:vaDJbbbb9BEgDNUdbarclfgoaDaoIdbNUdbarcwfgoaDaoIdbNUdbarczfhrakcufgkmbkkdnalTmbinavadydbcltfgrcxfgkaicwfIdbarcwfIdb:tgDaDNaiIdbarIdb:tgDaDNaiclfIdbarclfIdb:tgDaDNMMgDakIdbgqaqaD9DEUdbadclfhdaicxfhialcufglmbkkdnaeTmbavcxfhrinabarIdbUdbarczfhrabclfhbaecufgembkkk8MbabaeadaialavcbcbcbcbcbaoarawaDz:bjjjbk8MbabaeadaialavaoarawaDaqakaxamaPz:bjjjbk:DCoDud99rue99iul998Jjjjjbc;Wb9Rgw8KjjjjbdndnarmbcbhDxekawcxfcbc;Kbz:ojjjb8Aawcuadcx2adc;v:Q;v:Qe0Ecbyd:m:jjjbHjjjjbbgqBdxawceBd2aqaeadaicbz:ejjjb8AawcuadcdtadcFFFFi0Egkcbyd:m:jjjbHjjjjbbgxBdzawcdBd2adcd4adfhmceheinaegicetheaiam6mbkcbhPawcuaicdtgsaicFFFFi0Ecbyd:m:jjjbHjjjjbbgzBdCawciBd2dndnar:ZgH:rJbbbZMgO:lJbbb9p9DTmbaO:Ohexekcjjjj94hekaicufhAc:bwhmcbhCadhXcbhQinaChLaeamgKcufaeaK9iEaPgDcefaeaD9kEhYdndnadTmbaYcuf:YhOaqhiaxheadhmindndnaiIdbaONJbbbZMg8A:lJbbb9p9DTmba8A:OhCxekcjjjj94hCkaCcCthCdndnaiclfIdbaONJbbbZMg8A:lJbbb9p9DTmba8A:OhExekcjjjj94hEkaEcqtaCVhCdndnaicwfIdbaONJbbbZMg8A:lJbbb9p9DTmba8A:OhExekcjjjj94hEkaeaCaEVBdbaicxfhiaeclfheamcufgmmbkazcFeasz:ojjjbh3cbh5cbhPindna3axaPcdtfydbgCcm4aC7c:v;t;h;Ev2gics4ai7aAGgmcdtfgEydbgecuSmbaeaCSmbcehiina3amaifaAGgmcdtfgEydbgecuSmeaicefhiaeaC9hmbkkaEaCBdba5aecuSfh5aPcefgPad9hmbxdkkazcFeasz:ojjjb8Acbh5kaDaYa5ar0giEhPaLa5aiEhCdna5arSmbaYaKaiEgmaP9Rcd9imbdndnaQcl0mbdnaX:ZgOaL:Zg8A:taY:Yg8EaD:Y:tg8Fa8EaK:Y:tgaa5:ZghaH:tNNNaOaH:taaNa8Aah:tNa8AaH:ta8FNahaO:tNM:va8EMJbbbZMgO:lJbbb9p9DTmbaO:Ohexdkcjjjj94hexekaPamfcd9Theka5aXaiEhXaQcefgQcs9hmekkdndnaCmbcihicbhDxekcbhiawakcbyd:m:jjjbHjjjjbbg5BdKawclBd2aPcuf:Yh8AdndnadTmbaqhiaxheadhmindndnaiIdba8ANJbbbZMgO:lJbbb9p9DTmbaO:OhCxekcjjjj94hCkaCcCthCdndnaiclfIdba8ANJbbbZMgO:lJbbb9p9DTmbaO:OhExekcjjjj94hEkaEcqtaCVhCdndnaicwfIdba8ANJbbbZMgO:lJbbb9p9DTmbaO:OhExekcjjjj94hEkaeaCaEVBdbaicxfhiaeclfheamcufgmmbkazcFeasz:ojjjbh3cbhDcbhYindndndna3axaYcdtgKfydbgCcm4aC7c:v;t;h;Ev2gics4ai7aAGgmcdtfgEydbgecuSmbcehiinaxaecdtgefydbaCSmdamaifheaicefhia3aeaAGgmcdtfgEydbgecu9hmbkkaEaYBdbaDhiaDcefhDxeka5aefydbhika5aKfaiBdbaYcefgYad9hmbkcuaDc32giaDc;j:KM;jb0EhexekazcFeasz:ojjjb8AcbhDcbhekawaecbyd:m:jjjbHjjjjbbgeBd3awcvBd2aecbaiz:ojjjbhEavcd4hKdnadTmbdnalTmbaKcdth3a5hCaqhealhmadhAinaEaCydbc32fgiaeIdbaiIdbMUdbaiaeclfIdbaiIdlMUdlaiaecwfIdbaiIdwMUdwaiamIdbaiIdxMUdxaiamclfIdbaiIdzMUdzaiamcwfIdbaiIdCMUdCaiaiIdKJbbjZMUdKaCclfhCaecxfheama3fhmaAcufgAmbxdkka5hmaqheadhCinaEamydbc32fgiaeIdbaiIdbMUdbaiaeclfIdbaiIdlMUdlaiaecwfIdbaiIdwMUdwaiaiIdxJbbbbMUdxaiaiIdzJbbbbMUdzaiaiIdCJbbbbMUdCaiaiIdKJbbjZMUdKamclfhmaecxfheaCcufgCmbkkdnaDTmbaEhiaDheinaiaiIdbJbbbbJbbjZaicKfIdbgO:vaOJbbbb9BEgONUdbaiclfgmaOamIdbNUdbaicwfgmaOamIdbNUdbaicxfgmaOamIdbNUdbaiczfgmaOamIdbNUdbaicCfgmaOamIdbNUdbaic3fhiaecufgembkkcbhCawcuaDcdtgYaDcFFFFi0Egicbyd:m:jjjbHjjjjbbgeBdaawcoBd2awaicbyd:m:jjjbHjjjjbbg3Bd8KaecFeaYz:ojjjbhxdnadTmbJbbjZJbbjZa8A:vaPceSEaoNgOaONh8AaKcdthPalheina8Aaec;81jjbalEgmIdwaEa5ydbgAc32fgiIdC:tgOaONamIdbaiIdx:tgOaONamIdlaiIdz:tgOaONMMNaqcwfIdbaiIdw:tgOaONaqIdbaiIdb:tgOaONaqclfIdbaiIdl:tgOaONMMMhOdndnaxaAcdtgifgmydbcuSmba3aifIdbaO9ETmekamaCBdba3aifaOUdbka5clfh5aqcxfhqaeaPfheadaCcefgC9hmbkkabaxaYz:njjjb8AcrhikaicdthiinaiTmeaic98fgiawcxffydbcbyd1:jjjbH:bjjjbbxbkkawc;Wbf8KjjjjbaDk:Ydidui99ducbhi8Jjjjjbca9Rglczfcwfcbyd11jjbBdbalcb8Pdj1jjb83izalcwfcbydN1jjbBdbalcb8Pd:m1jjb83ibdndnaembJbbjFhvJbbjFhoJbbjFhrxekadcd4cdthwincbhdinalczfadfgDabadfIdbgvaDIdbgoaoav9EEUdbaladfgDavaDIdbgoaoav9DEUdbadclfgdcx9hmbkabawfhbaicefgiae9hmbkalIdwalIdK:thralIdlalIdC:thoalIdbalIdz:thvkJbbbbavavJbbbb9DEgvaoaoav9DEgvararav9DEk9DeeuabcFeaicdtz:ojjjbhlcbhbdnadTmbindnalaeydbcdtfgiydbcu9hmbaiabBdbabcefhbkaeclfheadcufgdmbkkabk9teiucbcbyd:q:jjjbgeabcifc98GfgbBd:q:jjjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;teeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk:3eedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdxaialBdwaialBdlaialBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabk9teiucbcbyd:q:jjjbgeabcrfc94GfgbBd:q:jjjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik9:eiuZbhedndncbyd:q:jjjbgdaecztgi9nmbcuheadai9RcFFifcz4nbcuSmekadhekcbabae9Rcifc98Gcbyd:q:jjjbfgdBd:q:jjjbdnadZbcztge9nmbadae9RcFFifcz4nb8Akkk:Iedbcjwk1eFFuuFFuuFFuuFFuFFFuFFFuFbbbbbbbbeeebeebebbeeebebbbbbebebbbbbbbbbebbbdbbbbbbbebbbebbbdbbbbbbbbbbbeeeeebebbebbebebbbeebbbbbbbbbbbbbbbbbbbbbc1Dkxebbbdbbb:GNbb",e=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var r,s=WebAssembly.instantiate(n(t),{}).then(function(p){r=p.instance,r.exports.__wasm_call_ctors()});function n(p){for(var f=new Uint8Array(p.length),m=0;m<p.length;++m){var h=p.charCodeAt(m);f[m]=h>96?h-97:h>64?h-39:h+4}for(var y=0,m=0;m<p.length;++m)f[y++]=f[m]<60?e[f[m]]:(f[m]-60)*64+f[++m];return f.buffer.slice(0,y)}function a(p){if(!p)throw new Error("Assertion failed")}function i(p){return new Uint8Array(p.buffer,p.byteOffset,p.byteLength)}function o(p,f,m){var h=r.exports.sbrk,y=h(f.length*4),v=h(m*4),x=new Uint8Array(r.exports.memory.buffer),M=i(f);x.set(M,y);var E=p(v,y,f.length,m);x=new Uint8Array(r.exports.memory.buffer);var T=new Uint32Array(m);new Uint8Array(T.buffer).set(x.subarray(v,v+m*4)),M.set(x.subarray(y,y+f.length*4)),h(y-h(0));for(var A=0;A<f.length;++A)f[A]=T[f[A]];return[T,E]}function c(p){for(var f=0,m=0;m<p.length;++m){var h=p[m];f=f<h?h:f}return f}function l(p,f,m,h,y,v,x,M,E){var T=r.exports.sbrk,A=T(4),_=T(m*4),I=T(y*v),R=T(m*4),N=new Uint8Array(r.exports.memory.buffer);N.set(i(h),I),N.set(i(f),R);var B=p(_,R,m,I,y,v,x,M,E,A);N=new Uint8Array(r.exports.memory.buffer);var O=new Uint32Array(B);i(O).set(N.subarray(_,_+B*4));var P=new Float32Array(1);return i(P).set(N.subarray(A,A+4)),T(A-T(0)),[O,P[0]]}function d(p,f,m,h,y,v,x,M,E,T,A,_,I){var R=r.exports.sbrk,N=R(4),B=R(m*4),O=R(y*v),P=R(y*M),F=R(E.length*4),K=R(m*4),$=T?R(y):0,W=new Uint8Array(r.exports.memory.buffer);W.set(i(h),O),W.set(i(x),P),W.set(i(E),F),W.set(i(f),K),T&&W.set(i(T),$);var J=p(B,K,m,O,y,v,P,M,F,E.length,$,A,_,I,N);W=new Uint8Array(r.exports.memory.buffer);var re=new Uint32Array(J);i(re).set(W.subarray(B,B+J*4));var ee=new Float32Array(1);return i(ee).set(W.subarray(N,N+4)),R(N-R(0)),[re,ee[0]]}function u(p,f,m,h){var y=r.exports.sbrk,v=y(m*h),x=new Uint8Array(r.exports.memory.buffer);x.set(i(f),v);var M=p(v,m,h);return y(v-y(0)),M}function b(p,f,m,h,y,v,x,M){var E=r.exports.sbrk,T=E(M*4),A=E(m*h),_=E(m*v),I=new Uint8Array(r.exports.memory.buffer);I.set(i(f),A),y&&I.set(i(y),_);var R=p(T,A,m,h,_,v,x,M);I=new Uint8Array(r.exports.memory.buffer);var N=new Uint32Array(R);return i(N).set(I.subarray(T,T+R*4)),E(T-E(0)),N}var g={LockBorder:1,Sparse:2,ErrorAbsolute:4,Prune:8,_InternalDebug:1<<30};return{ready:s,supported:!0,compactMesh:function(p){a(p instanceof Uint32Array||p instanceof Int32Array||p instanceof Uint16Array||p instanceof Int16Array),a(p.length%3==0);var f=p.BYTES_PER_ELEMENT==4?p:new Uint32Array(p);return o(r.exports.meshopt_optimizeVertexFetchRemap,f,c(p)+1)},simplify:function(p,f,m,h,y,v){a(p instanceof Uint32Array||p instanceof Int32Array||p instanceof Uint16Array||p instanceof Int16Array),a(p.length%3==0),a(f instanceof Float32Array),a(f.length%m==0),a(m>=3),a(h>=0&&h<=p.length),a(h%3==0),a(y>=0);for(var x=0,M=0;M<(v?v.length:0);++M)a(v[M]in g),x|=g[v[M]];var E=p.BYTES_PER_ELEMENT==4?p:new Uint32Array(p),T=l(r.exports.meshopt_simplify,E,p.length,f,f.length/m,m*4,h,y,x);return T[0]=p instanceof Uint32Array?T[0]:new p.constructor(T[0]),T},simplifyWithAttributes:function(p,f,m,h,y,v,x,M,E,T){a(p instanceof Uint32Array||p instanceof Int32Array||p instanceof Uint16Array||p instanceof Int16Array),a(p.length%3==0),a(f instanceof Float32Array),a(f.length%m==0),a(m>=3),a(h instanceof Float32Array),a(h.length%y==0),a(y>=0),a(x==null||x instanceof Uint8Array),a(x==null||x.length==f.length/m),a(M>=0&&M<=p.length),a(M%3==0),a(E>=0),a(Array.isArray(v)),a(y>=v.length),a(v.length<=32);for(var A=0;A<v.length;++A)a(v[A]>=0);for(var _=0,A=0;A<(T?T.length:0);++A)a(T[A]in g),_|=g[T[A]];var I=p.BYTES_PER_ELEMENT==4?p:new Uint32Array(p),R=d(r.exports.meshopt_simplifyWithAttributes,I,p.length,f,f.length/m,m*4,h,y*4,new Float32Array(v),x?new Uint8Array(x):null,M,E,_);return R[0]=p instanceof Uint32Array?R[0]:new p.constructor(R[0]),R},getScale:function(p,f){return a(p instanceof Float32Array),a(p.length%f==0),a(f>=3),u(r.exports.meshopt_simplifyScale,p,p.length/f,f*4)},simplifyPoints:function(p,f,m,h,y,v){return a(p instanceof Float32Array),a(p.length%f==0),a(f>=3),a(m>=0&&m<=p.length/f),h?(a(h instanceof Float32Array),a(h.length%y==0),a(y>=3),a(p.length/f==h.length/y),b(r.exports.meshopt_simplifyPoints,p,p.length/f,f*4,h,y*4,v,m)):b(r.exports.meshopt_simplifyPoints,p,p.length/f,f*4,void 0,0,0,m)}}})();var GI=(function(){var t="b9H79TebbbeVx9Geueu9Geub9Gbb9Giuuueu9Gmuuuuuuuuuuu9999eu9Gvuuuuueu9Gwuuuuuuuub9Gxuuuuuuuuuuuueu9Gkuuuuuuuuuu99eu9Gouuuuuub9Gruuuuuuub9GluuuubiOHdilvorwDqqkbiibeilve9Weiiviebeoweuec;G:Odkr:Yewo9TW9T9VV95dbH9F9F939H79T9F9J9H229F9Jt9VV7bb8A9TW79O9V9Wt9F9I919P29K9nW79O2Wt79c9V919U9KbeX9TW79O9V9Wt9F9I919P29K9nW79O2Wt7bo39TW79O9V9Wt9F9J9V9T9W91tWJ2917tWV9c9V919U9K7br39TW79O9V9Wt9F9J9V9T9W91tW9nW79O2Wt9c9V919U9K7bDL9TW79O9V9Wt9F9V9Wt9P9T9P96W9nW79O2Wtbql79IV9RbkDwebcekdsPq;Q9BHdbkIbabaec9:fgefcufae9Ugeabci9Uadfcufad9Ugbaeab0Ek:w8KDPue99eux99dui99euo99iu8Jjjjjbc:WD9Rgm8KjjjjbdndnalmbcbhPxekamc:Cwfcbc;Kbz:njjjb8Adndnalcb9imbaoal9nmbamcuaocdtaocFFFFi0Egscbyd;y1jjbHjjjjbbgzBd:CwamceBd;8wamascbyd;y1jjbHjjjjbbgHBd:GwamcdBd;8wamcualcdtalcFFFFi0Ecbyd;y1jjbHjjjjbbgOBd:KwamciBd;8waihsalhAinazasydbcdtfcbBdbasclfhsaAcufgAmbkaihsalhAinazasydbcdtfgCaCydbcefBdbasclfhsaAcufgAmbkaihsalhCcbhXindnazasydbcdtgQfgAydbcb9imbaHaQfaXBdbaAaAydbgQcjjjj94VBdbaQaXfhXkasclfhsaCcufgCmbkalci9UhLdnalci6mbcbhsaihAinaAcwfydbhCaAclfydbhXaHaAydbcdtfgQaQydbgQcefBdbaOaQcdtfasBdbaHaXcdtfgXaXydbgXcefBdbaOaXcdtfasBdbaHaCcdtfgCaCydbgCcefBdbaOaCcdtfasBdbaAcxfhAaLascefgs9hmbkkaihsalhAindnazasydbcdtgCfgXydbgQcu9kmbaXaQcFFFFrGgQBdbaHaCfgCaCydbaQ9RBdbkasclfhsaAcufgAmbxdkkamcuaocdtgsaocFFFFi0EgAcbyd;y1jjbHjjjjbbgzBd:CwamceBd;8wamaAcbyd;y1jjbHjjjjbbgHBd:GwamcdBd;8wamcualcdtalcFFFFi0Ecbyd;y1jjbHjjjjbbgOBd:KwamciBd;8wazcbasz:njjjbhXalci9UhLaihsalhAinaXasydbcdtfgCaCydbcefBdbasclfhsaAcufgAmbkdnaoTmbcbhsaHhAaXhCaohQinaAasBdbaAclfhAaCydbasfhsaCclfhCaQcufgQmbkkdnalci6mbcbhsaihAinaAcwfydbhCaAclfydbhQaHaAydbcdtfgKaKydbgKcefBdbaOaKcdtfasBdbaHaQcdtfgQaQydbgQcefBdbaOaQcdtfasBdbaHaCcdtfgCaCydbgCcefBdbaOaCcdtfasBdbaAcxfhAaLascefgs9hmbkkaoTmbcbhsaohAinaHasfgCaCydbaXasfydb9RBdbasclfhsaAcufgAmbkkamaLcbyd;y1jjbHjjjjbbgsBd:OwamclBd;8wascbaLz:njjjbhYamcuaLcK2alcjjjjd0Ecbyd;y1jjbHjjjjbbg8ABd:SwamcvBd;8wJbbbbhEdnalci6g3mbarcd4hKaihAa8AhsaLhrJbbbbh5inavaAclfydbaK2cdtfgCIdlh8EavaAydbaK2cdtfgXIdlhEavaAcwfydbaK2cdtfgQIdlh8FaCIdwhaaXIdwhhaQIdwhgasaCIdbg8JaXIdbg8KMaQIdbg8LMJbbnn:vUdbasclfaXIdlaCIdlMaQIdlMJbbnn:vUdbaQIdwh8MaCIdwh8NaXIdwhyascxfa8EaE:tg8Eagah:tggNa8FaE:tg8Faaah:tgaN:tgEJbbbbJbbjZa8Ja8K:tg8Ja8FNa8La8K:tg8Ka8EN:tghahNaEaENaaa8KNaga8JN:tgEaENMM:rg8K:va8KJbbbb9BEg8ENUdbasczfaEa8ENUdbascCfaha8ENUdbascwfa8Maya8NMMJbbnn:vUdba5a8KMh5aAcxfhAascKfhsarcufgrmbka5aL:Z:vJbbbZNhEkamcuaLcdtalcFFFF970Ecbyd;y1jjbHjjjjbbgCBd:WwamcoBd;8waEaq:ZNhEdna3mbcbhsaChAinaAasBdbaAclfhAaLascefgs9hmbkkaE:rhhcuh8PamcuaLcltalcFFFFd0Ecbyd;y1jjbHjjjjbbgIBd:0wamcrBd;8wcbaIa8AaCaLz:djjjb8AJFFuuhyJFFuuh8RJFFuuh8Sdnalci6gXmbJFFuuh8Sa8AhsaLhAJFFuuh8RJFFuuhyinascwfIdbgEayayaE9EEhyasclfIdbgEa8Ra8RaE9EEh8RasIdbgEa8Sa8SaE9EEh8SascKfhsaAcufgAmbkkahJbbbZNhgamaocetgscuaocu9kEcbyd;y1jjbHjjjjbbgABd:4waAcFeasz:njjjbhCdnaXmbcbhAJFFuuhEa8Ahscuh8PinascwfIdbay:tghahNasIdba8S:tghahNasclfIdba8R:tghahNMM:rghaEa8PcuSahaE9DVgXEhEaAa8PaXEh8PascKfhsaLaAcefgA9hmbkkamczfcbcjwz:njjjb8Aamcwf9cb83ibam9cb83ibagaxNhRJbbjZak:th8Ncbh8UJbbbbh8VJbbbbh8WJbbbbh8XJbbbbh8YJbbbbh8ZJbbbbh80cbh81cbhPinJbbbbhEdna8UTmbJbbjZa8U:Z:vhEkJbbbbhhdna80a80Na8Ya8YNa8Za8ZNMMg8KJbbbb9BmbJbbjZa8K:r:vhhka8XaENh5a8WaENh8Fa8VaENhaa8PhQdndndndndna8UaPVTmbamydwgBTmea80ahNh8Ja8ZahNh8La8YahNh8Maeamydbcdtfh83cbh3JFFuuhEcvhXcuhQindnaza83a3cdtfydbcdtgsfydbgvTmbaOaHasfydbcdtfhAindndnaCaiaAydbgKcx2fgsclfydbgrcetf8Vebcs4aCasydbgLcetf8Vebcs4faCascwfydbglcetf8Vebcs4fgombcbhsxekcehsazaLcdtfydbgLceSmbcehsazarcdtfydbgrceSmbcehsazalcdtfydbglceSmbdnarcdSaLcdSfalcdSfcd6mbaocefhsxekaocdfhskdnasaX9kmba8AaKcK2fgLIdwa5:thhaLIdla8F:th8KaLIdbaa:th8EdndnakJbbbb9DTmba8E:lg8Ea8K:lg8Ka8Ea8K9EEg8Kah:lgha8Kah9EEag:vJbbjZMhhxekahahNa8Ea8ENa8Ka8KNMM:rag:va8NNJbbjZMJ9VO:d86JbbjZaLIdCa8JNaLIdxa8MNa8LaLIdzNMMakN:tghahJ9VO:d869DENhhkaKaQasaX6ahaE9DVgLEhQasaXaLEhXahaEaLEhEkaAclfhAavcufgvmbkka3cefg3aB9hmbkkaQcu9hmekama5Ud:ODama8FUd:KDamaaUd:GDamcuBd:qDamcFFF;7rBdjDaIcba8AaYamc:GDfakJbbbb9Damc:qDfamcjDfz:ejjjbamyd:qDhQdndnaxJbbbb9ETmba8UaD6mbaQcuSmeceh3amIdjDaR9EmixdkaQcu9hmekdna8UTmbdnamydlgza8Uci2fgsciGTmbadasfcba8Uazcu7fciGcefz:njjjb8AkabaPcltfgzam8Pib83dbazcwfamcwf8Pib83dbaPcefhPkc3hzinazc98Smvamc:Cwfazfydbcbyd;u1jjbH:bjjjbbazc98fhzxbkkcbh3a8Uaq9pmbamydwaCaiaQcx2fgsydbcetf8Vebcs4aCascwfydbcetf8Vebcs4faCasclfydbcetf8Vebcs4ffaw9nmekcbhscbhAdna81TmbcbhAamczfhXinamczfaAcdtfaXydbgLBdbaXclfhXaAaYaLfRbbTfhAa81cufg81mbkkamydwhlamydbhXam9cu83i:GDam9cu83i:ODam9cu83i:qDam9cu83i:yDaAc;8eaAclfc:bd6Eh81inamcjDfasfcFFF;7rBdbasclfgscz9hmbka81cdthBdnalTmbaeaXcdtfhocbhrindnazaoarcdtfydbcdtgsfydbgvTmbaOaHasfydbcdtfhAcuhLcuhsinazaiaAydbgKcx2fgXclfydbcdtfydbazaXydbcdtfydbfazaXcwfydbcdtfydbfgXasaXas6gXEhsaKaLaXEhLaAclfhAavcufgvmbkaLcuSmba8AaLcK2fgAIdway:tgEaENaAIdba8S:tgEaENaAIdla8R:tgEaENMM:rhEcbhAindndnasamc:qDfaAfgvydbgX6mbasaX9hmeaEamcjDfaAfIdb9FTmekavasBdbamc:GDfaAfaLBdbamcjDfaAfaEUdbxdkaAclfgAcz9hmbkkarcefgral9hmbkkamczfaBfhLcbhscbhAindnamc:GDfasfydbgXcuSmbaLaAcdtfaXBdbaAcefhAkasclfgscz9hmbkaAa81fg81TmbJFFuuhhcuhKamczfhsa81hvcuhLina8AasydbgXcK2fgAIdway:tgEaENaAIdba8S:tgEaENaAIdla8R:tgEaENMM:rhEdndnazaiaXcx2fgAclfydbcdtfydbazaAydbcdtfydbfazaAcwfydbcdtfydbfgAaL6mbaAaL9hmeaEah9DTmekaEhhaAhLaXhKkasclfhsavcufgvmbkaKcuSmbaKhQkdnamaiaQcx2fgrydbarclfydbarcwfydbaCabaeadaPawaqa3z:fjjjbTmbaPcefhPJbbbbh8VJbbbbh8WJbbbbh8XJbbbbh8YJbbbbh8ZJbbbbh80kcbhXinaOaHaraXcdtfydbcdtgAfydbcdtfgKhsazaAfgvydbgLhAdnaLTmbdninasydbaQSmeasclfhsaAcufgATmdxbkkasaKaLcdtfc98fydbBdbavavydbcufBdbkaXcefgXci9hmbka8AaQcK2fgsIdbhEasIdlhhasIdwh8KasIdxh8EasIdzh5asIdCh8FaYaQfce86bba80a8FMh80a8Za5Mh8Za8Ya8EMh8Ya8Xa8KMh8Xa8WahMh8Wa8VaEMh8Vamydxh8Uxbkkamc:WDf8KjjjjbaPk;Vvivuv99lu8Jjjjjbca9Rgv8Kjjjjbdndnalcw0mbaiydbhoaeabcitfgralcdtcufBdlaraoBdbdnalcd6mbaiclfhoalcufhwarcxfhrinaoydbhDarcuBdbarc98faDBdbarcwfhraoclfhoawcufgwmbkkalabfhrxekcbhDavczfcwfcbBdbav9cb83izavcwfcbBdbav9cb83ibJbbjZhqJbbjZhkinadaiaDcdtfydbcK2fhwcbhrinavczfarfgoawarfIdbgxaoIdbgm:tgPakNamMgmUdbavarfgoaPaxam:tNaoIdbMUdbarclfgrcx9hmbkJbbjZaqJbbjZMgq:vhkaDcefgDal9hmbkcbhoadcbcecdavIdlgxavIdwgm9GEgravIdbgPam9GEaraPax9GEgscdtgrfhzavczfarfIdbhxaihralhwinaiaocdtfgDydbhHaDarydbgOBdbaraHBdbarclfhraoazaOcK2fIdbax9Dfhoawcufgwmbkaeabcitfhrdndnaocv6mbaoalc98f6mekaraiydbBdbaralcdtcufBdlaiclfhoalcufhwarcxfhrinaoydbhDarcuBdbarc98faDBdbarcwfhraoclfhoawcufgwmbkalabfhrxekaraxUdbararydlc98GasVBdlabcefaeadaiaoz:djjjbhwararydlciGawabcu7fcdtVBdlawaeadaiaocdtfalao9Rz:djjjbhrkavcaf8Kjjjjbark:;idiud99dndnabaecitfgwydlgDciGgqciSmbinabcbaDcd4gDalaqcdtfIdbawIdb:tgkJbbbb9FEgwaecefgefadaialavaoarz:ejjjbak:larIdb9FTmdabawaD7aefgecitfgwydlgDciGgqci9hmbkkabaecitfgeclfhbdnavmbcuhwindnaiaeydbgDfRbbmbadaDcK2fgqIdwalIdw:tgkakNaqIdbalIdb:tgkakNaqIdlalIdl:tgkakNMM:rgkarIdb9DTmbarakUdbaoaDBdbkaecwfheawcefgwabydbcd46mbxdkkcuhwindnaiaeydbgDfRbbmbadaDcK2fgqIdbalIdb:t:lgkaqIdlalIdl:t:lgxakax9EEgkaqIdwalIdw:t:lgxakax9EEgkarIdb9DTmbarakUdbaoaDBdbkaecwfheawcefgwabydbcd46mbkkk;llevudnabydwgxaladcetfgm8Vebcs4alaecetfgP8Vebgscs4falaicetfgz8Vebcs4ffaD0abydxaq9pVakVgDce9hmbavawcltfgxab8Pdb83dbaxcwfabcwfgx8Pdb83dbdnaxydbgqTmbaoabydbcdtfhxaqhsinalaxydbcetfcFFi87ebaxclfhxascufgsmbkkdnabydxglci2gsabydlgxfgkciGTmbarakfcbalaxcu7fciGcefz:njjjb8Aabydxci2hsabydlhxabydwhqkab9cb83dwababydbaqfBdbabascifc98GaxfBdlaP8Vebhscbhxkdnascztcz91cu9kmbabaxcefBdwaPax87ebaoabydbcdtfaxcdtfaeBdbkdnam8Uebcu9kmbababydwgxcefBdwamax87ebaoabydbcdtfaxcdtfadBdbkdnaz8Uebcu9kmbababydwgxcefBdwazax87ebaoabydbcdtfaxcdtfaiBdbkarabydlfabydxci2faPRbb86bbarabydlfabydxci2fcefamRbb86bbarabydlfabydxci2fcdfazRbb86bbababydxcefBdxaDk8LbabaeadaialavaoarawaDaDaqJbbbbz:cjjjbk;Nkovud99euv99eul998Jjjjjbc:W;ae9Rgo8KjjjjbdndnadTmbavcd4hrcbhwcbhDindnaiaeclfydbar2cdtfgvIdbaiaeydbar2cdtfgqIdbgk:tgxaiaecwfydbar2cdtfgmIdlaqIdlgP:tgsNamIdbak:tgzavIdlaP:tgPN:tgkakNaPamIdwaqIdwgH:tgONasavIdwaH:tgHN:tgPaPNaHazNaOaxN:tgxaxNMM:rgsJbbbb9Bmbaoc:W:qefawcx2fgAakas:vUdwaAaxas:vUdlaAaPas:vUdbaoc8Wfawc8K2fgAaq8Pdb83dbaAav8Pdb83dxaAam8Pdb83dKaAcwfaqcwfydbBdbaAcCfavcwfydbBdbaAcafamcwfydbBdbawcefhwkaecxfheaDcifgDad6mbkab9cb83dbabcyf9cb83dbabcaf9cb83dbabcKf9cb83dbabczf9cb83dbabcwf9cb83dbawTmeaocbBd8Sao9cb83iKao9cb83izaoczfaoc8Wfawci2cxaoc8Sfcbcrz1jjjbaoIdKhCaoIdChXaoIdzhQao9cb83iwao9cb83ibaoaoc:W:qefawcxaoc8Sfcbciz1jjjbJbbjZhkaoIdwgPJbbbbJbbjZaPaPNaoIdbgPaPNaoIdlgsasNMM:rgx:vaxJbbbb9BEgzNhxasazNhsaPazNhzaoc:W:qefheawhvinaecwfIdbaxNaeIdbazNasaeclfIdbNMMgPakaPak9DEhkaecxfheavcufgvmbkabaCUdwabaXUdlabaQUdbabaoId3UdxdndnakJ;n;m;m899FmbJbbbbhPaoc:W:qefheaoc8WfhvinaCavcwfIdb:taecwfIdbgHNaQavIdb:taeIdbgONaXavclfIdb:taeclfIdbgLNMMaxaHNazaONasaLNMM:vgHaPaHaP9EEhPavc8KfhvaecxfheawcufgwmbkabaxUd8KabasUdaabazUd3abaCaxaPN:tUdKabaXasaPN:tUdCabaQazaPN:tUdzabJbbjZakakN:t:rgkUdydndnaxJbbj:;axJbbj:;9GEgPJbbjZaPJbbjZ9FEJbb;:9cNJbbbZJbbb:;axJbbbb9GEMgP:lJbbb9p9DTmbaP:Ohexekcjjjj94hekabae86b8UdndnasJbbj:;asJbbj:;9GEgPJbbjZaPJbbjZ9FEJbb;:9cNJbbbZJbbb:;asJbbbb9GEMgP:lJbbb9p9DTmbaP:Ohvxekcjjjj94hvkabav86bRdndnazJbbj:;azJbbj:;9GEgPJbbjZaPJbbjZ9FEJbb;:9cNJbbbZJbbb:;azJbbbb9GEMgP:lJbbb9p9DTmbaP:Ohqxekcjjjj94hqkabaq86b8SdndnaecKtcK91:YJbb;:9c:vax:t:lavcKtcK91:YJbb;:9c:vas:t:laqcKtcK91:YJbb;:9c:vaz:t:lakMMMJbb;:9cNJbbjZMgk:lJbbb9p9DTmbak:Ohexekcjjjj94hekaecFbaecFb9iEhexekabcjjj;8iBdycFbhekabae86b8Vxekab9cb83dbabcyf9cb83dbabcaf9cb83dbabcKf9cb83dbabczf9cb83dbabcwf9cb83dbkaoc:W;aef8Kjjjjbk;Iwwvul99iud99eue99eul998Jjjjjbcje9Rgr8Kjjjjbavcd4hwaicd4hDdndnaoTmbarc;abfcbaocdtgvz:njjjb8Aarc;Gbfcbavz:njjjb8AarhvarcafhiaohqinavcFFF97BdbaicFFF;7rBdbaiclfhiavclfhvaqcufgqmbkdnadTmbcbhkinaeakaD2cdtfgvIdwhxavIdlhmavIdbhPalakaw2cdtfIdbhsarc;abfhzarhiarc;GbfhHarcafhqcj1jjbhvaohOinasavcwfIdbaxNavIdbaPNavclfIdbamNMMgAMhCakhXdnaAas:tgAaqIdbgQ9DgLmbaHydbhXkaHaXBdbakhXdnaCaiIdbgK9EmbazydbhXaKhCkazaXBdbaiaCUdbaqaAaQaLEUdbavcxfhvaqclfhqaHclfhHaiclfhiazclfhzaOcufgOmbkakcefgkad9hmbkkadThkJbbbbhCcbhXarc;abfhvarc;Gbfhicbhqinalavydbgzaw2cdtfIdbalaiydbgHaw2cdtfIdbaeazaD2cdtfgzIdwaeaHaD2cdtfgHIdw:tgsasNazIdbaHIdb:tgsasNazIdlaHIdl:tgsasNMM:rMMgsaCasaC9EgzEhCaqaXazEhXaiclfhiavclfhvaoaqcefgq9hmbkaCJbbbZNhKxekadThkcbhXJbbbbhKkJbbbbhCdnaearc;abfaXcdtgifydbgqaD2cdtfgvIdwaearc;GbfaifydbgzaD2cdtfgiIdwgm:tgsasNavIdbaiIdbgY:tgAaANavIdlaiIdlgP:tgQaQNMM:rgxJbbbb9ETmbaxalaqaw2cdtfIdbMalazaw2cdtfIdb:taxaxM:vhCkasaCNamMhmaQaCNaPMhPaAaCNaYMhYdnakmbaDcdthvawcdthiindnalIdbg8AaecwfIdbam:tgCaCNaeIdbaY:tgsasNaeclfIdbaP:tgAaANMM:rgQMgEaK9ETmbJbbbbhxdnaQJbbbb9ETmbaEaK:taQaQM:vhxkaxaCNamMhmaxaANaPMhPaxasNaYMhYa8AaKaQMMJbbbZNhKkaeavfhealaifhladcufgdmbkkabaKUdxabamUdwabaPUdlabaYUdbarcjef8Kjjjjbkjeeiu8Jjjjjbcj8W9Rgr8Kjjjjbaici2hwdnaiTmbawceawce0EhDarhiinaiaeadRbbcdtfydbBdbadcefhdaiclfhiaDcufgDmbkkabarawaladaoz:hjjjbarcj8Wf8Kjjjjbk:3lequ8JjjjjbcjP9Rgl8Kjjjjbcbhvalcjxfcbaiz:njjjb8AdndnadTmbcjehoaehrincuhwarhDcuhqavhkdninawakaoalcjxfaDcefRbbfRbb9RcFeGci6aoalcjxfaDRbbfRbb9RcFeGci6faoalcjxfaDcdfRbbfRbb9RcFeGci6fgxaq9mgmEhwdnammbaxce0mdkaxaqaxaq9kEhqaDcifhDadakcefgk9hmbkkaeawci2fgDcdfRbbhqaDcefRbbhxaDRbbhkaeavci2fgDcifaDawav9Rci2z:qjjjb8Aakalcjxffaocefgo86bbaxalcjxffao86bbaDcdfaq86bbaDcefax86bbaDak86bbaqalcjxffao86bbarcifhravcefgvad9hmbkalcFeaicetz:njjjbhoadci2gDceaDce0EhqcbhxindnaoaeRbbgkcetfgw8UebgDcu9kmbawax87ebaocjlfaxcdtfabakcdtfydbBdbaxhDaxcefhxkaeaD86bbaecefheaqcufgqmbkaxcdthDxekcbhDkabalcjlfaDz:mjjjb8AalcjPf8Kjjjjbk9teiucbcbyd;C1jjbgeabcifc98GfgbBd;C1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik;teeeudndnaeabVciGTmbabhixekdndnadcz9pmbabhixekabhiinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaeczfheaiczfhiadc9Wfgdcs0mbkkadcl6mbinaiaeydbBdbaeclfheaiclfhiadc98fgdci0mbkkdnadTmbinaiaeRbb86bbaicefhiaecefheadcufgdmbkkabk:3eedudndnabciGTmbabhixekaecFeGc:b:c:ew2hldndnadcz9pmbabhixekabhiinaialBdxaialBdwaialBdlaialBdbaiczfhiadc9Wfgdcs0mbkkadcl6mbinaialBdbaiclfhiadc98fgdci0mbkkdnadTmbinaiae86bbaicefhiadcufgdmbkkabk9teiucbcbyd;C1jjbgeabcrfc94GfgbBd;C1jjbdndnabZbcztgd9nmbcuhiabad9RcFFifcz4nbcuSmekaehikaik9:eiuZbhedndncbyd;C1jjbgdaecztgi9nmbcuheadai9RcFFifcz4nbcuSmekadhekcbabae9Rcifc98Gcbyd;C1jjbfgdBd;C1jjbdnadZbcztge9nmbadae9RcFFifcz4nb8Akk:;Deludndndnadch9pmbabaeSmdaeabadfgi9Rcbadcet9R0mekabaead;8qbbxekaeab7ciGhldndndnabae9pmbdnalTmbadhvabhixikdnabciGmbadhvabhixdkadTmiabaeRbb86bbadcufhvdnabcefgiciGmbaecefhexdkavTmiabaeRbe86beadc9:fhvdnabcdfgiciGmbaecdfhexdkavTmiabaeRbd86bdadc99fhvdnabcifgiciGmbaecifhexdkavTmiabaeRbi86biabclfhiaeclfheadc98fhvxekdnalmbdnaiciGTmbadTmlabadcufgifglaeaifRbb86bbdnalciGmbaihdxekaiTmlabadc9:fgifglaeaifRbb86bbdnalciGmbaihdxekaiTmlabadc99fgifglaeaifRbb86bbdnalciGmbaihdxekaiTmlabadc98fgdfaeadfRbb86bbkadcl6mbdnadc98fgocd4cefciGgiTmbaec98fhlabc98fhvinavadfaladfydbBdbadc98fhdaicufgimbkkaocx6mbaec9Wfhvabc9WfhoinaoadfgicxfavadfglcxfydbBdbaicwfalcwfydbBdbaiclfalclfydbBdbaialydbBdbadc9Wfgdci0mbkkadTmdadhidnadciGglTmbaecufhvabcufhoadhiinaoaifavaifRbb86bbaicufhialcufglmbkkadcl6mdaec98fhlabc98fhvinavaifgecifalaifgdcifRbb86bbaecdfadcdfRbb86bbaecefadcefRbb86bbaeadRbb86bbaic98fgimbxikkavcl6mbdnavc98fglcd4cefcrGgdTmbavadcdt9RhvinaiaeydbBdbaeclfheaiclfhiadcufgdmbkkalc36mbinaiaeydbBdbaiaeydlBdlaiaeydwBdwaiaeydxBdxaiaeydzBdzaiaeydCBdCaiaeydKBdKaiaeyd3Bd3aecafheaicafhiavc9Gfgvci0mbkkavTmbdndnavcrGgdmbavhlxekavc94GhlinaiaeRbb86bbaicefhiaecefheadcufgdmbkkavcw6mbinaiaeRbb86bbaiaeRbe86beaiaeRbd86bdaiaeRbi86biaiaeRbl86blaiaeRbv86bvaiaeRbo86boaiaeRbr86braicwfhiaecwfhealc94fglmbkkabkk9Tdbcjwk9ubbjZbbbbbbbbbbbbbbjZbbbbbbbbbbbbbbjZ86;nAZ86;nAZ86;nAZ86;nA:;86;nAZ86;nAZ86;nAZ86;nA:;86;nAZ86;nAZ86;nAZ86;nA:;bc;uwkxebbbdbbb9GNbb",e=new Uint8Array([32,0,65,2,1,106,34,33,3,128,11,4,13,64,6,253,10,7,15,116,127,5,8,12,40,16,19,54,20,9,27,255,113,17,42,67,24,23,146,148,18,14,22,45,70,69,56,114,101,21,25,63,75,136,108,28,118,29,73,115]);if(typeof WebAssembly!="object")return{supported:!1};var r,s=WebAssembly.instantiate(n(t),{}).then(function(p){r=p.instance,r.exports.__wasm_call_ctors()});function n(p){for(var f=new Uint8Array(p.length),m=0;m<p.length;++m){var h=p.charCodeAt(m);f[m]=h>96?h-97:h>64?h-39:h+4}for(var y=0,m=0;m<p.length;++m)f[y++]=f[m]<60?e[f[m]]:(f[m]-60)*64+f[++m];return f.buffer.slice(0,y)}function a(p){if(!p)throw new Error("Assertion failed")}function i(p){return new Uint8Array(p.buffer,p.byteOffset,p.byteLength)}var o=48,c=16;function l(p,f){var m=p.meshlets[f*4+0],h=p.meshlets[f*4+1],y=p.meshlets[f*4+2],v=p.meshlets[f*4+3];return{vertices:p.vertices.subarray(m,m+y),triangles:p.triangles.subarray(h,h+v*3)}}function d(p,f,m,h,y,v,x){var M=r.exports.sbrk,E=r.exports.meshopt_buildMeshletsBound(p.length,y,v),T=M(E*c),A=M(E*y*4),_=M(E*v*3),I=M(p.byteLength),R=M(f.byteLength),N=new Uint8Array(r.exports.memory.buffer);N.set(i(p),I),N.set(i(f),R);var B=r.exports.meshopt_buildMeshlets(T,A,_,I,p.length,R,m,h,y,v,x);N=new Uint8Array(r.exports.memory.buffer);for(var O=N.subarray(T,T+B*c),P=new Uint32Array(O.buffer,O.byteOffset,O.byteLength/4).slice(),F=0;F<B;++F){var K=P[F*4+0],$=P[F*4+1],m=P[F*4+2],W=P[F*4+3];r.exports.meshopt_optimizeMeshlet(A+K*4,_+$,W,m)}var J=P[(B-1)*4+0],re=P[(B-1)*4+1],ee=P[(B-1)*4+2],ne=P[(B-1)*4+3],de=J+ee,oe=re+(ne*3+3&-4),he={meshlets:P,vertices:new Uint32Array(N.buffer,A,de).slice(),triangles:new Uint8Array(N.buffer,_,oe*3).slice(),meshletCount:B};return M(T-M(0)),he}function u(p){var f=new Float32Array(r.exports.memory.buffer,p,o/4);return{centerX:f[0],centerY:f[1],centerZ:f[2],radius:f[3],coneApexX:f[4],coneApexY:f[5],coneApexZ:f[6],coneAxisX:f[7],coneAxisY:f[8],coneAxisZ:f[9],coneCutoff:f[10]}}function b(p,f,m,h){var y=r.exports.sbrk,v=[],x=y(f.byteLength),M=y(p.vertices.byteLength),E=y(p.triangles.byteLength),T=y(o),A=new Uint8Array(r.exports.memory.buffer);A.set(i(f),x),A.set(i(p.vertices),M),A.set(i(p.triangles),E);for(var _=0;_<p.meshletCount;++_){var I=p.meshlets[_*4+0],R=p.meshlets[_*4+0+1],N=p.meshlets[_*4+0+3];r.exports.meshopt_computeMeshletBounds(T,M+I*4,E+R,N,x,m,h),v.push(u(T))}return y(x-y(0)),v}function g(p,f,m,h){var y=r.exports.sbrk,v=y(o),x=y(p.byteLength),M=y(f.byteLength),E=new Uint8Array(r.exports.memory.buffer);E.set(i(p),x),E.set(i(f),M),r.exports.meshopt_computeClusterBounds(v,x,p.length,M,m,h);var T=u(v);return y(v-y(0)),T}return{ready:s,supported:!0,buildMeshlets:function(p,f,m,h,y,v){a(p.length%3==0),a(f instanceof Float32Array),a(f.length%m==0),a(m>=3),a(h<=256||h>0),a(y<=512),a(y%4==0),v=v||0;var x=p.BYTES_PER_ELEMENT==4?p:new Uint32Array(p);return d(x,f,f.length/m,m*4,h,y,v)},computeClusterBounds:function(p,f,m){a(p.length%3==0),a(p.length/3<=512),a(f instanceof Float32Array),a(f.length%m==0),a(m>=3);var h=p.BYTES_PER_ELEMENT==4?p:new Uint32Array(p);return g(h,f,f.length/m,m*4)},computeMeshletBounds:function(p,f,m){return a(p.meshletCount!=0),a(f instanceof Float32Array),a(f.length%m==0),a(m>=3),b(p,f,f.length/m,m*4)},extractMeshlet:function(p,f){return a(f>=0&&f<p.meshletCount),l(p,f)}}})();var Pu=new iu().registerExtensions([Io,_o,Ro]).registerDependencies({"meshopt.decoder":ea});async function Fu(t,e={}){await ea.ready;let r;if(e.fetchBytes)r=new Uint8Array(await e.fetchBytes(t));else{let c=await fetch(t,{cache:e.fetchCache||"no-store"});if(!c.ok)throw new Error(`Failed to load ${t}: ${c.status}`);r=new Uint8Array(await c.arrayBuffer())}let s=await Pu.readBinary(r),n=[],a=e.componentFeatures||new Map,i=new Map;function o(c,l=""){let d=a.has(c.getName());d&&i.set(c.getName(),(i.get(c.getName())||0)+1);let u=d?c.getName():l,b=c.getMesh();if(b){let g=c.getWorldMatrix();for(let p of b.listPrimitives()){let f=p.getAttribute("POSITION"),m=p.getAttribute("NORMAL"),h=p.getAttribute("_FEATURE_ID_0"),y=p.getAttribute("_FEATURE_ID_1"),v=p.getIndices()?.getArray();if(!f||!v)continue;let x=f.getCount(),M=new Float32Array(x*3),E=new Float32Array(x*3),T=new Uint32Array(x),A=new Uint32Array(x),_=[1/0,1/0,1/0,-1/0,-1/0,-1/0],I=[],R=a.get(u)?.featureId||e.defaultFeatureId||0;for(let B=0;B<x;B+=1)f.getElement(B,I),pw(M,B*3,I,g),_[0]=Math.min(_[0],M[B*3]),_[1]=Math.min(_[1],M[B*3+1]),_[2]=Math.min(_[2],M[B*3+2]),_[3]=Math.max(_[3],M[B*3]),_[4]=Math.max(_[4],M[B*3+1]),_[5]=Math.max(_[5],M[B*3+2]),m?(m.getElement(B,I),bw(E,B*3,I,g)):E.set([0,0,1],B*3),T[B]=Number(h?.getScalar(B)||0),A[B]=Number(y?y.getScalar(B)||0:R);let N=p.getMaterial();n.push({position:M,normal:E,netId:T,objectFeatureId:A,indices:v,designator:u,nodeName:c.getName(),meshName:b.getName(),bounds:_,material:N?{name:N.getName(),baseColor:N.getBaseColorFactor(),metallic:N.getMetallicFactor(),roughness:N.getRoughnessFactor(),emissive:N.getEmissiveFactor()}:{baseColor:e.baseColor||[.55,.58,.64,1],metallic:.05,roughness:.72,emissive:[0,0,0]}})}}for(let g of c.listChildren())o(g,u)}for(let c of s.getRoot().listScenes())for(let l of c.listChildren())o(l);return{byteLength:r.byteLength,primitives:n,componentNodeCounts:i}}function pw(t,e,r,s){let n=s[0]*r[0]+s[4]*r[1]+s[8]*r[2]+s[12],a=s[1]*r[0]+s[5]*r[1]+s[9]*r[2]+s[13],i=s[2]*r[0]+s[6]*r[1]+s[10]*r[2]+s[14];t[e]=n,t[e+1]=-i,t[e+2]=a}function bw(t,e,r,s){let n=s[0]*r[0]+s[4]*r[1]+s[8]*r[2],a=s[1]*r[0]+s[5]*r[1]+s[9]*r[2],i=s[2]*r[0]+s[6]*r[1]+s[10]*r[2],o=Math.hypot(n,a,i)||1;t[e]=n/o,t[e+1]=-i/o,t[e+2]=a/o}function gw(t){let e=1/0,r=1/0,s=1/0,n=-1/0,a=-1/0,i=-1/0;for(let o=0;o<t.length;o+=3){let c=t[o],l=t[o+1],d=t[o+2];c<e&&(e=c),l<r&&(r=l),d<s&&(s=d),c>n&&(n=c),l>a&&(a=l),d>i&&(i=d)}return[e,r,s,n,a,i]}function mw(t,e){let[r,s,n,a,i,o]=t,c=1/0,l=1/0,d=1/0,u=-1/0,b=-1/0,g=-1/0,p=e[0],f=e[1],m=e[2],h=e[3],y=e[4],v=e[5],x=e[6],M=e[7],E=e[8],T=e[9],A=e[10],_=e[11];for(let I=0;I<8;I+=1){let R=I&1?a:r,N=I&2?i:s,B=I&4?o:n,O=p*R+f*N+m*B+h,P=y*R+v*N+x*B+M,F=E*R+T*N+A*B+_;O<c&&(c=O),O>u&&(u=O),P<l&&(l=P),P>b&&(b=P),F<d&&(d=F),F>g&&(g=F)}return[c,l,d,u,b,g]}function Cu(t,e,r,s){if(!t){for(let i=0;i<e;i+=1){let o=i*3;r[o]=0,r[o+1]=s,r[o+2]=0}return}let n=t.getArray();if(n instanceof Float32Array&&n.length===e*3&&!t.getNormalized()){r.set(n);return}let a=[0,0,0,0];for(let i=0;i<e;i+=1){t.getElement(i,a);let o=i*3;r[o]=a[0],r[o+1]=a[1],r[o+2]=a[2]}}function Ou(t,e,r){if(!t)return;let s=t.getArray();if(s&&s.length===e&&!t.getNormalized()){for(let n=0;n<e;n+=1)r[n]=s[n]||0;return}for(let n=0;n<e;n+=1)r[n]=Number(t.getScalar(n)||0)}async function Lu(t,e={}){await ea.ready;let r=t instanceof Uint8Array?t:new Uint8Array(t),s=await Pu.readBinary(r),n=e.componentFeatures||new Map,a=new Map,i=new Map,o=new Map,c=new WeakMap,l=0;function d(b){if(o.has(b))return o.get(b);let g=b.getAttribute("POSITION"),p=b.getIndices()?.getArray();if(!g||!p)return o.set(b,null),null;let f=b.getAttribute("NORMAL"),m=b.getAttribute("_FEATURE_ID_0"),h=b.getAttribute("_FEATURE_ID_1"),y=g.getCount(),v=new Float32Array(y*3),x=new Float32Array(y*3),M=new Uint32Array(y),E=new Uint32Array(y);Cu(g,y,v,0),Cu(f,y,x,1),Ou(m,y,M),Ou(h,y,E);let T=xw(b.getMaterial(),e),A=[_s(v),_s(x),_s(M),_s(E),_s(p),y,p.length,JSON.stringify(T)].join(":"),_=i.get(A),I=_;if(!_||!ww(_.primitive,v,x,M,E,p)){let R=p instanceof Uint32Array?new Uint32Array(p):Uint32Array.from(p);I={primitive:{position:v,normal:x,netId:M,objectFeatureId:E,indices:R,material:T,bounds:null},placements:[]},c.set(I,gw(v)),i.set(_?`${A}:${i.size}`:A,I)}return o.set(b,I),I}function u(b,g=""){let p=n.has(b.getName());p&&a.set(b.getName(),(a.get(b.getName())||0)+1);let f=p?b.getName():g,m=b.getMesh();if(m){let h=yw(b.getWorldMatrix());h[11]+=Number(e.zOffset||0);let y=Number(n.get(f)?.featureId||e.defaultFeatureId||0),v=l++;for(let x of m.listPrimitives()){let M=d(x);if(!M)continue;let E=c.get(M),T=E?mw(E,h):vw(M.primitive.position,h);M.placements.push({rows:h,featureId:y,designator:f,bounds:T,node:v});let A=M.primitive.bounds;M.primitive.bounds=A?[Math.min(A[0],T[0]),Math.min(A[1],T[1]),Math.min(A[2],T[2]),Math.max(A[3],T[3]),Math.max(A[4],T[4]),Math.max(A[5],T[5])]:[...T]}}for(let h of b.listChildren())u(h,f)}for(let b of s.getRoot().listScenes())for(let g of b.listChildren())u(g);return{byteLength:r.byteLength,models:[...i.values()],componentNodeCounts:a}}function yw(t){return[t[0],t[4],t[8],t[12],-t[2],-t[6],-t[10],-t[14],t[1],t[5],t[9],t[13]]}function vw(t,e){let r=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let s=0;s<t.length;s+=3){let n=t[s],a=t[s+1],i=t[s+2];for(let o=0;o<3;o+=1){let c=o*4,l=e[c]*n+e[c+1]*a+e[c+2]*i+e[c+3];l<r[o]&&(r[o]=l),l>r[o+3]&&(r[o+3]=l)}}return r}function xw(t,e){return t?{name:t.getName(),baseColor:t.getBaseColorFactor(),metallic:t.getMetallicFactor(),roughness:t.getRoughnessFactor(),emissive:t.getEmissiveFactor()}:{baseColor:e.baseColor||[.55,.58,.64,1],metallic:.05,roughness:.72,emissive:[0,0,0]}}function _s(t){let e=t.BYTES_PER_ELEMENT===4?new Uint32Array(t.buffer,t.byteOffset,t.length):t,r=2166136261;for(let s=0;s<e.length;s+=1)r^=e[s],r=Math.imul(r,16777619)>>>0;return r.toString(36)}function ww(t,e,r,s,n,a){let i=(o,c)=>o.length===c.length&&o.every((l,d)=>l===c[d]);return i(t.position,e)&&i(t.normal,r)&&i(t.netId,s)&&i(t.objectFeatureId,n)&&i(t.indices,a)}var Bo=[.22,.24,.28,1],Mw=[.35,-.5,.8];function No(t){if(!t||t.length<6)return!0;let e=Math.max(0,t[3]-t[0]),r=Math.max(0,t[4]-t[1]);return Math.max(0,t[5]-t[2])>=.0035||e*r>=64e-6}function kw(t){if(!t?.length)return[...Bo];let e=null,r=-1;for(let s of t){let n=s.material?.baseColor;if(!n||n.length<3)continue;let a=Number(s.material?.metallic??0),i=Math.max(1,Number(s.weight||1))*(a<.6?2:1);i>r&&(r=i,e=[n[0],n[1],n[2],n[3]??1])}return e||[...Bo]}function Co(t){return t.node!=null?`n:${t.node}`:t.designator?`d:${t.designator}`:`f:${t.featureId||0}:${(t.bounds||[]).join(",")}`}function Oo(t,e=4){let r=new Map;for(let s of t||[]){let n=Math.max(1,(s.primitive?.indices?.length||3)/3),a=(s.placements?.length||0)<e;for(let i of s.placements||[]){if(!i.bounds)continue;let o=Co(i),c=r.get(o);if(!c)c={bounds:[...i.bounds],featureId:i.featureId||0,baked:a,hero:a,samples:[]},r.set(o,c);else{for(let l=0;l<3;l+=1)c.bounds[l]=Math.min(c.bounds[l],i.bounds[l]),c.bounds[l+3]=Math.max(c.bounds[l+3],i.bounds[l+3]);a&&(c.baked=!0),!c.featureId&&i.featureId&&(c.featureId=i.featureId)}c.samples.push({material:s.primitive?.material,weight:n})}}for(let s of r.values())s.hero=s.baked||No(s.bounds);return r}function ju(t,e=4){let r=Oo(t,e),s=[];for(let n of r.values()){let[a,i,o,c,l,d]=n.bounds;(c>a||l>i||d>o)&&s.push({bounds:n.bounds,color:kw(n.samples),featureId:n.featureId,hero:n.hero})}return s}var Sw=[{n:[0,0,1],c:[[0,0,1],[1,0,1],[1,1,1],[0,1,1]]},{n:[0,0,-1],c:[[0,1,0],[1,1,0],[1,0,0],[0,0,0]]},{n:[1,0,0],c:[[1,0,0],[1,1,0],[1,1,1],[1,0,1]]},{n:[-1,0,0],c:[[0,1,0],[0,0,0],[0,0,1],[0,1,1]]},{n:[0,1,0],c:[[1,1,0],[0,1,0],[0,1,1],[1,1,1]]},{n:[0,-1,0],c:[[0,0,0],[1,0,0],[1,0,1],[0,0,1]]}],Du=11,Uu=Du*4;function Ew(t){let e=[],r=[];for(let b of t||[])b.hero?r.push(b):e.push(b);let s=[...e,...r],n=s.length,a=new ArrayBuffer(n*24*Uu),i=new Float32Array(a),o=new Uint32Array(a),c=n*24>65535,l=c?new Uint32Array(n*36):new Uint16Array(n*36),d=0,u=0;for(let b of s){let[g,p,f,m,h,y]=b.bounds,v=[g,m],x=[p,h],M=[f,y],[E,T,A,_=1]=b.color||Bo,I=b.featureId||0;for(let R of Sw){let N=d;for(let[B,O,P]of R.c){let F=d*Du;i[F]=v[B],i[F+1]=x[O],i[F+2]=M[P],i[F+3]=R.n[0],i[F+4]=R.n[1],i[F+5]=R.n[2],i[F+6]=E,i[F+7]=T,i[F+8]=A,i[F+9]=_,o[F+10]=I,d+=1}l[u++]=N,l[u++]=N+1,l[u++]=N+2,l[u++]=N,l[u++]=N+2,l[u++]=N+3}}return{vertices:a,indices:l,indexFormat:c?"uint32":"uint16",passiveCount:e.length,heroCount:r.length,passiveIndexCount:e.length*36,totalIndexCount:n*36}}var Tw=`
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
`,ta=class{constructor(e){this.renderer=e,this.device=e.device,this.vertexBuffer=null,this.indexBuffer=null,this.indexFormat="uint16",this.passiveCount=0,this.heroCount=0,this.passiveIndexCount=0,this.totalIndexCount=0,this.vertexBytes=0,this.indexBytes=0,this.uniformBuffer=this.device.createBuffer({label:"component-proxy-uniforms",size:96,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.uniformScratch=new ArrayBuffer(96),this.uniformF32=new Float32Array(this.uniformScratch),this.uniformU32=new Uint32Array(this.uniformScratch),this.boundFeatureMask=null,this.bindGroup=null,this.shared=this.ensureShared(e.shareFrom||e)}ensureShared(e){if(e._componentProxyShared)return e._componentProxyShared;let r=this.device,s=r.createShaderModule({label:"component-proxy",code:Tw}),n=r.createBindGroupLayout({label:"component-proxy-bgl",entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}}]}),a=r.createPipelineLayout({bindGroupLayouts:[n]}),i=new Map,o=(c,l)=>{let d=`${c}:${l?1:0}`,u=i.get(d);return u||(u=r.createRenderPipeline({label:`component-proxy-${c}x-${l?"blend":"opaque"}`,layout:a,vertex:{module:s,entryPoint:"vs",buffers:[{arrayStride:Uu,attributes:[{shaderLocation:0,offset:0,format:"float32x3"},{shaderLocation:1,offset:12,format:"float32x3"},{shaderLocation:2,offset:24,format:"float32x4"},{shaderLocation:3,offset:40,format:"uint32"}]}]},fragment:{module:s,entryPoint:"fs",targets:[{format:e.format,blend:l?{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"}}:void 0}]},primitive:{topology:"triangle-list",frontFace:"ccw",cullMode:"back"},depthStencil:{format:e.depthFormat,depthWriteEnabled:!l,depthCompare:"greater"},multisample:{count:c}}),i.set(d,u),u)};return e._componentProxyShared={bgl:n,pipelineFor:o},e._componentProxyShared}setBoxes(e){if(this.vertexBuffer?.destroy(),this.indexBuffer?.destroy(),this.vertexBuffer=null,this.indexBuffer=null,this.passiveCount=0,this.heroCount=0,this.passiveIndexCount=0,this.totalIndexCount=0,this.vertexBytes=0,this.indexBytes=0,!e?.length)return;let r=Ew(e);if(!r.totalIndexCount)return;let s=n=>Math.max(4,Math.ceil(n/4)*4);this.vertexBytes=s(r.vertices.byteLength),this.indexBytes=s(r.indices.byteLength),this.vertexBuffer=this.device.createBuffer({label:"component-proxy-vertices",size:this.vertexBytes,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.indexBuffer=this.device.createBuffer({label:"component-proxy-indices",size:this.indexBytes,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST}),this.device.queue.writeBuffer(this.vertexBuffer,0,r.vertices),this.device.queue.writeBuffer(this.indexBuffer,0,r.indices),this.indexFormat=r.indexFormat,this.passiveCount=r.passiveCount,this.heroCount=r.heroCount,this.passiveIndexCount=r.passiveIndexCount,this.totalIndexCount=r.totalIndexCount}ensureBindGroup(){let e=this.renderer.featureMaskBuffer;return this.bindGroup&&this.boundFeatureMask===e?this.bindGroup:(this.boundFeatureMask=e,this.bindGroup=this.device.createBindGroup({label:"component-proxy-bg",layout:this.shared.bgl,entries:[{binding:0,resource:{buffer:this.uniformBuffer}},{binding:1,resource:{buffer:e}}]}),this.bindGroup)}draw(e,r,s="passive",{opacity:n=1,time:a=0,selectedFeatureId:i=0,lightDirection:o=Mw}={}){let c=s==="all"?this.totalIndexCount:this.passiveIndexCount;if(!c||!this.vertexBuffer||!this.indexBuffer||n<=.001)return{triangles:0,draws:0};this.uniformF32.set(r,0),this.uniformF32[16]=o[0],this.uniformF32[17]=o[1],this.uniformF32[18]=o[2],this.uniformF32[19]=0,this.uniformF32[20]=n,this.uniformF32[21]=a,this.uniformU32[22]=i||0,this.uniformF32[23]=0,this.device.queue.writeBuffer(this.uniformBuffer,0,this.uniformScratch);let l=this.renderer.activeSampleCount||this.renderer.sampleCount,d=n<.999;return e.setPipeline(this.shared.pipelineFor(l,d)),e.setBindGroup(0,this.ensureBindGroup()),e.setVertexBuffer(0,this.vertexBuffer),e.setIndexBuffer(this.indexBuffer,this.indexFormat),e.drawIndexed(c,1,0),{triangles:c/3,draws:1}}gpuMemoryBytes(){return this.vertexBytes+this.indexBytes}dispose(){this.vertexBuffer?.destroy(),this.indexBuffer?.destroy(),this.uniformBuffer?.destroy(),this.vertexBuffer=null,this.indexBuffer=null,this.bindGroup=null,this.vertexBytes=0,this.indexBytes=0,this.passiveIndexCount=0,this.totalIndexCount=0}};var Aw=4;function zu(t,e=Aw){let r=Oo(t,e),s=new Map,n=[];for(let i of t){if(i.placements.length<e){for(let c of i.placements)n.push(Iw(i.primitive,c));continue}let o=`${i.placements.map(c=>c.node).join(",")}|${JSON.stringify(i.primitive.material)}`;s.has(o)||s.set(o,[]),s.get(o).push(i)}return{instanced:[...s.values()].map(i=>{let o=_w(i.map(d=>d.primitive)),c=i[0].placements,l=c.some(d=>r.get(Co(d))?.hero)||!r.size&&No(o.bounds);return{primitive:o,placements:c,tier:l?"hero":"passive"}}),baked:ms(n)}}function Iw(t,e){let{rows:r,featureId:s,bounds:n}=e,a=t.position,i=t.normal,o=t.objectFeatureId,c=a.length/3,l=new Float32Array(c*3),d=new Float32Array(c*3),u=new Uint32Array(c),b=r[0],g=r[1],p=r[2],f=r[3],m=r[4],h=r[5],y=r[6],v=r[7],x=r[8],M=r[9],E=r[10],T=r[11],A=s||0;for(let _=0;_<c;_+=1){let I=_*3,R=a[I],N=a[I+1],B=a[I+2],O=i[I],P=i[I+1],F=i[I+2];l[I]=b*R+g*N+p*B+f,l[I+1]=m*R+h*N+y*B+v,l[I+2]=x*R+M*N+E*B+T;let K=b*O+g*P+p*F,$=m*O+h*P+y*F,W=x*O+M*P+E*F,J=1/(Math.hypot(K,$,W)||1);d[I]=K*J,d[I+1]=$*J,d[I+2]=W*J,u[_]=o[_]||A}return{position:l,normal:d,netId:t.netId,objectFeatureId:u,indices:t.indices,material:t.material,bounds:[...n]}}function _w(t){if(t.length===1)return t[0];let e=t.reduce((u,b)=>u+b.position.length/3,0),r=t.reduce((u,b)=>u+b.indices.length,0),s=new Float32Array(e*3),n=new Float32Array(e*3),a=new Uint32Array(e),i=new Uint32Array(e),o=new Uint32Array(r),c=[1/0,1/0,1/0,-1/0,-1/0,-1/0],l=0,d=0;for(let u of t){s.set(u.position,l*3),n.set(u.normal,l*3),a.set(u.netId,l),i.set(u.objectFeatureId,l);for(let b=0;b<u.indices.length;b+=1)o[d+b]=u.indices[b]+l;for(let b=0;b<3;b+=1)c[b]=Math.min(c[b],u.bounds[b]),c[b+3]=Math.max(c[b+3],u.bounds[b+3]);l+=u.position.length/3,d+=u.indices.length}return{position:s,normal:n,netId:a,objectFeatureId:i,indices:o,material:t[0].material,bounds:c}}var Rw="prism-semantic-viewer-gltf.js";function Bw(){if(typeof Worker>"u")return null;try{let t=new URL(import.meta.url),e=t.searchParams.get("v");return new URL(`${Rw}${e?`?v=${e}`:""}`,t)}catch{return null}}var Nw=6e4,ur=null,ra=!1,Cw=1,jt=new Map;function Ku(t){for(let e of jt.values())clearTimeout(e.timer),e.reject(t);jt.clear()}function Po(){if(ur){try{ur.terminate()}catch{}ur=null}jt.size&&Ku(new Error("GLTF decode worker terminated"))}function Ow(){if(ra)return null;if(ur)return ur;let t=Bw();if(!t)return null;try{let e=new Worker(t,{type:"module",name:"prism-gltf-decode"});e.onmessage=({data:s})=>{let n=jt.get(s.id);n&&(jt.delete(s.id),clearTimeout(n.timer),s.error?n.reject(new Error(s.error)):n.resolve(s))};let r=s=>{ra=!0;try{e.terminate()}catch{}ur===e&&(ur=null),Ku(s)};return e.onerror=()=>r(new Error("GLTF decode worker failed")),e.onmessageerror=()=>r(new Error("GLTF decode worker message error")),ur=e,e}catch{return ra=!0,null}}async function Gu(t,e){let r=await Lu(t,e),s=zu(r.models),n=ju(r.models),a=[];for(let i of r.models)for(let o of i.placements)o.designator&&o.bounds&&a.push([o.designator,o.bounds]);return{byteLength:r.byteLength,draws:s,componentBoxes:n,featureBounds:a,componentNodeCounts:[...r.componentNodeCounts.entries()]}}async function Vu(t,e={}){let r=t instanceof Uint8Array?t:new Uint8Array(t),s=Ow();if(!s)return Gu(r,e);let n=r.slice().buffer,a=[];for(let[o,c]of e.componentFeatures||[])a.push([o,{featureId:c.featureId}]);let i=Cw++;try{return await new Promise((o,c)=>{let l=setTimeout(()=>{jt.has(i)&&(jt.delete(i),Po(),c(new Error("GLTF decode worker timed out")))},e.timeoutMs??Nw);jt.set(i,{resolve:o,reject:c,timer:l});try{s.postMessage({id:i,bytes:n,componentFeatureEntries:a,zOffset:e.zOffset||0,defaultFeatureId:e.defaultFeatureId||0},[n])}catch(d){jt.delete(i),clearTimeout(l),c(d)}})}catch(o){if(ra)return Gu(r,e);throw o}}var fr=Object.freeze({mm:.5,deg:15}),sa=Object.freeze([[1,0,0],[0,1,0],[0,0,1]]);function Fo(t=fr){let e=Number(t?.mm)>0?Number(t.mm):fr.mm,r=Number(t?.deg)>0?Number(t.deg):fr.deg;return{mm:e,deg:r,fineMm:e/10,fineDeg:1}}function na(t,e=fr){let r=Fo(e);return{mm:Number(t?.mm)>0?Number(t.mm):r.mm,deg:Number(t?.deg)>0?Number(t.deg):r.deg}}function Hu(t){return Math.round(t*1e9)/1e9+0}function hr(t){let e=Math.hypot(...t.rotation)||1,r=t.rotation.map(n=>n/e),s=[r[3],r[0],r[1],r[2]].find(n=>Math.abs(n)>1e-12)??1;return{translationMm:t.translationMm.map(Hu),rotation:r.map(n=>Hu(s<0?-n:n))}}function Pw(t){let[e,r,s,n]=t.rotation,[a,i,o]=t.translationMm;return[1-2*(r*r+s*s),2*(e*r+s*n),2*(e*s-r*n),0,2*(e*r-s*n),1-2*(e*e+s*s),2*(r*s+e*n),0,2*(e*s+r*n),2*(r*s-e*n),1-2*(e*e+r*r),0,a,i,o,1]}function Lo(t){let e=[t[0],t[4],t[8],0,t[1],t[5],t[9],0,t[2],t[6],t[10],0,0,0,0,1];for(let r=0;r<3;r+=1)e[12+r]=-(e[r]*t[12]+e[4+r]*t[13]+e[8+r]*t[14]);return e}function Rs(t,e){return e>0?Math.round(t/e)*e:t}function aa(t,e){let r=e[0]**2+e[1]**2;return r<1e-9?0:(t[0]*e[0]+t[1]*e[1])/r}function qu(t,e,r){let s=Math.atan2(e[1]-t[1],e[0]-t[0]),a=Math.atan2(r[1]-t[1],r[0]-t[0])-s;for(;a>Math.PI;)a-=2*Math.PI;for(;a<-Math.PI;)a+=2*Math.PI;return a}function Wu(t,e,r){return Te(t,e)>=0?-r:r}function Xu(t){return sa.map(e=>io(t.rotation,e))}function $u(t,e,r){return{translationMm:t.translationMm.map((s,n)=>s+e[n]*r),rotation:[...t.rotation]}}function Yu(t,e,r,s){let n=dd(e,r),a=t.translationMm.map((o,c)=>o-s[c]);return{translationMm:io(n,a).map((o,c)=>o+s[c]),rotation:Cn(n,t.rotation)}}function Ju(t,e){if(e==null)return null;let r=t?.occurrences||[];if(!r.some(n=>n.depth!=null))return r.find(n=>n.path===String(e))??null;let s=`/${String(e).split("/")[1]||""}`;return r.find(n=>n.path===s&&n.depth===1)??null}function Qu(t,e,r){let s=t.occurrences.find(c=>c.path===e);if(!s||s.depth!=null&&s.depth!==1)return t;let n=Pw(r),a=ot(n,Lo(s.worldMatrix)),i=[e,...t.occurrences.filter(c=>c.moveWith===e).map(c=>c.path)],o=c=>i.some(l=>c.path===l||c.path.startsWith(`${l}/`));return{...t,occurrences:t.occurrences.map(c=>c.path===e?{...c,pose:{...hr(r),source:"manual"},worldMatrix:n}:o(c)?{...c,worldMatrix:ot(a,c.worldMatrix)}:c)}}function Zu(t){let e=Math.abs(t[0])<.9?[1,0,0]:[0,1,0];return st($e(t,e))}var Fw=Object.freeze([0,1,1,0]),Bs=`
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
`,lt=Object.freeze([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);function Lw(t){let e=t?.matrix??t;if(!e||typeof e.length!="number"||e.length!==16)throw new TypeError("An occurrence matrix must have 16 numbers (column-major)");let r=Array.from(e,Number);if(!r.every(Number.isFinite))throw new TypeError("An occurrence matrix must be finite");if(r[3]!==0||r[7]!==0||r[11]!==0||r[15]!==1)throw new TypeError("An occurrence matrix must be affine (last row 0 0 0 1)");return r}function jw(t){let[e,r,s,,n,a,i,,o,c,l]=t,d=a*l-c*i,u=c*s-r*l,b=r*i-a*s,g=o*i-n*l,p=e*l-o*s,f=n*s-e*i,m=n*c-o*a,h=o*r-e*c,y=e*a-n*r,v=e*d+n*u+o*b;if(v===0)throw new TypeError("An occurrence matrix must be invertible");let x=v<0?-1:1;return[x*d,x*g,x*m,0,x*u,x*p,x*h,0,x*b,x*f,x*y,0,0,0,0,1]}function Dw(t){let e=new Uint32Array(4);for(let r of t||[]){let s=Number(r);!Number.isInteger(s)||s<0||s>=128||(e[s>>>5]|=1<<(s&31)>>>0)}return e}function ia(t,e=[],r=[]){let s=new Float32Array(Math.max(1,t.length)*40),n=new Uint32Array(s.buffer);return t.forEach((a,i)=>{let o=i*40;s.set(a,o),s.set(jw(a),o+16),e[i]&&n.set(Dw(e[i]),o+32),s.set(r[i]||Fw,o+36)}),s}function jo(t,e){let[r,s,n]=e;return[t[0]*r+t[4]*s+t[8]*n+t[12],t[1]*r+t[5]*s+t[9]*n+t[13],t[2]*r+t[6]*s+t[10]*n+t[14]]}function dt(t,e){if(!e)return null;let r=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let s=0;s<8;s+=1){let n=jo(t,[e[s&1?3:0],e[s&2?4:1],e[s&4?5:2]]);for(let a=0;a<3;a+=1)r[a]=Math.min(r[a],n[a]),r[a+3]=Math.max(r[a+3],n[a])}return r}function Do(t){return t.every((e,r)=>e===lt[r])}var Uw=0,zw=4294901759;function ef(t,e){let r=t>>>0,s=e>>>0;return r===Uw?{kind:"none",occurrenceIndex:-1,featureId:0}:{kind:s?"feature":"board",occurrenceIndex:r-1,featureId:s}}function tf(t){let e=Array.from(t);if(e.length>zw)throw new RangeError("Too many occurrences for the pick target");let r=e.map(Lw),s=o=>o&&!Array.isArray(o)&&!ArrayBuffer.isView(o),n=e.map((o,c)=>s(o)&&o.key!=null?String(o.key):String(c));if(new Set(n).size!==n.length)throw new TypeError("Occurrence keys must be unique");let a=e.map(o=>s(o)&&o.hiddenLayers?[...o.hiddenLayers].map(Number):[]),i=e.map(o=>s(o)&&o.explode?[...o.explode].map(Number):null);return{matrices:r,keys:n,hiddenLayers:a,explode:i}}function Vr(t,e,r){let[s,n,a]=e,i=t[0]*s+t[4]*n+t[8]*a+t[12],o=t[1]*s+t[5]*n+t[9]*a+t[13],c=t[2]*s+t[6]*n+t[10]*a+t[14],l=t[3]*s+t[7]*n+t[11]*a+t[15];return!(l>0)||c<0||c>l?null:{x:r.x+(i/l*.5+.5)*r.width,y:r.y+(.5-o/l*.5)*r.height}}var pr=0,rf=1,Uo=2,zo=3,oa=4,l_=Object.freeze(["full","board","body","box"]),Dt=Object.freeze({fullPx:42,boardPx:18,boxPx:7,keep:.65});function sf(t,e,r=Dt){let{fullPx:s,boardPx:n,boxPx:a,keep:i}=r,o=[s,n,a],c=o.findIndex(l=>e>=l);c<0&&(c=zo);for(let l=pr;l<c;l+=1)if(t<=l&&e>=o[l]*i)return l;return c}function ca(t={}){let e=(i,o)=>Number.isFinite(Number(t[i]))?Math.max(0,Number(t[i])):o,r=e("boxPx",Dt.boxPx),s=Math.max(r,e("boardPx",Dt.boardPx)),n=Math.max(s,e("fullPx",Dt.fullPx)),a=Math.min(1,Math.max(.05,e("keep",Dt.keep)));return{fullPx:n,boardPx:s,boxPx:r,keep:a}}function la(t){let e=c=>[t[c],t[4+c],t[8+c],t[12+c]],[r,s,n,a]=[e(0),e(1),e(2),e(3)],i=(c,l)=>c.map((d,u)=>d+l[u]),o=(c,l)=>c.map((d,u)=>d-l[u]);return[i(a,r),o(a,r),i(a,s),o(a,s),n,o(a,n)]}var Gw=1024,Kw=128,At=1e-4,nf=2e-5;function Vw(t,e=Gw,r=Kw){let s=Math.max(1e-6,t[3]-t[0]+At*2),n=Math.max(1e-6,t[4]-t[1]+At*2),a,i;s>=n?(a=e,i=Math.round(e*(n/s))):(i=e,a=Math.round(e*(s/n))),a=Math.max(r,Math.min(e,a+(a&1))),i=Math.max(r,Math.min(e,i+(i&1)));let o=Math.floor(Math.log2(Math.max(a,i)))+1;return{width:a,height:i,mipLevelCount:o}}function Hw(t,e){let r=t[0]-At,s=t[1]-At,n=t[3]+At,a=t[4]+At,i=t[2],o=t[5],c=(r+n)*.5,l=(s+a)*.5,d=(i+o)*.5,u=Math.max(1e-6,n-r),b=Math.max(1e-6,a-s),g=Math.max(1e-4,o-i),p=Math.max(.002,g*2),f=e==="bottom"?i-p:o+p,m=Ur([c,l,f],[c,l,d],[0,1,0]),h=zr(u,b,0,g+p*2);return yt(h,m)}var af=[.35,-.5,.8];function of(t){let e=t?.occurrenceMatrices?.length===1?t.occurrenceMatrices[0]:null;if(!e)return[...af,0];let[r,s,n]=af,a=[0,1,2].map(o=>e[o*4]*r+e[o*4+1]*s+e[o*4+2]*n),i=Math.hypot(...a)||1;return[a[0]/i,a[1]/i,a[2]/i,0]}function cf(t){let[e,r,s]=of(t);return`${e.toFixed(3)},${r.toFixed(3)},${s.toFixed(3)}`}function lf({copperRealism:t,visibleLayers:e,hiddenBoardLayers:r,showPaste:s=!0,lightKey:n="",sliceCount:a=0}){let i=e?[...e].sort((c,l)=>c-l).join(","):"*",o=r?.size?[...r].sort().join(","):"";return`${+!!t}|${+!!s}|${i}|${o}|${n}|${a}`}function qw(t){let e=t[0]-At,r=t[1]-At,s=t[3]+At,n=t[4]+At,a=t[5]+nf,i=t[2]-nf;return new Float32Array([e,r,a,0,1,0,s,r,a,1,1,0,s,n,a,1,0,0,e,r,a,0,1,0,s,n,a,1,0,0,e,n,a,0,0,0,s,r,i,0,1,1,e,r,i,1,1,1,e,n,i,1,0,1,s,r,i,0,1,1,e,n,i,1,0,1,s,n,i,0,0,1])}var Ww=`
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
`,Xw=`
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
`,da=class{constructor(e){this.renderer=e,this.device=e.device,this.key="",this.ready=!1,this.width=0,this.height=0,this.mipLevelCount=0,this.topTexture=null,this.bottomTexture=null,this.vertexBuffer=null,this.uniformBuffer=this.device.createBuffer({label:"board-impostor-uniforms",size:64,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.bindGroup=null,this.shared=this.ensureShared(e.shareFrom||e)}ensureShared(e){if(e._impostorShared)return e._impostorShared;let r=this.device,s=r.createShaderModule({label:"board-impostor-mip",code:Ww}),n=r.createRenderPipeline({label:"board-impostor-mip",layout:"auto",vertex:{module:s,entryPoint:"vs"},fragment:{module:s,entryPoint:"fs",targets:[{format:e.format}]},primitive:{topology:"triangle-list"}}),a=r.createSampler({minFilter:"linear",magFilter:"linear"}),i=r.createSampler({minFilter:"linear",magFilter:"linear",mipmapFilter:"linear",maxAnisotropy:8}),o=r.createShaderModule({label:"board-impostor-draw",code:Xw}),c=r.createBindGroupLayout({label:"board-impostor-bgl",entries:[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"float"}},{binding:2,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"float"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,sampler:{type:"filtering"}}]}),l=r.createPipelineLayout({bindGroupLayouts:[c]}),d=new Map,u=b=>{let g=d.get(b);return g||(g=r.createRenderPipeline({label:`board-impostor-draw-${b}x`,layout:l,vertex:{module:o,entryPoint:"vs",buffers:[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:"float32x3"},{shaderLocation:1,offset:12,format:"float32x2"},{shaderLocation:2,offset:20,format:"float32"}]}]},fragment:{module:o,entryPoint:"fs",targets:[{format:e.format}]},primitive:{topology:"triangle-list",frontFace:"ccw",cullMode:"back"},depthStencil:{format:e.depthFormat,depthWriteEnabled:!0,depthCompare:"greater"},multisample:{count:b}}),d.set(b,g),g)};return e._impostorShared={mipPipeline:n,mipSampler:a,faceSampler:i,drawBgl:c,pipelineFor:u},e._impostorShared}bake(e,r){let s=this.renderer,n=s.analytic,a=s.boardBounds;if(!n||!a||!s.stencil)return!1;if(this.ready&&this.key===r)return!0;let{width:i,height:o,mipLevelCount:c}=Vw(a);if(this.width!==i||this.height!==o||!this.topTexture||!this.bottomTexture){this.topTexture?.destroy(),this.bottomTexture?.destroy();let v={size:[i,o],mipLevelCount:c,format:s.format,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING};this.topTexture=this.device.createTexture({...v,label:"board-impostor-top"}),this.bottomTexture=this.device.createTexture({...v,label:"board-impostor-bottom"}),this.width=i,this.height=o,this.mipLevelCount=c,this.bindGroup=this.device.createBindGroup({label:"board-impostor-bg",layout:this.shared.drawBgl,entries:[{binding:0,resource:{buffer:this.uniformBuffer}},{binding:1,resource:this.topTexture.createView()},{binding:2,resource:this.bottomTexture.createView()},{binding:3,resource:this.shared.faceSampler}]})}let l=qw(a);this.vertexBuffer||(this.vertexBuffer=this.device.createBuffer({label:"board-impostor-verts",size:l.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST})),this.device.queue.writeBuffer(this.vertexBuffer,0,l);let d=this.device.createTexture({label:"board-impostor-bake-depth",size:[i,o],format:s.depthFormat,usage:GPUTextureUsage.RENDER_ATTACHMENT}),u=d.createView(),b=s.activeSampleCount,g=n.viewport,p=s.netHighlightActive;s.activeSampleCount=1,n.viewport={x:0,y:0,width:i,height:o};let f=s.analyticGlobalBuffer||s.globalBuffer,m=new ArrayBuffer(112),h=new Float32Array(m),y=of(s);try{let v=(x,M)=>{let E=Hw(a,x);h.fill(0),h.set(E,0),h.set(y,24),this.device.queue.writeBuffer(f,0,m);let T=this.device.createCommandEncoder({label:`board-impostor-bake-${x}`}),A=T.beginRenderPass({colorAttachments:[{view:M.createView({baseMipLevel:0,mipLevelCount:1}),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:{view:u,depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard",stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"}});A.setViewport(0,0,i,o,0,1),A.setScissorRect(0,0,i,o),A.setStencilReference(1);let _={matrix:E,showBoard:!0,boardOpacity:1,hidePaste:!e.showPaste,isolateNet:!1,panelLayer:0,assemblyOpacity:1,hiddenBoardLayers:s.hiddenBoardLayers,xray:!1,litNets:null,interactive:!1,bodyOnly:!1};n.encodeInto(A,null,e.visibleLayers,!1,_),n.encodeBarrels(A,null,E),n.encodeBlended(A,null,e.visibleLayers,_),A.end(),this.encodeMipmaps(T,M,c),this.device.queue.submit([T.finish()])};return v("top",this.topTexture),v("bottom",this.bottomTexture),this.key=r,this.ready=!0,!0}finally{n._lastViewMatrix=null,s.activeSampleCount=b,n.viewport=g,d.destroy()}}encodeMipmaps(e,r,s){let{mipPipeline:n,mipSampler:a}=this.shared;for(let i=1;i<s;i+=1){let o=this.device.createBindGroup({layout:n.getBindGroupLayout(0),entries:[{binding:0,resource:r.createView({baseMipLevel:i-1,mipLevelCount:1})},{binding:1,resource:a}]}),c=e.beginRenderPass({colorAttachments:[{view:r.createView({baseMipLevel:i,mipLevelCount:1}),loadOp:"clear",storeOp:"store",clearValue:{r:0,g:0,b:0,a:0}}]});c.setPipeline(n),c.setBindGroup(0,o),c.draw(3),c.end()}}draw(e,r){if(!this.ready||!this.bindGroup||!this.vertexBuffer)return 0;let s=this.renderer.activeSampleCount||this.renderer.sampleCount;return this.device.queue.writeBuffer(this.uniformBuffer,0,r instanceof Float32Array?r:new Float32Array(r)),e.setPipeline(this.shared.pipelineFor(s)),e.setBindGroup(0,this.bindGroup),e.setVertexBuffer(0,this.vertexBuffer),e.draw(12),1}gpuMemoryBytes(){return this.ready?Math.round(this.width*this.height*4*(4/3)*2):0}dispose(){this.topTexture?.destroy(),this.bottomTexture?.destroy(),this.vertexBuffer?.destroy(),this.uniformBuffer?.destroy(),this.topTexture=null,this.bottomTexture=null,this.vertexBuffer=null,this.bindGroup=null,this.ready=!1}};var Ns=class{constructor(e,r,s,n=16777216){this.device=e,this.usage=r|df.COPY_SRC|df.COPY_DST,this.label=s,this.chunkBytes=n,this.chunks=[],this.usedBytes=0,this.generation=0,this.repacks=0}alloc(e){let s={buffer:null,offset:0,size:Math.max(4,Math.ceil(e/4)*4),chunk:null};return this.place(s,null),s}place(e,r){let{size:s}=e,n=null;if(s<=this.chunkBytes/2)for(let o of this.chunks)o===r||o.dedicated||o.free.forEach((c,l)=>{c.size>=s&&(!n||c.size<n.range.size)&&(n={chunk:o,index:l,range:c})});let a,i;if(n)({chunk:a}=n),i=n.range.offset,n.range.size===s?a.free.splice(n.index,1):a.free[n.index]={offset:i+s,size:n.range.size-s};else{let o=s>this.chunkBytes/2,c=o?s:this.chunkBytes;a={buffer:this.device.createBuffer({label:`${this.label}-${this.chunks.length}`,size:c,usage:this.usage}),size:c,free:c>s?[{offset:s,size:c-s}]:[],used:0,live:new Set,dedicated:o},this.chunks.push(a),i=0}a.used+=s,a.live.add(e),this.usedBytes+=s,Object.assign(e,{buffer:a.buffer,offset:i,chunk:a})}write(e,r){this.device.queue.writeBuffer(e.buffer,e.offset,r)}free(e){let{chunk:r}=e;if(!(!r||!r.live.has(e))){if(this.release(r,e),e.chunk=null,!r.live.size){this.drop(r);return}!r.dedicated&&r.used<r.size*.5&&this.chunks.length>1&&this.repack(r)}}release(e,r){e.used-=r.size,e.live.delete(r),this.usedBytes-=r.size;let s=e.free,n=s.findIndex(a=>a.offset>r.offset);n<0&&(n=s.length),s.splice(n,0,{offset:r.offset,size:r.size}),n+1<s.length&&s[n].offset+s[n].size===s[n+1].offset&&(s[n].size+=s[n+1].size,s.splice(n+1,1)),n>0&&s[n-1].offset+s[n-1].size===s[n].offset&&(s[n-1].size+=s[n].size,s.splice(n,1))}drop(e){e.buffer.destroy?.(),this.chunks.splice(this.chunks.indexOf(e),1)}repack(e){let r=this.device.createCommandEncoder({label:`${this.label}-repack`});for(let s of[...e.live]){let n={buffer:s.buffer,offset:s.offset};this.release(e,s),this.place(s,e),r.copyBufferToBuffer(n.buffer,n.offset,s.buffer,s.offset,s.size)}this.device.queue.submit([r.finish()]),this.drop(e),this.generation+=1,this.repacks+=1}reservedBytes(){return this.chunks.reduce((e,r)=>e+r.size,0)}destroy(){for(let e of this.chunks)e.buffer.destroy?.();this.chunks=[],this.usedBytes=0}},df=globalThis.GPUBufferUsage||{COPY_SRC:4,COPY_DST:8};var Go=Object.freeze(["decl","vs-out","vs-end","fs-begin","fs-return"]),$w={decl:"decl","vs-out":"vsOut","vs-end":"vsEnd","fs-begin":"fsBegin"},Yw=/^[ \t]*\/\/ @feature:[a-z-]+\n/gm;function Ee(t){if(!Go.includes(t))throw new Error(`Unknown shader hook ${t}`);return`// @feature:${t}
`}function He(t){return t.replace(Yw,"")}function Ko(t){return Cs(t).map(e=>e.name).join("+")}function Cs(t=[]){let e=new Set;for(let r of t){if(!r?.name||!/^[a-z][a-z0-9-]*$/.test(r.name))throw new Error(`Bad shader feature name ${r?.name}`);if(e.has(r.name))throw new Error(`Shader feature ${r.name} given twice`);e.add(r.name)}return[...t].sort((r,s)=>r.name<s.name?-1:r.name>s.name?1:0)}function Jw(t,e="shader"){for(let r of Go){let s=Vo(t,r).length;if(s!==1)throw new Error(`${e}: hook ${r} appears ${s} times, expected once`)}ff(t,e)}function uf(t,e=[],r={}){let s=Cs(e);if(!s.length)return He(t);let n=`${r.family||"shader"}${r.instanced?" (instanced)":""}`;Jw(t,n);let a=t;for(let i of Go){if(i==="fs-return"){let{start:u,end:b,indent:g,expression:p}=ff(a,n),f=s.reduce((m,h)=>h.fsReturn?h.fsReturn(m,r):m,p);a=`${a.slice(0,u)}${g}return ${f};
${a.slice(b)}`;continue}let o=$w[i],c=s.map(u=>u[o]?.(r)).filter(Boolean),[l]=Vo(a,i),d=c.map(u=>u.endsWith(`
`)?u:`${u}
`).join("");a=`${a.slice(0,l.index)}${d}${a.slice(l.index+l[0].length)}`}return He(a)}function Vo(t,e){return[...t.matchAll(new RegExp(`^[ \\t]*// @feature:${e}\\n`,"gm"))]}function ff(t,e){let[r]=Vo(t,"fs-return"),s=r.index+r[0].length,n=t.slice(s).match(/^([ \t]*)return (.+);\n/);if(!n)throw new Error(`${e}: hook fs-return is not followed by a return line`);return{start:r.index,end:s+n[0].length,indent:n[1],expression:n[2]}}var ua=64,Qw=1,Zw=0,Ho=`
fn featureHidden(id: u32) -> bool {
  return id < arrayLength(&hiddenMask) && hiddenMask[id] == 0u;
}
`,fa=jn;function hf(t,e=0){let r=0;for(let a of fa(t))r=Math.max(r,a);let s=ua,n=r+1;for(;s<n;)s*=2;return Math.max(s,Math.floor(e)||0)}function pf(t,e){let r=Math.max(ua,Math.floor(e)||0),s=new Uint32Array(r);s.fill(Qw);for(let n of fa(t))n<r&&(s[n]=Zw);return s}function e1(t){let e=Number(t.drillWidthMm)||0,r=Number(t.drillHeightMm)||e,s=Math.min(e,r),n=Math.min(Number(t.outerWidthMm)||0,Number(t.outerHeightMm)||0),a=Number.isFinite(t.platingThicknessMm)?t.platingThicknessMm:Math.max(0,(n-s)/2),i=(Number(t.rotationDeg)||0)*Math.PI/180+(r>e?Math.PI/2:0);return{x:t.centerMm[0]/1e3,y:-t.centerMm[1]/1e3,drillRadius:s/2e3,outerRadius:(s/2+a)/1e3,halfLength:Math.abs(e-r)/2e3,angle:Math.abs(e-r)>0?-i:0,startZ:t.startZMm/1e3,endZ:t.endZMm/1e3,netId:t.netId||0,objectId:t.objectFeatureId||0,startLayerId:t.startLayerId||0,endLayerId:t.endLayerId||0}}function Xo(t,e){let r=new Map((e||[]).map(s=>[Number(s.id),Number(s.thickness_mm)||0]));return(t||[]).map(s=>{let n=i=>Math.max(0,(r.get(Number(i))||0)/2-.001),a=s.startZMm>=s.endZMm?1:-1;return{...s,startZMm:s.startZMm+a*n(s.startLayerId),endZMm:s.endZMm-a*n(s.endLayerId)}})}var Os=0,qo=16,Wo=24,Ps=32,bf=48,gf=Object.freeze({arrayStride:bf,stepMode:"instance",attributes:Object.freeze([Object.freeze({shaderLocation:3,offset:Os,format:"float32x4"}),Object.freeze({shaderLocation:4,offset:qo,format:"float32x2"}),Object.freeze({shaderLocation:6,offset:Wo,format:"float32x2"}),Object.freeze({shaderLocation:5,offset:Ps,format:"uint32x4"})])}),$o=48,ha=`struct Input {
  @location(0) unit: vec3f,
  @location(1) normal: vec3f,
  @location(2) radiusMix: f32,
  @location(3) dimensions: vec4f,
  @location(4) span: vec2f,
  @location(5) ids: vec4u,
  @location(6) shape: vec2f,
};`,mf=`struct Barrel {
  dimensions: vec4f,
  span: vec2f,
  shape: vec2f,
  ids: vec4u,
};
@group(0) @binding(6) var<storage, read> barrels: array<Barrel>;`;function yf(t,e,r){let s=new ArrayBuffer(Math.max(r,t.length)*e),n=new DataView(s);return t.forEach((a,i)=>{let o=i*e,c=e1(a);n.setFloat32(o+Os,c.x,!0),n.setFloat32(o+Os+4,c.y,!0),n.setFloat32(o+Os+8,c.drillRadius,!0),n.setFloat32(o+Os+12,c.outerRadius,!0),n.setFloat32(o+qo,c.startZ,!0),n.setFloat32(o+qo+4,c.endZ,!0),n.setFloat32(o+Wo,c.halfLength,!0),n.setFloat32(o+Wo+4,c.angle,!0),n.setUint32(o+Ps,c.netId,!0),n.setUint32(o+Ps+4,c.objectId,!0),n.setUint32(o+Ps+8,c.startLayerId,!0),n.setUint32(o+Ps+12,c.endLayerId,!0)}),s}function vf(t){return yf(t,bf,0)}function xf(t){return yf(t,$o,1)}var Yo=t=>`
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
`,t1=Object.freeze([.231,.51,.965]),pa=`const LIT_NET = vec3f(${t1.join(", ")});
fn litColor(net: u32) -> vec3f {
  if (net != 0u && net < arrayLength(&netMask)) {
    let packed = netMask[net];
    if ((packed >> 24u) != 0u) {
      return vec3f(f32((packed >> 16u) & 255u), f32((packed >> 8u) & 255u), f32(packed & 255u)) / 255.0;
    }
  }
  return LIT_NET;
}`,wf=`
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
${pa}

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

${Yo(10)}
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
`,r1={compare:"always",passOp:"keep"},ba=Object.freeze({shapeMask:{face:{compare:"always",passOp:"replace",depthFailOp:"keep"},read:255,write:128,reference:128,color:!1,depth:!1,depthTest:!0},fan:{face:{compare:"always",passOp:"invert",depthFailOp:"keep"},read:255,write:64,reference:0,color:!1,depth:!1,depthTest:!0},coverSubtract:{face:{compare:"not-equal",passOp:"replace",failOp:"keep"},read:64,write:192,reference:128,color:!1,depth:!1},shapeAdd:{face:{compare:"greater",passOp:"replace"},read:160,write:33,reference:32,color:!0,depth:!0},coverMark:{face:{compare:"equal",passOp:"replace",failOp:"keep"},read:192,write:1,reference:65,color:!1,depth:!1,depthTest:!0},coverAdd:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:224,write:96,reference:64,color:!0,depth:!0},coverClear:{face:{compare:"always",passOp:"zero"},read:255,write:64,reference:0,color:!1,depth:!1},shapeLay:{face:{compare:"greater",passOp:"replace"},read:160,write:32,reference:32,color:!1,depth:!1,depthTest:!0},coverLay:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:224,write:96,reference:64,color:!1,depth:!1,depthTest:!0},shapeBlend:{face:{compare:"greater",passOp:"replace"},read:160,write:32,reference:32,color:!0,depth:!0},coverBlend:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:224,write:96,reference:64,color:!0,depth:!0},tintCovered:{face:{compare:"equal",passOp:"keep"},read:33,write:0,reference:33,color:!0,depth:!0},tintPlain:{face:{compare:"equal",passOp:"keep"},read:33,write:0,reference:32,color:!0,depth:!0},footShape:{face:{compare:"always",passOp:"replace"},read:0,write:2,reference:2,color:!1,depth:!1},footCover:{face:{compare:"equal",passOp:"replace",failOp:"keep"},read:64,write:2,reference:66,color:!1,depth:!1},tintHigh:{face:{compare:"equal",passOp:"replace"},read:34,write:4,reference:38,color:!0,depth:!0},tintHighCopper:{face:{compare:"equal",passOp:"invert"},read:39,write:4,reference:33,color:!0,depth:!0},tintLow:{face:{compare:"equal",passOp:"replace"},read:34,write:4,reference:36,color:!0,depth:!0},clearLay:{face:{compare:"always",passOp:"zero"},read:0,write:224,reference:0,color:!1,depth:!1},shapeOnFoot:{face:{compare:"equal",passOp:"invert"},read:166,write:32,reference:6,color:!0,depth:!0},shapeOffFoot:{face:{compare:"equal",passOp:"invert"},read:166,write:32,reference:4,color:!0,depth:!0},coverOnFoot:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:230,write:96,reference:70,color:!0,depth:!0},coverOffFoot:{face:{compare:"equal",passOp:"invert",failOp:"keep",depthFailOp:"keep"},read:230,write:96,reference:68,color:!0,depth:!0},clearFoot:{face:{compare:"always",passOp:"zero"},read:0,write:6,reference:0,color:!1,depth:!1},coat:{face:{compare:"equal",passOp:"replace",failOp:"keep",depthFailOp:"keep"},read:2,write:4,reference:4,color:!0,depth:!0},solid:{face:r1,read:0,write:0,reference:0,color:!0,depth:!0},clear:{face:{compare:"always",passOp:"zero"},read:255,write:224,reference:0,color:!1,depth:!1}});var ga=64,Jo=128,Mf=48,s1=.51,Qo=6,kf=`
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
${pa}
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
${Yo(7)}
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
  return vec4f(view.color.rgb * shade, ${s1});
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
`,Sf=`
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
`;var Ef=`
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
${Yo(3)}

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
`;var Tf=32,ya=.6,n1=`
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
const PING: f32 = ${ya.toFixed(3)};
${pa}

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
`,ma=class{constructor(e){this.renderer=e,this.device=e.device,this.width=0,this.height=0,this.targets=null,this.uniform=this.device.createBuffer({label:"highlight",size:Tf,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});let r=this.device.createShaderModule({label:"highlight",code:n1});this.layout=this.device.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"uint"}},{binding:2,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}}]}),this.noNets=this.device.createBuffer({label:"highlight-no-nets",size:16,usage:GPUBufferUsage.STORAGE}),this.pipeline=this.device.createRenderPipeline({label:"highlight",layout:this.device.createPipelineLayout({bindGroupLayouts:[this.layout]}),vertex:{module:r,entryPoint:"vs"},fragment:{module:r,entryPoint:"fs",targets:[{format:e.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"zero",dstFactor:"one",operation:"add"}}}]},primitive:{topology:"triangle-list"}})}ensure(e,r){if(this.targets&&this.width===e&&this.height===r)return this.targets;this.destroyTargets();let s=this.device.createTexture({label:"highlight-ids",size:[e,r],format:"rg32uint",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),n=this.device.createTexture({label:"highlight-depth",size:[e,r],format:this.renderer.depthFormat,usage:GPUTextureUsage.RENDER_ATTACHMENT});return this.width=e,this.height=r,this.targets={ids:s,depth:n,bindGroup:null,bound:null,idsView:s.createView(),depthView:n.createView()},this.targets}bindGroup(e,r){let s=this.targets,n=e||this.noNets;return(!s.bindGroup||s.bound?.nets!==n||s.bound?.netMask!==r)&&(s.bindGroup=this.device.createBindGroup({layout:this.layout,entries:[{binding:0,resource:{buffer:this.uniform}},{binding:1,resource:s.idsView},{binding:2,resource:{buffer:n}},{binding:3,resource:{buffer:r}}]}),s.bound={nets:n,netMask:r}),s.bindGroup}write({width:e,height:r,ping:s,scale:n,feature:a}){let i=new ArrayBuffer(Tf),o=new Float32Array(i),c=new Uint32Array(i);o.set([e,r,1/e,1/r,s,n],0),c[6]=a>>>0,this.device.queue.writeBuffer(this.uniform,0,i)}gpuMemoryBytes(){return this.targets?this.width*this.height*(8+(this.renderer.stencil?8:4)):0}destroyTargets(){this.targets&&(this.targets.ids.destroy(),this.targets.depth.destroy(),this.targets=null)}dispose(){this.destroyTargets(),this.uniform.destroy(),this.noNets.destroy()}};var Ma=Object.freeze([.35,-.5,.8,0]);function Af(t){let[e,r,s]=Ma,n=[0,1,2].map(i=>t[i*4]*e+t[i*4+1]*r+t[i*4+2]*s),a=Math.hypot(...n)||1;return[...n.map(i=>i/a),0]}var rc=20,It=256,Zo=112,Ir="rg32uint",Hr=It/4,i1=256,ec={compare:"always",passOp:"zero"},o1={compare:"always",passOp:"replace"},c1={compare:"not-equal",passOp:"keep"},l1={compare:"equal",passOp:"keep"},Bf="fn dequant(p: vec3f) -> vec3f { return draw.quantMin.xyz + p * draw.quantSize.xyz; }",Nf=32,Cf=`  let plating = input.dimensions.w - input.dimensions.z;
  let rim = select(1.0, ${(1/Math.cos(Math.PI/Nf)).toFixed(6)}, input.radiusMix > 1.5);
  let radius = mix(max(input.dimensions.z - plating, input.dimensions.z * 0.5), input.dimensions.z, min(input.radiusMix, 1.0)) * rim;
  let turn = vec2f(cos(input.shape.y), sin(input.shape.y));
  let local = vec2f(input.unit.x * radius + select(-input.shape.x, input.shape.x, input.unit.x >= 0.0), input.unit.y * radius);
  let planar = vec2f(local.x * turn.x - local.y * turn.y, local.x * turn.y + local.y * turn.x);
  let turnedNormal = vec3f(input.normal.x * turn.x - input.normal.y * turn.y, input.normal.x * turn.y + input.normal.y * turn.x, input.normal.z);
`,ka=`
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
${Bf}
@group(0) @binding(3) var<storage, read> hiddenMask: array<u32>;
@group(0) @binding(4) var<storage, read> netMask: array<u32>;
${Ho}
${ks}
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
`,d1=He(ka),Sa=`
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
${Bf}
@group(0) @binding(3) var<storage, read> hiddenMask: array<u32>;
@group(0) @binding(4) var<storage, read> netMask: array<u32>;
${Ho}
${ks}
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
`,u1=He(Sa),nc=`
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
${ks}
${Ee("decl")}${ha}
struct Output {
  @builtin(position) position: vec4f,
  @location(0) normal: vec3f,
  @location(1) @interpolate(flat) netId: u32,
  @location(2) @interpolate(flat) objectId: u32,
${Ee("vs-out")}  @location(3) @interpolate(flat) visible: u32,
};
@vertex fn vs(input: Input) -> Output {
${Cf}  let z0 = input.span.x + layerOffsets[input.ids.z];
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
`,f1=He(nc),ac=`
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
${ks}
${Ee("decl")}${ha}
struct Output {
  @builtin(position) position: vec4f,
  @location(3) @interpolate(flat) netId: u32,
  @location(0) @interpolate(flat) objectId: u32,
${Ee("vs-out")}  @location(1) @interpolate(flat) visible: u32,
};
@vertex fn vs(input: Input) -> Output {
${Cf}  let world = vec3f(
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
`,h1=He(ac);function _r(t,e){return e.reduce((r,[s,n])=>{if(r.split(s).length!==2)throw new Error(`Shader variant anchor not found once: ${s.slice(0,60)}`);return r.replace(s,()=>n)},t)}var ic=[`  padding0: u32,
  padding1: u32,`,`  selectedOccurrence: u32,
  occurrenceBase: u32,`],Ea=[["  padding2: u32,","  emphasisStride: u32,"],["fn netEmphasized(id: u32) -> bool {",`${Id}fn netEmphasized(id: u32) -> bool {`]],Of="  let lit = netEmphasized(input.netId) || (globals.activeNet != 0u && input.netId == globals.activeNet);",Pf=`  let lit = emphasisOf(input.occurrence, input.netId) != 0u
    || (input.occurrence == globals.selectedOccurrence && globals.activeNet != 0u && input.netId == globals.activeNet);`,oc=_r(ka,[ic,[`  @location(3) world: vec3f,
};`,`  @location(3) world: vec3f,
  @location(4) @interpolate(flat) occurrence: u32,
  // Mask and silkscreen opacity of this occurrence's own stackup separation (SB2-31f).
  @location(5) @interpolate(flat) fade: f32,
};`],[`@vertex fn vs(input: VertexInput) -> VertexOutput {
  var output: VertexOutput;
  output.world = dequant(input.position) + draw.offset.xyz;
  output.position = globals.viewProjection * vec4f(output.world, 1.0);
  output.normal = normalize(input.normal);`,`${Bs}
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
  let selectedComponent = here && component && globals.selectedFeature != 0u && input.objectId == globals.selectedFeature;`],...Ea,["      base = vec3f(0.08, 1.0, 0.2) * pulse;","      base = emphasisColor(mark, vec3f(0.08, 1.0, 0.2)) * pulse;"],["  var alpha = draw.flags.y;","  var alpha = draw.flags.y * input.fade;"]]),Ff=He(oc),cc=_r(Sa,[ic,[`  @location(0) @interpolate(flat) objectId: u32,
};`,`  @location(0) @interpolate(flat) objectId: u32,
  @location(1) @interpolate(flat) occurrence: u32,
};`],[`@vertex fn vs(input: Input) -> Output {
  var output: Output;
  output.position = globals.viewProjection * vec4f(dequant(input.position) + draw.offset.xyz, 1.0);`,`${Bs}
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
${Ee("fs-return")}  return vec2u(input.occurrence, select(input.objectId, 0u, kind == 0u));`],...Ea,[Of,Pf]]),Lf=He(cc),p1=`struct Placement { r0: vec4f, r1: vec4f, r2: vec4f, ids: vec4u };
@group(0) @binding(8) var<storage, read> placements: array<Placement>;
fn place(p: Placement, v: vec3f) -> vec3f {
  return vec3f(dot(p.r0.xyz, v) + p.r0.w, dot(p.r1.xyz, v) + p.r1.w, dot(p.r2.xyz, v) + p.r2.w);
}
fn turn(p: Placement, n: vec3f) -> vec3f {
  return vec3f(dot(p.r0.xyz, n), dot(p.r1.xyz, n), dot(p.r2.xyz, n));
}`,If="@group(0) @binding(1) var<uniform> draw: Draw;",Ta=[If,`${If}
${p1}`],Aa=["  output.objectId = input.objectId;","  output.objectId = select(placement.ids.x, input.objectId, input.objectId != 0u);"],jf=["  let index = listedOccurrence(u32(draw.material.w + 0.5), instance);",`  let placement = placements[draw.placement.x + instance % draw.placement.y];
  let index = listedOccurrence(u32(draw.material.w + 0.5), instance / draw.placement.y);`],Df=_r(ka,[Ta,[`@vertex fn vs(input: VertexInput) -> VertexOutput {
  var output: VertexOutput;
  output.world = dequant(input.position) + draw.offset.xyz;`,`@vertex fn vs(input: VertexInput, @builtin(instance_index) instance: u32) -> VertexOutput {
  let placement = placements[draw.placement.x + instance];
  var output: VertexOutput;
  output.world = place(placement, dequant(input.position)) + draw.offset.xyz;`],["  output.normal = normalize(input.normal);","  output.normal = normalize(turn(placement, input.normal));"],Aa]),Uf=_r(oc,[Ta,jf,["occurrence.model * vec4f(dequant(input.position) + draw.offset.xyz + lift, 1.0)","occurrence.model * vec4f(place(placement, dequant(input.position)) + draw.offset.xyz + lift, 1.0)"],["(occurrence.normal * vec4f(input.normal, 0.0))","(occurrence.normal * vec4f(turn(placement, input.normal), 0.0))"],Aa]),zf=_r(Sa,[Ta,[`@vertex fn vs(input: Input) -> Output {
  var output: Output;
  output.position = globals.viewProjection * vec4f(dequant(input.position) + draw.offset.xyz, 1.0);`,`@vertex fn vs(input: Input, @builtin(instance_index) instance: u32) -> Output {
  let placement = placements[draw.placement.x + instance];
  var output: Output;
  output.position = globals.viewProjection * vec4f(place(placement, dequant(input.position)) + draw.offset.xyz, 1.0);`],Aa]),Gf=_r(cc,[Ta,jf,["occurrence.model * vec4f(dequant(input.position) + draw.offset.xyz + lift, 1.0)","occurrence.model * vec4f(place(placement, dequant(input.position)) + draw.offset.xyz + lift, 1.0)"],Aa]),Kf=He(Df),Vf=He(Uf),Hf=He(zf),qf=He(Gf),tc=64,b1=6,g1=`${mf}
${Bs}
struct Input {
  @location(0) unit: vec3f,
  @location(1) normal: vec3f,
  @location(2) radiusMix: f32,
};`;function Wf(t,e,r=[]){return _r(t,[ic,[`@group(0) @binding(2) var<storage, read> layerOffsets: array<f32>;
`,""],[ha,g1],["@vertex fn vs(input: Input) -> Output {",`struct Record {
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
  output.occurrence = index + 1u + globals.occurrenceBase;`],...r])}var Xf=Wf(nc,`  output.position = globals.viewProjection * vec4f(world, 1.0);
  output.normal = turnedNormal;`,[[`  let z0 = input.span.x + layerOffsets[input.ids.z];
  let z1 = input.span.y + layerOffsets[input.ids.w];`,`  let z0 = input.span.x + layerOffsets[input.ids.z] * spread;
  let z1 = input.span.y + layerOffsets[input.ids.w] * spread;`],[`  output.normal = turnedNormal;
  output.netId`,`  output.normal = (occurrence.normal * vec4f(turnedNormal, 0.0)).xyz;
  output.netId`],[`  @location(3) @interpolate(flat) visible: u32,
};`,`  @location(3) @interpolate(flat) visible: u32,
  @location(4) @interpolate(flat) occurrence: u32,
};`],["  let selected = netEmphasized(input.netId) || (globals.activeNet != 0u && input.netId == globals.activeNet);",`  let mark = emphasisOf(input.occurrence, input.netId);
  let selected = mark != 0u
    || (input.occurrence == globals.selectedOccurrence && globals.activeNet != 0u && input.netId == globals.activeNet);`],...Ea,["      base = vec3f(0.1, 1.0, 0.22) * (","      base = emphasisColor(mark, vec3f(0.1, 1.0, 0.22)) * ("]]),$f=Wf(ac,`  output.position = globals.viewProjection * vec4f(world, 1.0);
  output.objectId`,[["mix(input.span.x + layerOffsets[input.ids.z], input.span.y + layerOffsets[input.ids.w], input.unit.z)","mix(input.span.x + layerOffsets[input.ids.z] * spread, input.span.y + layerOffsets[input.ids.w] * spread, input.unit.z)"],[`  @location(1) @interpolate(flat) visible: u32,
};`,`  @location(1) @interpolate(flat) visible: u32,
  @location(2) @interpolate(flat) occurrence: u32,
};`],["  return vec2u(1u, input.objectId);","  return vec2u(input.occurrence, input.objectId);"],...Ea,[Of,Pf]]),Yf=He(Xf),Jf=He($f),Qf=`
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
${Bs}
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
`,Zf=`${Qf}
@fragment fn fs(input: Output) -> @location(0) vec4f {
${Ee("fs-begin")}  let light = normalize(globals.lightDirection.xyz);
${Ee("fs-return")}  return vec4f(draw.color.rgb * (0.45 + max(dot(normalize(input.normal), light), 0.0) * 0.55), 1.0);
}
`,eh=He(Zf),th=`${Qf}
@fragment fn fs(input: Output) -> @location(0) vec2u {
${Ee("fs-begin")}${Ee("fs-return")}  return vec2u(input.occurrence, 0u);
}
`,rh=He(th),lc=`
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
`,_f=[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:"float32x3"},{shaderLocation:1,offset:12,format:"float32x3"}]}],N_=Object.freeze({main:Ff,pick:Lf,barrel:Yf,barrelPick:Jf,box:eh,boxPick:rh,cull:lc,component:Kf,componentInstanced:Vf,componentPick:Hf,componentPickInstanced:qf}),sh=Object.freeze({main:{output:"color",single:ka,instanced:oc,world:["output.world","output.world"]},pick:{output:"pick",single:Sa,instanced:cc,world:["(dequant(input.position) + draw.offset.xyz)","world"]},barrel:{output:"color",single:nc,instanced:Xf,world:["world","(occurrence.model * vec4f(world, 1.0)).xyz"]},barrelPick:{output:"pick",single:ac,instanced:$f,world:["world","(occurrence.model * vec4f(world, 1.0)).xyz"]},component:{output:"color",single:Df,instanced:Uf,world:["output.world","output.world"]},componentPick:{output:"pick",single:zf,instanced:Gf,world:["(place(placement, dequant(input.position)) + draw.offset.xyz)","world"]},box:{output:"color",single:null,instanced:Zf,world:[null,"(occurrence.model * vec4f(local, 1.0)).xyz"]},boxPick:{output:"pick",single:null,instanced:th,world:[null,"(occurrence.model * vec4f(local, 1.0)).xyz"]}}),C_=Object.freeze(Object.keys(sh));function va(t,e,r=[]){let s=sh[t],n=s?.[e?"instanced":"single"];if(!n)throw new Error(`No ${e?"instanced":"one-board"} ${t} shader`);return uf(n,r,{family:t,instanced:e,output:s.output,world:s.world[e?1:0]})}var O_=Object.freeze({main:d1,pick:u1,barrel:f1,barrelPick:h1,mainInstanced:Ff,pickInstanced:Lf,barrelInstanced:Yf,barrelPickInstanced:Jf,component:Kf,componentInstanced:Vf,componentPick:Hf,componentPickInstanced:qf,box:eh,boxPick:rh,cull:lc}),m1=new Float32Array(256),br=class t{static async create(e,{sampleCount:r=4}={}){if(!navigator.gpu)throw new Error("WebGPU is unavailable in this browser");let s=await navigator.gpu.requestAdapter({powerPreference:"high-performance"});if(!s)throw new Error("No WebGPU adapter is available");let n=s.features.has("depth32float-stencil8"),a=await s.requestDevice(n?{requiredFeatures:["depth32float-stencil8"]}:void 0);return new t(e,a,{stencil:n,sampleCount:r})}constructor(e,r,{shareFrom:s=null,stencil:n=!1,sampleCount:a=1}={}){if(this.canvas=e,this.device=r,this.shareFrom=s,this.stencil=s?s.stencil:!!n,this.sampleCount=s?s.sampleCount:a===4?4:1,this.activeSampleCount=this.sampleCount,this.disposed=!1,this._interactivePrewarmed=!1,this.depthFormat=this.stencil?"depth32float-stencil8":"depth32float",this.version=0,this.barrelColor=[.55,.35,.16,.78],this.alwaysInstanced=!!s,this.occurrenceBase=0,s?(this.context=s.context,this.format=s.format):(r.addEventListener("uncapturederror",i=>{console.error(`Uncaptured WebGPU error: ${i.error?.message||i.error}`)}),r.lost.then(i=>{i.reason!=="destroyed"&&console.error(`WebGPU device lost: ${i.reason}`,i.message)}),this.context=e.getContext("webgpu"),this.format=navigator.gpu.getPreferredCanvasFormat(),this.context.configure({device:r,format:this.format,alphaMode:"opaque"})),this.entries=[],this.barrels=null,this.drawSlotCapacity=i1,this.drawSlotBuffer=this.createDrawSlotBuffer(this.drawSlotCapacity),this.drawStaging=new Float32Array(this.drawSlotCapacity*Hr),this.drawStagingU32=new Uint32Array(this.drawStaging.buffer),this.freeDrawSlots=[],this.nextDrawSlot=0,this.lastLayerOffsets=new Float32Array(256),this.layerOffsetsUploaded=!1,this.layerOffsetsVersion=0,this.drawStateCache=null,this.globalBuffer=r.createBuffer({size:Zo,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.analyticGlobalBuffer=s?r.createBuffer({label:"analytic-globals",size:Zo,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}):null,this.layerOffsetBuffer=r.createBuffer({size:1024,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.occurrenceMatrices=[[...lt]],this.occurrenceKeys=["0"],this.occurrenceHiddenLayers=[[]],this.occurrenceExplode=[null],this.identityOnly=!0,this.occurrenceCapacity=1,this.occurrenceBuffer=this.createOccurrenceBuffer(this.occurrenceCapacity),this.device.queue.writeBuffer(this.occurrenceBuffer,0,ia(this.occurrenceMatrices)),this.barrelRecordBuffer=r.createBuffer({label:"barrel-records",size:$o,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.placementBuffer=r.createBuffer({label:"component-placements",size:tc,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.componentPipelineSets=new Map,this.instancedPipelines=null,this.shaderFeatures=[],this.shaderFeatureKey="",this.featurePipelineSets=new Map,this.pipelineSetKinds=new WeakMap,this.listBuffer=this.createListBuffer(this.occurrenceCapacity),this.slotCapacity=0,this.slotArgs=new Uint32Array(0),this.slotClasses=new Uint32Array(0),this.freeSlots=[],this.nextSlot=2,this.argsBuffer=null,this.classesBuffer=null,this.growSlots(256),this.setSlot(0,0,4),this.setSlot(1,0,4),this.cull=null,this.box=null,this.boardBounds=null,this.selectedOccurrence=-1,this.lodOverride=null,this.lodThresholds={...Dt},this.innerCopperAtFull=!0,this.innerCopperMode="all",this.cullCounts={full:0,board:0,body:0,box:0,culled:0},this._cpuLod=oa,this.frameStats={triangles:0,draws:0},this.impostor=null,this.componentProxy=null,this.boxColor=[.24,.36,.28,1],s)for(let i of["bindGroupLayout","pipelineLayout","vertexBuffers","pipeline","pickPipeline","barrelPipeline","barrelPickPipeline","singlePipelines"])this[i]=s[i];else this.createSinglePipelines();this.depth=null,this.depthView=null,this.colorTarget=null,this.colorTargetView=null,this.pickDepth=null,this.pickDepthView=null,this.pickTexture=null,this.pickTextureView=null,this.insetColor=null,this.pickSerial=Promise.resolve(),this.bundleCache=new Map,this.globalScratch=new ArrayBuffer(Zo),this.globalScratchF32=new Float32Array(this.globalScratch),this.globalScratchView=new DataView(this.globalScratch),this.barrelDrawScratch=new Float32Array(It/4),this.nextEntryId=1,this.hiddenFeatureIds=new Set,this.showPlaceholders=!0,this.hiddenBoardLayers=new Set,this.featureMaskCapacity=ua,this.featureMaskBuffer=this.createFeatureMaskBuffer(this.featureMaskCapacity),this.uploadFeatureMask(),this.emphasizedNetIds=new Set,this.occurrenceEmphasis=null,this.emphasisStride=0,this.dimCopper=!1,this.netMaskCapacity=Ms,this.netMaskBuffer=this.createNetMaskBuffer(this.netMaskCapacity),this.uploadNetMask(),s&&this.setOccurrences([])}createSinglePipelines(){let e=this.device;this.bindGroupLayout=e.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:4,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:5,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:6,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:7,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:8,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}]});let r=e.createPipelineLayout({bindGroupLayouts:[this.bindGroupLayout]});this.pipelineLayout=r;let s=this.vertexBuffers=[{arrayStride:rc,attributes:[{shaderLocation:0,offset:0,format:"unorm16x4"},{shaderLocation:1,offset:8,format:"snorm8x4"},{shaderLocation:2,offset:12,format:"uint32"},{shaderLocation:3,offset:16,format:"uint32"}]}];this.singlePipelines=this.makePipelineSet(!1,[]),this.pipeline=this.singlePipelines.main,this.pickPipeline=this.singlePipelines.pick,this.barrelPipeline=this.singlePipelines.barrel,this.barrelPickPipeline=this.singlePipelines.barrelPick}makeMainPipelines(e,r){let s=this.pipelineLayout,n=this.vertexBuffers,a=(c,l)=>this.makePipeline(s,e,this.format,n,`${c}${r}`,l),i=a("main",{stencil:ec,blend:!1}),o=a("main-blend");return{main:i,mark:this.stencil?a("main-mark",{stencil:o1,blend:!1}):i,blend:o,translucent:a("main-translucent",{depthWrite:!1,cullMode:"back"}),mask:this.stencil?a("mask",{stencil:c1}):o,maskCovered:this.stencil?a("mask-covered",{stencil:l1,constants:{COVERED:1}}):null}}createOccurrenceBuffer(e){return this.device.createBuffer({label:"occurrences",size:e*160,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}createListBuffer(e){return this.device.createBuffer({label:"visible-occurrences",size:e*4*Uint32Array.BYTES_PER_ELEMENT,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}growSlots(e){let r=new Uint32Array(e*5);r.set(this.slotArgs);let s=new Uint32Array(e).fill(4);s.set(this.slotClasses),this.slotArgs=r,this.slotClasses=s,this.slotCapacity=e,this.argsBuffer?.destroy?.(),this.classesBuffer?.destroy?.(),this.argsBuffer=this.device.createBuffer({label:"indirect-args",size:r.byteLength,usage:GPUBufferUsage.INDIRECT|GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.classesBuffer=this.device.createBuffer({label:"draw-classes",size:s.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.device.queue.writeBuffer(this.argsBuffer,0,r),this.device.queue.writeBuffer(this.classesBuffer,0,s),this.cull&&(this.cull.bindGroup=this.makeCullBindGroup()),this.bundleCache?.clear()}setSlot(e,r,s){this.slotArgs.fill(0,e*5,e*5+5),this.slotArgs[e*5]=r,this.slotClasses[e]=s,this.device.queue.writeBuffer(this.argsBuffer,e*20,this.slotArgs,e*5,5),this.device.queue.writeBuffer(this.classesBuffer,e*4,this.slotClasses,e,1)}allocSlot(e,r){let s=this.freeSlots.length?this.freeSlots.pop():this.nextSlot++;return s>=this.slotCapacity&&this.growSlots(this.slotCapacity*2),this.setSlot(s,e,r),s}get occurrenceCount(){return this.occurrenceMatrices.length}setOccurrences(e){let{matrices:r,keys:s,hiddenLayers:n,explode:a}=tf(e??[lt]);this.occurrenceMatrices=r,this.occurrenceKeys=s,this.occurrenceHiddenLayers=n,this.occurrenceExplode=a,this.identityOnly=!this.alwaysInstanced&&r.length===1&&Do(r[0]),this.identityOnly||this.ensureInstancedPipelines(),r.length>this.occurrenceCapacity&&(this.occurrenceBuffer?.destroy?.(),this.listBuffer?.destroy?.(),this.occurrenceCapacity=Math.max(r.length,this.occurrenceCapacity*2),this.occurrenceBuffer=this.createOccurrenceBuffer(this.occurrenceCapacity),this.listBuffer=this.createListBuffer(this.occurrenceCapacity),this.cull&&(this.cull.lods.destroy(),this.cull.lods=this.createLodBuffer(this.occurrenceCapacity)),this.rebindAll()),r.length&&this.device.queue.writeBuffer(this.occurrenceBuffer,0,ia(r,n,a)),this.cull&&this.device.queue.writeBuffer(this.cull.lods,0,new Uint32Array(this.occurrenceCapacity).fill(oa)),this.selectedOccurrence>=r.length&&(this.selectedOccurrence=-1),this.bundleCache.clear(),this.invalidate()}setOccurrenceHiddenLayers(e){this.occurrenceHiddenLayers=this.occurrenceMatrices.map((r,s)=>[...e?.[s]||[]].map(Number)),this.writeOccurrenceRecords()}setOccurrenceExplode(e){this.occurrenceExplode=this.occurrenceMatrices.map((r,s)=>e?.[s]?[...e[s]].map(Number):null),this.writeOccurrenceRecords()}writeOccurrenceRecords(){this.occurrenceMatrices.length&&this.device.queue.writeBuffer(this.occurrenceBuffer,0,ia(this.occurrenceMatrices,this.occurrenceHiddenLayers,this.occurrenceExplode)),this.invalidate()}setInnerCopperMode(e){this.setInnerCopperAtFull(!1),this.innerCopperMode!==e&&(this.innerCopperMode=e,this.invalidate())}setInnerCopperAtFull(e){if(this.innerCopperAtFull!==e){this.innerCopperAtFull=e;for(let r of this.entries)r.innerCopper&&(r.drawClass=Rf(r,e),this.setSlot(r.slot,r.indexCount,r.drawClass));this.invalidate()}}setBoardBounds(e){this.boardBounds=e?[...e]:null,this.invalidate()}setLodThresholds(e){this.lodThresholds=ca({...this.lodThresholds,...e}),this.invalidate()}setAnalytic(e){this.analytic&&this.analytic!==e&&this.analytic.destroy(),this.analytic=e||null,this.bundleCache.clear(),this.invalidate()}analyticView(e){if(!this.alwaysInstanced||this.occurrenceMatrices.length!==1)return e;let r=this.occurrenceMatrices[0];return Do(r)?e:yt(e,r)}setLodOverride(e){this.lodOverride=e==null?null:Number(e),this.invalidate()}createLodBuffer(e){return this.device.createBuffer({label:"occurrence-lods",size:e*Uint32Array.BYTES_PER_ELEMENT,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}createCull(){let e=this.device,r=this.shareFrom?.cull,s=i=>({visibility:GPUShaderStage.COMPUTE,buffer:{type:i}}),n=r?.layout||e.createBindGroupLayout({label:"cull",entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:"uniform"}},{binding:1,...s("read-only-storage")},{binding:2,...s("storage")},{binding:3,...s("storage")},{binding:4,...s("storage")},{binding:5,...s("storage")},{binding:6,...s("read-only-storage")}]}),a=r&&{layout:n,classify:r.classify,writeArgs:r.writeArgs};if(!a){let i=this.createShaderModule(lc,"cull"),o=e.createPipelineLayout({bindGroupLayouts:[n]});a={layout:n,classify:e.createComputePipeline({layout:o,compute:{module:i,entryPoint:"classify"}}),writeArgs:e.createComputePipeline({layout:o,compute:{module:i,entryPoint:"writeArgs"}})}}this.cull={...a,uniform:e.createBuffer({label:"cull-params",size:192,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),lods:this.createLodBuffer(this.occurrenceCapacity),counters:e.createBuffer({label:"cull-counters",size:16,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST}),readback:e.createBuffer({label:"cull-readback",size:16,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),scratch:new ArrayBuffer(192),reading:!1,readAt:0,bindGroup:null},e.queue.writeBuffer(this.cull.lods,0,new Uint32Array(this.occurrenceCapacity).fill(oa)),this.cull.bindGroup=this.makeCullBindGroup()}makeCullBindGroup(){return this.device.createBindGroup({layout:this.cull.layout,entries:[{binding:0,resource:{buffer:this.cull.uniform}},{binding:1,resource:{buffer:this.occurrenceBuffer}},{binding:2,resource:{buffer:this.cull.lods}},{binding:3,resource:{buffer:this.listBuffer}},{binding:4,resource:{buffer:this.cull.counters}},{binding:5,resource:{buffer:this.argsBuffer}},{binding:6,resource:{buffer:this.classesBuffer}}]})}createBox(){let e=[[[1,0,0],[[1,0,0],[1,1,0],[1,1,1],[1,0,1]]],[[-1,0,0],[[0,0,0],[0,0,1],[0,1,1],[0,1,0]]],[[0,1,0],[[0,1,0],[0,1,1],[1,1,1],[1,1,0]]],[[0,-1,0],[[0,0,0],[1,0,0],[1,0,1],[0,0,1]]],[[0,0,1],[[0,0,1],[1,0,1],[1,1,1],[0,1,1]]],[[0,0,-1],[[0,0,0],[0,1,0],[1,1,0],[1,0,0]]]],r=[],s=[];e.forEach(([l,d],u)=>{for(let g of d)r.push(...g,...l);let b=u*4;s.push(b,b+1,b+2,b,b+2,b+3)});let n=new Float32Array(r),a=new Uint16Array(s),i=this.device.createBuffer({label:"box-vertices",size:n.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),o=this.device.createBuffer({label:"box-indices",size:a.byteLength,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST});this.device.queue.writeBuffer(i,0,n),this.device.queue.writeBuffer(o,0,a);let c=this.device.createBuffer({size:It,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});this.box={vertexBuffer:i,indexBuffer:o,indexCount:a.length,drawBuffer:c,bindGroup:this.makeBindGroup(c),scratch:new Float32Array(It/4)},this.setSlot(1,a.length,3)}writeBoxDraw(){let e=this.box.scratch,[r,s,n,a,i,o]=this.boardBounds;e.fill(0),e.set(this.boxColor,0),e.set([a-r,i-s,o-n,0],4),e.set([r,s,n,0],8),this.device.queue.writeBuffer(this.box.drawBuffer,0,e)}encodeCull(e,r){let s=this.cull,n=new Float32Array(s.scratch),a=new Uint32Array(s.scratch);n.fill(0),la(r.matrix).forEach((f,m)=>n.set(f,m*4));let i=r.lod;i&&n.set([...i.eye,i.orthographic?0:1],24);let o=this.boardBounds||[-1e6,-1e6,-1e6,1e6,1e6,1e6];n.set([o[0],o[1],o[2],0,o[3],o[4],o[5],0],28);let{fullPx:c,boardPx:l,boxPx:d,keep:u}=this.lodThresholds;n.set([i?.pixelScale||0,c,d,u],36);let b=this.lodOverride!=null?this.lodOverride+1:!i||!this.boardBounds?pr+1:0;a.set([this.occurrenceMatrices.length,this.selectedOccurrence+1,b,this.nextSlot],40),a[44]=this.barrels?.instanceCount||0,n[45]=l,this.device.queue.writeBuffer(s.uniform,0,s.scratch),e.clearBuffer(s.counters);let g=e.beginComputePass({label:"cull"});g.setBindGroup(0,s.bindGroup),g.setPipeline(s.classify),g.dispatchWorkgroups(Math.ceil(this.occurrenceMatrices.length/64)),g.setPipeline(s.writeArgs),g.dispatchWorkgroups(Math.ceil(this.nextSlot/64)),g.end();let p=performance.now();return!s.reading&&p-s.readAt>250?(e.copyBufferToBuffer(s.counters,0,s.readback,0,16),s.readAt=p,!0):!1}readCullCounts(){let e=this.cull;e.reading=!0;let r=this.occurrenceMatrices.length;e.readback.mapAsync(GPUMapMode.READ).then(()=>{let[s,n,a,i]=new Uint32Array(e.readback.getMappedRange().slice(0));e.readback.unmap(),this.cullCounts={full:s,board:n-s,body:a-n,box:i,culled:Math.max(0,r-a-i)}}).catch(()=>{}).finally(()=>{e.reading=!1})}countFor(e){if(this.identityOnly)return e===2?this.barrels?.instanceCount||0:e===3?0:1;let{full:r,board:s,body:n,box:a}=this.cullCounts;return e===5?r+s+n:e===0?r+s:e===1?r:e===2?(r+s)*(this.barrels?.instanceCount||0):a}gpuMemoryBytes(){let e=0;for(let r of this.entries)e+=(r.vertexAllocation?.size||0)+(r.indexAllocation?.size||0);this.shareFrom||(e+=this.arenaSlackBytes());for(let r of[this.barrels?.vertexBuffer,this.barrels?.indexBuffer,this.barrels?.instanceBuffer,this.barrelRecordBuffer,this.occurrenceBuffer,this.listBuffer,this.argsBuffer,this.classesBuffer,this.featureMaskBuffer,this.netMaskBuffer,this.cull?.lods])e+=r?.size||0;return e+=this.analytic?.gpuMemoryBytes()||0,e+=this.meshOverlay?.gpuMemoryBytes()||0,e+=this.impostor?.gpuMemoryBytes()||0,e+=this.componentProxy?.gpuMemoryBytes()||0,e+=this.canvas.width*this.canvas.height*12,e+=this.highlightPass?.gpuMemoryBytes()||0,e}gpuMemoryBreakdown(){let e={},r=0,s=0;for(let l of this.entries){let d=l.vertexAllocation?.size||0,u=l.indexAllocation?.size||0;r+=d,s+=u;let b=l.kind==="copper"?`copper:${l.layerId??"?"}`:l.boardRole?`${l.kind}:${l.boardRole}`:l.kind||"other";e[b]=(e[b]||0)+d+u}let n=[this.barrels?.vertexBuffer,this.barrels?.indexBuffer,this.barrels?.instanceBuffer,this.barrelRecordBuffer].reduce((l,d)=>l+(d?.size||0),0),a=[this.occurrenceBuffer,this.listBuffer,this.argsBuffer,this.classesBuffer,this.featureMaskBuffer,this.netMaskBuffer,this.cull?.lods].reduce((l,d)=>l+(d?.size||0),0),i=this.shareFrom?null:this.arenaStats(),o=this.analytic?.gpuMemoryBytes()||0,c=this.meshOverlay?.gpuMemoryBytes()||0;return{vertex:r,index:s,geometry:e,barrels:n,occurrences:a,analytic:o,mesh:c,targets:this.canvas.width*this.canvas.height*12,entries:this.entries.length,arena:i}}ensureInstancedPipelines(){if(!this.instancedPipelines){if(this.shareFrom){this.shareFrom.ensureInstancedPipelines(),this.instancedPipelines=this.shareFrom.instancedPipelines,this.createBox(),this.createCull();return}this.instancedPipelines=this.makePipelineSet(!0,[]),this.createBox(),this.createCull()}}makePipelineSet(e,r,s=this.sampleCount){let n=this.activeSampleCount;this.activeSampleCount=s;try{let a=this.pipelineLayout,i=Ko(r),o=b=>va(b,e,r),c=i?`+${i}`:"",l=s!==this.sampleCount?`-s${s}`:"",d=`${e?"-instanced":""}${c}${l}`,u={...this.makeMainPipelines(o("main"),d),pick:this.makePipeline(a,o("pick"),Ir,this.vertexBuffers,`pick${d}`),barrel:this.makeBarrelPipeline(a,o("barrel"),this.format,`barrel${d}`,!e),barrelPick:this.makeBarrelPipeline(a,o("barrelPick"),Ir,`barrel-pick${d}`,!e)};return e&&(u.box=this.makePipeline(a,o("box"),this.format,_f,`box${c}${l}`),u.boxPick=this.makePipeline(a,o("boxPick"),Ir,_f,`box-pick${c}${l}`)),this.pipelineSetKinds.set(u,{instanced:e,features:Cs(r),key:i,sampleCount:s}),u}finally{this.activeSampleCount=n}}setShaderFeatures(e=[]){let r=Cs(e),s=Ko(r);s!==this.shaderFeatureKey&&(this.shaderFeatures=r,this.shaderFeatureKey=s,this.bundleCache.clear(),this.invalidate())}pipelinesFor(e,r=this.activeSampleCount||this.sampleCount){let s=this.shareFrom||this;if(e&&this.ensureInstancedPipelines(),r===s.sampleCount){if(!this.shaderFeatureKey)return e?s.instancedPipelines:s.singlePipelines;let i=`${e?"instanced":"single"}|${this.shaderFeatureKey}`,o=s.featurePipelineSets.get(i);return o||(o=s.makePipelineSet(e,this.shaderFeatures,r),s.featurePipelineSets.set(i,o)),o}let n=`${e?"instanced":"single"}|${this.shaderFeatureKey}|s${r}`,a=s.featurePipelineSets.get(n);return a||(a=s.makePipelineSet(e,this.shaderFeatures,r),s.featurePipelineSets.set(n,a)),a}drawSet(e=this.activeSampleCount||this.sampleCount){return this.identityOnly?{pipelines:this.pipelinesFor(!1,e),indirect:!1,barrelInstances:this.barrels?.instanceCount||0}:{pipelines:this.pipelinesFor(!0,e),indirect:!0,barrelInstances:0}}drawEntry(e,r,s){e.setBindGroup(0,r.bindGroup);let n=r.vertexAllocation,a=r.indexAllocation;e.setVertexBuffer(0,n.buffer,n.offset,n.size),e.setIndexBuffer(a.buffer,r.indexFormat,a.offset,a.size),s?e.drawIndexedIndirect(this.argsBuffer,r.slot*20):e.drawIndexed(r.indexCount,r.placementCount||1)}drawBarrels(e,r,s,n){e.setPipeline(r),e.setBindGroup(0,this.barrels.bindGroup),e.setVertexBuffer(0,this.barrels.vertexBuffer),e.setVertexBuffer(1,this.barrels.instanceBuffer),e.setIndexBuffer(this.barrels.indexBuffer,"uint16"),s?e.drawIndexedIndirect(this.argsBuffer,0):e.drawIndexed(this.barrels.indexCount,n)}drawBox(e,r){!this.box||!this.boardBounds||(this.writeBoxDraw(),e.setPipeline(r),e.setBindGroup(0,this.box.bindGroup),e.setVertexBuffer(0,this.box.vertexBuffer),e.setIndexBuffer(this.box.indexBuffer,"uint16"),e.drawIndexedIndirect(this.argsBuffer,20))}createNetMaskBuffer(e){return this.device.createBuffer({label:"net-emphasis-mask",size:e*Uint32Array.BYTES_PER_ELEMENT,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}uploadNetMask(){let e;if(this.occurrenceEmphasis&&!this.identityOnly){let s=_d(this.occurrenceEmphasis);this.emphasisStride=s.stride,e=s.data}else this.emphasisStride=0,e=Ed(this.emphasizedNetIds,this.netMaskCapacity,Es,this.netColorSlots);if(e.length>this.netMaskCapacity){this.netMaskBuffer?.destroy?.();let s=this.netMaskCapacity;for(;s<e.length;)s*=2;this.netMaskCapacity=s,this.netMaskBuffer=this.createNetMaskBuffer(s),this.rebindAll()}let r=new Uint32Array(this.netMaskCapacity);r.set(e),this.device.queue.writeBuffer(this.netMaskBuffer,0,r)}setOccurrenceEmphasis(e,{dimCopper:r=!1}={}){let s=Array.isArray(e)&&e.some(n=>n&&n.size);this.occurrenceEmphasis=s?e.map(n=>n&&n.size?new Map(n):null):null,this.dimCopper=!!r,this.uploadNetMask(),this.invalidate()}get netHighlightActive(){return!!(this.emphasizedNetIds.size||this.occurrenceEmphasis||this.dimCopper)}setEmphasizedNetIds(e){this.emphasizedNetIds=Ss(e),this.netColorSlots=Td(this.netColorSlots||new Map,this.emphasizedNetIds),this.occurrenceEmphasis=null;let r=Sd(this.emphasizedNetIds,this.netMaskCapacity);r!==this.netMaskCapacity&&(this.netMaskBuffer?.destroy?.(),this.netMaskCapacity=r,this.netMaskBuffer=this.createNetMaskBuffer(r),this.rebindAll()),this.uploadNetMask(),this.invalidate()}rebindAll(){for(let e of this.entries)e.bindGroup=this.makeBindGroup(this.drawSlotBuffer,e.drawSlot*It);this.barrels&&(this.barrels.bindGroup=this.makeBindGroup(this.barrels.drawBuffer)),this.box&&(this.box.bindGroup=this.makeBindGroup(this.box.drawBuffer)),this.cull&&(this.cull.bindGroup=this.makeCullBindGroup()),this.bundleCache.clear()}createFeatureMaskBuffer(e){return this.device.createBuffer({label:"feature-visibility-mask",size:e*Uint32Array.BYTES_PER_ELEMENT,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})}createDrawSlotBuffer(e){return this.device.createBuffer({label:"draw-uniforms",size:e*It,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST})}allocateDrawSlot(){if(this.freeDrawSlots.length)return this.freeDrawSlots.pop();if(this.nextDrawSlot>=this.drawSlotCapacity){let e=this.drawSlotCapacity*2,r=new Float32Array(e*Hr);r.set(this.drawStaging),this.drawSlotBuffer.destroy?.(),this.drawSlotCapacity=e,this.drawSlotBuffer=this.createDrawSlotBuffer(e),this.drawStaging=r,this.drawStagingU32=new Uint32Array(r.buffer),this.rebindAll()}return this.nextDrawSlot++}flushDraws(e){if(!e.length)return;let r=1/0,s=-1;for(let n of e)r=Math.min(r,n.drawSlot),s=Math.max(s,n.drawSlot);this.device.queue.writeBuffer(this.drawSlotBuffer,r*It,this.drawStaging,r*Hr,(s-r+1)*Hr)}invalidate(){this.version+=1,this.drawStateCache=null}setBarrelColor(e){this.barrelColor=[...e],this.invalidate()}makeBindGroup(e,r=0){return this.device.createBindGroup({layout:this.bindGroupLayout,entries:[{binding:0,resource:{buffer:this.globalBuffer}},{binding:1,resource:{buffer:e,offset:r,size:It}},{binding:2,resource:{buffer:this.layerOffsetBuffer}},{binding:3,resource:{buffer:this.featureMaskBuffer}},{binding:4,resource:{buffer:this.netMaskBuffer}},{binding:5,resource:{buffer:this.occurrenceBuffer}},{binding:6,resource:{buffer:this.barrelRecordBuffer}},{binding:7,resource:{buffer:this.listBuffer}},{binding:8,resource:{buffer:this.placementBuffer}}]})}uploadFeatureMask(){let e=pf(this.hiddenFeatureIds,this.featureMaskCapacity);this.device.queue.writeBuffer(this.featureMaskBuffer,0,e)}setHiddenFeatureIds(e){this.hiddenFeatureIds=fa(e);let r=hf(this.hiddenFeatureIds,this.featureMaskCapacity);r!==this.featureMaskCapacity&&(this.featureMaskBuffer?.destroy?.(),this.featureMaskCapacity=r,this.featureMaskBuffer=this.createFeatureMaskBuffer(r),this.rebindAll()),this.uploadFeatureMask(),this.bundleCache.clear(),this.invalidate()}depthStencilState(e=null,r=!0){let s={format:this.depthFormat,depthWriteEnabled:r,depthCompare:"greater"};return this.stencil&&e&&(s.stencilFront=e,s.stencilBack=e),s}makePipeline(e,r,s,n,a,i={}){let o=this.createShaderModule(r,a);return this.device.createRenderPipeline({layout:e,vertex:{module:o,entryPoint:"vs",buffers:n},fragment:{module:o,entryPoint:"fs",...i.constants?{constants:i.constants}:{},targets:[{format:s,blend:s===Ir||i.blend===!1?void 0:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"triangle-list",cullMode:i.cullMode??"none"},depthStencil:this.depthStencilState(i.stencil,i.depthWrite??!0),multisample:{count:this.samplesFor(s)}})}makeBarrelPipeline(e,r,s,n,a=!0){let i=this.createShaderModule(r,n);return this.device.createRenderPipeline({layout:e,vertex:{module:i,entryPoint:"vs",buffers:[{arrayStride:28,attributes:[{shaderLocation:0,offset:0,format:"float32x3"},{shaderLocation:1,offset:12,format:"float32x3"},{shaderLocation:2,offset:24,format:"float32"}]},...a?[gf]:[]]},fragment:{module:i,entryPoint:"fs",targets:[{format:s,blend:void 0}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:this.depthStencilState(),multisample:{count:this.samplesFor(s)}})}samplesFor(e){return e===Ir?1:this.activeSampleCount||this.sampleCount}createShaderModule(e,r){let s=this.device.createShaderModule({label:`pcb-${r}`,code:e});return typeof s.getCompilationInfo=="function"&&s.getCompilationInfo().then(n=>{let a=[...n.messages||[]];if(a.length){console.groupCollapsed(`WebGPU shader compilation info: pcb-${r}`);for(let i of a)console[i.type==="error"?"error":"warn"](`${i.type} ${i.lineNum}:${i.linePos} ${i.message}`);console.groupEnd()}}),s}resize(){let e=Math.min(devicePixelRatio||1,2),r=Math.max(1,Math.floor(this.canvas.clientWidth*e)),s=Math.max(1,Math.floor(this.canvas.clientHeight*e));if(this.canvas.width===r&&this.canvas.height===s)return;this.canvas.width=r,this.canvas.height=s,this.depth?.destroy(),this.colorTarget?.destroy(),this.pickDepth?.destroy(),this.pickTexture?.destroy();let n=this.sampleCount;this.depth=this.device.createTexture({label:"depth",size:[r,s],format:this.depthFormat,sampleCount:n,usage:GPUTextureUsage.RENDER_ATTACHMENT}),this.depthView=this.depth.createView(),this.colorTarget=n>1?this.device.createTexture({label:"color-msaa",size:[r,s],format:this.format,sampleCount:n,usage:GPUTextureUsage.RENDER_ATTACHMENT}):null,this.colorTargetView=this.colorTarget?this.colorTarget.createView():null,this.pickDepth=n>1?this.device.createTexture({label:"pick-depth",size:[r,s],format:this.depthFormat,usage:GPUTextureUsage.RENDER_ATTACHMENT}):this.depth,this.pickDepthView=n>1?this.pickDepth.createView():this.depthView,this.pickTexture=this.device.createTexture({size:[r,s],format:Ir,usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC}),this.pickTextureView=this.pickTexture.createView()}addPrimitive(e,r){let s=e.position.length/3,n=new ArrayBuffer(s*rc),a=new Uint32Array(n),i=new Uint16Array(n),o=new Int8Array(n),c=v1(e.position);for(let y=0;y<s;y+=1){let v=y*5,x=y*3;x1(i,v*2,e.position,x,c),w1(o,(v+2)*4,e.normal,x),a[v+3]=e.netId[y]||0,a[v+4]=e.objectFeatureId[y]||0}let l=this.arenas(),d=l.vertex.alloc(n.byteLength);l.vertex.write(d,n);let{indices:u,format:b}=M1(e.indices,s),g=l.index.alloc(u.byteLength);l.index.write(g,u);let p=this.allocateDrawSlot(),f=this.makeBindGroup(this.drawSlotBuffer,p*It),m=Rf(r,this.innerCopperAtFull),h={...r,drawClass:m,slot:this.allocSlot(e.indices.length,r.placements?b1|r.placements<<3:m),placementCount:r.placements||0,placementBase:0,bounds:e.bounds||r.bounds||null,id:this.nextEntryId++,vertexAllocation:d,indexAllocation:g,quantMin:c.min,quantSize:c.size,indexFormat:b,indexCount:e.indices.length,drawSlot:p,bindGroup:f};return this.entries.push(h),this.bundleCache.clear(),this.invalidate(),h}arenas(){let e=this.shareFrom||this;return e.geometryArenas??={vertex:new Ns(e.device,GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST,"geometry-vertices"),index:new Ns(e.device,GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST,"geometry-indices")},e.geometryArenas}arenaSlackBytes(){let e=this.geometryArenas;return e?e.vertex.reservedBytes()-e.vertex.usedBytes+e.index.reservedBytes()-e.index.usedBytes:0}arenaStats(){let e=this.geometryArenas;if(!e)return{chunks:0,reserved:0,used:0};let r=s=>s.chunks.reduce((n,a)=>n+a.free.filter(i=>i.offset+i.size<a.size).reduce((i,o)=>i+o.size,0),0);return{chunks:e.vertex.chunks.length+e.index.chunks.length,reserved:e.vertex.reservedBytes()+e.index.reservedBytes(),used:e.vertex.usedBytes+e.index.usedBytes,holes:r(e.vertex)+r(e.index)}}ghostPipeline(e,r){let s=this.componentPipelines(e),n=r?"ghost":"bakedGhost";if(!s[n]){let a=this.shareFrom||this,{instanced:i,features:o,key:c,sampleCount:l=a.sampleCount}=a.pipelineSetKinds.get(e),d=a.activeSampleCount;a.activeSampleCount=l;try{s[n]=a.makePipeline(a.pipelineLayout,va(r?"component":"main",i,o),a.format,a.vertexBuffers,`${r?"component":"baked"}-ghost${i?"-instanced":""}${c?`+${c}`:""}${l!==a.sampleCount?`-s${l}`:""}`,{stencil:ec,depthWrite:!1})}finally{a.activeSampleCount=d}}return s[n]}componentPipelines(e){let r=this.shareFrom||this,s=r.componentPipelineSets.get(e);if(!s){let{instanced:n,features:a,key:i,sampleCount:o=r.sampleCount}=r.pipelineSetKinds.get(e),c=r.pipelineLayout,l=r.vertexBuffers,d=va("component",n,a),u=va("componentPick",n,a),b=`${n?"-instanced":""}${i?`+${i}`:""}${o!==r.sampleCount?`-s${o}`:""}`,g=r.activeSampleCount;r.activeSampleCount=o;try{s={main:r.makePipeline(c,d,r.format,l,`component${b}`,{stencil:ec,blend:!1}),blend:r.makePipeline(c,d,r.format,l,`component-blend${b}`),pick:r.makePipeline(c,u,Ir,l,`component-pick${b}`)}}finally{r.activeSampleCount=g}r.componentPipelineSets.set(e,s)}return s}addInstancedPrimitives(e){let r=e.map(({primitive:s,placements:n,metadata:a})=>{let i=this.addPrimitive(s,{...a,placements:n.length});return i.placementRecords=n,i});return this.writePlacements(),r}writePlacements(){let e=this.entries.filter(o=>o.placementRecords),r=e.reduce((o,c)=>o+c.placementRecords.length,0),s=new ArrayBuffer(Math.max(1,r)*tc),n=new Float32Array(s),a=new Uint32Array(s),i=0;for(let o of e){o.placementBase=i;for(let c of o.placementRecords){let l=i*(tc/4);n.set(c.rows,l),a[l+12]=c.featureId||0,i+=1}}this.placementBuffer.size<s.byteLength&&(this.placementBuffer.destroy?.(),this.placementBuffer=this.device.createBuffer({label:"component-placements",size:s.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.rebindAll()),this.device.queue.writeBuffer(this.placementBuffer,0,s),this.invalidate()}removeEntries(e){if(!e?.length)return;let r=new Set(e.map(s=>s.id));for(let s of e){let n=this.arenas();s.vertexAllocation&&n.vertex.free(s.vertexAllocation),s.indexAllocation&&n.index.free(s.indexAllocation),this.freeDrawSlots.push(s.drawSlot),s.slot!=null&&(this.setSlot(s.slot,0,4),this.freeSlots.push(s.slot))}this.entries=this.entries.filter(s=>!r.has(s.id)),e.some(s=>s.placementRecords)&&this.writePlacements(),this.bundleCache.clear(),this.invalidate()}prewarmInteractive(){let e=this.shareFrom||this;if(e._interactivePrewarmed||e.sampleCount<=1||e.disposed)return;e._interactivePrewarmed=!0;let r=()=>{if(!e.disposed)try{e.pipelinesFor(!1,1)}catch{}};typeof requestIdleCallback=="function"?requestIdleCallback(r,{timeout:250}):setTimeout(r,16)}singleOccurrenceLod(e){if(this.lodOverride!=null)return this._cpuLod=this.lodOverride;if(!e?.lod||!this.boardBounds)return this._cpuLod=pr;if(this.selectedOccurrence===0)return this._cpuLod=pr;let r=this.occurrenceMatrices[0],s=r?dt(r,this.boardBounds):this.boardBounds;if(!s)return this._cpuLod=pr;let n=(s[0]+s[3])*.5,a=(s[1]+s[4])*.5,i=(s[2]+s[5])*.5,o=Math.hypot(s[3]-s[0],s[4]-s[1],s[5]-s[2])*.5,{eye:c,orthographic:l,pixelScale:d}=e.lod,u=l?1:Math.max(Math.hypot(n-c[0],a-c[1],i-c[2]),1e-6),b=o*(d||0)/u;return this._cpuLod=sf(this._cpuLod,b,this.lodThresholds),this._cpuLod}setComponentProxies(e){if(!e?.length){this.componentProxy?.dispose(),this.componentProxy=null;return}this.componentProxy??=new ta(this),this.componentProxy.setBoxes(e)}ensureBoardImpostor(e,r){return!this.analytic||!this.boardBounds||!this.stencil||this.impostor?.ready&&this.impostor.key===r?!1:(this.impostor??=new da(this),this.impostor.bake(e,r))}dispose(){this.disposed=!0,this.impostor?.dispose(),this.impostor=null,this.componentProxy?.dispose(),this.componentProxy=null,this.highlightPass?.dispose(),this.highlightPass=null,this.meshOverlay?.destroy(),this.meshOverlay=null,this.removeEntries(this.entries),this.shareFrom||(this.geometryArenas?.vertex.destroy(),this.geometryArenas?.index.destroy(),this.geometryArenas=null),this.barrels&&(this.barrels.vertexBuffer?.destroy?.(),this.barrels.indexBuffer?.destroy?.(),this.barrels.instanceBuffer?.destroy?.(),this.barrels.drawBuffer?.destroy?.(),this.barrels=null),this.depth?.destroy(),this.colorTarget?.destroy(),this.pickDepth!==this.depth&&this.pickDepth?.destroy(),this.insetColor?.texture.destroy(),this.pickTexture?.destroy(),this.featureMaskBuffer?.destroy?.(),this.occurrenceBuffer?.destroy?.(),this.barrelRecordBuffer?.destroy?.(),this.listBuffer?.destroy?.(),this.argsBuffer?.destroy?.(),this.classesBuffer?.destroy?.();for(let e of[this.box?.vertexBuffer,this.box?.indexBuffer,this.box?.drawBuffer,this.cull?.uniform,this.cull?.lods,this.cull?.counters,this.cull?.readback])e?.destroy?.();this.box=null,this.cull=null,this.drawSlotBuffer?.destroy?.(),this.depth=null,this.depthView=null,this.colorTarget=null,this.colorTargetView=null,this.pickDepth=null,this.pickDepthView=null,this.insetColor=null,this.pickTexture=null,this.pickTextureView=null,this.featureMaskBuffer=null,this.drawStateCache=null,this.bundleCache.clear()}setBarrels(e){if(!e?.length)return;let r=Nf,s=[],n=[],a=(f,m,h)=>{let y=s.length/7;for(let v=0;v<r;v+=1){let x=Math.PI*2*(v+.5)/r,M=Math.cos(x),E=Math.sin(x),[T,A,_]=h(M,E);s.push(M,E,m,T,A,_,f)}return y},i=(f,m)=>{for(let h=0;h<r;h+=1){let y=(h+1)%r;n.push(f+h,f+y,m+y,f+h,m+y,m+h)}};for(let f of[0,1]){let m=f?(h,y)=>[-h,-y,0]:(h,y)=>[h,y,0];i(a(f,0,m),a(f,1,m))}for(let[f,m]of[[0,1],[1,-1]]){let h=()=>[0,0,m];i(a(0,f,h),a(2,f,h))}let o=new Float32Array(s),c=new Uint16Array(n),l=vf(e),d=this.device.createBuffer({size:o.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),u=this.device.createBuffer({size:c.byteLength,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST}),b=this.device.createBuffer({size:l.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});this.device.queue.writeBuffer(d,0,o),this.device.queue.writeBuffer(u,0,c),this.device.queue.writeBuffer(b,0,l);let g=xf(e);this.barrelRecordBuffer?.destroy?.(),this.barrelRecordBuffer=this.device.createBuffer({label:"barrel-records",size:g.byteLength,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.device.queue.writeBuffer(this.barrelRecordBuffer,0,g);let p=this.device.createBuffer({size:It,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});this.barrels={records:e,vertexBuffer:d,indexBuffer:u,instanceBuffer:b,indexCount:c.length,instanceCount:e.length,drawBuffer:p,bindGroup:null},this.setSlot(0,c.length,2),this.rebindAll(),this.invalidate()}uploadLayerOffsetsIfChanged(e){if(!e)return;let r=!this.layerOffsetsUploaded,s=Math.min(256,e.length);if(!r){for(let n=0;n<s;n+=1)if(e[n]!==this.lastLayerOffsets[n]){r=!0;break}}if(r){this.lastLayerOffsets.fill(0);for(let n=0;n<s;n+=1)this.lastLayerOffsets[n]=e[n];this.layerOffsetsUploaded=!0,this.layerOffsetsVersion+=1,this.device.queue.writeBuffer(this.layerOffsetBuffer,0,e)}}render(e){let{panels:r,layerOffsets:s}=e;this.resize(),this.uploadLayerOffsetsIfChanged(s);let n=this.context.getCurrentTexture().createView(),a=0,i=0,o=this.identityOnly||e.xray&&this.analytic&&this.occurrenceMatrices.length===1,c=!!(e.highlight&&r.length===1&&!e.compareMode&&o),l=c&&!e.xray?e:{...e,selectionOutline:!1},d=!!(e.interactive&&this.sampleCount>1&&!e.compareMode&&r.length===1&&!this.meshOverlay?.shown&&!this.relief?.ready&&!this.analytic?.arrows&&(this.pickDepthView||this.pickDepth)),u=this.activeSampleCount;this.activeSampleCount=d?1:this.sampleCount;try{r.forEach((b,g)=>{let p=this.device.createCommandEncoder(),f=!this.identityOnly&&this.encodeCull(p,b),m=p.beginRenderPass({colorAttachments:[this.colorAttachment(n,g===0,g===r.length-1)],depthStencilAttachment:this.depthAttachment()}),h=wa(b.viewport,this.canvas.width,this.canvas.height);m.setViewport(h.x,h.y,h.width,h.height,0,1),m.setScissorRect(h.x,h.y,h.width,h.height),this.analytic&&(this.analytic.viewport=h);let y=this.encodeDraws(m,b,l);a+=y.triangles,i+=y.draws,m.end(),this.device.queue.submit([p.finish()]),f&&this.readCullCounts()})}finally{this.activeSampleCount=u}this.frameStats={triangles:Math.round(a),draws:i},c?this.renderHighlight(e):this.highlightPass?.targets&&this.highlightPass.destroyTargets()}renderHighlight(e){let[r]=e.panels,{width:s,height:n}=this.canvas;this.highlightPass||=new ma(this);let a=this.highlightPass.ensure(s,n),i=wa(r.viewport,s,n),o=this.canvas.clientWidth?s/this.canvas.clientWidth:1,c=Math.ceil(E1*o),l=this.highlightBox(e),d=e.xray?this.analyticView(r.matrix):!this.identityOnly&&this.occurrenceMatrices?.length===1?yt(r.matrix,this.occurrenceMatrices[0]):r.matrix,u=l===void 0?i:l&&I1(l,d,i,c);if(!u){this.frameStats.highlightDraws=0,this.frameStats.highlightPixels=0;return}let b=this.device.createCommandEncoder({label:"highlight"}),g={view:a.depthView,depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard"};this.stencil&&Object.assign(g,{stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"});let p=b.beginRenderPass({colorAttachments:[{view:a.idsView,clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:g});p.setViewport(i.x,i.y,i.width,i.height,0,1),p.setScissorRect(u.x,u.y,u.width,u.height),this.analytic&&(this.analytic.viewport=i);let f=this.encodeHighlightIds(p,r,e);p.end(),this.frameStats.highlightDraws=f+1,this.frameStats.highlightPixels=u.width*u.height;let m=e.xray?0:e.selectedFeatureId||0;this.highlightPass.write({width:s,height:n,ping:e.pingAge??99,scale:o,feature:m});let h=b.beginRenderPass({colorAttachments:[{view:this.context.getCurrentTexture().createView(),loadOp:"load",storeOp:"store"}]});h.setScissorRect(u.x,u.y,u.width,u.height),h.setPipeline(this.highlightPass.pipeline),h.setBindGroup(0,this.highlightPass.bindGroup(this.analytic?.netsBuffer,this.netMaskBuffer)),h.draw(3),h.end(),this.device.queue.submit([b.finish()])}litNets(e){let r=new Set(this.emphasizedNetIds);e&&r.add(Number(e));for(let s of this.occurrenceEmphasis||[])if(s)for(let n of s.keys())r.add(Number(n));return r}selectedEntries(e,r=null){return e?this.entries.filter(s=>s.kind==="component"&&(s.placementRecords?s.placementRecords.some(n=>n.featureId===e):!r||!s.bounds||T1(s.bounds,r))):[]}highlightBox(e){if(e.xray)return this.analytic?this.analytic.litExtent(this.litNets(e.activeNetId),e.layerOffsets):void 0;if(e.selectedBox)return e.selectedBox;let r=null;for(let s of this.selectedEntries(e.selectedFeatureId,null)){if(!s.placementRecords||!s.bounds)return;for(let n of s.placementRecords){if(n.featureId!==e.selectedFeatureId)continue;let a=A1(n.rows,s.bounds);r=r?[0,1,2].map(i=>Math.min(r[i],a[i])).concat([3,4,5].map(i=>Math.max(r[i],a[i]))):a}}return r}encodeHighlightIds(e,r,s){if(this.writeGlobals(r.matrix,s.activeNetId,r.layerId,s.time,s.selectedFeatureId),s.xray){if(!this.analytic)return 0;let o=r.layerId?new Set([r.layerId]):s.visibleLayers;return this.analytic.encodeInto(e,s.layerOffsets,o,!0,{matrix:this.analyticView(r.matrix),panelLayer:r.layerId,isolateNet:!0,showBoard:!1,onlySlices:this.analytic.litFacingSlices(this.litNets(s.activeNetId),o)})}let{pipelines:n,indirect:a}=this.drawSet(),i=this.selectedEntries(s.selectedFeatureId,s.selectedBox).filter(o=>this.visible(o,r.layerId,s.visibleLayers,s.showBoard,s.showComponents,s.componentOpacity,!1,s.visibleTileIds));for(let o of i)this.writeDraw(o,s.activeNetId,s.componentOpacity,s.boardOpacity,s.isolateNet,!1,null);this.flushDraws(i),this.drawStateCache=null;for(let o of i)e.setPipeline(o.placementCount?this.componentPipelines(n).pick:n.pick),this.drawEntry(e,o,a);return i.length}analyticFlatLayers(e){if(!this.analytic||!e.compareMode)return[];let r=[];for(let s of e.visibleLayers||[]){let n=this.analytic.layerZ(Number(s));n!==null&&r.push({layerId:Number(s),offset:e.compareOffsets?.get(s)||e.compareOffsets?.get(Number(s))||[0,0,0],z:n})}return r}encodeFlatLayers(e,r,s,n,a){let i=new Map(s.map(l=>[l.layerId,l])),o={matrix:r,flat:i,isolateNet:n,showBoard:!1},c=this.innerCopperMode;this.innerCopperMode="all";try{return this.analytic.encodeInto(e,m1,new Set(i.keys()),a,o)}finally{this.innerCopperMode=c}}renderInto(e,r,s){if(!this.identityOnly)throw new Error("renderInto: one-board renderer only");let n=this.device.createCommandEncoder({label:"inset"}),a={view:e.depthView,depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard"};this.stencil&&Object.assign(a,{stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"});let i=n.beginRenderPass({colorAttachments:[this.colorAttachment(e.colorView,!0,!0,this.insetColorView(e.width,e.height))],depthStencilAttachment:a}),o=wa(r.viewport,e.width,e.height);i.setViewport(o.x,o.y,o.width,o.height,0,1),i.setScissorRect(o.x,o.y,o.width,o.height),this.analytic&&(this.analytic.viewport=o);let c=this.encodeDraws(i,r,s);return i.end(),this.device.queue.submit([n.finish()]),c}encodeDraws(e,r,{activeNetId:s,selectedFeatureId:n,time:a,visibleLayers:i,showBoard:o,showComponents:c,showPaste:l=!0,componentOpacity:d,boardOpacity:u,isolateNet:b,compareMode:g=!1,compareOffsets:p=new Map,layerAlphas:f=null,visibleTileIds:m=null,layerOffsets:h=null,xray:y=!1,xrayParts:v=null,selectionOutline:x=!1,interactive:M=!1,bodyOnly:E=!1}){let T=0,A=0,_=null;if(this.stencil&&e.setStencilReference(1),this.writeGlobals(r.matrix,s,r.layerId,a,x?0:n),this.relief?.ready&&!g)return{triangles:this.relief.vertexCount/3,draws:this.relief.encode(e,r.matrix)};let{pipelines:I,indirect:R,barrelInstances:N}=this.drawSet(),B=!l||!!(s||this.netHighlightActive),O=!!(y&&this.analytic&&!g),P=g||!!p?.size||!!f?.size,F=this.drawStateCache,K=(L,j)=>{if(!j)return L===null;if(!L||L.length!==j.size)return!1;for(let q=0;q<L.length;q+=1)if(!j.has(L[q]))return!1;return!0},$=!this.identityOnly&&this.occurrenceMatrices.length===1,W=this.identityOnly||$,J=$?this.singleOccurrenceLod(r):null,re=!!($&&c&&d>.001&&!y&&!g&&r.layerId===0&&this.componentProxy?.totalIndexCount&&(J===rf||J===Uo)),ee=!!(M&&W&&c&&d>.001&&!y&&!g&&r.layerId===0&&this.componentProxy?.passiveIndexCount&&!re),ne=!!(this.impostor?.ready&&this.analytic&&W&&!g&&!y&&!s&&!this.netHighlightActive&&!b&&!this.analytic.separated&&o&&u>=.999&&r.layerId===0&&!this.analytic.arrows&&!this.meshOverlay?.shown&&(E||M&&!this.identityOnly||J===Uo)),de=!P&&F!==null&&F.version===this.version&&F.panelLayer===r.layerId&&F.showBoard===o&&F.showComponents===c&&F.hidePaste===B&&F.ghosting===O&&F.simplifyPassives===ee&&F.componentOpacity===d&&F.boardOpacity===u&&F.isolateNet===b&&K(F.visibleLayers,i)&&F.visibleTileIds===m&&F.xrayParts===v&&F.layerOffsetsVersion===this.layerOffsetsVersion&&F.indirect===R&&F.shaderFeatureKey===this.shaderFeatureKey&&F.sampleCount===(this.activeSampleCount||this.sampleCount),oe,he,Pe,Be,C=null;if(de)({visibleEntries:oe,ghostEntries:he,opaqueEntries:Pe,blendedEntries:Be,opaqueBundle:C}=F);else{oe=this.entries.filter(j=>this.visible(j,r.layerId,i,o,c,d,g,m)&&!(ee&&j.kind==="component"&&j.componentTier==="passive")&&!(B&&j.boardRole==="paste")&&!(j.side&&this.hiddenBoardLayers?.has(`${j.boardRole}:${j.side}`))),he=O?oe.filter(j=>j.kind==="component"&&(!v||!j.placementRecords||j.placementRecords.some(q=>v.has(q.featureId)))):[];let L=j=>j.kind==="component"&&d<.999||j.kind==="board"&&j.boardRole!=="paste"&&u<.999||f!=null&&(f.get(j.layerId)??1)<.999;Pe=oe.filter(j=>!xa(j)&&!L(j)&&!(O&&j.kind==="component")).sort((j,q)=>+!!j.stencilMark-+!!q.stencilMark),Be=oe.filter(j=>(xa(j)||L(j))&&!(O&&j.kind==="component")).sort((j,q)=>xa(j)-xa(q));for(let j of oe)this.writeDraw(j,s,d,u,b,g,p.get(j.layerId),f?.get(j.layerId)??1);this.flushDraws(oe),Pe.length>4&&typeof this.device.createRenderBundleEncoder=="function"&&(C=this.renderBundle(Pe,r.layerId)),P?this.drawStateCache=null:this.drawStateCache={version:this.version,panelLayer:r.layerId,showBoard:o,showComponents:c,hidePaste:B,ghosting:O,simplifyPassives:ee,componentOpacity:d,boardOpacity:u,isolateNet:b,visibleLayers:i?[...i]:null,visibleTileIds:m,xrayParts:v,layerOffsetsVersion:this.layerOffsetsVersion,indirect:R,shaderFeatureKey:this.shaderFeatureKey,sampleCount:this.activeSampleCount||this.sampleCount,visibleEntries:oe,ghostEntries:he,opaqueEntries:Pe,blendedEntries:Be,opaqueBundle:C}}C?e.executeBundles([C]):this.drawEntries(e,Pe,I,R);for(let L of oe)T+=L.indexCount/3*this.countFor(L.drawClass)*(L.placementCount||1);if(A+=oe.length,this.analytic&&!g){let L=this.analyticView(r.matrix);_={matrix:L,showBoard:o,boardOpacity:u,hidePaste:B,isolateNet:b,panelLayer:r.layerId,assemblyOpacity:l?1:d,hiddenBoardLayers:this.hiddenBoardLayers,xray:y,litNets:y?this.litNets(s):null,interactive:!!M,bodyOnly:!!E},ne?(this.analytic.boundNetMask!==this.netMaskBuffer&&this.analytic.rebind(),this.analytic.context=_,this.analytic.writeView(L,h,_),A+=this.impostor.draw(e,L),T+=4,A+=this.analytic.encodeWalls(e,!1),this.stencil&&e.setStencilReference(1)):(A+=this.analytic.encodeInto(e,h,r.layerId?new Set([r.layerId]):i,!1,_),A+=this.analytic.encodeBarrels(e,h,L),A+=this.analytic.encodeArrows(e))}if(re||ee){let L=this.analyticView(r.matrix),j=!this.identityOnly&&this.occurrenceMatrices.length===1?Af(this.occurrenceMatrices[0]):Ma,q=this.componentProxy.draw(e,L,re?"all":"passive",{opacity:d,time:a,selectedFeatureId:x?0:n,lightDirection:j});T+=q.triangles,A+=q.draws}if(this.analytic&&g){let L=this.analyticFlatLayers({compareMode:g,visibleLayers:i,compareOffsets:p});L.length&&(A+=this.encodeFlatLayers(e,r.matrix,L,b,!1))}if(!g&&this.barrels&&!this.analytic?.hasBarrels()&&(r.layerId===0||i.has(r.layerId))&&(this.writeBarrelDraw(b),this.drawBarrels(e,I.barrel,R,N),T+=this.barrels.indexCount/3*this.countFor(2),A+=1),R&&!g&&(this.drawBox(e,I.box),T+=12*this.countFor(3),A+=1),_&&!ne&&(A+=this.analytic.encodeGhostBarrels(e),A+=this.analytic.encodeBlended(e,h,r.layerId?new Set([r.layerId]):i,_)),this.drawBlended(e,Be,I,R),he.length)for(let L of he)e.setPipeline(this.ghostPipeline(I,!!L.placementCount)),this.drawEntry(e,L,R);if(y&&_&&(A+=this.analytic.encodeNetOnTop(e,h,r.layerId?new Set([r.layerId]):i,_)),this.meshOverlay?.shown&&!g){let L=this.meshOverlay.encode(e,this.analyticView(r.matrix),h,r.layerId?new Set([r.layerId]):i);T+=L.triangles,A+=L.draws}return{triangles:T,draws:A}}colorAttachment(e,r=!0,s=!0,n=this.colorTargetView||this.colorTarget?.createView()){let a={view:e,clearValue:{r:.91,g:.93,b:.94,a:1},loadOp:r?"clear":"load",storeOp:"store"};return(this.activeSampleCount||this.sampleCount)===1?a:{...a,view:n,resolveTarget:e,storeOp:s?"discard":"store"}}insetColorView(e,r){if(this.sampleCount!==1){if(this.insetColor?.width!==e||this.insetColor?.height!==r){this.insetColor?.texture.destroy();let s=this.device.createTexture({label:"inset-msaa",size:[e,r],format:this.format,sampleCount:this.sampleCount,usage:GPUTextureUsage.RENDER_ATTACHMENT});this.insetColor={texture:s,view:s.createView(),width:e,height:r}}return this.insetColor.view}}depthAttachment(e=!1){let n={view:e||(this.activeSampleCount||this.sampleCount)===1?this.pickDepthView||this.pickDepth?.createView()||this.depthView||this.depth.createView():this.depthView||this.depth.createView(),depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard"};return this.stencil&&Object.assign(n,{stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"}),n}drawEntries(e,r,s,n){let a=null;for(let i of r){let o=i.placementCount?this.componentPipelines(s).main:i.stencilMark?s.mark:s.main;o!==a&&(e.setPipeline(o),a=o),this.drawEntry(e,i,n)}}drawBlended(e,r,s,n){for(let a of r)if(a.boardRole==="soldermask"&&a.kind==="board")e.setPipeline(s.mask),this.drawEntry(e,a,n),s.maskCovered&&(e.setPipeline(s.maskCovered),this.drawEntry(e,a,n));else{let i=a.translucent?s.translucent??s.blend:s.blend;e.setPipeline(a.placementCount?this.componentPipelines(s).blend:i),this.drawEntry(e,a,n)}}setPlaceholdersVisible(e){this.showPlaceholders=!!e,this.invalidate()}setHiddenBoardLayers(e){this.hiddenBoardLayers=new Set(e||[]),this.invalidate()}visible(e,r,s,n,a,i,o=!1,c=null){return e.placeholder&&!this.showPlaceholders?!1:o?e.kind==="copper"&&s.has(e.layerId):e.kind==="copper"&&this.analytic?.coversLayer(e.layerId)||e.kind==="board"&&this.analytic?.coversRole(e.boardRole)||e.kind==="board"&&e.boardRole==="pad"||e.kind==="copper"&&c&&!c.has(e.tileId)||e.innerCopper&&this.innerCopperMode==="none"?!1:e.boardRole==="paste"?r===0&&s.has(e.layerId):e.kind==="board"?r===0&&n:e.kind==="component"?r===0&&a&&i>.001:r?e.layerId===r:s.has(e.layerId)}writeGlobals(e,r,s,n,a=0){let i=this.globalScratch,o=this.globalScratchF32;o.fill(0),o.set(e,0);let c=this.globalScratchView;if(c.setUint32(64,r||0,!0),c.setUint32(68,s||0,!0),c.setFloat32(72,n,!0),c.setFloat32(76,r||this.netHighlightActive?1:0,!0),c.setUint32(80,a||0,!0),c.setUint32(84,this.selectedOccurrence>=0?this.selectedOccurrence+1+this.occurrenceBase:0,!0),c.setUint32(88,this.occurrenceBase,!0),c.setUint32(92,this.emphasisStride,!0),o.set(Ma,24),this.device.queue.writeBuffer(this.globalBuffer,0,i),this.analyticGlobalBuffer&&this.analytic){let l=this.occurrenceMatrices.length===1?this.occurrenceMatrices[0]:null;o.set(this.analyticView(e),0),o.set(l?Af(l):Ma,24),this.device.queue.writeBuffer(this.analyticGlobalBuffer,0,i)}}writeDraw(e,r,s,n=1,a=!1,i=!1,o=null,c=1){let l=e.drawSlot*Hr,d=this.drawStaging;d.fill(0,l,l+Hr);let u=e.color||e.material.baseColor;d[l]=u[0],d[l+1]=u[1],d[l+2]=u[2],d[l+3]=u.length>3?u[3]:1,d[l+4]=e.material.metallic||0,d[l+5]=e.material.roughness??.72,d[l+6]=e.opacityScale!=null?s:0,d[l+7]=y1[e.drawClass]??1;let b=S1(e);d[l+8]=o?.[0]||0,d[l+9]=o?.[1]||0,d[l+10]=(i?-(e.baseZ||0):e.layerOffset||0)+b,d[l+11]=e.kind==="copper"||e.boardRole==="paste"?Number(e.layerId||0)+1:0;let g=Number.isFinite(u?.[3])?u[3]:1,p=e.kind==="component"?s*(e.opacityScale??1):e.kind==="board"&&e.boardRole!=="paste"?n*k1(e,g):c,f=e.kind==="copper"?1:e.kind==="component"?2:0,m=a?1:e.innerCopper&&this.innerCopperMode==="lit"?2:0;if(d[l+12]=f,d[l+13]=p,d[l+14]=m,d[l+15]=i?1:0,e.placementCount){let v=this.drawStagingU32;v[l+16]=e.placementBase,v[l+17]=e.placementCount}let h=e.quantMin,y=e.quantSize;d[l+20]=h[0],d[l+21]=h[1],d[l+22]=h[2],d[l+24]=y[0],d[l+25]=y[1],d[l+26]=y[2]}writeBarrelDraw(e=!1){let r=this.barrelDrawScratch;r.fill(0),r.set(this.barrelColor,0),r.set([.75,.32,0,0],4),r.set([1,1,e?1:0,0],12),this.device.queue.writeBuffer(this.barrels.drawBuffer,0,r)}renderBundle(e,r){let s=this.activeSampleCount||this.sampleCount,{pipelines:n,indirect:a}=this.drawSet(s),{vertex:i,index:o}=this.arenas(),c=`${r}:${a?"indirect":"single"}:${this.shaderFeatureKey}:s${s}:${i.generation}.${o.generation}:${e.map(b=>b.id).join(",")}`,l=this.bundleCache.get(c);if(l)return l;let d=this.device.createRenderBundleEncoder({colorFormats:[this.format],depthStencilFormat:this.depthFormat,sampleCount:s});this.drawEntries(d,e,n,a);let u=d.finish();return this.bundleCache.set(c,u),this.bundleCache.size>32&&this.bundleCache.delete(this.bundleCache.keys().next().value),u}pick(e,r,s,n){let a=this.pickSerial.then(()=>this.performPick(e,r,s,n));return this.pickSerial=a.catch(()=>0),a}async performPick(e,r,s,n){this.resize();let a=Math.max(0,Math.min(this.canvas.width-1,Math.floor(r))),i=Math.max(0,Math.min(this.canvas.height-1,Math.floor(s)));this.uploadLayerOffsetsIfChanged(n.layerOffsets);let o=this.device.createCommandEncoder(),c=o.beginRenderPass({colorAttachments:[{view:this.pickTextureView||this.pickTexture.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:this.depthAttachment(!0)}),l=wa(e.viewport,this.canvas.width,this.canvas.height);return c.setViewport(l.x,l.y,l.width,l.height,0,1),c.setScissorRect(a,i,1,1),this.analytic&&(this.analytic.viewport=l),this.encodePick(c,e,n),c.end(),this.readPick(o,a,i)}encodePick(e,r,s){if(this.relief?.ready&&!s.compareMode)return;this.writeGlobals(r.matrix,s.activeNetId,r.layerId,performance.now()/1e3,s.selectedFeatureId);let{pipelines:n,indirect:a,barrelInstances:i}=this.drawSet();e.setPipeline(n.pick);let o=[];for(let c of this.entries)this.visible(c,r.layerId,s.visibleLayers,s.showBoard,s.showComponents,s.componentOpacity,s.compareMode,s.visibleTileIds)&&(c.kind==="board"&&(this.identityOnly||c.boardRole!=="substrate")||(this.writeDraw(c,s.activeNetId,s.componentOpacity,s.boardOpacity,s.isolateNet,s.compareMode,s.compareOffsets?.get(c.layerId)),o.push(c)));this.flushDraws(o),this.drawStateCache=null;for(let c of o)e.setPipeline(c.placementCount?this.componentPipelines(n).pick:n.pick),this.drawEntry(e,c,a);if(!s.compareMode&&this.barrels&&!this.analytic?.hasBarrels()&&(this.writeBarrelDraw(s.isolateNet),this.drawBarrels(e,n.barrelPick,a,i)),a&&!s.compareMode&&this.drawBox(e,n.boxPick),this.analytic&&!s.compareMode){let c=r.layerId?new Set([r.layerId]):s.visibleLayers;this.analytic.encodeInto(e,s.layerOffsets,c,!0,{matrix:this.analyticView(r.matrix),panelLayer:r.layerId,isolateNet:s.isolateNet,showBoard:s.showBoard}),this.analytic.encodeBarrels(e,s.layerOffsets,this.analyticView(r.matrix),!0)}if(this.analytic&&s.compareMode){let c=this.analyticFlatLayers(s);c.length&&this.encodeFlatLayers(e,r.matrix,c,s.isolateNet,!0)}}async readPick(e,r,s,n=this){let a=this.device.createBuffer({label:"pick-readback",size:256,usage:GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ});e.copyTextureToBuffer({texture:this.pickTexture,origin:{x:r,y:s}},{buffer:a,bytesPerRow:256},{width:1,height:1}),this.device.queue.submit([e.finish()]);try{await a.mapAsync(GPUMapMode.READ);let i=new DataView(a.getMappedRange()),o=i.getUint32(0,!0),c=i.getUint32(4,!0);if(a.unmap(),n.analytic&&o&2147483648&&c)return{kind:"analytic",occurrenceIndex:-1,featureId:0,operationIndex:c-1,occurrenceKey:null};let l=ef(o,c);return{...l,occurrenceKey:l.occurrenceIndex>=0?n.occurrenceKeys[l.occurrenceIndex]??null:null}}finally{a.mapState==="mapped"&&a.unmap(),a.destroy()}}},y1=Object.freeze({0:1,1:0,5:2});function v1(t){let e=[1/0,1/0,1/0],r=[-1/0,-1/0,-1/0];for(let s=0;s<t.length;s+=3)for(let n=0;n<3;n+=1){let a=t[s+n];a<e[n]&&(e[n]=a),a>r[n]&&(r[n]=a)}return Number.isFinite(e[0])?{min:e,size:e.map((s,n)=>r[n]>s?r[n]-s:1)}:{min:[0,0,0],size:[1,1,1]}}function x1(t,e,r,s,n){for(let a=0;a<3;a+=1){let i=(r[s+a]-n.min[a])/n.size[a];t[e+a]=Math.max(0,Math.min(65535,Math.round(i*65535)))}t[e+3]=0}function w1(t,e,r,s){for(let n=0;n<3;n+=1){let a=Number(r[s+n])||0;t[e+n]=Math.max(-127,Math.min(127,Math.round(a*127)))}t[e+3]=0}function M1(t,e){if(e<=65536){let r=new Uint16Array(t.length+(t.length&1));return r.set(t),{indices:r,format:"uint16"}}return{indices:t instanceof Uint32Array?t:new Uint32Array(t),format:"uint32"}}function nh(t,e){return t*rc+(t<=65536?(e+(e&1))*2:e*4)}function Rf(t,e){return t.kind==="component"||t.innerCopper&&e?1:t.kind==="board"&&(t.boardRole==="substrate"||t.boardRole==="soldermask")?5:0}function xa(t){return t.translucent?3:t.kind!=="board"?0:t.boardRole==="soldermask"?1:t.boardRole==="silkscreen"?2:0}function k1(t,e){return t.kind!=="board"||t.boardRole==="substrate"?1:t.boardRole==="soldermask"?Math.min(e,.72):t.boardRole==="silkscreen"?Math.min(e,.92):e}function S1(t){if(t.kind!=="board"||t.boardRole!=="soldermask"&&t.boardRole!=="silkscreen")return 0;let e=t.bounds,s=(e?(e[2]+e[5])*.5:0)<0?-1:1,n=t.boardRole==="silkscreen"?35e-6:18e-6;return s*n}function wa(t,e,r){let s=Math.max(0,Math.min(e-1,Math.floor(t.x))),n=Math.max(0,Math.min(r-1,Math.floor(t.y)));return{x:s,y:n,width:Math.max(1,Math.min(e-s,Math.floor(t.width))),height:Math.max(1,Math.min(r-n,Math.floor(t.height)))}}var E1=28;function T1(t,e){return t[0]<=e[3]&&e[0]<=t[3]&&t[1]<=e[4]&&e[1]<=t[4]&&t[2]<=e[5]&&e[2]<=t[5]}function A1(t,e){let r=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let s of[e[0],e[3]])for(let n of[e[1],e[4]])for(let a of[e[2],e[5]])for(let i=0;i<3;i+=1){let o=t[i*4]*s+t[i*4+1]*n+t[i*4+2]*a+t[i*4+3];r[i]=Math.min(r[i],o),r[i+3]=Math.max(r[i+3],o)}return r}function I1(t,e,r,s=0){let[n,a,i,o]=[1/0,1/0,-1/0,-1/0];for(let b of[t[0],t[3]])for(let g of[t[1],t[4]])for(let p of[t[2],t[5]]){let f=e[3]*b+e[7]*g+e[11]*p+e[15];if(!(f>1e-9))return r;let m=r.x+((e[0]*b+e[4]*g+e[8]*p+e[12])/f+1)*.5*r.width,h=r.y+(1-(e[1]*b+e[5]*g+e[9]*p+e[13])/f)*.5*r.height;n=Math.min(n,m),i=Math.max(i,m),a=Math.min(a,h),o=Math.max(o,h)}let c=Math.max(r.x,Math.floor(n-s)),l=Math.max(r.y,Math.floor(a-s)),d=Math.min(r.x+r.width,Math.ceil(i+s)),u=Math.min(r.y+r.height,Math.ceil(o+s));return d<=c||u<=l?null:{x:c,y:l,width:d-c,height:u-l}}function ih(t,e,r,s){let{right:n,up:a,back:i}=t.basis(),o=Math.tan(t.fov/2),c=ae(t.focus,Z(i,t.distance)),l=st(ae(ae(Z(i,-1),Z(n,e*o*s)),Z(a,r*o)));return{origin:c,direction:l}}function oh(t,e,r){let s=Fs(Array.from(t,Number));if(!s)return null;let n=l=>{let d=[0,1,2,3].map(u=>s[u]*e+s[4+u]*r+s[8+u]*l+s[12+u]);return d.slice(0,3).map(u=>u/d[3])},a=n(1),o=n(0).map((l,d)=>l-a[d]),c=Math.hypot(...o);return c>0?{origin:a,direction:o.map(l=>l/c)}:null}function Fs(t){let e=new Array(16);e[0]=t[5]*t[10]*t[15]-t[5]*t[11]*t[14]-t[9]*t[6]*t[15]+t[9]*t[7]*t[14]+t[13]*t[6]*t[11]-t[13]*t[7]*t[10],e[4]=-t[4]*t[10]*t[15]+t[4]*t[11]*t[14]+t[8]*t[6]*t[15]-t[8]*t[7]*t[14]-t[12]*t[6]*t[11]+t[12]*t[7]*t[10],e[8]=t[4]*t[9]*t[15]-t[4]*t[11]*t[13]-t[8]*t[5]*t[15]+t[8]*t[7]*t[13]+t[12]*t[5]*t[11]-t[12]*t[7]*t[9],e[12]=-t[4]*t[9]*t[14]+t[4]*t[10]*t[13]+t[8]*t[5]*t[14]-t[8]*t[6]*t[13]-t[12]*t[5]*t[10]+t[12]*t[6]*t[9],e[1]=-t[1]*t[10]*t[15]+t[1]*t[11]*t[14]+t[9]*t[2]*t[15]-t[9]*t[3]*t[14]-t[13]*t[2]*t[11]+t[13]*t[3]*t[10],e[5]=t[0]*t[10]*t[15]-t[0]*t[11]*t[14]-t[8]*t[2]*t[15]+t[8]*t[3]*t[14]+t[12]*t[2]*t[11]-t[12]*t[3]*t[10],e[9]=-t[0]*t[9]*t[15]+t[0]*t[11]*t[13]+t[8]*t[1]*t[15]-t[8]*t[3]*t[13]-t[12]*t[1]*t[11]+t[12]*t[3]*t[9],e[13]=t[0]*t[9]*t[14]-t[0]*t[10]*t[13]-t[8]*t[1]*t[14]+t[8]*t[2]*t[13]+t[12]*t[1]*t[10]-t[12]*t[2]*t[9],e[2]=t[1]*t[6]*t[15]-t[1]*t[7]*t[14]-t[5]*t[2]*t[15]+t[5]*t[3]*t[14]+t[13]*t[2]*t[7]-t[13]*t[3]*t[6],e[6]=-t[0]*t[6]*t[15]+t[0]*t[7]*t[14]+t[4]*t[2]*t[15]-t[4]*t[3]*t[14]-t[12]*t[2]*t[7]+t[12]*t[3]*t[6],e[10]=t[0]*t[5]*t[15]-t[0]*t[7]*t[13]-t[4]*t[1]*t[15]+t[4]*t[3]*t[13]+t[12]*t[1]*t[7]-t[12]*t[3]*t[5],e[14]=-t[0]*t[5]*t[14]+t[0]*t[6]*t[13]+t[4]*t[1]*t[14]-t[4]*t[2]*t[13]-t[12]*t[1]*t[6]+t[12]*t[2]*t[5],e[3]=-t[1]*t[6]*t[11]+t[1]*t[7]*t[10]+t[5]*t[2]*t[11]-t[5]*t[3]*t[10]-t[9]*t[2]*t[7]+t[9]*t[3]*t[6],e[7]=t[0]*t[6]*t[11]-t[0]*t[7]*t[10]-t[4]*t[2]*t[11]+t[4]*t[3]*t[10]+t[8]*t[2]*t[7]-t[8]*t[3]*t[6],e[11]=-t[0]*t[5]*t[11]+t[0]*t[7]*t[9]+t[4]*t[1]*t[11]-t[4]*t[3]*t[9]-t[8]*t[1]*t[7]+t[8]*t[3]*t[5],e[15]=t[0]*t[5]*t[10]-t[0]*t[6]*t[9]-t[4]*t[1]*t[10]+t[4]*t[2]*t[9]+t[8]*t[1]*t[6]-t[8]*t[2]*t[5];let r=t[0]*e[0]+t[1]*e[4]+t[2]*e[8]+t[3]*e[12];return Math.abs(r)<1e-30?null:e.map(s=>s/r)}function Ra(t,e){return[0,1,2].map(r=>t[r]*e[0]+t[4+r]*e[1]+t[8+r]*e[2]+t[12+r])}function Ba(t,e){return[0,1,2].map(r=>t[r]*e[0]+t[4+r]*e[1]+t[8+r]*e[2])}function Ia(t,e,r){let s=-1/0,n=1/0;for(let a=0;a<3;a+=1){if(Math.abs(e[a])<1e-15){if(t[a]<r[a]||t[a]>r[a+3])return null;continue}let i=(r[a]-t[a])/e[a],o=(r[a+3]-t[a])/e[a];s=Math.max(s,Math.min(i,o)),n=Math.min(n,Math.max(i,o))}return n<Math.max(s,0)?null:s>0?s:0}var _1=48,R1=8,_a=new WeakMap;function B1(t){if(_a.has(t))return _a.get(t);let e=t.position,r=t.indices,s=Math.floor((r?r.length:e.length/3)/3);if(s<=_1)return _a.set(t,null),null;let n=new Uint32Array(s),a=new Float32Array(s*3),i=new Float32Array(s*6);for(let l=0;l<s;l+=1){n[l]=l;let d=(r?r[l*3]:l*3)*3,u=(r?r[l*3+1]:l*3+1)*3,b=(r?r[l*3+2]:l*3+2)*3;for(let g=0;g<3;g+=1){let p=e[d+g],f=e[u+g],m=e[b+g];i[l*6+g]=Math.min(p,f,m),i[l*6+g+3]=Math.max(p,f,m),a[l*3+g]=(p+f+m)/3}}let o=(l,d)=>{let u=[1/0,1/0,1/0,-1/0,-1/0,-1/0],b=[1/0,1/0,1/0],g=[-1/0,-1/0,-1/0];for(let v=l;v<d;v+=1){let x=n[v];for(let M=0;M<3;M+=1){i[x*6+M]<u[M]&&(u[M]=i[x*6+M]),i[x*6+M+3]>u[M+3]&&(u[M+3]=i[x*6+M+3]);let E=a[x*3+M];E<b[M]&&(b[M]=E),E>g[M]&&(g[M]=E)}}if(d-l<=R1)return{box:u,start:l,end:d};let p=0,f=g[0]-b[0];if(g[1]-b[1]>f&&(p=1,f=g[1]-b[1]),g[2]-b[2]>f&&(p=2,f=g[2]-b[2]),f<1e-12)return{box:u,start:l,end:d};let m=(b[p]+g[p])*.5,h=l,y=d-1;for(;h<=y;)if(a[n[h]*3+p]<m)h+=1;else{let v=n[h];n[h]=n[y],n[y]=v,y-=1}return(h===l||h===d)&&(h=l+d>>1),{box:u,left:o(l,h),right:o(h,d)}},c={order:n,root:o(0,s)};return _a.set(t,c),c}function ah(t,e,r,s,n,a){let i=r*3,o=(e?e[i]:i)*3,c=(e?e[i+1]:i+1)*3,l=(e?e[i+2]:i+2)*3,d=[t[c]-t[o],t[c+1]-t[o+1],t[c+2]-t[o+2]],u=[t[l]-t[o],t[l+1]-t[o+1],t[l+2]-t[o+2]],b=$e(n,u),g=Te(d,b);if(Math.abs(g)<1e-18)return a;let p=[s[0]-t[o],s[1]-t[o+1],s[2]-t[o+2]],f=Te(p,b)/g;if(f<0||f>1)return a;let m=$e(p,d),h=Te(n,m)/g;if(h<0||f+h>1)return a;let y=Te(u,m)/g;return y>1e-12&&(!a||y<a.t)?{t:y,normal:$e(d,u)}:a}function N1(t,e,r){let s=null;for(let n of t){if(n.bounds){let l=Ia(e,r,n.bounds);if(l===null||s&&l>=s.t)continue}let a=n.position,i=n.indices,o=B1(n);if(o){let l=[o.root];for(;l.length;){let d=l.pop(),u=Ia(e,r,d.box);if(!(u===null||s&&u>=s.t))if(d.left){let b=Ia(e,r,d.left.box),g=Ia(e,r,d.right.box);b!==null&&g!==null?b<g?l.push(d.right,d.left):l.push(d.left,d.right):b!==null?l.push(d.left):g!==null&&l.push(d.right)}else for(let b=d.start;b<d.end;b+=1)s=ah(a,i,o.order[b],e,r,s)}continue}let c=Math.floor((i?i.length:a.length/3)/3);for(let l=0;l<c;l+=1)s=ah(a,i,l,e,r,s)}return s}function C1(t,e,r){let s=-1/0,n=1/0,a=0,i=1,o=0,c=1;for(let g=0;g<3;g+=1){if(Math.abs(e[g])<1e-15){if(t[g]<r[g]||t[g]>r[g+3])return null;continue}let p=(r[g]-t[g])/e[g],f=(r[g+3]-t[g])/e[g],m=p<=f?p:f,h=p<=f?f:p,y=p<=f?-1:1,v=p<=f?1:-1;m>s&&(s=m,a=g,i=y),h<n&&(n=h,o=g,c=v)}if(n<Math.max(s,1e-12))return null;let l=s>1e-12?s:n,d=s>1e-12?a:o,u=s>1e-12?i:c,b=[0,0,0];return b[d]=u,{t:l,normal:b}}function O1(t,e){let r=null;for(let s of t){if(!s?.bounds||s.bounds.length<6)continue;let n=Fs(s.matrix);if(!n)continue;let a=Ra(n,e.origin),i=Ba(n,e.direction),o=C1(a,i,s.bounds);if(!o)continue;let c=Ra(s.matrix,ae(a,Z(i,o.t))),l=Math.hypot(c[0]-e.origin[0],c[1]-e.origin[1],c[2]-e.origin[2]);if(r&&l>=r.distance)continue;let d=[n[0],n[4],n[8],0,n[1],n[5],n[9],0,n[2],n[6],n[10],0,0,0,0,1],u=st(Ba(d,o.normal));Te(u,e.direction)>0&&(u=Z(u,-1)),r={key:s.key,point:c,normal:u,distance:l}}return r?{key:r.key,point:r.point,normal:r.normal}:null}function ch(t,e,r){let s=t.length?dc(t,r):null,n=e.length?O1(e,r):null;if(!s)return n;if(!n)return s;let a=Math.hypot(s.point[0]-r.origin[0],s.point[1]-r.origin[1],s.point[2]-r.origin[2]),i=Math.hypot(n.point[0]-r.origin[0],n.point[1]-r.origin[1],n.point[2]-r.origin[2]);return a<=i?s:n}function dc(t,e){let r=null;for(let s of t){let n=Fs(s.matrix);if(!n)continue;let a=Ra(n,e.origin),i=Ba(n,e.direction),o=N1(s.primitives,a,i);if(!o)continue;let c=Ra(s.matrix,ae(a,Z(i,o.t))),l=Math.hypot(...c.map((b,g)=>b-e.origin[g]));if(r&&l>=r.distance)continue;let d=[n[0],n[4],n[8],0,n[1],n[5],n[9],0,n[2],n[6],n[10],0,0,0,0,1],u=st(Ba(d,o.normal));Te(u,e.direction)>0&&(u=Z(u,-1)),r={key:s.key,point:c,normal:u,distance:l}}return r?{key:r.key,point:r.point,normal:r.normal}:null}var ht=24,Na=.001;function lh(t){return t*ht+2}function dh(t){let e=[],r=0,s=0,n=0;for(let g=0;g<t.length;g+=1){let p=Math.floor(t[g].samplesMm.length/3);p<2||(e.push(g),r+=p,s+=lh(p),n+=(p-1)*ht*6+2*ht*3)}let a=new Float32Array(Math.max(r,1)*4),i=new ArrayBuffer(Math.max(e.length,1)*32),o=new Uint32Array(i),c=new Float32Array(i),l=new Uint32Array(Math.max(n,3)),d=0,u=0,b=0;return e.forEach((g,p)=>{let f=t[g],m=Math.floor(f.samplesMm.length/3);for(let v=0;v<m;v+=1)a[(d+v)*4]=f.samplesMm[v*3]*Na,a[(d+v)*4+1]=f.samplesMm[v*3+1]*Na,a[(d+v)*4+2]=f.samplesMm[v*3+2]*Na;o[p*8]=d,o[p*8+1]=m,o[p*8+2]=u,o[p*8+3]=p,c[p*8+4]=f.radiusMm*Na;let h=(v,x)=>u+v*ht+x%ht;for(let v=0;v+1<m;v+=1)for(let x=0;x<ht;x+=1)l.set([h(v,x),h(v+1,x),h(v+1,x+1),h(v,x),h(v+1,x+1),h(v,x+1)],b),b+=6;let y=u+m*ht;for(let v=0;v<ht;v+=1)l.set([y,h(0,v+1),h(0,v)],b),l.set([y+1,h(m-1,v),h(m-1,v+1)],b+3),b+=6;d+=m,u+=lh(m)}),{samples:a,segments:o,indices:l,kept:e,sampleCount:r,vertexCount:s,indexCount:n}}var uc=t=>{let e=Math.hypot(t[0],t[1],t[2]);return e>1e-12?Z(t,1/e):[0,0,1]};function fc(t){let e=t.length;return t.map((r,s)=>uc(Re(t[Math.min(s+1,e-1)],t[Math.max(s-1,0)])))}function P1(t){let e=Math.abs(t[0]),r=Math.abs(t[1]),s=Math.abs(t[2]),n=e<=r&&e<=s?[1,0,0]:r<=s?[0,1,0]:[0,0,1];return uc($e(t,n))}function uh(t){let e=fc(t),r=[P1(e[0])];for(let s=0;s+1<t.length;s+=1){let n=Re(t[s+1],t[s]),a=Te(n,n),i=r[s];if(a<1e-24){r.push(i);continue}let o=Re(i,Z(n,2/a*Te(n,i))),c=Re(e[s],Z(n,2/a*Te(n,e[s]))),l=Re(e[s+1],c),d=Te(l,l);r.push(uc(d<1e-24?o:Re(o,Z(l,2/d*Te(l,o)))))}return r}var F1=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],L1=`
struct Segment { start: u32, count: u32, vertexStart: u32, color: u32, radius: f32, p0: u32, p1: u32, p2: u32 };
struct Vertex { position: vec4f, normal: vec4f, surface: vec4f }; // surface: along, cos, sin, radius (scene units)
`,j1=`${L1}
const RING: u32 = ${ht}u;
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
`,D1=`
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
`,fh=160,hh=48,U1=Object.freeze({braid:1,tape:2,"heat-shrink":3,conduit:4,sleeve:5}),Ca=class{constructor(e){this.host=e,this.device=e.device,this.counts={segments:0,samples:0,vertices:0,indices:0},this.dirty=!1,this.kept=[];let r=this.device,s=r.createShaderModule({label:"harness-tubes-compute",code:j1});this.computeLayout=r.createBindGroupLayout({label:"harness-tubes-compute",entries:[{binding:0,visibility:GPUShaderStage.COMPUTE,buffer:{type:"read-only-storage"}},{binding:1,visibility:GPUShaderStage.COMPUTE,buffer:{type:"read-only-storage"}},{binding:2,visibility:GPUShaderStage.COMPUTE,buffer:{type:"storage"}},{binding:3,visibility:GPUShaderStage.COMPUTE,buffer:{type:"storage"}},{binding:4,visibility:GPUShaderStage.COMPUTE,buffer:{type:"uniform"}}]});let n=r.createPipelineLayout({bindGroupLayouts:[this.computeLayout]});this.framesPipeline=r.createComputePipeline({layout:n,compute:{module:s,entryPoint:"framesMain"}}),this.ringsPipeline=r.createComputePipeline({layout:n,compute:{module:s,entryPoint:"ringsMain"}});let a=r.createShaderModule({label:"harness-tubes-draw",code:D1});this.drawLayout=r.createBindGroupLayout({label:"harness-tubes-draw",entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}}]}),this.drawModule=a,this.drawPipelineLayout=r.createPipelineLayout({bindGroupLayouts:[this.drawLayout]}),this.drawPipelines=new Map,this.drawPipeline=this.pipelineFor(e.sampleCount,!0),this.tubeSpans=[],this.opaqueRuns=[],this.translucentRuns=[],this.globals=r.createBuffer({label:"harness-tubes-globals",size:fh,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.countBuffer=r.createBuffer({label:"harness-tubes-counts",size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.buffers={},this.capacity={samples:0,segments:0,vertices:0,indices:0},this.globalScratch=new Float32Array(fh/4)}pipelineFor(e,r){let s=`${e}:${r?1:0}`,n=this.drawPipelines.get(s);return n||(n=this.device.createRenderPipeline({label:`harness-tubes-${e}x-${r?"opaque":"blend"}`,layout:this.drawPipelineLayout,vertex:{module:this.drawModule,entryPoint:"vs",buffers:[{arrayStride:hh,attributes:[{shaderLocation:0,offset:0,format:"float32x4"},{shaderLocation:1,offset:16,format:"float32x4"},{shaderLocation:2,offset:32,format:"float32x4"}]}]},fragment:{module:this.drawModule,entryPoint:"fs",targets:[{format:this.host.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha",operation:"add"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha",operation:"add"}}}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:this.host.depthStencilState(null,r),multisample:{count:e}}),this.drawPipelines.set(s,n)),n}prewarmInteractive(){this.host.sampleCount<=1||this.drawPipelines.has("1:1")||(this.pipelineFor(1,!0),this.pipelineFor(1,!1))}ensure(e,r,s){let n=this.buffers[e];return n&&n.size>=r?!1:(n?.destroy(),this.buffers[e]=this.device.createBuffer({label:`harness-tubes-${e}`,size:Math.max(256,Math.ceil(r*1.5/4)*4),usage:s}),!0)}setTubes(e,r){let s=dh(e);if(this.kept=s.kept.map(c=>e[c]),this.counts={segments:s.kept.length,samples:s.sampleCount,vertices:s.vertexCount,indices:s.indexCount},this.tubeSpans=[],this.opaqueRuns=[],this.translucentRuns=[],!this.counts.segments){this.dirty=!1;return}let n=0;for(let c of this.kept){let d=(Math.floor(c.samplesMm.length/3)-1)*ht*6+2*ht*3;this.tubeSpans.push({firstIndex:n,indexCount:d}),n+=d}let a=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST,i=!1;i=this.ensure("samples",s.samples.byteLength,a)||i,i=this.ensure("segments",s.segments.byteLength,a)||i,i=this.ensure("frames",s.samples.byteLength,GPUBufferUsage.STORAGE)||i,i=this.ensure("vertices",this.counts.vertices*hh,GPUBufferUsage.STORAGE|GPUBufferUsage.VERTEX)||i,this.ensure("indices",s.indices.byteLength,GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST);let o=this.device.queue;o.writeBuffer(this.buffers.samples,0,s.samples),o.writeBuffer(this.buffers.segments,0,s.segments),o.writeBuffer(this.buffers.indices,0,s.indices),o.writeBuffer(this.countBuffer,0,new Uint32Array([this.counts.segments,this.counts.samples,this.counts.vertices,0])),(i||!this.computeGroup)&&(this.computeGroup=this.device.createBindGroup({layout:this.computeLayout,entries:["samples","segments","frames","vertices"].map((c,l)=>({binding:l,resource:{buffer:this.buffers[c]}})).concat([{binding:4,resource:{buffer:this.countBuffer}}])})),this.setColors(r),this.dirty=!0}setColors(e){if(!this.counts.segments)return;let r=new Float32Array(this.counts.segments*8),s=[],n=[],a=(i,o)=>{let c=i[i.length-1];c&&c.firstIndex+c.indexCount===o.firstIndex?c.indexCount+=o.indexCount:i.push({firstIndex:o.firstIndex,indexCount:o.indexCount})};this.kept.forEach((i,o)=>{let c=e(i);r.set(c,o*8),r[o*8+4]=U1[i.pattern]??0;let l=this.tubeSpans[o];l&&a((c[3]??1)<.999?n:s,l)}),this.opaqueRuns=s,this.translucentRuns=n,(this.ensure("colors",r.byteLength,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST)||!this.drawGroup||this.drawGroupColors!==this.buffers.colors)&&(this.drawGroup=this.device.createBindGroup({layout:this.drawLayout,entries:[{binding:0,resource:{buffer:this.globals}},{binding:1,resource:{buffer:this.buffers.colors}}]}),this.drawGroupColors=this.buffers.colors),this.device.queue.writeBuffer(this.buffers.colors,0,r)}encodeCompute(e){if(!this.dirty||!this.counts.segments)return;let r=e.beginComputePass({label:"harness-tubes"});r.setBindGroup(0,this.computeGroup),r.setPipeline(this.framesPipeline),r.dispatchWorkgroups(Math.ceil(this.counts.segments/64)),r.setPipeline(this.ringsPipeline),r.dispatchWorkgroups(Math.ceil(this.counts.vertices/64)),r.end(),this.dirty=!1}draw(e,r,s=0){if(!this.counts.segments)return 0;let n=this.globalScratch;n.fill(0),n.set(r,0),n.set(Fs(Array.from(r,Number))??F1,16),n.set([.35,-.45,.82,0],32),n[36]=s,this.device.queue.writeBuffer(this.globals,0,n);let a=this.host.activeSampleCount||this.host.sampleCount;if(e.setBindGroup(0,this.drawGroup),e.setVertexBuffer(0,this.buffers.vertices),e.setIndexBuffer(this.buffers.indices,"uint32"),this.opaqueRuns.length){e.setPipeline(this.pipelineFor(a,!0));for(let i of this.opaqueRuns)e.drawIndexed(i.indexCount,1,i.firstIndex)}if(this.translucentRuns.length){e.setPipeline(this.pipelineFor(a,!1));for(let i of this.translucentRuns)e.drawIndexed(i.indexCount,1,i.firstIndex)}return this.counts.indices/3}gpuMemoryBytes(){return Object.values(this.buffers).reduce((e,r)=>e+r.size,0)}dispose(){for(let e of Object.values(this.buffers))e.destroy();this.globals.destroy(),this.countBuffer.destroy(),this.buffers={}}};var z1=[0,0,0,1,1,1],gh=3e7;function G1(t,e=gh){let r=[...t].sort((a,i)=>i.size-a.size),s=new Set,n=0;for(let a of r)s.size&&n+a.weight>e||(s.add(a.key),n+=a.weight);return s}function K1(t,e){let r=dt(t.occurrenceMatrices?.[0]||V1,t.boardBounds);if(!r)return 0;let s=1/0,n=1/0,a=-1/0,i=-1/0;for(let o=0;o<8;o+=1){let c=Vr(e.matrix,[r[o&1?3:0],r[o&2?4:1],r[o&4?5:2]],e.viewport);if(!c)return 1/0;s=Math.min(s,c.x),n=Math.min(n,c.y),a=Math.max(a,c.x),i=Math.max(i,c.y)}return Math.max(a-s,i-n)}var V1=Object.freeze([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),Oa=class t{static async create(e){return new t(await br.create(e))}constructor(e){this.host=e,this.canvas=e.canvas,this.device=e.device,e.alwaysInstanced=!0,e.setOccurrences([]),this.assets=new Map,this.order=[],this.frameStats={triangles:0,draws:0},this.lodThresholds={...Dt},this.tubes=null,this.tubeVersion=0}setTubes(e,r){!e.length&&!this.tubes||(this.tubes??=new Ca(this.host),this.tubes.setTubes(e,r),this.tubeVersion+=1)}setTubeColors(e){this.tubes?.setColors(e),this.tubeVersion+=1}asset(e){let r=this.assets.get(e);return r||(r=new br(this.canvas,this.device,{shareFrom:this.host}),r.setLodThresholds(this.lodThresholds),this.assets.set(e,r)),r}standIn(e,r){let s=this.asset(e);return s.standIn||(s.standIn=!0,s.setBoardBounds(z1),s.setLodOverride(zo)),s.boxColor=[...r],s}removeAsset(e){let r=this.assets.get(e);r&&(r.dispose(),this.assets.delete(e))}get renderers(){return this.order.map(e=>this.assets.get(e)).filter(Boolean)}setOccurrences(e){this.order=[...e.keys()].filter(s=>this.assets.has(s));for(let[s,n]of this.assets)e.has(s)||n.setOccurrences([]);for(let s of this.order)this.assets.get(s).setOccurrences(e.get(s));let r=0;for(let s of this.renderers)s.occurrenceBase=r,r+=s.occurrenceCount;this.occurrenceCount=r}locate(e){for(let r of this.renderers){let s=e-r.occurrenceBase;if(s>=0&&s<r.occurrenceCount)return{renderer:r,local:s}}return null}keyOf(e){let r=this.locate(e);return r?r.renderer.occurrenceKeys[r.local]??null:null}setSelectedOccurrence(e){let r=e>=0?this.locate(e):null;for(let s of this.renderers)s.selectedOccurrence=!s.standIn&&r?.renderer===s?r.local:-1}resize(){this.host.resize()}render(e,r,{interactive:s=!1}={}){let n=this.host;n.resize();let a=this.renderers.filter(h=>h.occurrenceCount>0);s?this.copperKept||=G1(a.filter(h=>h.analytic).map(h=>({key:h,size:K1(h,e),weight:h.analytic.copperWeight()})),this.copperBudget??gh):this.copperKept=null;let i=this.copperKept,o=new Map(a.map(h=>{let y=r(h);return[h,{...y,interactive:!!s,bodyOnly:!!(i&&h.analytic&&!i.has(h)&&!y.xray)}]})),c=hc(e.viewport,this.canvas);for(let[h,y]of o)ph(h,y),h.analytic&&(h.analytic.viewport=c);let l=!!(s&&n.sampleCount>1&&(n.pickDepthView||n.pickDepth)&&a.every(h=>!h.meshOverlay?.shown&&!h.relief?.ready&&!h.analytic?.arrows)),d=n.activeSampleCount,u=a.map(h=>h.activeSampleCount),b=l?1:n.sampleCount;n.activeSampleCount=b;for(let h of a)h.activeSampleCount=b;let g=this.device.createCommandEncoder(),p=a.filter(h=>h.encodeCull(g,e));this.tubes?.encodeCompute(g);let f=0,m=0;try{let h=g.beginRenderPass({colorAttachments:[n.colorAttachment(n.context.getCurrentTexture().createView())],depthStencilAttachment:n.depthAttachment()});bh(h,e.viewport,this.canvas);for(let y of a){let v=y.encodeDraws(h,e,o.get(y));f+=v.triangles,m+=v.draws}this.tubes?.counts.segments&&(f+=this.tubes.draw(h,e.matrix,performance.now()/1e3),m+=this.tubes.opaqueRuns.length+this.tubes.translucentRuns.length),h.end()}finally{n.activeSampleCount=d;for(let h=0;h<a.length;h+=1)a[h].activeSampleCount=u[h]}this.device.queue.submit([g.finish()]);for(let h of p)h.readCullCounts();this.frameStats={triangles:Math.round(f),draws:m,copperBoards:i?i.size:null};for(let h of a){let y=o.get(h);H1(h,y)?(h.frameStats||={},h.renderHighlight({...y,panels:[e]})):h.highlightPass?.targets&&h.highlightPass.destroyTargets()}}pick(e,r,s,n){let a=this.host.pickSerial.then(()=>this.performPick(e,r,s,n));return this.host.pickSerial=a.catch(()=>0),a}async performPick(e,r,s,n){let a=this.host;a.resize();let i=Math.max(0,Math.min(this.canvas.width-1,Math.floor(r))),o=Math.max(0,Math.min(this.canvas.height-1,Math.floor(s))),c=null,l=!0;for(let d of this.renderers){if(d.occurrenceCount===0)continue;let u=n(d);ph(d,u),d.analytic&&(d.analytic.viewport=hc(e.viewport,this.canvas));let b=this.device.createCommandEncoder(),g={...a.depthAttachment(!0),depthLoadOp:l?"clear":"load",depthStoreOp:"store"};l=!1;let p=b.beginRenderPass({colorAttachments:[{view:a.pickTexture.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:g});bh(p,e.viewport,this.canvas),d.encodePick(p,e,u),p.end();let f=await a.readPick(b,i,o,d);if(f.kind==="analytic"||f.occurrenceIndex>=0){let m=f.occurrenceIndex-d.occurrenceBase;c={...f,occurrenceKey:m>=0?d.occurrenceKeys[m]??null:d.occurrenceKeys[0]??null,renderer:d,standIn:!!d.standIn}}}return c??{occurrenceIndex:-1,occurrenceKey:null,featureId:0,kind:"empty",renderer:null,standIn:!1}}gpuMemoryBytes(){let e=0;for(let r of this.renderers)e+=r.gpuMemoryBytes();return e+=this.tubes?.gpuMemoryBytes()||0,e+=this.host.arenaSlackBytes(),e-Math.max(0,this.renderers.length-1)*this.canvas.width*this.canvas.height*12}gpuMemoryBreakdown(){let e={};for(let[r,s]of this.assets){let n=s.gpuMemoryBreakdown();delete n.targets,e[r]=n}return{assets:e,targets:this.canvas.width*this.canvas.height*12,arena:this.host.arenaStats()}}setLodThresholds(e){this.lodThresholds=ca({...this.lodThresholds,...e});for(let r of this.assets.values())r.setLodThresholds(this.lodThresholds);return{...this.lodThresholds}}cullCounts(){let e={full:0,board:0,body:0,box:0,culled:0};for(let r of this.renderers)if(r.occurrenceCount)for(let s of Object.keys(e))e[s]+=r.cullCounts[s]||0;return e}dispose(){this.tubes?.dispose(),this.tubes=null;for(let e of[...this.assets.keys()])this.removeAsset(e);this.host.dispose(),this.host.context?.unconfigure?.(),this.device.destroy?.()}};function ph(t,e){e?.layerOffsets&&t.device.queue.writeBuffer(t.layerOffsetBuffer,0,e.layerOffsets)}function H1(t,e){return!!(e?.highlight&&e.xray&&!e.bodyOnly&&t.analytic&&t.stencil&&t.occurrenceMatrices?.length===1)}function hc(t,e){let r=Math.max(0,Math.min(e.width-1,Math.floor(t.x))),s=Math.max(0,Math.min(e.height-1,Math.floor(t.y))),n=Math.max(1,Math.min(e.width-r,Math.floor(t.width))),a=Math.max(1,Math.min(e.height-s,Math.floor(t.height)));return{x:r,y:s,width:n,height:a}}function bh(t,e,r){let s=hc(e,r);t.setViewport(s.x,s.y,s.width,s.height,0,1),t.setScissorRect(s.x,s.y,s.width,s.height)}var q1=`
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
}`,W1=`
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
}`,X1=`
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
}`,$1=`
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
}`,Y1=`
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
}`,J1=`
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
}`,Q1=`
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
}`,Z1=6.2,eM=4.6,tM=3.8,Fa=4*1024*1024,rM=Math.floor(Fa/6),mh=rM*6,Pa=512*1024,yh=512*1024,vh=96,sM=96,nM=18,xh=96*1024*1024,aM=2,Da=class t{static async create(e,r){if(!navigator.gpu)throw new Error("WebGPU is unavailable in this browser");let s=await navigator.gpu.requestAdapter({powerPreference:"high-performance"});if(!s)throw new Error("No WebGPU adapter is available");let n=await s.requestDevice(),a=await fetch(r,{cache:"default"});if(!a.ok)throw new Error(`Failed to load schematic manifest: ${a.status}`);let i=await a.json();if(!["prism.schematic_world_a0","prism.schematic_vector_a0"].includes(i.schema))throw new Error(`Unsupported schematic scene schema: ${i.schema}`);let o=i.featureTable||i.features,c=await fetch(new URL(o,r),{cache:"default"});if(!c.ok)throw new Error(`Failed to load schematic features: ${c.status}`);let l=oM(await c.json());return new t(e,n,r,i,l)}constructor(e,r,s,n,a){this.canvas=e,this.device=r,this.manifestUrl=s,this.manifest=n,this.isNativeScene=n.schema==="prism.schematic_vector_a0",this.pages=n.pages||[],this.featuresByPage=a,this.featuresById=new Map;for(let g of Object.values(a))for(let p of g)this.featuresById.set(Number(p.id),p);this.context=e.getContext("webgpu"),this.format=navigator.gpu.getPreferredCanvasFormat(),this.context.configure({device:r,format:this.format,alphaMode:"opaque"}),this.flowCanvas=null,this.flowContext=null,this.globalBuffer=r.createBuffer({size:48,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.bindGroupLayout=r.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.FRAGMENT,sampler:{type:"filtering"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"float"}}]});let i=r.createShaderModule({code:q1});this.pagePipeline=r.createRenderPipeline({layout:r.createPipelineLayout({bindGroupLayouts:[this.bindGroupLayout]}),vertex:{module:i,entryPoint:"vs"},fragment:{module:i,entryPoint:"fs",targets:[{format:this.format}]},primitive:{topology:"triangle-list"}}),this.edgeLayout=r.createBindGroupLayout({entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}}]});let o=r.createShaderModule({code:W1});this.edgePipeline=r.createRenderPipeline({layout:r.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:o,entryPoint:"vs",buffers:[{arrayStride:8,attributes:[{shaderLocation:0,offset:0,format:"float32x2"}]}]},fragment:{module:o,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"line-list"}}),this.edgeBindGroup=r.createBindGroup({layout:this.edgeLayout,entries:[{binding:0,resource:{buffer:this.globalBuffer}}]});let c=r.createShaderModule({code:X1});this.highlightPipeline=r.createRenderPipeline({layout:r.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:c,entryPoint:"vs",buffers:[{arrayStride:8,attributes:[{shaderLocation:0,offset:0,format:"float32x2"}]}]},fragment:{module:c,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"line-list"}}),this.highlightBufferSize=4*1024*1024,this.highlightBuffer=r.createBuffer({size:this.highlightBufferSize,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});let l=r.createShaderModule({code:$1});this.netFlowPipeline=r.createRenderPipeline({layout:r.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:l,entryPoint:"vs",buffers:[{arrayStride:16,attributes:[{shaderLocation:0,offset:0,format:"float32x2"},{shaderLocation:1,offset:8,format:"float32x2"}]}]},fragment:{module:l,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"triangle-list"}}),this.netFlowBuffer=r.createBuffer({size:yh*4,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.globalUniformScratch=new Float32Array(12),this.pageUniformScratch=new Float32Array(8),this.imageUniformScratch=new Float32Array(8),this.vectorScratch=new Float32Array(Fa),this.highlightScratch=new Float32Array(this.highlightBufferSize/4),this.netFlowScratch=new Float32Array(yh),this.netTrackingCache=null,this.selectedIntrasheetLinkIndex=-1,this.truncatedHighlightCount=0,this.truncatedVectorCount=0,this.frameSerial=0,this.querySerial=0;let d=r.createShaderModule({code:Y1});this.vectorPipeline=r.createRenderPipeline({layout:r.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:d,entryPoint:"vs",buffers:[{arrayStride:24,attributes:[{shaderLocation:0,offset:0,format:"float32x2"},{shaderLocation:1,offset:8,format:"float32x4"}]}]},fragment:{module:d,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"triangle-list"}}),this.vectorBuffer=r.createBuffer({size:Fa*4,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.vectorBuffers=[this.vectorBuffer];let u=r.createShaderModule({code:J1});this.imagePipeline=r.createRenderPipeline({layout:r.createPipelineLayout({bindGroupLayouts:[this.bindGroupLayout]}),vertex:{module:u,entryPoint:"vs"},fragment:{module:u,entryPoint:"fs",targets:[{format:this.format,blend:{color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}}}]},primitive:{topology:"triangle-list"}});let b=r.createShaderModule({code:Q1});this.pickPipeline=r.createRenderPipeline({layout:r.createPipelineLayout({bindGroupLayouts:[this.edgeLayout]}),vertex:{module:b,entryPoint:"vs",buffers:[{arrayStride:12,attributes:[{shaderLocation:0,offset:0,format:"float32x2"},{shaderLocation:1,offset:8,format:"uint32"}]}]},fragment:{module:b,entryPoint:"fs",targets:[{format:"r32uint"}]},primitive:{topology:"triangle-list"}}),this.pickVertexBuffer=r.createBuffer({size:Pa*12,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.pickReadBuffer=r.createBuffer({size:256,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST}),this.pickTexture=null,this.pickTextureSize=[0,0],this.pickPending=!1,this.vectorChunks=new Map,this.failedVectorChunks=new Map,this.nativeDetailState=new Map,this.domDetailPageIds=new Set,this.nativeDetailThresholds=new Map,this.residentVectorBytes=0,this.sampler=r.createSampler({magFilter:"linear",minFilter:"linear",mipmapFilter:"linear"}),this.placeholder=this.createSolidTexture([245,247,249,255]),this.pageResources=new Map,this.imageResources=new Map,this.loading=new Map,this.selectedPageId="",this.selectedFeatureId=0,this.activeNetUid="",this.showHierarchy=!0,this.downloadedBytes=0,this.world=n.worldBoundsMm,this.center=[(this.world.minX+this.world.maxX)/2,(this.world.minY+this.world.maxY)/2],this.scale=Math.max((this.world.maxX-this.world.minX)/900,(this.world.maxY-this.world.minY)/650,.1)*1.16,this.edgeBuffer=this.createEdgeBuffer();for(let g of this.pages)this.createPageResource(g)}createSolidTexture(e){let r=this.device.createTexture({size:[1,1],format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});return this.device.queue.writeTexture({texture:r},new Uint8Array(e),{bytesPerRow:4},[1,1]),r}createPageResource(e){let r=this.device.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),s={page:e,uniform:r,texture:this.placeholder,textureWidth:0,svgBlob:null,bindGroup:null};this.pageResources.set(e.id,s),this.updateBindGroup(s)}createImageResource(e){let r=this.device.createBuffer({size:32,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),s={path:e,uniform:r,texture:this.placeholder,loaded:!1,bindGroup:null};return this.imageResources.set(e,s),this.updateBindGroup(s),s}updateBindGroup(e){e.bindGroup=this.device.createBindGroup({layout:this.bindGroupLayout,entries:[{binding:0,resource:{buffer:this.globalBuffer}},{binding:1,resource:{buffer:e.uniform}},{binding:2,resource:this.sampler},{binding:3,resource:e.texture.createView()}]})}async loadImageTexture(e){let r=this.imageResources.get(e)||this.createImageResource(e);if(r.loaded)return r;let s=`image:${e}`;if(this.loading.has(s))return this.loading.get(s);let n=(async()=>{try{let a=await fetch(new URL(e,this.manifestUrl),{cache:"default"});if(!a.ok)throw new Error(`Failed to load schematic image ${e}: ${a.status}`);let i=await a.blob(),o=await createImageBitmap(i),c=this.device.createTexture({size:[o.width,o.height],format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});this.device.queue.copyExternalImageToTexture({source:o},{texture:c},[o.width,o.height]),o.close(),r.texture!==this.placeholder&&r.texture.destroy(),r.texture=c,r.loaded=!0,this.updateBindGroup(r)}finally{this.loading.delete(s)}return r})();return this.loading.set(s,n),n}createEdgeBuffer(){let e=new Map(this.pages.map(a=>[a.id,a])),r=[];for(let a of this.manifest.edges||[]){let i=e.get(a.source),o=e.get(a.target);!i||!o||r.push(i.worldX+i.widthMm/2,i.worldY+i.heightMm,o.worldX+o.widthMm/2,o.worldY)}let s=new Float32Array(r);if(!s.length)return null;let n=this.device.createBuffer({size:s.byteLength,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST});return this.device.queue.writeBuffer(n,0,s),{buffer:n,count:s.length/2}}resize(){let e=Math.min(devicePixelRatio||1,2),r=Math.max(1,Math.floor(this.canvas.clientWidth*e)),s=Math.max(1,Math.floor(this.canvas.clientHeight*e));(this.canvas.width!==r||this.canvas.height!==s)&&(this.canvas.width=r,this.canvas.height=s),this.flowCanvas&&(this.flowCanvas.width!==r||this.flowCanvas.height!==s)&&(this.flowCanvas.width=r,this.flowCanvas.height=s)}setFlowOverlayCanvas(e){e&&(this.flowCanvas=e,this.flowContext=e.getContext("webgpu"),this.flowContext.configure({device:this.device,format:this.format,alphaMode:"premultiplied"}))}writeGlobals(){let e=this.globalUniformScratch;e[0]=this.center[0],e[1]=this.center[1],e[2]=this.scale,e[3]=performance.now()*.001,e[4]=this.canvas.width,e[5]=this.canvas.height,this.device.queue.writeBuffer(this.globalBuffer,0,e)}pagePixelWidth(e){return e.widthMm/this.scale}pageSourcePixelsPerMm(e){let r=this.pagePixelWidth(e)/Math.max(1,e.sourceWidthMm||e.widthMm),s=e.heightMm/this.scale/Math.max(1,e.sourceHeightMm||e.heightMm);return Math.min(r,s)}pageNativeDetailThresholds(e){let r=this.nativeDetailThresholds.get(e.id);if(r)return r;let s=Math.max(1,e.sourceWidthMm||e.widthMm),n=Math.max(1,e.sourceHeightMm||e.heightMm),a=s*n,i=Math.max(0,e.featureCount||e.featureIds?.length||0)/Math.max(1,a),o=pe(1-i*72,.84,1.08),c=pe(Math.sqrt(Math.max(s,n)/Math.max(1,Math.min(s,n)))/1.18,.92,1.14),l=pe(Z1*o*c,5,7.4),d={enter:l,exit:pe(Math.min(l-1.2,eM*o),3.8,l-.7),prefetch:pe(Math.min(l-2,tM*o),3,l-1)};return this.nativeDetailThresholds.set(e.id,d),d}pageWantsNativeDetail(e){if(!this.pageHasNativeDetail(e))return!1;let r=this.pageSourcePixelsPerMm(e),s=this.nativeDetailState.get(e.id)===!0,n=this.pageNativeDetailThresholds(e),a=s?n.exit:n.enter,i=r>=a;return i!==s&&this.nativeDetailState.set(e.id,i),i}pageNativeDetailReady(e){if(this.domDetailPageIds.has(e.id)||!this.pageWantsNativeDetail(e))return!1;let r=this.vectorChunks.get(e.id);return!r?.loaded||!r.segments?.length&&!r.fills?.length?!1:this.visibleNativeImagesReady(e,r)}visibleNativeImagesReady(e,r){if(!r?.images?.length)return!0;let s=this.sourceViewportBounds(e,4),n=!0;for(let a of r.images){if(!Ut(a.bounds,s))continue;(this.imageResources.get(a.path)||this.createImageResource(a.path)).loaded||(n=!1,this.loadImageTexture(a.path).catch(()=>{}))}return n}visiblePages(){let e=this.canvas.width*this.scale/2,r=this.canvas.height*this.scale/2,s=this.center[0]-e,n=this.center[0]+e,a=this.center[1]-r,i=this.center[1]+r;return this.pages.filter(o=>o.worldX+o.widthMm>=s&&o.worldX<=n&&o.worldY+o.heightMm>=a&&o.worldY<=i)}worldViewportBounds(e=0){let r=this.canvas.width*this.scale/2,s=this.canvas.height*this.scale/2;return[this.center[0]-r-e,this.center[1]-s-e,this.center[0]+r+e,this.center[1]+s+e]}sourceViewportBounds(e,r=2.5){let s=this.worldViewportBounds(this.scale*8),n=(s[0]-e.worldX)/e.widthMm*e.sourceWidthMm-r,a=(s[1]-e.worldY)/e.heightMm*e.sourceHeightMm-r,i=(s[2]-e.worldX)/e.widthMm*e.sourceWidthMm+r,o=(s[3]-e.worldY)/e.heightMm*e.sourceHeightMm+r;return[Math.max(-r,Math.min(n,i)),Math.max(-r,Math.min(a,o)),Math.min(e.sourceWidthMm+r,Math.max(n,i)),Math.min(e.sourceHeightMm+r,Math.max(a,o))]}render(){this.frameSerial+=1,this.resize(),this.writeGlobals();let e=this.visiblePages(),r=this.device.createCommandEncoder(),s=r.beginRenderPass({colorAttachments:[{view:this.context.getCurrentTexture().createView(),clearValue:{r:.045,g:.055,b:.073,a:1},loadOp:"clear",storeOp:"store"}]});this.showHierarchy&&this.edgeBuffer&&(s.setPipeline(this.edgePipeline),s.setBindGroup(0,this.edgeBindGroup),s.setVertexBuffer(0,this.edgeBuffer.buffer),s.draw(this.edgeBuffer.count)),s.setPipeline(this.pagePipeline);for(let i of e){let o=this.pageResources.get(i.id),c=this.activeNetUid&&i.netUids.includes(this.activeNetUid),l=this.domDetailPageIds.has(i.id),d=!l&&this.pageNativeDetailReady(i),u=this.pageUniformScratch;u[0]=i.worldX,u[1]=i.worldY,u[2]=i.widthMm,u[3]=i.heightMm,u[4]=i.id===this.selectedPageId?1:0,u[5]=c?1:0,u[6]=this.activeNetUid?1:0,u[7]=d||l?1:0,this.device.queue.writeBuffer(o.uniform,0,u),s.setBindGroup(0,o.bindGroup),s.draw(6);let b=pe(Math.ceil(this.pagePixelWidth(i)*1.3/512)*512,512,6144);o.textureWidth<b*.82&&this.loadPageTexture(i,b).catch(()=>{})}this.scheduleVisibleVectorLoads(e),this.drawVisibleImages(s,e),this.drawVisibleVectors(s,e);let n=this.writeNetTrackingOverlay();n&&!this.flowContext&&(s.setPipeline(this.netFlowPipeline),s.setBindGroup(0,this.edgeBindGroup),s.setVertexBuffer(0,this.netFlowBuffer),s.draw(n));let a=this.writeNetHighlights(e);return a&&(s.setPipeline(this.highlightPipeline),s.setBindGroup(0,this.edgeBindGroup),s.setVertexBuffer(0,this.highlightBuffer),s.draw(a)),s.end(),this.device.queue.submit([r.finish()]),this.renderFlowOverlay(n),this.evictVectorChunks(e),e}renderFlowOverlay(e){if(!this.flowContext)return;let r=this.device.createCommandEncoder(),s=r.beginRenderPass({colorAttachments:[{view:this.flowContext.getCurrentTexture().createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}]});e&&(s.setPipeline(this.netFlowPipeline),s.setBindGroup(0,this.edgeBindGroup),s.setVertexBuffer(0,this.netFlowBuffer),s.draw(e)),s.end(),this.device.queue.submit([r.finish()])}drawVisibleImages(e,r){if(!this.isNativeScene)return;let s=!1;for(let n of r){if(this.domDetailPageIds.has(n.id)||!this.pageNativeDetailReady(n))continue;let a=this.vectorChunks.get(n.id);if(!a?.images?.length)continue;let i=this.sourceViewportBounds(n,4);for(let o of a.images){if(!Ut(o.bounds,i))continue;let c=this.imageResources.get(o.path)||this.createImageResource(o.path);c.loaded||this.loadImageTexture(o.path).catch(()=>{});let l=o.worldOrigin||this.sourceToWorld(n,[o.xMm,o.yMm]),d=o.worldSize||this.sourceSizeToWorld(n,o.widthMm,o.heightMm),u=this.imageUniformScratch;u[0]=l[0],u[1]=l[1],u[2]=d[0],u[3]=d[1],u[4]=0,u[5]=0,u[6]=0,u[7]=0,this.device.queue.writeBuffer(c.uniform,0,u),s||(e.setPipeline(this.imagePipeline),s=!0),e.setBindGroup(0,c.bindGroup),e.draw(6)}}}drawVisibleVectors(e,r){if(!this.isNativeScene)return 0;let s=this.vectorScratch,n=0,a=0,i=0,o=0,c=!1,l=()=>{if(!n)return;let u=this.vectorBuffers[o];u||(u=this.device.createBuffer({size:Fa*4,usage:GPUBufferUsage.VERTEX|GPUBufferUsage.COPY_DST}),this.vectorBuffers.push(u)),this.device.queue.writeBuffer(u,0,s,0,n),c||(e.setPipeline(this.vectorPipeline),e.setBindGroup(0,this.edgeBindGroup),c=!0);let b=Math.floor(n/6);e.setVertexBuffer(0,u),e.draw(b),i+=b,o+=1,n=0},d=u=>u>mh||u>s.length?(a+=1,!1):((n+u>mh||n+u>s.length)&&l(),!0);for(let u of r){if(this.domDetailPageIds.has(u.id)||!this.pageHasNativeDetail(u))continue;let b=this.vectorChunks.get(u.id);if(!b?.segments?.length&&!b?.fills?.length||!this.pageNativeDetailReady(u))continue;b.lastUsedFrame=this.frameSerial;let g=this.sourceViewportBounds(u),p=Mh(b.spatial,g);for(let f of p.fills){if(!Ut(f.bounds,g)||!d(18))continue;let m=this.featuresById.get(f.featureId),h=this.activeNetUid&&m?.netUid===this.activeNetUid,v=this.selectedFeatureId===f.featureId?[.24,.58,1,1]:h?[.06,1,.24,1]:this.activeNetUid&&Ds(m)?Th(m,f.kind,f.color):mc(m,f.kind,f.color),x=f.worldPoints||f.points.map(M=>this.sourceToWorld(u,M));n=SM(s,n,x[0],x[1],x[2],v)}for(let f of p.segments){if(!Ut(f.bounds,g))continue;let m=this.featuresById.get(f.featureId),h=this.activeNetUid&&m?.netUid===this.activeNetUid,y=this.selectedFeatureId===f.featureId,v=y?[.24,.58,1,1]:h?[.06,1,.24,1]:this.activeNetUid&&Ds(m)?Th(m,f.kind,f.color):mc(m,f.kind,f.color),x=this.segmentWorldWidth(u,f,m,h||y);for(let M of this.visibleSegmentParts(u,f,m)){if(!d(36))continue;let E=M.worldA||this.sourceToWorld(u,M.a),T=M.worldB||this.sourceToWorld(u,M.b);n=kM(s,n,E,T,x,v)}}}return l(),this.truncatedVectorCount=a,this.vectorTruncated=a>0,this.lastVectorVertices=i,this.lastVectorChunks=o,i}pageHasNativeDetail(e){return this.isNativeScene?e?.nativeDetail?.enabled!==!1:!1}scheduleVisibleVectorLoads(e){if(!this.isNativeScene)return;let r=[...this.vectorChunks.values()].filter(a=>a?.promise&&!a.loaded).length,s=Math.max(0,aM-r);if(!s)return;let n=e.filter(a=>!this.domDetailPageIds.has(a.id)).filter(a=>this.pageHasNativeDetail(a)&&this.pageSourcePixelsPerMm(a)>=this.pageNativeDetailThresholds(a).prefetch).filter(a=>!this.vectorChunks.get(a.id)?.loaded&&!this.vectorChunks.get(a.id)?.promise).sort((a,i)=>{let o=Math.hypot(a.worldX+a.widthMm/2-this.center[0],a.worldY+a.heightMm/2-this.center[1]),c=Math.hypot(i.worldX+i.widthMm/2-this.center[0],i.worldY+i.heightMm/2-this.center[1]);return o-c});for(let a of n)if(this.loadPageVectors(a).catch(()=>{}),s-=1,!s)break}featurePrimitiveBounds(e,r){let s=this.vectorChunks.get(e.id);if(!s?.segments?.length&&!s?.fills?.length)return null;let n=[],a=[];for(let i of s.segments||[])i.featureId===r&&(n.push(i.a[0],i.b[0]),a.push(i.a[1],i.b[1]));for(let i of s.fills||[])if(i.featureId===r)for(let o of i.points||[])n.push(o[0]),a.push(o[1]);return n.length?[Math.min(...n),Math.min(...a),Math.max(...n),Math.max(...a)]:null}symbolClipBounds(e){if(this._symbolClipBounds||(this._symbolClipBounds=new Map),this._symbolClipBounds.has(e.id))return this._symbolClipBounds.get(e.id);let r=(this.featuresByPage[e.id]||[]).filter(s=>s?.kind==="symbol_body"&&s.boundsMm&&!String(s.sourceId||"").includes(":overplot")).map(s=>{let n=this.featurePrimitiveBounds(e,s.id)||s.boundsMm;return[n[0]-.02,n[1]-.02,n[2]+.02,n[3]+.02]}).filter(s=>{let n=s[2]-s[0],a=s[3]-s[1];return Math.max(n,a)<=12&&n*a<=80});return this._symbolClipBounds.set(e.id,r),r}visibleSegmentParts(e,r,s){if(r._visibleParts)return r._visibleParts;let n=String(s?.kind||""),a=String(s?.semanticRole||"");if(n!=="wire"&&a!=="wire")return r._visibleParts=[r],r._visibleParts;let i=[r];for(let o of this.symbolClipBounds(e)){let c=[];for(let l of i)c.push(...AM(l,o));if(i=c,!i.length)break}for(let o of i)o.worldA=Wr(e,o.a),o.worldB=Wr(e,o.b);return r._visibleParts=i,r._visibleParts}netTrackingSegments(){if(!this.activeNetUid)return{netUid:"",anchorsByPage:new Map,segments:[],intrasheetSegments:[]};let e=Number(this.selectedFeatureId||0),r=String(this.selectedFeatureKey||""),s=String(this.selectedSourceId||"");if(this.netTrackingCache?.netUid===this.activeNetUid&&this.netTrackingCache?.selectedFeatureId===e&&this.netTrackingCache?.selectedFeatureKey===r&&this.netTrackingCache?.selectedSourceId===s)return this.netTrackingCache;this.selectedIntrasheetLinkIndex=-1;let n=new Map(this.pages.map(p=>[p.id,p])),a=this.manifest.netToPages?.[this.activeNetUid]||[],i=a.length?a.map(p=>n.get(p)).filter(Boolean):this.pages.filter(p=>p.netUids?.includes(this.activeNetUid)),o=new Map;for(let p of i.slice(0,sM)){let f=this.netTrackingAnchorsForPage(p);f.length&&o.set(p.id,f)}let c=[],l=[];for(let[p,f]of o){let m=Sh(vM(f),"intrasheet",p);c.push(...m),l.push(...m)}let d=[...o.entries()].map(([p,f])=>xM(n.get(p),f,{featureId:e,stableKey:r,sourceId:s})).filter(Boolean);c.push(...Sh(d,"intersheet",""));let u=l.map((p,f)=>({...p,intrasheetIndex:f})),b=0,g=c.map((p,f)=>{if(p.type!=="intrasheet")return{...p,id:f};let m=b;return b+=1,{...p,id:f,intrasheetIndex:m}});return this.netTrackingCache={netUid:this.activeNetUid,selectedFeatureId:e,selectedFeatureKey:r,selectedSourceId:s,anchorsByPage:o,segments:g,intrasheetSegments:u},this.selectedIntrasheetLinkIndex>=this.netTrackingCache.intrasheetSegments.length&&(this.selectedIntrasheetLinkIndex=-1),this.netTrackingCache}netTrackingAnchorsForPage(e){let r=this.featuresByPage[e.id]||[],s=[];for(let n of r){if(n.netUid!==this.activeNetUid||!n.boundsMm||!mM(n))continue;let a=n.boundsMm,i=[(a[0]+a[2])/2,(a[1]+a[3])/2],o=this.sourceToWorld(e,i);s.push({pageId:e.id,featureId:Number(n.id||0),stableKey:String(n.stableKey||""),sourceId:String(n.sourceId||n.sourceUid||n.objectId||""),kind:n.kind||n.semanticRole||"",source:i,world:o,bounds:a,priority:yM(n)})}return s.sort((n,a)=>a.priority-n.priority||n.source[1]-a.source[1]||n.source[0]-a.source[0]),s}writeNetTrackingOverlay(){let e=this.netTrackingSegments();if(this.lastNetFlowSegments=e.segments.length,this.lastNetFlowIntrasheetSegments=e.intrasheetSegments.length,!e.segments.length)return this.lastNetFlowVertices=0,0;let r=this.worldViewportBounds(this.scale*96),s=this.netFlowScratch,n=0,a=0;for(let i of e.segments){if(!Ut(Eh(i),r))continue;let o=i.type==="intrasheet"&&i.intrasheetIndex===this.selectedIntrasheetLinkIndex,c=o?9.5:i.type==="intersheet"?8:4.8,l=o?2:i.type==="intersheet"?1:0,d=EM(s,n,i.a,i.b,c*this.scale,l,a,this.scale);if(d!==n&&(n=d,a+=Math.hypot(i.b[0]-i.a[0],i.b[1]-i.a[1])/Math.max(this.scale,1e-6),n+24>s.length))break}return n?(this.device.queue.writeBuffer(this.netFlowBuffer,0,s,0,n),this.lastNetFlowVertices=n/4,n/4):(this.lastNetFlowVertices=0,0)}cycleNetIntrasheetLink(e=1){let r=this.netTrackingSegments();if(!r.intrasheetSegments.length)return null;let s=r.intrasheetSegments.length;this.selectedIntrasheetLinkIndex=(this.selectedIntrasheetLinkIndex+e+s)%s;let n=r.intrasheetSegments[this.selectedIntrasheetLinkIndex];if(!n)return null;let a=Eh(n,14*this.scale);return this.center=[(a[0]+a[2])/2,(a[1]+a[3])/2],this.scale=Math.max((a[2]-a[0])/Math.max(1,this.canvas.width*.36),(a[3]-a[1])/Math.max(1,this.canvas.height*.3),this.scale*.35,.025),{pageId:n.pageId,segment:n}}writeNetHighlights(e){if(!this.activeNetUid)return 0;let r=this.highlightScratch,s=0,n=0;for(let a of e){let i=this.sourceViewportBounds(a,5);for(let o of this.featuresByPage[a.id]||[]){if(o.netUid!==this.activeNetUid||!o.boundsMm||!Ut(o.boundsMm,i))continue;let c=this.featureWorldBounds(a,o.boundsMm);if(s+16>r.length){n+=1;continue}r[s++]=c[0],r[s++]=c[1],r[s++]=c[2],r[s++]=c[1],r[s++]=c[2],r[s++]=c[1],r[s++]=c[2],r[s++]=c[3],r[s++]=c[2],r[s++]=c[3],r[s++]=c[0],r[s++]=c[3],r[s++]=c[0],r[s++]=c[3],r[s++]=c[0],r[s++]=c[1]}}return this.truncatedHighlightCount=n,s?(this.device.queue.writeBuffer(this.highlightBuffer,0,r,0,s),s/2):0}featureWorldBounds(e,r){return[e.worldX+r[0]/e.sourceWidthMm*e.widthMm,e.worldY+r[1]/e.sourceHeightMm*e.heightMm,e.worldX+r[2]/e.sourceWidthMm*e.widthMm,e.worldY+r[3]/e.sourceHeightMm*e.heightMm]}sourceToWorld(e,r){return[e.worldX+r[0]/e.sourceWidthMm*e.widthMm,e.worldY+r[1]/e.sourceHeightMm*e.heightMm]}sourceSizeToWorld(e,r,s){return[r/e.sourceWidthMm*e.widthMm,s/e.sourceHeightMm*e.heightMm]}async loadPageVectors(e){if(!this.pageHasNativeDetail(e)||!e.chunks?.lod2)return null;let r=this.vectorChunks.get(e.id);if(r?.loaded)return r;if(r?.promise)return r.promise;let s=(async()=>{try{let n=await fetch(new URL(e.chunks.lod2,this.manifestUrl));if(!n.ok)throw new Error(`Failed to load schematic vector chunk ${e.id}: ${n.status}`);let a=await n.json(),i=cM(a.primitives||[]);lM(e,i);let c=JSON.stringify(a).length,l={loaded:!0,segments:i.segments,fills:i.fills,images:i.images,spatial:gM(i),unsupported:a.unsupported||[],bytes:c,lastUsedFrame:this.frameSerial};return this.vectorChunks.set(e.id,l),this.failedVectorChunks.delete(e.id),this.residentVectorBytes+=c,l}catch(n){let a=this.failedVectorChunks.get(e.id)||{count:0,message:""};throw this.failedVectorChunks.set(e.id,{count:a.count+1,message:n?.message||String(n)}),this.vectorChunks.delete(e.id),n}})();return this.vectorChunks.set(e.id,{loaded:!1,promise:s,segments:[]}),s}evictVectorChunks(e){if(this.residentVectorBytes<=xh)return;let r=new Set(e.map(n=>n.id)),s=[...this.vectorChunks.entries()].filter(([,n])=>n?.loaded).filter(([n])=>!r.has(n)&&n!==this.selectedPageId).sort((n,a)=>(n[1].lastUsedFrame||0)-(a[1].lastUsedFrame||0));for(let[n,a]of s)if(this.vectorChunks.delete(n),this.residentVectorBytes=Math.max(0,this.residentVectorBytes-(a.bytes||0)),this.residentVectorBytes<=xh*.82)break}stats(){let e=this.visiblePages(),r=e.map(n=>this.pageSourcePixelsPerMm(n)),s=e.map(n=>this.pageNativeDetailThresholds(n).enter);return{residentVectorBytes:this.residentVectorBytes,vectorChunks:[...this.vectorChunks.values()].filter(n=>n?.loaded).length,vectorLoads:[...this.vectorChunks.values()].filter(n=>n?.promise&&!n.loaded).length,failedVectorChunks:this.failedVectorChunks.size,vectorVertices:this.lastVectorVertices||0,vectorDrawChunks:this.lastVectorChunks||0,truncatedVectors:this.truncatedVectorCount||0,nativeDetailPages:[...this.nativeDetailState.values()].filter(Boolean).length,nativePxPerMm:Number((Math.max(0,...r)||0).toFixed(2)),nativeThresholdPxPerMm:Number((s.length?Math.min(...s):0).toFixed(2)),domDetailPages:this.domDetailPageIds.size,netFlowSegments:this.lastNetFlowSegments||0,netFlowIntrasheetSegments:this.lastNetFlowIntrasheetSegments||0,netFlowVertices:this.lastNetFlowVertices||0}}setDomDetailPageIds(e){this.domDetailPageIds=new Set(e||[])}async loadPageTexture(e,r){let s=`${e.id}:${r}`;if(this.loading.has(s))return this.loading.get(s);let n=this.pageResources.get(e.id);if(!n||n.textureWidth>=r)return;let a=(async()=>{if(!n.svgBlob){let c=await fetch(new URL(iM(e),this.manifestUrl));if(!c.ok)throw new Error(`Failed to load schematic page ${e.name}: ${c.status}`);n.svgBlob=await c.blob(),this.downloadedBytes+=n.svgBlob.size}let i=n.svgBlob,o=URL.createObjectURL(i);try{let c=new Image;if(c.decoding="async",c.src=o,await c.decode(),n.textureWidth>=r)return;let l=Math.max(64,Math.round(r*e.heightMm/e.widthMm)),d=new OffscreenCanvas(r,l),u=d.getContext("2d",{alpha:!1});u.fillStyle="#ffffff",u.fillRect(0,0,r,l),u.drawImage(c,0,0,r,l);let b=await createImageBitmap(d),g=this.device.createTexture({size:[r,l],format:"rgba8unorm-srgb",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST|GPUTextureUsage.RENDER_ATTACHMENT});this.device.queue.copyExternalImageToTexture({source:b},{texture:g},[r,l]),b.close(),n.texture!==this.placeholder&&n.texture.destroy(),n.texture=g,n.textureWidth=r,this.updateBindGroup(n)}finally{URL.revokeObjectURL(o),this.loading.delete(s)}})();return this.loading.set(s,a),a}preloadOverview(){let e=[...this.pages],r=async()=>{for(;e.length;){let s=e.shift();await this.loadPageTexture(s,512).catch(()=>{})}};return Promise.all(Array.from({length:Math.min(4,e.length)},r))}screenToWorld(e,r){let s=this.canvas.getBoundingClientRect(),n=(e-s.left)*this.canvas.width/s.width,a=(r-s.top)*this.canvas.height/s.height;return[this.center[0]+(n-this.canvas.width/2)*this.scale,this.center[1]+(a-this.canvas.height/2)*this.scale]}worldToScreen(e,r){let s=this.canvas.clientWidth/this.canvas.width,n=this.canvas.clientHeight/this.canvas.height;return[((e-this.center[0])/this.scale+this.canvas.width/2)*s,((r-this.center[1])/this.scale+this.canvas.height/2)*n]}hitPage(e,r){let[s,n]=this.screenToWorld(e,r);return[...this.pages].reverse().find(a=>s>=a.worldX&&s<=a.worldX+a.widthMm&&n>=a.worldY&&n<=a.worldY+a.heightMm)||null}async pickFeature(e,r){if(!this.isNativeScene)return this.hitFeature(e,r);let s=this.hitPage(e,r);if(!s)return null;if(!this.pageHasNativeDetail(s))return this.hitFeature(e,r);await this.loadPageVectors(s);let n=await this.gpuPickFeature(s,e,r);return n&&!js(n)?{page:s,feature:n,source:this.clientToSource(s,e,r),native:!0,gpu:!0}:this.hitFeature(e,r)}hitFeature(e,r){let s=this.hitPage(e,r);if(!s)return null;let[n,a]=this.clientToSource(s,e,r),i=Math.max(.45,5*this.scale*this.canvas.width/Math.max(1,this.canvas.clientWidth)*s.sourceWidthMm/s.widthMm),o=this.hitResidentVectorFeature(s,n,a,i);if(o)return{page:s,feature:o,source:[n,a],native:!0};let c=this.hitSymbolInterior(s,n,a);if(c)return{page:s,feature:c,source:[n,a],native:!0,interior:!0};let l=(this.featuresByPage[s.id]||[]).filter(d=>{if(js(d))return!1;let u=d.boundsMm;return u&&n>=u[0]-i&&n<=u[2]+i&&a>=u[1]-i&&a<=u[3]+i}).map(d=>({feature:d,priority:Ls(d),area:Math.max(1e-4,(d.boundsMm[2]-d.boundsMm[0])*(d.boundsMm[3]-d.boundsMm[1]))})).sort((d,u)=>u.priority-d.priority||d.area-u.area);return{page:s,feature:l[0]?.feature||null,source:[n,a]}}hitSymbolInterior(e,r,s){let n=null;for(let a of this.featuresByPage[e.id]||[]){let i=String(a?.kind||"");if(i!=="symbol_body"&&i!=="symbol_instance"||String(a?.sourceId||"").includes(":overplot"))continue;let o=a.boundsMm;if(!o||r<o[0]||r>o[2]||s<o[1]||s>o[3])continue;let c=Math.max(1e-4,(o[2]-o[0])*(o[3]-o[1])),l=(i==="symbol_body"?0:1e6)+c;(!n||l<n.score)&&(n={feature:a,score:l})}return n?.feature||null}clientToSource(e,r,s){let[n,a]=this.screenToWorld(r,s);return[(n-e.worldX)/e.widthMm*e.sourceWidthMm,(a-e.worldY)/e.heightMm*e.sourceHeightMm]}ensurePickTexture(){this.pickTexture&&this.pickTextureSize[0]===this.canvas.width&&this.pickTextureSize[1]===this.canvas.height||(this.pickTexture&&this.pickTexture.destroy(),this.pickTexture=this.device.createTexture({size:[this.canvas.width,this.canvas.height],format:"r32uint",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.COPY_SRC}),this.pickTextureSize=[this.canvas.width,this.canvas.height])}writePickVectors(e){let r=new ArrayBuffer(Pa*12),s=new DataView(r),n=0,a=[];for(let i of e){let o=this.vectorChunks.get(i.id);if(!o?.segments?.length&&!o?.fills?.length&&!o?.images?.length)continue;let c=this._pickSourcePointByPage?.get(i.id),l=c?[c[0]-2.5,c[1]-2.5,c[0]+2.5,c[1]+2.5]:[0,0,i.sourceWidthMm,i.sourceHeightMm],d=Mh(o.spatial,l);for(let u of d.images){if(!Ut(u.bounds,l))continue;let b=this.featuresById.get(u.featureId);!b||js(b)||a.push({page:i,image:u,feature:b,priority:Ls(b)-5})}for(let u of d.fills){if(!Ut(u.bounds,l))continue;let b=this.featuresById.get(u.featureId);!b||js(b)||a.push({page:i,fill:u,feature:b,priority:Ls(b)-2})}for(let u of d.segments){if(!Ut(u.bounds,l))continue;let b=this.featuresById.get(u.featureId);!b||js(b)||a.push({page:i,segment:u,feature:b,priority:Ls(b)})}}a.sort((i,o)=>i.priority-o.priority);for(let{page:i,segment:o,fill:c,image:l,feature:d}of a){if(n+6>Pa)break;if(l){let u=this.sourceToWorld(i,[l.xMm,l.yMm]),b=this.sourceToWorld(i,[l.xMm+l.widthMm,l.yMm]),g=this.sourceToWorld(i,[l.xMm,l.yMm+l.heightMm]),p=this.sourceToWorld(i,[l.xMm+l.widthMm,l.yMm+l.heightMm]);n=gc(s,n,u,b,g,l.featureId),n=gc(s,n,g,b,p,l.featureId)}else if(c){let u=c.worldPoints||c.points.map(b=>this.sourceToWorld(i,b));n=gc(s,n,u[0],u[1],u[2],c.featureId)}else{let u=Math.max(this.segmentWorldWidth(i,o,d,!1),this.scale*7);for(let b of this.visibleSegmentParts(i,o,d)){if(n+6>Pa)break;let g=b.worldA||this.sourceToWorld(i,b.a),p=b.worldB||this.sourceToWorld(i,b.b);n=IM(s,n,g,p,u,o.featureId)}}}return n?(this.device.queue.writeBuffer(this.pickVertexBuffer,0,r,0,n*12),n):0}async gpuPickFeature(e,r,s){if(this.pickPending)return null;let n=this.clientToSource(e,r,s);this._pickSourcePointByPage=new Map([[e.id,n]]);let a=this.writePickVectors([e]);if(this._pickSourcePointByPage=null,!a)return null;this.resize(),this.writeGlobals(),this.ensurePickTexture();let i=this.canvas.getBoundingClientRect(),o=Math.max(0,Math.min(this.canvas.width-1,Math.floor((r-i.left)*this.canvas.width/i.width))),c=Math.max(0,Math.min(this.canvas.height-1,Math.floor((s-i.top)*this.canvas.height/i.height))),l=this.device.createCommandEncoder(),d=l.beginRenderPass({colorAttachments:[{view:this.pickTexture.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}]});d.setPipeline(this.pickPipeline),d.setBindGroup(0,this.edgeBindGroup),d.setVertexBuffer(0,this.pickVertexBuffer),d.draw(a),d.end(),l.copyTextureToBuffer({texture:this.pickTexture,origin:{x:o,y:c}},{buffer:this.pickReadBuffer,bytesPerRow:256,rowsPerImage:1},{width:1,height:1,depthOrArrayLayers:1}),this.pickPending=!0,this.device.queue.submit([l.finish()]);try{await this.pickReadBuffer.mapAsync(GPUMapMode.READ);let u=new DataView(this.pickReadBuffer.getMappedRange()).getUint32(0,!0);return this.pickReadBuffer.unmap(),u&&this.featuresById.get(u)||null}finally{this.pickReadBuffer.mapState==="mapped"&&this.pickReadBuffer.unmap(),this.pickPending=!1}}hitResidentVectorFeature(e,r,s,n){if(!this.isNativeScene)return null;let a=this.vectorChunks.get(e.id);if(!a?.loaded)return null;let i=null;for(let o of a.segments){let c=this.featuresById.get(o.featureId),l=Math.max(n,(o.widthMm||0)*.5+n*.45);if(c)for(let d of this.visibleSegmentParts(e,o,c)){let u=TM([r,s],d.a,d.b);if(u>l)continue;let b=u-Ls(c)*.025+(Ds(c)?0:8);(!i||b<i.score)&&(i={feature:c,score:b})}}return i?.feature||null}segmentWorldWidth(e,r,s,n){let a=(r.widthMm||.15)/Math.max(1,e.sourceWidthMm)*e.widthMm;return Math.max(a,this.scale*MM(s,r.kind,n))}pan(e,r){let s=this.canvas.width/Math.max(1,this.canvas.clientWidth);this.center[0]-=e*this.scale*s,this.center[1]-=r*this.scale*s}zoom(e,r,s){let n=this.screenToWorld(r,s);this.scale=pe(this.scale*Math.exp(e*.0015),.015,16);let a=this.screenToWorld(r,s);this.center[0]+=n[0]-a[0],this.center[1]+=n[1]-a[1]}framePage(e){e&&(this.resize(),this.center=[e.worldX+e.widthMm/2,e.worldY+e.heightMm/2],this.scale=Math.max(e.widthMm/Math.max(1,this.canvas.width*.88),e.heightMm/Math.max(1,this.canvas.height*.84)))}frameWorld(){this.resize(),this.center=[(this.world.minX+this.world.maxX)/2,(this.world.minY+this.world.maxY)/2],this.scale=Math.max((this.world.maxX-this.world.minX)/Math.max(1,this.canvas.width*.9),(this.world.maxY-this.world.minY)/Math.max(1,this.canvas.height*.88),.05)}};function iM(t){return t.thumbnail?.path||t.svg}function oM(t){if(t.schema==="prism.schematic_vector_a0.features"){let e=new Map((t.features||[]).map(s=>[Number(s.id),s])),r={};for(let[s,n]of Object.entries(t.pages||{}))r[s]=n.map(a=>e.get(Number(a))).filter(Boolean);return r}return t.pages||{}}function cM(t){let e=[],r=[],s=[];for(let n of t){let a=Number(n.featureId||0);if(!a)continue;if(n.kind==="plotimage"&&n.image?.path){let y=n.xMm||0,v=n.yMm||0,x=n.widthMm||0,M=n.heightMm||0;s.push({featureId:a,kind:n.kind,xMm:y,yMm:v,widthMm:x,heightMm:M,bounds:[y,v,y+x,v+M],path:n.image.path});continue}let i=String(n.semanticRole||""),o=n.radiusMm||n.diameterMm/2||0,c=String(n.fill||"").toUpperCase()==="FILLED_SHAPE",l=n.widthMm||n.pen_widthMm||(i==="junction"?.08:.15),d=String(n.lineStyle||n.line_style||"DEFAULT").toUpperCase(),u=n.color||n.strokeColor||n.style?.color||"",b=n.fillColor||n.color||n.style?.color||"",g=(y,v)=>pM(e,{featureId:a,kind:n.kind,widthMm:l,lineStyle:d,color:u},y,v),p=n.x1Mm,f=n.y1Mm,m=n.x2Mm,h=n.y2Mm;if(n.trianglesMm?.length){for(let y of n.trianglesMm)Array.isArray(y)&&y.length===3&&r.push({featureId:a,kind:n.kind,color:b,points:y,bounds:Ah(y)});if(n.pointsMm?.length>=2){for(let y=1;y<n.pointsMm.length;y+=1)g(n.pointsMm[y-1],n.pointsMm[y]);kh(n)&&g(n.pointsMm[n.pointsMm.length-1],n.pointsMm[0])}}else if(n.pointsMm?.length>=2){c&&n.pointsMm.length>=3&&hM(r,a,n.kind,n.pointsMm,b);for(let y=1;y<n.pointsMm.length;y+=1)g(n.pointsMm[y-1],n.pointsMm[y]);kh(n)&&g(n.pointsMm[n.pointsMm.length-1],n.pointsMm[0])}else if(n.polylinesMm?.length){for(let y of n.polylinesMm)if(!(!Array.isArray(y)||y.length<2))for(let v=1;v<y.length;v+=1)g(y[v-1],y[v])}else if(Number.isFinite(p)&&Number.isFinite(f)&&Number.isFinite(m)&&Number.isFinite(h))n.kind==="rect"?(c&&uM(r,a,n.kind,[p,f,m,h],b),g([p,f],[m,f]),g([m,f],[m,h]),g([m,h],[p,h]),g([p,h],[p,f])):g([p,f],[m,h]);else if(Number.isFinite(n.cxMm)&&Number.isFinite(n.cyMm)){let y=n.radiusMm||n.diameterMm/2||.4;c&&fM(r,a,n.kind,[n.cxMm,n.cyMm],y,b),bM(e,{featureId:a,kind:n.kind,widthMm:l,lineStyle:d,color:u},[n.cxMm,n.cyMm],y)}else if(n.contoursMm?.length){for(let y of n.contoursMm)if(!(!Array.isArray(y)||y.length<2)){for(let v=1;v<y.length;v+=1)g(y[v-1],y[v]);g(y[y.length-1],y[0])}}else if(Number.isFinite(n.start_xMm)&&Number.isFinite(n.start_yMm)&&Number.isFinite(n.end_xMm)&&Number.isFinite(n.end_yMm))Number.isFinite(n.mid_xMm)&&Number.isFinite(n.mid_yMm)?(g([n.start_xMm,n.start_yMm],[n.mid_xMm,n.mid_yMm]),g([n.mid_xMm,n.mid_yMm],[n.end_xMm,n.end_yMm])):g([n.start_xMm,n.start_yMm],[n.end_xMm,n.end_yMm]);else if(Number.isFinite(n.start_xMm)&&Number.isFinite(n.start_yMm)&&Number.isFinite(n.mid_xMm)&&Number.isFinite(n.mid_yMm)&&Number.isFinite(n.end_xMm)&&Number.isFinite(n.end_yMm))g([n.start_xMm,n.start_yMm],[n.mid_xMm,n.mid_yMm]),g([n.mid_xMm,n.mid_yMm],[n.end_xMm,n.end_yMm]);else if(n.boundsMm&&n.kind!=="text"){let[y,v,x,M]=n.boundsMm;g([y,v],[x,v]),g([x,v],[x,M]),g([x,M],[y,M]),g([y,M],[y,v])}}return{segments:e,fills:r,images:s}}function lM(t,e){for(let r of e.segments||[])r.worldA=Wr(t,r.a),r.worldB=Wr(t,r.b);for(let r of e.fills||[])r.worldPoints=r.points.map(s=>Wr(t,s));for(let r of e.images||[])r.worldOrigin=Wr(t,[r.xMm,r.yMm]),r.worldSize=dM(t,r.widthMm,r.heightMm)}function Wr(t,e){return[t.worldX+e[0]/t.sourceWidthMm*t.widthMm,t.worldY+e[1]/t.sourceHeightMm*t.heightMm]}function dM(t,e,r){return[e/t.sourceWidthMm*t.widthMm,r/t.sourceHeightMm*t.heightMm]}function uM(t,e,r,s,n){let[a,i,o,c]=s;t.push({featureId:e,kind:r,color:n,points:[[a,i],[o,i],[a,c]],bounds:[a,i,o,c]},{featureId:e,kind:r,color:n,points:[[a,c],[o,i],[o,c]],bounds:[a,i,o,c]})}function fM(t,e,r,s,n,a){for(let o=0;o<36;o+=1){let c=o/36*Math.PI*2,l=(o+1)/36*Math.PI*2;t.push({featureId:e,kind:r,color:a,points:[s,[s[0]+Math.cos(c)*n,s[1]+Math.sin(c)*n],[s[0]+Math.cos(l)*n,s[1]+Math.sin(l)*n]],bounds:[s[0]-n,s[1]-n,s[0]+n,s[1]+n]})}}function hM(t,e,r,s,n){let a=s[0],i=Ah(s);for(let o=2;o<s.length;o+=1)t.push({featureId:e,kind:r,color:n,points:[a,s[o-1],s[o]],bounds:i})}function pM(t,e,r,s){let n=wh(r,s,e.widthMm||.15),a=e.lineStyle||"DEFAULT";if(!["DASH","DASHED","DOT","DOTTED","DASHDOT","DASH_DOT"].includes(a)){t.push({...e,a:r,b:s,bounds:n});return}let i=s[0]-r[0],o=s[1]-r[1],c=Math.hypot(i,o);if(c<1e-6)return;let l=i/c,d=o/c,u=Math.max(e.widthMm*4,.45),b=a.includes("DOT")?[u*.8,u*.75,u*3,u*.75]:[u*3,u*1.5],g=0,p=0;for(;g<c;){let f=Math.min(b[p%b.length],c-g);if(p%2===0){let m=[r[0]+l*g,r[1]+d*g],h=[r[0]+l*(g+f),r[1]+d*(g+f)];t.push({...e,a:m,b:h,bounds:wh(m,h,e.widthMm||.15)})}g+=f,p+=1}}function bM(t,e,r,s){for(let a=0;a<32;a+=1){let i=a/32*Math.PI*2,o=(a+1)/32*Math.PI*2;t.push({...e,a:[r[0]+Math.cos(i)*s,r[1]+Math.sin(i)*s],b:[r[0]+Math.cos(o)*s,r[1]+Math.sin(o)*s],bounds:[r[0]-s,r[1]-s,r[0]+s,r[1]+s]})}}function Ah(t,e=0){let r=1/0,s=1/0,n=-1/0,a=-1/0;for(let i of t||[])r=Math.min(r,i[0]),s=Math.min(s,i[1]),n=Math.max(n,i[0]),a=Math.max(a,i[1]);return Number.isFinite(r)?[r-e,s-e,n+e,a+e]:[0,0,0,0]}function wh(t,e,r=0){let s=Math.max(.05,r*.5);return[Math.min(t[0],e[0])-s,Math.min(t[1],e[1])-s,Math.max(t[0],e[0])+s,Math.max(t[1],e[1])+s]}function Ut(t,e){return!t||!e?!0:t[0]<=e[2]&&t[2]>=e[0]&&t[1]<=e[3]&&t[3]>=e[1]}function gM(t){let e={cellSize:nM,cells:new Map,segments:t.segments||[],fills:t.fills||[],images:t.images||[],queryId:0};for(let r of e.segments)pc(e,"segments",r);for(let r of e.fills)pc(e,"fills",r);for(let r of e.images)pc(e,"images",r);return e}function pc(t,e,r){let s=r.bounds;if(!s)return;let n=Math.floor(s[0]/t.cellSize),a=Math.floor(s[2]/t.cellSize),i=Math.floor(s[1]/t.cellSize),o=Math.floor(s[3]/t.cellSize);for(let c=i;c<=o;c+=1)for(let l=n;l<=a;l+=1){let d=`${l}:${c}`,u=t.cells.get(d);u||(u={segments:[],fills:[],images:[]},t.cells.set(d,u)),u[e].push(r)}}function Mh(t,e){if(!t)return{segments:[],fills:[],images:[]};t.queryId=(t.queryId||0)+1;let r=t.queryId,s={segments:[],fills:[],images:[]},n=Math.floor(e[0]/t.cellSize),a=Math.floor(e[2]/t.cellSize),i=Math.floor(e[1]/t.cellSize),o=Math.floor(e[3]/t.cellSize);for(let c=i;c<=o;c+=1)for(let l=n;l<=a;l+=1){let d=t.cells.get(`${l}:${c}`);d&&(bc(d.segments,s.segments,r,"segments"),bc(d.fills,s.fills,r,"fills"),bc(d.images,s.images,r,"images"))}return s}function bc(t,e,r,s){let n=`_${s}QueryId`;for(let a of t)a[n]!==r&&(a[n]=r,e.push(a))}function kh(t){let e=String(t.kind||"");if(String(t.fill||"").toUpperCase()==="FILLED_SHAPE"||t.closed===!0||["polygon","fill"].includes(e))return!0;let s=t.pointsMm||[];if(s.length>=3){let n=s[0],a=s[s.length-1];return Math.hypot(n[0]-a[0],n[1]-a[1])<1e-6}return!1}function Ds(t){return!!t?.netUid}function mM(t){let e=String(t?.kind||""),r=String(t?.semanticRole||"");return e==="pin"||e==="pin_body"||e==="label"||e==="global_label"||e==="hierarchical_label"||e==="netclass_flag"||e==="power_symbol"||e==="power_port"||r==="label"||r==="global_label"||r==="hierarchical_label"}function yM(t){let e=String(t?.kind||""),r=String(t?.semanticRole||"");return e==="global_label"||r==="global_label"?130:e==="hierarchical_label"||r==="hierarchical_label"?125:e==="label"||r==="label"?118:e==="pin"||e==="pin_body"?106:e==="power_symbol"||e==="power_port"||e==="netclass_flag"?98:50}function vM(t){if(t.length<=vh)return t;let e=t.slice(0,vh);return e.sort((r,s)=>r.source[1]-s.source[1]||r.source[0]-s.source[0]),e}function xM(t,e,r={}){if(!t||!e?.length)return null;let s=r.featureId||r.stableKey||r.sourceId?e.find(l=>r.featureId&&Number(l.featureId||0)===Number(r.featureId)||r.stableKey&&l.stableKey===r.stableKey||r.sourceId&&l.sourceId===r.sourceId):null;if(s)return{...s,kind:"selected-net-occurrence",priority:200};let n=e.filter(l=>l.priority>=118).slice(0,16),a=n.length?n:e.slice(0,16),i=0,o=0;for(let l of a)i+=l.world[0],o+=l.world[1];let c=[i/a.length,o/a.length];return{pageId:t.id,featureId:a[0]?.featureId||0,kind:"page-net-occurrence",source:[0,0],world:c,bounds:[c[0],c[1],c[0],c[1]],priority:1}}function Sh(t,e,r){if(!t||t.length<2)return[];let s=t.map(i=>({...i})).sort((i,o)=>i.world[1]-o.world[1]||i.world[0]-o.world[0]),n=[],a=s.shift();for(;s.length;){let i=0,o=1/0;for(let l=0;l<s.length;l+=1){let d=s[l],u=Math.hypot(d.world[0]-a.world[0],d.world[1]-a.world[1]);u<o&&(o=u,i=l)}let c=s.splice(i,1)[0];n.push({type:e,pageId:r||a.pageId||c.pageId||"",a:a.world,b:c.world,sourceFeatureIds:[a.featureId,c.featureId].filter(Boolean)}),a=c}return n}function Eh(t,e=0){return[Math.min(t.a[0],t.b[0])-e,Math.min(t.a[1],t.b[1])-e,Math.max(t.a[0],t.b[0])+e,Math.max(t.a[1],t.b[1])+e]}function Ls(t){let e=String(t?.kind||""),s=String(t?.semanticRole||"")||e;return s==="pin_number"||s==="pin_name"?120:s==="pin_body"||e==="pin"?110:s==="symbol_reference"||s==="symbol_value"?92:e==="junction"||e==="no_connect"?88:e==="wire"||e==="bus"||e==="bus_entry"?78:s==="symbol_body"||e==="symbol_body"?45:e==="symbol_instance"||e==="symbol_overplot"?30:e==="text"||String(s).includes("text")?24:10}function js(t){let e=String(t?.kind||""),r=String(t?.semanticRole||"");if(e==="page"||e==="sheet_header")return!0;if(e==="graphic_rect"&&r==="graphic_rect"&&!t?.netUid&&!t?.componentUid){let s=t.boundsMm||[];return s[2]-s[0]>150&&s[3]-s[1]>120}return!1}function wM(t){if(!t||typeof t!="string")return null;let r=t.trim().match(/^#([0-9a-f]{6})([0-9a-f]{2})?$/i);if(!r)return null;let s=r[1],n=r[2]??"ff";return[parseInt(s.slice(0,2),16)/255,parseInt(s.slice(2,4),16)/255,parseInt(s.slice(4,6),16)/255,parseInt(n,16)/255]}function mc(t,e,r=""){let s=wM(r||t?.color||"");return t?.kind==="dnp_marker"?s||[.86,.04,.05,.85]:t?.dnp&&["symbol_reference","symbol_value","symbol_text"].includes(String(t?.kind||""))?[.5,.52,.54,.56]:s||(t?.dnp?[.5,.52,.54,.56]:Ds(t)?[.12,.56,.2,.96]:t?.kind==="pin_name"?[0,.28,.31,.96]:t?.kind==="pin_number"?[.45,.17,.16,.96]:t?.kind==="pin_body"?[.28,.18,.18,.88]:t?.kind==="symbol_body"||t?.kind==="symbol_instance"?[.42,.18,.18,.72]:t?.kind==="symbol_reference"||t?.kind==="symbol_value"?[.05,.13,.16,.94]:t?.kind==="text"||String(e||"").startsWith("text")?[.05,.13,.16,.94]:[.16,.17,.19,.7])}function Th(t,e,r=""){let s=mc(t,e,r);return[s[0]*.72,s[1]*.72,s[2]*.72,Math.min(s[3],.38)]}function MM(t,e,r){return r?5.5:t?.kind==="dnp_marker"?3:["pin_name","pin_number"].includes(String(t?.kind||""))?1.5:t?.kind==="pin_body"?1.7:String(e||"").startsWith("text")?1.35:e==="bus"||t?.kind==="bus"?4.2:Ds(t)?2.6:t?.kind==="symbol_body"||t?.kind==="symbol_instance"||t?.kind==="sheet"?1.5:1.25}function La(t,e,r,s){return t[e++]=r[0],t[e++]=r[1],t[e++]=s[0],t[e++]=s[1],t[e++]=s[2],t[e++]=s[3],e}function kM(t,e,r,s,n,a){let i=Ih(r,s,n);if(!i)return e;for(let o of i)e=La(t,e,o,a);return e}function SM(t,e,r,s,n,a){return e=La(t,e,r,a),e=La(t,e,s,a),e=La(t,e,n,a),e}function qr(t,e,r,s,n){return t[e++]=r[0],t[e++]=r[1],t[e++]=s,t[e++]=n,e}function EM(t,e,r,s,n,a,i,o){let c=s[0]-r[0],l=s[1]-r[1],d=Math.hypot(c,l);if(d<1e-6||e+24>t.length)return e;let u=n*.5,b=c/d,p=-(l/d)*u,f=b*u,m=[r[0]+p,r[1]+f],h=[r[0]-p,r[1]-f],y=[s[0]+p,s[1]+f],v=[s[0]-p,s[1]-f],x=i+d/Math.max(o,1e-6);return e=qr(t,e,m,i,a),e=qr(t,e,h,i,a),e=qr(t,e,y,x,a),e=qr(t,e,y,x,a),e=qr(t,e,h,i,a),e=qr(t,e,v,x,a),e}function Ih(t,e,r){let s=e[0]-t[0],n=e[1]-t[1],a=Math.hypot(s,n);if(a<1e-6)return null;let i=r*.5,o=s/a*i,c=n/a*i,l=-n/a*i,d=s/a*i,u=[t[0]-o,t[1]-c],b=[e[0]+o,e[1]+c],g=[u[0]+l,u[1]+d],p=[u[0]-l,u[1]-d],f=[b[0]+l,b[1]+d],m=[b[0]-l,b[1]-d];return[g,p,f,f,p,m]}function TM(t,e,r){let s=r[0]-e[0],n=r[1]-e[1],a=s*s+n*n||1,i=pe(((t[0]-e[0])*s+(t[1]-e[1])*n)/a,0,1),o=e[0]+s*i,c=e[1]+n*i;return Math.hypot(t[0]-o,t[1]-c)}function AM(t,e){let[r,s,n,a]=e,[i,o]=t.a,[c,l]=t.b,d=1e-6,u=(b,g)=>({...t,a:b,b:g});if(Math.abs(o-l)<=d){let b=o;if(b<s-d||b>a+d)return[t];let g=Math.min(i,c),p=Math.max(i,c),f=Math.max(g,r),m=Math.min(p,n);if(m<=f+d)return[t];let h=[],y=i<=c;if(g<f-d){let v=y?[g,b]:[f,b],x=y?[f,b]:[g,b];h.push(u(v,x))}if(m<p-d){let v=y?[m,b]:[p,b],x=y?[p,b]:[m,b];h.push(u(v,x))}return h}if(Math.abs(i-c)<=d){let b=i;if(b<r-d||b>n+d)return[t];let g=Math.min(o,l),p=Math.max(o,l),f=Math.max(g,s),m=Math.min(p,a);if(m<=f+d)return[t];let h=[],y=o<=l;if(g<f-d){let v=y?[b,g]:[b,f],x=y?[b,f]:[b,g];h.push(u(v,x))}if(m<p-d){let v=y?[b,m]:[b,p],x=y?[b,p]:[b,m];h.push(u(v,x))}return h}return[t]}function ja(t,e,r,s){let n=e*12;t.setFloat32(n,r[0],!0),t.setFloat32(n+4,r[1],!0),t.setUint32(n+8,s,!0)}function IM(t,e,r,s,n,a){let i=Ih(r,s,n);if(!i)return e;for(let o of i)ja(t,e,o,a),e+=1;return e}function gc(t,e,r,s,n,a){return ja(t,e,r,a),ja(t,e+1,s,a),ja(t,e+2,n,a),e+3}function _M(t,e){let r=Array.isArray(t?.layerIds)?t.layerIds:[];if(r.length<2&&t?.startLayerId!=null&&t?.endLayerId!=null&&(r=[t.startLayerId,t.endLayerId]),r.length<2&&t?.layerMask!=null)try{let s=BigInt(String(t.layerMask));r=e.filter((n,a)=>(s&1n<<BigInt(a))!==0n).map(n=>n.id)}catch{r=[]}return r}function RM(t){let e=t?.objectFeatureId??t?.id;if(e!=null&&Number.isFinite(Number(e))&&Number(e)!==0)return`feature:${Number(e)}`;let r=String(t?.sourceUid||"");return r?`source:${r}`:""}function _h(t,e){let r=new Map(t.map((o,c)=>[Number(o.id),c])),s=new Map(t.map(o=>[Number(o.id),o])),n=new Map,a=new Set,i={thru:0,blind:0,buried:0};for(let o of e){let c=RM(o);if(c){if(a.has(c))continue;a.add(c)}let l=[...new Set(_M(o,t).map(Number))].filter(v=>r.has(v)).sort((v,x)=>r.get(v)-r.get(x));if(l.length<2)continue;let d=l[0],u=l[l.length-1],b=r.get(d),g=r.get(u),p=b===0,f=g===t.length-1,m=p&&f?"thru":p||f?"blind":"buried";i[m]+=1;let h=`${d}:${u}:${m}`,y=n.get(h);if(y){y.count+=1;continue}n.set(h,{startId:d,endId:u,startName:s.get(d)?.name||String(d),endName:s.get(u)?.name||String(u),startIndex:b,endIndex:g,type:m,count:1})}return{counts:i,spans:[...n.values()]}}var Us="http://www.w3.org/2000/svg";var BM=new Set(["script","foreignobject","iframe","object","embed"]),NM=new Set(["href","xlink:href"]),CM=1,OM=18,PM=8,Ga=class t{static create(e,r,s,n,a={}){return new t(e,r,s,n,a)}constructor(e,r,s,n,a){this.host=e,this.manifestUrl=r,this.manifest=s,this.featuresByPage=n||{},this.callbacks=a,this.activePage=null,this.activeSvgUrl="",this.container=null,this.svg=null,this.overlay=null,this.mountedPages=new Map,this.loadingPages=new Map,this.svgCache=new Map,this.serial=0,this.maxMountedWorldPages=CM,this.maxCachedSvgPages=OM,this.worldHandlersInstalled=!1,this.worldDrag=null,this.view={scale:1,tx:0,ty:0},this.drag=null,this.selected=null,this.highlightedNetUid="",this.index=Ch(),this.lastStats={mountedPages:0,domNodes:0,indexedFeatures:0,indexedNets:0,mountMs:0,coldMounts:0,warmMounts:0,highlightMs:0,selectionMs:0,cachedSvgPages:0,cachedSvgBytes:0,heapMb:null,fallbackReason:""}}get active(){return!!(this.container&&this.activePage)}get worldActive(){return this.mountedPages.size>0}stats(){return{...this.lastStats,activePage:this.activePage?.name||[...this.mountedPages.values()][0]?.page?.name||"-",mountedPages:this.active?1:this.mountedPages.size}}dispose(){this.unmountPage(),this.unmountWorldPages()}unmountPage(){this.container?.remove(),this.container=null,this.svg=null,this.overlay=null,this.activePage=null,this.activeSvgUrl="",this.index=Ch(),this.host.hidden=!0}unmountWorldPages(){for(let e of this.mountedPages.values())e.container.remove();this.mountedPages.clear(),this.loadingPages.clear(),this.active||(this.host.hidden=!0)}async preloadPages(e){let r=performance.now(),s=await Promise.allSettled((e||[]).slice(0,PM).map(n=>this.loadSvgTemplate(n)));this.lastStats.preloadedPages=s.filter(n=>n.status==="fulfilled"&&n.value).length,this.lastStats.preloadMs=performance.now()-r,this.updateCacheStats()}syncWorldPages(e,r,s={}){if(!r)return;this.installWorldHandlers(r);let n=(e||[]).slice(0,s.maxMountedPages||this.maxMountedWorldPages),a=new Set(n.map(i=>i.id));for(let[i,o]of this.mountedPages)a.has(i)||(o.container.remove(),this.mountedPages.delete(i));for(let i of n){let o=this.mountedPages.get(i.id);if(o)o.lastUsed=++this.serial,this.positionWorldEntry(o,r);else if(!this.loadingPages.has(i.id)){let c=this.mountWorldPage(i).then(l=>{l&&a.has(i.id)?this.positionWorldEntry(l,r):l?.container.remove()}).finally(()=>this.loadingPages.delete(i.id));this.loadingPages.set(i.id,c)}}this.pruneMountedWorldPages(a),this.host.hidden=n.length===0&&!this.active,this.setSelection(this.selected),this.setHighlightedNet(s.activeNetUid??this.highlightedNetUid),this.lastStats.mountedPages=this.mountedPages.size,this.updateCacheStats()}async mountWorldPage(e){let r=performance.now(),s=this.hasCachedSvg(e),n=await this.loadImportedSvg(e);if(!n)return null;let a=document.createElement("div");a.className="svg-dom-page svg-dom-world-page",a.dataset.pageId=e.id,a.append(n),this.host.append(a);let i=Bh(n),o=Nh(n),c=Rh(n,e,this.featuresByPage[e.id]||[]),l={page:e,container:a,svg:n,overlay:i,selectionOverlay:o,index:c,mountMs:performance.now()-r,lastUsed:++this.serial,warm:s};return this.mountedPages.set(e.id,l),this.lastStats={...this.lastStats,mountedPages:this.mountedPages.size,domNodes:[...this.mountedPages.values()].reduce((d,u)=>d+u.svg.querySelectorAll("*").length,0),indexedFeatures:[...this.mountedPages.values()].reduce((d,u)=>d+u.index.featureToElements.size,0),indexedNets:new Set([...this.mountedPages.values()].flatMap(d=>[...d.index.netToElements.keys()])).size,mountMs:l.mountMs,coldMounts:this.lastStats.coldMounts+(l.warm?0:1),warmMounts:this.lastStats.warmMounts+(l.warm?1:0),fallbackReason:""},this.updateCacheStats(),l}async loadImportedSvg(e){let r=await this.loadSvgTemplate(e);return r?r.cloneNode(!0):null}async loadSvgTemplate(e){let r=this.svgUrlForPage(e),s=this.svgCache.get(r);if(s?.template)return s.lastUsed=++this.serial,s.template;if(s?.promise)return s.promise;let n=performance.now(),a=(async()=>{let i=await fetch(r,{cache:"default"});if(!i.ok)return this.lastStats.fallbackReason=`Failed to load SVG page ${e.id}: ${i.status}`,this.callbacks.onFallback?.(this.lastStats.fallbackReason),null;let o=await i.text(),l=new DOMParser().parseFromString(o,"image/svg+xml"),d=l.documentElement;if(!d||d.localName.toLowerCase()!=="svg"||l.querySelector("parsererror"))return this.lastStats.fallbackReason=`Invalid SVG for page ${e.id}`,this.callbacks.onFallback?.(this.lastStats.fallbackReason),null;FM(l,r,e.id);let u=document.importNode(d,!0);u.classList.add("svg-dom-page-svg"),GM(u);let b=this.svgCache.get(r)||{};return Object.assign(b,{template:u,promise:null,pageId:e.id,byteLength:o.length*2,loadMs:performance.now()-n,lastUsed:++this.serial}),this.svgCache.set(r,b),this.pruneSvgCache(),this.updateCacheStats(),u})();return this.svgCache.set(r,{promise:a,pageId:e.id,byteLength:0,loadMs:0,lastUsed:++this.serial}),a}svgUrlForPage(e){return new URL(e.svg||e.thumbnail?.path,this.manifestUrl).toString()}positionWorldEntry(e,r){let{page:s,container:n}=e,[a,i]=r.worldToScreen(s.worldX,s.worldY),[o,c]=r.worldToScreen(s.worldX+s.widthMm,s.worldY+s.heightMm),l=Math.max(1,o-a),d=Math.max(1,c-i);n.style.transform=`translate3d(${a}px, ${i}px, 0)`,n.style.width=`${l}px`,n.style.height=`${d}px`}installWorldHandlers(e){if(this.worldHandlersInstalled)return;this.worldHandlersInstalled=!0;let r=this.host;r.oncontextmenu=s=>s.preventDefault(),r.onpointerdown=s=>{let n=s.button===0&&!s.shiftKey&&!!s.target.closest?.("text"),i=s.target.closest?.("[data-feature-key]")?null:this.featureAtEvent(s);this.worldDrag={pointerId:s.pointerId,startX:s.clientX,startY:s.clientY,lastX:s.clientX,lastY:s.clientY,button:s.button,moved:!1,pan:!n&&(s.button===0||s.button===1||s.shiftKey),allowTextSelection:n},n||r.setPointerCapture(s.pointerId)},r.onpointermove=s=>{if(!this.worldDrag||this.worldDrag.pointerId!==s.pointerId)return;let n=s.clientX-this.worldDrag.lastX,a=s.clientY-this.worldDrag.lastY;this.worldDrag.lastX=s.clientX,this.worldDrag.lastY=s.clientY,Math.hypot(s.clientX-this.worldDrag.startX,s.clientY-this.worldDrag.startY)>3&&(this.worldDrag.moved=!0),this.worldDrag.pan&&e.pan(n,a)},r.onpointerup=s=>{if(!this.worldDrag||this.worldDrag.pointerId!==s.pointerId)return;let n=this.worldDrag;if(this.worldDrag=null,n.allowTextSelection||r.releasePointerCapture(s.pointerId),n.button!==0||n.moved)return;let a=s.target.closest?.("[data-feature-key]");if(a)this.selectElement(a,s);else{let i=this.featureAtEvent(s);i?this.selectFeature(i.entry,i.feature,s):this.callbacks.onBlank?.()}},r.ondblclick=s=>{let n=s.target.closest?.("[data-feature-key]"),a=n?null:this.featureAtEvent(s),i=a?.entry||this.entryForPoint(s.clientX,s.clientY),o=n?this.selectionFromElement(n):a?this.selectionFromFeature(a.entry,a.feature):this.selected;Oh(o)?this.callbacks.onOpenPage?.(o):o?.netUid?this.callbacks.onHighlightNet?.(o.netUid,o):!a&&i?.page&&this.callbacks.onOpenPage?.({kind:"page",pageId:i.page.id,page:i.page})},r.onwheel=s=>{s.preventDefault(),Math.abs(s.deltaX)>Math.abs(s.deltaY)*.65?e.pan(-s.deltaX,-s.deltaY):e.zoom(s.deltaY,s.clientX,s.clientY)}}async focusPage(e,r={}){if(!e)return!1;if(this.activePage?.id===e.id&&this.active)return r.frame!==!1&&this.fitPage(),!0;let s=performance.now(),n=await this.loadImportedSvg(e);if(!n)return!1;let a=document.createElement("div");return a.className="svg-dom-page",a.append(n),this.host.replaceChildren(a),this.host.hidden=!1,this.container=a,this.svg=n,this.activePage=e,this.activeSvgUrl=new URL(e.svg||e.thumbnail?.path,this.manifestUrl).toString(),this.overlay=Bh(n),this.selectionOverlay=Nh(n),this.index=Rh(n,e,this.featuresByPage[e.id]||[]),this.installPageHandlers(),this.fitPage(),this.setSelection(this.selected),this.setHighlightedNet(this.highlightedNetUid),this.lastStats={...this.lastStats,mountedPages:1,domNodes:n.querySelectorAll("*").length,indexedFeatures:this.index.featureToElements.size,indexedNets:this.index.netToElements.size,mountMs:performance.now()-s,fallbackReason:""},this.updateCacheStats(),!0}installPageHandlers(){let e=this.host;e.oncontextmenu=r=>r.preventDefault(),e.onpointerdown=r=>{if(!this.active)return;let s=r.button===0&&!r.shiftKey&&!!r.target.closest?.("text"),n=r.target.closest?.("[data-feature-key]"),a=n?null:this.featureAtEvent(r);this.drag={pointerId:r.pointerId,startX:r.clientX,startY:r.clientY,lastX:r.clientX,lastY:r.clientY,button:r.button,moved:!1,pan:!s&&(r.button===0||r.button===1||r.shiftKey),featureElement:n,allowTextSelection:s},s||e.setPointerCapture(r.pointerId)},e.onpointermove=r=>{if(!this.drag||this.drag.pointerId!==r.pointerId)return;let s=r.clientX-this.drag.lastX,n=r.clientY-this.drag.lastY;this.drag.lastX=r.clientX,this.drag.lastY=r.clientY,Math.hypot(r.clientX-this.drag.startX,r.clientY-this.drag.startY)>3&&(this.drag.moved=!0),this.drag.pan&&(this.view.tx+=s,this.view.ty+=n,this.applyTransform())},e.onpointerup=r=>{if(!this.drag||this.drag.pointerId!==r.pointerId)return;let s=this.drag;if(this.drag=null,s.allowTextSelection||e.releasePointerCapture(r.pointerId),s.button!==0||s.moved)return;let n=r.target.closest?.("[data-feature-key]");if(n)this.selectElement(n,r);else{let a=this.featureAtEvent(r);a?this.selectFeature(a.entry,a.feature,r):this.callbacks.onBlank?.()}},e.ondblclick=r=>{let s=r.target.closest?.("[data-feature-key]"),n=s?null:this.featureAtEvent(r),a=s?this.selectionFromElement(s):n?this.selectionFromFeature(n.entry,n.feature):this.selected;Oh(a)?this.callbacks.onOpenPage?.(a):a?.netUid?this.callbacks.onHighlightNet?.(a.netUid,a):!n&&this.activePage&&this.callbacks.onOpenPage?.({kind:"page",pageId:this.activePage.id,page:this.activePage})},e.onwheel=r=>{if(r.preventDefault(),!this.active)return;if(Math.abs(r.deltaX)>Math.abs(r.deltaY)*.65){this.view.tx-=r.deltaX,this.view.ty-=r.deltaY,this.applyTransform();return}let s=this.host.getBoundingClientRect(),n=r.clientX-s.left,a=r.clientY-s.top,i=this.screenToSvg(n,a),o=Math.exp(-r.deltaY*.0016);this.view.scale=Ua(this.view.scale*o,.02,80),this.view.tx=n-i[0]*this.view.scale,this.view.ty=a-i[1]*this.view.scale,this.applyTransform()}}selectElement(e,r){let s=performance.now(),n=this.selectionFromElement(e);if(this.setSelection(n),r){let a=this.host.getBoundingClientRect();n.anchor={x:r.clientX-a.left,y:r.clientY-a.top}}this.callbacks.onSelect?.(n),this.lastStats.selectionMs=performance.now()-s}selectFeature(e,r,s){let n=performance.now(),a=this.selectionFromFeature(e,r);if(this.setSelection(a),s){let i=this.host.getBoundingClientRect();a.anchor={x:s.clientX-i.left,y:s.clientY-i.top}}this.callbacks.onSelect?.(a),this.lastStats.selectionMs=performance.now()-n}selectionFromElement(e){let r=e.dataset.featureKey||"",s=this.entryForElement(e),n=s.index.featureByKey.get(r)||{};return this.selectionFromFeature(s,n,e)}selectionFromFeature(e,r,s=null){let n=r?.stableKey||s?.dataset?.featureKey||"",a=e?.page||this.activePage,i=r?.kind||s?.dataset?.role||s?.dataset?.primitive||"feature",o=r?.netUid||s?.dataset?.netUid||"",c=r?.netName||s?.dataset?.netName||"";return i==="sheet"?{kind:"sheet",featureKey:n,sheetInstancePath:r?.sheetInstancePath||a?.sheetInstancePath||"",sourceId:r?.sourceId||s?.dataset?.sourceId||s?.dataset?.objectId||s?.dataset?.uuid||"",sheetName:r?.sheet_name||r?.sheetName||s?.dataset?.sheetName||r?.objectId||"",sheetFile:r?.sheet_file||r?.sheetFile||s?.dataset?.sheetFile||"",feature:r}:i==="pin"||i==="pin_body"||i==="pin_name"||i==="pin_number"||s?.dataset?.pin?{kind:"pin",featureKey:n,sheetInstancePath:r?.sheetInstancePath||a?.sheetInstancePath||"",sourceId:r?.sourceId||s?.dataset?.sourceId||s?.dataset?.objectId||s?.dataset?.uuid||"",symbolUuid:r?.symbolUuid||s?.dataset?.symbolUuid||"",reference:r?.reference||s?.dataset?.designator||s?.dataset?.component||s?.dataset?.ref||"",pinNumber:r?.pinNumber||s?.dataset?.pin||"",pinName:r?.pinName||"",netUid:o,netName:c,feature:r}:i==="symbol_body"||i==="symbol_instance"||i==="component"||s?.dataset?.ref?{kind:"component",featureKey:n,sheetInstancePath:r?.sheetInstancePath||a?.sheetInstancePath||"",sourceId:r?.sourceId||s?.dataset?.sourceId||s?.dataset?.objectId||s?.dataset?.uuid||"",symbolUuid:r?.symbolUuid||s?.dataset?.symbolUuid||"",reference:r?.reference||s?.dataset?.designator||s?.dataset?.component||s?.dataset?.ref||"",netUid:o,netName:c,feature:r}:{kind:o?"feature":i,featureKey:n,sheetInstancePath:r?.sheetInstancePath||a?.sheetInstancePath||"",sourceId:r?.sourceId||s?.dataset?.sourceId||s?.dataset?.objectId||s?.dataset?.uuid||"",role:i,netUid:o,netName:c,feature:r}}setSelection(e){this.selected=e||null;for(let s of this.host.querySelectorAll(".prism-svg-selected"))s.classList.remove("prism-svg-selected");for(let s of this.host.querySelectorAll("[data-prism-overlay='selection']"))s.replaceChildren();let r=e?.featureKey||"";if(r){for(let s of this.entries()){for(let n of s.index.featureToElements.get(r)||[])n.classList.add("prism-svg-selected");this.drawSelectionOverlay(s,e)}for(let s of this.index.featureToElements.get(r)||[])s.classList.add("prism-svg-selected");this.drawSelectionOverlay({page:this.activePage,index:this.index,selectionOverlay:this.selectionOverlay},e)}}setHighlightedNet(e){this.highlightedNetUid=e||"";let r=performance.now();for(let s of this.entries())this.updateEntryHighlight(s);if(!this.svg||!this.overlay){this.lastStats.highlightMs=performance.now()-r;return}this.updateEntryHighlight({svg:this.svg,overlay:this.overlay,index:this.index,page:this.activePage}),this.lastStats.highlightMs=performance.now()-r}updateEntryHighlight(e){if(!e?.svg||!e?.overlay||(e.overlay.replaceChildren(),!this.highlightedNetUid))return;let r=za(e.svg,e.page),s=document.createElementNS(Us,"rect");s.setAttribute("x",String(r[0])),s.setAttribute("y",String(r[1])),s.setAttribute("width",String(r[2])),s.setAttribute("height",String(r[3])),s.setAttribute("class","prism-svg-net-dimmer"),e.overlay.append(s);let a=(e.index.netToElements.get(this.highlightedNetUid)||[]).slice(0,2200);for(let i of a){let o=KM(i);e.overlay.append(o)}}entries(){return[...this.mountedPages.values()]}entryForElement(e){let s=e.closest?.(".svg-dom-page")?.dataset.pageId||"";return this.mountedPages.get(s)||{page:this.activePage,index:this.index,svg:this.svg,overlay:this.overlay,selectionOverlay:this.selectionOverlay}}featureAtEvent(e){let r=this.entryForPoint(e.clientX,e.clientY);if(!r)return null;let s=this.clientToSvg(r,e.clientX,e.clientY);if(!s)return null;let n=Math.max(.18,5*HM(r)),i=r.index.features.filter(o=>(o?.domBoundsMm||o?.boundsMm)&&Lh(o)).filter(o=>s[0]>=(o.domBoundsMm||o.boundsMm)[0]-n&&s[0]<=(o.domBoundsMm||o.boundsMm)[2]+n&&s[1]>=(o.domBoundsMm||o.boundsMm)[1]-n&&s[1]<=(o.domBoundsMm||o.boundsMm)[3]+n).map(o=>({feature:o,priority:WM(o),area:Math.max(1e-4,((o.domBoundsMm||o.boundsMm)[2]-(o.domBoundsMm||o.boundsMm)[0])*((o.domBoundsMm||o.boundsMm)[3]-(o.domBoundsMm||o.boundsMm)[1]))})).sort((o,c)=>c.priority-o.priority||o.area-c.area)[0]?.feature;return i?{entry:r,feature:i,point:s}:null}entryForPoint(e,r){for(let s of[...this.entries()].reverse()){let n=s.container.getBoundingClientRect();if(e>=n.left&&e<=n.right&&r>=n.top&&r<=n.bottom)return s}if(this.container){let s=this.container.getBoundingClientRect();if(e>=s.left&&e<=s.right&&r>=s.top&&r<=s.bottom)return{page:this.activePage,container:this.container,svg:this.svg,index:this.index,selectionOverlay:this.selectionOverlay}}return null}clientToSvg(e,r,s){if(!e?.container||!e?.svg||!e?.page)return null;let n=e.container.getBoundingClientRect();if(!n.width||!n.height)return null;let a=za(e.svg,e.page);return[a[0]+(r-n.left)/n.width*a[2],a[1]+(s-n.top)/n.height*a[3]]}drawSelectionOverlay(e,r){if(!e?.selectionOverlay||!r?.featureKey)return;let s=e.index.featureByKey.get(r.featureKey),n=s?.domBoundsMm||s?.boundsMm;if(!n)return;let[a,i,o,c]=n,l=document.createElementNS(Us,"rect");l.setAttribute("x",String(a)),l.setAttribute("y",String(i)),l.setAttribute("width",String(Math.max(.001,o-a))),l.setAttribute("height",String(Math.max(.001,c-i))),l.setAttribute("rx","0.65"),l.setAttribute("ry","0.65"),l.setAttribute("class","prism-svg-selection-box"),e.selectionOverlay.append(l)}fitPage(){if(!this.svg||!this.activePage)return;let e=za(this.svg,this.activePage),r=e[2]||this.activePage.sourceWidthMm||this.activePage.widthMm||1,s=e[3]||this.activePage.sourceHeightMm||this.activePage.heightMm||1,n=this.host.getBoundingClientRect(),a=Math.min(n.width/r,n.height/s)*.92;this.view.scale=Ua(a,.02,80),this.view.tx=(n.width-r*this.view.scale)/2-e[0]*this.view.scale,this.view.ty=(n.height-s*this.view.scale)/2-e[1]*this.view.scale,this.applyTransform()}frameSelection(e=this.selected){if(!e?.featureKey||!this.active){this.fitPage();return}let r=this.index.featureToElements.get(e.featureKey)||[],s=Fh(r);if(!s)return;let n=this.host.getBoundingClientRect(),a=Math.max(1,s[2]-s[0]),i=Math.max(1,s[3]-s[1]),o=Math.min(n.width/a,n.height/i)*.36;this.view.scale=Ua(o,.04,80),this.view.tx=n.width/2-(s[0]+s[2])/2*this.view.scale,this.view.ty=n.height/2-(s[1]+s[3])/2*this.view.scale,this.applyTransform()}pan(e,r){this.active&&(this.view.tx+=e,this.view.ty+=r,this.applyTransform())}zoom(e,r,s){if(!this.active)return;let n=this.host.getBoundingClientRect(),a=(r??n.left+n.width/2)-n.left,i=(s??n.top+n.height/2)-n.top,o=this.screenToSvg(a,i),c=Math.exp(-e*.0016);this.view.scale=Ua(this.view.scale*c,.02,80),this.view.tx=a-o[0]*this.view.scale,this.view.ty=i-o[1]*this.view.scale,this.applyTransform()}screenToSvg(e,r){return[(e-this.view.tx)/Math.max(1e-6,this.view.scale),(r-this.view.ty)/Math.max(1e-6,this.view.scale)]}applyTransform(){this.container&&(this.container.style.transform=`translate3d(${this.view.tx}px, ${this.view.ty}px, 0) scale(${this.view.scale})`)}hasCachedSvg(e){return!!this.svgCache.get(this.svgUrlForPage(e))?.template}pruneMountedWorldPages(e=new Set){if(this.mountedPages.size<=this.maxMountedWorldPages)return;let r=[...this.mountedPages.entries()].filter(([s])=>!e.has(s)).sort((s,n)=>(s[1].lastUsed||0)-(n[1].lastUsed||0));for(let[s,n]of r){if(this.mountedPages.size<=this.maxMountedWorldPages)break;n.container.remove(),this.mountedPages.delete(s)}}pruneSvgCache(){let e=[...this.svgCache.entries()].filter(([,n])=>n?.template);if(e.length<=this.maxCachedSvgPages)return;let r=new Set([...this.mountedPages.values()].map(n=>this.svgUrlForPage(n.page)));this.activePage&&r.add(this.svgUrlForPage(this.activePage));let s=e.filter(([n])=>!r.has(n)).sort((n,a)=>(n[1].lastUsed||0)-(a[1].lastUsed||0));for(let[n]of s){if([...this.svgCache.values()].filter(a=>a?.template).length<=this.maxCachedSvgPages)break;this.svgCache.delete(n)}}updateCacheStats(){let e=[...this.svgCache.values()].filter(s=>s?.template);this.lastStats.cachedSvgPages=e.length,this.lastStats.cachedSvgBytes=e.reduce((s,n)=>s+(n.byteLength||0),0);let r=performance?.memory;this.lastStats.heapMb=r?.usedJSHeapSize?r.usedJSHeapSize/1048576:null}};function FM(t,e,r){for(let a of[...t.querySelectorAll("*")]){if(BM.has(a.localName.toLowerCase())){a.remove();continue}for(let i of[...a.attributes]){let o=i.name,c=o.toLowerCase(),l=i.value||"";if(c.startsWith("on")){a.removeAttribute(o);continue}if((c==="href"||c==="xlink:href"||c==="src")&&jh(l)){if((c==="href"||c==="xlink:href")&&a.localName.toLowerCase()==="image"&&$M(l))continue;a.removeAttribute(o);continue}c==="style"&&a.setAttribute(o,JM(l))}}let s=`prism-${yc(r)}-`,n=new Map;for(let a of t.querySelectorAll("[id]")){let i=a.getAttribute("id"),o=`${s}${yc(i)}`;n.set(i,o),a.setAttribute("id",o)}for(let a of t.querySelectorAll("*"))for(let i of[...a.attributes]){let o=i.name.toLowerCase(),c=i.value||"";NM.has(o)&&(c.startsWith("#")&&n.has(c.slice(1))?c=`#${n.get(c.slice(1))}`:YM(c)&&(c=new URL(c,e).toString())),c=QM(c,n),a.setAttribute(i.name,c)}}function Rh(t,e,r){let s=new Map,n=new Map,a=new Map,i=[];for(let d of r){let u=DM(d,e);i.push(u),n.set(u.stableKey,u),a.set(Number(u.id||0),u);for(let b of UM(u))s.has(b)||s.set(b,[]),s.get(b).push(u)}let o=new Map,c=new Map,l=new Map;for(let d of i)l.set(d.stableKey,d);for(let d of t.querySelectorAll("[data-uuid], [data-element-key], [data-primitive], [data-ref], [data-pin], [data-object-id], [data-designator], [data-component]")){let u=LM(d,s,e);if(u&&!Lh(u)||!u&&!XM(d))continue;let b=zM(d,e),g=u?.stableKey||b,p=u?.netUid||"",f=u?.netName||"";d.classList.add("prism-feature"),d.dataset.featureKey=g,d.dataset.sourceId=u?.sourceId||d.dataset.uuid||d.dataset.elementKey||"",d.dataset.role=u?.kind||d.dataset.primitive||d.dataset.ref||"feature",u?.id&&(d.dataset.featureId=String(u.id)),p&&(d.dataset.netUid=p),f&&(d.dataset.netName=f),d.id||(d.id=`prism-feature-${yc(g)}`),Ph(o,g,d),l.set(g,u||{id:0,stableKey:g,kind:d.dataset.role,sourceId:d.dataset.sourceId,sheetInstancePath:e.sheetInstancePath||""}),p&&Ph(c,p,d)}for(let[d,u]of o){let b=l.get(d),g=Fh(u);b&&g&&(b.domBoundsMm=VM(b.boundsMm,g))}return{featureToElements:o,netToElements:c,featureByKey:l,byId:a,bySource:s,features:i}}function LM(t,e,r){let n=[t.dataset.uuid,t.dataset.elementKey,t.dataset.sourceId,t.dataset.objectId,t.dataset.componentUid,t.dataset.componentUuid,t.dataset.ref&&`${t.dataset.ref}:${t.dataset.pin||""}`].filter(Boolean).flatMap(i=>e.get(i)||[]);if(!n.length)return null;let a=String(t.dataset.primitive||t.dataset.ref||t.dataset.pin||"").toLowerCase();return n.map(i=>({feature:i,score:jM(i,a,r)})).sort((i,o)=>o.score-i.score)[0].feature}function jM(t,e,r){let s=0,n=String(t.kind||"").toLowerCase();return t.sheetInstancePath===r.sheetInstancePath&&(s+=20),t.netUid&&(s+=4),e&&n.includes(e)&&(s+=8),e==="symbol"&&n==="symbol_body"&&(s+=12),(e==="label"||e==="port")&&(n.includes("label")||n.includes("port"))&&(s+=12),e==="sheet"&&n==="sheet"&&(s+=12),n!=="record"&&(s+=2),n.includes("pin")&&(s+=2),s}function DM(t,e){let r=t.sourceId||t.sourceUid||t.uuid||t.objectId||t.stableKey||"";return{...t,id:Number(t.id||0),sourceId:r,stableKey:t.stableKey||`${e.sheetInstancePath||e.id}|${r}|0|${t.kind||"feature"}|0`,sheetInstancePath:t.sheetInstancePath||e.sheetInstancePath||""}}function UM(t){let e=new Set([t.sourceId,t.sourceUid,t.uuid,t.objectId,t.stableKey].filter(Boolean).map(String));return t.reference&&t.pinNumber&&e.add(`${t.reference}:${t.pinNumber}`),t.componentDesignator&&e.add(t.componentDesignator),t.reference&&e.add(t.reference),[...e]}function zM(t,e){let r=t.dataset.uuid||t.dataset.elementKey||t.dataset.objectId||t.dataset.ref||t.id||"svg",s=t.dataset.primitive||t.dataset.role||t.localName||"feature";return`${e.sheetInstancePath||e.id}|${r}|0|${s}|0`}function GM(t){let e=document.createElementNS(Us,"style");e.textContent=`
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
  `,t.prepend(e)}function Bh(t){let e=document.createElementNS(Us,"g");return e.setAttribute("class","prism-svg-net-overlay"),e.setAttribute("data-prism-overlay","net-highlight"),t.append(e),e}function Nh(t){let e=document.createElementNS(Us,"g");return e.setAttribute("class","prism-svg-selection-overlay"),e.setAttribute("data-prism-overlay","selection"),e.style.pointerEvents="none",t.append(e),e}function KM(t){let e=t.cloneNode(!0);e.removeAttribute("id"),e.removeAttribute("data-feature-key"),e.removeAttribute("data-net-uid"),e.removeAttribute("data-net-name"),e.classList.add("prism-svg-net-overlay-clone");for(let r of[e,...Array.from(e.querySelectorAll?.("*")||[])])r instanceof SVGElement&&(r.removeAttribute("filter"),r.style.pointerEvents="none",r.style.stroke="#18ef52",r.style.fill="none",r.style.opacity="0.98",r.style.vectorEffect="non-scaling-stroke");return e}function Fh(t){let e=null;for(let r of t)if(r.getBBox)try{let s=r.getBBox(),n=[s.x,s.y,s.x+s.width,s.y+s.height];e=e?[Math.min(e[0],n[0]),Math.min(e[1],n[1]),Math.max(e[2],n[2]),Math.max(e[3],n[3])]:n}catch{}return e}function VM(t,e){return t?e?[Math.min(t[0],e[0]),Math.min(t[1],e[1]),Math.max(t[2],e[2]),Math.max(t[3],e[3])]:t:e}function za(t,e){let r=t.getAttribute("viewBox");if(r){let s=r.trim().split(/[\s,]+/).map(Number);if(s.length===4&&s.every(Number.isFinite))return s}return[0,0,e.sourceWidthMm||e.widthMm||1,e.sourceHeightMm||e.heightMm||1]}function Ch(){return{featureToElements:new Map,netToElements:new Map,featureByKey:new Map,byId:new Map,bySource:new Map,features:[]}}function HM(t){let e=t?.container?.getBoundingClientRect?.();if(!t?.svg||!t?.page||!e?.width||!e?.height)return .1;let r=za(t.svg,t.page);return Math.max(r[2]/e.width,r[3]/e.height)}function qM(t){let e=String(t?.kind||"").toLowerCase(),r=String(t?.semanticRole||"").toLowerCase(),s=`${t?.sourceId||""} ${t?.objectId||""} ${t?.text||""}`.toLowerCase();return e.includes("page")||r.includes("page")||e.includes("background")||r.includes("background")||s.includes("background")||s.includes("sheet_header")||s.includes("sheet header")||s.includes("drawing-sheet")}function WM(t){let e=String(t?.kind||t?.semanticRole||"").toLowerCase();return e.includes("pin")?90:e.includes("label")||e.includes("port")?78:e.includes("wire")||e.includes("bus")||e.includes("junction")?70:e.includes("symbol")||e.includes("component")?54:e.includes("image")?30:20}function Lh(t){if(!t||qM(t))return!1;let e=String(t.kind||t.semanticRole||"").toLowerCase();return["pin","label","port","wire","bus","junction","no_connect","symbol","component","sheet","image","text"].some(r=>e.includes(r))}function XM(t){let e=`${t?.dataset?.primitive||""} ${t?.dataset?.ref||""} ${t?.dataset?.role||""} ${t?.dataset?.objectId||""} ${t?.dataset?.text||""}`.toLowerCase();return!e||e.includes("background")||e.includes("sheet_header")||e.includes("sheet header")||e.includes("drawing-sheet")?!1:["pin","label","port","wire","bus","junction","no_connect","symbol","component","sheet","image","text"].some(r=>e.includes(r))}function Oh(t){return String(t?.kind||t?.feature?.kind||"").toLowerCase()==="sheet"}function Ph(t,e,r){t.has(e)||t.set(e,[]),t.get(e).push(r)}function jh(t){let e=String(t||"").trim().toLowerCase();return!e||e.startsWith("#")?!1:e.startsWith("javascript:")||e.startsWith("data:")||e.startsWith("http://")||e.startsWith("https://")}function $M(t){return/^data:image\/(?:png|jpe?g|gif|webp);base64,[a-z0-9+/=\s]+$/i.test(String(t||"").trim())}function YM(t){let e=String(t||"").trim();return e&&!e.startsWith("#")&&!/^[a-z][a-z0-9+.-]*:/i.test(e)}function JM(t){return String(t||"").replace(/url\(([^)]+)\)/gi,(e,r)=>{let s=r.trim().replace(/^['"]|['"]$/g,"");return jh(s)?"none":e})}function QM(t,e){let r=String(t||"");return r=r.replace(/url\(#([^)]+)\)/g,(s,n)=>e.has(n)?`url(#${e.get(n)})`:s),r=r.replace(/^#(.+)$/,(s,n)=>e.has(n)?`#${e.get(n)}`:s),r}function yc(t){return String(t||"").trim().replace(/[^a-zA-Z0-9_-]+/g,"-").replace(/^-+|-+$/g,"").slice(0,96)||"item"}function Ua(t,e,r){return Math.max(e,Math.min(r,t))}function Uh(t,e,r=0){return[t/1e3,-e/1e3,r]}function ZM({rotation:t=0,mirror:e=!1,tilt:r=0}){let s=e?[-1,0,0]:[1,0,0],n=[0,1,0],a=e?[0,0,-1]:[0,0,1],i=Math.cos(t),o=Math.sin(t),c=s.map((p,f)=>i*p+o*n[f]),l=n.map((p,f)=>-o*s[f]+i*p),d=Math.cos(r),u=Math.sin(r),b=a.map((p,f)=>d*p-u*l[f]),g=l.map((p,f)=>u*a[f]+d*p);return{right:c,up:g,back:b}}function xc(t,e,r,s,n=0){let{up:a,back:i}=ZM(t),o=Uh(t.center[0],t.center[1],n),c=s*3,l=o.map((b,g)=>b+i[g]*c),d=1/(t.zoom*1e3),u=zr(e*d,r*d,-s*40,s*40);return yt(u,Ur(l,o,a))}function ek(t,e,r,s){let[n,a,i]=s,o=t[0]*n+t[4]*a+t[8]*i+t[12],c=t[1]*n+t[5]*a+t[9]*i+t[13],l=t[3]*n+t[7]*a+t[11]*i+t[15];return l>0?[(o/l+1)/2*e,(1-c/l)/2*r]:null}function zs(t){let e=t[0]*1e3,r=t[3]*1e3,s=-t[4]*1e3,n=-t[1]*1e3;return{box:{x:e,y:s,w:r-e,h:n-s},bottom:t[2]+t[5]<0}}function wc(t,e){return t?e?t[2]:t[5]:0}function zh(t,e,r,s,n){let a=Vt(t),i=xc(e,r,s,a,e.focusZ??0);return ek(i,r,s,Uh(n[0],n[1],e.focusZ??0))}var tk=([t,e,r,s])=>({x:Math.min(t,r),y:Math.min(e,s),w:Math.abs(r-t),h:Math.abs(s-e)}),vc=t=>[t.x+t.w/2,t.y+t.h/2],Dh=new WeakMap;function rk(t,e){let r=Dh.get(t);if(r)return r;let s=new Map,n=new Map;for(let c of t.features.values()){if(c.sourceUid&&s.set(String(c.sourceUid),c),c.kind!=="pad")continue;let l=/^(.*):pad:\d+:(.+)$/.exec(String(c.sourceUid||""));if(!l)continue;let d=`${l[1]}\0${l[2]}`;n.has(d)||n.set(d,[]),n.get(d).push(c)}let a=new Map;for(let c of e?.physical_objects||[])c.kind==="footprint_body"&&c.designator&&c.bbox_mm?.length===4&&a.set(c.designator,c);let i=new Map((e?.physical_objects||[]).map(c=>[c.uid,c])),o={bySource:s,padsByFootprintPin:n,bodies:a,objects:i};return Dh.set(t,o),o}function Gh({scene:t,topology:e},r,s){let n=String(r),a=t.componentFeatures.get(n);if(!a)return null;let i=rk(t,e),o=t.features.get(Number(a.featureId)),c=i.bodies.get(n),l=o?.bounds?zs(o.bounds).box:c?tk(c.bbox_mm.map(Number)):null,d=o?.bounds?zs(o.bounds).bottom:String(c?.layer||"").startsWith("B."),u=null;if(s!=null&&s!==""){let g=(e?.terminals||[]).find(f=>f.designator===n&&String(f.pin)===String(s)),p=g?.pcb_pad_id?i.objects.get(g.pcb_pad_id):null;if(u=p?.source_ids?.[0]&&i.bySource.get(String(p.source_ids[0]))||null,!u){let f=i.padsByFootprintPin.get(`${a.footprint}\0${s}`)||[],m=l?vc(l):null,h=1/0;for(let y of f){let v=vc(zs(y.bounds).box),x=m?Math.hypot(v[0]-m[0],v[1]-m[1]):0;x<h&&([h,u]=[x,y])}}}let b=u?.bounds?zs(u.bounds).box:null;return!l&&b&&(l=b,d=zs(u.bounds).bottom),l?{reference:n,pin:u?String(s):null,focus:l,anchor:vc(b||l),anchorBox:b,bottom:d,surfaceZ:wc(t.runtimeBounds,d)}:null}var Ka=class{#e=new Map;constructor(e=3e3){this.ttlMs=e}get size(){return this.#e.size}record(e,r,s){this.#e.set(e,{matrix:r,at:s})}release(e){this.#e.delete(e)}clear(){this.#e.clear()}active(e){let r=[];for(let[s,n]of this.#e)e-n.at>this.ttlMs?this.#e.delete(s):r.push(n.matrix);return r}};var Wa=1.5*1024*1024*1024;function Mc(t){let e=Number(t);return Number.isFinite(e)&&e>0?e:Wa}function Kh(t,e){if(e.netName||e.netUid){let r=e.netUid&&t.find(s=>s.uid===e.netUid)||e.netName&&Er(t,e.netName);return r?{kind:"net",id:Number(r.id)}:{kind:"unresolved"}}return e.netId?{kind:"net",id:Number(e.netId)}:e.featureId?{kind:"feature",id:Number(e.featureId)}:e.reference?{kind:"component",reference:String(e.reference)}:{kind:"board"}}function Vh(t,e){if(!t||!e||t.occurrence!=null)return!1;let r=s=>String(s??"");return t.reference||e.reference?r(t.reference)===r(e.reference)&&r(t.pin)===r(e.pin):t.featureId&&e.featureId?Number(t.featureId)===Number(e.featureId):t.netName&&e.netName?r(t.netName)===r(e.netName):t.netCode&&e.netCode?Number(t.netCode)===Number(e.netCode):!1}function Hh(t,e){if(e.kind==="net")t.selectNet(e.id,!0);else if(e.kind==="feature")t.selectFeature(e.id,!0);else if(e.kind==="component")t.selectComponent(e.reference,!0);else return!1;return!0}function qh(t,e){return e&&!t?"enter":!e&&t?"leave":null}function sk(t){return(Array.isArray(t)?t:[]).map((e,r)=>{let s=fo(e?.color??Es[r%Es.length]);return{key:String(e?.key??r),mark:s,color:`#${(s&16777215).toString(16).padStart(6,"0")}`,members:(Array.isArray(e?.members)?e.members:[]).filter(n=>n&&typeof n.occurrence=="string"&&typeof n.net=="string")}})}function kc(){return{selection:null,gpuBudget:null,navigationSensitivity:null}}var nk=Object.freeze(["setSelection","resize","getViewState","setLayerVisible","applyLayerPreset","setShowBoard","setShowComponents","setShowPlaceholders","setRealisticColors","setBoardLayerVisible","setSeparation","setNavigationSensitivity","showNetLayers","setNetIsolation","setStatsOverlay","getStats","setLodOverride","setGpuBudget","pickAt","projectComponent","projectPoint"]),Va=class{#e=null;constructor(e=kc()){this.shared=e}get attachedPort(){return this.#e}get port(){let e=this.#e;return e?.isCurrent?.()===!1?null:e}attach(e){if(!e)throw new TypeError("A mode controller attaches to a mounted scene port");this.detach(),this.#e=e,this.replay(e)}detach(){let e=this.#e;this.#e=null,this.release(),e?.dispose?.()}replay(){}release(){}setSelection(e){this.shared.selection=e||null;let r=this.port;r?.takeEcho?.(this.shared.selection)||r&&r.quietly(()=>this.applySelection(r,this.shared.selection))}setGpuBudget(e){this.shared.gpuBudget=e,this.port?.setGpuBudget(Mc(e))}resize(){this.port?.resize()}getViewState(){return this.port?.getViewState()??null}setLayerVisible(e,r,s=null){this.port?.setLayerVisible(e,r,s)}applyLayerPreset(e,r=null){this.port?.applyLayerPreset(e,r)}setShowBoard(e){this.port?.setShowBoard(e)}setShowComponents(e){this.port?.setShowComponents(e)}setShowPlaceholders(e){this.port?.setShowPlaceholders(e)}setRealisticColors(e){this.port?.setRealisticColors(e)}setBoardLayerVisible(e,r,s){this.port?.setBoardLayerVisible(e,r,s)}setSeparation(e,r=null){this.port?.setSeparation(e,r)}setNavigationSensitivity(e){this.shared.navigationSensitivity=e,this.port?.setNavigationSensitivity(e)}showNetLayers(){this.port?.showNetLayers()}setNetIsolation(e){this.port?.setNetIsolation(e)}setStatsOverlay(e){this.port?.setStatsOverlay(e)}getStats(){return this.port?.stats()??null}setLodOverride(e){this.port?.setLodOverride(e)}pickAt(e,r){return Promise.resolve(this.port?.pickAt(e,r)??null)}projectComponent(e,r){return this.port?.projectComponent(e,r)??null}projectPoint(e,r){return this.port?.projectPoint(e,r)??null}},ak=Object.freeze(["setHighlightedNets","setHiddenComponents","getComponentReferences","setViewMode","renderInset","insetReady","insetSurfaceZ","releaseInset","insetTarget","projectInset","onSceneChange","insetStats","insetSettings","gpuIdle","loadAnalyticPack","setAnalyticOverlay","setAnalyticVectors","setAnalyticStyle","analyticColormaps","setAnalyticRelief","setClickSelect","analyticProbe","analyticAt","analyticStats","unloadAnalyticPack","loadMeshPack","meshPacks","setMeshPack","setMeshStyle","setMeshSelection","meshElement","meshElementAt","meshWorst","frameMeshElement","meshMarkers","meshStats","unloadMeshPack","cameraState","setCameraState"]),Ha=class extends Va{#e=[];#s=null;#n="pcb";#o=new Set;#c=null;#t=null;#l=!0;#a=null;#i=new Map;#r={shown:null,style:null,selection:null};attach(e,{workspace:r="pcb"}={}){this.#n=r,super.attach(e)}replay(e){this.#c=e.onSceneChange?.(()=>this.#u())??null,this.#u(),e.setWorkspace(this.#n),this.#s&&e.setHiddenComponents(this.#s),this.shared.gpuBudget!=null&&e.setGpuBudget(Mc(this.shared.gpuBudget)),this.shared.navigationSensitivity!=null&&e.setNavigationSensitivity(this.shared.navigationSensitivity),this.shared.selection&&e.quietly(()=>this.applySelection(e,this.shared.selection)),this.#e.length&&this.#d(e,this.#e),this.#t&&this.#f(e,this.#t),this.#i.size&&this.#h(e),this.#l||e.setClickSelect(!1)}async#f(e,r){await e.loadAnalyticPack(r.bytes,r.options),r.overlay&&e.setAnalyticOverlay(r.overlay),this.#a&&e.setAnalyticRelief(this.#a),r.style&&e.setAnalyticStyle(r.style),r.vectors&&e.setAnalyticVectors(r.vectors)}async#h(e){for(let[r,s]of this.#i)await e.loadMeshPack(s,{key:r});this.port===e&&(this.#r.style&&e.setMeshStyle(this.#r.style),this.#r.shown!=null&&e.setMeshPack(this.#r.shown),this.#r.selection!=null&&e.setMeshSelection(this.#r.selection))}release(){this.#c?.(),this.#c=null}applySelection(e,r){r?.occurrence!=null&&e.selectOccurrence(r.occurrence),r?Hh(e,Kh(e.nets(),r)):e.clearSelection()}setWorkspace(e){this.#n=e,this.port?.setWorkspace(e)}setHighlightedNets(e){this.#e=Array.isArray(e)?[...e]:[];let r=this.port;r&&this.#d(r,this.#e)}#d(e,r){let s=Ad(e.nets(),r),n=e.anyEmphasis();e.setHighlightedNetIds(s);let a=e.anyEmphasis(),i=qh(n,a);i==="enter"?e.showNetProbe():i==="leave"&&e.restoreVisibility(),e.isolating()&&a&&e.isolateLitNets()}setHiddenComponents(e){this.#s=Array.isArray(e)?[...e]:[],this.port?.setHiddenComponents(this.#s)}getComponentReferences(){return this.port?.getComponentReferences()??[]}setViewMode(e){this.port?.setViewMode(e)}renderInset(e,r,s){return!!this.port?.renderInset(e,r,s)}insetReady(){return!!this.port?.insetReady()}insetSurfaceZ(e){let r=this.port;return r?wc(r.insetBoard().scene.runtimeBounds,!!e):0}releaseInset(e){this.port?.releaseInset(String(e))}insetTarget(e,r){let s=this.port;return s?Gh(s.insetBoard(),e,r):null}projectInset(e,r,s,n){let a=this.port;return a?zh(a.insetBoard().scene.runtimeBounds,e,r,s,n):null}onSceneChange(e){return this.#o.add(e),()=>this.#o.delete(e)}#u(){for(let e of this.#o)e()}insetStats(){return this.port?.insetStats()??null}insetSettings(e){return this.port?.insetSettings(e)??null}gpuIdle(){return this.port?.gpuIdle()??Promise.resolve()}async loadAnalyticPack(e,r={}){let s=e instanceof Uint8Array?e:new Uint8Array(e);return this.#t={bytes:s,options:r,overlay:null,vectors:null,style:this.#t?.style??null},this.port?this.port.loadAnalyticPack(s,r):null}setAnalyticOverlay(e){return this.#t&&(this.#t.overlay=e),this.port?.setAnalyticOverlay(e)??null}setAnalyticVectors(e){return this.#t&&(this.#t.vectors=e),this.port?.setAnalyticVectors(e)??null}setAnalyticStyle(e){return this.#t&&(this.#t.style={...this.#t.style||{},...e}),this.port?.setAnalyticStyle(e)??null}analyticColormaps(){return this.port?.analyticColormaps()??null}setAnalyticRelief(e){return this.#a=e||null,this.port?.setAnalyticRelief(this.#a)??null}setClickSelect(e){this.#l=e!==!1,this.port?.setClickSelect(this.#l)}analyticProbe(e,r){return this.port?.analyticProbe(e,r)??null}analyticAt(e,r){return this.port?.analyticAt(e,r)??Promise.resolve(null)}analyticStats(){return this.port?.analyticStats()??null}unloadAnalyticPack(){this.#t=null,this.port?.unloadAnalyticPack()}cameraState(){return this.port?.cameraState()??null}setCameraState(e){return!!this.port?.setCameraState(e)}async loadMeshPack(e,r={}){let s=e instanceof Uint8Array?e.slice():new Uint8Array(e),n=this.port;if(!n){let i=String(r.key??`mesh ${this.#i.size+1}`);return this.#i.set(i,s),null}let a=await n.loadMeshPack(s,r);return a&&this.#i.set(a.key,s),a}meshPacks(){return this.port?.meshPacks()??[]}setMeshPack(e){return this.#r.shown=e??null,this.#r.selection=null,this.port?.setMeshPack(this.#r.shown)??null}setMeshStyle(e){return this.#r.style={...this.#r.style||{},...e||{}},this.port?.setMeshStyle(e)??null}setMeshSelection(e){this.#r.selection=Number.isInteger(e)?e:null,this.port?.setMeshSelection(this.#r.selection)}meshElement(e){return this.port?.meshElement(e)??null}meshElementAt(e,r){return this.port?.meshElementAt(e,r)??null}meshWorst(e){return this.port?.meshWorst(e)??[]}frameMeshElement(e,r){let s=!!this.port?.frameMeshElement(e,r);return s&&(this.#r.selection=Number(e)),s}meshMarkers(){return this.port?.meshMarkers()??[]}meshStats(){return this.port?.meshStats()??null}unloadMeshPack(e){this.#i.delete(String(e)),this.#r.shown===String(e)&&(this.#r.shown=null),this.port?.unloadMeshPack(e)}},ik=Object.freeze(["setSystemScene","setNetEmphasis","frameNetEmphasis","frameAll","frameBoard","frameParts","setMoveMode","setMoveSpace","previewPose","cancelMove","getMoveState","setAssemblyExplode","setMoveSnap","pickSurfaceAt","setRouteMode","setRouteOptions","clearHarnessPreview","setLabelsVisible","setHelpVisible","isHelpVisible","viewAxis"]),qa=class extends Va{#e=null;#s=null;#n=null;#o=!1;#c=!1;#t=null;#l=0;#a={...fr};attach(e,{moveAllowed:r=!1}={}){this.#o=!!r,super.attach(e)}replay(e){this.shared.gpuBudget!=null&&e.setGpuBudget(Mc(this.shared.gpuBudget)),this.shared.navigationSensitivity!=null&&e.setNavigationSensitivity(this.shared.navigationSensitivity),this.#e&&e.setSystemScene(this.#e),this.#s&&this.#i(e,this.#s),e.setMoveAllowed(this.#o),e.setRouteMode(this.#c),this.#t&&e.setRouteOptions?.({...this.#t}),e.setAssemblyExplode(this.#l),e.setMoveSnap({...this.#a}),this.#n!=null&&e.setLabelsVisible(this.#n)}applySelection(e,r){if(!r){e.clearSelection();return}if(e.focusPlacement(r.occurrence)!=="board")return;let s=Kh(e.nets(),r);s.kind==="board"?e.selectBoardContext():Hh(e,s)}setSystemScene(e){this.#e=e||null,e&&this.port?.setSystemScene(e)}setNetEmphasis(e){this.#s=Array.isArray(e)?e:[];let r=this.port;return r?this.#i(r,this.#s):[]}#i(e,r){let s=e.anyEmphasis(),n=e.setEmphasisSets(sk(r));if(!n)return[];let a=e.anyEmphasis(),i=qh(s,a);return i==="enter"?e.showNetProbe():i==="leave"&&(e.isolating()&&e.setNetIsolation(!1),e.restoreVisibility()),e.isolating()&&a&&e.isolateLitNets(),n}frameNetEmphasis(e=null,r=null){return this.port?.frameNetEmphasis(e,r)??!1}frameAll(){this.port?.frameAll()}frameBoard(e){return this.port?.frameBoard(e)??!1}frameParts(e){return this.port?.frameParts(e)??!1}setMoveAllowed(e){this.#o=!!e,this.port?.setMoveAllowed(this.#o)}setMoveMode(e,r){this.port?.setMoveMode(e,r)}setMoveSpace(e){this.port?.setMoveSpace(e)}setRouteMode(e){this.#c=!!e,this.port?.setRouteMode(this.#c)}setRouteOptions(e={}){let r=Number(e?.surfaceOffsetMm),s=Number(e?.snapThresholdMm),n=this.#t??{surfaceOffsetMm:2.5,snapToTrunk:!0,snapThresholdMm:8,pathwaySketch:!1,activeBundle:null};this.#t={surfaceOffsetMm:Number.isFinite(r)&&r>=0?r:n.surfaceOffsetMm,snapToTrunk:e?.snapToTrunk!==void 0?!!e.snapToTrunk:n.snapToTrunk,snapThresholdMm:Number.isFinite(s)&&s>0?s:n.snapThresholdMm,pathwaySketch:!!e?.pathwaySketch,activeBundle:e?.activeBundle??null},this.port?.setRouteOptions?.({...this.#t})}clearHarnessPreview(){this.port?.clearHarnessPreview()}previewPose(e){this.port?.previewPose(e)}cancelMove(){this.port?.cancelMove()}getMoveState(){return this.port?.getMoveState()??null}setAssemblyExplode(e){this.#l=Math.max(0,Math.min(1,Number(e)||0)),this.port?.setAssemblyExplode(this.#l)}setMoveSnap(e){this.#a=na(e,this.#a),this.port?.setMoveSnap({...this.#a})}pickSurfaceAt(e,r,s){return this.port?.pickSurfaceAt(e,r,s)??null}setLabelsVisible(e){this.#n=!!e,this.port?.setLabelsVisible(this.#n)}setHelpVisible(e){this.port?.setHelpVisible(e)}isHelpVisible(){return!!this.port?.isHelpVisible()}viewAxis(e,r=!1){this.port?.viewAxis(e,r)}};function Wh(t){let e=(r,s)=>{for(let n of r)Object.defineProperty(t,n,{configurable:!0,writable:!0,value(...a){return s(this)[n](...a)}})};e(nk,r=>r.activeMode),e(ak,r=>r.modes.board),e(ik,r=>r.modes.system)}var Sc=Object.freeze({viridis:["#440154","#482878","#3e4989","#31688e","#26828e","#1f9e89","#35b779","#6ece58","#b5de2b","#fde725"],inferno:["#000004","#1b0c41","#4a0c6b","#781c6d","#a52c60","#cf4446","#ed6925","#fb9b06","#f7d13d","#fcffa4"],magma:["#000004","#180f3d","#440f76","#721f81","#9e2f7f","#cd4071","#f1605d","#fd9668","#feca8d","#fcfdbf"],plasma:["#0d0887","#46039f","#7201a8","#9c179e","#bd3786","#d8576b","#ed7953","#fb9f3a","#fdca26","#f0f921"],cividis:["#00224e","#123570","#3b496c","#575d6d","#707173","#8a8678","#a59c74","#c3b369","#e1cc55","#fee838"],turbo:["#30123b","#4662d7","#36aaf9","#1ae4b6","#72fe5e","#c8ef34","#faba39","#f66b19","#ca2a04","#7a0403"],coolwarm:["#3b4cc0","#6788ee","#9abbff","#c9d7f0","#edd1c2","#f7a889","#e26952","#b40426"],ember:["#e0e3ed","#ff9e1f","#db141a"],ice:["#f4f7fb","#9ecae1","#2171b5","#08306b"],white:["#fafaf5","#fafaf5"],greys:["#f7f7f7","#bdbdbd","#737373","#252525"]}),pt=256,Rr=Object.freeze({fieldColormap:"viridis",arrowColormap:"ember",arrowDensity:70,arrowWidth:.07,arrowMinLength:.3,arrowOutline:[.05,.05,.07,.85]});function Xh(t){let e=String(t).replace(/^#/,"");if(!/^[0-9a-fA-F]{6}$/.test(e))throw new TypeError(`colour ${t} is not #rrggbb`);return[0,2,4].map(r=>Number.parseInt(e.slice(r,r+2),16)/255)}function Gs(t){if(Array.isArray(t)){if(t.length<2)throw new TypeError("a colormap needs two or more stops");return t.forEach(Xh),[...t]}let e=Sc[t];if(!e)throw new TypeError(`unknown colormap ${t}`);return[...e]}function Xr(t,e=pt){let r=Gs(t).map(Xh),s=new Float32Array(e*4);for(let n=0;n<e;n++){let a=n/(e-1)*(r.length-1),i=Math.min(r.length-2,Math.floor(a)),o=a-i;for(let c=0;c<3;c++)s[n*4+c]=r[i][c]*(1-o)+r[i+1][c]*o;s[n*4+3]=1}return s}function Ec(t={},e=Rr){let r={...e,...t||{}};Gs(r.fieldColormap),Gs(r.arrowColormap);let s=(n,a)=>{if(!(Number(r[n])>0&&Number(r[n])<=a))throw new RangeError(`${n} must be in (0, ${a}]`);r[n]=Number(r[n])};if(s("arrowDensity",400),s("arrowWidth",.5),s("arrowMinLength",1),!Array.isArray(r.arrowOutline)||r.arrowOutline.length!==4)throw new TypeError("arrowOutline is [r, g, b, a]");return r}var $r=class{__destroy_into_raw(){let e=this.__wbg_ptr;return this.__wbg_ptr=0,$h.unregister(this),e}free(){let e=this.__destroy_into_raw();Y.__wbg_analyticpack_free(e,0)}barrelRecords(){let e=Y.analyticpack_barrelRecords(this.__wbg_ptr);return Xs.__wrap(e)}bindingJson(e){let r,s;try{let i=Y.analyticpack_bindingJson(this.__wbg_ptr,e);var n=i[0],a=i[1];if(i[3])throw n=0,a=0,Xa(i[2]);return r=n,s=a,Ys(n,a)}finally{Y.__wbindgen_free(r,s,1)}}headerJson(){let e,r;try{let a=Y.analyticpack_headerJson(this.__wbg_ptr);var s=a[0],n=a[1];if(a[3])throw s=0,n=0,Xa(a[2]);return e=s,r=n,Ys(s,n)}finally{Y.__wbindgen_free(e,r,1)}}lowerSlice(e,r){let s=uk(e,Y.__wbindgen_malloc,Y.__wbindgen_realloc),n=Js,a=Y.analyticpack_lowerSlice(this.__wbg_ptr,s,n,r);if(a[2])throw Xa(a[1]);return $s.__wrap(a[0])}constructor(e){let r=dk(e,Y.__wbindgen_malloc),s=Js,n=Y.analyticpack_new(r,s);if(n[2])throw Xa(n[1]);return this.__wbg_ptr=n[0],$h.register(this,this.__wbg_ptr,this),this}operationNetIndices(e){let r=Y.analyticpack_operationNetIndices(this.__wbg_ptr,e);var s=_t(r[0],r[1]).slice();return Y.__wbindgen_free(r[0],r[1]*4,4),s}};Symbol.dispose&&($r.prototype[Symbol.dispose]=$r.prototype.free);var Xs=class t{static __wrap(e){let r=Object.create(t.prototype);return r.__wbg_ptr=e,Yh.register(r,r.__wbg_ptr,r),r}__destroy_into_raw(){let e=this.__wbg_ptr;return this.__wbg_ptr=0,Yh.unregister(this),e}free(){let e=this.__destroy_into_raw();Y.__wbg_barrelrecords_free(e,0)}floats(){let e=Y.barrelrecords_floats(this.__wbg_ptr);var r=$a(e[0],e[1]).slice();return Y.__wbindgen_free(e[0],e[1]*4,4),r}skipped(){return Y.barrelrecords_skipped(this.__wbg_ptr)>>>0}words(){let e=Y.barrelrecords_words(this.__wbg_ptr);var r=_t(e[0],e[1]).slice();return Y.__wbindgen_free(e[0],e[1]*4,4),r}};Symbol.dispose&&(Xs.prototype[Symbol.dispose]=Xs.prototype.free);var $s=class t{static __wrap(e){let r=Object.create(t.prototype);return r.__wbg_ptr=e,Jh.register(r,r.__wbg_ptr,r),r}__destroy_into_raw(){let e=this.__wbg_ptr;return this.__wbg_ptr=0,Jh.unregister(this),e}free(){let e=this.__destroy_into_raw();Y.__wbg_loweredslicerecords_free(e,0)}batches(){let e=Y.loweredslicerecords_batches(this.__wbg_ptr);var r=_t(e[0],e[1]).slice();return Y.__wbindgen_free(e[0],e[1]*4,4),r}contourEdgeOperations(){let e=Y.loweredslicerecords_contourEdgeOperations(this.__wbg_ptr);var r=_t(e[0],e[1]).slice();return Y.__wbindgen_free(e[0],e[1]*4,4),r}contourEdges(){let e=Y.loweredslicerecords_contourEdges(this.__wbg_ptr);var r=$a(e[0],e[1]).slice();return Y.__wbindgen_free(e[0],e[1]*4,4),r}covers(){let e=Y.loweredslicerecords_covers(this.__wbg_ptr);var r=_t(e[0],e[1]).slice();return Y.__wbindgen_free(e[0],e[1]*4,4),r}cutIndices(){let e=Y.loweredslicerecords_cutIndices(this.__wbg_ptr);var r=_t(e[0],e[1]).slice();return Y.__wbindgen_free(e[0],e[1]*4,4),r}edgeCuts(){let e=Y.loweredslicerecords_edgeCuts(this.__wbg_ptr);var r=_t(e[0],e[1]).slice();return Y.__wbindgen_free(e[0],e[1]*4,4),r}fanVertices(){let e=Y.loweredslicerecords_fanVertices(this.__wbg_ptr);var r=$a(e[0],e[1]).slice();return Y.__wbindgen_free(e[0],e[1]*4,4),r}outlineEdges(){let e=Y.loweredslicerecords_outlineEdges(this.__wbg_ptr);var r=$a(e[0],e[1]).slice();return Y.__wbindgen_free(e[0],e[1]*4,4),r}outlineShapes(){let e=Y.loweredslicerecords_outlineShapes(this.__wbg_ptr);var r=_t(e[0],e[1]).slice();return Y.__wbindgen_free(e[0],e[1]*4,4),r}shapeCuts(){let e=Y.loweredslicerecords_shapeCuts(this.__wbg_ptr);var r=_t(e[0],e[1]).slice();return Y.__wbindgen_free(e[0],e[1]*4,4),r}shapes(){let e=Y.loweredslicerecords_shapes(this.__wbg_ptr);var r=_t(e[0],e[1]).slice();return Y.__wbindgen_free(e[0],e[1]*4,4),r}statsJson(){let e,r;try{let s=Y.loweredslicerecords_statsJson(this.__wbg_ptr);return e=s[0],r=s[1],Ys(s[0],s[1])}finally{Y.__wbindgen_free(e,r,1)}}subtractShapes(){return Y.loweredslicerecords_subtractShapes(this.__wbg_ptr)>>>0}};Symbol.dispose&&($s.prototype[Symbol.dispose]=$s.prototype.free);function ok(){return{__proto__:null,"./prism_kicad_analytic_bg.js":{__proto__:null,__wbg___wbindgen_throw_bb96b2010945f0bc:function(e,r){throw new Error(Ys(e,r))},__wbindgen_cast_0000000000000001:function(e,r){return Ys(e,r)},__wbindgen_init_externref_table:function(){let e=Y.__wbindgen_externrefs,r=e.grow(4);e.set(0,void 0),e.set(r+0,void 0),e.set(r+1,null),e.set(r+2,!0),e.set(r+3,!1)}}}}var $h=typeof FinalizationRegistry>"u"?{register:()=>{},unregister:()=>{}}:new FinalizationRegistry(t=>Y.__wbg_analyticpack_free(t,1)),Yh=typeof FinalizationRegistry>"u"?{register:()=>{},unregister:()=>{}}:new FinalizationRegistry(t=>Y.__wbg_barrelrecords_free(t,1)),Jh=typeof FinalizationRegistry>"u"?{register:()=>{},unregister:()=>{}}:new FinalizationRegistry(t=>Y.__wbg_loweredslicerecords_free(t,1));function $a(t,e){return t=t>>>0,ck().subarray(t/4,t/4+e)}function _t(t,e){return t=t>>>0,lk().subarray(t/4,t/4+e)}var Ks=null;function ck(){return(Ks===null||Ks.byteLength===0)&&(Ks=new Float32Array(Y.memory.buffer)),Ks}function Ys(t,e){return hk(t>>>0,e)}var Vs=null;function lk(){return(Vs===null||Vs.byteLength===0)&&(Vs=new Uint32Array(Y.memory.buffer)),Vs}var Hs=null;function qs(){return(Hs===null||Hs.byteLength===0)&&(Hs=new Uint8Array(Y.memory.buffer)),Hs}function dk(t,e){let r=e(t.length*1,1)>>>0;return qs().set(t,r/1),Js=t.length,r}function uk(t,e,r){if(r===void 0){let o=Ws.encode(t),c=e(o.length,1)>>>0;return qs().subarray(c,c+o.length).set(o),Js=o.length,c}let s=t.length,n=e(s,1)>>>0,a=qs(),i=0;for(;i<s;i++){let o=t.charCodeAt(i);if(o>127)break;a[n+i]=o}if(i!==s){i!==0&&(t=t.slice(i)),n=r(n,s,s=i+t.length*3,1)>>>0;let o=qs().subarray(n+i,n+s),c=Ws.encodeInto(t,o);i+=c.written,n=r(n,s,i,1)>>>0}return Js=i,n}function Xa(t){let e=Y.__wbindgen_externrefs.get(t);return Y.__externref_table_dealloc(t),e}var Ya=new TextDecoder("utf-8",{ignoreBOM:!0,fatal:!0});Ya.decode();var fk=2146435072,Tc=0;function hk(t,e){return Tc+=e,Tc>=fk&&(Ya=new TextDecoder("utf-8",{ignoreBOM:!0,fatal:!0}),Ya.decode(),Tc=e),Ya.decode(qs().subarray(t,t+e))}var Ws=new TextEncoder;"encodeInto"in Ws||(Ws.encodeInto=function(t,e){let r=Ws.encode(t);return e.set(r),{read:t.length,written:r.length}});var Js=0,pk,bk,Y;function gk(t,e){return bk=t,Y=t.exports,pk=e,Ks=null,Vs=null,Hs=null,Y.__wbindgen_start(),Y}async function mk(t,e){if(typeof Response=="function"&&t instanceof Response){if(!t.ok)throw new Error(`failed to fetch Wasm: ${t.status} ${t.statusText} fetching '${t.url}'`);if(typeof WebAssembly.instantiateStreaming=="function")try{return await WebAssembly.instantiateStreaming(t,e)}catch(n){if(r(t.type)&&t.headers.get("Content-Type")!=="application/wasm")console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n",n);else throw n}let s=await t.arrayBuffer();return await WebAssembly.instantiate(s,e)}else{let s=await WebAssembly.instantiate(t,e);return s instanceof WebAssembly.Instance?{instance:s,module:t}:s}function r(s){switch(s){case"basic":case"cors":case"default":return!0}return!1}}async function Qh(t){if(Y!==void 0)return Y;t!==void 0&&(Object.getPrototypeOf(t)===Object.prototype?{module_or_path:t}=t:console.warn("using deprecated parameters for the initialization function; pass a single object instead")),t===void 0&&(t=new URL("prism_kicad_analytic_bg.wasm",import.meta.url));let e=ok();(typeof t=="string"||typeof Request=="function"&&t instanceof Request||typeof URL=="function"&&t instanceof URL)&&(t=fetch(t));let{instance:r,module:s}=await mk(await t,e);return gk(r,s)}var Zh={schema:"prism.vendored_wasm.a0",purpose:"Reads materialization packs (kicad_monkey.materialization.a1 and a0) in the browser and lowers their slices for the analytic renderer.",source:{repository:"this repository",crate:"prism-kicad-wasm",native_src_rs_tree:"d8f684e585bc47d497a1be2034e52cb86ae3c61f",license:"MIT"},build:{target:"wasm32-unknown-unknown",profile:"release",features:["materialization"],wasm_bindgen:"0.2.127",rustc:"rustc 1.98.0 (88d9e12ae 2026-08-18)",command:"node scripts/build-analytic-wasm.mjs"},files:{"prism_kicad_analytic.js":"c93b31ad6ad5e7bc4ef2b0e658e1f514c81a9124dfc6a42db5ea1c5fa96d5fd9","prism_kicad_analytic_bg.wasm":"ff0e82c8f0083a32dd47bd265aff6d4a3f0ce0972f8080d9144cc9fd1e410934"}};var ep="prism-kicad-analytic.wasm",vk=Object.freeze(["kicad_monkey.materialization.a1","kicad_monkey.materialization.a0"]),Br=1e3,Ac=null;function Yr(){return String(Zh.files?.["prism_kicad_analytic_bg.wasm"]||"").slice(0,16)}function np(){let t=Yr();try{return new URL(`${ep}?v=${t}`,import.meta.url)}catch{return`/${ep}?v=${t}`}}function xk(t=np()){return Ac??=Qh({module_or_path:t}).catch(e=>{throw Ac=null,e}),Ac}function wk(t,e,r=Br){let s=t.lowerSlice(e,r);try{return{shapes:new Uint32Array(s.shapes()),subtractShapes:s.subtractShapes(),fanVertices:new Float32Array(s.fanVertices()),covers:new Uint32Array(s.covers()),batches:new Uint32Array(s.batches()),contourEdges:new Float32Array(s.contourEdges()),contourEdgeOperations:new Uint32Array(s.contourEdgeOperations()),shapeCuts:new Uint32Array(s.shapeCuts()),edgeCuts:new Uint32Array(s.edgeCuts()),cutIndices:new Uint32Array(s.cutIndices()),outlineEdges:new Float32Array(s.outlineEdges()),outlineShapes:new Uint32Array(s.outlineShapes()),stats:JSON.parse(s.statsJson())}}finally{s.free()}}function Qs(){return String(np())}async function Zs(t,{wasm:e}={}){await xk(e);let r=new $r(t instanceof Uint8Array?t:new Uint8Array(t)),s=JSON.parse(r.headerJson());if(!vk.includes(s.schema))throw new Error(`unsupported materialization schema ${s.schema}`);return{header:s,lowerSlice(n,a=Br){return wk(r,n,a)},barrels(){let n=r.barrelRecords();try{return{floats:new Float32Array(n.floats()),words:new Uint32Array(n.words()),skipped:n.skipped()}}finally{n.free()}},binding(n){return JSON.parse(r.bindingJson(n))},netIndices(){return new Uint32Array(r.operationNetIndices(Jr(s)))},free(){r.free()}}}function Jr(t){return(t.chunks||[]).reduce((e,r)=>e+Number(r.operation_count||0),0)}function Mk(t,e){let r=null;for(let s of t.chunks||[]){if(s.slice_key!==e)continue;let n=s.bounds,a=[n.min_x_nm,n.min_y_nm,n.max_x_nm,n.max_y_nm].map(i=>i/1e6);r=r?[Math.min(r[0],a[0]),Math.min(r[1],a[1]),Math.max(r[2],a[2]),Math.max(r[3],a[3])]:a}return r}var kk={conductor:"copper",solder_mask:"mask",silkscreen:"silk",paste:"paste",dielectric:"dielectric"},ap=1e-6,ip=2e-6,tp=1e-7,rp={"fr4 natural":[109,116,75],"ptfe natural":[252,252,250],polyimide:[205,130,0],"phenolic natural":[92,17,6],aluminum:[213,213,213]};function Sk(t){let e=String(t||"").trim(),r=/^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(e);return[...(r?[0,2,4].map(n=>parseInt(r[1].slice(n,n+2),16)):rp[e.toLowerCase()]||rp["fr4 natural"]).map(n=>n/255),1]}function op(t,e,r=0){let s=new Map((e||[]).map(f=>[String(f.name),f])),n=[...t.stack?.slices||[]].sort((f,m)=>f.order-m.order),a=n.filter(f=>f.role==="conductor"),i=f=>Number(s.get(String(f?.kicad_layer||""))?.id||0),o=i(a[0]),c=i(a[a.length-1]),l=[],d=[];for(let f of n){let m=kk[f.role],h=s.get(String(f.kicad_layer||"")),y=Mk(t,f.key);if(!m||!h||!y){m&&d.push(f.key);continue}let v=Number(h.z_mm||0)/1e3+r,x=(Number(h.thickness_mm)||Number(f.thickness_nm||0)/1e6)/2e3,M=f.side==="back"||m!=="dielectric"&&m!=="copper"&&v<r,E={key:f.key,role:m,layerId:Number(h.id),side:f.side||null,bounds:y};if(m==="dielectric"){E.color=Sk(h.color);let T=[...a].reverse().find(R=>R.order<f.order),A=a.find(R=>R.order>f.order),_=[i(T)||i(A),i(A)||i(T)],I={zTop:v+x,zBottom:v-x};l.push({...E,...I,face:"top",z:v+x-tp,faceDown:!1,outer:!1,offsetLayers:_}),l.push({...E,...I,face:"bottom",z:v-x+tp,faceDown:!0,outer:!1,offsetLayers:_})}else if(m==="copper"){let T=a.indexOf(f),A=T===a.length-1&&a.length>1,_=T===0||A,I={...E,bottom:A,outer:_,zTop:v+x,zBottom:v-x,offsetLayers:[Number(h.id),Number(h.id)]};l.push({...I,face:"top",z:v+x,faceDown:!1,mark:_&&!A,walls:!A}),l.push({...I,face:"bottom",z:v-x,faceDown:!0,mark:A,walls:A})}else{let T=m==="silk"?ip:m==="paste"?ap:0,A=M?c:o;l.push({...E,z:M?v-x-T:v+x+T,faceDown:M,outer:!1,thickness:x*2,offsetLayers:[A,A]})}}Ek(l);let u=l.filter(f=>f.role==="dielectric"),b=u.filter(f=>!f.faceDown).sort((f,m)=>m.z-f.z)[0],g=u.filter(f=>f.faceDown).sort((f,m)=>f.z-m.z)[0];for(let f of u)f.skin=f===b||f===g;let p={dielectric:0,copper:1,mask:2,paste:3,silk:4};return l.sort((f,m)=>p[f.role]-p[m.role]),{planned:l,unmatched:d}}function Ek(t){for(let e of t){if(e.role!=="mask"&&e.role!=="silk"&&e.role!=="paste")continue;let r=t.find(c=>c.role==="copper"&&c.mark&&c.faceDown===e.faceDown);if(!r)continue;let s=e.faceDown?-1:1,n=e.faceDown?r.zTop:r.zBottom,a=e.faceDown?r.zBottom:r.zTop,o=t.find(c=>c.role==="mask"&&c.faceDown===e.faceDown)?.thickness||0;e.role==="mask"?(e.coat=o,e.zLow=n+s*o):e.role==="silk"?e.zLow=n+s*(o+ip):e.z=a+s*ap}}function Bc(t,e){let r=new Float32Array(Math.max(1,e)).fill(Number.NaN);if(ArrayBuffer.isView(t)||Array.isArray(t))for(let s=0;s<Math.min(e,t.length);s+=1)r[s]=Number(t[s]);else for(let[s,n]of Object.entries(t||{})){let a=Number(s);Number.isInteger(a)&&a>=0&&a<e&&(r[a]=Number(n))}return r}function Qr(t){let e=1/0,r=-1/0;for(let s of t)Number.isFinite(s)&&(e=Math.min(e,s),r=Math.max(r,s));return Number.isFinite(e)?[e,r]:[0,1]}function Qa(t){let e=new Map,r=1e3;for(let s of t.slices||[]){if(!(s.nx>0&&s.ny>0)||s.values.length!==s.nx*s.ny)throw new Error(`grid field slice ${s.slice_key} has ${s.values.length} values for ${s.nx} x ${s.ny} cells`);e.set(s.slice_key,{originMm:[(t.origin_x_m+s.ix0*t.dx_m)*r,(t.origin_y_m+s.iy0*t.dy_m)*r],pitchMm:[t.dx_m*r,t.dy_m*r],width:s.nx,height:s.ny,values:s.values})}return e}function cp(t){let e=new Map;for(let s of t||[])e.has(s.slice_key)||e.set(s.slice_key,[]),e.get(s.slice_key).push(s);let r=new Map;for(let[s,n]of e){let a=Number(n[0].pitch_nm);if(!(a>0)||n.some(b=>Number(b.pitch_nm)!==a))throw new Error(`field tiles of ${s} must share one positive pitch`);let i=Math.min(...n.map(b=>b.origin_nm[0])),o=Math.min(...n.map(b=>b.origin_nm[1])),c=(b,g)=>{let p=(b-g)/a;if(!Number.isInteger(p))throw new Error(`field tile of ${s} is off its pitch grid`);return p},l=Math.max(...n.map(b=>c(b.origin_nm[0],i)+b.width)),d=Math.max(...n.map(b=>c(b.origin_nm[1],o)+b.height)),u=new Float32Array(l*d).fill(Number.NaN);for(let b of n){let g=c(b.origin_nm[0],i),p=c(b.origin_nm[1],o);for(let f=0;f<b.height;f+=1)u.set(b.values.subarray?b.values.subarray(f*b.width,(f+1)*b.width):b.values.slice(f*b.width,(f+1)*b.width),(p+f)*l+g)}r.set(s,{originMm:[i/1e6,o/1e6],pitchMm:a/1e6,width:l,height:d,values:u})}return r}var Ic=8,Ja=8,sp=4294967295,Tk=Object.freeze({unplated:2,tentedFront:4,tentedBack:8,coveredFront:16,coveredBack:32,pluggedFront:64,pluggedBack:128,filled:256,capped:512,castellated:1024}),_c=16;function Ak(t,e,r){let s=null;for(let n=0;t&&n+3<t.length;n+=4){let a=[t[n],t[n+1]],i=[t[n+2],t[n+3]],o=[i[0]-a[0],i[1]-a[1]],c=o[0]*o[0]+o[1]*o[1];if(c<=0)continue;let l=Math.max(0,Math.min(1,((e[0]-a[0])*o[0]+(e[1]-a[1])*o[1])/c)),d=Math.hypot(e[0]-a[0]-l*o[0],e[1]-a[1]-l*o[1]);if(d>r||s&&d>=s.distance)continue;let u=Math.sqrt(c),b=[o[1]/u,o[0]/u];s={distance:d,normal:b,offset:(b[0]*a[0]-b[1]*a[1])/1e3}}return s&&{normal:s.normal,offset:s.offset}}function lp(t,e,r,s=null){let n=(t.stack?.slices||[]).filter(g=>g.role==="conductor").sort((g,p)=>g.order-p.order),a=new Map((r||[]).filter(g=>g.role===void 0||g.role==="copper").map(g=>[g.key,g])),i=g=>{let p=a.get(g.key);if(!p)return null;if(p.zTop!==void 0)return{top:p.zTop,bottom:p.zBottom,layerId:p.layerId};let f=Number(g.thickness_nm||0)/1e9;return p.bottom?{top:p.z+f,bottom:p.z,layerId:p.layerId}:{top:p.z,bottom:p.z-f,layerId:p.layerId}},o=Math.floor(e.floats.length/Ic),c=new ArrayBuffer(o*_c*4),l=new Float32Array(c),d=new Uint32Array(c),u=0,b=e.skipped||0;for(let g=0;g<o;g+=1){let p=e.floats.subarray(g*Ic,(g+1)*Ic),f=e.words.subarray(g*Ja,(g+1)*Ja),[m,h]=[Math.min(f[1],f[2]),Math.max(f[1],f[2])],y=n.filter(T=>T.order>=m&&T.order<=h&&(f[3]===sp||T.order>f[3])&&(f[4]===sp||T.order<f[4])),v=y.length?i(y[0]):null,x=y.length?i(y[y.length-1]):null;if(!v||!x){b+=1;continue}let M=u*_c;l.set([p[0]/1e3,-p[1]/1e3,p[2]/1e3,-p[3],p[4]/1e3,p[5]/1e3,v.top,x.bottom],M),d.set([f[0],v.layerId,x.layerId,f[5]],M+8);let E=f[5]&Tk.castellated?Ak(s,[p[0],p[1]],p[4]+p[2]):null;l.set(E?[E.normal[0],E.normal[1],E.offset,0]:[0,0,1,0],M+12),u+=1}return{data:c.slice(0,u*_c*4),count:u,skipped:b}}var Rc=12,Ik=0,_k=1;function dp(t,e,r,s=0){let n=(r||[]).filter(g=>g.role==="soldermask").map(g=>Number(g.z_mm)/1e3+s+Math.sign(Number(g.z_mm))*Number(g.thickness_mm||0)/2e3),a=n.length?Math.max(...n):null,i=n.length?Math.min(...n):null,o=t.filter(g=>g.role==="dielectric"&&g.face==="top"&&e.get(g.key)?.contourEdges?.length),c=[],l=(g,p,f,m,h,y)=>{let v=e.get(g.key).contourEdges;for(let x=0;x+3<v.length;x+=4)c.push([v[x],v[x+1],v[x+2],v[x+3],p,f,m,h,y])};for(let g of o)l(g,g.zTop,g.zBottom,g.offsetLayers[0],g.offsetLayers[1],Ik);for(let g of t.filter(p=>p.role==="copper"&&p.face==="top")){let p=x=>Math.min(Math.abs(x.zBottom-g.zTop),Math.abs(x.zTop-g.zBottom)),f=[...o].sort((x,M)=>p(x)-p(M))[0];if(!f)continue;let m=g.outer&&!g.bottom,h=g.outer&&g.bottom,y=m&&a!=null?Math.max(a,g.zTop):g.zTop,v=h&&i!=null?Math.min(i,g.zBottom):g.zBottom;l(f,y,v,g.layerId,g.layerId,_k)}let d=new ArrayBuffer(c.length*Rc*4),u=new Float32Array(d),b=new Uint32Array(d);return c.forEach(([g,p,f,m,h,y,v,x,M],E)=>{u.set([g/1e3,-p/1e3,f/1e3,-m/1e3,h,y,0,0],E*Rc),b.set([v,x,M,0],E*Rc+8)}),{data:d,count:c.length}}function up(t,e){let r=new Map;for(let o of e||[])for(let c of o?.aliases||[])r.has(String(c))||r.set(String(c),Number(o.id));for(let o of e||[])o?.name&&r.set(String(o.name),Number(o.id));let s=t.header.nets||[];if(typeof t.netIndices=="function"){let o=new Uint32Array(s.length+1);s.forEach((d,u)=>{o[u+1]=r.get(d.name??d.key)||r.get(d.key)||0});let c=t.netIndices(),l=new Uint32Array(c.length);for(let d=0;d<c.length;d+=1)l[d]=o[c[d]];return l}let n=new Map(s.map(o=>[o.key,o.name])),a=Jr(t.header),i=new Uint32Array(a);for(let o=0;o<a;o+=1){let c=t.binding(o)?.net_key;c&&(i[o]=r.get(n.get(c)??c)||0)}return i}var fp={Uint32Array,Float32Array},en=".board";function hp(t,e,r){return{header:t,barrelFloats:e.floats,barrelWords:e.words,barrelSkipped:e.skipped,netIndices:r}}function Za(t,e,r,s){return`analytic-lowered-a1/${t}/${e}/${r}/${s}`}function Rk(t){let e=[],r=[];for(let[d,u]of Object.entries(t)){if(!ArrayBuffer.isView(u))continue;let b=u.constructor.name;if(!fp[b])throw new TypeError(`cannot cache a ${b} (${d})`);e.push({name:d,kind:b,length:u.length}),r.push(new Uint8Array(u.buffer,u.byteOffset,u.byteLength))}let s=Object.fromEntries(Object.entries(t).filter(([,d])=>!ArrayBuffer.isView(d))),n=new TextEncoder().encode(JSON.stringify({fields:e,rest:s})),a=Math.ceil(n.length/4)*4,i=8+a+r.reduce((d,u)=>d+Math.ceil(u.length/4)*4,0),o=new Uint8Array(i),c=new DataView(o.buffer);c.setUint32(0,1280527440,!0),c.setUint32(4,n.length,!0),o.set(n,8);let l=8+a;for(let d of r)o.set(d,l),l+=Math.ceil(d.length/4)*4;return o}function ei(t){let e=t instanceof Uint8Array?t:new Uint8Array(t);if(e.length<8)return null;let r=new DataView(e.buffer,e.byteOffset,e.byteLength);if(r.getUint32(0,!0)!==1280527440)return null;let s=r.getUint32(4,!0),n;try{n=JSON.parse(new TextDecoder().decode(e.subarray(8,8+s)))}catch{return null}let a={...n.rest},i=8+Math.ceil(s/4)*4;for(let{name:o,kind:c,length:l}of n.fields){let d=fp[c];if(!d)return null;let u=l*d.BYTES_PER_ELEMENT;if(i+u>e.length||(e.byteOffset+i)%d.BYTES_PER_ELEMENT)return null;a[o]=new d(e.buffer,e.byteOffset+i,l),i+=Math.ceil(u/4)*4}return a}async function tn(t,{cacheKey:e,wasmKey:r,toleranceNm:s},n){let a=new Map;return!t?.read||!e||await Promise.all(n.map(async i=>{try{let o=await t.read(Za(e,r,s,i)),c=o?ei(o):null;c&&a.set(i,c)}catch{}})),a}function Nc(t,{cacheKey:e,wasmKey:r,toleranceNm:s},n){return!t?.write||!e?Promise.resolve():Promise.all([...n].map(([a,i])=>t.write(Za(e,r,s,a),i instanceof Uint8Array?i:Rk(i)).catch(()=>{}))).then(()=>{})}function pp(t,e,r){return`analytic-lowered-a1/${t}/${e}/${r}/.complete`}async function bp(t,{cacheKey:e,wasmKey:r,toleranceNm:s}){if(!t?.read||!e)return!1;try{return!!await t.read(pp(e,r,s))}catch{return!1}}async function gp(t,{cacheKey:e,wasmKey:r,toleranceNm:s},n=Promise.resolve()){!t?.write||!e||(await n,await t.write(pp(e,r,s),new Uint8Array([1])).catch(()=>{}))}var Bk="prism-semantic-viewer-lower.js",ti=3;function Nk(){if(typeof Worker>"u")return null;try{let t=new URL(import.meta.url),e=t.searchParams.get("v");return new URL(`${Bk}${e?`?v=${e}`:""}`,t)}catch{return null}}function ri(t,e=globalThis.navigator?.hardwareConcurrency||4){return Math.max(1,Math.min(ti,Math.max(1,e-1),t))}function Ck(t,e,r){let s=Array.from({length:Math.max(1,r)},()=>({keys:[],load:0})),n=new Map(t.map((i,o)=>[i,o])),a=[...t].sort((i,o)=>(e.get(o)||1)-(e.get(i)||1)||n.get(i)-n.get(o));for(let i of a){let o=s.reduce((c,l)=>l.load<c.load?l:c,s[0]);o.keys.push(i),o.load+=e.get(i)||1}return s.filter(i=>i.keys.length).map(i=>i.keys.sort((o,c)=>n.get(o)-n.get(c)))}function mp(t){let e=new Map;for(let r of t?.chunks||[])e.set(r.slice_key,(e.get(r.slice_key)||0)+Number(r.operation_count||0));return e}var Cc=new Map;function Pc(t){if(!Cc.has(t)){let e=typeof WebAssembly?.compileStreaming=="function"&&typeof fetch=="function"?WebAssembly.compileStreaming(fetch(t)).catch(()=>null):Promise.resolve(null);Cc.set(t,e)}return Cc.get(t)}var rn=class t{static start(e,r,s=ri(ti)){let n=Nk();if(!n||typeof r!="string")return null;let a=[],i=Pc(r);for(let o=0;o<s;o+=1){let c;try{c=new Worker(n,{type:"module",name:`analytic-lower-${o}`})}catch{break}let l={worker:c,pending:new Map,alive:!0};c.onmessage=({data:u})=>{let b=l.pending.get(u.id);l.pending.delete(u.id),b?.(u)},c.onerror=u=>{u.preventDefault?.(),Oc(l,"worker failed")},l.opened=new Promise(u=>l.pending.set(0,b=>u(b.error?null:b.header)));let d=(e instanceof Uint8Array?e:new Uint8Array(e)).slice();i.then(u=>c.postMessage({type:"open",bytes:d.buffer,wasmUrl:r,wasmModule:u},[d.buffer])),a.push(l)}return a.length?new t(a):null}constructor(e){this.members=e,this.nextId=1}async header(){for(let e of this.members){let r=await e.opened;if(r&&e.alive)return r}return null}async host(){for(let e of this.members)if(await e.opened&&e.alive)return e;return null}async ask(e,r={},s=[],n=null){let a=n||await this.host();if(!a)throw new Error("no lowering worker has the pack open");return new Promise((i,o)=>{let c=this.nextId++;a.pending.set(c,l=>l.error?o(new Error(l.error)):i(l)),a.worker.postMessage({type:e,id:c,...r},s)})}async steps(e,r=null,s=[]){let n=[];for(let o of this.members)await o.opened&&o.alive&&n.push(o);let a=(o,c)=>Object.fromEntries(c.map(l=>[l,ArrayBuffer.isView(o[l])?o[l].slice():o[l]])),i=["shapes","subtractShapes","contourEdges","contourEdgeOperations","outlineEdges","outlineShapes"];return Promise.all(e.map(([o,c],l)=>{if(!n.length)return null;let d={key:s[l],store:r?.identity??null,copper:a(o,i),mask:a(c,["shapes","subtractShapes"])},u=n[l%n.length];return r&&r.writes.push(this.stored(u,this.nextId,r)),this.ask("step",d,[],u).then(b=>b.step,()=>null)}))}stored(e,r,s){return new Promise(n=>e.pending.set(-r,a=>{for(let[i,o]of a.stored||[])s.adopt(i,o);n()}))}async release(){let e=await this.host();for(let r of this.members)r!==e&&Oc(r,"worker released");this.members=e?[e]:[]}async lower(e,r,s=new Map,n=null){if(!e.length)return new Map;let a=await Promise.all(this.members.map(d=>d.opened)),i=this.members.filter((d,u)=>a[u]&&d.alive);if(!i.length)return null;let o=Ck(e,s,i.length),c=await Promise.all(o.map((d,u)=>new Promise(b=>{let g=i[u],p=this.nextId++;n&&n.writes.push(this.stored(g,p,n)),g.pending.set(p,f=>b(f.error?null:new Map(Object.entries(f.lowered)))),g.worker.postMessage({type:"lower",id:p,keys:d,toleranceNm:r,store:n?.identity??null})})));if(c.every(d=>d===null))return null;let l=new Map;for(let d of c)for(let[u,b]of d||[])l.set(u,b);return l}close(){for(let e of this.members)Oc(e,"worker closed");this.members=[]}};function Oc(t,e){t.alive=!1,t.worker.terminate();let r=[...t.pending.values()];t.pending.clear();for(let s of r)s({error:e})}async function yp(t){let e=await t.header();if(!e)return null;let r=Jr(e);return{header:e,hosted:!0,async barrels(){return(await t.ask("barrels")).barrels},async netIndices(){return(await t.ask("netIndices",{count:r})).indices},async binding(s){return(await t.ask("binding",{index:s})).binding},free(){t.close()}}}function vp(t,e){return{header:t.header,hosted:!0,async barrels(){return{floats:t.barrelFloats,words:t.barrelWords,skipped:t.barrelSkipped}},async netIndices(){return t.netIndices},async binding(r){if(!e)throw new Error("no worker holds the pack");return(await e.ask("binding",{index:r})).binding},free(){e?.close()}}}async function xp(t,e,r,s,{weights:n=new Map,workers:a}={}){if(!e.length)return new Map;let i=rn.start(t,s,a??ri(e.length));if(!i)return null;try{return await i.lower(e,r,n)}finally{i.close()}}function wp(t,e){let r=new Float32Array(t.buffer,t.byteOffset+e*20*4,20),[s,n,a,i,o,c]=[r[4],r[5],r[6],r[7],r[8],r[9]],l=[1/0,1/0,-1/0,-1/0];for(let[d,u]of[[r[10],r[11]],[r[12],r[11]],[r[10],r[13]],[r[12],r[13]]]){let b=s*d+n*u+o,g=a*d+i*u+c;l[0]=Math.min(l[0],b),l[1]=Math.min(l[1],g),l[2]=Math.max(l[2],b),l[3]=Math.max(l[3],g)}return l}function kp(t){let e=t.contourEdges||new Float32Array(0),r=t.contourEdgeOperations||new Uint32Array(0),s=t.shapeCuts||new Uint32Array(0),n=t.edgeCuts||new Uint32Array(0),a=t.cutIndices||new Uint32Array(0),i=s.length,o=new Uint32Array(Math.max(1,i+a.length));for(let m=0;m<i;m+=2)o[m]=s[m]+i,o[m+1]=s[m+1];o.set(a,i);let c=t.outlineEdges||new Float32Array(0),l=t.outlineShapes||new Uint32Array(0),d=Math.min(e.length/4,r.length),u=new Uint32Array(Math.max(1,d+l.length)*7),b=new Uint32Array(e.buffer,e.byteOffset,e.length),g=0;for(let m=0;m<d;m+=1){if(r[m]&2147483648)continue;let h=g*7;u[h]=b[m*4],u[h+1]=b[m*4+1],u[h+2]=b[m*4+2],u[h+3]=b[m*4+3],u[h+4]=r[m],u[h+5]=(n[m*2]??0)+i,u[h+6]=n[m*2+1]??0,g+=1}let p=g,f=new Uint32Array(c.buffer,c.byteOffset,c.length);for(let m=0;m<l.length;m+=1){let h=g*7;u[h]=f[m*4],u[h+1]=f[m*4+1],u[h+2]=f[m*4+2],u[h+3]=f[m*4+3],u[h+4]=(1073741824|l[m])>>>0,g+=1}return{edgeWords:u,cutWords:o,regionEdges:p,skirtEdges:g-p}}function Fc(t){return t.edgeWords?t:Object.assign(t,kp(t))}function Sp(t,e,r=.05){let s=e.shapes.subarray(0,e.subtractShapes*20),n=t.shapes.length/20,a=new Uint32Array(t.shapes.length+s.length);a.set(t.shapes),a.set(s,t.shapes.length);let i=s.length/20,o=new Float64Array(i*4),[c,l,d,u]=[1/0,1/0,-1/0,-1/0];for(let B=0;B<i;B+=1){let O=wp(s,B);o.set(O,B*4),c=Math.min(c,O[0]),l=Math.min(l,O[1]),d=Math.max(d,O[2]),u=Math.max(u,O[3])}let[b,g]=[Math.floor(c),Math.floor(l)],p=i?Math.floor(d)-b+1:0,f=i?Math.floor(u)-g+1:0,m=(B,O,P)=>Math.min(P-1,Math.max(0,Math.floor(B)-O)),h=new Uint32Array(p*f+1),y=(B,O)=>{let[P,F]=[m(o[B*4],b,p),m(o[B*4+2],b,p)],[K,$]=[m(o[B*4+1],g,f),m(o[B*4+3],g,f)];for(let W=P;W<=F;W+=1)for(let J=K;J<=$;J+=1)O(W*f+J)};for(let B=0;B<i;B+=1)y(B,O=>{h[O+1]+=1});for(let B=0;B<p*f;B+=1)h[B+1]+=h[B];let v=new Uint32Array(h[p*f]),x=h.slice(0,p*f);for(let B=0;B<i;B+=1)y(B,O=>{v[x[O]++]=B});let M=[],E=[],T=new Uint32Array(i),A=0,_=(B,O,P,F)=>{let K=M.length;if(A+=1,i&&Math.floor(P)>=b&&Math.floor(B)<=b+p-1&&Math.floor(F)>=g&&Math.floor(O)<=g+f-1){let[$,W]=[m(B,b,p),m(P,b,p)],[J,re]=[m(O,g,f),m(F,g,f)];for(let ee=$;ee<=W;ee+=1)for(let ne=J;ne<=re;ne+=1){let de=ee*f+ne;for(let oe=h[de];oe<h[de+1];oe+=1){let he=v[oe];T[he]!==A&&(T[he]=A,o[he*4]<=P&&B<=o[he*4+2]&&o[he*4+1]<=F&&O<=o[he*4+3]&&M.push(n+he))}}}E.push(K,M.length-K)};for(let B=t.subtractShapes;B<n;B+=1){let O=wp(t.shapes,B);_(O[0]-r,O[1]-r,O[2]+r,O[3]+r)}let I=n-t.subtractShapes,R=t.contourEdges||new Float32Array(0);for(let B=0;B+3<R.length;B+=4)_(Math.min(R[B],R[B+2])-r,Math.min(R[B+1],R[B+3])-r,Math.max(R[B],R[B+2])+r,Math.max(R[B+1],R[B+3])+r);let N=kp({...t,shapeCuts:new Uint32Array(E.slice(0,I*2)),edgeCuts:new Uint32Array(E.slice(I*2)),cutIndices:new Uint32Array(M)});return{shapes:a,...N}}function Ep(t){let e=[];for(let r of t){if(r.role!=="mask"||r.zLow===void 0)continue;let s=t.find(n=>n.role==="copper"&&n.mark&&n.faceDown===r.faceDown);s&&e.push([r,s])}return e}function si(t,e){return`step:${t.key}:${e.key}`}function Tp(t){let e=t.contourEdges||new Float32Array(0),r=t.contourEdgeOperations||new Uint32Array(0),s=[];for(let u=0;u<r.length&&u*4+3<e.length;u+=1)r[u]&2147483648||s.push(u);if(!s.length)return null;let[n,a]=[e[s[0]*4],e[s[0]*4+1]],i=new Float32Array(s.length*6),o=[1/0,1/0,-1/0,-1/0],c=new Float32Array(s.length*4),l=new Uint32Array(s.length);s.forEach((u,b)=>{let[g,p,f,m]=e.subarray(u*4,u*4+4);i.set([n,a,g,p,f,m],b*6),c.set([g,p,f,m],b*4),l[b]=r[u],o[0]=Math.min(o[0],g,f),o[1]=Math.min(o[1],p,m),o[2]=Math.max(o[2],g,f),o[3]=Math.max(o[3],p,m)});let d=new Uint32Array(6);return d[0]=r[s[0]],d.set(new Uint32Array(Float32Array.from(o).buffer),2),Fc({shapes:new Uint32Array(0),subtractShapes:0,fanVertices:i,covers:d,batches:new Uint32Array([0,0,s.length*3,0,1]),contourEdges:c,contourEdgeOperations:l})}var Ok=5e3,Np=["shapes","covers","fans","edges","cuts"];function Pk(t){return t.role==="copper"&&!t.outer||t.role==="dielectric"&&!t.skin}var fi={color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}};function Lc(t){let e=Float32Array.from(t);for(let r=0;r<e.length;r+=1)Number.isFinite(e[r])||(e[r]=3e38);return e}var ai=2,Fk=[.5,.55,.64],Lk=.5,jk=5e-4,Dk={mask:"soldermask",silk:"silkscreen",paste:"paste"};function Uk(t,e){let r=Dk[e.role];return!!(t?.size&&r)&&t.has(Gk(r,e.faceDown?"back":"front"))}function zk(t,e){let r=e?.soldermask?.front;return!t.soldermask&&r?.length>=3&&(t.soldermask={color:r,metallic:0,roughness:.6}),!t.paste&&e?.paste?.length>=3&&(t.paste={color:e.paste,metallic:0,roughness:.45}),!t.silkscreen&&e?.silkscreen?.length>=3&&(t.silkscreen={color:e.silkscreen,metallic:0,roughness:.8}),t}function Gk(t,e){return`${t}:${e}`}var Kk=128*1048576,Uc=class{constructor(e){this.budget=e,this.entries=new Map,this.generation=0}texture(e,r){let s=e.values,n=this.entries.get(s);return n?this.entries.delete(s):n={texture:r(),bytes:e.width*e.height*4},n.used=this.generation,this.entries.set(s,n),n.texture}bytes(){let e=0;for(let r of this.entries.values())e+=r.bytes;return e}trim(){let e=this.bytes();for(let[r,s]of this.entries){if(e<=this.budget)break;s.used!==this.generation&&(s.texture.destroy(),e-=s.bytes,this.entries.delete(r))}this.generation+=1}clear(){for(let e of this.entries.values())e.texture.destroy();this.entries.clear()}},an=.3,Vk=2.5,Hk=3.5,Le=8,be=Le*Le,on=512,qk=256,Dp=1536,cn=512,ii=15e-5,oi=1e-5,ci=1e-4;function li(t,e,r,s,n,a,i){for(let o=0;o<6;o+=1){let c=t[o],l=c[0],d=c[1],u=c[2],b=c[3],g=l>=0?n:e,p=d>=0?a:r,f=u>=0?i:s;if(l*g+d*p+u*f+b<0)return!0}return!1}function Cp(t,e,r,s,n,a,i,o,c,l){if(!t||!e)return 1/0;let d=t[0],u=t[1],b=t[3],g=t[4],p=t[5],f=t[7],m=t[8],h=t[9],y=t[11],v=t[12],x=t[13],M=t[15],E=e.width*.5,T=e.height*.5,A=0,_=c-a>l*2?2:1;for(let I=0;I<_;I+=1){let R=I===0?a:c,N=R+l,B=m*R+v,O=h*R+x,P=y*R+M,F=m*N+v,K=h*N+x,$=y*N+M;for(let W=0;W<4;W+=1){let J=W&1?i:s,re=W&2?o:n,ee=b*J+f*re,ne=ee+P,de=ee+$;if(!(ne>1e-9)||!(de>1e-9))return 1/0;let oe=d*J+g*re,he=u*J+p*re,Pe=((oe+F)/de-(oe+B)/ne)*E,Be=((he+K)/de-(he+O)/ne)*T,C=Math.hypot(Pe,Be);C>A&&(A=C)}}if(r?.[3]){let I=1/r[3],R=Math.min(i,Math.max(s,r[0]*I)),N=Math.min(o,Math.max(n,r[1]*I)),B=Math.min(c,Math.max(a,r[2]*I)),O=B+l,P=b*R+f*N,F=P+y*B+M,K=P+y*O+M;if(!(F>1e-9)||!(K>1e-9))return 1/0;let $=d*R+g*N,W=u*R+p*N,J=(($+m*O+v)/K-($+m*B+v)/F)*E,re=((W+h*O+x)/K-(W+h*B+x)/F)*T,ee=Math.hypot(J,re);ee>A&&(A=ee)}return A}function Op(t,e,r,s){if(s<on)return null;let n=new Float32Array(t.buffer,t.byteOffset,t.byteLength/4),a=1/0,i=1/0,o=-1/0,c=-1/0;for(let T=0;T<s;T+=1){let A=(r+T)*7,_=n[A],I=n[A+1],R=n[A+2],N=n[A+3];_<a&&(a=_),R<a&&(a=R),_>o&&(o=_),R>o&&(o=R),I<i&&(i=I),N<i&&(i=N),I>c&&(c=I),N>c&&(c=N)}let l=o-a,d=c-i;if(!(l>1e-6)||!(d>1e-6))return null;let u=Le/l,b=Le/d,g=new Uint32Array(be),p=new Uint8Array(s);for(let T=0;T<s;T+=1){let A=(r+T)*7,_=.5*(n[A]+n[A+2]),I=.5*(n[A+1]+n[A+3]),R=Math.min(Le-1,Math.max(0,(_-a)*u|0)),B=Math.min(Le-1,Math.max(0,(I-i)*b|0))*Le+R;p[T]=B,g[B]+=1}let f=new Uint32Array(be),m=r;for(let T=0;T<be;T+=1)f[T]=m,m+=g[T];let h=new Uint32Array(f),y=new Float32Array(be).fill(1/0),v=new Float32Array(be).fill(1/0),x=new Float32Array(be).fill(-1/0),M=new Float32Array(be).fill(-1/0);for(let T=0;T<s;T+=1){let A=p[T],_=(r+T)*7,I=h[A]*7;h[A]+=1;for(let P=0;P<7;P+=1)e[I+P]=t[_+P];let R=n[_],N=n[_+1],B=n[_+2],O=n[_+3];R<y[A]&&(y[A]=R),B<y[A]&&(y[A]=B),R>x[A]&&(x[A]=R),B>x[A]&&(x[A]=B),N<v[A]&&(v[A]=N),O<v[A]&&(v[A]=O),N>M[A]&&(M[A]=N),O>M[A]&&(M[A]=O)}let E=[];for(let T=0;T<be;T+=1)g[T]&&E.push({first:f[T],count:g[T],x0:y[T]*.001-ii,y0:-M[T]*.001-ii,x1:x[T]*.001+ii,y1:-v[T]*.001+ii});return E}function Wk(t,e){if(e<qk)return{data:t,tiles:null};let r=ga/4,s=new Uint32Array(t.buffer||t,t.byteOffset||0,e*r),n=new Float32Array(t.buffer||t,t.byteOffset||0,e*r),a=1/0,i=1/0,o=-1/0,c=-1/0;for(let R=0;R<e;R+=1){let N=R*r,B=n[N],O=n[N+1];B<a&&(a=B),B>o&&(o=B),O<i&&(i=O),O>c&&(c=O)}let l=o-a,d=c-i;if(!(l>1e-6)||!(d>1e-6))return{data:t,tiles:null};let u=Le/l,b=Le/d,g=new Uint32Array(be),p=new Uint8Array(e);for(let R=0;R<e;R+=1){let N=R*r,B=Math.min(Le-1,Math.max(0,(n[N]-a)*u|0)),P=Math.min(Le-1,Math.max(0,(n[N+1]-i)*b|0))*Le+B;p[R]=P,g[P]+=1}let f=new Uint32Array(be),m=0;for(let R=0;R<be;R+=1)f[R]=m,m+=g[R];let h=new Uint32Array(f),y=new ArrayBuffer(e*ga),v=new Uint32Array(y),x=new Float32Array(be).fill(1/0),M=new Float32Array(be).fill(1/0),E=new Float32Array(be).fill(1/0),T=new Float32Array(be).fill(-1/0),A=new Float32Array(be).fill(-1/0),_=new Float32Array(be).fill(-1/0);for(let R=0;R<e;R+=1){let N=p[R],B=R*r,O=h[N]*r;h[N]+=1;for(let ne=0;ne<r;ne+=1)v[O+ne]=s[B+ne];let P=n[B],F=n[B+1],K=n[B+2],$=(n[B+4]+K)*1.02+1e-5,W=n[B+6],J=n[B+7],re=W<J?W:J,ee=W>J?W:J;P-$<x[N]&&(x[N]=P-$),P+$>T[N]&&(T[N]=P+$),F-$<M[N]&&(M[N]=F-$),F+$>A[N]&&(A[N]=F+$),re<E[N]&&(E[N]=re),ee>_[N]&&(_[N]=ee)}let I=[];for(let R=0;R<be;R+=1)g[R]&&I.push({first:f[R],count:g[R],x0:x[R],y0:M[R],z0:E[R],x1:T[R],y1:A[R],z1:_[R]});return{data:y,tiles:I}}function Xk(t,e,r,s){if(s<Dp||s%3!==0)return null;let n=s/3,a=1/0,i=1/0,o=-1/0,c=-1/0,l=r*2,d=l+s*2;for(let I=l;I<d;I+=2){let R=t[I],N=t[I+1];R<a&&(a=R),R>o&&(o=R),N<i&&(i=N),N>c&&(c=N)}let u=o-a,b=c-i;if(!(u>1e-6)||!(b>1e-6))return null;let g=Le/u,p=Le/b,f=new Uint32Array(be),m=new Uint8Array(n),h=1/3;for(let I=0;I<n;I+=1){let R=l+I*6,N=(t[R]+t[R+2]+t[R+4])*h,B=(t[R+1]+t[R+3]+t[R+5])*h,O=Math.min(Le-1,Math.max(0,(N-a)*g|0)),F=Math.min(Le-1,Math.max(0,(B-i)*p|0))*Le+O;m[I]=F,f[F]+=1}let y=new Uint32Array(be),v=r;for(let I=0;I<be;I+=1)y[I]=v,v+=f[I]*3;let x=new Uint32Array(y),M=new Float32Array(be).fill(1/0),E=new Float32Array(be).fill(1/0),T=new Float32Array(be).fill(-1/0),A=new Float32Array(be).fill(-1/0);for(let I=0;I<n;I+=1){let R=m[I],N=l+I*6,B=x[R]*2;x[R]+=3;let O=t[N],P=t[N+1],F=t[N+2],K=t[N+3],$=t[N+4],W=t[N+5];e[B]=O,e[B+1]=P,e[B+2]=F,e[B+3]=K,e[B+4]=$,e[B+5]=W;let J=O<F?O:F;$<J&&(J=$);let re=O>F?O:F;$>re&&(re=$);let ee=P<K?P:K;W<ee&&(ee=W);let ne=P>K?P:K;W>ne&&(ne=W),J<M[R]&&(M[R]=J),re>T[R]&&(T[R]=re),ee<E[R]&&(E[R]=ee),ne>A[R]&&(A[R]=ne)}let _=[];for(let I=0;I<be;I+=1)f[I]&&_.push({firstVertex:y[I],vertexCount:f[I]*3,x0:M[I]*.001-oi,y0:-A[I]*.001-oi,x1:T[I]*.001+oi,y1:-E[I]*.001+oi});return _}function Pp(t,e,r,s,n=null){if(s<cn)return null;let a=new Float32Array(t.buffer,t.byteOffset,t.byteLength/4),i=new Float32Array(s),o=new Float32Array(s),c=new Float32Array(s),l=new Float32Array(s),d=1/0,u=1/0,b=-1/0,g=-1/0;for(let N=0;N<s;N+=1){let B=(r+N)*20,O=a[B+4],P=a[B+5],F=a[B+6],K=a[B+7],$=a[B+8],W=a[B+9],J=a[B+10],re=a[B+11],ee=a[B+12],ne=a[B+13],de=O*J+P*re+$,oe=F*J+K*re+W,he=O*ee+P*re+$,Pe=F*ee+K*re+W,Be=O*J+P*ne+$,C=F*J+K*ne+W,L=O*ee+P*ne+$,j=F*ee+K*ne+W,q=de<he?de:he;Be<q&&(q=Be),L<q&&(q=L);let fe=de>he?de:he;Be>fe&&(fe=Be),L>fe&&(fe=L);let me=oe<Pe?oe:Pe;C<me&&(me=C),j<me&&(me=j);let Ce=oe>Pe?oe:Pe;C>Ce&&(Ce=C),j>Ce&&(Ce=j),i[N]=q,o[N]=me,c[N]=fe,l[N]=Ce,q<d&&(d=q),fe>b&&(b=fe),me<u&&(u=me),Ce>g&&(g=Ce)}let p=b-d,f=g-u;if(!(p>1e-6)||!(f>1e-6))return null;let m=Le/p,h=Le/f,y=new Uint32Array(be),v=new Uint8Array(s);for(let N=0;N<s;N+=1){let B=.5*(i[N]+c[N]),O=.5*(o[N]+l[N]),P=Math.min(Le-1,Math.max(0,(B-d)*m|0)),K=Math.min(Le-1,Math.max(0,(O-u)*h|0))*Le+P;v[N]=K,y[K]+=1}let x=new Uint32Array(be),M=r;for(let N=0;N<be;N+=1)x[N]=M,M+=y[N];let E=new Uint32Array(x),T=new Float32Array(be).fill(1/0),A=new Float32Array(be).fill(1/0),_=new Float32Array(be).fill(-1/0),I=new Float32Array(be).fill(-1/0);for(let N=0;N<s;N+=1){let B=v[N],O=E[B];E[B]+=1,n&&(n[N]=O-r);let P=(r+N)*20,F=O*20;for(let K=0;K<20;K+=1)e[F+K]=t[P+K];i[N]<T[B]&&(T[B]=i[N]),c[N]>_[B]&&(_[B]=c[N]),o[N]<A[B]&&(A[B]=o[N]),l[N]>I[B]&&(I[B]=l[N])}let R=[];for(let N=0;N<be;N+=1)y[N]&&R.push({first:x[N],count:y[N],x0:T[N]*.001-ci,y0:-I[N]*.001-ci,x1:_[N]*.001+ci,y1:-A[N]*.001+ci});return R}var Fp=new WeakMap,Lp=new WeakMap;function zc(t){let e=Fp.get(t);return e||(e={layout:t.createBindGroupLayout({label:"analytic",entries:[{binding:0,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:2,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:4,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:5,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"unfilterable-float"}},{binding:6,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:7,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:8,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:9,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:10,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:11,visibility:GPUShaderStage.FRAGMENT,texture:{sampleType:"uint"}}]}),module:t.createShaderModule({label:"analytic",code:wf}),barrelLayout:null,barrelPipelineLayout:null,barrelModule:null,wallModule:null},Fp.set(t,e)),e}function Up(t){let e=zc(t);if(!e.barrelLayout){let r=GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT;e.barrelLayout=t.createBindGroupLayout({label:"analytic-barrels",entries:[{binding:0,visibility:r,buffer:{type:"uniform"}},{binding:1,visibility:r,buffer:{type:"uniform"}},{binding:2,visibility:r,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"read-only-storage"}},{binding:4,visibility:r,buffer:{type:"read-only-storage"}},{binding:5,visibility:r,buffer:{type:"read-only-storage"}},{binding:6,visibility:r,buffer:{type:"read-only-storage"}},{binding:7,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}}]}),e.barrelPipelineLayout=t.createPipelineLayout({bindGroupLayouts:[e.barrelLayout]}),e.barrelModule=t.createShaderModule({label:"analytic-barrels",code:kf}),e.wallModule=t.createShaderModule({label:"analytic-walls",code:Sf})}return e}function di(t,e,r=t.sampleCount||1){let{barrelPipelineLayout:s,barrelModule:n,wallModule:a}=Up(t.device),i=t.depthFormat,o=(l,d)=>e({label:`analytic-barrel${d?"-pick":""}`,layout:s,vertex:{module:n,entryPoint:"vs_barrel",constants:{PICK_PASS:d?1:0}},fragment:{module:n,entryPoint:d?"fs_barrel_pick":"fs_barrel",targets:[{format:l}]},primitive:{topology:"triangle-list",cullMode:"back"},depthStencil:{format:i,depthWriteEnabled:!0,depthCompare:"greater"},multisample:{count:d?1:r}}),c=l=>e({label:`analytic-wall${l?"-blend":""}`,layout:s,vertex:{module:a,entryPoint:"vs_wall"},fragment:{module:a,entryPoint:"fs_wall",targets:[{format:t.format,...l?{blend:fi}:{}}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:i,depthWriteEnabled:!0,depthCompare:"greater"},multisample:{count:r}});return{barrelColor:o(t.format,!1),barrelLod:e({label:"analytic-barrel-lod",layout:s,vertex:{module:n,entryPoint:"vs_barrel_lod"},fragment:{module:n,entryPoint:"fs_barrel_lod",targets:[{format:t.format}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:i,depthWriteEnabled:!0,depthCompare:"greater"},multisample:{count:r}}),barrelPick:o("rg32uint",!0),ghost:e({label:"analytic-ghost-barrel",layout:s,vertex:{module:n,entryPoint:"vs_ghost"},fragment:{module:n,entryPoint:"fs_ghost",targets:[{format:t.format,blend:fi}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:i,depthWriteEnabled:!1,depthCompare:"greater"},multisample:{count:r}}),wallOpaque:c(!1),wallBlend:c(!0)}}function jc(t,e=t.sampleCount||1){let r=zc(t.device);return{device:t.device,depthFormat:t.depthFormat,stencil:t.stencil,samples:e,layout:r.layout,module:r.module}}function Gc(t,e=t.sampleCount||1){return`${t.format}|${e}|${t.depthFormat}|${t.stencil?1:0}`}function Kc(t){let e=Lp.get(t);return e||(e=new Map,Lp.set(t,e)),e}function Dc(t,e=t.sampleCount||1){return Kc(t.device).get(Gc(t,e))?.ready||null}function jp(t,e,r=t.sampleCount||1){let s=Kc(t.device),n=Gc(t,r);return s.get(n)?.ready||s.set(n,{ready:e,promise:Promise.resolve(e)}),e}function ui(t,e,r,s){let n=t.device.createPipelineLayout({bindGroupLayouts:[t.layout]}),a=(o,c,l,d,u=[],b=!1,g="none")=>{let p=ba[d],f={format:t.depthFormat,depthWriteEnabled:p.depth,depthCompare:p.depth||p.depthTest?"greater":"always"};return t.stencil&&Object.assign(f,{stencilFront:p.face,stencilBack:p.face,stencilReadMask:p.read,stencilWriteMask:p.write}),s({label:`analytic-${o}${r?"-pick":""}`,layout:n,vertex:{module:t.module,entryPoint:c,buffers:u},fragment:{module:t.module,entryPoint:r?`${l}_pick`:l,...r?{}:{constants:{SAMPLES:t.samples}},targets:[{format:e,writeMask:p.color?GPUColorWrite.ALL:0,...b&&!r?{blend:fi}:{}}]},primitive:{topology:"triangle-list",cullMode:g},depthStencil:f,multisample:{count:r?1:t.samples}})},i=[{arrayStride:8,attributes:[{shaderLocation:0,offset:0,format:"float32x2"}]}];return{shapeMask:a("shape-mask","vs_shape","fs_shape_mask","shapeMask"),shapeAdd:a("shape","vs_shape","fs_shape","shapeAdd"),fan:a("fan","vs_fan","fs_plain_mask","fan",i),coverSubtract:a("cover-subtract","vs_cover","fs_plain_mask","coverSubtract"),coverMark:a("cover-mark","vs_cover","fs_plain_mask","coverMark"),coverAdd:a("cover","vs_cover","fs_cover","coverAdd"),coverClear:a("cover-clear","vs_cover","fs_plain_mask","coverClear"),clear:a("clear","vs_clear","fs_plain_mask","clear"),regionWall:a("region-wall","vs_region_wall","fs_region_wall","solid"),skirt:a("skirt","vs_skirt","fs_skirt","solid"),...r?{}:{shapeLay:a("shape-lay","vs_shape","fs_shape_mask","shapeLay"),coverLay:a("cover-lay","vs_cover","fs_cover_mask","coverLay"),shapeBlend:a("shape-blend","vs_shape","fs_shape","shapeBlend",[],!0),coverBlend:a("cover-blend","vs_cover","fs_cover","coverBlend",[],!0),tintCovered:a("tint-covered","vs_clear","fs_tint_covered","tintCovered",[],!0),tintPlain:a("tint-plain","vs_clear","fs_tint_plain","tintPlain",[],!0),footShape:a("foot-shape","vs_shape","fs_shape_mask","footShape"),footCover:a("foot-cover","vs_cover","fs_cover_mask","footCover"),tintHigh:a("tint-high","vs_clear","fs_tint_covered","tintHigh",[],!0),tintHighCopper:a("tint-high-copper","vs_clear","fs_tint_covered","tintHighCopper",[],!0),tintLow:a("tint-low","vs_clear","fs_tint_plain","tintLow",[],!0),regionStep:a("region-step","vs_region_step","fs_region_step","coat"),step:a("step","vs_step","fs_step","coat"),clearLay:a("clear-lay","vs_clear","fs_plain_mask","clearLay"),clearFoot:a("clear-foot","vs_clear","fs_plain_mask","clearFoot"),shapeOnFoot:a("shape-on-foot","vs_shape","fs_shape","shapeOnFoot",[],!0),shapeOffFoot:a("shape-off-foot","vs_shape","fs_shape","shapeOffFoot",[],!0),coverOnFoot:a("cover-on-foot","vs_cover","fs_cover","coverOnFoot",[],!0),coverOffFoot:a("cover-off-foot","vs_cover","fs_cover","coverOffFoot",[],!0)}}}var gr=class t{constructor(e){this.renderer=e,this.device=e.device,this.stencil=e.stencil,this.samples=e.sampleCount||1,this.slices=[],this.skin=null,this.eye=null,this.viewMatrix=null,this.extent=null,this.overlay={mode:0,range:[0,1]};let r=zc(this.device);this.layout=r.layout,this.module=r.module,this.boardClip=null,this.emptyClip=this.device.createTexture({label:"analytic-clip-none",size:[1,1],format:"r8uint",usage:GPUTextureUsage.TEXTURE_BINDING}),this.palette=this.device.createBuffer({label:"analytic-palette",size:8208,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.style=Ec(Rr),this.writePalette();let s=Dc(e);this.pipelines=s||jp(e,{color:this.makePipelines(e.format,!1),pick:this.makePipelines("rg32uint",!0),aux:di(e,n=>this.device.createRenderPipeline(n))}),this.emptyValues=this.buffer(new Float32Array([3e38]),GPUBufferUsage.STORAGE,"analytic-values-empty"),this.valuesBuffer=this.emptyValues,this.emptyField=this.fieldTexture(1,1,new Float32Array([3e38])),this.uniformScratch=new ArrayBuffer(256),this.uniformF32=new Float32Array(this.uniformScratch),this.uniformU32=new Uint32Array(this.uniformScratch),this.layerOffsetsScratch=new Float32Array(256),this.lastLayerOffsets=new Float32Array(256),this.layerOffsetsUploaded=!1,this._lastViewMatrix=null,this._lastViewLayerOffsets=null,this._lastViewContext=null,this._frameCopperLooks=null,this._frameBoardLooks=null,this._wallPixelsMatrix=null,this._wallPixelsCache=new Map,this._frustumPlanes=null,this._liftMin=0,this._liftMax=0,this._lodRadiusPx=0,this.faintBySamples=new Map,this.netsBuffer=this.buffer(new Uint32Array(1),GPUBufferUsage.STORAGE,"analytic-nets"),this.fieldCache=new Uc(Kk),this.makeBarrelPipelines(),this.drawnLayers=new Uint32Array(256),this.drawnLayersBuffer=null,this.arrowLayout=null,this.arrowPipeline=null,this.arrows=null}globals(){return this.renderer.analyticGlobalBuffer||this.renderer.globalBuffer}ensureArrowPipeline(){if(this.arrowPipeline)return;this.arrowLayout=this.device.createBindGroupLayout({label:"analytic-arrows",entries:[{binding:0,visibility:GPUShaderStage.VERTEX,buffer:{type:"uniform"}},{binding:1,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:2,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}},{binding:3,visibility:GPUShaderStage.FRAGMENT,buffer:{type:"uniform"}},{binding:4,visibility:GPUShaderStage.VERTEX,buffer:{type:"read-only-storage"}}]}),this.drawnLayersBuffer=this.buffer(this.drawnLayers,GPUBufferUsage.STORAGE,"analytic-drawn-layers");let e=this.device.createShaderModule({label:"analytic-arrows",code:Ef});this.arrowPipeline=this.device.createRenderPipeline({label:"analytic-arrow",layout:this.device.createPipelineLayout({bindGroupLayouts:[this.arrowLayout]}),vertex:{module:e,entryPoint:"vs_arrow"},fragment:{module:e,entryPoint:"fs_arrow",targets:[{format:this.renderer.format,blend:fi}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:this.renderer.depthFormat,depthWriteEnabled:!1,depthCompare:"greater-equal"},multisample:{count:this.samples}})}writePalette(){let e=new Float32Array(8208/4);e.set(Xr(this.style.fieldColormap,pt),0),e.set(Xr(this.style.arrowColormap,pt),pt*4),e.set(this.style.arrowOutline,2*pt*4),this.device.queue.writeBuffer(this.palette,0,e),this.renderer.invalidate?.()}setStyle(e){return this.style=Ec(e,this.style),this.writePalette(),this.style}setArrows(e){this.arrows?.buffer.destroy(),this.arrows=e?.count?{buffer:this.buffer(new Uint8Array(e.data),GPUBufferUsage.STORAGE,"analytic-arrows"),count:e.count}:null,this.arrows&&(this.ensureArrowPipeline(),this.arrows.bindGroup=this.device.createBindGroup({layout:this.arrowLayout,entries:[{binding:0,resource:{buffer:this.globals()}},{binding:1,resource:{buffer:this.arrows.buffer}},{binding:2,resource:{buffer:this.layerOffsets}},{binding:3,resource:{buffer:this.palette}},{binding:4,resource:{buffer:this.drawnLayersBuffer}}]})),this.renderer.invalidate?.()}encodeArrows(e){return this.arrows?(this.device.queue.writeBuffer(this.drawnLayersBuffer,0,this.drawnLayers),e.setPipeline(this.arrowPipeline),e.setBindGroup(0,this.arrows.bindGroup),e.draw(9,2*this.arrows.count),1):0}makeBarrelPipelines(){this.barrelLayout=Up(this.device).barrelLayout;let e=this.pipelines.aux||di(this.renderer,r=>this.device.createRenderPipeline(r),this.samples);this.pipelines.aux=e,this.barrelPipelines={color:e.barrelColor,lod:e.barrelLod,pick:e.barrelPick},this.ghostPipeline=e.ghost,this.barrelView=this.device.createBuffer({label:"analytic-barrel-view",size:Jo,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.layerOffsets=this.device.createBuffer({label:"analytic-layer-offsets",size:256*4,usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST}),this.viewScratch=new ArrayBuffer(Jo),this.viewF32=new Float32Array(this.viewScratch),this.viewU32=new Uint32Array(this.viewScratch),this.barrels=null,this.wallPipelines={opaque:e.wallOpaque,blend:e.wallBlend},this.walls=null}activeSet(e=this.renderer?.activeSampleCount||this.samples){if(!this.renderer||e===this.samples)return this.pipelines;let r=Dc(this.renderer,e);return r||jp(this.renderer,{color:this.makePipelines(this.renderer.format,!1,e),pick:this.pipelines.pick,aux:di(this.renderer,s=>this.device.createRenderPipeline(s),e)},e)}setWalls({data:e,count:r}){this.walls?.buffer.destroy(),this.walls=r?{buffer:this.buffer(new Uint8Array(e),GPUBufferUsage.STORAGE,"analytic-walls"),count:r,bindGroup:null}:null,this.walls&&(this.walls.bindGroup=this.wallBindGroup()),this.renderer.invalidate?.()}wallBindGroup(){return this.device.createBindGroup({layout:this.barrelLayout,entries:[{binding:0,resource:{buffer:this.globals()}},{binding:1,resource:{buffer:this.barrelView}},{binding:2,resource:{buffer:this.walls.buffer}},{binding:3,resource:{buffer:this.valuesBuffer}},{binding:4,resource:{buffer:this.layerOffsets}},{binding:5,resource:{buffer:this.netsBuffer}},{binding:6,resource:{buffer:this.renderer.netMaskBuffer}},{binding:7,resource:{buffer:this.palette}}]})}encodeWalls(e,r){if(!this.walls)return 0;let s=this.activeSet().aux;return e.setPipeline(r?s.wallBlend:s.wallOpaque),e.setBindGroup(0,this.walls.bindGroup),e.draw(6,this.walls.count),1}writeView(e,r,s={}){if(e&&e===this._lastViewMatrix&&r===this._lastViewLayerOffsets&&s===this._lastViewContext)return;this._lastViewMatrix=e,this._lastViewLayerOffsets=r,this._lastViewContext=s;let n=this.layerOffsetsScratch||(this.layerOffsetsScratch=new Float32Array(256));if(n.fill(0),r){let E=Math.min(256,r.length||0);for(let T=0;T<E;T+=1)n[T]=r[T]||0}let a=!this.layerOffsetsUploaded;if(!a){for(let E=0;E<256;E+=1)if(n[E]!==this.lastLayerOffsets[E]){a=!0;break}}a&&(this.lastLayerOffsets.set(n),this.layerOffsetsUploaded=!0,this.device.queue.writeBuffer(this.layerOffsets,0,n));let i=this.viewF32||(this.viewF32=new Float32Array(this.viewScratch)),o=this.viewU32||(this.viewU32=new Uint32Array(this.viewScratch));i.fill(0),this.eye=Jk(e),this.viewMatrix=e,this._frustumPlanes=la(e),this._wallPixelsMatrix=null,this._wallPixelsCache?.clear();let c=0,l=0;if(r){let E=Math.min(256,r.length||0);for(let T=0;T<E;T+=1){let A=r[T]||0;A<c&&(c=A),A>l&&(l=A)}}this._liftMin=c,this._liftMax=l,i.set(this.eye,0);let d=this.renderer.barrelColor||[.55,.35,.16,1];i.set(d,4);let u=this._frameBoardLooks||this.boardLooks(),b=this.laminateColor()||u.substrate?.color||[.3,.32,.25,1],g=(s.boardOpacity??1)*(.15+.85*(s.assemblyOpacity??1));i[8]=b[0],i[9]=b[1],i[10]=b[2],i[11]=g;let p=this.overlay.mode===1||this.overlay.mode===2&&this.valuesBuffer!==this.emptyValues;o[12]=p?1:0,o[13]=s.isolateNet||s.xray?1:0,o[14]=this.boardShown(s)?1:0,o[15]=this.boardShown(s)&&(s.boardOpacity??1)>=.999&&this.renderer.innerCopperMode!=="all"?1:0,i[16]=this.overlay.range[0],i[17]=this.overlay.range[1];let f=!1;if(r){let E=r.length||0;for(let T=0;T<E;T+=1)if(Math.abs(r[T])>1e-12){f=!0;break}}this.separated=f,o[18]=this.separated?1:0;let m=this.edgePlated?d:b;i[20]=m[0],i[21]=m[1],i[22]=m[2],i[23]=g;let h=u.soldermask?.color||[.06,.16,.11];i[24]=h[0],i[25]=h[1],i[26]=h[2],i[27]=1;let y=this.renderer.canvas,v=y?.height?y.height*.5:0,x=y?.clientHeight>0?Math.max(1,y.height/y.clientHeight):1,M=v>0&&!s.flat?(s.interactive?Hk:Vk)*x:0;this._lodRadiusPx=M,i[28]=v,i[29]=M,i[30]=0,i[31]=0,this.device.queue.writeBuffer(this.barrelView,0,this.viewScratch)}setBarrels({data:e,count:r,skipped:s=0}){if(this.barrels?.buffer.destroy(),!r){this.barrels=null,this.renderer.invalidate?.();return}let n=Wk(e,r);this.barrels={buffer:this.buffer(new Uint8Array(n.data),GPUBufferUsage.STORAGE,"analytic-barrels"),count:r,skipped:s,tiles:n.tiles,bindGroup:null},this.barrels.bindGroup=this.barrelBindGroup(),this.renderer.invalidate?.()}hasBarrels(){return!!this.barrels}barrelBindGroup(){return this.device.createBindGroup({layout:this.barrelLayout,entries:[{binding:0,resource:{buffer:this.globals()}},{binding:1,resource:{buffer:this.barrelView}},{binding:2,resource:{buffer:this.barrels.buffer}},{binding:3,resource:{buffer:this.valuesBuffer}},{binding:4,resource:{buffer:this.layerOffsets}},{binding:5,resource:{buffer:this.netsBuffer}},{binding:6,resource:{buffer:this.renderer.netMaskBuffer}},{binding:7,resource:{buffer:this.palette}}]})}drawBarrelTiles(e,r,s=!1){let n=this.barrels.tiles,a=s?null:this._frustumPlanes;if(!n||!a){e.draw(r,this.barrels.count);return}let i=this._liftMin||0,o=this._liftMax||0,c=-1,l=0;for(let d=0;d<n.length;d+=1){let u=n[d];li(a,u.x0,u.y0,u.z0+i,u.x1,u.y1,u.z1+o)||(c>=0&&c+l===u.first?l+=u.count:(l>0&&e.draw(r,l,0,c),c=u.first,l=u.count))}l>0&&e.draw(r,l,0,c)}encodeBarrels(e,r,s,n=!1){if(!this.barrels||!n&&this.bodyOnly(this.context||{}))return 0;s&&this.writeView(s,r,this.context);let a=this.activeSet().aux;return e.setBindGroup(0,this.barrels.bindGroup),!n&&this._lodRadiusPx>0&&a.barrelLod&&(e.setPipeline(a.barrelLod),this.drawBarrelTiles(e,Qo,!1)),e.setPipeline(n?a.barrelPick:a.barrelColor),this.drawBarrelTiles(e,36,n),1}encodeGhostBarrels(e){return!this.barrels||!this.separated?0:(e.setPipeline(this.activeSet().aux.ghost),e.setBindGroup(0,this.barrels.bindGroup),this.drawBarrelTiles(e,Qo,!1),1)}buffer(e,r,s){let n=Math.max(16,Math.ceil(e.byteLength/4)*4),a=this.device.createBuffer({label:s,size:n,usage:r|GPUBufferUsage.COPY_DST});return e.byteLength&&this.device.queue.writeBuffer(a,0,e),a}fieldTexture(e,r,s){let n=this.device.createTexture({label:"analytic-field",size:[e,r],format:"r32float",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});return this.device.queue.writeTexture({texture:n},s,{bytesPerRow:e*4},[e,r]),n}makePipelines(e,r,s=this.samples){return ui(jc(this.renderer,s),e,r,n=>this.device.createRenderPipeline(n))}static hasCachedPipelines(e,r=e.sampleCount||1){return!!Dc(e,r)}static prewarm(e,r=e.sampleCount||1){let s=Gc(e,r),n=Kc(e.device),a=n.get(s);if(a)return a.promise;let i=jc(e,r),o=d=>e.device.createRenderPipelineAsync(d),c=async d=>Object.fromEntries(await Promise.all(Object.entries(d).map(async([u,b])=>[u,await b]))),l={ready:null,promise:null};return l.promise=Promise.all([c(ui(i,e.format,!1,o)),r===(e.sampleCount||1)?c(ui(i,"rg32uint",!0,o)):Promise.resolve(null),c(di(e,o,r))]).then(([d,u,b])=>(l.ready={color:d,pick:u,aux:b},l.ready)).catch(()=>(n.delete(s),null)),n.set(s,l),r>1&&t.prewarm(e,1),l.promise}setSlices(e){this.releaseSlices();let r=new Map;this.slices=e.map(c=>this.uploadSlice(c,r));let s=new Map;for(let c of this.slices)if((c.role===void 0||c.role==="copper")&&c.zTop!==void 0&&c.zBottom!==void 0){let l=s.get(c.layerId)||0;l|=c.faceDown?2:1,s.set(c.layerId,l)}for(let c of this.slices)(c.role===void 0||c.role==="copper")&&s.get(c.layerId)===3&&(c.pairedSlab=!0);this.makePlainSlabs(r),this.residency=[...r.values()],this.makeTwins();let n=e.map(c=>c.z),a=e.flatMap(c=>[c.bounds[0],c.bounds[2]]),i=e.flatMap(c=>[c.bounds[1],c.bounds[3]]);this.extent=e.length?[[Math.min(...a)/1e3,-Math.max(...i)/1e3,Math.min(...n)],[Math.max(...a)/1e3,-Math.min(...i)/1e3,Math.max(...n)]]:null;let o=e.filter(c=>c.skin);this.skin=o.length===2?{top:Math.max(...o.map(c=>c.z)),bottom:Math.min(...o.map(c=>c.z))}:null,this.renderer.invalidate?.()}makeTwins(){this.twinBuffers?.forEach(r=>r.destroy()),this.twinBuffers=[];let e=(r,s)=>{let n={...r,...s,residency:null,uniform:this.device.createBuffer({label:`analytic-twin-${r.key}`,size:256,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),field:null};return n.bindGroup=this.bindGroup(n),n};this.twins=new Map;for(let r of this.slices){if(r.zLow===void 0||r.role!=="mask"&&r.role!=="silk")continue;let s={low:e(r,{z:r.zLow})},n=r.role==="mask"&&this.slices.find(a=>a.role==="copper"&&a.mark&&a.faceDown===r.faceDown);if(n){let a=this.uploadOpenings(n,r,r.step),i=r.faceDown?n.zTop:n.zBottom;s.foot=e(n,{role:"footprint",z:r.z,dilate:jk,mark:!1,walls:!1,zTop:Math.max(r.z,i),zBottom:Math.min(r.z,i),...a})}this.twins.set(r,s)}}uploadOpenings(e,r,s=null){let n=s||Sp(e.lowered,r.lowered),a=this.uploadEdges(n,`${e.key}-step`),i=this.buffer(n.shapes,GPUBufferUsage.STORAGE,`analytic-step-shapes-${e.key}`);return this.twinBuffers.push(i,a.edges,a.cuts),{...a,shapes:i,subtractShapeTiles:null,addShapeTiles:null}}uploadSlice(e,r=new Map){let{lowered:s}=e,n=r.get(s);n||(n={lowered:s,key:e.key,prepared:this.prepareSlice(s),buffers:null,users:[],deferred:!0,lastUsed:0},r.set(s,n)),Pk(e)||(n.deferred=!1);let{batches:a,subtractShapeTiles:i,addShapeTiles:o,edges:c}=n.prepared,l={...e,residency:n,batches:a,subtractShapeTiles:i,addShapeTiles:o,regionEdges:c.regionEdges,skirtEdges:c.skirtEdges,regionTiles:c.regionTiles,skirtTiles:c.skirtTiles,uniform:this.device.createBuffer({label:`analytic-slice-${e.key}`,size:256,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),shapeCount:s.shapes.length/20,subtractShapes:s.subtractShapes,field:null};return n.users.push(l),n.buffers||!n.deferred?this.makeResident(n):l.bindGroup=null,l}prepareSlice(e){let r=[],s=e.fanVertices,n=!1;for(let g=0;g<e.batches.length;g+=5){let[p,f,m,h,y]=e.batches.subarray(g,g+5),v=null;s.length&&m>=Dp&&m%3===0&&(n||(s=new Float32Array(e.fanVertices),n=!0),v=Xk(e.fanVertices,s,f,m)),r.push({subtract:p===1,firstVertex:f,vertexCount:m,firstCover:h,coverCount:y,tiles:v})}let a=e.shapes.length/20,i=e.subtractShapes||0,o=a-i,c=e.shapes,l=null,d=null,u=null,b=null;return(i>=cn||o>=cn)&&(c=new Uint32Array(e.shapes),i>=cn&&(u=new Uint32Array(i),l=Pp(e.shapes,c,0,i,u),l||(u=null)),o>=cn&&(b=new Uint32Array(o),d=Pp(e.shapes,c,i,o,b),d||(b=null))),{batches:r,shapeWords:c,subtractShapeTiles:l,addShapeTiles:d,fanData:s,edges:this.prepareEdges(e,{subMap:u,addMap:b,addCount:o})}}makeResident(e){if(!e.buffers){let{lowered:r,key:s,prepared:n}=e,a=GPUBufferUsage.STORAGE;e.buffers={shapes:this.buffer(n.shapeWords,a,`analytic-shapes-${s}`),covers:this.buffer(r.covers,a,`analytic-covers-${s}`),fans:n.fanData.length?this.buffer(n.fanData,GPUBufferUsage.VERTEX,`analytic-fans-${s}`):null,edges:this.buffer(n.edges.words,a,`analytic-edges-${s}`),cuts:this.buffer(n.edges.cuts,a,`analytic-cuts-${s}`)},e.deferred||(e.prepared={...n,shapeWords:null,fanData:null,edges:{...n.edges,words:null,cuts:null}})}for(let r of e.users)r.shapes!==e.buffers.shapes&&(Object.assign(r,e.buffers),r.bindGroup=this.bindGroup(r))}resident(e){let{residency:r}=e;r&&(r.lastUsed=performance.now(),(!r.buffers||e.shapes!==r.buffers.shapes)&&this.makeResident(r))}releaseIdle(e=performance.now()){for(let r of this.residency||[])if(!(!r.deferred||!r.buffers||e-r.lastUsed<Ok)){for(let s of Np)r.buffers[s]?.destroy();r.buffers=null;for(let s of r.users){for(let a of Np)s[a]=null;s.bindGroup=null;let n=this.onTopTwins?.get(s);n&&(n.uniform.destroy(),this.onTopTwins.delete(s))}}}uploadEdges(e,r,s={}){let{words:n,cuts:a,...i}=this.prepareEdges(e,s);return{...i,edges:this.buffer(n,GPUBufferUsage.STORAGE,`analytic-edges-${r}`),cuts:this.buffer(a,GPUBufferUsage.STORAGE,`analytic-cuts-${r}`)}}prepareEdges(e,{subMap:r=null,addMap:s=null,addCount:n=0}={}){let{edgeWords:a,cutWords:i,regionEdges:o,skirtEdges:c}=Fc(e),l=a,d=null,u=null;if((o>=on||c>=on||!!(s&&c>0))&&(l=new Uint32Array(a),o>=on&&(d=Op(a,l,0,o)),c>=on&&(u=Op(a,l,o,c)),s&&c>0))for(let p=o;p<o+c;p+=1){let f=l[p*7+4];if(f&1073741824){let m=f&-1073741825;m<s.length&&(l[p*7+4]=(1073741824|s[m])>>>0)}}let g=i;if((r||s)&&i.length>0){let p=e.shapeCuts?e.shapeCuts.length:n>0&&i.length>=n*2&&i[0]>=n*2?n*2:0;if(s&&p===n*2||r&&i.length>p){if(g=new Uint32Array(i),s&&p===n*2)for(let f=0;f<n;f+=1){let m=s[f];g[m*2]=i[f*2],g[m*2+1]=i[f*2+1]}if(r)for(let f=p;f<g.length;f+=1){let m=i[f];m<r.length&&(g[f]=r[m])}}}return{words:l,cuts:g,regionEdges:o,skirtEdges:c,regionTiles:d,skirtTiles:u}}bindGroup(e){return e.shapes?this.device.createBindGroup({layout:this.layout,entries:[{binding:0,resource:{buffer:this.globals()}},{binding:1,resource:{buffer:e.uniform}},{binding:2,resource:{buffer:e.shapes}},{binding:3,resource:{buffer:e.covers}},{binding:4,resource:{buffer:this.valuesBuffer}},{binding:5,resource:(e.field?.texture||this.emptyField).createView()},{binding:6,resource:{buffer:this.netsBuffer}},{binding:7,resource:{buffer:this.renderer.netMaskBuffer}},{binding:8,resource:{buffer:e.edges}},{binding:9,resource:{buffer:e.cuts}},{binding:10,resource:{buffer:this.palette}},{binding:11,resource:(this.boardClip?.texture||this.emptyClip).createView()}]}):null}setBoardClipMask(e){if(!e)return this.setBoardClip(null),null;let{data:r,width:s,height:n}=$k(e),a=[e.originMm[0]-e.pitchMm,e.originMm[1]-e.pitchMm],i=Math.ceil(s/256)*256,o=i===s?r:new Uint8Array(i*n);if(o!==r)for(let l=0;l<n;l+=1)o.set(r.subarray(l*s,(l+1)*s),l*i);let c=this.device.createTexture({label:"analytic-clip",size:[s,n],format:"r8uint",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST});return this.device.queue.writeTexture({texture:c},o,{bytesPerRow:i},[s,n]),this.setBoardClip({texture:c,originMm:a,pitchMm:e.pitchMm,width:s,height:n}),this.boardClip}setBoardClip(e){this.boardClip&&this.boardClip!==e&&this.boardClip.texture.destroy(),this.boardClip=e;for(let r of this.slices)r.bindGroup=this.bindGroup(r),r.plain&&(r.plain.bindGroup=this.bindGroup(r.plain));this.renderer.invalidate?.()}coversLayer(e){return this.slices.some(r=>r.role!==void 0?r.role==="copper"&&r.layerId===Number(e):r.layerId===Number(e))}coversRole(e){let r={substrate:"dielectric",soldermask:"mask",silkscreen:"silk",paste:"paste"}[e];return!!r&&this.slices.some(s=>s.role===r)}setOperationValues(e,r){this.clearOverlay(),this.valuesBuffer=this.buffer(Lc(e),GPUBufferUsage.STORAGE,"analytic-values"),this.overlay={mode:1,range:r},this.rebind()}setFieldRasters(e,r,s=null){this.clearOverlay(!1),s&&(this.valuesBuffer=this.buffer(Lc(s),GPUBufferUsage.STORAGE,"analytic-values"));for(let n of this.slices){let a=e.get(n.key);if(!a)continue;let i=this.fieldCache.texture(a,()=>this.fieldTexture(a.width,a.height,Lc(a.values)));n.field={...a,texture:i}}this.fieldCache.trim(),this.overlay={mode:2,range:r},this.rebind()}clearOverlay(e=!0){this.valuesBuffer!==this.emptyValues&&this.valuesBuffer.destroy(),this.valuesBuffer=this.emptyValues;for(let r of this.slices)r.field=null;this.overlay={mode:0,range:[0,1]},e&&this.rebind()}setOperationNets(e){this.operationNets=e,this.litIndex=null,this.netsBuffer.destroy(),this.netsBuffer=this.buffer(e.length?e:new Uint32Array(1),GPUBufferUsage.STORAGE,"analytic-nets"),this.rebind()}rebind(){for(let e of this.onTopTwins?.values()||[])e.uniform.destroy();this.onTopTwins=null,this.boundNetMask=this.renderer.netMaskBuffer;for(let e of this.slices)e.bindGroup=this.bindGroup(e),e.plain&&(e.plain.bindGroup=this.bindGroup(e.plain));for(let e of this.twins?.values()||[])for(let r of Object.values(e))r.bindGroup=this.bindGroup(r);this.barrels&&(this.barrels.bindGroup=this.barrelBindGroup()),this.walls&&(this.walls.bindGroup=this.wallBindGroup()),this.renderer.invalidate?.()}writeSlice(e,r,s=null){let n=this.uniformF32||(this.uniformF32=new Float32Array(this.uniformScratch)),a=this.uniformU32||(this.uniformU32=new Uint32Array(this.uniformScratch));n.fill(0);let i=s?.color||e.color;n[0]=i[0],n[1]=i[1],n[2]=i[2],n[3]=i.length>3?i[3]:1;let o=e.offsetLayers,c=o?o[0]:e.layerId,l=o?o[1]:e.layerId;n[4]=e.z+.5*((r?.[c]||0)+(r?.[l]||0));let d=this.context?.flat?.get(e.layerId);d&&(n[4]=e.z-d.z,n[44]=d.offset[0]||0,n[45]=d.offset[1]||0);let u=e.role===void 0||e.role==="copper";a[5]=u?this.overlay.mode:0;let g=(this.context||{}).isolateNet||!e.outer&&this.renderer.innerCopperMode==="lit";a[7]=u?2|(g?1:0):0;let p=u?e.field:null;if(a[6]=p?1:0,p){n[8]=p.originMm[0],n[9]=p.originMm[1];let h=p.pitchMm,y=Array.isArray(h);n[10]=y?h[0]:h,n[11]=y?h[1]:h,a[12]=p.width,a[13]=p.height}n[16]=this.overlay.range[0],n[17]=this.overlay.range[1];let f=e.bounds;if(n[20]=f[0],n[21]=f[1],n[22]=f[2],n[23]=f[3],n[24]=s?.metallic??0,n[25]=s?.roughness??.72,n[26]=e.faceDown??e.bottom?-1:1,n[27]=u?1:0,e.zTop!==void 0){let h=n[4]-e.z;n[28]=e.zBottom+h,n[29]=e.zTop+h}a[30]=e.subtractShapes||0,n[31]=e.dilate||0,this.eye&&(n[32]=this.eye[0],n[33]=this.eye[1],n[34]=this.eye[2],n[35]=this.eye[3]);let m=e.role!=="dielectric"?this.boardClip:null;m&&(n[36]=m.originMm[0],n[37]=m.originMm[1],n[38]=m.pitchMm,n[39]=m.pitchMm,a[40]=m.width,a[41]=m.height,a[42]=1),this.device.queue.writeBuffer(e.uniform,0,this.uniformScratch)}copperLooks(){let e=new Map;for(let r of this.renderer.entries||[]){let s=Number(r.layerId);if(r.kind!=="copper"||e.has(s))continue;let n=r.color||r.material?.baseColor;e.set(s,{color:n&&n.length<4?[...n,1]:n,metallic:r.material?.metallic||0,roughness:r.material?.roughness??.72})}for(let[r,s]of this.renderer.copperColors||[])e.has(r)||e.set(r,{color:s.length<4?[...s,1]:s,metallic:0,roughness:.72});return e}boardLooks(){let e={};for(let r of this.renderer.entries||[]){if(r.kind!=="board"||e[r.boardRole])continue;let s=r.color||r.material?.baseColor;e[r.boardRole]={color:s&&s.length<4?[...s,1]:s,metallic:r.material?.metallic||0,roughness:r.material?.roughness??.72}}return zk(e,this.renderer.stackupLooks)}laminateColor(){return this.slices.find(e=>e.role==="dielectric"&&e.color)?.color||null}lookFor(e,r,s,n){if(e.role===void 0||e.role==="copper"){let c=r.get(e.layerId);if(!n.xray||!c)return c;let l=Math.max(1,this.xrayFaces||1);return{...c,metallic:0,color:[...Fk,1-(1-Lk)**(1/l)]}}let a=n.boardOpacity??1,i=(c,l)=>{let d=s[c];if(!d)return null;let u=d.color||[1,1,1,1];return{...d,color:[u[0],u[1],u[2],l(Number.isFinite(u[3])?u[3]:1)]}};if(e.role==="dielectric"){let c=a*(.15+.85*(n.assemblyOpacity??1));return e.color?{...s.substrate||{metallic:0,roughness:.72},color:[...e.color.slice(0,3),c]}:i("substrate",()=>c)}let o=n.assemblyOpacity??1;return e.role==="mask"?i("soldermask",c=>Math.min(c,.72)*a*o):e.role==="silk"?i("silkscreen",c=>Math.min(c,.92)*a*o):i("paste",c=>c)}slabBackFace(e,r){if(!e.pairedSlab||!this.eye)return!1;let[,,s,n]=this.eye;if(n){let a=s/n,i=e.offsetLayers,o=i?i[0]:e.layerId,c=i?i[1]:e.layerId,l=.5*((r?.[o]||0)+(r?.[c]||0));return e.faceDown?a>e.zTop+l:a<e.zBottom+l}return e.faceDown?s<-1e-6:s>1e-6}encodeInto(e,r,s,n=!1,a={}){this.context=a,n||this.releaseIdle(),this.renderer.netMaskBuffer!==this.boundNetMask&&this.rebind();let i=this.copperLooks(),o=this.boardLooks();this._frameCopperLooks=i,this._frameBoardLooks=o,a.matrix&&this.writeView(a.matrix,r,a);let c=this.activeSet(),l=n?this.pipelines.pick:c.color,u=this.boardShown(a)&&(a.boardOpacity??1)>=.999,b=this.bodyOnly(a,n),g=0;if(n||this.drawnLayers.fill(0),b){let m=this.bodyLook(o);for(let h of this.slices)h.role!=="dielectric"||!h.skin||this.behindBoard(h,a)||(this.encodeSlice(e,l,h.plain||h,"opaque",r,m,!1),g+=1);return g+=this.encodeWalls(e,!1),this.stencil&&e.setStencilReference(1),g}let p=this.slices;if(!n&&!a.flat&&this.eye){let[,,m,h]=this.eye;(h?m<0:m>0)&&(p=[...this.slices].reverse())}let f=!n&&!a.flat?new Set:null;for(let m of p){let h=m.role===void 0||m.role==="copper";if((h?s&&!s.has(m.layerId):n||m.role!=="dielectric"||!u)||h&&a.xray&&!n||a.onlySlices&&!a.onlySlices.has(m)||h&&!m.outer&&m.role!==void 0&&this.renderer.innerCopperMode==="none"||m.role==="dielectric"&&!m.skin&&this.renderer.innerCopperMode!=="all"||this.behindBoard(m,a)||!n&&!a.flat&&!a.onlySlices&&h&&this.slabBackFace(m,r))continue;let y=!n&&!a.flat&&(m.walls||h&&m.pairedSlab)&&(!f||!f.has(m.layerId));this.encodeSlice(e,l,m,"opaque",r,this.lookFor(m,i,o,a),y),y&&f&&f.add(m.layerId),!n&&h&&(m.face===(m.bottom?"bottom":"top")||m.pairedSlab)&&(this.drawnLayers[m.layerId]=1),g+=1}return u&&!n&&(g+=this.encodeWalls(e,!1)),this.stencil&&e.setStencilReference(1),g}bodyOnly(e,r=!1){return!!e.bodyOnly&&!r&&!e.flat&&!e.xray&&!e.onlySlices&&this.boardShown(e)&&(e.boardOpacity??1)>=.999&&!this.separated}bodyLook(e){let r=e.substrate||{metallic:0,roughness:.72,color:[...(this.laminateColor()||[.3,.3,.25]).slice(0,3),1]},s=e.soldermask,n=r.color||[.3,.3,.25,1];if(!s?.color)return{...r,color:[n[0],n[1],n[2],1]};let a=Math.min(Number.isFinite(s.color[3])?s.color[3]:1,.72),i=o=>s.color[o]*a+n[o]*(1-a);return{...s,color:[i(0),i(1),i(2),1]}}copperWeight(){if(this._copperWeight!=null)return this._copperWeight;let e=0;for(let r of this.slices)if(r.role===void 0||r.role==="copper"?r.outer||r.role===void 0:r.role==="mask"){for(let n of r.batches||[])e+=n.vertexCount+6*n.coverCount;e+=6*(r.shapeCount||0)}return this._copperWeight=e,e}layerZ(e){let r=this.slices.filter(s=>(s.role===void 0||s.role==="copper")&&s.layerId===e).map(s=>s.z);return r.length?(Math.min(...r)+Math.max(...r))/2:null}boardShown(e){return(e.showBoard??!0)&&!e.panelLayer}behindBoard(e,r){if(!this.skin||!this.eye||this.renderer.innerCopperMode==="all"||!this.boardShown(r)||(r.boardOpacity??1)<.999)return!1;let[,,s,n]=this.eye,a=n?s>this.skin.top:s<0,i=n?s<this.skin.bottom:s>0;return e.faceDown?a:i}encodeBlended(e,r,s,n={}){if(!this.stencil)return 0;this.context=n;let a=n===this._lastViewContext&&this._frameCopperLooks?this._frameCopperLooks:this.copperLooks(),i=n===this._lastViewContext&&this._frameBoardLooks?this._frameBoardLooks:this.boardLooks();if(this.bodyOnly(n))return 0;let o=this.boardShown(n),c=o&&(n.boardOpacity??1)<.999,l=0,d=n.xray?this.faintPipelines():this.activeSet().color,u=(f,m)=>{this.behindBoard(f,n)||(this.encodeSlice(e,d,f,m,r,this.lookFor(f,a,i,n)),l+=1)};for(let f of this.slices)c&&f.role==="dielectric"&&(!n.xray||f.skin)&&u(f,"blend");if(c&&(l+=this.encodeWalls(e,!0)),n.xray){let f=this.copperBackToFront(s,{oneFace:!0});this.xrayFaces=f.length;for(let m of f)u(m,"blend");return e.setStencilReference(1),l}let b=o&&(n.assemblyOpacity??1)>.01,g=f=>!Uk(n.hiddenBoardLayers,f),p=new Set;for(let f of this.slices){if(f.role!=="mask"||!b||!g(f)||this.behindBoard(f,n))continue;let m=this.twins.get(f);if(!m?.foot||n.interactive){u(f,"mask");continue}let h=this.slices.filter(y=>y.role==="silk"&&y.faceDown===f.faceDown&&g(y)&&!this.behindBoard(y,n));for(let y of h)p.add(y);l+=this.encodeConformal(e,f,m,h,r,y=>this.lookFor(y,a,i,n))}for(let f of this.slices)f.role==="paste"&&g(f)&&!n.hidePaste&&!n.panelLayer&&(!s||s.has(f.offsetLayers?.[0]))&&u(f,"blend");for(let f of this.slices)f.role==="silk"&&b&&g(f)&&!p.has(f)&&u(f,"blend");return e.setStencilReference(1),l}copperBackToFront(e,{oneFace:r=!1,only:s=null}={}){let n=this.slices.filter(d=>(d.role===void 0||d.role==="copper")&&(!e||e.has(d.layerId))&&!(!d.outer&&d.role!==void 0&&this.renderer.innerCopperMode==="none")),[,,a,i]=this.eye||[0,0,1,1],o=n.length?n.reduce((d,u)=>d+u.z,0)/n.length:0,c=i?a>o:a<0,l=c?"top":"bottom";return n.filter(d=>(!r||!d.face||d.face===l||!n.some(u=>u!==d&&u.layerId===d.layerId&&u.face===l))&&(!s||s.has(d))).sort((d,u)=>c?d.z-u.z:u.z-d.z)}netIndex(){if(this.litIndex)return this.litIndex;let e=new Map,r=new Map,s=this.operationNets||[],n=(a,i,o,c,l,d)=>{if(!a)return;let u=e.get(a);u||e.set(a,u=new Set),u.add(i);let b=r.get(a);b?(b[0]=Math.min(b[0],o,l),b[1]=Math.min(b[1],c,d),b[2]=Math.max(b[2],o,l),b[3]=Math.max(b[3],c,d)):r.set(a,[Math.min(o,l),Math.min(c,d),Math.max(o,l),Math.max(c,d)])};for(let a of this.slices){if(!(a.role===void 0||a.role==="copper")||!a.lowered)continue;let{shapes:i,covers:o}=a.lowered,c=new Uint32Array(i.buffer,i.byteOffset,i.byteLength/4),l=new Float32Array(i.buffer,i.byteOffset,i.byteLength/4);for(let b=0;b+20<=c.length;b+=20){let g=s[c[b+1]]||0;if(!g)continue;let[p,f,m,h,y,v,x,M,E,T]=[l[b+4],l[b+5],l[b+6],l[b+7],l[b+8],l[b+9],l[b+10],l[b+11],l[b+12],l[b+13]],A=[p*x+f*M,p*E+f*M,p*x+f*T,p*E+f*T],_=[m*x+h*M,m*E+h*M,m*x+h*T,m*E+h*T];n(g,a,Math.min(...A)+y,Math.min(..._)+v,Math.max(...A)+y,Math.max(..._)+v)}let d=new Uint32Array(o.buffer,o.byteOffset,o.byteLength/4),u=new Float32Array(o.buffer,o.byteOffset,o.byteLength/4);for(let b=0;b+6<=d.length;b+=6)n(s[d[b]]||0,a,u[b+2],u[b+3],u[b+4],u[b+5])}return this.litIndex={slices:e,extents:r},this.litIndex}litFacingSlices(e,r=null){return new Set(this.copperBackToFront(r,{oneFace:!0,only:this.litSlices(e)}))}litSlices(e){let{slices:r}=this.netIndex(),s=new Set;for(let n of e)for(let a of r.get(n)||[])s.add(a);return s}litExtent(e,r){let{extents:s}=this.netIndex(),n=null;for(let o of e){let c=s.get(o);c&&(n=n?[Math.min(n[0],c[0]),Math.min(n[1],c[1]),Math.max(n[2],c[2]),Math.max(n[3],c[3])]:[...c])}if(!n)return null;let a=1/0,i=-1/0;for(let o of this.litSlices(e)){let[c,l]=o.offsetLayers||[o.layerId,o.layerId],d=.5*((r?.[c]||0)+(r?.[l]||0));a=Math.min(a,(o.zBottom??o.z)+d),i=Math.max(i,(o.zTop??o.z)+d)}return[n[0]/1e3,-n[3]/1e3,a,n[2]/1e3,-n[1]/1e3,i]}encodeNetOnTop(e,r,s,n={}){if(!this.stencil)return 0;this.context={...n,isolateNet:!0};let a=this.activeSet().color,i=this.copperLooks(),o=0;for(let c of this.copperBackToFront(s,{oneFace:!0,only:n.litNets?this.litSlices(n.litNets):null})){let l=this.onTopTwin(this.drawnSlice(c)),d=i.get(c.layerId),u=this.sliceRect(l,r);u!==null&&(u&&e.setScissorRect(u.x,u.y,u.width,u.height),this.writeSlice(l,r,d),e.setBindGroup(0,l.bindGroup),this.encodeStencilled(e,a,l,"blend",r,!this.context?.flat),u&&e.setScissorRect(this.viewport.x,this.viewport.y,this.viewport.width,this.viewport.height),o+=1)}return e.setStencilReference(1),this.context=n,o}faintPipelines(e=this.renderer?.activeSampleCount||this.samples){let r=this.faintBySamples.get(e);if(!r){let s=new Set(["shapeMask","fan","coverSubtract","shapeBlend","coverBlend","coverClear","clear"]),n=ui(jc(this.renderer,e),this.renderer.format,!1,a=>a);r={};for(let[a,i]of Object.entries(n))s.has(a)&&(r[a]=this.device.createRenderPipeline({...i,label:`${i.label}-faint`,depthStencil:{...i.depthStencil,depthWriteEnabled:!1}}));this.faintBySamples.set(e,r)}return r}onTopTwin(e){this.onTopTwins||=new Map,this.resident(e);let r=this.onTopTwins.get(e);return r||(r={...e,uniform:this.device.createBuffer({label:`analytic-on-top-${e.key}`,size:256,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),field:null},r.bindGroup=this.bindGroup(r),this.onTopTwins.set(e,r)),r}encodeSlice(e,r,s,n,a,i,o=s.walls){let c=this.drawnSlice(s),l=r===this.pipelines.pick?void 0:this.sliceRect(c,a);l!==null&&(l&&e.setScissorRect(l.x,l.y,l.width,l.height),this.encodeSliceIn(e,r,c,n,a,i,o),l&&e.setScissorRect(this.viewport.x,this.viewport.y,this.viewport.width,this.viewport.height))}sliceRect(e,r){let s=this.viewport,n=this.viewMatrix;if(!s||!n||!e.bounds||this.context?.flat)return;let a=e.offsetLayers,i=a?a[0]:e.layerId,o=a?a[1]:e.layerId,c=.5*((r?.[i]||0)+(r?.[o]||0)),l=e.z+c,d=(e.zBottom??e.z)+c,u=(e.zTop??e.z)+c,b=(e.zLow??e.z)+c,g=Math.min(l,d,u,b),p=Math.max(l,d,u,b),f=e.bounds,m=f[0]*.001,h=f[2]*.001,y=-f[1]*.001,v=-f[3]*.001,x=n[0],M=n[1],E=n[3],T=n[4],A=n[5],_=n[7],I=n[8],R=n[9],N=n[11],B=n[12],O=n[13],P=n[15],F=s.x,K=s.y,$=.5*s.width,W=.5*s.height,J=1/0,re=1/0,ee=-1/0,ne=-1/0;for(let Be=0;Be<8;Be+=1){let C=Be&1?h:m,L=Be&2?v:y,j=Be&4?p:g,q=E*C+_*L+N*j+P;if(!(q>1e-9))return;let fe=1/q,me=F+((x*C+T*L+I*j+B)*fe+1)*$,Ce=K+(1-(M*C+A*L+R*j+O)*fe)*W;me<J&&(J=me),me>ee&&(ee=me),Ce<re&&(re=Ce),Ce>ne&&(ne=Ce)}let de=Math.max(F,Math.floor(J-ai)),oe=Math.max(K,Math.floor(re-ai)),he=Math.min(F+s.width,Math.ceil(ee+ai)),Pe=Math.min(K+s.height,Math.ceil(ne+ai));return he<=de||Pe<=oe?null:{x:de,y:oe,width:he-de,height:Pe-oe}}encodeSliceIn(e,r,s,n,a,i,o=s.walls){this.resident(s),this.writeSlice(s,a,i),e.setBindGroup(0,s.bindGroup);let c=r!==this.pipelines.pick&&!this.context?.flat;this.stencil?this.encodeStencilled(e,r,s,n,a,c):this.encodeAddsOnly(e,r,s),n==="opaque"&&o&&this.encodeSlabWalls(e,r,s,a)}drawWallTiles(e,r,s,n,a,i,o,c){let l=this._frustumPlanes,d=o-i;if(!s||!l){if(c>0&&this.wallPixels(d)<c)return;e.draw(r,a,0,n);return}let u=this.viewMatrix,b=this.renderer.canvas,g=this.eye,p=-1,f=0;for(let m=0;m<s.length;m+=1){let h=s[m];li(l,h.x0,h.y0,i,h.x1,h.y1,o)||c>0&&Cp(u,b,g,h.x0,h.y0,i,h.x1,h.y1,o,d)<c||(p>=0&&p+f===h.first?f+=h.count:(f>0&&e.draw(r,f,0,p),p=h.first,f=h.count))}f>0&&e.draw(r,f,0,p)}wallPixels(e){let r=this.viewMatrix,s=this.renderer.canvas;if(!r||!this.extent||!s)return 1/0;if(this._wallPixelsMatrix===r&&this._wallPixelsCache?.has(e))return this._wallPixelsCache.get(e);let[n,a]=this.extent,i=Cp(r,s,this.eye,n[0],n[1],n[2],a[0],a[1],a[2],e);return this._wallPixelsCache&&(this._wallPixelsMatrix!==r&&(this._wallPixelsMatrix=r,this._wallPixelsCache.clear()),this._wallPixelsCache.set(e,i)),i}wallMinPixels(e="region"){let r=this.renderer?.canvas,s=r?.clientHeight>0?Math.max(1,r.height/r.clientHeight):1;return this.context?.interactive?e==="skirt"?Math.max(an,2.5*s):Math.max(an,1.5*s):e==="skirt"?s>1?Math.max(an,.85*s):an:an*s}encodeSlabWalls(e,r,s,n=null){let a=s.offsetLayers,i=a?a[0]:s.layerId,o=a?a[1]:s.layerId,c=.5*((n?.[i]||0)+(n?.[o]||0)),l=(s.zBottom??s.z)+c,d=(s.zTop??s.z)+c,u=d-l,b=this.wallMinPixels("region"),g=this.wallMinPixels("skirt");!s.regionTiles&&!s.skirtTiles&&this.wallPixels(u)<Math.min(b,g)||(this.stencil&&e.setStencilReference(0),s.regionEdges&&Number.isFinite(b)&&(e.setPipeline(r.regionWall),this.drawWallTiles(e,6,s.regionTiles,0,s.regionEdges,l,d,b)),s.skirtEdges&&Number.isFinite(g)&&(e.setPipeline(r.skirt),this.drawWallTiles(e,12,s.skirtTiles,s.regionEdges,s.skirtEdges,l,d,g)))}encodeAddsOnly(e,r,s){let n=s.shapeCount-s.subtractShapes;n&&(e.setPipeline(r.shapeAdd),e.draw(6,n,0,s.subtractShapes))}encodeStencilled(e,r,s,n="opaque",a=null,i=!1){let o=(c,l=ba[c].reference)=>{e.setPipeline(r[c]),e.setStencilReference(l)};this.encodeFill(e,s,o,n,a,i),n==="mask"&&(o("tintCovered"),e.draw(6),o("tintPlain"),e.draw(6)),o("clear"),e.draw(6)}drawShapeTiles(e,r,s,n,a,i){if(!r||!i){e.draw(6,n,0,s);return}let o=-1,c=0;for(let l=0;l<r.length;l+=1){let d=r[l];li(i,d.x0,d.y0,a,d.x1,d.y1,a)||(o>=0&&o+c===d.first?c+=d.count:(c>0&&e.draw(6,c,0,o),o=d.first,c=d.count))}c>0&&e.draw(6,c,0,o)}encodeFill(e,r,s,n,a=null,i=!1){let o=n==="footprint",c=i?this._frustumPlanes:null,l=r.z||0;if(c&&a){let u=r.offsetLayers,b=u?u[0]:r.layerId,g=u?u[1]:r.layerId;l+=.5*((a[b]||0)+(a[g]||0))}r.subtractShapes&&!o&&(s("shapeMask"),this.drawShapeTiles(e,r.subtractShapeTiles,0,r.subtractShapes,l,c)),o||this.encodeBatches(e,r,!0,s,n,a,i);let d=r.shapeCount-r.subtractShapes;d&&(n==="opaque"?s("shapeAdd",r.mark?33:32):s({mask:"shapeLay",blend:"shapeBlend",footprint:"footShape",onFoot:"shapeOnFoot",offFoot:"shapeOffFoot"}[n]),this.drawShapeTiles(e,r.addShapeTiles,r.subtractShapes,d,l,c)),this.encodeBatches(e,r,!1,s,n,a,i)}encodeConformal(e,r,{low:s,foot:n},a,i,o){let c=[r,s,n,...a,...a.map(u=>this.twins.get(u)?.low).filter(Boolean)],l=Yk(c.map(u=>this.sliceRect(u,i)));if(l===null)return 0;l&&e.setScissorRect(l.x,l.y,l.width,l.height);let d=this.encodeConformalIn(e,r,{low:s,foot:n},a,i,o);return l&&e.setScissorRect(this.viewport.x,this.viewport.y,this.viewport.width,this.viewport.height),d}encodeConformalIn(e,r,{low:s,foot:n},a,i,o){let c=this.activeSet().color,l=E=>ba[E==="step"||E==="regionStep"?"coat":E],d=(E,T=l(E).reference)=>{e.setPipeline(c[E]),e.setStencilReference(T)},u=(E,T)=>{this.writeSlice(E,i,T),e.setBindGroup(0,E.bindGroup)},b=o(r),g=!this.context?.flat;u(n,b),this.encodeFill(e,n,d,"footprint",i,g),u(r,b),this.encodeFill(e,r,d,"mask",i,g),d("tintHigh"),e.draw(6),e.setBindGroup(0,n.bindGroup);let p=n.offsetLayers,f=p?p[0]:n.layerId,m=p?p[1]:n.layerId,h=.5*((i?.[f]||0)+(i?.[m]||0)),y=(n.zBottom??n.z??0)+h,v=(n.zTop??n.z??0)+h,x=this.wallMinPixels("region"),M=this.wallMinPixels("skirt");n.regionEdges&&Number.isFinite(x)&&(d("regionStep"),this.drawWallTiles(e,6,n.regionTiles,0,n.regionEdges,y,v,n.regionTiles?x:0)),n.skirtEdges&&Number.isFinite(M)&&(n.skirtTiles||this.wallPixels(v-y)>=M)&&(d("step"),this.drawWallTiles(e,12,n.skirtTiles,n.regionEdges,n.skirtEdges,y,v,M)),e.setBindGroup(0,r.bindGroup),d("tintHighCopper"),e.draw(6),d("clearLay"),e.draw(6),u(s,b),this.encodeFill(e,s,d,"mask",i,g),d("tintLow"),e.draw(6),d("clearLay"),e.draw(6);for(let E of a){let T=o(E);u(E,T),this.encodeFill(e,E,d,"onFoot",i,g),d("clear"),e.draw(6);let A=this.twins.get(E)?.low;A&&(u(A,T),this.encodeFill(e,A,d,"offFoot",i,g),d("clear"),e.draw(6))}return e.setBindGroup(0,r.bindGroup),d("clearFoot"),e.draw(6),e.setStencilReference(1),1+a.length}drawFanTiles(e,r,s,n){let a=r.tiles;if(!a||!n)return e.draw(r.vertexCount,1,r.firstVertex,0),r.vertexCount;let i=-1,o=0,c=0;for(let l=0;l<a.length;l+=1){let d=a[l];li(n,d.x0,d.y0,s,d.x1,d.y1,s)||(i>=0&&i+o===d.firstVertex?o+=d.vertexCount:(o>0&&(e.draw(o,1,i,0),c+=o),i=d.firstVertex,o=d.vertexCount))}return o>0&&(e.draw(o,1,i,0),c+=o),c}encodeBatches(e,r,s,n,a="opaque",i=null,o=!1){let c=r.batches.findLast(u=>!u.subtract),l=o?this._frustumPlanes:null,d=r.z||0;if(l&&i){let u=r.offsetLayers,b=u?u[0]:r.layerId,g=u?u[1]:r.layerId;d+=.5*((i[b]||0)+(i[g]||0))}for(let u of r.batches){if(u.subtract!==s||!r.fans||(n("fan"),e.setVertexBuffer(0,r.fans),this.drawFanTiles(e,u,d,l)===0&&u.tiles&&l))continue;!s&&a==="opaque"&&(r.mark||r.role==="dielectric")&&(n("coverMark",r.mark?65:64),e.draw(6,u.coverCount,0,u.firstCover));let g={opaque:"coverAdd",blend:"coverBlend",mask:"coverLay",footprint:"footCover",onFoot:"coverOnFoot",offFoot:"coverOffFoot"}[a];n(s?"coverSubtract":g),e.draw(6,u.coverCount,0,u.firstCover),!s&&(u!==c||a==="footprint")&&(n("coverClear"),e.draw(6,u.coverCount,0,u.firstCover))}}gpuMemoryBytes(){let e=this.valuesBuffer===this.emptyValues?0:this.valuesBuffer.size;this.barrels&&(e+=this.barrels.count*ga),this.walls&&(e+=this.walls.count*Mf);let r=new Set;for(let s of this.slices.flatMap(n=>n.plain?[n,n.plain]:[n]))for(let n of[s.shapes,s.covers,s.fans,s.uniform,s.edges,s.cuts])n&&r.add(n);for(let s of r)e+=s.size;return e+this.fieldCache.bytes()}stats(){return{slices:this.slices.map(e=>({key:e.key,role:e.role||"copper",face:e.face,layerId:e.layerId,z:e.z,shapes:e.shapeCount,subtractShapes:e.subtractShapes,regionBatches:e.batches.length,fanVertices:e.lowered.fanVertices.length/2,covers:e.lowered.covers.length/6,approximations:e.lowered.stats})),overlay:this.overlay.mode,barrels:this.barrels?{count:this.barrels.count,skipped:this.barrels.skipped}:null,walls:this.walls?.count||0,gpuMemoryBytes:this.gpuMemoryBytes(),degraded:!this.stencil}}makePlainSlabs(e){let r=new Map;for(let s of this.slices){if(s.role!=="dielectric"||!s.lowered)continue;r.has(s.lowered)||r.set(s.lowered,Tp(s.lowered));let n=r.get(s.lowered);n&&(s.plain=this.uploadSlice({...s,lowered:n,plain:null},e))}}drawnSlice(e){return this.separated&&e.plain?e.plain:e}releaseSlices(){for(let r of this.onTopTwins?.values()||[])r.uniform.destroy();this.onTopTwins=null;for(let r of this.twins?.values()||[])for(let s of Object.values(r))s.uniform.destroy();this.twinBuffers?.forEach(r=>r.destroy()),this.twinBuffers=[],this.twins=new Map;let e=new Set;for(let r of this.slices.flatMap(s=>s.plain?[s,s.plain]:[s]))for(let s of[r.shapes,r.covers,r.fans,r.uniform,r.edges,r.cuts])s&&e.add(s);for(let r of e)r.destroy();this.fieldCache?.clear(),this.slices=[],this.residency=[],this._copperWeight=null}destroy(){this.releaseSlices(),this.barrels?.buffer.destroy(),this.walls?.buffer.destroy(),this.arrows?.buffer.destroy(),this.drawnLayersBuffer?.destroy(),this.palette?.destroy(),this.netsBuffer?.destroy(),this.barrelView?.destroy(),this.layerOffsets?.destroy(),this.valuesBuffer&&this.valuesBuffer!==this.emptyValues&&this.valuesBuffer.destroy(),this.emptyValues?.destroy(),this.emptyField?.destroy(),this.boardClip?.texture.destroy(),this.emptyClip?.destroy()}};function $k({data:t,width:e,height:r}){let s=e+2,n=r+2,a=new Uint8Array(s*n);for(let i=0;i<r;i+=1)for(let o=0;o<e;o+=1)if(t[i*e+o])for(let c=0;c<3;c+=1)a.fill(1,(i+c)*s+o,(i+c)*s+o+3);return{data:a,width:s,height:n}}function Yk(t){let e=null;for(let r of t){if(r===void 0)return;if(!r)continue;if(!e){e={...r};continue}let s=Math.min(e.x,r.x),n=Math.min(e.y,r.y);e={x:s,y:n,width:Math.max(e.x+e.width,r.x+r.width)-s,height:Math.max(e.y+e.height,r.y+r.height)-n}}return e}function Jk(t){let e=Qk(Array.from(t,Number));if(!e)return[0,0,-1,0];let r=l=>[0,1,2,3].map(d=>e[d]*l[0]+e[4+d]*l[1]+e[8+d]*l[2]+e[12+d]*l[3]),s=r([0,0,1,0]),n=Math.hypot(s[0],s[1],s[2]);if(Math.abs(s[3])>1e-9*Math.max(n,1e-30))return[s[0]/s[3],s[1]/s[3],s[2]/s[3],1];let a=r([0,0,1,1]),i=r([0,0,0,1]),o=[0,1,2].map(l=>i[l]/i[3]-a[l]/a[3]),c=Math.hypot(...o)||1;return[...o.map(l=>l/c),0]}function Qk(t){let e=new Array(16);e[0]=t[5]*t[10]*t[15]-t[5]*t[11]*t[14]-t[9]*t[6]*t[15]+t[9]*t[7]*t[14]+t[13]*t[6]*t[11]-t[13]*t[7]*t[10],e[4]=-t[4]*t[10]*t[15]+t[4]*t[11]*t[14]+t[8]*t[6]*t[15]-t[8]*t[7]*t[14]-t[12]*t[6]*t[11]+t[12]*t[7]*t[10],e[8]=t[4]*t[9]*t[15]-t[4]*t[11]*t[13]-t[8]*t[5]*t[15]+t[8]*t[7]*t[13]+t[12]*t[5]*t[11]-t[12]*t[7]*t[9],e[12]=-t[4]*t[9]*t[14]+t[4]*t[10]*t[13]+t[8]*t[5]*t[14]-t[8]*t[6]*t[13]-t[12]*t[5]*t[10]+t[12]*t[6]*t[9],e[1]=-t[1]*t[10]*t[15]+t[1]*t[11]*t[14]+t[9]*t[2]*t[15]-t[9]*t[3]*t[14]-t[13]*t[2]*t[11]+t[13]*t[3]*t[10],e[5]=t[0]*t[10]*t[15]-t[0]*t[11]*t[14]-t[8]*t[2]*t[15]+t[8]*t[3]*t[14]+t[12]*t[2]*t[11]-t[12]*t[3]*t[10],e[9]=-t[0]*t[9]*t[15]+t[0]*t[11]*t[13]+t[8]*t[1]*t[15]-t[8]*t[3]*t[13]-t[12]*t[1]*t[11]+t[12]*t[3]*t[9],e[13]=t[0]*t[9]*t[14]-t[0]*t[10]*t[13]-t[8]*t[1]*t[14]+t[8]*t[2]*t[13]+t[12]*t[1]*t[10]-t[12]*t[2]*t[9],e[2]=t[1]*t[6]*t[15]-t[1]*t[7]*t[14]-t[5]*t[2]*t[15]+t[5]*t[3]*t[14]+t[13]*t[2]*t[7]-t[13]*t[3]*t[6],e[6]=-t[0]*t[6]*t[15]+t[0]*t[7]*t[14]+t[4]*t[2]*t[15]-t[4]*t[3]*t[14]-t[12]*t[2]*t[7]+t[12]*t[3]*t[6],e[10]=t[0]*t[5]*t[15]-t[0]*t[7]*t[13]-t[4]*t[1]*t[15]+t[4]*t[3]*t[13]+t[12]*t[1]*t[7]-t[12]*t[3]*t[5],e[14]=-t[0]*t[5]*t[14]+t[0]*t[6]*t[13]+t[4]*t[1]*t[14]-t[4]*t[2]*t[13]-t[12]*t[1]*t[6]+t[12]*t[2]*t[5],e[3]=-t[1]*t[6]*t[11]+t[1]*t[7]*t[10]+t[5]*t[2]*t[11]-t[5]*t[3]*t[10]-t[9]*t[2]*t[7]+t[9]*t[3]*t[6],e[7]=t[0]*t[6]*t[11]-t[0]*t[7]*t[10]-t[4]*t[2]*t[11]+t[4]*t[3]*t[10]+t[8]*t[2]*t[7]-t[8]*t[3]*t[6],e[11]=-t[0]*t[5]*t[11]+t[0]*t[7]*t[9]+t[4]*t[1]*t[11]-t[4]*t[3]*t[9]-t[8]*t[1]*t[7]+t[8]*t[3]*t[5],e[15]=t[0]*t[5]*t[10]-t[0]*t[6]*t[9]-t[4]*t[1]*t[10]+t[4]*t[2]*t[9]+t[8]*t[1]*t[6]-t[8]*t[2]*t[5];let r=t[0]*e[0]+t[1]*e[4]+t[2]*e[8]+t[3]*e[12];return r?e.map(s=>s/r):null}function zp(t,e=1536){if(!t||t.length<12)return null;let[r,s,n,a]=[1/0,1/0,-1/0,-1/0];for(let g=0;g+3<t.length;g+=4)r=Math.min(r,t[g],t[g+2]),n=Math.max(n,t[g],t[g+2]),s=Math.min(s,t[g+1],t[g+3]),a=Math.max(a,t[g+1],t[g+3]);let i=1;[r,s,n,a]=[r-i,s-i,n+i,a+i];let o=Math.max(Math.max(n-r,a-s)/e,.02),c=Math.max(1,Math.ceil((n-r)/o)),l=Math.max(1,Math.ceil((a-s)/o)),d=new Uint8Array(c*l),u=Array.from({length:l},()=>[]);for(let g=0;g+3<t.length;g+=4){let[p,f,m,h]=[t[g],t[g+1],t[g+2],t[g+3]];if(f===h)continue;let y=Math.max(0,Math.ceil((Math.min(f,h)-s)/o-.5)),v=Math.min(l-1,Math.floor((Math.max(f,h)-s)/o-.5));for(let x=y;x<=v;x+=1)u[x].push(g)}let b=[];for(let g=0;g<l;g+=1){let p=s+(g+.5)*o;b.length=0;for(let f of u[g]){let[m,h,y,v]=[t[f],t[f+1],t[f+2],t[f+3]];h<=p!=v<=p&&b.push(m+(p-h)/(v-h)*(y-m))}b.sort((f,m)=>f-m);for(let f=0;f+1<b.length;f+=2){let m=Math.max(0,Math.ceil((b[f]-r)/o-.5)),h=Math.min(c-1,Math.floor((b[f+1]-r)/o-.5));h>=m&&d.fill(1,g*c+m,g*c+h+1)}}return{data:d,width:c,height:l,originMm:[r,s],pitchMm:o}}function Zk(t,e,r=0){let s=new Map((e||[]).map(n=>[Number(n.id),n]));for(let n of t||[]){let a=s.get(Number(n.layerId));if(n.kind!=="copper"||!a||!n.quantMin||!n.quantSize)continue;let i=n.quantSize[2]===1;return n.quantMin[2]+(i?0:n.quantSize[2]/2)-Number(a.z_mm||0)/1e3}return Number(r||0)/1e3}async function Hc({renderer:t,layers:e,colorFor:r,bytes:s,wasm:n,toleranceNm:a,nets:i=[],features:o=[],boardZOffsetMm:c=0,pack:l=null,cache:d=null,pool:u=null,netIds:b=null}){let g={},p=performance.now(),f=H=>{let we=performance.now();g[H]=Math.round(we-p),p=we},m=l||await Zs(s,{wasm:n}),h=m.lowerSlice?m:null,y=async()=>h??=await Zs(s,{wasm:n});f("open");let v=Zk(t.entries,e,c),{planned:x,unmatched:M}=op(m.header,e,v),E=new Map(e.map(H=>[Number(H.id),H])),T=performance.now(),A=[...new Set(x.map(H=>H.key))],_=a??Br,I=new Map,R=d?{cacheKey:d.cacheKey,wasmKey:Yr(),toleranceNm:_}:null;if(R){let H=A.filter(we=>!I.has(we));for(let[we,mt]of await tn(d.store,R,H))I.set(we,mt);g.cached=A.filter(we=>I.has(we)).length}let N=A.filter(H=>!I.has(H)),B=mp(m.header),O=new Set,P=R&&typeof d.store.adopt=="function"&&d.store.enabled!==!1?{identity:R,writes:[],adopt(H,we){d.store.adopt(Za(R.cacheKey,R.wasmKey,R.toleranceNm,H),we),O.add(H)}}:null,F=N.length?u?await u.lower(N,_,B,P):await xp(s,N,_,n??Qs(),{weights:B}):new Map;g.lowerIn=N.length?F?"workers":"main":"none";let K=new Map;for(let H of N){let we=F?.get(H);K.set(H,we||(await y()).lowerSlice(H,a)),I.set(H,we?ei(we):K.get(H))}let $=x.map(H=>({...H,color:H.role==="copper"?r(E.get(H.layerId)):H.color||[1,1,1,1],lowered:I.get(H.key)})),W=Ep($),J=W.map(([H,we])=>si(H,we)),re=R?await tn(d.store,R,J):new Map,ee=W.filter((H,we)=>!re.has(J[we])),ne=ee.length&&u?await u.steps(ee.map(([H,we])=>[we.lowered,H.lowered]),P,ee.map(([H,we])=>si(H,we))):[],de=new Map;ee.forEach(([H,we],mt)=>{ne[mt]&&de.set(si(H,we),ne[mt])}),W.forEach(([H],we)=>{let mt=de.get(J[we]);H.step=re.get(J[we])||mt&&ei(mt)||null}),g.steps=`${re.size} cached, ${de.size} in workers, ${W.length-re.size-de.size} here`;let oe=H=>!!F?.get(H)||de.has(H),he=new Map([...K,...de].filter(([H])=>!(P&&oe(H)))),Pe=R&&he.size?Nc(d.store,R,he):Promise.resolve(),Be=performance.now()-T;f("lower"),await gr.prewarm(t);let C=new gr(t);C.setSlices($),f("slices");let L=$.find(H=>H.role==="dielectric"&&H.lowered?.contourEdges?.length)?.lowered.contourEdges,j=zp(L),q=await m.barrels();C.setBarrels(lp(m.header,q,$,L)),C.setBoardClipMask(j),f("barrels");let fe=new Set;for(let H=0;H<q.words.length;H+=Ja)fe.add(q.words[H]);C.edgePlated=!!m.header.stack?.edge_plating,C.setWalls(dp($,I,e,v)),f("walls");let me=b?null:await m.netIndices?.(),Ce=b||up(me?{header:m.header,netIndices:()=>me}:m,i);C.setOperationNets(Ce),f("nets");let jr=Promise.resolve();if(R){let H=me?Nc(d.store,R,new Map([[en,hp(m.header,q,me)]])):Promise.resolve(),we=P?[...K.keys(),...de.keys()].filter(oe):[];jr=Promise.all([Pe,H,...P?.writes||[]]).then(()=>{if(we.every(mt=>O.has(mt)))return gp(d.store,R)})}let Pt=new Map;for(let H of o||[])H?.sourceUid&&(Pt.has(H.sourceUid)||Pt.set(H.sourceUid,[]),Pt.get(H.sourceUid).push(H));return f("features"),h&&h!==m&&h.free(),{cacheWrites:jr,pack:m,analytic:C,unmatched:M,lowerMs:Be,timings:g,zOffset:v,operations:Jr(m.header),overlay:null,netIds:Ce,featuresBySource:Pt,barrelOperations:fe,lowered:I}}async function hi(t,e){let r=(await t.pack.binding(e))?.source_uid,s=r?t.featuresBySource?.get(r)||[]:[],n=t.netIds?.[e]||0,a=s.find(i=>Number(i.netId)===n)||s[0];return a?Number(a.id):0}async function qc(t,e,r){let s=ed+e;if(r.features.has(s))return s;let n=await t.pack.binding(e);if(!n)return 0;let a=String(n.refdes||""),i=String(n.pad_number||"");if(a&&!i)return Number(r.componentFeatures.get(a)?.featureId||0);let o=Number(t.netIds?.[e]||0);return!i&&!o?0:(r.features.set(s,{id:s,kind:String(n.source_kind||"copper"),...a?{designator:a}:{},...i?{padNumber:i}:{},netId:o,sourceUid:String(n.source_uid||""),bounds:null}),s)}function Vp(t,e){if(!e)return t.analytic.clearOverlay(),t.overlay=null,null;if(e.kind==="operation_values"){let r=Bc(e.values,t.operations),s=e.range||Qr(r);t.analytic.setOperationValues(r,s),t.overlay={...e,values:r,range:s}}else if(e.kind==="field_tiles"){let r=cp(e.tiles),s=e.range||Qr([...r.values()].flatMap(n=>[...Qr(n.values)]));t.analytic.setFieldRasters(r,s),t.overlay={...e,range:s,slices:[...r.keys()]}}else if(e.kind==="field_grid"){let r=Qa(e.grid),s=e.range||Qr([...r.values()].flatMap(a=>[...Qr(a.values)])),n=e.values?Bc(e.values,t.operations):null;t.analytic.setFieldRasters(r,s,n),t.overlay={kind:e.kind,quantity:e.quantity,units:e.units,range:s,slices:[...r.keys()],barrels:n,net:e.grid?.net??null}}else throw new TypeError(`unknown analytic overlay kind ${e.kind}`);return{kind:e.kind,range:t.overlay.range}}function Vc(t,e,r=!1){let[s,n]=Array.isArray(t.pitchMm)?t.pitchMm:[t.pitchMm,t.pitchMm],a=(e[0]-t.originMm[0])/s-.5,i=(e[1]-t.originMm[1])/n-.5,o=(m,h)=>m<0||h<0||m>=t.width||h>=t.height?NaN:t.values[h*t.width+m],[c,l]=[Math.floor(a),Math.floor(i)],[d,u]=[a-c,i-l],b=o(c,l),g=o(c+1,l),p=o(c,l+1),f=o(c+1,l+1);return[b,g,p,f].every(Number.isFinite)?(b*(1-d)+g*d)*(1-u)+(p*(1-d)+f*d)*u:r?NaN:o(Math.floor(a+.5),Math.floor(i+.5))}function eS(t,e,r){let[s,n]=Array.isArray(t.pitchMm)?t.pitchMm:[t.pitchMm,t.pitchMm],a=(e[0]-t.originMm[0])/s-.5,i=(e[1]-t.originMm[1])/n-.5,o=NaN,c=1/0;for(let l=Math.floor(i)-r+1;l<=Math.floor(i)+r;l+=1)for(let d=Math.floor(a)-r+1;d<=Math.floor(a)+r;d+=1){if(d<0||l<0||d>=t.width||l>=t.height)continue;let u=t.values[l*t.width+d],b=(d-a)**2+(l-i)**2;Number.isFinite(u)&&b<c&&([o,c]=[u,b])}return o}function Hp(t){let e=new Map;for(let r of t.analytic.slices){if(!r.field||!(r.role===void 0||r.role==="copper"))continue;let s=e.get(r.layerId);(!s||r.z>s.z)&&e.set(r.layerId,r)}return[...e.values()].map(r=>({slice:r,key:r.key,layerId:r.layerId,cells:r.field.values.reduce((s,n)=>s+(Number.isFinite(n)?1:0),0)}))}function qp(t,e){if(!e)return 0;let r=(t||[]).find(s=>s?.name===e)||(t||[]).find(s=>(s?.aliases||[]).includes(e));return r&&Number(r.id)||0}var Gp=48,tS=70,Kp=2e-6,rS=.95;function sS(t,e,r,{spacingMm:s=null,floor:n=.001,density:a=tS,width:i=.07,minLength:o=.3}={}){let c=t.filter(v=>v.role==="copper"&&e.has(v.key)&&r.has(v.key)&&v.face===(v.bottom?"bottom":"top"));if(!c.length)return{data:new ArrayBuffer(0),count:0,spacingMm:0,max:0,reference:0};let l=c.reduce((v,x)=>[Math.min(v[0],x.bounds[0]),Math.min(v[1],x.bounds[1]),Math.max(v[2],x.bounds[2]),Math.max(v[3],x.bounds[3])],[1/0,1/0,-1/0,-1/0]),d=s||Math.max(l[2]-l[0],l[3]-l[1])/a,u=[];for(let v of c){let[x,M]=[e.get(v.key),r.get(v.key)],[E,T,A,_]=v.bounds;for(let I=l[0]+Math.ceil((E-l[0])/d)*d+d/2;I<=A;I+=d)for(let R=l[1]+Math.ceil((T-l[1])/d)*d+d/2;R<=_;R+=d){let N=Vc(x,[I,R],!0),B=Vc(M,[I,R],!0),O=Math.hypot(N,B);O>0&&u.push({face:v,x:I,y:R,jx:N,jy:B,size:O})}}let b=u.map(v=>v.size).sort((v,x)=>v-x),g=b.length?b[b.length-1]:0,p=b.length?b[Math.min(b.length-1,Math.floor(rS*b.length))]:0,f=u.filter(v=>v.size>=n*p),m=new ArrayBuffer(f.length*Gp),h=new Float32Array(m),y=new Uint32Array(m);return f.forEach((v,x)=>{let M=x*(Gp/4),[E,T]=v.face.offsetLayers||[v.face.layerId,v.face.layerId],A=v.face.bottom?-Kp:Kp,_=Math.min(1,v.size/p),I=.9*d*(o+(1-o)*Math.sqrt(_))/1e3;h.set([v.x/1e3,-v.y/1e3,v.face.z+A,i*d/1e3,v.jx/v.size,-v.jy/v.size,I,_],M),y.set([E,T,0,0],M+8)}),{data:m,count:f.length,spacingMm:d,max:g,reference:p}}function Wc(t,e){if(!e)return t.analytic.setArrows(null),t.vectors=null,t.vectorInput=null,null;let r=t.analytic.style,s=sS(t.analytic.slices,Qa(e.x),Qa(e.y),{density:r.arrowDensity,width:r.arrowWidth,minLength:r.arrowMinLength});return t.analytic.setArrows(s),t.vectorInput=e,t.vectors={quantity:e.quantity,units:e.units,max:s.max,reference:s.reference,spacingMm:s.spacingMm},{count:s.count,max:s.max,reference:s.reference,spacingMm:s.spacingMm}}function Wp(t,e){let r=t.analytic.style,s=t.analytic.setStyle(e);return["arrowDensity","arrowWidth","arrowMinLength"].some(a=>r[a]!==s[a])&&t.vectorInput&&Wc(t,t.vectorInput),s}function Xp(t,e){for(let r of t?.chunks||[]){let s=Number(r.first_operation_index);if(e>=s&&e<s+Number(r.operation_count||0))return r.slice_key}return null}function pi(t,e,r,s=null,n=null,a=0){let i=null;for(let o of t.analytic.slices){if(!o.field||Math.abs(e.direction[2])<1e-12||s&&o.key!==s||n&&!n.has(Number(o.layerId)))continue;let[c,l]=o.offsetLayers||[o.layerId,o.layerId],d=o.z+.5*((r?.[c]||0)+(r?.[l]||0)),u=(d-e.origin[2])/e.direction[2];if(!s&&!(u>0)||i&&u>=i.t)continue;let b=[e.origin[0]+u*e.direction[0],e.origin[1]+u*e.direction[1],d],g=[b[0]*1e3,-b[1]*1e3],p=Vc(o.field,g);!Number.isFinite(p)&&a>0&&(p=eS(o.field,g,a)),Number.isFinite(p)&&(i={t:u,value:p,sliceKey:o.key,boardMm:g,world:b})}return i&&{value:i.value,sliceKey:i.sliceKey,boardMm:i.boardMm,world:i.world}}async function Xc(t,e,r=null){let s=t.overlay,n=s?.kind==="operation_values"?s.values[e]:s?.barrels?.[e],a=s?.kind!=="operation_values"&&Number.isFinite(n)&&(!t.barrelOperations||t.barrelOperations.has(e)),i=s?.kind==="operation_values"||a?n:r?.value;return a&&(r={...r,sliceKey:"via barrel"}),{operationIndex:e,featureId:await hi(t,e)||null,binding:await t.pack.binding(e),...Number.isFinite(i)?{value:i,quantity:s.quantity,units:s.units}:{},...r?{sliceKey:r.sliceKey,boardMm:r.boardMm,world:r.world}:{}}}var nS=2048,aS=.22,$p=2,Yp=1024,Jp=160;function iS(t,e,r){let s=Float32Array.from(t,o=>Number.isFinite(o)?o:NaN),n=new Int32Array(e*r),a=0,i=0;for(let o=0;o<s.length;o+=1)Number.isFinite(s[o])&&(n[i++]=o);for(;a<i;){let o=n[a++],c=o%e,l=(o-c)/e;for(let[d,u]of[[c-1,l],[c+1,l],[c,l-1],[c,l+1]]){if(d<0||u<0||d>=e||u>=r)continue;let b=u*e+d;Number.isFinite(s[b])||(s[b]=s[o],n[i++]=b)}}return s}function oS(t,e,r){let[s,n,a,i]=t,o=(a-s)/1e3,c=(i-n)/1e3,l=(s+a)/2e3,d=-(n+i)/2e3,u=r-e||1;return new Float32Array([2/o,0,0,0,0,2/c,0,0,0,0,1/u,0,-2*l/o,-2*d/c,-e/u,1])}function cS(t,e=nS){let r=t[2]-t[0],s=t[3]-t[1],n=e/Math.max(r,s,1e-9);return[Math.max(1,Math.round(r*n)),Math.max(1,Math.round(s*n))]}var lS=`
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
`,Rt=64,dS=`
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
`,uS=`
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
`,gi=class{constructor(e){this.analytic=e,this.renderer=e.renderer,this.device=e.device,this.uniform=this.device.createBuffer({label:"relief",size:Jp,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.scratch=new ArrayBuffer(Jp),this.sampler=this.device.createSampler({magFilter:"linear",minFilter:"linear"}),this.layer=null,this.vertexCount=0}get ready(){return this.vertexCount>0}pipeline(){if(this.reliefPipeline)return this.reliefPipeline;let e=this.device.createShaderModule({label:"relief",code:bi.replace("PALETTE",uS).replace("PATCH_SIZE",String(Rt))});return this.reliefPipeline=this.device.createRenderPipeline({label:"relief",layout:"auto",vertex:{module:e,entryPoint:"vs_relief_patch"},fragment:{module:e,entryPoint:"fs_relief",targets:[{format:this.renderer.format}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:this.renderer.depthFormat,depthWriteEnabled:!0,depthCompare:"greater"},multisample:{count:this.renderer.sampleCount||1}}),this.reliefPipeline}gridPipeline(){if(this.gridComputePipeline)return this.gridComputePipeline;let e=this.device.createShaderModule({label:"relief-grid",code:dS});return this.gridComputePipeline=this.device.createComputePipeline({label:"relief-grid",layout:"auto",compute:{module:e,entryPoint:"cs_grid"}}),this.gridComputePipeline}patchIndices(){if(this.patchIndexBuffer)return this.patchIndexBuffer;let e=Rt+1,r=new Uint16Array(Rt*Rt*6),s=0;for(let n=0;n<Rt;n+=1)for(let a=0;a<Rt;a+=1){let i=n*e+a;r.set([i,i+1,i+e,i+e,i+1,i+e+1],s),s+=6}return this.patchIndexBuffer=this.device.createBuffer({label:"relief-patch-indices",size:r.byteLength,usage:GPUBufferUsage.INDEX|GPUBufferUsage.COPY_DST}),this.device.queue.writeBuffer(this.patchIndexBuffer,0,r),this.patchIndexBuffer}computeGrid(){let[e,r]=this.grid;this.points=this.device.createBuffer({label:"relief-points",size:e*r*16,usage:GPUBufferUsage.STORAGE}),this.writeUniform(new Float32Array(16));let s=this.gridPipeline(),n=this.device.createBindGroup({layout:s.getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:this.uniform}},{binding:1,resource:this.field.createView()},{binding:2,resource:{buffer:this.points}}]}),a=this.device.createCommandEncoder(),i=a.beginComputePass({label:"relief-grid"});i.setPipeline(s),i.setBindGroup(0,n),i.dispatchWorkgroups(Math.ceil(e/8),Math.ceil(r/8)),i.end(),this.device.queue.submit([a.finish()])}netPipeline(){if(this.netMaskPipeline)return this.netMaskPipeline;let e=this.device.createShaderModule({label:"relief-net-mask",code:lS});return this.netMaskPipeline=this.device.createRenderPipeline({label:"relief-net-mask",layout:"auto",vertex:{module:e,entryPoint:"vs_full"},fragment:{module:e,entryPoint:"fs_net",targets:[{format:"r8unorm"}]},primitive:{topology:"triangle-list"}}),this.netMaskPipeline}build(e,{range:r,netId:s=0,heightShare:n=aS}={}){let a=this.maskKey,i=this.mask&&a?.slices===this.analytic.slices&&a.nets===this.analytic.netsBuffer&&a.layer===e?.layerId&&a.net===s,o=i?this.mask:null;i&&(this.mask=null),this.release();let c=e?.field;if(!c)return o?.destroy(),!1;let l=this.boundsOf(e),[d,u]=cS(l);if(o)this.mask=o;else{let y=this.renderMask(e.layerId,l,d,u);this.mask=this.filterMask(y,d,u,s),y.destroy(),this.maskKey={slices:this.analytic.slices,nets:this.analytic.netsBuffer,layer:e.layerId,net:s}}let b=iS(c.values,c.width,c.height),g=Float32Array.from(b,y=>Number.isFinite(y)?y:3e38);this.field=this.device.createTexture({label:"relief-field",size:[c.width,c.height],format:"r32float",usage:GPUTextureUsage.TEXTURE_BINDING|GPUTextureUsage.COPY_DST}),this.device.queue.writeTexture({texture:this.field},g,{bytesPerRow:c.width*4},[c.width,c.height]);let[p,f]=Array.isArray(c.pitchMm)?c.pitchMm:[c.pitchMm,c.pitchMm],m=Math.max(l[2]-l[0],l[3]-l[1])/1e3,h=[Math.min(Yp,Math.max(2,Math.ceil((l[2]-l[0])/p*$p)+1)),Math.min(Yp,Math.max(2,Math.ceil((l[3]-l[1])/f*$p)+1))];return this.layer=e.layerId,this.sliceKey=e.key,this.boundsMm=l,this.base=e.z,this.height=m*n,this.grid=h,this.vertexCount=(h[0]-1)*(h[1]-1)*6,this.params={field:c,pitch:[p,f],range:r||[0,1]},this.computeGrid(),this.patches=Math.ceil((h[0]-1)/Rt)*Math.ceil((h[1]-1)/Rt),this.bindGroup=this.device.createBindGroup({layout:this.pipeline().getBindGroupLayout(0),entries:[{binding:0,resource:{buffer:this.uniform}},{binding:1,resource:this.field.createView()},{binding:2,resource:this.mask.createView()},{binding:3,resource:this.sampler},{binding:4,resource:{buffer:this.analytic.palette}},{binding:5,resource:{buffer:this.points}}]}),this.renderer.invalidate?.(),!0}boundsOf(e){let r=this.analytic.slices.filter(a=>a.layerId===e.layerId&&(a.role===void 0||a.role==="copper")),s=(r.length?r:[e]).map(a=>a.bounds),n=.05;return[Math.min(...s.map(a=>a[0]))-n,Math.min(...s.map(a=>a[1]))-n,Math.max(...s.map(a=>a[2]))+n,Math.max(...s.map(a=>a[3]))+n]}renderMask(e,r,s,n){let{analytic:a,renderer:i,device:o}=this,c=a.extent,l=(c?.[0][2]??-.01)-.001,d=(c?.[1][2]??.01)+.001,u=oS(r,l,d),b=o.createTexture({label:"relief-pick",size:[s,n],format:"rg32uint",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),g=o.createTexture({label:"relief-pick-depth",size:[s,n],format:i.depthFormat,usage:GPUTextureUsage.RENDER_ATTACHMENT}),p={view:g.createView(),depthClearValue:0,depthLoadOp:"clear",depthStoreOp:"discard"};i.stencil&&Object.assign(p,{stencilClearValue:0,stencilLoadOp:"clear",stencilStoreOp:"discard"});let f=o.createCommandEncoder(),m=f.beginRenderPass({colorAttachments:[{view:b.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}],depthStencilAttachment:p}),h=i.innerCopperMode;i.innerCopperMode="all";try{i.writeGlobals(u,0,0,0,0),i.stencil&&m.setStencilReference(1),a.encodeInto(m,null,new Set([e]),!0,{matrix:u,showBoard:!1})}finally{i.innerCopperMode=h}return m.end(),o.queue.submit([f.finish()]),g.destroy(),b}filterMask(e,r,s,n){let{device:a}=this,i=a.createTexture({label:"relief-mask",size:[r,s],format:"r8unorm",usage:GPUTextureUsage.RENDER_ATTACHMENT|GPUTextureUsage.TEXTURE_BINDING}),o=a.createBuffer({label:"relief-net",size:16,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST});a.queue.writeBuffer(o,0,new Uint32Array([n>>>0,0,0,0]));let c=this.netPipeline(),l=a.createBindGroup({layout:c.getBindGroupLayout(0),entries:[{binding:0,resource:e.createView()},{binding:1,resource:{buffer:this.analytic.netsBuffer}},{binding:2,resource:{buffer:o}}]}),d=a.createCommandEncoder(),u=d.beginRenderPass({colorAttachments:[{view:i.createView(),clearValue:{r:0,g:0,b:0,a:0},loadOp:"clear",storeOp:"store"}]});return u.setPipeline(c),u.setBindGroup(0,l),u.draw(3),u.end(),a.queue.submit([d.finish()]),o.destroy(),i}encode(e,r){return this.ready?(this.writeUniform(r),e.setPipeline(this.pipeline()),e.setBindGroup(0,this.bindGroup),e.setIndexBuffer(this.patchIndices(),"uint16"),e.drawIndexed(Rt*Rt*6,this.patches),1):0}writeUniform(e){let r=new Float32Array(this.scratch),s=new Uint32Array(this.scratch);r.set(e,0),r.set(this.boundsMm,16),r.set(this.params.field.originMm,20),r.set(this.params.pitch,22),s[24]=this.params.field.width,s[25]=this.params.field.height,s[26]=this.grid[0],s[27]=this.grid[1],r.set(this.params.range,28),r[30]=this.base,r[31]=this.height,r.set([.35,.45,.82,0],32),this.device.queue.writeBuffer(this.uniform,0,this.scratch)}worldBounds(){if(!this.ready)return null;let[e,r,s,n]=this.boundsMm;return[e/1e3,-n/1e3,this.base,s/1e3,-r/1e3,this.base+this.height]}release(){this.mask?.destroy(),this.field?.destroy(),this.points?.destroy(),this.points=null,this.mask=null,this.field=null,this.bindGroup=null,this.vertexCount=0,this.layer=null}destroy(){this.release(),this.uniform.destroy(),this.patchIndexBuffer?.destroy()}};var fS="PRSMSH01",hS="prism.sim.mesh-pack",pS=Object.freeze({size:"descending",min_angle:"ascending",cut_fraction:"ascending",slaved:"descending",pieces:"descending",indicator:"descending"});function Zp(t){let e=t instanceof Uint8Array?t:new Uint8Array(t);if(e.length<8)return!1;for(let r=0;r<8;r+=1)if(e[r]!==fS.charCodeAt(r))return!1;return!0}async function bS(t){let e=t instanceof Uint8Array?t:new Uint8Array(t);if(Zp(e))return e.buffer.slice(e.byteOffset,e.byteOffset+e.byteLength);let r=new Blob([e]).stream().pipeThrough(new DecompressionStream("deflate"));return new Response(r).arrayBuffer()}function gS(t){let e=new Uint8Array(t);if(!Zp(e))throw new Error(`not a mesh pack (${JSON.stringify(new TextDecoder().decode(e.subarray(0,8)))})`);let r=new DataView(t).getUint32(8,!0),s=JSON.parse(new TextDecoder().decode(e.subarray(12,12+r)));if(s.schema!==hS)throw new Error(`unexpected schema ${s.schema}`);if(s.version!=="a0")throw new Error(`unsupported mesh pack version ${s.version}`);let n=Math.ceil((12+r)/8)*8,a=(M,E,T,A)=>{let _=Number(E?.offset);if(!Number.isInteger(_)||_<0||_%8)throw new Error(`${A}: offset ${E?.offset} is not 8-aligned`);let I=n+_+T*M.BYTES_PER_ELEMENT;if(I>t.byteLength)throw new Error(`${A}: runs past the data (${I} > ${t.byteLength})`);return new M(t,n+_,T)},i=dn(s.nodes,"nodes"),o=s.triangles||!s.quads?dn(s.triangles,"triangles"):0,c=s.quads?dn(s.quads,"quads"):0,l=o+c,d=a(Int32Array,s.nodes,i*2,"nodes"),u=s.triangles?a(Uint32Array,s.triangles,o*3,"triangles"):new Uint32Array(0);mi(u,i,"triangles");let b=c?a(Uint32Array,s.quads,c*4,"quads"):new Uint32Array(0);mi(b,i,"quads");let g=(M,E)=>{if((M.dtype||"f32")!=="f32")throw new Error(`${E} ${M.name}: dtype ${M.dtype} is not f32`);return{name:String(M.name),unit:M.unit??"",values:a(Float32Array,M,l,`${E} ${M.name}`)}},p=(M,E)=>{let T=dn(M.piece_vertices,`${E} piece_vertices`),A=dn(M.piece_triangles,`${E} piece_triangles`),_={sliceKey:String(M.slice_key),netKey:M.net_key==null?"":String(M.net_key),vertices:a(Int32Array,M.piece_vertices,T*2,`${E} piece_vertices`),triangles:a(Uint32Array,M.piece_triangles,A*3,`${E} piece_triangles`),element:a(Uint32Array,M.piece_element,A,`${E} piece_element`),piece:M.piece_id?a(Uint32Array,M.piece_id,A,`${E} piece_id`):null,pieceCount:A,vertexCount:T};return mi(_.triangles,T,`${E} piece_triangles`),mi(_.element,l,`${E} piece_element`),Number.isFinite(Number(M.exact_area_nm2))&&(_.exactAreaNm2=Number(M.exact_area_nm2)),_.fields=(M.element_fields||[]).map(I=>g(I,`${E} element field`)),_.elementBase=0,_},f=(s.layers||[]).map((M,E)=>p(M,`layers[${E}] (${M.slice_key}, ${M.net_key})`)),m=s.domain?p({slice_key:"",net_key:"",...s.domain},"domain"):null,h=(s.element_fields||[]).map(M=>g(M,"element field")),y=new Uint32Array(l+1);for(let M=0;M<l;M+=1)y[M+1]=y[M]+(M<o?3:4);let v=new Uint32Array(u.length+b.length);v.set(u,0),v.set(b,u.length);let x=[...new Set(f.map(M=>M.sliceKey))];return{header:s,buffer:t,dataStart:n,nodes:d,triangles:u,quads:b,corners:v,cornerStart:y,nodeCount:i,triangleCount:o,quadCount:c,elementCount:l,group:s.group==null?null:String(s.group),edgeRanges:x.map(M=>({sliceKey:M,first:0,count:l})),layers:f,domain:m,fields:h,markers:(s.markers||[]).map(M=>({kind:String(M.kind??"marker"),id:M.id,x:Number(M.x)||0,y:Number(M.y)||0,radius:Number(M.radius)||0,sliceKeys:(M.slice_keys||[]).map(String),netKey:M.net_key==null?"":String(M.net_key)}))}}function dn(t,e){let r=Number(t?.count);if(!Number.isInteger(r)||r<0)throw new Error(`${e}: count ${t?.count} is not a whole number`);return r}function mi(t,e,r){for(let s=0;s<t.length;s+=1)if(t[s]>=e)throw new Error(`${r}: index ${t[s]} at ${s} is out of range (${e})`)}async function eb(t){return gS(await bS(t))}function Qp(t){let e=1/0,r=-1/0;for(let s=0;s<t.length;s+=1){let n=t[s];n<e&&(e=n),n>r&&(r=n)}return e<=r?[e,r]:null}function mS(t){if(Number.isFinite(t.exactAreaNm2))return t.exactAreaNm2*1e-12;let{vertices:e,triangles:r}=t,s=0;for(let n=0;n+2<r.length;n+=3){let a=2*r[n],i=2*r[n+1],o=2*r[n+2];s+=Math.abs((e[i]-e[a])*(e[o+1]-e[a+1])-(e[o]-e[a])*(e[i+1]-e[a+1]))}return s*5e-13}function tb(t,e){let{header:r}=t;return{key:e,label:r.label??"",run:r.run??null,pass:r.pass??null,kind:r.kind??null,bundleSha256:r.bundle_sha256??null,producer:r.producer??null,nodes:t.nodeCount,elements:t.elementCount,pieceTriangles:t.layers.reduce((s,n)=>s+n.pieceCount,0),layers:t.layers.map(s=>({sliceKey:s.sliceKey,netKey:s.netKey,pieceTriangles:s.pieceCount,areaMm2:mS(s),fields:(s.fields||[]).map(n=>n.name)})),group:t.group??null,quads:t.quadCount||0,domain:!!t.domain,fields:un(t),markers:t.markers.length,summary:r.summary??null}}function Zr(t,e){return t.fields.find(r=>r.name===e)||null}function rb(t,e,{count:r=20,order:s=null}={}){let n=Zr(t,e),a=(s||pS[e]||"descending")==="ascending",i=n?[{values:n.values,base:0,layer:null}]:wS(t,e).map(({layer:c,field:l})=>({values:l.values,base:c.elementBase||0,layer:t.layers.indexOf(c)}));if(!i.length)throw new Error(`the mesh pack has no element field ${e}`);let o=[];for(let c of i)for(let l=0;l<c.values.length;l+=1)Number.isFinite(c.values[l])&&o.push({index:c.base+l,value:c.values[l],...c.layer==null?{}:{layer:c.layer}});return o.sort(a?(c,l)=>c.value-l.value||c.index-l.index:(c,l)=>l.value-c.value||c.index-l.index),o.slice(0,Math.max(0,r))}function sb(t,e){return t?Number.isFinite(e)?t.hide==="above"?e<=t.value:e>=t.value:!1:!0}function nb(t,e){return Array.from(t.corners.subarray(t.cornerStart[e],t.cornerStart[e+1]))}function yS(t,e){return nb(t,e).map(r=>[t.nodes[r*2],t.nodes[r*2+1]])}function Yc(t,e){if(!(e>=0&&e<t.elementCount))return null;let r=yS(t,e),s={};for(let l of t.fields){let d=l.values[e];s[l.name]=Number.isFinite(d)?d:null}let n=[];for(let l of t.layers){let d=e-(l.elementBase||0);if(!l.fields?.length||d<0||d>=l.fields[0].values.length)continue;let u=Object.fromEntries(l.fields.map(b=>[b.name,Number.isFinite(b.values[d])?b.values[d]:null]));Object.values(u).some(b=>b!==null)&&n.push({sliceKey:l.sliceKey,netKey:l.netKey,fields:u})}let a=r.map(l=>l[0]),i=r.map(l=>l[1]),o=l=>l.reduce((d,u)=>d+u,0)/l.length/1e6,c=t.sources?.find(l=>e>=l.elementBase&&e<l.elementBase+l.elementCount);return{index:e,...c?{source:c.key,sourceIndex:e-c.elementBase}:{},nodes:nb(t,e),cornersMm:r.map(([l,d])=>[l/1e6,d/1e6]),centroidMm:[o(a),o(i)],boundsMm:[Math.min(...a)/1e6,Math.min(...i)/1e6,Math.max(...a)/1e6,Math.max(...i)/1e6],fields:s,...n.length?{layers:n}:{},units:Object.fromEntries(un(t).map(l=>[l.name,l.unit]))}}function $c(t,e,r,s,n,a){return(r-t)*(a-e)-(s-e)*(n-t)}function ab(t,e,r,s,n,a,i,o){let c=$c(t,e,r,s,i,o),l=$c(r,s,n,a,i,o),d=$c(n,a,t,e,i,o),u=c<0||l<0||d<0,b=c>0||l>0||d>0;return!(u&&b)}function vS(t,e,r,s){let n=1/0,a=1/0,i=-1/0,o=-1/0;for(let M=0;M<t.length;M+=2)t[M]<n&&(n=t[M]),t[M]>i&&(i=t[M]),t[M+1]<a&&(a=t[M+1]),t[M+1]>o&&(o=t[M+1]);if(!(n<=i)||!s)return{x0:0,y0:0,size:1,nx:0,ny:0,start:new Uint32Array(1),cells:new Uint32Array(0)};let c=Math.max(1,i-n),l=Math.max(1,o-a),d=Math.max(1,Math.sqrt(c*l*2/s)),u=Math.min(4096,Math.max(1,Math.ceil(c/d))),b=Math.min(4096,Math.max(1,Math.ceil(l/d))),g=c/u,p=l/b,f=new Int32Array(s*4),m=new Uint32Array(u*b+1),h=(M,E,T,A)=>Math.min(A-1,Math.max(0,Math.floor((M-E)/T)));for(let M=0;M<s;M+=1){let E=1/0,T=1/0,A=-1/0,_=-1/0;for(let O=r[M];O<r[M+1];O+=1){let P=t[e[O]*2],F=t[e[O]*2+1];P<E&&(E=P),P>A&&(A=P),F<T&&(T=F),F>_&&(_=F)}let I=h(E,n,g,u),R=h(A,n,g,u),N=h(T,a,p,b),B=h(_,a,p,b);f.set([I,R,N,B],M*4);for(let O=N;O<=B;O+=1)for(let P=I;P<=R;P+=1)m[O*u+P+1]+=1}for(let M=1;M<m.length;M+=1)m[M]+=m[M-1];let y=m.slice(),v=m.slice(0,u*b),x=new Uint32Array(y[u*b]);for(let M=0;M<s;M+=1){let[E,T,A,_]=f.subarray(M*4,M*4+4);for(let I=A;I<=_;I+=1)for(let R=E;R<=T;R+=1)x[v[I*u+R]++]=M}return{x0:n,y0:a,sx:g,sy:p,nx:u,ny:b,start:y,cells:x}}function ib(t,e,r,s=null){t.grid??=vS(t.nodes,t.corners,t.cornerStart,t.elementCount);let{grid:n,nodes:a,corners:i,cornerStart:o}=t;if(!n.nx)return-1;let c=(e-n.x0)/n.sx,l=(r-n.y0)/n.sy;if(!(c>=0&&l>=0&&c<=n.nx&&l<=n.ny))return-1;let d=Math.min(n.ny-1,Math.floor(l))*n.nx+Math.min(n.nx-1,Math.floor(c));for(let u=n.start[d];u<n.start[d+1];u+=1){let b=n.cells[u],g=o[b],p=i[g]*2;for(let f=g+1;f+1<o[b+1];f+=1){let m=i[f]*2,h=i[f+1]*2;if(ab(a[p],a[p+1],a[m],a[m+1],a[h],a[h+1],e,r)&&(!s||s(b)))return b}}return-1}function xS(t,e){if(t.byElement)return t.byElement;let r=new Uint32Array(e+1);for(let a=0;a<t.pieceCount;a+=1)r[t.element[a]+1]+=1;for(let a=1;a<r.length;a+=1)r[a]+=r[a-1];let s=r.slice(0,e),n=new Uint32Array(t.pieceCount);for(let a=0;a<t.pieceCount;a+=1)n[s[t.element[a]]++]=a;return t.byElement={start:r,items:n},t.byElement}function ob(t,e,r,s,n){let{start:a,items:i}=xS(e,t.elementCount),o=e.vertices;for(let c=a[r];c<a[r+1];c+=1){let l=i[c],d=e.triangles[l*3]*2,u=e.triangles[l*3+1]*2,b=e.triangles[l*3+2]*2;if(ab(o[d],o[d+1],o[u],o[u+1],o[b],o[b+1],s,n))return{triangle:l,piece:e.piece?e.piece[l]:0}}return null}function cb(t){let e=[];for(let r of[...t.layers.map(s=>s.sliceKey),...t.markers.flatMap(s=>s.sliceKeys)])e.includes(r)||e.push(r);return e}function lb(t){return[...new Set(t.layers.map(e=>e.netKey))]}function db(t){if(t.length===1)return t[0].pack;let e=t.reduce((h,{pack:y})=>h+y.nodeCount,0),r=t.reduce((h,{pack:y})=>h+y.elementCount,0),s=t.reduce((h,{pack:y})=>h+y.corners.length,0),n=new Int32Array(e*2),a=new Uint32Array(s),i=new Uint32Array(r+1),o=[];for(let{pack:h}of t)for(let y of h.fields)o.some(v=>v.name===y.name)||o.push({name:y.name,unit:y.unit});let c=o.map(({name:h,unit:y})=>({name:h,unit:y,values:new Float32Array(r).fill(NaN)})),l=[],d=[],u=[],b=[],g=0,p=0,f=0;for(let{key:h,pack:y}of t){n.set(y.nodes,g*2);for(let v=0;v<y.corners.length;v+=1)a[f+v]=y.corners[v]+g;for(let v=0;v<y.elementCount;v+=1)i[p+v+1]=f+y.cornerStart[v+1];for(let v of y.fields)c.find(x=>x.name===v.name).values.set(v.values,p);for(let v of y.layers){let x=new Uint32Array(v.element.length);for(let M=0;M<x.length;M+=1)x[M]=v.element[M]+p;l.push({...v,element:x,elementBase:p+v.elementBase,byElement:void 0,source:h})}d.push(...y.markers);for(let v of y.edgeRanges)u.push({...v,first:v.first+p});b.push({key:h,elementBase:p,elementCount:y.elementCount}),g+=y.nodeCount,p+=y.elementCount,f+=y.corners.length}let m=t[0].pack;return{header:{...m.header,label:m.header.group?`group ${m.header.group}`:m.header.label},nodes:n,corners:a,cornerStart:i,nodeCount:e,elementCount:r,group:m.group,edgeRanges:u,layers:l,domain:null,fields:c,markers:d,sources:b}}function wS(t,e){return t.layers.map(r=>({layer:r,field:r.fields?.find(s=>s.name===e)||null})).filter(r=>r.field)}function un(t){let e=t.fields.map(r=>({name:r.name,unit:r.unit,scope:"element",range:Qp(r.values)}));for(let r of t.layers)for(let s of r.fields||[]){let n=e.find(i=>i.name===s.name),a=Qp(s.values);n?n.scope==="layer"&&a&&(n.range=n.range?[Math.min(n.range[0],a[0]),Math.max(n.range[1],a[1])]:a):e.push({name:s.name,unit:s.unit,scope:"layer",range:a})}return e}var MS=2e-6,kS=3e-6,ub=3e38,yi=4294967295,fb=192,Qc=pt,Jc=48,SS=Object.freeze({edges:"copper",pieces:"layers",markers:!0,edgeWidth:1.25,edgeFadePx:3,edgeColor:"#14181d",edgeOpacity:.85,copperEdgeColor:"#7a3e0c",highlight:"#ff3b30",colorBy:null,colormap:Rr.fieldColormap,range:null,threshold:null});function es(t){let e=String(t).replace(/^#/,"");if(!/^[0-9a-fA-F]{6}$/.test(e))throw new TypeError(`colour ${t} is not #rrggbb`);return[0,2,4].map(r=>Number.parseInt(e.slice(r,r+2),16)/255)}function hb(t={},e=SS,r=null){let s={...e,...t||{}};if(Gs(s.colormap),es(s.edgeColor),es(s.highlight),es(s.copperEdgeColor),s.edges===!0&&(s.edges="copper"),s.edges===!1&&(s.edges="off"),!["off","copper","all"].includes(s.edges))throw new TypeError(`edges must be off, copper or all, not ${s.edges}`);if(!["layers","domain","none"].includes(s.pieces))throw new TypeError(`pieces must be layers, domain or none, not ${s.pieces}`);for(let n of["edgeWidth","edgeFadePx"]){if(!(Number(s[n])>=0&&Number(s[n])<=32))throw new RangeError(`${n} must be in [0, 32]`);s[n]=Number(s[n])}if(s.edgeOpacity=Math.min(1,Math.max(0,Number(s.edgeOpacity))),s.range!=null&&!(Array.isArray(s.range)&&s.range.length===2&&s.range.every(Number.isFinite)))throw new TypeError("range is [min, max] or null");if(s.threshold!=null){let{value:n,hide:a="below",field:i=null}=s.threshold;if(!Number.isFinite(Number(n)))throw new TypeError("threshold.value must be a number");if(a!=="below"&&a!=="above")throw new TypeError("threshold.hide is below or above");s.threshold={value:Number(n),hide:a,field:i??null}}if(r){for(let n of[s.colorBy,s.threshold&&(s.threshold.field??s.colorBy)])if(n&&!un(r).some(a=>a.name===n))throw new Error(`the mesh pack has no element field ${n}`);if(s.threshold&&!(s.threshold.field??s.colorBy))throw new Error("a threshold needs a field (threshold.field or colorBy)")}return s}function ES(t){let e=uo[t%uo.length],r=[.86,.87,.88];return e.map((s,n)=>s*.3+r[n]*.7)}function TS(t,e){let r=new Map;for(let s of t){let n=(e||[]).filter(d=>d.key===s&&(d.role===void 0||d.role==="copper"));if(!n.length)continue;let a=n[0],i=!!a.bottom,o=i?-1:1,c=i?a.zBottom??Math.min(...n.map(d=>d.z)):a.zTop??Math.max(...n.map(d=>d.z)),l=0;if(a.outer)for(let d of e)(d.role==="mask"||d.role==="paste"||d.role==="silk")&&!!d.faceDown===i&&(l=Math.max(l,o*(d.z-c)));r.set(s,{layerId:Number(a.layerId),face:c,sign:o,coat:l})}return r}var AS=`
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

const PALETTE = ${Qc}u;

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
  let t = clamp((value - view.range.x) / max(view.range.y - view.range.x, 1e-30), 0.0, 1.0) * ${pt-1}.0;
  let i = u32(floor(t));
  let j = min(i + 1u, ${pt-1}u);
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
`,IS={color:{srcFactor:"src-alpha",dstFactor:"one-minus-src-alpha"},alpha:{srcFactor:"one",dstFactor:"one-minus-src-alpha"}},vi=class{constructor(e){this.renderer=e,this.device=e.device,this.pack=null,this.style=hb(),this.selected=-1,this.viewScratch=new ArrayBuffer(fb),this.view=this.device.createBuffer({label:"mesh-view",size:fb,usage:GPUBufferUsage.UNIFORM|GPUBufferUsage.COPY_DST}),this.empty=this.storage(new Float32Array([ub,0,0,0]),"mesh-empty"),this.buffers=[],this.values=null,this.paletteData=Xr(this.style.colormap,pt)}get shown(){return!!this.pack}storage(e,r){let s=this.device.createBuffer({label:r,size:Math.max(16,Math.ceil(e.byteLength/4)*4),usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST});return e.byteLength&&this.device.queue.writeBuffer(s,0,e.buffer,e.byteOffset,e.byteLength),s}pipelines(){if(this.compiled)return this.compiled;let{device:e,renderer:r}=this,s=Array.from({length:8},(o,c)=>({binding:c,visibility:GPUShaderStage.VERTEX|GPUShaderStage.FRAGMENT,buffer:{type:c===0?"uniform":"read-only-storage"}}));this.layout=e.createBindGroupLayout({label:"mesh",entries:s});let n=e.createPipelineLayout({bindGroupLayouts:[this.layout]}),a=e.createShaderModule({label:"mesh",code:AS}),i=(o,c,l,{blend:d=!1,depthWrite:u=!1}={})=>e.createRenderPipeline({label:`mesh-${o}`,layout:n,vertex:{module:a,entryPoint:c},fragment:{module:a,entryPoint:l,targets:[{format:r.format,...d?{blend:IS}:{}}]},primitive:{topology:"triangle-list",cullMode:"none"},depthStencil:{format:r.depthFormat,depthWriteEnabled:u,depthCompare:"greater-equal"},multisample:{count:r.sampleCount||1}});return this.compiled={pieces:i("pieces","vs_piece","fs_piece",{blend:!0,depthWrite:!0}),elements:i("elements","vs_element","fs_element",{blend:!0}),markers:i("markers","vs_marker","fs_marker",{blend:!0})},this.compiled}setPack(e){if(e===this.pack)return;if(this.release(),this.pack=e||null,this.selected=-1,!e){this.renderer.invalidate?.();return}this.slices=cb(e);let r=lb(e),s=f=>(this.buffers.push(f),f);this.nodes=s(this.storage(e.nodes,"mesh-nodes"));let n=new Uint32Array(e.cornerStart.length+e.corners.length+e.nodes.length);n.set(e.cornerStart,0),n.set(e.corners,e.cornerStart.length),n.set(new Uint32Array(e.nodes.buffer,e.nodes.byteOffset,e.nodes.length),e.cornerStart.length+e.corners.length),this.elementBases={corners:e.cornerStart.length,nodes:e.cornerStart.length+e.corners.length},this.elementData=s(this.storage(n,"mesh-element-data"));let a=_S(e);this.outlineStart=a.start,this.outlineCorners=s(this.storage(a.corners,"mesh-outline-corners")),this.outlineOwners=s(this.storage(a.owners,"mesh-outline-owners")),this.edgeRanges=e.edgeRanges.map(f=>({slot:this.slices.indexOf(f.sliceKey),first:a.start[f.first]*3,count:(a.start[f.first+f.count]-a.start[f.first])*3}));let i=e.layers.map(f=>({...f,tint:ES(r.indexOf(f.netKey))}));if(e.domain)for(let f of this.slices)i.push({...e.domain,sliceKey:f,tint:[.78,.79,.8],domain:!0});let o=i.reduce((f,m)=>f+m.vertices.length,0),c=i.reduce((f,m)=>f+m.triangles.length,0),l=new Int32Array(o),d=new Uint32Array(c),u=new Uint32Array(c/3);this.layers=[];let b=0,g=0;for(let f of i){l.set(f.vertices,b);let m=b/2;for(let y=0;y<f.triangles.length;y+=1)d[g+y]=f.triangles[y]+m;let h=RS(f,e);for(let y=0;y<f.element.length;y+=1)u[g/3+y]=(f.element[y]|h[y]<<29)>>>0;this.layers.push({sliceKey:f.sliceKey,tint:f.tint,domain:!!f.domain,fields:f.domain?[]:f.fields||[],elementBase:f.elementBase||0,first:g,count:f.triangles.length}),b+=f.vertices.length,g+=f.triangles.length}this.pieceVertices=s(this.storage(l,"mesh-piece-vertices")),this.pieceTriangles=s(this.storage(d,"mesh-piece-triangles")),this.pieceOwners=s(this.storage(u,"mesh-piece-owners"));let p=[];for(let f of e.markers)for(let m of f.sliceKeys)p.push(f.x*1e-9,-f.y*1e-9,f.radius*1e-9,this.slices.indexOf(m));this.ringCount=p.length/4,this.rings=s(this.storage(Float32Array.from(p),"mesh-markers")),this.placeCount=this.slices.length+this.layers.length,this.placeData=new Float32Array(this.placeCount*(Jc/4)),this.placeWords=new Uint32Array(this.placeData.buffer),this.table=s(this.device.createBuffer({label:"mesh-table",size:Qc*16+Math.max(Jc,this.placeData.byteLength),usage:GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST})),this.writePalette(),this.placements=null,this.placementsFor=null,this.bindGroups=null,this.applyStyle()}setStyle(e){let r=hb(e,this.style,this.pack),s=r.colormap!==this.style.colormap;return this.style=r,s&&this.writePalette(),this.applyStyle(),this.style}setSelection(e){this.selected=Number.isInteger(e)&&e>=0?e:-1,this.renderer.invalidate?.()}writePalette(){this.paletteData=Xr(this.style.colormap,pt),this.table&&this.device.queue.writeBuffer(this.table,0,this.paletteData),this.renderer.invalidate?.()}valuesBuffer(){let{pack:e}=this;if(!this.style.colorBy&&!this.style.threshold)return this.values?.buffer||this.empty;if(this.values)return this.values.buffer;let r=[...e.fields.map(o=>({field:o,layer:null})),...this.layers.flatMap(o=>o.fields.map(c=>({field:c,layer:o})))],s=r.reduce((o,{field:c})=>o+c.values.length,0),n=new Float32Array(s+4).fill(ub),a=new Map,i=0;for(let{field:o,layer:c}of r){for(let l=0;l<o.values.length;l+=1)Number.isFinite(o.values[l])&&(n[i+l]=o.values[l]);a.set(c?`${this.layers.indexOf(c)}:${o.name}`:o.name,i),i+=o.values.length}return this.values={buffer:this.storage(n,"mesh-values"),bases:a,vertexBase:s},this.values.buffer}fieldBase(e){return(e&&this.values?.bases.get(e))??this.values?.vertexBase??0}layerBase(e,r){return(r?this.values?.bases.get(`${e}:${r}`):void 0)??yi}scopeOf(e){return!e||!this.pack?null:Zr(this.pack,e)?"element":"layer"}colorRange(){let{colorBy:e,range:r}=this.style;return!e||!this.pack?[0,1]:r||un(this.pack).find(s=>s.name===e)?.range||[0,1]}thresholdField(){let{threshold:e,colorBy:r}=this.style;return e?e.field??r:null}applyStyle(){if(!this.pack)return;this.pipelines();let e=this.valuesBuffer();if(this.bindGroups?.values===e){this.renderer.invalidate?.();return}let r=(s,n,a)=>this.device.createBindGroup({layout:this.layout,entries:[this.view,this.table,e,s,n,a,this.rings,this.elementData].map((i,o)=>({binding:o,resource:{buffer:i}}))});this.bindGroups={elements:r(this.nodes,this.outlineCorners,this.outlineOwners),pieces:r(this.pieceVertices,this.pieceTriangles,this.pieceOwners),values:e},this.renderer.invalidate?.()}slicePlacements(){let e=this.renderer.analytic?.slices||null;return this.placementsFor!==e&&(this.placements=TS(this.slices,e),this.placementsFor=e),this.placements}unmatchedSlices(){if(!this.pack)return[];let e=this.slicePlacements();return this.slices.filter(r=>!e.has(r))}sliceZ(e,r,s=!0){let n=this.slicePlacements().get(e);if(!n)return null;let a=r?.[n.layerId]||0;return n.face+a+n.sign*(n.coat+(s?kS:MS))}sliceShown(e,r){let s=this.slicePlacements().get(e);return!!s&&(!r||r.has(s.layerId))}encode(e,r,s,n){if(!this.pack||!this.bindGroups)return{draws:0,triangles:0};let a=this.pipelines(),{style:i}=this,o=this.placeData,c=this.placeWords,l=Jc/4,d=new Set,u=(E,T,A,_,I,R)=>{let N=E*l;o.set([T??0,A??0,_?1:0,0],N),o.set(I,N+4),c.set(R,N+8)};this.slices.forEach((E,T)=>{let A=this.sliceShown(E,n);u(T,this.sliceZ(E,s,!1),this.sliceZ(E,s,!0),A,[0,0,0,0],[yi,yi,0,0]),A&&d.add(T)});let b=this.scopeOf(i.colorBy)==="layer"?i.colorBy:null,g=this.scopeOf(this.thresholdField())==="layer"?this.thresholdField():null,p=[],f=i.pieces==="none"?"layers":i.pieces,m=i.pieces!=="none",h=m||i.edges!=="off";this.layers.forEach((E,T)=>{let A=this.slices.length+T,_=h&&f===(E.domain?"domain":"layers")&&this.sliceShown(E.sliceKey,n);u(A,this.sliceZ(E.sliceKey,s,!1),0,_,[...E.tint,1],[this.layerBase(T,b),this.layerBase(T,g),E.elementBase,m?1:0]),_&&E.count&&p.push({slot:A,layer:E})}),this.device.queue.writeBuffer(this.table,Qc*16,o),this.writeView(r,{colorLayer:b,limitLayer:g});let y=0,v=0;if(p.length){e.setPipeline(a.pieces),e.setBindGroup(0,this.bindGroups.pieces);for(let{slot:E,layer:T}of p)e.draw(T.count,1,T.first,E),y+=1,v+=T.count/3}let x=i.edges==="all"?this.edgeRanges.filter(E=>d.has(E.slot)&&E.count):[],M=this.selected;if(i.edges!=="all"&&M>=0&&M<this.pack.elementCount){let E=this.outlineStart[M]*3,T=(this.outlineStart[M+1]-this.outlineStart[M])*3;x=this.pack.edgeRanges.filter(_=>M>=_.first&&M<_.first+_.count).map(_=>({slot:this.slices.indexOf(_.sliceKey),first:E,count:T})).filter(_=>d.has(_.slot))}if(x.length){e.setPipeline(a.elements),e.setBindGroup(0,this.bindGroups.elements);for(let E of x)e.draw(E.count,1,E.first,E.slot),y+=1,v+=E.count/3}return i.markers&&this.ringCount&&d.size&&(e.setPipeline(a.markers),e.setBindGroup(0,this.bindGroups.elements),e.draw(6,this.ringCount),y+=1,v+=this.ringCount*2),{draws:y,triangles:v}}writeView(e,{colorLayer:r=null,limitLayer:s=null}={}){let n=new Float32Array(this.viewScratch),a=new Uint32Array(this.viewScratch),{style:i}=this;n.fill(0),n.set(e,0),n.set([this.renderer.canvas?.width||1,this.renderer.canvas?.height||1],16),n[18]=i.edgeWidth,n[19]=i.edgeFadePx,n.set([...es(i.edgeColor),i.edgeOpacity],20),n.set([...es(i.highlight),1],24),n.set(this.colorRange(),28),n[30]=i.threshold?.value??0,a[31]=this.selected>=0?this.selected:yi,a[32]=i.colorBy?r?3:1:0,a[33]=i.threshold?i.threshold.hide==="above"?2:1:0,a[34]=this.fieldBase(r?null:i.colorBy),a[35]=this.fieldBase(s?null:this.thresholdField()),a[36]=this.values?.vertexBase??0,a[37]=s?1:0,a[38]={off:0,copper:1,all:2}[i.edges],a[39]=this.elementBases?.corners??0,n.set([...es(i.copperEdgeColor),.95],40),a[44]=this.elementBases?.nodes??0,this.device.queue.writeBuffer(this.view,0,this.viewScratch)}gpuMemoryBytes(){if(!this.pack)return 0;let e=this.view.size+(this.values?.buffer.size||0);for(let r of this.buffers)e+=r.size;return e}release(){for(let e of this.buffers)e.destroy();this.values?.buffer.destroy(),this.values=null,this.buffers=[],this.table=null,this.bindGroups=null,this.pack=null}destroy(){this.release(),this.view.destroy(),this.empty.destroy()}};function _S(t){let{corners:e,cornerStart:r,elementCount:s}=t,n=new Uint32Array(s+1);for(let c=0;c<s;c+=1)n[c+1]=n[c]+(r[c+1]-r[c]-2);let a=n[s],i=new Uint32Array(a*3),o=new Uint32Array(a);for(let c=0;c<s;c+=1){let l=r[c],d=r[c+1]-l,u=n[c];if(d===3){i.set(e.subarray(l,l+3),u*3),o[u]=(c|7<<29)>>>0;continue}let[b,g,p,f]=e.subarray(l,l+4);i.set([b,g,p],u*3),o[u]=(c|5<<29)>>>0,u+=1,i.set([b,p,f],u*3),o[u]=(c|3<<29)>>>0}return{start:n,corners:i,owners:o}}function RS(t,e){let{vertices:r,triangles:s,element:n}=t,a=s.length/3,i=new Int32Array(r.length/2),o=new Map;for(let b=0;b<i.length;b+=1){let g=`${r[b*2]},${r[b*2+1]}`,p=o.get(g);p===void 0&&o.set(g,p=o.size),i[b]=p}let c=o.size+1,l=(b,g)=>i[b]<i[g]?i[b]*c+i[g]:i[g]*c+i[b],d=new Map;for(let b=0;b<a;b+=1)for(let g=0;g<3;g+=1){let p=l(s[b*3+(g+1)%3],s[b*3+(g+2)%3]);d.set(p,(d.get(p)||0)+1)}let u=new Uint8Array(a);for(let b=0;b<a;b+=1){let g=n[b];for(let p=0;p<3;p+=1){let f=s[b*3+(p+1)%3],m=s[b*3+(p+2)%3];d.get(l(f,m))===1&&(BS(e,g,r[f*2],r[f*2+1],r[m*2],r[m*2+1])||(u[b]|=1<<p))}}return u}function BS(t,e,r,s,n,a){let i=t.cornerStart[e],o=t.cornerStart[e+1]-i;for(let c=0;c<o;c+=1){let l=t.corners[i+c]*2,d=t.corners[i+(c+1)%o]*2,[u,b,g,p]=[t.nodes[l],t.nodes[l+1],t.nodes[d],t.nodes[d+1]],f=Math.hypot(g-u,p-b)||1,m=(h,y)=>Math.abs((g-u)*(y-b)-(p-b)*(h-u))/f;if(m(r,s)<=2&&m(n,a)<=2)return!0}return!1}function pb(t){let e=new Map,r=null,s={},n=-1,a=null,i=f=>{let m=e.get(f);return m?.group?[...e].filter(([,h])=>h.group===m.group).map(([h,y])=>({key:h,pack:y})):[{key:f,pack:m}]},o=()=>{let f=t.renderer();return f?(f.meshOverlay??=new vi(f),f.meshOverlay):null},c=()=>r?a:null,l=f=>{let m=e.get(f);if(!m)return null;let h=tb(m,f),y=o(),v=m.group?i(f).map(E=>E.key):null,x=f===r||!!(r&&v?.includes(r)),M=x&&y?.pack?Object.fromEntries([...y.slicePlacements()].map(([E,T])=>[E,T.layerId])):null;return{...h,groupMembers:v,shown:x,sliceLayers:M,unmatchedSlices:f===r&&y?y.unmatchedSlices():null}},d=()=>{let f=o(),m=c();if(!f||!m)return[];let h=t.visibleLayers();return f.slices.filter(y=>f.sliceShown(y,h))},u=f=>{let m=o(),h=m?.style.threshold,y=m?.thresholdField();if(!h||!y||!Zr(f,y))return null;let v=Zr(f,y).values;return x=>sb(h,v[x])},b=(f,m,h=null)=>{let y=Yc(f,m);return y?{pack:r,...y,...h?{sliceKey:h}:{}}:null},g=f=>{n=Number.isInteger(f)?f:-1,o()?.setSelection(n)},p=f=>{let m=o();if(r=f!=null&&e.has(String(f))?String(f):null,n=-1,a=r?db(i(r)):null,!m)return r?l(r):null;if(m.setPack(c()),r)try{m.setStyle(s)}catch{s={},m.setStyle({colorBy:null,threshold:null,range:null})}return r?l(r):null};return{async loadMeshPack(f,{key:m=null}={}){let h=await eb(f instanceof Uint8Array?f:new Uint8Array(f)),y=String(m??(h.header.label||`mesh ${e.size+1}`));e.set(y,h);let v=r&&h.group&&e.get(r)?.group===h.group;return(y===r||v)&&p(r),l(y)},meshPacks(){return[...e.keys()].map(l)},setMeshPack:p,setMeshStyle(f){s={...s,...f||{}};let m=o();return!m||!c()?{...s}:m.setStyle(f||{})},setMeshSelection:g,meshElement(f){let m=c();return m?b(m,Number(f)):null},meshElementAt(f,m){let h=c(),y=o(),v=h&&y?t.worldRay(f,m):null;if(!v||Math.abs(v.direction[2])<1e-12)return null;let x=t.layerOffsets(),M=d().map(T=>({key:T,t:(y.sliceZ(T,x)-v.origin[2])/v.direction[2]})).filter(T=>T.t>0).sort((T,A)=>T.t-A.t),E=u(h);for(let{key:T,t:A}of M){let _=(v.origin[0]+A*v.direction[0])*1e9,I=-(v.origin[1]+A*v.direction[1])*1e9,R=h.edgeRanges.filter(P=>P.sliceKey===T),B=ib(h,_,I,P=>R.some(F=>P>=F.first&&P<F.first+F.count)&&(!E||E(P)));if(B<0)continue;let O=h.layers.filter(P=>P.sliceKey===T).map(P=>({layer:P,hit:ob(h,P,B,_,I)})).filter(P=>P.hit).map(({layer:P,hit:F})=>({netKey:P.netKey,piece:F.piece,...P.fields?.length?{fields:Object.fromEntries(P.fields.map(K=>{let $=K.values[B-(P.elementBase||0)];return[K.name,Number.isFinite($)?$:null]}))}:{}}));return{...b(h,B,T),pointMm:[_/1e6,I/1e6],copper:O}}return null},meshWorst({field:f,count:m=20,order:h=null}={}){let y=c();return y?rb(y,f,{count:m,order:h}):[]},frameMeshElement(f,{context:m=8,spanMm:h=null}={}){let y=c(),v=o(),x=y?Yc(y,Number(f)):null,M=y?y.edgeRanges.filter(F=>Number(f)>=F.first&&Number(f)<F.first+F.count).map(F=>F.sliceKey):[],E=d(),T=M.find(F=>E.includes(F))||M[0]||E[0],A=T?v.sliceZ(T,t.layerOffsets()):null;if(!x||A==null)return!1;let[_,I,R,N]=x.boundsMm,B=(h??Math.max(R-_,N-I)*m)/2,[O,P]=x.centroidMm;return t.frame([(O-B)/1e3,-(P+B)/1e3,A,(O+B)/1e3,-(P-B)/1e3,A]),g(x.index),!0},meshMarkers(){let f=c(),m=o();if(!f||!m)return[];let h=t.layerOffsets(),y=new Set(d());return f.markers.map(v=>{let x=v.sliceKeys.find(E=>y.has(E)),M=x?m.sliceZ(x,h):null;return{...v,client:M==null?null:t.project([v.x*1e-9,-v.y*1e-9,M])}})},meshStats(){let f=t.renderer()?.meshOverlay;return{packs:e.size,shown:r,selection:n,gpuMemoryBytes:f?.gpuMemoryBytes()||0,unmatchedSlices:f?.unmatchedSlices()||[],style:f?.pack?f.style:{...s}}},unloadMeshPack(f){let m=String(f);e.delete(m),m===r&&p(null)}}}var Zc=.001,bb=Object.freeze([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),NS=30,fn=Object.freeze({restricted:{color:[.55,.57,.6,1],label:"Restricted"},loading:{color:[.7,.76,.82,1],label:"Loading\u2026"},building:{color:[.62,.72,.84,1],label:"Building 3D view\u2026"},missing:{color:[.78,.76,.7,1],label:"No 3D view"},failed:{color:[.86,.6,.56,1],label:"3D view failed"},unknown:{color:[.78,.76,.7,1],label:""}}),gb=Object.freeze([Zc,0,0,0,0,Zc,0,0,0,0,Zc,0,0,0,0,1]);function CS([t,e,r]){return[1,0,0,0,0,1,0,0,0,0,1,0,t,e,r,1]}function OS([t,e,r]){return[t,0,0,0,0,e,0,0,0,0,r,0,0,0,0,1]}function el(t,e){return ot(gb,ot(t,e))}var PS=Object.freeze([1e3,0,0,0,0,0,-1e3,0,0,1e3,0,0,0,0,0,1]),FS=Object.freeze([1,0,0,0,0,0,-1,0,0,1,0,0,0,0,0,1]);function mb(t,e){let r=ot(t,e.matrixMm||bb);return el(r,e.url?FS:PS)}function yb(t,e){return ot(t,e||bb)}function xi(t,e){let r=e.minMm,s=e.maxMm.map((n,a)=>Math.max(n-r[a],.2));return ot(gb,ot(t,ot(CS(r),OS(s))))}function vb(t){return[1e3,0,0,0,0,1e3,0,0,0,0,1e3,0,0,0,-1e3*(Number(t?.[5])||0)+0,1]}function xb(t,e,r){return t.restricted?"restricted":!t.assetId||!e?"missing":r==="loaded"?null:r==="failed"?"failed":e.status==="ready"?e.bundleUrl?"loading":"building":fn[e.status]?e.status:"unknown"}function tl(t){return!!(t&&t.status==="ready"&&t.bundleUrl)}function wb(t,e){return!t||t.bundleUrl!==e.bundleUrl||t.loadState==="failed"?"create":t.loadState==="waiting"&&tl(e)?"load":"keep"}function Mb(t){return(t?.occurrences||[]).filter(e=>e.kind==="board"||e.kind==="entry"||e.restricted||(e.kind==="body"||e.kind==="part")&&e.model!=null)}function LS(t,e){if(!t)return[0,0,0];let r=Number(t.depth)||0,s=t.axis||[0,0,0],n=r*Math.max(0,Math.min(1,Number(e)||0))*NS;return[0,1,2].map(a=>(Number(s[a])||0)*n)}function kb(t,e,r){let s=LS(e,r);if(!s[0]&&!s[1]&&!s[2])return t;let n=[...t];return n[12]+=s[0],n[13]+=s[1],n[14]+=s[2],n}var je=10,jS=10,wi=t=>{let e=Sr(t);return e>1e-9?Z(t,1/e):null};function Eb(t,e,r,s=je,n=je){if(t.length<2)return t;let a=(c,l,d,u)=>{let b=d&&u>0?wi(d):null;if(!b)return null;let g=Sr(Re(l,c))/2;return g>1e-6?ae(c,Z(b,Math.min(u,g))):null},i=a(t[0],t[1],e,s),o=a(t[t.length-1],t[t.length-2],r,n);return[t[0],...i?[i]:[],...t.slice(1,-1),...o?[o]:[],t[t.length-1]]}function Sb(t){let e=0;for(let r=1;r<t.length;r+=1)e+=Sr(Re(t[r],t[r-1]));return e}function Tb(t,e=0){if(t.length<3)return{samples:[...t],lengthMm:Sb(t),minRadiusMm:null,violations:[]};let r=[t[0]],s=null,n=[];for(let a=1;a<t.length-1;a+=1){let[i,o,c]=[t[a-1],t[a],t[a+1]],l=Sr(Re(o,i)),d=Sr(Re(c,o)),u=wi(Re(o,i)),b=wi(Re(c,o));if(!u||!b){r.push(o);continue}let g=Math.acos(Math.max(-1,Math.min(1,Te(u,b))));if(g<1e-6){r.push(o);continue}if(Math.PI-g<1e-6){if(r.push(o),s=0,e>0){let _=Math.min(l,d)*.25,I=Re(o,Z(u,_)),R=ae(o,Z(b,_));n.push({atMm:o,radiusMm:0,arcSamplesMm:[...I,...o,...R]})}continue}let p=Math.min(l,d)/2,f=p/Math.tan(g/2);(s===null||f<s)&&(s=f);let m=Re(o,Z(u,p)),h=ae(o,Z(b,p)),y=wi(Re(b,u));if(!y){r.push(o);continue}let v=ae(o,Z(y,Math.hypot(p,f))),x=Re(m,v),M=Re(h,v),E=Math.max(2,Math.ceil(g*180/Math.PI/jS)),T=Math.sin(g),A=[];for(let _=0;_<=E;_+=1){let I=_/E,R=ae(v,ae(Z(x,Math.sin((1-I)*g)/T),Z(M,Math.sin(I*g)/T)));r.push(R),A.push(R)}e>0&&f<e&&n.push({atMm:A[Math.floor(A.length/2)],radiusMm:f,arcSamplesMm:A.flat()})}return r.push(t[t.length-1]),{samples:r,lengthMm:Sb(r),minRadiusMm:s,violations:n}}function Ab(t,e=null,r=null,s=je,n=je){return Tb(Eb(t,e,r,s,n),0).samples}function ts(t,{normalA:e=null,normalB:r=null,exitA:s=je,exitB:n=je,minBendRadiusMm:a=0}={}){return Tb(Eb(t,e,r,s,n),a)}var rl=[.96,.62,.04,1],Ib=[.22,.74,.97,1],DS=[.94,.15,.18,.96],_b=.45,US=new Set(["waypoint","branch-point","auto"]),zS=new Set(["bend","clearance"]),Mt=t=>Array.isArray(t)?t:[],mr=t=>Number.isFinite(t),hn=t=>!!(t&&t.length>=3&&mr(t[0])&&mr(t[1])&&mr(t[2])),Rb=t=>Array.isArray(t)&&t.length>=3?[Number(t[0])||0,Number(t[1])||0,Number(t[2])||0,t.length>3?Math.max(0,Math.min(1,Number(t[3]))):1]:[...rl];function GS(t){let e=t?.exitMm;if(Array.isArray(e)&&e.length>=2)return[Number.isFinite(Number(e[0]))&&Number(e[0])>=0?Number(e[0]):je,Number.isFinite(Number(e[1]))&&Number(e[1])>=0?Number(e[1]):je];if(e!=null&&Number.isFinite(Number(e))&&Number(e)>=0){let r=Number(e);return[r,r]}return[je,je]}function Bb(t){let e=Mt(t.pathMm);if(e.length<2||!e.every(hn))return{};let r=i=>hn(i)?i.slice(0,3).map(Number):null,s=Array.isArray(t.normals)?[r(t.normals[0]),r(t.normals[1])]:[null,null],n=GS(t),a=Number(t.minBendRadiusMm)>0?Number(t.minBendRadiusMm):0;return{pathMm:e.map(i=>i.slice(0,3).map(Number)),normals:s,exitMm:n,...a>0?{minBendRadiusMm:a}:{}}}function KS(t){let e=[];for(let r of Mt(t)){let s=Number(r?.radiusMm);if(!(s>0))continue;let n=o=>mr(Number(o))?Number(o):0,a=o=>hn(o)?o.slice(0,3).map(Number):null,i=Array.isArray(r.endsMm)?[a(r.endsMm[0]),a(r.endsMm[1])]:null;e.push({xMm:n(r.xMm),yMm:n(r.yMm),radiusMm:s,color:Rb(r.color),ringMm:n(r.ringMm),layMm:n(r.layMm),phase:n(r.phase),...i&&(i[0]||i[1])?{endsMm:i}:{}})}return e.length?{strands:e}:{}}function Mi(t){let e=t?.samplesMm;if(Array.isArray(e)&&e.length>=6&&e.length%3===0&&e.every(mr))return[...e];let r=Bb(t);if(!r.pathMm)return null;let[s,n]=r.exitMm??[je,je],a=Ab(r.pathMm,r.normals[0],r.normals[1],s,n).flat();return a.length>=6&&a.every(mr)?a:null}function Nb(t){let e=[];for(let r of Mt(t)){let s=r?.harness;if(typeof s=="string")for(let n of Mt(r.segments)){let a=Bb(n),i=Number(n.radiusMm);if(!(i>0))continue;let o=null,c=[];if(Array.isArray(n?.samplesMm)&&n.samplesMm.length>=6&&n.samplesMm.length%3===0&&n.samplesMm.every(mr)){if(o=[...n.samplesMm],a.pathMm&&a.minBendRadiusMm>0){let[d,u]=a.exitMm??[je,je];c=ts(a.pathMm,{normalA:a.normals[0],normalB:a.normals[1],exitA:d,exitB:u,minBendRadiusMm:a.minBendRadiusMm}).violations}}else if(a.pathMm){let[d,u]=a.exitMm??[je,je],b=ts(a.pathMm,{normalA:a.normals[0],normalB:a.normals[1],exitA:d,exitB:u,minBendRadiusMm:a.minBendRadiusMm??0}),g=b.samples.flat();g.length>=6&&g.every(mr)&&(o=g,c=b.violations)}if(!o)continue;let l=String(n.id??e.length);e.push({harness:s,id:l,samplesMm:o,radiusMm:i,color:Rb(n.color),selected:!!n.selected,preview:!!n.preview,...typeof n.pattern=="string"?{pattern:n.pattern}:{},...KS(n.strands),...a}),c.forEach((d,u)=>{d.arcSamplesMm.length>=6&&e.push({harness:s,id:`${l}:mbr:${u}`,samplesMm:d.arcSamplesMm,radiusMm:i*1.18,color:[...DS],selected:!1,preview:!!n.preview,violation:!0})})}}return e}function Cb(t){let e=[],r=[];for(let s of Mt(t)){let n=s?.harness;if(typeof n=="string"){for(let a of Mt(s.handles))hn(a?.positionMm)&&e.push({harness:n,id:String(a.id??`${n}:handle:${e.length}`),kind:US.has(a.kind)?a.kind:"waypoint",positionMm:a.positionMm.slice(0,3).map(Number),selected:!!a.selected});for(let a of Mt(s.flags))!hn(a?.atMm)||!zS.has(a.kind)||r.push({harness:n,id:String(a.id??`${n}:flag:${r.length}`),kind:a.kind,atMm:a.atMm.slice(0,3).map(Number),label:String(a.label??"")})}}return{handles:e,flags:r}}function Ob(t,e){return JSON.stringify([!!t,Mt(e)])}function Pb(t,e){return t?JSON.stringify(Mt(e).map(r=>({harness:r?.harness,segments:Mt(r?.segments).map(s=>({id:s?.id,samplesMm:s?.samplesMm,pathMm:s?.pathMm,normals:s?.normals,exitMm:s?.exitMm,minBendRadiusMm:s?.minBendRadiusMm,radiusMm:s?.radiusMm,strands:Mt(s?.strands).map(n=>({xMm:n?.xMm,yMm:n?.yMm,radiusMm:n?.radiusMm,ringMm:n?.ringMm,layMm:n?.layMm,phase:n?.phase,endsMm:n?.endsMm}))}))}))):"off"}var VS=(t,e)=>t.length===e.length&&t.every((r,s)=>Math.abs(r-e[s])<1e-9);function Lb(t,e){let r=new Map;if(!t||!e||t===e)return r;let s=new Map((t.occurrences??[]).map(n=>[n.path,n.worldMatrix]));for(let n of e.occurrences??[]){let a=s.get(n.path);a&&n.worldMatrix&&!VS(a,n.worldMatrix)&&r.set(n.path,ot(n.worldMatrix,Lo(a)))}return r}function sl(t,e,r){let[s,n,a]=[e[3*r],e[3*r+1],e[3*r+2]];return[t[0]*s+t[4]*n+t[8]*a+t[12]-s,t[1]*s+t[5]*n+t[9]*a+t[13]-n,t[2]*s+t[6]*n+t[10]*a+t[14]-a]}function HS(t,e){let r=t.length/3;return e.map(s=>{let n=0,a=1/0;for(let i=0;i<r;i+=1){let o=Math.hypot(t[3*i]-s[0],t[3*i+1]-s[1],t[3*i+2]-s[2]);o<a&&([n,a]=[i,o])}return n}).sort((s,n)=>s-n)}var Fb=t=>t*t*(3-2*t);function qS(t,e,r,s){let n=t.length/3,a=[0];for(let d=1;d<n;d+=1)a.push(a[d-1]+Math.hypot(t[3*d]-t[3*d-3],t[3*d+1]-t[3*d-2],t[3*d+2]-t[3*d-1]));let i=a[s.length?s[0]:n-1],o=a[s.length?s[s.length-1]:0],c=a[n-1],l=[...t];for(let d=0;d<n;d+=1){let u=a[d],b=e&&i>0?Fb(Math.max(0,1-u/i)):0,g=r&&c-o>0?Fb(Math.max(0,(u-o)/(c-o))):0,p=b?sl(e,t,d):[0,0,0],f=g?sl(r,t,d):[0,0,0];for(let m=0;m<3;m+=1)l[3*d+m]+=b*p[m]+g*f[m]}return l}function jb(t,e){return!e?.size||!Array.isArray(t)?t:t.map(r=>{let s=!1,n=(r.segments??[]).map(a=>{let[i,o]=Array.isArray(a.ends)?a.ends:[],c=i!=null&&e.get(i)||null,l=o!=null&&e.get(o)||null,d=Mi(a);if(!c&&!l||!d)return a;s=!0;let u=`${a.id}:`,b=(r.handles??[]).filter(m=>m.kind==="waypoint"&&String(m.id).startsWith(u)),g=HS(d,b.map(m=>m.positionMm)),p=(m,h)=>m&&h?h.map((y,v)=>h[v]+sl(m,h,0)[v]):h,f=Array.isArray(a.strands)?a.strands.map(m=>m.endsMm?{...m,endsMm:[p(c,m.endsMm[0]),p(l,m.endsMm[1])]}:m):a.strands;return{...a,samplesMm:qS(d,c,l,g),...f?{strands:f}:{}}});return s?{...r,segments:n}:r})}var WS=12e4,Ub=16,XS=15,zb=10,Db=t=>t<=0?0:t>=1?1:t*t*(3-2*t);function $S(t){let e=[];for(let r=0;r+2<t.length;r+=3)e.push([t[r],t[r+1],t[r+2]]);return e}function YS(t,e){if(!(e>0))return t;let r=[t[0]];for(let s=1;s<t.length;s+=1){let[n,a]=[t[s-1],t[s]],i=Math.max(1,Math.ceil(Math.hypot(a[0]-n[0],a[1]-n[1],a[2]-n[2])/e));for(let o=1;o<=i;o+=1)r.push([0,1,2].map(c=>n[c]+(a[c]-n[c])*o/i))}return r}function Gb(t){let e=0;for(let r of t)r.ringMm>0&&r.layMm>0&&(!e||r.layMm<e)&&(e=r.layMm);return e}function JS(t,e){let r=Gb(e),s=$S(t),n=s.slice(1).reduce((f,m,h)=>f+Math.hypot(m[0]-s[h][0],m[1]-s[h][1],m[2]-s[h][2]),0),a=e.some(f=>f.endsMm)?Math.min(XS,n/3):0,i=[r/Ub,a/zb].filter(f=>f>0),o=YS(s,i.length?Math.min(...i):0);if(o.length<2)return e.map(()=>[]);let c=fc(o),l=uh(o),d=o.map((f,m)=>$e(c[m],l[m])),u=[0];for(let f=1;f<o.length;f+=1){let[m,h]=[o[f-1],o[f]];u.push(u[f-1]+Math.hypot(h[0]-m[0],h[1]-m[1],h[2]-m[2]))}let b=o.length-1,g=u[b],p=(f,m)=>{let h=[0,1,2].map(y=>f[y]-o[m][y]);return[0,1,2].reduce((y,v)=>[y[0]+h[v]*l[m][v],y[1]+h[v]*d[m][v]],[0,0])};return e.map(f=>{let m=new Array(o.length*3),h=f.ringMm>0&&f.layMm>0,[y,v]=f.endsMm??[null,null],[x,M]=[y?p(y,0):null,v?p(v,b):null];for(let E=0;E<o.length;E+=1){let T=h?(f.phase||0)+2*Math.PI*u[E]/f.layMm:0,A=(f.xMm||0)+(h?f.ringMm*Math.cos(T):0),_=(f.yMm||0)+(h?f.ringMm*Math.sin(T):0),I=x&&a?1-Db(u[E]/a):0,R=M&&a?1-Db((g-u[E])/a):0;I&&([A,_]=[A+(x[0]-A)*I,_+(x[1]-_)*I]),R&&([A,_]=[A+(M[0]-A)*R,_+(M[1]-_)*R]);for(let N=0;N<3;N+=1)m[E*3+N]=o[E][N]+A*l[E][N]+_*d[E][N]}return m})}function QS(t){let e=Gb(t.strands),r=Math.floor(t.samplesMm.length/3),s=t.strands.some(a=>a.endsMm)?2*zb:0;if(!e)return(r+s)*t.strands.length;let n=0;for(let a=3;a+2<t.samplesMm.length;a+=3)n+=Math.hypot(t.samplesMm[a]-t.samplesMm[a-3],t.samplesMm[a+1]-t.samplesMm[a-2],t.samplesMm[a+2]-t.samplesMm[a-1]);return(r+s+Math.ceil(n*Ub/e))*t.strands.length}function Kb(t,e=WS){let r=[],s=e;return t.forEach((n,a)=>{let i=n.strands?.length?QS(n):0;if(!i||i>s){r.push({...n,sourceIndex:a,strandIndex:-1});return}s-=i,JS(n.samplesMm,n.strands).forEach((o,c)=>{let l=n.strands[c];r.push({harness:n.harness,id:n.id,samplesMm:o,radiusMm:l.radiusMm,color:l.color,selected:n.selected,preview:n.preview,sourceIndex:a,strandIndex:c})})}),r}function Vb(t,e,r,s,{right:n,up:a}){if(!(s>0))return[...t];let i=e/s,o=-r/s;return t.map((c,l)=>c+n[l]*i+a[l]*o)}function Hb(t,e,r=3){return Math.hypot(e[0]-t[0],e[1]-t[1])>=r}function Wb({harness:t,target:e,fromMm:r,startPx:s,basis:n,pxPerMm:a,axis:i=null,axisPxPerMm:o=null}){return{harness:t,target:{kind:e.kind,id:e.id},fromMm:[...r],pointMm:[...r],startPx:[...s],basis:{right:[...n.right],up:[...n.up]},pxPerMm:a,axis:i?[...i]:null,axisPxPerMm:o?[...o]:null,moved:!1}}function Xb(t,e,r=3,s={}){if(!t||!t.moved&&!Hb(t.startPx,e,r))return null;let n;if(s.surfacePointMm)n=[...s.surfacePointMm];else if(t.axis&&t.axisPxPerMm){let a=aa([e[0]-t.startPx[0],e[1]-t.startPx[1]],t.axisPxPerMm),i=s.snapMm>0?Rs(a,s.snapMm):a;n=[t.fromMm[0]+t.axis[0]*i,t.fromMm[1]+t.axis[1]*i,t.fromMm[2]+t.axis[2]*i]}else n=Vb(t.fromMm,e[0]-t.startPx[0],e[1]-t.startPx[1],t.pxPerMm,t.basis);return{drag:{...t,moved:!0,pointMm:n},phase:t.moved?"move":"start"}}function $b(t){return{harness:t.harness,target:t.target,fromMm:[...t.fromMm],pointMm:[...t.pointMm]}}function Yb(t,e){if(!e?.moved||!Array.isArray(t))return t;let r=[0,1,2].map(i=>e.pointMm[i]-e.fromMm[i]),{kind:s,id:n}=e.target,a=s==="waypoint"?String(n).slice(0,String(n).lastIndexOf(":")):n;return t.map(i=>{if(i?.harness!==e.harness)return i;let o=(i.segments??[]).map(l=>{let d=Qb(l,s,n,l.id===a,e);if(d){let g=l.normals??[null,null],p=l.exitMm,f=Array.isArray(p)?Number(p[0]):p!=null?Number(p):je,m=Array.isArray(p)?Number(p[1]):p!=null?Number(p):je,h=ts(d,{normalA:g[0],normalB:g[1],exitA:f,exitB:m}).samples.flat();return{...l,pathMm:d,samplesMm:h}}let u=Mi(l),b=e2(u,s,l.id===a,e.fromMm);return b==null?l:{...l,samplesMm:t2(u,b,r)}}),c=(i.handles??[]).map(l=>l.id===n&&s!=="segment"?{...l,positionMm:[...e.pointMm]}:l);return{...i,segments:o,handles:c}})}function Jb(t,e){if(!e?.moved||!Array.isArray(t))return null;let r=t.find(p=>p?.harness===e.harness);if(!r)return null;let{kind:s,id:n}=e.target,a=s==="waypoint"?String(n).slice(0,String(n).lastIndexOf(":")):n,i=(r.segments??[]).find(p=>p.id===a);if(!i)return null;let o=Qb(i,s,n,!0,e);if(!o)return null;let c=i.normals??[null,null],l=i.exitMm,d=Array.isArray(l)?Number(l[0]):l!=null?Number(l):je,u=Array.isArray(l)?Number(l[1]):l!=null?Number(l):je,b=Number(i.minBendRadiusMm)>0?Number(i.minBendRadiusMm):0,g=ts(o,{normalA:c[0],normalB:c[1],exitA:d,exitB:u,minBendRadiusMm:b});return{bundle:a,lengthMm:Math.round(g.lengthMm*10)/10,minBendMm:g.minRadiusMm!=null?Math.round(g.minRadiusMm*10)/10:null,violations:g.violations.length}}var nl=.5,ki=(t,e)=>Math.hypot(t[0]-e[0],t[1]-e[1],t[2]-e[2])<=nl;function qb(t,e,r){let s=[0,1,2].map(o=>r[o]-e[o]),n=[0,1,2].map(o=>t[o]-e[o]),a=s[0]**2+s[1]**2+s[2]**2,i=a>0?Math.max(0,Math.min(1,(n[0]*s[0]+n[1]*s[1]+n[2]*s[2])/a)):0;return Math.hypot(n[0]-i*s[0],n[1]-i*s[1],n[2]-i*s[2])}function ZS(t,e,r){let s=[r[0]-e[0],r[1]-e[1],r[2]-e[2]],n=[t[0]-e[0],t[1]-e[1],t[2]-e[2]],a=s[0]**2+s[1]**2+s[2]**2,i=a>1e-12?Math.max(0,Math.min(1,(n[0]*s[0]+n[1]*s[1]+n[2]*s[2])/a)):0,o=[e[0]+s[0]*i,e[1]+s[1]*i,e[2]+s[2]*i];return{pt:o,d:Math.hypot(t[0]-o[0],t[1]-o[1],t[2]-o[2])}}function al(t,e,r=8){if(!Array.isArray(t)||!Array.isArray(e)||!(r>0))return null;let s=null;for(let n of e){let a=n?.points;if(!(!Array.isArray(a)||a.length<2))for(let i=0;i+1<a.length;i+=1){let{pt:o,d:c}=ZS(t,a[i],a[i+1]);c<=r&&(!s||c<s.distanceMm)&&(s={pointMm:o,trunkId:String(n.id??""),distanceMm:c})}}return s}function Qb(t,e,r,s,n){let a=Array.isArray(t.pathMm)&&t.pathMm.length>=2?t.pathMm.map(c=>[...c]):null;if(!a)return null;let i=[...n.pointMm];if(e==="branch-point"){let c=a.length-1;return!ki(a[0],n.fromMm)&&!ki(a[c],n.fromMm)?null:(ki(a[0],n.fromMm)&&(a[0]=i),ki(a[c],n.fromMm)&&(a[c]=i),a)}if(!s)return null;if(e==="waypoint"){let c=Number(String(r).slice(String(r).lastIndexOf(":")+1));return!Number.isInteger(c)||c+1>=a.length-1?null:(a[c+1]=i,a)}let o=0;for(let c=1;c+1<a.length;c+=1)qb(n.fromMm,a[c],a[c+1])<qb(n.fromMm,a[o],a[o+1])&&(o=c);return a.splice(o+1,0,i),a}function e2(t,e,r,s){if(!Array.isArray(t)||t.length<6)return null;let n=t.length/3,a=o=>Math.hypot(t[3*o]-s[0],t[3*o+1]-s[1],t[3*o+2]-s[2]);if(e==="branch-point")return a(0)<=nl?0:a(n-1)<=nl?n-1:null;if(!r)return null;let i=0;for(let o=1;o<n;o+=1)a(o)<a(i)&&(i=o);return i}function t2(t,e,r){let s=t.length/3,n=[0];for(let c=1;c<s;c+=1)n.push(n[c-1]+Math.hypot(t[3*c]-t[3*c-3],t[3*c+1]-t[3*c-2],t[3*c+2]-t[3*c-1]));let a=n[s-1],i=n[e],o=[...t];for(let c=0;c<s;c+=1){let l=n[c],d=l<=i?i>0?l/i:1:a>i?(a-l)/(a-i):1,u=d*d*(3-2*d);for(let b=0;b<3;b+=1)o[3*c+b]+=r[b]*u}return o}function r2(t,e,r){let s=e[0]-t[0],n=e[1]-t[1],a=s*s+n*n,i=a>0?Math.max(0,Math.min(1,((r[0]-t[0])*s+(r[1]-t[1])*n)/a)):0;return{t:i,distance:Math.hypot(t[0]+i*s-r[0],t[1]+i*n-r[1])}}function Zb(t,e,r,s,n=5){let a=null;return t.forEach((i,o)=>{let c=i.samplesMm,l=Math.floor(c.length/3),d=l?r([c[0],c[1],c[2]]):null;for(let u=0;u+1<l;u+=1){let b=[c[u*3+3],c[u*3+4],c[u*3+5]],g=r(b);if(d&&g){let{t:p,distance:f}=r2(d,g,e),m=[0,1,2].map(y=>c[u*3+y]+p*(b[y]-c[u*3+y])),h=n+i.radiusMm*s(m);f<=h&&(!a||f<a.distancePx)&&(a={index:o,sample:u,t:p,pointMm:m,distancePx:f})}d=g}}),a}var $8=512*1024*1024;var vg=230,Ml=document,Gt,G,tt,Ri,Bi,Ni,Ki,Vi,Ct,Ei,yn,kt,Ke,We,s2,bn,vn,ve,ll,xe,Hi,qi,it,ss,Pr,Nt,Sn,zt,ue=t=>Ml.querySelector(t),Cr=t=>Ml.querySelectorAll(t);function xg(t=document){Ml=t,Gt=ue("#app"),G=ue("#viewport"),tt=ue("#schematic-viewport"),Ri=ue("#schematic-dom-layer"),Bi=ue("#schematic-flow-overlay"),Ni=ue("#bom-view"),Ki=ue("#status")||{set textContent(e){}},Vi=ue("#viewer-kind")||{set textContent(e){}},Ct=ue("#selection")||{set textContent(e){}},Ei=ue("#diagnostics")||{set innerHTML(e){}},yn=ue("#scene-stats"),kt=ue("#layers"),Ke=ue("#search-controls"),We=ue("#view-controls"),it=ue("#stackup-workspace-view"),s2=ue("#fallback"),bn=ue("#panel-labels"),vn=ue("#schematic-labels"),ve=ue("#axis-gizmo"),ll=ue("#nav-gizmo"),xe=ue("#selection-card"),Hi=ue("#primary-heading"),qi=ue("#primary-description"),ss=ue("#mode-switch"),Pr=ue("#system-labels"),Nt=ue("#move-gizmo"),Sn=ue("#harness-overlay"),zt=ue("#system-help"),Gt.classList.add("workspace-pcb")}var n2=Object.freeze([{role:"soldermask",side:"front",name:"F.Mask"},{role:"soldermask",side:"back",name:"B.Mask"},{role:"silkscreen",side:"front",name:"F.SilkS"},{role:"silkscreen",side:"back",name:"B.SilkS"},{role:"paste",side:"front",name:"F.Paste"},{role:"paste",side:"back",name:"B.Paste"}]),a2={soldermask:"#1f6b45",silkscreen:"#f2f2f2",paste:"#a0a3a8"},wg="prism.3d.navigationSensitivity";function i2(){try{let t=globalThis.localStorage?.getItem(wg);return t==null?ws:Pn(t)}catch{return ws}}function o2(t){try{globalThis.localStorage?.setItem(wg,String(t))}catch{}}function Mg(){return{workspace:"pcb",clickSelect:!0,mode:"3d",activeNetId:0,selectedFeatureId:0,selectedOccurrence:0,selectionAnchor:null,showBoard:!0,showComponents:!0,showPlaceholders:!0,realisticColors:!0,hiddenBoardLayers:[],isolateNet:!1,savedShowBoard:!0,savedShowComponents:!0,preIsolationShowBoard:null,separation:0,navigationSensitivity:i2(),dragging:!1,dragMode:"orbit",panDepth:null,lastX:0,lastY:0,pointerStartX:0,pointerStartY:0,frameCpuMs:0,frameCpuP95Ms:0,frameIntervalMs:0,frameIntervalP95Ms:0,frameSamples:[],fps:0,frames:0,fpsAt:performance.now(),activeTab:"layers",selectedPageId:"",selectedSchematicFeature:null,schematicDragging:!1,schematicLastX:0,schematicLastY:0,schematicStartX:0,schematicStartY:0}}function ds(t={}){return{key:t.key??"board",topology:t.topology||window.__TOPOLOGY__||{},semanticGeometry:t.semanticGeometry||window.__SEMANTIC_GEOMETRY__||{},viewerReadiness:t.readiness||{stage:"semantic-ready",progress:100},assetCache:t.assetCache||null,deferComponents:!!t.deferComponents,scene:c2(),renderer:null,compareLayers:new Set,desiredCompareLayers:new Set,visible3dLayers:new Set,preIsolation3dLayers:null,preIsolationCompareLayers:null,highlightedNetIds:new Set,hiddenComponents:new Set,hiddenComponentRequest:null,loadedBytes:0,triangles:0,residentTileBytes:0,residentTileGpuBytes:0,residentTileTriangles:0,tileLoads:0,tileEvictions:0,tileSchedulerMs:0,lastTileScheduleAt:0,visibleTileIds:new Set,gpuBytes:0,analytic:null,analyticSource:null,analyticGeneration:0,asset:null,bundleUrl:"",loadState:"",abort:null}}function c2(){return{manifest:null,manifestUrl:"",layers:[],copperLayers:[],nets:[],features:new Map,tiles:new Map,loaded:new Set,loading:new Map,failed:new Map,residentTiles:new Map,componentFeatures:new Map,componentModelCounts:new Map,componentTier:"idle",componentFailures:0,componentRetryAt:0,componentEntries:[],componentsWantedAt:0,componentEvictions:0,runtimeBounds:null,layerZOffsets:new Float32Array(256),layerZOffsetSignature:""}}function kg(){return{key:"",started:0,from:new Map,current:new Map}}function Sg(){return{phase:"idle",previous:new Set,target:new Set,previousOffsets:new Map,started:0}}function Eg(){return{manifest:null,manifestUrl:"",pages:[],byId:new Map,activeNetUid:"",visiblePages:[],fitted:!1,rendererMode:new URLSearchParams(location.search).get("schematicRenderer")||"svg-dom",domFallbackReason:""}}var k=Mg(),S=ds(),w=null,qe=kg(),le=Sg(),X=Eg(),Ci=[],l2=5e3;var U,ge,St,D,Ie,wr=new Map,Bt=performance.now(),Xe=0,ns=0,En=null,Oi=null,Pi=null,il=!1,Ye=!1,dl=null,us=()=>!0,xn=!0;function Tg(t){let e=new Map((t.components||[]).map(s=>[s.uid,s])),r={};for(let s of t.terminals||[]){let n=s.net_uid;if(!n)continue;let a=e.get(s.component_uid)||{},i={designator:s.designator||a.designator||"",pin:s.pin||"",value:a.value||"",pcb_pad_id:s.pcb_pad_id||"",pcb_pad_source_uid:s.pcb_pad_source_uid||""};r[n]||(r[n]={terminals:[]});let o=r[n].terminals;o.some(c=>c.designator===i.designator&&c.pin===i.pin)||o.push(i)}return r}function d2(t,e=S){if(!t||!e.scene?.features)return 0;let r=t.pcb_pad_source_uid||"";if(!r&&t.pcb_pad_id&&(r=(e.topology?.physical_objects||[]).find(n=>n.uid===t.pcb_pad_id)?.source_ids?.[0]||""),!r)return 0;for(let[s,n]of e.scene.features.entries())if(n.sourceUid===r&&n.kind==="pad")return s;return 0}function kl(t,e=S){return!t||!e.topology||!e.topology.components?null:e.topology.components.find(r=>r.designator===t)}function Si(t,e){for(let r of Object.keys(t))delete t[r];Object.assign(t,e)}function Ag(){if(ns&&(cancelAnimationFrame(ns),ns=0),window.removeEventListener("keydown",t0),w){for(let t of w.boards.values())t.abort?.abort(),wn(t);w.scene.dispose(),w=null,S.renderer=null}wn(),Po(),S.renderer?.dispose?.(),S.renderer=null,U=null,ge?.dispose?.(),ge=null,St=null,En=null,us=()=>!0,xn=!0}function Ig(){return Xe+=1,Ag(),Si(k,Mg()),S=ds(),Si(qe,kg()),Si(le,Sg()),Si(X,Eg()),Ci=[],ut=null,vr=!1,as=!1,ml=NaN,yl=NaN,vl="",xr=null,Ne.at=0,Ne.movedAt=0,Ne.interactive=!1,Ne.key="",D=null,Ie=null,wr=new Map,Bt=performance.now(),Xe}function _g(t){t===Xe&&(Xe+=1,Ag())}function Or(t){t!==Xe||ns||(ns=requestAnimationFrame(e=>{ns=0,TE(e,t)}))}function De(t){return t===Xe}async function Rg(t={}){let e=Ig(),r={};if(S.topology=t.topology||window.__TOPOLOGY__||{},S.topology&&!S.topology.net_details&&(S.topology.net_details=Tg(S.topology)),S.semanticGeometry=t.semanticGeometry||window.__SEMANTIC_GEOMETRY__||{},S.viewerReadiness=t.readiness||S.semanticGeometry.readiness||{stage:"semantic-ready",progress:100},En=typeof t.onSelectionChange=="function"?t.onSelectionChange:null,Pi=typeof t.onContextMenu=="function"?t.onContextMenu:null,Oi=typeof t.onViewStateChange=="function"?t.onViewStateChange:null,us=typeof t.isActive=="function"?t.isActive:()=>!0,xn=t.workspaceScope!=="3d",S.assetCache=t.assetCache||null,k.gpuBudgetBytes=Wa,xg(t.root||document),!Gt||!G)throw new Error("Semantic viewer shell is missing required DOM nodes");return await uE(e,r,t.onPerformanceEvent),{performance:r,...cm(e),cameraState(){return D?{focus:[...D.targetFocus],azimuth:D.targetAzimuth,polar:D.targetPolar,distance:D.targetDistance,orthoScale:D.targetOrthoScale}:null},setCameraState(s){if(!D||!s||!Array.isArray(s.focus)||s.focus.length!==3)return!1;let n=[...s.focus,s.azimuth,s.polar,s.distance,s.orthoScale].map(Number);return n.every(Number.isFinite)?([D.targetFocus,D.targetAzimuth,D.targetPolar,D.targetDistance,D.targetOrthoScale]=[n.slice(0,3),...n.slice(3)],D.snap(),S.renderer?.invalidate?.(),!0):!1},...pb({renderer:()=>De(e)?S.renderer:null,visibleLayers:()=>k.mode==="3d"?S.visible3dLayers:null,layerOffsets:()=>mn(),worldRay:ol,frame:s=>D?.frame(s),project:s=>yr(s,lt)}),selectOccurrence:dE,setHighlightedNetIds(s){S.highlightedNetIds=s,S.renderer?.setEmphasizedNetIds(s)},resize(){S.renderer?.resize(),U?.resize(),k.workspace==="pcb"&&k.mode==="layer"&&Dl()},setWorkspace(s){let n=s==="stackup"?"stackup":"pcb";k.workspace!==n&&Ym(n)},setHiddenComponents:Wm,getComponentReferences(){return[...S.scene.componentFeatures.keys()]},async loadAnalyticPack(s,n={}){if(!S.renderer)return null;let a=performance.now();wn();let i=Math.round(performance.now()-a),o=++S.analyticGeneration,c=await Hc({renderer:S.renderer,layers:S.scene.layers,colorFor:d=>{let u=Li(d,S);return u.length>=4?u.slice(0,4):[...u,1]},bytes:s,wasm:n.wasm,toleranceNm:n.toleranceNm,nets:S.scene.manifest?.nets,features:S.scene.manifest?.objectFeatures,boardZOffsetMm:S.scene.manifest?.boardZOffsetMm});if(o!==S.analyticGeneration||!S.renderer)return c.analytic.destroy(),c.pack.free(),null;let l=performance.now();return S.renderer.setAnalytic(c.analytic),c.timings.attach=Math.round(performance.now()-l),S.analytic=c,S.analytic.timings={release:i,...S.analytic.timings},eg()},setAnalyticOverlay(s){if(!S.analytic)return null;let n=Vp(S.analytic,s);return S.reliefOptions&&tg(!1),n},setAnalyticRelief(s){return S.reliefOptions=s||null,tg(!0)},setAnalyticVectors(s){return S.analytic?Wc(S.analytic,s):null},setAnalyticStyle(s){return S.analytic?Wp(S.analytic,s):null},analyticColormaps(){return{colormaps:Sc,defaults:Rr}},setClickSelect(s){k.clickSelect=s!==!1},analyticProbe(s,n){if(!S.analytic?.overlay||S.analytic.overlay.kind==="operation_values")return null;let a=ol(s,n);if(!a)return null;let i=k.mode==="3d"?S.visible3dLayers:null,o=pi(S.analytic,a,mn(),null,i,1);if(!o)return null;let{quantity:c,units:l}=S.analytic.overlay;return{value:o.value,quantity:c,units:l,sliceKey:o.sliceKey,boardMm:o.boardMm,world:o.world,marker:pg(o.world)}},async analyticAt(s,n){if(!S.analytic)return null;let a=await Zm(s,n);if(a?.kind!=="analytic")return null;let i=ol(s,n);if(!i||S.analytic.overlay?.kind==="operation_values")return Xc(S.analytic,a.operationIndex);let o=mn(),c=Xp(S.analytic.pack.header,a.operationIndex),l=c&&pi(S.analytic,i,o,c)||pi(S.analytic,i,o),d=await Xc(S.analytic,a.operationIndex,l);return l?{...d,marker:pg(l.world)}:d},analyticStats:eg,unloadAnalyticPack(){S.analyticGeneration+=1,wn()},setLodOverride(s){S.renderer?.setLodOverride(s)},projectComponent(s){return e0(S,s,n=>yr(n,lt))},projectPoint(s){return yr(s,lt)},setViewMode:Lm,renderInset:BE,insetReady:Nm,releaseInset(s){Di.release(s)},insetBoard:()=>({scene:S.scene,topology:S.topology}),onSceneChange(s){return Ui.add(s),()=>Ui.delete(s)},insetStats(){return{...Ti,views:Di.size,targets:[ke.width,ke.height]}},insetSettings(s){return Object.assign(ug,s||{}),{...ug}},gpuIdle(){return S.renderer?.device.queue.onSubmittedWorkDone()??Promise.resolve()},dispose(){lE(),_g(e)}}}function eg(){let t=S.analytic;return t?{operations:t.operations,lowerMs:t.lowerMs,timings:t.timings,zOffset:t.zOffset,unmatched:t.unmatched,...t.analytic.stats()}:null}function tg(t){let e=S.renderer;if(!e)return null;let r=S.reliefOptions,s=S.analytic?.overlay;if(!r||!s||s.kind==="operation_values"){let i=e.relief?.ready;return e.relief?.release(),i&&t&&D.frame(Mr()),e.invalidate?.(),null}let n=Hp(S.analytic).sort((i,o)=>o.cells-i.cells),a=n.find(i=>i.key===r.sliceKey)||n[0];return a?(e.relief??=new gi(S.analytic.analytic),e.relief.build(a.slice,{range:s.range,netId:qp(S.scene.manifest?.nets,s.net),heightShare:r.heightShare}),t&&D.frame(e.relief.worldBounds()),e.invalidate?.(),{sliceKey:a.key,slices:n.map(i=>({key:i.key,layerId:i.layerId,cells:i.cells}))}):(e.relief?.release(),e.invalidate?.(),{sliceKey:null,slices:[]})}async function Bg(t,e=S){return w?.boards.get(e.key)===e?(await u2(t,e)).slice():Ng(t,e)}function u2(t,e){let r=w.downloads.get(t);return r||(r=Ng(t,e),w.downloads.set(t,r),r.then(()=>w?.downloads.delete(t),()=>w?.downloads.delete(t))),r}async function Ng(t,e){let r=bl(e);if(r)return new Uint8Array(await r(t));let s=await fetch(t,{cache:"default"});if(!s.ok)throw new Error(`Failed to load ${t}: ${s.status}`);return new Uint8Array(await s.arrayBuffer())}async function f2(t,e,r){let s=t.semanticGeometry.assets||{};if(!s.analytic_pack)throw new Error("The analytic bundle names no pack");Pc(Qs());let n=performance.now(),[a,i]=await Promise.all([Bg(s.analytic_pack,t),s.stackup?bm(s.stackup,t).catch(()=>null):null]);if(r.analytic_pack_fetch_ms=performance.now()-n,r.analytic_pack_bytes=a.byteLength,t.loadedBytes+=a.byteLength,!De(e))return!1;let o=t.semanticGeometry.cache_key||"",c=t.assetCache&&o?await bp(t.assetCache,{cacheKey:o,wasmKey:Yr(),toleranceNm:Br}):!1;r.analytic_lowering_cached=c;let l=rn.start(a,Qs(),c?1:ri(ti));n=performance.now();let d=c?(await tn(t.assetCache,{cacheKey:o,wasmKey:Yr(),toleranceNm:Br},[en])).get(en):null,u=d&&vp(d,l)||l&&await yp(l)||await Zs(a);if(r.analytic_pack_from_cache=!!d,r.analytic_pack_open_ms=performance.now()-n,r.analytic_pack_hosted=!!u.hosted,!De(e))return u.free(),l?.close(),!1;let b=u.free.bind(u),g=!1;return u.free=()=>{g||(g=!0,b())},t.analyticSource={bytes:a,pack:u,stackup:i,pool:l,attaching:!1},t.scene.manifest=td(u.header,i),!0}async function Cg(t,e,r){let s=e.analyticSource,n=++e.analyticGeneration;e.renderer.stackupLooks=rd(s.stackup);let a=e.semanticGeometry.cache_key||"",i={renderer:e.renderer,layers:e.scene.layers,colorFor:d=>{let u=Li(d,e);return u.length>=4?u.slice(0,4):[...u,1]},bytes:s.bytes,pack:s.pack,nets:e.scene.nets,cache:e.assetCache&&a?{store:e.assetCache,cacheKey:a}:null,pool:s.pool},o=performance.now(),c;s.attaching=!0;try{c=await Hc(i)}catch(d){throw s.attaching=!1,Og(e,s),d}s.attaching=!1;let l=s.pool;if(l&&c.pack.hosted){let d=()=>l.release();c.cacheWrites.then(d,d)}else l?.close();return s.pool=null,e.analyticSource===s&&(e.analyticSource=null),n!==e.analyticGeneration||!De(t)||!e.renderer?(c.analytic.destroy(),c.pack.free(),null):(e.renderer.setAnalytic(c.analytic),e.analytic=c,r.analytic_board_ms=performance.now()-o,r.analytic_board=c.timings,ys(e.scene.manifest.bbox))}function Og(t=S,e=t.analyticSource){e&&(t.analyticSource===e&&(t.analyticSource=null),!e.attaching&&(e.pool?.close(),e.pool=null,e.pack?.free()))}function wn(t=S){Og(t),t.renderer?.relief?.destroy(),t.renderer&&(t.renderer.relief=null),t.renderer?.setAnalytic(null),t.analytic?.pack.free(),t.analytic=null,t.netPartCache=null,t.xrayKey=null}var h2="prism.system_scene.a0",rg="model-proxy",p2=[.42,.45,.5,1],Pg=1;function Je(){return w?[...w.boards.values()].filter(t=>t.renderer&&t.loadState==="loaded"):[]}async function Fg(t={}){let e=Ig();if(En=typeof t.onSelectionChange=="function"?t.onSelectionChange:null,Pi=typeof t.onContextMenu=="function"?t.onContextMenu:null,Oi=typeof t.onViewStateChange=="function"?t.onViewStateChange:null,us=typeof t.isActive=="function"?t.isActive:()=>!0,xn=!1,k.gpuBudgetBytes=Wa,xg(t.root||document),!Gt||!G)throw new Error("Semantic viewer shell is missing required DOM nodes");if(typeof t.loadBundle!="function")throw new Error("A system scene needs a bundle loader");let r=await Oa.create(G);return De(e)?(gr.prewarm(r.host),w={scene:r,loadBundle:t.loadBundle,onEmphasis:typeof t.onEmphasis=="function"?t.onEmphasis:null,onMove:typeof t.onMove=="function"?t.onMove:null,onHarness:typeof t.onHarness=="function"?t.onHarness:null,baseDescriptor:null,descriptor:null,move:U2(),gizmo:null,routeMode:!1,routeOptions:{surfaceOffsetMm:2.5,snapToTrunk:!0,snapThresholdMm:8,pathwaySketch:!1,activeBundle:null},surfaceHover:null,waypointGizmo:null,showHarnesses:!0,harnesses:[],harnessTubes:[],drawnHarnessTubes:[],harnessSignature:"",harnessGeometrySignature:"",harnessDrag:null,harnessPreview:null,harnessCarry:null,harnessClick:null,harnessOverlay:{signature:"",items:[]},standInKey:null,bodyKey:null,showLabels:!0,explode:0,boards:new Map,models:new Map,downloads:new Map,groups:new Map,placed:[],placements:new Map,hiddenLayers:new Map,separation:new Map,bounds:null,framed:!1,snapped:!1,boardSelected:!1,inputs:new Map,emphasisSets:[],emphasisBounds:new Map,emphasisReport:null},S=ds({key:""}),D=new xs([-.1,-.1,-.01,.1,.1,.01]),D.setNavigationSensitivity(k.navigationSensitivity),Ul(),$m(),Vm(),r0(),sE(),Ki.textContent="System scene",Or(e),{...cm(e),focusPlacement:S2,selectBoardContext:ul,setEmphasisSets:C2,setSystemScene:b2,frameNetEmphasis:O2,frameAll:P2,setMoveAllowed:z2,clearHarnessPreview:()=>Bl(null),setMoveMode:Fi,setMoveSpace:Yg,setRouteMode:Z2,setRouteOptions:eE,previewPose:K2,cancelMove:Rl,getMoveState:()=>w?$g():null,setAssemblyExplode:R2,setMoveSnap:B2,pickSurfaceAt:Qi,setLabelsVisible:Q2,setHelpVisible:Zg,isHelpVisible:()=>!!(zt&&!zt.hidden),frameBoard:F2,frameParts:L2,resize(){w?.scene.resize()},setLodOverride(s){for(let n of Je())n.renderer.setLodOverride(s)},viewAxis(s,n=!1){!w||!["x","y","z"].includes(s)||(D.setAxis(s,!!n),w.bounds&&D.frame(w.bounds))},projectPoint(s,n){return ig(s,n)},projectComponent(s,n){let a=w?.placements.get(String(n));return a?.board?e0(a.board,s,i=>ig(i,n)):null},dispose(){_g(e)}}):(r.dispose(),null)}function b2(t){if(!w)return;if(t?.schema!==h2)throw new Error(`Unsupported system scene schema: ${t?.schema||"missing"}`);w.baseDescriptor=t,w.harnesses=Array.isArray(t.harnesses)?t.harnesses:[],w.harnessDrag||(w.harnessPreview=null),w.showHarnesses=t.showHarnesses!==!1;let e=w.move.target?(t.occurrences||[]).find(s=>s.path===w.move.target):null;e?!w.move.drag&&Wg(w.move.preview,e.pose)&&(w.move.preview=null):(w.move.drag=null,w.move.preview=null,w.move.target=null),w.descriptor=Xg(),tm();let r=new Set;for(let s of t.assets||[]){r.add(s.assetId);let n=w.boards.get(s.assetId),a=wb(n,s);if(a!=="create"){n.asset=s,a==="load"&&ng(n,Xe);continue}n&&sg(s.assetId);let i=ds({key:s.assetId,topology:{},semanticGeometry:{},deferComponents:!0});Object.assign(i,{asset:s,bundleUrl:s.bundleUrl,loadState:"waiting",abort:null}),w.boards.set(s.assetId,i),tl(s)&&ng(i,Xe)}for(let s of[...w.boards.keys()])r.has(s)||sg(s);is(),Nl(),w.move.enabled&&(fs({quiet:!0}),Ot("sync"))}function sg(t){let e=w.boards.get(t);e?.abort?.abort(),w.boards.delete(t),w.scene.removeAsset(t),e&&(wn(e),e.renderer=null),S===e&&El()}async function ng(t,e){t.loadState="loading",t.abort=new AbortController;let r=()=>De(e)&&w?.boards.get(t.key)===t&&!t.abort.signal.aborted;try{let s=await w.loadBundle(t.bundleUrl,t.abort.signal);if(!r())return;t.topology=s.topology||{},t.topology.net_details||(t.topology.net_details=Tg(t.topology)),t.semanticGeometry=s.semanticGeometry||{},t.viewerReadiness=s.readiness||t.semanticGeometry.readiness||{stage:"semantic-ready",progress:100},t.assetCache=s.assetCache||null;let n={};if(!await pm(t,e,n)||!r())return;t.renderer=w.scene.asset(t.key),t.renderer.setBarrels(Xo(t.scene.manifest.barrels,t.scene.manifest.layers)),t.renderer.setHiddenBoardLayers(k.hiddenBoardLayers),t.renderer.setPlaceholdersVisible(k.showPlaceholders),_n(t);let a=await Cg(e,t,n);if(!r())return;t.scene.runtimeBounds=a||ys(t.scene.manifest.bbox),t.renderer.setBoardBounds(t.scene.runtimeBounds),t.bundleToBoard=vb(t.scene.runtimeBounds),t.loadState="loaded",t.performance=n,is(),jl(e,t).catch(i=>console.warn("Failed to load components",i))}catch(s){if(!r())return;console.warn(`[prism-semantic-viewer] system board ${t.key} failed to load`,s),t.loadState="failed",t.error=s?.message||String(s),w.scene.removeAsset(t.key),t.renderer=null,S===t&&El(),is()}}function is({relabel:t=!0}={}){let e=w?.descriptor;if(!e)return;let r=Wi(),s=new Map((e.assets||[]).map(d=>[d.assetId,d])),n=new Map,a=[],i=new Map((e.occurrences||[]).map(d=>[d.path,d])),o=new Map,c=(d,u=new Set)=>{let b=o.get(d.path);if(b)return b;let g,p=d.parent!=null?i.get(d.parent):null;return p&&p!==d&&!u.has(p.path)?g=yb(c(p,new Set(u).add(d.path)),d.localMatrix):g=kb(d.worldMatrix,d.explode,w.explode),o.set(d.path,g),g};for(let d of Mb(e)){let u=c(d);if(d.kind==="entry"&&!d.restricted){if(!d.boundsMm){d.group&&a.push({occurrence:d,world:u,rendererId:null,board:null,matrix:u,worldBounds:null,standIn:null,child:d.parent!=null,parent:d.parent??null,group:!0});continue}let M=xi(u,d.boundsMm),E=d.group?null:"loading",T=E?`stand-in:${E}`:null;T&&(w.scene.standIn(T,fn[E].color),n.has(T)||n.set(T,[]),n.get(T).push({matrix:M,key:d.path,hiddenLayers:[],explode:null})),a.push({occurrence:d,world:u,rendererId:T,board:null,matrix:M,worldBounds:dt(M,[0,0,0,1,1,1]),standIn:E,child:!1,parent:null,group:!!d.group});continue}let b=d.kind!=="board"&&!d.restricted?g2(d,u):null;if(b){n.has(b.rendererId)||n.set(b.rendererId,[]),n.get(b.rendererId).push({matrix:b.matrix,key:d.path,hiddenLayers:[],explode:null}),a.push({occurrence:d,world:u,rendererId:b.rendererId,board:null,matrix:b.matrix,worldBounds:b.worldBounds,standIn:null,model:!0,child:d.parent!=null,parent:d.parent??null,primitives:b.primitives});continue}if(d.kind==="body"||d.kind==="part")continue;let g=d.assetId?s.get(d.assetId):null,p=d.assetId?w.boards.get(d.assetId):null,f=xb(d,g,p?.loadState),m,h,y,v=g?.bundleToBoard??p?.bundleToBoard;if(!f&&p?.renderer&&v)m=p.key,h=el(u,v),y=dt(h,p.scene.runtimeBounds);else{if(!d.boundsMm)continue;let M=f||"loading";m=`stand-in:${M}`,w.scene.standIn(m,fn[M].color),h=xi(u,d.boundsMm),y=dt(h,[0,0,0,1,1,1])}n.has(m)||n.set(m,[]);let x=f?[]:[...w.hiddenLayers.get(d.path)||[]];n.get(m).push({matrix:h,key:d.path,hiddenLayers:x,explode:f?null:Al(p,w.separation.get(d.path)||0)}),a.push({occurrence:d,world:u,rendererId:m,board:f?null:p,matrix:h,worldBounds:y,standIn:f,child:d.parent!=null,parent:d.parent??null})}k2(a);for(let d of w.scene.assets.keys())n.has(d)||n.set(d,[]);w.scene.setOccurrences(n),w.groups=n;let l=w.placements;if(w.placed=a,w.placements=new Map(a.map(d=>[d.occurrence.path,d])),w.standInKey&&!w.placements.has(w.standInKey)&&(w.standInKey=null),w.bodyKey&&!w.placements.has(w.bodyKey)&&(w.bodyKey=null),t||!l)nE();else for(let d of a)d.label=l.get(d.occurrence.path)?.label;w.bounds=kr(a.map(d=>d.worldBounds)),w.bounds&&(D.sceneRadius=Vt(w.bounds),w.framed||(D.frame(w.bounds),w.snapped||D.snap(),w.snapped=!0,a.some(d=>d.standIn==="loading")||(w.framed=!0)));for(let d of Je())Xi(d);r!=null&&(w.placements.get(r)?.board===S?k.selectedOccurrence=S.renderer.occurrenceKeys.indexOf(r):El()),qg(),Et()}function g2(t,e){let r=t.model;if(!r?.glbKey)return null;let s=yt(e,r.matrixMm||lt),n=w.models.get(r.glbKey);if(n||m2(r.glbKey,r.url),n?.state==="ready"){let a=mb(e,r);return{rendererId:`model:${r.glbKey}`,matrix:a,primitives:n.primitives,worldBounds:dt(a,n.bounds)}}if(r.boundsMm){w.scene.standIn(rg,p2);let a=xi(s,r.boundsMm);return{rendererId:rg,matrix:a,primitives:null,worldBounds:dt(a,[0,0,0,1,1,1])}}return null}async function m2(t,e=null){w.models.set(t,{state:"loading"});let r=Xe;try{let s=await Fu(new URL(e||`/api/catalog/models/${encodeURIComponent(t)}.glb`,location.href).toString(),{fetchCache:e?"default":"force-cache",defaultFeatureId:Pg});if(!De(r)||!w)return;if(!s.primitives.length)throw new Error("no primitives");let n=w.scene.asset(`model:${t}`);n.model=!0,n.setLodOverride(pr);let a=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let i of ms(s.primitives)){for(let o=0;o<3;o+=1)a[o]=Math.min(a[o],i.bounds[o]),a[o+3]=Math.max(a[o+3],i.bounds[o+3]);n.addPrimitive(i,{kind:"component",layerId:0,material:i.material,color:i.material.baseColor})}n.setBoardBounds(a),w.models.set(t,{state:"ready",bounds:a,primitives:s.primitives})}catch(s){console.warn("[prism-semantic-viewer] catalog model failed",t,s),w&&w.models.set(t,{state:"failed"})}w?.descriptor&&is()}function Wi(){return!w||!S.renderer||!Sl()?null:S.renderer.occurrenceKeys[k.selectedOccurrence]??null}function ag(){return w?w.bodyKey??w.standInKey??Wi():null}function Sl(){return!!(k.selectedFeatureId||k.activeNetId||w?.boardSelected)}function Lg(t){if(S===t){w.standInKey=null,w.bodyKey=null;return}let e=Ye;Ye=!0;try{rt()}finally{Ye=e}w.standInKey=null,w.bodyKey=null,S=t,Qe()}function El(){rt(),S=ds({key:""}),Qe()}function y2(t,e){if(e!==Xe||!w)return;if(!us()&&w.inputs){Bt=t,Or(e);return}let r=performance.now(),s=Math.max(0,t-Bt),n=Math.min(.05,(t-Bt)/1e3);if(Bt=t,!D)return;D.update(n),w.scene.resize(),Ie={layerId:0,viewport:{x:0,y:0,width:G.width,height:G.height},matrix:D.matrix(G.width,G.height,!1),lod:vm(G.height/Math.min(devicePixelRatio||1,2),!1)};let a=ps(),i=new Map;for(let o of Je()){let c=o.analytic?Hg(o):0,l=o.analytic?A2(o,c):Vg(o);o.scene.copperRealism!==os(o)&&_n(o);let d=Kg(o),u=d.size>0&&!!o.analytic&&!!o.renderer.stencil;o.renderer.setInnerCopperMode(gm(!k.showBoard||I2(o)||u,d.size>0)),o.renderer.dimCopper=a;let b=o===S;Rm(u?d:null,o),i.set(o.renderer,{activeNetId:b?k.activeNetId:0,selectedFeatureId:b?k.selectedFeatureId:0,time:t/1e3,layerOffsets:l,visibleLayers:o.visible3dLayers,showBoard:k.showBoard&&!u,showComponents:k.showComponents,showPaste:c===0,componentOpacity:u?_m:pe(1-c/.1,0,1),xrayParts:u?o.xrayParts:null,boardOpacity:u?Im:a?.34:1-c*.72,xray:u,highlight:u,pingAge:u?Bm(t,d,o.highlightPing||={key:"",at:-1/0}):1/0,isolateNet:k.isolateNet,compareMode:!1,compareOffsets:new Map,layerAlphas:null,visibleTileIds:o.visibleTileIds})}if(w.inputs=i,w.scene.setSelectedOccurrence(S.renderer&&Sl()?S.renderer.occurrenceBase+k.selectedOccurrence:x2()),cE(t,i,a))w.scene.render(Ie,o=>i.get(o)||Dg(o,t),{interactive:ce.interactive}),w.scene.host?.prewarmInteractive?.(),w.scene.tubes?.prewarmInteractive?.(),rs(),aE();else if(!ce.interactive&&!k.dragging&&!a&&k.showBoard)for(let o of Je()){let c=i.get(o.renderer);if(!(o.renderer&&(o.renderer.identityOnly||o.renderer.occurrenceMatrices.length===1))||!o.renderer.analytic||!c||c.xray||o.renderer.analytic.separated)continue;let d=lf({copperRealism:o.scene.copperRealism,visibleLayers:c.visibleLayers,hiddenBoardLayers:o.renderer.hiddenBoardLayers,showPaste:c.showPaste,lightKey:cf(o.renderer),sliceCount:o.renderer.analytic.slices?.length||0});if(o.renderer.ensureBoardImpostor(c,d))break}Mn(),H2();for(let o of Je())km(t,o);xl(s,performance.now()-r),wl(t),Or(e)}function jg(t){return{activeNetId:0,selectedFeatureId:0,time:t/1e3,visibleLayers:new Set,showBoard:!0,showComponents:!1,componentOpacity:1,boardOpacity:1,isolateNet:!1}}function v2(t,e){return{...jg(t),showBoard:!1,showComponents:!0,selectedFeatureId:e?Pg:0}}function Dg(t,e){return t.model?v2(e,t.selectedOccurrence>=0):jg(e)}function x2(){let t=w.bodyKey!=null?w.placements.get(w.bodyKey):null,e=t?.rendererId?w.scene.assets.get(t.rendererId):null;if(!e?.model)return-1;let r=e.occurrenceKeys.indexOf(t.occurrence.path);return r>=0?e.occurrenceBase+r:-1}function w2(t,e){let r=performance.now();return w.scene.pick(Ie,t,e,s=>w.inputs.get(s)||Dg(s,r))}function M2(t){let e=t.occurrenceKey!=null?w.placements.get(t.occurrenceKey):null;if(!e)return rt();let r=Ug(t.occurrenceKey);if(!r)return rt();let s=r!==e?e.occurrence.path:null;if(r.standIn)return zg(r);if(!r.board){Gg(r),ul(s);return}let n=r.board;if(k.isolateNet&&!E2(n,r.occurrence.path,t.featureId))return rt();Lg(n),k.selectedOccurrence=n.renderer.occurrenceKeys.indexOf(r.occurrence.path),t.featureId&&!w.move.enabled?Lr(t.featureId,!0):ul(s)}function k2(t){let e=new Map(t.map(s=>[s.occurrence.path,s])),r=new Map(t.filter(s=>s.group&&!s.worldBounds).map(s=>[s,[]]));if(r.size){for(let s of t){if(!s.worldBounds)continue;let n=new Set,a=s.parent!=null?e.get(s.parent):null;for(;a&&!n.has(a);)n.add(a),r.get(a)?.push(s.worldBounds),a=a.parent!=null?e.get(a.parent):null}for(let[s,n]of r)s.worldBounds=kr(n)}}function Ug(t){let e=t!=null?w?.placements.get(String(t))??null:null,r=new Set;for(;e?.parent&&!e.board&&!r.has(e.parent);)r.add(e.parent),e=w.placements.get(e.parent)??null;return e??null}function S2(t){let e=Ug(t);return e?e.standIn?(zg(e),"stand-in"):e.board?(Lg(e.board),k.selectedOccurrence=S.renderer.occurrenceKeys.indexOf(e.occurrence.path),"board"):(Gg(e),"board"):null}function zg(t){let e=Ye;Ye=!0;try{rt()}finally{Ye=e}w.standInKey=t.occurrence.path,w.bodyKey=null,w.move.enabled&&fs(),Ye||En?.({kind:"board",sourceContext:"3D",occurrence:t.occurrence.path,standIn:t.standIn})}function Gg(t){if(!w)return;let e=Ye;Ye=!0;try{rt()}finally{Ye=e}S=ds({key:""}),Qe(),w.standInKey=null,w.bodyKey=t.occurrence.path,w.move.enabled&&fs()}function ul(t=null){let e=w?.bodyKey!=null?w.placements.get(w.bodyKey)??null:null,r=k.selectedOccurrence,s=Ye;Ye=!0;try{rt()}finally{Ye=s}k.selectedOccurrence=r,w&&(w.bodyKey=e&&!e.standIn?e.occurrence.path:null,w.boardSelected=!e),Yi({kind:"board",sourceContext:"3D"},t)}function E2(t,e,r){let s=Number(t.scene.features.get(Number(r))?.netId)||0;if(!s)return!1;let n=t.renderer.occurrenceKeys.indexOf(e);return n<0?!1:t.renderer.occurrenceEmphasis?.[n]?.has(s)?!0:t===S&&n===k.selectedOccurrence&&s===Number(k.activeNetId)}function ig(t,e){let r=w?.placements.get(String(e));return r?yr(t,r.matrix):null}function Kg(t=S){if(!w)return kn();let e=new Set(t===S?kn():[]);for(let r of t.renderer?.occurrenceEmphasis||[])if(r)for(let s of r.keys())e.add(Number(s));return e}function Xi(t){let e=w.groups.get(t.key)||[],r=new Set;for(let s of t.scene.copperLayers){let n=Number(s.id);e.some(a=>!w.hiddenLayers.get(a.key)?.has(n))&&r.add(n)}if(k.isolateNet){let s=new Set;for(let n of Kg(t))for(let a of zl(n,t))s.add(a);t.visible3dLayers=s.size?new Set([...r].filter(n=>s.has(n))):r}else t.visible3dLayers=r}function Tl(t,e){let r=t??(w.groups.get(S.key)||[]).map(s=>s.key);for(let s of r){let n=new Set(w.hiddenLayers.get(String(s))||[]);e(n,w.placements.get(String(s))?.board),w.hiddenLayers.set(String(s),n)}for(let s of Je()){let n=w.groups.get(s.key)||[];for(let a of n)a.hiddenLayers=[...w.hiddenLayers.get(a.key)||[]];s.renderer.setOccurrenceHiddenLayers(n.map(a=>a.hiddenLayers)),Xi(s)}Qe(),Et()}function T2(){let t=Wi();if(t==null||!k.activeNetId)return;let e=zl(k.activeNetId,S);e.size&&Tl([t],r=>{r.clear();for(let s of S.scene.copperLayers)e.has(Number(s.id))||r.add(Number(s.id))})}function Vg(t){if(t.scene.layerSteps)return t.scene.layerSteps;let e=new Float32Array(256),r=(t.scene.copperLayers.length-1)/2;return t.scene.copperLayers.forEach((s,n)=>{e[Number(s.id)]=r-n}),t.scene.layerSteps=e,e}function Hg(t){let e=(w.groups.get(t.key)||[])[0]?.key;return e==null?0:w.separation.get(e)||0}function A2(t,e){let r=Al(t,e)[0],s=`${r}:${t.scene.copperLayers.length}`;if(t.scene.analyticOffsets??=new Float32Array(256),t.scene.analyticOffsetSignature===s)return t.scene.analyticOffsets;let n=Vg(t);for(let a=0;a<n.length;a+=1)t.scene.analyticOffsets[a]=n[a]*r;return t.scene.analyticOffsetSignature=s,t.scene.analyticOffsets}function Al(t,e){let r=t?.scene.runtimeBounds,s=r?Math.hypot((r[3]-r[0])*1e3,(r[4]-r[1])*1e3):0;return[e*e*pe(s*.12,8,25)/1e3,e<.0999?1:0,1-e*.72,1]}function I2(t){return(w.groups.get(t.key)||[]).some(e=>(w.separation.get(e.key)||0)>.001)}function _2(t,e){let r=e!=null?[String(e)]:(w.groups.get(S.key)||[]).map(s=>s.key);for(let s of r)w.separation.set(s,t);for(let s of Je()){let n=w.groups.get(s.key)||[];s.renderer.setOccurrenceExplode(n.map(a=>Al(s,w.separation.get(a.key)||0)))}Et()}function R2(t){if(!w)return;let e=pe(Number(t)||0,0,1);e!==w.explode&&(w.explode=e,is({relabel:!1}))}function B2(t){w&&(w.move.snap=na(t,w.move.snap))}function N2(){return w.placed.map(t=>{let e=w.hiddenLayers.get(t.occurrence.path)||new Set,r=t.board;return{key:t.occurrence.path,name:t.occurrence.label||t.occurrence.displayPath||t.occurrence.path,standIn:t.standIn||null,separation:w.separation.get(t.occurrence.path)||0,layers:r?r.scene.copperLayers.map(s=>({id:Number(s.id),name:String(s.name),color:Zi(Ji(s,r)),visible:!e.has(Number(s.id))})):[]}})}function C2(t){return w?(w.emphasisSets=t,qg()):null}function qg(){if(!w)return[];let t=new Map;for(let[a,i]of w.groups)t.set(a,i.map(()=>null));let e=new Map;for(let a of w.groups.values())a.forEach((i,o)=>e.set(i.key,o));w.emphasisBounds=new Map;let r=w.emphasisSets.map(a=>{let i={key:a.key,color:a.color,lit:0,unresolved:[]},o=[];w.emphasisBounds.set(a.key,o);for(let c of a.members){let l=w.placements.get(c.occurrence),d=l?.board;if(!d){let m=l?l.standIn==="loading"||l.standIn==="building"?"loading":l.standIn==="restricted"?"restricted":"not-drawn":"not-drawn";i.unresolved.push({occurrence:c.occurrence,net:c.net,reason:m});continue}let u=Er(d.scene.nets,c.net),b=Number(u?.id)||0;if(!b){i.unresolved.push({occurrence:c.occurrence,net:c.net,reason:"unknown-net"});continue}let g=t.get(d.key),p=e.get(c.occurrence);if(!g||p==null)continue;g[p]=g[p]||new Map,g[p].has(b)||g[p].set(b,a.mark),i.lit+=1;let f=Dr(u.boundsMm)??d.renderer.analytic?.litExtent(new Set([b]),null)??null;f&&o.push({occurrence:c.occurrence,box:dt(l.matrix,f)})}return i}),s=w.emphasisSets.length>0;for(let a of Je())a.renderer.setOccurrenceEmphasis(s&&t.get(a.key)||null,{dimCopper:s});if(k.isolateNet)for(let a of Je())Xi(a);let n=JSON.stringify(r)!==JSON.stringify(w.emphasisReport);return w.emphasisReport=r,n&&w.onEmphasis?.(r),r}function O2(t=null,e=null){let r=[];for(let[n,a]of w?.emphasisBounds||[])if(!(t!=null&&n!==String(t)))for(let i of a)(e==null||i.occurrence===e)&&r.push(i.box);let s=kr(r);return s?(D.frame(s),!0):!1}function P2(){w?.bounds&&D.frame(w.bounds)}function F2(t){let e=w?.placements.get(String(t));return e?.worldBounds&&D.frame(e.worldBounds),!!e}function L2(t){let e=[];for(let s of Array.isArray(t)?t:[]){let n=w?.placements.get(String(s?.occurrence));if(n&&!s?.reference){n.worldBounds&&e.push(n.worldBounds);continue}let a=n?.board?.scene.componentFeatures.get(String(s?.reference)),i=a?n.board.scene.features.get(Number(a.featureId))?.bounds:null;i&&e.push(dt(n.matrix,i))}let r=kr(e);return r?(D.frame(r),!0):!1}var Il=.001,j2=90,fl=["#e5484d","#30a46c","#3e63dd"],gn=["X","Y","Z"],D2="http://www.w3.org/2000/svg";function Wg(t,e){if(!t||!e)return!1;let r=hr(t),s=hr(e),n=[...r.translationMm,...r.rotation],a=[...s.translationMm,...s.rotation];return n.every((i,o)=>Math.abs(i-a[o])<1e-6)}function U2(){return{allowed:!1,enabled:!1,space:"world",target:null,preview:null,drag:null,snap:{...fr}}}function Xg(){let t=w.baseDescriptor;return!t||!w.move.target||!w.move.preview?t:Qu(t,w.move.target,w.move.preview)}function Tn(){w.baseDescriptor&&(w.descriptor=Xg(),tm(),Nl(),is({relabel:!1}))}function _l(){let t=w.move.target;return t?w.baseDescriptor?.occurrences.find(e=>e.path===t)??null:null}function $g(){let t=w.move,e=_l();return{allowed:t.allowed,enabled:t.enabled,space:t.space,snap:{...t.snap},dragging:!!t.drag,target:e?{occurrence:e.path,instanceId:e.instanceId,displayPath:e.displayPath,label:e.label,kind:e.kind,restricted:!!e.restricted,pose:hr(t.preview??e.pose),source:t.preview?"manual":e.pose?.source??"default",unsaved:!!t.preview}:null}}function Ot(t){w.onMove?.({phase:t,...$g()})}function z2(t){w.move.allowed=!!t,w.move.allowed||hs(),!w.move.allowed&&w.move.enabled&&Fi(!1)}function Fi(t,{space:e}={}){let r=!!t&&w.move.allowed;r!==w.move.enabled&&(r||Jg(),w.move.enabled=r,e&&(w.move.space=e==="local"?"local":"world"),r&&(w.boardSelected=!0,fs({quiet:!0})),Ot("mode"))}function Yg(t){w.move.space=t==="local"?"local":"world",Ot("mode")}function $i(){return w.bodyKey??w.standInKey??Wi()}function G2(t,e){let r=Ju(t,e),s=new Set;for(;r&&!r.movable;){let n=r.moveWith??(r.kind==="board"?r.parent:null);if(n==null||s.has(n))break;s.add(n),r=t.occurrences.find(a=>a.path===n)??null}return r}function fs({quiet:t=!1}={}){if(!w)return;let e=$i(),r=w.move.enabled&&e!=null?G2(w.baseDescriptor,e):null,s=r?.movable===!0&&r.parent==null?r.path:null;s!==w.move.target&&(Jg(),w.move.target=s,t||Ot("target"))}function Jg(){let t=!!w.move.preview;w.move.drag=null,w.move.preview=null,w.move.target=null,t&&Tn()}function K2(t){w?.move.target&&(w.move.preview=t?hr(t):null,Tn(),Ot("preview"))}function Rl(){!w||!w.move.preview&&!w.move.drag||(w.move.drag=null,w.move.preview=null,Tn(),Ot("cancel"))}function V2(){let t=`${w.move.target}/`,e=kr(w.placed.filter(r=>r.occurrence.path===w.move.target||r.occurrence.path.startsWith(t)).map(r=>r.worldBounds));return e?[0,1,2].map(r=>(e[r]+e[r+3])/2/Il):null}function bt(t){if(!Ie)return null;let e=Vr(Ie.matrix,Z(t,Il),Ie.viewport);if(!e)return null;let r=G.getBoundingClientRect();return[e.x*r.width/G.width,e.y*r.height/G.height]}function H2(){let t=Nt;if(!t)return;let e=w?.move.enabled?_l():null,r=e&&typeof e.move=="object"?e.move:null,s=r?w.move.preview??e.pose:null,n=w?.move.enabled&&e&&Ie?r?.pivot==="origin"?[...s.translationMm]:V2():null,a=n?bt(n):null;if(!a){t.toggleAttribute("hidden",!0),w&&(w.gizmo=null);return}t.toggleAttribute("hidden",!1),t.firstChild||q2(t);let{right:i,back:o}=D.basis(),c=bt(ae(n,i)),l=c?Math.hypot(c[0]-a[0],c[1]-a[1]):0;if(!(l>1e-6)){t.toggleAttribute("hidden",!0);return}let d=j2/l,u=e?w.move.preview??e.pose:null,b=u&&(r||w.move.space==="local")?Xu(u):sa,g=[];b.forEach((f,m)=>{let h=bt(ae(n,Z(f,d))),y=t.querySelector(`[data-part="t${m}"]`),v=h&&Math.hypot(h[0]-a[0],h[1]-a[1])>12&&(!r||(r.translate||[]).includes(m));if(y.style.display=v?"":"none",v){let A=y.querySelector("line");A.setAttribute("x1",a[0]),A.setAttribute("y1",a[1]),A.setAttribute("x2",h[0]),A.setAttribute("y2",h[1]),y.querySelector("circle").setAttribute("cx",h[0]),y.querySelector("circle").setAttribute("cy",h[1]),y.querySelector("text").setAttribute("x",h[0]+9),y.querySelector("text").setAttribute("y",h[1]-7)}let x=Zu(f),M=$e(f,x),E=[];for(let A=0;A<=64;A+=1){let _=A/64*Math.PI*2,I=bt(ae(n,Z(ae(Z(x,Math.cos(_)),Z(M,Math.sin(_))),d*.7)));I&&E.push(`${I[0].toFixed(1)},${I[1].toFixed(1)}`)}let T=t.querySelector(`[data-part="r${m}"]`);T.setAttribute("points",E.join(" ")),T.style.display=r&&!(r.rotate||[]).includes(m)?"none":"",g.push({axis:f,pxPerMm:h?[(h[0]-a[0])/d,(h[1]-a[1])/d]:[0,0]})});let p=t.querySelector('[data-part="pivot"]');p.setAttribute("cx",a[0]),p.setAttribute("cy",a[1]),w.gizmo={center:a,pivot:n,handles:g,back:o,limits:r}}function q2(t){let e=(r,s)=>{let n=document.createElementNS(D2,r);for(let[a,i]of Object.entries(s))n.setAttribute(a,i);return n};fl.forEach((r,s)=>{let n=e("polyline",{"data-part":`r${s}`,class:"ring",stroke:r,fill:"none"}),a=e("title",{});a.textContent=`Rotate about ${gn[s]}`,n.append(a),t.append(n)}),fl.forEach((r,s)=>{let n=e("g",{"data-part":`t${s}`,class:"arrow",stroke:r,fill:r}),a=e("title",{});a.textContent=`Move along ${gn[s]}`;let i=e("text",{stroke:"none"});i.textContent=gn[s],n.append(a,e("line",{}),e("circle",{r:6}),i),t.append(n)}),t.append(e("circle",{"data-part":"pivot",r:4,class:"pivot"})),t.append(e("text",{"data-part":"readout",class:"readout"})),t.addEventListener("pointerdown",W2),t.addEventListener("pointermove",X2),t.addEventListener("pointerup",Y2),t.addEventListener("pointercancel",()=>Qg())}function W2(t){let e=t.target.closest?.("[data-part]")?.dataset.part;if(!w||!e||!w.gizmo||!/^[tr][012]$/.test(e))return;let r=_l();if(!r)return;t.preventDefault(),t.stopPropagation();let s=w.gizmo.limits;if(s&&!((e[0]==="t"?s.translate:s.rotate)||[]).includes(Number(e[1])))return;let n=Nt.getBoundingClientRect();w.move.drag={kind:e[0]==="t"?"translate":"rotate",snapDeg:s?.rotateSnapDeg??null,handle:w.gizmo.handles[Number(e[1])],start:[t.clientX-n.left,t.clientY-n.top],startPose:hr(w.move.preview??r.pose),hadPreview:!!w.move.preview,center:w.gizmo.center,pivot:w.gizmo.pivot,back:w.gizmo.back,changed:!1};try{Nt.setPointerCapture(t.pointerId)}catch{}}function X2(t){let e=w?.move.drag;if(!e)return;let r=Nt.getBoundingClientRect(),s=[t.clientX-r.left,t.clientY-r.top],n=t.shiftKey,a=Fo(w.move.snap),i,o;if(e.kind==="translate"){let c=n?a.fineMm:a.mm,l=Rs(aa([s[0]-e.start[0],s[1]-e.start[1]],e.handle.pxPerMm),c);i=$u(e.startPose,e.handle.axis,l),o=`${l>=0?"+":""}${l.toFixed(n||c<1?1:0)} mm`}else{let c=Wu(e.handle.axis,e.back,qu(e.center,e.start,s))*180/Math.PI,l=e.snapDeg??(n?a.fineDeg:a.deg),d=Rs(c,l);i=Yu(e.startPose,e.handle.axis,d*Math.PI/180,e.pivot),o=`${d>=0?"+":""}${d.toFixed(0)}\xB0`}e.changed=e.changed||!Wg(i,e.startPose),w.move.preview=hr(i),$2(o,s),Tn(),Ot("preview")}function $2(t,e){let r=Nt.querySelector('[data-part="readout"]');r.textContent=t,r.setAttribute("x",e[0]+14),r.setAttribute("y",e[1]-10)}function Y2(t){let e=w?.move.drag;e&&(Nt.hasPointerCapture?.(t.pointerId)&&Nt.releasePointerCapture(t.pointerId),w.move.drag=null,Nt.querySelector('[data-part="readout"]').textContent="",e.changed?Ot("commit"):e.hadPreview||Rl())}function Qg(){let t=w?.move.drag;return t?(w.move.drag=null,w.move.preview=t.hadPreview?t.startPose:null,Nt.querySelector('[data-part="readout"]').textContent="",Tn(),Ot("cancel"),!0):!1}function J2(t,e){let r=w.move;if(e==="escape"){if(zt&&!zt.hidden)zt.hidden=!0;else if(!hs()){if(!Qg())if(r.preview)Rl();else if(r.enabled&&$i()==null&&!Sl())Fi(!1);else return!1}return!0}if(e==="m"&&r.allowed)Fi(!r.enabled);else if(e==="l"&&r.enabled)Yg(r.space==="world"?"local":"world");else if(e==="enter"&&r.preview&&!r.drag)Ot("commit");else if(t.key==="?")Zg(!!zt?.hidden);else if(e==="a")D.frame(w.bounds||Mr());else return!1;return!0}function Zg(t){zt&&(zt.hidden=!t)}function Q2(t){w&&(w.showLabels=!!t,Pr&&(Pr.hidden=!w.showLabels),Et())}function em(){return w.harnessPreview??w.harnessCarry??w.harnesses}function tm(){let t=Lb(w.baseDescriptor,w.descriptor);w.harnessCarry=t.size?jb(w.harnesses,t):null}function Bl(t){w&&(w.harnessPreview=t?Yb(w.harnesses,t):null,Nl())}function Nl(){if(!w)return;let t=em(),e=Ob(w.showHarnesses,t);if(e===w.harnessSignature)return;w.harnessSignature=e,w.showHarnesses||hs();let r=Pb(w.showHarnesses,t),s=Nb(w.showHarnesses?t:[]);if(w.harnessTubes=s,r===w.harnessGeometrySignature&&w.drawnHarnessTubes.length){for(let n of w.drawnHarnessTubes){let a=s[n.sourceIndex];a&&(n.color=n.strandIndex>=0?a.strands?.[n.strandIndex]?.color??a.color:a.color,n.selected=a.selected,n.preview=a.preview,n.strandIndex<0&&(n.pattern=a.pattern))}w.scene.setTubeColors(og)}else w.harnessGeometrySignature=r,w.drawnHarnessTubes=Kb(s),w.scene.setTubes(w.drawnHarnessTubes,og);w.harnessOverlay.signature="",om(),ce.key=""}function og(t){let e=t.selected?Ib:t.color||rl,r=t.preview?_b:Number.isFinite(e[3])?e[3]:1;return[e[0],e[1],e[2],r]}function Z2(t){w&&(w.routeMode=!!t,w.routeMode||(hs(),w.surfaceHover=null,w.waypointGizmo=null,G&&(G.style.cursor==="grab"||G.style.cursor==="crosshair")&&(G.style.cursor="")),Mn())}function eE(t={}){if(!w)return;let e=Number(t?.surfaceOffsetMm),r=Number(t?.snapThresholdMm);w.routeOptions={surfaceOffsetMm:Number.isFinite(e)&&e>=0?e:w.routeOptions.surfaceOffsetMm,snapToTrunk:t?.snapToTrunk!==void 0?!!t.snapToTrunk:w.routeOptions.snapToTrunk,snapThresholdMm:Number.isFinite(r)&&r>0?r:w.routeOptions.snapThresholdMm,pathwaySketch:!!t?.pathwaySketch,activeBundle:t?.activeBundle??null},!w.routeOptions.activeBundle&&!w.routeOptions.pathwaySketch&&(w.surfaceHover=null),Mn()}function rm(t=null,e=null){let r=[];for(let s of w?.harnesses??[])if(!(!s||s.harness==="@airwires")){for(let n of s.segments??[])if(!(s.harness===t&&n.id===e)){if(Array.isArray(n.pathMm)&&n.pathMm.length>=2)r.push({id:s.harness==="@pathways"?n.id:`${s.harness}/${n.id}`,points:n.pathMm});else if(Array.isArray(n.samplesMm)&&n.samplesMm.length>=6){let a=[];for(let i=0;i+2<n.samplesMm.length;i+=3)a.push([n.samplesMm[i],n.samplesMm[i+1],n.samplesMm[i+2]]);r.push({id:s.harness==="@pathways"?n.id:`${s.harness}/${n.id}`,points:a})}}}return r}function Cl(t){let{right:e}=D.basis(),r=bt(t),s=bt(ae(t,e));return r&&s?Math.hypot(s[0]-r[0],s[1]-r[1]):0}function hl(t){if(!w?.harnessTubes.length||!Ie)return null;let e=w.harnessTubes.filter(a=>!a.violation);if(!e.length)return null;let r=G.getBoundingClientRect(),s=w.routeMode?10:5,n=Zb(e,[t.clientX-r.left,t.clientY-r.top],bt,Cl,s);return n?{tube:e[n.index],pointMm:n.pointMm}:null}function Ol(t,e=1.5,r=null,s=null){let n=w?.routeOptions??{},a=(Number(e)>0?Number(e):1.5)+(n.surfaceOffsetMm??2.5),i=[t.pointMm[0]+t.normal[0]*a,t.pointMm[1]+t.normal[1]*a,t.pointMm[2]+t.normal[2]*a],o=null;if(n.snapToTrunk&&!n.pathwaySketch){let c=al(i,rm(r,s),n.snapThresholdMm??8);c&&(i=c.pointMm,o=c.trunkId)}return{surfaceMm:t.pointMm,pointMm:i,normal:t.normal,occurrence:t.occurrence,standoffMm:a,snappedTrunk:o}}function sm(t,e=!1){w&&(rt(),w.onHarness?.({type:"select",harness:t.harness,kind:t.kind,id:String(t.id),...t.pointMm?{pointMm:[...t.pointMm]}:{},shiftKey:!!e}))}function Pl(t,e){let r=t==="start"||t==="move"?Jb(w?.harnesses,e):null;w?.onHarness?.({type:"drag",phase:t,...$b(e),...r?{liveMetrics:r}:{}})}function pl(t,e){let r=Wb({harness:e.harness,target:e,fromMm:e.fromMm,startPx:[t.clientX,t.clientY],basis:D.basis(),pxPerMm:Cl(e.fromMm),axis:e.axis||null,axisPxPerMm:e.axisPxPerMm||null});return r.pointerId=t.pointerId,r.capture=e.capture||"canvas",w.harnessDrag=r,w.surfaceHover=null,r}function nm(t){let e=w?.harnessDrag;if(!e)return!1;let r=null;if(t.altKey&&!e.axis&&(e.target.kind==="waypoint"||e.target.kind==="branch-point")){let a=Qi(t.clientX,t.clientY,{allBodies:!0});if(a){let i=w.routeOptions?.activeBundle?.radiusMm??1.5;r=Ol(a,i).pointMm}}let s=e.axis?t.shiftKey?.1:.5:0,n=Xb(e,[t.clientX,t.clientY],3,{surfacePointMm:r,snapMm:s});if(n){let a=n.drag.pointMm;if(!e.axis&&w.routeOptions?.snapToTrunk&&e.harness!=="@pathways"&&e.harness!=="@airwires"){let i=e.target.kind==="waypoint"?String(e.target.id).slice(0,String(e.target.id).lastIndexOf(":")):e.target.id,o=al(a,rm(e.harness,i),w.routeOptions.snapThresholdMm??8);o&&(a=o.pointMm)}w.harnessDrag={...n.drag,pointMm:a,pointerId:e.pointerId,capture:e.capture}}return n&&w.routeMode&&w.move.allowed&&(Bl(w.harnessDrag),Pl(n.phase,w.harnessDrag)),!0}function am(t){let e=t?.capture==="overlay"?Sn:G;try{t?.pointerId!=null&&e?.hasPointerCapture?.(t.pointerId)&&e.releasePointerCapture(t.pointerId)}catch{}}function im(t){let e=w?.harnessDrag;if(!e)return!1;if(am(e),w.harnessDrag=null,w.routeMode&&w.move.allowed&&e.moved)return Pl("end",e),!0;let r=e.target.kind==="segment"?{...e.target,harness:e.harness,pointMm:e.fromMm}:{...e.target,harness:e.harness};return sm(r,t.shiftKey),!0}function hs(){let t=w?.harnessDrag;return t?(am(t),w.harnessDrag=null,t.moved&&w.routeMode&&w.move.allowed&&(Bl(null),Pl("cancel",t)),!0):!1}function tE(t){if(!w?.routeMode||!G)return;if(!w.routeOptions?.pathwaySketch&&hl(t)){w.surfaceHover=null,G.style.cursor="grab",Mn();return}let e=w.move.allowed?w.routeOptions?.activeBundle:null,r=!!(w.move.allowed&&w.routeOptions?.pathwaySketch);if(e||r){let s=Qi(t.clientX,t.clientY,{allBodies:!0});w.surfaceHover=s?Ol(s,r?.8:e.radiusMm,e?.harness??null,e?.bundle??null):null,G.style.cursor=w.surfaceHover?"crosshair":"",Mn();return}w.surfaceHover=null,G.style.cursor=""}var rE="http://www.w3.org/2000/svg";function Oe(t,e={}){let r=document.createElementNS(rE,t);for(let[s,n]of Object.entries(e))r.setAttribute(s,n);return r}function om(){let t=Sn;if(!w||!t)return;if(!w.showHarnesses){t.replaceChildren(),t.toggleAttribute("hidden",!0),w.harnessOverlay={signature:"",items:[]};return}let e=em(),r=!!w.routeMode,s=JSON.stringify([r,e.map(u=>[u.harness,r?u.handles??null:null,u.flags??null])]);if(s===w.harnessOverlay.signature)return;let n=Cb(e),a=n.flags,i=r?n.handles:[],o=[],c=[];for(let u of a){let b=Oe("g",{class:`harness-flag ${u.kind}`});b.append(Oe("circle",{r:15,class:"flag-ring"}));let g=Math.max(26,u.label.length*5.6+10);b.append(Oe("rect",{x:20,y:-9,width:g.toFixed(1),height:18,rx:9,class:"flag-pill"}));let p=Oe("text",{x:25,y:4,class:"flag-label"});p.textContent=u.label,b.append(p),o.push(b),c.push({key:`flag:${u.harness}:${u.kind}:${u.id}`,atMm:u.atMm,node:b})}for(let u of i){let b=`handle:${u.harness}:${u.kind}:${u.id}`,g=Oe("g",{class:`harness-handle ${u.kind}${u.selected?" selected":""}`,"data-harness-handle":b,role:"button"});u.selected&&g.append(Oe("circle",{r:11,class:"handle-halo"})),u.kind==="branch-point"?g.append(Oe("polygon",{points:"0,-6.5 6.5,0 0,6.5 -6.5,0",class:"handle-body"})):u.kind==="auto"?g.append(Oe("circle",{r:6,class:"handle-body auto"})):g.append(Oe("circle",{r:6,class:"handle-body"}),Oe("circle",{r:2,class:"handle-dot"}));let p=Oe("title");p.textContent=u.kind==="waypoint"?"Waypoint":u.kind==="branch-point"?"Branch point":"Automatic breakout",g.append(p),o.push(g),c.push({key:b,harness:u.harness,kind:u.kind,id:u.id,positionMm:u.positionMm,atMm:u.positionMm,node:g})}let l=Oe("g",{class:"waypoint-gizmo","data-waypoint-gizmo":"true"});fl.forEach((u,b)=>{let g=Oe("g",{class:"wp-axis","data-wp-axis":String(b),stroke:u,fill:u}),p=Oe("title");p.textContent=`Move waypoint along ${gn[b]} (Shift: 0.1 mm)`;let f=Oe("text",{stroke:"none"});f.textContent=gn[b],g.append(p,Oe("line",{}),Oe("circle",{r:4.5}),f),l.append(g)}),l.style.display="none",o.push(l);let d=Oe("g",{class:"surface-reticle","data-surface-reticle":"true"});d.append(Oe("circle",{r:6,class:"reticle-contact"}),Oe("line",{class:"reticle-stem"}),Oe("circle",{r:4.5,class:"reticle-target"}),Oe("rect",{rx:4,height:16,class:"reticle-pill"}),Oe("text",{class:"reticle-label"})),d.style.display="none",o.push(d),t.replaceChildren(...o),t.toggleAttribute("hidden",!c.length&&!w.surfaceHover),w.harnessOverlay={signature:s,items:c,wpGizmoGroup:l,reticleGroup:d}}function Mn(){let t=Sn;if(!t||!w)return;if(!w.showHarnesses){t.toggleAttribute("hidden",!0);return}om();let{items:e,wpGizmoGroup:r,reticleGroup:s}=w.harnessOverlay,n=!!(w.routeMode&&w.move.allowed&&w.surfaceHover&&!w.harnessDrag);if(t.toggleAttribute("hidden",!e.length&&!n),!Ie)return;let a=null;for(let i of e){let o=bt(i.atMm);i.node.style.display=o?"":"none",o&&i.node.setAttribute("transform",`translate(${o[0].toFixed(1)} ${o[1].toFixed(1)})`),i.positionMm&&i.node.classList.contains("selected")&&(i.kind==="waypoint"||i.kind==="branch-point")&&(a=i)}if(r){let i=!!(w.routeMode&&w.move.allowed&&a),o=i?bt(a.positionMm):null,c=i?Cl(a.positionMm):0;if(o&&c>1e-6){r.style.display="";let l=44/c,d=[];sa.forEach((u,b)=>{let g=bt(ae(a.positionMm,Z(u,l))),p=r.querySelector(`[data-wp-axis="${b}"]`),f=g&&Math.hypot(g[0]-o[0],g[1]-o[1])>10;if(p.style.display=f?"":"none",f){let m=p.querySelector("line");m.setAttribute("x1",o[0].toFixed(1)),m.setAttribute("y1",o[1].toFixed(1)),m.setAttribute("x2",g[0].toFixed(1)),m.setAttribute("y2",g[1].toFixed(1));let h=p.querySelector("circle");h.setAttribute("cx",g[0].toFixed(1)),h.setAttribute("cy",g[1].toFixed(1));let y=p.querySelector("text");y.setAttribute("x",(g[0]+7).toFixed(1)),y.setAttribute("y",(g[1]-5).toFixed(1))}d.push({axis:u,pxPerMm:g?[(g[0]-o[0])/l,(g[1]-o[1])/l]:[0,0]})}),w.waypointGizmo={item:a,axes:d}}else r.style.display="none",w.waypointGizmo=null}if(s)if(n){let i=bt(w.surfaceHover.surfaceMm),o=bt(w.surfaceHover.pointMm);if(i&&o){s.style.display="";let c=s.querySelector(".reticle-contact");c.setAttribute("cx",i[0].toFixed(1)),c.setAttribute("cy",i[1].toFixed(1));let l=s.querySelector(".reticle-stem");l.setAttribute("x1",i[0].toFixed(1)),l.setAttribute("y1",i[1].toFixed(1)),l.setAttribute("x2",o[0].toFixed(1)),l.setAttribute("y2",o[1].toFixed(1));let d=s.querySelector(".reticle-target");d.setAttribute("cx",o[0].toFixed(1)),d.setAttribute("cy",o[1].toFixed(1));let u=w.surfaceHover.snappedTrunk,b=u?`Snap \xB7 ${u}`:`+${(w.routeOptions?.surfaceOffsetMm??2.5).toFixed(1)}mm`,g=Math.max(46,b.length*6.2+12),p=s.querySelector(".reticle-pill");p.setAttribute("x",(o[0]+9).toFixed(1)),p.setAttribute("y",(o[1]-8).toFixed(1)),p.setAttribute("width",g.toFixed(1)),p.style.fill=u?"rgb(6 95 70 / 0.92)":"";let f=s.querySelector(".reticle-label");f.setAttribute("x",(o[0]+14).toFixed(1)),f.setAttribute("y",(o[1]+3.5).toFixed(1)),f.textContent=b}else s.style.display="none"}else s.style.display="none"}function sE(){let t=Sn;t&&(t.addEventListener("pointerdown",e=>{let r=e.target.closest?.("[data-wp-axis]");if(w&&r&&w.waypointGizmo){let a=Number(r.dataset.wpAxis),i=w.waypointGizmo.axes[a],o=w.waypointGizmo.item;if(i&&o){e.preventDefault(),e.stopPropagation(),pl(e,{harness:o.harness,kind:o.kind,id:o.id,fromMm:o.positionMm,capture:"overlay",axis:i.axis,axisPxPerMm:i.pxPerMm});try{t.setPointerCapture(e.pointerId)}catch{}return}}let s=e.target.closest?.("[data-harness-handle]");if(!w||!s)return;let n=w.harnessOverlay.items.find(a=>a.key===s.dataset.harnessHandle);if(!(!n||n.positionMm==null)){e.preventDefault(),e.stopPropagation(),pl(e,{harness:n.harness,kind:n.kind,id:n.id,fromMm:n.positionMm,capture:"overlay"});try{t.setPointerCapture(e.pointerId)}catch{}}}),t.addEventListener("pointermove",e=>{nm(e)&&e.preventDefault()}),t.addEventListener("pointerup",e=>{im(e)&&e.preventDefault()}),t.addEventListener("pointercancel",()=>hs()))}function nE(){Pr&&(w.labelsDrawn=null,Pr.replaceChildren(...w.placed.filter(t=>!t.child).map(t=>{let e=document.createElement("div");e.className=`scene-label${t.standIn?` stand-in ${t.standIn}`:""}`;let r=document.createElement("strong");r.textContent=t.occurrence.label||t.occurrence.displayPath||t.occurrence.path,e.append(r);let s=t.standIn?fn[t.standIn]?.label:"";if(s){let n=document.createElement("span");n.textContent=s,e.append(n)}return t.label=e,e})))}function aE(){if(!Pr||!Ie)return;if(Pr.hidden=!w.showLabels,!w.showLabels){w.labelsDrawn=null;return}let t=G.getBoundingClientRect(),e=$i(),r=`${e}|${t.width}x${t.height}|${Array.prototype.join.call(Ie.matrix,",")}`;if(w.labelsDrawn?.placed===w.placed&&w.labelsDrawn.key===r)return;w.labelsDrawn={placed:w.placed,key:r};let s=t.width/Math.max(1,G.width),n=t.height/Math.max(1,G.height);for(let a of w.placed){if(!a.label||!a.worldBounds)continue;let[i,o,,c,l,d]=a.worldBounds,u=Vr(Ie.matrix,[(i+c)/2,(o+l)/2,d],Ie.viewport),b=u&&u.x>=0&&u.y>=0&&u.x<=G.width&&u.y<=G.height;a.label.hidden=!b,b&&(a.label.style.transform=`translate(${(u.x*s).toFixed(1)}px, ${(u.y*n).toFixed(1)}px) translate(-50%, -100%)`),a.label.classList.toggle("selected",e===a.occurrence.path)}}var iE=26,oE=2,ce={scene:null,key:"",matrix:new Float32Array(16),at:0,movedAt:0,interactive:!1,degrade:!1,slowFrames:0};function cE(t,e,r){let s=Ie.matrix,n=!1;for(let p=0;p<16;p+=1)if(s[p]!==ce.matrix[p]){n=!0;break}let a=!1;if(ce.scene!==w.scene&&(ce.scene=w.scene,ce.degrade=!1,ce.slowFrames=0,a=!0,n=!0),n){let p=ce.at>0?t-ce.at:0,f=k.dragging||!!D?.inActiveMotion?.();!a&&ce.at>0&&f&&p>0&&p<200&&(p>iE?(ce.slowFrames+=1,ce.slowFrames>=oE&&(ce.degrade=!0)):ce.degrade||(ce.slowFrames=0));let m=!a&&ce.at>0&&ce.degrade&&(f||ce.interactive&&t-ce.movedAt<ji);return ce.matrix.set(s),ce.key="",ce.at=t,f&&(ce.movedAt=t),ce.interactive=m,!m&&!f&&(ce.degrade=!1,ce.slowFrames=0),!0}let i=[G.width,G.height,k.showBoard,k.showComponents,k.isolateNet,k.activeNetId,k.selectedFeatureId,k.selectedOccurrence,w.showLabels,w.explode,r,os(),$i(),w.scene.tubeVersion];for(let p of w.scene.renderers){let f=e.get(p);i.push(p.version,p.occurrenceCount,p.selectedOccurrence,p.dimCopper,p._cpuLod??-1,p.impostor?.ready?1:0,p.standIn?p.boxColor.join(","):"",f?[...f.visibleLayers].join(","):"",f?.layerOffsets?Array.prototype.join.call(f.layerOffsets,","):"",f?.xrayParts?f.xrayParts.size:-1)}let o=i.join("|"),c=!1;for(let[p,f]of e)if(f.highlight){if(f.pingAge<ya){c=!0;break}}else if(!p.analytic&&(f.activeNetId||f.selectedFeatureId||p.occurrenceEmphasis?.some(m=>m?.size))){c=!0;break}let l=o!==ce.key,d=c&&t-ce.at>=Am,u=ce.interactive&&t-ce.movedAt>=ji;if(!(u||l||d||t-ce.at>Tm))return!1;let g=ce.interactive&&!u;return ce.interactive=g,g||(ce.degrade=!1,ce.slowFrames=0),ce.key=o,ce.at=t,!0}function cm(t){return{isCurrent(){return De(t)},nets:()=>S.scene.nets,quietly(e){Ye=!0;try{e()}finally{Ye=!1}},takeEcho(e){let r=Vh(e,dl);return dl=null,r},selectNet:Kl,selectFeature:Lr,selectComponent:Vl,clearSelection:Xm,anyEmphasis:ps,showNetProbe:Ll,restoreVisibility:hm,isolating:()=>k.isolateNet,isolateLitNets:cs,setNetIsolation:bs,setGpuBudget(e){k.gpuBudgetBytes=e;for(let r of w?w.boards.values():[S])r.tiersCheckedAt=0},setStatsOverlay:wm,stats:xm,pickAt(e,r){return Zm(e,r)},getViewState:lm,setLayerVisible:jm,applyLayerPreset:Dm,setShowBoard:Um,setShowComponents:zm,setShowPlaceholders:HE,setRealisticColors:XE,setBoardLayerVisible:WE,setSeparation:Gm,setNavigationSensitivity:Km,showNetLayers:Gl}}function lE(){ke.depth?.destroy(),Object.assign(ke,{canvas:null,context:null,depth:null,depthView:null,width:0,height:0}),Di.clear(),Ui.clear(),xr=null}function Et(){!Oi||il||(il=!0,queueMicrotask(()=>{il=!1,Oi?.(lm())}))}function lm(){let t=k.mode==="3d"?S.visible3dLayers:S.desiredCompareLayers;return{mode:k.mode,layers:S.scene.copperLayers.map(e=>({id:Number(e.id),name:String(e.name),color:Zi(Ji(e)),visible:t.has(Number(e.id))})),boardLayers:qE(),showBoard:k.showBoard,showComponents:k.showComponents,showPlaceholders:k.showPlaceholders,realisticColors:k.realisticColors,separation:w?w.separation.get(ag())||0:k.separation,navigationSensitivity:k.navigationSensitivity,isolateNet:k.isolateNet,hasNet:!!k.activeNetId||ps(),...w?{boards:N2(),selectedBoard:ag(),labelsVisible:w.showLabels}:{}}}function Yi(t,e=null){if(w?.move.enabled&&fs(),Ye)return;dl=t;let r=w?.bodyKey??(S.renderer&&!S.renderer.identityOnly?S.renderer.occurrenceKeys[k.selectedOccurrence]:null),s=t&&r!=null?{...t,occurrence:r}:t;En?.(s&&e?{...s,part:e}:s)}function dE(t){let e=S.renderer?.occurrenceKeys.indexOf(String(t))??-1;e>=0&&(k.selectedOccurrence=e)}function Fl(t){if(!t||!S.renderer||S.renderer.identityOnly)return t;let e=S.renderer.occurrenceMatrices[k.selectedOccurrence];return e?dt(e,t):t}function dm(t,e=null){return t?{kind:"net",sourceContext:"3D",netName:String(t.name||""),netUid:String(t.uid||"")||void 0,netCode:Number(t.id||0)||void 0,featureId:Number(e?.id||0)||void 0,uuid:String(e?.sourceUid||"")||void 0}:null}function um(t,e=S){if(!t)return null;let r=ls(t),s=String(t.padNumber||t.pin||t.pinNumber||""),n=e.scene.nets.find(a=>Number(a.id)===Number(t.netId||0));if(r&&s)return{kind:"terminal",sourceContext:"3D",reference:r,pin:s,netUid:n?.uid,netName:n?.name,netCode:n?Number(n.id):void 0,uuid:String(t.sourceUid||"")||void 0,featureId:Number(t.id||0)||void 0};if(r){let a=kl(r,e);return{kind:"component",sourceContext:"3D",reference:r,componentUid:a?.uid,uuid:String(t.sourceUid||"")||void 0,featureId:Number(t.id||0)||void 0}}return dm(n,t)}function fm(){k.showBoard=!0,k.showComponents=!0,Fr(),typeof Qe=="function"&&Qe()}function ps(){return kn().size>0||!!w?.emphasisSets.length}function kn(){let t=new Set(S.highlightedNetIds);return k.activeNetId&&t.add(Number(k.activeNetId)),t}function Ll(){if(w?Je().some(t=>t.analytic):S.analytic){(k.showBoard||k.showComponents)&&(k.savedShowBoard=k.showBoard,k.savedShowComponents=k.showComponents);return}vd(k),Fr(),typeof Qe=="function"&&Qe()}function hm(){xd(k),Fr(),typeof Qe=="function"&&Qe()}async function pm(t,e,r={}){let s=t.semanticGeometry.assets?.scene_manifest||t.semanticGeometry.semantic_gltf?.path,n=performance.now();if(t.semanticGeometry.analytic){if(!await f2(t,e,r))return!1}else if(s){if(t.scene.manifestUrl=new URL(s,location.href).toString(),t.scene.manifest=await bm(t.scene.manifestUrl,t),r.scene_manifest_fetch_parse_ms=performance.now()-n,!De(e))return!1;if(t.scene.manifest.schema!=="prism.semantic_gltf_a0")throw new Error(`Unsupported scene schema: ${t.scene.manifest.schema}`)}else t.scene.manifest={schema:"prism.semantic_gltf_partial.a0",bbox:null,layers:[],nets:[],objectFeatures:[],components:[],tiles:[],barrels:[]},r.scene_manifest_fetch_parse_ms=0;n=performance.now(),t.scene.layers=t.scene.manifest.layers||[],t.scene.copperLayers=t.scene.layers.filter(i=>i.role==="copper"||String(i.name).endsWith(".Cu")),t.scene.nets=t.scene.manifest.nets||[];for(let i of t.scene.manifest.objectFeatures||[])t.scene.features.set(Number(i.id),{...i,bounds:Dr(i.boundsMm)});for(let i of t.scene.manifest.components||[])t.scene.componentFeatures.set(i.designator,i),t.scene.features.set(Number(i.featureId),{...i,kind:"component",sourceUid:i.uid,netId:0,bounds:Dr(i.boundsMm)});for(let i of t.scene.manifest.tiles||[])t.scene.tiles.set(i.id,i);r.scene_manifest_index_ms=performance.now()-n;let a=ym(t);for(let i of a)t.compareLayers.add(i),t.desiredCompareLayers.add(i);for(let i of t.scene.copperLayers)t.visible3dLayers.add(Number(i.id));return!0}async function uE(t,e={},r=null){let s=performance.now(),n=S.semanticGeometry.assets?.components_glb,a=typeof navigator<"u"&&typeof navigator.deviceMemory=="number"&&navigator.deviceMemory<=4,i=n&&!S.deferComponents&&!a?Bg(n,S).catch(()=>null):null,o=S.semanticGeometry.analytic?br.create(G).then(u=>(gr.prewarm(u),u)):null;if(!await pm(S,t,e)){o&&o.then(u=>u?.dispose?.()).catch(()=>{});return}let c=performance.now();if(S.renderer=o?await o:await br.create(G),e.webgpu_renderer_create_ms=performance.now()-c,!De(t)){S.renderer?.dispose?.(),S.renderer=null;return}S.renderer.setBarrels(Xo(S.scene.manifest.barrels,S.scene.manifest.layers)),_n(),c=performance.now();let l=await Cg(t,S,e);if(e.board_fetch_parse_upload_ms=performance.now()-c,!De(t)||(S.scene.runtimeBounds=l||ys(S.scene.manifest.bbox),D=new xs(S.scene.runtimeBounds),D.setNavigationSensitivity(k.navigationSensitivity),xn&&(await fE(t),!De(t)||(await hE(t),!De(t)))))return;c=performance.now(),Ul(),$m(),xn&&(rT(),tT()),Vm(),r0(),e.controls_and_bindings_ms=performance.now()-c;let d={"board-ready":"Board ready \xB7 components and semantic layers are still generating","components-ready":"Board and components ready \xB7 semantic layers are still generating","semantic-ready":"WebGPU semantic glTF active"};if(Ki.textContent=d[S.viewerReadiness.stage]||"Loading 3D assets",Or(t),S.semanticGeometry.assets?.components_glb&&!S.deferComponents){let u=performance.now();jl(t,S,i).then(()=>{De(t)&&(dg(l),S.renderer?.invalidate?.(),r?.({schema:"prism.semantic_viewer_performance.a0",milestone:"components-loaded",readiness_stage:S.viewerReadiness.stage,elapsed_ms:performance.now()-u,bytes_loaded:S.loadedBytes}))}).catch(()=>{})}else dg(l);c=performance.now(),await new Promise(u=>requestAnimationFrame(u)),e.first_frame_wait_ms=performance.now()-c,e.boot_total_ms=performance.now()-s}async function fE(t=Xe){let e=S.semanticGeometry.assets?.schematic_native_manifest||S.semanticGeometry.schematic_vector?.path||S.semanticGeometry.schematic_scene?.path,r=S.semanticGeometry.assets?.schematic_manifest||S.semanticGeometry.schematic_world?.path,s=ue("[data-workspace=schematic]");if(!e&&!r){s.disabled=!0,s.title="No schematic world assets are available";return}let n=[e,r].filter(Boolean),a=null;for(let o of n)try{X.manifestUrl=new URL(o,location.href).toString();let c=await Da.create(tt,X.manifestUrl);if(!De(t))return;U=c,U.setFlowOverlayCanvas(Bi);break}catch(c){if(a=c,U=null,o===r)throw c}if(!U)throw a||new Error("Failed to load schematic viewer assets");X.manifest=U.manifest,X.pages=U.pages,X.byId=new Map(X.pages.map(o=>[o.id,o])),k.selectedPageId=X.pages[0]?.id||"",U.selectedPageId=k.selectedPageId,!["native","legacy","webgpu"].includes(String(X.rendererMode).toLowerCase())&&(ge=Ga.create(Ri,X.manifestUrl,X.manifest,U.featuresByPage,{onSelect:GE,onBlank:In,onHighlightNet:Pm,onOpenPage:UE,onFallback:o=>{X.domFallbackReason=o,console.warn(o)}}),ge.preloadPages(X.pages)),U.preloadOverview()}async function hE(t=Xe){let e=S.semanticGeometry.assets?.bom||S.semanticGeometry.bom?.path,r=ue("[data-workspace=bom]");if(!e){r&&(r.disabled=!0,r.title="No BoM artifact is available");return}try{let s=await Fn.create(Ni,new URL(e,location.href).toString(),{onSelectReference:n=>Vl(n,!0)});if(!De(t))return;St=s}catch(s){if(!De(t))return;console.warn(s),r&&(r.disabled=!0,r.title=s?.message||"BoM artifact could not be loaded")}}async function bm(t,e=S){if(e.assetCache)return e.assetCache.fetchJson(String(t));let r=await fetch(t,{cache:"default"});if(!r.ok)throw new Error(`Failed to load ${t}: ${r.status}`);return r.json()}var pE=24*1024*1024,Nr={bytes:0,waiting:null};async function bE(t){for(;;){if(Nr.bytes===0||Nr.bytes+t<=pE){Nr.bytes+=t,Nr.waiting??=new Promise(e=>requestAnimationFrame(()=>{Nr.bytes=0,Nr.waiting=null,e()}));return}await Nr.waiting}}function gE(t){return nh(t.position.length/3,t.indices.length)}function gm(t,e){return t?"all":e?"lit":"none"}function mm(){return k.mode!=="layer"?S.visible3dLayers:le.phase==="reveal"?yE(le.previous,le.target):S.compareLayers}function ym(t=S){let e=t.scene.copperLayers.map(r=>Number(r.id)).filter(Number.isFinite);return e.length?e.length===1?new Set([e[0]]):new Set([e[0],e[e.length-1]]):new Set}function mE(){let t=S.desiredCompareLayers.size?S.desiredCompareLayers:S.compareLayers;return t.size?new Set([...t].map(Number)):ym()}function yE(...t){let e=new Set;for(let r of t)for(let s of r||[])e.add(Number(s));return e}function Mr(t=S){return t.scene.runtimeBounds||ys(t.scene.manifest?.bbox)}function vm(t,e){let{back:r}=D.basis(),s=!!(e||D.orthographic);return{eye:ae(D.focus,Z(r,D.distance)),orthographic:s,pixelScale:s?t/Math.max(1e-9,D.orthoScale):t/2/Math.tan(D.fov/2)}}function xm(){if(w)return vE();let t=S.renderer?.cullCounts||{full:0,board:0,body:0,box:0,culled:0},e=!S.renderer||S.renderer.identityOnly;return{occurrences:S.renderer?.occurrenceMatrices.length||0,lod:e?{full:1,board:0,body:0,box:0,culled:0}:{...t},triangles:S.renderer?.frameStats.triangles||0,draws:S.renderer?.frameStats.draws||0,highlightDraws:S.renderer?.frameStats.highlightDraws||0,highlightPixels:S.renderer?.frameStats.highlightPixels||0,gpuMemoryBytes:S.renderer?.gpuMemoryBytes()||0,gpuBreakdown:S.renderer?.gpuMemoryBreakdown()||null,gpuBudgetBytes:k.gpuBudgetBytes,componentTier:S.scene.componentTier,componentEvictions:S.scene.componentEvictions,tileEvictions:S.tileEvictions,visibleTileMisses:S.visibleTileMisses||0,cache:S.assetCache?S.assetCache.summary():{enabled:!1},frameIntervalMs:k.frameIntervalMs,frameIntervalP95Ms:k.frameIntervalP95Ms,frameCpuMs:k.frameCpuMs,frameCpuP95Ms:k.frameCpuP95Ms,fps:k.fps}}function vE(){let t=Je(),e=t.map(r=>r.scene.componentTier);return{occurrences:w.scene.occurrenceCount||0,lod:w.scene.cullCounts(),triangles:w.scene.frameStats.triangles,draws:w.scene.frameStats.draws,gpuMemoryBytes:w.scene.gpuMemoryBytes(),gpuBreakdown:w.scene.gpuMemoryBreakdown(),gpuBudgetBytes:k.gpuBudgetBytes,componentTier:`${e.filter(r=>r==="loaded").length}/${t.length} loaded`,componentEvictions:t.reduce((r,s)=>r+s.scene.componentEvictions,0),tileEvictions:t.reduce((r,s)=>r+s.tileEvictions,0),visibleTileMisses:t.reduce((r,s)=>r+(s.visibleTileMisses||0),0),cache:t.find(r=>r.assetCache)?.assetCache.summary()||{enabled:!1},frameIntervalMs:k.frameIntervalMs,frameIntervalP95Ms:k.frameIntervalP95Ms,frameCpuMs:k.frameCpuMs,frameCpuP95Ms:k.frameCpuP95Ms,fps:k.fps}}function wm(t){k.showStats=!!t,yn&&(yn.hidden=!k.showStats),Mm()}function Mm(){if(!yn||!k.showStats)return;let t=xm(),{full:e,board:r,body:s,box:n,culled:a}=t.lod,i=[["Occurrences",`${t.occurrences} (${e+r+s+n} visible)`],["Detail",`${e} full \xB7 ${r} board \xB7 ${s} body \xB7 ${n} box \xB7 ${a} culled`],["Triangles",t.triangles.toLocaleString()],["Draws",t.draws.toLocaleString()],["GPU memory",`${(t.gpuMemoryBytes/1048576).toFixed(1)} / ${(t.gpuBudgetBytes/1048576).toFixed(0)} MB`],["Components",`${t.componentTier}${t.componentEvictions?` \xB7 ${t.componentEvictions} evicted`:""}`],["Cache",t.cache.enabled?`${t.cache.hits} hits \xB7 ${t.cache.misses} misses \xB7 ${(t.cache.bytes/1048576).toFixed(0)} MB`:"off"],["Frame",`${t.frameIntervalMs.toFixed(1)} ms \xB7 p95 ${t.frameIntervalP95Ms.toFixed(1)}`],["CPU",`${t.frameCpuMs.toFixed(2)} ms \xB7 p95 ${t.frameCpuP95Ms.toFixed(2)}`],["FPS",t.fps.toFixed(0)]];yn.innerHTML=i.map(([o,c])=>`<dt>${o}</dt><dd>${c}</dd>`).join("")}async function jl(t=Xe,e=S,r=null){let s=e.semanticGeometry.assets?.components_glb;if(!s||e.scene.componentTier!=="idle")return;e.scene.componentTier="loading";let n;try{let u=new URL(s,location.href).toString(),b=(r?await r:null)||await(bl(e)?bl(e)(u):fetch(u,{cache:"no-store"}).then(g=>{if(!g.ok)throw new Error(`Failed to load ${u}: ${g.status}`);return g.arrayBuffer()}));if(!De(t)){e.scene.componentTier="idle";return}n=await Vu(b,{componentFeatures:e.scene.componentFeatures,zOffset:Number(e.scene.manifest?.componentsZOffsetMm||0)/1e3})}catch(u){if(De(t)){let b=md(e.scene.componentFailures,performance.now());e.scene.componentFailures=b.failures,e.scene.componentRetryAt=b.retryAt,e.scene.componentTier="failed"}throw u}if(!De(t))return;if(!e.renderer){e.scene.componentTier="idle";return}let{draws:a,componentBoxes:i,byteLength:o,featureBounds:c,componentNodeCounts:l}=n;if(await bE([...a.instanced.map(u=>u.primitive),...a.baked].reduce((u,b)=>u+gE(b),0)),!De(t))return;if(!e.renderer){e.scene.componentTier="idle";return}e.scene.componentTier="loaded",e.scene.componentFailures=0,e.scene.componentRetryAt=0,e.loadedBytes+=o;for(let[u,b]of c||[]){let g=e.scene.componentFeatures.get(u);g&&ME(g.featureId,b,e)}for(let[u,b]of l||[])e.scene.componentModelCounts.set(u,b);e.hiddenComponentRequest&&Wm(e.hiddenComponentRequest);let d=(u,b="hero")=>({kind:"component",layerId:0,material:u.material,color:u.material.baseColor,componentTier:b});e.scene.componentEntries=[...e.renderer.addInstancedPrimitives(a.instanced.map(u=>({primitive:u.primitive,placements:u.placements,metadata:d(u.primitive,u.tier||"hero")}))),...a.baked.map(u=>e.renderer.addPrimitive(u,d(u,"hero")))],e.renderer.setComponentProxies(i)}function bl(t=S){return t.assetCache?e=>t.assetCache.fetchBytes(e):void 0}function km(t,e=S){if(!e.renderer||t-(e.tiersCheckedAt||0)<250)return;e.tiersCheckedAt=t;let r=e.renderer.cullCounts,s=r.board+r.body>0,n=e.renderer.identityOnly&&!e.deferComponents||!e.renderer.identityOnly&&(r.full>0||s);n&&(e.scene.componentsWantedAt=t),e.scene.componentTier==="failed"&&yd(t,e.scene.componentFailures,e.scene.componentRetryAt)&&(e.scene.componentTier="idle"),n&&e.scene.componentTier==="idle"&&e.semanticGeometry.assets?.components_glb&&jl(Xe,e).catch(i=>console.warn("Failed to load components",i));let a=()=>e.renderer.gpuMemoryBytes();e.gpuBytes=a(),!(e.gpuBytes<=k.gpuBudgetBytes)&&e.scene.componentTier==="loaded"&&t-e.scene.componentsWantedAt>l2&&(e.renderer.removeEntries(e.scene.componentEntries),e.scene.componentEntries=[],e.scene.componentTier="idle",e.scene.componentEvictions+=1,e.gpuBytes=a())}var cg=4e-4,lg=5e-5,xE={baseColor:[.62,.7,.8,1],metallic:0,roughness:.8,emissive:[0,0,0]};function dg(t,e=S){if(!e.renderer)return;let r=new Map;for(let i of e.topology.physical_objects||[])i.kind==="footprint_body"&&i.designator&&i.bbox_mm?.length===4&&r.set(i.designator,i);let s=(t?.[5]??8e-4)+lg,n=(t?.[2]??-8e-4)-lg,a=[];for(let i of e.scene.componentFeatures.values()){let o=Number(i.featureId),c=e.scene.features.get(o),l=r.get(i.designator);if(!c||c.bounds||!l)continue;let[d,u,b,g]=l.bbox_mm.map(Number),p=String(l.layer||"").startsWith("B."),f=[d/1e3,-g/1e3,p?n-cg:s,b/1e3,-u/1e3,p?n:s+cg];c.bounds=f,c.placeholder=!0,a.push(wE(f,o))}if(a.length)for(let i of ms(a))e.renderer.addPrimitive(i,{kind:"component",layerId:0,material:i.material,color:i.material.baseColor,opacityScale:.3,translucent:!0,placeholder:!0})}function wE([t,e,r,s,n,a],i){let o=[[[0,0,1],[[t,e,a],[s,e,a],[s,n,a],[t,n,a]]],[[0,0,-1],[[t,n,r],[s,n,r],[s,e,r],[t,e,r]]],[[1,0,0],[[s,e,r],[s,n,r],[s,n,a],[s,e,a]]],[[-1,0,0],[[t,n,r],[t,e,r],[t,e,a],[t,n,a]]],[[0,1,0],[[s,n,r],[t,n,r],[t,n,a],[s,n,a]]],[[0,-1,0],[[t,e,r],[s,e,r],[s,e,a],[t,e,a]]]],c=new Float32Array(72),l=new Float32Array(72),d=new Uint32Array(36);return o.forEach(([u,b],g)=>{b.forEach((f,m)=>{c.set(f,(g*4+m)*3),l.set(u,(g*4+m)*3)});let p=g*4;d.set([p,p+1,p+2,p,p+2,p+3],g*6)}),{position:c,normal:l,netId:new Uint32Array(24),objectFeatureId:new Uint32Array(24).fill(i),indices:d,material:xE,bounds:[t,e,r,s,n,a]}}function ME(t,e,r=S){let s=r.scene.features.get(Number(t));if(!s||!e.length)return;let n=[1/0,1/0,1/0,-1/0,-1/0,-1/0];for(let a=0;a<e.length;a+=3)n[0]=Math.min(n[0],e[a]),n[1]=Math.min(n[1],e[a+1]),n[2]=Math.min(n[2],e[a+2]),n[3]=Math.max(n[3],e[a]),n[4]=Math.max(n[4],e[a+1]),n[5]=Math.max(n[5],e[a+2]);s.bounds=s.bounds?[Math.min(s.bounds[0],n[0]),Math.min(s.bounds[1],n[1]),Math.min(s.bounds[2],n[2]),Math.max(s.bounds[3],n[3]),Math.max(s.bounds[4],n[4]),Math.max(s.bounds[5],n[5])]:n}function Ji(t,e=S){return $l(t,e.scene.copperLayers)}var kE=[.55,.35,.16,.78];function Sm(t=S){return Yl(t.topology?.board?.stackup?.copper_finish)}function SE(t,e=S){return Jl(t,e.scene.copperLayers)}var EE=.25;function os(t=S){if(!k.realisticColors||k.mode==="layer"||!k.showBoard)return 0;let e=w&&w.boards.get(t.key)===t?Hg(t):k.separation;return 1-pe(e/EE,0,1)}function Li(t,e=S){let r=SE(t,e)?Sm(e):gs.copper;return Em(Ji(t,e),r,os(e))}function Em(t,e,r){return t.map((s,n)=>s+(e[n]-s)*r)}function TE(t,e=Xe){if(e===Xe&&w&&D){y2(t,e);return}if(e!==Xe||!S.renderer||!D)return;if(!us()&&xr){Bt=t,Or(e);return}let r=performance.now(),s=Math.max(0,t-Bt);if(k.workspace==="schematic"&&U){Bt=t;let b=U.visiblePages(),g=ge?PE(b):[];U.setDomDetailPageIds(g.map(p=>p.id)),X.visiblePages=U.render(),ge?.syncWorldPages(g,U,{activeNetUid:X.activeNetUid}),s0(),xl(s,performance.now()-r),wl(t),Or(e);return}let n=Math.min(.05,(t-Bt)/1e3);Bt=t,D.update(n),S.renderer.resize();let a=mn();S.scene.copperRealism!==os()&&_n();for(let b of S.renderer.entries)b.layerOffset=a[b.layerId]||0;FE(t),wr=Cm(t);let i=LE(t);Ie={layerId:0,viewport:{x:0,y:0,width:G.width,height:G.height},matrix:D.matrix(G.width,G.height,k.mode==="layer"),lod:vm(G.height,k.mode==="layer")},S.renderer.selectedOccurrence=k.selectedFeatureId||k.activeNetId?k.selectedOccurrence:-1;let o=kn(),c=o.size>0&&!!S.analytic&&!!S.renderer.stencil&&k.mode==="3d",l=k.mode==="3d"?Bm(t,o):1/0;Rm(c?o:null),S.renderer.setInnerCopperMode(gm(!k.showBoard||k.separation>.001||c,o.size>0));let d=k.mode==="3d"?S.visible3dLayers:mm(),u={panels:[Ie],activeNetId:k.activeNetId,selectedFeatureId:k.selectedFeatureId,time:t/1e3,layerOffsets:a,visibleLayers:d,showBoard:k.showBoard&&!c,showComponents:k.showComponents,showPaste:k.separation===0,componentOpacity:c?_m:pe(1-k.separation/.1,0,1),xrayParts:c?S.xrayParts:null,boardOpacity:c?Im:o.size?.34:1-k.separation*.72,isolateNet:k.isolateNet,compareMode:k.mode==="layer",compareOffsets:wr,layerAlphas:i,visibleTileIds:k.mode==="3d"?S.visibleTileIds:null,xray:c,highlight:k.mode==="3d"&&(c||!!k.selectedFeatureId),selectionOutline:k.mode==="3d",selectedBox:k.selectedFeatureId&&S.scene.features.get(Number(k.selectedFeatureId))?.bounds||null,pingAge:l};if(xr=u,NE(t,u)){S.renderer.render(u),S.renderer.prewarmInteractive?.(),rs(),oT();for(let b of Ui)b()}km(t),xl(s,performance.now()-r),wl(t),Or(e)}var Tm=1e3,Am=1e3/30,ji=96,Im=.12,_m=.28;function Rm(t,e=S){let r=t?[...t].sort((o,c)=>o-c).join(","):"";if(r===e.xrayKey||!e.renderer)return;e.xrayKey=r;let s=qm(e),n=lo(e.hiddenComponentRequest||[],s).hiddenFeatureIds;if(!t){e.xrayParts=null,e.renderer.setHiddenFeatureIds(n);return}let a=o=>{let c=gd(s,o,n);e.xrayParts=c.shownFeatureIds,e.renderer.setHiddenFeatureIds(c.hiddenFeatureIds)};a([]);let i=e.analytic;AE(e,t).then(o=>{e.analytic!==i||e.xrayKey!==r||a(o)}).catch(()=>{})}async function AE(t,e){let r=t.analytic;if(!r?.pack||!r.netIds)return[];let s=t.netPartCache||=new Map,n=new Set;return await Promise.all([...e].map(async a=>{let i=s.get(a);i||(i=IE(r,a),s.set(a,i));for(let o of await i)n.add(o)})),n}async function IE(t,e){let r=t.netIds,s=[];for(let a=0;a<r.length;a+=1)r[a]===e&&s.push(Promise.resolve().then(()=>t.pack.binding(a)).catch(()=>null));let n=new Set;for(let a of await Promise.all(s))a?.refdes&&a.pad_number!==void 0&&a.pad_number!==""&&n.add(String(a.refdes));return n}var _E={key:"",at:-1/0};function Bm(t,e,r=_E){let s=`${[...e].sort((n,a)=>n-a).join(",")}|${k.selectedFeatureId||0}`;return s!==r.key&&(r.key=s,r.at=s==="|0"?-1/0:t),(t-r.at)/1e3}var Ne={key:"",matrix:new Float32Array(16),tiles:null,at:0,movedAt:0,interactive:!1},xr=null,ke={canvas:null,context:null,depth:null,depthView:null,width:0,height:0},Di=new Ka(3e3),Ui=new Set,Ti={frames:0,cpuMs:0,gpuMs:0,lastTriangles:0},ug={cullTiles:!0};function RE(t,e){let r=S.renderer;ke.canvas||(ke.canvas=document.createElement("canvas"),ke.context=ke.canvas.getContext("webgpu")),!(ke.width>=t&&ke.height>=e&&ke.depth)&&(ke.width=Math.max(ke.width,t),ke.height=Math.max(ke.height,e),ke.canvas.width=ke.width,ke.canvas.height=ke.height,ke.context.configure({device:r.device,format:r.format,alphaMode:"opaque"}),ke.depth?.destroy(),ke.depth=r.device.createTexture({label:"inset-depth",size:[ke.width,ke.height],format:r.depthFormat,sampleCount:r.sampleCount,usage:GPUTextureUsage.RENDER_ATTACHMENT}),ke.depthView=ke.depth.createView())}function Nm(){return!!(S.renderer&&xr&&k.workspace==="pcb")}function BE(t,e,r="inset"){if(!Nm())return!1;let s=t.clientWidth,n=t.clientHeight;if(!s||!n)return!1;let a=performance.now(),i=Math.min(devicePixelRatio||1,2),o=Math.round(s*i),c=Math.round(n*i);RE(o,c);let l=Vt(S.scene.runtimeBounds),d=xc(e,s,n,l,e.focusZ??0);Di.record(r,d,a);let u={layerId:0,viewport:{x:0,y:0,width:o,height:c},matrix:d,lod:xr.panels[0].lod},b=xr.visibleTileIds,g=S.renderer.renderInto({colorView:ke.context.getCurrentTexture().createView(),depthView:ke.depthView,width:ke.width,height:ke.height},u,{...xr,panels:[u],visibleTileIds:b,interactive:!1});return t.width!==o&&(t.width=o),t.height!==c&&(t.height=c),t.getContext("2d").drawImage(ke.canvas,0,0,o,c,0,0,o,c),Ti.frames+=1,Ti.cpuMs+=performance.now()-a,Ti.lastTriangles=g.triangles,!0}function NE(t,e){let r=e.panels[0].matrix,s=!1;for(let u=0;u<16;u+=1)if(r[u]!==Ne.matrix[u]){s=!0;break}if(s){let u=k.dragging||!!D?.inActiveMotion?.(),b=Ne.at>0&&k.mode==="3d"&&!e.compareMode&&(u||Ne.interactive&&t-Ne.movedAt<ji);return e.interactive=b,Ne.matrix.set(r),Ne.key="",Ne.at=t,u&&(Ne.movedAt=t),Ne.interactive=b,!0}let n=[G.width,G.height,S.renderer.version,S.renderer.selectedOccurrence,k.workspace,k.mode,e.activeNetId,e.selectedFeatureId,e.showBoard,e.showComponents,e.showPaste,e.componentOpacity,e.boardOpacity,e.isolateNet,S.scene.layerZOffsetSignature,[...e.visibleLayers].join(","),[...e.compareOffsets].map(([u,b])=>`${u}:${b}`).join(";"),e.layerAlphas?[...e.layerAlphas].join(";"):""].join("|"),a=!!(e.activeNetId||S.renderer.emphasizedNetIds.size),o=(e.highlight?e.pingAge<ya||!e.xray&&a:!!(a||e.selectedFeatureId))&&t-Ne.at>=Am,c=Ne.interactive&&t-Ne.movedAt>=ji;if(!(c||o||n!==Ne.key||!CE(e.visibleTileIds,Ne.tiles)||t-Ne.at>Tm))return!1;let d=Ne.interactive&&!c&&k.mode==="3d"&&!e.compareMode;return e.interactive=d,Ne.interactive=d,Ne.key=n,Ne.tiles=e.visibleTileIds,Ne.at=t,!0}function CE(t,e){if(!t||!e)return t===e;if(t.size!==e.size)return!1;for(let r of t)if(!e.has(r))return!1;return!0}function OE(t){if(!U||!t)return{widthPx:0,heightPx:0,sourcePxPerMm:0,area:0};let e=U.pagePixelWidth(t),r=t.heightMm/Math.max(1e-6,U.scale),s=U.pageSourcePixelsPerMm(t);return{widthPx:e,heightPx:r,sourcePxPerMm:s,area:e*r}}function PE(t){if(!ge||!U)return[];let e=t||[],r=Math.max(1,tt.clientWidth*tt.clientHeight);return e.map(a=>({page:a,...OE(a)})).filter(a=>a.widthPx>=760&&a.heightPx>=520&&a.area>=r*.36&&a.sourcePxPerMm>=1.25).sort((a,i)=>i.area-a.area).slice(0,1).map(a=>a.page)}function mn(t=S){let e=Mr(t),r=Math.hypot((e[3]-e[0])*1e3,(e[4]-e[1])*1e3),s=k.separation*k.separation*pe(r*.12,8,25)/1e3,n=`${k.separation}:${s}:${t.scene.copperLayers.length}`;if(t.scene.layerZOffsetSignature===n)return t.scene.layerZOffsets;let a=t.scene.layerZOffsets;a.fill(0);let i=(t.scene.copperLayers.length-1)/2;return t.scene.copperLayers.forEach((o,c)=>{a[Number(o.id)]=(i-c)*s}),t.scene.layerZOffsetSignature=n,a}function Cm(t){if(k.mode!=="layer")return qe.key="3d",qe.current.clear(),new Map;let e=S.scene.copperLayers.filter(m=>S.compareLayers.has(Number(m.id))),r=Math.max(1,e.length),s=G.width/Math.max(1,G.height),n=1;r===2?n=s>=1?2:1:r===3||r===4?n=2:r>4&&(n=Math.ceil(Math.sqrt(r*s)));let a=Math.ceil(r/n),i=Mr(),o=i[3]-i[0],c=i[4]-i[1],l=o*1.18,d=c*1.22,u=e.map((m,h)=>{let y=h%n,v=Math.floor(h/n);return{layer:m,layerId:Number(m.id),column:y,row:v,offset:[(y-(n-1)/2)*l,((a-1)/2-v)*d,0]}}),b=`${n}x${a}:${u.map(m=>m.layerId).join(",")}`;if(b!==qe.key){qe.key=b,qe.started=t,qe.from=new Map(qe.current);let m=n*o+(n-1)*(l-o),h=a*c+(a-1)*(d-c);D.targetFocus=[(i[0]+i[3])/2,(i[1]+i[4])/2,(i[2]+i[5])/2],D.targetOrthoScale=Math.max(h,m/s)*1.08}let g=pe((t-qe.started)/420,0,1),p=1-Math.pow(1-g,3),f=new Map;for(let m of u){let h=qe.from.get(m.layerId)||[0,0,0],y=m.offset.map((v,x)=>h[x]+(v-h[x])*p);f.set(m.layerId,y),qe.current.set(m.layerId,y)}if(le.phase==="reveal")for(let m of le.previous)f.has(Number(m))||f.set(Number(m),le.previousOffsets.get(Number(m))||[0,0,0]);for(let m of[...qe.current.keys()])u.some(h=>h.layerId===m)||qe.current.delete(m);return f}function An(t){let e=new Set([...t].map(Number));if(!(fg(e,S.desiredCompareLayers)&&le.phase!=="idle")){if(S.desiredCompareLayers=e,fg(e,S.compareLayers)){le.phase="idle",le.previous.clear(),le.target.clear();return}le.phase="preload",le.previous=new Set(S.compareLayers),le.target=new Set(e),le.previousOffsets=new Map(qe.current),le.started=performance.now()}}function Dl({snap:t=!0}={}){k.mode="layer";let e=mE();S.desiredCompareLayers=new Set(e),!S.compareLayers.size&&e.size&&(S.compareLayers=new Set(e)),le.phase="idle",le.previous.clear(),le.target.clear(),qe.key="",D.setAxis("z",!1),S.renderer?.resize(),wr=Cm(performance.now()),t&&D.snap()}function FE(t){if(!(k.mode!=="layer"||le.phase==="idle")){if(le.phase==="preload"){le.phase="reveal",le.started=t,le.previousOffsets=new Map(qe.current),S.compareLayers=new Set(le.target),qe.key="";return}le.phase==="reveal"&&t-le.started>=vg&&(S.compareLayers=new Set(le.target),le.phase="idle",le.previous.clear(),le.target.clear(),le.previousOffsets.clear())}}function LE(t){if(k.mode!=="layer"||le.phase!=="reveal")return null;let e=pe((t-le.started)/vg,0,1),r=e*e*(3-2*e),s=new Map;for(let n of le.previous)s.set(Number(n),le.target.has(Number(n))?1:1-r);for(let n of le.target)s.set(Number(n),le.previous.has(Number(n))?1:r);return s}function fg(t,e){if(t.size!==e.size)return!1;for(let r of t)if(!e.has(r))return!1;return!0}function Ul(){if(k.workspace==="schematic"){DE();return}if(k.workspace==="bom"){jE();return}if(k.workspace==="stackup")return;Vi.textContent=S.viewerReadiness.stage==="semantic-ready"?"Semantic GLTF A0":"Prism staged 3D",Hi.textContent="Layers",qi.textContent="Visibility and compare",ue('[data-panel="search"] .section-heading span').textContent="Nets, components and pins",ue('[data-panel="view"] .section-heading span').textContent="Camera and stackup";let t=`
    <div class="mode-toolbar">
      <button data-mode="layer">PCB</button>
      <button data-mode="3d">3D</button>
    </div>`;ss&&(ss.innerHTML=t),kt.innerHTML=`
    ${ss?"":t}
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
    </div>`,We.innerHTML=`
    <div class="toggle-list">
      <label class="toggle-row"><input id="show-board" type="checkbox"><span>Board substrate</span></label>
      <label class="toggle-row"><input id="show-components" type="checkbox"><span>Components</span></label>
    </div>
    <label class="control-field range-field"><span>Stackup separation</span>
      <input id="separation" type="range" min="0" max="1" step="0.002">
    </label>
    <label class="control-field range-field"><span>Pan &amp; orbit sensitivity</span>
      <input id="navigation-sensitivity" type="range" min="0.2" max="2" step="0.05">
    </label>`,Qe(),$E()}function jE(){Vi.textContent="BoM A0",Hi.textContent="Bill of Materials",qi.textContent="Grouped procurement view",ue('[data-panel="search"] .section-heading span').textContent="Search inside the BoM table",ue('[data-panel="view"] .section-heading span').textContent="BoM actions";let t=St?.payload?.counts||{};kt.innerHTML=`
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
    </div>`,We.innerHTML=`
    <div class="selection-section">
      <span class="selection-section-title">Cross-probing</span>
      <div class="selection-table">
        <div class="selection-row"><span><strong>PCB/Schematic</strong></span><span>Select component</span><span>Highlights matching BoM row</span></div>
        <div class="selection-row"><span><strong>BoM reference</strong></span><span>Click chip</span><span>Holds component selection for PCB and schematic</span></div>
      </div>
    </div>`,Ke.querySelector("#clear-selection")?.addEventListener("click",rt)}function DE(){Vi.textContent=ge?"Schematic SVG DOM":X.manifest?.schema==="prism.schematic_vector_a0"?"Schematic Vector A0":"Schematic World A0",Hi.textContent="Pages",qi.textContent=`${X.pages.length} hierarchy instances`,ue('[data-panel="search"] .section-heading span').textContent="Pages, nets and components",ue('[data-panel="view"] .section-heading span').textContent="World navigation",kt.innerHTML=`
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
    </div>`,We.innerHTML=`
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
    </div>`,kt.querySelectorAll("[data-page]").forEach(t=>{t.addEventListener("click",()=>Kt(t.dataset.page,!0))}),kt.querySelectorAll("[data-page-action]").forEach(t=>{t.addEventListener("click",()=>Ai(t.dataset.pageAction))}),Ke.querySelector("#entity-search").addEventListener("input",t=>{zE(t.target.value)}),Ke.querySelector("#frame-selection").addEventListener("click",Fm),Ke.querySelector("#clear-selection").addEventListener("click",In),We.querySelector("#show-hierarchy").checked=U?.showHierarchy??!0,We.querySelector("#show-hierarchy").addEventListener("change",t=>{U.showHierarchy=t.target.checked})}function Kt(t,e){let r=X.byId.get(t);!r||!U||(k.selectedPageId=r.id,k.selectedSchematicFeature=null,U.selectedPageId=r.id,U.selectedFeatureId=0,Ct.textContent=JSON.stringify(r,null,2),e&&U.framePage(r),kt.querySelectorAll("[data-page]").forEach(s=>{s.classList.toggle("active",s.dataset.page===r.id)}))}function Ai(t){if(!U)return;if(t==="world"){U.frameWorld();return}let e=Math.max(0,X.pages.findIndex(s=>s.id===k.selectedPageId)),r=null;t==="previous"?r=X.pages[(e-1+X.pages.length)%X.pages.length]:t==="next"?r=X.pages[(e+1)%X.pages.length]:t==="parent"&&(r=X.byId.get(X.pages[e]?.parentId)),r&&Kt(r.id,!0)}function UE(t){if(!t||!U)return;if(In(),t.kind==="page"&&t.pageId){Kt(t.pageId,!0);return}if(t.kind!=="sheet")return;let e=X.pages.find(a=>a.sheetInstancePath===t.sheetInstancePath)||X.byId.get(k.selectedPageId),r=String(t.sheetFile||t.feature?.sheet_file||"").replace(/\\/g,"/"),s=String(t.sheetName||t.feature?.sheet_name||t.feature?.objectId||""),n=X.pages.find(a=>{if(e&&a.parentId&&a.parentId!==e.id)return!1;let i=String(a.sourcePath||"").replace(/\\/g,"/");return r&&i.endsWith(r)||s&&a.name===s})||X.pages.find(a=>{let i=String(a.sourcePath||"").replace(/\\/g,"/");return r&&i.endsWith(r)||s&&a.name===s});n&&Kt(n.id,!0)}function zE(t){let e=Ke.querySelector("#search-results"),r=t.trim().toLowerCase();if(!r){e.innerHTML="";return}let s=X.pages.filter(a=>`${a.name} ${a.sheetPath}`.toLowerCase().includes(r)).slice(0,8),n=S.scene.nets.filter(a=>String(a.name).toLowerCase().includes(r)).slice(0,8);e.innerHTML=[...s.map(a=>`<button data-page="${a.id}"><b>${V(a.name)}</b><span>Page ${a.sheetNumber}</span></button>`),...n.map(a=>`<button data-schematic-net="${a.id}"><b>${V(a.name)}</b><span>${(X.manifest.netToPages?.[a.uid]||[]).length} pages</span></button>`)].join(""),e.querySelectorAll("[data-page]").forEach(a=>{a.addEventListener("click",()=>Kt(a.dataset.page,!0))}),e.querySelectorAll("[data-schematic-net]").forEach(a=>{a.addEventListener("click",()=>Om(Number(a.dataset.schematicNet),!0))})}function Om(t,e){let r=S.scene.nets.find(n=>Number(n.id)===t);if(!r||!U)return;k.activeNetId=t,k.selectedFeatureId=0,k.selectedSchematicFeature=null,U.selectedFeatureId=0,U.selectedFeatureKey="",U.selectedSourceId="",X.activeNetUid=r.uid,U.activeNetUid=r.uid,ge?.setHighlightedNet(r.uid),Ct.textContent=JSON.stringify(r,null,2),gt();let s=X.manifest.netToPages?.[r.uid]||[];e&&s.length&&Kt(s[0],!0)}function Pm(t,e=null){let r=S.scene.nets.find(s=>s.uid===t);r&&(k.activeNetId=Number(r.id),X.activeNetUid=r.uid,U&&(U.activeNetUid=r.uid,U.selectedFeatureId=Number(e?.feature?.id||e?.featureId||0),U.selectedFeatureKey=e?.feature?.stableKey||e?.featureKey||"",U.selectedSourceId=e?.feature?.sourceId||e?.sourceId||""),ge?.setHighlightedNet(r.uid),e&&(k.selectedSchematicFeature={...e,pageId:k.selectedPageId}),Ct.textContent=JSON.stringify(e?{...e,net:r}:r,null,2),gt())}function In(){k.activeNetId=0,k.selectedFeatureId=0,k.selectedSchematicFeature=null,X.activeNetUid="",U&&(U.activeNetUid="",U.selectedFeatureId=0,U.selectedFeatureKey="",U.selectedSourceId=""),ge?.setSelection(null),ge?.setHighlightedNet(""),Ct.textContent="No object selected",gt()}function Fm(){let t=X.byId.get(k.selectedPageId);t?U.framePage(t):U.frameWorld()}function GE(t){k.selectedPageId=t.sheetInstancePath&&X.pages.find(s=>s.sheetInstancePath===t.sheetInstancePath)?.id||k.selectedPageId,k.selectedFeatureId=0,k.selectedSchematicFeature={...t,pageId:k.selectedPageId},t.anchor&&(k.selectionAnchor=t.anchor),U&&(U.selectedPageId=k.selectedPageId,U.selectedFeatureId=Number(t.feature?.id||0));let e=t.netUid?S.scene.nets.find(s=>s.uid===t.netUid):null,r=t.reference?S.scene.componentFeatures.get(t.reference):null;r&&(k.selectedFeatureId=Number(r.featureId||0),St?.setSelectionByReference(t.reference,{scroll:k.workspace==="bom"})),Ct.textContent=JSON.stringify({...t,net:e,component:r},null,2),gt()}function KE(t){let{page:e,feature:r}=t;if(!r){k.selectedSchematicFeature=null,U.selectedFeatureId=0,Kt(e.id,!1),gt();return}let s=Number(r.id||0);if(k.selectedPageId=e.id,U.selectedPageId=e.id,U.selectedFeatureId=s,k.selectedSchematicFeature={...r,pageId:e.id},k.selectionAnchor=null,r.netUid){let n=S.scene.nets.find(a=>a.uid===r.netUid);if(n){Om(Number(n.id),!1),k.selectedSchematicFeature={...r,pageId:e.id},U.selectedFeatureId=s;return}}if(r.reference){let n=S.scene.componentFeatures.get(r.reference);if(n){Lr(Number(n.featureId),!1),k.selectedSchematicFeature={...r,pageId:e.id},U.selectedFeatureId=s;return}}k.activeNetId=0,k.selectedFeatureId=0,U.activeNetUid="",Ct.textContent=JSON.stringify({page:e.name,...r},null,2),gt()}function Fr(){let t=k.isolateNet,e=Ke?.querySelector?.("#isolate-net");e?.classList.toggle("active",t),e?.setAttribute("aria-pressed",String(t));let r=xe?.querySelector?.("[data-action=isolate]");r?.classList.toggle("active",t),r?.setAttribute("aria-pressed",String(t));let s=We?.querySelector?.("#show-board");s&&(s.checked=k.showBoard);let n=We?.querySelector?.("#show-components");n&&(n.checked=k.showComponents),Et()}function VE(){let t=new Set;for(let e of kn())for(let r of zl(e))t.add(r);return t}function zl(t,e=S){let r=new Set,s=e.scene.nets.find(a=>Number(a.id)===Number(t)),n=new Set(e.scene.copperLayers.map(a=>Number(a.id)));for(let a of Object.keys(s?.layerBoundsMm||{})){let i=Number(a);n.has(i)&&r.add(i)}if(!r.size){let a=new Map(e.scene.copperLayers.map(i=>[i.name,Number(i.id)]));for(let i of s?.metrics?.layers||[]){let o=a.get(i);o!=null&&r.add(o)}}return r}function cs(){if(w){for(let e of Je())Xi(e);return}let t=VE();t.size&&(S.visible3dLayers=new Set(t),k.mode==="layer"?An(t):(S.compareLayers=new Set(t),S.desiredCompareLayers=new Set(t)))}function bs(t){let e=!!(t&&ps()),r=k.isolateNet;if(e&&!k.isolateNet&&!w&&(S.preIsolation3dLayers=new Set(S.visible3dLayers),S.preIsolationCompareLayers=new Set(S.desiredCompareLayers.size?S.desiredCompareLayers:S.compareLayers)),k.isolateNet=e,w)cs();else if(k.isolateNet)cs();else if(S.preIsolation3dLayers||S.preIsolationCompareLayers){if(S.preIsolation3dLayers&&(S.visible3dLayers=new Set(S.preIsolation3dLayers)),S.preIsolationCompareLayers){let s=new Set(S.preIsolationCompareLayers);k.mode==="layer"?An(s):(S.compareLayers=s,S.desiredCompareLayers=new Set(s))}S.preIsolation3dLayers=null,S.preIsolationCompareLayers=null}wd(k,r,e),Fr(),Qe()}function Qe(){(ss||kt).querySelectorAll("[data-mode]").forEach(s=>{let n=s.dataset.mode===k.mode;s.classList.toggle("active",n),s.setAttribute("aria-pressed",String(n))}),We.querySelector("#show-board").checked=k.showBoard,We.querySelector("#show-components").checked=k.showComponents,We.querySelector("#separation").value=k.separation;let t=We.querySelector("#navigation-sensitivity");t&&(t.value=k.navigationSensitivity);let e=kt.querySelector(".layer-list"),r=k.mode==="3d"?S.visible3dLayers:S.desiredCompareLayers;e.innerHTML=S.scene.copperLayers.map((s,n)=>`
    <label class="layer-row">
      <input type="checkbox" data-layer="${s.id}" ${r.has(Number(s.id))?"checked":""}>
      <span class="swatch" style="background:${Zi(Ji(s))}"></span>
      <span>${V(s.name)}</span><small>${n+1}</small>
    </label>`).join(""),e.querySelectorAll("[data-layer]").forEach(s=>s.addEventListener("change",()=>{jm(Number(s.dataset.layer),s.checked)})),Fr()}function Lm(t){t==="layer"?Dl():(k.mode="3d",D.frame(Mr()),D.snap(),S.visibleTileIds=new Set),Qe()}function jm(t,e,r=null){if(w){let s=Number(t);Tl(r==null?null:[r],n=>e?n.delete(s):n.add(s));return}if(k.mode==="3d")e?S.visible3dLayers.add(t):S.visible3dLayers.delete(t),S.renderer?.invalidate?.();else{let s=new Set(S.desiredCompareLayers);e?s.add(t):s.delete(t),An(s)}Qe()}function Dm(t,e=null){if(w){Tl(e==null?null:[e],(s,n)=>{let a=n?.scene.copperLayers||[];s.clear(),a.forEach((i,o)=>{t==="all"||t==="outer"&&(o===0||o===a.length-1)||t==="inner"&&o>0&&o<a.length-1||s.add(Number(i.id))})});return}let r=k.mode==="3d"?S.visible3dLayers:new Set;r.clear();for(let[s,n]of S.scene.copperLayers.entries())(t==="all"||t==="outer"&&(s===0||s===S.scene.copperLayers.length-1)||t==="inner"&&s>0&&s<S.scene.copperLayers.length-1)&&r.add(Number(n.id));k.mode==="3d"?S.renderer?.invalidate?.():An(r),Qe()}function Um(t){Md(k,t,()=>bs(!1)),Fr()}function zm(t){k.showComponents=!!t,k.savedShowComponents=k.showComponents,Fr()}function HE(t){k.showPlaceholders=!!t;for(let e of w?Je():[S])e.renderer?.setPlaceholdersVisible(k.showPlaceholders);Et()}function qE(){let t=new Set((S.scene?.layers||[]).map(s=>String(s.name))),e=new Set(k.hiddenBoardLayers),r=s=>{let n=(S.renderer?.entries||[]).find(i=>i.kind==="board"&&i.boardRole===s),a=n?.color||n?.material?.baseColor;return a?Zi(a):a2[s]};return n2.filter(s=>!t.size||t.has(s.name)).map(s=>({...s,color:r(s.role),visible:!e.has(`${s.role}:${s.side}`)}))}function WE(t,e,r){let s=`${t}:${e}`,n=new Set(k.hiddenBoardLayers);r?n.delete(s):n.add(s),k.hiddenBoardLayers=[...n];for(let a of w?Je():[S])a.renderer?.setHiddenBoardLayers(k.hiddenBoardLayers);Et()}function XE(t){k.realisticColors=!!t;for(let e of w?Je():[S])_n(e);Et()}function _n(t=S){if(!t.renderer)return;let e=new Map(t.scene.layers.map(r=>[Number(r.id),r]));for(let r of t.renderer.entries)r.kind==="copper"&&(r.color=Li(e.get(Number(r.layerId)),t));t.renderer.copperColors=new Map([...e].map(([r,s])=>[r,Li(s,t)])),t.renderer.invalidate?.(),t.renderer.setBarrelColor(Em(kE,[...Sm(t).slice(0,3),.78],os(t))),t.scene.copperRealism=os(t)}function Gm(t,e=null){if(w){_2(pe(Number(t)||0,0,1),e);return}k.separation=pe(Number(t)||0,0,1),Et()}function Km(t){let e=Pn(t);k.navigationSensitivity=e,D?.setNavigationSensitivity(e),o2(e);let r=We?.querySelector("#navigation-sensitivity");r&&(r.value=e),Et()}function $E(){(ss||kt).querySelectorAll("[data-mode]").forEach(e=>e.addEventListener("click",()=>{Lm(e.dataset.mode)})),kt.querySelectorAll("[data-preset]").forEach(e=>e.addEventListener("click",()=>{Dm(e.dataset.preset)})),We.querySelector("#show-board").addEventListener("change",e=>{Um(e.target.checked)}),We.querySelector("#show-components").addEventListener("change",e=>{zm(e.target.checked)}),We.querySelector("#separation").addEventListener("input",e=>{Gm(e.target.value)}),We.querySelector("#navigation-sensitivity")?.addEventListener("input",e=>{Km(e.target.value)}),Ke.querySelector("#clear-selection").addEventListener("click",rt),Ke.querySelector("#isolate-net").addEventListener("click",()=>{bs(!k.isolateNet)}),Ke.querySelector("#frame-selection").addEventListener("click",Wl),Ke.querySelector("#show-net-layers").addEventListener("click",Gl);let t=Ke.querySelector("#entity-search");t.addEventListener("input",()=>Hm(t.value))}function Vm(){Cr(".rail-tab").forEach(t=>t.addEventListener("click",()=>{let e=t.dataset.tab,r=k.activeTab===e&&!Gt.classList.contains("panel-collapsed");k.activeTab=e,Gt.classList.toggle("panel-collapsed",r),Cr(".rail-tab").forEach(s=>{s.classList.toggle("active",!r&&s.dataset.tab===e)}),Cr(".tab-panel").forEach(s=>{s.classList.toggle("active",!r&&s.dataset.panel===e)})}))}function Gl(){if(w){T2();return}let t=S.scene.nets.find(s=>Number(s.id)===k.activeNetId);if(!t)return;let e=new Set(t.metrics?.layers||[]),r=k.mode==="3d"?S.visible3dLayers:new Set;r.clear();for(let s of S.scene.copperLayers)e.has(s.name)&&r.add(Number(s.id));k.mode==="3d"?S.renderer?.invalidate?.():An(r),Qe()}function Hm(t){let e=Ke.querySelector("#search-results"),r=t.trim().toLowerCase();if(!r){e.innerHTML="";return}let s=S.scene.nets.filter(a=>String(a.name).toLowerCase().includes(r)).slice(0,8),n=[...S.scene.componentFeatures.values()].filter(a=>!S.hiddenComponents.has(String(a.designator||""))&&`${a.designator} ${a.value} ${a.footprint}`.toLowerCase().includes(r)).slice(0,6);e.innerHTML=[...s.map(a=>`<button data-net="${a.id}"><b>${V(a.name)}</b><span>${V(a.netClass||"")}</span></button>`),...n.map(a=>`<button data-feature="${a.featureId}"><b>${V(a.designator)}</b><span>${V(a.value)}</span></button>`)].join(""),e.querySelectorAll("[data-net]").forEach(a=>{a.addEventListener("click",()=>Kl(Number(a.dataset.net),!0))}),e.querySelectorAll("[data-feature]").forEach(a=>{a.addEventListener("click",()=>Lr(Number(a.dataset.feature),!0))})}function Kl(t,e){e&&(k.selectionAnchor=null),k.activeNetId=t,k.selectedFeatureId=0;let r=S.scene.nets.find(s=>Number(s.id)===t);k.workspace==="schematic"&&r&&U&&(X.activeNetUid=r.uid,U.activeNetUid=r.uid),Ll(),Ct.textContent=JSON.stringify(r||{},null,2),gt(),k.isolateNet&&cs(),e&&r?.boundsMm&&D.frame(Hl(Fl(Dr(r.boundsMm)))),Yi(dm(r))}function Lr(t,e=!1){let r=S.scene.features.get(t);if(r?.kind==="component"&&Ln(ls(r),S.hiddenComponents))return;e&&(k.selectionAnchor=null),k.selectedFeatureId=t,k.activeNetId=Number(r?.netId||0);let s=ls(r);s&&St?.setSelectionByReference(s,{scroll:k.workspace==="bom"});let n=um(r);n?.kind==="net"||n?.kind==="terminal"&&k.activeNetId?Ll():fm(),Ct.textContent=r?JSON.stringify(r,null,2):"No object selected",gt(),k.isolateNet&&k.activeNetId&&cs(),e&&r?.bounds&&ql(r),Yi(n)}function Vl(t,e=!1){if(Ln(t,S.hiddenComponents))return;let r=S.scene.componentFeatures.get(t);if(St?.setSelectionByReference(t,{scroll:k.workspace==="bom"}),!r?.featureId)return;fm(),Lr(Number(r.featureId),!1);let s=YE(t);if(s){let{page:n,feature:a}=s;k.selectedPageId=n.id,k.selectedSchematicFeature={...a,pageId:n.id},U&&(U.selectedPageId=n.id,U.selectedFeatureId=Number(a.id||0)),ge?.setSelection?.({kind:"component",featureKey:a.stableKey||"",sheetInstancePath:a.sheetInstancePath||n.sheetInstancePath||"",sourceId:a.sourceId||a.uuid||"",reference:t,feature:a,pageId:n.id}),e&&k.workspace==="schematic"&&(Kt(n.id,!0),ge?.frameSelection?.())}if(e&&k.workspace==="pcb"){let n=S.scene.features.get(Number(r.featureId));n?.bounds&&ql(n,!0)}gt()}function ls(t){return t?.designator||t?.reference||t?.componentDesignator||""}function qm(t=S){return bd(t.scene.manifest?.components||[],t.scene.componentModelCounts)}function Wm(t){S.hiddenComponentRequest=t;let e=lo(t,qm());S.hiddenComponents=e.hiddenReferences,S.renderer?.setHiddenFeatureIds(e.hiddenFeatureIds),S.xrayKey=null,e.ambiguous.length&&console.warn(`[prism-semantic-viewer] keeping ambiguous components visible: ${e.ambiguous.join(", ")}`),e.unknown.length&&console.warn(`[prism-semantic-viewer] ignoring unknown components: ${e.unknown.join(", ")}`);let r=ls(S.scene.features.get(k.selectedFeatureId));Ln(r,S.hiddenComponents)&&rt();let s=Ke.querySelector("input");return s?.value&&Hm(s.value),e}function Hl(t,e=[...wr.keys()]){if(k.mode!=="layer"||!t)return t;let r=[];for(let s of e){let n=wr.get(Number(s));n&&r.push([t[0]+n[0],t[1]+n[1],0,t[3]+n[0],t[4]+n[1],0])}return r.length?kr(r):t}function ql(t,e=!1){if(!t?.bounds)return;let r=Fl(t.bounds),s=e||t.kind==="component"||!!ls(t);if(k.mode==="layer"){let n=S.scene.copperLayers,a=(r[2]+r[5])*.5<0?n[n.length-1]:n[0];D.frame(Hl(r,s&&a?[Number(a.id)]:void 0));return}if(s){let a=(r[2]+r[5])*.5<0,i=D.isBelow();a!==i&&D.setAxis("z",a)}D.frame(r)}function YE(t){if(!t||!U?.featuresByPage)return null;let e=X.byId.get(k.selectedPageId),r=[...e?[e]:[],...(X.pages||[]).filter(n=>n.id!==e?.id)],s=n=>{let a=String(n.kind||"").toLowerCase();return a==="component"||a==="symbol_body"||a==="symbol_instance"?0:a==="symbol_reference"?1:a.startsWith("pin")?2:3};for(let n of r){let a=(U.featuresByPage[n.id]||[]).filter(i=>String(i.reference||i.designator||i.componentDesignator||"")===t).sort((i,o)=>s(i)-s(o));if(a.length)return{page:n,feature:a[0]}}return null}function rt(){k.activeNetId=0,k.selectedFeatureId=0,k.selectedSchematicFeature=null,k.selectionAnchor=null;let t=ps(),e=k.isolateNet;t?e&&cs():(e&&bs(!1),hm()),X.activeNetUid="",U&&(U.activeNetUid=""),ge?.setSelection(null),ge?.setHighlightedNet(""),Ct.textContent="No object selected",St?.clearSelection?.(),gt(),Yi(null)}function Xm(){rt(),w&&(w.bodyKey=null,w.standInKey=null,w.boardSelected=!1,fs())}function Ii(t){return`<div class="selection-properties">${t.map(([e,r])=>`
    <div class="selection-property">
      <small>${V(e)}</small>
      <strong title="${V(String(r))}">${V(String(r))}</strong>
    </div>`).join("")}</div>`}function zi(t,e,r){return`
    <div class="selection-card-head">
      <span class="selection-card-accent" style="background:${r}"></span>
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
    </div>`}function JE(t){let r=(S.topology.net_details?.[t.uid]||{}).terminals||[],s=t.metrics||{},n=Number(s.traceLengthMm||0).toFixed(2),a=s.objectCounts?.via||0,i=r.length,c=/^(VCC|VDD|GND|3V3|5V|12V|VIN|POWER)/i.test(t.name)?"#10b981":"#8b5cf6",l=t.netClass||"Default",d=r.length?r.map(u=>`
      <div class="selection-row pin-row-interactive" data-ref="${V(u.designator)}" data-pin="${V(u.pin)}">
        <span class="refdes-col"><strong>${V(u.designator)}</strong></span>
        <span class="pin-col">Pin ${V(u.pin)}</span>
        <span class="val-col" title="${V(u.value||"")}">${V(u.value||"-")}</span>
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
          <strong title="${V(l)}">${V(l)}</strong>
        </div>
      </div>
      
      <div class="selection-section">
        <span class="selection-section-title">Layers</span>
        <div class="net-layers-badges">
          ${(s.layers||[]).length?s.layers.map(u=>`<span class="layer-badge">${V(u)}</span>`).join(""):'<span class="layer-badge unknown">None</span>'}
        </div>
      </div>

      <div class="selection-section">
        <span class="selection-section-title">Connected Pins</span>
        <div class="selection-table compact-scroll" style="max-height: 120px;">
          ${d}
        </div>
      </div>
    </div>`}function QE(t,e=null){let r=kl(t.designator),s=r?r.value:t.value||"Not specified",n=r?r.footprint:t.footprint||"Not specified",a=r?.parameters||{},i=a.Manufacturer||a.Mfr||"",o=a["Manufacturer Part Number"]||a.MPN||a["Part Number"]||"",c=a.kicad_dnp==="true"||a.DNP==="true"||a.kicad_in_bom==="false",l="";(i||o)&&(l=`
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
    ${zi("Component",t.designator||"Unknown","#3b82f6")}
    <div class="selection-component-dashboard">
      ${c?'<div class="dnp-banner" style="background:#b45309;color:#fff;font-size:9px;font-weight:750;text-align:center;padding:3px;margin-bottom:8px;border-radius:2px;text-transform:uppercase;letter-spacing:0.05em;">DNP (Do Not Populate)</div>':""}
      ${Ii([["Value",s],["Footprint",n.split(":").pop()||n]])}
      ${l}
      ${d}
    </div>`}function ZE(t,e){let r=String(t.kind||"").toLowerCase(),s=r.startsWith("pin");if(r==="component"||r.includes("symbol"))return`
      ${zi("Component",t.reference||t.componentDesignator||"Unknown","#3b82f6")}
      ${Ii([["Value",t.value||t.componentValue||"Not specified"],["Footprint",t.componentFootprint||t.footprint||"Not specified"],["Library",t.libraryRef||"Not specified"],["UID",t.componentUid||t.uuid||t.sourceId||"Not resolved"]])}
      <div class="selection-section">
        <span class="selection-section-title">Schematic placement</span>
        ${Ii([["Page",e?.name||"Unknown"],["Sheet",t.sheetInstancePath||"/"]])}
      </div>`;let a=s?[["Symbol",t.reference||t.designator||"Unknown"],["Value",t.value||t.componentValue||"Not specified"],["Pin",`${t.pinNumber||"-"}${t.pinName?` ${t.pinName}`:""}`],["Net",t.netName||"Not connected"],["PCB Pad",t.pcbPadId||"Not resolved"],["Component UID",t.componentUid||"Not resolved"]]:[["Page",e?.name||"Unknown"],["Kind",t.kind.replaceAll("_"," ")],["Net",t.netName||"Not connected"]];return`
    ${zi(t.kind.replaceAll("_"," "),t.pinName||t.reference||t.designator||t.text||t.netName||"Schematic object","#3b82f6")}
    ${Ii(a)}
    <div class="selection-section">
      <span class="selection-section-title">Source identity</span>
      <div class="selection-table">
        <div class="selection-row">
          <span><strong>${s?"Pin UUID":"UUID"}</strong></span>
          <span title="${V(t.uuid||t.sourceId||"")}">${V(t.uuid||t.sourceId||"-")}</span>
          <span title="${V(t.objectId||"")}">${V(t.objectId||"No object ID")}</span>
        </div>
        <div class="selection-row">
          <span><strong>Sheet</strong></span>
          <span>${V(e?.name||"Unknown")}</span>
          <span title="${V(t.sheetInstancePath||"")}">${V(t.sheetInstancePath||"/")}</span>
        </div>
      </div>
    </div>`}function gt(){if(Et(),k.workspace==="bom"){xe.hidden=!0,xe.innerHTML="";return}let t=S.scene.features.get(k.selectedFeatureId),e=t?.kind==="component"?t:null,r=k.workspace==="schematic"?k.selectedSchematicFeature:null,s=r?X.byId.get(r.pageId):null,n=k.activeNetId?S.scene.nets.find(u=>Number(u.id)===k.activeNetId):null;if(!n&&r&&(r.netUid?n=S.scene.nets.find(u=>u.uid===r.netUid):r.netName&&(n=Er(S.scene.nets,r.netName))),!e&&r){let u=r.reference||r.componentDesignator||r.designator;u&&(e=S.scene.componentFeatures.get(u)||{designator:u})}if(!e&&!n&&!r){xe.hidden=!0,xe.innerHTML="";return}let a="";if(n)a=JE(n);else if(e){let u=r?.kind?.startsWith("pin")?r:null;a=QE(e,u)}else r&&(a=ZE(r,s));xe.innerHTML=`
    ${a}
    <div class="selection-card-actions">
      ${n?`
        <button type="button" data-action="isolate" aria-keyshortcuts="I" title="Toggle isolated net view (I)" class="${k.isolateNet?"active":""}">Isolate</button>
        <button type="button" data-action="net-layers">Layers</button>
      `:""}
      <button type="button" data-action="frame">Frame selection</button>
    </div>`,xe.hidden=!1;let i=k.workspace==="schematic"?tt:G,o=k.selectionAnchor,c=xe.offsetWidth||360,l=xe.offsetHeight||330;if(o){let u=Math.max(16,i.clientWidth-c-24),b=Math.max(16,i.clientHeight-l-24);xe.style.left=`${pe(o.x+18,16,u)}px`,xe.style.top=`${pe(o.y+18,16,b)}px`}else xe.style.left="20px",xe.style.top="20px";if(xe.querySelector(".selection-card-close").addEventListener("click",rt),xe.querySelector("[data-action=frame]").addEventListener("click",Wl),n){let u=xe.querySelector("[data-action=isolate]");u&&u.addEventListener("click",()=>{bs(!k.isolateNet)});let b=xe.querySelector("[data-action=net-layers]");b&&b.addEventListener("click",Gl),xe.querySelectorAll(".pin-row-interactive").forEach(g=>{g.addEventListener("click",()=>{let p=g.dataset.ref,f=g.dataset.pin;if(!p)return;let y=((S.topology.net_details?.[n.uid]||{}).terminals||[]).find(x=>x.designator===p&&x.pin===f),v=d2(y);v?Lr(v,!0):Vl(p,!0)})})}let d=xe.querySelector(".net-ref-interactive");d&&d.addEventListener("click",()=>{let u=d.dataset.netName;if(!u)return;let b=Er(S.scene.nets,u);b&&Kl(Number(b.id),!0)})}function Wl(){if(k.workspace==="schematic"){Fm();return}let t=S.scene.features.get(k.selectedFeatureId);if(t?.bounds)ql(t);else{let e=S.scene.nets.find(r=>Number(r.id)===k.activeNetId);e?.boundsMm&&D.frame(Hl(Fl(Dr(e.boundsMm))))}}function gl(t){let e=G.getBoundingClientRect(),r=Math.max(1,e.width||G.clientWidth||1),s=Math.max(1,e.height||G.clientHeight||1),n=(t.clientX-e.left)/r*2-1,a=1-(t.clientY-e.top)/s*2;return{ndcX:n,ndcY:a,width:r,height:s}}function hg(t){if(!w?.placed?.length||!D||k.mode==="layer")return null;let{ndcX:e,ndcY:r,width:s,height:n}=gl(t),a=[];for(let i of w.placed)i.worldBounds&&!i.group&&a.push(i.worldBounds);return D.surfacePoint(e,r,s,n,!1,a)}function _i(){return w&&w.bounds||Mr()}function $m(){G.addEventListener("contextmenu",t=>t.preventDefault()),G.addEventListener("pointerdown",t=>{if(w){w.framed=!0;let r=t.button===0?hl(t):null;if(r&&w.routeMode&&w.move.allowed&&!t.shiftKey){pl(t,{harness:r.tube.harness,kind:"segment",id:r.tube.id,fromMm:r.pointMm}),G.setPointerCapture(t.pointerId);return}w.harnessClick=r}k.dragging=!0,k.lastX=t.clientX,k.lastY=t.clientY,k.pointerStartX=t.clientX,k.pointerStartY=t.clientY,k.dragMode=k.mode==="layer"||t.shiftKey||t.button!==0?"pan":"orbit";let e=hg(t);if(k.panDepth=null,k.dragMode==="orbit"&&D){let{ndcX:r,ndcY:s,width:n,height:a}=gl(t);e?D.beginOrbitPivotAt(e):D.beginOrbitPivot(r,s,n,a,k.mode==="layer",_i())}else D?.clearOrbitPivot?.(),k.panDepth=D?.depthOf(e)??null;G.setPointerCapture(t.pointerId)}),G.addEventListener("pointermove",t=>{if(w?.harnessDrag&&nm(t))return;if(!k.dragging){tE(t);return}let e=t.clientX-k.lastX,r=t.clientY-k.lastY;k.lastX=t.clientX,k.lastY=t.clientY,k.dragMode==="pan"?D.pan(e,r,G.clientHeight,k.mode==="layer",k.panDepth):D.orbit(e,r)}),G.addEventListener("pointerup",async t=>{if(w?.harnessDrag){im(t),G.hasPointerCapture?.(t.pointerId)&&G.releasePointerCapture(t.pointerId);return}if(k.dragging=!1,D?.clearOrbitPivot?.(),G.releasePointerCapture(t.pointerId),Math.hypot(t.clientX-k.pointerStartX,t.clientY-k.pointerStartY)>=3){w&&(w.harnessClick=null);return}let e=w?.harnessClick||null;if(w&&(w.harnessClick=null),e){sm({harness:e.tube.harness,kind:"segment",id:e.tube.id,pointMm:e.pointMm},t.shiftKey);return}let r=!!(w?.routeMode&&w.move.allowed&&w.routeOptions?.pathwaySketch),s=w?.routeMode&&w.move.allowed?w.routeOptions?.activeBundle:null;if(t.button===0&&(r||s)){let n=Qi(t.clientX,t.clientY,{allBodies:!0});if(n){let a=Ol(n,r?.8:s.radiusMm,s?.harness??null,s?.bundle??null);w.onHarness?.({type:"route-point",harness:r?"@pathways":s.harness,bundle:r?"@sketch":s.bundle,pointMm:a.pointMm,surfaceMm:a.surfaceMm,normal:a.normal,occurrence:a.occurrence,...a.snappedTrunk?{snappedTrunk:a.snappedTrunk}:{}});return}}k.clickSelect&&(t.button===0?await gg(t):t.button===2&&await sT(t))}),G.addEventListener("pointercancel",()=>{hs(),k.dragging=!1,D?.clearOrbitPivot?.(),w&&(w.harnessClick=null)}),G.addEventListener("dblclick",async t=>{k.clickSelect&&(w&&hl(t)||(await gg(t),k.selectedFeatureId||k.activeNetId?Wl():D?.frame(_i())))}),G.addEventListener("wheel",t=>{if(!D)return;w&&(w.framed=!0),t.preventDefault();let e=k.mode==="layer",r=t.deltaMode===1?16:t.deltaMode===2?Math.max(1,G.clientHeight):1,s=t.deltaX*r,n=t.deltaY*r,{ndcX:a,ndcY:i,width:o,height:c}=gl(t),l=_i(),d=l?(l[2]+l[5])*.5:0,u=hg(t);if(t.ctrlKey){D.dollyAt(n*3.5,a,i,o,c,e,d,u);return}if(t.shiftKey||Math.abs(s)>.5&&Math.abs(s)>Math.abs(n)*.35){let b=t.shiftKey&&Math.abs(s)<.5?-n:-s,g=t.shiftKey&&Math.abs(s)<.5?0:-n;D.pan(b,g,G.clientHeight,e,D.depthOf(u),!0)}else D.dollyAt(n,a,i,o,c,e,d,u)},{passive:!1}),window.addEventListener("keydown",t0),eT()}function eT(){let t=!1,e,r,s=0,n=0;xe.addEventListener("pointerdown",a=>{if(!a.target.closest(".selection-card-head")||a.target.closest(".selection-card-close"))return;t=!0,xe.classList.add("dragging");let o=xe.getBoundingClientRect();s=o.left,n=o.top,e=a.clientX,r=a.clientY,xe.setPointerCapture(a.pointerId),a.stopPropagation()}),xe.addEventListener("pointermove",a=>{if(!t)return;let i=a.clientX-e,o=a.clientY-r,c=k.workspace==="schematic"?tt:G,l=xe.offsetWidth||360,d=xe.offsetHeight||330,u=Math.max(16,c.clientWidth-l-24),b=Math.max(16,c.clientHeight-d-24),g=pe(s+i,16,u),p=pe(n+o,16,b);xe.style.left=`${g}px`,xe.style.top=`${p}px`,k.selectionAnchor={x:g-18,y:p-18},a.stopPropagation()}),xe.addEventListener("pointerup",a=>{t&&(t=!1,xe.classList.remove("dragging"),xe.releasePointerCapture(a.pointerId),a.stopPropagation())})}function tT(){Cr("[data-workspace]").forEach(t=>{t.addEventListener("click",()=>Ym(t.dataset.workspace))})}function Ym(t){if(t==="schematic"&&!U||t==="bom"&&!St)return;k.workspace=t,Gt.classList.remove("workspace-pcb","workspace-schematic","workspace-bom","workspace-stackup"),Gt.classList.add(`workspace-${t}`),(t==="schematic"&&(k.activeTab==="view"||k.activeTab==="inspect"||k.activeTab==="stats")||t==="bom"||t==="stackup")&&Gi("layers");let e=ue('.rail-tab[data-tab="layers"]');e&&(t==="schematic"?(e.textContent="Pages",e.title="Schematic pages"):t==="bom"?(e.textContent="Summary",e.title="BoM summary"):(e.textContent="Layers",e.title="Layers and compare"));let r=t==="schematic",s=t==="bom",n=t==="stackup";if(G.hidden=r||s||n,tt&&(tt.hidden=!r),Ri&&(Ri.hidden=!r||!ge),Bi&&(Bi.hidden=!r),Ni&&(Ni.hidden=!s),it&&(it.hidden=!n),ve.hidden=r||s||n,ll&&(ll.hidden=r||s||n),bn.hidden=r||s||n,vn&&(vn.hidden=!r),Cr("[data-workspace]").forEach(a=>{a.classList.toggle("active",a.dataset.workspace===t)}),Ki.textContent=s?"Semantic BoM active":r?ge?"SVG DOM + WebGPU schematic world active":"WebGPU schematic world active":n?"Layer Stackup active":"WebGPU semantic glTF active",r&&!X.fitted&&(U.resize(),U.frameWorld(),X.fitted=!0),!r&&!s&&!n&&(S.renderer?.resize(),k.mode==="layer"&&Dl()),n)try{lT()}catch(a){console.error("Failed to render stackup workspace",a),it&&(it.innerHTML=`
          <div class="selection-empty" style="padding:40px;text-align:center;">
            Stackup view failed to render. ${V(a?.message||String(a))}
          </div>
        `)}Ul(),gt()}function rT(){tt.addEventListener("pointerdown",t=>{ge?.worldActive||ge?.active||(k.schematicDragging=!0,k.schematicLastX=t.clientX,k.schematicLastY=t.clientY,k.schematicStartX=t.clientX,k.schematicStartY=t.clientY,tt.setPointerCapture(t.pointerId))}),tt.addEventListener("pointermove",t=>{if(ge?.worldActive||ge?.active||!k.schematicDragging||!U)return;let e=t.clientX-k.schematicLastX,r=t.clientY-k.schematicLastY;k.schematicLastX=t.clientX,k.schematicLastY=t.clientY,U.pan(e,r)}),tt.addEventListener("pointerup",async t=>{if(!(ge?.worldActive||ge?.active)&&(k.schematicDragging=!1,tt.releasePointerCapture(t.pointerId),Math.hypot(t.clientX-k.schematicStartX,t.clientY-k.schematicStartY)<3)){let e=await U.pickFeature(t.clientX,t.clientY);e?KE(e):In()}}),tt.addEventListener("dblclick",t=>{if(ge?.worldActive||ge?.active)return;let e=U.hitPage(t.clientX,t.clientY);e&&Kt(e.id,!0)}),tt.addEventListener("wheel",t=>{ge?.worldActive||ge?.active||(t.preventDefault(),U.zoom(t.deltaY,t.clientX,t.clientY))},{passive:!1})}function pg(t,e=11,r=32){let s=yr(t,lt),n=yr([t[0]+1e-4,t[1],t[2]],lt),a=yr([t[0],t[1]+1e-4,t[2]],lt);if(!s||!n||!a)return null;let i=Math.max(Math.hypot(n.x-s.x,n.y-s.y),Math.hypot(a.x-s.x,a.y-s.y))/1e-4;if(!(i>0))return null;let o=e/i,c=[];for(let l=0;l<r;l++){let d=2*Math.PI*l/r,u=yr([t[0]+o*Math.cos(d),t[1]+o*Math.sin(d),t[2]],lt);if(!u)return null;c.push(u)}return{centre:s,ring:c}}function ol(t,e){if(!Ie||!G)return null;let r=G.getBoundingClientRect(),s=(t-r.left)/r.width*2-1,n=1-(e-r.top)/r.height*2;return oh(Ie.matrix,s,n)}var bg=0;async function gg(t){if(!Ie)return;let e=++bg,r=G.getBoundingClientRect();k.selectionAnchor={x:t.clientX-r.left,y:t.clientY-r.top};let s=await Jm(t);if(e===bg){if(w){M2(s);return}(s.kind==="feature"||s.kind==="board")&&(k.selectedOccurrence=s.occurrenceIndex),s.featureId?Lr(s.featureId,!0):rt()}}async function sT(t){if(!Ie||!Pi)return;let e=await Jm(t),r=w?w.placements.get(e.occurrenceKey)?.board:S;if(!r)return;let s=r.scene.features.get(e.featureId),n=ls(s),a=n?kl(n,r):null;Pi({clientX:t.clientX,clientY:t.clientY,reference:n||void 0,value:String(a?.value||s?.value||"")||void 0})}function Jm(t){let e=G.getBoundingClientRect();return Qm((t.clientX-e.left)*G.width/e.width,(t.clientY-e.top)*G.height/e.height)}async function Qm(t,e){if(w){let s=await w2(t,e);if(s?.kind!=="analytic"||!s.renderer)return s;let n=Je().find(i=>i.renderer===s.renderer);if(!n?.analytic)return s;let a=await hi(n.analytic,s.operationIndex)||await qc(n.analytic,s.operationIndex,n.scene);return{...s,featureId:a||null}}let r=await nT(t,e);if(r?.kind==="analytic"&&S.analytic){let s=await hi(S.analytic,r.operationIndex)||await qc(S.analytic,r.operationIndex,S.scene);return{...r,featureId:s||null}}return r}function nT(t,e){return S.renderer.pick(Ie,t,e,{activeNetId:k.activeNetId,selectedFeatureId:k.selectedFeatureId,layerOffsets:mn(),visibleLayers:k.mode==="3d"?S.visible3dLayers:S.compareLayers,showBoard:k.showBoard,showComponents:k.showComponents,componentOpacity:pe(1-k.separation/.1,0,1),boardOpacity:1-k.separation*.72,isolateNet:k.isolateNet,compareMode:k.mode==="layer",compareOffsets:wr,visibleTileIds:k.mode==="3d"?S.visibleTileIds:null})}async function Zm(t,e){if(!Ie||!(w||S.renderer))return null;let r=G.getBoundingClientRect(),s=await Qm((t-r.left)*G.width/r.width,(e-r.top)*G.height/r.height),n=w?w.placements.get(s.occurrenceKey)?.board:S,a=s.featureId&&n?um(n.scene.features.get(s.featureId),n):null;return{...s,renderer:void 0,selection:a}}function e0(t,e,r){let s=t.scene.componentFeatures.get(String(e)),n=s?t.scene.features.get(Number(s.featureId))?.bounds:null;if(!n)return null;let a=n[2]+n[5]>=0;return r([(n[0]+n[3])/2,(n[1]+n[4])/2,a?n[5]:n[2]])}function yr(t,e){if(!Ie)return null;let r=Vr(Ie.matrix,jo(e,t),Ie.viewport);if(!r)return null;let s=G.getBoundingClientRect();return{x:s.left+r.x*s.width/G.width,y:s.top+r.y*s.height/G.height}}function Qi(t,e,r={}){if(!w||!G)return null;let s=G.getBoundingClientRect(),n=(t-s.left)/s.width*2-1,a=1-(e-s.top)/s.height*2,i=ih(D,n,a,s.width/Math.max(s.height,1)),o=!!r?.allBodies,c=w.placed.filter(u=>u.primitives&&(o||u.occurrence.pickSurface)).map(u=>({key:u.occurrence.path,matrix:u.matrix,primitives:u.primitives})),l=o?w.placed.filter(u=>!u.primitives&&!u.group&&u.matrix&&(u.board?.scene?.runtimeBounds||u.standIn)).map(u=>({key:u.occurrence.path,matrix:u.matrix,bounds:u.board?.scene?.runtimeBounds??[0,0,0,1,1,1]})):[],d=o?ch(c,l,i):dc(c,i);return d?{occurrence:d.key,pointMm:d.point.map(u=>u/Il),normal:d.normal,toCamera:i.direction.map(u=>-u)}:null}function t0(t){if(!us())return;if(Rd(t)){t.key==="Escape"&&t.target instanceof HTMLInputElement&&t.target.blur();return}if(Bd(t))return;let e=t.key.toLowerCase();if(k.workspace==="schematic"){if(e==="/")t.preventDefault(),Gi("search"),Ke.querySelector("#entity-search")?.focus();else if(e==="escape")X.activeNetUid?(X.activeNetUid="",k.activeNetId=0,U.activeNetUid="",ge?.setHighlightedNet(""),gt()):In();else if(e==="~"||t.key==="~"){t.preventDefault();let r=k.selectedSchematicFeature?.netUid;r&&(X.activeNetUid===r?(X.activeNetUid="",k.activeNetId=0,U.activeNetUid="",ge?.setHighlightedNet("")):Pm(r,k.selectedSchematicFeature))}else if(e==="home")U?.frameWorld();else if(e==="[")Ai("previous");else if(e==="]")Ai("next");else if(e==="n"){t.preventDefault();let r=U?.cycleNetIntrasheetLink(t.shiftKey?-1:1);r?.pageId&&(k.selectedPageId=r.pageId,U.selectedPageId=r.pageId,s0())}else if(t.altKey&&e==="arrowup")Ai("parent");else if(t.key.startsWith("Arrow")){t.preventDefault();let r=t.key==="ArrowRight"?32:t.key==="ArrowLeft"?-32:0,s=t.key==="ArrowDown"?32:t.key==="ArrowUp"?-32:0;U?.pan(r,s)}return}if(w&&J2(t,e)){t.preventDefault();return}if(e==="/")t.preventDefault(),Gi("search"),Ke.querySelector("#entity-search").focus();else if(e==="escape")Xm();else if(e==="i"&&k.workspace==="pcb"&&ps())t.preventDefault(),bs(!k.isolateNet);else if(e==="home")D.frame(_i());else if(e==="`")wm(!k.showStats);else if(e==="5"&&k.mode==="3d")iT();else if(["x","y","z"].includes(e))D.setAxis(e,t.shiftKey);else if(e==="f")D.flip();else if(e==="r")D.rotateZ(t.shiftKey?-1:1);else if(e===" "){t.preventDefault();let r=S.scene.features.get(k.selectedFeatureId);r?.bounds&&D.setFocus([(r.bounds[0]+r.bounds[3])/2,(r.bounds[1]+r.bounds[4])/2,(r.bounds[2]+r.bounds[5])/2])}else if(t.key.startsWith("Arrow")){t.preventDefault();let r=t.key==="ArrowRight"?32:t.key==="ArrowLeft"?-32:0,s=t.key==="ArrowDown"?32:t.key==="ArrowUp"?-32:0;D.pan(r,s,G.clientHeight,k.mode==="layer")}}function Gi(t){k.activeTab=t,Gt.classList.remove("panel-collapsed"),Cr(".rail-tab").forEach(e=>{e.classList.toggle("active",e.dataset.tab===t)}),Cr(".tab-panel").forEach(e=>{e.classList.toggle("active",e.dataset.panel===t)})}var ml=NaN,yl=NaN,vl="",ut=null,vr=!1,as=!1,pn=96,aT={"x:1":"Right (+X)","x:-1":"Left (-X)","y:1":"Back (+Y)","y:-1":"Front (-Y)","z:1":"Top (+Z)","z:-1":"Bottom (-Z)"};function iT(){!D||k.mode==="layer"||D.setOrthographic(!D.orthographic)}function rs(){if(!ve||!D)return;let t=Math.min(window.devicePixelRatio||1,2),e=Math.round(pn*t),r=ut?`${ut.axis}:${ut.sign}`:"",s=`${t}|${r}|${vr?1:0}|${as?1:0}`;if(D.azimuth===ml&&D.polar===yl&&ve.width===e&&ve.height===e&&s===vl)return;(ve.width!==e||ve.height!==e)&&(ve.width=e,ve.height=e),ml=D.azimuth,yl=D.polar,vl=s;let n=ve.getContext("2d");n.setTransform(t,0,0,t,0,0),n.clearRect(0,0,pn,pn);let a=pn/2,i=pn/2,o=31;n.beginPath(),n.arc(a,i,44,0,Math.PI*2),n.fillStyle=as?"rgba(15, 23, 42, 0.42)":vr?"rgba(15, 23, 42, 0.28)":"rgba(15, 23, 42, 0.14)",n.fill(),n.lineWidth=1,n.strokeStyle=as||vr?"rgba(226, 232, 240, 0.34)":"rgba(148, 163, 184, 0.22)",n.stroke();let c=D.basis(),l=[{axis:"x",label:"X",color:"#ef4444",vector:[1,0,0]},{axis:"y",label:"Y",color:"#22c55e",vector:[0,1,0]},{axis:"z",label:"Z",color:"#3b82f6",vector:[0,0,1]}],d=[];for(let p of l)for(let f of[-1,1]){let m=p.vector.map(x=>x*f),h=cl(m,c.right),y=-cl(m,c.up),v=cl(m,c.back);d.push({...p,sign:f,depth:v,point:[a+h*o,i+y*o]})}let u=d.sort((p,f)=>p.depth-f.depth),b=!1,g=()=>{b||(b=!0,n.beginPath(),n.arc(a,i,2.5,0,Math.PI*2),n.fillStyle="rgba(226, 232, 240, 0.72)",n.fill())};Ci=[];for(let p of u){p.depth>=0&&g();let f=p.sign===1,m=!!(ut&&ut.axis===p.axis&&ut.sign===p.sign),h=pe((p.depth+1)*.5,0,1),y=(f?10.5:8.2)+(m?1.4:0),v=p.point[0]-a,x=p.point[1]-i,M=Math.hypot(v,x);if(M>y*.5&&(f||m||p.depth>.1)){let T=Math.max(0,M-y+1),A=a+v/M*T,_=i+x/M*T;n.save(),n.beginPath(),n.moveTo(a,i),n.lineTo(A,_),n.lineCap="round",n.strokeStyle=p.color,n.lineWidth=f?m?2.8:2.3:1.4,n.globalAlpha=f?.55+h*.45:m?.75:.32*h,n.stroke(),n.restore()}n.save(),n.beginPath(),n.arc(p.point[0],p.point[1],y,0,Math.PI*2),f?(n.globalAlpha=.62+h*.38,n.fillStyle=p.color,n.fill(),n.lineWidth=m?2:1.25,n.strokeStyle=m?"#ffffff":"rgba(15, 23, 42, 0.42)",n.stroke()):(n.globalAlpha=m?.95:.48+h*.42,n.fillStyle=m?p.color:"rgba(15, 23, 42, 0.72)",n.fill(),n.lineWidth=m?2:1.75,n.strokeStyle=m?"#ffffff":p.color,n.stroke()),n.restore();let E=!f&&(m||p.depth>.35);(f||E)&&(n.save(),n.fillStyle="#ffffff",n.font=f?"700 11px Inter, system-ui, -apple-system, sans-serif":"700 9px Inter, system-ui, -apple-system, sans-serif",n.textAlign="center",n.textBaseline="middle",n.globalAlpha=f?.72+h*.28:m?1:.9,n.fillText(f?p.label:`-${p.label}`,p.point[0],p.point[1]+.5),n.restore()),Ci.push({...p,radius:y+4})}g()}function mg(t){let e=ve.getBoundingClientRect(),r=t.clientX-e.left,s=t.clientY-e.top,n=null;for(let a of Ci){let i=Math.hypot(r-a.point[0],s-a.point[1]);i>a.radius||(!n||a.depth>n.item.depth+.05||Math.abs(a.depth-n.item.depth)<=.05&&i<n.dist)&&(n={item:a,dist:i})}return n?.item||null}function r0(){if(!ve||ve.dataset.bound==="true")return;ve.dataset.bound="true";let t=!1,e=!1,r=0,s=0,n=0,a=0;ve.addEventListener("pointerenter",()=>{vr=!0,rs()}),ve.addEventListener("pointerleave",()=>{t||(vr=!1,ut=null,ve.classList.remove("axis-hover"),ve.title="Click an axis to align \xB7 drag to orbit",rs())}),ve.addEventListener("pointerdown",o=>{o.button!==0||!D||(o.stopPropagation(),t=!0,e=!1,r=n=o.clientX,s=a=o.clientY,vr=!0,ve.setPointerCapture?.(o.pointerId))}),ve.addEventListener("pointermove",o=>{if(t&&D){let d=o.clientX-n,u=o.clientY-a;n=o.clientX,a=o.clientY,!e&&Math.hypot(o.clientX-r,o.clientY-s)>=3&&(e=!0,as=!0,ut=null,ve.classList.remove("axis-hover"),ve.classList.add("dragging"),D.clearOrbitPivot(),k.dragging=!0),e&&(w&&(w.framed=!0),k.mode==="layer"?D.pan(d,u,G.clientHeight,!0):D.orbit(d,u));return}let c=mg(o);(c?.axis!==ut?.axis||c?.sign!==ut?.sign)&&(ut=c?{axis:c.axis,sign:c.sign}:null,ve.classList.toggle("axis-hover",!!c),ve.title=c?`${aT[`${c.axis}:${c.sign}`]} \xB7 click to align, drag to orbit`:"Click an axis to align \xB7 drag to orbit",rs())});let i=(o,c=!1)=>{if(!t)return;t=!1;let l=e;e=!1,as=!1,k.dragging=!1,ve.classList.remove("dragging"),ve.hasPointerCapture?.(o.pointerId)&&ve.releasePointerCapture(o.pointerId);let d=ve.getBoundingClientRect(),u=!c&&o.clientX>=d.left&&o.clientX<=d.right&&o.clientY>=d.top&&o.clientY<=d.bottom;if(vr=u,u||(ut=null,ve.classList.remove("axis-hover")),!c&&!l&&D){let b=mg(o);if(b){w&&(w.framed=!0);let g=b.sign<0,p=D.isAlignedWith(b.axis,g);D.setAxis(b.axis,p?!g:g)}}rs()};ve.addEventListener("pointerup",o=>i(o,!1)),ve.addEventListener("pointercancel",o=>i(o,!0))}function oT(){if(k.mode!=="layer"||!Ie){bn.firstChild&&(bn.textContent="");return}let t=Mr(),e=mm();bn.innerHTML=S.scene.copperLayers.filter(r=>e.has(Number(r.id))).map(r=>{let s=wr.get(Number(r.id))||[0,0,0],n=cT([t[0]+s[0],t[4]+s[1],0],Ie.matrix,G.clientWidth,G.clientHeight);return!n||n[0]<-100||n[0]>G.clientWidth+100||n[1]<-100||n[1]>G.clientHeight+100?"":`<span style="left:${n[0]}px;top:${n[1]}px">${V(r.name)}</span>`}).join("")}function s0(){if(k.workspace!=="schematic"||!U){vn.innerHTML="";return}vn.innerHTML=X.visiblePages.filter(t=>U.pagePixelWidth(t)>120).map(t=>{let[e,r]=U.worldToScreen(t.worldX+8*U.scale,t.worldY-6*U.scale),s=t.id===k.selectedPageId,a=X.activeNetUid&&t.netUids.includes(X.activeNetUid)?"#18ef52":s?"#3b82f6":"#4b8de8";return`<div class="schematic-page-label" style="left:${e}px;top:${r}px;border-left-color:${a}">
        <strong>${V(t.name)}</strong>
        <small>Page ${t.sheetNumber} &middot; ${t.featureCount.toLocaleString()} features</small>
      </div>`}).join("")}function cT(t,e,r,s){let n=t[0],a=t[1],i=t[2],o=e[0]*n+e[4]*a+e[8]*i+e[12],c=e[1]*n+e[5]*a+e[9]*i+e[13],l=e[3]*n+e[7]*a+e[11]*i+e[15];return Math.abs(l)<1e-8?null:[(o/l*.5+.5)*r,(.5-c/l*.5)*s]}function cl(t,e){return t[0]*e[0]+t[1]*e[1]+t[2]*e[2]}function xl(t,e){k.frameSamples.push({intervalMs:t,cpuMs:e}),k.frameSamples.length>180&&k.frameSamples.shift()}function yg(t,e){if(!t.length)return 0;let r=[...t].sort((s,n)=>s-n);return r[Math.min(r.length-1,Math.floor((r.length-1)*e))]}function wl(t){if(!Ei||(k.frames+=1,t-k.fpsAt<=500))return;k.fps=k.frames*1e3/(t-k.fpsAt);let e=k.frameSamples;if(k.frameIntervalMs=e.length?e.reduce((a,i)=>a+i.intervalMs,0)/e.length:0,k.frameCpuMs=e.length?e.reduce((a,i)=>a+i.cpuMs,0)/e.length:0,k.frameIntervalP95Ms=yg(e.map(a=>a.intervalMs),.95),k.frameCpuP95Ms=yg(e.map(a=>a.cpuMs),.95),k.frames=0,k.fpsAt=t,Mm(),k.workspace==="bom"){let a=St?.payload?.counts||{},i=[["Renderer","BoM DOM table"],["Schema",St?.payload?.schema||"-"],["Grouped rows",a.rows||0],["Components",a.components||0],["DNP components",a.dnpComponents||0],["Extra columns",St?.payload?.extraColumns?.length||0],["Frame interval",`${k.frameIntervalMs.toFixed(2)} ms avg / ${k.frameIntervalP95Ms.toFixed(2)} p95`],["CPU frame",`${k.frameCpuMs.toFixed(2)} ms avg / ${k.frameCpuP95Ms.toFixed(2)} p95`],["FPS",k.fps.toFixed(1)]];Ei.innerHTML=i.map(([o,c])=>`<dt>${o}</dt><dd>${c}</dd>`).join("");return}let r=k.workspace==="schematic"&&U?U.stats():null,s=k.workspace==="schematic"&&ge?ge.stats():null,n=k.workspace==="schematic"&&U?ge?.active?[["Renderer","SVG DOM schematic detail"],["Pages",X.pages.length],["Mounted pages",s.mountedPages],["Active page",s.activePage],["DOM nodes",s.domNodes.toLocaleString()],["Indexed features",s.indexedFeatures.toLocaleString()],["Indexed nets",s.indexedNets.toLocaleString()],["SVG cache",`${s.cachedSvgPages} pages / ${(s.cachedSvgBytes/1048576).toFixed(1)} MB`],["Selection",`${s.selectionMs.toFixed(1)} ms`],["Active net",S.scene.nets.find(a=>a.uid===X.activeNetUid)?.name||"-"],["Tracking links",`${r.netFlowSegments} total / ${r.netFlowIntrasheetSegments} local`],["Tracking verts",r.netFlowVertices.toLocaleString()],["Mount",`${s.mountMs.toFixed(1)} ms`],["Highlight",`${s.highlightMs.toFixed(1)} ms`],["Fallback",s.fallbackReason||"-"],["Frame interval",`${k.frameIntervalMs.toFixed(2)} ms avg / ${k.frameIntervalP95Ms.toFixed(2)} p95`],["CPU frame",`${k.frameCpuMs.toFixed(2)} ms avg / ${k.frameCpuP95Ms.toFixed(2)} p95`],["FPS",k.fps.toFixed(1)]]:[["Renderer",ge?"SVG DOM + WebGPU world":"WebGPU schematic world"],["Pages",X.pages.length],["Visible pages",X.visiblePages.length],["DOM pages",s?s.mountedPages:0],["DOM nodes",s?s.domNodes.toLocaleString():"0"],["Indexed SVG features",s?s.indexedFeatures.toLocaleString():"0"],["SVG cache",s?`${s.cachedSvgPages} pages / ${(s.cachedSvgBytes/1048576).toFixed(1)} MB`:"0 pages"],["JS heap",s?.heapMb?`${s.heapMb.toFixed(1)} MB`:"-"],["Hierarchy links",X.manifest.edges?.length||0],["Selected page",X.byId.get(k.selectedPageId)?.name||"-"],["Active net",S.scene.nets.find(a=>a.uid===X.activeNetUid)?.name||"-"],["Tracking links",`${r.netFlowSegments} total / ${r.netFlowIntrasheetSegments} local`],["Downloaded",`${(U.downloadedBytes/1048576).toFixed(1)} MB`],["Resident vectors",`${(r.residentVectorBytes/1048576).toFixed(1)} MB`],["Vector pages",`${r.vectorChunks} loaded / ${r.vectorLoads} loading`],["Vector draw",`${r.vectorVertices.toLocaleString()} verts / ${r.vectorDrawChunks} chunks`],["Native detail",`${r.nativeDetailPages} pages @ ${r.nativePxPerMm} / ${r.nativeThresholdPxPerMm} px/mm`],["Vector failures",r.failedVectorChunks],["Truncated",r.truncatedVectors],["Frame interval",`${k.frameIntervalMs.toFixed(2)} ms avg / ${k.frameIntervalP95Ms.toFixed(2)} p95`],["CPU frame",`${k.frameCpuMs.toFixed(2)} ms avg / ${k.frameCpuP95Ms.toFixed(2)} p95`],["FPS",k.fps.toFixed(1)]]:[["Renderer","WebGPU semantic glTF"],["Mode",k.mode==="3d"?"3D":"Layer Compare"],["Visible layers",k.mode==="3d"?S.visible3dLayers.size:S.compareLayers.size],["Resident tiles",S.scene.loaded.size],["Loading tiles",S.scene.loading.size],["Failed tiles",S.scene.failed.size],["Triangles",Math.round(S.triangles).toLocaleString()],["Downloaded",`${(S.loadedBytes/1048576).toFixed(1)} MB`],["Resident GLB",`${(S.residentTileBytes/1048576).toFixed(1)} MB`],["Resident GPU",`${(S.residentTileGpuBytes/1048576).toFixed(1)} MB`],["Tile loads",S.tileLoads.toLocaleString()],["Tile evictions",S.tileEvictions.toLocaleString()],["Tile scheduler",`${S.tileSchedulerMs.toFixed(2)} ms`],["Active net",S.scene.nets.find(a=>Number(a.id)===k.activeNetId)?.name||"-"],["Frame interval",`${k.frameIntervalMs.toFixed(2)} ms avg / ${k.frameIntervalP95Ms.toFixed(2)} p95`],["CPU frame",`${k.frameCpuMs.toFixed(2)} ms avg / ${k.frameCpuP95Ms.toFixed(2)} p95`],["FPS",k.fps.toFixed(1)]];Ei.innerHTML=n.map(([a,i])=>`<dt>${a}</dt><dd>${i}</dd>`).join("")}function Zi(t){return`rgb(${t.slice(0,3).map(e=>Math.round(e*255)).join(" ")})`}function lT(){if(!it)return;let t=S.scene.layers||[];if(!t.length){it.innerHTML='<div class="selection-empty" style="padding:40px;text-align:center;">No stackup information available for this board.</div>';return}let e=t.filter(C=>["copper","dielectric","paste","silkscreen","soldermask"].includes(C.role)),r=S.topology.board?.stackup||{},s=C=>{if(C==null||C==="")return"None";let L=String(C);return V(L.includes(".")?L.split(".").pop():L)},n=(C,L=4)=>{let j=Number(C);return Number.isFinite(j)&&j>0?j.toFixed(L):"-"},a=(C,L=3)=>{let j=Number(C);return Number.isFinite(j)?j.toFixed(L):"-"},i=C=>{if(C==null||C==="")return"No";if(typeof C=="boolean")return C?"Yes":"No";let L=String(C).trim().toLowerCase(),j=L.includes(".")?L.split(".").pop():L;return["0","false","no","n","off","none"].includes(j)?"No":(["1","true","yes","y","on"].includes(j),"Yes")},o=C=>({copper:"Copper",dielectric:"Dielectric",paste:"Paste",silkscreen:"Silkscreen",soldermask:"Solder mask"})[C]||String(C||"Layer"),c=C=>C.role!=="dielectric"?"":C.type==="core"?"Core":C.type==="prepreg"||(C.material||"").toLowerCase().includes("prepreg")?"Prepreg":"Core",l=(C,L=4)=>{let j=Number(C.thickness_mm);return Number.isFinite(j)&&j>0?`${j.toFixed(L)} mm`:"Not specified"},d=C=>{let L=o(C.role),j=String(C.material||"").trim(),q=j&&j.toLowerCase()!==String(C.role||"").toLowerCase();if(C.role==="dielectric"){let fe=[q?j:"",n(C.epsilon_r,3)!=="-"?`\u03B5r ${n(C.epsilon_r,3)}`:"",n(C.loss_tangent,4)!=="-"?`tan \u03B4 ${n(C.loss_tangent,4)}`:""].filter(Boolean).join(" \xB7 ");return{primary:`${C.name} \xB7 ${c(C)}`,secondary:fe}}return{primary:[C.name,L,q?j:""].filter(Boolean).join(" \xB7 "),secondary:""}},u=0,b=0,g=0,p=0;e.forEach(C=>{p+=C.thickness_mm||0,C.role==="copper"?C.name.toLowerCase().includes("gnd")||C.name.toLowerCase().includes("pwr")||C.name.toLowerCase().includes("plane")?b++:u++:C.role==="dielectric"&&g++});let f=S.scene.copperLayers||[],m=0,h=0,y=0,v=[...(S.scene.manifest?.barrels||[]).filter(C=>C.kind==="via"),...[...S.scene.features.values()].filter(C=>C.kind==="via")],x=_h(f,v);m=x.counts.thru,h=x.counts.blind,y=x.counts.buried;let M=x.spans,E=30,T=E,A=[],_=new Map(e.map((C,L)=>[C,L])),I=dT(e),R=(C,L)=>{let j=I.get(C.name);if(j!==void 0)return j;let q=Number(C.stack_index);return Number.isFinite(q)?q:L+1e5},N=[...e].sort((C,L)=>{let j=R(C,_.get(C)||0),q=R(L,_.get(L)||0);return j!==q?j-q:(L.z_mm||0)-(C.z_mm||0)});N.forEach(C=>{let L=12;C.role==="dielectric"?L=Math.max(160,Math.min(360,(C.thickness_mm||.1)*140)):C.role==="copper"?L=22:C.role==="soldermask"&&(L=14),A.push({...C,svgY:T,svgHeight:L}),T+=L});let B=800,O=130,P=240,F=O+P+16,K=F+84,$="";A.forEach(C=>{let L=C.color||"#7f7f7f";C.role==="copper"?L=C.color||"#f97316":C.role==="dielectric"?L="#a98d5c":C.role==="paste"?L="#cbd5e1":C.role==="soldermask"?L="#1b4332":C.role==="silkscreen"&&(L="#e2e8f0");let j=f.findIndex(d0=>d0.name===C.name),q=d(C),fe=C.svgY+C.svgHeight/2,me=!!q.secondary&&C.svgHeight>=38,Ce=me?fe-5:fe+3,jr=V(C.id),Pt=V(C.name),H=Number.isFinite(Number(C.thickness_mm))&&Number(C.thickness_mm)>0,we=V(H?l(C):"\u2014"),mt=V([q.primary,q.secondary,`Thickness ${l(C)}`].filter(Boolean).join("; "));$+=`
      <g class="stackup-svg-layer" data-layer-id="${jr}" data-layer-name="${Pt}">
        <title>${mt}</title>
        <rect x="${O}" y="${C.svgY}" width="${P}" height="${C.svgHeight}" fill="${L}" opacity="0.85" rx="1"/>
        <text x="${O-8}" y="${C.svgY+C.svgHeight/2+3}" fill="var(--muted)" font-size="9px" text-anchor="end" font-weight="700">
          ${C.role==="copper"?j+1:""}
        </text>
        <path class="stackup-layer-dimension" d="M ${F+6} ${C.svgY+1} H ${F} V ${C.svgY+C.svgHeight-1} H ${F+6}" />
        <text class="stackup-layer-thickness" x="${F+10}" y="${fe+3}" fill="var(--muted)" font-size="8.5px" font-weight="650">
          ${we}
        </text>
        <text class="stackup-layer-name" x="${K}" y="${Ce}" fill="var(--foreground)" font-size="9px" font-weight="650">
          ${V(q.primary)}
        </text>
        ${me?`<text class="stackup-layer-metadata" x="${K}" y="${fe+10}" fill="var(--muted)" font-size="8px">${V(q.secondary)}</text>`:""}
      </g>
    `});let W="",J=A.filter(C=>C.role==="copper");M.forEach((C,L)=>{let j=A.find(H=>H.name===C.startName),q=A.find(H=>H.name===C.endName);if(!j||!q)return;let fe=j.svgY,me=q.svgY+q.svgHeight,Ce=O+(L+1)*P/(M.length+1),jr=C.type==="thru"?"Thru":C.type==="blind"?"Blind":"Buried",Pt=`var(--stackup-via-${C.type})`;W+=`
      <g class="stackup-svg-via" data-via-type="${C.type}">
        <title>${jr}: ${C.startName} \u2192 ${C.endName}</title>
        ${J.map(H=>H.svgY>=j.svgY&&H.svgY<=q.svgY?`<rect x="${Ce-5}" y="${H.svgY}" width="10" height="${H.svgHeight}" fill="${Pt}" rx="0.5" />`:"").join("")}
        <rect x="${Ce-2}" y="${fe}" width="4" height="${me-fe}" fill="${Pt}" opacity="0.95" />
        <rect x="${Ce-.75}" y="${fe-1}" width="1.5" height="${me-fe+2}" fill="var(--panel)" opacity="0.9" />
      </g>
    `});let re=`
    <svg class="stackup-visual-svg" viewBox="0 0 ${B} ${T+10}" width="${B}" height="${T+10}">
      <g class="stackup-svg-column-headings" aria-hidden="true">
        <text x="${F+10}" y="15">Thickness</text>
        <text x="${K}" y="15">Layer / material properties</text>
      </g>
      <g class="stackup-total-dimension" aria-label="Total board thickness ${p.toFixed(4)} millimetres">
        <path d="M 76 ${E} H 68 V ${T} H 76" />
        <text x="68" y="15">Total ${p.toFixed(4)} mm</text>
      </g>
      ${$}
      ${W}
    </svg>
    <div class="stackup-via-legend" aria-label="Via span legend">
      <span><i data-via-type="thru"></i>Thru</span>
      <span><i data-via-type="blind"></i>Blind</span>
      <span><i data-via-type="buried"></i>Buried</span>
    </div>
  `,ee="";N.forEach(C=>{let L="silk";C.role==="copper"?L="copper":C.role==="dielectric"?L="dielectric":C.role==="paste"?L="paste":C.role==="soldermask"&&(L="mask");let j=c(C),q=V(C.id),fe=V(C.name),me=d(C);ee+=`
      <tr data-layer-id="${q}" data-layer-name="${fe}" tabindex="0" aria-label="${V(`${me.primary}; thickness ${l(C)}`)}">
        <td><strong>${fe}</strong></td>
        <td><span class="stackup-badge ${L}">${C.role}</span></td>
        <td>${j||"-"}</td>
        <td>${V(C.material||"-")}</td>
        <td>${C.role==="dielectric"?n(C.epsilon_r,3):"-"}</td>
        <td>${C.role==="dielectric"?n(C.loss_tangent,4):"-"}</td>
        <td>${C.thickness_mm?C.thickness_mm.toFixed(4)+" mm":"-"}</td>
      </tr>
    `});let ne="",de=S.topology.board?.net_classes||[],oe=C=>{let L=a(C);return L==="-"?L:`${L} mm`};de.length?de.forEach(C=>{ne+=`
        <tr>
          <td><strong>${C.name}</strong></td>
          <td>${oe(C.track_width)}</td>
          <td>${oe(C.clearance)}</td>
          <td>${oe(C.diff_pair_width)}</td>
          <td>${oe(C.diff_pair_gap)}</td>
          <td>${Number.isFinite(Number(C.via_diameter))?`${a(C.via_drill)}/${a(C.via_diameter)} mm`:"-"}</td>
        </tr>
      `}):ne=`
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
          <span>${p.toFixed(4)} mm</span>
        </div>
        <div class="stackup-summary-card">
          <label>Copper Layers</label>
          <span>${f.length} (${u} Sig / ${b} Plane)</span>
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
          <span>${s(r.copper_finish)}</span>
        </div>
        <div class="stackup-summary-card">
          <label>Edge Connector</label>
          <span>${i(r.edge_connector)}</span>
        </div>
        <div class="stackup-summary-card">
          <label>Castellated Holes</label>
          <span>${i(r.castellated_pads)}</span>
        </div>
        <div class="stackup-summary-card">
          <label>Edge Plating</label>
          <span>${i(r.edge_plating)}</span>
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
                ${ne}
              </tbody>
            </table>
          </div>
        </div>
      </div>
      </aside>
    </div>
  `;let he=(C,L)=>{it.querySelectorAll(".stackup-svg-layer").forEach(j=>{let q=j.dataset.layerId===C;j.classList.toggle("active",q&&L)}),it.querySelectorAll(".stackup-table tbody tr[data-layer-id]").forEach(j=>{let q=j.dataset.layerId===C;j.classList.toggle("active",q&&L)})},Pe=C=>{let L=it.querySelector(".stackup-diagram-card"),j=it.querySelector(`.stackup-svg-layer[data-layer-id="${CSS.escape(C)}"]`);if(!L||!j||L.scrollHeight<=L.clientHeight)return;let q=L.getBoundingClientRect(),fe=j.getBoundingClientRect(),me=L.scrollTop+fe.top-q.top-(L.clientHeight-fe.height)/2,Ce=window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches;L.scrollTo({top:Math.max(0,me),behavior:Ce?"auto":"smooth"})},Be=(C,{revealDiagram:L=!1}={})=>{C.forEach(j=>{let q=()=>{let me=j.dataset.layerId;he(me,!0),L&&Pe(me)},fe=()=>he(null,!1);j.addEventListener("mouseenter",q),j.addEventListener("mouseleave",fe),L&&(j.addEventListener("focus",q),j.addEventListener("blur",fe))})};Be(it.querySelectorAll(".stackup-svg-layer")),Be(it.querySelectorAll(".stackup-table tbody tr[data-layer-id]"),{revealDiagram:!0})}function dT(t){let e=t.filter(n=>n.role==="dielectric");if(!(e.length===1&&e[0]?.name==="Board"))return new Map;let s=new Map;return["F.SilkS","F.Paste","F.Mask","F.Cu","Board","B.Cu","B.Mask","B.Paste","B.SilkS"].forEach((n,a)=>s.set(n,a)),s}function n0({observed:t,intersecting:e,active:r}){return t?!!e:!!r}function a0({shown:t,mounted:e,isCurrent:r}){return!!t&&!!e&&typeof r=="function"&&!r()}function i0(){let t=null;return{begin(){return t?.abort(),t=new AbortController,t},owns(e){return e!==null&&e===t&&!e.signal.aborted},cancel(){t?.abort(),t=null}}}async function o0(t,e,{owner:r,bundleUrl:s,loadBundle:n,now:a=()=>performance.now()}){let i=a(),o={},{signal:c}=e,l=()=>r.owns(e)&&t.isConnected;try{t.renderLoading();let d=a(),{bundle:u,topology:b,semanticGeometry:g,assetCache:p}=await n(s,o,c);if(o.bundle_group_total_ms=a()-d,!l())return;t.renderShell();let f=a(),m=await t.mountViewer({topology:b,semanticGeometry:g,readiness:u.readiness,assetCache:p,signal:c});if(!l()){m?.dispose?.();return}t.publishController(m),o.mount_and_first_frame_ms=a()-f,Object.assign(o,m?.performance||{}),o.reload_to_visible_ms=a()-i,t.emitReady({schema:"prism.semantic_viewer_performance.a0",milestone:"board-visible",readiness_stage:u.readiness?.stage||"semantic-ready",readiness_progress:u.readiness?.progress??100,timings:o})}catch(d){if(!l())return;t.renderError(d),t.emitError(d)}}function uT(){return`
    <style>
      ${sd}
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
  `}async function fT(t,e=null,r="fetch",s=void 0){let n=performance.now(),a=await fetch(t,{cache:"default",signal:s});if(!a.ok)throw new Error(`Failed to load ${t}: ${a.status}`);let i=await a.json();return e&&(e[`${r}_fetch_parse_ms`]=performance.now()-n,e[`${r}_content_length`]=Number(a.headers.get("content-length")||0)),i}async function c0(t,e,r){let s=new URL(t,document.baseURI).toString(),n=new URL(s).searchParams.get("viewer")||"",a=Nn.open(),i=await a.peekJson(s).catch(()=>null),o=!!i;i||(i=await fT(s,e,"bundle",r),ao(i)&&a.store(s,new TextEncoder().encode(JSON.stringify(i)))),e&&(e.bundle_from_cache=o);let c=ao(i)&&a.enabled?a:null;if(i.schema!==Zl)throw new Error(`Unsupported visualizer bundle schema: ${i.schema||"missing"}`);let l={analytic:!0,cache_key:i.cache_key||"",readiness:i.readiness,assets:i.assets||{}};return{bundle:i,topology:{},semanticGeometry:ld(l,s,i,n),assetCache:c}}var eo=class extends HTMLElement{static get observedAttributes(){return["bundle-url","workspace","mode","move-allowed","active"]}constructor(){super(),this.attachShadow({mode:"open"}),this.reloadOwner=i0(),this.reloadQueued=!1,this.reloadSource=null;let e=kc();this.modes=Object.freeze({board:new Ha(e),system:new qa(e)}),this.mounted=null,this.intersecting=!1,this.visibilityObserver=null}get activeMode(){return this.mounted??(this.systemMode?this.modes.system:this.modes.board)}detachModes(){this.modes.board.detach(),this.modes.system.detach(),this.mounted=null}connectedCallback(){this.#e(),this.queueReload()}disconnectedCallback(){this.visibilityObserver?.disconnect(),this.visibilityObserver=null,this.intersecting=!1,this.reloadOwner.cancel(),this.detachModes(),this.reloadSource=null}#e(){this.visibilityObserver||typeof IntersectionObserver!="function"||(this.visibilityObserver=new IntersectionObserver(e=>{let r=e[e.length-1];r&&(this.intersecting=r.isIntersecting,r.isIntersecting&&this.queueReload())}),this.visibilityObserver.observe(this))}get shown(){return n0({observed:!!this.visibilityObserver,intersecting:this.intersecting,active:this.getAttribute("active")==="true"})}attributeChangedCallback(e,r,s){if(!(!this.isConnected||r===s)){if(e==="workspace"){this.modes.board.setWorkspace(this.workspace);return}if(e==="move-allowed"){this.modes.system.setMoveAllowed(s==="true");return}if(e==="active"){s==="true"&&this.queueReload();return}this.queueReload()}}get workspace(){return this.getAttribute("workspace")==="stackup"?"stackup":"pcb"}get systemMode(){return this.getAttribute("mode")==="system"}queueReload(){let e=this.systemMode?"system":this.getAttribute("bundle-url");if(!e)return;let r=a0({shown:this.shown,mounted:this.mounted,isCurrent:()=>this.mounted?.attachedPort?.isCurrent?.()??!0});e===this.reloadSource&&!r||(this.reloadSource=e,!this.reloadQueued&&(this.reloadQueued=!0,queueMicrotask(()=>{this.reloadQueued=!1,this.isConnected&&this.reload()})))}async reload(){let e=this.getAttribute("bundle-url"),r=this.reloadOwner.begin();if(this.detachModes(),this.systemMode){await this.reloadSystem(r);return}if(!e){this.shadowRoot.innerHTML="<style>:host{display:block;height:100%;font:14px system-ui;color:#94a3b8}</style><div>Semantic bundle URL is missing.</div>";return}await o0(this,r,{owner:this.reloadOwner,bundleUrl:e,loadBundle:c0})}async reloadSystem(e){let{signal:r}=e,s=()=>this.reloadOwner.owns(e)&&this.isConnected;try{this.renderShell();let n=await Fg({root:this.shadowRoot,loadBundle:(i,o)=>c0(i,null,o),isActive:()=>this.getAttribute("active")==="true",onSelectionChange:i=>{r.aborted||this.emit("selectionchange",{selection:i})},onContextMenu:i=>{r.aborted||this.emit("contextmenu",i)},onViewStateChange:i=>{r.aborted||this.emitViewState(i)},onEmphasis:i=>{r.aborted||this.emit("emphasis",{results:i})},onMove:i=>{r.aborted||this.emit("move",i)},onHarness:i=>{if(r.aborted||!i)return;let{type:o,...c}=i;o==="select"?this.emit("harness-select",c):o==="drag"?this.emit("harness-drag",c):o==="route-point"&&this.emit("harness-route-point",c)}});if(!s()){n?.dispose?.();return}this.mounted=this.modes.system,this.mounted.attach(n,{moveAllowed:this.getAttribute("move-allowed")==="true"});let a=this.getViewState();a&&this.emitViewState(a),this.emitReady({schema:"prism.semantic_viewer_performance.a0",milestone:"system-mounted"})}catch(n){if(!s())return;this.renderError(n),this.emitError(n)}}emit(e,r){this.dispatchEvent(new CustomEvent(`prism-semantic-viewer:${e}`,{bubbles:!0,composed:!0,detail:r}))}renderLoading(){this.shadowRoot.innerHTML='<style>:host{display:block;height:100%;background:#020817;color:#e5e7eb;font:14px system-ui}</style><div style="display:grid;place-items:center;height:100%">Loading semantic visualizer...</div>'}renderShell(){this.shadowRoot.innerHTML=uT()}renderError(e){console.error(e),this.shadowRoot.innerHTML=`
      <style>
        :host{display:block;height:100%;background:#020817;color:#e5e7eb;font:14px system-ui}
        .error{height:100%;display:grid;place-items:center;padding:24px}
        pre{max-width:100%;white-space:pre-wrap;color:#fecaca;background:#111827;border:1px solid #374151;padding:16px}
      </style>
      <div class="error"><pre>${V(e?.stack||e?.message||String(e))}</pre></div>
    `}mountViewer({topology:e,semanticGeometry:r,readiness:s,assetCache:n=null,signal:a}){return Rg({root:this.shadowRoot,topology:e,semanticGeometry:r,readiness:s,workspaceScope:"3d",assetCache:n,isActive:()=>this.getAttribute("active")==="true",onSelectionChange:i=>{a.aborted||this.dispatchEvent(new CustomEvent("prism-semantic-viewer:selectionchange",{bubbles:!0,composed:!0,detail:{selection:i}}))},onContextMenu:i=>{a.aborted||this.dispatchEvent(new CustomEvent("prism-semantic-viewer:contextmenu",{bubbles:!0,composed:!0,detail:i}))},onViewStateChange:i=>{a.aborted||this.emitViewState(i)},onPerformanceEvent:i=>{a.aborted||(console.info("[prism-3d-perf]",i),this.dispatchEvent(new CustomEvent("prism-semantic-viewer:performance",{bubbles:!0,composed:!0,detail:i})))}})}publishController(e){this.mounted=this.modes.board,this.mounted.attach(e,{workspace:this.workspace});let r=this.getViewState();r&&this.emitViewState(r)}emitViewState(e){this.dispatchEvent(new CustomEvent("prism-semantic-viewer:viewstatechange",{bubbles:!0,composed:!0,detail:e}))}emitReady(e){console.info("[prism-3d-perf]",e),this.dispatchEvent(new CustomEvent("prism-semantic-viewer:ready",{bubbles:!0,composed:!0,detail:e}))}emitError(e){this.dispatchEvent(new CustomEvent("prism-semantic-viewer:error",{bubbles:!0,detail:{error:e}}))}};Wh(eo.prototype);function l0(){customElements.get("prism-semantic-viewer")||customElements.define("prism-semantic-viewer",eo)}window.__PRISM_SEMANTIC_VIEWER_MANUAL_BOOT__=!0;l0();
